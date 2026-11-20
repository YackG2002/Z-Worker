# Z-Worker

API backend construit avec [NestJS](https://nestjs.com/) et TypeScript.

## Prerequis

- Node.js 20.19 ou plus recent
- npm
- Docker et Docker Compose (facultatifs)

## Installation et lancement

```bash
npm ci
Copy-Item .env.example .env
npm run start:dev
```

L'API est disponible sur `http://localhost:3000`. La route `GET /health` retourne
`{"status":"ok"`.

## Scripts

| Commande | Description |
| --- | --- |
| `npm run start:dev` | Demarrer en mode developpement avec rechargement |
| `npm run build` | Compiler l'application |
| `npm run start:prod` | Lancer la version compilee |
| `npm run lint` | Verifier le code |
| `npm test` | Lancer les tests unitaires |
| `npm run test:e2e` | Lancer les tests de bout en bout |

## Docker

```bash
docker compose up --build
```

Le service ecoute sur le port `3000` par defaut. Definissez `PORT` dans `.env`
pour le modifier.

## CI

GitHub Actions execute le lint, les tests unitaires, les tests e2e et la compilation
sur chaque push et pull request vers `main`.
