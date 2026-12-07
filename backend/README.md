# Bean Scene Backend API

Node.js, Express, and Mongoose REST API for the Bean Scene Mobile Ordering System. Provides JWT authentication, role-based access control (`Staff` and `Manager`), menu/category/order/staff CRUD endpoints, aggregated order reports, and OpenAPI 3.0 documentation via Swagger UI.

## Prerequisites

- Node.js `20+` (`>=20.0.0`)
- `npm`
- A MongoDB Atlas cluster URI

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file from `.env.example`:

```bash
cp .env.example .env
```

3. Configure environment variables in `.env`:

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `PORT` | HTTP server port | `5000` |
| `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://<db_username>:<db_password>@beanscenecluster.oofrjag.mongodb.net/` |
| `JWT_SECRET` | Secret key used to sign JWT tokens | Required non-empty string |
| `CORS_ORIGIN` | Comma-separated allowed origins or `*` | `*` |

4. Seed initial staff accounts, categories, menu items, and sample orders:

```bash
npm run seed
```

5. Start the API server:

```bash
npm run dev
```

## Available npm Scripts

| Script | Command | Description |
| :--- | :--- | :--- |
| `npm start` | `node src/server.js` | Run the API server in production mode |
| `npm run dev` | `nodemon src/server.js` | Run the API server with hot reload for local development |
| `npm run seed` | `node src/scripts/seed.js` | Reset and populate MongoDB Atlas with seed data |

## Endpoints & Docs

- **Health Check:** `GET /api/health`
- **Swagger UI:** `GET /api-docs`
- **OpenAPI Spec JSON:** `GET /api-docs.json`
- **Hosted API Health Check:** https://bean-scene-api.onrender.com/api/health
- **Hosted Swagger UI:** https://bean-scene-api.onrender.com/api-docs

## Demo Test Accounts (Seeded)

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| `Manager` | Alex Mercer | `manager@beanscene.com.au` | `Manager@123!` |
| `Staff` | Sam Taylor | `staff@beanscene.com.au` | `Staff@123!` |
