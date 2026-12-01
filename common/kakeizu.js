/* =========================================================
   家系図 ― 家の綴り（Ie.houseLineage）から、代々と子・孫を描く（docs/ie.md 9）
   各版の綴りの「家」の欄から Kakeizu.render(要素, 記録の配列) で呼ぶ。
   色は各版の CSS 変数（--ink・--ink-soft・--rule・--paper2・--kin・--shu）に従う。
   記録：{ gen, name, sex, by, dy, ky, era, label, cause, ep, played, heir:{ci,gi}, kids:[{name,sex,by,dy,alive,dieAge,married,spouse,kids:[…]}] }
========================================================= */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Kakeizu = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const ERA_NM = { heian: "平安", kamakura: "鎌倉", muromachi: "室町", edo: "江戸" };
  const KAN = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
  const genName = (g) => "第" + (g <= 10 ? KAN[g] : (g < 20 ? "十" + KAN[g - 10] : String(g))) + "代";
  const CSS = `
.kz{display:flex;flex-direction:column;gap:0;margin:8px 0 4px;}
.kz-gen{position:relative;padding:8px 10px 10px;border:1px solid var(--rule);background:var(--paper2);}
.kz-gen.unplayed{border-style:dashed;background:transparent;}
.kz-gen .kz-g{font-size:11px;letter-spacing:.15em;color:var(--ink-soft);}
.kz-gen .kz-era{float:right;font-size:11px;color:var(--ink-soft);}
.kz-gen .kz-n{font-size:15px;font-weight:800;color:var(--ink);margin-top:2px;}
.kz-gen .kz-n small{font-size:11px;font-weight:600;color:var(--ink-soft);margin-left:6px;}
.kz-gen .kz-d{font-size:12px;color:var(--ink-soft);line-height:1.6;}
.kz-kids{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;}
.kz-kid{font-size:11.5px;line-height:1.4;padding:3px 6px;border:1px solid var(--rule);background:var(--paper, #fff);color:var(--ink);}
.kz-kid.dead{color:var(--ink-soft);opacity:.75;}
.kz-kid.heir{border-color:var(--kin);box-shadow:0 0 0 1px var(--kin) inset;font-weight:800;}
.kz-kid .kz-gk{display:block;font-size:10.5px;color:var(--ink-soft);font-weight:400;}
.kz-kid .kz-gk b{color:var(--ink);}
.kz-line{width:2px;height:14px;background:var(--kin);margin-left:22px;}
.kz-cap{font-size:10.5px;color:var(--ink-soft);letter-spacing:.1em;margin-top:6px;}
`;
  function ensureStyle(doc) {
    if (doc.getElementById("kz-style")) return;
    const st = doc.createElement("style"); st.id = "kz-style"; st.textContent = CSS; doc.head.appendChild(st);
  }
  const mark = (sex) => sex === "f" ? "♀" : "♂";
  function lifeText(k) {
    if (k.alive === false || k.dy) return (k.by != null ? k.by : "?") + "–" + (k.dy != null ? k.dy : (k.by != null && k.dieAge != null ? k.by + k.dieAge : "?"));
    return k.by != null ? k.by + "年生まれ" : "";
  }
  function el(doc, tag, cls, text) { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // recs：Ie.houseLineage(id)（代の順）。描いた要素を返す
  function render(container, recs) {
    const doc = container.ownerDocument || document;
    ensureStyle(doc);
    container.innerHTML = "";
    const box = el(doc, "div", "kz");
    (recs || []).forEach((r, idx) => {
      if (idx > 0) box.appendChild(el(doc, "div", "kz-line"));
      const g = el(doc, "div", "kz-gen" + (r.played === false ? " unplayed" : ""));
      g.appendChild(el(doc, "span", "kz-era", (ERA_NM[r.era] || "") + "の世"));
      g.appendChild(el(doc, "div", "kz-g", genName(r.gen) + (r.played === false ? "（継がなかった代）" : "")));
      const n = el(doc, "div", "kz-n", r.name || "（名は伝わらない）");
      n.appendChild(el(doc, "small", null, mark(r.sex) + " " + (r.by != null ? r.by : "?") + "–" + (r.dy != null ? r.dy : "") + (r.ky ? "　享年" + r.ky : "")));
      g.appendChild(n);
      const d = [r.label, r.cause ? r.cause + "で没" : "", r.ep ? "『" + r.ep + "』" : ""].filter(Boolean).join("　");
      if (d) g.appendChild(el(doc, "div", "kz-d", d));
      const kids = r.kids || [];
      if (kids.length) {
        g.appendChild(el(doc, "div", "kz-cap", "子"));
        const row = el(doc, "div", "kz-kids");
        kids.forEach((k, ci) => {
          const isHeir = r.heir && r.heir.ci === ci && r.heir.gi == null;
          const kidEl = el(doc, "div", "kz-kid" + (k.alive === false ? " dead" : "") + (isHeir ? " heir" : ""));
          kidEl.appendChild(doc.createTextNode(mark(k.sex) + " " + (k.name || "（名なし）") + (isHeir ? "　跡取り" : "")));
          const sub = [lifeText(k), k.married ? (k.spouse ? "連れ合い：" + k.spouse : "既婚") : ""].filter(Boolean).join("・");
          if (sub) kidEl.appendChild(el(doc, "span", "kz-gk", sub));
          if (k.kids && k.kids.length) {
            const gk = el(doc, "span", "kz-gk");
            gk.appendChild(doc.createTextNode("孫："));
            k.kids.forEach((x, gi) => {
              const heirG = r.heir && r.heir.ci === ci && r.heir.gi === gi;
              const t = mark(x.sex) + (x.name || "名なし") + (x.alive === false ? (x.dieAge != null && x.dieAge < 15 ? "（夭折）" : "（没）") : "") + (heirG ? "＝跡取り" : "");
              if (heirG) { const b = el(doc, "b", null, t); gk.appendChild(b); } else gk.appendChild(doc.createTextNode(t));
              if (gi < k.kids.length - 1) gk.appendChild(doc.createTextNode("、"));
            });
            kidEl.appendChild(gk);
          }
          row.appendChild(kidEl);
        });
        g.appendChild(row);
      }
      box.appendChild(g);
    });
    if (!recs || !recs.length) box.appendChild(el(doc, "p", "kz-d", "まだ家の記録はありません。"));
    container.appendChild(box);
    return box;
  }
  return { render, genName };
});
