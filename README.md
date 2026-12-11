# AZ-104 Practice Exam

Application web interactive pour s'entraîner à l'examen Microsoft Azure Administrator (AZ-104).

## Fonctionnalités

- 100 questions d’examen en anglais pour conserver le format AZ-104; interface et consignes de navigation disponibles en français et en anglais
- Formats clairement annoncés : choix unique, nombre exact de choix multiples, décisions par ligne, mise en ordre, correspondance et questions de commande
- Corrections avec la réponse attendue, votre réponse et une explication pour chaque option lorsque pertinent
- Chronomètre de 100 minutes, aligné sur la durée publiée sur Microsoft Learn
- Navigation par question et marqueurs de relecture
- Pourcentage brut non officiel (l’application ne prétend pas reproduire le score Microsoft sur 1000)
- Résultats par domaine
- Correction détaillée et liens vers Microsoft Learn
- Pour chaque correction : objectif AZ-104, pondération officielle, guide d’étude AZ-104 et ressource Microsoft Learn liée au sujet
- Interface bilingue français/anglais, thème clair/sombre et préférences conservées sur l’appareil
- Identité visuelle Azure dédiée : illustration locale, favicon et icône PWA
- Modes examen, entraînement et révision des erreurs
- Sauvegarde automatique de la session et de la progression
- Tableau de maîtrise par domaine
- Temps moyen, jours actifs et erreurs prioritaires
- Export/import JSON de la progression
- Pratique ciblée par domaine
- 10 labs Azure guidés
- Application installable PWA avec cache hors-ligne

## Développement local

```bash
npm ci
npm run dev
```

Ouvrir `http://localhost:5173`.

Les liens de correction pointent vers le [guide officiel AZ-104](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-104) et la [page de certification Azure Administrator Associate](https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/). La pertinence affichée précise le domaine d’examen et sa pondération officielle; le lien Microsoft Learn complémentaire aide à retrouver la documentation du sujet précis.

## Build de production

```bash
npm run build
npm run preview
```

Le contenu déployable est généré dans `dist/`.
