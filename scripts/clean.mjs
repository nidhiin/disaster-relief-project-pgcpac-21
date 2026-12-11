#!/usr/bin/env node
/** Removes root-level build artefacts. Package-level folders are cleaned by `turbo run clean`. */
import { rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const dir of ['.turbo', 'out', 'coverage']) {
  rmSync(join(root, dir), { recursive: true, force: true });
}
console.log('✓ Cleaned root build artefacts (node_modules kept; delete it manually if needed).');
