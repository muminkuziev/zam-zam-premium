/* Homepage: "Menyu" links open the full-screen e-menu (/menu/) as an animated overlay,
   plus a chef-picks teaser in the #menu section. Dish data: menu-demo/data.js (sample). */
(() => {
  const D = window.ZZ_DEMO;
  const T = {
    uz: { kicker: "Oshpaz tavsiya qiladi", open: "To‘liq menyuni ochish", note: "Namuna: taomlar, narxlar va rasmlar vaqtinchalik.", close: "Menyu" },
    pl: { kicker: "Polecane przez szefa kuchni", open: "Otwórz pełne menu", note: "Przykład: dania, ceny i zdjęcia są tymczasowe.", close: "Menu" },
    ru: { kicker: "Шеф рекомендует", open: "Открыть полное меню", note: "Пример: блюда, цены и фото временные.", close: "Меню" },
    en: { kicker: "Chef recommends", open: "Open the full menu", note: "Sample: dishes, prices and photos are placeholders.", close: "Menu" }
  };
  const t = () => T[(document.documentElement.lang || "uz").slice(0, 2)] || T.uz;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- overlay ---------- */
  const box = document.createElement("div");
  box.className = "zzm"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", t().close);
  document.body.appendChild(box);
  let frame = null, ready = null, open = false, lastFocus = null;
  function ensureFrame() {
    if (frame) return ready;
    frame = document.createElement("iframe");
    frame.title = t().close; frame.src = "menu/?v=6";
    ready = new Promise(res => frame.addEventListener("load", res, { once: true }));
    box.appendChild(frame);
    return ready;
  }
  const post = msg => frame && frame.contentWindow && frame.contentWindow.postMessage(msg, location.origin);

  async function openMenu(origin, dishId) {
    if (open) return;
    open = true; lastFocus = document.activeElement;
    const r = origin && origin.getBoundingClientRect ? origin.getBoundingClientRect() : null;
    box.style.setProperty("--ox", r ? `${r.left + r.width / 2}px` : "50%");
    box.style.setProperty("--oy", r ? `${r.top + r.height / 2}px` : "50%");
    const wait = ensureFrame();
    document.documentElement.classList.add("zzm-lock");
    void box.offsetWidth; box.classList.add("is-open");
    if (location.hash !== "#menu") history.pushState({ zzm: 1 }, "", "#menu");
    await wait;
    if (dishId) setTimeout(() => post({ zz: "open-dish", id: dishId }), 350);
    frame.focus();
  }
  function closeMenu(fromPop) {
    if (!open) return;
    open = false;
    box.classList.remove("is-open");
    document.documentElement.classList.remove("zzm-lock");
    setTimeout(() => post({ zz: "menu-reset" }), 700);
    if (!fromPop && location.hash === "#menu") history.back();
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }

  addEventListener("message", e => {
    if (e.origin !== location.origin || !e.data) return;
    if (e.data.zz === "menu-close") closeMenu();
    if (e.data.zz === "reserve") {
      closeMenu();
      setTimeout(() => window.ZZ_openReserve ? window.ZZ_openReserve() : (location.hash = "#reservation"), 450);
    }
  });
  addEventListener("popstate", () => { if (open && location.hash !== "#menu") closeMenu(true); });

  // Every "Menyu" link (header nav, hero button, mobile nav) opens the overlay.
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href="#menu"], [data-open-full-menu]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    openMenu(a, a.dataset.dish);
  });
  if (location.hash === "#menu") addEventListener("load", () => openMenu(null));

  // Warm the iframe up after the page settles so the first open is instant.
  addEventListener("load", () => setTimeout(() => ensureFrame(), 2500));

  /* ---------- teaser in the #menu section ---------- */
  const host = document.querySelector("#menu .sec__inner");
  if (!host || !D) return;
  const wrap = document.createElement("div");
  wrap.className = "zzt";
  host.appendChild(wrap);
  function renderTeaser() {
    const s = t();
    wrap.innerHTML = `<p class="zzt__kicker">${esc(s.kicker)}</p>
      <div class="zzt__rail">${D.chefPicks.map(id => {
        const d = D.dishes.find(x => x.id === id);
        return `<button class="zzt__card" type="button" data-open-full-menu data-dish="${d.id}" aria-label="${esc(d.name)}">
          <img src="${D.U(D.photos[d.ph].id, 600)}" srcset="${[400, 600, 900].map(w => `${D.U(D.photos[d.ph].id, w)} ${w}w`).join(", ")}" sizes="(max-width:820px) 64vw, 290px" alt="${esc(d.name)}" loading="lazy" decoding="async">
          <span class="zzt__name">${esc(d.name)}<small>${d.price} zł${d.unit ? ` / ${esc(d.unit)}` : ""}</small></span>
        </button>`;
      }).join("")}</div>
      <div class="zzt__foot">
        <button class="btn btn--primary btn--sm" type="button" data-open-full-menu>${esc(s.open)}</button>
        <p class="zzt__note">${esc(s.note)}</p>
      </div>`;
  }
  renderTeaser();
  new MutationObserver(renderTeaser).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
