# Gestion des associations

Application web de gestion des associations, de leurs membres et de leurs rôles.

## Technologies

- Frontend : Angular
- Backend : NestJS
- Base de données : SQLite

## Structure et fonctionnement

- `fr-administration-front` contient l’interface Angular et les services qui appellent l’API.
- `backend` contient l’API NestJS, organisée autour de l’authentification, des utilisateurs, des associations, des rôles et des comptes rendus.
- Le backend traite les requêtes avec ses contrôleurs et services, puis utilise TypeORM pour accéder à SQLite.

Après la connexion, le frontend conserve le jeton d’authentification et l’ajoute aux requêtes API. Pour une association, les membres et leurs rôles sont gérés séparément : l’entité `Role` relie un utilisateur à une association et précise son rôle.

## Lancer le projet

Installer Node.js et npm, puis lancer le backend dans un terminal :

```bash
cd backend
npm install
npm run start:dev
```

Le backend écoute sur `http://localhost:3000`. La documentation de l’API est disponible sur `http://localhost:3000/api`. Les données SQLite sont stockées dans `backend/mydatabase.db`.

Dans un second terminal, lancer le frontend :

```bash
cd fr-administration-front
npm install
npm start
```

Ouvrir ensuite `http://localhost:4200`. Le frontend utilise le backend sur `http://localhost:3000`.

## Tests et compilation

Depuis le dossier `backend` ou `fr-administration-front`, selon le projet concerné :

```bash
npm test
npm run build
```