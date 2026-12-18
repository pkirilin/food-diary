/// <reference types="node" />

import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { ESLint } from 'eslint';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import importX from 'eslint-plugin-import-x';
import tseslint from 'typescript-eslint';
import { createFsdZones } from '../fsdBoundaries.js';

const frontendDirectory = resolve(import.meta.dirname, '..');
const boundaryRule = 'import-x/no-restricted-paths';
const boundaryOptions: ESLint.Options = {
  ruleFilter: ({ ruleId }) => ruleId === boundaryRule,
  overrideConfig: { languageOptions: { parserOptions: { projectService: false } } },
};
const eslint = new ESLint({ ...boundaryOptions, cwd: frontendDirectory });

const boundaryErrors = async (source: string, filePath: string) => {
  const [result] = await eslint.lintText(source, {
    filePath: resolve(frontendDirectory, filePath),
  });

  expect(result.fatalErrorCount).toBe(0);
  return result.messages.filter(message => message.ruleId === boundaryRule);
};

test('rejects imports from a higher layer through the real ESLint config', async () => {
  const errors = await boundaryErrors("import '@/app/store';", 'src/shared/hooks/useInput.tsx');

  expect(errors).toHaveLength(1);
});

test('rejects sibling feature imports', async () => {
  const errors = await boundaryErrors(
    "import '@/features/product/addEdit';",
    'src/features/products/components/SearchByName.tsx',
  );

  expect(errors).toHaveLength(1);
});

test('keeps the legacy Food Log feature independent of the Food Log entity', async () => {
  const errors = await boundaryErrors(
    "import '@/entities/foodLog';",
    'src/features/manageNote/ui/AddNoteButton.tsx',
  );

  expect(errors).toHaveLength(1);
});

test('rejects production imports of test store setup', async () => {
  const errors = await boundaryErrors("import '@tests/store';", 'src/features/auth/lib/session.ts');

  expect(errors).toHaveLength(1);
});

test.each([
  ['named import', "import { store } from '@/app/store';"],
  ['type import', "import type { RootProvider } from '@/app/RootProvider';"],
  ['inline type import', "import { type RootProvider } from '@/app/RootProvider';"],
  ['named re-export', "export { store } from '@/app/store';"],
  ['star re-export', "export * from '@/app/store';"],
  ['type re-export', "export type { RootProvider } from '@/app/RootProvider';"],
  ['literal dynamic import', "void import('@/app/store');"],
  ['literal require', "require('@/app/store');"],
  ['relative import', "import '../../app/store';"],
])('checks %s', async (_name, source) => {
  expect(await boundaryErrors(source, 'src/shared/hooks/useInput.tsx')).toHaveLength(1);
});

test.each([
  ['pages', 'src/pages/ui/IndexPage.tsx', '@/app/store'],
  [
    'widgets',
    'src/widgets/NutritionSummaryWidget/NutritionSummaryWidget.tsx',
    '@/pages/ui/IndexPage',
  ],
  [
    'features',
    'src/features/auth/lib/session.ts',
    '@/widgets/NutritionSummaryWidget/NutritionSummaryItem',
  ],
  ['entities', 'src/entities/note/model/note.ts', '@/features/auth'],
])('rejects upward imports from %s', async (_layer, filePath, imported) => {
  expect(await boundaryErrors(`import '${imported}';`, filePath)).toHaveLength(1);
});

test.each([
  [
    'nested feature siblings',
    'src/features/note/delete/ui/DeleteNote.tsx',
    '@/features/note/selectDate',
  ],
  ['entity siblings', 'src/entities/foodLog/model/foodLogSlice.ts', '@/entities/product'],
  [
    'widget siblings',
    'src/widgets/WeightLogsList/ui/WeightLogsList.tsx',
    '@/widgets/NutritionSummaryWidget/NutritionSummaryItem',
  ],
  ['legacy/new features', 'src/features/manageNote/ui/AddNoteButton.tsx', '@/features/logFood'],
])('rejects imports between %s', async (_kind, filePath, imported) => {
  expect(await boundaryErrors(`import '${imported}';`, filePath)).toHaveLength(1);
});

test.each([
  'src/entities/product/model/productSlice.actions.test.ts',
  'src/entities/product/ui/ProductForm.test.tsx',
  'src/features/product/addEdit/ui/ProductInputDialog/ProductInputDialog.fixture.tsx',
  'src/widgets/MealsList/ui/MealsListItem.steps.tsx',
])('does not exempt test/support file %s from layer rules', async filePath => {
  expect(await boundaryErrors("import '@/app/RootProvider';", filePath)).toHaveLength(1);
});

test.each([
  ['downward layer', 'src/features/auth/lib/session.ts', '@/entities/product'],
  ['shared store', 'src/entities/product/lib/useProducts.ts', '@/shared/store'],
  ['app composition', 'src/app/createAppStore.ts', '@/features/logFood'],
  [
    'self alias',
    'src/widgets/NutritionSummaryWidget/NutritionSummaryWidget.tsx',
    '@/widgets/NutritionSummaryWidget/NutritionSummaryItem',
  ],
  [
    'nested slice self alias',
    'src/features/note/selectDate/ui/SelectDateView.tsx',
    '@/features/note/selectDate',
  ],
  ['same-slice relative', 'src/features/note/selectDate/ui/SelectDateView.tsx', '../index'],
  ['shared segments', 'src/shared/hooks/useInput.tsx', '@/shared/ui'],
  ['app segments', 'src/app/store.ts', '@/app/ui'],
  ['colocated test support', 'src/entities/product/ui/ProductForm.test.tsx', '@tests/render'],
  ['colocated test store', 'src/entities/product/ui/ProductForm.test.tsx', '@tests/store'],
  ['central app setup', 'tests/store.ts', '@/app/createAppStore'],
])('allows %s imports', async (_kind, filePath, imported) => {
  expect(await boundaryErrors(`import '${imported}';`, filePath)).toHaveLength(0);
});

test.each([
  ['src/features/auth/lib/session.ts', '@tests/mockApi/user'],
  ['src/app/WithMockApi.tsx', '@tests/mockApi/initBrowserMockApi'],
])('preserves runtime browser mock imports from %s', async (filePath, imported) => {
  expect(await boundaryErrors(`void import('${imported}');`, filePath)).toHaveLength(0);
});

test('rejects production rendering helpers as well as store helpers', async () => {
  expect(
    await boundaryErrors("import '@tests/render';", 'src/features/auth/lib/session.ts'),
  ).toHaveLength(1);
});

test('anchors resolution and zones when ESLint runs from the repository root', async () => {
  const fromRepository = new ESLint({
    ...boundaryOptions,
    cwd: resolve(frontendDirectory, '../..'),
    overrideConfigFile: join(frontendDirectory, 'eslint.config.js'),
  });
  const [result] = await fromRepository.lintText("import '@/app/store';", {
    filePath: join(frontendDirectory, 'src/shared/hooks/useInput.tsx'),
  });

  expect(result.fatalErrorCount).toBe(0);
  expect(result.messages.filter(message => message.ruleId === boundaryRule)).toHaveLength(1);
});

test('discovers new top-level and grouped slices without a slice allowlist', async () => {
  const directory = await realpath(await mkdtemp(join(tmpdir(), 'food-diary-fsd-')));
  onTestFinished(() => rm(directory, { recursive: true, force: true }));
  const slicePaths = [
    'features/futureFeature',
    'features/otherFeature',
    'features/note/futureAction',
    'features/note/otherAction',
  ];

  for (const layer of ['widgets', 'entities']) {
    await mkdir(join(directory, 'src', layer), { recursive: true });
  }
  for (const slice of slicePaths) {
    await mkdir(join(directory, 'src', slice), { recursive: true });
    await writeFile(join(directory, 'src', slice, 'index.ts'), 'export const value = 0;\n');
  }
  await writeFile(
    join(directory, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { paths: { '@/*': ['./src/*'] } },
      include: ['src'],
    }),
  );
  const fixtureEslint = new ESLint({
    cwd: directory,
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ['**/*.ts'],
        languageOptions: { parser: tseslint.parser },
        plugins: { 'import-x': importX },
        settings: {
          'import-x/resolver-next': [
            createTypeScriptImportResolver({ project: join(directory, 'tsconfig.json') }),
          ],
        },
        rules: {
          'import-x/no-restricted-paths': [
            'error',
            { basePath: directory, zones: createFsdZones(directory) },
          ],
        },
      },
    ],
  });

  for (const [source, imported] of [
    ['features/futureFeature', '@/features/otherFeature'],
    ['features/note/futureAction', '@/features/note/otherAction'],
  ]) {
    const [result] = await fixtureEslint.lintText(`import '${imported}';`, {
      filePath: join(directory, 'src', source, 'index.ts'),
    });

    expect(result.messages).toHaveLength(1);
    expect(result.messages[0].ruleId).toBe('import-x/no-restricted-paths');
  }
});
