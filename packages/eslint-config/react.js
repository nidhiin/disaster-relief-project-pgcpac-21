// @ts-check
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import { baseConfig } from './base.js';

/**
 * ESLint configuration for React code (applications and component libraries).
 *
 * @type {import('eslint').Linter.Config[]}
 */
export const reactConfig = defineConfig(
  baseConfig,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
  reactHooks.configs.flat['recommended-latest'],
  reactRefresh.configs.vite,
  {
    // Vite built-ins are not environment variables Turborepo needs to hash.
    rules: {
      'turbo/no-undeclared-env-vars': [
        'error',
        { allowList: ['^DEV$', '^PROD$', '^MODE$', '^SSR$', '^BASE_URL$'] },
      ],
    },
  },
);

export default reactConfig;
