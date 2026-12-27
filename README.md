# CMS

A website builder with a CRM: drag-and-drop pages, a blog, visitor analytics, lead forms, newsletters and follow-up emails.

Built with Next.js, Postgres (Drizzle), Tailwind and Resend.

## Run it locally

You need Node 22 and a Postgres database.

```sh
npm install
cp .env.example .env.local   # fill in the values
npm run db:migrate
npm run dev
```

Open `http://localhost:3000/setup?code=<SETUP_CODE>` once to create the first account.

`npm test` runs the unit tests, `npm run typecheck` checks types. Hosting is described in [docs/SETUP.md](docs/SETUP.md).

## Where things are

- `src/blocks` – the ready-made components. Add one by describing it in `meta.ts` and drawing it in `render/`.
- `src/components/builder` – the page builder and menu editor.
- `src/lib/email-render.ts` – email blocks and designs.
- `src/lib/sender.ts` – sends due newsletters and follow-ups.
- `src/db/schema.ts` – tables. Run `npm run db:generate` after a change.
