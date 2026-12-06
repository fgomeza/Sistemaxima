import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

// A server file that imports from a 'use client' module only gets a client *reference*. Rendering
// it as a component works, but using it as data (.map, fields, calling it) throws at runtime, and
// lint, tsc and `next build` don't notice. That is how the old /mas page crashed: it imported the
// `moreLinks` array from the client nav. Rule: from a client module, server files import only
// components (default or PascalCase); shared data and helpers go in a plain module.

type Sources = Map<string, string>;

const EXTENSIONS = ['.ts', '.tsx', '/index.ts', '/index.tsx'];

function isClientModule(source: string): boolean {
  const file = ts.createSourceFile('x.tsx', source, ts.ScriptTarget.Latest);
  const first = file.statements[0];
  return (
    !!first &&
    ts.isExpressionStatement(first) &&
    ts.isStringLiteral(first.expression) &&
    first.expression.text === 'use client'
  );
}

function resolve(from: string, specifier: string, sources: Sources): string | null {
  let base: string;
  if (specifier.startsWith('@/')) base = path.posix.join('src', specifier.slice(2));
  else if (specifier.startsWith('.')) base = path.posix.join(path.posix.dirname(from), specifier);
  else return null; // a package
  if (sources.has(base)) return base;
  for (const ext of EXTENSIONS) if (sources.has(base + ext)) return base + ext;
  return null;
}

const isPascalCase = (name: string) => /^[A-Z][a-z0-9]/.test(name) || /^[A-Z]$/.test(name);

/** Imports from client modules into non-client files that are not components. */
export function findBoundaryViolations(sources: Sources): string[] {
  const client = new Set([...sources].filter(([, src]) => isClientModule(src)).map(([p]) => p));
  const out: string[] = [];
  for (const [file, source] of sources) {
    if (client.has(file)) continue;
    const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    for (const stmt of sf.statements) {
      if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier)) continue;
      const clause = stmt.importClause;
      if (!clause || clause.isTypeOnly) continue;
      const target = resolve(file, stmt.moduleSpecifier.text, sources);
      if (!target || !client.has(target)) continue;
      const bindings = clause.namedBindings;
      if (bindings && ts.isNamespaceImport(bindings)) {
        out.push(`${file} → * as ${bindings.name.text} from ${target}`);
      } else if (bindings) {
        for (const el of bindings.elements) {
          if (el.isTypeOnly) continue;
          const imported = (el.propertyName ?? el.name).text;
          if (!isPascalCase(imported)) out.push(`${file} → ${imported} from ${target}`);
        }
      }
    }
  }
  return out;
}

function readSrc(): Sources {
  const root = path.resolve(__dirname, '../..');
  const sources: Sources = new Map();
  const walk = (dir: string) => {
    for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = path.posix.join(dir, entry.name);
      if (entry.isDirectory()) walk(rel);
      else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
        sources.set(rel, readFileSync(path.join(root, rel), 'utf8'));
      }
    }
  };
  walk('src');
  return sources;
}

describe('client/server boundary', () => {
  it('server files import only components from "use client" modules', () => {
    const violations = findBoundaryViolations(readSrc());
    expect(
      violations,
      'These server files import non-component values from "use client" modules. On the server they ' +
        'are only references and fail at runtime. Move the shared value to a module without "use client".',
    ).toEqual([]);
  });

  it('flags data imported from a client module and allows components and types', () => {
    const fixtures: Sources = new Map([
      ['src/components/nav.tsx', "'use client';\nexport const moreLinks = [];\nexport function BottomNav() { return null; }"],
      ['src/app/mas/page.tsx', "import { moreLinks } from '@/components/nav';"],
      ['src/app/ok/page.tsx', "import { BottomNav } from '../../components/nav';\nimport type { X } from '@/components/nav';"],
      ['src/app/ns/page.tsx', "import * as Nav from '@/components/nav';"],
      ['src/components/other.tsx', "'use client';\nimport { moreLinks } from './nav';"],
    ]);
    expect(findBoundaryViolations(fixtures)).toEqual([
      'src/app/mas/page.tsx → moreLinks from src/components/nav.tsx',
      'src/app/ns/page.tsx → * as Nav from src/components/nav.tsx',
    ]);
  });
});
