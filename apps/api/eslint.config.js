import { nodeConfig } from '@repo/eslint-config/node';

export default [
  ...nodeConfig,
  {
    files: ['src/server.ts'],
    rules: { 'no-console': 'off' },
  },
];
