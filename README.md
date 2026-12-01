This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## PostgreSQL for DAW projects

Docker Compose starts a PostgreSQL 17 service with a named volume for persistent data. The app and database communicate over a private internal Docker network. PostgreSQL also joins a dedicated bridge network so Docker can publish its loopback-only host port for SSH tunnels; no other service is attached to that network, and PostgreSQL is not attached to the public proxy network.

Set `POSTGRES_PASSWORD` in a root `.env` file or the deployment environment before starting Compose. Keep this secret out of source control. Compose reads `.env`, not Next.js's `.env.local`. `POSTGRES_DB` and `POSTGRES_USER` default to `loopjammer`; `POSTGRES_TUNNEL_PORT` defaults to `5433`.

For GitHub Actions deployments, add a repository secret named `POSTGRES_PASSWORD` under **Settings → Secrets and variables → Actions → Repository secrets**. The deploy workflow writes it to the server's `.env` file on each deploy. Use a strong random password containing only letters and numbers so it is safe in the Compose dotenv file.

To start only the database for local testing:

```bash
docker compose up -d postgres
```

Start the app and database with:

```bash
docker compose up -d --build
```

The database port is bound to the Docker host's loopback interface only. To connect from a development machine to a remote Docker host, forward it over SSH:

```bash
ssh -N -L 5433:127.0.0.1:5433 <ssh-user>@<docker-host>
```

Then connect your database client to `127.0.0.1:5433` using the configured database name, user, and password. Keep the SSH session open while testing. Do not publish PostgreSQL port 5432 to the public network.

For local DAW development, keep the SSH tunnel open and set these variables in `.env.local` (use the database password from your secret store):

```dotenv
PGHOST=127.0.0.1
PGPORT=5433
PGDATABASE=loopjammer
PGUSER=loopjammer
PGPASSWORD=<your database password>
```

The app reaches the database at `postgres:5432` on the private network. Numbered SQL migrations in `db/migrations` run before the app starts. Existing social GraphQL features continue to use MongoDB and do not depend on PostgreSQL.

### DAW request authentication (temporary)

The Studio does not request Auth0 tokens for DAW GraphQL operations. DAW requests currently use a shared `public-daw-user` identity in all environments so the song editor can be tested without Auth0. Song data is therefore public, and anyone who can reach the API can create or edit it.

Songs load from PostgreSQL into a React working copy. Track, instrument, mixer, and note edits stay in that copy until **Save song** writes the complete song snapshot. **Create song** stores its initial empty snapshot; individual control changes do not issue database writes. The database keeps saved snapshots as internal revisions, while the Studio UI presents a simple song-building workflow without branch or revision IDs. Replace the middleware placeholder with the app's chosen authentication before storing private user content.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
