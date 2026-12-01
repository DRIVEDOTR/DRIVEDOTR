# Revue MedGeek — 1 décembre 2026

## Périmètre effectivement accessible

Le fichier `index.html` contient une enveloppe d'accès et une application compressée puis chiffrée en AES-GCM. La dérivation utilise PBKDF2/SHA-256 (310 000 itérations). Le dépôt ne fournit pas de source de l'application en clair ni de procédure de reconstruction de son contenu chiffré.

Le code interne n'a donc pas été audité. Les rubriques visibles du portail déjà ouvert confirment un espace de protocoles et ressources, avec médicament express, sécurité médicamenteuse, suivis biologiques, calculateurs, courriers, télémédecine et vaccination. Aucun document clinique nominatif n'a été exploité pour le développement ou incorporé aux tests/rapports. Aucune signature, ordonnance ou configuration personnelle n'a été modifiée.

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

Cette branche ne modifie que l'enveloppe visible et ajoute les tests et ce rapport. Aucune fusion ni mise en ligne.
