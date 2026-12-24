import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { beforeAll, describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../..', import.meta.url));

/**
 * The project's real ESLint configuration, with type-aware rules switched off
 * so that virtual files (which are not part of any tsconfig) can be linted.
 * The boundary rules under test do not need type information.
 */
const eslint = new ESLint({
  cwd: root,
  ignore: false,
  overrideConfig: [{ files: ['**/*.{ts,tsx,js,mjs}'], ...tseslint.configs.disableTypeChecked }],
});

// ESLint reads its configuration and all plugins once, at the first use. That is setup, not part of the first test.
beforeAll(async () => {
  await eslint.calculateConfigForFile('src/app/App.tsx');
});

async function boundaryErrors(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? [])
    .filter((m) => m.ruleId === 'no-restricted-imports' || m.ruleId === 'import-x/no-cycle')
    .map((m) => m.message);
}

const forbidden: [string, string, string, RegExp][] = [
  [
    'primitives importing a feature',
    'src/ui/primitives/Button/Button.tsx',
    "import '@/features/locale';",
    /ui layer must not import from features/,
  ],
  [
    'tokens importing a component',
    'src/ui/tokens/helpers.ts',
    "import '@/ui/primitives/Button';",
    /Tokens must not import components/,
  ],
  [
    'primitives importing composites',
    'src/ui/primitives/Button/Button.tsx',
    "import '@/ui/composites/SearchField';",
    /Primitives must not import composites/,
  ],
  ['domain importing React', 'src/domain/price.ts', "import 'react';", /framework free/],
  [
    'domain importing the UI library',
    'src/domain/price.ts',
    "import '@/ui';",
    /domain layer must not import from ui/,
  ],
  [
    'automotive importing a service',
    'src/automotive/VehicleCard/VehicleCard.tsx',
    "import '@/services/InventorySource';",
    /automotive layer must not import from services/,
  ],
  [
    'automotive importing catalogues',
    'src/automotive/VehicleCard/VehicleCard.tsx',
    "import '@/i18n';",
    /automotive layer must not import from i18n/,
  ],
  [
    'services importing UI',
    'src/services/QuoteService.ts',
    "import '@/ui';",
    /services layer must not import from ui/,
  ],
  [
    'data importing services',
    'src/data/vehicles.ts',
    "import '@/services/InventorySource';",
    /data layer must not import from services/,
  ],
  [
    'features importing sections',
    'src/features/compare/CompareProvider.tsx',
    "import '@/sections/Hero';",
    /features layer must not import from sections/,
  ],
  [
    'sections importing services directly',
    'src/sections/Hero/Hero.tsx',
    "import '@/services/InventorySource';",
    /sections layer must not import from services/,
  ],
  [
    'pages importing features',
    'src/pages/HomePage/HomePage.tsx',
    "import '@/features/locale';",
    /pages layer must not import from features/,
  ],
  [
    'a deep import into the UI library',
    'src/features/compare/CompareTray.tsx',
    "import '@/ui/primitives/Button';",
    /public entry "@\/ui"/,
  ],
  [
    'a deep import into automotive',
    'src/sections/Hero/Hero.tsx',
    "import '@/automotive/VehicleCard/VehicleCard';",
    /public entry "@\/automotive"/,
  ],
  [
    'a relative import across modules',
    'src/features/compare/CompareTray.tsx',
    "import '../../ui/primitives/Button';",
    /Use the "@\/" alias/,
  ],
  [
    'the app providers importing demonstration data',
    'src/app/AppProviders.tsx',
    "import '@/data';",
    /app layer must not import from data/,
  ],
  [
    'the app providers importing demonstration data by a relative path',
    'src/app/AppProviders.tsx',
    "import '../data';",
    /app layer must not import from data/,
  ],
  [
    'a service contract importing demonstration data',
    'src/services/InventorySource.ts',
    "import '@/data';",
    /services layer must not import from data/,
  ],
  [
    'a feature importing demonstration data',
    'src/features/inventory-search/SearchPanel.tsx',
    "import '@/data';",
    /features layer must not import from data/,
  ],
  [
    'an automotive component importing demonstration data',
    'src/automotive/VehicleCard/VehicleCard.tsx',
    "import '@/data/vehicles';",
    /automotive layer must not import from data/,
  ],
  [
    'a feature importing the HTTP adapters',
    'src/features/inventory/InventoryProvider.tsx',
    "import '@/services/http';",
    /Only src\/app\/services\.ts chooses the HTTP adapters/,
  ],
  [
    'an app component importing the HTTP client',
    'src/app/App.tsx',
    "import '@/services/http/httpClient';",
    /Only src\/app\/services\.ts chooses the HTTP adapters/,
  ],
  [
    'the public entry of the services importing the HTTP adapters',
    'src/services/index.ts',
    "import './http';",
    /Only src\/app\/services\.ts chooses the HTTP adapters/,
  ],
  [
    'an HTTP adapter importing demonstration data',
    'src/services/http/decoders.ts',
    "import '@/data';",
    /services layer must not import from data/,
  ],
  [
    'an HTTP adapter importing a local adapter',
    'src/services/http/HttpInventorySource.ts',
    "import '../LocalInventorySource';",
    /HTTP adapters must not import the local ones/,
  ],
  [
    'an HTTP adapter importing the public entry, which holds the local adapters',
    'src/services/http/HttpInventorySource.ts',
    "import '..';",
    /HTTP adapters must not import the local ones/,
  ],
  [
    'production code importing the mock server',
    'src/app/App.tsx',
    "import '../../tools/mock-api/server';",
    /Use the "@\/" alias/,
  ],
  [
    'production code importing test support',
    'src/app/App.tsx',
    "import '@/test/render';",
    /app layer must not import from test/,
  ],
];

describe('architecture boundaries: forbidden imports fail lint', () => {
  it.each(forbidden)('%s', async (_name, filePath, code, expected) => {
    const errors = await boundaryErrors(filePath, code);
    expect(
      errors.some((message) => expected.test(message)),
      errors.join('\n') || 'no boundary error',
    ).toBe(true);
  });

  it('reports an import cycle', async () => {
    const results = await eslint.lintFiles(['tests/architecture/fixtures/cycle/first.ts']);
    const messages = results.flatMap((r) => r.messages.filter((m) => m.ruleId === 'import-x/no-cycle'));
    expect(messages).toHaveLength(1);
  });
});

const allowed: [string, string, string][] = [
  [
    'automotive using the UI library and domain types',
    'src/automotive/VehicleCard/VehicleCard.tsx',
    "import '@/ui';\nimport '@/domain/types';",
  ],
  [
    'features combining UI, automotive, services and i18n',
    'src/features/compare/CompareTray.tsx',
    "import '@/ui';\nimport '@/automotive';\nimport '@/services/InventorySource';\nimport '@/i18n';",
  ],
  ['the composition root choosing demonstration data', 'src/app/services.ts', "import '@/data';"],
  ['the composition root choosing the HTTP adapters', 'src/app/services.ts', "import '@/services/http';"],
  [
    'an HTTP adapter using the interfaces and the domain',
    'src/services/http/HttpInventorySource.ts',
    "import '../InventorySource';\nimport '@/domain';",
  ],
  ['the routes passing the hero and credit pictures', 'src/app/AppRoutes.tsx', "import '@/data';"],
  ['a local adapter reading demonstration data', 'src/services/localReferenceData.ts', "import '@/data';"],
  ['the app importing the global stylesheet', 'src/main.tsx', "import '@/ui/styles.css';"],
  [
    'a primitive using generated tokens',
    'src/ui/primitives/Button/Button.tsx',
    "import '@/ui/tokens/tokens';",
  ],
  [
    'a test using the shared render helper',
    'src/app/App.test.tsx',
    "import '@/test/render';\nimport '@/ui/tokens/tokens';",
  ],
];

describe('architecture boundaries: allowed imports pass', () => {
  it.each(allowed)('%s', async (_name, filePath, code) => {
    expect(await boundaryErrors(filePath, code)).toEqual([]);
  });
});

describe('raw HTML', () => {
  const rawHtmlErrors = async (code: string) => {
    const [result] = await eslint.lintText(code, { filePath: 'src/sections/Example.tsx' });
    return (result?.messages ?? []).filter((m) => m.ruleId === 'no-restricted-syntax').length;
  };

  it.each([
    ['dangerouslySetInnerHTML', 'export const A = () => <p dangerouslySetInnerHTML={{ __html: x }} />;'],
    [
      'dangerouslySetInnerHTML in an object',
      'export const props = { dangerouslySetInnerHTML: { __html: x } };',
    ],
    ['a quoted key', "export const props = { 'dangerouslySetInnerHTML': { __html: x } };"],
    ['innerHTML', 'element.innerHTML = x;'],
    ['outerHTML', 'element.outerHTML = x;'],
    ['insertAdjacentHTML', "element.insertAdjacentHTML('beforeend', x);"],
  ])('is refused through %s', async (_name, code) => {
    expect(await rawHtmlErrors(code)).toBe(1);
  });

  it('does not refuse ordinary text', async () => {
    expect(await rawHtmlErrors('element.textContent = x;')).toBe(0);
  });
});
