(() => {
  /**
   * If the main stylesheet never applies (404, blocked path, stale cache),
   * keep the dark academy chrome so users never see a bare white document.
   */
  function ensureThemeLoaded() {
    try {
      const bg = getComputedStyle(document.body).backgroundColor;
      const isWhite =
        bg === "rgb(255, 255, 255)" ||
        bg === "rgba(0, 0, 0, 0)" ||
        bg === "transparent";
      const localSheet = [...document.styleSheets].some((s) => {
        try {
          return s.href && /style\.css/.test(s.href) && s.cssRules && s.cssRules.length > 50;
        } catch {
          // file:// may block cssRules reads; treat present link as ok if critical exists
          return s.href && /style\.css/.test(s.href);
        }
      });
      if (!isWhite && localSheet) return;
      if (!isWhite && document.getElementById("academy-critical")) return;
      if (document.getElementById("academy-theme-fallback")) return;
      const style = document.createElement("style");
      style.id = "academy-theme-fallback";
      style.textContent = `
        html, body { background:#0a0b0d !important; color:#f1f2f4 !important; }
        a { color:#e9c48f !important; }
        .site-nav, [data-topnav] { background:#111317 !important; color:#eceef1 !important; }
        .card, .track-card, .callout, .on-this-page { background:#15171c !important; border:1px solid rgba(255,255,255,.12) !important; }
        pre, code { background:#0d0f12 !important; color:#d9dce1 !important; }
      `;
      document.head.appendChild(style);
    } catch {
      /* ignore */
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureThemeLoaded);
  } else {
    ensureThemeLoaded();
  }
  window.addEventListener("load", ensureThemeLoaded);

  const progress = document.getElementById("scroll-progress");
  const backTop = document.querySelector(".back-top") || (() => {
    const b = document.createElement("button");
    b.className = "back-top";
    b.type = "button";
    b.setAttribute("aria-label", "Back to top");
    b.textContent = "↑";
    document.body.appendChild(b);
    return b;
  })();

  function setProgress() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const pct = max > 0 ? (doc.scrollTop / max) * 100 : 0;
    if (progress) progress.style.transform = `scaleX(${pct / 100})`;
    backTop.classList.toggle("show", window.scrollY > 500);
  }

  function bindNav() {
    // Event delegation: curriculum remounts refill .nav-drawer innerHTML on the hub
    const close = () => {
      const toggle = document.querySelector(".nav-toggle");
      const drawer = document.querySelector(".nav-drawer");
      const overlay = document.querySelector(".nav-overlay");
      const hadFocus = drawer && drawer.contains(document.activeElement);
      drawer?.classList.remove("open");
      overlay?.classList.remove("open");
      toggle?.setAttribute("aria-expanded", "false");
      toggle?.setAttribute("aria-label", "Open curriculum");
      document.body.style.overflow = "";
      if (hadFocus) toggle?.focus();
    };
    const open = () => {
      const toggle = document.querySelector(".nav-toggle");
      const drawer = document.querySelector(".nav-drawer");
      const overlay = document.querySelector(".nav-overlay");
      drawer?.classList.add("open");
      overlay?.classList.add("open");
      toggle?.setAttribute("aria-expanded", "true");
      toggle?.setAttribute("aria-label", "Close curriculum");
      document.body.style.overflow = "hidden";
      const first = drawer?.querySelector(".side-link.active") || drawer?.querySelector("a");
      if (first) requestAnimationFrame(() => first.focus({ preventScroll: true }));
    };

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const drawer = document.querySelector(".nav-drawer");
      if (drawer?.classList.contains("open")) {
        e.preventDefault();
        close();
      }
    });

    document.addEventListener("click", (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest(".nav-toggle")) {
        const drawer = document.querySelector(".nav-drawer");
        if (drawer?.classList.contains("open")) close();
        else open();
        return;
      }
      if (t.closest(".nav-overlay")) {
        close();
        return;
      }
      if (t.closest(".nav-drawer a")) {
        close();
      }
    });
  }

  backTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Reveal
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("visible"));
  }

  // Copy buttons (status announced once via a shared polite live region)
  const copyStatus = document.createElement("p");
  copyStatus.className = "sr-only";
  copyStatus.setAttribute("role", "status");
  document.body.appendChild(copyStatus);
  const announce = (msg) => {
    copyStatus.textContent = "";
    requestAnimationFrame(() => { copyStatus.textContent = msg; });
  };
  document.querySelectorAll(".pre-wrap").forEach((wrap) => {
    const pre = wrap.querySelector("pre");
    if (!pre || wrap.querySelector(".copy-btn")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy-btn";
    btn.textContent = "Copy";
    btn.setAttribute("aria-label", "Copy code to clipboard");
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(pre.innerText);
        btn.textContent = "Copied";
        btn.classList.add("copied");
        announce("Copied to clipboard");
        setTimeout(() => {
          btn.textContent = "Copy";
          btn.classList.remove("copied");
        }, 1500);
      } catch {
        btn.textContent = "Failed";
        announce("Copy failed — select the text and copy it manually");
        setTimeout(() => { btn.textContent = "Copy"; }, 1500);
      }
    });
    wrap.appendChild(btn);
  });

  // Wide code blocks scroll sideways: make them reachable by keyboard
  const markScrollablePre = () => {
    document.querySelectorAll(".pre-wrap pre").forEach((pre) => {
      if (pre.scrollWidth > pre.clientWidth + 1) {
        pre.setAttribute("tabindex", "0");
        if (!pre.hasAttribute("aria-label")) pre.setAttribute("aria-label", "Code (scroll sideways)");
      } else if (pre.getAttribute("aria-label") === "Code (scroll sideways)") {
        pre.removeAttribute("tabindex");
        pre.removeAttribute("aria-label");
      }
    });
  };

  // Tables stack into labelled cards on phones (CSS keys off .table-stack + data-label)
  document.querySelectorAll(".table-wrap table").forEach((table) => {
    const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
    if (heads.length < 3) return;
    table.querySelectorAll("tbody tr").forEach((tr) => {
      [...tr.children].forEach((cell, i) => {
        if (!cell.hasAttribute("data-label")) cell.setAttribute("data-label", heads[i] || "");
      });
    });
    // display:block on phones drops native table semantics; keep them explicit
    table.setAttribute("role", "table");
    table.querySelectorAll("thead, tbody").forEach((g) => g.setAttribute("role", "rowgroup"));
    table.querySelectorAll("tr").forEach((tr) => tr.setAttribute("role", "row"));
    table.querySelectorAll("th").forEach((th) => th.setAttribute("role", "columnheader"));
    table.querySelectorAll("td").forEach((td) => td.setAttribute("role", "cell"));
    table.classList.add("table-stack");
    table.closest(".table-wrap")?.classList.add("is-stacked");
  });

  // Cheatsheet filter
  const filter = document.getElementById("cmd-filter");
  if (filter) {
    filter.addEventListener("input", () => {
      const q = filter.value.trim().toLowerCase();
      document.querySelectorAll(".cmd-item").forEach((item) => {
        const hay = item.textContent.toLowerCase();
        item.classList.toggle("is-hidden", q && !hay.includes(q));
      });
      document.querySelectorAll(".cmd-group").forEach((group) => {
        const any = [...group.querySelectorAll(".cmd-item")].some(
          (i) => !i.classList.contains("is-hidden")
        );
        group.style.display = any ? "" : "none";
      });
    });
  }

  // Active sidebar scroll into view
  const active = document.querySelector(".side-link.active");
  if (active) {
    active.scrollIntoView({ block: "nearest" });
  }

  // Soft page entrance
  document.documentElement.classList.add("js-ready");
  requestAnimationFrame(() => {
    document.body.classList.add("page-ready");
  });

  // Self-check forms (Phase 1)
  document.querySelectorAll("[data-self-check-form]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const names = new Set();
      form.querySelectorAll("input[type=radio]").forEach((r) => names.add(r.name));
      let right = 0;
      let total = 0;
      names.forEach((name) => {
        total++;
        if (data.get(name) === "right") right++;
      });
      const result = form.querySelector("[data-self-check-result]");
      if (result) {
        result.hidden = false;
        if (right === total && total > 0) {
          result.textContent = `Nice — ${right}/${total} correct. If you finished the lab, mark the lesson complete below.`;
          result.className = "self-check-result ok";
        } else {
          result.textContent = `${right}/${total} correct. Review the lesson, then try again.`;
          result.className = "self-check-result bad";
        }
      }
    });
  });

  // Reset progress (lessons may include a footer control)
  document.querySelectorAll("[data-reset-progress]").forEach((btn) => {
    if (btn.id === "reset-progress-btn") return; // hub binds its own
    btn.addEventListener("click", () => {
      if (!window.GROK_ACADEMY || !GROK_ACADEMY.resetProgress) return;
      if (!confirm("Reset all academy progress on this browser?")) return;
      GROK_ACADEMY.resetProgress();
      location.reload();
    });
  });

  window.addEventListener("scroll", setProgress, { passive: true });
  window.addEventListener("resize", setProgress);
  setProgress();
  markScrollablePre();
  let preTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(preTimer);
    preTimer = setTimeout(markScrollablePre, 200);
  });
  bindNav();

  // Dev-only palette switcher: appears after visiting any page with ?palette=<name>
  // (the head boot script applies it before paint); ?palette=reset clears it.
  function installPaletteSwitcher() {
    const root = document.documentElement;
    if (!root.hasAttribute("data-palette-dev") || document.querySelector(".palette-dev")) return;
    const palettes = [
      ["ember", "Ember"],
      ["signal", "Signal"],
      ["ink", "Ink"],
    ];
    const syncTheme = () => {
      const meta = document.querySelector('meta[name="theme-color"]');
      const theme = getComputedStyle(root).getPropertyValue("--theme").trim();
      if (meta && theme) meta.setAttribute("content", theme);
    };
    const bar = document.createElement("div");
    bar.className = "palette-dev no-print";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Preview palette (dev only)");
    bar.innerHTML =
      `<span class="palette-dev-label" aria-hidden="true">Palette</span>` +
      palettes
        .map(([id, name]) => `<button type="button" data-palette-pick="${id}"><span class="palette-dev-swatch" aria-hidden="true"></span>${name}</button>`)
        .join("") +
      `<button type="button" data-palette-pick="reset" aria-label="Exit palette preview">×</button>`;
    const sync = () => {
      const current = root.getAttribute("data-palette");
      bar.querySelectorAll("[data-palette-pick]").forEach((b) => {
        if (b.dataset.palettePick !== "reset") b.setAttribute("aria-pressed", String(b.dataset.palettePick === current));
      });
      syncTheme();
    };
    bar.addEventListener("click", (e) => {
      const btn = e.target instanceof Element ? e.target.closest("[data-palette-pick]") : null;
      if (!btn) return;
      const pick = btn.dataset.palettePick;
      const url = new URL(location.href);
      url.searchParams.set("palette", pick);
      if (pick === "reset") {
        location.replace(url);
        return;
      }
      try {
        sessionStorage.setItem("bwg-palette", pick);
      } catch {
        /* private mode: attribute still applies for this page */
      }
      root.setAttribute("data-palette", pick);
      history.replaceState(null, "", url);
      sync();
    });
    document.body.appendChild(bar);
    sync();
  }
  installPaletteSwitcher();

  // A11y + perf (also installed from curriculum.mount; safe to re-run)
  if (globalThis.GROK_A11Y_PERF && typeof GROK_A11Y_PERF.installA11yPerf === "function") {
    GROK_A11Y_PERF.installA11yPerf({ document });
  } else if (window.GROK_ACADEMY && typeof GROK_ACADEMY._installA11yPerf === "function") {
    GROK_ACADEMY._installA11yPerf();
  }
})();
