// @ts-check
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import { baseConfig } from './base.js';

/**
 * ESLint configuration for Node.js applications and server-only packages.
 *
 * @type {import('eslint').Linter.Config[]}
 */
export const nodeConfig = defineConfig(baseConfig, {
  languageOptions: {
    globals: { ...globals.node },
  },
});

export default nodeConfig;
