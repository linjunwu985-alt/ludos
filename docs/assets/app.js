// LUDOS legacy-pages script: theme, copy, reveal, star-map focus. (The visual lexicon uses visual.js.)
const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- theme: follow the system until the visitor picks one ----
// Gallery pages (the lexicon) are dark by default, so the first click there must go to light.
const galleryDefaultDark = document.body.classList.contains("page-gallery");
for (const btn of document.querySelectorAll("[data-theme-toggle]")) {
  btn.addEventListener("click", () => {
    const current = root.dataset.theme ?? (galleryDefaultDark || window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    root.dataset.theme = current === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("ludos-theme", root.dataset.theme);
    } catch {
      /* storage unavailable: the choice lasts for this page only */
    }
  });
}

// ---- copy this page as Markdown ----
for (const btn of document.querySelectorAll("[data-copy='md']")) {
  btn.addEventListener("click", async () => {
    const src = btn.closest(".fact").querySelector(".md-src");
    let ok = false;
    try {
      await navigator.clipboard.writeText(src.value);
      ok = true;
    } catch {
      src.select();
      ok = document.execCommand("copy");
    }
    const label = btn.querySelector("span");
    const before = label.textContent;
    label.textContent = ok ? "已复制" : "复制失败，请手动选择";
    btn.classList.add("is-done");
    setTimeout(() => {
      label.textContent = before;
      btn.classList.remove("is-done");
    }, 1600);
  });
}

// ---- reveal on scroll: one subtle rise per block, staggered inside its group ----
// Only pages that opt in (the home page) get this. Reading pages render their content at once.
if (!reduceMotion && "IntersectionObserver" in window && document.body.dataset.reveal) {
  const targets = document.querySelectorAll(".section-head, .use, .mcard, .res, .lab-card, .layer-list li, .legend li, .graph-read > div, .lab-out");
  const groups = new Map();
  for (const el of targets) {
    const k = groups.get(el.parentElement) ?? 0;
    groups.set(el.parentElement, k + 1);
    el.style.setProperty("--k", Math.min(k, 8));
    el.classList.add("reveal");
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.04 }
  );
  for (const el of targets) io.observe(el);
  // Printing or saving as PDF must not capture blocks that are still waiting to scroll into view.
  window.addEventListener("beforeprint", () => targets.forEach((el) => el.classList.add("is-in")));
}

// ---- site menu on narrow screens (links stay as a plain strip when scripting is off) ----
document.documentElement.classList.add("js");
{
  const menuBtn = document.querySelector("[data-menu-toggle]");
  const menuNav = document.getElementById("site-menu");
  if (menuBtn && menuNav) {
    const setOpen = (open) => {
      menuNav.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    };
    menuBtn.addEventListener("click", () => setOpen(!menuNav.classList.contains("is-open")));
    for (const a of menuNav.querySelectorAll(".nav-links a")) a.addEventListener("click", () => setOpen(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
    window.matchMedia("(min-width: 721px)").addEventListener("change", () => setOpen(false));
  }
}

// ---- talk embeds: nothing is requested from YouTube until the visitor presses play ----
for (const frame of document.querySelectorAll(".talk-frame[data-embed]")) {
  const btn = frame.querySelector("[data-load-embed]");
  btn?.addEventListener("click", () => {
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(frame.dataset.embed)}`;
    iframe.title = btn.dataset.title;
    iframe.allow = "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    frame.replaceChildren(iframe);
  });
}

// ---- star map: focus one node, keep only its edges and neighbours ----
for (const wrap of document.querySelectorAll(".starmap-wrap")) {
  const svg = wrap.querySelector(".starmap");
  const tip = wrap.querySelector(".map-tip");
  if (!svg || !tip) continue;
  const edges = [...svg.querySelectorAll(".edge")];
  const nodes = [...svg.querySelectorAll(".node")];
  const focus = (el) => {
    const id = el.dataset.id;
    const near = new Set([id]);
    svg.classList.add("is-focus");
    for (const e of edges) {
      const hot = e.dataset.a === id || e.dataset.b === id;
      e.classList.toggle("is-hot", hot);
      if (hot) {
        near.add(e.dataset.a);
        near.add(e.dataset.b);
      }
    }
    for (const n of nodes) n.classList.toggle("is-hot", near.has(n.dataset.id));
    const dot = el.querySelector(".node-dot").getBoundingClientRect();
    const box = wrap.getBoundingClientRect();
    tip.textContent = el.querySelector("title").textContent;
    tip.style.left = `${dot.left - box.left + dot.width / 2}px`;
    tip.style.top = `${dot.top - box.top}px`;
    tip.classList.add("is-on");
  };
  const blur = () => {
    svg.classList.remove("is-focus");
    for (const e of edges) e.classList.remove("is-hot");
    for (const n of nodes) n.classList.remove("is-hot");
    tip.classList.remove("is-on");
  };
  svg.addEventListener("pointerover", (e) => {
    const el = e.target.closest(".node");
    if (el) focus(el);
  });
  svg.addEventListener("pointerleave", blur);
  svg.addEventListener("focusin", (e) => {
    const el = e.target.closest(".node");
    if (el) focus(el);
  });
  svg.addEventListener("focusout", blur);
}
