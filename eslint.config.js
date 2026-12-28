import js from '@eslint/js';
import globals from 'globals';

const YASAK_DOM_HTML = [
  {
    selector: 'AssignmentExpression[left.type="MemberExpression"][left.property.name="innerHTML"]',
    message: 'innerHTML ataması yasak; createElement ve textContent kullanın.',
  },
  {
    selector: 'AssignmentExpression[left.type="MemberExpression"][left.property.value="innerHTML"]',
    message: 'innerHTML ataması yasak; createElement ve textContent kullanın.',
  },
  {
    selector: 'AssignmentExpression[left.type="MemberExpression"][left.property.name="outerHTML"]',
    message: 'outerHTML ataması yasak; createElement ve textContent kullanın.',
  },
  {
    selector: 'AssignmentExpression[left.type="MemberExpression"][left.property.value="outerHTML"]',
    message: 'outerHTML ataması yasak; createElement ve textContent kullanın.',
  },
  {
    selector: 'CallExpression[callee.type="MemberExpression"][callee.property.name="insertAdjacentHTML"]',
    message: 'insertAdjacentHTML yasak; createElement ve textContent kullanın.',
  },
  {
    selector: 'CallExpression[callee.type="MemberExpression"][callee.property.value="insertAdjacentHTML"]',
    message: 'insertAdjacentHTML yasak; createElement ve textContent kullanın.',
  },
];

export default [
  {
    ignores: ['dist/**', 'public/poz/**', 'node_modules/**'],
  },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: {
      'no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrors: 'none',
        },
      ],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-syntax': ['error', ...YASAK_DOM_HTML],
    },
  },
  {
    files: ['src/**/*.js', 'public/u.js'],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
  },
  {
    files: ['public/u.js'],
    languageOptions: {
      sourceType: 'script',
    },
  },
  {
    files: ['tests/**/*.{js,mjs}', 'tools/**/*.{js,mjs}', '*.config.{js,mjs}'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
  {
    files: ['e2e/**/*.{js,mjs}'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
  },
];
