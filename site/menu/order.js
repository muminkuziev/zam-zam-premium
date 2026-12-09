/* Zam-Zam — QR table ordering (guest side).
   A table QR opens /menu/?t=<secret table token>. The token is checked by the
   server (table_by_token); orders go only through the place_order RPC, which
   re-prices every line from the server catalog. Without a valid token the menu
   stays view-only, exactly as before. */
(() => {
  const C = window.ZZ_CONFIG, D = window.ZZ_DEMO;
  if (!C || !D) return;
  const $ = (s, r = document) => r.querySelector(s);
  const byId = Object.fromEntries(D.dishes.map(d => [d.id, d]));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => `${Math.round(n * 100) / 100} zł`;
  const SS = window.sessionStorage;
  const rpc = (fn, body) => fetch(`${C.supabaseUrl}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: C.supabaseKey, Authorization: `Bearer ${C.supabaseKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  }).then(async r => { const j = await r.json().catch(() => null); if (!r.ok) throw new Error((j && j.message) || r.status); return j; });

  const params = new URLSearchParams(location.search);
  const urlToken = params.get("t");
  if (urlToken) { SS.setItem("zz_table_token", urlToken); SS.removeItem("zz_cart"); }
  const token = urlToken || SS.getItem("zz_table_token");
  if (!token) return;

  let table = null, cart = load("zz_cart", {}), mine = load("zz_orders", []), currentDish = null, pollT = 0;
  function load(k, d) { try { return JSON.parse(SS.getItem(k)) ?? d; } catch { return d; } }
  const save = () => { SS.setItem("zz_cart", JSON.stringify(cart)); SS.setItem("zz_orders", JSON.stringify(mine)); };
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const sum = () => Object.entries(cart).reduce((a, [k, q]) => a + (byId[k] ? byId[k].price * q : 0), 0);

  /* ---------- UI shell ---------- */
  const ui = document.createElement("div");
  ui.innerHTML = `
  <div class="ord-bar" data-ord-bar hidden>
    <button class="ord-bar__btn" type="button" data-open-cart>
      <span class="ord-bar__count" data-cnt>0</span><span class="ord-bar__label">Savatni ko‘rish</span><span class="ord-bar__sum" data-sum>0 zł</span>
    </button>
  </div>
  <div class="ord-toast" data-toast role="status" aria-live="polite"></div>
  <div class="cart" data-cart hidden>
    <div class="cart__backdrop" data-close-cart></div>
    <section class="cart__panel" role="dialog" aria-modal="true" aria-labelledby="cart-h">
      <header class="cart__head">
        <div><p class="kicker" data-cart-table></p><h2 id="cart-h" class="cart__title" data-cart-title>Buyurtmangiz</h2></div>
        <button class="icon-btn" type="button" aria-label="Yopish" data-close-cart><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
      </header>
      <div class="cart__body" data-cart-body></div>
      <footer class="cart__foot" data-cart-foot></footer>
    </section>
  </div>`;
  document.body.append(...ui.children);
  const bar = $("[data-ord-bar]"), cartEl = $("[data-cart]"), toastEl = $("[data-toast]");

  // "Stol N" pill in the menu header.
  const pill = document.createElement("span");
  pill.className = "ord-pill"; pill.hidden = true;
  $(".menu__brand").after(pill);

  // Add-to-order block inside the dish sheet (replaces "Stol band qilish" in table mode).
  const add = document.createElement("div");
  add.className = "ord-add"; add.hidden = true;
  add.innerHTML = `<div class="qty" data-qty><button type="button" aria-label="Kamaytirish" data-q="-1">−</button><b data-qv>1</b><button type="button" aria-label="Ko‘paytirish" data-q="1">+</button></div>
    <button class="btn btn--primary ord-add__btn" type="button" data-add-sheet>Qo‘shish</button>`;
  $("[data-s-book]").after(add);
  let sheetQty = 1;

  function toast(msg, bad) {
    toastEl.textContent = msg; toastEl.className = "ord-toast is-on" + (bad ? " is-bad" : "");
    clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove("is-on"), 2400);
  }
  function refreshBar() {
    const n = count();
    $("[data-cnt]").textContent = n; $("[data-sum]").textContent = money(sum());
    $(".ord-bar__label").textContent = n ? "Savatni ko‘rish" : (mine.length ? "Buyurtmalarim" : "Savat bo‘sh");
    bar.hidden = !table || (!n && !mine.length);
    document.body.classList.toggle("has-ord-bar", !bar.hidden);
  }
  function addItem(id, q = 1) {
    if (!byId[id]) return;
    cart[id] = Math.min(30, (cart[id] || 0) + q); save(); refreshBar();
    bar.classList.remove("bump"); void bar.offsetWidth; bar.classList.add("bump");
    toast(`${byId[id].name} savatga qo‘shildi`);
  }

  /* ---------- table mode on ---------- */
  rpc("table_by_token", { p_token: token }).then(no => {
    if (!no) { SS.removeItem("zz_table_token"); toast("QR kod yaroqsiz. Iltimos, ofitsiantga murojaat qiling.", true); return; }
    table = no;
    document.body.classList.add("is-table");
    pill.textContent = `Stol ${no}`; pill.hidden = false;
    $("[data-cart-table]").textContent = `Stol ${no}`;
    document.title = `Stol ${no} · Menyu · Zam-Zam`;
    document.querySelectorAll(".card__plus").forEach(p => { p.setAttribute("role", "button"); p.setAttribute("aria-label", "Savatga qo‘shish"); p.removeAttribute("aria-hidden"); });
    refreshBar();
    if (mine.some(o => !["served", "cancelled"].includes(o.status))) poll();
  }).catch(() => toast("Internet aloqasini tekshiring.", true));

  /* ---------- clicks (capture: runs before the menu's own handlers) ---------- */
  document.addEventListener("click", e => {
    if (!table) return;
    const plus = e.target.closest(".card__plus");
    if (plus) { e.stopPropagation(); e.preventDefault(); addItem(plus.closest("[data-dish]").dataset.dish); return; }
    const dish = e.target.closest("[data-dish]");
    if (dish) { currentDish = dish.dataset.dish; sheetQty = 1; $("[data-qv]").textContent = 1; add.hidden = false; }
  }, true);
  add.addEventListener("click", e => {
    const q = e.target.closest("[data-q]");
    if (q) { sheetQty = Math.max(1, Math.min(30, sheetQty + Number(q.dataset.q))); $("[data-qv]").textContent = sheetQty; return; }
    if (e.target.closest("[data-add-sheet]") && currentDish) { addItem(currentDish, sheetQty); $("[data-close-sheet].sheet__close").click(); }
  });
  $("[data-open-cart]").addEventListener("click", openCart);
  cartEl.addEventListener("click", e => {
    if (e.target.closest("[data-close-cart]")) return closeCart();
    const q = e.target.closest("[data-line]");
    if (q) { const id = q.dataset.line; cart[id] = (cart[id] || 0) + Number(q.dataset.d); if (cart[id] <= 0) delete cart[id]; if (cart[id] > 30) cart[id] = 30; save(); refreshBar(); renderCart(); return; }
    if (e.target.closest("[data-send]")) send();
    if (e.target.closest("[data-more]")) closeCart();
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && !cartEl.hidden) { e.stopImmediatePropagation(); closeCart(); } }, true);

  /* ---------- cart panel ---------- */
  const ST = { new: "Qabul qilindi", preparing: "Tayyorlanmoqda", served: "Dasturxonga berildi", cancelled: "Bekor qilindi" };
  function renderCart(note) {
    const lines = Object.entries(cart).filter(([k]) => byId[k]);
    const body = $("[data-cart-body]"), foot = $("[data-cart-foot]");
    $("[data-cart-title]").textContent = lines.length ? "Buyurtmangiz" : (mine.length ? "Buyurtmalarim" : "Savat bo‘sh");
    const mineHtml = mine.length ? `<div class="mine"><p class="mine__h">Yuborilgan buyurtmalar</p>${mine.slice().reverse().map(o => `
      <div class="mine__row"><span>${esc(o.time)} · ${o.n} ta taom · <b>${money(o.total)}</b></span><span class="st st--${o.status}">${ST[o.status] || o.status}</span></div>`).join("")}</div>` : "";
    if (!lines.length) {
      body.innerHTML = `<p class="cart__empty">Menyudan taom tanlang — “+” tugmasini bosing.</p>${mineHtml}`;
      foot.innerHTML = `<button class="btn btn--primary cart__send" type="button" data-more>Menyuga qaytish</button>`;
      return;
    }
    body.innerHTML = `<ul class="lines">${lines.map(([k, q]) => { const d = byId[k]; return `
      <li class="line"><img src="${D.U(D.photos[d.ph].id, 160)}" alt="" width="56" height="56" loading="lazy">
        <div class="line__txt"><b>${esc(d.name)}</b><small>${money(d.price)}${d.unit ? ` / ${esc(d.unit)}` : ""}</small></div>
        <div class="qty qty--sm"><button type="button" aria-label="Kamaytirish" data-line="${k}" data-d="-1">−</button><b>${q}</b><button type="button" aria-label="Ko‘paytirish" data-line="${k}" data-d="1">+</button></div>
      </li>`; }).join("")}</ul>
      <label class="cart__note"><span>Izoh (ixtiyoriy)</span><textarea rows="2" maxlength="300" placeholder="Masalan: achchiq bo‘lmasin" data-note>${esc(note ?? SS.getItem("zz_note") ?? "")}</textarea></label>
      ${mineHtml}`;
    $("[data-note]").addEventListener("input", e => SS.setItem("zz_note", e.target.value));
    foot.innerHTML = `<div class="cart__total"><span>Jami</span><b>${money(sum())}</b></div>
      <button class="btn btn--primary cart__send" type="button" data-send>Buyurtmani yuborish · Stol ${table}</button>
      <p class="cart__fine">To‘lov restoranda, ofitsiant orqali. Narxlar — namuna.</p>`;
  }
  let cartFocus;
  function openCart() {
    cartFocus = document.activeElement; renderCart();
    cartEl.hidden = false; document.body.classList.add("sheet-open");
    void cartEl.offsetWidth; cartEl.classList.add("is-open");
    setTimeout(() => $(".cart__head .icon-btn").focus({ preventScroll: true }), 250);
    if (mine.length) poll();
  }
  function closeCart() {
    cartEl.classList.remove("is-open"); document.body.classList.remove("sheet-open");
    setTimeout(() => { cartEl.hidden = true; cartFocus && cartFocus.focus({ preventScroll: true }); }, 380);
  }

  let sending = false;
  async function send() {
    if (sending) return;
    const items = Object.entries(cart).filter(([k]) => byId[k]).map(([key, qty]) => ({ key, qty }));
    if (!items.length) return;
    const btn = $("[data-send]"); sending = true; btn.disabled = true; btn.textContent = "Yuborilmoqda…";
    const note = ($("[data-note]") || {}).value || "";
    try {
      const r = await rpc("place_order", { p_token: token, p_items: items, p_note: note.trim() || null });
      const t = new Date();
      mine.push({ id: r.id, total: Number(r.total), n: items.reduce((a, b) => a + b.qty, 0), status: "new", time: t.toTimeString().slice(0, 5) });
      cart = {}; SS.removeItem("zz_note"); save(); refreshBar();
      $("[data-cart-title]").textContent = "Rahmat!";
      $("[data-cart-body]").innerHTML = `<div class="done"><div class="done__ok" aria-hidden="true">✓</div>
        <p class="done__h">Buyurtmangiz oshxonaga yuborildi</p>
        <p class="done__p">Stol ${table} · ${money(r.total)}<br>Ofitsiant tez orada taomlaringizni olib keladi.</p></div>`;
      $("[data-cart-foot]").innerHTML = `<button class="btn btn--primary cart__send" type="button" data-more>Yana buyurtma qilish</button>`;
      poll();
    } catch (err) {
      const m = String(err.message || "");
      const msg = m.includes("too_many") ? "Juda ko‘p buyurtma. Bir necha daqiqadan so‘ng urinib ko‘ring yoki ofitsiantni chaqiring."
        : m.includes("invalid_table") ? "Bu stol QR kodi faol emas. Ofitsiantga murojaat qiling."
        : m.includes("invalid_items") ? "Ba’zi taomlar hozir mavjud emas. Savatni tekshiring."
        : "Yuborib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.";
      toast(msg, true); btn.disabled = false; btn.textContent = `Buyurtmani yuborish · Stol ${table}`;
    } finally { sending = false; }
  }

  /* ---------- status of my orders (light polling while page is open) ---------- */
  async function poll() {
    clearTimeout(pollT);
    const open = mine.filter(o => !["served", "cancelled"].includes(o.status));
    if (!open.length) return;
    if (document.visibilityState === "visible") {
      await Promise.all(open.map(o => rpc("order_status", { p_id: o.id, p_token: token }).then(s => { if (s && s !== o.status) { o.status = s; if (s === "preparing") toast("Buyurtmangiz tayyorlanmoqda"); } }).catch(() => {})));
      save(); if (!cartEl.hidden && !$(".done")) renderCart();
    }
    pollT = setTimeout(poll, 20000);
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") poll(); });
})();
