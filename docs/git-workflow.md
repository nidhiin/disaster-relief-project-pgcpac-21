# Git workflow

## Branches

- `main` is always releasable and protected (require PRs + green CI).
- Work on short-lived branches: `feat/user-avatars`, `fix/refresh-race`, `docs/api-guide`, `chore/deps`.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/):

```text
feat(api): add project endpoints
fix(web): keep filters when paginating
docs: explain shadow database
chore(deps): bump prisma to 7.11
```

Scopes: `web`, `api`, `ui`, `shared`, `validation`, `database`, `ci`, `deps`.

## Daily routine

```bash
git switch main && git pull
npm install                 # lockfile may have changed
npm run db:deploy           # apply teammates' migrations
git switch -c feat/my-change
# …work…
npm run check
git push -u origin feat/my-change
gh pr create --fill         # or use the GitHub UI
```

## Pull requests

- Keep them small and focused; fill in the template.
- CI runs install → Prisma generate → format → lint → typecheck → unit tests → integration tests (MySQL) → build.
- At least one approval before merging; prefer **Squash and merge** for a clean history.
- Delete the branch after merging.

## Working together

- **Migrations**: if two branches add migrations, the second one to merge must rebase, then run `npm run db:migrate` locally to check the order. Never edit a merged migration.
- **Shared packages**: changing `@repo/shared` or `@repo/validation` affects both apps; Turborepo's typecheck catches broken consumers.
- **Lockfile conflicts**: take `main`'s version, then run `npm install` and commit the result.
- **Env vars**: add new variables to the `.env.example` files in the same PR and mention them in the description.

## Recommended GitHub settings

- Branch protection on `main`: require PR, 1 approval, status check **CI / Lint, test and build**, linear history.
- Enable Dependabot alerts and security updates, and private vulnerability reporting.
