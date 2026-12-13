import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Apply the same link policy to the static page archive and future guides.
// Operates on the deployment copy only. Keep destination and other rel tokens.
let links = 0;
function qualify(tag) {
  if (!/\shref\s*=\s*["'](?:https?:)?\/\/(?:www\.)?plowwow\.com(?:[/?#]|["'])/i.test(tag)) return tag;
  const rel = /(\srel\s*=\s*)(["'])(.*?)\2/i;
  const tokens = rel.exec(tag)?.[3] || '';
  if (/\bnofollow\b/i.test(tokens)) return tag;
  links++;
  return rel.test(tag)
    ? tag.replace(rel, (_, prefix, quote) => prefix + quote + (tokens + ' nofollow').trim() + quote)
    : tag.replace(/>$/, ' rel="nofollow">');
}
function visit(dir) {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, item.name);
    if (item.isDirectory()) visit(file);
    else if (item.isFile() && /\.html$/i.test(item.name)) {
      const html = readFileSync(file, 'utf8');
      const next = html.replace(/<a\s[^>]*>/gi, qualify);
      if (next !== html) writeFileSync(file, next);
    }
  }
}
visit('site');
console.log('Qualified PlowWow links:', links);
