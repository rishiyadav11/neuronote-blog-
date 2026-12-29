# neuronotes

A small publishing app. Anyone can read, and signed-in writers can publish, edit and delete their own posts.

The API is Hono on Cloudflare Workers with Prisma and Postgres. The front end is React and Tailwind.

![neuronotes](docs/screenshot.png)

## Run it

You need Node 22, a Postgres database and a [Prisma Accelerate](https://www.prisma.io/accelerate) key. Workers can't open pooled database connections themselves, so Accelerate does it for them.

```bash
cd backend
cp .dev.vars.example .dev.vars    # add DATABASE_URL and JWT_SECRET
npm install
DATABASE_URL="postgresql://..." npx prisma migrate deploy
npm run dev                       # http://localhost:8787

# in a second terminal
cd frontend
npm install
npm run dev
```

## Deploy

```bash
cd backend
npx wrangler secret put DATABASE_URL
npx wrangler secret put JWT_SECRET
npm run deploy
```

The front end is a static Vite build. Set `VITE_BASE_URL` to the API's address.

## API

Everything is under `/api/v1`.

| Request | Needs sign-in | |
|---|---|---|
| `POST /user/signup`, `POST /user/signin` | no | returns a token that lasts 7 days |
| `GET /book/bulk` | no | the latest 50 published posts |
| `GET /book/:id` | no | one post |
| `POST /book/add` | yes | publish |
| `PUT /book/:id`, `DELETE /book/:id` | yes, as the author | edit or delete |

Edits and deletes put the author in the query's filter. Ownership is checked by the same statement that makes the change, and someone else's post returns the same 404 as one that doesn't exist.

## Tests

```bash
cd backend && npm test
```

They run the real routes against an in-memory store, covering forged and expired tokens, ownership, duplicate accounts and draft privacy.
