module.exports = [
  { ignores: ['node_modules/**', 'public/**', 'uploads/**', 'client/**', 'logs/**'] },
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {
        require: 'readonly', module: 'writable', process: 'readonly', __dirname: 'readonly',
        console: 'readonly', fetch: 'readonly', AbortSignal: 'readonly', URL: 'readonly',
        URLSearchParams: 'readonly', Buffer: 'readonly', setTimeout: 'readonly',
      },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
      eqeqeq: 'warn',
    },
  },
];