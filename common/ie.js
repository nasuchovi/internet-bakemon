/* =========================================================
   家を継ぐ ― 時代をまたぐ受け渡しの共通部品（docs/ie.md）
   平安・鎌倉・室町・江戸の各版から読み込む。DOM に依存しない（node でも動く）。
   - 時代の境目と、その年の時代
   - 受け渡し中の跡取り（heian550_ie）と、家の綴り（heian550_kakeizu）の保存
========================================================= */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Ie = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  // ready: その版が公開されていて、跡取りを受け取れるか（まだなら今の版のまま続ける）
  const ERAS = [
    { id: "heian", name: "平安", from: 794, path: "heian", ready: true },
    { id: "kamakura", name: "鎌倉", from: 1185, path: "kamakura", ready: true },
    { id: "muromachi", name: "室町", from: 1336, path: "muromachi", ready: true },
    { id: "edo", name: "江戸", from: 1603, path: "edo", ready: true }
  ];
  const KEY_HANDOFF = "heian550_ie", KEY_LINEAGE = "heian550_kakeizu", MAX_LINEAGE = 2000; // 一件は小さいので多めに残す（継がなかった代の記録も入る）

  function eraById(id) { return ERAS.find(e => e.id === id) || null; }
  // その年を含む時代（公開済みかどうかは問わない）
  function eraOf(year) { let r = ERAS[0]; for (const e of ERAS) if (year >= e.from) r = e; return r; }
  // 跡取りが生きる版：その年の時代が公開済みならその版、まだなら今の版（cur）
  function destOf(year, cur) {
    const c = eraById(cur);
    let e = c;
    for (const x of ERAS) if (x.ready && year >= x.from) e = x; // その年までに始まった、公開済みの最後の版
    if (c && e && ERAS.indexOf(e) < ERAS.indexOf(c)) return c;   // 時代は前にだけ進む
    return e || c;
  }

  // localStorage は使えないこともある（プライベートモードなど）。使えなければ何もしない
  function store() { try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (e) { return null; } }
  function read(key, def) { const s = store(); if (!s) return def; try { const v = JSON.parse(s.getItem(key) || "null"); return v == null ? def : v; } catch (e) { return def; } }
  function write(key, v) { const s = store(); if (!s) return false; try { s.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function remove(key) { const s = store(); if (!s) return; try { s.removeItem(key); } catch (e) {} }

  // 受け渡し中の跡取り（一つだけ）
  function saveHandoff(h) { if (!h || h.v !== 1) return false; return write(KEY_HANDOFF, h); }
  function loadHandoff() { const h = read(KEY_HANDOFF, null); return h && h.v === 1 ? h : null; }
  function clearHandoff() { remove(KEY_HANDOFF); }

  // 家の綴り：代々の記録。rec = { house, gen, era, name, sex, by, dy, ky, label, cause, ep }
  function loadLineage() { const a = read(KEY_LINEAGE, []); return Array.isArray(a) ? a : []; }
  function addLineage(rec) { const a = loadLineage(); a.push(rec); write(KEY_LINEAGE, a.slice(-MAX_LINEAGE)); }
  function houseLineage(id) { return loadLineage().filter(r => r.house === id).sort((x, y) => x.gen - y.gen || x.by - y.by); }
  function houses() {
    const m = {};
    for (const r of loadLineage()) { const h = m[r.house] || (m[r.house] = { id: r.house, gens: 0, first: r, last: r }); h.gens = Math.max(h.gens, r.gen); if (r.gen < h.first.gen) h.first = r; if (r.gen >= h.last.gen) h.last = r; }
    return Object.values(m).sort((a, b) => b.last.dy - a.last.dy);
  }
  function clearLineage() { remove(KEY_LINEAGE); }
  // 跡取りを選んだら、その代の記録に「誰が継いだか」を残す（ci：子の番号、gi：孫の番号）
  function setHeir(houseId, gen, who) {
    const a = loadLineage();
    for (let i = a.length - 1; i >= 0; i--) if (a[i].house === houseId && a[i].gen === gen && a[i].played !== false) { a[i].heir = who; write(KEY_LINEAGE, a.slice(-MAX_LINEAGE)); return true; }
    return false;
  }
  function newHouseId() { return "h_" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }

  return { ERAS, eraById, eraOf, destOf, saveHandoff, loadHandoff, clearHandoff, loadLineage, addLineage, houseLineage, houses, clearLineage, setHeir, newHouseId, KEY_HANDOFF, KEY_LINEAGE };
});
