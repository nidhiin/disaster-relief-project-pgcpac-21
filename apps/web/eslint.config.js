import { reactConfig } from '@repo/eslint-config/react';

export default [
  ...reactConfig,
  {
    // Context modules export a provider component and its hook together.
    files: ['src/contexts/**/*.tsx'],
    rules: {
      'react-refresh/only-export-components': [
        'error',
        { allowExportNames: ['useAuth', 'useSocket', 'useTheme'] },
      ],
    },
  },
];
