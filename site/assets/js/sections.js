/* Zam-Zam core — data-driven sections. Content comes only from the
   restaurant's own database (admin panel). Nothing is invented here:
   when a table is empty, an honest empty state is shown. */
(() => {
  "use strict";
  const C = window.ZZ_CONFIG || {};
  const I = window.ZZ_I18N || {};
  const $ = (s, r = document) => r.querySelector(s);
  const lang = () => window.ZZ_LANG || "uz";
  const tr = k => (I[lang()] || {})[k] || (I.uz || {})[k] || "";
  const pick = v => !v ? "" : typeof v === "string" ? v : (v[lang()] || v.uz || v.pl || v.en || v.ru || "");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = u => /^https:\/\//i.test(u || "") ? u : "";

  async function api(path, opts = {}) {
    const r = await fetch(`${C.supabaseUrl}/rest/v1/${path}`, {
      ...opts,
      headers: { apikey: C.supabaseKey, Authorization: `Bearer ${C.supabaseKey}`, "Content-Type": "application/json", ...(opts.headers || {}) }
    });
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    return r.status === 204 ? null : r.json();
  }

  const state = { cats: [], items: [], gallery: [], faq: [], promos: [], settings: {}, activeCat: null };

  /* ---------- menu ---------- */
  function renderMenu() {
    const tabs = $("[data-menu-tabs]"), list = $("[data-menu-list]"), empty = $("[data-menu-empty]");
    const cats = state.cats.filter(c => state.items.some(i => i.category_id === c.id));
    if (!cats.length) { tabs.innerHTML = ""; list.innerHTML = ""; empty.hidden = false; return; }
    empty.hidden = true;
    if (!cats.some(c => c.id === state.activeCat)) state.activeCat = cats[0].id;
    tabs.innerHTML = cats.map(c => `<button class="menu__tab" role="tab" type="button" id="tab-${c.id}" aria-controls="menu-panel" aria-selected="${c.id === state.activeCat}" tabindex="${c.id === state.activeCat ? 0 : -1}" data-cat="${c.id}">${esc(pick(c.name))}</button>`).join("");
    list.id = "menu-panel"; list.setAttribute("role", "tabpanel"); list.setAttribute("aria-labelledby", `tab-${state.activeCat}`);
    list.innerHTML = state.items.filter(i => i.category_id === state.activeCat).map(i => {
      const img = safeUrl(i.image_url);
      const price = i.price_pln != null ? `<span class="dish__price">${Number(i.price_pln).toFixed(2).replace(".", ",")} ${esc(C.currency || "zł")}</span>` : "";
      return `<article class="dish${img ? "" : " dish--noimg"}">${img ? `<img class="dish__img" src="${esc(img)}" alt="" loading="lazy" width="96" height="96">` : ""}
        <div><div class="dish__top"><h3 class="dish__name">${esc(pick(i.name))}</h3>${price}</div>
        ${pick(i.description) ? `<p class="dish__desc">${esc(pick(i.description))}</p>` : ""}
        ${i.is_popular ? `<div class="dish__tags"><span>${esc(tr("menu.popular"))}</span></div>` : ""}</div></article>`;
    }).join("");
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-cat]"); if (!b) return;
    state.activeCat = b.dataset.cat; renderMenu(); $(`[data-cat="${b.dataset.cat}"]`)?.focus();
  });
  document.addEventListener("keydown", e => {
    const b = e.target.closest?.("[data-cat]"); if (!b || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    const all = [...document.querySelectorAll("[data-cat]")]; let i = all.indexOf(b);
    i = e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + all.length) % all.length;
    e.preventDefault(); all[i].click();
  });

  /* ---------- gallery + lightbox ---------- */
  let lb;
  function renderGallery() {
    const g = $("[data-gallery]"), empty = $("[data-gallery-empty]");
    const imgs = state.gallery.filter(x => safeUrl(x.url));
    empty.hidden = !!imgs.length;
    g.innerHTML = imgs.map((x, n) => `<button class="gallery__item" type="button" data-shot="${n}" aria-label="${esc(pick(x.alt) || tr("gal.open"))}"><img src="${esc(x.url)}" alt="${esc(pick(x.alt))}" loading="lazy"></button>`).join("");
  }
  function openShot(n) {
    const x = state.gallery.filter(y => safeUrl(y.url))[n]; if (!x) return;
    if (!lb) {
      lb = document.createElement("div"); lb.className = "lightbox"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true");
      lb.innerHTML = `<button class="lightbox__close" type="button" aria-label="×">×</button><figure><img alt=""><figcaption></figcaption></figure>`;
      document.body.appendChild(lb);
      lb.addEventListener("click", e => { if (e.target === lb || e.target.closest(".lightbox__close")) closeShot(); });
      document.addEventListener("keydown", e => { if (e.key === "Escape" && !lb.hidden) closeShot(); });
    }
    lb.querySelector("img").src = x.url; lb.querySelector("img").alt = pick(x.alt); lb.querySelector("figcaption").textContent = pick(x.alt);
    lb.querySelector(".lightbox__close").setAttribute("aria-label", tr("close"));
    lb.hidden = false; lb.dataset.return = n; lb.querySelector(".lightbox__close").focus();
  }
  function closeShot() { lb.hidden = true; $(`[data-shot="${lb.dataset.return}"]`)?.focus(); }
  document.addEventListener("click", e => { const b = e.target.closest("[data-shot]"); if (b) openShot(+b.dataset.shot); });

  /* ---------- promos / faq ---------- */
  const fmtDate = d => d ? new Date(d + "T00:00:00").toLocaleDateString(lang() === "uz" ? "uz-Latn" : lang(), { day: "numeric", month: "long" }) : "";
  function renderPromos() {
    const today = new Date().toISOString().slice(0, 10);
    const live = state.promos.filter(p => (!p.valid_from || p.valid_from <= today) && (!p.valid_to || p.valid_to >= today));
    $("[data-promos-empty]").hidden = !!live.length;
    $("[data-promos]").innerHTML = live.map(p => `<article class="promo"><div class="promo__body">
      ${p.valid_from || p.valid_to ? `<p class="promo__dates">${esc([fmtDate(p.valid_from), fmtDate(p.valid_to)].filter(Boolean).join(" – "))}</p>` : ""}
      <h3 class="promo__title">${esc(pick(p.title))}</h3><p>${esc(pick(p.body))}</p></div></article>`).join("");
  }
  function renderFaq() {
    $("[data-faq-empty]").hidden = !!state.faq.length;
    $("[data-faq]").innerHTML = state.faq.map(f => `<details><summary>${esc(pick(f.question))}</summary><p>${esc(pick(f.answer))}</p></details>`).join("");
  }

  /* ---------- settings (address/phone/hours from DB) ---------- */
  function renderSettings() {
    const s = state.settings;
    if (s.hours?.daily) document.querySelectorAll('[data-setting="hours"]').forEach(el => el.textContent = s.hours.daily.replace("-", " – "));
    if (s.address?.line1) document.querySelectorAll('[data-setting="address"]').forEach(el => el.textContent = `${s.address.line1}, ${s.address.city || ""}`.replace(/, $/, ""));
    if (typeof s.phone === "string") {
      const tel = "tel:" + s.phone.replace(/[^+\d]/g, "");
      document.querySelectorAll("[data-phone-link]").forEach(a => { a.href = tel; const span = a.querySelector("span") || a; span.textContent = s.phone; });
    }
  }

  function renderAll() { renderMenu(); renderGallery(); renderPromos(); renderFaq(); }

  async function load() {
    const q = (t, sel, ord = "sort") => api(`${t}?select=${sel}&is_published=eq.true&order=${ord}.asc`).catch(() => []);
    const [cats, items, gallery, faq, promos, settings] = await Promise.all([
      q("menu_categories", "id,name,sort"), q("menu_items", "id,category_id,name,description,price_pln,image_url,is_popular,sort"),
      q("gallery_images", "id,url,alt,sort"), q("faq", "id,question,answer,sort"),
      q("promotions", "id,title,body,valid_from,valid_to", "valid_from"),
      api("site_settings?select=key,value").catch(() => [])
    ]);
    Object.assign(state, { cats, items, gallery, faq, promos });
    (settings || []).forEach(r => state.settings[r.key] = r.value);
    renderAll(); renderSettings();
  }

  /* ---------- reservation sheet (closed until "Stol band qilish") ---------- */
  const dlg = $("[data-reserve-dlg]");
  let opener = null;
  function openReserve(from) {
    if (!dlg || dlg.open) return;
    opener = from || document.activeElement;
    document.body.classList.add("sheet-open");
    dlg.showModal();
    // desktop: jump into the first field; touch: don't pop the keyboard up immediately
    setTimeout(() => (matchMedia("(pointer:fine)").matches ? dlg.querySelector("input[name=name]") : dlg.querySelector("[data-close-reserve]"))?.focus({ preventScroll: true }), 60);
  }
  dlg?.addEventListener("close", () => { document.body.classList.remove("sheet-open"); opener?.focus?.(); });
  dlg?.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  $("[data-close-reserve]")?.addEventListener("click", () => dlg.close());
  document.addEventListener("click", e => {
    const t = e.target.closest('[data-open-reserve], a[href="#reservation"]');
    if (!t || !dlg) return;
    e.preventDefault(); openReserve(t);
  });
  if (location.hash === "#reservation") addEventListener("load", () => openReserve());
  window.ZZ_openReserve = openReserve;

  /* ---------- reservation ---------- */
  const form = $("[data-reserve-form]");
  if (form) {
    const status = $("[data-reserve-status]");
    const d = form.elements.date; const today = new Date(); const iso = x => x.toISOString().slice(0, 10);
    d.min = iso(today); const max = new Date(today); max.setDate(max.getDate() + 90); d.max = iso(max);
    const say = (kind, key) => { status.dataset.kind = kind; status.textContent = tr(key); };
    form.addEventListener("submit", async e => {
      e.preventDefault();
      let bad = null;
      [...form.elements].forEach(el => { if (el.name && el.willValidate) { const ok = el.checkValidity(); el.setAttribute("aria-invalid", String(!ok)); if (!ok && !bad) bad = el; } });
      if (bad) { say("err", bad.name === "consent" ? "rs.errConsent" : "rs.errFields"); bad.focus(); return; }
      const f = form.elements, btn = form.querySelector("button[type=submit]");
      btn.disabled = true; say("", "rs.sending");
      try {
        await api("rpc/create_reservation", { method: "POST", body: JSON.stringify({
          p_name: f.name.value.trim(), p_phone: f.phone.value.trim(), p_email: f.email.value.trim() || null,
          p_guests: +f.guests.value, p_date: f.date.value, p_time: f.time.value, p_note: f.note.value.trim() || null,
          p_lang: lang(), p_consent: f.consent.checked, p_hp: f.website.value || null }) });
        form.reset(); f.guests.value = 2; say("ok", "rs.ok");
      } catch (err) {
        say("err", /too_many|rate/i.test(err.message) ? "rs.errRate" : "rs.errSend");
      } finally { btn.disabled = false; }
    });
  }

  /* ---------- map: free Google embed (no API key), loaded when it scrolls near ---------- */
  const mapBox = $("[data-map]");
  if (mapBox) {
    const loadMap = () => {
      if (mapBox.querySelector("iframe")) return;
      const f = document.createElement("iframe");
      f.src = `https://www.google.com/maps?q=${encodeURIComponent(C.mapQuery || "")}&hl=${lang() === "uz" ? "uz" : lang()}&z=16&output=embed`;
      f.title = tr("ct.title"); f.referrerPolicy = "no-referrer-when-downgrade"; f.allowFullscreen = true;
      f.addEventListener("load", () => mapBox.classList.add("is-loaded"));
      mapBox.appendChild(f);
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { loadMap(); io.disconnect(); } }, { rootMargin: "400px" });
      io.observe(mapBox);
    }
    // fallback: also load shortly after the page is idle (some views never report intersection)
    addEventListener("load", () => setTimeout(loadMap, 2500));
  }

  document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());
  document.addEventListener("zz:lang", renderAll);
  load();

  /* ---------- PWA ---------- */
  if ("serviceWorker" in navigator && location.protocol === "https:") addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
})();
