# Contributing

Thank you for helping! This guide keeps contributions consistent.

## Setup

```bash
nvm use            # Node.js 24
npm install
npm run setup
npm run db:up && npm run db:migrate && npm run db:seed
npm run dev
```

## Workflow

1. Create a branch from `main`: `feat/short-description`, `fix/…`, `docs/…`, `chore/…`.
2. Make small, focused commits using [Conventional Commits](https://www.conventionalcommits.org/)
   (`feat(api): add password reset endpoint`).
3. Run the checks locally:
   ```bash
   npm run check              # format, lint, typecheck, unit tests
   npm run test:integration   # if you touched the API or database
   ```
4. Open a pull request and fill in the template. CI must be green before merging.

More detail: [docs/git-workflow.md](docs/git-workflow.md).

## Rules of thumb

- **Validation** lives in `@repo/validation`, **API contracts/types** in `@repo/shared`. Never duplicate them.
- `@repo/database` is **server-only**. Map Prisma models to DTOs before returning them.
- Keep controllers thin; business logic belongs in services; queries in repositories.
- Every database change needs a migration (`npm run db:migrate -- --name <change>`).
- Add or update tests with every behaviour change.
- Never commit `.env` files, secrets or real personal data. Never log passwords or tokens.
- Update the docs and `.env.example` files when you change behaviour or configuration.

## Adding shadcn/ui components

```bash
npm run ui:add -w @repo/ui -- <component>
```
