// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*', '.expo/*', 'scripts/*'],
  },
  {
    rules: {
      // TypeScript already checks imports; this rule misreads `export *` re-exports (expo-notifications).
      'import/namespace': 'off',
      // Existing code resets state when a sheet opens; revisit when the screens are split up (1.3.0).
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
]);
