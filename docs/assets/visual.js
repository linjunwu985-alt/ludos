// LUDOS visual lexicon interactions: space hero field, keywords, sticky deck,
// command-palette search, browse filters, theme toggle and reading-page helpers.
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------------------------------------------------------- nav scroll + mobile menu
  const nav = document.getElementById("v-nav");
  const syncNav = () => nav?.classList.toggle("is-scrolled", window.scrollY > 12);
  syncNav();
  window.addEventListener("scroll", syncNav, { passive: true });
  {
    const menuBtn = document.querySelector("[data-menu-toggle]");
    const menu = document.getElementById("v-mobile-menu");
    if (menuBtn && menu) {
      const setOpen = (open) => {
        menu.hidden = !open;
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
      };
      menuBtn.addEventListener("click", () => setOpen(menu.hidden));
      menu.addEventListener("click", (e) => {
        if (e.target.closest("a")) setOpen(false);
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") setOpen(false);
      });
      window.matchMedia("(min-width: 861px)").addEventListener("change", () => setOpen(false));
    }
  }

  // ---------------------------------------------------------------- theme
  let onThemeChange = null;
  const isLight = () => root.dataset.theme === "light";
  for (const btn of document.querySelectorAll("[data-theme-toggle]")) {
    btn.addEventListener("click", () => {
      root.dataset.theme = isLight() ? "dark" : "light";
      try {
        localStorage.setItem("ludos-v2-theme", root.dataset.theme);
      } catch {
        /* ignore */
      }
      onThemeChange?.(isLight());
    });
  }

  // ---------------------------------------------------------------- hero canvas: starfield + dotted horizon
  function initHeroField() {
    const hero = document.querySelector(".v-hero");
    const canvas = document.getElementById("v-hero-canvas");
    if (!hero || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let stars = [];
    let globe = null;
    let globeW = 0;
    let globeH = 0;
    let raf = 0;
    let running = false;
    let visible = true;
    let scrolling = false;
    let scrollProgress = 0;
    let pointerX = 0;
    let pointerY = 0;
    let pointerTX = 0;
    let pointerTY = 0;
    let pointerActive = false;
    let geo = { cx: 0, cy: 0, R: 0, apexY: 0 };
    let beacons = [];
    let lastT = 0;

    const rnd = (() => {
      let s = 20261227;
      return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    })();

    const palette = () => {
      const dark = !isLight();
      return dark
        ? {
            sky: ["rgba(56,132,255,0.30)", "rgba(35,84,224,0.16)", "rgba(18,36,98,0.05)", "rgba(9,10,14,0)"],
            dot: [132, 180, 255],
            rim: "rgba(124,176,255,0.9)",
            orbit: "rgba(116,160,255,0.28)",
            star: "rgba(205,228,255,",
            starBlue: "rgba(108,139,255,",
            starMax: 0.85,
            dotAlpha: 0.82,
            horizon: "rgba(96,150,255,0.50)"
          }
        : {
            sky: ["rgba(59,110,246,0.20)", "rgba(59,110,246,0.10)", "rgba(35,56,201,0.03)", "rgba(245,247,251,0)"],
            dot: [35, 56, 201],
            rim: "rgba(35,56,201,0.55)",
            orbit: "rgba(35,56,201,0.22)",
            star: "rgba(35,56,201,",
            starBlue: "rgba(35,56,201,",
            starMax: 0.42,
            dotAlpha: 0.5,
            horizon: "rgba(59,110,246,0.26)"
          };
    };

    const makeStars = () => {
      stars = [];
      const count = w < 700 ? 64 : w < 1100 ? 110 : 150;
      for (let i = 0; i < count; i++) {
        stars.push({
          x: rnd(),
          y: rnd() * 0.74,
          r: 0.45 + rnd() * 1.15,
          a: 0.18 + rnd() * 0.62,
          s: 0.5 + rnd() * 1.7,
          p: rnd() * Math.PI * 2,
          blue: rnd() > 0.72,
          big: rnd() > 0.93
        });
      }
    };

    const buildGlobe = () => {
      const dark = !isLight();
      const pal = palette();
      const pad = 90;
      globe = document.createElement("canvas");
      globe.width = Math.round((w + pad * 2) * dpr);
      globe.height = Math.round(h * dpr);
      globeW = w + pad * 2;
      globeH = h;
      const g = globe.getContext("2d");
      if (!g) return;
      g.scale(dpr, dpr);

      const apexRatio = w < 700 ? 0.62 : w < 1080 ? 0.58 : 0.56;
      const apexY = Math.round(h * apexRatio);
      const R = Math.max(w * 0.58, h * 0.6, 460);
      const cx = w / 2 + pad;
      const cy = apexY + R;
      geo = { cx, cy, R, apexY };
      beacons = [];

      // soft orbital hairlines around the planet crown
      g.save();
      g.translate(cx, cy);
      g.strokeStyle = pal.orbit;
      g.lineWidth = 1;
      for (const [rx, ry, rot, dash] of [
        [R * 1.08, R * 0.32, -0.34, [2, 7]],
        [R * 1.14, R * 0.38, -0.2, []],
        [R * 1.02, R * 0.24, -0.46, [2, 9]]
      ]) {
        g.save();
        g.rotate(rot);
        g.beginPath();
        g.ellipse(0, -R * 0.2, rx, ry, 0, Math.PI * 1.02, Math.PI * 1.98);
        if (dash.length) g.setLineDash(dash);
        else g.setLineDash([]);
        g.stroke();
        g.restore();
      }
      g.restore();

      // dotted spherical surface: even screen-space spacing, denser toward the rim
      const lonPx = w < 700 ? 6.4 : 6.8;
      for (let latDeg = -82; latDeg <= 82; latDeg += 2.35) {
        const lat = (latDeg * Math.PI) / 180;
        const ringR = R * Math.cos(lat);
        const y = cy - R * Math.sin(lat);
        if (y < apexY - 2 || y > h + 6 || ringR <= 0) continue;
        const steps = Math.max(2, Math.round((ringR * 2) / lonPx));
        for (let i = 0; i <= steps; i++) {
          const lon = -Math.PI / 2 + (Math.PI * i) / steps;
          const x = cx + ringR * Math.sin(lon);
          if (x < -pad - 4 || x > w + pad + 4) continue;
          const edge = Math.abs(Math.sin(lon));
          const depth = Math.max(0, Math.min(1, (y - apexY) / (h - apexY + 1)));
          const cxDist = Math.abs(x - cx);
          const textClear = y < apexY + 96 ? 0.34 + 0.66 * Math.min(1, Math.max(0, (cxDist - 120) / 250)) : 1;
          let alpha = (0.3 + 0.42 * edge + 0.22 * depth) * textClear * pal.dotAlpha;
          alpha = Math.min(0.95, Math.max(0.05, alpha));
          const rad = (0.85 + edge * 0.65 + depth * 0.25) * (w < 700 ? 0.88 : 1);
          g.fillStyle = `rgba(${pal.dot[0]},${pal.dot[1]},${pal.dot[2]},${alpha.toFixed(3)})`;
          g.beginPath();
          g.arc(x, y, rad, 0, Math.PI * 2);
          g.fill();
        }
      }

      // horizon rim: glowing crown arc + faint secondary arc
      g.save();
      g.shadowColor = pal.rim;
      g.shadowBlur = dark ? 24 : 14;
      g.strokeStyle = pal.rim;
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(cx, cy, R - 0.5, Math.PI * 1.12, Math.PI * 1.88);
      g.stroke();
      g.shadowBlur = 0;
      g.globalAlpha = 0.38;
      g.lineWidth = 1;
      g.beginPath();
      g.arc(cx, cy, R - 20, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
      g.restore();

      // bright beacon points riding the crown
      const beaconDefs = [
        [-0.24, 0.2, 1.0],
        [0.2, 0.12, 0.85],
        [0.02, 0.015, 0.95],
        [-0.07, 0.36, 0.65],
        [0.31, 0.3, 0.7]
      ];
      for (const [fx, fy, scale] of beaconDefs) {
        const bx = cx + fx * w;
        const by = apexY + fy * (h - apexY);
        beacons.push({ x: bx, y: by, s: scale, p: rnd() * Math.PI * 2 });
        g.save();
        g.shadowColor = dark ? "rgba(150,200,255,0.95)" : "rgba(59,110,246,0.7)";
        g.shadowBlur = 16;
        g.fillStyle = dark ? "rgba(236,246,255,0.96)" : "rgba(35,56,201,0.8)";
        g.beginPath();
        g.arc(bx, by, 1.9 * scale + 0.6, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    };

    const resize = () => {
      const rect = hero.getBoundingClientRect();
      w = Math.max(rect.width, 320);
      h = Math.max(rect.height, 480);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      makeStars();
      buildGlobe();
      draw(performance.now(), true);
    };

    const draw = (now, force = false) => {
      const t = (now - 0) / 1000;
      const dark = !isLight();
      const pal = palette();
      pointerX += (pointerTX - pointerX) * 0.055;
      pointerY += (pointerTY - pointerY) * 0.055;

      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const apexY = geo.apexY || h * 0.54;
      const shiftY = -scrollProgress * 54;

      // sky bloom above the horizon
      const bloom = ctx.createRadialGradient(cx, apexY + shiftY + 10, 10, cx, apexY + shiftY + 10, Math.max(w * 0.58, 520));
      bloom.addColorStop(0, pal.sky[0]);
      bloom.addColorStop(0.3, pal.sky[1]);
      bloom.addColorStop(0.62, pal.sky[2]);
      bloom.addColorStop(1, pal.sky[3]);
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, w, h);

      // stars
      for (const st of stars) {
        const tw = reduceMotion ? 0.75 : 0.62 + 0.38 * Math.sin(t * st.s + st.p);
        const sx = st.x * w + pointerX * 14 * (0.3 + st.r);
        const sy = st.y * h + pointerY * 8 * (0.3 + st.r) - scrollProgress * 16;
        const a = Math.min(1, st.a * tw * pal.starMax);
        ctx.fillStyle = `${st.blue ? pal.starBlue : pal.star}${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
        ctx.fill();
        if (st.big) {
          ctx.strokeStyle = `${pal.star}${(a * 0.55).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx - st.r * 3.2, sy);
          ctx.lineTo(sx + st.r * 3.2, sy);
          ctx.moveTo(sx, sy - st.r * 3.2);
          ctx.lineTo(sx, sy + st.r * 3.2);
          ctx.stroke();
        }
      }

      // dotted planet layer with gentle pointer parallax
      if (globe) {
        const ox = (pointerX * -20) - 90;
        const oy = pointerY * -8 + shiftY;
        ctx.drawImage(globe, ox, oy, globeW, globeH);
      }

      // pulsing beacons
      if (beacons.length && geo.cx) {
        const padDx = (pointerX * -20) - 90;
        for (const b of beacons) {
          const x = b.x - 90 + padDx + 90;
          const y = b.y + pointerY * -8 + shiftY;
          const pulse = reduceMotion ? 0.55 : 0.55 + 0.45 * Math.sin(t * 1.35 + b.p);
          const glowR = (10 + 14 * pulse) * b.s;
          const gr = ctx.createRadialGradient(x, y, 0, x, y, glowR);
          gr.addColorStop(0, dark ? `rgba(190,224,255,${0.55 * pulse})` : `rgba(35,56,201,${0.32 * pulse})`);
          gr.addColorStop(0.45, dark ? `rgba(96,150,255,${0.2 * pulse})` : `rgba(59,110,246,${0.12 * pulse})`);
          gr.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.arc(x, y, glowR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = dark ? `rgba(220,238,255,${0.7 * pulse})` : `rgba(35,56,201,${0.45 * pulse})`;
          ctx.lineWidth = 1;
          const ray = (7 + 5 * pulse) * b.s;
          ctx.beginPath();
          ctx.moveTo(x - ray * 2.4, y);
          ctx.lineTo(x + ray * 2.4, y);
          ctx.moveTo(x, y - ray * 2.4);
          ctx.lineTo(x, y + ray * 2.4);
          ctx.stroke();
        }
      }

      if (force) return;
    };

    const loop = (now) => {
      if (!running) return;
      if (now - lastT > 24) {
        lastT = now;
        draw(now);
      }
      raf = requestAnimationFrame(loop);
    };

    const syncRunning = () => {
      const should = visible && !document.hidden && !reduceMotion;
      if (should && !running) {
        running = true;
        raf = requestAnimationFrame(loop);
      } else if (!should && running) {
        running = false;
        cancelAnimationFrame(raf);
        if (reduceMotion) draw(performance.now(), true);
      }
    };

    const onPointerMove = (e) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const rect = hero.getBoundingClientRect();
      pointerTX = (e.clientX - rect.left) / rect.width - 0.5;
      pointerTY = (e.clientY - rect.top) / rect.height - 0.5;
    };
    const onPointerLeave = () => {
      pointerTX = 0;
      pointerTY = 0;
    };

    const onScroll = () => {
      if (scrolling) return;
      scrolling = true;
      requestAnimationFrame(() => {
        scrolling = false;
        const rect = hero.getBoundingClientRect();
        const span = Math.max(rect.height * 0.86, 1);
        scrollProgress = Math.max(0, Math.min(1.1, -rect.top / span));
        if (!reduceMotion) {
          const shift = Math.min(1, scrollProgress) * 70;
          const op = Math.max(0.12, 1 - scrollProgress * 1.1);
          hero.style.setProperty("--hero-shift", shift.toFixed(1));
          hero.style.setProperty("--hero-opacity", op.toFixed(3));
        }
        if (!running) draw(performance.now(), true);
      });
    };

    let resizeRaf = 0;
    const scheduleResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(resize);
    };

    hero.addEventListener("pointermove", onPointerMove, { passive: true });
    hero.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", scheduleResize, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(scheduleResize).observe(hero);
    if (window.IntersectionObserver) {
      new IntersectionObserver(
        (entries) => {
          visible = entries.some((e) => e.isIntersecting);
          syncRunning();
        },
        { rootMargin: "80px 0px", threshold: 0.01 }
      ).observe(hero);
    }
    document.addEventListener("visibilitychange", syncRunning);

    onThemeChange = () => {
      buildGlobe();
      draw(performance.now(), true);
    };

    resize();
    syncRunning();
  }

  // ---------------------------------------------------------------- hero keyword rotator
  function initKeyword() {
    const btn = document.querySelector("[data-keyword]");
    if (!btn) return;
    const span = btn.querySelector("span");
    const words = (btn.dataset.words || "").split("|").filter(Boolean);
    if (!span || words.length < 2) return;
    let i = 0;
    let hovered = false;
    let focused = false;
    let inView = true;
    let timer = 0;
    const swap = (next) => {
      i = (i + 1) % words.length;
      span.textContent = words[i];
      btn.classList.remove("is-switching");
      void btn.offsetWidth;
      btn.classList.add("is-switching");
      btn.setAttribute("aria-label", `切换关键词，当前为：${words[i]}`);
    };
    const schedule = () => {
      clearTimeout(timer);
      if (inView && !hovered && !focused && !document.hidden && !reduceMotion) timer = setTimeout(schedule, 2700);
    };
    btn.addEventListener("click", () => {
      swap();
      schedule();
    });
    btn.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") hovered = true;
    });
    btn.addEventListener("pointerleave", () => (hovered = false));
    btn.addEventListener("focus", () => {
      if (btn.matches(":focus-visible")) focused = true;
    });
    btn.addEventListener("blur", () => {
      focused = false;
      schedule();
    });
    span.addEventListener("animationend", () => btn.classList.remove("is-switching"));
    if (window.IntersectionObserver) {
      new IntersectionObserver((entries) => {
        inView = entries.some((e) => e.isIntersecting);
        schedule();
      }).observe(btn);
    }
    document.addEventListener("visibilitychange", schedule);
    schedule();
  }

  // ---------------------------------------------------------------- command-palette search
  function initSearch() {
    const overlay = document.getElementById("v-search");
    if (!overlay) return;
    const input = document.getElementById("v-search-input");
    const list = document.getElementById("v-search-list");
    const base = document.body.dataset.lexiconBase || "";
    const assetBase = document.body.dataset.assetBase || "";
    let items = null;
    let loading = null;
    let loadFailed = false;
    const load = () => {
      if (items) return Promise.resolve(items);
      if (!loading) {
        loading = fetch(`${assetBase}assets/lexicon-index.json`)
          .then((r) => {
            if (!r.ok) throw new Error("index");
            return r.json();
          })
          .then((data) => {
            items = Array.isArray(data) ? data : [];
            return items;
          })
          .catch(() => {
            loadFailed = true;
            items = [];
            return items;
          });
      }
      return loading;
    };
    const FILLER = ["为什么", "怎么样", "怎么", "如何", "总是", "一直", "经常", "常常", "玩家", "我想要", "我想", "希望", "想要", "需要", "应该", "可以"];
    let active = 0;
    let current = [];
    let returnFocus = null;

    const hay = (it) => [it.n, it.e, it.l, it.c, it.g, it.p, it.k || ""].join(" ").toLowerCase();
    const termOk = (term, haystack) => {
      if (!term) return true;
      if (haystack.includes(term)) return true;
      const runs = term.match(/[\u3400-\u9fff]+/g) ?? [];
      const latin = term.replace(/[\u3400-\u9fff]+/g, " ").split(/\s+/).filter(Boolean);
      if (latin.some((w) => !haystack.includes(w))) return false;
      if (!runs.length) return true;
      return runs.every((run) => {
        let s = run;
        for (const f of FILLER) if (s.length > f.length) s = s.split(f).join("");
        if (!s) return true;
        if (s.length <= 2) return haystack.includes(s);
        for (let i = 0; i + 2 < s.length; i++) if (haystack.includes(s.slice(i, i + 3))) return true;
        if (s.length >= 5) {
          let hit = 0;
          let total = 0;
          for (let i = 0; i + 1 < s.length; i++) {
            total += 1;
            if (haystack.includes(s.slice(i, i + 2))) hit += 1;
          }
          return hit / total >= 0.6;
        }
        return false;
      });
    };

    const score = (it, terms, haystack) => {
      let sc = it.f ? 4 : 0;
      const first = terms[0] || "";
      if (first) {
        if (it.n.toLowerCase().startsWith(first)) sc += 12;
        if (it.g.toLowerCase().includes(first) || it.e.toLowerCase().includes(first)) sc += 5;
        if (haystack.includes(first)) sc += 3;
      }
      return sc;
    };

    const render = () => {
      if (!items) {
        list.textContent = "";
        const li = document.createElement("li");
        li.className = "v-search__empty";
        li.textContent = loadFailed ? "搜索索引加载失败，请刷新页面重试。" : "正在载入搜索索引…";
        list.appendChild(li);
        if (!loadFailed) load().then(() => isOpen() && render());
        return;
      }
      const q = input.value.trim().toLowerCase();
      const terms = q.split(/[\s,，。.!！?？;；:：、]+/).filter(Boolean);
      let pool = items.map((it) => ({ it, h: hay(it) }));
      if (terms.length) {
        pool = pool.filter(({ h }) => terms.every((t) => termOk(t, h)));
        pool.sort((a, b) => score(b.it, terms, b.h) - score(a.it, terms, a.h));
        current = pool.map((p) => p.it).slice(0, 30);
      } else {
        current = items.filter((it) => it.f).slice(0, 12);
      }
      active = 0;
      list.textContent = "";
      if (!current.length) {
        const li = document.createElement("li");
        li.className = "v-search__empty";
        li.textContent = "没有找到匹配的机制，换个说法试试。";
        list.appendChild(li);
        return;
      }
      current.forEach((it, idx) => {
        const li = document.createElement("li");
        li.setAttribute("role", "presentation");
        const a = document.createElement("a");
        a.className = "v-search__item" + (idx === 0 ? " is-active" : "");
        a.setAttribute("role", "option");
        a.href = `${base}${it.id}/`;
        a.dataset.idx = String(idx);

        const thumb = document.createElement("span");
        thumb.className = `v-search__thumb ln-${it.l}`;
        const img = document.createElement("img");
        img.src = `${assetBase}assets/img/lexicon/${it.id}.webp`;
        img.alt = "";
        img.loading = "lazy";
        img.decoding = "async";
        thumb.appendChild(img);

        const info = document.createElement("span");
        info.className = "v-search__info";
        const name = document.createElement("span");
        name.className = `v-search__name ln-${it.l}`;
        const dot = document.createElement("i");
        name.appendChild(dot);
        name.appendChild(document.createTextNode(it.n));
        const meta = document.createElement("span");
        meta.className = "v-search__meta";
        meta.textContent = `${it.l} · ${it.c} · 《${it.g}》`;
        info.append(name, meta);

        const go = document.createElement("span");
        go.className = "v-search__go";
        go.textContent = "→";

        a.append(thumb, info, go);
        li.appendChild(a);
        list.appendChild(li);
      });
      list.scrollTop = 0;
    };

    const setActive = (next) => {
      const nodes = [...list.querySelectorAll(".v-search__item")];
      if (!nodes.length) return;
      active = (next + nodes.length) % nodes.length;
      nodes.forEach((n, idx) => n.classList.toggle("is-active", idx === active));
      nodes[active].scrollIntoView({ block: "nearest" });
    };

    const open = () => {
      returnFocus = document.activeElement;
      overlay.hidden = false;
      document.body.style.overflow = "hidden";
      input.value = "";
      render();
      requestAnimationFrame(() => input.focus());
    };
    const close = () => {
      if (overlay.hidden) return;
      overlay.hidden = true;
      document.body.style.overflow = "";
      if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus();
    };
    const isOpen = () => !overlay.hidden;

    for (const btn of document.querySelectorAll("[data-search-open]")) {
      btn.addEventListener("click", () => {
        const menu = document.getElementById("v-mobile-menu");
        if (menu) menu.hidden = true;
        open();
      });
    }
    for (const btn of document.querySelectorAll("[data-search-close]")) btn.addEventListener("click", close);
    input.addEventListener("input", render);
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive(active + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive(active - 1);
      } else if (e.key === "Enter") {
        const node = list.querySelectorAll(".v-search__item")[active];
        if (node) {
          e.preventDefault();
          window.location.href = node.href;
        }
      }
    });
    list.addEventListener("pointermove", (e) => {
      const node = e.target.closest(".v-search__item");
      if (node) setActive(Number(node.dataset.idx));
    });
    const prefetch = () => load();
    if ("requestIdleCallback" in window) window.requestIdleCallback(prefetch, { timeout: 2500 });
    else setTimeout(prefetch, 600);
    document.addEventListener("keydown", (e) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? "");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isOpen()) close();
        else open();
      } else if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        open();
      } else if (e.key === "Escape" && isOpen()) {
        close();
      }
    });
  }

  // ---------------------------------------------------------------- sticky deck cover progress + cursor glow
  function initDeck() {
    const deck = document.getElementById("v-deck");
    if (!deck) return;
    const plates = [...deck.querySelectorAll("[data-frame]")];
    if (!plates.length) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const first = plates[0];
      if (getComputedStyle(first).position !== "sticky") {
        for (const p of plates) p.style.removeProperty("--cover");
        return;
      }
      const stickyTop = parseFloat(getComputedStyle(first).top) || 0;
      for (let i = 0; i < plates.length; i++) {
        const p = plates[i];
        const next = plates[i + 1];
        if (!next) {
          p.style.setProperty("--cover", "0");
          continue;
        }
        const height = p.offsetHeight || 1;
        const covered = Math.min(1, Math.max(0, (stickyTop + height - next.getBoundingClientRect().top) / height));
        p.style.setProperty("--cover", covered.toFixed(4));
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    measure();
    for (const p of plates) {
      const surface = p.querySelector(".v-plate__surface");
      surface?.addEventListener(
        "pointermove",
        (e) => {
          if (e.pointerType !== "mouse") return;
          const rect = surface.getBoundingClientRect();
          surface.style.setProperty("--gx", `${e.clientX - rect.left}px`);
          surface.style.setProperty("--gy", `${e.clientY - rect.top}px`);
        },
        { passive: true }
      );
    }
  }

  // ---------------------------------------------------------------- landing progress ruler
  function initRuler() {
    const ruler = document.getElementById("v-ruler");
    const deck = document.getElementById("v-deck");
    if (!ruler || !deck) return;
    const plates = [...deck.querySelectorAll("[data-frame]")];
    if (!plates.length) return;
    const navH = parseFloat(getComputedStyle(root).getPropertyValue("--v-nav-h")) || 68;
    const items = [
      { label: "封面", cls: "is-top", kind: "top" },
      ...plates.map((p, i) => ({
        label: `${String(i + 1).padStart(2, "0")} ${p.querySelector(".v-plate__title")?.textContent?.trim() || "机制"}`,
        cls: "",
        kind: "frame",
        frame: i
      })),
      { label: "全部机制", cls: "is-end", kind: "end" }
    ];
    ruler.textContent = "";
    const btns = items.map((it) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `v-ruler__tick ${it.cls}`.trim();
      b.setAttribute("aria-label", it.label);
      b.title = it.label;
      b.addEventListener("click", () => {
        let top = 0;
        const warm = (from, to) => {
          for (let i = from; i <= to; i++) {
            const img = plates[i]?.querySelector("img");
            if (!img || img.complete) continue;
            img.loading = "eager";
            const pre = new Image();
            pre.src = img.currentSrc || img.src;
          }
        };
        if (it.kind === "top") top = 0;
        else if (it.kind === "end") {
          const outro = document.querySelector(".v-outro");
          if (!outro) return;
          warm(Math.max(0, plates.length - 2), plates.length - 1);
          top = outro.getBoundingClientRect().top + window.scrollY - navH - 18;
        } else {
          const plate = plates[it.frame];
          if (!plate) return;
          warm(it.frame, Math.min(plates.length - 1, it.frame + 1));
          const sticky = getComputedStyle(plate).position === "sticky";
          if (sticky) {
            const deckAbs = deck.getBoundingClientRect().top + window.scrollY;
            const stickyTop = parseFloat(getComputedStyle(plates[0]).top) || 0;
            const margin = parseFloat(getComputedStyle(plate).marginBottom) || 14;
            const step = plate.offsetHeight + margin;
            top = deckAbs + it.frame * step - stickyTop + 2;
          } else {
            top = plate.getBoundingClientRect().top + window.scrollY - navH - 16;
          }
        }
        window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
      });
      ruler.appendChild(b);
      return b;
    });
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const outro = document.querySelector(".v-outro");
      const sticky = getComputedStyle(plates[0]).position === "sticky";
      let active = 0;
      if (sticky) {
        const deckAbs = deck.getBoundingClientRect().top + window.scrollY;
        const stickyTop = parseFloat(getComputedStyle(plates[0]).top) || 0;
        const margin = parseFloat(getComputedStyle(plates[0]).marginBottom) || 14;
        const step = plates[0].offsetHeight + margin;
        const start = deckAbs - stickyTop;
        if (window.scrollY < start - vh * 0.16) active = 0;
        else {
          active = Math.min(plates.length, Math.max(1, Math.floor((window.scrollY - start + step * 0.34) / step) + 1));
          if (outro && outro.getBoundingClientRect().top < vh * 0.62) active = items.length - 1;
        }
      } else {
        let best = 0;
        let bestDist = Infinity;
        plates.forEach((p, i) => {
          const r = p.getBoundingClientRect();
          const d = Math.abs(r.top - vh * 0.28);
          if (r.bottom > 0 && d < bestDist) {
            bestDist = d;
            best = i;
          }
        });
        active = best + 1;
        if (window.scrollY < deck.getBoundingClientRect().top + window.scrollY - vh * 0.45) active = 0;
        if (outro && outro.getBoundingClientRect().top < vh * 0.55) active = items.length - 1;
      }
      btns.forEach((b, i) => {
        const on = i === active;
        b.classList.toggle("is-on", on);
        if (on) b.setAttribute("aria-current", "true");
        else b.removeAttribute("aria-current");
      });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    update();
  }

  // ---------------------------------------------------------------- scroll reveal
  function initReveal() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    const els = [...document.querySelectorAll(".v-reveal")].filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
    if (!els.length) return;
    for (const el of els) el.classList.add("is-armed");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );
    for (const el of els) io.observe(el);
    window.addEventListener("beforeprint", () => els.forEach((el) => el.classList.add("is-in")));
  }

  // ---------------------------------------------------------------- browse page filters
  function initBrowse() {
    const q = document.getElementById("b-q");
    if (!q) return;
    const tiles = [...document.querySelectorAll(".v-tile")];
    const sections = [...document.querySelectorAll("[data-b-section]")];
    const layerBtns = [...document.querySelectorAll("[data-b-layer]")];
    const count = document.getElementById("b-count");
    const empty = document.getElementById("b-empty");
    const clear = document.querySelector("[data-b-clear]");
    const reset = document.getElementById("b-reset");
    const FILLER = ["为什么", "怎么样", "怎么", "如何", "总是", "一直", "经常", "常常", "玩家", "我想要", "我想", "希望", "想要", "需要", "应该", "可以"];
    let layer = "";
    const blob = (t) => t.dataset.search || "";
    const termOk = (term, haystack) => {
      if (!term) return true;
      if (haystack.includes(term)) return true;
      const runs = term.match(/[\u3400-\u9fff]+/g) ?? [];
      const latin = term.replace(/[\u3400-\u9fff]+/g, " ").split(/\s+/).filter(Boolean);
      if (latin.some((w) => !haystack.includes(w))) return false;
      if (!runs.length) return true;
      return runs.every((run) => {
        let s = run;
        for (const f of FILLER) if (s.length > f.length) s = s.split(f).join("");
        if (!s) return true;
        if (s.length <= 2) return haystack.includes(s);
        for (let i = 0; i + 2 < s.length; i++) if (haystack.includes(s.slice(i, i + 3))) return true;
        if (s.length >= 5) {
          let hit = 0;
          let total = 0;
          for (let i = 0; i + 1 < s.length; i++) {
            total += 1;
            if (haystack.includes(s.slice(i, i + 2))) hit += 1;
          }
          return hit / total >= 0.6;
        }
        return false;
      });
    };
    const apply = () => {
      const terms = q.value.trim().toLowerCase().split(/[\s,，。.!！?？;；:：、]+/).filter(Boolean);
      if (clear) clear.hidden = q.value.length === 0;
      let shown = 0;
      for (const tile of tiles) {
        const ok = (!layer || tile.dataset.bLayer === layer) && terms.every((t) => termOk(t, blob(tile)));
        tile.hidden = !ok;
        if (ok) shown += 1;
      }
      for (const sec of sections) sec.hidden = !sec.querySelector(".v-tile:not([hidden])");
      if (count) count.textContent = shown === tiles.length ? `${tiles.length} 张画面` : `显示 ${shown} / ${tiles.length} 张`;
      if (empty) empty.hidden = shown !== 0;
    };
    const setLayer = (next) => {
      layer = next || "";
      for (const b of layerBtns) {
        const on = (b.dataset.bLayer || "") === layer;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", String(on));
      }
      apply();
    };
    for (const b of layerBtns) b.addEventListener("click", () => setLayer(b.dataset.bLayer));
    q.addEventListener("input", apply);
    q.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && q.value) {
        q.value = "";
        apply();
      }
    });
    clear?.addEventListener("click", () => {
      q.value = "";
      apply();
      q.focus();
    });
    reset?.addEventListener("click", () => {
      q.value = "";
      setLayer("");
      q.focus();
    });
    const params = new URLSearchParams(location.search);
    if (params.get("q")) q.value = params.get("q");
    const hashLayer = location.hash.replace("#b-", "");
    if (/^L[0-5]$/.test(hashLayer)) setLayer(hashLayer);
    else apply();
  }

  // ---------------------------------------------------------------- reading page: talks + toc highlight
  function initDoc() {
    for (const frame of document.querySelectorAll(".v-talk__frame[data-embed]")) {
      const btn = frame.querySelector("[data-load-embed]");
      btn?.addEventListener("click", () => {
        const iframe = document.createElement("iframe");
        iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(frame.dataset.embed)}`;
        iframe.title = btn.dataset.title || "公开演讲";
        iframe.allow = "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        frame.replaceChildren(iframe);
      });
    }
    const toc = document.querySelector(".v-doc-toc");
    if (toc) {
      const links = [...toc.querySelectorAll("a")];
      const targets = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
      if (targets.length && "IntersectionObserver" in window) {
        const io = new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              if (!e.isIntersecting) continue;
              const id = `#${e.target.id}`;
              links.forEach((a) => a.classList.toggle("is-on", a.getAttribute("href") === id));
            }
          },
          { rootMargin: "-18% 0px -70% 0px", threshold: 0 }
        );
        targets.forEach((t) => io.observe(t));
      }
    }
  }

  initHeroField();
  initKeyword();
  initSearch();
  initDeck();
  initRuler();
  initReveal();
  initBrowse();
  initDoc();
})();
