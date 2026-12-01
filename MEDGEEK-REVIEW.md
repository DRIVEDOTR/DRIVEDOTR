# Revue MedGeek — 1 décembre 2026

## Périmètre effectivement accessible

Le fichier `index.html` contient une enveloppe d'accès et une application compressée puis chiffrée en AES-GCM. La dérivation utilise PBKDF2/SHA-256 (310 000 itérations). Le dépôt ne fournit pas de source de l'application en clair ni de procédure de reconstruction de son contenu chiffré.

Le code interne a ensuite été déchiffré par l'utilisateur dans l'atelier local et audité en copie privée (permissions 0600), hors du dépôt. Le clair n'est pas ajouté à GitHub. Les rubriques visibles du portail déjà ouvert confirment un espace de protocoles et ressources, avec médicament express, sécurité médicamenteuse, suivis biologiques, calculateurs, courriers, télémédecine et vaccination. Aucun document clinique nominatif n'a été exploité pour le développement ou incorporé aux tests/rapports. Aucune signature, ordonnance ou configuration personnelle n'a été modifiée.

## Constat vérifié et correction

L'écran cochait par défaut « Se souvenir de cet appareil », conservait la clé dérivée sans échéance (`exp: 0`) et convertissait même une ancienne expiration en conservation permanente.

La proposition désactive cette mémorisation par défaut, limite l'option volontaire à 8 heures et rejette les caches expirés ou anciens sans échéance. La clé n'est mémorisée qu'après déchiffrement réussi. Le bouton d'affichage du mot de passe possède un libellé et un état accessibles mis à jour.

Le contenu chiffré **DATA**, son sel **SALT** et son vecteur **IV** restent strictement identiques à la base. Aucun mot de passe n'est requis pour ces modifications. L'utilisateur pourra avoir à se reconnecter après adoption de cette correction.

## Vérification

`node --test tests/access.test.cjs` : 5 tests réussis, avec uniquement une fixture synthétique chiffrée. Déchiffrement réussi, connexion sans stockage, conservation volontaire avec échéance, échec sans clé persistante et rejet des anciens caches. Ces tests ne certifient pas le fonctionnement de l'application clinique interne. Aucun mot de passe réel n'est présent dans les fixtures.

## Limites et améliorations proposées

1. **Priorité haute : chaîne de reconstruction.** Reconstituer une source de travail non publique et un outil local de chiffrement reproductible. Vérifier que la production du nouveau fichier ne publie jamais le clair. Critère : reconstruire une fixture puis le site, sans modification de contenu involontaire et avec tests de déchiffrement.
2. **Priorité haute : audit documentaire.** Recenser les protocoles, dates, références et responsables de validation, puis confronter chaque évolution médicale aux sources officielles. Nécessite le contenu accessible de manière contrôlée ; pas de correction clinique spéculative.
3. **Priorité moyenne : parcours.** Valider recherche, filtres, lecture sur téléphone, calculateurs et export de documents sur fixtures synthétiques. Ne pas tester sur des dossiers de patients.
4. **Architecture d'accès à étudier :** le chiffrement côté navigateur n'est pas un contrôle d'accès serveur. La mémorisation volontaire conserve encore une clé dans le navigateur ; l'échéance de 8 heures s'applique à la réouverture et ne verrouille pas une page déjà déchiffrée. Un véritable contrôle d'accès et une gestion de session exigeraient une architecture distincte à valider.

La première livraison modifiait l'enveloppe visible et ajoutait les tests et ce rapport ; le complément ci-dessous étend le périmètre à la bibliothèque PDF. Aucune fusion ni mise en ligne.


## Complément : audit interne après déchiffrement

Périmètre statique : 12 catégories déclarées, 175 entrées documentaires, 41 calculateurs, paramètres médecin/établissements, sauvegardes, signature PDF, pseudonymisation et synthèse de comptes rendus. Les chemins relatifs des documents référencés existent dans le dépôt. Ces chiffres ne valent pas validation clinique de leurs contenus.

### PDF : correction sur cette branche

La bibliothèque locale PDF.js 3.11.174 est concernée par [l'avis Mozilla CVE-2024-4367](https://github.com/mozilla/pdf.js/security/advisories/GHSA-wgrm-67xf-hhpq). Certains appels internes fixaient déjà `isEvalSupported: false`, d'autres utilisaient le défaut. La bibliothèque embarquée impose maintenant ce réglage à false, y compris si un appel tente de l'activer. Il s'agit du contournement documenté, pas d'une migration vers une version amont corrigée.

L'enveloppe insère une politique de scripts locaux sans `unsafe-eval` avant les scripts du document déchiffré. Le repli vers des scripts CDN est bloqué ; les bibliothèques nécessaires sont présentes dans `js/`. Les liens, images et polices externes ne sont pas déclarés intégralement bloqués par cette politique. Le code interne chiffré reste inchangé à ce stade.

Deux nouveaux tests exercent la vraie bibliothèque sur un PDF fictif : extraction de texte, eval désactivé par défaut et impossibilité de le réactiver. Les cinq tests d'accès passent encore, avec vérification de l'insertion de la politique. Sous Node, le rendu Canvas n'est pas testé (absence des polyfills DOMMatrix/Path2D) ; l'import d'un PDF fictif a aussi été testé dans Chrome sur l'aperçu privé.

### Corrections internes préparées en privé, non encore intégrées au chiffré

- Le calcul rénal acceptait des valeurs négatives et un âge pédiatrique : une créatinine négative produisait `NaN` puis une catégorie G5. Les contrôles préparés refusent les valeurs non finies, créatinine/poids non positifs, sexe inattendu et âge hors du domaine adulte ; la borne supérieure de 120 reprend celle déjà affichée dans le formulaire. Les formules restent identiques pour les saisies valides. [NKF : équation CKD-EPI 2021](https://www.kidney.org/professionals/ckd-epi-creatinine-equation-2021) et [NIDDK : domaine adulte dès 18 ans](https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/glomerular-filtration-rate-equations/adults), consultés le 1 décembre 2026.
- Les sauvegardes pouvaient exporter signatures et identifiants en clair si aucun mot de passe n'était saisi. La correction privée impose le chiffrement quand ces éléments sont inclus et ferme aussi l'ancien export de signature. L'export simple sans ces éléments reste disponible.
- Tous les appels PDF internes préparés passent explicitement le réglage de sécurité, en plus de la protection de la bibliothèque.
- Le contrôle automatique de la synthèse IA recherche des termes et nombres absents ; il ne valide pas leur association ni les négations. Un cas fictif d'échange de nombres reproduit cette limite. L'avertissement de relecture est précisé. Aucun nouveau modèle ni service distant n'est ajouté.

La synthèse locale par la Prompt API de Chrome préexistait à MedGeek : ce n'est pas un orchestrateur multi-agents. Sa disponibilité est détectée par le navigateur ; l'IA n'a pas été exécutée sur des données de santé. [Documentation officielle Chrome](https://developer.chrome.com/docs/ai/prompt-api), consultée le 1 décembre 2026.

Dix tests privés passent sur le code corrigé, avec cas fictifs uniquement : saisies refusées, non-régression des valeurs valides, sauvegarde sensible protégée et déchiffrement de sa fixture, ancien export, cinq appels PDF et avertissement IA. Deux tests supplémentaires de reconstruction vérifient renouvellement du sel/IV, mot de passe identique et déchiffrement exact.

Leur intégration exige une reconstruction chiffrée locale par l'utilisateur, sans communication ni conservation du mot de passe. Ne pas confondre les correctifs de bibliothèque/enveloppe déjà dans cette branche avec les correctifs internes encore privés. Aucun dépôt tiers n'est modifié par ce complément.

### Priorités restantes

Valider cliniquement les scores et référentiels par lots ; ne pas assimiler l'absence d'alerte IA à une validation. Remplacer à terme la bibliothèque PDF par une version amont corrigée avec tests complets de rendu/signature, sortir les identifiants des paramètres en clair et définir la politique des appareils partagés. Revoir systématiquement les contenus médicaux à haut risque avant d'en annoncer la validité. Cette revue ciblée ne certifie ni l'ensemble des 41 outils ni la conformité réglementaire de l'application.
