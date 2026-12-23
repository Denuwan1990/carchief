// @ts-check
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import formatjs from 'eslint-plugin-formatjs';
import { importX } from 'eslint-plugin-import-x';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import reactHooks from 'eslint-plugin-react-hooks';
import storybook from 'eslint-plugin-storybook';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/*
 * Architecture boundaries (documented in docs/architecture.md).
 * Each layer lists the layers it may import. Everything else under src is
 * forbidden, and the rule is generated so the table below stays the only
 * definition.
 */
const LAYERS = [
  'ui',
  'domain',
  'automotive',
  'data',
  'services',
  'i18n',
  'features',
  'sections',
  'pages',
  'app',
  'test',
];

/** @type {Record<string, string[]>} */
const MAY_IMPORT = {
  ui: [],
  domain: [],
  automotive: ['ui', 'domain'],
  data: ['domain'],
  services: ['domain'],
  i18n: [],
  features: ['ui', 'automotive', 'domain', 'services', 'i18n'],
  sections: ['ui', 'automotive', 'features', 'i18n'],
  pages: ['sections', 'ui'],
  app: ['ui', 'domain', 'automotive', 'services', 'i18n', 'features', 'sections', 'pages'],
};

/**
 * The only files that may also import the demonstration data: the local
 * adapters, the composition root, and the routes, which pass the hero pictures
 * and photo credits on. Everything else receives it from a provider.
 * @type {Record<string, string[]>}
 */
const MAY_IMPORT_DATA = {
  services: ['src/services/LocalInventorySource.ts', 'src/services/localReferenceData.ts'],
  app: ['src/app/services.ts', 'src/app/AppRoutes.tsx', 'src/app/**/*.stories.tsx'],
};

/** The one file that chooses between the local and the HTTP adapters. */
const CHOOSES_ADAPTERS = 'src/app/services.ts';

const HTTP_ADAPTERS = {
  group: ['@/services/http', '@/services/http/*', './http', './http/*'],
  message: 'Only src/app/services.ts chooses the HTTP adapters (see docs/architecture.md).',
};

/** The public entry of the services also holds the local adapters, and with them the demonstration data. */
const LOCAL_ADAPTERS = {
  regex: String.raw`^(?:\.\.(?:/index)?|\.\./[Ll]ocal.*|@/services(?:/(?:index|[Ll]ocal.*))?)$`,
  message: 'HTTP adapters must not import the local ones: import the interface file itself.',
};

const PUBLIC_ENTRY_ONLY = [
  {
    group: ['@/ui/*', '!@/ui/styles.css'],
    message: 'Import the UI library from its public entry "@/ui" (or the stylesheet "@/ui/styles.css").',
  },
  {
    group: ['@/automotive/*'],
    message: 'Import automotive components from their public entry "@/automotive".',
  },
];

const NO_RELATIVE_ESCAPE = {
  group: ['../../*'],
  message: 'Use the "@/" alias for imports that cross module folders.',
};

/**
 * @param {string} layer
 * @param {string[]} [extra] Allowed on top of the table: layers, and `http` for the HTTP adapters.
 */
function restrictionsFor(layer, extra = []) {
  const allowed = [...(MAY_IMPORT[layer] ?? []), ...extra];
  const forbidden = LAYERS.filter((other) => other !== layer && !allowed.includes(other));
  return [
    ...forbidden.map((other) => ({
      group: [`@/${other}`, `@/${other}/*`, `../${other}`, `../${other}/*`],
      message: `The ${layer} layer must not import from ${other} (see docs/architecture.md).`,
    })),
    ...(layer === 'ui'
      ? []
      : PUBLIC_ENTRY_ONLY.filter((rule) => !(layer === 'automotive' && rule.group[0] === '@/automotive/*'))),
    ...(extra.includes('http') ? [] : [HTTP_ADAPTERS]),
    NO_RELATIVE_ESCAPE,
  ];
}

const RAW_HTML_MESSAGE = 'Do not write raw HTML: render text and elements with React (see docs/security.md).';
const RAW_HTML = [
  "JSXAttribute[name.name='dangerouslySetInnerHTML']",
  "Property[key.name='dangerouslySetInnerHTML']",
  "Property[key.value='dangerouslySetInnerHTML']",
  'AssignmentExpression[left.property.name=/^(inner|outer)HTML$/]',
  "CallExpression[callee.property.name='insertAdjacentHTML']",
].map((selector) => ({ selector, message: RAW_HTML_MESSAGE }));

const TEST_FILES = ['src/**/*.test.{ts,tsx}', 'src/test/**'];

/** @type {import('eslint').Linter.Config[]} */
const layerConfigs = Object.keys(MAY_IMPORT).map((layer) => ({
  name: `carchief/layer/${layer}`,
  files: [`src/${layer}/**/*.{ts,tsx}`],
  ignores: TEST_FILES,
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: restrictionsFor(layer),
        ...(layer === 'domain'
          ? { paths: [{ name: 'react', message: 'The domain layer is framework free.' }] }
          : {}),
      },
    ],
  },
}));

/** @type {import('eslint').Linter.Config[]} */
const dataConfigs = Object.entries(MAY_IMPORT_DATA).map(([layer, files]) => ({
  name: `carchief/data-access/${layer}`,
  files,
  rules: { 'no-restricted-imports': ['error', { patterns: restrictionsFor(layer, ['data']) }] },
}));

/** @type {import('eslint').Linter.Config[]} */
const adapterConfigs = [
  {
    name: 'carchief/adapters/choice',
    files: [CHOOSES_ADAPTERS],
    rules: {
      'no-restricted-imports': ['error', { patterns: restrictionsFor('app', ['data', 'http']) }],
    },
  },
  {
    name: 'carchief/adapters/http',
    files: ['src/services/http/**/*.ts'],
    ignores: TEST_FILES,
    rules: {
      'no-restricted-imports': ['error', { patterns: [...restrictionsFor('services'), LOCAL_ADAPTERS] }],
    },
  },
];

/* Inside the UI library: tokens < primitives < composites. */
/** @type {import('eslint').Linter.Config[]} */
const uiInternalConfigs = [
  {
    name: 'carchief/layer/ui-tokens',
    files: ['src/ui/tokens/**/*.{ts,tsx}'],
    ignores: TEST_FILES,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...restrictionsFor('ui'),
            { regex: '^@/ui$', message: 'Tokens must not import components.' },
            {
              group: ['@/ui/primitives/*', '@/ui/composites/*'],
              message: 'Tokens must not import components.',
            },
          ],
        },
      ],
    },
  },
  {
    name: 'carchief/layer/ui-primitives',
    files: ['src/ui/primitives/**/*.{ts,tsx}'],
    ignores: TEST_FILES,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...restrictionsFor('ui'),
            { regex: '^@/ui$', message: 'Primitives must not import composites or the library entry.' },
            {
              group: ['@/ui/composites/*'],
              message: 'Primitives must not import composites or the library entry.',
            },
          ],
        },
      ],
    },
  },
];

export default defineConfig([
  globalIgnores([
    'dist',
    'dist-http',
    'storybook-static',
    'coverage',
    'playwright-report',
    'test-results',
    'src/ui/tokens/tokens.ts',
    'tests/architecture/fixtures',
    '!.storybook',
  ]),

  {
    name: 'carchief/base',
    files: ['**/*.{js,mjs,ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      ecmaVersion: 2023,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { 'import-x': importX },
    settings: {
      // Parse TypeScript dependencies when following imports (needed by no-cycle).
      'import-x/extensions': ['.ts', '.tsx', '.js', '.mjs'],
      'import-x/parsers': { '@typescript-eslint/parser': ['.ts', '.tsx'] },
      'import-x/resolver-next': [createTypeScriptImportResolver({ project: './tsconfig.json' })],
    },
    rules: {
      'import-x/no-cycle': ['error', { maxDepth: Infinity }],
      'import-x/no-self-import': 'error',
      'import-x/no-duplicates': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      eqeqeq: ['error', 'always'],
      'no-console': ['error', { allow: ['error', 'warn'] }],
    },
  },

  {
    name: 'carchief/node-tooling',
    files: [
      '*.{js,ts}',
      'scripts/**/*.{mjs,ts}',
      'tools/**/*.{mjs,ts}',
      'tests/**/*.ts',
      '.storybook/main.ts',
    ],
    languageOptions: { globals: globals.node },
    rules: { 'no-console': 'off' },
  },

  {
    name: 'carchief/react',
    files: ['src/**/*.{ts,tsx}', '.storybook/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest'], jsxA11y.configs.strict],
    languageOptions: { globals: globals.browser },
    rules: {
      // React escapes text. Raw HTML would open the way for scripts from an address, a form or a service.
      'no-restricted-syntax': ['error', ...RAW_HTML],
      // A scrollable region must be focusable so keyboard users can scroll it (WCAG 2.1.1).
      'jsx-a11y-x/no-noninteractive-tabindex': ['error', { tags: [], roles: ['tabpanel', 'region'] }],
    },
  },

  {
    name: 'carchief/i18n',
    files: ['src/**/*.tsx'],
    // Storybook foundation docs are English-only developer documentation.
    ignores: ['src/**/*.test.tsx', 'src/**/*.stories.tsx', 'src/test/**', 'src/ui/tokens/foundations/**'],
    plugins: { formatjs },
    rules: {
      'formatjs/enforce-default-message': ['error', 'literal'],
      'formatjs/enforce-placeholders': 'error',
      'formatjs/no-invalid-icu': 'error',
      'formatjs/no-literal-string-in-jsx': 'error',
      'formatjs/no-multiple-plurals': 'error',
      'formatjs/enforce-plural-rules': ['error', { one: true, other: true }],
    },
  },

  ...layerConfigs,
  ...dataConfigs,
  ...adapterConfigs,
  ...uiInternalConfigs,

  {
    name: 'carchief/storybook',
    files: ['src/**/*.stories.tsx'],
    // The plugin's published types declare optional properties as possibly undefined, which
    // exactOptionalPropertyTypes rejects; the runtime value is a valid flat config.
    extends: [
      /** @type {import('eslint').Linter.Config[]} */ (
        /** @type {unknown} */ (storybook.configs['flat/recommended'])
      ),
    ],
  },

  {
    name: 'carchief/tests',
    files: [...TEST_FILES, 'scripts/**/*.test.ts', 'tests/**/*.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },

  prettier,
]);
