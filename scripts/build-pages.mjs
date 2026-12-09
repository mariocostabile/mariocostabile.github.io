// Builds the static Italian (/) and English (/en/) pages from index.html.
// Italian copy lives in index.html; English copy lives in i18n/en.json.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const SITE = "https://mariocostabile.github.io";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function replaceOnce(html, from, to) {
  const i = html.indexOf(from);
  if (i === -1 || html.indexOf(from, i + 1) !== -1) throw new Error(`expected exactly one occurrence of: ${from}`);
  return html.slice(0, i) + to + html.slice(i + from.length);
}

function t(dict, key) {
  if (typeof dict[key] !== "string") throw new Error(`missing English string: ${key}`);
  return esc(dict[key]);
}

export function buildEn(html, dict) {
  // Text content: every data-i18n element must hold plain text only.
  const expected = (html.match(/\sdata-i18n="/g) ?? []).length;
  let replaced = 0;
  html = html.replace(/<(\w+)([^>]*\sdata-i18n="(\w+)"[^>]*)>([^<]*)<\/\1>/g, (_, tag, attrs, key) => {
    replaced++;
    return `<${tag}${attrs}>${t(dict, key)}</${tag}>`;
  });
  if (replaced !== expected) throw new Error(`translated ${replaced}/${expected} data-i18n elements (nested markup inside one?)`);

  // Attributes.
  for (const [marker, attr] of [["data-i18n-label", "aria-label"], ["data-i18n-alt", "alt"]]) {
    html = html.replace(new RegExp(`<[^>]*\\s${marker}="(\\w+)"[^>]*>`, "g"), (tag, key) => {
      const re = new RegExp(`\\s${attr}="[^"]*"`);
      if (!re.test(tag)) throw new Error(`${marker}="${key}" without ${attr}`);
      return tag.replace(re, ` ${attr}="${t(dict, key)}"`);
    });
  }

  // Head and language-specific links.
  html = replaceOnce(html, '<html lang="it">', '<html lang="en">');
  html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${t(dict, "meta_description")}">`);
  html = replaceOnce(html, `<link rel="canonical" href="${SITE}/">`, `<link rel="canonical" href="${SITE}/en/">`);
  html = replaceOnce(html, 'hreflang="it" lang="it" aria-current="page">', 'hreflang="it" lang="it">');
  html = replaceOnce(html, 'hreflang="en" lang="en">', 'hreflang="en" lang="en" aria-current="page">');
  html = replaceOnce(html, "cv-mario-costabile-it.pdf", "cv-mario-costabile-en.pdf");

  // The page lives one level down: fix relative paths to local files.
  html = html.replace(/(href|src)="(?!https?:|\/|#|mailto:)([^"]+)"/g, '$1="../$2"');
  return html;
}

export function build(outDir, root = ".") {
  const html = readFileSync(join(root, "index.html"), "utf8");
  const dict = JSON.parse(readFileSync(join(root, "i18n/en.json"), "utf8"));
  mkdirSync(join(outDir, "en"), { recursive: true });
  writeFileSync(join(outDir, "index.html"), html);
  writeFileSync(join(outDir, "en/index.html"), buildEn(html, dict));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  build(process.argv[2] ?? "_site");
}
