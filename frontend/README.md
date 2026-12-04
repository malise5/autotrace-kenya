# AutoTrace frontend

Next.js 16 app (App Router, Tailwind 4, shadcn/ui) running on demo data.
Requires Node 22 and npm.
The [root README](../README.md) has the full documentation: environment variables, Docker, demo identifiers and tests.

```bash
cp .env.example .env     # needed for the demo API and for `npm run build` without a public site URL
npm install
npm run dev              # http://localhost:3000
npm run format           # Prettier; `npm run format:check` only checks
npm run lint && npm run typecheck
npm test                 # vitest unit tests
npm run test:e2e         # Playwright; builds and runs the standalone server (needs `npx playwright install chromium` once)
```

Docker, from the repository root:

```bash
docker compose up --build frontend
```
