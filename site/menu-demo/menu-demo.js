/* Zam-Zam e-menu DEMO: full-screen menu, chef picks, sticky tabs with scroll-spy,
   search, and a dish bottom sheet (drag down to close on phones). */
(() => {
  const D = window.ZZ_DEMO, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const byId = Object.fromEntries(D.dishes.map(d => [d.id, d]));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const price = d => `${d.price} zł`;
  const img = (d, w) => D.U(D.photos[d.ph].id, w);
  const srcset = d => [400, 640, 900].map(w => `${img(d, w)} ${w}w`).join(", ");

  const menu = $("#menu"), scroller = $("[data-scroll]");
  // PAGE: the real /menu/ page (no demo intro). EMBED: shown inside the homepage overlay iframe.
  const PAGE = !document.querySelector("[data-open-menu]"), EMBED = PAGE && window.parent !== window;
  const toParent = msg => window.parent.postMessage({ zz: msg }, location.origin);
  const leave = () => EMBED ? toParent("menu-close") : (location.href = "../");
  const star = '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="m10 1.8 2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.7l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z"/></svg>';
  const plus = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

  /* ---------- render ---------- */
  $("[data-chef]").innerHTML = D.chefPicks.map((id, i) => {
    const d = byId[id];
    return `<button class="pick rise" style="--i:${i}" type="button" data-dish="${d.id}" aria-label="${esc(d.name)}, ${price(d)}">
      <img src="${img(d, 900)}" srcset="${srcset(d)}" sizes="(min-width:1100px) 300px, (min-width:700px) 44vw, 82vw" alt="${esc(d.name)}" ${i > 1 ? 'loading="lazy"' : ""} decoding="async">
      <span class="pick__badge">${star} Oshpaz tanlovi</span>
      <span class="pick__info">
        <p class="pick__note">${esc(d.chef || d.desc)}</p>
        <p class="pick__name">${esc(d.name)}</p>
        <span class="pick__row"><span class="pick__price">${price(d)}${d.unit ? ` <small>/ ${esc(d.unit)}</small>` : ""}</span><span class="pick__more">Batafsil</span></span>
      </span>
    </button>`;
  }).join("");
  $("[data-chef-dots]").innerHTML = D.chefPicks.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("");

  $("[data-tabs]").innerHTML = D.cats.map((c, i) =>
    `<button class="tab rise" style="--i:${i + 3}" type="button" data-tab="${c.id}" aria-current="${i ? "false" : "true"}">${esc(c.name)}</button>`).join("");

  $("[data-sections]").innerHTML = D.cats.map(c => {
    const list = D.dishes.filter(d => d.cat === c.id);
    return `<section class="cat" id="cat-${c.id}" data-cat="${c.id}" aria-labelledby="h-${c.id}">
      <h2 class="cat__title" id="h-${c.id}">${esc(c.name)} <small>${list.length} ta taom</small></h2>
      <div class="grid">${list.map((d, i) => `
        <button class="card reveal" style="--i:${i % 4}" type="button" data-dish="${d.id}" data-search-text="${esc((d.name + " " + d.desc + " " + d.ing.join(" ")).toLowerCase())}">
          <span class="card__media"><img src="${img(d, 640)}" srcset="${srcset(d)}" loading="lazy" sizes="(min-width:1100px) 300px, (min-width:700px) 31vw, 46vw" alt="${esc(d.name)}" decoding="async">
            ${d.tags[0] ? `<span class="card__tag">${esc(d.tags[0])}</span>` : ""}</span>
          <span class="card__body">
            <span class="card__name">${esc(d.name)}</span>
            <span class="card__desc">${esc(d.desc)}</span>
            <span class="card__foot"><span class="card__price">${price(d)}${d.unit ? ` <small>/ ${esc(d.unit)}</small>` : ""}</span><span class="card__plus" aria-hidden="true">${plus}</span></span>
          </span>
        </button>`).join("")}</div>
    </section>`;
  }).join("");

  const seen = new Set();
  $("[data-credits]").innerHTML = Object.values(D.photos).filter(p => !seen.has(p.page) && seen.add(p.page))
    .map(p => `<li><a href="${p.page}" target="_blank" rel="noopener">${esc(p.name)}</a> / Unsplash</li>`).join("");

  /* ---------- lazy images + card reveal ---------- */
  $$(".card img").forEach(im => im.complete && im.naturalWidth ? im.classList.add("is-loaded") : im.addEventListener("load", () => im.classList.add("is-loaded"), { once: true }));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in"); io.unobserve(e.target);
  }), { root: scroller, rootMargin: "120px 0px" });
  $$(".card").forEach(c => io.observe(c));

  /* ---------- open / close full-screen menu ---------- */
  let lastFocus;
  function openMenu(ev) {
    lastFocus = document.activeElement;
    const r = ev && ev.currentTarget ? ev.currentTarget.getBoundingClientRect() : null;
    if (r) { menu.style.setProperty("--ox", `${r.left + r.width / 2}px`); menu.style.setProperty("--oy", `${r.top + r.height / 2}px`); }
    menu.hidden = false; document.body.classList.add("is-locked");
    void menu.offsetWidth; menu.classList.add("is-open");
    if (location.hash !== "#menu") history.pushState({ m: 1 }, "", "#menu");
  }
  function closeMenu(fromPop) {
    menu.classList.remove("is-open");
    setTimeout(() => { menu.hidden = true; document.body.classList.remove("is-locked"); lastFocus && lastFocus.focus(); }, 650);
    if (!fromPop && location.hash === "#menu") history.back();
  }
  $$("[data-open-menu]").forEach(b => b.addEventListener("click", openMenu));
  $("[data-close-menu]").addEventListener("click", () => PAGE ? leave() : closeMenu());

  /* ---------- chef rail dots ---------- */
  const rail = $("[data-chef]"), dots = $$("[data-chef-dots] i");
  rail.addEventListener("scroll", () => {
    const cards = $$(".pick", rail), mid = rail.scrollLeft + rail.clientWidth / 2;
    let best = 0, bd = 1e9;
    cards.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
    dots.forEach((d, i) => d.classList.toggle("on", i === best));
  }, { passive: true });

  /* ---------- tabs + scroll-spy ---------- */
  const tabs = $$(".tab"), tabBar = $("[data-tabs]");
  const setTab = id => tabs.forEach(t => {
    const on = t.dataset.tab === id; t.setAttribute("aria-current", on);
    if (on) tabBar.scrollTo({ left: t.offsetLeft - tabBar.clientWidth / 2 + t.offsetWidth / 2, behavior: "smooth" });
  });
  let spyLock = 0;
  tabs.forEach(t => t.addEventListener("click", () => {
    const sec = $(`#cat-${t.dataset.tab}`); if (!sec || sec.hidden) return;
    setTab(t.dataset.tab); spyLock = Date.now() + 900;
    scroller.scrollTo({ top: sec.offsetTop - tabBar.offsetHeight + 4, behavior: "smooth" });
  }));
  scroller.addEventListener("scroll", () => {
    if (Date.now() < spyLock) return;
    const y = scroller.scrollTop + tabBar.offsetHeight + 30;
    let cur = D.cats[0].id;
    $$(".cat").forEach(s => { if (!s.hidden && s.offsetTop <= y) cur = s.dataset.cat; });
    const active = tabs.find(t => t.getAttribute("aria-current") === "true");
    if (!active || active.dataset.tab !== cur) setTab(cur);
  }, { passive: true });

  /* ---------- search ---------- */
  $("[data-search]").addEventListener("input", e => {
    const q = e.target.value.trim().toLowerCase();
    let any = false;
    $$(".cat").forEach(sec => {
      let n = 0;
      $$(".card", sec).forEach(c => { const ok = !q || c.dataset.searchText.includes(q); c.hidden = !ok; if (ok) { n++; if (!c.classList.contains("in")) { io.unobserve(c); io.observe(c); } } });
      sec.hidden = n === 0; any = any || n > 0;
    });
    $(".chef").hidden = !!q;
    $("[data-empty]").hidden = any;
  });

  /* ---------- dish sheet ---------- */
  const sheet = $("[data-sheet]"), panel = $("[data-panel]");
  let sheetFocus;
  function openSheet(id) {
    const d = byId[id], p = D.photos[d.ph];
    sheetFocus = document.activeElement;
    const im = $("[data-s-img]"); im.src = img(d, 1100); im.srcset = [640, 900, 1200].map(w => `${img(d, w)} ${w}w`).join(", ");
    im.sizes = "(min-width:700px) 440px, 100vw"; im.alt = d.name;
    $("[data-s-credit]").innerHTML = `Foto: <a href="${p.page}" target="_blank" rel="noopener">${esc(p.name)}</a> / Unsplash`;
    $("[data-s-tags]").innerHTML = (D.chefPicks.includes(d.id) ? ["Oshpaz tanlovi", ...d.tags] : d.tags).map(t => `<span>${esc(t)}</span>`).join("");
    $("[data-s-name]").textContent = d.name;
    $("[data-s-desc]").textContent = d.desc;
    $("[data-s-facts]").innerHTML = [["Hajmi", d.weight], ["Tayyorlanadi", d.time], ["Porsiya", d.unit || "1 porsiya"]]
      .map(([k, v]) => `<li>${k}<b>${esc(v)}</b></li>`).join("");
    $("[data-s-ing]").innerHTML = d.ing.map(x => `<li>${esc(x)}</li>`).join("");
    $("[data-s-price]").textContent = price(d);
    $("[data-s-unit]").textContent = d.unit ? `/ ${d.unit}` : "";
    $(".sheet__body").scrollTop = 0;
    sheet.hidden = false; document.body.classList.add("sheet-open");
    sheet.style.setProperty("--drag", "0px");
    void panel.offsetWidth; sheet.classList.add("is-open");
    setTimeout(() => $(".sheet__close").focus({ preventScroll: true }), 300);
  }
  function closeSheet() {
    sheet.classList.remove("is-open"); sheet.style.setProperty("--drag", "0px");
    document.body.classList.remove("sheet-open");
    setTimeout(() => { sheet.hidden = true; sheetFocus && sheetFocus.focus({ preventScroll: true }); }, 420);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-dish]"); if (b) openSheet(b.dataset.dish);
    if (e.target.closest("[data-close-sheet]")) closeSheet();
  });
  $("[data-s-book]").addEventListener("click", e => {
    // Demo: show where the button leads without leaving the page.
    e.preventDefault();
    if (PAGE) { closeSheet(); EMBED ? toParent("reserve") : (location.href = "../#reservation"); return; }
    const a = e.currentTarget, t = a.textContent;
    a.textContent = "✓ Bron sahifasiga o‘tadi"; setTimeout(() => { a.textContent = t; }, 1600);
  });

  // drag-down to close (phones)
  let y0 = null, dy = 0;
  const startDrag = e => { if (innerWidth >= 700) return; y0 = (e.touches ? e.touches[0] : e).clientY; dy = 0; sheet.classList.add("is-dragging"); };
  const moveDrag = e => { if (y0 === null) return; dy = Math.max(0, (e.touches ? e.touches[0] : e).clientY - y0); sheet.style.setProperty("--drag", `${dy}px`); };
  const endDrag = () => { if (y0 === null) return; y0 = null; sheet.classList.remove("is-dragging"); dy > 110 ? closeSheet() : sheet.style.setProperty("--drag", "0px"); };
  [$("[data-grip]"), $(".sheet__media")].forEach(h => { h.addEventListener("touchstart", startDrag, { passive: true }); h.addEventListener("pointerdown", e => e.pointerType === "mouse" && startDrag(e)); });
  addEventListener("touchmove", moveDrag, { passive: true }); addEventListener("pointermove", e => e.pointerType === "mouse" && moveDrag(e));
  addEventListener("touchend", endDrag); addEventListener("pointerup", endDrag);

  /* ---------- keyboard + history ---------- */
  addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!sheet.hidden) closeSheet(); else if (PAGE) leave(); else if (!menu.hidden) closeMenu();
  });
  addEventListener("popstate", () => {
    if (!sheet.hidden) closeSheet();
    if (!PAGE && !menu.hidden && location.hash !== "#menu") closeMenu(true);
  });

  // Open straight away so the owner sees the menu immediately (animation from the button).
  if (PAGE) {
    menu.hidden = false; menu.classList.add("is-static", "is-open"); document.body.classList.add("is-locked");
    if (EMBED) addEventListener("message", e => { if (e.origin === location.origin && e.data && e.data.zz === "menu-reset") { if (!sheet.hidden) closeSheet(); scroller.scrollTop = 0; } if (e.origin === location.origin && e.data && e.data.zz === "open-dish" && byId[e.data.id]) openSheet(e.data.id); });
  } else if (!matchMedia("(prefers-reduced-motion: reduce)").matches || location.hash === "#menu") {
    setTimeout(() => $("[data-open-menu]").click(), location.hash === "#menu" ? 0 : 700);
  }
})();
