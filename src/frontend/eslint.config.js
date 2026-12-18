import eslintReact from '@eslint-react/eslint-plugin';
import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import { defineConfig, globalIgnores } from 'eslint/config';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import importX from 'eslint-plugin-import-x';
import jestDom from 'eslint-plugin-jest-dom';
import prettierRecommended from 'eslint-plugin-prettier/recommended';
import testingLibrary from 'eslint-plugin-testing-library';
import tseslint from 'typescript-eslint';

import { createFsdZones } from './fsdBoundaries.js';

const fsdZones = createFsdZones(import.meta.dirname);
const testSupportFiles = [
  '**/*.test.ts',
  '**/*.test.tsx',
  '**/*.fixture.tsx',
  '**/*.steps.tsx',
  'tests/**',
];

export default defineConfig([
  globalIgnores([
    '.yarn',
    'dist',
    'public',
    'vite.config.ts',
    'vite-env.d.ts',
    'src/app/routeTree.gen.ts',
  ]),

  {
    files: ['**/*.ts', '**/*.tsx'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommendedTypeChecked,
      eslintReact.configs['strict-typescript'],
    ],
    plugins: {
      '@stylistic': stylistic,
      'import-x': importX,
    },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: {
      'import-x/resolver-next': [
        createTypeScriptImportResolver({ project: `${import.meta.dirname}/tsconfig.json` }),
      ],
    },
    rules: {
      'no-console': 'warn',
      '@stylistic/jsx-self-closing-comp': [
        'warn',
        {
          component: true,
          html: false,
        },
      ],
      '@typescript-eslint/strict-boolean-expressions': [
        'error',
        {
          allowString: true,
          allowNumber: true,
          allowNullableObject: true,
          allowNullableBoolean: true,
          allowNullableString: true,
          allowNullableNumber: false,
          allowNullableEnum: false,
          allowAny: false,
        },
      ],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-misused-promises': 'off',
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/promise-function-async': 'off',
      '@typescript-eslint/unbound-method': 'off',
      '@typescript-eslint/no-floating-promises': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-invalid-void-type': 'off',
      '@typescript-eslint/no-empty-object-type': ['error', { allowWithName: '^LazyLoadedSlices$' }],
      'import-x/no-restricted-paths': ['error', { basePath: import.meta.dirname, zones: fsdZones }],
      'import-x/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index', 'object'],
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
          pathGroups: [
            {
              pattern: '@/**/*',
              group: 'internal',
              position: 'after',
            },
            {
              pattern: '@tests/*',
              group: 'internal',
              position: 'after',
            },
            {
              pattern: 'src/**',
              group: 'internal',
              position: 'after',
            },
          ],
          pathGroupsExcludedImportTypes: ['internal'],
        },
      ],
    },
  },

  {
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    ignores: testSupportFiles,
    rules: {
      'import-x/no-restricted-paths': [
        'error',
        {
          basePath: import.meta.dirname,
          zones: [
            ...fsdZones,
            {
              target: './src',
              from: './tests',
              except: ['./mockApi'],
              message: 'Production code cannot import test-only support.',
            },
          ],
        },
      ],
    },
  },

  {
    files: ['src/app/routes/**'],
    rules: {
      '@typescript-eslint/only-throw-error': [
        'error',
        {
          allow: [{ from: 'package', package: '@tanstack/router-core', name: 'Redirect' }],
        },
      ],
    },
  },

  {
    files: testSupportFiles,
    // @mswjs/data query names (findFirst, findById) collide with testing-library's
    // findBy* async-query detection.
    ignores: ['tests/mockApi/**'],
    extends: [testingLibrary.configs['flat/react'], jestDom.configs['flat/recommended']],
  },

  prettierRecommended,
]);
