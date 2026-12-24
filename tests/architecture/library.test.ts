import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/*
 * Keeps the component library, its stories and its guide in step. These checks
 * read the source only: whether a story really renders at its width is checked
 * in the browser by `.storybook/preview.tsx`.
 */
const root = fileURLToPath(new URL('../..', import.meta.url));
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const files = (pattern: string) => globSync(pattern, { cwd: root }).sort();

const guide = read('docs/components.md');

/** Each component folder of the library, with the text of its stories. */
const components = files('src/{ui/primitives,ui/composites,automotive}/*/index.ts').map((entry) => {
  const folder = path.dirname(entry);
  return { name: path.basename(folder), stories: files(`${folder}/*.stories.tsx`).map(read).join('\n') };
});

const ENTRIES = ['src/ui/index.ts', 'src/automotive/index.ts'] as const;

/**
 * One program for both entries, with the source files only. Reading packages and
 * the library files of TypeScript, about 480 files, takes nearly all the time.
 * The exported names do not need them while no file passes on the exports of a
 * package, which a test below checks.
 */
const options: ts.CompilerOptions = {
  allowImportingTsExtensions: true,
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  noEmit: true,
  noLib: true,
  paths: { '@/*': [path.join(root, 'src/*')] },
  types: [],
};
const isOwn = (specifier: string) => /^(\.|@\/)/.test(specifier);
const host = ts.createCompilerHost(options);
host.resolveModuleNameLiterals = (literals, from) =>
  literals.map(({ text }) =>
    isOwn(text) ? ts.resolveModuleName(text, from, options, host) : { resolvedModule: undefined },
  );
const program = ts.createProgram(
  ENTRIES.map((entry) => path.join(root, entry)),
  options,
  host,
);

/** The names an entry exports as values, so without its types. */
function exportedValues(entry: (typeof ENTRIES)[number]): string[] {
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(path.join(root, entry));
  const symbol = source && checker.getSymbolAtLocation(source);
  if (!symbol) throw new Error(`${entry} has no exports`);
  return checker
    .getExportsOfModule(symbol)
    .filter((name) => {
      const target = name.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(name) : name;
      return (target.flags & ts.SymbolFlags.Value) !== 0;
    })
    .map((name) => name.name);
}

describe('stories', () => {
  it('set their viewport with `globals`; Storybook ignores the old `defaultViewport` parameter', () => {
    const outdated = files('{src,.storybook}/**/*.{ts,tsx}').filter((file) =>
      read(file).includes('defaultViewport'),
    );
    expect(outdated).toEqual([]);
  });

  it('exist in Arabic in every component folder', () => {
    expect(components.length).toBeGreaterThan(40);
    const missing = components.filter(({ stories }) => !stories.includes("locale: 'ar'"));
    expect(missing.map(({ name }) => name)).toEqual([]);
  });

  it('exist at 320 px in every component folder', () => {
    const missing = components.filter(({ stories }) => !stories.includes("viewport: { value: 'reflow320' }"));
    expect(missing.map(({ name }) => name)).toEqual([]);
  });
});

describe('docs/components.md', () => {
  it('can be checked without reading packages: no file passes on the exports of one', () => {
    const passedOn = program.getSourceFiles().flatMap((source) =>
      source.statements
        .filter(ts.isExportDeclaration)
        .filter(
          ({ isTypeOnly, moduleSpecifier: from }) =>
            !isTypeOnly && from && ts.isStringLiteral(from) && !isOwn(from.text),
        )
        .map((statement) => `${path.relative(root, source.fileName)}: ${statement.getText(source)}`),
    );
    expect(passedOn).toEqual([]);
  });

  it.each(ENTRIES)('names everything %s exports', (entry) => {
    const names = exportedValues(entry);
    expect(names.length).toBeGreaterThan(10);
    expect(names.filter((name) => !guide.includes(`\`${name}\``))).toEqual([]);
  });

  it('says for every component whether it works on a dark surface', () => {
    const section = /## Dark surfaces\n([\s\S]*?)(?=\n## |$)/.exec(guide)?.[1] ?? '';
    const rows = section.split('\n').filter((line) => line.startsWith('|'));
    const names = ENTRIES.flatMap(exportedValues);
    const missing = names
      .filter((name) => /^[A-Z]/.test(name))
      .filter((name) => !rows.some((row) => row.includes(`\`${name}\``)));
    expect(missing).toEqual([]);
  });
});
