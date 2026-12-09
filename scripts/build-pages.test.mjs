import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildEn } from "./build-pages.mjs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const dict = JSON.parse(readFileSync(new URL("../i18n/en.json", import.meta.url), "utf8"));
const en = buildEn(html, dict);

test("every Italian string has an English counterpart and gets replaced", () => {
  for (const [, key] of html.matchAll(/data-i18n(?:-label|-alt)?="(\w+)"/g)) assert.ok(key in dict, `missing ${key}`);
  assert.match(en, /<span data-i18n="cta_contact">Get in touch<\/span>/);
  assert.match(en, /Artificial Intelligence &amp; Machine Learning/);
  assert.match(en, /<nav aria-label="Sections"/);
  assert.match(en, /alt="Photo of Mario Costabile"/);
  assert.doesNotMatch(en, /Contattami|Chi sono|Sezioni|Foto di/);
});

test("head is English and points to /en/", () => {
  assert.match(en, /<html lang="en">/);
  assert.match(en, /<link rel="canonical" href="https:\/\/mariocostabile.github.io\/en\/">/);
  assert.match(en, /<meta name="description" content="Mario Costabile — BSc/);
  for (const l of ["it", "en", "x-default"]) assert.match(en, new RegExp(`hreflang="${l}" href=`));
});

test("language switch marks the current page", () => {
  assert.match(html, /hreflang="it" lang="it" aria-current="page">IT/);
  assert.match(en, /hreflang="it" lang="it">IT/);
  assert.match(en, /hreflang="en" lang="en" aria-current="page">EN/);
});

test("local paths go one level up, external and anchors untouched", () => {
  assert.match(en, /href="\.\.\/style\.css"/);
  assert.match(en, /src="\.\.\/main\.js"/);
  assert.match(en, /href="\.\.\/assets\/cv\/cv-mario-costabile-en\.pdf"/);
  assert.match(en, /href="#contact"/);
  assert.match(en, /href="https:\/\/github\.com\/mariocostabile"/);
  assert.match(en, /href="\/en\/"/);
});

test("fails loudly on nested markup or missing strings", () => {
  assert.throws(() => buildEn('<html lang="it"><p data-i18n="about">a <b>b</b></p>', dict), /data-i18n elements/);
  assert.throws(() => buildEn('<html lang="it"><p data-i18n="nope">x</p>', dict), /missing English string: nope/);
});
