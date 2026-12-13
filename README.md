# E-commerce User API

`POST /users` registers a new user. Passwords are hashed with bcrypt and stored in PostgreSQL. A sign-up page is served at `/`.

## Run locally

```bash
npm install
createdb ecommerce            # or use any existing PostgreSQL database
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ecommerce
npm start                     # http://localhost:3000
```

## API

`POST /users` with `{ "name": "...", "email": "...", "password": "..." }`

| Status | Meaning |
|--------|---------|
| 201 | User created, returns `id`, `name`, `email`, `createdAt` |
| 400 | Validation failed, returns per-field `errors` |
| 409 | Email already registered |

## Tests

The integration test sends real HTTP requests and reads the row back from a real PostgreSQL database. Nothing is mocked. Every row it creates is deleted after each test.

```bash
createdb ecommerce_test
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ecommerce_test
npm test
```

## CI

`.github/workflows/test.yml` runs on every push. It starts a PostgreSQL 16 service container, runs `npm install`, then `npm test`.
