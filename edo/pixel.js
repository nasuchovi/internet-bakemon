/* =========================================================
   ◯万分の1（江戸版） ― ドット絵の情景（浮世絵の藍・弁柄・生成りに寄せた）
   128×64 の論理ピクセルに、住まい・本人・家族・出来事を描く。
   長屋・商家・百姓家・武家屋敷・城下町・宿場・寺社・浜・廓・芝居小屋など。
   絵はすべてこのゲーム用にコードで描いた想像図。
========================================================= */
(function (root) {
"use strict";

const W = 128, H = 64, GROUND = 46, FEET = 60;
const ENG = () => root.Edo;

/* ---------- 人物のテンプレート ---------- */
// . 透明  h 髪  s 肌  c 衣  e 帯・差し色  k 笠・烏帽子・簪  p 袴  f 足  y おくるみ  w 刀
const T = {
  mBuke: [
    "...h...",
    "..hhh..",
    "..sss..",
    "..sss..",
    "ccccccc",
    ".ccecc.",
    "s.cec.s",
    "..ccc..",
    ".ppppp.",
    ".ppppp.",
    ".pp.pp.",
    ".pp.pp.",
    ".ff.ff."
  ],
  fYujo: [
    "k.hhh.k",
    ".hhhhh.",
    "khhhhhk",
    ".hsssh.",
    "..sss..",
    ".ccccc.",
    "ccceccc",
    "cceeecc",
    "ccceccc",
    "ccccccc",
    "ccccccc",
    "ccccccc",
    "eeeeeee"
  ],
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

const SKIN = "#ecc9a2", SKIN_D = "#c89c74", HAIR = "#15120f", GRAY = "#d8d4cc";
const AI = "#1f3a63", AI2 = "#4a6a94", BENI = "#9a3c1f", KINARI = "#f4eedf", SUMI = "#1b1a18";

/* 公家の袍の色：四位以上は黒、五位は緋（平安中期以来の慣行に合わせる） */
function rankColor(rank) {
  if (rank >= 12) return "#262321";
  if (rank >= 9) return "#c2493a";
  return "#3f6a3c";
}

function palette(p) {
  // p: {st, sex, rank, year, elder, tid}
  const hair = p.elder ? GRAY : HAIR, m = p.sex === "m";
  let c = "#8f8a72", e = "#5d6b3c", pa = "#5a5448", k = "#2a2420";
  switch (p.st) {
    case "hyakusho": c = m ? "#6e7f8f" : "#7c6f5a"; e = "#3a3428"; break;
    case "chonin": c = m ? AI : "#6a4a6a"; e = m ? "#c9b48c" : BENI; break;
    case "shokunin": c = "#2f4560"; e = KINARI; break;
    case "gyomin": c = "#5f7c8a"; e = "#2e3a40"; break;
    case "bushi": if (m) { c = "#2a2e3a"; e = KINARI; pa = "#4a4a5a"; } else { c = "#5a3a48"; e = "#c9a64a"; } break;
    case "ashigaru": c = "#3e3a34"; e = BENI; pa = "#3e3a34"; k = "#2a2420"; break;
    case "ronin": c = "#4a4a52"; e = "#7a7468"; pa = "#5a5a60"; break;
    case "kuge": if (m) { c = rankColor(p.rank); e = "#e8e4d8"; pa = "#5a4a6a"; } else { c = "#7a3a48"; e = "#c9a64a"; } break;
    case "shinshoku": c = m ? "#ece6d6" : "#ece6d6"; e = m ? "#8a7a5a" : BENI; pa = m ? "#6a5a8a" : BENI; k = SUMI; break;
    case "geino": c = m ? "#3a3a3a" : "#8a3a4a"; e = "#d8c27a"; break;
    case "kawata": c = "#7a6a50"; e = "#4e4232"; break;
    case "mushuku": c = "#8a8070"; e = "#5d5a52"; break;
    case "yujo": c = "#b0303a"; e = "#d8b04a"; k = "#d8b04a"; break;
    case "so": c = "#2e2d2b"; e = "#7d5d1c"; break;
  }
  return { h: hair, s: SKIN, c, e, k, p: pa, f: SKIN_D, y: "#e9e1cf", w: "#2a2420" };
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

// 人物を描いて、幅を返す。feet は足元のy
function person(ctx, x, feet, p) {
  const pal = palette(p), m = p.sex === "m";
  let rows;
  if (p.age < 2) rows = T.baby;
  else if (p.age < 12) rows = m ? T.child : T.childF;
  else if (p.st === "so") rows = T.monk;
  else if (p.st === "yujo") rows = T.fYujo;
  else if (p.st === "kuge" && m) rows = T.mNoble;
  else if ((p.st === "kuge" || (p.st === "bushi" && p.rich)) && !m) rows = T.fNoble;
  else if (p.st === "shinshoku" && m) rows = T.mNoble;
  else if (["bushi", "ronin"].includes(p.st) && m) rows = T.mBuke;
  else if (p.st === "ashigaru" && m) rows = withHat(T.mCommon);
  else if ((p.st === "gyomin" || p.st === "hyakusho") && m && p.hat) rows = withHat(T.mCommon);
  else rows = m ? T.mCommon : T.fCommon;
  const w = rows[0].length, h = rows.length;
  const top = feet - h + 1 + (p.elder ? 1 : 0);
  sprite(ctx, rows, x, top, pal);
  if (p.elder && p.age >= 12) { ctx.fillStyle = "#6b5236"; ctx.fillRect(x - 1, top + 5, 1, h - 5); }
  // 二本差し（武士・浪人）と、足軽の一本差し
  if (p.age >= 15 && m && ["bushi", "ronin", "ashigaru"].includes(p.st)) {
    ctx.fillStyle = "#2a2420";
    const n = p.st === "ashigaru" ? 1 : 2;
    for (let j = 0; j < n; j++) for (let i = 0; i < 6 - j; i++) ctx.fillRect(x + w - 2 + i, top + 6 + j * 2 - Math.floor(i / 2), 1, 1);
  }
  // 女の髪の簪・櫛（町の女）
  if (!m && p.age >= 15 && ["chonin", "geino"].includes(p.st)) { ctx.fillStyle = "#c9a64a"; ctx.fillRect(x + 5, top, 1, 1); }
  return { w, h, top };
}
function withHat(rows) {
  const r = rows.slice();
  r[0] = ".kkkkk.";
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
  let bands = ["#c9d6e0", "#dfe6e6", "#efeee6"];
  if (fx.dead) bands = ["#a9a7a2", "#c4bfb3", "#ddd5c0"];
  else if (fx.epi) bands = ["#b8b2c4", "#c8c2cc", "#d6d0d0"];
  else if (fx.famine) bands = ["#e0d6b4", "#e6ddbd", "#ece4c8"];
  else if (fx.rain || fx.snow) bands = ["#a9b4ba", "#bcc4c6", "#cbd0cc"];
  else if (fx.fire || fx.war) bands = ["#c9a08c", "#d8b8a2", "#e4d0bc"];
  else if (fx.fest) bands = ["#2a3a5c", "#3e4e70", "#5a6680"];
  rect(ctx, 0, 0, W, 16, bands[0]);
  rect(ctx, 0, 16, W, 14, bands[1]);
  rect(ctx, 0, 30, W, GROUND - 30, bands[2]);
  // 浮世絵の空のぼかし（上端の藍）
  if (!fx.dead && !fx.fest) rect(ctx, 0, 0, W, 3, fx.fire || fx.war ? "#8a4a32" : AI2);
  if (fx.famine && !fx.dead) { rect(ctx, 104, 6, 7, 7, "#f2d27a"); rect(ctx, 103, 8, 9, 3, "#f2d27a"); }
  if (fx.fest && !fx.dead) { // 花火・提灯
    const t = fx.t || 0;
    for (let i = 0; i < 3; i++) { const cx = 30 + i * 34, cy = 8 + (i % 2) * 5, r = 2 + ((Math.floor(t / 200) + i) % 4); ctx.fillStyle = i % 2 ? "#f2d27a" : "#e8a0a0"; for (let a = 0; a < 8; a++) ctx.fillRect(cx + Math.round(Math.cos(a * 0.785) * r), cy + Math.round(Math.sin(a * 0.785) * r), 1, 1); }
  }
}

// 遠景：富士（江戸・関東・東海）か、山並み
function mountains(ctx, region, fx) {
  const far = fx.snow ? "#c8ccd0" : "#9fb0bc", near = fx.snow ? "#dfe2e2" : "#7f867a";
  if (["edo", "kanto", "tokai"].includes(region)) {
    tri(ctx, 96, 12, 26, GROUND, far);
    tri(ctx, 96, 12, 7, 18, "#f4f4f2");
    rect(ctx, 93, 12, 7, 1, "#f4f4f2");
    if (region !== "edo") tri(ctx, 30, 26, 30, GROUND, near);
  } else {
    const big = region === "tohoku" || region === "hokuriku" || region === "kyushu";
    tri(ctx, 22, big ? 14 : 22, 30, GROUND, far);
    tri(ctx, 92, big ? 10 : 20, 38, GROUND, far);
    tri(ctx, 60, big ? 20 : 27, 26, GROUND, near);
    if (region === "tohoku" || fx.snow) { tri(ctx, 92, big ? 10 : 20, 6, (big ? 10 : 20) + 5, "#f4f4f2"); tri(ctx, 22, big ? 14 : 22, 5, (big ? 14 : 22) + 4, "#f4f4f2"); }
  }
  if (fx.erupt) {
    const t = fx.t;
    for (let i = 0; i < 9; i++) { const yy = 9 - i * 1.2; rect(ctx, 92 + Math.round(Math.sin(t / 300 + i) * 2) - i % 3, Math.max(0, yy), 4 + (i % 3), 2, i < 2 ? "#d0562c" : "#6e6a66"); }
  }
}
// 町の遠景：屋根の連なりと、城下なら天守
function townscape(ctx, castle) {
  for (let i = 0; i < 9; i++) { const x = i * 15 - 3; tri(ctx, x + 7, GROUND - 17 - (i % 3), 9, GROUND - 11, "#7d8590"); rect(ctx, x, GROUND - 11, 15, 2, "#9aa0a6"); }
  if (castle) {
    rect(ctx, 84, GROUND - 16, 30, 6, "#c4c0b4"); // 石垣
    for (let x = 85; x < 114; x += 4) rect(ctx, x, GROUND - 13, 2, 1, "#a09a8c");
    rect(ctx, 90, GROUND - 26, 18, 10, "#f0ede4"); tri(ctx, 99, GROUND - 31, 13, GROUND - 26, "#3a4048");
    rect(ctx, 93, GROUND - 35, 12, 4, "#f0ede4"); tri(ctx, 99, GROUND - 39, 9, GROUND - 35, "#3a4048");
    rect(ctx, 97, GROUND - 40, 4, 1, "#c9a64a");
    rect(ctx, 94, GROUND - 22, 2, 2, SUMI); rect(ctx, 102, GROUND - 22, 2, 2, SUMI);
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

function kura(ctx, x) {
  for (let i = 0; i < 4; i++) rect(ctx, x + 1 + i * 3, GROUND - 4, 1, 4, "#5a3e26");
  rect(ctx, x, GROUND - 13, 12, 9, "#9a7a52");
  for (let i = 0; i < 12; i += 3) rect(ctx, x + i, GROUND - 13, 1, 9, "#7a5c3c");
  tri(ctx, x + 6, GROUND - 20, 8, GROUND - 13, "#8d7444");
  rect(ctx, x + 4, GROUND - 10, 4, 5, "#4a3220");
}
// 板塀・柴垣
function fence(ctx, x0, x1, c) { for (let x = x0; x < x1; x += 2) rect(ctx, x, GROUND - 5, 1, 5, c || "#6b5236"); rect(ctx, x0, GROUND - 4, x1 - x0, 1, c || "#6b5236"); }
function fence(ctx, x0, x1, c) { for (let x = x0; x < x1; x += 2) rect(ctx, x, GROUND - 5, 1, 5, c || "#6b5236"); rect(ctx, x0, GROUND - 4, x1 - x0, 1, c || "#6b5236"); }
function poorHut(ctx, x) {
  tri(ctx, x + 10, GROUND - 15, 13, GROUND, "#8f7a4c");
  rect(ctx, x + 8, GROUND - 5, 5, 5, "#2e2218");
  // 屋根の傷み
  rect(ctx, x + 4, GROUND - 6, 2, 1, "#6e5c38"); rect(ctx, x + 15, GROUND - 9, 2, 1, "#6e5c38"); rect(ctx, x + 11, GROUND - 12, 1, 1, "#6e5c38");
  // 鍬
  rect(ctx, x + 26, GROUND - 9, 1, 9, "#6b4a2a"); rect(ctx, x + 24, GROUND - 1, 4, 1, "#8a8a86");
}
/* ---------- 江戸の住まい ---------- */
// 裏長屋：割長屋の戸口が並び、路地に井戸と木戸
function nagaya(ctx, sign) {
  rect(ctx, 0, GROUND - 13, 96, 13, "#a8936c");
  rect(ctx, 0, GROUND - 16, 96, 3, "#4a4e56");
  for (let i = 0; i < 6; i++) {
    const x = 2 + i * 16;
    rect(ctx, x, GROUND - 10, 6, 10, "#e8e0c8"); // 腰高障子
    rect(ctx, x, GROUND - 6, 6, 1, "#8a7a5a"); rect(ctx, x + 3, GROUND - 10, 1, 10, "#8a7a5a");
    rect(ctx, x + 8, GROUND - 9, 5, 4, "#5a4a36");
    rect(ctx, x + 14, GROUND - 13, 1, 13, "#6b5236");
  }
  // どぶ板
  rect(ctx, 0, GROUND + 1, 96, 2, "#7a6a50"); for (let x = 1; x < 96; x += 5) rect(ctx, x, GROUND + 1, 1, 2, "#5a4a36");
  // 井戸
  rect(ctx, 104, GROUND - 6, 10, 6, "#7a6a50"); rect(ctx, 103, GROUND - 7, 12, 1, "#5a4a36");
  rect(ctx, 104, GROUND - 15, 1, 8, "#5a4a36"); rect(ctx, 113, GROUND - 15, 1, 8, "#5a4a36"); rect(ctx, 103, GROUND - 16, 12, 1, "#3a3834");
  if (sign) { rect(ctx, 34, GROUND - 22, 14, 5, KINARI); rect(ctx, 36, GROUND - 21, 10, 1, SUMI); rect(ctx, 36, GROUND - 19, 7, 1, SUMI); rect(ctx, 40, GROUND - 17, 1, 1, "#6b5236"); }
}
// 商家：二階建ての店、暖簾、看板。大店は土蔵造り
function shoka(ctx, lv) {
  const w = lv === 2 ? 70 : 48;
  rect(ctx, 0, GROUND - 26, w, 26, lv === 2 ? "#2e2d2b" : "#7a6248");
  rect(ctx, 0, GROUND - 28, w + 2, 2, "#3a3834"); rect(ctx, 0, GROUND - 15, w + 2, 2, "#3a3834");
  for (let x = 4; x < w - 4; x += 3) rect(ctx, x, GROUND - 24, 1, 7, lv === 2 ? "#5a5954" : "#a88d65"); // 二階の格子
  // 暖簾
  for (let i = 0; i < (lv === 2 ? 5 : 3); i++) { const x = 6 + i * 12; rect(ctx, x, GROUND - 13, 10, 7, AI); rect(ctx, x + 4, GROUND - 11, 2, 2, KINARI); }
  rect(ctx, 4, GROUND - 6, w - 8, 6, "#3a2a1c");
  // 看板
  rect(ctx, w + 4, GROUND - 24, 4, 14, KINARI); rect(ctx, w + 5, GROUND - 22, 2, 9, SUMI); rect(ctx, w + 3, GROUND - 25, 6, 1, "#3a3834");
  if (lv === 2) { // 土蔵
    rect(ctx, 104, GROUND - 22, 20, 22, "#efeee9"); rect(ctx, 104, GROUND - 7, 20, 7, "#5b5954");
    for (let y = GROUND - 7; y < GROUND; y += 2) rect(ctx, 104, y, 20, 1, "#efeee9");
    tri(ctx, 114, GROUND - 28, 13, GROUND - 22, SUMI); rect(ctx, 111, GROUND - 17, 6, 5, SUMI);
  }
}
// 宿場：旅籠と街道の松
function shukuba(ctx) {
  rect(ctx, 0, GROUND - 20, 56, 20, "#8a6a4a");
  rect(ctx, 0, GROUND - 22, 58, 2, "#3a3834"); rect(ctx, 0, GROUND - 12, 58, 2, "#3a3834");
  for (let x = 3; x < 54; x += 3) rect(ctx, x, GROUND - 19, 1, 6, "#c8a878");
  for (let i = 0; i < 3; i++) { rect(ctx, 6 + i * 16, GROUND - 10, 2, 3, "#f2d27a"); rect(ctx, 5 + i * 16, GROUND - 11, 4, 1, BENI); }
  rect(ctx, 0, GROUND + 2, W, 3, "#c8b88c"); // 街道
  for (const x of [70, 102]) { rect(ctx, x, GROUND - 16, 2, 16, "#5a4030"); rect(ctx, x - 6, GROUND - 22, 14, 3, "#3f6a3c"); rect(ctx, x - 3, GROUND - 25, 10, 3, "#3f6a3c"); }
  rect(ctx, 84, GROUND - 12, 2, 12, "#6b5236"); rect(ctx, 82, GROUND - 14, 6, 2, "#6b5236"); // 一里塚の標
}
// 百姓家：茅葺の大屋根。名主は長屋門と蔵
function noka(ctx, lv) {
  if (lv === 0) { poorHut(ctx, 6); return; }
  const w = lv === 2 ? 36 : 28, x = 4;
  rect(ctx, x, GROUND - 10, w, 10, "#7a5c3c");
  rect(ctx, x + 6, GROUND - 8, 6, 8, "#3a2a1c"); rect(ctx, x + 16, GROUND - 7, 6, 4, "#e8e0c8");
  tri(ctx, x + Math.floor(w / 2), GROUND - 26, Math.floor(w / 2) + 4, GROUND - 10, "#a8915a");
  rect(ctx, x + Math.floor(w / 2) - 3, GROUND - 26, 7, 2, "#6e5c38");
  if (lv === 2) {
    // 長屋門
    rect(ctx, 46, GROUND - 12, 24, 12, "#efeee9"); rect(ctx, 46, GROUND - 14, 24, 2, "#4a4e56"); rect(ctx, 55, GROUND - 9, 6, 9, "#3a2a1c");
    for (let x2 = 47; x2 < 70; x2 += 3) rect(ctx, x2, GROUND - 4, 1, 4, "#8a8a86");
    kura(ctx, 26);
  } else fence(ctx, 34, 48);
}
// 武家屋敷：白い塀と門、松。大身は表門が立派
function bukeYashiki(ctx, lv) {
  rect(ctx, 0, GROUND - 10, 128, 10, "#efeee9");
  rect(ctx, 0, GROUND - 12, 128, 2, "#3a3834");
  for (let x = 0; x < 128; x += 2) rect(ctx, x, GROUND - 3, 1, 3, "#8a8a86");
  const gx = lv === 2 ? 40 : 46, gw = lv === 2 ? 30 : 18;
  rect(ctx, gx, GROUND - 18, gw, 18, lv === 0 ? "#7a6248" : "#4a3a2a");
  tri(ctx, gx + Math.floor(gw / 2), GROUND - 24, Math.floor(gw / 2) + 4, GROUND - 18, "#3a4048");
  rect(ctx, gx + Math.floor(gw / 2) - 4, GROUND - 14, 8, 14, "#2a2018");
  if (lv === 2) { rect(ctx, gx + 2, GROUND - 16, 4, 3, "#8a8a86"); rect(ctx, gx + gw - 6, GROUND - 16, 4, 3, "#8a8a86"); }
  rect(ctx, 14, GROUND - 22, 2, 10, "#5a4030"); rect(ctx, 6, GROUND - 26, 16, 4, "#3f6a3c"); rect(ctx, 9, GROUND - 29, 10, 3, "#3f6a3c");
}
// 足軽の組屋敷：同じ形の小さな家が並ぶ
function kumiYashiki(ctx) {
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 22;
    rect(ctx, x, GROUND - 9, 16, 9, "#8a7458"); tri(ctx, x + 8, GROUND - 16, 10, GROUND - 9, "#4a4e56");
    rect(ctx, x + 6, GROUND - 6, 4, 6, "#3a2a1c");
  }
  fence(ctx, 0, 92, "#5a6a3a");
}
// 公家の屋敷：築地塀と檜皮葺
function kugeYashiki(ctx, lv) {
  rect(ctx, 0, GROUND - 9, 128, 9, lv === 0 ? "#cbbd98" : "#e0d2aa");
  for (let i = 0; i < 4; i++) rect(ctx, 0, GROUND - 8 + i * 2, 128, 1, "#efe6cc");
  rect(ctx, 0, GROUND - 11, 128, 2, "#5c4636");
  rect(ctx, 14, GROUND - 22, 50, 11, "#c9b48c"); for (let i = 0; i < 50; i += 6) rect(ctx, 14 + i, GROUND - 22, 1, 11, "#6b4a2a");
  rect(ctx, 10, GROUND - 26, 58, 4, "#5c4636"); rect(ctx, 16, GROUND - 29, 46, 3, "#6d5442");
  if (lv === 0) { rect(ctx, 30, GROUND - 26, 6, 2, "#c9b48c"); for (let i = 0; i < 40; i += 3) rect(ctx, 70 + i, GROUND - 13 - (i % 4), 1, 4 + (i % 4), "#6f8a48"); }
  if (lv === 2) { rect(ctx, 80, GROUND - 24, 2, 13, "#6b4a2a"); rect(ctx, 74, GROUND - 28, 14, 4, "#3f6a3c"); }
}
// 寺：本堂と鐘楼
function temple(ctx) {
  rect(ctx, 6, GROUND - 12, 40, 12, "#8c5a3a");
  for (let i = 0; i < 40; i += 5) rect(ctx, 6 + i, GROUND - 12, 1, 12, "#5a3622");
  rect(ctx, 2, GROUND - 16, 48, 4, "#3a3834"); tri(ctx, 26, GROUND - 24, 20, GROUND - 16, "#3a3834");
  rect(ctx, 60, GROUND - 14, 1, 14, "#5a3622"); rect(ctx, 70, GROUND - 14, 1, 14, "#5a3622"); rect(ctx, 58, GROUND - 16, 15, 2, "#3a3834");
  rect(ctx, 63, GROUND - 13, 5, 6, "#6a6a5a");
  // 墓所
  for (let i = 0; i < 5; i++) rect(ctx, 84 + i * 8, GROUND - 6 - (i % 2), 3, 6 + (i % 2), "#9a9a90");
}
// 禅寺：方丈と枯山水
function zenji(ctx) {
  rect(ctx, 4, GROUND - 12, 40, 12, "#e4e1d8");
  for (let i = 0; i < 40; i += 6) rect(ctx, 4 + i, GROUND - 12, 1, 12, "#5b5954");
  rect(ctx, 0, GROUND - 16, 48, 4, "#3a3834"); rect(ctx, 6, GROUND - 19, 36, 3, "#3a3834");
  rect(ctx, 48, GROUND, 80, H - GROUND, "#e8e6de");
  for (let y = GROUND + 2; y < H; y += 2) rect(ctx, 50, y, 76, 1, "#cfccc2");
  [[62, 3], [80, 4], [96, 2], [110, 3]].forEach(([x, r]) => { rect(ctx, x - r, GROUND + 3, r * 2, r + 1, "#5b5954"); });
}
// 門徒の寺・道場：大きな屋根の御堂
function dojo(ctx) {
  rect(ctx, 6, GROUND - 11, 46, 11, "#8a7a62");
  tri(ctx, 29, GROUND - 26, 28, GROUND - 11, "#3a3834");
  rect(ctx, 22, GROUND - 8, 14, 8, "#2e2a24"); rect(ctx, 24, GROUND - 7, 10, 4, "#b59a4a");
}
// 神社：鳥居と社殿。御師なら宿の構え
function jinja(ctx, oshi) {
  rect(ctx, 14, GROUND - 18, 2, 18, BENI); rect(ctx, 30, GROUND - 18, 2, 18, BENI);
  rect(ctx, 10, GROUND - 21, 26, 2, SUMI); rect(ctx, 12, GROUND - 16, 22, 1, BENI);
  rect(ctx, 50, GROUND - 12, 26, 12, "#c9b48c"); tri(ctx, 63, GROUND - 22, 17, GROUND - 12, "#5c4636");
  rect(ctx, 55, GROUND - 25, 2, 4, "#5c4636"); rect(ctx, 69, GROUND - 25, 2, 4, "#5c4636");
  rect(ctx, 60, GROUND - 9, 6, 9, "#3a2a1c");
  if (oshi) { rect(ctx, 86, GROUND - 16, 38, 16, "#8a6a4a"); rect(ctx, 84, GROUND - 18, 42, 2, "#3a3834"); for (let i = 0; i < 3; i++) rect(ctx, 90 + i * 12, GROUND - 12, 6, 6, "#e8e0c8"); }
  else { rect(ctx, 100, GROUND - 22, 3, 22, "#5a4030"); rect(ctx, 92, GROUND - 32, 20, 10, "#3f6a3c"); rect(ctx, 95, GROUND - 36, 14, 4, "#3f6a3c"); }
}
// 浜：舟と網干し。網元は大きな舟と蔵
function hama(ctx, fx, lv) {
  rect(ctx, 0, GROUND, W, H - GROUND, "#d8c99c");
  rect(ctx, 70, GROUND - 4, 58, H - GROUND + 4, fx.rain ? "#4f6f86" : "#3f6a94");
  for (let x = 72; x < W; x += 7) rect(ctx, x + Math.round(Math.sin(fx.t / 400 + x) * 1), GROUND - 2 + (x % 3), 3, 1, "#e6eef2");
  if (lv === 0) { poorHut(ctx, 4); return; }
  hut(ctx, 4, lv === 2);
  rect(ctx, 44, GROUND - 12, 1, 12, "#6b4a2a"); rect(ctx, 58, GROUND - 12, 1, 12, "#6b4a2a"); rect(ctx, 44, GROUND - 12, 15, 1, "#6b4a2a");
  for (let x = 45; x < 58; x += 2) for (let y = GROUND - 11; y < GROUND - 3; y += 2) rect(ctx, x, y, 1, 1, "#8a8070");
  rect(ctx, 90, GROUND - 6, lv === 2 ? 28 : 16, 3, "#6b4a2a"); rect(ctx, 92, GROUND - 3, lv === 2 ? 24 : 12, 1, "#4a3220");
  if (lv === 2) { rect(ctx, 103, GROUND - 22, 1, 16, "#5a3e26"); rect(ctx, 97, GROUND - 20, 6, 11, "#e9e4d6"); }
}
// 廓：格子の見世と提灯、大門
function kuruwa(ctx) {
  rect(ctx, 0, GROUND - 24, 92, 24, "#7a2a24");
  rect(ctx, 0, GROUND - 26, 94, 2, "#2a2420"); rect(ctx, 0, GROUND - 14, 94, 2, "#2a2420");
  for (let x = 2; x < 90; x += 2) rect(ctx, x, GROUND - 12, 1, 10, "#2a1a14"); // 格子
  for (let x = 4; x < 90; x += 4) rect(ctx, x, GROUND - 22, 2, 6, "#e8d0a0");
  for (let i = 0; i < 5; i++) { rect(ctx, 8 + i * 18, GROUND - 13, 3, 4, "#f2d27a"); rect(ctx, 9 + i * 18, GROUND - 14, 1, 1, BENI); }
  rect(ctx, 104, GROUND - 22, 3, 22, SUMI); rect(ctx, 120, GROUND - 22, 3, 22, SUMI); rect(ctx, 100, GROUND - 25, 27, 3, SUMI); // 大門
  rect(ctx, 102, GROUND - 4, 24, 4, "#c8b88c");
}
// 芝居小屋：櫓と幟
function shibai(ctx, fx) {
  rect(ctx, 0, GROUND - 22, 80, 22, "#6a4a36");
  rect(ctx, 0, GROUND - 24, 82, 2, SUMI);
  for (let i = 0; i < 8; i++) rect(ctx, 2 + i * 10, GROUND - 20, 9, 8, i % 3 === 0 ? BENI : i % 3 === 1 ? "#e8e0c8" : "#3f6a3c"); // 絵看板
  rect(ctx, 26, GROUND - 32, 28, 8, "#e8e0c8"); for (let i = 0; i < 28; i += 4) rect(ctx, 26 + i, GROUND - 32, 2, 8, SUMI); // 櫓の幕
  rect(ctx, 24, GROUND - 34, 32, 2, SUMI);
  for (let i = 0; i < 4; i++) { const x = 90 + i * 9; rect(ctx, x, GROUND - 24, 1, 24, "#5a4030"); rect(ctx, x + 1, GROUND - 24 + Math.round(Math.sin(((fx && fx.t) || 0) / 300 + i)), 3, 14, i % 2 ? BENI : AI); }
  rect(ctx, 10, GROUND - 8, 60, 8, "#3a2a1c");
}
// 見世物の小屋掛け：筵張り
function koyagake(ctx) {
  rect(ctx, 6, GROUND - 16, 50, 16, "#a8935c");
  for (let x = 6; x < 56; x += 5) rect(ctx, x, GROUND - 16, 1, 16, "#8a7444");
  tri(ctx, 31, GROUND - 24, 28, GROUND - 16, "#8a7444");
  rect(ctx, 20, GROUND - 10, 22, 10, "#3a2a1c");
  rect(ctx, 62, GROUND - 18, 12, 10, KINARI); rect(ctx, 64, GROUND - 16, 8, 6, BENI);
  rect(ctx, 67, GROUND - 8, 1, 8, "#6b5236");
}
// 川べりの村：かわたの村。干し場の竿
function kawaVillage(ctx, fx, hinin) {
  rect(ctx, 0, GROUND + 6, W, H - GROUND - 6, fx.flood ? "#8a9ea6" : "#6f8aa0");
  for (let x = 4; x < W; x += 9) rect(ctx, x + Math.round(Math.sin((fx.t || 0) / 400 + x)), GROUND + 9 + (x % 3), 3, 1, "#d6dee0");
  rect(ctx, 0, GROUND, W, 6, "#bdb8a8");
  if (hinin) { poorHut(ctx, 8); rect(ctx, 44, GROUND - 4, 14, 4, "#a8935c"); return; }
  hut(ctx, 4, false); hut(ctx, 34, false);
  rect(ctx, 70, GROUND - 14, 1, 14, "#6b4a2a"); rect(ctx, 96, GROUND - 14, 1, 14, "#6b4a2a"); rect(ctx, 70, GROUND - 14, 27, 1, "#6b4a2a");
  for (let i = 0; i < 4; i++) rect(ctx, 73 + i * 6, GROUND - 13, 4, 6, "#b08a5a");
}
// 橋の下：無宿の寝床
function hashi(ctx, fx) {
  rect(ctx, 0, GROUND + 6, W, H - GROUND - 6, "#6f8aa0");
  rect(ctx, 0, GROUND, W, 6, "#bdb8a8");
  // 反り橋
  for (let x = 0; x < W; x++) { const y = GROUND - 14 - Math.round(6 * Math.sin(Math.PI * x / W)); rect(ctx, x, y, 1, 3, "#7a5a3a"); if (x % 8 === 0) rect(ctx, x, y - 4, 1, 4, "#5a4030"); }
  rect(ctx, 0, GROUND - 22, 1, 1, "#5a4030");
  for (const x of [30, 64, 98]) rect(ctx, x, GROUND - 16, 2, 22, "#5a4030");
  rect(ctx, 40, GROUND - 2, 14, 2, "#a8935c");
}

/* 暮らし向き（rich / mid / poor）。生まれの暮らし向きを基準に、いまの財で上下する */
const RICH = ["shoya", "oodana", "iemochi", "oyakata", "amimoto", "joshi", "hatamoto", "sekke", "shake", "yakusha"], POOR = ["mizunomi", "tanagari", "joka", "tema", "amiko", "chugen", "nagaya", "hinin", "misemono", "jige"];
function lot(s) {
  const Hh = ENG(), sc = (Hh && Hh.STATUS && Hh.STATUS[s.st] && Hh.STATUS[s.st].sc) || 1;
  const tid = s.tier && s.st === s.birthStatus ? s.tier.id : null;
  let lv = RICH.includes(tid) ? 2 : POOR.includes(tid) ? 0 : 1;
  const L = s.flags && s.flags.L ? s.flags.L : 0;
  if (s.flags && (s.flags.noren || s.flags.iemochi)) lv = Math.max(lv, 1);
  if (s.wealth >= 14 * Math.max(1, sc)) lv = Math.max(lv, 2);
  else if (s.wealth >= 6 * Math.max(1, sc) && lv === 0) lv = 1;
  if (s.flags && s.flags.house) lv = Math.min(2, lv + 1);
  if (s.wealth < -2 * Math.max(1, sc)) lv = 0;
  return lv + 0 * L;
}

/* ---------- 出来事の演出 ---------- */
function overlays(ctx, fx) {
  const t = fx.t;
  if (fx.rain || fx.flood) { ctx.fillStyle = "rgba(90,110,125,.55)"; for (let i = 0; i < 40; i++) { const x = (i * 37 + Math.floor(t / 40)) % W, y = (i * 23 + Math.floor(t / 25)) % H; ctx.fillRect(x, y, 1, 3); } }
  if (fx.snow) { ctx.fillStyle = "#ffffff"; for (let i = 0; i < 34; i++) { const x = (i * 41 + Math.floor(Math.sin(t / 600 + i) * 3)) % W, y = (i * 19 + Math.floor(t / 90)) % H; ctx.fillRect(x, y, 1, 1); } }
  if (fx.fire) { for (let i = 0; i < 10; i++) { const h = 4 + ((i * 7 + Math.floor(t / 120)) % 6); ctx.fillStyle = i % 2 ? "#e0702c" : "#f2b23c"; ctx.fillRect(8 + i * 4, GROUND - 14 - h, 3, h); } }
  if (fx.epi) { ctx.fillStyle = "rgba(120,90,150,.45)"; for (let i = 0; i < 26; i++) { const x = (i * 29 + Math.floor(t / 70)) % W, y = 10 + (i * 13 + Math.floor(Math.sin(t / 500 + i) * 4)) % 40; ctx.fillRect(x, y, 2, 1); } }
  if (fx.war) { for (let i = 0; i < 4; i++) { const x = 100 + i * 6; rect(ctx, x, GROUND - 18, 1, 18, "#5a4030"); rect(ctx, x + 1, GROUND - 18, 4, 5, i % 2 ? "#e9e4d6" : AI); } ctx.fillStyle = "#3a2a1c"; for (let i = 0; i < 5; i++) { const x = (Math.floor(t / 30) + i * 25) % W; ctx.fillRect(x, 8 + i * 5, 5, 1); } }
  if (fx.fest) { ctx.fillStyle = "#a6852c"; for (let i = 0; i < 6; i++) { const y = 18 + ((i * 9 + Math.floor(t / 150)) % 14); ctx.fillRect(96 + i * 5, y, 2, 2); } rect(ctx, 112, FEET - 8, 6, 6, "#8c5a3a"); rect(ctx, 113, FEET - 7, 4, 4, "#e9e4d6"); }
  if (fx.birth) { ctx.fillStyle = "#e8b0b8"; for (let i = 0; i < 5; i++) { const x = 40 + i * 9 + Math.round(Math.sin(t / 300 + i) * 2), y = 14 + ((i * 5 + Math.floor(t / 200)) % 10); ctx.fillRect(x, y, 2, 2); } }
}

/* ---------- 全体 ---------- */
const CITY_KINDS = ["nagaya", "shoka", "kuruwa", "shibai", "koyagake", "kuge", "buke", "kumi", "hashi"];
function homeKind(s) {
  const tid = s.tier && s.st === s.birthStatus ? s.tier.id : null, f = s.flags || {};
  if (s.st === "so") return f.sect === "zen" || f.sect === "obaku" ? "zenji" : f.sect === "shin" ? "dojo" : "temple";
  if (s.st === "yujo") return "kuruwa";
  if (s.st === "mushuku") return "hashi";
  if (s.sex === "f" && f.oku) return "buke";
  if (s.st === "bushi") return "buke";
  if (s.st === "ashigaru") return "kumi";
  if (s.st === "ronin") return "nagaya";
  if (s.st === "kuge") return "kuge";
  if (s.st === "shinshoku") { const k = f.shinKind || tid; return k === "monto" ? "dojo" : k === "oshi" ? "oshi" : "jinja"; }
  if (s.st === "geino") { const k = f.geinoKind || tid; return k === "misemono" ? (s.region === "tokai" || s.region === "kanto" ? "shukuba" : "koyagake") : "shibai"; }
  if (s.st === "kawata") return (f.kawaKind || tid) === "hinin" ? "hinin" : "kawata";
  if (s.st === "gyomin") return "hama";
  if (s.st === "chonin") {
    if (f.hoko || f.noren || tid === "oodana" || tid === "iemochi" || tid === "omote") return "shoka";
    if (s.region === "tokai" && !s.flags.joka) return "shukuba";
    return "nagaya";
  }
  if (s.st === "shokunin") return tid === "oyakata" || f.L_shokunin >= 2 ? "shoka" : "nagaya";
  return "noka";
}

function draw(ctx, s, fx) {
  fx = fx || {};
  fx.t = fx.t || 0;
  ctx.save();
  if (fx.quake) ctx.translate(Math.round(Math.sin(fx.t / 30) * 1), 0);
  sky(ctx, fx);
  const kind = homeKind(s);
  let lv = lot(s);
  const f = s.flags || {};
  if (kind === "shoka" && f.hoko && lv < 1) lv = 1; // 奉公先の店
  const city = CITY_KINDS.includes(kind) && s.region !== "tohoku";
  const castle = kind === "buke" || kind === "kumi" || (f.joka && city) || (s.st === "bushi");
  if (city) { if (["edo"].includes(s.region)) mountains(ctx, "edo", fx); townscape(ctx, castle); }
  else mountains(ctx, s.region, fx);
  if (kind === "hama") hama(ctx, fx, lv);
  else if (kind === "kawata" || kind === "hinin") kawaVillage(ctx, fx, kind === "hinin");
  else if (kind === "hashi") hashi(ctx, fx);
  else ground(ctx, kind === "noka" ? "paddy" : "plain", fx);
  if (kind === "noka") noka(ctx, lv);
  else if (kind === "nagaya") nagaya(ctx, s.st === "ronin" && (f.L_ronin >= 1 || (s.tier && s.tier.id === "shisho")));
  else if (kind === "shoka") shoka(ctx, lv === 0 ? 1 : lv);
  else if (kind === "shukuba") shukuba(ctx);
  else if (kind === "buke") bukeYashiki(ctx, lv);
  else if (kind === "kumi") kumiYashiki(ctx);
  else if (kind === "kuge") kugeYashiki(ctx, lv);
  else if (kind === "temple") temple(ctx);
  else if (kind === "zenji") zenji(ctx);
  else if (kind === "dojo") dojo(ctx);
  else if (kind === "jinja" || kind === "oshi") jinja(ctx, kind === "oshi");
  else if (kind === "kuruwa") kuruwa(ctx);
  else if (kind === "shibai") shibai(ctx, fx);
  else if (kind === "koyagake") koyagake(ctx);

  // 墓（先立った家族）
  let gx = 2;
  const graves = (f.spouseDeaths || 0) + s.children.filter(c => !c.alive).length + (f.kinDeaths || 0);
  for (let i = 0; i < Math.min(graves, 7); i++) { grave(ctx, gx, true); gx += 5; }
  if (kind === "noka" && lv >= 1 && f.ox) horse(ctx, 36);

  // 家族
  const age = fx.age != null ? fx.age : s.age;
  const year = fx.year != null ? fx.year : s.year;
  const rich = lv === 2;
  const baseP = { st: s.st, rank: s.rank, year, rich, hat: kind === "noka" || kind === "hama" };
  const Hh = ENG();
  const elders = (Hh && Hh.kinAtHome ? Hh.kinAtHome(s) : []).slice().sort((a, b) => (a.side ? 0 : 1) - (b.side ? 0 : 1)).slice(0, 4);
  let x = elders.length ? Math.max(24, 52 - elders.length * 10) : 52;
  for (const k of elders) {
    const kst = ["so", "yujo", "mushuku"].includes(k.st) ? "hyakusho" : k.st;
    const kp = person(ctx, x, FEET, { st: kst, rank: kst === "kuge" ? 12 : 0, year, sex: k.sex, age: Math.max(18, k.age), elder: k.age >= 55, rich });
    x += kp.w + 2;
  }
  if (fx.dead) {
    grave(ctx, x - 2, false);
  } else {
    const me = person(ctx, x, FEET, Object.assign({}, baseP, { age, sex: s.sex, elder: age >= 55 }));
    if (Math.floor(fx.t / 500) % 2 === 0) { ctx.fillStyle = BENI; ctx.fillRect(x + Math.floor(me.w / 2) - 1, me.top - 4, 3, 1); ctx.fillRect(x + Math.floor(me.w / 2), me.top - 3, 1, 1); }
    x += me.w + 2;
  }
  if (fx.dead) x += 12;
  if (s.married && s.spouseAlive && s.st !== "so" && s.st !== "yujo") {
    const spSt = s.st === "mushuku" ? "hyakusho" : s.st === "ronin" && s.sex === "m" ? "chonin" : s.st;
    const sp = person(ctx, x, FEET, { st: spSt, rank: Math.max(0, s.rank - 1), year, sex: s.sex === "m" ? "f" : "m", age: Math.max(16, age), elder: age >= 55, rich });
    x += sp.w + 3;
  }
  const kids = s.children.filter(c => c.alive && !c.out).slice(-7);
  for (const c of kids) {
    const ca = year - c.y;
    if (ca < 0) continue;
    const st = ["so", "yujo", "mushuku"].includes(s.st) ? "hyakusho" : s.st;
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
    fire: /火事|大火|焼け落ち|丸焼け|焼け出され|火が出/.test(t),
    epi: /疫病|疱瘡|麻疹|はしか|コロリ|コレラ|流行り風邪|はやり/.test(t),
    famine: /飢饉|飢え|日照り|ウンカ|凶作|不作/.test(t),
    flood: /洪水|あふれ|堤が切れ|水が出/.test(t),
    rain: /長雨|嵐|大風|暴風/.test(t),
    snow: /大雪|雪が降/.test(t),
    quake: /地震|噴火|津波|焼け砂/.test(t),
    erupt: /噴火|焼け砂|灰が降/.test(t),
    war: /合戦|戦い|戦が|戦に|一揆|打ちこわし|討ち入り|の乱|強訴/.test(t),
    fest: /祭|踊り|花火|芝居|ええじゃないか|おかげ参り/.test(t),
    birth: /人目の子（/.test(t)
  };
}

const api = { draw, fxFromLogs, W, H, rankColor, homeKind };
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.EdoPixel = api;
})(typeof window !== "undefined" ? window : globalThis);
