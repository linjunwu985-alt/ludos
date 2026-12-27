// Visual lexicon: an Apple-Slides / linjun-blog-inspired dark-space reading experience.
// One screen = one mechanic, one real high-resolution game image per screen.
import { html, raw, jsonForScript } from "../lib/html.mjs";
import { mechanics, layers, byId, layerOf, stats, neighbors, talksFor } from "../lib/data.mjs";
import { statusOf, vtag, draftTag } from "../lib/ui.mjs";
import { stateFlow, resourceFlow } from "../lib/viz.mjs";
import { gamesUsing, strengthOf, platformGamesUsing } from "../lib/chartData.mjs";
import { FEATURED_IDS, LAYER_TAG, curatedFor, imagePath, steamUrl } from "../lib/curated.mjs";
import { BUILD_LABEL } from "../lib/layout.mjs";
import { LQIP } from "../lib/lqip.mjs";

// ---------------------------------------------------------------- icons + brand
const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  out: '<path d="M7 17 17 7M9 7h8v8"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  play: '<path d="M8 5.5 19 12 8 18.5z"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'
};
const icon = (name, cls = "") =>
  html`<svg class="v-ic ${cls}" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${raw(ICONS[name] ?? "")}</svg>`;
const brandOrb = () => html`<span class="v-brand__orb" aria-hidden="true"><i></i></span>`;

// ---------------------------------------------------------------- shared shell
const SEARCH_INDEX = mechanics.map((m) => {
  const c = curatedFor(m);
  const k = [m.counterPatch, m.degenerateTrap, m.killCriteria, ...(m.parameters ?? []).map((p) => p.label), ...(m.mda ?? []), ...(m.genreDNA ?? [])].filter(Boolean).join(" ").toLowerCase();
  return { id: m.id, n: m.name, e: m.enName, l: m.layer, c: m.category, g: c.zh, p: m.problemSolved, k, f: FEATURED_IDS.includes(m.id) };
});

/** Search index shipped as assets/lexicon-index.json (one fetch, cached across pages). */
export const lexiconSearchIndex = () => JSON.stringify(SEARCH_INDEX);

function visualShell({ r = "../", active = "", title = "", description, body, bodyClass = "", head = "" }) {
  const fullTitle = title ? `${title} · LUDOS` : "LUDOS · 玩法机制视觉图谱";
  const navItem = (id, label, href) =>
    html`<a href="${href}"${active === id ? raw(' aria-current="page"') : ""}>${label}</a>`;
  const footerLinks = [
    ["浏览", [["精选 12 帧", "lexicon/"], ["全部 64 个机制", "lexicon/browse/"], ["机制星图", "graph/"], ["时间线", "timeline/"]]],
    ["工具", [["玩法榜单", "charts/"], ["组合反应堆", "reactor/"], ["实验室", "labs/"], ["资料库", "resources/"]]],
    ["依据", [["方法与可信度", "method/"], ["JSON 接口", "api/"], ["llms.txt", "llms.txt"]]]
  ];
  return html`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${fullTitle}</title>
<meta name="description" content="${description}">
<meta name="color-scheme" content="dark light">
<meta name="theme-color" content="#090a0e">
<meta property="og:type" content="website">
<meta property="og:title" content="${fullTitle}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="https://linjunwu985-alt.github.io/ludos/assets/og-cover.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${fullTitle}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="https://linjunwu985-alt.github.io/ludos/assets/og-cover.jpg">
<link rel="icon" href="${r}assets/mark.svg" type="image/svg+xml">
<link rel="preload" href="${r}assets/fonts/roboto-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}assets/visual.css">
${raw('<script>try{var t=localStorage.getItem("ludos-v2-theme");if(t)document.documentElement.setAttribute("data-theme",t)}catch(e){}</script>')}
${head}
</head>
<body class="v-page ${bodyClass}" data-lexicon-base="${r}lexicon/" data-asset-base="${r}">
<a class="v-skip" href="#main">跳到正文</a>
<header class="v-nav" id="v-nav">
  <div class="v-nav__inner">
    <a class="v-brand" href="${r}lexicon/" aria-label="LUDOS 精选首页">${brandOrb()}<span>LUDOS</span></a>
    <nav class="v-nav__links" aria-label="主导航">
      ${navItem("home", "精选", `${r}lexicon/`)}
      ${navItem("browse", "全部机制", `${r}lexicon/browse/`)}
      ${navItem("graph", "星图", `${r}graph/`)}
      ${navItem("method", "方法", `${r}method/`)}
    </nav>
    <div class="v-nav__actions">
      <button class="v-nav__search" type="button" data-search-open aria-label="搜索全部机制">
        ${icon("search")}<span>搜索</span><kbd>⌘K</kbd>
      </button>
      <button class="v-nav__icon" type="button" data-theme-toggle aria-label="在深色与浅色主题之间切换">
        ${icon("sun", "v-ic-sun")}${icon("moon", "v-ic-moon")}
      </button>
      <button class="v-nav__icon v-nav__menu-btn" type="button" data-menu-toggle aria-expanded="false" aria-controls="v-mobile-menu" aria-label="打开菜单">
        ${icon("menu")}
      </button>
    </div>
  </div>
  <div class="v-nav__mobile" id="v-mobile-menu" hidden>
    <a href="${r}lexicon/">精选 12 帧</a>
    <a href="${r}lexicon/browse/">全部 64 个机制</a>
    <a href="${r}graph/">机制星图</a>
    <a href="${r}method/">方法与可信度</a>
    <button type="button" data-search-open>${icon("search")} 搜索全部机制</button>
  </div>
</header>

${bodyClass === "v-landing" ? html`<nav class="v-ruler" id="v-ruler" aria-label="精选帧进度"></nav>` : ""}

${body}

<footer class="v-footer">
  <div class="v-wrap v-footer__grid">
    <div class="v-footer__intro">
      <a class="v-brand" href="${r}lexicon/">${brandOrb()}<span>LUDOS</span></a>
      <p>把 ${stats.mechanics} 个玩法机制，做成 ${stats.mechanics} 帧可以按层浏览的画面。正文为 AI 起草的初稿，每张画面来自对应游戏的官方商店素材。</p>
    </div>
    ${footerLinks.map(([title2, links]) => html`<nav class="v-footer__col" aria-label="${title2}">
      <p class="v-footer__h">${title2}</p>
      ${links.map(([label, href]) => html`<a href="${r}${href}">${label}</a>`)}
    </nav>`)}
  </div>
  <div class="v-wrap v-footer__base">
    <p>静态生成 · 无追踪脚本 · 无 Cookie · 无外部字体请求 · 构建于 ${BUILD_LABEL}</p>
    <p>游戏画面与商标版权归各游戏发行商所有，仅用于机制说明与评论引用，并附 Steam 商店出处。</p>
  </div>
  <div class="v-footer__wordmark" aria-hidden="true">LUDOS</div>
</footer>

<div class="v-search" id="v-search" hidden>
  <div class="v-search__scrim" data-search-close></div>
  <div class="v-search__panel" role="dialog" aria-modal="true" aria-label="搜索全部机制">
    <div class="v-search__bar">
      ${icon("search")}
      <input id="v-search-input" type="search" placeholder="搜机制、层级、游戏或问题…" autocomplete="off" spellcheck="false" aria-label="搜索机制">
      <button class="v-search__esc" type="button" data-search-close aria-label="关闭搜索">ESC</button>
    </div>
    <ul class="v-search__list" id="v-search-list" role="listbox" aria-label="搜索结果"></ul>
    <p class="v-search__foot"><span><kbd>↑</kbd><kbd>↓</kbd> 选择</span><span><kbd>Enter</kbd> 打开</span><span><kbd>Esc</kbd> 关闭</span></p>
  </div>
</div>
<script type="module" src="${r}assets/visual.js"></script>
</body>
</html>`;
}

/** The site root enters the visual lexicon; the old long-form home stays out of the way. */
export function rootRedirectPage() {
  return html`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LUDOS · 玩法机制视觉图谱</title>
<meta name="description" content="64 个玩法机制，64 张来自真实游戏的高清主视觉。一屏只讲一个机制。">
<meta http-equiv="refresh" content="0; url=lexicon/">
<link rel="canonical" href="lexicon/">
<style>html,body{height:100%;margin:0}body{display:grid;place-items:center;background:#090a0e;color:#b4bccd;font:15px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}a{color:#8ba5ff}</style>
</head>
<body><p>正在进入玩法机制视觉图谱… <a href="lexicon/">打开精选 12 帧</a></p><script>location.replace("lexicon/" + location.search + location.hash);</script></body>
</html>`;
}

// ---------------------------------------------------------------- landing page
const layerBy = new Map(layers.map((L) => [L.id, L]));
const featured = FEATURED_IDS.map((id, i) => ({ m: byId.get(id), index: i + 1 }));
const featuredTotal = featured.length;

// First featured frame of every layer gets a jump anchor for the layer rail.
const layerAnchor = (() => {
  const firsts = new Map();
  for (const f of featured) if (!firsts.has(f.m.layer)) firsts.set(f.m.layer, f.m.id);
  return firsts;
})();

const frameCard = ({ m, index }) => {
  const c = curatedFor(m);
  const L = layerBy.get(m.layer);
  const id = `frame-${m.id}`;
  return html`<article class="v-plate ln-${m.layer}" id="${id}" data-frame data-layer="${m.layer}">
  <div class="v-plate__surface">
    <div class="v-plate__body">
      <div class="v-plate__meta" aria-hidden="true">
        <span class="v-plate__idx">${String(index).padStart(2, "0")}</span>
        <span class="v-plate__of">/ ${String(featuredTotal).padStart(2, "0")}</span>
        <span class="v-plate__rule"></span>
        <span class="v-plate__layer"><i></i>${m.layer} · ${m.category}</span>
      </div>
      <h3 class="v-plate__title"><a class="v-plate__link" href="${m.id}/">${m.name}</a></h3>
      <p class="v-plate__en">${m.enName}</p>
      <p class="v-plate__desc">${m.problemSolved}</p>
      <div class="v-plate__foot">
        <span class="v-plate__cta" aria-hidden="true">看完整机制 <span>→</span></span>
        <span class="v-plate__credit">画面 · 《${c.zh}》</span>
      </div>
    </div>
    <figure class="v-plate__cover" style="--pos:${c.pos};background-image:url('${LQIP[m.id] ?? ""}')">
      <img src="../${imagePath(m.id)}" alt="${m.name}的画面参考：《${c.zh}》官方主视觉" loading="lazy" decoding="async" draggable="false">
    </figure>
    <span class="v-plate__shade" aria-hidden="true"></span>
  </div>
</article>`;
};

const layerRail = () => {
  const present = layers.filter((L) => layerAnchor.has(L.id));
  return html`<nav class="v-layer-rail v-reveal" aria-label="按层级跳转">
    <span class="v-layer-rail__label">按层跳</span>
    ${present.map((L) => html`<a class="v-layer-pill ln-${L.id}" href="#layer-${L.id}"><i></i><span>${L.id}</span>${LAYER_TAG[L.id]}<em>${featured.filter((f) => f.m.layer === L.id).length}</em></a>`)}
    <a class="v-layer-rail__all" href="browse/">全部 ${stats.mechanics} 个 <span aria-hidden="true">→</span></a>
  </nav>`;
};

export function lexiconPage() {
  const body = html`<main id="main">
  <section class="v-hero" aria-labelledby="v-hero-title">
    <canvas class="v-hero__canvas" id="v-hero-canvas" aria-hidden="true"></canvas>
    <div class="v-hero__content">
      <p class="v-hero__eyebrow"><span class="v-hero__dot" aria-hidden="true"></span>玩法机制视觉图谱 · ${stats.mechanics} FRAMES</p>
      <h1 class="v-hero__title" id="v-hero-title">
        <span>用</span>
        <button class="v-hero__keyword" type="button" data-keyword data-words="一帧画面|一个瞬间|一次选择|一场对局" aria-label="切换关键词，当前为：一帧画面"><span>一帧画面</span></button>
        <span>看懂玩法</span>
      </h1>
      <p class="v-hero__desc">${stats.mechanics} 个核心玩法机制，${stats.mechanics} 张来自真实游戏的高清主视觉。<br class="v-br-wide">一屏只讲一个机制，看清它为什么成立。</p>
      <div class="v-hero__actions">
        <a class="v-btn v-btn--main v-btn--lg" href="#frames"><span>开始浏览</span><span class="v-btn__arrow" aria-hidden="true">↓</span></a>
        <a class="v-btn v-btn--ghost v-btn--lg" href="browse/"><span>打开索引</span><span class="v-btn__arrow" aria-hidden="true">→</span></a>
      </div>
    </div>
    <a class="v-hero__cue" href="#frames" aria-label="向下滚动到精选画面"><span class="v-hero__cue-line" aria-hidden="true"></span></a>
  </section>

  <section class="v-frames" id="frames" aria-labelledby="v-frames-title">
    <div class="v-frames__backdrop" aria-hidden="true"></div>
    <div class="v-wrap v-frames__inner">
      <header class="v-head v-reveal">
        <h2 class="v-h2" id="v-frames-title"><strong>挑 ${featuredTotal} 帧，</strong><span>一屏看一个。</span></h2>
        <p class="v-head__intro">每帧只讲一个机制：一张画面，一句问题，一个入口。往下滚，或者用搜索直接找到你想看的那个。</p>
      </header>
      ${layerRail()}
      <div class="v-deck" id="v-deck">
        ${featured.map((f, i) => html`${layerAnchor.get(f.m.layer) === f.m.id ? html`<span class="v-layer-anchor" id="layer-${f.m.layer}" aria-hidden="true"></span>` : ""}${frameCard(f)}`)}
        <div class="v-deck__hold" aria-hidden="true"></div>
      </div>
    </div>
  </section>

  <section class="v-outro" aria-labelledby="v-outro-title">
    <div class="v-wrap">
      <div class="v-outro__panel v-reveal">
        <span class="v-outro__orb" aria-hidden="true"></span>
        <p class="v-eyebrow">全部机制 · ${stats.mechanics} FRAMES</p>
        <h2 class="v-h2" id="v-outro-title"><strong>还有 ${stats.mechanics - featuredTotal} 个机制，</strong><span>按层级排好了。</span></h2>
        <p class="v-outro__desc">索引页只保留画面、名字和出处游戏，并提供搜索与层级筛选。想深读时，再点开任意一帧的完整拆解。</p>
        <a class="v-btn v-btn--main v-btn--lg" href="browse/"><span>打开全部 ${stats.mechanics} 个机制</span><span class="v-btn__arrow" aria-hidden="true">→</span></a>
      </div>
    </div>
  </section>
</main>`;
  return visualShell({
    r: "../",
    active: "home",
    description: `${stats.mechanics} 个核心玩法机制，${stats.mechanics} 张来自真实游戏的高清主视觉。一屏只讲一个机制，按六个层级浏览与搜索。`,
    bodyClass: "v-landing",
    body
  });
}

// ---------------------------------------------------------------- browse / index page
const layerMeta = (L) => layerBy.get(L);

const searchBlob = (m) => {
  const c = curatedFor(m);
  return [m.name, m.enName, m.category, m.layer, layerOf(m).name, m.problemSolved, c.zh, c.game, ...(m.genreDNA ?? [])].join(" ").toLowerCase();
};

const tile = (m) => {
  const c = curatedFor(m);
  return html`<a class="v-tile ln-${m.layer}" href="../${m.id}/" data-b-layer="${m.layer}" data-search="${searchBlob(m)}">
  <span class="v-tile__media" style="background-image:url('${LQIP[m.id] ?? ""}')">
    <img src="../../${imagePath(m.id)}" alt="《${c.zh}》官方主视觉" loading="lazy" decoding="async" draggable="false">
    <span class="v-tile__code">${m.layer}</span>
  </span>
  <span class="v-tile__body">
    <span class="v-tile__cat">${m.category}</span>
    <span class="v-tile__name">${m.name}</span>
    <span class="v-tile__game">《${c.zh}》</span>
  </span>
</a>`;
};

export function lexiconBrowsePage() {
  const body = html`<main id="main" class="v-browse">
  <section class="v-browse-head">
    <div class="v-wrap">
      <p class="v-eyebrow">全部机制 · ${stats.mechanics} FRAMES</p>
      <h1 class="v-h1">${stats.mechanics} 个机制，<span>按层级排好。</span></h1>
      <p class="v-lead">每张卡片只保留画面、名字和出处游戏。点开任意一张，再看完整拆解。</p>
    </div>
  </section>
  <div class="v-browse-bar" id="v-browse-bar">
    <div class="v-wrap v-browse-bar__inner">
      <div class="v-filter">
        ${icon("search")}
        <input id="b-q" type="search" placeholder="搜中文、英文、游戏或类别…" aria-label="筛选机制" autocomplete="off" spellcheck="false">
        <button class="v-filter__clear" type="button" data-b-clear aria-label="清空搜索" hidden>${icon("close")}</button>
      </div>
      <div class="v-chips" id="b-layers" role="group" aria-label="按层级筛选">
        <button class="v-chip is-on" type="button" data-b-layer="">全部 <em>${stats.mechanics}</em></button>
        ${layers.map((L) => html`<button class="v-chip ln-${L.id}" type="button" data-b-layer="${L.id}"><i></i>${L.id} ${LAYER_TAG[L.id]} <em>${L.mechanics.length}</em></button>`)}
      </div>
      <p class="v-browse-count" id="b-count" aria-live="polite">${stats.mechanics} 张画面</p>
    </div>
  </div>
  <div class="v-wrap v-browse-body" id="b-results">
    ${layers.map((L) => html`<section class="v-layer-sec ln-${L.id}" id="b-${L.id}" data-b-section="${L.id}">
      <header class="v-layer-sec__head">
        <span class="v-layer-sec__code">${L.id}</span>
        <div class="v-layer-sec__copy">
          <h2>${L.name}</h2>
          <p><span class="v-layer-sec__en">${L.enName}</span> · ${L.question}</p>
        </div>
        <span class="v-layer-sec__n">${L.mechanics.length} 帧</span>
      </header>
      <div class="v-grid">${L.mechanics.map(tile)}</div>
    </section>`)}
    <div class="v-empty" id="b-empty" hidden>
      <p class="v-empty__title">没有找到匹配的画面</p>
      <p class="v-empty__sub" id="b-empty-sub">换个说法，或者清除筛选后再看。</p>
      <button class="v-btn v-btn--ghost" type="button" id="b-reset">清除筛选</button>
    </div>
  </div>
  <section class="v-credits" id="credits" aria-labelledby="v-credits-title">
    <div class="v-wrap">
      <p class="v-eyebrow">画面来源 · IMAGE CREDITS</p>
      <h2 class="v-credits__title" id="v-credits-title">64 款游戏的官方画面</h2>
      <p class="v-credits__note">每张画面均来自对应游戏的 Steam 官方商店素材（商店主视觉或胶囊图），版权归各游戏发行商所有，这里仅用于玩法机制的说明与评论引用。点击游戏名可前往 Steam 商店。</p>
      <ul class="v-credits__list">
        ${mechanics.map((m) => { const c = curatedFor(m); return html`<li><a href="${steamUrl(c.appId)}" target="_blank" rel="noopener noreferrer">《${c.zh}》</a><span>${m.layer}</span></li>`; })}
      </ul>
    </div>
  </section>
</main>`;
  return visualShell({
    r: "../../",
    active: "browse",
    title: "全部机制",
    description: `按六个层级浏览全部 ${stats.mechanics} 个核心玩法机制，每张卡片只保留画面、名字与出处游戏，可按名称、类别或游戏搜索。`,
    bodyClass: "v-browse-page",
    body
  });
}

// ---------------------------------------------------------------- mechanic detail page
const chartExamples = (id) => {
  const sourced = gamesUsing(id, "sourced").filter((g) => strengthOf(g, id) === "sourced");
  const strong = gamesUsing(id, "strong").filter((g) => !sourced.includes(g));
  const mid = gamesUsing(id, "mid").filter((g) => !strong.includes(g)).slice(0, 8);
  const label = (g) => g.nameZh || g.name;
  const plat = platformGamesUsing(id, "mid");
  const platBlock = plat.length
    ? html`<p class="v-note">手机与小游戏榜单</p><ul class="v-chiprow">${plat.map((x) => html`<li><a class="v-chip" href="../../charts/${x.platform.id}/">${x.platform.name} ${x.count} 款</a></li>`)}</ul>`
    : "";
  if (!sourced.length && !strong.length && !mid.length) {
    return html`<p class="v-note">Steam 两张榜单上，暂时没有能对上这个机制的游戏。</p>${platBlock}`;
  }
  return html`<p class="v-note">按 Steam 的类型标签和商店简介推断，每一条的依据写在榜单页。</p>
    ${sourced.length ? html`<p class="v-note">有出处</p><ul class="v-chiprow">${sourced.slice(0, 12).map((g) => html`<li><a class="v-chip is-sourced" href="../../charts/#app-${g.appId}">${label(g)}</a></li>`)}</ul>` : ""}
    ${strong.length ? html`<p class="v-note">直接对应</p><ul class="v-chiprow">${strong.slice(0, 12).map((g) => html`<li><a class="v-chip" href="../../charts/#app-${g.appId}">${label(g)}</a></li>`)}</ul>` : ""}
    ${mid.length ? html`<p class="v-note">类型常见</p><ul class="v-chiprow">${mid.map((g) => html`<li><a class="v-chip is-dim" href="../../charts/#app-${g.appId}">${label(g)}</a></li>`)}</ul>` : ""}
    ${platBlock}
    <p class="v-note"><a class="v-textlink" href="../../charts/">到榜单页逐款看 →</a></p>`;
};

const CHAP = [
  ["mechanism", "运作"], ["params", "参数"], ["relations", "关系"], ["charts", "榜单"],
  ["lineage", "演变"], ["failure", "失效"], ["criteria", "验收"], ["sources", "出处"], ["code", "代码"]
];

export function mechanicPage(m) {
  const L = layerOf(m);
  const full = layerMeta(m.layer);
  const li = full?.mechanics.findIndex((x) => x.id === m.id) ?? 0;
  const c = curatedFor(m);
  const nb = neighbors(m.id);
  const syn = [...nb.synergy].map((id) => byId.get(id)).filter(Boolean);
  const con = [...nb.conflict].map((id) => byId.get(id)).filter(Boolean);
  const sources = (m.primarySources ?? []).map((text, i) => ({ text, i, st: statusOf("primarySource", m.id, i) }));
  const checked = sources.filter((x) => x.st.key === "confirmed" || x.st.key === "corrected");
  const rest = sources.filter((x) => !(x.st.key === "confirmed" || x.st.key === "corrected"));
  const myTalks = talksFor(m.id);
  const cell = (kind, i, text) => {
    const st = statusOf(kind, m.id, i);
    return html`<span class="vcell">${st.correction || text}${html` ${vtag(kind, m.id, i)}`}</span>`;
  };
  const chip = (n, kind = "") => html`<li><a class="v-relchip ln-${n.layer}${kind ? ` is-${kind}` : ""}" href="../${n.id}/"><i></i>${n.name}</a></li>`;
  const jsonld = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: m.name,
    alternateName: m.enName,
    description: m.problemSolved,
    termCode: m.id,
    inDefinedTermSet: { "@type": "DefinedTermSet", name: "LUDOS 游戏玩法知识库" }
  };
  const body = html`<main id="main" class="v-doc">
  <article class="v-wrap v-doc__wrap">
    <nav class="v-crumbs" aria-label="面包屑">
      <a href="../">精选</a><span aria-hidden="true">/</span><a href="../browse/#b-${L.id}">${L.id} ${L.name}</a><span aria-hidden="true">/</span><span>${m.name}</span>
    </nav>
    <header class="v-doc-head">
      <div class="v-doc-meta">
        <span class="v-layer-chip ln-${L.id}"><i></i>${L.id} · ${L.name}</span>
        <span class="v-meta-chip">${m.category}</span>
        <span class="v-meta-chip">第 ${li + 1} / ${full?.mechanics.length ?? 0} 帧</span>
      </div>
      <h1 class="v-doc-title">${m.name}</h1>
      <p class="v-doc-en">${m.enName}</p>
      <p class="v-doc-lead">${m.problemSolved}</p>
      <p class="v-doc-status">${draftTag()}<span>这一页的正文由 AI 起草，没有经过人工评审，也没有实测依据。数字和出处旁边的标签，说明它有没有被核验过。</span></p>
    </header>

    <figure class="v-doc-hero ln-${L.id}">
      <div class="v-doc-hero__media" style="background-image:url('${LQIP[m.id] ?? ""}');background-position:${c.pos}">
        <img src="../../${imagePath(m.id)}" alt="${m.name}的画面参考：《${c.zh}》官方主视觉" width="1920" height="620" decoding="async">
      </div>
      <figcaption>
        <span>画面参考 · 《${c.zh}》<span class="v-doc-hero__en">${c.game}</span></span>
        <a href="${steamUrl(c.appId)}" target="_blank" rel="noopener noreferrer">Steam 商店 ${icon("out")}</a>
      </figcaption>
    </figure>

    <section class="v-facts" aria-label="机制档案">
      <div><span>体验标签</span><b>${(m.mda ?? []).join("、") || "—"}</b></div>
      <div><span>常见于</span><b>${(m.genreDNA ?? []).join("、") || "—"}</b></div>
      <div><span>协同 / 张力</span><b>${syn.length} / ${con.length}</b></div>
      <div><span>出处引用</span><b>${sources.length} 条 · ${checked.length} 条有核验记录</b></div>
    </section>

    <nav class="v-doc-toc" aria-label="本页章节">
      ${CHAP.map(([id, label]) => html`<a href="#${id}">${label}</a>`)}
    </nav>

    <div class="v-doc-body">
      <section id="mechanism" class="v-sec doc-sec">
        <h2>机制怎么运作</h2>
        <h3>玩家给什么输入</h3>
        <p>${m.formalSpec?.inputSignal}</p>
        <h3>状态怎么流转</h3>
        ${stateFlow(m.formalSpec?.stateTransition)}
        <h3>资源怎么流动</h3>
        ${resourceFlow(m.formalSpec?.resourceFlow)}
        <p class="v-note">箭头只表示先后和转化关系，是起草时的速记，不是严格的建模图。</p>
      </section>

      <section id="params" class="v-sec doc-sec">
        <h2>可调参数</h2>
        <div class="v-table-wrap"><table class="v-table">
          <thead><tr><th scope="col">参数</th><th scope="col">参考范围</th><th scope="col">例子</th></tr></thead>
          <tbody>${(m.parameters ?? []).map((p, i) => html`<tr><th scope="row"><span class="v-pname">${p.label}</span><code class="v-pkey">${p.key}</code></th><td>${cell("parameterRange", i, p.range)}</td><td>${cell("parameterReference", i, p.reference)}</td></tr>`)}</tbody>
        </table></div>
      </section>

      <section id="relations" class="v-sec doc-sec">
        <h2>和谁有关</h2>
        <p class="v-note">关系标注同样是 AI 起草的，没有经过评审。点任意一个进入对应条目。</p>
        <div class="v-relgroup">
          <div>
            <h3><span class="v-reldot v-reldot--syn"></span>协同 ${syn.length}</h3>
            ${syn.length ? html`<ul class="v-relchips">${syn.map((n) => chip(n, "syn"))}</ul>` : html`<p class="v-note">暂无标注。</p>`}
          </div>
          <div>
            <h3><span class="v-reldot v-reldot--con"></span>冲突 / 张力 ${con.length}</h3>
            ${con.length ? html`<ul class="v-relchips">${con.map((n) => chip(n, "con"))}</ul>` : html`<p class="v-note">暂无标注。</p>`}
          </div>
        </div>
      </section>

      <section id="charts" class="doc-sec">
        <h2>榜单上的例子</h2>
        ${chartExamples(m.id)}
      </section>

      <section id="lineage" class="v-sec doc-sec">
        <h2>出现与演变</h2>
        <ol class="v-lineage">${(m.lineage ?? []).map((l, i) => {
          const ys = statusOf("lineage", m.id, i);
          const off = ys.key === "corrected" || ys.key === "wrong";
          return html`<li><span class="v-lineage__yr${off ? " yr--off" : ""}">${l.year}</span><span class="v-lineage__main"><span class="v-lineage__game">${l.game}${ys.correction ? html`<span class="v-lineage__fix${off ? "" : " v-lineage__fix--note"}">${off ? "应为 " : ""}${ys.correction}</span>` : ""} ${vtag("lineage", m.id, i)}</span><span class="v-lineage__mut">${l.mutation}${html` ${vtag("lineageMutation", m.id, i)}`}</span></span></li>`;
        })}</ol>
      </section>

      <section id="failure" class="v-sec doc-sec">
        <h2>失效与修补</h2>
        <div class="v-failure">
          <div><h3>它会怎么坏</h3><p>${m.degenerateTrap}</p></div>
          <div><h3>怎么补</h3><p>${m.counterPatch}</p></div>
        </div>
      </section>

      <section id="criteria" class="v-sec doc-sec">
        <h2>验收假设</h2>
        <p class="v-note">阈值是起草时凭经验写的，没有实测依据。先照着去测，再用真实数据把它改对。</p>
        <p>${m.killCriteria}</p>
      </section>

      ${myTalks.length
        ? html`<section id="talks" class="v-sec doc-sec"><h2>公开演讲</h2><p class="v-note">链接在核验时被实际打开过。</p><div class="v-talks">${myTalks.map((t) => html`<figure class="v-talk">${t.youtubeId ? html`<div class="v-talk__frame" data-embed="${t.youtubeId}"><button class="v-talk__load" type="button" data-load-embed data-title="${t.title}" aria-label="播放：${t.title}">${icon("play")}<span>按一下，从 YouTube 加载这部演讲</span></button></div>` : ""}<figcaption><a href="${t.url}" target="_blank" rel="noopener noreferrer">${t.title}</a><span>${[t.speaker, t.year].filter(Boolean).join(" · ")}</span></figcaption></figure>`)}</div></section>`
        : ""}

      <section id="sources" class="v-sec doc-sec">
        <h2>出处</h2>
        <p class="v-note">一共 ${sources.length} 条引用，其中 ${checked.length} 条有核验记录。</p>
        ${checked.length ? html`<ol class="v-src-list">${checked.map((x) => html`<li>${x.st.correction || x.text} ${vtag("primarySource", m.id, x.i)}${x.st.evidence ? html` <a class="v-textlink" href="${x.st.evidence}" target="_blank" rel="noopener noreferrer">核验链接 ${icon("out")}</a>` : ""}</li>`)}</ol>` : ""}
        ${rest.length ? html`<details class="v-src-pending"${checked.length ? "" : raw(" open")}><summary>还没有核验记录的线索（${rest.length} 条）</summary><p class="v-callout">这些出处是 AI 起草的，可能并不存在，或者细节不对。在核验之前，请不要把它们当作事实来源。</p><ul class="v-src-raw">${rest.map((x) => html`<li>${x.text} ${vtag("primarySource", m.id, x.i)}${x.st.correction ? html`<p class="v-note">更正：${x.st.correction}</p>` : ""}</li>`)}</ul></details>` : ""}
      </section>

      <section id="code" class="v-sec doc-sec">
        <h2>示意代码</h2>
        <p class="v-note">用来说明机制的伪代码。它没有被运行和测试过，不能直接用在项目里。</p>
        <pre class="v-code"><code>${m.codeStub}</code></pre>
      </section>
    </div>

    <footer class="v-doc-foot">
      <a class="v-btn v-btn--ghost" href="../browse/">← 全部 ${stats.mechanics} 个机制</a>
      <a class="v-btn v-btn--ghost" href="../">回到精选</a>
      <a class="v-textlink" href="../../api/v1/mechanics/${m.id}.json" download>下载 JSON</a>
    </footer>
  </article>
</main>`;
  return visualShell({
    r: "../../",
    active: "",
    title: `${m.name} ${m.enName}`,
    description: m.problemSolved,
    bodyClass: "v-doc-page",
    body,
    head: raw(`<script type="application/ld+json">${jsonForScript(jsonld)}</script>`)
  });
}
