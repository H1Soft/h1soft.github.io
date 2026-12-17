// Builds the static Cloudflare Pages output (`_cf_pages_dist/`) for `h1-soft.com` and `www.h1-soft.com`.
// Reproduces the exact English-first Meowbro landing & privacy transformations previously done at runtime
// by the Cloudflare Worker (`worker/meowbro/index.ts`), so `h1-soft.com` runs with 0 Worker invocations
// and unlimited static requests on Cloudflare Pages without altering `h1soft.github.io`.
import {copyFileSync,existsSync,mkdirSync,readdirSync,readFileSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {dirname,join,relative,resolve} from 'node:path';

const ROOT = resolve('.');
const OUT = resolve('_cf_pages_dist');
const MAX_FILE_BYTES = Math.floor(24.5 * 1024 * 1024); // Cloudflare Pages per-file limit is 25 MiB

const SKIP_TOP = new Set(['.git', '.github', '_source', 'tools', 'tests', '_cf_pages_dist', 'node_modules']);
const SKIP_PREFIXES = ['meowbro/microsoft', 'meowbro/crazygames'];

function rewriteMeowbroLinks(html) {
  return html
    .replace(
      /(<a [^>]*href="\/meowbro\/" hreflang="ko"[^>]*>.*?<\/a>)(<a [^>]*href="\/meowbro\/en\/" hreflang="en"[^>]*>.*?<\/a>)/,
      '$2$1',
    )
    .replace(/href="\/meowbro\/"/g, 'href="/meowbro/ko/"')
    .replace(/href="\/meowbro\/en\/"/g, 'href="/meowbro/"');
}

function englishFirstPrivacy(html, enLandingHtml) {
  let out = html
    .replace('<p><a href="#en" lang="en">Read in English ↓</a></p>', '')
    .replace('<p><a href="#ko" lang="ko">한국어로 읽기 ↑</a></p>', '');
  const ko = out.indexOf('<h1 id="ko">');
  const en = out.indexOf('<section id="en"');
  const end = out.indexOf('</section>', en);
  if (ko < 0 || en < ko || end < 0) return out;
  const close = end + '</section>'.length;
  out =
    out
      .slice(0, ko)
      .replace('<html lang="ko">', '<html lang="en">')
      .replace(/<title>[^<]*<\/title>/, '<title>Meowbro Privacy Policy</title>') +
    out.slice(en, close) +
    '<section lang="ko">' +
    out.slice(ko, en) +
    '</section>' +
    out.slice(close);
  out = out
    .replace(/<a class="back-link" href="[^"]*">[^<]*<\/a>/, '<a class="back-link" href="/meowbro/">← Meowbro home</a>')
    .replace(/<footer class="privacy-footer"><a href="[^"]*">[^<]*<\/a>/, '<footer class="privacy-footer"><a href="/meowbro/">Meowbro</a>')
    .replace(/H1Soft의 다른 앱/g, 'More apps from H1Soft');

  if (!enLandingHtml) return out;
  const names = {};
  for (const m of enLandingHtml.matchAll(
    /<a class="h1soft-app-link" href="([^"]*)"[^>]*data-h1soft-product="([^"]*)"[^>]*>[\s\S]*?class="h1soft-app-name">([^<]*)</g,
  )) {
    names[m[2]] = [m[1], m[3]];
  }
  return out.replace(/<a href="[^"]*" hreflang="ko" lang="ko" data-h1soft-product="([^"]*)">([\s\S]*?)<\/a>/g, (all, id, inner) => {
    const enItem = names[id];
    if (!enItem) return all;
    return (
      `<a href="${enItem[0]}" hreflang="en" lang="en" data-h1soft-product="${id}">` +
      (inner.includes('<') ? inner.replace(/>([^<>]*[^\s<>][^<>]*)</, '>' + enItem[1] + '<') : enItem[1]) +
      '</a>'
    );
  });
}

rmSync(OUT, {recursive: true, force: true});
mkdirSync(OUT, {recursive: true});

const enLandingPath = join(ROOT, 'meowbro/en/index.html');
const enLandingHtml = existsSync(enLandingPath) ? readFileSync(enLandingPath, 'utf8') : '';
const oversizedRedirects = [];
let copiedFiles = 0;
let transformedHtml = 0;

function walk(dir) {
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    const abs = join(dir, entry.name);
    const rel = relative(ROOT, abs).replaceAll('\\', '/');
    const top = rel.split('/')[0];
    if (SKIP_TOP.has(top)) continue;
    if (SKIP_PREFIXES.some((p) => rel === p || rel.startsWith(p + '/'))) continue;
    if (entry.name === '.DS_Store') continue;

    if (entry.isDirectory()) {
      walk(abs);
      continue;
    }
    if (!entry.isFile()) continue;

    const st = statSync(abs);
    if (st.size > MAX_FILE_BYTES) {
      oversizedRedirects.push(`/${rel} https://h1soft.github.io/${rel} 302`);
      console.log(`[cf-pages] skipped >24.5MB file (redirected): ${rel} (${(st.size / 1e6).toFixed(2)} MB)`);
      continue;
    }

    // Handle swapped Meowbro entry points explicitly below.
    if (rel === 'meowbro/index.html') continue;

    const dest = join(OUT, rel);
    mkdirSync(dirname(dest), {recursive: true});

    if (rel.endsWith('.html') || rel.endsWith('.htm')) {
      let html = rewriteMeowbroLinks(readFileSync(abs, 'utf8'));
      if (rel === 'meowbro/privacy.html') {
        html = englishFirstPrivacy(html, enLandingHtml);
      }
      writeFileSync(dest, html, 'utf8');
      transformedHtml++;
    } else {
      copyFileSync(abs, dest);
    }
    copiedFiles++;
  }
}

walk(ROOT);

// Write swapped English-first `/meowbro/` and Korean `/meowbro/ko/` pages.
if (enLandingHtml) {
  const meowEnDest = join(OUT, 'meowbro/index.html');
  mkdirSync(dirname(meowEnDest), {recursive: true});
  writeFileSync(meowEnDest, rewriteMeowbroLinks(enLandingHtml), 'utf8');
  copiedFiles++;
  transformedHtml++;
}
const koLandingPath = join(ROOT, 'meowbro/index.html');
if (existsSync(koLandingPath)) {
  const meowKoDest = join(OUT, 'meowbro/ko/index.html');
  mkdirSync(dirname(meowKoDest), {recursive: true});
  writeFileSync(meowKoDest, rewriteMeowbroLinks(readFileSync(koLandingPath, 'utf8')), 'utf8');
  copiedFiles++;
  transformedHtml++;
}

// Redirects for excluded >25MB web-game binary folders (and oversized files if any).
const redirects = [
  '/meowbro/microsoft/* https://h1soft.github.io/meowbro/microsoft/:splat 302',
  '/meowbro/crazygames/* https://h1soft.github.io/meowbro/crazygames/:splat 302',
  ...oversizedRedirects,
];
writeFileSync(join(OUT, '_redirects'), redirects.join('\n') + '\n', 'utf8');

// Security & cache headers matching the former Worker's responses.
const headers = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer

/*.html
  Cache-Control: public, max-age=3600

/assets/*
  Cache-Control: public, max-age=86400

/meowbro/assets/*
  Cache-Control: public, max-age=86400
`;
writeFileSync(join(OUT, '_headers'), headers, 'utf8');

console.log(`[cf-pages] built ${copiedFiles} files (${transformedHtml} HTML transformed) into _cf_pages_dist`);
