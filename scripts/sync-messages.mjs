#!/usr/bin/env node
// The texts of Rooms come from the web client, so the phone says what the
// browser says. Copies the sections of lib/xenaxio/messages-{de,en,ru,uk}.json that
// Rooms uses into packages/rooms-native/locales/.
//
//   node scripts/sync-messages.mjs [--webmail <checkout>]   copy (default ../webmail)
//   node scripts/sync-messages.mjs --check [--webmail …]     every language has the same
//       keys as English here and in the app; with a webmail checkout, also that the copy is current.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SECTIONS = ['common', 'chat', 'rooms'];
const LOCALES = ['de', 'en', 'ru', 'uk'];
const OUT = path.join(ROOT, 'packages/rooms-native/locales');
const APP = path.join(ROOT, 'apps/xenrooms/locales');

const arg = (name) => {
  const at = process.argv.indexOf(name);
  return at === -1 ? undefined : process.argv[at + 1];
};
const check = process.argv.includes('--check');
const webmail = path.resolve(arg('--webmail') ?? process.env.WEBMAIL_DIR ?? path.join(ROOT, '../webmail'));
const source = (locale) => path.join(webmail, `lib/xenaxio/messages-${locale}.json`);

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const keys = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([k, v]) => (typeof v === 'string' ? [`${prefix}${k}`] : keys(v, `${prefix}${k}.`)));
const sorted = (obj) =>
  typeof obj === 'string' ? obj : Object.fromEntries(Object.keys(obj).sort().map((k) => [k, sorted(obj[k])]));
const extract = (locale) => {
  const all = read(source(locale));
  return sorted(Object.fromEntries(SECTIONS.map((s) => [s, all[s] ?? {}])));
};
const text = (obj) => `${JSON.stringify(obj, null, 2)}\n`;

const problems = [];
const list = (k) => `${k.slice(0, 10).join(', ')}${k.length > 10 ? ' …' : ''}`;
function sameKeys(label, dir) {
  const en = new Set(keys(read(path.join(dir, 'en.json'))));
  for (const locale of LOCALES.filter((l) => l !== 'en')) {
    const own = new Set(keys(read(path.join(dir, `${locale}.json`))));
    const onlyOwn = [...own].filter((k) => !en.has(k));
    const onlyEn = [...en].filter((k) => !own.has(k));
    if (onlyOwn.length) problems.push(`${label}: only in ${locale}: ${list(onlyOwn)}`);
    if (onlyEn.length) problems.push(`${label}: missing in ${locale}: ${list(onlyEn)}`);
  }
}

const haveWebmail = LOCALES.every((l) => existsSync(source(l)));
if (!check) {
  if (!haveWebmail) throw new Error(`No web client at ${webmail} (use --webmail <checkout>)`);
  for (const locale of LOCALES) writeFileSync(path.join(OUT, `${locale}.json`), text(extract(locale)));
  console.log(`Copied ${SECTIONS.join(', ')} from ${webmail}`);
} else {
  sameKeys('rooms-native', OUT);
  sameKeys('xenrooms app', APP);
  if (haveWebmail) {
    for (const locale of LOCALES) {
      if (readFileSync(path.join(OUT, `${locale}.json`), 'utf8') !== text(extract(locale))) {
        problems.push(`rooms-native/${locale}.json differs from the web client: run pnpm messages:sync`);
      }
    }
  } else {
    console.log(`No web client at ${webmail}: compared the languages with English only.`);
  }
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('Messages OK');
}
