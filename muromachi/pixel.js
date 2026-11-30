/* =========================================================
   1000万分の1（室町版） ― ドット絵の情景（水墨・侘びの色に寄せた）
   128×64 の論理ピクセルに、住まい・本人・家族・出来事を描く。
   絵はすべてこのゲーム用にコードで描いたもの。
========================================================= */
(function (root) {
"use strict";

const W = 128, H = 64, GROUND = 46, FEET = 60;

/* ---------- 人物のテンプレート ---------- */
// . 透明  h 髪  s 肌  c 衣  e 衣の差し色・帯・袈裟  k 烏帽子  p 袴  f 足  y おくるみ
const T = {
  mCommon: [
    "...h...",
    "..hhh..",
    "..sss..",
    "..sss..",
    ".ccccc.",
    "ccccccc",
    "s.cec.s",
    "..ccc..",
    "..ccc..",
    "..c.c..",
    "..s.s..",
    "..s.s..",
    ".ff.ff."
  ],
  fCommon: [
    "..hhh..",
    ".hhhhh.",
    ".hsssh.",
    ".hsssh.",
    ".hcccc.",
    "ccccccc",
    "s.cec.s",
    "..ccc..",
    "..ccc..",
    "..ccc..",
    "..ccc..",
    "..s.s..",
    ".ff.ff."
  ],
  mNoble: [
    "...kk..",
    "..kkk..",
    "..kkk..",
    "..sss..",
    "..sss..",
    ".ccccc.",
    "ccccccc",
    "ccccccc",
    "s.cec.s",
    ".ccccc.",
    ".ppppp.",
    ".ppppp.",
    ".pp.pp.",
    ".pp.pp.",
    ".ff.ff."
  ],
  fNoble: [
    "...hhh...",
    "..hhhhh..",
    "..hsssh..",
    "..hsssh..",
    "..hhccc..",
    ".chheccc.",
    "cchheeccc",
    "cchheeccc",
    "cchheeccc",
    "cchheeccc",
    "ccchheccc",
    "ccchheccc",
    "eeeeeeeee"
  ],
  monk: [
    "..sss..",
    ".sssss.",
    "..sss..",
    "..sss..",
    ".ccccc.",
    "cccceec",
    "s.cec.s",
    "..ecc..",
    "..ccc..",
    "..ccc..",
    "..ccc..",
    "..ccc..",
    ".ff.ff."
  ],
  child: [
    ".hhh.",
    ".sss.",
    ".sss.",
    "ccccc",
    "scecs",
    ".ccc.",
    ".s.s.",
    ".f.f."
  ],
  childF: [
    ".hhh.",
    "hsssh",
    "hsssh",
    "ccccc",
    "scecs",
    ".ccc.",
    ".s.s.",
    ".f.f."
  ],
  baby: [
    ".ss.",
    "yyyy",
    "yyyy"
  ]
};

const SKIN = "#e7c6a0", SKIN_D = "#c89c74", HAIR = "#1d1712", GRAY = "#d8d4cc";

/* 位袍の色：『養老令』衣服令の服色。1000年以降は四位以上を黒とする平安中期の慣行に合わせる */
function rankColor(rank, year) {
  if (rank >= 12 && year >= 1000) return "#262321";
  if (rank >= 16) return "#5b3a73";        // 一位：深紫
  if (rank >= 14) return "#8a6aa3";        // 二・三位：浅紫
  if (rank >= 12) return "#8e2a1e";        // 四位：深緋
  if (rank >= 9) return "#c2493a";         // 五位：浅緋
  if (rank >= 7) return "#3f6a3c";         // 六位：深緑
  if (rank >= 5) return "#6f9a63";         // 七位：浅緑
  if (rank >= 3) return "#2f4f78";         // 八位：深縹
  return "#6f8fb3";                         // 初位・無位：浅縹
}

function palette(p) {
  // p: {st, sex, rank, year, elder, nyobo}
  const hair = p.elder ? GRAY : HAIR;
  let c = "#b9a47c", e = "#7a6a4c", pa = "#8a7a5a", k = "#1d1a18";
  switch (p.st) {
    case "genin": c = "#7d766a"; e = "#4e4a42"; break;
    case "furo": c = "#8f8a7e"; e = "#5d5a52"; break;
    case "gyomin": c = "#9c9a8a"; e = "#3f5a66"; break;
    case "machishu": c = "#6f7d86"; e = "#3d4a52"; break;
    case "bashaku": c = "#8a7550"; e = "#4e3e26"; break;
    case "geino": if (p.sex === "f") { c = "#8a4a52"; e = "#d8c27a"; } else { c = "#4d5a6e"; e = "#c9b06a"; } break;
    case "hyakusho": c = "#8f8a72"; e = "#5d6b3c"; break;
    case "kokujin": c = "#5a6648"; e = "#2e3626"; pa = "#3f4633"; break;
    case "ashigaru": c = "#6b6256"; e = "#3a342c"; pa = "#4a443a"; k = "#3a342c"; break;
    case "shugo": if (p.sex === "m") { c = "#3e4a5a"; e = "#c9a64a"; pa = "#2e3440"; } else { c = "#6a5a7a"; e = "#c9a64a"; } break;
    case "so": c = "#2e2d2b"; e = "#7d5d1c"; break;
    case "kuge": case "kouzoku":
      if (p.sex === "m") { c = rankColor(p.rank, p.year); e = "#e8e4d8"; pa = p.rank >= 9 ? "#5a4a6a" : "#d0ccc0"; }
      else { c = p.nyobo ? "#7a3a48" : "#5e4a6a"; e = "#c9a64a"; }
      break;
  }
  return { h: hair, s: SKIN, c, e, k, p: pa, f: p.st === "kuge" || p.st === "kouzoku" ? "#2a2420" : SKIN_D, y: "#e9e1cf" };
}

function sprite(ctx, rows, x, y, pal) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === ".") continue;
      ctx.fillStyle = pal[ch] || "#f0f";
      ctx.fillRect(x + i, y + r, 1, 1);
    }
  }
}

function isNobleSt(st) { return st === "kuge" || st === "kouzoku"; }

// 人物を描いて、幅を返す。feet は足元のy
function person(ctx, x, feet, p) {
  const pal = palette(p);
  let rows;
  if (p.age < 2) rows = T.baby;
  else if (p.age < 12) rows = p.sex === "f" ? T.childF : T.child;
  else if (p.st === "so") rows = T.monk;
  else if (isNobleSt(p.st) && p.sex === "m" && p.age >= 12) rows = T.mNoble;
  else if ((isNobleSt(p.st) || p.st === "shugo") && p.sex === "f") rows = T.fNoble;
  else if (["kokujin", "shugo", "ashigaru"].includes(p.st)) rows = p.sex === "m" ? withHat(T.mCommon) : T.fCommon;
  else rows = p.sex === "m" ? T.mCommon : T.fCommon;
  const w = rows[0].length, h = rows.length;
  const top = feet - h + 1 + (p.elder ? 1 : 0);
  sprite(ctx, rows, x, top, pal);
  if (p.elder && p.age >= 12) { ctx.fillStyle = "#6b5236"; ctx.fillRect(x - 1, top + 5, 1, h - 5); }
  if ((p.st === "kokujin" || p.st === "ashigaru" || p.st === "shugo") && p.age >= 12 && p.sex === "m") {
    ctx.fillStyle = "#6b4a2a";
    for (let i = 0; i < 11; i++) ctx.fillRect(x + w + (i === 0 || i === 10 ? 0 : 1), top + 1 + i, 1, 1);
  }
  return { w, h, top };
}
function withHat(rows) {
  const r = rows.slice();
  r[0] = "..kkk..";
  r[1] = "..kkk..";
  return r;
}

/* ---------- 背景 ---------- */
function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function tri(ctx, cx, top, half, bottom, c) {
  ctx.fillStyle = c;
  for (let y = top; y <= bottom; y++) {
    const k = (y - top) / Math.max(1, bottom - top);
    const hw = Math.round(half * k);
    ctx.fillRect(cx - hw, y, hw * 2 + 1, 1);
  }
}

function sky(ctx, fx) {
  let bands = ["#d9dad5", "#e2e2dc", "#ebeae3"];
  if (fx.dead) bands = ["#a9a7a2", "#c4bfb3", "#ddd5c0"];
  else if (fx.epi) bands = ["#b8b2c4", "#c8c2cc", "#d6d0d0"];
  else if (fx.famine) bands = ["#e0d6b4", "#e6ddbd", "#ece4c8"];
  else if (fx.rain || fx.snow) bands = ["#a9b4ba", "#bcc4c6", "#cbd0cc"];
  else if (fx.fire || fx.war) bands = ["#c9b3a0", "#d8c6b2", "#e4d6c4"];
  rect(ctx, 0, 0, W, 16, bands[0]);
  rect(ctx, 0, 16, W, 14, bands[1]);
  rect(ctx, 0, 30, W, GROUND - 30, bands[2]);
  if (fx.famine && !fx.dead) { rect(ctx, 104, 6, 7, 7, "#f2d27a"); rect(ctx, 103, 8, 9, 3, "#f2d27a"); }
}

function mountains(ctx, region, fx) {
  const far = fx.snow ? "#c8ccd0" : "#b3b6ae", near = fx.snow ? "#dfe2e2" : "#7f867a";
  const big = region === "togoku" || region === "ou" || region === "hokuriku";
  tri(ctx, 22, big ? 14 : 22, 30, GROUND, far);
  tri(ctx, 92, big ? 10 : 20, 38, GROUND, far);
  tri(ctx, 60, big ? 20 : 27, 26, GROUND, near);
  if (region === "ou" || fx.snow) { tri(ctx, 92, big ? 10 : 20, 6, (big ? 10 : 20) + 5, "#f4f4f2"); tri(ctx, 22, big ? 14 : 22, 5, (big ? 14 : 22) + 4, "#f4f4f2"); }
  if (fx.erupt) {
    const t = fx.t;
    for (let i = 0; i < 9; i++) { const yy = 9 - i * 1.2; rect(ctx, 90 + Math.round(Math.sin(t / 300 + i) * 2) - i % 3, Math.max(0, yy), 4 + (i % 3), 2, i < 2 ? "#d0562c" : "#6e6a66"); }
  }
}

function ground(ctx, kind, fx) {
  let g = "#a4a98a", g2 = "#8b9174";
  if (fx.snow) { g = "#eeeeea"; g2 = "#dcdedc"; }
  else if (fx.famine) { g = "#c4ac74"; g2 = "#b09a62"; }
  rect(ctx, 0, GROUND, W, H - GROUND, g);
  if (kind === "paddy") {
    const water = fx.flood ? "#8a9ea6" : (fx.famine ? "#a8955f" : "#94a07a");
    for (let y = GROUND + 2; y < H; y += 3) {
      rect(ctx, 52, y, 76, 1, water);
      if (!fx.famine && !fx.flood && !fx.snow) for (let x = 54; x < W; x += 4) rect(ctx, x, y - 1, 1, 1, "#5d6b3c");
    }
  } else {
    for (let x = 3; x < W; x += 9) rect(ctx, x, GROUND + 3 + (x % 5), 2, 1, g2);
  }
  if (fx.flood) rect(ctx, 0, H - 5, W, 5, "#7fa3b8");
}

function hut(ctx, x, big) {
  const w = big ? 34 : 24;
  rect(ctx, x, GROUND - 10, w, 10, "#7a5c3c");
  rect(ctx, x + Math.floor(w / 2) - 2, GROUND - 7, 5, 7, "#3a2a1c");
  tri(ctx, x + Math.floor(w / 2), GROUND - (big ? 24 : 20), Math.floor(w / 2) + 3, GROUND - 10, "#a88d55");
  rect(ctx, x + Math.floor(w / 2) - 1, GROUND - (big ? 25 : 21), 3, 2, "#7a6438");
  if (big) { for (let i = -6; i < w + 10; i += 3) rect(ctx, x + i, GROUND - 5, 1, 5, "#6b5236"); rect(ctx, x - 6, GROUND - 4, w + 16, 1, "#6b5236"); }
}

function shinden(ctx, x) {
  // 寝殿造：檜皮葺の屋根、高床、蔀戸、池と松
  rect(ctx, x, GROUND - 12, 46, 9, "#c9b48c");
  for (let i = 0; i < 46; i += 5) rect(ctx, x + i, GROUND - 12, 1, 9, "#6b4a2a");
  rect(ctx, x, GROUND - 3, 46, 1, "#6b4a2a");
  for (let i = 1; i < 46; i += 6) rect(ctx, x + i, GROUND - 2, 1, 2, "#6b4a2a");
  rect(ctx, x - 3, GROUND - 16, 52, 4, "#5c4636");
  rect(ctx, x + 2, GROUND - 19, 42, 3, "#6d5442");
  rect(ctx, x + 8, GROUND - 20, 30, 1, "#4a382c");
  // 池
  rect(ctx, x + 4, GROUND + 4, 26, 4, "#89aabb");
  rect(ctx, x + 6, GROUND + 3, 22, 1, "#89aabb");
  // 松
  rect(ctx, x + 50, GROUND - 14, 2, 14, "#6b4a2a");
  rect(ctx, x + 46, GROUND - 18, 10, 3, "#3f6a3c");
  rect(ctx, x + 47, GROUND - 22, 8, 3, "#3f6a3c");
}

function machiya(ctx) {
  // 築地塀と京の家並み
  for (let i = 0; i < 3; i++) {
    const x = 4 + i * 16;
    rect(ctx, x, GROUND - 9, 14, 9, "#b8a17a");
    tri(ctx, x + 7, GROUND - 15, 9, GROUND - 9, "#6d5a46");
    rect(ctx, x + 5, GROUND - 6, 4, 6, "#3a2a1c");
  }
  rect(ctx, 52, GROUND - 6, 76, 6, "#d9c9a4");
  rect(ctx, 52, GROUND - 8, 76, 2, "#5c4a3a");
}

function temple(ctx) {
  rect(ctx, 6, GROUND - 11, 34, 11, "#8c5a3a");
  for (let i = 0; i < 34; i += 5) rect(ctx, 6 + i, GROUND - 11, 1, 11, "#5a3622");
  rect(ctx, 2, GROUND - 15, 42, 4, "#4c4440");
  rect(ctx, 8, GROUND - 18, 30, 3, "#4c4440");
  // 五重塔
  const tx = 47;
  for (let i = 0; i < 5; i++) {
    const y = GROUND - 6 - i * 6;
    rect(ctx, tx - 7 + i, y, 15 - i * 2, 2, "#4c4440");
    rect(ctx, tx - 3 + Math.floor(i / 2), y + 2, 7 - Math.floor(i / 2) * 2, 4, "#8c5a3a");
  }
  rect(ctx, tx, GROUND - 40, 1, 7, "#b59a4a");
}

function shore(ctx, fx, noBoat) {
  rect(ctx, 0, GROUND, W, H - GROUND, "#d8c99c");
  rect(ctx, 70, GROUND - 4, 58, H - GROUND + 4, fx.rain ? "#6f8796" : "#7fa0b4");
  for (let x = 72; x < W; x += 7) rect(ctx, x + Math.round(Math.sin(fx.t / 400 + x) * 1), GROUND - 2 + (x % 3), 3, 1, "#cfe0e6");
  if (noBoat) return;
  // 舟
  rect(ctx, 92, GROUND - 6, 16, 3, "#6b4a2a");
  rect(ctx, 94, GROUND - 3, 12, 1, "#4a3220");
}

function yakata(ctx) {
  hut(ctx, 8, true);
  rect(ctx, 46, GROUND - 22, 6, 22, "#6b4a2a");
  rect(ctx, 44, GROUND - 25, 10, 3, "#a88d55");
}

function ox(ctx, x) {
  const rows = ["n.......", "oo......", ".oooooo.", "ooooooo.", ".o.o.o.o", ".o.o.o.o"];
  sprite(ctx, rows, x, FEET - 5, { o: "#5a4030", n: "#e8e0cc" });
}
function horse(ctx, x) {
  const rows = [
    ".mo........",
    "mooo.......",
    "moooo......",
    "..oooooooo.",
    "..ooooooooo",
    "..ooooooo.m",
    "..o.o..o.o.",
    "..o.o..o.o.",
    "..d.d..d.d."
  ];
  sprite(ctx, rows, x, FEET - 8, { o: "#7a5236", m: "#2a1e16", d: "#2a1e16" });
}

function grave(ctx, x, small) {
  if (small) { rect(ctx, x, FEET - 1, 4, 2, "#8a7a5a"); rect(ctx, x + 1, FEET - 2, 2, 1, "#8a7a5a"); rect(ctx, x + 1, FEET - 5, 1, 3, "#cbb88e"); return; }
  rect(ctx, x, FEET - 2, 10, 3, "#8a7a5a");
  rect(ctx, x + 2, FEET - 4, 6, 2, "#8a7a5a");
  rect(ctx, x + 4, FEET - 13, 2, 9, "#cbb88e");
  rect(ctx, x + 4, FEET - 13, 2, 1, "#8a7a5a");
}

/* ---------- 暮らし向きで変わる住まい ---------- */
// 高床の倉
function kura(ctx, x) {
  for (let i = 0; i < 4; i++) rect(ctx, x + 1 + i * 3, GROUND - 4, 1, 4, "#5a3e26");
  rect(ctx, x, GROUND - 13, 12, 9, "#9a7a52");
  for (let i = 0; i < 12; i += 3) rect(ctx, x + i, GROUND - 13, 1, 9, "#7a5c3c");
  tri(ctx, x + 6, GROUND - 20, 8, GROUND - 13, "#8d7444");
  rect(ctx, x + 4, GROUND - 10, 4, 5, "#4a3220");
}
// 板塀・柴垣
function fence(ctx, x0, x1, c) { for (let x = x0; x < x1; x += 2) rect(ctx, x, GROUND - 5, 1, 5, c || "#6b5236"); rect(ctx, x0, GROUND - 4, x1 - x0, 1, c || "#6b5236"); }
// 富豪の家：掘立柱の大きな家と倉
function richHut(ctx) {
  rect(ctx, 2, GROUND - 12, 30, 12, "#8a6a44");
  for (let i = 0; i < 30; i += 4) rect(ctx, 2 + i, GROUND - 12, 1, 12, "#6b4e30");
  rect(ctx, 14, GROUND - 8, 6, 8, "#3a2a1c");
  tri(ctx, 17, GROUND - 27, 19, GROUND - 12, "#b39a5e");
  rect(ctx, 15, GROUND - 28, 5, 2, "#7a6438");
  rect(ctx, 2, GROUND - 14, 30, 1, "#8d7444");
  kura(ctx, 35);
}
// 田の少ない家・作人：低い草葺きの小屋（屋根が地面近くまで下りる）
function poorHut(ctx, x) {
  tri(ctx, x + 10, GROUND - 15, 13, GROUND, "#8f7a4c");
  rect(ctx, x + 8, GROUND - 5, 5, 5, "#2e2218");
  // 屋根の傷み
  rect(ctx, x + 4, GROUND - 6, 2, 1, "#6e5c38"); rect(ctx, x + 15, GROUND - 9, 2, 1, "#6e5c38"); rect(ctx, x + 11, GROUND - 12, 1, 1, "#6e5c38");
  // 鍬
  rect(ctx, x + 26, GROUND - 9, 1, 9, "#6b4a2a"); rect(ctx, x + 24, GROUND - 1, 4, 1, "#8a8a86");
}
// 市の店先
function ichiStall(ctx) {
  // 家並みを二軒にして、右に店棚（見世棚）を出す
  rect(ctx, 34, GROUND - 16, 18, 16, "#e8ecdc");
  rect(ctx, 34, GROUND - 4, 18, 2, "#6b4a2a");
  rect(ctx, 35, GROUND - 2, 1, 2, "#6b4a2a"); rect(ctx, 50, GROUND - 2, 1, 2, "#6b4a2a");
  ["#c8b48a", "#8c5a3a", "#5a7a8c", "#b5321e"].forEach((c, i) => rect(ctx, 36 + i * 4, GROUND - 7, 3, 3, c));
  rect(ctx, 34, GROUND - 15, 1, 11, "#6b4a2a"); rect(ctx, 51, GROUND - 15, 1, 11, "#6b4a2a");
  rect(ctx, 33, GROUND - 16, 20, 2, "#8d7444");
  rect(ctx, 52, GROUND - 6, 76, 6, "#d9c9a4");
}
// その日暮らし：築地塀の陰の掛け小屋
function kyoPoor(ctx) {
  rect(ctx, 0, GROUND - 14, 128, 14, "#d9c9a4");
  rect(ctx, 0, GROUND - 16, 128, 2, "#5c4a3a");
  for (let x = 6; x < 128; x += 23) rect(ctx, x, GROUND - 12, 1, 10, "#c4b28c");
  // 崩れかけた所
  rect(ctx, 88, GROUND - 16, 9, 4, "#e8ecdc");
  rect(ctx, 89, GROUND - 12, 7, 1, "#c4b28c");
  // 掛け小屋（塀に竿を立てかけ、筵を掛けたもの）
  for (let y = 0; y < 13; y++) rect(ctx, 4, GROUND - 13 + y, 6 + Math.floor(y * 1.8), 1, y % 3 === 0 ? "#6e5a36" : "#8a7244");
  rect(ctx, 4 + 6 + 22, GROUND - 1, 1, 1, "#6b4a2a");
  for (let i = 0; i < 4; i++) rect(ctx, 8 + i * 6, GROUND - 9 + i * 3, 1, 9 - i * 3, "#4e3a22");
  rect(ctx, 12, GROUND - 3, 6, 3, "#2e2218");
}
// 零落した寝殿：屋根の破れ、伸びた蓬、涸れた池
function shindenRuined(ctx, x) {
  shinden(ctx, x);
  rect(ctx, x + 10, GROUND - 16, 6, 2, "#c9b48c"); rect(ctx, x + 30, GROUND - 19, 5, 3, "#d6cfb8");
  rect(ctx, x + 22, GROUND - 11, 5, 7, "#3a2a1c");
  rect(ctx, x + 4, GROUND + 3, 26, 5, "#a89870");
  for (let i = 0; i < 52; i += 3) { const h = 3 + (i * 7) % 5; rect(ctx, x - 2 + i, GROUND - h, 1, h, i % 2 ? "#6f8a48" : "#5a7438"); }
}
// 栄える寝殿：対屋と遣水
function shindenGrand(ctx, x) {
  shinden(ctx, x);
  rect(ctx, x + 2, GROUND - 19, 42, 3, "#4f3c30");
  rect(ctx, x + 30, GROUND + 3, 18, 1, "#89aabb"); rect(ctx, x + 44, GROUND + 4, 10, 1, "#89aabb");
  rect(ctx, x + 6, GROUND - 26, 22, 6, "#c9b48c"); rect(ctx, x + 4, GROUND - 28, 26, 2, "#5c4636");
}
// 舟持ち：帆柱のある舟と網干し
function bigBoat(ctx) {
  rect(ctx, 86, GROUND - 7, 26, 4, "#6b4a2a");
  rect(ctx, 88, GROUND - 3, 22, 1, "#4a3220");
  rect(ctx, 98, GROUND - 22, 1, 15, "#5a3e26");
  rect(ctx, 92, GROUND - 20, 6, 10, "#e9e4d6");
  // 網干し
  rect(ctx, 34, GROUND - 12, 1, 12, "#6b4a2a"); rect(ctx, 48, GROUND - 12, 1, 12, "#6b4a2a"); rect(ctx, 34, GROUND - 12, 15, 1, "#6b4a2a");
  for (let x = 35; x < 48; x += 2) for (let y = GROUND - 11; y < GROUND - 3; y += 2) rect(ctx, x, y, 1, 1, "#8a8070");
}
// 私度僧の庵
function iori(ctx) {
  rect(ctx, 10, GROUND - 8, 16, 8, "#8a6a44");
  tri(ctx, 18, GROUND - 17, 11, GROUND - 8, "#a08a58");
  rect(ctx, 16, GROUND - 6, 4, 6, "#2e2218");
  rect(ctx, 32, GROUND - 14, 2, 14, "#cbb88e"); rect(ctx, 31, GROUND - 14, 4, 1, "#8a7a5a");
}
// 下人：主人の家（主人の種類で変わる）の脇の小屋
function geninHome(ctx, master) {
  if (master === "kizoku") { rect(ctx, 0, GROUND - 7, 128, 7, "#d9c9a4"); rect(ctx, 0, GROUND - 9, 128, 2, "#5c4a3a"); shinden(ctx, 10); }
  else if (master === "tera") temple(ctx);
  else if (master === "gozoku") gozokuYakata(ctx, true);
  else hut(ctx, 16, true);
  rect(ctx, 0, GROUND - 6, 12, 6, "#7a6040");
  tri(ctx, 6, GROUND - 11, 8, GROUND - 6, "#8f7a4c");
}
// 地方豪族の館：柵と門、倉、厩
function gozokuYakata(ctx, rich) {
  for (let x = 0; x < 52; x += 2) rect(ctx, x, GROUND - 7, 1, 7, "#6b5236");
  rect(ctx, 0, GROUND - 6, 52, 1, "#6b5236"); rect(ctx, 0, GROUND - 3, 52, 1, "#6b5236");
  hut(ctx, 4, true);
  // 門
  rect(ctx, 40, GROUND - 13, 2, 13, "#5a3e26"); rect(ctx, 48, GROUND - 13, 2, 13, "#5a3e26"); rect(ctx, 38, GROUND - 15, 14, 2, "#7a6438");
  if (rich) kura(ctx, 26);
}
// 浮浪人：木の下の仮の寝床
function roadside(ctx) {
  rect(ctx, 20, GROUND - 22, 3, 22, "#6b4a2a");
  rect(ctx, 10, GROUND - 30, 24, 6, "#4f7a46"); rect(ctx, 13, GROUND - 34, 18, 5, "#4f7a46"); rect(ctx, 8, GROUND - 25, 28, 3, "#5d8a52");
  rect(ctx, 26, GROUND - 2, 12, 2, "#b39a5e"); rect(ctx, 27, GROUND - 3, 10, 1, "#c8b080");
  rect(ctx, 0, GROUND + 1, 128, 3, "#b8a578");
}



/* ---------- 室町の情景 ---------- */
// 惣村：家並みと鎮守の鳥居
function soson(ctx, lv) {
  // 鳥居と社
  rect(ctx, 100, GROUND - 16, 2, 16, "#8a4a32"); rect(ctx, 112, GROUND - 16, 2, 16, "#8a4a32");
  rect(ctx, 97, GROUND - 18, 20, 2, "#2e2d2b"); rect(ctx, 99, GROUND - 14, 16, 1, "#8a4a32");
  rect(ctx, 104, GROUND - 25, 6, 5, "#6b5a44"); tri(ctx, 107, GROUND - 29, 5, GROUND - 25, "#3a3834");
  // 家並み（遠くに二軒）
  tri(ctx, 70, GROUND - 14, 7, GROUND - 7, "#9a9078"); rect(ctx, 65, GROUND - 7, 10, 7, "#6e6250");
  tri(ctx, 86, GROUND - 13, 6, GROUND - 7, "#9a9078"); rect(ctx, 82, GROUND - 7, 8, 7, "#6e6250");
  if (lv === 2) richHut(ctx); else if (lv === 0) poorHut(ctx, 6); else hut(ctx, 10, false);
}
// 禅寺：方丈と枯山水
function zenji(ctx) {
  rect(ctx, 4, GROUND - 12, 40, 12, "#e4e1d8");
  for (let i = 0; i < 40; i += 6) rect(ctx, 4 + i, GROUND - 12, 1, 12, "#5b5954");
  rect(ctx, 0, GROUND - 16, 48, 4, "#3a3834"); rect(ctx, 6, GROUND - 19, 36, 3, "#3a3834");
  // 白砂と石
  rect(ctx, 48, GROUND, 80, H - GROUND, "#e8e6de");
  for (let y = GROUND + 2; y < H; y += 2) rect(ctx, 50, y, 76, 1, "#cfccc2");
  [[62, 3], [80, 4], [96, 2], [110, 3]].forEach(([x, r]) => { rect(ctx, x - r, GROUND + 3, r * 2, r + 1, "#5b5954"); rect(ctx, x - r - 2, GROUND + 3 + r + 1, r * 2 + 4, 1, "#bcb8ad"); });
}
// 一向宗の道場
function dojo(ctx) {
  rect(ctx, 6, GROUND - 11, 36, 11, "#8a7a62");
  tri(ctx, 24, GROUND - 22, 22, GROUND - 11, "#4a4640");
  rect(ctx, 20, GROUND - 8, 8, 8, "#2e2a24");
  rect(ctx, 44, GROUND - 14, 1, 14, "#5a4030"); rect(ctx, 45, GROUND - 14, 4, 8, "#e8e4d8");
}
// 京の町家と木戸。土倉なら土蔵
function machiyaRow(ctx, lv, kura) {
  machiya(ctx);
  rect(ctx, 100, GROUND - 14, 2, 14, "#3a3834"); rect(ctx, 114, GROUND - 14, 2, 14, "#3a3834"); rect(ctx, 99, GROUND - 16, 18, 2, "#3a3834");
  if (kura) { rect(ctx, 76, GROUND - 18, 16, 18, "#efeee9"); rect(ctx, 76, GROUND - 6, 16, 6, "#5b5954"); tri(ctx, 84, GROUND - 23, 10, GROUND - 18, "#2e2d2b"); rect(ctx, 82, GROUND - 14, 4, 4, "#2e2d2b"); }
  else if (lv === 2) ichiStall(ctx);
}
// 堺・博多の港：唐船と蔵
function port(ctx, fx) {
  rect(ctx, 0, GROUND, W, H - GROUND, "#cfc8b0");
  rect(ctx, 56, GROUND - 4, 72, H - GROUND + 4, fx.rain ? "#6f7f86" : "#8299a2");
  for (let x = 58; x < W; x += 7) rect(ctx, x + Math.round(Math.sin(fx.t / 400 + x) * 1), GROUND - 2 + (x % 3), 3, 1, "#d6dee0");
  // 唐船
  rect(ctx, 78, GROUND - 8, 36, 5, "#5a3e26"); rect(ctx, 80, GROUND - 3, 32, 1, "#3a2a1c");
  rect(ctx, 95, GROUND - 30, 1, 22, "#3a2a1c");
  rect(ctx, 88, GROUND - 28, 14, 12, "#b8aa86"); for (let y = 0; y < 12; y += 3) rect(ctx, 88, GROUND - 28 + y, 14, 1, "#8a7d5e");
  // 蔵
  rect(ctx, 6, GROUND - 16, 16, 16, "#efeee9"); rect(ctx, 6, GROUND - 5, 16, 5, "#5b5954"); tri(ctx, 14, GROUND - 21, 10, GROUND - 16, "#2e2d2b");
  rect(ctx, 26, GROUND - 13, 18, 13, "#7a6a54"); tri(ctx, 35, GROUND - 19, 11, GROUND - 13, "#3a3834");
}
// 武家の館：堀と土塁、櫓
function bukeYakata(ctx, big, castle) {
  if (castle) { tri(ctx, 30, GROUND - 30, 34, GROUND, "#8b9174"); rect(ctx, 22, GROUND - 40, 14, 10, "#e8e4d8"); tri(ctx, 29, GROUND - 46, 9, GROUND - 40, "#2e2d2b"); rect(ctx, 26, GROUND - 37, 6, 3, "#2e2d2b"); }
  else { hut(ctx, 8, true); }
  rect(ctx, 0, GROUND + 1, 70, 3, "#7f8f96");
  rect(ctx, 46, GROUND - 22, 6, 22, "#5a4630"); rect(ctx, 44, GROUND - 25, 10, 3, "#3a3834");
  if (big) { rect(ctx, 56, GROUND - 18, 10, 18, "#5a4630"); rect(ctx, 55, GROUND - 20, 12, 2, "#3a3834"); }
}
// 馬借：小屋と荷を積んだ馬
function umaya(ctx, lv) {
  hut(ctx, 6, false);
  horse(ctx, 34); rect(ctx, 37, GROUND - 13, 6, 3, "#b8a578"); rect(ctx, 38, GROUND - 15, 4, 2, "#a8955f");
  if (lv >= 1) { horse(ctx, 76); rect(ctx, 79, GROUND - 13, 6, 3, "#b8a578"); }
}
// 河原：川べりの小屋
function kawaraHut(ctx, fx) {
  rect(ctx, 0, GROUND + 6, W, H - GROUND - 6, fx.flood ? "#8a9ea6" : "#9aaab0");
  for (let x = 4; x < W; x += 9) rect(ctx, x + Math.round(Math.sin((fx.t || 0) / 400 + x)), GROUND + 9 + (x % 3), 3, 1, "#d6dee0");
  rect(ctx, 0, GROUND, W, 6, "#bdb8a8");
  poorHut(ctx, 8);
  rect(ctx, 40, GROUND - 6, 10, 1, "#6b5236"); rect(ctx, 42, GROUND - 5, 6, 4, "#8a6a4a");
}
// 能舞台（猿楽の座）
function nohStage(ctx) {
  rect(ctx, 6, GROUND - 6, 40, 6, "#c9b890"); rect(ctx, 6, GROUND - 6, 40, 1, "#8a7a5a");
  rect(ctx, 8, GROUND - 24, 2, 18, "#6b5236"); rect(ctx, 42, GROUND - 24, 2, 18, "#6b5236");
  tri(ctx, 26, GROUND - 32, 24, GROUND - 24, "#3a3834");
  // 鏡板の松
  rect(ctx, 22, GROUND - 20, 2, 12, "#5a4630"); rect(ctx, 16, GROUND - 20, 14, 3, "#5d6b3c"); rect(ctx, 18, GROUND - 23, 10, 3, "#5d6b3c");
  rect(ctx, 46, GROUND - 4, 26, 2, "#a8955f");
}
// 足軽の陣：陣幕と旗
function jin(ctx, t) {
  rect(ctx, 4, GROUND - 10, 50, 8, "#e8e4d8"); for (let i = 0; i < 50; i += 10) rect(ctx, 4 + i, GROUND - 10, 5, 8, "#2e2d2b");
  rect(ctx, 4, GROUND - 2, 50, 2, "#5a4630");
  for (let i = 0; i < 3; i++) { const x = 60 + i * 8; rect(ctx, x, GROUND - 22, 1, 22, "#5a4030"); rect(ctx, x + 1, GROUND - 22 + Math.round(Math.sin((t || 0) / 300 + i)), 4, 8, i % 2 ? "#e8e4d8" : "#7d5d1c"); }
}

/* 暮らし向き（rich / mid / poor）。生まれの暮らし向きを基準に、いまの財で上下する */
const RICH = ["otona", "fune", "doso", "za", "sakai", "hakata", "toiya", "sarugaku", "kokujin", "shugo", "sekke"], POOR = ["poor", "sakunin", "hinkyu", "shomonji"];
function lot(s) {
  const Hh = root.Muromachi, sc = (Hh && Hh.STATUS && Hh.STATUS[s.st] && Hh.STATUS[s.st].sc) || 1;
  const tid = s.tier && s.st === s.birthStatus ? s.tier.id : null;
  let lv = RICH.includes(tid) ? 2 : POOR.includes(tid) ? 0 : 1;
  if (s.flags && (s.flags.otona || s.flags.risen || s.flags.sengoku)) lv = 2;
  if (s.wealth >= 14 * Math.max(1, sc)) lv = Math.max(lv, 2);
  else if (s.wealth >= 7 * Math.max(1, sc) && lv === 0) lv = 1;
  if (s.flags && s.flags.house) lv = Math.min(2, lv + 1);
  if (s.flags && (s.flags.bigboat || s.flags.shop || s.flags.uma2) && lv < 2) lv = 2;
  if (s.wealth < -2 * Math.max(1, sc)) lv = 0;
  return lv;
}

/* ---------- 出来事の演出 ---------- */
function overlays(ctx, fx) {
  const t = fx.t;
  if (fx.rain || fx.flood) { ctx.fillStyle = "rgba(90,110,125,.55)"; for (let i = 0; i < 40; i++) { const x = (i * 37 + Math.floor(t / 40)) % W, y = (i * 23 + Math.floor(t / 25)) % H; ctx.fillRect(x, y, 1, 3); } }
  if (fx.snow) { ctx.fillStyle = "#ffffff"; for (let i = 0; i < 34; i++) { const x = (i * 41 + Math.floor(Math.sin(t / 600 + i) * 3)) % W, y = (i * 19 + Math.floor(t / 90)) % H; ctx.fillRect(x, y, 1, 1); } }
  if (fx.fire) { for (let i = 0; i < 10; i++) { const h = 4 + ((i * 7 + Math.floor(t / 120)) % 6); ctx.fillStyle = i % 2 ? "#e0702c" : "#f2b23c"; ctx.fillRect(8 + i * 4, GROUND - 14 - h, 3, h); } }
  if (fx.epi) { ctx.fillStyle = "rgba(120,90,150,.45)"; for (let i = 0; i < 26; i++) { const x = (i * 29 + Math.floor(t / 70)) % W, y = 10 + (i * 13 + Math.floor(Math.sin(t / 500 + i) * 4)) % 40; ctx.fillRect(x, y, 2, 1); } }
  if (fx.war) { for (let i = 0; i < 4; i++) { const x = 100 + i * 6; rect(ctx, x, GROUND - 18, 1, 18, "#5a4030"); rect(ctx, x + 1, GROUND - 18, 4, 5, i % 2 ? "#e9e4d6" : "#2e2d2b"); } ctx.fillStyle = "#3a2a1c"; for (let i = 0; i < 5; i++) { const x = (Math.floor(t / 30) + i * 25) % W; ctx.fillRect(x, 8 + i * 5, 5, 1); } }
  if (fx.fest) { ctx.fillStyle = "#a6852c"; for (let i = 0; i < 6; i++) { const y = 18 + ((i * 9 + Math.floor(t / 150)) % 14); ctx.fillRect(96 + i * 5, y, 2, 2); } rect(ctx, 112, FEET - 8, 6, 6, "#8c5a3a"); rect(ctx, 113, FEET - 7, 4, 4, "#e9e4d6"); }
  if (fx.birth) { ctx.fillStyle = "#e8b0b8"; for (let i = 0; i < 5; i++) { const x = 40 + i * 9 + Math.round(Math.sin(t / 300 + i) * 2), y = 14 + ((i * 5 + Math.floor(t / 200)) % 10); ctx.fillRect(x, y, 2, 2); } }
}

/* ---------- 全体 ---------- */
function homeKind(s) {
  const tid = s.tier && s.st === s.birthStatus ? s.tier.id : null;
  if (s.st === "so") return s.flags.shido ? "iori" : s.flags.sect === "zen" || s.flags.nobleMonk ? "zenji" : s.flags.sect === "ikko" ? "dojo" : "temple";
  if (s.st === "ashigaru") return "jin";
  if (s.st === "furo") return "roadside";
  if (s.st === "genin") return "genin";
  if (s.st === "kokujin") return s.flags.rodo ? "hut" : (tid === "kokujin" || s.flags.rodoUp ? "yakata" : "bighut");
  if (s.st === "shugo") return "yakata";
  if (isNobleSt(s.st)) return "shinden";
  if (s.st === "gyomin") return "shore";
  if (s.st === "bashaku") return "umaya";
  if (s.st === "geino") { const g = tid || s.flags.geinoKind; return g === "sarugaku" ? "noh" : g === "kawara" ? "kawara" : g === "yujo" ? "machiya" : "hut"; }
  if (s.st === "machishu") return tid === "sakai" || tid === "hakata" ? "port" : "machiya";
  if (s.region === "kyo") return "machiya";
  return "soson";
}

function draw(ctx, s, fx) {
  fx = fx || {};
  fx.t = fx.t || 0;
  ctx.save();
  if (fx.quake) ctx.translate(Math.round(Math.sin(fx.t / 30) * 1), 0);
  sky(ctx, fx);
  const kind = homeKind(s), lv = lot(s);
  const city = ["machiya", "shinden"].includes(kind) && s.region === "kyo";
  if (!city) mountains(ctx, s.region, fx);
  if (kind === "shore") shore(ctx, fx, lv !== 1);
  else if (kind === "port") port(ctx, fx);
  else if (kind === "kawara") kawaraHut(ctx, fx);
  else ground(ctx, ["hut", "bighut", "genin", "soson"].includes(kind) ? "paddy" : kind === "zenji" ? "plain" : "plain", fx);
  if (kind === "soson") soson(ctx, lv);
  else if (kind === "zenji") zenji(ctx);
  else if (kind === "dojo") dojo(ctx);
  else if (kind === "umaya") umaya(ctx, lv);
  else if (kind === "noh") nohStage(ctx);
  else if (kind === "jin") jin(ctx, fx.t);
  else if (kind === "hut") { if (lv === 2) richHut(ctx); else if (lv === 0) poorHut(ctx, 6); else hut(ctx, 10, false); }
  else if (kind === "bighut") gozokuYakata(ctx, lv === 2);
  else if (kind === "shinden") { if (lv === 2) shindenGrand(ctx, 4); else if (lv === 0) shindenRuined(ctx, 4); else shinden(ctx, 4); }
  else if (kind === "machiya") { if (lv === 0) kyoPoor(ctx); else machiyaRow(ctx, lv, (s.tier && s.st === s.birthStatus && s.tier.id === "doso")); }
  else if (kind === "temple") temple(ctx);
  else if (kind === "iori") iori(ctx);
  else if (kind === "yakata") bukeYakata(ctx, s.st === "shugo" || lv === 2, !!(s.flags.sengoku || (s.flags.yashiki && s.st === "shugo")));
  else if (kind === "genin") geninHome(ctx, ({ jizamurai: "gozoku", myoshu: "tato", tera: "tera", kuge: "kizoku" })[s.birthStatus === "genin" && s.tier ? s.tier.id : "myoshu"]);
  else if (kind === "roadside") roadside(ctx);
  else if (kind === "shore") { if (lv === 2) { hut(ctx, 4, false); bigBoat(ctx); } else if (lv === 0) poorHut(ctx, 4); else hut(ctx, 8, false); }

  // 墓（先立った家族）
  let gx = 2;
  const graves = (s.flags.spouseDeaths || 0) + s.children.filter(c => !c.alive).length + (s.flags.kinDeaths || 0);
  for (let i = 0; i < Math.min(graves, 7); i++) { grave(ctx, gx, true); gx += 5; }

  // 家畜
  if (s.flags.ox && (kind === "hut" || kind === "soson")) ox(ctx, 36);
  if (s.st === "kokujin" && !s.flags.rodo && s.flags.goodHorse) horse(ctx, 38);
    if (kind === "bighut" && lv >= 1) horse(ctx, 2);

  // 家族
  const age = fx.age != null ? fx.age : s.age;
  const year = fx.year != null ? fx.year : s.year;
  const baseP = { st: s.st, rank: s.rank, year, nyobo: s.flags.nyobo };
  // 一緒に暮らす親・祖父母（祖父母 → 父母の順に、本人の左へ）
  const H = root.Muromachi;
  const elders = (H && H.kinAtHome ? H.kinAtHome(s) : []).slice().sort((a, b) => (a.side ? 0 : 1) - (b.side ? 0 : 1)).slice(0, 4);
  let x = elders.length ? Math.max(24, 52 - elders.length * 10) : 52;
  for (const k of elders) {
    const kst = k.st === "kouzoku" ? "kuge" : k.st;
    const kr = kst === "kuge" ? 12 : 0;
    const kp = person(ctx, x, FEET, { st: kst, rank: kr, year, sex: k.sex, age: Math.max(18, k.age), elder: k.age >= 55, nyobo: false });
    x += kp.w + 2;
  }
  if (fx.dead) {
    grave(ctx, x - 2, false);
  } else {
    const me = person(ctx, x, FEET, Object.assign({}, baseP, { age, sex: s.sex, elder: age >= 55 }));
    if (Math.floor(fx.t / 500) % 2 === 0) { ctx.fillStyle = "#7d5d1c"; ctx.fillRect(x + Math.floor(me.w / 2) - 1, me.top - 4, 3, 1); ctx.fillRect(x + Math.floor(me.w / 2), me.top - 3, 1, 1); }
    x += me.w + 2;
  }
  if (fx.dead) x += 12;
  if (s.married && s.spouseAlive && s.st !== "so") {
    const spSt = ["ashigaru", "furo"].includes(s.st) ? "hyakusho" : s.st;
    const sp = person(ctx, x, FEET, { st: spSt, rank: Math.max(0, s.rank - 1), year, sex: s.sex === "m" ? "f" : "m", age: Math.max(16, age), elder: age >= 55, nyobo: false });
    x += sp.w + 3;
  }
  const kids = s.children.filter(c => c.alive && !c.out).slice(-7);
  for (const c of kids) {
    const ca = year - c.y;
    if (ca < 0) continue;
    const st = s.st === "so" || s.st === "ashigaru" ? "hyakusho" : s.st;
    const k = person(ctx, x, FEET, { st, rank: 0, year, sex: c.sex, age: ca, elder: false });
    x += k.w + 2;
    if (x > W - 6) break;
  }
  overlays(ctx, fx);
  ctx.restore();
}

/* 1年分の記録から、演出の種類を読み取る */
function fxFromLogs(logs) {
  const t = logs.map(l => l.t + (l.src || "")).join("\n");
  return {
    fire: /火が出|大火|焼け落ち|丸焼け|焼かれ/.test(t),
    epi: /疫病|疱瘡|三日病|咳の病が流行|はやり/.test(t),
    famine: /飢饉|日照り|飢え|虫の害/.test(t),
    flood: /あふれ|洪水|田が流され/.test(t),
    rain: /長雨|嵐|暴風/.test(t),
    snow: /大雪|雪が降/.test(t),
    quake: /地震|噴火|津波/.test(t),
    erupt: /噴火/.test(t),
    war: /乱|合戦|戦い|戦が|戦に|一揆|足軽|兵火|夜討ち|小競り合い/.test(t),
    fest: /祭|踊|猿楽|祇園|連歌|宴/.test(t),
    birth: /人目の子（/.test(t)
  };
}

const api = { draw, fxFromLogs, W, H, rankColor };
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.MuroPixel = api;
})(typeof window !== "undefined" ? window : globalThis);
