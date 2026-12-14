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
      const next = qualifyIam(html).replace(/<a\s[^>]*>/gi, qualify);
      if (next !== html) writeFileSync(file, next);
    }
  }
}
visit('site');
console.log('Qualified PlowWow links:', links);

// Upgrade credits already in the source as well as freshly rendered pages.
function qualifyIam(html) {
  const url = 'https://www.industryarmymarketing.com/';
  const credit = 'Powered by <a href="' + url + '" rel="nofollow">Industry Army Marketing</a>';
  const upgrade = section => section
    .replace(/<a\b[^>]*\shref\s*=\s*(["'])https?:\/\/(?:www\.)?industryarmy(?:marketing)?\.(?:com|ca|co)\/?\1[^>]*>/gi, tag => {
      const link = tag.replace(/https?:\/\/(?:www\.)?industryarmy(?:marketing)?\.(?:com|ca|co)\/?/i, url);
      if (!/\srel\s*=/i.test(link)) return link.replace(/^<a\b/i, '<a rel="nofollow"');
      return link.replace(/\srel\s*=\s*(["'])(.*?)\1/i, (_, q, rel) => {
        const tokens = new Set(rel.toLowerCase().split(/\s+/).filter(t => t && t !== 'dofollow'));
        tokens.add('nofollow');
        return ' rel=' + q + [...tokens].join(' ') + q;
      });
    })
    .replace(/(<a\b[^>]*>[\s\S]*?<\/a>)|Powered by Industry Army Marketing/gi,
      (match, anchor) => anchor || credit);
  return html.replace(/<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>|<footer\b[^>]*>[\s\S]*?<\/footer>|<div\b[^>]*data-iam-credit[^>]*>[\s\S]*?<\/div>/gi,
    part => /^<(script|style)\b/i.test(part) ? part : upgrade(part));
}
