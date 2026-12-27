import test from "node:test";
import assert from "node:assert/strict";
import { buildAll } from "../src/build.mjs";
import { mechanics, layers } from "../src/lib/data.mjs";
import { CURATED, FEATURED_IDS, curatedFor } from "../src/lib/curated.mjs";
import { LQIP } from "../src/lib/lqip.mjs";

const built = buildAll();
const landing = built.pages.find((p) => p.url === "lexicon/index.html").html;
const browse = built.pages.find((p) => p.url === "lexicon/browse/index.html").html;
const fileUrls = new Set(built.files.map((f) => f.url));

test("every mechanic has a curated game and a local WebP key visual", () => {
  assert.equal(Object.keys(CURATED).length, mechanics.length);
  assert.equal(new Set(mechanics.map((m) => curatedFor(m).appId)).size, mechanics.length, "64 distinct games");
  for (const m of mechanics) {
    const c = curatedFor(m);
    assert.ok(c.appId > 0, `${m.id}: appId`);
    assert.ok(c.game && c.zh, `${m.id}: game credit`);
    assert.ok(fileUrls.has(`assets/img/lexicon/${m.id}.webp`), `${m.id}: image built`);
  }
});

test("the landing page is a one-screen-one-mechanic deck of 12 curated frames", () => {
  assert.equal(FEATURED_IDS.length, 12);
  assert.equal(new Set(FEATURED_IDS).size, 12);
  assert.ok(landing.includes('id="v-hero-canvas"'), "hero field canvas");
  assert.ok(landing.includes("data-keyword"), "rotating hero keyword");
  assert.equal((landing.match(/data-frame /g) ?? []).length, 12);
  assert.equal((landing.match(/class="v-plate ln-/g) ?? []).length, 12);
  for (const id of FEATURED_IDS) {
    assert.ok(landing.includes(`id="frame-${id}"`), `${id}: frame`);
    assert.ok(landing.includes(`assets/img/lexicon/${id}.webp`), `${id}: visual`);
  }
  assert.ok(landing.includes('href="browse/"'));
  assert.ok(built.files.some((f) => f.url === "assets/visual.css"));
  assert.ok(built.files.some((f) => f.url === "assets/visual.js"));
});

test("the browse page lists all 64 mechanics as minimal image-first tiles", () => {
  assert.equal((browse.match(/class="v-tile ln-/g) ?? []).length, mechanics.length);
  for (const L of layers) assert.ok(browse.includes(`data-b-section="${L.id}"`), `${L.id} section`);
  assert.ok(browse.includes('id="b-q"') && browse.includes('id="b-layers"') && browse.includes('id="b-empty"'));
  for (const m of mechanics) assert.ok(browse.includes(`href="../${m.id}/"`), `${m.id} tile link`);
});

test("detail pages carry the same key visual, credit and Steam source", () => {
  for (const m of mechanics) {
    const html = built.pages.find((p) => p.url === `lexicon/${m.id}/index.html`).html;
    const c = curatedFor(m);
    assert.ok(html.includes(`assets/img/lexicon/${m.id}.webp`), `${m.id}: visual`);
    assert.ok(html.includes(`https://store.steampowered.com/app/${c.appId}/`), `${m.id}: Steam credit`);
    assert.ok(html.includes("仅用于机制说明与评论引用"), `${m.id}: image rights note`);
    assert.ok(html.includes("v-facts"), `${m.id}: facts`);
  }
});

test("visual shell ships self-hosted Roboto, OG cover, landing ruler and footer wordmark", () => {
  assert.ok(fileUrls.has("assets/fonts/roboto-latin-wght-normal.woff2"), "latin font built");
  assert.ok(fileUrls.has("assets/fonts/roboto-latin-ext-wght-normal.woff2"), "latin-ext font built");
  assert.ok(fileUrls.has("assets/og-cover.jpg"), "OG cover built");
  const css = built.files.find((f) => f.url === "assets/visual.css").content;
  assert.ok(css.includes('font-family: "Roboto Variable"'), "self-hosted font-face");
  assert.ok(css.includes(".v-footer__wordmark"), "footer wordmark style");
  assert.ok(css.includes(".v-ruler__tick"), "ruler style");
  assert.ok(landing.includes('id="v-ruler"'), "ruler only on the featured landing");
  assert.ok(landing.includes('class="v-footer__wordmark"'), "wordmark on landing");
  assert.ok(landing.includes("assets/og-cover.jpg"), "OG image meta");
  assert.ok(!browse.includes('id="v-ruler"'), "no ruler on inner pages");
});

test("every mechanic has a blurred LQIP placeholder wired into landing, browse and detail visuals", () => {
  for (const m of mechanics) assert.ok(LQIP[m.id]?.startsWith("data:image/webp;base64,"), `${m.id}: LQIP`);
  for (const id of FEATURED_IDS) assert.ok(landing.includes(`background-image:url('${LQIP[id]}')`), `${id}: frame LQIP`);
  for (const m of mechanics) assert.ok(browse.includes(`background-image:url('${LQIP[m.id]}')`), `${m.id}: tile LQIP`);
  const detail = built.pages.find((p) => p.url === "lexicon/parry-deflection/index.html").html;
  assert.ok(detail.includes(`background-image:url('${LQIP["parry-deflection"]}')`), "detail LQIP");
});
