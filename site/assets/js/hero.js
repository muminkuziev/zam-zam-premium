(() => {
  "use strict";
  const dict = window.ZZ_I18N || {};
  const params = new URLSearchParams(location.search);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- language ---------- */
  const langRoot = document.querySelector(".lang");
  const langBtn = langRoot.querySelector(".lang__btn");
  const langItems = [...langRoot.querySelectorAll("[data-lang]")];
  let currentLang = "uz"; window.ZZ_LANG = "uz";

  function applyLang(code) {
    const t = dict[code]; if (!t) return;
    currentLang = code;
    document.documentElement.lang = t.htmlLang;
    document.title = t.docTitle;
    document.querySelectorAll("[data-i18n]").forEach(el => { const v = t[el.dataset.i18n]; if (v) el.textContent = v; });
    document.querySelectorAll("[data-i18n-attr]").forEach(el => {
      const [attr, key] = el.dataset.i18nAttr.split(":"); if (t[key]) el.setAttribute(attr, t[key]);
    });
    document.querySelectorAll(".hero__dots button").forEach((b, i) => b.setAttribute("aria-label", `${i + 1} ${t.slide}`));
    langRoot.querySelector("[data-lang-current]").textContent = code.toUpperCase();
    langItems.forEach(b => b.setAttribute("aria-checked", String(b.dataset.lang === code)));
    try { localStorage.setItem("zz-lang", code); } catch (e) {}
    window.ZZ_LANG = code;
    document.dispatchEvent(new CustomEvent("zz:lang", { detail: code }));
  }
  function setMenu(open) { langRoot.dataset.open = String(open); langBtn.setAttribute("aria-expanded", String(open)); }
  langBtn.addEventListener("click", () => {
    const open = langRoot.dataset.open !== "true"; setMenu(open);
    if (open) (langItems.find(b => b.dataset.lang === currentLang) || langItems[0]).focus();
  });
  langItems.forEach((b, i) => {
    b.addEventListener("click", () => { applyLang(b.dataset.lang); setMenu(false); langBtn.focus(); });
    b.addEventListener("keydown", e => {
      if (e.key === "ArrowDown") { e.preventDefault(); langItems[(i + 1) % langItems.length].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); langItems[(i - 1 + langItems.length) % langItems.length].focus(); }
      if (e.key === "Escape") { setMenu(false); langBtn.focus(); }
    });
  });
  document.addEventListener("click", e => { if (!langRoot.contains(e.target)) setMenu(false); });

  let saved = null; try { saved = localStorage.getItem("zz-lang"); } catch (e) {}
  const initial = params.get("lang") || saved || "uz";
  if (initial !== "uz") applyLang(initial);

  /* ---------- mobile navigation ---------- */
  const nav = document.getElementById("main-nav");
  const toggle = document.querySelector(".menu-toggle");
  toggle.addEventListener("click", () => {
    const open = nav.dataset.open !== "true";
    nav.dataset.open = String(open); toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector(".sr-only").textContent = (dict[currentLang] || {})[open ? "menuClose" : "menuOpen"] || "";
  });
  nav.addEventListener("click", e => { if (e.target.closest("a")) { nav.dataset.open = "false"; toggle.setAttribute("aria-expanded", "false"); } });

  /* ---------- carousel ---------- */
  const hero = document.querySelector(".hero");
  const slides = [...hero.querySelectorAll(".hero__slide")];
  const dots = [...hero.querySelectorAll(".hero__dots button")];
  let index = 0, timer = null, paused = false;
  const INTERVAL = 7000;
  const autoplay = !reduceMotion && !params.has("static");

  function go(i, focus) {
    index = (i + slides.length) % slides.length;
    slides.forEach((s, n) => { s.classList.toggle("is-active", n === index); s.setAttribute("aria-hidden", String(n !== index)); });
    dots.forEach((d, n) => { d.setAttribute("aria-selected", String(n === index)); d.tabIndex = n === index ? 0 : -1; });
    if (focus) dots[index].focus();
    restart();
  }
  function restart() { clearInterval(timer); if (autoplay && !paused) timer = setInterval(() => go(index + 1), INTERVAL); }
  dots.forEach((d, n) => {
    d.addEventListener("click", () => go(n));
    d.addEventListener("keydown", e => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1, true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1, true); }
      if (e.key === "Home") { e.preventDefault(); go(0, true); }
      if (e.key === "End") { e.preventDefault(); go(slides.length - 1, true); }
    });
  });
  // pause while the visitor reads or interacts with the hero
  const pause = v => { paused = v; restart(); };
  hero.addEventListener("mouseenter", () => pause(true));
  hero.addEventListener("mouseleave", () => pause(false));
  hero.addEventListener("focusin", () => pause(true));
  hero.addEventListener("focusout", e => { if (!hero.contains(e.relatedTarget)) pause(false); });
  document.addEventListener("visibilitychange", () => pause(document.hidden));
  // swipe
  let x0 = null, y0 = null;
  const media = hero.querySelector(".hero__slides");
  hero.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  hero.addEventListener("touchend", e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3 && (media.contains(e.target) || window.innerWidth >= 1100)) go(index + (dx < 0 ? 1 : -1));
    x0 = null;
  }, { passive: true });
  go(0);
})();
