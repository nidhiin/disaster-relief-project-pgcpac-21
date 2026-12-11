import { nodeConfig } from '@repo/eslint-config/node';

export default [
  ...nodeConfig,
  {
    files: ['prisma/seed.ts'],
    rules: { 'no-console': 'off' },
  },
];
