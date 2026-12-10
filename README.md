# AZ-104 Practice Exam

Application web interactive pour s'entraîner à l'examen Microsoft Azure Administrator (AZ-104).

## Fonctionnalités

- 60 questions en anglais avec explications en français
- Choix unique, choix multiples, séries Oui/Non, script, ordering et hotspot
- Chronomètre de 120 minutes
- Navigation par question et marqueurs de relecture
- Score Microsoft estimé sur 1000
- Résultats par domaine
- Correction détaillée et liens vers Microsoft Learn

## Développement local

```bash
npm ci
npm run dev
```

Ouvrir `http://localhost:5173`.

## Build de production

```bash
npm run build
npm run preview
```

Le contenu déployable est généré dans `dist/`.
