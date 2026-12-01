const { test } = require('node:test');
const assert = require('node:assert/strict');
const pdfjs = require('../js/pdf.min.js');
pdfjs.GlobalWorkerOptions.workerSrc = require.resolve('../js/pdf.worker.min.js');
const { PDFDocument, StandardFonts } = require('../js/pdf-lib.min.js');

async function fixture() {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  pdf.addPage().drawText('DOCUMENT FICTIF - TEST MEDGEEK', {font,size:14});
  return pdf.save();
}

test('PDF synthétique lisible avec génération de code désactivée par défaut', async () => {
  const task = pdfjs.getDocument({data:await fixture(), useSystemFonts:true});
  try {
    const doc = await task.promise;
    const page = await doc.getPage(1);
    const text = await page.getTextContent();
    assert.match(text.items.map(x=>x.str).join(' '),/DOCUMENT FICTIF - TEST MEDGEEK/);
    // getDocument transmet ce réglage à la partie rendu du moteur.
    assert.equal(doc._transport._params.isEvalSupported,false);
  } finally { await task.destroy(); }
});

test('un appel explicite ne peut pas réactiver la génération de code', async () => {
  const task=pdfjs.getDocument({data:await fixture(), isEvalSupported:true, useSystemFonts:true});
  try { const doc=await task.promise; assert.equal(doc._transport._params.isEvalSupported,false); }
  finally { await task.destroy(); }
});
