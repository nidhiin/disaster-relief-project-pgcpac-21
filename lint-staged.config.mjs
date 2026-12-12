import { dirname, relative, resolve, sep } from 'node:path';

/**
 * Pre-commit checks, run by Husky on STAGED files only.
 *   1. Prettier formats every supported file.
 *   2. ESLint fixes TS/JS files. Each workspace has its own eslint.config.js, so ESLint
 *      runs from inside the workspace that owns the file.
 * Fixed files are re-staged automatically by lint-staged. The commit fails if ESLint
 * finds an error it cannot fix.
 */
const WORKSPACES = [
  'apps/api',
  'apps/web',
  'packages/database',
  'packages/shared',
  'packages/ui',
  'packages/validation',
];
const quote = (file) => `"${file}"`;

function workspaceOf(file) {
  const rel = relative(process.cwd(), resolve(file)).split(sep).join('/');
  return WORKSPACES.find((ws) => rel.startsWith(`${ws}/`));
}

export default {
  '*': (files) => [`prettier --write --ignore-unknown ${files.map(quote).join(' ')}`],
  '*.{ts,tsx,js,jsx,mjs,cjs}': (files) => {
    const byWorkspace = new Map();
    for (const file of files) {
      const ws = workspaceOf(file);
      if (!ws) continue; // root-level scripts are covered by Prettier only
      byWorkspace.set(ws, [...(byWorkspace.get(ws) ?? []), file]);
    }
    return [...byWorkspace].map(([ws, list]) => {
      const rel = list.map((f) => quote(relative(resolve(ws), resolve(f)).split(sep).join('/')));
      return `npm exec -w ${ws} -- eslint --fix --no-warn-ignored --max-warnings=0 ${rel.join(' ')}`;
    });
  },
};
