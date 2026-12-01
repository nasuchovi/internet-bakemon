/* =========================================================
   570万分の1 ― 鎌倉時代に生まれたら
   人生エンジン（DOM非依存。ブラウザでも node でも動く）
   平安版（heian/engine.js）の仕組みを受け継ぎ、鎌倉時代の中身に差し替えたもの
   ※確率・数値は史料・研究をもとにゲーム用に丸めた推定値
========================================================= */
(function (root) {
"use strict";

const R = () => Math.random();
const pick = (a) => a[Math.floor(R() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + R() * (b - a);
function wpick(list) {
  let t = 0;
  for (const x of list) t += x.w;
  let r = R() * t;
  for (const x of list) { if ((r -= x.w) < 0) return x; }
  return list[list.length - 1];
}
function shuffle(a) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/* ---------------- 元号 ---------------- */
/* ---------------- 元号 ---------------- */
// 南北朝の分立（1336〜）のあとは、京と鎌倉で使われた北朝の元号で数える。1331〜1333 は元弘とする
const ERAS = [
  // 前の時代に生まれた跡取り（家を継ぐ）のための元号。平安版の表と同じ
  [1004,"寛弘"],[1012,"長和"],[1017,"寛仁"],[1021,"治安"],[1024,"万寿"],[1028,"長元"],[1037,"長暦"],[1040,"長久"],[1044,"寛徳"],[1046,"永承"],[1053,"天喜"],[1058,"康平"],[1065,"治暦"],[1069,"延久"],[1074,"承保"],[1077,"承暦"],[1081,"永保"],[1084,"応徳"],[1087,"寛治"],[1094,"嘉保"],[1096,"永長"],[1097,"承徳"],[1099,"康和"],[1104,"長治"],[1106,"嘉承"],[1108,"天仁"],[1110,"天永"],[1113,"永久"],[1118,"元永"],[1120,"保安"],[1124,"天治"],[1126,"大治"],[1131,"天承"],[1132,"長承"],[1135,"保延"],[1141,"永治"],[1142,"康治"],[1144,"天養"],[1145,"久安"],[1151,"仁平"],[1154,"久寿"],[1156,"保元"],[1159,"平治"],[1160,"永暦"],[1161,"応保"],[1163,"長寛"],[1165,"永万"],[1166,"仁安"],[1169,"嘉応"],[1171,"承安"],
  [1175,"安元"],[1177,"治承"],[1181,"養和"],[1182,"寿永"],[1184,"元暦"],[1185,"文治"],[1190,"建久"],
  [1199,"正治"],[1201,"建仁"],[1204,"元久"],[1206,"建永"],[1207,"承元"],[1211,"建暦"],[1213,"建保"],
  [1219,"承久"],[1222,"貞応"],[1224,"元仁"],[1225,"嘉禄"],[1227,"安貞"],[1229,"寛喜"],[1232,"貞永"],
  [1233,"天福"],[1234,"文暦"],[1235,"嘉禎"],[1238,"暦仁"],[1239,"延応"],[1240,"仁治"],[1243,"寛元"],
  [1247,"宝治"],[1249,"建長"],[1256,"康元"],[1257,"正嘉"],[1259,"正元"],[1260,"文応"],[1261,"弘長"],
  [1264,"文永"],[1275,"建治"],[1278,"弘安"],[1288,"正応"],[1293,"永仁"],[1299,"正安"],[1302,"乾元"],
  [1303,"嘉元"],[1306,"徳治"],[1308,"延慶"],[1311,"応長"],[1312,"正和"],[1317,"文保"],[1319,"元応"],
  [1321,"元亨"],[1324,"正中"],[1326,"嘉暦"],[1329,"元徳"],[1331,"元弘"],[1334,"建武"],[1338,"暦応"],
  [1342,"康永"],[1345,"貞和"],[1350,"観応"],[1352,"文和"],[1356,"延文"],[1361,"康安"],[1362,"貞治"],
  [1368,"応安"],[1375,"永和"],[1379,"康暦"],[1381,"永徳"],[1384,"至徳"],[1387,"嘉慶"],[1389,"康応"],
  [1390,"明徳"],[1394,"応永"]
];
const KN = ["","一","二","三","四","五","六","七","八","九"];
function kanjiNum(n) {
  n = Math.floor(n);
  if (n < 10) return KN[n];
  if (n >= 100) { // 百・千の位まで（例：百九、千二百）
    const th = Math.floor(n / 1000), h = Math.floor(n % 1000 / 100), r = n % 100;
    return (th ? (th === 1 ? "" : KN[th]) + "千" : "") + (h ? (h === 1 ? "" : KN[h]) + "百" : "") + (r ? kanjiNum(r) : "");
  }
  const t = Math.floor(n / 10), o = n % 10;
  return (t === 1 ? "" : KN[t]) + "十" + KN[o];
}
function kazoe(n) { return n < 10 ? kanjiNum(n) + "つ" : n + "歳"; }
function wareki(y) {
  let e = ERAS[0];
  for (const x of ERAS) { if (x[0] <= y) e = x; else break; }
  const n = y - e[0] + 1;
  return e[1] + (n === 1 ? "元" : kanjiNum(n)) + "年";
}

/* ---------------- 地域 ---------------- */
/* ---------------- 地域 ---------------- */
const REGION = {
  kyo: "京", kamakura: "鎌倉", kinai: "畿内", togoku: "東国", saigoku: "西国", kyushu: "鎮西（九州）", michinoku: "奥州（陸奥・出羽）"
};
const RURAL_REGIONS = [
  { k: "kinai", w: 18 }, { k: "togoku", w: 30 }, { k: "saigoku", w: 27 }, { k: "kyushu", w: 13 }, { k: "michinoku", w: 12 }
];
const CITY_REGIONS = [{ k: "kyo", w: 10 }, { k: "kamakura", w: 6 }]; // Farris の推計の前提（平安京10万人・鎌倉6万人）

// 生まれた国。京までの行程は、律令の『延喜式』巻24 主計上の定め（上りの日数）を引く。鎌倉時代の実際の旅の例は『海道記』『十六夜日記』
// 相模は鎌倉のある国。行程の定めは確かめられなかったので、日数は書かない
const KUNI = {
  togoku: [{ n: "武蔵", up: 29, dn: 15 }, { n: "上総", up: 30, dn: 15 }, { n: "下総", up: 30, dn: 15 }, { n: "常陸", up: 30, dn: 15 }, { n: "相模", near: true, kama: true }],
  michinoku: [{ n: "陸奥", up: 50, dn: 25 }],
  saigoku: [{ n: "備中", up: 9, dn: 5, sea: 12 }, { n: "備後", up: 11, dn: 6, sea: 15 }, { n: "阿波", up: 9, dn: 5, sea: 11 }, { n: "石見", up: 29, dn: 15 }, { n: "土佐", up: 35, dn: 18, sea: 25 }],
  kyushu: [{ n: "筑前", up: 27, dn: 14, sea: 30, dazai: true }],
  kinai: [{ n: "畿内", up: 0, dn: 0, near: true }]
};
const KUNI_SRC = "『延喜式』巻24 主計上（諸国から都への行程。武蔵 上29日・下15日、上総・下総・常陸 上30日・下15日、陸奥 上50日・下25日、備中 上9日・下5日・海路12日、備後 上11日・下6日・海路15日、阿波 上9日・下5日・海路11日、石見 上29日・下15日、土佐 上35日・下18日・海路25日、大宰府 上27日・下14日・海路30日）／『海道記』（貞応2年4月4日に京を出て、17日に鎌倉に着く）";
function kuniOf(s) { return s.birthKuni || null; }
// 都までの道のりの一文
// 京・鎌倉までの道のりの一文
function michiText(k) {
  if (!k) return "";
  if (k.kama) return "相模の村なので、鎌倉はすぐそこです。京までは、さらに十日あまりかかります。";
  if (k.near) return "畿内の村なので、京はすぐそこです。";
  if (k.dazai) return "大宰府から京までは、律令の『延喜式』の定めで上り" + kanjiNum(k.up) + "日。海路なら" + kanjiNum(k.sea) + "日です。";
  return k.n + "から京までは、律令の『延喜式』の定めでは上り" + kanjiNum(k.up) + "日の道のりです。";
}
// 年貢と公事（荘園・公領の百姓の負担）
function choText(k) {
  return pick([
    "今年も年貢を納めました。年貢のほかに、公事と夫役もかかります。",
    "年貢の米を俵に詰めて、荘園の預所に納めました。地頭の取り分は、その前に引かれています。",
    "公事として、薪と炭を納めました。夫役として、荘園の倉の修理にも出ました。"
  ]);
}
function choSrc(k) { return "Wikipedia「年貢」（鎌倉時代、年貢のほかに公事・地子などの貢納が行われ、代銭納も見られた）"; }
/* ---------------- 身分 ---------------- */
// p: 生まれる確率（推定）。income/upkeep: 年あたりの財（石換算・ゲーム単位）
/* ---------------- 身分 ---------------- */
// p: 生まれる確率（推定）。income/upkeep: 年あたりの財（石換算・ゲーム単位）
// 比率の手がかり：Farris の1280年の推計（570万〜620万人。都市人口を20万人＝平安京10万・鎌倉6万と仮定）、
// 建治元年（1275）「六条若宮造営注文」の御家人469名（全国を網羅したものではない）など。いずれもゲーム用の丸めた推定
const STATUS = {
  kouzoku: { name: "皇族", p: 0.00002, income: 280, upkeep: 180, haz: 0.75, sc: 60, w0: 1400, noble: true, official: true,
    birth: ["天皇の皇子", "天皇の皇女"] },
  kugyo:   { name: "公卿の家", p: 0.00004, income: 300, upkeep: 200, haz: 0.75, sc: 60, w0: 1800, noble: true, official: true,
    birth: ["公卿の家の若君", "公卿の家の姫君"] },
  kizoku:  { name: "諸大夫の家", p: 0.00025, income: 40, upkeep: 29, haz: 0.8, sc: 10, w0: 130, noble: true, official: true,
    birth: ["諸大夫（中級の公家）の家の息子", "諸大夫（中級の公家）の家の娘"] },
  kanjin:  { name: "地下の官人", p: 0.004, income: 6.4, upkeep: 5.1, haz: 0.92, sc: 2, w0: 9, official: true,
    birth: ["地下の官人の家の息子", "地下の官人の家の娘"] },
  kyomin:  { name: "町の民", p: 0.025, wpw: 1.2, income: 2.8, upkeep: 2.4, haz: 1.12, sc: 1, w0: 2,
    birth: ["町の民の家の息子", "町の民の家の娘"] },
  gokenin: { name: "御家人", p: 0.0025, income: 26, upkeep: 18, haz: 0.9, sc: 8, w0: 70,
    birth: ["御家人の家の息子", "御家人の家の娘"] },
  gozoku:  { name: "荘官・非御家人", p: 0.012, income: 15, upkeep: 10.8, haz: 0.9, sc: 5, w0: 35,
    birth: ["荘官・非御家人の家の息子", "荘官・非御家人の家の娘"] },
  gyomin:  { name: "漁民", p: 0.04, wpw: 1.08, income: 2.45, upkeep: 2.05, haz: 1.05, sc: 1, w0: 1,
    birth: ["浦の漁民の家の息子", "浦の漁民の家の娘"] },
  genin:   { name: "下人・所従", p: 0.05, income: 0, upkeep: 0, haz: 1.22, sc: 0, w0: 0,
    birth: ["下人（所従）の息子", "下人（所従）の娘"] },
  kugutsu: { name: "遊女・傀儡", p: 0.0005, income: 2.6, upkeep: 2.1, haz: 1.12, sc: 1, w0: 1,
    birth: ["遊女・傀儡の家の息子", "遊女・傀儡の家の娘"] },
  // 非人：乞食、病（ハンセン病など）の人、罪を得た人などを含む多様な人々。宿（しゅく）に集まって暮らした
  hinin:   { name: "非人", p: 0.004, income: 1.55, upkeep: 1.42, haz: 1.25, sc: 1, w0: 0.3,
    birth: ["非人の家の息子", "非人の家の娘"] },
  nomin:   { name: "百姓", p: 0, wpw: 1.1, income: 2.5, upkeep: 2.1, haz: 1.0, sc: 1, w0: 1.5,
    birth: ["百姓の家の息子", "百姓の家の娘"] },
  // 途中でなれる身分
  so:      { name: "僧", income: 1.9, upkeep: 1.5, haz: 0.92, sc: 1, w0: 0 },
  furo:    { name: "流れ者", wpw: 0.92, income: 1.95, upkeep: 1.7, haz: 1.15, sc: 1, w0: 0 },
  bushi:   { name: "武士の郎従", income: 8, upkeep: 6, haz: 1.1, sc: 2, w0: 0 }
};
(function () {
  let s = 0;
  for (const k in STATUS) if (k !== "nomin" && STATUS[k].p) s += STATUS[k].p;
  STATUS.nomin.p = 1 - s;
})();
const BIRTH_KEYS = ["kouzoku","kugyo","kizoku","kanjin","kyomin","gokenin","gozoku","gyomin","genin","kugutsu","hinin","nomin"];
/* ---------------- 家の暮らし向き（同じ身分の中での差） ---------------- */
// w: 生まれたときの財の倍率 / inc: 稼ぎの倍率 / en: 縁 / flags: 最初から持っているもの
/* ---------------- 家の暮らし向き（同じ身分の中での差） ---------------- */
// w: 生まれたときの財の倍率 / inc: 稼ぎの倍率 / en: 縁 / flags: 最初から持っているもの / region: 生まれる土地
const TIERS = {
  nomin: [
    { id: "myoshu", p: 0.15, short: "名主", label: "名主の家", desc: "名田の経営を請け負い、領主への年貢・公事・夫役をまとめて負う、村の有力者の家です。下人を使って田を耕します。", w: 3.5, inc: 1.3, en: 8, flags: { ox: 1, tools: 1 }, src: "Wikipedia「名主」（名田の経営を請け負い、年貢・公事・夫役の責務を担った階層）" },
    { id: "mid", p: 0.45, label: "人並みの百姓の家", desc: "名主のもとで田を耕し、年貢と公事を納めて暮らす、ごく普通の家です。", w: 1, inc: 1 },
    { id: "poor", p: 0.25, short: "田の少ない家", label: "田の少ない家", desc: "田が少なく、凶作の年はすぐに食べ物が尽きます。", w: 0.3, inc: 0.93 },
    { id: "sakunin", p: 0.15, short: "作人", label: "人の田を請けて耕す家（作人）", desc: "自分の田を持たず、名主の田を請け負って耕し、取り分を納めて暮らす家です。", w: 0, inc: 0.88, src: "Wikipedia「作人」" }
  ],
  gyomin: [
    { id: "fune", p: 0.25, short: "舟持ち", label: "舟を持つ家", desc: "自分の舟を持ち、人を乗せて漁に出る家です。", w: 2, inc: 1.2 },
    { id: "mid", p: 0.50, label: "人並みの漁民の家", desc: "小さな舟で、家族と漁をして暮らしています。", w: 1, inc: 1 },
    { id: "poor", p: 0.25, short: "雇われ", label: "人の舟に乗る家", desc: "舟を持たず、人の舟に乗って分け前をもらいます。", w: 0.3, inc: 0.9 }
  ],
  kyomin: [
    { id: "kashiage", p: 0.06, short: "借上", label: "借上（金貸し）の家", desc: "銭や米を貸して利息を取る、金融業者の家です。蔵には、借りた人の田の証文が積まれています。", w: 6, inc: 1.5, en: -2, src: "Wikipedia「借上 (中世)」（平安後期から南北朝の金融業者。鎌倉時代に存在感を増した）" },
    { id: "ichi", p: 0.20, short: "見世棚", label: "見世棚で商いをする家", desc: "家の端に棚をしつらえ、品を並べて売る家です。", w: 2.5, inc: 1.2, src: "Wikipedia「見世棚」（鎌倉時代には「見世棚」と表記された）" },
    { id: "shoku", p: 0.20, short: "職人", label: "職人の家", desc: "鍛冶や番匠（大工）など、手に技を持つ家です。", w: 1.3, inc: 1.08 },
    { id: "mid", p: 0.30, label: "雑役で暮らす家", desc: "公家や武家の屋敷、寺の雑役で暮らしを立てています。", w: 1, inc: 1 },
    { id: "poor", p: 0.24, short: "その日暮らし", label: "その日暮らしの家", desc: "決まった仕事がなく、その日の食べ物を探して暮らしています。", w: 0.2, inc: 0.88 }
  ],
  // 下人・所従：所従は主に武家（地頭所従など）、下人は主に上層の百姓（百姓下人）に従属する隷属民。売買・譲渡・相続された
  genin: [
    { id: "gokenin", p: 0.35, short: "御家人の館", label: "御家人の館の所従", desc: "地頭を務める御家人の館で、田と馬の世話をする家です。主人が戦や番役に出れば、ついていきます。", w: 1, inc: 1, region: "togoku", src: "Wikipedia「所従」（主に武家に従属する隷属民。譲渡・相続の対象）" },
    { id: "myoshu", p: 0.30, short: "名主の家", label: "名主の家の下人", desc: "村の名主の家で、朝から晩まで田を耕す家です。", w: 1, inc: 1, src: "Wikipedia「所従」（下人は主に上層農民に従属する隷属民）" },
    { id: "tera", p: 0.15, short: "寺の下人", label: "寺の下人", desc: "大寺に仕え、法会の支度や寺の田の仕事をする家です。", w: 1, inc: 1, region: "kinai" },
    { id: "kuge", p: 0.20, short: "公家の屋敷", label: "京の公家の屋敷の下人", desc: "京の公家の屋敷で、牛の世話や掃除、使い走りをする家です。", w: 1, inc: 1, region: "kyo" }
  ],
  gozoku: [
    { id: "gesu", p: 0.55, short: "荘官", label: "荘官（下司・公文）の家", desc: "荘園領主に任じられ、荘園の田と百姓を管理する家です。地頭とは、何かと揉めます。", w: 1.3, inc: 1.1, en: 5 },
    { id: "hikenin", p: 0.45, short: "非御家人", label: "非御家人の武士の家", desc: "弓と馬を持つ武士ですが、鎌倉殿と主従の契りを結んでいない家です。幕府の恩賞は、あまり回ってきません。", w: 1, inc: 1, src: "Wikipedia「御家人」（鎌倉幕府と御恩・奉公の関係にない「非御家人」も多かった）" }
  ],
  // 御家人：東国に多く、関東以外は一国あたり数名程度。建治元年の注文では鎌倉中123名・武蔵84名・相模33名・在京28名
  gokenin: [
    { id: "soryo", p: 0.30, short: "東国の惣領", label: "一族を束ねる惣領の家", desc: "一族を束ねる惣領の家です。いくつかの郷の地頭職を持ち、庶子たちを率いて番役や合戦に出ます。", w: 2, inc: 1.35, en: 6, region: "togoku", src: "Wikipedia「惣領制」（惣領が主要な所領を継ぎ、庶子・女子に分割した）" },
    { id: "shoshi", p: 0.30, short: "東国の庶子", label: "所領を分けられた庶子の家", desc: "惣領から分けられた、小さな郷の地頭職だけを持つ家です。暮らしは、名主とあまり変わりません。", w: 0.5, inc: 0.75, region: "togoku", src: "Wikipedia「惣領制」" },
    { id: "kamakura", p: 0.10, short: "鎌倉住まい", label: "鎌倉に屋敷を構える家", desc: "鎌倉の谷（やつ）に屋敷を構え、将軍の御所に出仕する家です。所領は、代官に任せています。", w: 1.6, inc: 1.2, en: 8, region: "kamakura", src: "Wikipedia「御家人」（建治元年の「六条若宮造営注文」では鎌倉中の御家人が123名）" },
    { id: "saigoku", p: 0.15, short: "西国の国御家人", label: "守護に催促される国御家人の家", desc: "守護の催促で京都大番役を務める、西国の御家人の家です。御家人は、国にほんの数家しかいません。", w: 0.9, inc: 0.95, region: "saigoku", src: "Wikipedia「御家人」（国御家人。関東以外は一か国あたり数名程度）" },
    { id: "chinzei", p: 0.15, short: "鎮西の御家人", label: "少弐・大友の催促を受ける家", desc: "九州に所領を持つ御家人の家です。番役の催促は、鎮西奉行の少弐氏や大友氏から来ます。", w: 0.9, inc: 0.95, region: "kyushu", src: "Wikipedia「文永の役」（鎮西西方奉行 少弐資能・東方奉行 大友頼泰）" }
  ],
  kanjin: [
    { id: "good", p: 0.20, short: "家産あり", label: "家産のある官人の家", desc: "役所勤めのほかに、いくらかの田や蓄えがある家です。", w: 2, inc: 1.3 },
    { id: "mid", p: 0.55, label: "並の官人の家", desc: "朝廷の役所勤めで、どうにか暮らしを立てている家です。", w: 1, inc: 1 },
    { id: "poor", p: 0.25, short: "つましい家", label: "つましい官人の家", desc: "位は低く、暮らしは町の民と大して変わりません。", w: 0.4, inc: 0.8 }
  ],
  kizoku: [
    { id: "inshin", p: 0.30, short: "院の近臣", label: "院の近臣の家", desc: "院（上皇）の御所に仕え、知行国の国守などを回してもらう家です。", w: 2.5, inc: 1.5, flags: { juryoHouse: 1 } },
    { id: "keishi", p: 0.45, short: "家司", label: "摂関家に家司として仕える家", desc: "摂関家の家政を取り仕切って引き立てを受ける、諸大夫の家です。", w: 1, inc: 1, en: 6, src: "Wikipedia「諸大夫」" },
    { id: "raku", p: 0.25, short: "零落", label: "零落した家", desc: "位だけはありますが、家領の荘園には地頭が入り、年貢が届きません。", w: 0.3, inc: 0.6, en: -4 }
  ],
  kugyo: [
    { id: "sekke", p: 0.20, short: "摂家", label: "摂関家（摂家）の家", desc: (y) => y >= 1250 ? "摂政・関白になれる家です。鎌倉時代の中ごろ、摂関家は近衛・九条・二条・一条・鷹司の五つの家に分かれました。" : "摂政・関白になれる、藤原氏の嫡流の家です。", w: 1.8, inc: 1.5, en: 10, src: "Wikipedia「摂家」（鎌倉時代中期に五家に分かれた）" },
    { id: "mid", p: 0.80, label: "並の公卿の家", desc: "公卿の家ですが、摂関家ではありません。", w: 1, inc: 1 }
  ],
  kugutsu: [
    { id: "shuku", p: 0.35, short: "宿の遊女", label: "東海道の宿の遊女の家", desc: "京と鎌倉を結ぶ東海道の宿で、旅人を迎える遊女の家です。", w: 1.4, inc: 1.12, en: 3, region: "togoku", src: "Wikipedia「遊女」（中世には傀儡女・白拍子・傾城などと呼ばれた）" },
    { id: "shira", p: 0.20, short: "白拍子", label: "京の白拍子の家", desc: "水干に立烏帽子の男装で、今様を歌い舞う白拍子の家です。", w: 1.3, inc: 1.1, en: 3, region: "kyo", src: "Wikipedia「白拍子」（男装の遊女や子供が今様・朗詠を歌いながら舞った。男の白拍子もいた）" },
    { id: "eguchi", p: 0.25, short: "江口・神崎", label: "江口・神崎の遊女の家", desc: "淀川の河口の港町で、行き交う舟の旅人を迎える遊女の家です。", w: 1.2, inc: 1.05, en: 2, region: "kinai" },
    { id: "ichiza", p: 0.20, short: "傀儡の一座", label: "旅の傀儡の一座", desc: "人形を遣い、曲芸を見せて、西国の宿から宿へ渡る一座です。", w: 0.6, inc: 0.85, region: "saigoku" }
  ],
  hinin: [
    { id: "kiyomizu", p: 0.30, short: "清水坂", label: "京・清水坂の非人の宿", desc: "京の東、清水坂の宿に集まって暮らす人々の家です。物乞いのほか、葬送や清掃の仕事もします。", w: 1, inc: 1.05, region: "kyo", src: "Wikipedia「非人」（物乞いのほか、清掃・葬送などにも従事した）" },
    { id: "narazaka", p: 0.30, short: "奈良坂", label: "奈良坂の非人の宿", desc: "奈良の北、奈良坂の宿の家です。近くの般若寺には、西大寺の律僧がよく来ます。", w: 1, inc: 1, region: "kinai", src: "Wikipedia「叡尊」「北山十八間戸」" },
    { id: "hama", p: 0.20, short: "鎌倉の浜", label: "鎌倉の浜の非人の家", desc: "鎌倉の浜辺に小屋を掛けて暮らす家です。極楽寺の律僧が、ときどき施しに来ます。", w: 1, inc: 1, region: "kamakura", src: "Wikipedia「忍性」" },
    { id: "michi", p: 0.20, short: "道ばた", label: "道ばたで物乞いをする家", desc: "決まった宿もなく、寺の門前や道ばたで物乞いをして暮らす家です。", w: 0.5, inc: 0.85 }
  ]
};
// 宿世（前世の行い）による生まれの傾き。k>0 で恵まれた生まれ、k<0 で苦しい生まれに傾く
const BIRTH_GOOD = { genin: -1, hinin: -1, kugutsu: -0.3, nomin: -0.3, gyomin: -0.3, kyomin: 0, gozoku: 0.4, gokenin: 0.5, kanjin: 0.5, kizoku: 0.8, kugyo: 1, kouzoku: 1 };
const TIER_RICH = ["myoshu", "fune", "kashiage", "ichi", "gesu", "good", "inshin", "sekke", "soryo", "kamakura", "shuku", "shira"], TIER_POOR = ["poor", "sakunin", "raku", "shoshi", "michi", "ichiza"];
function shukuK(shuku) { return clamp(shuku || 0, -100, 100) / 100 * Math.log(3); }
// 試しモード用：暮らし向きを id で指定して作る
function tierById(st, id, year) {
  const t = (TIERS[st] || []).find(x => x.id === id);
  if (!t) return undefined;
  return { id: t.id, short: t.short, label: t.label, desc: typeof t.desc === "function" ? t.desc(year) : t.desc, src: typeof t.src === "function" ? t.src(year) : t.src, share: t.p, wMul: t.w, inc: t.inc, en: t.en || 0, flags: t.flags || {}, region: t.region };
}
function pickTier(st, year, k) {
  const list = TIERS[st];
  if (!list) return null;
  const tg = (x) => TIER_RICH.includes(x.id) ? 1 : TIER_POOR.includes(x.id) ? -1 : 0;
  const t = wpick(list.map(x => Object.assign({}, x, { w: x.p * Math.exp((k || 0) * 0.7 * tg(x)), wMul: x.w })));
  return { id: t.id, short: t.short, label: t.label, desc: typeof t.desc === "function" ? t.desc(year) : t.desc, src: typeof t.src === "function" ? t.src(year) : t.src, share: t.p, wMul: t.wMul, inc: t.inc, en: t.en || 0, flags: t.flags || {}, region: t.region };
}

/* ---------------- 官位 ---------------- */
const RANKS = ["無位","少初位","大初位","従八位","正八位","従七位","正七位","従六位","正六位",
  "従五位下","従五位上","正五位","従四位","正四位","従三位","正三位","従二位","正二位","従一位","正一位"];
function rankIncome(r) {
  if (r <= 0) return 0;
  if (r < 9) return r * 0.35;
  return 30 * Math.pow(r - 8, 1.45);
}

/* ---------------- 年齢別の基礎死亡率（年あたり） ---------------- */
function baseHazard(a) {
  if (a === 0) return 0.16;
  if (a < 5) return 0.058;
  if (a < 15) return 0.007;
  if (a < 30) return 0.0095;
  if (a < 40) return 0.015;
  if (a < 50) return 0.024;
  if (a < 60) return 0.046;
  if (a < 70) return 0.085;
  if (a < 80) return 0.16;
  return 0.28;
}
function naturalCause(s) {
  const a = s.age, rich = s.noble || isNoble(s) || s.st === "gokenin";
  if (a < 5) return wpick([
    { w: 34, c: "痢病（下痢）", d: "この時代、子どもの命を最も多く奪ったのは、ありふれたお腹の病でした。" },
    { w: 24, c: "しはぶき病み（咳の病）", d: "ただの咳の病でした。ただの咳の病で、十分でした。" },
    { w: 22, c: "物の怪", d: "加持祈祷が行われましたが、物の怪のほうが強かったようです。" },
    { w: rich ? 2 : 18, c: "飢え", d: "家族の分の粥も、あなたに回されていました。" }
  ]);
  if (a < 15) return wpick([
    { w: 30, c: "痢病（下痢）", d: "井戸の水が悪かったのかもしれません。誰にも分かりませんでした。" },
    { w: 22, c: "瘧病", d: "熱と震えを繰り返す病でした。マラリアの類だったと考えられています。" },
    { w: s.st === "gyomin" ? 30 : 12, c: "溺死", d: "川（あるいは海）は、いつも通りそこにありました。" },
    { w: 16, c: "物の怪", d: "陰陽師は「方角が悪かった」と言いました。" }
  ]);
  if (a < 50) return wpick([
    { w: 26, c: "痢病（下痢）", d: "大人でも、普通に死ぬ病でした。" },
    { w: 18, c: "瘧病", d: "熱が引いたと思った三日後に、また熱が出ました。それを繰り返しました。" },
    { w: 16, c: "咳病（流行り風邪）", d: "京でも鎌倉でも、田舎でも、毎年のように流行していました。" },
    { w: rich ? 22 : 10, c: "物の怪", d: "枕元で僧が三人がかりで読経しました。三人とも途中で居眠りしました。" },
    { w: 10, c: "傷が膿んで", d: "小さな傷でした。薬は、ありませんでした。" },
    { w: rich ? 2 : 8, c: "夜討ちに遭って", d: "犯人は捕まりませんでした。探されもしませんでした。" }
  ]);
  return wpick([
    { w: a >= 62 ? 40 : 8, c: "老衰", d: "この時代としては、かなりの大往生です。" },
    { w: 20, c: "中風（卒中）", d: "朝、起きてきませんでした。" },
    { w: 16, c: "胸の病", d: "長く咳が続いていました。" },
    { w: rich ? 14 : 8, c: "物の怪", d: "最期まで「あの者の霊が来る」とうなされていました。心当たりはあったようです。" },
    { w: 12, c: "痢病（下痢）", d: "年を取ると、お腹の病はなおさら命取りでした。" }
  ]);
}
/* ---------------- 名前（名付けの慣習は史料・研究の実例にならう） ---------------- */
/* ---------------- 名前（名付けの慣習は史料・研究の実例にならう） ---------------- */
const NM = {
  // 武士の名字（本拠の地名から。史料・合戦の記録に見える家の名から地域ごとに）
  myoji: {
    togoku: ["横山", "土屋", "曾我", "工藤", "波多野", "稲田", "伴野", "武藤", "吉川", "比企"],
    kamakura: ["横山", "土屋", "工藤", "波多野", "武藤", "吉川"],
    michinoku: ["稲瀬", "大河", "衣川"],
    kinai: ["黒田", "大内", "楠木"],
    saigoku: ["湯浅", "名和", "東郷", "細川", "日置"],
    kyushu: ["竹崎", "白石", "福田", "都甲", "日田", "佐志", "石志", "山代", "宗"],
    kyo: ["大内", "黒田"]
  },
  // 仮名（通称）。鎌倉時代ごろまでは生まれた順にちなむ呼び名が一般的だった（那須与一は十一男）
  kanaOrder: ["太郎", "次郎", "三郎", "四郎", "五郎", "六郎", "七郎", "八郎", "九郎", "十郎", "与一"],
  kanaCommon: ["太郎", "次郎", "三郎", "四郎", "五郎", "六郎", "七郎", "十郎", "平三", "彦二郎", "又二郎"],
  // 武士の実名の字（北条の「時」、三浦の「義」「村」、鎌倉党の「景」、河内源氏の「頼」など、家ごとの通字と史料に見える実名から）
  buke: ["時", "義", "村", "景", "頼", "盛", "重", "長", "光", "宗", "泰", "季", "綱", "資", "貞", "国", "隆", "直", "家", "政"],
  // 公家の実名の字（兼実・道家・公経・実氏・定家・為家・資朝・俊基・光親など）
  kuge: ["兼", "実", "道", "家", "公", "経", "氏", "定", "為", "資", "朝", "俊", "基", "光", "親", "信"],
  // 童名（源頼家の万寿、源実朝の千幡、北条泰時の金剛、北条時頼の戒寿丸、北条時宗の正寿。古代からの童名の例も）
  bukeChild: ["万寿", "千幡", "金剛", "戒寿丸", "正寿", "千寿丸", "金剛丸", "乙若丸"],
  boyMaru: ["乙若丸", "金剛丸", "千寿丸", "光仙丸", "春童丸", "犬男丸"],
  boyKimi: ["田鶴君", "くま君", "苔君", "小千代君", "小若君"],
  // 地下官人の氏（家業を世襲した家。問注所執事を世襲した三善氏も）
  kanjinUji: ["中原", "清原", "三善", "小槻", "安倍", "賀茂", "和気", "丹波"],
  // 親王の名（承久の乱・両統迭立・親王将軍の記事に見える実例）
  shinno: ["雅成", "頼仁", "恒明", "尊良", "宗尊", "惟康", "久明", "守邦"],
  // 女房名（父や夫の官職などからつけられた）
  nyoboOffice: ["四条", "二条", "大納言", "中納言", "少将", "侍従"],
  kimi: ["大君", "中君", "三君"],
  kimiOrd: ["大君", "中君", "三君", "四君", "五君", "六君", "七君", "八君", "九君", "十君"],
  // 僧の名の字（源空・道崇・叡尊・忍性・道隆・道暁・重源・栄西・道元など）
  monk: ["源", "空", "道", "崇", "叡", "尊", "忍", "性", "隆", "暁", "重", "栄", "元", "覚", "円"],
  // 阿弥陀仏号（勧進聖の往阿弥陀仏、仏師快慶の安阿弥陀仏）
  amida: ["往", "安", "願", "覚", "法", "念"]
};
const BUKE_ST = ["gokenin", "gozoku", "bushi"];
function isBukeSt(st) { return BUKE_ST.includes(st); }
let AVOID = [];
function pickN(pool) { const free = pool.filter(x => !AVOID.includes(x)); return pick(free.length ? free : pool); }
function twoChars(pool, first) {
  const a = first || pick(pool);
  let b = pick(pool); let g = 0;
  while (b === a && g++ < 10) b = pick(pool);
  return a + b;
}
function pickMyoji(region) { return pick(NM.myoji[region] || NM.myoji.togoku); }
function kanaFor(order) { return order != null && order < NM.kanaOrder.length ? NM.kanaOrder[order] : pick(NM.kanaCommon); }
// 大人の名をそろえる（親や連れ合いなど）
function adultNm(st, sex, year, region, opt) {
  opt = opt || {};
  const nm = makeName(st, sex, year, region, opt);
  if (sex === "m") {
    if (st === "kouzoku") { nm.given = nm.given || pick(NM.shinno); nm.adult = nm.given + "親王"; }
    else if (isBukeSt(st)) { nm.kana = nm.kana || kanaFor(opt.order); nm.given = nm.given || twoChars(NM.buke, nm.tsuji); }
    else if (st === "kugyo" || st === "kizoku" || st === "kanjin") nm.given = nm.given || twoChars(NM.kuge, nm.tsuji);
    else nm.kana = nm.kana || kanaFor(opt.order);
  }
  return nm;
}
function spouseName(s) { return s.spouse ? nameOf(s.spouse.nm, 30, s.sex === "m" ? "f" : "m") : ""; }
// 女性の呼び名：実名は多くが記録に残らず、記録では「誰それの娘」と書かれることが多い（『吾妻鏡』の「鎌田政清の娘」）
function musumeOf(myoji, fatherKana) { return (myoji ? myoji + " " : "") + (fatherKana || pick(NM.kanaCommon)) + "の娘"; }
// 人の名前を作る
function makeName(st, sex, year, region, opt) {
  opt = opt || {};
  AVOID = opt.avoid || [];
  const nm = { uji: "", given: "", child: "", call: "" };
  if (st === "kouzoku") { if (sex === "m") { nm.given = pickN(NM.shinno); nm.child = pickN(NM.boyKimi); } else nm.call = opt.call || pick(NM.kimi); return nm; }
  if (st === "kugyo" || st === "kizoku" || st === "kanjin") {
    nm.uji = opt.uji || (st === "kanjin" ? pick(NM.kanjinUji) : (st === "kugyo" && opt.tier === "sekke" ? "藤原" : (R() < 0.7 ? "藤原" : "源")));
    if (sex === "m") { nm.child = pickN(st === "kanjin" ? NM.boyMaru : (R() < 0.5 ? NM.boyKimi : NM.boyMaru)); nm.tsuji = opt.tsuji || pick(NM.kuge); }
    else nm.call = opt.call || pick(NM.kimi);
    return nm;
  }
  if (isBukeSt(st)) {
    nm.myoji = opt.myoji || pickMyoji(region);
    if (sex === "m") { nm.child = pickN(NM.bukeChild); nm.tsuji = opt.tsuji || pick(NM.buke); if (opt.order != null) nm.order = opt.order; }
    else nm.musume = musumeOf(nm.myoji, opt.fatherKana);
    return nm;
  }
  // 百姓・漁民・町の民・下人・遊女・非人：仮名で呼ばれる。女性は「誰それの娘」
  if (sex === "m") { nm.child = pickN(NM.boyMaru); if (opt.order != null) nm.order = opt.order; }
  else nm.musume = musumeOf("", opt.fatherKana);
  return nm;
}
// 表示名。age は数えではなく満
function nameOf(nm, age, sex, st) {
  if (!nm) return "";
  if (nm.dharma) return nm.dharma;
  if (nm.nyobo) return nm.nyobo;
  if (nm.imina && sex === "f") return nm.imina;
  if (age < 13 && nm.child) return nm.child;
  if (nm.musume) return nm.musume;
  if (nm.call && !nm.given) return (nm.uji ? nm.uji + "氏の" : "") + nm.call;
  if (nm.adult) return nm.adult;
  if (nm.myoji) return nm.myoji + " " + (nm.kana || "") + (nm.given ? " " + nm.given : "");
  if (nm.uji && nm.given) return nm.uji + " " + nm.given;
  if (nm.kana) return nm.kana;
  if (nm.given) return nm.given;
  if (age >= 13 && sex === "m" && nm.child) { nm.kana = kanaFor(nm.order); return nm.kana; }
  return nm.child || nm.call || "";
}
function myName(s) { return s.nm && s.nm.custom ? s.nm.custom : nameOf(s.nm, s.age, s.sex, s.st); }
function renameSelf(s, how) {
  if (how && how.custom != null) { const t = String(how.custom).trim().slice(0, 12); s.nm.custom = t || null; }
  else if (s.nm && s.nm.musume) {
    const f = s.kin && s.kin.find(k => k.rel === "父");
    const cur = f && f.nm && f.nm.kana;
    const nk = pick(NM.kanaCommon.filter(k => k !== cur));
    if (f && f.nm && !f.nm.call) f.nm.kana = nk;
    s.nm.musume = musumeOf(s.nm.myoji || "", nk);
    s.logs[0].t = birthText(s) + (s.tier ? "暮らし向きは「" + s.tier.label + "」。" : "") + "名は「" + myName(s) + "」。" + kinIntro(s);
    return myName(s);
  }
  else {
    const f = s.kin && s.kin.find(k => k.rel === "父");
    s.nm = makeName(s.birthStatus, s.sex, s.birthYear, s.birthRegion, { tier: s.tier && s.tier.id, avoid: [myName(s)], myoji: s.nm && s.nm.myoji, uji: s.nm && s.nm.uji, fatherKana: f && f.nm && f.nm.kana, order: s.nm && s.nm.order });
  }
  s.logs[0].t = s.logs[0].t.replace(/名は「[^」]*」。/, "名は「" + myName(s) + "」。");
  return myName(s);
}
function childName(c, year) { return nameOf(c.nm, year - c.y, c.sex); }
// 節目で名が変わる（元服・出家・宮仕え・入内）
function nameMilestones(s) {
  const nm = s.nm; if (!nm) return;
  const m = s.sex === "m";
  if (m && s.flags.genpuku && !nm.given && !nm.adult && (isNoble(s) || s.st === "kanjin")) {
    if (s.st === "kouzoku") { nm.given = nm.given || pick(NM.shinno); nm.adult = nm.given + "親王"; }
    else nm.given = twoChars(NM.kuge, nm.tsuji);
    log(s, "元服して、幼名の「" + (nm.child || "") + "」を改め、「" + nameOf(nm, 20, "m") + "」と名乗ることになりました。", "choice", "Wikipedia「諱」（通字の慣習）");
  }
  if (m && s.flags.genpuku && !nm.given && isBukeSt(s.st)) {
    nm.kana = nm.kana || kanaFor(nm.order);
    nm.given = (s.flags.henki ? s.flags.henki : (nm.tsuji || pick(NM.buke))) + pick(NM.buke.filter(c => c !== nm.tsuji));
    log(s, "元服して、幼名の「" + (nm.child || "") + "」を改めました。仮名は「" + nm.kana + "」、実名は「" + nm.given + "」。" + (s.flags.henki ? "烏帽子親から一字をもらった名です。" : "家に伝わる字を使った名です。"), "choice", "Wikipedia「烏帽子親」（加冠の際に烏帽子親が新たな諱を名づけ、偏諱を受けることが多かった）／「仮名 (通称)」");
  }
  if (s.st === "so" && !nm.dharma) {
    nm.secular = nameOf(nm, s.age, s.sex, s.st);
    if (s.flags.jishu) nm.dharma = pick(NM.amida) + "阿弥陀仏";
    else nm.dharma = twoChars(NM.monk) + (s.sex === "f" ? "尼" : "");
    log(s, s.flags.jishu ? "「" + nm.dharma + "」と名乗ることになりました。勧進聖の往阿弥陀仏や、仏師の快慶（安阿弥陀仏）のような、阿弥陀仏号です。" : "法名を「" + nm.dharma + "」としました。", "choice", s.flags.jishu ? "Wikipedia「和賀江島」（勧進聖 往阿弥陀仏）／「東大寺」（安阿弥陀仏＝快慶）" : undefined);
  }
  if (s.flags.nyobo && !nm.nyobo && !m) nm.nyobo = pick(NM.nyoboOffice);
  if (s.flags.kisaki && !nm.imina && !m) {
    nm.imina = (nm.tsuji || pick(["実", "公", "兼", "経"])) + "子";
    log(s, "入内にあたって、「" + nm.imina + "」という名が記録されました。女性の実名が記録に残るのは、こういうときくらいです。", "choice", "角田文衞『日本の女性名』ほか");
  }
}
/* ---------------- 状態 ---------------- */
/* ---------------- 状態 ---------------- */
function birthRegionOf(st, tier, year) {
  if (tier && tier.region) return tier.region;
  const def = STATUS[st];
  if (def.noble || st === "kanjin") return "kyo";
  if (st === "kyomin") return wpick(CITY_REGIONS).k;
  if (st === "gokenin") return "togoku";
  return wpick(RURAL_REGIONS).k;
}
function newLife(opt) {
  opt = opt || {};
  if (opt.heir) return heirLife(opt.heir);
  let st = opt.status;
  const kk = shukuK(opt.shuku);
  if (!st) {
    const ws = BIRTH_KEYS.map(k => STATUS[k].p * Math.exp(kk * BIRTH_GOOD[k]));
    const tot = ws.reduce((a, b) => a + b, 0);
    const r = R() * tot; let acc = 0; st = "nomin";
    for (let i = 0; i < BIRTH_KEYS.length; i++) { acc += ws[i]; if (r < acc) { st = BIRTH_KEYS[i]; break; } }
  }
  const sex = opt.sex || (R() < 0.5 ? "m" : "f");
  const def = STATUS[st];
  const year = opt.year || (1185 + Math.floor(R() * 136)); // 1185〜1320
  const tier = opt.tier === undefined ? pickTier(st, year, kk) : opt.tier;
  const region = birthRegionOf(st, tier, year);
  const s = {
    birthStatus: st, st, sex, region, birthRegion: region, birthYear: year, year, age: 0,
    hp: Math.round(rnd(40, 68)),
    sai: def.noble ? 18 : (st === "kanjin" ? 10 : (st === "gokenin" ? 5 : 2)),
    en: def.noble ? 30 : (st === "gokenin" ? 20 : (st === "gozoku" ? 16 : (st === "genin" || st === "hinin" ? 2 : 8))),
    toku: 8,
    wealth: def.w0 * rnd(0.7, 1.3),
    rank: 0, juryo: 0, married: false, spouseAlive: false, marriages: 0,
    children: [], plan: null, planAge: -1,
    flags: {}, queue: [], prepared: false, alive: true, cause: null, causeDesc: "",
    logs: [], yearLogs: [], branchThisYear: false, kokumo: false, gaiseki: false,
    mem: {}, seenT: {},
    origin: st,
    birthP: def.p
  };
  if (st === "kouzoku") s.en = 50;
  if (st === "kugyo") s.en = 42;
  if (KUNI[s.birthRegion] && ["nomin", "gyomin", "gozoku", "genin", "gokenin", "hinin"].includes(st)) s.birthKuni = pick(KUNI[s.birthRegion]);
  s.shuku = opt.shuku || 0;
  // 父の名を先に決め、子の名字・仮名をそろえる
  const order = sex === "m" ? (R() < 0.45 ? 0 : (R() < 0.6 ? 1 : 2 + Math.floor(R() * 3))) : null;
  const fatherKana = pick(NM.kanaCommon);
  s.nm = opt.nm || makeName(st, sex, year, s.region, { tier: tier && tier.id, order, fatherKana });
  if (tier) {
    s.tier = tier;
    s.wealth *= tier.wMul;
    s.en = clamp(s.en + tier.en, 0, 100);
    Object.assign(s.flags, tier.flags);
  }
  if (st === "gokenin") s.flags.shoryo = tier && tier.id === "soryo" ? 3 : (tier && tier.id === "kamakura" ? 2 : 1);
  s.kin = makeKin(s, fatherKana);
  // 公家の子は乳母に育てられ、乳母子とは格別な絆で結ばれる（武家でも乳母の家は大きな後ろ盾）
  if (def.noble || (st === "kanjin" && tier && tier.id === "good") || (st === "gokenin" && tier && (tier.id === "soryo" || tier.id === "kamakura"))) {
    const msex = R() < 0.5 ? "m" : "f";
    const mst = st === "gokenin" ? "gokenin" : "kanjin";
    s.menoto = { nm: makeName(mst, "f", year - 22, s.region), childNm: adultNm(mst, msex, year, s.region), childSex: msex, alive: true };
  }
  s.logs.push({ age: 0, year, t: birthText(s) + (s.tier ? "暮らし向きは「" + s.tier.label + "」。" : "") + "名は「" + myName(s) + "」。" + kinIntro(s), k: "birth", src: s.tier && s.tier.src });
  if (opt.guardChild) { s.guard = 1; s.logs.push({ age: 0, year, t: guardLine(), k: "n", src: GUARD_SRC }); }
  return s;
}
function kinIntro(s) {
  if (!s.kin) return "";
  const f = s.kin.find(k => k.rel === "父"), m = s.kin.find(k => k.rel === "母");
  const g = s.kin.filter(k => k.side);
  return "父は" + (kinName(f) ? "「" + kinName(f) + "」" : "") + "（数え" + (f.age + 1) + "）、母は" + (kinName(m) ? "「" + kinName(m) + "」" : "") + "（数え" + (m.age + 1) + "）。" + (g.length ? g.map(x => x.side + "の" + x.rel).join("・") + "も健在です。" : "祖父母は、もういません。");
}
function birthText(s) {
  return wareki(s.year) + "（" + s.year + "年）、" + REGION[s.region] + "にて、" + STATUS[s.st].birth[s.sex === "m" ? 0 : 1] + "として生まれる。";
}
function birthLabel(s) { return STATUS[s.birthStatus].birth[s.sex === "m" ? 0 : 1]; }
function isNoble(s) { return s.st === "kouzoku" || s.st === "kugyo" || s.st === "kizoku"; }
function isOfficial(s) { return (s.st === "kouzoku" || s.st === "kugyo" || s.st === "kizoku" || s.st === "kanjin") && s.sex === "m" && s.flags.genpuku; }
function isRural(s) { return ["nomin", "gyomin", "gozoku", "genin", "furo", "gokenin"].includes(s.st) && s.region !== "kyo" && s.region !== "kamakura"; }
function isCity(s) { return s.region === "kyo" || s.region === "kamakura"; }
function isBuke(s) { return s.st === "gokenin" || s.st === "gozoku" || s.st === "bushi"; }
function isFarmer(s) { return s.st === "nomin" || (s.st === "genin" && geninMaster(s) !== "kuge"); }
function isCommoner(s) { return ["nomin", "gyomin", "kyomin", "furo", "hinin"].includes(s.st); }
function curLabel(s) {
  if (s.st === "so") {
    const S = sectOf(s);
    if (!S) return (s.flags.jishu ? "時衆" : (s.sex === "m" ? "僧" : "尼")) + (s.flags.shido ? "（私度）" : "");
    const n = sectStepName(s, sectLv(s));
    return n + (n.indexOf(S.short) >= 0 || n === "時衆" ? "" : "（" + S.short + "）") + (s.flags.shido ? "・私度" : "") + (s.married && s.spouseAlive ? "・妻帯" : "");
  }
  if (s.st === "kouzoku") {
    if (s.sex === "m") return s.flags.joko ? "上皇" : s.flags.tenno ? "帝" : s.flags.togu ? "皇太子" : s.flags.shogun ? "征夷大将軍（親王将軍）" : (s.flags.hon ? HON[s.flags.hon] : "親王");
    return s.flags.nyoin ? "女院" + (s.kokumo ? "（国母）" : "") : (s.kokumo ? "国母" : s.flags.kisaki ? "后" : "内親王") + (s.flags.jugo ? "・准后" : "");
  }
  if (isOfficial(s)) return RANKS[s.rank] + (s.juryo > 0 ? "・国守" : "") + kanSuffix(s) + (s.flags.kantoKo && s.region === "kamakura" ? "（鎌倉住まい）" : "");
  if (s.kokumo) return "国母";
  if (s.flags.nyobo) return NAISHI[s.flags.naishi || 0];
  if (s.st === "gokenin") {
    const ln = s.sex === "f" ? (s.flags.joJito ? "女地頭" + (s.flags.gokeHead ? "・後家" : "") : (s.flags.gokeHead ? "御家人の後家（家を差配）" : s.married && !s.spouseAlive && s.flags.lastLoss === "death" ? "後家" : (s.married && s.spouseAlive ? "御家人の妻" : "御家人の家の娘") + (s.flags.joryo ? "・女子分の所領" : ""))) : (s.flags.kando ? "御家人" : (s.flags.soryoNow ? "御家人（惣領）" : "御家人"));
    const sh = s.flags.shoryo || 0;
    return ln + (s.sex === "m" || s.flags.joJito ? (sh > 0 ? "・地頭職" + kanjiNum(Math.min(sh, 9)) + "か所" : "・所領なし（無足）") : "") + (s.flags.shugodai ? "・守護代" : "") + (s.flags.zaikyo && s.sex === "m" && s.region === "kyo" ? "・在京人" : "");
  }
  if (s.st === "gozoku" && s.st !== s.birthStatus) return (s.year >= 1334 ? "武士" : "非御家人の武士") + (s.flags.onshoLand ? "・恩賞の地頭職" : (s.flags.land ? "・小さな所領" : "")) + (s.flags.akuto ? "・悪党" : "");
  if (s.st === "gozoku" && s.flags.onshoLand) return STATUS.gozoku.name + "・恩賞の地頭職" + (s.flags.akuto ? "・悪党" : "");
  if (s.st === "nomin" && s.flags.myoshu) return "百姓（名主）";
  if (s.st === "nomin" && s.tier && s.tier.id === "sakunin" && s.st === s.birthStatus && s.flags.land) return "百姓（田を持つ）";
  if (s.st === "bushi") return "武士の郎従";
  if (s.st === "kugutsu" && s.sex === "m" && s.flags.dengaku) return "田楽法師" + (s.flags.choja ? "・宿の長者" : "");
  if (s.st === "kugutsu") return (s.sex === "m" ? "傀儡" : (s.flags.shira || (s.tier && s.tier.id === "shira" && s.st === s.birthStatus) ? "白拍子" : "遊女")) + (s.tier && s.tier.short && s.st === s.birthStatus ? "（" + s.tier.short + "）" : "") + (s.flags.choja ? "・宿の長者" : "");
  const f = s.flags;
  const ex = s.st === "kyomin" ? (f.daiku ? "・大工" : f.kashi ? "・借上" : f.banjo >= 2 ? "・番匠" : f.shop ? "・見世棚の主" : f.hisagi && s.sex === "f" ? "・販女" : "")
    : s.st === "gyomin" ? (f.tone ? "・浦の刀禰" : f.bigboat ? "・舟持ち" : f.funanori ? "・船乗り" : f.hisagi && s.sex === "f" ? "・販女" : "")
    : s.st === "hinin" ? ((f.hl || 0) >= 2 ? "・" + HININ_STEPS[f.hl] : f.inujinin ? "・犬神人" : f.kawara ? "・河原者" : f.ritsuTera ? "・律の寺の斎戒衆" : f.saikai ? "・斎戒を受けた身" : f.tennoji ? "・四天王寺の西門" : "")
    : s.st === "genin" && f.jiei ? "・自営の所帯"
    : s.st === "gozoku" && s.sex === "f" ? (f.gokeHead ? "・後家（家を差配）" : f.joryo ? "・女子分の所領" : "") : "";
  return STATUS[s.st].name + (s.tier && s.tier.short && s.st === s.birthStatus ? "（" + s.tier.short + "）" : "") + ex + (s.flags.akuto ? "・悪党" : "");
}
function log(s, t, k, src) { s.yearLogs.push({ age: s.age, year: s.year, t, k: k || "n", src }); }
// 年の初め（選択を出す前）の記録は、その年の記録の頭に回す
function plog(s, t, k, src) { (s.pendingLogs = s.pendingLogs || []).push({ age: s.age, year: s.year, t, k: k || "n", src }); }
function addRisk(s, p, cause, desc) { (s.risks = s.risks || []).push({ p, cause, desc }); }
function adj(s, o) {
  if (o.hp) { s.hp = clamp(s.hp + o.hp, 0, 100); if (s.hp <= 0 && s.alive) s.hpZeroY = s.year; } // 体が尽きた年を覚える（その年のうちに死ぬ）
  if (o.sai) s.sai = clamp(s.sai + o.sai, 0, 100);
  if (o.en) s.en = clamp(s.en + (o.en > 0 && s.en > 60 ? o.en * Math.max(0.2, 1 - (s.en - 60) / 45) : o.en), 0, 100);
  if (o.toku) s.toku = clamp(s.toku + o.toku, 0, 100);
  if (o.w) s.wealth += o.w;
}
function sc(s) { if (s.st === "bushi" && s.flags.rodo) return 2; return STATUS[s.st].sc || 1; }
function fmtW(w) {
  const a = Math.abs(w);
  const v = a >= 100 ? Math.round(a) : (a >= 10 ? a.toFixed(0) : a.toFixed(1));
  return (w < 0 ? "−" : "") + v;
}

/* ---------------- 過ごし方（節目ごと） ---------------- */
/* ---------------- 過ごし方（節目ごと） ---------------- */
function plansFor(s) {
  const a = s.age, m = s.sex === "m", y = s.year;
  const wed = (o) => { if (a < 35 && !s.married) o.push({ id: "p_endan", label: m ? "嫁を探す（縁談に精を出す）" : "縁談を待つ", desc: "縁↑ 結婚↑", eff: { en: 2.5, marry: 0.25 } }); };
  if (s.st === "genin") {
    const mt = geninMaster(s);
    const o = [
      { id: "g_serve", label: "主人に尽くす", desc: "縁↑ まれに解き放たれることも", eff: { en: 2, hp: -0.5, free: 0.03 } },
      { id: "g_work", label: "黙々と働く", desc: "体↓ 何も起きない", eff: { hp: -1 } },
      { id: "g_run", label: "こっそり逃げる準備をする", desc: "逃亡の機会が来るかも 見つかると危険", eff: { escape: 0.25, risk: 0.006, riskC: "逃亡に失敗して", riskD: "連れ戻され、ひどく打たれました。" } }
    ];
    if (a >= 15 && mt === "kuge" && m) o.push({ id: "g_ushi", label: "牛車の牛を引く（牛飼）", desc: "縁↑ 主人の供で京を歩く", eff: { en: 1.5, hp: -0.3, ushi: 1 } });
    if (a >= 15 && mt === "kuge" && !m) o.push({ id: "g_oku", label: "屋敷の奥向きの雑用をこなす", desc: "縁↑ 才↑", eff: { en: 1, sai: 1, hp: -0.3 } });
    if (a >= 12 && mt === "tera") o.push({ id: "g_kyo", label: "僧の読む経を聞き覚える", desc: "徳↑ 才↑", eff: { toku: 1.5, sai: 1, hp: -0.3 } });
    if (a >= 15 && mt === "gokenin" && m) o.push({ id: "g_uma", label: "主人の馬を引き、弓の稽古の相手をする", desc: "体↑ 主人の番役や合戦について行くことも", eff: { hp: 0.5, en: 1, uma: 1 } });
    return o;
  }
  if (a < 15) {
    if (isNoble(s) || s.st === "kanjin") return [
      { id: "c_kanseki", label: "漢籍と有職故実を学ぶ", desc: "才↑↑", eff: { sai: 3.5, hp: -0.3 } },
      { id: "c_waka", label: "和歌と管弦を習う", desc: "才↑ 縁↑", eff: { sai: 2, en: 2 } },
      { id: "c_play", label: m ? "蹴鞠と遊びに明け暮れる" : "雛遊び（ひいな遊び）に明け暮れる", desc: "体↑ 縁↑", eff: { hp: 1.5, en: 1 } }
    ];
    if (isBuke(s)) return [
      { id: "c_kyuba", label: "小弓と乗馬の稽古をする", desc: "体↑ 縁↑", eff: { hp: 1.5, en: 1 } },
      { id: "c_tenarai", label: "寺に通って手習いをする", desc: "才↑↑ 徳↑", eff: { sai: 3, toku: 0.5, hp: -0.2 } },
      { id: "c_help", label: "父について田と郷を見回る", desc: "財↑ 縁↑", eff: { inc: 0.08, en: 1 } }
    ];
    if (s.st === "hinin") return [
      { id: "c_kojiki", label: "大人について物乞いに出る", desc: "財↑ 体↓", eff: { inc: 0.12, hp: -0.4 } },
      { id: "c_run", label: "河原や浜を走り回る", desc: "体↑ 川や海が危ない", eff: { hp: 1.8, risk: 0.004, riskC: "溺死", riskD: "夏の川遊びでした。" } }
    ];
    return [
      { id: "c_help", label: "親の仕事を手伝う", desc: "財↑ 体↓", eff: { inc: 0.12, hp: -0.3 } },
      { id: "c_run", label: "野山を走り回る", desc: "体↑ 川や崖が危ない", eff: { hp: 1.8, risk: 0.004, riskC: "溺死", riskD: "夏の川遊びでした。" } },
      { id: "c_tera", label: "寺の稚児として手習いをする", desc: "才↑ 徳↑", eff: { sai: 2.5, toku: 1, inc: -0.05 } }
    ];
  }
  if (s.st === "so") {
    const o = [
      { id: "s_gyo", label: "厳しい修行に励む", desc: "徳↑↑ 体↓", eff: { toku: 4, hp: -0.8 } },
      { id: "s_kaji", label: "加持祈祷で稼ぐ", desc: "財↑ 縁↑", eff: { inc: 0.6, en: 2, toku: 0.5 } },
      { id: "s_nen", label: "ひたすら南無阿弥陀仏を唱える（専修念仏）", desc: "徳↑ 体→ 時に弾圧される", eff: { toku: 2.5, nembutsu: 1 } },
      { id: "s_sha", label: "経を書き写す（写経）", desc: "才↑ 徳↑", eff: { sai: 2, toku: 1.5 } },
      { id: "s_kanjin", label: "橋や寺の修理のために勧進して回る", desc: "縁↑ 体↓", eff: { en: 2.5, toku: 1, hp: -0.6, inc: 0.1 } }
    ];
    if (y >= 1191) o.push({ id: "s_zen", label: "坐禅に打ち込む（禅）", desc: "徳↑ 才↑ 体↓", eff: { toku: 2, sai: 1.5, hp: -0.3 } });
    if (y >= 1253) o.push({ id: "s_daimoku", label: "辻に立ち、南無妙法蓮華経を説く（題目）", desc: "徳↑ 縁↑ 他宗の者とよく揉める", eff: { toku: 2, en: 1, risk: 0.004, riskC: "辻説法の諍いで", riskD: "石が飛んできました。" } });
    if (y >= 1240) o.push({ id: "s_ritsu", label: "律僧として戒を守り、非人や病人に施す", desc: "徳↑↑ 財↓", eff: { toku: 3.5, inc: -0.2, ritsu: 1 } });
    if (s.flags.jishu) o.push({ id: "s_odori", label: "念仏札を配り、踊り念仏で国々を遊行する", desc: "徳↑↑ 縁↑ 体↓ 道中が危ない", eff: { toku: 3, en: 1.5, hp: -0.8, risk: 0.004, riskC: "遊行の途中の行き倒れ", riskD: "次の宿まで、あと一里でした。" } });
    if (!m) o.push({ id: "s_bodai", label: "亡き人の菩提を弔う", desc: "徳↑↑", eff: { toku: 3 } });
    o.push({ id: "s_gaku", label: "経論の学問に打ち込む（学侶の務め）", desc: "才↑↑ 体↓", eff: { sai: 3, hp: -0.3 } });
    o.push({ id: "s_kyoke", label: "門徒の家々を回り、念仏や教えを語り合う", desc: "縁↑↑ 徳↑", eff: { en: 2.5, toku: 1 } });
    const sk = s.flags.sect;
    if (!sk) return o.filter(p => !["s_gaku", "s_kyoke"].includes(p.id));
    const keep = SECT_PLANS[sk] || [];
    const out = o.filter(p => keep.includes(p.id) || p.id === "s_bodai");
    if (sectTopish(s)) out.push({ id: "s_ju", label: { kenmitsu: "院や公家の祈祷を引き受ける（僧綱の務め）", zen: "寺を預かり、檀那の法要を営む", soto: "寺を預かり、檀那の法要を営む", jodo: "門徒を集めて、念仏の集まりを開く", shinran: "門徒を集めて、念仏の集まりを開く", ji: "道場を守り、遊行の時衆を迎える", nichiren: "檀那の家々を回り、法華経を説く", ritsu: "末寺を巡り、戒を授ける" }[sk], desc: "財↑ 縁↑", eff: { inc: 0.5, en: 1.5 } });
    if (sectTopish(s) && !m) out[out.length - 1] = Object.assign(out[out.length - 1], { label: "庵に女たちを迎え、ともに勤める" });
    if (sk === "shinran" && !s.married && a < 40) wed(out);
    return out;
  }
  if (s.st === "furo") {
    const o = [
      { id: "f_sho", label: "よその荘園に潜り込んで働く", desc: "財↑", eff: { inc: 0.3, hp: -0.8 } },
      { id: "f_hijiri", label: "聖（ひじり）を名乗って托鉢する", desc: "徳↑ 財↓", eff: { toku: 2, inc: -0.2 } },
      { id: "f_tou", label: "夜討ち・強盗の仲間に加わる", desc: "財↑↑ 徳↓↓ とても危険", eff: { inc: 1.2, toku: -4, risk: 0.04, riskC: "捕らえられて斬られ", riskD: "首は、六波羅の前の河原に懸けられました。" } }
    ];
    if (y >= 1250 && m) o.push({ id: "f_akuto", label: "悪党の一味に加わり、荘園に押し入る", desc: "財↑↑ 縁↑ 徳↓ 危険", eff: { inc: 0.9, en: 1, toku: -2.5, akuto: 1, risk: 0.025, riskC: "悪党として討たれて", riskD: "六波羅から、使節が兵を連れて来ました。" } });
    return o;
  }
  if (s.st === "bushi") return [
    { id: "b_juu", label: "主人の供をして番役と合戦に出る", desc: "縁↑ 財↑ 危険 小競り合いが増える", eff: { en: 2, inc: 0.2, war: 0.3, fight: 0.08 } },
    { id: "b_bu", label: "弓馬の道を磨く", desc: "体↑ 縁↑ 戦では強い", eff: { hp: 1, en: 1.5, war: -0.4 } },
    { id: "b_den", label: "主人から預かった田を耕す", desc: "財↑ 体↓", eff: { inc: 0.3, hp: -0.6 } }
  ];
  if (s.st === "gokenin") {
    const o = [];
    if (m) {
      o.push({ id: "k_kyuba", label: "弓馬の道を磨く（流鏑馬・笠懸・犬追物）", desc: "体↑ 縁↑ 戦では強い", eff: { hp: 1, en: 1.5, war: -0.4 } });
      o.push({ id: "k_ryo", label: "地頭として所領の経営に励む", desc: "財↑ 荘園領主と揉めやすい", eff: { inc: 0.35, jitoKeiei: 1 } });
      if (y <= 1333) o.push({ id: "k_kama", label: "鎌倉に詰めて、将軍の御所に出仕する", desc: "縁↑↑ 財↓ 恩賞の口が近い", eff: { en: 3.5, inc: -0.25, kama: 1 } });
      if (y >= 1221 && y <= 1333) o.push({ id: "k_zaikyo", label: "京に詰めて、六波羅に仕える（在京人）", desc: "縁↑ 才↑ 財↓", eff: { en: 2, sai: 1.5, inc: -0.2 } });
      if (s.flags.shugodai) o.push({ id: "k_shugodai", label: "守護代として、国の検断にあたる", desc: "縁↑ 財↑ 追捕の戦が増える", eff: { en: 2, inc: 0.3, fight: 0.12 } });
      if (s.flags.farShoryo) o.push({ id: "k_shinpo", label: "新恩の郷に下って、自ら差配する", desc: "財↑↑ 体↓ 土地の荘官と揉めやすい", eff: { inc: 0.45, hp: -0.3, fight: 0.1 } });
      if (y >= 1185) o.push({ id: "k_sosho", label: "所領の境を争い、訴訟に打ち込む", desc: "才↑ 財↓ 勝てば所領が増えるかも", eff: { sai: 1.5, inc: -0.15, sosho: 1 } });
      o.push({ id: "k_bud", label: "氏寺と氏神の祭りを盛り立てる", desc: "徳↑ 縁↑ 財↓", eff: { toku: 2, en: 1.5, inc: -0.15 } });
    } else {
      o.push({ id: "kf_ie", label: "家の内を取り仕切る", desc: "財↑ 縁↑", eff: { inc: 0.15, en: 1 } });
      o.push({ id: "kf_waka", label: "和歌と手習いに親しむ", desc: "才↑↑", eff: { sai: 3 } });
      o.push({ id: "kf_bud", label: "仏道に励む", desc: "徳↑↑", eff: { toku: 3.5 } });
      if (s.flags.joJito) o.push({ id: "kf_jito", label: "女地頭として代官を差配する", desc: "財↑ 才↑", eff: { inc: 0.3, sai: 1 } });
      if (s.flags.gokeHead) o.push({ id: "kf_goke", label: "後家として、一族と所領を差配する", desc: "縁↑↑ 財↑", eff: { en: 2.5, inc: 0.2 } });
    }
    wed(o);
    return o;
  }
  if (isNoble(s) || s.st === "kanjin") {
    if (m) {
      const shinno = s.st === "kouzoku";
      const o = [
        { id: "n_work", label: shinno ? "儀式や行事に親王として連なる" : "出仕して真面目に勤める", desc: shinno ? "縁↑" : "出世↑ 縁↑", eff: { en: 1.2, promo: 0.06 } },
        { id: "n_waka", label: "和歌の道に打ち込む", desc: "才↑↑ 縁↑", eff: { sai: 3, en: 1, promo: 0.02 } },
        { id: "n_imi", label: "物忌みと称して休む", desc: "体↑ 出世↓", eff: { hp: 1.5, promo: -0.05, en: -0.5 } }
      ];
      if (!shinno) o.splice(1, 0, { id: "n_in", label: "院の御所に仕え、近臣をめざす", desc: "出世↑↑ 縁↑↑ 財↓", eff: { en: 3, promo: 0.1, inc: -0.3 } });
      if (!shinno && y >= 1221 && y <= 1333) o.push({ id: "n_kanto", label: "関東（幕府）とのつながりを求める", desc: "縁↑ 財↑ 公家仲間の目は冷たい", eff: { en: 1.5, inc: 0.15, promo: 0.02 } });
      if (s.st === "kanjin") {
        const kg = kagyoOf(s);
        if (kg) o.push({ id: "k_kagyo", label: "家の道（" + kg.name + "）を磨く", desc: "才↑↑ 出世↑ 家業の仕事が回ってくる", eff: { sai: 2.5, promo: 0.03, kagyo: 1 } });
        if (a < 40 && y >= 1185 && y <= 1330) o.push({ id: "k_kamagesu", label: "鎌倉へ下り、幕府の文筆の役人として仕える", desc: "財↑↑ 縁↑ 京には帰りにくい", eff: { inc: 0.5, en: 1, kamaBugyo: 1 } });
      }
      if (s.st === "kugyo" || (s.rank >= 14 && !shinno)) {
        o.push({ id: "kg_nikki", label: "日記をつけ、儀式の先例を究める", desc: "才↑ 縁↑", eff: { sai: 2, en: 1 } });
        if (a >= 40) o.push({ id: "kg_tera", label: "寺を建て、仏事に財を注ぐ", desc: "徳↑↑↑ 財↓↓", eff: { toku: 5, inc: -0.5 } });
      }
      if (a >= 45) o.push({ id: "n_bud", label: "仏道に心を寄せる", desc: "徳↑↑", eff: { toku: 3, promo: -0.03 } });
      return o;
    }
    const of = [];
    if (s.st === "kizoku" || s.st === "kanjin" || s.st === "kugyo") of.push({ id: "nf_nyobo", label: "女房として宮仕えする", desc: "縁↑↑ 才↑ 財↑", eff: { en: 3, sai: 1.5, inc: 0.15, nyobo: 1 } });
    if ((s.st === "kugyo" || s.st === "kizoku") && s.married) of.push({ id: "nf_kita", label: "北の方として家と子どもたちを取り仕切る", desc: "縁↑ 財↑", eff: { en: 1.5, inc: 0.2 } });
    if (s.st === "kouzoku") of.push({ id: "nf_kangen", label: "琴と和歌に親しみ、静かに暮らす", desc: "才↑ 徳↑", eff: { sai: 2, toku: 1 } });
    if (s.st === "kouzoku") of.push({ id: "nf_gyoji", label: "院や女院の御所の催しに連なる", desc: "縁↑↑", eff: { en: 2.4 } });
    of.push({ id: "nf_mono", label: "物語と歌集を読みふける", desc: "才↑↑", eff: { sai: 3 } });
    if (!s.married && s.st !== "kouzoku") of.push({ id: "nf_otoko", label: "文を寄こす男を品定めする", desc: "結婚↑ 縁↑", eff: { en: 1, marry: 0.2 } });
    of.push({ id: "nf_bud", label: "仏道に励む", desc: "徳↑↑", eff: { toku: 3.5 } });
    return of;
  }
  if (s.st === "gozoku") {
    const gesu = s.tier && s.tier.id === "gesu" && s.st === s.birthStatus;
    const o = [];
    if (gesu) o.push({ id: "z_sho", label: "荘官として荘園の年貢を取りまとめる", desc: "縁↑ 財↑ 領主と百姓と地頭の板挟み", eff: { en: 1.5, inc: 0.25, hp: -0.3, sho: 1 } });
    o.push({ id: "z_kai", label: "荒れ野を切り開いて田にする（開発）", desc: "財↓ のちに財↑↑ 体↓", eff: { inc: -0.2, hp: -0.4, kai: 1 } });
    o.push({ id: "z_ryo", label: "百姓に米や銭を貸して利を取る", desc: "財↑ 恨まれやすい", eff: { inc: 0.35, en: -0.5 } });
    o.push({ id: "z_kyo", label: "荘園領主の寺社や公家に付け届けをする", desc: "縁↑↑ 財↓", eff: { en: 3, inc: -0.3 } });
    o.push({ id: "z_matsuri", label: "氏神の祭りと氏寺を盛り立てる", desc: "徳↑ 縁↑ 財↓", eff: { toku: 2, en: 1.5, inc: -0.15 } });
    if (m) o.push({ id: "p_bu", label: "郎従を養い、弓馬を磨く", desc: "体↑ 縁↑ 戦では強い", eff: { hp: 1, en: 1.5, war: -0.4, bu: 1 } });
    if (!m && s.flags.gokeHead) o.push({ id: "kf_goke", label: "後家として、一族と所領を差配する", desc: "縁↑↑ 財↑", eff: { en: 2.5, inc: 0.2 } });
    if (m && y >= 1250) o.push({ id: "z_akuto", label: "近くの悪党と通じ、荘園領主に逆らう", desc: "財↑ 縁↑ 徳↓ 六波羅に睨まれる", eff: { inc: 0.4, en: 1, toku: -1.5, akuto: 1, risk: 0.012, riskC: "悪党として討たれて", riskD: "六波羅の使節は、思ったより本気でした。" } });
    wed(o);
    return o;
  }
  if (s.st === "hinin") {
    const o = [
      { id: "h_kojiki", label: "寺の門前や道ばたで物乞いをする", desc: "財↑ 体↓", eff: { inc: 0.2, hp: -0.4 } },
      { id: "h_soso", label: "葬送や清掃の仕事を引き受ける", desc: "財↑↑ 体↓ 徳↑", eff: { inc: 0.45, hp: -0.6, toku: 0.5 } },
      { id: "h_gei", label: "辻で芸をして銭をもらう", desc: "才↑ 財↑", eff: { sai: 1.5, inc: 0.15 } }
    ];
    if (y >= 1240) o.push({ id: "h_ritsu", label: "律僧の施しの場に通い、戒を受ける", desc: "徳↑↑ 体↑", eff: { toku: 3, hp: 0.6 } });
    if ((s.flags.hl || 0) >= 3) o.push({ id: "h_sotsu", label: "宿の若い者を率いて、葬送や警固の仕事を請け負う", desc: "財↑↑ 縁↑ 体↓", eff: { inc: 0.5, en: 1, hp: -0.4 } });
    wed(o);
    return o;
  }
  if (s.st === "kugutsu") {
    const o = m ? [
      { id: "q_gei", label: "人形遣いと曲芸の芸を磨く", desc: "才↑ 財↑", eff: { sai: 2, inc: 0.15 } },
      { id: "q_kari", label: "弓で狩りをする", desc: "財↑ 体↑", eff: { inc: 0.2, hp: 0.6 } }
    ] : [
      { id: "q_imayo", label: "今様と白拍子の舞を磨く", desc: "才↑↑ 名が上がれば貴人に召されることも", eff: { sai: 3, hp: -0.2 } }
    ];
    o.push({ id: "q_tabi", label: "宿から宿へ旅をして稼ぐ", desc: "財↑ 縁↑ 体↓ 道中が危ない", eff: { inc: 0.35, en: 1.5, hp: -0.6, risk: 0.004, riskC: "旅の途中の行き倒れ", riskD: "次の宿まで、あと一里でした。" } });
    o.push({ id: "q_utage", label: "武士や公家の酒宴に呼ばれて稼ぐ", desc: "財↑↑ 縁↑ 体↓ 徳↓", eff: { inc: 0.5, en: 1, hp: -0.8, toku: -0.5 } });
    o.push({ id: "q_ketsuen", label: "寺に参って仏と縁を結ぶ", desc: "徳↑↑ 財↓", eff: { toku: 3, inc: -0.15 } });
    if (s.flags.choja) o.push({ id: "q_choja", label: "宿の長者として、旅の客を迎える", desc: "財↑↑ 縁↑", eff: { inc: 0.4, en: 1.5 } });
    return o;
  }
  // 百姓・漁民・町の民
  const o = [
    { id: "p_hard", label: "ひたすら働く", desc: "財↑↑ 体↓", eff: { inc: 0.4, hp: -1.4 } },
    { id: "p_mid", label: "ほどほどに働く", desc: "変化なし", eff: {} },
    { id: "p_tera", label: y >= 1175 ? "念仏を唱え、寺の講に通う" : "寺に通い、念仏を唱える", desc: "徳↑↑ 財↓", eff: { toku: 3, inc: -0.15, nembutsu: 1 } }
  ];
  wed(o);
  if (s.st === "gyomin" && !m) o[0] = { id: "p_iso", label: "浜や磯で貝や海藻をとる", desc: "財↑ 体↓", eff: { inc: 0.4, hp: -0.8 } };
  if (s.st === "gyomin" && m) o[0] = { id: "p_sea", label: "遠くの漁場まで舟を出す", desc: "財↑↑ 海が危ない", eff: { inc: 0.6, risk: 0.012, riskC: "海難", riskD: "その日の海は、朝だけ穏やかでした。" } };
  if (s.st === "kyomin") {
    o[1] = { id: "p_ichi", label: "見世棚や市で商いをする", desc: "財が大きく増えたり減ったり", eff: { gamble: 1 } };
    o.push({ id: "p_yashiki", label: s.region === "kamakura" ? "御家人の屋敷で下働きをする" : "公家の屋敷で下働きをする", desc: "縁↑ 財↑", eff: { en: 2, inc: 0.15, yashiki: 1 } });
    o.push({ id: "p_shoku", label: "職人の見習いをする（鍛冶・番匠）", desc: "才↑↑ 体↓ 才が伸びるほど稼ぎ↑", eff: { sai: 2.6, inc: 0.1, hp: -0.4 } });
    if (s.region === "kamakura") o.push({ id: "p_hama", label: "由比ヶ浜で荷揚げの仕事をする", desc: "財↑ 体↓ 艀（はしけ）は危ない", eff: { inc: 0.3, hp: -0.8, risk: 0.004, riskC: "荷揚げの艀がひっくり返って", riskD: "浜は遠浅で、大きな船は沖に止まるしかありませんでした。" } });
  }
  if (!m && a < 60 && (s.st === "nomin" || s.st === "kyomin" || s.st === "gyomin")) o.push({ id: "p_hisagi", label: s.st === "gyomin" ? "販女として、魚を桶に入れて売り歩く" : s.st === "kyomin" ? "販女として、町を売り歩く" : "販女として、薪や作物を町へ売りに行く", desc: "財↑ 縁↑ 体↓", eff: { inc: 0.25, en: 1.2, hp: -0.4 } });
  if (s.st === "kyomin" && s.flags.daiku) o.push({ id: "p_daiku", label: "大工として、寺社の作事を請け負う", desc: "財↑↑ 体↓", eff: { inc: 0.5, hp: -0.4 } });
  if (s.st === "kyomin" && s.flags.kashi) o.push({ id: "p_kashi", label: "借上として、証文の取り立てに回る", desc: "財↑↑ 縁↓ 徳↓", eff: { inc: 0.45, en: -1, toku: -0.5 } });
  if (s.st === "gyomin" && s.flags.tone) o.push({ id: "p_tone", label: "刀禰として、浦の公事を取りまとめる", desc: "縁↑↑ 財↑", eff: { en: 2.2, inc: 0.1 } });
  const ntier = s.st === "nomin" && s.tier && s.st === s.birthStatus ? s.tier.id : null;
  if (s.st === "nomin" && (ntier === "myoshu" || s.flags.myoshu)) {
    o.push({ id: "f_kashi", label: "近隣に米を貸して利を取る（出挙）", desc: "財↑ 縁↓ 徳↓", eff: { inc: 0.3, en: -0.5, toku: -0.5 } });
    o.push({ id: "f_tone", label: "名主として村の争いを収め、百姓をまとめる", desc: "縁↑↑", eff: { en: 2.5 } });
  }
  if (s.st === "nomin" && (ntier === "poor" || ntier === "sakunin")) {
    o.push({ id: "f_yatoi", label: "名主の田を手伝って食いつなぐ", desc: "財↑ 体↓", eff: { inc: 0.15, hp: -0.8 } });
    o.push({ id: "f_takigi", label: "山で薪や木の実を集めて市で売る", desc: "財↑ 山は危ない", eff: { inc: 0.12, hp: -0.3, risk: 0.003, riskC: "山で足を滑らせて", riskD: "薪の重さで、踏ん張りがききませんでした。" } });
  }
  if (s.st === "nomin" && a < 60) o.push({ id: "p_kufu", label: "田の作り方を工夫する（用水や肥やし）", desc: "才↑↑ 体↓ 才が伸びるほど稼ぎ↑", eff: { sai: 2.6, hp: -0.3 } });
  if (s.st === "nomin" && ["kinai", "saigoku", "kyushu"].includes(s.region)) o.push({ id: "p_nimo", label: "稲を刈ったあとの田に麦をまく（二毛作）", desc: "財↑↑ 体↓", eff: { inc: 0.35, hp: -0.9, nimo: 1 } });
  if (s.st === "gyomin" && a < 60) o.push({ id: "p_umi", label: "年寄りの漁師に、潮と魚の読み方を習う", desc: "才↑↑ 才が伸びるほど嵐に遭いにくく稼ぎ↑", eff: { sai: 2.6 } });
  return o;
}
const PLAN_SHORT = {
  g_serve: "主人に尽くす", g_work: "黙々と働く", g_run: "逃げる準備", g_ushi: "牛飼", g_oku: "奥向きの雑用", g_kyo: "経を聞き覚える", g_uma: "馬引き",
  c_kanseki: "漢籍を学ぶ", c_waka: "和歌と管弦", c_help: "親の手伝い", c_run: "野山で遊ぶ", c_tera: "寺で手習い", c_kyuba: "小弓と乗馬", c_tenarai: "寺で手習い", c_kojiki: "物乞いについていく",
  s_gyo: "修行", s_kaji: "加持祈祷", s_nen: "専修念仏", s_sha: "写経", s_kanjin: "勧進", s_zen: "坐禅", s_daimoku: "辻で題目", s_ritsu: "律僧として施す", s_odori: "踊り念仏の遊行", s_bodai: "菩提を弔う",
  f_sho: "荘園で働く", f_hijiri: "托鉢", f_tou: "夜討ち強盗", f_akuto: "悪党に加わる",
  b_juu: "主人の供", b_bu: "弓馬の道", b_den: "預かり田を耕す",
  k_kyuba: "弓馬の道", k_ryo: "地頭として経営", k_kama: "鎌倉に出仕", k_zaikyo: "六波羅に仕える", k_sosho: "訴訟", k_shugodai: "守護代の検断", k_shinpo: "新恩の郷を差配", k_bud: "氏寺と氏神", kf_ie: "家の内を差配", kf_waka: "和歌と手習い", kf_bud: "仏道", kf_jito: "女地頭として差配",
  n_work: "真面目に出仕", n_in: "院の近臣をめざす", n_waka: "和歌の道", n_imi: "物忌みで休む", n_kanto: "関東とつながる", n_bud: "仏道",
  k_kagyo: "家の道を磨く", k_kamagesu: "鎌倉の文筆役人", kg_nikki: "日記と先例", kg_tera: "寺を建てる",
  nf_nyobo: "宮仕え", nf_kita: "北の方", nf_kangen: "琴と和歌", nf_mono: "物語と歌集", nf_otoko: "男の品定め", nf_bud: "仏道",
  z_sho: "荘官の務め", z_kai: "荒れ野を開く", z_ryo: "貸して利を取る", z_kyo: "領主へ付け届け", z_matsuri: "氏神の祭り", p_bu: "弓馬を磨く", z_akuto: "悪党と通じる",
  h_kojiki: "物乞い", h_soso: "葬送と清掃", h_gei: "辻芸", h_ritsu: "律僧の施し",
  q_gei: "人形と曲芸", q_kari: "狩り", q_imayo: "今様と舞", q_tabi: "宿から宿へ", q_utage: "酒宴に呼ばれる", q_ketsuen: "寺で結縁",
  s_gaku: "経論の学問", s_kyoke: "門徒を回る", s_ju: "寺の務め", nf_gyoji: "御所の催し", kf_goke: "後家として差配", h_sotsu: "宿の仕事を率いる", q_choja: "長者として客を迎える", p_hisagi: "販女", p_daiku: "作事の請負", p_kashi: "証文の取り立て", p_tone: "刀禰の務め",
  p_mid: "ほどほどに働く", p_tera: "念仏と講", p_sea: "遠くの漁場", p_iso: "磯の採集", p_ichi: "商い", p_yashiki: "屋敷の下働き", p_shoku: "職人見習い", p_hama: "浜の荷揚げ",
  f_kashi: "米を貸す", f_tone: "名主の務め", f_yatoi: "名主の田の手伝い", f_takigi: "薪と木の実", p_kufu: "田の工夫", p_nimo: "二毛作", p_umi: "海を習う"
};
function planShort(p, s) {
  if (p.id === "c_play") return s.sex === "m" ? "蹴鞠と遊び" : "雛遊び";
  if (p.id === "p_hard") return "ひたすら働く";
  if (p.id === "p_endan") return s.sex === "m" ? "嫁探し" : "縁談を待つ";
  return PLAN_SHORT[p.id] || p.label;
}
function planOptions(s) {
  if (!s.alive || s.age < 6) return [];
  return plansFor(s).map(p => Object.assign({}, p, { short: planShort(p, s) }));
}
function setPlan(s, id) {
  const p = plansFor(s).find(x => x.id === id);
  if (!p || (s.plan && s.plan.id === id)) return null;
  s.plan = p; s.planAge = s.age;
  const l = { age: s.age, year: s.year, t: "過ごし方を「" + p.label + "」に変えました。", k: "choice" };
  s.logs.push(l);
  return l;
}
function planPrompt(s) {
  const opts = planOptions(s);
  if (!opts.length) return null;
  const seen = s.flags.seenPlans || (s.flags.seenPlans = []);
  const fresh = opts.filter(p => !seen.includes(p.id));
  const invalid = !s.plan || !opts.some(p => p.id === s.plan.id);
  if (!fresh.length && !invalid) return null;
  fresh.forEach(p => seen.push(p.id));
  let lead;
  if (!s.plan) lead = "数えで" + (s.age + 1) + "。物心がつきました。この先をどう過ごしますか。選んだあとも、画面下のボタンでいつでも変えられます。";
  else if (invalid) lead = "暮らしが変わりました。これからどう過ごしますか。";
  else lead = "新しい過ごし方を選べるようになりました（" + fresh.map(p => "「" + p.label + "」").join("、") + "）。どうしますか。";
  const options = opts.map(p => ({ label: p.label + (fresh.length && !invalid && fresh.some(f => f.id === p.id) ? "（新）" : ""), desc: p.desc + "　" + planHint(p.eff), apply: (st) => { st.plan = plansFor(st).find(x => x.id === p.id); st.planAge = st.age; return ["過ごし方を「" + p.label + "」にしました。"]; } }));
  if (!invalid) options.unshift({ label: "今のまま「" + s.plan.label + "」を続ける", desc: "変えない", apply: () => [] });
  return { kind: "plan", title: "過ごし方", lead, options };
}
function ensurePlan(s) {
  const opts = planOptions(s);
  if (!opts.length) return;
  if (s.plan && opts.some(p => p.id === s.plan.id)) return;
  const first = !s.plan;
  const def = opts.find(p => p.id === "p_mid") || opts.find(p => p.id === "n_work") || opts[0];
  s.plan = plansFor(s).find(p => p.id === def.id);
  log(s, first ? "これからの過ごし方は「" + def.label + "」。画面下のボタンで、いつでも変えられます。" : "暮らしが変わったので、過ごし方を「" + def.label + "」にしました。", "choice");
}
function isMilestone(a) { return a === 6 || a === 12 || (a >= 15 && a % 5 === 0); }

/* ---------------- 財の使い道（節目ごと） ---------------- */
/* ---------------- 財の使い道（いつでも） ---------------- */
function spendFor(s) {
  const k = sc(s), W = s.wealth, o = [], y = s.year;
  const opt = (label, desc, cost, fn) => o.push({ label, desc: desc + (cost > 0 ? "（財 " + fmtW(cost) + "）" : ""), cost, disabled: cost > 0 && W < cost, reason: "財が足りない", apply: (st) => { st.wealth -= cost; return fn(st); } });
  opt("蓄えておく", "何もしない", 0, () => ["財を蓄えておくことにしました。"]);
  if (s.st !== "hinin") opt("寺社に寄進する", "徳↑↑", 2 * k, (st) => { adj(st, { toku: 9 }); return ["寺に寄進しました。功徳を積みました。住職の暮らしも少し良くなりました。" + kanjinNote()]; });
  else opt("律僧の施行の場に、拾った銭を供える", "徳↑↑", 0.4, (st) => { adj(st, { toku: 9 }); return ["拾い集めた銭を、仏前に供えました。施しを受ける側が施すのを見て、律僧が少し驚いていました。"]; });
  if (isNoble(s) || isBuke(s) || (s.tier && s.tier.id === "kashiage")) {
    opt("宋から渡った薬を買い求める", "体↑↑", 3 * k, (st) => { adj(st, { hp: 12 }); return ["博多の商人が宋から持ち込んだという薬（唐物）を買い求めました。中身はよく分かりませんが、効いた気がします。"]; });
  } else {
    opt("薬草を煎じて飲む", "体↑", 0.6, (st) => { adj(st, { hp: 5 }); return ["山で採れた薬草を煎じて飲みました。苦いので効いていると信じています。"]; });
  }
  opt("陰陽師に祓いを頼む", "効果は運しだい", 1.2 * k, (st) => {
    if (R() < 0.5) { adj(st, { hp: 4 }); return ["陰陽師が祓いをしました。なんとなく体が軽くなりました。"]; }
    return ["陰陽師が祓いをしました。特に何も起きませんでした。陰陽師は満足そうでした。"];
  });
  if (s.st === "so") opt("法会を開いて人々にふるまう", "縁↑↑ 徳↑", 2 * k, (st) => { adj(st, { en: 8, toku: 2 }); return ["法会を開きました。集まった人の目当ては、主に読経のあとの食事でした。"]; });
  else opt(isNoble(s) ? "宴を開いて贈り物をする" : (isBuke(s) ? "一族と郎従に酒をふるまう（椀飯）" : "酒と餅をふるまう"), "縁↑↑", 2 * k, (st) => { adj(st, { en: 9 }); return [isNoble(st) ? "宴を開きました。翌日には誰が来たかより、誰が来なかったかが噂になりました。" : isBuke(st) ? "一族と郎従を集め、酒と肴をふるまいました。次の合戦で、誰が先に駆けてくれるかが決まる席です。" : "近所に酒と餅をふるまいました。次に困ったとき、誰かが助けてくれるかもしれません。"]; });
  if (s.st === "nomin") {
    if (!s.flags.ox) opt("田を耕す牛を手に入れる", "以後ずっと財↑", 4, (st) => { st.flags.ox = 1; return ["牛を手に入れました。家族の中で一番大事に扱われています。"]; });
    if (!s.flags.tools) opt("鉄の鋤と鍬をそろえる", "以後ずっと財↑", 2, (st) => { st.flags.tools = 1; return ["鉄の鋤と鍬をそろえました。木の鍬とは、土の起き方がまるで違います。"]; });
  }
  if (s.st === "gozoku" || s.st === "gokenin") {
    opt("荒れ地を開いて新しい田にする", "以後ずっと財↑", 12, (st) => { st.flags.konden = (st.flags.konden || 0) + 1; return ["荒れ地を開いて、新しい田にしました。開いた田の年貢を、領主とどう分けるかは、これから揉めます。"]; });
  }
  // ---- 財が貯まったときの使い道 ----
  const nonPoor = !["genin", "furo", "hinin"].includes(s.st);
  if (nonPoor && s.age >= 20 && (s.flags.houseY || -99) <= y - 15) opt(isNoble(s) ? "屋敷を造り替える" : (isBuke(s) ? "館を構え直し、堀をめぐらせる" : "家を建て替える"), "体↑ 縁↑ 住まいが立派になる", 6 * k, (st) => { st.flags.houseY = st.year; st.flags.house = 1; adj(st, { hp: 3, en: 3 }); return [isNoble(st) ? "屋敷を造り替えました。庭の池は、前より少し小さくなりました。時代です。" : isBuke(st) ? "板葺の館を建て直し、まわりに堀と土塁をめぐらせました。門の上には、矢を射るための櫓も上げました。" : "太い柱の家を建てました。近所の者が見物に来ました。"]; });
  if (["nomin", "gozoku", "gokenin"].includes(s.st) && s.age >= 18) opt(s.st === "gokenin" ? "他家の所領を買い取る" : "田を買い足す", "以後ずっと財↑", (s.st === "nomin" ? 5 : 10) * k, (st) => { st.flags.land = (st.flags.land || 0) + 1; if (st.st === "gokenin" && st.year < 1297) (st.flags.gkBuy = st.flags.gkBuy || []).push(st.year); return [st.st === "gokenin" ? "困窮した御家人から、郷の一部を買い取りました。売券の文言は、念入りに確かめました。" + (st.year < 1297 ? "" : "徳政令のことは、考えないことにしました。") : "隣の家から田を買い取りました。売券には、名主が請人（保証人）として名を連ねました。"]; });
  if ((s.st === "gozoku" || s.st === "gokenin" || (s.st === "nomin" && (s.flags.myoshu || (s.tier && s.tier.id === "myoshu")))) && s.age >= 20 && W >= 8 * k) opt("下人を買い取る", "以後ずっと財↑ 徳↓", 6 * k, (st) => { st.flags.genin = (st.flags.genin || 0) + 1; adj(st, { toku: -3 }); return ["下人をひとり買い取りました。譲り状には、田や馬と並んで、その人の名が書いてありました。"]; });
  if (nonPoor && W >= 15 * k) opt("仏像を造らせて寺に納める", "徳↑↑↑ 縁↑", 8 * k, (st) => { adj(st, { toku: 15, en: 3 }); return ["仏師に阿弥陀仏の像を造らせ、寺に納めました。像の胎内に、あなたの名を書いた紙が納められました。" + kanjinNote()]; });
  if ((isNoble(s) || isBuke(s)) && W >= 40 * k && !s.flags.amidado) opt(isBuke(s) ? "館の近くに持仏堂を建てる" : "阿弥陀堂を建てる", "徳↑↑↑↑ 縁↑↑", 25 * k, (st) => { st.flags.amidado = 1; adj(st, { toku: 30, en: 8 }); return [isBuke(st) ? "館の近くに持仏堂を建て、阿弥陀仏を安置しました。最期は、ここで迎えるつもりです。" : "屋敷の隣に阿弥陀堂を建てました。最期は、ここで阿弥陀仏を拝みながら迎えるつもりです。"]; });
  if (isNoble(s) && s.sex === "m" && !s.flags.kuruma) opt("牛車を新調する", "縁↑", 4 * k, (st) => { st.flags.kuruma = 1; adj(st, { en: 4 }); return ["簾も下簾も新しい、立派な牛車を誂えました。乗る機会は、昔より減りました。"]; });
  if (isNoble(s) && s.children.some(c => c.alive && c.sex === "f" && s.year - c.y >= 6 && s.year - c.y <= 16) && !s.flags.dEdu) opt("娘に琴と手習いの師をつける", "入内や宮仕えに有利", 3 * k, (st) => { st.flags.dEdu = 1; adj(st, { en: 2 }); return ["娘に、琴と手習いと和歌の師をつけました。"]; });
  if ((isBuke(s) || s.st === "gyomin") && s.sex === "m" && !s.flags.goodHorse && s.age >= 15 && s.st !== "gyomin") opt("よい馬を買う", "合戦や番役で死ににくくなる", 4 * k, (st) => { st.flags.goodHorse = 1; adj(st, { en: 2 }); return ["奥州の名馬を買い求めました。馬が逃げ足を決めることもあります。"]; });
  if (isBuke(s) && s.sex === "m" && !s.flags.yoroi && s.age >= 15) opt("鎧と太刀を新調する", "合戦で死ににくくなる 縁↑", 5 * k, (st) => { st.flags.yoroi = 1; adj(st, { en: 2 }); return ["大鎧と太刀を新調しました。恩賞をもらうには、まず目立たなければなりません。"]; });
  if (s.st === "gyomin" && !s.flags.bigboat) opt("大きな舟を新調する", "以後ずっと財↑ 舟持ちになる", 6, (st) => { st.flags.bigboat = 1; return ["人を乗せて漁に出られる、大きな舟を新調しました。今日からあなたも舟持ちです。"]; });
  if (s.st === "kyomin" && !s.flags.shop) opt("見世棚を構える", "以後ずっと財↑", 5, (st) => { st.flags.shop = 1; return ["家の端に棚をしつらえ、品を並べて売る見世棚を構えました。毎朝、同じ場所で同じ顔ぶれに会います。"]; });
  if (nonPoor && yearTags(s).has("famine") && W >= 3 * k) opt("飢えた人々に粥をふるまう（施行）", "徳↑↑ 縁↑↑", 3 * k, (st) => { adj(st, { toku: 10, en: 6 }); return ["門の前で、飢えた人々に粥をふるまいました。列は、日暮れまで途切れませんでした。"]; });
  // ---- 財を元手にする ----
  if (nonPoor && W >= 4 * k) {
    const amt = Math.round(Math.min(W * 0.35, 20 * k) * 10) / 10;
    opt("近隣に米や銭を貸し付ける（出挙・利銭）", "毎年2割ほどの利息 取りはぐれや恨みも", amt, (st) => {
      st.loans = (st.loans || 0) + amt; adj(st, { toku: -2 });
      return ["近隣の家々に、米や銭を利息つきで貸し付けました。鎌倉時代には、稲だけでなく銭の貸し借り（利銭出挙）も広まっています。"];
    });
  }
  if ((s.st === "gokenin" || s.st === "gozoku") && s.age >= 18 && !(s.flags.shichi > 0)) opt("所領を質に入れて、借上から銭を借りる", "今は財↑↑ 毎年利息を払う 返せなければ所領を失う", -6 * k, (st) => { st.flags.shichi = 6 * k; return ["所領の証文を質に入れ、借上から銭を借りました。証文は借上の蔵に、利息の勘定はあなたの胸に、それぞれしまわれました。"]; });
  if (["kyomin", "gyomin", "gozoku", "gokenin", "kanjin", "kizoku", "kugyo", "nomin"].includes(s.st) && W >= 2 * k) {
    const t = {
      kyomin: ["宋銭で品を仕入れて売る", "仕入れた品が、よく売れました。", "仕入れた品が売れ残りました。"],
      gyomin: ["干物と塩を内陸の市へ運んで売る", "干物と塩が、山の村でよく売れました。", "運ぶ途中で荷が傷み、安く手放しました。"],
      gozoku: ["年貢の米を市で銭に換えて商う", "米の値が上がったところで、うまく売り抜けました。", "米の値が下がり、買い叩かれました。"],
      gokenin: ["馬を育てて売る", "育てた馬が、いい値で売れました。", "育てた馬が病で死にました。"],
      nomin: ["定期市（三斎市）で作物を売り買いする", "市の日に、作物がいい値で売れました。", "市の日に雨が降り、誰も来ませんでした。"]
    }[s.st] || ["博多に届く唐物を買い付けて転売する", "唐物が京でよく売れました。", "買い付けた唐物が、偽物でした。"];
    const amt = 2 * k;
    opt(t[0], "1年後に増えるか減るか", amt, (st) => { st.flags.trade = { amt, ok: t[1], ng: t[2] }; return [t[0].replace(/する$/, "") + "ことにしました。結果は一年後です。"]; });
  }
  if ((s.st === "nomin" || s.st === "gyomin") && !(s.flags.guard > 0)) opt("地頭の代官に付け届けをする", "数年は取り立てが緩む", 1.2 * k, (st) => { st.flags.guard = 5; return ["地頭の代官の館に、米と布を届けました。しばらくは、取り立てに来る使いの顔つきが穏やかになるはずです。"]; });
  if (s.st === "gokenin" && s.sex === "m" && s.age >= 20 && !s.flags.kando && y <= 1333) opt("幕府の推挙で官職をもらう（成功）", "縁↑↑ 衛門尉や兵衛尉に", Math.max(6, 3 * k), (st) => { st.flags.kando = pick(["左衛門尉", "右衛門尉", "左兵衛尉", "右兵衛尉"]); adj(st, { en: 8 }); return ["幕府の推挙を受け、銭を納めて、" + st.flags.kando + "に任じられました（成功）。これからは「" + st.flags.kando + "」と呼ばれます。肥後の竹崎季長も、兵衛尉でした。"]; });
  if (isOfficial(s) && s.st !== "kouzoku" && s.rank < 16 && s.rank < rankCap(s)) {
    const cost = Math.max(8, k * (s.rank >= 13 ? 25 : s.rank >= 8 ? 12 : 4));
    opt("成功（じょうごう）で官位を買う", "官位↑ ただし半分は空振り", cost, (st) => {
      if (R() < 0.45) { st.rank = Math.min(st.rank + 1, rankCap(st)); st.flags.ro = 0; return ["寺の造営を請け負う見返りに、" + RANKS[st.rank] + "に叙されました（成功）。お金で買える地位もあります。"]; }
      return ["造営費を出しましたが、官位は別の人に回されました。造られた寺だけが残りました。"];
    });
  }
  if ((s.st === "kugyo" || s.st === "kouzoku") && s.sex === "m" && !s.flags.nyudai && s.children.some(c => c.alive && c.sex === "f" && s.year - c.y >= 11)) {
    opt("娘を入内させる", "天皇の外戚を狙う", 6 * k, (st) => {
      st.flags.nyudai = 1;
      if (R() < (st.flags.dEdu ? 0.35 : 0.25)) { st.gaiseki = true; adj(st, { en: 30 }); st.rank = Math.min(st.rank + 2, 18); return ["娘が入内し、皇子を産みました。あなたは次の天皇の外祖父です。ただし、誰が次の天皇になるかには、鎌倉の意向が大きく響きます。"]; }
      return ["娘が入内しましたが、皇子は生まれませんでした。ライバルの娘が産みました。"];
    });
  }
  if (s.st === "kugutsu" && !s.flags.shukuIe) opt("宿に家を構える", "以後ずっと財↑ 宿に居つく", 6, (st) => { st.flags.shukuIe = 1; return [st.sex === "m" ? "旅の一座を離れ、宿に家を構えました。これからは、旅の客がこちらに来ます。" : "宿に家を構えました。客を待つ家があるというのは、旅の身には心強いものです。"]; });
  // 段が上がる使い道は、取り立てとして記録する
  const ri = riseInfo(s);
  const RISE_SPEND = { "見世棚を構える": s.st === "kyomin" && ri && (ri.next === "見世棚の主" || ri.next === "販女"), "大きな舟を新調する": s.st === "gyomin" && ri && /舟持ち/.test(ri.next || ""), "宿に家を構える": s.st === "kugutsu" && ri && ri.next === "宿に家を構える", "田を買い足す": s.st === "nomin" && ri && /田を/.test(ri.next || "") };
  for (const x of o) if (RISE_SPEND[x.label]) { x.k = "rise"; x.pre = "立身"; }
  return o;
}
// 画面下の「財を使う」から、いつでも使える。同じ使い道は一年に一度まで
function spendOptions(s) {
  if (!s.alive || s.age < 15 || s.st === "genin") return [];
  const used = s.flags.spentY === s.year ? (s.flags.spentL || []) : [];
  return spendFor(s).filter(o => o.label !== "蓄えておく").map(o => used.includes(o.label) ? Object.assign({}, o, { disabled: true, reason: "今年はもう済ませた" }) : o);
}
function spend(s, label) {
  const o = spendOptions(s).find(x => x.label === label);
  if (!o || o.disabled) return null;
  if (s.flags.spentY !== s.year) { s.flags.spentY = s.year; s.flags.spentL = []; }
  s.flags.spentL.push(label);
  const lines = o.apply(s) || [];
  const logs = lines.map(t => ({ age: s.age, year: s.year, t, k: o.k || "choice", pre: o.pre }));
  s.logs.push(...logs);
  return logs;
}
function rankCap(s) {
  if (s.birthStatus === "kanjin") return 10;
  if (s.birthStatus === "kizoku") return 14;
  return 18;
}

/* ---------------- 人生の分岐点 ---------------- */
function branch(s, title, lead, options, src) { return { kind: "branch", title, lead, options, src }; }

function chGenpuku(s) {
  const m = s.sex === "m";
  if (!m && s.st === "kouzoku") return chMogiNaishinno(s);
  if (m && s.st === "kouzoku") return chGenpukuShinno(s);
  s.flags.careerAsked = 1;
  const genOpt = (ids, fx) => careerPaths(s, "ichi").filter(p => ids.includes(p.id)).map(p => Object.assign({}, p, { apply: (st) => { st.flags.genpuku = 1; if (fx) fx(st); return p.apply(st); } }));
  if (!m) {
    return branch(s, "裳着（もぎ）", "数えで" + (s.age + 1) + "。成人の儀式・裳着を迎え、大人の女性として扱われるようになりました。この先をどう生きますか。", [
      { label: "家業を継ぐ（家で良い婿を待つ）", desc: "家で縁談を待つ。結婚しやすい", career: "kagyo", apply: (st) => { st.flags.genpuku = 1; st.flags.wantMarry = 1; return ["裳着を済ませました。家の者たちが婿選びを始めました。本人の意見は、あまり聞かれません。"]; } },
      { label: "宮仕えを目指す", desc: "女房として院や女院の御所に出仕する道。縁と才が物を言う", career: "other", apply: (st) => { st.flags.genpuku = 1; st.flags.wantNyobo = 1; st.flags.careerOther = "nyobo"; adj(st, { en: 5 }); return ["裳着を済ませ、宮仕えの準備を始めました。"]; }, src: "Wikipedia「女房」（院政期には実家の家格による序列が浸透した）" },
      ...genOpt(["bukeYome", "ama"]),
      ...(s.st === "kugyo" ? [{ label: "入内（天皇に嫁ぐ）を目指す", desc: "大当たりなら国母。たいていは後宮の権力争い", career: "other", src: "Wikipedia「関東申次」（寛元4年＝1246年の九条道家の失脚後、関東申次は西園寺家が世襲した）", apply: (st) => {
        st.flags.genpuku = 1;
        if (R() < 0.3) {
          st.married = true; st.spouseAlive = true; st.marriages++; st.flags.kisaki = 1;
          st.spouse = { nm: { call: "帝" } }; (st.spouses = st.spouses || []).push("帝");
          if (R() < 0.4) { st.kokumo = true; adj(st, { en: 40 }); return ["入内し、皇子を産みました。その子が即位し、あなたは国母（天皇の母）になりました。"]; }
          adj(st, { en: 15 }); return ["入内しました。皇子は産めませんでしたが、宮中で暮らすことになりました。"];
        }
        adj(st, { en: -5 }); return ["入内の話は、関東申次の家の姫に持っていかれました。"];
      } }] : [])
    ]);
  }
  const start = s.st === "kugyo" ? 9 : (s.st === "kizoku" ? 3 : 0);
  const opts = s.st === "kanjin" ? [
    { label: "家業を継ぐ（朝廷の役所の下役として出仕する）", desc: "無位から。家の学問と実務で身を立てる", career: "kagyo", apply: (st) => { st.flags.genpuku = 1; st.rank = 0; return ["元服し、役所の下役として出仕しました。位は、自分でつかむしかありません。"]; } },
    ...(s.year >= 1185 && s.year <= 1332 ? [{ label: "鎌倉に下り、幕府の文筆の役人（奉行人）をめざす" + careerTag(careerRisk("kanto", "ichi", s)), desc: "京の文官が鎌倉で重宝された。京には帰りにくい。" + careerRisk("kanto", "ichi", s).why + "が要る", disabled: s.wealth < careerRisk("kanto", "ichi", s).cost || undefined, reason: "財が足りない（財 " + fmtW(careerRisk("kanto", "ichi", s).cost) + " が要る）", career: "other", apply: (st) => { const pay = careerPay(st, careerRisk("kanto", "ichi", st)); st.flags.genpuku = 1; st.flags.kamaBugyo = 1; st.flags.careerOther = "kanto"; st.region = "kamakura"; adj(st, { en: 4, sai: 3 }); return ["元服し、鎌倉に下りました。問注所の初代執事・三善康信のように、京の文官の家の者は、鎌倉で重宝されます。"].concat(pay); }, src: "Wikipedia「問注所」（初代執事三善康信は、算道を家業とする京の文官で、鎌倉に招かれた）" }] : [])
  ] : [
    { label: "家業を継ぐ（蔭位で出仕する）", desc: "親の位のおかげで最初から位がもらえる", career: "kagyo", apply: (st) => { st.flags.genpuku = 1; st.rank = start; return ["元服し、父の位のおかげで" + RANKS[st.rank] + "を授かりました（蔭位）。実力は特に問われませんでした。"]; } },
    { label: "家業を継ぐ（家の学問と有職故実に励む）", desc: "位は低く始まるが才が伸び、出世しやすい", career: "kagyo", apply: (st) => { st.flags.genpuku = 1; st.flags.daigaku = 1; st.rank = Math.max(1, start - 2); adj(st, { sai: 10 }); return ["元服し、家に伝わる日記と儀式の先例を学び始めました。公家の世界では、先例を知っている者が強いのです。"]; } }
  ];
  opts.push(...genOpt(s.st === "kanjin" ? ["monzeki"] : ["kanto", "monzeki"], (st) => { st.rank = start; }));
  if ((s.st === "kizoku" || s.st === "kanjin") && s.year >= 1199 && s.year <= 1220) opts.push({ label: "武芸を磨き、院の西面に仕える（財 " + fmtW(2 * sc(s)) + "）", desc: "後鳥羽院が置いた院の武士。体を使う。弓馬と装束の支度が要る（足りなければ借りる）", career: "other", apply: (st) => { const have = Math.max(0, st.wealth); st.wealth -= 2 * sc(st); if (have < 2 * sc(st)) log(st, "弓馬と装束の支度の銭が足りず、借りました。", "bad"); st.flags.genpuku = 1; st.flags.careerOther = "saimen"; st.rank = Math.max(1, start); st.flags.saimen = 1; adj(st, { hp: 5, en: 3 }); return ["元服し、院の御所を守る西面の武士に加わりました。院は、武芸を好まれます。"]; }, src: "Wikipedia「承久の乱」（院御所に北面・西面の武士が集まった）" });
  return branch(s, "元服", "数えで" + (s.age + 1) + "。元服の儀を迎え、冠をかぶりました。どの道で身を立てますか。", opts, "『養老令』選叙令（蔭位の規定）");
}
// 武家の元服：烏帽子親を誰に頼むかで、名と後ろ盾が決まる
function chGenpukuBuke(s) {
  const gk = s.st === "gokenin", y = s.year;
  const o = [
    { label: "一族の長老に烏帽子親を頼む", desc: "縁↑ 一族の結束が固まる", apply: (st) => { st.flags.genpuku = 1; st.flags.coming = 1; st.flags.henki = st.nm.tsuji || pick(NM.buke); adj(st, { en: 4 }); return ["元服しました。一族の長老が烏帽子をかぶせてくれました。"]; } }
  ];
  if (gk && y <= 1333) o.push({ label: y >= 1203 ? "北条の一門に烏帽子親を頼む" : "鎌倉殿の側近に烏帽子親を頼む", desc: "縁↑↑ 財↓ 名に有力者の一字をもらう", apply: (st) => { st.flags.genpuku = 1; st.flags.coming = 1; st.flags.henki = y >= 1203 ? "時" : pick(["頼", "義"]); st.flags.hojoEboshi = y >= 1203 ? 1 : 0; adj(st, { en: 9, w: -1 * sc(st) }); return ["元服しました。烏帽子親に、" + (y >= 1203 ? "北条の一門の方" : "鎌倉殿の側近") + "がなってくださいました。名に「" + st.flags.henki + "」の字をいただきます。引き出物の馬は、こちらが用意しました。"]; }, src: "Wikipedia「偏諱」（鎌倉北条氏の通字は「時」）／「烏帽子親」" });
  if (!gk) { const rk = careerRisk("rodo", "ichi", s); o.push({ label: "近くの御家人に仕え、主人に烏帽子親を頼む" + careerTag(rk), desc: "縁↑ 御家人の郎従として生きる。" + rk.why + "が要る（足りなければ借りる）", apply: (st) => { const pay = careerPay(st, rk); st.flags.genpuku = 1; st.flags.coming = 1; st.flags.henki = pick(NM.buke); becomeRodo(st); adj(st, { en: 4 }); return ["近くの御家人の館に入り、主人に烏帽子親になってもらいました。主人の戦は、あなたの戦です。"].concat(pay); } }); }
  o.push({ label: "寺に入って出家する", desc: "家の祈りを担う。所領は兄弟に", apply: (st) => { st.flags.coming = 1; return shukke(st, false); } });
  return branch(s, "元服 ― 烏帽子親", "数えで" + (s.age + 1) + "。元服の日が近づいています。烏帽子をかぶせ、名をつけてくれる烏帽子親を、誰に頼みますか。", o, "Wikipedia「烏帽子親」");
}
/* ---------------- 一人前の道：家業と、ほかの職への道（docs/ie.md 10） ---------------- */
// どの生まれにも、一人前（数え16。公家は元服、武家の娘は数え15）の分岐で「家業を継ぐ」のほかに、その身分で実際にありえた道を2〜4つ出す。
// 一生の途中にも、ときどき職を変える機会（chMidCareer）。一人前を過ぎてから家を継いだ跡取りには、家督のあとに一度（chHeirCareer）
// 身分が変わるときは、立場の段（riseInfo）と過ごし方（plansFor）がそのまま新しい身分のものに切り替わるよう、段の印（flags）もそろえる
const CAREER_SRC = {
  city: "Wikipedia「逃散」（御成敗式目42条は、年貢を納め終えて去る百姓の妻子や家を、領主が差し押さえることを禁じた）／「鎌倉七口」",
  rodo: "Wikipedia「下人」（武家の奉公人は、上層を郎従（郎党・郎等）、下層を下人や所従と呼んだ）／「名主」（東国の名主の中には御家人となり地頭に補任される者も）",
  hijiri: "Wikipedia「一遍」（官僧ではなく、私度僧から聖に至る民間宗教者の系統に属する）",
  shukke: "Wikipedia「鎌倉仏教」（法然・親鸞・栄西・道元・日蓮・一遍らの教えが広まり、旧仏教の側でも戒律の復興が起こった）",
  funanori: "Wikipedia「問丸」（平安後期から鎌倉時代ごろに組織され、河川・港の近くに住んで荘園の年貢米の運送・倉庫・委託販売を兼ねた）",
  matsura: "Wikipedia「松浦党」（肥前松浦地方の武士団の連合。水軍として知られ、元寇では佐志氏・山代氏らが戦った）",
  banjo: "Wikipedia「番匠」（鎌倉時代に入ると都市を中心に、組織に属さない番匠が増えた。今日の大工の前身）",
  kashi: "Wikipedia「借上 (中世)」（『山王霊験記』に借上の使いが金を届けに来る場面がある。鎌倉時代に存在感を増し、港町の代表的な商人とされた）",
  zaikyoKa: "Wikipedia「在京御家人」（承久の乱後、六波羅探題のもとで京都に常駐し、大番役を免除されて警固にあたった。乱の前にも、西国や東国の御家人が京に常駐していた）",
  hisagi: "Wikipedia「販女」（行商する女性を総称して販女と呼んだ）",
  shira: "Wikipedia「白拍子」（平安時代末期から鎌倉時代にかけて、男装の遊女や子供が今様や朗詠を歌いながら舞った）",
  jiei: "Wikipedia「所従」（所従の中には、独立した世帯を構えて自営耕作を行う者もいた）",
  nige: "Wikipedia「御成敗式目」（第四十一条「奴婢雑人事」）／「人身売買」（鎌倉時代の武士の財産目録に、95人もの下人が記された例）",
  dengaku: "Wikipedia「田楽」（平安後期には寺社の保護のもとに座を作り、田楽法師という職業的な芸人が生まれた。鎌倉時代には田楽能となり、執権北条高時が田楽に耽溺したと『太平記』は記す）",
  dochaku: "Wikipedia「傀儡子」（平安期には各地を渡り歩いたが、中世以降、土着して農民化したほか、神社の散所民になった）",
  inujinin: "Wikipedia「犬神人」（祇園社に従属して境内の死穢の清掃などにあたった。嘉禄3年＝1227年、比叡山の命で法然の墓所を壊したのが初見とされる）",
  kawara: "Wikipedia「河原者」（死んだ牛の皮を剥ぐ「河原人」は、長和5年＝1016年の『左経記』に見える。非人に含まれるかどうかは論争がある）",
  ritsu: "Wikipedia「忍性」（極楽寺の伽藍図には療病院・悲田院・福田院・癩宿があった。忍性の父も、のちに叡尊の教団の斎戒衆になったという）／「叡尊」（1240年、額安寺西宿で非人に斎戒を授けた）",
  jishu: "Wikipedia「一遍」（時衆を率いて遊行し、下人や非人も含む民衆を踊り念仏と賦算で導いた。同行者20〜40人のほぼ半数は尼僧）",
  tennoji: "Wikipedia「忍性」（鎌倉初期以来、四天王寺の西門付近は「極楽土東門」とされ、病者・貧者・乞食・非人などが救済を求めて集まった）",
  akuto: "Wikipedia「悪党」（東大寺領伊賀国黒田荘の大江氏など、荘官の一族が近隣と結んで荘園領主に逆らった）",
  saisen: "Wikipedia「小早川氏」（相模の土肥氏の流れの小早川景平は、安芸国沼田荘の地頭職を譲られて安芸に移り、子の茂平は承久の乱の戦功で地頭職を加えられた）／「在京御家人」（承久の乱後、西国に所領を与えられて拠点を移した御家人がいた）",
  monzeki: "Wikipedia「門跡」（鎌倉時代初期ごろから、皇族や摂家などの子弟が特定の寺院に入って出家するようになった。跡取りとなる長男・次男以外を出家させた）",
  kanto: "Wikipedia「飛鳥井雅経」（鎌倉に下った雅経は、和歌と蹴鞠の才を源頼朝に重んじられ、頼家・実朝とも親しく交わり、大江広元の娘を妻とした）",
  bukeYome: "Wikipedia「西八条禅尼」（公卿坊門信清の娘。元久元年＝1204年、12歳で源実朝の正室として鎌倉に下った）",
  ama: "Wikipedia「宣陽門院」（後白河天皇の皇女。元久2年＝1205年に出家）",
  shisei: "Wikipedia「惟康親王」（宗尊親王の子。文永7年＝1270年に臣籍に下って源の姓を賜り、源惟康と名乗った）",
  sakunin: "Wikipedia「作人」／「逃散」",
  joryo: "Wikipedia「地頭」（地頭職は女性でも補任・相続できた。鎌田政清の娘の例）／「一期分」（後家や女子に一代限りで与えられた）"
};
function cityOf(s) { return s.region === "kamakura" || s.region === "togoku" || s.region === "michinoku" ? "kamakura" : "kyo"; }
function ruralOf(s) { const b = s.birthRegion; if (b && b !== "kyo" && b !== "kamakura") return b; return s.region === "kamakura" ? "togoku" : "kinai"; }
// 町へ移る（道中の危うさつき）
function toCity(x) {
  const city = cityOf(x);
  if (!isCity(x)) {
    const k = kuniOf(x), up = k && k.up ? Math.min(k.up, 30) : 10;
    addRisk(x, 0.006 + up * 0.001, REGION[city] + "へ向かう道中の行き倒れ", up >= 20 ? "食べ物が尽きたのは、町まであと数日のところでした。" : "町の灯りが見えるところまでは、来ていました。");
    x.region = city; x.flags.cityUp = 1;
  }
  return city;
}
// 家を出て別の道へ進むときの財：一人前の子は親の家に置いていく。途中で変えるなら半ば。家を継いだ跡取りは家ごと持っていく
function careerWealth(x, mode) { if (mode === "ichi") x.wealth = Math.min(x.wealth, 1); else if (mode === "mid") x.wealth = x.wealth > 0 ? x.wealth * 0.6 : x.wealth; }
function kagyoLabel(s) {
  const st = s.st, m = s.sex === "m", t = s.tier && s.st === s.birthStatus ? s.tier.id : null;
  if (st === "nomin") return "村で田を耕す";
  if (st === "gyomin") return m ? "浦で漁をする" : "浜で働き、家を支える";
  if (st === "kyomin") return t === "kashiage" ? "借上の家業を手伝う" : t === "ichi" ? "見世棚の商いを手伝う" : t === "shoku" && m ? "親について職人の仕事をする" : "町の雑役で暮らす";
  if (st === "genin") return "主人の家で、親と同じ務めを続ける";
  if (st === "kugutsu") return m ? "一座で人形と曲芸を続ける" : (s.flags.shira || t === "shira" ? "白拍子として舞を磨く" : "遊女として芸を磨く");
  if (st === "hinin") return hininInShuku(s) ? "宿で葬送や清掃の務めにつく" : "物乞いをして暮らす";
  if (st === "gozoku") return m ? (t === "gesu" ? "荘官の家の者として、荘園の務めを手伝う" : "弓馬の家の者として、田と郎従を守る") : "家の内を守り、嫁ぐ日を待つ";
  if (st === "gokenin") return m ? "惣領のもとで、所領と番役を務める" : "家の内を守り、嫁ぐ日を待つ";
  if (st === "bushi") return "主人に仕え続ける";
  if (st === "furo") return "流れ者のまま、その日の仕事を探す";
  if (st === "kouzoku") return m ? "親王として朝廷の儀式に連なる" : "内親王として、御所の催しと仏事に連なる";
  if (isNoble(s) || st === "kanjin") return m ? (st === "kanjin" ? "家の学問と役所勤めを続ける" : "出仕を続け、家の格にふさわしい官をめざす") : "家にとどまり、婿を迎えて家を守る";
  return "これまでどおりに暮らす";
}
function kagyoLine(s) {
  const st = s.st;
  if (st === "nomin") return "村に残ることにしました。生まれた場所で生き、たぶん生まれた場所で死にます。";
  if (st === "gyomin") return "浦に残ることにしました。潮の満ち引きと、網の繕いの日々です。";
  if (st === "genin") return "下人の子は、下人です。主人の家で、親と同じ仕事を続けます。";
  if (st === "hinin") return "親と同じ暮らしを続けることにしました。施しを受ける場所は、親が守ってきた場所です。";
  if (st === "kugutsu") return "親と同じ芸の道を行くことにしました。宿から宿へ、客から客へ。";
  if (st === "bushi") return "これまでどおり、主人に仕えることにしました。主人の戦は、あなたの戦です。";
  if (isBuke(s)) return "家の者として生きることにしました。一族の決まりごとは、思っていたより多いものです。";
  if (isNoble(s) || st === "kanjin") return "家の道を行くことにしました。先例と家の格が、あなたの行き先を決めていきます。";
  if (st === "kyomin") return "親の生業を継ぐことにしました。町の朝は早く、夜は物騒です。";
  return "これまでどおりに暮らすことにしました。";
}
// 身分ごとの「ほかの道」。mode：ichi（一人前）・mid（一生の途中）・heir（家督のあと）
function careerPaths(s, mode) {
  const st = s.st, m = s.sex === "m", y = s.year, a = s.age, P = [];
  const young = a <= 35, city = cityOf(s), cityN = REGION[city];
  // 職を変える出費と危うさ（CAREER_RISK）。足りなければ選べないものと、借りて進むものがある
  const add = (id, label, desc, fn, src) => {
    const rk = careerRisk(id, mode, s), tag = careerTag(rk), lack = !!(rk && rk.cost > 0 && !rk.borrow && s.wealth < rk.cost);
    P.push({ id, label: label + tag, tag, desc: desc + (rk && rk.irr ? "。" + rk.irr : "") + (rk && rk.cost > 0 ? "。" + rk.why + "が要る" + (rk.borrow ? "（足りなければ借りる）" : "") : ""), src, career: "other", disabled: lack || undefined, reason: lack ? "財が足りない（財 " + fmtW(rk.cost) + " が要る）" : undefined, apply: (x) => {
      const pay = careerPay(x, rk);
      const lines = fn(x) || [];
      x.flags.coming = 1; x.flags.careerOther = id; (x.flags.careers = x.flags.careers || []).push(id);
      return lines.concat(pay);
    } });
  };
  const shukkeOpt = (desc) => add(m ? "shukke" : "ama", m ? "寺に入って出家する（念仏・禅・法華などの新しい門も）" : "髪を下ろして尼になる", desc || "徳↑↑ 翌年、どの門に入るかを選ぶ", (x) => { if (mode !== "heir") careerWealth(x, "ichi"); return shukke(x, false); }, CAREER_SRC.shukke);
  const cityOpt = (lbl) => add("city", lbl || (mode === "ichi" ? "年貢を納め終えて、" + cityN + "へ出る" : "村を出て、" + cityN + "で暮らす"), "町の民になる。道中は危うく、町は疫病と火事が多い", (x) => {
    const c = toCity(x); x.st = "kyomin"; careerWealth(x, mode); adj(x, { en: -2 });
    return [c === "kamakura" ? "村を出て、鎌倉へ出ました。三方を山に囲まれ、切通しを抜けると、いきなり人だらけの町です。" : "村を出て、京へ出ました。思っていたより、道に死体が多い町でした。"];
  }, CAREER_SRC.city);
  const rodoOpt = (lbl, src, line) => add("rodo", lbl || "近くの御家人の郎従になる", "弓と馬の世界へ。合戦や番役があれば真っ先に危ない", (x) => { careerWealth(x, mode); becomeRodo(x); return [line || "近くの御家人の館に入り、郎従として仕えることになりました。主人の戦は、あなたの戦です。"]; }, src || CAREER_SRC.rodo);
  const hijiriOpt = () => add("hijiri", m ? "勝手に頭を剃り、聖（ひじり）になる" : "髪を下ろし、寺の籍のない尼として念仏して歩く", "寺の籍のない僧。年貢も夫役も置いていく", (x) => { careerWealth(x, "ichi"); return shukke(x, true); }, CAREER_SRC.hijiri);
  const nominOpt = (lbl, line, src) => add("nomin", lbl, "百姓になる。旅や町の暮らしからは離れる", (x) => { x.st = "nomin"; if (isCity(x) || x.region === "kyo") x.region = ruralOf(x); careerWealth(x, mode); x.flags.coming = 1; return [line]; }, src);
  switch (st) {
    case "nomin":
      if (mode !== "heir" || a <= 45) cityOpt();
      if (mode === "ichi" && !m && (s.en >= 14 || (s.tier && (s.tier.id === "myoshu" || s.tier.id === "fune")) || s.flags.kinKyo)) add("yashiki", "伝手をたどり、" + (city === "kamakura" ? "鎌倉の御家人の屋敷" : "京の公家の屋敷") + "に下働きとして仕える", "縁があってこそ。故郷には、たやすく戻れない", (x) => { const c = toCity(x); x.st = "kyomin"; careerWealth(x, mode); adj(x, { en: 3 }); return ["親類の伝手をたどり、" + (c === "kamakura" ? "鎌倉の御家人の屋敷" : "京の公家の屋敷") + "に下働きとして入りました。"]; });
      if (m && young) rodoOpt();
      if (mode !== "mid") hijiriOpt();
      break;
    case "gyomin":
      if (m && young) add("funanori", "湊の問丸に雇われ、年貢米を運ぶ船に乗る", "船乗りになる 稼ぎ↑ 海は危ない", (x) => { x.flags.funanori = 1; adj(x, { hp: 1 }); return ["湊の問丸に雇われ、荘園の年貢米を運ぶ船に乗ることになりました。浦から浦へ、潮と風を読んで進みます。"]; }, CAREER_SRC.funanori);
      if (mode !== "heir" || a <= 45) cityOpt(mode === "ichi" ? "浦を出て、" + cityN + "へ出る" : "浦を出て、" + cityN + "で暮らす");
      if (m && young) s.region === "kyushu" ? rodoOpt("松浦党のような浦の武士に仕え、郎従として舟に乗る", CAREER_SRC.matsura, "浦の武士の館に入り、郎従として仕えることになりました。弓だけでなく、櫓も扱えなければなりません。") : rodoOpt();
      if (mode !== "mid") m ? hijiriOpt() : shukkeOpt();
      break;
    case "kyomin":
      if (m) {
        if (young && kyoTrack(s) !== "shoku") add("banjo", "番匠の棟梁に弟子入りする", "職人の道へ。才が伸びれば番匠、やがて大工へ", (x) => { x.flags.banjo = 1; adj(x, { sai: 2 }); return ["番匠の棟梁のもとに弟子入りしました。最初の一年は、木屑を掃いて終わりました。"]; }, CAREER_SRC.banjo);
        if (young && !s.flags.kashi && !s.flags.kashiTsukai && !(s.tier && s.tier.id === "kashiage" && s.st === s.birthStatus)) add("kashi", "借上の家に住み込み、使い走りから金貸しの仕事を覚える", "商いの道へ。財が貯まれば見世棚、借上へ", (x) => { x.flags.kashiTsukai = 1; adj(x, { sai: 2, en: 1 }); return ["借上の家に住み込みました。銭を届け、証文を受け取り、利息の数え方を覚えます。"]; }, CAREER_SRC.kashi);
        if (young) {
          const kama = city === "kamakura" || s.region === "kamakura";
          rodoOpt(kama ? "御家人の屋敷に奉公し、郎従として仕える" : (y >= 1221 && y <= 1333 ? "六波羅に詰める在京の御家人に仕え、郎従になる" : "京に詰める御家人に仕え、郎従になる"), kama ? CAREER_SRC.rodo : CAREER_SRC.rodo + "／" + CAREER_SRC.zaikyoKa, kama ? "御家人の屋敷に奉公し、郎従として仕えることになりました。鎌倉の町を、主人の馬の脇について歩きます。" : "京に詰める御家人の宿所に奉公し、郎従として仕えることになりました。篝火の番も、あなたの仕事です。");
        }
        if (mode === "mid" && young) add("dengaku", "田楽の座に加わり、田楽法師として舞う", "芸の道へ。宴や祭りで稼ぐ", (x) => { x.st = "kugutsu"; x.flags.dengaku = 1; careerWealth(x, mode); return ["田楽の座に加わりました。腰鼓を打ち、高足に乗って跳ねる芸です。武家の宴にも、よく呼ばれます。"]; }, CAREER_SRC.dengaku);
        if (mode !== "mid") shukkeOpt();
      } else {
        if (!s.flags.hisagi && a <= 55) add("hisagi", "販女として、品物を頭に載せて町を売り歩く", "商いの道へ。得意先ができれば、見世棚も", (x) => { x.flags.hisagi = 1; adj(x, { en: 2 }); return ["品物を頭に載せて、町を売り歩くようになりました。声の大きさも、商いのうちです。"]; }, CAREER_SRC.hisagi);
        if (a <= 25) add("shira", "白拍子の舞を習い、芸の道に入る", "遊女・白拍子になる 名が上がれば貴人の宴にも", (x) => { x.st = "kugutsu"; x.flags.shira = 1; careerWealth(x, mode); return ["白拍子の師について、今様と舞を習い始めました。水干に立烏帽子の男装で舞います。"]; }, CAREER_SRC.shira);
        if (mode !== "mid") shukkeOpt();
      }
      break;
    case "genin":
      if (!s.flags.jiei) add("jiei", "主人の田を預かり、自分の所帯を構えて耕す（所従のまま）", "縁↑ 解き放たれる日が近づく", (x) => { x.flags.jiei = 1; adj(x, { en: 3 }); return ["主人の田の一角を預かり、自分の小屋で所帯を構えました。身分は所従のままですが、朝は自分で起きられます。"]; }, CAREER_SRC.jiei);
      if (young) add("nige", "見張りの隙を見て逃げ、よその国へ行く", "成功すれば流れ者。捕まれば…", (x) => {
        if (R() < 0.6) { x.st = "furo"; x.region = pick(["kinai", "togoku", "saigoku", "kyushu", "michinoku"].filter(r => r !== x.region)); return ["逃げ切りました。" + REGION[x.region] + "で、名前を変えて暮らし始めました。"]; }
        adj(x, { hp: -15 }); addRisk(x, 0.08, "逃亡に失敗して", "連れ戻され、ひどく打たれました。"); return ["逃げましたが、三日目に捕まりました。主人の家に連れ戻されました。"];
      }, CAREER_SRC.nige);
      break;
    case "kugutsu":
      if (m && young && !s.flags.dengaku) add("dengaku", "田楽の座に加わり、田楽法師として舞う", "寺社の祭りや武家の宴で稼ぐ", (x) => { x.flags.dengaku = 1; adj(x, { sai: 2 }); return ["田楽の座に加わりました。寺社の祭りに呼ばれ、ときには武家の宴にも呼ばれます。"]; }, CAREER_SRC.dengaku);
      nominOpt(m ? "旅をやめ、土地に住みついて田を耕す" : "旅をやめ、土地の百姓の家に入る", m ? "旅の一座を離れ、ある村に住みついて、田を耕すことにしました。村の祭りでは、まだ少し芸を頼まれます。" : "旅の暮らしをやめ、ある村の百姓の家に入りました。今様は、子守唄になりました。", CAREER_SRC.dochaku);
      if (mode !== "mid") shukkeOpt();
      break;
    case "hinin":
      if (m && y >= 1227 && young && !s.flags.inujinin) add("inujinin", "京の祇園社に仕える犬神人の仲間に入る", "京へ移る 社の清掃や祭礼の警固にあたる", (x) => { x.flags.inujinin = 1; x.flags.shukuIn = 1; x.flags.hl = Math.max(1, x.flags.hl || 1); x.region = "kyo"; return ["京の祇園社に仕える犬神人の仲間に入りました。柿色の衣で覆面をし、社の境内の清めと、祭礼の行列の警固にあたります。"]; }, CAREER_SRC.inujinin);
      if (m && young && !s.flags.kawara) add("kawara", "河原者の仲間に入り、死んだ牛馬の皮を剥いで皮革にする", "稼ぎ↑ 河原に住む", (x) => { x.flags.kawara = 1; return ["河原者の仲間に入りました。死んだ牛馬の皮を剥ぎ、川の水でさらして皮革にします。鎧や馬具を作る者たちが、買いに来ます。"]; }, CAREER_SRC.kawara);
      if (y >= 1240 && !s.flags.ritsuTera) add("ritsu", "律僧の寺に身を寄せ、斎戒を受けて病人の世話をする", "徳↑↑ 施しを受ける側から、施す側の手伝いへ", (x) => { x.flags.ritsuTera = 1; x.flags.saikai = 1; adj(x, { toku: 8 }); x.region = y >= 1267 && (x.region === "kamakura" || x.region === "togoku") ? "kamakura" : "kinai"; return [x.region === "kamakura" ? "鎌倉の極楽寺に身を寄せ、斎戒を受けました。療病院で、病人の世話をして暮らします。" : "奈良の律僧の寺に身を寄せ、斎戒を受けました。北山の病舎で、病人の世話をして暮らします。"]; }, CAREER_SRC.ritsu);
      if (!m && !s.flags.tennoji) add("tennoji", "摂津の四天王寺の西門に移り、参詣の人々の施しを受けて暮らす", "畿内へ移る 施しは多いが、仲間も多い", (x) => { x.flags.tennoji = 1; x.region = "kinai"; return ["四天王寺の西門の前に移りました。ここは極楽の東門だと言われ、病の人も貧しい人も、救いを求めて集まってきます。"]; }, CAREER_SRC.tennoji);
      if (mode !== "mid") {
        if (y >= 1274) add("jishu", "一遍の時衆に加わり、念仏札を配って国々を遊行する", "時衆になる 下人も非人も、拒まれない", (x) => { const l = shukke(x, true); x.flags.jishu = 1; x.flags.sect = "ji"; x.flags.sl = 0; x.flags.ro = 0; l.push("時衆に加わりました。鉦を打ち、踊りながら念仏を唱えて、国々を歩きます。同行の半分ほどは尼です。"); return l; }, CAREER_SRC.jishu);
        else hijiriOpt();
      }
      break;
    case "gozoku": case "gokenin":
      if (!m) {
        if (!s.flags.joryo && !s.flags.joryoNo && a <= 40) add("joryo", "所領を分けてもらい、自分で治める", "財↑ 女地頭になる道も", (x) => { x.flags.joryo = 1; if (x.st === "gokenin" && R() < (y >= 1290 ? 0.3 : 0.55)) { x.flags.joJito = 1; x.flags.shoryo = Math.max(1, x.flags.shoryo || 0); } x.wealth += sc(x) * 2; return [x.flags.joJito ? "郷の地頭職を譲られました。女でも、地頭職は譲られ、継ぐことができます。" : "わずかな田を譲られ、自分で治めることになりました。"]; }, CAREER_SRC.joryo);
        shukkeOpt();
        break;
      }
      if (st === "gokenin") {
        if (y <= 1333 && !s.flags.zaikyo && young) add("zaikyo", y >= 1221 ? "京に残り、六波羅のもとで在京人として京を警固する" : "京に残り、在京の御家人として院や京の警固にあたる", "京へ移る 縁↑ 大番役は免じられる", (x) => { x.flags.zaikyo = 1; x.region = "kyo"; adj(x, { en: 3 }); if (mode === "ichi") x.plan = plansFor(x).find(p => p.id === "k_zaikyo") || x.plan; return [x.year >= 1221 ? "京に残り、在京人として六波羅に仕えることになりました。篝屋に詰め、夜の京を見回ります。" : "京に残り、在京の御家人として仕えることになりました。院の御所の近くに、宿所を構えます。"]; }, CAREER_SRC.zaikyoKa);
        if (y >= 1334 && y <= 1336 && young && !s.flags.mushadokoro) add("mushadokoro", "京へ上り、建武の新政の武者所に仕える", "京へ移る 縁↑ 新しい主の都を守る", (x) => { x.flags.mushadokoro = 1; x.region = "kyo"; adj(x, { en: 3 }); return ["京へ上り、後醍醐天皇の新しい政のもとで、武者所に仕えることになりました。洛中の治安を守る役目です。頭人は新田義貞です。"]; }, "Wikipedia「武者所」（建武政権の成立後に復活し、洛中とその近辺の治安にあたった。新田義貞が頭人を務めた）");
        if (y >= 1222 && y <= 1333 && !["saigoku", "kyushu"].includes(s.region) && !s.flags.saisen && young) add("saisen", "西国に分けられた所領へ移り、そこで家を立てる", "西国へ移る 遠い国の地頭として暮らす", (x) => { x.flags.saisen = 1; x.flags.farShoryo = 1; x.region = "saigoku"; x.flags.shoryo = Math.max(1, x.flags.shoryo || 0); adj(x, { en: -2 }); return ["一族が承久の乱の恩賞で得た西国の所領へ移り、そこで家を立てることにしました。言葉も作法も違う土地の荘官たちが、こちらを値踏みしています。"]; }, CAREER_SRC.saisen);
      } else {
        if (young) rodoOpt();
        if (y >= 1250 && young && !s.flags.akuto) add("akuto", "近くの悪党と結び、荘園領主に逆らう", "財↑ 徳↓ 六波羅に睨まれる", (x) => { x.flags.akuto = 1; adj(x, { w: 1.5 * sc(x), toku: -3 }); addRisk(x, 0.03, "悪党として討たれて", "六波羅の使節は、思ったより本気でした。"); return ["近くの悪党と結び、荘園領主の使いを追い返しました。荘園の年貢は、今年から少し違うところへ流れます。"]; }, CAREER_SRC.akuto);
      }
      shukkeOpt("徳↑↑ 家の祈りを担う。所領は兄弟に");
      break;
    case "bushi":
      nominOpt("主人のもとを辞し、村に戻って田を耕す", "主人のもとを辞して、村に戻りました。弓は納屋にしまい、鍬を取ります。", "Wikipedia「下人」（武家の奉公人は、上層を郎従、下層を下人・所従と呼んだ）");
      if (a <= 45) cityOpt("主人のもとを辞し、" + cityN + "へ出る");
      if (mode !== "mid") shukkeOpt();
      break;
    case "furo":
      cityOpt(cityN + "の町に住みつく");
      nominOpt("流れ着いた荘園に住みつき、作人として田を請ける", "流れ着いた荘園に住みつき、名主の田を請けて耕すことになりました。荘園の帳面に、新しく名が書き込まれました。", CAREER_SRC.sakunin);
      if (m && young) rodoOpt();
      break;
    case "kanjin": case "kizoku": case "kugyo":
      if (m) {
        if (!s.flags.kantoKo && !s.flags.kamaBugyo && y <= 1333 && a <= 45) add("kanto", st === "kanjin" ? "鎌倉に下り、幕府の文筆の役人（奉行人）として仕える" : "鎌倉に下り、和歌や蹴鞠の道で将軍の御所に仕える", "鎌倉へ移る 縁↑ 京の公家仲間の目は冷たい", (x) => { if (x.st === "kanjin") x.flags.kamaBugyo = 1; else x.flags.kantoKo = 1; x.region = "kamakura"; adj(x, { en: 4 }); return [x.st === "kanjin" ? "鎌倉に下り、幕府の奉行人として、訴訟の文書を書く役につきました。" : "鎌倉に下り、将軍の御所に仕えることになりました。和歌の会と蹴鞠の場で、京の作法を教える役目です。"]; }, st === "kanjin" ? "Wikipedia「問注所」（初代執事三善康信は、算道を家業とする京の文官で、鎌倉に招かれた）" : CAREER_SRC.kanto);
        add("monzeki", st === "kanjin" ? "寺に入って出家し、学問の僧になる" : "出家して大寺に入り、院家や門跡で学ぶ", "徳↑↑ 公家の出の僧は、寺で重んじられる", (x) => shukke(x, false), st === "kanjin" ? CAREER_SRC.shukke : CAREER_SRC.monzeki);
      } else {
        if (!s.flags.nyobo && !s.flags.wantNyobo && !s.married) add("nyobo", "女房として院や女院の御所に宮仕えする", "縁と才が物を言う", (x) => { x.flags.wantNyobo = 1; x.flags.genpuku = 1; adj(x, { en: 5 }); x.plan = plansFor(x).find(p => p.id === "nf_nyobo") || x.plan; return ["宮仕えの口を探し始めました。女房名で呼ばれる日も近いかもしれません。"]; }, "Wikipedia「女房」（院政期には実家の家格による序列が浸透した）");
        if (!s.married && y <= 1333 && a <= 30) add("bukeYome", "鎌倉の武家に嫁ぐ話を受ける", "鎌倉へ移る 御家人の妻になる", (x) => {
          x.flags.genpuku = 1; x.married = true; x.spouseAlive = true; x.marriages++; x.flags.widowedAt = null; x.flags.marryAge = x.age;
          x.spouse = { nm: adultNm("gokenin", "m", x.year - x.age - 4, "kamakura"), st: "gokenin" }; (x.spouses = x.spouses || []).push(spouseName(x));
          x.st = "gokenin"; x.region = "kamakura"; adj(x, { en: 3 });
          return ["鎌倉の御家人の家に嫁ぐことになりました。相手は「" + spouseName(x) + "」。京から鎌倉までは、半月ほどの道のりです。"];
        }, CAREER_SRC.bukeYome);
        shukkeOpt();
      }
      break;
    case "kouzoku":
      if (m) {
        if (!s.flags.shogun) add("shisei", "臣籍に下り、源の姓を賜る", "公卿の家になる 位階と官職で身を立てる", (x) => { x.st = "kugyo"; x.flags.genpuku = 1; x.flags.shisei = 1; x.nm.uji = "源"; x.nm.given = x.nm.given || pick(NM.shinno); delete x.nm.adult; x.rank = Math.max(x.rank || 0, 9); x.flags.hon = 0; return ["臣籍に下り、源の姓を賜りました。これからは「" + myName(x) + "」と名乗ります。親王の位の代わりに、位階と官職で身を立てます。"]; }, CAREER_SRC.shisei);
        add("hoshinno", "出家して寺に入る（法親王）", "徳↑↑ 大寺の門跡として重んじられる", (x) => { x.flags.shinnoShukke = 1; const l = shukke(x, false); adj(x, { en: 5 }); x.flags.sect = "kenmitsu"; x.flags.sl = 1; x.flags.ro = 0; l.push("出家ののちに親王宣下を受け、法親王と呼ばれる身になりました。"); return l; }, "Wikipedia「法親王」／" + CAREER_SRC.monzeki);
      } else {
        if (!s.married) add("kouka", "臣下に降嫁する話を受ける", "結婚↑", (x) => { x.flags.genpuku = 1; x.flags.wantMarry = 1; return ["降嫁の話を、待つことにしました。"]; }, "Wikipedia「内親王」");
        shukkeOpt("徳↑↑ 御所の暮らしから離れる");
      }
      break;
  }
  if (mode === "ichi") P.forEach(p => { if (p.id === "ama" || p.id === "shukke") p.src = p.src || CAREER_SRC.shukke; });
  return P.slice(0, 4);
}
function kagyoOpt(s, label) {
  return { label: label || "家業を継ぐ（" + kagyoLabel(s) + "）", desc: "生まれた家の生業を続ける", career: "kagyo", apply: (x) => { x.flags.coming = 1; x.flags.careerKagyo = 1; return [kagyoLine(x)]; } };
}
// 一人前の分岐（数え16）
function chIchinin(s) {
  s.flags.careerAsked = 1;
  const o = [kagyoOpt(s)].concat(careerPaths(s, "ichi"));
  const k = kuniOf(s);
  return branch(s, "人生の分岐点 ― 一人前", "数えで" + (s.age + 1) + "。一人前とみなされる年になりました。" + (KUNI_ST.includes(s.st) ? michiText(k) : "") + "親の家業を継ぎますか。それとも、別の道に進みますか。", o, k && !k.near && KUNI_ST.includes(s.st) ? KUNI_SRC : undefined);
}
function chComing(s) { return chIchinin(s); }
// 一人前の分岐を出す身分（公家・皇族は元服・裳着で、武家の娘は数え15の分岐で選ぶ。ここでは家を継いだ子のため）
const ICHI_ST = ["nomin", "gyomin", "kyomin", "genin", "kugutsu", "hinin", "gozoku", "gokenin", "bushi", "kanjin", "kizoku", "kugyo", "kouzoku"];
const MID_ST = ["nomin", "gyomin", "kyomin", "bushi", "furo", "kugutsu", "hinin"];
function chMidCareerOk(s) { return careerPaths(s, "mid").length > 0; }
// 一生の途中で、職を変える機会（数え21〜46、一生に二度まで、8年はあける）
const MID_LEAD = {
  nomin: "町から戻ってきた村の者が、町の暮らしの話をしていきました。田の仕事にも、少し飽きがきています。",
  gyomin: "浦に寄った船の梶取が、人手が足りないとこぼしていました。",
  kyomin: "町で知り合った者から、別の仕事の口を持ちかけられました。",
  bushi: "主人の館での奉公も、だいぶ長くなりました。主人の戦は、あなたの戦です。いつまで、そうなのでしょうか。",
  furo: "流れ着いた土地で、住みつかないかと声をかけられました。",
  kugutsu: "宿から宿への暮らしにも、疲れが出てきました。",
  hinin: "宿の仲間から、別の暮らし方の話を聞きました。"
};
function chMidCareer(s) {
  const P = shuffle(careerPaths(s, "mid")).slice(0, 2);
  if (!P.length) return null;
  s.flags.midN = (s.flags.midN || 0) + 1; s.flags.midAt = s.age;
  return branch(s, "人生の分岐点 ― 別の道", "数えで" + (s.age + 1) + "。" + (MID_LEAD[s.st] || "暮らしを変える機会が来ました。") + "このまま今の暮らしを続けますか。", [{ label: "今の暮らしを続ける", desc: "何も変えない", career: "kagyo", apply: () => ["今の暮らしを続けることにしました。慣れた仕事は、それだけで値打ちがあります。"] }].concat(P));
}
// 一人前を過ぎてから家を継いだ跡取り：家督のあとに一度だけ
function chHeirCareer(s) {
  const P = careerPaths(s, "heir").slice(0, 3);
  if (!P.length) return null;
  const o = [{ label: "家業を続ける（" + kagyoLabel(s) + "）", desc: "家も生業も、そのまま受け継ぐ", career: "kagyo", apply: (x) => { x.flags.careerKagyo = 1; return ["家業を続けることにしました。" + kagyoLine(x)]; } }]
    .concat(P.map(p => Object.assign({}, p, { label: "家は守りつつ、別の道に進む（" + p.label + "）", apply: (x) => { const l = p.apply(x); l.push("家と、受け継いだものは、そのまま守ります。家業のほうは、あなたの代で少し変わりました。"); return l; } })));
  return branch(s, "家督のあと ― 家業と、ほかの道", "家を継ぎました。家業をこのまま続けますか。それとも、家は守りつつ、別の道に進みますか。", o, "Wikipedia「惣領制」（中世の武士の家でも、相続した子がそれぞれ独立した生計を営んだ）");
}
// 武家の娘の一人前：分割相続で女子にも所領が分けられた
function chComingBukeF(s) {
  const late = s.year >= 1290;
  s.flags.careerAsked = 1;
  return branch(s, "人生の分岐点 ― 武家の娘", "数えで" + (s.age + 1) + "。一人前の年になりました。父は譲り状に、あなたの取り分を書き入れるかどうか考えています。", [
    { label: "家業を継ぐ（家の内を守り、嫁入りの支度をする）", desc: "縁↑ 結婚しやすい", career: "kagyo", apply: (st) => { st.flags.coming = 1; st.flags.wantMarry = 1; adj(st, { en: 3 }); return ["嫁入りの支度を始めました。嫁ぐ先は、父と惣領が決めます。"]; } },
    { label: "所領を分けてもらい、自分で治める", desc: late ? "財↑ 一期分（一代限り）になりやすい" : "財↑ 女地頭になる道も", career: "other", apply: (st) => { st.flags.coming = 1; st.flags.careerOther = "joryo"; st.flags.joryo = 1; if (st.st === "gokenin" && R() < (late ? 0.3 : 0.55)) { st.flags.joJito = 1; st.flags.shoryo = 1; } st.wealth += sc(st) * 2; return [st.flags.joJito ? "父から郷の地頭職を譲られました。女でも、地頭職は譲られ、継ぐことができます。" + (late ? "ただし、譲り状には「一期分」とあります。あなたが死ねば、惣領に返されます。" : "") : "父から、わずかな田を譲られました。" + (late ? "「一期分」、つまりあなた一代限りです。" : "")]; }, src: "Wikipedia「地頭」（地頭職は女性でも補任・相続できた。鎌田政清の娘の例）／「一期分」（後家や女子に一代限りで与えられた）" },
    { label: "出家して尼になる", desc: "徳↑↑", career: "other", apply: (st) => { st.flags.coming = 1; st.flags.careerOther = "ama"; return shukke(st, false); } }
  ], "Wikipedia「惣領制」（女子を含む分割相続。のちに単独相続へ）");
}
function shukke(s, shido) {
  const wasNoble = isNoble(s);
  s.flags.shukkeFrom = s.st;
  s.st = "so"; s.juryo = 0; s.flags.nyobo = 0;
  if (shido) s.flags.shido = 1;
  adj(s, { toku: 15 });
  if (wasNoble) s.flags.nobleMonk = 1;
  if (s.flags.joJito) s.flags.joJito = 0;
  const lines = [];
  if (shido) lines.push("頭を剃り、寺の籍のないまま僧の姿になりました（聖）。念仏を唱えて国々を歩く聖は、この時代、どこにでもいます。");
  else lines.push(s.sex === "m" ? "髪を下ろし、出家しました。俗世の身分も財も、ひとまず手放しました。" : "髪を下ろし、尼になりました。");
  if (!shido && s.sex === "m" && s.age < 30) lines.push(R() < 0.5 ? "比叡山で戒を受け、正式な僧となりました。" : "東大寺の戒壇で授戒し、正式な僧となりました。");
  return lines;
}
// 内親王の裳着
function chMogiNaishinno(s) {
  s.flags.careerAsked = 1;
  const opts = [
    { label: "家業を継ぐ（内親王として、独り身のまま暮らす）", desc: "多くの皇女の道", career: "kagyo", apply: (st) => { st.flags.genpuku = 1; st.flags.dokushin = 1; adj(st, { toku: 2 }); return ["裳着を済ませました。皇女の多くは、結婚せず、内親王のまま一生を終えます。"]; } },
    { label: "入内（帝の后となる）を待つ", desc: "皇子を産めば国母", career: "other", apply: (st) => {
      st.flags.genpuku = 1;
      if (R() < 0.2) {
        st.married = true; st.spouseAlive = true; st.marriages++; st.flags.kisaki = 1;
        st.spouse = { nm: { call: "帝" } }; (st.spouses = st.spouses || []).push("帝");
        if (R() < 0.3) { st.kokumo = true; adj(st, { en: 40 }); return ["入内し、皇子を産みました。その子が即位し、あなたは国母（天皇の母）になりました。"]; }
        adj(st, { en: 15 }); return ["入内し、后の一人となりました。"];
      }
      adj(st, { en: -3 }); return ["入内の話は、立ち消えになりました。"];
    } },
    { label: "臣下への降嫁も考える", desc: "結婚↑", career: "other", apply: (st) => { st.flags.genpuku = 1; st.flags.wantMarry = 1; return ["裳着を済ませました。降嫁の話を、待つことにしました。"]; } },
    ...careerPaths(s, "ichi").filter(p => p.id === "ama").map(p => Object.assign({}, p, { label: "出家して尼になる" + (p.tag || ""), apply: (st) => { st.flags.genpuku = 1; return p.apply(st); } }))
  ];
  return branch(s, "裳着（もぎ）", "数えで" + (s.age + 1) + "。裳着を迎え、大人の女性として扱われるようになりました。この先をどう生きますか。", opts, "Wikipedia「内親王」（女性皇族は身位を保持したまま一生を終えることが多かった）");
}
// 親王の元服。親王のまま・出家（法親王）・鎌倉へ下る（親王将軍）
function chGenpukuShinno(s) {
  const opts = [];
  s.flags.careerAsked = 1;
  opts.push({ label: "家業を継ぐ（親王として朝廷に連なる）", desc: "儀式と和歌の日々", career: "kagyo", apply: (st) => { st.flags.genpuku = 1; return ["親王として元服しました。位階の代わりに品位を受けます。"]; } });
  opts.push({ label: "出家して寺に入る（法親王）", desc: "徳↑↑ 大寺の門跡として重んじられる", career: "other", src: "Wikipedia「法親王」／" + CAREER_SRC.monzeki, apply: (st) => {
    st.flags.genpuku = 1; st.flags.shinnoShukke = 1; st.flags.careerOther = "hoshinno";
    const l = shukke(st, false); adj(st, { en: 5 }); st.flags.sect = "kenmitsu"; st.flags.sl = 1; st.flags.ro = 0;
    l.push("出家ののちに親王宣下を受け、法親王と呼ばれる身になりました。この時代、皇子が大寺に入るのは、ごく普通のことです。");
    return l;
  } });
  opts.push(...careerPaths(s, "ichi").filter(p => p.id === "shisei"));
  if (s.year >= 1251) opts.push({ label: "鎌倉から迎えが来るのを待つ（親王将軍）", desc: "まれに将軍として鎌倉へ。実権は、ない", career: "other", apply: (st) => {
    st.flags.genpuku = 1; st.flags.careerOther = "shogun";
    if (R() < 0.15) { st.flags.shogun = 1; st.region = "kamakura"; adj(st, { en: 10 }); return ["鎌倉から迎えが来て、征夷大将軍として鎌倉に下ることになりました。皇族で初めての将軍は、後嵯峨天皇の皇子・宗尊親王（1252年）です。政治は、執権がします。あなたは、そこにいることが仕事です。"]; }
    return ["鎌倉からの迎えは、来ませんでした。将軍の口は、そうそう空きません。"];
  }, src: "Wikipedia「宗尊親王」（1252〜1266年、皇族で初めての征夷大将軍）" });
  return branch(s, "元服", "数えで" + (s.age + 1) + "。元服の日、この先の身の振り方を問われました。", opts, "Wikipedia「法親王」「宗尊親王」");
}
function chMarry(s) {
  const m = s.sex === "m", noble = isNoble(s) || s.st === "kanjin", buke = isBuke(s);
  let lead;
  if (s.st === "genin") lead = "主人が、あなたの結婚相手を決めてきました。";
  else if (s.st === "kouzoku" && !m) lead = "ある公卿の家から、あなたを迎えたいという話が来ました。";
  else if (noble) lead = m ? "ある家の姫君と、歌のやりとりが続いています。返事が来るようになりました。" : "毎晩のように歌が届く男がいます。字は上手です。顔は、まだ見たことがありません。";
  else if (buke) lead = m ? "近くの御家人の家から、娘を嫁にどうかという話が来ました。父と惣領は、乗り気です。" : "近くの武士の家から、あなたを嫁に迎えたいという話が来ました。父と惣領は、乗り気です。";
  else if (s.st === "so") lead = "門徒の家から、娘を妻にどうかという話が来ました。親鸞の門徒には、妻を持つ僧が少なくありません。";
  else lead = m ? "隣の村に、気になる相手ができました。" : "村の若者が、よく家の前を通ります。";
  if (s.marriages > 0) lead = (s.flags.lastLoss === "divorce" ? "連れ合いと別れてしばらく経ちました。" : "連れ合いを亡くしてしばらく経ちました。") + lead;
  return branch(s, "結婚", lead, [
    { label: s.st === "genin" ? "従う" : (s.marriages > 0 ? "再婚する" : "結婚する"), desc: "子ができ、家が続く。出産は命がけ", apply: (st) => {
      const again = st.marriages > 0;
      st.married = true; st.spouseAlive = true; st.marriages++; st.flags.widowedAt = null; st.flags.marryAge = st.age;
      const spSt = ["kouzoku", "kugyo", "kizoku", "kanjin", "genin", "gozoku", "gokenin"].includes(st.st) ? (st.st === "kouzoku" ? "kugyo" : st.st) : (st.st === "bushi" ? "gozoku" : (st.st === "furo" || st.st === "hinin" || st.st === "so" ? "nomin" : st.st));
      st.spouse = { nm: adultNm(spSt, st.sex === "m" ? "f" : "m", st.year - 20, st.region), st: spSt };
      (st.spouses = st.spouses || []).push(spouseName(st));
      const who = "相手は「" + spouseName(st) + "」。";
      if (again && st.st !== "genin") return ["新しい連れ合いと所帯を持ちました。この時代、再婚はまったく珍しくありません。" + who];
      if (st.st === "genin") return ["主人の決めた相手と夫婦になりました。生まれる子も、主人の財産になります。" + who];
      if (st.st === "so") return ["妻を迎え、夫婦になりました。親鸞も妻を持ち、子をもうけました。" + who];
      if (st.st === "kouzoku" && st.sex === "f") return ["話がまとまり、公卿の家に嫁ぐことになりました。内親王の身位は、嫁いでもそのままです。" + who];
      if (noble) return [(m ? "文のやりとりが実り、夫婦になりました。" : "歌の主と、夫婦になりました。翌月から、歌が少し短くなりました。") + who];
      if (st.st === "gokenin" && st.sex === "f") return ["嫁ぎました。父の譲り状にあなたの名で書かれた所領は、嫁いでもあなたのものです。" + who];
      if (buke) return ["家どうしの話がまとまり、夫婦になりました。両家の惣領が、いちばん満足そうでした。" + who];
      return ["夫婦になりました。百姓の婚礼の様子は、史料にほとんど残っていません。" + who];
    } },
    { label: s.st === "genin" ? "拒む" : "見送る", desc: "まだ一人でいる", apply: (st) => {
      if (st.st === "genin") { adj(st, { hp: -6, en: -3 }); return ["拒みました。主人の機嫌を損ね、食事を減らされました。"]; }
      if (buke) { adj(st, { en: -2 }); return ["見送りました。惣領の機嫌が、少し悪くなりました。"]; }
      return [noble && !m ? "返事を出さないことにしました。歌の出来が、いまいちだったので。" : "見送りました。"];
    } }
  ], st_src(s));
}
function st_src(s) { return s.st === "gokenin" && s.sex === "f" ? "Wikipedia「惣領制」（女子にも所領が分割された）／御成敗式目21条・24条（妻・後家の所領の扱い）" : undefined; }
// 地域の大事件と、庶民の決断（百姓・漁民）
function regionBranch(s) {
  const y = s.year, r = s.region, k = kuniOf(s), m = s.sex === "m", f = s.flags;
  // 奥州合戦（1189）
  if (y === 1189 && r === "michinoku" && !f.rb1189) {
    f.rb1189 = 1;
    const o = [{ label: "山に逃げて様子を見る", desc: "体↓ 財↓", apply: (st) => { adj(st, { hp: -4, w: -0.4 * sc(st) }); return ["家族と山に逃げました。秋、平泉が落ちたという知らせが届きました。"]; } },
      { label: "鎌倉の軍に兵糧を差し出す", desc: "財↓↓ 命は助かりやすい", apply: (st) => { st.wealth *= 0.5; return ["鎌倉の軍に兵糧を差し出しました。勝つほうに出したので、たぶん正解です。"]; } }];
    if (m) o.push({ label: "平泉の藤原氏の兵に加わる", desc: "討たれる危険", apply: (st) => { addRisk(st, 0.18, "奥州合戦で討たれて", "阿津賀志山の堀の前でした。"); adj(st, { en: 2 }); return ["藤原氏の兵に加わり、阿津賀志山の守りにつきました。"]; } });
    return branch(s, "人生の分岐点 ― 奥州合戦", "七月、鎌倉殿の大軍が奥州に攻め入ってきました。『吾妻鏡』は二十八万四千騎と記します。数えた人は、たぶんいません。", o, "Wikipedia「奥州合戦」（文治5年7〜9月。阿津賀志山の戦い、平泉陥落、藤原泰衡の死）");
  }
  // 承久の乱のあと、新しい地頭が東国から来る（1222〜1223）
  if (y >= 1222 && y <= 1223 && (r === "kinai" || r === "saigoku") && !f.rbShinpo && R() < 0.35) {
    f.rbShinpo = 1;
    return branch(s, "人生の分岐点 ― 新補地頭", "承久の乱で上皇方についた荘園が没収され、東国から新しい地頭がやって来ました。言葉も作法も違う人たちです。新しい地頭は、決まりにない取り立てを始めています。", [
      { label: "荘園領主に訴え出る", desc: "うまくいけば取り立てが収まる。地頭ににらまれる", apply: (st) => { if (R() < 0.4) { adj(st, { en: 3 }); return ["荘園領主に訴え出ました。幕府は、田11町につき1町の給田と、段別5升の加徴米を地頭の取り分と定めています（新補率法）。それを超えた分は、やめるよう命じられました。"]; } adj(st, { hp: -4, w: -0.4 * sc(st) }); return ["訴え出ましたが、返事は来ませんでした。地頭の代官が、家の前をよく通るようになりました。"]; } },
      { label: "黙って従う", desc: "財↓", apply: (st) => { adj(st, { w: -0.6 * sc(st) }); return ["黙って従いました。領主と地頭の両方に、年貢を納めることになりました。"]; } },
      { label: "年貢を納め終えて、村を去る（逃散）", desc: "流れ者になる", apply: (st) => { st.st = "furo"; st.wealth = Math.min(st.wealth, 0.5); adj(st, { en: -3 }); return ["年貢を納め終えてから、家族と村を去りました。"]; } }
    ], "Wikipedia「地頭」（承久の乱後、没収地に新補地頭。新補率法：11町につき1町の給田、段別5升の加徴米、山野河海の折半）");
  }
  // 寛喜の飢饉（1231 春窮）
  if (y === 1231 && !f.rb1231 && R() < 0.6) {
    f.rb1231 = 1;
    const kid = s.children.find(c => c.alive && !c.out && s.year - c.y >= 3 && s.year - c.y <= 14);
    const o = [
      { label: "草の根と木の皮でしのぐ", desc: "体↓↓ 運しだい", apply: (st) => { if (R() < 0.5) { adj(st, { hp: -6 }); return ["草の根と木の皮で、春をしのぎました。"]; } adj(st, { hp: -12 }); addRisk(st, 0.08, "飢え（寛喜の飢饉）", "最後に食べたのは、木の皮を煮たものでした。"); return ["山の草は、ほかの村の者にも掘り尽くされていました。"]; } },
      { label: "富豪の家に身を寄せる（下人になる）", desc: "食べられる。自由は消える", apply: (st) => { st.st = "genin"; st.wealth = 0; adj(st, { hp: 4, en: -4 }); return ["富豪の家に身を寄せ、下人になりました。飢饉のあいだの身売りは、のちに幕府が特例として認めます。買い戻すときの値は、飢饉のときの値ではありません。"]; }, src: "Wikipedia「寛喜の飢饉」（妻子や自分自身を売却・質入れする例が相次いだ）／「人身売買」（延応元年＝1239年、飢饉時の売買は特例として有効とされた）" }
    ];
    if (kid) o.push({ label: "子を富豪の家に預ける", desc: "子は下人になる。口が一つ減る", apply: (st) => { kid.out = true; kid.sold = 1; adj(st, { hp: 4, toku: -2 }); return ["子を富豪の家に預けました。預けたというより、売りました。子は、一度も振り返りませんでした。"]; }, src: "Wikipedia「寛喜の飢饉」" });
    return branch(s, "人生の分岐点 ― 寛喜の飢饉", "去年は六月に雪が降り、秋には霜が降りました。春になって、蓄えはとうに尽きています。「天下の人種三分の一失す」と言われるほどの飢饉です。", o, "Wikipedia「寛喜の飢饉」（『吾妻鏡』寛喜2年6月9日、美濃・武蔵で降雪。翌春の春窮で餓死者続出）");
  }
  // 正嘉の飢饉（1259）
  if (y === 1259 && !f.rb1259 && R() < 0.4) {
    f.rb1259 = 1;
    return branch(s, "人生の分岐点 ― 正嘉の飢饉", "去年の長雨と冷夏、八月の大風で、ひどい凶作でした。冬から春になっても実りは戻らず、疫病まで流行っています。", [
      { label: "寺の施行（ほどこし）の列に並ぶ", desc: "体↑ 疫病をもらうかも", apply: (st) => { adj(st, { hp: 4 }); addRisk(st, 0.03, "疫病（正嘉の飢饉）", "施行の列は長く、咳をする人が前にも後ろにもいました。"); return ["寺の施行の列に並び、粥をもらいました。"]; } },
      { label: "村を捨てて逃れる", desc: "流れ者になる", apply: (st) => { st.st = "furo"; st.wealth = Math.min(st.wealth, 0.3); adj(st, { en: -3 }); return ["村を捨てて、逃れました。あなたの家も、年貢の帳面から消えました。武蔵国の江戸郷のある村では、百姓が一人もいなくなったといいます。"]; }, src: "Wikipedia「正嘉の飢饉」（1261年、武蔵国豊嶋郡江戸郷の前嶋村で領民が不在となった）" },
      { label: "耐える", desc: "体↓", apply: (st) => { adj(st, { hp: -7 }); return ["耐えました。耐えることしか、できませんでした。"]; } }
    ], "Wikipedia「正嘉の飢饉」（1258年の長雨・冷夏・8月の台風で大凶作、翌年夏まで続き、疫病も流行した）");
  }
  // 文永の役（1274、九州）
  if (y === 1274 && r === "kyushu" && !f.rb1274) {
    f.rb1274 = 1;
    const o = [{ label: "山へ逃げる", desc: "財↓", apply: (st) => { adj(st, { w: -0.5 * sc(st) }); return ["家を捨てて山へ逃げました。十月二十日の夜、蒙古の船団は博多湾から引き揚げていきました。"]; } },
      { label: "家に残る", desc: "連れ去られる危険", apply: (st) => { addRisk(st, 0.08, "蒙古の兵に襲われて", "浜の方角から、聞いたことのない太鼓の音がしました。"); return ["家に残りました。浜の方角から、煙が上がっています。"]; } }];
    if (m) o.push({ label: "近くの御家人の手勢に加わる", desc: "縁↑ 討たれる危険", apply: (st) => { adj(st, { en: 5 }); addRisk(st, 0.08, "文永の役で", "敵は、名乗りを聞く前に射てきました。"); return ["近くの御家人の手勢に加わり、博多の浜へ向かいました。"]; } });
    return branch(s, "人生の分岐点 ― 文永の役", "十月、蒙古と高麗の軍船が対馬・壱岐を襲い、肥前の沿岸を経て、博多湾に攻め寄せてきました。対馬の守護代も、壱岐の守護代も、討たれたそうです。", o, "Wikipedia「文永の役」（文永11年10月5日〜20日。対馬守護代宗資国・壱岐守護代平景隆戦死、赤坂・鳥飼潟の戦い）");
  }
  // 弘安の役（1281、九州）
  if (y === 1281 && r === "kyushu" && !f.rb1281) {
    f.rb1281 = 1;
    const o = [{ label: "山へ逃げる", desc: "財↓", apply: (st) => { adj(st, { w: -0.4 * sc(st) }); return ["山へ逃げました。閏七月の初め、京でも大きな暴風雨があったそうです。夏の終わりには、蒙古の軍は海の上で崩れたと聞きました。"]; } },
      { label: "浜に残って石築地の陰に隠れる", desc: "危うい", apply: (st) => { addRisk(st, 0.05, "弘安の役で", "沖に、数えきれないほどの帆が見えました。"); return ["浜に残りました。石築地のある浜には、敵は上がってきませんでした。"]; } }];
    if (m) o.push({ label: "舟を出して、敵の船に斬り込む手勢を運ぶ", desc: "縁↑↑ とても危険", apply: (st) => { adj(st, { en: 8 }); addRisk(st, 0.12, "弘安の役の海の上で", "敵の船は、近くで見ると城のようでした。"); return ["小舟に御家人たちを乗せ、敵の大船に漕ぎ寄せました。"]; } });
    return branch(s, "人生の分岐点 ― 弘安の役", "五月、再び蒙古の大軍が来ました。今度は博多湾の浜に石築地が築かれていて、敵は上陸できず、志賀島や鷹島のあたりに船を止めています。", o, "Wikipedia「弘安の役」（弘安4年5月21日〜閏7月7日）／「元寇防塁」（石築地のため元軍は博多上陸を断念）／『勘仲記』弘安4年閏7月1日条（京都でも暴風雨）");
  }
  // 悪党（畿内・西国、鎌倉後期）
  if (y >= 1280 && y <= 1332 && (r === "kinai" || r === "saigoku") && !f.rbAkuto && R() < 0.05) {
    f.rbAkuto = 1;
    const o = [
      { label: "荘官に知らせる", desc: "縁↑ 悪党に恨まれる", apply: (st) => { adj(st, { en: 3 }); addRisk(st, 0.02, "悪党の報復で", "夜、戸を叩く音がしました。"); return ["荘官に知らせました。荘園領主は六波羅に訴えましたが、六波羅の使節が来るまでには、だいぶかかりました。"]; } },
      { label: "見なかったことにする", desc: "変化なし", apply: () => ["見なかったことにしました。この荘園では、それが一番長生きできる作法です。"] }
    ];
    if (m) o.push({ label: "悪党の一味に加わる", desc: "財↑↑ 徳↓ 危険", apply: (st) => { st.flags.akuto = 1; adj(st, { w: 1.5 * sc(st), toku: -3 }); addRisk(st, 0.06, "悪党として討たれて", "六波羅の使節は、今回は本気でした。"); return ["悪党の一味に加わり、領主の倉を襲いました。荘園の年貢は、今年から少し違うところへ流れます。"]; } });
    return branch(s, "人生の分岐点 ― 悪党", "近くの荘園で、荘官の一族が近隣の武士と組み、荘園領主に逆らって年貢を押さえ、倉を襲っています。世間は彼らを「悪党」と呼んでいます。", o, "Wikipedia「悪党」（東大寺領伊賀国黒田荘の大江氏など。六波羅探題が鎮圧に当たった）");
  }
  // 鎌倉攻め（1333、東国）
  if (y === 1333 && r === "togoku" && !f.rb1333 && R() < 0.6) {
    f.rb1333 = 1;
    const o = [
      { label: "山へ逃げる", desc: "財↓", apply: (st) => { adj(st, { w: -0.4 * sc(st) }); return ["山へ逃げました。五月の末、鎌倉が落ちたと聞きました。"]; } },
      { label: "兵糧を出して通り過ぎてもらう", desc: "財↓↓", apply: (st) => { st.wealth *= 0.5; return ["兵糧を出しました。軍勢は、来たときより少し機嫌よく通り過ぎていきました。"]; } }
    ];
    if (m) o.push({ label: "新田の軍勢に加わる", desc: "縁↑ 危険 勝てば恩賞があるかも", apply: (st) => { st.flags.genkoJoin = 1; adj(st, { en: 4 }); addRisk(st, 0.08, "鎌倉攻めで討たれて", "切通しの坂の上から、矢が雨のように降ってきました。"); return ["新田の軍勢に加わり、鎌倉へ向かいました。分倍河原、関戸と戦いながら進みます。"]; } });
    return branch(s, "人生の分岐点 ― 鎌倉攻め", "五月、新田義貞の軍勢が、鎌倉を目指して武蔵を南へ下ってきます。村の前の道を、昨日も今日も、軍勢が通ります。", o, "Wikipedia「元弘の乱」「鎌倉の戦い」（元弘3年5月、小手指原・久米川・分倍河原・関戸を経て鎌倉へ）");
  }
  return null;
}
// 不作の翌春：端境期の決断（どこでも起きる）
function chHunger(s) {
  const kid = s.children.find(c => c.alive && !c.out && s.year - c.y >= 6 && s.year - c.y <= 12);
  const o = [
    { label: "種籾に手をつける", desc: "今年は飢えずに済む。秋の実りが減る", apply: (st) => { adj(st, { hp: 5 }); st.flags.noSeedY = st.year; return ["種籾に手をつけました。今日を生きるために、秋を少し食べました。"]; } },
    { label: "山で木の実や草の根を探す", desc: "体↓ しのげるかどうか", apply: (st) => { if (R() < 0.6) { adj(st, { hp: -2 }); return ["山で木の実や草の根を探して、春をしのぎました。"]; } adj(st, { hp: -8 }); return ["山を歩き回りましたが、ほかの村の者も同じことを考えていました。"]; } }
  ];
  if (kid) o.push({ label: "子を寺に預ける", desc: "口が一つ減る。子は寺の稚児に", apply: (st) => { kid.out = true; kid.tera = 1; adj(st, { hp: 3, toku: 1 }); return ["子を寺に預けました。寺なら、少なくとも粥は出ます。別れ際、子は振り返りませんでした。"]; } });
  if (s.st === "nomin") o.push({ label: "名主から米を借りる（出挙）", desc: "今は財↑ 秋に利息をつけて返す", apply: (st) => { adj(st, { w: 1 }); st.flags.suikoDebt = (st.flags.suikoDebt || 0) + 1.4; return ["名主から米を借りました。秋には、利息をつけて返します。"]; }, src: "Wikipedia「出挙」（中世にも有力百姓らによる私出挙が続いた）" });
  return branch(s, "人生の分岐点 ― 端境期", "去年の不作で、春のうちに蓄えが尽きました。秋の実りまで、まだ遠い。", o);
}
// 地頭の非法（紀伊国阿氐河荘の百姓申状のように、百姓が荘園領主に訴えることもあった）
function chJito(s) {
  return branch(s, "人生の分岐点 ― 地頭の非法", "地頭の代官が、決まりを超えて人と米を取り立てています。材木を山から出せと言われ、出さなければ「耳を切り、鼻を削ぎ、髪を切って尼にするぞ」と脅されています。村の者たちは、もう限界だと言い合っています。", [
    { label: "村の皆と、荘園領主に訴え状を出す", desc: "危険な賭け。うまくいけば地頭が戒められる", apply: (st) => { if (R() < 0.35) { adj(st, { en: 5, w: 0.4 * sc(st) }); return ["村の皆で、訴え状を荘園領主に出しました。領主から幕府に訴えが回り、地頭の代官は少しおとなしくなりました。"]; } adj(st, { en: -2, w: -0.5 * sc(st), hp: -4 }); return ["訴え状を出しましたが、何も変わりませんでした。地頭の代官が、村を見回るようになりました。"]; } },
    { label: "年貢を納め終えて、村を去る（逃散）", desc: "流れ者になる。取り立てからは逃れる", apply: (st) => { st.st = "furo"; st.wealth = Math.min(st.wealth, 0.5); adj(st, { en: -4 }); return ["家族とともに村を去りました。逃散の村では、家の入口に柴を立てて、領主の立ち入りを拒むこともありました。"]; }, src: "Wikipedia「逃散」" },
    { label: "耐える", desc: "財↓ 体↓", apply: (st) => { adj(st, { w: -0.8 * sc(st), hp: -3 }); return ["耐えることにしました。地頭は、四年ごとに替わる国司と違って、ずっといます。"]; } }
  ], "Wikipedia「阿氐河荘」（建治元年＝1275年、紀伊国阿氐河荘の百姓が地頭湯浅氏の非道を荘園領主に訴えた『百姓申状』）／「地頭」（耳を切り鼻を削ぎ…と脅した様子）");
}
function chEscape(s) {
  return branch(s, "人生の分岐点 ― 借財", "借りた米と銭の利息が膨らみ、返せる見込みがありません。借上の使いが、毎月やって来ます。", [
    { label: "年貢を納め終えて、よその土地へ去る", desc: "流れ者になる。借りは置いていく", apply: (st) => {
      st.st = "furo"; st.wealth = 0; st.region = pick(["kinai", "togoku", "saigoku", "kyushu", "michinoku"].filter(r => r !== st.region));
      adj(st, { en: -8 });
      return ["夜のうちに家を出て、" + REGION[st.region] + "へ流れました。"];
    } },
    { label: "有力者の下人になる", desc: "借りは消える。自由も消える", apply: (st) => { st.st = "genin"; st.wealth = 0; adj(st, { en: -5 }); return ["借りの代わりに、身を差し出しました。今日からあなたは、ある名主の家の財産です。"]; } },
    { label: "遊女・傀儡の一座に身を寄せる", desc: "芸で食べていく。借りも村も置いていく", apply: (st) => { st.st = "kugutsu"; st.wealth = 0; adj(st, { en: -4 }); return ["通りかかった一座に身を寄せました。今日から、宿から宿への暮らしです。"]; } },
    { label: "耐える", desc: "このまま返し続ける", apply: (st) => { adj(st, { hp: -4 }); return ["耐えることにしました。利息のほうが、あなたより元気です。"]; } }
  ], "Wikipedia「借上 (中世)」");
}
function chJuryo(s) {
  return branch(s, "人生の分岐点 ― 知行国の国守", "院の近臣の口利きで、知行国の国守の口がかかりました。ただし国の中には地頭が入っていて、昔ほどの実入りはないと聞きます。", [
    { label: "国守として任国の差配をする", desc: "財↑↑ 地頭と揉めることも", apply: (st) => { st.juryo = 4; st.flags.juryoEver = 1; return ["国守になりました。任国へは目代を送り、あなたは京に残ります。この時代の国守は、たいていそうします。"]; } },
    { label: "断る", desc: "京で出世を狙う", apply: (st) => { adj(st, { en: 2 }); return ["断りました。地頭との揉めごとを抱えるより、京で歌を詠んでいたほうが楽です。"]; } }
  ], "Wikipedia「知行国」（院宮分国制に発する国守推薦の権利）／「目代」（平安中期から鎌倉期、遥任の国司が現地に派遣した代理人）");
}
function chSick(s) {
  return branch(s, "病床にて", "重い病で、起き上がれなくなりました。枕元の僧が、出家を勧めています。", [
    { label: "出家する（臨終出家）", desc: "徳↑↑ 死んだら往生しやすい", apply: (st) => { st.flags.rinju = 1; shukke(st, false); adj(st, { hp: 8 }); return ["病床で髪を下ろし、出家しました（臨終出家）。極楽への、駆け込みです。"]; } },
    { label: "まだ俗世に未練がある", desc: "生きる気力で治す", apply: (st) => { adj(st, { hp: R() < 0.5 ? 10 : 2 }); return ["出家を断りました。まだやり残したことがあります。具体的には特に思いつきませんが。"]; } }
  ]);
}
// 蒙古襲来（武士）：文永・弘安の役。九州の御家人と、動員された非御家人
// 出陣の費え：武具・兵粮・郎従の支度は自分持ち（恩賞が出なければ、そのまま借りになる）
function mokoCost(st) { const c = Math.max(1 * sc(st), Math.max(0, st.wealth) * 0.2); st.wealth -= c; return "武具と兵粮、郎従の支度に、財 " + fmtW(c) + " を使いました。" + bukeBorrow(st, "出陣"); }
function chMoko(s) {
  const b = chMoko0(s);
  b.options = b.options.map(o => Object.assign({}, o, { desc: o.desc + " 出陣の費えは自分持ち", apply: (st) => { const l = o.apply(st); l.push(mokoCost(st)); return l; } }));
  b.src = b.src + "／Wikipedia「元寇」（異国警固番役も続き、戦費で窮迫した御家人たちは借金に苦しむようになった）";
  return b;
}
function chMoko0(s) {
  const y = s.year, bun = y === 1274;
  return branch(s, "人生の分岐点 ― " + (bun ? "文永の役" : "弘安の役"), bun ? "十月、蒙古と高麗の軍船が対馬・壱岐を襲い、博多湾に迫っています。守護から、一族を率いて博多へ馳せ参じよとの催促が来ました。" : "五月、蒙古の大軍がまた来ました。博多湾には石築地が築かれています。守護の指揮のもと、浜と海で迎え撃ちます。", [
    { label: "一番駆けを狙う", desc: "討たれやすい。手柄が認められれば恩賞", ko: 6, apply: (st) => { st.flags.mokoFought = y; st.flags.mokoSaki = 1; addRisk(st, bun ? 0.16 : 0.13, bun ? "文永の役で" : "弘安の役で", bun ? "名乗りを上げる前に、矢が雨のように降ってきました。" : "敵の船に斬り込み、そのまま戻りませんでした。"); adj(st, { en: 4 }); return [bun ? "わずかな手勢で、敵の陣に真っ先に駆け入りました。" : "小舟で敵の大船に漕ぎ寄せ、斬り込みました。"]; } },
    { label: "守護の陣に加わって戦う", desc: "危険。恩賞は運しだい", ko: 3, apply: (st) => { st.flags.mokoFought = y; addRisk(st, bun ? 0.07 : 0.05, bun ? "文永の役で" : "弘安の役で", "どの浜で倒れたのか、記録には残っていません。"); adj(st, { en: 2 }); return ["守護の陣に加わって戦いました。"]; } },
    { label: "後陣に控える", desc: "命は残りやすい。手柄も残らない", apply: (st) => { st.flags.mokoFought = y; st.flags.mokoBack = 1; adj(st, { en: -2 }); return ["後陣に控えました。前の方で何が起きていたのかは、あとで人から聞きました。"]; } }
  ], bun ? "Wikipedia「文永の役」（文永11年10月。赤坂・鳥飼潟の戦い）／「竹崎季長」" : "Wikipedia「弘安の役」（弘安4年5〜閏7月。志賀島・鷹島・御厨）／「元寇防塁」");
}
// 恩賞がもらえないとき：竹崎季長は馬を売って鎌倉へ下り、恩賞奉行に直訴した
function chOnsho(s) {
  return branch(s, "人生の分岐点 ― 恩賞", "命がけで戦ったのに、恩賞の沙汰がありません。守ったのは自分の国なので、敵から奪った土地がなく、幕府にも配る土地が足りないのだそうです。", [
    { label: "馬を売って旅費をつくり、鎌倉へ直訴に行く", desc: "財↓↓ 体↓ 認められれば地頭職", apply: (st) => {
      adj(st, { w: -2 * sc(st), hp: -4 }); addRisk(st, 0.01, "鎌倉への旅の途中で", "長い旅でした。");
      if (st.flags.mokoSaki && R() < 0.5) { st.flags.shoryo = (st.flags.shoryo || 0) + 1; st.flags.onsho = 1; adj(st, { en: 10 }); return ["鎌倉へ下り、恩賞奉行の屋敷に日参しました。ついに面会がかない、一番駆けの功を認められて、小さな郷の地頭に任じられました。肥後の竹崎季長と、同じやり方です。"]; }
      adj(st, { en: -2 }); return ["鎌倉へ下りましたが、取り次いでもらえませんでした。帰りの旅費は、残っていませんでした。"];
    }, src: "Wikipedia「竹崎季長」（建治元年＝1275年6月、馬などを処分して鎌倉へ赴き、8月に恩賞奉行安達泰盛に面会、肥後国海東郷の地頭に）" },
    { label: "あきらめる", desc: "財↓", apply: (st) => { adj(st, { w: -0.5 * sc(st) }); return ["あきらめました。戦の支度にかかった費えは、そのまま借りになって残りました。"]; } }
  ], "Wikipedia「霜月騒動」（元寇は防衛戦で、論功行賞に与える十分な土地がなかった）");
}
// 父が亡くなったときの所領の分け方（御家人）
function chSozoku(s) {
  const late = s.year >= 1300;
  return branch(s, "人生の分岐点 ― 譲り状", "父が残した譲り状が開かれました。所領は、兄弟姉妹で分けることになっています。" + (late ? "ただ、分けるたびに所領は細かくなり、一人分では番役も務まらなくなってきました。" : ""), [
    { label: "譲り状のとおりに分け、惣領として一族を束ねる", desc: "縁↑ 所領は少し減る", apply: (st) => { st.flags.soryoNow = 1; adj(st, { en: 5 }); if ((st.flags.shoryo || 1) > 1 && R() < 0.5) st.flags.shoryo--; return ["譲り状のとおりに所領を分けました。兄弟たちはそれぞれの郷に移り、番役と合戦のときだけ、あなたのもとに集まります。"]; } },
    { label: "兄弟の取り分に異を唱え、幕府に訴える", desc: "勝てば所領を守れる。兄弟とは仇になる", apply: (st) => { if (R() < 0.45) { adj(st, { en: -3 }); st.flags.soshoWin = 1; return ["問注所に訴え、何年もかけて、所領を守りきりました。兄弟とは、それきり口をききません。"]; } adj(st, { en: -5, w: -1 * sc(st) }); if ((st.flags.shoryo || 1) > 1) st.flags.shoryo--; return ["訴えましたが、譲り状は譲り状でした。訴訟の費えだけが残りました。"]; }, src: "Wikipedia「問注所」" },
    { label: "和与（和解）して、話し合いで分け直す", desc: "縁↑ 所領は少し減る", apply: (st) => { adj(st, { en: 2 }); return ["一族で話し合い、和与（和解）の状を取り交わしました。鎌倉時代の初めごろから、訴訟は和与で終わることも多くなりました。"]; }, src: "Wikipedia「和与」（鎌倉時代初めごろから、訴訟における和解の意味でも用いられた）" }
  ], "Wikipedia「惣領制」（女子を含む諸子への分割相続。惣領が主要部分を継ぎ、庶子・女子に分けた）");
}
/* ---------------- 史実イベント（年・地域固定） ---------------- */
// y: 年 or [開始, 終了], reg: 地域配列（null=全国）, when: 追加条件
/* ---------------- 史実イベント（年・地域固定） ---------------- */
// y: 年 or [開始, 終了], reg: 地域配列（null=全国）, when: 追加条件
const HIST = [
  { y: 1185, reg: ["kyo"], tags: ["disaster"], t: "京を大地震が襲いました（元暦の大地震）。「山はくづれて河を埋み」と『方丈記』は記します。白河の法勝寺の九重塔も大破しました。年号は文治と改められました。", k: "hist", src: "鴨長明『方丈記』／Wikipedia「方丈記」「文治地震」（法勝寺九重塔の大破。翌月、地震により文治に改元したと『百錬抄』）", fx: (s) => addRisk(s, 0.02, "元暦の大地震", "揺れは、何か月も続きました。") },
  { y: 1185, when: (s) => !isNoble(s), t: "十一月、朝廷が源頼朝に、諸国に守護と地頭を置くことを許しました（文治の勅許）。村に、聞き慣れない「地頭」という役の人が来ることになるそうです。", k: "hist", src: "Wikipedia「文治の勅許」（文治元年11月28日）" },
  { y: 1185, when: isNoble, t: "十一月、北条時政が京に入り、諸国に守護・地頭を置く勅許を求めました。朝廷は、断れませんでした（文治の勅許）。", k: "hist", src: "Wikipedia「文治の勅許」（文治元年11月28日、北条時政の奏請による）" },
  { y: 1186, reg: ["kamakura"], t: "四月、鶴岡八幡宮の社前で、源義経の愛妾・静が白拍子の舞を舞わされました。「しづやしづ しづのをだまき くり返し 昔を今に なすよしもがな」。義経を慕う歌に、頼朝は怒ったそうです。", k: "hist", src: "Wikipedia「静御前」（文治2年4月8日、鶴岡八幡宮社前）" },
  { y: 1187, reg: ["kamakura"], tags: ["fest"], t: "八月、鶴岡八幡宮の放生会で流鏑馬が奉納されました。頼朝は、西行から流鏑馬の作法を聞いて復活させたと『吾妻鏡』は記します。", k: "hist", src: "Wikipedia「流鏑馬」（『吾妻鏡』文治3年8月15日条に鶴岡八幡宮放生会の流鏑馬。頼朝が西行に教えを受けて復活させたとも『吾妻鏡』は記す）" },
  { y: 1189, tags: ["war"], reg: ["michinoku"], t: "七月から九月、鎌倉殿の大軍が奥州に攻め入り、平泉の藤原氏が滅びました（奥州合戦）。", k: "hist", src: "Wikipedia「奥州合戦」（文治5年7〜9月）", fx: (s) => { adj(s, { w: -0.6 * sc(s) }); addRisk(s, isBuke(s) ? 0.08 : 0.02, "奥州合戦", "平泉の空が、何日も赤く見えました。"); } },
  { y: 1189, when: (s) => s.st === "gokenin" && s.sex === "m" && s.age >= 16 && s.age < 55, t: "鎌倉殿が自ら奥州へ兵を進めることになり、あなたも一族を率いて従いました（奥州合戦）。", k: "hist", src: "Wikipedia「奥州合戦」", fx: (s) => { addRisk(s, s.flags.yoroi ? 0.04 : 0.06, "奥州合戦で", "阿津賀志山の堀の前でした。"); if (R() < 0.3) { s.flags.shoryo = (s.flags.shoryo || 1) + 1; log(s, "勲功を認められ、奥州に新しい所領を与えられました（新恩給与）。遠すぎて、行ったことはありません。", "good", "Wikipedia「御家人」（新恩給与は地頭補任の形で行われた）"); } } },
  { y: 1191, when: (s) => s.st === "so" || s.region === "kyushu", t: "宋で禅を学んだ僧の栄西が帰国しました。宋から茶の種を持ち帰ったと伝えられています。", k: "hist", src: "Wikipedia「栄西」（建久2年＝1191年帰国）" },
  { y: 1192, t: "源頼朝が征夷大将軍になりました。教科書的には時代が変わりましたが、あなたの暮らしは特に変わりません。", k: "hist", src: "Wikipedia「源頼朝」（建久3年7月12日に征夷大将軍）" },
  { y: 1193, when: (s) => isBuke(s) || s.region === "togoku" || s.region === "kamakura", t: "五月、頼朝が富士の裾野で大がかりな巻狩りを催しました。その夜、曾我十郎・五郎の兄弟が、父の仇の工藤祐経を討ちました。", k: "hist", src: "Wikipedia「富士の巻狩り」「曾我兄弟の仇討ち」（建久4年5月28日）" },
  { y: 1195, reg: ["kinai", "kyo"], t: "平家に焼かれた東大寺の大仏殿が再建され、頼朝も参列して落慶の法要が営まれました。勧進の重源は、このとき七十代の半ばです。", k: "hist", src: "Wikipedia「東大寺」（建久6年＝1195年、大仏殿落慶。重源は養和元年＝1181年に61歳で大勧進職）" },
  { y: 1199, when: (s) => isBuke(s) || s.region === "kamakura" || isNoble(s), t: "頼朝が亡くなりました。十八歳の頼家が跡を継ぎましたが、三か月で訴訟の裁きを止められ、宿老たちの合議で政治が行われることになりました。", k: "hist", src: "Wikipedia「十三人の合議制」（頼朝は建久10年正月13日没。4月12日に頼家の訴訟の直接裁断が禁じられ、13人の合議に）" },
  { y: 1203, reg: ["kinai", "kyo"], t: "東大寺の南大門に、運慶・快慶らが金剛力士像を造りました。高さ八メートルを超える像を、六十九日で仕上げたそうです。", k: "hist", src: "Wikipedia「東大寺」（建仁3年、運慶・快慶・湛慶・定覚。69日で造立）" },
  { y: 1206, epi: "hashika", tags: ["epidemic"], t: "赤斑瘡（はしか）が流行しているという噂です。年号も建永と改められました。", k: "hist", src: "Wikipedia「元号一覧 (日本)」（建永改元の理由に赤斑瘡説）" },
  { y: 1207, when: (s) => s.st === "so" || s.region === "kyo" || (s.flags.nembutsu || (s.plan && s.plan.eff && s.plan.eff.nembutsu)), t: "後鳥羽上皇が専修念仏を禁じました。念仏僧の四人が死罪となり、法然は土佐へ流されることになり（途中で讃岐に改められました）、弟子の親鸞は越後へ流されました（承元の法難）。", k: "hist", src: "Wikipedia「承元の法難」「法然」「親鸞」（承元元年＝1207年。法然は土佐の予定が九条兼実の庇護で讃岐に変更）", fx: (s) => { if (s.st === "so" && s.plan && s.plan.eff.nembutsu) { addRisk(s, 0.02, "念仏停止の取り締まりで", "念仏を唱えた口が、災いのもとでした。"); log(s, "あなたも念仏の僧です。しばらく、念仏は小さな声で唱えることにしました。", "bad"); } } },
  { y: 1212, t: "鴨長明という男が、方丈の庵で『方丈記』を書き上げました。少し前の京の大火・つむじ風・飢饉・大地震が、だいたい全部載っています。同じ年、法然が八十歳で亡くなりました。", k: "hist", src: "鴨長明『方丈記』／Wikipedia「法然」（建暦2年1月25日没）" },
  { y: 1214, reg: ["kamakura"], t: "二日酔いで寝込んだ将軍源実朝に、栄西が茶と、茶の効き目を説いた書を献じたそうです。", k: "hist", src: "Wikipedia「栄西」（建保2年2月4日。『喫茶養生記』の成立とする説があるが定説はない）" },
  { y: 1219, t: "正月、雪が二尺も積もった日に、将軍源実朝が鶴岡八幡宮で甥の公暁に討たれました。源氏の将軍は三代で絶えました。", k: "hist", src: "Wikipedia「源実朝」（建保7年1月27日）" },
  { y: 1221, tags: ["war"], reg: ["kyo", "kinai"], t: "六月、幕府の大軍が宇治と瀬田を破って京に攻め入りました（承久の乱）。七月、後鳥羽上皇は隠岐へ、順徳上皇は佐渡へ流されました。上皇が島流しになる時代です。", k: "hist", src: "Wikipedia「承久の乱」（承久3年）", fx: (s) => addRisk(s, isBuke(s) ? 0.06 : 0.01, "承久の乱", "宇治川の水は、六月でも冷たかったそうです。") },
  { y: 1221, reg: ["togoku", "kamakura", "saigoku", "kyushu", "michinoku"], when: (s) => !polAffected(s), t: "後鳥羽上皇が幕府を討てと命じ、負けました（承久の乱）。上皇方の所領三千か所あまりが没収され、東国の武士が新しい地頭として西国へ移っていきます。", k: "hist", src: "Wikipedia「承久の乱」（没収された三千余カ所の所領に東国御家人が地頭として入部）" },
  { y: 1223, when: (s) => s.region === "kamakura" || s.region === "togoku" || s.st === "kugutsu", t: "京から鎌倉へ下る旅人が、紀行文を書いています。四月四日に京を出て、十七日に鎌倉に着いたそうです（『海道記』）。", k: "hist", src: "Wikipedia「海道記」（貞応2年＝1223年）" },
  { y: 1226, when: (s) => s.st === "kyomin" || s.st === "gyomin" || (s.tier && s.tier.id === "kashiage"), t: "幕府が、宋から渡ってきた銭（宋銭）を使うことを公に認めました。とっくに皆使っていましたが。", k: "hist", src: "Wikipedia「宋銭」（嘉禄2年＝1226年に鎌倉幕府、その4年後に朝廷が公認）" },
  { y: 1227, epi: "hoso", tags: ["epidemic"], t: "疱瘡（天然痘）が流行しています。年の暮れには、それもあって年号が安貞と改められました。", k: "hist", src: "Wikipedia「元号一覧 (日本)」（安貞改元の理由に疱瘡の流行）" },
  { y: 1227, when: (s) => s.st === "so", t: "宋で禅を学んだ道元が帰国しました。ひたすら坐る禅（只管打坐）を説いています。", k: "hist", src: "Wikipedia「道元」（安貞元年帰国）" },
  { y: 1230, tags: ["famine"], t: "六月に美濃と武蔵で雪が降り、七月には霜が降りました。稲は、ほとんど実りません（寛喜の飢饉）。", k: "hist", src: "Wikipedia「寛喜の飢饉」（『吾妻鏡』寛喜2年6月9日条ほか）", fx: (s) => { const poor = !(isNoble(s) || s.wealth > 20); adj(s, { hp: poor ? -6 : -1, w: poor ? -0.8 : 0 }); } },
  { y: 1231, tags: ["famine"], t: "春、蓄えが尽き、各地で餓死者が出ています。「天下の人種三分の一失す」とまで語られました（寛喜の飢饉）。幕府は蓄えの米を放出し、鶴岡八幡宮で豊年を祈らせています。", k: "hist", src: "Wikipedia「寛喜の飢饉」", fx: (s) => { const poor = !(isNoble(s) || s.wealth > 20); adj(s, { hp: poor ? -10 : -2, w: poor ? -1 : 0 }); addRisk(s, poor ? 0.06 : 0.01, "飢え（寛喜の飢饉）", "冷たい夏の、次の春でした。"); } },
  { y: 1232, when: (s) => isBuke(s) || isNoble(s) || s.region === "kamakura", t: "八月、執権北条泰時が、武家のための決まり『御成敗式目』五十一か条を定めました。頼朝以来の先例と、武士の「道理」をもとにしたそうです。公家の世界には、関係ありません。", k: "hist", src: "Wikipedia「御成敗式目」（貞永元年8月10日。51条。適用は武家社会に限られた）" },
  { y: 1232, reg: ["kamakura"], t: "由比ヶ浜の東に、勧進聖の往阿弥陀仏が石を積んで港を築きました（和賀江島）。浜が遠浅で、荷を下ろす艀の事故が多かったからです。", k: "hist", src: "Wikipedia「和賀江島」（貞永元年＝1232年、北条泰時が後援）" },
  { y: 1239, when: (s) => s.st === "genin" || (s.flags.genin > 0) || s.st === "gokenin", t: "幕府が、飢饉のときに売り買いされた人については特例として売買を有効とし、今後の人の売り買いは禁じると定めました。", k: "hist", src: "Wikipedia「人身売買」（延応元年＝1239年4月）／「寛喜の飢饉」" },
  { y: 1241, reg: ["kamakura"], tags: ["disaster"], t: "鎌倉で大きな地震がありました。鎌倉では、幕府が開かれてから地震が多いと『吾妻鏡』は記しています。", k: "hist", src: "Wikipedia「正嘉地震」（仁治2年＝1241年の地震も特に大きかった）", fx: (s) => addRisk(s, 0.01, "地震", "家が潰れ、そのまま梁の下にいました。") },
  { y: 1243, reg: ["kinai"], when: (s) => s.st === "hinin" || s.st === "so", t: "西大寺の律僧・忍性が、奈良坂の般若寺の近くに、重い病の人々を収める北山十八間戸を設けたといいます。", k: "hist", src: "Wikipedia「北山十八間戸」（寛元元年＝1243年、ハンセン病などの重病者を保護）" },
  { y: 1244, when: (s) => s.st === "so", t: "道元が、越前の山の中に寺を開きました（のちの永平寺）。京の喧騒からは、だいぶ遠いところです。", k: "hist", src: "Wikipedia「道元」（1244年、波多野義重の寄進による）" },
  { y: 1247, reg: ["kamakura"], tags: ["war"], t: "六月、鎌倉で北条時頼と三浦泰村の一族が戦いました（宝治合戦）。追い詰められた三浦一族と味方の五百人あまりは、頼朝の法華堂で自害しました。", k: "hist", src: "Wikipedia「宝治合戦」（宝治元年6月5日）", fx: (s) => addRisk(s, isBuke(s) ? 0.04 : 0.008, "宝治合戦", "風向きが変わり、館に火がかけられました。") },
  { y: 1252, when: (s) => isBuke(s) || isNoble(s) || s.region === "kamakura", t: "後嵯峨天皇の皇子・宗尊親王が鎌倉に下り、皇族で初めての征夷大将軍になりました。政治は、これまでどおり執権がします。", k: "hist", src: "Wikipedia「宗尊親王」（建長4年＝1252年）" },
  { y: 1252, reg: ["kamakura"], t: "鎌倉の長谷で、大きな銅の阿弥陀仏の鋳造が始まったそうです。浄光という僧が、勧進で銭を集めたと伝えられます（鎌倉大仏）。", k: "hist", src: "Wikipedia「鎌倉大仏」（建長4年＝1252年鋳造開始とされる）" },
  { y: 1253, reg: ["kamakura"], when: (s) => s.st === "so" || isBuke(s) || s.st === "kyomin", t: "北条時頼が、宋から来た禅僧・蘭渓道隆を招いて建長寺を開きました。鎌倉で、宋の言葉の読経が聞こえます。", k: "hist", src: "Wikipedia「建長寺」（建長5年＝1253年。開山 蘭渓道隆、開基 北条時頼）" },
  { y: 1256, epi: "hashika", tags: ["epidemic"], t: "赤斑瘡（はしか）が流行し、年号が康元と改められました。執権北条時頼の娘も、はしかで亡くなったといいます。", k: "hist", src: "Wikipedia「元号一覧 (日本)」（康元改元は赤斑瘡による）／「麻疹」（北条時頼の娘）" },
  { y: 1257, reg: ["kamakura", "togoku"], tags: ["disaster"], t: "八月の夜、関東の南を大地震が襲いました（正嘉地震）。鎌倉では寺も家も多く倒れました。", k: "hist", src: "Wikipedia「正嘉地震」（正嘉元年8月23日）", fx: (s) => { adj(s, { w: -0.3 * sc(s) }); addRisk(s, s.region === "kamakura" ? 0.02 : 0.008, "正嘉地震", "揺れたのは、夜の八時ごろでした。"); } },
  { y: 1258, tags: ["famine"], t: "六月の長雨と冷たい夏、八月の大風で、ひどい凶作です（正嘉の飢饉）。京では、人が人を食べたという噂まで流れています。", k: "hist", src: "Wikipedia「正嘉の飢饉」", fx: (s) => { const poor = !(isNoble(s) || s.wealth > 20); adj(s, { hp: poor ? -8 : -2, w: poor ? -0.8 : 0 }); addRisk(s, poor ? 0.05 : 0.008, "飢え（正嘉の飢饉）", "去年の秋の稲は、ほとんど穂が出ませんでした。"); } },
  { y: 1259, epi: "eki", tags: ["famine", "epidemic"], t: "飢饉がまだ続き、疫病も流行っています。災いが続くので、年号が正元と改められました。", k: "hist", src: "Wikipedia「正嘉の飢饉」（翌年夏まで凶作が続き、疫病が流行した。1259年に正元へ改元）" },
  { y: 1258, reg: ["saigoku"], when: (s) => s.st === "gozoku" || s.st === "gokenin", t: "伯耆国の東郷荘で、荘園領主と地頭が、田も畑も牧も、絵図に朱の線を引いて半分ずつに分けたそうです（下地中分）。", k: "hist", src: "Wikipedia「下地中分」（伯耆国東郷荘下地中分絵図、正嘉2年＝1258年）" },
  { y: 1260, when: (s) => s.region === "kamakura" || s.st === "so", t: "日蓮という僧が、『立正安国論』を幕府に差し出しました。法華経を捨てて念仏を信じるから災いが続く、このままでは内乱と外国からの侵略が起きる、と説いています。", k: "hist", src: "Wikipedia「日蓮」（文応元年7月16日）／「正嘉の飢饉」" },
  { y: 1261, reg: ["togoku"], t: "武蔵国の江戸郷の前嶋村では、飢饉のあと百姓が一人もいなくなり、公事を納める者がいないそうです。", k: "hist", src: "Wikipedia「正嘉の飢饉」（弘長元年＝1261年10月）" },
  { y: 1262, when: (s) => s.st === "so" || (s.plan && s.plan.eff && s.plan.eff.nembutsu), t: "京で、親鸞という老僧が九十歳で亡くなりました。悪人こそ救われると説いた人です。", k: "hist", src: "Wikipedia「親鸞」（弘長2年11月28日没）" },
  { y: 1267, reg: ["kamakura"], t: "律僧の忍性が、鎌倉の極楽寺に入りました。病人や非人、さらには病んだ馬のための小屋まで建てていくことになります。", k: "hist", src: "Wikipedia「忍性」（文永4年＝1267年極楽寺開山。のち桑ヶ谷の病屋、永仁6年＝1298年に馬病舎）" },
  { y: 1269, reg: ["kinai"], when: (s) => s.st === "hinin" || s.st === "so", t: "西大寺の叡尊が、奈良坂の般若寺で落慶の供養を行い、あたりの非人や病人に施しをしました。叡尊は、非人を文殊菩薩の化身とみているそうです。", k: "hist", src: "Wikipedia「叡尊」（文永6年＝1269年）／「非人」" },
  { y: 1271, reg: ["kamakura"], t: "九月、日蓮が捕らえられ、片瀬の龍ノ口で斬られかけたのち、佐渡へ流されました。斬られなかった理由は、本人は「光り物」が出たからだと書いています。", k: "hist", src: "Wikipedia「日蓮」（文永8年。四条金吾宛の書簡）" },
  { y: 1272, when: isNoble, t: "後嵯峨法皇が、跡継ぎをはっきり決めないまま亡くなりました。後深草と亀山の兄弟の家が、皇位を争い始めます（のちの持明院統と大覚寺統）。", k: "hist", src: "Wikipedia「両統迭立」（文永9年＝1272年）" },
  { y: 1274, tags: ["war"], reg: ["kyushu"], t: "十月、蒙古と高麗の軍が対馬・壱岐を襲い、博多湾に攻め寄せました。浜は、焼かれました（文永の役）。", k: "hist", src: "Wikipedia「文永の役」（文永11年10月5日〜20日）", fx: (s) => { adj(s, { w: -0.4 * sc(s) }); addRisk(s, 0.015, "文永の役", "浜の方から、煙が上がっていました。"); } },
  { y: 1274, reg: ["kyo", "kinai", "kamakura", "togoku", "saigoku", "michinoku"], t: "海の向こうから蒙古の軍が九州に攻めてきて、引き揚げていったそうです。寺々では、敵国を退ける祈祷が続いています。", k: "hist", src: "Wikipedia「文永の役」「叡尊」（四天王寺での祈祷）" },
  { y: 1274, when: (s) => s.st === "so" || s.st === "kugutsu" || s.st === "hinin", t: "一遍という聖が、すべての財を捨てて遊行の旅に出ました。熊野で「信不信を選ばず、浄不浄を嫌わず」念仏の札を配れというお告げを受けたそうです。", k: "hist", src: "Wikipedia「一遍」（文永11年）" },
  { y: 1275, reg: ["kinai", "saigoku"], when: (s) => s.st === "nomin", t: "紀伊国の阿氐河荘の百姓たちが、地頭の非道を荘園領主に訴え出たそうです。逆らえば「耳を切り、鼻を削ぎ、髪を切って尼にする」と脅されたと書いてあったとか。", k: "hist", src: "Wikipedia「阿氐河荘」（建治元年＝1275年『百姓申状』）／「地頭」" },
  { y: 1276, reg: ["kyushu"], when: (s) => !isNoble(s), t: "三月から、博多湾の浜に石の防塁（石築地）を築く工事が始まりました。費えは、田一反につき一寸の割合で、国中に割り当てられています。", k: "hist", src: "Wikipedia「元寇防塁」（建治2年＝1276年3月。大隅国の石築地賦役文書）", fx: (s) => { adj(s, { w: -0.3 * sc(s), hp: -2 }); } },
  { y: 1278, epi: "eki", tags: ["epidemic"], t: "疫病が流行り、年号が弘安と改められました。", k: "hist", src: "Wikipedia「元号一覧 (日本)」（弘安改元は疫病によるとみられる）" },
  { y: 1279, reg: ["togoku", "kamakura"], when: (s) => s.st === "so" || s.st === "kugutsu" || s.st === "hinin" || s.st === "nomin", t: "信濃国の佐久で、一遍の一行が輪になって踊りながら念仏を唱え始めたそうです（踊り念仏）。見物人も、つられて踊るとか。", k: "hist", src: "Wikipedia「一遍」（弘安2年＝1279年、信濃国佐久郡）" },
  { y: 1279, reg: ["kamakura"], when: (s) => isNoble(s) || s.st === "kanjin" || s.st === "kyomin", t: "亡き歌人・藤原為家の側室だった阿仏尼が、所領争いの訴えのために鎌倉に下ってきたそうです。息子の為相のためで、旅の日記は十月十六日から始まっているとか。", k: "hist", src: "Wikipedia「十六夜日記」（播磨国細川荘をめぐる為相と為氏の争い。日記は10月16日に始まる。下向を1277年とする説もある）／「藤原為家」（建治元年＝1275年没）" },
  { y: 1281, tags: ["war"], reg: ["kyushu"], t: "五月、蒙古の大軍がまた来ました。博多湾の石築地に阻まれて上陸できず、閏七月には海の上で崩れていきました（弘安の役）。", k: "hist", src: "Wikipedia「弘安の役」（弘安4年5月21日〜閏7月7日）／「元寇防塁」", fx: (s) => addRisk(s, 0.012, "弘安の役", "沖に、数えきれないほどの帆が見えました。") },
  { y: 1282, reg: ["kamakura"], when: (s) => s.st === "so" || s.st === "hinin" || s.st === "kugutsu", t: "一遍の一行が鎌倉に入ろうとして、拒まれたそうです。踊る念仏は、鎌倉の好みではなかったようです。", k: "hist", src: "Wikipedia「一遍」（弘安5年＝1282年、鎌倉入りを拒絶される）" },
  { y: 1283, when: (s) => s.st === "so", t: "尾張の僧・無住が、仏の教えをおかしな話で説く『沙石集』を書き上げました。百五十ほどの話が入っています。", k: "hist", src: "Wikipedia「沙石集」（弘安6年＝1283年成立）" },
  { y: 1284, when: (s) => isBuke(s) || s.region === "kamakura" || isNoble(s), t: "四月、蒙古を二度退けた執権北条時宗が、三十四歳で亡くなりました。", k: "hist", src: "Wikipedia「北条時宗」（弘安7年4月4日、享年34）" },
  { y: 1285, reg: ["kamakura", "togoku"], tags: ["war"], t: "十一月、鎌倉で、内管領の平頼綱が有力御家人の安達泰盛を攻め滅ぼしました（霜月騒動）。泰盛の一族五百人あまりが殺され、上野や武蔵の御家人も多く討たれました。", k: "hist", src: "Wikipedia「霜月騒動」（弘安8年11月17日）", fx: (s) => addRisk(s, isBuke(s) ? 0.03 : 0.005, "霜月騒動", "将軍の御所まで、火が回りました。") },
  { y: 1285, reg: ["kyushu"], when: isBuke, t: "鎌倉の騒動が九州に飛び火し、筑前の岩門城で、安達泰盛の子・盛宗が少弐経資に攻められて討たれました（岩門合戦）。", k: "hist", src: "Wikipedia「霜月騒動」（岩門合戦）" },
  { y: 1286, reg: ["kinai", "kyo"], t: "宇治橋の掛け替えが終わりました。西大寺の叡尊が、殺生をやめさせるため宇治川の網代を壊させ、橋の南に十三重の石塔を建てたそうです。宇治川の漁師たちは、困っています。", k: "hist", src: "Wikipedia「叡尊」（弘安7年に網代を破却、弘安9年11月19日宇治橋修造竣工、浮島十三重石塔）" },
  { y: 1293, reg: ["kamakura", "togoku"], tags: ["disaster"], t: "四月、鎌倉を大地震が襲いました。建長寺は倒れて燃え、由比ヶ浜の鳥居のあたりには百四十人の死体が転がっていたと、ある僧の日記は記します。死者を二万三千あまりとする記録もあります。", k: "hist", src: "Wikipedia「永仁鎌倉地震」（正応6年4月。『親玄僧正日記』『鎌倉年代記裏書』）", fx: (s) => { adj(s, { w: -0.4 * sc(s) }); addRisk(s, s.region === "kamakura" ? 0.06 : 0.01, "鎌倉大地震", "山が崩れて、寺を土の下に埋めました。"); } },
  { y: 1293, reg: ["kamakura"], t: "大地震の十日後、執権北条貞時が、権勢をふるっていた平頼綱の屋敷を攻め、頼綱の一族は自害しました（平禅門の乱）。", k: "hist", src: "Wikipedia「平禅門の乱」（正応6年4月22日）" },
  { y: 1297, when: (s) => s.st === "gokenin" || s.st === "gozoku" || s.st === "kyomin" || (s.tier && s.tier.id === "kashiage"), t: "三月、幕府が徳政令を出しました。御家人が売ったり質に入れたりした所領は、元の持ち主に返せというものです（永仁の徳政令）。借上たちは、青ざめています。", k: "hist", src: "Wikipedia「永仁の徳政令」（永仁5年3月6日）" },
  { y: 1300, when: (s) => s.st === "gokenin" || s.st === "kanjin", t: "このころ、幕府の歴史書『吾妻鏡』がまとめられたといいます。幕府の末期に、北条得宗家の立場からまとめられた本です。記録の抜けている年も、いくつかあります。", k: "hist", src: "Wikipedia「吾妻鏡」（正安2年＝1300年ごろ成立。空白期間がある）" },
  { y: 1311, epi: "eki", tags: ["epidemic"], t: "疫病が流行り、年号が応長と改められました。", k: "hist", src: "Wikipedia「元号一覧 (日本)」（応長改元は疫病による）" },
  { y: 1317, when: isNoble, t: "持明院統と大覚寺統の皇位の争いに、幕府が「次の皇位は両方で話し合って決めよ」と言いました（文保の和談）。話し合いは、まとまりませんでした。", k: "hist", src: "Wikipedia「両統迭立」（文保元年＝1317年）" },
  { y: 1324, when: isNoble, t: "後醍醐天皇の側近、日野資朝と日野俊基が、幕府を倒す計画の疑いで捕らえられました（正中の変）。", k: "hist", src: "Wikipedia「正中の変」（元亨4年9月19日）" },
  { y: 1326, tags: ["epidemic"], fx: (s) => adj(s, { hp: -3 }), t: "疫病と地震が続き、年号が嘉暦と改められました。", k: "hist", src: "Wikipedia「元号一覧 (日本)」（嘉暦改元は疫病と地震による）" },
  { y: 1329, tags: ["epidemic"], fx: (s) => adj(s, { hp: -3 }), t: "疫病が流行り、年号が元徳と改められました。", k: "hist", src: "Wikipedia「元号一覧 (日本)」（元徳改元は疫病による）" },
  { y: 1331, when: (s) => isNoble(s) || s.region === "kyo" || s.region === "kinai", tags: ["war"], t: "後醍醐天皇が京を出て笠置山にこもり、幕府に兵を挙げました（元弘の乱）。河内では、楠木正成という武士が赤坂に城を構えています。", k: "hist", src: "Wikipedia「元弘の乱」（元徳3年＝元弘元年）／「悪党」（楠木正成は悪党と呼ばれた人々だったと考えられている）" },
  { y: 1332, when: (s) => isNoble(s) || isBuke(s), t: "捕らえられた後醍醐天皇が隠岐へ流され、持明院統の光厳天皇が立てられました。日野資朝は処刑されました。", k: "hist", src: "Wikipedia「元弘の乱」" },
  { y: 1333, reg: ["kamakura"], tags: ["war"], t: "五月、新田義貞の軍勢が鎌倉に攻め込みました。稲村ヶ崎の波打ち際を抜けて町に入った兵もいたそうです。二十二日、北条高時ら一門は東勝寺で自害しました。鎌倉幕府は、ここで終わりました。", k: "hist", src: "Wikipedia「鎌倉の戦い」「東勝寺合戦」（元弘3年5月18日〜22日。『太平記』は自害した者を870余人とする）", fx: (s) => { adj(s, { w: -0.4 * Math.max(0, s.wealth) }); addRisk(s, isBuke(s) ? 0.2 : 0.04, "鎌倉の戦い", "町じゅうに火がかけられました。"); } },
  { y: 1333, reg: ["kyo", "kinai", "togoku", "saigoku", "kyushu", "michinoku"], t: "京の六波羅も、鎌倉も、鎮西探題も落ちました。百五十年近く続いた幕府が、あっという間になくなりました。時代が変わりましたが、あなたの暮らしは特に変わりません。たぶん。", k: "hist", src: "Wikipedia「元弘の乱」（六波羅・鎌倉・鎮西探題の陥落、鎌倉幕府と北条得宗家の滅亡）" },
  { y: 1334, t: "年号が建武と改められました。前の年から、後醍醐天皇が自ら政治を行っています（建武の新政）。所領の安堵も恩賞も、天皇の綸旨ひとつで決まるそうです。", k: "hist", src: "Wikipedia「建武の新政」（元弘3年6月に親政を開始し、翌年建武に改元。土地所有権や訴訟の申請には天皇の綸旨を必要とした）" },
  { y: 1334, when: (s) => s.region === "kyo" || isNoble(s) || isBuke(s), t: "京の二条河原に落書が掲げられました。「此頃都ニハヤル物 夜討 強盗 謀綸旨 召人 早馬 虚騒動 生頸 還俗 自由出家 俄大名……」。", k: "hist", src: "Wikipedia「二条河原の落書」（建武元年＝1334年8月成立。翌年とする説もある）／「建武の新政」" },
  { y: 1335, reg: ["kamakura", "togoku"], tags: ["war"], t: "七月、北条高時の遺児・時行が信濃で兵を挙げ、一時は鎌倉を取り戻しました（中先代の乱）。八月には、足利尊氏に追われました。", k: "hist", src: "Wikipedia「中先代の乱」（建武2年7月14日〜8月19日）", fx: (s) => addRisk(s, isBuke(s) ? 0.05 : 0.01, "中先代の乱", "鎌倉は、二年で三度、持ち主が変わりました。") },
  { y: 1336, t: "五月、摂津の湊川で、楠木正成が足利尊氏の軍に敗れて討たれました。後醍醐天皇は吉野に移り、天皇が二人いる時代（南北朝時代）が始まります。時代がまた変わりましたが、あなたの暮らしは特に変わりません。", k: "hist", src: "Wikipedia「湊川の戦い」（延元元年/建武3年5月25日）／「南北朝時代 (日本)」" },
  { y: 1338, t: "足利尊氏が征夷大将軍になりました。京に、また武家の政権ができました。のちに室町幕府と呼ばれます。", k: "hist", src: "Wikipedia「足利尊氏」（在任1338〜1358年）" },
  { y: 1342, tags: ["epidemic"], fx: (s) => adj(s, { hp: -3 }), t: "天変や疫病が続き、年号が康永と改められました。", k: "hist", src: "Wikipedia「元号一覧 (日本)」（康永改元は天変や疫病による）" },
  { y: [1350, 1352], tags: ["war"], reg: ["kyo", "kinai", "kamakura", "togoku"], t: "足利尊氏と弟の直義が争い、武士たちが二つに割れて戦っています（観応の擾乱）。", k: "hist", src: "Wikipedia「観応の擾乱」（1350〜1352年）", fx: (s) => addRisk(s, isBuke(s) ? 0.04 : 0.006, "観応の擾乱", "昨日の味方が、今日の敵でした。") },
  // ---- 宗派の歩み（その宗派の僧尼に） ----
  { y: 1236, reg: ["kinai", "kyo"], when: (s) => s.st === "so", t: "東大寺で、叡尊・覚盛らが、師から授かるのではなく自ら誓って戒を受けました（自誓受戒）。途絶えかけた戒律を立て直すつもりだそうです。", k: "hist", src: "Wikipedia「叡尊」（嘉禎2年＝1236年、覚盛・円晴・有厳らと東大寺で自誓受戒）" },
  { y: 1227, reg: ["kyo"], when: (s) => s.st === "hinin" || (s.st === "so" && s.flags.sect !== "jodo" && s.flags.sect !== "shinran"), t: "延暦寺の衆徒が、東山の法然の廟所を襲って壊しました（嘉禄の法難）。後の日蓮の書には、このとき延暦寺が祇園社の犬神人に破却を命じたとあります。", k: "hist", src: "Wikipedia「嘉禄の法難」／「犬神人」（日蓮の『御書』に、嘉禄3年の法然墓所破却を犬神人に命じたとあり、これが祇園社犬神人の初見と思われる）" },
  { y: 1247, when: (s) => s.st === "so" && (s.flags.sect === "soto" || s.flags.sect === "zen" || s.region === "kamakura"), t: "越前の道元が、執権北条時頼らに招かれて鎌倉に下り、半年ほど禅を説いたそうです。", k: "hist", src: "Wikipedia「道元」（宝治元年〜3年＝1247〜1249年ごろ、北条時頼・波多野義重らの招請で鎌倉に下向し、半年間教化した）" },
  { y: 1252, reg: ["togoku", "kamakura", "michinoku"], when: (s) => s.st === "so" && (s.flags.sect === "ritsu" || s.flags.sect === "kenmitsu"), t: "西大寺の忍性が関東に下り、常陸の三村寺を拠点に、内海の舟を使って布教を始めたそうです。", k: "hist", src: "Wikipedia「忍性」（建長4年＝1252年、関東へ赴き常陸三村寺を拠点に布教した）" },
  { y: 1264, reg: ["togoku", "kamakura"], when: (s) => s.st === "so" && s.flags.sect === "nichiren", t: "安房の小松原で、日蓮の一行が東条景信らに襲われ、弟子の鏡忍房日暁と信者の工藤吉隆が討たれたそうです。日蓮も額を斬られ、左手を折りました（小松原法難）。", k: "hist", src: "Wikipedia「小松原法難」（文永元年＝1264年11月11日）" },
  { y: 1264, reg: ["kamakura"], when: (s) => s.st === "hinin" || (s.st === "so" && s.flags.sect === "ritsu"), t: "律僧の忍性が、鎌倉の雪ノ下で、非人三千人に施しをしたそうです。", k: "hist", src: "Wikipedia「忍性」（文永元年＝1264年、鎌倉雪ノ下で非人3000人を救済）" },
  { y: 1274, when: (s) => s.st === "so" && s.flags.sect === "nichiren", t: "佐渡から赦されて鎌倉に戻った日蓮は、他宗と肩を並べて敵国調伏の祈祷をしてほしいという幕府の申し出を断り、甲斐の身延山に入ったそうです。", k: "hist", src: "Wikipedia「日蓮」（文永11年＝1274年に佐渡流罪を赦免され、幕府の申し出を一蹴して身延山に入った）" },
  { y: 1279, reg: ["togoku", "kamakura"], when: (s) => s.st === "so" && s.flags.sect === "nichiren", t: "駿河の熱原郷で、法華経を信じる百姓たちが稲刈りの最中に武装した騎馬の一団に襲われ、二十人が捕らえられて鎌倉へ送られたそうです（熱原法難）。", k: "hist", src: "Wikipedia「日興」（弘安2年＝1279年9月21日、農民信徒20人が逮捕され、鎌倉の平頼綱の館で尋問を受けた）" },
  { y: 1282, when: (s) => s.st === "so" && (s.flags.sect === "zen" || s.region === "kamakura"), t: "北条時宗が、宋から招いた無学祖元を開山として、鎌倉に円覚寺を開きました。", k: "hist", src: "Wikipedia「円覚寺」（弘安5年＝1282年創建。開基は北条時宗、開山は無学祖元）" },
  { y: 1285, reg: ["kamakura", "togoku"], when: (s) => s.st === "so" && s.sex === "f", t: "北条時宗の妻だった覚山尼が、鎌倉に尼寺を開いたと伝わります（のちの東慶寺）。前の年、時宗の臨終の床で、夫婦そろって無学祖元のもとで髪を下ろした人です。", k: "hist", src: "Wikipedia「東慶寺」（1285年創建と伝える。開山の覚山尼は安達義景の娘で北条時宗の夫人。1284年、時宗の臨終に際し無学祖元を導師に夫婦で出家した）" },
  { y: 1289, when: (s) => s.st === "so" && s.flags.sect !== "ji", t: "遊行の聖・一遍が、摂津の兵庫で亡くなったそうです。十五年半、国々を歩き続けた果てでした。", k: "hist", src: "Wikipedia「一遍」（正応2年＝1289年、摂津兵庫津の観音堂で没した）" },
  { y: 1299, when: (s) => s.st === "so" && (s.flags.sect === "zen" || s.flags.sect === "soto"), t: "執権の北条貞時が、鎌倉の浄智寺を「五山」とするよう命じたと伝わります。宋にならって、禅寺にも寺の格の序列ができてきました。", k: "hist", src: "Wikipedia「五山」（正安元年＝1299年、北条貞時が浄智寺を五山とするよう命じたのが日本で最古と伝わる）" },
  { y: 1307, reg: ["kyo", "kinai"], when: (s) => s.st === "so" && (s.flags.sect === "nichiren" || s.flags.sect === "kenmitsu"), t: "延暦寺・東寺・仁和寺などの京の諸大寺が、辻説法を続ける法華の僧・日像を、そろって朝廷に訴えたそうです。", k: "hist", src: "Wikipedia「日像」（徳治2年＝1307年、延暦寺・東寺・仁和寺・南禅寺・知恩寺などの諸大寺から迫害を受け、朝廷に合訴された）" },
  { y: 1298, when: (s) => s.st === "gokenin" && s.age >= 15, t: "二月、幕府は去年の徳政令のうち、御家人の所領の売買と質入れの禁止を取りやめました。売った所領を取り戻せという定めのほうは、そのまま残りました。借上は、また御家人に銭を貸すかどうか、思案しています。", k: "hist", src: "Wikipedia「永仁の徳政令」（永仁6年＝1298年2月、越訴の停止と売買・質入れの禁止は廃止されたが、売却地の取り戻しは再確認された）" },
];
/* ---------------- 政変（貴族が「どちらにつくか」を選ぶ） ---------------- */
// sides: win=勝った側 lose=負けた側 mid=関わらない。sev: 負けた側への処分の重さ（exile=左遷・流罪 / death=処刑の危険あり / dismiss=解官）
/* ---------------- 政変（公家・武家が「どちらにつくか」を選ぶ） ---------------- */
// who: kuge=公家（官人）/ buke=御家人（hikenin:true なら非御家人の武士も）。reg: 巻き込まれる地域
// sides: win=勝った側 lose=負けた側 mid=関わらない。sev: 負けた側への処分（exile=流罪・左遷 / death=処刑・討死の危険 / dismiss=解官・所領の一部没収）
const EAST = ["togoku", "kamakura"];
const POLITICS = [
  { id: "kagetoki", who: "buke", reg: EAST, y: 1199, title: "梶原景時の弾劾", src: "Wikipedia「梶原景時」（結城朝光の言葉を頼家への誹謗と讒言。御家人66名の連判状。正治2年＝1200年1月、駿河国で一族とともに討たれる）",
    lead: "頼朝亡きあと、侍所の梶原景時が、ある御家人の言葉を将軍への誹謗だと讒言しました。怒った御家人たちが、景時を退けよという連判状に名を連ねています。",
    sides: [["win", "連判状に名を連ねる", "三浦義村・和田義盛ら66人の側"], ["lose", "景時をかばう", "将軍の側近の側"], ["mid", "名を連ねずにおく", "様子を見る"]],
    winText: "景時は一族とともに鎌倉を去り、翌年の正月、京へ向かう途中の駿河で、土地の武士たちに討たれました。", sev: "dismiss" },
  { id: "hiki", who: "buke", reg: EAST, y: 1203, title: "比企能員の変", src: "Wikipedia「比企能員の変」（建仁3年9月2日）",
    lead: "将軍頼家の舅として力をふるう比企能員と、頼家の母方の祖父・北条時政のあいだが、ただならぬ空気です。",
    sides: [["win", "北条時政に従う", "尼御台（北条政子）と時政の側"], ["lose", "比企能員に従う", "将軍の外戚の側"], ["mid", "館にこもる", "様子を見る"]],
    winText: "比企能員は北条時政の謀略で討たれ、比企の一族は、頼家の嫡男一幡もろとも滅ぼされました。", sev: "death" },
  { id: "hatakeyama", who: "buke", reg: EAST, y: 1205, title: "畠山重忠の乱", src: "Wikipedia「畠山重忠の乱」（元久2年6月22日、武蔵国二俣川）",
    lead: "武蔵の畠山重忠に、謀反の疑いがかけられました。北条義時が大軍を率いて討伐に向かいます。重忠の手勢は、わずかだそうです。",
    sides: [["win", "討伐軍に加わる", "北条義時の側"], ["lose", "重忠に味方する", "畠山の側"], ["mid", "病と称して加わらない", "様子を見る"]],
    winText: "二俣川で、百三十四騎の重忠は、数千騎の討伐軍に討たれました。武蔵を手に入れたい北条時政の策謀だった、とも言われます。", sev: "death" },
  { id: "wada", who: "buke", reg: EAST, y: 1213, title: "和田合戦", src: "Wikipedia「和田合戦」（建暦3年5月2〜3日、鎌倉市街）",
    lead: "和田義盛が北条義時と対立し、一族を率いて兵を挙げようとしています。鎌倉の町が、戦場になりそうです。",
    sides: [["win", "将軍の御所を守る", "北条義時・三浦義村の側"], ["lose", "和田義盛に加わる", "和田・横山の側"], ["mid", "館の門を閉ざす", "様子を見る"]],
    winText: "二日にわたる市街戦の末、和田義盛は討たれ、和田方の二百三十人あまりが討死・自害しました。", sev: "death" },
  { id: "jokyu", who: "kuge", y: 1221, title: "承久の乱", src: "Wikipedia「承久の乱」（承久3年）",
    lead: "後鳥羽上皇が、執権北条義時を討てという命令を出しました。都の公家は、上皇に従うよう求められています。",
    sides: [["lose", "後鳥羽上皇に従う", "朝廷の側"], ["win", "ひそかに幕府に通じる", "鎌倉の側（西園寺公経らは幽閉された）"], ["mid", "関わらない", "屋敷にこもる"]],
    winText: "幕府軍が京を制しました。後鳥羽上皇は隠岐、順徳上皇は佐渡へ流され、上皇方の公卿の一部は処刑されました。", sev: "death" },
  { id: "jokyuB", who: "buke", hikenin: true, y: 1221, title: "承久の乱", src: "Wikipedia「承久の乱」（承久3年5月15日、五畿七道に義時追討の官宣旨。在京の武士や近国の守護が京方についた）",
    lead: "後鳥羽上皇が、執権北条義時を討てという命令を諸国の武士に出しました。上皇の使いも、鎌倉の使いも、あなたのもとへ来ています。",
    sides: [["win", "鎌倉の軍に加わって京へ上る", "幕府の側"], ["lose", "上皇の召しに応じる", "朝廷の側"], ["mid", "所領にとどまる", "様子を見る"]],
    winText: "幕府軍は宇治・瀬田を破って京に入りました。上皇方についた武士の所領三千か所あまりが没収され、手柄を立てた東国の武士たちに分け与えられました。", sev: "death" },
  { id: "kujo", who: "kuge", y: 1246, title: "九条道家の失脚", src: "Wikipedia「関東申次」（寛元4年＝1246年、九条道家の失脚後、関東申次は幕府の指名する正式な役職となり、西園寺家が世襲）",
    lead: "前の将軍の父・九条道家が、鎌倉の騒動に関わったと疑われています。朝廷と幕府の取り次ぎ役（関東申次）も、取り上げられそうです。",
    sides: [["win", "西園寺家に近づく", "次の関東申次の側"], ["lose", "九条家に仕え続ける", "道家の側"], ["mid", "関わらない", "様子を見る"]],
    winText: "道家は力を失い、関東申次は西園寺家が代々務めることになりました。", sev: "dismiss" },
  { id: "hoji", who: "buke", reg: EAST, y: 1247, title: "宝治合戦", src: "Wikipedia「宝治合戦」（宝治元年6月5日）",
    lead: "執権北条時頼と、幕府最大の御家人・三浦泰村の一族が、にらみ合っています。",
    sides: [["win", "北条時頼の側につく", "執権と安達の側"], ["lose", "三浦泰村の側につく", "三浦と前将軍の側"], ["mid", "館にこもる", "様子を見る"]],
    winText: "三浦の館に火がかけられ、泰村ら三浦一族と味方の五百人あまりは、頼朝の法華堂で自害しました。", sev: "death" },
  { id: "shimotsuki", who: "buke", reg: EAST, y: 1285, title: "霜月騒動", src: "Wikipedia「霜月騒動」（弘安8年11月17日）",
    lead: "執権時宗が亡くなり、跡を継いだ貞時の外戚・安達泰盛と、北条得宗家の執事（内管領）平頼綱の対立が深まっています。御家人たちも、泰盛の改革に賛成する者と嫌う者に割れています。",
    sides: [["win", "平頼綱（得宗家）の側につく", "御内人の側"], ["lose", "安達泰盛の側につく", "有力御家人の側"], ["mid", "関わらない", "様子を見る"]],
    winText: "頼綱の兵が先に動き、泰盛は討たれました。安達の一族五百人あまりが殺され、騒ぎは上野・武蔵から九州にまで広がりました。", sev: "death" },
  { id: "shochu", who: "kuge", y: 1324, title: "正中の変", src: "Wikipedia「正中の変」（元亨4年9月19日）",
    lead: "後醍醐天皇の側近たちが、幕府を倒す相談をしているという噂です。あなたも誘われています。",
    sides: [["lose", "誘いに乗る", "日野資朝・俊基らの側"], ["mid", "聞かなかったことにする", "関わらない"]],
    winText: "計画が漏れたとされ、日野資朝と日野俊基が捕らえられました。", sev: "exile" },
  { id: "genko", who: "kuge", y: 1331, title: "元弘の乱", src: "Wikipedia「元弘の乱」", later: 1333,
    lead: "後醍醐天皇が京を出て、笠置山にこもりました。天皇に従う公家もいれば、持明院統の皇子を立てようとする公家もいます。",
    sides: [["lose", "後醍醐天皇に従って笠置へ", "大覚寺統・後醍醐の側"], ["win", "持明院統と幕府の側につく", "光厳天皇を立てる側"], ["mid", "屋敷にこもる", "様子を見る"]],
    winText: "笠置は落ち、後醍醐天皇は隠岐へ流されました。持明院統の光厳天皇が立てられました。……ただし、この話には続きがあります。", sev: "exile" },
  { id: "genkoB", who: "buke", hikenin: true, y: 1333, title: "鎌倉幕府の滅亡", src: "Wikipedia「元弘の乱」「鎌倉の戦い」（元弘3年5月。六波羅・鎌倉・鎮西探題が陥落）",
    lead: "後醍醐天皇の呼びかけに応じて、各地で兵が挙がっています。鎌倉からは、北条のために馳せ参じよとの催促が来ています。",
    sides: [["win", "天皇の側につく（足利・新田に加わる）", "倒幕の側"], ["lose", "北条と幕府に最後まで従う", "幕府の側"], ["mid", "所領にとどまる", "様子を見る"]],
    winText: "五月、六波羅が落ち、鎌倉が落ち、鎮西探題も落ちました。北条高時ら一門は、鎌倉の東勝寺で自害しました。", sev: "death" },
  { id: "nanboku", who: "kuge", y: 1336, title: "南北朝の分裂", src: "Wikipedia「南北朝時代 (日本)」「湊川の戦い」",
    lead: "足利尊氏が京を押さえ、持明院統の天皇を立てました。後醍醐天皇は京を抜け出し、吉野にこもるそうです。公家も、どちらに仕えるかを決めなければなりません。",
    sides: [["win", "京に残り、北朝に仕える", "足利尊氏が立てた天皇の側"], ["lose", "後醍醐天皇に従って吉野へ", "南朝の側"], ["mid", "どちらにも深入りしない", "様子を見る"]],
    winText: "京と吉野に、二人の天皇がいる時代が始まりました。", sev: "nanboku" }
];
function polAffected(s, P) {
  if (!P) return isNoble(s) || isOfficial(s) || s.st === "gokenin";
  if (P.who === "kuge") return isNoble(s) || isOfficial(s);
  if (P.reg && !P.reg.includes(s.region)) return false;
  return s.st === "gokenin" || (P.hikenin && (s.st === "gozoku" || s.st === "bushi"));
}
function polChoiceEligible(s, P) {
  if (s.age < 15 || s.flags.exile > 0 || s.sex !== "m") return false;
  if (P.who === "kuge") return isOfficial(s);
  return s.st === "gokenin" || (P.hikenin && s.st === "gozoku");
}
function polChoice(s, P) {
  return branch(s, "政変 ― " + P.title, P.lead, P.sides.map(([k, label, desc]) => ({
    label, desc, apply: (st) => { st.flags["pol_" + P.id] = k; return [k === "mid" ? "どちらにも与せず、成り行きを見守ることにしました。" : label + "ことにしました。"]; }
  })), P.src);
}
function polAuto(s, P) {
  const r = R(), winP = 0.35 + s.en / 250;
  const k = r < winP ? "win" : (r < winP + 0.2 && P.sides.some(x => x[0] === "lose") ? "lose" : "mid");
  s.flags["pol_" + P.id] = k; s.flags["polAuto_" + P.id] = 1;
}
function exile(s, years, why) {
  s.flags.exile = years; s.flags.exiledEver = 1; s.flags.exileWhy = why;
  s.rank = Math.max(0, s.rank - 1); s.juryo = 0;
  s.wealth *= 0.6; adj(s, { en: -15 });
  const dest = pick([["kyushu", "鎮西"], ["saigoku", "土佐"], ["togoku", "伊豆"], ["saigoku", "隠岐"], ["togoku", "佐渡"]]);
  s.region = dest[0];
  log(s, why + "の連座で、" + dest[1] + "へ流されました。位も一つ下げられました。", "bad");
}
// 御家人が負けた側だったとき：所領の没収（闕所）
function botsushu(s, part) {
  if (part) { s.flags.shoryo = Math.max(0, (s.flags.shoryo || 1) - 1); s.wealth *= 0.7; adj(s, { en: -8 }); log(s, "所領の一部を没収されました。", "bad"); return; }
  s.flags.shoryo = 0; s.flags.botsu = 1; s.wealth *= 0.35; adj(s, { en: -15 });
  log(s, "所領をすべて没収されました。御家人なのに、地頭職がひとつもありません（無足）。", "bad");
}
function polResolve(s, P) {
  const k = s.flags["pol_" + P.id];
  if (!k || s.flags["polDone_" + P.id]) return;
  s.flags["polDone_" + P.id] = 1;
  const auto = s.flags["polAuto_" + P.id];
  const who = auto ? (s.sex === "f" ? (s.married && s.spouseAlive ? "夫の家" : "実家") : "家") : "あなた";
  log(s, P.winText, "hist", P.src);
  const buke = P.who === "buke";
  if (P.later) s.flags["polLater_" + P.id] = k;
  if (k === "win") {
    adj(s, { en: auto ? 4 : 10 });
    if (buke && !auto && s.st === "gokenin" && R() < 0.4) { s.flags.shoryo = (s.flags.shoryo || 0) + 1; s.flags.onsho = 1; s.wealth += 6 * sc(s); log(s, "勝った側についた恩賞として、敵方から没収された郷の地頭職を与えられました（新恩給与）。", "good", "Wikipedia「御家人」（新恩給与は地頭補任の形で行われた）"); }
    else if (buke && !auto && s.st === "gozoku" && R() < 0.3) { s.st = "gokenin"; s.flags.shoryo = 1; s.flags.newGokenin = 1; log(s, "手柄が認められ、地頭職を与えられて御家人に加えられました。", "good"); }
    else if (!buke && !auto && isOfficial(s) && R() < 0.5 && s.rank < rankCap(s)) { s.rank++; log(s, "勝った側についた恩賞として、" + RANKS[s.rank] + "に昇進しました。", "good"); }
    else log(s, who + "は勝った側でした。周りの態度が、少し丁寧になりました。", "good");
    if (buke && !auto) addRisk(s, P.sev === "death" ? 0.03 : 0.005, P.title + "の戦いで", "勝った側にも、死人は出ます。");
    if (buke && !auto && isWarrior(s) && P.sev === "death") log(s, "戦いでの働きが、勝った側の帳面に書き留められました。" + gainKo(s, 4), "good");
  } else if (k === "mid") {
    adj(s, { en: -1 });
    log(s, who + "はどちらにも与しませんでした。嵐は頭の上を通り過ぎていきました。", "n");
  } else {
    if (P.sev === "nanboku") { s.region = "kinai"; s.wealth *= 0.6; adj(s, { en: -6 }); log(s, (auto ? who + "は" : "") + "吉野の山の中で、もうひとつの朝廷に仕えることになりました。家領の荘園からの年貢は、ほとんど届きません。", "bad"); return; }
    if (auto) {
      adj(s, { en: -6 });
      if (buke && s.st === "gokenin" && P.sev === "death" && (s.sex === "m" || s.flags.joJito) && (s.flags.shoryo || 0) > 0 && R() < 0.35) { s.flags.shoryo--; s.wealth *= 0.7; fallLog(s, who + "は負けた側の一族と縁が深く、所領の一部を没収されました（地頭職 一か所↓）。" + (P.id === "shimotsuki" ? "安達の一族に近い上野・武蔵の御家人は、とくに多くが討たれ、所領を失いました。" : "勝った側の御家人たちが、空いた所領を待っています。"), "pol", P.id === "shimotsuki" ? "Wikipedia「霜月騒動」（騒動は全国に波及し、安達氏の基盤である上野国・武蔵国の御家人の被害が多かった）" : P.src); return; }
      log(s, who + "は負けた側でした。後ろ盾を失い、肩身の狭い思いをしています。", "bad"); return;
    }
    if (buke) {
      if (P.sev === "death") addRisk(s, 0.35, P.title + "で討たれて", "負けた側の首は、並べて晒されました。");
      if (R() < 0.75) botsushu(s, P.sev === "dismiss"); else { adj(s, { en: -8 }); log(s, "負けた側でしたが、一族の惣領のとりなしで、所領は安堵されました。", "bad"); }
      return;
    }
    const pPunish = clamp(0.35 + s.rank * 0.03, 0.3, 0.85);
    if (R() >= pPunish) { adj(s, { en: -8 }); log(s, "負けた側でしたが、処分は免れました。ただし、出世の道は細くなりました。", "bad"); return; }
    if (P.sev === "dismiss") { s.rank = Math.max(0, s.rank - 1); s.juryo = 0; adj(s, { en: -12 }); log(s, "官職を解かれました（解官）。", "bad"); return; }
    if (P.sev === "death" && s.rank >= 9 && R() < 0.4) { log(s, "謀反に加わった罪を問われ、捕らえられました。", "bad"); addRisk(s, 0.6, P.title + "の処刑", "鎌倉へ送られる途中で、斬られました。"); if (R() < 0.6) return; }
    exile(s, P.pardon ? 1 + Math.floor(R() * 2) : 3 + Math.floor(R() * 5), P.title);
  }
}
function yearTags(s) {
  const t = new Set();
  for (const h of HIST) if (h.tags && histMatch(h, s)) h.tags.forEach(x => t.add(x));
  return t;
}
function blocked(ev, tags) { return !!(ev.block && ev.block.some(x => tags.has(x))); }
function histMatch(h, s) {
  const y = s.year;
  if (Array.isArray(h.y)) { if (y < h.y[0] || y > h.y[1]) return false; }
  else if (h.y !== y) return false;
  if (h.reg && !h.reg.includes(s.region)) return false;
  if (h.when && !h.when(s)) return false;
  return true;
}

/* ---------------- 疫病 ---------------- */
/* ---------------- 疫病 ---------------- */
function epidemic(s, kind) {
  const hm = hpMult(s);
  if (kind === "hoso") {
    if (s.flags.abata) { log(s, "一度かかった者は、二度はかからないようです。あばたが、お守りの代わりになりました。", "n"); return; }
    if (R() >= 0.5) { log(s, "幸い、うつりませんでした。", "n"); return; }
    const pd = clamp(0.3 * hm * (s.age < 10 ? 1.25 : 1), 0.08, 0.55);
    if (R() < pd) { s.forceDeath = { cause: "疱瘡（天然痘）", desc: "高い熱と全身の発疹。この時代、最も恐れられた病でした。" }; return; }
    s.flags.abata = 1; s.flags.sickY = s.year; adj(s, { hp: -10 });
    log(s, "疱瘡にかかりましたが、生き延びました。顔にあばたが残りました。", "bad");
  } else if (kind === "hashika") {
    if (s.flags.hashika) return;
    if (R() < 0.6) {
      const pd = clamp((s.age < 10 ? 0.16 : 0.06) * hm, 0.02, 0.3);
      if (R() < pd) { s.forceDeath = { cause: "赤斑瘡（はしか）", desc: "体中が赤い斑点で覆われました。執権の娘も、同じ病で亡くなっています。" }; return; }
      s.flags.hashika = 1; s.flags.sickY = s.year; adj(s, { hp: -5 }); log(s, "赤斑瘡にかかりましたが、治りました。", "bad");
    }
  } else {
    const pd = clamp(0.035 * hm * (isCity(s) ? 1.4 : 1), 0.02, 0.25);
    if (R() < pd) { s.forceDeath = { cause: "疫病", desc: "年号が改められるほどの流行でした。年号が改まっても、病は改まりませんでした。" }; return; }
    adj(s, { hp: -6 });
  }
}
/* ---------------- 毎年のランダムイベント ---------------- */
/* ---------------- 毎年のランダムイベント ---------------- */
const FARM = (s) => ["nomin", "gozoku", "gokenin"].includes(s.st) && isRural(s);
const EVENTS = [
  // ---- 村 ----
  { p: 0.11, tag: "good_harvest", block: ["famine", "bad_harvest", "flood", "disaster", "war"], when: (s) => FARM(s), fx: (s) => { adj(s, { w: 0.9 * sc(s) }); log(s, pick(["豊作でした。増えた分の何割かは、領主と地頭の取り分になりました。", "豊作でした。去年借りた米を、今年は利息ごと返せました。"]), "good"); } },
  { p: 0.055, tag: "bad_harvest", block: ["good_harvest", "flood"], when: (s) => FARM(s) || s.st === "furo", fx: (s) => { s.ytags.add("drought"); adj(s, { w: -1.2 * sc(s), hp: -4 }); log(s, "日照りでした。寺では雨乞いの祈祷が行われましたが、雨は来ませんでした。", "bad"); } },
  { p: 0.055, tag: "bad_harvest", block: ["good_harvest", "drought"], when: (s) => FARM(s) || s.st === "furo", fx: (s) => { s.ytags.add("rain"); adj(s, { w: -1.2 * sc(s), hp: -4 }); log(s, pick(["長雨で稲が腐りました。", "虫の害で、稲が一晩で枯れました。"]), "bad"); } },
  { p: 0.04, when: (s) => (s.st === "nomin" || s.st === "gyomin") && !(s.flags.guard > 0) && !isCity(s), src: "Wikipedia「阿氐河荘」「地頭」（地頭の非法を訴えた百姓申状）", fx: (s) => { adj(s, { w: -0.8 * sc(s) }); log(s, pick(["地頭の代官が来て、決まりより多くの米を取り立てていきました。", "地頭の代官に、館の普請の人夫に出ろと言われました。田植えの真っ最中です。"]), "bad"); } },
  { p: 0.035, when: (s) => (s.st === "nomin" || s.st === "gyomin") && s.sex === "m" && s.age >= 17 && s.age < 60, src: "Wikipedia「名主」（領主への年貢・公事・夫役）", fx: (s) => { adj(s, { hp: -4 }); log(s, pick(["夫役に駆り出され、荘園領主の倉まで年貢を運びました。", "夫役で、地頭の館の堀をさらいました。"]), "bad"); } },
  { p: 0.04, tag: "flood", block: ["good_harvest", "drought"], when: (s) => isRural(s) || s.st === "hinin", fx: (s) => { adj(s, { w: -0.6 * sc(s) }); if (s.st === "genin") { adj(s, { hp: -2 }); log(s, "川があふれ、主人の田が流されました。泥のかき出しに、何日も駆り出されました。", "bad"); } else log(s, s.st === "gyomin" ? "高潮で、浜の小屋と干していた網が流されました。" : s.st === "hinin" ? "大雨で河原の小屋が流されました。また建てます。" : "川があふれ、田が流されました。", "bad"); addRisk(s, 0.008, "洪水", "濁流は、夜に来ました。"); } },
  { p: 0.03, when: (s) => isRural(s) || isCity(s), fx: (s) => { adj(s, { w: -0.4 * sc(s) }); log(s, "夜討ちの強盗に入られました。盗られて困るものは、あまりありませんでした。", "bad"); addRisk(s, 0.006, "夜討ちに遭って", "抵抗したのが、まずかったようです。"); } },
  { p: 0.02, when: (s) => s.age >= 6, src: "『日本霊異記』上巻第二縁", fx: (s) => log(s, "狐が女に化けて人の妻になったという昔話を、年寄りが繰り返し話しています。「来つ寝（きつね）」の由来だそうです。", "n") },
  { p: 0.035, block: ["famine", "disaster", "war"], when: (s) => s.st === "gyomin", fx: (s) => { adj(s, { w: 0.8 }); log(s, "大漁でした。干物にして、市に回しました。", "good"); } },
  { p: 0.03, when: (s) => s.st === "gyomin" && R() > s.sai / 120, fx: (s) => { log(s, "嵐で舟が壊れました。", "bad"); adj(s, { w: -0.8 }); addRisk(s, 0.02, "海難", "嵐の夜、浜に戻ってきたのは舟の板だけでした。"); } },
  { p: 0.035, when: (s) => isRural(s) && s.st !== "gyomin", fx: (s) => { adj(s, { w: -0.3 * sc(s) }); log(s, pick(["猪が田を荒らしました。", "鹿が稲穂を食べていきました。"]), "bad"); } },
  { p: 0.025, block: ["famine", "disaster"], when: (s) => isRural(s), src: "『今昔物語集』巻28第38話（平茸）", fx: (s) => { adj(s, { hp: 2 }); log(s, "山で平茸がたくさん採れました。昔、谷に落ちても平茸を手放さなかった国司がいたそうです。", "good"); } },
  { p: 0.025, when: (s) => isRural(s), src: "『枕草子』第一段", fx: (s) => log(s, "夏の夜、蛍がたくさん飛び交っていました。昔の京の女房が「をかし」と書いた景色は、村ではただの夜です。", "n") },
  { p: 0.03, tag: "fest", block: ["famine", "epidemic", "war", "disaster", "drought"], when: (s) => isRural(s) && s.st !== "gyomin", src: "『栄花物語』（田植えの風景に歌い躍る田楽）／Wikipedia「田楽」", fx: (s) => log(s, "田植えの日、皆で歌い、囃しながら苗を植えました。", "n") },
  { p: 0.035, when: (s) => (s.st === "nomin" || (s.st === "genin" && geninMaster(s) !== "kuge")) && isRural(s), src: (s) => choSrc(kuniOf(s)), fx: (s) => log(s, choText(kuniOf(s)), "n") },
  { p: 0.04, when: (s) => isRural(s) && (s.region === "togoku" || s.region === "michinoku"), fx: (s) => { adj(s, { hp: -3 }); log(s, pick(["大雪で、家が半分埋まりました。", "冬が長く、蓄えの粟が春までもちませんでした。"]), "bad"); } },
  { p: 0.015, when: (s) => isRural(s) && (s.region === "togoku" || s.region === "michinoku") && s.age >= 10, fx: (s) => { log(s, "山で熊に出くわしました。", "bad"); addRisk(s, 0.08, "熊に襲われて", "山菜採りの帰りでした。"); } },
  { p: 0.03, when: (s) => s.age >= 6, fx: (s) => { adj(s, { hp: -1 }); log(s, "雷が近くの大木に落ちました。", "n"); } },
  { p: 0.04, block: ["famine", "war"], when: (s) => (s.st === "nomin" || s.st === "gozoku") && isRural(s), src: "Wikipedia「定期市」（三斎市。八の日なら8・18・28日）", fx: (s) => { adj(s, { w: 0.2 }); log(s, pick(["市の立つ日に、薪と布を持って出かけました。宋の銭で、塩と針を買いました。", "月に三度立つ市で、隣の荘の人と世間話をしました。今年の地頭の悪口で、ずいぶん盛り上がりました。"]), "n"); } },
  { p: 0.05, when: (s) => s.plan && s.plan.eff && s.plan.eff.nimo, src: "Wikipedia「二毛作」（鎌倉時代、畿内・西日本に稲と麦の二毛作が普及）", fx: (s) => { adj(s, { hp: -1 }); log(s, "稲刈りのあとの田に麦をまき、春に刈り取りました。田は、一年中休みません。あなたも休めません。", "n"); } },
  { p: 0.03, when: (s) => s.st === "nomin" && s.flags.ox, fx: (s) => { if (R() < 0.4) { s.flags.ox = 0; adj(s, { w: -0.5 }); log(s, "牛が病で死にました。家族の中で、いちばん泣いたのは父でした。", "bad"); } else log(s, "牛が、子を産みました。", "good"); } },
  { p: 0.025, when: (s) => (s.st === "gozoku" || (s.st === "nomin" && s.tier && s.tier.id === "myoshu")) && s.year >= 1250, src: "Wikipedia「代銭納」（鎌倉時代中期以後、年貢を貨幣で納める例が見られる）", fx: (s) => log(s, "今年の年貢は、米ではなく銭で納めることになりました。米を市で売って、銭に換えるところから始めます。", "n") },
  { p: 0.02, when: (s) => (s.st === "gozoku" || s.st === "gokenin") && s.region !== "kyo", src: "Wikipedia「割符」（鎌倉時代には荘園の年貢を運ぶ手間を省くために用いられた）／「問丸」", fx: (s) => log(s, "京の荘園領主へ送る年貢を、米で運ばずに割符にして送りました。紙切れ一枚で米が届く仕組みを、まだ半分くらいしか信じていません。", "n") },
  // ---- 浦 ----
  { p: 0.03, when: (s) => s.st === "gyomin" && (s.region === "saigoku" || s.region === "kyushu"), src: "Wikipedia「悪党」（瀬戸内海の海賊衆）", fx: (s) => { adj(s, { w: -0.4 }); log(s, "沖で、海賊の舟に網と魚を取られました。顔見知りの浦の者のような気もしました。", "bad"); addRisk(s, 0.006, "海賊に襲われて", "島陰から、見慣れた形の舟が出てきました。"); } },
  { p: 0.025, when: (s) => s.st === "gyomin", src: "Wikipedia「問丸」（港で年貢米の運送・倉庫を担った）", fx: (s) => { adj(s, { w: 0.3 }); log(s, "港の問丸に頼まれて、年貢米を積んだ船の荷下ろしを手伝いました。", "n"); } },
  // ---- 京・鎌倉の町 ----
  { p: 0.035, when: (s) => isCity(s) && !isNoble(s), fx: (s) => { adj(s, { w: -0.4 * Math.max(0.5, s.wealth * 0.2) }); if (R() < 0.35) { s.flags.fireY = s.year; log(s, "近くで出た火が燃え広がり、あなたの家も焼けました。家がぎっしり建っているので、火はよく回ります。", "bad"); } else log(s, pick(["近くで火事がありました。家がぎっしり建っているので、火はよく回ります。", "大風の夜、火事がありました。焼け出された人が、翌朝、もう家を建て始めていました。"]), "bad"); addRisk(s, 0.006, "火事", "風の強い夜でした。"); } },
  { p: 0.03, when: (s) => isCity(s) && s.st !== "kugyo" && s.st !== "kouzoku", fx: (s) => { adj(s, { hp: -3 }); log(s, "町で咳の病が流行っています。人が多いところは、病も多いのです。", "bad"); } },
  { p: 0.03, when: (s) => s.region === "kamakura" && s.age >= 6, src: "Wikipedia「鎌倉七口」（三方を山に囲まれ、切通しが出入り口）", fx: (s) => log(s, pick(["切通しを荷を背負った馬が行き交っています。坂は狭く、すれ違うたびに誰かが怒鳴ります。", "化粧坂の切通しを越えて、鎌倉の外に出ました。山を一つ越えるだけで、急に静かになります。"]), "n") },
  { p: 0.025, when: (s) => s.region === "kamakura", src: "Wikipedia「由比ヶ浜南遺跡」（中世の集団墓地。数千体の人骨が出土）", fx: (s) => log(s, "由比ヶ浜の砂浜には、引き取り手のない亡骸が埋められています。浜を歩くと、ときどき骨が出てきます。", "n") },
  { p: 0.03, tag: "fest", block: ["famine", "epidemic", "war"], when: (s) => s.region === "kamakura" && s.age >= 5, src: "Wikipedia「流鏑馬」（鶴岡八幡宮の放生会で奉納された）", fx: (s) => log(s, "八月の鶴岡八幡宮の放生会で、流鏑馬を見ました。的が割れるたびに、見物の人垣がどよめきます。", "good") },
  { p: 0.03, when: (s) => s.region === "kyo" && s.year >= 1221 && s.year <= 1333 && s.age >= 6 && !isNoble(s), src: "Wikipedia「六波羅探題」", fx: (s) => log(s, "六波羅の前を、東国の言葉で話す武士の一団が通っていきました。京の人は、聞こえないふりをしています。", "n") },
  { p: 0.035, when: (s) => s.st === "kyomin" && s.tier && s.tier.id !== "kashiage" && s.wealth < 0, src: "Wikipedia「借上 (中世)」", fx: (s) => { adj(s, { en: -1 }); log(s, "借上の使いが、利息の取り立てに来ました。帰り際に「来月も来る」と言いました。来なくていいです。", "bad"); } },
  { p: 0.03, when: (s) => s.st === "kyomin" && s.tier && s.tier.id === "kashiage" && s.st === s.birthStatus, fx: (s) => { if (R() < 0.5) { adj(s, { w: 1.5 }); log(s, "貸した銭が、利息ごと戻ってきました。借りた御家人は、また借りに来るでしょう。", "good"); } else { adj(s, { w: -1.5 }); log(s, "銭を貸した相手が、夜逃げしました。証文だけが、蔵に残りました。", "bad"); } } },
  { p: 0.03, when: (s) => s.st === "kyomin" && s.plan && s.plan.eff && s.plan.eff.yashiki, fx: (s) => { adj(s, { w: 0.3 }); log(s, s.region === "kamakura" ? "屋敷の主人が番役から戻り、土産の話で持ちきりでした。下働きの者には、土産はありません。" : "屋敷で歌会があり、夜更けまで灯りの番をしました。歌は、ひとつも分かりませんでした。", "n"); } },
  { p: 0.02, when: (s) => s.region === "kamakura" && s.year >= 1253, src: "Wikipedia「建長寺」（開山は宋の禅僧・蘭渓道隆）", fx: (s) => log(s, "巨福呂坂の寺から、聞き慣れない節の読経が聞こえてきます。宋から来た禅僧の寺だそうです。", "n") },
  { p: 0.025, when: (s) => s.region === "kamakura" && s.year >= 1253 && s.age >= 10, src: "Wikipedia「日蓮」（鎌倉で布教。念仏を厳しく批判した）", fx: (s) => log(s, "辻で、僧が大声で念仏の悪口を言っていました。念仏を唱えていた人たちが、遠巻きに睨んでいます。", "n") },
  { p: 0.02, when: (s) => s.region === "kamakura" && s.year >= 1267 && !isBuke(s), src: "Wikipedia「忍性」", fx: (s) => { adj(s, { toku: 1 }); log(s, "極楽寺の律僧たちが、病人に薬を配っていました。病んだ馬まで、手当てしているそうです。", "n"); } },
  // ---- 御家人・武士 ----
  { p: 0.08, when: (s) => s.year <= 1333 && s.st === "gokenin" && s.sex === "m" && s.age >= 17 && s.age < 60 && s.region !== "kamakura", src: "Wikipedia「大番役」（京都大番役。源頼朝が半年に短縮し、鎌倉中期には3か月に）", fx: (s) => { const q = s.year >= 1250 ? "三か月" : "半年", cost = (0.8 + 0.25 * Math.min(6, s.flags.shoryo || 0)) * sc(s); adj(s, { w: -cost, en: 2, hp: -2 }); log(s, "守護の催促で、京都大番役を務めました。" + q + "のあいだ、京の御所の門を守ります。旅の費えも、京での暮らしも、連れていく郎従の分まで、すべて自分持ちです（財 −" + fmtW(cost) + "）。" + bukeBorrow(s, "大番役"), "n"); addRisk(s, 0.006, "大番役の旅の途中で", "京からの帰り道でした。"); s.flags.banEver = 1; } },
  { p: 0.05, when: (s) => s.year <= 1333 && s.st === "gokenin" && s.sex === "m" && s.age >= 17 && s.age < 60 && (s.region === "togoku" || s.region === "kamakura"), src: "Wikipedia「大番役」（鎌倉大番役。将軍の御所の警備）", fx: (s) => { adj(s, { w: -0.4 * sc(s), en: 1.5 }); log(s, "鎌倉番役で、将軍の御所の警固に詰めました。夜通し篝火を焚いて、門の前に立ちます。", "n"); } },
  { p: 0.05, when: (s) => s.year <= 1333 && s.st === "gokenin" && s.age >= 15, src: "Wikipedia「関東御公事」（幕府が御家人に課した恒例・臨時の経済的な負担。所領の中の公事田の数に応じて課され、惣領が庶子の分までまとめて納めた。鎌倉中期から負担の増加で困窮する御家人が問題になった）", fx: (s) => { const cost = (0.4 + 0.2 * Math.min(6, s.flags.shoryo || 0)) * sc(s); adj(s, { w: -cost }); log(s, pick(["幕府から、寺の造営の費えを割り当てられました（関東御公事）。", "将軍の上洛の費えを割り当てられました。御恩の代わりに、奉公です。", "鶴岡八幡宮の修造の費えを割り当てられました（関東御公事）。所領の公事田の数で割り当てられるので、所領が多いほど重くなります。"]) + "（財 −" + fmtW(cost) + "）" + bukeBorrow(s, "公事"), "n"); } },
  { p: 0.12, when: (s) => (s.st === "gokenin" || s.st === "gozoku") && s.sex === "m" && s.region === "kyushu" && s.year >= 1275 && s.year <= 1332 && s.age >= 17 && s.age < 60, src: "Wikipedia「異国警固番役」（守護に従い4番編成・3月勤番で博多湾などを警備。のち非御家人にも課された）", fx: (s) => { const cost = (0.7 + 0.25 * Math.min(6, s.flags.shoryo || s.flags.land || 0)) * sc(s); adj(s, { w: -cost, hp: -2 }); log(s, "異国警固番役で、三か月のあいだ博多の浜を守りました。敵は来ませんでした。来ないことを確かめるのが、仕事です。兵粮も武具も、自分持ちです（財 −" + fmtW(cost) + "）。" + bukeBorrow(s, "警固番役"), "n"); s.flags.keigoEver = 1; } },
  { p: 0.15, when: (s) => s.region === "kyushu" && s.year >= 1276 && s.year <= 1332 && s.age >= 18 && (s.st === "gokenin" || s.st === "gozoku" || (s.st === "nomin" && (s.flags.myoshu || (s.tier && s.tier.id === "myoshu" && s.st === s.birthStatus)))), src: "Wikipedia「元寇防塁」（建治2年＝1276年から博多湾沿いに石築地を築造。大隅国の文書によれば、武家領か本所一円地かを問わず、田1反あたり1寸の割合で石築地役が課された。修理は元弘2年＝1332年まで続いた）", fx: (s) => { const cost = s.st === "nomin" ? 0.6 : (0.4 + 0.15 * Math.min(6, s.flags.shoryo || s.flags.land || 1)) * sc(s); adj(s, { w: -cost, hp: -1 }); log(s, (s.year <= 1281 ? "博多の浜に、異国に備える石築地を築く役が回ってきました。" : "博多の浜の石築地の修理の役が、また回ってきました。") + "田一反につき一寸の割合で、持ち場の石垣を受け持ちます（財 −" + fmtW(cost) + "）。" + bukeBorrow(s, "石築地役"), "n"); } },
  { p: 0.05, when: (s) => s.st === "gokenin" && s.sex === "m" && s.age >= 20 && (s.flags.shoryo || 0) > 0, src: "Wikipedia「地頭」「下地中分」", fx: (s) => { adj(s, { en: 1 }); log(s, "荘園領主の預所と、年貢の取り分をめぐって揉めています。預所は京の言葉で、あなたは東国の言葉で怒鳴り合いました。", "bad"); } },
  { p: 0.04, when: (s) => isBuke(s) && s.sex === "m" && s.age >= 15, fx: (s) => { adj(s, { en: 2 }); log(s, "隣の郷の武士と、境目の田をめぐって小競り合いになりました。" + gainKo(s, 1), "bad"); addRisk(s, 0.015, "所領争い", "境の杭一本のための戦いでした。"); } },
  { p: 0.04, tag: "fest", when: (s) => isBuke(s) && s.sex === "m" && s.age >= 12 && s.age < 50, src: "Wikipedia「笠懸」「犬追物」（騎射三物。笠懸は鎌倉時代に最盛期）", fx: (s) => { adj(s, { en: 1.5, hp: 0.5 }); log(s, pick(["一族の者と笠懸を競いました。三つ射て、二つ当たりました。", "犬追物に加わりました。犬を傷つけないよう、鏑矢で射ます。犬は、そう思っていないようでした。"]), "good"); } },
  { p: 0.03, when: (s) => isBuke(s) && s.sex === "m" && s.age >= 15 && s.age < 55 && !isCity(s), fx: (s) => { adj(s, { hp: 0.5, w: 0.3 }); log(s, "一族と郎従を集めて、巻狩りをしました。猪が一頭と、兎が少し。腹は、狩りの前より減りました。", "n"); } },
  { p: 0.04, when: (s) => s.st === "gokenin" && (s.flags.shichi > 0), src: "Wikipedia「借上 (中世)」", fx: (s) => log(s, "借上に、所領を質に入れた分の利息を払いました。所領から上がる年貢の、かなりの分です。", "bad") },
  { p: 0.03, when: (s) => s.st === "gokenin" && s.sex === "m" && s.age >= 20 && s.year >= 1232 && s.year <= 1333, src: "Wikipedia「問注所」「御成敗式目」", fx: (s) => { adj(s, { sai: 1, w: -0.3 * sc(s) }); log(s, "所領の境をめぐる訴訟のために、証文を抱えて鎌倉の問注所に通いました。裁きが出るまで、何年かかるかは分かりません。", "n"); } },
  { p: 0.025, when: (s) => s.st === "gokenin" && s.flags.soryoNow === undefined && s.tier && s.tier.id === "shoshi", src: "Wikipedia「惣領制」", fx: (s) => log(s, "惣領の家から、番役の費えを出せと言ってきました。庶子の家の取り分は、年々小さくなるのに、費えは小さくなりません。", "n") },
  { p: 0.025, when: (s) => s.st === "gozoku" && s.tier && s.tier.id === "gesu" && s.st === s.birthStatus, src: "Wikipedia「地頭請」「下地中分」", fx: (s) => log(s, pick(["地頭が、年貢の取り立てを全部請け負うと言い出しました（地頭請）。荘官の仕事が、ひとつ減りそうです。", "荘園領主と地頭が、田を半分ずつに分けるという話が出ています（下地中分）。あなたは、どちらの半分の荘官になるのでしょう。"]), "n") },
  { p: 0.05, when: (s) => s.st === "bushi", fx: (s) => { adj(s, { w: 0.3, hp: -1 }); log(s, "主人の供をして、旅をしました。主人は馬で、あなたは歩きです。", "n"); } },
  // ---- 公家 ----
  { p: 0.05, when: (s) => isNoble(s) && s.age >= 14, src: "Wikipedia「地頭」（荘園に置かれた地頭と荘園領主の対立）", fx: (s) => { adj(s, { w: -0.15 * Math.max(0, s.wealth) * 0.1 }); log(s, pick(["家領の荘園から、年貢が半分しか届きませんでした。地頭が押さえているそうです。", "家領の荘園の地頭を訴えるため、鎌倉へ使いを送りました。返事は、まだ来ません。"]), "bad"); } },
  { p: 0.04, when: (s) => (isNoble(s) || s.st === "kanjin") && s.age >= 14, fx: (s) => { adj(s, { sai: 1.5, en: 1 }); log(s, pick(["歌会に招かれ、題を出されて歌を詠みました。翌日、もっといい下の句を思いつきました。", "有職故実に詳しい老公卿に、儀式の作法を教わりました。三日かけて、笏の持ち方だけが分かりました。"]), "n"); } },
  { p: 0.03, when: (s) => isNoble(s) && s.age >= 14 && s.year >= 1205 && s.year <= 1235, src: "Wikipedia「新古今和歌集」（元久2年＝1205年竟宴）／「明月記」（藤原定家の日記、1180〜1235年）", fx: (s) => log(s, "藤原定家という歌人が、日記に世の中への不平を書きつけているそうです。歌はうまいが、気難しい人だとか。", "n") },
  { p: 0.03, when: (s) => isNoble(s) && s.age >= 14 && s.year >= 1221 && s.year <= 1333, src: "Wikipedia「六波羅探題」「関東申次」", fx: (s) => log(s, "朝廷の大事は、関東申次を通して鎌倉の意向を聞いてから決まります。今年も、鎌倉からの返事待ちで一年が過ぎました。", "n") },
  { p: 0.025, when: (s) => isNoble(s) && s.sex === "m" && s.age >= 15 && s.age < 55, fx: (s) => { adj(s, { hp: 1, en: 1 }); log(s, "蹴鞠の会に出ました。鞠を落とさないことが、出世と同じくらい大事な世界です。", "n"); } },
  // ---- 僧 ----
  { p: 0.05, when: (s) => s.st === "so" && s.plan && s.plan.eff && s.plan.eff.nembutsu && s.year >= 1204 && s.year <= 1230, src: "Wikipedia「法然」（延暦寺・興福寺は専修念仏の停止を求めた）", fx: (s) => { adj(s, { en: -1 }); log(s, "比叡山や南都の大寺が、念仏ばかり唱える僧を目の敵にしています。念仏の声を、少し落としました。", "bad"); } },
  { p: 0.04, when: (s) => s.st === "so" && s.plan && s.plan.eff && s.plan.eff.ritsu, src: "Wikipedia「叡尊」「忍性」", fx: (s) => { adj(s, { toku: 2, hp: -1 }); log(s, "非人の宿に粥を運び、病人の体を拭きました。師は、非人こそ文殊菩薩の化身だと言います。", "good"); } },
  { p: 0.04, when: (s) => s.st === "so" && !s.flags.shido, fx: (s) => { adj(s, { en: 1 }); log(s, pick(["蒙古を退ける祈祷に、三日三晩加わりました。", "武家の法事に呼ばれ、経を読みました。布施は、宋の銭でした。"].filter((x, i) => i === 1 || s.year >= 1268)), "n"); } },
  { p: 0.04, when: (s) => s.st === "so" && (s.flags.shido || s.flags.jishu), fx: (s) => { adj(s, { hp: -2, toku: 1 }); log(s, pick(["托鉢に出ましたが、どの家も戸を閉めていました。", "旅の途中、念仏の札を受け取ってくれた子どもが、札で鼻をかんでいました。"]), "n"); } },
  // ---- 下人・所従 ----
  { p: 0.05, when: (s) => s.st === "genin", src: "Wikipedia「所従」（譲渡・相続の対象）", fx: (s) => { adj(s, { hp: -3 }); log(s, pick(["主人の譲り状に、あなたの名が、田や馬と並んで書き込まれていました。", "主人の田を耕しました。自分の田はありません。", "主人の家の娘が嫁ぐとき、あなたの兄弟がひとり、嫁入り道具と一緒に連れていかれました。"]), "n"); } },
  { p: 0.04, when: (s) => s.st === "genin" && geninMaster(s) === "gokenin" && s.sex === "m" && s.age >= 16 && s.age < 55, fx: (s) => { adj(s, { hp: -2 }); log(s, "主人の番役の供をして、京まで荷を運びました。京の都は、門の前しか見ませんでした。", "n"); addRisk(s, 0.005, "主人の供の道中で", "主人の馬に遅れまいとして、川で足を取られました。"); } },
  // ---- 非人 ----
  { p: 0.06, when: (s) => s.st === "hinin", src: "Wikipedia「非人」（物乞いのほか、清掃・葬送・刑吏などにも従事した）", fx: (s) => { adj(s, { hp: -2 }); log(s, pick(["寺の門前で物乞いをしました。今日は、粥が一杯と宋の銭が三枚。", "河原で、引き取り手のない亡骸を葬りました。誰も礼は言いませんが、誰かがしなければなりません。", "冬の夜、小屋の隙間から風が吹き込みました。仲間と身を寄せて眠りました。"]), "n"); } },
  { p: 0.04, when: (s) => s.st === "hinin" && s.year >= 1240 && (s.region === "kinai" || s.region === "kamakura" || s.region === "kyo"), src: "Wikipedia「叡尊」（非人に斎戒を授け、文殊供養を行った）／「忍性」", fx: (s) => { adj(s, { hp: 4, toku: 2 }); log(s, "律僧たちが施行に来て、粥と衣を配りました。戒も授けてくれました。非人を文殊菩薩の化身として拝む僧もいます。拝まれるのは、妙な気持ちです。", "good"); } },
  { p: 0.03, when: (s) => s.st === "hinin", fx: (s) => { adj(s, { en: -1 }); log(s, "町の人に、道の端を歩けと言われました。もともと端を歩いていました。", "bad"); } },
  // ---- 遊女・傀儡 ----
  { p: 0.05, when: (s) => s.st === "kugutsu" && s.sex === "f" && s.age >= 14, fx: (s) => { adj(s, { w: 0.5 }); log(s, pick(["京へ大番役に上る東国の武士の一行が、宿に泊まりました。今様を所望されて、夜更けまで歌いました。", "鎌倉へ訴えに下る公家の一行が、宿に泊まりました。和歌を所望されましたが、今様で返しました。"]), "n"); } },
  { p: 0.03, when: (s) => s.st === "kugutsu" && s.age >= 14, fx: (s) => { adj(s, { hp: -3 }); log(s, "宿から宿への道中、山道で雨に降られ、峠の小屋で夜を明かしました。", "bad"); } },
  // ---- 流れ者 ----
  { p: 0.05, when: (s) => s.st === "furo", fx: (s) => { adj(s, { hp: -3 }); log(s, "荘園の侍に、どこの者だと問いただされました。走って逃げました。", "bad"); } },
  // ---- 全般 ----
  { p: 0.04, when: (s) => s.age >= 8, fx: (s) => { adj(s, { hp: -6 }); log(s, pick(["瘧病にかかり、熱と震えを繰り返しました。", "ひどい咳の病にかかりました。", "腹を下し、十日寝込みました。"]), "bad"); } },
  { p: 0.02, when: (s) => s.age >= 10 && !isNoble(s) && s.year >= 1175, fx: (s) => { adj(s, { toku: 2 }); log(s, "旅の聖が来て、南無阿弥陀仏と唱えれば誰でも極楽へ行けると説いていきました。誰でも、というところで、村の皆が少し前に出ました。", "n"); } },
  { p: 0.03, when: (s) => s.age >= 10 && s.year >= 1279 && !isNoble(s), src: "Wikipedia「一遍」（念仏札を配り、踊り念仏を行った）", fx: (s) => { adj(s, { toku: 1.5 }); log(s, "時衆の一行が来て、踊り念仏の踊り屋を建てました。鉦を打ち鳴らして踊る一行に、見物人もつられて踊りだしました。あなたも、少しだけ踊りました。", "good"); } },
  { p: 0.02, when: (s) => s.age >= 8 && s.year >= 1240, src: "Wikipedia「平家物語」（盲目の僧・生仏が語り手になったとする伝え）", fx: (s) => log(s, "盲目の法師が琵琶を弾きながら、平家の滅びる物語を語っていきました。壇ノ浦のくだりで、年寄りたちが泣いていました。", "n") },
  { p: 0.02, when: (s) => (s.region === "kamakura" || s.region === "togoku") && s.age >= 3, src: "Wikipedia「正嘉地震」（鎌倉で地震が多発したことが『吾妻鏡』に記される）", fx: (s) => { log(s, "地震がありました。鎌倉の人々は、慣れてきたと言いながら、まだ外へ飛び出します。", "n"); addRisk(s, 0.002, "地震", "古い家でした。"); } },
  { p: 0.025, when: (s) => s.age >= 15 && !isNoble(s) && s.year >= 1191, src: "Wikipedia「栄西」（茶を飲む習慣が広まるきっかけを作ったと伝えられる）", fx: (s) => log(s, "寺で、茶というものをふるまわれました。苦いので、体に効いているのだと思います。", "n") },
  // ---- 追加：村 ----
  { p: 0.03, when: (s) => (s.st === "nomin" || s.st === "gyomin") && !isCity(s) && s.age >= 8, src: "Wikipedia「地頭」（新補率法：地頭の検断で捕らえた犯人の財産の3分の1が地頭に与えられた）", fx: (s) => log(s, "村で盗人が捕まり、地頭の館へ引き立てられていきました。盗人の家財の三分の一は、地頭の取り分になるそうです。盗人より、地頭のほうが得をしたように見えます。", "n") },
  { p: 0.03, when: (s) => s.st === "nomin" && s.age >= 12, fx: (s) => { adj(s, { hp: -1 }); log(s, pick(["山で草を刈り、田に敷いて肥やしにしました。", "田の畔を直し、用水の溝をさらいました。", "日照りに備えて、溜め池の底をさらいました。"]), "n"); } },
  { p: 0.025, when: (s) => (s.st === "nomin" || s.st === "gyomin") && !isCity(s), fx: (s) => { adj(s, { w: -0.2 }); log(s, "旅の鋳物師が来て、鍋と鍬を直していきました。直し賃は、宋の銭で払いました。", "n"); } },
  { p: 0.025, when: (s) => isRural(s) && s.age >= 6, fx: (s) => log(s, pick(["道ばたの地蔵に、誰かが新しい前掛けを掛けていました。", "夜、遠くで狼が鳴いていました。", "子どもたちが、田の畔で蛙を追いかけていました。"]), "n") },
  { p: 0.03, when: (s) => s.st === "nomin" && s.flags.badY === s.year - 1, fx: (s) => { adj(s, { w: -0.4 * sc(s) }); log(s, "去年の年貢の残り（未進）を、今年の分と一緒に納めろと言われました。去年の米は、去年のうちに食べてしまいました。", "bad"); } },
  { p: 0.02, when: (s) => isRural(s) && s.year >= 1222 && (s.region === "kinai" || s.region === "saigoku") && s.age >= 10, src: "Wikipedia「承久の乱」（没収地に東国御家人が地頭として入部）", fx: (s) => log(s, "東国から来た地頭の一族は、言葉が違います。村の子どもたちが、真似をして笑っています。地頭の子も、こちらの言葉を真似して笑っています。", "n") },
  { p: 0.025, when: (s) => s.st === "nomin" && s.tier && s.tier.id === "myoshu" && s.st === s.birthStatus && s.age >= 20, src: "Wikipedia「名主」", fx: (s) => { adj(s, { en: 1, w: -0.2 * sc(s) }); log(s, "名主として、村の百姓の年貢をとりまとめました。足りない家の分は、ひとまず立て替えました。", "n"); } },
  // ---- 追加：浦 ----
  { p: 0.03, when: (s) => s.st === "gyomin" && s.sex === "f" && s.age >= 13, fx: (s) => { adj(s, { w: 0.3, hp: -1 }); log(s, "海に潜って、鮑と海藻を採りました。冷たい海から上がると、焚き火のありがたさが分かります。", "n"); } },
  { p: 0.03, when: (s) => s.st === "gyomin" && s.age >= 10, fx: (s) => log(s, pick(["浜に鯨が打ち上げられ、浦じゅうが総出で切り分けました。", "沖で、見たことのない形の帆の船が通っていきました。", "網を繕って一日が終わりました。"]), "n") },
  { p: 0.15, when: (s) => s.st === "gyomin" && s.year === 1284 && s.region === "kinai", src: "Wikipedia「叡尊」（弘安7年、殺生禁断のため宇治川の網代を破却）", fx: (s) => { adj(s, { w: -0.6 }); log(s, "宇治川の網代が、殺生をやめさせるためだといって、偉い律僧の命で壊されました。殺生をやめると、こちらが飢えます。", "bad"); } },
  // ---- 追加：町 ----
  { p: 0.03, when: (s) => s.region === "kamakura" && s.year >= 1253 && s.age >= 6, src: "Wikipedia「鎌倉大仏」（1252年鋳造開始とされる）", fx: (s) => { adj(s, { toku: 1 }); log(s, "長谷の大きな阿弥陀仏を拝みに行きました。見上げると、首が痛くなります。", "n"); } },
  { p: 0.025, when: (s) => s.region === "kamakura" && s.year >= 1232 && s.age >= 8, src: "Wikipedia「和賀江島」", fx: (s) => log(s, "和賀江島の石積みの港に、西から来た荷船が何艘も着いていました。米、材木、焼き物。鎌倉は、なんでも外から運ばれてくる町です。", "n") },
  { p: 0.03, when: (s) => s.st === "kyomin" && s.tier && s.tier.id === "shoku" && s.st === s.birthStatus && s.age >= 15, fx: (s) => { adj(s, { w: 0.5 }); log(s, s.region === "kamakura" ? "御家人の家から、太刀の拵えと鎧の修理を頼まれました。合戦の噂が出ると、仕事が増えます。" : "公家の屋敷の修理を頼まれました。支払いは、荘園の年貢が届いてから、だそうです。", "n"); } },
  { p: 0.025, when: (s) => s.region === "kyo" && s.age >= 8 && !isNoble(s), fx: (s) => log(s, pick(["鴨川の河原に、引き取り手のない亡骸が置かれていました。誰も足を止めません。", "公家の牛車が通り、道の端によけました。牛のほうが、あなたより大事にされています。"]), "n") },
  { p: 0.025, when: (s) => isCity(s) && s.st === "kyomin" && s.age >= 12, src: "Wikipedia「宋銭」", fx: (s) => { adj(s, { w: 0.2 }); log(s, "宋の銭を紐に通して、百枚ずつ束ねました。数え間違えると、自分の損になります。", "n"); } },
  { p: 0.02, when: (s) => isCity(s) && s.age >= 6, fx: (s) => { adj(s, { hp: -2 }); log(s, "夏、町じゅうに蚊と蠅がわきました。夜は、蚊遣りの煙でむせました。", "n"); } },
  // ---- 追加：武家 ----
  { p: 0.03, when: (s) => isBuke(s) && s.sex === "f" && s.married && s.spouseAlive && s.age >= 18, fx: (s) => { adj(s, { en: 1, w: 0.2 * sc(s) }); log(s, "夫が番役で家を空けているあいだ、館と郷の差配をしました。夫が帰ると、帳面の字が自分より上手になっていると言われました。", "n"); } },
  { p: 0.02, when: (s) => (s.st === "gokenin" || isNoble(s)) && s.year >= 1203 && s.year <= 1218 && s.age >= 14, src: "Wikipedia「源実朝」（歌人として知られ、92首が勅撰和歌集に入集。家集『金槐和歌集』）", fx: (s) => log(s, "将軍の実朝は、和歌に熱心だそうです。京の歌人と文を交わし、歌の添削まで頼んでいるとか。御家人たちは、弓の稽古のほうを頼んでほしいと思っています。", "n") },
  { p: 0.02, when: (s) => (s.st === "gokenin" || isNoble(s)) && s.year >= 1230 && s.year <= 1240 && s.age >= 14, src: "Wikipedia「小倉百人一首」（御家人で歌人の宇都宮蓮生の求めに応じ、藤原定家が嵯峨の山荘の色紙を作成した）", fx: (s) => log(s, "東国の御家人の宇都宮蓮生が、京の藤原定家に頼んで、嵯峨の山荘の襖に貼る和歌の色紙を書いてもらったそうです。天智天皇から近ごろの歌人まで、一人一首ずつ。", "n") },
  { p: 0.03, when: (s) => s.st === "gokenin" && s.sex === "m" && s.age >= 25 && (s.flags.shoryo || 0) >= 2, fx: (s) => { adj(s, { w: -0.4 * sc(s) }); log(s, "遠い国の所領に送った代官から、今年も年貢が半分しか届きませんでした。代官の家だけ、年々立派になっているそうです。", "bad"); } },
  { p: 0.03, when: (s) => isBuke(s) && s.sex === "m" && s.age >= 15 && s.age < 60, fx: (s) => { adj(s, { hp: -1 }); log(s, pick(["鎧の札（さね）の綴じ糸を、一枚ずつ締め直しました。", "郎従たちと、太刀の手入れをしました。錆を落とすのにも、いちいち段取りがあります。", "馬が足を痛めました。番役の前でなくてよかった、と思いました。"]), "n"); } },
  { p: 0.025, when: (s) => s.st === "gozoku" && s.tier && s.tier.id === "gesu" && s.st === s.birthStatus && s.age >= 18, fx: (s) => { adj(s, { en: -1 }); log(s, "京の荘園領主から、預所が年貢の催促に来ました。地頭の館にも寄ったそうですが、門前払いだったとか。結局、こちらに文句を言われました。", "n"); } },
  { p: 0.03, when: (s) => (s.st === "gozoku" || s.st === "gokenin") && s.year >= 1270 && s.year <= 1332 && (s.region === "kinai" || s.region === "saigoku"), src: "Wikipedia「悪党」", fx: (s) => log(s, "隣の荘園で、悪党が倉を襲ったそうです。悪党と呼ばれているのは、どこかで見た顔の荘官たちです。", "n") },
  { p: 0.02, when: (s) => isBuke(s) && s.region === "kyushu" && s.year >= 1268 && s.year <= 1274 && s.age >= 12, src: "Wikipedia「文永の役」", fx: (s) => log(s, "海の向こうの蒙古という国から、国書が来たそうです。幕府は、九州の御家人に備えを命じました。何に備えればいいのかは、誰も知りません。", "n") },
  // ---- 追加：公家 ----
  { p: 0.03, when: (s) => isNoble(s) && s.sex === "f" && s.age >= 14, fx: (s) => { adj(s, { sai: 1 }); log(s, pick(["物語の写本を借りて、夜通し書き写しました。", "女房たちと、絵巻を広げて眺めました。", "歌合の判詞を読んで、誰の歌が負けたのかを噂しました。"]), "n"); } },
  { p: 0.025, when: (s) => isNoble(s) && s.age >= 15 && s.year >= 1198 && s.year <= 1221, src: "Wikipedia「法然」「明月記」（後鳥羽上皇の熊野詣。建仁元年には藤原定家が供をした）", fx: (s) => { adj(s, { hp: -2, en: 1 }); log(s, "院の熊野詣での供の列に加わりました。山道が続き、供の者の足は豆だらけです。", "n"); } },
  { p: 0.025, when: (s) => isNoble(s) && s.age >= 20 && s.year >= 1272 && s.year <= 1333, src: "Wikipedia「両統迭立」", fx: (s) => log(s, "持明院統と大覚寺統の、どちらの御所に顔を出すかで、一族が揉めています。両方に顔を出す者は、両方から嫌われます。", "n") },
  { p: 0.02, when: (s) => (isNoble(s) || s.st === "kanjin") && s.age >= 15, fx: (s) => { adj(s, { en: -1 }); log(s, "家に伝わる日記を、一族の者に貸せと言われました。先例が書いてある日記は、家の宝です。貸したら、返ってこないかもしれません。", "n"); } },
  // ---- 追加：僧 ----
  { p: 0.03, when: (s) => s.st === "so" && s.plan && s.plan.eff && s.plan.id === "s_zen", fx: (s) => { adj(s, { hp: -1, toku: 1 }); log(s, "朝から晩まで坐りました。足のしびれが、悟りより先に来ました。", "n"); } },
  { p: 0.03, when: (s) => s.st === "so" && s.age >= 15, fx: (s) => { adj(s, { sai: 1 }); log(s, pick(["夜、灯明の下で経を写しました。油が尽きるのが先か、経が終わるのが先か。", "寺の稚児に、手習いを教えました。", "檀家の法事で、亡き人の名を三度間違えかけました。"]), "n"); } },
  { p: 0.025, when: (s) => s.st === "so" && s.year >= 1253 && s.age >= 15 && !s.flags.jishu, src: "Wikipedia「日蓮」", fx: (s) => log(s, "法華経だけが正しいと言う僧の弟子が、寺の門前で説法していきました。寺の者は、誰も門を開けませんでした。", "n") },
  // ---- 追加：下人・非人・遊女 ----
  { p: 0.03, when: (s) => s.st === "genin" && s.age >= 10, fx: (s) => { adj(s, { hp: -2 }); log(s, pick(["逃げた下人が連れ戻されてきて、皆の前で打たれました。見ているのも、仕事のうちでした。", "主人の家の祭りの日、下人には餅が一つずつ配られました。", "主人の子の守りをしました。主人の子は、あなたの名を覚えていません。"]), "n"); } },
  { p: 0.03, when: (s) => s.st === "hinin" && s.age >= 8, fx: (s) => { adj(s, { w: 0.2 }); log(s, pick(["寺の法会の日、門前に並んで、施しの米を受けました。", "町の人に頼まれて、死んだ馬を片づけました。", "宿の仲間の子が生まれました。皆で粥を分けました。"]), "n"); } },
  { p: 0.03, when: (s) => s.st === "hinin" && s.year >= 1287 && s.region === "kamakura", src: "Wikipedia「忍性」（弘安10年、桑ヶ谷の病屋。以後20年間に46800人を治療したという）", fx: (s) => { adj(s, { hp: 4 }); log(s, "桑ヶ谷の病屋に運ばれ、律僧たちに手当てを受けました。二十年で四万六千人を治したと、僧たちは言います。あなたは、そのうちの一人になりました。", "good"); } },
  { p: 0.03, when: (s) => s.st === "kugutsu" && s.age >= 12, fx: (s) => { adj(s, { sai: 1 }); log(s, pick(["新しい今様を、宿の長から教わりました。", "旅の途中、峠の茶屋で、ほかの一座と歌比べになりました。", "宿の客の公家が、あなたの歌を書き留めていきました。名は書かれませんでした。"]), "n"); } },
  { p: 0.03, when: (s) => s.st === "kugutsu" && s.region === "togoku" && s.age >= 14 && s.year <= 1333, fx: (s) => log(s, "鎌倉へ訴えに下る人、京の大番役に上る人。東海道の宿には、毎晩だれかの用事が泊まっていきます。", "n") },
  // ---- 追加：全般 ----
  { p: 0.02, when: (s) => s.age >= 6 && s.year >= 1240 && s.year <= 1241, src: "Wikipedia「元号一覧 (日本)」（仁治改元は彗星・地震・旱魃などによる）", fx: (s) => log(s, "夜空に、ほうき星が出ました。年号が改まるそうです。星のほうは、改まりませんでした。", "n") },
  { p: 0.025, when: (s) => s.age >= 8, fx: (s) => log(s, pick(["猫が、鼠を捕まえてきました。誇らしげでした。", "冬の朝、水がめに氷が張っていました。", "夏の夕立で、干していたものが全部濡れました。"]), "n") },
  { p: 0.025, when: (s) => s.age >= 15 && s.age < 60, fx: (s) => { adj(s, { hp: -3 }); log(s, pick(["歯が痛み、三日眠れませんでした。", "腰を痛めて、しばらく這って暮らしました。", "足に釘を踏み抜きました。膿まないよう、祈りました。"]), "bad"); } },
  { p: 0.02, when: (s) => s.age >= 10 && !isNoble(s) && s.year >= 1210, fx: (s) => { adj(s, { toku: 1 }); log(s, "村の念仏講に加わりました。月に一度、集まって念仏を唱え、そのあと少し酒を飲みます。後半のほうが、人が多いです。", "n"); } },
  { p: 0.02, when: (s) => s.age >= 30, fx: (s) => { adj(s, { hp: -1 }); log(s, "白髪が増えてきました。抜くと、二本生えてくると誰かが言っていました。", "n"); } },
  { p: 0.02, when: (s) => s.age >= 12 && s.year >= 1274 && s.year <= 1300 && s.region !== "kyushu", src: "Wikipedia「文永の役」「弘安の役」", fx: (s) => log(s, "九州に蒙古が攻めてきたという噂が、ずいぶん遅れて届きました。話が届くたびに、敵の船の数が増えています。", "n") }
];
// 故郷への帰り道（下りの日数が長いほど危うい）
/* ---------------- 郎従・成り上がり ---------------- */
// 故郷への帰り道（下りの日数が長いほど危うい）
function homeRisk(s) { const k = kuniOf(s); if (k && !k.near) addRisk(s, 0.003 + k.dn * 0.0012, "故郷へ帰る道中で", "故郷の山が見えたのは、倒れる前の日でした。"); }
function homeText(s) { const k = kuniOf(s); return k && !k.near ? (k.dazai ? "大宰府まで" : k.n + "まで") + "、下り" + kanjiNum(k.dn) + "日の道のりです。" : ""; }
function becomeRodo(s) { s.st = "bushi"; s.flags.rodo = 1; s.flags.rodoEver = 1; adj(s, { hp: 2 }); }
function chRise(s) {
  return branch(s, "人生の分岐点 ― 名主へ", "貸した米の利息と、請け負った田の実りで、蔵がいっぱいになりました。村では、あなたの家を名主の家と同じように扱う者も出てきました。", [
    { label: "名田を買い集め、名主として年貢と公事を請け負う", desc: "名主になる 縁↑", k: "rise", apply: (st) => { st.flags.myoshu = 1; st.flags.risen = 1; adj(st, { en: 6 }); return ["名田を買い集め、領主から名主として認められました。年貢と公事と夫役を、まとめて請け負う家になりました。"]; }, src: "Wikipedia「名主」" },
    ...(s.sex === "m" ? [{ label: "地頭の郎従になって、武士の端に連なる", desc: "武士の郎従になる", apply: (st) => { becomeRodo(st); st.flags.risen = 1; return ["地頭の館に通い、郎従として弓と馬を持つ身になりました。東国の名主には、こうして武士になり、御家人にまでなる者もいたそうです。"]; }, src: "Wikipedia「名主」（東国の名主の中には御家人となり地頭に補任される者も）" }] : []),
    { label: "今のままでいい", desc: "目立つと地頭ににらまれる", apply: () => ["今のままでいることにしました。出る杭は、地頭に打たれます。"] }
  ]);
}
/* ---------------- 庶民の小さな出来事（選択式） ---------------- */
// 下級官人の家業（官司請負制：紀伝道の菅原・大江、明経道の中原・清原、明法道の坂上、算道の小槻、医道の和気・丹波、暦道の賀茂、陰陽道の安倍）
/* ---------------- 立身：立場の段と、次の段までの道のり ---------------- */
// 武家の男は武功で段を上がる（郎従 → 非御家人の武士 → 御家人 → 新恩の地頭 → 守護代）。武功は段ごとに数え直す。
// 百姓は財で上がる（作人 → 百姓 → 名主）。次の段まであとどれだけかを、いつも見せる
const RISE_BUKE = { steps: ["郎従", "非御家人の武士", "御家人", "新恩の地頭", "守護代"], need: [12, 24, 26, 40] };
function isWarrior(s) { return s.sex === "m" && (s.st === "bushi" || s.st === "gozoku" || s.st === "gokenin"); }
function isGesu(s) { return s.st === "gozoku" && s.tier && s.tier.id === "gesu" && s.st === s.birthStatus; }
function bukeStep(s) { if (s.st === "bushi") return 0; if (s.st === "gozoku") return 1; return s.flags.shugodai ? 4 : s.flags.onsho ? 3 : 2; }
function koCur(s, i) { const ko = s.ko || 0; return Math.max(0, Math.floor(ko - (s.flags.koI === i ? (s.flags.koBase || 0) : ko))); }
const RISE_HOW = [
  "主人の合戦や小競り合いで手柄を立てれば、主人が取り立ててくれる",
  "小競り合いや追捕で手柄を立てれば、守護が御家人の列に推してくれる",
  "手柄を重ねれば、幕府が勲功を認め、新恩の地頭職が与えられる",
  "さらに手柄を重ねれば、守護から守護代の口がかかる"
];
function riseInfo(s) {
  if (!s || !s.alive || s.age < 15) return null;
  if (isWarrior(s)) {
    const i = bukeStep(s), late = s.year >= 1334, ko = Math.floor(s.ko || 0);
    let name = RISE_BUKE.steps[i], next = i < 4 ? RISE_BUKE.steps[i + 1] : null, how = RISE_HOW[i];
    if (i === 1) {
      name = s.flags.onshoLand ? "恩賞の地頭職を得た武士" : isGesu(s) ? "荘官" : (late ? "一人前の武士" : "非御家人の武士");
      if (late) { next = s.flags.onshoLate ? null : "恩賞の地頭職"; how = "合戦で手柄を立て、軍忠状に大将の証判をもらえば、恩賞が出る"; }
      else if (s.flags.gokeninNo) next = null;
    }
    if (i === 0 && late) next = "一人前の武士";
    if (i === 2 && late) how = "手柄を重ねれば、大将が恩賞として所領を与える";
    if (i === 3 && s.flags.shugodaiNo) next = null;
    if (!next) return { name, next: null, metric: "武功", cur: ko };
    const fee = late ? 0 : risshinFee(s, i);
    if (fee) how += "（礼銭と支度に財 " + fmtW(fee) + " ほど。足りなければ借りることになる）";
    if (i === 2 && !late) how += "。ただし配る所領が足りず、沙汰が出ないことも多い";
    return { name, next, metric: "武功", cur: koCur(s, i), need: RISE_BUKE.need[i], how };
  }
  if (s.st === "nomin") {
    const born = s.st === s.birthStatus && s.tier ? s.tier.id : null;
    if (s.flags.myoshu || born === "myoshu") return { name: "名主", next: null };
    const cur = Math.max(0, s.wealth);
    if (!(s.flags.land > 0)) {
      const how = "財が貯まったら「財を使う」から田を買い足す（数え19から）" + (s.sex === "f" ? "。過ごし方「販女として売り歩く」でも稼げる" : "");
      return born === "sakunin" ? { name: "作人", next: "田を持つ百姓", metric: "財", cur, need: 5, how } : { name: "百姓", next: "田を広げた百姓", metric: "財", cur, need: 5, how };
    }
    const nm = born === "sakunin" ? "田を持つ百姓" : "田を広げた百姓";
    if (s.flags.riseAsked) return { name: nm, next: null };
    return { name: nm, next: "名主", metric: "財", cur, need: 18, how: "財が18貯まれば、名田を買い集めて名主になる話が来る（数え21から）" };
  }
  return riseInfoOther(s);
}
// 一生の画面の「立場」の行に出す、次の段までの積もり（例：「武功 6/12」）。数でない条件は、要るものを短く
function riseShort(ri) {
  if (!ri || !ri.next) return "";
  if (ri.need) return ri.metric + " " + (ri.metric === "財" ? fmtW(Math.max(0, ri.cur)) : Math.floor(ri.cur)) + "/" + (ri.metric === "財" ? fmtW(ri.need) : ri.need);
  return ri.req ? "要：" + ri.req : "";
}
// 武功を得る。次の段に届いたら、翌年に取り立て（恩賞）の話が来る
function gainKo(s, n) {
  if (!isWarrior(s) || !(n > 0) || !s.alive) return "";
  const i = bukeStep(s);
  if (s.flags.koI !== i) { s.flags.koI = i; s.flags.koBase = s.ko || 0; }
  n = Math.round(n * (s.flags.shugodai ? 1.25 : 1));
  s.ko = (s.ko || 0) + n;
  const r = riseInfo(s);
  if (r && r.need && r.cur >= r.need) {
    if (s.flags.risePending) return "（武功 +" + n + "）";
    s.flags.risePending = 1;
    const who = i === 0 ? "主人" : s.year >= 1334 ? "大将" : i === 2 ? (s.year >= 1235 ? "恩賞奉行" : "幕府") : "守護";
    return "（武功 +" + n + "。働きが、" + who + "の耳に入ったようです）";
  }
  return r && r.need ? "（武功 +" + n + "。「" + r.next + "」まで、あと " + Math.max(0, r.need - r.cur) + "）" : "（武功 +" + n + "）";
}
function rodoToBushi(st) { st.st = "gozoku"; st.flags.rodo = 0; st.flags.rodoUp = 1; st.flags.shoryo = 0; st.wealth += 6; }
function toGokenin(st, n) { st.st = "gokenin"; st.flags.newGokenin = 1; st.flags.shoryo = Math.max(n, st.flags.shoryo || 0); }
const SRC_GOKENIN = "Wikipedia「御家人」（治承・寿永の内乱ののち、大番役の催促を通じて各地の武士が国御家人に編成された。守護は大番役を務めた御家人の名簿を幕府へ出した。安堵と新恩給与は、地頭職への補任の形で行われた）";
// 取り立て・恩賞：褒美を選ぶ
// 取り立ての費え：御家人になるには安堵の礼と番役の支度、守護代の口には守護への付け届けが要る
function risshinFee(s, i) { return Math.round(sc(s) * (i === 1 ? 2 : i === 3 ? 3 : 0) * 10) / 10; }
function feeOpt(o, fee) { if (!fee) return o; return Object.assign({}, o, { desc: o.desc + "（財 " + fmtW(fee) + "）", apply: (st) => { const have = Math.max(0, st.wealth); st.wealth -= fee; const l = o.apply(st); l.push(have >= fee ? "礼銭と支度に、財 " + fmtW(fee) + " を使いました。" : "礼銭と支度の銭が足りず、" + (st.st === "gokenin" ? "所領を質に入れて借上から" : "一族から") + "借りました。"); if (st.st === "gokenin" && st.wealth < 0 && !(st.flags.shichi > 0)) { st.flags.shichi = -st.wealth + sc(st); st.wealth = sc(st); } return l; } }); }
function chRisshin(s) {
  s.flags.risePending = 0;
  const i = bukeStep(s), late = s.year >= 1334;
  // 新恩の沙汰は、配る土地がなければ出ない（元寇のあとはとくに）。武功は半ば残る
  if (i === 2 && R() < (s.year >= 1275 && s.year <= 1300 ? 0.6 : 0.35)) {
    s.flags.koBase = (s.flags.koBase || 0) + Math.floor(koCur(s, i) * 0.5);
    plog(s, (s.year >= 1275 && s.year <= 1300 ? "勲功は帳面に書き留められましたが、恩賞の沙汰はありませんでした。異国との戦は守りの戦で、敵から奪った土地がなく、配る所領が足りないのだそうです。" : "勲功は帳面に書き留められましたが、恩賞の沙汰はありませんでした。恩賞を待つ者の列は、あなたの前にも長く続いています。") + "（武功の半分は、次の機会まで持ち越し）", "bad", s.year >= 1275 && s.year <= 1300 ? "Wikipedia「元寇」（弘安の役のあとも十分な恩賞給与がなされなかった）／「霜月騒動」（防衛戦で、論功行賞に与える土地が足りなかった）" : "Wikipedia「恩沢奉行」");
    return null;
  }
  if (i === 0) return branch(s, "取り立て ― 郎従から一人前の武士へ", "主人が、これまでの働きに報いると言います。郎従から、わずかな田と屋敷を持つ一人前の武士として取り立てられます。褒美を選べます。", [
    { label: "田と屋敷を、少し広めに賜る", desc: "以後、毎年の実りが増える", k: "rise", apply: (st) => { rodoToBushi(st); st.flags.land = (st.flags.land || 0) + 1; adj(st, { en: 4 }); return ["郎従から、一人前の武士になりました。主人から、田と屋敷を賜りました。小さな田ですが、あなたの田です。"]; } },
    { label: "主人の厩の馬と、古い大鎧を賜る", desc: "以後、戦や小競り合いで討たれにくい", k: "rise", apply: (st) => { rodoToBushi(st); st.flags.goodHorse = 1; st.flags.yoroi = 1; adj(st, { en: 3 }); return ["郎従から、一人前の武士になりました。主人の厩の馬と、使い込まれた大鎧を賜りました。わずかな田と屋敷も、ついてきました。"]; } },
    { label: "主人の一族の末席に加えてもらう", desc: "縁↑↑ 一族の合戦や祭りに呼ばれる", k: "rise", apply: (st) => { rodoToBushi(st); adj(st, { en: 10 }); return ["郎従から、一人前の武士になりました。主人の一族の末席に加えられ、惣領の館の祭りにも呼ばれるようになりました。"]; } }
  ], "Wikipedia「名主」（関東の名主には武士の郎党的な者も多く、幕府に帰参して御家人となり地頭に補任される者も現れた）");
  if (i === 1 && late) return branch(s, "恩賞 ― 軍忠状", "合戦での働きを軍忠状に書き上げ、大将の証判（花押）をもらいました。恩賞の沙汰が下ります。褒美を選べます。", [
    { label: "敵方から取り上げた郷の地頭職を賜る", desc: "以後、毎年の実りが増える", k: "rise", apply: (st) => { st.flags.onshoLate = 1; st.flags.onshoLand = 1; st.flags.land = (st.flags.land || 0) + 1; adj(st, { en: 3 }); return ["恩賞として、敵方から取り上げられた郷の地頭職を賜りました。もとの持ち主が、いつか取り返しに来るかもしれません。"]; } },
    { label: "大将の厩の馬と、鎧を賜る", desc: "以後、戦や小競り合いで討たれにくい 縁↑", k: "rise", apply: (st) => { st.flags.onshoLate = 1; st.flags.goodHorse = 1; st.flags.yoroi = 1; adj(st, { en: 5 }); return ["恩賞として、大将の厩の馬と鎧を賜りました。土地の恩賞は、待っている者が多すぎるそうです。"]; } }
  ], "Wikipedia「軍忠状」（参陣や軍功を書き上げ、軍勢の統括者の証判を受けて、後日の恩賞の証拠とした）");
  if (i === 1) return branch(s, "取り立て ― 御家人の列へ", "守護が、あなたの働きを幕府に申し上げると言います。御家人になれば、所領は地頭職として幕府に守られます（本領安堵）。そのかわり、大番役や関東御公事の費えを負います。", [
    feeOpt({ label: "本領を、地頭職として安堵してもらう", desc: "御家人になる 地頭職二か所 以後、実りが増える", k: "rise", apply: (st) => { toGokenin(st, 2); adj(st, { en: 4 }); return ["御家人の列に加えられました。あなたの郷と、隣の小さな郷の地頭職が安堵されました。今日からは、鎌倉殿の御家人です。"]; } }, risshinFee(s, 1)),
    feeOpt({ label: "京都大番役を務め、守護の名簿に名を載せてもらう", desc: "御家人になる 地頭職一か所 縁↑↑ 大番役の旅の費えも自分持ち", k: "rise", apply: (st) => { toGokenin(st, 1); st.flags.banEver = 1; adj(st, { en: 10 }); return ["守護の催促に応じて京都大番役を務め、守護が幕府に出す御家人の名簿に、名を載せてもらいました。今日からは、鎌倉殿の御家人です。"]; } }, Math.round(sc(s) * 1.5 * 10) / 10),
    { label: "断って、非御家人のままでいる", desc: "番役や公事を負わずに済む。この先の取り立てはない", apply: (st) => { st.flags.gokeninNo = 1; adj(st, { en: -2 }); return ["断りました。御家人になれば、番役の旅の費えも、幕府の公事も、自分持ちです。守護は、少し不思議そうな顔をしました。"]; } }
  ], SRC_GOKENIN);
  if (i === 2) return branch(s, "恩賞 ― 新恩給与", late ? "大将が、あなたの軍忠状に証判を加えました。恩賞として、敵方の所領が与えられます。褒美を選べます。" : (s.year >= 1235 ? "恩賞奉行" : "幕府") + "が、あなたの勲功を調べ上げました。新恩として、地頭職を与えるとの沙汰です。褒美を選べます。", [
    { label: "近くの郷の地頭職を賜る", desc: "以後、毎年の実りが増える", k: "rise", apply: (st) => { st.flags.onsho = 1; st.flags.shinon = 1; st.flags.shoryo = (st.flags.shoryo || 0) + 1; adj(st, { en: 3 }); return ["新恩として、近くの郷の地頭職を賜りました（新恩給与）。地頭職が、一つ増えました。"]; } },
    { label: "遠い国の、広い郷の地頭職を賜る", desc: "実りが大きく増える。現地の荘官と揉めやすい（新しい過ごし方）", k: "rise", apply: (st) => { st.flags.onsho = 1; st.flags.shinon = 1; st.flags.farShoryo = 1; st.flags.shoryo = (st.flags.shoryo || 0) + 2; adj(st, { en: 2 }); return ["新恩として、遠い国の広い郷の地頭職を賜りました（新恩給与）。承久の乱のあとには、多くの御家人がこうして西国の所領へ移っていきました。土地の荘官たちは、新しい地頭を歓迎していないようです。"]; }, src: "Wikipedia「地頭」（承久の乱後、新しい地頭として多くの御家人が西日本の没収領へ移住した＝新補地頭）" },
    { label: "賜った地頭職を、弟たちに分け与える", desc: "縁↑↑ 一族のまとまりが強まる。実りは増えない", k: "rise", apply: (st) => { st.flags.onsho = 1; st.flags.shinon = 1; adj(st, { en: 10 }); return ["新恩の地頭職を賜りましたが、所領の少ない弟たちに分け与えました。次の合戦では、弟たちが真っ先に駆けつけてくれるはずです。"]; } }
  ], late ? "Wikipedia「軍忠状」（本領の安堵や、新領地を恩賞として与える新恩給与）" : "Wikipedia「恩沢奉行」（御恩奉行・恩賞奉行とも。御家人の勲功を調べ、恩賞の支給の是非を判断した）／「御家人」（新恩給与は地頭職への補任の形で行われた）");
  return branch(s, "取り立て ― 守護代の口", "国の守護は、" + (late ? "京" : "鎌倉") + "に詰めていて、任国にはめったに来ません。その守護から、家人となって守護代を務め、国の検断を任せたいと言ってきました。守護の家臣になる、ということです。", [
    feeOpt({ label: "守護に付け届けをして、引き受ける", desc: "縁↑↑ 以後、守護代の得分 追捕の戦が増える（新しい過ごし方）", k: "rise", apply: (st) => { st.flags.shugodai = 1; adj(st, { en: 8 }); return ["守護の家人となり、守護代を引き受けました。守護に代わって、国の謀反人や殺害人を召し捕るのが、これからの務めです。守護の家の者たちへの付け届けも、これからの務めです。"]; } }, risshinFee(s, 3)),
    { label: "断る", desc: "御家人としての立場を守る", apply: (st) => { st.flags.shugodaiNo = 1; adj(st, { en: -1 }); return ["断りました。守護の家人になれば、守護の家の戦は、あなたの戦になります。"]; } }
  ], "Wikipedia「守護代」（守護は鎌倉や京都に詰めることが多く、家臣の中から代理を立てた）／「守護」（守護が国内の地頭などを被官＝家臣にしようとする動きがあった）");
}
// 小競り合い：先駆けすれば武功は大きいが、討たれやすい
function warYear(s) {
  const y = s.year;
  return yearTags(s).has("war") || (y >= 1331 && y <= 1338);
}
function fightP(s) {
  if (!isWarrior(s) || s.age < 16 || s.age > 60 || s.flags.exile > 0) return 0;
  let p = s.st === "bushi" ? 0.17 : s.st === "gokenin" ? 0.22 : 0.19;
  if (s.year >= 1290 && s.year <= 1333 && ["kinai", "saigoku", "kyushu", "michinoku"].includes(s.region)) p += 0.05;
  if (s.year >= 1339) p = Math.max(p, 0.3);
  if (isCity(s)) p *= 0.6;
  if (warYear(s)) p = Math.max(p, yearTags(s).has("war") ? 0.5 : 0.4);
  if (s.flags.shugodai) p += 0.06;
  const e = (s.plan && s.plan.eff) || {};
  if (e.fight) p += e.fight;
  return Math.min(0.7, p);
}
function fightOutcome(s, lvl, kind) {
  const f = s.flags, e = (s.plan && s.plan.eff) || {}, catchK = kind === "catch", night = kind === "night";
  f.fights = (f.fights || 0) + 1;
  if (lvl === 3) f.sakigake = (f.sakigake || 0) + 1;
  const riskP = [0, 0.006, 0.022, 0.055][lvl] * hpMult(s) * (f.goodHorse ? 0.85 : 1) * (f.yoroi ? 0.85 : 1) * (e.war < 0 ? 0.85 : 1);
  if (R() < riskP) { addRisk(s, 1, "小競り合いで討たれて", pick(["名乗りを上げた次の瞬間でした。", "敵の矢は、思ったより遠くから飛んできました。", "首を取ったつもりが、取られる側でした。"])); return [lvl === 3 ? "先駆けして敵に斬り込みました。深手を負いました。" : "戦いの中で、深手を負いました。"]; }
  if (lvl === 1) {
    if (night) return ["奥に下がって、身を守りました。館は、郎従たちが守り抜きました。手柄は、郎従たちのものです。"];
    if (R() < 0.5) { adj(s, { en: -2 }); return ["後ろに控えていました。あとで、後ろで見ていただけだと陰口を言われました。"]; }
    return ["後ろに控えていました。無事に帰れました。手柄は、ありません。"];
  }
  if (night) {
    const r = R(), kubi = r < (lvl === 3 ? 0.45 : 0.22), hurt = !kubi && r < (lvl === 3 ? 0.75 : 0.42);
    let ko = lvl === 3 ? 4 : 2;
    if (kubi) { f.kubi = (f.kubi || 0) + 1; ko += lvl === 3 ? 3 : 2; }
    else if (hurt) adj(s, { hp: lvl === 3 ? -9 : -5 });
    const t = lvl === 3 ? (kubi ? "門を開いて打って出て、夜討ちの者の首を一つ取りました。" : hurt ? "門を開いて打って出て、夜討ちの者たちを追い散らしましたが、矢傷を負いました。" : "門を開いて打って出て、夜討ちの者たちを追い散らしました。")
      : (kubi ? "堀の内から矢を射かけ、夜討ちの者を一人討ち取りました。" : hurt ? "堀の内から矢を射て夜討ちを退けましたが、浅い傷を負いました。" : "堀の内から矢を射て、夜討ちを退けました。");
    return [t + gainKo(s, ko)];
  }
  const r = R(), kubi = r < (lvl === 3 ? 0.45 : 0.22), hurt = !kubi && r < (lvl === 3 ? 0.75 : 0.42);
  let ko = lvl === 3 ? 4 : 2, t;
  const gun = kind === "war" && s.year >= 1331 ? "軍忠状に書き入れる手柄です。" : "";
  if (kubi) {
    f.kubi = (f.kubi || 0) + 1; ko += lvl === 3 ? 3 : 2; s.wealth += 0.5 * sc(s);
    t = catchK ? (lvl === 3 ? "真っ先に踏み込み、一味の頭（かしら）を捕らえました。" : "味方とともに踏み込み、一味の者を一人捕らえました。") : (lvl === 3 ? "真っ先に駆け入り、敵の首を一つ取りました。" : "味方とともに戦い、敵の首を一つ取りました。") + gun;
  } else if (hurt) { adj(s, { hp: lvl === 3 ? -9 : -5 }); t = lvl === 3 ? "先駆けして敵を押し崩しましたが、矢傷を負いました。" : "味方とともに戦い、浅い傷を負いました。"; }
  else t = lvl === 3 ? "先駆けして敵を押し崩しました。" : "味方とともに戦い、敵を退けました。";
  return [t + gainKo(s, ko)];
}
function warLead(s) {
  const y = s.year;
  if (y === 1221) return "上皇方（京方）と鎌倉方の兵が、京の近くでぶつかっています。敵方の小勢と出くわしました。";
  if (y === 1189) return "奥州の藤原方の兵と、山あいの道で出くわしました。";
  if (y >= 1331 && y <= 1333) return "倒幕に立った兵と、幕府方の兵が、各地でぶつかっています。敵方の小勢と出くわしました。";
  if (y >= 1350 && y <= 1352) return "尊氏方と直義方に分かれた武士たちが、各地で争っています。敵方の小勢と出くわしました。";
  if (y >= 1336) return "京の朝廷（北朝）方と、吉野の朝廷（南朝）方の小競り合いです。敵方の小勢と出くわしました。";
  if (y >= 1334) return "新しい世の中が落ち着かず、敵味方に分かれた武士たちが各地で争っています。敵方の小勢と出くわしました。";
  return "騒動のさなか、敵方の郎従たちと出くわしました。";
}
function warSrc(s) {
  const y = s.year;
  if (y === 1221) return "Wikipedia「承久の乱」（6月、幕府軍が宇治・瀬田を破って京に入った）";
  if (y === 1189) return "Wikipedia「奥州合戦」";
  if (y >= 1331) return "Wikipedia「悪党」（南北朝の動乱が長期化すると、武功による恩賞を目当てに全国を転戦する武士が現れた）／「軍忠状」";
  return "Wikipedia「御家人」（奉公としての軍役）";
}
function chKassen(s) {
  const y = s.year, reg = s.region, rodo = s.st === "bushi", gk = s.st === "gokenin", my = rodo ? "主人の" : "";
  const war = warYear(s), late = y >= 1334;
  const go = rodo ? "主人が、郎従を集めて押し返すと言っています。" : "郎従を集めて、押し返すことにしました。";
  const kinds = [];
  if (gk || rodo) kinds.push({ w: 1.2, t: "下地の打ち合い", lead: "荘園領主の側の荘官が、" + my + "地頭の取り分を認めないと言い張り、下人や百姓を集めて、" + my + "館のそばの田の稲を刈り取ろうとしています。" + go, src: "Wikipedia「下地中分」（地頭と荘園領主の紛争は訴訟だけでは解決できず、訴訟の結果も実効性を持たないことが多かった）" });
  else if (isGesu(s)) kinds.push({ w: 1.2, t: "下地の打ち合い", lead: "地頭の代官が、領家の取り分の田にまで郎従を入れ、稲を刈らせています。荘官として、下人と百姓を率いて押し返すことにしました。", src: "Wikipedia「下地中分」（地頭は年貢を押領することも多く、領主との紛争が多く発生した）" });
  else kinds.push({ w: 1.2, t: "佃の打ち合い", lead: "近くの地頭の郎従たちが、あなたの田を地頭の佃（直営の田）だと言い張り、人を入れてきました。郎従を集めて、押し返すことにしました。", src: "Wikipedia「地頭」（地頭は居館の周りに佃などと呼ばれる直営地を持ち、広げていった）" });
  kinds.push({ w: 1, t: "境の打ち合い", lead: "隣の郷の武士が、" + my + "所領の境の杭を抜き、田に人を入れてきました。" + go, src: "Wikipedia「地頭」（所領を巡る紛争＝所務沙汰）" });
  kinds.push({ w: 1, t: "殺害人の召し捕り", kind: "catch", lead: (late ? "国の大将から" : "守護から") + "、人を殺めて逃げた者の一味を召し捕れと" + (rodo ? "、主人に催促が来ました。主人に従って向かいます。" : "催促が来ました。") + "山あいの小屋に、十人ほどで立てこもっているそうです。", src: "Wikipedia「大犯三箇条」（守護の権限。謀反人・殺害人の検断）／「検断沙汰」（東国は侍所、西国は六波羅探題の検断奉行が所管）" });
  kinds.push({ w: 0.8, t: "夜討ち", night: true, lead: "夜更け、" + my + "館に火矢が射込まれました。所領を争ってきた隣の武士の夜討ちです。", src: "Wikipedia「地頭」（地頭の居館は堀内などと称した）／「検断沙汰」（殺人・傷害や強盗など、治安を脅かす罪科）" });
  if (y >= 1290 && y <= 1333 && !s.flags.akuto) {
    const w = (reg === "kinai" || reg === "saigoku") ? 2.5 : (reg === "kyushu" || reg === "michinoku") ? 1.5 : 0.6, umi = reg === "saigoku" && R() < 0.4;
    kinds.push({ w, t: umi ? "海の悪党の追捕" : "悪党の追捕", kind: "catch", lead: (gk ? "六波羅が、あなたともう一人の御家人を使節（両使）に任じ、" : rodo ? "主人が六波羅の使節（両使）に任じられ、" : "六波羅の使節（両使）が兵を集めて、") + (umi ? "瀬戸内の浦を根城に年貢船を襲う、海の悪党（海賊）を" : "荘園に押し入って倉を押さえた悪党を") + (gk ? "召し捕れと命じてきました。" : rodo ? "召し捕りに向かいます。" : "召し捕りに向かいます。あなたも加勢を頼まれました。"), src: "Wikipedia「悪党」（1290年代前半から、幕府は御家人2人を使節＝両使に任じて悪党を召し捕らせた。瀬戸内海の海賊衆も悪党と呼ばれた人々だったと考えられている。13世紀後半以降、悪党は畿内・東北・九州などで活発だった）" });
  }
  let k;
  if (war && R() < 0.6) k = { t: "戦のさなかの小競り合い", kind: "war", lead: warLead(s), src: warSrc(s) };
  else k = wpick(kinds.map(x => Object.assign({}, x)));
  const i = riseInfo(s), goal = i && i.need ? "（武功 " + i.cur + "／「" + i.next + "」まで " + i.need + "）" : "";
  const o = k.night ? [
    { label: "門を開いて打って出る", desc: "武功↑↑ 討たれやすい", apply: (st) => fightOutcome(st, 3, "night") },
    { label: "堀の内から矢を射て守る", desc: "武功↑ 危険はほどほど", apply: (st) => fightOutcome(st, 2, "night") },
    { label: "奥に下がって身を守る", desc: "危険は少ない。武功はない", apply: (st) => fightOutcome(st, 1, "night") }
  ] : [
    { label: "先駆けする", desc: "武功↑↑ 討たれやすい", apply: (st) => fightOutcome(st, 3, k.kind) },
    { label: "味方とともに戦う", desc: "武功↑ 危険はほどほど", apply: (st) => fightOutcome(st, 2, k.kind) },
    { label: "後ろに控える", desc: "危険は少ない。武功はない", apply: (st) => fightOutcome(st, 1, k.kind) }
  ];
  return branch(s, "小競り合い ― " + k.t, k.lead + goal, o, k.src);
}
/* ---------------- 立身：そのほかの生まれの段 ---------------- */
// 武家の男と百姓のほかにも、身分ごとの「段」を見せる。
// 積み上げ（労・修行・﨟など）は s.flags.ro に数え、段が上がると 0 に戻す。
// 取り立ての話が来るときは s.flags.lp に段の種類を入れ、翌年の初めに選択として出す
function riseLog(s, t, pre, src) { s.yearLogs.push({ age: s.age, year: s.year, t, k: "rise", pre: pre || "立身", src }); }
function roAdd(s, n) { s.flags.ro = (s.flags.ro || 0) + n; }
function roCur(s) { return Math.floor(s.flags.ro || 0); }
function planIs(s, ids) { return !!(s.plan && ids.includes(s.plan.id)); }
function riseOpt(label, desc, fn, src, pre) { return { label, desc, k: "rise", pre: pre || "立身", apply: fn, src }; }

// ---- 公家・官人の男：位階（労を積んで叙位を待つ） ----
const KAN_MILE = { 9: "叙爵（従五位下）", 14: "公卿（従三位）" };
function kanNeed(s) {
  // 元服して最初の叙位は、家の格の後押しで早めに来る。そこから先は本人しだい
  if (!s.flags.kanFirst && s.rank < 14) return Math.round(kanNeed0(s) * ({ kugyo: 1.7, kanjin: 1.05 }[s.birthStatus] || 1.35));
  return kanNeed0(s);
}
function kanNeed0(s) {
  const r = s.rank, b = s.birthStatus;
  if (r >= 14) return 20 + (r - 14) * 8;
  if (b === "kanjin" && r === 8) return 50;
  if (b === "kanjin" && r >= 9) return 55;
  if (b === "kizoku" && r >= 12) return 45;
  if (r < 8) return b === "kanjin" ? 10 : 11;
  return b === "kugyo" ? 13 : 13;
}
function kanGain(s) {
  const e = (s.plan && s.plan.eff) || {};
  const base = s.birthStatus === "kanjin" ? 70 : 100;
  return clamp(0.15 + (e.promo || 0) * 10 + (s.en + s.sai - base) / 90 + (s.flags.daigaku ? 0.2 : 0) + (s.flags.tenjo ? 0.25 : 0) + (s.flags.sangi ? 0.25 : 0), 0.05, 2.5);
}
// 叙位の礼と付け届け（献物）。生まれの家の規模に応じる
function kanFee(s) { const k = STATUS[s.birthStatus] ? STATUS[s.birthStatus].sc || 1 : 1; return Math.round(k * (s.rank >= 13 ? 4 : s.rank >= 8 ? 2 : 0.6) * 10) / 10; }
const SRC_JOGO = "Wikipedia「成功 (任官)」（朝廷の行事や寺社の修造の費用を任官希望者に負担させ、見返りに官職に叙任した売官の制度。源頼朝は御家人に「成功の重視」を命じた）";
function kanSuffix(s) { return s.flags.sangi ? "・参議" : s.rank >= 14 ? "（公卿）" : s.flags.kanmu ? "・" + s.flags.kanmu : s.flags.kurodo ? "・五位蔵人" : s.flags.tenjo ? "・殿上人" : ""; }
const HON = ["無品親王", "四品親王", "三品親王", "二品親王", "一品親王"];
function shinnoNeed(h) { return [18, 22, 32, 45][h]; }
function kanTick(s) {
  const e = (s.plan && s.plan.eff) || {};
  if (s.st === "kouzoku") {
    const h = s.flags.hon || 0;
    if (s.flags.shogun || h >= 4) return;
    roAdd(s, clamp(0.35 + (e.promo || 0) * 8 + (s.en - 55) / 100, 0.1, 1.8));
    if (roCur(s) >= shinnoNeed(h) && R() < 0.25 + (planIs(s, ["n_work"]) ? 0.25 : 0)) {
      s.flags.ro = 0; s.flags.hon = h + 1;
      riseLog(s, HON[h + 1].replace("親王", "") + "に叙されました（品位）。親王の位は、臣下の位階とは別立てです。品位に応じて、品田と封戸を賜ります。", "昇進", "Wikipedia「品位 (位階)」（親王の位。一品から四品まであり、叙されていない親王は無品と呼ばれた。品位に応じて品田・品封が与えられた）");
    }
    return;
  }
  const cap = rankCap(s);
  if (s.rank >= cap) return;
  roAdd(s, s.flags.kanFirst ? kanGain(s) : Math.max(0.3, kanGain(s)));
  if (roCur(s) < kanNeed(s)) {
    if (R() < 0.05) {
      if (s.birthStatus === "kanjin" && s.rank === 8) log(s, "五位の壁です。叙爵の枠は、毎年わずかしかありません。前の人が上がるのを待つしかありません。", "bad");
      else log(s, "除目で、今年も望んだ官職にありつけませんでした。院の近臣の子が、あなたより先に昇りました。", "bad");
    }
    return;
  }
  // 労が足りても、叙位には運と付け届け（献物）が要る。名簿に入るのは、口をきいてくれる人を持つ者から
  const fee = kanFee(s), canPay = s.wealth >= fee;
  // 出世をめざす過ごし方（院の近臣・真面目な出仕・家の道）ほど、名簿に名が載りやすい
  const pass = (canPay ? 0.2 : 0.06) + clamp((s.en - 50) / 150, -0.2, 0.12) + (planIs(s, ["n_in"]) ? 0.3 : planIs(s, ["n_work", "k_kagyo"]) ? 0.2 : 0) + (s.flags.tenjo ? 0.05 : 0);
  if (R() >= pass) {
    if (R() < 0.3) log(s, canPay ? "叙位の名簿に、今年はあなたの名がありませんでした。労は足りているはずなのですが。院の近臣の子が、先に名を連ねました。" : "叙位を望みましたが、口をきいてくれる人への付け届けが用意できませんでした（財 " + fmtW(fee) + " ほど要る）。名簿に、あなたの名はありませんでした。", "bad", canPay ? undefined : SRC_JOGO);
    return;
  }
  if (canPay) s.wealth -= fee;
  const feeT = canPay ? "（叙位の礼と付け届けに 財 −" + fmtW(fee) + "）" : "";
  s.flags.ro = 0; s.rank++; s.flags.kanFirst = 1;
  const r = s.rank;
  if (r === 9) { riseLog(s, (s.birthStatus === "kanjin" ? "長年の労が認められ、" : "") + "叙爵。従五位下に叙されました。ここからが「貴族」です。" + feeT, "昇進", "Wikipedia「叙爵」（六位から従五位下に上がることを、特に叙爵と呼んだ）"); s.flags.lp = "kan"; }
  else if (r === 14) { riseLog(s, RANKS[r] + "に叙され、公卿の仲間入りを果たしました。毎年の公卿の名簿『公卿補任』に、あなたの名が載ります。" + feeT, "昇進", "Wikipedia「公卿」（大臣・納言・参議と、従三位以上の者）"); s.flags.lp = "kan"; }
  else riseLog(s, "正月の叙位で、" + RANKS[r] + "に叙されました。" + feeT, "昇進", "Wikipedia「労」（勤めた年数＝年労や功績が、叙位の材料とされた）");
}
function chKanRise(s) {
  const r = s.rank, kanjin = s.birthStatus === "kanjin";
  if (r === 9) {
    const o = [];
    if (kanjin) {
      o.push(riseOpt("国守に任じられる日を待つ", "国守の口が来やすくなる 縁↑", (st) => { st.flags.juryoHouse = 1; adj(st, { en: 2 }); return ["叙爵した官人は、しばらく待てば国守に任じられるのが習いです。毎年の除目に、任国の名を待つことにしました。"]; }, "Wikipedia「外記」（五位に上った大夫外記は、叙爵ののち一定の待機期間を経て受領に任じられた）", "昇進"));
      const u = s.nm && s.nm.uji;
      if (u === "小槻" || u === "中原" || u === "清原") o.push(riseOpt(u === "小槻" ? "官務として、太政官の文書を預かる" : "局務として、外記局の官人を束ねる", "以後、実入り↑ 才↑", (st) => { st.flags.kanmu = u === "小槻" ? "官務" : "局務"; adj(st, { sai: 3, en: 3 }); return [u === "小槻" ? "五位の左大史（大夫史）として、史の上首＝官務になりました。宣旨の実務と、太政官の文書の保管は、あなたの家の役目です。" : "五位の大外記（大夫外記）として、外記局の筆頭＝局務になりました。儀式の先例を問われれば、家の日記を開いて答えます。"]; }, u === "小槻" ? "Wikipedia「官務」（五位の左大史＝大夫史が史の上首として太政官の文書と宣旨の実務を担った。鎌倉時代に小槻氏は壬生家と大宮家に分かれた）" : "Wikipedia「外記」（大夫外記の筆頭を局務と呼んだ。鎌倉時代以後、大外記は清原氏・中原氏の世襲となった）", "昇進"));
      else o.push(riseOpt("五位の官人として、儀式の行事を差配する", "縁↑↑", (st) => { adj(st, { en: 6 }); return ["五位の官人として、儀式の段取りを差配する役が回ってくるようになりました。先例を一つ間違えると、日記に書かれて百年残ります。"]; }, undefined, "昇進"));
    } else {
      o.push(riseOpt("昇殿を許され、殿上人に加わる", "縁↑ 以後、昇進が早まる", (st) => { st.flags.tenjo = 1; adj(st, { en: 5 }); return ["清涼殿の殿上の間に昇ることを許され、殿上人に加わりました。昇殿を許されない者は、地下（じげ）と呼ばれます。"]; }, "Wikipedia「殿上人」（清涼殿の殿上の間に昇ることを許された者。四位・五位はその一部だけが許された）", "昇進"));
      o.push(riseOpt("五位蔵人として、帝の側で文書を取り次ぐ", "才↑ 縁↑ 以後、昇進が早まる", (st) => { st.flags.tenjo = 1; st.flags.kurodo = 1; adj(st, { sai: 4, en: 3 }); return ["五位蔵人に任じられました。帝の勅旨や、上奏を取り次ぐ役です。弁官と衛門権佐も兼ねれば「三事兼帯」と呼ばれます。"]; }, "Wikipedia「蔵人」（五位蔵人は勅旨や上奏を伝える秘書の役。弁官と衛門権佐を兼ねて三事兼帯と呼ばれる者もいた）", "昇進"));
      o.push(riseOpt("国守の口を待つ", "国守の口が来やすくなる 財↑", (st) => { st.flags.juryoHouse = 1; st.wealth += 3 * sc(st); return ["殿上の勤めより、国守の実入りを選ぶことにしました。知行国を持つ院の近臣に、付け届けを欠かしません。"]; }, "Wikipedia「知行国」", "昇進"));
    }
    return branch(s, "叙爵 ― 五位の身で", "従五位下に叙されました。五位からは、装束も、呼ばれ方も、宮中での居場所も変わります。この先の身の振り方を選べます。", o, "Wikipedia「叙爵」（平安中期以降、五位と六位の格差が広がり、六位から五位への昇進が重んじられた）");
  }
  return branch(s, "公卿 ― 三位の身で", "三位に上りました。ここから先は、朝廷の議定に加わる参議になるか、位だけを持つ非参議にとどまるかで、暮らしが分かれます。", [
    riseOpt("参議として朝廷の議定に加わる", "縁↑↑ 以後、昇進が早まる", (st) => { st.flags.sangi = 1; adj(st, { en: 8 }); return ["参議に任じられ、朝廷の議定に連なることになりました。もっとも大事なことの多くは、院の御所と鎌倉で決まります。"]; }, "Wikipedia「公卿」（太政大臣から参議までの議政官と、従三位以上の者を公卿と呼んだ）", "昇進"),
    riseOpt("非参議のまま、家領の荘園に心を配る", "以後、実入り↑", (st) => { st.flags.hisangi = 1; adj(st, { en: 2 }); return ["議定には加わらず、三位の位だけを持つ非参議にとどまりました。そのぶん、地頭に押さえられかけた家領の荘園を、一つずつ取り戻しにかかります。"]; }, "Wikipedia「公卿」（従三位以上で参議に任じられていない者を非参議と呼んだ）", "昇進")
  ], "Wikipedia「公卿」");
}

// ---- 公家・官人の女：宮仕え（女房 → 掌侍 → 典侍） ----
const NAISHI = ["女房", "掌侍（内侍）", "典侍"];
function nyoboLv(s) { return s.flags.nyobo ? 1 + (s.flags.naishi || 0) : 0; }
function nyoboNeed0(s) { return ({ kugyo: 32, kizoku: 34, kanjin: 38 }[s.birthStatus] || 36) - (s.flags.wantNyobo ? 6 : 0); }
function nyoboNeed(s, lv) { const b = s.birthStatus; return lv === 1 ? ({ kugyo: 24, kizoku: 28 }[b] || 50) : ({ kugyo: 50 }[b] || 60); }
// 出仕の支度（女房装束）。生まれの家の規模に応じる
function nyoboFee(s) { return Math.round((STATUS[s.birthStatus] ? STATUS[s.birthStatus].sc : 2) * 1.5 * 10) / 10; }
function nyoboCap(s) { return s.birthStatus === "kanjin" ? 2 : 3; }
function nyoboHome(s) {
  if (s.married && s.spouseAlive) return s.st === "kanjin" ? "官人の妻" : "北の方";
  return { kugyo: "公卿の家の姫君", kizoku: "諸大夫の家の娘", kanjin: "官人の家の娘" }[s.st] || "公家の娘";
}
function chNyoboRise(s) {
  const lv = nyoboLv(s);
  if (lv === 1) return branch(s, "宮仕え ― 掌侍に", "長年の宮仕えが認められ、内侍司の掌侍（内侍）に任じられることになりました。帝のそばに仕え、奏上と伝宣を取り次ぐ役です。", [
    riseOpt("帝のそばで、取り次ぎの務めに励む", "縁↑↑ 以後、実入り↑", (st) => { st.flags.naishi = 1; adj(st, { en: 6 }); return ["掌侍となりました。公卿たちの奏上も、帝のお言葉も、あなたの口を通って行き来します。"]; }, undefined, "昇進"),
    riseOpt("行幸の供で、剣璽を捧げ持つ役を務める", "縁↑ 才↑ 以後、実入り↑", (st) => { st.flags.naishi = 1; adj(st, { en: 3, sai: 3 }); return ["掌侍となりました。帝が出かけられるときは、剣と璽を捧げ持ってお供をします。落とせば、歴史に残ります。"]; }, undefined, "昇進")
  ], "Wikipedia「内侍司」（ふつう「内侍」といえば掌侍を指す。帝に近侍して奏請と伝宣を担い、行幸では剣璽を捧げ持って随行した）");
  return branch(s, "宮仕え ― 典侍に", "内侍司の次官、典侍に任じられることになりました。長官の尚侍が置かれなくなった今、内侍司を実際に取り仕切るのは典侍です。", [
    riseOpt("内侍司を取り仕切る", "縁↑↑ 以後、実入り↑↑", (st) => { st.flags.naishi = 2; adj(st, { en: 6 }); return ["典侍となりました。若い女房たちの名を覚えるのが、新しい仕事のはじまりです。"]; }, undefined, "昇進"),
    riseOpt("実家の一族の望みを、帝の耳に入れる", "財↑ 縁↑ 以後、実入り↑↑", (st) => { st.flags.naishi = 2; st.wealth += 4 * sc(st); adj(st, { en: 2 }); return ["典侍となりました。兄弟の任官の望みが、前より通りやすくなったようです。実家からの付け届けも、前より増えました。"]; }, undefined, "昇進")
  ], "Wikipedia「内侍司」（典侍は大納言・中納言を中心に公卿の娘が多く選ばれた。平安後期から鎌倉時代ごろには尚侍は任命されなくなり、実務は典侍以下が担った）");
}

// ---- 皇女：内親王 → 准后 → 女院 ----
function nyoinLv(s) { return s.flags.nyoin ? 2 : s.flags.jugo ? 1 : 0; }
function nyoinNeed(s) { return nyoinLv(s) === 0 && !s.flags.kisaki && !s.kokumo ? 68 : (s.kokumo ? 70 : s.flags.kisaki ? 76 : 82); }
function chNyoinRise(s) {
  if (nyoinLv(s) === 0 && !s.flags.kisaki && !s.kokumo) return branch(s, "准后 ― 三宮に准ずる", "三后（太皇太后・皇太后・皇后）に准ずる待遇を与えるという宣旨が下りました（准后）。女院の号を受ける前触れとして、まず准后とされることもあります。", [
    riseOpt("院から、荘園を譲り受ける", "以後、実入り↑↑", (st) => { st.flags.jugo = 1; st.flags.shoen = 1; adj(st, { en: 3 }); return ["准后となり、院からいくつかの荘園を譲られました。荘園の年貢は、地頭と分けたあとの残りが届きます。"]; }, undefined, "昇進"),
    riseOpt("仏事と歌会を催し、人を集める", "縁↑↑ 徳↑", (st) => { st.flags.jugo = 1; adj(st, { en: 6, toku: 3 }); return ["准后となりました。あなたの御所の歌会には、公卿たちが争って顔を出すようになりました。"]; }, undefined, "昇進")
  ], "Wikipedia「准三后」（10世紀後半以降、内親王に多く宣下された。女院になる予定の者に、前段階として宣下されることもあった）");
  return branch(s, "女院 ― 院号宣下", "院号を宣下され、女院となることになりました。上皇にならって院庁を置き、別当や判官代を任じることができます。", [
    riseOpt("院庁を置き、譲られた荘園群を治める", "以後、実入り↑↑↑", (st) => { st.flags.nyoin = 1; st.flags.shoen = 2; adj(st, { en: 4 }); return ["女院となりました。院庁の別当たちが、荘園の帳簿を抱えて毎日やって来ます。"]; }, undefined, "昇進"),
    riseOpt("女房を集め、御所を和歌と仏事の場にする", "縁↑↑ 才↑", (st) => { st.flags.nyoin = 1; adj(st, { en: 6, sai: 4 }); return ["女院となりました。あなたの御所に仕えたいという女房が、引きも切りません。"]; }, undefined, "昇進")
  ], "Wikipedia「女院」（上皇に倣って院庁を置いた。鎌倉時代には皇女が所領相続の前奏として院号を与えられる例が多く、一時に十数人の女院がいた）");
}

// ---- 武家の女：女子分の所領 → 女地頭 → 後家として家を差配 ----
function bukefLv(s) { return s.flags.gokeHead ? 3 : s.flags.joJito ? 2 : s.flags.joryo ? 1 : 0; }
function bukefNeed0(s) { return s.st === "gokenin" ? 34 : 30; }
function chJoryo(s) {
  const gk = s.st === "gokenin", f = (s.kin || []).find(k => k.rel === "父" && k.alive);
  const lead = (f ? "父が、譲り状を書き直すことになりました。" : "亡き父の譲り状をめぐって、惣領の兄弟が、姉妹の取り分を決めることになりました。") + "惣領が家の大部分を継ぎ、残りを庶子や娘たちに分けます。日ごろ重んじられているあなたにも、取り分があるようです。";
  return branch(s, "譲り状 ― 女子分", lead, [
    riseOpt("郷の一部を、一期分として譲られる", "以後、実入り↑ 死ねば惣領に返す", (st) => { st.flags.joryo = 1; st.flags.ikki = 1; adj(st, { en: 2 }); return ["郷の一部を、一期分（一代限り）として譲られました。あなたが死ねば、惣領の家に戻ります。生きているあいだは、あなたの所領です。"]; }, "Wikipedia「一期分」（一生涯に限って知行を認められた所領。古くは後家や女子に与えられた所領が対象だった）", "立身"),
    gk ? riseOpt("悔い返されないよう、譲り状に幕府の安堵をもらう", "以後、実入り↑ 才↑ 女地頭への道が近づく", (st) => { st.flags.joryo = 1; adj(st, { sai: 5 }); return ["郷の一部を譲られ、幕府の安堵ももらいました。父が気を変えて取り戻そうとしても、式目には、娘に譲った所領を悔い返せるかどうかの定めがあります。"]; }, "御成敗式目18条（女子に所領を譲ったあと、不和を理由に親が悔い返せるか）", "立身")
      : riseOpt("田と屋敷を、女子分として譲られる", "以後、実入り↑ 縁↑", (st) => { st.flags.joryo = 1; adj(st, { en: 4 }); return ["田と屋敷の一部を、女子分として譲られました。嫁いでも、あなたの名で持っておけます。"]; }, undefined, "立身"),
    { label: "取り分は、兄弟に回してもらう", desc: "縁↑", apply: (st) => { st.flags.joryoNo = 1; adj(st, { en: 3 }); return ["取り分は兄弟に回してもらいました。惣領の兄は、少しほっとした顔をしていました。"]; } }
  ], "Wikipedia「惣領制」（女子も含めた分割相続。惣領が主要部分を継ぎ、残りを庶子・女子に分けた）");
}
function chJoJito(s) {
  return branch(s, "安堵 ― 女地頭", "あなたの所領について、幕府から地頭職を安堵する下文が出ることになりました。女でも、地頭職に補任され、継ぐことができます。", [
    riseOpt("自ら郷に下り、代官と百姓を差配する", "以後、実入り↑ 才↑（新しい過ごし方）", (st) => { st.flags.joJito = 1; st.flags.shoryo = Math.max(1, st.flags.shoryo || 0); adj(st, { sai: 2 }); return ["女地頭になりました。郷の百姓たちは、新しい地頭が女だと聞いて、少しだけ様子を見に来ました。"]; }, undefined, "立身"),
    riseOpt("地頭職は持ったまま、代官に任せる", "縁↑↑ 以後、実入り↑", (st) => { st.flags.joJito = 1; st.flags.shoryo = Math.max(1, st.flags.shoryo || 0); adj(st, { en: 5 }); return ["女地頭になりました。郷には代官を置き、年貢の勘定だけは自分で確かめることにしました。"]; }, undefined, "立身")
  ], "Wikipedia「地頭」（地頭職は女性でも補任・相続できた。源頼朝は鎌田政清の娘に尾張国篠木庄などの地頭職を与えた＝『吾妻鏡』建久5年10月25日条）");
}
function chGoke(s) {
  const kids = s.children.some(c => c.alive);
  return branch(s, "後家 ― 家の差配", "夫を亡くし、後家になりました。" + (kids ? "子が一人前になるまで、家と所領をどうするかを決めるのは、後家のあなたです。" : "夫の一族から、再婚の話と、所領の話が同時に持ち込まれています。"), [
    riseOpt(kids ? "後家として所領を守り、子を育てる" : "後家として、亡き夫の所領を預かる", "家の差配を任される 縁↑ 以後、実入り↑（新しい過ごし方）", (st) => { st.flags.gokeHead = 1; adj(st, { en: 4 }); return [kids ? "後家として、夫の所領と家を差配することになりました。子が元服するまで、館の主はあなたです。" : "後家として、亡き夫の所領を預かることになりました。夫の一族は、あなたの顔色をうかがうようになりました。"]; }, "Wikipedia「北条政子」（北条義時の死後、家督の問題は本来、後家の伊賀の方が中心となって決めるべきものだったとされる）", "立身"),
    { label: "再婚する", desc: "結婚↑ 夫から譲られた所領は返す", apply: (st) => { st.flags.wantMarry = 1; st.wealth *= 0.7; return ["再婚することにしました。式目の定めにしたがって、夫から譲られた所領は、亡き夫の子に渡しました。"]; }, src: "御成敗式目24条（夫の所領を譲られた後家が再嫁した場合）" },
    { label: "尼になって菩提を弔う", desc: "徳↑↑", apply: (st) => shukke(st, false) }
  ], "御成敗式目24条（夫の所領を譲られた後家が再嫁した場合）");
}

// ---- 町の民：職人（番匠 → 大工）／商い（見世棚 → 借上） ----
function kyoTrack(s) { return s.sex === "m" && (s.flags.banjo || (s.tier && s.tier.id === "shoku" && s.st === s.birthStatus)) ? "shoku" : "akinai"; }
function kyoLv(s) {
  if (kyoTrack(s) === "shoku") return s.flags.daiku ? 2 : (s.flags.banjo || 0) >= 2 ? 1 : 0;
  const born = s.tier && s.st === s.birthStatus ? s.tier.id : null, f = s.sex === "f" ? 1 : 0;
  return s.flags.kashi || born === "kashiage" ? 2 + f : s.flags.shop || born === "ichi" ? 1 + f : (f && s.flags.hisagi ? 1 : 0);
}
function chKashiage(s) {
  return branch(s, "立身 ― 借上へ", "蔵の銭と、貸し付けの証文が、だいぶ増えてきました。町では、あなたの家を借上（金貸し）の一人として数える者も出てきました。", [
    riseOpt("御家人の所領や武具を質に取って貸す", "以後、実入り↑↑ 徳政令に弱い", (st) => { st.flags.kashi = 1; st.flags.kashiGokenin = 1; adj(st, { toku: -2 }); return ["借上の仲間入りをしました。番役の費えに困った御家人が、所領の証文を抱えて、裏口からやって来ます。"]; }, "Wikipedia「借上 (中世)」（所領経営に苦しんだ御家人の中には、所領や武具を担保に借上から借りて返せなくなる者もいた。幕府は1239年以後、借上を代官にすることや、借上が御家人の土地を手に入れることを禁じる法令をたびたび出した）"),
    riseOpt("湊の替銭（為替）も扱う", "以後、実入り↑ 縁↑", (st) => { st.flags.kashi = 1; adj(st, { en: 3 }); return ["借上の仲間入りをしました。遠くの荘園の年貢を、銭の手形で送りたいという荘官が、客になりました。"]; }, "Wikipedia「借上 (中世)」（『庭訓往来』に「泊々借上、湊々替銭、浦々問丸」とあり、替銭・問丸と並ぶ港町の代表的な商人とされた。『病草紙』には女性の借上も描かれている）"),
    { label: "今のままでいい", desc: "恨みも買わない", apply: (st) => { st.flags.kashiNo = 1; return ["今のままでいることにしました。金貸しは、貸した相手に一生恨まれます。"]; } }
  ]);
}
function chDaiku(s) {
  return branch(s, "立身 ― 大工職", "寺の作事を請け負う雇い主から、番匠たちを束ねる大工に任じたいという話が来ました。大工は、引頭や棟梁以下の番匠を率いる役目です。", [
    riseOpt("寺社の作事を請け負う", "以後、実入り↑↑", (st) => { st.flags.daiku = 1; return ["大工職に補任されました。寺の作事の請負は、大工の名で行われます。大工職そのものが、譲られたり売り買いされたりもする時代です。"]; }),
    riseOpt("弟子の番匠を多く抱える", "以後、実入り↑ 縁↑↑", (st) => { st.flags.daiku = 1; adj(st, { en: 6 }); return ["大工職に補任されました。あなたのもとで働きたいという若い番匠が、毎月のように訪ねてきます。"]; })
  ], "Wikipedia「番匠」（鎌倉時代に組織に属さない番匠が増えて競争が激しくなり、13〜14世紀に作事の請負権をつかさどる大工職が成立した。大工は引頭・棟梁以下の番匠を統率し、雇い主に補任された）");
}

// ---- 漁民：舟持ち → 浦の刀禰 ----
function gyoLv(s) {
  const fune = s.flags.bigboat || (s.tier && s.tier.id === "fune" && s.st === s.birthStatus);
  if (s.sex === "m") return s.flags.tone ? 2 : fune ? 1 : 0;
  return fune ? 2 : s.flags.hisagi ? 1 : 0;
}
function chTone(s) {
  return branch(s, "立身 ― 浦の刀禰", "浦の者たちが、あなたを刀禰に立てたいと言っています。刀禰は、浦や津を代表して、領主との間に立つ役です。", [
    riseOpt("浦に入る舟から、津料（通行料）を取る", "以後、実入り↑↑", (st) => { st.flags.tone = 1; return ["浦の刀禰になりました。浦に入る舟から津料を取り、その一部を領主に納めます。"]; }, "Wikipedia「刀禰」（若狭湾や琵琶湖の津では、津刀禰が船から通行料を取っていた）"),
    riseOpt("浦の公事を取りまとめ、領主との間に立つ", "縁↑↑ 以後、実入り↑", (st) => { st.flags.tone = 1; adj(st, { en: 6 }); return ["浦の刀禰になりました。領主の使いが来るたびに、浦の者を代表して頭を下げ、ときには言い返します。"]; })
  ], "Wikipedia「刀禰」（港の長の名としても使われ、伊勢・志摩の津刀禰、安房の浦刀禰などがいた）");
}

// ---- 遊女・傀儡：名が上がる → 宿の長者 ----
function kugLv(s) { return s.flags.choja ? 2 : (s.flags.mei || s.flags.shukuIe) ? 1 : 0; }
function chKugMei(s) {
  const shira = s.flags.shira || (s.tier && s.tier.id === "shira" && s.st === s.birthStatus);
  return branch(s, "立身 ― 名が上がる", (shira ? "白拍子" : "遊女") + "としてのあなたの芸が、評判になってきました。宴に呼びたいという声が、遠くからもかかります。", [
    riseOpt("貴人の宴に召される", "以後、実入り↑↑ 縁↑", (st) => { st.flags.mei = 1; st.flags.inzen = 1; adj(st, { en: 4 }); return ["貴人の宴に召されるようになりました。後鳥羽院に愛された亀菊のように、白拍子が所領を与えられた例もあります。"]; }, "Wikipedia「白拍子」（貴族の屋敷に出入りすることが多く、貴紳に愛された白拍子も多かった）／「亀菊」（後鳥羽上皇から摂津国の荘園を与えられた）"),
    riseOpt("宿に家を構え、若い遊女たちを抱える", "以後、実入り↑ 宿の長者への道が近づく", (st) => { st.flags.mei = 1; st.flags.shukuIe = 1; st.wealth += 2; return ["宿に家を構え、芸を教える若い遊女たちを抱えました。今度は、あなたが育てる番です。"]; })
  ]);
}
function chChoja(s) {
  return branch(s, "立身 ― 宿の長者", "宿の者たちが、あなたを宿の長者として立てたいと言っています。長者は、宿を束ね、旅の貴人を迎える家の主です。", [
    riseOpt("宿の長者として、旅の貴人を迎える", "縁↑↑ 以後、実入り↑", (st) => { st.flags.choja = 1; adj(st, { en: 6 }); return ["宿の長者になりました。京と鎌倉を行き来する武士や公家が、あなたの家に泊まっていきます。頼朝も、青墓の宿では長者の家に泊まったそうです。"]; }),
    riseOpt("宿の遊女や傀儡たちを束ねる", "以後、実入り↑↑", (st) => { st.flags.choja = 1; return ["宿の長者になりました。宿の遊女や傀儡たちの稼ぎの一部が、あなたの家に入ります。揉め事の裁きも、あなたの役目です。"]; })
  ], "Wikipedia「青墓宿」（『吾妻鏡』建久元年10月29日条に、上洛途中の源頼朝が青墓宿に泊まり、宿の長者・大炊兼遠とその娘を召したことが見える）");
}

// ---- 非人：宿の﨟次（若小法師 → 長吏法師 → 長吏の下座 → 長吏） ----
const HININ_STEPS = ["", "宿の非人", "若小法師", "長吏法師（小法師）", "長吏の下座", "長吏"];
function hininInShuku(s) { const t = s.tier && s.st === s.birthStatus ? s.tier.id : null; return !!(s.flags.shukuIn || t === "kiyomizu" || t === "narazaka"); }
function hininLv(s) { return hininInShuku(s) ? Math.max(1, s.flags.hl || 1) : 0; }
function hininNeed(lv) { return [8, 9, 14, 20, 30][lv]; }
function saikaiYear(s) { return ["kinai", "kyo"].includes(s.region) ? 1240 : ["kamakura", "togoku"].includes(s.region) ? 1262 : 1270; }
function chShukuIn(s) {
  const hama = s.tier && s.tier.id === "hama";
  return branch(s, "立身 ― 宿に入る", "物乞いの仲間から、京の清水坂や奈良坂の宿に入らないかと誘われました。宿には長吏がいて、葬送や清掃の仕事を割り振り、施しを受ける権利も守っています。そのかわり、宿のしきたりと﨟次（年功の序列）に従わなければなりません。", [
    riseOpt("清水坂の宿に入る", "京へ移る 以後、宿の﨟次を上がっていける", (st) => { st.flags.shukuIn = 1; st.flags.hl = 1; st.flags.ro = 0; st.region = "kyo"; return ["清水坂の宿に入りました。いちばん下の﨟から始めます。"]; }),
    riseOpt("奈良坂の宿に入る", "畿内へ移る 以後、宿の﨟次を上がっていける", (st) => { st.flags.shukuIn = 1; st.flags.hl = 1; st.flags.ro = 0; st.region = "kinai"; return ["奈良坂の宿に入りました。いちばん下の﨟から始めます。"]; }),
    { label: hama ? "鎌倉の浜にとどまる" : "今の場所にとどまる", desc: "律僧の施しと戒を頼りにする", apply: (st) => { st.flags.shukuNo = 1; return ["今の場所にとどまることにしました。宿のしきたりより、道ばたの気楽さを選びました。"]; } }
  ], "Wikipedia「長吏 (賎民)」（鎌倉時代中期の奈良坂・清水坂両宿の争論から、興福寺・清水寺の支配下で末宿ごとに長吏が統率していたことが分かる）／「非人」");
}
function chChori(s) {
  return branch(s, "立身 ― 長吏", "宿の長吏が亡くなり、﨟次の高いあなたが、次の長吏に立てられることになりました。宿の者を統率し、本寺の命を受ける立場です。", [
    riseOpt("宿の者を率い、葬送の場の権利を守る", "以後、実入り↑↑ 縁↑", (st) => { st.flags.hl = 5; adj(st, { en: 4 }); return ["長吏になりました。葬送の場の管理も、施行を受ける取り分も、あなたが差配します。"]; }, "Wikipedia「非人」（葬送地の管理権を持ち、為政者から施行を受ける権利も有した）", "立身"),
    riseOpt("本寺の命に従い、宿を治める", "縁↑↑ 以後、実入り↑", (st) => { st.flags.hl = 5; adj(st, { en: 7 }); return ["長吏になりました。本寺の使いが来れば、宿の者を集めて命を伝えます。寺の大衆の下で、寺の組織をまねた宿の序列が動いています。"]; }, "Wikipedia「長吏 (賎民)」（非人集団が寺院に従属していく中で、寺の組織や職名をまねたと考えられている）", "立身")
  ], "Wikipedia「長吏 (賎民)」（本宿では長吏・長吏の下座・長吏法師（小法師）・若小法師という階層があり、一﨟・二﨟という﨟次があった）");
}

// ---- 下人・所従：解き放たれる ----
function chGeninFree(s) {
  const mt = geninMaster(s), city = s.region === "kamakura" ? "鎌倉" : "京";
  return branch(s, "立身 ― 解き放ち", "長年の働きぶりを見て、主人が、あなたを下人の身から解き放ってもよいと言い出しました。ただし、どこで、どう生きるかは、自分で決めなければなりません。", [
    riseOpt("主人の田の一部を請けて耕す（百姓になる）", "百姓になる 縁↑", (st) => { st.st = "nomin"; st.wealth = 0.5; st.flags.freed = 1; adj(st, { en: 2 }); return ["下人の身から解き放たれ、主人の田の一部を請けて耕す百姓になりました。今日からは、年貢を納める側です。"]; }),
    riseOpt(mt === "kuge" ? city + "の町で暮らす" : "町へ出て暮らす", "町の民になる", (st) => { st.st = "kyomin"; st.wealth = 0.5; st.flags.freed = 1; if (!isCity(st)) { st.region = st.region === "togoku" || st.region === "michinoku" ? "kamakura" : "kyo"; st.flags.cityUp = 1; } return ["下人の身から解き放たれ、" + REGION[st.region] + "の町で暮らすことにしました。雇ってくれる先は、自分で探します。"]; }),
    { label: "主人のもとに残る", desc: "縁↑", apply: (st) => { st.flags.freeNo = 1; adj(st, { en: 3 }); return ["主人のもとに残ることにしました。外の世界で食べていける当ては、ありません。"]; } }
  ], "Wikipedia「所従」（下人・所従は譲渡・相続の対象とされた隷属民だった）");
}

// ---- 僧・尼：宗派と段 ----
// m/f: 段の名、need: 次の段までの積み上げ。gate: その段に上がれる年など
const SECTS = {
  kenmitsu: { name: "天台・真言の大寺（顕密）", short: "顕密", metric: "修学", stat: "sai", prac: ["s_gyo", "s_kaji", "s_gaku"],
    m: ["堂衆", "学侶", "阿闍梨", "律師", "僧都", "僧正"], mNeed: [22, 19, 32, 45, 64],
    f: ["尼", "庵を結ぶ尼", "尼寺の住持"], fNeed: [16, 48] },
  zen: { name: "禅（栄西・蘭渓道隆らの禅）", short: "禅", metric: "修行", stat: "toku", prac: ["s_zen"],
    m: ["修行僧", "首座", "住持", "五山の住持"], mNeed: [13, 22, 42],
    f: ["尼", "庵を結ぶ尼", "尼寺の住持"], fNeed: [16, 48] },
  soto: { name: "道元の禅", short: "禅", metric: "修行", stat: "toku", prac: ["s_zen"],
    m: ["修行僧", "首座", "住持", "寺を開いた僧（開山）"], mNeed: [13, 22, 38],
    f: ["尼", "庵を結ぶ尼"], fNeed: [13] },
  jodo: { name: "法然の門流（専修念仏）", short: "念仏", metric: "教化", stat: "en", prac: ["s_nen", "s_kyoke"],
    m: ["念仏の門徒", "草庵を結ぶ念仏僧", "知識（門徒を率いる僧）"], mNeed: [13, 38],
    f: ["念仏の尼", "草庵を結ぶ尼"], fNeed: [19] },
  shinran: { name: "親鸞の門徒", short: "親鸞の門徒", metric: "教化", stat: "en", prac: ["s_nen", "s_kyoke"],
    m: ["門徒", "草庵を結ぶ念仏僧", "知識（門徒を率いる僧）"], mNeed: [13, 38],
    f: ["念仏の尼", "草庵を結ぶ尼"], fNeed: [19] },
  ji: { name: "一遍の時衆", short: "時衆", metric: "遊行", stat: "toku", prac: ["s_odori"],
    m: ["時衆", "道場を預かる時衆"], mNeed: [38],
    f: ["時衆の尼", "草庵を結ぶ尼"], fNeed: [22] },
  nichiren: { name: "日蓮の門下（法華経）", short: "法華", metric: "弘教", stat: "en", prac: ["s_daimoku"],
    m: ["日蓮の門下", "辻に立つ法華の僧", "寺を開いた僧（開山）"], mNeed: [10, 38],
    f: ["法華の尼", "草庵を結ぶ尼"], fNeed: [19] },
  ritsu: { name: "叡尊・忍性の律", short: "律", metric: "持戒", stat: "toku", prac: ["s_ritsu"],
    m: ["沙弥", "比丘（具足戒）", "律院の長老"], mNeed: [8, 32],
    f: ["沙弥尼", "比丘尼", "尼寺の住持"], fNeed: [10, 48] }
};
function sectOf(s) { return s.st === "so" && s.flags.sect ? SECTS[s.flags.sect] : null; }
function sectSteps(s) { const S = sectOf(s); return S ? (s.sex === "m" ? S.m : S.f) : null; }
function sectLv(s) { return s.flags.sl || 0; }
function sectStepName(s, lv) {
  const st = sectSteps(s); if (!st) return "";
  if (s.flags.sect === "zen" && s.sex === "m" && lv === 3) return s.year >= 1299 ? "五山の住持" : "大寺の住持";
  return st[lv];
}
// その段に上がれるか（史実の年）
function sectGate(s, lv) {
  const k = s.flags.sect, y = s.year, m = s.sex === "m";
  if (k === "ji" && lv === 1 && m) return y >= 1290 ? null : "一遍が亡くなり、他阿が各地に道場を置くようになってから（1290年ごろ〜）";
  if (k === "ritsu" && !m && lv === 1) return y >= 1249 ? null : "法華寺に尼戒壇が置かれてから（1249年〜）";
  if (k === "zen" && !m && lv === 2) return y >= 1285 ? null : "鎌倉に尼の禅寺が開かれてから（1285年ごろ〜）";
  return null;
}
function sectNeed(s) { const S = sectOf(s); if (!S) return null; const a = s.sex === "m" ? S.mNeed : S.fNeed; return a[sectLv(s)] || null; }
function sectGain(s) {
  const S = sectOf(s); if (!S) return 0;
  const v = S.stat === "sai" ? s.sai : S.stat === "en" ? s.en : s.toku;
  let g = 0.25 + (planIs(s, S.prac) ? 1.1 : 0) + v / 90;
  if (s.flags.sect === "kenmitsu" && s.flags.nobleMonk) g *= 1.4;
  if (s.flags.shido) g *= 0.85;
  if (s.age >= 65) g *= 0.6;
  return g;
}
// 選べる宗派（年・地域・私度かどうか）
function sectChoices(s) {
  const y = s.year, r = s.region, sh = !!s.flags.shido, east = ["togoku", "kamakura", "michinoku"].includes(r), m = s.sex === "m";
  const o = [];
  if (!sh) o.push("kenmitsu");
  if (y >= 1175) o.push("jodo");
  if (y >= (east ? 1214 : 1235)) o.push("shinran");
  if (!sh && y >= ({ kyushu: 1195, kamakura: 1200, togoku: 1200, kyo: 1202, kinai: 1202 }[r] || 1253) && (m || y >= 1253)) o.push("zen");
  if (!sh && y >= 1233 && (m || y >= 1253)) o.push("soto");
  if (y >= 1274) o.push("ji");
  if (y >= (east ? 1253 : (r === "kyo" || r === "kinai") ? 1294 : 1300)) o.push("nichiren");
  if (!sh && y >= (r === "kinai" || r === "kyo" ? 1236 : r === "togoku" ? 1252 : r === "kamakura" ? 1262 : 1270) && (m || y >= 1249)) o.push("ritsu");
  return o;
}
const SECT_PICK = {
  kenmitsu: ["比叡山や高野山のような、顕密の大寺で学ぶ（天台・真言）", "学問と祈祷の道。僧綱に上れば実入りも大きい。家柄が物を言う", "Wikipedia「学侶」（学問・祈祷に専念する僧。のちに公家や武家の出身者が占め、阿闍梨などの高位を独占した）"],
  jodo: ["法然の門流で、ひたすら念仏を唱える（専修念仏）", "門徒を集めて草庵を結ぶ道。大寺からは、たびたび弾圧される", "Wikipedia「法然」「浄土宗」"],
  shinran: ["親鸞の門徒に加わる", "念仏の道。僧でも妻を持てる。門徒を集めて草庵を結ぶ", "Wikipedia「親鸞」（建保2年＝1214年から東国で約20年布教、62、3歳のころ帰京）／「浄土真宗」（僧侶にも肉食妻帯が許される）"],
  zen: ["禅の寺に入り、坐禅に打ち込む（栄西・蘭渓道隆らの禅）", "修行僧 → 首座 → 住持。鎌倉の武家の帰依が厚い", "Wikipedia「栄西」「建長寺」（1253年、北条時頼が蘭渓道隆を開山に建立）"],
  soto: ["道元の禅に参じ、ひたすら坐る", "修行僧 → 首座 → 住持。地頭の寄進で寺を開く道も", "Wikipedia「道元」（1233年に深草の興聖寺、1244年に越前の地頭波多野義重の寄進で寺を開く）"],
  ji: ["一遍の時衆に加わり、国々を遊行する", "踊り念仏と念仏札の旅。のちに各地の道場に定住する", "Wikipedia「一遍」「時宗」"],
  nichiren: ["日蓮の門下になり、法華経の題目を説く", "辻に立って他宗を批判する道。法難が多い", "Wikipedia「日蓮」"],
  ritsu: ["叡尊・忍性の律の寺に入り、戒律を守る", "戒を受け、非人や病人に施す道。" + "寺の長老をめざす", "Wikipedia「叡尊」（1236年に東大寺で自誓受戒。西大寺の末寺は一時全国で1500を超えた）／「忍性」"]
};
function chSect(s) {
  const ks = sectChoices(s);
  const o = ks.map(k => ({ label: SECT_PICK[k][0], desc: SECT_PICK[k][1], src: SECT_PICK[k][2], apply: (st) => {
    st.flags.sect = k; st.flags.ro = 0;
    st.flags.sl = k === "kenmitsu" && st.sex === "m" && (st.flags.nobleMonk || st.sai >= 30) ? 1 : 0;
    if (k === "ji") st.flags.jishu = 1;
    const t = {
      kenmitsu: st.sex === "m" ? (st.flags.sl ? "大寺に入り、学侶として学問と祈祷に励むことになりました。" : "大寺に入りました。家柄の後ろ盾がないので、寺の雑務を担う堂衆から始めます。") : "大寺のゆかりの尼寺に身を寄せました。",
      jodo: "法然の門流に加わり、念仏を唱える日々が始まりました。",
      shinran: "親鸞の門徒に加わりました。僧であっても、妻を持つことを恐れない人々です。",
      zen: "禅の寺に入りました。朝から晩まで坐ります。読経は、宋の言葉の節回しです。",
      soto: "道元の流れをくむ禅の寺に入りました。ただ坐ることが、そのまま仏の行いだと教えられました。",
      ji: "時衆に加わりました。鉦を打ち、踊りながら念仏を唱える日々が始まります。",
      nichiren: "日蓮の門下になりました。念仏を唱える者を見ると、つい口を出したくなります。",
      ritsu: st.sex === "m" ? "律の寺に入り、沙弥として戒を守る暮らしを始めました。" : "律の寺のゆかりの尼寺に入り、沙弥尼として戒を守る暮らしを始めました。"
    }[k];
    return [t];
  } }));
  return branch(s, "宗派の分岐 ― どの門に入るか", "出家の身となって、どの門で学ぶかを決める時が来ました。この時代、念仏・禅・法華・律と、新しい教えが次々に説かれています。古い大寺は、それを苦々しく見ています。", o, "Wikipedia「鎌倉仏教」（平安末期から鎌倉時代に、法然・親鸞・栄西・道元・日蓮・一遍らの教えが広まった。旧仏教の側でも戒律の復興などが起こった）");
}
// 段が上がるときの選択（宗派ごと）
const SECT_RISE = {
  kenmitsu: {
    m: [null,
      ["学侶の列に加わる", "学問に打ち込む姿が認められ、学侶の列に加えられることになりました。学侶は、学問と祈祷に専念する僧です。寺の雑務を担う堂衆から学侶になれる者は、多くありません。", "Wikipedia「学侶」（学問・祈祷に専念する僧。身分の低い出自の者が多い堂衆・行人は高位から排除され、不満を抱いてたびたび内紛を起こした）"],
      ["阿闍梨に", "師から伝法灌頂を授けられ、阿闍梨となることになりました。密教の法を伝え、修法を行うことのできる身です。", "Wikipedia「阿闍梨」（日本では主に真言宗と天台宗で、天皇の関わる儀式で修法を行う僧などに与えられた職位）"],
      ["僧綱 ― 律師に", "朝廷から、僧綱の律師に任じるとの沙汰がありました。僧位は法橋上人位です。", "Wikipedia「僧綱」（律師に法橋、僧都に法眼、僧正に法印の位が与えられた）"],
      ["僧綱 ― 僧都に", "朝廷から、僧都に任じるとの沙汰がありました。僧位は法眼です。", "Wikipedia「僧綱」"],
      ["僧綱 ― 僧正に", "朝廷から、僧正に任じるとの沙汰がありました。僧位は法印。僧の世界の頂です。", "Wikipedia「僧綱」"]],
    opt: ["院や公家の祈祷を引き受ける", "以後、実入り↑ 縁↑"], optText: "院や公家の屋敷から、病気平癒や安産の祈祷の依頼が引きも切りません。"
  },
  zen: {
    m: [null,
      ["首座に", "住持から、首座に任じられました。修行の期間（制中）に修行僧を率い、住持に代わって指導する役です。首座を務めることは、住持になるための条件の一つです。", "Wikipedia「首座」（禅宗で、制中の修行僧を統率する役。いずれの宗派でも住持の資格を得る条件の一つ）"],
      ["住持に", "ある寺から、住持として迎えたいという話が来ました。住持は、一寺を預かる僧です。宋の禅寺から伝わった呼び名です。", "Wikipedia「住持」（宋代に禅宗で使われた呼び名が、のちに一般的になった）"],
      ["大寺の住持に", "鎌倉の大寺から、住持として迎えたいという話が来ました。", "Wikipedia「五山」（1299年、北条貞時が浄智寺を五山とするよう命じたのが日本で最古と伝わる。鎌倉の建長寺・円覚寺・寿福寺と京の建仁寺が五山に含まれていたと考えられている）"]],
    opt: ["鎌倉の武家の帰依を受ける", "縁↑↑ 以後、実入り↑"], optText: "鎌倉の武士たちが、参禅にやって来ます。禅問答の答えより、寄進の額のほうが早く決まります。"
  },
  soto: {
    m: [null,
      ["首座に", "住持から、首座に任じられました。修行の期間（制中）に修行僧を率い、住持に代わって指導する役です。首座を務めることは、住持になるための条件の一つです。", "Wikipedia「首座」"],
      ["住持に", "ある寺から、住持として迎えたいという話が来ました。住持は、一寺を預かる僧です。", "Wikipedia「住持」"],
      ["開山に", "あなたを慕う地頭が、所領の山に寺を建てて寄進したいと言っています。新しい寺の開山になります。道元の越前の寺も、地頭の寄進で開かれました。", "Wikipedia「道元」（1243年、越前の地頭波多野義重の招きで越前に移り、翌年寺を開いた）／「瑩山紹瑾」（加賀・能登で次々に寺を開山した）"]],
    opt: ["地頭の一族の帰依を受ける", "縁↑↑ 以後、実入り↑"], optText: "地頭の一族が、法事のたびに寺を頼るようになりました。"
  },
  jodo: {
    m: [null,
      ["草庵を結ぶ", "あなたの念仏に心を寄せる人々が、草庵を結んでほしいと言っています。草庵に人が集まれば、そこが念仏の拠り所になります。", "Wikipedia「法然」（各地に草庵を設けた）"],
      ["知識として", "あなたの草庵に通う人々が、あなたを師と仰ぐようになりました。中世の文献では、師となる僧を「知識」、従う弟子を「門徒」と呼びました。", "Wikipedia「門徒」（中世には、師匠となる僧に師事する弟子を門徒と呼び、師は知識と呼ばれた）"]],
    opt: ["地頭の外護を受ける", "縁↑↑ 以後、実入り↑"], optText: "近くの郷の地頭が、外護（後ろ盾）を申し出てくれました。地頭の郷の百姓たちも、集まりに来るようになりました。", optSrc: "Wikipedia「良忠」（地頭の椎名氏の外護を受け、下総・上総・常陸で教化した）"
  },
  shinran: {
    m: [null,
      ["草庵を結ぶ", "あなたの念仏に心を寄せる人々が、草庵を結んでほしいと言っています。親鸞も、常陸の稲田などに草庵を結んで、東国の人々に念仏を説きました。", "Wikipedia「親鸞」（常陸の小島・稲田などの草庵を拠点に約20年布教した）"],
      ["知識として", "あなたの草庵に通う門徒が、ずいぶん増えました。下野の高田の如来堂に集まった人々のように、あなたの名を冠した門徒の集まりができつつあります。", "Wikipedia「真仏」（親鸞の東国布教の拠点だった下野国高田の如来堂を中心に高田門徒が形成された）／「門徒」"]],
    opt: ["地元の領主の帰依を受ける", "縁↑↑ 以後、実入り↑"], optText: "郷の領主の一家が門徒になりました。領主の家の下人たちも、念仏を唱えるようになりました。", optSrc: "Wikipedia「親鸞」（笠間郡稲田郷の領主稲田頼重に招かれた）"
  },
  ji: {
    m: [null,
      ["道場を預かる", "他阿が時衆をまとめ直し、各地に道場を置いています。あなたにも、道場を一つ預けたいという話が来ました。", "Wikipedia「時宗」（一遍の死後、他阿＝真教が時衆を再結成し、当麻などに道場を開いて「時衆制誡」「道場制文」を定め、教団化と定住化を進めた）"]],
    opt: ["道場に人を迎え、念仏の札を配る", "縁↑↑ 以後、実入り↑"], optText: "道場には、遊行の時衆も、近くの村の人々も、入れ替わり立ち替わりやって来ます。"
  },
  nichiren: {
    m: [null,
      ["辻に立つ", "辻に立って法華経を説くよう、師から命じられました。題目を唱え、念仏を捨てよと説けば、人も集まり、石も集まります。", "Wikipedia「日蓮」（鎌倉では辻説法で布教したと伝承される）／「日像」（1294年に上洛して辻説法を行った）"],
      ["寺を開く", "あなたに帰依した地頭の家が、屋敷の近くに法華の寺を建てたいと言っています。駿河の地頭・南条時光の家のように、母の後家尼とともに一族ぐるみで門下になった武士もいます。", "Wikipedia「日興」（駿河国上野郷の地頭南条時光が、母の後家尼とともに信仰を継いだ）"]],
    opt: ["檀那の武士の家に出入りする", "縁↑↑ 以後、実入り↑"], optText: "法華経を信じる武士の家に、毎月のように招かれるようになりました。"
  },
  ritsu: {
    m: [null,
      ["比丘に", "具足戒を受けて、比丘となることになりました。叡尊たちが東大寺で自ら誓って戒を受け（自誓受戒）、途絶えかけた戒律を立て直してから、律の僧は増えています。", "Wikipedia「叡尊」（1236年、覚盛らと東大寺で自誓受戒）／「比丘」（出家して具足戒を守る男性の修行者）"],
      ["長老に", "律の寺の一つを、長老として預かることになりました。叡尊が興した西大寺の末寺は、一時は全国で1500を超えました。", "Wikipedia「叡尊」（西大寺の末寺は一時1500を超えた）／「真言律宗」（西大寺の長老）"]],
    opt: ["非人や病人への施行を広げる", "徳↑↑ 縁↑"], optText: "寺の施行の日には、非人や病人の列が、門の外まで続くようになりました。"
  }
};
const NUN_RISE = {
  1: ["庵を結ぶ", "尼の仲間たちと、小さな庵を結ぶことになりました。夫を亡くしたり、年老いたりして尼になった女たちが、朝夕の勤めをともにします。", "Wikipedia「尼」（夫と死別したり、年老いたりした女性が、姿かたちだけ尼となる風習が広まった）"],
  biku: ["比丘尼に", "法華寺に設けられた尼の戒壇で、比丘尼の戒を受けることになりました。長く閉ざされていた尼への授戒を、叡尊が開いたのです。", "Wikipedia「尼」（叡尊は法華寺の再興に際し、建長元年＝1249年に尼戒壇を設けた）／「叡尊」"],
  2: ["尼寺の住持に", "尼寺を一つ預かることになりました。", "Wikipedia「東慶寺」（1285年、北条時宗の妻だった覚山尼が開山と伝える尼寺）／「無外如大」（無学祖元に学び、景愛寺の開山となった禅の尼僧）"]
};
function chSectRise(s) {
  const k = s.flags.sect, lv = sectLv(s) + 1, m = s.sex === "m", S = SECTS[k], R0 = SECT_RISE[k] || SECT_RISE.jodo;
  let t;
  if (m) t = (R0.m || SECT_RISE.jodo.m)[lv];
  else t = k === "ritsu" && lv === 1 ? NUN_RISE.biku : NUN_RISE[lv];
  if (!t) return null;
  const name = m ? sectStepName(Object.assign({}, s, { flags: Object.assign({}, s.flags) }), lv) : S.f[lv];
  let lead = t[1];
  if (k === "zen" && m && lv === 3) lead = s.year >= 1299 ? "鎌倉の五山の一つから、住持として迎えたいという話が来ました。五山は、禅寺のなかでいちばん格の高い寺々です。" : (s.year >= 1253 ? "建長寺のような鎌倉の大寺から、住持として迎えたいという話が来ました。" : "栄西ゆかりの寿福寺や建仁寺のような大寺から、住持として迎えたいという話が来ました。");
  if (!m && lv === 2 && k === "zen") lead += "禅の尼では、無学祖元に学んだ無外如大が、京に尼寺を開いたと伝わります。";
  else if (!m && lv === 2 && s.year >= 1285) lead += "鎌倉では、北条時宗の妻だった覚山尼が、尼寺を開いたと伝わります。";
  const up = (st) => { st.flags.sl = lv; st.flags.ro = 0; if (k === "kenmitsu" && st.sex === "m") st.flags.sogo = Math.max(0, lv - 2); };
  const said = () => name.replace(/（[^）]*）$/, "") + "になりました。";
  const o = [
    riseOpt("務めに専念する", "徳↑ 次の段への積み上げ↑", (st) => { up(st); st.flags.ro = 3; adj(st, { toku: 3 }); return [said(st) + "肩書きが変わっても、朝の勤めの刻限は変わりません。"]; }, undefined, "昇進"),
    riseOpt(m ? R0.opt[0] : "後家や娘たちの帰依を受ける", m ? R0.opt[1] : "縁↑↑ 財↑", (st) => { up(st); st.flags.dan = (st.flags.dan || 0) + 1; adj(st, { en: 5 }); if (k === "ritsu" && m) adj(st, { toku: 4 }); st.wealth += 1.5 * sc(st); return [said(st) + (m ? (R0.optText || "寄進してくれる人々（檀那）とのつきあいも、務めのうちです。") : "あなたを頼って訪ねてくる女たちが、増えました。")]; }, m ? R0.optSrc : undefined, "昇進")
  ];
  return branch(s, S.short + "の道 ― " + t[0], lead, o, t[2]);
}
// 宗派の過ごし方（宗派が決まったら、その宗派の行に絞る）
const SECT_PLANS = {
  kenmitsu: ["s_gyo", "s_kaji", "s_sha", "s_kanjin", "s_gaku"], zen: ["s_zen", "s_gyo", "s_sha", "s_kanjin"], soto: ["s_zen", "s_gyo", "s_sha"],
  jodo: ["s_nen", "s_kyoke", "s_kanjin", "s_sha"], shinran: ["s_nen", "s_kyoke"], ji: ["s_odori", "s_nen"], nichiren: ["s_daimoku", "s_sha", "s_kyoke"], ritsu: ["s_ritsu", "s_kaji", "s_sha", "s_kanjin"]
};
function sectTopish(s) {
  const k = s.flags.sect, lv = sectLv(s);
  if (!k) return false;
  if (s.sex === "f") return lv >= 1;
  return lv >= ({ kenmitsu: 3, zen: 2, soto: 2, jodo: 1, shinran: 1, ji: 1, nichiren: 2, ritsu: 2 }[k] || 2);
}

/* ---- 段の情報（riseInfo のつづき） ---- */
function riseInfoOther(s) {
  const st = s.st, m = s.sex === "m";
  if (st === "so") {
    const S = sectOf(s);
    if (!S) return { name: m ? "僧" : "尼", next: "宗派を選ぶ", req: "翌年に選ぶ", how: "出家した翌年、どの門に入るかを選ぶ" };
    const lv = sectLv(s), steps = sectSteps(s), name = sectStepName(s, lv) + "（" + S.short + "）";
    if (lv >= steps.length - 1) return { name, next: null };
    const nxt = sectStepName(s, lv + 1), gate = sectGate(s, lv + 1), statN = { sai: "才", en: "縁", toku: "徳" }[S.stat];
    const how = gate ? "この段に上がれるのは、" + gate : "過ごし方で宗派の行（" + S.prac.map(id => PLAN_SHORT[id] || id).join("・") + "）を選ぶほど、また" + statN + "が高いほど、" + S.metric + "が早く積み上がる" + (s.flags.sect === "kenmitsu" ? "。公家の出の僧は、ずっと早い" : "");
    return { name, next: nxt, metric: S.metric, cur: roCur(s), need: sectNeed(s), how };
  }
  if (st === "kouzoku") {
    if (m) {
      if (!s.flags.genpuku) return null;
      if (s.flags.shogun) return { name: "征夷大将軍（親王将軍）", next: null };
      const h = s.flags.hon || 0;
      if (h >= 4) return { name: HON[4], next: null };
      return { name: HON[h], next: HON[h + 1], metric: "労", cur: roCur(s), need: shinnoNeed(h), how: "儀式や行事に連なり（過ごし方「儀式や行事に親王として連なる」）、縁を高めるほど、労が早く積み上がる" };
    }
    const lv = nyoinLv(s), base = s.kokumo ? "国母" : s.flags.kisaki ? "后" : "内親王";
    if (lv >= 2) return { name: "女院", next: null };
    const nm0 = lv === 1 ? base + "・准后" : base, next = lv === 0 && !s.flags.kisaki && !s.kokumo ? "准后（准三宮）" : "女院";
    return { name: nm0, next, metric: "縁", cur: Math.floor(s.en), need: nyoinNeed(s), how: "院や女院の御所の催しに連なり（過ごし方）、縁が目安に届けば、宣下の話が来ることがある（数え19から。女院は数え26から）" };
  }
  if (st === "kugyo" || st === "kizoku" || st === "kanjin") {
    if (m) {
      if (!isOfficial(s)) return null;
      const cap = rankCap(s), name = RANKS[s.rank] + kanSuffix(s);
      if (s.rank >= cap) return { name, next: null };
      return { name, next: KAN_MILE[s.rank + 1] || RANKS[s.rank + 1], metric: "労", cur: roCur(s), need: kanNeed(s), how: "出仕を重ねて労を積む。縁と才が高く、過ごし方で「真面目に出仕」「院の近臣をめざす」を選ぶほど早い。労が目安に届いても、叙位の名簿に入るかは運しだいで、口をきいてくれる人への付け届け（財 " + fmtW(kanFee(s)) + "）がなければ、まず入れない" + (s.birthStatus === "kanjin" && s.rank === 8 ? "（六位から五位への叙爵は、とくに狭き門）" : "") };
    }
    const lv = nyoboLv(s), cap = nyoboCap(s);
    if (lv === 0) return { name: nyoboHome(s), next: "女房（宮仕え）", metric: "縁", cur: Math.floor(s.en), need: nyoboNeed0(s), how: "過ごし方「女房として宮仕えする」を選び、縁が目安に届けば、院や女院の御所から出仕の口がかかることがある（女房装束の支度に財 " + fmtW(nyoboFee(s)) + "）" };
    const name = NAISHI[lv - 1];
    if (lv >= cap) return { name, next: null };
    return { name, next: NAISHI[lv], metric: "労", cur: roCur(s), need: nyoboNeed(s, lv), how: "宮仕えを続けて労を積む（過ごし方「宮仕え」で早く、才が高いほど早い）。労が届いても、席が空くのを待つことになる" };
  }
  if ((st === "gokenin" || st === "gozoku") && !m) {
    const lv = bukefLv(s), gk = st === "gokenin", wife = s.married && s.spouseAlive;
    const gokeHow = "夫に先立たれたら、後家として子が育つまで家と所領を差配する（再婚すれば、夫から譲られた所領は返す＝式目24条）";
    if (lv === 3) return { name: "後家（家を差配）", next: null };
    if (lv === 0) {
      if (s.flags.joryoNo) return { name: wife ? "武家の妻" : "武家の娘", next: wife ? "後家（家を差配）" : null, req: wife ? "夫に先立たれたら" : undefined, how: gokeHow };
      return { name: wife ? "武家の妻" : "武家の娘", next: "所領を譲られる（女子分）", metric: "縁", cur: Math.floor(s.en), need: bukefNeed0(s), how: "父や一族に重んじられ（縁）、目安に届けば、譲り状にあなたの取り分が書かれる（数え17から）" };
    }
    if (lv === 1 && gk) return { name: "女子分の所領を持つ" + (wife ? "妻" : "娘"), next: "女地頭", metric: "才", cur: Math.floor(s.sai), need: 44, how: "所領を自ら治め（過ごし方「家の内を取り仕切る」「和歌と手習い」で才↑）、才が目安に届けば、幕府から地頭職の安堵を受けられる" };
    const name = lv === 2 ? "女地頭" : "女子分の所領を持つ" + (wife ? "妻" : "娘");
    return { name, next: wife ? "後家（家を差配）" : null, req: wife ? "夫に先立たれたら" : undefined, how: wife ? gokeHow : undefined };
  }
  if (st === "kyomin") {
    const lv = kyoLv(s);
    if (kyoTrack(s) === "shoku") {
      if (lv === 0) return { name: "番匠の見習い", next: "番匠", metric: "才", cur: Math.floor(s.sai), need: 28, how: "過ごし方「職人の見習いをする」で才を磨けば、一人前の番匠と認められる" };
      if (lv === 1) return { name: "番匠", next: "大工（大工職）", metric: "才", cur: Math.floor(s.sai), need: 52, how: "才が目安に届けば、番匠を束ねる大工職に補任する話が来る（数え25から）" };
      return { name: "大工（大工職）", next: null };
    }
    const born = s.tier && s.st === s.birthStatus ? s.tier.id : null;
    if (!m && lv === 0) return { name: "町の女", next: "販女", metric: "縁", cur: Math.floor(s.en), need: 12, how: "過ごし方「販女として、町を売り歩く」を選び、得意先（縁）ができれば、一人前の販女になる（財を貯めて見世棚を構える道も）" };
    if (!m && lv === 1 && !s.flags.shop) return { name: "販女", next: "見世棚の主", metric: "財", cur: Math.max(0, s.wealth), need: 5, how: "財が貯まったら「財を使う」から見世棚を構える" };
    if (lv === 0) return { name: born === "poor" ? "その日暮らしの町の民" : "雑役の町の民", next: "見世棚の主", metric: "財", cur: Math.max(0, s.wealth), need: 5, how: "財が貯まったら「財を使う」から見世棚を構える" };
    if (lv === 1 + (m ? 0 : 1)) {
      if (s.flags.kashiNo) return { name: "見世棚の主", next: null };
      return { name: "見世棚の主", next: "借上（金貸し）", metric: "財", cur: Math.max(0, s.wealth), need: 26, how: "財が目安に届き、「財を使う」で銭を貸し付けていれば（利銭）、借上の仲間入りの話が来る（数え22から）" };
    }
    return { name: "借上", next: null };
  }
  if (st === "gyomin") {
    const lv = gyoLv(s);
    if (m) {
      if (lv === 0) return { name: "浦の漁師", next: "舟持ち", metric: "財", cur: Math.max(0, s.wealth), need: 6, how: "財が貯まったら「財を使う」から大きな舟を新調する" };
      if (lv === 1) return { name: "舟持ち", next: "浦の刀禰", metric: "縁", cur: Math.floor(s.en), need: 30, how: "浦の者に頼られ（縁）、目安に届けば、浦を代表する刀禰に立てられる（数え25から）" };
      return { name: "浦の刀禰", next: null };
    }
    if (lv === 0) return { name: "浦の女", next: "販女（魚を売り歩く）", metric: "縁", cur: Math.floor(s.en), need: 12, how: "過ごし方「販女として売り歩く」を選び、得意先（縁）ができれば、一人前の販女になる" };
    if (lv === 1) return { name: "販女", next: "舟持ちの家", metric: "財", cur: Math.max(0, s.wealth), need: 6, how: "財が貯まったら「財を使う」から大きな舟を新調する" };
    return { name: "舟持ちの家", next: null };
  }
  if (st === "kugutsu") {
    const lv = kugLv(s), shira = s.flags.shira || (s.tier && s.tier.id === "shira" && s.st === s.birthStatus);
    const base = m ? "旅の傀儡" : shira ? "白拍子" : "遊女";
    if (lv === 0) return m ? { name: base, next: "宿に家を構える", metric: "財", cur: Math.max(0, s.wealth), need: 6, how: "財が貯まったら「財を使う」から宿に家を構える" }
      : { name: base, next: "名の知れた" + base, metric: "才", cur: Math.floor(s.sai), need: 42, how: "過ごし方「今様と白拍子の舞を磨く」で才を磨けば、名が上がる（財が貯まれば「宿に家を構える」道も）" };
    if (lv === 1) return { name: m ? "宿に居ついた傀儡" : "名の知れた" + base, next: "宿の長者", metric: "財", cur: Math.max(0, s.wealth), need: 60, how: "財が目安に届けば、宿の長者に立てられる話が来ることがある（数え30から）" };
    return { name: "宿の長者", next: null };
  }
  if (st === "hinin") {
    const lv = hininLv(s), y0 = saikaiYear(s);
    const saikai = { name: (lv === 0 ? "宿の外の非人" : "宿の非人"), next: "斎戒を受ける", metric: "徳", cur: Math.floor(s.toku), need: 30, how: s.year < y0 ? "律僧が非人に戒を授けに来るのは、" + y0 + "年ごろから" : "過ごし方「律僧の施しの場に通い、戒を受ける」を選び、徳が目安に届けば、律僧から斎戒を授かる" };
    if (s.flags.saikai) return { name: "斎戒を受けた" + (lv === 0 ? "非人" : "宿の非人"), next: null };
    if (lv === 0) {
      if (s.flags.shukuNo) return saikai;
      return { name: s.tier && s.tier.id === "hama" && s.st === s.birthStatus ? "鎌倉の浜の非人" : "道ばたの非人", next: "宿の非人", metric: "縁", cur: Math.floor(s.en), need: 14, how: "仲間の縁が目安に届けば、清水坂や奈良坂の宿に入る誘いが来る" };
    }
    if (!m) return saikai;
    if (lv >= 5) return { name: "長吏", next: null };
    return { name: HININ_STEPS[lv], next: HININ_STEPS[lv + 1], metric: "﨟", cur: roCur(s), need: hininNeed(lv), how: "宿で年を重ねて﨟を積む（葬送や清掃の仕事を引き受けると早い）。" + (lv === 4 ? "長吏の座が空けば、立てられる話が来る" : "") };
  }
  if (st === "genin") {
    const nm0 = geninMaster(s) === "gokenin" ? "所従" : "下人";
    if (s.flags.freeNo) return { name: nm0, next: null };
    return { name: nm0 + (s.flags.jiei ? "（自営の所帯）" : ""), next: "解き放たれる", metric: "縁", cur: Math.floor(s.en), need: geninNeed(s), how: "主人に尽くし（過ごし方「主人に尽くす」）縁が目安に届けば、解き放ってもよいという話が来る（数え19から）。逃げる道もある" };
  }
  return null;
}

/* ---- 毎年の積み上げと、取り立ての話（runYear から） ---- */
function ladderTick(s) {
  if (!s.alive || s.age < 14 || s.flags.lp) return;
  const st = s.st, m = s.sex === "m", a = s.age;
  if (st === "so") {
    if (!s.flags.sect) return;
    const need = sectNeed(s);
    if (!need) return;
    roAdd(s, sectGain(s));
    if (roCur(s) >= need && !sectGate(s, sectLv(s) + 1) && R() < 0.4) s.flags.lp = "sect";
    return;
  }
  if ((st === "kugyo" || st === "kizoku" || st === "kanjin") && !m) {
    const lv = nyoboLv(s);
    if (lv >= 1 && lv < nyoboCap(s)) {
      roAdd(s, clamp((planIs(s, ["nf_nyobo"]) ? 1.1 : 0.3) + (s.sai - 30) / 120, 0.15, 1.8));
      if (roCur(s) >= nyoboNeed(s, lv) && R() < 0.4) s.flags.lp = "nyobo";
    }
    return;
  }
  if (st === "kouzoku" && !m) { const lv = nyoinLv(s); if (lv < 2 && a >= (lv === 0 && !s.flags.kisaki && !s.kokumo ? 20 : 28) && s.en >= nyoinNeed(s) && R() < (lv === 0 ? 0.025 : 0.01) * (planIs(s, ["nf_gyoji"]) ? 2.4 : 1)) s.flags.lp = "nyoin"; return; }
  if ((st === "gokenin" || st === "gozoku") && !m) {
    const lv = bukefLv(s);
    if (lv === 0 && !s.flags.joryoNo && a >= 16 && s.en >= bukefNeed0(s) && R() < 0.07) s.flags.lp = "joryo";
    else if (lv === 1 && st === "gokenin" && a >= 20 && s.sai >= 44 && R() < 0.12) s.flags.lp = "jojito";
    return;
  }
  if (st === "kyomin") {
    const lv = kyoLv(s);
    if (kyoTrack(s) === "shoku") {
      if (lv === 0 && s.sai >= 28) { s.flags.banjo = 2; riseLog(s, "棟梁から、一人前の番匠と認められました。柱の墨付けを、任されるようになりました。", "立身", "Wikipedia「番匠」（中世に木造建築に関わった建築工。今日の大工の前身）"); }
      else if (lv === 1 && a >= 24 && s.sai >= 52) s.flags.lp = "daiku";
    } else if (lv === 1 + (m ? 0 : 1) && !s.flags.kashiNo && a >= 21 && s.wealth >= 26 && (s.loans || 0) >= 2) s.flags.lp = "kashi";
    else if (!m && lv === 0 && planIs(s, ["p_hisagi"]) && s.en >= 12) { s.flags.hisagi = 1; riseLog(s, "品物を頭に載せて、町を売り歩くようになりました。買ってくれる得意先も、決まってきました。", "立身", "Wikipedia「販女」（行商する女性を総称して販女と呼んだ）／「大原女」（鎌倉時代以降、大原の女が薪や柴を京で売り歩いた）"); }
    return;
  }
  if (st === "gyomin") {
    const lv = gyoLv(s);
    if (m && lv === 1 && a >= 24 && s.en >= 30) s.flags.lp = "tone";
    if (!m && lv === 0 && planIs(s, ["p_hisagi"]) && s.en >= 12) { s.flags.hisagi = 1; riseLog(s, "浜で揚がった魚を桶に入れ、頭に載せて売り歩くようになりました。買ってくれる得意先も、決まってきました。", "立身", "Wikipedia「販女」（行商する女性を総称して販女と呼んだ）／「桂女」（鎌倉時代には桂から来る鮎売りの女性を指し、桶を頭に載せて売り歩いた）"); }
    return;
  }
  if (st === "kugutsu") {
    const lv = kugLv(s);
    if (!m && lv === 0 && s.sai >= 42) s.flags.lp = "mei";
    else if (lv === 1 && a >= 29 && s.wealth >= 60 && R() < 0.045) s.flags.lp = "choja";
    else if (m && lv === 0 && a >= 20 && s.wealth >= 6 && !s.flags.shukuAsked) { s.flags.shukuAsked = 1; s.flags.lp = "shukuie"; }
    return;
  }
  if (st === "hinin") {
    const lv = hininLv(s);
    if (!s.flags.saikai && (lv === 0 && s.flags.shukuNo || (lv >= 1 && !m)) && s.year >= saikaiYear(s) && planIs(s, ["h_ritsu"]) && s.toku >= 30) {
      s.flags.saikai = 1; adj(s, { toku: 3 });
      riseLog(s, "律僧から斎戒を授かりました。施しを受けるだけの身ではなく、戒を保つ仏弟子の一人として数えられます。", "立身", "Wikipedia「叡尊」（1240年、額安寺西宿で最初の文殊供養を行い、近くの非人に斎戒を授けた）");
      return;
    }
    if (lv === 0 && !s.flags.shukuNo && s.en >= 14 && a >= 16 && R() < 0.2) { s.flags.lp = "shuku"; return; }
    if (lv >= 1 && m && lv < 5) {
      roAdd(s, 1 + (planIs(s, ["h_soso"]) ? 0.6 : 0) + s.en / 60);
      if (roCur(s) >= hininNeed(lv) && R() < 0.4) {
        if (lv === 4) { if (R() < 0.15) s.flags.lp = "chori"; }
        else {
          s.flags.hl = lv + 1; s.flags.ro = 0;
          riseLog(s, ["", "", "宿の﨟を重ね、若小法師と呼ばれるようになりました。宿の仕事の割り振りに、口を出せるようになりました。", "長吏法師（小法師）になりました。葬送や警固の仕事で、若い者を率います。", "長吏の下座に連なりました。宿の大事を決める席に、座が与えられます。"][lv + 1], "立身", "Wikipedia「長吏 (賎民)」（本宿では長吏・長吏の下座・長吏法師（小法師）・若小法師という階層と、一﨟・二﨟という﨟次があった）");
        }
      }
    }
    return;
  }
  if (st === "genin" && !s.flags.freeNo && a >= 18 && s.en >= geninNeed(s)) s.flags.lp = "free";
}
// 自営の所帯を構えた所従は、解き放ちの話が少し早く来る（所従の中には、独立した世帯で自営耕作をする者もいた）
function geninNeed(s) { return s.flags.jiei ? 20 : 26; }
function ladderBranch(s, k) {
  if (!s.alive) return null;
  const m = s.sex === "m";
  switch (k) {
    case "kan": return isOfficial(s) && (s.rank === 9 || s.rank === 14) ? chKanRise(s) : null;
    case "nyobo": return !m && nyoboLv(s) >= 1 && nyoboLv(s) < nyoboCap(s) && ["kugyo", "kizoku", "kanjin"].includes(s.st) ? chNyoboRise(s) : null;
    case "nyoin": return s.st === "kouzoku" && !m && nyoinLv(s) < 2 ? chNyoinRise(s) : null;
    case "joryo": return (s.st === "gokenin" || s.st === "gozoku") && !m && bukefLv(s) === 0 ? chJoryo(s) : null;
    case "jojito": return s.st === "gokenin" && !m && bukefLv(s) === 1 ? chJoJito(s) : null;
    case "kashi": return s.st === "kyomin" && kyoLv(s) === 1 + (s.sex === "f" ? 1 : 0) && kyoTrack(s) === "akinai" ? chKashiage(s) : null;
    case "daiku": return s.st === "kyomin" && kyoTrack(s) === "shoku" && kyoLv(s) === 1 ? chDaiku(s) : null;
    case "tone": return s.st === "gyomin" && m && gyoLv(s) === 1 ? chTone(s) : null;
    case "mei": return s.st === "kugutsu" && kugLv(s) === 0 ? chKugMei(s) : null;
    case "choja": return s.st === "kugutsu" && kugLv(s) === 1 ? chChoja(s) : null;
    case "shukuie": return s.st === "kugutsu" && kugLv(s) === 0 ? branch(s, "立身 ― 宿に居つく", "旅の一座の稼ぎで、いくらか蓄えができました。馴染みの宿の長者が、宿に家を構えて居ついてはどうかと言っています。", [
      riseOpt("宿に家を構えて居つく", "財↓ 以後、実入り↑ 宿の長者への道", (st) => { st.flags.shukuIe = 1; st.wealth -= 4; return ["一座を離れ、宿に家を構えました。これからは、旅の客がこちらに来ます。"]; }),
      { label: "旅を続ける", desc: "何も起きない", apply: () => ["旅を続けることにしました。宿に居つけば、宿の長者の顔色をうかがう暮らしです。"] }
    ], "Wikipedia「傀儡子」（平安期には各地を渡り歩いたが、中世以降は土着して農民化したり、神社の散所民になったりした）") : null;
    case "shuku": return s.st === "hinin" && hininLv(s) === 0 ? chShukuIn(s) : null;
    case "chori": return s.st === "hinin" && m && hininLv(s) === 4 ? chChori(s) : null;
    case "free": return s.st === "genin" ? chGeninFree(s) : null;
    case "sect": return s.st === "so" && s.flags.sect && sectNeed(s) ? chSectRise(s) : null;
  }
  return null;
}
// 段ごとの実入り（runYear の経済から）
function ladderIncome(s) {
  let v = 0;
  const f = s.flags;
  if (s.st === "kouzoku" && s.sex === "m") v += [0, 8, 16, 26, 40][f.hon || 0];
  if (s.st === "kouzoku" && s.sex === "f") v += (f.shoen || 0) * 40;
  if (f.kanmu && s.st === "kanjin") v += 3;
  if (f.hisangi) v += 40;
  if (f.nyobo && f.naishi) v += f.naishi * 4;
  if (f.joryo && !f.joJito && (s.st === "gokenin" || s.st === "gozoku")) v += 0.25 * sc(s);
  if (f.gokeHead && (s.st === "gokenin" || s.st === "gozoku")) v += 0.25 * sc(s);
  if (s.st === "kyomin") { if (f.banjo >= 2) v += 0.5; if (f.daiku) v += 2.2; if (f.kashi) v += 2; }
  if (s.st === "gyomin" && f.tone) v += 1.2;
  if (s.st === "gyomin" && f.funanori) v += 0.6;
  if (s.st === "kyomin" && f.kashiTsukai && !f.shop && !f.kashi) v += 0.4;
  if (s.st === "hinin" && f.kawara) v += 0.35;
  if (s.st === "hinin" && f.tennoji) v += 0.15;
  if (s.st === "kugutsu" && f.dengaku) v += 0.4;
  if (s.st === "gyomin" && f.hisagi && s.sex === "f") v += 0.3;
  if (s.st === "kugutsu") { if (f.shukuIe) v += 0.8; if (f.choja) v += 2.2; }
  if (s.st === "hinin") v += [0, 0, 0.1, 0.25, 0.4, 0.9][f.hl || 0];
  if (s.st === "so" && f.sect) v += sectLv(s) * (f.sect === "kenmitsu" ? 0.6 : 0.8) + (f.dan || 0) * 0.8;
  return v;
}
/* ---------------- 宗派の出来事（その年に起きたことへの選択） ---------------- */
// prepareYear から、年と宗派・地域が合えば必ず出す（一生に一度ずつ）
const SECT_YEAR_EV = [
  { id: "jogen", y: 1207, when: (s) => s.flags.sect === "jodo" && ["kyo", "kinai"].includes(s.region), build: (s) => branch(s, "法難 ― 念仏停止", "後鳥羽上皇が専修念仏を禁じました。院の女房が念仏の集まりで出家したことに上皇が怒り、念仏僧の四人が死罪、法然と弟子たちも流罪と決まりました。京の念仏僧に、取り調べの手が伸びています。", [
    { label: "京を離れ、地方で念仏を続ける", desc: "安全 縁↓ 畿内を離れる", apply: (st) => { st.region = pick(["togoku", "saigoku", "kyushu"]); adj(st, { en: -3, toku: 2 }); return ["京を離れ、" + REGION[st.region] + "へ下りました。念仏は、どこでも唱えられます。"]; } },
    { label: "京にとどまり、念仏をやめない", desc: "徳↑↑ 捕らえられるかも", apply: (st) => { adj(st, { toku: 6 }); addRisk(st, 0.04, "念仏停止の取り締まりで", "念仏をやめろと言われて、やめませんでした。"); roAdd(st, 3); return ["京にとどまり、念仏を唱え続けました。戸を閉め、声を落として。"]; } },
    { label: "念仏を捨て、大寺に戻る", desc: "宗派が変わる（顕密）", apply: (st) => { st.flags.sect = "kenmitsu"; st.flags.sl = st.flags.nobleMonk ? 1 : 0; st.flags.ro = 0; adj(st, { toku: -3 }); return ["念仏の門流を離れ、大寺に戻りました。師の顔は、しばらく見られそうにありません。"]; } }
  ], "Wikipedia「承元の法難」「法然」（承元元年＝1207年、4名が死罪、法然と親鸞らが流罪）") },
  { id: "karoku", y: 1227, when: (s) => (s.flags.sect === "jodo" || s.flags.sect === "shinran") && ["kyo", "kinai"].includes(s.region), build: (s) => branch(s, "法難 ― 法然の廟所", "延暦寺の衆徒が、東山にある法然の廟所を襲って壊しました。法然の遺骸を掘り出して鴨川に流すつもりだという噂です。門弟たちは、先に遺骸を掘り出し、嵯峨へ移そうとしています。", [
    { label: "遺骸を嵯峨へ移す一行に加わる", desc: "縁↑↑ 徳↑ 危うい", apply: (st) => { adj(st, { en: 5, toku: 3 }); roAdd(st, 3); addRisk(st, 0.01, "延暦寺の衆徒との争いで", "夜の道で、松明に囲まれました。"); return ["夜陰にまぎれて、法然の遺骸を嵯峨へ運ぶ一行に加わりました。念仏の信者になった東国の武士たちが、警固についてくれました。"]; } },
    { label: "身を隠して、嵐が過ぎるのを待つ", desc: "何も起きない", apply: () => ["身を隠しました。町で黒衣を着ていると、衆徒に破られるそうです。"] }
  ], "Wikipedia「嘉禄の法難」（嘉禄3年＝1227年。延暦寺の僧兵が法然廟所を破壊。信空らが遺骸を嵯峨の二尊院へ移し、宇都宮頼綱ら武士の信者が護衛した）") },
  { id: "zenran", y: 1256, when: (s) => s.flags.sect === "shinran" && ["togoku", "kamakura", "michinoku"].includes(s.region), build: (s) => branch(s, "東国の門徒 ― 善鸞", "東国の門徒のあいだで、親鸞の子・善鸞の説く教えが広まり、門徒が割れています。京の親鸞は、それは自分の教えではないとして、手紙で善鸞と親子の縁を切ったそうです（義絶）。", [
    { label: "親鸞の手紙に従う", desc: "徳↑ 縁↓", apply: (st) => { adj(st, { toku: 3, en: -2 }); return ["親鸞の手紙に従うことにしました。善鸞についた門徒とは、口をきかなくなりました。"]; } },
    { label: "どちらにもつかず、念仏だけを唱える", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["どちらにもつきませんでした。念仏を唱えていれば、そのうち収まると思っています。"]; } }
  ], "Wikipedia「親鸞」（建長8年＝1256年5月29日付の手紙で、東国で異義を説いた善鸞を義絶した）") },
  { id: "matsuba", y: 1260, when: (s) => s.flags.sect === "nichiren" && s.region === "kamakura", build: (s) => branch(s, "法難 ― 松葉ヶ谷", "『立正安国論』が幕府に差し出されてから四十日ほどたった夜、名越の松葉ヶ谷にある日蓮の草庵が、大勢の念仏者に襲われました。", [
    { label: "師を守って、草庵から逃がす", desc: "縁↑↑ 危うい", apply: (st) => { adj(st, { en: 5 }); roAdd(st, 3); addRisk(st, 0.02, "草庵の焼き討ちで", "闇の中で、誰が誰だか分かりませんでした。"); return ["日蓮を守って、草庵から逃がしました。師は、もう鎌倉にはいられないと、下総の門下の館へ移りました。"]; } },
    { label: "身を隠す", desc: "何も起きない", apply: () => ["身を隠しました。翌朝、草庵の焼け跡を見に行きました。"] }
  ], "Wikipedia「日蓮」（文応元年＝1260年8月27日の夜、松葉ヶ谷の草庵が多数の念仏者に襲撃された。日蓮は難を免れ、下総国若宮の富木常忍の館に移った）") },
  { id: "tatsunokuchi", y: 1271, when: (s) => s.flags.sect === "nichiren" && ["kamakura", "togoku"].includes(s.region), build: (s) => branch(s, "法難 ― 龍ノ口", "幕府が、幕府や諸宗を批判したとして日蓮を捕らえ、佐渡へ流すことに決めました。夜には、龍ノ口で首を斬られかけたとも伝わります。鎌倉の門下にも、取り調べが及んでいます。", [
    { label: "教えを捨てず、門下の家々を回る", desc: "徳↑↑ 縁↑ 捕らえられるかも", apply: (st) => { adj(st, { toku: 5, en: 3 }); roAdd(st, 4); addRisk(st, 0.03, "法華の門下への取り締まりで", "牢の中で、題目を唱え続けました。"); return ["教えを捨てず、門下の家々を回って励ましました。師は佐渡から、何通も手紙を書いてよこします。"]; } },
    { label: "しばらく題目を口にしない", desc: "縁↓", apply: (st) => { adj(st, { en: -3 }); return ["しばらく、題目を口にしないことにしました。門下の中にも、離れていく者が少なくありません。"]; } }
  ], "Wikipedia「龍ノ口法難」（文永8年＝1271年9月12日、日蓮は捕縛され佐渡流罪が宣告された。翌日未明に龍ノ口で斬首されかけたとされるが、創作とする説もある）") },
  { id: "eison_kanto", y: 1262, when: (s) => s.st === "so" && ["kamakura", "togoku"].includes(s.region), build: (s) => branch(s, "西大寺の叡尊", "西大寺の叡尊が、北条時頼に招かれて鎌倉に下り、身分の上下を問わず、多くの人に戒を授けています。", [
    { label: "戒を受けに行く", desc: s.flags.sect === "ritsu" ? "持戒↑↑ 徳↑" : "徳↑↑", apply: (st) => { adj(st, { toku: 4 }); if (st.flags.sect === "ritsu") roAdd(st, 4); return ["叡尊から戒を受けました。六十を越えた老僧の声は、思いのほか、よく通りました。"]; } },
    { label: "行かない", desc: "何も起きない", apply: () => ["行きませんでした。律の僧は、戒が多くて窮屈そうです。"] }
  ], "Wikipedia「叡尊」（弘長2年＝1262年、北条時頼に招かれて鎌倉に下り、広く戒を授け律を講じた）") },
  { id: "amakaidan", y: 1249, when: (s) => s.st === "so" && s.sex === "f" && ["kinai", "kyo"].includes(s.region) && s.flags.sect !== "ritsu", build: (s) => branch(s, "法華寺の尼戒壇", "奈良の法華寺に、尼が正式に戒を受けられる戒壇が設けられたそうです。これまで尼は、姿かたちだけ尼になるのが普通でした。", [
    { label: "法華寺へ行き、律の尼として戒を受ける", desc: "宗派が変わる（律）", apply: (st) => { st.flags.sect = "ritsu"; st.flags.sl = 0; st.flags.ro = 4; adj(st, { toku: 4 }); return ["法華寺へ行き、律の尼になりました。戒を守る暮らしは、思っていたより規則だらけです。"]; } },
    { label: "今のまま、勤めを続ける", desc: "何も起きない", apply: () => ["今のまま、勤めを続けることにしました。"] }
  ], "Wikipedia「尼」（叡尊は法華寺の再興に際し、建長元年＝1249年に尼戒壇を設けた）") },
  { id: "ippen_end", y: 1289, when: (s) => s.flags.sect === "ji", build: (s) => branch(s, "一遍の死", "一遍が、摂津の兵庫で亡くなりました。十五年半の遊行の果てでした。一行は散り散りになりかけています。弟子の他阿が、時衆をまとめ直そうとしています。", [
    { label: "他阿に従い、時衆にとどまる", desc: "遊行↑ 縁↑", apply: (st) => { roAdd(st, 4); adj(st, { en: 2 }); return ["他阿に従うことにしました。遊行は、まだ続きます。"]; } },
    { label: "一行を離れ、念仏の聖として一人で歩く", desc: "宗派が変わる（念仏）", apply: (st) => { st.flags.sect = "jodo"; st.flags.sl = 0; st.flags.ro = 2; return ["一行を離れ、一人で念仏を唱えて歩くことにしました。札は、もう配りません。"]; } }
  ], "Wikipedia「一遍」（正応2年＝1289年、摂津兵庫津の観音堂で没し、15年半の遊行を終えた）／「時宗」（一遍の死後、時衆はいったん消滅し、他阿が再結成した）") },
  { id: "nichizo", y: 1294, when: (s) => s.flags.sect === "nichiren" && ["kyo", "kinai"].includes(s.region), build: (s) => branch(s, "京の辻説法", "日蓮の弟子の日像が京に上り、辻に立って法華経を説き始めました。京の大寺は、苦い顔をしています。", [
    { label: "日像とともに辻に立つ", desc: "弘教↑↑ 縁↑ 危うい", apply: (st) => { roAdd(st, 4); adj(st, { en: 3 }); addRisk(st, 0.01, "辻説法の諍いで", "石が、思ったより大きかったのです。"); return ["日像とともに辻に立ちました。帰依する町の者が、少しずつ増えています。"]; } },
    { label: "遠くから見守る", desc: "何も起きない", apply: () => ["遠くから見守ることにしました。"] }
  ], "Wikipedia「日像」（永仁2年＝1294年に上洛して辻説法を行い、のちに妙顕寺を開いた。1307年には延暦寺などの諸大寺から迫害を受けた）") }
];
function sectYearEvent(s) {
  if (s.st !== "so" || s.age < 15) return null;
  const e = SECT_YEAR_EV.find(x => x.y === s.year && !s.flags["sy_" + x.id] && x.when(s));
  if (!e) return null;
  s.flags["sy_" + e.id] = 1;
  return e.build(s);
}
/* ---------------- 地下の官人の家業 ---------------- */
// 家ごとに学問や技を世襲した（明経道の中原・清原、算道の三善・小槻、医道の和気・丹波、暦道の賀茂、陰陽道の安倍）
const KAGYO = {
  "中原": { name: "明経道", work: ["経書の注釈を、一字一字書き写しました。", "儒教の経書を、若い官人に講じました。"] },
  "清原": { name: "明経道", work: ["経書の注釈を、一字一字書き写しました。", "儒教の経書を、若い官人に講じました。"] },
  "三善": { name: "算道", work: ["諸国の荘園の年貢の帳簿を検算しました。毎年、数字の合わない荘園があります。", "鎌倉の問注所にいる一族から、訴訟の文書の書き方を問い合わせる文が届きました。"] },
  "小槻": { name: "算道", work: ["役所の帳簿を検算しました。", "田の面積を測る算術を、若い官人に教えました。"] },
  "和気": { name: "医道", work: ["典薬寮で、薬を調合しました。", "公家の病床に呼ばれ、脈を取りました。加持祈祷の僧と、枕元の場所を取り合いました。"] },
  "丹波": { name: "医道", work: ["典薬寮で、薬を調合しました。", "公家の病床に呼ばれ、脈を取りました。加持祈祷の僧と、枕元の場所を取り合いました。"] },
  "賀茂": { name: "暦道", work: ["来年の暦を作りました。日ごとの吉凶の書き込みに、公家たちは一喜一憂します。", "日食の日取りを計算しました。外れたら、大ごとです。"] },
  "安倍": { name: "陰陽道", work: ["公家に呼ばれ、物忌みの日取りを占いました。", "方角の吉凶を占い、方違えの行き先を勧めました。"] }
};
function menotoName(s) { return s.menoto ? nameOf(s.menoto.childNm, s.age, s.menoto.childSex) : ""; }
function kagyoOf(s) { return s.nm && KAGYO[s.nm.uji] ? KAGYO[s.nm.uji] : null; }
// 下人の主人の種類（生まれの暮らし向き。ほかの身分から下人になった人は、地方豪族の家）
// 下人の主人の種類（生まれの暮らし向き。ほかの身分から下人になった人は、名主の家）
function geninMaster(s) { return s.birthStatus === "genin" && s.tier ? s.tier.id : "myoshu"; }
function isNobleOrKanjin(s) { return (isNoble(s) || s.st === "kanjin") && s.age >= 14; }
// 勧進帳：寄進（投げ銭）してくださった方の名。画面側から setKanjin で渡す
let KANJIN = [];
function setKanjin(list) { KANJIN = (Array.isArray(list) ? list : []).filter(x => typeof x === "string" && x.trim()).map(x => x.trim().slice(0, 20)); }
function kanjinNote() { return KANJIN.length && R() < 0.6 ? "勧進帳には、「" + pick(KANJIN) + "」の名も記されていました。" : ""; }
function ev(title, lead, options, src) { return { title, lead, options, src }; }
function merchant(y) { return "宋の商人"; }
const SMALL = [
  // ---- 財が貯まった家に来るもの（後日談につながる） ----
  { id: "mushin", when: (s) => s.age >= 22 && richOver(s) >= 1.4 && !isNoble(s) && !["so", "genin", "hinin"].includes(s.st), build: (s) => ev("親類の無心", "遠い親類が訪ねてきて、暮らしに困っているので財を少し貸してほしいと言います。あなたの家の暮らし向きがよいと、どこからか聞いたようです。", [
    { label: "貸す", desc: "財↓ 縁↑ 返ってくるかは分からない", apply: (st) => { const c = Math.round(Math.max(0.5 * sc(st), st.wealth * 0.15) * 10) / 10; st.wealth -= c; adj(st, { en: 3 }); return ["財 " + fmtW(c) + " を貸しました。証文は書きませんでした。親類ですから。"]; } },
    { label: "断る", desc: "縁↓", apply: (st) => { adj(st, { en: -3 }); return ["断りました。親類は、来たときより早足で帰っていきました。"]; } }
  ]) },
  { id: "kanjinhijiri", when: (s) => s.age >= 22 && richOver(s) >= 1.3 && !["genin", "hinin"].includes(s.st), build: (s) => ev("勧進の聖", "橋の架け替えと寺の修理のために、勧進の聖が寄進を集めに来ました。差し出された勧進帳には、近所の家の名と額が並んでいます。", [
    { label: "多めに寄進する", desc: "財↓↓ 徳↑↑ 縁↑", apply: (st) => { const c = Math.round(Math.max(1 * sc(st), st.wealth * 0.12) * 10) / 10; st.wealth -= c; adj(st, { toku: 6, en: 2 }); return ["財 " + fmtW(c) + " を寄進しました。勧進帳の、近所の家々より少し上の行に、あなたの名が書かれました。" + kanjinNote()]; } },
    { label: "人並みに寄進する", desc: "財↓ 徳↑", apply: (st) => { const c = Math.round(0.4 * sc(st) * 10) / 10; st.wealth -= c; adj(st, { toku: 2 }); return ["財 " + fmtW(c) + " を寄進しました。人並みです。"]; } },
    { label: "断る", desc: "徳↓", apply: (st) => { adj(st, { toku: -3 }); return ["断りました。聖は、勧進帳のあなたの家の名の横に、何か小さく書き込んでいきました。"]; } }
  ], "Wikipedia「勧進」（中世には、橋や道路の修理から寺の建設・修造まで、本来は朝廷や国衙が行うべき事業も勧進によってなされた。勧進帳を携えて諸国を回り、寄付を募った）") },
  // ---- 時代の小さな出来事（生まれ・土地・年で絞る） ----
  { id: "chogen", when: (s) => s.year >= 1185 && s.year <= 1203 && ["kinai", "kyo", "saigoku"].includes(s.region) && s.age >= 15 && !["genin", "so"].includes(s.st) && richOver(s) < 1.3, build: (s) => ev("東大寺の勧進", "焼け落ちた東大寺の大仏と大仏殿を造り直すため、勧進の聖たちが国々を回っています。大勧進の重源という老僧の弟子だそうです。米一升でも、銭一枚でもよいと言います。", [
    { label: "米を一升、差し出す", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -0.1 * Math.max(1, sc(st)), toku: 3 }); return ["米を一升、差し出しました。聖は、あなたの名を帳面に書きつけ、大仏の手のひらのどこかに、あなたの一升も入るのだと言いました。"]; } },
    { label: "手を合わせるだけにする", desc: "何も起きない", apply: () => ["手を合わせるだけにしました。聖は、それでもよいと言って、次の家へ行きました。"] }
  ], "Wikipedia「重源」（東大寺大勧進職として、源平の争乱で焼失した東大寺の復興を果たした。文治元年＝1185年に大仏の開眼供養、建久6年＝1195年に大仏殿を再建、建仁3年＝1203年に総供養）") },
  { id: "koyahijiri", when: (s) => s.age >= 20 && !["genin", "so"].includes(s.st) && !isNoble(s) && ((s.kin || []).some(k => !k.alive && (k.rel === "父" || k.rel === "母")) || s.children.some(c => !c.alive) || (s.married && !s.spouseAlive)), build: (s) => ev("高野聖", "高野山から来たという聖が、村を回っています。亡くなった人の骨を高野山に納めて、供養してやろうと言います。", [
    { label: "骨の一部を託す", desc: "財↓ 徳↑↑", apply: (st) => { adj(st, { w: -0.3 * Math.max(1, sc(st)), toku: 4 }); return ["骨の一部を、布に包んで託しました。聖は、念仏を唱えながら、背中の笈にしまいました。高野山がどこにあるのか、あなたはよく知りません。"]; } },
    { label: "村の寺の墓で十分だと断る", desc: "何も起きない", apply: () => ["断りました。墓は、家から見える所にあるほうがよいと思います。"] }
  ], "Wikipedia「高野聖」（中世に高野山から諸地方に出向き、勧進のために勧化・唱導・納骨などを行った。教義は念仏を中心としたものだった）") },
  { id: "itabi", once: true, when: (s) => (isBuke(s) || (s.st === "nomin" && (s.flags.myoshu || (s.tier && s.tier.id === "myoshu")))) && ["togoku", "kamakura"].includes(s.region) && s.age >= 25 && (s.kin || []).some(k => !k.alive && (k.rel === "父" || k.rel === "母")), build: (s) => ev("板碑", "亡き親の供養のために、石の卒塔婆（板碑）を建てないかと、寺の僧に勧められました。秩父の青い石を板に割って、梵字と親の名を刻むのだそうです。", [
    { label: "青石の板碑を建てる", desc: "財↓↓ 徳↑↑ 縁↑", apply: (st) => { adj(st, { w: -1 * Math.max(1, sc(st)), toku: 5, en: 1 }); return ["青石の板碑を建てました。梵字の下に、親の名と今日の日付が刻まれています。百年たっても、石は残ります。"]; } },
    { label: "木の卒塔婆で供養する", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["木の卒塔婆を立てて供養しました。木は、いずれ朽ちます。親も、それで構わないと言いそうです。"]; } }
  ], "Wikipedia「板碑」（中世の供養塔。武蔵型板碑は秩父産の緑色片岩を加工して造られ、青石塔婆とも呼ばれる。設立時期は鎌倉時代から室町時代前期に集中し、分布は鎌倉武士の本貫地とその所領に限られる）") },
  { id: "inuoumono", when: (s) => isBuke(s) && s.sex === "m" && s.age >= 15 && s.age < 50 && s.year >= 1200 && ["kamakura", "togoku", "kyo"].includes(s.region), build: (s) => ev("犬追物", "馬場で、犬追物の催しがあります。放たれた犬を、馬の上から蟇目の矢で射る武芸です。射手が足りないそうです。", [
    { label: "射手として出る", desc: "縁↑ 落馬すれば体↓", apply: (st) => { if (R() < 0.2) { adj(st, { hp: -5, en: 1 }); return ["射手として出ましたが、犬を追って馬を返したところで落馬しました。犬は、あなたを振り返りもしませんでした。"]; } adj(st, { en: 3 }); return ["射手として出て、三度、犬を射当てました。検見の役の者が、あなたの名を読み上げました。"]; } },
    { label: "見物にまわる", desc: "何も起きない", apply: () => ["見物にまわりました。落馬した者を指さして笑い、あとで自分も笑われないように気をつけようと思いました。"] }
  ], "Wikipedia「犬追物」（鎌倉時代から始まったとされる弓術の作法・鍛錬法。流鏑馬・笠懸と並ぶ騎射三物の一つ）") },
  { id: "seiji", when: (s) => s.age >= 18 && richOver(s) >= 1 && ["kyo", "kamakura", "kyushu", "kinai"].includes(s.region) && !["genin", "hinin", "so"].includes(s.st), build: (s) => ev("宋の青磁", "博多から上ってきた商人が、宋の青磁の碗を並べています。雨上がりの空のような色です。値は、なかなかのものです。", [
    { label: "買う", desc: "財↓ 縁↑", apply: (st) => { const c = Math.round(Math.max(0.8 * sc(st), Math.max(0, st.wealth) * 0.05) * 10) / 10; st.wealth -= c; adj(st, { en: 2 }); return ["青磁の碗を買いました（財 −" + fmtW(c) + "）。客が来るたびに出してみせますが、使うのは怖くて、まだ一度も使っていません。"]; } },
    { label: "見るだけにする", desc: "何も起きない", apply: () => ["見るだけにしました。商人は、見るだけの客には慣れているようでした。"] }
  ], "Wikipedia「日宋貿易」（宋からは陶磁器・絹織物・書籍・銅銭などが入った。博多には鎌倉時代に多くの宋人が住み、国際都市となった）") },
  // ---- 公家・地下の官人 ----
  { id: "katatagae", when: (s) => isNobleOrKanjin(s), build: (s) => ev("方違え", "明日は出かける用があるのに、陰陽師によれば、その方角が塞がっています。", [
    { label: "方違えをする", desc: "縁↓ 何も起きない", apply: (st) => { adj(st, { en: -1 }); return ["前の晩、知り合いの家に泊まって方角を変えました。もてなしは何もありませんでした。"]; } },
    { label: "構わず出かける", desc: "縁↑ 体↓かも", apply: (st) => { adj(st, { en: 2 }); if (R() < 0.35) { adj(st, { hp: -4 }); return ["構わず出かけました。その夜、熱が出ました。周りは「それ見たことか」という顔をしています。"]; } return ["構わず出かけました。特に何も起きませんでした。"]; } }
  ], "Wikipedia「方違え」") },
  { id: "koshin", when: (s) => isNobleOrKanjin(s), build: (s) => ev("庚申の夜", "今夜は庚申の夜です。眠ると、体の中の虫が天に昇って、あなたの罪を告げ口するといいます。", [
    { label: "眠らずに語り明かす", desc: "縁↑ 体↓", apply: (st) => { adj(st, { en: 2, hp: -1 }); return ["皆で双六を打ち、歌を詠み、夜を明かしました。"]; } },
    { label: "眠る", desc: "徳↓", apply: (st) => { adj(st, { toku: -1 }); return ["眠りました。虫が何を告げ口したかは、分かりません。"]; } }
  ], "Wikipedia「庚申信仰」") },
  { id: "kaerusa", when: (s) => isNobleOrKanjin(s) && s.age >= 14 && s.age < 45, build: (s) => ev("文が届く", (s.sex === "f" ? "見知らぬ男から" : "以前から気になっている人から") + "、歌を書いた文が届きました。", [
    { label: "歌を返す", desc: "才しだいで縁↑", apply: (st) => { if (st.sai + R() * 40 > 45) { adj(st, { en: 3 }); return ["気の利いた歌を返しました。相手からまた文が来ました。"]; } adj(st, { en: -1 }); return ["歌を返しましたが、返事は来ませんでした。歌が、少しまずかったようです。"]; } },
    { label: "返さない", desc: "何も起きない", apply: () => ["返しませんでした。"] }
  ]) },
  { id: "utakai", when: (s) => (isNoble(s) || s.st === "kanjin") && s.age >= 16, build: (s) => ev("歌会の題", "院の御所の歌会に招かれました。題は「海辺の月」です。" + (s.year >= 1205 ? "新古今の撰者たちも顔を出すそうです。" : ""), [
    { label: "古歌の言葉を巧みに借りて詠む（本歌取り）", desc: "才しだいで縁↑↑", apply: (st) => { if (st.sai + R() * 50 > 55) { adj(st, { en: 5, sai: 1 }); return ["古い名歌の言葉を借りて、新しい景色を詠みました。院がうなずいたように見えました。"]; } adj(st, { en: -2 }); return ["古歌の言葉を借りすぎて、ただの盗みだと笑われました。"]; } },
    { label: "見たままを素直に詠む", desc: "縁↑", apply: (st) => { adj(st, { en: 1 }); return ["見たままを詠みました。無難でした。無難は、歌会ではほめ言葉ではありません。"]; } },
    { label: "病と称して欠席する", desc: "体↑ 縁↓", apply: (st) => { adj(st, { hp: 1, en: -2 }); return ["欠席しました。翌日、あなた抜きでも歌会は盛り上がったと聞きました。"]; } }
  ], "Wikipedia「新古今和歌集」（後鳥羽院の勅命。元久2年＝1205年竟宴）") },
  { id: "kumano", when: (s) => (isNoble(s) || s.st === "kanjin" || s.st === "gokenin" || s.st === "so") && s.age >= 18 && s.age < 65, build: (s) => ev("熊野詣で", "熊野へ参詣する一行に加わらないかと誘われました。山道の続く、険しい旅です。院も、熊野へ参られます。", [
    { label: "参詣する", desc: "徳↑↑ 財↓ 体↓ 道中が危ない", apply: (st) => { adj(st, { toku: 8, w: -1 * sc(st), hp: -4 }); addRisk(st, 0.01, "熊野詣での山道で", "雲取越えの坂でした。"); return ["熊野の三つの社に参りました。帰り道、足の豆が一つ増えるたびに、罪が一つ減った気がしました。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。熊野の神は、来なかった人のことは気にしていないはずです。"] }
  ], "Wikipedia「熊野詣」／「法然」「明月記」（後鳥羽上皇の熊野詣）") },
  { id: "ryoke", when: (s) => isNoble(s) && s.age >= 20, build: (s) => ev("家領の地頭", "家領の荘園の地頭が、もう三年も年貢を送ってきません。", [
    { label: "鎌倉に訴える使いを送る", desc: "財↓ 勝てば財↑", apply: (st) => { adj(st, { w: -0.4 * sc(st) }); if (R() < 0.4) { adj(st, { w: 1.5 * sc(st) }); return ["鎌倉に訴え、地頭に年貢を納めよとの命令が出ました。納めるかどうかは、地頭しだいです。今回は、納めてきました。"]; } return ["鎌倉に訴えましたが、審理は進みませんでした。使いの旅費だけがかかりました。"]; } },
    { label: "年貢の額を決めて、地頭に任せる（地頭請）", desc: "財↑少し 毎年決まった額が届く", apply: (st) => { st.flags.jitouke = 1; adj(st, { w: 0.5 * sc(st) }); return ["決まった額だけ納めてもらう約束で、荘園の差配を地頭に任せました。豊作の年も凶作の年も、届く額は同じです。届けば、ですが。"]; }, src: "Wikipedia「地頭請」" },
    { label: "田を地頭と半分に分ける（下地中分）", desc: "半分は確実に自分のものに", apply: (st) => { adj(st, { w: 0.8 * sc(st) }); return ["荘園の田を、地頭と分けました。半分を失いましたが、残りの半分には、もう地頭は口を出しません。"]; }, src: "Wikipedia「下地中分」" }
  ], "Wikipedia「地頭」（荘園領主との対立）") },
  { id: "kamakuratabi", once: true, when: (s) => (isNoble(s) || s.st === "kanjin") && s.age >= 25 && s.age < 65 && s.year >= 1221, build: (s) => ev("鎌倉への訴え", "一族の所領争いが、京では片づかなくなりました。鎌倉に下って、幕府に訴えるしかなさそうです。", [
    { label: "東海道を下り、鎌倉で訴える", desc: "財↓ 体↓ 勝てば財↑", apply: (st) => { adj(st, { w: -0.8 * sc(st), hp: -4 }); addRisk(st, 0.01, "鎌倉へ下る道中で", "足柄の峠でした。"); if (R() < 0.45) { adj(st, { w: 2 * sc(st), en: 3 }); return ["十日あまりかけて鎌倉に下り、問注所に訴え出ました。勝ちました。帰りの東海道の景色が、行きよりきれいに見えました。"]; } return ["鎌倉に下り、何か月も待ちましたが、裁きは出ませんでした。鎌倉の月を見ながら、歌ばかり詠みました。"]; }, src: "Wikipedia「十六夜日記」（阿仏尼が播磨国細川荘をめぐる所領紛争を鎌倉に訴えた）／「海道記」" },
    { label: "代わりの者を下す", desc: "財↓", apply: (st) => { adj(st, { w: -0.4 * sc(st) }); return ["家人を代わりに鎌倉へ下しました。報告は、届くたびに長くなります。"]; } }
  ]) },
  { id: "kemari", when: (s) => isNobleOrKanjin(s) && s.sex === "m" && s.age < 55, build: (s) => ev("蹴鞠の会", "蹴鞠の会に誘われました。院のお好みの遊びです。", [
    { label: "加わる", desc: "縁↑ 体↑", apply: (st) => { adj(st, { en: 2, hp: 1 }); return [R() < 0.5 ? "鞠を三度続けて蹴り上げ、皆にほめられました。" : "鞠を落とし、皆に気を遣われました。"]; } },
    { label: "見物する", desc: "何も起きない", apply: () => ["見物していました。見物も、なかなか忙しいものです。"] }
  ]) },
  { id: "nyobonikki", when: (s) => (s.st === "kizoku" || s.st === "kanjin") && s.sex === "f" && s.flags.nyobo && s.age >= 18, build: (s) => ev("女房の日記", "宮仕えの日々のことを、書き残しておきたいと思うようになりました。", [
    { label: "日記を書く", desc: "才↑↑", apply: (st) => { adj(st, { sai: 3 }); return ["日記を書き始めました。主人の院の悪口は、書かないようにしました。少しだけ書きました。"]; } },
    { label: "書かない", desc: "何も起きない", apply: () => ["書きませんでした。後の世の人は、あなたのことを知らないままです。"] }
  ]) },
  // ---- 御家人・武士 ----
  { id: "yabusame", when: (s) => s.st === "gokenin" && s.sex === "m" && s.age >= 15 && s.age < 45 && (s.region === "kamakura" || s.region === "togoku"), build: (s) => ev("流鏑馬の射手", "鶴岡八幡宮の放生会で、流鏑馬の射手に選ばれました。外せば、一族の恥です。", [
    { label: "引き受ける", desc: "腕しだいで縁↑↑", apply: (st) => { if (st.hp + R() * 60 > 70) { adj(st, { en: 8 }); return ["三つの的を、すべて射抜きました。見物の人垣がどよめきました。将軍から、お言葉がありました。"]; } adj(st, { en: -4 }); return ["二つ目の的を外しました。一族の長老が、その夜は口をききませんでした。"]; } },
    { label: "病と称して辞退する", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["辞退しました。代わりの射手は、三つとも当てました。"]; } }
  ], "Wikipedia「流鏑馬」（鶴岡八幡宮の放生会で奉納された）") },
  { id: "sakai", when: (s) => isBuke(s) && s.sex === "m" && s.age >= 18 && (s.flags.shoryo > 0 || s.st === "gozoku"), build: (s) => ev("所領の境", "隣の郷の武士が、境の杭を夜のうちに動かしたようです。", [
    { label: "郎従を連れて、杭を戻しに行く", desc: "縁↑ 斬り合いになるかも", apply: (st) => { adj(st, { en: 2 }); addRisk(st, 0.03, "境の争いで討たれて", "境の杭一本のための戦いでした。"); return ["郎従を連れて、杭を元の場所に打ち直しました。向こうの郎従も、こちらを見ていました。"]; } },
    { label: "幕府に訴える", desc: "財↓ 時間がかかる", apply: (st) => { adj(st, { w: -0.5 * sc(st), sai: 1 }); return ["幕府に訴えることにしました。相手も訴えてきました。証文の束が、毎年増えていきます。"]; }, src: "Wikipedia「問注所」" },
    { label: "和与（話し合い）で収める", desc: "縁↑ 少し譲る", apply: (st) => { adj(st, { en: 2, w: -0.3 * sc(st) }); return ["話し合って、少し譲りました。和与の状を取り交わしました。"]; }, src: "Wikipedia「和与」" }
  ]) },
  { id: "eboshigo", when: (s) => isBuke(s) && s.sex === "m" && s.age >= 35 && s.en >= 35, build: (s) => ev("烏帽子親の頼み", "近くの家の若者が、元服の烏帽子親になってほしいと言ってきました。", [
    { label: "引き受け、名に一字を与える", desc: "縁↑↑ 財↓", apply: (st) => { adj(st, { en: 6, w: -0.3 * sc(st) }); return ["引き受けました。若者は、あなたの名の一字をもらって名乗ることになりました。烏帽子子は、一生あなたの味方になる、はずです。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。若者は、別の家に頼みに行きました。"] }
  ], "Wikipedia「烏帽子親」") },
  { id: "shichiire", when: (s) => (s.st === "gokenin" || s.st === "gozoku") && s.age >= 20 && s.wealth < 2 * sc(s) && !(s.flags.shichi > 0), build: (s) => ev("借上の誘い", "番役と公事の費えで、蔵が空です。借上が、所領を質に入れれば銭を貸すと言ってきました。", [
    { label: "所領を質に入れて借りる", desc: "今は財↑↑ 毎年利息 返せなければ所領を失う", apply: (st) => { st.flags.shichi = 6 * sc(st); st.wealth += 6 * sc(st); return ["所領の証文を質に入れて、銭を借りました。"]; } },
    { label: "断る", desc: "体↓ 暮らしを切り詰める", apply: (st) => { adj(st, { hp: -3, en: -1 }); return ["断りました。郎従の数を減らしました。"]; } }
  ], "Wikipedia「借上 (中世)」／「永仁の徳政令」（御家人所領の質入れ・売買）") },
  { id: "shoshi", when: (s) => s.st === "gokenin" && s.sex === "m" && s.age >= 25 && s.flags.soryoNow, build: (s) => ev("庶子の願い", "弟の一人が、惣領のあなたを通さず、自分で幕府に番役を務めたいと言っています。", [
    { label: "認める", desc: "縁↑ 一族のまとまりが緩む", apply: (st) => { adj(st, { en: 2 }); return ["認めました。弟は、自分で鎌倉に出仕するようになりました。一族の祭りには、来なくなりました。"]; } },
    { label: "惣領として許さない", desc: "縁↓ 弟と揉める", apply: (st) => { adj(st, { en: -2 }); return ["許しませんでした。弟は、北条の御内人になる道を探し始めたようです。"]; } }
  ], "Wikipedia「惣領制」（庶子が惣領から独立を図り、幕府に申し出たり御内人になったりした）") },
  { id: "akutosasoi", when: (s) => (s.st === "gozoku" || s.st === "gokenin") && s.sex === "m" && s.year >= 1270 && s.year <= 1332 && (s.region === "kinai" || s.region === "saigoku") && s.age >= 18 && s.age < 55, build: (s) => ev("悪党の誘い", "近くの荘官の一族が、荘園領主の寺に年貢を渡すのをやめ、倉を押さえようとしています。あなたにも、加われと言ってきました。", [
    { label: "加わる", desc: "財↑↑ 徳↓ 六波羅ににらまれる", apply: (st) => { st.flags.akuto = 1; adj(st, { w: 2 * sc(st), toku: -3 }); addRisk(st, 0.05, "悪党として討たれて", "六波羅の使節が、守護の兵を連れて来ました。"); return ["加わりました。今日から、領主の側の帳面では、あなたも悪党です。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。翌年、その一族は六波羅に攻められました。翌々年、また同じことを始めました。"] }
  ], "Wikipedia「悪党」（伊賀国黒田荘の大江氏は六波羅に鎮圧されたが、代わった一族もまた荘園領主と対立した）") },
  { id: "keigo", when: (s) => (s.st === "gokenin" || s.st === "gozoku") && s.region === "kyushu" && s.year >= 1276 && s.year <= 1300 && s.age >= 18, build: (s) => ev("石築地の割り当て", "博多の浜に築く石築地の、あなたの家の受け持ちの長さが決まりました。田の広さに応じて割り当てられています。", [
    { label: "下人と百姓を連れて、自ら石を積む", desc: "体↓ 縁↑", apply: (st) => { adj(st, { hp: -4, en: 3 }); return ["石を運び、積みました。蒙古が来たとき、この石の上に立つのは、たぶんあなたです。"]; } },
    { label: "銭を払って人を雇う", desc: "財↓", apply: (st) => { adj(st, { w: -1 * sc(st) }); return ["人を雇って積ませました。出来栄えを見に行ったら、隣の家の受け持ちより少し低かったです。"]; } }
  ], "Wikipedia「元寇防塁」（田1反あたり1寸の割合で石築地役が賦課された）") },
  { id: "uma", when: (s) => isBuke(s) && s.sex === "m" && s.age >= 18, build: (s) => ev("馬の値", "あなたの馬を、いい値で買いたいという者が来ました。番役が近いのですが、銭も足りません。", [
    { label: "売る", desc: "財↑ 番役は歩き", apply: (st) => { adj(st, { w: 1 * sc(st), en: -1 }); st.flags.goodHorse = 0; return ["馬を売りました。番役には、借りた馬で出ることになりました。"]; } },
    { label: "売らない", desc: "何も起きない", apply: () => ["売りませんでした。馬は、あなたより大事に扱われています。"] }
  ]) },
  { id: "joryo", once: true, when: (s) => (s.st === "gokenin" || s.st === "gozoku") && s.sex === "f" && s.age >= 20 && s.married && s.spouseAlive, build: (s) => ev("譲り状", "夫が、自分の譲り状に、あなたへの所領を書き入れるかどうか迷っています。", [
    { label: "後家分として、所領を書き入れてもらう", desc: "夫に先立たれたとき財↑", apply: (st) => { st.flags.goke = 1; adj(st, { en: 1 }); return ["夫は、あなたに後家分の所領を譲ると書きました。式目によれば、再婚すれば返さなければなりません。"]; }, src: "御成敗式目24条（夫の所領を譲られた後家が再嫁した場合）／Wikipedia「一期分」" },
    { label: "子どもたちに回してもらう", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["子どもたちに回してもらいました。子どもたちは、たぶん感謝していません。"]; } }
  ]) },
  // ---- 百姓・漁民 ----
  { id: "mizu", when: (s) => s.st === "nomin", build: (s) => ev("水争い", "日照りが続き、隣の家と田の水をめぐって揉めています。", [
    { label: "水を譲る", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 4, w: -0.5 * sc(st) }); return ["水を譲りました。隣の家の稲はよく育ちました。あなたの稲は、それなりでした。"]; } },
    { label: "夜中にこっそり水を引く", desc: "財↑ 縁↓ 喧嘩になるかも", apply: (st) => { adj(st, { w: 0.6 * sc(st), en: -4 }); if (R() < 0.3) { adj(st, { hp: -8 }); return ["水を引きました。翌朝ばれて、鍬を持った隣人と殴り合いになりました。"]; } return ["こっそり水を引きました。ばれませんでした。今のところは。"]; } },
    { label: "名主に裁いてもらう", desc: "結果は名主しだい", apply: (st) => { if (R() < 0.5) { adj(st, { en: 1, w: 0.3 * sc(st) }); return ["名主は、あなたの言い分を認めました。日ごろの付け届けのおかげです。"]; } adj(st, { w: -0.3 * sc(st) }); return ["名主は、隣の家の言い分を認めました。隣の家の付け届けのほうが多かったようです。"]; } }
  ]) },
  { id: "kenchu", when: (s) => s.st === "nomin" && !(s.flags.guard > 0), build: (s) => ev("検注", "荘園領主の使いが、田の広さを調べ直しに来ました（検注）。", [
    { label: "酒と贈り物でもてなす", desc: "財↓ 田の記録が甘くなるかも", apply: (st) => { adj(st, { w: -0.6 * sc(st) }); if (R() < 0.7) { adj(st, { w: 0.9 * sc(st) }); return ["もてなしました。田の広さは、なぜか少なめに記録されました。"]; } return ["もてなしました。検注使は、もてなしと田の両方をきっちり受け取っていきました。"]; } },
    { label: "正直に申告する", desc: "財↓ 何も起きない", apply: (st) => { adj(st, { w: -0.5 * sc(st), toku: 1 }); return ["正直に申告しました。正直者は、きっちり年貢をかけられました。"]; } },
    { label: "一部の田を隠す", desc: "うまくいけば財↑ ばれたら大変", apply: (st) => { if (R() < 0.6) { adj(st, { w: 0.8 * sc(st) }); return ["田を隠し通しました。隠した田の米は、格別の味がしました。"]; } adj(st, { w: -1.5 * sc(st), hp: -8 }); return ["ばれました。罰として、隠した田の米を倍にして取られました。"]; } }
  ], "Wikipedia「検注」（国司や荘園領主による土地調査。住民側は隠田の発覚を恐れ、検注使一行の飲食・宿泊の面倒も見た）") },
  { id: "daikan", when: (s) => (s.st === "nomin" || s.st === "gyomin") && !isCity(s) && s.age >= 16, build: (s) => ev("地頭の代官", "地頭の代官が、館の普請に人を出せと言ってきました。田植えの真っ最中です。", [
    { label: "言われたとおり出る", desc: "体↓ 財↓", apply: (st) => { adj(st, { hp: -4, w: -0.3 * sc(st) }); return ["普請に出ました。田植えは、家族が夜までかかってやりました。"]; } },
    { label: "荘園領主の預所に訴える", desc: "縁↑ 代官ににらまれる", apply: (st) => { if (R() < 0.45) { adj(st, { en: 2 }); return ["預所が代官に掛け合い、普請は田植えのあとになりました。"]; } adj(st, { hp: -5, en: -1 }); return ["預所は、聞いてくれませんでした。代官には、ばれました。"]; } },
    { label: "仮病を使う", desc: "見つかれば…", apply: (st) => { if (R() < 0.5) return ["寝込んだふりをしました。代官の使いは、咳の音を聞いて帰っていきました。"]; adj(st, { hp: -6 }); return ["仮病がばれ、館の前で打たれました。"]; } }
  ], "Wikipedia「阿氐河荘」「地頭」（地頭が百姓を強引に徴発した）") },
  { id: "nimosaku", once: true, when: (s) => s.st === "nomin" && ["kinai", "saigoku", "kyushu"].includes(s.region) && s.age >= 18, build: (s) => ev("裏作の麦", "近ごろ、稲を刈ったあとの田に麦をまく家が増えています。", [
    { label: "麦をまいてみる", desc: "以後ずっと財↑ 体↓", apply: (st) => { st.flags.mugi = 1; adj(st, { hp: -2 }); return ["稲を刈ったあとの田に、麦をまきました。春の端境期に、食べるものが少し増えます。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。田を休ませないと、土が痩せると年寄りが言うので。"] }
  ], "Wikipedia「二毛作」（鎌倉時代に畿内・西日本で稲と麦の二毛作が普及）") },
  { id: "ichi", block: ["war"], when: (s) => ["nomin", "gyomin", "gozoku"].includes(s.st) && !isCity(s) && s.age >= 15, build: (s) => ev("市の日", "月に三度の市が立つ日です。売るものを持っていくか、買い物をするか。", [
    { label: "作ったものを売る", desc: "財↑", apply: (st) => { adj(st, { w: 0.4 * sc(st) }); return ["布と干し柿を売って、宋の銭に換えました。銭の穴に紐を通して、腰に下げて帰りました。"]; } },
    { label: "鍋や針を買う", desc: "財↓ 体↑", apply: (st) => { adj(st, { w: -0.3 * sc(st), hp: 2 }); return ["鉄の鍋を買いました。煮炊きが、少し楽になりました。"]; } },
    { label: "見物だけして帰る", desc: "何も起きない", apply: () => ["見物だけして帰りました。市には、見たことのない品がたくさんありました。"] }
  ], "Wikipedia「定期市」（三斎市）／「宋銭」") },
  { id: "kanbyo", w: 0.35, when: (s) => !isNoble(s) && s.st !== "genin", build: (s) => ev("隣家の病人", "隣の家で、ひどい熱の病人が出ました。看病の手が足りないようです。", [
    { label: "看病する", desc: "徳↑↑ 縁↑ うつるかも", apply: (st) => { adj(st, { toku: 6, en: 4 }); addRisk(st, 0.04, "看病でうつった熱病", "隣の家の病人は、助かりました。"); return ["看病しました。"]; } },
    { label: "穢れを避けて近づかない", desc: "徳↓", apply: (st) => { adj(st, { toku: -3, en: -2 }); return ["近づきませんでした。死の穢れに触れると、しばらく忌み慎まねばなりません。賢い判断ですが、近所の目は冷たくなりました。"]; } }
  ], "『延喜式』巻3 臨時祭式（触穢の規定）") },
  { id: "tabiso", w: 0.5, when: (s) => s.st !== "genin" && s.st !== "kouzoku" && s.st !== "kugyo" && s.st !== "so", build: (s) => ev("旅の僧", "日暮れどき、粗末な身なりの僧が一夜の宿と食べ物を求めてきました。", [
    { label: "泊めて食べさせる", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 5, w: -0.2 }); return ["泊めてあげました。乞食の僧を打った男が罰を受ける話は、昔からいくつもあります。念のためです。"]; } },
    { label: "追い返す", desc: "徳↓", apply: (st) => { adj(st, { toku: -3 }); return ["追い返しました。その晩、少しだけ悪い夢を見ました。"]; } }
  ], "『日本霊異記』下巻第15縁・第33縁（乞食の僧を打った者の報い）") },
  { id: "kitsune", w: 0.5, when: (s) => !isNoble(s) && s.st !== "kanjin" && s.st !== "genin" && s.st !== "so" && !isCity(s), build: (s) => ev("罠にかかった狐", "仕掛けた罠に、狐がかかっていました。", [
    { label: "逃がしてやる", desc: "徳↑", apply: (st) => { adj(st, { toku: 3 }); return ["逃がしてやりました。狐は一度だけ振り返りました。昔話なら、このあと美しい娘が訪ねてきます。"]; } },
    { label: "皮を売る", desc: "財↑ 徳↓", apply: (st) => { adj(st, { w: 0.5, toku: -2 }); return ["皮を売りました。いい値がつきました。"]; } }
  ], "『日本霊異記』上巻第二縁（狐を妻とする話）") },
  { id: "matsuri", block: ["famine", "epidemic", "war", "disaster"], when: (s) => ["nomin", "gyomin", "gozoku"].includes(s.st) && !isCity(s), build: (s) => ev("村の祭り", "秋の祭りの日です。神社に村じゅうが集まります。", [
    { label: "酒を飲んで騒ぐ", desc: "縁↑ 体↓", apply: (st) => { adj(st, { en: 3, hp: -1 }); return ["酒を飲んで騒ぎました。翌朝のことは覚えていません。"]; } },
    { label: "神前で静かに祈る", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["静かに祈りました。来年も、ここで祈れますように。"]; } }
  ]) },
  { id: "tairyo", when: (s) => s.st === "gyomin" && s.age >= 15, build: (s) => ev("大漁", "思いがけない大漁でした。舟いっぱいの魚を、どう分けるかが問題です。", [
    { label: "浦の皆で均等に分ける", desc: "縁↑↑", apply: (st) => { adj(st, { en: 4, w: 0.3 }); return ["皆で分けました。浦じゅうが、その晩は魚を食べました。"]; } },
    { label: "自分の取り分を多くする", desc: "財↑↑ 縁↓", apply: (st) => { adj(st, { w: 1.2, en: -3 }); return ["自分の取り分を多くしました。翌日から、少し口をきいてもらえなくなりました。"]; } }
  ]) },
  { id: "shio", when: (s) => s.st === "gyomin", build: (s) => ev("塩焼き", "浜で塩を焼く仕事を手伝わないかと誘われました。", [
    { label: "手伝う", desc: "財↑ 体↓", apply: (st) => { adj(st, { w: 0.8, hp: -3 }); return ["海水を煮詰めて、塩を焼きました。煙が目にしみました。"]; } },
    { label: "断る", desc: "変化なし", apply: () => ["断りました。"] }
  ]) },
  { id: "hyochaku", when: (s) => s.st === "gyomin" && s.age >= 15 && (s.region === "kyushu" || s.region === "saigoku"), build: (s) => ev("流れ着いた荷", "浜に、異国の文字が書かれた木箱が流れ着きました。", [
    { label: "中身をいただく", desc: "財↑ 徳↓", apply: (st) => { adj(st, { w: 0.8, toku: -1 }); return ["中には陶器の碗が入っていました。宋の焼き物でしょうか。一つだけ割れていました。"]; } },
    { label: "荘官に届ける", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["荘官に届けました。碗は、荘官の家の棚に飾られました。"]; } }
  ], "Wikipedia「宋銭」（鎌倉時代の日宋間の交易）") },
  { id: "suishu", when: (s) => s.st === "gyomin" && s.sex === "m" && s.age >= 16 && s.age < 45, build: (s) => ev("船の水手", "年貢米を京へ運ぶ船の水手（かこ）が足りないそうです。", [
    { label: "乗り組む", desc: "財↑ 縁↑ 海は危ない", apply: (st) => { adj(st, { w: 0.8, en: 1 }); addRisk(st, 0.01, "年貢船の難破で", "米俵と一緒に、海の底へ沈みました。"); return ["年貢米を積んだ船に乗り、瀬戸内を上りました。港ごとに、問丸の倉が並んでいました。"]; }, src: "Wikipedia「問丸」" },
    { label: "断る", desc: "変化なし", apply: () => ["断りました。陸の上の漁師でいることにしました。"] }
  ]) },
  // ---- 町の民 ----
  { id: "ichi2", when: (s) => s.st === "kyomin", build: (s) => ev("見世棚の喧嘩", "隣の見世棚と、客の取り合いになりました。", [
    { label: "言い返す", desc: "財↑ 縁↓", apply: (st) => { adj(st, { w: 0.4, en: -2 }); return ["言い返して、客を取りました。隣の店とは口をきかなくなりました。"]; } },
    { label: "譲る", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["譲りました。翌日、隣の店から干物をもらいました。"]; } }
  ]) },
  { id: "kariru", when: (s) => s.st === "kyomin" && s.wealth < 1 && !(s.tier && s.tier.id === "kashiage"), build: (s) => ev("借上の店先", "米を買う銭が足りません。近くの借上なら、すぐに貸してくれるそうです。", [
    { label: "借りる", desc: "今は財↑ 利息がかさむ", apply: (st) => { adj(st, { w: 1.5 }); st.flags.suikoDebt = (st.flags.suikoDebt || 0) + 2; return ["借上から銭を借りました。証文に、利息の数字が小さく書いてありました。"]; } },
    { label: "我慢する", desc: "体↓", apply: (st) => { adj(st, { hp: -3 }); return ["我慢しました。粥が、少し薄くなりました。"]; } }
  ], "Wikipedia「借上 (中世)」") },
  { id: "kajiato", when: (s) => isCity(s) && s.st === "kyomin" && s.age >= 15, build: (s) => ev("焼け跡", "隣の通りが火事で焼けました。焼け跡で、建て直しの人手を探しています。", [
    { label: "働きに行く", desc: "財↑ 体↓", apply: (st) => { adj(st, { w: 0.6, hp: -2 }); return ["焼け跡の片づけと建て直しを手伝いました。町は、燃えるたびに少しずつ新しくなります。"]; } },
    { label: "焼け跡で、使えるものを拾う", desc: "財↑ 徳↓", apply: (st) => { adj(st, { w: 0.5, toku: -2 }); return ["焼け跡で、溶けた銭を拾いました。銭としては使えませんが、銅として売れました。"]; } }
  ]) },
  { id: "deshiiri", once: true, when: (s) => s.st === "kyomin" && s.sex === "m" && s.age >= 13 && s.age <= 20, build: (s) => ev("職人の親方", "鍛冶の親方が、弟子を探しているそうです。", [
    { label: "弟子入りする", desc: "才↑↑ 体↓", apply: (st) => { adj(st, { sai: 5, hp: -2 }); st.flags.shokunin = 1; return ["弟子入りしました。最初の三年は、ふいごを踏むだけでした。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。火の前は、暑いので。"] }
  ]) },
  { id: "yuigahama", when: (s) => s.region === "kamakura" && ["kyomin", "hinin", "furo"].includes(s.st) && s.age >= 14, build: (s) => ev("浜の荷", "由比ヶ浜の沖に、大きな船が泊まっています。浅瀬のせいで岸に寄れず、艀で荷を運ぶ人手を探しています。", [
    { label: "艀を漕ぐ", desc: "財↑ 危ない", apply: (st) => { adj(st, { w: 0.7 }); addRisk(st, 0.01, "荷揚げの艀がひっくり返って", "荷は、半分ほど浜に流れ着きました。"); return ["艀で荷を運びました。" + (st.year >= 1232 ? "和賀江島ができてからは、少し楽になったそうです。" : "港があれば楽なのに、と皆が言っています。")]; }, src: "Wikipedia「和賀江島」（由比ヶ浜は水深が浅く艀が必要で、事故も少なくなかった）" },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。海は、見ているだけにします。"] }
  ]) },
  // ---- 下人・所従 ----
  { id: "kusu", when: (s) => s.st === "genin" && (s.hp < 55 || yearTags(s).has("famine")), build: (s) => ev("台所の米", "ひどく腹が減っています。台所に、主人の家の米が置いてあります。", [
    { label: "少しくすねる", desc: "体↑ 見つかれば…", apply: (st) => { if (R() < 0.6) { adj(st, { hp: 5, toku: -1 }); return ["少しだけくすねて、夜中に食べました。"]; } adj(st, { hp: -8 }); return ["見つかって、ひどく打たれました。"]; } },
    { label: "我慢する", desc: "体↓", apply: (st) => { adj(st, { hp: -3 }); return ["我慢しました。"]; } }
  ]) },
  { id: "tsukai", when: (s) => s.st === "genin" && s.age < 55, build: (s) => ev("遠い使い", "主人の使いで、山を越えた先の荘園まで荷を届けることになりました。", [
    { label: "急いで行く", desc: "体↓ 縁↑", apply: (st) => { adj(st, { hp: -3, en: 2 }); addRisk(st, 0.01, "山道で行き倒れて", "荷は、無事に届きました。"); return ["急いで届けました。主人は、遅いと言いました。"]; } },
    { label: "途中で休みながら行く", desc: "体↑ 見つかれば…", apply: (st) => { if (R() < 0.7) { adj(st, { hp: 2 }); return ["途中の村で一晩休みました。誰にも知られませんでした。"]; } adj(st, { hp: -5, en: -2 }); return ["休んでいたことが知られ、打たれました。"]; } }
  ]) },
  { id: "yuzuri", once: true, when: (s) => s.st === "genin" && s.age >= 15, build: (s) => ev("譲り状", "主人が亡くなり、譲り状が開かれました。あなたは、主人の娘に譲られることになっています。嫁ぎ先は、遠い国です。", [
    { label: "従う", desc: "家族と別れる", apply: (st) => { adj(st, { hp: -2, en: -2 }); st.region = st.region === "togoku" ? "saigoku" : "togoku"; return ["主人の娘について、遠い国へ移りました。家族とは、それきりです。"]; } },
    { label: "この夜のうちに逃げる", desc: "うまくいけば流れ者", apply: (st) => { if (R() < 0.5) { st.st = "furo"; return ["その夜のうちに逃げました。行く当ては、ありません。"]; } adj(st, { hp: -10 }); addRisk(st, 0.04, "逃亡に失敗して", "連れ戻され、ひどく打たれました。"); return ["捕まりました。"]; } }
  ], "Wikipedia「所従」（譲渡・相続の対象とされた）") },
  { id: "gkassen", when: (s) => s.st === "genin" && s.sex === "m" && geninMaster(s) === "gokenin" && s.age >= 16 && s.age < 50, build: (s) => ev("主人の合戦", "主人が、近くの武士と所領をめぐって合戦に及ぶことになりました。あなたも、矢を運べと言われています。", [
    { label: "主人のそばで戦う", desc: "縁↑ 危険 手柄で郎従に取り立てられるかも", apply: (st) => { addRisk(st, 0.05, "主人の合戦で", "主人をかばった、と後で言われました。"); if (R() < 0.25) { becomeRodo(st); adj(st, { en: 5 }); return ["主人のそばで戦い、敵の郎従を一人討ち取りました。郎従として取り立てられました。"]; } adj(st, { en: 2 }); return ["矢を運び続けました。合戦は、昼前に終わりました。"]; } },
    { label: "後ろで荷を守る", desc: "何も起きない", apply: () => ["後ろで荷を守っていました。"] }
  ]) },
  { id: "gshukke", once: true, when: (s) => s.st === "genin" && geninMaster(s) === "tera" && s.age >= 15 && s.age < 45 && s.toku >= 20, build: (s) => ev("寺の僧の言葉", "寺の僧が、あなたの読経の声を聞いて、出家してみないかと言いました。", [
    { label: "出家する", desc: "下人の身を離れる", apply: (st) => shukke(st, false) },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。経は、聞いているだけで十分です。"] }
  ]) },
  // ---- 非人 ----
  { id: "soso", when: (s) => s.st === "hinin" && s.age >= 14, build: (s) => ev("葬送の頼み", "町の家から、亡くなった人を野辺に送る仕事を頼まれました。", [
    { label: "引き受ける", desc: "財↑ 体↓", apply: (st) => { adj(st, { w: 0.6, hp: -2 }); return ["亡骸を葬送の地まで運び、葬りました。礼の米は、門の外で渡されました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。仲間の誰かが、引き受けたようです。"] }
  ], "Wikipedia「非人」（葬送地の管理や刑死者の埋葬にも従事した）") },
  { id: "segyo", when: (s) => s.st === "hinin" && s.year >= 1240, build: (s) => ev("律僧の施行", "律宗の僧たちが、施しをすると触れ回っています。ただし、その前に戒を受け、殺生や盗みをしないと誓わなければなりません。", [
    { label: "戒を受けて施しをもらう", desc: "徳↑↑ 体↑", apply: (st) => { adj(st, { toku: 5, hp: 4 }); return ["戒を受け、粥と布をもらいました。僧たちは、あなたに向かって手を合わせました。"]; } },
    { label: "誓いは面倒なので行かない", desc: "何も起きない", apply: () => ["行きませんでした。誓いを守れる自信が、なかったので。"] }
  ], "Wikipedia「叡尊」（非人に斎戒を授け、施粥を行った）") },
  { id: "kojikiyaku", when: (s) => s.st === "hinin" && s.age >= 15 && s.region === "kyo", build: (s) => ev("河原の仕事", "検非違使の下役から、河原の掃除と、罪人の首の番をする仕事を言いつけられました。", [
    { label: "引き受ける", desc: "財↑ 徳↓", apply: (st) => { adj(st, { w: 0.7, toku: -1 }); return ["引き受けました。晒された首の前で、通りがかりの人がみな目をそらします。あなたは、そらせません。"]; } },
    { label: "姿をくらます", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["その日は宿に戻りませんでした。仲間に、少し恨まれました。"]; } }
  ], "Wikipedia「非人」（検非違使の下で掃除・刑吏も担当した）") },
  // ---- 遊女・傀儡 ----
  { id: "kutage", when: (s) => s.st === "kugutsu" && s.age >= 14, build: (s) => ev("宿の客", "宿に、羽振りのいい御家人の一行が泊まりました。宴で芸を所望されています。", [
    { label: "とっておきの今様を歌う", desc: "才しだいで財↑↑", apply: (st) => { if (st.sai + R() * 50 > 50) { adj(st, { w: 1.5, en: 2 }); return ["とっておきの今様を歌いました。一行の主人が、絹を一疋くれました。"]; } adj(st, { w: 0.3 }); return ["歌いましたが、一行は酒に夢中で、誰も聞いていませんでした。"]; } },
    { label: "早めに切り上げる", desc: "体↑", apply: (st) => { adj(st, { hp: 2 }); return ["早めに切り上げました。宴は、あなたがいなくても続きました。"]; } }
  ]) },
  { id: "shira", once: true, when: (s) => s.st === "kugutsu" && s.sex === "f" && s.age >= 13 && s.age < 30 && !(s.tier && s.tier.id === "shira" && s.st === s.birthStatus), build: (s) => ev("白拍子の舞", "京で評判の白拍子の一座が、舞のできる若い女を探しています。水干に立烏帽子、腰に太刀をさした男装で舞うのです。", [
    { label: "白拍子になる", desc: "才↑ 縁↑ 貴人に召されることも", apply: (st) => { st.flags.shira = 1; adj(st, { sai: 3, en: 3 }); return ["白拍子の舞を習い始めました。男の装束は、思ったより動きやすいです。"]; } },
    { label: "今のままでいい", desc: "何も起きない", apply: () => ["今のままでいることにしました。"] }
  ], "Wikipedia「白拍子」（水干に立烏帽子、白鞘巻をさして舞った）") },
  { id: "teiju", once: true, when: (s) => s.st === "kugutsu" && s.age >= 35, build: (s) => ev("宿に落ち着く", "旅を続けるには、体がきつくなってきました。宿の長が、宿に落ち着いて若い者の面倒を見てくれないかと言っています。", [
    { label: "宿に落ち着く", desc: "体↑ 財↓", apply: (st) => { st.flags.settled = 1; adj(st, { hp: 4, w: -0.3 }); return ["宿に落ち着きました。若い者に今様を教えています。あなたの節回しが、宿の名物になりました。"]; } },
    { label: "まだ旅を続ける", desc: "財↑", apply: (st) => { adj(st, { w: 0.4 }); return ["まだ旅を続けることにしました。足が止まったら、歌も止まる気がするので。"]; } }
  ]) },
  { id: "kscout", once: true, when: (s) => s.sex === "f" && ["nomin", "gyomin", "kyomin"].includes(s.st) && s.age >= 13 && s.age <= 22 && !s.married && s.wealth < 1 && s.sai >= 12, build: (s) => ev("一座の女", "村に泊まった遊芸の一座の女が、あなたの歌声を聞いて「一座に来ないか」と言いました。", [
    { label: "一座についていく", desc: "遊女として生きる。村には戻れない", apply: (st) => { st.st = "kugutsu"; st.flags.coming = 1; adj(st, { en: 2, sai: 2 }); return ["一座についていくことにしました。親には、置き手紙もできませんでした。字を知らないので。"]; } },
    { label: "村に残る", desc: "何も起きない", apply: () => ["村に残りました。"] }
  ]) },
  // ---- 僧 ----
  { id: "kitou", when: (s) => s.st === "so" && !s.flags.shido, build: (s) => ev("祈祷の依頼", "御家人の家から、病気平癒の祈祷を頼まれました。", [
    { label: "全力で祈る", desc: "縁↑ 財↑", apply: (st) => { adj(st, { en: 2, w: 0.8 }); return [R() < 0.5 ? "祈祷のあと、病人は回復しました。あなたの評判が上がりました。" : "祈祷のかいなく、病人は亡くなりました。布施は、しっかりもらいました。"]; } },
    { label: "断る", desc: "徳↑", apply: (st) => { adj(st, { toku: 1 }); return ["断りました。修行の妨げになるので。"]; } }
  ]) },
  { id: "deshi", once: true, when: (s) => s.st === "so" && s.age >= 30, build: (s) => ev("弟子入りの願い", "親を亡くした子が、弟子にしてほしいと寺に来ました。", [
    { label: "弟子にする", desc: "縁↑ 財↓", apply: (st) => { st.flags.deshi = 1; adj(st, { en: 2, w: -0.5 }); return ["弟子にしました。経の読み方から、寺の掃除まで教えることになります。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。子は、別の寺へ向かいました。"] }
  ]) },
  { id: "sake", when: (s) => s.st === "so", build: (s) => ev("檀家の酒", "檀家から、酒を勧められました。", [
    { label: "いただく", desc: "縁↑ 徳↓", apply: (st) => { adj(st, { en: 2, toku: -2 }); return ["いただきました。一杯だけのつもりでした。"]; } },
    { label: "断る", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["断りました。檀家は、少しつまらなそうでした。"]; } }
  ]) },
  { id: "nyuso", once: true, when: (s) => s.st === "so" && s.sex === "m" && !s.flags.shido && s.age >= 22 && s.age < 50 && s.sai >= 35 && s.year >= 1191 && s.year <= 1300, build: (s) => ev("宋へ渡る", "博多から宋へ渡る商人の船に、学問僧として乗せてもらえるかもしれません。宋で禅を学んで帰る僧が、何人もいます。", [
    { label: "宋へ渡る", desc: "才↑↑↑ 徳↑ 海で死ぬかも", apply: (st) => { st.flags.nisso = 1; addRisk(st, 0.08, "宋へ渡る海で", "船は、玄界灘の真ん中で嵐に遭いました。"); adj(st, { sai: 15, toku: 6, en: 6 }); return ["博多から船に乗り、宋へ渡りました。何年か経って、たくさんの経典と、茶の飲み方を覚えて帰ってきました。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。海の向こうの仏は、海のこちらからも拝めます。"] }
  ], "Wikipedia「栄西」（1191年帰国）／「道元」（1223年に博多から南宋に渡り、1227年帰国）") },
  { id: "jishu", once: true, when: (s) => (s.st === "so" || s.st === "furo" || s.st === "hinin" || s.st === "kugutsu" || ((s.st === "nomin" || s.st === "kyomin") && (s.toku >= 40 || !s.married))) && s.year >= 1274 && s.age >= 15 && s.age < 60 && !s.flags.jishu, build: (s) => ev("遊行の一行", "念仏の札を配りながら国々を歩く聖の一行が、通りかかりました。男も女も、尼も非人も、一緒に歩いています。", [
    { label: "一行に加わる（時衆になる）", desc: "徳↑↑ 旅の暮らし", apply: (st) => { st.flags.jishu = 1; st.flags.sect = "ji"; st.flags.sl = 0; st.flags.ro = 0; if (st.st !== "so") { const l = shukke(st, true); st.nm.dharma = null; nameMilestones(st); return l.concat(["一行に加わりました。"]); } nameMilestones(st); return ["一行に加わりました。鉦を打ち、踊りながら念仏を唱える日々が始まります。"]; } },
    { label: "札だけもらう", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["念仏の札をもらいました。「南無阿弥陀仏 決定往生六十万人」と刷ってあります。六十万人のうちの一人です。"]; } }
  ], "Wikipedia「一遍」（念仏札「決定往生／六十万人」、同行者20〜40人のほぼ半数は尼）") },
  { id: "hashikanjin", when: (s) => s.st === "so" && s.age >= 20, build: (s) => ev("橋の勧進", "大水で流された橋を架け直すために、勧進の聖を集めているそうです。", [
    { label: "勧進に加わる", desc: "徳↑↑ 縁↑ 体↓", apply: (st) => { adj(st, { toku: 4, en: 3, hp: -3 }); return ["村々を回って、橋の費えを集めました。橋が架かった日、渡り初めは偉い人で、あなたは見物でした。"]; } },
    { label: "加わらない", desc: "何も起きない", apply: () => ["加わりませんでした。"] }
  ], "Wikipedia「東大寺」（重源の勧進）／「叡尊」（宇治橋の修造）") },
  { id: "ronso", when: (s) => s.st === "so" && s.age >= 25 && s.year >= 1253, build: (s) => ev("法論", "辻で、法華経こそ正しいと説く僧と、念仏の僧が言い争っています。あなたも、どちらかに加われと言われています。", [
    { label: "割って入って論じる", desc: "才↑ 縁↓ 石が飛んでくるかも", apply: (st) => { adj(st, { sai: 2, en: -1 }); addRisk(st, 0.01, "辻の法論の諍いで", "最後は、言葉ではなく石が飛びました。"); return ["割って入って論じました。両方から、にらまれました。"]; } },
    { label: "黙って通り過ぎる", desc: "何も起きない", apply: () => ["黙って通り過ぎました。仏は、たぶん辻にはいません。"] }
  ], "Wikipedia「日蓮」（念仏を厳しく批判した）") },
  // ---- 宗派ごとの出来事 ----
  { id: "goso", when: (s) => s.st === "so" && s.flags.sect === "kenmitsu" && s.sex === "m" && ["kyo", "kinai"].includes(s.region) && s.year >= 1200 && s.year <= 1333 && s.age >= 18 && s.age < 60, build: (s) => ev("強訴", "寺の大衆が集まり、覆面をして声を変えて評定しました。寺の荘園の争いで朝廷に要求を通すため、神輿や神木を担いで京へ押し出すそうです（強訴）。", [
    { label: "神輿について京へ下る", desc: "縁↑↑ 修学↑ 体↓ 危うい", apply: (st) => { adj(st, { en: 4, hp: -3 }); roAdd(st, 2); addRisk(st, 0.008, "強訴の騒ぎで", "神輿の前で、礫が飛び交いました。"); return ["神輿について京へ下りました。神威を背負っているので、検非違使も手を出しかねています。"]; } },
    { label: "学問を理由に、山に残る", desc: "才↑ 縁↓", apply: (st) => { adj(st, { sai: 2, en: -2 }); return ["学問を理由に、山に残りました。大衆の評定で「尤も尤も」と言わなかったことは、たぶん覚えられています。"]; } }
  ], "Wikipedia「強訴」（僧兵は裹頭の覆面で声色を変えて評定し、神木や神輿を担いで要求した。鎌倉時代にも延暦寺・興福寺の強訴がたびたびあった）") },
  { id: "ikoku", once: true, when: (s) => s.st === "so" && ["kenmitsu", "ritsu", "zen"].includes(s.flags.sect) && s.year >= 1273 && s.year <= 1282 && s.age >= 18, build: (s) => ev("異国降伏の祈祷", "蒙古の襲来に備えて、寺社に異国を退ける祈祷が命じられています。寺でも、大がかりな祈祷の座が設けられます。", [
    { label: "祈祷の座に加わる", desc: "縁↑ 積み上げ↑ 体↓", apply: (st) => { adj(st, { en: 3, hp: -2 }); roAdd(st, 3); return ["昼も夜も、異国を退ける経を読み続けました。祈祷が神の力を強めると、誰もが信じています。"]; } },
    { label: "自分の勤めを続ける", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["いつもの勤めを続けました。祈る声の大きさで、風向きが変わるとは思えませんでした。"]; } }
  ], "Wikipedia「元寇」（当時、寺社の祈祷は日本の神の力を強めると信じられていた）／「叡尊」（1273年・1281年に蒙古襲来に際して祈祷）") },
  { id: "gego", once: true, when: (s) => s.st === "so" && ["jodo", "shinran", "nichiren", "soto"].includes(s.flags.sect) && !isCity(s) && s.age >= 22, build: (s) => ev("地頭の帰依", "近くの郷の地頭が、あなたの説く教えに帰依したいと言ってきました。館の近くに、草庵を寄進してもよいそうです。", [
    { label: "外護を受ける", desc: "縁↑↑ 積み上げ↑", apply: (st) => { adj(st, { en: 4 }); roAdd(st, 3); st.wealth += 1; return ["地頭の外護を受けることにしました。郷の百姓たちも、地頭にならって集まりに来るようになりました。"]; } },
    { label: "武士の後ろ盾は断る", desc: "徳↑", apply: (st) => { adj(st, { toku: 3 }); return ["断りました。後ろ盾がつくと、教えまで後ろ盾の都合に合わせたくなります。"]; } }
  ], "Wikipedia「良忠」（地頭の椎名氏の外護を受けて教化した）／「道元」（越前の地頭波多野義重の招き）／「親鸞」（稲田郷の領主稲田頼重に招かれた）") },
  { id: "shuso", when: (s) => s.st === "so" && (s.flags.sect === "zen" || s.flags.sect === "soto") && s.sex === "m" && (s.flags.sl || 0) === 1, build: (s) => ev("制中の首座", "夏の修行の期間（制中）が始まりました。首座として、外との連絡を絶った修行僧たちを率います。", [
    { label: "厳しく率いる", desc: "修行↑↑ 縁↓", apply: (st) => { roAdd(st, 3); adj(st, { en: -1 }); return ["厳しく率いました。修行僧の何人かは、あなたの影を見ると背筋を伸ばすようになりました。"]; } },
    { label: "穏やかに導く", desc: "縁↑ 徳↑", apply: (st) => { adj(st, { en: 2, toku: 2 }); return ["穏やかに導きました。夜坐の居眠りも、三度までは見逃しました。"]; } }
  ], "Wikipedia「首座」（制中の期間、修行僧を統率し指導する役）") },
  { id: "tsuji", when: (s) => s.st === "so" && s.flags.sect === "nichiren" && s.age >= 18 && s.age < 65, build: (s) => ev("辻に立つ", "人通りの多い辻で、念仏の信者たちが集まっています。法華経こそ正しいと説くには、またとない場所です。", [
    { label: "辻に立ち、念仏を捨てよと説く", desc: "弘教↑↑ 縁↑ 石が飛んでくるかも", apply: (st) => { roAdd(st, 3); adj(st, { en: 2 }); addRisk(st, 0.006, "辻説法の諍いで", "石が飛んできました。"); return ["辻に立って説きました。聞く者が二人、石を投げる者が五人。二人は、また来ると言いました。"]; } },
    { label: "檀那の家で、静かに経を説く", desc: "縁↑ 財↑", apply: (st) => { adj(st, { en: 2 }); st.wealth += 0.5; return ["今日は辻に立たず、檀那の家で法華経を説きました。"]; } }
  ], "Wikipedia「日蓮」（鎌倉では辻説法で布教したと伝承される。念仏を厳しく批判した）") },
  { id: "dojo", when: (s) => s.st === "so" && (s.flags.sect === "jodo" || s.flags.sect === "shinran") && (s.flags.sl || 0) >= 1, build: (s) => ev("草庵の集まり", "草庵に、念仏の集まりに来る人が増えて、入りきらなくなってきました。", [
    { label: "庵を建て増す", desc: "教化↑ 財↓", apply: (st) => { roAdd(st, 3); st.wealth -= 1; return ["門徒たちが材木を持ち寄って、庵を建て増しました。屋根を葺いたのは、大工の門徒です。"]; } },
    { label: "集まりを月に二度に分ける", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["集まりを二つに分けました。どちらの日に来るかで、門徒の間に小さな派閥ができました。"]; } }
  ], "Wikipedia「門徒」（同じ門流に属して信仰を共にする人々。中世には師となる僧を知識、弟子を門徒と呼んだ）") },
  { id: "seyaku", when: (s) => s.st === "so" && s.flags.sect === "ritsu" && s.age >= 18, build: (s) => ev("非人施行", "律の寺で、非人の宿に粥と衣を施す施行が行われます。病の人々の世話をする者も要ります。", [
    { label: "病人の世話を引き受ける", desc: "持戒↑ 徳↑↑ 体↓ うつるかも", apply: (st) => { roAdd(st, 2); adj(st, { toku: 4, hp: -2 }); addRisk(st, 0.004, "施行の場で病をうつされて", "最後まで、粥の椀を手から離しませんでした。"); return ["病人の体を拭き、粥を口に運びました。師は、非人を文殊菩薩の化身とみよと言います。"]; } },
    { label: "粥を配る役にとどめる", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["粥を配る役を務めました。列は、日暮れまで途切れませんでした。"]; } }
  ], "Wikipedia「叡尊」（非人に斎戒を授け、施粥した。非人を文殊菩薩の化身とみた）／「忍性」（鎌倉で療病院・悲田院などを設けた）") },
  { id: "ama", once: true, when: (s) => s.st === "so" && s.sex === "f", build: (s) => ev("尼の庵", "尼の仲間たちと、小さな庵を結んで暮らさないかと誘われました。", [
    { label: "庵を結ぶ", desc: "徳↑ 縁↑", apply: (st) => { adj(st, { toku: 3, en: 3 }); return ["小さな庵を結びました。朝夕の念仏の声が、谷に響きます。"]; } },
    { label: "一人で暮らす", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["一人で暮らすことにしました。"]; } }
  ]) },
  // ---- 流れ者 ----
  { id: "furoakuto", once: true, when: (s) => s.st === "furo" && s.sex === "m" && s.age >= 16 && s.age < 45 && s.year >= 1260, build: (s) => ev("悪党の一味", "荘園に押し入る一味が、腕っぷしのいい者を探しています。飯は食わせるそうです。", [
    { label: "加わる", desc: "財↑ 徳↓ 危険", apply: (st) => { st.flags.akuto = 1; adj(st, { w: 1, toku: -3 }); addRisk(st, 0.05, "悪党として討たれて", "六波羅の使節は、今回は本気でした。"); return ["一味に加わりました。飯は、確かに食わせてもらえました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。飯より首のほうが大事です。"] }
  ], "Wikipedia「悪党」") },
  // ---- 全般 ----
  { id: "heike", w: 0.45, when: (s) => s.age >= 10 && s.year >= 1240 && !isNoble(s), build: (s) => ev("琵琶法師", "盲目の法師が、琵琶を弾きながら平家の物語を語っています。聞くなら、少し布施をしなければなりません。", [
    { label: "布施をして聞く", desc: "財↓ 徳↑ 才↑", apply: (st) => { adj(st, { w: -0.1, toku: 1, sai: 1 }); return ["壇ノ浦のくだりを聞きました。「祇園精舎の鐘の声」で始まる物語です。おごれる人も久しからず、だそうです。"]; } },
    { label: "通り過ぎる", desc: "何も起きない", apply: () => ["通り過ぎました。後ろで、誰かが泣いていました。"] }
  ], "Wikipedia「平家物語」（盲目の僧・生仏が語り手になったとする伝え）") },
  { id: "chanomi", w: 0.4, when: (s) => s.age >= 15 && s.year >= 1214 && s.st !== "genin" && s.st !== "hinin", build: (s) => ev("茶", "寺で、宋から伝わった「茶」というものを勧められました。栄西という僧が、二日酔いの将軍に勧めたものだそうです。", [
    { label: "飲む", desc: "体↑", apply: (st) => { adj(st, { hp: 2 }); return ["飲みました。苦いので、体に効いているのだと思います。"]; } },
    { label: "遠慮する", desc: "何も起きない", apply: () => ["遠慮しました。将軍の二日酔いと一緒にされたくないので。"] }
  ], "Wikipedia「栄西」（建保2年、二日酔いの源実朝に茶を献じた）") },
  { id: "kumanomiko", w: 0.5, when: (s) => s.age >= 12 && !isNoble(s) && s.st !== "genin" && s.st !== "so", build: (s) => ev("夢のお告げ", "夢に、白髪の老人が出てきて、何か言いかけて消えました。", [
    { label: "寺に参って夢解きをしてもらう", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -0.2, toku: 2 }); return ["寺で夢解きをしてもらいました。「良い夢です」と言われました。布施のあとだったので、そう言うしかなかったのかもしれません。"]; } },
    { label: "気にしない", desc: "何も起きない", apply: () => ["気にしないことにしました。たぶん、ただの夢です。"] }
  ]) },
  { id: "tsujigiri", w: 0.6, when: (s) => isCity(s) && s.age >= 14 && !isNoble(s) && s.st !== "so", build: (s) => ev("夜道", "夜、帰りが遅くなりました。近道の暗い小路を通るか、遠回りの大路を行くか。", [
    { label: "近道する", desc: "危ないかも", apply: (st) => { if (R() < 0.12) { adj(st, { w: -0.4, hp: -6 }); addRisk(st, 0.02, "夜道で斬られて", "近道は、本当に近道でした。あの世への。"); return ["暗がりで、何者かに襲われました。"]; } return ["近道しました。何も起きませんでした。"]; } },
    { label: "遠回りする", desc: "何も起きない", apply: () => ["遠回りしました。月がきれいでした。"] }
  ]) },
  { id: "kakekomi", when: (s) => s.sex === "f" && s.married && s.spouseAlive && s.age >= 18 && !isNoble(s) && s.st !== "genin" && s.st !== "so", build: (s) => ev("夫婦喧嘩", "夫と大喧嘩をしました。夫は、酒を飲んでは怒鳴ります。", [
    { label: "実家に帰る", desc: "縁↓ 離縁になるかも", apply: (st) => { if (R() < 0.4) { st.spouseAlive = false; st.flags.widowedAt = st.age; st.flags.lastLoss = "divorce"; return ["実家に帰りました。夫は迎えに来ませんでした。それきり、離縁になりました。"]; } adj(st, { en: -1 }); return ["実家に帰りました。三日後、夫がしおらしい顔で迎えに来ました。"]; } },
    { label: "耐える", desc: "体↓", apply: (st) => { adj(st, { hp: -2 }); return ["耐えました。翌朝、夫は何も覚えていませんでした。"]; } }
  ]) },
  // ---- 追加 ----
  { id: "jitoukeZ", once: true, when: (s) => s.st === "gozoku" && s.tier && s.tier.id === "gesu" && s.age >= 25 && s.year >= 1200 && s.year <= 1333, build: (s) => ev("地頭の申し出", "地頭が、荘園の年貢を毎年決まった額だけ領主に納めるかわりに、荘園の差配をすべて任せてほしいと言い出しました（地頭請）。荘官のあなたにも、口添えを頼んできました。", [
    { label: "口添えする", desc: "縁↑（地頭） 荘官の仕事は減る", apply: (st) => { adj(st, { en: 2, w: -0.3 * sc(st) }); return ["口添えしました。荘園は地頭請になり、あなたは地頭の下で働く荘官になりました。"]; } },
    { label: "領主に知らせて反対する", desc: "縁↑（領主） 地頭ににらまれる", apply: (st) => { adj(st, { en: 1 }); addRisk(st, 0.005, "地頭の郎従に襲われて", "夜道でした。"); return ["領主に知らせました。地頭の館の前を通るとき、少し遠回りするようになりました。"]; } }
  ], "Wikipedia「地頭請」") },
  { id: "kashitsuke", when: (s) => s.st === "kyomin" && s.tier && s.tier.id === "kashiage" && s.st === s.birthStatus && s.age >= 18, build: (s) => ev("御家人の借金", "御家人が、所領の証文を持って銭を借りに来ました。番役の費えが足りないそうです。", [
    { label: "所領を質に取って貸す", desc: "財↑↑ 返せなければ所領が手に入る", apply: (st) => { st.loans = (st.loans || 0) + 3; adj(st, { w: -3 }); st.flags.gokeninLoan = 1; return ["貸しました。証文を蔵にしまいました。御家人の所領が、少しずつあなたの蔵に集まってきます。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。武士に貸すと、あとが怖いので。"] }
  ], "Wikipedia「永仁の徳政令」（御家人所領の質入れ・売買）") },
  { id: "makigari", when: (s) => isBuke(s) && s.sex === "m" && s.age >= 15 && s.age < 55, build: (s) => ev("巻狩りの誘い", "惣領が、一族と郎従を集めて巻狩りをすると言っています。", [
    { label: "加わる", desc: "体↑ 縁↑ けがをするかも", apply: (st) => { adj(st, { hp: 1, en: 2 }); addRisk(st, 0.004, "巻狩りで猪に突かれて", "猪は、こちらの作法を知りませんでした。"); return ["巻狩りに加わり、勢子に追い立てられた鹿を射止めました。"]; } },
    { label: "田の仕事を優先する", desc: "財↑", apply: (st) => { adj(st, { w: 0.2 * sc(st), en: -1 }); return ["田の仕事を優先しました。惣領は、少し不満そうでした。"]; } }
  ], "Wikipedia「富士の巻狩り」（軍事演習の目的もあったとされる）") },
  { id: "kaizokuB", once: true, when: (s) => s.st === "gyomin" && s.sex === "m" && (s.region === "saigoku" || s.region === "kyushu") && s.age >= 16 && s.age < 45, build: (s) => ev("海の稼ぎ", "浦の顔役が、沖を通る年貢船から「通行料」を取る仕事に誘ってきました。断れば、浦での付き合いが悪くなりそうです。", [
    { label: "加わる", desc: "財↑↑ 徳↓ 討たれるかも", apply: (st) => { st.flags.akuto = 1; adj(st, { w: 1.5, toku: -3 }); addRisk(st, 0.04, "海賊として討たれて", "取り締まりの船は、思ったより速かったのです。"); return ["加わりました。荘園領主の帳面では、あなたは海賊です。浦では、ただの働き者です。"]; } },
    { label: "断る", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["断りました。浦の寄り合いで、少し席が遠くなりました。"]; } }
  ], "Wikipedia「悪党」（瀬戸内海の海賊衆も悪党と呼ばれた人々だったと考えられている）") },
  { id: "zenji", once: true, when: (s) => (s.st === "so" || s.st === "gokenin") && s.region === "kamakura" && s.year >= 1253 && s.age >= 20, build: (s) => ev("宋の禅僧", "建長寺の宋の禅僧が、教えを受けたい者には会ってくださるそうです。通訳がつきます。", [
    { label: "教えを受けに行く", desc: "徳↑ 才↑", apply: (st) => { adj(st, { toku: 3, sai: 3 }); return ["禅僧に会い、問いを一つ投げかけられました。答えられませんでした。それで良いのだと言われました。よく分かりませんでした。"]; } },
    { label: "行かない", desc: "何も起きない", apply: () => ["行きませんでした。分からないことは、分からないままにしておくのも一つの道です。"] }
  ], "Wikipedia「建長寺」（宋の禅僧・蘭渓道隆が開山）") },
  { id: "daihitsu", when: (s) => s.st === "kanjin" && s.sex === "m" && s.age >= 20, build: (s) => ev("訴状の代筆", "所領争いを鎌倉に訴えたい公家から、訴状の代筆を頼まれました。先例と式目を引いた、手ごわい文が要ります。", [
    { label: "引き受ける", desc: "財↑ 才↑", apply: (st) => { adj(st, { w: 1 * sc(st), sai: 2 }); return ["訴状を書き上げました。相手方の訴状も、たぶん、あなたの同業が書いています。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。勝っても負けても、恨まれるのは代筆の者です。"] }
  ], "Wikipedia「問注所」「御成敗式目」") },
  { id: "chigo", once: true, when: (s) => !(s.flags.kkDone && s.flags.kkDone.tera) && s.children.some(c => c.alive && !c.out && c.sex === "m" && s.year - c.y >= 7 && s.year - c.y <= 11) && !isNoble(s) && s.st !== "genin" && s.st !== "hinin" && s.st !== "so", build: (s) => ev("子を寺へ", "近くの寺の僧が、息子を稚児として預かってもよいと言っています。読み書きを覚えられます。", [
    { label: "預ける", desc: "口が一つ減る 子は寺で学ぶ", apply: (st) => { const c = st.children.find(c => c.alive && !c.out && c.sex === "m" && st.year - c.y >= 7 && st.year - c.y <= 11); if (c) { c.out = 1; c.tera = 1; } adj(st, { toku: 1 }); return ["息子を寺に預けました。家に帰ってくるたびに、難しい字を一つずつ覚えてきます。"]; } },
    { label: "家で働かせる", desc: "財↑", apply: (st) => { adj(st, { w: 0.2 }); return ["家で働かせることにしました。字は読めなくても、鍬は持てます。"]; } }
  ]) },
  { id: "iriai", when: (s) => s.st === "nomin" && s.age >= 18 && !isCity(s), build: (s) => ev("山の草刈り場", "隣の村の者が、こちらの村の草刈り場の山に入って、草を刈っていきました。", [
    { label: "村の皆で追い払いに行く", desc: "縁↑ けがをするかも", apply: (st) => { adj(st, { en: 2 }); addRisk(st, 0.005, "村どうしの争いで", "鎌が、こちらにも向いてきました。"); return ["村の皆で山へ行き、隣村の者を追い払いました。互いに鎌を持っていたので、口だけで済みました。"]; } },
    { label: "名主に任せる", desc: "何も起きない", apply: () => ["名主に任せました。名主どうしで話し合い、刈ってよい日を分けることになりました。"] }
  ]) },
  { id: "nengusen", when: (s) => (s.st === "nomin" || s.st === "gozoku") && s.year >= 1250 && s.age >= 18, build: (s) => ev("年貢を銭で", "今年から、年貢を米ではなく銭で納めてもよいことになりました。秋の米の値しだいで、得にも損にもなります。", [
    { label: "銭で納める", desc: "財が少し増えたり減ったり", apply: (st) => { const d = rnd(-0.4, 0.6) * sc(st); adj(st, { w: d }); return [d >= 0 ? "米が高いうちに売って、銭で納めました。少しだけ得をしました。" : "米を売ったら値が下がり、足りない分を借りて納めました。"]; } },
    { label: "これまでどおり米で納める", desc: "何も起きない", apply: () => ["米で納めました。銭の勘定は、どうも信用できません。"] }
  ], "Wikipedia「代銭納」（鎌倉時代中期以後に見られる）") },
  { id: "kenmuAndo", once: true, when: (s) => (s.st === "gokenin" || s.st === "gozoku") && s.sex === "m" && (s.year === 1334 || s.year === 1335) && s.age >= 18, build: (s) => ev("綸旨を求めて", "幕府がなくなり、所領を安堵してもらうには、京で天皇の綸旨をもらわなければならないそうです。京には、同じ用事の武士が山のように集まっています。", [
    { label: "京へ上って、安堵の綸旨を願い出る", desc: "財↓↓ 認められれば所領は安泰", apply: (st) => { adj(st, { w: -1.5 * sc(st) }); if (R() < 0.45) { adj(st, { en: 4 }); return ["何か月も京で待って、所領を安堵する綸旨をもらいました。本物かどうか、何度も確かめました。"]; } adj(st, { en: -3 }); return ["京で待ちましたが、沙汰は来ませんでした。宿代で、所領一年分の年貢が消えました。"]; }, src: "Wikipedia「二条河原の落書」（安堵・恩賞・謀綸旨・本領ハナルヽ訴訟）" },
    { label: "様子を見る", desc: "何も起きない", apply: () => ["様子を見ることにしました。世の中が落ち着くまで、もう少しかかりそうです。"] }
  ]) },
  { id: "nanbokuB", when: (s) => (s.st === "gokenin" || s.st === "gozoku" || s.st === "bushi") && s.sex === "m" && s.year >= 1337 && s.age >= 16 && s.age < 60, build: (s) => ev("二つの催促", "京の朝廷（北朝）の側の大将からも、吉野の朝廷（南朝）の側の大将からも、味方につけという催促が来ています。", [
    { label: "北朝方につく", desc: "縁↑ 合戦に出る", apply: (st) => { adj(st, { en: 2 }); addRisk(st, 0.03, "南北朝の合戦で", "敵味方の旗印が、よく似ていました。"); return ["北朝方につきました。"]; } },
    { label: "南朝方につく", desc: "縁↑ 合戦に出る", apply: (st) => { adj(st, { en: 2 }); addRisk(st, 0.035, "南北朝の合戦で", "敵味方の旗印が、よく似ていました。"); return ["南朝方につきました。"]; } },
    { label: "どちらにも返事を出さない", desc: "どちらからも恨まれるかも", apply: (st) => { adj(st, { en: -3 }); return ["返事を出しませんでした。来年もまた、両方から催促が来るでしょう。"]; } }
  ], "Wikipedia「南北朝時代 (日本)」") },
  { id: "jushin", when: (s) => isNobleOrKanjin(s) && s.age >= 15, build: (s) => ev("物の怪", "家の者が熱にうなされ、「物の怪がついた」と騒ぎになっています。", [
    { label: "僧を呼んで加持祈祷をさせる", desc: "財↓", apply: (st) => { adj(st, { w: -0.5 * sc(st) }); return [R() < 0.5 ? "僧が祈祷すると、熱が下がりました。物の怪は、僧の声に負けたようです。" : "僧が三日祈祷しましたが、熱は下がりませんでした。僧は「物の怪が強い」と言いました。"]; } },
    { label: "医師を呼んで薬を飲ませる", desc: "財↓", apply: (st) => { adj(st, { w: -0.4 * sc(st) }); return ["医師を呼び、薬を飲ませました。周りは、祈祷もしたほうがいいと言っています。"]; } }
  ]) },
  { id: "yashikiban", when: (s) => s.st === "kyomin" && s.plan && s.plan.eff && s.plan.eff.yashiki && s.age >= 15, build: (s) => ev("屋敷の留守番", "屋敷の主人が番役で家を空けるあいだ、夜の門番を頼まれました。", [
    { label: "引き受ける", desc: "財↑ 体↓", apply: (st) => { adj(st, { w: 0.4, hp: -2 }); return ["夜通し門の前に立ちました。来たのは、野良犬が二匹だけでした。"]; } },
    { label: "断る", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["断りました。屋敷の者の目が、少し冷たくなりました。"]; } }
  ]) },
  { id: "odorikenbutsu", once: true, when: (s) => ["nomin", "gyomin", "kyomin"].includes(s.st) && s.year >= 1279 && s.age >= 12, build: (s) => ev("踊り念仏", "時衆の一行が来て、踊り屋を建てました。鉦が鳴り、念仏の声が響いています。見物人の中から、つられて踊りだす者も出てきました。", [
    { label: "一緒に踊る", desc: "徳↑ 縁↑", apply: (st) => { adj(st, { toku: 3, en: 2 }); return ["一緒に踊りました。何もかも忘れて、念仏を唱えながら跳ねました。次の日、足が動きませんでした。"]; } },
    { label: "見物だけする", desc: "徳↑", apply: (st) => { adj(st, { toku: 1 }); return ["見物しました。こういうものは、見ているほうが恥ずかしいものです。"]; } },
    { label: "眉をひそめて通り過ぎる", desc: "何も起きない", apply: () => ["通り過ぎました。保守的な人には、踊り念仏は狂ったように見えるそうです。"] }
  ], "Wikipedia「一遍」（踊り屋を設け、男女の踊り手が輪になって歌い踊った。保守的な人々から反発も受けた）") },
  { id: "kamakurakenbutsu", once: true, when: (s) => (s.st === "nomin" || s.st === "gozoku") && s.region === "togoku" && s.age >= 14 && s.year <= 1333, build: (s) => ev("鎌倉見物", "鶴岡八幡宮の放生会で、流鏑馬があるそうです。鎌倉まで、見物に行こうと誘われました。", [
    { label: "見物に行く", desc: "財↓ 縁↑", apply: (st) => { adj(st, { w: -0.3 * sc(st), en: 2 }); return ["鎌倉に出て、流鏑馬を見物しました。切通しを抜けた先の町は、人と馬と土ぼこりでいっぱいでした。"]; }, src: "Wikipedia「流鏑馬」「鎌倉七口」" },
    { label: "行かない", desc: "何も起きない", apply: () => ["行きませんでした。秋の稲刈りのほうが、大事です。"] }
  ]) },
  { id: "dobokuhinin", when: (s) => s.st === "hinin" && s.age >= 16 && s.year >= 1240, build: (s) => ev("橋の普請", "律僧たちが橋を架け直す普請をしていて、人手を集めています。", [
    { label: "加わる", desc: "財↑ 徳↑ 体↓", apply: (st) => { adj(st, { w: 0.5, toku: 2, hp: -2 }); return ["石を運び、杭を打ちました。橋が架かったら、渡るのはたぶんあなたが最後です。"]; } },
    { label: "加わらない", desc: "何も起きない", apply: () => ["加わりませんでした。"] }
  ], "Wikipedia「叡尊」（宇治橋の修造）") },
  { id: "shukuchoja", once: true, when: (s) => s.st === "kugutsu" && s.sex === "f" && s.age >= 30 && s.wealth >= 3, build: (s) => ev("宿の長", "宿の長が、そろそろ代を譲りたいと言っています。宿の遊女たちを束ね、旅人の世話を仕切る役です。", [
    { label: "引き受ける", desc: "財↑ 縁↑", apply: (st) => { st.flags.settled = 1; st.flags.choja = 1; adj(st, { en: 5, w: 1 }); return ["宿の長になりました。旅の武士も公家も、まずあなたに挨拶をしていきます。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。束ねるより、歌っているほうが性に合います。"] }
  ]) },
  { id: "gyoboku", when: (s) => s.st === "genin" && s.age >= 15 && s.age < 50, build: (s) => ev("主人の留守", "主人が大番役で京へ上り、館の見張りが手薄になりました。", [
    { label: "いつもどおり働く", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["いつもどおり働きました。主人が帰ったとき、留守中のことを褒められました。言葉だけでした。"]; } },
    { label: "少し骨休めをする", desc: "体↑ 見つかれば…", apply: (st) => { if (R() < 0.7) { adj(st, { hp: 3 }); return ["少しだけ骨休めをしました。誰も気づきませんでした。"]; } adj(st, { hp: -5 }); return ["主人の家の者に見つかり、打たれました。"]; } }
  ]) },
  { id: "suzumushi", w: 0.35, when: (s) => s.age >= 15 && !isNoble(s) && s.st !== "genin" && s.wealth > 0.5, build: (s) => ev("双六", "知り合いに、双六の勝負に誘われました。賭けるのは宋の銭です。", [
    { label: "勝負する", desc: "財が増えるか減るか", apply: (st) => { if (R() < 0.45) { adj(st, { w: 0.5 }); return ["勝ちました。相手は、次は負けないと言いました。"]; } adj(st, { w: -0.6 }); return ["負けました。賽の目は、あなたの味方ではありませんでした。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。"] }
  ]) },
  { id: "daibutsukanjin", once: true, when: (s) => (s.region === "kamakura" || s.region === "togoku") && s.year >= 1238 && s.year <= 1260 && s.age >= 15 && !["genin", "so"].includes(s.st), build: (s) => ev("大仏の勧進", "長谷に大きな阿弥陀仏を造るために、勧進の聖が銭を集めて回っています。浄光という僧の一行だそうです。", [
    { label: "寄進する", desc: "財↓ 徳↑↑", apply: (st) => { adj(st, { w: -0.3 * Math.max(1, sc(st)), toku: 6 }); return ["わずかですが、銭を寄進しました。あの大仏の、指の先くらいにはなったはずです。" + kanjinNote()]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。仏は大きくても小さくても、ありがたさは同じです。たぶん。"] }
  ], "Wikipedia「鎌倉大仏」（造立には僧浄光が勧進した浄財が充てられたと伝えられる）") },
  { id: "hitokai", once: true, when: (s) => ["nomin", "gyomin", "furo"].includes(s.st) && s.age >= 22 && (yearTags(s).has("famine") || s.wealth < -2) && s.children.some(c => c.alive && !c.out && s.year - c.y >= 5 && s.year - c.y <= 13), build: (s) => ev("人買い", "村に人買いが来て、子を買いたいと言っています。米と引き換えです。", [
    { label: "売る", desc: "財↑ 子は戻らない 徳↓", apply: (st) => { const c = st.children.find(c => c.alive && !c.out && st.year - c.y >= 5 && st.year - c.y <= 13); if (c) { c.out = 1; c.sold = 1; } adj(st, { w: 2, toku: -5, hp: 3 }); return ["子を売りました。米は、ひと冬分ありました。子がどこへ連れて行かれたのかは、聞きませんでした。"]; } },
    { label: "追い返す", desc: "体↓", apply: (st) => { adj(st, { hp: -4 }); return ["追い返しました。その冬は、家族みんなで少しずつ痩せました。"]; } }
  ], "Wikipedia「人身売買」（人買いの語が多く見られるのは鎌倉・室町時代。飢饉のときの売買は特例とされた）") },
  { id: "yado", when: (s) => s.st === "kyomin" && s.region === "kamakura" && s.age >= 18 && s.year <= 1333, build: (s) => ev("番役の宿", "鎌倉番役で上ってきた田舎の御家人の一行が、宿を探しています。", [
    { label: "泊める", desc: "財↑ 縁↑", apply: (st) => { adj(st, { w: 0.5, en: 1 }); return ["泊めました。一行は、鎌倉の物の高さに文句を言いながら、毎晩しっかり食べていきました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。武士を泊めると、郎従と馬までついてきます。"] }
  ], "Wikipedia「大番役」（鎌倉大番役）") },
  { id: "tokuseiQ", once: true, when: (s) => s.st === "gokenin" && s.year === 1297 && s.age >= 20, build: (s) => ev("徳政令の噂", "幕府が、御家人の売った所領を元に戻せという命令を出したそうです。近所の御家人が、昔売った田を返せと買い主の家に乗り込んでいきました。", [
    { label: "自分も昔の売券を探す", desc: "財↑かも 縁↓", apply: (st) => { if (R() < 0.4) { adj(st, { w: 1.5 * sc(st), en: -2 }); return ["父の代に売った田の売券が見つかりました。買い主は凡下（武士でない者）だったので、取り戻せました。"]; } return ["売券を探しましたが、売った田は御家人どうしで、二十年以上前の話でした。戻りませんでした。"]; }, src: "Wikipedia「永仁の徳政令」（御家人が買主なら20年を過ぎた土地は返さない。非御家人・凡下が買主なら年限なく返す）" },
    { label: "これからは誰も貸してくれない、と心配する", desc: "才↑", apply: (st) => { adj(st, { sai: 1 }); return ["心配しました。御家人に銭を貸そうという借上は、これから減るかもしれません。"]; } }
  ]) }
];
/* ---------------- 親と祖父母 ---------------- */
// 庶民の戸籍の一つの戸には、母・庶母・姑などが同籍する例がある（同居していたかは議論がある）。
// 貴族は婿取りが多く、子は母方の家で育ち、外祖父（母方の祖父）が大きな後ろ盾になった。
function kinAliveP(age) { return age < 45 ? 0.8 : age < 55 ? 0.6 : age < 65 ? 0.38 : age < 75 ? 0.16 : 0.04; }
function makeKin(s, fatherKana) {
  const st = s.st, noble = isNoble(s) || st === "kanjin";
  const fa = Math.round(rnd(noble ? 22 : 19, noble ? 45 : 40)), ma = Math.round(rnd(15, Math.min(fa, 34)));
  const nmF = st === "kouzoku" ? { call: "帝" } : adultNm(st, "m", s.year - fa, s.region, { uji: s.nm && s.nm.uji, myoji: s.nm && s.nm.myoji, tsuji: s.nm && s.nm.tsuji });
  if (fatherKana && nmF && !nmF.call) nmF.kana = fatherKana;
  if (s.nm && s.nm.musume && nmF && nmF.kana) s.nm.musume = musumeOf(s.nm.myoji || "", nmF.kana);
  const momSt = st === "kouzoku" ? "kugyo" : st;
  const nmM = adultNm(momSt, "f", s.year - ma, s.region, {});
  const kin = [
    { rel: "父", sex: "m", age: fa, alive: true, nm: nmF, st },
    { rel: "母", sex: "f", age: ma, alive: true, nm: nmM, st: momSt }
  ];
  [["父方", fa, nmF], ["母方", ma, nmM]].forEach(([side, pa, pnm]) => {
    ["m", "f"].forEach(sx => {
      const ga = pa + Math.round(rnd(17, 30));
      const gst = side === "父方" ? st : momSt;
      if (R() < kinAliveP(ga)) kin.push({ rel: (sx === "m" ? "祖父" : "祖母"), side, sex: sx, age: ga, alive: true, st: gst,
        nm: st === "kouzoku" && side === "父方" ? { call: sx === "m" ? "院" : "女院" } : adultNm(gst, sx, s.year - ga, s.region, sx === "m" && side === "父方" ? { uji: pnm.uji, myoji: pnm.myoji } : {}) });
    });
  });
  return kin;
}
function kinName(k) { return nameOf(k.nm, 40, k.sex) || k.nm.call || ""; }
function kinLabel(k) { return (k.side ? k.side + "の" : "") + k.rel + (kinName(k) ? "「" + kinName(k) + "」" : ""); }
function kinOf(s, rel) { return (s.kin || []).find(k => k.rel === rel && k.alive); }
function parentsAlive(s) { return (s.kin || []).filter(k => (k.rel === "父" || k.rel === "母") && k.alive).length; }
// 住まいを共にしている年長の家族（ドット絵と家計に使う）
function kinAtHome(s) {
  if (!s.kin) return [];
  const noble = isNoble(s) || s.st === "kanjin";
  const home = s.st === s.birthStatus && s.region === s.birthRegion && !["so", "furo", "genin", "hinin"].includes(s.st);
  return s.kin.filter(k => {
    if (!k.alive) return false;
    if (s.age < 15) return noble ? (k.rel === "父" || k.rel === "母" || k.side === "母方") : (k.rel === "父" || k.rel === "母" || k.side === "父方");
    if (!home) return false;
    if (noble) return s.sex === "f" && (k.rel === "父" || k.rel === "母"); // 婿取り：娘は親の家に残る
    return k.rel === "父" || k.rel === "母" || (k.side === "父方");
  });
}
// 毎年：年をとり、亡くなることもある
// 毎年：年をとり、亡くなることもある
function kinYear(s) {
  if (!s.kin) return;
  const tags = s.ytags || new Set();
  const harsh = tags.has("famine") || tags.has("epidemic") ? 1.8 : 1;
  for (const k of s.kin) {
    if (!k.alive) continue;
    k.age++;
    const h = baseHazard(k.age) * (STATUS[k.st] ? STATUS[k.st].haz : 1) * harsh;
    if (R() < h) {
      k.alive = false; k.diedAt = s.age;
      s.flags.kinDeaths = (s.flags.kinDeaths || 0) + 1;
      const away = s.region !== s.birthRegion && s.age >= 15;
      if (!away && s.age >= 15 && (k.rel === "父" || k.rel === "母") && !awayFromKin(s)) s.flags.funeral = { who: k.rel + "の「" + (kinName(k) || "") + "」", kind: "parent" };
      log(s, (away ? "故郷から知らせが届きました。" : "") + kinLabel(k) + "が、数えで" + (k.age + 1) + "で亡くなりました。", "bad");
      adj(s, { hp: s.age < 15 && (k.rel === "父" || k.rel === "母") ? -3 : -1 });
      if (k.rel === "父" || k.rel === "母") {
        if (s.age < 15) {
          adj(s, { w: -0.25 * Math.max(0, s.wealth) });
          if (parentsAlive(s) === 0 && s.st !== "genin") log(s, "両親を亡くし、親類の家に引き取られることになりました。", "bad");
          if (isNoble(s)) adj(s, { en: -5 });
        } else if (k.rel === "父" && !["genin", "so", "hinin"].includes(s.st) && awayFromKin(s)) {
          log(s, "故郷の田と家は、" + (R() < 0.5 ? "兄弟" : "親類") + "が継ぎました。遠く離れて暮らすあなたには、知らせが届いただけです。", "n");
        } else if (k.rel === "父" && !["genin", "so", "hinin"].includes(s.st)) {
          // 武家は女子も含めた分割相続。鎌倉後期には女子への譲りは一期分になり、やがてなくなっていく
          const late = s.year >= 1280, daughter = s.sex === "f";
          const gain = Math.max(0.5, sc(s) * rnd(1, 4) * (daughter && late ? 0.4 : 1));
          s.wealth += gain;
          if (s.st === "gokenin" && s.sex === "m" && s.age >= 15) s.flags.sozokuAsk = 1;
          else if (daughter && (isBuke(s) || isNoble(s))) log(s, late ? "父の譲り状には、あなたの名もありました。ただし「一期分」、あなた一代限りの取り分です。死ねば、惣領に返します。" : "父の譲り状には、兄弟と並んで、あなたの名と取り分も書かれていました。娘も譲られるのが、武家の当たり前です。", "n", "Wikipedia「惣領制」（女子を含む分割相続）／「一期分」（後家・女子に一代限りで与えられた所領）");
          else if (isNoble(s) || s.st === "kanjin" || isBuke(s)) log(s, "父は譲り状を書き残していました。家財と所領の一部を受け継ぎました。", "n", "Wikipedia「譲状」");
          else log(s, "父の田と家財を受け継ぎました。", "n");
        } else if (k.rel === "母" && !["genin", "so", "hinin"].includes(s.st) && !awayFromKin(s) && (isNoble(s) || isBuke(s) || s.st === "kanjin")) {
          const gain = Math.max(0.3, sc(s) * rnd(0.5, 2));
          s.wealth += gain;
          log(s, "母も、自分の名で持っていた田を、譲り状で子どもたちに分けていました。その一部を受け継ぎました。", "n", "Wikipedia「惣領制」（女子も所領を分けられ、自ら譲った）");
        }
      }
      if (k.rel === "祖父" && k.side === "母方" && isNoble(s) && s.age < 20) { adj(s, { en: -6 }); log(s, "母方の祖父は、あなたのいちばんの後ろ盾でした。", "bad", "Wikipedia「外戚」"); }
    }
  }
}
// 子ども時代と、年老いた親にまつわる出来事
const KIN_EVENTS = [
  { p: 1, when: (s) => s.age === 0 && isNoble(s), src: "『紫式部日記』（五十日の祝い）ほか", fx: (s) => {
    const g = s.kin.find(k => k.rel === "祖父" && k.side === "母方" && k.alive);
    log(s, "生まれて五十日目の祝い（五十日の祝い）。" + (g ? "母方の祖父の「" + kinName(g) + "」" : "父") + "が、餅を口に含ませてくれました。", "good");
  } },
  { p: 0.45, once: "hakama", when: (s) => s.age >= 2 && s.age <= 6 && isNoble(s), src: "Wikipedia「袴着」", fx: (s) => { adj(s, { en: 2 }); log(s, "袴着の儀が行われ、初めて袴を着けました。家の者がみな集まり、成長を祝ってくれました。", "good"); } },
  { p: 0.35, once: "yumi", when: (s) => s.age >= 5 && s.age <= 9 && isBuke(s) && s.sex === "m", fx: (s) => { adj(s, { hp: 1, en: 1 }); log(s, "父に、小さな弓を作ってもらいました。最初の矢は、庭の鶏に当たりそうになりました。", "good"); } },
  { p: 0.18, when: (s) => s.age >= 4 && s.age < 13 && s.kin.some(k => k.rel === "祖母" && k.alive && storyFor(s, k)), fx: (s) => {
    const g = s.kin.find(k => k.rel === "祖母" && k.alive && storyFor(s, k));
    const st = storyFor(s, g); (g.told = g.told || []).push(st.id);
    log(s, kinLabel(g) + "が、" + st.t, "n", st.src);
  } },
  { p: 0.15, when: (s) => s.age >= 5 && s.age < 15 && s.kin.some(k => k.rel === "祖父" && k.alive) && oldStory(s), fx: (s) => {
    const g = s.kin.find(k => k.rel === "祖父" && k.alive); const h = oldStory(s);
    log(s, kinLabel(g) + "が、若いころの話をしてくれました。" + h.y + "年、" + h.name + "のときのことです。", "n", h.src);
  } },
  { p: 0.08, when: (s) => s.age >= 5 && s.age < 15 && isRural(s) && kinOf(s, "父"), fx: (s) => { adj(s, { hp: 1 }); log(s, "父の「" + kinName(kinOf(s, "父")) + "」に連れられて、田の水を見回りました。", "n"); } },
  { p: 0.08, when: (s) => s.age >= 5 && s.age < 15 && isRural(s) && kinOf(s, "母"), fx: (s) => log(s, "母の「" + kinName(kinOf(s, "母")) + "」が、夜遅くまで麻の糸を紡いでいました。年貢と一緒に納める布になります。", "n") },
  { p: 0.06, when: (s) => s.age >= 6 && s.age < 15 && isNoble(s) && s.kin.some(k => k.rel === "祖父" && k.side === "母方" && k.alive), src: "Wikipedia「外戚」", fx: (s) => { adj(s, { en: 2 }); log(s, "母方の祖父の屋敷で育てられています。祖父は、あなたの行く末を何かと気にかけてくれます。", "good"); } }
];
const STORIES = [
  { id: "kitsune", t: "昔話を聞かせてくれました。狐が女に化けて人の妻になり、正体がばれても夫に「来て寝よ」と言われた話です。", src: "『日本霊異記』上巻第2縁" },
  { id: "kobu", from: 1212, t: "昔話を聞かせてくれました。顔に瘤のある翁が、鬼の宴で踊りを見せたら、瘤を取ってもらえた話です。真似をした隣の翁は、瘤を二つにされました。", src: "『宇治拾遺物語』（鎌倉時代前期の成立と推定される説話集。「こぶとり爺さん」の話を収める）" },
  { id: "taketori", t: "竹の中から見つかった、かぐや姫の物語を聞かせてくれました。", src: "『竹取物語』" },
  { id: "soga", from: 1194, t: "富士の巻狩りの夜、曾我の兄弟が父の仇を討った話を聞かせてくれました。兄はその夜のうちに討たれ、弟も捕らえられて斬られました。祖母は、なぜか毎回泣きます。", src: "Wikipedia「曾我兄弟の仇討ち」（建久4年5月28日）" }
];
function storyFor(s, g) { return STORIES.find(x => !(g.told || []).includes(x.id) && (!x.from || s.year >= x.from)); }
function oldStory(s) {
  const g = s.kin && s.kin.find(k => k.rel === "祖父" && k.alive); if (!g) return null;
  const from = s.year - g.age + 15, to = s.year - 1;
  const c = HIST.filter(h => {
    const y = Array.isArray(h.y) ? h.y[0] : h.y;
    return y >= from && y <= to && (!h.reg || h.reg.includes(s.region)) && !h.when && /（[^）]*(乱|変|地震|飢饉|合戦|役|騒動|疫)[^）]*）/.test(h.t || "");
  });
  if (!c.length) return null;
  const h = c[c.length - 1];
  const m = (h.t.match(/（([^）]*)）/g) || []).pop();
  return { y: Array.isArray(h.y) ? h.y[0] : h.y, name: m ? m.slice(1, -1) : "大きな出来事", src: h.src };
}
function kinEvents(s) {
  if (!s.kin) return;
  for (const ev of KIN_EVENTS) {
    if (ev.once && s.flags["kin_" + ev.once]) continue;
    if (!ev.when(s) || R() >= ev.p) continue;
    if (ev.once) s.flags["kin_" + ev.once] = 1;
    const b = s.yearLogs.length; ev.fx(s);
    const esrc = typeof ev.src === "function" ? ev.src(s) : ev.src; if (esrc) for (let i = b; i < s.yearLogs.length; i++) if (!s.yearLogs[i].src) s.yearLogs[i].src = esrc;
  }
}
// 親（故郷の家）から離れて暮らしているか。親は生まれた土地にいるものとする
// 親（故郷の家）から離れて暮らしているか。親は生まれた土地にいるものとする
function awayFromKin(s) {
  if (s.region !== s.birthRegion) return true;
  if (["furo"].includes(s.st)) return true;
  if (s.st === "kugutsu" && s.birthStatus !== "kugutsu") return true;
  if (s.flags.exile > 0 || s.flags.cityUp) return true;
  return false;
}
// 弔い：身分と住む場所で葬り方が違う
function chFuneral(s, f) {
  const k = sc(s), kyo = s.region === "kyo", kama = s.region === "kamakura", upper = isNoble(s) || s.st === "kanjin" || isBuke(s);
  const o = [];
  if (s.st === "so") o.push({ label: "自ら経を読んで弔う", desc: "徳↑↑", apply: (st) => { adj(st, { toku: 5 }); return ["自ら枕経を読み、" + f.who + "を弔いました。"]; } });
  if (upper) {
    o.push({ label: kyo ? "鳥辺野で荼毘に付し、四十九日の法要を営む" : "荼毘に付し、僧を招いて法要を営む", desc: "財↓↓ 徳↑ 縁↑", apply: (st) => { adj(st, { w: -3 * k, toku: 6, en: 3 }); return [kyo ? f.who + "を鳥辺野で荼毘に付しました。煙が東山にたなびきました。" : f.who + "を荼毘に付し、僧を招いて法要を営みました。" + (isBuke(st) ? "一族と郎従が集まり、誰が次の惣領に従うかを、互いに目で確かめ合っていました。" : "")]; }, src: kyo ? "Wikipedia「鳥辺野」（京の葬送の地）" : undefined });
    o.push({ label: "簡素に土に葬る", desc: "財↓ 縁↓", apply: (st) => { adj(st, { w: -0.8 * k, en: -2 }); return [f.who + "を簡素に土に葬りました。家の格に見合わないと、陰で言われました。"]; } });
  } else if (s.st === "genin") {
    o.push({ label: "主人の言うとおり、村の外れに葬る", desc: "何も選べない", apply: () => [f.who + "は、主人の言いつけで、村の外れに葬られました。弔いの日も、仕事は休めませんでした。"] });
  } else if (s.st === "hinin") {
    o.push({ label: "仲間と野辺に送る", desc: "徳↑", apply: (st) => { adj(st, { toku: 3 }); return ["いつもは人の亡骸を運ぶ手で、" + f.who + "を野辺に送りました。"]; } });
    o.push({ label: "律僧に回向を頼む", desc: "徳↑↑", apply: (st) => { adj(st, { toku: 5 }); return ["律僧が来て、" + f.who + "のために経を読んでくれました。"]; } });
  } else if (kyo || kama) {
    o.push({ label: kyo ? "鳥辺野に葬る" : "町はずれの寺に頼んで葬る", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -0.8, toku: 2 }); return [f.who + "を、" + (kyo ? "鳥辺野" : "町はずれの寺") + "の土に葬りました。"]; } });
    o.push({ label: kyo ? "化野に送る" : "由比ヶ浜の砂に葬る", desc: "費えはかからない", apply: () => [kyo ? f.who + "を、化野へ送りました。化野は、亡骸を野に置いて弔う地です。" : f.who + "を、由比ヶ浜の砂に葬りました。浜には、同じように葬られた人が数えきれないほど眠っています。"], src: kyo ? "Wikipedia「化野」" : "Wikipedia「由比ヶ浜南遺跡」（中世の集団墓地。数千体の人骨）" });
  } else {
    o.push({ label: "僧を呼んで弔い、土に葬る", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -0.8, toku: 3 }); return ["旅の僧を呼んで念仏を唱えてもらい、" + f.who + "を土に葬りました。"]; } });
    o.push({ label: "村の墓地に葬る", desc: "財↓ わずか", apply: (st) => { adj(st, { w: -0.2 }); return [f.who + "を、村はずれの墓地に葬りました。"]; } });
  }
  return branch(s, "弔い", f.who + "を、どう弔いますか。", o);
}
function chKinCare(s, k) {
  const k1 = kinLabel(k);
  if (awayFromKin(s)) {
    return branch(s, "故郷からの知らせ", "故郷から、" + k1 + "が病に伏せっているという知らせが届きました。数えで" + (k.age + 1) + "。" + (kuniOf(s) && !kuniOf(s).near ? "故郷の" + kuniOf(s).n + "までは、何日もかかります。" : "故郷までは、何日もかかります。"), [
      { label: "故郷へ帰って看病する", desc: "財↓ 体↓ 徳↑ 道中は危うい", apply: (st) => { adj(st, { w: -Math.max(0.5, 1 * sc(st)), hp: -3, toku: 5, en: 1 }); addRisk(st, 0.015, "看病に帰る道中で", "急ぐ旅でした。"); k.cared = 1; return ["何日も歩いて故郷へ帰り、看病しました。"]; } },
      { label: "米や布を故郷へ送る", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -Math.max(0.3, 0.6 * sc(st)), toku: 2 }); return ["故郷へ向かう人に、米と布を託しました。届いたかどうかは、分かりません。"]; } },
      { label: "帰れない", desc: "徳↓", apply: (st) => { adj(st, { toku: -1 }); return ["帰れませんでした。遠い空の下で、無事を祈るだけです。"]; } }
    ]);
  }
  return branch(s, "老いた親", k1 + "が病に伏せっています。数えで" + (k.age + 1) + "。", [
    { label: "そばで看病する", desc: "体↓ 徳↑ 縁↑", apply: (st) => { adj(st, { hp: -3, toku: 4, en: 2 }); k.cared = 1; return ["つきっきりで看病しました。"]; } },
    { label: "僧を呼んで祈祷してもらう", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -Math.max(0.5, 1 * sc(st)), toku: 2 }); return ["僧を呼んで、祈祷してもらいました。"]; } },
    (isNoble(s) || s.st === "kanjin" || isBuke(s))
      ? { label: "いつもどおり務めに出る", desc: "徳↓", apply: (st) => { adj(st, { toku: -2 }); return ["看病は、家の者たちに任せました。"]; } }
      : { label: "いつもどおり働く", desc: "徳↓", apply: (st) => { adj(st, { toku: -2 }); return ["いつもどおり働きました。誰かが働かなければ、皆が飢えます。"]; } }
  ]);
}
/* ---------------- 1年の処理 ---------------- */
/* ---------------- 家計（世帯）と、財を元手にした稼ぎ ---------------- */
// 庶民は「働き手×1人あたりの稼ぎ − 食べる口」で収支を出す。幼い子が多い時期は赤字になりやすい
/* ---------------- 家計（世帯）と、財を元手にした稼ぎ ---------------- */
function household(s) {
  const home = s.children.filter(c => c.alive && !c.out && s.year - c.y >= 0);
  const spouse = s.married && s.spouseAlive && s.st !== "so";
  let workers = s.age >= 60 ? 0.5 : 1, mouths = 1;
  if (spouse) { workers += s.age >= 60 ? 0.5 : 1; mouths += 1; }
  for (const c of home) {
    const a = s.year - c.y;
    if (a < 10) mouths += 0.45;
    else if (a < 15) { mouths += 0.7; workers += 0.4; }
    else { mouths += 1; workers += 1; }
  }
  if (s.age >= 15 && s.kin && !isNoble(s) && s.st !== "kanjin") for (const k of kinAtHome(s)) { mouths += 1; workers += k.age < 60 ? 0.6 : 0.15; }
  const small = home.filter(c => s.year - c.y < 15).length;
  let extra = 0;
  if (isNoble(s)) extra = small * (s.sex === "f" ? 2.5 : 1.8);
  else if (s.st === "kanjin") extra = small * (s.sex === "f" ? 1 : 0.8);
  else if (s.st === "gozoku" || s.st === "gokenin" || s.st === "bushi") extra = (spouse ? 1.5 : 0) + small * 0.8;
  return { workers, mouths, extra, size: 1 + (spouse ? 1 : 0) + home.length };
}
function investments(s, tags) {
  const bad = tags.has("famine") || tags.has("disaster") || tags.has("war");
  if (s.loans > 0) {
    s.wealth += s.loans * 0.2;
    if (R() < (bad ? 0.35 : 0.12) * (1 - s.sai / 200)) {
      const loss = s.loans * rnd(0.2, 0.5); s.loans -= loss;
      log(s, bad ? "この年の災いで、貸した先の家々が返せなくなりました。夜逃げした家もあります。" : "貸した先の家が逃げ、貸した分の一部が戻りませんでした。", "bad");
    } else if (R() < 0.08) { adj(s, { en: -2 }); log(s, "利息の取り立てに回りました。隣人の目が、年々冷たくなっています。", "n"); }
  }
  if (s.flags.trade) {
    const t = s.flags.trade; s.flags.trade = 0;
    const back = t.amt * (bad ? rnd(0.2, 1.1) : rnd(0.4, 2.0));
    s.wealth += back;
    log(s, back >= t.amt ? t.ok + "（元手 " + fmtW(t.amt) + " 石 → " + fmtW(back) + " 石）" : t.ng + "（元手 " + fmtW(t.amt) + " 石 → " + fmtW(back) + " 石）", back >= t.amt ? "good" : "bad");
  }
  // 所領を質に入れた借り（借上）：毎年の利息。払えなくなると質流れ
  if (s.flags.shichi > 0) {
    s.wealth -= s.flags.shichi * 0.25;
    if (s.wealth < -2 * sc(s) && R() < 0.35) {
      s.flags.shichi = 0; s.flags.shichinagare = (s.flags.shichinagare || 0) + 1;
      if ((s.flags.shoryo || 0) > 0) s.flags.shoryo--;
      s.wealth = Math.max(s.wealth, 0); adj(s, { en: -6 });
      log(s, "利息が払えず、質に入れた所領が借上のものになりました（質流れ）。地頭職の証文は、もう借上の蔵の中です。", "bad", "Wikipedia「永仁の徳政令」（御家人所領の質入れ・売買）");
    }
  }
  if (s.flags.guard > 0) s.flags.guard--;
}
// 才（知恵と技）が稼ぎに効く割合。職人・商い・荘官・地頭の経営で大きい
function skillBonus(s) {
  if (isOfficial(s) || s.st === "genin" || s.st === "so") return 0;
  const craft = (s.plan && ["p_shoku", "z_sho", "p_kufu", "p_umi", "k_ryo", "k_kagyo"].includes(s.plan.id)) || s.flags.shokunin || (s.tier && ["ichi", "shoku", "kashiage"].includes(s.tier.id) && s.st === s.birthStatus);
  return s.sai / (craft ? 160 : 450);
}
function helpFromKin(s) {
  if (s.age < 15 || isNoble(s) || s.st === "kanjin" || s.st === "so") return;
  const tags = s.ytags || new Set(), poor = s.wealth < 5;
  const who = s.st === "genin" ? "同じ家の下人仲間" : s.st === "hinin" ? "宿の仲間" : isBuke(s) ? pick(["一族の者", "惣領の家", "烏帽子親"]) : pick(["親類", "近所の人", "昔なじみ", "同じ村の人"]);
  if (tags.has("famine") && poor && R() < s.en / 110) {
    adj(s, { hp: 5, w: 0.5 });
    for (const r of s.risks || []) if (/飢/.test(r.cause)) r.p *= 0.5;
    log(s, who + "が、自分たちも苦しいなかで、米を少し分けてくれました。", "good");
    return;
  }
  if (s.hp < 28 && (s.flags.careYear || -99) <= s.year - 3 && R() < s.en / 90) {
    s.flags.careYear = s.year; adj(s, { hp: 7 });
    log(s, "寝込んでいるあいだ、" + who + "が代わる代わる看病に来てくれました。", "good");
    return;
  }
  if (s.wealth < -3 && s.st !== "genin" && (s.flags.debtHelp || -99) <= s.year - 6 && R() < s.en / 160) {
    s.flags.debtHelp = s.year; s.wealth = s.wealth * 0.5;
    log(s, who + "が、借りの半分を肩代わりしてくれました。いつか返さなければなりません。たぶん。", "good");
  }
}
// 武士の日常の危険（私闘・待ち伏せ・夜討ち）。数値は推計できないためゲーム上の割り切り
function dailyViolence(s) {
  if (s.age < 15 || s.sex !== "m") return null;
  const e = (s.plan && s.plan.eff) || {};
  if (s.st === "bushi" || s.st === "gokenin" || s.st === "gozoku") {
    // 名のある小競り合いは chKassen で別に数えるので、ここは闇討ち・私闘・刀傷などの残り
    const base = s.st === "bushi" ? 0.01 : (s.st === "gokenin" ? 0.006 : 0.0045);
    const p = base * (e.war < 0 ? 0.75 : (e.war > 0 ? 1.25 : 1)) * (s.flags.goodHorse ? 0.85 : 1) * (s.flags.yoroi ? 0.85 : 1) * (s.flags.akuto ? 1.5 : 1);
    return { p, k: "bushi" };
  }
  return null;
}
function hpMult(s) { return clamp(1.6 - s.hp / 80, 0.45, 1.8); }

/* ---------------- 豊かになったあとの重み（財の吸い込み口） ---------------- */
// 財が増えるほど、出ていく先も増える。生まれた家の暮らしの手ざわりは変えず、その身分の「人並み」を超えた分にだけ掛ける。
// RICH_T：その身分で人並みとみなす財（規模 sc の何倍か）。これを超えた分に、毎年の割合で掛かる。数値はゲーム用の割り切り
const RICH_T = { kouzoku: 40, kugyo: 50, kizoku: 24, kanjin: 14, kyomin: 12, gokenin: 12, gozoku: 10, gyomin: 8, genin: 0, kugutsu: 12, hinin: 4, nomin: 8, so: 8, furo: 3, bushi: 5 };
function richT(s) {
  // 出家した人は、もとの家の格で数える（隠居して出家した人の蓄えまで、すぐに吸い上げはしない）
  const from = s.st === "so" && s.flags.shukkeFrom && STATUS[s.flags.shukkeFrom] ? s.flags.shukkeFrom : null;
  if (from && from !== "so") return Math.max(RICH_T.so, (RICH_T[from] || 6) * (STATUS[from].sc || 1));
  return (RICH_T[s.st] == null ? 6 : RICH_T[s.st]) * sc(s);
}
function richOver(s) { const t = richT(s); return t > 0 && s.wealth > t ? s.wealth / t : 0; }
const SRC_TOYAKU = "Wikipedia「頭役」（中世以後、宮座の頭人・頭屋の務め。神饌・神酒の調備や座衆の饗応など、経済的な負担の大きい頭務もあった）";
const SRC_UTOKU = "Wikipedia「有徳人」（中世の富裕層の呼称。富裕層が神仏から貪欲さを責められるのを恐れ、あるいは功徳を得るために寺社への喜捨を積極的に行ったことから。鎌倉時代後期から目立つようになった）";
function richUpText(s) {
  const st = s.st;
  if (isNoble(s)) return pick(["家が富むと、家司や侍、女房たちの数も増えます。給分、儀式の装束、寺社への寄進、公卿たちへの贈答。家の格に見合う暮らしは、財が増えるほど高くつきます。", "暮らし向きがよいと見られると、贈答の品も、仏事の布施も、一段上のものを求められます。見栄を張らないという見栄は、公家にはありません。"]);
  if (st === "kanjin") return "暮らしが楽になったと見るや、一族の者や家人が頼ってきます。役所の付き合いの贈答も、年々かさみます。";
  if (st === "gokenin") return pick(["所領が豊かになると、養う一族と郎従・下人も増えます。正月の椀飯、館の普請、氏神の祭り。惣領の家は、出ていく先が多いのです。", "羽振りのよい御家人の家には、一族の庶子たちが入れ替わり頼ってきます。番役の旅の支度も、一族の分までこちらで持つことになりました。"]);
  if (st === "gozoku" || st === "bushi") return "家が富むと、郎従と下人も増えます。養う口が増えた分だけ、蔵の減りも早くなります。";
  if (st === "so") return "蓄えのある僧には、寺の普請や仏事の費えが回ってきます。断れば、修行が足りないと言われます。";
  if (st === "hinin") return "宿の仲間が、蓄えのあるあなたを頼ってきます。施しを受けた身は、施さずにはいられません。";
  if (st === "nomin" || st === "gyomin") return "蔵に米が残る家には、村の祭りの頭役が回ってきます。神饌と酒、座の者へのもてなし。親類の無心も、断りきれません。";
  if (s.year >= 1270) return "暮らし向きがよくなると、親類や近所の無心、祭りの頭役、寺社の勧進が、あなたの家を名指しでやって来ます。富んだ者は「有徳人」と呼ばれ、喜捨を求められます。";
  return "暮らし向きがよくなると、親類や近所の無心、講や祭りの頭役が、あなたの家を名指しでやって来ます。";
}
function richUpSrc(s) {
  if (s.st === "gokenin") return "Wikipedia「椀飯」（鎌倉幕府では、有力な御家人が将軍に太刀・名馬・弓矢とともに椀飯を奉った）／「惣領制」（惣領が一族を率い、庶子もそれぞれ生計を営んだ）";
  if (s.st === "nomin" || s.st === "gyomin") return SRC_TOYAKU;
  if (["kyomin", "kugutsu"].includes(s.st)) return s.year >= 1270 ? SRC_UTOKU : SRC_TOYAKU;
  return undefined;
}
// 体面と付き合いの出費：人並みを超えた分に、毎年の割合で（財が多いほど割合も上がる）
function richUpkeep(s) {
  const t = richT(s), r0 = richOver(s);
  if (!r0 || s.st === "genin") return 0;
  const rate = clamp(0.002 + 0.007 * (r0 - 1) * (r0 - 1), 0.002, 0.14);
  const cut = (s.wealth - t) * rate;
  s.wealth -= cut;
  if (s.age >= 15 && (s.flags.richLogY || -99) <= s.year - 6 && cut >= 0.5 * sc(s)) { s.flags.richLogY = s.year; log(s, richUpText(s) + "（この一年の出費 財 −" + fmtW(cut) + "）", "n", richUpSrc(s)); }
  return cut;
}
// 財に比例する損：財が多いほど狙われやすく、なくすものも多い
const RICH_LOSS = [
  { id: "fire", w: 3, when: (s) => isCity(s), f: [0.25, 0.5], t: (s) => s.region === "kamakura" ? "谷あいの家々に火が回り、あなたの家も焼けました。鎌倉は谷ごとに家が建て込んでいて、一度火が出ると止まりません。財のある家ほど、燃えるものも多いのです。" : "近くの小屋から出た火が、風にあおられて屋敷まで来ました。蔵の中身の多くが灰になりました。財のある家ほど、燃えるものも多いのです。" },
  { id: "fire2", w: 1.5, when: (s) => !isCity(s) && s.st !== "furo", f: [0.2, 0.4], t: () => "納屋から火が出て、蓄えた米と道具が焼けました。蔵を建て増したばかりでした。" },
  { id: "goto", w: 3, when: () => true, f: [0.2, 0.45], t: () => "財があるという噂が立ち、夜討ちの強盗に狙われました。押し入った者たちは、どこに何がしまってあるかを、よく知っていました。", fx: (s) => addRisk(s, 0.01, "夜討ちに遭って", "蔵の鍵を渡すのが、少し遅れました。") },
  { id: "kashi", w: (s) => (s.loans || 0) > 0 ? 4 : 0, when: (s) => (s.loans || 0) > 0, f: [0.1, 0.25], t: () => "貸し付けていた先が、そろって返せなくなりました。証文は残りましたが、銭は戻りません。", fx: (s) => { s.loans *= 0.4; } },
  { id: "mushin", w: 2, when: (s) => !isNoble(s) && s.st !== "so" && s.st !== "hinin", f: [0.2, 0.35], t: () => "暮らし向きがよいと聞いて、遠い親類が次々に頼ってきました。貸したものは、まず返ってきません。" },
  { id: "zangen", w: 1.5, when: (s) => s.st === "gokenin" || s.st === "gozoku" || isNoble(s) || s.st === "kanjin", f: [0.3, 0.5], t: (s) => isBuke(s) ? "羽振りのよさをねたむ者の讒言で、所領の年貢の一部を差し押さえられました。疑いが晴れたころには、蔵は空でした。" : "あなたの家の富をねたむ者の讒言で、勘気を被りました（勘事）。許しを請う贈り物に、蔵の財の多くが消えました。", src: (s) => isBuke(s) ? undefined : "Wikipedia「勘事」（上官の譴責を受けて出仕の差し止めなどの処分を受けること。天皇からのものを勅勘という）" },
  { id: "akuto", w: 2.5, when: (s) => s.year >= 1260 && s.year <= 1340 && ["kinai", "saigoku", "kyushu", "michinoku"].includes(s.region) && ["gozoku", "gokenin", "nomin", "so", "kyomin"].includes(s.st), f: [0.25, 0.5], t: () => "悪党が、荘園の倉や富んだ家を狙って押し入りました。蔵の米も銭も、馬に積んで運ばれていきました。", src: () => "Wikipedia「悪党」（13世紀後半以降、悪党は畿内・東北・九州などで活発になり、荘園領主に抵抗した）" },
  { id: "kanjin", w: 2, when: (s) => s.year >= 1270 && ["kyomin", "nomin", "gozoku", "gyomin", "kugutsu"].includes(s.st), f: [0.15, 0.3], t: () => "勧進の聖が、橋と寺の修理のためにと、富んだ家を一軒ずつ回っています。あなたの家の名は、帳面のいちばん上にありました。断れば、仏罰の噂が立ちます。", src: () => SRC_UTOKU, fx: (s) => adj(s, { toku: 3 }) },
  { id: "fune", w: 2, when: (s) => s.st === "gyomin" || (s.st === "kyomin" && s.region === "kamakura"), f: [0.25, 0.45], t: () => "荷を積んだ舟が、沖で沈みました。積荷の大半は、あなたの財でした。" },
  { id: "tera", w: 2, when: (s) => s.st === "so", f: [0.2, 0.4], t: () => "庵に盗人が入り、寄進された銭と仏具が持ち去られました。仏は、盗人を止めてくれませんでした。" }
];
function richLoss(s) {
  const r0 = richOver(s);
  if (!r0 || s.age < 18 || s.st === "genin") return null;
  const p = clamp(0.003 + 0.005 * (r0 - 1), 0.003, 0.035);
  if (R() >= p) return null;
  const pool = RICH_LOSS.filter(x => x.when(s)).map(x => ({ w: typeof x.w === "function" ? x.w(s) : x.w, x })).filter(x => x.w > 0);
  if (!pool.length) return null;
  const L = wpick(pool).x;
  const lost = s.wealth * rnd(L.f[0], L.f[1]);
  s.wealth -= lost;
  if (L.fx) L.fx(s);
  if (L.id === "fire" || L.id === "fire2") s.flags.fireY = s.year;
  log(s, L.t(s) + "（財 −" + fmtW(lost) + "）", "bad", L.src ? L.src(s) : undefined);
  s.flags.lossMem = { id: L.id, y: s.year };
  return L.id;
}
// 御家人が番役や公事の費えを払えないとき：所領を質に入れて借上から借りる
function bukeBorrow(s, why) {
  if (s.st !== "gokenin" || s.wealth >= 0 || s.flags.shichi > 0) return "";
  const amt = Math.round((-s.wealth + 2 * sc(s)) * 10) / 10;
  s.flags.shichi = amt; s.wealth += amt;
  return why + "の費えが足りず、所領を質に入れて、借上から銭を借りました（借り 財 " + fmtW(amt) + "。利息は毎年）。";
}
// 公卿・諸大夫の家領の荘園：地頭の押領と、地頭請・下地中分（荘園領主の側の損）
function shoenCutMul(s) { return isNoble(s) && s.flags.shoenCut ? 1 - Math.min(0.4, 0.08 * s.flags.shoenCut) : 1; }
const SRC_JITOUKE = "Wikipedia「地頭請」（毎年一定額の上納を条件に、地頭が荘園の管理・年貢の徴収を任された）／「下地中分」（地頭請でも年貢の未進が多かったため、領主と地頭で下地を分けた。和与による中分が多く、領主側が譲歩することが多かったと見られる）";
function chOryo(s) {
  const k = sc(s), y = s.year;
  const cut = (st, n) => { st.flags.shoenCut = Math.min(5, (st.flags.shoenCut || 0) + n); };
  const o = [
    { label: "地頭請にして、毎年決まった額だけ納めさせる", desc: "以後、家領の実入り↓（定額になる）", apply: (st) => { cut(st, 1); return ["地頭と契約を交わし、毎年決まった額を納めさせることにしました（地頭請）。豊作の年の取り分は、地頭のものです。決まった額のほうも、ときどき届きません。"]; } },
    { label: "下地を分けて、半分は確かに押さえる（和与中分）", desc: "使いと交渉の費え。以後、家領の実入り↓ しばらく揉めごとが減る（財 " + fmtW(1.5 * k) + "）", disabled: s.wealth < 1.5 * k, reason: "財が足りない", apply: (st) => { st.wealth -= 1.5 * k; cut(st, 1); st.flags.oryoAt = st.age + 14; return ["地頭と話し合い、荘園の田と山を分けることにしました（下地中分）。分け目の杭は、地頭の側に寄って打たれた気がします。"]; } },
    { label: (y >= 1221 ? "六波羅" : "鎌倉") + "に訴え出る", desc: "訴訟の費え。勝てば家領は守れる。負ければ損が重なる（財 " + fmtW(3 * k) + "）", disabled: s.wealth < 3 * k, reason: "財が足りない", apply: (st) => {
      st.wealth -= 3 * k;
      if (R() < 0.35 + st.sai / 400) { adj(st, { en: 2 }); return ["訴え出て、何年もかけて勝ちました。地頭には、年貢を元どおり納めよとの下知が出ました。守られるかどうかは、また別の話です。"]; }
      cut(st, 1); adj(st, { en: -2 }); return ["訴え出ましたが、裁きは地頭寄りでした。訴訟の費えだけが、きれいに消えました。"];
    } },
    { label: "目をつぶる", desc: "以後、家領の実入り↓↓", apply: (st) => { cut(st, 2); return ["目をつぶることにしました。家領の荘園から届く年貢は、年ごとに細っていきます。"]; } }
  ];
  return branch(s, "家領の荘園 ― 地頭の押領", "家領の荘園の預所から、知らせが来ました。地頭が年貢を押さえて、京へ送ってこないといいます。地頭の後ろには、鎌倉がいます。", o, SRC_JITOUKE);
}
// 分割相続：子が一人前になるたび、御家人の所領は分けられて細くなる
const SRC_BUNKATSU = "Wikipedia「惣領制」（女子も含めた分割相続。新規の開発が一段落すると、分割された所領は細分化に向かった）／「永仁の徳政令」（御家人の凋落は、元寇の負担に加え、分割相続による中小御家人の零細化と貨幣経済の進展による）";
function bukeSplit(s) {
  if (s.st !== "gokenin" || (s.flags.shoryo || 0) < 2 || s.age < 30) return;
  const c = s.children.find(k => k.alive && !k.out && s.year - k.y === 15 && !k.bunkatsu);
  if (!c || R() >= (s.year >= 1300 ? 0.35 : 0.55)) return;
  c.bunkatsu = 1; s.flags.shoryo--; const lost = s.wealth > 0 ? s.wealth * 0.15 : 0; s.wealth -= lost;
  log(s, "子の" + childName(c, s.year) + "が一人前になり、" + (c.sex === "f" ? "女子分" : "庶子分") + "として郷を一つ分け与えました（地頭職 一か所↓" + (lost > 0 ? "・財 −" + fmtW(lost) : "") + "）。分けるたびに、家は細くなります。", "n", SRC_BUNKATSU);
}

/* ---------------- 下がる出来事（失脚・解官・改易・降格） ---------------- */
// 上がった人ほど、落ちる先がある。段が高いほど起きやすい。同じ人に続けて起きないよう、5年はあける
const SRC_GEKAN = "Wikipedia「解官」（官職を解くこと。罪を犯した官人は、一定期間ののち位階を数等降格させた上で再叙任された）／「勘事」（上官の譴責を受けて出仕の差し止めなどの処分を受けること）";
function fallLog(s, t, id, src) { s.yearLogs.push({ age: s.age, year: s.year, t, k: "bad", pre: "失脚", src, fall: id }); s.flags.fallY = s.year; s.flags.falls = (s.flags.falls || 0) + 1; }
function fallYear(s) {
  if (!s.alive || s.age < 18 || s.forceDeath || (s.flags.fallY || -99) > s.year - 5 || s.flags.exile > 0) return;
  const m = s.sex === "m", f = s.flags;
  if (isOfficial(s) && s.st !== "kouzoku" && s.rank >= 9) {
    const p = 0.004 + 0.0035 * (s.rank - 9) + (s.en < 30 ? 0.004 : 0);
    if (R() >= p) return;
    if (R() < 0.5) { f.ro = 0; adj(s, { en: -6 }); s.wealth *= 0.9; fallLog(s, pick(["院の勘気を被り、出仕を差し止められました（勘事）。積み上げてきた労は、一からやり直しです。", "儀式の作法を一つ違え、出仕を差し止められました（勘事）。日記に書かれたので、百年は言われ続けます。"]), "kanji", SRC_GEKAN); return; }
    s.rank--; s.juryo = 0; f.ro = 0;
    const lostOff = f.sangi ? "参議" : f.kurodo ? "蔵人" : f.tenjo ? "殿上の籍" : "";
    if (f.sangi) f.sangi = 0; else if (f.kurodo) f.kurodo = 0; else if (f.tenjo && R() < 0.5) f.tenjo = 0;
    adj(s, { en: -8 }); s.wealth *= 0.85;
    fallLog(s, pick(["あなたを除こうとする者の讒言で、罪を問われました。", "鎌倉の意向で、院の近臣たちがまとめて退けられ、あなたもその中に入っていました。", "仕える院が亡くなり、後ろ盾を失いました。新しい院の近臣たちは、あなたの席を欲しがっていました。"]) + "官を解かれ" + (lostOff ? "（" + lostOff + "も失いました）" : "") + "、位も" + RANKS[s.rank] + "に下げられました（解官）。", "gekan", SRC_GEKAN);
    return;
  }
  if (["kugyo", "kizoku", "kanjin"].includes(s.st) && !m && f.nyobo) {
    const lv = nyoboLv(s);
    if (R() >= 0.005 * lv + 0.003) return;
    if (f.naishi) { f.naishi--; f.ro = 0; adj(s, { en: -5 }); fallLog(s, "御所での女房どうしの争いに敗れ、" + NAISHI[f.naishi + 1] + "の職を退くことになりました。今は、" + NAISHI[f.naishi] + "として仕えています。", "nyobo"); }
    else { f.nyobo = 0; f.ro = 0; adj(s, { en: -6 }); fallLog(s, "仕えていた女院が亡くなり、御所は閉じられました。女房たちは、それぞれの家へ戻されました。あなたも、その一人です。", "nyobo"); }
    return;
  }
  if (s.st === "gokenin" && m) {
    const i = bukeStep(s);
    const p = 0.003 + 0.004 * (i - 2) + ((f.shoryo || 0) >= 3 ? 0.003 : 0);
    if (R() >= p) return;
    if (i === 4) { f.shugodai = 0; f.koI = -1; adj(s, { en: -5 }); fallLog(s, "守護が替わり、新しい守護は、自分の家人を守護代に据えました。あなたは守護代を解かれました。", "shugodai", "Wikipedia「守護代」（守護の家臣の中から任じられる、守護の代理）"); return; }
    if (i === 3) { f.onsho = 0; f.koI = -1; f.shoryo = Math.max(0, (f.shoryo || 1) - 1); s.wealth *= 0.8; adj(s, { en: -6 }); fallLog(s, "あなたの新恩をねたむ者の讒言で、新恩の地頭職を召し上げられました。恩賞は、取り上げることもできるものでした。", "onsho"); return; }
    if ((f.shoryo || 0) > 0) { f.shoryo--; s.wealth *= 0.7; adj(s, { en: -8 }); fallLog(s, "御家人役を怠ったと咎められ、所領の一部を没収されました（地頭職 一か所↓）。番役の費えを惜しんだつもりは、なかったのですが。", "botsu", "Wikipedia「御家人」（分割相続や御家人役の増加などの負担に耐えきれず所領を失った「無足の御家人」がいた）"); }
    return;
  }
  if (s.st === "gozoku" && m && f.onshoLand && R() < 0.012) { f.onshoLand = 0; f.land = Math.max(0, (f.land || 1) - 1); adj(s, { en: -4 }); fallLog(s, "恩賞で賜った郷に、もとの持ち主の一族が軍勢を連れて戻ってきました。郷は、取り返されました。", "onshoLand"); return; }
  if (s.st === "so" && f.sect) {
    const lv = sectLv(s);
    if (lv < 2 || R() >= 0.003 * lv) return;
    f.sl = lv - 1; f.ro = 0; if (f.sect === "kenmitsu" && m) f.sogo = Math.max(0, f.sl - 2); adj(s, { en: -5 });
    fallLog(s, pick(["寺の内紛で、あなたを推した一派が敗れました。", "大衆の訴えで、寺の務めを退くことになりました。", "檀那の家が没落し、後ろ盾を失いました。"]) + "今は「" + sectStepName(s, f.sl) + "」に戻っています。", "so");
    return;
  }
  if (s.st === "kyomin") {
    if (f.kashi && R() < 0.01) { f.kashi = 0; f.kashiGokenin = 0; s.wealth *= 0.5; s.loans = (s.loans || 0) * 0.3; fallLog(s, "貸し倒れが重なり、借上の店をたたみました。証文の束だけが残りました。", "kashi", "Wikipedia「借上 (中世)」"); return; }
    if (f.daiku && R() < 0.008) { f.daiku = 0; s.wealth *= 0.8; fallLog(s, "雇い主が、大工職を別の大工に与えてしまいました。大工職は、譲られたり売り買いされたりもするものです。", "daiku", "Wikipedia「番匠」（大工職は雇主によって補任されたが、譲与や売買によって移動することがあった）"); }
    return;
  }
  if (s.st === "gyomin" && f.tone && R() < 0.007) { f.tone = 0; adj(s, { en: -4 }); fallLog(s, "津料の取り分をめぐって浦の者たちと揉め、刀禰を降ろされました。", "tone"); return; }
  if (s.st === "kugutsu" && f.choja && R() < 0.01) { f.choja = 0; s.wealth *= 0.7; fallLog(s, "宿の者たちが、若い者を新しい長者に立てました。あなたは、長者の家を出ることになりました。", "choja"); return; }
  if (s.st === "hinin" && m && (f.hl || 0) >= 5 && R() < 0.012) { f.hl = 4; f.ro = 0; fallLog(s, "本寺の命で、長吏の座を追われました。宿の中にも、あなたを除きたい者がいたようです。", "chori", "Wikipedia「長吏 (賎民)」（本寺の支配のもと、末宿ごとに長吏が統率した）"); }
}

/* ---------------- 職を変えるときの出費と危うさ ---------------- */
// c：支度の財（いまの身分の規模 sc の何倍か）、f：しくじる確率、borrow：財が足りなければ借りて進む（足りないと選べないものは borrow なし）
// irr：後戻りできないこと。fail：しくじったときの成り行き（数年のうちに起きる）
// 家業を継ぐ・その身分で当たり前の年季奉公や弟子入り（一人前の分岐）・嫁入りは、出費も危うさもない
const CAREER_RISK = {
  city: { c: 0.8, f: 0.2, borrow: 1, why: "道中の費えと、町で最初の宿を借りる銭", fail: "town" },
  yashiki: { c: 0, f: 0.12, ichiFree: 1, fail: "yashiki" },
  rodo: { c: 1.2, f: 0.15, borrow: 1, why: "弓と腹巻と馬具を自分でそろえる", fail: "rodo" },
  hijiri: { c: 0, f: 0, irr: "寺の籍もなく、もとの暮らしにも戻れない" },
  shukke: { c: 1.5, f: 0, borrow: 1, why: "得度と受戒の布施", irr: "髪を下ろせば、俗世の身分には戻れない" },
  ama: { c: 1, f: 0, borrow: 1, why: "得度の布施と、尼寺への寄進", irr: "髪を下ろせば、俗世の身分には戻れない" },
  funanori: { c: 0, f: 0.15, ichiFree: 1, fail: "funanori" },
  banjo: { c: 0, f: 0.18, ichiFree: 1, fail: "hamon" },
  kashi: { c: 0, f: 0.18, ichiFree: 1, fail: "kashi" },
  dengaku: { c: 1.5, f: 0.3, borrow: 1, why: "腰鼓と装束をそろえ、座の者に入れてもらう礼", fail: "gei" },
  hisagi: { c: 0.5, f: 0.18, borrow: 1, why: "最初の品を仕入れる元手", fail: "hisagi" },
  shira: { c: 1.5, f: 0.3, borrow: 1, why: "師への礼と、水干・立烏帽子の支度", fail: "gei" },
  nomin: { c: 0.8, f: 0.2, borrow: 1, why: "種籾と農具、田を請ける礼", fail: "nomin" },
  inujinin: { c: 0.5, f: 0.15, borrow: 1, why: "仲間に入る礼と柿色の衣", fail: "hinin" },
  kawara: { c: 0, f: 0.15, fail: "hinin" },
  tennoji: { c: 0.3, f: 0.1, borrow: 1, why: "摂津までの道中", fail: "hinin" },
  jishu: { c: 0, f: 0, irr: "時衆に加われば、家も村も捨てていく" },
  zaikyo: { c: 3, f: 0.15, why: "京に宿所を構え、郎従を養う費え", fail: "zaikyo" },
  mushadokoro: { c: 2, f: 0.25, why: "上洛の支度と京の宿所", fail: "zaikyo" },
  saisen: { c: 3, f: 0.25, why: "一族と郎従を連れて移る費え", fail: "saisen" },
  akuto: { c: 0, f: 0 },
  kanto: { c: 3, f: 0.25, why: "下向の支度と、鎌倉で屋敷を借りる費え", fail: "kanto" },
  monzeki: { c: 4, f: 0, why: "師の僧への入室の礼と、寺への寄進", irr: "出家すれば、家督も官位も弟に譲ることになる" },
  shisei: { c: 0, f: 0, irr: "一度臣籍に下れば、親王には戻れない" },
  hoshinno: { c: 4, f: 0, why: "入寺の支度と、寺への寄進", irr: "出家すれば、俗世には戻れない" }
};
function careerRisk(id, mode, s) {
  const r = CAREER_RISK[id];
  if (!r) return null;
  const heavy = mode === "mid" || mode === "heir";
  if (r.ichiFree && !heavy) return { cost: 0, f: r.f, fail: r.fail, ichiFree: 1 };
  const k = sc(s);
  const cost = Math.round((r.ichiFree ? 0.8 : r.c) * k * (heavy ? 1.6 : 1) * 10) / 10;
  return { cost, f: r.f ? Math.min(0.5, r.f * (heavy ? 1.5 : 1)) : 0, borrow: !!r.borrow || !!r.ichiFree, why: r.why || "支度の費え", irr: r.irr, fail: r.fail };
}
function careerTag(rk) {
  if (!rk) return "";
  const a = [];
  if (rk.cost > 0) a.push("財 " + fmtW(rk.cost));
  if (rk.f > 0 && rk.fail) a.push("しくじることもある");
  if (rk.irr) a.push("後戻りできない");
  return a.length ? "（" + a.join("・") + "）" : "";
}
// 選んだときに払う。足りなければ借りて進む（借りはそのまま利息がふくらむ）
function careerPay(x, rk) {
  const out = [];
  if (!rk) return out;
  if (rk.cost > 0) {
    const have = Math.max(0, x.wealth);
    x.wealth -= rk.cost;
    if (have >= rk.cost) out.push(rk.why + "に、財 " + fmtW(rk.cost) + " を使いました。");
    else { out.push(rk.why + "が足りず、" + (isCity(x) ? "借上" : "親類や名主") + "から財 " + fmtW(rk.cost - have) + " を借りました。返せなければ、利息がふくらみます。"); x.flags.cdebt = { y: x.year, who: isCity(x) ? "借上" : "貸してくれた親類" }; }
  }
  if (rk.f > 0 && rk.fail) x.flags.ctry = { id: rk.fail, y: x.year + 1 + Math.floor(R() * 3), p: rk.f, st0: x.st, r0: x.region };
  return out;
}
// 支度の借り：返し終えるか、取り立てが来るか
function careerDebt(s) {
  const d = s.flags.cdebt;
  if (!d || !s.alive || s.forceDeath || s.year <= d.y) return;
  if (s.wealth >= 0) { s.flags.cdebt = null; log(s, "道を変えたときの支度の借りを、ようやく返し終えました。利息のほうが、元の額より多かった気がします。", "n"); return; }
  if (s.year - d.y >= 2 && R() < 0.3) { const c = 0.3 * sc(s); s.wealth -= c; adj(s, { en: -2 }); log(s, d.who + "が、道を変えたときの支度の借りを取り立てに来ました。返せる分はなく、利息だけが増えました（財 −" + fmtW(c) + "）。", "bad"); if (s.year - d.y >= 8) s.flags.cdebt = null; }
}
// しくじり：数年のうちに、うまくいかなかったことが分かる
function careerTrial(s) {
  const t = s.flags.ctry;
  if (!t || s.year < t.y || !s.alive || s.forceDeath) return;
  s.flags.ctry = null;
  if (R() >= t.p) return;
  const f = s.flags, back = () => { if (t.st0 && STATUS[t.st0] && t.st0 !== "so") { s.st = t.st0; s.region = t.r0 || s.region; } };
  const L = (txt, src) => { s.yearLogs.push({ age: s.age, year: s.year, t: txt, k: "bad", pre: "しくじり", src, fall: "career" }); };
  switch (t.id) {
    case "town": if (s.st !== "kyomin") return; s.wealth -= 0.8; adj(s, { hp: -4, en: -3 }); if (R() < 0.5 && t.st0 && t.st0 !== "kyomin") { back(); L("町では雇ってくれる先が見つからず、食い詰めて、もとの土地へ戻りました。迎えた者たちの目は、冷たいものでした。"); } else L("町では雇ってくれる先がなかなか見つからず、借りた宿代ばかりがかさみました。"); return;
    case "yashiki": if (s.st !== "kyomin") return; adj(s, { en: -4 }); L("屋敷の奥向きの者と折り合いが悪く、暇を出されました。町の雑役で食いつなぐことになりました。"); return;
    case "rodo": if (s.st !== "bushi") return; f.rodo = 0; adj(s, { en: -5, hp: -3 }); if (R() < 0.5) { back(); if (s.st === "bushi") s.st = "furo"; L("主人の勘気を被り、館を追い出されました。弓は取り上げられ、もとの暮らしに戻るしかありませんでした。"); } else { s.st = "furo"; f.rodo = 0; L("主人の勘気を被り、館を追い出されました。帰る場所もなく、流れ者になりました。"); } return;
    case "funanori": if (!f.funanori) return; f.funanori = 0; adj(s, { hp: -3 }); L("嵐で船が流されかけ、問丸から暇を出されました。浦に戻って、また網を繕っています。"); return;
    case "hamon": if (!f.banjo || f.banjo >= 2) return; f.banjo = 0; adj(s, { en: -4 }); L("棟梁に破門されました。墨壺を一つ、割ってしまったのです。番匠の道は、ここで終わりです。", "Wikipedia「番匠」"); return;
    case "kashi": if (!f.kashiTsukai || f.kashi) return; f.kashiTsukai = 0; adj(s, { en: -3 }); L("取り立ての銭を数え違えて、借上の家を追い出されました。弁償の分は、借りとして残りました。"); s.wealth -= 0.6; return;
    case "gei": if (s.st !== "kugutsu" || f.mei || f.choja) return; f.dengaku = 0; f.shira = 0; s.wealth -= 0.8; if (t.st0 !== "kugutsu") { back(); if (s.st === "kugutsu") s.st = "kyomin"; } L("芸が身につかず、師に見放されました。装束の借りだけが残り、もとの暮らしに戻りました。"); return;
    case "hisagi": if (!f.hisagi) return; f.hisagi = 0; s.wealth -= 0.4; L("得意先がつかず、仕入れの元手を食いつぶしました。売り歩くのは、しばらくやめることにしました。"); return;
    case "nomin": if (s.st !== "nomin") return; adj(s, { en: -4 }); if (R() < 0.5) { s.st = "furo"; L("村に受け入れてもらえず、請けた田も取り上げられました。また流れ者に戻りました。"); } else { s.wealth -= 0.6; L("村の者に受け入れてもらえず、田は痩せたところばかり回されました。"); } return;
    case "hinin": adj(s, { en: -4, hp: -2 }); f.inujinin = 0; f.kawara = 0; L("仲間のしきたりに背いたと言われ、追い出されました。元の宿の外で、また物乞いをしています。"); return;
    case "zaikyo": if (!f.zaikyo && !f.mushadokoro) return; f.zaikyo = 0; f.mushadokoro = 0; s.wealth -= 1.5 * sc(s); s.region = t.r0 && t.r0 !== "kyo" ? t.r0 : "togoku"; L("京の宿所と郎従の費えが続かず、国許に戻りました。費えの借りが残りました。"); return;
    case "saisen": if (s.st !== "gokenin") return; f.shoryo = Math.max(0, (f.shoryo || 1) - 1); s.wealth *= 0.6; adj(s, { en: -4 }); L("土地の荘官たちとの争いに敗れ、移った先の郷の一部を押さえられました。訴えても、裁きが出るのは何年も先です。", "Wikipedia「地頭」（現地の荘官・名主と、新たに来た地頭の争い）"); return;
    case "kanto": if (s.region !== "kamakura" || !(f.kantoKo || f.kamaBugyo)) return; f.kantoKo = 0; f.kamaBugyo = 0; s.region = "kyo"; adj(s, { en: -5 }); s.wealth -= 1 * sc(s); L("鎌倉では居場所が得られず、京へ戻りました。京の公家仲間は、何も聞かずに迎えてくれました。聞かないのが、いちばん冷たいのです。"); return;
  }
}

function prepareYear(s) {
  const a = s.age, q = s.queue;
  s.branchThisYear = false;
  const m = s.sex === "m";
  const bk = (b) => { if (b) { q.push(b); s.branchThisYear = true; } };
  // 取り立て・恩賞（武功が次の段に届いた翌年）
  if (s.flags.risePending) { s.flags.risePending = 0; const ri = riseInfo(s); if (isWarrior(s) && ri && ri.need && ri.cur >= ri.need) bk(chRisshin(s)); }
  // そのほかの生まれの段（宮仕え・女子分・借上・宿の長者・長吏・宗派の段など）
  if (s.flags.lp && !s.branchThisYear) { const k = s.flags.lp; s.flags.lp = 0; bk(ladderBranch(s, k)); }
  // 出家した翌年：宗派を選ぶ
  if (s.st === "so" && !s.flags.sect && a >= 13 && !s.branchThisYear) bk(chSect(s));
  if (s.st === "so" && s.flags.sect && !s.branchThisYear) bk(sectYearEvent(s));
  // 武家の後家：家の差配
  if ((s.st === "gokenin" || s.st === "gozoku") && !m && s.married && !s.spouseAlive && s.flags.lastLoss === "death" && !s.flags.gokeAsked && a >= 20 && !s.branchThisYear) { s.flags.gokeAsked = 1; bk(chGoke(s)); }
  // 元服・裳着（公家）
  if (a === 12 && (isNoble(s) || s.st === "kanjin") && !s.flags.genpuku) bk(chGenpuku(s));
  // 元服（武家）・武家の娘の一人前
  if (a === 13 && m && (s.st === "gokenin" || s.st === "gozoku") && !s.flags.genpuku) bk(chGenpukuBuke(s));
  if (a === 14 && !m && (s.st === "gokenin" || s.st === "gozoku") && !s.flags.coming) bk(chComingBukeF(s));
  // 庶民の一人前
  if (a === 15 && !s.flags.careerAsked && ICHI_ST.includes(s.st) && !(s.sex === "f" && (s.st === "gokenin" || s.st === "gozoku"))) bk(chIchinin(s));
  // 政変
  for (const P of POLITICS) {
    if (P.y !== s.year || s.flags["pol_" + P.id] || !polAffected(s, P)) continue;
    if (polChoiceEligible(s, P)) { q.unshift(polChoice(s, P)); s.branchThisYear = true; }
    else if (s.age >= 6) polAuto(s, P);
  }
  // 蒙古襲来（九州の武士）
  if ((s.year === 1274 || s.year === 1281) && s.region === "kyushu" && m && a >= 15 && a < 60 && (s.st === "gokenin" || s.st === "gozoku" || s.st === "bushi") && s.flags.mokoFought !== s.year) bk(chMoko(s));
  // 恩賞の沙汰がない（元寇の翌年）
  if ((s.year === 1275 || s.year === 1282) && s.flags.mokoFought && !s.flags.mokoBack && !s.flags.onsho && !s.flags.onshoAsked && (s.st === "gokenin" || s.st === "gozoku") && R() < 0.7) { s.flags.onshoAsked = 1; bk(chOnsho(s)); }
  // 譲り状（御家人の父の死）
  if (s.flags.sozokuAsk && !s.branchThisYear) { s.flags.sozokuAsk = 0; bk(chSozoku(s)); }
  // 小競り合い（武家の男）
  if (!s.branchThisYear && R() < fightP(s)) bk(chKassen(s));
  // 地域の大事件（百姓・漁民）
  if (["nomin", "gyomin"].includes(s.st) && a >= 15 && !s.branchThisYear) {
    const b = regionBranch(s);
    if (b) bk(b);
    else if (s.flags.badY === s.year - 1 && s.wealth < 2 * sc(s) && (s.flags.hungerAt || -99) <= a - 6 && R() < 0.5) { s.flags.hungerAt = a; bk(chHunger(s)); }
    else if (s.st === "nomin" && a >= 20 && !s.flags.jitoAsked && s.year >= 1190 && R() < 0.08) { s.flags.jitoAsked = 1; bk(chJito(s)); }
  }
  if (s.flags.funeral && a < 15) s.flags.funeral = null;
  if (!s.branchThisYear) {
    if (s.hp < 22 && s.st !== "so" && a >= 25 && !s.flags.sickAsked) { s.flags.sickAsked = 1; bk(chSick(s)); }
    else if (s.wealth < -4.5 && ["nomin", "gyomin", "kyomin"].includes(s.st) && a >= 15 && (s.flags.escAsked || 0) <= a - 5) { s.flags.escAsked = a; bk(chEscape(s)); }
    else if (s.st === "genin" && a >= 14 && s.plan && s.plan.eff.escape && R() < s.plan.eff.escape) {
      bk(branch(s, "人生の分岐点 ― 逃亡", "見張りが手薄な夜が来ました。今なら逃げられそうです。", [
        { label: "逃げる", desc: "成功すれば流れ者。失敗すれば…", apply: (st) => {
          if (R() < 0.6) { st.st = "furo"; st.region = pick(["kinai", "togoku", "saigoku", "kyushu", "michinoku"].filter(r => r !== st.region)); return ["逃げ切りました。" + REGION[st.region] + "で、名前を変えて暮らし始めました。"]; }
          adj(st, { hp: -15 }); addRisk(st, 0.08, "逃亡に失敗して", "連れ戻され、ひどく打たれました。"); return ["捕まりました。"];
        } },
        { label: "やめておく", desc: "今夜は見送る", apply: () => ["やめておきました。明日も同じ朝が来ます。"] }
      ]));
    }
    else if (isOfficial(s) && !(s.flags.exile > 0) && s.rank >= 9 && s.rank <= 13 && s.juryo === 0 && a >= 28 && (s.flags.juryoAsked || -99) <= a - 8 && R() < 0.08 + s.en / 500 + (s.flags.juryoHouse ? 0.08 : 0)) { s.flags.juryoAsked = a; bk(chJuryo(s)); }
    else if (isNoble(s) && a >= 20 && s.year >= 1200 && s.year <= 1336 && (s.flags.oryoAt || -99) <= a && R() < 0.06) { s.flags.oryoAt = a + 7; bk(chOryo(s)); }
    else if ((!s.married || (!s.spouseAlive && s.flags.widowedAt != null && a - s.flags.widowedAt >= 1)) && (s.st !== "so" || (s.flags.sect === "shinran" && m)) && a >= (s.sex === "f" ? 13 : 15) && a <= (s.marriages > 0 ? 48 : 40) && !s.kokumo && R() < marryChance(s)) bk(chMarry(s));
    else if (a >= 18 && s.kin && R() < 0.06 && s.kin.some(k => k.alive && (k.rel === "父" || k.rel === "母") && k.age >= 50 && !k.cared)) { const k = s.kin.find(k => k.alive && (k.rel === "父" || k.rel === "母") && k.age >= 50 && !k.cared); k.cared = 1; bk(chKinCare(s, k)); }
    else if (s.flags.funeral && a >= 15) { const f = s.flags.funeral; s.flags.funeral = null; bk(chFuneral(s, f)); }
    else if (s.st === "nomin" && a >= 20 && !s.flags.riseAsked && !s.flags.myoshu && !(s.tier && s.tier.id === "myoshu") && s.wealth >= 18 && ((s.loans || 0) >= 4 || s.flags.land > 0)) { s.flags.riseAsked = 1; bk(chRise(s)); }
    else if (a >= 14 && R() < ({ so: 0.26, bushi: 0.26, kyomin: 0.26, genin: 0.3, kizoku: 0.18, kugyo: 0.18, kouzoku: 0.18, kanjin: 0.2, gokenin: 0.24, hinin: 0.28, kugutsu: 0.3 }[s.st] || 0.2)) {
      const yt = yearTags(s);
      const pool = SMALL.filter(e => e.when(s) && !blocked(e, yt) && !(s.flags["ev_" + e.id] && e.once));
      if (pool.length) {
        const e = wpick(pool.map(x => ({ w: (x.w || 1) / (1 + 2.5 * (s.flags["ev_" + x.id] || 0)), x }))).x;
        const b = Object.assign({ kind: "event", evId: e.id }, e.build(s));
        const prev = s.mem && s.mem[e.id];
        if (prev) b.lead += "（" + agoText(s.age - prev.a) + "にも同じようなことがあり、そのときは「" + prev.l + "」を選びました。）";
        s.flags["ev_" + e.id] = (s.flags["ev_" + e.id] || 0) + 1;
        bk(b);
      }
    }
    else if (MID_ST.includes(s.st) && a >= 20 && a <= 45 && (s.flags.midN || 0) < 2 && (s.flags.midAt || -99) <= a - 8 && R() < 0.03 && chMidCareerOk(s)) bk(chMidCareer(s));
    else if (s.st !== "so" && a >= 50 && a % 5 === 2 && R() < 0.45) {
      bk(branch(s, "人生の分岐点 ― 出家", "数えで" + (a + 1) + "。白髪も増え、来世のことを考えるようになりました。", [
        { label: "出家する", desc: "徳↑↑ 俗世の身分は手放す", apply: (st) => shukke(st, false) },
        { label: "まだ早い", desc: "俗世にとどまる", apply: () => ["まだ早いと思いました。この時代、それなりに遅い年齢です。"] }
      ]));
    }
    else if (s.married && !s.spouseAlive && s.flags.lastLoss === "death" && s.st !== "so" && s.flags.widowedAt === a - 1 && a >= 30 && R() < 0.5) {
      bk(branch(s, "人生の分岐点", "連れ合いの四十九日が明けました。", [
        { label: "出家して菩提を弔う", desc: "徳↑↑", apply: (st) => shukke(st, false) },
        { label: "俗世で生きていく", desc: "再婚もありうる", apply: () => ["俗世で生きていくことにしました。"] }
      ]));
    }
  }
  // 節目の賭け（数年に一度）
  if (!s.branchThisYear && a >= 16 && (s.flags.kakeAt || -99) <= a - KAKE_GAP && R() < KAKE_P) bk(chKake(s));
  q.push(() => planPrompt(s));
}
function marryChance(s) {
  if (s.flags.saio > 0) return 0;
  if (s.st === "kouzoku" && s.sex === "f") return s.flags.dokushin ? 0 : (s.flags.wantMarry ? 0.1 : 0.03); // 内親王の結婚はまれだった
  let p = 0.12 + s.en / 400 + (s.plan && s.plan.eff.marry ? s.plan.eff.marry : 0);
  if (s.flags.wantMarry) p += 0.15;
  if (s.marriages > 0) p *= 0.85;
  if (s.age > 30) p *= 0.6;
  if (s.st === "genin") p = 0.1;
  return clamp(p, 0, 0.7);
}

function runYear(s) {
  s.risks = s.risks || [];
  s.lastRisk = riskOf(s);
  nameMilestones(s);
  ensurePlan(s);
  const a = s.age, e = (s.plan && s.plan.eff) || {};
  const before = { hp: s.hp, sai: s.sai, en: s.en, toku: s.toku };

  // 過ごし方の効果
  if (s.plan && a >= 3) {
    adj(s, { hp: e.hp || 0, sai: e.sai || 0, en: e.en || 0, toku: e.toku || 0 });
    if (e.risk) addRisk(s, e.risk, e.riskC, e.riskD);
    if (e.nembutsu) s.flags.nembutsu = 1;
    if (e.nyobo && s.sex === "f" && !s.flags.nyobo && s.age >= 14 && s.en >= nyoboNeed0(s) && R() < (s.birthStatus === "kanjin" ? 0.16 : 0.1) && s.wealth < nyoboFee(s)) { if (!s.flags.nyoboFeeLog) { s.flags.nyoboFeeLog = 1; log(s, "宮仕えの口がありましたが、女房装束の支度ができず、見送りました（財 " + fmtW(nyoboFee(s)) + " ほど要る）。", "bad", "Wikipedia「十二単」（女房装束。平安時代後期に成立した公家の女性の正装）"); } }
    else if (e.nyobo && s.sex === "f" && !s.flags.nyobo && s.age >= 14 && s.en >= nyoboNeed0(s) && R() < (s.birthStatus === "kanjin" ? 0.16 : 0.1)) { s.wealth -= nyoboFee(s); s.flags.nyobo = 1; s.flags.ro = 0; nameMilestones(s); riseLog(s, "女房として" + (s.year >= 1200 && R() < 0.5 ? "女院" : "院") + "の御所に出仕することになりました。「" + s.nm.nyobo + "」と呼ばれます。本名で呼ばれることは、もうありません。", "出仕", "Wikipedia「女房名」／「女房」（院政期には実家の家格による序列が浸透した。鎌倉時代から南北朝前期には女院が同時に10名以上いた時期もあり、仕える女房も多かった）"); }
    if (s.plan.id === "p_shoku" && s.sex === "m" && s.st === "kyomin" && !s.flags.banjo) s.flags.banjo = 1;
    if (e.free && R() < e.free) { s.st = "nomin"; s.wealth = 0; log(s, "長年の働きを認められ、主人から解き放たれました。今日からは、年貢を納める側です。", "good"); }
    if (e.akuto) s.flags.akuto = 1;
    if (e.kamaBugyo && !s.flags.kamaBugyo && R() < 0.2) { s.flags.kamaBugyo = 1; s.region = "kamakura"; log(s, "鎌倉に下り、幕府の奉行人として、訴訟の文書を書く役につきました。", "good"); }
    if (e.kagyo && R() < 0.5) { const kg = kagyoOf(s); if (kg) log(s, pick(kg.work), "n"); }
    if (e.kama && s.st === "gokenin" && R() < 0.04) { s.flags.shoryo = (s.flags.shoryo || 0) + 1; s.flags.onsho = 1; log(s, "御所での勤めぶりが認められ、新たに郷の地頭職を与えられました（新恩給与）。", "good", "Wikipedia「御家人」"); }
    if (e.sosho && s.st === "gokenin" && R() < 0.05) { if (R() < 0.5) { s.flags.shoryo = (s.flags.shoryo || 0) + 1; log(s, "長い訴訟に勝ち、争っていた郷を手に入れました。", "good", "Wikipedia「問注所」"); } else { adj(s, { en: -2 }); log(s, "長い訴訟に負けました。証文の束は、焚きつけにするには多すぎます。", "bad"); } }
  }

  // 経済
  const d2 = STATUS[s.st];
  const hh = household(s);
  const ecoTags = yearTags(s);
  let inc, up;
  const hhMode = !!(d2.wpw && s.age >= 15);
  const tMul = s.tier && s.st === s.birthStatus ? s.tier.inc : 1;
  if (hhMode) { inc = d2.wpw * tMul * hh.workers * rnd(0.75, 1.25); up = hh.mouths; }
  else { inc = d2.income * tMul * rnd(0.75, 1.25) * (s.age < 15 && s.kin ? [0.72, 0.88, 1][parentsAlive(s)] : 1); up = d2.upkeep + hh.extra; }
  if (s.st === "so" && s.flags.nobleMonk) inc = 35 * rnd(0.8, 1.2);
  if (s.st === "so" && s.flags.sogo) inc += [0, 15, 35, 70][s.flags.sogo];
  if (s.st === "kouzoku" && s.flags.shogun) inc += 80;
  if (isOfficial(s)) inc += rankIncome(s.rank) * 0.8;
  if (s.juryo > 0) inc += 60 * rnd(0.5, 1.5);
  if (s.flags.kamaBugyo && s.st === "kanjin") inc += 4;
  if (s.st === "gokenin") inc *= 0.55 + 0.25 * Math.min(6, s.flags.shoryo || 0);
  if (s.st === "gokenin" && s.flags.shugodai) inc += 4; // 守護代の得分
  if (s.flags.joJito && s.st === "gokenin") inc += 3;
  if (s.flags.noSeedY === s.year) inc *= 0.5;
  if (s.flags.ox) inc += 0.6;
  if (s.flags.tools) inc += 0.35;
  if (s.flags.mugi || e.nimo) inc += 0.4;
  if (s.flags.myoshu && s.st === "nomin") inc += 1.5;
  if (s.flags.konden) inc += 3 * s.flags.konden;
  if (s.st === "gozoku" && e.kai) s.flags.kaiYears = (s.flags.kaiYears || 0) + 1;
  if (s.st === "gozoku" && s.flags.kaiYears) inc += Math.min(10, s.flags.kaiYears * 0.8);
  if (s.flags.land) inc += s.flags.land * (isBuke(s) ? 1.2 * sc(s) : 0.55);
  if (s.flags.genin) inc += s.flags.genin * 0.7;
  if (s.st === "gyomin" && s.flags.bigboat) inc += 0.8;
  if (s.st === "kyomin" && s.flags.shop) inc += 0.7;
  if (s.st === "kugutsu" && s.flags.inzen) inc += 4;
  if (s.flags.nyobo) inc += 5;
  inc += ladderIncome(s);
  if (s.flags.akuto && !["so", "genin"].includes(s.st)) inc += 0.4 * sc(s);
  inc *= shoenCutMul(s); // 家領の荘園に地頭が入り込んだ分
  if (e.inc) inc *= (1 + e.inc);
  inc *= 1 + skillBonus(s);
  if (e.gamble) inc *= rnd(0.3, 2.0);
  if (s.st === "so" && s.flags.nobleMonk) up = 22;
  if (s.flags.exile > 0) inc *= 0.3;
  s.wealth += inc - up;
  investments(s, ecoTags);
  if (s.flags.suikoDebt) { s.wealth -= s.flags.suikoDebt; s.flags.suikoDebt = 0; }
  // 借り（利息）
  if (s.wealth < 0 && s.st !== "genin") {
    if (!s.flags.suiko) { s.flags.suiko = 1; log(s, isCity(s) ? "食べる米が尽き、借上から銭を借りました。利息は、なかなかのものです。" : "食べる米が尽き、名主から利息つきで米を借りました（出挙）。", "bad", isCity(s) ? "Wikipedia「借上 (中世)」" : "Wikipedia「出挙」（中世にも私出挙が続いた）"); }
    s.wealth = Math.max(s.wealth * 1.3, -25 * sc(s));
    if (s.wealth < -1) adj(s, { hp: -2 });
  }
  if (s.st === "genin") s.wealth = 0;
  // 豊かになったあとの重み：体面と付き合いの出費、財に比例する損
  richUpkeep(s);
  richLoss(s);
  // 国守の任期
  if (s.juryo > 0) {
    if (R() < 0.08) { adj(s, { en: -6 }); s.juryo = 0; log(s, "任国の地頭と争いになり、国守の任を解かれました。地頭の後ろには、鎌倉がいます。", "bad"); }
    else { s.juryo--; if (s.juryo === 0) log(s, "国守の任期が終わりました。任国には、一度も行きませんでした。", "n"); }
  }

  // 史実
  s.ytags = yearTags(s);
  for (const h of HIST) {
    if (!histMatch(h, s)) continue;
    if (h.t) { log(s, h.t, h.k || "hist", h.src); (s.seenHist = s.seenHist || []).push(HIST.indexOf(h)); }
    if (h.epi) epidemic(s, h.epi);
    if (h.fx) h.fx(s);
    kgCollect(s, h);
    if (s.forceDeath) break;
  }
  kgEmit(s);
  // 武士の日常の危険
  const dv = dailyViolence(s);
  if (dv) {
    const c = pick([["私闘で討たれて", "恨みを買った覚えは、数えきれないほどありました。"], ["待ち伏せにあって", "馬を下りた先に、相手の郎従がいました。"], ["刀傷が膿んで", "かすり傷のはずでした。"]]);
    addRisk(s, dv.p, c[0], c[1]);
  }
  // 郎従・御家人の戦（その土地で戦乱がある年）
  if ((s.st === "bushi" || (s.st === "gokenin" && s.sex === "m" && a >= 16 && a < 60)) && s.ytags.has("war") && !s.forceDeath) {
    addRisk(s, (s.st === "bushi" ? 0.05 : 0.035) * (s.flags.yoroi ? 0.8 : 1), s.st === "bushi" ? "主人の戦で討たれて" : "合戦で討たれて", s.st === "bushi" ? "郎従は、主人より先に前へ出るものでした。" : "名乗りを上げたところまでは、覚えています。");
    if (s.st === "bushi") log(s, "主人に従って戦に出ました。生きて帰れただけで十分です。" + gainKo(s, 3), "bad");
    else log(s, "一族と郎従を率いて、戦に出ました。" + gainKo(s, 3), "n", "Wikipedia「御家人」（奉公＝戦時の従軍）");
  }
  // 永仁の徳政令（1297）：質流れ・売却した所領が戻る
  if (s.year === 1297 && !s.forceDeath) {
    if (s.st === "gokenin" && s.flags.shichinagare > 0) { s.flags.shoryo = (s.flags.shoryo || 0) + s.flags.shichinagare; s.flags.tokuseiBack = s.flags.shichinagare; s.flags.shichinagare = 0; adj(s, { en: 3 }); log(s, "徳政令のおかげで、借上に取られていた所領が戻ってきました。借上の顔が見ものでした。", "good", "Wikipedia「永仁の徳政令」（非御家人・凡下が買主なら年限なく元の領主へ）"); }
    if (s.st === "gokenin" && s.flags.shichi > 0) { s.flags.shichi = 0; log(s, "質に入れていた所領の借りも、徳政で帳消しになりました。ただ、これからは御家人に銭を貸す者がいなくなるでしょう。", "good", "Wikipedia「永仁の徳政令」（債権・債務の訴訟は受理しない）"); }
    if ((s.tier && s.tier.id === "kashiage" && s.st === s.birthStatus) || (s.st === "kyomin" && s.flags.kashiGokenin)) { s.wealth *= 0.6; s.loans = (s.loans || 0) * 0.3; log(s, "徳政令で、御家人の所領を担保にした貸し付けが、まとめて焦げつきました。", "bad", "Wikipedia「永仁の徳政令」"); }
    else if ((s.loans || 0) > 0 && s.st !== "gokenin") { const lost = s.loans * 0.4; s.loans -= lost; log(s, "徳政令で、貸し借りの訴えは受け付けないことになりました。返さなくても訴えられないと知った借り手たちが、返すのをやめました（貸し付け −" + fmtW(lost) + "）。", "bad", "Wikipedia「永仁の徳政令」（債権・債務の争いに関する訴訟は受理しない）"); }
    const bought = (s.flags.gkBuy || []).filter(y0 => y0 > 1277).length;
    if (s.st === "gokenin" && bought > 0 && (s.flags.land || 0) > 0) { const n = Math.min(bought, s.flags.land); s.flags.land -= n; s.flags.gkBuy = (s.flags.gkBuy || []).filter(y0 => y0 <= 1277); adj(s, { en: -2 }); log(s, "徳政令で、二十年たたないうちに買い取った御家人の所領は、元の持ち主に返すことになりました。売券は、ただの紙になりました（買い取った所領 " + kanjiNum(n) + "か所を返す）。", "bad", "Wikipedia「永仁の徳政令」（売却・質流れした御家人所領は元の領主へ。買主が御家人で20年を過ぎたものは除く）"); }
  }
  if (s.year === 1297 && s.yearLogs.some(l => /徳政/.test(l.t || ""))) kgAdd(s, "永仁の徳政令", "tokusei");
  // 元弘の乱のその後（公家）：後醍醐に従った者は、1333年に返り咲く
  if (s.year === 1333 && s.flags.polLater_genko && !s.flags.genkoDone && !s.forceDeath) {
    s.flags.genkoDone = 1;
    if (s.flags.polLater_genko === "lose") { s.flags.exile = 0; s.region = "kyo"; adj(s, { en: 12 }); if (isOfficial(s) && s.rank < rankCap(s)) s.rank++; log(s, "後醍醐天皇が京に戻り、笠置に従ったあなたは、罪を赦されたうえに引き立てられました。負けた側が、二年で勝った側になりました。", "good", "Wikipedia「元弘の乱」「建武の新政」"); }
    else if (s.flags.polLater_genko === "win") { adj(s, { en: -8 }); log(s, "後醍醐天皇が京に戻りました。持明院統の側についたあなたは、肩身の狭い思いをしています。", "bad", "Wikipedia「建武の新政」"); }
  }
  if (s.year === 1334 && s.flags.genkoJoin && !s.flags.genkoJoinDone && !s.forceDeath) { s.flags.genkoJoinDone = 1; if (R() < 0.3) { adj(s, { en: 6, w: 3 }); log(s, "鎌倉攻めの手柄を申し立て、わずかな恩賞をもらいました。申し立ての書き方を、隣の名主に教わりました。", "good"); } else log(s, "鎌倉攻めの恩賞を申し立てましたが、沙汰はありませんでした。恩賞の申し立ては、京で山のように積まれているそうです。", "n", "Wikipedia「二条河原の落書」（安堵・恩賞・本領ハナルヽ訴訟）"); }
  if (s.year === 1334 && s.st === "gokenin" && !s.flags.bakumetsu && !s.forceDeath && s.age >= 10) { s.flags.bakumetsu = 1; log(s, "鎌倉の幕府は、もうありません。所領を安堵してもらう相手が、天皇の綸旨に変わりました。綸旨の偽物も出回っているそうです。", "n", "Wikipedia「二条河原の落書」（謀綸旨）／「建武の新政」"); }
  // 縁：困ったときに頼れる人
  if (!s.forceDeath) helpFromKin(s);
  // 政変の決着
  if (!s.forceDeath) for (const P of POLITICS) if (P.y === s.year) polResolve(s, P);
  // 流罪からの赦免
  if (s.flags.exile > 0 && !s.forceDeath) {
    s.flags.exile--;
    if (s.flags.exile === 0) { s.region = "kyo"; adj(s, { en: 4 }); log(s, "罪を赦されて、京に戻ることを許されました。", "good"); }
  }

  // ランダムイベント
  if (!s.forceDeath) {
    let n = 0;
    for (const ev of shuffle(EVENTS)) {
      if (n >= 2) break;
      if (!ev.when(s) || blocked(ev, s.ytags)) continue;
      if (R() < ev.p) { const b = s.yearLogs.length; ev.fx(s); n++; if (ev.tag) s.ytags.add(ev.tag); const esrc = typeof ev.src === "function" ? ev.src(s) : ev.src; if (esrc) for (let i = b; i < s.yearLogs.length; i++) if (!s.yearLogs[i].src) s.yearLogs[i].src = esrc; }
    }
  }

  if (s.ytags && (s.ytags.has("bad_harvest") || s.ytags.has("famine") || s.ytags.has("drought") || s.ytags.has("flood"))) s.flags.badY = s.year;
  if (!s.forceDeath && s.alive) callbacks(s);
  if (!s.forceDeath && s.alive) kakeLater(s);
  if (!s.forceDeath && s.alive) joyYear(s);
  ladderTick(s);
  fallYear(s);
  careerTrial(s);
  careerDebt(s);
  bukeSplit(s);
  if (!s.flags.spendHint && a >= 15 && s.st !== "genin" && s.wealth >= 3 * sc(s)) { s.flags.spendHint = 1; log(s, "財が少し貯まってきました。画面下の「財を使う」から、いつでも使い道を選べます。", "n"); }
  if (a === 50 && !s.flags.raiseHint) {
    s.flags.raiseHint = 1;
    const d = s.toku + (s.st === "so" ? 15 : 0) + (s.flags.rinju ? 10 : 0) + (s.flags.nembutsu ? 10 : 0);
    if (d >= 58) log(s, "寺の僧に「あなたなら極楽往生も夢ではない」と言われました。お布施の後だったので、お世辞かもしれません。", "n");
    else if (d >= 30) log(s, "寺の僧に来世の話をされました。このままなら、たぶんまた人に生まれるだろう、とのことです。極楽はもう少し先です。", "n");
    else log(s, "寺の僧があなたの顔を見て、黙って地獄の絵解きを始めました。", "bad");
  }
  if (isOfficial(s) && s.age >= 15 && !s.forceDeath && !(s.flags.exile > 0)) promote(s);

  family(s);
  kinYear(s);
  kinEvents(s);

  // 加齢
  if (a >= 40) adj(s, { hp: -0.6 });
  if (a >= 55) adj(s, { hp: -0.8 });
  if (a >= 65) adj(s, { hp: -1.2 });
  if (s.wealth > 5 * sc(s) && a >= 5) adj(s, { hp: 0.4 });
  if (s.hp < 45 && a < 50) adj(s, { hp: 0.8 });

  markHard(s);
  if (s.flags.fireY === s.year) kgAdd(s, wareki(s.year) + "の火事", "fire");
  // 死亡判定
  let dead = null;
  if (s.forceDeath) dead = s.forceDeath;
  if (!dead && (s.hp <= 0 || s.hpZeroY === s.year)) dead = exhaustedDeath(s);
  if (!dead) {
    const h = baseHazard(a) * hazOf(s) * hpMult(s) * (s.flags.abata ? 0.97 : 1);
    const all = shuffle([{ p: h, cause: null }].concat(s.risks));
    for (const r of all) {
      if (R() < r.p) {
        if (!r.cause) { const nc = naturalCause(s); dead = { cause: nc.c, desc: nc.d }; }
        else dead = { cause: r.cause, desc: r.desc };
        break;
      }
    }
  }
  // 初めての一生：数え15になるまでは、病や災いに遭っても死には至らない（newLife の guardChild）
  if (dead && s.guard && a < 14) {
    dead = null; s.forceDeath = null; s.hpZeroY = null; s.hp = Math.max(s.hp, 12);
    log(s, pick(["熱を出して、何日も寝込みました。危ういところでしたが、持ちこたえました。", "ひどい病にかかりました。家の者が夜通し看病し、どうにか持ちこたえました。"]), "bad");
  }
  if (dead) {
    const rk = s.lastRisk || { reasons: [] };
    s.lastYear = { hp: Math.round(s.hp), wealth: s.wealth, tags: [...(s.ytags || [])], reasons: rk.reasons, level: rk.level };
    s.alive = false; s.cause = dead.cause; s.causeDesc = dead.desc;
    log(s, "数えで" + (a + 1) + "、" + dead.cause + "により死去。", "death");
  }
  kgKeep(s);
  s.risks = [];
  s.delta = { hp: s.hp - before.hp, sai: s.sai - before.sai, en: s.en - before.en, toku: s.toku - before.toku };
}
// 身分ごとの死にやすさ。鎌倉の町は少し高め（由比ヶ浜南遺跡の人骨による推計は、出生時平均余命24.0年）
function hazOf(s) { return STATUS[s.st].haz * (s.region === "kamakura" ? 1.05 : 1); }
function exhaustedDeath(s) {
  s.hp = 0;
  const t = s.ytags || new Set();
  if (t.has("famine") || t.has("bad_harvest") || t.has("drought") || s.flags.noSeedY === s.year) return { cause: "飢え", desc: "食べるものが尽き、体も尽きました。" };
  if (s.st === "genin") return { cause: "飢えと疲れ", desc: "働きづめの体が、とうとう持ちませんでした。主人は、代わりの下人の値を気にしていました。" };
  if (s.age < 5) return { cause: "衰弱", desc: "小さな体が、持ちこたえられませんでした。" };
  if (s.age >= 60) return { cause: "老衰", desc: "体が、静かに尽きました。" };
  return { cause: "衰弱", desc: "体が、もう持ちませんでした。" };
}

/* ---------------- 今年の危うさ（見積もり）と養生 ---------------- */
// これから始まる一年に、どれくらい命の危険があるかの目安。実際の判定とは別の、プレイヤー向けの見積もり
/* ---------------- 今年の危うさ（見積もり）と養生 ---------------- */
function riskOf(s) {
  if (!s.alive) return { p: 0, level: 0, reasons: [] };
  const a = s.age, tags = yearTags(s), reasons = [];
  if (s.hp <= 0) return { p: 1, level: 3, label: "とても危うい", reasons: ["体が尽きている"] };
  let p = baseHazard(a) * hazOf(s) * hpMult(s);
  if (a < 5) reasons.push("幼さ");
  else if (a >= 50) reasons.push("老い");
  if (s.hp < 30) reasons.push("体の弱り");
  const e = (s.plan && s.plan.eff) || {};
  if (e.risk) { p += e.risk; reasons.push("過ごし方（" + (e.riskC || "危険な仕事") + "）"); }
  const dv = dailyViolence(s);
  if (dv) { p += dv.p; reasons.push("武士の私闘"); }
  if (tags.has("epidemic")) { p += s.flags.abata ? 0.02 : 0.08; reasons.push("疫病の流行"); }
  if (tags.has("famine")) { const poor = !(isNoble(s) || s.wealth > 20); p += poor ? 0.07 : 0.01; reasons.push("飢饉"); }
  if (tags.has("war")) { p += (s.st === "bushi" || s.st === "gokenin") ? 0.06 : 0.02; reasons.push("戦乱"); }
  if (tags.has("disaster")) { p += 0.02; reasons.push("災害"); }
  if (s.wealth < -1 && s.st !== "genin") { p += 0.01; reasons.push("借財と飢え"); }
  if (s.sex === "f" && s.married && s.spouseAlive && a >= 14 && a <= 42) { p += 0.004; reasons.push("お産"); }
  const level = p < 0.015 ? 0 : p < 0.035 ? 1 : p < 0.07 ? 2 : 3;
  return { p, level, label: ["穏やか", "やや危うい", "危うい", "とても危うい"][level], reasons };
}
function yojoInfo(s) {
  if (!s.alive || s.age < 6) return null;
  const noble = isNoble(s) || s.st === "kanjin" || isBuke(s);
  const cost = s.st === "genin" ? 0 : (noble ? 2 * sc(s) : 0.6);
  const label = s.st === "so" ? "経を読み、身を慎む" : s.st === "genin" ? "隙を見て体を休める" : noble ? "薬師を呼んで養生する" : "薬草を煎じて養生する";
  return { cost, label, done: s.flags.yojoYear === s.year, can: s.flags.yojoYear !== s.year && (cost === 0 || s.wealth >= cost) };
}
// その年に一度だけ。体を少し戻す
function yojo(s) {
  const y = yojoInfo(s);
  if (!y || !y.can) return null;
  s.flags.yojoYear = s.year;
  s.wealth -= y.cost;
  const know = s.st === "genin" ? 0 : Math.floor(s.sai / 25);
  const gain = (s.st === "genin" ? 3 : 6) + know;
  adj(s, { hp: gain });
  if (s.st === "genin" && R() < 0.3) adj(s, { hp: -4 });
  const t = s.st === "genin" ? (R() < 0.3 ? "隙を見て休もうとしましたが、見つかって叱られました。" : "隙を見て、少し体を休めました。") :
    s.st === "so" ? "経を読み、身を慎んで過ごしました。" : y.cost > 1 ? "薬師を呼び、宋渡りの薬を飲んで、しばらく体を休めました。" : "山で採れた薬草を煎じて飲み、しばらく体を休めました。" + (know >= 2 ? "どの草が効くか、あなたはよく知っています。" : "");
  const l = { age: s.age, year: s.year, t, k: "choice" };
  s.logs.push(l);
  return l;
}
function planHint(eff) {
  const out = [], f = (v) => (v > 0 ? "＋" : "−") + Math.abs(v);
  if (eff.inc) out.push("稼ぎ" + (eff.inc > 0 ? "＋" : "−") + Math.round(Math.abs(eff.inc) * 100) + "%");
  if (eff.gamble) out.push("稼ぎが大きく上下");
  if (eff.hp) out.push("体" + f(eff.hp));
  if (eff.sai) out.push("才" + f(eff.sai));
  if (eff.en) out.push("縁" + f(eff.en));
  if (eff.toku) out.push("徳" + f(eff.toku));
  if (eff.promo) out.push("出世" + (eff.promo > 0 ? "しやすい" : "しにくい"));
  if (eff.marry) out.push("縁談が来やすい");
  if (eff.risk) out.push("命の危険あり");
  if (eff.fight) out.push("小競り合いが増える");
  return out.length ? "1年ごとに " + out.join("・") : "特に変化なし";
}

// 僧綱（律師・僧都・僧正）は、顕密の僧の段（SECTS.kenmitsu）で上がる
const SOGO = ["", "律師", "僧都", "僧正"];
function promote(s) { kanTick(s); }

function family(s) {
  if (s.married && s.spouseAlive) {
    if (R() < 0.022 + (s.age > 45 ? 0.02 : 0)) {
      s.spouseAlive = false; s.flags.widowedAt = s.age; s.flags.lastLoss = "death"; s.flags.spouseDeaths = (s.flags.spouseDeaths || 0) + 1;
      log(s, (s.sex === "m" ? "妻" : "夫") + "の「" + spouseName(s) + "」が亡くなりました。", "bad"); adj(s, { hp: -3 });
      if (s.sex === "f" && s.age >= 20 && (isNoble(s) || isBuke(s) || s.st === "kanjin")) { s.wealth += sc(s) * rnd(1, 3) * (s.flags.goke ? 2 : 1); log(s, "後家として、夫の所領と家財の一部を受け継ぎました。" + (s.year >= 1232 ? "式目の定めでは、再婚すれば返さなければなりません。" : ""), "n", "Wikipedia「一期分」（後家に与えられた所領）／御成敗式目24条"); }
      s.flags.funeral = { who: (s.sex === "m" ? "妻" : "夫") + "の「" + spouseName(s) + "」", kind: "spouse" };
    } else if (s.age < 45 && s.st !== "genin" && R() < 0.012) {
      s.spouseAlive = false; s.flags.widowedAt = s.age; s.flags.lastLoss = "divorce";
      log(s, isNoble(s) ? (s.sex === "f" ? "夫が通ってこなくなりました。離縁です。" : "妻の家から、もう来なくてよいと言われました。離縁です。") : "連れ合いと別れました。理由は、お互いに百ほどありました。", "bad");
      adj(s, { en: -2 });
    } else {
      const fertile = s.sex === "f" ? (s.age >= 14 && s.age <= 42) : (s.age >= 16 && s.age <= 60);
      if (fertile && s.children.length < 12 && R() < (s.st === "so" && s.flags.sect !== "shinran" ? 0 : 0.27)) {
        const sex = R() < 0.5 ? "m" : "f";
        const cSt = childSt(s.st);
        const fatherNm = s.sex === "m" ? s.nm : (s.spouse && s.spouse.nm);
        if (fatherNm && !fatherNm.kana && !fatherNm.call && !fatherNm.uji) fatherNm.kana = kanaFor(fatherNm.order);
        const order = s.children.filter(c => c.sex === sex).length;
        const used = s.children.map(c => c.nm && (c.nm.child || c.nm.given || c.nm.call)).filter(Boolean);
        const cnm = makeName(cSt, sex, s.year, s.region, { uji: fatherNm && fatherNm.uji, myoji: fatherNm && fatherNm.myoji, tsuji: fatherNm && fatherNm.tsuji, call: NM.kimiOrd[Math.min(order, 9)], avoid: used, order: sex === "m" ? order : null, fatherKana: fatherNm && fatherNm.kana });
        s.children.push({ y: s.year, sex, alive: true, nm: cnm });
        const n = s.children.length;
        const cName = "名は「" + nameOf(cnm, 0, sex) + "」。";
        if (s.sex === "f") {
          log(s, kanjiNum(n) + "人目の子（" + (sex === "m" ? "男" : "女") + "）を産みました。" + cName, "good");
          if (R() < 0.016 * hpMult(s)) addRisk(s, 1, "お産（産褥）", "産屋では僧たちが物の怪を祓う読経を続けていました。祓うべきものは、別のところにありました。");
          adj(s, { hp: -2 });
        } else {
          log(s, kanjiNum(n) + "人目の子（" + (sex === "m" ? "男" : "女") + "）が生まれました。" + cName, "good");
          if (R() < 0.016) { s.spouseAlive = false; s.flags.widowedAt = s.age; s.flags.lastLoss = "death"; s.flags.spouseDeaths = (s.flags.spouseDeaths || 0) + 1; log(s, "妻の「" + spouseName(s) + "」は、お産のあと、そのまま亡くなりました。", "bad"); s.flags.funeral = { who: "妻の「" + spouseName(s) + "」", kind: "spouse" }; }
        }
      }
    }
  }
  // 子どもの生死
  s.children.forEach((c, i) => {
    if (!c.alive) return;
    const ca = s.year - c.y;
    if (ca <= 0) return;
    if (R() < baseHazard(ca) * 0.95 * (STATUS[s.st].haz || 1)) {
      c.alive = false; c.dieAge = ca;
      log(s, kanjiNum(i + 1) + "人目の子「" + childName(c, s.year) + "」が、数えで" + kazoe(ca + 1) + "で亡くなりました。", "bad");
      if (ca >= 5 && !c.out) s.flags.funeral = { who: "子の「" + childName(c, s.year) + "」", kind: "child" };
      adj(s, { hp: -2 });
    }
  });
  // 男の子の元服（実名を名乗る）
  s.children.forEach((c, i) => {
    if (!c.alive || c.sex !== "m" || !c.nm || c.nm.given || c.nm.adult || !c.nm.tsuji) return;
    if (s.year - c.y >= 13) {
      const old = c.nm.child;
      const pool = isBukeSt(s.st) || s.st === "bushi" ? NM.buke : NM.kuge;
      if (isBukeSt(s.st) || s.st === "bushi") c.nm.kana = c.nm.kana || kanaFor(c.nm.order);
      const usedA = s.children.map(x => x.nm && x.nm.given).filter(Boolean);
      let ad = twoChars(pool, c.nm.tsuji), g = 0;
      while (usedA.includes(ad) && g++ < 12) ad = twoChars(pool, c.nm.tsuji);
      c.nm.given = ad;
      log(s, kanjiNum(i + 1) + "人目の子「" + old + "」が元服し、「" + nameOf(c.nm, 20, "m") + "」と名乗りました。", "good");
    }
  });
  // 跡取りと、子の独立
  if (s.st !== "so" && s.st !== "genin") {
    const grown = s.children.filter(c => c.alive && !c.out && s.year - c.y >= 15);
    if (grown.length && !s.children.some(c => c.alive && c.heir)) {
      const h = grown.find(c => c.sex === "m") || grown[0];
      h.heir = 1;
      const n = s.children.indexOf(h) + 1;
      if (!isNoble(s)) log(s, kanjiNum(n) + "人目の子「" + childName(h, s.year) + "」を跡取り" + (isBuke(s) ? "（惣領）" : "") + "と決めました。", "n");
    }
    s.children.forEach((c, i) => {
      if (!c.alive || c.out || c.heir || c.sex === "f") return; // 娘は嫁ぐときに家を出る（childLives）
      const ca = s.year - c.y;
      if (ca >= 16 && R() < 0.25) {
        c.out = 1;
        log(s, kanjiNum(i + 1) + "人目の子「" + childName(c, s.year) + "」が" + (isBuke(s) ? "、分けてもらった所領に移り、庶子の家を立てました。" : "独立して、自分の所帯を持ちました。食べる口が一つ減りました。"), "n");
      }
    });
  }
  childLives(s);
}
/* ---- 子の一生（裏で進む）：結婚・孫の誕生と死（docs/ie.md 8） ---- */
// 結婚の年と確率は、プレイヤー自身の決まり（marryChance：女は数え14・男は数え16から、年に1割強、30を過ぎると下がる）にそろえる。
// 孫の生まれやすさ・死にやすさも、プレイヤーの子と同じ（family：年に27%前後、baseHazard）。少しだけ控えめにする
const CHILD_MARRY_SRC = "Wikipedia「婿入婚」（平安時代から鎌倉時代ごろには婿取婚が中心で、武家政治の時代とともに父系の相続を重んじる嫁入婚が中心になった）／「元服」（男子はおおよそ数え12〜16歳で元服）";
function childSt(st) { return st === "bushi" ? "gozoku" : (st === "furo" || st === "so") ? "nomin" : (st === "kouzoku" ? "kugyo" : st); }
function spouseStOf(st) { return ["kouzoku", "kugyo", "kizoku", "kanjin", "genin", "gozoku", "gokenin"].includes(st) ? (st === "kouzoku" ? "kugyo" : st) : (st === "bushi" ? "gozoku" : (st === "furo" || st === "hinin" || st === "so" ? "nomin" : st)); }
function grandName(g, year) { return nameOf(g.nm, year - g.y, g.sex); }
function childLives(s) {
  const y = s.year, cSt = childSt(s.st), kuge = ["kouzoku", "kugyo", "kizoku", "kanjin"].includes(cSt);
  s.flags.magoN = s.flags.magoN || 0;
  s.children.forEach((c, i) => {
    if (!c.alive) return;
    const ca = y - c.y, cn = childName(c, y);
    const who = (c.sex === "m" ? "息子" : "娘") + "の「" + cn + "」";
    // 連れ合いを亡くす
    if (c.married && c.spAlive && R() < 0.02 + (ca > 45 ? 0.02 : 0)) { c.spAlive = false; c.widowAt = ca; if (R() < 0.4) log(s, who + "が、連れ合いの「" + c.spouse + "」に先立たれました。", "n"); }
    // 結婚（寺に預けた子はしない。売られた子は主人が決める）
    const canWed = !c.tera && ca >= (c.sex === "f" ? 13 : 15) && ca <= ((c.marriages || 0) > 0 ? 45 : 40) && (!c.married || (!c.spAlive && ca - (c.widowAt || 0) >= 1));
    if (canWed) {
      let p = c.sold || s.st === "genin" ? 0.1 : (s.st === "kouzoku" && c.sex === "f" ? 0.03 : 0.15);
      if (ca > 30) p *= 0.6;
      if (c.marriages) p *= 0.6;
      if (R() < p) {
        const sp = c.sold ? "genin" : spouseStOf(cSt);
        c.spNm = adultNm(sp, c.sex === "m" ? "f" : "m", y - ca - Math.round(rnd(-2, 6)), s.region);
        c.spouse = nameOf(c.spNm, 30, c.sex === "m" ? "f" : "m");
        const again = !!c.married;
        c.married = true; c.spAlive = true; c.marriages = (c.marriages || 0) + 1; c.mAge = c.mAge || ca;
        let t;
        if (c.sold) t = who + "は、売られた先の主人の決めた相手と、夫婦になったそうです。風の便りです。";
        else if (c.sex === "f" && !c.heir && !kuge) { c.out = 1; t = who + "が、「" + c.spouse + "」のもとに嫁ぎました。" + (again ? "二度目の嫁入りです。" : ""); }
        else if (c.sex === "f" && kuge) t = who + "のもとに、婿の「" + c.spouse + "」が通ってくるようになりました。公家の家では、婿は妻の家に通うものです。";
        else if (c.sex === "f") { c.muko = 1; t = "跡取りの" + who + "が、婿の「" + c.spouse + "」を家に迎えました。"; }
        else t = (c.heir ? "跡取りの" : "") + who + "が、「" + c.spouse + "」を妻に迎えました。" + (again ? "後添えです。" : "");
        log(s, t, "n", again ? undefined : CHILD_MARRY_SRC);
      }
    }
    // 孫が生まれる
    const fertile = c.married && c.spAlive && (c.sex === "f" ? ca >= 14 && ca <= 42 : ca >= 16 && ca <= 55);
    c.kids = c.kids || [];
    if (fertile && c.kids.length < 10 && R() < 0.25) {
      const sex = R() < 0.5 ? "m" : "f";
      const fNm = c.sex === "m" ? c.nm : c.spNm;
      if (fNm && !fNm.kana && !fNm.call && !fNm.uji && !fNm.myoji) fNm.kana = kanaFor(fNm.order);
      const order = c.kids.filter(g => g.sex === sex).length;
      const used = c.kids.map(g => g.nm && (g.nm.child || g.nm.call)).filter(Boolean);
      const gSt = c.sold ? "genin" : cSt;
      // 婿を迎えた跡取りの娘の子は、この家の名字を名乗る
      const hNm = c.sex === "f" && c.muko && c.nm ? c.nm : fNm;
      const gnm = makeName(gSt, sex, y, s.region, { uji: hNm && hNm.uji, myoji: hNm && hNm.myoji, tsuji: fNm && fNm.tsuji, call: NM.kimiOrd[Math.min(order, 9)], avoid: used, order: sex === "m" ? order : null, fatherKana: fNm && fNm.kana });
      c.kids.push({ y, sex, alive: true, nm: gnm });
      s.flags.magoN++;
      if (s.flags.magoN === 1) log(s, who + "に、" + (sex === "m" ? "男" : "女") + "の子が生まれました。あなたにとって、はじめての孫です。名は「" + nameOf(gnm, 0, sex) + "」。", "good");
      else if (R() < 0.35) log(s, "孫が生まれました。" + who + "の子で、名は「" + nameOf(gnm, 0, sex) + "」。孫は、これで" + kanjiNum(Math.min(99, s.flags.magoN)) + "人目です。", "good");
      if (c.sex === "f" && R() < 0.012) { c.alive = false; c.dieAge = ca; log(s, who + "が、お産のあと亡くなりました。数えで" + kazoe(ca + 1) + "でした。", "bad"); adj(s, { hp: -2 }); }
    }
  });
  // 孫の生死と、男の孫の元服（実名を名乗る）
  const haz = STATUS[s.st].haz || 1;
  s.children.forEach((c) => {
    (c.kids || []).forEach((g) => {
      if (!g.alive) return;
      const ga = y - g.y;
      if (g.sex === "m" && ga >= 13 && g.nm && !g.nm.given && !g.nm.adult) {
        if (g.nm.tsuji) { const buke = !!g.nm.myoji; if (buke) g.nm.kana = g.nm.kana || kanaFor(g.nm.order); g.nm.given = twoChars(buke ? NM.buke : NM.kuge, g.nm.tsuji); }
        else if (!g.nm.kana && !g.nm.call) g.nm.kana = kanaFor(g.nm.order);
      }
      if (ga <= 0) return;
      if (R() < baseHazard(ga) * 0.95 * haz) {
        g.alive = false; g.dieAge = ga;
        if (ga >= 5 || R() < 0.3) log(s, "孫の「" + grandName(g, y) + "」（" + (c.sex === "m" ? "息子" : "娘") + "の「" + childName(c, y) + "」の子）が、数えで" + kazoe(ga + 1) + "で亡くなりました。", "bad");
      }
    });
  });
}
// 家の綴り（家系図）に残す子と孫（docs/ie.md 9）
function lineageKids(s) {
  const y = s.year;
  return (s.children || []).filter(c => c.y <= y).map(c => ({
    name: childName(c, c.alive ? y : c.y + (c.dieAge || 0)) || "（名なし）", sex: c.sex, by: c.y, dy: c.alive ? null : c.y + (c.dieAge || 0), alive: !!c.alive, dieAge: c.alive ? null : (c.dieAge || 0),
    married: !!c.married, spouse: c.spouse || "",
    kids: (c.kids || []).filter(g => g.y <= y).map(g => ({ name: grandName(g, g.alive ? y : g.y + (g.dieAge || 0)) || "（名なし）", sex: g.sex, by: g.y, dy: g.alive ? null : g.y + (g.dieAge || 0), alive: !!g.alive, dieAge: g.alive ? null : (g.dieAge || 0) }))
  }));
}
/* ---------------- 進行 API ---------------- */
// 戻り値: {choice} | {logs, dead}
function headChoice(s) {
  while (s.queue.length) {
    if (typeof s.queue[0] === "function") s.queue[0] = s.queue[0]();
    if (s.queue[0]) return s.queue[0];
    s.queue.shift();
  }
  return null;
}
/* ---------------- 振り返り（死後のエンディング用の記録） ---------------- */
// 人生の節目ごとに、そのときの情景（ドット絵に必要な状態）と一文を残す
const ALB_KEYS = ["menoto", "st", "region", "rank", "sex", "married", "spouseAlive", "wealth", "birthStatus", "birthRegion", "age", "year", "tier", "flags", "children", "kin", "marriages", "alive", "juryo"];
function albSnap(s) { const o = {}; for (const k of ALB_KEYS) o[k] = s[k]; return JSON.parse(JSON.stringify(o)); }
function albState(s) {
  return { st: s.st, married: !!s.married, marriages: s.marriages || 0, kids: s.children.length, kidDeaths: s.children.filter(c => !c.alive).length,
    spDeaths: s.flags.spouseDeaths || 0, kinDeaths: (s.kin || []).filter(k => !k.alive && (k.rel === "父" || k.rel === "母")).length,
    rank: s.rank, juryo: s.juryo > 0, exile: s.flags.exile > 0, sogo: s.flags.sogo || 0 };
}
const ST_TITLE = { kyomin: "町へ出る", so: "出家", bushi: "郎従として", furo: "流れ者に", genin: "下人に", nomin: "百姓として", gozoku: "武士として身を立てる", gokenin: "御家人に", kugutsu: "遊芸の道へ" };
function albumCapture(s, logs) {
  if (s.noAlbum) return;
  const p = s._alb || albState(Object.assign({}, s, { st: s.birthStatus, married: false, marriages: 0, children: [], flags: {}, kin: s.kin, juryo: 0 }));
  const n = albState(s);
  const real = logs.filter(l => l.k !== "faint" && l.k !== "death" && !/^過ごし方を/.test(l.t));
  const find = (re) => real.find(l => re.test(l.t));
  const c = [];
  // 該当する文が見つからないときは、無関係な文で埋めずに決まった一文にする
  const ALB_FALLBACK = { "親との別れ": "親を見送りました。", "子との別れ": "子に先立たれました。", "連れ合いとの別れ": "連れ合いに先立たれました。", "結婚": "連れ合いができました。", "再婚": "新しい連れ合いができました。" };
  const add = (pr, title, l) => { const f = ALB_FALLBACK[title]; c.push({ pr, title, l: l || (f ? { t: f } : real.find(x => x.k === "choice") || real[0]) }); };
  if (s.age === (s.ie ? s.ie.age0 : 0)) c.push({ pr: 99, title: s.ie ? "家を継ぐ" : "誕生", l: s.logs[0] });
  if (n.st !== p.st) add(9, ST_TITLE[n.st] || "身分が変わる", find(/出家|郎従|武士|逃げ|村を去|村を出|身を差し出|下人|百姓|解き放|名主|御家人|一座|聖/) || real.find(l => l.k === "choice"));
  const own = (re) => real.find(l => re.test(l.t) && !/人目の子|子「/.test(l.t));
  if (s.age >= 10 && s.age <= 20 && own(/元服|裳着|一人前/)) add(7, own(/元服/) ? "元服" : own(/裳着/) ? "裳着" : "一人前に", own(/元服|裳着|一人前/));
  if (n.marriages > p.marriages) add(8, n.marriages > 1 ? "再婚" : "結婚", find(/夫婦|三日夜餅|所帯|結婚|一緒に|入内|嫁/));
  if (n.kids > p.kids) add(p.kids === 0 ? 8 : 4, p.kids === 0 ? "はじめての子" : (n.kids) + "人目の子", find(/人目の子（/));
  if (n.spDeaths > p.spDeaths) add(7, "連れ合いとの別れ", find(/(夫|妻|連れ合い).*(亡くな|死)/));
  if (n.kidDeaths > p.kidDeaths) add(6, "子との別れ", find(/子「[^」]*」が.*亡くな/));
  if (n.kinDeaths > p.kinDeaths) add(4, "親との別れ", find(/(父|母)「[^」]*」が.*亡くな/));
  if (n.rank >= 9 && p.rank < 9 && isOfficial(s)) add(7, "五位に", find(/叙され|昇進|五位/));
  if (n.rank >= 14 && p.rank < 14) add(8, "公卿に", find(/公卿|三位|参議/));
  if (n.juryo && !p.juryo) add(6, "国守に", find(/国守/));
  if (n.exile && !p.exile) add(8, "流罪", find(/流され|流罪/));
  if (n.sogo > p.sogo) add(6, "僧綱に", find(/僧綱/));
  else { const rl = real.find(l => l.k === "rise"); if (rl) add(6, rl.pre === "昇進" ? "昇進" : rl.pre === "出仕" ? "宮仕え" : "立身", rl); }
  const hist = real.find(l => l.k === "hist");
  const yt = s.ytags || new Set();
  if (hist && (yt.has("war") || yt.has("famine") || yt.has("epidemic") || yt.has("disaster"))) add(5, "時代の波", hist);
  if (!c.length && s.age === 6) c.push({ pr: 3, title: "幼いころ", l: real.find(l => l.k !== "choice") || { t: kinAtHome(s).length ? "親や祖父母のもとで育ちました。" : "なんとか育ちました。" } });
  s._alb = n;
  const fxText = logs.map(l => l.t).join("\n").slice(0, 600);
  const put = (e, snap) => { if (e && e.l) (s.album = s.album || []).push({ age: s.age, year: s.year, title: e.title, text: e.l.t + (e.last && s.causeDesc ? s.causeDesc : ""), src: e.l.src, pr: e.pr, last: !!e.last, fxText, snap }); };
  const snap = albSnap(s);
  if (c.length) put(c.sort((a, b) => b.pr - a.pr)[0], snap);
  if (!s.alive) put({ pr: 99, title: "最期", l: logs.find(l => l.k === "death"), last: true }, snap);
}
// 振り返りに使う場面：誕生と最期は必ず、あいだは大事な順に最大8つ
function albumPick(s) {
  const a = s.album || [];
  if (!a.length) return [];
  const first = a.filter(x => x.pr === 99 && !x.last).slice(0, 1), last = a.filter(x => x.last);
  const seen = new Set(); let hist = 0;
  const mid = a.filter(x => x.pr !== 99).sort((x, y) => y.pr - x.pr || x.age - y.age).filter(x => {
    if (seen.has(x.text)) return false; seen.add(x.text);
    if (x.title === "時代の波" && ++hist > 2) return false;
    return true;
  }).slice(0, 8);
  return first.concat(mid.sort((x, y) => x.age - y.age), last);
}
function advance(s) {
  if (!s.alive) return { dead: true, logs: [] };
  let c = headChoice(s);
  if (c) return { choice: c };
  if (!s.prepared) {
    s.prepared = true;
    prepareYear(s);
    c = headChoice(s);
    if (c) return { choice: c };
  }
  s.yearLogs = s.pendingLogs || [];
  s.pendingLogs = [];
  runYear(s);
  const logs = s.yearLogs;
  const nRise = logs.filter(l => l.k === "rise").length; if (nRise) s.flags.roseN = (s.flags.roseN || 0) + nRise;
  shortenRepeats(s, logs);
  albumCapture(s, logs);
  s.logs.push(...logs);
  s.yearLogs = [];
  const res = { logs, dead: !s.alive, age: s.age, year: s.year, delta: s.delta };
  if (s.alive) { s.age++; s.year++; s.prepared = false; }
  return res;
}
// 一生の中で同じ文が出たら、二度目からは最初の一文だけを「また、」で始めて短く書く
function shortenRepeats(s, logs) {
  s.seenT = s.seenT || {};
  for (const l of logs) {
    if (l.k === "choice" || l.k === "hist" || !l.t) continue;
    const n = s.seenT[l.t] || 0;
    s.seenT[l.t] = n + 1;
    if (!n) continue;
    const first = l.t.split("。")[0];
    if (!first || /^(また|今年も|今年もまた)/.test(first) || first.length < 4) continue;
    l.t = (n >= 2 ? "今年もまた、" : "また、") + first + "。";
    l.src = undefined;
  }
}
/* ---------------- 後日談：過去の選択が、何年か後に返ってくる ---------------- */
function agoText(d) { return d <= 1 ? "去年" : kanjiNum(d) + "年前"; }
function yearsAgo(s, m) { return agoText(s.age - m.a); }
function hardYear(s) { const t = s.ytags || new Set(); return t.has("famine") || t.has("bad_harvest") || t.has("drought") || t.has("flood") || t.has("disaster"); }
const CALLBACKS = [
  { id: "tabiso_y", ev: "tabiso", opt: "泊めて食べさせる", gap: 3, p: 0.12, when: (s) => s.st !== "genin", fx: (s, m) => { adj(s, { toku: 2, en: 2 }); log(s, yearsAgo(s, m) + "に泊めた旅の僧が、また通りかかりました。あのときの礼だと言って、家の前で念仏を唱えていきました。近所の人も、手を合わせていました。", "good"); } },
  { id: "tabiso_n", ev: "tabiso", opt: "追い返す", gap: 3, p: 0.08, fx: (s, m) => { adj(s, { toku: -1 }); log(s, yearsAgo(s, m) + "に追い返した僧が、近ごろ評判の聖になっているそうです。会いに行く気には、なれません。", "n"); } },
  { id: "mizu_y", ev: "mizu", opt: "水を譲る", gap: 2, p: 0.7, when: hardYear, fx: (s, m) => { adj(s, { w: 0.8 * sc(s), hp: 3 }); log(s, "不作の年です。" + yearsAgo(s, m) + "に水を譲った隣の家が、「あのときのお返しだ」と米を少し分けてくれました。", "good"); } },
  { id: "mizu_n", ev: "mizu", opt: "夜中にこっそり水を引く", gap: 2, p: 0.7, when: hardYear, fx: (s, m) => { adj(s, { hp: -3, en: -2 }); log(s, "不作の年です。隣の家は、" + yearsAgo(s, m) + "の水のことを忘れていませんでした。米を分けてくれる家は、ありませんでした。", "bad"); } },
  { id: "kanbyo_y", ev: "kanbyo", opt: "看病する", gap: 2, p: 0.5, when: (s) => s.hp < 45, fx: (s, m) => { adj(s, { hp: 7, en: 1 }); log(s, "熱で寝込みました。" + yearsAgo(s, m) + "にあなたが看病した隣の家の者が、今度は粥を作りに来てくれました。", "good"); } },
  { id: "kanbyo_n", ev: "kanbyo", opt: "穢れを避けて近づかない", gap: 2, p: 0.5, when: (s) => s.hp < 45, fx: (s, m) => { adj(s, { en: -1 }); log(s, "熱で寝込みました。隣の家は、穢れを避けて近づいてきません。" + yearsAgo(s, m) + "のあなたと、同じです。", "bad"); } },
  { id: "kitsune_y", ev: "kitsune", opt: "逃がしてやる", gap: 2, p: 0.06, when: (s) => s.age >= 15 && s.age < 45, fx: (s, m) => { adj(s, { en: 1 }); log(s, "ある夕暮れ、見知らぬ旅の者が一夜の宿を求めてきました。" + yearsAgo(s, m) + "に逃がした狐のことを、少しだけ思い出しました。旅の者は、朝には消えていました。", "n", "『日本霊異記』上巻第二縁"); } },
  { id: "tairyo_y", ev: "tairyo", opt: "浦の皆で均等に分ける", gap: 2, p: 0.6, when: (s) => s.st === "gyomin" && hardYear(s), fx: (s, m) => { adj(s, { w: 0.6, hp: 3 }); log(s, "不漁の年です。" + yearsAgo(s, m) + "の大漁を分け合った浦の者たちが、少しずつ魚を回してくれました。", "good"); } },
  { id: "tairyo_n", ev: "tairyo", opt: "自分の取り分を多くする", gap: 2, p: 0.6, when: (s) => s.st === "gyomin" && hardYear(s), fx: (s, m) => { adj(s, { en: -2 }); log(s, "不漁の年です。浦の者たちは、" + yearsAgo(s, m) + "の大漁の取り分のことを覚えていました。", "bad"); } },
  { id: "kusu_y", ev: "kusu", opt: "少しくすねる", gap: 1, p: 0.15, when: (s) => s.st === "genin", fx: (s, m) => { adj(s, { hp: -5, en: -2 }); log(s, yearsAgo(s, m) + "に台所の米をくすねたことが、今になって知られました。主人の家の帳面は、思ったより細かかったのです。", "bad"); } },
  { id: "kusu_n", ev: "kusu", opt: "我慢する", gap: 1, p: 0.12, when: (s) => s.st === "genin", fx: (s, m) => { adj(s, { en: 3 }); log(s, "台所の米が減っていると騒ぎになり、下人が皆疑われました。" + yearsAgo(s, m) + "にひもじさを我慢したあなたは、疑われずに済みました。", "good"); } },
  { id: "tsukai_y", ev: "tsukai", opt: "急いで行く", gap: 2, p: 0.15, when: (s) => s.st === "genin", fx: (s, m) => { adj(s, { en: 3 }); s.flags.trusted = 1; log(s, "主人が、" + yearsAgo(s, m) + "の急ぎの使いを覚えていました。「あれは足が速い」。大事な使いを任されるようになりました。", "good"); } },
  { id: "kenchu_n", ev: "kenchu", opt: "一部の田を隠す", gap: 2, p: 0.15, when: (s) => s.st === "nomin", fx: (s, m) => { adj(s, { w: -0.8 * sc(s) }); log(s, "新しく来た検注の使いが、" + yearsAgo(s, m) + "に隠した田を見つけました。古い帳面と、田の数が合わなかったのです。", "bad"); } },
  { id: "kenchu_y", ev: "kenchu", opt: "正直に申告する", gap: 2, p: 0.1, when: (s) => s.st === "nomin", fx: (s, m) => { adj(s, { en: 2 }); log(s, "隣の村で、隠し田が見つかって大騒ぎになりました。" + yearsAgo(s, m) + "に正直に申告したあなたの家には、誰も来ませんでした。", "n"); } },
  { id: "ichi2_n", ev: "ichi2", opt: "言い返す", gap: 2, p: 0.1, when: (s) => s.st === "kyomin", fx: (s, m) => { adj(s, { en: -1 }); log(s, yearsAgo(s, m) + "に言い返した隣の店の主が、借上を始めました。あなたは、そこからだけは借りないと決めています。", "n"); } },
  { id: "ichi2_y", ev: "ichi2", opt: "譲る", gap: 2, p: 0.1, when: (s) => s.st === "kyomin", fx: (s, m) => { adj(s, { w: 0.4, en: 1 }); log(s, yearsAgo(s, m) + "に客を譲った隣の店が、仕入れの口を分けてくれました。", "good"); } },
  { id: "kscout_n", ev: "kscout", opt: "村に残る", gap: 4, p: 0.08, when: (s) => s.st !== "kugutsu", fx: (s, m) => { log(s, "遊芸の一座が、また村に泊まりました。" + yearsAgo(s, m) + "にあなたを誘った女は、今では一座の長だそうです。今様を一つ、聞かせてもらいました。", "n"); } },
  { id: "deshi_y", ev: "deshi", opt: "弟子にする", gap: 5, p: 0.2, when: (s) => s.st === "so", fx: (s, m) => { adj(s, { en: 3, toku: 2 }); log(s, yearsAgo(s, m) + "に弟子にした子が、一人前の僧になりました。経の節回しが、あなたにそっくりです。", "good"); } },
  { id: "kaerusa_y", ev: "kaerusa", opt: "歌を返す", gap: 0, p: 0.5, when: (s) => s.married && s.flags.marryAge != null && s.mem.kaerusa && s.flags.marryAge >= s.mem.kaerusa.a && s.flags.marryAge - s.mem.kaerusa.a <= 3, fx: (s, m) => { log(s, "今の連れ合いが、" + yearsAgo(s, m) + "の文の主だったことを、ふと思い出しました。あのとき返した歌を、相手はまだ覚えています。あなたは、覚えていません。", "n"); } },
  { id: "eboshi_y", ev: "eboshigo", opt: "引き受け、名に一字を与える", gap: 3, p: 0.25, when: (s) => isBuke(s) && (s.ytags && s.ytags.has("war") || hardYear(s)), fx: (s, m) => { adj(s, { en: 3, hp: 2 }); log(s, yearsAgo(s, m) + "に烏帽子をかぶせた若者が、手勢を連れて駆けつけてくれました。あなたの一字を名乗る者は、あなたを見捨てません。今のところは。", "good", "Wikipedia「烏帽子親」"); } },
  { id: "sakai_n", ev: "sakai", opt: "郎従を連れて、杭を戻しに行く", gap: 2, p: 0.2, when: (s) => isBuke(s), fx: (s, m) => { adj(s, { en: -1 }); addRisk(s, 0.01, "境の争いの遺恨で", "相手の郎従は、" + yearsAgo(s, m) + "のことを忘れていませんでした。"); log(s, yearsAgo(s, m) + "に打ち直した境の杭が、また抜かれていました。今度は、杭の代わりに矢が一本刺さっていました。", "bad"); } },
  { id: "sakai_w", ev: "sakai", opt: "和与（話し合い）で収める", gap: 3, p: 0.15, when: (s) => isBuke(s), fx: (s, m) => { adj(s, { en: 3 }); log(s, yearsAgo(s, m) + "に和与した隣の郷の武士が、合戦の誘いを断ってくれました。あなたの郷を攻めたくないそうです。", "good"); } },
  { id: "shichi_y", ev: "shichiire", opt: "所領を質に入れて借りる", gap: 3, p: 0.3, when: (s) => s.st === "gokenin" && s.year === 1297, fx: (s, m) => { log(s, yearsAgo(s, m) + "に所領を質に入れたとき、まさか幕府が借りを帳消しにするとは思いませんでした。貸した借上も、思っていませんでした。", "n", "Wikipedia「永仁の徳政令」"); } },
  { id: "akuto_y", ev: "akutosasoi", opt: "断る", gap: 3, p: 0.2, fx: (s, m) => { log(s, yearsAgo(s, m) + "にあなたを悪党に誘った一族が、また荘園の倉を押さえたそうです。あのとき断ってよかったのか、今でもよく分かりません。", "n"); } },
  { id: "segyo_y", ev: "segyo", opt: "戒を受けて施しをもらう", gap: 3, p: 0.15, when: (s) => s.st === "hinin" && s.hp < 50, fx: (s, m) => { adj(s, { hp: 5 }); log(s, "病で動けなくなりました。" + yearsAgo(s, m) + "に戒を授けてくれた律僧が、あなたの名を覚えていて、薬を持ってきてくれました。", "good"); } },
  { id: "mushin_y", ev: "mushin", opt: "貸す", gap: 4, p: 0.12, fx: (s, m) => { if (R() < 0.4) { adj(s, { w: 0.6 * sc(s), en: 1 }); log(s, yearsAgo(s, m) + "に財を貸した親類が、少しだけ返しに来ました。利息の代わりに、干し柿がついていました。", "good"); } else { adj(s, { en: -1 }); log(s, yearsAgo(s, m) + "に財を貸した親類が、また来ました。今度は、前の分と合わせて貸してほしいそうです。返す話は、出ませんでした。", "bad"); } } },
  { id: "mushin_n", ev: "mushin", opt: "断る", gap: 3, p: 0.25, when: (s) => hardYear(s) || s.hp < 40 || (s.flags.lossMem && s.flags.lossMem.y === s.year), fx: (s, m) => { adj(s, { en: -1 }); log(s, "困ったことになりましたが、" + yearsAgo(s, m) + "に無心を断った親類は、顔を見せませんでした。当然といえば、当然です。", "bad"); } },
  { id: "kanjin_n", ev: "kanjinhijiri", opt: "断る", gap: 1, p: 0.5, when: (s) => !!(s.flags.lossMem && s.flags.lossMem.y === s.year), fx: (s, m) => { adj(s, { en: -2 }); log(s, "近所の者たちは、" + yearsAgo(s, m) + "にあなたが勧進を断ったことを覚えていました。今度の災いは仏罰だと、噂しています。", "bad", "Wikipedia「有徳人」（富裕層は神仏から貪欲さを責められるのを恐れた）"); } },
  { id: "kanjin_y", ev: "kanjinhijiri", opt: "多めに寄進する", gap: 3, p: 0.15, fx: (s, m) => { adj(s, { toku: 1, en: 2 }); log(s, yearsAgo(s, m) + "の勧進で架け替えられた橋を渡りました。橋のたもとの札に、あなたの名が小さく書かれていました。", "good"); } },
  { id: "jishu_n", ev: "jishu", opt: "札だけもらう", gap: 4, p: 0.1, fx: (s, m) => { log(s, yearsAgo(s, m) + "にもらった念仏の札を、まだ懐に入れています。六十万人のうちの一人なので、捨てるわけにもいきません。", "n"); } }
];
function callbacks(s) {
  if (!s.mem) return;
  for (const c of CALLBACKS) {
    const m = s.mem[c.ev];
    if (!m || m.l !== c.opt || s.flags["cb_" + c.id] || s.age - m.a < c.gap) continue;
    if (c.when && !c.when(s)) continue;
    if (R() < c.p) { s.flags["cb_" + c.id] = 1; c.fx(s, m); return; }
  }
}
/* ---------------- 節目の賭け：重みのある選択（その場の結果と、何年か後の後日談） ---------------- */
// 数年に一度、その身分・年齢・土地・年に合った、賭けるもののある選択を出す。選んだ道の結果は、kkL に積んでおき、何年か後に返す
const KAKE_GAP = 2, KAKE_P = 1, KAKE_AGAIN = 7;
function kkSet(st, id, key, g0, g1, v) { (st.flags.kkL = st.flags.kkL || []).push({ id, k: key, y: st.year, due: st.year + g0 + Math.floor(R() * (g1 - g0 + 1)), v: v || 0 }); }
function kkWin(st) { st.flags.kakeWin = (st.flags.kakeWin || 0) + 1; }
function kkPay(st, c) { const have = Math.max(0, st.wealth); st.wealth -= c; return have >= c ? "" : "足りない分は、借りました。"; }
function kidOf(s, a0, a1, sex) { return s.children.find(c => c.alive && !c.out && (!sex || c.sex === sex) && s.year - c.y >= a0 && s.year - c.y <= a1); }
const SRC_TERA = "Wikipedia「稚児」（学問や躾のために寺院に預けられた少年。僧が学問を教え、芸事や日々の生活を躾けた）";
const SRC_KURA = "Wikipedia「北条泰時」（寛喜の飢饉の際、被害の激しかった地域の百姓の税を免除し、米を支給して多くの民衆を救ったという逸話がある）／「出挙」（利子付きの貸借。種子を貸し、収穫期に利子を付けて返させた）";
const SRC_ATOME = "Wikipedia「惣領制」（一族を統率する器量を持つ者が所領の主要部分を継ぐ例が多かった。惣領の統制が強まると、惣領と庶子との対立が深まった）";
const SRC_YAKE = "鴨長明『方丈記』（安元の大火で都の多くが焼けた。「世の中にある人とすみかと、またかくの如し」）／Wikipedia「方丈記」";
const SRC_TANOMOSHI = "Wikipedia「頼母子講」（無尽・頼母子。鎌倉時代の『貞永式目』追加法にも記述がある。庶民の相互扶助として始まったと考えられる）";
const SRC_CHINZEI = "Wikipedia「元寇」（文永8年＝1271年、北条時宗は鎮西に所領を持つ東国御家人に鎮西へ赴くよう命じた。下向した東国御家人は、しだいに九州に土着していった）／「惣領制」（庶子が惣領の所在地との遠隔などを理由に幕府に申し出て、独立を認めてもらう例があった）";
const SRC_RYOTO = "Wikipedia「両統迭立」（後深草の子孫の持明院統と、亀山の子孫の大覚寺統。弘安10年＝1287年に伏見天皇が践祚して後深草の院政、正安3年＝1301年に後二条天皇が践祚して後宇多の院政、文保2年＝1318年に後醍醐天皇が践祚）／「花園天皇」（延慶元年＝1308年、後二条天皇の急死で践祚。父の伏見上皇が院政を布いた）";
const SRC_MOSHIJO = "Wikipedia「阿氐河荘」（建治元年＝1275年『百姓申状』）／「逃散」（村の百姓が集団で、年貢の軽減や代官の罷免などを領主に求めた）";
const SRC_KANJINSO = "Wikipedia「勧進」（中世には、橋や道路の修理から寺の修造まで、勧進によってなされた。勧進帳を携えて諸国を回った）／「重源」";
const SRC_KARIAGE = "Wikipedia「借上 (中世)」（平安時代後期から南北朝時代の金融業者。鎌倉時代に入ると存在感が大きくなった）";
const SRC_MENOTO = "Wikipedia「乳母」（乳母の子は乳母子・乳兄弟と呼ばれ、養い子と格別な絆で結ばれることがあった。源頼家は乳兄弟の比企氏を優遇し、実母方の北条氏に疎まれた）";
const SRC_ARETA = "Wikipedia「開発領主」（開発とは田地を「ひらきおこす」ことで、未開の原野の開墾と、荒廃田の再開を意味した）／「正嘉の飢饉」（弘長元年＝1261年、武蔵国の前嶋村では飢饉のあと百姓が一人もいなくなった）";
const SRC_SEGYO = "Wikipedia「忍性」（文永11年＝1274年、飢饉がおき、飢えた人々に鎌倉の大仏谷で粥を施した。極楽寺の伽藍図には療病院・悲田院・福田院が設けられていた）";
const SRC_ZENKOJI = "Wikipedia「善光寺」（鎌倉時代、北条氏や御家人の保護をきっかけに、武士の間にも善光寺信仰が受け入れられ、全国に広まった）";
const RYOTO_SWAP = [
  { y: 1287, side: "j", t: "幕府の求めで伏見天皇が位につき、後深草院の院政が始まりました（持明院統）。" },
  { y: 1301, side: "d", t: "幕府の求めで後二条天皇が位につき、後宇多院の院政が始まりました（大覚寺統）。" },
  { y: 1308, side: "j", t: "後二条天皇が急に亡くなり、花園天皇が位につきました。院政は、伏見院です（持明院統）。" },
  { y: 1318, side: "d", t: "花園天皇が位を譲り、後醍醐天皇が位につきました。院政は、後宇多院です（大覚寺統）。" }
];
const RYOTO_NAME = { j: "持明院統（後深草院の家）", d: "大覚寺統（亀山院の家）" };
const KAKE = [
  { id: "tera", when: (s) => s.age >= 22 && ["kyomin", "nomin", "gyomin", "gozoku", "gokenin", "kanjin", "kugutsu"].includes(s.st) && !!kidOf(s, 6, 11, "m") && !s.flags.ev_chigo,
    build: (s) => { const c = kidOf(s, 6, 11, "m"), cost = Math.round(Math.max(1, sc(s)) * 1.2 * 10) / 10;
      return { title: "節目の賭け ― 子を寺へ", lead: "数え" + kazoe(s.year - c.y + 1) + "になった息子「" + childName(c, s.year) + "」を、寺に預けて読み書きを学ばせたいと思います。寺への謝礼と、子の食い扶持がかかります。家の働き手は、一人減ります。", src: SRC_TERA, options: [
        { label: "借りてでも、謝礼を包んで寺に預ける", desc: "財↓（" + fmtW(cost) + "。足りなければ借りる）　字を覚えれば、いずれ家の助けに。寺に残ってしまうことも", apply: (st) => { const k = kidOf(st, 6, 11, "m"); if (k) { k.out = 1; k.tera = 1; } const b = kkPay(st, cost); kkSet(st, "tera", "y", 5, 9); return ["息子を寺に預けました。謝礼に、財 " + fmtW(cost) + " を包みました。" + b + "帰ってくるたびに、難しい字を一つずつ覚えてきます。"]; } },
        { label: "家で働かせる", desc: "財は減らない　字は読めないまま育つ", apply: (st) => { kkSet(st, "tera", "n", 7, 11); return ["家で働かせることにしました。字は読めなくても、鍬は持てます。"]; } }
      ] }; },
    later: { y: (s) => { if (R() < 0.65) { adj(s, { en: 4, sai: 2 }); kkWin(s); return ["寺に預けた息子が、読み書きを覚えて帰ってきました。" + (isBuke(s) ? "惣領から届いた譲り状の文言の落とし穴を、一行で見抜きました。" : "地頭の代官が持ってきた証文の嘘を、一行で見抜きました。"), "good"]; } adj(s, { toku: 4 }); return ["寺に預けた息子は、そのまま出家することになりました。家には戻りませんが、毎朝の勤行で、あなたの家の名を読み上げてくれるそうです。", "n"]; },
      n: (s) => { if (R() < 0.5) { adj(s, { w: -0.4 * Math.max(1, sc(s)), en: -1 }); return ["読み書きのできる者が、家に一人もいません。差し出された証文の中身が分からないまま、言われるとおりに印をつけました。あとで、割り当てが増えていました。", "bad"]; } return ["息子は、すっかり一人前の働き手になりました。字は読めませんが、空を見れば、明日の天気が分かります。", "n"]; } } },
  { id: "kura", when: (s) => s.age >= 24 && !isCity(s) && (yearTags(s).has("famine") || s.flags.badY === s.year - 1) && s.wealth >= 2 * Math.max(1, sc(s)) && ((s.st === "nomin" && (s.flags.myoshu || (s.tier && s.tier.id === "myoshu" && s.st === s.birthStatus))) || s.st === "gozoku" || (s.st === "gokenin" && (s.sex === "m" || s.flags.gokeHead))),
    build: (s) => ({ title: "節目の賭け ― 蔵を開くか", lead: "凶作で、村の百姓たちの蓄えが尽きかけています。あなたの家の蔵には、まだ米があります。門の前に、人が集まり始めました。", src: SRC_KURA, options: [
      { label: "蔵を開き、返せない者の分は免じる", desc: "財↓↓ 徳↑↑ 縁↑　恩は、いつか返ってくるかもしれない", apply: (st) => { const c = Math.round(Math.max(1 * sc(st), st.wealth * 0.2) * 10) / 10; st.wealth -= c; adj(st, { toku: 5, en: 3 }); kkSet(st, "kura", "a", 2, 5); return ["蔵を開き、米を分けました（財 −" + fmtW(c) + "）。返せない者の分は、免じると言いました。門の前の列は、日が暮れても短くなりませんでした。"]; } },
      { label: "利息をつけて米を貸す（出挙）", desc: "財↓　秋に利息つきで戻る見込み。返せずに村を捨てる者も出る", apply: (st) => { const c = Math.round(Math.max(0.6 * sc(st), st.wealth * 0.12) * 10) / 10; st.wealth -= c; kkSet(st, "kura", "b", 1, 2, c); return ["利息をつけて米を貸しました（財 −" + fmtW(c) + "）。借りた者の名を、帳面に一人ずつ書きつけました。"]; } },
      { label: "蔵を閉じ、門を固める", desc: "財は守れる 徳↓　恨みを買う", apply: (st) => { adj(st, { toku: -3 }); kkSet(st, "kura", "c", 1, 4); return ["蔵を閉じ、門を固めました。夜、門の外で、子どもの泣く声がしていました。"]; } }
    ] }),
    later: { a: (s) => { if (R() < 0.6) { adj(s, { en: 4, hp: 2 }); kkWin(s); return ["凶作の年に蔵を開けたことを、村の者たちは忘れていませんでした。田植えにも稲刈りにも、頼まなくても人が集まってきます。", "good"]; } adj(s, { en: 1 }); return ["凶作の年に米を分けた家の何軒かは、結局、村を捨ててどこかへ行ってしまいました。分けた米は、戻りません。", "n"]; },
      b: (s, rec) => { if (R() < 0.55) { s.wealth += rec.v * 1.3; kkWin(s); return ["秋になり、出挙の米が利息をつけて戻ってきました（財 +" + fmtW(rec.v * 1.3) + "）。返しに来た者たちは、目を合わせませんでした。", "good"]; } s.wealth += rec.v * 0.3; adj(s, { en: -2 }); return ["米を貸した百姓の何人かが、返せずに村から逃げました。戻ってきたのは、貸した米の三割ほどです。帳面の名だけが残りました。", "bad"]; },
      c: (s) => { if (R() < 0.45) { const c = Math.min(Math.max(0, s.wealth) * 0.1, 1 * sc(s)); s.wealth -= c; adj(s, { en: -3 }); return ["凶作の年に蔵を閉じたあなたの家に、夜、火のついた藁が投げ込まれました。納屋が一つ焼けました" + (c > 0 ? "（財 −" + fmtW(c) + "）" : "") + "。誰がやったかは、分かりません。分かっても、どうにもなりません。", "bad"]; } adj(s, { en: -1 }); return ["凶作の年に蔵を閉じたことを、誰も口にはしません。ただ、村の寄り合いで、あなたの隣に座る者がいなくなりました。", "bad"]; } } },
  { id: "atome", when: (s) => s.sex === "m" && s.age >= 18 && s.age <= 55 && s.year <= 1340 && (s.st === "bushi" || s.st === "gozoku" || (s.st === "gokenin" && !s.flags.soryoNow)),
    build: (s) => ({ title: "節目の賭け ― 跡目争い", lead: s.st === "bushi" ? "主人の家で、亡くなった先代の跡目をめぐって、嫡子の兄と、器量を見込まれた弟が争っています。郎従たちも、二つに割れました。" : "一族の惣領が亡くなり、跡目をめぐって、嫡子の兄と、器量を見込まれた弟が争っています。庶子のあなたも、どちらにつくかを決めなければなりません。", src: SRC_ATOME, options: [
      { label: "嫡子の兄につく", desc: "勝てば縁↑ 武功。負ければ縁↓↓ " + (s.st === "gokenin" ? "郷を取り上げられることも" : "居場所を失うことも"), apply: (st) => { kkSet(st, "atome", "a", 1, 2); return ["嫡子の兄の側につくと、はっきり言いました。弟の側の者たちが、黙って席を立ちました。"]; } },
      { label: "器量のある弟につく", desc: "勝ち目は少し低いが、勝てば見返りも大きい。負ければ縁↓↓", apply: (st) => { kkSet(st, "atome", "b", 1, 2); return ["器量のある弟の側につきました。兄の側の者たちは、あなたの顔を覚えたようです。"]; } },
      { label: "どちらにもつかない", desc: "縁↓　どちらが勝っても、重くは扱われない", apply: (st) => { adj(st, { en: -2 }); kkSet(st, "atome", "c", 2, 3); return ["どちらにもつかないことにしました。両方から、目をそらされました。"]; } }
    ] }),
    later: { a: (s) => atomeWin(s, 0.55, 3), b: (s) => atomeWin(s, 0.42, 6), c: (s) => { adj(s, { en: -2 }); return ["跡目争いのとき、どちらにもつかなかったあなたを、新しい" + (s.st === "bushi" ? "主人" : "惣領") + "は、ことあるごとに後回しにします。", "bad"]; } } },
  { id: "yakeato", when: (s) => s.flags.fireY === s.year - 1 && isCity(s) && s.age >= 18 && !["so", "genin", "hinin"].includes(s.st),
    build: (s) => ({ title: "節目の賭け ― 焼け跡", lead: "去年の火事で焼けた家の跡に、まだ灰が残っています。同じ場所に建て直すか、別の" + (s.region === "kamakura" ? "谷" : "町") + "へ移るか、決めなければなりません。", src: SRC_YAKE, options: [
      { label: "借りてでも、同じ場所に建て直す", desc: "財↓↓（足りなければ借りる）　顔なじみと隣が戻る。また焼けることも", apply: (st) => { const c = Math.round(1.5 * Math.max(1, sc(st)) * 10) / 10; const b = kkPay(st, c); kkSet(st, "yakeato", "a", 2, 5); return ["同じ場所に建て直すことにしました（財 −" + fmtW(c) + "）。" + b + "焼け跡に、新しい柱が立ちました。"]; } },
      { label: "焼け残った材木で、小さく建てる", desc: "財↓ 体↓　しのげるが、住み心地は悪い", apply: (st) => { const c = Math.round(0.5 * Math.max(1, sc(st)) * 10) / 10; st.wealth -= c; adj(st, { hp: -3 }); kkSet(st, "yakeato", "b", 2, 4); return ["焼け残った材木を拾い集めて、小さな家を建てました（財 −" + fmtW(c) + "）。柱が一本、黒いままです。"]; } },
      { label: "別の" + (s.region === "kamakura" ? "谷" : "町") + "へ移る", desc: "縁↓ 財↓　一からやり直し。火の出にくい所かもしれない", apply: (st) => { const c = Math.round(0.8 * Math.max(1, sc(st)) * 10) / 10; st.wealth -= c; adj(st, { en: -3 }); kkSet(st, "yakeato", "c", 2, 5); return ["焼け跡を離れ、別の" + (st.region === "kamakura" ? "谷" : "町") + "に移りました（財 −" + fmtW(c) + "）。隣の家の名も、まだ覚えていません。"]; } }
    ] }),
    later: { a: (s) => { if (R() < 0.3) { const c = Math.min(Math.max(0, s.wealth) * 0.3, 2 * Math.max(1, sc(s))); s.wealth -= c; s.flags.fireY = s.year; return ["建て直した家が、また焼けました。同じ場所で、同じように" + (c > 0 ? "（財 −" + fmtW(c) + "）" : "") + "。", "bad"]; } adj(s, { en: 3 }); kkWin(s); return ["建て直した家に、焼け出された隣の者たちも戻ってきました。前より、少しにぎやかです。", "good"]; },
      b: (s) => { adj(s, { hp: -1 }); return ["焼け残りの材木で建てた家にも、慣れました。隙間風には、慣れません。", "n"]; },
      c: (s) => { if (R() < 0.6) { adj(s, { en: 3 }); kkWin(s); return ["移った先の" + (s.region === "kamakura" ? "谷" : "町") + "で、新しい顔なじみができました。前の町のことは、あまり思い出さなくなりました。", "good"]; } const c = Math.min(Math.max(0, s.wealth) * 0.15, 1 * Math.max(1, sc(s))); s.wealth -= c; return ["移った先の町でも、火事がありました。今度は、隣の家まででした" + (c > 0 ? "（財 −" + fmtW(c) + "）" : "") + "。", "bad"]; } } },
  { id: "tanomoshi", w: 0.6, max: 3, when: (s) => s.age >= 20 && s.age <= 55 && s.year >= 1232 && ["kyomin", "nomin", "gyomin", "gozoku", "kugutsu"].includes(s.st) && s.wealth > -1,
    build: (s) => ({ title: "節目の賭け ― 頼母子の講", lead: "近所の者たちが、頼母子（無尽）の講を作るそうです。皆で毎年少しずつ銭を出し合い、くじで順番に、まとめて受け取ります。あなたも誘われました。", src: SRC_TANOMOSHI, options: [
      { label: "講に入る", desc: "財↓（掛け金）　順番が来れば、まとめて受け取れる。講の親が銭を持って逃げることも", apply: (st) => { const c = Math.round(0.6 * Math.max(1, sc(st)) * 10) / 10; st.wealth -= c; adj(st, { en: 1 }); kkSet(st, "tanomoshi", "a", 2, 5, c); return ["講に入り、掛け金を出しました（財 −" + fmtW(c) + "）。講の仲間の名を、一人ずつ覚えました。"]; } },
      { label: "入らない", desc: "縁↓　銭は手元に残る", apply: (st) => { adj(st, { en: -1 }); return ["入らないことにしました。講の集まりの日は、家にいても、なんとなく外が気になります。"]; } }
    ] }),
    later: { a: (s, rec) => { const r = R(); if (r < 0.6) { s.wealth += rec.v * 1.6; adj(s, { en: 2 }); kkWin(s); return ["頼母子の講で、あなたの番が回ってきました（財 +" + fmtW(rec.v * 1.6) + "）。まとまった銭で、傷んでいた屋根を直せました。", "good"]; } if (r < 0.85) { adj(s, { en: 1 }); return ["頼母子の講の親が、集めた銭を持って姿を消しました。講の仲間たちと、顔を見合わせました。仲間の顔だけは、前よりよく覚えています。", "bad"]; } s.wealth += rec.v * 0.5; return ["講の仲間の一人が掛け金を払えなくなり、講は立ち消えになりました。出した銭の半分だけ、戻ってきました。", "n"]; } } },
  { id: "chinzei", when: (s) => s.st === "gokenin" && (s.sex === "m" || s.flags.gokeHead) && ["togoku", "kamakura"].includes(s.region) && s.year >= 1271 && s.year <= 1284 && s.age >= 20 && s.age <= 60 && (s.flags.shoryo || 0) >= 2,
    build: (s) => ({ title: "節目の賭け ― 鎮西へ下る", lead: "執権の北条時宗が、鎮西（九州）に所領を持つ東国の御家人に、自ら下って異国の備えにつけと命じました。あなたの一族も、鎮西に郷を一つ持っています。", src: SRC_CHINZEI, options: [
      { label: "一族を連れて、鎮西の郷に下る", desc: "財↓ 縁↑　蒙古の矢面に立つ。根を張れば、新しい家の始まりに", apply: (st) => { const c = 2 * sc(st); const b = kkPay(st, c); st.region = "kyushu"; adj(st, { en: 3 }); kkSet(st, "chinzei", "a", 4, 8); return ["一族と郎従を連れて、鎮西の郷に下りました（財 −" + fmtW(c) + "）。" + b + "博多の浜からは、海の向こうは見えません。見えないのが、かえって落ち着きません。"]; } },
      { label: "庶子の弟を代わりに下らせる", desc: "財↓　東国に残れる。遠くの弟が、いずれ自立するかも", apply: (st) => { const c = 1 * sc(st); st.wealth -= c; kkSet(st, "chinzei", "b", 3, 8); return ["庶子の弟に、鎮西の郷へ下ってもらうことにしました。旅の支度は、あなたが持ちました（財 −" + fmtW(c) + "）。"]; } }
    ] }),
    later: { a: (s) => { if (R() < 0.65) { adj(s, { en: 3 }); s.flags.farShoryo = 1; kkWin(s); return ["鎮西の郷に下って数年。土地の百姓とも話が通じるようになり、郷の年貢がきちんと届くようになりました。この土地の家の、一代目になりそうです。", "good"]; } adj(s, { en: -2 }); return ["鎮西の郷では、土地の荘官と境をめぐって揉め続けています。東国の言葉は、ここでは、よそ者の言葉です。", "bad"]; },
      b: (s) => { if (R() < 0.5 && (s.flags.shoryo || 0) >= 2) { s.flags.shoryo -= 1; adj(s, { en: -1 }); return ["鎮西に下った弟が、遠く離れていることを理由に幕府に申し出て、惣領のあなたから独立しました。鎮西の郷は、弟の家のものになりました。", "bad"]; } adj(s, { en: 1 }); kkWin(s); return ["鎮西に下った弟から、文が届きました。異国警固の番役は無事に務めているそうです。郷の年貢も、少しずつ届くようになりました。", "good"]; } } },
  { id: "ryoto", when: (s) => ["kugyo", "kizoku", "kanjin"].includes(s.st) && s.region === "kyo" && s.year >= 1272 && s.year <= 1316 && s.age >= 18 && s.age <= 60 && !s.flags.ryoto && ((s.sex === "m" && s.flags.genpuku) || (s.sex === "f" && s.flags.nyobo)),
    build: (s) => ({ title: "節目の賭け ― 二つの皇統", lead: "後嵯峨法皇が亡くなってから、後深草院の家（持明院統）と、亀山院の家（大覚寺統）が、皇位と院政をめぐって張り合っています。どちらの御所に出入りするかで、この先が変わります。", src: SRC_RYOTO, options: [
      { label: "持明院統（後深草院の家）に仕える", desc: "院政を執る側になれば縁↑↑ 叙位に近づく。外れれば冷や飯（入れ替わりの年に返ってくる）", apply: (st) => { st.flags.ryoto = "j"; adj(st, { en: 1 }); return ["後深草院の御所に、足しげく通うことにしました。"]; } },
      { label: "大覚寺統（亀山院の家）に仕える", desc: "院政を執る側になれば縁↑↑ 叙位に近づく。外れれば冷や飯（入れ替わりの年に返ってくる）", apply: (st) => { st.flags.ryoto = "d"; adj(st, { en: 1 }); return ["亀山院の御所に、足しげく通うことにしました。"]; } },
      { label: "どちらにも深入りしない", desc: "大きな得も損もない", apply: (st) => { st.flags.ryoto = "n"; return ["どちらの御所にも、同じくらい顔を出すことにしました。同じくらい、覚えられていません。"]; } }
    ] }) },
  { id: "moshijo", when: (s) => s.st === "nomin" && !isCity(s) && s.year >= 1220 && s.year <= 1333 && s.age >= 20 && s.age <= 60 && !(s.flags.guard > 0),
    build: (s) => ({ title: "節目の賭け ― 百姓の申状", lead: "地頭の代官が、決まりにない夫役や材木の運び出しを、百姓に押しつけています。村の者たちが、地頭の非法を荘園領主に訴える申状を書き、名を連ねる者を集めています。", src: SRC_MOSHIJO, options: [
      { label: "申状に名を連ねる", desc: "縁↑　訴えが通れば非法が止む。地頭ににらまれることも", apply: (st) => { adj(st, { en: 2 }); kkSet(st, "moshijo", "a", 1, 3); return ["申状に、名を連ねました。字の書ける者が、あなたの名を書いてくれました。"]; } },
      { label: "名を連ねずにおく", desc: "何も起きない……かもしれない", apply: (st) => { kkSet(st, "moshijo", "b", 2, 4); return ["名を連ねずにおきました。申状を持って回っていた者は、何も言わずに次の家へ行きました。"]; } }
    ] }),
    later: { a: (s) => { const r = R(); if (r < 0.45) { s.flags.guard = 5; adj(s, { en: 3 }); kkWin(s); return ["荘園領主が地頭を問いただし、決まりにない夫役は止められました。申状に名を連ねた者たちで、こっそり祝い酒を飲みました。", "good"]; } if (r < 0.75) { adj(s, { hp: -5, w: -0.4 }); return ["申状に名を連ねた者の家に、地頭の代官が次々にやって来て、難癖をつけていきました。あなたの家にも来ました。", "bad"]; } return ["申状の返事は、まだありません。荘園領主は、遠い京にいます。", "n"]; },
      b: (s) => { if (R() < 0.5) { adj(s, { en: -2 }); return ["申状に名を連ねなかったことを、村の者たちは覚えていました。用水の番の順番が、あなたの家だけ夜中になりました。", "bad"]; } return null; } } },
  { id: "kanjinso", when: (s) => s.st === "so" && s.sex === "m" && s.age >= 25 && s.age <= 55,
    build: (s) => ({ title: "節目の賭け ― 勧進の旅", lead: "大水で落ちた橋を架け直すため、勧進帳を持って国々を回る聖を、寺が探しています。何年もかかる旅で、集まらなければ、橋は架かりません。", src: SRC_KANJINSO, options: [
      { label: "勧進帳を携えて、国々を回る", desc: "体↓ 道中が危うい　橋が架かれば徳↑↑ 縁↑。集まらないことも", apply: (st) => { adj(st, { hp: -4 }); addRisk(st, 0.01, "勧進の旅の途中で", "峠の向こうの村まで、あと半日でした。"); kkSet(st, "kanjinso", "a", 3, 6); return ["勧進帳を携えて、国々を回り始めました。門前で断られた数は、数えないことにしました。"]; } },
      { label: "寺に残って、経を読む", desc: "何も起きない", apply: () => ["寺に残りました。橋のことは、毎朝の経の中で祈ることにしました。"] }
    ] }),
    later: { a: (s) => { if (R() < 0.6) { adj(s, { toku: 6, en: 4 }); kkWin(s); return ["あなたが勧進して回った橋が、架かりました。渡り初めの日、橋のたもとに、寄進した人々の名を書いた札が立ちました。", "good"]; } adj(s, { toku: 2 }); return ["勧進は、思ったほど集まりませんでした。橋は、川の半分まで架かっています。", "n"]; } } },
  { id: "kariage", when: (s) => s.st === "kyomin" && isCity(s) && s.age >= 20 && s.age <= 50 && s.wealth > -1 && !(s.tier && s.tier.id === "kashiage" && s.st === s.birthStatus),
    build: (s) => ({ title: "節目の賭け ― 借上の銭", lead: "借上が、銭を貸そうと言っています。仕入れを増やせば、見世棚も大きくできます。利息は、なかなかのものです。", src: SRC_KARIAGE, options: [
      { label: "借りて、仕入れを増やす", desc: "いま財↑　いずれ利息つきで返す。売れ残れば、借りだけが残る", apply: (st) => { st.wealth += 2; kkSet(st, "kariage", "a", 1, 3, 2); return ["借上から銭を借り、仕入れを増やしました（財 +2）。証文の利息の欄は、見ないことにしました。"]; } },
      { label: "手持ちの銭だけで商う", desc: "何も起きない", apply: () => ["手持ちの銭だけで商うことにしました。見世棚は、去年と同じ大きさです。"] }
    ] }),
    later: { a: (s, rec) => { if (R() < 0.55) { s.wealth += rec.v * 1.6 - rec.v * 1.3; kkWin(s); return ["借りた銭で仕入れた品が、よく売れました。利息をつけて返しても、少し手元に残りました（財 +" + fmtW(rec.v * 0.3) + "）。", "good"]; } s.wealth += rec.v * 0.4 - rec.v * 1.3; return ["仕入れた品が、売れ残りました。借上は、利息の日を一日も間違えませんでした（財 −" + fmtW(rec.v * 0.9) + "）。", "bad"]; } } },
  { id: "menoto", when: (s) => s.sex === "f" && ["kanjin", "kizoku", "gokenin", "gozoku"].includes(s.st) && s.married && s.age >= 17 && s.age <= 36 && !!kidOf(s, 0, 1),
    build: (s) => ({ title: "節目の賭け ― 乳母に", lead: "生まれたばかりの子がいるあなたに、" + (isBuke(s) ? "一族の惣領の家から、生まれた若君の乳母にと声がかかりました。乳母の家は、主家の後ろ盾になります。" : "公卿の家から、生まれた若君の乳母にと声がかかりました。"), src: SRC_MENOTO, options: [
      { label: "乳母に上がる", desc: "縁↑↑　乳母子との絆が、いずれ家を助ける。主家が傾けば、一緒に傾く", apply: (st) => { adj(st, { en: 4 }); kkSet(st, "menoto", "a", 8, 14); return ["若君の乳母に上がりました。わが子と若君を、同じ膝で育てることになりました。"]; } },
      { label: "自分の子を育てる", desc: "何も起きない", apply: () => ["断って、自分の子を育てることにしました。"] }
    ] }),
    later: { a: (s) => { if (R() < 0.7) { adj(s, { en: 5 }); kkWin(s); return ["乳母として育てた若君が、一人前になりました。あなたの子を、乳母子として、いつもそばに置いてくれます。", "good"]; } adj(s, { en: -4 }); return ["乳母として仕えた主家が、争いに敗れて傾きました。乳母の家も、肩身が狭くなりました。", "bad"]; } } },
  { id: "areta", when: (s) => (s.st === "nomin" || s.st === "gozoku") && !isCity(s) && s.age >= 20 && s.age <= 50 && s.wealth > -1,
    build: (s) => ({ title: "節目の賭け ― 荒れ田を開く", lead: "村はずれに、" + (s.year >= 1232 ? "飢饉で耕す者のいなくなった" : "長く放っておかれた") + "荒れ田があります。開き直して耕せば、あなたの家の田になります。ただ、人手と種もみと、何年かの辛抱が要ります。", src: SRC_ARETA, options: [
      { label: "借りてでも人を雇い、荒れ田を開き直す", desc: "財↓↓（足りなければ借りる） 体↓　田になれば以後ずっと財↑。大水で流されることも", apply: (st) => { const c = Math.round(2.5 * Math.max(1, sc(st)) * 10) / 10; const b = kkPay(st, c); adj(st, { hp: -3 }); kkSet(st, "areta", "a", 2, 4); return ["人を雇い、荒れ田の草を焼き、畦を築き直しました（財 −" + fmtW(c) + "）。" + b + "最初の年の稲は、まばらにしか育ちませんでした。"]; } },
      { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。荒れ田には、今年も薄が揺れています。"] }
    ] }),
    later: { a: (s) => { if (R() < 0.6) { s.flags.land = (s.flags.land || 0) + 1; kkWin(s); return ["開き直した荒れ田に、ようやく稲が揃って実りました。この田は、もうあなたの家の田です。", "good"]; } adj(s, { en: 1 }); return ["開き直した田は、大水で畦ごと流されました。また、薄の原に戻りました。手伝ってくれた者たちが、黙って肩を叩いてくれました。", "bad"]; } } },
  { id: "segyo", when: (s) => s.st === "so" && s.age >= 20 && (hardYear(s) || yearTags(s).has("famine") || yearTags(s).has("epidemic") || s.flags.badY === s.year - 1),
    build: (s) => ({ title: "節目の賭け ― 門前の人々", lead: "飢えと病の人々が、寺の門前に集まっています。粥を炊いて施し、病人を寺に入れて看るか、門を閉ざすか。看病すれば、病がうつるかもしれません。", src: SRC_SEGYO, options: [
      { label: "粥を施し、病人を看る", desc: "徳↑↑ 体↓ 病がうつることも　救われた者が、いつか訪ねてくるかも", apply: (st) => { adj(st, { toku: 5, hp: -3 }); addRisk(st, 0.015, "看病していた病人の病がうつって", "最後まで、粥の鍋のそばにいました。"); kkSet(st, "segyo", "a", 3, 7); return ["門を開き、粥を炊いて施しました。病人を寺の一間に寝かせ、夜通し看ました。"]; } },
      { label: "門を閉ざし、経を読む", desc: "徳↓　寺の蓄えは守れる", apply: (st) => { adj(st, { toku: -3 }); return ["門を閉ざし、経を読みました。門の外の声は、経の声より大きく聞こえました。"]; } }
    ] }),
    later: { a: (s) => { if (R() < 0.65) { adj(s, { en: 4, toku: 2 }); kkWin(s); return ["何年か前の飢えの年、門前で粥を受けたという者が、寺を訪ねてきました。今は、隣の郷で田を耕しているそうです。籾を一俵、置いていきました。", "good"]; } return ["あの年に看た病人たちのうち、何人が生き延びたのかは、分かりません。名を聞いておけばよかったと、ときどき思います。", "n"]; } } },
  { id: "zenkoji", w: 0.5, max: 2, when: (s) => s.age >= 25 && s.age <= 62 && !["genin"].includes(s.st) && !isNoble(s) && s.year >= 1200 && s.wealth > -1,
    build: (s) => ({ title: "節目の賭け ― 善光寺参り", lead: "信濃の善光寺へ参る人々の一行に、加わらないかと誘われました。鎌倉の武士たちの間でも、評判の寺です。旅の費えは、安くありません。", src: SRC_ZENKOJI, options: [
      { label: "借りてでも、一行に加わる", desc: "財↓ 体↓ 道中が危うい　徳↑↑ 旅の縁が、いずれ返ってくることも", apply: (st) => { const c = Math.round(0.8 * Math.max(1, sc(st)) * 10) / 10; const b = kkPay(st, c); adj(st, { toku: 5, hp: -3 }); addRisk(st, 0.006, "善光寺参りの道中で", "碓氷の峠は、思ったより寒かったのです。"); kkSet(st, "zenkoji", "a", 2, 5); return ["善光寺に参りました（財 −" + fmtW(c) + "）。" + b + "内陣の暗がりで、隣の見知らぬ人と、手を取り合って歩きました。"]; } },
      { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。一行は、にぎやかに出かけていきました。"] }
    ] }),
    later: { a: (s) => { if (R() < 0.6) { adj(s, { en: 3 }); kkWin(s); return ["善光寺参りで一緒だった者が、遠くから訪ねてきました。旅の話で、夜がふけました。", "good"]; } adj(s, { w: -0.3 * Math.max(1, sc(s)) }); return ["善光寺参りの旅の借りが、まだ少し残っています。御利益の分を差し引いても、足りません。", "n"]; } } }
];
const KAKE_BY = {}; KAKE.forEach(k => KAKE_BY[k.id] = k);
function atomeWin(s, p, ko) {
  const lord = s.st === "bushi" ? "主人" : "惣領";
  if (R() < p) { adj(s, { en: 5 }); kkWin(s); return ["跡目争いは、あなたのついた側が勝ちました。新しい" + lord + "は、あなたを一族の中で重く扱うようになりました。" + gainKo(s, ko), "good"]; }
  adj(s, { en: -5 });
  if (s.st === "gokenin" && (s.flags.shoryo || 0) >= 2) { s.flags.shoryo -= 1; return ["跡目争いは、あなたのついた側が負けました。分けてもらっていた郷の一つを、新しい惣領に取り上げられました。", "bad"]; }
  const c = Math.min(Math.max(0, s.wealth) * 0.2, 2 * Math.max(1, sc(s))); s.wealth -= c;
  return ["跡目争いは、あなたのついた側が負けました。新しい" + lord + "の前では、口を開かないことにしています" + (c > 0 ? "（詫びの品に 財 −" + fmtW(c) + "）" : "") + "。", "bad"];
}
function kakeEligible(s) { const d = s.flags.kkDone || {}, n = s.flags.kkN || {}; return KAKE.filter(k => !(d[k.id] && s.year - d[k.id] < KAKE_AGAIN) && !(k.max && (n[k.id] || 0) >= k.max) && k.when(s)); }
function chKake(s) {
  const pool = kakeEligible(s);
  if (!pool.length) return null;
  const k = wpick(pool.map(x => ({ w: x.w || 1, x }))).x;
  s.flags.kakeAt = s.age; (s.flags.kkDone = s.flags.kkDone || {})[k.id] = s.year; (s.flags.kkN = s.flags.kkN || {})[k.id] = ((s.flags.kkN || {})[k.id] || 0) + 1; s.flags.kakeN = (s.flags.kakeN || 0) + 1;
  return Object.assign({ kind: "kake", kakeId: k.id }, k.build(s));
}
// 何年か後に返ってくる：一年に一つだけ
function kakeLater(s) {
  const L = s.flags.kkL;
  if (L && L.length) {
    const i = L.findIndex(x => s.year >= x.due);
    if (i >= 0) {
      const rec = L.splice(i, 1)[0], K = KAKE_BY[rec.id], f = K && K.later && K.later[rec.k];
      const r = f ? f(s, rec) : null;
      if (r) s.yearLogs.push({ age: s.age, year: s.year, t: r[0], k: r[1] || "n", pre: "後日", src: K.src });
    }
  }
  // 二つの皇統：院政が入れ替わる年に、ついた側の浮き沈みが返ってくる
  const sw = RYOTO_SWAP.find(x => x.y === s.year);
  if (sw && (s.flags.ryoto === "j" || s.flags.ryoto === "d") && s.alive) {
    const win = s.flags.ryoto === sw.side;
    if (win) { adj(s, { en: 5 }); if (isOfficial(s)) roAdd(s, 2); kkWin(s); }
    else adj(s, { en: -4 });
    s.yearLogs.push({ age: s.age, year: s.year, t: sw.t + (win ? RYOTO_NAME[s.flags.ryoto] + "に仕えてきたあなたにも、声がかかるようになりました。" : RYOTO_NAME[s.flags.ryoto] + "に仕えてきたあなたは、しばらく御所に呼ばれなくなりました。"), k: win ? "good" : "bad", pre: "後日", src: SRC_RYOTO });
  }
}

/* ---------------- くぐり抜けたもの（大きな出来事を生き延びた記録） ---------------- */
const KG_NAME = { 1185: "元暦の大地震", 1189: "奥州合戦", 1221: "承久の乱", 1230: "寛喜の飢饉", 1231: "寛喜の飢饉", 1247: "宝治合戦", 1257: "正嘉地震", 1258: "正嘉の飢饉", 1259: "正嘉の飢饉", 1274: "文永の役", 1281: "弘安の役", 1285: "霜月騒動", 1331: "元弘の乱", 1333: "元弘の乱", 1335: "中先代の乱", 1350: "観応の擾乱", 1351: "観応の擾乱", 1352: "観応の擾乱" };
const KG_KINDS = ["famine", "epidemic", "war", "disaster"];
function kgLabel(h, tag, y) {
  if (tag !== "epidemic" && KG_NAME[y]) return KG_NAME[y];
  if (tag === "epidemic") return wareki(y) + "の" + (h.epi === "hashika" ? "赤斑瘡（はしか）" : h.epi === "hoso" ? "疱瘡（天然痘）" : "疫病");
  if (tag === "disaster") return wareki(y) + "の" + (["kamakura", "togoku"].includes((h.reg || [])[0]) ? "鎌倉の" : "") + "大地震";
  if (tag === "famine") return wareki(y) + "の飢饉";
  return wareki(y) + "の戦乱";
}
// その年に出会った大きな出来事（生き延びたかどうかは、年の終わりに決まる）
function kgCollect(s, h) {
  if (!h.tags) return;
  for (const tag of KG_KINDS) if (h.tags.includes(tag)) {
    // 疫病は、年号が変わるほどの流行（eki）か、自分がかかって治ったもの（疱瘡・赤斑瘡）だけを数える
    if (tag === "epidemic" && (!h.epi || ((h.epi === "hoso" || h.epi === "hashika") && s.flags.sickY !== s.year))) continue;
    const t = kgLabel(h, tag, s.year); (s.kgNow = s.kgNow || []).some(x => x.t === t) || s.kgNow.push({ t, k: tag, y: s.year }); }
}
function kgAdd(s, t, k) { (s.kgNow = s.kgNow || []).some(x => x.t === t) || s.kgNow.push({ t, k, y: s.year }); }
const KG_LINE = {
  famine: (t) => "「" + t + "」を、生き延びました。" + pick(["今年は、麦の穂がよく出ています。", "やせた子どもたちの頬に、少し肉が戻ってきました。", "炊いた粥が、去年より少しだけ濃くなりました。"]),
  epidemic: (t) => "「" + t + "」を、くぐり抜けました。" + pick(["寝込んだ者も、起き上がって田に出ています。", "門口に貼った札を、そろそろはがしてもよさそうです。"]),
  war: (t) => "「" + t + "」の年を、生き延びました。" + pick(["焼けた辻にも、また市が立ち始めました。", "戦の話は、いつのまにか、酒の席の昔話になりました。"]),
  disaster: (t) => "「" + t + "」で崩れた家が、建て直されました。" + pick(["柱の継ぎ目が、まだ白く新しいままです。", "地面が揺れるたびに、まだ皆で顔を見合わせます。"]),
  fire: () => "焼け跡に、新しい柱が立ちました。",
  tokusei: (t) => "「" + t + "」の騒ぎを、くぐり抜けました。貸し借りの話は、しばらく誰もしたがりません。"
};
// 去年までに出会った出来事のうち、今年はもう続いていないものを、一行で記す（死んだ年の出来事は数えない）
function kgEmit(s) {
  const P = s.flags.kgPend;
  if (!P || !P.length) return;
  const now = new Set((s.kgNow || []).map(x => x.t));
  const done = P.filter(x => !now.has(x.t));
  if (!done.length) return;
  s.flags.kgPend = P.filter(x => now.has(x.t));
  s.kuguri = s.kuguri || [];
  const fresh = done.filter(x => !s.kuguri.some(k => k.t === x.t));
  fresh.forEach(x => s.kuguri.push({ t: x.t, k: x.k, y: x.y }));
  if (!fresh.length) return;
  const x = fresh[0], f = KG_LINE[x.k] || KG_LINE.war;
  s.yearLogs.push({ age: s.age, year: s.year, t: f(x.t) + (fresh.length > 1 ? "（ほかに、" + fresh.slice(1).map(y => "「" + y.t + "」").join("") + "も）" : ""), k: "kg", pre: "生き延びた" });
  s.flags.hardAt = s.year - 1;
}
function kgKeep(s) {
  if (!s.alive || !s.kgNow || !s.kgNow.length) { s.kgNow = []; return; }
  const P = s.flags.kgPend || (s.flags.kgPend = []);
  for (const x of s.kgNow) if (!P.some(p => p.t === x.t) && !(s.kuguri || []).some(k => k.t === x.t)) P.push(x);
  s.kgNow = [];
}

/* ---------------- 小さな喜び（つらい年のあとに来やすい） ---------------- */
const SRC_HAKAMA = "Wikipedia「袴着」（幼児の成長を祝い、初めて袴を着せる儀式。平安時代に貴族の間で行われた。古くは男女の別なく3〜7歳の間に行った）";
const SRC_DENGAKU = "Wikipedia「田楽」（もとは耕田儀礼の伴奏と舞踊。鎌倉時代には演劇的な要素が加わって田楽能と称され、執権北条高時は田楽に耽溺した）";
const SRC_GION = "Wikipedia「祇園祭」（明治までは祇園御霊会と呼ばれた。御霊会は疫神や死者の怨霊などを鎮めなだめるためのもの）";
const SRC_HOJOE = "Wikipedia「流鏑馬」（『吾妻鏡』文治3年8月15日条に鶴岡八幡宮放生会の流鏑馬）";
const SRC_MUGI = "Wikipedia「二毛作」（日本で二毛作が広まったのは鎌倉時代で、畿内や西日本一帯に、稲を表作とし麦を裏作とする二毛作が普及した）";
const SRC_SEYOKU = "Wikipedia「銭湯」（寺院は貧しい人々や病人などを対象に施浴を行った。鎌倉時代になると、一般の人にも無料で開放する寺社が現れた）";
const JOYS = [
  { id: "hakama", when: (s) => (isNoble(s) || s.st === "kanjin") && s.children.some(c => c.alive && !c.hakama && s.year - c.y >= 2 && s.year - c.y <= 6), fx: (s) => { const c = s.children.find(c => c.alive && !c.hakama && s.year - c.y >= 2 && s.year - c.y <= 6); c.hakama = 1; adj(s, { en: 1 }); return ["子「" + childName(c, s.year) + "」の袴着（着袴）を祝いました。初めての小さな袴の裾を、さっそく踏んで転びました。", SRC_HAKAMA]; } },
  { id: "dengaku", when: (s) => ["nomin", "gyomin", "gozoku", "genin"].includes(s.st) && !isCity(s), fx: (s) => { adj(s, { en: 1, hp: 1 }); return [pick(["田植えの日、笛と太鼓の田楽に合わせて、早乙女たちが苗を植えていきました。泥だらけの顔で、皆が笑っていました。", "鎮守の祭りに、田楽の一座が来ました。高足に乗った法師に、子どもたちが歓声を上げました。"]), SRC_DENGAKU]; } },
  { id: "gion", when: (s) => s.region === "kyo" && s.st !== "genin", fx: (s) => { adj(s, { hp: 1 }); return ["祇園の御霊会の行列を、人垣の後ろから見物しました。疫病の神をなだめる祭りだそうです。今年は、少しだけ信じてみることにしました。", SRC_GION]; } },
  { id: "hojoe", when: (s) => (s.region === "kamakura" || s.region === "togoku") && s.st !== "genin" && s.year <= 1333, fx: (s) => { adj(s, { en: 1 }); return ["鶴岡八幡宮の放生会で、流鏑馬を見物しました。的が割れるたびに、見物の人垣がどよめきました。", SRC_HOJOE]; } },
  { id: "mugi", when: (s) => s.st === "nomin" && ["kinai", "saigoku", "kyushu"].includes(s.region) && !hardYear(s), fx: (s) => { adj(s, { hp: 2 }); return ["裏作の麦が実りました。端境期の、腹の足しになります。", SRC_MUGI]; } },
  { id: "seyoku", when: (s) => ["hinin", "furo", "kyomin", "genin", "kugutsu"].includes(s.st) && (isCity(s) || s.region === "kinai"), fx: (s) => { adj(s, { hp: 2 }); return ["寺の施浴で、久しぶりに湯に入りました。垢といっしょに、何かが少し流れていった気がします。", SRC_SEYOKU]; } },
  { id: "saikai", when: (s) => s.age >= 16 && s.region !== s.birthRegion && (s.kin || []).some(k => k.alive && (k.rel === "父" || k.rel === "母")), fx: (s) => { const k = (s.kin || []).find(k => k.alive && (k.rel === "母" || k.rel === "父")); adj(s, { en: 1 }); return ["久しぶりに故郷へ帰り、" + k.rel + "の「" + (kinName(k) || k.rel) + "」に会いました。顔を見るなり、少し痩せたと言われました。", null]; } },
  { id: "osana", when: (s) => s.age >= 20 && !["genin", "so"].includes(s.st), fx: (s) => { adj(s, { en: 1 }); return [pick(["幼なじみと、久しぶりに顔を合わせました。昔、二人で叱られた話をして、笑いました。", "遠くに嫁いだ幼なじみが、里帰りしてきました。子を三人連れていました。"]), null]; } },
  { id: "mago", when: (s) => s.children.some(c => (c.kids || []).some(g => g.alive && s.year - g.y >= 2 && s.year - g.y <= 9)), fx: (s) => { let g = null; for (const c of s.children) { g = (c.kids || []).find(g => g.alive && s.year - g.y >= 2 && s.year - g.y <= 9); if (g) break; } adj(s, { en: 1 }); return ["孫の「" + grandName(g, s.year) + "」が、あなたの膝に乗ってきました。去年より、重くなりました。", null]; } },
  { id: "kosodachi", when: (s) => !isNoble(s) && s.children.some(c => c.alive && !c.out && s.year - c.y >= 5 && s.year - c.y <= 10), fx: (s) => { const c = s.children.find(c => c.alive && !c.out && s.year - c.y >= 5 && s.year - c.y <= 10); adj(s, { en: 1 }); return [isBuke(s) && c.sex === "m" ? "息子の「" + childName(c, s.year) + "」が、初めて小弓で的に当てました。当てた本人より、あなたのほうが大きな声を出しました。" : "子の「" + childName(c, s.year) + "」が、初めて一人で使いに出て、ちゃんと帰ってきました。おまけに、お釣りまでありました。", null]; } },
  { id: "minori", when: (s) => FARM(s) && !hardYear(s) && s.flags.badY && s.flags.badY >= s.year - 2, fx: (s) => { adj(s, { hp: 2 }); return ["久しぶりに、稲がよく実りました。去年の飢えを思えば、穂の重さがありがたく感じます。", null]; } },
  { id: "takuhatsu", when: (s) => s.st === "so", fx: (s) => { adj(s, { toku: 1 }); return ["托鉢の鉢に、見知らぬ子が干し柿を一つ入れて、走って逃げていきました。", null]; } }
];
function joyYear(s) {
  if (s.age < 6 || !s.alive || s.forceDeath) return;
  if ((s.flags.joyAt || -99) >= s.year - 1) return;
  const after = s.flags.hardAt != null && s.year - s.flags.hardAt >= 1 && s.year - s.flags.hardAt <= 2;
  if (R() >= (after ? 0.16 : 0.02)) return;
  const pool = JOYS.filter(j => { try { return j.when(s); } catch (e) { return false; } });
  if (!pool.length) return;
  const j = pick(pool), r = j.fx(s);
  s.flags.joyAt = s.year;
  s.yearLogs.push({ age: s.age, year: s.year, t: r[0], k: "good", joy: 1, src: r[1] || undefined });
}
// つらい年だったか（凶作・飢饉・疫病・戦乱・災害・火事・大きな損・身内の死）
function markHard(s) {
  const t = s.ytags || new Set();
  const badN = s.yearLogs.filter(l => l.k === "bad").length;
  if (hardYear(s) || t.has("epidemic") || t.has("war") || s.flags.fireY === s.year || badN >= 2 || (s.flags.lossMem && s.flags.lossMem.y === s.year)) s.flags.hardAt = s.year;
}

/* ---------------- 時代のめあて（図鑑） ---------------- */
// 綴りの記録（recordLife の項目）から判定する。kg：くぐり抜けたもの、top：段の頂上、mago：孫の数、kw：賭けの実り
const ERA_GOALS = [
  { id: "kikin", label: "寛喜か正嘉の大飢饉を、生き延びる", test: (x) => (x.kg || []).some(t => /寛喜の飢饉|正嘉の飢饉/.test(t)) },
  { id: "moko", label: "蒙古襲来の年（1274年か1281年）を、生きて越える", test: (x) => (x.by <= 1274 && x.dy > 1274) || (x.by <= 1281 && x.dy > 1281) },
  { id: "bakumetsu", label: "鎌倉の幕府の終わり（1333年）を、見届ける", test: (x) => x.by <= 1333 && x.dy > 1333 },
  { id: "kg3", label: "大きな出来事を、三つくぐり抜ける", test: (x) => (x.kg || []).length >= 3 },
  { id: "top", label: "立場の段の、いちばん上に立つ", test: (x) => !!x.top },
  { id: "kake", label: "節目の賭けで、実りを得る", test: (x) => (x.kw || 0) > 0 },
  { id: "mago", label: "孫の顔を見る", test: (x) => (x.mago || 0) > 0 },
  { id: "rokuju", label: "数え六十を越えて生きる", test: (x) => (x.ky || 0) > 60 }
];
function eraGoals(book) { const b = Array.isArray(book) ? book : []; return ERA_GOALS.map(g => ({ id: g.id, label: g.label, done: b.some(x => { try { return g.test(x); } catch (e) { return false; } }) })); }
// 段の頂上：一度でも上がって、次の段がもうない
function atTop(s) { if (!(s.flags.roseN > 0)) return false; const ri = riseInfoAny(s); return !!ri && !ri.next; }
function riseInfoAny(s) { const a = s.alive; s.alive = true; try { return riseInfo(s); } finally { s.alive = a; } }

/* ---------------- 初めての一生の守り（数え15まで） ---------------- */
const GUARD_SRC = "このゲームの初めての一生だけの割り切り。この時代の子の死亡は、過去帳の「幼くして亡くなったとき」の説明と同じ根拠（由比ヶ浜南遺跡の人骨からの推計＝長岡朋人ら、古代の戸籍の推計＝Farris）";
function guardLine() { return "初めての一生なので、幼いうちには死なないようにしてあります。この時代、実際には子どもの三人に一人ほどが、数え五つまでに亡くなりました。"; }

function choose(s, idx) {
  const c = s.queue.shift();
  if (!c) return [];
  const o = c.options[idx];
  if (!o || o.disabled) { s.queue.unshift(c); return null; }
  const lines = o.apply(s) || [];
  if (c.evId) (s.mem = s.mem || {})[c.evId] = { l: o.label, a: s.age, y: s.year };
  // 戦いを伴う選択には武功（小競り合いの分岐は fightOutcome の中で数える）
  const KO_EV = { sakai: [2, 0, 0], nanbokuB: [3, 3, 0] };
  const kov = o.ko || (c.evId && KO_EV[c.evId] ? KO_EV[c.evId][idx] : 0);
  if (kov && lines.length) lines[lines.length - 1] += gainKo(s, kov);
  const src = o.src || c.src;
  s.pendingLogs = (s.pendingLogs || []).concat(lines.map((t, i) => ({ age: s.age, year: s.year, t, k: o.k || "choice", pre: o.pre, src: i === lines.length - 1 ? src : undefined })));
  return lines;
}

/* ---------------- 最期のまとめ ---------------- */
/* ---------------- 最期のまとめ ---------------- */
// 辞世はこのゲームのための作（史料ではない）
const JISEI = {
  generic: "露の身を　つゆとも知らで　ながらへて　消ゆるきはにぞ　露と知りける",
  epi: "はやりやみ　年号さへも　かはれども　わが身ひとつは　かはらざりけり",
  poor: "年貢をば　をさめをさめて　この秋も　わが手に残る　藁ばかりなり",
  wall: "五位の壁　越えむとすれど　越えかねて　たてし梯子は　棺とぞなる",
  mononoke: "物の怪の　しわざと言ひて　祓へども　まことの敵は　薬師なかりき",
  long: "数へれば　知る人みなを　見送りて　われ一人のみ　粥をすすれり",
  rich: "質に入れ　流れし郷の　夢を見て　徳政の世に　目をばさましつ",
  monk: "末の世に　仏の御名を　唱へども　届くか否か　知るよしもなし",
  love: "通ひ路の　絶えて久しき　わが宿に　来るは迎への　雲ばかりなり",
  war: "一所懸命　守りし郷を　あとにして　名乗る間もなく　首ばかりなり",
  nameless: "譲り状に　田や馬と並び　書かれたる　わが名ばかりは　残りけるかな",
  asobi: "宿々を　うたひわたりて　この身こそ　遊びせむとて　生まれけるらし",
  hinin: "人の世の　端をあゆみて　送りたる　骸のかずに　われも入りけり",
  bakufu: "鎌倉の　谷の奥まで　焼けおちて　百五十年の　夢の跡かな"
};
function jisei(s) {
  if (s.age < 12) return null;
  const c = s.cause || "";
  if (/鎌倉の戦い|幕府の滅亡/.test(c)) return JISEI.bakufu;
  if (/乱|合戦|戦い|討たれ|役|騒動|所領争い|境/.test(c)) return JISEI.war;
  if (s.st === "so") return JISEI.monk;
  if (s.st === "kugutsu") return JISEI.asobi;
  if (s.st === "hinin") return JISEI.hinin;
  if (/疱瘡|疫病|はしか/.test(c)) return JISEI.epi;
  if (/物の怪|祟り/.test(c)) return JISEI.mononoke;
  if (s.age >= 65) return JISEI.long;
  if (s.flags.shichinagare || s.flags.tokuseiBack) return JISEI.rich;
  if (s.birthStatus === "kanjin" && s.rank === 8) return JISEI.wall;
  if (s.st === "genin" || s.st === "furo") return JISEI.nameless;
  if (s.sex === "f" && isNoble(s) && s.married) return JISEI.love;
  if (isCommoner(s) || /飢え/.test(c)) return JISEI.poor;
  return JISEI.generic;
}
function ojo(s) {
  let sc = s.toku + (s.st === "so" ? 15 : 0) + (s.flags.rinju ? 10 : 0) + (s.flags.nembutsu ? 10 : 0) + (s.flags.jishu ? 5 : 0) + rnd(-12, 12);
  if (s.age < 12) return { k: "rinne", t: "六道輪廻", d: "幼くして亡くなった子は、賽の河原で石を積むと言われます。ただしこの話が広まるのは、もう少し後の時代です。" };
  if (sc >= 58) return { k: "gokuraku", t: "極楽往生", d: "臨終のとき、紫の雲がたなびき、空から音楽が聞こえたと周囲が言い張りました。往生伝によくある話です。" };
  if (sc >= 22) return { k: "rinne", t: "六道輪廻", d: "たぶん、また人間に生まれます。次は、どの時代かわかりません。" };
  return { k: "jigoku", t: "地獄行き", d: "地獄の絵解きによれば、等活地獄の寿命は五百歳。ただし地獄の一日は、人間の年に直すと気が遠くなるほど長いそうです。" };
}
function nextKarma(ojoK, toku) {
  if (ojoK === "gokuraku") return { shuku: 0, kudoku: Math.round(20 + toku * 0.6) };
  if (ojoK === "jigoku") return { shuku: -60, kudoku: 0 };
  return { shuku: clamp(Math.round((toku - 15) * 1.5), 0, 70), kudoku: Math.round(toku * 0.15) };
}
const REBIRTH_COST = 40;
function epithet(s) {
  const a = s.age + 1;
  const sx = s.sex === "m" ? "男" : "女";
  const bn = STATUS[s.birthStatus].name;
  if (s.age < 5) return "数えで" + kazoe(a) + "の、名もなき幼子";
  if (s.age < 14) return "数えで" + kazoe(a) + "で逝った" + bn + "の" + (s.sex === "m" ? "息子" : "娘");
  if (s.kokumo) return "天皇の母となった姫君";
  if (s.flags.shogun) return "鎌倉に飾られた親王将軍";
  if (s.flags.shinnoShukke && s.st === "so") return "門跡となった法親王";
  if (s.gaiseki) return "天皇の外祖父";
  if (s.rank >= 14 && s.st !== "so") return "公卿まで上り詰めた人";
  if (s.flags.exiledEver && s.rank >= 9) return (s.flags.exileWhy || "政変") + "に敗れた公家";
  if (s.flags.polLater_genko === "lose" && s.flags.genkoDone) return "笠置から返り咲いた公家";
  if (s.flags.onsho && s.flags.mokoFought) return "鎌倉へ直訴して恩賞を得た御家人";
  if (s.flags.mokoFought && /文永|弘安/.test(s.cause || "")) return "博多の浜に散った" + (s.st === "gokenin" ? "御家人" : "武士");
  if (s.flags.botsu) return "負けた側について所領を失った御家人";
  if (s.flags.tokuseiBack) return "徳政令で所領を取り戻した御家人";
  if (s.flags.shichinagare) return "所領を借上に取られた御家人";
  if (s.flags.nyoin) return "院号を受けた女院";
  if (s.flags.naishi === 2) return "内侍司を取り仕切った典侍";
  if (s.flags.naishi === 1) return "帝のそばで取り次いだ内侍";
  if (s.flags.joJito) return "郷を治めた女地頭";
  if (s.flags.gokeHead) return "後家として家を差配した" + (s.st === "gokenin" ? "御家人の妻" : "武士の妻");
  if ((s.flags.hon || 0) >= 2) return HON[s.flags.hon] + "に叙された親王";
  if (s.flags.sangi) return "参議に連なった公卿";
  if (s.flags.shugodai) return "守護代として国の検断を担った" + (s.flags.rodoUp ? "、郎従あがりの御家人" : "御家人");
  if (s.flags.rodoUp && s.flags.newGokenin) return "郎従から御家人にまで上った武士";
  if (s.flags.newGokenin) return "手柄で御家人に加えられた武士";
  if ((s.flags.kubi || 0) >= 3) return "首を" + kanjiNum(Math.min(9, s.flags.kubi)) + "つ挙げた" + (s.st === "bushi" ? "郎従" : s.st === "gokenin" ? "御家人" : "武士");
  if ((s.flags.fights || 0) >= 6) return "小競り合いに明け暮れた" + (s.st === "bushi" ? "郎従" : s.st === "gokenin" ? "御家人" : "武士");
  if (s.flags.akuto) return "荘園領主に「悪党」と呼ばれた" + (s.st === "furo" ? "流れ者" : bn);
  if (s.flags.keigoEver && s.st === "gokenin") return "博多の浜を守り続けた御家人";
  if (s.flags.kando) return s.flags.kando + "を名乗った御家人";
  if (s.st === "gokenin" && s.flags.soryoNow) return "一族を束ねた惣領";
  if (s.st === "gokenin" && s.flags.banEver) return "京の門を守りに上った御家人";
  if (s.st === "so" && s.flags.sect && sectTopish(s)) {
    const k = s.flags.sect, lv = sectLv(s), f = s.sex === "f";
    if (f) return lv >= 2 ? "尼寺を預かった尼" : (k === "ritsu" ? "比丘尼の戒を受けた尼" : "庵を結んだ尼");
    const t = { zen: lv >= 3 ? sectStepName(s, 3) + "となった禅僧" : "寺を預かった禅僧", soto: lv >= 3 ? "山に寺を開いた禅僧" : "寺を預かった禅僧", jodo: "門徒を率いた念仏の僧", shinran: s.married ? "妻を持ち、門徒を率いた念仏の僧" : "門徒を率いた念仏の僧", ji: "道場を預かった時衆", nichiren: lv >= 2 ? "法華の寺を開いた僧" : "辻に立ち続けた法華の僧", ritsu: "律院の長老となった僧" }[k];
    if (t) return t;
  }
  if (s.st === "so" && s.flags.sect === "nichiren") return "法華経を説き続けた僧";
  if (s.st === "so" && s.flags.sect === "shinran" && s.married) return "妻を持った念仏の僧";
  if (s.st === "so") return s.flags.jishu ? "踊りながら国々を歩いた時衆" : s.flags.nisso ? "宋で学んで帰った僧" : s.flags.sogo ? "僧綱に上った僧" : (s.flags.shido ? "寺の籍のない聖" : "仏にすがった" + (s.sex === "m" ? "僧" : "尼"));
  if (s.flags.kamaBugyo) return "鎌倉で筆をふるった京の官人";
  if (s.flags.amidado) return "持仏堂を建てた" + STATUS[s.st].name;
  if (s.flags.myoshu && s.birthStatus === "nomin") return "名主に成り上がった百姓";
  if (s.birthStatus === "genin" && s.st === "bushi") return "下人から郎従になった男";
  if (s.flags.rodoUp) return "郎従から身を起こした武士";
  if (s.st === "bushi") return "主人の戦に生きた郎従";
  if (s.flags.cityUp && s.st === "kyomin") return "村を出て町に生きた" + sx;
  if ((s.loans || 0) >= 10) return "利息で肥えた" + STATUS[s.st].name;
  if (s.st === "furo") return "村を去った流れ者";
  if (s.st === "kyomin" && s.flags.daiku) return "番匠を束ねた大工";
  if (s.st === "kyomin" && s.flags.kashi) return "銭を貸して蔵を建てた借上";
  if (s.st === "gyomin" && s.flags.tone) return "浦を代表した刀禰";
  if (s.st === "kugutsu" && s.flags.choja) return "宿を束ねた長者";
  if (s.st === "hinin" && (s.flags.hl || 0) >= 5) return "宿を率いた長吏";
  if (s.st === "hinin" && s.flags.saikai) return "律僧から戒を授かった非人";
  if (s.flags.hisagi && s.sex === "f" && s.age >= 30) return s.st === "gyomin" ? "魚の桶を頭に載せて売り歩いた浦の女" : "品物を頭に載せて売り歩いた販女";
  if (s.st === "kugutsu") {
    if (s.flags.shira) return "男装で舞った白拍子";
    if (s.birthStatus !== "kugutsu") return "一座に身を投じた" + bn + "の" + (s.sex === "m" ? "男" : "娘");
    return s.sex === "m" ? "宿から宿へ渡った傀儡" : (s.region === "kinai" ? "舟で歌った江口の遊女" : "東海道の宿で歌った遊女");
  }
  if (s.st === "hinin") return { kiyomizu: "清水坂に生きた非人", narazaka: "奈良坂に生きた非人", hama: "鎌倉の浜に生きた非人" }[s.tier && s.birthStatus === "hinin" ? s.tier.id : ""] || "道ばたに生きた非人";
  if (s.st === "genin") return { gokenin: "御家人の館に仕えた所従", myoshu: "名主の田を耕し続けた下人", tera: "経を聞きながら働いた寺の下人", kuge: "牛車の陰に生きた下人" }[geninMaster(s)] || "名を残さなかった下人";
  if (s.birthStatus === "kanjin" && s.rank === 8) return "五位の壁に阻まれた官人";
  if (s.flags.nyobo) return "本名の残らなかった女房";
  if (s.st === "gyomin" && s.flags.bigboat) return "大きな舟を持った漁師";
  const kids = s.children.length;
  if (kids >= 7) return "子だくさんの" + STATUS[s.st].name;
  if (s.age >= 65) return "しぶとく長生きした" + STATUS[s.st].name;
  if (/飢え/.test(s.cause || "")) return "飢饉に呑まれた" + STATUS[s.st].name;
  return "ありふれた" + bn + "の" + sx;
}
function summary(s) {
  const kids = s.children.length, grown = s.children.filter(c => c.alive ? (s.year - c.y >= 15) : (c.dieAge >= 15)).length;
  const died = s.children.filter(c => !c.alive).length;
  return {
    birthText: birthText(Object.assign({}, s, { year: s.birthYear, region: s.birthRegion, st: s.birthStatus })),
    birthLabel: birthLabel(s),
    name: myName(s) + (s.nm && s.nm.dharma && !s.nm.custom && s.nm.secular ? "（俗名 " + s.nm.secular + "）" : ""),
    spouses: (s.spouses || []).slice(),
    lastYear: s.lastYear || null,
    seenHist: (s.seenHist || []).slice(), tierId: s.tier ? s.tier.id : null, birthStatus: s.birthStatus,
    parents: (s.kin || []).filter(k => k.rel === "父" || k.rel === "母").map(k => k.rel + "：" + (kinName(k) || "（名は伝わらない）")),
    childNames: s.children.map(c => ({ name: childName(c, s.year), alive: c.alive, dieAge: c.dieAge })),
    lineKids: lineageKids(s), magoN: s.children.reduce((a, c) => a + (c.kids || []).length, 0), magoAlive: s.children.reduce((a, c) => a + (c.kids || []).filter(g => g.alive).length, 0),
    tier: s.tier ? { label: s.tier.label, share: s.tier.share } : null,
    birthYear: s.birthYear, deathYear: s.year,
    birthWareki: wareki(s.birthYear), deathWareki: wareki(s.year),
    region: REGION[s.birthRegion], deathRegion: REGION[s.region],
    kyonen: s.age + 1, age: s.age,
    cause: s.cause, causeDesc: s.causeDesc,
    finalLabel: curLabel(s), rank: s.rank, rankName: RANKS[s.rank],
    wealth: s.wealth, wealthText: fmtW(s.wealth),
    kids, grown, kidsDied: died,
    married: s.marriages,
    jisei: jisei(s), ojo: ojo(s), epithet: (s._ep = s._ep || epithet(s)),
    ie: s.ie ? { gen: s.ie.gen, age0: s.ie.age0, from: s.ie.from, house: s.house ? { id: s.house.id, name: s.house.name, gen: s.house.gen } : null } : null, era: ERA_ID,
    birthP: s.birthP, odds: Math.round(1 / s.birthP),
    sex: s.sex, nameRecorded: s.sex === "m" ? ((isOfficial(s) && s.rank >= 9) || (s.st === "kouzoku" && !s.flags.shisei)) : (s.kokumo || !!s.flags.junbo),
    stats: { hp: Math.round(s.hp), sai: Math.round(s.sai), en: Math.round(s.en), toku: Math.round(s.toku) },
    war: s.flags.fights ? { fights: s.flags.fights, kubi: s.flags.kubi || 0, sakigake: s.flags.sakigake || 0, ko: Math.floor(s.ko || 0) } : null,
    album: albumPick(s),
    paths: pathsOf(s),
    kuguri: (s.kuguri || []).map(x => ({ t: x.t, y: x.y, k: x.k })), top: atTop(s), kakeWin: s.flags.kakeWin || 0, kakeN: s.flags.kakeN || 0
  };
}

/* ---------------- たどった道（図鑑） ---------------- */
// 生まれに関係なく、一生のうちに選び取れる道。図鑑の「たどった道」でそろえる
/* ---------------- たどった道（図鑑） ---------------- */
const PATHS = [
  { id: "shukke", label: "出家した", test: (s) => s.st === "so" && !s.flags.shido },
  { id: "hijiri", label: "寺の籍のない聖になった", test: (s) => !!s.flags.shido },
  { id: "jishu", label: "時衆として遊行した", test: (s) => !!s.flags.jishu },
  { id: "furo", label: "村を去って流れ者になった", test: (s) => s.st === "furo" },
  { id: "city", label: "村を出て京や鎌倉で暮らした", test: (s) => !!s.flags.cityUp },
  { id: "rodo", label: "郎従として仕えた", test: (s) => !!s.flags.rodoEver },
  { id: "bushi", label: "郎従から身を起こした", test: (s) => !!s.flags.rodoUp },
  { id: "myoshu", label: "名主に成り上がった", test: (s) => !!s.flags.myoshu },
  { id: "genin", label: "下人に身を落とした", test: (s) => s.st === "genin" && s.birthStatus !== "genin" },
  { id: "freed", label: "下人の身から解き放たれた", test: (s) => s.birthStatus === "genin" && s.st !== "genin" && s.st !== "furo" },
  { id: "kugutsu", label: "遊芸の道に入った", test: (s) => s.st === "kugutsu" && s.birthStatus !== "kugutsu" },
  { id: "akuto", label: "悪党と呼ばれた", test: (s) => !!s.flags.akuto },
  { id: "kaihatsu", label: "荒れ野を開いた", test: (s) => (s.flags.kaiYears || 0) >= 3 || (s.flags.konden || 0) >= 1 },
  { id: "banyaku", label: "京都大番役を務めた", test: (s) => !!s.flags.banEver },
  { id: "keigo", label: "博多の浜で異国警固番役を務めた", test: (s) => !!s.flags.keigoEver },
  { id: "moko", label: "蒙古と戦った", test: (s) => !!s.flags.mokoFought },
  { id: "onsho", label: "恩賞で地頭職を得た", test: (s) => !!s.flags.onsho },
  { id: "newgokenin", label: "御家人に加えられた", test: (s) => !!s.flags.newGokenin },
  { id: "sakigake", label: "先駆けで武功を立てた", test: (s) => (s.flags.sakigake || 0) >= 3 },
  { id: "shinon", label: "武功で新恩の地頭職を得た", test: (s) => !!s.flags.shinon },
  { id: "shugodai", label: "守護代を務めた", test: (s) => !!s.flags.shugodai },
  { id: "botsu", label: "所領を没収された", test: (s) => !!s.flags.botsu },
  { id: "shichi", label: "所領を質に入れた", test: (s) => !!s.flags.shichinagare || !!s.flags.tokuseiBack || s.flags.shichi > 0 },
  { id: "tokusei", label: "徳政令で所領を取り戻した", test: (s) => !!s.flags.tokuseiBack },
  { id: "jojito", label: "女地頭になった", test: (s) => !!s.flags.joJito },
  { id: "kando", label: "成功で衛門尉・兵衛尉になった", test: (s) => !!s.flags.kando },
  { id: "kamabugyo", label: "鎌倉で幕府の奉行人になった", test: (s) => !!s.flags.kamaBugyo },
  { id: "kugyo", label: "公卿に上った", test: (s) => s.rank >= 14 && s.birthStatus !== "kugyo" && s.birthStatus !== "kouzoku" },
  { id: "juryo", label: "知行国の国守になった", test: (s) => !!s.flags.juryoEver },
  { id: "nyobo", label: "女房として宮仕えした", test: (s) => !!s.flags.nyobo },
  { id: "kisaki", label: "入内した", test: (s) => !!s.flags.kisaki },
  { id: "kokumo", label: "国母になった", test: (s) => !!s.kokumo },
  { id: "shogun", label: "親王将軍として鎌倉に下った", test: (s) => !!s.flags.shogun },
  { id: "exile", label: "流罪になった", test: (s) => !!s.flags.exiledEver },
  { id: "sogo", label: "僧綱に任じられた", test: (s) => !!s.flags.sogo },
  { id: "nisso", label: "宋へ渡った", test: (s) => !!s.flags.nisso },
  { id: "saimen", label: "院の西面の武士になった", test: (s) => !!s.flags.saimen },
  { id: "shira", label: "白拍子になった", test: (s) => !!s.flags.shira },
  { id: "amidado", label: "持仏堂を建てた", test: (s) => !!s.flags.amidado },
  { id: "tenjo", label: "昇殿を許された", test: (s) => !!s.flags.tenjo },
  { id: "hon", label: "品位に叙された親王", test: (s) => (s.flags.hon || 0) >= 1 },
  { id: "naishi", label: "内侍・典侍として仕えた", test: (s) => !!s.flags.naishi },
  { id: "nyoin", label: "女院となった", test: (s) => !!s.flags.nyoin },
  { id: "joryo", label: "女子分の所領を譲られた", test: (s) => !!s.flags.joryo },
  { id: "gokehead", label: "後家として家を差配した", test: (s) => !!s.flags.gokeHead },
  { id: "kashi", label: "借上になった", test: (s) => !!s.flags.kashi },
  { id: "daiku", label: "大工職に補任された", test: (s) => !!s.flags.daiku },
  { id: "hisagi", label: "販女として売り歩いた", test: (s) => !!s.flags.hisagi },
  { id: "tone", label: "浦の刀禰になった", test: (s) => !!s.flags.tone },
  { id: "choja", label: "宿の長者になった", test: (s) => !!s.flags.choja },
  { id: "chori", label: "宿の長吏になった", test: (s) => (s.flags.hl || 0) >= 5 },
  { id: "saikai", label: "律僧から斎戒を授かった", test: (s) => !!s.flags.saikai },
  { id: "sect_nembutsu", label: "法然・親鸞の念仏の門に入った", test: (s) => s.flags.sect === "jodo" || s.flags.sect === "shinran" },
  { id: "sect_zen", label: "禅の寺に入った", test: (s) => s.flags.sect === "zen" || s.flags.sect === "soto" },
  { id: "sect_hokke", label: "日蓮の門下になった", test: (s) => s.flags.sect === "nichiren" },
  { id: "sect_ritsu", label: "律の戒を受けた", test: (s) => s.flags.sect === "ritsu" },
  { id: "jushoku", label: "寺や道場を預かる身になった", test: (s) => s.st === "so" && sectTopish(s) },
  { id: "saitai", label: "妻を持つ念仏の僧になった", test: (s) => s.st === "so" && s.flags.sect === "shinran" && s.married },
  { id: "long", label: "数え七十を越えて生きた", test: (s) => s.age >= 69 },
  { id: "kids", label: "七人以上の子をもうけた", test: (s) => s.children.length >= 7 },
  { id: "tenshoku", label: "家業を離れ、別の道に進んだ", test: (s) => !!s.flags.careerOther },
  { id: "mago", label: "孫の顔を見た", test: (s) => s.children.some(c => (c.kids || []).length > 0) }
];
function pathsOf(s) { return PATHS.filter(p => { try { return p.test(s); } catch (e) { return false; } }).map(p => p.id); }

/* ---------------- 家を継ぐ（docs/ie.md） ---------------- */
// 一生が終わったとき、生きている子のひとりとして続きを生きる。受け渡しの形と保存は common/ie.js
function ieLib(I) {
  if (I) return I;
  if (typeof root !== "undefined" && root && root.Ie) return root.Ie;
  try { return typeof require === "function" ? require("../common/ie.js") : null; } catch (e) { return null; }
}
function ieClone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
function houseNameOf(h, fallback) {
  if (h && h.myoji) return h.myoji + "家";
  if (h && h.uji) return h.uji + "氏の家";
  return (fallback || "名もなき者") + "の家";
}
function houseFlagText(f) { return Object.keys(f || {}).filter(k => HOUSE_FLAGS[k]).map(k => HOUSE_FLAGS[k]); }
function ieKids(s) { return s.children.filter(c => c.alive && c.y <= s.year); }
// 跡取りに決まっている子（決まっていなければ、いちばん上の男子、いなければいちばん上の子）
function ieDes(s) {
  const kids = ieKids(s);
  return kids.find(c => c.heir) || kids.filter(c => c.sex === "m").sort((a, b) => a.y - b.y)[0] || kids.slice().sort((a, b) => a.y - b.y)[0] || null;
}
// 生きている子（跡取りの候補）。to は跡取りが生きる版
function heirCandidates(s, I) {
  const L = ieLib(I);
  if (!s || !s.children) return [];
  const to = L ? L.destOf(s.year, ERA_ID).id : ERA_ID;
  const rule = inheritRule(s, heirBaseOf(s.st, s, null));
  const kids = s.children.map((c, i) => ({ c, i })).filter(x => x.c.alive && x.c.y <= s.year).map(({ c, i }) => ({
    i, name: childName(c, s.year), sex: c.sex, age: s.year - c.y, kazoe: s.year - c.y + 1, heir: c === rule.des, out: !!c.out, rel: c.sex === "m" ? "息子" : "娘",
    to, wealth: Math.round(s.wealth * rule.share(c) * 10) / 10, unit: W_UNIT, status: STATUS[heirBaseOf(s.st, s, c).st].name
  })).sort((a, b) => (b.heir - a.heir) || (b.age - a.age));
  // 孫（docs/ie.md 8）：子が亡くなっていたり、年をとりすぎていたりするときの跡取り
  const mago = [];
  s.children.forEach((c, i) => (c.kids || []).forEach((g, gi) => {
    if (!g.alive || g.y > s.year) return;
    mago.push({
      i, gi, name: grandName(g, s.year), sex: g.sex, age: s.year - g.y, kazoe: s.year - g.y + 1, heir: false, mago: true, rel: "孫",
      via: { name: childName(c, c.alive ? s.year : c.y + (c.dieAge || 0)), sex: c.sex, alive: !!c.alive },
      viaText: (c.alive ? "" : "亡き") + (c.sex === "m" ? "息子" : "娘") + "「" + childName(c, c.alive ? s.year : c.y + (c.dieAge || 0)) + "」の子",
      designated: magoDes(s, c, rule),
      to, wealth: Math.round(s.wealth * lineShare(s, c, rule) * 10) / 10, unit: W_UNIT, status: STATUS[heirBaseOf(s.st, s, g).st].name
    });
  }));
  mago.sort((a, b) => (b.designated - a.designated) || (b.age - a.age));
  return kids.concat(mago);
}
// 孫が嫡孫（惣領の筋）に当たるか：その孫の親が跡取りに決まっていた子（生きていても亡くなっていても）
function magoDes(s, c, rule) { return rule.des === c || (!c.alive && !!c.heir); }
// その子の筋が受け継ぐ割合（亡くなった子の筋も、子ひとり分として数える＝孫がその分を継ぐ）
function lineShare(s, c, rule) {
  if (c.alive) return rule.share(c);
  const kids = ieKids(s);
  if (!kids.length) return 1;
  const w = c.heir ? 2 : 1;
  return w / (kids.length + w);
}
// 受け渡しデータ（v1）を作る。gi を渡すと、i 番目の子の gi 番目の子（孫）が跡を継ぐ
function makeHandoff(s, i, I, gi) {
  const L = ieLib(I);
  const c0 = s.children[i];
  const mago = gi != null && gi !== "" && c0 && c0.kids ? c0.kids[gi] : null;
  if (gi != null && gi !== "" && !mago) return null;
  const c = mago || c0;
  if (!c || !c.alive || c.y > s.year) return null;
  const age = Math.max(0, s.year - c.y);
  const base = heirBaseOf(s.st, s, c), rule = inheritRule(s, heirBaseOf(s.st, s, null));
  const share = mago ? lineShare(s, c0, rule) : rule.share(c), des = mago ? magoDes(s, c0, rule) : rule.des === c;
  const pName = myName(s);
  const cName = (x) => mago ? grandName(x, s.year) : childName(x, s.year);
  // 親と同じ名にならないように（通字は残して、二文字目を替える）
  if (c.nm && cName(c) === pName) for (const k of ["adult", "given"]) if (c.nm[k] && c.nm[k].length >= 2 && !/親王/.test(c.nm[k])) { const ch = ["光", "長", "信", "経", "時", "親", "重", "資", "俊", "忠", "房", "業"].filter(x => x !== c.nm[k][1]); c.nm[k] = c.nm[k][0] + pick(ch) + c.nm[k].slice(2); break; }
  const H0 = s.house || null;
  const uji = base.uji || (c.nm && c.nm.uji) || (H0 && H0.uji) || "";
  const myoji = (c.nm && c.nm.myoji) || (H0 && H0.myoji) || "";
  const tsuji = (c.nm && c.nm.tsuji) || (H0 && H0.tsuji) || "";
  const house = {
    id: H0 ? H0.id : (L ? L.newHouseId() : "h_" + Date.now().toString(36)),
    gen: (H0 ? H0.gen : 1) + (mago ? 2 : 1), uji, myoji, tsuji,
    founder: H0 ? H0.founder : { name: pName, era: ERA_ID, year: s.birthYear },
    origin: H0 ? H0.origin : ERA_ID + ":" + s.birthStatus,
    name: H0 && H0.name && (!myoji || H0.myoji) ? H0.name : houseNameOf({ uji: base.st === "genin" ? "" : uji, myoji }, H0 ? H0.founder.name : ((s.nm && s.nm.secular) || pName))
  };
  const ri = (() => { try { return riseInfo(s); } catch (e) { return null; } })();
  const fl = Object.assign({}, houseFlags(s, c, des), base.flags || {});
  // 親族：もう一人の親・祖父母・兄弟姉妹（跡取りから見た続柄）
  const kin = [];
  if (mago) {
    // 孫から見た親族：間の子（父か母）とその連れ合い、祖父母（亡くなった人の連れ合い）、兄弟姉妹（間の子のほかの子）
    const ca = s.year - c0.y, side = c0.sex === "m" ? "父方" : "母方";
    kin.push({ rel: c0.sex === "m" ? "父" : "母", sex: c0.sex, age: c0.alive ? ca : Math.max(0, c0.dieAge || 0), alive: !!c0.alive, nm: ieClone(c0.nm), name: childName(c0, c0.alive ? s.year : c0.y + (c0.dieAge || 0)) });
    if (c0.married && c0.spNm) kin.push({ rel: c0.sex === "m" ? "母" : "父", sex: c0.sex === "m" ? "f" : "m", age: Math.max(age + 15, ca + Math.round(rnd(-3, 5))), alive: !!c0.spAlive, nm: ieClone(c0.spNm), name: c0.spouse || "" });
    if (s.married && s.spouse) kin.push({ rel: s.sex === "m" ? "祖母" : "祖父", side, sex: s.sex === "m" ? "f" : "m", age: Math.max(ca + 15, s.age - Math.round(rnd(-4, 6))), alive: !!s.spouseAlive, nm: ieClone(s.spouse.nm), name: spouseName(s) || "" });
    c0.kids.forEach((x, j) => {
      if (j === gi || !x.alive || x.y > s.year) return;
      const older = x.y < c.y || (x.y === c.y && j < gi);
      kin.push({ rel: older ? (x.sex === "m" ? "兄" : "姉") : (x.sex === "m" ? "弟" : "妹"), sex: x.sex, age: s.year - x.y, alive: true, nm: ieClone(x.nm), name: grandName(x, s.year) });
    });
  } else {
    if (s.married && s.spouse) {
      const eldest = Math.max(age, ...ieKids(s).map(x => s.year - x.y));
      const oa = s.sex === "m" ? Math.max(eldest + 15, s.age - Math.round(rnd(0, 9))) : Math.max(eldest + 17, s.age + Math.round(rnd(0, 9)));
      kin.push({ rel: s.sex === "m" ? "母" : "父", sex: s.sex === "m" ? "f" : "m", age: oa, alive: !!s.spouseAlive, nm: ieClone(s.spouse.nm), name: spouseName(s) || "" });
    }
    (s.kin || []).filter(k => k.alive && (k.rel === "父" || k.rel === "母")).forEach(k => kin.push({ rel: k.rel === "父" ? "祖父" : "祖母", side: s.sex === "m" ? "父方" : "母方", sex: k.sex, age: k.age, alive: true, nm: ieClone(k.nm), st: k.st, name: kinName(k) || "" }));
    s.children.forEach((x, j) => {
      if (j === i || !x.alive || x.y > s.year) return;
      const older = x.y < c.y || (x.y === c.y && j < i);
      kin.push({ rel: older ? (x.sex === "m" ? "兄" : "姉") : (x.sex === "m" ? "弟" : "妹"), sex: x.sex, age: s.year - x.y, alive: true, nm: ieClone(x.nm), name: childName(x, s.year), heir: x === rule.des ? 1 : 0 });
    });
  }
  const via = mago ? { name: childName(c0, c0.alive ? s.year : c0.y + (c0.dieAge || 0)), sex: c0.sex, alive: !!c0.alive, by: c0.y, dy: c0.alive ? null : c0.y + (c0.dieAge || 0), age: c0.alive ? s.year - c0.y : (c0.dieAge || 0), married: !!c0.married, spouse: c0.spouse || "", ci: i, gi } : null;
  const region = fixRegion(base.st, s.region, s);
  const kuniOk = s.birthKuni && region === s.birthRegion;
  return {
    v: 1, from: ERA_ID, to: L ? L.destOf(s.year, ERA_ID).id : ERA_ID, year: s.year,
    house,
    heir: {
      nm: ieClone(c.nm), nameText: cName(c), sex: c.sex, birthYear: c.y, age,
      status: base.st, birth: base.birth, statusLabel: STATUS[base.st].name, tier: ieTier(s, base, c, des),
      region, birthRegion: region, kuni: kuniOk ? s.birthKuni.n : null,
      wealth: Math.round(s.wealth * share * 100) / 100, unit: W_UNIT, incomeRef: STATUS[base.st].income,
      rise: ri ? { name: ri.name } : null, flags: fl,
      newName: !!base.newName, designated: des, share: Math.round(share * 1000) / 1000, nShare: rule.n, rule: mago ? magoRuleText(s, c0, des) + rule.text : rule.text, ruleSrc: mago ? MAGO_SRC + (rule.src ? "／" + rule.src : "") : rule.src, note: base.note || "",
      via: via || undefined
    },
    parent: { name: pName, sex: s.sex, deathYear: s.year, cause: s.cause, finalLabel: curLabel(s), epithet: s._ep || epithet(s), kyonen: s.age + 1, birthYear: s.birthYear, status: s.st, nm: ieClone(s.nm), age: s.age },
    kin, siblings: kin.filter(k => /兄|姉|弟|妹/.test(k.rel)).length
  };
}
// 体・才・縁・徳は受け継がない。同じ生まれで、その年まで育った人を何人か流してみて、値を借りる
function grownLike(birth, st, sex, birthYear, tier, age, flags) {
  let got = null;
  for (let t = 0; t < 6 && age >= 2; t++) {
    const g = newLife({ status: birth, sex, year: birthYear, tier: tier || undefined });
    g.noAlbum = true;
    if (g.st !== st) { g.st = st; Object.assign(g.flags, flags || {}); }
    let guard = 0;
    while (g.alive && g.age < age && guard++ < 900) {
      const r = advance(g);
      if (r.choice) { const ok = r.choice.options.map((o, k) => o.disabled ? -1 : k).filter(k => k >= 0); if (choose(g, ok.length ? pick(ok) : 0) == null) g.queue.shift(); }
    }
    if (g.alive && g.age >= age) { got = g; if (g.st === st) break; }
  }
  return got;
}
// 跡取りの一生を作る（newLife({ heir }) から呼ぶ）
function heirLife(h) {
  const hr = Object.assign({}, h.heir || {});
  const same = h.from === ERA_ID;
  const age = clamp(Math.round(hr.age || 0), 0, 95), year = h.year, birthYear = year - age;
  const sex = hr.sex === "f" ? "f" : "m";
  const base = same ? { st: STATUS[hr.status] ? hr.status : BIRTH_KEYS[BIRTH_KEYS.length - 1], birth: hr.birth, tier: hr.tier, newName: hr.newName } : mapFrom(h, hr);
  if (!STATUS[base.birth] || !STATUS[base.birth].birth) base.birth = STATUS[base.st] && STATUS[base.st].birth ? base.st : BIRTH_KEYS[BIRTH_KEYS.length - 1];
  if (!STATUS[base.st]) base.st = base.birth;
  hr.flags = Object.assign({}, same ? hr.flags || {} : {}, base.flags || {});
  const note = (hr.note || "") + (base.note || "");
  const tier = base.tier ? tierById(base.birth, base.tier, birthYear) : (base.tier === null ? null : undefined);
  let region = base.region || (REGION[hr.region] ? hr.region : null);
  if (!same && tier && tier.region) region = tier.region;
  const house = Object.assign({}, h.house || {});
  if (base.myoji && !house.myoji) house.myoji = base.myoji;
  if (base.uji && !house.uji) house.uji = base.uji;
  let nm = same && hr.nm && !base.newName ? ieClone(hr.nm) : null;
  if (!nm) {
    nm = ieMakeName(base.birth, sex, birthYear, region || "kinai", house, hr);
    if (!same && age >= 13 && hr.nameText && !nm._keep && !base.newName) nm.custom = hr.nameText;
    else if (!same && hr.nm && hr.nm.child && age < 13) nm.child = hr.nm.child;
    delete nm._keep;
  }
  const s = newLife({ status: base.birth, sex, year: birthYear, tier, nm });
  s.st = base.st; s.origin = base.st;
  if (region) s.region = fixRegion(s.st, region, null);
  s.birthRegion = s.region;
  s.birthKuni = null;
  if (KUNI[s.birthRegion] && KUNI_ST.includes(s.st)) s.birthKuni = (hr.kuni && KUNI[s.birthRegion].find(k => k.n === hr.kuni)) || pick(KUNI[s.birthRegion]);
  Object.assign(s.flags, hr.flags);
  s.age = age; s.year = year;
  // その年齢の子として、体・才・縁・徳を作り直す
  const g = grownLike(base.birth, base.st, sex, birthYear, tier, age, hr.flags);
  if (g) { for (const k of ["hp", "sai", "en", "toku"]) s[k] = g[k]; }
  else { s.hp = clamp(s.hp - Math.max(0, age - 40) * 0.6, 15, 90); s.sai = clamp(s.sai + Math.min(age, 30) * 0.6, 0, 100); s.en = clamp(s.en + Math.min(age, 30) * 0.3, 0, 100); s.toku = clamp(s.toku + age * 0.15, 0, 100); }
  // 財：受け継いだ分（前の版からなら、その身分の稼ぎの比で換算）
  let w = Number(hr.wealth) || 0;
  if (!same && hr.incomeRef > 0) w = w * (STATUS[s.st].income || 1) / hr.incomeRef;
  s.wealth = Math.round(w * 100) / 100;
  // 家の格から、少しの縁
  const gen = house.gen || 2;
  s.en = clamp(s.en + 3 + Math.min(4, gen - 2) + (s.tier && TIER_RICH.includes(s.tier.id) ? 2 : 0), 0, 100);
  // 親族
  const P = h.parent || {};
  // 孫が継ぐとき（hr.via）：亡くなったのは祖父母。間の子は父か母
  const via = hr.via && hr.via.name != null ? Object.assign({}, hr.via) : null;
  if (via && via.age == null && via.birthYear) via.age = Math.max(0, (via.alive === false && via.deathYear ? via.deathYear : h.year) - via.birthYear);
  const pRel = via ? (P.sex === "f" ? "祖母" : "祖父") : (P.sex === "f" ? "母" : "父");
  const kin = [{ rel: pRel, side: via ? (via.sex === "f" ? "母方" : "父方") : undefined, sex: P.sex === "f" ? "f" : "m", age: Math.max(0, (P.kyonen || 30) - 1), alive: false, nm: same && P.nm ? ieClone(P.nm) : { call: P.name || "" }, st: s.st }];
  if (via && !(h.kin || []).some(k => k.rel === (via.sex === "f" ? "母" : "父"))) kin.push({ rel: via.sex === "f" ? "母" : "父", sex: via.sex === "f" ? "f" : "m", age: Math.max(0, via.age || age + 22), alive: !!via.alive, nm: { call: via.name || "" }, st: s.st });
  for (const k of h.kin || []) kin.push({ rel: k.rel, side: k.side, sex: k.sex === "f" ? "f" : "m", age: Math.max(0, k.age || 0), alive: k.alive !== false, nm: same && k.nm ? ieClone(k.nm) : { call: k.name || "" }, st: same && k.st && STATUS[k.st] ? k.st : s.st });
  if (!kin.some(k => k.rel === "父")) kin.push({ rel: "父", sex: "m", age: age + 25, alive: false, nm: { call: "" }, st: s.st });
  if (!kin.some(k => k.rel === "母")) kin.push({ rel: "母", sex: "f", age: age + 22, alive: false, nm: { call: "" }, st: s.st });
  s.kin = kin;
  if (s.menoto && age >= 15) s.menoto.alive = R() < 0.5;
  // 済んだ節目（元服・裳着・一人前）と、この版の家の決まり
  heirSetup(s, g, base, h, hr);
  // 一人前を過ぎてから継いだなら、家督のあとに一度だけ「家業を続ける／家は守りつつ、別の道に進む」（docs/ie.md 10）
  if (age >= 15 && s.st !== "so") { s.flags.careerAsked = 1; s.flags.heirCareer = 1; }
  // 家と、受け継いだもの
  let note2 = base.newName && hr.nameText && !same ? "帝の子として、名を改めました。" : "";
  const myo = s.nm && !s.nm.custom && (s.nm.myoji || (s.nm.uji && ["shugo", "kokujin"].includes(s.st) ? s.nm.uji : ""));
  if (myo && !house.myoji) { house.myoji = myo; house.name = houseNameOf(house); note2 += "この代から、名字「" + myo + "」を名乗ります。"; }
  house.name = house.name || houseNameOf(house, P.name);
  s.house = house;
  const got = [];
  got.push(Math.abs(s.wealth) < 0.05 ? "財：なし" : "財 " + (s.wealth < 0 ? "借財 " : "") + fmtW(Math.abs(s.wealth)) + " " + W_UNIT + (hr.nShare > 1 ? "（子" + hr.nShare + "人で分けて）" : ""));
  const ht = houseFlagText(s.flags);
  if (ht.length) got.push("家に付くもの：" + ht.join("・"));
  if (house.myoji || house.uji) got.push((house.myoji ? "名字「" + house.myoji + "」" : "氏「" + house.uji + "」") + (house.tsuji ? "と、通字の「" + house.tsuji + "」" : ""));
  const viaRel = via ? (via.sex === "f" ? "母" : "父") : "";
  const viaText = via ? viaRel + "「" + (via.name || "") + "」は" + (via.alive ? "存命ですが、家は孫のあなたが直に継ぎます。" : "、すでに亡くなっています。") : "";
  s.ie = { gen, age0: age, from: h.from, fromYear: h.year, parent: { name: P.name, sex: P.sex, rel: pRel, cause: P.cause, kyonen: P.kyonen, epithet: P.epithet, finalLabel: P.finalLabel, deathYear: P.deathYear },
    via: via ? { name: via.name, sex: via.sex, alive: !!via.alive, rel: viaRel, text: viaText } : null,
    got, rule: hr.rule || "", ruleSrc: hr.ruleSrc, note: note + note2, designated: !!hr.designated, moved: !same };
  s.ie.rite = ieRite(s, P, pRel);
  s.ie.joke = ieJoke(s, h, hr);
  const pw = pRel + "「" + (P.name || "") + "」";
  s.logs = [{ age, year, t: ieWareki(year) + "（" + year + "年）、" + pw + "が亡くなり、" + REGION[s.region] + "で家を継ぐ。第" + kanjiNum(gen) + "代、数え" + (age + 1) + "。名は「" + myName(s) + "」。" + (via ? viaText.replace(/、すでに/, "すでに") : "") + (hr.rule || "") + note + note2, k: "birth", src: hr.ruleSrc || base.src }];
  s.birthP = STATUS[s.birthStatus].p || 1;
  s._alb = albState(s);
  if (s.flags.heirCareer) { const b = chHeirCareer(s); if (b) s.queue.push(b); }
  return s;
}
function ieJokeBase(s, h, hr) {
  const a = s.age;
  if (hr.via && hr.via.alive) return (hr.via.sex === "f" ? "母" : "父") + "は存命なのに、家督は孫のあなたへ。親子のあいだで、しばらく気まずい夕餉が続きそうです。";
  if (hr.via) return "親の顔は、あまり覚えていません。祖父母の譲り状のほうは、よく覚えることになりそうです。";
  if (s.st === "genin") return "受け継いだのは、主人の家での仕事です。主人のほうは、代替わりの挨拶もしませんでした。";
  if (s.wealth < 0) return "借財も、律儀に受け継ぎました。こればかりは、誰も分けてほしがりません。";
  if (a < 5) return "数え" + (a + 1) + "の当主です。家の者は、当主の言いつけより、乳の出を気にしています。";
  if (a >= 45) return "数え" + (a + 1) + "で、ようやく家督です。待たされた分、白髪のほうが先に増えていました。";
  if (!hr.designated && hr.nShare > 1) return "跡取りは別の子に決まっていました。家を継ぐといっても、取り分は兄弟の分け前ほどです。";
  if (hr.nShare >= 5) return "兄弟姉妹は、あなたを入れて" + hr.nShare + "人。分ければ、一人分はこのくらいです。";
  return null;
}
// ― 鎌倉版の決まり ―
const ERA_ID = "kamakura", ERA_NAME = "鎌倉", W_UNIT = "石";
function ieWareki(y) { return wareki(y); }
// 跡取りが受け継ぐ身分（この版の身分のキー）。出家した親は、出家前の身分で数える。c は跡取り
function heirBaseOf(st, s, c, depth) {
  const f = c && c.sex === "f";
  if (st === "so" && !depth) return heirBaseOf(s.flags.shukkeFrom && s.flags.shukkeFrom !== "so" ? s.flags.shukkeFrom : s.birthStatus, s, c, 1);
  if (st === "kouzoku") return (s.flags.tenno || s.flags.kisaki) ? { st: "kouzoku", birth: "kouzoku", newName: true } : { st: "kugyo", birth: "kugyo", uji: "源", note: "皇族の子として、源の姓を賜り、臣下に下りました。" };
  // 郎従（bushi）の子：息子は郎従として仕え、娘は百姓の家の娘として暮らす
  if (st === "bushi") return f ? { st: "nomin", birth: "nomin" } : { st: "bushi", birth: "nomin", flags: { rodo: 1, rodoEver: 1 } };
  if (st === "furo") return { st: "furo", birth: "nomin" };
  if (STATUS[st] && STATUS[st].birth) return { st, birth: st };
  return { st: "nomin", birth: "nomin" };
}
// 家の性質として受け継ぐもの（所領・家職・暮らし向き）。位階・官職・僧の位・武功は受け継がない
const HOUSE_FLAGS = { ox: "牛", tools: "農具", land: "買い足した田", konden: "開いた田", shoryo: "所領（地頭職）", farShoryo: "遠国の所領", onshoLand: "恩賞の地頭職", myoshu: "名主の家", genin: "下人", yoroi: "大鎧と太刀", goodHorse: "名馬", shop: "見世棚", kashi: "借上の家業", daiku: "大工職", choja: "宿の長者の家", shukuIe: "宿の家", bigboat: "大きな舟", juryoHouse: "受領の家柄" };
function houseFlags(s, c, des) {
  const o = {};
  for (const k in HOUSE_FLAGS) if (s.flags[k]) o[k] = s.flags[k];
  if (o.myoshu) o.risen = 1;
  // 惣領（嫡子）でない子には、分けられた小さな所領だけ
  if (!des) { delete o.farShoryo; delete o.onshoLand; delete o.yoroi; delete o.goodHorse; delete o.genin; delete o.myoshu; delete o.risen; if (o.shoryo > 1) o.shoryo = 1; }
  return o;
}
function ieBuke(st) { return st === "gokenin" || st === "gozoku" || st === "bushi"; }
function ieUpper(st) { return ["kouzoku", "kugyo", "kizoku", "kanjin"].includes(st); }
// 相続：武家は女子も含めた分割相続。惣領（嫡子）が主な部分を継ぎ、残りを庶子と女子に分けた。鎌倉後期には女子への譲りが一期分になっていく
function inheritRule(s, base) {
  const kids = ieKids(s), des = ieDes(s);
  const buke = ieBuke(base.st), upper = ieUpper(base.st), late = s.year >= 1280;
  const part = (c) => buke ? (c === des ? 3 : (c.sex === "f" && late ? 0.4 : 1)) : upper ? (c === des ? 1.5 : 1) : (c === des ? 3 : 1);
  const tot = kids.reduce((a, c) => a + part(c), 0) || 1;
  const what = base.st === "gyomin" ? "家と舟" : ["kyomin", "kugutsu", "furo", "hinin"].includes(base.st) ? "家と家財" : "家と田";
  return {
    des, n: kids.length, share: (c) => kids.length ? part(c) / tot : 1,
    text: base.st === "genin" ? "下人の家には、分けるほどの財はありません。譲り状に名が載るのは、むしろ下人のほうです。"
      : buke ? "譲り状によって、所領の主な部分は惣領（嫡子）が継ぎ、残りは庶子と娘に分けられました。" + (late ? "娘の取り分は、一代限りの一期分です。" : "")
      : upper ? "親は譲り状を書き残していました。家領と家財は、子らに分けられました。" : what + "は跡取りが継ぎ、残りを兄弟で分けました。",
    src: buke ? "Wikipedia「惣領制」（中世の武士の相続は女子も含めた諸子間の分割相続。惣領（嫡子）が主要部分を継承し、残りを庶子や女子に分けた）／「一期分」" : upper ? "Wikipedia「譲状」" : undefined
  };
}
function ieTier(s, base, c, des) {
  if (base.birth === "gokenin" && s.birthStatus === "gokenin" && s.tier) return s.tier.id === "soryo" ? (des ? "soryo" : "shoshi") : s.tier.id;
  if (base.birth === s.birthStatus && s.tier && (TIERS[base.birth] || []).some(t => t.id === s.tier.id)) return s.tier.id;
  if (base.birth === "nomin" && s.flags.myoshu && des) return "myoshu";
  if (base.birth === "kyomin" && s.flags.kashi && des) return "kashiage";
  return null;
}
// 身分に合った住まい（京の身分は京に、町の民は京か鎌倉に、田の身分は国に）
function fixRegion(st, region, s) {
  if (["kouzoku", "kugyo", "kizoku", "kanjin"].includes(st)) return "kyo";
  if (st === "kyomin") return region === "kamakura" ? "kamakura" : "kyo";
  if ((region === "kyo" || region === "kamakura") && ["nomin", "gyomin", "gozoku", "bushi"].includes(st)) return s && s.birthRegion && s.birthRegion !== "kyo" && s.birthRegion !== "kamakura" ? s.birthRegion : (region === "kamakura" ? "togoku" : "kinai");
  return REGION[region] ? region : "kinai";
}
const KUNI_ST = ["nomin", "gyomin", "gozoku", "genin", "gokenin", "hinin", "bushi", "furo"];
function ieMakeName(birth, sex, year, region, house, hr) {
  const nm = makeName(birth, sex, year, region, { uji: house.uji, myoji: house.myoji, tsuji: house.tsuji, order: sex === "m" ? 0 : null });
  // 前の世の名を、武家の名乗り（名字・仮名・実名）に載せかえる
  const o = hr && hr.nm;
  if (o && isBukeSt(birth) && sex === "m" && (hr.age || 0) >= 13 && (o.adult || o.given) && !/麻呂|万呂|丸$/.test(o.adult || o.given)) {
    nm.given = (o.adult || o.given).slice(0, 2); nm.kana = nm.kana || kanaFor(nm.order); nm._keep = 1;
  }
  return nm;
}
function heirSetup(s, g, base, h, hr) {
  const a = s.age, m = s.sex === "m", nm = s.nm;
  if (nm && nm._keep) delete nm._keep;
  const hu = h.house && h.house.uji;
  if (nm && hu && nm.uji !== undefined && ["kugyo", "kizoku", "kanjin"].includes(s.st) && !nm.custom) nm.uji = hu;
  if ((isNoble(s) || s.st === "kanjin") && a > 12) {
    s.flags.genpuku = 1;
    if (m) s.rank = g && g.st === s.st && g.flags.genpuku ? g.rank : (s.st === "kugyo" ? 9 : s.st === "kizoku" ? 3 : 0);
    if (m && !nm.custom && !nm.given && !nm.adult) { if (s.st === "kouzoku") { nm.given = pick(NM.shinno); nm.adult = nm.given + "親王"; } else nm.given = twoChars(NM.kuge, nm.tsuji); }
  }
  if (isBukeSt(s.st) && m && a > 13 && s.st !== "bushi") {
    s.flags.genpuku = 1; s.flags.coming = 1;
    if (!nm.custom && !nm.given) { nm.kana = nm.kana || kanaFor(nm.order); nm.given = (nm.tsuji || pick(NM.buke)) + pick(NM.buke.filter(x => x !== nm.tsuji)); }
  }
  if ((s.st === "gokenin" || s.st === "gozoku") && !m && a > 14) s.flags.coming = 1;
  if (["nomin", "gyomin", "bushi", "furo"].includes(s.st) && a > 15) s.flags.coming = 1;
  // 父が亡くなった年、御家人の嫡子は譲り状の分け方を決める（惣領として束ねるか、訴えるか）
  const P = h.parent || {};
  if (s.st === "gokenin" && m && a >= 15 && hr.designated && (h.kin || []).some(k => /兄|姉|弟|妹/.test(k.rel)) && P.sex !== "f") s.flags.sozokuAsk = 1;
}
function ieRite(s, P, rel) {
  const who = (rel || (P.sex === "f" ? "母" : "父")) + "「" + (P.name || "") + "」";
  if (s.st === "genin") return who + "は、主人の言いつけで村の外れに葬られました。弔いの翌日も、仕事は休めませんでした。";
  if (s.st === "hinin") return who + "を、宿の仲間たちと葬りました。葬送は、もともと宿の者の仕事のひとつです。";
  if (isNoble(s) || s.st === "kanjin") return who + "を荼毘に付し、四十九日の法要を終えて、家の主が替わりました。";
  if (s.st === "gokenin" || s.st === "gozoku") return who + "を葬り、四十九日が明けると、一族の者たちが館に集まって、譲り状を開きました。";
  if (s.st === "kugutsu") return who + "を宿の外れに葬り、一座は次の宿へ向かいました。";
  if (isCity(s)) return who + "を野辺に送り、家に戻ると、もう竈の火を守るのはあなたでした。";
  return who + "を村はずれに葬り、野辺の送りを済ませました。";
}
function ieJoke(s, h, hr) {
  if (s.st === "gokenin" && s.sex === "m" && !hr.designated && hr.nShare > 1) return "惣領は兄弟の別の者です。番役の費えだけは、きちんと分けてもらえるはずです。";
  return ieJokeBase(s, h, hr) || pick(["家を継ぐとは、田と譲り状と、親戚づきあいを継ぐことでした。", "先代の口癖も、一緒に受け継いだようです。", "家の者は、新しい主の顔を、まだ少し値踏みしています。"]);
}
// 孫が継ぐ：惣領制の家でも、子が先に亡くなれば嫡孫が祖父の跡を継いだ（北条泰時→孫の経時）。譲状は子孫に宛てて書け、新しいものが有効
const MAGO_SRC = "Wikipedia「北条経時」（泰時の嫡男・時氏が寛喜2年＝1230年に早世し、嫡孫の経時が祖父泰時の後継者と目された）／「譲状」（武家法では、妻妾や子孫に宛てた譲与は、新しく書いた譲状で改められた）";
function magoRuleText(s, c0, des) {
  const pr = c0.sex === "m" ? "父" : "母";
  return (c0.alive ? pr + "が存命のうちに、" : pr + "が先に亡くなっていたので、") + (s.sex === "f" ? "祖母" : "祖父") + "の譲り状は、孫のあなたに直に宛てて書かれていました。" + (des ? "嫡孫として、家の主な筋を継ぎます。" : "");
}
// ― 平安の世から受け取る跡取り：身分の対応表 ―
const INHERIT_FROM = {
  from: "heian",
  rules: [
    { a: "武士（源平の戦で源氏方につき、地頭に任じられた家）", b: "御家人", src: "Wikipedia「御家人」（治承4年の挙兵以後、令旨に従って頼朝の支配に入った武士は一律に御家人として組織された）" },
    { a: "そのほかの武士・地方豪族", b: "荘官・非御家人（荘官の職を持つ家は荘官、ほかは非御家人の武士）", src: "Wikipedia「非御家人」（公家領や寺社領に荘官として仕えた者などを含む）" },
    { a: "郎党", b: "武士の郎従", src: "Wikipedia「郎党」" },
    { a: "農民（富豪の輩の家は名主）・漁民・下人", b: "百姓（名主）・漁民・下人" },
    { a: "公卿・中級貴族・下級官人・皇族", b: "公卿の家・諸大夫の家・地下の官人・皇族（受領の家は院の近臣の家に）", src: "Wikipedia「公家」（鎌倉時代前期までに家格が固定化した）" },
    { a: "京の庶民", b: "町の民" },
    { a: "傀儡子・遊女", b: "遊女・傀儡", src: "Wikipedia「傀儡子」" },
    { a: "俘囚", b: "奥州の百姓", src: "Wikipedia「俘囚」（奥州藤原氏の時代には文化的に他の日本人と大差なくなり、滅亡後は俘囚の地位を特別視することはなくなった）" },
    { a: "浮浪人・衛士", b: "流れ者・百姓" }
  ]
};
function mapFrom(h, hr) {
  const f = hr.flags || {}, t = hr.tier, m = hr.sex !== "f", des = !!hr.designated, reg = REGION[hr.region] ? hr.region : "kinai";
  const pickF = (ks) => { const o = {}; ks.forEach(k => { if (f[k]) o[k] = f[k]; }); return o; };
  const gokenin = () => {
    const tier = (reg === "togoku" || reg === "michinoku") ? (des ? "soryo" : "shoshi") : reg === "kyushu" ? "chinzei" : "saigoku";
    return { st: "gokenin", birth: "gokenin", tier, region: reg === "michinoku" ? "michinoku" : undefined, flags: { shoryo: des ? Math.max(1, f.shoryo || 1) : 1 }, note: "源平の戦で源氏方につき、地頭に任じられた家です。この代は、鎌倉殿の御家人に連なります。", src: INHERIT_FROM.rules[0].src };
  };
  switch (hr.status) {
    case "nomin": {
      const rich = f.risen || t === "fugo";
      return { st: "nomin", birth: "nomin", tier: rich && des ? "myoshu" : (["poor", "sakunin"].includes(t) ? t : "mid"), flags: Object.assign(pickF(["ox", "tools", "land"]), rich && des ? { myoshu: 1 } : {}), note: rich && des ? "富豪の家は、名田の年貢と公事を請け負う名主の家になっていました。" : "", src: rich && des ? "Wikipedia「名主」" : undefined };
    }
    case "gyomin": return { st: "gyomin", birth: "gyomin", tier: ["fune", "mid", "poor"].includes(t) ? t : "mid" };
    case "kyomin": return { st: "kyomin", birth: "kyomin", region: "kyo", tier: f.kShoku ? "shoku" : (f.shop || t === "ichi") ? "ichi" : t === "poor" ? "poor" : "mid", note: "京の庶民の家は、この世では「町の民」と呼ばれます。" };
    case "genin": return { st: "genin", birth: "genin", tier: t === "kizoku" ? "kuge" : t === "tera" ? "tera" : t === "gozoku" && reg === "togoku" ? "gokenin" : "myoshu" };
    case "gozoku":
      if (f.jito) return gokenin();
      return (f.shokan || t === "gunji") ? { st: "gozoku", birth: "gozoku", tier: "gesu", flags: pickF(["land", "konden"]), note: "荘官の職を継ぐ家として、非御家人の侍に数えられます。", src: INHERIT_FROM.rules[1].src }
        : { st: "gozoku", birth: "gozoku", tier: "hikenin", flags: pickF(["land", "konden"]), note: "御家人の列には加わっていない、非御家人の武士の家です。", src: INHERIT_FROM.rules[1].src };
    case "bushi":
      if (f.jito) return gokenin();
      if (f.rodo) return m ? { st: "bushi", birth: "nomin", flags: { rodo: 1, rodoEver: 1 }, note: "父と同じく、武士の郎従として仕えます。", src: INHERIT_FROM.rules[2].src } : { st: "nomin", birth: "nomin" };
      return { st: "gozoku", birth: "gozoku", tier: "hikenin", flags: pickF(["land", "konden"]), note: "御家人の列には加わっていない、非御家人の武士の家です。", src: INHERIT_FROM.rules[1].src };
    case "kugyo": return { st: "kugyo", birth: "kugyo", tier: "mid", region: "kyo" };
    case "kizoku": return { st: "kizoku", birth: "kizoku", tier: t === "juryo" ? "inshin" : t === "raku" ? "raku" : "keishi", region: "kyo", note: t === "juryo" ? "受領を務めてきた家は、院の近臣の家として仕えます。" : "", src: INHERIT_FROM.rules[4].src };
    case "kanjin": return { st: "kanjin", birth: "kanjin", tier: ["good", "mid", "poor"].includes(t) ? t : "mid", region: "kyo" };
    case "kouzoku": return { st: "kouzoku", birth: "kouzoku", region: "kyo", newName: true };
    case "kugutsu": return { st: "kugutsu", birth: "kugutsu", tier: t === "mino" ? "shuku" : t === "eguchi" ? "eguchi" : "ichiza" };
    case "fushu": return { st: "nomin", birth: "nomin", tier: "mid", region: "michinoku", note: "奥州藤原氏が滅びたのち、俘囚の家を特別に扱うことはなくなっていきました。家は、奥州の百姓として暮らします。", src: INHERIT_FROM.rules[7].src };
    case "furo": return { st: "furo", birth: "nomin" };
    default: return { st: "nomin", birth: "nomin" };
  }
}

/* ---------------- シミュレーション（統計比較用） ---------------- */
function autoLife(opt) {
  const s = newLife(opt);
  if (!(opt && opt.album)) s.noAlbum = true;
  let guard = 0;
  while (s.alive && guard++ < 2000) {
    if (isMilestone(s.age) && s.flags._autoPlan !== s.age) {
      s.flags._autoPlan = s.age; const o = planOptions(s); if (o.length) setPlan(s, pick(o).id);
      if (R() < 0.7) { const so = spendOptions(s).filter(x => !x.disabled); if (so.length) spend(s, pick(so).label); }
    }
    const r = advance(s);
    if (r.choice) {
      const ok = r.choice.options.map((o, i) => o.disabled ? -1 : i).filter(i => i >= 0);
      choose(s, pick(ok));
    }
  }
  return s;
}
function simulate(n, opt) {
  const ages = [], causes = {};
  for (let i = 0; i < n; i++) {
    const s = autoLife(opt);
    ages.push(s.age);
    causes[s.cause] = (causes[s.cause] || 0) + 1;
  }
  ages.sort((a, b) => a - b);
  const mean = ages.reduce((a, b) => a + b, 0) / n;
  return { n, ages, causes, mean, under5: ages.filter(a => a < 5).length / n };
}

// node 側で wpick の regions 用に k を返せるよう調整
const api = {
  // 釣り合いの仕組み（tests/check.js から確かめる）
  _bal: { richT, richOver, richUpkeep, richLoss, RICH_LOSS, fallYear, careerRisk, careerPay, careerTrial, CAREER_RISK, careerPaths, kanFee, kanTick, chOryo, chRisshin, shoenCutMul, EVENTS, bukeBorrow },
  heirCandidates, makeHandoff, INHERIT_FROM, ERA_ID, houseNameOf, lineageKids,
  tierById, BIRTH_KEYS, spendOptions, spend, setKanjin, nextKarma, REBIRTH_COST, newLife, advance, choose, summary, simulate, autoLife, wareki, REGION, STATUS, RANKS,
  riseInfo, curLabel, fmtW, kanjiNum, isMilestone, planOptions, setPlan, myName, renameSelf, kinAtHome, kinName,
  PATHS: PATHS.map(p => ({ id: p.id, label: p.label })),
  histMeta: (i) => { const h = HIST[i]; if (!h || !h.t || h.k !== "hist") return null; return { y: Array.isArray(h.y) ? h.y[0] : h.y }; },
  HIST_IDS: HIST.map((h, i) => h.t && h.k === "hist" ? i : -1).filter(i => i >= 0),
  riskOf, yojoInfo, yojo, planHint, TIERS, riseShort,
  // 手触り：節目の賭け・くぐり抜けたもの・小さな喜び・時代のめあて・初回の守り（tests/check.js から確かめる）
  ERA_GOALS: ERA_GOALS.map(g => ({ id: g.id, label: g.label })), eraGoals, KAKE_IDS: KAKE.map(k => k.id), JOY_IDS: JOYS.map(j => j.id),
  _feel: { KAKE, kakeEligible, chKake, kakeLater, JOYS, joyYear, kgLabel, KG_NAME, RYOTO_SWAP, atTop, guardLine, SMALL }, HIST_COUNT: HIST.filter(h => h.t && h.k === "hist").length, histTitle: (i) => { const h = HIST[i]; if (!h) return ""; const m = (h.t.match(/（([^）]*)）/g) || []).pop(); return (Array.isArray(h.y) ? h.y[0] : h.y) + "年 " + (m ? m.slice(1, -1) : h.t.slice(0, 14) + "…"); }, spouseName, childName, makeName, nameOf
};
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.Kamakura = api;

})(typeof window !== "undefined" ? window : globalThis);
