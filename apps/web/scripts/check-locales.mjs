// Fails if any language is missing a translation key that English has, or has extra keys.
// Run: pnpm check:locales
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const localesDir = new URL('../src/locales/', import.meta.url).pathname;
const sourceLocale = 'en';

function flatten(object, prefix = '') {
  return Object.entries(object).flatMap(([key, value]) =>
    value && typeof value === 'object' ? flatten(value, `${prefix}${key}.`) : [`${prefix}${key}`],
  );
}

function loadKeys(locale) {
  const dir = join(localesDir, locale);
  return new Map(
    readdirSync(dir)
      .filter((file) => file.endsWith('.json'))
      .map((file) => [file, new Set(flatten(JSON.parse(readFileSync(join(dir, file), 'utf8'))))]),
  );
}

const source = loadKeys(sourceLocale);
const others = readdirSync(localesDir).filter((name) => name !== sourceLocale);
const problems = [];

for (const locale of others) {
  const target = loadKeys(locale);
  for (const [file, keys] of source) {
    const targetKeys = target.get(file) ?? new Set();
    for (const key of keys)
      if (!targetKeys.has(key)) problems.push(`${locale}/${file}: missing "${key}"`);
    for (const key of targetKeys)
      if (!keys.has(key)) problems.push(`${locale}/${file}: extra "${key}"`);
  }
}

if (problems.length > 0) {
  console.error(`Translation check failed:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`Translations OK: ${[sourceLocale, ...others].join(', ')}`);
