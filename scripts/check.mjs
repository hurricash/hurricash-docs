import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const list = (path) => readdirSync(resolve(root, path)).map((file) => resolve(root, path, file));
const read = (file) => readFileSync(file, 'utf8');
const articles = [resolve(root, 'README.md'), ...list('docs').filter((file) => file.endsWith('.md'))];
const reports = list('verification/results').filter((file) => file.endsWith('.json'));
const anchors = new Map();
for (const file of articles) {
  const headings = [...read(file).matchAll(/^#{1,6}\s+(.+)$/gm)];
  anchors.set(file, new Set(headings.map(([, text]) =>
    text.trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, '').replace(/ /g, '-'))));
}
for (const file of reports) JSON.parse(read(file));
let count = 0;
for (const file of articles) {
  for (const [, href] of read(file).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^[a-z]+:/i.test(href)) continue;
    const [path, fragment] = href.split('#');
    const target = path ? resolve(dirname(file), path) : file;
    if (!anchors.has(target) && !reports.includes(target) && target !== resolve(root, 'verification/results')) {
      throw new Error('Missing link in ' + file + ' to ' + href);
    }
    if (fragment && !anchors.get(target)?.has(fragment)) {
      throw new Error('Unknown section in ' + file + ' at ' + href);
    }
    count++;
  }
}
console.log(articles.length, 'articles,', count, 'local links,', reports.length, 'reports');
