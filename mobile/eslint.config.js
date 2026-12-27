const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  // Generated output, test builds and the intentionally preserved legacy
  // React Navigation prototype (mobile/App.tsx, mobile/index.ts, mobile/src/).
  globalIgnores([
    'dist/*',
    '.expo/*',
    '.test-build/*',
    'src/**',
    'App.tsx',
    'index.ts',
  ]),
  expoConfig,
  {
    rules: {
      // Data-loading effects call async loaders that set loading state before
      // awaiting. The React Compiler rule flags the synchronous setState even
      // though the state update is part of a guarded async fetch, so keep it
      // visible as a warning instead of failing the lint gate.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
]);
