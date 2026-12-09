/* Zam-Zam admin panel — own Supabase project only. Every write is checked
   server-side by RLS (public.is_admin()); this UI is only a convenience. */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const C = window.ZZ_CONFIG;
const sb = createClient(C.supabaseUrl, C.supabaseKey);
const $ = (s, r = document) => r.querySelector(s);
const LANGS = ["uz", "pl", "ru", "en"];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ml = v => (v && (v.uz || v.pl || v.en || v.ru)) || "";

/* ---------- schema of editable tables ---------- */
const T = {
  menu_categories: { title: "Kategoriyalar", order: "sort", fields: [
    { k: "name", label: "Nomi", ml: true, req: true }, { k: "slug", label: "Slug (lotin, qisqa)", req: true },
    { k: "sort", label: "Tartib", type: "number" }, { k: "is_published", label: "Saytda ko‘rinsin", type: "bool" }],
    cols: r => [ml(r.name), r.slug, r.sort] , head: ["Nomi", "Slug", "Tartib"] },
  menu_items: { title: "Taomlar", order: "sort", fields: [
    { k: "category_id", label: "Kategoriya", type: "cat", req: true }, { k: "name", label: "Nomi", ml: true, req: true },
    { k: "description", label: "Tavsif", ml: true, area: true }, { k: "price_pln", label: "Narx (zł)", type: "number", step: "0.01" },
    { k: "image_url", label: "Rasm", type: "image" }, { k: "is_popular", label: "Mashhur", type: "bool" },
    { k: "sort", label: "Tartib", type: "number" }, { k: "is_published", label: "Saytda ko‘rinsin", type: "bool" }],
    cols: r => [r.image_url ? `<img src="${esc(r.image_url)}" alt="">` : "", esc(ml(r.name)), r.price_pln ?? "—", esc(ml(cats.find(c => c.id === r.category_id)?.name))], raw: true, head: ["", "Nomi", "Narx", "Kategoriya"] },
  gallery_images: { title: "Galereya", order: "sort", fields: [
    { k: "url", label: "Rasm", type: "image", req: true }, { k: "alt", label: "Rasm tavsifi (alt)", ml: true },
    { k: "sort", label: "Tartib", type: "number" }, { k: "is_published", label: "Saytda ko‘rinsin", type: "bool" }],
    cols: r => [`<img src="${esc(r.url)}" alt="">`, esc(ml(r.alt)), r.sort], raw: true, head: ["", "Tavsif", "Tartib"] },
  promotions: { title: "Aksiyalar", order: "valid_from", fields: [
    { k: "title", label: "Sarlavha", ml: true, req: true }, { k: "body", label: "Matn", ml: true, area: true },
    { k: "valid_from", label: "Boshlanish", type: "date" }, { k: "valid_to", label: "Tugash", type: "date" },
    { k: "is_published", label: "Saytda ko‘rinsin", type: "bool" }],
    cols: r => [ml(r.title), r.valid_from || "—", r.valid_to || "—"], head: ["Sarlavha", "Dan", "Gacha"] },
  faq: { title: "FAQ", order: "sort", fields: [
    { k: "question", label: "Savol", ml: true, req: true }, { k: "answer", label: "Javob", ml: true, area: true, req: true },
    { k: "sort", label: "Tartib", type: "number" }, { k: "is_published", label: "Saytda ko‘rinsin", type: "bool" }],
    cols: r => [ml(r.question), r.sort], head: ["Savol", "Tartib"] }
};
let cats = [];

/* ---------- auth ---------- */
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  ["[data-login]", "[data-denied]", "[data-app]"].forEach(s => $(s).hidden = true);
  $("[data-user]").hidden = !session;
  if (!session) { $("[data-login]").hidden = false; return; }
  $("[data-user-email]").textContent = session.user.email;
  const { data: isAdmin } = await sb.rpc("is_admin");
  if (!isAdmin) { $("[data-denied]").hidden = false; return; }
  $("[data-app]").hidden = false;
  show("reservations");
}
$("[data-login-form]").addEventListener("submit", async e => {
  e.preventDefault(); const f = e.target, m = $("[data-login-msg]");
  m.className = "msg"; m.textContent = "…";
  const { error } = await sb.auth.signInWithPassword({ email: f.email.value, password: f.password.value });
  if (error) { m.className = "msg err"; m.textContent = "Kirib bo‘lmadi: " + error.message; return; }
  m.textContent = ""; boot();
});
$("[data-signup]").addEventListener("click", async () => {
  const f = $("[data-login-form]"), m = $("[data-login-msg]");
  if (!f.reportValidity()) return;
  const { error } = await sb.auth.signUp({ email: f.email.value, password: f.password.value, options: { emailRedirectTo: location.href } });
  m.className = error ? "msg err" : "msg ok";
  m.textContent = error ? error.message : "Hisob yaratildi. Emailni tasdiqlang, keyin egasi admin huquqini beradi.";
});
$("[data-logout]").addEventListener("click", async () => { await sb.auth.signOut(); boot(); });

/* ---------- tabs ---------- */
$("[data-tabs]").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) show(b.dataset.tab); });
let current = "reservations";
async function show(tab) {
  current = tab;
  document.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
  const { data } = await sb.from("menu_categories").select("id,name").order("sort"); cats = data || [];
  if (tab === "reservations") return renderReservations();
  if (tab === "site_settings") return renderSettings();
  return renderTable(tab);
}
const panel = () => $("[data-panel]");

/* ---------- reservations ---------- */
const ST = { pending: "Kutilmoqda", confirmed: "Tasdiqlangan", declined: "Rad etilgan", cancelled: "Bekor qilingan" };
async function renderReservations() {
  const filter = panel().dataset.filter || "upcoming";
  let q = sb.from("reservations").select("*").order("date").order("time");
  if (filter === "upcoming") q = q.gte("date", new Date().toISOString().slice(0, 10));
  if (filter === "pending") q = q.eq("status", "pending");
  const { data, error } = await q;
  const pend = (data || []).filter(r => r.status === "pending").length;
  $("[data-pending-count]").textContent = pend || "";
  panel().innerHTML = `<div class="head"><h2>Bronlar</h2><div class="row">
    ${[["upcoming", "Kelgusi"], ["pending", "Kutilayotgan"], ["all", "Hammasi"]].map(([k, l]) => `<button class="btn btn--sm ${k === filter ? "" : "btn--ghost"}" data-filter="${k}">${l}</button>`).join("")}
    <button class="btn btn--sm btn--ghost" data-refresh>Yangilash</button></div></div>
    ${error ? `<p class="msg err">${esc(error.message)}</p>` : !data.length ? `<p class="empty">Bronlar yo‘q.</p>` :
    `<div style="overflow-x:auto"><table><thead><tr><th>Sana</th><th>Mehmon</th><th>Kishi</th><th class="hide-sm">Izoh</th><th>Holat</th><th></th></tr></thead><tbody>
    ${data.map(r => `<tr><td><b>${esc(r.date)}</b><br>${esc(String(r.time).slice(0, 5))}</td>
      <td>${esc(r.name)}<br><a href="tel:${esc(r.phone.replace(/[^+\d]/g, ""))}">${esc(r.phone)}</a>${r.email ? `<br><small>${esc(r.email)}</small>` : ""}<br><small>${esc(r.lang || "")}</small></td>
      <td>${r.guests}</td><td class="hide-sm">${esc(r.note || "")}</td>
      <td><span class="pill pill--${r.status}">${ST[r.status]}</span></td>
      <td><div class="row">${r.status !== "confirmed" ? `<button class="btn btn--sm" data-st="confirmed" data-id="${r.id}">Tasdiqlash</button>` : ""}
        ${r.status === "pending" ? `<button class="btn btn--sm btn--danger" data-st="declined" data-id="${r.id}">Rad etish</button>` : ""}
        ${r.status === "confirmed" ? `<button class="btn btn--sm btn--ghost" data-st="cancelled" data-id="${r.id}">Bekor</button>` : ""}</div></td></tr>`).join("")}
    </tbody></table></div>`}`;
}

/* ---------- generic table ---------- */
async function renderTable(t) {
  const s = T[t];
  const { data, error } = await sb.from(t).select("*").order(s.order, { ascending: true, nullsFirst: false });
  if (t === "menu_items" && !cats.length) {
    panel().innerHTML = `<div class="head"><h2>${s.title}</h2></div><p class="empty">Avval “Kategoriyalar” bo‘limida kamida bitta kategoriya yarating.</p>`; return;
  }
  panel().innerHTML = `<div class="head"><h2>${s.title}</h2><button class="btn" data-new>+ Qo‘shish</button></div>
    ${error ? `<p class="msg err">${esc(error.message)}</p>` : !data.length ? `<p class="empty">Hali hech narsa qo‘shilmagan.</p>` :
    `<div style="overflow-x:auto"><table><thead><tr>${s.head.map(h => `<th>${h}</th>`).join("")}<th>Holat</th><th></th></tr></thead><tbody>
    ${data.map(r => `<tr>${s.cols(r).map(c => `<td>${s.raw ? (c ?? "") : esc(c)}</td>`).join("")}
      <td>${r.is_published ? `<span class="pill pill--confirmed">Saytda</span>` : `<span class="pill pill--off">Yashirin</span>`}</td>
      <td><div class="row"><button class="btn btn--sm btn--ghost" data-edit="${r.id}">Tahrirlash</button><button class="btn btn--sm btn--danger" data-del="${r.id}">O‘chirish</button></div></td></tr>`).join("")}
    </tbody></table></div>`}`;
  panel()._rows = data || [];
}

function fieldHtml(f, v) {
  if (f.ml) return `<fieldset class="f" style="border:0;padding:0;margin:0 0 6px"><legend>${f.label}${f.req ? " *" : ""}</legend><div class="grid4">
    ${LANGS.map(l => `<label class="f"><span class="lang-tag">${l.toUpperCase()}</span>${f.area ? `<textarea rows="3" name="${f.k}.${l}" ${f.req && l === "uz" ? "required" : ""}>${esc(v?.[l] || "")}</textarea>` : `<input name="${f.k}.${l}" value="${esc(v?.[l] || "")}" ${f.req && l === "uz" ? "required" : ""}>`}</label>`).join("")}</div></fieldset>`;
  if (f.type === "bool") return `<label class="f f--check"><input type="checkbox" name="${f.k}" ${v ? "checked" : ""}><span>${f.label}</span></label>`;
  if (f.type === "cat") return `<label class="f"><span>${f.label} *</span><select name="${f.k}" required>${cats.map(c => `<option value="${c.id}" ${c.id === v ? "selected" : ""}>${esc(ml(c.name))}</option>`).join("")}</select></label>`;
  if (f.type === "image") return `<label class="f"><span>${f.label}${f.req ? " *" : ""} — fayl yuklang (JPG/PNG/WebP, 5 MB gacha) yoki https havola</span>
    <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" data-upload="${f.k}"><input name="${f.k}" value="${esc(v || "")}" placeholder="https://…" ${f.req ? "required" : ""}></label>`;
  return `<label class="f"><span>${f.label}${f.req ? " *" : ""}</span><input name="${f.k}" type="${f.type || "text"}" ${f.step ? `step="${f.step}"` : ""} value="${esc(v ?? "")}" ${f.req ? "required" : ""}></label>`;
}

function openForm(t, row) {
  const s = T[t], dlg = $("[data-dlg]"), form = $("[data-dlg-form]");
  form.innerHTML = `<h2>${row ? "Tahrirlash" : "Yangi"} — ${s.title}</h2>${s.fields.map(f => fieldHtml(f, row ? row[f.k] : (f.type === "bool" && f.k === "is_published" ? true : undefined))).join("")}
    <p class="msg" data-form-msg></p><div class="row"><button class="btn" value="save" data-save>Saqlash</button><button class="btn btn--ghost" value="cancel" formnovalidate>Bekor qilish</button></div>`;
  form.querySelectorAll("[data-upload]").forEach(inp => inp.addEventListener("change", async () => {
    const file = inp.files[0]; if (!file) return; const m = form.querySelector("[data-form-msg]");
    if (file.size > 5 * 1024 * 1024) { m.className = "msg err"; m.textContent = "Fayl 5 MB dan katta."; return; }
    m.className = "msg"; m.textContent = "Yuklanmoqda…";
    const path = `${t}/${Date.now()}-${file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-")}`;
    const { error } = await sb.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
    if (error) { m.className = "msg err"; m.textContent = error.message; return; }
    form.elements[inp.dataset.upload].value = sb.storage.from("media").getPublicUrl(path).data.publicUrl;
    m.className = "msg ok"; m.textContent = "Rasm yuklandi.";
  }));
  form.onsubmit = async e => {
    if (e.submitter?.value !== "save") return;
    e.preventDefault(); if (!form.reportValidity()) return;
    const rec = {};
    for (const f of s.fields) {
      if (f.ml) { const o = {}; LANGS.forEach(l => { const v = form.elements[`${f.k}.${l}`].value.trim(); if (v) o[l] = v; }); rec[f.k] = Object.keys(o).length ? o : null; }
      else if (f.type === "bool") rec[f.k] = form.elements[f.k].checked;
      else { const v = form.elements[f.k].value.trim(); rec[f.k] = v === "" ? null : f.type === "number" ? Number(v) : v; }
    }
    if (rec.image_url && !/^https:\/\//.test(rec.image_url) || rec.url && !/^https:\/\//.test(rec.url)) { const m = form.querySelector("[data-form-msg]"); m.className = "msg err"; m.textContent = "Rasm havolasi https:// bilan boshlanishi kerak."; return; }
    const q = row ? sb.from(t).update(rec).eq("id", row.id) : sb.from(t).insert(rec);
    const { error } = await q;
    if (error) { const m = form.querySelector("[data-form-msg]"); m.className = "msg err"; m.textContent = error.message; return; }
    dlg.close(); renderTable(t);
  };
  dlg.showModal();
}

/* ---------- settings ---------- */
async function renderSettings() {
  const { data } = await sb.from("site_settings").select("*");
  const g = k => (data || []).find(r => r.key === k) || {};
  const ph = g("phone"), ad = g("address"), hr = g("hours");
  panel().innerHTML = `<div class="head"><h2>Restoran ma’lumotlari</h2></div>
    <form data-settings style="max-width:560px">
      <label class="f"><span>Telefon</span><input name="phone" value="${esc(ph.value || "")}" required></label>
      <label class="f"><span>Manzil</span><input name="line1" value="${esc(ad.value?.line1 || "")}" required></label>
      <label class="f"><span>Shahar</span><input name="city" value="${esc(ad.value?.city || "")}" required></label>
      <label class="f"><span>Ish vaqti (masalan 09:00-23:00)</span><input name="daily" value="${esc(hr.value?.daily || "")}" pattern="\\d{2}:\\d{2}-\\d{2}:\\d{2}" required></label>
      <label class="f f--check"><input type="checkbox" name="confirmed" ${ph.confirmed && ad.confirmed && hr.confirmed ? "checked" : ""}><span>Restoran egasi tomonidan tasdiqlangan</span></label>
      <p class="msg" data-settings-msg></p><button class="btn">Saqlash</button></form>`;
  $("[data-settings]").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target, c = f.confirmed.checked, now = new Date().toISOString();
    const { error } = await sb.from("site_settings").upsert([
      { key: "phone", value: f.phone.value.trim(), confirmed: c, updated_at: now },
      { key: "address", value: { line1: f.line1.value.trim(), city: f.city.value.trim() }, confirmed: c, updated_at: now },
      { key: "hours", value: { daily: f.daily.value.trim() }, confirmed: c, updated_at: now }]);
    const m = $("[data-settings-msg]"); m.className = error ? "msg err" : "msg ok"; m.textContent = error ? error.message : "Saqlandi.";
  });
}

/* ---------- panel actions ---------- */
document.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b || !panel().contains(b)) return;
  if (b.dataset.filter) { panel().dataset.filter = b.dataset.filter; return renderReservations(); }
  if (b.hasAttribute("data-refresh")) return renderReservations();
  if (b.dataset.st) {
    b.disabled = true;
    const { error } = await sb.from("reservations").update({ status: b.dataset.st }).eq("id", b.dataset.id);
    if (error) alert(error.message); return renderReservations();
  }
  if (b.hasAttribute("data-new")) return openForm(current);
  if (b.dataset.edit) return openForm(current, panel()._rows.find(r => r.id === b.dataset.edit));
  if (b.dataset.del) {
    if (!confirm("Rostdan o‘chirilsinmi? Buni qaytarib bo‘lmaydi.")) return;
    const { error } = await sb.from(current).delete().eq("id", b.dataset.del);
    if (error) alert(error.message); return renderTable(current);
  }
});

sb.auth.onAuthStateChange(() => {});
boot();
