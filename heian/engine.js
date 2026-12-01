/* =========================================================
   550万分の1 ― 平安時代に生まれたら
   人生エンジン（DOM非依存。ブラウザでも node でも動く）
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
const ERAS = [
  [782,"延暦"],[806,"大同"],[810,"弘仁"],[824,"天長"],[834,"承和"],[848,"嘉祥"],[851,"仁寿"],
  [854,"斉衡"],[857,"天安"],[859,"貞観"],[877,"元慶"],[885,"仁和"],[889,"寛平"],[898,"昌泰"],
  [901,"延喜"],[923,"延長"],[931,"承平"],[938,"天慶"],[947,"天暦"],[957,"天徳"],[961,"応和"],
  [964,"康保"],[968,"安和"],[970,"天禄"],[973,"天延"],[976,"貞元"],[978,"天元"],[983,"永観"],
  [985,"寛和"],[987,"永延"],[989,"永祚"],[990,"正暦"],[995,"長徳"],[999,"長保"],[1004,"寛弘"],
  [1012,"長和"],[1017,"寛仁"],[1021,"治安"],[1024,"万寿"],[1028,"長元"],[1037,"長暦"],[1040,"長久"],
  [1044,"寛徳"],[1046,"永承"],[1053,"天喜"],[1058,"康平"],[1065,"治暦"],[1069,"延久"],[1074,"承保"],
  [1077,"承暦"],[1081,"永保"],[1084,"応徳"],[1087,"寛治"],[1094,"嘉保"],[1096,"永長"],[1097,"承徳"],
  [1099,"康和"],[1104,"長治"],[1106,"嘉承"],[1108,"天仁"],[1110,"天永"],[1113,"永久"],[1118,"元永"],
  [1120,"保安"],[1124,"天治"],[1126,"大治"],[1131,"天承"],[1132,"長承"],[1135,"保延"],[1141,"永治"],
  [1142,"康治"],[1144,"天養"],[1145,"久安"],[1151,"仁平"],[1154,"久寿"],[1156,"保元"],[1159,"平治"],
  [1160,"永暦"],[1161,"応保"],[1163,"長寛"],[1165,"永万"],[1166,"仁安"],[1169,"嘉応"],[1171,"承安"],
  [1175,"安元"],[1177,"治承"],[1181,"養和"],[1182,"寿永"],[1184,"元暦"],[1185,"文治"],[1190,"建久"],
  [1199,"正治"],[1201,"建仁"],[1204,"元久"],[1206,"建永"],[1207,"承元"],[1211,"建暦"],[1213,"建保"],
  [1219,"承久"],[1222,"貞応"],[1224,"元仁"],[1225,"嘉禄"],[1227,"安貞"],[1229,"寛喜"],[1232,"貞永"],
  [1233,"天福"],[1234,"文暦"],[1235,"嘉禎"],[1238,"暦仁"],[1239,"延応"],[1240,"仁治"],[1243,"寛元"],
  [1247,"宝治"],[1249,"建長"],[1256,"康元"],[1257,"正嘉"],[1259,"正元"],[1260,"文応"],[1261,"弘長"],
  [1264,"文永"]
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
const REGION = {
  kyo: "平安京", kinai: "畿内", togoku: "東国", saigoku: "西国", kyushu: "九州", michinoku: "陸奥・出羽"
};
const RURAL_REGIONS = [
  { k: "kinai", w: 20 }, { k: "togoku", w: 28 }, { k: "saigoku", w: 26 }, { k: "kyushu", w: 13 }, { k: "michinoku", w: 13 }
];

// 生まれた国と、都までの行程（『延喜式』巻24 主計上。上は調庸を運ぶ上京、下は帰郷の日数）
// ゲームでは、行程を確かめられた国だけを使う。西海道の国々は大宰府までを数える
const KUNI = {
  togoku: [{ n: "武蔵", up: 29, dn: 15 }, { n: "上総", up: 30, dn: 15 }, { n: "下総", up: 30, dn: 15 }, { n: "常陸", up: 30, dn: 15 }],
  michinoku: [{ n: "陸奥", up: 50, dn: 25 }],
  saigoku: [{ n: "備中", up: 9, dn: 5, sea: 12 }, { n: "備後", up: 11, dn: 6, sea: 15 }, { n: "阿波", up: 9, dn: 5, sea: 11 }, { n: "石見", up: 29, dn: 15 }, { n: "土佐", up: 35, dn: 18, sea: 25 }],
  kyushu: [{ n: "筑前", up: 27, dn: 14, sea: 30, dazai: true }],
  kinai: [{ n: "畿内", up: 0, dn: 0, near: true }]
};
const KUNI_SRC = "『延喜式』巻24 主計上（諸国の行程。武蔵 上29日・下15日、上総・下総・常陸 上30日・下15日、陸奥 上50日・下25日、備中 上9日・下5日・海路12日、備後 上11日・下6日・海路15日、阿波 上9日・下5日・海路11日、石見 上29日・下15日、土佐 上35日・下18日・海路25日、大宰府 上27日・下14日・海路30日）";
function kuniOf(s) { return s.birthKuni || null; }
// 都までの道のりの一文
function michiText(k) {
  if (!k) return "";
  if (k.near) return "畿内の村なので、都はすぐそこです。";
  if (k.dazai) return "大宰府から都までは、上り" + kanjiNum(k.up) + "日、下り" + kanjiNum(k.dn) + "日。海路なら" + kanjiNum(k.sea) + "日です。";
  return k.n + "から都までは、上り" + kanjiNum(k.up) + "日、下り" + kanjiNum(k.dn) + "日の道のりです。";
}

// 国ごとの調・庸の品（『延喜式』ほか。確かめられた範囲で書く）
function choText(k) {
  if (!k) return "";
  if (k.near) return "今年も調を納めました。畿内は都に近いので、調は他国の半分で、庸は免除されています。そのかわり、都の用事には何かと駆り出されます。";
  if (k.n === "上総") return "今年も調の布を織りました。上総の望陀布は、律令で最高級とされた麻布で、大嘗祭の帳にも使われるそうです。織ったあなたが、それを見ることはありません。";
  if (k.n === "陸奥") return "陸奥から都へ納める品には昆布があり、交易で集めて送る品には、鹿の革や砂金もあります。陸奥の金と馬は、都でも評判です。";
  if (k.dazai) return "今年も調を納めました。筑前の調は、絹や布、鍬や鉄などです。西海道の国々の税は大宰府に納められ、多くは大宰府の費用になります。";
  if (["備中", "備後", "阿波"].includes(k.n)) return "今年も調を納めました。瀬戸内の国々では、塩を納める村もあります。奈良の都に届いた木簡には、備前国児島郡の調の塩が見えます。";
  return "今年も、調や庸として納める麻布を織りました。" + k.n + "から都までは、上り" + kanjiNum(k.up) + "日。運ぶのも、こちらの務めです。";
}
function choSrc(k) {
  if (!k) return undefined;
  if (k.near) return "国税庁 租税史料室の解説（京・畿内の調は半分、庸は免除）";
  if (k.n === "上総") return "Wikipedia「望陀布」（上総国望陀郡の麻布。律令制で最高級品とされ、大嘗祭などに用いられた）";
  if (k.n === "陸奥") return "Wikipedia「陸奥国」（『延喜式』の都への貢進物に昆布など、交易雑物に鹿の革・砂金など）";
  if (k.dazai) return "福岡市博物館（筑前国の主な調物は絹・布・鍬・鉄など。西海道の税は大宰府に納められ、多くは大宰府の財政を支えた）";
  if (["備中", "備後", "阿波"].includes(k.n)) return "Wikipedia「備前国」（平城京出土木簡に備前国児島郡の調塩）";
  return "Wikipedia「租庸調」（庸は布・米・塩などで納めた）／" + KUNI_SRC;
}

/* ---------------- 身分 ---------------- */
// p: 生まれる確率（推定）。income/upkeep: 年あたりの財（石換算・ゲーム単位）
const STATUS = {
  kouzoku: { name: "皇族", p: 0.00002, income: 300, upkeep: 190, haz: 0.75, sc: 60, w0: 1500, noble: true, official: true,
    birth: ["天皇の皇子", "天皇の皇女"] },
  kugyo:   { name: "公卿", p: 0.00004, income: 360, upkeep: 230, haz: 0.75, sc: 60, w0: 2000, noble: true, official: true,
    birth: ["公卿の家の若君", "公卿の家の姫君"] },
  kizoku:  { name: "中級貴族", p: 0.0003, income: 46, upkeep: 32, haz: 0.8, sc: 10, w0: 150, noble: true, official: true,
    birth: ["中級貴族（五位）の家の息子", "中級貴族（五位）の家の姫君"] },
  kanjin:  { name: "下級官人", p: 0.008, income: 6.6, upkeep: 5.2, haz: 0.9, sc: 2, w0: 10, official: true,
    birth: ["下級官人の家の息子", "下級官人の家の娘"] },
  kyomin:  { name: "京の庶民", p: 0.015, wpw: 1.2, income: 2.8, upkeep: 2.4, haz: 1.12, sc: 1, w0: 2,
    birth: ["京の庶民の家の息子", "京の庶民の家の娘"] },
  gozoku:  { name: "地方豪族", p: 0.03, income: 24, upkeep: 17, haz: 0.88, sc: 8, w0: 60,
    birth: ["地方豪族の家の息子", "地方豪族の家の娘"] },
  gyomin:  { name: "漁民", p: 0.04, wpw: 1.08, income: 2.45, upkeep: 2.05, haz: 1.05, sc: 1, w0: 1,
    birth: ["海辺の漁民の家の息子", "海辺の漁民の家の娘"] },
  genin:   { name: "下人", p: 0.05, income: 0, upkeep: 0, haz: 1.22, sc: 0, w0: 0,
    birth: ["下人（奴婢）の息子", "下人（奴婢）の娘"] },
  nomin:   { name: "農民", p: 0, wpw: 1.1, income: 2.5, upkeep: 2.1, haz: 1.0, sc: 1, w0: 1.5,
    birth: ["農民の家の息子", "農民の家の娘"] },
  // 途中でなれる身分
  so:      { name: "僧", income: 1.9, upkeep: 1.5, haz: 0.92, sc: 1, w0: 0 },
  furo:    { name: "浮浪人", wpw: 0.92, income: 1.95, upkeep: 1.7, haz: 1.15, sc: 1, w0: 0 },
  bushi:   { name: "武士", income: 18, upkeep: 12, haz: 1.1, sc: 6, w0: 0 },
  eji:     { name: "衛士", income: 1.7, upkeep: 1.3, haz: 1.25, sc: 1, w0: 0 },
  // 朝廷に服属した蝦夷（俘囚）。生まれは陸奥・出羽、または9世紀に移配された先の国
  fushu:   { name: "俘囚", p: 0.004, wpw: 1.0, income: 2.4, upkeep: 2.0, haz: 1.1, sc: 1, w0: 1,
    birth: ["俘囚の家の息子", "俘囚の家の娘"] },
  // 傀儡子・遊女：戸籍に載らず、宿から宿へ芸をして渡る人々
  kugutsu: { name: "傀儡子・遊女", p: 0.0004, income: 2.6, upkeep: 2.1, haz: 1.12, sc: 1, w0: 1,
    birth: ["傀儡子・遊女の家の息子", "傀儡子・遊女の家の娘"] }
};
(function () {
  let s = 0;
  for (const k in STATUS) if (k !== "nomin" && STATUS[k].p) s += STATUS[k].p;
  STATUS.nomin.p = 1 - s;
})();
const BIRTH_KEYS = ["kouzoku","kugyo","kizoku","kanjin","kyomin","gozoku","gyomin","genin","fushu","kugutsu","nomin"];

/* ---------------- 家の暮らし向き（同じ身分の中での差） ---------------- */
// w: 生まれたときの財の倍率 / inc: 稼ぎの倍率 / en: 縁 / flags: 最初から持っているもの
const TIERS = {
  nomin: [
    { id: "fugo", p: 0.10, short: "富豪", label: "富豪の輩の家", desc: "私営田や稲の貸し付けで蓄えのある、村の有力者の家です。", w: 4, inc: 1.3, en: 8, flags: { ox: 1, tools: 1 }, src: "Wikipedia「富豪層」（史料では「富豪之輩」）" },
    { id: "mid", p: 0.45, label: "人並みの百姓の家", desc: "自分の田を耕して暮らす、ごく普通の家です。", w: 1, inc: 1 },
    { id: "poor", p: 0.30, short: "田の少ない家", label: "田の少ない家", desc: "田が少なく、凶作の年はすぐに食べ物が尽きます。", w: 0.3, inc: 0.93 },
    { id: "sakunin", p: 0.15, short: "作人", label: "人の田を請けて耕す家", desc: (y) => y >= 950 ? "自分の田を持たず、荘園や公田を請け負って耕し、地子（請料）を納めて暮らします（作人）。" : "自分の田がほとんどなく、人の田を手伝って食いつないでいます。", w: 0, inc: 0.88, src: (y) => y >= 950 ? "Wikipedia「作人」（10世紀に地子を払って荘園の田を請作した田堵に始まる）" : undefined }
  ],
  gyomin: [
    { id: "fune", p: 0.25, short: "舟持ち", label: "舟を持つ家", desc: "自分の舟を持ち、人を乗せて漁に出る家です。", w: 2, inc: 1.2 },
    { id: "mid", p: 0.50, label: "人並みの漁民の家", desc: "小さな舟で、家族と漁をして暮らしています。", w: 1, inc: 1 },
    { id: "poor", p: 0.25, short: "雇われ", label: "人の舟に乗る家", desc: "舟を持たず、人の舟に乗って分け前をもらいます。", w: 0.3, inc: 0.9 }
  ],
  kyomin: [
    { id: "ichi", p: 0.20, short: "商い", label: "市で商いをする家", desc: "東西の市に店を出して暮らす家です。", w: 3, inc: 1.25 },
    { id: "mid", p: 0.50, label: "雑役で暮らす家", desc: "貴族の屋敷や役所の雑役で暮らしを立てています。", w: 1, inc: 1 },
    { id: "poor", p: 0.30, short: "その日暮らし", label: "その日暮らしの家", desc: "決まった仕事がなく、その日の食べ物を探して暮らしています。", w: 0.2, inc: 0.88 }
  ],
  // 下人は主人の種類で暮らしが変わる（平安中期以降、貴族・寺社・大名田堵らの家内で使役された。Wikipedia「下人」）
  genin: [
    { id: "kizoku", p: 0.25, short: "貴族の屋敷", label: "京の貴族の屋敷の下人", desc: "京の貴族の屋敷で、牛の世話や掃除、使い走りをする家です。", w: 1, inc: 1, region: "kyo", src: "Wikipedia「下人」（貴族・寺社・大名田堵らの家内で使役された）" },
    { id: "tera", p: 0.20, short: "寺の下人", label: "寺の下人", desc: "大寺に仕え、法会の支度や寺の田の仕事をする家です。", w: 1, inc: 1, region: "kinai", src: "Wikipedia「下人」「奴婢」（寺院に属する奴婢・下人）" },
    { id: "gozoku", p: 0.35, short: "豪族の家", label: "地方豪族の家の下人", desc: "地方豪族の館で、田の仕事と馬の世話をする家です。主人が戦に出れば、ついていきます。", w: 1, inc: 1, src: "Wikipedia「下人」（耕作・雑務・馬引きのほか、合戦にも駆り出された）" },
    { id: "tato", p: 0.20, short: "田堵の家", label: "富豪の百姓（田堵）の家の下人", desc: "田を広く請け負う富豪の百姓の家で、朝から晩まで田を耕す家です。", w: 1, inc: 1, src: "Wikipedia「下人」（大名田堵の家内でも使役された）" }
  ],
  gozoku: [
    { id: "gunji", p: 0.30, short: "郡司の家", label: "郡司を出す家", desc: "代々、郡の役人（郡司）を務めてきた、土地の名家です。", w: 1.5, inc: 1.2, en: 6, src: "Wikipedia「郡司」（在地首長としての権威を持つ）" },
    { id: "tato", p: 0.70, label: "富豪の輩（田堵）の家", desc: "田を請け負い、人を使って耕す、新しく力をつけた家です。", w: 1, inc: 1, src: "Wikipedia「富豪層」" }
  ],
  kanjin: [
    { id: "good", p: 0.20, short: "家産あり", label: "家産のある官人の家", desc: "役所勤めの給料のほかに、いくらかの田や蓄えがある家です。", w: 2, inc: 1.3 },
    { id: "mid", p: 0.55, label: "並の官人の家", desc: "役所勤めで、どうにか暮らしを立てている家です。", w: 1, inc: 1 },
    { id: "poor", p: 0.25, short: "つましい家", label: "つましい官人の家", desc: "位は低く、暮らしは庶民と大して変わりません。", w: 0.4, inc: 0.8 }
  ],
  kizoku: [
    { id: "juryo", p: 0.30, short: "受領の家", label: "受領を務める家", desc: "父は地方の国司（受領）を務め、任国で蓄えた富があります。", w: 3, inc: 1.6, flags: { juryoHouse: 1 }, src: "Wikipedia「受領」（受領は莫大な蓄財が可能だった）" },
    { id: "keishi", p: 0.45, short: "諸大夫", label: "摂関家に家司として仕える家", desc: "摂関家に仕えて引き立てを受ける、諸大夫の家です。", w: 1, inc: 1, en: 6, src: "Wikipedia「諸大夫」（家司として摂家に奉仕する家格）" },
    { id: "raku", p: 0.25, short: "零落", label: "零落した家", desc: "位だけはありますが、暮らしは苦しい家です。『今昔物語集』の、芋粥を夢見る五位のように。", w: 0.3, inc: 0.6, en: -4, src: "『今昔物語集』巻26第17話" }
  ],
  fushu: [
    { id: "osa", p: 0.15, short: "夷俘長", label: "夷俘長を出す家", desc: (y) => y >= 812 ? "仲間を束ね、争いを裁く夷俘長の家です。812年から、夷俘長には仲間を罰する権限が与えられています。" : "仲間を束ねる、族長の家です。", w: 2, inc: 1.15, en: 6, src: "Wikipedia「俘囚」（812年、夷俘長に刑罰権）" },
    { id: "mid", p: 0.55, label: "国の稲を受けて暮らす家", desc: "国から食料（俘囚料）を受け、狩りをして暮らす家です。庸と調はかかりません。", w: 1, inc: 1, src: "Wikipedia「俘囚」（俘囚料、庸・調の免除、狩猟と武芸の訓練が認められた）" },
    { id: "poor", p: 0.30, short: "なじめない家", label: "土地になじめない家", desc: "周りの公民にもなじめず、狩り場も少ない、暮らしの苦しい家です。", w: 0.5, inc: 0.85 }
  ],
  kugutsu: [
    { id: "mino", p: 0.35, short: "美濃・参河・遠江の党", label: "美濃・参河・遠江の一座", desc: "東海道や東山道の宿を渡り歩く一座です。大江匡房は『傀儡子記』で、この党の傀儡女がいちばん美しいと書きました。", w: 1.5, inc: 1.15, en: 3, region: "togoku", src: "Wikipedia「傀儡子」（大江匡房『傀儡子記』）" },
    { id: "harima", p: 0.25, short: "播磨・但馬の党", label: "播磨・但馬の一座", desc: "山陽道・山陰道を渡り歩く一座です。『傀儡子記』では、美濃の党に次ぐとされます。", w: 1, inc: 1, region: "saigoku", src: "Wikipedia「傀儡子」（大江匡房『傀儡子記』）" },
    { id: "eguchi", p: 0.25, short: "江口・神崎", label: "江口・神崎の遊女の家", desc: "淀川の河口の港町で、行き交う舟の旅人を迎える遊女の家です。", w: 1.3, inc: 1.1, en: 2, region: "kinai", src: "Wikipedia「遊女」（江口・神崎の遊女。大江匡房『遊女記』）" },
    { id: "saikai", p: 0.15, short: "西海の党", label: "西海の一座", desc: "九州を渡り歩く一座です。『傀儡子記』は、この党をいちばん下に置きました。", w: 0.6, inc: 0.85, region: "kyushu", src: "Wikipedia「傀儡子」（大江匡房『傀儡子記』）" }
  ],
  kugyo: [
    { id: "kindachi", p: 0.35, short: "君達", label: "君達（きんだち）の家", desc: "摂関家につらなり、子は将来の公卿と見なされる家です。", w: 1.8, inc: 1.5, en: 10, src: "Wikipedia「諸大夫」（藤原忠平の子孫などは「君達」と位置づけられた）" },
    { id: "mid", p: 0.65, label: "並の公卿の家", desc: "公卿の家ですが、摂関家の一門ではありません。", w: 1, inc: 1 }
  ]
};
// 宿世（前世の行い）による生まれの傾き。k>0 で恵まれた生まれ、k<0 で苦しい生まれに傾く
const BIRTH_GOOD = { genin: -1, fushu: -0.5, kugutsu: -0.3, nomin: -0.3, gyomin: -0.3, kyomin: 0, gozoku: 0.4, kanjin: 0.5, kizoku: 0.8, kugyo: 1, kouzoku: 1 };
const TIER_RICH = ["fugo", "fune", "ichi", "gunji", "good", "juryo", "kindachi", "osa", "mino", "eguchi"], TIER_POOR = ["poor", "sakunin", "raku", "saikai"];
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
  const a = s.age, rich = s.noble || s.st === "kugyo";
  if (a < 5) return wpick([
    { w: 34, c: "痢病（下痢）", d: "この時代、子どもの命を最も多く奪ったのは、ありふれたお腹の病でした。" },
    { w: 24, c: "しはぶき病み（咳の病）", d: "ただの咳の病でした。ただの咳の病で、十分でした。" },
    { w: 26, c: "物の怪", d: "加持祈祷が行われましたが、物の怪のほうが強かったようです。" },
    { w: rich ? 2 : 16, c: "飢え", d: "家族の分の粥も、あなたに回されていました。" }
  ]);
  if (a < 15) return wpick([
    { w: 30, c: "痢病（下痢）", d: "井戸の水が悪かったのかもしれません。誰にも分かりませんでした。" },
    { w: 22, c: "瘧病", d: "熱と震えを繰り返す病でした。マラリアの類だったと考えられています。光源氏もかかりました。" },
    { w: s.st === "gyomin" ? 30 : 12, c: "溺死", d: "川（あるいは海）は、いつも通りそこにありました。" },
    { w: 18, c: "物の怪", d: "陰陽師は「方角が悪かった」と言いました。" }
  ]);
  if (a < 50) return wpick([
    { w: 26, c: "痢病（下痢）", d: "大人でも、普通に死ぬ病でした。" },
    { w: 18, c: "瘧病", d: "熱が引いたと思った三日後に、また熱が出ました。それを繰り返しました。" },
    { w: 16, c: "咳病（流行り風邪）", d: "都でも鄙でも、毎年のように流行していました。" },
    { w: rich ? 26 : 12, c: "物の怪", d: "枕元で僧が三人がかりで読経しました。三人とも途中で居眠りしました。" },
    { w: 10, c: "傷が膿んで", d: "小さな傷でした。薬は、ありませんでした。" },
    { w: rich ? 2 : 8, c: "盗賊に襲われて", d: "犯人は捕まりませんでした。探されもしませんでした。" }
  ]);
  return wpick([
    { w: a >= 62 ? 40 : 8, c: "老衰", d: "この時代としては、かなりの大往生です。" },
    { w: 20, c: "中風（卒中）", d: "朝、起きてきませんでした。" },
    { w: rich ? 22 : 3, c: "喉の渇く病（糖尿病か）", d: "やたらと喉が渇き、水ばかり飲む病でした。藤原道長も長和5年ごろから、やたらと湯を飲むようになったと『小右記』は記します。誇っていいのかは分かりません。" },
    { w: 16, c: "胸の病", d: "長く咳が続いていました。" },
    { w: rich ? 14 : 8, c: "物の怪", d: "最期まで「あの者の霊が来る」とうなされていました。心当たりはあったようです。" },
    { w: 12, c: "痢病（下痢）", d: "年を取ると、お腹の病はなおさら命取りでした。" }
  ]);
}

/* ---------------- 名前（名付けの慣習は史料・研究の実例にならう） ---------------- */
const NM = {
  // 古代型（〜950年ごろ）：戸籍の実名（大嶋郷戸籍・筑前国川辺里戸籍・平城京木簡など）
  mOld: ["黒人", "刀良", "比都自", "佐留", "宇多麻呂", "宮麻呂", "牧夫", "牛養", "馬甘", "犬万呂", "猪手", "龍麻呂", "鯛麻呂", "得麻呂", "黒麻呂", "宮人"],
  // 女性名（戸籍・出雲国大税賑給歴名帳）
  fOld: ["阿古売", "佐久良売", "奈為売", "由良売", "姉売", "荒売", "呰売", "伊布賀志売", "子日女", "田特女", "麻蘇売"],
  // 平安中期以降の百姓：氏＋二字の実名（秦成重、名田名の恒貞・国弘・弘重、『新猿楽記』の豊益）の字を組み合わせる
  newChars: ["成", "重", "恒", "貞", "国", "弘", "豊", "益"],
  // 童名（坂本信道「古代童名一覧稿」、牛飼童の例）
  boyMaru: ["乙若丸", "金剛丸", "千寿丸", "苔雄丸", "光仙丸", "春童丸", "犬男丸"],
  boyKimi: ["田鶴君", "くま君", "苔君", "小千代君", "小若君"],
  // 奴婢（戸籍などに氏なしで記される）
  genin: ["太者", "粳売", "身売", "狛売", "垂水麻呂", "広山女", "小楓女"],
  // 氏（地域ごとの戸籍の例）
  uji: {
    togoku: ["孔王部", "刑部", "私部", "長谷部", "大伴部", "土師部"],
    michinoku: ["大伴部", "孔王部", "長谷部"],
    kinai: ["秦", "秦人部", "県主族", "物部"],
    saigoku: ["出雲臣", "物部", "秦", "日下部"],
    kyushu: ["卜部", "葛野部", "物部"],
    kyo: ["秦", "物部", "日下部"]
  },
  ujiNew: ["秦", "物部", "田中", "日下部"],
  // 下級官人の氏（官司請負制のもとで家業ごとに固定した氏）
  kanjinUji: ["菅原", "大江", "中原", "清原", "坂上", "小槻", "和気", "丹波", "賀茂", "安倍", "大中臣"],
  // 摂関家の通字の例（忠平・師輔・道長・頼通・師実・師通）
  sekkan: ["忠", "師", "道", "頼", "実", "通", "平", "輔", "長"],
  // 賜姓源氏の一字名（嵯峨源氏・仁明源氏）
  genji: ["信", "弘", "常", "定", "明", "融", "多", "冷", "光", "覚"],
  // 親王の名（実例）
  shinno: ["道康", "宗康", "時康", "人康", "本康", "国康", "常康", "成康", "恒貞", "為平", "敦康", "敦成", "敦良", "敦明"],
  // 女房名（父や夫の官職から）
  nyoboOffice: ["式部", "少納言", "中納言", "衛門", "侍従", "宰相", "大輔"],
  // 家の中での呼び名（出生順）
  kimi: ["大君", "中君", "三君"],
  kimiOrd: ["大君", "中君", "三君", "四君", "五君", "六君", "七君", "八君", "九君", "十君"],
  // 俘囚の氏（『類聚国史』俘囚の項に多く見える吉弥侯部・吉弥侯。Wikipedia「吉弥侯部」）
  fushuUji: ["吉弥侯部", "吉弥侯部", "吉弥侯", "大伴部"],
  // 僧の名の字（良源・源信・明尊・仁海・覚運）
  monk: ["良", "源", "信", "明", "尊", "仁", "海", "覚", "運"]
};
function oldEra(y) { return y < 950; }
let AVOID = [];
function pickN(pool) { const free = pool.filter(x => !AVOID.includes(x)); return pick(free.length ? free : pool); }
function adultNm(st, sex, year, region, opt) {
  const nm = makeName(st, sex, year, region, opt);
  if (sex === "m" && !nm.given && !nm.adult) nm.adult = twoChars(st === "kanjin" ? NM.newChars : NM.sekkan, nm.tsuji);
  if (st === "kouzoku" && sex === "m") { nm.uji = "源"; nm.adult = pick(NM.genji); nm.given = ""; }
  return nm;
}
function spouseName(s) { return s.spouse ? nameOf(s.spouse.nm, 30, s.sex === "m" ? "f" : "m") : ""; }
function pickUji(region, y) {
  if (!oldEra(y)) return pick(NM.ujiNew);
  return pick(NM.uji[region] || NM.uji.kinai);
}
function twoChars(pool, first) {
  const a = first || pick(pool);
  let b = pick(pool); let g = 0;
  while (b === a && g++ < 10) b = pick(pool);
  return a + b;
}
// 人の名前を作る。kind: self / spouse / child
function makeName(st, sex, year, region, opt) {
  opt = opt || {};
  AVOID = opt.avoid || [];
  const nm = { uji: "", given: "", child: "", call: "" };
  if (st === "genin") { nm.given = sex === "m" ? pickN(NM.genin.filter(n => !/売|女$/.test(n))) : pickN(NM.genin.filter(n => /売|女$/.test(n))); return nm; }
  if (st === "kouzoku") { if (sex === "m") nm.given = pickN(NM.shinno); else nm.call = pick(NM.kimi); nm.child = sex === "m" ? pickN(NM.boyKimi) : ""; return nm; }
  if (st === "kugyo" || st === "kizoku") {
    nm.uji = st === "kugyo" && opt.tier === "kindachi" ? "藤原" : (R() < 0.75 ? "藤原" : "源");
    if (sex === "m") { nm.child = pickN(R() < 0.5 ? NM.boyKimi : NM.boyMaru); nm.tsuji = opt.tsuji || pick(NM.sekkan); }
    else nm.call = opt.call || pick(NM.kimi);
    return nm;
  }
  if (st === "kanjin") {
    nm.uji = pick(NM.kanjinUji);
    if (sex === "m") { nm.child = pickN(NM.boyMaru); nm.tsuji = opt.tsuji || pick(NM.newChars); }
    else nm.call = opt.call || pick(NM.kimi);
    return nm;
  }
  // 傀儡子・遊女：戸籍に載らないので氏はない
  if (st === "kugutsu") {
    if (sex === "m") { if (oldEra(year)) nm.given = pickN(NM.mOld); else { nm.child = pickN(NM.boyMaru); nm.given = twoChars(NM.newChars); } }
    else nm.given = pickN(NM.fOld);
    return nm;
  }
  if (st === "fushu") {
    nm.uji = opt.uji || pick(NM.fushuUji);
    if (oldEra(year)) nm.given = sex === "m" ? pickN(NM.mOld) : pickN(NM.fOld);
    else if (sex === "m") { nm.child = pickN(NM.boyMaru); nm.given = twoChars(NM.newChars, opt.tsuji); }
    else nm.given = pickN(NM.fOld);
    return nm;
  }
  // 庶民・豪族
  nm.uji = opt.uji || (st === "gozoku" && region === "kyushu" && oldEra(year) ? "肥君" : pickUji(region, year));
  if (oldEra(year)) { nm.given = sex === "m" ? pickN(NM.mOld) : pickN(NM.fOld); }
  else if (sex === "m") { nm.child = pickN(NM.boyMaru); nm.given = twoChars(NM.newChars, opt.tsuji); }
  else { nm.given = pickN(NM.fOld); nm.ujime = nm.uji + "氏女"; }
  return nm;
}
// 表示名。age は数えではなく満
function nameOf(nm, age, sex, st) {
  if (!nm) return "";
  if (nm.dharma) return nm.dharma;
  if (nm.nyobo) return nm.nyobo;
  if (nm.imina && sex === "f") return nm.imina;
  if (age < 13 && nm.child) return nm.child;
  if (nm.call && !nm.given) return (nm.uji ? nm.uji + "氏の" : "") + nm.call;
  if (nm.adult) return (nm.uji ? nm.uji + " " : "") + nm.adult;
  if (nm.given) return (nm.uji ? nm.uji + " " : "") + nm.given;
  return nm.child || nm.call || "";
}
function myName(s) { return s.nm && s.nm.custom ? s.nm.custom : nameOf(s.nm, s.age, s.sex, s.st); }
function renameSelf(s, how) {
  if (how && how.custom != null) { const t = String(how.custom).trim().slice(0, 12); s.nm.custom = t || null; }
  else { s.nm = makeName(s.birthStatus, s.sex, s.birthYear, s.birthRegion, { tier: s.tier && s.tier.id, avoid: [myName(s)] }); }
  s.logs[0].t = s.logs[0].t.replace(/名は「[^」]*」。/, "名は「" + myName(s) + "」。");
  return myName(s);
}
function childName(c, year) { return nameOf(c.nm, year - c.y, c.sex); }
// 節目で名が変わる（元服・出家・宮仕え・入内）
function nameMilestones(s) {
  const nm = s.nm; if (!nm) return;
  const m = s.sex === "m";
  if (m && s.flags.genpuku && !nm.adult && (isNoble(s) || s.st === "kanjin")) {
    if (s.st === "kouzoku" && !s.flags.shisei) { nm.adult = nm.given + "親王"; nm.uji = ""; }
    else if (s.st === "kouzoku" && s.flags.shisei) { nm.uji = "源"; nm.adult = pick(NM.genji); nm.given = ""; }
    else nm.adult = twoChars(s.st === "kanjin" ? NM.newChars : NM.sekkan, nm.tsuji);
    log(s, "元服して、幼名の「" + (nm.child || "") + "」を改め、「" + (nm.uji ? nm.uji + " " : "") + nm.adult + "」と名乗ることになりました。", "choice", s.flags.shisei ? "嵯峨源氏・仁明源氏の一字名（鳥取県立公文書館の教材、林陸朗の研究による）" : "Wikipedia「諱」（通字の慣習）");
  }
  if (s.st === "bushi" && m && !nm.adult && s.age >= 15 && !oldEra(s.birthYear)) nm.adult = nm.given;
  if (s.st === "so" && !nm.dharma) {
    nm.secular = nameOf(nm, s.age, s.sex, s.st);
    const t = pick(NM.monk);
    nm.dharma = twoChars(NM.monk, t);
    log(s, "法名を「" + nm.dharma + "」としました。師の名から一字をもらうこともあったそうです（良源の弟子、源信のように）。", "choice", "源信の名の由来についての伝記ほか");
  }
  if (s.flags.nyobo && !nm.nyobo && !m) {
    nm.nyobo = (nm.uji ? nm.uji[0] : "") + pick(NM.nyoboOffice);
  }
  if (s.flags.kisaki && !nm.imina && !m) {
    nm.imina = pick(["彰", "定", "明", nm.tsuji || "忠"]) + "子";
    log(s, "入内にあたって、「" + nm.imina + "」という名が記録されました。女性の実名が記録に残るのは、こういうときくらいです。", "choice", "角田文衞『日本の女性名』ほか");
  }
}

/* ---------------- 状態 ---------------- */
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
  const year = opt.year || (794 + Math.floor(R() * 377)); // 794〜1170
  // 俘囚：陸奥・出羽のほか、9世紀には各地へ移配された（Wikipedia「俘囚」）
  const region = (def.noble || st === "kanjin" || st === "kyomin") ? "kyo" :
    st === "fushu" ? (year < 950 ? wpick([{ w: 55, k: "michinoku" }, { w: 20, k: "togoku" }, { w: 15, k: "kyushu" }, { w: 10, k: "saigoku" }]).k : "michinoku") :
    wpick(RURAL_REGIONS.map(x => ({ w: x.w, k: x.k }))).k;
  const s = {
    birthStatus: st, st, sex, region, birthRegion: region, birthYear: year, year, age: 0,
    hp: Math.round(rnd(40, 68)),
    sai: def.noble ? 18 : (st === "kanjin" ? 10 : 2),
    en: def.noble ? 30 : (st === "gozoku" ? 18 : (st === "genin" ? 2 : 8)),
    toku: 8,
    wealth: def.w0 * rnd(0.7, 1.3),
    rank: 0, juryo: 0, married: false, spouseAlive: false, marriages: 0,
    children: [], plan: null, planAge: -1,
    flags: {}, queue: [], prepared: false, alive: true, cause: null, causeDesc: "",
    logs: [], yearLogs: [], branchThisYear: false, kokumo: false, gaiseki: false,
    mem: {}, seenT: {}, // mem: 選択イベントで選んだこと（後日談に使う）。seenT: 一生の中で出た文
    origin: st, // 出家前の身分などを覚えておく
    birthP: def.p
  };
  if (st === "kouzoku") s.en = 50;
  if (st === "kugyo") s.en = 42;
  const tier = opt.tier === undefined ? pickTier(st, year, kk) : opt.tier;
  if (tier && tier.region) { s.region = s.birthRegion = tier.region; }
  if (KUNI[s.birthRegion] && ["nomin", "gyomin", "gozoku", "genin", "fushu"].includes(st)) s.birthKuni = pick(KUNI[s.birthRegion]);
  s.shuku = opt.shuku || 0;
  s.nm = opt.nm || makeName(st, sex, year, s.region, { tier: tier && tier.id });
  if (tier) {
    s.tier = tier;
    s.wealth *= tier.wMul;
    s.en = clamp(s.en + tier.en, 0, 100);
    Object.assign(s.flags, tier.flags);
  }
  s.kin = makeKin(s);
  // 貴族の子は乳母に育てられ、乳母の子（乳母子）とは格別な絆で結ばれる
  if (def.noble || (st === "kanjin" && tier && tier.id === "good")) {
    const msex = R() < 0.5 ? "m" : "f";
    s.menoto = { nm: makeName("kanjin", "f", year - 22, "kyo"), childNm: adultNm("kanjin", msex, year, "kyo"), childSex: msex, alive: true };
  }
  s.logs.push({ age: 0, year, t: birthText(s) + (s.tier ? "暮らし向きは「" + s.tier.label + "」。" : "") + "名は「" + myName(s) + "」。" + kinIntro(s), k: "birth", src: s.tier && s.tier.src });
  // 初めて遊ぶ人だけ：数え15になるまで死なない（指定がなければ、確率は今までどおり）
  if (opt.guardChild) { s.guardChild = true; s.logs.push({ age: 0, year, t: GUARD_NOTE, k: "n", src: GUARD_SRC }); }
  return s;
}
const GUARD_NOTE = "初めての一生なので、数え15になるまでは死なないようにしてあります。この時代、実際には子どもの3人に1人以上が、5歳までに亡くなりました。";
const GUARD_SRC = "Farris（1985）の大宝二年籍の推計。出生時と5歳時の平均余命から逆算すると、5歳までの死亡は約3分の1（Wikipedia「近代以前の日本の人口統計」）";
function guarded(s) { return !!s.guardChild && s.age < 14; }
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
function isRural(s) { return ["nomin", "gyomin", "gozoku", "genin", "furo"].includes(s.st); }
function isCommoner(s) { return ["nomin", "gyomin", "kyomin", "furo"].includes(s.st); }
function curLabel(s) {
  if (s.st === "so") { const f = s.flags; return (s.sex !== "m" ? "尼" : f.sogo ? SOGO[f.sogo] : f.ajari ? "阿闍梨" : f.ikou ? "已講" : f.shami ? "沙弥" : f.nyudo ? "入道" : f.hijiri ? "聖" : "僧") + (f.shido ? "（私度）" : ""); }
  if (s.st === "kouzoku" && !s.flags.shisei) {
    if (s.sex === "m") return s.flags.joko ? "上皇" : s.flags.tenno ? "帝" : s.flags.togu ? "皇太子" : (s.flags.kyo || "親王");
    return s.kokumo ? "国母" : s.flags.nyoin ? "女院" : s.flags.junbo ? "准母（皇后）" : s.flags.kisaki ? "后" : "内親王";
  }
  if (isOfficial(s)) return RANKS[s.rank] + (s.juryo > 0 ? "・受領" : "") + (s.rank >= 14 ? "（公卿）" : "");
  if (s.kokumo) return "国母";
  if (s.flags.nyobo) return "女房";
  if (s.st === "bushi" && s.flags.rodo) return "武士の郎党";
  if (s.flags.miko && s.sex === "f" && ["nomin", "gyomin", "kyomin", "gozoku"].includes(s.st)) return "社の巫女";
  if (s.st === "kugutsu") return (s.sex === "m" ? "傀儡子" : (s.flags.shira ? "白拍子" : (s.region === "kinai" ? "遊女" : "傀儡女"))) + (s.tier && s.tier.short && s.st === s.birthStatus ? "（" + s.tier.short + "）" : "");
  return STATUS[s.st].name + (s.tier && s.tier.short && s.st === s.birthStatus ? "（" + s.tier.short + "）" : "");
}
function log(s, t, k, src) { s.yearLogs.push({ age: s.age, year: s.year, t, k: k || "n", src }); }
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
function plansFor(s) {
  const a = s.age, m = s.sex === "m";
  if (s.st === "genin") {
    const mt = geninMaster(s);
    const o = [
      { id: "g_serve", label: "主人に尽くす", desc: "縁↑ まれに解放されることも", eff: { en: 2, hp: -0.5, free: 0.03 } },
      { id: "g_work", label: "黙々と働く", desc: "体↓ 何も起きない", eff: { hp: -1 } },
      { id: "g_run", label: "こっそり逃げる準備をする", desc: "逃亡の機会が来るかも 見つかると危険", eff: { escape: 0.25, risk: 0.006, riskC: "逃亡に失敗して", riskD: "連れ戻され、ひどく打たれました。" } }
    ];
    if (a >= 15 && mt === "kizoku" && m) o.push({ id: "g_ushi", label: "牛車の牛を引く（牛飼）", desc: "縁↑ 主人の供で都を歩く", eff: { en: 1.5, hp: -0.3, ushi: 1 } });
    if (a >= 15 && mt === "kizoku" && !m) o.push({ id: "g_oku", label: "屋敷の奥向きの雑用をこなす", desc: "縁↑ 才↑", eff: { en: 1, sai: 1, hp: -0.3 } });
    if (a >= 12 && mt === "tera") o.push({ id: "g_kyo", label: "僧の読む経を聞き覚える", desc: "徳↑ 才↑", eff: { toku: 1.5, sai: 1, hp: -0.3 } });
    if (a >= 15 && mt === "gozoku" && m) o.push({ id: "g_uma", label: "主人の馬を引き、弓の稽古の相手をする", desc: "体↑ 主人の戦について行くことも", eff: { hp: 0.5, en: 1, uma: 1 } });
    return o;
  }
  if (a < 15) {
    if (isNoble(s) || s.st === "kanjin") return [
      { id: "c_kanseki", label: "漢籍（『史記』『文選』など）を学ぶ", desc: "才↑↑", eff: { sai: 3.5, hp: -0.3 } },
      { id: "c_waka", label: "和歌と管弦を習う", desc: "才↑ 縁↑", eff: { sai: 2, en: 2 } },
      { id: "c_play", label: m ? "蹴鞠と遊びに明け暮れる" : "雛遊び（ひいな遊び）に明け暮れる", desc: "体↑ 縁↑", eff: { hp: 1.5, en: 1 } }
    ];
    return [
      { id: "c_help", label: "親の仕事を手伝う", desc: "財↑ 体↓", eff: { inc: 0.12, hp: -0.3 } },
      { id: "c_run", label: "野山を走り回る", desc: "体↑ 川や崖が危ない", eff: { hp: 1.8, risk: 0.004, riskC: "溺死", riskD: "夏の川遊びでした。" } },
      { id: "c_tera", label: "寺の童子として経を習う", desc: "才↑ 徳↑", eff: { sai: 2.5, toku: 1, inc: -0.05 } }
    ];
  }
  if (s.st === "so") {
    const o = [
      { id: "s_gyo", label: "厳しい修行に励む", desc: "徳↑↑ 体↓", eff: { toku: 4, hp: -0.8 } },
      { id: "s_kaji", label: "加持祈祷で稼ぐ", desc: "財↑ 縁↑", eff: { inc: 0.6, en: 2, toku: 0.5 } },
      { id: "s_nen", label: "静かに念仏を唱える", desc: "徳↑ 体→", eff: { toku: 2.5 } },
      { id: "s_sha", label: "経を書き写す（写経）", desc: "才↑ 徳↑", eff: { sai: 2, toku: 1.5 } },
      { id: "s_kanjin", label: "堂の修理のために勧進して回る", desc: "縁↑ 体↓", eff: { en: 2.5, toku: 1, hp: -0.6, inc: 0.1 } }
    ];
    if (!m) o.push({ id: "s_bodai", label: "亡き人の菩提を弔う", desc: "徳↑↑", eff: { toku: 3 } });
    const sf = s.flags;
    if (sf.sect === "tendai" || sf.sect === "jimon") o.push({ id: "s_shikan", label: "止観の行と論義に励む（天台の学び）", desc: "才↑ 徳↑ 体↓", eff: { sai: 2, toku: 2, hp: -0.4 } });
    if (sf.sect === "shingon") o.push({ id: "s_shuho", label: "密教の修法で、貴人の祈祷を請け負う（真言）", desc: "財↑↑ 縁↑", eff: { inc: 0.8, en: 2, toku: 0.3 } });
    if (sf.sect === "nanto") o.push({ id: "s_rongi", label: "南都の論義に励む（三会の講師をめざす）", desc: "才↑↑ 縁↑", eff: { sai: 3, en: 1 } });
    if (sf.hijiri) o.push({ id: "s_ichi", label: "市に立ち、念仏を勧める（聖）", desc: "徳↑↑ 縁↑ 財↓", eff: { toku: 3, en: 2, inc: -0.1 } });
    if (sf.shugen) o.push({ id: "s_mine", label: "大峰・葛城の山で修行する（修験）", desc: "徳↑↑ 体↓ 山は危うい", eff: { toku: 4, hp: -0.6, risk: 0.005, riskC: "山中の修行で", riskD: "霧の深い朝、尾根の道が途切れていました。" } });
    if (m && s.year >= 1040) o.push({ id: "s_sohei", label: "僧兵として強訴に加わる", desc: "縁↑ 徳↓ 危険", eff: { en: 3, toku: -2, risk: 0.012, riskC: "強訴の乱闘", riskD: "神輿を担いで内裏に押しかけ、そのまま戻りませんでした。" } });
    return o;
  }
  if (s.st === "furo") return [
    { id: "f_sho", label: "荘園に潜り込んで働く", desc: "財↑", eff: { inc: 0.3, hp: -0.8 } },
    { id: "f_hijiri", label: "聖（ひじり）を名乗って托鉢する", desc: "徳↑ 財↓", eff: { toku: 2, inc: -0.2 } },
    { id: "f_tou", label: "群盗に加わる", desc: "財↑↑ 徳↓↓ とても危険", eff: { inc: 1.2, toku: -4, risk: 0.04, riskC: "検非違使に討たれて", riskD: "首は東の獄門に懸けられました。" } }
  ];
  if (s.st === "bushi") return [
    { id: "b_bu", label: "弓馬の道を磨く", desc: "体↑ 縁↑ 戦では強い", eff: { hp: 1, en: 1.5, war: -0.4 } },
    { id: "b_ryo", label: "所領の経営に力を入れる", desc: "財↑", eff: { inc: 0.35 } },
    { id: "b_kyo", label: "京に上って権門に仕える", desc: "縁↑↑ 財↓", eff: { en: 3.5, inc: -0.25 } },
    ...(s.year >= 900 && !s.flags.rodo ? [{ id: "b_zaicho", label: "国衙に出仕する（在庁官人）", desc: "縁↑ 財↑", eff: { en: 2, inc: 0.2 } }] : []),
    ...(s.year >= 1050 ? [{ id: "b_kasa", label: "笠懸で騎射の腕を競う", desc: "縁↑ 戦では強い", eff: { en: 2, hp: 0.5, war: -0.3 } }] : [])
  ];
  if (isNoble(s) || s.st === "kanjin") {
    if (m) {
      const shinno = s.st === "kouzoku" && !s.flags.shisei;
      const o = [
        { id: "n_work", label: shinno ? (s.flags.tenno && !s.flags.joko ? "朝儀と神事をつとめる" : "儀式や行事に親王として連なる") : "出仕して真面目に勤める", desc: shinno ? "縁↑" : "出世↑ 縁↑", eff: { en: 1.2, promo: 0.06 } },
        { id: "n_kanshi", label: "漢詩文を極める", desc: "才↑↑ 出世↑", eff: { sai: 3, promo: 0.03 } },
        { id: "n_koi", label: "恋と和歌に生きる", desc: "才↑ 縁↑ 結婚↑", eff: { sai: 1.5, en: 1.5, marry: 0.15 } },
        { id: "n_imi", label: "物忌みと称して休む", desc: "体↑ 出世↓", eff: { hp: 1.5, promo: -0.05, en: -0.5 } }
      ];
      if (!shinno) o.splice(1, 0, { id: "n_kenmon", label: "摂関家に取り入る", desc: "出世↑↑ 縁↑↑ 財↓", eff: { en: 3, promo: 0.1, inc: -0.15 } });
      if (s.st === "kanjin") {
        const kg = kagyoOf(s);
        if (kg && s.year >= 900) o.push({ id: "k_kagyo", label: "家の道（" + kg.name + "）を磨く", desc: "才↑↑ 出世↑ 家業の仕事が回ってくる", eff: { sai: 2.5, promo: 0.03, kagyo: 1 } });
        if (a < 32 && !s.flags.monjo) o.push({ id: "k_monjo", label: "大学寮で学び、文章生をめざす", desc: "才↑↑ 試験に通れば出世↑", eff: { sai: 3, hp: -0.3, monjo: 1 } });
        if (s.rank < 9 && s.year >= 900 && !s.flags.kurodo6) o.push({ id: "k_kurodo", label: "蔵人所に出入りし、六位蔵人をめざす", desc: "縁↑↑ 財↓ 叙爵への近道", eff: { en: 2.5, inc: -0.15, kurodo: 1 } });
        if (s.year >= 950) o.push({ id: "k_mokudai", label: "受領の目代として任国へ下る", desc: "財↑↑ 縁↑ 徳↓", eff: { inc: 0.6, en: 1, toku: -0.5, mokudai: 1 } });
      }
      if (s.st === "kizoku") {
        if (s.rank >= 9 && s.rank <= 12 && !s.flags.kurodo5) o.push({ id: "z5_kurodo", label: "五位蔵人として帝の側に仕えることをめざす", desc: "出世↑↑ 縁↑ 体↓", eff: { promo: 0.06, en: 1.5, hp: -0.4, kurodo5: 1 } });
        if (s.year >= 950) o.push({ id: "z5_keishi", label: "摂関家の家司として、主家の家政を取り仕切る", desc: "財↑ 縁↑ 受領の口↑", eff: { inc: 0.25, en: 1.5, keishi: 1 } });
      }
      if (s.st === "kugyo" || (s.rank >= 14 && !shinno)) {
        if (s.rank >= 14) o.push({ id: "kg_jin", label: "陣定で政務を論じる", desc: "出世↑ 縁↑ 政敵も増える", eff: { promo: 0.05, en: 2, jin: 1 } });
        o.push({ id: "kg_nikki", label: "日記をつけ、儀式の先例を究める", desc: "才↑ 縁↑", eff: { sai: 2, en: 1 } });
        if (a >= 40) o.push({ id: "kg_tera", label: "寺を建て、仏事に財を注ぐ", desc: "徳↑↑↑ 財↓↓", eff: { toku: 5, inc: -0.5 } });
      }
      if (shinno) o.push({ id: "ko_kangen", label: "管弦と詩歌の遊びに明け暮れる", desc: "才↑ 縁↑", eff: { sai: 2, en: 2 } });
      if (a >= 45) o.push({ id: "n_bud", label: "仏道に心を寄せる", desc: "徳↑↑", eff: { toku: 3, promo: -0.03 } });
      return o;
    }
    const of = [];
    if (s.st === "kizoku" || s.st === "kanjin" || (s.st === "kugyo" && !s.flags.kisaki)) of.push({ id: "nf_nyobo", label: s.st === "kugyo" ? "上臈女房として宮仕えする" : "女房として宮仕えする", desc: "縁↑↑ 才↑ 財↑", eff: { en: 3, sai: 1.5, inc: 0.15, nyobo: 1 } });
    if (s.st === "kugyo" && !s.married && a < 22) of.push({ id: "nf_kisaki", label: "后がねとして教養を磨く（入内に備える）", desc: "才↑↑ 縁↑", eff: { sai: 2.5, en: 1.5 } });
    if ((s.st === "kugyo" || s.st === "kizoku") && s.married && s.flags.kita) of.push({ id: "nf_kita", label: "北の方として家と子どもたちを取り仕切る", desc: "縁↑ 財↑", eff: { en: 1.5, inc: 0.2 } });
    if (s.st === "kouzoku") of.push({ id: "nf_kangen", label: "琴と和歌に親しみ、静かに暮らす", desc: "才↑ 徳↑", eff: { sai: 2, toku: 1 } });
    of.push({ id: "nf_mono", label: "物語を読みふける", desc: "才↑↑", eff: { sai: 3 } });
    if (!s.married && s.st !== "kouzoku") of.push({ id: "nf_otoko", label: "通ってくる男を品定めする", desc: "結婚↑ 縁↑", eff: { en: 1, marry: 0.2 } });
    of.push({ id: "nf_bud", label: "仏道に励む", desc: "徳↑↑", eff: { toku: 3.5 } });
    return of;
  }
  if (s.st === "gozoku") {
    const gunji = s.tier && s.tier.id === "gunji" && s.st === s.birthStatus;
    const o = [];
    if (m && gunji && s.year < 1000) o.push({ id: "z_gun", label: "郡司として郡の務めに励む（徴税と勧農）", desc: "縁↑ 財↑ 国司と百姓の板挟み", eff: { en: 2, inc: 0.2, hp: -0.3, gun: 1 } });
    o.push({ id: "z_kai", label: "荒れ野を切り開いて田にする（開発）", desc: "財↓ のちに財↑↑ 体↓", eff: { inc: -0.2, hp: -0.4, kai: 1 } });
    o.push({ id: "z_ryo", label: "百姓に稲を貸し、田を請け負わせる", desc: "財↑ 恨まれやすい", eff: { inc: 0.35, en: -0.5 } });
    if (m && s.year >= 950) o.push({ id: "z_zai", label: "国衙に出仕する（在庁官人）", desc: "縁↑ 財↑ 国司の覚えがよくなる", eff: { en: 2, inc: 0.2 } });
    if (!m && s.flags.miko) o.push(MIKO_PLAN);
    if (!m && s.flags.iedoji) o.push({ id: "z_iedoji", label: "家刀自として、下人と蔵と田の仕事を差配する", desc: "財↑ 縁↑", eff: { inc: 0.25, en: 1 } });
    o.push({ id: "z_kyo", label: "京の権門に付け届けをして縁をつなぐ", desc: "縁↑↑ 財↓", eff: { en: 3, inc: -0.3 } });
    o.push({ id: "z_matsuri", label: "氏神の祭りと氏寺を盛り立てる", desc: "徳↑ 縁↑ 財↓", eff: { toku: 2, en: 1.5, inc: -0.15 } });
    if (m) o.push({ id: "p_bu", label: "郎党を養い、武芸を磨く（兵の道）", desc: "体↑ 縁↑ 武士への道", eff: { hp: 1, en: 1.5, bu: 1 } });
    if (a < 35 && !s.married) o.push({ id: "p_utagaki", label: m ? "妻問い（想う相手のもとへ夜に通う）に精を出す" : "通ってくる相手を待つ", desc: "縁↑ 結婚↑", eff: { en: 2.5, marry: 0.25 } });
    return o;
  }
  if (s.st === "fushu") {
    const o = m ? [
      { id: "h_kari", label: "山で狩りをする", desc: "財↑ 体↑ 獣が危ない", eff: { inc: 0.3, hp: 0.5, risk: 0.004, riskC: "熊に襲われて", riskD: "山の主は、あなたより強かったのです。" } },
      { id: "h_bu", label: "弓馬の稽古をする", desc: "体↑ 縁↑ 戦では強い", eff: { hp: 1, en: 1.5, war: -0.4 } },
      { id: "h_ryo", label: "国の稲（俘囚料）に頼って暮らす", desc: "体↑ 縁↓", eff: { hp: 0.6, en: -0.5 } },
      { id: "h_den", label: "田を開き、公民のように暮らそうとする", desc: "財↑ 才↑ 体↓", eff: { inc: 0.15, sai: 1.5, hp: -0.6 } }
    ] : [
      { id: "h_ryo", label: "国の稲（俘囚料）に頼って暮らす", desc: "体↑ 縁↓", eff: { hp: 0.6, en: -0.5 } },
      { id: "h_den", label: "田を開き、公民のように暮らそうとする", desc: "財↑ 才↑ 体↓", eff: { inc: 0.15, sai: 1.5, hp: -0.6 } },
      { id: "h_hata", label: "麻を績み、布を織る", desc: "財↑ 体↓", eff: { inc: 0.25, hp: -0.4 } }
    ];
    if (!m && s.flags.ieAruji) o.push({ id: "h_aruji", label: "家の女主として、蓄えと機織りを差配する", desc: "財↑ 縁↑", eff: { inc: 0.2, en: 1 } });
    if (s.region === "michinoku") o.push({ id: "h_koeki", label: "馬や鷲の羽、毛皮を国府に売る", desc: "財が大きく増えたり減ったり", eff: { gamble: 1, en: 0.5 } });
    if (a < 35 && !s.married) o.push({ id: "p_utagaki", label: m ? "妻問い（想う相手のもとへ夜に通う）に精を出す" : "通ってくる相手を待つ", desc: "縁↑ 結婚↑", eff: { en: 2.5, marry: 0.25 } });
    return o;
  }
  if (s.st === "kugutsu") {
    const o = m ? [
      { id: "q_gei", label: "剣の曲芸と人形遣いの芸を磨く", desc: "才↑ 財↑", eff: { sai: 2, inc: 0.15 } },
      { id: "q_kari", label: "弓で狩りをする", desc: "財↑ 体↑", eff: { inc: 0.2, hp: 0.6 } }
    ] : [
      { id: "q_imayo", label: "今様を磨く", desc: "才↑↑ 名が上がれば貴人に召されることも", eff: { sai: 3, hp: -0.2 } }
    ];
    o.push({ id: "q_tabi", label: "宿から宿へ旅をして稼ぐ", desc: "財↑ 縁↑ 体↓ 道中が危ない", eff: { inc: 0.35, en: 1.5, hp: -0.6, risk: 0.004, riskC: "旅の途中の行き倒れ", riskD: "次の宿まで、あと一里でした。" } });
    o.push({ id: "q_utage", label: "国司や貴族の宴に呼ばれて稼ぐ", desc: "財↑↑ 縁↑ 体↓ 徳↓", eff: { inc: 0.5, en: 1, hp: -0.8, toku: -0.5 } });
    o.push({ id: "q_ketsuen", label: "寺に参って仏と縁を結ぶ", desc: "徳↑↑ 財↓", eff: { toku: 3, inc: -0.15 } });
    if (s.flags.jisha) o.push({ id: "q_jisha", label: "寺社の祭礼や普請の祝いで芸をつとめる", desc: "財↑ 縁↑ 徳↑", eff: { inc: 0.25, en: 1, toku: 1 } });
    return o;
  }
  // 庶民・豪族
  const o = [
    { id: "p_hard", label: s.st === "gozoku" ? "田堵として田を広げる" : "ひたすら働く", desc: "財↑↑ 体↓", eff: { inc: 0.4, hp: -1.4 } },
    { id: "p_mid", label: "ほどほどに働く", desc: "変化なし", eff: {} },
    { id: "p_tera", label: "寺に通い、念仏を唱える", desc: "徳↑↑ 財↓", eff: { toku: 3, inc: -0.15 } }
  ];
  if (a < 35 && !s.married) o.push({ id: "p_utagaki", label: m ? "妻問い（想う相手のもとへ夜に通う）に精を出す" : "通ってくる相手を待つ", desc: "縁↑ 結婚↑", eff: { en: 2.5, marry: 0.25 } });
  if (s.st === "gyomin" && !m) o[0] = { id: "p_iso", label: "浜や磯で貝や海藻をとる", desc: "財↑ 体↓", eff: { inc: 0.4, hp: -0.8 } };
  if (s.st === "gyomin" && m) o[0] = { id: "p_sea", label: "遠くの漁場まで船を出す", desc: "財↑↑ 海が危ない", eff: { inc: 0.6, risk: 0.012, riskC: "海難", riskD: "その日の海は、朝だけ穏やかでした。" } };
  if (s.st === "kyomin") {
    o[1] = { id: "p_ichi", label: "東西の市で商いをする", desc: "財が大きく増えたり減ったり", eff: { gamble: 1 } };
    o.push({ id: "p_yashiki", label: m ? "貴族の屋敷で下働きをする（牛飼童・雑役）" : "貴族の屋敷で下仕えをする", desc: "縁↑ 財↑", eff: { en: 2, inc: 0.15, yashiki: 1 } });
    o.push({ id: "p_shoku", label: "職人の見習いをする", desc: "才↑↑ 体↓ 才が伸びるほど稼ぎ↑", eff: { sai: 2.6, inc: 0.1, hp: -0.4 } });
  }
  if (!m && s.flags.miko && ["nomin", "gyomin", "kyomin"].includes(s.st)) o.push(MIKO_PLAN);
  if (s.st === "kyomin" && s.flags.hotone) o.push({ id: "k_hotone", label: "保刀禰として、保の争いを収め、夜の見回りを差配する", desc: "縁↑↑ 財↑", eff: { en: 2.5, inc: 0.1 } });
  if (s.st === "gyomin" && !m && s.flags.hisagime) o.push({ id: "p_hisagu", label: "干物と塩を背負い、内陸の村や市へ売り歩く（販女）", desc: "財↑↑ 縁↑ 体↓", eff: { inc: 0.55, en: 1, hp: -0.6 } });
  const ntier = s.st === "nomin" && s.tier && s.st === s.birthStatus ? s.tier.id : null;
  if (s.st === "nomin" && (ntier === "fugo" || s.flags.tato)) {
    o.push({ id: "f_kashi", label: "近隣に稲を貸して利を取る", desc: "財↑ 縁↓ 徳↓", eff: { inc: 0.3, en: -0.5, toku: -0.5 } });
    if (s.year >= 900) o.push({ id: "f_tone", label: "村のまとめ役として、争いを収め売券の保証人になる", desc: "縁↑↑", eff: { en: 2.5 } });
  }
  if (s.st === "nomin" && (ntier === "poor" || ntier === "sakunin")) {
    o.push({ id: "f_yatoi", label: "よその田を手伝って食いつなぐ", desc: "財↑ 体↓", eff: { inc: 0.15, hp: -0.8 } });
    o.push({ id: "f_takigi", label: "山で薪や木の実を集めて売る", desc: "財↑ 山は危ない", eff: { inc: 0.12, hp: -0.3, risk: 0.003, riskC: "山で足を滑らせて", riskD: "薪の重さで、踏ん張りがききませんでした。" } });
  }
  if ((s.st === "nomin" || s.st === "gozoku") && a < 60) o.push({ id: "p_kufu", label: "田の作り方を工夫する（用水や堰の手入れ）", desc: "才↑↑ 体↓ 才が伸びるほど稼ぎ↑", eff: { sai: 2.6, hp: -0.3 } });
  if (s.st === "gyomin" && a < 60) o.push({ id: "p_umi", label: "年寄りの漁師に、潮と魚の読み方を習う", desc: "才↑↑ 才が伸びるほど嵐に遭いにくく稼ぎ↑", eff: { sai: 2.6 } });
  if (s.st === "gozoku" && m) o.push({ id: "p_bu", label: "武芸を磨く（兵の道）", desc: "体↑ 縁↑ 武士への道", eff: { hp: 1, en: 1.5, bu: 1 } });
  return o;
}
const MIKO_PLAN = { id: "p_miko", label: "社で神楽を舞い、占いや口寄せを請け負う（巫女）", desc: "徳↑ 縁↑ 財↑", eff: { toku: 1, en: 1.5, inc: 0.15 } };
const PLAN_SHORT = {
  p_miko: "巫女の務め", q_jisha: "寺社の芸",
  g_serve: "主人に尽くす", g_work: "黙々と働く", g_run: "逃げる準備",
  c_kanseki: "漢籍を学ぶ", c_waka: "和歌と管弦", c_help: "親の手伝い", c_run: "野山で遊ぶ", c_tera: "寺で経を習う",
  s_gyo: "修行", s_kaji: "加持祈祷", s_nen: "念仏", s_sohei: "強訴に加わる",
  f_sho: "荘園で働く", f_hijiri: "托鉢", f_tou: "群盗",
  b_bu: "弓馬の道", b_ryo: "所領の経営", b_kyo: "権門に仕える",
  n_work: "真面目に出仕", n_kenmon: "摂関家に取り入る", n_kanshi: "漢詩文", n_koi: "恋と和歌", n_imi: "物忌みで休む", n_bud: "仏道",
  nf_nyobo: "宮仕え", nf_mono: "物語", nf_otoko: "男の品定め", nf_bud: "仏道", nf_kisaki: "后がね", nf_kita: "北の方", nf_kangen: "琴と和歌",
  p_mid: "ほどほどに働く", p_tera: "寺通い", p_sea: "遠くの漁場", p_iso: "磯の採集", p_ichi: "市で商い", p_bu: "武芸を磨く",
  s_sha: "写経", s_kanjin: "勧進", s_bodai: "菩提を弔う", b_zaicho: "在庁官人", b_kasa: "笠懸", p_yashiki: "屋敷の下働き", p_shoku: "職人見習い", p_kufu: "田の工夫", p_umi: "海を習う", f_kashi: "稲を貸す", f_tone: "村のまとめ役", f_yatoi: "よその田の手伝い", f_takigi: "薪と木の実",
  k_kagyo: "家の道を磨く", k_monjo: "文章生をめざす", k_kurodo: "六位蔵人をめざす", k_mokudai: "受領の目代",
  z5_kurodo: "五位蔵人をめざす", z5_keishi: "摂関家の家司", kg_jin: "陣定で論じる", kg_nikki: "日記と先例", kg_tera: "寺を建てる", ko_kangen: "管弦と詩歌",
  z_gun: "郡の務め", z_kai: "荒れ野を開く", z_ryo: "稲を貸す", z_zai: "在庁官人", z_kyo: "京の権門", z_matsuri: "氏神の祭り",
  g_ushi: "牛飼", g_oku: "奥向きの雑用", g_kyo: "経を聞き覚える", g_uma: "馬引き",
  h_kari: "狩り", h_bu: "弓馬の稽古", h_ryo: "俘囚料で暮らす", h_den: "田を開く", h_hata: "機織り", h_koeki: "国府と交易",
  s_shikan: "止観と論義", s_shuho: "密教の修法", s_rongi: "南都の論義", s_ichi: "市で念仏", s_mine: "山の修行",
  z_iedoji: "家刀自", h_aruji: "家の女主", k_hotone: "保刀禰の務め", p_hisagu: "販女",
  q_gei: "曲芸と人形", q_kari: "狩り", q_imayo: "今様を磨く", q_tabi: "宿から宿へ", q_utage: "宴に呼ばれる", q_ketsuen: "寺で結縁"
};
function planShort(p, s) {
  if (p.id === "c_play") return s.sex === "m" ? "蹴鞠と遊び" : "雛遊び";
  if (p.id === "p_hard") return s.st === "gozoku" ? "田を広げる" : "ひたすら働く";
  if (p.id === "p_utagaki") return s.sex === "m" ? "妻問い" : "相手を待つ";
  return PLAN_SHORT[p.id] || p.label;
}
// 過ごし方はいつでも変えられる（画面下のボタン）。年齢や身分が変わって選べなくなったら、自動で切り替える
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
  applyWantPlan(s);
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
  applyWantPlan(s);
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
function spendFor(s) {
  const k = sc(s), W = s.wealth, o = [];
  const opt = (label, desc, cost, fn, k) => o.push({ label, desc: desc + (cost > 0 ? "（財 " + fmtW(cost) + "）" : ""), cost, k, disabled: cost > 0 && W < cost, reason: "財が足りない", apply: (st) => { st.wealth -= cost; return fn(st); } });
  opt("蓄えておく", "何もしない", 0, () => ["財を蓄えておくことにしました。"]);
  opt("寺社に寄進する", "徳↑↑", 2 * k, (st) => { adj(st, { toku: 9 }); return ["寺に寄進しました。功徳を積みました。住職の暮らしも少し良くなりました。" + kanjinNote()]; });
  if (isNoble(s) || s.st === "gozoku" || s.st === "bushi") {
    opt("唐渡りの薬を買い求める", "体↑↑", 3 * k, (st) => { adj(st, { hp: 12 }); return ["大宰府に来た" + merchant(st.year) + "が持ち込んだ薬（唐物）を買い求めました。中身はよく分かりませんが、効いた気がします。"]; });
  } else {
    opt("薬草を煎じて飲む", "体↑", 0.6, (st) => { adj(st, { hp: 5 }); return ["山で採れた薬草を煎じて飲みました。苦いので効いていると信じています。"]; });
  }
  const onmyo = isNoble(s) || s.st === "kanjin" ? "陰陽師" : "法師陰陽師";
  opt(onmyo + "に祓いを頼む", "効果は運しだい", 1.2 * k, (st) => {
    const extra = onmyo === "法師陰陽師" ? "紙の冠をつけた僧形の陰陽師で、清少納言には「見苦しきもの」と書かれています。" : "";
    if (R() < 0.5) { adj(st, { hp: 4 }); return [onmyo + "が祓いをしました。なんとなく体が軽くなりました。" + extra]; }
    return [onmyo + "が祓いをしました。特に何も起きませんでした。" + onmyo + "は満足そうでした。" + extra];
  });
  if (s.st === "so") opt("法会を開いて人々にふるまう", "縁↑↑ 徳↑", 2 * k, (st) => { adj(st, { en: 8, toku: 2 }); return ["法会を開きました。集まった人の目当ては、主に読経のあとの食事でした。"]; });
  else opt(isNoble(s) ? "宴を開いて贈り物をする" : "酒と餅をふるまう", "縁↑↑", 2 * k, (st) => { adj(st, { en: 9 }); return [isNoble(st) ? "宴を開きました。翌日には誰が来たかより、誰が来なかったかが噂になりました。" : "近所に酒と餅をふるまいました。次に困ったとき、誰かが助けてくれるかもしれません。"]; });
  if (s.st === "nomin") {
    if (!s.flags.ox) opt("田を耕す牛を手に入れる", "以後ずっと財↑", 4, (st) => { st.flags.ox = 1; return ["牛を手に入れました。家族の中で一番大事に扱われています。『新猿楽記』の大名田堵も、まず牛馬と農具をそろえていました。"]; });
  }
  if (s.st === "gozoku") {
    opt("荒れ地を開墾する", "以後ずっと財↑", 12, (st) => { st.flags.konden = (st.flags.konden || 0) + 1; return ["荒れ地を開墾しました。開いた田は自分のものです（墾田永年私財法のおかげです）。"]; });
    if (!s.flags.kishin && s.year >= 1000) opt("田を貴族に寄進して荘園にする", "国司の取り立てを避ける 財↓", 0, (st) => { st.flags.kishin = 1; return ["田を京の有力貴族に寄進し、荘園にしてもらいました。年貢の一部を上納する代わりに、国司が手を出しにくくなります。"]; });
  }
  // ---- 財が貯まったときの使い道 ----
  const nonPoor = s.st !== "genin" && s.st !== "furo";
  if (nonPoor && s.age >= 20 && (s.flags.houseY || -99) <= s.year - 15) opt(isNoble(s) ? "寝殿を造り替える" : "家を建て替える", "体↑ 縁↑ 住まいが立派になる", 6 * k, (st) => { st.flags.houseY = st.year; st.flags.house = 1; adj(st, { hp: 3, en: 3 }); return [isNoble(st) ? "寝殿を造り替え、池に舟を浮かべられるほど庭を広げました。" : "太い柱の、床の高い家を建てました。近所の者が見物に来ました。"]; });
  if (["nomin", "gozoku", "fushu"].includes(s.st) && s.age >= 18) opt("田を買い足す", "以後ずっと財↑", (s.st === "gozoku" ? 10 : 5) * k, (st) => { st.flags.land = (st.flags.land || 0) + 1; return ["隣の家から田を買い取りました。売券には、村の刀禰が保証人として名を連ねました。"]; });
  if ((s.st === "gozoku" || (s.st === "nomin" && (s.flags.tato || (s.tier && s.tier.id === "fugo")))) && s.age >= 20 && W >= 8 * k) opt("下人を買い入れる", "以後ずっと財↑ 徳↓", 6 * k, (st) => { st.flags.genin = (st.flags.genin || 0) + 1; adj(st, { toku: -3 }); return ["下人をひとり買い入れました。売り渡しの証文には、その人の名前の横に値段が書いてありました。"]; });
  if (nonPoor && W >= 15 * k) opt("仏像を造らせて寺に納める", "徳↑↑↑ 縁↑", 8 * k, (st) => { adj(st, { toku: 15, en: 3 }); return ["仏師に阿弥陀仏の像を造らせ、寺に納めました。像の胎内に、あなたの名を書いた紙が納められました。" + kanjinNote()]; });
  if ((isNoble(s) || s.st === "gozoku") && W >= 40 * k && !s.flags.amidado) opt("阿弥陀堂を建てる", "徳↑↑↑↑ 縁↑↑", 25 * k, (st) => { st.flags.amidado = 1; adj(st, { toku: 30, en: 8 }); return ["屋敷の隣に阿弥陀堂を建てました。最期は、ここで阿弥陀仏を拝みながら迎えるつもりです。" + (st.year >= 1019 ? "藤原道長も、晩年に九体阿弥陀堂を建てました。" : "")]; });
  if (isNoble(s) && s.sex === "m" && !s.flags.kuruma) opt("牛車を新調する", "縁↑", 4 * k, (st) => { st.flags.kuruma = 1; adj(st, { en: 4 }); return ["簾も下簾も新しい、立派な牛車を誂えました。祭りの日の場所取りが、楽しみです。"]; });
  if (isNoble(s) && s.children.some(c => c.alive && c.sex === "f" && s.year - c.y >= 6 && s.year - c.y <= 16) && !s.flags.dEdu) opt("娘に琴と手習いの師をつける", "入内や宮仕えに有利", 3 * k, (st) => { st.flags.dEdu = 1; adj(st, { en: 2 }); return ["娘に、琴と手習いと和歌の師をつけました。"]; });
  if (["bushi", "gozoku", "fushu"].includes(s.st) && !s.flags.goodHorse && s.age >= 15) opt("よい馬を買う", "戦や私闘で死ににくくなる", 4 * k, (st) => { st.flags.goodHorse = 1; adj(st, { en: 2 }); return ["陸奥の名馬を買い求めました。馬が逃げ足を決めることもあります。"]; });
  if (s.st === "gyomin" && !s.flags.bigboat) opt("大きな舟を新調する", "以後ずっと財↑ 舟持ちになる", 6, (st) => { st.flags.bigboat = 1; return ["人を乗せて漁に出られる、大きな舟を新調しました。今日からあなたも舟持ちです。"]; }, "rise");
  if (nonPoor && yearTags(s).has("famine") && W >= 3 * k) opt("飢えた人々に粥をふるまう", "徳↑↑ 縁↑↑", 3 * k, (st) => { adj(st, { toku: 10, en: 6 }); return ["門の前で、飢えた人々に粥をふるまいました。列は、日暮れまで途切れませんでした。"]; });
  // ---- 財を元手にする ----
  const notPoor = s.st !== "genin" && s.st !== "furo";
  if (notPoor && W >= 4 * k) {
    const amt = Math.round(Math.min(W * 0.3, 20 * k) * 10) / 10;
    opt("近隣に稲を貸し付ける（私出挙）", "毎年3割ほどの利息 取りはぐれや恨みも", amt, (st) => {
      st.loans = (st.loans || 0) + amt; adj(st, { toku: -2 });
      return ["近隣の家々に稲を貸し付けました（私出挙）。稲の私出挙は何度も禁じられていますが、富豪の輩はやめません。あなたもその一人になりました。"];
    });
  }
  if (s.st === "nomin" && !s.flags.tools) opt("鉄の鋤と鍬をそろえる", "以後ずっと財↑", 2, (st) => { st.flags.tools = 1; return ["鉄の鋤と鍬をそろえました。木の鍬とは、土の起き方がまるで違います。"]; });
  if (s.st === "nomin" && s.year >= 900 && !s.flags.tato) opt("田堵として田を請け負う", "財↑ ただし凶作の年は大損", 3.5, (st) => { st.flags.tato = 1; return ["国衙や荘園の田を請け負って耕す、田堵になりました。人を雇い、種籾を用意する元手が要ります。当たれば大きく、外れれば借金です。"]; }, "rise");
  if (["kyomin", "gyomin", "gozoku", "bushi", "kanjin", "kizoku", "kugyo"].includes(s.st) && !(s.st === "bushi" && s.flags.rodo) && W >= 2 * k) {
    const t = {
      kyomin: ["東西の市で布と塩を仕入れて売る", "市での商いがうまくいきました。", "市で仕入れた品が売れ残りました。"],
      gyomin: ["干物と塩を内陸の市へ運んで売る", "干物と塩が、山の村でよく売れました。", "運ぶ途中で荷が傷み、安く手放しました。"],
      gozoku: ["国府の市で絹と布を売り買いする", "国府の市で、うまく売り抜けました。", "国府の市で、買い叩かれました。"],
      bushi: ["馬を育てて売る", "育てた馬が、いい値で売れました。", "育てた馬が病で死にました。"]
    }[s.st] || ["大宰府から届く唐物を買い付けて転売する", "唐物が都でよく売れました。", "買い付けた唐物が、偽物でした。"];
    const amt = 2 * k;
    opt(t[0], "1年後に増えるか減るか", amt, (st) => { st.flags.trade = { amt, ok: t[1], ng: t[2] }; return [t[0].replace(/する$/, "") + "ことにしました。結果は一年後です。"]; });
  }
  if ((s.st === "nomin" || s.st === "gozoku" || s.st === "gyomin") && !s.flags.kishin && !(s.flags.guard > 0)) opt("国司の館に付け届けをする", "数年は取り立てが緩む", 1.2 * k, (st) => { st.flags.guard = 5; return ["国司の館に絹と米を届けました。しばらくは、取り立てに来る使いの顔つきが穏やかになるはずです。"]; });
  if (isOfficial(s) && s.rank <= 13 && s.juryo === 0 && !(s.flags.shinbumi > 0)) opt("除目に向けて申文と贈り物を用意する", "三年ほど、除目で官を得やすくなる（受領の口も）", 4 * k, (st) => { st.flags.shinbumi = 3; return ["除目を前に、申文（任官の願い書）を書き、有力者に贈り物を届けました。除目のころには、雪の中を申文を持って歩き回る四位・五位の姿が見られます（『枕草子』「正月一日は」）。"]; });
  if (isOfficial(s) && s.rank >= 5 && s.rank <= 8) {
    const cost = Math.round(Math.max(12, 10 * k));
    opt("院宮の年爵に名を連ね、叙料を納めて叙爵を願う", "従五位下へ。売り手は院や后宮で、買い手は多い。叶わなければ叙料の半分は戻らない", cost, (st) => {
      if (R() < 0.5 + st.en / 400) { st.rank = 9; st.flags.ro = 0; return [{ t: "院の年爵に名を連ね、叙料を納めて、従五位下に叙されました（叙爵）。位はお金で買えます。ただし、誰にでも売ってもらえるわけではありません。", k: "rise", src: SRC_JORYO }]; }
      st.wealth += cost * 0.5; return [{ t: "叙料を納めましたが、その年の年爵は、院の近臣の縁者に回りました。納めた叙料の半分は、戻りませんでした。", src: SRC_JORYO }];
    });
  }
  if (isOfficial(s) && s.rank >= 4 && s.rank < 16 && s.rank < rankCap(s) && s.year >= 960) {
    const cost = Math.round(Math.max(Math.max(8, 4 * k) * (s.rank >= 9 ? 3 : 1), W * 0.15));
    opt("成功（じょうごう）で官位を買う", "官位↑ 闕官がなければ空振り", cost, (st) => {
      if (R() < 0.5 + st.en / 400) { st.rank = Math.min(st.rank + 1, rankCap(st)); st.flags.ro = 0; return [{ t: "寺の造営を請け負う見返りに、" + RANKS[st.rank] + "に叙されました（成功）。お金で買える地位もあります。", k: "rise", src: SRC_JOGO }]; }
      return [{ t: "造営費を出しましたが、闕官がなく、官位は別の人に回されました。造られた寺だけが残りました。", src: SRC_JOGO }];
    });
  }
  if ((s.st === "kugyo" || s.st === "kouzoku") && s.sex === "m" && !s.flags.nyudai && s.children.some(c => c.alive && c.sex === "f" && s.year - c.y >= 11)) {
    opt("娘を入内させる", "天皇の外戚を狙う", 6 * k, (st) => {
      st.flags.nyudai = 1;
      if (R() < (st.flags.dEdu ? 0.42 : 0.3)) { st.gaiseki = true; adj(st, { en: 40 }); st.rank = Math.min(st.rank + 2, 18); return ["娘が入内し、皇子を産みました。あなたは次の天皇の外祖父です。摂関政治の完成です。"]; }
      return ["娘が入内しましたが、皇子は生まれませんでした。ライバルの娘が産みました。"];
    });
  }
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
  const rl = o.k === "rise" ? riseWord(s) : undefined;
  const lines = o.apply(s) || [];
  // 文の代わりに { t, k, src } を返すと、その行だけ見出し（昇進など）を変えられる
  const logs = lines.map(t => typeof t === "object" ? { age: s.age, year: s.year, t: t.t, k: t.k || o.k || "choice", rl: t.k === "rise" ? riseWord(s) : rl, src: t.src } : { age: s.age, year: s.year, t, k: o.k || "choice", rl });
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
  if (!m) {
    return branch(s, "裳着（もぎ）", "数えで" + (s.age + 1) + "。成人の儀式・裳着を迎え、大人の女性として扱われるようになりました。この先をどう生きますか。", [
      { label: "宮仕えを目指す", desc: "女房として出仕する道。縁と才が物を言う", apply: (st) => { st.flags.genpuku = 1; st.flags.wantNyobo = 1; adj(st, { en: 5 }); return ["裳着を済ませ、宮仕えの準備を始めました。"]; } },
      { label: "良い婿を待つ", desc: "家で通ってくる男を待つ。結婚しやすい", fam: true, apply: (st) => { st.flags.genpuku = 1; st.flags.wantMarry = 1; return ["裳着を済ませました。家の者たちが婿選びを始めました。本人の意見は、あまり聞かれません。"]; } },
      ...(s.st === "kugyo" ? [{ label: "入内（天皇に嫁ぐ）を目指す", desc: "大当たりなら国母。たいていは後宮の権力争い", apply: (st) => {
        st.flags.genpuku = 1;
        if (R() < 0.35) {
          st.married = true; st.spouseAlive = true; st.marriages++; st.flags.kisaki = 1;
          if (R() < 0.15) { st.kokumo = true; adj(st, { en: 40 }); return ["入内し、皇子を産みました。その子が即位し、あなたは国母（天皇の母）になりました。"]; }
          adj(st, { en: 15 }); return ["入内し、女御となりました。后に立てられるか、皇子を産んで国母になれるかは、これからです。"];
        }
        adj(st, { en: -5 }); return ["入内の話は、もっと有力な家の姫に持っていかれました。"];
      } }] : []),
      ...careerOpts(s, "ichinin").map(x => careerToOpt(x, s, "ichinin")).map(o => Object.assign(o, { apply: ((ap) => (st) => { st.flags.genpuku = 1; return ap(st); })(o.apply) }))
    ]);
  }
  const start = s.st === "kugyo" ? 9 : (s.st === "kizoku" ? 3 : 0);
  const opts = s.st === "kanjin" ? [
    { label: "官司の下役として出仕する", desc: "無位から。六位以下の子に蔭位はない", fam: true, apply: (st) => { st.flags.genpuku = 1; st.rank = 0; return ["元服し、役所の下役として出仕しました。父は六位なので、蔭位（親の位による叙位）はありません。位は自分でつかむしかありません。"]; } }
  ] : [
    { label: "蔭位（おんい）で出仕する", desc: "親の位のおかげで最初から位がもらえる", fam: true, apply: (st) => { st.flags.genpuku = 1; st.rank = start; return ["元服し、父の位のおかげで" + RANKS[st.rank] + "を授かりました（蔭位の制。" + (st.st === "kugyo" ? "一位の嫡子は従五位下" : "五位の嫡子は従八位上") + "）。実力は特に問われませんでした。"]; } }
  ];
  // 大学寮・滝口・受領の郎等・出家（docs/ie.md 10）
  for (const o of careerOpts(s, "ichinin").map(x => careerToOpt(x, s, "ichinin"))) { const ap = o.apply; o.apply = (st) => { st.flags.genpuku = 1; return ap(st); }; opts.push(o); }
  return branch(s, "元服", "数えで" + (s.age + 1) + "。元服の儀を迎え、冠をかぶりました。どの道で身を立てますか。", opts, "『養老令』選叙令（蔭位の規定）");
}

function chComing(s) {
  const o = [famOpt(s, "ichinin")].concat(pickCareer(careerOpts(s, "ichinin"), 4).map(x => careerToOpt(x, s, "ichinin")));
  return branch(s, "人生の分岐点", "数えで" + (s.age + 1) + "。一人前とみなされる年になりました。" + michiText(kuniOf(s)) + "この先、どう生きますか。", o, kuniOf(s) ? KUNI_SRC : undefined);
}

// 豪族の子の一人前：郡司の家の子弟は国学・健児、娘は采女などの道がある
function chComingGozoku(s) {
  const gunji = s.tier && s.tier.id === "gunji" && s.st === s.birthStatus;
  const o = [famOpt(s, "ichinin")].concat(pickCareer(careerOpts(s, "ichinin"), 4).map(x => careerToOpt(x, s, "ichinin")));
  return branch(s, "人生の分岐点 ― 豪族の子", "数えで" + (s.age + 1) + "。" + (gunji ? "郡司の家" : "富豪の家") + "の子として、この先の道を決める年になりました。", o,
    gunji ? "Wikipedia「郡司」（子弟を国学に進め、健児にする特権）／「健児」（792年）／「采女」（郡少領以上の姉妹か娘）" : undefined);
}
// 京の庶民・下人・俘囚・傀儡子・武士・浮浪人の子の一人前
function chIchinin(s) {
  const o = [famOpt(s, "ichinin")].concat(pickCareer(careerOpts(s, "ichinin"), 4).map(x => careerToOpt(x, s, "ichinin")));
  const lead = { kyomin: "都で生まれ育った子として、身の振り方を決める年です。", genin: "下人の子も、一人前の働き手として数えられる年です。選べる道は、多くありません。", fushu: "俘囚の子として、この先どこで、どう生きるかを考える年です。", kugutsu: "一座の子として、芸を身につけるか、別の道を探すかを決める年です。", bushi: "弓と馬を手にする年です。", furo: "流れ者の子として、どこに根を下ろすかを考える年です。" }[s.st] || "";
  return branch(s, "人生の分岐点 ― 一人前", "数えで" + (s.age + 1) + "。一人前とみなされる年になりました。" + lead + "この先、どう生きますか。", o);
}

/* ---------------- 家業と、ほかの職への道（docs/ie.md 10） ---------------- */
// どの生まれにも、一人前の分岐で「家業を継ぐ」のほかに、その時代・身分で実際にありえた道を2〜4つ出す。
// 同じ道は、一生の途中の転機（mode "mid"：hook のある道だけ）と、一人前を過ぎてから家を継いだときの一度の選択（mode "heir"）にも使う。
// 身分が変わるときは、立場の段（riseInfo）と過ごし方（plansFor）が新しい身分のものに切り替わるように、既存の関数（shukke・becomeRodo など）で変える
const SRC_SHINSARU = "藤原明衡『新猿楽記』（Wikipedia「新猿楽記」：11世紀半ばの京の一家の婿や子に、鍛冶・鋳物師、大工、指物師、絵師、仏師、馬借・車借、商人、巫女、遊女、天下第一の武者、国主の従者、学生、陰陽師などを書き分ける）";
const SRC_RODO = "Wikipedia「郎党」（出自は様々で、下人・所従から昇格した者もいれば、百姓身分でありながら在地武士と主従関係を結んで郎党となった者もいた）";
const SRC_ZURYO = "Wikipedia「受領」（受領の子弟や従者が任国に赴いて受領を補佐し、目代などの地位を得る者もいた。「受領郎等」と呼ばれる。藤原純友もその一人とみられる）";
const SRC_MIKO = "Wikipedia「巫女」（神楽を舞い、祈祷・占い・神託・口寄せを担った）／『新猿楽記』（四の御許は巫女で、卜占・神遊・寄弦・口寄の名人として、貴賤を問わず人が訪れた）";
// 一人前の分岐が来る年（満の年齢）。貴族・官人は元服・裳着（数え13）、豪族は数え15、農民・漁民は数え16、ほかは数え15
function ichininAge(st) { return ["kouzoku", "kugyo", "kizoku", "kanjin"].includes(st) ? 12 : (st === "nomin" || st === "gyomin") ? 15 : 14; }
// 過ごし方を、選べるようになりしだい切り替える（一人前の分岐は、まだ子どもの過ごし方の年に来ることがある）
function setPlanSoon(s, id) {
  const p = plansFor(s).find(x => x.id === id);
  if (p) { s.plan = p; s.planAge = s.age; s.flags.wantPlan = null; } else s.flags.wantPlan = id;
}
function applyWantPlan(s) {
  if (!s.flags.wantPlan) return;
  const p = plansFor(s).find(x => x.id === s.flags.wantPlan);
  if (p) { s.plan = p; s.planAge = s.age; s.flags.wantPlan = null; }
  else if (s.age >= 16) s.flags.wantPlan = null; // その身分ではもう選べない
}
// 家業（その家の暮らし）を一言で
function famWord(s) {
  const m = s.sex === "m", t = s.tier && s.st === s.birthStatus ? s.tier.id : null;
  switch (s.st) {
    case "nomin": return s.flags.tato ? "田堵として田を請け負う" : "村で田を耕す";
    case "gyomin": return m ? "浜で漁をする" : "浜で磯の仕事をする";
    case "kyomin": return t === "ichi" || s.flags.kIchi ? "市で商いをする" : s.flags.kShoku ? "職人として働く" : t === "poor" ? "その日の仕事を探して暮らす" : "屋敷や役所の雑役で暮らす";
    case "gozoku": return "家と田を差配する";
    case "genin": return "主人のもとで働く";
    case "fushu": return "狩りと国の稲で暮らす";
    case "kugutsu": return m ? "一座で曲芸と人形の芸をする" : "一座で今様を歌う";
    case "bushi": return s.flags.rodo ? "主人に仕える郎党" : "弓馬の道";
    case "furo": return "流れ者の暮らし";
    case "kanjin": return m ? "官司に出仕する" : "家で暮らす";
    case "kizoku": case "kugyo": return m ? "出仕して家の位を守る" : "家で暮らす";
    case "kouzoku": return m ? "親王として朝廷に連なる" : "内親王として暮らす";
    default: return "今の暮らし";
  }
}
// 「家業を継ぐ」の選択肢（一人前の分岐と、家督のあとの選択）
function famOpt(s, mode) {
  const heir = mode === "heir", st = s.st, w = famWord(s);
  const txt = {
    nomin: "村に残ることにしました。生まれた場所で生き、たぶん生まれた場所で死にます。",
    gyomin: "浜に残ることにしました。潮の匂いのするところで生き、たぶん同じところで死にます。",
    gozoku: "家に残り、父について郡や田のことを学ぶことにしました。",
    genin: "主人のもとで働き続けることにしました。選んだ、というほどのことでもありません。",
    kugutsu: "一座に残り、芸で生きていくことにしました。",
    kyomin: "親と同じく、" + w + "ことにしました。都の暮らしは、昨日と同じように続きます。",
    fushu: "親と同じく、狩りをし、国の稲を受けて暮らしていくことにしました。",
    bushi: s.flags.rodo ? "主人に仕え続けることにしました。" : "弓と馬を手に、親と同じ兵として生きていくことにしました。",
    furo: "このまま、土地から土地へ流れて暮らすことにしました。"
  }[st] || "親と同じ道を行くことにしました。";
  return { label: (heir ? "家業を続ける（" : "家業を継ぐ（") + w + "）", desc: heir ? "家も暮らしも、先代のまま" : "家を継ぎ、親と同じ暮らしを続ける", fam: true,
    apply: (x) => { x.flags.coming = 1; if (st === "gozoku" && !heir) adj(x, { en: 3 }); return [heir ? "家業を、そのまま続けることにしました。先代の得意先も、先代の借りも、そのままです。" : txt]; } };
}
// 道の一覧（その年・地域・身分・性別・年齢で絞る）。x.max：その道を選べるいちばん上の年齢（満）。x.hook：一生の途中で話が来るときの文
function careerOpts(s, mode) {
  const m = s.sex === "m", y = s.year, st = s.st, f = s.flags, o = [];
  const add = (x) => o.push(x);
  const sk = (shido, extra) => Object.assign({ id: "shukke", w: 0.6, label: shido ? "出家する（私度僧）" : (m ? "寺に入り、僧として身を立てる" : "髪を下ろし、尼になる"), desc: shido ? "勝手に頭を剃る。税は逃れられる。朝廷は禁止している" : "得度して仏門に入る。俗世の身分は手放す", apply: (x) => shukke(x, shido) }, shido ? { risky: 1, fail: 0.12, failT: "頭を剃ったところを国司の役人に見咎められました。私度は禁じられています。元の暮らしに戻されました。", src: SRC_SHIDO } : { fee: 1.5, noBack: 1, src: SRC_TOKUDO }, extra || {});
  const rodo = (label, hook, extra) => Object.assign({ id: "rodo", fee: 1, fail: 0.2, failT: "館での弓馬の試しで、見込みなしと帰されました。", label, desc: "弓と馬の世界へ。戦があれば真っ先に危ない", max: 40, hook, src: SRC_RODO, apply: (x) => { becomeRodo(x); return ["館に入り、郎党として仕えることになりました。主人の戦は、あなたの戦です。"]; } }, extra || {});
  const miko = () => ({ id: "miko", fee: 0.8, fail: 0.15, failT: "社の神主に、神楽の筋がないと言われ、帰されました。", label: "巫女として社に仕える（神楽・占い・口寄せ）", desc: "徳↑ 縁↑ 新しい過ごし方「巫女の務め」", max: 30, hook: "近くの社で、神楽を舞う若い巫女を探しているそうです。", src: SRC_MIKO,
    apply: (x) => { x.flags.miko = 1; adj(x, { toku: 3, en: 2 }); setPlanSoon(x, "p_miko"); return ["社に入り、巫女として仕えることになりました。神楽を舞い、頼まれれば占いも、死んだ人の言葉の取り次ぎもします。"]; } });
  const zuryo = (extra) => Object.assign({ id: "zuryo", fee: 1, fail: 0.2, failT: "国司は、別の者を郎等に選びました。付け届けは戻ってきません。", label: "国司（受領）の郎等となり、任国の務めを手伝う", desc: "縁↑↑ 財↑ 国衙の仕事を覚える", max: 45, hook: "新しく任国へ下る国司（受領）が、腕と才覚のある郎等を求めています。", src: SRC_ZURYO,
    apply: (x) => { x.flags.zuryoRodo = 1; adj(x, { en: 5, sai: 2 }); x.wealth += 1 * sc(x); if (x.st === "kanjin" && x.year >= 950) setPlanSoon(x, "k_mokudai"); if (x.st === "gozoku" && x.year >= 950) setPlanSoon(x, "z_zai"); return ["国司の郎等になりました。徴税の帳簿を預かり、郡司や田堵と掛け合います。国司が替われば、あなたの立場も替わります。"]; } }, extra || {});
  const upKyo = { id: "upkyo", risky: 1, label: "村を抜け出して都へ出る（浮浪）", desc: "戸籍を捨てる。道中は危うく、連れ戻されることも", max: 40, w: 0.8, hook: "都へ出れば何とかなる、と言う者が村にいます。", src: "Wikipedia「浮浪」（本貫から離脱した者は浮浪人とされ、浮浪人帳で把握された。畿内・陸奥出羽の者は一貫して本貫に送り返された）／「過所」",
    apply: (x) => {
      const k = kuniOf(x), up = k ? k.up : 15;
      addRisk(x, 0.008 + up * 0.0012, "都へ向かう道中の行き倒れ", up >= 20 ? "食べ物が尽きたのは、都まであと数日のところでした。" : "都の灯りが見えるところまでは、来ていました。");
      // 畿内・陸奥出羽の浮浪人は、一貫して本貫へ送り返された
      if (x.year < 950 && R() < ((x.birthRegion === "kinai" || x.birthRegion === "michinoku") ? 0.55 : 0.35)) { adj(x, { en: -4, hp: -5 }); return ["関で通行証（過所）を問われ、本貫の村へ送り返されました。村の者の目が、冷たくなりました。"]; }
      x.st = "kyomin"; x.region = "kyo"; x.flags.furoKyo = 1; x.wealth = Math.min(x.wealth, 0.5); adj(x, { en: -3 });
      return [x.year < 950 ? "村を抜け出し、都へ出ました。戸籍の上では「浮浪」です。都の片隅で、その日の仕事を探します。" : "村を抜け出し、都へ出ました。思っていたより、道に死体が多い街でした。"];
    } };
  if (st === "nomin" || st === "gyomin") {
    if (m && y < 950) add({ id: "shicho", duty: 1, label: "仕丁として都の役所で働く", desc: "里から選ばれて三年、都で働く。暮らしの費えは里が負担", max: 35, hook: "里から仕丁を二人出せと、国府から言ってきました。", src: "Wikipedia「仕丁」（1里ごとに2名の正丁を3年間徴集し、在京の官庁に配置。生活費は里が負担）",
      apply: (x) => { x.st = "kyomin"; x.region = "kyo"; x.flags.shicho = 3; adj(x, { en: 2 }); return ["里から選ばれ、仕丁として都の役所で働くことになりました。三年の務めです。暮らしの費えは、故郷の里が負担します。"]; } });
    if (!m && (s.en >= 14 || (s.tier && (s.tier.id === "fugo" || s.tier.id === "fune")) || f.kinKyo)) add({ id: "gesaku", fee: 0.5, fail: 0.15, failT: "屋敷の気風に合わず、ひと月で暇を出されました。", label: "伝手をたどり、都の貴族の家に下働きとして仕える", desc: "縁があってこそ。故郷には、たやすく戻れない", max: 35, hook: "都の貴族の家で下働きを探していると、親類が知らせてきました。",
      apply: (x) => { x.st = "kyomin"; x.region = "kyo"; x.wealth = Math.min(x.wealth, 1); adj(x, { en: 3 }); setPlanSoon(x, "p_yashiki"); return ["親類の伝手をたどり、都の貴族の家に下働きとして入りました。御簾の内側を見ることは、一度もありませんでした。"]; } });
    add(upKyo);
    add(sk(true));
    if (m) add({ id: "eji", duty: 1, label: "衛士として都へ上る", desc: "国から選ばれ、宮城の門を守る。数年で帰れるはず", max: 35, hook: "国府から、衛士として都へ上る者を選ぶと知らせが来ました。", apply: (x) => { becomeEji(x); return ["衛士として都へ上ることになりました。夜は宮門で篝火を焚き、昼は門を守ります。"]; } });
    if (m && y >= 900) add(rodo("近くの武士の郎党になる", "近くの兵（つわもの）の館で、郎党を求めているそうです。"));
    if (st === "nomin" && m && y >= 900 && !f.tato) add({ id: "tato", fee: 3.5, loan: 1, risky: 1, label: "田堵として、国衙や荘園の田を請け負う", desc: "当たれば大きく、凶作なら借りが残る", min: 15, hook: "国衙の田を請け負う者を探していると、郡の刀禰が言っています。", src: "Wikipedia「田堵」（9〜10世紀ごろ、律令制の解体が進むなかで田地の耕作と納税を請け負う立場にあった）",
      apply: (x) => { x.flags.tato = 1; return ["国衙の田を請け負い、田堵になりました。人を雇い、種籾を用意します。当たれば大きく、外れれば借金です。"]; } });
    if (st === "gyomin" && !m && !f.hisagime) add({ id: "hisagime", fee: 0.5, loan: 1, label: "干物と塩を背負い、内陸の村や市へ売り歩く（販女）", desc: "財↑↑ 縁↑ 体↓ 新しい過ごし方", max: 40, hook: "浜の女たちが、干物を売り歩く仲間を探しています。", src: "Wikipedia「物売り」（行商する女性を総称して、販女・鬻女・販婦と称した）",
      apply: (x) => { x.flags.hisagime = 1; setPlanSoon(x, "p_hisagu"); return ["干物と塩を背負い、内陸の村や市へ売り歩く販女（ひさぎめ）になりました。"]; } });
  } else if (st === "kyomin") {
    if (m && !f.kShoku && !(s.plan && s.plan.id === "p_shoku")) add({ id: "deshi", normal: 1, fee: 1.5, fail: 0.2, failT: "親方に、筋がないと言われました。ふいごを吹くだけの日々は、そこで終わりました。", label: "職人に弟子入りする（鍛冶・大工・指物など）", desc: "才↑ 腕が上がれば独り立ちして職人に", max: 25, hook: "近所の鍛冶の親方が、手の器用な見習いを探しています。", src: SRC_SHINSARU,
      apply: (x) => { x.flags.deshi = 1; adj(x, { sai: 3 }); setPlanSoon(x, "p_shoku"); return ["職人の親方に弟子入りしました。はじめの数年は、炭を運び、ふいごを吹くばかりです。"]; } });
    add({ id: "hoko", normal: 1, fee: 0.5, fail: 0.2, failT: "屋敷の家司に、気が利かないと言われ、暇を出されました。", label: m ? "貴族の屋敷に奉公する（牛飼童・雑色）" : "貴族の屋敷に奉公する（下仕え）", desc: "縁↑ 財↑ 主人の用で忙しい", max: 40, hook: "ある貴族の屋敷で、" + (m ? "牛車の牛を引く者" : "下仕えの女") + "を探しているそうです。", src: "Wikipedia「牛車」（牛車の牛を引く牛飼童と、車の両脇につく車副が従った）",
      apply: (x) => { adj(x, { en: 3 }); setPlanSoon(x, "p_yashiki"); return [m ? "ある貴族の屋敷に奉公することになりました。まずは、牛車の牛の世話からです。" : "ある貴族の屋敷に、下仕えとして奉公することになりました。"]; } });
    if (!(s.tier && s.tier.id === "ichi" && s.birthStatus === "kyomin") && !f.kIchi) add({ id: "ichi", fee: 2, loan: 1, fail: 0.2, failT: "仕入れた品が売れ残り、ひと月で店をたたみました。", label: "東西の市で商いを始める", desc: "財が大きく増えたり減ったり。財が貯まれば市籍に", hook: "東の市で店をたたむ者がいて、売り場の一角が空くそうです。", src: "Wikipedia「平安京」（東西市。市人は市司が作る市人籍帳に登録された商業専従者で、市籍人とも呼ばれた）",
      apply: (x) => { setPlanSoon(x, "p_ichi"); return ["東西の市で、商いを始めました。売るものは、まだ少ししかありません。"]; } });
    if (m && y >= 900) add(rodo("京の武者の館に入り、郎党になる", "京の武者の館で、腕っぷしの強い若い者を求めているそうです。", { src: SRC_RODO + "／『新猿楽記』（中君の夫・勲藤次は「天下第一の武者」）" }));
    if (!m) add(miko());
    if (!m) add({ id: "kugutsu", noBack: 1, label: y >= 1130 ? "白拍子に弟子入りし、舞と今様を習う" : "傀儡子の一座に加わり、今様を歌う", desc: "芸で生きる。宿から宿への、戸籍の外の暮らし", max: 25, w: 0.7, src: y >= 1130 ? "Wikipedia「白拍子」（『平家物語』は、鳥羽院の時代に島の千歳・和歌の前が舞いだしたのが起こりとする）" : "Wikipedia「傀儡子」（大江匡房『傀儡子記』。傀儡女は歌を主業とした）",
      apply: (x) => { x.st = "kugutsu"; x.region = "kinai"; if (x.year >= 1130) x.flags.shira = 1; adj(x, { en: -2, sai: 2 }); return [x.year >= 1130 ? "白拍子の女に弟子入りしました。水干に烏帽子をつけて舞い、今様を歌います。" : "宿から宿へ渡る傀儡子の一座に加わりました。都の暮らしとは、今日でお別れです。"]; } });
    add(sk(true));
  } else if (st === "gozoku") {
    const gunji = s.tier && s.tier.id === "gunji" && s.st === s.birthStatus;
    if (mode === "ichinin" && gunji && m && y < 950) add({ id: "kokugaku", fee: 0.2, src: "Wikipedia「束脩」（『学令』では、大学・国学に入学する学生は、師に布一端と飲食物を束脩として納めた）", label: "国府の学校（国学）で学ぶ", desc: "才↑↑", apply: (x) => { adj(x, { sai: 12 }); return ["国府の国学に入り、経書と算術を学びました。郡司の子弟の特権です。"]; } });
    if (mode === "ichinin" && gunji && m && y >= 792 && y < 950) add({ id: "kondei", duty: 1, label: "健児として国府を守る", desc: "体↑ 縁↑", apply: (x) => { adj(x, { hp: 5, en: 5 }); return ["健児に選ばれ、弓と馬で国府を守ることになりました。792年に軍団が廃されてから、国の守りは郡司の子弟の健児が担っています。"]; } });
    if (gunji && !m && y < 870) add({ id: "uneme", duty: 1, label: "采女として都へ上り、宮中に仕える", desc: "縁↑↑ 才↑ 京に暮らす", max: 25, apply: (x) => { x.flags.uneme = 1; x.region = "kyo"; adj(x, { en: 10, sai: 4 }); return ["郡司の娘として采女に選ばれ、都に上りました。天皇の食膳を整えるのが務めです。"]; } });
    if (m && y >= 900) add({ id: "hei", fee: 2.5, risky: 1, label: "兵（つわもの）の道を選ぶ", desc: "一族を率いて武士になる", max: 40, hook: "国の兵たちが、あなたの弓の腕を見込んで、仲間に加われと誘っています。", src: "Wikipedia「郎党」（平安時代中期、田地経営者としての側面をもつ武士が、国衙の軍事動員に応じて「国内武士」として認知された）",
      apply: (x) => { x.st = "bushi"; adj(x, { hp: 4, en: 4 }); return ["弓と馬を手に、武士として生きることにしました。"]; } });
    if (m && y >= 900) add(zuryo());
    if (m && y < 950) add({ id: "oushin", fee: 1.5, fail: 0.15, failT: "王臣家の家司に、付け届けが足りないと言われました。話は立ち消えです。", label: "院宮王臣家（皇族・貴族の家）の資人として仕える", desc: "縁↑↑ 権門の後ろ盾で、国司の取り立てをかわせることも", max: 40, hook: "京の王臣家の使いが、家人になって仕える者を探しに来ています。", src: "Wikipedia「院宮王臣家」（下級官人を家人化し、有力農民を保護して私有地の集積を進めた。王臣家の帳内・資人には、地方で官人身分を得た者が任用される場合もあった）",
      apply: (x) => { x.flags.oushin = 1; adj(x, { en: 6 }); setPlanSoon(x, "z_kyo"); return ["京の王臣家の資人として仕えることになりました。年に一度は上京して、主家に挨拶と付け届けをします。"]; } });
    if (!m) add(miko());
    add(sk(false));
  } else if (st === "genin") {
    const mt = geninMaster(s);
    if (m && y >= 900 && mt !== "tera") add({ id: "rodo", risky: 1, label: "主人の供で弓と馬を覚え、郎党に取り立ててもらう", desc: "うまくいけば郎党に。主人しだい", max: 35, hook: "主人が、戦の供に連れていく者を選んでいます。", src: SRC_RODO + "／Wikipedia「下人」（耕作・雑務・馬引きのほか、合戦にも駆り出された）",
      apply: (x) => { if (R() < 0.6) { becomeRodo(x); adj(x, { en: 4 }); return ["主人の供で弓と馬を覚え、郎党に取り立てられました。下人から、弓を持つ側になりました。"]; } x.flags.goboe = (x.flags.goboe || 0) + 4; return ["主人の供で弓と馬を覚えましたが、取り立ての話はまだありません。主人は、あなたの名を覚えたようです。"]; } });
    add({ id: "nige", risky: 1, label: "隙を見て逃げ、よその土地で暮らす", desc: "成功すれば浮浪人。失敗すれば…", max: 40,
      apply: (x) => { if (R() < 0.6) { x.st = "furo"; x.region = pick(["kinai", "togoku", "saigoku", "kyushu", "michinoku"].filter(r => r !== x.region)); return ["逃げ切りました。" + REGION[x.region] + "で、名前を変えて暮らし始めました。"]; } adj(x, { hp: -15 }); addRisk(x, 0.08, "逃亡に失敗して", "連れ戻され、ひどく打たれました。"); return ["捕まりました。"]; } });
    if (!m) add({ id: "kugutsu", risky: 1, label: "通りかかった傀儡子の一座に紛れ込む", desc: "戸籍に縛られない暮らしへ。見つかれば連れ戻される", max: 30, src: "Wikipedia「傀儡子」（過重な課役に耐えかねて逃亡した農民がその起こりだとする説もある）",
      apply: (x) => { if (R() < 0.6) { x.st = "kugutsu"; x.wealth = 0; return ["通りかかった傀儡子の一座に紛れ込みました。今日から、宿から宿への暮らしです。"]; } adj(x, { hp: -8 }); return ["一座に紛れ込もうとしましたが、主人の追っ手に見つかり、連れ戻されました。"]; } });
    add({ id: "kaiho", risky: 1, label: "主人に願い出て、良民にしてもらう", desc: "主人の温情しだい。断られれば、にらまれる", w: 0.8,
      apply: (x) => { if (R() < 0.15 + x.en / 250) { x.st = "nomin"; x.wealth = 0; adj(x, { en: 3 }); return ["主人が、願いを聞き入れました。今日からは、税を払う側です。"]; } adj(x, { en: -3 }); return ["主人は、黙って首を横に振りました。翌日から、仕事が少し増えました。"]; } });
  } else if (st === "fushu") {
    add({ id: "henko", fee: 1, loan: 1, label: "田を開き、公民として戸籍に入る", desc: "俘囚の扱いを離れ、百姓として暮らす", max: 45, hook: "国司が、田を開いて公民として暮らす俘囚には、稲と農具を貸すと言っています。", src: "Wikipedia「俘囚」（移配には、故地から切り離して公民意識を持たせ、和人へ同化させるねらいもあった）",
      apply: (x) => { x.st = "nomin"; x.flags.henko = 1; adj(x, { sai: 2, en: -1 }); return ["田を開き、公民として戸籍に入りました。庸と調もかかるようになります。隣の百姓たちは、まだあなたを俘囚と呼びます。"]; } });
    if (m && s.region !== "michinoku" && y < 897) add({ id: "fhei", duty: 1, label: "国府の兵として、動員に応じる", desc: "体↑ 縁↑ 戦があれば危うい", max: 40, hook: "国府が、弓馬に長けた俘囚を兵として集めています。", src: "Wikipedia「俘囚」（移配俘囚は国衙軍制の主要な軍事力とされ、870年の貞観の入寇では、弓馬に優れた俘囚が動員された。897年に移配俘囚は奥羽へ還住）",
      apply: (x) => { x.flags.fHei = 1; adj(x, { hp: 3, en: 4 }); setPlanSoon(x, "h_bu"); addRisk(x, 0.01, "国府の兵としての務めで", "海の向こうの賊を見張る浜でした。"); return ["国府の兵として動員に応じました。弓と馬の腕は、ここでは重宝されます。"]; } });
    if (m && s.region === "michinoku" && y >= 1030) { const lord = y < 1062 ? "安倍氏" : y < 1087 ? "清原氏" : "奥州藤原氏"; add(rodo(lord + "の郎党になる", lord + "が、弓馬の腕の立つ若い者を集めています。", { src: (y < 1062 ? "Wikipedia「安倍氏 (奥州)」（俘囚長とされ、奥六郡に勢力を広げた）" : y < 1087 ? "Wikipedia「出羽清原氏」（前九年の役の勝利後、鎮守府将軍に任じられた）" : "Wikipedia「奥州藤原氏」（1087年から1189年まで陸奥・出羽を支配した）") + "／" + SRC_RODO })); }
    add(sk(true));
  } else if (st === "kugutsu") {
    if (!m && y >= 1130 && !f.shira) add({ id: "shira", fee: 1, fail: 0.2, failT: "師の白拍子に、舞の筋がないと言われました。", label: "白拍子の舞を習う", desc: "才↑ 縁↑ 貴人の屋敷に呼ばれやすい", max: 30, src: "Wikipedia「白拍子」（『平家物語』は、鳥羽院の時代に島の千歳・和歌の前が舞いだしたのが起こりとする）",
      apply: (x) => { x.flags.shira = 1; adj(x, { sai: 4, en: 3 }); return ["白拍子の舞を習いました。水干に烏帽子、男の装束で舞います。"]; } });
    if (!m) add(s.region !== "kinai" ? { id: "eguchi", fee: 0.5, label: "江口・神崎へ移り、舟の遊女になる", desc: "淀川の河口の港町で、舟の旅人を迎える", max: 35, src: "Wikipedia「遊女」（『栄花物語』に「えぐちという所になりて、あそびども」。大江匡房『遊女記』）", apply: (x) => { x.region = "kinai"; adj(x, { en: 2 }); return ["一座を離れ、淀川の河口の江口に移りました。舟を漕ぎ寄せて、旅人に歌を聞かせます。"]; } }
      : { id: "tokaido", fee: 0.5, label: "東海道の宿を渡る一座に加わる", desc: "美濃・参河・遠江の宿を渡り歩く", max: 35, src: "Wikipedia「傀儡子」（大江匡房『傀儡子記』）", apply: (x) => { x.region = "togoku"; adj(x, { en: 1 }); return ["江口を離れ、東海道の宿を渡る一座に加わりました。"]; } });
    if (!f.jisha) add({ id: "jisha", fail: 0.2, failT: "普請の祝いの芸には、別の一座が選ばれました。", label: "寺社に抱えられ、祭礼や普請の芸をつとめる", desc: "財↑ 縁↑ 徳↑ 新しい過ごし方", max: 45, hook: "大きな寺の普請の祝いに、芸をつとめる者を探しているそうです。", src: "Wikipedia「傀儡子」（一部は寺社普請の一環として寺社に抱えられ、そこから公家や武家に庇護される者も出た）",
      apply: (x) => { x.flags.jisha = 1; adj(x, { en: 2, toku: 1 }); setPlanSoon(x, "q_jisha"); return ["寺社に抱えられることになりました。祭礼や普請の祝いで、芸をつとめます。"]; } });
    if (m && y >= 900) add(rodo("一座を離れ、武士の郎党になる", "宿で芸を見た兵が、あなたの弓の腕に目を留めました。", { src: SRC_RODO + "／Wikipedia「傀儡子」（『傀儡子記』は、傀儡子は皆弓や馬ができて狩猟をすると記す）" }));
    add(sk(true));
  } else if (st === "bushi") {
    if (f.rodo) {
      add({ id: "kinou", duty: 1, label: "郎党をやめ、村に戻って田を耕す", desc: "戦からは遠ざかる", apply: (x) => { x.st = "nomin"; x.flags.rodo = 0; return ["主人に暇を乞い、村に戻って田を耕すことにしました。弓は、納屋の梁に掛けました。"]; } });
    } else {
      if (y >= 900) add({ id: "kyosamurai", fee: 1.5, fail: 0.2, failT: "権門の侍所に空きはありませんでした。上京の費えだけがかかりました。", label: "京に上り、権門に侍として仕える", desc: "縁↑↑ 財↓ 都の顔つなぎ", max: 40, hook: "京の権門が、腕の立つ兵を侍として召し抱えたいと言っています。", src: "Wikipedia「侍」（元来は有力貴族や諸大夫に仕え、身辺警護や盗賊の捕縛などにあたった者）",
        apply: (x) => { x.flags.kyoSamurai = 1; adj(x, { en: 4 }); setPlanSoon(x, "b_kyo"); return ["京に上り、権門の侍として仕えることになりました。主家の屋敷の警固と、使い走りの日々です。"]; } });
      if (y >= 890) add({ id: "takiguchi", fee: 1, fail: 0.2, failT: "滝口の試しで、弓の腕が及ばないとされました。", label: "蔵人所に属し、滝口の武士として内裏を守る", desc: "縁↑ 体↑ 都で暮らす", max: 30, src: "Wikipedia「滝口武者」（9世紀末、宇多天皇の寛平年中から蔵人所の下で内裏の警護にあたった）",
        apply: (x) => { x.flags.takiguchi = 1; adj(x, { en: 4, hp: 2 }); return ["滝口の武士として、内裏の清涼殿の庭を守ることになりました。"]; } });
      if (y >= 900) add(zuryo());
    }
    add(sk(false));
  } else if (st === "furo") {
    add({ id: "sakunin", fail: 0.2, failT: "荘園の預所に、よそ者は要らないと追い払われました。", label: "荘園に住み着き、田を請けて耕す（作人）", desc: "百姓として暮らす", max: 45, src: "Wikipedia「作人」（10世紀に地子を払って荘園の田を請作した田堵に始まる）",
      apply: (x) => { x.st = "nomin"; adj(x, { en: 2 }); return ["ある荘園に住み着き、田を請けて耕すことにしました。荘園の帳面には、新しい名が一つ増えました。"]; } });
    if (s.region !== "kyo") add(Object.assign({}, upKyo, { label: "都へ出る", desc: "京の庶民として暮らす。道中は危うい" }));
    if (m && y >= 900) add(rodo("武士の館に入り、郎党になる", "近くの兵の館で、郎党を求めているそうです。"));
    add(sk(true));
  } else if (["kanjin", "kizoku", "kugyo"].includes(st)) {
    if (m) {
      if (!f.daigaku && mode !== "mid") add({ id: "daigaku", fee: 0.4, failMid: 0.2, failT: "大学寮の講義についていけず、通うのをやめました。", label: "大学寮で学問の道へ", desc: st === "kanjin" ? "才↑↑ 文章生をめざす" : "位は低く始まるが才が伸び、出世しやすい", max: 30, src: "『養老令』学令（大学寮）／" + SRC_SHINSARU,
        apply: (x) => { x.flags.daigaku = 1; adj(x, { sai: 10 }); if (mode === "ichinin") { const start = x.st === "kugyo" ? 9 : x.st === "kizoku" ? 3 : 0; x.rank = Math.max(x.st === "kanjin" ? 0 : 1, start - 2); } if (x.st === "kanjin") setPlanSoon(x, "k_monjo"); return [mode === "ichinin" ? "元服し、大学寮で漢文と歴史を学び始めました。学問で出世した菅原道真のようになれるかもしれません。最後は左遷されましたが。" : "大学寮に入り直し、漢文と歴史を学ぶことにしました。"]; } });
      if (st === "kanjin" && y >= 890) add({ id: "takiguchi", fee: 0.5, fail: 0.15, failT: "滝口の試しで、弓の腕が及ばないとされました。", label: "武官として滝口に仕える", desc: "内裏を警護する武士。体を使う", max: 30, src: "Wikipedia「滝口武者」（9世紀末、宇多天皇の寛平年中から蔵人所の下で内裏の警護にあたった）",
        apply: (x) => { if (mode === "ichinin") x.rank = 1; x.flags.takiguchi = 1; adj(x, { hp: 5, en: 3 }); return ["蔵人所のもとで内裏を警護する「滝口の武士」に加わりました。"]; } });
      if (st === "kanjin" && y >= 950) add(zuryo({ hook: "知り合いの受領が、任国へ連れていく郎等を探しています。" }));
      add(sk(false, Object.assign({ max: mode === "heir" ? 99 : 45 }, st !== "kanjin" && y >= 958 ? { desc: "得度して仏門に入る。権門の子は、寺でも重んじられる", src: "Wikipedia「尋禅」（藤原師輔の十男。958年に良源の弟子となり、のち天台座主。権門の子息が宗教界で優遇される初例）" } : {})));
    } else {
      if (!f.nyobo && mode !== "ichinin") add({ id: "nyobo", label: st === "kugyo" ? "上臈女房として宮仕えに出る" : "女房として宮仕えに出る", desc: "縁↑↑ 才↑ 財↑", max: 40, src: "Wikipedia「女房」（平安時代中期以降、受領階級などの中級貴族の娘が出仕することが多かった）",
        apply: (x) => { x.flags.wantNyobo = 1; adj(x, { en: 4 }); setPlanSoon(x, "nf_nyobo"); return ["宮仕えに出る支度を始めました。"]; } });
      add(sk(false));
    }
  } else if (st === "kouzoku") {
    if (m && !f.shisei && y >= 814 && mode !== "ichinin") add({ id: "shisei", noBack: 1, label: "源の姓を賜り、臣下になる", desc: "官位を上げて公卿を目指せる", max: 40, src: "Wikipedia「臣籍降下」", apply: (x) => { x.flags.shisei = 1; x.rank = Math.max(x.rank, 12); return ["「源」の姓を賜り、臣下になりました。"]; } });
    if (mode !== "ichinin") add(sk(false));
  }
  if (mode === "mid" && !m && s.married && s.children.some(c => c.alive && s.year - c.y <= 1) && ["nomin", "gyomin", "kyomin", "kanjin", "gozoku"].includes(st))
    add({ id: "menoto", fail: 0.1, failT: "預かった若君が、はやり病で亡くなりました。乳母の役は、それで終わりました。", label: "貴族の家の乳母になる", desc: "縁↑↑ 財↑ 主家の子と、わが子のように結ばれる", hook: "ある貴族の家で、生まれたばかりの若君の乳母を探しているそうです。", w: 1.5, src: "Wikipedia「乳母」（皇族・貴族・武家や豊かな家では、母親に代わって乳を与える乳母を召し使った。乳母の子は乳母子と呼ばれ、格別な絆で結ばれた）",
      apply: (x) => { x.flags.menotoJob = 1; adj(x, { en: 6 }); x.wealth += 2 * sc(x); return ["貴族の家の乳母になりました。若君に乳を含ませ、わが子は、その乳母子として一緒に育ちます。"]; } });
  return o.filter(x => (x.max == null || s.age <= x.max) && (x.min == null || s.age >= x.min) && (mode !== "mid" || x.hook));
}
// 多すぎるときは、その年に話が来た道だけ（重みつきで4つまで）
function pickCareer(list, n) {
  if (list.length <= n) return list;
  const pool = list.slice(), out = [];
  while (out.length < n && pool.length) { const x = wpick(pool.map(o => ({ w: o.w || 1, o }))).o; out.push(x); pool.splice(pool.indexOf(x), 1); }
  return list.filter(x => out.includes(x)); // 元の並びのまま
}
// 職を変える道の出費と危うさ（釣り合いの調整）。x.fee：支度の財（身分の規模に掛ける）、x.loan：足りなければ借りて進める、
// x.fail：しくじる確率（x.failMid は一生の途中だけ）、x.risky：道そのものに危うさがある、x.noBack：後戻りできない、
// x.duty：徴発や務めで出費はない、x.normal：その身分で当たり前の道（一人前の分岐では出費もしくじりもない）。
// 一生の途中の転機は、一人前の分岐より重い（出費1.6倍、しくじり+1割）。家督のあとの道はその中ほど
const SRC_TOKUDO = "Wikipedia「得度」（官の許可を得て得度した者には度牒が発給され、課役を免除された）／「束脩」（入学・入門の際に弟子が師匠に納めた金銭や飲食物）";
const SRC_SHIDO = "Wikipedia「得度」（官の許可なく僧となる私度は、戸婚律や僧尼令で禁じられた）";
function careerCost(s, x, mode) {
  if (x.duty || (x.normal && mode === "ichinin")) return { fee: 0, fail: 0 };
  const mul = mode === "mid" ? 1.6 : mode === "heir" ? 1.3 : 1;
  const fee = Math.round((x.fee || 0) * sc(s) * mul * 10) / 10;
  let fail = x.fail || (mode !== "ichinin" ? x.failMid || 0 : 0);
  if (mode === "mid") fail = Math.max(0.1, fail + 0.1); else if (mode === "heir" && fail) fail += 0.05;
  return { fee, fail: Math.min(0.6, fail) };
}
function careerToOpt(x, s, mode) {
  const c = s ? careerCost(s, x, mode || "ichinin") : { fee: 0, fail: 0 }, notes = [];
  if (c.fee > 0) notes.push("財 " + fmtW(c.fee) + (x.loan ? "、足りなければ借りて" : ""));
  if (c.fail > 0 || x.risky) notes.push("しくじることもある");
  if (x.noBack) notes.push("後戻りはできない");
  const o = { label: x.label, desc: x.desc + (notes.length ? "（" + notes.join("・") + "）" : ""), src: x.src, career: x.id, apply: (st) => {
    st.flags.coming = 1;
    const pre = [];
    if (c.fee > 0) { st.wealth -= c.fee; if (st.wealth < 0) { st.flags.careerDebt = st.year; pre.push("支度に財 " + fmtW(c.fee) + " がかかりました。足りない分は借りました。"); } else pre.push("支度に財 " + fmtW(c.fee) + " がかかりました。"); }
    if (c.fail > 0 && R() < c.fail) { adj(st, { en: -2 }); st.flags.careerFail = (st.flags.careerFail || 0) + 1; return pre.concat([(x.failT || "話はまとまりませんでした。") + (c.fee > 0 ? "支度にかけた財は、戻ってきません。" : "") + "元の暮らしに戻ります。"]); }
    st.flags.career = x.id;
    return pre.concat(x.apply(st) || []);
  } };
  if (s && c.fee > 0 && !x.loan && s.wealth < c.fee) { o.disabled = true; o.reason = "財が足りない"; }
  return o;
}
// 一生の途中の転機：その年・地域・身分に合った話が一つ来る（受けるか、今のままか）
function chCareerChance(s) {
  const list = careerOpts(s, "mid");
  if (!list.length) return null;
  const x = wpick(list.map(o => ({ w: o.w || 1, o }))).o;
  return branch(s, "人生の分岐点 ― 転機", "数えで" + (s.age + 1) + "。" + x.hook + "今の暮らしを変えますか。", [
    careerToOpt(x, s, "mid"),
    { label: "今の暮らしを続ける", desc: "変えない", fam: true, apply: () => ["今の暮らしを続けることにしました。"] }
  ], x.src);
}
// 一人前を過ぎてから家を継いだとき、家督の画面のあとに一度だけ：家業を続けるか、家は守りつつ別の道に進むか
function chHeirCareer(s) {
  const list = pickCareer(careerOpts(s, "heir"), 4);
  if (!list.length) return null;
  return branch(s, "家督のあとで ― 家業と、ほかの道", "数えで" + (s.age + 1) + "。家を継ぎました。家業をそのまま続けますか。それとも、家は守りつつ、別の道に進みますか（家の綴りは続きます）。", [famOpt(s, "heir")].concat(list.map(x => careerToOpt(x, s, "heir"))));
}
function shukke(s, shido) {
  const wasNoble = isNoble(s);
  s.flags.shukkeFrom = s.st; s.flags.shukkeAge = s.age;
  s.st = "so"; s.juryo = 0; s.flags.nyobo = 0;
  if (shido) s.flags.shido = 1;
  adj(s, { toku: 15 });
  if (wasNoble) s.flags.nobleMonk = 1;
  // 若い男は沙弥から（受戒して宗を選ぶ）。年を重ねてからの出家や臨終出家は入道
  const young = !shido && s.sex === "m" && s.age < 40 && !s.flags.rinju;
  if (young) s.flags.shami = 1; else if (!shido && s.sex === "m") s.flags.nyudo = 1;
  const lines = [];
  if (shido) lines.push("頭を剃り、勝手に出家しました（私度僧）。三善清行は「天下の人民、三分の二は皆これ禿首の者なり」と朝廷に訴えていました。あなたはその一人です。");
  else lines.push(s.sex === "m" ? "髪を下ろし、出家しました。俗世の官位も財も、ひとまず手放しました。" : "髪を下ろし、尼になりました。");
  // 若くして僧になる男は、戒壇で授戒して正式な僧となる
  if (young) lines.push("まだ具足戒を受けていない見習いの僧、沙弥です。どこの戒壇で受戒し、何を学ぶかは、これから決めます。");
  return lines;
}

// 内親王の裳着。臣下の娘のような宮仕えはしない。多くは内親王のまま一生を終えた
function chMogiNaishinno(s) {
  const late = s.year >= 930;
  const opts = [
    { label: "内親王として、独り身のまま暮らす", desc: "多くの皇女の道。斎王に選ばれることも", fam: true, apply: (st) => { st.flags.genpuku = 1; st.flags.dokushin = 1; adj(st, { toku: 2 }); return ["裳着を済ませました。皇女の多くは、結婚せず、内親王の身位のまま一生を終えました。内親王の身位は一代限りで、子に受け継がれることはありません。"]; } },
    { label: "入内（帝の后となる）を待つ", desc: "皇女が后に立った例もある。皇子を産めば国母", apply: (st) => {
      st.flags.genpuku = 1;
      if (R() < 0.25) {
        st.married = true; st.spouseAlive = true; st.marriages++; st.flags.kisaki = 1;
        st.spouse = { nm: { call: "帝" } }; (st.spouses = st.spouses || []).push("帝");
        const ex = "皇女が后となった例には、朱雀天皇の皇女で冷泉天皇の皇后となった昌子内親王、三条天皇の皇女で後朱雀天皇の皇后となり、後三条天皇を産んだ禎子内親王がいます。";
        if (R() < 0.3) { st.kokumo = true; adj(st, { en: 40 }); return ["入内し、皇子を産みました。その子が即位し、あなたは国母（天皇の母）になりました。" + ex]; }
        adj(st, { en: 15 }); return ["入内し、后の一人となりました。" + ex];
      }
      adj(st, { en: -3 }); return ["入内の話は、立ち消えになりました。帝の後宮は、摂関家の娘たちで埋まっています。"];
    } },
    late
      ? { label: "臣下への降嫁も考える", desc: "結婚↑ 帝の勅許が要る", apply: (st) => { st.flags.genpuku = 1; st.flags.wantMarry = 1; return ["裳着を済ませました。律令では、内親王が嫁げるのは皇族の男性だけです。ただ、藤原師輔が醍醐天皇の皇女・勤子内親王を娶ってからは、勅許を得て臣下に嫁ぐ例も出てきました。"]; } }
      : { label: "皇族の男性との縁談を待つ", desc: "結婚↑ 律令では、相手は皇族に限られる", apply: (st) => { st.flags.genpuku = 1; st.flags.wantMarry = 1; return ["裳着を済ませました。律令（継嗣令）の定めでは、内親王を娶れるのは皇族の男性だけです。相手探しは、とても狭い世界の話です。"]; } },
    { label: "髪を下ろし、尼になる", desc: "徳↑↑ 仏の道に生きる", career: "shukke", apply: (st) => { st.flags.genpuku = 1; st.flags.career = "shukke"; return shukke(st, false); } }
  ];
  return branch(s, "裳着（もぎ）", "数えで" + (s.age + 1) + "。裳着を迎え、大人の女性として扱われるようになりました。内親王は、臣下の家の娘のように女房として宮仕えに出ることはありません。この先をどう生きますか。", opts,
    "Wikipedia「内親王」（女性皇族は身位を保持したまま一生を終えることが多かった）／「継嗣令」（王娶親王条）／「藤原師輔」（勤子内親王の降嫁）／「禎子内親王」「昌子内親王」");
}
// 親王の元服。臣籍降下・親王のまま・出家
function chGenpukuShinno(s) {
  const opts = [];
  if (s.year >= 814) opts.push({ label: "源の姓を賜り、臣下になる", desc: "官位を上げて公卿を目指せる（賜姓源氏）", apply: (st) => { st.flags.genpuku = 1; st.flags.shisei = 1; st.rank = 12; return ["「源」の姓を賜り、臣下になりました。天皇の子で臣下になった一世源氏は、従四位上から始まるのが通例です。皇族のままでは就ける官職が限られ、暮らしが安定しないため、自ら臣籍降下を願い出る例もありました。"]; } });
  opts.push({ label: "親王として朝廷に連なる", desc: "品位を受け、式部卿などの親王の官につくことも", fam: true, apply: (st) => { st.flags.genpuku = 1; return ["親王として元服しました。位階の代わりに品位（一品から四品）を受けます。四品以上の親王は、式部卿や中務卿といった省の長官に任じられることがあります。" + (st.year < 814 ? "源氏賜姓が始まるのは、弘仁5年（814）からです。" : "")]; } });
  opts.push({ label: "出家して寺に入る", desc: "徳↑↑ 入道親王・法親王と呼ばれる身に", apply: (st) => {
    st.flags.genpuku = 1; st.flags.shinnoShukke = 1;
    const l = shukke(st, false); adj(st, { en: 5 });
    if (st.year >= 1099) l.push("のちに親王宣下を受け、法親王と呼ばれる身になりました。白河法皇の皇子・覚行が、出家ののちに親王宣下を受けて覚行法親王となったのが始まりです（1099年）。");
    else if (st.year >= 1018) l.push("出家した親王は、入道親王と呼ばれます。三条天皇の皇子・師明親王が出家して性信と名乗り、仁和寺に入って以来の呼び名です（1018年）。");
    else l.push("皇子の出家は、珍しいことではありません。");
    return l;
  } });
  return branch(s, "元服" + (s.year >= 814 ? " ― 臣籍降下" : ""), "数えで" + (s.age + 1) + "。元服の日、この先の身の振り方を問われました。", opts,
    "『類聚三代格』巻17（弘仁5年の賜姓の詔）／Wikipedia「臣籍降下」「式部卿」「法親王」「性信入道親王」「覚行法親王」");
}
function chMarry(s) {
  const m = s.sex === "m", noble = isNoble(s) || s.st === "kanjin";
  let lead;
  if (s.st === "genin") lead = "主人が、あなたの結婚相手を決めてきました。";
  else if (s.st === "kouzoku" && !m) lead = s.year >= 930 ? "ある公卿の子息から、あなたを妻に迎えたいという文が届きました。帝の勅許が要ります。" : "ある親王から、歌が届くようになりました。返事を書いても、よさそうです。";
  else if (noble) lead = m ? "ある家の姫君と、歌のやりとりが続いています。返事が来るようになりました。" : "毎晩のように恋文（歌）が届く男がいます。字は上手です。顔は、まだ見たことがありません。";
  else lead = m ? "隣の村に、気になる相手ができました。何度か夜に通っています。" : "夜、戸を叩く男がいます。何度も来ます。";
  if (s.marriages > 0) lead = (s.flags.lastLoss === "divorce" ? "連れ合いと別れてしばらく経ちました。" : "連れ合いを亡くしてしばらく経ちました。") + lead;
  return branch(s, "結婚", lead, [
    { label: s.st === "genin" ? "従う" : (s.marriages > 0 ? "再婚する" : "結婚する"), desc: "子ができ、家が続く。出産は命がけ", apply: (st) => {
      const again = st.marriages > 0;
      st.married = true; st.spouseAlive = true; st.marriages++; st.flags.widowedAt = null; st.flags.marryAge = st.age;
      const spSt = ["kouzoku", "kugyo", "kizoku", "kanjin", "genin", "gozoku"].includes(st.st) ? (st.st === "kouzoku" ? "kugyo" : st.st) : (st.st === "bushi" || st.st === "eji" || st.st === "furo" ? "nomin" : st.st);
      st.spouse = { nm: adultNm(spSt, st.sex === "m" ? "f" : "m", st.year - 20, st.region) };
      if (st.st === "kouzoku" && st.sex === "f" && st.year < 930) { const g = pickN(NM.shinno); st.spouse.nm = { given: g, adult: g + "親王", uji: "" }; }
      (st.spouses = st.spouses || []).push(spouseName(st));
      const who = "相手は「" + spouseName(st) + "」。";
      if (again && st.st !== "genin") return [(noble ? "新しい相手と三日夜餅を食べました。二度目なので、段取りは慣れたものです。" : "新しい連れ合いと所帯を持ちました。この時代、再婚はまったく珍しくありません。") + who];
      if (st.st === "genin") return ["主人の決めた相手と夫婦になりました。生まれる子も、主人の財産になります。" + who];
      if (st.st === "kouzoku" && st.sex === "f") return [(st.year >= 930 ? "勅許が下り、臣下に嫁ぐことになりました。内親王の身位は、嫁いでもそのままです。" : "皇族同士の結婚です。") + "三日夜餅を食べて、結婚が成立しました。" + who];
      if (noble) return [(m ? "三晩続けて通い、三日夜餅（みかよのもちい）を食べました。これで結婚成立です。" : "三晩通ってきた男と、三日夜餅を食べました。結婚成立です。翌月から、通ってくる日が少し減りました。") + who];
      return ["夫婦になりました。庶民の婚礼の様子は、史料にほとんど残っていません。" + who];
    } },
    { label: s.st === "genin" ? "拒む" : "見送る", desc: "まだ一人でいる", apply: (st) => {
      if (st.st === "genin") { adj(st, { hp: -6, en: -3 }); return ["拒みました。主人の機嫌を損ね、食事を減らされました。"]; }
      return [noble && !m ? "返事を出さないことにしました。歌の出来が、いまいちだったので。" : "見送りました。"];
    } }
  ], noble ? "国立国会図書館「本の万華鏡」第38回（婿取婚と三日夜餅）／『源氏物語』葵巻（光源氏と紫の上の三日の夜の餅の場面）" : undefined);
}

function fushuBranch(s) {
  const y = s.year, r = s.region;
  if (s.sex === "f") {
    if ((y === 875 || y === 883) && r === "togoku" && !s.flags["upr" + y]) { s.flags["upr" + y] = 1; log(s, "仲間の俘囚の男たちが、国司の扱いに耐えかねて蜂起し、" + (y === 875 ? "下総" : "上総") + "の国府を襲いました。村には、女と年寄りと子どもが残されました。", "hist", "Wikipedia「俘囚」（875年の下総俘囚の乱、883年の上総俘囚の乱）"); }
    if (y === 878 && r === "michinoku" && !s.flags.gangyo) { s.flags.gangyo = 1; log(s, "出羽の俘囚が国司の苛政に怒って蜂起し、秋田城を襲いました。村の男たちの何人かが、加わっていきました。", "hist", "Wikipedia「元慶の乱」"); }
    if (y === 1051 && r === "michinoku" && !s.flags.zenkunen) { s.flags.zenkunen = "none"; log(s, "安倍頼良が俘囚を動員し、国府の軍と戦いを始めました。村の男たちが、安倍氏のもとへ集められていきます。", "hist", "Wikipedia「安倍頼時」／「前九年の役」"); }
    return null;
  }
  if ((y === 875 || y === 883) && r === "togoku" && !s.flags["upr" + y]) {
    s.flags["upr" + y] = 1;
    return branch(s, "人生の分岐点 ― 蜂起", "仲間の俘囚たちが、国司の扱いに耐えかねて蜂起しようとしています。" + (y === 875 ? "下総" : "上総") + "の国府を襲う計画です。", [
      { label: "蜂起に加わる", desc: "縁↑（仲間内） 討たれる危険", apply: (st) => { addRisk(st, 0.15, (y === 875 ? "下総" : "上総") + "の俘囚の乱", "国府の兵は、思ったより早く集まりました。"); adj(st, { en: 4, toku: -2 }); return ["蜂起に加わりました。"]; } },
      { label: "加わらない", desc: "縁↓（仲間内）", apply: (st) => { adj(st, { en: -3 }); return ["加わりませんでした。仲間からは、裏切り者を見る目で見られました。"]; } }
    ], "Wikipedia「俘囚」（875年の下総俘囚の乱、883年の上総俘囚の乱。処遇改善の要求が原因と考えられている）");
  }
  if (y === 878 && r === "michinoku" && !s.flags.gangyo) {
    s.flags.gangyo = 1;
    return branch(s, "人生の分岐点 ― 元慶の乱", "出羽の俘囚たちが、国司の苛政に怒って蜂起し、秋田城を襲いました。あなたの村にも、加われという使いが来ています。", [
      { label: "蜂起に加わる", desc: "討たれる危険。のちに許されるかも", apply: (st) => { st.flags.gangyoSide = "reb"; addRisk(st, 0.1, "元慶の乱", "秋田城の炎の中でした。"); adj(st, { en: 3 }); return ["蜂起に加わりました。"]; } },
      { label: "国府の側につく", desc: "縁↑ 危険", apply: (st) => { st.flags.gangyoSide = "gov"; addRisk(st, 0.06, "元慶の乱", "味方だと言っても、国府の兵には見分けがつきませんでした。"); adj(st, { en: 4 }); return ["国府の側につきました。昨日までの仲間と戦うことになります。"]; } },
      { label: "山に逃げて様子を見る", desc: "何も起きない", apply: (st) => { st.flags.gangyoSide = "none"; return ["山に逃げて、様子を見ることにしました。"]; } }
    ], "Wikipedia「元慶の乱」（878年、出羽国の夷俘が朝廷の苛政に対して蜂起し秋田城を襲った）");
  }
  if (y === 1051 && r === "michinoku" && !s.flags.zenkunen) {
    return branch(s, "人生の分岐点 ― 前九年合戦", "安倍頼良（のちの頼時）が俘囚を動員し、国府の軍と戦いを始めました。あなたにも、安倍の側で戦えという声がかかっています。", [
      { label: "安倍氏に従う", desc: "縁↑ 戦が長引けば危険", apply: (st) => { st.flags.zenkunen = "abe"; adj(st, { en: 5 }); return ["安倍氏に従うことにしました。奥六郡は、安倍氏の土地です。"]; } },
      { label: "国府（源氏）の側につく", desc: "縁↓（仲間内） 勝てば報われる", apply: (st) => { st.flags.zenkunen = "kokufu"; adj(st, { en: -3 }); return ["国府の側につきました。同じ俘囚と戦うことになります。"]; } },
      { label: "どちらにもつかない", desc: "戦に巻き込まれるかも", apply: (st) => { st.flags.zenkunen = "none"; return ["どちらにもつかないことにしました。戦のほうが、放っておいてくれるかは分かりません。"]; } }
    ], "Wikipedia「安倍頼時」（俘囚を動員して衣川を越えて国衙領へ侵攻）／「前九年の役」");
  }
  return null;
}
// 地域の大事件と、庶民の決断（農民・漁民）
function regionBranch(s) {
  const y = s.year, r = s.region, k = kuniOf(s), m = s.sex === "m", f = s.flags;
  // 平将門の乱（939）
  if (y === 939 && r === "togoku" && !f.rb939) {
    f.rb939 = 1;
    const o = [{ label: "山に隠れて冬を越す", desc: "体↓ 財↓", apply: (st) => { adj(st, { hp: -6, w: -0.5 * sc(st) }); return ["家族と山に隠れて冬を越しました。翌年の春、将門が討たれたという知らせが届きました。"]; } },
      { label: "焼け残った家で、田を守る", desc: "兵が通るたび危うい", apply: (st) => { addRisk(st, 0.06, "将門の乱の兵に巻き込まれて", "通ったのが将門の兵か、国府の兵かも分かりませんでした。"); adj(st, { w: -0.3 * sc(st) }); return ["村に残り、焼け残った家で田を守りました。"]; } }];
    if (m) o.push({ label: "将門の兵に加わる", desc: "新しい世か、討たれるか", apply: (st) => { st.flags.masakado = "join"; addRisk(st, 0.2, "将門とともに討たれて", "将門は、翌年の二月に討たれました。"); adj(st, { en: 3 }); return ["将門の兵に加わりました。新皇の世が来ると、皆が言っています。"]; } });
    return branch(s, "人生の分岐点 ― 将門の乱", "平将門の軍勢が坂東の国府を次々に落とし、あなたの村も焼かれました。冬が来ます。", o, "『将門記』／Wikipedia「平将門の乱」");
  }
  // 平忠常の乱（1028〜1031、上総・下総・安房）
  if (y >= 1028 && y <= 1031 && k && (k.n === "上総" || k.n === "下総") && !f.rb1029 && R() < 0.5) {
    f.rb1029 = 1;
    return branch(s, "人生の分岐点 ― 平忠常の乱", "平忠常が反乱を起こし、" + (y === 1028 ? "国府を襲いました。" : "朝廷の追討使も鎮められずにいます。") + "忠常の兵と追討使の兵が行き来し、田は荒れ放題です。", [
      { label: "村を捨てて、隣の国へ逃れる", desc: "田を失う。命は助かりやすい", apply: (st) => { st.wealth *= 0.3; st.birthKuni = pick(KUNI.togoku.filter(x => x.n === "武蔵" || x.n === "常陸")); adj(st, { en: -3 }); return ["村を捨て、" + st.birthKuni.n + "へ逃れました。のちに上総介が出した報告では、上総の作田は二万二千町から、わずか十八町に減ったといいます。荒らしたのは忠常の兵だけでなく、追討使の兵でもあったと言われます。"]; } },
      { label: "残って田を守る", desc: "体↓ 財↓↓ 危うい", apply: (st) => { st.wealth *= 0.5; adj(st, { hp: -6 }); addRisk(st, 0.07, "平忠常の乱の兵に巻き込まれて", "田を守ろうとして、どちらかの兵に斬られました。"); return ["村に残り、田を守りました。種籾まで、兵に持っていかれました。"]; } }
    ], "Wikipedia「平忠常の乱」（房総三か国が荒廃。上総介藤原辰重の報告では上総の作田2万2千町が18町に減った）");
  }
  // 藤原純友の乱（940、瀬戸内の国府が襲われる）
  if (y >= 939 && y <= 941 && r === "saigoku" && k && k.sea && !f.rb940 && R() < 0.5) {
    f.rb940 = 1;
    const o = [{ label: "山へ逃げる", desc: "財↓", apply: (st) => { adj(st, { w: -0.4 * sc(st) }); return ["浜の村を離れ、山へ逃げました。翌年、純友は大宰府まで攻め落としたのち、討たれたそうです。"]; } },
      { label: "浜に残る", desc: "海賊に襲われるかも", apply: (st) => { addRisk(st, 0.05, "純友の海賊に襲われて", "島陰から、見慣れない舟がたくさん出てきました。"); return ["浜に残りました。沖を通る舟の数が、日ごとに増えています。"]; } }];
    if (m) o.push({ label: "純友の船団に加わる", desc: "財↑ 討たれる危険", apply: (st) => { adj(st, { w: 1.5 * sc(st), toku: -3 }); addRisk(st, 0.15, "純友とともに討たれて", "追捕使の軍に追われ、船団は散り散りになりました。"); return ["純友の船団に加わりました。もとは海賊を取り締まる側だった人です。"]; } });
    return branch(s, "人生の分岐点 ― 藤原純友の乱", "伊予の日振島を根城にした藤原純友の船団が、淡路や讃岐、伊予の国府を襲っています。瀬戸内の浜に、緊張が走っています。", o, "Wikipedia「藤原純友」（940年に淡路・讃岐・伊予の国府を襲撃、941年5月に大宰府を陥落させ、同年6月に死去）");
  }
  // 刀伊の入寇（1019、筑前）
  if (y === 1019 && k && k.dazai && !f.rb1019) {
    f.rb1019 = 1;
    const o = [{ label: "山へ逃げる", desc: "財↓", apply: (st) => { adj(st, { w: -0.5 * sc(st) }); return ["家を捨てて山へ逃げました。賊は、大宰府の兵に追われて海へ去りました。"]; } },
      { label: "家と田を守って残る", desc: "連れ去られる危険", apply: (st) => { addRisk(st, 0.08, "刀伊に連れ去られて", "船に乗せられ、海の向こうへ連れて行かれました。"); return ["家に残りました。浜の方角から、煙が上がっています。"]; } }];
    if (m) o.push({ label: "大宰府の兵とともに戦う", desc: "縁↑ 討たれる危険", apply: (st) => { adj(st, { en: 5 }); addRisk(st, 0.08, "刀伊との戦いで", "矢が、思ったより遠くから飛んできました。"); return ["大宰府の兵とともに戦いました。大宰権帥の藤原隆家が、兵を指揮したそうです。"]; } });
    return branch(s, "人生の分岐点 ― 刀伊の入寇", "四月、刀伊と呼ばれる賊が、対馬・壱岐を襲ったのち、筑前の怡土・志摩・早良の郡に上陸しました。志摩郡では、住人の文室忠光が防戦したといいます。", o, "Wikipedia「刀伊の入寇」（1019年。対馬・壱岐を襲い、筑前の怡土・志摩・早良郡に来襲。藤原隆家らが撃退）");
  }
  // 後三年合戦・金沢柵（1087、出羽）
  if (y === 1087 && r === "michinoku" && !f.rb1087) {
    f.rb1087 = 1;
    return branch(s, "人生の分岐点 ― 金沢柵", "清原家衡・武衡が金沢柵に籠もり、源義家と清原清衡の軍が囲んでいます。柵の外の村には、どちらの兵も食べ物を求めてやって来ます。", [
      { label: "柵の中へ逃げ込む", desc: "守ってもらえるかも。兵糧が尽きれば…", apply: (st) => { addRisk(st, 0.25, "金沢柵の兵糧攻めで", "秋になっても、囲みは解けませんでした。"); return ["金沢柵の中へ逃げ込みました。吉彦秀武の策で、柵は兵糧攻めにされています。"]; } },
      { label: "村に残る", desc: "財↓↓", apply: (st) => { st.wealth *= 0.5; adj(st, { hp: -3 }); return ["村に残りました。蓄えは、囲む側の兵に持っていかれました。やがて、柵は落ちました。"]; } }
    ], "Wikipedia「後三年の役」（家衡・武衡が金沢柵に籠もり、吉彦秀武の提案で兵糧攻めとなった）");
  }
  // 前九年合戦のさなか（陸奥）
  if (y >= 1051 && y <= 1062 && r === "michinoku" && s.st !== "fushu" && !f.rb1057 && R() < 0.25) {
    f.rb1057 = 1;
    return branch(s, "人生の分岐点 ― 前九年合戦", "安倍氏と国府の戦が続いています。村には、安倍氏の使いと国府の使いが、かわるがわる兵糧を出せと言いに来ます。", [
      { label: "安倍氏に出す", desc: "国府ににらまれる", apply: (st) => { adj(st, { w: -0.6 * sc(st), en: 1 }); if (R() < 0.3) { adj(st, { hp: -6 }); return ["安倍氏に兵糧を出しました。それが国府の兵に知られ、村の者が何人か引き立てられました。"]; } return ["安倍氏に兵糧を出しました。奥六郡は、安倍氏の土地です。"]; } },
      { label: "国府に出す", desc: "安倍氏ににらまれる", apply: (st) => { adj(st, { w: -0.6 * sc(st) }); if (R() < 0.3) { adj(st, { hp: -6 }); return ["国府に兵糧を出しました。その夜、安倍氏の兵に家を荒らされました。"]; } return ["国府に兵糧を出しました。"]; } },
      { label: "隠して、どちらにも出さない", desc: "うまくいけば財を守れる", apply: (st) => { if (R() < 0.5) return ["蓄えを隠し通しました。"]; st.wealth *= 0.5; adj(st, { hp: -5 }); return ["隠した蓄えを見つけられ、根こそぎ持っていかれました。"]; } }
    ], "Wikipedia「前九年の役」");
  }
  // 源平の争乱：平家も源氏も兵粮米を取り立てた
  if (y >= 1181 && y <= 1184 && r !== "michinoku" && r !== "kyo" && !f.rbHyoro && R() < 0.4) {
    f.rbHyoro = 1;
    return branch(s, "人生の分岐点 ― 兵粮米", "源氏と平家の戦が続いています。村には、兵粮米を出せという使いが来ました。" + (y === 1181 ? "去年からの日照りで、ただでさえ食べ物がありません。" : "先月は、別の側の使いが来たばかりです。"), [
      { label: "言われたとおり出す", desc: "財↓↓", apply: (st) => { st.wealth *= 0.55; adj(st, { hp: -2 }); return ["兵粮米を出しました。使いの兵は、出した量より多く持っていきました。"]; } },
      { label: "隠して、少しだけ出す", desc: "見つかれば…", apply: (st) => { if (R() < 0.55) { st.wealth *= 0.85; return ["蓄えを隠し、少しだけ出しました。うまくいきました。"]; } st.wealth *= 0.4; adj(st, { hp: -7 }); return ["隠したことが知られ、兵に家を荒らされました。"]; } },
      { label: "山へ逃げる（逃散）", desc: "田を捨てて浮浪人に", apply: (st) => { st.st = "furo"; st.wealth = Math.min(st.wealth, 0.5); adj(st, { en: -3 }); return ["田を捨てて山へ逃げました。取り立てる側も、取り立てられる側も、もう誰が誰だか分かりません。"]; } }
    ], "Wikipedia「兵粮米」（治承・寿永の乱では平家・源氏双方が兵粮米を賦課し、兵士による濫妨を招くこともあった）／「養和の飢饉」");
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
  if (kid) o.push({ label: "子を寺に預ける", desc: "口が一つ減る。子は寺の童子に", apply: (st) => { kid.out = true; kid.tera = 1; adj(st, { hp: 3, toku: 1 }); return ["子を寺に預けました。寺なら、少なくとも粥は出ます。別れ際、子は振り返りませんでした。"]; } });
  if (s.st === "nomin" && s.year < 1000) o.push({ label: "出挙の稲を借りる", desc: "今は財↑ 秋に三割の利息", apply: (st) => { adj(st, { w: 1 }); st.flags.suikoDebt = (st.flags.suikoDebt || 0) + 1.3; return ["出挙の稲を借りました。秋には、三割の利息をつけて返します。"]; } });
  return branch(s, "人生の分岐点 ― 端境期", "去年の不作で、春のうちに蓄えが尽きました。秋の実りまで、まだ遠い。", o);
}
// 苛政の国司（郡司・百姓が訴え出ることもあった）
function chKokushi(s) {
  return branch(s, "人生の分岐点 ― 新しい国司", "新しく来た国司が、決まりを超えて取り立てています。村の者たちは、もう限界だと言い合っています。", [
    { label: "郡司や田堵たちと連名で訴え出る", desc: "危険な賭け。うまくいけば国司は解任", apply: (st) => { if (R() < 0.3) { adj(st, { en: 5, w: 0.5 * sc(st) }); return ["郡司や有力な百姓と連名で、国司の非法を朝廷に訴えました。翌年の除目で、国司は解任されました。"]; } adj(st, { en: -2, w: -0.5 * sc(st), hp: -4 }); return ["訴えは取り上げられませんでした。国司の郎党が、村を見回るようになりました。"]; } },
    { label: "村を捨てて逃げる（逃散）", desc: "浮浪人になる。取り立てからは逃れる", apply: (st) => { st.st = "furo"; st.wealth = Math.min(st.wealth, 0.5); adj(st, { en: -4 }); return ["家族とともに村を捨てました。戸籍の上では、逃亡です。"]; } },
    { label: "耐える", desc: "財↓ 四年もすれば国司は替わる", apply: (st) => { adj(st, { w: -0.8 * sc(st), hp: -3 }); return ["耐えることにしました。国司の任期は四年です。次の国司が、ましだとは限りません。"]; } }
  ], "『尾張国郡司百姓等解文』（988年、尾張の郡司と田堵負名が国守藤原元命の非法31か条を訴え、元命は翌年の除目で解任）");
}
function chEscape(s) {
  return branch(s, "人生の分岐点 ― 借財", "出挙（すいこ）の借りが膨らみ、返せる見込みがありません。利息は年3割です。", [
    { label: "戸籍を捨てて逃げる", desc: "浮浪人になる。借りも税も置いていく", apply: (st) => {
      st.st = "furo"; st.wealth = 0; st.region = pick(["kinai", "togoku", "saigoku", "kyushu", "michinoku"].filter(r => r !== st.region));
      adj(st, { en: -8 });
      return ["夜のうちに村を抜け出し、" + REGION[st.region] + "へ流れました。戸籍の上では「逃亡」と記されました。"];
    } },
    { label: "有力者の下人になる", desc: "借りは消える。自由も消える", apply: (st) => { st.st = "genin"; st.wealth = 0; adj(st, { en: -5 }); return ["借りの代わりに、身を差し出しました。今日からあなたは、ある豪族の家の財産です。"]; } },
    { label: "傀儡子の一座に身を寄せる", desc: "芸で食べていく。借りも戸籍も置いていく", apply: (st) => { st.st = "kugutsu"; st.wealth = 0; adj(st, { en: -4 }); return ["通りかかった傀儡子の一座に身を寄せました。今日から、宿から宿への暮らしです。"]; } },
    { label: "耐える", desc: "このまま返し続ける", apply: (st) => { adj(st, { hp: -4 }); return ["耐えることにしました。利息のほうが、あなたより元気です。"]; } }
  ]);
}

function juryoFee(s) { return s.year >= 980 ? Math.round(8 * sc(s)) : 0; }
function chJuryo(s) {
  const fee = juryoFee(s);
  return branch(s, "人生の分岐点 ― 除目", "除目で、地方の国司（受領）の口がかかりました。任期は4年（当初は6年）。うまくやれば一財産です。" + (fee ? "ただし、ただではありません。内裏の殿舎の造営を請け負う「受領功」と引き換えの任官です。" : ""), [
    { label: fee ? "受領功を納めて、任国へ下る" : "受領として任国へ下る", desc: "財↑↑↑ 訴えられることも" + (fee ? "（財 " + fmtW(fee) + "。足りなければ借りて）" : ""), k: "rise", apply: (st) => { st.wealth -= fee; st.juryo = 4; st.flags.sanni = 0; st.flags.juryoEver = 1; return [(fee ? "造営の費え（財 " + fmtW(fee) + "）を出し、" + (st.wealth < 0 ? "足りない分は借りて、" : "") : "") + "受領として任国へ下りました。「受領は倒るる所に土をつかめ」――転んでもただでは起きない、という意味です。"]; } },
    { label: "京に残る", desc: "都での出世を狙う", apply: (st) => { adj(st, { en: 2 }); return ["京に残ることにしました。都を離れると、出世の噂から取り残されるので。"]; } }
  ], "『今昔物語集』巻28第38話（信濃守藤原陳忠）" + (s.year >= 980 ? "／" + SRC_JOGO : ""));
}
// 受領の任期の終わり：重任功を積んで同じ国をもう一期（闕官があれば。なければ納めた財の半分は戻らない）
function chChonin(s) {
  const fee = Math.round(Math.max(10 * sc(s), Math.max(0, s.wealth) * 0.2));
  return branch(s, "受領の任期明け ― 重任", "任期の四年目です。同じ国の受領を続けたければ、寺や殿舎の造営を請け負って「重任功」を積む手があります。", [
    { label: "重任功を積んで、もう一期務めたいと願い出る", desc: "財↓↓ 叶えばさらに四年。叶わないことも（財 " + fmtW(fee) + "）", cost: fee, disabled: s.wealth < fee, reason: "財が足りない", apply: (st) => {
      st.wealth -= fee;
      if (R() < 0.55 + st.en / 400) { st.juryo += 4; adj(st, { en: 2 }); return ["造営を請け負った功で、同じ国の受領を重ねて任じられました（重任）。任国の郡司たちは、あまり嬉しそうではありません。"]; }
      st.wealth += fee * 0.5; adj(st, { en: -2 }); return ["造営は済ませましたが、除目で重任は認められませんでした。闕官がなかったのです。費えの半分は、戻りませんでした。"];
    } },
    { label: "任を終えて帰京する", desc: "蓄えを持って都へ", fam: true, apply: () => ["任を終えて、都へ帰る支度を始めました。"] }
  ], SRC_JOGO);
}

function chSick(s) {
  return branch(s, "病床にて", "重い病で、起き上がれなくなりました。枕元の僧が、出家を勧めています。", [
    { label: "出家する（臨終出家）", desc: "徳↑↑ 死んだら往生しやすい", apply: (st) => { const nb = isNoble(st); st.flags.rinju = 1; shukke(st, false); adj(st, { hp: 8 }); return ["病床で髪を下ろし、出家しました（臨終出家）。極楽への、駆け込みです。"]; } },
    { label: "まだ俗世に未練がある", desc: "生きる気力で治す", apply: (st) => { adj(st, { hp: R() < 0.5 ? 10 : 2 }); return ["出家を断りました。まだやり残したことがあります。具体的には特に思いつきませんが。"]; } }
  ]);
}

function chGenpei(s) {
  return branch(s, "人生の分岐点 ― 治承・寿永の乱", "以仁王の令旨が諸国の源氏に届き、各地で兵が挙がりました。どちらにつきますか。", [
    { label: "源氏につく", desc: "最初は劣勢。最後まで生き残れば…", apply: (st) => { st.flags.genpei = "genji"; return ["源氏の旗の下に加わりました。"]; } },
    { label: "平家につく", desc: "今は「平家にあらずんば人にあらず」", apply: (st) => { st.flags.genpei = "heike"; adj(st, { en: 4 }); return ["平家に味方することにしました。今のところ、勝っているほうです。"]; } },
    { label: "様子を見る", desc: "どっちつかず。勝ったほうにつく", apply: (st) => { st.flags.genpei = "mi"; adj(st, { en: -3 }); return ["様子を見ることにしました。歴史にはまったく名前が残りませんが、命は残りやすい作戦です。"]; } }
  ], "『平家物語』／『吾妻鏡』");
}

/* ---------------- 史実イベント（年・地域固定） ---------------- */
// y: 年 or [開始, 終了], reg: 地域配列（null=全国）, when: 追加条件
const SRC_SEIRI = "Wikipedia「荘園整理令」（延喜2年＝902年から天皇の代替わりごとにたびたび発令。寛徳2年＝1045年の令は前任の国司の任期中以後に立てた国免荘を停止。延久元年＝1069年の令は記録荘園券契所で書類を審査し、石清水八幡宮は34か所のうち13か所が収公された。保元元年＝1156年にも発令）";
const HIST = [
  { y: 794, t: "都が平安京に移されました。ここから約四百年、「平安」と呼ばれる時代が始まります。名前ほど平安ではありません。", k: "hist" },
  { nm: "弘仁の大地震", y: 818, reg: ["togoku"], tags: ["disaster"], t: "相模・武蔵・下総・常陸・上野・下野などで大地震がありました（弘仁地震）。山が崩れて谷を埋め、押しつぶされた人は数えきれないと記録されています。", k: "hist", src: "『類聚国史』巻171 弘仁9年7月条", fx: (s) => { adj(s, { w: -0.4 * sc(s) }); addRisk(s, 0.012, "地震", "家が潰れ、そのまま梁の下にいました。"); } },
  { nm: "荒橿の乱", y: 813, reg: ["saigoku"], when: (s) => s.st === "fushu", tags: ["war"], t: "出雲国で、移配された俘囚が騒乱を起こしました（荒橿の乱）。", k: "hist", src: "Wikipedia「俘囚」（813年ごろ）", fx: (s) => addRisk(s, 0.03, "荒橿の乱", "鎮めに来た兵は、俘囚の顔の見分けがつきませんでした。") },
  { y: 1020, reg: ["togoku"], when: (s) => s.st === "kugutsu" && s.sex === "f" && s.age >= 12, t: "足柄の山中で、都へ上る受領の一行に歌を聞かせました。一行の中の少女が、目を丸くして聞いていました。のちに『更級日記』を書く、菅原孝標の娘です。", k: "hist", src: "『更級日記』足柄山の段（遊女三人）／Wikipedia「遊女」" },
  { y: 1105, reg: ["michinoku"], t: "平泉で、藤原清衡が中尊寺の造営を始めました。前半生の戦で亡くなった人々の追善のためとも言われます。", k: "hist", src: "Wikipedia「中尊寺」（長治2年＝1105年）" },
  { y: 822, when: (s) => s.st === "so", t: "最澄の死から七日後、比叡山で大乗戒による授戒を行うことが許されました。南都の寺々は、これに反発しています。", k: "hist", src: "Wikipedia「戒壇」／観光庁 多言語解説文データベース（弘仁13年6月11日の勅許）" },
  { y: 930, reg: ["kyo"], when: (s) => !isNoble(s), t: "疫病で道ばたに倒れた病人たちが、施薬院や悲田院に収められ、米と塩が配られました。", k: "hist", src: "Wikipedia「施薬院」（延長8年）" },
  { y: 935, reg: ["togoku"], when: (s) => s.st === "bushi" || s.st === "gozoku", t: "常陸で、平将門が伯父の平国香を攻め、館の石田館を焼きました。国香は館とともに死にました。坂東の武士の争いは、一族のあいだでも容赦がありません。", k: "hist", src: "Wikipedia「平国香」（承平5年2月4日）" },
  { y: 970, when: (s) => s.st === "so", t: "比叡山の良源が、寺内の規律を定めた二十六箇条の起請を出しました。僧兵の乱暴を抑えるためです。", k: "hist", src: "Wikipedia「良源」（天禄元年7月16日）" },
  { y: 993, when: (s) => (s.st === "so" || s.region === "kyo") && !s.flags.sm993, t: "比叡山で、円仁の門流が円珍の門流の坊舎を焼き払いました。円珍派の僧千人余りが山を下り、園城寺に移りました（山門と寺門の対立のはじまり）。", k: "hist", src: "Wikipedia「天台宗」" },
  { y: 998, when: (s) => s.st === "bushi" || isNoble(s), t: "伊勢で、平維衡と平致頼の一族どうしが合戦しました。二人とも朝廷に呼び出され、維衡は淡路へ移され、詫び状を出さなかった致頼は隠岐へ流されました。", k: "hist", src: "Wikipedia「平致頼」（長徳4年）" },
  { nm: "南都焼討", y: 1180, reg: ["kinai"], tags: ["war"], t: "十二月、平重衡の軍勢が南都を焼き討ちしました。東大寺も興福寺も、主な堂舎が焼け落ちました（南都焼討）。", k: "hist", src: "Wikipedia「南都焼討」（治承4年12月28日）", fx: (s) => addRisk(s, s.st === "so" ? 0.12 : 0.02, "南都焼討", "大仏殿の中に逃げ込んだ人々もいました。") },
  { y: 842, reg: ["kyo"], t: "朝廷の命令で、島田や鴨川の河原などに捨て置かれていた髑髏、あわせて五千五百余りが焼かれ、葬られました。この街では、遺体は河原に置いておくものでした。", k: "hist", src: "『続日本後紀』巻12 承和9年10月条" },
  { y: 863, reg: ["kyo"], t: "神泉苑で御霊会が開かれました。非業の死を遂げた人々の霊を鎮め、疫病を払うためです。都の人々にも見物が許されました。", k: "hist", src: "『日本三代実録』貞観5年5月20日条" },
  { nm: "富士山の大噴火", y: 864, reg: ["togoku"], tags: ["disaster"], t: "富士山が噴火しました（貞観大噴火）。溶岩が「せの海」を埋めて湖を二つに分けました。その溶岩の上に、のちに青木ヶ原の樹海が育ちます。", k: "hist", src: "『日本三代実録』貞観6年条" },
  { y: 869, reg: ["kyushu"], t: "六月、新羅の海賊が二艘の船で筑前の荒津に上陸し、豊前の調を運ぶ船を襲って、絹や綿を奪って逃げました。運ぶ途中で奪われた調は、誰の負担になるのでしょう。", k: "hist", src: "Wikipedia「新羅の入寇」（貞観の入寇。869年6月、筑前国那珂郡荒津に上陸し豊前の貢調船を襲撃）" },
  { nm: "貞観の大地震と津波", y: 869, reg: ["michinoku"], tags: ["disaster"], t: "陸奥で巨大な地震と津波がありました（貞観地震）。溺れ死んだ者は千人ほどと記録されています。", k: "hist", src: "『日本三代実録』貞観11年5月26日条", fx: (s) => { adj(s, { w: -0.6 * sc(s) }); addRisk(s, s.st === "gyomin" ? 0.25 : 0.06, "津波", "海が、山のように盛り上がってきました。"); } },
  { nm: "仁和の大地震", y: 887, reg: ["kinai", "saigoku"], tags: ["disaster"], t: "諸国で大地震がありました（仁和地震）。摂津がとりわけひどく、海があふれて溺れ死んだ人は数えきれないと記録されています。", k: "hist", src: "『日本三代実録』仁和3年7月30日条", fx: (s) => addRisk(s, 0.012, "地震", "揺れが止まったとき、家の屋根が上にありませんでした。") },
  { y: 894, when: isNoble, t: "菅原道真が「唐は衰え、渡海は危うい。遣唐使を送るかどうか、公卿で議定してほしい」と奏上しました。遣唐使は取りやめになりました。", k: "hist", src: "『菅家文草』巻9（寛平6年9月14日の奏状）" },
  { y: 902, when: (s) => isRural(s) && s.st !== "genin", t: "朝廷が、百姓が課役を逃れるために田を有力者へ「寄進」したことにするのを禁じました（延喜の荘園整理令）。逆に言えば、それだけ流行っていたということです。", k: "hist", src: "『類聚三代格』延喜2年3月13日太政官符" },
  { y: 914, t: "三善清行が朝廷に意見書を出し、課役を逃れるため勝手に頭を剃る者が多いと訴えました。「天下の人民、三分の二は皆これ禿首の者なり」。", k: "hist", src: "三善清行『意見十二箇条』第11条（群書類従本）" },
  { nm: "延喜の疱瘡", y: 915, epi: "hoso", tags: ["epidemic"], t: "疱瘡（天然痘）が全国で流行しています。「疱瘡」という呼び名は、この年に世間で生まれたと記録されています。", k: "hist", src: "『日本紀略』延喜15年" },
  { nm: "十和田の大噴火", y: 915, reg: ["michinoku"], tags: ["disaster", "famine"], t: "北の山（十和田）が大噴火しました。出羽国では灰が二寸積もり、桑畑が枯れたと報告されています。日本の有史以来、最大級の噴火とされます。", k: "hist", src: "『扶桑略記』延喜15年7月13日条／気象庁「十和田」", fx: (s) => { adj(s, { w: -0.8 * sc(s), hp: -5 }); addRisk(s, 0.03, "十和田の噴火", "空が、昼なのに暗くなりました。"); } },
  { y: 909, when: isNoble, t: "左大臣藤原時平が、数えで三十九歳で亡くなりました。のちの『大鏡』は、道真を陥れた報いだと語ります。", k: "hist", src: "『大鏡』時平伝", fx: (s) => { if (s.flags.pol_shotai === "win") { adj(s, { en: -4 }); log(s, "時平についていたあなたは、なんとなく落ち着かない日々を過ごしています。", "bad"); } } },
  { y: 923, when: isNoble, t: "亡き菅原道真が右大臣に戻され、正二位を贈られました。左遷の詔書は破棄されました。", k: "hist", src: "『扶桑略記』延喜23年4月条（本位に復す）／Wikipedia「菅原道真」", fx: (s) => { if (s.flags.pol_shotai === "lose") { adj(s, { en: 6 }); log(s, "道真を慕っていたあなたの立場も、少しだけ良くなりました。", "good"); } } },
  { y: 930, reg: ["kyo"], t: "内裏の清涼殿に雷が落ち、大納言藤原清貫らが亡くなりました。のちに、これは道真の祟りだと語られるようになります。", k: "hist", src: "『扶桑略記』延長8年6月26日条／『大鏡』時平伝", fx: (s) => { if (s.st === "kugyo" || s.flags.pol_shotai === "win") addRisk(s, s.flags.pol_shotai === "win" ? 0.08 : 0.04, "落雷（道真の祟り）", "清涼殿で会議中でした。祟られる心当たりは、たぶんありました。"); } },
  { nm: "平将門の乱", y: 939, reg: ["togoku"], tags: ["war"], t: "平将門が坂東の国府を次々に落とし、「新皇」を名乗りました。あなたの村は、どちらの味方か聞かれる前に焼かれました。", k: "hist", src: "『将門記』", fx: (s) => { adj(s, { w: -0.8 * sc(s), hp: -6 }); addRisk(s, s.st === "bushi" ? 0.12 : 0.035, "平将門の乱", "兵が通り過ぎていきました。あなたは通り過ぎられませんでした。"); } },
  { nm: "藤原純友の乱", y: [939, 941], reg: ["saigoku"], tags: ["war"], t: "藤原純友が兵を挙げ、瀬戸内の国々を襲っています（藤原純友の乱）。", k: "hist", src: "『日本紀略』『扶桑略記』", fx: (s) => { addRisk(s, s.st === "gyomin" ? 0.05 : 0.012, "藤原純友の乱", "海賊は、漁師の舟から先に奪っていきました。"); } },
  { y: 935, reg: ["saigoku"], t: "土佐守の任期を終えた紀貫之の一行が、船で都へ帰っていきました。一行の誰かが、女のふりをして仮名の日記を書いているそうです。", k: "hist", src: "紀貫之『土佐日記』" },
  { nm: "天暦の疱瘡", y: 947, epi: "hoso", tags: ["epidemic"], t: "また疱瘡が流行しています。内裏の中にまで広がっています。", k: "hist", src: "『日本紀略』天暦元年" },
  { y: 960, when: isNoble, t: "清涼殿で、村上天皇の主催する歌合が開かれました（天徳内裏歌合）。のちのちまで歌合の手本とされる、晴れの舞台です。", k: "hist", src: "『殿上日記』『村上天皇御記』" },
  { y: 960, reg: ["kyo"], t: "平安京遷都以来はじめて、内裏が焼けました。「遷都の後、既に百七十年を歴て、始めて此の炎有り」と帝は記しています。", k: "hist", src: "『扶桑略記』天徳4年9月23日条（村上天皇御記の引用）" },
  { nm: "天延の疱瘡", y: 974, epi: "hoso", tags: ["epidemic"], t: "疱瘡がまた流行しています。疱瘡を払う大祓が行われ、帝までかかりました。", k: "hist", src: "『日本紀略』天延2年" },
  { y: 980, reg: ["kyo"], t: "暴風雨で、都の正門・羅城門が倒れました。その後、再建されることはありませんでした。", k: "hist", src: "『百錬抄』天元3年7月9日条" },
  { y: 985, t: "源信が『往生要集』を著しました。地獄の描写が、とても具体的です。", k: "hist", src: "源信『往生要集』", fx: (s) => adj(s, { toku: 3 }) },
  { y: 988, when: (s) => isRural(s) && s.st !== "genin", t: "尾張国の郡司と百姓が、国司・藤原元命の悪政を三十一か条にわたって朝廷に訴え出ました。翌年、国司は解任されました。", k: "hist", src: "『尾張国郡司百姓等解文』" },
  { nm: "正暦・長徳の疫病", y: 994, epi: "eki", tags: ["epidemic"], t: "疱瘡が都で流行し、多くの人が亡くなっています。", k: "hist", src: "正暦5年の疫病（Wikipedia「正暦」）" },
  { nm: "正暦・長徳の疫病", y: 995, epi: "eki", tags: ["epidemic"], t: "疫病がまだ続いています。", k: "hist", src: "『日本紀略』長徳元年" },
  { y: 995, when: isNoble, t: "関白が二人続けて亡くなりました。空いた席には、藤原道長が座りました。", k: "hist", src: "『日本紀略』『栄花物語』" },
  { nm: "長徳の赤斑瘡", y: 998, epi: "hashika", tags: ["epidemic"], t: "赤斑瘡（あかもがさ）という新しい病が流行しています。はしかの、記録に残る最初の大流行とされます。", k: "hist", src: "『日本紀略』長徳4年7月条／『栄花物語』巻5" },
  { y: 1008, when: (s) => isNoble(s) && s.sex === "f", t: "宮中で『源氏の物語』という読み物が評判です。作者の紫式部は、漢字が読めることを周囲に隠しているそうです。", k: "hist", src: "『紫式部日記』" },
  { y: 1018, when: isNoble, t: "藤原道長の宴で「この世をば我が世とぞ思ふ望月の欠けたることもなしと思へば」という歌が詠まれました。返歌を求められた藤原実資は「御歌優美なり。和することはできない。皆でこの歌を吟詠しよう」と応じ、一同で何度も吟じました。", k: "hist", src: "『小右記』寛仁2年10月16日条（Wikipedia「この世をば…」の訳による）", fx: (s) => { if (s.flags.pol_chotoku === "win") { adj(s, { en: 3 }); log(s, "あなたも声をそろえて吟じました。道長派であることは、こういうときに得です。", "good"); } } },
  { nm: "刀伊の入寇", y: 1019, reg: ["kyushu"], tags: ["war"], t: "海の向こうから刀伊（女真族）の船団が襲ってきました。壱岐・対馬から筑前まで、約365人が殺され、約1290人が連れ去られたと報告されています。", k: "hist", src: "『小右記』寛仁3年6月29日条（所引の大宰府の報告。内訳と合計に食い違いがある）", fx: (s) => addRisk(s, 0.05, "刀伊の入寇", "船団は、朝の霧の中から来ました。") },
  { nm: "寛仁の疱瘡", y: 1020, epi: "hoso", tags: ["epidemic"], t: "春から疱瘡が流行しています。大赦が行われ、調庸と雑徭が免除されました。", k: "hist", src: "『日本紀略』寛仁4年" },
  { y: 1020, reg: ["togoku"], t: "上総介の一家が、任期を終えて都へ帰っていきました。十三歳の娘は、都で物語を好きなだけ読めるよう、薬師仏に祈っていたそうです。", k: "hist", src: "菅原孝標女『更級日記』" },
  { y: 1023, reg: ["kyo"], when: isNoble, t: "藤原道長が土御門殿で田植えの催しを開き、娘の彰子に見せました。鼓と笛で囃し、田植え歌が歌われたそうです。貴族にとって、田植えは見物するものです。", k: "hist", src: "『栄花物語』巻十九「御裳着」" },
  { nm: "平忠常の乱", y: [1028, 1031], reg: ["togoku"], tags: ["war"], t: "上総・下総で平忠常の乱が続いています。追討使が送られましたが、なかなか鎮まりません。", k: "hist", src: "平忠常の乱（1028〜1031年。和洋女子大学紀要の論文ほか）", fx: (s) => { adj(s, { w: -0.5 * sc(s), hp: -3 }); addRisk(s, 0.015, "平忠常の乱", "乱そのものより、乱のあとの飢えのほうが長く続きました。"); } },
  { nm: "前九年合戦", y: [1051, 1062], reg: ["michinoku"], tags: ["war"], t: "陸奥で安倍氏と源氏の戦が続いています（前九年合戦）。", k: "hist", src: "『陸奥話記』", fx: (s) => addRisk(s, s.st === "bushi" ? 0.06 : 0.015, "前九年合戦", "戦は十二年続きました。あなたはその途中で終わりました。") },
  { y: 1052, t: "今年から末法の世に入ったと言われています。仏の教えが廃れ、世が乱れる時代だそうです。みんな薄々そう思っていました。", k: "hist", src: "『扶桑略記』", fx: (s) => adj(s, { toku: 2 }) },
  { y: 1053, when: isNoble, t: "藤原頼通が、宇治の平等院に阿弥陀堂（のちの鳳凰堂）を建てて供養しました。極楽を、自腹で、先に建てた人です。", k: "hist", src: "平等院の阿弥陀堂供養（天喜元年）" },
  { y: 1069, when: (s) => s.st === "gozoku" || isNoble(s), t: "後三条天皇が荘園整理令を出し、記録荘園券契所で荘園の証拠書類を調べ始めました。あなたの荘園の書類は、たぶん大丈夫です。たぶん。", k: "hist", src: "延久の荘園整理令（延久元年）／" + SRC_SEIRI },
  { nm: "後三年合戦", y: [1083, 1087], reg: ["michinoku"], tags: ["war"], t: "陸奥で清原氏の内紛に源義家が介入し、戦が続いています（後三年合戦）。", k: "hist", src: "『奥州後三年記』", fx: (s) => addRisk(s, s.st === "bushi" ? 0.06 : 0.012, "後三年合戦", "雪の中の籠城戦でした。") },
  { y: 1096, reg: ["kyo"], tags: ["fest"], t: "都じゅうが田楽に熱狂しています（永長の大田楽）。庶民から公卿まで、笛と鼓で踊り歩いています。大江匡房いわく「一城の人、皆狂へるがごとし」。", k: "hist", src: "大江匡房『洛陽田楽記』／『中右記』永長元年" },
  { nm: "浅間山の大噴火", y: 1108, reg: ["togoku"], tags: ["disaster", "famine"], t: "上野国の浅間山が大噴火しました。国司の報告によれば、国中の田畑がことごとく駄目になったそうです。", k: "hist", src: "『中右記』天仁元年9月5日条", fx: (s) => { adj(s, { w: -1.2 * sc(s), hp: -6 }); addRisk(s, 0.03, "浅間山の噴火", "山の火は、七月の末に上がりました。"); } },
  { nm: "保元の乱", y: 1156, reg: ["kyo"], tags: ["war"], t: "天皇方と上皇方が武士を集めて都で戦いました（保元の乱）。敗れた側の武士が処刑されました。朝廷による正式な死刑としては、約350年ぶりとされます。", k: "hist", src: "『兵範記』", fx: (s) => addRisk(s, s.st === "bushi" ? 0.1 : 0.008, "保元の乱", "夜明け前の白河殿でした。") },
  { nm: "平治の乱", y: 1159, reg: ["kyo"], tags: ["war"], t: "源義朝と平清盛が都で戦いました（平治の乱）。平家の時代が始まります。", k: "hist", src: "『平治物語』", fx: (s) => addRisk(s, s.st === "bushi" ? 0.1 : 0.008, "平治の乱", "六波羅でした。") },
  { y: 1167, t: "平清盛が太政大臣になりました。平時忠いわく「此一門にあらざらむ人は、皆人非人なるべし」（俗に言う「平家にあらずんば人にあらず」）。あなたは平家ではありません。", k: "hist", src: "『平家物語』巻一「禿髪」" },
  { nm: "安元の大火", y: 1177, reg: ["kyo"], tags: ["disaster"], t: "都で大火事がありました（安元の大火）。大極殿まで焼け落ちました。", k: "hist", src: "鴨長明『方丈記』", fx: (s) => { adj(s, { w: -0.25 * Math.max(0, s.wealth) }); if (R() < 0.5) s.flags.fireY = s.year; addRisk(s, 0.02, "安元の大火", "風が強い夜でした。"); } },
  { nm: "治承のつむじ風", y: 1180, reg: ["kyo"], tags: ["disaster"], t: "四月、都につむじ風が吹き荒れ、家々が吹き飛ばされました。六月には、にわかに都が移されました（いわゆる福原遷都。『方丈記』は行き先を「摂津国難波の京」と記します）。その冬、都は元に戻りました。", k: "hist", src: "鴨長明『方丈記』（國文大觀本）", fx: (s) => adj(s, { w: -0.15 * Math.max(0, s.wealth) }) },
  { nm: "治承・寿永の乱", y: 1180, t: "以仁王の令旨をきっかけに、源氏と平家の戦が各地で始まりました（治承・寿永の乱）。", k: "hist", src: "『平家物語』『吾妻鏡』", tags: ["war"] },
  { nm: "治承・寿永の乱", y: [1181, 1185], t: "", tags: ["war"] },
  { y: [1181, 1182], reg: ["togoku", "michinoku"], t: "西国や都が大飢饉だと伝わってきます（養和の飢饉）。前の年の日照りは、西の国々でとりわけひどかったそうです。", k: "hist", src: "鴨長明『方丈記』", fx: (s) => adj(s, { hp: -2 }) },
  { nm: "養和の飢饉", y: [1181, 1182], reg: ["kyo", "kinai", "saigoku", "kyushu"], tags: ["famine"], t: "大飢饉です（養和の飢饉）。『方丈記』によれば、仁和寺の隆暁法印が、四月・五月の二か月のあいだに、一条から九条、朱雀より東の道ばたの遺体だけを数えたところ、四万二千三百余りあったといいます（実数かどうかは研究者の間で議論があります）。", k: "hist", src: "鴨長明『方丈記』", fx: (s) => {
    const poor = !(isNoble(s) || s.st === "gozoku" || s.wealth > 20);
    adj(s, { hp: poor ? -12 : -3, w: poor ? -1.2 : -0.1 * Math.max(0, s.wealth) });
    addRisk(s, poor ? (s.region === "kyo" || s.region === "saigoku" ? 0.12 : 0.06) : 0.01, "飢え（養和の飢饉）", "最後に食べたのは、木の皮を煮たものでした。");
  } },
  { nm: "元暦の大地震", y: 1185, reg: ["kyo"], tags: ["disaster"], t: "都を大地震が襲いました（元暦の大地震）。山は崩れ、海は傾き、寺も塔も無事なものはなかったといいます。", k: "hist", src: "鴨長明『方丈記』", fx: (s) => addRisk(s, 0.02, "元暦の大地震", "揺れは、何か月も続きました。") },
  { y: 1192, t: "源頼朝が征夷大将軍になりました。教科書的には時代が変わりましたが、あなたの暮らしは特に変わりません。", k: "hist", src: "建久3年7月12日の任官（『吾妻鏡』7月26日条に知らせ）" },
  { y: 1212, t: "鴨長明という男が、方丈の庵で『方丈記』を書き上げました。あなたが見てきた災害が、だいたい全部載っています。", k: "hist" },
  { y: 1221, when: (s) => !polAffected(s), t: "後鳥羽上皇が幕府に挑み、負けました（承久の乱）。上皇が島流しになる時代です。", k: "hist", src: "『吾妻鏡』" },
  { nm: "寛喜の飢饉", y: [1230, 1231], tags: ["famine"], t: "大飢饉です（寛喜の飢饉）。寛喜2年6月には美濃国で雪が降ったと、鎌倉に報告されています。もう鎌倉時代です。", k: "hist", src: "『吾妻鏡』寛喜2年6月16日条", fx: (s) => { const poor = !(isNoble(s) || s.wealth > 20); adj(s, { hp: poor ? -10 : -2, w: poor ? -1 : 0 }); addRisk(s, poor ? 0.07 : 0.01, "飢え（寛喜の飢饉）", "冷たい夏でした。"); } }
];
/* ---------------- 政変（貴族が「どちらにつくか」を選ぶ） ---------------- */
// sides: win=勝った側 lose=負けた側 mid=関わらない。sev: 負けた側への処分の重さ（exile=左遷・流罪 / death=処刑の危険あり / dismiss=解官）
const POLITICS = [
  { id: "kusuko", y: 810, title: "薬子の変", src: "『日本後紀』弘仁元年9月条",
    lead: "平城上皇が平城旧京への遷都を命じ、嵯峨天皇と対立しています。朝廷が二つに割れかけています。",
    sides: [["win", "嵯峨天皇に従う", "今の帝の側"], ["lose", "平城上皇（藤原薬子・仲成）に従う", "前の帝の側"], ["mid", "どちらにも与しない", "様子を見る"]],
    winText: "嵯峨天皇方の勝ちでした。藤原仲成は射殺され、上皇は剃髪し、薬子は毒を仰いで自ら命を絶ちました。", sev: "exile" },
  { id: "jowa", y: 842, title: "承和の変", src: "『続日本後紀』承和9年7月条",
    lead: "嵯峨上皇が重い病です。皇太子恒貞親王の周りと、藤原良房の周りで、不穏な噂が流れています。",
    sides: [["win", "藤原良房に近づく", "良房の甥・道康親王を推す側"], ["lose", "皇太子恒貞親王に仕える", "今の皇太子の側"], ["mid", "関わらない", "様子を見る"]],
    winText: "上皇の崩御直後、伴健岑・橘逸勢が謀反の罪で捕らえられ、皇太子は廃されました。健岑は隠岐、逸勢は伊豆へ流され、良房の甥の道康親王が新しい皇太子になりました。", sev: "exile" },
  { id: "otenmon", y: 866, title: "応天門の変", src: "『日本三代実録』貞観8年条",
    lead: "応天門が焼けました。犯人をめぐって噂が飛び交い、大納言伴善男の名も取り沙汰されています。太政大臣藤原良房が動き始めました。",
    sides: [["win", "藤原良房に従う", "摂政となる良房の側"], ["lose", "大納言伴善男に与する", "伴氏の側"], ["mid", "関わらない", "様子を見る"]],
    winText: "藤原良房は臣下として初めて摂政に任じられました。その後、伴善男と子の中庸らが犯人とされて遠流となり、縁者も流されました。", sev: "exile" },
  { id: "shotai", y: 901, title: "昌泰の変", src: "『日本紀略』",
    lead: "右大臣菅原道真が、娘婿の斉世親王を帝に立てようとしている、という讒言が流れています。左大臣藤原時平の周りが騒がしくなっています。",
    sides: [["win", "左大臣藤原時平につく", "藤原氏の側"], ["lose", "右大臣菅原道真を慕う", "学者・道真の側"], ["mid", "関わらない", "様子を見る"]],
    winText: "道真は大宰員外帥（大宰府の名ばかりの長官）に落とされ、九州へ送られました。道真の子らも、各地へ左遷されました。", sev: "exile" },
  { id: "anna", y: 969, title: "安和の変", src: "『日本紀略』安和2年3月条",
    lead: "源満仲らが謀反を密告しました。左大臣源高明も関わっているとされています。",
    sides: [["win", "藤原氏の側につく", "右大臣藤原師尹らの側"], ["lose", "左大臣源高明に仕える", "源氏の側"], ["mid", "関わらない", "様子を見る"]],
    winText: "源高明は大宰府へ左遷され、右大臣藤原師尹が左大臣に昇りました。以後、藤原氏に並ぶ家はほとんどなくなります。", sev: "exile" },
  { id: "chotoku", y: 996, title: "長徳の変", src: "『小右記』／『栄花物語』巻5「浦々の別」",
    lead: "内大臣藤原伊周・弟の隆家と、花山法皇の一行が争い、法皇の童子が殺される事件が起きました（『栄花物語』は、矢が法皇の袖を射抜いたと描きます）。叔父の藤原道長が動いています。",
    sides: [["win", "藤原道長につく", "左大臣の側"], ["lose", "内大臣藤原伊周・隆家兄弟につく", "中関白家の側"], ["mid", "関わらない", "様子を見る"]],
    winText: "伊周は大宰権帥、隆家は出雲権守に左遷されました。道長は左大臣に進み、道長の時代が始まります。", sev: "exile", pardon: 1 },
  { id: "insei", y: 1086, title: "院政のはじまり", src: "応徳3年（1086）11月の譲位",
    lead: "白河天皇が位を譲り、上皇として政治を続けることにしました。院の御所に、中級の貴族たちが集まり始めています。",
    sides: [["win", "院の近臣になる", "受領などの中級貴族が出世しやすい"], ["mid", "摂関家に仕え続ける", "これまでどおり"]],
    winText: "院のもとで、近臣に取り立てられた受領層の中級貴族が力を伸ばしていきます。", sev: "none" },
  { id: "hogen", y: 1156, title: "保元の乱", src: "『兵範記』『保元物語』",
    lead: "鳥羽法皇が亡くなりました。崇徳上皇と後白河天皇、藤原頼長と忠通の兄弟が、それぞれ武士を集めています。",
    sides: [["win", "後白河天皇方につく", "平清盛・源義朝らの側"], ["lose", "崇徳上皇方につく", "藤原頼長・源為義らの側"], ["mid", "関わらない", "屋敷にこもる"]],
    winText: "天皇方が夜討ちで勝ちました。崇徳上皇は讃岐へ流され、頼長は流れ矢で亡くなりました。上皇方の武士は処刑されました。", sev: "death" },
  { id: "heiji", y: 1159, title: "平治の乱", src: "『平治物語』『愚管抄』",
    lead: "平清盛が熊野詣でに出た隙に、藤原信頼と源義朝が兵を挙げて院の御所を襲いました。信西は逃れた先で自害に追い込まれました。",
    sides: [["win", "平清盛につく", "熊野から戻る清盛の側"], ["lose", "藤原信頼・源義朝につく", "都を押さえた側"], ["mid", "関わらない", "屋敷にこもる"]],
    winText: "清盛が勝ちました。藤原信頼は六条河原で斬られ、源義朝は東国へ逃げる途中、尾張で討たれました。", sev: "death" },
  { id: "jisho", y: 1179, title: "治承三年の政変", src: "『玉葉』『山槐記』治承3年11月条",
    lead: "平清盛が福原から大軍を率いて都に入りました。後白河法皇の周りの貴族が、次々に呼び出されています。",
    sides: [["win", "平家に近づく", "今の勝ち組"], ["lose", "後白河法皇に仕え続ける", "法皇の側"], ["mid", "関わらない", "屋敷にこもる"]],
    winText: "関白藤原基房が解官・配流され、続いて太政大臣藤原師長以下39人が官職を解かれました。後白河法皇は鳥羽殿に移され、院政は止められました。", sev: "dismiss", later: 1185 },
  { id: "jokyu", y: 1221, title: "承久の乱", src: "『吾妻鏡』承久3年条",
    lead: "後鳥羽上皇が、執権北条義時を討てという命令を出しました。都の貴族は、上皇に従うよう求められています。",
    sides: [["lose", "後鳥羽上皇に従う", "朝廷の側"], ["win", "ひそかに幕府に通じる", "鎌倉の側"], ["mid", "関わらない", "屋敷にこもる"]],
    winText: "幕府軍が都を制しました。後鳥羽上皇は隠岐へ流され、院宣を奉じた葉室光親ら、上皇方の公卿の一部が処刑されました。", sev: "death" }
];
function polChoiceEligible(s) { return isOfficial(s) && s.age >= 15 && !(s.flags.exile > 0); }
function polAffected(s) { return isNoble(s) || isOfficial(s); }
function polChoice(s, P) {
  return branch(s, "政変 ― " + P.title, P.lead, P.sides.map(([k, label, desc]) => ({
    label, desc, apply: (st) => { st.flags["pol_" + P.id] = k; return [k === "mid" && P.sev !== "none" ? "どちらにも与せず、成り行きを見守ることにしました。" : label + "ことにしました。"]; }
  })), P.src);
}
function polAuto(s, P) {
  const r = R(), winP = 0.35 + s.en / 250;
  const k = P.sev === "none" ? (r < winP ? "win" : "mid") : (r < winP ? "win" : (r < winP + 0.25 ? "lose" : "mid"));
  s.flags["pol_" + P.id] = k; s.flags["polAuto_" + P.id] = 1;
}
function exile(s, years, why, lead) {
  s.flags.exile = years; s.flags.exiledEver = 1; s.flags.exileWhy = why || "讒言";
  s.rank = Math.max(0, s.rank - 1); s.juryo = 0;
  s.wealth *= 0.6; adj(s, { en: -15 });
  const dest = pick([["kyushu", "大宰府"], ["saigoku", "土佐"], ["togoku", "伊豆"], ["saigoku", "隠岐"]]);
  s.region = dest[0];
  downLog(s, (lead || why + "の連座で、") + dest[1] + "へ左遷（流罪）となりました。位も一つ下げられ、財の多くは没収されました。", lead ? "Wikipedia「菅原道真」（藤原時平の讒言により大宰員外帥に左遷）／「解官」" : undefined);
}
function polResolve(s, P) {
  const k = s.flags["pol_" + P.id];
  if (!k || s.flags["polDone_" + P.id]) return;
  s.flags["polDone_" + P.id] = 1;
  const auto = s.flags["polAuto_" + P.id];
  const who = auto ? (s.sex === "f" ? (s.married && s.spouseAlive ? "夫の家" : "実家") : "家") : "あなた";
  log(s, P.winText, "hist", P.src);
  if (k === "win") {
    adj(s, { en: auto ? 4 : 10 });
    if (!auto && isOfficial(s) && R() < 0.5 && s.rank < rankCap(s)) { s.rank++; log(s, "勝った側についた恩賞として、" + RANKS[s.rank] + "に昇進しました。", "good"); }
    else log(s, who + "は勝った側でした。周りの態度が、少し丁寧になりました。", "good");
    if (P.id === "insei" && !auto) s.flags.inshin = 1;
    if (P.later) s.flags["polLater_" + P.id] = 1;
  } else if (k === "mid") {
    adj(s, { en: -1 });
    log(s, P.sev === "none" ? "これまでどおり摂関家に仕えています。その摂関家の力は、かつてほどではありません。" : who + "はどちらにも与しませんでした。嵐は頭の上を通り過ぎていきました。", "n");
  } else {
    if (auto) { adj(s, { en: -6 }); log(s, who + "は負けた側でした。後ろ盾を失い、肩身の狭い思いをしています。", "bad"); return; }
    const pPunish = clamp(0.35 + s.rank * 0.03, 0.3, 0.85);
    if (R() >= pPunish) { adj(s, { en: -8 }); log(s, "負けた側でしたが、処分は免れました。ただし、出世の道は細くなりました。", "bad"); return; }
    if (P.sev === "dismiss") { s.rank = Math.max(0, s.rank - 1); s.juryo = 0; adj(s, { en: -12 }); log(s, "官職を解かれました（解官）。", "bad"); return; }
    if (P.sev === "death" && s.rank >= 9 && R() < 0.4) { log(s, "謀反に加わった罪を問われ、捕らえられました。", "bad"); addRisk(s, 0.6, P.title + "の処刑", "謀反に与した罪で、斬られました。"); if (R() < 0.6) return; }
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
function epidemic(s, kind) {
  const hm = hpMult(s);
  if (kind === "hoso") {
    if (s.flags.abata) { log(s, "一度かかった者は、二度はかからないようです。あばたが、お守りの代わりになりました。", "n"); return; }
    const inf = R() < 0.5;
    if (!inf) { log(s, "幸い、うつりませんでした。", "n"); return; }
    const pd = clamp(0.3 * hm * (s.age < 10 ? 1.25 : 1), 0.08, 0.55);
    if (R() < pd) { s.forceDeath = { cause: "疱瘡（天然痘）", desc: "高い熱と全身の発疹。この時代、最も恐れられた病でした。" }; return; }
    s.flags.abata = 1; adj(s, { hp: -10 });
    log(s, "疱瘡にかかりましたが、生き延びました。顔にあばたが残りました。", "bad");
  } else if (kind === "hashika") {
    if (s.flags.hashika) return;
    if (R() < 0.6) {
      const pd = clamp((s.age < 10 ? 0.16 : 0.06) * hm, 0.02, 0.3);
      if (R() < pd) { s.forceDeath = { cause: "赤斑瘡（はしか）", desc: "体中が赤い斑点で覆われました。" }; return; }
      s.flags.hashika = 1; adj(s, { hp: -5 }); log(s, "赤斑瘡にかかりましたが、治りました。", "bad");
    }
  } else {
    const pd = clamp(0.07 * hm * (s.region === "kyo" ? 1.4 : 1), 0.02, 0.25);
    if (R() < pd) { s.forceDeath = { cause: "疫病（長徳の大疫）", desc: "身分の上下を問わず、都の誰もがかかっていました。" }; return; }
    adj(s, { hp: -6 });
  }
}

/* ---------------- 毎年のランダムイベント ---------------- */
const EVENTS = [
  // ---- 受領：造営の費えの国宛（受領成功が成り立った10世紀後期から） ----
  { p: 0.2, when: (s) => s.juryo > 0 && s.year >= 980, src: () => SRC_JOGO, fx: (s) => { const c = Math.round(Math.max(2 * sc(s), Math.max(0, s.wealth) * 0.1)); s.wealth -= c; log(s, "内裏の殿舎の造営の費えが、任国に割り当てられました（国宛）。受領の蓄えから出すしかありません（財 −" + fmtW(c) + "）。", "bad"); } },
  // ---- 農村 ----
  { p: 0.11, tag: "good_harvest", block: ["famine", "bad_harvest", "flood", "disaster", "war"], when: (s) => ["nomin", "gozoku"].includes(s.st), src: "『尾張国郡司百姓等解文』（国司による過重な徴収の訴え）", fx: (s) => { adj(s, { w: 0.9 * sc(s) }); log(s, pick(["豊作でした。増えた分は、だいたい国司が持っていきました。", "豊作でした。出挙で借りた稲を、今年は利息ごと返せました。"]), "good"); } },
  { p: 0.055, tag: "bad_harvest", block: ["good_harvest", "flood"], when: (s) => ["nomin", "gozoku", "furo"].includes(s.st), fx: (s) => { s.ytags.add("drought"); adj(s, { w: -1.2 * sc(s), hp: -4 }); log(s, "日照りでした。都の神泉苑では雨乞いの修法が行われたそうです。村には届きませんでした。", "bad"); } },
  { p: 0.055, tag: "bad_harvest", block: ["good_harvest", "drought"], when: (s) => ["nomin", "gozoku", "furo"].includes(s.st), fx: (s) => { s.ytags.add("rain"); adj(s, { w: -1.2 * sc(s), hp: -4 }); log(s, pick(["長雨で稲が腐りました。", "虫の害で、稲が一晩で枯れました。"]), "bad"); } },
  { p: 0.04, when: (s) => isRural(s) && s.st !== "genin" && !s.flags.kishin && s.st !== "furo" && !(s.flags.guard > 0), src: "『尾張国郡司百姓等解文』（988年）", fx: (s) => { adj(s, { w: -0.8 * sc(s) }); s.flags.kasei = s.year; log(s, pick(["新しい国司が着任しました。前の国司より、取り立てに熱心な方です。", "国司の使いが来て、決まりより多くの稲を取り立てていきました。尾張の百姓が訴えた手口と同じです。"]), "bad"); } },
  { p: 0.035, when: (s) => (s.st === "nomin" || s.st === "gyomin") && s.sex === "m" && s.age >= 17 && s.age < 60, src: "『養老令』賦役令／延暦14年（795）の雑徭半減", fx: (s) => { adj(s, { hp: -4 }); log(s, "国司のもとでの雑徭（ぞうよう＝年30日までの労役）に駆り出されました。国府の修理と、国司の私用の区別はつきませんでした。", "bad"); } },
  { p: 0.04, tag: "flood", block: ["good_harvest", "drought", "irrigation"], when: (s) => isRural(s) || s.st === "fushu", fx: (s) => { adj(s, { w: -0.6 * sc(s) }); if (s.st === "genin") { adj(s, { hp: -2 }); log(s, "川があふれ、主人の田が流されました。泥のかき出しに、何日も駆り出されました。", "bad"); } else log(s, s.st === "gyomin" ? "高潮で、浜の小屋と干していた網が流されました。" : "川があふれ、田が流されました。", "bad"); addRisk(s, 0.008, "洪水", "濁流は、夜に来ました。"); } },
  { p: 0.03, when: (s) => isRural(s) || s.st === "kyomin" || s.st === "fushu" || s.st === "kugutsu", src: "『今昔物語集』巻29第18話ほか（盗人の話）", fx: (s) => { adj(s, { w: -0.4 * sc(s) }); log(s, "盗賊に入られました。盗られて困るものは、あまりありませんでした。", "bad"); addRisk(s, 0.006, "盗賊に襲われて", "抵抗したのが、まずかったようです。"); } },
  { p: 0.02, when: (s) => s.age >= 6, src: "『日本霊異記』上巻第二縁", fx: (s) => log(s, "狐が女に化けて人の妻になったという昔話を、村の年寄りが繰り返し話しています。「来つ寝（きつね）」の由来だそうです。", "n") },
  { p: 0.02, when: (s) => s.age >= 6 && s.region === "kyo", src: "『大鏡』（藤原師輔の百鬼夜行）", fx: (s) => log(s, "夜の大路で百鬼夜行に出くわしかけた、という貴族の話が広まっています。尊勝陀羅尼を唱えて助かったそうです。", "n") },
  { p: 0.035, block: ["famine", "disaster", "war"], when: (s) => s.st === "gyomin", src: "『延喜式』巻24 主計上（駿河・伊豆の調の堅魚）", fx: (s) => { adj(s, { w: 0.8 }); if (s.region === "togoku") log(s, "大漁でした。鰹を干して堅魚（かたうお）にし、調として納めました。駿河や伊豆の調の定番です。", "good"); else log(s, "大漁でした。干物にして、蓄えに回しました。", "good"); } },
  { p: 0.03, when: (s) => s.st === "gyomin" && R() > s.sai / 120, fx: (s) => { log(s, "嵐で舟が壊れました。", "bad"); adj(s, { w: -0.8 }); addRisk(s, 0.02, "海難", "嵐の夜、浜に戻ってきたのは舟の板だけでした。"); } },
  { p: 0.035, when: (s) => isRural(s) && s.st !== "gyomin", fx: (s) => { adj(s, { w: -0.3 * sc(s) }); log(s, pick(["猪が田を荒らしました。", "鹿が稲穂を食べていきました。"]), "bad"); } },
  { p: 0.025, block: ["famine", "disaster"], when: (s) => isRural(s) || s.st === "fushu", src: "『今昔物語集』巻28第38話（平茸）", fx: (s) => { adj(s, { hp: 2 }); log(s, "山で平茸がたくさん採れました。信濃守が谷に落ちても手放さなかった、あの茸です。", "good"); } },
  { p: 0.025, when: (s) => isRural(s), src: "『枕草子』第一段", fx: (s) => log(s, "夏の夜、蛍がたくさん飛び交っていました。都の女房が「をかし」と書いた景色は、村ではただの夜です。", "n") },
  { p: 0.03, tag: "fest", block: ["famine", "epidemic", "war", "disaster", "drought"], when: (s) => isRural(s) && s.st !== "gyomin" && s.year >= 1000, src: "『栄花物語』巻十九「御裳着」（田植えの囃子）", fx: (s) => log(s, "田植えの日、腰鼓や笛で囃し、田植え歌を歌いながら苗を植えました。", "n") },
  { p: 0.03, when: (s) => isRural(s) && s.st !== "genin", src: "『養老令』雑令（出挙）", fx: (s) => log(s, "稲刈りのあと、収穫のかなりの分が租と出挙の返済で消えました。", "n") },
  { p: 0.04, when: (s) => isRural(s) && (s.region === "togoku" || s.region === "michinoku"), fx: (s) => { adj(s, { hp: -3 }); log(s, pick(["大雪で、家が半分埋まりました。", "冬が長く、蓄えの粟が春までもちませんでした。"]), "bad"); } },
  { p: 0.015, when: (s) => isRural(s) && (s.region === "togoku" || s.region === "michinoku") && s.age >= 10, fx: (s) => { log(s, "山で熊に出くわしました。", "bad"); addRisk(s, 0.08, "熊に襲われて", "山菜採りの帰りでした。"); } },
  { p: 0.03, when: (s) => s.age >= 6, fx: (s) => { adj(s, { hp: -1 }); log(s, "雷が近くの大木に落ちました。", "n"); } },
  { p: 0.03, tag: "irrigation", block: ["famine", "flood"], when: (s) => s.st === "gozoku", src: "藤原明衡『新猿楽記』（大名田堵・田中豊益）", fx: (s) => { adj(s, { w: 0.5 * sc(s) }); log(s, "日照りに備えて堰と用水路を整え、農具を手入れしました。『新猿楽記』に描かれた大名田堵の仕事ぶりと同じです。", "good"); } },
  // ---- 都 ----
  { p: 0.05, when: (s) => s.region === "kyo", src: "『日本紀略』ほか（京中の火事の記事）", fx: (s) => { adj(s, { w: -0.12 * Math.max(0, s.wealth) - 0.2 }); if (R() < 0.45) s.flags.fireY = s.year; log(s, s.flags.fireY === s.year ? "近所から出た火が、あなたの家にも燃え移りました。平安京は、よく燃える街です。" : "近所から火が出ました。平安京は、よく燃える街です。", "bad"); addRisk(s, 0.004, "火事", "煙が先に来ました。"); } },
  { p: 0.04, tag: "fest", block: ["epidemic", "famine", "war"], when: (s) => s.region === "kyo" && s.age >= 6, src: "『源氏物語』葵巻（御禊の日の車争い）", fx: (s) => { adj(s, { en: 1 }); log(s, "賀茂祭の行列を見物しました。『源氏物語』では、斎院の御禊の見物で牛車の場所取りの喧嘩が起きます。今年は起きませんでした。", "n"); } },
  { p: 0.03, when: (s) => s.st === "kyomin", src: "鴨長明『方丈記』", fx: (s) => log(s, "鴨川の河原に、また遺体が置かれていました。もう誰も驚きません。", "n") },
  { p: 0.05, when: (s) => s.region === "kyo" && s.year >= 938 && s.year <= 972 && s.age >= 6, src: "『日本往生極楽記』空也伝", fx: (s) => { adj(s, { toku: 2 }); log(s, "市で、空也という聖が念仏を唱えながら、井戸を掘ったり施しをしたりしています。人々は「市聖」と呼んでいます。", "n"); } },
  // ---- 貴族・官人 ----
  { p: 0.09, when: (s) => (isNoble(s) || s.st === "kanjin") && s.age >= 6, src: "『枕草子』「すさまじきもの」", fx: (s) => { adj(s, { hp: 1, en: -0.5 }); const adult = s.age >= 15 && s.sex === "m"; const top = s.st === "kugyo" || s.st === "kouzoku" || s.rank >= 14;
    log(s, pick([
      adult ? (s.st === "kanjin" ? "陰陽師に物忌みを言い渡されましたが、役所の仕事は待ってくれません。門の外で書類を受け取りました。" : "陰陽師に物忌みを言い渡され、屋敷にこもりました。出仕を休めるので、わりと助かっています。") : "陰陽師に物忌みを言い渡され、何日も屋敷から出られませんでした。",
      top ? "方違えのため、受領の屋敷に一晩泊まりました。受領は、ここぞとばかりに盛大にもてなしてくれました。" : (s.st === "kanjin" ? "方違えの宿が見つからず、知人の家の侍所の隅に泊めてもらいました。" : "方違えに知人の家へ行ったのに、何のもてなしもありませんでした。清少納言が「すさまじきもの」に挙げた仕打ちです。"),
      adult ? "夢見が悪かったので物忌みとし、出仕を取りやめました。" : "夢見が悪かったので物忌みとし、一日じゅう御簾の内で過ごしました。"]), "n"); } },
  { p: 0.045, tag: "fest", block: ["epidemic", "famine"], when: (s) => isNoble(s) && s.age >= 15, fx: (s) => {
    if ((s.st === "kugyo" || s.st === "kouzoku") && s.age >= 30 && R() < 0.5) { adj(s, { w: -1 * sc(s), en: 5 }); log(s, "自邸で歌合を催しました。歌人を左右に分け、判者を招きました。勝ち負けより、誰を招いたかが噂になりました。", "n"); return; }
    if (s.sai >= 45) { adj(s, { en: 4 }); log(s, "歌合で、あなたの歌が勝ちました。しばらく宮中の話題になりました。", "good"); }
    else { adj(s, { en: -1 }); log(s, "歌合に出ました。判者の評は「歌の姿はよろしいが、心が浅い」。負けです。", "n"); }
  } },
  { p: 0.04, when: (s) => s.st === "kanjin" && s.age >= 18 && s.sai >= 25, fx: (s) => { adj(s, { w: 0.3 * sc(s) }); log(s, "歌合に出る上役に頼まれ、歌を代わりに詠みました。勝ちました。褒められたのは上役です。", "n"); } },
  { p: 0.035, when: (s) => isNoble(s) && s.age >= 30 && s.sex === "m" && s.year >= 931, fx: (s) => { log(s, "政敵が亡くなりました。道真の一件以来、雷が鳴るたびに全員があなたを見ます。", "n"); adj(s, { toku: -1 }); } },
  { p: 0.05, tag: "fest", block: ["epidemic", "famine"], when: (s) => isNoble(s) && s.age >= 15 && s.sex === "m", fx: (s) => {
    if (s.rank >= 17) { adj(s, { w: -3 * sc(s), en: 6 }); log(s, "大臣として、正月の大饗を自邸で開きました。招いた公卿の顔ぶれが、そのまま来年の政の顔ぶれです。", "n"); return; }
    if (s.st === "kouzoku") { adj(s, { en: 2 }); log(s, "大臣家の大饗に招かれ、上座に着きました。主人より上の席なので、主人のほうが気を遣っています。", "n"); return; }
    adj(s, { w: -0.6 * sc(s), en: 2 }); log(s, s.rank >= 14 ? "大臣家の大饗に招かれました。公卿の座に着くと、酒が回ってくるのが早くなりました。" : "大臣家の大饗に招かれました。末席でした。宴の席順で、今の自分の立場がよく分かりました。", "n"); } },
  { p: 0.06, when: (s) => s.sex === "f" && isNoble(s) && s.married && s.spouseAlive, src: "藤原道綱母『蜻蛉日記』", fx: (s) => { adj(s, { en: -1 }); log(s, "夫の訪れが途絶えがちです。『蜻蛉日記』を書くなら、今です。", "bad"); } },
  { p: 0.05, when: (s) => s.flags.nyobo && s.sex === "f", fx: (s) => {
    if (s.sai >= 50) { adj(s, { en: 3 }); log(s, "雪の朝、主人に「香炉峰の雪はいかならむ」と問われ、黙って御簾を高く上げてみせました。清少納言と同じ手です。", "good", "『枕草子』「雪のいと高う降りたるを」"); }
    else { log(s, "宮仕え先で、漢字が読めないふりをしました。紫式部は「一」の字すら書けないふりをしたそうです。あなたは本当に読めません。", "n", "『紫式部日記』"); }
  } },
  { p: 0.08, when: (s) => isOfficial(s) && s.rank >= 14, fx: (s) => { adj(s, { en: 1 }); log(s, pick(["除目の夜、申文の山を前に、誰を受領にするかを決める側に座りました。門の外では、望みをかけた人たちが夜明けを待っています。", "除目のあと、受領に選ばれなかった者から、恨みがましい歌が届きました。"]), "n"); } },
  { p: 0.04, when: (s) => isOfficial(s) && s.rank < 9 && s.year >= 900, src: "三善清行『意見十二箇条』第7条", fx: (s) => log(s, "季禄（官人の給与）がなかなか届きません。三善清行も「庶官は五六年の内に一季の禄も給い難し」と訴えています。国の財政は、平安です。", "bad") },
  { p: 0.05, when: (s) => isOfficial(s) && (s.rank === 9 || s.rank === 10), src: "『今昔物語集』巻26第17話", fx: (s) => log(s, "同僚の五位が「一度でいいから、芋粥を飽きるほど食べてみたい」とこぼしていました。あなたも同じことを思っています。", "n") },
  // ---- 衛士 ----
  { p: 0.12, when: (s) => s.st === "eji", src: "大中臣能宣（異説あり）の歌（『詞花和歌集』恋上）", fx: (s) => { adj(s, { hp: -1 }); log(s, "夜通し、宮門で篝火を焚いて番をしました。「みかきもり 衛士のたく火の 夜はもえ」と、のちに貴族が歌に詠む、あの火です。", "n"); } },
  { p: 0.06, when: (s) => s.st === "eji", fx: (s) => { adj(s, { w: -0.3 }); log(s, "故郷から届くはずの食料が、今年も遅れています。", "bad"); } },
  // ---- 郎党 ----
  { p: 0.06, when: (s) => s.st === "bushi" && s.flags.rodo, fx: (s) => { adj(s, { hp: 1, en: 1 }); log(s, pick(["主人の狩りのお供をしました。獲物は主人のものです。", "毎朝、弓の稽古をしています。", "主人の館で、夜の警固につきました。"]), "n"); } },
  // ---- 僧 ----
  { p: 0.06, when: (s) => s.st === "so", src: "『紫式部日記』（中宮彰子の御産の加持）", fx: (s) => { adj(s, { toku: 2, w: 0.3 * sc(s) }); log(s, "貴族の屋敷で、物の怪調伏の加持祈祷をつとめました。物の怪は憑坐（よりまし）に移され、大声でわめいていました。", "n"); } },
  { p: 0.04, when: (s) => s.st === "so" && s.year >= 1086 && s.sex === "m", src: "『平家物語』巻一「願立」", fx: (s) => log(s, "白河法皇が「賀茂川の水、双六の賽、山法師。これぞ我が心にかなわぬもの」と嘆いているそうです。山法師とは、比叡山の僧のことです。", "n") },
  // ---- 下級官人（家業・蔵人・目代） ----
  { p: 0.14, when: (s) => s.st === "kanjin" && isOfficial(s) && kagyoOf(s) && s.year >= 900, src: "Wikipedia「官司請負制」（諸道の家業が特定の氏に固定した）", fx: (s) => { adj(s, { sai: 0.5 }); log(s, pick(kagyoOf(s).work), "n"); } },
  { p: 0.10, when: (s) => s.st === "kanjin" && s.plan && s.plan.eff.kurodo && !s.flags.kurodo6, src: "Wikipedia「蔵人」（六位蔵人は、叙爵後に受領に任じられる重要な出世コース）", fx: (s) => { if (R() < 0.3 + s.en / 300) { s.flags.kurodo6 = s.year; adj(s, { en: 6 }); riseLog(s, "六位蔵人に補されました。六位のまま殿上に上ることを許され、帝の身の回りの雑事を務めます。"); } else log(s, "蔵人の欠員が出ましたが、別の家の者が補されました。", "n"); } },
  { p: 0.5, when: (s) => s.st === "kanjin" && s.flags.kurodo6 && s.rank < 9 && s.year - s.flags.kurodo6 >= 4, src: "Wikipedia「蔵人」", fx: (s) => { s.rank = 9; s.flags.juryoHouse = 1; adj(s, { en: 6 }); riseLog(s, "六位蔵人を務め上げ、従五位下に叙されました（叙爵）。次は受領の口を待ちます。下級官人の家から、五位の壁を越えました。"); } },
  { p: 0.15, when: (s) => s.st === "kanjin" && s.plan && s.plan.eff.mokudai, src: "Wikipedia「目代」（任国へ赴かない受領が、私的な代官として家人などを派遣した）", fx: (s) => log(s, pick(["受領の目代として任国に下り、国衙の在庁官人たちを差配しました。主人の受領は、京から一歩も出ません。", "任国の百姓から、受領の取り立てがきつすぎると訴えられました。取り立てを命じたのは、京の主人です。", "任国の産物を荷車に積み、京の主人のもとへ送りました。"]), "n") },
  // ---- 中級貴族（五位蔵人・家司） ----
  { p: 0.08, when: (s) => s.st === "kizoku" && s.plan && s.plan.eff.kurodo5 && !s.flags.kurodo5, src: "Wikipedia「蔵人」（五位蔵人は勅旨や上奏を伝える秘書的な役）", fx: (s) => { if (R() < 0.25 + s.en / 250) { s.flags.kurodo5 = 1; adj(s, { en: 6 }); riseLog(s, "五位蔵人に補されました。帝の言葉を公卿に伝え、公卿の申すことを帝に取り次ぎます。寝る暇は、ありません。"); } } },
  { p: 0.12, when: (s) => s.st === "kizoku" && s.flags.kurodo5, src: "Wikipedia「蔵人」", fx: (s) => { adj(s, { hp: -1, en: 1 }); log(s, pick(["夜中に帝の言葉を預かり、左大臣の屋敷まで牛車を走らせました。", "除目の前、申文の束を帝のもとへ運びました。中身は、見なかったことにしました。"]), "n"); } },
  { p: 0.12, when: (s) => s.st === "kizoku" && ((s.plan && s.plan.eff.keishi) || (s.tier && s.tier.id === "keishi" && s.st === s.birthStatus)) && s.age >= 20, fx: (s) => { adj(s, { en: 1 }); log(s, pick(["主家の荘園から届いた年貢の目録を改めました。", "主家の姫君の裳着の支度を任されました。", "主家の大饗で、客の席次を決めました。間違えると、一生言われます。"]), "n"); } },
  // ---- 公卿（陣定・寄進・受領の奉仕） ----
  { p: 0.15, when: (s) => isNoble(s) && s.sex === "m" && s.rank >= 14, src: "Wikipedia「陣定」（公卿が外交・財政・叙位・受領任命・改元などを審議した）", fx: (s) => { adj(s, { en: 1 }); log(s, pick(["陣定に出て、受領の任命について意見を述べました。結論は、最初から決まっていました。", "陣定で、改元すべきかどうかを論じました。疫病が続いているからです。", "陣定で、ある国の受領から出された税の減免の願いを審議しました。"]), "n"); } },
  { p: 0.06, when: (s) => isNoble(s) && (s.rank >= 12 || s.st === "kugyo") && s.year >= 1000 && s.age >= 25, src: "Wikipedia「開発領主」（開発領主は中央の有力貴族や寺社に開発田地を寄進した）", fx: (s) => { adj(s, { w: 4 * sc(s) }); log(s, "地方の開発領主から、田を寄進したいという申し出が来ました。名前を貸すだけで、年貢の一部が毎年届きます。", "good"); } },
  { p: 0.06, when: (s) => isNoble(s) && s.sex === "m" && s.rank >= 14, src: "Wikipedia「法成寺」（道長の寺は諸国受領の奉仕を受けて建てられた）", fx: (s) => { adj(s, { w: 3 * sc(s), en: 1 }); log(s, "受領たちが、任国の絹や米を届けてきました。見返りは、次の除目です。", "n"); } },
  { p: 0.5, when: (s) => s.st === "kizoku" && s.sex === "f" && s.tier && s.tier.id === "juryo" && s.st === s.birthStatus && s.age >= 7 && s.age <= 13 && !s.flags.ninkoku, src: "Wikipedia「更級日記」（受領の父の任期が終わり、1020年に上総から帰京した少女時代）", fx: (s) => { s.flags.ninkoku = 1; log(s, "受領の父について任国へ下り、地方で数年を過ごしました。都の物語の話を聞くたび、早く帰りたくてたまりません。菅原孝標の娘も、上総でそうして過ごしました。", "n"); } },
  // ---- 国ごとの調と土地柄 ----
  { p: 0.2, when: (s) => ["nomin", "gozoku", "gyomin"].includes(s.st) && kuniOf(s) && s.region === s.birthRegion && s.age >= 10 && s.year < 1000 && !s.flags.choSeen, src: (s) => choSrc(kuniOf(s)), fx: (s) => { s.flags.choSeen = 1; log(s, choText(kuniOf(s)), "n"); } },
  { p: 0.12, when: (s) => isRural(s) && s.region === "togoku" && s.age >= 8 && !s.flags.komahiki, src: "Wikipedia「駒牽」（毎年8月、信濃・甲斐・武蔵・上野の勅旨牧から貢進された馬を、天皇の御前で披露した。逢坂関では駒迎えも行われた）", fx: (s) => { s.flags.komahiki = 1; log(s, "八月、東国の御牧で育てられた馬が、都へ牽かれていきました。都では駒牽といって、帝が御前で馬を御覧になるそうです。逢坂の関まで、迎えの使いが出るといいます。馬のほうが、あなたより大事にされています。", "n"); } },
  { p: 0.1, when: (s) => isRural(s) && s.region === "kinai" && s.year >= 1100 && s.age >= 8 && !s.flags.goso, src: "Wikipedia「強訴」（南都北嶺と呼ばれた興福寺と延暦寺は強訴の常連で、興福寺は春日大社の神木を、延暦寺は日吉大社の神輿を担いで朝廷に要求を突きつけた）", fx: (s) => { s.flags.goso = 1; log(s, "興福寺の僧たちが、春日の神木を担いで都へ向かう列が、村の近くを通りました。神木を担いでいるので、誰も止められません。強訴と呼ぶそうです。", "n"); } },
  // ---- 皇族（親王任国・斎王） ----
  { p: 0.12, when: (s) => s.st === "kouzoku" && s.sex === "m" && !s.flags.shisei && s.flags.genpuku && s.age >= 25 && s.year >= 812 && !s.flags.kyo && !s.flags.tenno && !s.flags.togu, src: "Wikipedia「式部卿」（812年から四品以上の親王が任じられる慣例となった。中務卿も四品以上の親王から選ばれた）", fx: (s) => { s.flags.kyo = R() < 0.5 ? "式部卿" : "中務卿"; adj(s, { en: 4 }); log(s, s.flags.kyo === "式部卿" ? "式部卿に任じられました。文官の人事と大学寮を司る式部省の長官で、弘仁3年（812）から、四品以上の親王が任じられる慣例になりました。「式部卿宮」と呼ばれます。" : "中務卿に任じられました。中務省の長官も、四品以上の親王から選ばれる官です。「中務卿宮」と呼ばれます。", "good"); } },
  { p: 0.004, when: (s) => s.st === "kouzoku" && s.sex === "m" && !s.flags.shisei && s.age >= 6 && s.age <= 24 && !s.flags.togu && !s.flags.tenno && !s.flags.haitaishi, src: "Wikipedia「立太子」", fx: (s) => { s.flags.togu = 1; s.flags.toguEver = 1; adj(s, { en: 15 }); log(s, "立太子の儀が行われ、皇太子（東宮）に立てられました。兄弟は大勢いるなかで、あなたが選ばれました。", "good"); } },
  { p: 0.08, when: (s) => s.flags.togu && !s.flags.tenno && s.st === "kouzoku", src: "Wikipedia「大極殿」（高御座が据えられ、即位の大礼が行われた。1177年に焼失）", fx: (s) => { s.flags.togu = 0; s.flags.tenno = 1; adj(s, { en: 20 }); log(s, "帝が位を譲り、あなたが即位しました。" + (s.year < 1177 ? "大極殿の高御座で、即位の儀が行われました。" : "即位の儀が行われました。大極殿は、安元3年（1177）の大火で焼けたままです。"), "good"); } },
  { p: 0.025, when: (s) => s.flags.togu && !s.flags.tenno && s.st === "kouzoku", fx: (s) => { s.flags.togu = 0; s.flags.haitaishi = 1; adj(s, { en: -15 });
    if (s.year < 1000) log(s, "政争に巻き込まれ、皇太子を廃されました。承和9年（842）の承和の変では、皇太子の恒貞親王が廃され、のちに出家しています。", "bad", "Wikipedia「恒貞親王」");
    else log(s, "後ろ盾を失い、自ら皇太子の位を退くことになりました。三条天皇の皇子・敦明親王は、藤原道長の圧力の前に皇太子を辞し、代わりに小一条院の号と准太上天皇の待遇を受けました（1017年）。", "bad", "Wikipedia「敦明親王」"); } },
  { p: 0.1, when: (s) => s.flags.tenno && !s.flags.joko && s.st === "kouzoku", fx: (s) => { s.flags.joko = 1; adj(s, { hp: 2 }); log(s, "位を譲り、太上天皇（上皇）となりました。" + (s.year >= 1086 ? "譲位したあとに政を執る上皇もいます（院政）。" : "内裏を出て、院の御所に移りました。"), "n"); } },
  { p: 0.007, when: (s) => s.st === "kouzoku" && s.sex === "f" && !s.married && !s.flags.kisaki && !s.flags.junbo && !(s.flags.saio > 0) && s.year >= 1091 && s.age >= 8 && s.age <= 40, src: "Wikipedia「媞子内親王」（1091年、堀河天皇の准母として中宮に立てられた。1093年に院号宣下、郁芳門院）／「女院」", fx: (s) => { s.flags.junbo = 1; adj(s, { en: 20 }); log(s, "幼い帝の准母（母代わり）として、后に立てられました。帝の妃ではない、称号だけの后です。白河院の皇女・媞子内親王が、堀河天皇の准母として中宮に立てられたのが始まりです（1091年）。", "good"); } },
  { p: 0.25, when: (s) => s.st === "kouzoku" && s.sex === "f" && s.flags.junbo && !s.flags.nyoin && s.year >= 1093, src: "Wikipedia「媞子内親王」（1093年、院号宣下。郁芳門院）", fx: (s) => { s.flags.nyoin = 1; adj(s, { en: 10 }); log(s, "院号を宣下され、女院となりました。太上天皇（院）に準ずる待遇を受けます。媞子内親王も、准母立后の二年後に郁芳門院となりました。", "good"); } },
  { p: 0.02, when: (s) => s.st === "kouzoku" && s.sex === "f" && !s.married && s.flags.nyoinRyo && !s.flags.nyoin && s.year >= 1161 && s.age >= 20, src: "Wikipedia「八条院暲子内親王」（初めて后位を経ずに女院となった）／「女院」（応保元年の院号宣下）", fx: (s) => { s.flags.nyoin = 1; adj(s, { en: 10 }); log(s, "后の位を経ないまま、院号を宣下されて女院となりました。応保元年（1161）、鳥羽院の皇女・暲子内親王が八条院となったのが初めての例です。", "good"); } },
  { p: 0.3, when: (s) => s.st === "kouzoku" && s.sex === "m" && !s.flags.shisei && s.age >= 20 && s.year >= 826 && !s.flags.taishu, src: "Wikipedia「親王任国」（826年から、常陸・上総・上野の守には親王が任じられ太守と称した。現地へは赴かず、実務は介が執った）", fx: (s) => { s.flags.taishu = pick(["常陸", "上総", "上野"]); adj(s, { en: 3 }); log(s, s.flags.taishu + "太守に任じられました。任国へは行きません。国の実務は介が取り仕切り、あなたには収入だけが届きます。", "good"); } },
  { p: 0.12, when: (s) => s.flags.saio > 0, fx: (s) => log(s, pick(s.flags.saioKind === "ise" ? ["斎宮で、神に仕える日々を送りました。都の話は、伊勢までなかなか届きません。", "斎宮で、潔斎の日々を送りました。"] : ["紫野の斎院で、神に仕える日々を送りました。", "賀茂祭の日、斎院として行列に加わりました。都じゅうの人が、あなたを見ています。"]), "n") },
  // ---- 漁民 ----
  { p: 0.10, when: (s) => s.st === "gyomin" && s.age >= 10, fx: (s) => log(s, pick(["破れた網を、冬のあいだずっと繕いました。", "獲れた魚を開いて、浜で干しました。", "海が荒れて、十日も漁に出られませんでした。", "夜明け前に舟を出し、昼前には戻りました。今日の海は機嫌がよかったのです。"]), "n") },
  { p: 0.05, when: (s) => s.st === "gyomin" && s.tier && s.tier.id === "fune" && s.st === s.birthStatus && s.age >= 20, fx: (s) => { adj(s, { w: 0.6 }); log(s, "自分の舟に村の若者を乗せて漁に出ました。獲れた魚は、舟の持ち主のあなたが多めに取ります。", "n"); } },
  { p: 0.05, when: (s) => s.st === "gyomin" && s.tier && s.tier.id === "poor" && s.st === s.birthStatus && s.age >= 15, fx: (s) => { adj(s, { w: -0.2 }); log(s, "人の舟に乗って漁に出ました。分け前は、舟の持ち主が決めます。", "n"); } },
  { p: 0.10, when: (s) => s.flags.jisai && s.married && s.spouseAlive && s.age >= 25, fx: (s) => { adj(s, { w: -0.3 * sc(s) }); log(s, pick(["元妻と次の妻のあいだで、正月の装束の格をめぐって揉めました。", "次の妻の家に通う夜が続き、元妻からの文が冷たくなりました。", "次の妻が、家の帳面と蔵の鍵をしっかり握っています。助かっています。"]), "n"); } },
  { p: 0.04, when: (s) => (s.st === "gozoku" || s.st === "kanjin") && s.region === "togoku" && s.year >= 940 && s.year <= 990 && s.age >= 15, src: "Wikipedia「平仮名」（山梨県のケカチ遺跡から、平仮名で和歌を刻んだ10世紀半ばの皿が出土。国司ら官人の赴任で地方にも伝わった）", fx: (s) => { adj(s, { sai: 1 }); log(s, "国司の館の宴で、仮名で和歌を書きつけた皿を見ました。都の文字が、東国にも届きはじめています。", "n"); } },
  { p: 0.15, when: (s) => s.st === "kouzoku" && s.sex === "f" && s.year >= 1130 && s.age >= 3 && !s.flags.nyoinRyo, src: "Wikipedia「八条院暲子内親王」（1140年、4歳で父の鳥羽法皇から荘園を譲られ、母の美福門院からの相続とあわせて全国二百数十か所の八条院領となった）", fx: (s) => { s.flags.nyoinRyo = 1; s.wealth += 40 * sc(s) / 6; adj(s, { en: 6 }); log(s, "父の院から、院の御願寺の荘園をいくつも譲られました。全国の荘園から、年貢があなたの御所へ届きます。鳥羽院の皇女・八条院は、四歳で荘園を譲られ、のちに二百数十か所の荘園を持ちました。", "good"); } },
  // ---- 乳母と乳母子 ----
  { p: 0.12, when: (s) => s.menoto && s.age >= 3 && s.age < 13, src: "Wikipedia「乳母」（養い子にとって乳母の子は乳母子・乳兄弟と呼ばれ、格別な絆で結ばれた）", fx: (s) => { adj(s, { en: 0.5 }); log(s, pick(["乳母子の「" + menotoName(s) + "」と、庭の池で遊びました。乳母に見つかって、二人とも叱られました。", "乳母に抱かれて眠りました。母より、乳母の声のほうが耳になじんでいます。", "乳母子の「" + menotoName(s) + "」が、あなたの代わりに叱られてくれました。"]), "n"); } },
  { p: 0.08, when: (s) => s.menoto && s.menoto.alive && s.age >= 15 && s.age < 60, src: "Wikipedia「乳母」（院政期の院近臣には、乳母の縁故で取り立てられた者がいた）", fx: (s) => { adj(s, { en: 2 }); log(s, s.sex === "m" ? pick(["乳母子の「" + menotoName(s) + "」が、あなたの文使いから屋敷の差配まで、黙って引き受けてくれます。", "乳母子の「" + menotoName(s) + "」が、あなたの悪口を言った者の名前を、こっそり教えてくれました。"]) : pick(["乳母子の「" + menotoName(s) + "」が、通ってくる男の素性を調べてきてくれました。", "乳母子の「" + menotoName(s) + "」だけが、あなたの愚痴を最後まで聞いてくれます。"]), "n"); } },
  { p: 0.02, when: (s) => s.menoto && s.menoto.alive && s.age >= 20, fx: (s) => { s.menoto.alive = false; adj(s, { hp: -3 }); log(s, "乳母子の「" + menotoName(s) + "」が亡くなりました。乳兄弟を亡くすのは、兄弟を亡くすのとはまた別の寂しさです。", "bad"); } },
  // ---- 地方豪族 ----
  { p: 0.10, when: (s) => s.st === "gozoku" && s.tier && s.tier.id === "gunji" && s.st === s.birthStatus && s.age >= 18 && s.year < 1000, src: "Wikipedia「郡司」（豪族の私的居館が郡衙として用いられた郡家）", fx: (s) => { adj(s, { en: 1 }); log(s, pick(["館（郡家）に百姓たちが集まり、租の納め方について訴えを聞きました。", "郡内の村々を回り、田植えの具合を見て回りました（勧農）。", "正倉に納められた稲の数を、帳面と突き合わせました。合いませんでした。"]), "n"); } },
  { p: 0.05, when: (s) => s.st === "gozoku" && s.age >= 18, src: "Wikipedia「国司」（任期4年）", fx: (s) => { adj(s, { w: -0.5 * sc(s), en: 1 }); log(s, "新しい国司が着任したので、あいさつに伺いました。手土産の量で、この先四年が決まります。", "n"); } },
  { p: 0.06, when: (s) => s.st === "gozoku" && s.age >= 20, src: "Wikipedia「下人」", fx: (s) => { adj(s, { w: -0.3 * sc(s) }); log(s, pick(["家の下人が一人、夜のうちに逃げました。", "下人たちに田植えをさせました。あなたは畦から見ているだけです。", "下人の一人が、自由の身にしてほしいと願い出てきました。聞かなかったことにしました。"]), "n"); } },
  { p: 0.05, when: (s) => s.st === "gozoku" && s.age >= 12, src: "Wikipedia「郡司」（郡司層は馬を飼い、古代から続く武力を保持した）", fx: (s) => { adj(s, { en: 1 }); log(s, "館の厩に、また一頭、馬が増えました。郡司の家は、昔から馬を飼っています。", "n"); } },
  { p: 0.05, when: (s) => s.st === "gozoku" && s.tier && s.tier.id === "gunji" && s.st === s.birthStatus && s.year >= 900 && s.year < 1050, src: "Wikipedia「郡司」（郡司の徴税権や出挙の権限、正倉の管理が国司へ移り、郡司層は没落していった）", fx: (s) => { adj(s, { en: -2 }); log(s, "国司が、郡の正倉の管理を取り上げました。郡司の家の力は、年々削られていきます。", "bad"); } },
  { p: 0.12, when: (s) => s.st === "gozoku" && s.flags.kaiYears >= 2 && !s.flags.kaiLost, src: "Wikipedia「開発領主」", fx: (s) => log(s, pick(["切り開いた田に、今年も稲が実りました。", "開いた田に水を引く溝を、もう一本掘らせました。", "隣の開発領主と、田の境目でにらみ合っています。"]), "n") },
  { p: 0.05, when: (s) => s.st === "gozoku" && s.flags.kaiYears >= 3 && !s.flags.kugen, src: "Wikipedia「開発領主」「公験」（開発した田地は国衙が発行する公験で認められ、子孫に伝えた）", fx: (s) => { s.flags.kugen = 1; adj(s, { en: 2 }); log(s, "国衙から、開いた田の公験（証明書）を受け取りました。子々孫々、大切に伝えます。", "good"); } },
  { p: 0.04, when: (s) => s.st === "gozoku" && s.flags.kaiYears >= 3 && !s.flags.shokan && !s.flags.kaiLost && s.year >= 950, src: "Wikipedia「開発領主」（国司が交代すると認可を取り消される可能性があった）", fx: (s) => { if (R() < 0.4) { s.flags.kaiLost = 1; adj(s, { en: -3 }); log(s, "新しい国司が、前の国司の認めた開発を取り消し、田を公領に戻すと言い出しました。", "bad"); } else log(s, "新しい国司が、開いた田の帳面を念入りに調べていきました。", "n"); } },
  // ---- 俘囚 ----
  { p: 0.10, when: (s) => s.st === "fushu" && s.region !== "michinoku" && s.year < 950 && s.age >= 6, src: "Wikipedia「俘囚」（俘囚料の支給と庸・調の免除）", fx: (s) => { adj(s, { w: 0.3 }); log(s, "国司から、俘囚料の稲が届きました。庸も調もかかりません。それを、隣の公民たちは面白く思っていません。", "n"); } },
  { p: 0.06, when: (s) => s.st === "fushu" && s.age >= 10, src: "Wikipedia「俘囚」（公民百姓との摩擦）", fx: (s) => { adj(s, { en: -1 }); log(s, pick(["村の公民と、狩り場をめぐって言い争いになりました。「夷俘のくせに」と言われました。", "市で、公民の男に売り物を値切られ、最後は罵られました。", "子どもたちが、あなたの言葉の訛りを真似して笑いました。"]), "bad"); } },
  { p: 0.04, when: (s) => s.st === "fushu" && s.region !== "michinoku" && s.year >= 800 && s.year < 950, src: "Wikipedia「俘囚」（介以上の国司が俘囚専当を兼ねた）", fx: (s) => log(s, "俘囚専当の国司が見回りに来て、暮らしぶりを帳面に書き付けていきました。", "n") },
  { p: 0.06, when: (s) => s.st === "fushu" && s.tier && s.tier.id === "osa" && s.st === s.birthStatus && s.year >= 812 && s.age >= 25, src: "Wikipedia「俘囚」（812年、夷俘長に刑罰権を与えた）", fx: (s) => { adj(s, { en: 2 }); log(s, "夷俘長の家の者として、仲間どうしの争いを裁きました。公民の役人は、口を出しません。", "n"); } },
  { p: 0.10, when: (s) => s.st === "fushu" && s.age >= 12, src: "Wikipedia「俘囚」（狩猟と武芸の訓練が認められた）", fx: (s) => { adj(s, { hp: 0.5, w: 0.2 }); log(s, pick(["鹿を仕留めました。皮は売り、肉は皆で分けました。", "馬を駆けさせながら、弓を引く稽古をしました。", "雪の山で、兎を追いました。"]), "n"); } },
  { p: 0.05, when: (s) => s.st === "fushu" && s.region === "kyushu" && s.year < 900 && s.sex === "m" && s.age >= 16 && s.age < 50, src: "Wikipedia「俘囚」（九州の軍事力の備えとされ、防人より戦闘能力が高いと評価された）", fx: (s) => { adj(s, { en: 2 }); log(s, "九州の守りに駆り出されました。弓と馬の腕は、防人より頼りになると言われています。", "n"); addRisk(s, 0.006, "九州の守りの最中に", "海の向こうから来たのは、敵ではなく嵐でした。"); } },
  { p: 0.05, when: (s) => s.st === "fushu" && s.region !== "michinoku" && s.age >= 15, fx: (s) => log(s, pick(["雪の深い陸奥の山を、夢に見ました。", "陸奥の言葉で歌う歌を、子どもに教えました。", "移されてきた土地の夏は、暑すぎます。"]), "n") },
  { p: 0.03, when: (s) => s.st === "fushu" && s.age >= 20 && s.year < 950, src: "Wikipedia「吉弥侯部」（俘囚の吉弥侯部氏が称えられ、位や姓を賜った記事）", fx: (s) => { adj(s, { en: 5 }); log(s, "国司に行いを褒められ、位を授かりました。俘囚が称えられた記事は、国史にときどき載っています。", "good"); } },
  { p: 0.06, when: (s) => s.st === "fushu" && s.region === "michinoku" && s.year >= 1000 && s.year < 1062 && s.age >= 14, src: "Wikipedia「安倍頼時」（陸奥国奥六郡を治めた俘囚長）", fx: (s) => log(s, "安倍氏の館に、毛皮と馬を納めに行きました。奥六郡で一番えらいのは、国司ではなく安倍氏です。", "n") },
  // ---- 傀儡子・遊女 ----
  { p: 0.08, when: (s) => s.st === "kugutsu" && s.age >= 8, src: "Wikipedia「傀儡子」（大江匡房『傀儡子記』：労働もせず、支配も受けず）", fx: (s) => log(s, pick(["戸籍もなく、田もなく、課役もありません。そのかわり、誰も守ってはくれません。", "国司の役人が一座を見て、課役をかけようか迷い、結局あきらめて帰りました。"]), "n") },
  { p: 0.10, when: (s) => s.st === "kugutsu" && s.region !== "kinai" && s.age >= 8, fx: (s) => { adj(s, { w: 0.2 }); log(s, pick(["宿駅で、旅の武士たちの前で芸をしました。", "雨で足止めされ、宿で七日を過ごしました。稼ぎはありません。", "峠を越えて、次の宿へ移りました。"]), "n"); } },
  { p: 0.06, when: (s) => s.st === "kugutsu" && s.region === "togoku" && s.year >= 1100 && s.age >= 10, src: "Wikipedia「青墓宿」（平安時代末期から遊女や傀儡子が多くいた東山道の宿駅）", fx: (s) => log(s, "美濃の青墓の宿に落ち着きました。ここには、同じ道の者が大勢います。", "n") },
  { p: 0.08, when: (s) => s.st === "kugutsu" && s.region === "kinai" && s.sex === "f" && s.age >= 13, src: "Wikipedia「遊女」（淀川水系の水運で栄えた江口・神崎の遊女）", fx: (s) => { adj(s, { w: 0.3 }); log(s, pick(["淀川を上り下りする舟に小舟で漕ぎ寄せ、歌を聞かせました。", "国司として西へ下る一行の舟が、今日は江口に泊まります。忙しくなりそうです。"]), "n"); } },
  { p: 0.07, when: (s) => s.st === "kugutsu" && s.sex === "m" && s.age >= 12, src: "Wikipedia「傀儡子」（男性は奇術や剣舞や相撲や滑稽芸を行った）", fx: (s) => { adj(s, { w: 0.2 }); log(s, pick(["剣を投げ上げる芸と、木の人形を操る芸を見せ、見物人から米や布をもらいました。", "宿の庭で相撲を取って見せました。勝ったのは、打ち合わせどおり客の側です。", "人形に滑稽なしぐさをさせて、子どもたちを笑わせました。"]), "n"); } },
  { p: 0.05, when: (s) => s.st === "kugutsu" && s.year >= 1140 && s.age >= 12, src: "Wikipedia「梁塵秘抄」（後白河法皇は少年のときより今様を好んだ）", fx: (s) => { adj(s, { en: 1 }); log(s, "都の貴族のあいだで、今様が大流行しています。歌える者は、どこでも呼ばれます。", "n"); } },
  { p: 0.03, when: (s) => s.st === "kugutsu" && s.year >= 1150 && s.age >= 20, src: "『梁塵秘抄』（Wikipedia「梁塵秘抄」）", fx: (s) => log(s, "遊ぶ子どもたちの声を聞いて、ある今様を口ずさみました。「遊びをせんとや生れけむ、戯れせんとや生れけん」。", "n") },
  { p: 0.04, when: (s) => s.st === "kugutsu" && s.flags.settled !== 1 && s.age >= 10, fx: (s) => { adj(s, { w: -0.3 }); log(s, "旅の途中で、盗賊に荷を奪われました。", "bad"); addRisk(s, 0.008, "旅の途中で盗賊に", "峠には、芸を見る気のない者もいました。"); } },
  { p: 0.3, when: (s) => s.st === "so" && s.plan && s.plan.id === "s_kanjin", fx: (s) => log(s, "勧進帳を手に、堂の修理の寄進を募って家々を回りました。" + kanjinNote(), "n") },
  // ---- 下人（追加） ----
  { p: 0.12, when: (s) => s.st === "genin" && geninMaster(s) === "kizoku" && s.age >= 8, fx: (s) => { adj(s, { hp: -0.3 }); log(s, pick(["主人の牛車の供をして、内裏の門の外で一日待ちました。", "屋敷の宴の支度で、三日寝ずに働きました。宴の料理は、一口も回ってきません。", "主人の文を届けに走りました。返事を待つあいだ、相手の屋敷の下人と世間話をしました。", "主人が物忌みで屋敷にこもったので、出入りする人を門で追い返しました。"]), "n"); } },
  { p: 0.12, when: (s) => s.st === "genin" && geninMaster(s) === "tera" && s.age >= 8, fx: (s) => { adj(s, { toku: 0.5, hp: -0.3 }); log(s, pick(["法会の支度で、堂の床を磨きました。", "寺の田を耕しました。米は僧たちが食べます。", "寺の荘園まで、年貢の催促の使いに出されました。", "僧が読む経を、門の外で聞いていました。意味は分かりません。"]), "n"); } },
  { p: 0.12, when: (s) => s.st === "genin" && (geninMaster(s) === "gozoku" || geninMaster(s) === "tato") && s.age >= 8, src: "Wikipedia「下人」（職務は耕作・雑務・馬引きなど）", fx: (s) => { adj(s, { hp: -0.4 }); log(s, pick(["主人の田を耕しました。自分の田はありません。", "主人の馬に飼い葉をやりました。", "主人の館の塀を直しました。", "日が暮れても、主人の田の水見を続けました。"]), "n"); } },
  { p: 0.08, when: (s) => s.st === "genin" && s.children.some(c => c.alive && !c.out && s.year - c.y >= 7 && s.year - c.y <= 14), src: "Wikipedia「下人」（売買・譲渡・相続の対象であり、子孫も代々主家に仕えた）", fx: (s) => { const c = s.children.find(c => c.alive && !c.out && s.year - c.y >= 7 && s.year - c.y <= 14); c.out = 1; adj(s, { hp: -3 }); log(s, "子が、主人の娘の嫁ぎ先へ譲られていきました。下人の子は、主人の財産です。見送ることだけは、許されました。", "bad"); } },
  { p: 0.08, when: (s) => s.st === "genin" && s.age >= 8, fx: (s) => { adj(s, { hp: -0.5 }); log(s, pick(["主人の子の子守をしました。主人の子は、あなたの子より良いものを食べています。", "主人の家の婚礼の支度に追われました。", "主人の家の屋根を葺き替えました。自分の小屋の屋根は、雨漏りしたままです。", "夜明け前から水を汲み、薪を割りました。"]), "n"); } },
  { p: 0.05, when: (s) => s.st === "genin" && s.age >= 14 && (!s.flags.trusted || R() < 0.4), fx: (s) => { adj(s, { hp: -3 }); log(s, "主人の機嫌が悪く、理由もなく打たれました。", "bad"); } },
  // ---- 僧（追加） ----
  { p: 0.5, when: (s) => s.st === "so" && s.flags.rozan > s.age, fx: (s) => { adj(s, { sai: 1, toku: 1, hp: -0.5 }); log(s, pick(["籠山の一年。冬の比叡山は、骨まで冷えます。", "籠山の一年。経を読み、論義の稽古をし、薪を割りました。", "籠山の一年。山の下で何が起きているのか、ほとんど聞こえてきません。"]), "n"); } },
  { p: 0.15, when: (s) => s.st === "so" && s.flags.nisso === 1, fx: (s) => { s.flags.nisso = 2; adj(s, { en: 4 }); log(s, "宋から生きて帰りました。持ち帰った経典を見に、都から人が訪ねてきます。", "good"); } },
  { p: 0.05, when: (s) => s.st === "so" && s.year >= 1007, src: "Wikipedia「経塚」（寛弘4年＝1007年、藤原道長が金峯山に経を埋めた）", fx: (s) => { adj(s, { toku: 2 }); log(s, "経を銅の筒に納めて土に埋める、経塚づくりを手伝いました。仏の教えが廃れる末の世に備えて、経を残しておくのだそうです。", "n"); } },
  { p: 0.14, when: (s) => s.st === "so", fx: (s) => { adj(s, { toku: 0.5 }); log(s, pick(s.flags.shido ? ["家々の門に立って托鉢しました。米をくれる家もあれば、水をかけてくる家もありました。", "道ばたの行き倒れに、念仏を唱えてやりました。", "橋の修理を手伝い、そのかわりに食べ物をもらいました。"] : ["朝夕の勤行を欠かさず続けました。", "寺の薪割りと水汲みに一年を費やしました。修行とは、だいたいこういうものです。", "師の僧の身の回りの世話をしました。", "経蔵の経を虫干ししました。"]), "n"); } },
  { p: 0.06, when: (s) => s.st === "so" && s.sex === "m" && !s.flags.shido && s.age >= 25, fx: (s) => { adj(s, { en: 1.5 }); log(s, "貴族の屋敷の法会で、説経の講師を務めました。御簾の向こうで、女房たちが何かささやき合っていました。", "n"); } },
  { p: 0.06, when: (s) => s.st === "so" && s.sex === "f", fx: (s) => { adj(s, { toku: 1 }); log(s, pick(["ほかの尼たちと、亡き人の供養の花を摘みました。", "尼になってから、かえって訪ねてくる人が増えました。昔の知り合いが、身の上話をしにきます。", "髪を肩のあたりで切りそろえた尼削ぎの頭にも、すっかり慣れました。"]), "n"); } },
  { p: 0.08, when: (s) => s.st === "so", fx: (s) => { adj(s, { toku: 1, en: 1 }); log(s, pick(["村の家に招かれて、亡き人のために経を読みました。", "寺の法会で、ほかの僧たちと声を合わせて経を読みました。", "夏のあいだ寺にこもって、修行に打ち込みました。"]), "n"); } },
  { p: 0.08, when: (s) => s.st === "so" && s.year >= 986 && !s.flags.shido, src: "Wikipedia「二十五三昧会」（986年に比叡山横川で結成された念仏結社）", fx: (s) => { adj(s, { toku: 2 }); log(s, "毎月十五日、仲間の僧と集まって念仏を唱えました。臨終のときは互いに助け合って念仏する約束です。", "n"); } },
  { p: 0.06, when: (s) => s.st === "so" && s.flags.nobleMonk, fx: (s) => { adj(s, { w: 4 * sc(s) }); log(s, "寺の荘園から年貢が届きました。僧も、食べていかねばなりません。", "good"); } },
  { p: 0.05, when: (s) => s.st === "so" && s.flags.shido, fx: (s) => log(s, pick(["戒壇で授戒していない私度僧なので、どこの寺にも正式には迎えられません。", "国司の役人に、課役逃れの私度僧ではないかと問いただされました。そのとおりです。"]), "bad") },
  { p: 0.05, when: (s) => s.st === "so" && s.flags.deshi, fx: (s) => { adj(s, { en: 2 }); log(s, "弟子が、経を一巻そらで読めるようになりました。", "good"); } },
  // ---- 武士（追加） ----
  { p: 0.08, when: (s) => s.st === "bushi", fx: (s) => { adj(s, { hp: 0.5, en: 1 }); log(s, pick(["郎党を連れて狩りに出ました。獲った鹿は皆で分けました。", "馬の世話をしました。武士にとって、馬は財そのものです。", "弓の弦を張り替え、矢を作りました。"]), "n"); } },
  { p: 0.05, when: (s) => s.st === "bushi" && !s.flags.rodo && s.year >= 900, src: "Wikipedia「在庁官人」", fx: (s) => { adj(s, { en: 2, w: 1 * sc(s) }); log(s, "国衙に呼ばれ、年貢の取り立てに立ち会いました。国司は、土地の武士の力を頼みにしています。", "n"); } },
  { p: 0.04, when: (s) => s.st === "bushi" && s.flags.oryoshi, src: "Wikipedia「押領使」", fx: (s) => { adj(s, { en: 2 }); log(s, "押領使として国内を見回りました。盗賊は、あなたの名を聞くと逃げるようになりました。", "good"); addRisk(s, 0.01, "盗賊の待ち伏せ", "見回りの帰り道、矢が飛んできました。"); } },
  // ---- 京の庶民（追加） ----
  { p: 0.05, when: (s) => s.region === "kyo" && s.year >= 970 && s.age >= 6, tag: "fest", src: "Wikipedia「祇園祭」（祇園御霊会。869年に始まり、970年から毎年）", fx: (s) => { adj(s, { en: 1 }); log(s, "祇園の御霊会の行列を見物しました。疫病をもたらす御霊を鎮めるための祭りです。", "n"); } },
  { p: 0.04, when: (s) => s.region === "kyo", tag: "flood", block: ["drought"], src: (s) => s.year >= 1086 ? "『平家物語』巻一「願立」" : undefined, fx: (s) => { adj(s, { w: -0.3 * sc(s), hp: -2 }); log(s, s.year >= 1086 ? "大雨で鴨川があふれ、家が水に浸かりました。白河院が「賀茂川の水」を思いどおりにならぬものの筆頭に挙げた、あの川です。" : "大雨で鴨川があふれ、家が水に浸かりました。", "bad"); } },
  { p: 0.08, when: (s) => s.st === "kyomin" && s.plan && s.plan.eff.yashiki, src: "Wikipedia「牛車」（牛車の牛を引く牛飼童と、車の両脇につく車副が従った）", fx: (s) => { adj(s, { en: 1 }); log(s, pick(["主人の牛車の牛を引いて、内裏まで供をしました。", "屋敷の庭の掃除と、宴の支度に追われました。", "主人の使いで、手紙を届けに走りました。返事は、もらえませんでした。"]), "n"); } },
  { p: 0.06, when: (s) => s.st === "kyomin" && s.plan && s.plan.id === "p_shoku", fx: (s) => { adj(s, { sai: 1 }); log(s, pick(["親方に、牛車の車輪の削り方を教わりました。", "親方に叱られながら、檜皮の葺き方を覚えました。", "鍛冶場で、ふいごを踏み続けました。"]), "n"); } },
  // ---- 衛士（追加） ----
  { p: 0.07, when: (s) => s.st === "eji", src: "『山川 日本史小辞典』「衛士」（宮中の警備のほか、京中の治安維持にもあたった）", fx: (s) => { log(s, "夜の京を見回る番に当たりました。暗がりには、盗賊が潜んでいます。", "n"); addRisk(s, 0.02, "夜警で盗賊に斬られて", "松明を持っていたので、向こうからはよく見えました。"); } },
  { p: 0.08, when: (s) => s.st === "eji", src: "『山川 日本史小辞典』「衛士」（公民に課された過酷な徭役労働の一種）", fx: (s) => { adj(s, { hp: -4 }); log(s, pick(["雨の夜も雪の夜も、門の前に立ち続けました。咳が止まりません。", "役所の下働きにまで駆り出され、休む間がありません。", "同じ宿所の衛士が、熱を出して寝込みました。あなたも、少し熱っぽい気がします。"]), "bad"); } },
  { p: 0.05, when: (s) => s.st === "eji" && s.flags.ejiTerm <= 1, src: "『山川 日本史小辞典』「衛士」（勤務年限は1年と定められていたが、実際には長期にわたった）", fx: (s) => log(s, "交替の者が、まだ国から上ってきません。帰れる日が、また延びそうです。", "bad") },
  // ---- 武士 ----
  { p: 0.05, when: (s) => s.st === "bushi", fx: (s) => { adj(s, { en: 2 }); log(s, "隣の武士と、境目の田をめぐって小競り合いになりました。", "bad"); addRisk(s, 0.02, "所領争い", "境界の杭一本のための戦いでした。"); } },
  // ---- 下人 ----
  { p: 0.05, when: (s) => s.st === "genin", fx: (s) => { adj(s, { hp: -3 }); log(s, pick([s.year < 900 ? "戸籍に、あなたは「奴（ぬ）」「婢（ひ）」として記されています。名はあっても、姓はありません。" : "主人の家では、あなたは「下人」と呼ばれます。名はあっても、姓はありません。", "主人が別の家と取引し、あなたの兄弟が譲り渡されていきました。", "朝から晩まで主人の田で働きました。明日も同じです。"]), "bad"); } },
  // ---- 浮浪人 ----
  { p: 0.05, when: (s) => s.st === "furo", fx: (s) => { adj(s, { hp: -3 }); log(s, "国司の役人に「浮浪人」として捕まりかけました。走って逃げました。", "bad"); } },
  // ---- 全般 ----
  { p: 0.04, when: (s) => s.age >= 8, fx: (s) => { adj(s, { hp: -6 }); const k = R(); if (k < 0.34) log(s, "瘧病にかかり、熱と震えを繰り返しました。光源氏が北山の聖を訪ねた、あの病です。", "bad", "『源氏物語』若紫巻"); else log(s, k < 0.67 ? "ひどい腹下しで寝込みました。" : "しはぶき病み（咳の病）が流行り、寝込みました。光源氏も仮病に使った病名です（『源氏物語』夕顔巻）。", "bad"); } },
  { p: 0.02, when: (s) => s.age >= 10 && s.region !== "kyo", src: "『日本往生極楽記』", fx: (s) => { adj(s, { toku: 2 }); log(s, "旅の聖（ひじり）が村に来て、念仏を勧めていきました。", "n"); } }
];

/* ---------------- 衛士・郎党・成り上がり ---------------- */
// 故郷への帰り道（下りの日数が長いほど危うい）
function homeRisk(s) { const k = kuniOf(s); if (k && !k.near) addRisk(s, 0.003 + k.dn * 0.0012, "故郷へ帰る道中で", "故郷の山が見えたのは、倒れる前の日でした。"); }
function homeText(s) { const k = kuniOf(s); return k && !k.near ? (k.dazai ? "大宰府まで" : k.n + "まで") + "、下り" + kanjiNum(k.dn) + "日の道のりです。" : ""; }
function becomeEji(s) { s.st = "eji"; s.region = "kyo"; s.flags.ejiTerm = 3 + Math.floor(R() * 4); s.flags.ejiEver = 1; }
/* ---------------- 立身：立場の段と、次の段までの道のり ---------------- */
// 武士は武功で段を上がる。百姓は蓄えで田堵・富豪の輩へ。次の段まであとどれだけかを、いつも見せる
const RISE_BUSHI = { steps: ["郎党", "兵（つわもの）", "館の主", "押領使"], need: [10, 32, 62] };
function bushiStep(s) { return s.flags.oryoshi ? 3 : s.flags.yakata ? 2 : s.flags.rodo ? 0 : 1; }
function riseInfo(s) {
  if (!s || !s.alive || s.age < 15) return null;
  const st = s.st, m = s.sex === "m";
  if (st === "bushi") {
    const i = bushiStep(s), ko = Math.floor(s.ko || 0);
    if (i >= 3 || (i === 2 && s.flags.oryoshiNo)) return { name: RISE_BUSHI.steps[i], next: null, metric: "武功", cur: ko };
    return { name: RISE_BUSHI.steps[i], next: RISE_BUSHI.steps[i + 1], metric: "武功", cur: ko, need: RISE_BUSHI.need[i], how: "小競り合いや追捕で手柄を立てる" };
  }
  if (st === "nomin") {
    if (s.year < 900) return { name: "百姓", next: "富豪の輩", metric: "財", cur: Math.max(0, s.wealth), need: 18, how: "稲を貸し付けて（「財を使う」の私出挙）財を蓄えると、富豪の輩として名を上げる話が来る（数え21から）" };
    if (!s.flags.tato) return { name: "百姓", next: "田堵", metric: "財", cur: Math.max(0, s.wealth), need: 3.5, how: "財が貯まると、田を請け負う田堵の話が来る（「財を使う」からも）" };
    return { name: "田堵", next: "富豪の輩", metric: "財", cur: Math.max(0, s.wealth), need: 18, how: "財が貯まると、人を雇って田を広げる話が来る（数え21から）" };
  }
  if (st === "kouzoku" && !s.flags.shisei) return s.flags.genpuku ? riseKouzoku(s) : null;
  if (isOfficial(s)) return riseOfficial(s);
  if ((st === "kugyo" || st === "kizoku" || st === "kanjin") && !m) return riseNobleF(s);
  if (st === "kyomin") return riseKyomin(s);
  if (st === "kugutsu") return riseKugutsu(s);
  if (st === "gozoku") return riseGozoku(s);
  if (st === "gyomin") return riseGyomin(s);
  if (st === "fushu") return riseFushu(s);
  if (st === "genin") return riseGenin(s);
  if (st === "so") return riseMonk(s);
  return null;
}
// 武功を得る。次の段に届いたら、翌年に取り立ての話が来る
function gainKo(s, n) {
  if (s.st !== "bushi" || !(n > 0)) return "";
  n = Math.round(n * (s.flags.yakata ? 1.25 : 1));
  s.ko = (s.ko || 0) + n;
  const i = riseInfo(s);
  if (i && i.need && s.ko >= i.need) { if (s.flags.risePending) return "（武功 +" + n + "）"; s.flags.risePending = 1; return "（武功 +" + n + "。働きが、上の者の耳に入ったようです）"; }
  return i && i.need ? "（武功 +" + n + "。「" + i.next + "」まで、あと " + Math.max(0, Math.ceil(i.need - s.ko)) + "）" : "（武功 +" + n + "）";
}
// 取り立て：褒美を選ぶ
function chRisshin(s) {
  s.flags.risePending = 0;
  const i = bushiStep(s);
  if (i === 0) return branch(s, "取り立て ― 郎党から兵へ", "主人が、これまでの働きに報いると言います。郎党から、一人前の兵（つわもの）として取り立てられます。褒美を選べます。", [
    { label: "わずかな所領を賜る", desc: "以後、毎年の実りが増える", k: "rise", apply: (st) => { st.flags.rodo = 0; st.flags.rodoUp = 1; st.flags.shoryo = (st.flags.shoryo || 0) + 1; adj(st, { en: 4 }); st.wealth += 3 * sc(st); return ["郎党から、一人前の兵になりました。主人から、わずかな所領を賜りました。小さな田ですが、あなたの田です。"]; } },
    { label: "主人の厩の良い馬を賜る", desc: "以後、戦や私闘で討たれにくい", k: "rise", apply: (st) => { st.flags.rodo = 0; st.flags.rodoUp = 1; st.flags.goodHorse = 1; adj(st, { en: 4 }); st.wealth += 1 * sc(st); return ["郎党から、一人前の兵になりました。主人の厩から、足の速い馬を賜りました。弓馬の道では、馬がいちばんの財産です。"]; } }
  ]);
  if (i === 1) return branch(s, "取り立て ― 館の主へ", "国の兵たちのあいだで、あなたの名が知られるようになりました。郎党になりたいという者が、館を訪ねてきます。", [
    { label: "館を構え、郎党を抱える", desc: "以後、武功を得やすく、実りも増える", k: "rise", apply: (st) => { st.flags.yakata = 1; st.flags.shoryo = (st.flags.shoryo || 0) + 1; adj(st, { en: 5 }); return ["堀をめぐらせた館を構え、郎党を抱えました。あなたは今や、館の主です。郎党たちの食い扶持も、あなたが持ちます。"]; } },
    { label: "国衙に出仕し、在庁の列に加わる", desc: "縁↑↑ 実りも増える", k: "rise", apply: (st) => { st.flags.yakata = 1; st.flags.zaicho = 1; adj(st, { en: 9 }); st.wealth += 2 * sc(st); return ["国衙に出仕し、在庁の列に加わりました。国司が替わっても、国の実務を知るあなたは替わりません。"]; } }
  ], "Wikipedia「在庁官人」");
  return branch(s, "取り立て ― 押領使の口", "国司から、国内の治安を守る押領使を務めないかと言われました。国の兵を率いる役です。", [
    { label: "引き受ける", desc: "縁↑↑ 財↑ 戦や追捕が増える", k: "rise", apply: (st) => { st.flags.oryoshi = 1; adj(st, { en: 8 }); st.wealth += 3 * sc(st); return ["押領使を引き受けました。平将門を討った藤原秀郷も、下野の押領使でした。"]; } },
    { label: "断る", desc: "今の暮らしを守る", apply: (st) => { st.flags.oryoshiNo = 1; adj(st, { en: -2 }); return ["断りました。国司の顔が、少し曇りました。"]; } }
  ], "Wikipedia「押領使」");
}
// 小競り合い：先駆けすれば武功は大きいが、討たれやすい
function fightP(s) {
  if (s.st !== "bushi" || s.age < 16 || s.age > 60 || s.flags.exile > 0) return 0;
  let p = (s.region === "togoku" || s.region === "michinoku") ? 0.26 : 0.2;
  if (yearTags(s).has("war")) p = 0.5;
  if (s.year >= 1180 && s.year <= 1185) p = Math.max(p, 0.4);
  if (s.flags.oryoshi) p += 0.06;
  return p;
}
function fightOutcome(s, lvl) {
  const f = s.flags;
  f.fights = (f.fights || 0) + 1;
  if (lvl === 3) f.sakigake = (f.sakigake || 0) + 1;
  const riskP = [0, 0.006, 0.022, 0.055][lvl] * hpMult(s) * (f.goodHorse ? 0.85 : 1);
  if (R() < riskP) { addRisk(s, 1, "小競り合いで討たれて", pick(["名乗りを上げた次の瞬間でした。", "敵の矢は、思ったより遠くから飛んできました。", "首を取ったつもりが、取られる側でした。"])); return [lvl === 3 ? "先駆けして敵に斬り込みました。深手を負いました。" : "戦いの中で、深手を負いました。"]; }
  if (lvl === 1) {
    if (R() < 0.5) { adj(s, { en: -2 }); return ["後ろに控えていました。あとで、後ろで見ていただけだと陰口を言われました。"]; }
    return ["後ろに控えていました。無事に帰れました。手柄は、ありません。"];
  }
  const r = R(), kubi = r < (lvl === 3 ? 0.45 : 0.22), hurt = !kubi && r < (lvl === 3 ? 0.75 : 0.42);
  let ko = lvl === 3 ? 4 : 2, t;
  if (kubi) { f.kubi = (f.kubi || 0) + 1; ko += lvl === 3 ? 3 : 2; s.wealth += 0.5 * sc(s); t = lvl === 3 ? "真っ先に駆け入り、敵の首を一つ取りました。" : "味方とともに戦い、敵の首を一つ取りました。"; }
  else if (hurt) { adj(s, { hp: lvl === 3 ? -9 : -5 }); t = lvl === 3 ? "先駆けして敵を押し崩しましたが、矢傷を負いました。" : "味方とともに戦い、浅い傷を負いました。"; }
  else t = lvl === 3 ? "先駆けして敵を押し崩しました。" : "味方とともに戦い、敵を退けました。";
  return [t + gainKo(s, ko)];
}
function chKassen(s) {
  const war = yearTags(s).has("war") || (s.year >= 1180 && s.year <= 1185), rodo = s.flags.rodo, my = rodo ? "主人の" : "";
  const kinds = [
    { t: "境の打ち合い", lead: "隣の兵が、" + my + "所領の境の田に勝手に人を入れ、稲を刈り取ろうとしています。" + (rodo ? "主人が、郎党を集めて押し返すと言っています。" : "郎党を集めて押し返すことにしました。") },
    { t: "夜討ち", lead: "夜更け、" + my + "館に火矢が射込まれました。恨みを持つ隣の兵の夜討ちです。" },
    { t: "盗賊の追捕", lead: "国司の命で、山に籠もった盗賊の一団を討ちに行きます。" }
  ];
  if (!rodo) kinds.push({ t: "一騎打ち", duel: true, lead: "かねて張り合ってきた隣の国の兵から、互いの腕を比べようと申し入れがありました。『今昔物語集』には、源宛と平良文が野で一騎打ちをした話があります。", src: "『今昔物語集』巻25（源宛と平良文の一騎打ち）／Wikipedia「源宛」" });
  if (war) kinds.push({ t: "戦のさなかの小競り合い", lead: (s.year >= 1180 ? "源氏と平家の戦のさなか、" : "大きな戦のさなか、") + "敵の小勢と出くわしました。" });
  const k = (war && R() < 0.5) ? kinds[kinds.length - 1] : pick(kinds);
  const i = riseInfo(s), goal = i && i.need ? "（武功 " + Math.floor(s.ko || 0) + "／「" + i.next + "」まで " + i.need + "）" : "";
  const o = k.duel ? [
    { label: "受けて立つ", desc: "武功↑↑ 討たれる危険", apply: (st) => fightOutcome(st, 3) },
    { label: "断る", desc: "何も起きない。臆病の評判が立つかも", apply: (st) => fightOutcome(st, 1) }
  ] : [
    { label: "先駆けする", desc: "武功↑↑ 討たれやすい", apply: (st) => fightOutcome(st, 3) },
    { label: "味方とともに戦う", desc: "武功↑ 危険はほどほど", apply: (st) => fightOutcome(st, 2) },
    { label: "後ろに控える", desc: "危険は少ない。武功はない", apply: (st) => fightOutcome(st, 1) }
  ];
  return branch(s, "小競り合い ― " + k.t, k.lead + goal, o, k.src || "Wikipedia「武士」「郎党」（在地の武士団と主従）");
}
function becomeRodo(s) { s.st = "bushi"; s.flags.rodo = 1; s.flags.rodoEver = 1; adj(s, { hp: 2 }); }
function chEjiEnd(s) {
  const o = [
    { label: "故郷の村へ帰る", desc: "元の暮らしに戻る" + (kuniOf(s) && kuniOf(s).dn >= 14 ? "。帰り道は長い" : ""), apply: (st) => { st.st = "nomin"; st.region = st.birthRegion === "kyo" ? "kinai" : st.birthRegion; homeRisk(st); return [homeText(st) + "衛士の務めを終え、故郷へ帰りました。都の話を、村で何度もすることになります。"]; } },
    { label: "都に残る（浮浪人になる）", desc: "京の庶民として暮らす。戸籍の上では浮浪", apply: (st) => { st.st = "kyomin"; st.flags.furoKyo = 1; adj(st, { en: -2 }); return ["故郷には戻らず、都に残ることにしました。戸籍の上では、あなたは浮浪人です。"]; } }
  ];
  if (s.year >= 900) o.push({ label: "都の武士に仕える", desc: "郎党になる。腕っぷししだい", apply: (st) => { becomeRodo(st); st.region = "kyo"; return ["門番ぶりを見込まれ、都の武士の郎党になりました。"]; } });
  return branch(s, "人生の分岐点 ― 衛士の任期明け", "衛士の務めが明けました。この先、どうしますか。", o);
}
function chRise(s) {
  return branch(s, "人生の分岐点 ― 富豪の輩", "貸し付けた稲の利息と、請け負った田の実りで、蔵がいっぱいになりました。村では「富豪の輩」と呼ばれています。", [
    { label: "人を雇って田を広げ、名を上げる", desc: "地方豪族（大名田堵）になる", apply: (st) => { st.st = "gozoku"; st.flags.risen = 1; adj(st, { en: 6 }); return ["人を雇い、田を広げました。『新猿楽記』の大名田堵のように、農具と牛馬をそろえ、堰と用水を整える身になりました。もう、ただの農民ではありません。"]; } },
    { label: "今のままでいい", desc: "目立つと国司ににらまれる", apply: () => ["今のままでいることにしました。出る杭は、国司に打たれます。"] }
  ], "藤原明衡『新猿楽記』（大名田堵）／私出挙の禁令");
}

/* ---------------- 立身：生まれごとの段（武士・百姓のほか） ---------------- */
// 段が上がったときの記録の帯の見出し
function riseWord(s) {
  if (s.st === "bushi") return "取り立て";
  if (isOfficial(s) || s.st === "kouzoku" || s.st === "so" || s.flags.nyobo || s.flags.kisaki) return "昇進";
  return "立身";
}
function riseLog(s, t, src) { s.yearLogs.push({ age: s.age, year: s.year, t, k: "rise", src, rl: riseWord(s) }); }
const HON = ["無品", "四品", "三品", "二品", "一品"];
const HON_SRC = "Wikipedia「品位 (位階)」（親王・内親王の位階は一品から四品。品位のない親王は無品。品位に応じて品田・品封を賜る）";
// 官人：位階と「労」（除目までに積もる働き）。労が満ちると、次の除目で位が上がる
function riseOfficial(s) {
  const f = s.flags, r = s.rank, cap = rankCap(s), t = [];
  if (f.kurodo6 && r < 9) t.push("六位蔵人");
  if (f.kurodo5) t.push("五位蔵人");
  if (s.juryo > 0) t.push("受領");
  if (r >= 14) t.push("公卿");
  const name = RANKS[r] + (t.length ? "・" + t.join("・") : ""), cur = Math.floor((f.ro || 0) * 10);
  if (f.exile > 0) return { name: name + "（配流の身）", next: null };
  if (r >= cap) return { name, next: null, metric: "労", cur };
  let how = "出仕に励み、摂関家に取り入るほど労が早く積もる。労が満ちても、除目は縁と申文・贈り物と運しだいで、漏れる年が続くこともある。上がるときは口添えへの礼と叙料で財が要る" + (f.sanni > 0 ? "。いまは散位（官職のない身）で、労が積もりにくい" : "");
  if (f.kurodo6 && r < 9) how = "六位蔵人を四年ほど務め上げると、叙爵（従五位下）される";
  else if (s.birthStatus === "kanjin" && r >= 8) how = "五位の壁。労はほとんど積もらない。" + (s.year >= 900 ? "六位蔵人を務め上げるか、" : "") + (s.year >= 960 ? "成功（「財を使う」）で越える道もある" : "家柄の差は大きい");
  else if (s.birthStatus === "kizoku" && r >= 12) how = "家柄の壁。労はなかなか積もらない。摂関家とのつながりと、五位蔵人の働きがものを言う";
  else if (r >= 14) how = "公卿の座は狭く、労は積もりにくい。陣定での働きと、摂関家とのつながりがものを言う";
  return { name, next: RANKS[r + 1] + (r + 1 === 9 ? "（叙爵）" : r + 1 === 14 ? "（公卿）" : ""), metric: "労", cur, need: 10, how };
}
// 皇族（親王・内親王）：品位
function riseKouzoku(s) {
  const f = s.flags, m = s.sex === "m", hon = f.hon || 0;
  if (m && f.tenno) return { name: f.joko ? "上皇" : "帝", next: null };
  if (m && f.togu) return { name: "皇太子", next: "帝", req: "要るもの：帝の譲位", how: "帝の譲位を待つ。後ろ盾を失えば、廃されることもある" };
  let lab = curLabel(s);
  if (!m && f.saio > 0) lab = f.saioKind === "ise" ? "伊勢の斎宮" : "賀茂の斎院";
  const name = lab + (lab.includes("（") ? "・" + HON[hon] : "（" + HON[hon] + "）");
  if (hon >= 4) return { name, next: null };
  return { name, next: HON[hon + 1], metric: "労", cur: Math.floor((f.hro || 0) * 10), need: 10, how: "儀式に連なり、縁を深めるほど叙品が近づく。品が上がるほど品封（収入）が増える" };
}
function honPromote(s) {
  const f = s.flags;
  if (s.st !== "kouzoku" || f.shisei || !f.genpuku || s.age < 15 || f.tenno || (f.hon || 0) >= 4 || f.exile > 0) return;
  const e = (s.plan && s.plan.eff) || {};
  const p = (s.sex === "m" ? 0.035 + Math.max(0, s.en - 45) / 900 : 0.003 + Math.max(0, s.en - 55) / 1000 + (e.promo > 0 ? 0.03 : 0) + (f.kisaki || f.junbo || f.nyoin ? 0.03 : 0)) * ((f.hon || 0) >= 2 ? 0.5 : 1);
  f.hro = (f.hro || 0) + p * rnd(0.6, 1.4);
  if (f.hro < 1) return;
  f.hro = 0; f.hon = (f.hon || 0) + 1; adj(s, { en: 3 });
  riseLog(s, (f.hon === 1 ? "初めて品位を授けられ、" : "") + HON[f.hon] + "に叙されました。" + (f.hon === 4 ? "親王・内親王の位の、いちばん上です。" : "") + "品位に応じて、品田と品封（封戸）が増えます。", HON_SRC);
}
// 貴族・官人の娘：宮仕え（女房→内侍→典侍）、北の方、入内（女御→后→国母）
const NYOBO_STEPS = { kugyo: ["上臈女房", "典侍"], kizoku: ["女房", "内侍（掌侍）", "典侍"], kanjin: ["女房", "内侍（掌侍）"] };
const NYOBO_NEED = { kugyo: [95], kizoku: [32, 80], kanjin: [85] };
function nyoboKey(s) { return s.st === "kugyo" ? "kugyo" : s.st === "kanjin" ? "kanjin" : "kizoku"; }
function riseNobleF(s) {
  const f = s.flags, en = Math.floor(s.en);
  if (s.kokumo) return { name: "国母", next: null };
  if (f.kisaki) {
    if (!f.rikko) return { name: "女御", next: "后（立后）", metric: "縁", cur: en, need: 65, how: "后に立てるかどうかは、後ろ盾の強さしだい。縁を深める" };
    return { name: "后", next: "国母", req: "要るもの：皇子の即位", how: "産んだ皇子が即位すれば、国母になる" };
  }
  if (f.nyobo) {
    const k = nyoboKey(s), st = NYOBO_STEPS[k], lv = Math.min(f.nyoboLv || 0, st.length - 1);
    const name = st[lv] + (s.nm && s.nm.nyobo ? "「" + s.nm.nyobo + "」" : "") + (f.sanmi ? "・三位" : f.menotoK ? "・乳母" : "");
    if (lv < st.length - 1) return { name, next: st[lv + 1], metric: "覚え", cur: Math.floor(f.oboe || 0), need: NYOBO_NEED[k][lv], how: "宮仕えを続け、才と縁を磨くほど主人の覚えがめでたくなる" + (k === "kanjin" ? "。典侍には、公卿の娘が多く選ばれる" : "") };
    if (f.menotoK && !f.sanmi) return { name, next: "三位", req: "要るもの：育てた皇子の即位", how: "乳母として育てた皇子が即位すると、三位に叙されることがある（大弐三位の例）" };
    return { name, next: null };
  }
  if (s.married && (s.st === "kugyo" || s.st === "kizoku") && (s.spouseAlive || f.kita)) {
    if (f.kita) return { name: "北の方", next: null };
    return { name: "妻", next: "北の方", metric: "縁", cur: en, need: 70, how: "家の縁を深めると、北の対で家政を取り仕切る北の方として迎えられることがある（妻は一人とは限らず、北の方に据えられるのはその一人）。宮仕えに出る道もある" };
  }
  const kg = s.st === "kugyo";
  return { name: s.married ? (s.spouseAlive ? "妻" : "夫に先立たれた妻") : (s.st === "kanjin" ? "官人の家の娘" : "姫君"), next: kg ? "上臈女房（宮仕え）" : "女房（宮仕え）", req: "要るもの：宮仕えの口", how: "過ごし方「" + (kg ? "上臈女房として宮仕えする" : "女房として宮仕えする") + "」で、出仕の口がかかる" + (kg && !s.married ? "。入内の道もある" : "") };
}
// 京の庶民：雑役 → 職人／市人 → 店持ち → 保刀禰
function kyoLv(s) { const f = s.flags; return f.hotone ? 3 : f.shop ? 2 : (f.kShoku || f.kIchi || (s.tier && s.tier.id === "ichi" && s.birthStatus === "kyomin")) ? 1 : 0; }
function riseKyomin(s) {
  const f = s.flags, lv = kyoLv(s);
  if (f.shicho > 0) return { name: "仕丁", next: null };
  if (lv === 0) {
    const nm = f.furoKyo ? "都に流れてきた者" : (s.tier && s.tier.id === "poor" && s.birthStatus === "kyomin") ? "その日暮らし" : "雑役の者";
    if (s.plan && s.plan.id === "p_shoku") return { name: nm, next: "職人", metric: "才", cur: Math.floor(s.sai), need: 35, how: "「職人の見習い」で腕を磨くと、親方から独り立ちを許される" };
    return { name: nm, next: "市人（市籍人）", metric: "財", cur: Math.max(0, s.wealth), need: 4, how: "財が貯まると、市司の市籍に名を載せて市で商える。職人をめざすなら「職人の見習い」" };
  }
  if (lv === 1) return { name: f.kShoku ? "職人" : "市人（市籍人）", next: "店持ち", metric: "財", cur: Math.max(0, s.wealth), need: 12, how: "財が貯まると、東西の市に空いた店を構える話が来ることがある（店は財 10）" };
  if (lv === 2) return s.sex === "m" ? { name: "店持ち", next: "保刀禰", metric: "縁", cur: Math.floor(s.en), need: 55, how: "保（町の区画）の人々に頼られ縁が深まると、保刀禰に推される" } : { name: "店持ち", next: null };
  return { name: "保刀禰", next: null };
}
// 傀儡子・遊女：芸の名声 → 今様の師・宿の長者 → 院の御所
function riseKugutsu(s) {
  const f = s.flags, sai = Math.floor(s.sai);
  if (s.sex === "f") {
    if (f.inzen) return { name: "院の御所に召された今様の上手", next: null };
    if (f.kShisho) return s.year >= 1150 && s.year <= 1185 ? { name: "今様の師", next: "院の御所へ", metric: "才", cur: sai, need: 65, how: "後白河院が今様の上手を探している。芸を極めれば、院の御所に召される" } : { name: "今様の師", next: null };
    if (f.kNa) return { name: "名の知れた歌い手", next: "今様の師", metric: "才", cur: sai, need: 62, how: "芸をさらに極め、年を重ねると（数え26から）、養女や弟子に芸を伝える師になる" };
    return { name: curLabel(s), next: "名の知れた歌い手", metric: "評判", cur: kHyoban(s), need: 38, how: "「今様を磨く」で才を、宿や宴で縁を上げると、評判が立つ" };
  }
  if (f.chosha) return { name: "宿の長者", next: null };
  if (f.kNa) return { name: "名の知れた芸人", next: "宿の長者", metric: "財", cur: Math.max(0, s.wealth), need: 14, how: "財を蓄えると（数え31から）、宿に家を構えて長者になる話が来る" };
  return { name: curLabel(s), next: "名の知れた芸人", metric: "評判", cur: kHyoban(s), need: 34, how: "「曲芸と人形の芸を磨く」で才を、宿や宴で縁を上げると、評判が立つ" };
}
function kHyoban(s) { return Math.floor(s.sai * 0.6 + s.en * 0.4); }
// 地方豪族：開発領主 → 荘官・在庁官人・郡司。娘は家刀自
function kaiPts(s) { const f = s.flags; return (f.kaiYears || 0) + 2 * (f.konden || 0) + (f.land || 0); }
function gunjiHouse(s) { return s.tier && s.tier.id === "gunji" && s.birthStatus === "gozoku"; }
function gozokuNext(s) {
  const o = [];
  if (s.year >= 1000) o.push("荘官");
  if (s.year >= 950) o.push("在庁官人");
  if (gunjiHouse(s) && s.year < 1000) o.push("郡司");
  return o;
}
function riseGozoku(s) {
  const f = s.flags;
  if (s.sex === "f") {
    if (f.iedoji) return { name: "家刀自", next: null };
    const base = f.risen ? "富豪の家の者" : gunjiHouse(s) ? "郡司の家の娘" : "豪族の家の娘";
    if (s.married && s.spouseAlive) return { name: "妻（" + base + "）", next: "家刀自", metric: "縁", cur: Math.floor(s.en), need: 55, how: "家の縁を深めると、家内の下人と蔵の差配を任される" };
    return { name: base, next: "家刀自", req: "要るもの：結婚", how: "結婚して家に入ると、家内を任される道がある" };
  }
  if (f.shokan || f.zaichoG || f.gunjiN) return { name: f.shokan ? "荘官（下司）" : f.zaichoG ? "在庁官人" : "郡司", next: null };
  if (f.kaihatsu) {
    const nx = gozokuNext(s);
    return nx.length ? { name: "開発領主", next: nx.join("・"), metric: "縁", cur: Math.floor(s.en), need: 52, how: "国衙や京の権門との縁を深めると、" + nx.join("や") + "になる話が来る" } : { name: "開発領主", next: null };
  }
  return { name: f.risen ? "富豪の輩" : gunjiHouse(s) ? "郡司の家の者" : "富豪の家の者", next: "開発領主", metric: "開発", cur: kaiPts(s), need: 7, how: "「荒れ野を切り開いて田にする」を続けるか、「財を使う」で開墾したり田を買い足したりすると、開発領主として名が立つ" };
}
// 漁民：舟持ち → 御厨の神人・供御人。娘は販女
function jininName(s) { return s.region === "kinai" && s.year >= 1070 ? "供御人" : "御厨の神人"; }
function riseGyomin(s) {
  const f = s.flags, m = s.sex === "m";
  if (f.jinin) return { name: f.jinin === "kugo" ? (m ? "供御人" : "供御人の家の者") : (m ? "御厨の神人" : "神人の家の者"), next: null };
  const lv1 = m ? (f.bigboat || (s.tier && s.tier.id === "fune" && s.birthStatus === "gyomin")) : f.hisagime;
  if (lv1) {
    const nm = m ? "舟持ち" : "販女（ひさぎめ）";
    return s.year >= 1000 ? { name: nm, next: jininName(s) + (m ? "" : "の家"), metric: "縁", cur: Math.floor(s.en), need: 48, how: "浦の者や寺社との縁を深めると、御厨に属して魚を納める身になれる。国司や荘園領主の取り立てに逆らえる" } : { name: nm, next: null };
  }
  if (m) return { name: s.tier && s.tier.id === "poor" && s.birthStatus === "gyomin" ? "人の舟に乗る漁民" : "漁民", next: "舟持ち", metric: "財", cur: Math.max(0, s.wealth), need: 6, how: "財が貯まると、大きな舟を新調して舟持ちになれる" };
  return { name: "浜の女", next: "販女（ひさぎめ）", metric: "財", cur: Math.max(0, s.wealth), need: 3, how: "財が少し貯まると、干物を背負って売り歩く販女になれる" };
}
// 俘囚：夷俘長。娘は家の女主
function riseFushu(s) {
  const f = s.flags;
  if (s.sex === "m") {
    if (f.ifucho) return { name: "夷俘長", next: null };
    if (s.year < 812) return { name: "俘囚", next: null };
    return { name: "俘囚", next: "夷俘長", metric: "縁", cur: Math.floor(s.en), need: ifuNeed(s), how: "仲間に頼られ縁が深まると、国司から夷俘長に選ばれる" };
  }
  if (f.ieAruji) return { name: "家の女主（あるじ）", next: null };
  return { name: "俘囚の女", next: "家の女主（あるじ）", metric: "縁", cur: Math.floor(s.en), need: 34, how: s.married ? "家の縁を深めるか、連れ添って年を重ねると（十五年）、家の蓄えと機織りの差配を任される" : "結婚して家を持つと、家の切り盛りを任される道がある" };
}
function ifuNeed(s) { return s.tier && s.tier.id === "osa" && s.birthStatus === "fushu" ? 30 : 40; }
// 下人：主人の覚え → 信頼された下人 → 解放
function riseGenin(s) {
  const f = s.flags, cur = Math.floor(f.goboe || 0);
  if (!f.trusted) return { name: "下人", next: "主人に信頼された下人", metric: "覚え", cur, need: 10, how: "「主人に尽くす」と、主人の覚えがよくなる" };
  return { name: "主人に信頼された下人", next: "解放（良民に）", metric: "覚え", cur, need: 25, how: "主人の温情で、解放されることもある" };
}
// 僧：沙弥 → 受戒（宗を選ぶ）→ 阿闍梨・已講・験者 → 律師 → 僧都 → 僧正。私度僧は聖の道
const SECT_NAME = { tendai: "天台の僧", jimon: "天台寺門の僧", shingon: "真言の僧", nanto: "南都の僧" };
function gakugyo(s) { return Math.floor(s.sai * 0.6 + s.toku * 0.4); }
function ojoNeed(s) { return Math.max(10, 43 - (s.flags.rinju ? 10 : 0) - (s.flags.nembutsu ? 10 : 0)); }
function riseMonk(s) {
  const f = s.flags, need = ojoNeed(s), toku = Math.floor(s.toku);
  const goal = (name, how) => toku >= need ? { name: name + "（往生の望みあり）", next: null, metric: "徳", cur: toku } : { name, next: "往生の望み", metric: "徳", cur: toku, need, how };
  if (s.sex === "f") return goal("尼", "念仏や菩提を弔う暮らしで徳を積むほど、極楽往生が近づく。尼が位に上る道は、この時代にはない");
  if (f.nyudo) return goal("入道", "年を重ねてからの出家は、位よりも来世のため。徳を積むほど極楽往生が近づく");
  if (f.shido && !f.hijiri) return { name: "私度僧", next: "聖", metric: "徳", cur: toku, need: 35, how: "戒壇で受戒していないので、寺の位には上れない。念仏や修行で徳を積むと、聖として人に慕われる" };
  if (f.shido) {
    if (!f.hijiriNa) return { name: "聖（私度）", next: "名の知れた聖", metric: "縁", cur: Math.floor(s.en), need: 40, how: "市や道で念仏を勧め、人とのつながりを深めると、名が知られる" };
    return { name: "名の知れた聖", next: "受戒", metric: "縁", cur: Math.floor(s.en), need: 55, how: "名が知られれば、戒壇で正式に受戒する道も開ける（空也は948年に比叡山で受戒した）" };
  }
  if (f.shami) return { name: "沙弥", next: "受戒", metric: "修行の年", cur: s.age - (f.shukkeAge == null ? s.age : f.shukkeAge), need: 2, how: "具足戒を受ける前の見習いの僧。二年たつと、どこで受戒し、何を学ぶかを選ぶ" };
  if (!f.jukai) return goal("僧", "徳を積むほど、極楽往生が近づく");
  const sect = (SECT_NAME[f.sect] || "僧") + (f.shugen ? "・修験" : "") + (f.hijiri ? "・聖" : "");
  if (!(f.ajari || f.ikou || f.genja || f.sogo)) {
    const nx = f.shugen ? (s.year >= 1090 ? "験者（熊野の先達）" : "験者") : f.sect === "nanto" ? "已講（三会の講師）" : "阿闍梨（伝法灌頂）";
    return { name: sect, next: nx, metric: "学と行", cur: gakugyo(s), need: f.nobleMonk ? 38 : 52,
      how: f.shugen ? "山での修行と経の学びを積むと、験者として名が立つ" : f.sect === "nanto" ? "経論の学問（才）と行（徳）を積むと、維摩会などの講師に選ばれる" : "経論の学問（才）と行（徳）を積むと、伝法灌頂を受けて阿闍梨となる" };
  }
  const now = f.sogo ? SOGO[f.sogo] : f.ajari ? "阿闍梨" : f.ikou ? "已講" : f.sendatsu ? "熊野の先達" : "験者";
  const name = sect + "・" + now;
  if ((f.sogo || 0) >= 3) return { name, next: null };
  return { name, next: SOGO[(f.sogo || 0) + 1] + "（僧綱）", metric: "声望", cur: Math.floor((f.mro || 0) * 10), need: 10, how: "法会や加持で縁を深め、学を積むほど声望が高まり、僧綱に推される。上に行くほど席は少ない" };
}

// 段の上がり目：届いたら、その年の初めに話が来る
function riseBranch(s) {
  const f = s.flags, a = s.age, m = s.sex === "m", again = (k, n) => (f[k] == null || f[k] <= a - (n || 5));
  // 段の上の話は、届いていても毎年は来ない（n年に一度、確率 p で来る）
  const luck = (k, p, n) => again(k, n) && ((f[k] = a), R() < p);
  if (a < 15 || !s.alive) return null;
  if (s.st === "so") return monkBranch(s);
  // 貴族・官人の娘
  if ((s.st === "kugyo" || s.st === "kizoku" || s.st === "kanjin") && !m) {
    if (f.kisaki && !f.rikko && !s.kokumo && s.en >= 65 && again("rikkoAsk", 4)) { f.rikkoAsk = a; return branch(s, "立后", "帝の後宮で、后を立てる話が持ち上がりました。後ろ盾の強い家の女御が選ばれます。あなたの名が挙がっています。", [
      { label: "后に立つ", desc: "縁↑↑ 国母に近づく", k: "rise", apply: (st) => { st.flags.rikko = 1; adj(st, { en: 10 }); return ["女御から后に立てられました（立后）。平安時代の中ごろからは、皇后は女御から昇るのが慣例です。"]; } },
      { label: "ほかの女御に譲る", desc: "後宮の争いを避ける 徳↑", apply: (st) => { adj(st, { toku: 3, en: -3 }); return ["ほかの女御に譲りました。後宮の争いからは、少し遠ざかりました。"]; } }
    ], "Wikipedia「女御」（位は皇后・中宮に次ぐ。平安時代中期以降、皇后は女御から昇進する慣例が確立した）"); }
    if (f.nyobo) {
      const k = nyoboKey(s), stp = NYOBO_STEPS[k], lv = f.nyoboLv || 0;
      if (lv < stp.length - 1 && (f.oboe || 0) >= NYOBO_NEED[k][lv]) return chNyoboRise(s);
      if (!f.menotoK && !f.menotoAsk && s.children.some(c => c.alive && s.year - c.y <= 1) && R() < 0.35) { f.menotoAsk = 1; return branch(s, "宮仕え ― 乳母の口", "子を産んだばかりのあなたに、帝の皇子の乳母（めのと）になってほしいという話が来ました。乳母は、皇子を乳で育て、のちのちまで側に仕える役です。", [
        { label: "乳母を引き受ける", desc: "縁↑↑ 財↑ 皇子が即位すれば三位も", k: "rise", apply: (st) => { st.flags.menotoK = st.year; adj(st, { en: 8 }); return ["皇子の乳母になりました。乳母の子は、皇子の乳母子として、格別の絆で結ばれます。"]; } },
        { label: "わが子を手元で育てたいと断る", desc: "何も起きない", apply: () => ["断りました。わが子の乳は、わが子に飲ませます。"] }
      ], "Wikipedia「乳母」（天皇の乳母の一覧。乳母の子は乳母子・乳兄弟として格別な絆で結ばれた）／「大弐三位」（1025年に親仁親王の乳母、1054年の即位とともに従三位）"); }
      return null;
    }
    if (s.married && s.spouseAlive && (s.st === "kugyo" || s.st === "kizoku") && !f.kita && !f.kisaki && s.en >= 70 && again("kitaAsk") && (f.kitaAsk = a, R() < 0.05)) { f.kitaAsk = a; return branch(s, "北の方", "家の者たちが、北の対で家の諸事を決めてほしいと言ってきます。夫は、この家の寝殿に暮らしています。", [
      { label: "北の方として家政を取り仕切る", desc: "財↑ 縁↑ 新しい過ごし方「北の方として…」", k: "rise", apply: (st) => { st.flags.kita = 1; adj(st, { en: 4 }); return ["北の方として、北の対で家政の諸事万端を決めることになりました。婿取婚では、屋敷はもともと妻の家のものです。"]; } },
      { label: "今のままでいい", desc: "何も変わらない", apply: () => ["今のままでいることにしました。"] }
    ], "Wikipedia「北の方」（寝殿の北の対で、正室である北の方が家政の諸事万端を決裁した。婿取婚のため、邸宅はもともと正室の実家のものだった）"); }
    return null;
  }
  if (s.st === "kyomin") {
    const lv = kyoLv(s);
    if (f.shicho > 0) return null;
    if (lv === 0 && s.plan && s.plan.id === "p_shoku" && s.sai >= 35 && again("kShokuAsk", 3)) { f.kShokuAsk = a; return branch(s, "独り立ち", "親方が、もう一人前だと言いました。この先、どこで腕をふるいますか。", [
      { label: "自分の仕事場を構える", desc: "以後ずっと財↑", k: "rise", apply: (st) => { st.flags.kShoku = 1; return ["親方から独り立ちを許され、小さな仕事場を構えました。注文は、まだ親方の口利きで来ます。"]; } },
      { label: "貴族の屋敷に抱えられる", desc: "縁↑↑ 財↑ 屋敷の用で忙しい", k: "rise", apply: (st) => { st.flags.kShoku = 1; st.flags.kakae = 1; adj(st, { en: 6 }); return ["独り立ちを許され、ある貴族の屋敷に抱えられて、牛車や調度の手入れを任されることになりました。"]; } },
      { label: "まだ親方のもとで学ぶ", desc: "何も変わらない", apply: () => ["まだ親方のもとで学ぶことにしました。"] }
    ]); }
    if (lv === 0 && !(s.plan && s.plan.id === "p_shoku") && s.wealth >= 4 && luck("kIchiAsk", 0.6, 3)) { return branch(s, "市籍", "市司の役人が、東西の市で商いをするなら市籍に名を載せないかと言ってきました。市籍人として登録されると、市で商いを専らにする市人になれます。", [
      { label: "市籍に名を載せ、市人になる", desc: "以後ずっと財↑（財 2）", k: "rise", apply: (st) => { st.flags.kIchi = 1; st.wealth -= 2; return ["市司の市人籍帳に名を載せられ、市籍人（市人）になりました。"]; } },
      { label: "今のままでいい", desc: "何も変わらない", apply: () => ["今のままでいることにしました。"] }
    ], "Wikipedia「平安京」（東西市。市人は市司が作る市人籍帳に登録された商業専従者で、市籍人とも呼ばれた）"); }
    if (lv === 1 && !f.shop && s.wealth >= 12 && a >= 24 && luck("shopAsk", 0.25)) { return branch(s, "市の店", "市の一角に、空いた店（廛）が出ました。元手があれば、構えられます。", [
      { label: "東西の市に店を構える", desc: "財 10を使う 以後ずっと財↑", k: "rise", apply: (st) => { st.wealth -= 10; st.flags.shop = 1; return ["市に店を構えました。毎朝、同じ場所で同じ顔ぶれに会います。"]; } },
      { label: "見送る", desc: "財を残す", apply: () => ["見送りました。店は、別の者の手に渡りました。"] }
    ], "Wikipedia「平安京」（東西市には市の廛舎が造営された）"); }
    if (lv === 2 && m && s.en >= 55 && luck("hotoneAsk", 0.4)) { return branch(s, "保刀禰", "保（町の区画）の人々が、あなたを保刀禰に推したいと言っています。保の中の行政と警察を担う役です。", [
      { label: "保刀禰を引き受ける", desc: "縁↑ 財↑ 新しい過ごし方「保刀禰として…」", k: "rise", apply: (st) => { st.flags.hotone = 1; adj(st, { en: 4 }); return ["保刀禰を引き受けました。保の中のもめごとは、まずあなたのところへ持ち込まれます。"]; } },
      { label: "店のことで手いっぱいだと断る", desc: "何も変わらない", apply: () => ["断りました。"] }
    ], "Wikipedia「刀禰」（京では保の行政や警察を行う保刀禰という役職があった）"); }
    return null;
  }
  if (s.st === "kugutsu") {
    if (!m) {
      if (!f.kNa && kHyoban(s) >= 38 && luck("kNaAsk", 0.5, 2)) { f.kNa = 1; return branch(s, "評判", "あなたの今様を聞きに、遠くの宿からも人が来るようになりました。", [
        { label: "宴の座敷を増やす", desc: "財↑ 縁↑", k: "rise", apply: (st) => { adj(st, { en: 4 }); return ["名の知れた歌い手として、国司や貴族の宴に呼ばれるようになりました。"]; } },
        { label: "歌を磨くことに専念する", desc: "才↑", k: "rise", apply: (st) => { adj(st, { sai: 4 }); return ["名の知れた歌い手になりましたが、座敷の数は増やさず、歌を磨くことにしました。"]; } }
      ]); }
      if (f.kNa && !f.kShisho && s.sai >= 62 && a >= 25 && luck("shishoAsk", 0.4, 3)) { return branch(s, "今様の師", "あなたに今様を習いたいという娘が、何人も訪ねてきます。", [
        { label: "養女を迎え、芸を伝える", desc: "徳↑ 縁↑ 財↑", k: "rise", apply: (st) => { st.flags.kShisho = 1; adj(st, { toku: 2, en: 3 }); return ["身寄りのない娘を養女に迎え、今様を伝えることにしました。院の今様の師となった乙前も、青墓の傀儡師・目井の養女でした。"]; } },
        { label: "宿に家を構え、弟子を取る", desc: "旅の危険がなくなる 財↑", k: "rise", apply: (st) => { st.flags.kShisho = 1; st.flags.settled = 1; adj(st, { en: 2 }); return ["宿に家を構え、弟子を取って今様を教えることにしました。"]; } }
      ], "Wikipedia「乙前」（美濃国青墓宿を拠点とした傀儡師目井の養女。目井らから今様を学んだ）"); }
      if (f.kShisho && !f.inzen && !f.ev_inzen && s.year >= 1158 && s.year <= 1185 && s.sai >= 65) { f.ev_inzen = 1; return branch(s, "院の御所へ", "後白河院が、今様の上手を探しているそうです。あなたの評判が、院の耳に届きました。", [
        { label: "参上する", desc: "縁↑↑ 財↑", k: "rise", apply: (st) => { st.flags.inzen = 1; adj(st, { en: 12, w: 5 }); return ["院の御所に召され、部屋を与えられました。青墓の傀儡女の養女・乙前も、こうして院の今様の師となりました。"]; } },
        { label: "宿に残る", desc: "何も起きない", apply: () => ["宿に残りました。院の御所は、気が張りそうです。"] }
      ], "Wikipedia「乙前」（保元3年＝1158年、後白河院と対面して師弟の縁を結び、御所内に部屋を用意された）"); }
      return null;
    }
    if (!f.kNa && kHyoban(s) >= 34 && luck("kNaAsk", 0.5, 2)) { f.kNa = 1; return branch(s, "評判", "あなたの芸を目当てに、宿に人が集まるようになりました。", [
      { label: "宿から宿へ、大きな座を張る", desc: "財↑ 縁↑", k: "rise", apply: (st) => { adj(st, { en: 4 }); return ["名の知れた芸人として、宿の長者や国司の宴に呼ばれるようになりました。"]; } },
      { label: "芸を磨くことに専念する", desc: "才↑", k: "rise", apply: (st) => { adj(st, { sai: 4 }); return ["名の知れた芸人になりましたが、芸を磨くことに専念しました。"]; } }
    ]); }
    if (f.kNa && !f.chosha && s.wealth >= 14 && a >= 30 && luck("choshaAsk", 0.4)) { return branch(s, "宿の長者", "宿駅で、旅人を泊める家を構えないかという話があります。宿の長者になれば、今度は芸人と旅人を迎える側です。", [
      { label: "宿に家を構え、長者になる", desc: "財 10を使う 以後ずっと財↑ 旅の危険がなくなる", k: "rise", apply: (st) => { st.wealth -= 10; st.flags.chosha = 1; st.flags.settled = 1; adj(st, { en: 5 }); return ["宿に家を構え、宿の長者になりました。美濃の青墓の宿の長者・大炊の家には、源義朝も東国と京を行き来するたびに泊まったといいます。"]; } },
      { label: "旅を続ける", desc: "何も変わらない", apply: () => ["旅を続けることにしました。"] }
    ], "Wikipedia「青墓宿」（『吾妻鏡』建久元年10月29日条。青墓宿の長者・大炊の家に、源義朝が東国と京都の往復の際に宿泊した）"); }
    return null;
  }
  if (s.st === "gozoku") {
    if (!m) {
      if (s.married && s.spouseAlive && !f.iedoji && s.en >= 55 && luck("iedojiAsk", 0.2)) { return branch(s, "家刀自", "家の者たちから、蔵の鍵と下人の差配を任せたいと言われました。", [
        { label: "家刀自として家内を取り仕切る", desc: "財↑ 縁↑ 新しい過ごし方「家刀自として…」", k: "rise", apply: (st) => { st.flags.iedoji = 1; adj(st, { en: 3 }); return ["家刀自として、家内の下人と蔵と田の仕事を差配することになりました。富豪の家で家内を管理し、取りまとめる女性を、そう呼びます。"]; } },
        { label: "まだ早い", desc: "何も変わらない", apply: () => ["まだ早いと断りました。"] }
      ], "Wikipedia「家刀自」（富豪層で家内を管理統率する女性の呼称。8世紀の史料に見える）"); }
      return null;
    }
    if (f.shokan || f.zaichoG || f.gunjiN) return null;
    if (!f.kaihatsu && kaiPts(s) >= 7 && luck("kaiAsk", 0.5, 2)) return branch(s, "開発領主", "あなたが切り開いた田が、まとまった広さになりました。周りの者は、あなたを開発領主と呼びはじめています。", [
      { label: "国衙に申し出て、開いた田の公験を受ける", desc: "境の争いに強くなる 縁↑", k: "rise", apply: (st) => { st.flags.kaihatsu = 1; st.flags.kugen = 1; adj(st, { en: 3 }); return ["開発領主として、国衙から開いた田の公験（証明書）を受けました。子々孫々、大切に伝えます。"]; } },
      { label: "人を集め、さらに田を開く", desc: "以後ずっと財↑", k: "rise", apply: (st) => { st.flags.kaihatsu = 1; st.flags.konden = (st.flags.konden || 0) + 1; return ["開発領主として、人を集めてさらに田を開きました。"]; } }
    ], "Wikipedia「開発領主」「公験」（開発した田地は国衙が発行する公験で認められ、子孫に伝えた）");
    if (f.kaihatsu && s.en >= 52 && gozokuNext(s).length && luck("gzAsk", 0.35)) {
      const o = [];
      if (s.year >= 1000) o.push({ label: "開いた田を京の権門に寄進し、荘官になる", desc: "国司が手を出しにくくなる 開いた田の実り↑", k: "rise", apply: (st) => { st.flags.shokan = 1; st.flags.kaiLost = 0; st.flags.ev_zkishin = 1; adj(st, { en: 4 }); return ["開いた田を京の権門に寄進し、荘園の下司（荘官）に任じられました。名目上の持ち主は京にいて、実際に治めるのはあなたです。"]; } });
      const gc = Math.round(3 * sc(s));
      if (s.year >= 950) o.push({ label: "国衙に出仕し、在庁官人になる", desc: "縁↑ 財↑ 国司が替わっても国の実務を握る（国司への付け届け 財 " + gc + "）", disabled: s.wealth < gc, reason: "財が足りない", k: "rise", apply: (st) => { st.wealth -= gc; st.flags.zaichoG = 1; adj(st, { en: 6 }); return ["国衙に出仕し、在庁官人の列に加わりました。任期のある国司と違い、在庁官人は土地に根を張っています。"]; } });
      if (gunjiHouse(s) && s.year < 1000) o.push({ label: "郡司に任じられる", desc: "縁↑ 財↑ 国司と百姓の板挟み（国司への礼 財 " + gc + "）", disabled: s.wealth < gc, reason: "財が足りない", k: "rise", apply: (st) => { st.wealth -= gc; st.flags.gunjiN = 1; adj(st, { en: 6 }); return ["郡司に任じられました。旧国造などの地方豪族が世襲的に任じられる、任期のない終身官です。"]; } });
      o.push({ label: "今のまま開発に専念する", desc: "何も変わらない", apply: () => ["今のまま、開発に専念することにしました。"] });
      return branch(s, "開発領主の行く末", "国衙からも、京の権門からも、あなたに声がかかるようになりました。", o, "Wikipedia「開発領主」（寄進先から荘官に任じられることも多かった）／「在庁官人」／「郡司」（地方豪族が世襲的に任命された終身官）");
    }
    return null;
  }
  if (s.st === "gyomin") {
    if (!f.jinin && s.year >= 1000 && s.en >= 48 && (m ? (f.bigboat || (s.tier && s.tier.id === "fune" && s.birthStatus === "gyomin")) : f.hisagime) && again("jininAsk")) {
      f.jininAsk = a; const kugo = s.region === "kinai" && s.year >= 1070;
      return branch(s, kugo ? "供御人" : "御厨の神人", kugo ? "朝廷の御厨に属して魚を納める供御人の仲間に、加わらないかと誘われました。" : "近くの大きな寺社の御厨に属し、神人として魚を納めないかと誘われました。", [
        { label: kugo ? "供御人になる" : "神人になる", desc: "財↑ 縁↑ " + (kugo ? "関や津の通行料がかからない" : "国司や荘園領主の取り立てに逆らえる"), k: "rise", apply: (st) => { st.flags.jinin = kugo ? "kugo" : "jin"; adj(st, { en: 4 }); return [kugo ? "供御人として、朝廷に魚を納める身になりました。関銭や津料を取られず、諸国を往来できます。" : "御厨の神人として、寺社に魚を納める身になりました。神人になれば、国司や荘園領主の取り立てにも逆らえます。"]; } },
        { label: "今のままでいい", desc: "何も変わらない", apply: () => ["今のままでいることにしました。"] }
      ], kugo ? "Wikipedia「供御人」（後三条天皇の親政で御厨が蔵人所の所管となり、その住民が供御人と呼ばれた。関銭・津料を免除され、諸国を往来できた）" : "Wikipedia「御厨」（平安時代中期以降、寺社の御厨に漁民などの生産者が神人として属した）／「神人」（神人になることで国司や荘園領主の支配に対抗した）");
    }
    if (m && !f.bigboat && !(s.tier && s.tier.id === "fune" && s.birthStatus === "gyomin") && s.wealth >= 6 && again("boatAsk")) { f.boatAsk = a; return branch(s, "大きな舟", "浦の舟大工が、人を乗せて漁に出られる大きな舟を造れると言っています。", [
      { label: "大きな舟を新調する", desc: "財 6を使う 以後ずっと財↑ 舟持ちになる", k: "rise", apply: (st) => { st.wealth -= 6; st.flags.bigboat = 1; return ["人を乗せて漁に出られる、大きな舟を新調しました。今日からあなたも舟持ちです。"]; } },
      { label: "見送る", desc: "財を残す", apply: () => ["見送りました。"] }
    ]); }
    if (!m && !f.hisagime && s.wealth >= 3 && luck("hisaAsk", 0.5)) { return branch(s, "販女", "浜の女たちが、干物や塩を背負って、内陸の村や市へ売りに行く仲間を探しています。", [
      { label: "販女として売り歩く", desc: "新しい過ごし方「干物を背負って売り歩く」（荷の仕入れ 財 1）", k: "rise", apply: (st) => { st.wealth -= 1; st.flags.hisagime = 1; return ["干物と塩を背負い、内陸の村や市へ売り歩く販女（ひさぎめ）になりました。"]; } },
      { label: "浜にとどまる", desc: "何も変わらない", apply: () => ["浜にとどまりました。"] }
    ], "Wikipedia「物売り」（行商する女性を総称して、販女・鬻女・販婦と称した）"); }
    return null;
  }
  if (s.st === "fushu") {
    if (m && !f.ifucho && s.year >= 812 && s.en >= ifuNeed(s) && luck("ifuAsk", 0.5)) { return branch(s, "夷俘長", "国司から、俘囚たちを束ねる夷俘長を務めないかと言われました。", [
      { label: "引き受ける", desc: "縁↑ 財↑ 仲間を裁く立場になる", k: "rise", apply: (st) => { st.flags.ifucho = 1; adj(st, { en: 5 }); return ["夷俘長に選ばれました。弘仁3年（812）から、夷俘長には俘囚の中の争いを裁き、罰する権限が与えられています。"]; } },
      { label: "断る", desc: "仲間と同じ立場でいる", apply: (st) => { adj(st, { en: -1 }); return ["断りました。仲間を裁く立場には、なりたくありません。"]; } }
    ], "Wikipedia「俘囚」（812年、国司に命じて俘囚の中から優れた者を夷俘長に選ばせ、俘囚社会の刑罰権を与えた）"); }
    if (!m && !f.ieAruji && s.married && (s.en >= 34 || (f.marryAge != null && a - f.marryAge >= 15)) && luck("aruAsk", 0.4)) { return branch(s, "家の切り盛り", "家の蓄えと、機織りの差配を任されることになりそうです。", [
      { label: "家の女主として切り盛りする", desc: "財↑ 新しい過ごし方「家の女主として…」", k: "rise", apply: (st) => { st.flags.ieAruji = 1; adj(st, { en: 2 }); return ["家の女主（あるじ）として、蓄えと機織りを差配することになりました。"]; } },
      { label: "まだ早い", desc: "何も変わらない", apply: () => ["まだ早いと断りました。"] }
    ]); }
    return null;
  }
  if (s.st === "nomin") {
    if (s.year >= 900 && !f.tato && s.wealth >= 3.5 && a >= 18 && again("tatoAsk")) { f.tatoAsk = a; return branch(s, "田堵の口", "国衙の役人が、荒れかけた公田を請け負って耕す者を探しています。種籾と、人を雇う元手があれば請け負えます。", [
      { label: "田堵として田を請け負う", desc: "財 3.5を元手に 以後の実り↑ 凶作の年は大損", k: "rise", apply: (st) => { st.wealth -= 3.5; st.flags.tato = 1; return ["田堵として、国衙の田を請け負いました。当たれば大きく、外れれば借金です。"]; } },
      { label: "見送る", desc: "今の田だけを耕す", apply: () => ["見送りました。請け負いの田は、別の家に回りました。"] }
    ], "田堵（荘園・国衙領の田を請作した有力百姓）／藤原明衡『新猿楽記』（大名田堵）"); }
    return null;
  }
  if (s.st === "genin") {
    if (!f.trusted && (f.goboe || 0) >= 10) { f.trusted = 1; return branch(s, "主人の覚え", "主人が、あなたの働きぶりに目を留めました。大事な用を任せたいと言います。", [
      { label: "大事な使いを任される", desc: "縁↑ 打たれることが減る", k: "rise", apply: (st) => { adj(st, { en: 3 }); return ["主人の大事な使いを任されるようになりました。ほかの下人とは、少し扱いが違います。"]; } },
      { label: "主人の子の守り役になる", desc: "体↑ 縁↑", k: "rise", apply: (st) => { adj(st, { en: 2, hp: 3 }); return ["主人の子の守り役を任されました。重い荷を担ぐ日が、少し減りました。"]; } }
    ]); }
    if (f.trusted && (f.goboe || 0) >= 25 && again("freeAsk", 4)) { f.freeAsk = a; return branch(s, "解放", "長年の働きに報いて、主人があなたを解き放とうと言い出しました。", [
      { label: "解き放たれて良民になる", desc: "下人ではなくなる。財は何もない", k: "rise", apply: (st) => { st.st = "nomin"; st.wealth = 0; adj(st, { en: 2 }); return ["主人の温情で解き放たれ、良民になりました。今日からは、税を払う側です。"]; } },
      { label: "主人のもとに残る", desc: "食べるには困らない 縁↑", apply: (st) => { st.flags.goboe = 15; adj(st, { en: 3 }); return ["主人のもとに残ることにしました。外の世界の飢えを、あなたは知っています。"]; } }
    ], "Wikipedia「良賤法」（奴婢などは高齢化や主人の温情などを理由に解放される場合があった）"); }
    return null;
  }
  return null;
}
function chNyoboRise(s) {
  const k = nyoboKey(s), lv = s.flags.nyoboLv || 0, nx = NYOBO_STEPS[k][lv + 1], tenji = nx === "典侍";
  return branch(s, "宮仕え ― " + nx + "に", tenji ? "長年の宮仕えが認められ、内侍司の次官・典侍（ないしのすけ）に任じられることになりました。帝の身近に仕え、女官たちを取り仕切る身です。" : "宮仕えぶりが認められ、内侍司の掌侍（ないしのじょう）、いわゆる内侍に任じられることになりました。", [
    { label: "謹んでお受けする", desc: "財↑ 縁↑ 務めが重くなる（体↓）", k: "rise", apply: (st) => { st.flags.nyoboLv = lv + 1; st.flags.oboe = 0; adj(st, { en: 6, hp: -2 }); return [nx + "に任じられました。" + (tenji ? "典侍には、大納言・中納言など公卿の娘が多く選ばれます。" : "掌侍は、内侍司の判官にあたる役です。")]; } },
    { label: "今の務めにとどまる", desc: "体は楽なまま", apply: (st) => { st.flags.oboe = (st.flags.oboe || 0) * 0.5; return ["辞退しました。気楽な女房の身のほうが、物語を読む暇があります。"]; } }
  ], "Wikipedia「内侍司」（尚侍・典侍・掌侍。平安時代半ば以降、事実上唯一の後宮官司。典侍は公卿の娘が多く選ばれた）");
}
// 僧の段の上がり目と、宗ごとの出来事
function monkBranch(s) {
  const f = s.flags, a = s.age, y = s.year;
  if (s.sex !== "m" || f.nyudo) return null;
  // 宗ごとの大事件
  if (y === 993 && f.sect === "tendai" && !f.sm993) { f.sm993 = 1; return branch(s, "山門と寺門", "比叡山で、円仁の門流と円珍の門流の争いが激しくなっています。七月に円珍派が円仁派の赤山禅院を壊し、八月には円仁派が円珍派の千手院を打ち壊しました。", [
    { label: "円仁の門流として山に残る（山門）", desc: "縁↑ 乱闘に巻き込まれるかも", apply: (st) => { adj(st, { en: 2, toku: -1 }); addRisk(st, 0.015, "山門と寺門の争いで", "堂舎を打ち壊す騒ぎの中でした。"); return ["山に残りました。円珍派の僧は千人ほどが山を追われ、円珍の像を抱いて山を下りていきました。"]; } },
    { label: "円珍の門流とともに園城寺へ下る（寺門）", desc: "山を離れる 縁↓ 徳↑", apply: (st) => { st.flags.sect = "jimon"; adj(st, { en: -2, toku: 2 }); return ["円珍の像を抱いて山を下りる僧たちに加わり、園城寺（三井寺）に移りました。比叡山の延暦寺を「山門」、園城寺を「寺門」と呼ぶようになります。"]; } }
  ], "Wikipedia「園城寺」（正暦4年＝993年の円仁派・円珍派の衝突。円珍派の僧約千人が山を下り、園城寺に移って延暦寺から独立した）"); }
  if (y === 1140 && f.sect === "shingon" && !f.kakuban) { f.kakuban = 1; return branch(s, "高野山の争い", "高野山で、覚鑁と、それに反発する僧たちの争いが激しくなっています。覚鑁は鳥羽上皇の院宣を得て大伝法院を建て、金剛峯寺の座主も兼ねていました。", [
    { label: "覚鑁に従う", desc: "縁↑ 襲われるかも", apply: (st) => { adj(st, { en: 3 }); addRisk(st, 0.03, "密厳院の焼き討ちで", "夜更けに、堂に火が放たれました。"); return ["覚鑁に従いました。この年、反発する僧たちが覚鑁の密厳院を襲い、焼き払いました。"]; } },
    { label: "反発する僧たちの側につく", desc: "徳↓", apply: (st) => { adj(st, { toku: -3, en: 1 }); return ["反発する僧たちの側につきました。この年、彼らは覚鑁の密厳院を襲い、焼き払いました。"]; } },
    { label: "どちらにも加わらない", desc: "何も起きない", apply: () => ["どちらにも加わりませんでした。山の上の争いは、山の下の人には、よく分からない話です。"] }
  ], "Wikipedia「覚鑁」（長承元年＝1132年に大伝法院を建立、1134年に金剛峯寺座主を兼ねる。保延6年＝1140年、反発した僧徒が密厳院を襲い焼き払った）"); }
  if (y === 1180 && f.sect === "nanto" && !f.nantoYaki) { f.nantoYaki = 1; return branch(s, "南都焼討", "平家に逆らった南都の大衆を討つため、平重衡の軍勢が奈良へ向かっています。興福寺と東大寺の僧たちは、武器を取って迎え撃つと言っています。", [
    { label: "大衆とともに寺を守る", desc: "縁↑ 命の危険", apply: (st) => { adj(st, { en: 4 }); addRisk(st, 0.25, "南都焼討", "火は、堂舎を次々にのみこみました。"); return ["大衆とともに、寺を守るために残りました。"]; } },
    { label: "経典を抱えて山へ逃れる", desc: "縁↓ 命は助かりやすい", apply: (st) => { adj(st, { en: -3, toku: 2 }); addRisk(st, 0.03, "南都焼討", "山へ逃れる道にも、火の粉が降っていました。"); return ["経典を抱えて山へ逃れました。振り返ると、奈良の空が赤く染まっていました。"]; } }
  ], "Wikipedia「南都焼討」（治承4年12月28日、平重衡の軍が東大寺・興福寺を攻め、主要な堂舎が全焼、焼死者多数）"); }
  // 段の上がり目
  if (f.shami && a - (f.shukkeAge == null ? a : f.shukkeAge) >= 2) return chJukai(s);
  if (f.shido && !f.hijiri && s.toku >= 35) { f.hijiri = 1; return branch(s, "聖", "念仏を唱えて歩くあなたを、人々が「聖（ひじり）」と呼んで手を合わせるようになりました。", [
    { label: "市や道ばたで念仏を勧める", desc: "徳↑ 縁↑ 新しい過ごし方「市に立ち、念仏を勧める」", k: "rise", apply: (st) => { adj(st, { toku: 2, en: 2 }); return [st.year >= 938 ? "市や道ばたに立って、念仏を勧めることにしました。都の東市では、空也が「市聖」と呼ばれています。" : "市や道ばたに立って、念仏を勧めることにしました。"]; } },
    { label: "橋や道を直して回る", desc: "徳↑↑ 体↓", k: "rise", apply: (st) => { adj(st, { toku: 4, hp: -2 }); return ["念仏を唱えながら、壊れた橋や道を直して回ることにしました。" + (st.year >= 938 ? "空也も、そうして諸国を巡りました。" : "")]; } }
  ], s.year >= 938 ? "Wikipedia「空也」（在俗の修行者として諸国を巡り、道路・橋を造る。938年から京の東市などで念仏を勧め、阿弥陀聖・市聖と呼ばれた）" : undefined); }
  if (f.shido && f.hijiri && !f.hijiriNa && s.en >= 40) { f.hijiriNa = 1; return branch(s, "名の知れた聖", "あなたの念仏を聞きに、貴賤を問わず人が集まるようになりました。", [
    { label: "勧進して堂を建てる", desc: "縁↑ 財↑", k: "rise", apply: (st) => { adj(st, { en: 3, w: 1 }); return ["名の知れた聖として勧進し、集まった寄進で小さな堂を建てました。" + kanjinNote()]; } },
    { label: "行き倒れを弔って回る", desc: "徳↑↑", k: "rise", apply: (st) => { adj(st, { toku: 5 }); return ["名の知れた聖として、打ち捨てられた亡骸を集めて弔って回りました。"]; } }
  ]); }
  if (f.shido && f.hijiriNa && s.en >= 55 && again2(f, "jukaiAsk", a, 5)) { f.jukaiAsk = a; return branch(s, "受戒", "あなたの名を聞いた比叡山の高僧が、戒壇で正式に受戒してはどうかと言ってきました。", [
    { label: "比叡山で受戒する", desc: "正式な僧になる 寺の位への道が開ける", k: "rise", apply: (st) => { st.flags.shido = 0; st.flags.jukai = 1; st.flags.sect = "tendai"; adj(st, { en: 3 }); return ["比叡山で受戒し、戒牒を受けました。私度の聖から、正式な僧になりました。空也も天暦2年（948）、比叡山で天台座主・延昌のもとに受戒しています。"]; } },
    { label: "聖のままでいる", desc: "何も変わらない", apply: () => ["聖のままでいることにしました。空也も、生涯どの宗にも偏らなかったといいます。"] }
  ], "Wikipedia「空也」（天暦2年＝948年、比叡山で天台座主・延昌のもとに受戒し「光勝」の号を受けた。生涯超宗派的立場を保った）"); }
  if (f.jukai && !f.shido && !(f.ajari || f.ikou || f.genja || f.sogo) && gakugyo(s) >= (f.nobleMonk ? 38 : 52) && again2(f, "ajariAsk", a, 3) && R() < 0.5) { f.ajariAsk = a; return chAjari(s); }
  return null;
}
function again2(f, k, a, n) { return f[k] == null || f[k] <= a - n; }
function chJukai(s) {
  const y = s.year, o = [];
  if (y >= 806) o.push({ label: y >= 822 ? "比叡山で大乗戒を受け、天台を学ぶ（延暦寺）" : "東大寺で受戒し、比叡山で天台を学ぶ（延暦寺）", desc: "才↑ 学問と修行の山。十二年の籠山の道も", k: "rise", apply: (st) => jukaiDo(st, "tendai") });
  if (y >= 816) o.push({ label: "東大寺で受戒し、真言を学ぶ（" + (y >= 823 ? "東寺・高野山" : "高野山") + "）", desc: "縁↑ 密教の修法で、加持の依頼が増える（財↑）", k: "rise", apply: (st) => jukaiDo(st, "shingon") });
  o.push({ label: "東大寺で受戒し、南都で学ぶ（興福寺・東大寺）", desc: "才↑ 縁↑ 経論の学問と論義。維摩会の講師への道", k: "rise", apply: (st) => jukaiDo(st, "nanto") });
  return branch(s, "受戒 ― どこで学ぶか", "沙弥として二年が過ぎました。戒壇で具足戒を受け、正式な僧となる時です。どこで受戒し、何を学びますか。", o,
    "Wikipedia「僧」（沙弥は具足戒をまだ受けていない見習いの僧）／「戒牒」（受戒した僧尼に交付される公験）／「延暦寺」（806年に天台宗の開宗が許可）／「東寺」（823年に空海へ下賜）／「高野山」（816年に空海へ下賜）");
}
function jukaiDo(st, sect) {
  const f = st.flags; f.shami = 0; f.jukai = 1; f.sect = sect;
  if (sect === "tendai") { adj(st, { sai: 4 }); return [st.year >= 822 ? "比叡山で大乗戒を受け、戒牒を受けました。弘仁13年（822）、最澄の死の七日後に許された、比叡山だけの授戒です。これで正式な僧です。" : "東大寺の戒壇で受戒して戒牒を受け、比叡山に上りました。最澄の開いた天台の山です。"]; }
  if (sect === "shingon") { adj(st, { en: 3 }); return ["東大寺の戒壇で受戒して戒牒を受け、" + (st.year >= 823 ? "東寺に入りました。弘仁14年（823）に嵯峨天皇から空海に下賜された、真言密教の根本道場です。" : "高野山に上りました。弘仁7年（816）に嵯峨天皇から空海に下賜された、修禅の道場です。")]; }
  adj(st, { sai: 3, en: 2 }); return ["東大寺の戒壇で受戒し、戒牒を受けました。南都の大寺で、経論の学問と論義を学びます。"];
}
function chAjari(s) {
  const f = s.flags;
  if (f.shugen) return branch(s, "験者", s.year >= 1090 ? "山での修行が知られ、熊野へ参る人々から、先達として道案内と祈祷を頼まれるようになりました。" : "山での修行が知られ、病人の加持を頼みに来る人が増えました。", [
    { label: s.year >= 1090 ? "熊野詣の先達を務める" : "験者として加持を引き受ける", desc: "財↑ 縁↑", k: "rise", apply: (st) => { st.flags.genja = 1; if (st.year >= 1090) st.flags.sendatsu = 1; adj(st, { en: 5 }); return [st.year >= 1090 ? "熊野詣の先達を務めるようになりました。寛治4年（1090）には、園城寺の増誉が白河上皇の熊野参詣の先達を務めています。" : "験者として、加持を引き受けるようになりました。"]; } },
    { label: "山にこもり続ける", desc: "徳↑", apply: (st) => { adj(st, { toku: 3 }); return ["山にこもり続けることにしました。"]; } }
  ], s.year >= 1090 ? "Wikipedia「増誉」（1090年、白河上皇の熊野参詣の先達を務め、最初の熊野三山検校に任じられた）／「熊野詣」（参拝者は修験者の先達に導かれた）" : "Wikipedia「修験道」（修験者・山伏）");
  if (f.sect === "nanto") return branch(s, "維摩会の講師", "学識を買われ、興福寺の維摩会で講師を務めないかと声がかかりました。南都の三つの大きな法会で講師を務め上げた僧は「已講」と呼ばれ、僧綱へ上る道が開けます。", [
    { label: "引き受ける", desc: "縁↑↑ 已講となり、僧綱への道が開ける", k: "rise", apply: (st) => { st.flags.ikou = 1; st.flags.ev_ikou = 1; adj(st, { en: 6 }); return ["講師を務め上げ、已講と呼ばれるようになりました。"]; } },
    { label: "まだ学びが足りないと辞退する", desc: "才↑", apply: (st) => { adj(st, { sai: 2 }); return ["辞退しました。もう少し、経を読みます。"]; } }
  ], "Wikipedia「已講」（南都三会＝宮中御斎会・興福寺維摩会・薬師寺最勝会の講師を勤め上げた僧の称号）／「維摩会」");
  return branch(s, "伝法灌頂", "師の僧が、密教の法を伝える伝法灌頂をあなたに受けさせると言います。" + (f.nobleMonk ? "貴い家の出なので、若くして阿闍梨の称が許されるのです（一身阿闍梨）。" : ""), [
    { label: "伝法灌頂を受ける", desc: "縁↑ 阿闍梨となり、修法を頼まれる（財↑）", k: "rise", apply: (st) => { st.flags.ajari = 1; adj(st, { en: 5 }); return ["伝法灌頂を受け、阿闍梨となりました。" + (st.flags.sect === "shingon" ? "これからは、修法の導師を務めます。" : "天台でも、密教の修法を担う僧は阿闍梨と呼ばれます。")]; } },
    { label: "まだ早いと辞退する", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["辞退しました。まだ、自分には早いと思いました。"]; } }
  ], "Wikipedia「阿闍梨」（伝法灌頂を受けた伝法阿闍梨。皇族や摂家の子弟が若くして許された一身阿闍梨。天皇の関わる儀式で修法を行う僧に与えられた職位）");
}
// 一年ごとの立身の動き（積もるものと、運しだいの昇進）
function riseYear(s) {
  const f = s.flags, e = (s.plan && s.plan.eff) || {};
  if (s.age < 15 || !s.alive || s.forceDeath) return;
  honPromote(s);
  if (f.nyobo && s.st !== "so") f.oboe = (f.oboe || 0) + 1 + s.sai / 60 + s.en / 90 + (e.nyobo ? 0.5 : 0);
  if (f.nyobo && s.st !== "so" && R() < 0.012 + (f.nyoboLv || 0) * 0.006) {
    f.nyobo = 0; f.nyoboLv = 0; f.oboe = 0; f.nyoboOut = 1; adj(s, { en: -5 });
    downLog(s, "仕えていた后が亡くなり、女房たちは散り散りに宮中を退きました。あなたも宮仕えを辞しました。" + (s.year >= 1000 ? "清少納言も、定子が亡くなってまもなく宮仕えを辞しています。" : ""), s.year >= 1000 ? "Wikipedia「清少納言」（長保2年＝1000年に定子が出産時に亡くなってまもなく、宮仕えを辞した）" : undefined);
  }
  if (s.st === "genin") f.goboe = (f.goboe || 0) + (s.plan && s.plan.id === "g_serve" ? 1.5 : 0.4) + s.en / 80;
  if (f.kisaki && !s.kokumo && s.age < 45 && (s.st === "kugyo" || s.st === "kouzoku") && R() < (f.rikko ? 0.02 : 0.006)) { s.kokumo = true; adj(s, { en: 30 }); riseLog(s, "産んだ皇子が即位しました。あなたは国母（天皇の母）です。"); }
  if (f.menotoK && f.nyobo && !f.sanmi && R() < 0.05) { f.sanmi = 1; adj(s, { en: 8 }); riseLog(s, "乳母として育てた皇子が即位し、その乳母として従三位に叙されました。紫式部の娘・大弐三位も、後冷泉天皇の乳母として、天皇の即位とともに従三位に叙されています（1054年）。", "Wikipedia「大弐三位」（1025年に親仁親王の乳母。天喜2年＝1054年、後冷泉天皇の即位とともに従三位）"); }
  if (s.st === "so" && s.sex === "m") monkSectLog(s);
  if (s.st === "so" && (s.sex !== "m" || f.nyudo || (!f.jukai && !f.shami && !f.shido)) && !f.ojoMark && s.toku >= ojoNeed(s)) { f.ojoMark = 1; log(s, "寺の老僧に、「このまま念仏を続ければ、極楽往生も望めましょう」と言われました。", "good"); }
}
// 宗ごとの知らせ（年で決まる）
function monkSectLog(s) {
  const f = s.flags, y = s.year, sect = f.sect;
  const once = (k, p, t, src) => { if (!f[k] && R() < p) { f[k] = 1; log(s, t, "n", src); } };
  if (sect === "shingon") {
    if (y === 835) once("l835", 1, "高野山で、空海が入定したと知らせが届きました（承和2年3月21日）。", "Wikipedia「空海」");
    if (y === 921) once("l921", 1, "空海に、弘法大師の諡号が贈られました。", "Wikipedia「空海」（921年、弘法大師の諡号を追贈）");
    if (y >= 1132 && y <= 1139) once("l1132", 0.3, "覚鑁が鳥羽上皇の院宣を得て、高野山に大伝法院を建てました（1132年）。乱れた真言宗を建て直すのだそうです。", "Wikipedia「覚鑁」");
  }
  if (f.shugen && y >= 1090) once("l1090", 0.3, "園城寺の増誉が、白河上皇の熊野参詣の先達を務め、初めての熊野三山検校に任じられました。山の行者たちにとって、晴れがましい話です。", "Wikipedia「増誉」（寛治4年＝1090年）");
  if (sect === "nanto" && y === 1181 && f.nantoYaki) once("l1181", 1, "後白河法皇が東大寺の再建を命じ、重源が大勧進職に任じられました。勧進聖たちが、寄進を募って諸国へ散っていきます。", "Wikipedia「勧進」（養和元年＝1181年、重源を東大寺の大勧進職に任命）");
  if (y >= 1117 && y <= 1132) once("lRyonin", 0.2, "大原の良忍が、一人の念仏が万人の念仏に通じるという融通念仏を説きはじめました。", "Wikipedia「良忍」（1117年に融通念仏を創始）");
  if (y >= 1175) once("lHonen", 0.2, "比叡山で学んだ法然が、ひたすら「南無阿弥陀仏」と唱えれば、誰でも極楽へ往生できるという専修念仏を説きはじめました。", "Wikipedia「法然」（承安5年＝1175年に専修念仏を説く）");
}
// 立場で増える稼ぎ（年あたり）
function riseIncome(s) {
  const f = s.flags; let x = 0;
  if (s.st === "kouzoku") x += (f.hon || 0) * 12;
  if (f.nyobo) x += [0, 4, 8][f.nyoboLv || 0] + (f.menotoK ? 4 : 0) + (f.sanmi ? 10 : 0);
  if (f.kita) x += 3;
  if (s.st === "kyomin") x += (f.kShoku ? 0.6 : 0) + (f.kakae ? 0.3 : 0) + (f.kIchi ? 0.4 : 0) + (f.hotone ? 0.5 : 0);
  if (s.st === "kugutsu") x += (f.kNa ? 0.8 : 0) + (f.kShisho ? 1 : 0) + (f.chosha ? 2 : 0);
  if (s.st === "gozoku") x += (f.zaichoG ? 4 : 0) + (f.gunjiN ? 3 : 0) + (f.iedoji ? 1.5 : 0);
  if (s.st === "gyomin" && f.jinin) x += 1;
  if (s.st === "fushu") x += (f.ifucho ? 1 : 0) + (f.ieAruji ? 0.3 : 0);
  if (s.st === "so") x += (f.ajari ? 3 : 0) + (f.genja ? 2 : 0) + (f.ikou ? 2 : 0) + (f.hijiriNa ? 0.6 : 0);
  return x;
}

/* ---------------- 庶民の小さな出来事（選択式） ---------------- */
// 下級官人の家業（官司請負制：紀伝道の菅原・大江、明経道の中原・清原、明法道の坂上、算道の小槻、医道の和気・丹波、暦道の賀茂、陰陽道の安倍）
const KAGYO = {
  "菅原": { name: "紀伝道", work: ["大学寮で、学生たちに『文選』を講じました。", "上の公卿に頼まれて、願文の文章を代わりに書きました。名前が出るのは公卿の方です。"] },
  "大江": { name: "紀伝道", work: ["大学寮で、学生たちに『史記』を講じました。", "上の公卿に頼まれて、願文の文章を代わりに書きました。名前が出るのは公卿の方です。"] },
  "中原": { name: "明経道", work: ["経書の注釈を、一字一字書き写しました。", "儒教の経書を、若い官人に講じました。"] },
  "清原": { name: "明経道", work: ["経書の注釈を、一字一字書き写しました。", "儒教の経書を、若い官人に講じました。"] },
  "坂上": { name: "明法道", work: ["罪人の量刑について、律令の条文を引いた意見書を書きました。", "国司と郡司の争いを、律令に照らして調べました。"] },
  "小槻": { name: "算道", work: ["諸国から上がってきた税の帳簿を検算しました。毎年、数字の合わない国があります。", "田の面積を測る算術を、若い官人に教えました。"] },
  "和気": { name: "医道", work: ["典薬寮で、薬を調合しました。", "貴族の病床に呼ばれ、脈を取りました。加持祈祷の僧と、枕元の場所を取り合いました。"] },
  "丹波": { name: "医道", work: ["典薬寮で、薬を調合しました。", "貴族の病床に呼ばれ、脈を取りました。加持祈祷の僧と、枕元の場所を取り合いました。"] },
  "賀茂": { name: "暦道", work: ["来年の暦を作りました。日ごとの吉凶の書き込みに、貴族たちは一喜一憂します。", "日食の日取りを計算しました。外れたら、大ごとです。"] },
  "安倍": { name: "陰陽道", work: ["貴族に呼ばれ、物忌みの日取りを占いました。", "方角の吉凶を占い、方違えの行き先を勧めました。"] }
};
function menotoName(s) { return s.menoto ? nameOf(s.menoto.childNm, s.age, s.menoto.childSex) : ""; }
function kagyoOf(s) { return s.nm && KAGYO[s.nm.uji] ? KAGYO[s.nm.uji] : null; }
// 下人の主人の種類（生まれの暮らし向き。ほかの身分から下人になった人は、地方豪族の家）
function geninMaster(s) { return s.birthStatus === "genin" && s.tier ? s.tier.id : "gozoku"; }
function isNobleOrKanjin(s) { return (isNoble(s) || s.st === "kanjin") && s.age >= 14; }
// 勧進帳：寄進（投げ銭）してくださった方の名。画面側から setKanjin で渡す
let KANJIN = [];
function setKanjin(list) { KANJIN = (Array.isArray(list) ? list : []).filter(x => typeof x === "string" && x.trim()).map(x => x.trim().slice(0, 20)); }
function kanjinNote() { return KANJIN.length && R() < 0.6 ? "勧進帳には、「" + pick(KANJIN) + "」の名も記されていました。" : ""; }
function ev(title, lead, options, src) { return { title, lead, options, src }; }
function merchant(y) { return y < 907 ? "唐の商人" : (y < 960 ? "唐や呉越の商人" : "宋の商人"); }
const SMALL = [
  { id: "mushin", when: (s) => s.age >= 25 && s.st !== "genin" && s.st !== "so" && s.wealth > 12 * sc(s), build: (s) => ev("一族の無心", "遠縁の者が、" + (isNoble(s) || s.st === "kanjin" ? "除目に向けた贈り物の費え" : s.st === "kyomin" || s.st === "kugutsu" ? "借りの返済に要る銭" : "種籾と年貢の足し") + "を貸してほしいと、頭を下げに来ました。蓄えのある家には、こういう話が絶えません。", [
    { label: "貸してやる", desc: "財↓ 縁↑ 返ってくるかは分からない", apply: (st) => { const c = Math.round(Math.max(1, st.wealth * 0.12) * 10) / 10; st.wealth -= c; st.flags.mushinAmt = c; adj(st, { en: 3 }); return ["財 " + fmtW(c) + " を貸しました。証文は書きましたが、相手は親類です。"]; } },
    { label: "断る", desc: "縁↓", apply: (st) => { adj(st, { en: -3 }); return ["断りました。遠縁の者は、黙って帰っていきました。"]; } }
  ]) },
  // ---- 貴族・官人 ----
  { id: "katatagae", when: (s) => isNobleOrKanjin(s), build: (s) => ev("方違え", "明日は出かける用があるのに、陰陽師によれば、その方角が塞がっています。", [
    { label: "方違えをする", desc: "縁↓ 何も起きない", apply: (st) => { adj(st, { en: -1 }); return ["前の晩、知り合いの家に泊まって方角を変えました。もてなしは何もありませんでした。清少納言が「すさまじきもの」に挙げた、あれです。"]; } },
    { label: "構わず出かける", desc: "縁↑ 体↓かも", apply: (st) => { adj(st, { en: 2 }); if (R() < 0.35) { adj(st, { hp: -4 }); return ["構わず出かけました。その夜、熱が出ました。周りは「それ見たことか」という顔をしています。"]; } return ["構わず出かけました。特に何も起きませんでした。"]; } }
  ], "Wikipedia「方違え」／『枕草子』「すさまじきもの」") },
  { id: "koshin", when: (s) => isNobleOrKanjin(s) && s.year >= 838, build: (s) => ev("庚申の夜", "今夜は庚申の夜です。眠ると、体の中の虫が天に昇って、あなたの罪を告げ口するといいます。", [
    { label: "眠らずに語り明かす", desc: "縁↑ 体↓", apply: (st) => { adj(st, { en: 2, hp: -1 }); return ["皆で碁を打ち、歌を詠み、夜を明かしました。"]; } },
    { label: "眠る", desc: "徳↓", apply: (st) => { adj(st, { toku: -1 }); return ["眠りました。虫が何を告げ口したかは、分かりません。"]; } }
  ], "Wikipedia「庚申信仰」（平安時代に伝来。円仁の838年の記事に、日本の庚申の夜は眠らずに過ごすとある）") },
  { id: "ishiyama", when: (s) => isNobleOrKanjin(s) && s.year >= 950 && ["kyo", "kinai"].includes(s.region), build: (s) => ev("石山詣で", "石山寺に参って、何日かこもりたいと思っています。" + (s.sex === "f" ? "女房たちのあいだで、はやっているのです。" : ""), [
    { label: "参籠する", desc: "徳↑↑ 財↓ 体↓", apply: (st) => { adj(st, { toku: 5, w: -0.6 * sc(st), hp: -2 }); return ["逢坂の関を越えて石山寺に参り、何日かこもって祈りました。夜、湖の上に月が出ていました。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。"] }
  ], "Wikipedia「石山寺」（石山詣は宮廷の女性のあいだで盛んになり、『蜻蛉日記』『更級日記』にも見える）") },
  { id: "sakin", when: (s) => s.region === "michinoku" && s.sex === "m" && ["nomin", "gozoku", "fushu"].includes(s.st) && s.age >= 15 && s.age < 50, build: (s) => ev("川の砂金", "上流の沢で砂金が採れるという話を聞きました。陸奥の金は、都でも珍重されています。", [
    { label: "沢へ砂金を採りに行く", desc: "財が大きく増えるか、体を壊すか", apply: (st) => { if (R() < 0.4) { adj(st, { w: 1.5 * sc(st) }); return ["冷たい沢に何日も浸かって、砂金を少し採りました。国府の交易で、思った以上の値がつきました。"]; } adj(st, { hp: -5 }); return ["冷たい沢に何日も浸かりましたが、光ったのは石ばかりでした。足の冷えが、なかなか治りません。"]; } },
    { label: "田の仕事を優先する", desc: "何も起きない", apply: () => ["田の仕事を優先しました。金は、金持ちのところに集まるものです。"] }
  ], "Wikipedia「陸奥国」（交易雑物に砂金。特産物の金・名馬）") },
  { id: "hase", when: (s) => isNobleOrKanjin(s) && s.year >= 950 && ["kyo", "kinai"].includes(s.region) && s.age >= 14, build: (s) => ev("初瀬詣で", "大和の長谷寺（初瀬）の観音に参りたいと思っています。都から何日もかかる旅です。", [
    { label: "参って、籠もる", desc: "徳↑↑ 財↓ 体↓ 夢のお告げがあるかも", apply: (st) => { adj(st, { toku: 4, w: -0.8 * sc(st), hp: -3 }); if (R() < 0.3) { adj(st, { en: 3 }); return ["初瀬に参り、籠もって祈りました。明け方、夢に僧が現れて何かを告げました。何を告げられたのかは、目が覚めると思い出せませんでした。良いお告げだったことにしました。"]; } return ["初瀬に参り、籠もって祈りました。帰り道、宇治のあたりで雨に降られました。"]; } },
    { label: "今年は見送る", desc: "何も起きない", apply: () => ["見送りました。"] }
  ], "Wikipedia「長谷寺」（平安時代中期以降、観音霊場として貴族の信仰を集めた）") },
  { id: "gosechi", once: true, when: (s) => (s.st === "kugyo" || s.st === "kizoku") && s.sex === "f" && !s.married && s.age >= 11 && s.age <= 16, build: (s) => ev("五節の舞姫", "新嘗祭の豊明節会で舞う五節の舞姫に、あなたが選ばれました。舞姫は、公卿の娘から二人、受領や殿上人の娘から二人が選ばれます。家の名誉ですが、局の設えや付き添いの女房・童女の装束に、たいへんな費用がかかります。", [
    { label: "舞姫を務める", desc: "縁↑↑ 財↓↓", apply: (st) => { adj(st, { en: 6, w: -3 * sc(st) }); return ["五節の舞姫を務めました。帝の御前で、大歌に合わせて袖を翻しました。装束の費用の話は、家ではしばらく禁句になりました。"]; } },
    { label: "病と称して辞退する", desc: "縁↓", apply: (st) => { adj(st, { en: -3 }); return ["病と称して辞退しました。三善清行も、舞姫の費用がかさむことを嘆いています。"]; } }
  ], "Wikipedia「五節舞」（舞姫は公卿の娘2人、受領・殿上人の娘2人。奉仕には多大な費用を要した。914年の『意見封事十二箇条』も触れる）") },
  { id: "utaawase", when: (s) => (isNoble(s) || s.st === "kanjin") && s.age >= 16 && s.year >= 900, build: (s) => ev("歌合に召される", "ある屋敷の歌合に、歌人として召されました。左右の組に分かれて一首ずつ比べ、判者が勝ち負けを決めます。", [
    { label: "歌を出す", desc: "才しだいで縁↑。負ければ縁↓", apply: (st) => { if (R() < 0.3 + st.sai / 150) { adj(st, { en: 4, sai: 1 }); return ["あなたの歌が勝ちました。判者の判詞に、あなたの名が残りました。"]; } adj(st, { en: -2 }); return ["負けました。判者は、あなたの歌の言葉が古めかしいと評しました。"]; } },
    { label: "物忌みと称して辞退する", desc: "何も起きない", apply: () => ["物忌みと称して辞退しました。家で、自分ならどう詠んだかを考えて過ごしました。"] }
  ], "Wikipedia「歌合」") },
  { id: "sumaibito", once: true, when: (s) => s.sex === "m" && ["nomin", "gozoku", "gyomin", "bushi"].includes(s.st) && s.region !== "kyo" && s.age >= 17 && s.age <= 32 && s.hp >= 60 && s.year < 1170, build: (s) => ev("相撲人の召し", "近衛府の部領使（ことりつかい）が国に来て、七月の相撲節会に出す相撲人を探しています。力自慢の噂を聞いて、あなたのところにも来ました。", [
    { label: "都へ上る", desc: "体↓ 縁↑ 都が見られる", apply: (st) => { adj(st, { en: 4, hp: -3 }); if (R() < 0.35) { adj(st, { en: 3, w: 1 * sc(st) }); return ["都へ上り、相撲節会で取りました。帝の御前で、勝ちました。国に帰ると、村じゅうがその話でもちきりでした。"]; } return ["都へ上り、相撲節会で取りました。負けました。都の土の味を、国に持ち帰りました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。田の仕事を、誰が代わってくれるわけでもないので。"] }
  ], "Wikipedia「相撲節会」（左右近衛府が諸国に部領使を派遣して相撲人を選んだ。7月16日に期日が固定）") },
  { id: "kemari", when: (s) => isNobleOrKanjin(s) && s.sex === "m" && s.year >= 1050 && s.age < 55, build: (s) => ev("蹴鞠の会", "ある屋敷の庭で、蹴鞠の会が開かれます。", [
    { label: "加わる", desc: "縁↑ 体しだい", apply: (st) => { if (st.hp + R() * 40 > 60) { adj(st, { en: 4 }); return ["鞠を一度も落とさずに蹴り続けました。名足だと褒められました。"]; } adj(st, { en: -1, hp: -2 }); return ["鞠を追って転びました。烏帽子が落ちました。"]; } },
    { label: "見物する", desc: "縁↑", apply: (st) => { adj(st, { en: 1 }); return ["見物しました。"]; } }
  ], "Wikipedia「蹴鞠」（平安時代に流行した）") },
  { id: "monogatari", when: (s) => isNobleOrKanjin(s) && s.sex === "f" && s.year >= 1008 && s.age < 40, build: (s) => ev("物語の写本", "知り合いが、評判の『源氏物語』の写本を貸してくれるといいます。", [
    { label: "借りて読みふける", desc: "才↑↑ 体↓", apply: (st) => { adj(st, { sai: 4, hp: -1 }); return ["昼は一日中、夜は灯を近づけて読みふけりました。菅原孝標女も、少女のころ同じことをしていました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ], "Wikipedia「更級日記」（『源氏物語』を読みふけった少女時代）") },
  { id: "kaerusa", when: (s) => isNobleOrKanjin(s) && s.age >= 14 && s.age < 45, build: (s) => ev("文が届く", (s.sex === "f" ? "見知らぬ男から" : "以前から気になっている女から") + "、歌を書いた文が届きました。", [
    { label: "歌を返す", desc: "才しだいで縁↑", apply: (st) => { if (st.sai + R() * 40 > 45) { adj(st, { en: 3 }); return ["気の利いた歌を返しました。相手からまた文が来ました。"]; } adj(st, { en: -1 }); return ["歌を返しましたが、返事は来ませんでした。歌が、少しまずかったのかもしれません。"]; } },
    { label: "返さない", desc: "何も起きない", apply: () => ["返しませんでした。"] }
  ]) },
  // ---- 俘囚 ----
  { id: "ihai", once: true, when: (s) => s.st === "fushu" && s.region === "michinoku" && s.year < 900 && s.age >= 14 && s.age <= 40, build: (s) => ev("移配の命", "国府から、一族ごと遠い国へ移るよう命じられました。移った先では、国が食べ物を与えるといいます。", [
    { label: "命に従って移る", desc: "遠い国で俘囚料を受けて暮らす", apply: (st) => { st.region = pick(["togoku", "togoku", "kyushu", "saigoku"]); st.flags.ihai = 1; adj(st, { en: -2 }); return ["一族とともに、" + REGION[st.region] + "へ移されました。山の形が、まるで違います。"]; } },
    { label: "山へ逃げる", desc: "陸奥に残れる。追っ手が来る", apply: (st) => { addRisk(st, 0.05, "移配を拒んで討たれて", "追っ手は、山の道をよく知る者でした。"); adj(st, { en: -3 }); return ["山へ逃げ込みました。しばらくは、追っ手の影におびえて暮らします。"]; } }
  ], "Wikipedia「俘囚」（9世紀には数多くの俘囚が内国へ移配された）") },
  { id: "fkenka", when: (s) => s.st === "fushu" && s.sex === "m" && s.age >= 15, build: (s) => ev("公民との争い", "隣の村の公民が、あなたたちの狩り場で勝手に木を切っています。", [
    { label: (s.year >= 812 ? "夷俘長に訴える" : "族長に訴える"), desc: "縁しだい", apply: (st) => { if (R() < 0.3 + st.en / 150) { adj(st, { en: 2, w: 0.3 }); return ["訴えが聞き入れられ、公民たちは引き下がりました。"]; } adj(st, { en: -1 }); return ["国司は、公民の言い分を聞きました。いつものことです。"]; } },
    { label: "弓を持って追い払う", desc: "財↑ 危険 縁↓", apply: (st) => { addRisk(st, 0.02, "公民との争いで", "相手も、黙ってはいませんでした。"); adj(st, { en: -2, w: 0.4 }); return ["弓を構えて追い払いました。国府に知らせが行きました。"]; } },
    { label: "黙って引き下がる", desc: "縁↓", apply: (st) => { adj(st, { en: -1 }); return ["引き下がりました。"]; } }
  ], "Wikipedia「俘囚」（俘囚と公民百姓との摩擦）") },
  { id: "kuma", when: (s) => s.st === "fushu" && s.sex === "m" && s.age >= 15 && s.age < 55, build: (s) => ev("山の主", "狩りの途中、大きな熊に出くわしました。", [
    { label: "弓で仕留める", desc: "腕しだいで財↑↑ 縁↑", apply: (st) => { if (st.hp + R() * 50 > 60) { adj(st, { w: 1.2, en: 3 }); return ["一矢で仕留めました。熊の胆は、国府で高く売れます。"]; } addRisk(st, 0.08, "熊に襲われて", "二の矢をつがえる暇は、ありませんでした。"); adj(st, { hp: -10 }); return ["矢は急所を外れました。熊が向かってきます。"]; } },
    { label: "そっと退く", desc: "何も起きない", apply: () => ["そっと退きました。山の主とは、争わないものです。"] }
  ]) },
  { id: "kaeru", once: true, when: (s) => s.st === "fushu" && s.region !== "michinoku" && s.age >= 18 && s.age < 50, build: (s) => ev("陸奥へ", "陸奥へ逃げ帰ろうという仲間がいます。見つかれば、ただでは済みません。", [
    { label: "ともに逃げ帰る", desc: "成功すれば陸奥へ。失敗すれば…", apply: (st) => { if (R() < 0.5) { st.region = "michinoku"; adj(st, { en: 2, w: -st.wealth * 0.5 }); return ["幾つもの国を抜け、陸奥の山にたどり着きました。"]; } addRisk(st, 0.1, "逃げ帰る途中で捕らえられて", "国境の関は、思ったより厳しかったのです。"); adj(st, { hp: -10, en: -4 }); return ["国境で捕らえられました。"]; } },
    { label: "この土地に残る", desc: "何も起きない", apply: () => ["残ることにしました。子どもたちにとっては、ここが故郷です。"] }
  ]) },
  { id: "fkeigo", when: (s) => s.st === "fushu" && s.sex === "m" && s.region !== "michinoku" && s.year < 950 && s.age >= 16 && s.age < 50, build: (s) => ev("武芸を見込まれて", "国司が、盗賊の追捕に俘囚の弓の腕を借りたいと言ってきました。", [
    { label: "応じる", desc: "縁↑↑ 危険", apply: (st) => { adj(st, { en: 5, w: 0.5 }); addRisk(st, 0.03, "盗賊の追捕で", "盗賊も、弓を持っていました。"); return ["馬を駆って盗賊を追い、国司から褒美をもらいました。"]; } },
    { label: "断る", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["断りました。国司の覚えは、少し悪くなりました。"]; } }
  ], "Wikipedia「俘囚」（弓術と馬術に優れ、防人より戦闘能力が高いと評価された）") },
  { id: "fkoeki", when: (s) => s.st === "fushu" && s.region === "michinoku" && s.age >= 16, build: (s) => ev("鷲の羽の値", "国府の役人が、あなたの鷲の羽と毛皮を安く買い叩こうとしています。", [
    { label: "仕方なく売る", desc: "財↑", apply: (st) => { adj(st, { w: 0.4 }); return ["売りました。都では、この羽が何倍もの値で取り引きされるそうです。"]; } },
    ...(s.year >= 1000 && s.year < 1062 ? [{ label: "安倍氏の館に持っていく", desc: "財↑↑ 縁↑ 国府ににらまれる", apply: (st) => { adj(st, { w: 1, en: 2 }); st.flags.abeKin = 1; return ["安倍氏の館に持ち込みました。高く買い取ってもらえました。国府の役人は、面白くなさそうです。"]; } }] : []),
    { label: "売らずに持ち帰る", desc: "何も起きない", apply: () => ["売らずに持ち帰りました。"] }
  ], "Wikipedia「俘囚」（特産物を貢ぎ、事実上の交易で力を得た）") },
  { id: "fushuhei", once: true, when: (s) => s.st === "fushu" && s.sex === "m" && s.region === "michinoku" && s.year >= 1000 && s.age >= 16 && s.age <= 40, build: (s) => ev("館の兵", "陸奥の有力な俘囚の長の館が、弓と馬の使える若者を集めています。", [
    { label: "館の兵になる", desc: "武士（郎党）として生きる 戦では危ない", apply: (st) => { becomeRodo(st); return ["館に入り、兵として仕えることになりました。主人の戦は、あなたの戦です。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ], "Wikipedia「俘囚」（俘囚長の安倍氏、俘囚主の清原氏）") },
  // ---- 傀儡子・遊女 ----
  { id: "inzen", once: true, when: (s) => s.st === "kugutsu" && s.sex === "f" && s.year >= 1158 && s.year <= 1185 && s.age >= 16 && s.sai >= 45, build: (s) => ev("院の御所へ", "後白河院が、今様の上手を探しているそうです。あなたの評判が、院の耳に届きました。", [
    { label: "参上する", desc: "縁↑↑ 財↑", apply: (st) => { if (st.sai + R() * 40 > 70) { st.flags.inzen = 1; adj(st, { en: 12, w: 5 }); return ["院の御所に召され、部屋を与えられました。青墓の傀儡女の養女・乙前も、こうして院の今様の師となりました。"]; } adj(st, { en: 3 }); return ["院の前で歌いました。院は「なかなかよい」とだけ言いました。それきり、お召しはありませんでした。"]; } },
    { label: "宿に残る", desc: "何も起きない", apply: () => ["宿に残りました。院の御所は、気が張りそうです。"] }
  ], "Wikipedia「乙前」（保元3年＝1158年、後白河院と対面して師弟の縁を結び、御所内に部屋を用意された）") },
  { id: "kutage", when: (s) => s.st === "kugutsu" && s.age >= 14, build: (s) => ev("国司の宴", "任国へ下る国司の一行が宿に泊まり、宴で芸を所望されました。", [
    { label: s.sex === "f" ? "今様を歌う" : "芸を見せる", desc: "才しだいで財↑↑ 縁↑", apply: (st) => { if (st.sai + R() * 40 > 40) { adj(st, { w: 1.2, en: 3 }); return ["大いに受けました。国司は、たっぷり禄をくれました。"]; } adj(st, { w: 0.2, en: -1 }); return ["受けませんでした。国司は、途中で寝てしまいました。"]; } },
    { label: "断る", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["断りました。次からは、別の一座が呼ばれるでしょう。"]; } }
  ]) },
  { id: "kyoujo", once: true, when: (s) => s.st === "kugutsu" && s.sex === "f" && s.age >= 25, build: (s) => ev("身寄りのない娘", "宿の近くで、身寄りのない幼い娘が泣いています。", [
    { label: "養女にして芸を教える", desc: "財↓ 縁↑ 徳↑", apply: (st) => { adj(st, { w: -0.5, en: 2, toku: 3 }); return ["養女にして、今様を教えることにしました。院の師となった乙前も、傀儡子の目井の養女でした。"]; } },
    { label: "見なかったことにする", desc: "徳↓", apply: (st) => { adj(st, { toku: -2 }); return ["見なかったことにしました。"]; } }
  ], "Wikipedia「乙前」（美濃国青墓宿の傀儡師目井の養女）") },
  { id: "ktouzoku", when: (s) => s.st === "kugutsu" && s.flags.settled !== 1 && s.age >= 14, build: (s) => ev("峠の盗賊", "峠道で、盗賊に囲まれました。", [
    { label: "芸を見せて気をそらす", desc: "才しだい", apply: (st) => { if (st.sai + R() * 50 > 50) { adj(st, { en: 1 }); return ["芸を見せているうちに、盗賊たちは笑い出し、そのまま通してくれました。"]; } adj(st, { w: -0.6, hp: -5 }); return ["盗賊は芸に興味がありませんでした。荷を奪われ、殴られました。"]; } },
    { label: "荷を捨てて逃げる", desc: "財↓", apply: (st) => { adj(st, { w: -0.5 }); return ["荷を捨てて逃げました。命は、荷より軽くはありません。"]; } }
  ]) },
  { id: "shira", once: true, when: (s) => s.st === "kugutsu" && s.sex === "f" && s.year >= 1130 && s.age >= 13 && s.age < 35, build: (s) => ev("白拍子", "男の装束に烏帽子をつけ、今様を歌いながら舞う「白拍子」という芸が、近ごろ流行っています。", [
    { label: "白拍子の舞を習う", desc: "才↑ 縁↑", apply: (st) => { st.flags.shira = 1; adj(st, { sai: 4, en: 3 }); return ["白拍子の舞を習いました。貴人の屋敷に呼ばれることが増えそうです。"]; } },
    { label: "今までの芸を続ける", desc: "何も起きない", apply: () => ["今までの芸を続けることにしました。"] }
  ], "Wikipedia「白拍子」（『平家物語』は、鳥羽院の時代に島の千歳・和歌の前が舞いだしたのが起こりとする）") },
  { id: "teiju", once: true, when: (s) => s.st === "kugutsu" && s.age >= 35, build: (s) => ev("宿に落ち着く", "旅を続けるのが、だんだんつらくなってきました。", [
    { label: "宿に家を構える", desc: "財↓ 旅の危険がなくなる", apply: (st) => { st.flags.settled = 1; adj(st, { w: -1, en: 2 }); return ["宿に小さな家を構えました。今度は、旅の芸人を迎える側です。"]; } },
    { label: "旅を続ける", desc: "何も起きない", apply: () => ["旅を続けることにしました。"] }
  ]) },
  { id: "sumai", when: (s) => s.st === "kugutsu" && s.sex === "m" && s.age >= 16 && s.age < 45, build: (s) => ev("相撲の見せ物", "宿の長者が、相撲の見せ物を出してほしいと言ってきました。相手は土地の力自慢です。", [
    { label: "取る", desc: "体しだいで財↑", apply: (st) => { if (st.hp + R() * 50 > 65) { adj(st, { w: 0.8, en: 2 }); return ["投げ飛ばしました。見物人が沸きました。"]; } adj(st, { hp: -6 }); return ["投げ飛ばされました。腰を痛めました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ], "Wikipedia「傀儡子」（男性は奇術や剣舞や相撲や滑稽芸を行った）") },
  // ---- ほかの身分から遊芸の道へ ----
  { id: "kjoin", once: true, when: (s) => s.st === "furo" && s.age >= 14 && s.age < 40, build: (s) => ev("一座と道連れ", "傀儡子の一座と道連れになりました。一座に加わらないかと誘われます。", [
    { label: "一座に加わる", desc: "傀儡子・遊女として生きる", apply: (st) => { st.st = "kugutsu"; adj(st, { en: 3 }); return ["一座に加わりました。戸籍がないのは、ここでは皆同じです。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ], "Wikipedia「傀儡子」（『傀儡子記』は彼らを国の支配を受けない者と記す。重い課役から逃げた農民とする説もある）") },
  { id: "kscout", once: true, when: (s) => s.sex === "f" && ["nomin", "gyomin", "kyomin"].includes(s.st) && s.age >= 13 && s.age <= 22 && !s.married && s.wealth < 1 && s.sai >= 12, build: (s) => ev("一座の女", "村に泊まった傀儡子の一座の女が、あなたの歌声を聞いて「一座に来ないか」と言いました。", [
    { label: "一座についていく", desc: "傀儡女として生きる。村には戻れない", apply: (st) => { st.st = "kugutsu"; st.flags.coming = 1; adj(st, { en: 2, sai: 2 }); return ["一座についていくことにしました。親には、置き手紙もできませんでした。字を知らないので。"]; } },
    { label: "村に残る", desc: "何も起きない", apply: () => ["村に残りました。"] }
  ]) },
  // ---- 次の妻（一夫多妻） ----
  { id: "jisai", once: true, when: (s) => s.sex === "m" && s.married && s.spouseAlive && s.age >= 25 && s.age <= 50 && (isNoble(s) || s.st === "kanjin" || s.st === "gozoku" || (s.st === "nomin" && s.wealth >= 8)), build: (s) => ev("次の妻", "通い先が、もうひとつできました。迎えれば、いまの妻（元妻）のほかに「次の妻」を持つことになります。", [
    { label: "次の妻として迎える", desc: "縁↑ 財↓ 家の中が騒がしくなる", apply: (st) => { st.flags.jisai = 1; st.flags.jisaiNm = adultNm(st.st === "kouzoku" ? "kugyo" : (["kizoku", "kugyo", "kanjin", "gozoku"].includes(st.st) ? st.st : "nomin"), "f", st.year - 22, st.region); adj(st, { en: 3, w: -1 * sc(st) }); return ["「" + nameOf(st.flags.jisaiNm, 22, "f") + "」を次の妻に迎えました。『新猿楽記』の右衛門尉には、年上の元妻、家政を担う次の妻、年若い第三の妻がいたといいます。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。"] }
  ], "Wikipedia「新猿楽記」（右衛門尉の三人の妻）／「一夫多妻制」（服藤早苗『平安朝の女と男』による、元妻・次の妻・第三の妻の役割の違い）") },
  // ---- 熊野詣・補陀落渡海 ----
  { id: "kumano", when: (s) => s.year >= 1090 && s.age >= 18 && s.age < 65 && (isNoble(s) || s.st === "kanjin" || s.st === "gozoku" || s.st === "so" || (s.wealth >= 6 && s.year >= 1140)) && ["kyo", "kinai", "saigoku"].includes(s.region), build: (s) => ev("熊野詣", s.year >= 1116 && isNoble(s) && s.sex === "m" ? "院が熊野へ参詣します。供の列に加わらないかと声がかかりました。" : "熊野へ参詣しようかと考えています。熊野は浄土だと言われています。", [
    { label: s.year >= 1116 && isNoble(s) && s.sex === "m" ? "院の熊野御幸の供をする" : "熊野へ参る", desc: "徳↑↑ 縁↑ 財↓ 山道は険しい", apply: (st) => { adj(st, { toku: 8, en: isNoble(st) ? 5 : 2, w: -1.5 * sc(st), hp: -4 }); addRisk(st, 0.015, "熊野の山道で", "難所の峠道で、足を踏み外しました。"); return ["何日も山道を歩き、熊野の三つの社に参りました。" + (st.year >= 1158 ? "後白河院は、熊野へ三十四回も参ったといいます。" : "")]; } },
    { label: "今年は見送る", desc: "何も起きない", apply: () => ["今年は見送りました。"] }
  ], "Wikipedia「熊野詣」（1090年に白河院が初めて参詣し、1116年の参詣から恒例となる。後白河院の参詣は34回）") },
  { id: "fudaraku", once: true, when: (s) => s.st === "so" && s.sex === "m" && s.age >= 45 && s.year >= 868 && !s.flags.shido && s.toku >= 40, build: (s) => ev("補陀落渡海", "熊野の浜から、小舟で南の海の彼方にある観音の浄土（補陀落）を目指す僧がいます。あなたも、ともに船出しないかと誘われました。", [
    { label: "船出する", desc: "生きては帰れない。往生はほぼ確実", apply: (st) => { st.flags.fudaraku = 1; st.forceDeath = { cause: "補陀落渡海", desc: "小舟は北風に乗って、南の海へ消えていきました。そのあとのことは、誰も知りません。" }; return ["千手観音の像を舟に乗せ、熊野の浜から南の海へ船出しました。"]; } },
    { label: "見送る", desc: "何も起きない", apply: (st) => { adj(st, { toku: 1 }); return ["浜で手を合わせて、小舟を見送りました。"]; } }
  ], "Wikipedia「補陀落渡海」（最古の事例は868年、熊野で慶龍上人によるもの。『台記』は堀河院の時代、小舟に千手観音を乗せて渡海した僧の話を記す。ほとんどが餓死か沈没で死んだ）") },
  // ---- 下級官人・皇族 ----
  { id: "shoushi", once: true, when: (s) => s.st === "kanjin" && s.plan && s.plan.eff.monjo && s.age >= 16, build: (s) => ev("省試", "式部省の試験（省試）で、詩と賦を作らされます。受かれば文章生です。定員は二十人しかいません。", [
    { label: "全力で臨む", desc: "才しだい", apply: (st) => { if (st.sai + R() * 40 > 65) { st.flags.monjo = 1; adj(st, { en: 4 }); if (st.rank < 8) st.rank++; return ["及第しました。文章生として、出世の道が少し開けました。"]; } adj(st, { en: -1 }); return ["落第しました。来年また、詩を作ります。"]; } },
    { label: "受験を見送る", desc: "何も起きない", apply: () => ["受験を見送りました。"] }
  ], "Wikipedia「文章生」（定員20名。式部省が省試として詩賦を課し、及第者を採用した）") },
  // ---- 漁民 ----
  { id: "gyoba", when: (s) => s.st === "gyomin" && s.sex === "m" && s.age >= 16, build: (s) => ev("漁場の争い", "隣の浦の舟が、こちらの浦の漁場に入り込んで網を入れています。", [
    { label: "浦の者を集めて追い払う", desc: "財↑ 危険", apply: (st) => { addRisk(st, 0.015, "漁場の争い", "海の上の喧嘩は、落ちたら終わりです。"); adj(st, { w: 0.5, en: 1 }); return ["浦の者を集め、舟を並べて追い払いました。"]; } },
    { label: "分け合うことにする", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 2, w: -0.2 }); return ["話し合って、日を決めて分け合うことにしました。"]; } }
  ]) },
  { id: "hyochaku", when: (s) => s.st === "gyomin" && s.age >= 15, build: (s) => ev("流れ着いた荷", "嵐の翌朝、浜に難破した舟の荷が流れ着いていました。", [
    { label: "こっそり持ち帰る", desc: "財↑ 徳↓ 見つかれば…", apply: (st) => { if (R() < 0.7) { adj(st, { w: 1, toku: -3 }); return ["こっそり持ち帰りました。中身は、誰かの年貢の米でした。"]; } adj(st, { en: -5, toku: -3 }); return ["国衙の役人に見つかりました。"]; } },
    { label: "国衙に届け出る", desc: "縁↑ 徳↑", apply: (st) => { adj(st, { en: 2, toku: 2 }); return ["国衙に届け出ました。礼は、特にありませんでした。"]; } }
  ]) },
  { id: "tairyo", when: (s) => s.st === "gyomin" && s.age >= 15, build: (s) => ev("大漁", "思いがけない大漁でした。舟いっぱいの魚を、どう分けるかが問題です。", [
    { label: "浦の皆で均等に分ける", desc: "縁↑↑", apply: (st) => { adj(st, { en: 4, w: 0.3 }); return ["皆で分けました。浦じゅうが、その晩は魚を食べました。"]; } },
    { label: "自分の取り分を多くする", desc: "財↑↑ 縁↓", apply: (st) => { adj(st, { w: 1.2, en: -3 }); return ["自分の取り分を多くしました。翌日から、少し口をきいてもらえなくなりました。"]; } }
  ]) },
  // ---- 農民の暮らし向き ----
  { id: "kenden2", when: (s) => s.st === "nomin" && s.tier && s.tier.id === "fugo" && s.st === s.birthStatus && s.age >= 20, build: (s) => ev("検田使の饗応", "国司の検田使が、田の面積を調べに村へ来ます。富豪の家は、もてなす役目を負っています。", [
    { label: "盛大にもてなす", desc: "財↓ 縁↑ 検田が甘くなるかも", apply: (st) => { adj(st, { w: -1, en: 3 }); if (R() < 0.6) { st.flags.guard = 3; return ["盛大にもてなしました。検田使は、あなたの田の端を少し見落としてくれました。"]; } return ["盛大にもてなしました。検田使は、しっかり食べて、しっかり測っていきました。"]; } },
    { label: "形ばかりにする", desc: "何も起きない", apply: (st) => { adj(st, { en: -1 }); return ["形ばかりのもてなしにしました。"]; } }
  ], "国司の検田（佐藤泰弘「平安時代の国務と検田」『史林』75巻5号）") },
  { id: "oitate", when: (s) => s.st === "nomin" && s.tier && s.tier.id === "sakunin" && s.st === s.birthStatus && s.age >= 18, build: (s) => ev("田主の追い立て", "請け作りしている田の持ち主が、来年はほかの者に作らせると言い出しました。", [
    { label: "年貢を上乗せして頼み込む", desc: "財↓ 田は残る", apply: (st) => { adj(st, { w: -0.6 }); return ["年貢を上乗せすることで、田を作らせてもらえることになりました。"]; } },
    { label: "別の田を探す", desc: "縁しだい", apply: (st) => { if (R() < 0.4 + st.en / 150) { adj(st, { en: 1 }); return ["隣の荘園で、田を請けさせてもらえました。"]; } adj(st, { w: -1.2, hp: -3 }); return ["一年、請ける田が見つかりませんでした。"]; } }
  ]) },
  { id: "kuchiberashi", once: true, when: (s) => s.st === "nomin" && s.tier && (s.tier.id === "poor" || s.tier.id === "sakunin") && s.st === s.birthStatus && s.wealth < 0.5 && s.children.some(c => c.alive && !c.out && s.year - c.y >= 7 && s.year - c.y <= 12), build: (s) => ev("口減らし", "食べる口が多すぎます。富豪の家が、子をひとり奉公に寄越せと言っています。", [
    { label: "子を奉公に出す", desc: "財↑ 子とは離れて暮らす", apply: (st) => { const c = st.children.find(c => c.alive && !c.out && st.year - c.y >= 7 && st.year - c.y <= 12); c.out = 1; adj(st, { w: 1, hp: 2 }); return ["子を、富豪の家へ奉公に出しました。朝、振り返らずに歩いていきました。"]; } },
    { label: "手元で育てる", desc: "体↓ 財↓", apply: (st) => { adj(st, { w: -0.5, hp: -3 }); return ["手元で育てることにしました。皆の粥が、少しずつ薄くなります。"]; } }
  ]) },
  // ---- 地方豪族 ----
  { id: "zitabasami", when: (s) => s.st === "gozoku" && s.sex === "m" && s.age >= 20 && s.year < 1050, build: (s) => ev("国司と百姓の板挟み", "国司が、決まりより多くの稲を取り立てるよう命じてきました。郡の百姓たちは、もう限界だと言っています。", [
    { label: "国司の命に従って取り立てる", desc: "財↑ 縁↑（国司） 徳↓", apply: (st) => { adj(st, { w: 1.5 * sc(st), en: 2, toku: -3 }); return ["命じられたとおり取り立てました。国司は満足しました。百姓たちは、あなたの館の前を黙って通り過ぎます。"]; } },
    { label: "百姓の側に立ち、国司に掛け合う", desc: "徳↑ 縁しだいで国司ににらまれる", apply: (st) => { adj(st, { toku: 4 }); if (R() < 0.35 + st.en / 200) return ["国司に掛け合い、取り立てを少し減らしてもらいました。"]; adj(st, { en: -5 }); return ["国司は耳を貸しませんでした。それどころか、あなたの名を帳面に書き付けました。"]; } },
    { label: "朝廷に国司の非法を訴え出る", desc: "危険な賭け", apply: (st) => { if (R() < 0.3) { adj(st, { en: 8, toku: 3 }); return ["郡司と百姓が連名で朝廷に訴え出ました。国司は解任されました。"]; } adj(st, { en: -8, w: -2 * sc(st) }); return ["訴えは取り上げられませんでした。国司の恨みだけが残りました。"]; } }
  ], "『尾張国郡司百姓等解文』（988年、尾張の郡司と百姓が国司藤原元命の非法を訴え、元命は翌年解任）") },
  { id: "zkishin", once: true, when: (s) => s.st === "gozoku" && s.flags.kaiYears >= 4 && !s.flags.shokan && s.year >= 1000, build: (s) => ev("開いた田の寄進", "京の有力な貴族か大寺に、開いた田を寄進して荘園にすれば、国司も手を出しにくくなります。あなたはそのまま荘官として田を治められます。", [
    { label: "寄進して荘官になる", desc: "国司の取り消しを防げる 年貢の一部を上納", apply: (st) => { st.flags.shokan = 1; st.flags.kaiLost = 0; adj(st, { en: 4 }); return ["開いた田を京の権門に寄進し、荘園の下司（荘官）に任じられました。名目上の持ち主は京にいて、実際に治めるのはあなたです。"]; } },
    { label: "自分の田のままにしておく", desc: "国司が替わるたびに危うい", apply: () => ["自分の田のままにしておきました。"] }
  ], "Wikipedia「開発領主」（中央の有力貴族や寺社へ開発田地を寄進し、寄進先から荘官に任じられることも多かった）") },
  { id: "zsakai", when: (s) => s.st === "gozoku" && s.sex === "m" && s.flags.kaiYears >= 2, build: (s) => ev("開発の境目", "隣の開発領主が、あなたの開いた田の一部を自分のものだと言い張っています。", [
    { label: "公験を見せて国衙に訴える", desc: "公験があれば有利", apply: (st) => { if (R() < (st.flags.kugen ? 0.75 : 0.35)) { adj(st, { en: 2 }); return ["国衙はあなたの言い分を認めました。" + (st.flags.kugen ? "公験が、ものを言いました。" : "")]; } adj(st, { w: -1 * sc(st) }); return ["国衙は、隣の言い分を認めました。"]; } },
    { label: "郎党を連れて押しかける", desc: "危険", apply: (st) => { addRisk(st, 0.03, "田の境争い", "相手も郎党を連れていました。"); adj(st, { en: -1, w: 0.5 * sc(st) }); return ["郎党を連れて押しかけ、杭を打ち直しました。"]; } },
    { label: "折れて譲る", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 2, w: -0.5 * sc(st) }); return ["折れて譲りました。"]; } }
  ], "Wikipedia「開発領主」（境界などを巡る他の開発領主との紛争も少なくなかった）") },
  { id: "zmuko", once: true, when: (s) => s.st === "gozoku" && s.sex === "m" && !s.married && s.age >= 18 && s.age <= 30, build: (s) => ev("国司の娘", "任期を終えて都へ帰る国司が、あなたに娘を嫁がせたいと言ってきました。都とのつながりができます。", [
    { label: "妻に迎える", desc: "縁↑↑ 結婚", apply: (st) => { st.married = true; st.spouseAlive = true; st.marriages = (st.marriages || 0) + 1; st.flags.widowedAt = null; st.spouse = { nm: adultNm("kanjin", "f", st.year - 18, "kyo") }; (st.spouses = st.spouses || []).push(spouseName(st)); adj(st, { en: 8 }); return ["国司の娘を妻に迎えました。相手は「" + spouseName(st) + "」。都の言葉を話す妻に、館の者たちは少し緊張しています。"]; } },
    { label: "断る", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["断りました。国司は、少し気を悪くしたようです。"]; } }
  ]) },
  { id: "zgenin", when: (s) => s.st === "gozoku" && s.age >= 20, build: (s) => ev("逃げた下人", "家の下人が、また一人逃げました。行き先の見当はついています。", [
    { label: "追っ手を出して連れ戻す", desc: "財を守る 徳↓", apply: (st) => { adj(st, { toku: -3 }); if (R() < 0.6) return ["追っ手を出し、連れ戻しました。見せしめに、ほかの下人の前で打たせました。"]; adj(st, { w: -0.3 * sc(st) }); return ["追っ手は、手ぶらで帰ってきました。"]; } },
    { label: "放っておく", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -0.4 * sc(st), toku: 2 }); return ["放っておきました。働き手が一人減りました。"]; } }
  ], "Wikipedia「下人」（売買・譲渡・相続の対象とされた私的隷属民）") },
  // ---- 下人 ----
  { id: "gkassen", when: (s) => s.st === "genin" && s.sex === "m" && geninMaster(s) === "gozoku" && s.age >= 16 && s.age < 50 && (s.year >= 900), build: (s) => ev("主人の戦", "主人が、隣の豪族と矢を交えることになりました。下人も、荷を担いで後に従えと言われています。", [
    { label: "前に出て働く", desc: "手柄を立てれば郎党に取り立てられるかも 危険", apply: (st) => { addRisk(st, 0.06, "主人の戦で", "矢は、身分を選んで飛んではきません。"); if (R() < 0.3) { st.st = "bushi"; st.flags.rodo = 1; st.flags.rodoEver = 1; adj(st, { en: 6 }); return ["矢をかいくぐって主人を守り、その働きで郎党に取り立てられました。下人から、弓を持つ側になりました。"]; } adj(st, { en: 2 }); return ["前に出て働きました。主人は、あなたの名を覚えたようです。"]; } },
    { label: "荷を担いで後ろにいる", desc: "比較的安全 縁↓", apply: (st) => { addRisk(st, 0.015, "主人の戦で", "後ろにいても、流れ矢は来ました。"); adj(st, { en: -1 }); return ["荷を担いで、後ろについていきました。"]; } }
  ], "Wikipedia「下人」（合戦にも駆り出された。武家の奉公人は上層を郎党といった）") },
  { id: "gshukke", once: true, when: (s) => s.st === "genin" && geninMaster(s) === "tera" && s.age >= 15 && s.age < 45 && s.toku >= 20, build: (s) => ev("僧の弟子に", "長年、経を聞き覚えてきたあなたを、ある老僧が弟子にしてもよいと言っています。寺の別当の許しが要ります。", [
    { label: "別当に願い出る", desc: "許されれば僧になれる", apply: (st) => { if (R() < 0.35 + st.toku / 200) { const l = shukke(st, false); return ["別当は、しぶしぶ許しました。"].concat(l); } adj(st, { en: -2 }); return ["別当は首を横に振りました。下人は寺の財産です。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。"] }
  ]) },
  { id: "gushi", when: (s) => s.st === "genin" && geninMaster(s) === "kizoku" && s.plan && s.plan.eff.ushi, build: (s) => ev("暴れ牛", "主人の牛車を引いていたところ、祭りの人だかりで牛が暴れだしました。", [
    { label: "体を張って牛を押さえる", desc: "縁↑ 体↓", apply: (st) => { adj(st, { en: 3, hp: -5 }); return ["牛にしがみついて押さえました。主人は無事でした。あなたの肋骨は、無事ではありませんでした。"]; } },
    { label: "手綱を放して逃げる", desc: "縁↓↓", apply: (st) => { adj(st, { en: -6, hp: -4 }); return ["手綱を放しました。牛車は溝にはまり、主人は泥まみれになりました。そのあと、あなたがどうなったかは、言うまでもありません。"]; } }
  ], "Wikipedia「牛車」（牛車の牛を引く牛飼童が従った）") },
  // ---- 下人（譲渡など） ----
  { id: "yuzuri", once: true, when: (s) => s.st === "genin" && s.year >= 1050, build: (s) => ev("主人の死", "主人が亡くなりました。譲状には、田畑や家財と一緒に、あなたの名も書かれていました。", [
    { label: "新しい主人に仕える", desc: "何も変わらない", apply: (st) => { adj(st, { en: -1 }); return ["主人の子に譲られ、新しい主人に仕えることになりました。主人が変わっても、仕事は変わりません。"]; } },
    { label: "どさくさに紛れて逃げる", desc: "成功すれば浮浪人。失敗すれば…", apply: (st) => { if (R() < 0.45) { st.st = "furo"; st.region = pick(["kinai", "togoku", "saigoku", "kyushu", "michinoku"].filter(r => r !== st.region)); return ["弔いのどさくさに紛れて逃げ切りました。" + REGION[st.region] + "で暮らし始めました。"]; } adj(st, { hp: -10 }); addRisk(st, 0.05, "逃亡に失敗して", "新しい主人は、最初に見せしめを作ることにしました。"); return ["捕まりました。"]; } }
  ], "Wikipedia「所従」（下人・所従は譲渡や相続の対象だった）") },
  { id: "hoshi", once: true, when: (s) => s.st === "genin" && s.age >= 40, build: (s) => ev("解き放ちの願い", "長年仕えてきたので、主人に、自由の身にしてもらえないか願い出ることもできます。", [
    { label: "願い出る", desc: "うまくいけば百姓に", apply: (st) => { if (R() < 0.15 + st.en / 300) { st.st = "nomin"; adj(st, { en: 2 }); return ["主人は、あっさりと許してくれました。年老いた下人を養うのが、惜しくなったのかもしれません。今日からあなたは百姓です。"]; } adj(st, { en: -3 }); return ["主人は首を横に振りました。それから、あなたへの当たりが少し強くなりました。"]; } },
    { label: "願い出ない", desc: "何も起きない", apply: () => ["願い出ませんでした。"] }
  ], "Wikipedia「良賤法」（奴婢は高齢や主人の温情などで解放されることがあった）") },
  { id: "kusu", when: (s) => s.st === "genin" && (s.hp < 55 || yearTags(s).has("famine")), build: (s) => ev("台所の米", "ひどく腹が減っています。台所に、主人の家の米が置いてあります。", [
    { label: "少しくすねる", desc: "体↑ 見つかれば…", apply: (st) => { if (R() < 0.6) { adj(st, { hp: 5, toku: -1 }); return ["少しだけくすねて、夜中に食べました。"]; } adj(st, { hp: -8 }); return ["見つかって、ひどく打たれました。"]; } },
    { label: "我慢する", desc: "体↓", apply: (st) => { adj(st, { hp: -3 }); return ["我慢しました。"]; } }
  ]) },
  { id: "tsukai", when: (s) => s.st === "genin" && s.age < 55, build: (s) => ev("遠い使い", "主人の使いで、山を越えた先の荘園まで荷を届けることになりました。", [
    { label: "急いで行く", desc: "体↓ 縁↑", apply: (st) => { adj(st, { hp: -3, en: 2 }); addRisk(st, 0.01, "山道で行き倒れて", "荷は、無事に届きました。"); return ["急いで届けました。主人は、遅いと言いました。"]; } },
    { label: "途中で休みながら行く", desc: "体↑ 見つかれば…", apply: (st) => { if (R() < 0.7) { adj(st, { hp: 2 }); return ["途中の村で一晩休みました。誰にも知られませんでした。"]; } adj(st, { hp: -5, en: -2 }); return ["休んでいたことが知られ、打たれました。"]; } }
  ]) },
  // ---- 僧 ----
  { id: "kitou", when: (s) => s.st === "so" && !s.flags.shido, build: (s) => ev("病床の加持", "ある屋敷の主人が重い病で、加持祈祷を頼まれました。治らなければ、あなたの評判が落ちます。", [
    { label: "引き受ける", desc: "うまくいけば縁↑↑ 財↑", apply: (st) => { if (R() < 0.5) { adj(st, { en: 6, w: 2 * sc(st) }); return ["夜通し祈りました。主人は持ち直し、たくさんの布施をもらいました。"]; } adj(st, { en: -4 }); return ["夜通し祈りましたが、物の怪は去りませんでした。主人は亡くなり、あなたの評判も一緒に落ちました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。重い病の加持は、僧にとっても賭けです。"] }
  ], "『紫式部日記』（御産の加持）／『源氏物語』若紫巻（北山の聖）") },
  { id: "deshi", once: true, when: (s) => s.st === "so" && s.age >= 30, build: (s) => ev("弟子入りの願い", "親を亡くした子が、弟子にしてほしいと寺に来ました。", [
    { label: "弟子にする", desc: "縁↑ 財↓", apply: (st) => { st.flags.deshi = 1; adj(st, { en: 2, w: -0.5 }); return ["弟子にしました。経の読み方から、寺の掃除まで教えることになります。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。子は、別の寺へ向かいました。"] }
  ]) },
  { id: "sake", w: 0.35, when: (s) => s.st === "so", build: (s) => ev("法会のあとの宴", "法会のあと、施主の宴で酒を勧められました。", [
    { label: "飲む", desc: "縁↑ 徳↓", apply: (st) => { adj(st, { en: 2, toku: -2 }); return ["飲みました。施主はたいそう喜びました。仏はどう思ったか分かりません。"]; } },
    { label: "断る", desc: "徳↑", apply: (st) => { adj(st, { toku: 1, en: -1 }); return ["戒めを守って断りました。施主は少し気まずそうでした。"]; } }
  ]) },
  { id: "nijugo", once: true, when: (s) => s.st === "so" && s.year >= 986 && !s.flags.shido && ["kyo", "kinai"].includes(s.region), build: (s) => ev("念仏の結社", "比叡山の横川で、念仏の結社に加わらないかと誘われました。毎月十五日に集まって念仏し、臨終には互いに助け合う約束です。", [
    { label: "加わる", desc: "徳↑↑ 往生しやすくなる", apply: (st) => { adj(st, { toku: 8 }); st.flags.nembutsu = 1; return ["結社に加わりました。死ぬときに、一人ではなくなりました。"]; } },
    { label: "加わらない", desc: "何も起きない", apply: () => ["加わりませんでした。"] }
  ], "Wikipedia「二十五三昧会」（986年結成）") },
  { id: "gouso", when: (s) => s.st === "so" && s.sex === "m" && s.year >= 1080, build: (s) => ev("強訴", "山の大衆（僧たち）が、朝廷に訴えを通すため、都へ押しかけようとしています。", [
    { label: "加わる", desc: "縁↑ 危険", apply: (st) => { adj(st, { en: 4, toku: -2 }); addRisk(st, 0.03, "強訴の乱闘", "都の武士たちが、門の前で待ち構えていました。"); return ["大衆に加わって都へ押しかけました。"]; } },
    { label: "加わらない", desc: "縁↓", apply: (st) => { adj(st, { en: -1 }); return ["寺に残りました。仲間からは白い目で見られました。"]; } }
  ], "『平家物語』巻一「願立」（白河院の「山法師」）") },
  { id: "shugen", once: true, when: (s) => s.st === "so" && s.sex === "m" && s.flags.jukai && !s.flags.shugen && !s.flags.sogo && s.age >= 20 && s.age < 50, build: (s) => ev("山の行者", "大峰や葛城の山にこもって修行する行者たちが、寺を訪ねてきました。" + (s.year >= 870 && s.year <= 930 ? "醍醐寺の聖宝が、大蛇が棲むという金峯山の道を開き直したと話しています。" : "") + "あなたも山に入らないかと誘われました。", [
    { label: "山の行者に加わる（修験）", desc: "徳↑↑ 体↓ 新しい過ごし方「山で修行する」", apply: (st) => { st.flags.shugen = 1; adj(st, { toku: 4, hp: -2 }); return ["山の行者に加わりました。山へこもって厳しい修行を重ねる者を、修験者とも山伏とも呼びます。"]; } },
    { label: "寺にとどまる", desc: "何も起きない", apply: () => ["寺にとどまりました。"] }
  ], "Wikipedia「修験道」（山へこもって厳しい修行を行う。実践者を修験者・山伏という。真言系の当山派は聖宝に、天台系の本山派は増誉に端を発する）／「聖宝」（金峯山の大蛇を退治し修験再興の祖となる）") },
  { id: "hijiri", once: true, when: (s) => s.st === "so" && s.sex === "m" && s.flags.jukai && !s.flags.hijiri && s.age >= 20, build: (s) => ev("市の聖", (s.year >= 938 ? "市聖と呼ばれる空也のように、" : "") + "寺を出て、市や道ばたで念仏を勧める聖（ひじり）たちがいます。仲間に加わらないかと誘われました。", [
    { label: "聖として念仏を勧める", desc: "徳↑ 縁↑ 新しい過ごし方「市に立ち、念仏を勧める」", apply: (st) => { st.flags.hijiri = 1; adj(st, { toku: 3, en: 2 }); return ["寺の勤めの合間に、市や道ばたで念仏を勧めるようになりました。"]; } },
    { label: "寺の勤めを続ける", desc: "何も起きない", apply: () => ["寺の勤めを続けることにしました。"] }
  ], s.year >= 938 ? "Wikipedia「空也」（938年から京の東市などで念仏を勧め、阿弥陀聖・市聖と呼ばれた）" : undefined) },
  { id: "rozan", once: true, when: (s) => s.st === "so" && s.sex === "m" && !s.flags.shido && (s.flags.sect === "tendai" || s.flags.sect === "jimon") && s.year >= 819 && s.age < 30, build: (s) => ev("十二年の籠山", "比叡山で、十二年のあいだ山を下りずに学び修行する道があります。最澄が定めたものです。", [
    { label: "山にこもる", desc: "才↑↑ 徳↑↑ 体↓ 十二年は山を下りない", apply: (st) => { st.flags.rozan = st.age + 12; adj(st, { sai: 6, toku: 6, hp: -3 }); return ["十二年、山を下りないと誓いました。「一隅を照らす、これ則ち国宝なり」。最澄の言葉です。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。十二年は、この時代の人の一生の三分の一です。"] }
  ], "Wikipedia「最澄」（『山家学生式』の十二年籠山行と「一隅を照らす」）") },
  { id: "nisso", once: true, when: (s) => s.st === "so" && s.sex === "m" && !s.flags.shido && s.age >= 25 && s.age < 60 && s.sai >= 35 && s.year >= 983 && s.year <= 1080, build: (s) => ev("宋へ渡る", "宋の商船に乗って、天台山や五台山を巡礼しないかという話があります。" + (s.year >= 1072 ? "成尋という僧は、年老いた母を残して宋へ渡り、そのまま帰りませんでした。" : "奝然という僧は、宋の皇帝に会い、釈迦像を持ち帰りました。"), [
    { label: "渡る", desc: "才↑↑ 縁↑↑ 海と異国が危ない", apply: (st) => { addRisk(st, 0.1, "宋への渡海", "東シナ海は、日本の僧に優しくありませんでした。"); adj(st, { sai: 8, en: 8, toku: 3, hp: -4 }); st.flags.nisso = 1; return ["宋へ渡り、天台山を巡礼しました。経典を抱えて、生きて帰れるかどうかは、海しだいです。"]; } },
    { label: "日本に残る", desc: "何も起きない", apply: () => ["日本に残りました。"] }
  ], "Wikipedia「奝然」（983年入宋、986年帰国、清凉寺の釈迦像）／「成尋」（1072年に北宋へ渡り、宋で没）") },
  { id: "meiri", when: (s) => s.st === "so" && !s.flags.shido && s.age >= 30 && (s.flags.sogo || s.en >= 40), build: (s) => ev("権門の法会", "摂関家の法会に招かれました。名誉なことで、布施もたっぷり出ます。", [
    { label: "参上する", desc: "縁↑ 財↑ 徳↓", apply: (st) => { adj(st, { en: 3, w: 2 * sc(st), toku: -2 }); return ["参上して、立派に務めました。帰りの牛車の中で、少し後ろめたくなりました。"]; } },
    { label: "断って山にこもる", desc: "徳↑↑ 縁↓", apply: (st) => { adj(st, { toku: 5, en: -3 }); return ["断って、山にこもりました。比叡山の増賀は、名誉や利権を嫌って多武峰に移り住んだといいます。"]; } }
  ], s.year >= 963 ? "Wikipedia「増賀」（963年に多武峰へ。高い名誉や利権を嫌った）" : undefined) },
  { id: "rinju", when: (s) => s.st === "so" && !s.flags.shido && s.year >= 985, build: (s) => ev("臨終の枕元", "近くの家の老人が死の床にあり、臨終の念仏を導いてほしいと頼まれました。", [
    { label: "枕元で念仏を導く", desc: "徳↑↑ 縁↑ 病がうつるかも", apply: (st) => { adj(st, { toku: 5, en: 2 }); addRisk(st, 0.015, "看取りでうつった熱病", "老人は、穏やかに息を引き取りました。"); return ["西を向かせ、ともに念仏を唱えました。源信の『往生要集』が説く、臨終の念仏です。"]; } },
    { label: "穢れを避けて断る", desc: "徳↓", apply: (st) => { adj(st, { toku: -2 }); return ["断りました。死の穢れに触れると、三十日のあいだ寺の勤めができなくなります。"]; } }
  ], "Wikipedia「往生要集」（985年。大文第六「別時念仏」で臨終の念仏を説く）／『延喜式』臨時祭式（死穢30日）") },
  { id: "ama", once: true, when: (s) => s.st === "so" && s.sex === "f", build: (s) => ev("尼の暮らし", "尼になりましたが、尼が正式に受戒できる戒壇は、この時代にはありません。", [
    { label: "尼寺に入って勤める", desc: "徳↑ 縁↑", apply: (st) => { adj(st, { toku: 3, en: 2 }); return ["尼寺に入り、ほかの尼たちと勤行の日々を送ることにしました。"]; } },
    { label: "家にいて、亡き人を弔う", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["家にとどまり、亡き人の菩提を弔って暮らすことにしました。この時代の尼の多くは、こうした暮らしでした。"]; } }
  ], "Wikipedia「尼」（尼戒壇が設けられ正式な尼が現れるのは、鎌倉時代の叡尊のころから）") },
  { id: "ikou", once: true, when: (s) => s.st === "so" && s.sex === "m" && !s.flags.shido && s.flags.sect === "nanto" && !s.flags.ikou && s.age >= 28 && s.sai >= 45, build: (s) => ev("維摩会の講師", "学識を買われ、興福寺の維摩会で講師を務めないかと声がかかりました。南都の大きな法会で講師を務めた僧は「已講」と呼ばれ、僧綱へ上る道が開けます。", [
    { label: "引き受ける", desc: "縁↑↑ 僧綱に上りやすくなる 失敗も", apply: (st) => { if (st.sai + R() * 40 > 70) { st.flags.ikou = 1; adj(st, { en: 6 }); return ["講師を務め上げ、已講と呼ばれるようになりました。経をよく読んできたことが、ここで役に立ちました。"]; } adj(st, { en: -3 }); return ["講師を務めましたが、論義の問いに詰まりました。聴衆の僧たちは、よく覚えています。"]; } },
    { label: "辞退する", desc: "何も起きない", apply: () => ["辞退しました。"] }
  ], "Wikipedia「維摩会」（南京三会の講師を務めることが、僧綱へ昇進するルートだった）") },
  // ---- 武士 ----
  { id: "tsuibu", when: (s) => s.st === "bushi", build: (s) => ev("群盗の追捕", "国司から、近くに出る群盗を追い捕らえるよう命じられました。", [
    { label: "郎党を連れて出る", desc: "縁↑↑ 財↑ 危険", apply: (st) => { adj(st, { en: 5, w: 2 * sc(st) }); addRisk(st, 0.04, "群盗との斬り合い", "盗賊の頭は、思ったより腕が立ちました。"); return ["郎党を連れて群盗を追い、何人かを捕らえました。国司から褒美が出ました。"]; } },
    { label: "病と称して断る", desc: "縁↓", apply: (st) => { adj(st, { en: -4 }); return ["病と称して断りました。国司の覚えは悪くなりました。"]; } }
  ], "Wikipedia「押領使」「追捕使」") },
  { id: "kaizoku2", when: (s) => s.st === "bushi" && s.region === "saigoku" && s.year >= 932, build: (s) => ev("海賊の掃討", "追捕使が、瀬戸内の海賊を討つ兵を集めています。", [
    { label: "加わる", desc: "縁↑↑ 危険", apply: (st) => { adj(st, { en: 6 }); addRisk(st, 0.05, "海賊との戦い", "島陰に、思ったより多くの舟が隠れていました。"); return ["追捕使の軍に加わり、海賊の船を追いました。"]; } },
    { label: "加わらない", desc: "何も起きない", apply: () => ["加わりませんでした。"] }
  ], "Wikipedia「追捕使」（932年、南海道の海賊を討つため初めて置かれた）") },
  { id: "kasagake", when: (s) => s.st === "bushi" && s.year >= 1050, build: (s) => ev("笠懸の催し", "近くの武士の館で、馬を走らせながら的を射る笠懸の催しがあります。", [
    { label: "出る", desc: "腕しだいで縁↑↑", apply: (st) => { if (st.hp + st.en / 2 + R() * 40 > 70) { adj(st, { en: 6 }); return ["的を三つとも射抜きました。名が知られるようになりました。"]; } adj(st, { en: -1 }); return ["的を外しました。見物の者が笑いました。"]; } },
    { label: "見物する", desc: "縁↑", apply: (st) => { adj(st, { en: 1 }); return ["見物しました。"]; } }
  ], "Wikipedia「笠懸」（平安時代から盛んになり、文献上の初出は1057年）") },
  { id: "sakai2", when: (s) => s.st === "bushi" && !s.flags.rodo, build: (s) => ev("所領の境", "隣の武士と、所領の境の田をめぐって揉めています。", [
    { label: "国衙に訴え出る", desc: "財↓ 結果は半々", apply: (st) => { adj(st, { w: -1 * sc(st) }); if (R() < 0.5) { adj(st, { w: 2 * sc(st), en: 2 }); return ["国衙はあなたの言い分を認めました。"]; } return ["国衙は隣の武士の言い分を認めました。向こうの付け届けのほうが多かったようです。"]; } },
    { label: "力ずくで取り返す", desc: "財↑ 危険", apply: (st) => { addRisk(st, 0.04, "所領争い", "境界の杭一本のための戦いでした。"); if (R() < 0.6) { adj(st, { w: 3 * sc(st), en: 1 }); return ["郎党を連れて押しかけ、田を取り返しました。"]; } adj(st, { hp: -6 }); return ["押しかけましたが、返り討ちにあいました。"]; } },
    { label: "譲る", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 3, w: -1 * sc(st) }); return ["譲りました。争いの種は、ひとつ減りました。"]; } }
  ]) },
  { id: "oryoshi", once: true, when: (s) => false && s.st === "bushi" && !s.flags.rodo && s.en >= 40, build: (s) => ev("押領使の口", "国司から、国内の治安を守る押領使を務めないかと話がありました。", [
    { label: "引き受ける", desc: "縁↑↑ 財↑ 危険が増える", apply: (st) => { st.flags.oryoshi = 1; adj(st, { en: 8 }); return ["押領使を引き受けました。平将門を討った藤原秀郷も、下野の押領使でした。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ], "Wikipedia「押領使」（国司・郡司や土地の豪族が任じられた。下野国押領使の藤原秀郷など）") },
  // ---- 京の庶民 ----
  { id: "seyaku", when: (s) => s.region === "kyo" && ["kyomin", "furo", "eji"].includes(s.st) && s.hp < 45, build: (s) => ev("病の床", "病で動けなくなりました。施薬院や悲田院に運んでもらえば、薬と食べ物がもらえるかもしれません。", [
    { label: "運んでもらう", desc: "体↑↑", apply: (st) => { adj(st, { hp: 10, en: -1 }); return ["悲田院に運ばれ、粥と薬をもらいました。同じ部屋には、病人と身寄りのない子が大勢いました。"]; } },
    { label: "家で耐える", desc: "体↓", apply: (st) => { adj(st, { hp: -3 }); return ["家で耐えました。"]; } }
  ], "Wikipedia「悲田院」「施薬院」（平安京の東西に置かれた救済施設）") },
  { id: "kuruma", when: (s) => s.st === "kyomin" && s.plan && s.plan.eff.yashiki, build: (s) => ev("祭りの車争い", "主人の牛車の供で祭りの見物に出たところ、よその家の従者と場所の取り合いになりました。", [
    { label: "張り合う", desc: "縁↑ 体↓", apply: (st) => { adj(st, { en: 3, hp: -4 }); return ["張り合って、場所を取りました。主人は満足そうでしたが、あなたの顔には痣が残りました。"]; } },
    { label: "譲る", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["譲りました。主人には、気が利かないと叱られました。"]; } }
  ], "『源氏物語』葵巻（御禊の日の車争い）") },
  { id: "utagai", when: (s) => s.st === "kyomin" && s.plan && s.plan.eff.yashiki, build: (s) => ev("盗みの疑い", "屋敷で絹がなくなり、下働きのあなたに疑いがかかりました。", [
    { label: "身の潔白を訴える", desc: "結果は半々", apply: (st) => { if (R() < 0.5) { adj(st, { en: 2 }); return ["絹は、別の部屋から見つかりました。"]; } adj(st, { en: -5, w: -0.5 }); return ["信じてもらえず、屋敷を追い出されました。"]; } },
    { label: "黙って耐える", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["黙って耐えました。疑いは、晴れないまま残りました。"]; } }
  ]) },
  { id: "ichi2", when: (s) => s.st === "kyomin", build: (s) => ev("市の喧嘩", "市で、隣の店と客の取り合いになりました。", [
    { label: "言い返す", desc: "財↑ 縁↓", apply: (st) => { adj(st, { w: 0.4, en: -2 }); return ["言い返して、客を取りました。隣の店とは口をきかなくなりました。"]; } },
    { label: "譲る", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["譲りました。翌日、隣の店から干物をもらいました。"]; } }
  ]) },
  { id: "rodo", once: true, when: (s) => (s.st === "nomin" || s.st === "gyomin") && s.sex === "m" && s.age >= 16 && s.age <= 35 && s.year >= 900, build: (s) => ev("郎党の誘い", "近くの兵（つわもの）が、腕の立つ若者を郎党として集めています。", [
    { label: "郎党になる", desc: "武士の世界へ。戦があれば危ない", apply: (st) => { becomeRodo(st); return ["郎党になりました。鍬を弓に持ち替えます。"]; } },
    { label: "断る", desc: "村で暮らし続ける", apply: () => ["断りました。主人を持つと、主人の敵まで持つことになります。"] }
  ], "『将門記』（伴類）／『今昔物語集』巻25「本朝付世俗」（武士の説話）") },
  { id: "ejiflee", once: true, when: (s) => s.st === "eji", build: (s) => ev("衛士の逃亡", "同じ衛士の仲間が、夜のうちに逃げようと誘ってきました。", [
    { label: "一緒に逃げる", desc: "浮浪人になる", apply: (st) => { st.st = "furo"; st.region = pick(["kinai", "saigoku", "togoku"]); return ["夜のうちに都を抜け出しました。戸籍の上では、行方知れずの衛士です。"]; } },
    { label: "務めを続ける", desc: "任期明けまで耐える", apply: () => ["務めを続けることにしました。翌朝、仲間の姿はありませんでした。"] }
  ], "「衛士」（年限は1年と定められたが実際はもっと長く、逃亡者も出た。百科事典マイペディア）") },
  { id: "kenden", when: (s) => s.st === "nomin" && !s.flags.kishin && !(s.flags.guard > 0), build: (s) => ev("検田使が来た", "国司の検田使（田の広さを調べる役人）が村に来ました。", [
    { label: "酒と贈り物でもてなす", desc: "財↓ 田の記録が甘くなるかも", apply: (st) => { adj(st, { w: -0.6 * sc(st) }); if (R() < 0.7) { adj(st, { w: 0.9 * sc(st) }); return ["もてなしました。田の広さは、なぜか少なめに記録されました。"]; } return ["もてなしました。検田使は酒だけ飲んで、田はきっちり測っていきました。"]; } },
    { label: "正直に申告する", desc: "財↓ 何も起きない", apply: (st) => { adj(st, { w: -0.5 * sc(st), toku: 1 }); return ["正直に申告しました。正直者は、きっちり課税されました。"]; } },
    { label: "一部の田を隠す", desc: "うまくいけば財↑ ばれたら大変", apply: (st) => { if (R() < 0.6) { adj(st, { w: 0.8 * sc(st) }); return ["田を隠し通しました。隠した田の米は、格別の味がしました。"]; } adj(st, { w: -1.5 * sc(st), hp: -8 }); return ["ばれました。罰として、笞（むち）で打たれました。"]; } }
  ], "国司の検田使と検田帳（佐藤泰弘『史林』75巻5号の研究）") },
  { id: "mizu", when: (s) => s.st === "nomin", build: (s) => ev("水争い", "日照りが続き、隣の家と田の水をめぐって揉めています。", [
    { label: "水を譲る", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 4, w: -0.5 * sc(st) }); return ["水を譲りました。隣の家の稲はよく育ちました。あなたの稲は、それなりでした。"]; } },
    { label: "夜中にこっそり水を引く", desc: "財↑ 縁↓ 喧嘩になるかも", apply: (st) => { adj(st, { w: 0.6 * sc(st), en: -4 }); if (R() < 0.3) { adj(st, { hp: -8 }); return ["水を引きました。翌朝ばれて、鍬を持った隣人と殴り合いになりました。"]; } return ["こっそり水を引きました。隣の家は、まだ気づいていません。"]; } },
    { label: "刀禰（とね）に裁いてもらう", desc: "結果は刀禰しだい", apply: (st) => { if (R() < 0.5) { adj(st, { en: 1, w: 0.3 * sc(st) }); return ["村の刀禰は、あなたの言い分を認めました。日ごろの付け届けのおかげです。"]; } adj(st, { w: -0.3 * sc(st) }); return ["刀禰は隣の家の言い分を認めました。隣の家の付け届けのほうが多かったようです。"]; } }
  ], "藤原明衡『新猿楽記』（田堵の堰・用水の管理）") },
  { id: "tabiso", w: 0.2, when: (s) => s.st !== "genin" && s.st !== "kouzoku" && s.st !== "kugyo", build: (s) => ev("旅の僧", "日暮れどき、粗末な身なりの僧が一夜の宿と食べ物を求めてきました。", [
    { label: "泊めて食べさせる", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 5, w: -0.2 }); return ["泊めてあげました。『日本霊異記』には、乞食の僧を打った男が罰を受ける話がいくつもあります。念のためです。"]; } },
    { label: "追い返す", desc: "徳↓", apply: (st) => { adj(st, { toku: -3 }); return ["追い返しました。その晩、少しだけ悪い夢を見ました。"]; } }
  ], "『日本霊異記』下巻第15縁・第33縁（乞食の僧を打った者の報い）") },
  { id: "shoen", once: true, when: (s) => s.st === "nomin" && s.year >= 1000 && !s.flags.kishin, build: (s) => ev("荘園への誘い", "近くの荘園の荘官が、「うちの荘園の寄人（よりうど）にならないか」と誘ってきました。", [
    { label: "荘園の寄人になる", desc: "国司の取り立てを避けられる。年貢は荘園へ", apply: (st) => { st.flags.kishin = 1; return ["荘園の寄人になりました。国司の代わりに、荘園の領主へ年貢を納めます。払う相手が変わっただけ、とも言います。"]; } },
    { label: "断る", desc: "国の公民のままでいる", apply: () => ["断りました。国司は、課役を負う公民が減って困っているそうです。"] }
  ], "延喜2年（902）の荘園整理令（『類聚三代格』）ほか") },
  { id: "kanbyo", w: 0.22, when: (s) => !isNoble(s), build: (s) => ev("隣家の病人", "隣の家で、ひどい熱の病人が出ました。看病の手が足りないようです。", [
    { label: "看病する", desc: "徳↑↑ 縁↑ うつるかも", apply: (st) => { adj(st, { toku: 6, en: 4 }); addRisk(st, 0.04, "看病でうつった熱病", "隣の家の病人は、助かりました。"); return ["看病しました。"]; } },
    { label: "穢れを避けて近づかない", desc: "徳↓", apply: (st) => { adj(st, { toku: -3, en: -2 }); return ["近づきませんでした。人の死の穢れに触れると、三十日のあいだ忌み慎まねばなりません。賢い判断ですが、近所の目は冷たくなりました。"]; } }
  ], "『延喜式』巻3 臨時祭式（触穢の規定）") },
  { id: "matsuri", block: ["famine", "epidemic", "war", "disaster"], when: (s) => ["nomin", "gyomin", "gozoku", "genin", "fushu", "bushi"].includes(s.st) && s.region !== "kyo" && s.year >= 1000, build: (s) => ev("田楽", "村の田植えで、田楽を舞う役を頼まれました。", [
    { label: "舞う", desc: "縁↑↑", apply: (st) => { adj(st, { en: 5, hp: -1 }); return ["腰鼓を打って舞いました。翌年も頼まれることが、その場で決まりました。"]; } },
    { label: "見物だけする", desc: "縁↑", apply: (st) => { adj(st, { en: 1 }); return ["見物だけしました。"]; } },
    { label: "酒を飲みすぎる", desc: "縁↑ 体↓", apply: (st) => { adj(st, { en: 3, hp: -3 }); return ["酒を飲みすぎました。翌日の記憶がありません。村の全員が覚えています。"]; } }
  ], "『栄花物語』巻十九「御裳着」（田植えの田楽）") },
  { id: "suiko", when: (s) => (s.st === "nomin" || s.st === "gyomin") && s.year < 1000, build: (s) => ev("出挙の稲", "春、国府の使いが出挙（すいこ）の稲を貸し付けに来ました。秋に利息をつけて返す決まりです。", [
    { label: "借りる", desc: "今は財↑ 利息は年3割", apply: (st) => { adj(st, { w: 1 }); st.flags.suikoDebt = (st.flags.suikoDebt || 0) + 1.3; return ["稲を借りました。秋には、三割の利息をつけて返します。"]; } },
    { label: "断る", desc: "断れるとは限らない", apply: (st) => { if (R() < 0.6) { adj(st, { w: 1 }); st.flags.suikoDebt = (st.flags.suikoDebt || 0) + 1.3; return ["断りましたが、国府の使いは聞き入れませんでした。出挙の利息は、国府の大事な収入なのです。"]; } return ["今年はなんとか断れました。"]; } }
  ], "『養老令』雑令／弘仁元年（810）以降、公出挙の利率は3割／村井康彦（『史林』）の研究（出挙利稲は国衙の主要な収入）") },
  { id: "kitsune", w: 0.5, when: (s) => !isNoble(s) && s.st !== "kanjin" && s.st !== "genin" && s.st !== "so" && s.region !== "kyo", build: (s) => ev("罠にかかった狐", "仕掛けた罠に、狐がかかっていました。", [
    { label: "逃がしてやる", desc: "徳↑", apply: (st) => { adj(st, { toku: 3 }); return ["逃がしてやりました。狐は一度だけ振り返りました。昔話なら、このあと美しい娘が訪ねてきます。"]; } },
    { label: "皮を売る", desc: "財↑ 徳↓", apply: (st) => { adj(st, { w: 0.5, toku: -2 }); return ["皮を売りました。いい値がつきました。"]; } }
  ], "『日本霊異記』上巻第二縁（狐を妻とする話）") },
  { id: "unkyaku", when: (s) => s.st === "nomin" && s.sex === "m" && s.year < 960 && s.age < 50 && s.region !== "michinoku", build: (s) => { const k = kuniOf(s) || { n: "村", up: 15, dn: 8 }; const dz = k.dazai; return ev("調を" + (dz ? "大宰府" : "都") + "へ運ぶ", k.near ? "調（布や特産物で納める税）を都まで運ぶ番が回ってきました。畿内は都に近く、調は他国の半分で、庸は免除されています。" : "調・庸（布や特産物で納める税）を" + (dz ? "大宰府" : "都") + "まで背負って運ぶ運脚の番が回ってきました。" + (dz ? "西海道の国々の調庸は、大宰府に納めます。" : michiText(k)) + "往復の食料は、出す側の負担とされています。", [
    { label: "自分で運ぶ", desc: k.near ? "体↓ 都が見られる" : "体↓ 都が見られる 帰り道が危ない", apply: (st) => { adj(st, { hp: -(2 + Math.round(k.up / 6)), en: 2 }); if (!k.near) addRisk(st, 0.004 + k.up * 0.0007, "運脚の帰り道", "食料が尽きたのは、故郷まであと三日のところでした。"); return [dz ? "調を背負って大宰府まで運びました。都に次ぐ大きな役所だそうです。" : k.near ? "調を背負って都まで運びました。日帰りに近い道のりです。朱雀大路の広さに驚きました。" : "調を背負って、" + kanjiNum(k.up) + "日かけて都まで運びました。朱雀大路の広さに驚きました。"]; } },
    { label: "米を払って代わりの者に頼む", desc: "財↓", apply: (st) => { adj(st, { w: -(k.near ? 0.5 : 0.6 + k.up / 30) }); return ["米を払って、代わりの者に運ばせました。"]; } }
  ], "『養老令』賦役令／『続日本紀』和銅5年正月条（帰路に飢える役民）／" + KUNI_SRC + "／国税庁 租税史料室の解説（京・畿内の調は半分、庸は免除）／福岡市博物館（西海道の税は大宰府に納められた）"); } },
  { id: "kaikon", once: true, block: ["famine", "war", "disaster"], when: (s) => s.st === "nomin", build: (s) => ev("荒れ地の開墾", "村はずれの荒れ地を、村の皆で開こうという話が持ち上がりました。", [
    { label: "加わる", desc: "体↓ 以後ずっと財↑", apply: (st) => { adj(st, { hp: -5, en: 2 }); st.flags.konden = (st.flags.konden || 0) + 0.15; return ["開墾に加わりました。手のひらの皮が三回むけたころ、新しい田ができました。"]; } },
    { label: "加わらない", desc: "縁↓", apply: (st) => { adj(st, { en: -3 }); return ["加わりませんでした。新しい田の分け前の話には、呼ばれませんでした。"]; } }
  ], "墾田永年私財法（『続日本紀』天平15年）") },
  { id: "ichi", w: 0.3, block: ["war"], when: (s) => s.st !== "kyomin" && s.st !== "genin" && !isNoble(s) && s.st !== "kanjin" && s.region !== "kyo", build: (s) => ev("国府の市", "麻布と塩を交換しに、国府の近くの市まで行こうか迷っています。", [
    { label: "市へ行く", desc: "財が増えるか減るか", apply: (st) => { const g = rnd(-0.5, 0.9); adj(st, { w: g, en: 1 }); return [g >= 0 ? "市で、いい取引ができました。" : "市で、よく分からない壺を買わされました。"]; } },
    { label: "行かない", desc: "変化なし", apply: () => ["行きませんでした。"] }
  ], "『日本霊異記』（深津市・軽市などの市の話）") },
  { id: "fune", when: (s) => s.st === "gyomin" && s.sex === "m" && s.region === "kyushu", build: (s) => ev("沖の大船", "博多の沖に、大きな唐船が見えます。", [
    { label: "舟を出して近づく", desc: "取引できれば儲け", apply: (st) => { if (R() < 0.6) { adj(st, { w: 1.5 }); return [merchant(st.year) + "の船でした。魚と引き換えに、珍しい陶器をもらいました。役所に知られたら、たぶん怒られます。"]; } adj(st, { w: -0.3 }); return [st.year < 1047 ? "近づきすぎて、大宰府の役人に追い払われました。交易は、鴻臚館を通すのが決まりです。" : "近づきすぎて、博多の役人に追い払われました。"]; } },
    { label: "浜から眺める", desc: "何もしない", apply: () => ["浜から眺めました。あの船の荷は、都の貴族の「唐物」になるそうです。"] }
  ], "大宰府鴻臚館と博多の交易（福岡市の発掘調査報告ほか）") },
  { id: "kaizoku", when: (s) => s.st === "gyomin" && s.sex === "m" && s.region === "saigoku", build: (s) => ev("海賊の噂", "瀬戸内に海賊が出ると噂です。明日は遠くの漁場まで出る予定でした。", [
    { label: "予定どおり舟を出す", desc: "財↑ 危険", apply: (st) => { adj(st, { w: 0.8 }); addRisk(st, 0.04, "海賊に襲われて", "見慣れない舟が、島陰から出てきました。"); return ["舟を出しました。"]; } },
    { label: "しばらく近くの浜で漁をする", desc: "財↓", apply: (st) => { adj(st, { w: -0.3 }); return ["近場で漁をしました。獲れたのは小魚ばかりでした。"]; } }
  ], "『日本紀略』承平6年6月条（海賊の記事）") },
  { id: "shio", when: (s) => s.st === "gyomin", build: (s) => ev("塩焼き", "浜で塩を焼く仕事を手伝わないかと誘われました。", [
    { label: "手伝う", desc: "財↑ 体↓", apply: (st) => { adj(st, { w: 0.8, hp: -3 }); return ["海水を煮詰めて、塩を焼きました。煙が目にしみました。"]; } },
    { label: "断る", desc: "変化なし", apply: () => ["断りました。"] }
  ], "『延喜式』主計上（若狭国の調の塩など）") },
  { id: "rajomon", once: true, when: (s) => s.region === "kyo" && s.year < 980 && !isNoble(s), build: (s) => ev("羅城門の噂", "荒れ果てた羅城門の楼上に、夜な夜な何かがいるという噂です。", [
    { label: "見に行く", desc: "怖いもの見たさ", apply: (st) => { adj(st, { toku: -1, en: 1 }); return ["楼上では、白髪の老婆が若い女の亡骸から髪を抜いていました。かつらにして売るのだそうです。"]; } },
    { label: "やめておく", desc: "近づかない", apply: () => ["やめておきました。賢明です。"] }
  ], "『今昔物語集』巻29第18話") },
  { id: "utage", block: ["famine", "epidemic"], when: (s) => s.region === "kyo" && ["kyomin", "furo", "nomin", "gyomin", "fushu"].includes(s.st), build: (s) => ev("屋敷の下働き", "貴族の屋敷で、大饗（宴）の下働きの人手を探しています。", [
    { label: "働きに行く", desc: "財↑", apply: (st) => { adj(st, { w: 0.6 }); return [R() < 0.4 ? "働きました。帰りに、宴の残りの唐菓子（からくだもの）をもらいました。" : "働きました。宴の間じゅう、庭で松明を持って立っていました。"]; } },
    { label: "行かない", desc: "変化なし", apply: () => ["行きませんでした。"] }
  ], "『和名類聚抄』（「八種唐菓子」の名が見える）") },
  { id: "mikkoku", when: (s) => s.region === "kyo" && !isNoble(s) && s.st !== "kanjin", build: (s) => ev("検非違使の手先", "検非違使の手先（放免）が、盗人の居場所を教えれば褒美をやると言っています。心当たりがあります。", [
    { label: "教える", desc: "財↑ 縁↓ 恨まれるかも", apply: (st) => { adj(st, { w: 1, en: -3 }); addRisk(st, 0.02, "密告の報復", "夜道で、後ろから声をかけられました。"); return ["教えました。褒美の米は、思ったより少なめでした。"]; } },
    { label: "黙っている", desc: "変化なし", apply: () => ["黙っていました。この街では、それが長生きの秘訣です。"] }
  ], "検非違使の下部「放免」（倉本一宏の解説ほか）") }  ,
  // ---- 平安らしい小さな出来事（年・地域・身分で絞る。汎用の話の代わりに） ----
  { id: "hashi", when: (s) => s.year >= 938 && s.age >= 15 && ["nomin", "gyomin", "gozoku", "kyomin", "fushu", "furo", "bushi"].includes(s.st), build: (s) => ev("橋の勧進", (s.region === "kyo" ? "鴨川" : "村はずれの川") + "に橋を架けるといって、念仏を唱えながら歩く聖が、布や稲の寄進を募っています。" + (s.year <= 972 ? "京の市で念仏を勧めている空也という聖も、若いころは諸国を回って橋や道を造っていたそうです。" : "昔、空也という聖が、そうして諸国に橋や道を造ったと伝わります。"), [
    { label: "布と稲を寄進する", desc: "財↓ 徳↑↑", apply: (st) => { adj(st, { w: -0.3 * sc(st), toku: 4, en: 1 }); return ["寄進しました。" + (kanjinNote() || "聖は、あなたの名を帳面に書き留めました。")]; } },
    { label: "体で手伝う", desc: "体↓ 徳↑ 縁↑", apply: (st) => { adj(st, { hp: -3, toku: 3, en: 2 }); return ["橋杭を打つ手伝いをしました。できあがった橋を、最初に渡らせてもらいました。"]; } },
    { label: "断る", desc: "徳↓", apply: (st) => { adj(st, { toku: -1 }); return ["断りました。橋ができてからも、なんとなく浅瀬を渡っています。"]; } }
  ], "Wikipedia「空也」（在俗の修行者として諸国を廻り、「南無阿弥陀仏」を唱えながら道路・橋・寺院などを造った。938年から京で念仏を勧めた）") },
  { id: "inari", block: ["epidemic", "war"], when: (s) => ["kyo", "kinai"].includes(s.region) && s.age >= 10 && s.st !== "genin" && s.st !== "so" && !(s.flags.exile > 0), build: (s) => ev("初午の稲荷詣", "二月の初午の日です。稲荷山には、朝から詣でる人の列が続いています。山の上の社まで登るのは、なかなかの道のりです。", [
    { label: "上の社まで登りきる", desc: "体↓ 徳↑ 縁↑", apply: (st) => { adj(st, { hp: -2, toku: 2, en: 2 }); return [R() < 0.5 ? "息を切らして登りきりました。途中で、軽々と追い抜いていく人が何人もいました。" : "登りきりました。下りの足は、自分の足ではないようでした。"]; } },
    { label: "下の社だけ詣でる", desc: "徳↑", apply: (st) => { adj(st, { toku: 1 }); return ["下の社だけ詣でました。山を登っていく人々を、見送りました。"]; } },
    { label: "行かない", desc: "変化なし", apply: () => ["行きませんでした。"] }
  ], "Wikipedia「伏見稲荷大社」（2月の初午の日は古来多くの参拝者で賑わう。清少納言が自らの稲荷詣を『枕草子』に記す）") },
  { id: "goryoe", when: (s) => s.region === "kyo" && s.year >= 863 && s.age >= 10 && s.st !== "genin" && yearTags(s).has("epidemic"), build: (s) => ev("疫病払いの御霊会", "疫病がはやっています。非業の死を遂げた人々の霊が祟っているのだと噂され、御霊を鎮める御霊会が開かれます。経を読み、歌い踊って、疫病を払うのだそうです。", [
    { label: "踊りの輪に加わる", desc: "徳↑ 縁↑ 人混みで病をもらうかも", apply: (st) => { adj(st, { toku: 2, en: 3 }); addRisk(st, 0.012, "御霊会の人混みでうつった疫病", "踊りの輪の中で、隣の人が咳をしていました。"); return ["踊りの輪に加わりました。誰もが、何かを振り払うように踊っていました。"]; } },
    { label: "家の門を閉じて籠もる", desc: "変化なし", apply: () => ["門を閉じて籠もりました。遠くから、笛と鼓の音が聞こえていました。"] }
  ], "Wikipedia「御霊会」（863年5月20日、神泉苑で御霊会。前年からの咳逆の流行が背景。読経とともに歌舞音曲や民衆参加の踊りも行われた）") },
  { id: "kangaku", once: true, when: (s) => s.year >= 964 && s.year <= 1100 && s.age >= 16 && s.age < 50 && ((s.st === "so" && !s.flags.shido) || ((s.st === "kanjin" || s.st === "kizoku") && s.sex === "m")), build: (s) => ev("勧学会", (R() < 0.5 ? "三月十五日" : "九月十五日") + "、" + (s.st === "so" ? "大学寮の学生たちが山の僧と集まり、『法華経』を講じ、念仏し、詩を作る会（勧学会）を開きます。経を講じる僧が、一人足りないそうです。" : "大学寮の学生と比叡山の僧が寺に集まって、『法華経』を講じ、念仏し、詩を作る会（勧学会）があります。あなたも誘われました。"), [
    { label: s.st === "so" ? "講じる役を引き受ける" : "加わる", desc: "才↑ 徳↑ 縁↑ 財↓", apply: (st) => { adj(st, { sai: 2, toku: 2, en: 2, w: -0.2 * sc(st) }); return [st.st === "so" ? "経を講じました。学生たちの詩は、半分が仏の話で、半分が月の話でした。" : "加わりました。経の講義のあと、夜更けまで詩を作りました。仏の道と詩の道は、同じ寺の灯の下で交わるそうです。"]; } },
    { label: "断る", desc: "変化なし", apply: () => ["断りました。"] }
  ], "Wikipedia「勧学会」（平安中期・後期、大学寮紀伝道の学生と比叡山の僧が3月15日か9月15日に集まり、『法華経』の講義・念仏・作詩を行った。最初は康保元年＝964年）") },
  { id: "handen", once: true, when: (s) => s.st === "nomin" && s.year >= 800 && s.year <= 902 && s.age >= 18, build: (s) => ev("久しぶりの班田", "口分田を割り当て直す班田が、久しぶりに行われることになりました。前の班田から十年以上が経ち、帳面の上の家族と、実際に生きている家族は合っていません。", [
    { label: "班田使に付け届けをして、よい田を願う", desc: "財↓ うまくいけば以後少し財↑", apply: (st) => { adj(st, { w: -0.4 * sc(st) }); if (R() < 0.55) { st.flags.konden = (st.flags.konden || 0) + 0.04; return ["家の近くの、水はけのよい田が割り当てられました。付け届けが効いたのかは、分かりません。"]; } return ["遠くの、石の多い田が割り当てられました。付け届けは、戻ってきません。"]; } },
    { label: "割り当てに従う", desc: "変化なし", apply: () => ["割り当てに従いました。家から半日かかる田でした。"] },
    { label: "亡くなった家族の分を、届け出ずに耕し続ける", desc: "財↑ ばれたら罰", apply: (st) => { if (R() < 0.65) { adj(st, { w: 0.6 * sc(st), toku: -1 }); return ["届け出ませんでした。帳面の上では、祖母はまだ生きています。"]; } adj(st, { w: -0.8 * sc(st), hp: -6 }); return ["ばれました。笞で打たれ、その田は取り上げられました。"]; } }
  ], "Wikipedia「班田収授法」（桓武天皇が6年1班を12年1班に改めた。田地の不足・偽籍の増加などで平安初期には実施されなくなり、902年の班田が実質的に最後）") }
];

/* ---------------- 賭けどころ：数年に一度の、重みのある選択 ---------------- */
// その時代・身分・年齢・地域に合った、財・縁・体を賭ける選択。結果はその場で出るものと、何年か後に後日談（CALLBACKS）で返ってくるものがある
function kfee(s, k, frac) { return Math.round(Math.max(k * sc(s), Math.max(0, s.wealth) * (frac || 0)) * 10) / 10; }
function kidAged(s, lo, hi, sex) { return (s.children || []).find(c => c.alive && !c.out && !c.tera && s.year - c.y >= lo && s.year - c.y <= hi && (!sex || c.sex === sex)); }
function kidByIdx(s, i) { return i != null && s.children ? s.children[i] : null; }
function teraFee(s) { return kfee(s, s.st === "nomin" || s.st === "gyomin" || s.st === "fushu" || s.st === "furo" ? 1.2 : 1.5, 0.06); }
const SRC_JOSO = "Wikipedia「国司苛政上訴」（郡司・田堵・百姓らが上京し、陽明門の前で国司の苛政を太政官に訴えた。974年の尾張国の例が初見。当初は国司の解任が基調だったが、道長の執政期から次第に退けられ、11世紀40年代に終息した）";
const KAKE = [
  // 子の行く末：寺に預けるか、大学寮に入れるか、手元に置くか
  { id: "tera", when: (s) => s.age >= 22 && s.age <= 55 && !["genin", "kouzoku", "kugyo"].includes(s.st) && !!kidAged(s, 6, 11), build: (s) => {
    const c = kidAged(s, 6, 11), i = s.children.indexOf(c), nm = childName(c, s.year), fee = teraFee(s), m = c.sex === "m";
    const daigaku = m && (s.st === "kanjin" || s.st === "kizoku") && s.year >= 820;
    const o = [];
    if (daigaku) o.push({ label: "学問料を工面して、大学寮に入れる", desc: "賭けるもの：財 " + fmtW(fee * 1.5) + "（足りなければ借りる）　文章生に通れば家の誉れ。通らなければ学問料は消える（数年後）", apply: (st) => { st.wealth -= fee * 1.5; st.flags.kkKid = i; adj(st, { en: -1 }); return ["「" + nm + "」を大学寮に入れました。漢籍を抱えて通う背中が、少し大きく見えます。"]; } });
    o.push({ label: "借りてでも、寺に預けて学ばせる", desc: "賭けるもの：財 " + fmtW(fee) + "・子と暮らす年月　読み書きを覚えて戻るか、僧になるか、山で病むか（数年後）", apply: (st) => { st.wealth -= fee; st.flags.kkKid = i; c.out = 1; adj(st, { en: -1, toku: 1 }); return ["「" + nm + "」を寺に預けました。" + (m ? "童子として経を習い、寺の掃除と使い走りをします" : "寺に仕える尼のもとで、経と手習いを覚えます") + "。別れ際、振り返りませんでした。"]; } });
    o.push({ label: "手元に置いて、家の仕事を覚えさせる", desc: "何も賭けない　働き手が一人増える", apply: (st) => { adj(st, { en: 1 }); return ["「" + nm + "」は、家に置くことにしました。明日から、" + (isRural(st) ? "田の水を見る" : "家の用を足す") + "のが仕事です。"]; } });
    return { title: "子の行く末", lead: "「" + nm + "」は数えで" + kazoe(s.year - c.y + 1) + "。物覚えのよい子です。" + (daigaku ? "大学寮で漢籍を学ばせるか、" : "") + "寺に預けて読み書きと経を学ばせるか、手元に置いて家の仕事を覚えさせるか。寺に預ければ、帰ってくるかどうかは分かりません。", options: o,
      src: "Wikipedia「稚児」（平安時代頃から、学問や躾のために寺院に預けられた少年がいた）" + (daigaku ? "／Wikipedia「文章生」（大学寮紀伝道の学生。定員20名、省試で詩賦を課して及第者を採った）" : "") };
  } },
  // 飢えた年の倉：開くか、貸すか、閉じるか
  { id: "kura", again: 8, when: (s) => s.age >= 20 && (s.flags.badY === s.year - 1 || yearTags(s).has("famine")) && s.wealth >= 6 * sc(s) && (s.st === "gozoku" || (s.st === "nomin" && (s.flags.tato || (s.tier && s.tier.id === "fugo"))) || (s.st === "bushi" && !s.flags.rodo)), w: 2.5, build: (s) => {
    const W = Math.max(0, s.wealth), give = Math.round(W * 0.25 * 10) / 10;
    return { title: "飢えた年の倉", lead: "去年の不作で、村の家々の米が尽きかけています。あなたの倉には、まだ稲があります。門の前に、子を連れた女が座り込んでいます。", options: [
      { label: "倉を開いて、飢えた家々に分ける", desc: "賭けるもの：財 " + fmtW(give) + "　縁↑↑ 徳↑　恩は、いつか返ってくるかもしれない", apply: (st) => { st.wealth -= give; adj(st, { en: 7, toku: 5 }); return ["倉を開きました。粥を炊く煙が、三日のあいだ村に立ち続けました。"]; } },
      { label: "利息をつけて貸す（私出挙）", desc: "賭けるもの：財 " + fmtW(give) + "　秋に三割の利息がつくはず。返せない家、恨む家も出る（翌年）", apply: (st) => { st.wealth -= give; st.flags.kkLoan = give; adj(st, { en: -1 }); return ["稲を貸し付けました。証文には、借りた家の者が指の跡を残していきました。"]; } },
      { label: "倉を閉じ、門を固める", desc: "財は守れる　縁↓　飢えた者に倉を破られるかも", apply: (st) => { adj(st, { en: -5, toku: -2 }); if (R() < 0.3) { const l = Math.round(Math.max(0, st.wealth) * 0.15 * 10) / 10; st.wealth -= l; return ["門を固めました。けれど、ある晩、倉の壁が破られ、稲が運び出されていました（財 −" + fmtW(l) + "）。誰がやったのか、村の誰も知らないと言います。"]; } return ["門を固めました。座り込んでいた女は、いつの間にかいなくなっていました。"]; } }
    ], src: "Wikipedia「出挙」（9世紀には地域の富豪・有力百姓（田堵など）も、零細な百姓に私出挙を行った）／Wikipedia「賑給」（飢饉や疫病のときに米や塩を支給する制度。平安時代には京とその周辺が中心になった）" };
  } },
  // 国司の苛政を、陽明門に訴える（974〜1040年代）
  { id: "joso", when: (s) => s.year >= 974 && s.year <= 1045 && s.sex === "m" && s.age >= 20 && s.age <= 58 && (s.st === "gozoku" || (s.st === "nomin" && (s.flags.tato || s.wealth >= 3))) && !s.flags.kishin, w: (s) => (s.flags.kasei >= s.year - 2 ? 4 : 1.2), build: (s) => ({ title: "陽明門へ", lead: "国司の取り立てが、決まりを越えています。郡司や田堵たちが、国司の非法を書き連ねた解文を持って都へ上り、大内裏の陽明門の前で訴えると言っています。" + (s.year >= 1012 ? "近ごろは、訴えが退けられることも増えたそうです。" : "訴えが通って、国司が解任された国もあるそうです。"), options: [
      { label: "一行に加わり、都へ上って訴える", desc: "賭けるもの：財 " + fmtW(kfee(s, 0.6)) + "・体・国司の恨み　通れば国司が替わる。通らなければ、にらまれる（翌年）", apply: (st) => { st.wealth -= kfee(st, 0.6); adj(st, { hp: -3, en: 2 }); st.flags.kkJoso = 2; homeRisk(st); return ["一行に加わって都へ上り、陽明門の前に座り込みました。門を出入りする公卿たちは、こちらを見ないようにして通っていきました。"]; } },
      { label: "上る者たちに米を出し、村に残る", desc: "賭けるもの：財 " + fmtW(kfee(s, 0.25)) + "　縁↑　訴えの行方は人まかせ（翌年に分かる）", apply: (st) => { st.wealth -= kfee(st, 0.25); adj(st, { en: 2 }); st.flags.kkJoso = 1; return ["道中の米を出して、一行を見送りました。"]; } },
      { label: "関わらない", desc: "何も賭けない　縁↓", apply: (st) => { adj(st, { en: -3 }); return ["関わらないことにしました。国司の館から、こちらを見ている者がいる気がします。"]; } }
    ], src: SRC_JOSO }) },
  // 焼け跡：同じ所に建て直すか、西の京へ移るか
  { id: "yakeato", again: 6, when: (s) => s.region === "kyo" && s.age >= 18 && s.flags.fireY >= s.year - 1 && ["kyomin", "kanjin", "kizoku", "furo"].includes(s.st), w: 4, build: (s) => {
    const fee = kfee(s, 1.2, 0.18);
    return { title: "焼け跡", lead: "火事で、家が焼けてしまいました。焼け跡には、黒い柱が何本か残っています。同じ所に建て直すか、人の少ない西の京（右京）に移るか、親類を頼るか。", options: [
      { label: "同じ所に建て直す", desc: "賭けるもの：財 " + fmtW(fee) + "　近所の縁はそのまま　建つまで二年（後日談）", apply: (st) => { st.wealth -= fee; st.flags.kkHouse = "same"; return ["同じ所に建て直すことにしました。材木を買う財は、" + (st.wealth < 0 ? "借りて工面しました。" : "蓄えから出しました。")]; } },
      { label: "西の京（右京）の空き地に移る", desc: "賭けるもの：縁・身の安全　土地は安いが、さびれていて物騒（後日談）", apply: (st) => { st.wealth -= kfee(st, 0.4); adj(st, { en: -3 }); st.flags.kkHouse = "ukyo"; return ["西の京の空き地に、小さな家を建てることにしました。隣の家まで、だいぶ歩きます。"]; } },
      { label: "親類の家に身を寄せる", desc: "財は使わない　縁↓（肩身が狭い）", apply: (st) => { adj(st, { en: -2, hp: -1 }); return ["親類の家の、北の隅の部屋を借りました。食事のたびに、少しずつ肩身が狭くなります。"]; } }
    ], src: "Wikipedia「池亭記」（慶滋保胤、982年頃。京の東部に人が密集して住み、西部は荒れ果てていた）" };
  } },
  // 田堵として請け負う田を増やす
  { id: "ukesaku", again: 5, when: (s) => s.st === "nomin" && s.year >= 900 && s.age >= 20 && s.age <= 52 && s.wealth >= 0.5 * sc(s), build: (s) => ({ title: "請け負う田", lead: "国司の役所から、荒れかけた公田を請け負って耕す者を探していると聞きました。請けた田の分だけ、官物を納める決まりです。人を雇い、種籾を借りれば、今の倍の田が作れます。", options: [
      { label: "請け負う田を倍に増やす", desc: "賭けるもの：財 " + fmtW(kfee(s, 1)) + "・体　実ればまとまった財。不作なら納めきれない分（未進）が借りになる（秋に分かる）", apply: (st) => { st.wealth -= kfee(st, 1); adj(st, { hp: -3 }); return ["田を請け負いました。雇った者たちに、朝から晩まで指図をしています。自分の手も、泥だらけです。"]; } },
      { label: "今の田だけを、丁寧に作る", desc: "何も賭けない", apply: (st) => { adj(st, { hp: 1 }); return ["今の田だけを守ることにしました。隣の家が手を挙げたそうです。"]; } }
    ], src: "Wikipedia「田堵」（9〜10世紀ごろ、田地の経営と納税を請け負う立場にあったのが田堵。規模に応じて大名田堵・小名田堵と呼ばれた）" }) },
  // 堰の修理に、稲と人手を出すか
  { id: "seki", again: 5, block: ["famine", "drought"], when: (s) => (s.st === "nomin" || s.st === "gozoku") && s.age >= 18 && s.age <= 58, build: (s) => ({ title: "堰の修理", lead: "村の田に水を引く堰が、去年の大水で傷んでいます。直すには、家ごとに稲と人手を出さねばなりません。日照りの年が来なければ、無駄な骨折りに見えます。", options: [
      { label: "稲も人手も、多めに出す", desc: "賭けるもの：財 " + fmtW(kfee(s, 0.5)) + "・体　日照りの年に、田に水が来る（いつかの夏に）", apply: (st) => { st.wealth -= kfee(st, 0.5); adj(st, { hp: -2, en: 3 }); return ["稲を出し、自分も石を運びました。新しい堰に、水が音を立てて流れ込みました。"]; } },
      { label: "決まった分だけ出す", desc: "財↓少し", apply: (st) => { st.wealth -= kfee(st, 0.2); return ["決まった分だけ出しました。"]; } },
      { label: "出さない", desc: "何も賭けない　縁↓　日照りの年に、水を回してもらえないかも", apply: (st) => { adj(st, { en: -3 }); return ["出しませんでした。堰は、ほかの家の手で直りました。"]; } }
    ], src: "藤原明衡『新猿楽記』（大名田堵の田中豊益は、ひでりに備えて農具や用水の整備にいそしむ）／Wikipedia「田堵」" }) },
  // 隣の国の荒れ野へ移り住む（平安初期の「富豪浪人」）
  { id: "ronin", when: (s) => s.st === "nomin" && s.sex === "m" && s.year >= 800 && s.year <= 1000 && s.age >= 20 && s.age <= 45 && s.wealth >= 1.2 * sc(s), build: (s) => ({ title: "よその国の荒れ野", lead: "隣の国に、手つかずの荒れ野があると聞きました。戸籍の村を離れて移り住み、人を集めて田を開けば、ここよりずっと広い田が持てます。戸籍の上では、あなたは「浮浪」の身になります。", options: [
      { label: "家族を連れて移り住み、田を開く", desc: "賭けるもの：財 " + fmtW(kfee(s, 1)) + "・体・村の縁　田が開ければ、以後ずっと実りが増える。開けなければ、浮浪人として国司に追われる（数年後）", apply: (st) => { st.wealth -= kfee(st, 1); adj(st, { hp: -4, en: -4 }); return ["家族と鍬を荷車に積んで、隣の国へ移りました。荒れ野の真ん中に、まず小屋を建てました。"]; } },
      { label: "戸籍の村にとどまる", desc: "何も賭けない", apply: (st) => { adj(st, { en: 1 }); return ["村にとどまることにしました。村の者たちは、あなたが残ったことを喜んでいます。少なくとも、課役の頭数としては。"]; } }
    ], src: "Wikipedia「浮浪」（平安時代に入ると、中流以上の農民が農業経営の拡大などを意図して積極的・計画的に移住する新しい「浮浪」が現れ、富豪層を形成して「富豪浪人」と呼ばれた）" }) },
  // 娘のもとに通う男（妻問婚）
  { id: "tsumadoi", when: (s) => ["nomin", "gyomin", "kyomin", "fushu"].includes(s.st) && s.year < 1100 && s.age >= 28 && !!(s.children || []).find(c => c.alive && c.sex === "f" && !c.married && s.year - c.y >= 14 && s.year - c.y <= 19), build: (s) => {
    const c = s.children.find(c => c.alive && c.sex === "f" && !c.married && s.year - c.y >= 14 && s.year - c.y <= 19), i = s.children.indexOf(c), nm = childName(c, s.year);
    return { title: "娘のもとに通う男", lead: "このごろ夜になると、「" + nm + "」のもとへ通ってくる男がいます。" + (isRural(s) ? "隣の郷の、田の多い家の息子だそうです。" : "市で商いをする家の息子だそうです。") + "夫が妻の家に通うのが、この時代の結婚です。ただ、通ってこなくなれば、それで終わりです。", options: [
      { label: "婿として迎える支度を整え、もてなす", desc: "賭けるもの：財 " + fmtW(kfee(s, 0.8)) + "　相手の家と縁が結べれば、困った年に頼れる。通ってこなくなれば、支度は無駄に（数年後）", apply: (st) => { st.wealth -= kfee(st, 0.8); st.flags.kkKid = i; adj(st, { en: 2 }); return ["男をもてなし、婿として迎える支度を整えました。娘は、毎晩、灯を消すのが少し遅くなりました。"]; } },
      { label: "黙って様子を見る", desc: "何も賭けない", apply: () => ["黙って様子を見ることにしました。夜更けの足音には、気づかないふりをしています。"] }
    ], src: "Wikipedia「妻問婚」（夫が妻のもとに通う婚姻。平安時代中期まで続いた。通わなくなれば「床去り」「夜離れ」として離婚になった）" };
  } },
  // 勧進聖として諸国を回る（僧・尼）
  { id: "kanjin", again: 6, when: (s) => s.st === "so" && s.age >= 20 && s.age <= 62 && s.year >= 900 && !s.flags.nobleMonk, w: 2, build: (s) => {
    const todai = s.year >= 1181 && s.year <= 1200;
    return { title: "勧進の旅", lead: todai ? "南都焼討で焼けた東大寺を建て直すため、大勧進職に任じられた重源のもとに、勧進聖が集められています。諸国を回って、人々から銭や米の寄進を募る役目です。" : "寺の堂の屋根が傷んでいます。諸国を回って説法し、人々から銭や米の寄進を募る勧進聖を出すことになりました。誰が行くかで、皆が目をそらしています。", options: [
      { label: "勧進聖として、諸国を回る", desc: "賭けるもの：体・数年の歳月　集まれば徳↑↑ 縁↑。道中の盗賊や病、「懐に入れた」という噂も（数年後）", apply: (st) => { adj(st, { hp: -4, en: 2 }); addRisk(st, 0.015, "勧進の旅の途中で", "峠の茶屋で倒れ、そのまま起き上がりませんでした。"); return ["勧進帳を胸に抱いて、寺を出ました。" + (todai ? "大仏の鋳直しには、途方もない銅が要るそうです。" : "")]; } },
      { label: "寺にとどまって学ぶ", desc: "何も賭けない　才↑", apply: (st) => { adj(st, { sai: 2, en: -1 }); return ["寺にとどまり、経を学ぶことにしました。旅に出た兄弟子の分まで、掃除をしています。"]; } }
    ], src: todai ? "Wikipedia「勧進」（1180年の南都焼討で東大寺が焼け、1181年、重源が大勧進職に任じられて勧進聖らを組織した）" : "Wikipedia「勧進」（勧進聖は各地を遍歴して説法し、人々から銭や米の寄付を受け、必要経費のほかを事業に充てた。平安時代の空也・行円などが著名）" };
  } },
  // 唐物を仕入れる（京の商い）
  { id: "karamono", again: 6, when: (s) => s.st === "kyomin" && s.age >= 20 && s.age <= 58 && s.wealth >= 1 * sc(s), w: 2, build: (s) => ({ title: "唐物の仕入れ", lead: "海の向こうから来た唐物（からもの）の荷が、" + (s.year < 1047 ? "大宰府から" : "博多から") + "都へ上ってきたと聞きました。香や薬、錦や書物は、貴族たちが争って欲しがる品です。借りてでも仕入れれば、大きな儲けになるかもしれません。", options: [
      { label: "借りてでも、唐物を仕入れる", desc: "賭けるもの：財 " + fmtW(kfee(s, 2, 0.3)) + "　貴族の屋敷に売れれば倍。売れ残れば借りだけが残る（翌年）", apply: (st) => { st.wealth -= kfee(st, 2, 0.3); st.flags.kkKara = kfee(st, 2, 0.3); return ["唐物を仕入れました。小さな香木一つの値で、家が一軒建つそうです。"]; } },
      { label: "見送る", desc: "何も賭けない", apply: () => ["見送りました。いつもの品を、いつもの値で売っています。"] }
    ], src: "Wikipedia「唐物」（平安時代初期には貴族の間で唐物が重要な献上物やステータス・シンボルとなり、朝廷は海外の商船の財物を優先して買い上げる唐物使を送った）" }) },
  // 京都大番役（平安末）
  { id: "oban", when: (s) => s.st === "bushi" && !s.flags.rodo && s.sex === "m" && s.year >= 1150 && s.year <= 1183 && s.region !== "kyo" && s.age >= 18 && s.age <= 55, w: 3, build: (s) => ({ title: "京都大番役", lead: "京の御所を守る大番役が、あなたにも回ってきました。三年のあいだ、郎党を連れて都に上り、自分の費えで務めます。館と所領は、その間、留守になります。", options: [
      { label: "郎党を連れて上洛し、務め上げる", desc: "賭けるもの：財 " + fmtW(kfee(s, 3, 0.15)) + "・館の留守　務め上げれば縁↑ 武功↑。留守の間に所領を押さえられることも（三年後）", apply: (st) => { st.wealth -= kfee(st, 3, 0.15); adj(st, { en: 3 }); return ["郎党を連れて、都へ上りました。御所の門の前で、三年の寝ずの番が始まります。"]; } },
      { label: "病と称して、代わりの者を出す", desc: "賭けるもの：縁　仮病が主に知られれば、にらまれるかも（その場で）", apply: (st) => { st.wealth -= kfee(st, 1); if (R() < 0.35) { adj(st, { en: -6 }); return ["代わりの者を出しましたが、仮病は知られていました。主の館での席が、少し下座になりました。"]; } adj(st, { en: -1 }); return ["代わりの者を出しました。今のところ、何も言われていません。"]; } }
    ], src: "Wikipedia「大番役」（平安時代後期から、地方の武士に京の警護を命じた。平安時代には3年勤務で、地方の武士には負担が大きかった）" }) },
  // 経を書写して埋める（経塚。末法の世に備えて）
  { id: "kyozuka", when: (s) => s.age >= 30 && ((s.st === "so" && s.year >= 1007) || ((isNoble(s) || s.st === "kanjin") && s.year >= 1007) || ((s.st === "gozoku" || (s.st === "nomin" && s.flags.tato)) && s.year >= 1052 && s.wealth >= 4 * sc(s))), w: (s) => (s.year >= 1052 ? 1.5 : 0.8), build: (s) => ({ title: "経を埋める", lead: (s.year >= 1052 ? "末法の世に入ったと言われています。" : "あと何十年かで末法の世に入ると言われています。") + "経を写して銅の筒に納め、山の上の塚に埋めておけば、仏の教えが廃れたあとの世にも残るのだそうです。" + (s.year >= 1007 && s.year < 1030 ? "左大臣の藤原道長も、金峰山の山頂に経を埋めたと聞きました。" : ""), options: [
      { label: "経を写し、経筒に納めて埋める", desc: "賭けるもの：財 " + fmtW(kfee(s, 1.5, 0.1)) + "・写経の年月　徳↑↑（来世のための賭け）", apply: (st) => { st.wealth -= kfee(st, 1.5, 0.1); adj(st, { toku: 7, hp: -2 }); return ["一年かけて『法華経』八巻を写し、銅の経筒に納めて、山の上の塚に埋めました。いつか誰かが掘り出すかもしれません。そのときまで、教えが残っていますように。"]; } },
      { label: "写経だけして、寺に納める", desc: "財↓少し 徳↑", apply: (st) => { st.wealth -= kfee(st, 0.3); adj(st, { toku: 3 }); return ["写した経を、寺に納めました。"]; } },
      { label: "見送る", desc: "何も賭けない", apply: () => ["見送りました。末法の世でも、明日の飯は炊かねばなりません。"] }
    ], src: "Wikipedia「経塚」（1052年に末法の世が訪れるという末法思想の影響で成立した。寛弘4年＝1007年に藤原道長が金峰山山頂に造営した経塚が著名。12世紀が盛期）" }) },
  // 一座で遠国へ下る（傀儡子・遊女）
  { id: "kugutsu", again: 5, when: (s) => s.st === "kugutsu" && s.age >= 17 && s.age <= 50, w: 2, build: (s) => ({ title: "遠国への旅", lead: "一座の長が、" + pick(["東国の国府", "西国の国府", "陸奥へ下る受領の一行"]) + "の宴に呼ばれたと言っています。遠い道のりですが、受領の宴は祝儀が厚いと評判です。" + (s.flags.settled === 1 ? "宿に落ち着いた身には、久しぶりの旅になります。" : ""), options: [
      { label: "一座とともに遠国へ下る", desc: "賭けるもの：体・身の安全　祝儀が厚ければ財↑ 縁↑。道中の盗賊や病も（その場で）", apply: (st) => { adj(st, { hp: -4 }); addRisk(st, 0.02, "遠国への旅の途中で", "山道で日が暮れ、そのまま夜が明けませんでした。"); if (R() < 0.6) { const g = 1.5 * sc(st); st.wealth += g; adj(st, { en: 4 }); return ["遠国まで下り、受領の宴で歌い舞いました。祝儀は、思った以上でした（財 +" + fmtW(g) + "）。"]; } adj(st, { en: 1 }); return ["遠国まで下りましたが、受領は宴の前に都へ呼び戻されていました。祝儀は、帰りの食い扶持で消えました。"]; } },
      { label: "宿に残る", desc: "何も賭けない", apply: () => ["宿に残りました。一座のいない宿は、静かです。"] }
    ], src: "大江匡房『傀儡子記』（1087年。傀儡子は定住せず諸国を流れ歩き、歌や芸で暮らした）／Wikipedia「傀儡子」" }) },
  // 河原の亡骸を集めて弔う（疫病・飢えの年の僧・聖）
  { id: "kawara", again: 4, when: (s) => s.st === "so" && s.age >= 18 && s.age <= 65 && (yearTags(s).has("epidemic") || yearTags(s).has("famine") || s.flags.badY === s.year - 1), w: 3, build: (s) => ({ title: "河原の亡骸", lead: (yearTags(s).has("epidemic") ? "疫病で死んだ人々の亡骸が、" : "飢えて死んだ人々の亡骸が、") + "河原や道ばたに置かれたままになっています。弔う者は、誰もいません。触れれば穢れに触れることになり、病をもらうかもしれません。", options: [
      { label: "亡骸を集めて火葬し、念仏で弔う", desc: "賭けるもの：体・身の安全（病・穢れ）　徳↑↑ 縁↑", apply: (st) => { adj(st, { toku: 6, en: 3, hp: -3 }); addRisk(st, 0.02, "亡骸を弔ううちにうつった病", "最後に弔った亡骸の名も、知らないままでした。"); return ["亡骸を一つずつ集めて、火葬し、念仏を唱えました。煙が消えるまで、そばを離れませんでした。"]; } },
      { label: "寺にこもって、経を読む", desc: "何も賭けない", apply: (st) => { adj(st, { toku: 1 }); return ["寺にこもって、亡き人々のために経を読みました。河原には、行きませんでした。"]; } }
    ], src: "Wikipedia「空也」（巡遊の途中、うち捨てられたままの屍を見つけては、これを集めて火葬を行った）" }) },
  // 娘を宮仕えに出すか（受領層の娘が女房として出仕した時代）
  { id: "miyazukae", when: (s) => (s.st === "kanjin" || s.st === "kizoku") && s.year >= 950 && s.age >= 28 && !!kidAged(s, 12, 18, "f"), build: (s) => {
    const c = kidAged(s, 12, 18, "f"), i = s.children.indexOf(c), nm = childName(c, s.year), fee = kfee(s, 2, 0.08);
    return { title: "娘の宮仕え", lead: "「" + nm + "」に、宮仕えの口がかかりました。仕える先は、后の御殿です。ただ、娘を宮仕えに出すのは軽々しいことだと言う人も、まだいます。装束の支度には、かなりの財がかかります。", options: [
      { label: "装束を整えて、宮仕えに出す", desc: "賭けるもの：財 " + fmtW(fee) + "　娘が引き立てられれば家の縁↑。噂の種になることも（数年後）", apply: (st) => { st.wealth -= fee; st.flags.kkKid = i; c.out = 1; adj(st, { en: 2 }); return ["「" + nm + "」を宮仕えに出しました。出仕の朝、娘は一度も振り返りませんでした。"]; } },
      { label: "家に置いて、よい婿を待つ", desc: "何も賭けない", apply: (st) => { return ["家に置くことにしました。文を届けに来る者は、今のところいません。"]; } }
    ], src: "Wikipedia「女房」（平安中期以降、受領階級などの中級貴族の娘が出仕することが多かった。宮仕えを不名誉とする風潮も残っていた）" };
  } },
  // 八幡太郎（源義家）に田を寄進して家人となる（後三年合戦の前後〜1091年の禁令）
  { id: "yoshiie", when: (s) => s.year >= 1063 && s.year <= 1090 && ["togoku", "michinoku"].includes(s.region) && s.age >= 20 && s.age <= 60 && (s.st === "gozoku" || (s.st === "bushi" && !s.flags.rodo) || (s.st === "nomin" && s.flags.tato)), w: 3, build: (s) => ({ title: "八幡太郎への寄進", lead: "前九年の戦で名を上げた源義家（八幡太郎）のもとへ、田を寄進して家人になる者が東国で増えています。強い後ろ盾ができれば、国司の取り立ても手加減されるかもしれません。", options: [
      { label: "田を寄進して、義家の家人になる", desc: "賭けるもの：財 " + fmtW(kfee(s, 0.6, 0.1)) + "（田の実りの一部）　縁↑・強い後ろ盾。ただ、朝廷がどう出るかは分からない", apply: (st) => { st.wealth -= kfee(st, 0.6, 0.1); adj(st, { en: 5 }); st.flags.guard = Math.max(st.flags.guard || 0, 4); st.flags.kkYoshiie = 1; return ["田を寄進して、義家の家人になりました。国司の使いが、少し丁寧になりました。"]; } },
      { label: "寄進はしない", desc: "何も賭けない", apply: () => ["寄進はしないことにしました。隣の館の主は、もう寄進したそうです。"] }
    ], src: "Wikipedia「源義家」（前九年・後三年の役ののち、人々から土地を寄進されるようになった。寛治5年＝1091年6月、朝廷は諸国の人々が義家に田畠を寄進することを禁じた）" }) }
];
// 数年に一度：その年ほかに分岐がなければ、賭けどころを出す（同じ話は一生に一度。again があれば、その年数をあけて再び）
function kakeFor(s) {
  const a = s.age, f = s.flags;
  if (a < 17 || s.st === "genin" || (f.kakeAt != null && f.kakeAt > a - 2) || s.flags.exile > 0) return null;
  const pool = KAKE.filter(k => (f["kk_" + k.id] == null || (k.again && a - f["kk_" + k.id] >= k.again)) && !blocked(k, yearTags(s)) && k.when(s));
  if (!pool.length || R() >= 0.9) return null;
  const k = wpick(pool.map(x => ({ w: typeof x.w === "function" ? x.w(s) : (x.w || 1), x }))).x;
  f.kakeAt = a; f["kk_" + k.id] = a; f.kakeN = (f.kakeN || 0) + 1;
  return Object.assign({ kind: "kake", evId: "kk_" + k.id }, k.build(s));
}

/* ---------------- 親と祖父母 ---------------- */
// 庶民の戸籍の一つの戸には、母・庶母・姑などが同籍する例がある（同居していたかは議論がある）。
// 貴族は婿取りが多く、子は母方の家で育ち、外祖父（母方の祖父）が大きな後ろ盾になった。
function kinAliveP(age) { return age < 45 ? 0.8 : age < 55 ? 0.6 : age < 65 ? 0.38 : age < 75 ? 0.16 : 0.04; }
function makeKin(s) {
  const st = s.st, noble = isNoble(s) || st === "kanjin";
  const fa = Math.round(rnd(noble ? 22 : 19, noble ? 45 : 40)), ma = Math.round(rnd(15, Math.min(fa, 34)));
  const nmF = st === "kouzoku" ? { call: "帝" } : adultNm(st, "m", s.year - fa, s.region, { uji: s.nm && s.nm.uji, tsuji: s.nm && s.nm.tsuji });
  if (s.nm && s.nm.uji && nmF.uji !== undefined && st !== "kouzoku") nmF.uji = s.nm.uji;
  const momSt = st === "kouzoku" ? "kugyo" : st;
  const nmM = adultNm(momSt, "f", s.year - ma, s.region, {});
  const kin = [
    { rel: "父", sex: "m", age: fa, alive: true, nm: nmF, st },
    { rel: "母", sex: "f", age: ma, alive: true, nm: nmM, st: momSt }
  ];
  // 祖父母（父方・母方）
  [["父方", fa, nmF], ["母方", ma, nmM]].forEach(([side, pa, pnm]) => {
    ["m", "f"].forEach(sx => {
      const ga = pa + Math.round(rnd(17, 30));
      if (R() < kinAliveP(ga)) kin.push({ rel: (sx === "m" ? "祖父" : "祖母"), side, sex: sx, age: ga, alive: true, st: side === "父方" ? st : momSt,
        nm: st === "kouzoku" && side === "父方" ? { call: sx === "m" ? "上皇" : "皇太后" } : adultNm(side === "父方" ? st : momSt, sx, s.year - ga, s.region, sx === "m" ? { uji: side === "父方" ? pnm.uji : pnm.uji } : {}) });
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
  const home = s.st === s.birthStatus && s.region === s.birthRegion && !["so", "eji", "furo", "genin"].includes(s.st);
  return s.kin.filter(k => {
    if (!k.alive) return false;
    if (s.age < 15) return noble ? (k.rel === "父" || k.rel === "母" || k.side === "母方") : (k.rel === "父" || k.rel === "母" || k.side === "父方");
    if (!home) return false;
    if (noble) return s.sex === "f" && (k.rel === "父" || k.rel === "母"); // 婿取り：娘は親の家に残る
    return k.rel === "父" || k.rel === "母" || (k.side === "父方");
  });
}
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
        } else if (k.rel === "父" && s.st !== "genin" && s.st !== "so" && awayFromKin(s)) {
          log(s, "故郷の田と家は、" + (R() < 0.5 ? "兄弟" : "親類") + "が継ぎました。遠く離れて暮らすあなたには、知らせが届いただけです。", "n");
        } else if (k.rel === "父" && s.st !== "genin" && s.st !== "so") {
          // 娘も処分状で譲られた。平安後期からは娘への譲与が減っていく（Wikipedia「一期分」）
          const late = s.year >= 1150, daughter = s.sex === "f";
          const gain = Math.max(0.5, sc(s) * rnd(1, 4) * (daughter && late ? 0.5 : 1));
          s.wealth += gain;
          const upper = isNoble(s) || s.st === "gozoku" || s.st === "kanjin";
          if (daughter && upper) log(s, late ? "父は処分状で、あなたにも家財と田を分けていました。ただ、兄弟たちよりは少なめでした。娘への譲りは、だんだん減っていく時代です。" : "父は処分状で、息子たちと同じように、あなたにも家財と田を分けていました。娘も譲られるのが当たり前の時代です。", "n", "Wikipedia「譲状」「一期分」（古くは後家や女子にも所領が分けられ、のちにそれがなくなっていく）");
          else if (upper) log(s, "父は処分状（譲状）を書き残していました。家財と田の一部を受け継ぎました。", "n", "Wikipedia「譲状」（10世紀初頭から作成された財産譲渡の証文）");
          else log(s, "父の田と家財を受け継ぎました。", "n");
        } else if (k.rel === "母" && s.st !== "genin" && s.st !== "so" && !awayFromKin(s) && (isNoble(s) || s.st === "gozoku" || s.st === "kanjin")) {
          const gain = Math.max(0.3, sc(s) * rnd(0.5, 2));
          s.wealth += gain;
          log(s, "母も、自分の名義の田と家財を処分状で分けていました。" + (s.sex === "f" ? "母の屋敷は、娘のあなたが受け継ぎました。" : "その一部を受け継ぎました。"), "n", "Wikipedia「八条院暲子内親王」（母の美福門院から所領を相続した例）");
        }
      }
      if (k.rel === "祖父" && k.side === "母方" && isNoble(s) && s.age < 20) { adj(s, { en: -6 }); log(s, "外祖父は、あなたのいちばんの後ろ盾でした。", "bad", "Wikipedia「外戚」"); }
    }
  }
}
// 子ども時代と、年老いた親にまつわる出来事
const KIN_EVENTS = [
  { p: 1, when: (s) => s.age === 0 && (isNoble(s)), src: "『紫式部日記』寛弘5年11月1日条（敦成親王の五十日の祝い）ほか", fx: (s) => {
    const g = s.kin.find(k => k.rel === "祖父" && k.side === "母方" && k.alive);
    log(s, "生まれて五十日目の祝い（五十日の祝い）。" + (g ? "外祖父の「" + kinName(g) + "」" : "父") + "が、重湯に溶かした餅を口に含ませてくれました。", "good");
  } },
  { p: 0.45, once: "hakama", when: (s) => s.age >= 2 && s.age <= 6 && isNoble(s), src: "Wikipedia「袴着」（平安貴族の間で、男女の別なく3〜7歳で行われた）", fx: (s) => { adj(s, { en: 2 }); log(s, "袴着の儀が行われ、初めて袴を着けました。家の者がみな集まり、成長を祝ってくれました。", "good"); } },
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
  { p: 0.08, when: (s) => s.age >= 5 && s.age < 15 && isRural(s) && kinOf(s, "母"), src: "賦役令（調は布などで納める）", fx: (s) => log(s, "母の「" + kinName(kinOf(s, "母")) + "」が、夜遅くまで麻の糸を紡いでいました。調に納める布になります。", "n") },
  { p: 0.06, when: (s) => s.age >= 6 && s.age < 15 && isNoble(s) && s.kin.some(k => k.rel === "祖父" && k.side === "母方" && k.alive), src: "Wikipedia「外戚」", fx: (s) => { adj(s, { en: 2 }); log(s, "外祖父の屋敷で育てられています。外祖父は、あなたの行く末を何かと気にかけてくれます。", "good"); } }
];
const STORIES = [
  { id: "kitsune", t: "昔話を聞かせてくれました。狐が女に化けて人の妻になり、正体がばれても夫に「来て寝よ」と言われた話です。", src: "『日本霊異記』上巻第2縁" },
  { id: "urashima", t: "昔話を聞かせてくれました。釣りに出た浦嶋子が、捕らえた大亀が女に化けたのを妻とし、海のかなたの蓬萊山（とこよのくに）へ渡った話です。", src: "『日本書紀』雄略紀22年7月条（浦嶋子）" },
  { id: "taketori", from: 900, t: "竹の中から見つかった、かぐや姫の物語を聞かせてくれました。", src: "『竹取物語』（9世紀後半〜10世紀前半の成立。『源氏物語』絵合巻は「物語の出で来はじめの祖」と呼ぶ）" }
];
function storyFor(s, g) { return STORIES.find(x => !(g.told || []).includes(x.id) && (!x.from || s.year >= x.from)); }
function oldStory(s) {
  const g = s.kin && s.kin.find(k => k.rel === "祖父" && k.alive); if (!g) return null;
  const from = s.year - g.age + 15, to = s.year - 1;
  const c = HIST.filter(h => {
    const y = Array.isArray(h.y) ? h.y[0] : h.y;
    return y >= from && y <= to && (!h.reg || h.reg.includes(s.region)) && !h.when && /（[^）]*(乱|変|地震|噴火|飢饉|大火|合戦|入寇|疫|津波)[^）]*）/.test(h.t || "");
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
function awayFromKin(s) {
  if (s.region !== s.birthRegion) return true;
  if (["eji", "furo"].includes(s.st)) return true;
  if (s.st === "kugutsu" && s.birthStatus !== "kugutsu") return true;
  if (s.flags.exile > 0 || s.flags.furoKyo || s.flags.shicho > 0) return true;
  return false;
}
// 年老いた親の看病（分岐点）
// 弔い：身分と住む場所で葬り方が違う。京には鳥辺野・化野・蓮台野の三大葬地があった
function chFuneral(s, f) {
  const k = sc(s), kyo = s.region === "kyo", noble = isNoble(s) || s.st === "kanjin" || s.st === "gozoku";
  const o = [];
  if (s.st === "so") o.push({ label: "自ら経を読んで弔う", desc: "徳↑↑", apply: (st) => { adj(st, { toku: 5 }); return ["自ら枕経を読み、" + f.who + "を弔いました。"]; } });
  if (noble) {
    o.push({ label: kyo ? "鳥辺野で荼毘に付し、四十九日の法要を営む" : "荼毘に付し、僧を招いて法要を営む", desc: "財↓↓ 徳↑ 縁↑", apply: (st) => { adj(st, { w: -3 * k, toku: 6, en: 3 }); return [kyo ? f.who + "を鳥辺野で荼毘に付しました。煙が東山にたなびきました。藤原道長も、この野で荼毘に付されたといいます。" : f.who + "を荼毘に付し、僧を招いて法要を営みました。"]; }, src: kyo ? "Wikipedia「鳥辺野」（京の三大葬地のひとつ。道長もこの地で荼毘に付されたという）／「火葬」（火葬は天皇・貴族・地方豪族など上層から広まった）" : "Wikipedia「火葬」（火葬は天皇・貴族・地方豪族など上層から広まった）" });
    o.push({ label: "簡素に土に葬る", desc: "財↓ 縁↓", apply: (st) => { adj(st, { w: -0.8 * k, en: -2 }); return [f.who + "を簡素に土に葬りました。家の格に見合わないと、陰で言われました。"]; } });
  } else if (s.st === "genin") {
    o.push({ label: "主人の言うとおり、村の外れに葬る", desc: "何も選べない", apply: () => [f.who + "は、主人の言いつけで、村の外れに葬られました。弔いの日も、仕事は休めませんでした。"] });
  } else if (kyo) {
    o.push({ label: "鳥辺野に葬る", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -0.8, toku: 2 }); return [f.who + "を、鳥辺野の土に葬りました。"]; }, src: "Wikipedia「鳥辺野」（京の三大葬地）" });
    o.push({ label: "化野に送る", desc: "費えはかからない", apply: () => [f.who + "を、化野へ送りました。化野は、亡骸を野に置いて弔う風葬の地です。"], src: "Wikipedia「化野」（かつては風葬の地。京の三大葬地のひとつ）" });
    o.push({ label: "鴨川の河原に置いてくる", desc: "費えはかからない 徳↓", apply: (st) => { adj(st, { toku: -3 }); return [f.who + "を、鴨川の河原に置いてきました。この街では、珍しいことではありません。"]; }, src: "『続日本後紀』承和9年10月条（鴨河原などの髑髏五千五百余を焼き葬らせた）" });
  } else {
    o.push({ label: "僧を呼んで弔い、土に葬る", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -0.8, toku: 3 }); return ["旅の僧を呼んで経を読んでもらい、" + f.who + "を土に葬りました。"]; }, src: "Wikipedia「火葬」（貴族や僧などに火葬が広まった後も、庶民には土葬が主流だった）" });
    o.push({ label: "村の墓地に葬る", desc: "財↓ わずか", apply: (st) => { adj(st, { w: -0.2 }); return [f.who + "を、村はずれの墓地に葬りました。"]; } });
  }
  return branch(s, "弔い", f.who + "を、どう弔いますか。", o);
}
function chKinCare(s, k) {
  const k1 = kinLabel(k);
  if (awayFromKin(s)) {
    const tied = s.st === "eji" || s.flags.shicho > 0;
    return branch(s, "故郷からの知らせ", "故郷から、" + k1 + "が病に伏せっているという知らせが届きました。数えで" + (k.age + 1) + "。" + (kuniOf(s) && !kuniOf(s).near ? "故郷の" + kuniOf(s).n + "までは、下りでも" + kanjiNum(kuniOf(s).dn) + "日かかります。" : "故郷までは、何日もかかります。"), [
      ...(tied ? [] : [{ label: "故郷へ帰って看病する", desc: "財↓ 体↓ 徳↑ 道中は危うい", apply: (st) => { adj(st, { w: -Math.max(0.5, 1 * sc(st)), hp: -3, toku: 5, en: 1 }); addRisk(st, 0.015, "看病に帰る道中で", "急ぐ旅でした。"); k.cared = 1; if (st.st === "furo" && R() < 0.4) { adj(st, { en: -3 }); return ["故郷へ帰り、看病しました。村の者に見とがめられ、浮浪人だと国府に知らされそうになりました。"]; } return ["何日も歩いて故郷へ帰り、看病しました。"]; } }]),
      { label: "米や布を故郷へ送る", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -Math.max(0.3, 0.6 * sc(st)), toku: 2 }); return ["故郷へ向かう人に、米と布を託しました。届いたかどうかは、分かりません。"]; } },
      { label: "帰れない", desc: "徳↓", apply: (st) => { adj(st, { toku: -1 }); return [tied ? "務めの途中で、都を離れることは許されません。" : "帰れませんでした。遠い空の下で、無事を祈るだけです。"]; } }
    ]);
  }
  return branch(s, "老いた親", k1 + "が病に伏せっています。数えで" + (k.age + 1) + "。", [
    { label: "そばで看病する", desc: "体↓ 徳↑ 縁↑", apply: (st) => { adj(st, { hp: -3, toku: 4, en: 2 }); k.cared = 1; return ["つきっきりで看病しました。"]; } },
    { label: "僧を呼んで祈祷してもらう", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -Math.max(0.5, 1 * sc(st)), toku: 2 }); return ["僧を呼んで、祈祷してもらいました。"]; } },
    (isNoble(s) || s.st === "kanjin")
      ? { label: s.sex === "m" && isOfficial(s) ? "いつもどおり出仕する" : "いつもどおり過ごす", desc: "徳↓", apply: (st) => { adj(st, { toku: -2 }); return ["看病は、家の者たちに任せました。"]; } }
      : { label: "いつもどおり働く", desc: "徳↓", apply: (st) => { adj(st, { toku: -2 }); return ["いつもどおり働きました。誰かが働かなければ、皆が飢えます。"]; } }
  ]);
}

/* ---------------- 財が膨らむほど重くなる出費と、狙われる損（釣り合いの調整） ---------------- */
// 豊かになった人の雪だるまを止める。財が「身分の規模×T」を超えた分に、毎年の割合で掛かる（見栄・付き合い・一族や家来の扶養・寄進の圧力）
const DRAIN_T = { kouzoku: 28, kugyo: 28, kizoku: 20, kanjin: 15, gozoku: 12, bushi: 12, so: 8 };
const SRC_KEISHI = "Wikipedia「家司」（摂関期には家政機関として別当・家令・知家事・案主・侍・書吏などが置かれ、政所・侍所・文殿・納殿などの実務機関が置かれた）";
function drainText(s) {
  if (isNoble(s) || s.st === "kanjin") return pick([
    ["家司や侍、女房、牛飼童たちへの扶持と、季節ごとの禄。家が大きくなるほど、出ていく財も増えます。", SRC_KEISHI],
    ["一門の者が、次々に無心に来ます。富んだ者が一門を養うのは、当たり前のこととされています。"],
    ["寺の別当から、堂の修理への寄進を頼まれました。この家の格で断れば、噂になります。"],
    ["装束、牛車、宴の引き出物。見栄の張り合いは、富むほど高くつきます。"]]);
  if (s.st === "gozoku" || s.st === "bushi") return pick([
    ["郎党や下人の食い扶持に、国司の館への季節の付け届け。家が大きくなるほど、出ていくものも増えます。"],
    ["頼ってきた一族や百姓の面倒も見なければなりません。富豪の輩とは、そういうものです。"],
    ["国の祭りと寺の造営に、蔵のある家は多めに出すよう言われました。"]]);
  if (s.st === "so") return pick([["寺の付き合いと、弟子たちの養い。徳を積むにも、財がかかります。"], ["堂の修理の勧進に、真っ先に名を書かされました。"]]);
  if (s.st === "kugutsu") return pick([["一座の者たちの食い扶持も、名の知れた者が持つものです。"], ["宿の長者や国司の郎党への付け届けを欠かせば、次から呼ばれません。"]]);
  return pick([["蔵があると知れると、親類が次々に無心に来ます。断れば、ここにはいられません。"], ["祭りと寺の勧進に、蓄えのある家は多めに出すよう言われます。"], ["貸した米の何割かは、返ってこないものと思うしかありません。"]]);
}
function wealthDrain(s) {
  if (s.age < 15 || s.st === "genin" || !s.alive) return;
  // 生まれた家の蓄えの1.4倍までは掛からない（生まれた時点の暮らしの感触は変えない）
  // 出家した人は、生まれた家の格で見る
  const k = sc(s), home = STATUS[s.birthStatus] || STATUS.nomin, b = s.tier ? home.w0 * (s.tier.wMul || 1) * 1.4 : 0;
  const T = Math.max((DRAIN_T[s.st] || 9) * k, b, s.st === "so" ? (DRAIN_T[s.birthStatus] || 8) * (home.sc || 1) : 0), W = s.wealth + (s.loans || 0) * 0.5;
  if (W <= T) return;
  // 超えた分が大きいほど、割合も上がる（2倍で7%、3倍で11%ほど）
  const cut = Math.min(s.wealth, (W - T) * clamp(0.025 + 0.035 * (W / T - 1), 0.025, 0.2));
  if (!(cut > 0)) return;
  s.wealth -= cut;
  const f = s.flags; f.drainSum = (f.drainSum || 0) + cut;
  if (f.drainSum >= 3 * Math.max(k, T / 12) && (f.drainLogY == null || f.drainLogY <= s.year - 4) && R() < 0.35) {
    const d = drainText(s); f.drainLogY = s.year;
    log(s, d[0] + "（この" + (f.drainFrom != null ? kanjiNum(Math.min(9, Math.max(1, s.year - f.drainFrom))) + "年" : "数年") + "で、財 " + fmtW(f.drainSum) + " が消えました）", "bad", d[1]);
    f.drainSum = 0; f.drainFrom = s.year;
  } else if (f.drainFrom == null) f.drainFrom = s.year;
}
// 群盗・強盗：富んだ家ほど狙われる
const SRC_GUNTO = "Wikipedia「僦馬の党」（坂東で運送を請け負った武装集団。群盗行為を行い、畿内にも現れ、平安京の貴族邸内に及んだ。899年に足柄峠・碓氷峠に関が置かれた）";
function richLoss(s) {
  const f = s.flags;
  // 後日談：盗まれた品の一部が見つかることもある
  if (f.guntoAt != null && s.age - f.guntoAt >= 2 && s.age - f.guntoAt <= 8 && R() < 0.12) {
    const back = Math.round(f.guntoLoss * 0.2 * 10) / 10; s.wealth += back; f.guntoAt = null;
    log(s, agoText(s.age - f.guntoAgeShown) + "に盗まれた絹の一部が、市で売られているのを" + (s.region === "kyo" ? "検非違使の放免" : "国府の役人") + "が見つけました。戻ってきたのは、ほんの一部です（財 +" + fmtW(back) + "）。", "n", s.region === "kyo" ? "Wikipedia「検非違使」（『今昔物語集』巻29には、放免が強盗となった話もある）" : undefined);
  } else if (f.guntoAt != null && s.age - f.guntoAt > 8) f.guntoAt = null;
  if (s.age < 15 || s.st === "genin" || s.st === "so" || !s.alive || s.year < 850) return;
  const k = sc(s), r = s.wealth / Math.max(1, k);
  if (r < 15) return;
  const p = Math.min(0.045, 0.008 + r * 0.0004) * (s.flags.guard > 0 ? 0.6 : 1);
  if (R() >= p) return;
  const loss = Math.round(s.wealth * rnd(0.12, 0.3) * 10) / 10;
  s.wealth -= loss; f.guntoAt = s.age; f.guntoAgeShown = s.age; f.guntoLoss = loss;
  const kyo = s.region === "kyo" || s.region === "kinai";
  if (kyo && s.year >= 980 && s.year <= 988) { log(s, "夜更け、強盗の一団が門を破って押し入り、蔵の絹と米を運び出していきました（財 −" + fmtW(loss) + "）。都を騒がせている強盗の頭は、れっきとした五位の貴族だという噂です。", "bad", "Wikipedia「藤原保輔」（従五位下・右京亮。「強盗の張本、本朝第一の武略、追討の宣旨を蒙ること十五度」。988年に捕らえられ獄中で没した）"); return; }
  if (s.region === "togoku" && s.year >= 880 && s.year < 950) { log(s, "馬と荷を奪う群盗の一団に、蔵と厩を襲われました（財 −" + fmtW(loss) + "）。坂東では、運送を請け負う者たちが、そのまま盗賊にもなります。", "bad", SRC_GUNTO); return; }
  log(s, (kyo ? "夜更け、群盗が門を破って押し入り、蔵の中のものを運び出していきました" : "盗賊の一団に蔵を破られました") + "（財 −" + fmtW(loss) + "）。蓄えのある家ほど、狙われます。", "bad", kyo && s.year >= 880 ? SRC_GUNTO : undefined);
}
// 荘園整理令：寄進して立てた荘園や、券契のはっきりしない荘園が停止される
const SEIRI = { 985: "永観", 1045: "寛徳", 1069: "延久", 1099: "康和", 1156: "保元" };
function shoenSeiri(s) {
  const nm = SEIRI[s.year];
  if (!nm || s.age < 15 || s.flags["seiri" + s.year]) return;
  const f = s.flags;
  const holder = ((f.kishin || f.shokan) && (s.st === "gozoku" || s.st === "bushi")) || ((s.st === "kugyo" || s.st === "kouzoku") && s.wealth > 0) || (s.st === "kizoku" && s.wealth > 25 * sc(s)) || (s.st === "so" && f.sogo);
  if (!holder) return;
  f["seiri" + s.year] = 1;
  const strong = s.year === 1069 ? 1.4 : 1;
  if (s.year !== 1069) log(s, "朝廷が、" + nm + "の荘園整理令を出しました。証文のはっきりしない荘園は、停止されます。", "hist", SRC_SEIRI);
  if ((f.kishin || f.shokan) && (s.st === "gozoku" || s.st === "bushi") && R() < 0.3 * strong) {
    const loss = Math.max(0, s.wealth) * 0.15; s.wealth -= loss; f.kishin = 0;
    if (f.shokan && R() < 0.5) { f.shokan = 0; downLog(s, "寄進して立てた荘園が整理令で停止され、国衙領に戻されました。下司（荘官）の職も、なくなりました（財 −" + fmtW(loss) + "）。", SRC_SEIRI); }
    else log(s, "寄進して立てた荘園が整理令で停止され、国衙領に戻されました。これからは、また国司の取り立てを受けます（財 −" + fmtW(loss) + "）。", "bad", SRC_SEIRI);
    return;
  }
  if (s.st !== "gozoku" && s.st !== "bushi" && R() < 0.45 * strong) {
    const loss = Math.max(0, s.wealth) * rnd(0.06, 0.12); s.wealth -= loss;
    log(s, (s.st === "so" ? "寺" : "家") + "の荘園のうち、券契のはっきりしない何か所かが停止されました（財 −" + fmtW(loss) + "）。", "bad", SRC_SEIRI);
  }
}
// 財が多い年の、ほかの段からの転落（店が焼ける・役を解かれる・館を焼かれる）。段が高いほど起きやすい
function ladderFall(s) {
  const f = s.flags;
  if (s.age < 18 || !s.alive || (f.fallAt2 != null && f.fallAt2 > s.age - 5)) return;
  const go = (p) => { if (R() < p) { f.fallAt2 = s.age; return true; } return false; };
  if (s.st === "kyomin" && f.shop && go(0.012)) { f.shop = 0; s.wealth -= Math.max(0, s.wealth) * 0.3; downLog(s, "近くから出た火が市の一角をなめ、あなたの店も焼けました。店を建て直す元手は、もうありません。平安京は、よく燃える街です。", "『日本紀略』ほか（京中の火事の記事）"); return; }
  if (s.st === "kyomin" && f.hotone && go(0.01)) { f.hotone = 0; adj(s, { en: -6 }); downLog(s, "保の中のもめごとの裁きが恨みを買い、保刀禰を降りることになりました。"); return; }
  if (s.st === "gozoku" && f.zaichoG && go(0.012)) { f.zaichoG = 0; adj(s, { en: -6 }); downLog(s, "新しく来た国司とそりが合わず、在庁官人の列から外されました。国司は、自分の郎等を目代に据えています。", "Wikipedia「受領」（受領は任国へ私的な従者を連れて行き、目代として国務を任せた）"); return; }
  if (s.st === "gozoku" && f.gunjiN && go(0.01)) { f.gunjiN = 0; adj(s, { en: -6 }); downLog(s, "国司の取り立てを百姓の側に立って拒んだのがたたり、郡司の職を解かれました。"); return; }
  if (s.st === "gozoku" && f.shokan && go(0.008)) { f.shokan = 0; adj(s, { en: -5 }); downLog(s, "京の荘園領主が送り込んだ預所と年貢の取り分で争い、下司（荘官）の職を取り上げられました。"); return; }
  if (s.st === "bushi" && f.oryoshi && go(0.015)) { f.oryoshi = 0; f.oryoshiNo = 1; adj(s, { en: -6 }); downLog(s, "新しい国司が自分の郎等を押領使に据え、あなたは任を解かれました。"); return; }
  if (s.st === "bushi" && f.yakata && !f.oryoshi && go(0.01)) { f.yakata = 0; f.zaicho = 0; s.wealth -= Math.max(0, s.wealth) * 0.3; adj(s, { hp: -4 }); downLog(s, "夜討ちにあい、館を焼かれました。郎党の多くは、そのまま去っていきました。もう一度、兵の一人からやり直しです。", "『今昔物語集』巻25（兵どもの夜討ちの話）"); return; }
  if (s.st === "kugutsu" && f.chosha && go(0.01)) { f.chosha = 0; s.wealth -= Math.max(0, s.wealth) * 0.3; downLog(s, "宿の家が火を出して焼けました。旅人を泊める家を建て直す元手はなく、長者の名だけが残りました。"); return; }
  if (s.st === "fushu" && f.ifucho && go(0.01)) { f.ifucho = 0; adj(s, { en: -5 }); downLog(s, "新しい国司に疎まれ、夷俘長を外されました。"); return; }
  if (s.st === "gyomin" && f.jinin && go(0.006)) { f.jinin = 0; adj(s, { en: -4 }); downLog(s, "御厨の神人の座を、浦の有力者の縁者に奪われました。"); return; }
  if (s.st === "so" && f.sogo && go(0.006)) { f.sogo--; adj(s, { en: -5 }); downLog(s, "僧綱の席をめぐる争いに敗れ、" + (f.sogo ? SOGO[f.sogo] + "に退きました。" : "僧綱の座を辞すことになりました。"), "Wikipedia「僧綱」"); return; }
}

/* ---------------- 1年の処理 ---------------- */
/* ---------------- 家計（世帯）と、財を元手にした稼ぎ ---------------- */
// 庶民は「働き手×1人あたりの稼ぎ − 食べる口」で収支を出す。幼い子が多い時期は赤字になりやすい
function household(s) {
  const home = s.children.filter(c => c.alive && !c.out && s.year - c.y >= 0);
  const spouse = s.married && s.spouseAlive && s.st !== "so" && s.st !== "eji";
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
  // 貴族は婿取り（妻方で子を育てる）が基本なので、子の養育費は母の側が多く負う
  if (isNoble(s)) extra = small * (s.sex === "f" ? 3 : 1.5);
  else if (s.st === "kanjin") extra = small * (s.sex === "f" ? 1.2 : 0.6);
  else if (s.st === "gozoku" || s.st === "bushi") extra = (spouse ? 1.5 : 0) + small * 0.8;
  return { workers, mouths, extra, size: 1 + (spouse ? 1 : 0) + home.length };
}
function investments(s, tags) {
  const bad = tags.has("famine") || tags.has("disaster") || tags.has("war");
  if (s.loans > 0) {
    s.wealth += s.loans * 0.2;
    if (R() < ((bad ? 0.35 : 0.12) + Math.min(0.15, s.loans / (60 * sc(s)))) * (1 - s.sai / 200)) {
      const loss = s.loans * rnd(0.2, 0.5); s.loans -= loss;
      log(s, bad ? "この年の災いで、稲を貸した家々が返せなくなりました。夜逃げした家もあります。" : "稲を貸した家が逃げ、貸した分の一部が戻りませんでした。", "bad");
    } else if (R() < 0.08) { adj(s, { en: -2 }); log(s, "利息の取り立てに回りました。隣人の目が、年々冷たくなっています。", "n"); }
  }
  if (s.flags.trade) {
    const t = s.flags.trade; s.flags.trade = 0;
    const back = t.amt * (bad ? rnd(0.2, 1.1) : rnd(0.4, 2.0));
    s.wealth += back;
    log(s, back >= t.amt ? t.ok + "（元手 " + fmtW(t.amt) + " 石 → " + fmtW(back) + " 石）" : t.ng + "（元手 " + fmtW(t.amt) + " 石 → " + fmtW(back) + " 石）", back >= t.amt ? "good" : "bad");
  }
  if (s.flags.guard > 0) s.flags.guard--;
  if (s.flags.shinbumi > 0) s.flags.shinbumi--;
}

// 才（知恵と技）が稼ぎに効く割合。職人・商い・田堵・在庁官人で大きい
function skillBonus(s) {
  if (isOfficial(s) || s.st === "genin" || s.st === "so") return 0;
  const e = (s.plan && s.plan.eff) || {};
  const craft = (s.plan && ["p_shoku", "b_zaicho", "p_kufu", "p_umi"].includes(s.plan.id)) || s.flags.tato || (s.tier && s.tier.id === "ichi" && s.st === s.birthStatus);
  return s.sai / (craft ? 160 : 450);
}
function helpFromKin(s) {
  if (s.age < 15 || isNoble(s) || s.st === "kanjin" || s.st === "so") return;
  const tags = s.ytags || new Set(), poor = s.wealth < 5;
  const who = s.st === "genin" ? "同じ屋敷の下人仲間" : pick(["親類", "近所の人", "昔なじみ", "同じ村の人"]);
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
function dailyViolence(s) {
  if (s.age < 15) return null;
  const e = (s.plan && s.plan.eff) || {};
  if (s.st === "bushi") {
    const p = (s.flags.rodo ? 0.016 : 0.012) * (e.war ? 0.75 : 1) * (s.flags.oryoshi ? 1.3 : 1) * (s.flags.goodHorse ? 0.85 : 1);
    return { p, k: "bushi" };
  }
  if (s.st === "eji") return { p: 0.014, k: "eji" };
  return null;
}
function hpMult(s) { return clamp(1.6 - s.hp / 80, 0.45, 1.8); }

function prepareYear(s) {
  const a = s.age, q = s.queue;
  let cc = null;
  s.branchThisYear = false;
  if (s.flags.risePending && s.st === "bushi") { q.push(chRisshin(s)); s.branchThisYear = true; }
  const m = s.sex === "m";
  // 元服・裳着
  if (a === 12 && (isNoble(s) || s.st === "kanjin") && !s.flags.genpuku) { q.push(chGenpuku(s)); s.branchThisYear = true; }
  // 庶民の一人前
  if (a === 15 && ["nomin", "gyomin"].includes(s.st) && !s.flags.coming) { q.push(chComing(s)); s.branchThisYear = true; }
  if (a === 14 && s.st === "gozoku" && !s.flags.coming) { q.push(chComingGozoku(s)); s.branchThisYear = true; }
  // 京の庶民・下人・俘囚・傀儡子（と、武士・浮浪人の家の子）の一人前：家業のほかの道（docs/ie.md 10）
  if (a === 14 && ["kyomin", "genin", "fushu", "kugutsu", "bushi", "furo"].includes(s.st) && !s.flags.coming) { q.push(chIchinin(s)); s.branchThisYear = true; }
  // 立場の段：次の段に届いていれば、取り立て・昇進の話が来る
  if (!s.branchThisYear) { const rb = riseBranch(s); if (rb) { q.push(rb); s.branchThisYear = true; } }
  // 政変
  for (const P of POLITICS) {
    if (P.y !== s.year || s.flags["pol_" + P.id] || !polAffected(s)) continue;
    if (polChoiceEligible(s)) { q.unshift(polChoice(s, P)); s.branchThisYear = true; }
    else if (s.age >= 6) polAuto(s, P);
  }
  // 斎王の卜定（未婚の内親王）
  if (s.st === "kouzoku" && s.sex === "f" && !s.married && !s.flags.saioDone && a >= 5 && a <= 20 && R() < 0.06) {
    s.flags.saioDone = 1;
    const ise = s.year < 810 || R() < 0.5;
    s.flags.saioKind = ise ? "ise" : "kamo"; s.flags.saio = 3 + Math.floor(R() * 12);
    adj(s, { toku: 8, en: 6 });
    log(s, ise ? "伊勢の斎宮に卜定されました。宮中の初斎院、嵯峨の野宮で潔斎したのち、群行して伊勢へ下ります。帝が替わるまで、都には戻れません。" : "賀茂の斎院に卜定されました。宮中の初斎院で二年潔斎し、三年目に紫野の斎院に入ります。帝が替わるまで、結婚はできません。", "good", ise ? "Wikipedia「斎宮」（未婚の内親王または女王から卜定。初斎院・野宮・群行）" : "Wikipedia「斎院」（810年、有智子内親王に始まる。初斎院で2年潔斎し、3年目に紫野の本院へ）");
  }
  // 平将門の乱（東国の豪族・武士）
  if (s.year === 939 && s.region === "togoku" && (s.st === "gozoku" || (s.st === "bushi" && !s.flags.rodo)) && a >= 16 && !s.flags.masakado && !s.branchThisYear) {
    s.flags.masakado = "asked";
    q.push(branch(s, "人生の分岐点 ― 平将門", "平将門が坂東の国府を次々に落とし、「新皇」を名乗りました。あなたの館にも、味方につけという使いが来ています。", [
      { label: "将門に従う", desc: "勝てば坂東の新しい世。負ければ…", apply: (st) => { st.flags.masakado = "join"; adj(st, { en: 4 }); return ["将門に従うことにしました。"]; } },
      { label: "平貞盛・藤原秀郷の側につく", desc: "朝廷の側。勝てば恩賞", apply: (st) => { st.flags.masakado = "gov"; adj(st, { en: 2 }); return ["貞盛と秀郷の側につくことにしました。"]; } },
      { label: "館に籠もって様子を見る", desc: "どちらからも恨まれるかも", apply: (st) => { st.flags.masakado = "none"; adj(st, { en: -2 }); return ["館に籠もって、様子を見ることにしました。"]; } }
    ], "Wikipedia「平将門の乱」（受領と地方富豪層の対立に介入したことから国衙と戦になり、新皇を称したが、わずか2か月で平貞盛・藤原秀郷らに滅ぼされた）"));
    s.branchThisYear = true;
  }
  // 俘囚の蜂起・元慶の乱・前九年合戦
  if (s.st === "fushu" && a >= 15 && !s.branchThisYear) { const b = fushuBranch(s); if (b) { q.push(b); s.branchThisYear = true; } }
  if (s.st === "bushi" && !s.branchThisYear && R() < fightP(s)) { q.push(chKassen(s)); s.branchThisYear = true; }
  if (["nomin", "gyomin"].includes(s.st) && a >= 15 && !s.branchThisYear) {
    const b = regionBranch(s);
    if (b) { q.push(b); s.branchThisYear = true; }
    else if (s.flags.badY === s.year - 1 && s.wealth < 2 * sc(s) && (s.flags.hungerAt || -99) <= a - 6 && R() < 0.5) { s.flags.hungerAt = a; q.push(chHunger(s)); s.branchThisYear = true; }
    else if (s.st === "nomin" && s.year >= 950 && s.year < 1150 && a >= 20 && !s.flags.kokushiAsked && R() < 0.1) { s.flags.kokushiAsked = 1; q.push(chKokushi(s)); s.branchThisYear = true; }
  }
  // 源平
  if (s.year === 1180 && a >= 15 && a < 60 && !s.flags.genpei && m && (s.st === "bushi" || s.st === "gozoku")) { q.push(chGenpei(s)); s.branchThisYear = true; }
  if (s.flags.funeral && a < 15) s.flags.funeral = null;
  if (!s.branchThisYear) {
    // 重病
    if (s.hp < 22 && s.st !== "so" && a >= 25 && !s.flags.sickAsked) { s.flags.sickAsked = 1; q.push(chSick(s)); s.branchThisYear = true; }
    // 借財
    else if (s.wealth < -4.5 && ["nomin", "gyomin", "kyomin"].includes(s.st) && a >= 15 && (s.flags.escAsked || 0) <= a - 5) { s.flags.escAsked = a; q.push(chEscape(s)); s.branchThisYear = true; }
    // 下人の逃亡
    else if (s.st === "genin" && a >= 14 && s.plan && s.plan.eff.escape && R() < s.plan.eff.escape) {
      q.push(branch(s, "人生の分岐点 ― 逃亡", "見張りが手薄な夜が来ました。今なら逃げられそうです。", [
        { label: "逃げる", desc: "成功すれば浮浪人。失敗すれば…", apply: (st) => {
          if (R() < 0.6) { st.st = "furo"; st.region = pick(["kinai", "togoku", "saigoku", "kyushu", "michinoku"].filter(r => r !== st.region)); return ["逃げ切りました。" + REGION[st.region] + "で、名前を変えて暮らし始めました。"]; }
          adj(st, { hp: -15 }); addRisk(st, 0.08, "逃亡に失敗して", "連れ戻され、ひどく打たれました。"); return ["捕まりました。"];
        } },
        { label: "やめておく", desc: "今夜は見送る", apply: () => ["やめておきました。明日も同じ朝が来ます。"] }
      ]));
      s.branchThisYear = true;
    }
    // 受領の重任
    else if (s.juryo === 1 && s.year >= 1000 && isOfficial(s) && R() < 0.6) { q.push(chChonin(s)); s.branchThisYear = true; }
    // 受領
    else if (isOfficial(s) && (s.birthStatus === "kizoku" || s.birthStatus === "kanjin") && !(s.flags.exile > 0) && s.rank >= 9 && s.rank <= 13 && s.juryo === 0 && a >= 28 && (s.flags.juryoAsked || -99) <= a - (s.flags.shinbumi > 0 ? 3 : 8) && R() < 0.12 + s.en / 500 + (s.flags.inshin ? 0.12 : 0) + (s.flags.shinbumi > 0 ? 0.25 : 0) + (s.flags.juryoHouse ? 0.08 : 0)) { s.flags.juryoAsked = a; q.push(chJuryo(s)); s.branchThisYear = true; }
    // 結婚
    else if ((!s.married || (!s.spouseAlive && s.flags.widowedAt != null && a - s.flags.widowedAt >= 1)) && s.st !== "so" && a >= (s.sex === "f" ? 13 : 15) && a <= (s.marriages > 0 ? 48 : 40) && !s.kokumo && R() < marryChance(s)) { q.push(chMarry(s)); s.branchThisYear = true; }
    // 老いた親の看病
    else if (a >= 18 && s.kin && R() < 0.06 && s.kin.some(k => k.alive && (k.rel === "父" || k.rel === "母") && k.age >= 50 && !k.cared)) { const k = s.kin.find(k => k.alive && (k.rel === "父" || k.rel === "母") && k.age >= 50 && !k.cared); k.cared = 1; q.push(chKinCare(s, k)); s.branchThisYear = true; }
    // 弔い
    else if (s.flags.funeral && a >= 15) { const f = s.flags.funeral; s.flags.funeral = null; q.push(chFuneral(s, f)); s.branchThisYear = true; }
    // 仕丁の任期明け
    else if (s.flags.shicho === 0 && s.st === "kyomin" && !s.flags.shichoDone) { s.flags.shichoDone = 1; q.push(branch(s, "人生の分岐点 ― 仕丁の任期明け", "仕丁の三年の務めが明けました。", [
      { label: "故郷の村へ帰る", desc: "元の暮らしに戻る", apply: (st) => { st.st = st.birthStatus === "gyomin" ? "gyomin" : "nomin"; st.region = st.birthRegion === "kyo" ? "kinai" : st.birthRegion; homeRisk(st); return [homeText(st) + "務めを終え、故郷へ帰りました。都の話を、村で何度もしました。"]; } },
      { label: "都に残る（浮浪人になる）", desc: "京の庶民として暮らす。戸籍の上では浮浪", apply: (st) => { st.flags.furoKyo = 1; adj(st, { en: -2 }); return ["故郷には戻らず、都に残りました。戸籍の上では、あなたは浮浪人です。"]; } }
    ], "Wikipedia「仕丁」「浮浪」")); s.branchThisYear = true; }
    // 衛士の任期明け
    else if (s.st === "eji" && s.flags.ejiTerm <= 0) { q.push(chEjiEnd(s)); s.branchThisYear = true; }
    // 一生の途中の転機：ほかの職への道（年・地域・身分で絞る。一生に二度まで、七年あける）
    else if (a >= 20 && a <= 45 && s.st !== "so" && (s.flags.careerAt == null || s.flags.careerAt <= a - 7) && (s.flags.careerN || 0) < 2 && R() < 0.05 && (cc = chCareerChance(s))) { s.flags.careerAt = a; s.flags.careerN = (s.flags.careerN || 0) + 1; q.push(cc); s.branchThisYear = true; }
    // 富豪の輩として成り上がる
    else if (s.st === "nomin" && a >= 20 && !s.flags.riseAsked && s.wealth >= 18 && ((s.loans || 0) >= 5 || s.flags.tato)) { s.flags.riseAsked = 1; q.push(chRise(s)); s.branchThisYear = true; }
    // 庶民の出来事（選択式）
    else if (a >= 14 && R() < ({ so: 0.36, bushi: 0.3, kyomin: 0.3, genin: 0.32, kizoku: 0.22, kugyo: 0.22, kouzoku: 0.2, kanjin: 0.26, fushu: 0.3, kugutsu: 0.3, furo: 0.3 }[s.st] || 0.27)) {
      const yt = yearTags(s);
      const pool = SMALL.filter(e => e.when(s) && !blocked(e, yt) && !(s.flags["ev_" + e.id] && e.once));
      if (pool.length) {
        const e = wpick(pool.map(x => ({ w: (x.w || 1) / (1 + 2.5 * (s.flags["ev_" + x.id] || 0)), x }))).x;
        const b = Object.assign({ kind: "event", evId: e.id }, e.build(s));
        const prev = s.mem && s.mem[e.id];
        if (prev) b.lead += "（" + agoText(s.age - prev.a) + "にも同じようなことがあり、そのときは「" + prev.l + "」を選びました。）";
        s.flags["ev_" + e.id] = (s.flags["ev_" + e.id] || 0) + 1;
        q.push(b); s.branchThisYear = true;
      }
    }
    // 晩年の出家
    else if (s.st !== "so" && a >= 50 && a % 5 === 2 && R() < 0.45) {
      q.push(branch(s, "人生の分岐点 ― 出家", "数えで" + (a + 1) + "。白髪も増え、来世のことを考えるようになりました。", [
        { label: "出家する", desc: "徳↑↑ 俗世の身分は手放す", apply: (st) => shukke(st, false) },
        { label: "まだ早い", desc: "俗世にとどまる", apply: () => ["まだ早いと思いました。この時代、それなりに遅い年齢です。"] }
      ]));
      s.branchThisYear = true;
    }
    // 連れ合いと死別後の出家
    else if (s.married && !s.spouseAlive && s.flags.lastLoss === "death" && s.st !== "so" && s.flags.widowedAt === a - 1 && a >= 30 && R() < 0.5) {
      q.push(branch(s, "人生の分岐点", "連れ合いの四十九日が明けました。", [
        { label: "出家して菩提を弔う", desc: "徳↑↑", apply: (st) => shukke(st, false) },
        { label: "俗世で生きていく", desc: "再婚もありうる", apply: (st) => ["俗世で生きていくことにしました。"] }
      ]));
      s.branchThisYear = true;
    }
  }
  // 賭けどころ：ほかに分岐のない年に、数年に一度
  if (!s.branchThisYear) { const kk = kakeFor(s); if (kk) { q.push(kk); s.branchThisYear = true; } }
  // 過ごし方：初めて選べるようになったときと、選択肢の中身が変わったときだけ選ぶ（以後は画面下のボタン）
  q.push(() => planPrompt(s));
  // 節目：財の使い道
  if (isMilestone(a)) {
    // 財の使い道は、画面下の「財を使う」からいつでも選べる
  }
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

/* ---------------- くぐり抜けたもの・小さな喜び ---------------- */
// その一生がくぐり抜けた大きな出来事（飢饉・疫病・戦乱・地震・大火など）。終わった翌年に一行を出し、過去帳と綴りに残す
function trialYear(s, now) {
  const open = s.trialOpen = s.trialOpen || {};
  for (const nm of Object.keys(now)) if (!open[nm]) open[nm] = { y: s.year, tags: now[nm], a: s.age };
  for (const nm of Object.keys(open)) {
    if (now[nm]) continue;
    const o = open[nm]; delete open[nm];
    (s.trials = s.trials || []).push({ nm, y: o.y });
    const t = o.tags, baby = o.a < 3 ? "あなたは小さすぎて覚えていませんが、" : "";
    let line;
    if (/大火/.test(nm)) line = baby + nm + "の焼け跡に、新しい柱が立ちました。";
    else if (t.includes("war")) line = nm + "が収まりました。" + baby + "あなたは、生き延びました。";
    else if (t.includes("famine")) line = baby + nm + "を、生き延びました。今年は、粥が少しだけ濃くなりました。";
    else if (t.includes("epidemic")) line = baby + nm + "の流行を、生き延びました。" + (s.flags.abata ? "顔のあばたは、生き延びたしるしです。" : "");
    else if (/地震|津波/.test(nm)) line = nm + "から、一年が経ちました。崩れた家も、少しずつ建て直されています。" + (baby ? "あなたは、その年に生まれた子のひとりです。" : "");
    else line = baby + nm + "を、生き延びました。";
    log(s, line, "good");
    s.flags.joyDue = Math.min(2, (s.flags.joyDue || 0) + 1);
  }
}
// つらい年のあとに来やすい、小さな喜び（財は動かさず、縁・徳・体を少しだけ）
const SRC_HAKAMA = "Wikipedia「袴着」（幼児の成長を祝い、初めて袴を着せる儀式。平安時代に貴族の間で行われ、古くは男女の別なく3〜7歳の間に行った）";
function upperKid(s) { return isNoble(s) || s.st === "kanjin" || (s.st === "so" && ["kouzoku", "kugyo", "kizoku", "kanjin"].includes(s.origin)); }
const JOYS = [
  // ---- 子どもの一生 ----
  { id: "hiina", when: (s) => s.age >= 3 && s.age <= 10 && s.sex === "f" && upperKid(s), t: (s) => "女房たちと、小さな紙の人形でひいな遊びをしました。人形の家の引っ越しをしているうちに、日が暮れました。", fx: { en: 1 }, src: "Wikipedia「雛祭り」（平安時代、上流階級の子女の間に、小さな紙人形でままごと遊びをする「ひいな遊び」があった）" },
  { id: "kamoC", when: (s) => s.age >= 4 && s.age <= 14 && s.region === "kyo", t: (s) => "賀茂祭の行列を、人垣のすき間から見ました。都で「祭」といえば、この祭りのことです。牛車の飾りの葵の葉を、一枚拾って帰りました。", fx: { en: 1 }, src: "Wikipedia「賀茂祭」（平安時代、「祭」といえば賀茂祭のことを指した）" },
  { id: "inariC", when: (s) => s.age >= 5 && s.age <= 14 && ["kyo", "kinai"].includes(s.region) && s.st !== "genin", t: (s) => "二月の初午の日、親に手を引かれて稲荷山に詣でました。帰りは、背負われて帰りました。", fx: { hp: 1 }, src: "Wikipedia「伏見稲荷大社」（2月の初午の日は古来多くの参拝者で賑わう）" },
  { id: "kawaC", when: (s) => s.age >= 5 && s.age <= 13 && s.region !== "kyo", t: (s) => pick(["川で、初めて魚を手でつかまえました。逃げられるまで、三つ数えるくらいの間でした。", "熱が下がって、久しぶりに外で遊びました。空が、前より高く見えました。", "村の子らと、日が暮れるまで野山を走り回りました。"]), fx: { hp: 1 } },
  { id: "kyoC", when: (s) => s.age >= 5 && s.age <= 13 && s.region === "kyo", t: (s) => pick(["熱が下がって、久しぶりに外で遊びました。築地の上に、猫がいました。", "大路で、見たこともないほど大きな牛を見ました。三日のあいだ、その話ばかりしていました。"]), fx: { hp: 1 } },
  // ---- 大人の一生 ----
  { id: "hakamaK", when: (s) => s.age >= 18 && upperKid(s) && !!(s.children || []).find(c => c.alive && !c.hakama && s.year - c.y >= 2 && s.year - c.y <= 6), t: (s) => { const c = s.children.find(c => c.alive && !c.hakama && s.year - c.y >= 2 && s.year - c.y <= 6); c.hakama = 1; return "「" + childName(c, s.year) + "」の袴着を祝いました。初めての袴の裾を、何度も踏んでいました。親類が、祝いに集まりました。"; }, fx: { en: 2 }, src: SRC_HAKAMA },
  { id: "growK", when: (s) => s.age >= 18 && !upperKid(s) && !!(s.children || []).find(c => c.alive && s.year - c.y >= 5 && s.year - c.y <= 11), t: (s) => { const c = s.children.find(c => c.alive && s.year - c.y >= 5 && s.year - c.y <= 11); return "「" + childName(c, s.year) + "」が、" + (isRural(s) ? "一人で田の水を見に行けるようになりました。帰ってきて、得意そうに水の具合を話しました。" : "一人で使いに出られるようになりました。釣り銭を、きちんと数えて持ち帰りました。"); }, fx: { en: 1 } },
  { id: "mago", when: (s) => (s.children || []).some(c => (c.kids || []).some(g => g.alive && s.year - g.y >= 1 && s.year - g.y <= 6)), t: (s) => { let g = null, c0 = null; for (const c of s.children) for (const x of c.kids || []) if (!g && x.alive && s.year - x.y >= 1 && s.year - x.y <= 6) { g = x; c0 = c; } return "孫の「" + childName(g, s.year) + "」が、あなたの顔を見て笑いました。" + pick(["それだけのことで、一日が明るくなりました。", "抱き上げると、思ったより重くなっていました。"]); }, fx: { en: 1, hp: 1 } },
  { id: "tsure", when: (s) => s.age >= 20 && s.married && s.spouseAlive, t: (s) => pick(["連れ合いと、久しぶりに夜更けまで話し込みました。", "連れ合いが、あなたの好きな物を覚えていて、市で買ってきてくれました。"]), fx: { en: 1 } },
  { id: "osana", when: (s) => s.age >= 30, t: (s) => "久しぶりに、幼なじみと会いました。互いの白髪の数を数えて、笑いました。", fx: { en: 1 } },
  { id: "nanakusa", when: (s) => s.age >= 15 && (isNoble(s) || s.st === "kanjin"), t: (s) => "正月七日、七種の若菜の羹をいただきました。今年こそ、病なく過ごせますように。", fx: { hp: 1 }, src: "Wikipedia「人日」（正月七日に七種の野菜を入れた羹を食べる習慣は、日本では平安時代から始められた）" },
  { id: "tsukimi", when: (s) => s.age >= 15 && s.year >= 859 && (isNoble(s) || s.st === "kanjin"), t: (s) => "八月十五夜、月を眺める宴に連なりました。月の歌を一首詠みました。出来は、月ほどではありませんでした。", fx: { en: 1, sai: 1 }, src: "Wikipedia「月見」（貞観元年＝859年に八月十五夜の宴を開いたことが『田氏家集』に記される）" },
  { id: "tango", when: (s) => s.age >= 15 && (isNoble(s) || s.st === "kanjin"), t: (s) => "五月五日、菖蒲の香る薬玉を贈り合いました。届いた薬玉の数を、こっそり数えました。", fx: { en: 1 }, src: "Wikipedia「端午」（かつての貴族社会では、薬玉を作り、互いに贈りあう習慣があった）" },
  { id: "kamoA", when: (s) => s.age >= 15 && s.region === "kyo" && !isNoble(s) && s.st !== "genin", t: (s) => "賀茂祭の行列を見物しました。斎王の輿が通りすぎるとき、まわりの皆が、息を止めていました。", fx: { en: 1 }, src: "Wikipedia「賀茂祭」（平安時代、「祭」といえば賀茂祭のことを指した）" },
  { id: "minori", when: (s) => s.age >= 15 && (s.st === "nomin" || s.st === "gozoku" || s.st === "furo") && !hardYear(s), t: (s) => "稲穂が、重く垂れています。今年は、田の神に供える酒が少し多めです。", fx: { hp: 1 } },
  { id: "nagi", when: (s) => s.age >= 15 && s.st === "gyomin" && !hardYear(s), t: (s) => "久しぶりの凪の朝でした。浜で、子らが貝を拾っていました。", fx: { hp: 1 } },
  { id: "sakura", when: (s) => s.age >= 15 && s.st === "so", t: (s) => "寺の庭の桜が咲きました。経を読む声が、いつもより少し明るく響きました。", fx: { toku: 1 } },
  { id: "karui", w: 0.25, when: (s) => s.age >= 15, t: (s) => "久しぶりに、体の軽い朝でした。", fx: { hp: 2 } }
];
// 自分の袴着（貴族・官人の家の子。数え3〜7）
function hakamaSelf(s) {
  if (s.flags.hakamaSelf || s.age < 2 || s.age > 6 || !upperKid(s) || R() > 0.45) return;
  s.flags.hakamaSelf = 1;
  log(s, "袴着の祝いがありました。初めて袴を着せてもらい、" + (s.sex === "m" ? "腰の紐を結んだのは、一族のいちばん偉い人でした。" : "親類の女たちが、口々に裾の色をほめました。") + "数えで" + kazoe(s.age + 1) + "。ここまで、生きました。", "good", SRC_HAKAMA);
}
function joyYear(s) {
  hakamaSelf(s);
  const t = s.ytags || new Set();
  if (!(s.flags.joyDue > 0) || t.has("famine") || t.has("epidemic") || t.has("war") || R() > (s.flags.joyDue >= 2 ? 0.04 : 0.02)) return;
  const pool = JOYS.filter(j => j.when(s) && !(s.flags["jy_" + j.id] > s.year - 8));
  if (!pool.length) return;
  const j = wpick(pool.map(x => ({ w: x.w || (x.src ? 1.6 : 1), x }))).x;
  s.flags.joyDue--; s.flags["jy_" + j.id] = s.year;
  adj(s, j.fx || {});
  log(s, j.t(s), "good", j.src);
}
function trialNames(s) { return (s.trials || []).map(x => x.nm); }
/* ---------------- 時代のめあて（図鑑の「めあて」に並べる。綴りの記録から判定する） ---------------- */
const ERA_GOALS = [
  { id: "trial1", label: "大きな災い（飢饉・疫病・戦乱・大地震・大火）をくぐり抜ける", test: (x) => (x.tr || []).length >= 1 },
  { id: "trial3", label: "一つの一生で、大きな災いを三つくぐり抜ける", test: (x) => (x.tr || []).length >= 3 },
  { id: "kamakura", label: "1185年（壇ノ浦の年）を生きて迎え、鎌倉の世を見る", test: (x) => x.dy >= 1185 },
  { id: "top", label: "立場の段の頂上に立つ", test: (x) => !!x.top },
  { id: "kake", label: "一つの一生で、賭けどころに三度打って出る", test: (x) => (x.kk || 0) >= 3 },
  { id: "mago", label: "孫の顔を見る", test: (x) => (x.gr || 0) >= 1 },
  { id: "long", label: "数え七十を越えて生きる", test: (x) => x.ky >= 70 },
  { id: "gokuraku", label: "極楽往生を遂げる", test: (x) => x.ojo === "極楽往生" }
];
function eraGoals(book) { const b = Array.isArray(book) ? book : []; return ERA_GOALS.map(g => ({ id: g.id, label: g.label, done: b.some(x => { try { return !!(x && g.test(x)); } catch (e) { return false; } }) })); }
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
    if (e.nyobo && s.sex === "f" && !s.flags.nyobo && R() < 0.03 + s.en / 1500 + (s.flags.wantNyobo ? 0.05 : 0)) {
      const kc = Math.round(Math.max(1.5 * sc(s), Math.max(0, s.wealth) * 0.08) * 10) / 10;
      if (s.wealth < kc) { if (R() < 0.4) log(s, "宮仕えの口がかかりましたが、出仕に要る装束と手土産の支度（財 " + fmtW(kc) + "）が整わず、話は流れました。", "bad"); }
      else { s.wealth -= kc; s.flags.nyobo = 1; nameMilestones(s); riseLog(s, (s.st === "kugyo" ? "上臈女房として" : "女房として") + "宮中に出仕することになりました。「" + s.nm.nyobo + "」と呼ばれます。父や夫の官職からつけられる女房名です。本名で呼ばれることは、もうありません。装束の支度に、財 " + fmtW(kc) + " がかかりました。", "Wikipedia「女房名」"); }
    }
    if (e.free && R() < e.free) { s.st = "nomin"; s.wealth = 0; log(s, "長年の働きを認められ、主人から解放されました。今日からは、税を払う側です。", "good"); }
    if (e.bu && s.sex === "m" && s.st === "gozoku" && s.year >= 900 && R() < 0.06) { s.st = "bushi"; log(s, "一族を率いる武士として、名が知られるようになりました。", "good"); }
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
  if (s.st === "bushi" && s.flags.rodo) { inc = 8 * rnd(0.75, 1.25); up = 6 + hh.extra; }
  if (s.st === "bushi" && !s.flags.rodo) inc += (s.flags.shoryo || 0) * 3 + (s.flags.yakata ? 4 : 0) + (s.flags.zaicho ? 2 : 0); // 賜った所領・館・在庁の実り
  if (s.st === "so" && s.flags.nobleMonk) inc = 35 * rnd(0.8, 1.2);
  if (s.st === "so" && s.flags.sogo) inc += [0, 15, 35, 70][s.flags.sogo];
  if (s.st === "kouzoku" && !s.flags.shisei && s.sex === "m") inc = d2.income + (s.flags.taishu ? 60 : 0);
  if (isOfficial(s)) inc += rankIncome(s.rank) * (s.flags.sanni > 0 ? 0.6 : 1); // 散位（官職のない身）の年は禄が減る
  if (s.juryo > 0) inc += 150 * rnd(0.5, 1.5);
  if (s.flags.noSeedY === s.year) inc *= 0.5;
  if (s.flags.ox) inc += 0.6;
  if (s.flags.tools) inc += 0.35;
  if (s.flags.tato) inc += ecoTags.has("famine") || ecoTags.has("disaster") ? -0.8 : 0.9;
  if (s.flags.konden) inc += 3 * s.flags.konden;
  if (s.st === "gozoku" && e.kai) s.flags.kaiYears = (s.flags.kaiYears || 0) + 1;
  if (s.st === "gozoku" && s.flags.kaiYears) inc += Math.min(12, s.flags.kaiYears * 0.9) * (s.flags.shokan ? 1.2 : 1) * (s.flags.kaiLost ? 0.4 : 1);
  if (s.st === "fushu" && s.region !== "michinoku" && s.year < 950) inc += 0.4;
  if (s.flags.land) inc += s.flags.land * (s.st === "gozoku" ? 1.2 * sc(s) : 0.55);
  if (s.flags.genin) inc += s.flags.genin * 0.7;
  if (s.st === "gyomin" && s.flags.bigboat) inc += 0.8;
  if (s.st === "kyomin" && s.flags.shop) inc += 0.7; // 俘囚料（移配された先で）
  if (s.st === "kugutsu" && s.flags.inzen) inc += 4; // 院に召された
  if (s.flags.nyobo) inc += 6;
  inc += riseIncome(s);
  if (e.inc) inc *= (1 + e.inc);
  inc *= 1 + skillBonus(s);
  if (e.gamble) inc *= rnd(0.3, 2.0);
  if (s.st === "so" && s.flags.nobleMonk) up = 22;
  if (s.juryo > 0) up += 60;
  if (s.flags.kishin) inc *= 0.85;
  if (s.flags.exile > 0) inc *= 0.3;
  s.wealth += inc - up;
  investments(s, ecoTags);
  wealthDrain(s);
  if (s.flags.suikoDebt) { s.wealth -= s.flags.suikoDebt; s.flags.suikoDebt = 0; }
  if (s.flags.careerDebt && s.year >= s.flags.careerDebt + 2 && !s.flags.careerDebtAsked) {
    if (s.wealth < 0) { s.flags.careerDebtAsked = 1; adj(s, { en: -2 }); log(s, "新しい道の支度に借りた分を返せと、貸し主が催促に来ました。利息は、借りた日から数えています。", "bad"); }
    else { s.flags.careerDebt = 0; }
  }
  // 出挙（借りの利息）
  if (s.wealth < 0 && s.st !== "genin") {
    if (!s.flags.suiko) { s.flags.suiko = 1; log(s, "食べる米が尽き、国府から稲を借りました（出挙）。利息は年3割です。", "bad", "『養老令』雑令／弘仁元年（810）以降の公出挙の利率"); }
    s.wealth = Math.max(s.wealth * 1.3, -25 * sc(s));
    if (s.wealth < -1) adj(s, { hp: -2 });
  }
  if (s.st === "genin") s.wealth = 0;

  // 衛士の任期
  if (s.st === "eji" && s.flags.ejiTerm > 0) s.flags.ejiTerm--;
  if (s.flags.shicho > 0) s.flags.shicho--;
  // 受領の任期
  if (s.juryo > 0) {
    if (R() < 0.07) { adj(s, { en: -8 }); s.juryo = 0; s.flags.sanni = 3 + Math.floor(R() * 4); downLog(s, "任国の郡司と百姓に、苛政を朝廷へ訴えられました。任期途中で解任です。蓄えた財は、そのまま持ち帰りました。次の官は、当分来ないでしょう。", "『尾張国郡司百姓等解文』（988年。国守藤原元命は翌年の除目で解任）"); }
    else { s.juryo--; if (s.juryo === 0) { s.flags.sanni = 2 + Math.floor(R() * 5); log(s, "受領の任期を終えて帰京しました。行きは牛車一台、帰りは荷車が十数台でした。ただ、次の官はすぐには来ません。位だけあって官職のない散位の身で、除目を待つ年が始まります。", "good", "Wikipedia「藤原為時」（寛和2年に官を辞したのち、一条朝ではしばらく散位の状況が続き、長徳2年＝996年に越前守に任じられた）"); } }
  } else if (s.flags.sanni > 0) s.flags.sanni--;

  // 史実
  s.ytags = yearTags(s);
  const trialNow = {};
  for (const h of HIST) {
    if (!histMatch(h, s)) continue;
    if (h.nm && h.tags) trialNow[h.nm] = h.tags;
    if (h.t) { log(s, h.t, h.k || "hist", h.src); (s.seenHist = s.seenHist || []).push(HIST.indexOf(h)); }
    if (h.epi) epidemic(s, h.epi);
    if (h.fx) h.fx(s);
    if (s.forceDeath) break;
  }
  if (!s.forceDeath) trialYear(s, trialNow);
  // 武士・衛士の日常の危険（私闘・待ち伏せ・夜警）。数値は推計できないためゲーム上の割り切り
  const dv = dailyViolence(s);
  if (dv) {
    const c = dv.k === "eji" ? ["宿所の熱病", "宿所には、国も言葉も違う衛士たちが、ぎっしりと寝ていました。"] :
      pick([["私闘で討たれて", "恨みを買った覚えは、数えきれないほどありました。"], ["待ち伏せにあって", "馬を下りた先に、相手の郎党がいました。"], ["刀傷が膿んで", "かすり傷のはずでした。"]]);
    addRisk(s, dv.p, c[0], c[1]);
  }
  // 郎党の戦（その土地で戦乱がある年）
  if (s.st === "bushi" && s.flags.rodo && s.ytags.has("war") && !s.forceDeath) {
    addRisk(s, 0.06, "主人の戦で討たれて", "郎党は、主人より先に前へ出るものでした。");
    log(s, "主人に従って戦に出ました。生きて帰れただけで十分です。" + gainKo(s, 3), "bad", "『将門記』（従者とは別に味方として加わる「伴類」）");
  }
  // 平将門の乱の決着（940年）
  if (s.year === 940 && s.flags.masakado && s.flags.masakado !== "asked" && !s.flags.masakadoDone && !s.forceDeath) {
    s.flags.masakadoDone = 1;
    const mk = s.flags.masakado;
    if (mk === "join") { log(s, "二月、将門は平貞盛と藤原秀郷に討たれました。「新皇」は、二か月で終わりました。将門に従った者たちは、追われる身です。", "bad", "Wikipedia「平将門の乱」"); addRisk(s, 0.25, "将門方として討たれて", "首は、京へ送られた将門の首の、ずっと後ろに並びました。"); adj(s, { en: -10, w: -s.wealth * 0.4 }); }
    else if (mk === "gov") { log(s, "将門が討たれました。朝廷の側についた者として、恩賞にあずかりました。", "good", "Wikipedia「平将門の乱」"); adj(s, { en: 8, w: 3 * sc(s) }); addRisk(s, 0.04, "将門の乱", "最後の戦いは、強い風の日でした。"); }
    else log(s, "将門が討たれました。館に籠もっていたあなたは、どちらからも恨まれずに済みました。たぶん。", "n", "Wikipedia「平将門の乱」");
  }
  // 斎王の退下
  if (s.flags.saio > 0) { s.flags.saio--; if (s.flags.saio === 0) { log(s, "帝の譲位にともない、斎王の任を解かれて都の暮らしに戻りました。" + (s.flags.saioKind === "kamo" && R() < 0.2 ? "なお、斎院を五代五十七年も務め続けて「大斎院」と呼ばれた内親王もいます。" : ""), "n", s.flags.saioKind === "kamo" ? "Wikipedia「選子内親王」（大斎院。円融から後一条まで5代57年）" : undefined); } }
  // 元慶の乱・前九年合戦の決着
  if (s.flags.gangyoSide && s.year === 879 && !s.forceDeath && !s.flags.gangyoDone) {
    s.flags.gangyoDone = 1;
    if (s.flags.gangyoSide === "reb") log(s, "藤原保則の寛大なやり方で、蜂起した者たちは降伏し、乱は鎮まりました。あなたも、命は取られませんでした。", "n", "Wikipedia「元慶の乱」（藤原保則による寛政で鎮撫）");
    else if (s.flags.gangyoSide === "gov") { adj(s, { en: 4, w: 0.5 }); log(s, "乱が鎮まり、国府から褒美をもらいました。かつての仲間とは、もう口をききません。", "n", "Wikipedia「元慶の乱」"); }
  }
  if (s.flags.zenkunen && s.st !== "so" && !s.forceDeath) {
    const z = s.flags.zenkunen;
    if (s.year >= 1052 && s.year < 1062 && z !== "none" && R() < 0.35) addRisk(s, z === "abe" ? 0.05 : 0.04, "前九年合戦", z === "abe" ? "衣川の柵の外でした。" : "黄海の雪の中でした。");
    if (s.year === 1062 && !s.flags.zkDone) {
      s.flags.zkDone = 1;
      if (z === "abe") { log(s, "九月、厨川の柵が落ち、安倍貞任が討たれました。出羽の清原氏が国府の側についたのが決め手でした。安倍に従った者たちは、散り散りになりました。", "bad", "Wikipedia「前九年の役」（康平5年＝1062年9月17日、厨川。朝廷・清原氏側の勝利）"); adj(s, { en: -10, w: -s.wealth * 0.5 }); addRisk(s, 0.15, "厨川の戦い", "柵には、火がかけられました。"); }
      else if (z === "kokufu") { log(s, "九月、厨川の柵が落ち、安倍氏が滅びました。勝った側として、わずかな恩賞をもらいました。", "good", "Wikipedia「前九年の役」（1062年、朝廷・清原氏側の勝利）"); adj(s, { en: 5, w: 2 }); }
      else log(s, "安倍氏が滅び、奥六郡は清原氏のものになりました。主が替わっても、狩りの暮らしは同じです。", "n", "Wikipedia「前九年の役」（安倍氏の滅亡により清原氏が勢力を拡大）");
    }
  }
  // 縁：困ったときに頼れる人（ゲーム上の割り切り）
  if (!s.forceDeath) helpFromKin(s);
  // 政変の決着
  if (!s.forceDeath) for (const P of POLITICS) if (P.y === s.year) polResolve(s, P);
  if (s.year === 1185 && s.flags.polLater_jisho && !s.flags.jishoDone) {
    s.flags.jishoDone = 1;
    log(s, "平家が滅びました。平時忠ら平家に近かった人々が、流罪と決まりました。", "hist", "『吾妻鏡』文治元年5月20日条");
    if (isOfficial(s) && !(s.flags.exile > 0) && R() < 0.5) exile(s, 3 + Math.floor(R() * 4), "平家への与同");
    else adj(s, { en: -10 });
  }
  // 流罪からの赦免
  if (s.flags.exile > 0 && !s.forceDeath) {
    s.flags.exile--;
    if (s.flags.exile === 0) { s.region = "kyo"; adj(s, { en: 4 }); log(s, "罪を赦されて、都に戻ることを許されました。", "good"); }
  }
  // 源平合戦
  if (s.flags.genpei && s.year >= 1180 && s.year <= 1185 && !s.forceDeath) {
    const g = s.flags.genpei;
    if (g !== "mi") addRisk(s, (s.plan && s.plan.eff.war ? 0.05 : 0.08), "治承・寿永の乱", g === "heike" ? "富士川で水鳥の羽音に驚いて逃げた側でした。逃げきれませんでした。" : "倶利伽羅峠か、一ノ谷か。どこで倒れたのか、記録には残っていません。");
    if (s.year === 1185) {
      if (g === "heike") { log(s, "平家が壇ノ浦で滅びました。あなたは、負けた側です。", "bad"); addRisk(s, 0.45, "壇ノ浦の戦い", "二位殿が「浪の下にも都のさぶらふぞ」と幼い帝を抱いて海に入るのを見ました。あなたも続きました。"); s.flags.genpei = "lost"; }
      else if (g === "genji") { log(s, "平家が壇ノ浦で滅びました。あなたは勝った側です。恩賞として、新しい所領の地頭に任じられました。", "good"); adj(s, { en: 15, w: 30 }); s.flags.jito = 1; s.flags.genpei = "won"; }
      else { log(s, "平家が壇ノ浦で滅びました。勝った側に「最初から源氏の味方でした」と挨拶しに行きました。", "n"); s.flags.genpei = "mi2"; }
    }
  }
  if (s.flags.jito) s.wealth += 4;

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
  if (!s.forceDeath && s.alive) { richLoss(s); shoenSeiri(s); ladderFall(s); callbacks(s); joyYear(s); }
  monkPromote(s);
  riseYear(s);
  if (!s.flags.spendHint && a >= 15 && s.st !== "genin" && s.wealth >= 3 * sc(s)) { s.flags.spendHint = 1; log(s, "財が少し貯まってきました。画面下の「財を使う」から、いつでも使い道を選べます。", "n"); }
  // 晩年、来世の見込みを知る（一度だけ）
  if (a === 50 && !s.flags.raiseHint) {
    s.flags.raiseHint = 1;
    const d = s.toku + (s.st === "so" ? 15 : 0) + (s.flags.rinju ? 10 : 0) + (s.flags.nembutsu ? 10 : 0);
    if (d >= 58) log(s, "寺の僧に「あなたなら極楽往生も夢ではない」と言われました。お布施の後だったので、お世辞かもしれません。", "n");
    else if (d >= 30) log(s, "寺の僧に来世の話をされました。このままなら、たぶんまた人に生まれるだろう、とのことです。極楽はもう少し先です。", "n");
    else log(s, "寺の僧があなたの顔を見て、黙って地獄の話を始めました。" + (s.year >= 985 ? "『往生要集』の、等活地獄のくだりからです。" : ""), "bad");
  }
  // 出世（除目）
  if (isOfficial(s) && s.age >= 15 && !s.forceDeath && !(s.flags.exile > 0)) { officialFall(s); if (!(s.flags.exile > 0)) promote(s); }

  // 家族
  family(s);
  kinYear(s);
  kinEvents(s);

  // 加齢
  if (a >= 40) adj(s, { hp: -0.6 });
  if (a >= 55) adj(s, { hp: -0.8 });
  if (a >= 65) adj(s, { hp: -1.2 });
  if (s.wealth > 5 * sc(s) && a >= 5) adj(s, { hp: 0.4 });
  if (s.hp < 45 && a < 50) adj(s, { hp: 0.8 });

  // つらいことのあった年は、小さな喜びが来やすくなる
  if (s.yearLogs.some(l => l.k === "bad")) s.flags.joyDue = Math.min(2, (s.flags.joyDue || 0) + 1);
  // 段の頂上に立ったか（めあての判定に使う）
  if ((s.flags.rose || s.yearLogs.some(l => l.k === "rise")) && !s.flags.topped) { s.flags.rose = 1; const ri = riseInfo(s); if (ri && ri.next === null && !/配流/.test(ri.name)) s.flags.topped = 1; }
  // 死亡判定
  let dead = null;
  if (guarded(s)) { s.forceDeath = null; s.risks = []; if (s.hp < 8) s.hp = 8; s.hpZeroY = null; } // 初めての一生の守り：病は起きても、死には至らない
  if (s.forceDeath) dead = s.forceDeath;
  if (!dead && (s.hp <= 0 || s.hpZeroY === s.year)) dead = exhaustedDeath(s);
  if (!dead && !guarded(s)) {
    const h = baseHazard(a) * STATUS[s.st].haz * hpMult(s) * (s.flags.abata ? 0.97 : 1);
    const all = shuffle([{ p: h, cause: null }].concat(s.risks));
    for (const r of all) {
      if (R() < r.p) {
        if (!r.cause) { const nc = naturalCause(s); dead = { cause: nc.c, desc: nc.d }; }
        else dead = { cause: r.cause, desc: r.desc };
        break;
      }
    }
  }
  if (dead) {
    const rk = s.lastRisk || { reasons: [] };
    s.lastYear = { hp: Math.round(s.hp), wealth: s.wealth, tags: [...(s.ytags || [])], reasons: rk.reasons, level: rk.level };
    s.alive = false; s.cause = dead.cause; s.causeDesc = dead.desc;
    log(s, "数えで" + (a + 1) + "、" + dead.cause + "により死去。", "death");
  }
  s.risks = [];
  s.delta = { hp: s.hp - before.hp, sai: s.sai - before.sai, en: s.en - before.en, toku: s.toku - before.toku };
}

// 体が0になったときの死因（その年の事情から）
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
function riskOf(s) {
  if (!s.alive) return { p: 0, level: 0, reasons: [] };
  if (guarded(s)) return { p: 0, level: 0, label: "穏やか", reasons: ["初めての一生の守り（数え15まで）"] };
  const a = s.age, tags = yearTags(s), reasons = [];
  if (s.hp <= 0) return { p: 1, level: 3, label: "とても危うい", reasons: ["体が尽きている"] };
  let p = baseHazard(a) * STATUS[s.st].haz * hpMult(s);
  if (a < 5) reasons.push("幼さ");
  else if (a >= 50) reasons.push("老い");
  if (s.hp < 30) reasons.push("体の弱り");
  const e = (s.plan && s.plan.eff) || {};
  if (e.risk) { p += e.risk; reasons.push("過ごし方（" + (e.riskC || "危険な仕事") + "）"); }
  const dv = dailyViolence(s);
  if (dv) { p += dv.p; reasons.push(s.st === "bushi" ? "武士の私闘" : "衛士の勤め"); }
  if (tags.has("epidemic")) { p += s.flags.abata ? 0.02 : 0.08; reasons.push("疫病の流行"); }
  if (tags.has("famine")) { const poor = !(isNoble(s) || s.wealth > 20); p += poor ? 0.07 : 0.01; reasons.push("飢饉"); }
  if (tags.has("war")) { p += s.st === "bushi" ? 0.08 : 0.02; reasons.push("戦乱"); }
  if (tags.has("disaster")) { p += 0.02; reasons.push("災害"); }
  if (s.wealth < -1 && s.st !== "genin") { p += 0.01; reasons.push("借財と飢え"); }
  if (s.sex === "f" && s.married && s.spouseAlive && a >= 14 && a <= 42) { p += 0.004; reasons.push("お産"); }
  const level = p < 0.015 ? 0 : p < 0.035 ? 1 : p < 0.07 ? 2 : 3;
  return { p, level, label: ["穏やか", "やや危うい", "危うい", "とても危うい"][level], reasons };
}
function yojoInfo(s) {
  if (!s.alive || s.age < 6) return null;
  const noble = isNoble(s) || s.st === "kanjin" || s.st === "gozoku" || s.st === "bushi";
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
    s.st === "so" ? "経を読み、身を慎んで過ごしました。" : y.cost > 1 ? "薬師を呼び、唐物の薬を飲んで、しばらく体を休めました。" : "山で採れた薬草を煎じて飲み、しばらく体を休めました。" + (know >= 2 ? "どの草が効くか、あなたはよく知っています。" : "");
  const l = { age: s.age, year: s.year, t, k: "choice" };
  s.logs.push(l);
  return l;
}
// 過ごし方の効果の目安（1年あたり）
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
  return out.length ? "1年ごとに " + out.join("・") : "特に変化なし";
}

// 僧の昇進（僧綱：律師 → 僧都 → 僧正）
const SOGO = ["", "律師", "僧都", "僧正"], SOI = ["", "法橋", "法眼", "法印"];
function monkPromote(s) {
  const f = s.flags;
  if (s.st !== "so" || f.shido || s.sex !== "m" || !f.jukai) return;
  const lv = f.sogo || 0;
  // 阿闍梨・已講・験者になった僧だけが、声望を積んで僧綱に推される
  if (lv >= 3 || !(f.ajari || f.ikou || f.genja)) return;
  const p = (0.018 + s.en / 3500 + s.sai / 5000 + (f.nobleMonk ? 0.02 : 0) + (f.ikou ? 0.02 : 0)) * (lv === 0 ? 1 : 0.55);
  f.mro = (f.mro || 0) + p * rnd(0.6, 1.4);
  if (f.mro < 1) return;
  f.mro = 0; f.sogo = lv + 1;
  adj(s, { en: 6 });
  riseLog(s, SOGO[lv + 1] + "に任じられました（僧綱）。" + (s.year >= 864 ? "僧位は" + SOI[lv + 1] + "です。" : "") + (lv === 2 ? "僧綱の頂です。" : "僧の世界にも、出世はあります。"), "Wikipedia「僧綱」（僧正・僧都・律師。819年の定員は僧正1・大僧都1・少僧都1・律師4。864年に僧位を定める）");
}
// 除目（昇進）。毎年の働きが「労」として積もり、満ちると除目を待つ身になる。
// 労が満ちても、除目は縁と付け届けと運しだいで、漏れる年が続くこともある。上がるときは、口添えへの礼と叙料・祝いの宴で財が要る
const SRC_JIMOKU = "『枕草子』すさまじきもの（除目に司得ぬ人の家）／Wikipedia「除目」（春の県召・秋の司召の除目に漏れた人を、追儺の除目で任じた）";
const SRC_JORYO = "Wikipedia「年料給分」（院宮や寺社は、任官・叙位を望む者に叙爵料・任料を納めさせる代償として官位を与えることができた）／「叙爵」（院や三宮に叙料を納めさせる代わりに叙爵する年爵。従五位下は栄爵と呼ばれた）";
const SRC_JOGO = "Wikipedia「成功 (任官)」（造営などの費用を出させる見返りに官職に任じる売官の一種。受領が新任のために行う受領功、任期満了後に同じ国を重任されるための重任功があった。10世紀後期に成立し、院政期に盛んになった。闕官があれば補任された）";
const SRC_GEKAN = "Wikipedia「解官」（勤務評定が悪いと懲戒として解官され、その年の俸禄は没収された。罪を犯した官人は官位を数等降格された）";
function promoCost(s) {
  const up = s.rank + 1, k = sc(s);
  return Math.round(Math.max((up >= 9 ? 2.5 : 0.6) * k, Math.max(0, s.wealth) * (up >= 14 ? 0.18 : up >= 9 ? 0.12 : 0.06)) * 10) / 10;
}
// 一年に積もる労。過ごし方（出仕に励む・摂関家に取り入る）がいちばん効く
function promoRate(s) {
  const f = s.flags, e = (s.plan && s.plan.eff) || {};
  let g = 0.036 + (s.en + s.sai) / 4500 + (e.promo || 0) * 1.1 + (f.daigaku ? 0.012 : 0) + (f.monjo ? 0.015 : 0);
  // 位が上がるほど席は少なく、競う相手は家柄のよい者ばかりになる
  if (s.rank >= 9) g *= 0.7;
  if (s.birthStatus === "kanjin" && s.rank >= 8) g *= 0.1;
  if (s.birthStatus === "kizoku" && s.rank >= 12) g *= 0.2;
  if (s.rank >= 14) g *= 0.45;
  if (f.sanni > 0) g *= 0.5;
  return Math.max(0, g);
}
function promote(s) {
  const cap = rankCap(s), f = s.flags, e = (s.plan && s.plan.eff) || {};
  if (s.st === "kouzoku" && !f.shisei) return;
  if (s.rank >= cap) return;
  if (f.ro == null) f.ro = 0.3; // 出仕のはじめ（元服・蔭位）で、労はいくらか積もった扱い
  f.ro = Math.min(1, f.ro + promoRate(s) * rnd(0.6, 1.4));
  if (f.ro < 1) return;
  // 労は満ちた。あとは除目しだい（縁・申文と贈り物・過ごし方・運）
  const luck = clamp(0.22 + s.en / 400 + (f.shinbumi > 0 ? 0.25 : 0) + Math.max(0, e.promo || 0) * 1.5 + (f.inshin ? 0.08 : 0), 0.1, 0.75);
  if (R() >= luck) {
    f.morete = (f.morete || 0) + 1;
    if (f.morete === 1 || R() < 0.3) log(s, f.morete >= 3 ? "除目で、今年もまた漏れました。" + kanjiNum(Math.min(9, f.morete)) + "年続けてです。労は満ちているのに、空いた官は、つてのある者から埋まっていきます。" : "除目の夜、家の者たちが任官の知らせを待って集まりましたが、知らせは来ませんでした。清少納言が「すさまじきもの」に挙げた家の様子そのものです。", "bad", SRC_JIMOKU);
    return;
  }
  const cost = promoCost(s);
  // 足りない分は借りてでも（ただし借りられるのは身分の規模の5倍まで）
  if (s.wealth - cost < -5 * sc(s)) { f.morete = (f.morete || 0) + 1; log(s, "昇進の口添えをしてくれる人はいましたが、礼の品と叙料（財 " + fmtW(cost) + "）を用意できず、借りるあてもなく、話は別の者に回りました。", "bad", SRC_JORYO); return; }
  const borrowed = s.wealth < cost;
  // 一度引き立てられた者は、次も声がかかりやすい（縁が深まり、労の一部が残る）
  s.wealth -= cost; f.ro = 0.2; f.morete = 0; adj(s, { en: 2 });
  // 六位より下は位の刻みが細かく、一度に二つ上がることもある
  s.rank = Math.min(cap, s.rank + (s.rank < 6 && R() < 0.4 ? 2 : 1));
  const pay = "口添えへの礼と叙料、祝いの宴で、財 " + fmtW(cost) + " が出ていきました。" + (borrowed ? "足りない分は借りました。" : "");
  if (s.rank === 9) riseLog(s, "ついに従五位下に叙されました（叙爵）。ここからが「貴族」です。殿上への道が開けました。" + pay, "Wikipedia「叙位」（従五位下への叙位は特に重んじられ、叙爵と称した）");
  else if (s.rank === 14) riseLog(s, RANKS[s.rank] + "に叙され、公卿の仲間入りを果たしました。毎年の公卿の名簿『公卿補任』に、あなたの名が載ります。" + pay);
  else riseLog(s, "除目で" + RANKS[s.rank] + "に昇進しました。" + pay, SRC_JORYO);
}
function downLog(s, t, src) { s.yearLogs.push({ age: s.age, year: s.year, t, k: "bad", src, down: 1 }); }
// 失脚：咎め・讒言・仕える家の没落。位が高いほど、受領で任国にいるほど、富んでいるほど起きやすい
function officialFall(s) {
  const f = s.flags;
  if (!isOfficial(s) || s.age < 20 || f.exile > 0 || s.rank < 4 || (f.fallAt != null && f.fallAt > s.age - 4)) return;
  const p = 0.003 + 0.0028 * Math.max(0, s.rank - 7) + (s.juryo > 0 ? 0.01 : 0) + (s.wealth > 40 * sc(s) ? 0.004 : 0);
  if (R() >= p) return;
  f.fallAt = s.age; f.ro = 0;
  const r = R();
  if (s.rank >= 9 && r < 0.2) { exile(s, 2 + Math.floor(R() * 4), null, pick(["政敵の讒言で、帝を呪詛したという罪を着せられました。", "仕えていた家が政争に敗れ、その一味と見なされました。"])); return; }
  if (r < 0.6) {
    const fine = Math.round(Math.min(Math.max(0, s.wealth) * 0.15, rankIncome(s.rank) + 2 * sc(s)) * 10) / 10;
    s.wealth -= fine; s.juryo = 0; f.sanni = 2 + Math.floor(R() * 3); adj(s, { en: -6 });
    downLog(s, "勤めぶりを咎められ、官を解かれました（解官）。" + (fine > 0 ? "その年の禄は取り上げられました（財 −" + fmtW(fine) + "）。" : "") + "位はそのままですが、空いた官に戻れるかは、また除目しだいです。", SRC_GEKAN);
    return;
  }
  s.rank = Math.max(0, s.rank - 1); s.juryo = 0; adj(s, { en: -8 }); s.wealth -= Math.max(0, s.wealth) * 0.1;
  downLog(s, pick(["同僚の讒言で、身に覚えのない咎めを受けました。", "上の人の機嫌を損ねたのが、あとになって効いてきました。", "仕えていた家の勢いが衰え、その巻き添えを食いました。"]) + "位を一つ落とされ、" + RANKS[s.rank] + "になりました。", SRC_GEKAN);
}

function family(s) {
  // 配偶者
  if (s.married && s.spouseAlive) {
    if (R() < 0.022 + (s.age > 45 ? 0.02 : 0)) {
      s.spouseAlive = false; s.flags.widowedAt = s.age; s.flags.lastLoss = "death"; s.flags.spouseDeaths = (s.flags.spouseDeaths || 0) + 1;
      log(s, (s.sex === "m" ? "妻" : "夫") + "の「" + spouseName(s) + "」が亡くなりました。", "bad"); adj(s, { hp: -3 });
      if (s.sex === "f" && s.age >= 20 && ["kizoku", "kugyo", "kanjin", "gozoku", "bushi"].includes(s.st)) { s.wealth += sc(s) * rnd(1, 3); log(s, "後家として、夫の所領と家財の一部を受け継ぎました。", "n", "Wikipedia「一期分」（古くは後家や女子に所領が与えられた）"); }
      s.flags.funeral = { who: (s.sex === "m" ? "妻" : "夫") + "の「" + spouseName(s) + "」", kind: "spouse" };
    } else if (s.age < 45 && s.st !== "genin" && R() < 0.014) {
      s.spouseAlive = false; s.flags.widowedAt = s.age; s.flags.lastLoss = "divorce";
      const noble = isNoble(s) || s.st === "kanjin";
      log(s, noble ? (s.sex === "f" ? "夫が通ってこなくなりました。この時代、それがそのまま離婚です。" : "妻の家から、もう通ってこなくてよいと言われました。離婚です。") : "連れ合いが、別の村の誰かのところへ行ってしまいました。", "bad");
      adj(s, { en: -2 });
    } else {
      // 出産
      const fertile = s.sex === "f" ? (s.age >= 14 && s.age <= 42) : (s.age >= 16 && s.age <= 60);
      if (fertile && s.children.length < 12 && R() < (s.st === "so" ? 0 : 0.27)) {
        const sex = R() < 0.5 ? "m" : "f";
        const cSt = s.st === "bushi" || s.st === "eji" || s.st === "furo" ? "nomin" : (s.st === "kouzoku" ? "kugyo" : s.st);
        const fatherNm = s.sex === "m" ? s.nm : (s.spouse && s.spouse.nm);
        const order = s.children.filter(c => c.sex === "f").length;
        const used = s.children.map(c => c.nm && (c.nm.child || c.nm.given || c.nm.call)).filter(Boolean).concat([s.nm && s.nm.given, s.spouse && s.spouse.nm && s.spouse.nm.given].filter(Boolean));
        const cnm = makeName(cSt, sex, s.year, s.region, { uji: fatherNm && fatherNm.uji, tsuji: fatherNm && (fatherNm.tsuji || (fatherNm.adult || fatherNm.given || "")[0]), call: NM.kimiOrd[Math.min(order, 9)], avoid: used });
        if (fatherNm && fatherNm.uji && cnm.uji !== undefined && cSt !== "genin") cnm.uji = fatherNm.uji;
        s.children.push({ y: s.year, sex, alive: true, nm: cnm, married: false, spouse: "", kids: [] });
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
  // 貴族・官人の男の子の元服（実名を名乗る）
  s.children.forEach((c, i) => {
    if (!c.alive || c.sex !== "m" || !c.nm || c.nm.adult || c.nm.given || !c.nm.tsuji) return;
    if (s.year - c.y >= 13) {
      const old = c.nm.child;
      const usedA = s.children.map(x => x.nm && x.nm.adult).filter(Boolean);
      let ad = twoChars(s.st === "kanjin" ? NM.newChars : NM.sekkan, c.nm.tsuji), g = 0;
      while (usedA.includes(ad) && g++ < 12) ad = twoChars(s.st === "kanjin" ? NM.newChars : NM.sekkan, c.nm.tsuji);
      c.nm.adult = ad;
      log(s, kanjiNum(i + 1) + "人目の子「" + old + "」が元服し、「" + (c.nm.uji ? c.nm.uji + " " : "") + c.nm.adult + "」と名乗りました。", "good");
    }
  });
  // 跡取りと、子の独立
  if (s.st !== "so" && s.st !== "genin") {
    const grown = s.children.filter(c => c.alive && !c.out && s.year - c.y >= 15);
    if (grown.length && !s.children.some(c => c.alive && c.heir)) {
      const h = grown.find(c => c.sex === (isNoble(s) || s.st === "kanjin" ? "m" : "m")) || grown[0];
      h.heir = 1;
      const n = s.children.indexOf(h) + 1;
      if (!isNoble(s)) log(s, kanjiNum(n) + "人目の子「" + childName(h, s.year) + "」を跡取りと決めました。家に残って、一緒に働きます。", "n");
    }
  }
  childLives(s);
}

/* ---------------- 子の結婚と孫（docs/ie.md 8） ---------------- */
// 大人になった子は結婚し、子（プレイヤーから見て孫）をもうける。結婚の年齢・確率、子の生まれやすさ・死にやすさは、プレイヤー自身の決まりと同じ水準
// （結婚：女は数え14・男は数え16から40まで、年に17%ほど。30を過ぎると下がる。出産：連れ合いがいて産める年なら年27%。死亡：年齢ごとの基礎死亡率）
const KID_MARRY_SRC = "Wikipedia「婚姻適齢」（明治維新以前は、男は元服、女は裳着ののち、あるいは同時に婚姻するのが一般的で、元服・裳着は数え12〜20歳ぐらい）";
// 子の身分（家を継ぐときと同じ決まり）。孫の名や、結婚相手の家の格に使う
function kidBase(s, c) { return heirBaseOf(s.st, s, c); }
function kidSpouseSt(st) { return ["kouzoku", "kugyo", "kizoku", "kanjin", "genin", "gozoku", "fushu", "kugutsu", "gyomin", "kyomin"].includes(st) ? (st === "kouzoku" ? "kugyo" : st) : "nomin"; }
function kidMarryP(s, c, ca) {
  if (c.tera) return 0; // 寺に預けた子
  const st = kidBase(s, c).st;
  if (st === "kouzoku" && c.sex === "f") return 0.03; // 内親王の結婚はまれ
  if (st === "genin") return 0.1;
  let p = 0.17;
  if (c.married) p *= 0.85;
  if (ca > 30) p *= 0.6;
  return p;
}
function kidLabel(s, c, i) { return kanjiNum(i + 1) + "人目の子「" + childName(c, s.year) + "」"; }
function childLives(s) {
  const haz = STATUS[s.st].haz || 1;
  let firstGrand = !s.children.some(c => c.kids && c.kids.length);
  s.children.forEach((c, i) => {
    if (!c.kids) c.kids = [];
    // 孫の生死（子が亡くなっていても、孫は生きていく）
    c.kids.forEach((g) => {
      if (!g.alive) return;
      const ga = s.year - g.y;
      if (ga <= 0) return;
      if (R() < baseHazard(ga) * 0.95 * haz) {
        g.alive = false; g.dieAge = ga;
        if (ga >= 2 && R() < 0.6) log(s, "孫の「" + childName(g, s.year) + "」（「" + (c.alive ? childName(c, s.year) : nameOf(c.nm, c.dieAge || 0, c.sex)) + "」の子）が、数えで" + kazoe(ga + 1) + "で亡くなりました。", "bad");
      }
    });
    if (!c.alive) return;
    const ca = s.year - c.y, f = c.sex === "f";
    const base = kidBase(s, c), noble = ["kouzoku", "kugyo", "kizoku", "kanjin"].includes(base.st);
    // 連れ合いとの死別・離別（プレイヤーと同じくらい）
    if (c.married && c.spAlive && R() < 0.022 + (ca > 45 ? 0.02 : 0) + (ca < 45 ? 0.014 : 0)) c.spAlive = false;
    // 結婚（再婚も）
    if ((!c.married || !c.spAlive) && ca >= (f ? 13 : 15) && ca <= (c.married ? 48 : 40) && R() < kidMarryP(s, c, ca)) {
      const again = !!c.married, spSex = f ? "m" : "f";
      c.spNm = adultNm(kidSpouseSt(base.st), spSex, s.year - 20, s.region);
      c.married = true; c.spAlive = true; c.marriages = (c.marriages || 0) + 1;
      c.spouse = nameOf(c.spNm, 30, spSex);
      const leave = !c.heir && !c.out;
      if (leave) c.out = 1;
      const who = kidLabel(s, c, i), sp = "「" + c.spouse + "」";
      let t;
      if (again) t = who + "が、新しい連れ合い" + sp + "を得ました。";
      else if (base.st === "genin") t = who + "が、主人の決めた相手" + sp + "と添うことになりました。生まれる子も、主人のものです。";
      else if (noble) t = f ? who + "が婿を迎えました。" + sp + "が通ってくるようになり、やがて自分の対屋で暮らし始めました。" : who + "が、" + sp + "のもとへ婿として通うようになりました。" + (leave ? "子は、妻の家で育ちます。" : "");
      else t = f ? who + "が、" + sp + "の妻になりました。" + (leave ? "食べる口が一つ減りました。" : "") : who + "が、" + sp + "を妻に迎えました。" + (leave ? "家を出て、自分の暮らしを始めました。" : "");
      log(s, t, "n", again ? undefined : KID_MARRY_SRC);
    }
    // 孫の誕生
    if (c.married && c.spAlive) {
      const fertile = f ? (ca >= 14 && ca <= 42) : (ca >= 16 && ca <= 55);
      if (fertile && c.kids.length < 10 && R() < (c.tera ? 0 : 0.27)) {
        const sex = R() < 0.5 ? "m" : "f";
        const fNm = f ? c.spNm : c.nm;
        const used = c.kids.map(g => g.nm && (g.nm.child || g.nm.given || g.nm.call)).filter(Boolean);
        const gnm = makeName(base.birth || base.st, sex, s.year, s.region, { uji: fNm && fNm.uji, tsuji: fNm && (fNm.tsuji || (fNm.adult || fNm.given || "")[0]), call: NM.kimiOrd[Math.min(c.kids.filter(g => g.sex === "f").length, 9)], avoid: used });
        if (fNm && fNm.uji && gnm.uji !== undefined && base.st !== "genin") gnm.uji = fNm.uji;
        c.kids.push({ y: s.year, sex, alive: true, nm: gnm });
        const gName = nameOf(gnm, 0, sex), who = kidLabel(s, c, i);
        if (firstGrand) { firstGrand = false; log(s, who + "に、" + (sex === "m" ? "男" : "女") + "の子が生まれました。初めての孫です。名は「" + gName + "」。", "good"); }
        else if (c.kids.length === 1 || R() < 0.4) log(s, who + "に、" + (sex === "m" ? "男" : "女") + "の子が生まれました。" + kanjiNum(s.children.reduce((n, x) => n + (x.kids ? x.kids.length : 0), 0)) + "人目の孫です。名は「" + gName + "」。", "good");
        // 娘のお産
        if (f && R() < 0.016) {
          c.alive = false; c.dieAge = ca;
          log(s, who + "が、お産のあと、数えで" + kazoe(ca + 1) + "で亡くなりました。", "bad");
          if (!c.out) s.flags.funeral = { who: "子の「" + childName(c, s.year) + "」", kind: "child" };
          adj(s, { hp: -2 });
        }
      }
    }
  });
}
// 家系図の記録（docs/ie.md 9）：子と孫の一覧
function kidRec(s, c, deep) {
  const alive = !!c.alive;
  const r = { name: alive ? childName(c, s.year) : nameOf(c.nm, c.dieAge || 0, c.sex), sex: c.sex, by: c.y, dy: alive ? null : c.y + (c.dieAge || 0), alive, dieAge: alive ? null : (c.dieAge || 0) };
  if (deep) { r.married = !!c.married; r.spouse = c.spouse || ""; r.kids = (c.kids || []).filter(g => g.y <= s.year).map(g => kidRec(s, g, false)); }
  return r;
}
function lineageKids(s) { return (s.children || []).filter(c => c.y <= s.year).map(c => kidRec(s, c, true)); }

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
const ST_TITLE = { kyomin: "都に上る", so: "出家", bushi: "武士として", eji: "衛士として上京", furo: "逃げる", genin: "下人に", nomin: "百姓として", gozoku: "成り上がる" };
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
  if (n.st !== p.st) add(9, ST_TITLE[n.st] || "身分が変わる", find(/出家|衛士|郎党|武士|逃げ|戸籍を捨て|身を差し出|百姓|自由|成り上が|富豪/) || real.find(l => l.k === "choice"));
  const own = (re) => real.find(l => re.test(l.t) && !/人目の子|子「/.test(l.t));
  if (s.age >= 10 && s.age <= 20 && own(/元服|裳着|一人前/)) add(7, own(/元服/) ? "元服" : own(/裳着/) ? "裳着" : "一人前に", own(/元服|裳着|一人前/));
  if (n.marriages > p.marriages) add(8, n.marriages > 1 ? "再婚" : "結婚", find(/夫婦|三日夜餅|所帯|結婚|一緒に|入内/));
  if (n.kids > p.kids) add(p.kids === 0 ? 8 : 4, p.kids === 0 ? "はじめての子" : (n.kids) + "人目の子", find(/人目の子（/));
  if (n.spDeaths > p.spDeaths) add(7, "連れ合いとの別れ", find(/(夫|妻|連れ合い).*(亡くな|死)/));
  if (n.kidDeaths > p.kidDeaths) add(6, "子との別れ", find(/子「[^」]*」が.*亡くな/));
  if (n.kinDeaths > p.kinDeaths) add(4, "親との別れ", find(/(父|母)「[^」]*」が.*亡くな/));
  if (n.rank >= 9 && p.rank < 9 && isOfficial(s)) add(7, "五位に", find(/叙され|昇進|五位/));
  if (n.rank >= 14 && p.rank < 14) add(8, "公卿に", find(/公卿|三位|参議/));
  if (n.juryo && !p.juryo) add(6, "受領として任国へ", find(/受領|任国|国司/));
  if (n.exile && !p.exile) add(8, "流罪", find(/流|配所|左遷/));
  if (n.sogo > p.sogo) add(6, "僧綱に", find(/僧綱/));
  else if (real.some(l => l.k === "rise")) add(6, "立身", real.find(l => l.k === "rise"));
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
  // ---- 賭けどころの後日談（rep：同じ賭けをもう一度したら、もう一度返ってくる） ----
  { id: "kk_daigaku", ev: "kk_tera", opt: "学問料を工面して、大学寮に入れる", gap: 6, p: 0.6, when: (s) => { const c = kidByIdx(s, s.flags.kkKid); return !!(c && c.alive); }, fx: (s, m) => { const c = kidByIdx(s, s.flags.kkKid), nm = childName(c, s.year); if (R() < 0.35 + s.en / 300) { adj(s, { en: 4 }); log(s, yearsAgo(s, m) + "に大学寮に入れた「" + nm + "」が、省試に通って文章生になりました。定員は二十人。家の誉れです。", "good", "Wikipedia「文章生」（定員20名。式部省が省試として詩賦を課した）"); } else { adj(s, { en: -1 }); log(s, yearsAgo(s, m) + "に大学寮に入れた「" + nm + "」は、省試に通りませんでした。詩賦は、苦手だったようです。学問料は戻ってきません。", "bad"); } } },
  { id: "kk_tera", ev: "kk_tera", opt: "借りてでも、寺に預けて学ばせる", gap: 4, p: 0.6, when: (s) => { const c = kidByIdx(s, s.flags.kkKid); return !!(c && c.alive); }, fx: (s, m) => { const c = kidByIdx(s, s.flags.kkKid), nm = childName(c, s.year), r = R(); if (r < 0.45) { if (!c.married) c.out = 0; adj(s, { en: 3, sai: 1 }); log(s, yearsAgo(s, m) + "に寺に預けた「" + nm + "」が、読み書きを覚えて戻ってきました。村の者が、証文や手紙を読んでもらいに来るようになりました。", "good"); } else if (r < 0.8) { c.tera = 1; c.out = 1; adj(s, { toku: 4 }); log(s, yearsAgo(s, m) + "に寺に預けた「" + nm + "」は、そのまま出家することになりました。剃った頭を見せに、一度だけ帰ってきました。", "good"); } else { if (!c.married) c.out = 0; adj(s, { hp: -2, en: -1 }); log(s, yearsAgo(s, m) + "に寺に預けた「" + nm + "」が、山の寒さで体を壊して戻ってきました。寺に払った財は、戻ってきません。", "bad"); } } },
  { id: "kk_kura_y", ev: "kk_kura", opt: "倉を開いて、飢えた家々に分ける", gap: 2, p: 0.5, rep: 1, fx: (s, m) => { adj(s, { w: 0.6 * sc(s), en: 2 }); log(s, yearsAgo(s, m) + "の飢えた年に倉を開いてもらった家々が、田植えに総出で手伝いに来てくれました。誰も、礼の米を受け取ろうとしませんでした。", "good"); } },
  { id: "kk_kura_l", ev: "kk_kura", opt: "利息をつけて貸す（私出挙）", gap: 1, p: 1, rep: 1, fx: (s, m) => { const L = s.flags.kkLoan || 1, r = R(); s.flags.kkLoan = 0; if (r < 0.5) { s.wealth += L * 1.3; log(s, yearsAgo(s, m) + "に貸した稲が、三割の利息をつけて戻ってきました（財 +" + fmtW(L * 1.3) + "）。", "good"); } else if (r < 0.85) { s.wealth += L * 0.55; adj(s, { en: -2 }); log(s, yearsAgo(s, m) + "に貸した稲は、返せない家が続き、戻ってきたのは半分ほどでした（財 +" + fmtW(L * 0.55) + "）。証文はあっても、ない袖は振れません。", "bad"); } else { s.wealth += L * 0.3; adj(s, { hp: -6, en: -3 }); log(s, yearsAgo(s, m) + "に貸した稲の取り立てに行くと、借りた家の男が鎌を手に待ち構えていました。殴り合いになり、戻ってきた稲はわずかでした（財 +" + fmtW(L * 0.3) + "）。", "bad"); } } },
  { id: "kk_kura_n", ev: "kk_kura", opt: "倉を閉じ、門を固める", gap: 2, p: 0.4, rep: 1, when: hardYear, fx: (s, m) => { adj(s, { en: -2, w: -0.3 * sc(s) }); log(s, "不作の年です。" + yearsAgo(s, m) + "に門を固めたあなたの家の田には、手伝いに来る者が誰もいませんでした。", "bad"); } },
  { id: "kk_joso", ev: "kk_joso", opt: "一行に加わり、都へ上って訴える", gap: 1, p: 1, fx: (s, m) => { const ok = R() < (m.y < 1000 ? 0.6 : m.y < 1020 ? 0.4 : 0.25); if (ok) { adj(s, { en: 4, w: 0.4 * sc(s) }); s.flags.guard = Math.max(s.flags.guard || 0, 4); log(s, yearsAgo(s, m) + "の陽明門での訴えが通り、国司が任を解かれました。新しい国司の使いは、少しだけ腰が低いです。", "good", SRC_JOSO); } else { adj(s, { en: -1, w: -0.8 * sc(s) }); log(s, yearsAgo(s, m) + "の陽明門での訴えは、退けられました。国司はそのまま居座り、訴えに加わった者の田から、多めに取り立てていきます（財 −" + fmtW(0.8 * sc(s)) + "）。", "bad", SRC_JOSO); } } },
  { id: "kk_joso2", ev: "kk_joso", opt: "上る者たちに米を出し、村に残る", gap: 1, p: 1, fx: (s, m) => { if (R() < (m.y < 1000 ? 0.6 : m.y < 1020 ? 0.4 : 0.25)) { adj(s, { en: 2 }); log(s, "都へ上った者たちの訴えが通り、国司が任を解かれました。米を出した家として、村で一目置かれています。", "good", SRC_JOSO); } else log(s, "都へ上った者たちの訴えは、退けられたそうです。出した米のことは、誰も口にしません。", "n", SRC_JOSO); } },
  { id: "kk_yake_s", ev: "kk_yakeato", opt: "同じ所に建て直す", gap: 2, p: 0.9, rep: 1, fx: (s, m) => { adj(s, { en: 2, hp: 2 }); log(s, "焼け跡に、新しい柱が立ちました。近所の者が、棟上げの祝いに酒を持ってきてくれました。", "good"); } },
  { id: "kk_yake_u", ev: "kk_yakeato", opt: "西の京（右京）の空き地に移る", gap: 2, p: 0.8, rep: 1, fx: (s, m) => { if (R() < 0.5) { adj(s, { hp: 3, w: 0.2 * sc(s) }); log(s, "西の京の暮らしにも慣れました。空き地を耕して、瓜を作っています。都の中なのに、虫の声がよく聞こえます。", "good", "Wikipedia「池亭記」（右京＝西の京は荒れ果てていた）"); } else { const l = Math.round(Math.max(0, s.wealth) * 0.15 * 10) / 10; s.wealth -= l; adj(s, { hp: -3 }); log(s, "西の京の家に、盗賊が入りました（財 −" + fmtW(l) + "）。夜、叫んでも、隣の家まで声が届きませんでした。", "bad", "Wikipedia「池亭記」（右京＝西の京は荒れ果てていた）"); } } },
  { id: "kk_uke", ev: "kk_ukesaku", opt: "請け負う田を倍に増やす", gap: 1, p: 1, rep: 1, fx: (s, m) => { if (hardYear(s) || R() < 0.2) { const l = 1.4 * sc(s); s.wealth -= l; adj(s, { en: -2 }); log(s, "請け負った田は、実りが悪い年でした。納めきれない官物が「未進」として残り、借りになりました（財 −" + fmtW(l) + "）。", "bad"); } else { const g = 1.7 * sc(s); s.wealth += g; log(s, "請け負った田が、よく実りました。官物を納めても、倉に稲が残りました（財 +" + fmtW(g) + "）。", "good"); } } },
  { id: "kk_seki_y", ev: "kk_seki", opt: "稲も人手も、多めに出す", gap: 1, p: 0.9, rep: 1, when: hardYear, fx: (s, m) => { adj(s, { w: 0.8 * sc(s), hp: 2 }); log(s, "不作の年です。" + yearsAgo(s, m) + "に直した堰のおかげで、あなたの田には最後まで水が来ました。", "good", "藤原明衡『新猿楽記』（ひでりに備えて用水を整える田堵）"); } },
  { id: "kk_seki_n", ev: "kk_seki", opt: "出さない", gap: 1, p: 0.7, rep: 1, when: hardYear, fx: (s, m) => { adj(s, { w: -0.5 * sc(s), en: -1 }); log(s, "不作の年です。" + yearsAgo(s, m) + "に堰の修理に何も出さなかったあなたの田には、水がいちばん最後に回ってきました。", "bad"); } },
  { id: "kk_miya", ev: "kk_miyazukae", opt: "装束を整えて、宮仕えに出す", gap: 3, p: 0.7, when: (s) => { const c = kidByIdx(s, s.flags.kkKid); return !!(c && c.alive); }, fx: (s, m) => { const c = kidByIdx(s, s.flags.kkKid), nm = childName(c, s.year); if (R() < 0.55) { adj(s, { en: 5 }); log(s, yearsAgo(s, m) + "に宮仕えに出した「" + nm + "」が、主人の覚えめでたく、父の官職からとった女房名で呼ばれるようになりました。家に届く文が増えました。", "good", "Wikipedia「女房名」"); } else { adj(s, { en: -2 }); if (!c.married) c.out = 0; log(s, yearsAgo(s, m) + "に宮仕えに出した「" + nm + "」が、御殿の噂話に疲れて里に下がってきました。装束は、きれいなまま箱にしまわれました。", "bad"); } } },
  { id: "kk_ronin", ev: "kk_ronin", opt: "家族を連れて移り住み、田を開く", gap: 3, p: 0.8, fx: (s, m) => { if (R() < 0.55 + s.hp / 400) { s.flags.konden = (s.flags.konden || 0) + 0.12; adj(s, { en: 4 }); log(s, yearsAgo(s, m) + "に移り住んだ荒れ野に、田が開けました。人を雇えるほどになり、近所では「富豪の浪人」と呼ばれています。", "good", "Wikipedia「浮浪」（富豪浪人）"); } else { const l = 0.8 * sc(s); s.wealth -= l; adj(s, { en: -2, hp: -3 }); log(s, yearsAgo(s, m) + "に移り住んだ荒れ野は、水が引けず田になりませんでした。そのうえ国司の役人に浮浪人として帳面に付けられ、課役を取られました（財 −" + fmtW(l) + "）。", "bad", "Wikipedia「浮浪」"); } } },
  { id: "kk_tsumadoi", ev: "kk_tsumadoi", opt: "婿として迎える支度を整え、もてなす", gap: 2, p: 0.8, when: (s) => { const c = kidByIdx(s, s.flags.kkKid); return !!(c && c.alive); }, fx: (s, m) => { const c = kidByIdx(s, s.flags.kkKid), nm = childName(c, s.year); if (c.married || R() < 0.55) { adj(s, { en: 4 }); if (!c.married) { c.married = true; c.spAlive = true; c.marriages = (c.marriages || 0) + 1; c.spNm = adultNm(kidSpouseSt(s.st), "m", s.year - 20, s.region); c.spouse = nameOf(c.spNm, 30, "m"); } log(s, "「" + nm + "」のもとに通っていた男が、すっかり家の者になりました。相手の家からは、田植えの手伝いが来るようになりました。", "good", "Wikipedia「妻問婚」"); } else { adj(s, { en: -2 }); log(s, "「" + nm + "」のもとに通っていた男は、いつの間にか来なくなりました（夜離れ）。" + yearsAgo(s, m) + "に整えた支度は、片づけられないまま隅にあります。", "bad", "Wikipedia「妻問婚」（通わなくなれば「夜離れ」として離婚）"); } } },
  { id: "kk_kanjin", ev: "kk_kanjin", opt: "勧進聖として、諸国を回る", gap: 3, p: 0.85, rep: 1, when: (s) => s.st === "so", fx: (s, m) => { const r = R(); if (r < 0.6) { adj(s, { toku: 5, en: 4 }); log(s, yearsAgo(s, m) + "に出た勧進の旅から戻りました。集めた銭と米で、" + (m.y >= 1181 && m.y <= 1200 ? "東大寺の再建の材木が、また少し運ばれました。" : "寺の堂の屋根が葺き替えられました。勧進帳には、知らない国の知らない名が並んでいます。") + kanjinNote(), "good", "Wikipedia「勧進」"); } else if (r < 0.8) { adj(s, { en: -2, hp: -3 }); log(s, "勧進の旅の帰り道、峠で盗賊に遭い、集めた銭を奪われました。命だけは、取られませんでした。", "bad"); } else { adj(s, { en: -5 }); log(s, "勧進から戻ると、「集めた財を懐に入れたのではないか」と噂されていました。帳面は、合っているのですが。", "bad"); } } },
  { id: "kk_kara", ev: "kk_karamono", opt: "借りてでも、唐物を仕入れる", gap: 1, p: 1, rep: 1, fx: (s, m) => { const c = s.flags.kkKara || 1, r = R(); s.flags.kkKara = 0; if (r < 0.5) { s.wealth += c * 1.9; adj(s, { en: 2 }); log(s, yearsAgo(s, m) + "に仕入れた唐物が、貴族の屋敷に高く売れました（財 +" + fmtW(c * 1.9) + "）。買い手の家司は、値切りもしませんでした。", "good", "Wikipedia「唐物」"); } else if (r < 0.8) { s.wealth += c * 0.9; log(s, yearsAgo(s, m) + "に仕入れた唐物は、思ったほどの値では売れませんでした（財 +" + fmtW(c * 0.9) + "）。都の貴族は、目が肥えています。", "n"); } else { s.wealth += c * 0.3; adj(s, { en: -2 }); log(s, yearsAgo(s, m) + "に仕入れた唐物の錦が、偽物だと分かりました。残ったのは、借りの証文です（財 +" + fmtW(c * 0.3) + "）。", "bad"); } } },
  { id: "kk_oban", ev: "kk_oban", opt: "郎党を連れて上洛し、務め上げる", gap: 3, p: 1, when: (s) => s.st === "bushi", fx: (s, m) => { if (R() < 0.7) { adj(s, { en: 5 }); log(s, "三年の大番役を務め上げて、国へ帰りました。都で顔を覚えてもらった公家が、何人かいます。" + gainKo(s, 2), "good", "Wikipedia「大番役」"); } else { const l = Math.round(Math.max(0, s.wealth) * 0.15 * 10) / 10; s.wealth -= l; adj(s, { en: 2 }); log(s, "三年の大番役から帰ると、留守の間に、隣の武士が所領の境の田を押さえていました（財 −" + fmtW(l) + "）。", "bad", "Wikipedia「大番役」"); } } },
  { id: "kk_yoshiie", ev: "kk_yoshiie", opt: "田を寄進して、義家の家人になる", gap: 0, p: 1, when: (s) => s.year >= 1091, fx: (s, m) => { s.flags.guard = 0; adj(s, { en: -1 }); log(s, "朝廷が、諸国の人々が源義家に田畠を寄進することを禁じました。" + yearsAgo(s, m) + "に寄進した田のことで、国司の使いがまた来るようになりました。", "bad", "Wikipedia「源義家」（寛治5年＝1091年6月、義家への田畠の寄進を禁じる命令）"); } },
  // ---- 出来事の後日談 ----
  { id: "mushin_y", ev: "mushin", opt: "貸してやる", gap: 3, p: 0.25, fx: (s, m) => { const c = s.flags.mushinAmt || 1; if (R() < 0.3) { s.wealth += c * 1.2; adj(s, { en: 2 }); log(s, yearsAgo(s, m) + "に財を貸した遠縁の者が、利息をつけて返しに来ました。世の中、そういうこともあります。", "good"); } else log(s, yearsAgo(s, m) + "に財を貸した遠縁の者は、遠い国へ下っていったそうです。貸した財 " + fmtW(c) + " のことは、もう誰も口にしません。", "bad"); } },
  { id: "mushin_n", ev: "mushin", opt: "断る", gap: 2, p: 0.2, fx: (s, m) => { adj(s, { en: -3 }); log(s, yearsAgo(s, m) + "に無心を断った遠縁の者が、あなたは吝嗇だと一門の中で言いふらしているそうです。", "bad"); } },
  { id: "tabiso_y", ev: "tabiso", opt: "泊めて食べさせる", gap: 3, p: 0.12, when: (s) => s.st !== "genin", fx: (s, m) => { adj(s, { toku: 2, en: 2 }); log(s, yearsAgo(s, m) + "に泊めた旅の僧が、また通りかかりました。あのときの礼だと言って、家の前で経を読んでいきました。近所の人も、手を合わせていました。", "good"); } },
  { id: "tabiso_n", ev: "tabiso", opt: "追い返す", gap: 3, p: 0.08, fx: (s, m) => { adj(s, { toku: -1 }); log(s, yearsAgo(s, m) + "に追い返した僧が、近ごろ評判の聖になっているそうです。会いに行く気には、なれません。", "n"); } },
  { id: "mizu_y", ev: "mizu", opt: "水を譲る", gap: 2, p: 0.7, when: hardYear, fx: (s, m) => { adj(s, { w: 0.8 * sc(s), hp: 3 }); log(s, "不作の年です。" + yearsAgo(s, m) + "に水を譲った隣の家が、「あのときのお返しだ」と稲を少し分けてくれました。", "good"); } },
  { id: "mizu_n", ev: "mizu", opt: "夜中にこっそり水を引く", gap: 2, p: 0.7, when: hardYear, fx: (s, m) => { adj(s, { hp: -3, en: -2 }); log(s, "不作の年です。隣の家は、" + yearsAgo(s, m) + "の水のことを忘れていませんでした。稲を分けてくれる家は、ありませんでした。", "bad"); } },
  { id: "kanbyo_y", ev: "kanbyo", opt: "看病する", gap: 2, p: 0.5, when: (s) => s.hp < 45, fx: (s, m) => { adj(s, { hp: 7, en: 1 }); log(s, "熱で寝込みました。" + yearsAgo(s, m) + "にあなたが看病した隣の家の者が、今度は粥を作りに来てくれました。", "good"); } },
  { id: "kanbyo_n", ev: "kanbyo", opt: "穢れを避けて近づかない", gap: 2, p: 0.5, when: (s) => s.hp < 45, fx: (s, m) => { adj(s, { en: -1 }); log(s, "熱で寝込みました。隣の家は、穢れを避けて近づいてきません。" + yearsAgo(s, m) + "のあなたと、同じです。", "bad"); } },
  { id: "kitsune_y", ev: "kitsune", opt: "逃がしてやる", gap: 2, p: 0.06, when: (s) => s.age >= 15 && s.age < 45, fx: (s, m) => { adj(s, { en: 1 }); log(s, "ある夕暮れ、見知らぬ" + (s.sex === "m" ? "美しい女" : "旅の女") + "が一夜の宿を求めてきました。" + yearsAgo(s, m) + "に逃がした狐のことを、少しだけ思い出しました。女は、朝には消えていました。", "n", "『日本霊異記』上巻第二縁（狐を妻とする話）"); } },
  { id: "tairyo_y", ev: "tairyo", opt: "浦の皆で均等に分ける", gap: 2, p: 0.6, when: (s) => s.st === "gyomin" && hardYear(s), fx: (s, m) => { adj(s, { w: 0.6, hp: 3 }); log(s, "不漁の年です。" + yearsAgo(s, m) + "の大漁を分け合った浦の者たちが、少しずつ魚を回してくれました。", "good"); } },
  { id: "tairyo_n", ev: "tairyo", opt: "自分の取り分を多くする", gap: 2, p: 0.6, when: (s) => s.st === "gyomin" && hardYear(s), fx: (s, m) => { adj(s, { en: -2 }); log(s, "不漁の年です。浦の者たちは、" + yearsAgo(s, m) + "の大漁の取り分のことを覚えていました。", "bad"); } },
  { id: "kusu_y", ev: "kusu", opt: "少しくすねる", gap: 1, p: 0.15, when: (s) => s.st === "genin", fx: (s, m) => { adj(s, { hp: -5, en: -2 }); log(s, yearsAgo(s, m) + "に台所の米をくすねたことが、今になって知られました。主人の家の帳面は、思ったより細かかったのです。", "bad"); } },
  { id: "kusu_n", ev: "kusu", opt: "我慢する", gap: 1, p: 0.12, when: (s) => s.st === "genin", fx: (s, m) => { adj(s, { en: 3 }); log(s, "台所の米が減っていると騒ぎになり、下人が皆疑われました。" + yearsAgo(s, m) + "にひもじさを我慢したあなたは、疑われずに済みました。", "good"); } },
  { id: "tsukai_y", ev: "tsukai", opt: "急いで行く", gap: 2, p: 0.15, when: (s) => s.st === "genin", fx: (s, m) => { adj(s, { en: 3 }); s.flags.trusted = 1; log(s, "主人が、" + yearsAgo(s, m) + "の急ぎの使いを覚えていました。「あれは足が速い」。大事な使いを任されるようになりました。", "good"); } },
  { id: "zgenin_y", ev: "zgenin", opt: "放っておく", gap: 3, p: 0.12, fx: (s, m) => { log(s, yearsAgo(s, m) + "に逃げた下人が、隣の国で田を請け負っているという噂を聞きました。追わなかったことを、なぜか少しだけ誇らしく思いました。", "n"); } },
  { id: "zgenin_n", ev: "zgenin", opt: "追っ手を出して連れ戻す", gap: 2, p: 0.15, when: (s) => s.st === "gozoku", fx: (s, m) => { adj(s, { w: -0.4 * sc(s) }); log(s, yearsAgo(s, m) + "に連れ戻した下人が、また逃げました。今度は、仲間を二人連れて。", "bad"); } },
  { id: "zita_y", ev: "zitabasami", opt: "百姓の側に立ち、国司に掛け合う", gap: 2, p: 0.5, when: (s) => s.st === "gozoku" && hardYear(s), fx: (s, m) => { adj(s, { w: 0.6 * sc(s), en: 2 }); log(s, "不作の年です。" + yearsAgo(s, m) + "に国司に掛け合ったことを覚えている百姓たちが、あなたの田の手伝いに集まってくれました。", "good"); } },
  { id: "zita_n", ev: "zitabasami", opt: "国司の命に従って取り立てる", gap: 2, p: 0.5, when: (s) => s.st === "gozoku" && hardYear(s), fx: (s, m) => { adj(s, { w: -0.5 * sc(s), en: -2 }); log(s, "不作の年です。" + yearsAgo(s, m) + "の取り立てを、百姓たちは忘れていません。田の手伝いに、誰も来ませんでした。", "bad"); } },
  { id: "kenden_n", ev: "kenden", opt: "一部の田を隠す", gap: 2, p: 0.15, when: (s) => s.st === "nomin", fx: (s, m) => { adj(s, { w: -0.8 * sc(s) }); log(s, "新しく来た検田使が、" + yearsAgo(s, m) + "に隠した田を見つけました。古い帳面と、田の数が合わなかったのです。", "bad"); } },
  { id: "kenden_y", ev: "kenden", opt: "正直に申告する", gap: 2, p: 0.1, when: (s) => s.st === "nomin", fx: (s, m) => { adj(s, { en: 2 }); log(s, "隣の村で、隠し田が見つかって大騒ぎになりました。" + yearsAgo(s, m) + "に正直に申告したあなたの家には、誰も来ませんでした。", "n"); } },
  { id: "ichi2_n", ev: "ichi2", opt: "言い返す", gap: 2, p: 0.1, when: (s) => s.st === "kyomin", fx: (s, m) => { adj(s, { en: -1 }); log(s, yearsAgo(s, m) + "に市で言い返した隣の店の主が、検非違使の下部になっていました。あなたの店の前を、よく通ります。", "n"); } },
  { id: "ichi2_y", ev: "ichi2", opt: "譲る", gap: 2, p: 0.1, when: (s) => s.st === "kyomin", fx: (s, m) => { adj(s, { w: 0.4, en: 1 }); log(s, yearsAgo(s, m) + "に客を譲った隣の店が、仕入れの口を分けてくれました。", "good"); } },
  { id: "kscout_n", ev: "kscout", opt: "村に残る", gap: 4, p: 0.08, when: (s) => s.st !== "kugutsu", fx: (s, m) => { log(s, "傀儡子の一座が、また村に泊まりました。" + yearsAgo(s, m) + "にあなたを誘った女は、今では一座の長だそうです。今様を一つ、聞かせてもらいました。", "n"); } },
  { id: "deshi_y", ev: "deshi", opt: "弟子にする", gap: 5, p: 0.2, when: (s) => s.st === "so", fx: (s, m) => { adj(s, { en: 3, toku: 2 }); log(s, yearsAgo(s, m) + "に弟子にした子が、授戒して一人前の僧になりました。経の節回しが、あなたにそっくりです。", "good"); } },
  { id: "kaerusa_y", ev: "kaerusa", opt: "歌を返す", gap: 0, p: 0.5, when: (s) => s.married && s.flags.marryAge != null && s.mem.kaerusa && s.flags.marryAge >= s.mem.kaerusa.a && s.flags.marryAge - s.mem.kaerusa.a <= 3, fx: (s, m) => { log(s, "今の連れ合いが、" + yearsAgo(s, m) + "の文の主だったことを、ふと思い出しました。あのとき返した歌を、相手はまだ覚えています。あなたは、覚えていません。", "n"); } }
];
function callbacks(s) {
  if (!s.mem) return;
  for (const c of CALLBACKS) {
    const m = s.mem[c.ev];
    if (!m || m.l !== c.opt || (c.rep ? s.flags["cb_" + c.id] === m.a : s.flags["cb_" + c.id]) || s.age - m.a < c.gap) continue;
    if (c.when && !c.when(s)) continue;
    if (R() < c.p) { s.flags["cb_" + c.id] = c.rep ? m.a : 1; c.fx(s, m); return; }
  }
}
function choose(s, idx) {
  const c = s.queue.shift();
  if (!c) return [];
  const o = c.options[idx];
  if (!o || o.disabled) { s.queue.unshift(c); return null; }
  const rl = o.k === "rise" ? riseWord(s) : undefined;
  const lines = o.apply(s) || [];
  if (c.evId) (s.mem = s.mem || {})[c.evId] = { l: o.label, a: s.age, y: s.year };
  if (c.kind === "kake" && !/何も賭けない/.test(o.desc || "")) s.flags.kakeBet = (s.flags.kakeBet || 0) + 1;
  const KO_EV = { tsuibu: [3, 0], kaizoku2: [3, 0], sakai2: [0, 2, 0], kasagake: [1, 0] };
  if (c.evId && KO_EV[c.evId] && KO_EV[c.evId][idx] && s.st === "bushi" && lines.length) lines[lines.length - 1] += gainKo(s, KO_EV[c.evId][idx]);
  const src = o.src || c.src;
  s.pendingLogs = (s.pendingLogs || []).concat(lines.map((t, i) => ({ age: s.age, year: s.year, t, k: o.k || "choice", rl, src: i === lines.length - 1 ? src : undefined })));
  return lines;
}

/* ---------------- 最期のまとめ ---------------- */
const JISEI = {
  generic: "露の身を　つゆとも知らで　ながらへて　消ゆるきはにぞ　露と知りける",
  epi: "はやりやみ　都も鄙も　わかずして　わが名ばかりは　はやらざりけり",
  poor: "米二石　ためしことなき　わが一生　租は払ひきて　死ぬるばかりぞ",
  wall: "五位の壁　越えむとすれど　越えかねて　たてし梯子は　棺とぞなる",
  mononoke: "物の怪の　しわざと言ひて　祓へども　まことの敵は　薬師なかりき",
  long: "数へれば　知る人みなを　見送りて　われ一人のみ　米を食みけり",
  rich: "倒れても　土をつかみし　この手には　極楽までは　持ちてゆかれじ",
  monk: "末の世に　仏の御名を　唱へども　届くか否か　知るよしもなし",
  love: "通ひ路の　絶えて久しき　わが宿に　来るは迎への　雲ばかりなり",
  war: "弓取りの　名を上げむとて　出でしかど　上がりしものは　首ばかりなり",
  nameless: "戸籍にも　名を残さずて　去る身なり　浮世の帳に　墨ひとつなし",
  asobi: "宿々を　うたひわたりて　この身こそ　遊びせむとて　生まれけるらし",
  emishi: "陸奥の　山の雪をば　夢に見て　移されし地の　土となりぬる"
};
function jisei(s) {
  if (s.age < 12) return null;
  const c = s.cause || "";
  if (/乱|合戦|戦い|討たれ|強訴|所領/.test(c)) return JISEI.war;
  if (s.st === "so") return JISEI.monk;
  if (s.st === "kugutsu") return JISEI.asobi;
  if (s.st === "fushu" && s.region !== "michinoku") return JISEI.emishi;
  if (/疱瘡|疫病|はしか/.test(c)) return JISEI.epi;
  if (/物の怪|祟り/.test(c)) return JISEI.mononoke;
  if (s.age >= 65) return JISEI.long;
  if (s.flags.juryoEver || s.wealth > 500) return JISEI.rich;
  if (s.birthStatus === "kanjin" && s.rank === 8) return JISEI.wall;
  if (s.st === "genin" || s.st === "furo") return JISEI.nameless;
  if (s.sex === "f" && isNoble(s) && s.married) return JISEI.love;
  if (isCommoner(s) || /飢え/.test(c)) return JISEI.poor;
  return JISEI.generic;
}
function ojo(s) {
  let sc = s.toku + (s.flags.fudaraku ? 40 : 0) + (s.st === "so" ? 15 : 0) + (s.flags.rinju ? 10 : 0) + (s.flags.nembutsu ? 10 : 0) + rnd(-12, 12);
  if (s.age < 12) return { k: "rinne", t: "六道輪廻", d: "幼くして亡くなった子は、賽の河原で石を積むと言われます。ただしこの話が広まるのは、もう少し後の時代です。" };
  if (sc >= 58) return { k: "gokuraku", t: "極楽往生", d: "臨終のとき、紫の雲がたなびき、空から音楽が聞こえたと周囲が言い張りました。往生伝によくある話です。" };
  if (sc >= 22) return { k: "rinne", t: "六道輪廻", d: "たぶん、また人間に生まれます。次も平安時代かもしれません。" };
  return { k: "jigoku", t: "地獄行き", d: "『往生要集』によれば、等活地獄の寿命は五百歳。ただし地獄の一日は、人間の年に直すと気が遠くなるほど長いそうです。" };
}
// 六道輪廻：死後の判定によって、次の生に何が持ち越されるか
// 輪廻 → 宿世（生まれの傾き）を持ち越す。極楽往生 → 輪廻から抜けるので宿世は消えるが、功徳が回向され、次の誰かの「生まれ直し」に使える。地獄 → 苦しい生まれに傾く
function nextKarma(ojoK, toku) {
  if (ojoK === "gokuraku") return { shuku: 0, kudoku: Math.round(20 + toku * 0.6) };
  if (ojoK === "jigoku") return { shuku: -60, kudoku: 0 };
  return { shuku: clamp(Math.round((toku - 15) * 1.5), 0, 70), kudoku: Math.round(toku * 0.15) };
}
const REBIRTH_COST = 40;
function epithet(s) {
  const a = s.age + 1;
  const sx = s.sex === "m" ? "男" : "女";
  if (s.age < 5) return "数えで" + kazoe(a) + "の、名もなき幼子";
  if (s.age < 14) return "数えで" + kazoe(a) + "で逝った" + STATUS[s.birthStatus].name + "の" + (s.sex === "m" ? "息子" : "娘");
  if (s.kokumo) return "天皇の母となった姫君";
  if (s.flags.tenno) return s.flags.joko ? "位を譲って院となった帝" : "位にあるまま崩じた帝";
  if (s.flags.haitaishi) return "皇太子の位を追われた親王";
  if (s.flags.togu) return "即位を待ったまま逝った皇太子";
  if (s.flags.nyoin && s.st === "kouzoku") return "女院となった内親王";
  if (s.flags.junbo) return "帝の母代わりとなった内親王";
  if (s.flags.shinnoShukke && s.st === "so") return s.year >= 1099 ? "法親王となった皇子" : "仏門に入った皇子";
  if (s.flags.kyo && s.st === "kouzoku") return s.flags.kyo + "宮と呼ばれた親王";
  if (s.gaiseki) return "天皇の外祖父";
  if (s.flags.genpei === "lost") return "壇ノ浦に沈んだ平家方";
  if (s.flags.jito) return "勝ち馬に乗った鎌倉の地頭";
  if (s.rank >= 14 && s.st !== "so") return "公卿まで上り詰めた人";
  if (s.flags.juryoEver && s.wealth > 300) return "倒れても土をつかんだ受領";
  if (s.st === "so") return (s.flags.shido ? "税から逃げた私度" : "仏にすがった") + (s.sex === "m" ? "僧" : "尼");
  if (s.flags.exiledEver && s.rank >= 9) return (s.flags.exileWhy || "政変") + "に敗れた貴族";
  if (s.flags.fudaraku) return "補陀落を目指して船出した僧";
  if (s.flags.risen) return "富を元手に成り上がった豪族";
  if ((s.flags.kubi || 0) >= 3) return "首を" + kanjiNum(s.flags.kubi) + "つ挙げた" + (s.flags.rodo ? "郎党" : "兵");
  if ((s.flags.fights || 0) >= 6) return "小競り合いに明け暮れた" + (s.flags.rodo ? "郎党" : "兵");
  if (s.flags.saioKind) return s.flags.saioKind === "ise" ? "伊勢に下った斎宮" : "紫野で神に仕えた斎院";
  if (s.flags.taishu && s.st === "kouzoku") return "任国を見ずに終わった" + s.flags.taishu + "太守";
  if (s.st === "kanjin" && s.flags.kurodo6 && s.rank >= 9) return "蔵人を経て五位に上った官人";
  if (s.flags.kurodo5) return "帝の言葉を運んだ五位蔵人";
  if (s.flags.amidado) return "阿弥陀堂を建てた" + STATUS[s.st].name;
  if (s.flags.masakado === "join") return "新皇に賭けた坂東の豪族";
  if (s.flags.uneme) return "都に上った郡司の娘";
  if (s.st === "gozoku" && s.flags.shokan) return "田を寄進して荘官となった開発領主";
  if (s.st === "gozoku" && s.flags.kaiYears >= 5) return "荒れ野を田に変えた開発領主";
  if (s.st === "gozoku" && s.tier && s.tier.id === "gunji" && s.st === s.birthStatus) return s.year >= 950 ? "力を削られていった郡司の家の者" : "郡を治めた郡司の家の者";
  if (s.birthStatus === "genin" && s.st === "bushi") return "下人から郎党になった男";
  if (s.flags.rodoUp) return "郎党から身を起こした武士";
  if (s.st === "bushi" && s.flags.rodo) return "主人の戦に生きた郎党";
  if (s.flags.ejiEver && s.st !== "so") return "都の篝火を見た衛士";
  if ((s.loans || 0) >= 10) return "利息で肥えた富豪の輩";
  if (s.st === "furo") return "戸籍を捨てた浮浪人";
  if (s.st === "kugutsu") {
    if (s.flags.inzen) return "院に今様を教えた" + (s.flags.shira ? "白拍子" : "傀儡女");
    if (s.flags.shira) return "男装で舞った白拍子";
    if (s.birthStatus !== "kugutsu") return "一座に身を投じた" + STATUS[s.birthStatus].name + "の" + (s.sex === "m" ? "男" : "娘");
    return s.sex === "m" ? "宿から宿へ渡った傀儡子" : (s.region === "kinai" ? "舟で歌った江口の遊女" : "名の残らなかった傀儡女");
  }
  if (s.st === "fushu" || s.birthStatus === "fushu") {
    if (s.flags.zenkunen === "abe") return "安倍氏とともに戦った俘囚";
    if (s.flags.gangyoSide === "reb") return "秋田城を襲った俘囚";
    if (s.flags.ihai || (s.st === "fushu" && s.region !== "michinoku")) return "陸奥の山を夢に見た俘囚";
    if (s.st === "fushu") return "奥羽の山に生きた俘囚";
  }
  if (s.st === "genin") return { kizoku: "牛車の陰に生きた下人", tera: "経を聞きながら働いた寺の下人", gozoku: "豪族の館に仕えた下人", tato: "他人の田を耕し続けた下人" }[geninMaster(s)] || "名を残さなかった下人";
  if (s.birthStatus === "kanjin" && s.rank === 8) return "五位の壁に阻まれた官人";
  if (s.flags.nyobo) return "本名の残らなかった女房";
  if (s.st === "bushi") return "時代を先取りした武士";
  const kids = s.children.length;
  if (kids >= 7) return "子だくさんの" + STATUS[s.st].name;
  if (s.age >= 65) return "しぶとく長生きした" + STATUS[s.st].name;
  if (/飢え/.test(s.cause || "")) return "飢饉に呑まれた" + STATUS[s.st].name;
  return "ありふれた" + STATUS[s.birthStatus].name + "の" + sx;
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
    tier: s.tier ? { label: s.tier.label, share: s.tier.share } : null,
    birthYear: s.birthYear, deathYear: s.year,
    birthWareki: wareki(s.birthYear), deathWareki: wareki(s.year),
    region: REGION[s.birthRegion], deathRegion: REGION[s.region],
    kyonen: s.age + 1, age: s.age,
    cause: s.cause, causeDesc: s.causeDesc,
    finalLabel: curLabel(s), rank: s.rank, rankName: RANKS[s.rank],
    wealth: s.wealth, wealthText: fmtW(s.wealth),
    kids, grown, kidsDied: died,
    grand: (() => { let n = 0, al = 0; for (const c of s.children) for (const g of c.kids || []) { if (g.y > s.year) continue; n++; if (g.alive) al++; } return { n, alive: al }; })(),
    married: s.marriages,
    jisei: jisei(s), ojo: ojo(s), epithet: (s._ep = s._ep || epithet(s)),
    ie: s.ie ? { gen: s.ie.gen, age0: s.ie.age0, from: s.ie.from, house: s.house ? { id: s.house.id, name: s.house.name, gen: s.house.gen } : null } : null, era: ERA_ID,
    birthP: s.birthP, odds: Math.round(1 / s.birthP),
    sex: s.sex, nameRecorded: s.sex === "m" ? ((isOfficial(s) && s.rank >= 9) || (s.st === "kouzoku" && !s.flags.shisei)) : (s.kokumo || !!s.flags.junbo),
    stats: { hp: Math.round(s.hp), sai: Math.round(s.sai), en: Math.round(s.en), toku: Math.round(s.toku) },
    war: s.flags.fights ? { fights: s.flags.fights, kubi: s.flags.kubi || 0, sakigake: s.flags.sakigake || 0, ko: Math.floor(s.ko || 0) } : null,
    album: albumPick(s),
    paths: pathsOf(s),
    trials: trialNames(s), top: !!s.flags.topped, kakeBet: s.flags.kakeBet || 0
  };
}

/* ---------------- たどった道（図鑑） ---------------- */
// 生まれに関係なく、一生のうちに選び取れる道。図鑑の「たどった道」でそろえる
const PATHS = [
  { id: "shukke", label: "出家した", test: (s) => s.st === "so" && !s.flags.shido },
  { id: "shido", label: "私度僧になった", test: (s) => !!s.flags.shido },
  { id: "eji", label: "衛士として都を守った", test: (s) => !!s.flags.ejiEver },
  { id: "shicho", label: "仕丁として都で働いた", test: (s) => s.flags.shicho !== undefined },
  { id: "furo", label: "戸籍を捨てて浮浪した", test: (s) => s.st === "furo" || !!s.flags.furoKyo },
  { id: "rodo", label: "郎党として仕えた", test: (s) => !!s.flags.rodoEver },
  { id: "bushi", label: "郎党から身を起こした", test: (s) => !!s.flags.rodoUp },
  { id: "risen", label: "富豪の輩として成り上がった", test: (s) => !!s.flags.risen },
  { id: "genin", label: "下人に身を落とした", test: (s) => s.st === "genin" && s.birthStatus !== "genin" },
  { id: "freed", label: "下人の身から解き放たれた", test: (s) => s.birthStatus === "genin" && s.st !== "genin" && s.st !== "furo" },
  { id: "kugutsu", label: "遊芸の道に入った", test: (s) => s.st === "kugutsu" && s.birthStatus !== "kugutsu" },
  { id: "kyo", label: "村を出て都で暮らした", test: (s) => s.region === "kyo" && s.birthRegion !== "kyo" },
  { id: "kaihatsu", label: "荒れ野を開いた", test: (s) => (s.flags.kaiYears || 0) >= 3 },
  { id: "shokan", label: "荘官になった", test: (s) => !!s.flags.shokan },
  { id: "juryo", label: "受領として任国へ下った", test: (s) => !!s.flags.juryoEver },
  { id: "kugyo", label: "公卿に上った", test: (s) => s.rank >= 14 && s.birthStatus !== "kugyo" && s.birthStatus !== "kouzoku" },
  { id: "kurodo", label: "蔵人を務めた", test: (s) => !!(s.flags.kurodo6 || s.flags.kurodo5) },
  { id: "nyobo", label: "女房として宮仕えした", test: (s) => !!s.flags.nyobo },
  { id: "kisaki", label: "入内した", test: (s) => !!s.flags.kisaki },
  { id: "kokumo", label: "国母になった", test: (s) => !!s.kokumo },
  { id: "togu", label: "皇太子に立った", test: (s) => !!s.flags.toguEver },
  { id: "tenno", label: "即位した", test: (s) => !!s.flags.tenno },
  { id: "junbo", label: "准母として后に立った", test: (s) => !!s.flags.junbo },
  { id: "saio", label: "斎王に卜定された", test: (s) => !!s.flags.saioKind },
  { id: "exile", label: "流罪になった", test: (s) => !!s.flags.exiledEver },
  { id: "sogo", label: "僧綱に任じられた", test: (s) => !!s.flags.sogo },
  { id: "nisso", label: "宋へ渡った", test: (s) => !!s.flags.nisso },
  { id: "fudaraku", label: "補陀落を目指して船出した", test: (s) => !!s.flags.fudaraku },
  { id: "inzen", label: "院に今様を教えた", test: (s) => !!s.flags.inzen },
  { id: "oryoshi", label: "押領使を務めた", test: (s) => !!s.flags.oryoshi },
  { id: "jito", label: "源平の戦で地頭になった", test: (s) => !!s.flags.jito },
  { id: "masakado", label: "新皇・平将門に従った", test: (s) => s.flags.masakado === "join" },
  { id: "abe", label: "安倍氏とともに戦った", test: (s) => s.flags.zenkunen === "abe" },
  { id: "sakigake", label: "先駆けで武功を立てた", test: (s) => (s.flags.sakigake || 0) >= 3 },
  { id: "yakata", label: "館を構えた", test: (s) => !!s.flags.yakata },
  { id: "amidado", label: "阿弥陀堂を建てた", test: (s) => !!s.flags.amidado },
  { id: "ajari", label: "阿闍梨・已講・験者になった", test: (s) => !!(s.flags.ajari || s.flags.ikou || s.flags.genja) },
  { id: "hijiri", label: "聖として念仏を勧めた", test: (s) => !!s.flags.hijiri },
  { id: "tenji", label: "内侍・典侍に任じられた", test: (s) => (s.flags.nyoboLv || 0) >= 1 },
  { id: "kita", label: "北の方として家政を取り仕切った", test: (s) => !!s.flags.kita },
  { id: "hon", label: "品位を授けられた", test: (s) => (s.flags.hon || 0) >= 1 },
  { id: "hotone", label: "保刀禰に推された", test: (s) => !!s.flags.hotone },
  { id: "kyoshoku", label: "都で職人・市人として身を立てた", test: (s) => !!(s.flags.kShoku || s.flags.kIchi) },
  { id: "tenshoku", label: "家業を離れ、別の道に進んだ", test: (s) => !!s.flags.career },
  { id: "chosha", label: "宿の長者・今様の師になった", test: (s) => !!(s.flags.chosha || s.flags.kShisho) },
  { id: "jinin", label: "御厨の神人・供御人になった", test: (s) => !!s.flags.jinin },
  { id: "iedoji", label: "家刀自・家の女主として家を切り盛りした", test: (s) => !!(s.flags.iedoji || s.flags.ieAruji) },
  { id: "ifucho", label: "夷俘長に選ばれた", test: (s) => !!s.flags.ifucho },
  { id: "zaicho", label: "在庁官人・郡司になった", test: (s) => !!(s.flags.zaichoG || s.flags.gunjiN || s.flags.zaicho) },
  { id: "long", label: "数え七十を越えて生きた", test: (s) => s.age >= 69 },
  { id: "kids", label: "七人以上の子をもうけた", test: (s) => s.children.length >= 7 }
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
// 間の子（孫が継ぐとき）の名
function viaName(s, c) { return c.alive ? childName(c, s.year) : nameOf(c.nm, c.dieAge || 0, c.sex); }
// 生きている子と孫（跡取りの候補）。to は跡取りが生きる版。孫は gi（間の子 i の何番目の子か）と via（間の子）を持つ
// 嫡子が死んだり退いたりしたときは、まず嫡孫を立てる（継嗣令）
function heirCandidates(s, I) {
  const L = ieLib(I);
  if (!s || !s.children) return [];
  const to = L ? L.destOf(s.year, ERA_ID).id : ERA_ID;
  const rule = inheritRule(s, heirBaseOf(s.st, s, null));
  const kids = s.children.map((c, i) => ({ c, i })).filter(x => x.c.alive && x.c.y <= s.year).map(({ c, i }) => ({
    i, name: childName(c, s.year), sex: c.sex, age: s.year - c.y, kazoe: s.year - c.y + 1, heir: c === rule.des, out: !!c.out, rel: c.sex === "m" ? "息子" : "娘",
    to, wealth: Math.round(s.wealth * rule.share(c) * 10) / 10, unit: W_UNIT, status: STATUS[heirBaseOf(s.st, s, c).st].name
  })).sort((a, b) => (b.heir - a.heir) || (b.age - a.age));
  const grand = [];
  s.children.forEach((c, i) => (c.kids || []).forEach((g, gi) => {
    if (!g.alive || g.y > s.year || !(c.y <= s.year)) return;
    grand.push({ i, gi, grand: true, rel: "孫", name: childName(g, s.year), sex: g.sex, age: s.year - g.y, kazoe: s.year - g.y + 1, heir: false, out: false,
      via: { name: viaName(s, c), sex: c.sex, alive: !!c.alive, heir: !!(c === rule.des || (!c.alive && c.heir)) },
      to, wealth: Math.round(s.wealth * rule.shareVia(c) * 10) / 10, unit: W_UNIT, status: STATUS[heirBaseOf(s.st, s, g).st].name });
  }));
  grand.sort((a, b) => (b.via.heir - a.via.heir) || (a.i - b.i) || (b.age - a.age));
  return kids.concat(grand);
}
// 受け渡しデータ（v1）を作る
// gi を渡すと、子 i の gi 番目の子（孫）が継ぐ。家の代は親の代＋2、間の子は heir.via に入れる
function makeHandoff(s, i, I, gi) {
  const L = ieLib(I);
  const c0 = s.children[i];
  const grand = gi != null && gi !== "";
  const c = grand ? c0 && (c0.kids || [])[gi] : c0;
  if (!c0 || !c || !c.alive || c.y > s.year || c0.y > s.year) return null;
  const age = Math.max(0, s.year - c.y);
  const base = heirBaseOf(s.st, s, c), rule = inheritRule(s, heirBaseOf(s.st, s, null));
  const share = grand ? rule.shareVia(c0) : rule.share(c), des = grand ? !!(rule.des === c0 || (!c0.alive && c0.heir)) : rule.des === c;
  const pName = myName(s);
  // 親と同じ名にならないように（通字は残して、二文字目を替える）
  if (c.nm && childName(c, s.year) === pName) for (const k of ["adult", "given"]) if (c.nm[k] && c.nm[k].length >= 2 && !/親王/.test(c.nm[k])) { const ch = ["光", "長", "信", "経", "時", "親", "重", "資", "俊", "忠", "房", "業"].filter(x => x !== c.nm[k][1]); c.nm[k] = c.nm[k][0] + pick(ch) + c.nm[k].slice(2); break; }
  const H0 = s.house || null;
  // 孫が継ぐときは、家（または初代）の氏を名乗る（娘の子でも、外孫として家に迎える）
  const pUji = H0 && H0.uji ? H0.uji : (s.nm && s.nm.uji) || "";
  const uji = base.uji || (grand && pUji && base.st !== "genin" ? pUji : "") || (c.nm && c.nm.uji) || (H0 && H0.uji) || "";
  const myoji = (c.nm && c.nm.myoji) || (H0 && H0.myoji) || "";
  const tsuji = (c.nm && c.nm.tsuji) || (H0 && H0.tsuji) || "";
  const house = {
    id: H0 ? H0.id : (L ? L.newHouseId() : "h_" + Date.now().toString(36)),
    gen: (H0 ? H0.gen : 1) + (grand ? 2 : 1), uji, myoji, tsuji,
    founder: H0 ? H0.founder : { name: pName, era: ERA_ID, year: s.birthYear },
    origin: H0 ? H0.origin : ERA_ID + ":" + s.birthStatus,
    name: H0 && H0.name && (!myoji || H0.myoji) ? H0.name : houseNameOf({ uji: base.st === "genin" ? "" : uji, myoji }, H0 ? H0.founder.name : ((s.nm && s.nm.secular) || pName))
  };
  const ri = (() => { try { return riseInfo(s); } catch (e) { return null; } })();
  const fl = Object.assign({}, houseFlags(s, c, des), base.flags || {});
  // 親族：もう一人の親・祖父母・兄弟姉妹（跡取りから見た続柄）
  const kin = [];
  if (grand) {
    // 孫から見て：父母（間の子とその連れ合い）、祖父母（亡くなった親の連れ合い）、兄弟姉妹（間の子のほかの子）
    const va = c0.alive ? s.year - c0.y : (c0.dieAge || 0);
    kin.push({ rel: c0.sex === "m" ? "父" : "母", sex: c0.sex, age: va, alive: !!c0.alive, nm: ieClone(c0.nm), name: viaName(s, c0), via: 1 });
    if (c0.married && c0.spNm) kin.push({ rel: c0.sex === "m" ? "母" : "父", sex: c0.sex === "m" ? "f" : "m", age: Math.max(age + 15, va + Math.round(rnd(-4, 4))), alive: !!c0.spAlive, nm: ieClone(c0.spNm), name: c0.spouse || "" });
    if (s.married && s.spouse) kin.push({ rel: s.sex === "m" ? "祖母" : "祖父", side: c0.sex === "m" ? "父方" : "母方", sex: s.sex === "m" ? "f" : "m", age: Math.max(va + 16, s.age + Math.round(rnd(-6, 6))), alive: !!s.spouseAlive, nm: ieClone(s.spouse.nm), name: spouseName(s) || "" });
    (c0.kids || []).forEach((x, j) => {
      if (j === gi || !x.alive || x.y > s.year) return;
      const older = x.y < c.y || (x.y === c.y && j < gi);
      kin.push({ rel: older ? (x.sex === "m" ? "兄" : "姉") : (x.sex === "m" ? "弟" : "妹"), sex: x.sex, age: s.year - x.y, alive: true, nm: ieClone(x.nm), name: childName(x, s.year) });
    });
  }
  if (!grand && s.married && s.spouse) {
    const eldest = Math.max(age, ...ieKids(s).map(x => s.year - x.y));
    const oa = s.sex === "m" ? Math.max(eldest + 15, s.age - Math.round(rnd(0, 9))) : Math.max(eldest + 17, s.age + Math.round(rnd(0, 9)));
    kin.push({ rel: s.sex === "m" ? "母" : "父", sex: s.sex === "m" ? "f" : "m", age: oa, alive: !!s.spouseAlive, nm: ieClone(s.spouse.nm), name: spouseName(s) || "" });
  }
  if (!grand) (s.kin || []).filter(k => k.alive && (k.rel === "父" || k.rel === "母")).forEach(k => kin.push({ rel: k.rel === "父" ? "祖父" : "祖母", side: s.sex === "m" ? "父方" : "母方", sex: k.sex, age: k.age, alive: true, nm: ieClone(k.nm), st: k.st, name: kinName(k) || "" }));
  s.children.forEach((x, j) => {
    if (grand || j === i || !x.alive || x.y > s.year) return;
    const older = x.y < c.y || (x.y === c.y && j < i);
    kin.push({ rel: older ? (x.sex === "m" ? "兄" : "姉") : (x.sex === "m" ? "弟" : "妹"), sex: x.sex, age: s.year - x.y, alive: true, nm: ieClone(x.nm), name: childName(x, s.year), heir: x === rule.des ? 1 : 0 });
  });
  const region = fixRegion(base.st, s.region, s);
  const kuniOk = s.birthKuni && region === s.birthRegion;
  return {
    v: 1, from: ERA_ID, to: L ? L.destOf(s.year, ERA_ID).id : ERA_ID, year: s.year,
    house,
    heir: {
      nm: ieClone(c.nm), nameText: childName(c, s.year), sex: c.sex, birthYear: c.y, age,
      status: base.st, birth: base.birth, statusLabel: STATUS[base.st].name, tier: ieTier(s, base, c, des),
      region, birthRegion: region, kuni: kuniOk ? s.birthKuni.n : null,
      wealth: Math.round(s.wealth * share * 100) / 100, unit: W_UNIT, incomeRef: STATUS[base.st].income,
      rise: ri ? { name: ri.name } : null, flags: fl,
      newName: !!base.newName, designated: des, share: Math.round(share * 1000) / 1000, nShare: rule.n,
      rule: rule.text + (grand ? (c0.alive ? "間の子は健在でしたが、家督は孫に渡りました。" : "間の子は先に亡くなっていたので、孫が代わって継ぎました。") + "嫡子が亡くなったり退いたりしたときは、まず嫡孫を立てる――継嗣令にも、そう定められています。" : ""),
      ruleSrc: grand ? (rule.src ? rule.src + "／" : "") + "Wikipedia「継嗣令」（嫡子が死亡・廃されたときは、まず嫡孫を立てる）" : rule.src, note: base.note || "",
      via: grand ? { name: viaName(s, c0), sex: c0.sex, alive: !!c0.alive, birthYear: c0.y } : undefined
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
  // 孫が継ぐときは、亡くなったのは祖父母（間の子の側の）
  const via = hr.via || null;
  const prel = ieParentRel(h);
  const kin = [{ rel: prel, side: via ? (via.sex === "f" ? "母方" : "父方") : undefined, sex: P.sex === "f" ? "f" : "m", age: Math.max(0, (P.kyonen || 30) - 1), alive: false, nm: same && P.nm ? ieClone(P.nm) : { call: P.name || "" }, st: s.st }];
  for (const k of h.kin || []) kin.push({ rel: k.rel, side: k.side, sex: k.sex === "f" ? "f" : "m", age: Math.max(0, k.age || 0), alive: k.alive !== false, nm: same && k.nm ? ieClone(k.nm) : { call: k.name || "" }, st: same && k.st && STATUS[k.st] ? k.st : s.st });
  if (!kin.some(k => k.rel === "父")) kin.push({ rel: "父", sex: "m", age: age + 25, alive: false, nm: { call: "" }, st: s.st });
  if (!kin.some(k => k.rel === "母")) kin.push({ rel: "母", sex: "f", age: age + 22, alive: false, nm: { call: "" }, st: s.st });
  s.kin = kin;
  if (s.menoto && age >= 15) s.menoto.alive = R() < 0.5;
  // 済んだ節目（元服・裳着・一人前）と、この版の家の決まり
  heirSetup(s, g, base, h, hr);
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
  s.ie = { gen, age0: age, from: h.from, fromYear: h.year, parent: { name: P.name, sex: P.sex, cause: P.cause, kyonen: P.kyonen, epithet: P.epithet, finalLabel: P.finalLabel, deathYear: P.deathYear },
    got, rule: hr.rule || "", ruleSrc: hr.ruleSrc, note: note + note2, designated: !!hr.designated, moved: !same, prel, via: via ? { name: via.name, sex: via.sex, alive: !!via.alive } : null };
  s.ie.rite = ieRite(s, P, prel);
  s.ie.joke = ieJoke(s, h, hr);
  const pw = prel + "「" + (P.name || "") + "」";
  s.logs = [{ age, year, t: ieWareki(year) + "（" + year + "年）、" + pw + "が亡くなり、" + REGION[s.region] + "で家を継ぐ。第" + kanjiNum(gen) + "代、数え" + (age + 1) + "。名は「" + myName(s) + "」。" + (hr.rule || "") + note + note2, k: "birth", src: hr.ruleSrc || base.src }];
  s.birthP = STATUS[s.birthStatus].p || 1;
  s._alb = albState(s);
  // 一人前を過ぎてから継いだときは、家督の画面のあとに一度：家業を続けるか、家は守りつつ別の道に進むか（docs/ie.md 10）
  if (age > ichininAge(s.st) && s.st !== "so" && s.st !== "eji") { const b = chHeirCareer(s); if (b) s.queue.push(b); }
  return s;
}
// 亡くなった先代は、跡取りから見て何か（子が継げば父・母、孫が継げば祖父・祖母）
function ieParentRel(h) { const P = (h && h.parent) || {}, v = h && h.heir && h.heir.via; return v ? (P.sex === "f" ? "祖母" : "祖父") : (P.sex === "f" ? "母" : "父"); }
function ieJokeBase(s, h, hr) {
  const a = s.age;
  if (hr.via) return hr.via.alive ? (hr.via.sex === "f" ? "母" : "父") + "の「" + hr.via.name + "」は健在です。家督が自分の頭を越えて子に渡ったことを、どう思っているのかは、顔には出しません。" : (hr.via.sex === "f" ? "母" : "父") + "の「" + hr.via.name + "」が生きていれば、継ぐのはその人でした。家督は、一代飛ばしてあなたに来ました。";
  if (s.st === "genin") return "受け継いだのは、主人の家での仕事です。主人のほうは、代替わりの挨拶もしませんでした。";
  if (s.wealth < 0) return "借財も、律儀に受け継ぎました。こればかりは、誰も分けてほしがりません。";
  if (a < 5) return "数え" + (a + 1) + "の当主です。家の者は、当主の言いつけより、乳の出を気にしています。";
  if (a >= 45) return "数え" + (a + 1) + "で、ようやく家督です。待たされた分、白髪のほうが先に増えていました。";
  if (!hr.designated && hr.nShare > 1) return "跡取りは別の子に決まっていました。家を継ぐといっても、取り分は兄弟の分け前ほどです。";
  if (hr.nShare >= 5) return "兄弟姉妹は、あなたを入れて" + hr.nShare + "人。分ければ、一人分はこのくらいです。";
  return null;
}
// ― 平安版の決まり ―
const ERA_ID = "heian", ERA_NAME = "平安", W_UNIT = "石";
function ieWareki(y) { return wareki(y); }
// 跡取りが受け継ぐ身分（この版の身分のキー）。出家した親は、出家前の身分で数える。c は跡取り（娘か息子かで変わるもの）
function heirBaseOf(st, s, c, depth) {
  const f = c && c.sex === "f";
  if (st === "so" && !depth) return heirBaseOf(s.flags.shukkeFrom && s.flags.shukkeFrom !== "so" ? s.flags.shukkeFrom : s.birthStatus, s, c, 1);
  // 帝や后の子は皇子・皇女。ほかの皇族の子は、源の姓を賜って臣下になる（臣籍降下）
  if (st === "kouzoku") return (s.flags.tenno || s.flags.kisaki) ? { st: "kouzoku", birth: "kouzoku", newName: true } : { st: "kugyo", birth: "kugyo", uji: "源", note: "皇族の子として、源の姓を賜り、臣下に下りました。" };
  if (st === "bushi") return s.flags.rodo ? (f ? { st: "nomin", birth: "nomin" } : { st: "bushi", birth: "nomin", flags: { rodo: 1, rodoEver: 1 } }) : (f ? { st: "gozoku", birth: "gozoku" } : { st: "bushi", birth: "gozoku" });
  if (st === "eji") return s.birthStatus === "gyomin" ? { st: "gyomin", birth: "gyomin" } : { st: "nomin", birth: "nomin" };
  if (st === "furo") return { st: "furo", birth: "nomin" };
  if (STATUS[st] && STATUS[st].birth) return { st, birth: st };
  return { st: "nomin", birth: "nomin" };
}
// 家の性質として受け継ぐもの（所領・家職・暮らし向き）。位階・官職・僧の位・武功は受け継がない
const HOUSE_FLAGS = { ox: "牛", tools: "農具", land: "買い足した田", konden: "開いた田", yakata: "館", shoryo: "所領", jito: "地頭職", shokan: "荘官の職", tato: "田堵として請け負う田", risen: "富豪の輩の家格", jinin: "神人・供御人の家", kShoku: "職人の家", kIchi: "市籍", shop: "市の店", chosha: "宿の長者の家", juryoHouse: "受領の家柄" };
function houseFlags(s, c, des) {
  const o = {};
  for (const k in HOUSE_FLAGS) if (s.flags[k]) o[k] = s.flags[k];
  if (!des) { delete o.yakata; delete o.jito; delete o.shokan; if (o.shoryo > 1) o.shoryo = 1; }
  return o;
}
function ieUpper(st) { return ["kouzoku", "kugyo", "kizoku", "kanjin", "gozoku", "bushi"].includes(st); }
// 相続：10世紀初めから処分状（譲状）で子らに分けた。娘にも分ける。平安後期からは、娘への譲りが減っていく
function inheritRule(s, base) {
  const kids = ieKids(s), des = ieDes(s);
  const upper = ieUpper(base.st), late = s.year >= 1150;
  const part = (c) => upper ? (c === des ? 1.5 : (c.sex === "f" && late ? 0.5 : 1)) : (c === des ? 3 : 1);
  const tot = kids.reduce((a, c) => a + part(c), 0) || 1;
  const what = base.st === "gyomin" ? "家と舟" : ["kyomin", "kugutsu", "furo"].includes(base.st) ? "家と家財" : "家と田";
  // 孫が継ぐとき：間の子の取り分を受け継ぐ（間の子が亡くなっていれば、その子の分を足して分け直す）
  const shareVia = (v) => v.alive && kids.includes(v) ? part(v) / tot : (() => { const pv = upper ? (v.heir ? 1.5 : (v.sex === "f" && late ? 0.5 : 1)) : (v.heir ? 3 : 1); return pv / (tot + pv); })();
  return {
    des, n: kids.length, share: (c) => kids.length ? part(c) / tot : 1, shareVia,
    text: base.st === "genin" ? "下人の家には、分けるほどの財はありません。" : upper ? (late ? "親は処分状（譲状）を書き残していました。家財と田は子らに分けられ、娘への譲りは、男子より少なめでした。" : "親は処分状（譲状）を書き残していました。家財と田は、娘も含めた子らに分けられました。") : what + "は跡取りが継ぎ、残りを兄弟で分けました。",
    src: upper && base.st !== "genin" ? "Wikipedia「譲状」（処分状とも。10世紀初頭から作成された財産譲渡の証文）／「一期分」（古くは後家や女子にも所領が分けられ、のちにそれがなくなっていく）" : undefined
  };
}
function ieTier(s, base, c, des) {
  if (base.birth === s.birthStatus && s.tier && (TIERS[base.birth] || []).some(t => t.id === s.tier.id)) return s.tier.id;
  if (base.birth === "nomin" && s.flags.risen) return "fugo";
  return null;
}
// 身分に合った住まい（京の身分は京に、田の身分は国に）
function fixRegion(st, region, s) {
  if (["kouzoku", "kugyo", "kizoku", "kanjin", "kyomin"].includes(st)) return "kyo";
  if (region === "kyo" && ["nomin", "gyomin", "gozoku", "bushi", "fushu", "kugutsu"].includes(st)) return s && s.birthRegion && s.birthRegion !== "kyo" ? s.birthRegion : "kinai";
  return REGION[region] ? region : "kinai";
}
const KUNI_ST = ["nomin", "gyomin", "gozoku", "genin", "fushu", "bushi", "furo"];
function ieMakeName(birth, sex, year, region, house) { return makeName(birth, sex, year, region, { uji: house.uji, tsuji: house.tsuji }); }
// 済んだ節目の印と、名
function heirSetup(s, g, base, h, hr) {
  const a = s.age, m = s.sex === "m", nm = s.nm;
  if (nm && house_uji(h) && nm.uji !== undefined && !["kouzoku", "genin", "kugutsu"].includes(s.st) && !nm.custom) nm.uji = house_uji(h);
  if ((isNoble(s) || s.st === "kanjin") && a > 12) {
    s.flags.genpuku = 1;
    if (m) s.rank = g && g.st === s.st && g.flags.genpuku ? g.rank : (s.st === "kugyo" ? 9 : s.st === "kizoku" ? 3 : 0);
    if (m && !nm.custom && !nm.adult) { if (s.st === "kouzoku") { nm.adult = (nm.given || pick(NM.shinno)) + "親王"; nm.uji = ""; } else nm.adult = twoChars(s.st === "kanjin" ? NM.newChars : NM.sekkan, nm.tsuji); }
  }
  // 一人前の分岐（家業とほかの道）は、もう過ぎている
  if (!isNoble(s) && s.st !== "kanjin" && a > ichininAge(s.st)) s.flags.coming = 1;
}
function house_uji(h) { return h && h.house && h.house.uji; }
function ieRite(s, P, rel) {
  const who = (rel || (P.sex === "f" ? "母" : "父")) + "「" + (P.name || "") + "」";
  if (s.st === "genin") return who + "は、主人の言いつけで村の外れに葬られました。弔いの翌日も、仕事は休めませんでした。";
  if (isNoble(s) || s.st === "kanjin") return who + "を荼毘に付し、四十九日の法要を終えて、家の主が替わりました。";
  if (s.st === "kugutsu") return who + "を宿の外れに葬り、一座は次の宿へ向かいました。";
  if (s.st === "gozoku" || s.st === "bushi") return who + "を葬り、四十九日が明けると、館の者たちが新しい主に挨拶に来ました。";
  if (s.region === "kyo") return who + "を鳥辺野に送り、家に戻ると、もう竈の火を守るのはあなたでした。";
  return who + "を村はずれに葬り、野辺の送りを済ませました。";
}
function ieJoke(s, h, hr) {
  return ieJokeBase(s, h, hr) || pick(["家を継ぐとは、田と蔵と、親戚づきあいを継ぐことでした。", "先代の口癖も、一緒に受け継いだようです。", "家の者は、新しい主の顔を、まだ少し値踏みしています。"]);
}
// 前の版の身分から、この版の身分への対応（平安は最初の版なので、受け取る前の版はない）
const INHERIT_FROM = { from: null, rules: [] };
function mapFrom(h, hr) { return { st: "nomin", birth: "nomin" }; }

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
  // 手触り（点検・監査用）：賭けどころ・小さな喜び・くぐり抜けたもの・時代のめあて
  GUARD_NOTE, _KAKE: KAKE, kakeFor, JOYS: JOYS.map(j => ({ id: j.id, src: j.src })), ERA_GOALS: ERA_GOALS.map(g => ({ id: g.id, label: g.label })), eraGoals, trialNames, guarded, yearTagsOf: yearTags,
  heirCandidates, makeHandoff, INHERIT_FROM, ERA_ID, houseNameOf, lineageKids, ieParentRel,
  // 家業とほかの道（点検・監査用）：その人の一人前の分岐を作る
  ichininBranch: (s) => (isNoble(s) || s.st === "kanjin") ? chGenpuku(s) : (s.st === "nomin" || s.st === "gyomin") ? chComing(s) : s.st === "gozoku" ? chComingGozoku(s) : chIchinin(s),
  ichininAge, careerOpts, chHeirCareer, chCareerChance, careerToOpt, careerCost, promoCost, SEIRI,
  tierById, BIRTH_KEYS, spendOptions, spend, setKanjin, nextKarma, REBIRTH_COST, newLife, advance, choose, summary, simulate, autoLife, wareki, REGION, STATUS, RANKS,
  riseInfo, curLabel, fmtW, kanjiNum, isMilestone, planOptions, setPlan, myName, renameSelf, kinAtHome, kinName,
  PATHS: PATHS.map(p => ({ id: p.id, label: p.label })),
  histMeta: (i) => { const h = HIST[i]; if (!h || !h.t || h.k !== "hist") return null; return { y: Array.isArray(h.y) ? h.y[0] : h.y }; },
  HIST_IDS: HIST.map((h, i) => h.t && h.k === "hist" ? i : -1).filter(i => i >= 0),
  riskOf, yojoInfo, yojo, planHint, TIERS, HIST_COUNT: HIST.filter(h => h.t && h.k === "hist").length, histTitle: (i) => { const h = HIST[i]; if (!h) return ""; const m = (h.t.match(/（([^）]*)）/g) || []).pop(); return (Array.isArray(h.y) ? h.y[0] : h.y) + "年 " + (m ? m.slice(1, -1) : h.t.slice(0, 14) + "…"); }, spouseName, childName, makeName, nameOf
};
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.Heian = api;

})(typeof window !== "undefined" ? window : globalThis);
