const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { gzipSync } = require('node:zlib');
const page = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
async function fixture(saved) {
  const salt=webcrypto.getRandomValues(new Uint8Array(16)),iv=webcrypto.getRandomValues(new Uint8Array(12));
  const base=await webcrypto.subtle.importKey('raw',new TextEncoder().encode('test-only'), 'PBKDF2',false,['deriveBits']);
  const raw=new Uint8Array(await webcrypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:310000},base,256));
  const key=await webcrypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);
  const data=await webcrypto.subtle.encrypt({name:'AES-GCM',iv},key,gzipSync('<html><head></head><body><h1>Fixture synthétique</h1></body></html>'));
  const b64=x=>Buffer.from(x).toString('base64');
  let script=page.match(/<script>([\s\S]*?)<\/script>/)[1];
  for(const [name,value] of [['SALT',b64(salt)],['IV',b64(iv)],['DATA',b64(data)]])script=script.replace(new RegExp(name+' = "[^"]*"'),name+' = '+JSON.stringify(value));
  const elements={}, storage=new Map();let submit, written='';
  if(saved)storage.set('dotr_site_key',JSON.stringify({salt:saved.salt ?? b64(salt),k:b64(raw),exp:saved.exp}));
  const document={getElementById(id){return elements[id] ||= {value:'test-only',checked:false,disabled:false,textContent:'',type:'password',select(){},setAttribute(){},addEventListener(type,fn){if(type==='submit')submit=fn;}};},open(){},close(){},write(html){written=html;}};
  for(const id of ["p","r","go","e"])document.getElementById(id);
  const ctx=vm.createContext({document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},location:{hash:'',pathname:'/'},history:{replaceState(){}},crypto:webcrypto,TextEncoder,Uint8Array,Response,Blob,DecompressionStream,atob,btoa,Date,JSON});
  vm.runInContext(script,ctx);
  await new Promise(resolve=>setImmediate(resolve));
  return {elements,storage,submit:()=>submit({preventDefault(){}}),written:()=>written};
}
test('mémorisation désactivée par défaut dans le formulaire',()=>{
  assert.ok(!page.match(/<input[^>]*id="r"[^>]*checked/));
});
test('connexion valide sans mémorisation : aucun stockage de clé',async()=>{
  const f=await fixture();await f.submit();assert.match(f.written(),/Fixture synthétique/);assert.equal(f.storage.size,0);
  assert.match(f.written(),/Content-Security-Policy/);
  assert.match(f.written(),/script-src 'self' 'unsafe-inline'/);
  assert.ok(!f.written().includes('unsafe-eval'));
});
test('clé mémorisée seulement après validation, avec expiration à 8 heures',async()=>{
  const f=await fixture();f.elements.r.checked=true;const before=Date.now();await f.submit();
  const saved=JSON.parse(f.storage.get('dotr_site_key'));assert.ok(saved.exp>=before+8*3600000&&saved.exp<=Date.now()+8*3600000);
});
test('mot de passe invalide : pas de clé persistante',async()=>{
  const f=await fixture();f.elements.p.value='incorrect';f.elements.r.checked=true;await f.submit();assert.equal(f.storage.size,0);assert.equal(f.written(),'');assert.match(f.elements.e.textContent,/incorrect/);
});
test('anciens caches sans expiration et caches expirés rejetés',async()=>{
  for(const exp of [0,Date.now()-1]){const f=await fixture({exp});assert.equal(f.storage.size,0);assert.equal(f.written(),'');}
});
test('après rechiffrement, une ancienne clé encore valide est écartée et la connexion manuelle fonctionne', async () => {
  const previousSalt = Buffer.alloc(16).toString('base64');
  const f = await fixture({ salt: previousSalt, exp: Date.now() + 3600000 });
  assert.equal(f.written(), '');
  assert.equal(f.storage.has('dotr_site_key'), false);
  await f.submit();
  assert.match(f.written(), /Fixture synthétique/);
});
