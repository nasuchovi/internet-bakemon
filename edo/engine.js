/* =========================================================
   3000万分の1 ― 江戸時代に生まれたら
   人生エンジン（DOM非依存。ブラウザでも node でも動く）
   ※確率・数値は史料・研究をもとにゲーム用に丸めた推定値
   ※室町版（muromachi/engine.js）の仕組みを引き継ぎ、中身を江戸時代（1590年ごろ〜幕末・明治のはじめ）に差し替えたもの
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

/* ---------------- 元号（Wikipedia「元号一覧 (日本)」。改元の年で区切る） ---------------- */
const ERAS = [
  [1573,"天正"],[1592,"文禄"],[1596,"慶長"],[1615,"元和"],[1624,"寛永"],[1644,"正保"],[1648,"慶安"],[1652,"承応"],
  [1655,"明暦"],[1658,"万治"],[1661,"寛文"],[1673,"延宝"],[1681,"天和"],[1684,"貞享"],[1688,"元禄"],[1704,"宝永"],
  [1711,"正徳"],[1716,"享保"],[1736,"元文"],[1741,"寛保"],[1744,"延享"],[1748,"寛延"],[1751,"宝暦"],[1764,"明和"],
  [1772,"安永"],[1781,"天明"],[1789,"寛政"],[1801,"享和"],[1804,"文化"],[1818,"文政"],[1830,"天保"],[1844,"弘化"],
  [1848,"嘉永"],[1854,"安政"],[1860,"万延"],[1861,"文久"],[1864,"元治"],[1865,"慶応"],[1868,"明治"]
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
function eraOf(list, y) {
  let e = list[0];
  for (const x of list) { if (x[0] <= y) e = x; else break; }
  const n = y - e[0] + 1;
  return e[1] + (n === 1 ? "元" : kanjiNum(n)) + "年";
}
function wareki(y) { return eraOf(ERAS, y); }
function warekiFull(y) { return wareki(y); }

/* ---------------- 地域 ---------------- */
// 江戸と上方（京・大坂）は町。ほかは国ごとの村や城下町
const REGION = {
  edo: "江戸", kamigata: "上方（京・大坂）", kanto: "関東", tokai: "東海・甲信", kinai: "畿内", hokuriku: "北陸", saigoku: "西国", kyushu: "九州", tohoku: "奥羽"
};
const RURAL_REGIONS = [
  { k: "kanto", w: 17 }, { k: "tokai", w: 18 }, { k: "kinai", w: 10 }, { k: "hokuriku", w: 12 }, { k: "saigoku", w: 19 }, { k: "kyushu", w: 12 }, { k: "tohoku", w: 12 }
];
const CITY = ["edo", "kamigata"];
function isCity(s) { return CITY.includes(s.region); }
// 生まれた国。国ごとの出来事（島原の乱・宝永の噴火・浅間山の噴火・天明の飢饉など）に使う
const KUNI = {
  kanto: [{ n: "武蔵" }, { n: "相模" }, { n: "上野" }, { n: "下野" }, { n: "常陸" }, { n: "下総" }, { n: "上総" }, { n: "安房" }],
  tokai: [{ n: "駿河" }, { n: "遠江" }, { n: "三河" }, { n: "尾張" }, { n: "伊豆" }, { n: "甲斐" }, { n: "伊勢" }, { n: "美濃" }, { n: "信濃" }],
  kinai: [{ n: "山城" }, { n: "大和" }, { n: "河内" }, { n: "摂津" }, { n: "和泉" }, { n: "近江" }],
  hokuriku: [{ n: "越前" }, { n: "加賀" }, { n: "越中" }, { n: "越後" }],
  saigoku: [{ n: "播磨" }, { n: "備前" }, { n: "安芸" }, { n: "周防" }, { n: "長門" }, { n: "出雲" }, { n: "阿波" }, { n: "土佐" }, { n: "伊予" }],
  kyushu: [{ n: "筑前" }, { n: "肥前" }, { n: "肥後" }, { n: "豊後" }, { n: "薩摩" }],
  tohoku: [{ n: "陸奥" }, { n: "出羽" }]
};
const INLAND = ["甲斐", "信濃", "美濃", "上野", "下野", "大和", "近江", "山城"];
const SEKI_SRC = "Wikipedia「関所」（江戸時代の関所は軍事・警察のためのもので、中世と違って関税は取らなかった。東海道の箱根・新居、中山道の碓氷・木曽福島など）／「通行手形」（往来手形・関所手形）／「おかげ参り」（通行手形の発行は、在住地の町役人・村役人など集落の代表者または菩提寺に申請した）";
function kuniOf(s) { return s.birthKuni || null; }
function kuniIs(s, ...names) { const k = kuniOf(s); return !!(k && names.includes(k.n)); }
// 江戸・上方へ出る道のりの一文
function michiText(k, to) {
  to = to || "江戸";
  if (!k) return "";
  if (to === "江戸" && ["武蔵", "相模", "下総", "上総"].includes(k.n)) return k.n + "から江戸までは、何日もかかりません。";
  if (to !== "江戸" && ["山城", "摂津", "河内", "和泉", "大和", "近江"].includes(k.n)) return k.n + "から京・大坂は、目と鼻の先です。";
  return k.n + "から" + to + "までは遠い道のりです。檀那寺か村役人に往来手形を書いてもらい、関所ではそれを見せて通ります。関所で銭を取られることは、ありません。";
}

/* ---------------- 身分 ---------------- */
// p: 生まれる確率（推定）。熊本藩の明治2年（1869年）の族籍別人口（総数72万：農家77%・卒族10%・商家5%・士族と陪臣4%・穢多1%・物貰0.4%・僧家0.8%・社家0.25%）と、
// 1871年の解放令のときの穢多身分の人数（28万人あまり）をもとに、城下町と江戸・上方の町人の多さを足してゲーム用に丸めた。
// income/upkeep: 年あたりの財（両換算・ゲーム単位）
const STATUS = {
  kuge:      { name: "公家", p: 0.00015, income: 19.5, upkeep: 18.5, haz: 0.85, sc: 10, w0: 60, noble: true, official: true,
    birth: ["公家の家の若君", "公家の家の姫君"] },
  bushi:     { name: "武士", p: 0.03, income: 12.2, upkeep: 10.8, haz: 0.9, sc: 6, w0: 20, buke: true,
    birth: ["武士の家の息子", "武士の家の娘"] },
  ashigaru:  { name: "足軽・中間", p: 0.06, income: 3.2, upkeep: 2.9, haz: 0.98, sc: 1.2, w0: 1.5, buke: true,
    birth: ["足軽の家の息子", "足軽の家の娘"] },
  ronin:     { name: "浪人", p: 0.003, income: 2.6, upkeep: 2.4, haz: 1.05, sc: 1.2, w0: 1,
    birth: ["浪人の家の息子", "浪人の家の娘"] },
  shinshoku: { name: "社家・寺の家", p: 0.009, income: 3.2, upkeep: 2.9, haz: 0.95, sc: 1.5, w0: 3,
    birth: ["社家・寺の家の息子", "社家・寺の家の娘"] },
  chonin:    { name: "町人", p: 0.055, wpw: 1.25, income: 3, upkeep: 2.5, haz: 1.12, sc: 1, w0: 2,
    birth: ["町人の家の息子", "町人の家の娘"] },
  shokunin:  { name: "職人", p: 0.015, wpw: 1.2, income: 2.9, upkeep: 2.4, haz: 1.1, sc: 1, w0: 1.5,
    birth: ["職人の家の息子", "職人の家の娘"] },
  gyomin:    { name: "漁民", p: 0.03, wpw: 1.22, income: 2.45, upkeep: 2.05, haz: 1.04, sc: 1, w0: 1,
    birth: ["浦の漁民の家の息子", "浦の漁民の家の娘"] },
  geino:     { name: "役者・芸人", p: 0.002, income: 2.45, upkeep: 2.3, haz: 1.1, sc: 1, w0: 1,
    birth: ["役者・芸人の家の息子", "役者・芸人の家の娘"] },
  kawata:    { name: "かわた・非人", p: 0.0145, wpw: 1.16, income: 2.3, upkeep: 2, haz: 1.12, sc: 1, w0: 0.8,
    birth: ["かわた・非人の家の息子", "かわた・非人の家の娘"] },
  hyakusho:  { name: "百姓", p: 0, wpw: 1.2, income: 2.5, upkeep: 2.1, haz: 1.0, sc: 1, w0: 1.5,
    birth: ["百姓の家の息子", "百姓の家の娘"] },
  // 途中でなれる身分
  so:        { name: "僧", income: 2, upkeep: 1.6, haz: 0.92, sc: 1, w0: 0 },
  mushuku:   { name: "無宿", wpw: 0.9, income: 1.9, upkeep: 1.75, haz: 1.2, sc: 1, w0: 0 },
  yujo:      { name: "遊女", income: 0, upkeep: 0, haz: 1.35, sc: 0, w0: 0 }
};
(function () {
  let s = 0;
  for (const k in STATUS) if (k !== "hyakusho" && STATUS[k].p) s += STATUS[k].p;
  STATUS.hyakusho.p = 1 - s;
})();
const BIRTH_KEYS = ["kuge","bushi","ashigaru","ronin","shinshoku","chonin","shokunin","gyomin","geino","kawata","hyakusho"];
function isBuke(s) { return s.st === "bushi"; }
function isSamurai(s) { return s.st === "bushi" || s.st === "ashigaru"; }

/* ---------------- 家の暮らし向き（同じ身分の中での差） ---------------- */
const TIERS = {
  hyakusho: [
    { id: "shoya", p: 0.07, short: "名主・庄屋の家", label: "名主（庄屋）を務める家", desc: "村の名主（上方では庄屋、奥羽や北陸では肝煎）を務める家です。年貢の割り付けも、お上からの触れの書き写しも、この家の座敷で行われます。門を構え、式台のある家に住むことが許されています。", w: 3, inc: 1.3, en: 8, flags: { tools: 1 }, src: "Wikipedia「庄屋」（村政を担当した村の首長。門・式台、絹物や雪駄の着用に特例があった。呼び名は関西で庄屋、関東で名主、東北・北陸で肝煎）" },
    { id: "hon", p: 0.55, short: "本百姓", label: "田畑を持つ本百姓の家", desc: "検地帳に田畑と屋敷が載った、本百姓の家です。年貢と諸役を納める代わりに、入会の山や用水を使え、寄合にも出られます。", w: 1, inc: 1, src: "Wikipedia「本百姓」（検地帳に登録された田畑・屋敷を持ち、年貢・諸役を負担。入会地・用水の権利を保障され、寄合で村政に加わった）" },
    { id: "mizunomi", p: 0.38, short: "水呑", label: "田畑を持たない水呑百姓の家", desc: "持ち高のない、水呑の家です。年貢はかかりませんが、村の寄合では数に入りません。よその田を小作したり、出稼ぎに出たりして食べています。", w: 0.25, inc: 0.88, src: "Wikipedia「水呑百姓」（石高を持たず、年貢の義務はないが村の構成員とは認められず、発言権もなかった。小作や都市への出稼ぎで生計を立てた）" }
  ],
  chonin: [
    { id: "oodana", p: 0.06, short: "大店", label: "表通りの大店の家", desc: "表通りに間口の広い店を構え、丁稚から番頭まで何十人もの奉公人を抱える商家です。暖簾は、家の顔です。", w: 6, inc: 1.6, en: 5, city: 1, src: "Wikipedia「丁稚」（大店では番頭を小番頭・中番頭・大番頭に分ける店もあった）" },
    { id: "iemochi", p: 0.16, short: "家持", label: "家と土地を持つ家持の家", desc: "町に土地と家を持つ、家持の家です。町の本来の構成員として、五人組にも町の寄合にも名を連ねます。", w: 2.5, inc: 1.25, en: 3, src: "Wikipedia「庄屋」（江戸の町の本来の構成員は家持＝町人で、名主はその代表だった）／「五人組 (日本史)」（町では地主・家持を五戸前後で組にした）" },
    { id: "omote", p: 0.22, short: "表店の借家", label: "表通りの店を借りて商う家", desc: "表通りに面した店を借りて、商いをしている家です。店賃は、毎月来ます。", w: 1.2, inc: 1.05, city: 1 },
    { id: "tanagari", p: 0.44, short: "裏長屋の店借", label: "裏長屋の店借の家", desc: "裏長屋の一間を借りて住む家です。便所と井戸は路地で共同、風呂はありません。店賃は大家が集めに来ます。大家は持ち主ではなく、持ち主に雇われた管理人です。ちなみに幕府の決まりでは、町人とは家や土地を持つ者のことで、裏店の借家人は町人に数えられません。", w: 0.2, inc: 0.9, city: 1, src: "Wikipedia「長屋」（共同便所・共同の井戸、風呂はない。「大家」は所有者〈家主〉ではなく、店賃を集め管理を任された者）／「町人」（幕府の定義では地主・家主など居宅を所有する者だけを町人と呼び、町方人口の1割に満たなかった。借家人は町人にあたらない）" },
    { id: "joka", p: 0.12, short: "城下町の小商い", label: "城下町で小商いをする家", desc: "国の城下町で、小さな店を開いている家です。お得意様は、ご家中の武家屋敷です。払いは、盆と暮れです。", w: 0.8, inc: 1, rural: 1 }
  ],
  shokunin: [
    { id: "oyakata", p: 0.18, short: "親方の家", label: "弟子を抱える親方の家", desc: "弟子を何人も住み込ませている職人の親方の家です。弟子は年季奉公で、技は教わるものではなく盗むものだと言われています。", w: 2, inc: 1.3, en: 3, src: "Wikipedia「職人」（親方の許しを得て弟子入りし、年季奉公するのが通例。技は雑用の合間に盗むものとされた）" },
    { id: "shoku", p: 0.52, short: "職人", label: "腕一本の職人の家", desc: "大工や左官、鍛冶や桶屋など、腕一本で食べている職人の家です。", w: 1, inc: 1 },
    { id: "tema", p: 0.30, short: "手間取り", label: "日雇いで手間賃を稼ぐ職人の家", desc: "決まった親方を持たず、呼ばれた普請場で手間賃をもらう家です。雨の日は、稼ぎがありません。", w: 0.25, inc: 0.88 }
  ],
  gyomin: [
    { id: "amimoto", p: 0.08, short: "網元", label: "網と舟を持つ網元の家", desc: "大きな網と舟を持ち、浦の漁場を押さえている網元の家です。獲れた魚のうち、税と経費を引いた四割から七割が網元の取り分です。", w: 3, inc: 1.4, en: 5, src: "Wikipedia「網元」（網元は総漁獲高から税や諸経費を引いた4割から7割を得て、残りを網子で平等に分けた）" },
    { id: "funemochi", p: 0.30, short: "舟持ち", label: "小さな舟を持つ家", desc: "小さな舟を一艘持ち、家族で漁に出る家です。", w: 1, inc: 1 },
    { id: "amiko", p: 0.62, short: "網子", label: "網元に雇われる網子の家", desc: "網元の網を引いて分け前をもらう、網子の家です。網元からの前借りがあり、ほかの浦へは移れません。", w: 0.25, inc: 0.93, src: "Wikipedia「網元」（網元は網子に前貸金を与えて土地に縛り、労働力の移動を禁じるなどした）" }
  ],
  bushi: [
    { id: "joshi", p: 0.06, short: "重臣の家", label: "大名家の重臣（上士）の家", desc: "大名家で代々家老や番頭を出してきた重臣の家です。知行の村からの年貢で暮らします。家中の席順は、生まれた日にだいたい決まっています。", w: 3, inc: 1.8, en: 10, src: "Wikipedia「旗本」（諸藩では100石級を中士と呼ぶことが多かった）／「藩士」" },
    { id: "hanshi", p: 0.50, short: "藩士", label: "大名家の家臣（藩士）の家", desc: "大名家に仕える武士の家です。外に名乗るときは「松平某守家来」と名乗ります。「藩士」という言い方は、まだ一般的ではありません。", w: 1, inc: 1, src: "Wikipedia「藩士」（「藩士」という語は当時一般に使われず、藩外には「松平薩摩守家来 某」と名乗った）" },
    { id: "kachi", p: 0.16, short: "徒士", label: "徒士（かち）の家", desc: "馬に乗らず、徒歩で供をする軽い格の武士の家です。禄は少なく、内職が欠かせません。", w: 0.4, inc: 0.62 },
    { id: "hatamoto", p: 0.10, short: "旗本", label: "将軍家の旗本の家", desc: "将軍にお目見えできる、徳川家直参の旗本の家です。役に就いていなければ小普請に入り、小普請金を納めます。", w: 2, inc: 1.25, en: 6, city: "edo", src: "Wikipedia「旗本」（将軍直臣で1万石未満・御目見以上。寛政年間に約5300人。無役は寄合・小普請に入り小普請金を上納した）" },
    { id: "gokenin", p: 0.18, short: "御家人", label: "将軍家の御家人の家", desc: "将軍にお目見えできない、徳川家直参の御家人の家です。多くは三十俵から八十俵の蔵米取りです。勤め先は、町奉行所の与力・同心や、普請方など。", w: 0.4, inc: 0.6, city: "edo", src: "Wikipedia「御家人」（御目見以下の直参。勘定所・普請方・番士・町奉行所の与力や同心などを務めた。大半は30俵以上80俵未満の蔵米取りだった。18世紀以降、1万7千人の9割が薄給とされる）" }
  ],
  ashigaru: [
    { id: "ashigaru", p: 0.62, short: "足軽", label: "大名家の足軽の家", desc: "大名家の足軽組に属する家です。大小を差し、羽織も着られ、苗字も名乗れます。住まいは足軽長屋です。", w: 1, inc: 1, src: "Wikipedia「足軽」（近世の足軽は大小二刀を帯し羽織を着られ、苗字を許され、長屋に住んだ）" },
    { id: "chugen", p: 0.38, short: "中間", label: "武家に仕える中間の家", desc: "武家屋敷で荷物持ちや供をする中間の家です。刀は一本、着物は紺の看板。百姓の次男が年季で入れ替わる中で、代々の中間は少し古株です。", w: 0.3, inc: 0.85, src: "Wikipedia「武家奉公人」（中間は一刀差し。年季契約や口入れ屋からの雇い入れが多く、百姓の次男以下などが奉公した）" },
  ],
  ronin: [
    { id: "nagaya", p: 0.7, short: "長屋住まい", label: "長屋に住む浪人の家", desc: "主家を離れた浪人の家です。苗字と帯刀は許されていますが、暮らしは町奉行の支配で、町人と変わりません。細かい手作業の内職で食べています。", w: 0.3, inc: 0.95, city: 1, src: "Wikipedia「浪人」（士籍は失ったが苗字帯刀は許され、日常は町奉行の支配下。多くは貧しく借家でその日暮らしだった）" },
    { id: "shisho", p: 0.3, short: "手習い師匠", label: "手習いを教える浪人の家", desc: "町の子に読み書きを教えて暮らす浪人の家です。手習い子の束脩が、家計の柱です。", w: 0.8, inc: 1.1, en: 3, src: "Wikipedia「浪人」（町道場を開いたり、寺子屋の師匠となったりして身を立てる者もいた）／「束脩」（入門の際に弟子が師匠に納めた金銭や飲食物）" }
  ],
  kuge: [
    { id: "sekke", p: 0.12, short: "摂家・清華", label: "摂家・清華家の家", desc: "公家の中でも最も家格の高い家です。ほとんどの公家は、いずれかの摂家の門流に属しています。家格で米は炊けませんが、炊く米の量は少し多めです。", w: 2, inc: 1.25, en: 10, src: "Wikipedia「公家」（堂上家の家格。ほとんどの堂上家はいずれかの摂家の門流とされた）" },
    { id: "dojo", p: 0.58, short: "平堂上", label: "昇殿を許された堂上家", desc: "代々、御所の清涼殿に昇ることを許された堂上家です。家業の和歌や装束、有職故実が、何よりの財産です。", w: 1, inc: 1, src: "Wikipedia「堂上家」（清涼殿の殿上間に昇殿する資格を世襲した家柄）" },
    { id: "jige", p: 0.30, short: "地下家", label: "昇殿を許されない地下家", desc: "堂上家の家司などを務める、地下（じげ）の家です。位はあっても、御所の殿上には上がれません。", w: 0.4, inc: 0.8, en: -3, src: "Wikipedia「公家」（地下家には六位から四位の諸大夫、六位程度の侍などがあり、堂上家の家司を務めた）" }
  ],
  shinshoku: [
    { id: "shake", p: 0.40, short: "社家", label: "代々神社に仕える社家", desc: "代々、土地の神社の祭りを受け持ってきた社家です。神職の作法は、京の吉田家の許しが要ることになっています。", w: 1.2, inc: 1.05, en: 3, src: "Wikipedia「社家」（特定神社の奉祀を世襲した家）／「吉田神道」（寛文5年＝1665年の諸社禰宜神主法度で、吉田家が神道本所とされた）" },
    { id: "monto", p: 0.45, short: "真宗の寺", label: "浄土真宗の寺の家", desc: "村の浄土真宗の寺の家です。真宗の僧は妻を持つので、寺は親から子へ継がれます。檀家の葬式と法事が、暮らしの柱です。", w: 1, inc: 1, src: "Wikipedia「檀家制度」（檀家は葬祭供養を檀那寺に任せて布施を払った）／「浄土真宗」（僧侶にも肉食妻帯が許された。明治まで、表立って妻帯の許される宗派は真宗のみ）" },
    { id: "oshi", p: 0.15, short: "御師", label: "伊勢の御師の家", desc: "伊勢神宮に参る人を泊め、祈祷と案内をする御師の家です。国々の講に暦やお札を配って回り、参宮の客を待ちます。身分は、百姓と神職のあいだです。", w: 2, inc: 1.2, en: 4, kuni: "伊勢", src: "Wikipedia「御師」（参詣者の祈祷・案内・宿泊の世話をした。江戸時代には百姓と神職の中間の身分とされ、伊勢・富士を中心に発達した）" }
  ],
  geino: [
    { id: "yakusha", p: 0.45, short: "芝居の家", label: "芝居町の役者の家", desc: "官許の芝居小屋に出る役者の家です。舞台の上では殿様も演じますが、身分の上では、ずっと下に見られています。", w: 1.3, inc: 1.1, en: 2, city: 1, src: "Wikipedia「歌舞伎」（江戸では延宝の初めまでに中村座・市村座・森田座・山村座の四座が官許の芝居小屋とされた）／「歌舞伎役者」（江戸時代、役者は身分上差別された）" },
    { id: "joruri", p: 0.20, short: "浄瑠璃の家", label: "人形浄瑠璃の一座の家", desc: "三味線と語りに合わせて人形を遣う、人形浄瑠璃の一座の家です。", w: 1, inc: 1, region: "kamigata", src: "Wikipedia「人形浄瑠璃」（1684年、竹本義太夫が大坂に竹本座を建てた）" },
    { id: "misemono", p: 0.35, short: "見世物の家", label: "見世物と大道芸の家", desc: "盛り場の小屋がけで見世物を出したり、往来で芸を見せたりする家です。客は珍しいものが好きで、飽きるのも早い。", w: 0.4, inc: 0.92, city: 1, src: "Wikipedia「見世物」（江戸期には貝細工の見世物が代名詞的存在。孔雀茶屋なども）" }
  ],
  // かわた（長吏）と非人：幕府の公文書では「穢多」と書かれた（1644年以降）。差別された身分だが、生業と組織を持って暮らしていた
  kawata: [
    { id: "kawata", p: 0.68, short: "かわた（長吏）の村", label: "かわた（長吏）の村の家", desc: "村はずれの川べりに家並みを持つ、かわた（長吏）の村の家です。死んだ牛馬を引き取って皮をなめし、草履や雪駄を作ります。田畑を耕して年貢を納めてもいます。ほかの村の者との付き合いや、住む場所は、決まりで縛られています。", w: 1, inc: 1, src: "Wikipedia「穢多」（斃牛馬の処理と皮革の加工、草履・雪駄づくり、刑吏や番人の役などを家業とした。一般人との交際や居住地を制限された。田畑を耕し年貢を納めている例もある。「かわた」とも呼ばれた）" },
    { id: "hinin", p: 0.32, short: "非人小屋", label: "非人小屋に抱えられた家", desc: "非人小屋の頭に抱えられた、非人の家です。家々の門口で物をもらう勧進が生業で、町の木戸の番や牢屋の下働きも務めます。生まれながらの非人のほか、罰として非人に落とされた者もいます。ほかの身分の者とは、火の貸し借りもできない決まりです。", w: 0.2, inc: 0.88, city: 1, src: "Wikipedia「非人」（抱非人は非人小屋頭に抱えられて小屋に定住した。生業は勧進で、番非人や行刑の下役も務めた。刑罰としての非人手下もあった。非人身分とそれ以外では火の貸し借りができないなどの差別があった〈Wikipedia「穢多」〉）" }
  ]
};
// 宿世（前世の行い）による生まれの傾き。k>0 で恵まれた生まれ、k<0 で苦しい生まれに傾く
const BIRTH_GOOD = { kawata: -0.9, geino: -0.4, hyakusho: -0.3, gyomin: -0.3, shokunin: -0.1, chonin: 0, ronin: -0.2, ashigaru: 0.1, shinshoku: 0.3, bushi: 0.7, kuge: 1 };
const TIER_RICH = ["shoya", "oodana", "iemochi", "oyakata", "amimoto", "joshi", "hatamoto", "sekke", "oshi", "shisho"], TIER_POOR = ["mizunomi", "tanagari", "tema", "amiko", "kachi", "gokenin", "chugen", "jige", "misemono", "hinin", "nagaya"];
function shukuK(shuku) { return clamp(shuku || 0, -100, 100) / 100 * Math.log(3); }
function tierObj(t, year, wMul) { return { id: t.id, short: t.short, label: t.label, desc: typeof t.desc === "function" ? t.desc(year) : t.desc, src: typeof t.src === "function" ? t.src(year) : t.src, share: t.p, wMul, inc: t.inc, en: t.en || 0, flags: t.flags || {}, region: t.region, city: t.city, rural: t.rural, kuni: t.kuni }; }
function tierById(st, id, year) {
  const t = (TIERS[st] || []).find(x => x.id === id);
  return t ? tierObj(t, year, t.w) : undefined;
}
function pickTier(st, year, k) {
  const list = TIERS[st] && TIERS[st].filter(x => !x.from || (year || 9999) >= x.from);
  if (!list || !list.length) return null;
  const tg = (x) => TIER_RICH.includes(x.id) ? 1 : TIER_POOR.includes(x.id) ? -1 : 0;
  const t = wpick(list.map(x => Object.assign({}, x, { w: x.p * Math.exp((k || 0) * 0.7 * tg(x)), wMul: x.w })));
  return tierObj(t, year, t.wMul);
}
function tierId(s) { return s.tier && s.st === s.birthStatus ? s.tier.id : null; }

/* ---------------- 官位（公家の位階） ---------------- */
const RANKS = ["無位","少初位","大初位","従八位","正八位","従七位","正七位","従六位","正六位",
  "従五位下","従五位上","正五位","従四位","正四位","従三位","正三位","従二位","正二位","従一位","正一位"];
function rankIncome(r) {
  if (r < 9) return 0;
  return 0.9 * Math.pow(r - 8, 1.15);
}

/* ---------------- 年齢別の基礎死亡率（年あたり） ---------------- */
// 宗門改帳による村の生命表に合わせた（Wikipedia「江戸時代の日本の人口統計」：美濃国安八郡西条村 1773〜1869年〈速水融 1992〉
// 乳児死亡率200‰を仮定して、出生時平均余命 男36.8年・女36.7年、満5歳 48.9／49.8年、満15歳 43.5／43.1年）。
// 飢饉・疫病・災害・出来事による死と、体の弱りによる上乗せ（hpMult。大人の平均で1.15倍ほど）がこの上に乗るので、基礎の値は少し低めにしてある。江戸や上方の町はこれより死にやすい（runYear の CITY_HAZ）
function baseHazard(a) {
  if (a === 0) return 0.19;
  if (a < 5) return 0.042;
  if (a < 10) return 0.009;
  if (a < 15) return 0.005;
  if (a < 30) return 0.0055;
  if (a < 40) return 0.0068;
  if (a < 50) return 0.0102;
  if (a < 60) return 0.019;
  if (a < 70) return 0.042;
  if (a < 80) return 0.095;
  return 0.2;
}
// 町（江戸・上方）の死にやすさ。江戸の人骨からの推計では出生時平均余命は20年ほどで、農村よりずっと短い（「都市アリ地獄説」）
const CITY_HAZ = 1.3;
function naturalCause(s) {
  const a = s.age, rich = isNoble(s) || (s.st === "bushi" && !["kachi", "gokenin"].includes(tierId(s))) || tierId(s) === "oodana";
  const town = isCity(s);
  if (a < 5) return wpick([
    { w: 30, c: "痢病（下痢）", d: "ありふれたお腹の病でした。熱と下痢が、何日も続きました。" },
    { w: 22, c: "咳の病", d: "ただの咳でした。ただの咳で、十分でした。" },
    { w: 16, c: "疱瘡（天然痘）", d: "誰もが一度はかかる病でした。一度で、終わりました。" },
    { w: 14, c: "疳の病", d: "夜泣きがひどく、やせていきました。虫のせいだと言われました。" },
    { w: rich ? 2 : 12, c: "飢え", d: "母の乳が、足りませんでした。" }
  ]);
  if (a < 15) return wpick([
    { w: 26, c: "痢病（下痢）", d: "井戸の水が悪かったのかもしれません。誰にも分かりませんでした。" },
    { w: 20, c: "麻疹（はしか）", d: "高い熱と発疹のあと、咳が胸に入りました。" },
    { w: 14, c: "疱瘡（天然痘）", d: "疱瘡神よけに、赤いものを身につけさせていました。効くはずでした。" },
    { w: s.st === "gyomin" ? 30 : 10, c: "溺死", d: "川（あるいは海）は、いつも通りそこにありました。" },
    { w: 10, c: "瘧（おこり）", d: "熱と震えを繰り返す病でした。" }
  ]);
  if (a < 50) return wpick([
    { w: 24, c: "痢病（下痢）", d: "大人でも、普通に死ぬ病でした。" },
    { w: 18, c: "労咳（肺の病）", d: "長く咳が続き、痩せていきました。" },
    { w: town ? 18 : 4, c: "脚気", d: "白い米ばかり食べていました。足がむくみ、最後は胸に来ました。" },
    { w: 12, c: "流行り風邪", d: "江戸でも村でも、毎年のように流行っていました。" },
    { w: 10, c: "傷が膿んで", d: "小さな傷でした。薬は、ありませんでした。" },
    { w: 8, c: "瘧（おこり）", d: "熱が引いたと思うと、また熱が出ました。それを繰り返しました。" },
    { w: s.st === "gyomin" ? 14 : 3, c: "海難", d: "その日の海は、朝だけ穏やかでした。" }
  ]);
  return wpick([
    { w: a >= 62 ? 40 : 8, c: "老衰", d: "この時代としては、かなりの大往生です。" },
    { w: 20, c: "中風（卒中）", d: "朝、起きてきませんでした。" },
    { w: 14, c: "労咳（肺の病）", d: "長く咳が続いていました。" },
    { w: 12, c: "痢病（下痢）", d: "年を取ると、お腹の病はなおさら命取りでした。" },
    { w: town ? 10 : 2, c: "脚気", d: "白い米が食べられる暮らしの、ささやかな代償でした。" },
    { w: rich ? 10 : 3, c: "腫れ物", d: "背中にできた腫れ物が、なかなか治りませんでした。" }
  ]);
}
// 体が尽きたとき（体0）：その年のうちに死ぬ。死因は、その年の事情から
function exhaustedDeath(s) {
  s.hp = 0;
  const t = s.ytags || new Set();
  if (t.has("famine") || t.has("bad_harvest") || s.flags.noSeedY === s.year) return { cause: "飢え", desc: "最後に食べたのは、草の根を煮たものでした。" };
  if (s.st === "yujo") return { cause: "病と疲れ", desc: "年季明けまで、あと少しでした。" };
  if (s.age < 5) return { cause: "衰弱", desc: "乳が、足りませんでした。" };
  if (s.age >= 60) return { cause: "老衰", desc: "体が、もう持ちませんでした。" };
  return { cause: "衰弱", desc: "体が、もう持ちませんでした。" };
}

/* ---------------- 名前（名付けの慣習は史料・研究の実例にならう） ---------------- */
const NM = {
  // 武家の幼名（Wikipedia「幼名」：松寿丸・幸鶴丸・虎寿丸・鶴丸・犬千代・鶴千代・五郎太・長福丸・亀童丸など。竹千代は将軍家のものなので使わない）
  boy: ["松寿丸", "幸鶴丸", "虎寿丸", "鶴丸", "犬千代", "鶴千代", "五郎太", "長福丸", "亀童丸", "鶴松"],
  // 庶民の男の子：生まれ順の太郎・次郎…（Wikipedia「仮名 (通称)」）。農民の名も幼名と呼ばれるが、諱はつけない（Wikipedia「幼名」）
  order: ["太郎", "次郎", "三郎", "四郎", "五郎", "六郎"],
  // 大人の通称：記録に残る江戸の庶民・武士の名の一字目と、官職風の「〜兵衛」「〜右衛門」「〜助」など（Wikipedia「仮名 (通称)」）
  // 庄三郎・又四郎（白子屋）、清十郎（お夏清十郎）、甚右衛門（庄司甚右衛門）、平蔵（男谷平蔵）、善七（車善七）、宗兵衛（名主の大石宗兵衛）、市兵衛（須原屋市兵衛）、長兵衛、九兵衛、茂左衛門、惣五郎、与五郎、忠左衛門
  pre: ["庄", "又", "清", "甚", "平", "善", "宗", "市", "長", "九", "茂", "惣", "与", "忠"],
  suf: ["兵衛", "右衛門", "左衛門", "助", "蔵", "七", "三郎", "四郎", "十郎", "五郎"],
  // 武家の通称の型（〜之助・〜之丞・〜之進など。Wikipedia「仮名 (通称)」）
  bukeSuf: ["右衛門", "左衛門", "兵衛", "之助", "之丞", "之進", "太夫", "郎"],
  // 武家の名字（このゲームの架空の家。地名風の名字を使う）
  myoji: ["山田", "中村", "岡部", "長田", "小川", "大井", "野村", "堀田", "上野", "下田", "森本", "石原", "高木", "村上", "杉山", "今井"],
  // 武家の諱の字
  imi1: ["正", "忠", "久", "勝", "信", "重", "直", "政", "利", "俊"],
  imi2: ["房", "次", "清", "長", "興", "成", "明", "孝", "延", "道"],
  // 公家の家名（五摂家と、江戸時代も続いた堂上家）
  kugeHouse: { sekke: ["近衛", "九条", "二条", "一条", "鷹司"], dojo: ["三条西", "中御門", "山科", "勧修寺", "日野", "飛鳥井"], jige: ["上田", "林", "小野", "高橋"] },
  kuge1: ["基", "公", "実", "資", "言", "宣", "経", "忠"], kuge2: ["熙", "長", "房", "春", "胤", "教", "光", "陳"],
  // 女性の名：記録に残る江戸の女性にならう（お夏〈お夏清十郎〉、お初〈曽根崎心中〉、お熊と母のつね〈白子屋〉、いく〈日本初の牛痘種痘を受けた娘〉、千代〈加賀千代女〉、多勢〈松尾多勢子〉、もと〈野村望東尼〉）
  girl: ["お夏", "お初", "おつね", "おいく", "お千代", "お多勢", "おもと", "お熊"],
  hime: ["大姫", "中姫", "三の姫", "四の姫", "五の姫", "六の姫", "七の姫", "八の姫", "九の姫", "十の姫"],
  // 僧の法名の字（沢庵宗彭、白隠慧鶴、盤珪永琢、隠元隆琦）
  monk1: ["宗", "慧", "永", "隆", "玄", "了"], monk2: ["彭", "鶴", "琢", "琦", "道", "然"]
};
let AVOID = [];
function pickN(pool) { const free = pool.filter(x => !AVOID.includes(x)); return pick(free.length ? free : pool); }
function twoChars(pool, first, pool2) {
  const a = first || pick(pool);
  const p2 = pool2 || pool;
  let b = pick(p2); let g = 0;
  while (b === a && g++ < 10) b = pick(p2);
  return a + b;
}
function commonKana() { let n = pick(NM.pre) + pick(NM.suf), g = 0; while (AVOID.includes(n) && g++ < 10) n = pick(NM.pre) + pick(NM.suf); return n; }
function bukeKana(ord) { const o = clamp(ord == null ? Math.floor(R() * 3) : ord, 0, 5); return R() < 0.4 ? NM.order[o] + (R() < 0.5 ? "左衛門" : "兵衛") : pick(NM.pre) + pick(NM.bukeSuf); }
// 人の名前を作る
function makeName(st, sex, year, region, opt) {
  opt = opt || {};
  AVOID = opt.avoid || [];
  const nm = { uji: "", child: "", kana: "", adult: "", call: "", given: "" };
  const m = sex === "m";
  if (st === "kuge") {
    const pool = opt.tier === "sekke" ? NM.kugeHouse.sekke : opt.tier === "jige" ? NM.kugeHouse.jige : NM.kugeHouse.dojo;
    nm.uji = opt.uji || pick(pool);
    if (m) { nm.child = pickN(NM.boy); nm.tsuji = opt.tsuji || pick(NM.kuge1); }
    else { nm.call = opt.call || NM.hime[0]; nm.callUji = 1; }
    return nm;
  }
  if (st === "bushi" || st === "ashigaru" || st === "ronin") {
    nm.uji = opt.uji || pick(NM.myoji);
    if (m) { nm.child = st === "bushi" ? pickN(NM.boy) : NM.order[clamp(opt.ord || 0, 0, 5)]; nm.kana = bukeKana(opt.ord); nm.tsuji = opt.tsuji || pick(NM.imi1); }
    else { nm.call = pickN(NM.girl); if (st === "bushi") nm.callUji = 1; }
    return nm;
  }
  // 庶民（百姓・町人・職人・漁民・社家・芸人・かわた・非人）：名字は公には名乗らない
  if (m) { nm.child = NM.order[clamp(opt.ord || 0, 0, 5)]; nm.kana = opt.kana || commonKana(); }
  else nm.call = pickN(NM.girl);
  return nm;
}
function adultNm(st, sex, year, region, opt) {
  const nm = makeName(st, sex, year, region, opt);
  if (sex === "m" && st === "kuge" && nm.tsuji && !nm.adult) nm.adult = twoChars(null, nm.tsuji, NM.kuge2);
  if (sex === "m" && nm.tsuji && st !== "kuge" && !nm.imina) nm.imina = twoChars(null, nm.tsuji, NM.imi2);
  nm.grown = 1;
  return nm;
}
// 表示名。age は満
function nameOf(nm, age, sex) {
  if (!nm) return "";
  if (nm.dharma) return nm.dharma;
  if (nm.servant) return nm.servant;
  if (nm.stage) return nm.stage;
  if (age < 15 && nm.child && !nm.grown) return nm.child;
  if (nm.call) return (nm.uji && nm.callUji ? nm.uji + "家の" : "") + nm.call;
  if (nm.adult) return (nm.uji ? nm.uji + " " : "") + nm.adult;
  if (nm.kana) return (nm.uji && nm.showUji !== false ? nm.uji + " " : "") + nm.kana;
  if (nm.given) return nm.given;
  return nm.child || "";
}
function myName(s) { return s.nm && s.nm.custom ? s.nm.custom : nameOf(s.nm, s.age, s.sex); }
function renameSelf(s, how) {
  if (how && how.custom != null) { const t = String(how.custom).trim().slice(0, 12); s.nm.custom = t || null; }
  else { const old = s.nm || {}; s.nm = makeName(s.birthStatus, s.sex, s.birthYear, s.birthRegion, { tier: s.tier && s.tier.id, avoid: [myName(s)], uji: old.uji, ord: 0 }); if (old.callUji) s.nm.callUji = 1; }
  s.logs[0].t = s.logs[0].t.replace(/名は「[^」]*」。/, "名は「" + myName(s) + "」。");
  return myName(s);
}
function spouseName(s) { return s.spouse ? nameOf(s.spouse.nm, 30, s.sex === "m" ? "f" : "m") : ""; }
function childName(c, year) { return nameOf(c.nm, year - c.y, c.sex); }
// 節目で名が変わる（元服・一人前・出家）
function nameMilestones(s) {
  const nm = s.nm; if (!nm) return;
  const m = s.sex === "m";
  if (m && s.age >= 15 && !nm.grown && s.st !== "so") {
    nm.grown = 1;
    if (s.birthStatus === "kuge" && nm.tsuji) {
      nm.adult = twoChars(null, nm.tsuji, NM.kuge2);
      log(s, "元服して、幼名の「" + nm.child + "」を改め、「" + nm.uji + " " + nm.adult + "」と名乗ることになりました。", "choice");
    } else if (nm.tsuji && ["bushi", "ashigaru", "ronin"].includes(s.birthStatus)) {
      nm.imina = nm.imina || twoChars(null, nm.tsuji, NM.imi2);
      log(s, "元服して前髪を落とし、通称を「" + nm.kana + "」、諱を「" + nm.imina + "」としました。人から呼ばれるのは、通称のほうです。諱は、書状の署名くらいにしか使いません。", "choice", "Wikipedia「仮名 (通称)」（諱を呼ぶことを避けるために用いた通称）");
    } else if (nm.kana) {
      log(s, "一人前になり、名を「" + nm.child + "」から「" + nm.kana + "」に改めました。", "choice", "Wikipedia「仮名 (通称)」（「〜兵衛」「〜左衛門」「〜右衛門」「〜助」など。町人にも助と名乗る者がいた）");
    }
  }
  if (s.st === "so" && !nm.dharma) {
    nm.secular = nameOf(nm, s.age, s.sex);
    nm.dharma = s.sex === "f" ? pick(["妙", "貞", "蓮", "慈"]) + pick(["順", "心", "月", "清"]) + "尼" : twoChars(null, pick(NM.monk1), NM.monk2);
    log(s, "法名を「" + nm.dharma + "」としました。", "choice");
  }
}

/* ---------------- 状態 ---------------- */
function placeRegion(st, tier) {
  const rural = () => wpick(RURAL_REGIONS.map(x => ({ w: x.w, k: x.k }))).k;
  if (st === "kuge") return "kamigata";
  if (tier && tier.region) return tier.region;
  if (tier && tier.city === "edo") return "edo";
  if (tier && tier.city) return R() < 0.62 ? "edo" : "kamigata";
  if (tier && tier.rural) return rural();
  if (st === "chonin") return R() < 0.6 ? (R() < 0.6 ? "edo" : "kamigata") : rural();
  if (st === "shokunin") return R() < 0.55 ? (R() < 0.6 ? "edo" : "kamigata") : rural();
  if (st === "ronin" || st === "geino") return R() < 0.6 ? "edo" : "kamigata";
  return rural();
}
function newLife(opt) {
  opt = opt || {};
  if (opt.heir) return lifeFromHeir(opt.heir);
  let st = opt.status;
  const kk = shukuK(opt.shuku);
  if (!st) {
    const ws = BIRTH_KEYS.map(k => STATUS[k].p * Math.exp(kk * BIRTH_GOOD[k]));
    const tot = ws.reduce((a, b) => a + b, 0);
    const r = R() * tot; let acc = 0; st = "hyakusho";
    for (let i = 0; i < BIRTH_KEYS.length; i++) { acc += ws[i]; if (r < acc) { st = BIRTH_KEYS[i]; break; } }
  }
  const sex = opt.sex || (R() < 0.5 ? "m" : "f");
  const def = STATUS[st];
  const year = opt.year || (1590 + Math.floor(R() * 251)); // 1590〜1840
  const tier = opt.tier === undefined ? pickTier(st, year, kk) : opt.tier;
  const region = placeRegion(st, tier);
  const s = {
    birthStatus: st, st, sex, region, birthRegion: region, birthYear: year, year, age: 0,
    hp: Math.round(rnd(40, 68)),
    sai: def.noble ? 16 : (st === "bushi" ? 8 : st === "shinshoku" ? 6 : 2),
    en: def.noble ? 28 : (st === "bushi" ? 18 : st === "shinshoku" ? 14 : (st === "kawata" ? 6 : 8)),
    toku: 8,
    wealth: def.w0 * rnd(0.7, 1.3),
    rank: 0, married: false, spouseAlive: false, marriages: 0,
    children: [], plan: null, planAge: -1,
    flags: {}, queue: [], prepared: false, alive: true, cause: null, causeDesc: "",
    logs: [], yearLogs: [], branchThisYear: false,
    mem: {}, seenT: {},
    origin: st,
    birthP: def.p
  };
  if (tier && tier.kuni) s.birthKuni = { n: tier.kuni };
  else if (!isCity(s) && KUNI[s.birthRegion]) {
    const pool = st === "gyomin" ? KUNI[s.birthRegion].filter(k => !INLAND.includes(k.n)) : KUNI[s.birthRegion];
    s.birthKuni = pick(pool.length ? pool : KUNI[s.birthRegion]);
  }
  if (!isCity(s) && (["bushi", "ashigaru"].includes(st) || (st === "chonin") || (st === "shokunin" && R() < 0.6))) s.flags.joka = 1; // 城下町に住む
  s.shuku = opt.shuku || 0;
  s.nm = opt.nm || makeName(st, sex, year, s.region, { tier: tier && tier.id, ord: Math.floor(R() * 3) });
  if (tier) {
    s.tier = tier;
    s.wealth *= tier.wMul;
    s.en = clamp(s.en + tier.en, 0, 100);
    Object.assign(s.flags, tier.flags);
  }
  s.kin = makeKin(s);
  // 公家と重臣・旗本の子は乳母に育てられる
  if (def.noble || ["joshi", "hatamoto"].includes(tier && tier.id)) {
    const msex = R() < 0.5 ? "m" : "f";
    s.menoto = { childNm: adultNm("hyakusho", msex, year, s.region, { ord: 0 }), childSex: msex, alive: true };
  }
  s.logs.push({ age: 0, year, t: birthText(s) + (s.tier ? "暮らし向きは「" + s.tier.label + "」。" : "") + "名は「" + myName(s) + "」。" + kinIntro(s), k: "birth", src: s.tier && s.tier.src });
  if (opt.guardChild) { s.guardChild = true; s.logs.push({ age: 0, year, t: GUARD_TEXT, k: "n", src: GUARD_SRC }); }
  return s;
}
function kinIntro(s) {
  if (!s.kin) return "";
  const f = s.kin.find(k => k.rel === "父"), m = s.kin.find(k => k.rel === "母");
  const g = s.kin.filter(k => k.side && k.alive);
  const one = (k, rel) => !k ? "" : rel + "は" + (kinName(k) ? "「" + kinName(k) + "」（数え" + (k.age + 1) + "）" : "数え" + (k.age + 1)) + (k.alive ? "" : "（すでに亡い）");
  return [one(f, "父"), one(m, "母")].filter(Boolean).join("、") + "。" + (g.length ? g.map(x => x.side + "の" + x.rel).join("・") + "も健在です。" : "祖父母は、もういません。");
}
function placeText(s) { const k = s.birthKuni; return (s.region === "kamigata" ? (s.st === "kuge" ? "京" : "上方") : REGION[s.region]) + (k && s.region === s.birthRegion && !isCity(s) ? "の" + k.n + (s.flags.joka ? "の城下町" : "") : ""); }
function birthText(s) {
  return warekiFull(s.year) + "（" + s.year + "年）、" + placeText(s) + "にて、" + STATUS[s.st].birth[s.sex === "m" ? 0 : 1] + "として生まれる。";
}
function birthLabel(s) { return STATUS[s.birthStatus].birth[s.sex === "m" ? 0 : 1]; }
function isNoble(s) { return s.st === "kuge"; }
function isOfficial(s) { return s.st === "kuge" && s.sex === "m" && s.flags.genpuku && tierId(s) !== "jige"; }
function isRural(s) { return !isCity(s) && !s.flags.joka && ["hyakusho", "gyomin", "kawata", "shinshoku", "mushuku", "shokunin"].includes(s.st); }
function isCommoner(s) { return ["hyakusho", "gyomin", "chonin", "shokunin", "mushuku", "geino", "kawata"].includes(s.st); }
function log(s, t, k, src) { s.yearLogs.push({ age: s.age, year: s.year, t, k: k || "n", src }); }
function addRisk(s, p, cause, desc) { (s.risks = s.risks || []).push({ p, cause, desc }); }
function adj(s, o) {
  if (o.hp) { s.hp = clamp(s.hp + o.hp, 0, 100); if (s.hp <= 0 && s.alive) s.hpZeroY = s.year; } // 体が尽きた年を覚える（その年のうちに死ぬ）
  if (o.sai) s.sai = clamp(s.sai + o.sai, 0, 100);
  if (o.en) s.en = clamp(s.en + (o.en > 0 && s.en > 60 ? o.en * Math.max(0.2, 1 - (s.en - 60) / 45) : o.en), 0, 100);
  if (o.toku) s.toku = clamp(s.toku + o.toku, 0, 100);
  if (o.w) s.wealth += o.w;
}
function sc(s) {
  if (s.st === "bushi") { const t = tierId(s); return t === "joshi" ? 12 : t === "hatamoto" ? 9 : (t === "kachi" || t === "gokenin") ? 2.5 : 5; }
  if (s.st === "kuge") return tierId(s) === "jige" ? 4 : 9;
  return STATUS[s.st].sc || 1;
}
function fmtW(w) {
  const a = Math.abs(w);
  const v = a >= 100 ? Math.round(a) : (a >= 10 ? a.toFixed(0) : a.toFixed(1));
  return (w < 0 ? "−" : "") + v;
}

/* ---------------- 過ごし方（いつでも変えられる） ---------------- */
const MARRY_PLAN = (m) => ({ id: "p_en", label: m ? "嫁取りの話を探す" : "縁談を待つ", desc: "縁↑ 結婚↑", eff: { en: 2, marry: 0.25 } });
// 過ごし方：身分の過ごし方に、職（手習い師匠・医者など）の過ごし方を足す
function plansFor(s) {
  const o = plansBase(s), J = s.age >= 15 && jobOf(s);
  return J ? J.plans.map(p => Object.assign({}, p)).concat(o) : o;
}
function plansBase(s) {
  const a = s.age, m = s.sex === "m", tid = tierId(s), f = s.flags;
  if (s.st === "yujo") {
    const o = [
      { id: "y_kyaku", label: "客を取り、年季を早く明ける", desc: "年季↑↑ 体↓↓ 病の危険", eff: { hp: -1.6, risk: 0.006, riskC: "瘡毒（梅毒）", riskD: "廓の中で、多くの遊女がかかる病でした。" } },
      { id: "y_gei", label: "芸事と手習いを磨く", desc: "才↑↑ 位が上がりやすい", eff: { sai: 2.5, hp: -0.3 } },
      { id: "y_inori", label: "廓の稲荷に手を合わせる", desc: "徳↑", eff: { toku: 2 } }
    ];
    return o;
  }
  if (a < 15) {
    if (isNoble(s)) return [
      { id: "c_kanseki", label: "四書の素読と手習いをする", desc: "才↑↑", eff: { sai: 3.5, hp: -0.3 } },
      { id: "c_waka", label: "和歌と家の作法を習う", desc: "才↑ 縁↑", eff: { sai: 2, en: 2 } },
      { id: "c_play", label: "庭で遊びに明け暮れる", desc: "体↑ 縁↑", eff: { hp: 1.5, en: 1 } }
    ];
    if (isSamurai(s) || s.st === "ronin") return [
      { id: "c_sodoku", label: s.st === "bushi" && !isCity(s) ? "藩校に通い、四書の素読をする" : "四書の素読と手習いをする", desc: "才↑↑", eff: { sai: 3.2, hp: -0.2 } },
      { id: "c_bu", label: m ? "剣術と弓の稽古をする" : "薙刀の稽古をする", desc: "体↑ 縁↑", eff: { hp: 1.5, en: 1 } },
      { id: "c_play", label: "屋敷のまわりで遊ぶ", desc: "体↑ 川や堀が危ない", eff: { hp: 1.8, risk: 0.003, riskC: "溺死", riskD: "夏の堀でした。" } }
    ];
    return [
      { id: "c_help", label: m ? "親の仕事を手伝う" : "子守と家の手伝いをする", desc: "財↑ 体↓", eff: { inc: 0.12, hp: -0.3 } },
      { id: "c_run", label: isCity(s) ? "路地で走り回る" : "野山を走り回る", desc: "体↑ " + (isCity(s) ? "往来が危ない" : "川や崖が危ない"), eff: { hp: 1.8, risk: 0.004, riskC: isCity(s) ? "大八車にひかれて" : "溺死", riskD: isCity(s) ? "角を曲がってきた大八車は、止まれませんでした。" : "夏の川遊びでした。" } },
      { id: "c_tera", label: "寺子屋（手習い）に通う", desc: "才↑ 徳↑ 財↓（束脩）", eff: { sai: 2.6, toku: 0.5, inc: -0.05 } }
    ];
  }
  if (s.st === "so") {
    const sect = f.sect;
    const o = [
      { id: "s_shugyo", label: sect === "zen" || sect === "obaku" ? "坐禅と作務に打ち込む" : "勤行と修行に打ち込む", desc: "徳↑↑ 体↓", eff: { toku: 4, hp: -0.8 } },
      { id: "s_hoji", label: "檀家を回って法事と葬式を務める", desc: "財↑ 縁↑", eff: { inc: 0.6, en: 2, toku: 0.5 } },
      { id: "s_gaku", label: "経典と学問に励む", desc: "才↑↑", eff: { sai: 3, en: 0.5 } },
      { id: "s_kanjin", label: "堂の修理のために勧進して回る", desc: "縁↑ 体↓", eff: { en: 2.5, toku: 1, hp: -0.6, inc: 0.1 } }
    ];
    if (!m) o.push({ id: "s_bodai", label: "亡き人の菩提を弔う", desc: "徳↑↑", eff: { toku: 3 } });
    if (m && sect === "shin" && !s.married && a < 40) o.push(MARRY_PLAN(true));
    if (m && sect === "nichiren") o.push({ id: "s_dangi", label: "辻や講で題目を説く", desc: "縁↑ 檀家↑", eff: { en: 2, toku: 1 } });
    return o;
  }
  if (s.st === "mushuku") {
    const o = [
      { id: "m_hiyatoi", label: "日雇いで食いつなぐ", desc: "財↑ 体↓", eff: { inc: 0.3, hp: -0.8 } },
      { id: "m_tera", label: "寺の軒先を借り、托鉢のまねをする", desc: "徳↑ 財↓", eff: { toku: 2, inc: -0.2 } },
      { id: "m_bakuchi", label: "賭場に出入りする", desc: "財が大きく増えたり減ったり 徳↓ 危ない", eff: { gamble: 1, toku: -2, risk: 0.012, riskC: "賭場の喧嘩で", riskD: "勝った夜でした。" } }
    ];
    if (f.yoseba) o.unshift({ id: "m_yoseba", label: "寄場で手に職をつける", desc: "才↑↑ 縁↑", eff: { sai: 2.5, en: 1.5, hp: -0.3 } });
    return o;
  }
  if (s.st === "bushi") {
    if (!m) {
      const o = [
        { id: "bf_ie", label: "家の切り盛りをする", desc: "財↑ 縁↑", eff: { inc: 0.12, en: 1.2 } },
        { id: "bf_te", label: "和歌と手習いに親しむ", desc: "才↑↑", eff: { sai: 3 } },
        { id: "bf_naishoku", label: "機を織り、内職で家計を助ける", desc: "財↑ 体↓", eff: { inc: 0.2, hp: -0.5 } },
        { id: "bf_bud", label: "仏道に励む", desc: "徳↑↑", eff: { toku: 3.5 } }
      ];
      if (f.oku) o.unshift({ id: "bf_oku", label: "奥の勤めに精を出す", desc: "縁↑↑ 才↑", eff: { en: 2.5, sai: 1 } });
      if (!s.married && a < 30) o.push(MARRY_PLAN(false));
      return o;
    }
    const lowly = ["kachi", "gokenin"].includes(tid);
    const o = [
      { id: "b_tsutome", label: "役目に精勤する", desc: "奉公の功↑ 縁↑", eff: { en: 1.5 } },
      { id: "b_bu", label: "剣術と弓馬の稽古に励む", desc: "体↑ 縁↑", eff: { hp: 1, en: 1 } },
      { id: "b_gaku", label: "学問（儒学）に励む", desc: "才↑↑ 奉公の功↑", eff: { sai: 3 } },
      { id: "b_tsukiai", label: "上役への付け届けと付き合いを欠かさない", desc: "縁↑↑ 財↓", eff: { en: 3, inc: -0.15 } }
    ];
    if (lowly || s.wealth < 0) o.push({ id: "b_naishoku", label: "手作業の内職で家計を支える", desc: "財↑ 体↓ 体面↓", eff: { inc: 0.35, hp: -0.5, en: -0.5 } });
    if (tid === "hatamoto" && !f.L_hatamoto) o.push({ id: "b_kobushin", label: "小普請のまま、のんびり暮らす", desc: "体↑ 財↓", eff: { hp: 1, inc: -0.05 } });
    if (!s.married && a < 35) o.push(MARRY_PLAN(true));
    return o;
  }
  if (s.st === "ashigaru") {
    if (!m) {
      const o = [
        { id: "bf_ie", label: "家の切り盛りをする", desc: "財↑ 縁↑", eff: { inc: 0.12, en: 1 } },
        { id: "bf_naishoku", label: "内職で家計を助ける", desc: "財↑ 体↓", eff: { inc: 0.25, hp: -0.5 } },
        { id: "p_tera", label: "寺参りをして念仏を唱える", desc: "徳↑↑ 財↓", eff: { toku: 3, inc: -0.1 } }
      ];
      if (!s.married && a < 30) o.push(MARRY_PLAN(false));
      return o;
    }
    const o = [
      { id: "a_tsutome", label: tid === "doshin" ? "見回りの勤めに励む" : "番所と供の勤めに励む", desc: "奉公の功↑ 縁↑", eff: { en: 1.5, hp: -0.2 } },
      { id: "a_naishoku", label: "手作業の内職に精を出す", desc: "財↑ 体↓", eff: { inc: 0.35, hp: -0.5 } },
      { id: "a_kakimono", label: "読み書きを覚え、物書きの勤めを目指す", desc: "才↑↑ 奉公の功↑", eff: { sai: 2.5 } },
      { id: "a_bu", label: "稽古に励む", desc: "体↑", eff: { hp: 1.2 } }
    ];
    if (!s.married && a < 35) o.push(MARRY_PLAN(true));
    return o;
  }
  if (s.st === "ronin") {
    const o = [
      { id: "r_naishoku", label: "細かい手作業の内職で食いつなぐ", desc: "財↑ 体↓", eff: { inc: 0.3, hp: -0.6 } },
      { id: "r_tenarai", label: "町の子に手習いを教える", desc: "才↑ 縁↑ 財↑", eff: { sai: 1, en: 1.5, inc: 0.15 } },
      { id: "r_shikan", label: "仕官の口を探して回る", desc: "縁↑ 財↓", eff: { en: 2, inc: -0.15 } }
    ];
    if (m) o.push({ id: "r_dojo", label: "町道場で剣術を教える", desc: "体↑ 縁↑", eff: { hp: 0.8, en: 1.2, inc: 0.05 } });
    if (!s.married && a < 35) o.push(MARRY_PLAN(m));
    return o;
  }
  if (isNoble(s)) {
    if (m) {
      const o = [
        { id: "n_work", label: "朝廷に出仕し、儀式を務める", desc: "出仕の功↑ 縁↑", eff: { en: 1.2, promo: 0.06 } },
        { id: "k_kagaku", label: "家業（和歌・装束・有職故実）を磨く", desc: "才↑↑ 出仕の功↑", eff: { sai: 3, promo: 0.02 } },
        { id: "k_nikki", label: "日記をつけ、先例を書き写す", desc: "才↑ 縁↑", eff: { sai: 2, en: 1 } },
        { id: "k_buke", label: "大名や豪商に家業を伝授し、謝礼をもらう", desc: "財↑ 縁↑ 出仕の功↓", eff: { inc: 0.4, en: 1, promo: -0.03 } }
      ];
      if (a >= 45) o.push({ id: "n_bud", label: "仏道に心を寄せる", desc: "徳↑↑", eff: { toku: 3, promo: -0.03 } });
      if (!s.married && a < 35) o.push(MARRY_PLAN(true));
      return o;
    }
    const of = [
      { id: "nf_nyobo", label: "御所に女房として仕える", desc: "縁↑↑ 才↑ 財↑", eff: { en: 3, sai: 1.5, inc: 0.15, nyobo: 1 } },
      { id: "nf_mono", label: "『源氏物語』を読みふける", desc: "才↑↑", eff: { sai: 3 } },
      { id: "nf_bud", label: "仏道に励む", desc: "徳↑↑", eff: { toku: 3.5 } }
    ];
    if (s.married) of.push({ id: "bf_ie", label: "家の切り盛りをする", desc: "財↑ 縁↑", eff: { inc: 0.15, en: 1 } });
    if (!s.married && a < 30) of.push(MARRY_PLAN(false));
    return of;
  }
  if (s.st === "shinshoku") {
    const t = f.shinKind || tid || "shake";
    const o = [];
    if (t === "monto") { o.push({ id: "t_hoji", label: m ? "檀家の法事と葬式を務める" : "寺の台所と檀家の世話を切り盛りする", desc: "財↑ 縁↑", eff: { inc: 0.35, en: 1.5 } }); o.push({ id: "t_gaku", label: "聖教を読み、法話を練る", desc: "才↑↑ 徳↑", eff: { sai: 2.5, toku: 1 } }); }
    else if (t === "oshi") { o.push({ id: "o_kubari", label: "国々の講を回り、お札と暦を配る", desc: "財↑↑ 縁↑ 体↓ 旅は危うい", eff: { inc: 0.45, en: 1.5, hp: -0.5, risk: 0.003, riskC: "檀家廻りの旅の途中で", riskD: "次の村の講元の家まで、あと一里でした。" } }); o.push({ id: "o_yado", label: "参宮の客を泊めてもてなす", desc: "財↑ 縁↑", eff: { inc: 0.3, en: 1.5 } }); }
    else { o.push({ id: "sh_matsuri", label: "祭りと神事を務める", desc: "縁↑↑ 財↑", eff: { en: 2.5, inc: 0.1 } }); o.push({ id: "sh_kito", label: "祈祷をして、お札を配る", desc: "財↑ 縁↑", eff: { inc: 0.3, en: 1 } }); }
    o.push({ id: "sh_gaku", label: "古い書物を読み、学問をする", desc: "才↑↑", eff: { sai: 2.8 } });
    if (!m) o.push({ id: "bf_ie", label: "家の切り盛りをする", desc: "財↑ 縁↑", eff: { inc: 0.12, en: 1 } });
    if (!s.married && a < 35) o.push(MARRY_PLAN(m));
    return o;
  }
  if (s.st === "geino") {
    const g = f.geinoKind || tid || "misemono";
    const o = [];
    if (!m) { o.push({ id: "g_shamisen", label: "三味線と踊りを磨く", desc: "才↑↑ 芸の評判↑", eff: { sai: 3 } }); o.push({ id: "g_zashiki", label: "座敷に呼ばれて稼ぐ", desc: "財↑↑ 体↓", eff: { inc: 0.45, hp: -0.6 } }); }
    else if (g === "yakusha") { o.push({ id: "g_keiko", label: "芸を磨く", desc: "才↑↑ 芸の評判↑", eff: { sai: 3, hp: -0.2 } }); o.push({ id: "g_butai", label: "舞台に出続ける", desc: "財↑ 縁↑ 芸の評判↑", eff: { inc: 0.3, en: 1.5 } }); }
    else if (g === "joruri") { o.push({ id: "g_keiko", label: "語りと人形遣いの稽古に打ち込む", desc: "才↑↑ 芸の評判↑", eff: { sai: 3, hp: -0.2 } }); o.push({ id: "g_butai", label: "一座の興行に出る", desc: "財↑ 縁↑", eff: { inc: 0.3, en: 1.5 } }); }
    else { o.push({ id: "g_butai", label: "盛り場で見世物の小屋を張る", desc: "財が大きく増えたり減ったり", eff: { gamble: 1 } }); o.push({ id: "g_keiko", label: "新しい芸を工夫する", desc: "才↑↑ 芸の評判↑", eff: { sai: 3 } }); }
    o.push({ id: "g_tabi", label: "旅回りで稼ぐ", desc: "財↑ 縁↑ 体↓ 道中が危ない", eff: { inc: 0.35, en: 1.5, hp: -0.6, risk: 0.004, riskC: "旅回りの途中の行き倒れ", riskD: "次の宿場まで、あと一里でした。" } });
    if (!s.married && a < 32) o.push(MARRY_PLAN(m));
    return o;
  }
  if (s.st === "kawata") {
    const hin = (f.kawaKind || tid) === "hinin";
    const o = hin ? [
      { id: "w_kanjin", label: "持ち場の町を回って勧進する", desc: "財↑ 体↓", eff: { inc: 0.3, hp: -0.5 } },
      { id: "w_ban", label: "町の木戸や番屋の番を務める", desc: "縁↑ 財↑", eff: { en: 1.5, inc: 0.1 } },
      { id: "w_gei", label: "門付けの芸を覚える", desc: "才↑ 財↑", eff: { sai: 1.5, inc: 0.1 } },
      { id: "w_soji", label: "持ち場の町の掃除を受け持つ", desc: "縁↑ 体↓", eff: { en: 1.5, hp: -0.3 } }
    ] : [
      { id: "w_kawa", label: "皮の仕事に励む", desc: "財↑↑ 体↓", eff: { inc: 0.4, hp: -0.8 } },
      { id: "w_setta", label: "草履と雪駄を作って売る", desc: "財↑ 才↑", eff: { inc: 0.2, sai: 1.5 } },
      { id: "w_ta", label: "田畑を耕す", desc: "財↑ 体↓", eff: { inc: 0.2, hp: -0.5 } },
      { id: "w_yoriai", label: "村の寄り合いと役目を務める", desc: "縁↑↑", eff: { en: 2.5 } },
      { id: "w_take", label: "竹細工と灯心を作って売る", desc: "財↑ 才↑", eff: { inc: 0.18, sai: 1.5 } }
    ];
    if (hin && s.sex === "m" && (f.kawaJob === "ro" || a >= 18)) o.push({ id: "w_ro", label: "長吏の下役として、牢の病人の世話をする", desc: "徳↑↑ 縁↑ 病がうつることも", eff: { toku: 2, en: 1, risk: 0.002, riskC: "牢でうつった病", riskD: "病人の多い冬でした。" } });
    o.push({ id: "p_tera", label: "寺に参り、念仏を唱える", desc: "徳↑↑ 財↓", eff: { toku: 3, inc: -0.1 } });
    if (!s.married && a < 35) o.push(MARRY_PLAN(m));
    return o;
  }
  // 百姓・町人・職人・漁民
  const o = [
    { id: "p_hard", label: "ひたすら働く", desc: "財↑↑ 体↓", eff: { inc: 0.4, hp: -1.4 } },
    { id: "p_mid", label: "ほどほどに働く", desc: "変化なし", eff: {} },
    { id: "p_tera", label: "寺参りをして念仏を唱える", desc: "徳↑↑ 財↓", eff: { toku: 3, inc: -0.15 } }
  ];
  if (!s.married && a < 35) o.push(MARRY_PLAN(m));
  if (s.st === "hyakusho") {
    if (!m) o.push({ id: "f_hata", label: "糸を紡ぎ、機を織る", desc: "財↑ 才↑", eff: { inc: 0.2, sai: 1 } });
    if (f.L_hyakusho >= 2 || tid === "shoya") o.push({ id: "f_yoriai", label: "寄合をまとめ、村の用を務める", desc: "縁↑↑ 村の務め↑", eff: { en: 2.5 } });
    if (tid === "mizunomi" && !(f.L_hyakusho >= 1)) {
      o.push({ id: "f_kosaku", label: "よその田を小作して食いつなぐ", desc: "財↑ 体↓", eff: { inc: 0.15, hp: -0.8 } });
      if (m) o.push({ id: "f_dekasegi", label: "冬のあいだ、町へ出稼ぎに行く", desc: "財↑↑ 体↓ 道中は危うい", eff: { inc: 0.3, hp: -0.6, risk: 0.003, riskC: "出稼ぎの道中で", riskD: "雪の峠でした。" } });
    }
    if (a < 60) o.push({ id: "p_kufu", label: "田畑の作り方を工夫する" + (s.year >= 1688 ? "（干鰯・千歯扱き）" : ""), desc: "才↑↑ 体↓ 才が伸びるほど稼ぎ↑", eff: { sai: 2.6, hp: -0.3 } });
  }
  if (s.st === "gyomin") {
    if (m) o[0] = { id: "p_sea", label: "沖の漁場まで舟を出す", desc: "財↑↑ 海が危ない", eff: { inc: 0.6, risk: 0.012, riskC: "海難", riskD: "その日の海は、朝だけ穏やかでした。" } };
    else o[0] = { id: "p_iso", label: "浜で網を繕い、磯で貝や海藻をとる", desc: "財↑ 体↓", eff: { inc: 0.4, hp: -0.8 } };
    if (a < 60) o.push({ id: "p_umi", label: "年寄りの漁師に、潮と魚の読み方を習う", desc: "才↑↑ 才が伸びるほど嵐に遭いにくく稼ぎ↑", eff: { sai: 2.6 } });
    o.push({ id: "p_hoshika", label: "鰯を干して干鰯にする", desc: "財↑ 体↓", eff: { inc: 0.3, hp: -0.6 } });
  }
  if (s.st === "shokunin") {
    o[1] = { id: "k_shigoto", label: "呼ばれた普請場や仕事場を回る", desc: "財↑ 縁↑", eff: { inc: 0.15, en: 1 } };
    o.push({ id: "k_ude", label: "腕を磨く", desc: "才↑↑ 体↓ 才が伸びるほど稼ぎ↑", eff: { sai: 2.6, inc: 0.05, hp: -0.4 } });
    if (f.L_shokunin >= 2 || tid === "oyakata") o.push({ id: "k_deshi", label: "弟子の面倒を見る", desc: "縁↑↑ 財↓", eff: { en: 2.5, inc: -0.05 } });
    if (!m) o.push({ id: "f_hata", label: "針仕事を請け負う", desc: "財↑", eff: { inc: 0.2 } });
  }
  if (s.st === "chonin") {
    if (f.hoko) {
      o.length = 0;
      o.push({ id: "h_tsutome", label: m ? "店の仕事に骨身を惜しまない" : "奉公先の家の用を骨身を惜しまず務める", desc: "奉公の功↑ 体↓", eff: { hp: -0.8, en: 1 } });
      o.push({ id: "h_soroban", label: m ? "算盤と帳付けを覚える" : "読み書きと行儀作法を覚える", desc: "才↑↑ 奉公の功↑", eff: { sai: 2.6 } });
      o.push({ id: "p_mid", label: "目立たないように務める", desc: "変化なし", eff: {} });
      if (!m && !s.married && a < 30) o.push(MARRY_PLAN(false));
      return o;
    }
    o[1] = { id: "p_akinai", label: "商いに精を出す", desc: "財が大きく増えたり減ったり", eff: { gamble: 1 } };
    o.push({ id: "p_cho", label: "町内の寄り合いと用を務める", desc: "縁↑↑", eff: { en: 2.5 } });
    if (!m) o.push({ id: "f_hata", label: "針仕事を請け負う", desc: "財↑", eff: { inc: 0.2 } });
    if (tid === "oodana" || f.noren || f.L_oodana >= 1) o.push({ id: "m_kashi", label: "金を貸して利を取る", desc: "財↑↑ 縁↓ 徳↓ 打ちこわしに狙われる", eff: { inc: 0.5, en: -0.5, toku: -0.8 } });
  }
  return o;
}
const PLAN_SHORT = {
  y_kyaku: "客を取る", y_gei: "芸事と手習い", y_inori: "廓の稲荷",
  c_kanseki: "素読と手習い", c_waka: "和歌と作法", c_play: "遊び", c_sodoku: "素読", c_bu: "稽古", c_help: "家の手伝い", c_run: "走り回る", c_tera: "寺子屋",
  s_shugyo: "修行", s_hoji: "法事と葬式", s_gaku: "学問", s_kanjin: "勧進", s_bodai: "菩提を弔う", s_dangi: "題目を説く",
  m_hiyatoi: "日雇い", m_tera: "托鉢のまね", m_bakuchi: "賭場", m_yoseba: "寄場で手に職",
  bf_ie: "家の切り盛り", bf_te: "和歌と手習い", bf_naishoku: "内職", bf_bud: "仏道", bf_oku: "奥の勤め",
  b_tsutome: "役目に精勤", b_bu: "剣術と弓馬", b_gaku: "儒学", b_tsukiai: "付け届け", b_naishoku: "内職", b_kobushin: "のんびり小普請",
  a_tsutome: "勤めに励む", a_naishoku: "内職", a_kakimono: "読み書き", a_bu: "稽古",
  r_naishoku: "手内職", r_tenarai: "手習いを教える", r_shikan: "仕官の口探し", r_dojo: "町道場",
  n_work: "朝廷に出仕", k_kagaku: "家業", k_nikki: "日記と先例", k_buke: "家業の伝授", n_bud: "仏道", nf_nyobo: "女房勤め", nf_mono: "源氏物語", nf_bud: "仏道",
  t_hoji: "法事と葬式", t_gaku: "聖教と法話", o_kubari: "お札配り", o_yado: "参宮の客", sh_matsuri: "祭りと神事", sh_kito: "祈祷とお札", sh_gaku: "学問",
  g_shamisen: "三味線と踊り", g_zashiki: "座敷", g_keiko: "芸を磨く", g_butai: "舞台", g_tabi: "旅回り",
  w_kanjin: "勧進", w_ban: "番", w_gei: "門付け", w_soji: "町の掃除", w_ro: "牢の病人の世話", w_take: "竹細工と灯心",
  j_oshie: "手習いを教える", j_tehon: "手本と書見", j_oshin: "往診", j_igaku: "医書と本草", j_keisho: "経書の会読", j_koshaku: "講釈", j_koten: "古典を読み解く", j_monjin: "歌会と門人",
  j_kaiun: "廻船に乗る", j_funa: "帆と潮を習う", j_kujira: "鯨を追う", j_mori: "銛の扱い", j_moguru: "潜る", j_iki: "息と磯を習う", j_yui: "得意先を回る", j_hinagata: "新しい髪型", w_kawa: "皮の仕事", w_setta: "草履と雪駄", w_ta: "田畑", w_yoriai: "村の役目",
  p_hard: "ひたすら働く", p_mid: "ほどほどに働く", p_tera: "寺参り", f_hata: "機織り・針仕事", f_yoriai: "寄合と村の用", f_kosaku: "小作", f_dekasegi: "出稼ぎ", p_kufu: "田畑の工夫",
  p_sea: "沖の漁場", p_iso: "網と磯", p_umi: "潮を習う", p_hoshika: "干鰯",
  k_shigoto: "仕事場を回る", k_ude: "腕を磨く", k_deshi: "弟子の面倒",
  h_tsutome: "奉公に励む", h_soroban: "算盤と帳付け", p_akinai: "商い", p_cho: "町内の用", m_kashi: "金貸し"
};
function planShort(p, s) {
  if (p.id === "p_en") return s.sex === "m" ? "嫁取り" : "縁談を待つ";
  if (p.id === "h_soroban" && s.sex === "f") return "読み書きと行儀";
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

/* ---------------- 財の使い道（いつでも） ---------------- */
function spendFor(s) {
  const k = sc(s), W = s.wealth, o = [], tid = tierId(s), f = s.flags, y = s.year;
  const upper = isNoble(s) || s.st === "bushi";
  const opt = (label, desc, cost, fn, kk) => o.push({ label, desc: desc + (cost > 0 ? "（財 " + fmtW(cost) + "）" : ""), cost, k: kk, disabled: cost > 0 && W < cost, reason: "財が足りない", apply: (st) => { st.wealth -= cost; return fn(st); } });
  opt("蓄えておく", "何もしない", 0, () => ["財を蓄えておくことにしました。"]);
  opt("檀那寺や神社に寄進する", "徳↑↑", 2 * k, (st) => { adj(st, { toku: 9 }); return ["寄進しました。功徳を積みました。和尚の暮らしも、少し良くなりました。" + kanjinNote()]; });
  if (upper || tid === "oodana" || W >= 12) opt("医者に診てもらい、薬を買う", "体↑↑", 3 * k, (st) => { adj(st, { hp: 12 }); return ["医者に診てもらい、薬を買いました。脈を取って、薬を三日分。高かったので、効いた気がします。"]; });
  else if (y >= 1700) opt("越中の薬売りから反魂丹を買う", "体↑", 0.7, (st) => { adj(st, { hp: 5 }); return ["越中富山の薬売りから、腹の薬の反魂丹を買いました。苦いので効いていると信じています。"]; }, undefined);
  else opt("薬草を煎じて飲む", "体↑", 0.6, (st) => { adj(st, { hp: 5 }); return ["山で採れた薬草を煎じて飲みました。苦いので効いていると信じています。"]; });
  opt("修験者に加持祈祷を頼む", "効果は運しだい", 1.2 * k, (st) => {
    if (R() < 0.5) { adj(st, { hp: 4 }); return ["修験者が護摩を焚いて祈りました。なんとなく体が軽くなりました。"]; }
    return ["修験者が護摩を焚いて祈りました。特に何も起きませんでした。修験者は満足そうでした。"];
  });
  if (s.st === "so") opt("法要を開いて人々にふるまう", "縁↑↑ 徳↑", 2 * k, (st) => { adj(st, { en: 8, toku: 2 }); return ["法要を開きました。集まった人の目当ては、主に読経のあとの膳でした。"]; });
  else if (upper) opt("客を招いて茶会を催す", "縁↑↑ 才↑", 2 * k, (st) => { adj(st, { en: 8, sai: 1 }); return ["客を招いて茶会を催しました。茶碗の由来の話が、茶より長く続きました。"]; });
  else opt("近所に酒と肴をふるまう", "縁↑↑", 2 * k, (st) => { adj(st, { en: 9 }); return ["近所に酒と肴をふるまいました。次に困ったとき、誰かが助けてくれるかもしれません。"]; });
  // 伊勢参り（お伊勢講）
  if (!["yujo", "mushuku"].includes(s.st) && s.age >= 15 && (f.iseY || -99) <= y - 10) opt("講の仲間と伊勢参りに行く", "徳↑↑ 縁↑ 道中は危うい", 2.5 * Math.min(k, 3), (st) => { st.flags.iseY = st.year; st.flags.ise = 1; adj(st, { toku: 7, en: 4, hp: -2 }); addRisk(st, 0.006, "伊勢参りの道中で", "宿場の宿で、急に熱が出ました。"); return ["講の仲間と伊勢へ参りました。檀那寺か村役人に往来手形を書いてもらい、関所ではそれを見せて通りました。伊勢では御師の家に泊まり、祈祷を上げてもらいました。旅の費えは、講の積立てでまかなえました。"]; });
  if (y < 1842 && (isCity(s) || s.flags.joka) && !["yujo", "kawata"].includes(s.st) && s.age >= 15) opt("寺社の富くじを買う", "当たれば財↑↑↑ たいていは外れ", 0.5, (st) => {
    if (R() < 0.03) { st.wealth += 25; return ["富くじが当たりました。めったにないことです。急に、親類が増えました。"]; }
    return ["富くじを買いました。外れました。寺社の修繕の役には立ったはずです。"];
  });
  if (!["yujo", "mushuku", "so"].includes(s.st) && s.age >= 18 && !f.mujin && W >= 2) opt("頼母子講（無尽）に加わる", "毎年少しずつ掛け金 いつか一度にまとまった額", 1.5, (st) => { st.flags.mujin = 6; return ["近所の頼母子講に加わりました。掛け金を出し合い、くじで当たった者がまとまった額を受け取ります。誰かが逃げなければ、ですが。"]; });
  if (s.st === "hyakusho") {
    if (!f.tools && y >= 1700) opt("千歯扱きをそろえる", "以後ずっと財↑", 2, (st) => { st.flags.tools = 1; return ["千歯扱きを買いました。稲束を通すだけで籾が落ちます。扱き箸で一本ずつ扱いていたのが、嘘のようです。"]; });
    if (!f.hoshika) opt("干鰯を買って畑に入れる", "以後ずっと財↑", 3, (st) => { st.flags.hoshika = 1; return ["干鰯を買って、畑に入れました。鰯を干した肥やしです。銭で肥やしを買う時代になりました。"]; });
    if (lvOf(s, "hyakusho") >= 1 && s.age >= 18) opt("質流れの田畑を買い足す", "以後ずっと財↑", 5, (st) => { st.flags.land = (st.flags.land || 0) + 1; return ["質流れの田畑を買い足しました。証文には、名主が判を押しました。"]; });
  }
  if (s.st === "bushi" && s.sex === "m" && s.age >= 16) opt("上役に付け届けをする", "縁↑↑ 奉公の功↑ 2年は取り立てに通りやすい", 1.5 * k, (st) => { st.flags.tsukeY = st.year; adj(st, { en: 5 }); return ["上役の屋敷に付け届けをしました。" + gainRp(st, 3)]; });
  if (isOfficial(s) && s.age >= 16) opt("門流の摂家に、季節の品を届ける", "縁↑ 出仕の功↑ 2年は取り立てに通りやすい", 1.2 * k, (st) => { st.flags.tsukeY = st.year; adj(st, { en: 4 }); return ["門流の摂家の屋敷に、季節の品を届けました。返礼は、和歌が一首でした。" + gainRp(st, 2)]; });
  // ---- 財が貯まったときの使い道 ----
  const nonPoor = !["mushuku", "yujo", "so"].includes(s.st);
  if (nonPoor && s.age >= 20 && (f.houseY || -99) <= y - 15) opt(upper ? "屋敷を手入れする" : "家を建て替える", "体↑ 縁↑ 住まいが立派になる", 6 * k, (st) => { st.flags.houseY = st.year; st.flags.house = 1; adj(st, { hp: 3, en: 3 }); return [upper ? "屋敷を手入れし、客を迎える座敷を整えました。" : "太い柱の家を建てました。近所の者が見物に来ました。"]; });
  if (nonPoor && W >= 12 * k) opt("先祖の墓石を建てる", "徳↑↑ 縁↑", 5 * k, (st) => { adj(st, { toku: 10, en: 3 }); return ["檀那寺の墓地に、先祖の名を刻んだ墓石を建てました。あなたの名を刻む場所も、空けてあります。"]; });
  if (nonPoor && yearTags(s).has("famine") && W >= 3 * k) opt("飢えた人々に粥を施す", "徳↑↑ 縁↑↑", 3 * k, (st) => { adj(st, { toku: 10, en: 6 }); let t = "門の前で、飢えた人々に粥を施しました。列は、日暮れまで途切れませんでした。"; if (["chonin", "hyakusho"].includes(st.st) && st.wealth > 30 && !st.flags.myoji && R() < 0.4) { st.flags.myoji = 1; st.nm.uji = st.nm.uji || pick(NM.myoji); t += "のちにお上から、施しの功で苗字帯刀を許されました。名字は「" + st.nm.uji + "」。腰の刀は、儀式のときだけ差します。"; } return [t]; });
  // 子に種痘（牛痘）を受けさせる
  if (s.children.some(c => c.alive && !c.vax && s.year - c.y < 10) && (y >= 1858 || (y >= 1850 && ["kamigata", "kinai", "saigoku", "kyushu", "hokuriku"].includes(s.region)))) opt("子に種痘（牛痘）を受けさせる", "子が疱瘡にかかりにくくなる", 0.8, (st) => { st.children.forEach(c => { if (c.alive && st.year - c.y < 10) c.vax = 1; }); return ["子に種痘を受けさせました。牛の疱瘡を植えると、人の疱瘡にかからなくなるそうです。打ったところから牛の頭が生えると言う人もいましたが、子の頭は今のところ人のままです。"]; });
  // ---- 財を元手にする ----
  if (nonPoor && !isNoble(s) && W >= 4 * k) {
    const amt = Math.round(Math.min(W * 0.5, 20 * k) * 10) / 10;
    opt("近所に金を貸し付ける", "毎年それなりの利息 取りはぐれや恨みも", amt, (st) => { st.loans = (st.loans || 0) + amt; adj(st, { toku: -2 }); return ["近所の家々に金を貸し付けました。証文は、箪笥の奥にしまいました。"]; });
  }
  if (s.st === "chonin" && !f.hoko && ["edo", "kamigata"].includes(s.region) && (tid === "oodana" || f.noren || W >= 25 * k) && W >= 15 * k && y >= 1650 && s.age >= 25) {
    const amt = Math.round(Math.min(W * 0.4, 40 * k) * 10) / 10;
    opt("大名家に金を貸す（大名貸）", "毎年8分の利息 お断り（踏み倒し）もある", amt, (st) => { st.flags.daimyoKashi = (st.flags.daimyoKashi || 0) + amt; adj(st, { en: 2 }); return ["大名家の蔵屋敷の役人に頼まれ、年貢米を抵当に金を貸しました。証文には、家老の判が押してあります。"]; });
  }
  const T = {
    chonin: ["仕入れを増やして商いを広げる", "仕入れた品が、よく売れました。", "仕入れた品が売れ残りました。"],
    gyomin: ["干鰯を仕入れて、肥やしを買う村へ売る", "干鰯が、肥やしを求める村でよく売れました。", "干鰯の値が下がり、もうけはほとんど残りませんでした。"],
    hyakusho: ["木綿を作って町の問屋へ売る", "木綿が、町の問屋に高く売れました。", "木綿の値が下がりました。"],
    shokunin: ["材木や道具を仕入れて請負に回る", "請け負った普請が、うまく回りました。", "請け負った普請の払いが、滞りました。"],
    shinshoku: ["講の積立てで参詣の客を増やす", "参詣の客が、例年より多く来ました。", "客が来ませんでした。"]
  }[s.st];
  if (T && W >= 2 * k && s.age >= 18) { const amt = 2 * k; opt(T[0], "1年後に増えるか減るか", amt, (st) => { st.flags.trade = { amt, ok: T[1], ng: T[2] }; return [T[0].replace(/る$/, "ることにしました。") + "結果は一年後です。"]; }); }
  if (s.st === "chonin" && isCity(s) && s.region === "edo" && W >= 60 && s.sex === "m" && !f.gokeninKabu && s.age >= 20) opt("御家人の株を買い、息子を御家人にする", "家が武士になる 財↓↓↓", 50, (st) => { st.flags.gokeninKabu = 1; adj(st, { en: 5 }); return ["御家人の株を買いました。表向きは養子縁組です。息子は来月から、二本差しの御家人になります。あなたは、町人のままです。"]; }, "rise");
  if (s.st === "bushi" && s.sex === "m" && s.wealth < -3 * k) opt("札差から借りて、急場をしのぐ", "今は財↑ 利息がかさむ", 0, (st) => { st.wealth += 3 * sc(st); st.flags.borrowDebt = (st.flags.borrowDebt || 0) + 3.6 * sc(st); return ["蔵米を担保に、札差から金を借りました。来年の蔵米も、たぶん札差の手に渡ります。"]; });
  if ((s.st === "bushi") && s.sex === "m" && !f.engumi && s.children.some(c => c.alive && c.sex === "f" && s.year - c.y >= 14 && !c.out)) {
    opt("娘を家格の合う家に嫁がせる", "縁↑↑ 財↓", 3 * k, (st) => {
      st.flags.engumi = 1; const d = st.children.find(c => c.alive && c.sex === "f" && st.year - c.y >= 14 && !c.out); if (d) d.out = 1;
      adj(st, { en: 10 }); return ["娘を、家格の釣り合う家に嫁がせました。持たせた嫁入り道具の値段は、家中の誰もが知っています。"];
    });
  }
  return o;
}
function spendOptions(s) {
  if (!s.alive || s.age < 15 || s.st === "yujo") return [];
  const used = s.flags.spentY === s.year ? (s.flags.spentL || []) : [];
  return spendFor(s).filter(o => o.label !== "蓄えておく").map(o => used.includes(o.label) ? Object.assign({}, o, { disabled: true, reason: "今年はもう済ませた" }) : o);
}
function spend(s, label) {
  const o = spendOptions(s).find(x => x.label === label);
  if (!o || o.disabled) return null;
  if (s.flags.spentY !== s.year) { s.flags.spentY = s.year; s.flags.spentL = []; }
  s.flags.spentL.push(label);
  const lines = o.apply(s) || [];
  const src = SPEND_SRC[label];
  const logs = lines.map((t, i) => ({ age: s.age, year: s.year, t, k: o.k || "choice", src: i === lines.length - 1 ? src : undefined }));
  s.logs.push(...logs);
  return logs;
}
const SPEND_SRC = {
  "越中の薬売りから反魂丹を買う": "Wikipedia「富山の売薬」（17世紀末に富山反魂丹がつくられ、18世紀には売薬が藩の一大事業になった）",
  "講の仲間と伊勢参りに行く": "Wikipedia「伊勢参り」（お伊勢講）／「御師」（参詣者の祈祷・案内・宿泊の世話をした）／「通行手形」（往来手形）",
  "寺社の富くじを買う": "Wikipedia「富くじ」（江戸時代には公儀の許可を得た寺社が勧進のために発売した。1842年、天保の改革で全面禁止）",
  "頼母子講（無尽）に加わる": "Wikipedia「頼母子講」（無尽。講に掛金を払い込み、抽選や入札で金品を受け取る）",
  "千歯扱きをそろえる": "Wikipedia「千歯扱き」（元禄期に和泉国で考案された。それまでは扱箸などで穂をしごいていた）",
  "干鰯を買って畑に入れる": "Wikipedia「干鰯」（イワシを干した肥料。販売肥料の一つ）",
  "質流れの田畑を買い足す": "Wikipedia「田畑永代売買禁止令」（質流れなどで実際には土地の売買が行われた）",
  "飢えた人々に粥を施す": "Wikipedia「苗字帯刀」（大名・旗本は家柄や功労により有力な百姓や町人に苗字帯刀を許した）",
  "子に種痘（牛痘）を受けさせる": "Wikipedia「種痘」（1849年、長崎で牛痘による種痘に成功し、京都・大坂〈除痘館〉・福井などへ広まった。1858年に幕府が公認。当時は「打ったところから牛の頭が生える」といった迷信も流行した）",
  "御家人の株を買い、息子を御家人にする": "Wikipedia「御家人」（御家人株を購入した者やその子孫が栄達した例。勝海舟の曽祖父は息子に御家人の株を買い与えた）",
  "上役に付け届けをする": "Wikipedia「田沼意次」（幕府役人の間で賄賂や縁故による人事が横行した。商人たちは何かにつけて田沼家へ常態的に付け届けを行っていた）",
  "門流の摂家に、季節の品を届ける": "Wikipedia「公家」（ほとんどの堂上家は、いずれかの摂家の門流とされた）",
  "大名家に金を貸す（大名貸）": "Wikipedia「大名貸」（大坂・京都・江戸などの有力商人が、年貢米や特産品を担保に大名に貸した。債権者は京・大坂では銀主、江戸では金主と呼ばれた。藩による一方的な債務破棄〈お断り〉もあった）",
  "札差から借りて、急場をしのぐ": "Wikipedia「寛政の改革」（旗本・御家人の救済のため、札差に対して棄捐令を出した）"
};

/* ---------------- 人生の分岐点 ---------------- */
function branch(s, title, lead, options, src) { return { kind: "branch", title, lead, options, src }; }
const SECT_NAME = { shin: "浄土真宗", jodo: "浄土宗", zen: "禅宗", obaku: "黄檗宗", nichiren: "日蓮宗", mitsu: "天台・真言" };

// 公家の男子の元服
function chGenpuku(s) {
  const m = s.sex === "m";
  if (!m) return chSeijinF(s);
  const tid = tierId(s);
  const start = tid === "sekke" ? 10 : tid === "jige" ? 7 : 9;
  const o = [
    { label: "家を継ぐ者として朝廷に出仕する", desc: "位を授かり、家の務めを継ぐ", apply: (st) => { st.flags.genpuku = 1; st.rank = Math.max(st.rank, start); return ["元服し、" + RANKS[st.rank] + "に叙されました。" + (tierId(st) === "jige" ? "地下の家の者として、主家の堂上家に仕えます。" : "公家の子は、早くから位を授かります。")]; } }
  ];
  for (const x of careerList(s, "coming")) if (["myoseki", "isha2"].includes(x.id) || (tid === "jige" && x.id === "shukke")) o.push(Object.assign({}, x, { apply: (st) => { st.flags.genpuku = 1; return x.apply(st); } }));
  if (tid !== "jige") o.push({ label: "門跡寺院に入り、出家する", desc: "徳↑↑ 家の子が寺の主になる道", apply: (st) => { st.flags.genpuku = 1; st.flags.monzeki = 1; st.flags.sect = "mitsu"; const l = shukke(st); l.push("公家の子が大寺の門跡に入るのは、昔からの道です。"); adj(st, { en: 5 }); return l; } });
  return branch(s, "元服", "数えで" + (s.age + 1) + "。元服の日、この先の身の振り方を問われました。", o);
}
// 公家・武家の娘の成人
function chSeijinF(s) {
  const o = [];
  const kuge = s.st === "kuge", tid = tierId(s);
  if (kuge) o.push({ label: "御所に女房として仕える", desc: "縁↑ 才↑", apply: (st) => { st.flags.genpuku = 1; st.flags.wantNyobo = 1; adj(st, { en: 4 }); return ["御所の女房として仕える支度を始めました。"]; } });
  if (kuge && tid !== "jige") o.push({ label: "江戸の大奥へ、御台所付きの女中として下る", desc: "京を離れる 大奥の上の役へ", apply: (st) => { st.flags.genpuku = 1; st.flags.oku = 1; st.flags.ooku = 1; st.flags.okuFrom = "bushi"; st.region = "edo"; setLv(st, "ooku", 2); adj(st, { en: 4 }); return ["江戸の大奥に下ることになりました。京の公家の娘は、御台所の相談役として重んじられることがあります。江戸の水は、京より硬いそうです。"]; }, src: "Wikipedia「大奥」（上臈御年寄は、御台所に同伴してきた京の公家出身女性の名誉職であることが多かった）" });
  if (s.st === "bushi") o.push({ label: (s.region === "edo" && ["hatamoto", "gokenin"].includes(tid)) ? "大奥に奥女中として奉公に上がる" : "殿様の奥に奥女中として奉公に上がる", desc: "縁↑ 才↑ 奥の役を上る", apply: (st) => { st.flags.genpuku = 1; st.flags.oku = 1; st.flags.okuFrom = "bushi"; if (st.region === "edo" && ["hatamoto", "gokenin"].includes(tierId(st))) st.flags.ooku = 1; adj(st, { en: 3, sai: 2 }); return [st.flags.ooku ? "江戸城の大奥に、奥女中として上がりました。将軍にお目見えできる身分になるまでには、長い年月がかかります。" : "殿様の屋敷の奥に、奥女中として上がりました。"]; }, src: "Wikipedia「大奥」（奥女中には通常、旗本や御家人などの武家出の女性が雇用された）" });
  o.push({ label: "家と家を結ぶ縁談を待つ", desc: "結婚↑ 相手は家が決める", apply: (st) => { st.flags.genpuku = 1; st.flags.wantMarry = 1; return ["縁談を待つことにしました。家と家との約束ごとです。本人の気持ちは、あまり聞かれません。"]; } });
  o.push({ label: "尼寺に入る", desc: "徳↑↑", apply: (st) => { st.flags.genpuku = 1; return shukke(st); } });
  return branch(s, "成人", "数えで" + (s.age + 1) + "。大人の女性として扱われる年になりました。この先をどう生きますか。", o);
}
// 十歳前後の奉公（丁稚・女中）
function chHoko(s) {
  const m = s.sex === "m", city = isCity(s);
  const o = [];
  if (m) o.push({ label: city ? "大店に丁稚奉公に出る" : "江戸の商家に丁稚奉公に出る", desc: "住み込み・無給。手代、番頭、暖簾分けへの長い道", apply: (st) => {
    st.flags.hoko = 1; st.flags.hokoEver = 1; const was = st.st; st.st = "chonin"; if (!isCity(st)) { st.region = st.birthRegion === "kinai" || st.birthRegion === "saigoku" ? "kamigata" : "edo"; st.flags.kyoEver = 1; } st.flags.joka = 0; setLv(st, "hoko", 0);
    const ch = (st.nm.child || "庄").charAt(0); st.nm.servant = ch + pick(["松", "吉"]); st.nm.kana = st.nm.kana || commonKana();
    return [(was !== "chonin" ? michiText(kuniOf(st), st.region === "edo" ? "江戸" : "上方") : "") + "商家に丁稚として奉公に出ました。店では本名では呼ばれず、「" + st.nm.servant + "」と呼ばれます。給金は出ません。家に帰れるのは、正月と盆の藪入りだけです。"];
  }, src: "Wikipedia「丁稚」（10歳前後で商家に住み込み、無給で働いた。本名ではなく「＊松」「＊吉」などと呼ばれ、親元に帰れるのは正月と盆の藪入りだけだった）" });
  if (m && s.st !== "chonin") o.push({ label: "職人の親方に弟子入りする", desc: "年季奉公で手に職をつける", apply: (st) => { st.st = "shokunin"; st.flags.shokuEver = 1; setLv(st, "shokunin", 0); return ["職人の親方に、年季奉公で弟子入りしました。親方は、何も教えてくれません。見て盗めということです。"]; }, src: "Wikipedia「職人」" });
  if (!m) o.push({ label: "商家に女中奉公に出る", desc: "住み込みで働き、行儀と読み書きを覚える", apply: (st) => { st.flags.hoko = 1; st.flags.hokoEver = 1; st.st = "chonin"; if (!isCity(st)) st.region = "edo"; st.flags.joka = 0; setLv(st, "jochu", 0); return ["商家に女中として奉公に出ました。朝は誰より早く起き、夜は誰より遅く寝ます。"]; } });
  if (!m && (s.wealth > 6 || ["oodana", "iemochi", "shoya"].includes(tierId(s)))) o.push({ label: "武家屋敷に行儀見習いの奉公に上がる", desc: "縁↑ 才↑ 奥の勤め", apply: (st) => { st.flags.oku = 1; st.flags.okuFrom = st.st; if (st.region === "edo") st.flags.ooku = 1; adj(st, { en: 3, sai: 2 }); return [st.flags.ooku ? "裕福な町人の娘として、行儀見習いのために大奥の奥女中に上がりました。建前は武家の娘の勤めですが、実際は町の娘も多くいます。" : "城下の武家屋敷に、行儀見習いの奉公に上がりました。"]; }, src: "Wikipedia「大奥」（時代が下るにつれて、裕福な町人出の女性が行儀見習い目的で奉公した）" });
  o.push({ label: "家に残る", desc: "家の仕事を手伝う", apply: () => ["家に残ることにしました。家にも、人手は要ります。"] });
  return branch(s, "奉公の口", "数えで" + (s.age + 1) + "。口入れ屋が、奉公の口を持ってきました。家の食い扶持が、一つ減ります。", o, "Wikipedia「武家奉公人」（人宿・口入れ屋が奉公人を斡旋した）");
}
function becomeAshigaru(s) { s.st = "ashigaru"; s.flags.ashigaruEver = 1; s.flags.joka = 1; s.nm.uji = s.nm.uji || ""; setLv(s, "ashigaru", 0); adj(s, { hp: 1 }); }
function becomeMushuku(s, text) { s.flags.coming = 1; s.st = "mushuku"; s.flags.mushukuEver = 1; s.region = R() < 0.6 ? "edo" : (R() < 0.5 ? "kamigata" : s.region); s.flags.joka = 0; s.wealth = Math.min(s.wealth, 0.5); adj(s, { en: -4 }); return [text]; }
function shukke(s) {
  s.flags.shukkeFrom = s.flags.shukkeFrom || s.st;
  s.st = "so"; s.flags.nyobo = 0; s.flags.hoko = 0; s.flags.oku = 0; if (s.nm) s.nm.servant = null;
  adj(s, { toku: 15 });
  if (s.birthStatus === "kuge") s.flags.nobleMonk = 1;
  s.rp = 0; s.flags.rpOff = 0; s.flags.risePending = 0;
  // 年を取ってからの出家（隠居しての入道）は、寺の段を上らない
  if (s.age >= 40) { s.flags.stop_so_m = 1; s.flags.stop_so_f = 1; }
  if (!s.flags.sect) s.queue.unshift(() => chShuha(s));
  return [s.sex === "m" ? "髪を下ろし、出家しました。" : "髪を下ろし、尼になりました。"];
}
function chShuha(s) {
  if (s.st !== "so" || s.flags.sect) return null;
  const m = s.sex === "m", y = s.year, o = [];
  const set = (sect, line) => (st) => { st.flags.sect = sect; riseTitle(st, "出家"); return [line]; };
  o.push({ label: "浄土真宗の寺に入る", desc: m ? "妻を持てる。寺は親から子へ継がれる" : "念仏の寺で暮らす", apply: set("shin", m ? "浄土真宗の寺に入りました。この宗派では、僧も妻を持ち、肉を食べます。" : "浄土真宗の寺に身を寄せました。"), src: "Wikipedia「浄土真宗」（僧侶にも肉食妻帯が許された）" });
  o.push({ label: "浄土宗の寺に入る", desc: "念仏を勧め、檀家の葬式を務める", apply: set("jodo", "浄土宗の寺に入りました。") });
  o.push({ label: "禅寺に入る（臨済宗・曹洞宗）", desc: "坐禅と作務の日々", apply: set("zen", "禅寺に入りました。朝は暗いうちから坐ります。") });
  if (m && y >= 1654) o.push({ label: "黄檗宗の寺に入る", desc: "明から来た隠元隆琦に始まる、新しい禅", apply: set("obaku", "黄檗宗の寺に入りました。教えは臨済の禅と変わらないそうですが、儀礼の作法には、ほかの禅寺と違うところがあります。"), src: "Wikipedia「黄檗宗」（承応3年＝1654年、来日した明の僧・隠元隆琦により始まる。教義・修行は日本臨済宗と異ならないとされ、宗風に独自性がある）" });
  o.push({ label: "日蓮宗の寺に入る", desc: "題目を唱える", apply: set("nichiren", "日蓮宗の寺に入りました。") });
  if (m) o.push({ label: "天台・真言の山の寺に入る", desc: "経典の学問と加持祈祷", apply: set("mitsu", "天台・真言の山の寺に入りました。") });
  return branch(s, "出家 ― どの寺に入るか", "髪を下ろしました。どの宗旨の寺に身を寄せますか。どの寺も、本山の下に末寺として連なっています。", o, "Wikipedia「本末制度」（1632年に本末帳の作成が命じられ、全国の寺院が本寺・末寺の関係で統制された）");
}
function chMarry(s) {
  const m = s.sex === "m", upper = isNoble(s) || s.st === "bushi";
  let lead;
  if (s.st === "kawata") lead = m ? "同じ身分の村から、娘を嫁にという話が来ました。縁組は、身分の内でしか結べない決まりです。" : "同じ身分の村の男から、嫁に来てほしいという話が来ました。縁組は、身分の内でしか結べない決まりです。";
  else if (upper) lead = m ? "家格の釣り合う家から、娘を嫁がせたいという話が来ました。仲人は、家同士の禄高の話ばかりしています。" : "家格の釣り合う家から、あなたを嫁に迎えたいという話が来ました。相手の顔は、まだ見たことがありません。";
  else lead = m ? "仲人が、隣町の娘との縁談を持ってきました。" : "仲人が、あなたに縁談を持ってきました。";
  if (s.marriages > 0) lead = (s.flags.lastLoss === "divorce" ? "離縁してしばらく経ちました。" : "連れ合いを亡くしてしばらく経ちました。") + lead;
  const heirDaughter = !m && !["yujo", "so"].includes(s.st) && s.age < 30 && s.flags.onlyDaughter;
  const o = [
    { label: s.marriages > 0 ? "再婚する" : "結婚する", desc: "子ができ、家が続く。出産は命がけ", apply: (st) => marryNow(st, false) },
    { label: "見送る", desc: "まだ一人でいる", apply: () => ["見送りました。"] }
  ];
  if (heirDaughter) o.splice(1, 0, { label: "婿を取って家を継ぐ", desc: "夫が家に入る", apply: (st) => marryNow(st, true), src: "Wikipedia「婿養子」" });
  return branch(s, "結婚", lead, o, s.st === "kawata" ? "Wikipedia「穢多」（一般人との交際や居住地を制限された）" : undefined);
}
function marryNow(st, muko) {
  const again = st.marriages > 0, m = st.sex === "m";
  st.married = true; st.spouseAlive = true; st.marriages++; st.flags.widowedAt = null; st.flags.marryAge = st.age;
  const spSt = ["mushuku", "so", "yujo"].includes(st.st) ? "chonin" : st.st;
  st.spouse = { nm: adultNm(spSt, m ? "f" : "m", st.year - 20, st.region, { ord: Math.floor(R() * 3), uji: muko ? st.nm.uji : undefined }) };
  if (muko) { st.flags.muko = 1; st.spouse.nm.showUji = false; }
  (st.spouses = st.spouses || []).push(spouseName(st));
  if (!m && lvOf(st, "wife") < 1 && ladderKey(st) === "wife") setLv(st, "wife", 1);
  const who = "相手は「" + spouseName(st) + "」。";
  if (muko) return ["婿を取りました。" + who + "夫は、あなたの家の人間になりました。家の帳面の筆頭は、まだ父の名です。"];
  if (again) return ["新しい連れ合いと所帯を持ちました。この時代、再婚は珍しくありません。" + who];
  if (st.st === "bushi" || st.st === "kuge") return [(m ? "妻を迎えました。嫁入りの行列に、家の格が表れます。" : "輿に乗って、相手の家に嫁ぎました。") + who];
  if (st.st === "so") return ["妻を迎えました。" + who];
  return ["夫婦になりました。祝いの酒は、" + (isRural(st) ? "村の皆" : "長屋の皆") + "で飲み干しました。" + who];
}

// 不作の翌春：端境期の決断
function chHunger(s) {
  const kid = s.children.find(c => c.alive && !c.out && s.year - c.y >= 8 && s.year - c.y <= 13);
  const girl = s.children.find(c => c.alive && !c.out && c.sex === "f" && s.year - c.y >= 10 && s.year - c.y <= 16);
  const o = [
    { label: "種籾に手をつける", desc: "今年は飢えずに済む。秋の実りが減る", apply: (st) => { adj(st, { hp: 5 }); st.flags.noSeedY = st.year; return ["種籾に手をつけました。今日を生きるために、秋を少し食べました。"]; } },
    { label: "山で葛や草の根を掘る", desc: "体↓ しのげるかどうか", apply: (st) => { if (R() < 0.6) { adj(st, { hp: -2 }); return ["山で葛の根や草の根を掘って、春をしのぎました。"]; } adj(st, { hp: -8 }); return ["山を歩き回りましたが、ほかの村の者も同じことを考えていました。"]; } },
    { label: "質に入れて米を買う", desc: "今は財↑ 利息がかさむ", apply: (st) => { adj(st, { w: 1 }); st.flags.borrowDebt = (st.flags.borrowDebt || 0) + 1.4; return ["着物と鍋を質に入れて、米を買いました。秋に請け出せるかどうかは、秋の空しだいです。"]; } }
  ];
  if (kid) o.push({ label: "子を奉公に出す", desc: "口が一つ減る", apply: (st) => { kid.out = true; kid.hoko = 1; adj(st, { hp: 3 }); return ["子を、町の商家へ奉公に出しました。前借りの給金で、米を買いました。別れ際、子は振り返りませんでした。"]; } });
  if (girl && !girl.sold) o.push({ label: "娘を年季奉公に出す（女衒に預ける）", desc: "まとまった前借り。娘は遠くへ", apply: (st) => { girl.out = true; girl.sold = 1; st.flags.soldChild = 1; adj(st, { w: 4, toku: -2 }); return ["娘を年季奉公に出しました。女衒が前借りの金を置いていきました。行き先は、聞きませんでした。聞けませんでした。"]; }, src: "Wikipedia「女衒」（凶作などで生活に窮した貧農の親などから女性を買い、遊廓などに周旋した。1792年に女衒禁止令）／「遊女」（年季奉公には人身売買的な要素が温存された）" });
  return branch(s, "人生の分岐点 ― 端境期", "去年の不作で、春のうちに蓄えが尽きました。秋の実りまで、まだ遠い。", o);
}
// 娘として、身売りの話が来る（親が決める）
function chMiuri(s) {
  s.flags.miuriAsked = 1;
  return branch(s, "身売りの話", "家の借りが、もう返せないところまで来ています。女衒が家に来て、父と長いあいだ話していました。年季は長く、前借りは家の借りを返せる額だそうです。父は、あなたの顔を見ませんでした。", [
    { label: "黙って行く", desc: "遊女として年季奉公に出る", apply: (st) => toYujo(st, "女衒に連れられて、家を出ました。行き先は、町の遊廓でした。") },
    { label: "宿場の旅籠へ行く（飯盛女）", desc: "宿場で客の給仕をする年季奉公", apply: (st) => toYujo(st, "宿場の旅籠に、飯盛女として奉公に出ました。宿場の客の給仕が表向きの仕事です。表向きでない仕事も、ありました。", "meshimori") },
    { label: "逃げる", desc: "家を捨てて、無宿になる", apply: (st) => becomeMushuku(st, "夜のうちに家を出ました。どこへ行くあてもありません。家の借りは、残った家族が背負います。") }
  ], "Wikipedia「女衒」（凶作などで生活に窮した貧農の親から女性を買い取った）／「飯盛女」（宿場の旅籠に置かれた奉公人）／「遊女」（年季奉公の形をとったが人身売買的な要素が温存された）");
}
function toYujo(st, text, kind) {
  st.st = "yujo"; st.flags.yujoEver = 1; st.flags.yujoKind = kind || "kuruwa"; st.flags.nenki = 0; st.flags.nenkiNeed = 10; st.wealth = 0;
  st.region = kind === "meshimori" ? st.region : (st.region === "kamigata" || st.birthRegion === "kinai" || st.birthRegion === "saigoku" ? "kamigata" : "edo");
  setLv(st, "yujo", st.age < 12 ? 0 : st.age < 16 ? 1 : 2);
  if (st.married) { st.spouseAlive = false; st.flags.lastLoss = "divorce"; }
  return [text];
}
// 借金
function chEscape(s) {
  const o = [
    { label: "夜逃げする（欠落）", desc: "無宿になる。借りも家も置いていく", apply: (st) => { st.wealth = 0; return becomeMushuku(st, "夜のうちに家を出ました。人別帳からあなたの名が外され、無宿になりました。"); } },
    { label: "耐えて、少しずつ返す", desc: "体↓ 縁↓", apply: (st) => { adj(st, { hp: -4, en: -1 }); return ["耐えて、少しずつ返すことにしました。利息のほうが、元金より先に増えます。"]; } }
  ];
  if (s.st === "bushi") o.push({ label: "札差に頼み込み、借金を借り換える", desc: "来年の蔵米が消える", apply: (st) => { st.wealth = st.wealth * 0.6; adj(st, { en: -2 }); return ["札差に頭を下げ、借金を借り換えました。来年の蔵米は、札差の蔵から出ないことになりました。"]; } });
  else o.splice(1, 0, { label: "子や自分を年季奉公に出して返す", desc: "前借りで借りは消える。自由は減る", apply: (st) => { st.wealth = Math.max(st.wealth, 0); const c = st.children.find(c => c.alive && !c.out && st.year - c.y >= 8); if (c) { c.out = 1; c.hoko = 1; return ["子を年季奉公に出し、前借りで借りを返しました。"]; } st.flags.hokoSelf = 1; adj(st, { hp: -5 }); return ["自分を年季奉公に出し、前借りで借りを返しました。三年は、主人の家の者です。"]; } });
  return branch(s, "人生の分岐点 ― 借金", "借金が膨らみ、返せる見込みがありません。貸した側は、家財を差し押さえると言っています。", o);
}
function chSick(s) {
  return branch(s, "病床にて", "重い病で、起き上がれなくなりました。枕元の和尚が、出家を勧めています。", [
    { label: "出家する（臨終出家）", desc: "徳↑↑ 死んだら往生しやすい", apply: (st) => { st.flags.rinju = 1; const l = shukke(st); adj(st, { hp: 8 }); l.push("病床で髪を下ろしました。極楽への、駆け込みです。"); return l; } },
    { label: "まだ俗世に未練がある", desc: "生きる気力で治す", apply: (st) => { adj(st, { hp: R() < 0.5 ? 10 : 2 }); return ["出家を断りました。まだやり残したことがあります。具体的には特に思いつきませんが。"]; } }
  ]);
}
// 隠居：家督を跡取りに譲る
function chInkyo(s) {
  s.flags.inkyoAsked = 1;
  const h = s.children.find(c => c.alive && c.heir && s.year - c.y >= 18);
  if (!h) return null;
  return branch(s, "隠居", "数えで" + (s.age + 1) + "。跡取りの「" + childName(h, s.year) + "」も一人前になりました。家督を譲って隠居しますか。", [
    { label: "隠居して家督を譲る", desc: "体↑ 稼ぎ↓ 家の務めを下ろす", apply: (st) => { st.flags.inkyo = 1; adj(st, { hp: 5 }); return ["家督を跡取りに譲り、隠居しました。毎朝、することがありません。三日で飽きました。"]; } },
    { label: "まだ譲らない", desc: "今のまま", apply: () => ["まだ譲らないことにしました。跡取りは、黙っていました。"] }
  ], "Wikipedia「家督」（江戸時代には先代の隠居による相続を家督相続と呼んだ）");
}

/* ---------------- 家業と、ほかの職への道（docs/ie.md 10） ---------------- */
// 一人前（数え十六。武家の男子は十五）の分岐で、家業のほかに、その身分の者が実際に進めた道を出す。
// 家を継いだ跡取りが一人前を過ぎていれば、家督のあとに一度「家業を続ける／家は守りつつ、別の道に進む」。一生の途中でも、ときどき職を変える話が来る。
// 身分を変えずに就く職（手習い師匠・医者・儒者・国学者・水主・鯨組・海女・女髪結）は「職」として段を持つ（s.flags.job）
const CAREER_SRC = {
  tenarai: "Wikipedia「寺子屋」（手習師匠が庶民の子に読み書き・計算を教えた。明治初年の東京の調査では師匠の旧身分は平民〈町人〉が最も多く、次が士族。女性の師匠も86名いた。地方では庄屋・村役人・医者・僧侶が師匠を務めた例もある。浪人の師匠もいた）",
  isha: "Wikipedia「医師」（江戸時代、医者の開業に資格はなく、身分制の外の職業だった。身分の拘束を脱するため、町人や禄を離れた武士、家督を継げない二男・三男の中から医師を目指す者が多く現れた）",
  jisankin: "Wikipedia「御家人」（江戸時代後期には、富裕な町人や農民が困窮した御家人の名目上の養子の身分を金銭で買い取ることが広く行われ、御家人株と呼ばれた。嘉永頃には与力1000両・同心200両・御徒500両という相場も成立した。安永3年・天保7年・嘉永6年には持参金付きの養子を禁じる法令も出された）／「養子」（江戸時代後期には、商人などの資産家の二男以下が持参金を持って武家に養子に行き、武士身分を得る持参金養子が盛んになった）",
  jusha: "Wikipedia「私塾」（儒者が私宅で教えた。幕府・諸藩に公職を持つ儒者が開いたものと、処士〈浪人儒者〉が開いたものがあった）／「部屋住み」（武家の次男以下は、仕官か養子縁組の機会がなければ、浪人となるか当主に扶養されて過ごした）",
  kokugaku: "Wikipedia「荷田春満」（伏見稲荷の社家の子。国学の四大人の一人）／「賀茂真淵」（神職を代々務める岡部家の分家の生まれ。荷田春満に学んだ）／「本居宣長」（伊勢松坂の木綿仲買商の家の生まれ。医師を志して京都に遊学し、のち国学者となった）",
  kako: "Wikipedia「北前船」（寛文12年＝1672年の西廻り航路の整備ののち発展した。北陸など各地の船員は、大坂から歩いて地元に帰って正月を迎え、春先にまた大坂に戻った）／「弁才船」（弁才船の船乗りは「弁財衆」と呼ばれた）",
  kujira: "Wikipedia「日本の捕鯨」（江戸時代には鯨組による組織的な捕鯨が行われた。羽指は鯨突きの専門職。捕鯨の技術は熊野のほか三陸・安房・遠州灘・土佐湾・相模三浦・長州から九州北部の西海地方などに伝わった）",
  ama: "Wikipedia「海人」（海に潜って貝類や海藻をとる。江戸時代から昭和にかけて多かった。伊豆・志摩・徳島・房総・筑前の鐘崎などに伝承と呼び名が残る）",
  kamiyui: "Wikipedia「髪結い」（女の髪型が複雑になり、安永ごろに女髪結いが登場した。顧客の家を訪ねて結った。幕府はたびたび禁止令を出した。江戸時代、女性の専門職は髪結いか産婆などに限られた）",
  yakusha: "Wikipedia「芝居茶屋」（芝居小屋に専属して観客の食事をまかなった。その経営者や使用人の中から、のちに大名跡となる歌舞伎役者も生まれた）／「歌舞伎役者」（名跡は実子や血縁者が継ぐことが多いが、養子や実力のある高弟が継ぐこともあり、芸の上での養子を芸養子という）",
  shokunin: "Wikipedia「職人」（親方の許しを得て弟子入りし、年季奉公するのが通例だった）",
  chugen: "Wikipedia「武家奉公人」（多くは百姓の次男以下などが年季で奉公した）",
  yoshi: "Wikipedia「養子」（商人・農民などの庶民の養子縁組は証文のやり取りだけで縁組も離縁も比較的容易で、「家名の存続」より「家業の経営」を重んじた）",
  ronin: "Wikipedia「浪人」（武士の身分を捨てて町人や百姓になる者、寺子屋の師匠や町道場で身を立てる者もいた）",
  kawata: "Wikipedia「穢多」（皮革の仕事のほか、草履・雪駄づくりとその販売、灯心・筬・竹細工の製造販売、番太・山番・水番などの役を家業とした。田畑を耕して年貢を納めている例もある）",
  hinin: "Wikipedia「非人」（物乞いのほか、街角の清掃や門付などの芸能、長吏の下役として警備、病気の入牢者や少年囚人の世話などにも従事した。非人身分は、身元引受人や十年の経過などで元の身分に戻れた〈足洗い〉）",
  myoseki: "Wikipedia「公家」（享保8年＝1723年、日野西兼栄は断絶していた日野西家が用いてきた「資」の字をとって資敬と改名し、同家の継承を示した）",
  dekasegi: "Wikipedia「人返しの法」（天保14年＝1843年。出稼ぎで江戸に住む者には村役人と領主の免許状を求め、農民が新たに江戸の人別帳に入ることを禁じた。寛政の旧里帰農令も、江戸に流れてきた農民を村へ帰そうとした）",
  oku: "Wikipedia「大奥」（時代が下るにつれて、裕福な町人出の女性が行儀見習い目的で奉公した）",
  geisha: "Wikipedia「芸者」（江戸時代中期ごろから盛んになった。芸者も遊女と同様、前借金を抱えた年季奉公だった）"
};
// 職の段
const JOBS = {
  tenarai: { sts: ["chonin", "ronin", "shinshoku", "shokunin", "hyakusho", "ashigaru", "geino", "bushi"], names: (s) => s.sex === "f" ? ["手習い師匠の手伝い", "手習いの女師匠", "筆子の多い女師匠"] : ["手習い師匠の手伝い", "手習い師匠", "筆子の多い手習い師匠"], need: [14, 40], inc: [0, 0.7, 1.5], metric: "筆子の信頼",
    plans: [{ id: "j_oshie", label: "筆子に手習いと算盤を教える", desc: "縁↑ 財↑ 筆子の信頼↑", eff: { en: 1.5, sai: 0.8, inc: 0.12 } }, { id: "j_tehon", label: "手本を書き、書物を読む", desc: "才↑↑ 筆子の信頼↑", eff: { sai: 2.6 } }],
    how: ["筆子に教え、手本を書くほど積もる。届くと、師匠から寺子屋を任される", "筆子を増やし、親たちの信頼を得るほど積もる"],
    step: [["寺子屋を任される", "年老いた師匠が、筆子をあなたに任せたいと言いました。束脩と謝儀で、暮らしは立つそうです。", "寺子屋を引き継ぎました。朝から夕方まで、子どもの声と墨の匂いの中で暮らします。"], ["筆子が増える", "あなたの寺子屋は評判になり、遠くの町からも筆子が通ってくるようになりました。", "筆子が増え、天神様の掛け軸の前に並ぶ机が、部屋に入りきらなくなりました。"]] },
  isha: { sts: ["chonin"], names: () => ["医者の弟子（薬箱持ち）", "町医者", "評判の町医者"], need: [18, 50], inc: [0, 1, 2.6], metric: "医の腕", label: true,
    plans: [{ id: "j_oshin", label: "患者の家を往診して回る", desc: "財↑ 縁↑ 体↓ 病がうつることも", eff: { inc: 0.3, en: 1.5, hp: -0.3, risk: 0.002, riskC: "往診先でうつった病", riskD: "流行り病の家を、何軒も回ったあとでした。" } }, { id: "j_igaku", label: "医書を読み、本草を学ぶ", desc: "才↑↑ 医の腕↑", eff: { sai: 3 } }],
    how: ["医書を読み、師匠の往診について回るほど積もる。届くと、看板を掲げて開業する", "患者を診て、医書を読むほど積もる"],
    step: [["開業する", "師匠が、そろそろ一人で患者を診てよいと言いました。軒先に「医」の看板を掲げれば、今日から医者です。資格は要りません。", "看板を掲げ、町医者として開業しました。腕は、患者の口が決めます。"], ["評判の医者に", "あなたに診てもらうと治る、という評判が立ちました。大店や武家屋敷からも、駕籠の迎えが来るようになりました。", "評判の医者になりました。薬礼も、それなりに頂けるようになりました。"]] },
  jusha: { sts: ["bushi", "ronin"], m: true, names: () => ["儒学の書生", "私塾を開いた儒者", "藩に召し抱えられた儒者"], need: [20, 70], inc: [0, 1, 3], metric: "学問の評判",
    plans: [{ id: "j_keisho", label: "経書を読み、会読に加わる", desc: "才↑↑ 学問の評判↑", eff: { sai: 3, hp: -0.2 } }, { id: "j_koshaku", label: "門人に講釈する", desc: "縁↑ 財↑ 学問の評判↑", eff: { en: 1.5, inc: 0.15 } }],
    how: ["経書を読み、師について会読を重ねるほど積もる。届くと、自分の私塾を開く", "門人に講釈し、名を知られるほど積もる。届くと、藩に儒者として召し抱えられる話が来る"],
    step: [["私塾を開く", "師が、もう自分で門人を取ってよいと言いました。借家の一間に机を並べれば、私塾です。", "私塾を開きました。門人は、まだ三人です。"], ["藩の儒者に", "藩から、儒者として召し抱えたいという話が来ました。藩校で藩士の子弟に教える役です。", "藩の儒者に召し抱えられました。教える相手は、あなたより禄の多い家の子ばかりです。"]] },
  kokugaku: { sts: ["shinshoku", "chonin"], names: () => ["国学の門人", "門人を抱える国学者"], need: [30], inc: [0, 1.2], metric: "学問の評判",
    plans: [{ id: "j_koten", label: "古い歌と古事記を読み解く", desc: "才↑↑ 学問の評判↑", eff: { sai: 3 } }, { id: "j_monjin", label: "歌会を開き、門人を集める", desc: "縁↑↑", eff: { en: 2.2, inc: 0.05 } }],
    how: ["古典を読み解き、師に書き送るほど積もる。届くと、自分の門人を持つ"],
    step: [["門人を持つ", "あなたの書いた注釈が写されて回り、教えを請いたいという者が訪ねてきました。", "門人を持つ国学者になりました。歌会の日には、狭い座敷に人があふれます。"]] },
  kako: { sts: ["gyomin"], m: true, names: () => ["見習いの水主", "弁財衆（一人前の船乗り）"], need: [18], inc: [0, 1.2], metric: "船乗りの腕",
    plans: [{ id: "j_kaiun", label: "廻船に乗り組んで、遠い湊を回る", desc: "財↑↑ 縁↑ 海が危ない", eff: { inc: 0.55, en: 1, risk: 0.012, riskC: "海難", riskD: "冬の荒れた海でした。" } }, { id: "j_funa", label: "古参の水主に、帆と潮の読み方を習う", desc: "才↑↑ 船乗りの腕↑", eff: { sai: 2.6 } }],
    how: ["廻船に乗り組み、帆と潮を覚えるほど積もる"],
    step: [["一人前の船乗りに", "船頭が、来年からは一人前の水主として乗せると言いました。給金も上がります。", "一人前の船乗りになりました。正月には、大坂から歩いて村に帰ります。"]] },
  kujira: { sts: ["gyomin"], m: true, names: () => ["鯨組の水主", "羽指（鯨突き）"], need: [24], inc: [0, 1.4], metric: "鯨組の腕",
    plans: [{ id: "j_kujira", label: "鯨を追って舟を漕ぐ", desc: "財↑↑ 体↓ 命の危険", eff: { inc: 0.5, hp: -0.6, risk: 0.01, riskC: "鯨漁の事故", riskD: "暴れた鯨の尾が、舟を打ちました。" } }, { id: "j_mori", label: "羽指について銛の扱いを習う", desc: "才↑ 体↑ 鯨組の腕↑", eff: { sai: 1.5, hp: 0.5 } }],
    how: ["鯨を追う舟を漕ぎ、銛の扱いを覚えるほど積もる"],
    step: [["羽指に", "鯨組の元締が、あなたを羽指（鯨突き）に取り立てると言いました。鯨に一番近いところに立つ役です。", "羽指になりました。浜の子どもたちが、あなたの舟を指さします。"]] },
  ama: { sts: ["gyomin"], f: true, names: () => ["海女", "腕の立つ海女"], need: [16], inc: [0, 0.9], metric: "潜りの腕",
    plans: [{ id: "j_moguru", label: "海に潜って、鮑や海藻をとる", desc: "財↑↑ 体↓ 海が危ない", eff: { inc: 0.5, hp: -0.6, risk: 0.005, riskC: "溺死", riskD: "息の続く深さを、少しだけ越えてしまいました。" } }, { id: "j_iki", label: "年寄りの海女に、息の継ぎ方と磯を習う", desc: "才↑↑ 潜りの腕↑", eff: { sai: 2.4 } }],
    how: ["潜って磯を覚えるほど積もる"],
    step: [["腕の立つ海女に", "浜の年寄りが、あなたは磯をよく知っていると言いました。いい漁場に入れてもらえるようになります。", "腕の立つ海女になりました。干し鮑は、遠く長崎から海の向こうへも運ばれていくそうです。"]] },
  kamiyui: { sts: ["chonin", "shokunin", "geino"], f: true, names: () => ["髪結いの見習い", "女髪結", "得意先の多い女髪結"], need: [14, 36], inc: [0, 0.8, 1.6], metric: "髪結いの評判",
    plans: [{ id: "j_yui", label: "櫛を風呂敷に包んで、得意先を回る", desc: "財↑↑ 縁↑", eff: { inc: 0.35, en: 1.2, hp: -0.3 } }, { id: "j_hinagata", label: "新しい髪型を覚える", desc: "才↑↑ 髪結いの評判↑", eff: { sai: 2.5 } }],
    how: ["得意先を回り、新しい髪型を覚えるほど積もる。届くと、一人で得意先を持つ", "評判の髪型を結うほど積もる"],
    step: [["一人前の髪結いに", "師匠が、もう一人で得意先を回ってよいと言いました。", "一人前の女髪結になりました。お上の禁令が出るたびに、しばらく裏口から出入りします。"], ["得意先が増える", "大店のおかみさんや芝居町の女たちから、あなたを名指しで頼みが来るようになりました。", "得意先が増えました。「髪結いの亭主」と、夫がからかわれています。"]] }
};
function jobOf(s) {
  const j = s.flags && s.flags.job, J = j && JOBS[j];
  if (!J || !J.sts.includes(s.st) || (J.m && s.sex !== "m") || (J.f && s.sex !== "f")) return null;
  return J;
}
function jobLadder(s, j) {
  const J = JOBS[j];
  return { names: J.names(s), src: CAREER_SRC[j], steps: J.need.map((n, k) => ({ metric: J.metric, need: n, boost: J.plans.map(p => p.id), how: J.how[k], rp: true })) };
}
function chJobStep(s, key) {
  const j = key.slice(4), J = JOBS[j], lv = lvOf(s, key), L = jobLadder(s, j), t = J.step[lv];
  if (!t) return null;
  return branch(s, t[0], t[1], [
    opt("引き受ける", "段が上がる 以後、稼ぎ↑", t[2], up(key, t[0], (st) => adj(st, { en: 3 }))),
    decline("まだ早いと断る", "断りました。もう少し、腕を磨くことにしました。")
  ], L.src);
}
// 身分・職を移す。段と過ごし方がつじつまの合うように、段の積み立ては一から
function moveTo(st, to, o) {
  o = o || {};
  const from = st.st;
  st.st = to;
  st.flags.job = o.job || null;
  if (o.job) setLv(st, "job_" + o.job, 0);
  if (o.lv) for (const k in o.lv) setLv(st, k, Math.max(o.lv[k], st.flags["L_" + k] || 0));
  if (o.region) st.region = o.region;
  if (o.joka != null) st.flags.joka = o.joka;
  if (st.region === "edo" || st.region === "kamigata") st.flags.joka = 0;
  st.flags.hoko = o.hoko ? 1 : 0;
  rpReset(st); st.flags.risePending = 0;
  if (o.job) st.flags["jobEver_" + o.job] = 1;
  if (from !== to || o.job) { st.flags.tenshoku = (st.flags.tenshoku || 0) + 1; st.flags.careerFrom = st.flags.careerFrom || from; }
  st.flags.coming = 1;
}
const cityOf = (s) => ["kinai", "saigoku", "kamigata"].includes(s.birthRegion) || s.region === "kamigata" ? "kamigata" : "edo";
const KUJIRA_KUNI = ["土佐", "安房", "相模", "長門", "肥前", "筑前", "陸奥", "遠江", "伊勢", "尾張"];
const AMA_KUNI = ["伊豆", "安房", "上総", "阿波", "筑前"];
const KAKO_REG = ["hokuriku", "tohoku", "saigoku", "kinai"];
// 一人前の分岐・跡取りの分岐・途中の転職で出す、家業以外の道（mode: coming / heir / mid）
// keep: 跡取りが家を守りつつ選べる道か。max: その道に進める年齢の上限（数え-1）
function careerList(s, mode) {
  const m = s.sex === "m", st = s.st, f = s.flags, y = s.year, a = s.age, tid = tierId(s);
  const city = isCity(s), rich = s.wealth > 4 * sc(s) || TIER_RICH.includes(tid) || (f.L_hyakusho || 0) >= 2;
  const kuni = kuniOf(s), kn = kuni && kuni.n;
  const out = [];
  const add = (id, label, desc, src, apply, o) => out.push(careerRisk(s, mode, Object.assign({ id, label, desc, src, apply: (x) => { const l = apply(x); x.flags.coming = 1; return l; }, keep: true, max: 45 }, o || {})));
  const J = (job) => f.job === job && jobOf(s);
  const rural = !city && !f.joka;
  // ― 職人の弟子入り ―
  if (m && ["hyakusho", "chonin", "gyomin", "ashigaru", "geino"].includes(st)) add("shokunin", rural ? "城下の職人の親方に弟子入りする" : "職人の親方に弟子入りする", "年季奉公で手に職をつける", CAREER_SRC.shokunin, (x) => { moveTo(x, "shokunin", { joka: rural ? 1 : x.flags.joka, lv: { shokunin: 0 } }); x.flags.shokuEver = 1; setLv(x, "shokunin", 0); return ["職人の親方に、年季奉公で弟子入りしました。親方は、何も教えてくれません。見て盗めということです。"]; }, { max: 25 });
  // ― 江戸・上方へ出る ―
  if (rural && ["hyakusho", "gyomin"].includes(st)) add("edo", "江戸へ出て、長屋で暮らす", "日雇い仕事で稼ぐ。故郷には、たやすく戻れない", SEKI_SRC + "／" + CAREER_SRC.dekasegi, (x) => { const t = michiText(kuniOf(x), "江戸"); moveTo(x, "chonin", { region: "edo" }); x.flags.kyoEver = 1; x.wealth = Math.min(x.wealth, 1); adj(x, { en: 1 }); return [t + "江戸に出て、裏長屋の一間を借りました。" + (x.year >= 1843 ? "村役人と領主の免許状を懐に入れて出ました。" : "")]; }, { max: 40 });
  // ― 武家奉公（中間） ―
  if (m && ["hyakusho", "chonin", "gyomin", "shokunin"].includes(st)) add("chugen", "武家屋敷に中間として奉公する", "刀一本の武家奉公人。年季で入れ替わる", CAREER_SRC.chugen, (x) => { becomeAshigaru(x); x.flags.job = null; rpReset(x); x.flags.tenshoku = (x.flags.tenshoku || 0) + 1; return ["武家屋敷に、中間として奉公することになりました。紺の看板を着て、刀を一本差します。主人の供をして、行列の後ろを歩きます。"]; }, { max: 30 });
  // ― 養子に出る（庶民） ―
  if (m && ["hyakusho", "chonin", "gyomin", "shokunin"].includes(st) && !s.married) add("yoshi", "跡取りのいない家に、養子に入る", "別の家の跡取りになる。家業の腕を見込まれて", CAREER_SRC.yoshi, (x) => { x.flags.yoshi = 1; x.flags.mukoyoshi = 1; x.wealth += sc(x) * rnd(1, 2.5); if (x.st === "hyakusho") setLv(x, "hyakusho", Math.max(1, lvOf(x, "hyakusho"))); if (x.st === "gyomin") setLv(x, "gyomin", Math.max(1, lvOf(x, "gyomin"))); rpReset(x); return ["跡取りのいない家に、養子として入りました。証文一枚の縁組です。家の名より、家業を回せる働き手が欲しかったのだと、あとで聞きました。"]; }, { keep: false, max: 30 });
  // ― 手習い師匠 ―
  const tenaraiOk = ["chonin", "ronin", "shinshoku"].includes(st) || (st === "hyakusho" && (tid === "shoya" || (f.L_hyakusho || 0) >= 2)) || (["shokunin", "geino"].includes(st) && (city || f.joka)) || (st === "ashigaru" && (m || mode !== "coming")) || (st === "bushi" && !m && mode !== "coming");
  if (tenaraiOk && !J("tenarai") && !(st === "ronin" && m)) add("tenarai", m ? "手習い師匠のもとで手伝い、師匠を目指す" : "手習いの女師匠を目指す", "才↑ 子どもに読み書きを教える", CAREER_SRC.tenarai, (x) => { moveTo(x, x.st, { job: "tenarai" }); adj(x, { sai: 2 }); return [m ? "近所の手習い師匠のもとで、筆子の手本を見る手伝いを始めました。" : "手習いの女師匠のもとで、娘たちに読み書きと裁縫を教える手伝いを始めました。"]; });
  // ― 医者 ―
  if (m && (["chonin", "ronin", "shinshoku", "ashigaru", "shokunin"].includes(st) || (st === "bushi" && !f.katoku) || (st === "hyakusho" && tid !== "mizunomi")) && !J("isha")) add("isha", st === "bushi" ? "家を出て、医者に弟子入りする" : "医者に弟子入りする", "医術で身を立てる。資格は要らない", CAREER_SRC.isha, (x) => { const fromBuke = ["bushi", "ronin", "ashigaru"].includes(x.st); moveTo(x, "chonin", { job: "isha", region: rural ? (R() < 0.5 ? cityOf(x) : x.region) : x.region, joka: rural ? 1 : x.flags.joka }); x.flags.ishaFrom = fromBuke ? "buke" : "shomin"; adj(x, { sai: 2 }); return [(fromBuke ? "刀を置き、" : "") + "町医者に弟子入りしました。まずは薬箱を持って、師匠の往診について回ります。" + (fromBuke ? "医者は、身分の外の仕事です。" : "")]; }, { max: 35 });
  // ― 芝居の世界 ―
  if (m && ["chonin", "shokunin"].includes(st) && city) add("yakusha", "芝居町の芝居茶屋に奉公し、役者の道を探る", "芸の世界へ。名跡は、腕のある弟子が継ぐこともある", CAREER_SRC.yakusha, (x) => { moveTo(x, "geino", { lv: { gei_yakusha: 0 } }); x.flags.geinoKind = "yakusha"; setLv(x, "gei_yakusha", 0); return ["芝居町の芝居茶屋に奉公しながら、楽屋に出入りするようになりました。ある役者が、あなたを弟子に取ってもいいと言いました。"]; }, { keep: false, max: 22 });
  // ― 芸の家の子：芝居茶屋の商い（町人） ―
  if (m && st === "geino" && city) add("chaya", "芝居茶屋の商いに入る（町人として）", "芸の世界のそばで、商いをする", CAREER_SRC.yakusha, (x) => { moveTo(x, "chonin", { lv: { tana: 0 } }); return ["芝居茶屋の商いに入りました。舞台には立ちませんが、幕間の弁当と酒の段取りは、誰よりも早くなりました。"]; }, { max: 40 });
  // ― 国学 ―
  if (m && ["shinshoku", "chonin"].includes(st) && y >= 1710 && !J("kokugaku")) add("kokugaku", "国学者の門に入り、古典を学ぶ", "才↑↑ 古事記と万葉集を読み解く", CAREER_SRC.kokugaku, (x) => { moveTo(x, x.st, { job: "kokugaku" }); adj(x, { sai: 3 }); return ["国学者の門人になりました。古い歌と古事記を、一字ずつ読み解いていきます。"]; });
  // ― 武士の次男：学問・浪人・婿養子 ―
  if (m && st === "bushi") {
    if (!J("jusha")) add("jusha", "学問の道に進み、儒者を目指す", "才↑↑ 私塾を開き、藩に召し抱えられる道も", CAREER_SRC.jusha, (x) => { moveTo(x, "bushi", { job: "jusha" }); adj(x, { sai: 3 }); return ["儒者の門に入り、経書を学ぶことにしました。武芸の稽古より、書見台の前にいる時間のほうが長くなりました。"]; });
    if (!f.katoku) add("ronin", "家を出て、浪人として町で身を立てる", "仕官の口を探す。暮らしは苦しい", CAREER_SRC.jusha + "／" + CAREER_SRC.ronin, (x) => { moveTo(x, "ronin", { region: cityOf(x), lv: { ronin: 0 } }); x.flags.ex = null; return ["家を出て、浪人になりました。部屋住みのまま一生を終えるよりは、と思ったのです。町の長屋で、仕官の口を探します。"]; }, { keep: false, max: 35 });
    if (!s.children.length && !s.married && !f.katoku && mode !== "heir") add("muko", "跡取りのいない家へ、婿養子に入る", "別の家の当主になる道。家の格しだい", "Wikipedia「婿養子」（家父長制的家督相続を目的として中世に成立した養子縁組の形態）／「部屋住み」", (x) => { x.flags.mukoyoshi = 1; x.nm.uji = pick(NM.myoji.filter(u => u !== x.nm.uji)); x.flags.job = null; setLv(x, ladderKey(x), Math.max(1, lvOf(x, ladderKey(x)))); x.flags.katoku = 1; adj(x, { en: 2 }); return ["跡取りのいない家に、婿養子として入りました。名字は「" + x.nm.uji + "」になりました。家督を継ぎましたが、家の者は、まだあなたを客のように扱います。"]; }, { keep: false, max: 30 });
  }
  // ― 富裕な町人・百姓の子：持参金を持って御家人の養子に入る（御家人株） ―
  if (m && ["chonin", "hyakusho"].includes(st) && y >= 1750 && !s.married && (rich || s.wealth > 20)) add("jisankin", "持参金を持って、御家人の家に養子に入る", "武士の身分を金で得る", CAREER_SRC.jisankin, (x) => { moveTo(x, "bushi", { region: "edo" }); x.flags.ex = "gokenin"; x.flags.mukoyoshi = 1; x.flags.jisankin = 1; setLv(x, "gokenin", 1); x.flags.katoku = 1; x.nm.uji = pick(NM.myoji.filter(u => u !== x.nm.uji)); adj(x, { en: -2 }); return ["持参金を積んで、江戸の御家人の家に養子に入りました。名字は「" + x.nm.uji + "」になりました。二本差しになりましたが、組屋敷の者たちは、あなたの前の家の商いをみな知っています。"]; }, { keep: false, max: 30 });
  // ― 浪人の子：町人・百姓になる ―
  if (st === "ronin" && m) {
    add("chonin", "刀を置き、町人として商いを始める", "武士の身分を捨てる。暮らしは立てやすい", CAREER_SRC.ronin, (x) => { moveTo(x, "chonin", { region: isCity(x) ? x.region : cityOf(x), lv: { tana: 0 } }); return ["刀を置き、町人として小さな商いを始めました。帳面の付け方は、手習いで覚えた字が役に立ちます。"]; });
    add("hyakusho", "村に入り、百姓になる", "武士の身分を捨てる。田を借りて耕す", CAREER_SRC.ronin, (x) => { moveTo(x, "hyakusho", { region: x.birthRegion === "edo" || x.birthRegion === "kamigata" ? pick(RURAL_REGIONS).k : (isCity(x) ? "kanto" : x.region), lv: { hyakusho: 0 } }); x.birthKuni = x.birthKuni || pick(KUNI[x.region] || KUNI.kanto); return ["刀を置き、村に入って百姓になりました。人別帳に名を載せてもらい、まずは小作から始めます。"]; }, { max: 40 });
  }
  // ― 漁民：水主・鯨組・海女 ―
  if (st === "gyomin") {
    if (m && KAKO_REG.includes(s.region) && y >= 1672 && !J("kako")) add("kako", "廻船の水主になって、遠い湊を回る", "財↑ 海が危ない。正月は村に帰る", CAREER_SRC.kako, (x) => { moveTo(x, "gyomin", { job: "kako" }); return ["湊の廻船に、見習いの水主として乗り組むことになりました。春に出て、冬の初めに大坂に着き、正月には歩いて村に帰ります。"]; }, { max: 35 });
    if (m && KUJIRA_KUNI.includes(kn) && !J("kujira")) add("kujira", "浦の鯨組に加わる", "財↑↑ 命の危険", CAREER_SRC.kujira, (x) => { moveTo(x, "gyomin", { job: "kujira" }); return ["浦の鯨組に加わりました。鯨が来ると、山見の合図で何十艘もの舟が一斉に漕ぎ出します。"]; }, { max: 32 });
    if (!m && AMA_KUNI.includes(kn) && !J("ama")) add("ama", "海女として、海に潜る", "財↑ 海が危ない", CAREER_SRC.ama, (x) => { moveTo(x, "gyomin", { job: "ama" }); return ["海女として、海に潜ることにしました。浜の年寄りの海女が、息の継ぎ方を教えてくれます。"]; }, { max: 35 });
  }
  // ― 女の道：女中奉公・奥奉公・女髪結・芸者 ―
  if (!m && ["hyakusho", "gyomin", "chonin", "shokunin", "geino", "ashigaru", "shinshoku"].includes(st) && !f.oku) {
    add("jochu", st === "chonin" ? "よその商家に女中奉公に出る" : rural ? "城下の商家に女中奉公に出る" : "商家に女中奉公に出る", "住み込みで働き、行儀と読み書きを覚える", "Wikipedia「宗門人別改帳」（婚姻や丁稚奉公などで土地を離れるときは寺請証文を起こした）", (x) => { moveTo(x, "chonin", { joka: rural ? 1 : x.flags.joka, hoko: 1, lv: { jochu: 0 } }); setLv(x, "jochu", 0); return ["商家に、女中として奉公に出ました。朝は誰より早く起き、夜は誰より遅く寝ます。"]; }, { keep: false, max: 25 });
    if (rich && ["hyakusho", "chonin", "shokunin"].includes(st)) add("oku", "武家屋敷に行儀見習いの奉公に上がる", "縁↑ 才↑ 奥の勤め", CAREER_SRC.oku, (x) => { x.flags.oku = 1; x.flags.okuFrom = x.st; if (x.region === "edo") x.flags.ooku = 1; x.flags.job = null; rpReset(x); x.flags.tenshoku = (x.flags.tenshoku || 0) + 1; adj(x, { en: 3, sai: 2 }); return [x.flags.ooku ? "行儀見習いのために、大奥の奥女中に上がりました。建前は武家の娘の勤めですが、裕福な町の娘も多くいます。" : "城下の武家屋敷に、行儀見習いの奉公に上がりました。"]; }, { keep: false, max: 22 });
    if (y >= 1772 && (city || ["chonin", "shokunin", "geino"].includes(st)) && !J("kamiyui")) add("kamiyui", "女髪結に弟子入りする", "財↑ 女の数少ない専門職", CAREER_SRC.kamiyui, (x) => { moveTo(x, ["chonin", "shokunin", "geino"].includes(x.st) ? x.st : "chonin", { job: "kamiyui", region: isCity(x) ? x.region : cityOf(x) }); return ["女髪結に弟子入りしました。櫛の使い方と、流行りの髪型の名を、毎日ひとつずつ覚えます。"]; }, { max: 35 });
    if (geiWord(s) && city && ["chonin", "shokunin"].includes(st)) add("geisha", "置屋に入り、" + geiWord(s) + "になる", "芸で稼ぐ。前借金の年季奉公", CAREER_SRC.geisha, (x) => { moveTo(x, "geino", { lv: { geisha: 0 } }); setLv(x, "geisha", 0); return ["置屋に入り、" + geiWord(x) + "の見習いになりました。前借りの金は、家の借りに消えました。"]; }, { keep: false, max: 20 });
  }
  // ― 公家の次男：断絶した家の名跡を継ぐ ―
  if (m && st === "kuge" && tid !== "jige" && mode !== "heir") add("myoseki", "断絶した公家の名跡を継ぐ（養子に入る）", "別の家の当主になる。家格はその家しだい", CAREER_SRC.myoseki, (x) => { x.flags.genpuku = 1; x.flags.mukoyoshi = 1; x.flags.myoseki = 1; x.nm.uji = pick(NM.kugeHouse.dojo.filter(u => u !== x.nm.uji)); x.rank = Math.max(x.rank, 9); return ["絶えていた公家の家の名跡を継ぐことになりました。名字は「" + x.nm.uji + "」になり、その家に伝わる通字を名に入れて改名する願いを出しました。"]; }, { keep: false });
  if (m && st === "kuge" && tid === "jige") add("isha2", "医者に弟子入りする", "医術で身を立てる。資格は要らない", CAREER_SRC.isha, (x) => { x.flags.genpuku = 1; moveTo(x, "chonin", { job: "isha", region: "kamigata" }); return ["主家への出仕をやめ、京の医者に弟子入りしました。医者は、身分の外の仕事です。"]; }, { keep: false });
  // ― かわた・非人：身分の内の、別の家業 ―
  if (st === "kawata") {
    const hn = (f.kawaKind || tid) === "hinin";
    if (!hn) {
      add("setta", m ? "草履と雪駄を作り、町へ売りに出る" : "草履と雪駄を作り、売り歩く", "才↑ 財↑", CAREER_SRC.kawata, (x) => { x.flags.kawaJob = "setta"; x.plan = plansFor(x).find(p => p.id === "w_setta") || x.plan; adj(x, { sai: 2 }); return ["草履と雪駄を作って、町へ売りに出ることにしました。雪駄の裏に打つ革は、村の者が仕上げたものです。"]; });
      add("take", "竹細工と灯心を作って売る", "才↑ 財↑", CAREER_SRC.kawata, (x) => { x.flags.kawaJob = "take"; x.plan = plansFor(x).find(p => p.id === "w_take") || x.plan; adj(x, { sai: 2 }); return ["竹細工と灯心づくりを覚えることにしました。細かい仕事です。夜なべの灯りは、自分で作った灯心です。"]; });
      add("ta", "村の田畑を耕す", "体↑ 財↑ 年貢を納める", CAREER_SRC.kawata, (x) => { x.flags.kawaJob = "ta"; x.plan = plansFor(x).find(p => p.id === "w_ta") || x.plan; adj(x, { hp: 1 }); return ["村の田畑を耕すことにしました。年貢も、ほかの村と同じように納めます。"]; });
      if (m) add("ban", "番太・山番・水番の役を務める", "縁↑ 村の役", CAREER_SRC.kawata, (x) => { x.flags.kawaJob = "ban"; x.plan = plansFor(x).find(p => p.id === "w_yoriai") || x.plan; adj(x, { en: 2 }); return ["番太や山番・水番の役を務めることになりました。夜回りの拍子木の音は、あなたの手から出ています。"]; });
    } else {
      add("kadozuke", "門付の芸を覚え、家々を回る", "才↑ 財↑", CAREER_SRC.hinin, (x) => { x.flags.kawaJob = "gei"; x.plan = plansFor(x).find(p => p.id === "w_gei") || x.plan; adj(x, { sai: 2 }); return ["門付の芸を覚えることにしました。正月には、家々の門口で祝いの唄をうたいます。"]; });
      add("soji", "持ち場の町の掃除を受け持つ", "縁↑ 体↓", CAREER_SRC.hinin, (x) => { x.flags.kawaJob = "soji"; x.plan = plansFor(x).find(p => p.id === "w_soji") || x.plan; adj(x, { en: 1 }); return ["持ち場の町の、辻や川端の掃除を受け持つことになりました。町の者は、あなたの名を知りません。道がきれいなことだけを知っています。"]; });
      if (m) add("ro", "長吏の下役として、牢の病人の世話をする", "徳↑ 縁↑ 病がうつることも", CAREER_SRC.hinin, (x) => { x.flags.kawaJob = "ro"; x.plan = plansFor(x).find(p => p.id === "w_ro") || x.plan; adj(x, { toku: 2 }); return ["長吏の下役として、病気になった入牢者の世話をすることになりました。誰もやりたがらない仕事です。"]; });
      // 足洗い：無宿などから非人になった者だけ（生まれながらの非人の足洗いは確かめられなかった）
      if ((f.mushukuEver || s.birthStatus !== "kawata") && mode === "mid") add("ashiarai", "身元引受人を頼み、足洗いをして元の身分に戻る", "人別帳に戻る。町の長屋で暮らす", CAREER_SRC.hinin, (x) => { moveTo(x, "chonin", { region: isCity(x) ? x.region : "edo" }); x.flags.kawaKind = null; x.flags.ashiarai = 1; return ["身元を引き受けてくれる人が見つかり、足洗いが認められました。元の身分に戻り、町の長屋で暮らします。"]; }, { keep: false });
    }
  }
  // ― 出家 ―
  if (mode !== "heir" && !["so", "kawata"].includes(st)) add("shukke", m ? "寺に入って出家する" : "尼寺に入る", "徳↑↑ 経と掃除の日々", undefined, (x) => shukke(x), { keep: false, max: 60 });
  // ― 欠落 ―
  if (mode === "coming" && ["hyakusho", "gyomin"].includes(st)) add("kakeochi", "夜のうちに村を抜け出す（欠落）", "年貢も人別帳も置いていく。無宿になる", undefined, (x) => becomeMushuku(x, "夜のうちに村を抜け出しました。人別帳からあなたの名が外され、無宿になりました。村の五人組は、あなたの分まで責めを負います。"), { keep: false });
  return out.filter(o => a <= o.max + (mode === "heir" ? 10 : 0) && (mode !== "heir" || o.keep) && !(s.married && ["jochu", "oku", "geisha", "yakusha", "yoshi", "muko", "myoseki"].includes(o.id)));
}
// 職を変える道の出費と危うさ（釣り合いの調整）。家業を継ぐ・その身分で当たり前の年季奉公や弟子入り・嫁入りは、一人前の分岐ではそのまま。
// c: 出費（身分の規模に掛ける）abs: 出費（両そのまま）。家督のあとの道は1.3倍、一生の途中の転機は2倍
// p: しくじる確率（途中の転機は +0.1）。ng: しくじったときの文。ngLose: しくじったときに失う出費の割合（ふつうは全部）
// note: 後戻りできないことなどの短い注。cap: 道に入ったあと手元に残せる財（身分の規模に掛ける）。rikon: 何年かあとに離縁される確率
// 額と確率はゲーム上の割り切り（出費の名目は、束脩・持参金・口入れ屋など当時あったもの）
const CAREER_RISK = {
  shokunin: { free: true, c: 0.6, p: 0.2, why: "親方への礼金と道具", ng: "親方の家の仕事に馴染めず、一年もたたずに追い出されました。礼金は、戻りません。" },
  edo: { c: 0.5, p: 0.15, why: "路銀と口入れ屋への口銭", ngApply: (x) => becomeMushuku(x, "江戸に出ましたが、請け人になってくれる人が見つからず、長屋も借りられませんでした。人別帳から名が外れ、無宿になりました。") },
  chugen: { c: 0.3, p: 0.15, why: "口入れ屋への口銭", ng: "口入れ屋に口銭を払いましたが、奉公先の屋敷からは、ひと月で暇を出されました。家に戻りました。" },
  yoshi: { c: 0.5, why: "縁組の披露", note: "離縁もたやすい", rikon: 0.3 },
  tenarai: { c: 0.3, p: 0.1, why: "束脩（入門の礼）", ng: "師匠のもとで手伝いを始めましたが、筆子の親たちに頼りないと言われ、話は流れました。" },
  isha: { c: 1.5, p: 0.2, why: "束脩と薬箱", ng: "医者に弟子入りしましたが、師匠に見込みがないと言われ、半年で帰されました。束脩は戻りません。" },
  isha2: { c: 0.4, p: 0.2, why: "束脩と薬箱", ng: "京の医者に弟子入りしましたが、師匠に見込みがないと言われ、半年で帰されました。束脩は戻りません。" },
  yakusha: { c: 0.5, p: 0.35, why: "口利きの礼", note: "芸人の身分になり、元には戻れない", ng: "楽屋に出入りしましたが、師匠の役者の機嫌を損ねて破門され、芝居町を追われました。", ngFx: (x) => adj(x, { en: -4 }) },
  chaya: { c: 2, p: 0.2, why: "店の株と元手", ng: "芝居茶屋の商いに入りましたが、元手を出した茶屋が一年で潰れました。" },
  kokugaku: { c: 0.5, p: 0.1, why: "入門の束脩", ng: "国学者の門を叩きましたが、紹介する人がいないと断られました。" },
  jusha: { c: 0.8, p: 0.1, why: "入門の束脩", ng: "儒者の門に入りましたが、師と学説が合わず、破門されました。" },
  ronin: { note: "後戻りはできない。家の財は持ち出せない", cap: 1 },
  muko: { c: 1.5, p: 0.2, why: "婿入りの支度と持参の金", note: "離縁されることもある", rikon: 0.15, ng: "婿入りの話は、持参の金の額で折り合わず、流れました。支度に使った金は、戻りません。" },
  chonin: { c: 1, p: 0.25, why: "店の元手", ng: "小さな商いを始めましたが、半年で元手を食いつぶしました。刀は、まだ手元にあります。" },
  hyakusho: { c: 0.6, p: 0.15, why: "田を借りる敷金と農具", ng: "村に入ろうとしましたが、寄合が、よそ者の浪人を人別に入れることを渋りました。" },
  kako: { free: true, c: 0.3, p: 0.15, why: "乗り組みの支度", ng: "廻船に乗り組みましたが、船頭に使えないと言われ、次の湊で降ろされました。" },
  kujira: { free: true, c: 0.3, p: 0.15, why: "支度", ng: "鯨組に加わりましたが、元締に足手まといだと言われ、浜に戻されました。" },
  ama: { free: true, c: 0.2, p: 0.15, why: "磯着と道具", ng: "海女として潜り始めましたが、息が続かず、浜の年寄りに止められました。" },
  jochu: { free: true, c: 0.2, p: 0.15, why: "口入れ屋への口銭", ng: "女中奉公に出ましたが、奉公先の奥様と合わず、三月で暇を出されました。" },
  oku: { c: 1.5, p: 0.2, why: "着物と道具の支度", ng: "奥に上がりましたが、勤めが合わず、半年で下がりました。支度の着物だけが残りました。" },
  kamiyui: { c: 0.4, p: 0.15, why: "弟子入りの礼", ng: "女髪結に弟子入りしましたが、師匠と折り合わず、出てきました。" },
  geisha: { note: "前借金の年季奉公で、抜けられない" },
  myoseki: { c: 1, p: 0.15, why: "名跡を継ぐ披露と、その家に残った借財", ng: "名跡を継ぐ話は、取り次ぎの途中で止まり、立ち消えになりました。" },
  ashiarai: { c: 1, p: 0.3, why: "身元引受人への礼", ng: "足洗いの願いは、聞き届けられませんでした。礼金だけが消えました。" },
  shukke: { c: 0.8, p: 0.1, why: "寺への志納", note: "俗世の身分は手放す", ng: "寺の門を叩きましたが、和尚に、俗世の始末をつけてから来いと追い返されました。" },
  jisankin: { abs: 45, p: 0.2, ngLose: 0.15, why: "持参金", note: "表向きは養子縁組", ng: "持参金付きの縁組は、相手の家の親類が渋って流れました。口利きの者への礼だけが消えました。" }
};
function careerRisk(s, mode, o) {
  const C = CAREER_RISK[o.id];
  if (!C || (C.free && mode === "coming")) return o;
  const k = sc(s), mul = mode === "mid" ? 2 : mode === "heir" ? 1.3 : 1;
  const cost = Math.round((C.abs != null ? C.abs * (mode === "mid" ? 1.2 : 1) : (C.c || 0) * k * mul) * 10) / 10;
  const p = C.p ? Math.min(0.6, C.p + (mode === "mid" ? 0.1 : 0)) : 0;
  const big = cost > 3 * k, lack = s.wealth < cost;
  const parts = [];
  if (cost > 0) parts.push("財 " + fmtW(cost) + "〈" + C.why + "〉" + (lack && !big ? "・足りない分は借りる" : ""));
  if (p > 0) parts.push("しくじることもある");
  if (C.note) parts.push(C.note);
  const apply0 = o.apply;
  const pay = (x, amt) => { if (!(amt > 0)) return ""; const short = payOrBorrow(x, amt, C.why); return C.why + "に、" + fmtW(amt) + " 両かかりました。" + (short ? "足りない分は、借りました。" : ""); };
  return Object.assign({}, o, {
    desc: o.desc + (parts.length ? "（" + parts.join("・") + "）" : ""),
    disabled: (big && lack) || o.disabled, reason: big && lack ? "財が足りない（" + C.why + "に " + fmtW(cost) + " 両が要る）" : o.reason,
    apply: (x) => {
      if (p > 0 && R() < p) {
        x.flags.coming = 1; x.flags.careerNg = (x.flags.careerNg || 0) + 1;
        const t = pay(x, cost * (C.ngLose != null ? C.ngLose : 1));
        if (C.ngApply) { const l = C.ngApply(x); return t ? l.concat([t]) : l; }
        if (C.ngFx) C.ngFx(x); else adj(x, { en: -2, hp: -1 });
        return [C.ng + (t ? t : "")];
      }
      const t = pay(x, cost);
      const l = apply0(x) || [];
      if (C.cap != null) x.wealth = Math.min(x.wealth, C.cap * sc(x));
      if (C.rikon && R() < C.rikon) { x.flags.rikonY = x.year + Math.round(rnd(2, 8)); x.flags.rikonKind = o.id; }
      if (t) { if (l.length) l[l.length - 1] += t; else l.push(t); }
      return l;
    }
  });
}
// 何年かあとに来る、縁組のほころび（庶民の縁組は証文のやり取りだけで、離縁も比較的たやすかった）
function careerYear(s) {
  const f = s.flags;
  if (!f.rikonY || s.year < f.rikonY) return;
  const kind = f.rikonKind; f.rikonY = 0; f.rikonKind = null;
  if (s.children.length || !["hyakusho", "chonin", "gyomin", "shokunin", "bushi"].includes(s.st)) return;
  f.yoshi = 0; f.mukoyoshi = 0; adj(s, { en: -4 });
  if (s.married && s.spouseAlive) { s.spouseAlive = false; f.lastLoss = "divorce"; }
  s.wealth = Math.min(s.wealth, Math.max(0, s.wealth) * 0.4);
  if (kind === "muko" && s.st === "bushi") { const key = ladderKey(s); if (key) setLv(s, key, 0); f.katoku = 0; rpReset(s); }
  (s.mem = s.mem || {}).rikon = { l: kind, a: s.age, y: s.year };
  log(s, (kind === "muko" ? "婿養子の縁組を解かれ、実家に戻されました。養家の親類が、あなたを気に入らなかったのです。部屋住みに戻りました。" : "養家と折り合いが悪くなり、離縁されました。証文一枚で結んだ縁は、証文一枚で解けます。実家に戻りました。") + "養家の財は、置いてきました。", "bad", "Wikipedia「養子」（商人・農民などの庶民間の養子縁組は、証文のやり取りだけで縁組も離縁も比較的容易だった）");
}
// 家業を継ぐ道（身分ごと）
function familyOpt(s, mode) {
  const m = s.sex === "m", st = s.st, rural = !isCity(s) && !s.flags.joka;
  const ok = (label, desc, text, fx) => ({ label, desc, apply: (x) => { x.flags.coming = 1; if (fx) fx(x); return [text]; } });
  if (mode === "heir") return ok("家業を続ける", "これまでの暮らしのまま", "家業を続けることにしました。先代のやり方を、少しずつ自分のやり方に変えていきます。");
  switch (st) {
    case "bushi": return ok("家に残り、跡を継ぐために学ぶ", "縁↑", "家に残り、父について家の務めを学ぶことにしました。", (x) => adj(x, { en: 3 }));
    case "ashigaru": return m ? ok("足軽組に入り、親の勤めを継ぐ", "一代限りの建前だが、子が継ぐことが多い", "親の勤めを継いで、足軽組に入ることになりました。", (x) => adj(x, { en: 1 })) : ok("家の内職を手伝い、縁談を待つ", "家にとどまる", "家の内職を手伝いながら、縁談を待つことにしました。");
    case "ronin": return m ? ok("浪人のまま、仕官の口を探す", "父と同じ道", "父と同じように、仕官の口を探すことにしました。町道場にも顔を出します。") : ok("内職で家を助け、縁談を待つ", "家にとどまる", "内職で家を助けながら、縁談を待つことにしました。");
    case "shinshoku": return ok(m ? "家の務めを継ぐために修業する" : "家の務めを手伝う", "家業の神事・法務を学ぶ", m ? "家の務めを継ぐため、修業を始めました。" : "家の務めを手伝うことにしました。");
    case "geino": return ok(m ? "家の芸を継ぐ" : "家の芸を身につける", "芸の家の子として", "家の芸を継ぐことにしました。稽古は、物心つく前から始まっていました。");
    case "kawata": if ((s.flags.kawaKind || tierId(s)) === "hinin") return ok(m ? "番非人として、持ち場の町の番を継ぐ" : "家の番の務めを手伝う", "縁↑", m ? "持ち場の町の番を継ぐことにしました。木戸の開け閉めと夜回りが、あなたの務めです。" : "家の番の務めを手伝うことにしました。", (x) => adj(x, { en: 2 }));
      return ok(m ? "村の親方のもとで、皮の仕事を一から覚える" : "家の仕事を手伝う", "才↑ 体↓", m ? "村の親方のもとで、皮のなめし方を一から覚えることにしました。" : "家の仕事を手伝うことにしました。", (x) => adj(x, { sai: 3, hp: -2 }));
    default: return ok(rural ? "このまま村で暮らす" : "家の仕事を継ぐ", rural ? "村の一員として生きる" : "生まれた町で生きる", rural ? "村に残ることにしました。祭りの日には、若い衆に混じって神輿を担ぎます。" : "家の仕事を継ぐことにしました。");
  }
}
// 2〜4の道を選ぶ（多ければ、くじで4つ）
function pickCareers(list, n) {
  if (list.length <= n) return list;
  const keep = shuffle(list.slice()).slice(0, n);
  return list.filter(o => keep.includes(o));
}
// 一人前の分岐（武家の男子は数え十五、ほかは数え十六）
function chIchinin(s) {
  const list = careerList(s, "coming");
  const extra = [];
  if (s.st === "bushi" && s.sex === "m") extra.push({ label: "剣術の道場に通い、腕を磨く", desc: "体↑ 縁↑", apply: (st) => { st.flags.coming = 1; adj(st, { hp: 4, en: 3 }); return ["剣術の道場に入門しました。竹刀で打たれるのは、思ったより痛いものです。"]; } });
  const o = [familyOpt(s, "coming")].concat(extra, pickCareers(list, 4));
  const buke = s.st === "bushi";
  const src = s.st === "kawata" ? "Wikipedia「穢多」（皮革の加工、草履・雪駄づくりなどを家業とした）" : undefined;
  return branch(s, buke ? "人生の分岐点 ― 武家の子" : "人生の分岐点", "数えで" + (s.age + 1) + "。" + (buke ? "武家の子として、この先の道を決める年になりました。" : "一人前とみなされる年になりました。家業を継ぐか、別の道に進むか。この先、どう生きますか。"), o, src);
}
// 家督のあと：家業を続けるか、家は守りつつ別の道に進むか
function chIeMichi(s) {
  if (!s.alive) return null;
  const list = careerList(s, "heir");
  if (!list.length) return null;
  const o = [familyOpt(s, "heir")].concat(pickCareers(list, 3).map(x => Object.assign({}, x, { label: "家は守りつつ、" + x.label.replace(/^家を出て、/, ""), apply: (st) => { const l = x.apply(st); st.flags.ieMichi = 1; return l.concat(["家の名と墓は、あなたが守り続けます。"]); } })));
  return branch(s, "家督のあとで ― 家業と、ほかの道", "家督を継ぎました。数えで" + (s.age + 1) + "。家業をこのまま続けるか、家の名は守りつつ、別の道に進むか。", o, "Wikipedia「家督」（江戸時代には家督の嫡子単独相続が確立した）");
}
// 一生の途中：職を変える話
function chTenshoku(s) {
  const list = careerList(s, "mid").filter(o => !["shukke", "kakeochi"].includes(o.id));
  if (!list.length) return null;
  const o = pickCareers(list, 2);
  const lead = pick(["知り合いから、思いがけない口がかかりました。", "口入れ屋が、今とは違う仕事の口を持ってきました。", "このままでよいのかと、ふと考えました。別の道の話が、耳に入ってきます。"]);
  return branch(s, "人生の分岐点 ― 別の道", "数えで" + (s.age + 1) + "。" + lead, o.concat([{ label: "今の暮らしを続ける", desc: "今のまま", apply: () => ["今の暮らしを続けることにしました。"] }]));
}
// 監査用：生まれ×男女ごとに、一人前の分岐で出うる道の一覧（くじで絞る前）
function careerAudit(st, sex, year) {
  const s = newLife({ status: st, sex, year: year || 1780 });
  s.age = 15; s.year = s.birthYear + 15;
  if (st === "bushi" && sex === "m") s.age = 14;
  const rows = [];
  if (st === "kuge" || (st === "bushi" && sex === "f")) { s.age = 12; const b = chGenpuku(s); return { family: b.options[0].label, others: b.options.slice(1).map(o => o.label), title: b.title }; }
  const list = careerList(s, "coming");
  return { family: familyOpt(s, "coming").label, others: list.map(o => o.label + "〔" + o.id + "〕"), title: "一人前" };
}

/* ---------------- 立身：立場の段と、次の段までの道のり ---------------- */
// 生まれ×男女ごとに段（ラダー）を決めておき、「功」「財」「縁」が届くと取り立ての分岐が来る。
// 段の境目・積もり方・褒美はゲーム上の設定（段の呼び名と身分の関係は典拠による）
function rpCur(s) { return Math.max(0, Math.floor((s.rp || 0) - (s.flags.rpOff || 0))); }
function rpReset(s) { s.flags.rpOff = s.rp || 0; }
function gainRp(s, n) {
  if (!(n > 0) || !s.alive) return "";
  s.rp = (s.rp || 0) + n;
  const i = riseInfo(s);
  if (!i || !i.rp || !i.need) return "";
  if (rpCur(s) >= i.need) { if (s.flags.risePending) return ""; s.flags.risePending = 1; return "（" + i.metric + "が「" + i.next + "」に届きました）"; }
  return "（" + i.metric + " +" + Math.round(n) + "。「" + i.next + "」まで、あと " + Math.max(0, i.need - rpCur(s)) + "）";
}
// 戦の手柄も、奉公の功に数える（江戸時代の戦は少ない）
function gainKo(s, n) { return gainRp(s, n); }
function riseYear(s) {
  if (s.age < 15 || !s.alive || s.forceDeath) return;
  const i = riseInfo(s);
  if (!i || !i.rp || !i.need) return;
  const pid = s.plan && s.plan.id;
  // 過ごし方で狙って積むほど速い。ただ流されて暮らすだけでは、功はなかなか積もらない
  let g = (i.base == null ? 1 : i.base) * 0.7 + (i.boost && i.boost.includes(pid) ? 2.3 : 0) + s.en / 260 + s.sai / 320;
  g *= (i.mult || 1) * rnd(0.8, 1.2);
  s.rp = (s.rp || 0) + g;
  if (rpCur(s) >= i.need && !s.flags.risePending) s.flags.risePending = 1;
}
function riseTitle(st, t) { st.flags.riseT = t; }
function rpStep(s, name, next, need, metric, how, extra) { return Object.assign({ name, next, metric, cur: rpCur(s), need, how, rp: true }, extra || {}); }

/* ---- 取り立ての関門・出費・失脚（釣り合いの調整） ---- */
// 功が届いても、席が空くかどうかは縁と運しだい。上がるときには付け届け・振る舞い・役の支度の出費がかかる。
// 上がったあとも、しくじり・讒言・争いの責めで下がることがある（段が高いほど起きやすい）。確率と額はゲーム上の割り切り
// HEIR_STEP：その段が「家を継ぐ」段であること（父が老いるか亡くなるまでは継げない）
const HEIR_STEP = { hanshi: 0, hatamoto: 0, gokenin: 0, oodana: 0, shin_shake: 1, shin_monto: 1, shin_oshi: 1 };
// 段ごとの積み増し（kuge は家格の壁で、もう一段遠い）と、席の空きやすさ
const RISE_TUNE = { kuge: { need: 1.5, ch: 0.7 }, jige: { need: 1.4, ch: 0.8 }, nyobo: { need: 1.4, ch: 0.6 }, so_m: { need: 1.6, ch: 0.8 }, so_f: { need: 1.4, ch: 0.6 }, wife: { ch: 0.55 },
  shin_shake: { need: 1.4, ch: 0.7 }, shin_monto: { need: 1.4, ch: 0.7 }, shin_oshi: { need: 1.4, ch: 0.7 } };
function needMul(key, lv) { return HEIR_STEP[key] === lv ? 1.2 : ((RISE_TUNE[key] || {}).need || 1.25); }
function heirHow(s, key, lv) { return HEIR_STEP[key] === lv ? "。ただし父が数え五十六を過ぎるまでは、隠居して譲ってはくれない" : "。届いても、席が空くかどうかは縁と運しだいで、受けるには出費もかかる"; }
function heirWait(s, key) {
  if (HEIR_STEP[key] !== lvOf(s, key)) return false;
  const fa = kinOf(s, "父");
  return !!(fa && fa.age < 55);
}
function riseGroup(key) {
  if (/^job_/.test(key)) return "job";
  if (["hanshi", "hatamoto", "gokenin", "ashigaru"].includes(key)) return "buke";
  if (/^gei_|^geisha/.test(key)) return "gei";
  if (/^shin_|^so_/.test(key)) return "tera";
  return key;
}
const RISE_WHY = { buke: "上役への付け届けと役の支度で", kuge: "装束の新調と御礼の挨拶回りで", jige: "装束の新調と御礼の挨拶回りで", hyakusho: "寄合の振る舞いと村の入用の立て替えで", iemochi: "町内への振る舞いで", oodana: "代替わりの披露で", shokunin: "仲間への披露の振る舞いで", gyomin: "浦の者への振る舞いで", ronin: "仕官の支度（衣服と刀の手入れ）で", tera: "晋山の振る舞いと本寺への上納で", gei: "披露の振る舞いと衣装で", kawata: "寄り合いへの振る舞いで", hinin: "小屋の者への振る舞いで", job: "看板と道具の支度で" };
// 段ごとの出費（身分の規模 sc に掛ける）。財で上がる段（田畑・店・舟など）は、もともと代金を払うので足さない
const RISE_COST = {
  hanshi: [0.3, 0.9, 1.3, 1.8], hatamoto: [0.3, 0.9, 1.3, 1.8], gokenin: [0.3, 0.9, 1.5], ashigaru: [0.4, 0.8, 2.5],
  kuge: [0.5, 0.7, 0.9, 1.1, 1.4], jige: [0.7], hyakusho: [0, 0.8, 2, 3], iemochi: [0.8, 2], oodana: [0.5, 0], gyomin: [0, 0, 1.2],
  shokunin: [0, 1.5], ronin: [0.6, 2.5], shin_shake: [0.6, 1.2], shin_monto: [0.7, 1.2], shin_oshi: [0.6, 1.2], so_m: [0.5, 1.5, 3],
  gei_yakusha: [0.6, 2], gei_joruri: [0.6, 2], gei_misemono: [0.6, 0], geisha: [0.4, 1], kawata: [0.5, 1], hinin: [0.4, 0.8],
  job_tenarai: [0.4, 0.6], job_isha: [1.5, 1.2], job_jusha: [0.8, 1.5], job_kokugaku: [0.6], job_kamiyui: [0.4, 0.6]
};
function riseCost(s, key, lv) { const t = RISE_COST[key]; return t && t[lv] ? Math.round(t[lv] * sc(s) * 10) / 10 : 0; }
// 席が空くか（縁・才・付け届け・運）。上の段ほど狭い
function riseChance(s, i) {
  const lv = lvOf(s, i.key);
  if (HEIR_STEP[i.key] === lv) return 0.92;
  let p = 0.3 + s.en / 300 + s.sai / 800 - 0.07 * Math.max(0, lv - ladderStart(s, i.key));
  if ((s.flags.tsukeY || -99) >= s.year - 2) p += 0.25;
  return clamp(p * ((RISE_TUNE[i.key] || {}).ch || 1), 0.08, 0.75);
}
const MISS_TEXT = {
  buke: ["役に空きが出ましたが、話は上役の縁者に回りました。", "推してくれていた上役が、役替えで遠くへ移りました。話は、振り出しです。", "同じ役を望む家が、ほかに三つありました。付け届けの重さで、負けたようです。"],
  kuge: ["昇進の内意は、別の家の者に下りました。家格が一つ上の家でした。", "推してくれていた摂家の当主が亡くなり、話は立ち消えになりました。"],
  tera: ["本寺の覚えはよかったのですが、話は本寺の縁故の僧に回りました。"],
  gei: ["座元は、あなたの代わりに、贔屓の多い若い者を立てました。"],
  def: ["話はありましたが、まとまりませんでした。先に名の挙がった者がいたのです。", "あと一歩のところで、話は別の者に回りました。運がなかった、と皆が言いました。", "推してくれていた人が病に倒れ、話は立ち消えになりました。"]
};
// 席を逃すと、次の機会まで功を積み直す。最初の段では半ば、その先では七分の一ほどが、その先の道をそのまま閉ざされる（家格・縁故の壁）
function riseMiss(s, i) {
  const g = riseGroup(i.key), t = MISS_TEXT[g] || MISS_TEXT.def;
  const lv = lvOf(s, i.key), first = lv <= ladderStart(s, i.key) || HEIR_STEP[i.key] === lv - 1;
  if (HEIR_STEP[i.key] !== lv && R() < (first ? 0.5 : 0.15)) {
    s.flags["stop_" + i.key] = 1;
    log(s, "「" + i.next + "」への取り立ては、なりませんでした。" + pick(t) + "この先、あなたに同じ話が回ってくることは、なさそうです。", "bad");
    return;
  }
  s.flags.rpOff = (s.flags.rpOff || 0) + i.need * 0.5;
  log(s, "「" + i.next + "」への取り立ては、なりませんでした。" + pick(t), "bad");
}
// 取り立ての分岐の「受ける」選択肢に、出費を足す。足りない分は借りて払い、何年かあとに催促が来る
function withRiseCost(s, key, b) {
  if (!b || !b.options) return b;
  const lv = lvOf(s, key), L = ladderDef(s, key), st = L && L.steps[lv];
  if (st && st.metric === "財") return b;
  const c = riseCost(s, key, lv);
  if (!(c > 0)) return b;
  const why = RISE_WHY[riseGroup(key)] || "振る舞いと支度で";
  b.options = b.options.map(o => o.k !== "rise" ? o : Object.assign({}, o, {
    desc: o.desc + "（財 " + fmtW(c) + (s.wealth < c ? "・足りない分は借りる" : "") + "）",
    apply: (x) => {
      const lines = o.apply(x) || [];
      const short = payOrBorrow(x, c, why.replace(/で$/, ""));
      const add = why + "、" + fmtW(c) + " 両が出ていきました。" + (short ? "足りない分は、借りました。" : "");
      if (lines.length) lines[lines.length - 1] += add; else lines.push(add);
      return lines;
    }
  }));
  return b;
}
// 支度の金を払う。手元で足りなければ、残りを借りる（借りた分は年に三割ほどずつ、利息をつけて返す）
function payOrBorrow(x, amt, why) {
  if (!(amt > 0)) return false;
  if (x.wealth >= amt) { x.wealth -= amt; return false; }
  const have = Math.max(0, x.wealth), rest = amt - have;
  x.wealth -= have;
  const L = x.flags.riseLoan || { bal: 0 };
  x.flags.riseLoan = { y: x.year, bal: (L.bal || 0) + rest, why, told: 0 };
  return true;
}
function riseLoanYear(s) {
  const L = s.flags.riseLoan;
  if (!L || !(L.bal > 0) || s.year <= L.y) return;
  const pay = Math.min(L.bal, Math.max(0.3, L.bal * 0.3));
  s.wealth -= pay + L.bal * 0.12; L.bal -= pay;
  if (!L.told && s.year - L.y >= 2 && L.bal > 0.01) { L.told = 1; adj(s, { en: -1 }); log(s, agoText(s.year - L.y) + "に、" + L.why + "のために借りた金の返済が続いています。利息は年に一割二分。貸し手は、盆と暮れに必ず顔を出します。", "bad"); }
  if (L.bal <= 0.01) { s.flags.riseLoan = null; log(s, L.why + "のために借りた金を、ようやく返し終えました。", "n"); }
}
// 失脚・降格：上がった分だけ、下がる危うさがある
const FALL = { hanshi: 0.012, hatamoto: 0.012, gokenin: 0.012, ashigaru: 0.01, kuge: 0.008, jige: 0.008, hyakusho: 0.011, iemochi: 0.01, oodana: 0.015, hoko: 0.014, shokunin: 0.008, gyomin: 0.01, ronin: 0.012,
  shin_oshi: 0.01, so_m: 0.007, gei_yakusha: 0.016, gei_joruri: 0.016, gei_misemono: 0.016, geisha: 0.014, kawata: 0.008, hinin: 0.008, ooku: 0.01, okuH: 0.01, nyobo: 0.01,
  job_tenarai: 0.008, job_isha: 0.012, job_jusha: 0.01, job_kokugaku: 0.008, job_kamiyui: 0.012 };
// 下がっても、ここより下には落ちない（家を継いだ当主は部屋住みには戻らない、など）
const FALL_FLOOR = { hanshi: 1, hatamoto: 1, gokenin: 1, oodana: 1, hyakusho: 1, gyomin: 2, ashigaru: 1 };
const FALL_TEXT = {
  buke: [["上役のしくじりの責めを、あなたが負わされました。", "閉門を命じられ、役を解かれました。"], ["同役の者の讒言で、お役目の不始末を咎められました。", "閉門を命じられ、役を解かれました。"], ["殿の代替わりで、新しい側近たちが役を固めました。", "あなたの役は、取り上げられました。"], ["預かっていた役所の帳尻が合わず、責めを問われました。", "役を解かれました。"]],
  kuge: [["朝廷の中の争いに巻き込まれました。", "官を解かれ、しばらく謹慎を命じられました。"], ["摂家の不興を買いました。", "役を外されました。"]],
  hyakusho: [["村の者たちが、年貢と村入用の割り付けに不正があると代官所に訴え出ました（村方騒動）。", "役を退くことになりました。"], ["代官が替わり、新しい代官はあなたを嫌いました。", "役を退きました。"]],
  iemochi: [["町内の揉めごとの裁きに、恨みを買いました。", "役を退きました。"]],
  oodana: [["出店を任せた番頭が帳面をごまかし、大きな穴をあけました。", "出店を畳みました。"]],
  hoko: [["預かった仕入れで大きな損を出しました。", "主人の信用を失い、役を下げられました。"]],
  shokunin: [["弟子たちが、別の親方のもとへ移っていきました。", "親方の看板を下ろしました。"]],
  gyomin: [["漁場の境の争いで、隣の浦に負けました。", "責めを負い、役を退きました。"]],
  ronin: [["師匠をしていた家の筆子が、新しくできた寺子屋に移っていきました。", "教える場所を失いました。"]],
  tera: [["檀家の総代と揉めました。", "寺を退くことになりました。"]],
  gei: [["贔屓の客が、若い役者に移っていきました。", "役が付かなくなりました。"]],
  kawata: [["上の頭の不興を買いました。", "役を外されました。"]],
  oku: [["奥の女中どうしの争いに巻き込まれました。", "役を下げられました。"]],
  job: [["悪い評判が立ちました。根も葉もない話でしたが、", "客が離れていきました。"]]
};
function fallGroup(key) {
  if (["kuge", "jige"].includes(key)) return "kuge";
  if (["ooku", "okuH", "nyobo"].includes(key)) return "oku";
  if (key === "geisha" || /^gei_/.test(key)) return "gei";
  if (key === "hinin") return "kawata";
  return riseGroup(key);
}
function fallYear(s) {
  if (s.age < 18 || !s.alive || s.forceDeath) return;
  const key = ladderKey(s); if (!key || !FALL[key]) return;
  const lv = lvOf(s, key), floor = Math.max(ladderStart(s, key), FALL_FLOOR[key] || 0), above = lv - floor;
  if (above <= 0 || (s.flags.lastRiseY || -99) >= s.year - 3) return; // 上がってすぐは、まだ咎めも妬みも届かない
  let p = FALL[key] * above * (s.en < 25 ? 1.6 : 1) * (riseGroup(key) === "buke" && s.year < 1652 ? 1.4 : 1);
  if (R() >= p) return;
  doFall(s, key, lv, above);
}
// 外から決まる失脚（宝暦事件など）。上がっていなければ何も起きない
function forceFall(s, t0) {
  const key = ladderKey(s); if (!key) return false;
  const lv = lvOf(s, key), floor = Math.max(ladderStart(s, key), FALL_FLOOR[key] || 0);
  if (lv - floor <= 0) return false;
  doFall(s, key, lv, lv - floor, t0);
  return true;
}
function doFall(s, key, lv, above, t0) {
  const L = ladderDef(s, key), g = fallGroup(key), t = t0 || pick(FALL_TEXT[g] || FALL_TEXT.job);
  setLv(s, key, lv - 1); rpReset(s); s.flags.risePending = 0;
  s.flags.fallN = (s.flags.fallN || 0) + 1; s.flags.fallY = s.year;
  adj(s, { en: -5 });
  let extra = "";
  if (g === "buke" && s.st === "bushi" && above >= 2 && R() < 0.3) { s.flags.ryoLost = (s.flags.ryoLost || 0) + 1; s.wealth -= Math.max(0, s.wealth) * 0.3; extra = "家禄も削られました（減知）。"; }
  if (g === "kuge") s.flags.shutsushiStop = 3;
  (s.mem = s.mem || {}).shikkyaku = { l: "1", a: s.age, y: s.year };
  log(s, t[0] + t[1] + "「" + L.names[lv] + "」から「" + L.names[lv - 1] + "」に下がりました。" + extra, "bad", FALL_SRC[g] || undefined);
}
const FALL_SRC = {
  buke: "Wikipedia「閉門」（江戸時代の刑罰の一つで、武士・僧侶などに科せられた。50日または100日、門を閉ざし、昼夜とも出入りを許さなかった）／「借上 (近世)」",
  hyakusho: "Wikipedia「庄屋」（村方騒動のなかには、庄屋の年貢・村入用の不正や、村民への私的な夫役を原因としたものが多い）",
  kuge: "Wikipedia「宝暦事件」（1758年、関白の近衛内前は天皇の近習7名を追放し、関係した公卿を罷免・永蟄居・謹慎に処した）",
  oku: "Wikipedia「江島生島事件」（正徳4年＝1714年、大奥の御年寄・江島が処罰され、関係者1400名が処罰された）"
};

const SHOYA_SRC = "Wikipedia「庄屋」（村方三役の一つ。呼び名は関西で庄屋、関東で名主、東北・北陸で肝煎。選び方は世襲・年番・入札などさまざま。数か村から十数か村を束ねる大庄屋〈大名主・割元・大肝煎・十村など〉が置かれた所もある）／「地方三役」（庄屋・組頭・百姓代）";
function shoyaName(s) { const r = s.birthRegion; return r === "kanto" ? "名主" : (r === "tohoku" || r === "hokuriku") ? "肝煎" : "庄屋"; }
function houseWord(s) { return ({ hyakusho: "百姓の家", chonin: "商いの家", shokunin: "職人の家", gyomin: "浦の家", bushi: "武家", ashigaru: "足軽の家", ronin: "浪人の家", shinshoku: "社家・寺", kawata: "村の家", geino: "芸人の家", kuge: "公家" })[s.st] || "家"; }

// どの段を上るか
function ladderKey(s) {
  const m = s.sex === "m", f = s.flags, tid = tierId(s);
  if (s.st === "so") return m ? "so_m" : "so_f";
  if (s.st === "yujo") return "yujo";
  if (s.st === "mushuku") return "mushuku";
  if (jobOf(s)) return "job_" + f.job;
  if (!m && f.oku) return f.ooku ? "ooku" : "okuH";
  if (s.st === "chonin" && (f.hoko || f.noren)) return m ? "hoko" : "jochu";
  if (!m) {
    if (s.st === "kuge") return (f.nyobo || !s.married) ? "nyobo" : "wife";
    if (s.st === "geino") return "geisha";
    return "wife";
  }
  switch (s.st) {
    case "hyakusho": return "hyakusho";
    case "chonin": return (tid === "oodana" || f.oodanaHeir) ? "oodana" : (tid === "iemochi" || f.iemochi) ? "iemochi" : "tana";
    case "shokunin": return "shokunin";
    case "gyomin": return "gyomin";
    case "bushi": return f.ex === "hatamoto" || tid === "hatamoto" ? "hatamoto" : (f.ex === "gokenin" || tid === "gokenin") ? "gokenin" : "hanshi";
    case "ashigaru": return "ashigaru";
    case "ronin": return "ronin";
    case "kuge": return tierId(s) === "jige" ? "jige" : "kuge";
    case "shinshoku": return "shin_" + (f.shinKind || tid || "shake");
    case "geino": return "gei_" + (f.geinoKind || tid || "misemono");
    case "kawata": return (f.kawaKind || tid) === "hinin" ? "hinin" : "kawata";
  }
  return null;
}
// 段の始まり（生まれの暮らし向きで決まる）
function ladderStart(s, key) {
  const tid = tierId(s);
  if (key === "hyakusho") return tid === "shoya" ? 2 : tid === "hon" ? 1 : 0;
  if (key === "tana") return tid === "omote" ? 1 : 0;
  if (key === "shokunin") return tid === "oyakata" ? 1 : 0;
  if (key === "gyomin") return tid === "amimoto" ? 2 : tid === "funemochi" ? 1 : 0;
  if (key === "ashigaru") return tid === "ashigaru" ? 1 : 0;
  if (key === "ronin") return tid === "shisho" ? 1 : 0;
  if (key === "wife") return s.married ? 1 : 0;
  if (key === "yujo") return s.age < 12 ? 0 : s.age < 16 ? 1 : 2;
  return 0;
}
function lvOf(s, key) { key = key || ladderKey(s); if (!key) return 0; const k = "L_" + key; if (s.flags[k] == null) s.flags[k] = ladderStart(s, key); return s.flags[k]; }
function setLv(s, key, v) { s.flags["L_" + key] = v; }

// 段の定義。steps[i] は i 段目から i+1 段目へ上がる条件
// metric: "rp"（毎年の過ごし方と出来事で積もる功）/ "財" / "縁" / "event"（決まった出来事で上がる）
// 女の芸者：江戸時代中期ごろから盛んになった（それより前は呼び名を当てない）。上方では女は芸子と呼ばれた
function geiWord(s) { if (s.year < 1730) return null; return ["kamigata", "kinai", "saigoku"].includes(s.region) ? "芸子" : "芸者"; }
function ladderDef(s, key) {
  if (key && key.startsWith("job_")) return JOBS[key.slice(4)] ? jobLadder(s, key.slice(4)) : null;
  const f = s.flags, tid = tierId(s), y = s.year, edo = s.region === "edo";
  const W = (need, cost, how) => ({ metric: "財", need, cost, how });
  const E = (need, how) => ({ metric: "縁", need, how });
  const P = (need, metric, boost, how, extra) => Object.assign({ metric, need, boost, how, rp: true }, extra || {});
  const EV = (how, short) => ({ metric: "event", how, short });
  const shoya = shoyaName(s);
  switch (key) {
    case "hyakusho": return { names: ["水呑百姓", "本百姓", "組頭", shoya, "大庄屋"], src: SHOYA_SRC, steps: [
      W(8, 6, "財が8貯まると、質流れの田畑を手に入れる話が来る（田畑の永代売りは1643年から禁じられているが、質流れで実際には売り買いされている）"),
      E(34, "縁が34を超えると、寄合で組頭に推されることがある"),
      E(tid === "shoya" ? 40 : 50, tid === "shoya" ? "名主の家の跡取り。縁を厚くしておけば、代替わりのときに村が認める" : "縁が厚く（50ほど）、数え31を過ぎれば、入札や寄合で" + shoya + "に選ばれることがある"),
      P(40, "村の務め", ["f_yoriai"], "寄合をまとめ、村の用を務めるほど積もる。届くと、数か村を束ねる大庄屋の話が来る")
    ] };
    case "tana": return { names: ["裏店の店借", "表店の借家", "家持"], src: "Wikipedia「町人」（家屋敷を持つ家持層から裏店の下層町人まで落差があった。幕府の定義では居宅を所有する者を町人と呼んだ）", steps: [
      W(6, 4, "財が6貯まると、表通りの店を借りる話が来る"),
      W(26, 18, "財が26貯まると、家と土地を買って家持になる話が来る")
    ] };
    case "iemochi": return { names: ["家持の町人", "五人組の組頭", "町役人（町年寄・町名主の役）"], src: "Wikipedia「五人組 (日本史)」（町では地主・家持を五戸前後で組にし、組頭を置いた）／「町年寄」（町政を司る町役人。選任は世襲の場合と選挙の場合があった）", steps: [
      E(36, "町内の寄り合いに出て縁を厚くすると、五人組の組頭を任される"),
      E(55, "縁がとても厚くなると、町役人に推される")
    ] };
    case "oodana": return { names: ["大店の跡取り", "大店の主人", "出店を持つ大店の主人"], src: "Wikipedia「丁稚」（番頭は支店を任されたり暖簾分けされたりした）", steps: [
      P(24, "家業の修業", ["p_akinai", "p_cho", "p_hard"], "商いと町内の用に励むほど積もる。届くと、父が隠居して店を譲ると言い出す。父が先に亡くなれば、そのまま継ぐ"),
      W(70, 40, "財が70貯まると、出店（支店）を出す話が来る")
    ] };
    case "hoko": return { names: ["丁稚（小僧）", "手代", "番頭", "暖簾分けの主人"], src: "Wikipedia「丁稚」（10歳前後で住み込み、無給。半数ほどが手代に。番頭はおおむね30歳前後。三井家で暖簾分けまで届くのは300人に1人）", steps: [
      P(16, "奉公の功", ["h_tsutome", "h_soroban"], "店の仕事に励み、算盤と帳付けを覚えるほど積もる。丁稚のうち、手代になれるのは半分ほど"),
      P(34, "奉公の功", ["h_tsutome", "h_soroban"], "手代として主人や番頭の手足になって働くほど積もる"),
      P(70, "奉公の功", ["h_tsutome", "h_soroban"], "番頭として店を差配するほど積もる。暖簾分けまで届くのは、ごくわずか")
    ] };
    case "jochu": return { names: ["女中奉公の娘", "頼りにされる女中"], steps: [
      P(20, "奉公の功", ["h_tsutome", "h_soroban"], "奉公先の家の用を務め、読み書きと行儀を覚えるほど積もる")
    ] };
    case "shokunin": return { names: ["弟子（年季奉公）", "職人", "親方"], src: "Wikipedia「職人」（親方の許しを得て弟子入りし、年季奉公するのが通例だった）", steps: [
      P(16, "腕", ["k_ude", "p_hard"], "腕を磨き、親方の仕事を手伝うほど積もる。年季が明けると、一人前の職人"),
      P(46, "腕と信用", ["k_ude", "k_shigoto", "k_deshi"], "腕を磨き、普請場を回って得意先を増やすほど積もる。届くと、弟子を抱える親方になる話が来る")
    ] };
    case "gyomin": return { names: ["網子", "舟持ち", "網元", "村役人を兼ねる網元"], src: "Wikipedia「網元」（網元は浦の漁業権を握り、村役人を兼ねて地域を支配する者もいた）", steps: [
      W(6, 4.5, "財が6貯まると、自分の舟を手に入れる話が来る"),
      W(32, 22, "財が32貯まると、大きな網を仕立てて網子を抱える話が来る"),
      E(46, "縁が厚くなると、浦の村役人を任される")
    ] };
    case "hanshi": {
      const cap = (tid === "kachi" || f.ex) ? 2 : tid === "joshi" ? 4 : 3;
      const names = ["部屋住み", "家督を継いだ家臣", "役付き（郡奉行・町奉行など）", "重役（用人など）", "家老"];
      return { names, cap, src: "Wikipedia「家督」（江戸時代には先代の死による跡目相続と、隠居による家督相続を呼び分けた）／「郡代」（郡奉行。領主に代わり郡単位で徴税・司法を担った）／「用人」／「家老」（重臣の中から任じられ、譜代の家臣が通常）", steps: [
      P(14, "家中の信望", ["b_tsutome", "b_gaku", "b_bu"], "役目の見習いと学問に励むほど積もる。届くと、父が隠居して家督を譲ると言い出す。父が先に亡くなれば、跡目を継ぐ"),
      P(34, "奉公の功", ["b_tsutome", "b_gaku", "b_tsukiai"], tid === "kachi" ? "役目に精勤し、学問を積むほど積もる。徒士の家から上がれるのは、ここまで" : "役目に精勤し、学問を積むほど積もる"),
      P(70, "奉公の功", ["b_tsutome", "b_gaku", "b_tsukiai"], tid === "joshi" ? "重臣の家の者として、役目と付き合いを重ねるほど積もる" : "役目と付き合いを重ねるほど積もる。平の家臣の家から上がれるのは、ここまで"),
      P(110, "奉公の功", ["b_tsutome", "b_tsukiai"], "家老は、代々の重臣の家から選ばれる")
    ] };
    }
    case "hatamoto": return { names: ["部屋住み", "小普請", "番入り（大番・書院番など）", "役方の役（勘定・目付など）", "奉行"], src: "Wikipedia「旗本」（役職は軍事の番方〈大番・書院番・小姓組など〉と行政の役方に分かれた。無役は寄合・小普請に入った）／「享保の改革」（1723年、禄高の足りない者を役職につけるため、在職中だけ禄を引き上げる足高の制）", steps: [
      P(12, "家中の信望", ["b_tsutome", "b_gaku", "b_bu"], "学問と武芸に励むほど積もる。届くと、父が隠居して家督を譲る。父が先に亡くなれば、跡目を継ぐ"),
      P(26, "奉公の功", ["b_tsutome", "b_tsukiai", "b_bu"], "上役への付け届けと武芸の稽古で、番入りの声がかかる。無役のあいだは小普請金を納める"),
      P(54, "奉公の功", ["b_tsutome", "b_gaku", "b_tsukiai"], "番方の勤めと学問を重ねるほど積もる"),
      P(96, "奉公の功", ["b_tsutome", "b_tsukiai"], "役方で実績を重ね、上役の覚えがよくなると、奉行の話が来る")
    ] };
    case "gokenin": return { names: ["部屋住み", "小普請の御家人", "番方・与力・同心の勤め", "旗本の役に登用"], src: "Wikipedia「御家人」（勘定所・普請方・番士・町奉行所の与力や同心を務めた。有能な御家人は旗本の就く上位の役職に登用されることもあった）", steps: [
      P(12, "家中の信望", ["b_tsutome", "b_gaku", "b_bu"], "学問と武芸に励むほど積もる。届けば、家督を継ぐ"),
      P(22, "奉公の功", ["b_tsutome", "b_tsukiai", "b_bu"], "付け届けと稽古を重ねると、勤め口の声がかかる"),
      P(80, "奉公の功", ["b_tsutome", "b_gaku"], "勤めと学問で実績を重ねるほど積もる。登用されるのは、ごくわずか")
    ] };
    case "ashigaru": return { names: ["中間", "足軽", "押足軽（中間を指揮する足軽）", "士分に取り立て"], src: "Wikipedia「足軽」（中間は刀一本で部屋に合宿、足軽は二刀・羽織・苗字を許され長屋住まい。中間・小者を指揮する押足軽、下級事務の物書き足軽もいた。一代限りの建前だが世襲も可能）／「武家奉公人」", steps: [
      P(12, "奉公の功", ["a_tsutome", "a_bu"], "勤めに励むほど積もる。届くと、足軽組に入る話が来る"),
      P(30, "奉公の功", ["a_tsutome", "a_kakimono"], "勤めと読み書きに励むほど積もる"),
      P(100, "奉公の功", ["a_tsutome", "a_kakimono"], "長年の勤めで、士分への取り立てが話に上ることがある。ごくまれに")
    ] };
    case "ronin": return { names: ["浪人", "手習い師匠・町道場の師範", "仕官"], src: "Wikipedia「浪人」（寺子屋の師匠や町道場で身を立てる者もいた。江戸時代には大名家が新規の召し抱えをあまり行わず、再仕官の道は限られた）", steps: [
      P(14, "縁故", ["r_tenarai", "r_dojo", "r_naishoku"], "手習いを教え、町道場に顔を出すほど積もる"),
      P(y >= 1651 ? 90 : 60, "縁故", ["r_shikan", "r_dojo", "r_tenarai"], "仕官の口を探して回るほど積もる。大名家は新しく人を召し抱えたがらないので、とても遠い")
    ] };
    case "kuge": {
      const cap = tid === "sekke" ? 5 : 4;
      return { names: ["叙爵した公家", "殿上人（昇殿）", "参議（公卿）", "中納言", "大納言", "大臣"], cap, src: "Wikipedia「堂上家」（清涼殿の殿上間に昇殿する資格を世襲。公卿になれる家柄）／「公家」（家格によって昇れる官職が違う）", steps: [
        P(10, "出仕の功", ["n_work", "k_kagaku", "k_nikki"], "朝廷に出仕し、家業と先例に励むほど積もる"),
        P(26, "出仕の功", ["n_work", "k_kagaku", "k_nikki"], "朝廷に出仕し、家業と先例に励むほど積もる"),
        P(46, "出仕の功", ["n_work", "k_kagaku"], "朝廷に出仕するほど積もる"),
        P(66, "出仕の功", ["n_work", "k_kagaku"], "朝廷に出仕するほど積もる。家格によって、上れるところが決まっている"),
        P(90, "出仕の功", ["n_work"], "大臣に上れるのは、摂家・清華家・大臣家だけ")
      ] };
    }
    case "jige": return { names: ["地下の侍（堂上家の使用人）", "諸大夫（堂上家の家司）"], src: "Wikipedia「公家」（地下家の身分。諸大夫は六位から四位で堂上家の家司などを務め、侍は六位程度の堂上家の使用人）", steps: [
      P(30, "出仕の功", ["n_work", "k_nikki", "k_kagaku"], "主家の用を務め、日記と先例に通じるほど積もる")
    ] };
    case "nyobo": return { names: ["公家の姫君", "御所の女房", "掌侍（内侍）", "典侍"], src: "Wikipedia「掌侍」（尚侍・典侍とともに後宮の実務を取り仕切った）", steps: [
      EV("過ごし方「御所に女房として仕える」を選ぶと、出仕の口がかかる。縁が厚いほど早い", "要るもの：出仕の口（縁しだい）"),
      P(16, "宮仕えの功", ["nf_nyobo", "nf_mono"], "御所の女房として仕えるほど積もる"),
      P(46, "宮仕えの功", ["nf_nyobo"], "長く宮仕えを続けるほど積もる")
    ] };
    case "ooku": {
      const cap = f.okuFrom === "bushi" ? 4 : 2;
      return { names: ["御半下（御末）", "御三之間", "御次", "御中﨟", "御年寄"], cap, src: "Wikipedia「大奥」（江戸時代後期の奥女中の役職。御年寄は大奥の万事を取り仕切り、中﨟から将軍の側室が選ばれた。奥女中は旗本・御家人の娘が建前だが、時代が下ると裕福な町人の娘も行儀見習いで奉公した）", steps: [
        P(12, "奥の勤め", ["bf_oku"], "奥の勤めに精を出すほど積もる"),
        P(26, "奥の勤め", ["bf_oku"], "奥の勤めに精を出すほど積もる"),
        P(52, "奥の勤め", ["bf_oku"], "家柄と器量が問われる。町人の娘は、ここまで"),
        P(96, "奥の勤め", ["bf_oku"], "大奥の万事を取り仕切る役。何十年もかかる")
      ] };
    }
    case "okuH": return { names: ["大名家の奥女中", "奥の役付きの女中"], src: "Wikipedia「大奥」（幕府から給金を受けた女中は、将軍家の姫君の輿入れ先などの大名家にもいた）", steps: [
      P(24, "奥の勤め", ["bf_oku"], "奥の勤めに精を出すほど積もる")
    ] };
    case "wife": {
      const h = houseWord(s), bushi = s.st === "bushi" || s.st === "kuge";
      return { names: [h + "の娘", bushi ? h + "の妻（奥様）" : h + "の嫁", bushi ? "奥を取り仕切る妻" : "家を切り盛りする女房", "家を預かる後家"], steps: [
        EV("縁談は家と家とで決まる。過ごし方「縁談を待つ」を選び、縁を厚くしておくと話が来やすい", "要るもの：縁談（縁しだい）"),
        P(14, "家の切り盛り", ["bf_ie", "p_hard", "f_hata", "bf_naishoku", "t_hoji"], "家の切り盛りと稼ぎに励むほど積もる"),
        EV("夫に先立たれたとき、子が幼ければ、後家として家を預かることがある", "夫に先立たれたときだけ")
      ] };
    }
    case "geisha": { const g = geiWord(s); return { names: ["芸人の家の娘", g ? "座敷に出る" + g : "座敷で芸を見せる女", g ? "名の知れた" + g : "名の知れた芸の女"], src: "Wikipedia「芸者」（太夫遊びが下火となった江戸時代中期ごろから盛んになった。江戸では男芸者と女芸者がいて、京・大坂では女は芸子と呼ばれた。芸妓も遊女と同様に前借金を抱えた年季奉公だった）", steps: [
      P(12, "芸の評判", ["g_shamisen", "g_zashiki"], "三味線と踊りを磨き、座敷に出るほど積もる"),
      P(44, "芸の評判", ["g_shamisen", "g_zashiki"], "芸を磨き続けるほど積もる")
    ] }; }
    case "shin_shake": return { names: ["社家の跡取り", "禰宜", "神主"], src: "Wikipedia「社家」／「吉田神道」（1665年の諸社禰宜神主法度で吉田家が神道本所とされた）", steps: [
      P(14, "神事の務め", ["sh_matsuri", "sh_kito", "sh_gaku"], "祭りと神事を務め、学問をするほど積もる"),
      P(40, "神事の務め", ["sh_matsuri", "sh_kito"], "祭りと祈祷を重ね、氏子の信頼を得るほど積もる")
    ] };
    case "shin_monto": return { names: ["寺の子", "得度した僧", "住職"], src: "Wikipedia「浄土真宗」（僧侶にも妻帯が許された。明治まで表立って妻帯が許されたのは真宗だけ）／「本末制度」（本寺が僧の任命や住職の任免を行った）", steps: [
      P(10, "修学", ["t_gaku", "t_hoji"], "聖教を読み、法事を手伝うほど積もる。届くと、本山で得度する"),
      P(32, "檀家の信頼", ["t_hoji", "t_gaku"], "法事と葬式を務め、法話を重ねるほど積もる。届くと、寺を継ぐ")
    ] };
    case "shin_oshi": return { names: ["御師の家の子", "国々の講を回る御師", "御師の家の主"], src: "Wikipedia「御師」（参詣者の祈祷・案内・宿泊の世話をした。伊勢では各地の檀家と結びついた）／「伊勢参り」（お伊勢講）", steps: [
      P(12, "檀家の縁", ["o_kubari", "o_yado"], "国々の講を回り、参宮の客をもてなすほど積もる"),
      P(38, "檀家の縁", ["o_kubari", "o_yado"], "檀家の講を増やすほど積もる")
    ] };
    case "gei_yakusha": return { names: ["端役の役者", "役のつく役者（立役・女方など）", "座の看板役者"], src: "Wikipedia「歌舞伎」（延宝8年＝1680年ごろまでに立役・女方・若衆方・親仁方などの役柄が出そろった。元禄期には初代市川團十郎が荒事で評判をとった）", steps: [
      P(16, "芸の評判", ["g_keiko", "g_butai"], "芸を磨き、舞台に出続けるほど積もる"),
      P(56, "芸の評判", ["g_keiko", "g_butai"], "役を重ね、贔屓を増やすほど積もる")
    ] };
    case "gei_joruri": return { names: ["一座の見習い", "人形遣い・三味線弾き", "浄瑠璃の太夫"], src: "Wikipedia「人形浄瑠璃」（太夫は担当の場面の物語を一人で語り分ける。1684年、竹本義太夫が大坂に竹本座を建てた）", steps: [
      P(16, "芸の評判", ["g_keiko", "g_butai"], "稽古と興行を重ねるほど積もる"),
      P(56, "芸の評判", ["g_keiko", "g_butai"], "語りの稽古を重ねるほど積もる")
    ] };
    case "gei_misemono": return { names: ["見世物の小屋番", "芸人", "見世物小屋の主"], src: "Wikipedia「見世物」", steps: [
      P(14, "芸の評判", ["g_keiko", "g_butai", "g_tabi"], "新しい芸を工夫し、旅回りで稼ぐほど積もる"),
      W(20, 14, "財が20貯まると、自分の小屋を張る話が来る")
    ] };
    case "kawata": return { names: ["かわたの村の若い者", "一家を構えた職人（皮・草履・雪駄）", s.birthRegion === "kanto" ? "長吏小頭" : "村の小頭"], src: "Wikipedia「穢多」（皮革や草履・雪駄づくりなどを家業とした）／「非人」（関東では穢多頭の弾左衛門と各地の長吏小頭が支配した）", steps: [
      P(14, "仕事の腕", ["w_kawa", "w_setta", "w_ta"], "皮の仕事と雪駄づくりに励むほど積もる"),
      E(44, "村の寄り合いと役目を務めて縁を厚くすると、小頭を任される")
    ] };
    case "hinin": return { names: ["抱非人", "番非人（町の番）", "非人小屋頭"], src: "Wikipedia「非人」（抱非人は非人小屋頭に抱えられた。町や村の番を務める番非人もいた。小屋頭は非人頭の支配を受けた）", steps: [
      P(12, "持ち場の信頼", ["w_ban", "w_kanjin"], "持ち場の町を回り、番を務めるほど積もる"),
      E(44, "縁が厚くなると、小屋頭の跡を任される話が来る")
    ] };
    case "so_m": return { names: [s.flags.sect === "shin" ? "寺の子" : "小僧", "修行を終えた僧", "寺の住職", "上人号を許された僧"], src: "Wikipedia「本末制度」（本寺は僧階の付与・住職の任免・色衣の着用許可・上人号の執奏などの権限を持った）", steps: [
      P(10, "修行", ["s_shugyo", "s_gaku"], "修行と勤行に励むほど積もる"),
      P(30, "檀家の信頼", ["s_hoji", "s_gaku", "s_dangi"], "檀家を回り、法事と葬式を務めるほど積もる。届くと、寺の住職の口がかかる"),
      P(80, "学問と修行", ["s_gaku", "s_shugyo"], "学問と修行を重ね、本寺の覚えがよくなると、上人号が許される")
    ] };
    case "so_f": return { names: ["尼", "庵主"], steps: [
      P(28, "勤行", ["s_bodai", "s_shugyo"], "菩提を弔い、勤行を重ねるほど積もる")
    ] };
    case "mushuku": return { names: ["無宿", y >= 1790 ? "人足寄場で手に職をつけた者" : "日雇いの口に落ち着いた者", "人別帳に戻った者"], src: "Wikipedia「非人」（野非人＝無宿は人別帳から外れた者。捕まると元の居所に返されるか、抱非人に編入された）／「人足寄場」（1790年、江戸石川島に設けられた無宿者の自立支援施設）", steps: [
      P(12, "縁故", ["m_hiyatoi", "m_yoseba", "m_tera"], y >= 1790 ? "日雇いで食いつなぐうちに、寄場に入る話が来ることもある" : "日雇いで食いつなぎ、人と縁を結ぶほど積もる"),
      P(24, "縁故", ["m_hiyatoi", "m_yoseba"], "身元を引き受けてくれる人が見つかれば、人別帳に戻れる")
    ] };
    case "yujo": return { names: ["禿", "振袖新造", "遊女", "部屋持の遊女"], src: "Wikipedia「遊女」（禿は12歳以下の見習い、振袖新造は13〜17歳で客を取らない遊女候補。部屋持は廓内に自室を与えられた遊女）", steps: [
      EV("数え十三になると、振袖新造になる", "数え十三で"),
      EV("数え十七ごろから、客を取る", "数え十七ごろ"),
      P(22, "人気", ["y_gei", "y_kyaku"], "芸事と手習いを磨き、客を取るほど積もる")
    ] };
  }
  return null;
}
// 段の積もり：次の段までの道のりを短く（一生の画面の「立場」の行）。数でないときは、要るものを書く
function riseInfo(s) {
  const i = riseInfo0(s);
  if (i) i.short = riseShort(s, i);
  return i;
}
function riseShort(s, i) {
  if (!i.next) return "";
  if (i.rp && i.need) {
    if (rpCur(s) >= i.need) return i.metric + " 届いた・" + (heirWait(s, i.key) ? "父の隠居待ち" : "席の空き待ち");
    return i.metric + " " + i.cur + "/" + i.need;
  }
  if (i.metric === "財") return "財 " + fmtW(i.cur) + "/" + fmtW(i.need) + "両";
  if (i.metric === "縁") return "縁 " + i.cur + "/" + i.need + (i.key === "hyakusho" && lvOf(s, "hyakusho") === 2 && s.age < 30 ? "・数え31から" : "");
  if (i.metric === "年季") return "年季 " + Math.floor(i.cur) + "/" + i.need;
  return i.short || "";
}
function riseInfo0(s) {
  if (!s || !s.alive || s.age < 15) return null;
  const key = ladderKey(s); if (!key) return null;
  const L = ladderDef(s, key); if (!L) return null;
  const lv = lvOf(s, key), cap = L.cap != null ? L.cap : L.names.length - 1;
  const name = L.names[Math.min(lv, L.names.length - 1)];
  if (key === "yujo" && lv >= 2) {
    const need = s.flags.nenkiNeed || 10;
    if (lv < 3) { const st = L.steps[2]; return rpStep(s, name, L.names[3], st.need, st.metric, st.how, { boost: st.boost, key, src: L.src }); }
    return { name, next: "年季明け", metric: "年季", cur: s.flags.nenki || 0, need, how: "年季を勤め上げれば、廓を出られる。客を多く取るほど早く明けるが、体は持たない", key };
  }
  if (lv >= cap || s.flags["stop_" + key]) return { name, next: null, key };
  const st = L.steps[lv]; if (!st) return { name, next: null, key };
  const next = L.names[lv + 1];
  if (st.metric === "event") return { name, next, how: st.how, key, short: st.short };
  if (st.rp) return rpStep(s, name, next, Math.round(st.need * needMul(key, lv)), st.metric, st.how + heirHow(s, key, lv), { boost: st.boost, key, src: L.src, mult: st.mult });
  if (st.metric === "財") return { name, next, metric: "財", cur: Math.max(0, s.wealth), need: st.need, how: st.how + "。話が来るかどうかは運しだい", key };
  if (st.metric === "縁") return { name, next, metric: "縁", cur: Math.round(s.en), need: st.need, how: st.how + "。推されて受けるときは、" + (RISE_WHY[riseGroup(key)] || "振る舞いで") + "出費がかかる", key };
  return { name, next, how: st.how, key };
}
function ladderName(s) { const k = ladderKey(s); if (!k) return null; const L = ladderDef(s, k); return L ? L.names[Math.min(lvOf(s, k), L.names.length - 1)] : null; }
function curLabel(s) {
  if (s.st === "so") return (s.sex === "m" ? "僧" : "尼") + (s.flags.sect ? "（" + SECT_NAME[s.flags.sect] + "・" + (ladderName(s) || "") + "）" : "");
  if (isOfficial(s)) return ladderName(s) + "・" + RANKS[s.rank];
  if (s.age >= 15 && jobOf(s)) return JOBS[s.flags.job].label ? ladderName(s) : STATUS[s.st].name + "（" + ladderName(s) + "）";
  if (s.age < 15) return STATUS[s.st].name + (s.tier && s.st === s.birthStatus && s.tier.short ? "（" + s.tier.short + "）" : "");
  const n = ladderName(s);
  if (!n) return STATUS[s.st].name;
  if (["yujo", "mushuku"].includes(s.st)) return n;
  if (s.st === "bushi") { const t = s.tier && s.st === s.birthStatus && s.tier.short; return (t || "武士") + "（" + n + "）"; }
  return STATUS[s.st].name + "（" + n + "）";
}

/* ---- 分岐：段に届いたとき ---- */
function riseBranch(s) {
  const f = s.flags;
  if (f.gokeQ && s.sex === "f" && s.st !== "so") { f.gokeQ = 0; if (s.children.some(c => c.alive && !c.out && s.year - c.y < 20) && R() < 0.5 + s.en / 300) return chGoke(s); }
  if (s.st === "yujo") { const n = f.nenki || 0; if (lvOf(s, "yujo") >= 2 && n >= (f.nenkiNeed || 10) && !f.nenkiAsked) { f.nenkiAsked = 1; return chNenkiAke(s); } }
  const i = riseInfo(s);
  if (f.risePending) {
    f.risePending = 0;
    if (i && i.rp && i.need && rpCur(s) >= i.need) {
      if (heirWait(s, i.key)) return null; // 父がまだ若い。功は積もったまま、代替わりを待つ
      if (R() < riseChance(s, i)) { rpReset(s); return chRiseStep(s, i.key); }
      riseMiss(s, i);
      return null;
    }
  }
  if (!i || !i.need || !i.next) return null;
  if (i.metric === "財" && s.wealth >= i.need && (f.wAskY || -99) <= s.year - 3 && R() < 0.4) { f.wAskY = s.year; return chRiseStep(s, i.key); }
  if (i.metric === "縁" && s.en >= i.need && (f.eAskY || -99) <= s.year - 3 && R() < 0.2 && !(i.key === "hyakusho" && lvOf(s, "hyakusho") === 2 && s.age < 30)) { f.eAskY = s.year; return chRiseStep(s, i.key); }
  return null;
}
// 段を一つ上がる。opts の apply は「段を上げる」処理を含む
function up(key, title, extra) { return (st) => { setLv(st, key, lvOf(st, key) + 1); st.flags.lastRiseY = st.year; if (title) riseTitle(st, title); if (extra) extra(st); }; }
function opt(label, desc, text, fx, src) { return { label, desc, k: "rise", src, apply: (st) => { fx(st); return [typeof text === "function" ? text(st) : text]; } }; }
function decline(label, text, fx) { return { label, desc: "今のまま", apply: (st) => { if (fx) fx(st); return [text]; } }; }
function chRiseStep(s, key) { return withRiseCost(s, key, chRiseStep0(s, key)); }
function chRiseStep0(s, key) {
  if (key.startsWith("job_")) return chJobStep(s, key);
  const lv = lvOf(s, key), L = ladderDef(s, key), to = L.names[lv + 1], f = s.flags, m = s.sex === "m";
  const k = sc(s);
  const B = (title, lead, o, src) => branch(s, title, lead, o, src || L.src);
  const cost = (L.steps[lv] && L.steps[lv].cost) || 0;
  const pay = (st) => { st.wealth -= cost; };
  switch (key) {
    case "hyakusho":
      if (lv === 0) return B("田畑を手に入れる", "隣村の家が、借金のかたに質に入れた田畑を流すそうです。質流れなら、あなたの手に渡ります。田畑の永代売りは禁じられていますが、質流れは、そういう決まりの隙間です。", [
        opt("質流れの田畑を手に入れる", "財↓↓ 本百姓になる 以後、実り↑ 年貢も↑", "田畑を手に入れ、検地帳の名請人に名が載りました。今日から本百姓です。寄合で座れる場所ができました。年貢を納める側にも、なりました。", up(key, "本百姓に", (st) => { pay(st); adj(st, { en: 4 }); })),
        decline("見送る", "見送りました。田畑を手放した家の顔を、知っていたからです。", (st) => adj(st, { toku: 1 }))
      ], "Wikipedia「田畑永代売買禁止令」（1643年。質流れなどで実際上は江戸時代を通じて土地の売買が行われた）／「本百姓」");
      if (lv === 1) return B("寄合 ― 組頭", "寄合で、組頭を選び直すことになりました。名主を助けて年貢の割り付けや村の用を受け持つ役です。あなたの名が挙がりました。", [
        opt("引き受ける", "縁↑ 組頭になる 年貢の取りまとめを背負う", "組頭を引き受けました。年貢が足りないとき、名主の次に呼び出されるのは、あなたです。", up(key, "組頭に", (st) => adj(st, { en: 4 }))),
        decline("辞退する", "辞退しました。組頭の家の田植えは、いつも人手が足りていません。", (st) => adj(st, { en: -1 }))
      ]);
      if (lv === 2) return B("村の長 ― " + shoyaName(s), tierId(s) === "shoya" ? "父の代から務めてきた" + shoyaName(s) + "の役を、あなたが引き継ぐ時が来ました。村の者たちも、異存はないようです。" : "前の" + shoyaName(s) + "が役を退くことになり、村の入札（いれふだ）であなたの名がいちばん多く書かれました。", [
        opt("引き受ける", "縁↑↑ " + shoyaName(s) + "になる 以後、役給↑ 村の責めを負う", shoyaName(s) + "になりました。お上からの触れを書き写し、年貢を割り付け、村の争いを裁きます。門を構え、式台のある家に住むことも許されます。村の者の恨みも、少しずつ届くようになります。", up(key, shoyaName(s) + "に", (st) => adj(st, { en: 6 }))),
        decline("辞退する", "辞退しました。読み書きと算盤ができる者は、ほかにもいます。たぶん。", (st) => adj(st, { en: -2 }))
      ]);
      return B("大庄屋", "代官所から、近くの村々をまとめる大庄屋を務めてほしいと言ってきました。土地によっては割元とも大肝煎とも呼ばれる役です。", [
        opt("引き受ける", "縁↑↑ 財↑ 以後、役給↑", "大庄屋を引き受けました。十いくつもの村の名主が、あなたの座敷に集まるようになりました。座敷の畳を替えました。", up(key, "大庄屋に", (st) => { adj(st, { en: 6 }); st.wealth += 3; })),
        decline("辞退する", "辞退しました。一つの村だけでも、十分に面倒です。")
      ]);
    case "tana":
      if (lv === 0) return B("表通りの店", "表通りに面した店が、空くそうです。裏店を出て、表で商いをしませんか。", [
        opt("借りて移る", "財↓ 以後、稼ぎ↑", "表通りの店を借りて移りました。のれんを掛けると、通りの人が覗いていきます。", up(key, "表店へ", pay)),
        decline("裏店のままでいい", "裏店のままでいることにしました。井戸端の顔ぶれには、慣れています。")
      ]);
      return B("家持になる", "住んでいる店と土地を、地主が売りたがっています。買えば、あなたも家持です。", [
        opt("買う", "財↓↓ 家持になる 町人の数に入る", "家と土地を買い、家持になりました。幕府の決まりでいう「町人」に、ようやく数えられます。五人組の帳面にも、名が載りました。", up(key, "家持に", (st) => { pay(st); st.flags.iemochi = 1; adj(st, { en: 4 }); })),
        decline("やめておく", "やめておきました。家を持てば、町の用も回ってきます。")
      ], "Wikipedia「町人」（幕府の定義では居宅を所有する者だけが町人）／「五人組 (日本史)」");
    case "iemochi":
      if (lv === 0) return B("五人組の組頭", "町内の五人組で、組頭を任せたいという話が来ました。触れを伝え、組の家々の揉めごとを引き受ける役です。", [
        opt("引き受ける", "縁↑ 組頭になる", "五人組の組頭になりました。組の誰かが何かをしでかせば、あなたも責めを負います。それが五人組です。", up(key, "組頭に", (st) => adj(st, { en: 4 }))),
        decline("断る", "断りました。", (st) => adj(st, { en: -2 }))
      ], "Wikipedia「五人組 (日本史)」（連帯責任・相互監視・相互扶助の単位）");
      return B("町役人", "町の年寄たちから、町の役人を務めてほしいと頼まれました。町奉行からの触れを町に伝え、人別を改め、町の揉めごとを預かります。", [
        opt("引き受ける", "縁↑↑ 以後、役料↑", "町役人を引き受けました。町触は、あなたの家を通って町じゅうに伝わります。", up(key, "町役人に", (st) => adj(st, { en: 6 }))),
        decline("断る", "断りました。商いが忙しいのは、本当です。")
      ], "Wikipedia「町年寄」（町触は町奉行→町年寄→年番名主→町名主と伝えられた）");
    case "oodana":
      if (lv === 0) return B("家督 ― 店を継ぐ", "父が、そろそろ隠居して店をあなたに譲ると言い出しました。番頭たちも、うなずいています。", [
        opt("店を継ぐ", "縁↑ 大店の主人になる", "店を継ぎ、主人になりました。父の名を継いで名乗ることにしました。番頭たちの礼が、昨日より少し深くなりました。", up(key, "店を継ぐ", (st) => { adj(st, { en: 5 }); st.flags.katoku = 1; })),
        decline("まだ早いと断る", "まだ早いと断りました。父は、少し嬉しそうでした。")
      ], "Wikipedia「家督」（隠居による家督相続）");
      return B("出店", "商いが広がり、よその町に出店（支店）を出す話がまとまりそうです。", [
        opt("出店を出す", "財↓↓ 以後、稼ぎ↑↑", "出店を出しました。番頭の一人に任せます。帳面は、毎月こちらに届きます。", up(key, "出店を出す", pay)),
        decline("見送る", "見送りました。目の届かない店は、たいてい傾きます。")
      ]);
    case "hoko": {
      const ch = (s.nm.child || s.nm.kana || "庄").charAt(0);
      if (lv === 0) return B("取り立て ― 手代へ", "丁稚の年季がそろそろ明けます。主人が、あなたを手代として雇い直すと言っています。丁稚のうち、手代になれるのは半分ほどです。", [
        opt("手代になる", "以後、給金がつく 名が変わる", (st) => "手代になりました。呼び名は「" + st.nm.servant + "」に変わりました。給金が出ます。少しですが、生まれて初めての給金です。", up(key, "手代に", (st) => { st.nm.servant = ch + pick(["吉", "七"]); st.wealth += 0.5; })),
        decline("年季明けで店を出る", "年季明けで店を出ることにしました。", (st) => { st.flags.hoko = 0; st.nm.servant = null; })
      ]);
      if (lv === 1) return B("取り立て ― 番頭へ", "主人が、あなたに番頭を任せたいと言っています。店向きの差配から仕入れ、帳簿、同業の寄り合いまで、店の支配人の役です。", [
        opt("番頭になる", "以後、給金↑ 名が変わる", (st) => "番頭になりました。呼び名は「" + st.nm.servant + "」。丁稚のころ、番頭さんは雲の上の人でした。今は、自分がその雲です。", up(key, "番頭に", (st) => { st.nm.servant = ch + "助"; adj(st, { en: 4 }); st.wealth += 1; }))
      ]);
      return B("暖簾分け", "長年の働きを認めて、主人が暖簾分けを許すと言ってくれました。店の名と暖簾を分けてもらい、自分の店を持つのです。江戸の三井家では、丁稚から暖簾分けまで届くのは三百人に一人だったといいます。", [
        opt("暖簾を分けてもらい、店を開く", "財↑↑ 以後、稼ぎ↑↑ 所帯を持てる", (st) => "暖簾を分けてもらい、自分の店を開きました。名を「" + (st.nm.kana || "") + "」に戻しました。主人の店の名の入った暖簾が、今日からあなたの店先にかかります。", up(key, "暖簾分け", (st) => { st.flags.noren = 1; st.flags.hoko = 0; st.nm.servant = null; st.wealth += 8; adj(st, { en: 6 }); })),
        decline("番頭のまま主家に尽くす", "番頭のまま、主家に尽くすことにしました。主人は、ほっとした顔をしました。", (st) => { st.flags["stop_" + key] = 1; adj(st, { en: 3 }); })
      ]);
    }
    case "jochu": return B("奉公先で", "奉公先の奥様が、あなたを頼りにしていると言ってくれました。給金を上げ、若い女中の面倒も任せたいそうです。", [
      opt("引き受ける", "財↑ 縁↑", "若い女中たちの面倒を見ることになりました。", up(key, "頼りにされる", (st) => { st.wealth += 1; adj(st, { en: 3 }); }))
    ]);
    case "shokunin":
      if (lv === 0) return B("年季明け", "弟子入りしてからの年季が明けました。親方が、もう一人前だと言ってくれました。", [
        opt("一人前の職人になる", "以後、稼ぎ↑", "年季が明け、一人前の職人になりました。道具箱は、親方からのお下がりです。", up(key, "一人前に", (st) => adj(st, { en: 3 }))),
        opt("もう一年、礼奉公をする", "縁↑↑ 稼ぎは来年から", "年季明けのお礼に、もう一年親方のもとで働くことにしました。親方は、あなたの名を得意先に覚えさせてくれました。", up(key, "一人前に", (st) => adj(st, { en: 6 })))
      ]);
      return B("親方になる", "あなたの腕を見込んで、弟子入りしたいという若い者が訪ねてきました。仲間うちでも、そろそろ親方になってはどうかと言われています。", [
        opt("弟子をとり、親方になる", "縁↑↑ 以後、稼ぎ↑↑ 弟子の面倒も", "弟子をとり、親方になりました。弟子の飯は、あなたが食わせます。技は、見て盗めと言うことにしました。", up(key, "親方に", (st) => adj(st, { en: 6 }))),
        decline("一人の気楽さを選ぶ", "一人で仕事を続けることにしました。弟子の飯の心配をしなくて済みます。")
      ], "Wikipedia「職人」");
    case "gyomin":
      if (lv === 0) return B("自分の舟", "古い舟を、安く譲ってくれる人がいます。", [
        opt("舟を買う", "財↓ 舟持ちになる 以後、稼ぎ↑", "舟を手に入れました。網元の網を引く日々は、これで終わりです。前借りの残りは、まだあります。", up(key, "舟持ちに", (st) => { pay(st); adj(st, { en: 2 }); })),
        decline("やめておく", "やめておきました。網元への前借りが、まだ残っています。")
      ]);
      if (lv === 1) return B("網を仕立てる", "大きな網を仕立てて網子を抱えれば、あなたも網元です。", [
        opt("網を仕立て、網子を抱える", "財↓↓ 網元になる 以後、稼ぎ↑↑", "大きな網を仕立て、網子を抱えました。獲れた魚の四割から七割が、網元の取り分です。網子たちは、あなたを見る目が少し変わりました。", up(key, "網元に", (st) => { pay(st); adj(st, { en: 4 }); })),
        decline("やめておく", "やめておきました。")
      ], "Wikipedia「網元」");
      return B("浦の役", "浦の者たちが、村役人を務めてほしいと言ってきました。", [
        opt("引き受ける", "縁↑↑", "村役人を引き受けました。漁場の争いも、年貢の割り付けも、あなたのところへ来ます。", up(key, "村役人に", (st) => adj(st, { en: 5 })))
      ]);
    case "hanshi": case "hatamoto": case "gokenin": {
      if (lv === 0) return B("家督", "父が隠居して、家督をあなたに譲ると言い出しました。届けが受理されれば、あなたが当主です。", [
        opt("家督を継ぐ", "当主になる 以後、家禄はあなたのもの", "家督を継ぎ、当主になりました。父は隠居して、毎日庭の木を眺めています。", up(key, "家督を継ぐ", (st) => { st.flags.katoku = 1; adj(st, { en: 4 }); })),
        decline("父の隠居を思いとどまらせる", "父に、まだ早いと申し上げました。父は、少しだけ嬉しそうでした。")
      ], "Wikipedia「家督」（隠居による家督相続）");
      const names = L.names;
      const t = key === "hatamoto" ? ["", "", "番入りのお沙汰がありました。大番・書院番などの番方として、江戸城の警衛や将軍の供を務めます。", "役方の役に就くことになりました。勘定や目付など、幕府の行政の実務です。禄高が足りない分は、在職のあいだだけ足高で補われます。", "奉行に任じられました。奉行所の玄関で、皆があなたに頭を下げます。家に帰ると、誰も下げません。"]
        : key === "gokenin" ? ["", "", "勤め口が決まりました。与力・同心や番方の勤めです。", "旗本の就く役に登用されました。御家人から旗本の役に上がる者は、多くはありません。"]
        : ["", "", "役付きになりました。郡奉行として村々の年貢と訴えを預かるか、町奉行として城下の町を預かります。", "重役に取り立てられました。殿のそば近くで家中の差配をします。", "家老に任じられました。家中の政を預かります。殿が江戸にいるあいだは、国のことはあなたの肩にかかります。"];
      return B("お役目 ― " + names[lv + 1], "上役から内々に、あなたを" + names[lv + 1] + "に推すという話がありました。", [
        opt("お受けする", "以後、役料↑ 縁↑", t[lv + 1] || (names[lv + 1] + "に取り立てられました。"), up(key, names[lv + 1].replace(/（.*$/, "") + "に", (st) => adj(st, { en: 5 }))),
        decline("病と称して辞退する", "病と称して辞退しました。役に就けば、付け届けと気苦労が増えます。", (st) => adj(st, { en: -2 }))
      ]);
    }
    case "ashigaru":
      if (lv === 0) return B("足軽組へ", "長年の勤めが認められ、足軽組に入れてやろうという話がありました。", [
        opt("足軽になる", "以後、給金↑ 二本差しになる", (st) => "足軽組に入りました。刀が二本になり、羽織も着られます。苗字も名乗れるようになりました。「" + st.nm.uji + "」。住まいは足軽長屋です。", up(key, "足軽に", (st) => { st.nm.uji = st.nm.uji || pick(NM.myoji); adj(st, { en: 3 }); }))
      ], "Wikipedia「足軽」（近世の足軽は大小二刀・羽織を許され、苗字も許された。中間は刀一本）");
      if (lv === 1) return B("押足軽", "中間や小者を率いて供の列を差配する押足軽を任せたいという話です。", [
        opt("お受けする", "以後、給金↑ 縁↑", "押足軽を任されました。中間たちに指図をする日々です。", up(key, "押足軽に", (st) => adj(st, { en: 4 })))
      ], "Wikipedia「足軽」（押足軽は中間・小者を指揮する役目）");
      return B("士分に取り立て", "長年の働きが上の耳に入り、士分に取り立てるという話がまとまりつつあります。", [
        opt("お受けする", "武士になる 以後、家禄↑", "士分に取り立てられました。足軽長屋を出て、小さいながら屋敷を拝領しました。", up(key, "士分に", (st) => { st.st = "bushi"; st.flags.ex = "hanshi"; setLv(st, "hanshi", 1); st.flags.katoku = 1; st.flags.ashiUp = 1; adj(st, { en: 5 }); }))
      ]);
    case "ronin":
      if (lv === 0) return B("師匠に", "近所の者が、子どもに読み書きを教えてくれないかと頼みに来ました。剣術を習いたいという若い者もいます。", [
        opt("手習いの師匠になる", "以後、束脩が入る 縁↑", "手習いの師匠になりました。朝になると、町の子どもたちが机を抱えてやって来ます。", up(key, "師匠に", (st) => adj(st, { en: 4 }))),
        opt("町道場で剣術を教える", "以後、謝礼が入る 体↑", "町道場で剣術を教えることになりました。弟子は町人の若旦那ばかりです。", up(key, "師範に", (st) => adj(st, { hp: 2, en: 3 })))
      ], "Wikipedia「浪人」");
      return B("仕官の話", "ある大名家の家臣から、あなたを召し抱えてもよいという話が来ました。浪人の再仕官は、この時代、めったにありません。", [
        opt("仕官する", "武士に戻る 以後、家禄↑", "仕官がかないました。長屋の隣の家が、総出で見送ってくれました。手習いの子どもたちは、泣いていました。", up(key, "仕官", (st) => { st.st = "bushi"; st.flags.ex = "hanshi"; st.flags.shikan = 1; setLv(st, "hanshi", 1); st.flags.katoku = 1; st.region = st.region === "edo" || st.region === "kamigata" ? pick(RURAL_REGIONS).k : st.region; st.flags.joka = 1; adj(st, { en: 6 }); })),
        decline("今の暮らしを捨てられない", "断りました。主を持つ暮らしには、もう戻れない気がしました。", (st) => adj(st, { toku: 2 }))
      ], "Wikipedia「浪人」（大名家は新規の召し抱えをあまり行わず、再仕官の道は限られた）");
    case "kuge":
      return B("昇進 ― " + to, "朝廷から、あなたを" + to + "に任じるとの内意が伝えられました。", [
        opt("お受けする", "縁↑ 以後、収入↑", to + "に任じられました。" + (lv === 1 ? "公卿の仲間入りです。家の台所は、相変わらずです。" : "位は上がりました。家禄は、上がりません。"), up(key, to.replace(/（.*$/, "") + "に", (st) => { adj(st, { en: 5 }); st.rank = Math.max(st.rank, [10, 12, 14, 15, 16, 17][lv] || st.rank); }))
      ]);
    case "jige": return B("諸大夫に", "主家の堂上家から、家司として家政を預かる諸大夫に取り立てたいと言われました。", [
      opt("お受けする", "縁↑ 以後、収入↑", "諸大夫になりました。主家の家計簿は、あなたの筆で書かれます。数字は、あまり書きたくないものばかりです。", up(key, "諸大夫に", (st) => { adj(st, { en: 4 }); st.rank = Math.max(st.rank, 9); }))
    ]);
    case "nyobo":
      return B("宮仕え ― " + to, "長年の宮仕えが認められ、" + to + "に加えられることになりました。", [
        opt(to + "となる", "縁↑↑ 以後、実入り↑", to + "に加えられました。御所の儀式の支度は、あなたの指図で動きます。", up(key, to.replace(/（.*$/, "") + "に", (st) => adj(st, { en: 6 })))
      ]);
    case "ooku": case "okuH":
      return B("奥の勤め ― " + to, "奥での勤めぶりが認められ、" + to + "に上がるよう言い渡されました。", [
        opt("お受けする", "縁↑↑ 以後、給金↑", to + "に上がりました。" + (to === "御年寄" ? "大奥の万事を取り仕切る役です。表の老中にあたる、と言われます。" : to === "御中﨟" ? "将軍や御台所の身の回りのお世話をする役です。" : "着物の決まりも、髪の結い方も、変わります。"), up(key, to.replace(/（.*$/, "") + "に", (st) => adj(st, { en: 6 })))
      ]);
    case "wife":
      return B("家の切り盛り", "嫁いで何年か経ち、" + houseWord(s) + "の切り盛りは、もうあなたの手の中にあります。", [
        opt("引き受ける", "縁↑ 以後、家計にゆとり↑", "家の財布を預かることになりました。夫は、自分の小遣いの額を知りません。", up(key, "家を切り盛りする", (st) => adj(st, { en: 4 })))
      ]);
    case "geisha":
      return B((geiWord(s) || "芸の女") + "として", lv === 0 ? "あなたを抱えている家の主人が、そろそろ座敷に出てみないかと言っています。前借りは、まだ残っています。" : "あなたの名を指して座敷に呼ぶ客が増えました。", [
        opt(lv === 0 ? "座敷に出る" : "評判を受け入れる", "以後、稼ぎ↑", lv === 0 ? "座敷に出るようになりました。三味線を弾き、踊り、客の話に相づちを打ちます。" : "名の知れた" + (geiWord(s) || "芸の女") + "になりました。前借りが、ようやく減り始めました。", up(key, lv === 0 ? "座敷に" : "評判の" + (geiWord(s) || "芸の女") + "に", (st) => adj(st, { en: 4 })))
      ], "Wikipedia「芸者」（芸妓も前借金を抱えた年季奉公だった）");
    case "shin_shake": return B(to + "に", lv === 0 ? "神社の禰宜を務めてほしいと、氏子の惣代が言ってきました。" : "父の跡を継いで、神主を務める時が来ました。" + (s.year >= 1665 ? "京の吉田家から、装束と神職の許しを受けることになります。" : ""), [
      opt("お受けする", "縁↑ 以後、実入り↑", to + "になりました。祭りの日、氏子たちがあなたの祝詞を待っています。", up(key, to + "に", (st) => adj(st, { en: 4 })))
    ]);
    case "shin_monto": return B(to, lv === 0 ? "本山に上って得度し、僧として認められる時が来ました。" : "父が隠居し、寺をあなたに任せると言いました。", [
      opt("お受けする", "縁↑ 以後、実入り↑", lv === 0 ? "本山で得度しました。頭は剃りますが、肉も食べ、妻も持てます。" : "寺の住職を継ぎました。檀家の葬式と法事は、これからあなたが務めます。", up(key, lv === 0 ? "得度" : "住職に", (st) => adj(st, { en: 4 })))
    ]);
    case "shin_oshi": return B(to, lv === 0 ? "父が、国々の講を回る役をあなたに任せると言いました。" : "父が隠居し、御師の家をあなたに任せると言いました。", [
      opt("お受けする", "縁↑ 以後、実入り↑", lv === 0 ? "国々の講を回ることになりました。お札と暦を背負って、何か月も旅に出ます。" : "御師の家の主になりました。参宮の季節には、各地の講の客で座敷が埋まります。", up(key, lv === 0 ? "講を回る" : "御師の主に", (st) => adj(st, { en: 4 })))
    ]);
    case "gei_yakusha": case "gei_joruri": case "gei_misemono":
      return B(to, lv === 0 ? "座元が、あなたに役をつけてもいいと言っています。" : "あなたの名で客が入るようになった、と座元が言いました。", [
        opt("引き受ける", "以後、稼ぎ↑ 縁↑", to + "になりました。" + (key === "gei_misemono" && lv === 1 ? "小屋の木戸銭は、今日からあなたのものです。" : "贔屓の客が、楽屋に差し入れを持ってくるようになりました。"), up(key, to.replace(/（.*$/, "") + "に", (st) => { if (key === "gei_misemono" && lv === 1) pay(st); adj(st, { en: 4 }); }))
      ]);
    case "kawata":
      return B(to, lv === 0 ? "親方の家を出て、自分の仕事場を構えてよいと言われました。" : "村の寄り合いで、あなたに小頭を務めてほしいという声が上がりました。", [
        opt("引き受ける", "縁↑ 以後、稼ぎ↑", lv === 0 ? "自分の仕事場を構えました。なめした皮の匂いは、ずっと前から家の匂いです。" : to + "を務めることになりました。村の者の仕事の割り振りと、上からの命令の取り次ぎが、あなたの役目です。", up(key, to + "に", (st) => adj(st, { en: 4 })))
      ]);
    case "hinin":
      return B(to, lv === 0 ? "小屋頭が、あなたに町の番を任せると言いました。" : "年老いた小屋頭が、跡をあなたに任せたいと言いました。", [
        opt("引き受ける", "縁↑ 以後、実入り↑", lv === 0 ? "町の木戸の番を務めることになりました。夜回りの拍子木を、あなたが打ちます。" : "非人小屋の頭になりました。小屋の者たちの暮らしと、持ち場の勧進の取り決めを預かります。", up(key, lv === 0 ? "番を務める" : "小屋頭に", (st) => adj(st, { en: 4 })))
      ]);
    case "so_m":
      return B(to, lv === 0 ? "師が、修行の区切りを認めてくれました。" : lv === 1 ? "檀家の多い寺の住職が亡くなり、跡を継いでほしいと檀家の総代が言ってきました。" : "本寺から、上人号を許すとの知らせが来ました。", [
        opt("お受けする", "縁↑ 以後、寺の実入り↑", lv === 0 ? "一人前の僧として認められました。" : lv === 1 ? "寺の住職になりました。宗門改の季節には、檀家の人別を請け合う判を押します。" : "上人号を許されました。本寺への上納も、少し増えました。", up(key, lv === 0 ? "一人前の僧に" : lv === 1 ? "住職に" : "上人号", (st) => adj(st, { en: 5 })))
      ], lv === 1 ? "Wikipedia「寺請制度」（寺請証文でキリシタンでないことを寺院に証明させた）" : undefined);
    case "so_f": return B("庵主", "小さな庵を任せたいという話が来ました。", [
      opt("お受けする", "縁↑", "庵主になりました。村の女たちが、亡くした子の供養を頼みに来ます。", up(key, "庵主に", (st) => adj(st, { en: 4 })))
    ]);
    case "mushuku":
      if (lv === 0) return B(to, s.year >= 1790 ? "町で捕まり、石川島の人足寄場に送られることになりました。罰ではなく、手に職をつけさせる所だと役人は言います。塀の高さは、罰の所と同じくらいです。" : "日雇いの親方が、あなたを毎日使ってくれるようになりました。", [
        opt(s.year >= 1790 ? "寄場で手に職をつける" : "親方のもとで働く", "以後、稼ぎ↑", s.year >= 1790 ? "人足寄場で、手内職や土木の仕事を覚えることになりました。月に何度か、心学の先生の話を聞かされます。三年ほどで出られるそうです。" : "親方のもとで毎日働くことになりました。", up(key, s.year >= 1790 ? "人足寄場へ" : "落ち着く", (st) => { if (st.year >= 1790) st.flags.yoseba = 1; adj(st, { en: 3 }); }))
      ], s.year >= 1790 ? "Wikipedia「人足寄場」（1790年、石川島に設置された軽罪人・無宿者の自立支援施設。大工などの特技のある者はそれを、ない者は手内職や土木作業を指導した。心学の教師もいた。3年ほど収容。実態は強制収容所に近い面もあった）" : undefined);
      return B("人別帳に戻る", "身元を引き受けてくれる人が見つかりました。人別帳に名を戻せば、もう無宿ではありません。", [
        opt("人別帳に戻る", "町の長屋に住む", "人別帳に名が戻りました。檀那寺も決まりました。裏長屋の一間が、あなたの住まいです。", up(key, "人別帳に戻る", (st) => { st.st = "chonin"; st.flags.hoko = 0; st.region = isCity(st) ? st.region : "edo"; st.flags.joka = 0; adj(st, { en: 4 }); }))
      ]);
    case "yujo":
      return B("部屋持に", "楼主が、あなたに自分の部屋を与えると言いました。部屋持は、花魁と呼ばれる遊女の一番下の位です。", [
        opt("部屋を受ける", "以後、年季が早く明ける", "自分の部屋をもらいました。部屋の道具も着物も、あなたの借りに書き足されます。", up(key, "部屋持に", (st) => { st.flags.nenki = (st.flags.nenki || 0) + 1; }))
      ], "Wikipedia「遊女」（部屋持は廓内に自室が与えられている遊女で、花魁と呼ばれる下限）／「吉原遊廓」（生活用品・装身具などは遊女の自己負担だった）");
  }
  return null;
}
// 後家：夫に先立たれ、子が幼いとき
function chGoke(s) {
  const L = "wife";
  return branch(s, "後家として", "夫に先立たれました。子はまだ小さく、" + houseWord(s) + "をどうするか、親類が集まって話しています。", [
    { label: "後家として家を預かり、子に継がせる", desc: "縁↑ 財↑ 家を守る", k: "rise", apply: (st) => { if (lvOf(st, L) < 3) setLv(st, L, 3); st.flags.goken = 1; riseTitle(st, "後家として家を預かる"); adj(st, { en: 4 }); return ["後家として家を預かり、子が育つまで" + houseWord(st) + "を守ることにしました。帳面も、寄り合いも、あなたの仕事です。"]; } },
    { label: "実家に戻る", desc: "子は婚家に残る", apply: (st) => { st.children.forEach(c => { if (c.alive && !c.out) c.out = 1; }); adj(st, { en: -2 }); return ["実家に戻りました。子は、婚家に残しました。"]; } }
  ]);
}
// 年季明け
function chNenkiAke(s) {
  return branch(s, "年季明け", "年季が明けました。大門を出ることが許されます。年季明けまでたどり着く遊女は多いのですが、体を病んでいる者も少なくありません。", [
    { label: "馴染みの客と所帯を持つ", desc: "町の暮らしへ", k: "rise", apply: (st) => { st.st = "chonin"; st.region = st.region === "kamigata" ? "kamigata" : "edo"; st.married = true; st.spouseAlive = true; st.marriages++; st.spouse = { nm: adultNm("chonin", "m", st.year - 30, st.region, {}) }; (st.spouses = st.spouses || []).push(spouseName(st)); st.flags.yujoEver = 1; setLv(st, "wife", 1); riseTitle(st, "年季明け"); return ["年季が明け、馴染みの客だった「" + spouseName(st) + "」と夫婦になりました。裏長屋の一間で、所帯を持ちました。"]; } },
    { label: "廓に残って、新しい娘たちの世話をする", desc: "廓の中で暮らす", apply: (st) => { st.flags.yarite = 1; st.flags.nenkiDone = 1; st.st = "chonin"; st.region = st.region === "kamigata" ? "kamigata" : "edo"; st.flags.yujoEver = 1; return ["廓に残り、新しく来た娘たちの世話をすることにしました。外に、帰る家はありませんでした。"]; } },
    { label: "故郷の村へ帰る", desc: "親のいる村へ", apply: (st) => { st.st = "hyakusho"; st.region = st.birthRegion === "edo" || st.birthRegion === "kamigata" ? pick(RURAL_REGIONS).k : st.birthRegion; st.flags.yujoEver = 1; return ["故郷の村へ帰りました。村の者は、何も聞きませんでした。何も聞かないことが、村のやり方でした。"]; } }
  ], "Wikipedia「吉原遊廓」（多くの遊女は年季奉公で、新吉原成立から天保年間まで年季を明ける率は常に8割を超えた。ただし多くが性病などに罹っていた。年を重ねた者は、やり手・飯炊き・縫い子などに再雇用された）");
}
// 段による毎年の実入り
const RISE_INC = {
  hyakusho: [0, 0.6, 0.9, 1.6, 2.6], tana: [0, 0.5, 1.2], iemochi: [0, 0.4, 1.2], oodana: [0, 1.5, 4], hoko: [0, 0.5, 1.4, 3], jochu: [0, 0.4],
  shokunin: [0, 0.4, 1.4], gyomin: [0, 0.6, 2, 2.6], hanshi: [0, 0, 2, 4, 8], hatamoto: [0, 0, 1.5, 4, 9], gokenin: [0, 0, 1.2, 3.5],
  ashigaru: [0, 0.6, 1, 2], ronin: [0, 0.9, 6], kuge: [0, 1, 3, 4, 5, 7], jige: [0, 2], nyobo: [0, 1.5, 3, 4.5], ooku: [0, 0.6, 1.2, 2.4, 4], okuH: [0, 0.8],
  wife: [0, 0, 0.3, 0.5], geisha: [0, 0.8, 2], shin_shake: [0, 0.6, 1.4], shin_monto: [0, 0.6, 1.5], shin_oshi: [0, 1, 2.5],
  gei_yakusha: [0, 0.8, 2.6], gei_joruri: [0, 0.8, 2.4], gei_misemono: [0, 0.6, 1.8], kawata: [0, 0.5, 1.2], hinin: [0, 0.4, 1.2],
  so_m: [0, 0.4, 1.6, 3], so_f: [0, 0.8], mushuku: [0, 0.4, 0], yujo: [0, 0, 0, 0]
};
function riseIncome(s) {
  const k = ladderKey(s); const T = k && (k.startsWith("job_") ? (JOBS[k.slice(4)] || {}).inc : RISE_INC[k]); if (!T) return 0;
  const lv = lvOf(s, k), base = T[Math.min(lv, T.length - 1)] || 0;
  const startLv = ladderStart(s, k);
  return Math.max(0, base - (T[Math.min(startLv, T.length - 1)] || 0) * (s.st === s.birthStatus ? 1 : 0)) * (["hanshi", "hatamoto", "gokenin", "kuge"].includes(k) ? Math.max(1, sc(s) / 4) : 1);
}

/* ---------------- 史実イベント（年・地域固定） ---------------- */
// y: 年 or [開始, 終了], reg: 地域配列（null=全国）, kuni: 国名配列, when: 追加条件
function poorOf(s) { return !(isNoble(s) || (s.st === "bushi" && !["kachi", "gokenin"].includes(tierId(s))) || s.wealth > 20); }
function famineFx(name, desc, base) {
  return (s) => {
    const poor = poorOf(s);
    adj(s, { hp: poor ? -10 : -2, w: poor ? -1 : -0.05 * Math.max(0, s.wealth) });
    addRisk(s, poor ? base : 0.01, "飢え（" + name + "）", desc);
  };
}
const bukeM = (s) => s.st === "bushi" && s.sex === "m" && s.age >= 15;
const HIST = [
  { y: 1590, reg: ["kanto"], t: "小田原の北条家が滅び、徳川家康が関東の主として江戸に入りました。江戸は、まだ海辺の小さな城下です。", k: "hist", src: "Wikipedia「弾左衛門」（1590年に後北条氏が滅亡し、代わって徳川家康が関東の支配者となった）" },
  { y: [1592, 1593], reg: ["kyushu", "saigoku"], tags: ["war"], t: "太閤秀吉が、海の向こうの朝鮮へ大軍を送りました（文禄の役）。九州の湊から、兵と兵粮を積んだ船が次々に出ていきます。", k: "hist", src: "Wikipedia「文禄・慶長の役」（1592〜98年、豊臣秀吉が2度にわたって企てた朝鮮への侵略戦争）", fx: (s) => { if (bukeM(s) || (s.st === "ashigaru" && s.sex === "m" && s.age >= 15)) addRisk(s, 0.06, "朝鮮の陣で", "海の向こうの城で、冬を越せませんでした。"); } },
  { y: 1596, reg: ["kamigata", "kinai"], tags: ["disaster"], t: "閏七月、上方を大きな地震が襲いました。伏見の城の天守も崩れ、千人を超える人が死んだといいます（慶長伏見地震）。", k: "hist", src: "Wikipedia「慶長伏見地震」（文禄5年閏7月13日＝1596年9月5日、M7½。伏見城天守などが倒壊し、死者1000人以上）", fx: (s) => { adj(s, { w: -0.3 * sc(s) }); addRisk(s, 0.012, "慶長伏見地震", "家が潰れ、そのまま梁の下にいました。"); } },
  { y: [1597, 1598], reg: ["kyushu", "saigoku"], tags: ["war"], t: "朝鮮へ、ふたたび兵が送られました（慶長の役）。太閤が亡くなって、ようやく兵が引き揚げてきます。", k: "hist", src: "Wikipedia「文禄・慶長の役」（慶長3年＝1598年まで）", fx: (s) => { if (bukeM(s)) addRisk(s, 0.05, "朝鮮の陣で", "帰りの船を待つあいだのことでした。"); } },
  { y: 1600, reg: ["tokai", "kinai", "kamigata"], tags: ["war"], when: (s) => !polAffected(s), t: "九月、美濃の関ヶ原で、徳川家康の東軍と石田三成らの西軍がぶつかり、一日で決着がつきました（関ヶ原の戦い）。負けた側の大名の家来たちが、主を失って村々を流れていきます。", k: "hist", src: "Wikipedia「関ヶ原の戦い」（慶長5年9月15日＝1600年10月21日）", fx: (s) => addRisk(s, s.age >= 15 && s.sex === "m" ? 0.006 : 0.002, "関ヶ原の戦いに巻き込まれて", "落ち武者狩りの騒ぎでした。") },
  { y: 1603, t: "徳川家康が征夷大将軍になり、江戸に幕府を開きました。年号は慶長のまま。暮らしは、とくに変わりません。", k: "hist", src: "Wikipedia「江戸幕府」（慶長8年＝1603年）" },
  { y: 1612, when: (s) => s.age >= 10, t: "幕府が、江戸・京都・駿府など直轄の地でキリシタンの教えを禁じました。翌年には、国じゅうに広がります（禁教令）。", k: "hist", src: "Wikipedia「禁教令」（慶長17年＝1612年に直轄地に対して、翌慶長18年に全国に出された）" },
  { y: 1614, reg: ["kamigata", "kinai"], tags: ["war"], when: (s) => !polAffected(s), t: "冬、徳川方の大軍が大坂城を囲みました。城には豊臣秀頼と、仕官先を求める浪人たちが籠もっています（大坂冬の陣）。", k: "hist", src: "Wikipedia「大坂の陣」（慶長19年＝1614年の冬の陣）" },
  { y: 1615, reg: ["kamigata", "kinai"], tags: ["war"], when: (s) => !polAffected(s), t: "夏、大坂城が落ちました。城の大台所から火が出て、燃え広がったといいます（大坂夏の陣）。この年、年号が元和に改まりました。", k: "hist", src: "Wikipedia「大坂の陣」（城の大台所に火が付けられ延焼した）／「元号一覧 (日本)」（元和：後水尾天皇践祚と大坂の陣などの災異による改元）", fx: (s) => { if (s.region === "kamigata") { addRisk(s, 0.02, "大坂夏の陣の兵火で", "城下の町も、城と一緒に燃えました。"); s.wealth *= 0.8; } } },
  { y: 1615, when: (s) => s.st === "bushi" || s.st === "kuge", t: "幕府が、大名に城を一国に一つだけ残させる命令と、武家諸法度を出しました。朝廷と公家にも、禁中並公家諸法度が定められました。", k: "hist", src: "Wikipedia「一国一城令」（1615年）／「禁中並公家諸法度」（元和元年7月17日＝1615年9月9日、二条城で）" },
  { y: 1617, reg: ["edo"], t: "江戸の日本橋の近くに、幕府公認の遊廓「葭原（吉原）」が開かれることになりました。", k: "hist", src: "Wikipedia「吉原遊廓」（元和3年＝1617年、庄司甚右衛門を惣名主として許可）" },
  { y: 1629, when: (s) => isCity(s) && s.age >= 10, t: "女が舞台に立つ歌舞伎が、お上に禁じられたそうです。とはいえ、一度の禁令で消えたわけではないようです。", k: "hist", src: "Wikipedia「歌舞伎」（遊女歌舞伎の禁止は通説では寛永6年＝1629年だが、近年は10年あまりかけて徐々に規制を強めたと考えられている）" },
  { y: 1632, when: (s) => s.st === "so" || s.st === "shinshoku", t: "幕府が各宗の本山に、末寺の帳面（本末帳）を出させました。本寺のない寺は、どこかの本寺の下に入れられます。", k: "hist", src: "Wikipedia「本末制度」（寛永9年＝1632年、各宗派の本山に本末帳の作成を命じた）" },
  { y: 1635, when: (s) => s.age >= 10, t: "大名は一年ごとに江戸と国元を行き来し、正室と跡継ぎは江戸に住む決まりになりました（参勤交代）。日本人が海を渡ることも、帰ってくることも、禁じられました。", k: "hist", src: "Wikipedia「参勤交代」（寛永12年＝1635年に家光が制度化）／「鎖国」（1635年、日本人の渡航と帰国を禁じた）" },
  { y: 1636, when: (s) => s.age >= 10, t: "新しい銭、寛永通宝が出回り始めました。銭の形が、ようやくそろいました。", k: "hist", src: "Wikipedia「寛永通宝」（寛永13年＝1636年に創鋳）" },
  { y: 1637, reg: ["kyushu"], tags: ["war"], t: "肥前の島原と肥後の天草で、重い年貢と取り締まりに耐えかねた百姓やキリシタン、浪人が一揆を起こし、原城に籠もりました（島原の乱）。", k: "hist", src: "Wikipedia「島原の乱」（寛永14年10月25日＝1637年12月11日〜翌年4月12日。原城）" },
  { y: 1638, reg: ["kyushu"], tags: ["war"], when: (s) => !s.flags.shimabara, t: "二月、原城が落ちました。城に籠もった者は、ほとんど皆殺しにされたといいます。島原の領主の松倉勝家は、責めを負って改易・斬首となりました。", k: "hist", src: "Wikipedia「島原の乱」（一揆軍は全滅〈山田右衛門作を除く〉。松倉勝家は改易斬首）" },
  { y: 1639, when: (s) => s.age >= 12, t: "ポルトガルの船が来ることが禁じられました。西洋の国で船を寄こせるのはオランダだけになり、やがてそれも長崎の出島に限られます。のちに「鎖国」と呼ばれる時代です。", k: "hist", src: "Wikipedia「鎖国」（1639年、南蛮〈ポルトガル〉船入港禁止から1854年の日米和親条約まで）／「出島」（1641年、平戸のオランダ商館を出島に移した）" },
  { y: 1640, when: (s) => s.age >= 12, t: "幕府が宗門改役を置きました。人はみな、どこかの寺の檀家であることを、寺に請け合ってもらわなければなりません。", k: "hist", src: "Wikipedia「宗門改」（寛永17年＝1640年に宗門改役を設置）／「寺請制度」" },
  { y: [1641, 1643], tags: ["famine"], t: "冷たい夏と日照りが続き、国じゅうで凶作になりました。村を捨てて、江戸や京・大坂へ流れる者が増えています（寛永の大飢饉）。", k: "hist", src: "Wikipedia「寛永の大飢饉」（1640〜1643年。寛永19年＝1642年前後に最大化し、寛永19年末から翌年にかけて餓死者が増大、三都への人口流動が起きた）", fx: famineFx("寛永の大飢饉", "村の蔵は、もう空でした。", 0.06) },
  { y: 1643, when: (s) => s.st === "hyakusho", t: "田畑を永代に売り買いすることが禁じられました。百姓が田畑を手放して潰れないように、だそうです。手放さずに済むほどの米は、配られません。", k: "hist", src: "Wikipedia「田畑永代売買禁止令」（寛永20年＝1643年。寛永の大飢饉を契機に、百姓の没落を防ぐ目的で出された）" },
  { y: 1651, reg: ["edo", "tokai"], when: (s) => !s.flags.pol_keian, t: "軍学者の由井正雪らが、浪人を集めて幕府を倒そうとしていたことが露見しました（慶安の変）。これを機に、幕府は跡継ぎのない大名家を潰すやり方を和らげ、浪人を雇うよう諸藩に勧めることになります。", k: "hist", src: "Wikipedia「慶安の変」（慶安4年＝1651年。改易を減らすため末期養子の禁を緩和し、各藩に浪人の採用を奨励した）" },
  { y: 1654, when: (s) => s.st === "so", t: "明の僧・隠元隆琦が長崎に来たそうです。のちに黄檗宗と呼ばれる禅の始まりです。", k: "hist", src: "Wikipedia「黄檗宗」（承応3年＝1654年、隠元隆琦により始まる）" },
  { y: 1657, reg: ["edo"], tags: ["disaster"], t: "正月、江戸の本郷から出た火が三日燃え続け、江戸城の天守まで焼け落ちました。死者は三万とも十万ともいわれます（明暦の大火）。身元の分からない亡骸は本所に運ばれ、供養のために回向院が建てられました。", k: "hist", src: "Wikipedia「明暦の大火」（明暦3年1月18〜20日＝1657年3月2〜4日。江戸の大半と天守を焼失、死者3万〜10万。回向院が建立された）", fx: (s) => { if (!s.flags.rb1657) { addRisk(s, 0.06, "明暦の大火", "風下へ逃げた人の多くが、火に追いつかれました。"); s.wealth *= 0.5; yake(s, "明暦の大火"); } } },
  { y: 1657, reg: ["edo"], when: (s) => s.age >= 15, t: "焼けた吉原は、浅草寺の裏の日本堤へ移されることになりました（新吉原）。", k: "hist", src: "Wikipedia「吉原遊廓」（明暦の大火後、浅草寺裏の日本堤に移転）" },
  { y: 1661, reg: ["hokuriku"], when: (s) => s.age >= 15, t: "越前の福井藩が、紙の札（藩札）を出したそうです。紙が銀の代わりになるそうです。皆、半信半疑です。", k: "hist", src: "Wikipedia「藩札」（最初の藩札は、通説では越前福井藩の寛文元年＝1661年）" },
  { y: 1664, when: (s) => s.age >= 12 && !isCity(s), t: "幕府が諸藩にも宗門改の役人を置かせ、毎年のように宗門改帳がつくられるようになりました。家族の名と年と檀那寺が、一人残らず帳面に書かれます。", k: "hist", src: "Wikipedia「宗門改」（寛文4年＝1664年に諸藩にも宗門改制度と専任役人の設置を命じ、各地で毎年宗門改帳が作られるようになった〈例外の藩もある〉）／「宗門人別改帳」（改帳には家族単位の氏名と年齢、檀徒として属する寺院名などが記載された）" },
  { y: 1665, when: (s) => s.st === "shinshoku" && (s.flags.shinKind || tierId(s)) === "shake", t: "幕府が諸社禰宜神主法度を出しました。神職の装束と作法は、京の吉田家の許しを受けることになります。", k: "hist", src: "Wikipedia「吉田神道」（寛文5年＝1665年の諸社禰宜神主法度で、吉田家が神道本所とされた）" },
  { y: 1682, reg: ["edo"], tags: ["disaster"], t: "暮れ、駒込の寺から出た火が翌朝まで燃え、多くの町が焼けました（天和の大火）。焼け出された本郷の八百屋の娘お七が、のちに火付けの罪で火あぶりになるのは、この翌年のことです。", k: "hist", src: "Wikipedia「天和の大火」（天和2年12月28日＝1683年1月25日。死者は最大3500余と推定）／「八百屋お七」（天和3年＝1683年に火刑）", fx: (s) => { addRisk(s, 0.01, "天和の大火", "冬の乾いた風でした。"); s.wealth *= 0.85; } },
  { y: 1684, reg: ["kamigata"], when: (s) => s.age >= 10, t: "大坂の道頓堀に、竹本義太夫が人形浄瑠璃の竹本座を建てたそうです。", k: "hist", src: "Wikipedia「人形浄瑠璃」（1684年、竹本義太夫が大坂に竹本座を建てた）" },
  { y: 1687, reg: ["edo", "kamigata", "kanto"], when: (s) => s.age >= 10, t: "将軍綱吉の「生類憐れみ」の触れが、次々に出ています。犬や猫や鳥ばかりでなく、捨て子や病人、年寄りも守れということです。犬のほうが、扱いがいいという噂です。", k: "hist", src: "Wikipedia「生類憐れみの令」（貞享4年＝1687年の町触。捨て子・病人・高齢者・動物の保護を目的とした）" },
  { y: 1702, reg: ["edo", "saigoku"], when: (s) => s.age >= 10, t: "暮れの夜更け、元の赤穂藩の浪人四十七人が、本所の吉良義央の屋敷に討ち入り、主君の仇を討ちました。浪士たちは、翌年切腹を命じられます。", k: "hist", src: "Wikipedia「赤穂事件」（元禄14年＝1701年の松の廊下の刃傷。元禄15年12月14日〈1703年1月30日〉に47名が吉良邸へ討ち入り、のちに切腹）" },
  { y: 1703, reg: ["kanto", "edo"], tags: ["disaster"], t: "冬の夜中、関東を大きな地震が襲い、房総の浜には津波が来ました（元禄地震）。", k: "hist", src: "Wikipedia「元禄地震」（1703年12月31日。死者6700人以上、房総半島東海岸に津波）", fx: (s) => { adj(s, { w: -0.3 * sc(s) }); addRisk(s, s.st === "gyomin" ? 0.06 : 0.008, "元禄地震", s.st === "gyomin" ? "海が引いていくのを、浜で見ていました。" : "家が潰れ、そのまま梁の下にいました。"); } },
  { y: 1707, reg: ["tokai", "kinai", "kamigata", "saigoku", "kyushu"], tags: ["disaster"], t: "十月、東海から四国、九州までが一度に揺れ、津波が浦々を襲いました（宝永地震）。", k: "hist", src: "Wikipedia「宝永地震」（1707年、M8.4〜8.9。死者2万。土佐久礼で最大25.7mの津波）", fx: (s) => { adj(s, { w: -0.4 * sc(s) }); addRisk(s, s.st === "gyomin" ? 0.08 : 0.012, "宝永地震", s.st === "gyomin" ? "揺れが収まったあと、海が引いていきました。" : "家が潰れ、そのまま梁の下にいました。"); } },
  { y: 1707, reg: ["tokai", "kanto", "edo"], tags: ["disaster"], when: (s) => !s.flags.rb1707, t: "十一月、富士山が火を噴きました。山の東の村々には焼け砂が降り積もり、江戸にまで灰が降りました（宝永大噴火）。", k: "hist", src: "Wikipedia「宝永大噴火」（直接の死者は記録されていないが、東側の地域で甚大な被害。御殿場・小山では降下物が最大3mに達し、田畑は焼け砂に覆われた）", fx: (s) => { if (s.region !== "edo") adj(s, { w: -0.5 * sc(s), hp: -3 }); } },
  { y: 1709, reg: ["edo", "kamigata", "kanto"], when: (s) => s.age >= 15, t: "将軍綱吉が亡くなり、生類憐れみの触れの多くが取りやめになりました。", k: "hist", src: "Wikipedia「生類憐れみの令」（宝永6年＝1709年正月、綱吉の死を機に廃止へ）" },
  { y: 1714, reg: ["edo"], when: (s) => s.st === "geino" || (s.flags.ooku && s.age >= 12), t: "大奥の御年寄の江島が、芝居見物のあとに役者の生島新五郎らと遊んだことが咎められ、千四百人もが処罰されたそうです。山村座は取り潰され、江戸の芝居小屋は三座になりました（江島生島事件）。", k: "hist", src: "Wikipedia「江島生島事件」（正徳4年＝1714年。関係者1400名が処罰）／「歌舞伎」（江島生島事件で山村座が取り潰され、江戸三座となった）" },
  { y: 1705, reg: ["kamigata"], when: (s) => s.age >= 15 && ["chonin", "shokunin"].includes(s.st), t: "大坂一の豪商といわれた淀屋が、お上の命で闕所になったそうです。家も蔵も田畑も、金銀も、根こそぎ取り上げられました。町人が分を越えて富むのを、お上は好みません。", k: "hist", src: "Wikipedia「淀屋」（宝永2年＝1705年5月16日、五代目淀屋廣當〈辰五郎〉が幕府の命で闕所処分となった。その財力が武家社会にも影響することとなったためとされる）／「闕所」（江戸時代には重罪の者の付加刑として、田畑・家屋敷・家財を根こそぎ没収した）" },
  { y: 1716, when: (s) => s.st === "bushi" && s.age >= 15, t: "紀州から来た徳川吉宗が、八代将軍になりました。倹約、倹約と、うるさくなりそうです（享保の改革）。", k: "hist", src: "Wikipedia「享保の改革」" },
  { y: 1720, reg: ["edo"], when: (s) => s.age >= 10, t: "江戸の町人地に、町火消の「いろは組」が置かれました。火事は、町人が自分たちで消すことになります。", k: "hist", src: "Wikipedia「享保の改革」（享保5年＝1720年、江戸の大火を受けて町火消いろは四十八組を設置）" },
  { y: 1721, when: (s) => s.age >= 12, t: "評定所の前に目安箱が置かれ、誰でも訴えを投げ入れられるようになりました。この年から、国じゅうの人の数を数える調べも始まりました。", k: "hist", src: "Wikipedia「享保の改革」（享保6年＝1721年に目安箱を設置）／「Demographic history of Japan before the Meiji Restoration」（1721年に始まる全国人口調査。以後6年ごと）" },
  { y: 1722, reg: ["edo"], when: (s) => s.age >= 12, t: "目安箱への投書をきっかけに、小石川に貧しい病人のための養生所が開かれました。", k: "hist", src: "Wikipedia「享保の改革」（享保7年＝1722年、小石川養生所を設置）" },
  { y: 1723, when: (s) => s.st === "bushi" && s.sex === "m" && s.age >= 15, t: "禄の少ない家の者でも重い役に就けるよう、役に就いているあいだだけ禄を足す「足高の制」が始まりました。", k: "hist", src: "Wikipedia「享保の改革」（享保8年6月、足高の制）" },
  { y: 1732, reg: ["saigoku", "kyushu"], tags: ["famine"], t: "西国で、稲につく虫（ウンカ）が大発生し、ひどい凶作になりました。筑前の福岡藩では、領民の四人に一人ほどが飢えで死んだといいます（享保の大飢饉）。", k: "hist", src: "Wikipedia「享保の大飢饉」（1732年、ウンカの害。福岡藩では1733年秋までに約32万人のうち7〜10万人が餓死）", fx: famineFx("享保の大飢饉", "葛の根を求めて山に入り、そのまま戻りませんでした。", 0.07) },
  { y: 1733, reg: ["edo"], when: (s) => !s.flags.rb1733, t: "正月、飢饉で米の値が跳ね上がり、江戸で初めて打ちこわしが起きました。困り果てた町の者、二、三千人が加わったといいます。", k: "hist", src: "Wikipedia「打ちこわし」（享保18年＝1733年に江戸で初めて発生）／「享保の大飢饉」（1733年正月、米価高騰に困窮した江戸市民による享保の打ちこわし。窮民2、3000人が参加）" },
  { y: 1737, when: (s) => s.st === "hyakusho" && s.age >= 15 && lvOf(s, "hyakusho") >= 1, t: "年貢の取り立てが、また厳しくなりました。豊凶にかかわらず決まった額を取る定免に変わり、率も引き上げられています。この先、年貢が軽くなる話は聞きません。", k: "hist", src: "Wikipedia「享保の改革」（年貢を強化して五公五民に引き上げ、豊凶に関わらず一定の額を徴収する定免法を採用した。年貢増徴など農民に負担を強いた）／「神尾春央」（元文2年＝1737年に勘定奉行となり、年貢増徴政策の実務を担った）" },
  { y: 1744, reg: ["saigoku"], when: (s) => s.st === "hyakusho" && s.age >= 15, t: "江戸から勘定奉行の神尾春央さまが下ってきて、年貢の率を引き上げ、隠し田を探し回りました。「胡麻の油と百姓は、絞れば絞るほど出るものなり」と言ったとか、言わなかったとか。", k: "hist", src: "Wikipedia「神尾春央」（延享元年＝1744年10月に自ら中国地方へ赴任して、年貢率の強化、収税状況の視察、隠田の摘発などを行った。本多利明『西域物語』によれば「胡麻の油と百姓は絞れば絞るほど出るものなり」と述べたとされる）", fx: (s) => { if (s.wealth > 0) { const c = Math.min(s.wealth * 0.25, 1.2 * sc(s)); s.wealth -= c; log(s, "隠し田とされた畑の分まで、年貢を取られました（財 −" + fmtW(c) + " 両）。", "bad"); } } },
  { y: 1758, reg: ["kamigata"], when: (s) => s.st === "kuge" && s.age >= 15, t: "天皇の近習の公家たちが、竹内式部の講義に連なったとして、関白の近衛さまに次々と追放・謹慎を命じられました（宝暦事件）。御所の中は、誰が誰の家礼かという噂でもちきりです。", k: "hist", src: "Wikipedia「宝暦事件」（宝暦8年＝1758年、関白の近衛内前は天皇の近習7名を追放し、関係した公卿を罷免・永蟄居・謹慎に処した。1760年には14名が落飾を命じられた）", fx: (s) => { if (s.sex === "m" && R() < 0.15) forceFall(s, ["竹内式部の講義に一度出ていたことを、誰かが告げました。", "官を解かれ、しばらく謹慎を命じられました。"]); } },
  { y: 1742, when: (s) => s.st === "bushi" && s.age >= 15, t: "幕府の裁きの決まりをまとめた『公事方御定書』ができました。", k: "hist", src: "Wikipedia「公事方御定書」（寛保2年＝1742年成立とされる）" },
  { y: 1757, reg: ["edo"], when: (s) => s.st === "yujo" || s.flags.yujoEver, t: "吉原で、太夫の位がなくなったそうです。これからは、散茶と呼ばれた遊女が花魁と呼ばれます。", k: "hist", src: "Wikipedia「吉原遊廓」（宝暦7年＝1757年に太夫の位がなくなり、散茶が花魁と呼ばれるようになった）" },
  { y: 1772, reg: ["edo"], tags: ["disaster"], t: "二月、目黒行人坂の寺から出た火が、江戸の町を焼き尽くしました（明和の大火）。火をつけたのは、盗みに入った無宿の坊主だったそうです。", k: "hist", src: "Wikipedia「明和の大火」（明和9年2月29日＝1772年4月1日、目黒行人坂の大円寺から出火。江戸三大大火の一つ。武州熊谷無宿の真秀が盗みのために放火）", fx: (s) => { addRisk(s, 0.02, "明和の大火", "火は、坂の下から上がってきました。"); s.wealth *= 0.7; } },
  { y: 1774, reg: ["edo", "kamigata"], when: (s) => s.sai >= 30 && s.age >= 15, t: "オランダの解剖の本を訳した『解体新書』が出たそうです。人の腹の中の絵が、本になりました。", k: "hist", src: "Wikipedia「解体新書」（安永3年＝1774年刊。翻訳の主役は前野良沢、著者名は杉田玄白）" },
  { y: 1783, reg: ["kanto", "tokai", "edo"], tags: ["disaster"], t: "七月、上野の浅間山が大きく火を噴きました。山崩れが北の麓を襲い、鎌原村が埋まったといいます。灰は関東一円に降りました。", k: "hist", src: "Wikipedia「浅間山」（1783年の天明の大噴火。大規模な土石なだれが鎌原村を壊滅させた）／「天明の大飢饉」（天明3年7月6日＝1783年8月3日に浅間山が噴火）", fx: (s) => { if (s.region !== "edo") adj(s, { w: -0.4 * sc(s), hp: -2 }); } },
  { y: [1783, 1786], reg: ["tohoku"], tags: ["famine"], t: "奥羽を冷たい夏が続けて襲い、稲がほとんど実りませんでした。道ばたに倒れた人が、山のようにいるといいます（天明の大飢饉）。", k: "hist", src: "Wikipedia「天明の大飢饉」（1782〜1787年。近世最大の飢饉。弘前藩では死者10数万とも。東北の人口は1750年の268万から1786年に237万へ）", fx: famineFx("天明の大飢饉", "春まで、あと少しでした。", 0.13) },
  { y: 1784, reg: ["kanto", "tokai", "hokuriku", "kinai", "saigoku"], tags: ["bad_harvest"], t: "浅間山の灰と冷たい夏で、凶作が続いています。米の値が、また上がりました。", k: "hist", src: "Wikipedia「天明の大飢饉」", fx: (s) => adj(s, { w: -0.3 * sc(s), hp: -2 }) },
  { y: 1786, when: (s) => bukeM(s) && s.region === "edo", t: "将軍家治が亡くなり、老中の田沼意次が退けられました。田沼さまに付け届けをしていた家は、今ごろ顔色が悪いはずです。", k: "hist", src: "Wikipedia「田沼意次」（天明6年＝1786年8月25日に家治が死去し、意次は失脚）" },
  { y: 1787, reg: ["edo", "kamigata"], when: (s) => !s.flags.rb1787, t: "五月、江戸で数日にわたって打ちこわしが続きました。大坂や京でも、米屋が襲われています（天明の打ちこわし）。", k: "hist", src: "Wikipedia「打ちこわし」（天明年間の飢饉の際、江戸・大坂・京都など全国に及んだ）／「寛政の改革」（1787年5月、江戸で数日間の打毀騒動）" },
  { y: 1787, when: (s) => s.age >= 15 && (s.st === "bushi" || isCity(s)), t: "老中の松平定信が、政を改め始めました。倹約と、学問の引き締めです（寛政の改革）。", k: "hist", src: "Wikipedia「寛政の改革」" },
  { y: 1789, when: (s) => s.st === "bushi" && ["hatamoto", "gokenin"].includes(tierId(s)) && s.age >= 15, t: "旗本・御家人が札差から借りた金の古い分を、帳消しにするお触れ（棄捐令）が出ました。借りていた家は助かりました。次から、札差は金を貸してくれません。", k: "hist", src: "Wikipedia「棄捐令」（寛政元年＝1789年。旗本・御家人の救済のため、札差に債権の放棄を命じた）", fx: (s) => { if (s.wealth < 0) s.wealth *= 0.4; } },
  { y: 1788, reg: ["kamigata"], tags: ["disaster"], t: "正月の末、鴨川の東から出た火が京の町を焼き尽くしました。御所も二条城も焼け、町の八割が灰になったといいます（天明の大火）。", k: "hist", src: "Wikipedia「天明の大火」（天明8年1月30日＝1788年3月7日に京都で発生。御所・二条城・京都所司代などを焼失し、市街の8割以上が灰燼に帰した）" },
  { y: 1790, reg: ["edo"], when: (s) => s.age >= 15, t: "石川島に、無宿の者を集めて手に職をつけさせる人足寄場が設けられました。", k: "hist", src: "Wikipedia「人足寄場」（寛政2年＝1790年、長谷川宣以の建言で石川島に設置）" },
  { y: 1790, when: (s) => s.st === "hyakusho" && s.age >= 18, t: "幕府が、間引きを禁じ、二人目の子を育てる家には金一両を下すことにしたそうです。このお触れがこの村まで届くのかは、まだ分かりません。", k: "hist", src: "Wikipedia「寛政の改革」（人口増加策として間引きの禁止、1790年に二人目の子供の養育に金1両、1799年に2両）" },
  { y: 1792, reg: ["kyushu"], tags: ["disaster"], t: "四月、肥前島原の眉山が崩れて海に落ち、津波が対岸の肥後まで襲いました。死者は一万五千人に及んだといいます（島原大変肥後迷惑）。", k: "hist", src: "Wikipedia「島原大変肥後迷惑」（寛政4年4月1日＝1792年5月21日。犠牲者は約1万5000人）", fx: (s) => { if (kuniIs(s, "肥前", "肥後")) addRisk(s, s.st === "gyomin" ? 0.2 : 0.05, "島原大変の津波", "新月の夜でした。"); } },
  { y: 1792, reg: ["edo", "kamigata"], when: (s) => s.st === "yujo" || s.st === "geino", t: "お上が女衒の商いを締めつけました。身売りの証文に女衒が判を押すことは禁じられ、女衒の仕事は遊女奉公の口入れだけに限られます。", k: "hist", src: "Wikipedia「女衒」（寛政4年5月＝1792年6月、「女衒禁止令」ともいうべき法文。女衒の業務を遊女奉公の口入に限り、身売り証文への加印を廃止させた）" },
  { y: 1806, reg: ["edo"], tags: ["disaster"], t: "三月、芝の車町から出た火が南西の強い風にあおられ、京橋・日本橋から神田・浅草まで燃え広がりました。焼けた家は十二万を超えたといいます（文化の大火）。", k: "hist", src: "Wikipedia「文化の大火」（文化3年3月4日＝1806年4月22日、芝・車町から出火。延焼530町、焼失家屋12万6000戸、死者1200人を超えた）" },
  { y: 1822, reg: ["kyushu", "saigoku", "kinai", "kamigata"], tags: ["epidemic"], epi: "korori", t: "九州から、ひどい下痢で人がばたばた倒れる見たこともない病が広がってきました。のちにコレラと呼ばれる病です（文政のコレラ）。", k: "hist", src: "Wikipedia「コレラ」（日本で最初に発生した文政コレラ）／nippon.com「“コロリ”対策も『手洗い』『換気』が重要だった」2020年（文政5＝1822年、清から沖縄・九州に上陸したと考えられ、西日本で大きな被害を出したのち東海道沿いを東進したが、江戸には至らなかった）" },
  { y: 1825, when: (s) => (s.st === "gyomin" || s.st === "bushi") && s.age >= 15, t: "外国の船が近づいたら、ためらわずに打ち払えというお触れが出ました（異国船打払令）。", k: "hist", src: "Wikipedia「異国船打払令」（文政8年＝1825年）" },
  { y: 1828, reg: ["kyushu"], when: (s) => s.sai >= 30 && s.age >= 15, t: "長崎のオランダ商館の医師シーボルトが、国外に持ち出してはならない地図を持ち帰ろうとして咎められたそうです（シーボルト事件）。", k: "hist", src: "Wikipedia「シーボルト事件」（1828年＝文政11年）" },
  { y: 1829, reg: ["edo"], tags: ["disaster"], t: "三月、神田佐久間町から出た火が北西の風で燃え広がり、三十七万の家が焼けたといいます（文政の大火）。佐久間町が火元になるのは、これが初めてではありません。", k: "hist", src: "Wikipedia「文政の大火」（文政12年3月21日＝1829年4月24日、神田佐久間町から出火。焼失家屋37万、死者2800人余り。佐久間町は幾度も大火の火元となった）" },
  { y: 1833, reg: ["tohoku"], tags: ["famine"], t: "奥羽がまた冷たい夏に見舞われ、凶作になりました。飢饉は、何年も続きそうです（天保の大飢饉）。", k: "hist", src: "Wikipedia「天保の大飢饉」（1833年に始まり、1835〜1837年に最大化し、1839年まで続いた）", fx: famineFx("天保の大飢饉", "米は、どこの蔵にもありませんでした。", 0.07) },
  { y: [1836, 1837], tags: ["famine"], t: "国じゅうで凶作が続き、米の値が手の届かないところまで上がりました。江戸では、お上が御救小屋を建てて飢えた人を収容しています（天保の大飢饉）。", k: "hist", src: "Wikipedia「天保の大飢饉」（江戸では市中21か所に御救小屋〈5800人収容〉）", fx: famineFx("天保の大飢饉", "御救小屋の粥の列に、並ぶ力が残っていませんでした。", 0.05) },
  { y: 1836, kuni: ["甲斐"], when: (s) => !s.flags.rb1836, t: "八月、甲斐の郡内から百姓が立ち上がり、一揆は国じゅうに広がりました（天保騒動）。", k: "hist", src: "Wikipedia「天保騒動」（天保7年＝1836年8月、甲斐国の郡内地方から一国規模に広がった百姓一揆）" },
  { y: 1837, reg: ["kamigata"], tags: ["war"], when: (s) => !s.flags.rb1837, t: "二月、元大坂町奉行所与力の大塩平八郎が「救民」の旗を掲げて兵を挙げ、豪商の店に火を放ちました。乱は鎮められましたが、大坂の町の五分の一が焼けました（大塩平八郎の乱）。", k: "hist", src: "Wikipedia「大塩平八郎の乱」（天保8年＝1837年。「救民」の旗。大坂市中の5分の1が焼失）", fx: (s) => { addRisk(s, 0.01, "大塩平八郎の乱の火で", "火は、救われるはずの町にも回りました。"); s.wealth *= 0.85; } },
  { y: 1839, reg: ["edo"], when: (s) => s.sai >= 35 && s.age >= 15, t: "蘭学者の渡辺崋山や高野長英が、幕府の異国船への対応を批判したかどで捕らえられました（蛮社の獄）。", k: "hist", src: "Wikipedia「蛮社の獄」（天保10年＝1839年5月）" },
  { y: 1841, when: (s) => (isCity(s) || s.flags.joka) && s.age >= 15, t: "老中の水野忠邦が政を改め、問屋の株仲間を解き散らせました。贅沢も芝居も、細かく取り締まられます（天保の改革）。", k: "hist", src: "Wikipedia「天保の改革」（天保12〜14年＝1841〜1843年。株仲間解散令、人返し令、上知令など）" },
  { y: 1842, reg: ["edo"], when: (s) => s.age >= 12, t: "江戸の三座の芝居小屋が、浅草の猿若町へ移されることになりました。七代目市川團十郎は、贅沢を咎められて江戸を追われました。寺社の富くじも禁じられました。", k: "hist", src: "Wikipedia「歌舞伎」（天保13年＝1842年、七代目市川團十郎が江戸所払い。江戸三座が猿若町に集約された）／「富くじ」（1842年、天保の改革で全面禁止）" },
  { y: 1843, reg: ["edo"], when: (s) => s.age >= 15 && s.birthRegion !== "edo" && s.st !== "bushi", t: "江戸に出てきた百姓を村に帰らせる人返しの令が出ました。帰る村が、まだあればの話です。", k: "hist", src: "Wikipedia「天保の改革」（人返し令：江戸に滞在していた農村出身者を強制的に帰郷させようとした）" },
  { y: 1849, reg: ["kyushu", "kamigata", "kinai"], when: (s) => s.age >= 15, t: "長崎で、牛の疱瘡を子どもに植える新しい種痘が成功したそうです。京や大坂にも、種痘の館ができています。", k: "hist", src: "Wikipedia「種痘」（嘉永2年＝1849年6月、モーニッケが長崎で牛痘種痘に成功。京都・大坂〈除痘館〉へ広まった）" },
  { y: 1853, reg: ["edo", "kanto"], when: (s) => s.age >= 10, t: "六月、浦賀の沖に、黒い煙を吐く異国の船が四隻現れました。アメリカのペリーが、国書を渡しに来たそうです（黒船来航）。", k: "hist", src: "Wikipedia「黒船来航」（嘉永6年＝1853年。蒸気船2隻を含む4隻が浦賀沖に停泊し、久里浜で国書を受け取った）" },
  { y: 1854, when: (s) => s.age >= 15 && (isCity(s) || s.st === "bushi"), t: "アメリカと条約が結ばれ、下田と箱館の湊が開かれることになりました（日米和親条約）。", k: "hist", src: "Wikipedia「日米和親条約」（1854年3月31日）／「鎖国」" },
  { y: 1854, reg: ["tokai", "kinai", "kamigata", "saigoku"], tags: ["disaster"], t: "十一月、東海を大きな地震と津波が襲い、その翌日には南海でも同じような地震が起きました（安政東海地震・安政南海地震）。", k: "hist", src: "Wikipedia「安政東海地震」（嘉永7年＝1854年。約32時間後に安政南海地震）", fx: (s) => { adj(s, { w: -0.3 * sc(s) }); addRisk(s, s.st === "gyomin" ? 0.06 : 0.01, "安政の地震と津波", s.st === "gyomin" ? "浜の家は、波にさらわれました。" : "家が潰れ、そのまま梁の下にいました。"); } },
  { y: 1855, reg: ["edo"], tags: ["disaster"], when: (s) => !s.flags.rb1855, t: "十月の夜、江戸を大地震が襲いました。下町と吉原で潰れた家が多く、あちこちから火が出ました（安政江戸地震）。", k: "hist", src: "Wikipedia「安政の大地震」（1855年の安政江戸地震。死者は1万に上ったとも）／「吉原遊廓」（廓内の死者1020余人、うち遊女530余人。失火があっても火消は大門内に入らず鎮火を待った）", fx: (s) => { addRisk(s, s.st === "yujo" ? 0.15 : 0.025, "安政江戸地震", s.st === "yujo" ? "火消は、大門の内には入ってきませんでした。" : "梁の下から、火の手が見えました。"); s.wealth *= 0.8; } },
  { y: 1858, reg: ["edo", "kanto", "tokai", "kamigata", "kinai", "saigoku", "kyushu"], tags: ["epidemic"], epi: "korori", t: "夏、江戸にまで「コロリ」が広がりました。かかると、三日ともたずに死ぬそうです。死者の数は、十万とも言われますが、確かなことは誰にも分かりません。", k: "hist", src: "Wikipedia「コレラ」（1858年ごろ、コロリ・虎狼痢と呼ばれた）／nippon.com「“コロリ”対策も『手洗い』『換気』が重要だった」2020年（安政5年に江戸に及んだ。江戸の死者は約10万人とも28万人とも記録されるが、正確な数は不明。「三日コロリ」などとも呼ばれた）" },
  { y: 1858, when: (s) => bukeM(s) || (isOfficial(s)), t: "大老の井伊直弼が、勅許のないまま異国との通商の条約に調印し、反対する者を次々に処罰し始めました（安政の大獄）。", k: "hist", src: "Wikipedia「安政の大獄」（安政5〜6年＝1858〜1859年）／「日米修好通商条約」（1858年）" },
  { y: 1859, reg: ["kanto", "edo"], when: (s) => s.age >= 15, t: "横浜の湊が開かれ、異国の商人がやって来ました。", k: "hist", src: "Wikipedia「横浜港」（1859年7月1日開港）" },
  { y: 1860, reg: ["edo"], when: (s) => s.age >= 10, t: "三月三日、雪の朝、桜田門の外で、大老の井伊直弼が水戸の浪士らに襲われ、討たれました（桜田門外の変）。", k: "hist", src: "Wikipedia「桜田門外の変」（安政7年3月3日＝1860年3月24日。水戸藩浪士・薩摩藩浪士による）" },
  { y: 1862, tags: ["epidemic"], epi: "hashika", t: "麻疹（はしか）が国じゅうで流行っています。江戸だけで、二十万を超える死者が記録されたといいます。", k: "hist", src: "Wikipedia「麻疹」（江戸時代に13回の大流行。1862年の流行では江戸だけで約24万人の死者が記録されている）" },
  { y: 1862, reg: ["kanto", "edo"], when: (s) => s.age >= 15, t: "生麦村で、薩摩の島津久光の行列を横切ったイギリス人が斬られました（生麦事件）。", k: "hist", src: "Wikipedia「生麦事件」（文久2年8月21日＝1862年9月14日）" },
  { y: 1863, reg: ["kamigata"], when: (s) => s.st === "kuge" && s.age >= 15 && !polAffected(s), t: "八月、会津と薩摩が御所の門を固め、長州と、それに近い急進派の公家たちを朝廷から追い出しました。公家七人が長州へ落ちていったそうです（八月十八日の政変）。", k: "hist", src: "Wikipedia「八月十八日の政変」（文久3年8月18日＝1863年9月30日。三条実美ら急進派公家と長州藩を朝廷から排除。七卿落ち）" },
  { y: 1864, reg: ["kamigata"], tags: ["war"], t: "七月、長州の兵が京に攻め上り、御所の門の前で会津・薩摩の兵と戦いました。火は京の町に広がり、大火になりました（禁門の変）。", k: "hist", src: "Wikipedia「禁門の変」（元治元年7月19日＝1864年）", fx: (s) => { addRisk(s, 0.01, "禁門の変の火で", "火は、町の家と御所の区別をしませんでした。"); s.wealth *= 0.85; } },
  { y: 1867, reg: ["tokai", "kinai", "kamigata", "saigoku"], when: (s) => !s.flags.rb1867, t: "空から神社のお札が降ってきたと言って、人々が仮装して「ええじゃないか」と踊り歩いています。", k: "hist", src: "Wikipedia「ええじゃないか」（慶応3年＝1867年8月〜12月、近畿・四国・東海などで発生）" },
  { y: 1867, when: (s) => s.age >= 10, t: "十月、将軍の徳川慶喜が政を朝廷に返したそうです（大政奉還）。二百六十年あまり続いた徳川の幕府が、終わろうとしています。", k: "hist", src: "Wikipedia「大政奉還」（慶応3年10月14日＝1867年11月9日）" },
  { y: 1868, tags: ["war"], when: (s) => !polAffected(s), t: "正月、鳥羽・伏見で旧幕府と新政府の兵が戦い、戦は東へ、北へ広がっていきました（戊辰戦争）。四月、江戸城は戦わずに明け渡されました。", k: "hist", src: "Wikipedia「戊辰戦争」（慶応4年1月3日〜明治2年5月18日）／「江戸開城」（慶応4年4月11日＝1868年5月3日）", fx: (s) => { if (s.region === "tohoku" && s.st === "bushi" && s.sex === "m" && s.age >= 15) addRisk(s, 0.05, "戊辰戦争で", "籠城の城の石垣は、新しい大砲を想定していませんでした。"); } },
  { y: 1868, t: "年号が明治に改まりました。これからは、天皇一代に年号は一つだそうです。時代が変わったそうですが、暮らしは特に変わりません。", k: "hist", src: "Wikipedia「明治」（1868年10月23日＝明治元年9月8日、一世一元の詔）" },
  { y: 1869, when: (s) => s.st === "bushi" || s.st === "kuge", t: "大名たちが、領地と人民を朝廷に返しました（版籍奉還）。殿様は、知藩事という役人になりました。", k: "hist", src: "Wikipedia「版籍奉還」（明治2年6月17日＝1869年7月25日に勅許）" },
  { y: 1871, when: (s) => s.age >= 10, t: "藩がすべて廃され、県が置かれました（廃藩置県）。殿様は東京へ移るそうです。", k: "hist", src: "Wikipedia「廃藩置県」（明治4年7月14日＝1871年8月29日）" },
  { y: 1871, when: (s) => s.st === "kawata" || s.birthStatus === "kawata", t: "八月、「穢多非人の称を廃し、身分職業とも平民同様とす」というお触れが出ました（解放令）。呼び名は廃されました。死んだ牛馬を引き取る権利も、仕事の独占も、同時になくなりました。周りの目は、お触れほど早くは変わりませんでした。", k: "hist", src: "Wikipedia「解放令」（明治4年＝1871年）／「穢多」（解放令で穢多の公称が廃止され、同時に死牛馬取得権・職業の独占も失い、経済的に困窮した例が多い。各地で解放令反対一揆も起きた）" },
  { y: 1872, when: (s) => s.st === "hyakusho" && s.age >= 15, t: "田畑の永代売買の禁令が、正式に廃されました。とっくに、質流れで売り買いされていましたが。", k: "hist", src: "Wikipedia「田畑永代売買禁止令」（明治5年2月15日＝1872年3月23日に廃止。それまでも質流れなどで土地の売買は行われていた）" }
];
function histMatch(h, s) {
  const y = s.year;
  if (Array.isArray(h.y)) { if (y < h.y[0] || y > h.y[1]) return false; }
  else if (h.y !== y) return false;
  if (h.reg && !h.reg.includes(s.region)) return false;
  if (h.kuni && !(s.region === s.birthRegion && kuniIs(s, ...h.kuni))) return false;
  if (h.when && !h.when(s)) return false;
  return true;
}
function yearTags(s) {
  const t = new Set();
  for (const h of HIST) if (h.tags && histMatch(h, s)) h.tags.forEach(x => t.add(x));
  return t;
}
function blocked(ev, tags) { return !!(ev.block && ev.block.some(x => tags.has(x))); }

/* ---------------- 政変・大事件（武家・公家・浪人が「どちらにつくか」を選ぶ） ---------------- */
// sides: win=勝った側 lose=負けた側 mid=関わらない。sev: 負けた側への処分（death=討たれる・切腹 / ryo=改易・減知 / dismiss=出仕停止）
const POLITICS = [
  { id: "sekigahara", y: 1600, title: "関ヶ原", src: "Wikipedia「関ヶ原の戦い」（慶長5年9月15日＝1600年10月21日。東軍の勝利）",
    lead: "徳川家康と石田三成が、天下を二つに割って争っています。主家は、どちらにつくかを決めかねています。",
    sides: [["win", "徳川方（東軍）につくよう主家に説く", "東軍"], ["lose", "石田方（西軍）につくよう主家に説く", "西軍"], ["mid", "主家の決定に従う", "様子を見る"]],
    winText: "九月、関ヶ原の戦いは一日で決着しました。東軍の勝ちです。西軍についた大名家の多くが、領地を取り上げられました。", sev: "ryo", who: "buke" },
  { id: "osaka", y: 1614, resolveY: 1615, title: "大坂の陣", src: "Wikipedia「大坂の陣」（慶長19〜20年＝1614〜1615年。豊臣家の滅亡。大坂方には多くの浪人が加わった）",
    lead: "大坂城の豊臣秀頼が、浪人を集めています。仕官の口と、恩賞の噂が流れています。徳川方も、諸大名に出陣を命じています。",
    sides: [["win", "徳川方として出陣する", "徳川方"], ["lose", "大坂城に入る", "豊臣方"], ["mid", "動かない", "様子を見る"]],
    winText: "翌年の夏、大坂城は落ち、豊臣家は滅びました。城に入った浪人の多くは討たれ、逃れた者は落人として探されました。", sev: "death", who: "bukeRonin", reg: ["kamigata", "kinai", "saigoku", "tokai", "kanto", "edo", "hokuriku"] },
  { id: "shimabara", y: 1637, resolveY: 1638, title: "島原の乱", src: "Wikipedia「島原の乱」（九州の諸大名が討伐に動員され、幕府側の死傷者は8000人以上）",
    lead: "島原と天草の一揆が原城に籠もり、九州の大名に討伐の命が下りました。主家も兵を出します。",
    sides: [["win", "討伐の軍に加わる", "討伐軍"], ["mid", "国元の留守を預かる", "留守居"]],
    winText: "翌年二月、原城は落ちました。一揆勢は、ほとんど皆殺しでした。攻め手の側にも、多くの死傷者が出ました。", sev: "death", who: "buke", reg: ["kyushu"] },
  { id: "keian", y: 1651, title: "慶安の変", src: "Wikipedia「慶安の変」（慶安4年＝1651年。軍学者由井正雪の塾に浪人が集まった。計画は露見した）",
    lead: "軍学者の由井正雪の塾に、仕官の道を断たれた浪人が大勢集まっています。塾生の一人が、近く大きな事を起こすと耳打ちしてきました。",
    sides: [["lose", "計画に加わる", "正雪の側"], ["mid", "聞かなかったことにする", "関わらない"]],
    winText: "計画は事を起こす前に露見し、加わった者は捕らえられました。これを機に、幕府は浪人の締め付けを和らげ始めます。", sev: "death", who: "ronin", reg: ["edo", "tokai", "kamigata"] },
  { id: "ako", y: 1701, resolveY: 1702, title: "赤穂の改易", src: "Wikipedia「赤穂事件」（元禄14年＝1701年、浅野内匠頭が江戸城で刃傷に及び即日切腹、赤穂浅野家は改易。翌年12月に旧家臣47名が吉良邸に討ち入り、のちに切腹。遺族への連座処分もあった）",
    lead: "主君の浅野内匠頭が、江戸城の松の廊下で吉良義央に斬りつけ、その日のうちに切腹となりました。赤穂の浅野家は取り潰しです。家中の者は、明日から浪人です。家老の大石内蔵助のもとで、何かの盟約が交わされているようです。",
    sides: [["lose", "盟約に加わる", "盟約の側"], ["mid", "盟約には加わらず、身の振り方を考える", "加わらない"]],
    winText: "翌年の暮れ、四十七人が吉良邸に討ち入り、主君の仇を討ちました。浪士たちは切腹を命じられました。", sev: "death", who: "ako" },
  { id: "tanuma", y: 1784, resolveY: 1786, title: "田沼さまの時代", src: "Wikipedia「田沼意次」（天明4年＝1784年、子の意知が江戸城内で斬られ、権勢が衰え始める。天明6年＝1786年、家治の死の前後に失脚）",
    lead: "老中の田沼意次の屋敷には、付け届けを持った客が列をなしています。あなたにも、田沼さまの派に連なれば役に就けるという話が来ました。",
    sides: [["lose", "田沼さまの派に連なる", "田沼派"], ["win", "田沼さまを嫌う側に身を寄せる", "反田沼"], ["mid", "どちらにも付け届けをしない", "関わらない"]],
    winText: "田沼意次は退けられ、田沼さまに近かった者たちは、役を離れたり、肩身を狭くしたりしています。", sev: "dismiss", who: "edoBuke" },
  { id: "ansei", y: 1858, resolveY: 1859, title: "安政の大獄", src: "Wikipedia「安政の大獄」（安政5〜6年＝1858〜1859年。南紀派の井伊直弼が大老となり、一橋派や尊攘派を弾圧した。吉田松陰は斬罪）",
    lead: "将軍の跡継ぎと異国との条約をめぐって、家中が割れています。紀州の慶福を推す南紀派か、一橋の慶喜を推す一橋派か。上役が、あなたの考えを聞いてきました。",
    sides: [["win", "南紀派（井伊さまの側）に従う", "南紀派"], ["lose", "一橋派に与する", "一橋派"], ["mid", "口をつぐむ", "関わらない"]],
    winText: "大老の井伊直弼が、一橋派や攘夷を唱える者たちを次々に処罰しました。隠居、謹慎、そして死罪になった者もいます。", sev: "death", who: "buke" },
  { id: "bunkyu", y: 1863, title: "八月十八日の政変", src: "Wikipedia「八月十八日の政変」（文久3年8月18日＝1863年9月30日。会津・薩摩などが三条実美ら急進派公家と長州藩を朝廷から排除。七卿落ち）",
    lead: "朝廷で、攘夷をすぐにでも行えと説く急進派の公家たちと、それを抑えたい公家たちが対立しています。会津と薩摩の兵が、御所のまわりに集まっているそうです。",
    sides: [["win", "穏健な公家たちと歩調を合わせる", "穏健派"], ["lose", "急進派の公家たちに連なる", "急進派"], ["mid", "屋敷に籠もる", "関わらない"]],
    winText: "会津と薩摩が御所の門を固め、急進派の公家たちは朝廷から追われました。七人の公家が、長州へ落ちていきました。", sev: "dismiss", who: "kuge", reg: ["kamigata"] },
  { id: "kinmon", y: 1864, title: "禁門の変", src: "Wikipedia「禁門の変」（元治元年＝1864年7月19日。長州勢が会津・薩摩などに敗れた。京都の市中が大火となった）／「長州征討」（1864年の第一次長州征討は幕府軍の勝利）",
    lead: "長州の兵が、京に攻め上ろうとしています。御所を守る会津・薩摩の側につくか、長州の言い分に与するか。",
    sides: [["win", "御所を守る側につく", "会津・薩摩の側"], ["lose", "長州に与する", "長州の側"], ["mid", "動かない", "様子を見る"]],
    winText: "長州の兵は御所の門の前で敗れて退きました。京の町は、二日にわたって燃えました。幕府は長州を討つ兵を出しました。", sev: "death", who: "buke", reg: ["kamigata", "kinai", "saigoku"] },
  { id: "boshin", y: 1868, resolveY: 1869, title: "戊辰戦争", src: "Wikipedia「戊辰戦争」（慶応4年1月3日〜明治2年5月18日。新政府軍の勝利）／「奥羽越列藩同盟」（1868年6月に成立し、個々に降伏した）",
    lead: "鳥羽・伏見の戦いのあと、新政府の軍が東へ向かっています。主家は、新政府に従うか、旧幕府の側で戦うかを決めなければなりません。",
    sides: [["win", "新政府に従うよう主家に説く", "新政府"], ["lose", "旧幕府の側で戦う", "旧幕府方"], ["mid", "主家の決定に従う", "様子を見る"]],
    winText: "戦は、新政府の勝ちで終わりました。旧幕府の側で戦った藩は、領地を削られました。武士という身分そのものが、もうすぐ終わるとも言われています。", sev: "ryo", who: "buke" }
];
function polWho(s, P) {
  if (P.reg && !P.reg.includes(s.region)) return false;
  if (P.who === "buke") return s.st === "bushi";
  if (P.who === "bukeRonin") return s.st === "bushi" || s.st === "ronin";
  if (P.who === "ronin") return s.st === "ronin";
  if (P.who === "edoBuke") return s.st === "bushi" && s.region === "edo";
  if (P.who === "kuge") return s.st === "kuge";
  if (P.who === "ako") return s.st === "bushi" && !!s.flags.ako;
  return s.st === "bushi" || s.st === "kuge";
}
function polChoiceEligible(s) { return s.sex === "m" && s.age >= 15 && (s.st === "bushi" || s.st === "ronin" || isOfficial(s)); }
function polAffected(s) { return s.st === "bushi" || s.st === "kuge" || (s.st === "ronin" && s.sex === "m" && s.age >= 15); }
function polChoice(s, P) {
  return branch(s, "大事件 ― " + P.title, P.lead, P.sides.map(([k, label, desc]) => ({
    label, desc, apply: (st) => { st.flags["pol_" + P.id] = k; if (k !== "mid" && st.st !== "kuge" && P.sev === "death") st.flags["polWar_" + P.id] = 1; if (P.id === "ako") { st.st = "ronin"; st.flags.akoRonin = 1; } return [k === "mid" ? "どちらにも与せず、成り行きを見守ることにしました。" : label.replace(/る$/, "ることにしました。")]; }
  })), P.src);
}
function polAuto(s, P) {
  if (P.id === "ako") { s.flags["pol_ako"] = "mid"; s.flags["polAuto_ako"] = 1; return; }
  const r = R(), winP = 0.35 + s.en / 250;
  const lose = P.sides.some(x => x[0] === "lose");
  const k = r < winP ? "win" : (lose && r < winP + 0.25 ? "lose" : "mid");
  s.flags["pol_" + P.id] = P.sides.some(x => x[0] === k) ? k : "mid"; s.flags["polAuto_" + P.id] = 1;
}
function loseRyo(s, why) {
  s.flags.ryoLost = (s.flags.ryoLost || 0) + 1; s.flags.lostWhy = why;
  s.wealth *= 0.5; adj(s, { en: -12 });
  log(s, why + "で負けた側についたため、家禄の多くを取り上げられました。", "bad");
}
function polResolve(s, P) {
  const k = s.flags["pol_" + P.id];
  if (!k || s.flags["polDone_" + P.id]) return;
  s.flags["polDone_" + P.id] = 1;
  const auto = s.flags["polAuto_" + P.id];
  const who = auto ? (s.sex === "f" ? (s.married && s.spouseAlive ? "夫の家" : "実家") : "家") : "あなた";
  log(s, P.winText, "hist", P.src);
  if (P.id === "ako") {
    if (k === "lose" && !auto) { s.forceDeath = { cause: "切腹（赤穂浪士として）", desc: "主君の仇を討ったあと、お預けの大名屋敷で、作法どおりに腹を切りました。" }; return; }
    log(s, "あなたは、盟約に加わりませんでした。世間は討ち入った浪士たちを褒めそやし、加わらなかった者を悪しざまに言いました。あなたは生きています。", "n"); return;
  }
  if (k === "win") {
    adj(s, { en: auto ? 4 : 10 });
    if (!auto && s.st === "bushi" && R() < 0.5) { adj(s, { w: 3 * sc(s) }); log(s, "勝った側についた働きで、加増を受けました。" + gainRp(s, 6), "good"); }
    else log(s, who + "は勝った側でした。周りの態度が、少し丁寧になりました。" + (auto ? "" : gainRp(s, 3)), "good");
  } else if (k === "mid") {
    adj(s, { en: -1 });
    log(s, who + "はどちらにも与しませんでした。嵐は頭の上を通り過ぎていきました。", "n");
  } else {
    if (auto) { adj(s, { en: -6 }); log(s, who + "は負けた側でした。後ろ盾を失い、肩身の狭い思いをしています。", "bad"); return; }
    if (s.st === "ronin") { log(s, "負けた側の浪人として、探される身になりました。", "bad"); addRisk(s, P.id === "osaka" ? 0.5 : 0.6, P.title + "の残党として", "かくまってくれた寺の門は、翌朝には閉ざされていました。"); return; }
    if (R() < 0.45) { adj(s, { en: -8 }); log(s, "負けた側でしたが、咎めは免れました。ただし、これからは肩身が狭くなります。", "bad"); return; }
    if (isNoble(s) || P.sev === "dismiss") { s.flags.shutsushiStop = 3; adj(s, { en: -10 }); log(s, "負けた側に近かったとして、しばらく役を外され、謹慎を命じられました。", "bad"); return; }
    if (P.sev === "death" && R() < 0.35) { log(s, "負けた側の者として、咎めを受けることになりました。", "bad"); addRisk(s, 0.5, P.title + "の咎めで", "評定の結果は、切腹でした。"); if (R() < 0.5) return; }
    if (R() < 0.3) { s.st = "ronin"; s.flags.kaieki = 1; log(s, "家は取り潰され、浪人になりました。", "bad"); return; }
    loseRyo(s, P.title);
  }
}

/* ---------------- 疫病 ---------------- */
function hpMult(s) { return clamp(1.6 - s.hp / 80, 0.45, 1.8); }
function epidemic(s, kind) {
  const hm = hpMult(s);
  if (kind === "hoso") {
    if (s.flags.abata || s.flags.vax) { log(s, "一度かかった者は、二度はかからないようです。", "n"); return; }
    if (R() >= 0.5) { log(s, "幸い、うつりませんでした。", "n"); return; }
    const pd = clamp(0.25 * hm * (s.age < 10 ? 1.25 : 1), 0.06, 0.5);
    if (R() < pd) { s.forceDeath = { cause: "疱瘡（天然痘）", desc: "高い熱と全身の発疹。誰もが一度はかかる病でした。" }; return; }
    s.flags.abata = 1; adj(s, { hp: -10 });
    log(s, "疱瘡にかかりましたが、生き延びました。顔にあばたが残りました。この時代、あばたのある顔は珍しくありません。", "bad", "Wikipedia「天然痘」（江戸時代には定着し、誰もがかかる病気となった。治っても瘢痕〈あばた〉を残した）");
  } else if (kind === "hashika") {
    if (s.flags.hashika) { log(s, "麻疹には、前にもうかかっていました。今度は、うつりませんでした。", "n"); return; }
    if (R() >= 0.6) { log(s, "幸い、うつりませんでした。", "n"); return; }
    const pd = clamp(0.08 * hm * (s.age >= 15 ? 1.3 : 1) * (isCity(s) ? 1.4 : 1), 0.02, 0.25);
    if (R() < pd) { s.forceDeath = { cause: "麻疹（はしか）", desc: "熱が引かないまま、咳が胸に入りました。" }; return; }
    s.flags.hashika = 1; adj(s, { hp: -7 });
    log(s, "麻疹にかかりましたが、なんとか治りました。", "bad");
  } else if (kind === "korori") {
    const pd = clamp(0.05 * hm * (isCity(s) ? 1.6 : 1), 0.015, 0.18);
    if (R() < pd) { s.forceDeath = { cause: "コロリ（コレラ）", desc: "朝は元気でした。夕方には、もう動けませんでした。" }; return; }
    adj(s, { hp: -4 });
  } else {
    const pd = clamp(0.03 * hm, 0.01, 0.12);
    if (R() < pd) { s.forceDeath = { cause: "流行り病", desc: "名前もつかない病でした。" }; return; }
    adj(s, { hp: -6 });
  }
}

/* ---------------- 地域の大事件と、庶民の決断 ---------------- */
function regionBranch(s) {
  const y = s.year, r = s.region, f = s.flags, m = s.sex === "m";
  const common = ["hyakusho", "gyomin", "chonin", "shokunin", "mushuku", "kawata", "geino", "ronin"].includes(s.st);
  // 島原の乱（1637）
  if (y === 1637 && kuniIs(s, "肥前", "肥後") && ["hyakusho", "gyomin"].includes(s.st) && !f.rb1637) {
    f.rb1637 = 1;
    return branch(s, "人生の分岐点 ― 島原の乱", "島原と天草の村々が、一揆を起こしました。年貢は、払える額をとうに越えています。原城に籠もるという者たちが、あなたも来いと言っています。", [
      { label: "一揆に加わり、原城に籠もる", desc: "とても危険", apply: (st) => { st.flags.shimabara = 1; addRisk(st, 0.75, "島原の乱で", "原城が落ちた日、城の中にいた者は、ほとんど生き残りませんでした。"); return ["一揆に加わり、原城に籠もりました。"]; } },
      { label: "村を離れ、親類を頼って逃げる", desc: "財↓↓ 縁↓", apply: (st) => { st.wealth *= 0.3; adj(st, { en: -3 }); return ["村を離れ、遠くの親類を頼りました。翌年、原城が落ちたと聞きました。"]; } },
      { label: "村にとどまる", desc: "何も起きない。たぶん", apply: (st) => { adj(st, { hp: -4 }); return ["村にとどまりました。誰もいなくなった家が、日ごとに増えていきました。"]; } }
    ], "Wikipedia「島原の乱」（領民の生活が成り立たないほどの年貢。一揆軍は原城に籠城し、全滅した）");
  }
  // 明暦の大火（1657）
  if (y === 1657 && r === "edo" && !f.rb1657 && s.age >= 6) {
    f.rb1657 = 1;
    return branch(s, "人生の分岐点 ― 明暦の大火", "正月、本郷の方から上がった火が、強い風にあおられて、こちらへ迫っています。家財をまとめる暇は、あまりありません。", [
      { label: "家財を車に積んで逃げる", desc: "財は残るかも。道が詰まる", apply: (st) => { yake(st, "明暦の大火"); if (R() < 0.5) { addRisk(st, 0.12, "明暦の大火", "家財を積んだ車で、橋のたもとが塞がっていました。"); return ["家財を車に積んで逃げました。どの道も、同じことを考えた人の車で塞がっていました。"]; } st.wealth *= 0.7; return ["家財を車に積んで逃げ、なんとか逃げ延びました。"]; } },
      { label: "何も持たずに、風上へ逃げる", desc: "財↓↓ 命は助かりやすい", apply: (st) => { yake(st, "明暦の大火"); st.wealth *= 0.3; addRisk(st, 0.02, "明暦の大火", "風向きが、途中で変わりました。"); return ["何も持たずに逃げました。振り返ると、家のあったあたりが真っ赤でした。"]; } }
    ], "Wikipedia「明暦の大火」（江戸の大半を焼き、死者3万〜10万）");
  }
  // 宝永の大噴火（1707）
  if (y === 1707 && kuniIs(s, "駿河", "相模") && s.st === "hyakusho" && !f.rb1707) {
    f.rb1707 = 1;
    return branch(s, "人生の分岐点 ― 富士の焼け砂", "富士山が火を噴き、村の田畑は焼け砂に埋まりました。用水も埋まり、今年は何も作れそうにありません。", [
      { label: "村に残って、砂を除く", desc: "体↓↓ 村が残る", apply: (st) => { adj(st, { hp: -10, en: 3 }); addRisk(st, 0.04, "飢え（宝永の砂降り）", "砂の下の土は、まだ遠くにありました。"); return ["村に残り、毎日、焼け砂を掘っては捨てました。砂を捨てる場所も、砂でした。"]; } },
      { label: "江戸へ出稼ぎに出る", desc: "財↑ 村を離れる", apply: (st) => { st.st = "chonin"; st.region = "edo"; st.flags.joka = 0; st.flags.kyoEver = 1; adj(st, { en: -2 }); return ["江戸へ出稼ぎに出ました。江戸にも、灰は降っていました。"]; } }
    ], "Wikipedia「宝永大噴火」（田畑は焼け砂に覆われ耕作不能になり、用水路も埋まった。小田原藩領などで甚大な被害）");
  }
  // 江戸の打ちこわし（1733・1787）
  if ((y === 1733 || y === 1787) && ["edo", "kamigata"].includes(r) && common && s.age >= 15 && !f["rb" + y] && (s.wealth < 3 || ["tanagari", "tema"].includes(tierId(s)))) {
    f["rb" + y] = 1;
    return branch(s, "人生の分岐点 ― 打ちこわし", "米の値が、また上がりました。長屋の者たちが、米を買い占めているという米屋に押しかけると言っています。", [
      { label: "打ちこわしに加わる", desc: "縁↑ 捕まれば重い罰", apply: (st) => { st.flags.uchikowashi = 1; adj(st, { en: 3, toku: -1 }); if (R() < 0.15) { addRisk(st, 0.12, "打ちこわしの咎めで", "名前を書き留められていました。"); return ["打ちこわしに加わり、米屋の蔵の戸を壊しました。数日して、役人が長屋に来ました。"]; } st.wealth += 0.5; return ["打ちこわしに加わり、米屋の蔵の戸と帳場を壊しました。品物は盗るな、と頭分の男が何度も怒鳴っていました。"]; } },
      { label: "長屋にこもる", desc: "何も起きない", apply: (st) => { adj(st, { en: -1 }); return ["長屋にこもって、通り過ぎる人の声を聞いていました。"]; } }
    ], "Wikipedia「打ちこわし」（民衆が米屋や質屋・酒屋などを襲い家屋を破壊する暴動。1733年に江戸で初めて発生。正当性が地域社会で認められた場合、役人が結果を容認することもあった。正当な制裁であることを示すため、略奪や放火を戒めた事例も多い）");
  }
  // 天明・天保の飢饉（奥羽）
  if ((y === 1784 || y === 1836) && r === "tohoku" && ["hyakusho", "gyomin", "kawata"].includes(s.st) && s.wealth < 4 && !f["rb" + y]) {
    f["rb" + y] = 1;
    return branch(s, "人生の分岐点 ― 飢饉の冬", "冬が来る前に、村の蓄えは尽きました。城下へ行けば、お救いの粥が出るという噂です。", [
      { label: "城下へ出て、お救いの粥を待つ", desc: "噂を信じる", apply: (st) => { st.flags.joka = 1; adj(st, { en: -2 }); addRisk(st, 0.1, "飢え（" + (st.year < 1800 ? "天明" : "天保") + "の大飢饉）", "粥の列は、城下の外まで続いていました。"); return ["城下へ向かいました。城下には、同じ噂を信じた人が、何千人もいました。"]; } },
      { label: "村に残って、草の根を掘る", desc: "体↓", apply: (st) => { adj(st, { hp: -8 }); addRisk(st, 0.08, "飢え（" + (st.year < 1800 ? "天明" : "天保") + "の大飢饉）", "最後に食べたのは、藁を砕いて煮たものでした。"); return ["村に残り、雪の下の草の根を掘りました。"]; } },
      { label: "村を捨てて、江戸へ向かう", desc: "無宿になる", apply: (st) => becomeMushuku(st, "村を捨てて、江戸へ向かいました。人別帳からは、あなたの名が外されました。") }
    ], "Wikipedia「天明の大飢饉」／「天保の大飢饉」（貧しい百姓が多く餓死した）");
  }
  // 浅間山の噴火（1783）
  if (y === 1783 && kuniIs(s, "上野", "信濃") && s.st === "hyakusho" && !f.rb1783) {
    f.rb1783 = 1;
    return branch(s, "人生の分岐点 ― 浅間山", "四月から火を噴き始めていた浅間山が、七月になって大きく噴き上がりました。昼でも暗く、灰が降り続いています。", [
      { label: "高い所へ逃げる", desc: "家は残らないかも", apply: (st) => { st.wealth *= 0.5; return ["家を置いて、村の上の高い所へ逃げました。下の村が泥に呑まれていくのを、見ていました。"]; } },
      { label: "家を守って村に残る", desc: "とても危険", apply: (st) => { addRisk(st, kuniIs(st, "上野") ? 0.2 : 0.04, "浅間山の噴火で", "山崩れは、音より先に来ました。"); return ["家を守って村に残りました。"]; } }
    ], "Wikipedia「浅間山」（天明3年4月9日に活動を再開し、ひと月ごとに噴火。7月の天明大噴火で、大規模な土石なだれが鎌原村などを壊滅させた）");
  }
  // 天保騒動（甲斐 1836）
  if (y === 1836 && kuniIs(s, "甲斐") && s.st === "hyakusho" && s.sex === "m" && s.age >= 15 && !f.rb1836) {
    f.rb1836 = 1;
    return chIkki(s, "天保騒動", "郡内の百姓たちが、米を買い占めた商人を打ちこわしに行くと言っています。一揆は国じゅうに広がりそうです。", "Wikipedia「天保騒動」（天保7年＝1836年8月、甲斐国郡内から一国規模に広がった）");
  }
  // 大塩平八郎の乱（1837）
  if (y === 1837 && r === "kamigata" && common && s.age >= 15 && !f.rb1837) {
    f.rb1837 = 1;
    return branch(s, "人生の分岐点 ― 救民の旗", "天満の大塩平八郎さまが、「救民」の旗を掲げて兵を挙げたそうです。豪商に天誅を加え、飢えた者を救うと言っています。", [
      { label: "大塩さまの列に加わる", desc: "米が手に入るかも。捕まれば重い罪", apply: (st) => { st.flags.oshio = 1; addRisk(st, 0.15, "大塩の乱に加わった咎で", "大塩勢に加わった者の詮議は、何か月も続きました。"); return ["大塩さまの列に加わりました。列は、町を焼く火のほうへ進んでいきました。"]; } },
      { label: "火を避けて逃げる", desc: "財↓", apply: (st) => { st.wealth *= 0.7; return ["火を避けて逃げました。大坂の五分の一が焼けました。焼けたのは、豪商の店だけではありませんでした。"]; } }
    ], "Wikipedia「大塩平八郎の乱」（「豪商らに対して天誅を加えるべし」と檄文を回した。「救民」の旗を掲げ、近郷の農民や大坂町民を加えて300人ほどになった。大坂市中の5分の1が焼失）");
  }
  // 安政江戸地震（1855）
  if (y === 1855 && r === "edo" && s.age >= 10 && !f.rb1855) {
    f.rb1855 = 1;
    return branch(s, "人生の分岐点 ― 安政の大地震", "十月の夜、突然、家が大きく揺れて傾きました。隣の家から火の手が上がっています。", [
      { label: "すぐに外へ飛び出す", desc: "財↓", apply: (st) => { st.wealth *= 0.6; addRisk(st, 0.03, "安政江戸地震", "外へ出たところへ、向かいの家の瓦が落ちてきました。"); return ["すぐに外へ飛び出しました。"]; } },
      { label: "家の者を探しに戻る", desc: "縁↑ 危険", apply: (st) => { adj(st, { en: 3 }); addRisk(st, 0.08, "安政江戸地震", "梁の下から、火の手が見えました。"); return ["家の者を探しに戻りました。"]; } }
    ], "Wikipedia「安政の大地震」（1855年の安政江戸地震。潰れた家が多く、各所から出火した）");
  }
  // おかげ参り（1705・1771・1830）
  if ([1705, 1771, 1830].includes(y) && !["mushuku", "yujo", "so", "bushi", "kuge"].includes(s.st) && s.age >= 12 && !f["rb" + y] && R() < 0.5) {
    f["rb" + y] = 1;
    return branch(s, "人生の分岐点 ― おかげ参り", "伊勢へ参る人の群れが、街道を埋めています。親や主人に断らずに家を抜け出して加わる者も多く、沿道の人々が施しをしているそうです。", [
      { label: "抜け参りで、伊勢へ向かう", desc: "徳↑↑ 縁↑ 道中は危うい", apply: (st) => { st.flags.okage = 1; st.flags.ise = 1; adj(st, { toku: 6, en: 3, hp: -3 }); addRisk(st, 0.01, "おかげ参りの道中で", "人の群れの中で、倒れました。"); return ["誰にも断らずに家を抜け出し、伊勢へ向かいました。沿道の施しで、腹は減りませんでした。帰ったら、少し叱られました。"]; } },
      { label: "見送る", desc: "何も起きない", apply: () => ["街道を行く人の群れを見送りました。"] }
    ], "Wikipedia「おかげ参り」（約60年周期に数百万人規模で起きた伊勢神宮への集団参詣。奉公人が主人に、子が親に無断で参詣した。沿道で参宮者への施行が行われた。宝永2年＝1705年は330〜370万人。明和8年＝1771年、文政13年＝1830年）／「伊勢参り」（抜け参り）");
  }
  // ええじゃないか（1867）
  if (y === 1867 && ["tokai", "kinai", "kamigata", "saigoku"].includes(r) && !["so", "yujo"].includes(s.st) && s.age >= 10 && !f.rb1867) {
    f.rb1867 = 1;
    return branch(s, "人生の分岐点 ― ええじゃないか", "近所の家の屋根に、神社のお札が降ってきたそうです。町じゅうの者が仮装して、「ええじゃないか」と囃しながら踊り歩いています。", [
      { label: "仮装して踊りの列に加わる", desc: "縁↑↑ 仕事は休み", apply: (st) => { st.flags.eejanaika = 1; adj(st, { en: 5, w: -0.2 * sc(st) }); return ["仮装して、踊りの列に加わりました。なぜ踊っているのかは、誰も知りません。ええじゃないか。"]; } },
      { label: "戸を閉めて、仕事を続ける", desc: "何も起きない", apply: (st) => { adj(st, { en: -1 }); return ["戸を閉めて、仕事を続けました。戸の外を、何日も踊りの列が通り過ぎていきました。"]; } }
    ], "Wikipedia「ええじゃないか」（慶応3年＝1867年8〜12月。天から御札が降るという話が広まり、民衆が仮装して「ええじゃないか」と連呼し集団で練り歩いた）");
  }
  return null;
}
// 百姓一揆（越訴・強訴）
function chIkki(s, name, lead, src) {
  return branch(s, "人生の分岐点 ― " + (name || "百姓一揆"), lead || "年貢の取り立てが厳しくなり、村々の寄合で、代官所へ押しかけて訴えるという話がまとまりつつあります。誰が首謀者か分からないよう、傘の形に輪になって名を書く連判状が回ってきました。", [
    { label: "連判状に名を書き、強訴に加わる", desc: "要求が通るかも。首謀者と見られれば…", apply: (st) => { st.flags.ikki = (st.flags.ikki || 0) + 1; adj(st, { en: 4 }); if (R() < 0.4) { st.flags.guard = 6; return ["連判状に名を書き、大勢で代官所へ押しかけました。年貢の引き下げが、いくらか認められました。"]; } if (R() < 0.25) { addRisk(st, 0.25, "一揆の首謀者として", "見せしめの処罰でした。"); return ["強訴に加わりました。訴えは聞き届けられたものの、首謀者の詮議が始まりました。"]; } return ["強訴に加わりましたが、訴えは退けられました。"]; } },
    { label: "代表の者に、直訴を託す", desc: "縁↑ 自分の身は安全", apply: (st) => { adj(st, { en: 1 }); return ["村の代表の者に、訴えを託しました。決まった筋を飛ばして上の役所に訴え出る越訴は違法とされ、訴え出た者が罰せられることもあります。"]; } },
    { label: "加わらない", desc: "村の中で肩身が狭くなる", apply: (st) => { adj(st, { en: -3 }); return ["加わりませんでした。寄合で、誰もあなたと目を合わせなくなりました。"]; } }
  ], src || "Wikipedia「百姓一揆」（形態として逃散・越訴・強訴・打ちこわし。1770〜1829年の60年間に800件超、1830〜71年の42年間に1000件超）／「傘連判状」（放射状に署名するため筆頭者が判別できない）／「越訴」（近世には正規の手続きを踏まない訴えを違法として禁じた）");
}

/* ---------------- 毎年のランダムイベント ---------------- */
const farm = (s) => ["hyakusho", "kawata"].includes(s.st) && !isCity(s) && !s.flags.joka;
const vill = (s) => s.st === "hyakusho" && !isCity(s);
const town = (s) => isCity(s) || !!s.flags.joka;
const edoTown = (s) => s.region === "edo" && s.age >= 6;
const kami = (s) => s.region === "kamigata" && s.age >= 6;
const hin = (s) => s.st === "kawata" && (s.flags.kawaKind || tierId(s)) === "hinin";
const kawa = (s) => s.st === "kawata" && !hin(s);
const EVENTS = [
  // ---- 宗旨と寺社の暮らし（立身の功が積もる） ----
  { p: 0.05, when: (s) => s.st === "so" && s.sex === "m" && s.age >= 15, src: "Wikipedia「寺請制度」（寺請証文でキリシタンでないことを寺院に証明させた）", fx: (s) => log(s, pick(["宗門改の季節です。檀家の家々の人別を帳面と突き合わせ、寺請の判を押しました。今年生まれた子の名を、一つずつ書き足しました。", "檀家の葬式を務めました。戒名の位を決める相談が、葬式より長くかかりました。"]) + gainRp(s, 2), "n") },
  { p: 0.04, when: (s) => s.st === "so" && (s.flags.sect === "zen" || s.flags.sect === "obaku") && s.age >= 15, fx: (s) => { adj(s, { toku: 1, hp: -1 }); log(s, "冬の禅堂で、七日のあいだ坐り続けました。足の感覚がなくなったのは、三日目でした。" + gainRp(s, 2), "n"); } },
  { p: 0.04, when: (s) => s.st === "so" && s.flags.sect === "nichiren" && s.age >= 15, fx: (s) => log(s, "檀家の講で、題目を唱えました。太鼓の音が、隣の寺まで届いていたそうです。" + gainRp(s, 2), "n") },
  { p: 0.04, when: (s) => s.st === "so" && s.sex === "f" && s.age >= 15, fx: (s) => log(s, pick(["村の女たちが、亡くした子の供養を頼みに来ました。", "庵の庭の草を、朝のうちに抜きました。抜いても抜いても生えます。"]) + gainRp(s, 1.5), "n") },
  { p: 0.05, when: (s) => s.st === "shinshoku" && s.age >= 15 && (s.flags.shinKind || tierId(s)) === "shake", fx: (s) => log(s, pick(["秋祭りで祝詞を上げました。氏子たちは、祝詞より神輿の順番のほうを気にしていました。", "村の新しい井戸に、お祓いを頼まれました。"]) + gainRp(s, 2), "n") },
  { p: 0.05, when: (s) => s.st === "shinshoku" && s.age >= 15 && (s.flags.shinKind || tierId(s)) === "monto", src: "Wikipedia「報恩講」（浄土真宗の宗祖親鸞の祥月命日の前後に営まれる法要）／「正信偈」", fx: (s) => log(s, pick(["報恩講の支度で、門徒の家々から米と野菜が届きました。", "檀家の法事で、正信偈をあげました。子どもたちが、後ろで節回しをまねしていました。"]) + gainRp(s, 2), "n") },
  { p: 0.05, when: (s) => s.st === "shinshoku" && s.age >= 15 && (s.flags.shinKind || tierId(s)) === "oshi", src: "Wikipedia「御師」／「伊勢暦」（伊勢の御師が年末に御神札とともに伊勢暦を配った）", fx: (s) => log(s, pick(["遠い国の講元の家に泊まり、お札と暦を配りました。来年の参宮の客を、十人ほど約束してもらいました。", "参宮の客の一行を座敷に迎え、祈祷と膳でもてなしました。客は、膳のほうを喜んでいました。"]) + gainRp(s, 2), "n") },
  { p: 0.04, when: (s) => s.st === "kuge" && s.age >= 15, src: "Wikipedia「禁中並公家諸法度」（天子が第一に身に付けるべきは学問とした）", fx: (s) => log(s, pick(["御所の和歌の会に連なりました。", "儀式の装束を整えるのに、夜明け前から起きました。家禄は少ないのに、装束の決まりは多いのです。"]) + gainRp(s, 2), "n") },
  // ---- 村と田 ----
  { p: 0.11, tag: "good_harvest", block: ["famine", "bad_harvest", "flood", "disaster"], when: farm, fx: (s) => { adj(s, { w: 0.9 * sc(s) }); const t = pick(["豊作でした。増えた分は、だいたい年貢で消えました。", "豊作でした。去年の借りを、利息ごと返せました。", "豊作でした。米の値が下がりました。"]); log(s, t, /返せました/.test(t) ? "good" : "n"); } }, // 皮肉の効いた豊作は、よい出来事に数えない
  { p: 0.05, tag: "bad_harvest", block: ["good_harvest", "flood"], when: farm, fx: (s) => { adj(s, { w: -1.2 * sc(s), hp: -4 }); log(s, "日照りでした。鎮守の社で、村じゅうで雨乞いをしました。雨は、祭りの翌月に降りました。", "bad"); } },
  { p: 0.05, tag: "bad_harvest", block: ["good_harvest"], when: farm, fx: (s) => { adj(s, { w: -1.2 * sc(s), hp: -4 }); log(s, pick(["長雨で稲が腐りました。", "冷たい夏で、稲穂が実りませんでした。", "稲に虫がつき、一晩で葉が枯れました。"]), "bad"); } },
  { p: 0.03, when: (s) => vill(s) && s.age >= 6, src: "Wikipedia「虫送り」（農作物の害虫を駆除・駆逐し豊作を祈る呪術的行事。斎藤実盛の怨霊が害虫と化したとされた）", fx: (s) => log(s, "村じゅうで虫送りをしました。藁の人形を担ぎ、松明を掲げて、田のあいだを村はずれまで練り歩きます。人形は、昔の侍の実盛さまだそうです。虫には、たぶん伝わっています。", "n") },
  { p: 0.045, when: (s) => vill(s) && s.age >= 18 && !(s.flags.guard > 0), src: "Wikipedia「年貢」（検地帳に登録された本百姓が年貢を負担した。毎年の検見法から、のちに定免法へ）", fx: (s) => { adj(s, { w: -0.6 * sc(s) }); log(s, s.year < 1720 ? pick(["代官所の役人が、稲の出来を見に来ました（検見）。一番よく実った田の前で、長く立ち止まっていました。", "検見の役人を、名主の家でもてなしました。もてなしの膳の費えも、村の入用です。"]) : pick(["今年の年貢の割付状が、名主の家に届きました。数字は去年と同じです。去年より米は少ないのですが。", "年貢を納めに、村の衆と米俵を運びました。俵の目方を量る役人の目が、俵の中身より厳しかったです。"]), "bad"); } },
  { p: 0.04, when: (s) => vill(s) && s.sex === "m" && s.age >= 17 && s.age < 60 && ["tokai", "kanto", "kinai"].includes(s.region), src: "Wikipedia「助郷」（宿場の人馬を補うため、周辺の村に課した夫役。遠方にも広がり、早朝から夜間に及んだ。人馬を出せなければ金銭で代納した）", fx: (s) => { adj(s, { hp: -4, w: -0.2 }); log(s, "宿場の助郷に駆り出されました。大名行列の荷を担いで、隣の宿場まで。田植えの最中でした。", "bad"); } },
  { p: 0.03, when: (s) => vill(s) && s.age >= 15, fx: (s) => { adj(s, { en: 1 }); log(s, pick(["隣の村と、入会の山の草刈り場の境で揉めました。境の石が、夜のうちに動いていたそうです。", "日照りの年の用水の順番で、上の村と揉めました。寄合が夜中まで続きました。"]), "n"); } },
  { p: 0.035, tag: "flood", block: ["good_harvest"], when: (s) => !isCity(s) && s.age >= 3, fx: (s) => { adj(s, { w: -0.6 * sc(s) }); log(s, s.st === "gyomin" ? "高潮で、浜の小屋と干していた網が流されました。" : "大雨で川があふれ、田畑が流されました。", "bad"); addRisk(s, 0.008, "洪水", "濁流は、夜に来ました。"); } },
  { p: 0.035, when: (s) => !isCity(s) && s.st !== "gyomin" && s.age >= 6, fx: (s) => { adj(s, { w: -0.3 * sc(s) }); log(s, pick(["猪が畑を荒らしました。", "鹿が稲穂を食べていきました。猟師に頼むと、礼金がかかります。"]), "bad"); } },
  { p: 0.03, when: (s) => vill(s) && s.age >= 15 && s.year >= 1665, src: "Wikipedia「宗門人別改帳」（改帳には家族単位の氏名と年齢、檀徒として属する寺院名などが記載された）", fx: (s) => log(s, "宗門改の日、家族そろって名主の家に呼ばれ、帳面の名と顔を一人ずつ確かめられました。去年生まれた子も、ちゃんと載っていました。", "n") },
  { p: 0.03, when: (s) => vill(s) && s.age >= 15, src: "Wikipedia「五人組 (日本史)」（連帯責任・相互監視・相互扶助の単位。町村ごとに遵守する法令と、組ごとの人別・連判を記した五人組帳が作られた）", fx: (s) => { adj(s, { en: 1 }); log(s, pick(["五人組の家が年貢を納めきれず、残りを組の家々で少しずつ出し合いました。来年は、あなたの家かもしれません。", "名主の家で、五人組帳に書かれた守るべき御法度が読み上げられました。毎年同じことが書いてあります。"]), "n"); } },
  { p: 0.025, when: (s) => vill(s) && s.age >= 10, src: "Wikipedia「庚申待」（庚申の日に神仏を祀って徹夜する行事。村単位の講で行われることが多い）", fx: (s) => { adj(s, { en: 1, hp: -0.5 }); log(s, "庚申の夜、講の家に集まって、夜通し起きていました。眠ると、体の中の虫が天に悪事を告げに行くそうです。告げられて困ることは、皆それぞれにあるようでした。", "n"); } },
  { p: 0.03, when: (s) => vill(s) && s.age >= 6, fx: (s) => { adj(s, { en: 1 }); log(s, "秋祭りでした。村芝居がかかり、子どもたちは一番前の筵を取り合いました。", "good"); } },
  { p: 0.02, when: (s) => !isCity(s) && s.age >= 10, fx: (s) => log(s, "狐が人に化けたという話を、隣の家の者がしていました。化かされたのは、だいたい酒を飲んだ帰りです。", "n") },
  // ---- 町（江戸・上方・城下） ----
  { p: 0.05, when: (s) => isCity(s) && s.age >= 3, fx: (s) => { const big = R() < 0.25; adj(s, { w: (big ? -0.6 : -0.1) * sc(s) }); if (big) yake(s); log(s, big ? "近くの町から火が出て、長屋が焼けました。焼け跡に、もう新しい柱が立ち始めています。江戸の大工は、火事のあとが書き入れどきです。" : "夜中に半鐘が鳴りました。火は、二つ先の町で消し止められました。", big ? "bad" : "n"); if (big) addRisk(s, 0.006, "火事", "風下の路地は、袋小路でした。"); } },
  { p: 0.03, when: (s) => s.region === "edo" && s.age >= 6 && s.year >= 1720, src: "Wikipedia「享保の改革」（江戸町火消いろは組）", fx: (s) => log(s, "火事場で、町火消の纏が屋根の上に上がるのを見ました。纏持ちは、火の粉の中でも纏を降ろしません。", "n") },
  { p: 0.035, when: (s) => isCity(s) && s.age >= 6, src: "Wikipedia「長屋」（共同の井戸は神田上水などの水道の取水口で、水が溜まるのを待つあいだの世間話から「井戸端会議」の語が生まれた）", fx: (s) => { adj(s, { en: 1 }); log(s, pick(["長屋の井戸で、水が溜まるのを待つあいだに、隣のおかみさんから町じゅうの噂を聞きました。半分は、あなたのことでした。", "大家が店賃を集めに来ました。払えない家の言い訳を、大家は全部覚えています。"]), "n"); } },
  { p: 0.03, when: (s) => isCity(s) && s.age >= 6, src: "Wikipedia「銭湯」（場内は暗かった。1791年の男女入込禁止令などで混浴が禁じられたが、必ずしも守られなかった）", fx: (s) => { adj(s, { hp: 1 }); log(s, s.year >= 1791 ? "湯屋へ行きました。男女が一緒に湯に入るのはお触れで禁じられたはずですが、守られているかどうかは、湯気でよく見えません。" : "湯屋へ行きました。中は暗くて、湯気で誰が誰だか分かりません。", "n"); } },
  { p: 0.025, when: (s) => isCity(s) && s.age >= 10, src: "Wikipedia「自身番」（江戸や大坂などの町人地に設けられた番所。町人によって運営された）", fx: (s) => { adj(s, { en: 1 }); log(s, "町内の自身番の当番に出ました。夜回りで拍子木を打ちながら「火の用心」と声を張りました。", "n"); } },
  { p: 0.025, when: (s) => isCity(s) && s.age >= 10, src: "Wikipedia「瓦版」（読売は編笠をかぶって顔が分からないように売った）", fx: (s) => log(s, pick(["編笠をかぶった読売が、心中の瓦版を売りに来ました。読み上げる声のほうが、紙より面白かったです。", "瓦版で、遠い国の大地震の話を読みました。絵のほうが、文より大きく描いてありました。"]), "n") },
  { p: 0.025, when: (s) => s.region === "edo" && s.age >= 15 && s.year >= 1657, src: "Wikipedia「屋台」（明暦の大火以降、江戸では外食の需要が高まり、煮売り・焼売りなどの店が増えた）", fx: (s) => { adj(s, { w: -0.05, hp: 0.5 }); log(s, "仕事帰りに、屋台で一杯ひっかけました。江戸は一人者の多い町で、外で食べる店が多いのです。", "n"); } },
  { p: 0.02, when: (s) => s.region === "edo" && s.age >= 10, src: "Wikipedia「天下祭」（神田明神の神田祭と、山王権現の山王祭）", fx: (s) => { adj(s, { en: 2 }); log(s, (R() < 0.5 ? "神田祭" : "山王祭") + "の山車が、町を練り歩きました。江戸じゅうが、仕事を放り出しているように見えました。", "good"); } },
  { p: 0.02, when: (s) => s.region === "edo" && s.age >= 10 && s.year >= 1768, src: "Wikipedia「勧進相撲」（1768年に本所回向院で最初の大規模な興行が行われ、以後同所で開かれた）", fx: (s) => { adj(s, { en: 1, w: -0.05 }); log(s, "回向院の勧進相撲を見に行きました。大きな男が二人、ぶつかって、一瞬で終わりました。見物の喧嘩のほうが長く続きました。", "good"); } },
  { p: 0.02, when: (s) => isCity(s) && s.age >= 12 && s.year >= 1765, src: "Wikipedia「錦絵」（版元・絵師・彫師・摺師の分業による多色摺の木版画）", fx: (s) => { adj(s, { w: -0.05 }); log(s, "役者の錦絵を一枚買いました。壁に貼ると、長屋が少し明るくなりました。", "n"); } },
  { p: 0.02, when: (s) => isCity(s) && s.age >= 12 && s.year >= 1750, src: "Wikipedia「寄席」（講談・落語・義太夫などを見せる興行小屋。始まりは18世紀中頃）", fx: (s) => { adj(s, { en: 1, w: -0.05 }); log(s, "寄席で、噺を聞きました。長屋の大家と店子の噺でした。身に覚えがあって、笑えませんでした。", "n"); } },
  { p: 0.02, when: (s) => isCity(s) && s.age >= 15 && s.year >= 1802 && s.sai >= 25, src: "Wikipedia「東海道中膝栗毛」（1802〜1814年に初刷り。十返舎一九）", fx: (s) => log(s, "貸本屋から、弥次さん喜多さんが東海道を旅する滑稽本を借りて読みました。旅に出た気分になりました。家からは一歩も出ていません。", "n") },
  { p: 0.03, when: (s) => isCity(s) && s.age >= 15, fx: (s) => { adj(s, { w: -0.4 }); log(s, "空き巣に入られました。盗られて困るものは、あまりありませんでした。", "bad"); } },
  { p: 0.02, when: (s) => isCity(s) && s.age >= 12, src: "Wikipedia「江戸の火事」（「火事と喧嘩は江戸の花」という言葉が残る）", fx: (s) => { adj(s, { hp: -2 }); log(s, "往来で、酔った者同士の喧嘩に巻き込まれました。火事と喧嘩は江戸の花だそうですが、殴られたのはあなたです。", "bad"); } },
  { p: 0.025, when: (s) => (isCity(s) || s.flags.joka) && s.age >= 15, src: "Wikipedia「大名行列」（一般の民衆は脇に避けて道を譲るだけでよく、時代劇のように「下に、下に」と土下座させるのは限られた行列だった）", fx: (s) => log(s, "大名行列が通りました。先触れが「片寄れ、片寄れ」と言うので、道の端に寄って見送りました。行列の最後のほうの中間は、あくびをしていました。", "n") },
  { p: 0.02, when: (s) => isCity(s) && s.age >= 15 && s.year >= 1729, src: "Wikipedia「石門心学」（石田梅岩が始めた。士農工商は人間の値打ちの差ではなく職分の違いだと説いた）", fx: (s) => { adj(s, { toku: 1, sai: 1 }); log(s, "心学の講釈を聞きに行きました。商人が利を得るのも、武士が禄を受けるのと同じ道だそうです。帰り道、少し背筋が伸びました。", "n"); } },
  { p: 0.02, when: (s) => isCity(s) && s.age >= 15, fx: (s) => log(s, "暮れの大晦日、掛け売りの払いを取りに、あちこちの店の者が長屋を回っていました。払いを待ってもらう口上も、毎年の決まりごとです。", "n") },
  { p: 0.025, when: (s) => isCity(s) && s.age >= 5, src: "Wikipedia「煤払い」（本来、旧暦の12月13日に行われた）", fx: (s) => log(s, "十二月十三日、煤払いをしました。一年分の煤と一緒に、一年分のことも少し掃き出した気になりました。", "n") },
  // ---- 身分ごとの暮らし ----
  { p: 0.05, when: (s) => s.st === "bushi" && s.sex === "m" && s.age >= 18 && !isCity(s) && ["hanshi", "joshi", "kachi"].includes(tierId(s) || "hanshi"), src: "Wikipedia「参勤交代」（諸大名は1年ごとに江戸と領地を往復した）", fx: (s) => { adj(s, { hp: -3, w: -0.3 * sc(s) }); log(s, "殿の参勤交代の供に加わり、江戸まで歩きました。江戸の屋敷の長屋で一年を過ごし、また歩いて帰りました。土産を買う金は、ありませんでした。" + gainRp(s, 2), "n"); } },
  { p: 0.04, when: (s) => s.st === "bushi" && s.sex === "m" && s.age >= 18 && (tierId(s) === "gokenin" || tierId(s) === "kachi" || s.wealth < 0), src: "Wikipedia「御家人」（18世紀以降、多くが窮乏した）／「棄捐令」（当時の公定年利は18%で、借金生活に陥ると返済地獄になりやすかった）", fx: (s) => { adj(s, { w: -0.3 * sc(s) }); log(s, pick(["蔵米を受け取る前に、札差への借金の利息で半分が消えました。", "体面を保つための着物を、質に入れました。登城の日だけ、請け出します。"]), "bad"); } },
  { p: 0.03, when: (s) => s.st === "bushi" && s.sex === "m" && s.age >= 20 && !isCity(s) && s.year >= 1700, src: "Wikipedia「借上 (近世)」（藩が財政難のため家臣の知行や俸禄の一部を借り入れる形で支給を止めた。実際には返済されず、毎年の恒例になって減知と同じになった。本多利明『経世秘策』には、半知〈本来の知行の半分〉以上を借り上げている藩もあると書かれた）", fx: (s) => { if (s.flags.kariage > 0) return; const han = s.year >= 1750 && R() < 0.3; s.flags.kariage = Math.round(rnd(3, 8)); s.flags.kariageR = han ? 0.5 : 0.8; adj(s, { w: -0.3 * sc(s) }); log(s, han ? "藩の台所が火の車で、家臣の禄の半分を借り上げるとのお達しがありました（半知）。期限は書いてありますが、返ってきた話は聞いたことがありません。" : "藩の台所が苦しく、家臣の禄の二割を借り上げるとのお達しがありました。借り上げた分が返ってきた話は、聞いたことがありません。", "bad"); } },
  { p: 0.03, when: (s) => s.st === "bushi" && s.sex === "m" && s.age >= 15, fx: (s) => { adj(s, { hp: 1 }); log(s, "道場で剣術の稽古をしました。相手を打つより、打たれ方を覚えることのほうが多い一年でした。" + gainRp(s, 1), "n"); } },
  { p: 0.025, when: (s) => s.st === "bushi" && s.sex === "m" && s.age >= 20, src: "Wikipedia「切捨御免」（無礼を受けた武士が斬っても処罰されない場合があったが、所定の手続きを踏まなければ違法な辻斬りとして処罰された）", fx: (s) => log(s, "家中の若い者が、町人の無礼に腹を立てて刀に手をかけたと聞きました。届け出の手続きを考えたら、抜く気が失せたそうです。", "n") },
  { p: 0.04, when: (s) => s.st === "ashigaru" && s.age >= 15, fx: (s) => log(s, pick(["城の門の番に立ちました。一日じゅう、門は何事もありませんでした。", "上役の屋敷の普請に駆り出されました。足軽は、何でも頼まれます。"]) + gainRp(s, 1.5), "n") },
  { p: 0.04, when: (s) => s.st === "ronin" && s.age >= 15, src: "Wikipedia「浪人」（苗字帯刀は許されたが、多くは貧しく、借家でその日暮らしだった）", fx: (s) => { log(s, pick(["仕官の口があるという噂を聞いて出かけましたが、すでに決まっていました。", "長屋の子どもに、刀を抜いてみせてとせがまれました。抜くのは、研ぎに出すときくらいです。"]), "n"); } },
  { p: 0.05, when: (s) => s.st === "chonin" && s.age >= 15 && !s.flags.hoko, fx: (s) => { const ok = R() < 0.5; adj(s, { w: (ok ? 0.5 : -0.4) * sc(s) }); log(s, ok ? "盆と暮れの掛け金が、珍しく揃って入りました。" : "掛け売りの払いが、盆にも暮れにも入りませんでした。", ok ? "good" : "bad"); } },
  { p: 0.05, when: (s) => s.st === "chonin" && s.flags.hoko && s.sex === "m" && s.age >= 10, src: "Wikipedia「丁稚」", fx: (s) => log(s, pick(["朝は誰より早く起き、店の前を掃きました。", "番頭さんに、算盤の珠の弾き方が遅いと叱られました。", "蔵の荷の出し入れで、一日が終わりました。"]) + gainRp(s, 1.5), "n") },
  { p: 0.04, when: (s) => s.st === "chonin" && s.flags.hoko && s.sex === "f" && s.age >= 10, fx: (s) => log(s, pick(["奉公先の台所で、朝から晩まで水を汲みました。", "奥様の着物のほころびを繕いました。針目が細かいと褒められました。"]) + gainRp(s, 1.5), "n") },
  { p: 0.05, when: (s) => s.st === "shokunin" && s.age >= 15, fx: (s) => { const ok = R() < 0.55; adj(s, { w: (ok ? 0.4 : -0.2) }); log(s, ok ? pick(["大きな普請の仕事が入り、ひと月休みなく働きました。", "得意先から、続けて注文が入りました。"]) : "雨が続いて、仕事に出られない日が多い一年でした。", ok ? "good" : "n"); if (ok) gainRp(s, 1); } },
  { p: 0.05, when: (s) => s.st === "gyomin" && s.age >= 15, fx: (s) => { const ok = R() < 0.5; adj(s, { w: (ok ? 0.8 : -0.5) }); log(s, ok ? pick(["鰯の群れが浜に寄り、大漁になりました。浦じゅうで、干鰯をつくりました。", "沖で大きな群れに当たり、舟が沈みそうなほど獲れました。"]) : pick(["不漁の年でした。", "網が破れて、修繕に一月かかりました。"]), ok ? "good" : "bad"); } },
  { p: 0.03, when: (s) => s.st === "gyomin" && s.sex === "m" && s.age >= 15, fx: (s) => { log(s, "沖で急に風が変わり、命からがら浜に戻りました。隣の舟は、戻りませんでした。", "bad"); addRisk(s, 0.02 * (1 - s.sai / 200), "海難", "その日の海は、朝だけ穏やかでした。"); } },
  { p: 0.05, when: (s) => s.st === "geino" && s.age >= 15, fx: (s) => { const ok = R() < 0.5; adj(s, { w: ok ? 0.5 : -0.3 }); log(s, ok ? "興行の客の入りがよく、木戸銭がよく集まりました。" : "雨続きで、興行の客が入りませんでした。", ok ? "good" : "bad"); if (ok) log(s, gainRp(s, 2) || "芸の評判が、少し上がりました。", "n"); } },
  { p: 0.04, when: kawa, src: "Wikipedia「穢多」（江戸時代には斃牛馬の処理と獣皮の加工を担った。皮革関係の仕事は武士の直属職人という位置づけもあり、皮革原料としての斃牛馬の処理は厳しく統制された）", fx: (s) => { adj(s, { w: 0.3 }); log(s, pick(["近くの村で死んだ牛を引き取り、皮をなめしました。", "なめした皮を、城下の注文主に納めました。注文主は、品物を受け取るとき、あなたの顔を見ませんでした。"]) + gainRp(s, 1.5), "n"); } },
  { p: 0.04, when: hin, src: "Wikipedia「非人」（非人小屋ごとに勧進場という持ち場があった。町や村の番人を務める番非人もいた）", fx: (s) => log(s, pick(["持ち場の町の家々を回って、勧進をしました。決まった家は、決まった日に、決まった量を出してくれます。", "町の木戸の番をしました。夜中に通る者の顔を、全部覚えています。"]) + gainRp(s, 1.5), "n") },
  { p: 0.03, when: (s) => s.st === "kawata" && s.age >= 12, fx: (s) => { adj(s, { en: -1 }); log(s, "村の外の祭りを見に行きましたが、外の村の若い衆に追い返されました。", "bad"); } },
  { p: 0.05, when: (s) => s.st === "yujo" && s.age >= 12, src: "Wikipedia「吉原遊廓」（遊女の生活用品・装身具・妹分の禿や新造の養育費などは遊女の自己負担だった）", fx: (s) => { adj(s, { hp: -1 }); log(s, pick(["新しい着物を楼主から借りました。借りは、また年季に書き足されます。", "妹分の禿の着物代も、あなたの借りになりました。", "雨の夜、客の来ない座敷で、三味線の稽古をしました。"]), "n"); } },
  { p: 0.03, when: (s) => s.st === "yujo" && s.age >= 15, src: "Wikipedia「遊女」（性病の罹患率が高かったと見られている）", fx: (s) => { adj(s, { hp: -6 }); log(s, "熱が出て、何日も起き上がれませんでした。廓の中では、珍しいことではありません。", "bad"); } },
  { p: 0.05, when: (s) => s.st === "mushuku" && s.age >= 15, fx: (s) => { const ok = R() < 0.5; adj(s, { w: ok ? 0.3 : -0.2, hp: ok ? 0 : -2 }); log(s, ok ? "普請場の日雇いに、何日か続けて使ってもらえました。" : "日雇いの口がなく、橋の下で寝ました。", ok ? "n" : "bad"); } },
  { p: 0.03, when: (s) => s.st === "mushuku" && s.age >= 15, fx: (s) => { adj(s, { hp: -3 }); log(s, "見回りの役人に追われ、夜通し逃げました。人別帳に名のない者は、どこにも居場所がありません。", "bad"); } },
  // ---- 子ども ----
  { p: 0.05, when: (s) => s.age >= 6 && s.age < 13 && !s.flags.hoko && s.st !== "yujo", src: "Wikipedia「寺子屋」（いろは・読み書き算盤。教材に『庭訓往来』『商売往来』『百姓往来』などの往来物）", fx: (s) => { adj(s, { sai: 1.5 }); log(s, pick(["手習いで、『商売往来』を書き写しました。商いの品の名前ばかり、上手になりました。", "手習いの師匠に、いろはの「ゐ」と「ゑ」が逆だと言われました。", "手習いで、墨を顔につけて帰りました。"]), "n"); } },
  { p: 0.04, when: (s) => s.age >= 4 && s.age < 12, fx: (s) => { adj(s, { hp: 1 }); log(s, pick(["正月、凧を揚げました。糸が切れて、凧は隣の町へ飛んでいきました。", "近所の子と、鬼ごっこをして一日遊びました。", "川で小魚をすくって遊びました。"]), "good"); } },
  { p: 0.02, when: (s) => s.age >= 1 && s.age < 13 && !s.flags.abata && !s.flags.vax, tag: "epidemic", src: "Wikipedia「天然痘」（江戸時代には定着し、誰もがかかる病気となった。治癒後は二度とかかることはないとされる）／「疱瘡神」（疱瘡神は赤色を苦手とするという伝承があり、赤一色で描いた鍾馗の絵をお守りにする風習があった）", fx: (s) => { log(s, "近所で疱瘡が流行り始めました。家の戸口に、疱瘡神よけの、赤一色で描いた鍾馗の絵が貼られました。", "bad"); epidemic(s, "hoso"); } },
  { p: 0.02, when: (s) => s.age >= 1 && s.age < 15 && !s.flags.hashika, tag: "epidemic", src: "Wikipedia「麻疹」（江戸時代には13回の大流行が記録されている）", fx: (s) => { log(s, "麻疹（はしか）が流行っています。", "bad"); epidemic(s, "hashika"); } },
  { p: 0.02, when: (s) => s.age >= 3 && s.age < 10 && isCity(s), fx: (s) => log(s, "祭りの人混みで迷子になりました。泣いていたら、町内の人が自身番へ連れて行き、家まで送ってくれました。", "n") },
  { p: 0.03, when: (s) => s.age >= 6 && s.age < 13 && !isCity(s) && s.sex === "f", fx: (s) => { adj(s, { hp: -1 }); log(s, "弟を背負って、子守をしました。背中で寝られると、重さが倍になります。", "n"); } },
  // ---- 病と体 ----
  { p: 0.015, when: (s) => s.age >= 15, tag: "epidemic", fx: (s) => { log(s, "流行り風邪が、町や村を回っています。", "bad"); epidemic(s, "kaze"); } },
  { p: 0.025, when: (s) => s.age >= 10, fx: (s) => { adj(s, { hp: -4 }); log(s, pick(["傷んだ魚に当たって、三日寝込みました。", "腹を下して、何日も起きられませんでした。"]), "bad"); } },
  { p: 0.02, when: (s) => s.age >= 15 && isCity(s) && s.wealth > 2 && s.year >= 1688, fx: (s) => { adj(s, { hp: -3 }); log(s, "足がむくみ、だるさが抜けません。脚気だと言われました。町で白い米を食べる者に多い病です。", "bad"); }, src: "Wikipedia「脚気」（元禄年間に江戸で白米食の普及とともに流行し、享保年間には大坂・京都にも広がった）" },
  { p: 0.02, when: (s) => s.age >= 40, fx: (s) => { adj(s, { hp: -2 }); log(s, "腰を痛めました。若いころのようには、いきません。", "bad"); } },
  // ---- 天地 ----
  { p: 0.02, when: (s) => s.age >= 6, fx: (s) => { adj(s, { hp: -1 }); log(s, "夜中に地震がありました。皆、外に飛び出しました。", "n"); } },
  { p: 0.02, when: (s) => s.age >= 6 && ["tohoku", "hokuriku"].includes(s.region), fx: (s) => { adj(s, { hp: -2, w: -0.2 }); log(s, "大雪で、ひと月のあいだ村から出られませんでした。", "bad"); } },
  { p: 0.02, when: (s) => s.age >= 6, fx: (s) => { adj(s, { w: -0.3 * sc(s) }); log(s, "大風が吹いて、屋根の板が飛ばされました。", "bad"); } },
  // ---- ささやかなこと ----
  { p: 0.008, when: (s) => s.age >= 15, fx: (s) => { adj(s, { en: 1 }); log(s, "知り合いの家に子が生まれ、名付けの祝いに呼ばれました。", "good"); } },
  { p: 0.015, when: (s) => s.age >= 15 && s.region === "edo" && s.year >= 1700, src: "Wikipedia「初鰹」（その年初めてのカツオの水揚げを初鰹と呼び、珍重した）", fx: (s) => log(s, "初鰹が出回る季節です。値を聞いて、見るだけにしました。", "n") },
  { p: 0.02, when: (s) => s.age >= 20 && s.st !== "yujo", fx: (s) => log(s, "夢に亡くなった人が出てきて、何か言いかけて消えました。何を言いかけたのかは、分かりません。", "n") },
  { p: 0.02, when: (s) => s.age >= 15 && s.flags.inu, fx: (s) => log(s, "居ついた犬が、子を産みました。食べる口が、また増えました。", "n") },
  { p: 0.015, when: (s) => s.age >= 15 && s.st !== "yujo", src: "Wikipedia「六十六部」（法華経を66部写経し、全国66か国の寺社に納経して回る修行者）", fx: (s) => { adj(s, { toku: 1 }); log(s, "旅の六部が来て、経を読んで、米を一握りもらって去っていきました。", "n"); } }
];

/* ---------------- 小さな出来事（選択式） ---------------- */
let KANJIN = [];
function setKanjin(list) { KANJIN = (Array.isArray(list) ? list : []).filter(x => typeof x === "string" && x.trim()).map(x => x.trim().slice(0, 20)); }
function kanjinNote() { return KANJIN.length && R() < 0.6 ? "奉加帳には、「" + pick(KANJIN) + "」の名も記されていました。" : ""; }
function ev(title, lead, options, src) { return { title, lead, options, src }; }
const free = (s) => !["yujo", "mushuku"].includes(s.st) && !s.flags.hoko && !s.flags.oku;
const commoner = (s) => ["hyakusho", "chonin", "shokunin", "gyomin", "kawata", "geino"].includes(s.st);
const kid = (s, a0, a1, sex) => s.children.find(c => c.alive && !c.out && s.year - c.y >= a0 && s.year - c.y <= a1 && (!sex || c.sex === sex));
const SMALL = [
  // ---- 誰にでも ----
  { id: "tabiso", when: (s) => free(s) && s.age >= 18 && s.st !== "so", build: (s) => ev("旅の六部", "日が暮れてから、白装束の六部が戸口に立ちました。一晩泊めてほしいそうです。", [
    { label: "泊めて食べさせる", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 3, w: -0.2 }); return ["泊めて、粥を食べさせました。六部は、朝早く次の国へ発っていきました。"]; } },
    { label: "追い返す", desc: "何も起きない", apply: () => ["追い返しました。六部は、黙って頭を下げて去りました。"] }
  ], "Wikipedia「六十六部」") },
  { id: "kanbyo", when: (s) => free(s) && s.age >= 15, build: (s) => ev("隣の病人", "隣の家で、熱を出して寝込んだ者がいます。疱瘡かもしれないと言う人もいます。", [
    { label: "看病する", desc: "縁↑ 徳↑ うつるかも", apply: (st) => { adj(st, { en: 2, toku: 2 }); if (R() < 0.12) { adj(st, { hp: -6 }); return ["看病しました。熱が、あなたにもうつりました。"]; } return ["看病しました。三日目に、熱が下がりました。"]; } },
    { label: "うつるのを恐れて近づかない", desc: "何も起きない", apply: () => ["近づきませんでした。隣の家の戸は、何日も閉まったままでした。"] }
  ]) },
  { id: "mizu", when: (s) => vill(s) && s.age >= 18, build: (s) => ev("日照りの用水", "日照りが続き、田の水が足りません。用水の順番は隣の家ですが、夜のうちに水口を開ければ、こちらに水が来ます。", [
    { label: "水を譲る", desc: "財↓ 縁↑", apply: (st) => { adj(st, { w: -0.3 * sc(st), en: 2 }); return ["順番どおり、水を譲りました。"]; } },
    { label: "夜中にこっそり水を引く", desc: "財↑ ばれれば縁↓", apply: (st) => { adj(st, { w: 0.3 * sc(st) }); if (R() < 0.4) { adj(st, { en: -4 }); return ["夜中に水を引きました。翌朝、水口の泥に足跡が残っていました。"]; } return ["夜中に水を引きました。誰にも気づかれなかった、はずです。"]; } }
  ]) },
  { id: "kitsune", when: (s) => !isCity(s) && s.age >= 8 && ["hyakusho", "gyomin", "kawata"].includes(s.st) && !s.flags.joka, build: (s) => ev("罠の狐", "仕掛けた罠に、狐がかかっていました。こちらを、じっと見ています。", [
    { label: "逃がしてやる", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["罠を外して、逃がしてやりました。狐は、一度だけ振り返りました。"]; } },
    { label: "皮を売る", desc: "財↑", apply: (st) => { adj(st, { w: 0.3, toku: -1 }); return ["皮をはいで、売りました。"]; } }
  ]) },
  { id: "nusubito", when: (s) => free(s) && s.age >= 20 && s.st !== "so", build: (s) => ev("夜の盗人", "夜中、台所でもの音がしました。見ると、痩せた男が米びつに手を入れています。目が合いました。", [
    { label: "米を少し持たせて逃がす", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 3, w: -0.2 }); return ["米を少し包んで持たせ、裏口から逃がしました。"]; } },
    { label: "大声を出して人を呼ぶ", desc: "縁↑", apply: (st) => { adj(st, { en: 1 }); return ["大声を出しました。男は逃げ、近所の者が棒を持って集まりました。翌朝、男が番屋に引かれていったと聞きました。"]; } }
  ]) },
  { id: "minou", when: (s) => vill(s) && s.age >= 25 && s.wealth > 1.5 * sc(s), build: (s) => ev("年貢の肩代わり", "同じ五人組の家が、年貢を納めきれずにいます。足りない分は、組で出し合うことになります。", [
    { label: "肩代わりしてやる", desc: "財↓ 縁↑", apply: (st) => { adj(st, { w: -0.8 * sc(st), en: 3 }); return ["足りない分を、あなたの家で出しました。"]; } },
    { label: "決まった分だけ出す", desc: "財↓ わずか", apply: (st) => { adj(st, { w: -0.2 * sc(st) }); return ["決まった分だけ出しました。"]; } }
  ], "Wikipedia「五人組 (日本史)」（連帯責任・相互扶助の単位）") },
  { id: "kanjinhashi", when: (s) => free(s) && s.age >= 18 && s.st !== "so", build: (s) => ev("橋の勧進", "勧進の僧が、大水で流された橋を架け直すための寄進を集めています。", [
    { label: "寄進する", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 3, w: -0.3 * sc(st) }); return ["寄進しました。" + kanjinNote()]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。橋は、たぶん誰かが架けてくれます。"] }
  ]) },
  { id: "inu", when: (s) => s.age >= 8 && free(s), build: (s) => ev("迷い犬", "痩せた犬が、家の前から離れません。", [
    { label: "残り物をやる", desc: "徳↑", apply: (st) => { adj(st, { toku: 1 }); st.flags.inu = 1; return ["残り物をやりました。犬は、そのまま居つきました。"]; } },
    { label: "追い払う", desc: "何も起きない", apply: () => ["追い払いました。犬は、隣の家の前に座りました。"] }
  ]) },
  { id: "kenka", when: (s) => free(s) && s.sex === "m" && s.age >= 30 && commoner(s), build: (s) => ev("祭りの喧嘩", "祭りの夜、若い衆と隣の町内の若い衆が喧嘩になり、ケガ人が出ました。どちらも、相手を差し出せと言っています。", [
    { label: "間に入って収める", desc: "縁↑ 危険", apply: (st) => { if (R() < 0.6) { adj(st, { en: 4 }); return ["間に入り、両方から酒を出させて手打ちにしました。"]; } adj(st, { hp: -4, en: 1 }); return ["間に入りましたが、殴られました。"]; } },
    { label: "こちらの若い衆をかばう", desc: "縁↑（内輪で） 揉め事が長引く", apply: (st) => { adj(st, { en: 2 }); return ["こちらの若い衆をかばいました。隣の町内とは、しばらく口をききません。"]; } }
  ]) },
  { id: "yomeiri", when: (s) => s.age >= 35 && kid(s, 15, 22, "f") && free(s) && s.st !== "so", build: (s) => ev("娘の嫁入り", "娘の嫁入りが決まりました。嫁入り道具を、どれだけそろえますか。", [
    { label: "奮発する", desc: "縁↑ 財↓↓", apply: (st) => { const c = kid(st, 15, 22, "f"); if (c) c.out = 1; adj(st, { en: 4, w: -1.2 * sc(st) }); return ["箪笥も長持も、精いっぱいそろえて送り出しました。"]; } },
    { label: "身の丈に合わせる", desc: "財↓", apply: (st) => { const c = kid(st, 15, 22, "f"); if (c) c.out = 1; adj(st, { w: -0.4 * sc(st) }); return ["身の丈に合った支度で、送り出しました。"]; } }
  ]) },
  { id: "terako", when: (s) => commoner(s) && s.age >= 22 && kid(s, 6, 10) && free(s), build: (s) => ev("手習いの束脩", "子が、近所の子と同じように手習いに通いたいと言っています。入門には、師匠に納める束脩（謝礼）が要ります。", [
    { label: "通わせる", desc: "財↓ 子が読み書きを覚える", apply: (st) => { const c = kid(st, 6, 10); if (c) c.tenarai = 1; adj(st, { w: -0.3 * sc(st) }); return ["手習いに通わせることにしました。子は、墨で顔を汚して帰ってきます。"]; } },
    { label: "家の手伝いをさせる", desc: "財↑", apply: (st) => { adj(st, { w: 0.2 }); return ["家の手伝いをさせることにしました。読み書きは、そのうち誰かに習えばいいのです。"]; } }
  ], "Wikipedia「寺子屋」（手習師匠が庶民の子に読み書き算盤を教えた）／「束脩」（入学・入門の際に弟子が師匠に納めた金銭や飲食物）") },
  { id: "sutego", when: (s) => free(s) && s.age >= 20 && s.st !== "so" && s.st !== "kawata", build: (s) => ev("門口の捨て子", "朝、戸を開けると、門口に赤子が置かれていました。籠の中に、名を書いた紙が一枚。" + (s.year >= 1687 && s.year <= 1709 ? "お上の触れで、捨て子は見つけた者が養うか、引き取り手を探すことになっています。" : ""), [
    { label: "引き取って育てる", desc: "子が一人増える 財↓ 徳↑↑", apply: (st) => { const nm = makeName(st.st === "yujo" ? "chonin" : st.st, R() < 0.5 ? "m" : "f", st.year, st.region, {}); const sx = nm.call ? "f" : "m"; st.children.push({ y: st.year, sex: sx, alive: true, nm, adopted: 1 }); adj(st, { toku: 6, w: -0.3 }); return ["引き取って、育てることにしました。紙に書いてあった名で呼ぶことにしました。「" + nameOf(nm, 0, sx) + "」。"]; } },
    { label: "町役人に届けて、引き取り手を探してもらう", desc: "徳↑", apply: (st) => { adj(st, { toku: 1 }); return ["町役人に届けました。引き取り手が見つかったと、ひと月後に聞きました。"]; } }
  ], s.year >= 1687 && s.year <= 1709 ? "Wikipedia「生類憐れみの令」（捨て子の保護を目的の一つとした）" : undefined) },
  { id: "ukenin", when: (s) => free(s) && ["hyakusho", "chonin", "shokunin", "gyomin"].includes(s.st) && s.age >= 25, build: (s) => ev("請け人の判", "昔なじみが、息子を奉公に出すので、請け人（保証人）として判を押してほしいと頼んできました。奉公人が逃げたり盗んだりすれば、請け人が責めを負います。", [
    { label: "判を押す", desc: "縁↑ あとで責めを負うかも", apply: (st) => { adj(st, { en: 3 }); return ["請け人の判を押しました。"]; } },
    { label: "断る", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["断りました。昔なじみは、別の人に頼みに行きました。"]; } }
  ], "Wikipedia「丁稚」（逃亡や犯罪の防止のため、紹介者の仲介と保証人による保証が必要とされた）") },
  { id: "koban", when: (s) => free(s) && s.age >= 12, build: (s) => ev("落とし物", "往来で、紙に包んだ銭を拾いました。けっこうな額です。", [
    { label: "番屋に届ける", desc: "徳↑", apply: (st) => { adj(st, { toku: 3 }); return ["番屋に届けました。落とし主が見つかり、礼を少しもらいました。"]; } },
    { label: "懐に入れる", desc: "財↑ 徳↓", apply: (st) => { adj(st, { w: 0.8, toku: -3 }); return ["懐に入れました。その晩、なかなか眠れませんでした。"]; } }
  ]) },
  { id: "uranai", when: (s) => free(s) && s.st !== "so" && s.age >= 15 && (isCity(s) || s.flags.joka), build: (s) => ev("辻の易者", "辻の易者が、あなたの顔を見て「近いうちに大きな運が来る」と言いました。見料は、少しだけだそうです。", [
    { label: "見てもらう", desc: "財↓ わずか", apply: (st) => { adj(st, { w: -0.1 }); return ["見てもらいました。大きな運は、いつ来るかは分からないそうです。"]; } },
    { label: "通り過ぎる", desc: "何も起きない", apply: () => ["通り過ぎました。"] }
  ]) },
  { id: "fuji", when: (s) => ["edo", "kanto"].includes(s.region) && s.year >= 1733 && s.age >= 18 && free(s) && commoner(s), build: (s) => ev("富士講", "町内の富士講の仲間が、今年の夏、白装束で富士山に登ると言っています。家業を真面目に勤めることが救いになる、という教えだそうです。", [
    { label: "講に入って、富士に登る", desc: "徳↑↑ 縁↑ 体↓", apply: (st) => { st.flags.fuji = 1; adj(st, { toku: 5, en: 3, hp: -3 }); addRisk(st, 0.005, "富士の山道で", "頂の近くで、息が続きませんでした。"); return ["講に入り、白装束で富士に登りました。頂で見た朝日のことを、長屋の皆に十回は話しました。"]; } },
    { label: "町内の富士塚に登って済ませる", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["町内の富士塚に登って、拝んで済ませました。石や土を盛って富士に見立てた小山です。息は、切れませんでした。"]; } }
  ], "Wikipedia「富士講」（享保期以降、食行身禄らにより江戸庶民に広まった。家業を真面目に勤めることが救いになると説いた。石や土を盛って富士山の神を祀る富士塚も築かれた）") },
  { id: "tanomoshi", when: (s) => free(s) && !["so", "kuge"].includes(s.st) && s.age >= 20 && s.wealth > 1 && !s.flags.mujin, build: (s) => ev("頼母子講の誘い", "近所の世話役が、頼母子講に入らないかと誘いに来ました。毎月掛け金を出し合い、くじで当たった者がまとまった額を受け取ります。", [
    { label: "加わる", desc: "財↓ 毎年 いつか当たる", apply: (st) => { st.flags.mujin = 6; return ["頼母子講に加わりました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。世話役が金を持って消える話を、聞いたことがあるからです。"] }
  ], "Wikipedia「頼母子講」") },
  { id: "mabiki", when: (s) => (s.st === "hyakusho" || s.st === "gyomin") && s.married && s.spouseAlive && s.children.filter(c => c.alive && !c.out && s.year - c.y < 10).length >= 3 && s.wealth < 1 && s.age < 45, build: (s) => ev("七人目の口", "また子が生まれそうです。家の米は、今いる子たちの分も足りていません。産婆が、生まれたらどうするかと、低い声で聞いてきました。" + (s.year >= 1790 ? "お上は間引きを禁じ、二人目からの子を育てる家に金を下されるそうです。" : ""), [
    { label: "育てる", desc: "子が増える 財↓", apply: (st) => { adj(st, { toku: 3, w: -0.5 }); if (st.year >= 1790) adj(st, { w: 1 }); return ["育てることにしました。粥は、また少し薄くなります。" + (st.year >= 1790 ? "お上から、養育の金が下されました。" : "")]; } },
    { label: "遠くの村へ、里子に出す", desc: "縁↓ 徳↓", apply: (st) => { adj(st, { toku: -1, en: -1 }); return ["生まれた子は、子のない遠くの村の家へ、里子に出しました。"]; } },
    { label: "産婆に任せる", desc: "徳↓↓ 何も言わない", apply: (st) => { adj(st, { toku: -8, hp: -2 }); st.flags.mabiki = 1; return ["産婆に任せました。生まれた子のことは、宗門改帳には載りませんでした。家の者は誰も、そのことを口にしませんでした。"]; } }
  ], "Wikipedia「寛政の改革」（人口増加策として間引きの禁止、1790年に二人目の子の養育に金1両）／「江戸時代の日本の人口統計」（出生直後に死んだ子は宗門改帳に載らないことが多い。異常な男女比には嬰児殺しの影響があると見られる）") },
  { id: "shibai", when: (s) => isCity(s) && free(s) && s.age >= 15 && s.st !== "so", build: (s) => ev("芝居見物", "近所の人が、芝居見物に行かないかと誘ってくれました。朝から晩まで、一日がかりです。", [
    { label: "行く", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 2, w: -0.3 * Math.min(3, sc(st)) }); return ["朝から芝居を見ました。帰り道、見得の切り方を三回まねしました。"]; } },
    { label: "仕事があると断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ]) },
  { id: "ooya", when: (s) => isCity(s) && s.st === "chonin" && !s.flags.hoko && s.wealth < 1 && s.age >= 18, build: (s) => ev("店賃のこと", "今月の店賃が払えません。大家が、戸口で待っています。", [
    { label: "頭を下げて、待ってもらう", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["頭を下げました。大家は、来月まで待つと言いました。来月も、同じことを言いそうです。"]; } },
    { label: "着物を質に入れて払う", desc: "体↓", apply: (st) => { adj(st, { hp: -2, w: 0.2 }); return ["着物を質に入れて払いました。冬の夜が、少し寒くなりました。"]; } }
  ]) },
  { id: "kajiba", when: (s) => isCity(s) && s.sex === "m" && s.age >= 16 && s.age < 55 && free(s) && commoner(s), build: (s) => ev("火事場", "三つ先の町で火が出ました。町火消が、人手が足りないと叫んでいます。", [
    { label: "手伝いに走る", desc: "縁↑ 危険", apply: (st) => { adj(st, { en: 3 }); addRisk(st, 0.008, "火事場で", "崩れた梁の下でした。"); return ["手伝いに走り、延焼を防ぐために家を引き倒す手伝いをしました。"]; } },
    { label: "家財をまとめて備える", desc: "何も起きない", apply: () => ["家財をまとめて、風向きを見ていました。火は、こちらには来ませんでした。"] }
  ], "Wikipedia「江戸の火事」") },
  { id: "tegata", when: (s) => free(s) && s.age >= 20 && !isCity(s) && commoner(s), build: (s) => ev("遠くの親類", "遠い国に嫁いだ姉から、会いに来てほしいと便りが来ました。行くには、檀那寺か村役人に往来手形を書いてもらわなければなりません。", [
    { label: "手形をもらって旅に出る", desc: "縁↑ 財↓ 旅は危うい", apply: (st) => { adj(st, { en: 3, w: -0.4 }); addRisk(st, 0.004, "旅先で", "宿場の宿で、急に熱が出ました。"); return ["往来手形をもらい、旅に出ました。関所では、手形を見せて通りました。銭は、取られませんでした。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。"] }
  ], SEKI_SRC) },
  // ---- 村 ----
  { id: "onden", when: (s) => s.st === "hyakusho" && s.age >= 20, build: (s) => ev("山あいの小さな田", "山あいに、検地帳に載っていない小さな田があります。代官所の役人が、近く村を見回りに来るそうです。", [
    { label: "黙っておく", desc: "財↑ 見つかれば厳しい咎め", apply: (st) => { if (R() < 0.15) { adj(st, { w: -1 * sc(st), en: -4 }); return ["黙っていましたが、見回りの役人に見つかりました。田は取り上げられ、名主まで叱られました。"]; } adj(st, { w: 0.4 * sc(st) }); return ["黙っておきました。役人は、山あいまでは来ませんでした。"]; } },
    { label: "名主に申し出る", desc: "財↓ 縁↑", apply: (st) => { adj(st, { w: -0.3 * sc(st), en: 1 }); return ["名主に申し出ました。名主は、少し困った顔をしました。名主の家にも、似た田があるのかもしれません。"]; } }
  ], "Wikipedia「隠田」（年貢を免れるため密かに耕作した田。発覚すれば厳しく罰せられた）") },
  { id: "kakeochi", when: (s) => vill(s) && s.age >= 25, build: (s) => ev("夜逃げした家", "同じ五人組の家が、夜のうちに村を抜け出していなくなりました。残された田の年貢は、組で負うことになります。", [
    { label: "残された田を引き受けて耕す", desc: "体↓ 財↑ 縁↑", apply: (st) => { adj(st, { hp: -3, w: 0.3 * sc(st), en: 2 }); return ["残された田を、あなたの家で耕すことにしました。年貢も、あなたの家で負います。"]; } },
    { label: "組で年貢を分けて出す", desc: "財↓", apply: (st) => { adj(st, { w: -0.4 * sc(st) }); return ["組で年貢を分けて出しました。いなくなった家の分まで。"]; } }
  ], "Wikipedia「村請制」（年貢・諸役を村単位で、村全体の責任で納めるようにした制度）／「五人組 (日本史)」（連帯責任・相互扶助の単位）") },
  { id: "dekasegi", when: (s) => vill(s) && s.sex === "m" && s.age >= 16 && s.age < 40 && tierId(s) === "mizunomi", build: (s) => ev("冬の出稼ぎ", "冬の間、江戸の商家の米つきや普請場の仕事があると、口入れ屋が村に来ました。", [
    { label: "出稼ぎに行く", desc: "財↑↑ 体↓", apply: (st) => { adj(st, { w: 1, hp: -4 }); return ["冬のあいだ、江戸で働きました。春に、少しの銭と、江戸の言葉を少し持って帰りました。"]; } },
    { label: "村で冬を越す", desc: "何も起きない", apply: () => ["村で、縄をなって冬を越しました。"] }
  ], "Wikipedia「水呑百姓」（小作や都市への出稼ぎで生計を立てた）") },
  { id: "kenchi", when: (s) => s.st === "hyakusho" && s.age >= 20 && s.year >= 1661 && s.year <= 1680, build: (s) => ev("検地", "お上の検地の役人が、村の田畑を測り直しに来ました。縄の張り方ひとつで、年貢が変わります。", [
    { label: "役人にもてなしの膳を出す", desc: "財↓ 縄が緩むかも", apply: (st) => { adj(st, { w: -0.3 * sc(st) }); if (R() < 0.5) { adj(st, { w: 0.5 * sc(st) }); return ["もてなしの膳を出しました。縄が、少し緩んだ気がします。"]; } return ["もてなしの膳を出しました。縄は、ぴんと張られたままでした。"]; } },
    { label: "ありのままに測ってもらう", desc: "何も起きない", apply: () => ["ありのままに測ってもらいました。検地帳に、あなたの名と田の広さが書き込まれました。"] }
  ], "Wikipedia「本百姓」（寛文検地・延宝検地以後、石高を持つ高持百姓を本百姓と称した）") },
  { id: "komori", when: (s) => !s.married && s.sex === "f" && s.age >= 12 && s.age < 15 && commoner(s) && !s.flags.hoko, build: (s) => ev("子守奉公", "隣村の名主の家が、子守の娘を探しているそうです。食べさせてもらえて、少しの給金も出ます。", [
    { label: "子守奉公に行く", desc: "財↑ 体↓", apply: (st) => { adj(st, { w: 0.4, hp: -2, en: 1 }); return ["名主の家に子守奉公に行きました。背中の子が泣くたびに、あやしながら村じゅうを歩きました。"]; } },
    { label: "家にいる", desc: "何も起きない", apply: () => ["家にいることにしました。家にも、背負う弟がいます。"] }
  ]) },
  // ---- 漁 ----
  { id: "tairyo", when: (s) => s.st === "gyomin" && s.sex === "m" && s.age >= 18, build: (s) => ev("大漁の分け前", "鰯の群れが寄って、浦じゅうで大漁です。分け前の割り振りを、どうするかで揉めています。", [
    { label: "浦の皆で決まりどおりに分ける", desc: "縁↑", apply: (st) => { adj(st, { en: 3, w: 0.5 }); return ["決まりどおりに分けました。網子たちは、黙ってうなずきました。"]; } },
    { label: "自分の取り分を多くする", desc: "財↑↑ 縁↓", apply: (st) => { adj(st, { w: 1.2, en: -3 }); return ["自分の取り分を多くしました。浦の者たちの目が、少し冷たくなりました。"]; } }
  ], "Wikipedia「網元」（網元の取り分を除いた残りを網子で平等に分ける「しろわけ」）") },
  { id: "nagaremono", when: (s) => s.st === "gyomin" && s.age >= 15, build: (s) => ev("浜に流れ着いた樽", "嵐のあとの浜に、どこかの船の積荷らしい樽が流れ着いていました。", [
    { label: "村役人に届ける", desc: "徳↑", apply: (st) => { adj(st, { toku: 2, en: 1 }); return ["村役人に届けました。"]; } },
    { label: "こっそり持ち帰る", desc: "財↑ 徳↓", apply: (st) => { adj(st, { w: 0.6, toku: -2 }); return ["こっそり持ち帰りました。中身は醤油でした。半年は、醤油に困りませんでした。"]; } }
  ]) },
  // ---- 武家 ----
  { id: "katakiuchi", once: true, when: (s) => s.st === "bushi" && s.sex === "m" && s.age >= 18 && s.age < 50, build: (s) => ev("敵討ちの助太刀", "同じ家中の者が、父を殺した相手を討つため、主君の免状をもらって旅に出るそうです。助太刀として一緒に来てほしいと頼まれました。", [
    { label: "助太刀に行く", desc: "縁↑↑ 何年かかるか分からない", apply: (st) => { adj(st, { en: 5, hp: -4, w: -1 * sc(st) }); addRisk(st, 0.03, "敵討ちの助太刀で", "相手のほうにも、助太刀がいました。"); return ["助太刀として旅に出ました。三年かかって、相手は見つかりませんでした。"]; } },
    { label: "役目を理由に断る", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["役目があると断りました。"]; } }
  ], "Wikipedia「敵討」（父母や兄など尊属が殺された場合に限られた。士分の場合は主君の免状を受け、他国へ渡るときは奉行所に届けた）") },
  { id: "yoshi", once: true, when: (s) => (s.st === "bushi" || s.st === "kuge" || (s.st === "chonin" && tierId(s) === "oodana")) && s.sex === "m" && s.age >= 40 && !s.children.some(c => c.alive && c.sex === "m"), build: (s) => ev("養子の話", "跡を継ぐ男子がいません。" + (s.st === "bushi" ? "跡継ぎがないまま当主が死ねば、家は断絶になりかねません。" : "") + "親類から、子をひとり養子に迎えてはどうかという話が来ました。", [
    { label: "養子を迎える", desc: "家が続く 縁↑", apply: (st) => { const nm = makeName(st.st, "m", st.year - 12, st.region, { uji: st.nm.uji, tsuji: st.nm.tsuji }); st.children.push({ y: st.year - 12, sex: "m", alive: true, nm, heir: 1, adopted: 1 }); adj(st, { en: 3 }); return ["親類の子を養子に迎えました。名は「" + nameOf(nm, 12, "m") + "」。"]; } },
    { label: "まだ待つ", desc: "何も起きない", apply: () => ["まだ待つことにしました。"] }
  ], s.st === "bushi" ? "Wikipedia「末期養子」（跡継ぎのない大名家の断絶が多く浪人が増えたため、慶安の変の後に末期養子の禁が緩められた。認可には役人が当主の生存を確かめる手続きが必要だった）" : undefined) },
  { id: "fudasashi", when: (s) => s.st === "bushi" && s.sex === "m" && s.age >= 20 && ["gokenin", "hatamoto", "kachi"].includes(tierId(s) || "") && s.wealth < 2 * sc(s), build: (s) => ev("札差", "蔵米の受け取りを任せている札差が、来年の分を担保に金を貸してもいいと言っています。利息は、決まりどおりです。", [
    { label: "借りる", desc: "今は財↑ 来年は財↓↓", apply: (st) => { st.wealth += 2 * sc(st); st.flags.borrowDebt = (st.flags.borrowDebt || 0) + 2.4 * sc(st); return ["札差から借りました。来年の蔵米は、受け取る前に札差の帳面の中で消えます。"]; } },
    { label: "倹約でしのぐ", desc: "体↓ 縁↓", apply: (st) => { adj(st, { hp: -2, en: -1 }); return ["倹約でしのぐことにしました。登城の着物は、もう一年同じものです。"]; } }
  ], "Wikipedia「棄捐令」（旗本・御家人は札差から借金をし、公定年利は18%と高かった）") },
  { id: "chugenbeya", when: (s) => (s.st === "ashigaru" || (s.st === "bushi" && tierId(s) === "hatamoto")) && s.sex === "m" && s.age >= 16, build: (s) => ev("中間部屋の賭場", "屋敷の中間部屋で、夜な夜な賭場が開かれています。武家屋敷には、町奉行所の手が入らないからだそうです。", [
    { label: s.st === "ashigaru" ? "加わる" : "見て見ぬふりをして、場所代を受け取る", desc: "財が増えたり減ったり 徳↓", apply: (st) => { adj(st, { toku: -2, w: (R() < 0.45 ? 0.8 : -0.8) * Math.min(2, sc(st)) }); return [st.st === "ashigaru" ? "賭場に加わりました。勝った夜も負けた夜も、朝は同じように眠い。" : "見て見ぬふりをしました。賭場の上がりの一部が、どこからともなく届きました。"]; } },
    { label: s.st === "ashigaru" ? "加わらない" : "やめさせる", desc: "縁↓", apply: (st) => { adj(st, { en: -1 }); return [st.st === "ashigaru" ? "加わりませんでした。中間部屋で、あなたの寝床だけ静かです。" : "やめさせました。翌月から、別の屋敷で開かれているそうです。"]; } }
  ], "Wikipedia「旗本」（旗本家の雇人は中間部屋で内職をしたり、武家屋敷に町奉行所の手が入らないことを利用して賭場を提供したりした）") },
  { id: "kakeochi_ch", when: (s) => s.st === "ashigaru" && s.sex === "m" && s.age >= 16 && s.age < 40 && lvOf(s, "ashigaru") === 0, build: (s) => ev("江戸での欠落", "殿の参勤の供で江戸に着いたその晩、仲間の中間が、このまま江戸で逃げて暮らそうと持ちかけてきました。", [
    { label: "一緒に逃げる", desc: "無宿になる", apply: (st) => becomeMushuku(st, "その晩のうちに屋敷を抜け出しました。人別帳からは、名が外れました。") },
    { label: "屋敷に残る", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["屋敷に残りました。翌朝、仲間の寝床は空でした。"]; } }
  ], "Wikipedia「武家奉公人」（雇われた者の多くは、参勤交代で江戸に着いたとたん欠落などで江戸に流入した）") },
  { id: "naishoku_kakushi", when: (s) => s.st === "bushi" && s.sex === "m" && s.age >= 20 && s.plan && s.plan.id === "b_naishoku", build: (s) => ev("内職のこと", "上役が、あなたの家から夜遅くまで灯りが漏れていると言いました。何をしているのか、と。", [
    { label: "正直に、内職だと言う", desc: "縁↓ 気が楽", apply: (st) => { adj(st, { en: -1 }); return ["正直に話しました。上役は、自分の家もだと小声で言いました。"]; } },
    { label: "学問をしていたと言う", desc: "縁↑", apply: (st) => { adj(st, { en: 1 }); return ["学問をしていたと答えました。翌日から、本当に少しだけ書物を開くようにしました。"]; } }
  ]) },
  { id: "yojinbo", when: (s) => s.st === "ronin" && s.sex === "m" && s.age >= 18, build: (s) => ev("夜番の口", "米問屋の主人が、打ちこわしが怖いので、しばらく夜の番をしてほしいと言っています。刀を差して座っているだけでいいそうです。", [
    { label: "引き受ける", desc: "財↑ 危険", apply: (st) => { adj(st, { w: 0.8 }); addRisk(st, 0.006, "夜番の騒ぎで", "相手は、刀を差した者を最初に狙いました。"); return ["引き受けました。毎晩、店の土間で刀を抱いて座っていました。何も起きませんでした。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。刀を抜いたことは、ほとんどありません。"] }
  ]) },
  { id: "shikan_sagi", when: (s) => s.st === "ronin" && s.sex === "m" && s.age >= 20 && s.wealth >= 1, build: (s) => ev("仕官の口利き", "ある大名家の家臣と知り合いだという男が、礼金さえ出せば仕官を口利きしてやると言ってきました。", [
    { label: "礼金を渡す", desc: "財↓↓ 運しだい", apply: (st) => { st.wealth -= Math.min(st.wealth, 1.5); if (R() < 0.1) return ["礼金を渡しました。男は本当に家臣の知り合いでした。話は、知り合いのところで止まりました。"]; return ["礼金を渡しました。男とは、それきり会っていません。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。そういう男には、前にも会ったことがあります。"] }
  ]) },
  // ---- 町人・奉公人 ----
  { id: "kabu", when: (s) => s.st === "chonin" && !s.flags.hoko && s.age >= 25 && s.year >= 1720 && (s.year < 1841 || s.year > 1851) && (tierId(s) === "oodana" || s.flags.iemochi || s.flags.noren || tierId(s) === "iemochi"), build: (s) => ev("株仲間", "同業の問屋たちの株仲間に、あなたも加わらないかという話です。冥加金を納める代わりに、商いの株が守られます。", [
    { label: "株を買って加わる", desc: "財↓ 以後、稼ぎ↑ 縁↑", apply: (st) => { st.wealth -= 2 * sc(st); st.flags.kabu = 1; st.flags.land = (st.flags.land || 0) + 1; adj(st, { en: 3 }); return ["株を買って、株仲間に加わりました。新しく店を出そうとする者は、仲間の許しがなければ商いができません。"]; } },
    { label: "加わらない", desc: "何も起きない", apply: () => ["加わりませんでした。"] }
  ], "Wikipedia「株仲間」（享保の改革で公認され、冥加金を納める代わりに販売権の独占などの特権を得た。1841〜42年に天保の改革で解散を命じられた）") },
  { id: "hoko_nigeru", when: (s) => s.st === "chonin" && s.flags.hoko && s.sex === "m" && s.age >= 11 && s.age < 18, build: (s) => ev("藪入りの帰り道", "藪入りで家に帰った帰り道、もう店に戻りたくないと思いました。", [
    { label: "店に戻る", desc: "奉公の功↑", apply: (st) => { return ["店に戻りました。番頭さんは、何も言いませんでした。" + gainRp(st, 2)]; } },
    { label: "逃げる", desc: "無宿になる。請け人に迷惑がかかる", apply: (st) => { st.flags.hoko = 0; st.nm.servant = null; return becomeMushuku(st, "店に戻らず、逃げました。請け人のところへ、店から人が来たそうです。"); } }
  ], "Wikipedia「丁稚」（逃亡防止のため保証人による保証が必要だった）") },
  { id: "kusu", when: (s) => s.st === "chonin" && s.flags.hoko && s.sex === "m" && s.age >= 12, build: (s) => ev("帳場の銭", "帳場の銭箱の勘定が、あなたしか見ていない時間があります。腹が減っています。", [
    { label: "少しくすねる", desc: "財↑ ばれれば…", apply: (st) => { adj(st, { w: 0.3, toku: -2 }); return ["少しだけくすねて、屋台の蕎麦を食べました。"]; } },
    { label: "我慢する", desc: "何も起きない", apply: () => ["我慢しました。腹の虫が、帳場まで聞こえそうでした。"] }
  ]) },
  { id: "yadosagari", when: (s) => (s.flags.oku || (s.flags.hoko && s.sex === "f")) && s.age >= 15 && !s.married, build: (s) => ev("宿下がりの話", "奉公先から、そろそろ宿下がりして嫁に行ってはどうかと勧められました。奉公の経歴は、縁談の箔になるそうです。", [
    { label: "宿下がりして縁談を待つ", desc: "奉公をやめる 縁談↑", apply: (st) => { st.flags.hoko = 0; st.flags.oku = 0; st.flags.ooku = st.flags.ooku ? 1 : 0; st.flags.wantMarry = 1; adj(st, { en: 4 }); return ["奉公を終えて家に帰りました。お屋敷奉公をした娘として、縁談が来るようになりました。"]; } },
    { label: "奉公を続ける", desc: "今のまま", apply: () => ["奉公を続けることにしました。"] }
  ], "Wikipedia「大奥」（裕福な町人の娘が行儀見習いで奉公した）") },
  { id: "kakeuri", when: (s) => s.st === "chonin" && !s.flags.hoko && s.age >= 20, build: (s) => ev("掛け売り", "常連の武家屋敷の用人が、また掛けで品物を持っていきたいと言っています。去年の掛けも、まだ払われていません。", [
    { label: "掛けで売る", desc: "縁↑ 財は盆暮れしだい", apply: (st) => { adj(st, { en: 2 }); if (R() < 0.4) { adj(st, { w: -0.6 * sc(st) }); return ["掛けで売りました。暮れの払いは、また来年になりました。"]; } adj(st, { w: 0.4 * sc(st) }); return ["掛けで売りました。暮れに、去年の分とまとめて払ってもらえました。"]; } },
    { label: "現金でなければ売らないと断る", desc: "縁↓", apply: (st) => { adj(st, { en: -3 }); return ["断りました。用人は、二度と来ませんでした。"]; } }
  ]) },
  { id: "uchikowashi_sonae", when: (s) => s.st === "chonin" && (tierId(s) === "oodana" || s.flags.noren) && s.age >= 20 && hardYear(s), build: (s) => ev("米の値上がり", "米の値が上がり、近所の長屋の者たちの目つきが変わってきました。打ちこわしの噂も聞こえます。", [
    { label: "店先で米を安く売り、施しもする", desc: "財↓↓ 縁↑↑ 徳↑", apply: (st) => { adj(st, { w: -2 * sc(st), en: 6, toku: 3 }); return ["店先で米を安く売り、施しもしました。打ちこわしの列は、あなたの店の前を素通りしていきました。"]; } },
    { label: "戸を閉めて、蔵を固める", desc: "財は守れるかも", apply: (st) => { if (R() < 0.3) { st.wealth *= 0.6; return ["戸を閉めて蔵を固めましたが、打ちこわしの群れが来て、戸と帳場を壊していきました。"]; } return ["戸を閉めて蔵を固めました。何事もなく、値上がりの年は過ぎました。"]; } }
  ], "Wikipedia「打ちこわし」（民衆が米屋や質屋などの富豪を襲い家屋を破壊した）") },
  { id: "nagaya_kenka", when: (s) => isCity(s) && s.age >= 30 && (s.st === "chonin" || s.st === "shokunin"), build: (s) => ev("長屋の夫婦喧嘩", "隣の部屋の夫婦喧嘩が、夜中まで続いています。壁一枚なので、全部聞こえます。", [
    { label: "仲裁に入る", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["仲裁に入りました。翌朝、二人とも何事もなかったように井戸端にいました。あなただけ寝不足です。"]; } },
    { label: "壁を叩く", desc: "何も起きない", apply: () => ["壁を叩きました。向こうからも、叩き返されました。"] }
  ]) },
  // ---- 職人 ----
  { id: "deshiiri", when: (s) => s.st === "shokunin" && lvOf(s, "shokunin") >= 2 && s.age >= 25, build: (s) => ev("弟子入りの願い", "近所の貧しい家の子が、弟子にしてほしいと頭を下げに来ました。", [
    { label: "弟子にとる", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 2, w: -0.3 }); return ["弟子にとりました。よく食べる子でした。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ], "Wikipedia「職人」") },
  { id: "fushin", when: (s) => s.st === "shokunin" && s.age >= 18, build: (s) => ev("焼け跡の普請", "大火のあとで、普請の仕事がいくらでもあります。どこの施主も、手間賃をはずむと言っています。", [
    { label: "朝から晩まで普請場を回る", desc: "財↑↑ 体↓", apply: (st) => { adj(st, { w: 1.2, hp: -4 }); return ["朝から晩まで働きました。焼け跡に、あなたの建てた家が並んでいきます。" + gainRp(st, 2)]; } },
    { label: "いつもの得意先だけを回る", desc: "縁↑", apply: (st) => { adj(st, { en: 2, w: 0.3 }); return ["いつもの得意先の普請だけを請けました。"]; } }
  ]) },
  // ---- 公家 ----
  { id: "kuge_denju", when: (s) => s.st === "kuge" && s.sex === "m" && s.age >= 25, build: (s) => ev("家業の伝授", "ある大名家から、あなたの家の家業（和歌や装束の作法）を伝授してほしいと頼まれました。謝礼は、たっぷり出るそうです。", [
    { label: "引き受け、作法をていねいに教える", desc: "財↑ 出仕の功↑", apply: (st) => { st.wealth += 2 * sc(st); adj(st, { en: 2 }); return ["大名家の屋敷に通い、家業を伝授しました。謝礼の品が、屋敷に届きました。" + gainRp(st, 3)]; } },
    { label: "家の秘事は軽々しく伝えられないと断る", desc: "才↑ 縁↓", apply: (st) => { adj(st, { sai: 2, en: -2 }); return ["断りました。家業は、家の財産です。財産は、たいてい家計の足しにはなりませんが。"]; } }
  ], "Wikipedia「公家」（半家には紀伝道・衣紋道・陰陽道など特殊な家業を伝える家が多い）") },
  { id: "kuge_engumi", once: true, when: (s) => s.st === "kuge" && s.sex === "m" && s.age >= 35 && kid(s, 14, 20, "f"), build: (s) => ev("武家との縁組", "ある大名家から、あなたの娘を正室に迎えたいという話が来ました。家格の釣り合いは、公家の家の名で補うつもりのようです。", [
    { label: "縁組を受ける", desc: "財↑↑ 縁↑", apply: (st) => { const c = kid(st, 14, 20, "f"); if (c) c.out = 1; st.wealth += 4 * sc(st); adj(st, { en: 5 }); return ["娘を大名家に嫁がせました。嫁入り道具より、届いた礼の品のほうが多くなりました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ]) },
  // ---- 寺と社 ----
  { id: "deshi", when: (s) => (s.st === "so" && s.sex === "m" && lvOf(s, "so_m") >= 2) || (s.st === "shinshoku" && s.sex === "m" && s.age >= 30), build: (s) => ev("弟子入り", "檀家の家の、口減らしの次男坊が、寺に置いてほしいと連れてこられました。", [
    { label: "弟子にする", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 3, w: -0.3 }); return ["弟子にしました。経を覚えるより先に、寺の台所の場所を覚えました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ]) },
  { id: "fuse", when: (s) => s.st === "so" && s.sex === "m" && s.age >= 25, build: (s) => ev("布施の額", "檀家の葬式のあと、施主が布施の額を値切ってきました。戒名の位を下げてもいいから、と。", [
    { label: "言い値で受ける", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 2 }); return ["言い値で受けました。戒名は、そのままにしました。"]; } },
    { label: "決まりの額を求める", desc: "財↑ 縁↓", apply: (st) => { adj(st, { w: 0.5, en: -2 }); return ["決まりの額を求めました。寺請の判を押すのは、寺の側です。施主は、黙って払いました。"]; } }
  ], "Wikipedia「檀家制度」（檀家は葬祭供養を檀那寺に任せ、布施を払った。寺請の主体となった寺院の世俗化が進んだ）") },
  { id: "fujufuse", once: true, when: (s) => s.year >= 1665 && s.year <= 1680 && ((s.st === "so" && s.flags.sect === "nichiren") || (commoner(s) && ["kinai", "saigoku", "kanto"].includes(s.region) && s.age >= 20 && R() < 0.2)), build: (s) => ev("不受不施の教え", "法華の教えを信じない者からは施しを受けず、施しもしない、という不受不施の一派が、お上に厳しく取り締まられています。" + (s.st === "so" ? "あなたの寺にも、その教えに通じる僧がいます。" : "近所の講の仲間が、その教えを捨てないと言っています。"), [
    { label: "表向きは改めたことにする", desc: "何も起きない", apply: () => ["表向きは、教えを改めたことにしました。帳面の上では、それで済みました。"] },
    { label: "教えを守り通す", desc: "徳↑ 危険", apply: (st) => { adj(st, { toku: 4, en: -3 }); addRisk(st, 0.04, "不受不施の咎めで", "島へ送られる船の上でした。"); return ["教えを守り通しました。寺請が受けられなくなり、人別帳の上で、居場所がなくなりました。"]; } }
  ], "Wikipedia「日蓮宗不受不施派」（1669年＝寛文9年に幕府は不受不施派の寺請を停止し、教団は非合法化され厳しい弾圧を受けた）") },
  { id: "kagura", when: (s) => s.st === "shinshoku" && (s.flags.shinKind || tierId(s)) === "shake" && s.age >= 15, build: (s) => ev("雨乞いの祈祷", "日照りが続き、氏子たちが雨乞いの祈祷を頼みに来ました。", [
    { label: "三日三晩祈る", desc: "縁↑ 体↓", apply: (st) => { adj(st, { hp: -3, en: 2 }); if (R() < 0.4) { adj(st, { en: 3 }); return ["三日三晩祈りました。四日目に雨が降りました。祈祷の評判が、隣の村まで届きました。" + gainRp(st, 3)]; } return ["三日三晩祈りました。雨は、十日後に降りました。皆、祈祷のおかげだと言いました。たぶん。"]; } },
    { label: "空の様子を見てから日取りを決める", desc: "才↑", apply: (st) => { adj(st, { sai: 2 }); return ["空の様子を見て、雲が出てきた日に祈祷をしました。その晩、雨が降りました。"]; } }
  ]) },
  // ---- 芸人 ----
  { id: "hiiki", when: (s) => s.st === "geino" && s.age >= 16, build: (s) => ev("贔屓の客", "大店の旦那が、あなたの贔屓になりたいと言ってきました。宴席にも呼びたいそうです。", [
    { label: "贔屓を受ける", desc: "財↑ 芸の評判↑", apply: (st) => { adj(st, { w: 0.8, en: 2 }); return ["贔屓を受けました。旦那の宴席で芸を見せるたびに、祝儀が出ます。" + gainRp(st, 2)]; } },
    { label: "芸だけを見てほしいと断る", desc: "才↑", apply: (st) => { adj(st, { sai: 2 }); return ["芸だけを見てほしいと断りました。旦那は、それでも木戸銭を払って毎日来ました。"]; } }
  ]) },
  { id: "tenpo_kinrei", once: true, when: (s) => s.st === "geino" && s.year >= 1841 && s.year <= 1843, build: (s) => ev("天保の取り締まり", "お上の改革で、芝居や見世物の取り締まりが厳しくなっています。派手な衣装も、役者の外出の装いも、細かく咎められます。", [
    { label: "言われたとおり地味にする", desc: "芸の評判↓", apply: (st) => { adj(st, { en: -1 }); return ["衣装も小道具も、言われたとおり地味にしました。客も、地味に減りました。"]; } },
    { label: "目立たないように、こっそり続ける", desc: "財↑ 危険", apply: (st) => { adj(st, { w: 0.5 }); if (R() < 0.25) { adj(st, { w: -1, en: -3 }); return ["こっそり続けましたが、見つかって咎められました。"]; } return ["こっそり続けました。贔屓の客は、喜んでくれました。"]; } }
  ], "Wikipedia「歌舞伎」（天保の改革で役者の交際範囲や外出時の装いが制限され、江戸三座は猿若町に移された）") },
  // ---- かわた・非人 ----
  { id: "kawa_mochiba", when: (s) => s.st === "kawata" && s.age >= 18, build: (s) => ev("持ち場の争い", hin(s) ? "隣の非人小屋の者が、あなたたちの勧進の持ち場に入り込んで、家々を回っています。" : "隣の村のかわたの者が、こちらの持ち場の村から死んだ牛を引き取っていったそうです。", [
    { label: "頭に訴えて、筋を通してもらう", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["頭に訴えました。頭どうしの話し合いで、持ち場の境が確かめられました。"]; } },
    { label: "こちらから掛け合いに行く", desc: "財↑ 揉め事になるかも", apply: (st) => { if (R() < 0.5) { adj(st, { w: 0.4 }); return ["掛け合いに行き、話をつけました。"]; } adj(st, { hp: -4, en: -1 }); return ["掛け合いに行きましたが、殴り合いになりました。"]; } }
  ], hin(s) ? "Wikipedia「非人」（小屋ごとに勧進場という持ち場があり、勧進権を独占した）" : "Wikipedia「非人」（死牛馬の処理や皮革の権利は穢多〈長吏〉に帰属した）") },
  { id: "kawa_yaku", when: (s) => s.st === "kawata" && s.sex === "m" && s.age >= 20, build: (s) => ev("お上の役目", "奉行所から、牢屋や刑場の下働きの役目が回ってきました。断れない役目です。", [
    { label: "黙って務める", desc: "縁↑ 体↓ 徳↓", apply: (st) => { adj(st, { en: 2, hp: -2, toku: -1 }); return ["黙って役目を務めました。帰り道、誰とも口をききませんでした。"]; } },
    { label: "病の親を理由に、代わりを頼む", desc: "縁↓ 財↓", apply: (st) => { adj(st, { en: -2, w: -0.3 }); return ["代わりを頼みました。代わりの者に、礼を払いました。"]; } }
  ], "Wikipedia「穢多」（刑吏・捕吏・番太などの下級の役目を負った）／「非人」（行刑の下役や、病気の入牢者の世話などにも従事した）") },
  { id: "kawa_kodomo", when: (s) => s.st === "kawata" && s.age >= 25 && kid(s, 6, 12), build: (s) => ev("子の手習い", "子が、読み書きを覚えたいと言っています。村の外の手習いには、通わせてもらえません。", [
    { label: "村の寺の和尚に頼む", desc: "財↓ 子が読み書きを覚える", apply: (st) => { adj(st, { w: -0.2, toku: 1 }); return ["村の寺の和尚に頼んで、読み書きを教えてもらうことにしました。子は、覚えが早いそうです。"]; } },
    { label: "仕事を覚えさせる", desc: "財↑", apply: (st) => { adj(st, { w: 0.2 }); return ["仕事を覚えさせることにしました。読み書きができなくても、皮はなめせます。子は、黙ってうなずきました。"]; } }
  ]) },
  // ---- 遊女 ----
  { id: "kishomon", when: (s) => s.st === "yujo" && lvOf(s, "yujo") >= 2, build: (s) => ev("起請文", "馴染みの客が、年季が明けたら夫婦になろうと言って、起請文を書いてほしいと言いました。", [
    { label: "起請文を書く", desc: "縁↑ 本気かどうかは客しだい", apply: (st) => { adj(st, { en: 3 }); return ["起請文を書きました。客は、大事そうに懐にしまいました。同じ文を、何人が懐にしまっているのかは、書いたあなたも数えていません。"]; } },
    { label: "書かない", desc: "何も起きない", apply: () => ["書きませんでした。"] }
  ], "Wikipedia「吉原遊廓」（起請文〈夫婦になることを約束した文書〉の乱発は廓の掟で咎められた）") },
  { id: "ashinuke", when: (s) => s.st === "yujo" && lvOf(s, "yujo") >= 2 && s.age >= 17, build: (s) => ev("足抜けの誘い", "同じ見世の遊女が、夜のうちに廓を抜け出そうと誘ってきました。大門の外には、お歯黒どぶと塀があります。", [
    { label: "一緒に逃げる", desc: "とても危険", apply: (st) => { if (R() < 0.2) { st.st = "mushuku"; st.flags.mushukuEver = 1; st.flags.nenkiDone = 1; return ["廓を抜け出し、夜の田んぼ道を走りました。追っ手は来ませんでした。名前を変えて、遠くの町へ流れました。"]; } adj(st, { hp: -12 }); st.flags.nenki = Math.max(0, (st.flags.nenki || 0) - 2); return ["塀を越えたところで捕まりました。連れ戻され、廓の掟で厳しく咎められました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。翌朝、誘った娘の姿は、見世から消えていました。"] }
  ], "Wikipedia「吉原遊廓」（高い塀と「おはぐろどぶ」に囲まれていた。足抜け〈脱走〉は掟で厳しく咎められた）") },
  { id: "miuke", once: true, when: (s) => s.st === "yujo" && lvOf(s, "yujo") >= 2 && s.age >= 18 && R() < 0.4, build: (s) => ev("身請けの話", "裕福な客が、あなたの残りの年季の借りを払って、身請けしたいと言っています。妾として囲うつもりのようです。", [
    { label: "身請けを受ける", desc: "廓を出る 妾になる", apply: (st) => { st.st = "chonin"; st.region = st.region === "kamigata" ? "kamigata" : "edo"; st.flags.miuke = 1; st.flags.nenkiDone = 1; adj(st, { en: 2 }); return ["身請けされ、大門を出ました。囲われた家は、静かでした。旦那が来ない日は、もっと静かでした。"]; } },
    { label: "年季明けまで待つ", desc: "今のまま", apply: () => ["断りました。自分の足で大門を出たいと思いました。"] }
  ], "Wikipedia「遊女」（身請けの権利は雇い主に委ねられていた）") },
  // ---- 無宿 ----
  { id: "mushuku_kaeru", when: (s) => s.st === "mushuku" && s.age >= 20 && s.birthRegion !== s.region, build: (s) => ev("故郷のこと", "故郷の村の噂を聞きました。親は、まだ生きているそうです。帰れば、村役人と五人組に詫びを入れなければなりません。", [
    { label: "故郷へ帰る", desc: "村に戻る 縁↓", apply: (st) => { st.st = st.birthStatus === "mushuku" ? "hyakusho" : (["chonin", "hyakusho", "gyomin", "shokunin"].includes(st.birthStatus) ? st.birthStatus : "hyakusho"); st.region = st.birthRegion; st.flags.joka = 0; adj(st, { en: -2 }); return ["故郷へ帰りました。名主の家で頭を下げ、人別帳に名を戻してもらいました。母は、泣いていました。"]; } },
    { label: "帰らない", desc: "何も起きない", apply: () => ["帰りませんでした。合わせる顔が、まだありません。"] }
  ]) },
  // ---- 女 ----
  { id: "enkiri", once: true, when: (s) => s.sex === "f" && s.married && s.spouseAlive && s.age >= 20 && s.age < 45 && free(s) && s.st !== "kuge" && R() < 0.5, build: (s) => ev("夫のこと", "夫の酒と乱暴が、ひどくなる一方です。夫は離縁状を書こうとしません。遠くの縁切寺に駆け込めば、寺が離縁を取り持ってくれると聞きました。", [
    { label: "縁切寺に駆け込む", desc: "離縁できるかも 家を出る", apply: (st) => { st.spouseAlive = false; st.flags.widowedAt = st.age; st.flags.lastLoss = "divorce"; st.flags.enkiri = 1; adj(st, { en: -2, hp: 3 }); return ["夜のうちに家を出て、縁切寺に駆け込みました。寺の取り持ちで、夫はしぶしぶ離縁状（三行半）を書きました。"]; } },
    { label: "耐える", desc: "体↓", apply: (st) => { adj(st, { hp: -4 }); return ["耐えることにしました。子が大きくなるまで、と自分に言い聞かせました。"]; } }
  ], "Wikipedia「縁切寺」（東慶寺・満徳寺。寺は夫に内済離縁を勧め、調停が不調なら妻は足掛け3年寺入りした）／「離縁状」") },
  { id: "moraichi", when: (s) => s.sex === "f" && s.married && s.age >= 18 && s.age < 40 && s.children.some(c => c.alive && s.year - c.y <= 1) && free(s), build: (s) => ev("もらい乳", "隣の家の嫁が、乳が出ずに困っています。赤子が、夜通し泣いています。", [
    { label: "乳を分けてやる", desc: "縁↑ 徳↑ 体↓", apply: (st) => { adj(st, { en: 3, toku: 2, hp: -2 }); return ["乳を分けてやりました。隣の赤子は、よく飲む子でした。"]; } },
    { label: "重湯の作り方を教える", desc: "縁↑", apply: (st) => { adj(st, { en: 1 }); return ["重湯の作り方を教えました。"]; } }
  ]) },
  // ---- キリシタン ----
  { id: "fumie", when: (s) => s.region === "kyushu" && s.year >= 1629 && s.age >= 10 && free(s) && s.st !== "so", build: (s) => ev("絵踏", (s.year >= 1750 ? "正月、" : "") + "宗門改の役人の前で、聖母やキリストの像をはめ込んだ板を踏むよう命じられました。家の者は一人ずつ、順番に踏んでいきます。" + (s.flags.kirishitan ? "あなたの家では、納戸の奥で、ひそかに祈りを続けています。" : ""), [
    { label: "踏む", desc: "何も起きない", apply: (st) => { if (st.flags.kirishitan) adj(st, { toku: -1 }); return [st.flags.kirishitan ? "踏みました。家に帰ってから、家族で長いあいだ祈りました。" : "踏みました。板は、たくさんの人の足ですり減っていました。"]; } },
    { label: "足がすくむ", desc: "とても危険", apply: (st) => { addRisk(st, 0.3, "キリシタンの詮議で", "詮議は、一日では終わりませんでした。"); adj(st, { toku: 3 }); return ["足がすくんで、踏めませんでした。役人の目が、あなたに止まりました。"]; } }
  ], "Wikipedia「絵踏」（1629年ごろ長崎で始まり、九州の多くの藩で行われた。18世紀中頃には長崎の正月行事の一つになった。没収したメダイを木にはめ込んだ板踏絵が作られた）／「隠れキリシタン」（禁教下でも、長崎の浦上・外海・五島などで講を中心に信仰が続けられた）") },
  { id: "kakure", once: true, when: (s) => s.region === "kyushu" && s.birthKuni && ["肥前", "肥後"].includes(s.birthKuni.n) && s.age >= 15 && (s.st === "hyakusho" || s.st === "gyomin") && R() < 0.3, build: (s) => ev("納戸の祈り", "親が、誰にも言ってはならないと言って、納戸の奥の掛け軸を見せてくれました。表向きは檀那寺の檀家として、家ではキリシタンの祈りを守っているそうです。", [
    { label: "祈りを受け継ぐ", desc: "徳↑ 見つかれば命はない", apply: (st) => { st.flags.kirishitan = 1; adj(st, { toku: 4 }); return ["祈りの言葉を教わりました。意味は、半分も分かりません。親も、全部は分からないそうです。"]; } },
    { label: "見なかったことにする", desc: "何も起きない", apply: () => ["見なかったことにしました。それからも、親は何も言いませんでした。"] }
  ], "Wikipedia「隠れキリシタン」（禁教令下でも信仰を続けた人々。講を中心とする信仰）") },
  // ---- 子ども・老い ----
  { id: "tenarai_shikari", when: (s) => s.age >= 7 && s.age < 13 && !s.flags.hoko && s.st !== "yujo", build: (s) => ev("手習いのいたずら", "手習いの最中、隣の子が、師匠の背中に紙の尻尾を貼ろうと誘ってきました。", [
    { label: "一緒に貼る", desc: "縁↑ 叱られるかも", apply: (st) => { adj(st, { en: 2 }); if (R() < 0.5) return ["一緒に貼りました。師匠は、そのまま往来まで出ていきました。"]; adj(st, { hp: -1 }); return ["一緒に貼りました。すぐに見つかり、二人並んで机を持って立たされました。"]; } },
    { label: "まじめに手本を写す", desc: "才↑", apply: (st) => { adj(st, { sai: 2 }); return ["まじめに手本を写しました。字が、少しうまくなりました。"]; } }
  ]) },
  { id: "haikai", when: (s) => s.age >= 40 && s.sai >= 30 && free(s) && s.year >= 1690, build: (s) => ev("俳諧の会", "近所の旦那衆が、俳諧の会に誘ってくれました。五七五の長句と七七の短句を、順に詠みつないでいく遊びです。", [
    { label: "加わる", desc: "縁↑ 才↑ 財↓", apply: (st) => { adj(st, { en: 2, sai: 1, w: -0.1 }); return ["俳諧の会に加わりました。あなたの句は、宗匠に「季の詞が二つ入っている」と言われました。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。"] }
  ], "Wikipedia「松尾芭蕉」（寛永21年＝1644年〜元禄7年＝1694年。俳諧師）／「連句」（長句と短句を詠みつなぐ）／「季語」（「季語」「季題」は近代以降の言い方で、古くは「季の詞」などと言った）") },
  { id: "inkyo_hima", when: (s) => s.flags.inkyo && s.age >= 58, build: (s) => ev("隠居の暮らし", "隠居して、暇があります。跡取りは、口を出すなと言います。", [
    { label: "孫の子守をする", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["孫の子守をしました。孫は、あなたの話の三つめあたりで寝ます。"]; } },
    { label: "やはり家業に口を出す", desc: "縁↓ 財↑", apply: (st) => { adj(st, { en: -2, w: 0.3 }); return ["家業に口を出しました。跡取りは、黙って聞いて、言うとおりにはしませんでした。"]; } },
    { label: "寺参りと念仏で過ごす", desc: "徳↑", apply: (st) => { adj(st, { toku: 3 }); return ["寺参りと念仏で過ごしました。"]; } }
  ]) }
];
// 後日談
const CALLBACKS = [
  { id: "tabiso_y", ev: "tabiso", opt: "泊めて食べさせる", gap: 3, p: 0.12, fx: (s, m) => { adj(s, { toku: 2, en: 2 }); log(s, yearsAgo(s, m) + "に泊めた六部が、また通りかかりました。あのときの礼だと言って、家の前で経を読んでいきました。", "good"); } },
  { id: "tabiso_n", ev: "tabiso", opt: "追い返す", gap: 3, p: 0.06, fx: (s, m) => { adj(s, { toku: -1 }); log(s, yearsAgo(s, m) + "に追い返した六部が、隣村で行き倒れていたと聞きました。", "n"); } },
  { id: "mizu_y", ev: "mizu", opt: "水を譲る", gap: 2, p: 0.7, when: hardYear, fx: (s, m) => { adj(s, { w: 0.8 * sc(s), hp: 3 }); log(s, "不作の年です。" + yearsAgo(s, m) + "に水を譲った隣の家が、「あのときのお返しだ」と米を少し分けてくれました。", "good"); } },
  { id: "mizu_n", ev: "mizu", opt: "夜中にこっそり水を引く", gap: 2, p: 0.7, when: hardYear, fx: (s, m) => { adj(s, { hp: -3, en: -2 }); log(s, "不作の年です。隣の家は、" + yearsAgo(s, m) + "の水のことを忘れていませんでした。米を分けてくれる家は、ありませんでした。", "bad"); } },
  { id: "kanbyo_y", ev: "kanbyo", opt: "看病する", gap: 2, p: 0.5, when: (s) => s.hp < 45, fx: (s, m) => { adj(s, { hp: 7, en: 1 }); log(s, "熱で寝込みました。" + yearsAgo(s, m) + "にあなたが看病した隣の家の者が、今度は粥を作りに来てくれました。", "good"); } },
  { id: "kanbyo_n", ev: "kanbyo", opt: "うつるのを恐れて近づかない", gap: 2, p: 0.5, when: (s) => s.hp < 45, fx: (s, m) => { adj(s, { en: -1 }); log(s, "熱で寝込みました。隣の家は、戸を閉めたままです。" + yearsAgo(s, m) + "のあなたと、同じです。", "bad"); } },
  { id: "kitsune_y", ev: "kitsune", opt: "逃がしてやる", gap: 2, p: 0.06, when: (s) => s.age >= 15 && s.age < 45, fx: (s, m) => { adj(s, { en: 1 }); log(s, "ある夕暮れ、見知らぬ旅の者が一夜の宿を求めてきました。" + yearsAgo(s, m) + "に逃がした狐のことを、少しだけ思い出しました。旅の者は、朝には消えていました。", "n"); } },
  { id: "nusu_y", ev: "nusubito", opt: "米を少し持たせて逃がす", gap: 3, p: 0.12, fx: (s, m) => { adj(s, { toku: 2 }); log(s, "戸口に、米俵がひとつ、黙って置かれていました。" + yearsAgo(s, m) + "の夜のことを、思い出しました。", "good"); } },
  { id: "minou_y", ev: "minou", opt: "肩代わりしてやる", gap: 2, p: 0.5, when: hardYear, fx: (s, m) => { adj(s, { w: 0.6 * sc(s), hp: 3 }); log(s, "不作の年です。" + yearsAgo(s, m) + "に年貢を肩代わりした五人組の家が、今年はあなたの分を少し出してくれました。", "good"); } },
  { id: "tairyo_y", ev: "tairyo", opt: "浦の皆で決まりどおりに分ける", gap: 2, p: 0.6, when: (s) => s.st === "gyomin" && hardYear(s), fx: (s, m) => { adj(s, { w: 0.6, hp: 3 }); log(s, "不漁の年です。" + yearsAgo(s, m) + "の大漁を分け合った浦の者たちが、少しずつ魚を回してくれました。", "good"); } },
  { id: "tairyo_n", ev: "tairyo", opt: "自分の取り分を多くする", gap: 2, p: 0.6, when: (s) => s.st === "gyomin" && hardYear(s), fx: (s, m) => { adj(s, { en: -2 }); log(s, "不漁の年です。浦の者たちは、" + yearsAgo(s, m) + "の大漁の取り分のことを覚えていました。", "bad"); } },
  { id: "ukenin_y", ev: "ukenin", opt: "判を押す", gap: 2, p: 0.15, fx: (s, m) => { adj(s, { w: -0.8 * sc(s), en: -1 }); log(s, yearsAgo(s, m) + "に請け人の判を押した奉公人が、店の金を持って逃げました。請け人として、弁済を求められました。", "bad"); } },
  { id: "ukenin_y2", ev: "ukenin", opt: "判を押す", gap: 6, p: 0.12, fx: (s, m) => { adj(s, { en: 3 }); log(s, yearsAgo(s, m) + "に請け人になった奉公人が、手代に取り立てられたと、昔なじみが礼を言いに来ました。", "good"); } },
  { id: "sutego_y", ev: "sutego", opt: "引き取って育てる", gap: 12, p: 0.4, when: (s) => s.children.some(c => c.adopted && c.alive), fx: (s, m) => { adj(s, { en: 2, toku: 2 }); log(s, yearsAgo(s, m) + "に門口で拾った子が、もう一人前の働き手になりました。拾った日のことは、本人には言っていません。たぶん、知っています。", "good"); } },
  { id: "koban_y", ev: "koban", opt: "番屋に届ける", gap: 3, p: 0.08, fx: (s, m) => { adj(s, { en: 3 }); log(s, yearsAgo(s, m) + "に落とし物を届けた相手が、商いの口を回してくれました。", "good"); } },
  { id: "kusu_y", ev: "kusu", opt: "少しくすねる", gap: 1, p: 0.15, when: (s) => s.flags.hoko, fx: (s, m) => { adj(s, { en: -4 }); s.rp = Math.max(0, (s.rp || 0) - 6); log(s, yearsAgo(s, m) + "に帳場の銭をくすねたことが、帳面の締めで分かりました。番頭さんの目が、それきり冷たくなりました。", "bad"); } },
  { id: "kusu_n", ev: "kusu", opt: "我慢する", gap: 1, p: 0.12, when: (s) => s.flags.hoko, fx: (s, m) => { adj(s, { en: 3 }); log(s, "帳場の銭が合わず、丁稚が皆疑われました。" + yearsAgo(s, m) + "に我慢したあなたは、疑われずに済みました。" + gainRp(s, 3), "good"); } },
  { id: "deshi_y", ev: "deshi", opt: "弟子にする", gap: 6, p: 0.2, fx: (s, m) => { adj(s, { en: 3, toku: 2 }); log(s, yearsAgo(s, m) + "に弟子にした子が、一人前になりました。経の節回しが、あなたにそっくりです。", "good"); } },
  { id: "katakiuchi_y", ev: "katakiuchi", opt: "助太刀に行く", gap: 4, p: 0.25, fx: (s, m) => { adj(s, { en: 4 }); log(s, yearsAgo(s, m) + "に助太刀した敵討ちの相手が、ようやく見つかったと知らせが来ました。もう年老いて、刀も持てない男だったそうです。", "n"); } },
  { id: "kishomon_y", ev: "kishomon", opt: "起請文を書く", gap: 2, p: 0.3, when: (s) => s.st === "yujo", fx: (s, m) => { adj(s, { en: -1 }); log(s, yearsAgo(s, m) + "に起請文を渡した客が、別の見世の遊女とも同じ約束をしていたと聞きました。おあいこです。", "n"); } },
  { id: "fuji_y", ev: "fuji", opt: "講に入って、富士に登る", gap: 3, p: 0.2, when: hardYear, fx: (s, m) => { adj(s, { hp: 3 }); log(s, "苦しい年です。富士講の仲間が、講の積立てから米を回してくれました。", "good"); } },
  { id: "kenka_y", ev: "kenka", opt: "間に入って収める", gap: 3, p: 0.2, fx: (s, m) => { adj(s, { en: 3 }); log(s, yearsAgo(s, m) + "の祭りの喧嘩を収めたことを覚えていた町内の者たちが、あなたを寄り合いの世話役に推しました。", "good"); } },
  { id: "terako_y", ev: "terako", opt: "通わせる", gap: 8, p: 0.3, when: (s) => s.children.some(c => c.tenarai && c.alive), fx: (s, m) => { adj(s, { en: 2 }); log(s, "手習いに通わせた子が、あなたの代わりに証文を読んでくれるようになりました。読み上げを聞いて、借りの額に初めて気づきました。", "n"); } },
  // 財の損・失脚の後日談（釣り合いの調整で足したもの）
  { id: "kaji_cb", ev: "sonshitsu", opt: "kaji", gap: 3, p: 0.2, fx: (s, m) => { adj(s, { en: 1 }); log(s, yearsAgo(s, m) + "の火事のあと建て直した蔵は、壁の土を厚くし、戸の目塗りの土も手元に置くようにしました。近所の者が、それを真似し始めました。", "n"); } },
  { id: "mushin_cb", ev: "sonshitsu", opt: "mushin", gap: 4, p: 0.2, fx: (s, m) => { if (R() < 0.4) { adj(s, { w: 0.5 * sc(s), en: 2 }); log(s, yearsAgo(s, m) + "に金を出した相手が、少しずつ返しに来るようになりました。全部は無理だと、本人も言っています。", "good"); } else { adj(s, { w: -0.3 * sc(s) }); log(s, yearsAgo(s, m) + "に金を出した相手が、また来ました。前の分の話は、出ませんでした。", "bad"); } } },
  { id: "goyo_cb", ev: "goyokin", opt: "1761", gap: 5, p: 0.3, fx: (s, m) => { adj(s, { w: 0.05 * sc(s) }); log(s, yearsAgo(s, m) + "に差し出した御用金の利子が、ほんの少しだけ届きました。元金が返るという話は、聞きません。", "n", GOYO_SRC); } },
  { id: "uchi_cb", ev: "uchikowasare", opt: "u", gap: 2, p: 0.5, when: hardYear, fx: (s, m) => { adj(s, { toku: 2, en: 3, w: -0.3 * sc(s) }); log(s, "米の値が上がる年です。" + yearsAgo(s, m) + "に店を打ちこわされてから、こういう年は店先で米を安く売り、粥を施すことにしています。今年は、誰も押し寄せてきませんでした。", "n"); } },
  { id: "kien_cb", ev: "kien", opt: "k", gap: 2, p: 0.4, fx: (s, m) => log(s, yearsAgo(s, m) + "の棒引きのあと、札差の仲間うちでは、旗本・御家人に貸す金を絞っています。借りに来た旗本の用人が、帰り道で舌打ちしていました。", "n", "Wikipedia「棄捐令」（棄捐令のあと、札差の貸し渋りが始まった）") },
  { id: "kotowari_cb", ev: "okotowari", opt: "1", gap: 4, p: 0.3, fx: (s, m) => log(s, yearsAgo(s, m) + "にお断りをしてきた大名家から、また金を借りたいと使いが来ました。使いの者は、前のことには一言も触れませんでした。", "n") },
  { id: "kaieki_cb", ev: "kaieki", opt: "1", gap: 5, p: 0.25, fx: (s, m) => { adj(s, { en: 1 }); log(s, yearsAgo(s, m) + "に改易になった主家の旧臣と、町で行き会いました。仕官の口が見つかった者は、まだ一人もいないそうです。", "n"); } },
  { id: "shikkyaku_cb", ev: "shikkyaku", opt: "1", gap: 4, p: 0.2, fx: (s, m) => { adj(s, { en: 2 }); log(s, yearsAgo(s, m) + "にあなたを追い落とした相手が、今度は自分が役を追われたと聞きました。少しだけ、酒がうまく感じました。", "n"); } },
];
EVENTS.push(
  { p: 0.03, when: (s) => s.age >= 12 && isCity(s) && s.year >= 1665, src: "Wikipedia「宗門改」（江戸中期以降は人別改と事実上統合され、宗門人別改帳となった）", fx: (s) => log(s, "町の人別改がありました。大家が帳面を持って長屋を回り、名と年と檀那寺を聞いていきました。去年と同じことを聞かれ、去年と同じことを答えました。", "n") },
  { p: 0.025, when: (s) => s.age >= 15 && !isCity(s) && s.year >= 1661 && (s.flags.joka || vill(s)), src: "Wikipedia「藩札」（最初の藩札は通説では1661年の福井藩。以後、各藩が発行した）", fx: (s) => log(s, pick(["給金の一部を、藩札で渡されました。城下では使えますが、隣の国では紙切れです。", "藩札の値打ちが下がったという噂で、両替屋の前に人だかりができていました。"]), "n") },
  { p: 0.025, when: (s) => s.age >= 15 && free(s) && commoner(s), src: "Wikipedia「伊勢参り」（お伊勢講で旅費を積み立て、代表がくじなどで参詣した）", fx: (s) => { adj(s, { en: 1, w: -0.1 }); log(s, "伊勢講の寄り合いで、今年の掛け金を出しました。くじで選ばれた者が、皆の分まで伊勢に参ってきます。今年も、あなたではありませんでした。", "n"); } },
  { p: 0.02, when: (s) => s.age >= 6 && !["yujo", "so"].includes(s.st), src: "Wikipedia「盆踊り」（江戸時代には盛況しすぎて、幕府が場所や時間を規制するほどだった）", fx: (s) => { adj(s, { en: 1 }); log(s, "盆踊りの輪に加わりました。夜更けまで踊っていたら、見回りの者が、もう帰れと言いに来ました。", "good"); } },
  { p: 0.03, when: (s) => vill(s) && s.sex === "f" && s.age >= 12 && ["kanto", "tokai", "tohoku"].includes(s.region) && s.year >= 1700, src: "Wikipedia「養蚕」（江戸幕府は養蚕を推奨し、諸藩も殖産に努めた。農家の貴重な現金収入源で、蚕は「お蚕様」と呼ばれた）", fx: (s) => { adj(s, { w: 0.4, hp: -1 }); log(s, "春から、お蚕様の世話で寝る暇もありませんでした。桑の葉を食む音が、夜通し家じゅうに響いていました。繭は、いい値で売れました。", "good"); } },
  { p: 0.025, when: (s) => vill(s) && s.age >= 12 && ["kinai", "tokai", "saigoku"].includes(s.region), fx: (s) => { adj(s, { w: 0.3 }); log(s, "畑の綿を摘みました。白い綿の実は、町の問屋に売れます。", "n"); } },
  { p: 0.025, when: (s) => vill(s) && s.age >= 20 && s.year >= 1789, src: "Wikipedia「寛政の改革」（囲米：飢饉に備えて各地に社倉・義倉を築かせ、穀物を備蓄させた）", fx: (s) => { adj(s, { w: -0.2 }); log(s, "飢饉に備えて、村の蔵に籾を納めました（囲米）。いつか自分たちが食べる米だと言われても、今年の腹は減ります。", "n"); } },
  { p: 0.02, when: (s) => isCity(s) && s.age >= 15, src: "Wikipedia「心中」（江戸幕府は心中を「相対死」と呼んで厳しく取り締まり、死んだ者の葬儀を禁じ、生き残った者を罰した）", fx: (s) => log(s, "近所の若い男女が、心中したそうです。お上は、心中した者の亡骸を弔うことを許しません。母親たちは、こっそり経を上げていました。", "bad") },
  { p: 0.02, when: (s) => isCity(s) && s.age >= 15 && s.st !== "yujo", src: "Wikipedia「敵討」（親など尊属の仇を討つ場合に限り、届け出のうえで認められた）", fx: (s) => log(s, "どこかの侍が、何年も探し続けた父の仇を、ついに討ったそうです。瓦版が、飛ぶように売れていました。", "n") },
  { p: 0.02, when: (s) => isCity(s) && s.age >= 6, src: "Wikipedia「長屋」（井戸は神田上水などから引いた水道の取水口だった）", fx: (s) => { adj(s, { hp: -1 }); log(s, "長屋の井戸の水が、何日か濁りました。水を売りに来る者から、高い水を買いました。", "n"); } },
  { p: 0.02, when: (s) => s.age >= 5 && s.age < 13, fx: (s) => log(s, pick(["正月、親類の家を回って、お年玉に小さな餅をもらいました。", "七夕に、短冊に字を書いて笹に結びました。字が読める人は、あまりいません。", "近所の子と、竹馬で競争しました。"]), "good") },
  { p: 0.03, when: (s) => s.st === "bushi" && s.sex === "m" && s.age >= 15 && s.age <= 20 && !isCity(s), src: "Wikipedia「藩校」（藩士の子弟は皆入学させられた。主な試験は四書の漢文を読み上げる素読吟味）", fx: (s) => { adj(s, { sai: 2 }); log(s, "藩校で、素読吟味を受けました。四書の一節を、三回読み上げます。意味は聞かれません。読み間違えないことが、大事です。" + gainRp(s, 2), "n"); } },
  { p: 0.03, when: (s) => s.st === "bushi" && s.sex === "f" && s.married && s.spouseAlive && s.age >= 16 && s.age < 40, fx: (s) => log(s, pick(["姑に、膳の並べ方が実家のやり方だと言われました。", "夫の上役の奥方への挨拶回りで、一日が終わりました。"]) + gainRp(s, 1.5), "n") },
  { p: 0.03, when: (s) => s.st === "ashigaru" && s.age >= 16 && !isCity(s), src: "Wikipedia「参勤交代」", fx: (s) => { adj(s, { hp: -2 }); log(s, "殿の参勤の行列で、江戸まで荷を担ぎました。江戸の屋敷の長屋で、一年、国の言葉を笑われながら過ごしました。" + gainRp(s, 1.5), "n"); } },
  { p: 0.03, when: (s) => s.st === "ronin" && s.age >= 20 && lvOf(s, "ronin") >= 1, fx: (s) => { adj(s, { w: 0.3, en: 1 }); log(s, "手習いの子が、また三人増えました。束脩の代わりに、大根を持ってきた子もいます。" + gainRp(s, 1), "n"); } },
  { p: 0.03, when: (s) => s.st === "shokunin" && s.age >= 15, fx: (s) => log(s, pick(["道具を研ぎ直しました。道具の手入れを見れば、腕が分かると親方は言います。", "仲間の寄り合いで、手間賃の値上げが話し合われました。決まったのは、次の寄り合いの日取りだけでした。"]) + gainRp(s, 1), "n") },
  { p: 0.03, when: (s) => s.st === "geino" && s.age >= 15, fx: (s) => { adj(s, { hp: -1 }); log(s, "旅回りの一座で、宿場から宿場へ歩きました。どの宿場にも、芝居を待っている子どもがいました。", "n"); } },
  { p: 0.03, when: kawa, src: "Wikipedia「穢多」（草履・雪駄づくりとその販売などを家業として独占した）", fx: (s) => { adj(s, { w: 0.3 }); log(s, "作った雪駄が、町の店でよく売れました。履く人は、作った者のことを知りません。", "n"); } },
  { p: 0.03, when: (s) => hin(s) && hardYear(s), src: "Wikipedia「非人」（野非人＝無宿は、飢饉などになると一挙にその数が増えた）", fx: (s) => { adj(s, { hp: -2 }); log(s, "凶作で、村を追われた人たちが町に流れ込み、勧進の持ち場に人があふれました。家々の出してくれる米は、増えません。", "bad"); } },
  { p: 0.03, when: (s) => s.st === "yujo" && lvOf(s, "yujo") >= 2, src: "Wikipedia「遊女」（格子女郎の名は、張見世の格子の最前列に陣取ったことから）", fx: (s) => log(s, "夕方から、見世の格子の内に並んで座りました。通りを行く客が、格子越しにこちらを品定めしていきます。", "n") },
  { p: 0.02, when: (s) => s.st === "chonin" && s.flags.hoko && s.sex === "m" && lvOf(s, "hoko") >= 1, fx: (s) => { adj(s, { w: 0.3 }); log(s, "生まれて初めての給金で、母に櫛を買いました。藪入りの日に渡すつもりです。", "good"); } },
  { p: 0.025, when: (s) => s.st === "gyomin" && s.age >= 15, src: "Wikipedia「干鰯」（房総半島などで多く作られ、肥料として売られた）", fx: (s) => log(s, "浜一面に、鰯を干しました。干鰯は、遠くの村の畑の肥やしとして売られていきます。鰯は、自分で食べるより、畑に食べさせるほうが高く売れます。", "n") },
  { p: 0.02, when: (s) => s.st === "kuge" && s.age >= 15, fx: (s) => log(s, "家の台所が苦しく、儀式に着る装束を新調できませんでした。父の代の装束を、繕って着ました。", "n") },
  { p: 0.02, when: (s) => s.st === "so" && s.sex === "m" && s.age >= 20, src: "Wikipedia「寺請制度」", fx: (s) => log(s, "檀家の娘が奉公に出るので、寺請証文を書きました。この者は当寺の檀家に紛れなく、キリシタンではない、と。娘の顔は、葬式で一度見ただけでした。" + gainRp(s, 1), "n") },
  { p: 0.02, when: (s) => s.st === "shinshoku" && (s.flags.shinKind || tierId(s)) === "shake" && s.age >= 15 && s.year >= 1665, src: "Wikipedia「吉田神道」", fx: (s) => log(s, "京の吉田家に、装束を許してもらう願いを出しました。許しの書付の礼金は、祭りの賽銭の何年分かです。", "n") },
  { p: 0.02, when: (s) => s.st === "mushuku" && s.age >= 15, fx: (s) => { adj(s, { en: 1 }); log(s, "同じ橋の下で寝る男と、身の上話をしました。二人とも、本当のことは半分しか言いませんでした。", "n"); } },
  { p: 0.02, when: (s) => s.age >= 15 && free(s), fx: (s) => { adj(s, { w: -0.1 }); log(s, "質屋に、冬の着物を預けて、夏の着物を請け出しました。季節ごとに、着物が質屋と家を行き来します。", "n"); } },
  { p: 0.02, when: (s) => s.age >= 15 && free(s), fx: (s) => log(s, "両替屋で、小判を銭に替えてもらいました。手数料を引かれて、少し損をした気がしました。小判を持っていたのは、それきりでした。", "n") },
  { p: 0.02, when: (s) => s.age >= 30 && free(s) && s.children.length >= 1, fx: (s) => { adj(s, { toku: 1 }); log(s, "盆に、檀那寺の墓に参りました。先祖の名を刻んだ石の数が、年ごとに増えていきます。", "n"); } },
  { p: 0.012, when: (s) => s.age >= 15 && !isCity(s), fx: (s) => log(s, "村に旅芸人の一座が来て、鎮守の境内で芝居を見せました。悪役が出てくると、年寄りたちが本気で怒っていました。", "good") },
  { p: 0.015, when: (s) => s.age >= 15 && s.st !== "yujo", fx: (s) => { adj(s, { w: -0.2 }); log(s, "目の調子が悪くなり、眼鏡を買いました。よく見えるようになると、家の傷みがよく見えました。", "n"); } },
  { p: 0.015, when: (s) => s.age >= 20 && free(s), fx: (s) => log(s, "遠い国から来た薬売りが、去年置いていった薬の使った分だけ代金を取り、新しい薬を置いていきました。", "n") }
);
HIST.push(
  { y: 1788, reg: ["kamigata"], tags: ["disaster"], t: "正月の未明、京の鴨川の東から出た火が、強い風にあおられて洛中に広がり、御所も二条城も焼けました。京の町の八割が灰になったといいます（天明の大火）。", k: "hist", src: "Wikipedia「天明の大火」（天明8年1月30日＝1788年3月7日。御所・二条城・京都所司代などを焼失し、京都市街の8割以上が灰燼に帰した。団栗焼け）", fx: (s) => { addRisk(s, 0.02, "天明の大火", "火の粉は、鴨川を越えてきました。"); s.wealth *= 0.6; } }
);
SMALL.push(
  { id: "kashihon", when: (s) => isCity(s) && s.age >= 12 && free(s), build: (s) => ev("貸本屋", "貸本屋が、背中に本を高く積んで長屋を回ってきました。新しい読み本が入ったそうです。", [
    { label: "借りて読む", desc: "才↑ 財↓", apply: (st) => { adj(st, { sai: 2, w: -0.05 }); return ["借りて、夜なべして読みました。続きが気になって、翌日の仕事に身が入りませんでした。"]; } },
    { label: "字が読めないので、絵だけ見る", desc: "何も起きない", apply: () => ["絵だけ見せてもらいました。話は、絵から想像しました。たぶん、本より面白い話になっていました。"] }
  ], "Wikipedia「貸本屋」（江戸時代の庶民は、本を買うよりも貸本屋や行商人から借りて読むことが多かった）") },
  { id: "kosatsu", when: (s) => s.sai >= 30 && s.age >= 15 && free(s) && commoner(s), build: (s) => ev("高札の読み上げ", "村の辻（町の木戸）に、新しい高札が立ちました。字の読めない人たちが、あなたに読んでくれと集まってきました。", [
    { label: "読んで聞かせる", desc: "縁↑", apply: (st) => { adj(st, { en: 3 }); return ["読んで聞かせました。難しい言葉は、分かりやすく言い換えました。言い換えすぎて、少し意味が変わったかもしれません。"]; } },
    { label: "名主（町役人）に聞けと言う", desc: "何も起きない", apply: () => ["名主に聞けと言いました。名主も、読めない字があったそうです。"] }
  ]) },
  { id: "nazukeoya", when: (s) => s.age >= 30 && free(s) && s.en >= 30, build: (s) => ev("名付け親", "近所に子が生まれ、あなたに名付け親になってほしいと頼まれました。", [
    { label: "引き受ける", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 3, w: -0.2 }); return ["引き受けて、祝いの品を持っていきました。その子は、あなたを見るたびに泣きます。"]; } },
    { label: "畏れ多いと断る", desc: "何も起きない", apply: () => ["畏れ多いと断りました。"] }
  ]) },
  { id: "nisemono", when: (s) => (isCity(s) || s.flags.joka) && s.age >= 15 && free(s) && s.st !== "so", build: (s) => ev("掘り出し物", "市で、古道具屋が「さる大名家から出た茶碗」を安く売っています。", [
    { label: "買う", desc: "財↓ 運しだい", apply: (st) => { adj(st, { w: -0.4 }); if (R() < 0.1) { adj(st, { w: 2 }); return ["買いました。目利きに見せたら、本物でした。"]; } return ["買いました。目利きに見せたら、昨日焼いたものだと言われました。"]; } },
    { label: "買わない", desc: "何も起きない", apply: () => ["買いませんでした。"] }
  ]) },
  { id: "hokora", when: (s) => !isCity(s) && s.age >= 20 && free(s), build: (s) => ev("道ばたの祠", "村はずれの道祖神の祠が、大風で傾いてしまいました。", [
    { label: "直す", desc: "徳↑ 体↓", apply: (st) => { adj(st, { toku: 2, hp: -1 }); return ["石を積み直して、祠を直しました。通りがかった旅人が、手を合わせていきました。"]; } },
    { label: "誰かが直すだろう", desc: "何も起きない", apply: () => ["そのままにしました。ひと月後、誰かが直していました。"] }
  ]) },
  { id: "kitsunetsuki", when: (s) => s.age >= 20 && free(s), build: (s) => ev("狐憑き", "近所の娘が、急に訳の分からないことを口走るようになりました。狐が憑いたのだと皆が言い、祈祷師を呼ぶ相談をしています。", [
    { label: "祈祷の費えを出し合う", desc: "財↓ 縁↑", apply: (st) => { adj(st, { w: -0.2, en: 2 }); return ["祈祷の費えを出し合いました。祈祷師は、狐を追い出したと言いました。娘は、ひと月ほどで落ち着きました。"]; } },
    { label: "医者に診せたらどうかと言う", desc: "才↑ 縁↓", apply: (st) => { adj(st, { sai: 1, en: -1 }); return ["医者に診せたらどうかと言いました。狐の前で、そんなことを言うものではないと叱られました。"]; } }
  ]) },
  { id: "gennen_iwai", once: true, when: (s) => s.age === 60 || s.age === 61, build: (s) => ev("還暦", "数えで六十一。生まれた年の干支が、ひと回りして戻ってきました。家の者が、祝いをしたいと言っています。", [
    { label: "祝ってもらう", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 3, w: -0.3 * sc(st) }); return ["赤い頭巾をかぶせられ、祝ってもらいました。この時代、六十まで生きる人は多くありません。"]; } },
    { label: "大げさなことはするなと言う", desc: "何も起きない", apply: () => ["大げさなことはするなと言いました。家の者は、こっそり赤飯を炊いていました。"] }
  ]) },
  { id: "bushi_jikka", when: (s) => s.st === "bushi" && s.sex === "f" && s.married && s.spouseAlive && s.age >= 17 && s.age < 35, build: (s) => ev("実家の便り", "実家から、母が病だと便りが来ました。嫁いだ身で帰るには、夫と姑の許しが要ります。", [
    { label: "許しを願い出て、見舞いに帰る", desc: "徳↑ 縁↓（婚家で）", apply: (st) => { adj(st, { toku: 3, en: -1 }); return ["許しを得て、三日だけ実家に帰りました。母は、あなたの顔を見て少し元気になりました。"]; } },
    { label: "文と薬を送る", desc: "徳↑", apply: (st) => { adj(st, { toku: 1 }); return ["文と薬を送りました。"]; } }
  ]) },
  { id: "kuge_shakkin", when: (s) => s.st === "kuge" && s.sex === "m" && s.age >= 25, build: (s) => ev("町人からの借金", "家の台所が苦しく、出入りの商人から金を借りる話が出ています。商人は、利息の代わりに、あなたの家の名を店の看板に使いたいそうです。", [
    { label: "名を貸して借りる", desc: "財↑ 縁↓", apply: (st) => { st.wealth += 2 * sc(st); adj(st, { en: -2 }); return ["名を貸して、金を借りました。商人の店の看板に、あなたの家の名が小さく入りました。"]; } },
    { label: "家の名は売れないと断る", desc: "体面は守れる", apply: (st) => { adj(st, { hp: -1 }); return ["断りました。その冬、火鉢の炭を一つ減らしました。"]; } }
  ]) },
  { id: "matsuri_kenka", when: (s) => s.st === "shinshoku" && (s.flags.shinKind || tierId(s)) === "shake" && s.age >= 20, build: (s) => ev("神輿の順番", "祭りの神輿の担ぎ手の順番で、氏子の二つの村が揉めています。", [
    { label: "くじで決めさせる", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["くじで決めさせました。負けた村は、来年は勝つと言っています。"]; } },
    { label: "古い記録を調べて決める", desc: "才↑", apply: (st) => { adj(st, { sai: 2, en: 1 }); return ["社の古い記録を調べて、昔の順番に従わせました。記録を書いた先祖に、感謝しました。" + gainRp(st, 2)]; } }
  ]) },
  { id: "onnagata", when: (s) => s.st === "geino" && s.sex === "m" && (s.flags.geinoKind || tierId(s)) === "yakusha" && s.age >= 15, build: (s) => ev("役柄", "座元が、あなたに女方の役を勧めています。立役で通すなら、しばらく端役が続くそうです。", [
    { label: "女方を務める", desc: "芸の評判↑ 才↑", apply: (st) => { adj(st, { sai: 2 }); return ["女方を務めることにしました。普段の立ち居振る舞いまで、女らしくするよう言われました。" + gainRp(st, 3)]; } },
    { label: "立役で通す", desc: "体↑", apply: (st) => { adj(st, { hp: 1 }); return ["立役で通すことにしました。端役の侍として、毎日斬られています。"]; } }
  ], "Wikipedia「歌舞伎」（延宝8年＝1680年ごろまでに立役・女方などの役柄が出そろった）") },
  { id: "hinin_hennyu", once: true, when: (s) => s.st === "mushuku" && s.age >= 15, build: (s) => ev("野非人の取り締まり", "見回りの者に捕まりました。元の村に返すか、非人小屋の頭に預けるかを決めると言われています。", [
    { label: "元の村に返してもらう", desc: "故郷に戻る", apply: (st) => { st.st = ["hyakusho", "gyomin", "chonin", "shokunin"].includes(st.birthStatus) ? st.birthStatus : "hyakusho"; if (st.st === "chonin") st.flags.hoko = 0; st.region = st.birthRegion; adj(st, { en: -3 }); return ["元の村に送り返されました。名主の家で、人別帳に名を戻してもらいました。"]; } },
    { label: "非人小屋に入る", desc: "抱非人になる", apply: (st) => { st.st = "kawata"; st.flags.kawaKind = "hinin"; setLv(st, "hinin", 0); return ["非人小屋の頭に預けられ、抱非人になりました。屋根のある所で眠れるのは、久しぶりです。"]; } }
  ], "Wikipedia「非人」（野非人＝無宿は取締の対象で、捕まると元の居所に返されるか、抱非人に編入された）") },
  { id: "kamuro_sewa", when: (s) => s.st === "yujo" && lvOf(s, "yujo") >= 2, build: (s) => ev("妹分の禿", "廓に、新しく十にもならない娘が売られてきました。楼主が、あなたの妹分の禿にすると言っています。", [
    { label: "面倒を見る", desc: "徳↑ 縁↑", apply: (st) => { adj(st, { toku: 3, en: 2 }); return ["禿の面倒を見ることにしました。字と行儀を教え、夜は同じ布団で寝ました。この子の着物代も、あなたの借りに書き足されます。"]; } },
    { label: "楼主に任せる", desc: "何も起きない", apply: () => ["楼主に任せました。"] }
  ], "Wikipedia「遊女」（禿は廓に売られてきた12歳以下の童女で、付き人をしながら学んだ）／「吉原遊廓」（妹分の禿や新造の養育費は遊女の自己負担だった）") },
  { id: "nengu_genmen", when: (s) => s.st === "hyakusho" && s.age >= 25 && hardYear(s) && lvOf(s, "hyakusho") >= 1, build: (s) => ev("年貢の減免願い", "今年の不作で、年貢を納めきれない家が多く出そうです。名主の家で、代官所に年貢の減免を願い出る相談をしています。", [
    { label: "願書に名を連ねる", desc: "縁↑ 運しだい", apply: (st) => { adj(st, { en: 2 }); if (R() < 0.45) { adj(st, { w: 0.6 * sc(st) }); return ["願書に名を連ねました。年貢の一部が、免じられました。"]; } return ["願書に名を連ねましたが、願いは聞き届けられませんでした。"]; } },
    { label: "黙って納める", desc: "財↓", apply: (st) => { adj(st, { w: -0.5 * sc(st) }); return ["黙って納めました。"]; } }
  ], "Wikipedia「庄屋」（年貢の減免など、村民の請願を領主に取り次ぐのも庄屋の役目だった）") },
  { id: "kakimono", when: (s) => s.st === "ashigaru" && s.sex === "m" && s.age >= 18 && s.sai >= 20, build: (s) => ev("物書きの手伝い", "番所の帳面付けが追いつかず、字の書ける者を探しています。", [
    { label: "手伝う", desc: "才↑ 奉公の功↑", apply: (st) => { adj(st, { sai: 2 }); return ["帳面付けを手伝いました。字が、上役の目に留まりました。" + gainRp(st, 3)]; } },
    { label: "字は苦手だと断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ], "Wikipedia「足軽」（物書き足軽と呼ばれる下級事務員にも用いられた）") },
  { id: "oshi_kyaku", when: (s) => s.st === "shinshoku" && (s.flags.shinKind || tierId(s)) === "oshi" && s.age >= 15, build: (s) => ev("参宮の客", "遠い国の講の一行が、宿代の値引きを頼んできました。ほかの御師の家に移ると言っています。", [
    { label: "値引きして泊める", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 2, w: -0.2 }); return ["値引きして泊めました。一行は、来年も来ると約束しました。" + gainRp(st, 2)]; } },
    { label: "決まりの宿代でもてなす", desc: "財↑ 縁↓", apply: (st) => { adj(st, { w: 0.3, en: -1 }); return ["決まりの宿代で、決まりのもてなしをしました。"]; } }
  ], "Wikipedia「御師」") },
  { id: "kawata_kaimono", when: (s) => s.st === "kawata" && s.age >= 15, build: (s) => ev("町の店で", "町の店で、品物を買おうとしました。店の者は、あなたの身なりを見ると、急に口数が少なくなりました。かわたの者と町の人との交わりには、さまざまな制限が設けられています。", [
    { label: "黙って受け取る", desc: "何も起きない", apply: (st) => { adj(st, { hp: -1 }); return ["黙って買いました。"]; } },
    { label: "村の中の店で買うことにする", desc: "財↓ わずか", apply: (st) => { adj(st, { w: -0.1, en: 1 }); return ["それからは、村の中の店で買うことにしました。少し高くても。"]; } }
  ], "Wikipedia「穢多」（一般人との交際や居住地を制限された）") },
  { id: "noren_yome", when: (s) => s.st === "chonin" && s.flags.noren && !s.married && s.sex === "m", build: (s) => ev("番頭あがりの縁談", "暖簾分けで店を持ったら、すぐに縁談が来ました。主家の旦那が、遠縁の娘を世話したいそうです。", [
    { label: "旦那の世話で嫁を取る", desc: "結婚する 縁↑", apply: (st) => { const l = marryNow(st, false); adj(st, { en: 3 }); return l.concat(["主家とのつながりが、また一つ増えました。"]); } },
    { label: "自分で探すと断る", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["自分で探すと断りました。四十を過ぎて、探し方が分かりません。"]; } }
  ], "Wikipedia「丁稚」（丁稚になった者は生涯未婚率が高かった）") }
);

/* ---------------- 手触り：賭けどころ・くぐり抜けたもの・小さな喜び・江戸らしい出来事（feel） ---------------- */
// 賭けどころ：数年に一度、その時代・身分・年齢・地域に合った、重みのある選択。結果はその場で出るものと、何年か後に後日談で返ってくるものがある
// 確率と額はゲーム上の割り切り。財が膨らみ続けないよう、どの賭けも見込みの得はほとんどない
const KAKE_GAP = 2, KAKE_P = 0.8;
const kkKid = (s, a0, a1, sex, test) => s.children.find(c => c.alive && !c.out && s.year - c.y >= a0 && s.year - c.y <= a1 && (!sex || c.sex === sex) && (!test || test(c)));
const kkCommon = (s) => ["hyakusho", "chonin", "shokunin", "gyomin"].includes(s.st);
const kkRich = (s) => richCho(s) || richMura(s) || ((s.st === "chonin" || s.st === "hyakusho") && s.wealth > 6 * sc(s));
const KK = {
  hoko: ["仲介を頼み、町の大店に奉公に出す", "家に置いて、家業を手伝わせる"],
  ninjin: ["借りてでも、朝鮮人参を買う", "身の丈の薬で、看病する"],
  iseko: ["代参を引き受けて、伊勢へ発つ", "くじを譲る"],
  yake: ["同じ場所に建て直す", "場末の安い借家に移る", "材木を買い込み、普請を請け負う側に回る", "決まりより高い手間賃で、普請を掛け持ちする"],
  kura: ["蔵を開けて、粥を施す", "値の上がった米を売る", "蔵を閉じて、静かにやり過ごす"],
  shinden: ["人手も金も出して、開墾に加わる", "見送る"],
  wata: ["畑を綿に替え、干鰯を買い入れる", "米と麦のままにする"],
  oie: ["筋目を通す古参の重臣に付く", "殿の側近たちに付く", "どちらにも付かない"],
  kaikaku: ["改革の掛を引き受ける", "病を理由に辞退する"],
  yugaku: ["借りてでも、塾へ送り出す", "家に留める"],
  kaicho: ["江戸に本尊を運んで、出開帳をする", "地元で居開帳をして、信者に頼る"],
  shichi: ["田を一枚、質に入れて借りる", "親類に頭を下げて借りる", "耐えて働く"],
  oki: ["舟を出す", "浜で待つ"],
  kashi: ["証文を取って貸す", "断る"],
  dozo: ["土蔵を建てる", "床下に穴蔵を掘る", "火事は運しだいと割り切る"]
};
const KAKE_SRC = {
  hoko: "Wikipedia「丁稚」（10歳前後で住み込み、紹介者の仲介と保証人が要った。本名でなく「＊松」「＊吉」と呼ばれた。藪入りに実家へ帰れた。奉公の年季は10年近いこともあり、そのあと半数程度が手代になった）",
  ninjin: "Wikipedia「朝鮮人参」（慣用句「人参飲んで首くくる」：高価な人参を服用して病は治ったが、支払いに窮して首を吊ってしまう。身分不相応なことをして破滅するたとえ）",
  iseko: "Wikipedia「伊勢参り」（お伊勢講：講の者が定期的にお金を出し合い、代表者の旅費とした。代表者はくじ引きで決め、伊勢では代参者として皆の分も祈った）",
  yake: "Wikipedia「江戸の火事」（大火の後は物価が上がり、幕府は町触で値上げを禁じ、職人の賃金に上限を定めて、目に余るものは処罰した。明暦の大火後に材木を大量に買い付けて普請を請け負った河村瑞賢のように、大火を契機に富を築く商人もいた。裕福な商家は、家1軒分の資材を材木屋に預けておくこともあった）",
  kura: "Wikipedia「打ちこわし」（享保年間のころ、富裕な町人による町方施行が成立し、富者は飢饉や災害の時には率先して米の施しなどを行って弱者を救うべきだという「仁政」の考えが生まれた。この責務を果たせない富者は不徳として糾弾された）",
  shinden: "Wikipedia「新田開発」（江戸時代初期の17世紀以降、新田開発が進んだ。村全体で資金と労力を出し合う村請新田もあった。開発の後は数年間年貢が免除される「鍬下年期」があった。新田は定期的な川除普請を余儀なくされた）",
  wata: "Wikipedia「商品作物」（江戸時代中期以降、木綿や菜種が商品作物として盛んに栽培された。幕府は当初、田畑勝手作禁止令を出していた）／「木綿」（江戸時代に入ると栽培が急速に拡大し、とくに畿内で盛んになった）／「干鰯」",
  oie: "Wikipedia「お家騒動」（家臣間の対立や家督相続をめぐる大名家の内紛。家中で解決するのがならわしだったが、江戸時代初期には幕府が介入して改易・減封・転封の処置を下した。19世紀はじめの仙石騒動を最後に、幕府は介入しなくなった）",
  kaikaku: "Wikipedia「藩政改革」（財政の窮乏した諸藩は倹約や産業開発の改革を行った。米沢藩では上杉治憲〈鷹山〉の在職中の改革が失敗し、のちの改革が成功した。姫路藩の家老河合道臣は、反対派の巻き返しで一度は失脚した）",
  yugaku: "Wikipedia「咸宜園」（1805年、豊後日田に開かれた全寮制の私塾。身分を問わず男子はいつでも入塾でき、80年間の入門者は約4,800人）／「適塾」（1838年、緒方洪庵が大坂船場に開いた蘭学の私塾。卒塾生は1000名を超えた）",
  kaicho: "Wikipedia「開帳」（江戸時代の開帳は、ほとんどが寺社の維持のための助成開帳だった。他所に出向いて行う出開帳もあり、成田山新勝寺は本尊を江戸に出張して開帳した。境内には露店や見世物がならび、きわめて繁華だった）",
  shichi: "Wikipedia「田畑永代売買禁止令」（1643年。飢饉による百姓の没落を防ぐために田畑の永代売を禁じたが、質流れなどで実際上は江戸時代を通じて土地の売買が行われた）",
  oki: "Wikipedia「干鰯」（房総半島などで多く作られ、肥料として売られた）",
  dozo: "Wikipedia「江戸の火事」（土蔵や穴蔵は持ち出せないものを焼失から守るために使われた。土蔵は高価で主に商人が建てたが、造りや手入れが悪いと隙間から火が入って焼け落ちることもあった。費用の安い穴蔵は庶民の間でも使われ、明暦の大火で有用性が知られて広まった）"
};
// 賭けどころの後日談：選んだ賭けごとに一つずつ、何年か後に返ってくる（同じ賭けを二度しても、二度返ってくる）
const KAKE_LATER = [];
function kakeLater(s) {
  if (!s.kq || !s.kq.length) return;
  for (let i = 0; i < s.kq.length; i++) {
    const e = s.kq[i], L = KAKE_LATER.filter(c => c.ev === e.ev && c.opt === e.l);
    if (!L.length || s.age - e.a > 14) { s.kq.splice(i--, 1); continue; }
    const c = L.find(c => s.age - e.a >= c.gap && (!c.when || c.when(s, e)));
    if (!c || R() >= c.p) continue;
    s.kq.splice(i, 1); c.fx(s, e); return; // 一年に一つだけ
  }
}
function kakeOpt(id, i, desc, fx) { return { label: KK[id][i], desc, apply: fx }; }
function kkHokoKid(s) { return kkKid(s, 9, 12, "m", (c) => !c.hoko) || (["chonin", "hyakusho"].includes(s.st) ? kkKid(s, 10, 13, "f", (c) => !c.hoko) : null); }
function kkJuku(s) { return s.year >= 1838 && (["kamigata", "kinai", "saigoku"].includes(s.region) || R() < 0.5) ? "大坂の適塾" : "豊後日田の咸宜園"; }
const KAKE = [
  // 子を大店に奉公に出す（町・村の庶民）
  { id: "hoko", gap: 4, when: (s) => kkCommon(s) && s.age >= 27 && s.age <= 56 && !["oodana", "shoya", "amimoto"].includes(tierId(s)) && !!kkHokoKid(s), build: (s) => {
    const c = kkHokoKid(s), n = childName(c, s.year), k = sc(s);
    const girl = c.sex === "f";
    return { title: "子を奉公に出す", lead: "子「" + n + "」が、数えで" + (s.year - c.y + 1) + "になりました。" + (isCity(s) ? "表通りの大店" : "江戸の大店") + (girl ? "で女中を探している" : "で丁稚を探している") + "という話を、知り合いが持ってきました。" + (girl ? "奉公に出れば、何年かは奉公先に住み込みです。" : "奉公に出れば、十年近くは店に住み込みです。"), src: KAKE_SRC.hoko, options: [
      kakeOpt("hoko", 0, "賭け：支度に財 " + fmtW(0.3 * k) + " 両と、子の身　" + (girl ? "行儀と読み書きを覚え、よい縁談につながることもある。" : "半分ほどは手代に上がる。") + "体を壊して戻されることもある（何年か後に分かる）", (st) => { const c2 = kkHokoKid(st); if (c2) c2.hoko = st.year; adj(st, { w: -0.3 * k }); st.flags._kqd = { ci: st.children.indexOf(c2) }; return [girl ? "請け人の判をもらい、子「" + n + "」を女中奉公に送り出しました。" : "請け人の判をもらい、子「" + n + "」を送り出しました。店では本名では呼ばれず、「" + n.slice(0, 1) + "吉」と呼ばれるそうです。"]; }),
      kakeOpt("hoko", 1, "賭けない　家の手が一人増える", (st) => { adj(st, { en: 0.5 }); return ["家に置いて、家業を手伝わせることにしました。"]; })
    ] };
  } },
  // 親の病に、高価な朝鮮人参を
  { id: "ninjin", gap: 6, when: (s) => s.age >= 22 && !["yujo", "mushuku", "so"].includes(s.st) && !awayFromKin(s) && (s.kin || []).some(k => k.alive && (k.rel === "父" || k.rel === "母") && k.age >= 57 && !k.ninjin && !k.cared), build: (s) => {
    const kp = s.kin.find(k => k.alive && (k.rel === "父" || k.rel === "母") && k.age >= 57 && !k.ninjin && !k.cared), who = kinLabel(kp), cost = Math.max(1, 1.4 * sc(s));
    return { title: "人参の値", lead: who + "が、床から起き上がれなくなりました。数えで" + (kp.age + 1) + "。医者は、朝鮮人参なら効くかもしれないと言います。ひと月分で、" + fmtW(cost) + " 両だそうです。", src: KAKE_SRC.ninjin, options: [
      kakeOpt("ninjin", 0, "賭け：財 " + fmtW(cost) + " 両（足りなければ借金）　効けば、親はもう少し生きる。効かなくても、代金は残る", (st) => {
        kp.ninjin = 1; kp.cared = 1; st.wealth -= cost;
        const ok = R() < 0.5, debt = st.wealth < 0 ? "代金の借りが残りました。人参飲んで首くくる、という言葉を思い出しました。" : "";
        if (ok) { kp.ninjinY = st.year; adj(st, { toku: 3, en: 1 }); return ["人参を煎じて飲ませると、" + who + "は床の上に起き上がり、粥をすするようになりました。" + debt]; }
        kp.weakY = st.year; adj(st, { toku: 2 }); return ["人参を煎じて飲ませましたが、" + who + "の熱は下がりませんでした。" + debt];
      }),
      kakeOpt("ninjin", 1, "賭けない　看病で体↓ 徳↑", (st) => { kp.cared = 1; adj(st, { hp: -3, toku: 3 }); return ["煎じ薬を飲ませ、夜通し看病しました。"]; })
    ] };
  } },
  // 伊勢講の代参
  { id: "iseko", gap: 12, w: 0.6, when: (s) => kkCommon(s) && s.age >= 20 && s.age <= 56 && s.year >= 1650 && !hardYear(s) && !s.flags.hoko && !s.flags.oku, build: (s) => {
    const again = !!s.flags.ise;
    return { title: "伊勢講のくじ", lead: (again ? "また、" : "") + "伊勢講のくじで、今年の代参にあなたが当たりました。旅費は講の積み立てで出ますが、往き帰りで月をまたぎ、家と仕事を空けることになります。", src: KAKE_SRC.iseko, options: [
      kakeOpt("iseko", 0, "賭け：体と、留守のあいだの稼ぎ　道中で病むこともある。講の皆の分も祈れば、顔が立つ", (st) => {
        st.flags.ise = 1; st.flags.iseY = st.year; adj(st, { toku: 4, en: 3, w: -0.25 * sc(st) }); addRisk(st, 0.005, "伊勢参りの道中で", "宿場の宿で、急に熱が出ました。");
        if (R() < 0.15) { adj(st, { hp: -6 }); return ["伊勢へ発ちました。道中で腹を下し、宿場で三日寝込みました。それでも、講の皆の分のお札は持ち帰りました。"]; }
        return ["伊勢へ発ちました。御師の家に泊まって祈祷を上げてもらい、講の家々に配るお札を背負って帰りました。"];
      }),
      kakeOpt("iseko", 1, "賭けない　縁↓少し", (st) => { adj(st, { en: -1 }); return ["くじを、隣の家の者に譲りました。"]; })
    ] };
  } },
  // 焼け跡：建て直すか、移るか（町・城下。焼け出された翌年）
  { id: "yake", gap: 1, urgent: true, w: 6, when: (s) => (isCity(s) || s.flags.joka) && s.flags.yakeY != null && s.flags.yakeY >= s.year - 1 && s.flags.yakeAsk !== s.flags.yakeY && !["so", "yujo", "mushuku", "kuge"].includes(s.st) && s.st !== "bushi" && s.age >= 18, build: (s) => {
    s.flags.yakeAsk = s.flags.yakeY;
    const k = sc(s), o = [
      kakeOpt("yake", 0, "賭け：財 " + fmtW(0.8 * k) + " 両　得意先と町内の縁はそのまま。また焼けることもある", (st) => { adj(st, { w: -0.8 * k, en: 2 }); st.flags.yakeMove = 0; return ["焼け跡を片付け、同じ場所に建て直すことにしました。"]; }),
      kakeOpt("yake", 1, "賭け：縁　出費は少ないが、得意先や近所との縁が薄くなる（何年か後に分かる）", (st) => { adj(st, { w: -0.2 * k, en: -3 }); st.flags.yakeMove = st.year; return ["焼け残った場末の長屋に移りました。家賃は安く、知った顔はいません。"]; })
    ];
    if (s.st === "chonin" && (tierId(s) === "oodana" || s.flags.noren || s.wealth > 8 * k)) o.push(kakeOpt("yake", 2, "賭け：財 " + fmtW(1.2 * k) + " 両　普請が続けば儲かる。値が崩れれば大損", (st) => {
      st.wealth -= 1.2 * k;
      if (R() < 0.45) { st.wealth += 2.3 * k; adj(st, { en: 1 }); return ["焼け残った材木を買い込み、普請を請け負いました。焼け跡のどこを見ても、あなたの店の材木が立っています（差し引き 財 +" + fmtW(1.1 * k) + " 両）。"]; }
      st.wealth += 0.4 * k; return ["材木を買い込みましたが、上方からの材木が続々と着いて値が崩れました（差し引き 財 −" + fmtW(0.8 * k) + " 両）。"];
    }));
    if (s.st === "shokunin") o.push(kakeOpt("yake", 3, "賭け：お咎め　手間賃は稼げる。目に余れば、奉行所に咎められる", (st) => {
      if (R() < 0.7) { adj(st, { w: 0.6 * k, hp: -2 }); return ["朝から晩まで、焼け跡の普請を掛け持ちしました。手間賃は、お上の決めた上限を少しだけ越えていました。"]; }
      adj(st, { w: -0.5 * k, en: -3 }); return ["決まりを越えた手間賃を取ったと訴えられ、奉行所で咎めを受けました。過料を払わされました。"];
    }));
    return { title: "焼け跡", lead: "焼け跡の片付けが、ようやく済みました。同じ場所に建て直すか、焼け残った場末に移るか、決めなければなりません。大火のあとは、材木も大工の手間賃も跳ね上がっています。", src: KAKE_SRC.yake, options: o };
  } },
  // 飢饉の年の蔵（村の富裕な家・町の富裕な商人）
  { id: "kura", gap: 1, urgent: true, w: 5, when: (s) => s.age >= 20 && ["hyakusho", "chonin"].includes(s.st) && kkRich(s) && !s.flags.hoko && (yearTags(s).has("famine") || (s.flags.badY === s.year - 1 && s.wealth > 8 * sc(s))) && (s.flags.kuraY || -99) <= s.year - 3, build: (s) => {
    s.flags.kuraY = s.year; const k = sc(s);
    return { title: "飢饉の年の蔵", lead: "飢饉で、米の値が跳ね上がっています。あなたの蔵には、まだ米が残っています。門の外に、痩せた人たちが集まり始めました。", src: KAKE_SRC.kura, options: [
      kakeOpt("kura", 0, "賭け：財 " + fmtW(1 * k) + " 両　徳と縁は厚くなる。この先、打ちこわしで狙われにくくなる", (st) => { adj(st, { w: -1 * k, toku: 6, en: 5 }); st.flags.segyoY = st.year; return ["蔵を開けて、門の前で粥を炊きました。並んだ人の列は、寺の門前まで続きました。"]; }),
      kakeOpt("kura", 1, "賭け：恨み　財は増えるが、打ちこわしで狙われやすくなる（何年か後に返ってくることも）", (st) => { adj(st, { w: 0.8 * k, toku: -4, en: -4 }); st.flags.urioshimiY = st.year; return ["値の上がった米を、売れるだけ売りました。門の外の人たちは、あなたの家の屋号を覚えて帰りました。"]; }),
      kakeOpt("kura", 2, "賭けない　縁↓少し", (st) => { adj(st, { en: -1 }); return ["蔵の戸を閉め、外の声を聞かないようにして冬を越しました。"]; })
    ] };
  } },
  // 新田の開墾（村）
  { id: "shinden", gap: 12, when: (s) => vill(s) && s.sex === "m" && s.age >= 20 && s.age <= 50 && s.year >= 1610 && s.year <= 1750 && !hardYear(s), build: (s) => {
    const k = sc(s);
    return { title: "新田の話", lead: "村で、川沿いの葦原を切り開いて新田にする話がまとまりました。村じゅうで金と人手を出し合う、村請の新田だそうです。開いてから何年かは、年貢がかかりません（鍬下年季）。", src: KAKE_SRC.shinden, options: [
      kakeOpt("shinden", 0, "賭け：財 " + fmtW(0.8 * k) + " 両と体　うまく開ければ田畑が増える。大水で流されることもある（何年か後に分かる）", (st) => { adj(st, { w: -0.8 * k, hp: -4, en: 2 }); return ["春から秋まで、葦を刈り、水路を掘りました。手のひらの豆が、つぶれては固まりました。"]; }),
      kakeOpt("shinden", 1, "賭けない", (st) => ["見送りました。土手の向こうで、隣の家の者たちが葦を刈っています。"])
    ] };
  } },
  // 畑を綿に（畿内・東海・西国の村）
  { id: "wata", gap: 15, when: (s) => vill(s) && ["kinai", "tokai", "saigoku"].includes(s.region) && s.year >= 1700 && s.age >= 20 && s.age <= 58 && lvOf(s, "hyakusho") >= 1, build: (s) => {
    const k = sc(s);
    return { title: "綿の畑", lead: "近在の村々では、畑に綿を植える家が増えています。米や麦より高く売れる年もありますが、肥やしの干鰯を買う金が先に要り、値は町の問屋の相場しだいです。", src: KAKE_SRC.wata, options: [
      kakeOpt("wata", 0, "賭け：干鰯の代 財 " + fmtW(0.6 * k) + " 両　相場がよければ稼ぎが増える。崩れれば、干鰯の借りだけが残る（次の年に分かる）", (st) => { adj(st, { w: -0.6 * k }); return ["畑に綿を植え、干鰯を買い入れました。"]; }),
      kakeOpt("wata", 1, "賭けない", (st) => ["米と麦のままにしました。"])
    ] };
  } },
  // お家騒動（大名家の家臣）
  { id: "oie", once: true, gap: 99, when: (s) => s.st === "bushi" && s.sex === "m" && ["hanshi", "joshi", "kachi"].includes(tierId(s) || "hanshi") && !s.flags.ex && !isCity(s) && lvOf(s, "hanshi") >= 1 && s.age >= 22 && s.age <= 58 && R() < 0.5, build: (s) => ({
    title: "家中の二派", lead: "殿の跡目をめぐって、家中が二つに割れています。筋目どおりを説く古参の重臣たちと、殿のお気に入りの側近たち。どちらにも付かずにいられるのは、ほんのしばらくです。", src: KAKE_SRC.oie, options: [
      kakeOpt("oie", 0, "賭け：家禄と身　勝てば取り立てられる。負ければ、禄を削られる（何年か後に決着する）", (st) => { adj(st, { en: 1 }); return ["古参の重臣たちの連判に、名を連ねました。"]; }),
      kakeOpt("oie", 1, "賭け：家禄と身　勝てば取り立てられる。負ければ、禄を削られる（何年か後に決着する）", (st) => { adj(st, { en: 1 }); return ["側近たちの集まりに、顔を出すようになりました。"]; }),
      kakeOpt("oie", 2, "賭けない　どちらが勝っても、少し疎まれる", (st) => { adj(st, { en: -2 }); return ["どちらの誘いにも、病と称して応じませんでした。"]; })
    ] }) },
  // 藩の改革方
  { id: "kaikaku", once: true, gap: 99, when: (s) => s.st === "bushi" && s.sex === "m" && s.year >= 1700 && lvOf(s, "hanshi") >= 2 && !isCity(s) && s.age >= 30 && s.age <= 62, build: (s) => ({
    title: "改革の掛", lead: "藩の台所は火の車です。殿が倹約と産物の改革を命じ、あなたに改革の掛を務めよと言ってきました。家中の多くは、禄を削られるのを嫌がっています。", src: KAKE_SRC.kaikaku, options: [
      kakeOpt("kaikaku", 0, "賭け：家中の縁と、役　うまくいけば功↑↑。反対派が巻き返せば、役を追われる（何年か後に分かる）", (st) => { adj(st, { en: -4, hp: -2 }); const g = gainRp(st, 8); return ["改革の掛を引き受けました。倹約の触れを書き、まず自分の家の膳から一菜を減らしました。" + g]; }),
      kakeOpt("kaikaku", 1, "賭けない　殿の覚えは少し悪くなる", (st) => { adj(st, { en: -1 }); return ["病を理由に辞退しました。誰が引き受けたかは、翌月に分かりました。"]; })
    ] }) },
  // 子を遊学に（1805年の咸宜園、1838年の適塾から）
  { id: "yugaku", gap: 6, when: (s) => s.year >= 1806 && s.age >= 34 && s.age <= 62 && !["yujo", "mushuku", "kawata"].includes(s.st) && (s.sai >= 28 || ["bushi", "shinshoku"].includes(s.st) || kkRich(s)) && !!kkKid(s, 14, 20, "m", (c) => !c.yugaku && !c.hoko), build: (s) => {
    const c = kkKid(s, 14, 20, "m", (x) => !x.yugaku && !x.hoko), n = childName(c, s.year), j = kkJuku(s), k = sc(s), cost = Math.max(1.2, 1.5 * k);
    return { title: "遊学", lead: "子「" + n + "」が、" + j + "で学びたいと言っています。身分を問わず入れる塾だそうですが、何年も仕送りが要ります。", src: KAKE_SRC.yugaku, options: [
      kakeOpt("yugaku", 0, "賭け：財 " + fmtW(cost) + " 両　学問で身を立てるかもしれない。仕送りが続かず、呼び戻すことも（何年か後に分かる）", (st) => { const c2 = st.children.find(x => x === c); if (c2) c2.yugaku = st.year; st.flags.kkJuku = j; adj(st, { w: -cost }); return ["借りられるところから借りて、子「" + n + "」を" + j + "へ送り出しました。"]; }),
      kakeOpt("yugaku", 1, "賭けない", (st) => { if (c) c.yugaku = -1; return ["家に留めました。子は、しばらく口をききませんでした。"]; })
    ] };
  } },
  // 出開帳（寺の住職・社家）
  { id: "kaicho", gap: 10, when: (s) => s.sex === "m" && s.age >= 30 && s.age <= 66 && s.region !== "edo" && s.year >= 1650 && ((s.st === "so" && lvOf(s, "so_m") >= 2) || (s.st === "shinshoku" && lvOf(s, ladderKey(s) || "x") >= 1)), build: (s) => {
    const k = Math.max(1, sc(s));
    return { title: "出開帳", lead: "本堂の傷みがひどく、修理の費えがありません。江戸に本尊を運んで出開帳をすれば、浄財が集まるかもしれません。ただし、小屋掛けと道中の費えは先に出さなければなりません。", src: KAKE_SRC.kaicho, options: [
      kakeOpt("kaicho", 0, "賭け：財 " + fmtW(1 * k) + " 両　人が来れば本堂が直る。来なければ、借りだけが残る", (st) => {
        st.wealth -= 1 * k;
        if (R() < 0.5) { st.wealth += 1.7 * k; adj(st, { toku: 3, en: 3 }); return ["江戸で出開帳をしました。境内には露店と見世物が並び、賽銭箱は毎晩重くなりました（差し引き 財 +" + fmtW(0.7 * k) + " 両）。"]; }
        st.wealth += 0.3 * k; adj(st, { hp: -2 }); return ["江戸で出開帳をしましたが、同じ月に名高い寺の開帳が重なり、人はそちらへ流れました（差し引き 財 −" + fmtW(0.7 * k) + " 両）。"];
      }),
      kakeOpt("kaicho", 1, "賭けない　少しだけ集まる", (st) => { adj(st, { w: 0.2 * k, toku: 1 }); return ["地元で居開帳をしました。顔なじみの信者が、少しずつ寄進してくれました。"]; })
    ] };
  } }
];
KAKE.push(
  // 田を質に入れる（借金のかさんだ本百姓）
  { id: "shichi", gap: 8, when: (s) => s.st === "hyakusho" && lvOf(s, "hyakusho") >= 1 && s.wealth < -0.5 && s.age >= 20 && s.age <= 65, build: (s) => {
    const k = sc(s);
    return { title: "田を質に", lead: "借金がかさみ、利息も払えなくなってきました。田を一枚質に入れれば、まとまった金が借りられます。田畑の売り買いはお上に禁じられていますが、期限までに請け戻せなければ、質流れで田は人手に渡ります。", src: KAKE_SRC.shichi, options: [
      kakeOpt("shichi", 0, "賭け：田一枚　借金は楽になる。何年か後に請け戻せなければ、田は質流れになる", (st) => { adj(st, { w: 1.5 * k }); return ["田を一枚、村の分限者の家に質に入れて、金を借りました（財 +" + fmtW(1.5 * k) + " 両）。"]; }),
      kakeOpt("shichi", 1, "賭け：縁　財↑少し 縁↓", (st) => { adj(st, { w: 0.6 * k, en: -4 }); return ["親類に頭を下げて、少しだけ借りました。親類の顔つきは、前と少し変わりました。"]; }),
      kakeOpt("shichi", 2, "賭けない　体↓", (st) => { adj(st, { hp: -3 }); return ["田は手放さず、夜なべをして働きました。"]; })
    ] };
  } },
  // 時化の前の沖（漁民）
  { id: "oki", gap: 3, when: (s) => s.st === "gyomin" && s.sex === "m" && s.age >= 16 && s.age <= 60, build: (s) => {
    const k = sc(s);
    return { title: "沖の鰯", lead: "沖に鰯の群れが寄ってきたと、見張りが叫んでいます。干鰯にすれば、遠くの村へ高く売れます。ただ、沖の空が黒く、風も変わり始めています。", src: KAKE_SRC.oki, options: [
      kakeOpt("oki", 0, "賭け：体と命　大漁なら財↑。時化に遭えば、舟も体も傷む", (st) => {
        addRisk(st, 0.012, "時化の海で", "鰯の群れを追って、沖に出すぎました。");
        const r = R();
        if (r < 0.55) { adj(st, { w: 0.5 * k, en: 1 }); return ["舟を出しました。網が上がらないほどの鰯でした。浜じゅうで、夜まで鰯を干しました（財 +" + fmtW(0.5 * k) + " 両）。"]; }
        if (r < 0.85) return ["舟を出しましたが、群れはすぐに沖へ散りました。濡れただけで帰ってきました。"];
        adj(st, { w: -0.3 * k, hp: -6 }); return ["舟を出したところで、時化に遭いました。命からがら浜に戻りましたが、舟の底が割れていました。"];
      }),
      kakeOpt("oki", 1, "賭けない", (st) => ["浜で待ちました。昼過ぎから、ひどい時化になりました。" + (R() < 0.5 ? "出ていった舟が一艘、戻りませんでした。" : "出ていった舟は、みな戻ってきました。大漁でした。")])
    ] };
  } },
  // 火事に備えて、土蔵か穴蔵を（町の商人・職人。明暦の大火のあとから）
  { id: "dozo", once: true, gap: 99, w: 1.5, when: (s) => (isCity(s) || s.flags.joka) && ["chonin", "shokunin"].includes(s.st) && !s.flags.hoko && s.year >= 1657 && s.age >= 22 && s.age <= 60 && s.wealth > 2 * sc(s) && !s.flags.dozo, build: (s) => {
    const k = sc(s), c1 = 1.5 * k, c2 = 0.4 * k;
    return { title: "土蔵か、穴蔵か", lead: "町内で、また火が出ました。今度は二つ先の町で止まりましたが、次はどうか分かりません。焼けて困る商いの品と家財を、どこにしまっておくか、考えどきです。", src: KAKE_SRC.dozo, options: [
      kakeOpt("dozo", 0, "賭け：財 " + fmtW(c1) + " 両　次の大火で、店の品の多くが残る。手入れが悪ければ、焼け落ちることもある", (st) => { st.flags.dozo = "dozo"; adj(st, { w: -c1 }); return ["漆喰塗りの土蔵を建てました。目張り用の土も、蔵の脇に積んでおくことにしました。"]; }),
      kakeOpt("dozo", 1, "賭け：財 " + fmtW(c2) + " 両　次の大火で、しまった物だけは残る", (st) => { st.flags.dozo = "anagura"; adj(st, { w: -c2 }); return ["床下に、人が入れるほどの穴蔵を掘りました。蓋をすれば、火の入り口は一つだけです。"]; }),
      kakeOpt("dozo", 2, "賭けない", (st) => { st.flags.dozo = "none"; return ["火事は運しだいと割り切りました。江戸っ子は、宵越しの銭を持たないそうです。"]; })
    ] };
  } },
  // 金を貸してくれと頼まれる（誰にでも）
  { id: "kashi", gap: 10, w: 0.5, when: (s) => s.age >= 25 && s.age <= 66 && free(s) && !["so", "kuge"].includes(s.st) && !hin(s) && s.wealth > 1.2 * sc(s), build: (s) => {
    const k = sc(s), buke = ["bushi", "ashigaru", "ronin"].includes(s.st), gonin = ["hyakusho", "chonin", "shokunin", "gyomin"].includes(s.st);
    const who = buke ? pick(["同じ組の同輩", "遠縁の者"]) : gonin ? pick(["同じ五人組の家", "同じ五人組の家", "遠縁の者"]) : pick(["同じ仲間の家", "遠縁の者"]);
    return { title: buke ? "同輩の無心" : gonin ? "五人組の頼み" : "借金の頼み", lead: who + "が、金を貸してほしいと頼んできました。" + fmtW(0.6 * k) + " 両。証文は書くし、利息もつけると言います。" + (gonin ? "五人組は、年貢も揉め事も連帯で責めを負う間柄です。" : ""), src: gonin ? "Wikipedia「五人組 (日本史)」（近隣の五戸前後を一組とし、連帯責任・相互監視・相互扶助の単位とした）" : undefined, options: [
      kakeOpt("kashi", 0, "賭け：財 " + fmtW(0.6 * k) + " 両　返ってくれば利息がつく。返らなければ、証文だけが残る（何年か後に分かる）", (st) => { adj(st, { w: -0.6 * k, en: 2 }); return ["証文を取って、貸しました。"]; }),
      kakeOpt("kashi", 1, "賭けない　縁↓", (st) => { adj(st, { en: -2 }); return ["断りました。相手は、別の家に頼みに行きました。"]; })
    ] };
  } }
);
KAKE_LATER.push(
  { id: "kk_shichi_r", ev: "kk_shichi", opt: KK.shichi[0], gap: 4, p: 0.9, when: (s) => s.st === "hyakusho", fx: (s, m) => {
    const k = sc(s), need = 1.6 * k;
    if (s.wealth > need + 0.3 * k) { s.wealth -= need; adj(s, { en: 1 }); log(s, yearsAgo(s, m) + "に質に入れた田を、利息をつけて請け戻しました（財 −" + fmtW(need) + " 両）。田の畔を、久しぶりに自分の足で歩きました。", "good", KAKE_SRC.shichi); return; }
    s.flags.shichiLost = (s.flags.shichiLost || 0) + 1; adj(s, { en: -2 });
    log(s, yearsAgo(s, m) + "に質に入れた田を、期限までに請け戻せませんでした。田は質流れになり、人手に渡りました。そこで働くのは、今は小作の者です。", "bad", KAKE_SRC.shichi);
  } },
  { id: "kk_kashi_r", ev: "kk_kashi", opt: KK.kashi[0], gap: 2, p: 0.6, fx: (s, m) => {
    const k = sc(s);
    if (R() < 0.55) { adj(s, { w: 0.7 * k, en: 1 }); log(s, yearsAgo(s, m) + "に貸した金が、利息をつけて返ってきました（財 +" + fmtW(0.7 * k) + " 両）。証文を、目の前で破って返しました。", "good"); return; }
    adj(s, { en: -1 }); log(s, yearsAgo(s, m) + "に金を貸した相手が、夜逃げしました。証文だけが、手元に残りました。", "bad");
  } }
);
// もとは小さな出来事だった、重みのある選択を賭けどころに移す（後日談の ev はもとのまま）
const KAKE_MOVE = {
  ukenin: { w: 0.7, gap: 8, d: () => ["賭け：縁と、責め　縁↑。奉公人が逃げたり盗んだりすれば、請け人が償う（何年か後に分かる）", "賭けない　縁↓"] },
  terako: { gap: 6, d: (s) => ["賭け：束脩 財 " + fmtW(0.3 * sc(s)) + " 両　子が読み書きを覚え、奉公や縁談の口がよくなる（何年か後に分かる）", "賭けない　財↑少し"] },
  yomeiri: { gap: 4, d: (s) => ["賭け：財 " + fmtW(1.2 * sc(s)) + " 両　縁↑。嫁ぎ先で、娘の肩身が広くなる", "賭けない　財 " + fmtW(0.4 * sc(s)) + " 両で、身の丈の支度"] },
  tanomoshi: { w: 0.4, gap: 8, d: () => ["賭け：毎年の掛け金　くじに当たれば、まとまった金が入る。世話役が持ち逃げすることもある", "賭けない"] },
  kabu: { gap: 10, d: (s) => ["賭け：財 " + fmtW(2 * sc(s)) + " 両　以後の稼ぎ↑ 縁↑。お上の気が変われば、株は紙切れになる", "賭けない"] }
};
for (const id of Object.keys(KAKE_MOVE)) {
  const i = SMALL.findIndex(e => e.id === id); if (i < 0) continue;
  const e = SMALL.splice(i, 1)[0], M = KAKE_MOVE[id];
  KAKE.push({ id, ev: id, gap: M.gap, w: M.w || 1, when: e.when, build: (s) => { const b = e.build(s), d = M.d(s); b.options.forEach((o, j) => { if (d[j]) o.desc = d[j]; }); return b; } });
}
function kakeBranch(s) {
  const f = s.flags, a = s.age;
  if (a < 16 || ["yujo", "mushuku"].includes(s.st) || f.hoko || f.oku) return null;
  f.kk = f.kk || {}; f.kkY = f.kkY || {};
  const ok = (x) => { try { return x.when(s) && !(x.once && f.kk[x.id]) && (f.kkY[x.id] || -99) <= s.year - (x.gap || 6); } catch (e) { return false; } };
  const cool = (f.kakeY || -99) > s.year - KAKE_GAP;
  let pool = KAKE.filter(x => x.urgent && ok(x));
  if (!pool.length) { if (cool || R() >= KAKE_P) return null; pool = KAKE.filter(x => !x.urgent && ok(x)); }
  if (!pool.length) return null;
  const k = wpick(pool.map(x => ({ w: (x.w || 1) / (1 + 1.5 * (f.kk[x.id] || 0)), x }))).x;
  f.kakeY = s.year; f.kk[k.id] = (f.kk[k.id] || 0) + 1; f.kkY[k.id] = s.year; f.kakeN = (f.kakeN || 0) + 1;
  return Object.assign({ kind: "kake", evId: k.ev || "kk_" + k.id }, k.build(s));
}
// 賭けどころの後日談
function oieEnd(s, m, side) {
  const win = R() < 0.5, early = s.year < 1720;
  const wname = (win ? side : 1 - side) === 0 ? "古参の重臣たち" : "側近たち";
  if (side === 2) { adj(s, { en: -2 }); log(s, yearsAgo(s, m) + "からの家中の騒動は、" + wname + "の勝ちで決着しました。どちらにも付かなかったあなたは、どちらの側からも、あまり信用されていません。", "n", KAKE_SRC.oie); return; }
  if (win) { const g = gainRp(s, 14); adj(s, { en: 3 }); log(s, yearsAgo(s, m) + "からの家中の騒動は、あなたの付いた" + wname + "の勝ちで決着しました。負けた側の席が、いくつも空きました。" + g, "good", KAKE_SRC.oie); return; }
  s.flags.ryoLost = (s.flags.ryoLost || 0) + 1; adj(s, { en: -5 });
  log(s, yearsAgo(s, m) + "からの家中の騒動は、" + wname + "の勝ちで決着しました。負けた側に付いたあなたは、禄を削られ、閉門を命じられました。" + (early && R() < 0.3 ? "騒動は幕府の耳にも入り、主家の領地も削られました。" : ""), "bad", KAKE_SRC.oie);
}
KAKE_LATER.push(
  { id: "kk_hoko_r", ev: "kk_hoko", opt: KK.hoko[0], gap: 6, p: 0.55, when: (s, m) => { const c = m && m.d && s.children[m.d.ci]; return !!(c && c.alive && c.hoko); }, fx: (s, m) => {
    const c = s.children[m.d.ci], n = childName(c, s.year), r = R();
    if (r < 0.5) { c.tedai = 1; adj(s, { en: 2, toku: 1 }); log(s, c.sex === "f" ? yearsAgo(s, m) + "に女中奉公に出した娘「" + n + "」が、奉公先の奥様の世話で、よい縁談をもらったと知らせてきました。" : yearsAgo(s, m) + "に奉公に出した子「" + n + "」が、手代に上がったと知らせが来ました。藪入りに帰ってきた子は、もう店の言葉で話します。", "good", KAKE_SRC.hoko); }
    else if (r < 0.8) { c.hoko = 0; adj(s, { en: -1 }); log(s, yearsAgo(s, m) + "に奉公に出した子「" + n + "」が、体を壊して暇を出され、帰ってきました。" + (c.sex === "f" ? "" : "店では、手代に上がれるのは半分ほどだそうです。"), "bad", KAKE_SRC.hoko); }
    else { log(s, yearsAgo(s, m) + "に奉公に出した子「" + n + "」は、" + (c.sex === "f" ? "まだ奉公先で働いています。" : "まだ丁稚のままです。") + "年季は、あと何年か残っています。", "n"); }
  } },
  { id: "kk_iseko_r", ev: "kk_iseko", opt: KK.iseko[0], gap: 2, p: 0.12, fx: (s, m) => { adj(s, { en: 1 }); log(s, yearsAgo(s, m) + "に伊勢から持ち帰ったお札が、講の家々の神棚で、まだ大事にされています。道中の話を、また頼まれました。", "good"); } },
  { id: "kk_yake_r", ev: "kk_yake", opt: KK.yake[1], gap: 3, p: 0.4, fx: (s, m) => { adj(s, { en: 3 }); log(s, yearsAgo(s, m) + "に移ってきた長屋にも、ようやく顔なじみができました。井戸端で、名前で呼ばれるようになりました。", "good"); } },
  { id: "kk_kura_r", ev: "kk_kura", opt: KK.kura[1], gap: 1, p: 0.3, fx: (s, m) => { adj(s, { w: -0.4 * sc(s), en: -2 }); log(s, "夜中、戸に石が投げつけられ、壁に「米を売り惜しむ者」と書かれていました。" + yearsAgo(s, m) + "の飢饉のことを、町は忘れていません（財 −" + fmtW(0.4 * sc(s)) + " 両）。", "bad", KAKE_SRC.kura); } },
  { id: "kk_kura_g", ev: "kk_kura", opt: KK.kura[0], gap: 2, p: 0.25, fx: (s, m) => { adj(s, { en: 2 }); log(s, yearsAgo(s, m) + "の飢饉のとき、あなたの門の前で粥をすすった人が、礼だと言って薪を一束置いていきました。", "good"); } },
  { id: "kk_shinden_r", ev: "kk_shinden", opt: KK.shinden[0], gap: 3, p: 0.8, fx: (s, m) => {
    if (R() < 0.6) { s.flags.land = (s.flags.land || 0) + 1; adj(s, { en: 1 }); log(s, yearsAgo(s, m) + "から村で開いてきた新田に、初めて稲が実りました。開いた田のうち何枚かは、金と人手を出したあなたの家が耕すことになりました。", "good", KAKE_SRC.shinden); }
    else { adj(s, { en: 1, hp: -2 }); log(s, "大水で、" + yearsAgo(s, m) + "から村で開いてきた新田が、土手ごと流されました。残ったのは、川除の普請の割り当てだけです。", "bad", KAKE_SRC.shinden); }
  } },
  { id: "kk_wata_r", ev: "kk_wata", opt: KK.wata[0], gap: 1, p: 0.9, fx: (s, m) => {
    const k = sc(s);
    if (R() < 0.55) { adj(s, { w: 1.1 * k }); log(s, "綿の値がよく、干鰯の代を払っても手元に残りました（財 +" + fmtW(1.1 * k) + " 両）。来年も綿にするかどうか、寄合はその話でもちきりです。", "good", KAKE_SRC.wata); }
    else { adj(s, { w: -0.3 * k }); log(s, "綿の値が崩れました。干鰯の代の借りだけが残りました（財 −" + fmtW(0.3 * k) + " 両）。", "bad", KAKE_SRC.wata); }
  } },
  { id: "kk_oie_a", ev: "kk_oie", opt: KK.oie[0], gap: 2, p: 1, fx: (s, m) => oieEnd(s, m, 0) },
  { id: "kk_oie_b", ev: "kk_oie", opt: KK.oie[1], gap: 2, p: 1, fx: (s, m) => oieEnd(s, m, 1) },
  { id: "kk_oie_n", ev: "kk_oie", opt: KK.oie[2], gap: 2, p: 1, fx: (s, m) => oieEnd(s, m, 2) },
  { id: "kk_kaikaku_r", ev: "kk_kaikaku", opt: KK.kaikaku[0], gap: 4, p: 0.7, when: (s) => s.st === "bushi", fx: (s, m) => {
    if (R() < 0.55) { const g = gainRp(s, 22); adj(s, { en: 3 }); log(s, yearsAgo(s, m) + "から続けてきた改革が、ようやく実を結びました。藩の借りが減り、殿からお褒めの言葉をいただきました。" + g, "good", KAKE_SRC.kaikaku); return; }
    if (!forceFall(s, ["改革に反対する重臣たちが巻き返し、", "改革の掛だったあなたは役を解かれて、"])) { adj(s, { en: -4 }); log(s, "改革に反対する重臣たちが巻き返し、改革の掛だったあなたは役を解かれ、閉門を命じられました。", "bad", KAKE_SRC.kaikaku); }
  } },
  { id: "kk_yugaku_r", ev: "kk_yugaku", opt: KK.yugaku[0], gap: 4, p: 0.7, when: (s) => s.children.some(c => c.alive && c.yugaku > 0), fx: (s, m) => {
    const c = s.children.find(x => x.alive && x.yugaku > 0), n = childName(c, s.year), j = s.flags.kkJuku || "塾", r = R();
    c.yugaku = -2;
    if (r < 0.45) { c.gaku = 1; adj(s, { en: 3, toku: 1 }); log(s, yearsAgo(s, m) + "に" + j + "へ送り出した子「" + n + "」が、帰ってきました。" + (j === "大坂の適塾" ? "近在で医者の看板を掲げるそうです。" : "家で手習いと素読を教えるそうです。") + "借りは、まだ半分残っています。", "good", KAKE_SRC.yugaku); }
    else if (r < 0.8) { adj(s, { sai: 1 }); log(s, yearsAgo(s, m) + "に" + j + "へ送り出した子「" + n + "」が帰ってきて、家業を継ぐと言いました。漢籍の話を、家では誰も聞いてくれません。", "n"); }
    else { adj(s, { w: -0.3 * sc(s), en: -1 }); log(s, "仕送りが続かず、" + j + "で学んでいた子「" + n + "」を呼び戻しました。子は何も言いませんでしたが、本だけは持って帰ってきました。", "bad"); }
  } }
);

/* ---- 江戸らしい小さな出来事（選択つき）。生まれ・地域・年で絞る ---- */
// 時代を問わない汎用の出来事は、出る重みを下げる（消さない）
const GENERIC_EV = ["koban", "inu", "kanbyo", "kitsunetsuki", "hokora", "nazukeoya", "nusubito", "kanjinhashi", "kitsune", "uranai", "tabiso"];
const ERA_SRC = {
  hanami: "Wikipedia「花見」（格式の高い寛永寺で浮かれ騒ぐことは許されなかったため、1720年に徳川吉宗が隅田川堤や飛鳥山に桜を植えさせ、庶民の行楽を奨励した）／「飛鳥山公園」",
  asagao: "Wikipedia「アサガオ」（江戸時代の変化朝顔のブームは文化・文政期〈1804〜1830年〉と嘉永・安政期〈1848〜1860年〉。江戸・上方を問わず流行し、特に珍しく美しいものは非常に高値で取り引きされた）",
  oyama: "Wikipedia「大山 (神奈川県)」（宝暦年間〈1751〜1764年〉から行われた信仰による登山は大山講と呼ばれた。江戸の庶民にとっては、大山詣と江ノ島詣のセットが娯楽の一つとなった。巨大な木太刀を担いで「大山詣り」）",
  sumo: "Wikipedia「勧進相撲」（1744年から、春は江戸・夏は京・秋は大坂・冬は江戸と、季節ごとに年4度の四季勧進相撲を行う体制が確立した。両国の回向院で1768年に最初の大規模な興行が行われた）",
  kaicho: "Wikipedia「開帳」（江戸時代の開帳は、ほとんどが寺社の維持のための助成開帳だった。他所に出向いての出開帳もあった。境内には露店・見世物がならび、きわめて繁華だった）",
  kenmi: "Wikipedia「検見法」（問題点の一つは、代官や配下の役人による賄賂や接待の強要、また現地農民との癒着により課税額が増減されること。もう一つは、検見が終わるまで稲の刈り取りもできないこと〈鎌止め〉）",
  sukego: "Wikipedia「助郷」（宿場の周辺の村に人足や馬を出させた夫役。務めは早朝から夜間に及び負担が重いのに、法定の報酬はわずかだった。助郷務めをきっかけに宿場女郎にのめり込み、身を持ち崩す者も現れた。村が人馬を出せないときは金銭で代納し、次第に金銭代納が一般化した）",
  tomi: "Wikipedia「富籤」（富突きともいい、主に江戸時代に行われた寺社普請のための資金集め。箱に入れた木札を、側面の穴から錐で突き刺して当たりを決めた）／「富くじ」（1842年、天保の改革で禁止）",
  kawaraban: "Wikipedia「瓦版」（読売は編笠をかぶって顔が分からないように売った）"
};
const KANTO_EDO = ["edo", "kanto"];
SMALL.push(
  { id: "e_hanami", when: (s) => s.region === "edo" && s.year >= 1721 && s.age >= 12 && free(s) && s.st !== "so", build: (s) => ev("飛鳥山の花見", "桜が咲きました。上野の寛永寺と違って、飛鳥山なら花の下で騒いでもいいそうです。町内の若い衆は、何か趣向をこらすと言っています。", [
    { label: "若い衆の趣向に加わる", desc: "縁↑ 財↓わずか", apply: (st) => { adj(st, { en: 3, w: -0.15 }); return ["花の下で、若い衆と即興の茶番をしました。見物の輪ができました。"]; } },
    { label: "弁当を持って、家の者と出かける", desc: "体↑わずか 縁↑わずか", apply: (st) => { adj(st, { hp: 1, en: 1 }); return ["家の者と、花の下で弁当を広げました。"]; } },
    { label: "家で過ごす", desc: "何も起きない", apply: () => ["家にいました。風に乗って、花びらが一枚だけ戸口に入ってきました。"] }
  ], ERA_SRC.hanami) },
  { id: "e_asagao", when: (s) => isCity(s) && ((s.year >= 1804 && s.year <= 1830) || (s.year >= 1848 && s.year <= 1860)) && s.age >= 15 && free(s), build: (s) => ev("変わり咲きの朝顔", "町では、花びらが細く裂けたり八重に咲いたりする、変わり咲きの朝顔がはやっています。植木屋が、珍しい花の出る種だと言って売りに来ました。", [
    { label: "高い種を買って育てる", desc: "財↓少し 珍しい花が咲くかも", apply: (st) => { adj(st, { w: -0.2 }); if (R() < 0.3) { adj(st, { en: 3 }); return ["夏の朝、見たこともない形の花が咲きました。噂を聞いた人が、垣根の外に並びました。"]; } return ["夏の朝、ふつうの朝顔が咲きました。ふつうに、きれいでした。"]; } },
    { label: "ふつうの朝顔を植える", desc: "何も起きない", apply: () => ["ふつうの朝顔を植えました。毎朝、律儀に咲きました。"] }
  ], ERA_SRC.asagao) },
  { id: "e_oyama", when: (s) => KANTO_EDO.includes(s.region) && s.year >= 1751 && s.age >= 15 && s.age <= 60 && free(s) && commoner(s) && s.sex === "m", build: (s) => ev("大山詣り", "町内（村）の大山講の仲間が、夏に大山へ詣でると言っています。大きな木太刀を担いで山に納め、帰りは江ノ島へ回る者も多いそうです。", [
    { label: "講の仲間と、大山へ詣でる", desc: "徳↑ 縁↑ 財↓少し 体↓少し", apply: (st) => { adj(st, { toku: 2, en: 2, w: -0.2, hp: -1 }); return ["木太刀を担いで大山の石段を登り、帰りは江ノ島で一泊しました。お参りと行楽の割合は、聞かないでください。"]; } },
    { label: "留守を守る", desc: "何も起きない", apply: () => ["留守を守りました。仲間は、土産話をたっぷり抱えて帰ってきました。"] }
  ], ERA_SRC.oyama) },
  { id: "e_sumo", when: (s) => isCity(s) && s.year >= 1744 && s.age >= 12 && s.sex === "m" && free(s), build: (s) => ev("勧進相撲", "寺の境内に、勧進相撲の小屋が掛かりました。櫓の上で、朝から触れ太鼓が鳴っています。", [
    { label: "木戸銭を払って見物する", desc: "縁↑ 財↓わずか", apply: (st) => { adj(st, { en: 1, w: -0.1 }); return ["見物しました。贔屓の力士が勝ち、知らない人と肩を叩き合いました。"]; } },
    { label: "小屋の外で、歓声だけ聞く", desc: "何も起きない", apply: () => ["小屋の外で、歓声だけ聞きました。どちらが勝ったのかは、翌日の噂で知りました。"] }
  ], ERA_SRC.sumo) },
  { id: "e_kaicho", when: (s) => isCity(s) && s.year >= 1650 && s.age >= 10 && free(s) && s.st !== "so", build: (s) => ev("出開帳", "遠い国の寺の本尊が、町の寺に運ばれてきて、出開帳が始まりました。境内には露店と見世物の小屋が並んでいます。", [
    { label: "賽銭をはずんで、結縁する", desc: "徳↑ 財↓わずか", apply: (st) => { adj(st, { toku: 2, w: -0.1 }); return ["人の波に押されながら本尊を拝み、結縁の綱に触れました。"]; } },
    { label: "見世物の小屋をひやかす", desc: "縁↑わずか", apply: (st) => { adj(st, { en: 1 }); return ["本尊より先に、見世物の小屋を回りました。木戸銭の割に、中は狭いものでした。"]; } }
  ], ERA_SRC.kaicho) },
  { id: "e_kenmi", when: (s) => s.st === "hyakusho" && vill(s) && lvOf(s, "hyakusho") >= 1 && s.age >= 20 && s.year >= 1610 && s.year <= 1840, build: (s) => ev("検見の役人", "秋、稲の出来を見に、代官の手代が村に来ます。検見が済むまでは、稲を刈ることもできません（鎌止め）。村役人は、手代をどうもてなすか、相談しています。", [
    { label: "酒と肴でもてなし、袖の下も包む", desc: "財↓ 年貢が軽くなるかも。役人が替われば無駄", apply: (st) => { const k = sc(st); adj(st, { w: -0.3 * k, toku: -1 }); if (R() < 0.6) { adj(st, { w: 0.45 * k }); return ["手代は上機嫌で坪刈りをし、出来を少し低く書き付けました。年貢が、少し軽くなりました。"]; } return ["手代は酒も肴も平らげましたが、帳面の数字は一つも変わりませんでした。"]; } },
    { label: "定めどおりに迎える", desc: "何も起きない", apply: () => ["定めどおりに迎えました。手代は黙って坪刈りをして、帰っていきました。刈り入れは、十日遅れました。"] }
  ], ERA_SRC.kenmi) },
  { id: "e_sukego", when: (s) => vill(s) && s.sex === "m" && s.age >= 18 && s.age <= 55 && s.year >= 1640 && ["tokai", "kanto", "tohoku", "kinai"].includes(s.region), build: (s) => ev("助郷の触れ", "宿場から、助郷の触れが回ってきました。大名の行列が通るので、村から人足と馬を出せというのです。行けば、宿場に泊まり込みになります。", [
    { label: "自分で人足に出る", desc: "体↓ 縁↑ 宿場の誘いに乗ると身を持ち崩す", apply: (st) => { adj(st, { hp: -3, en: 1 }); if (R() < 0.12) { adj(st, { w: -0.5 * sc(st) }); return ["宿場に泊まり込みで荷を担ぎました。宿場の飯盛女に入れあげて、日当より多い金を使って帰ってきました。"]; } return ["夜明けから日暮れまで、宿場で荷を担ぎました。もらえたのは、わずかな駄賃だけでした。"]; } },
    { label: "金を出して、代わりの人足を雇う", desc: "財↓", apply: (st) => { adj(st, { w: -0.4 * sc(st) }); return ["金を出して、代わりの人足を雇ってもらいました。田の手入れは、休まずに済みました。"]; } }
  ], ERA_SRC.sukego) },
  { id: "e_tomi", when: (s) => isCity(s) && s.year >= 1700 && s.year <= 1841 && s.age >= 15 && free(s) && s.st !== "so", build: (s) => ev("富突きの日", "寺の境内で、富くじの突き日です。大きな箱の穴から錐を入れて、当たりの木札を突くそうです。長屋の仲間が、札を一枚買って見に行こうと誘ってきます。", [
    { label: "札を一枚買って、突きを見に行く", desc: "財↓わずか まず当たらない", apply: (st) => { adj(st, { w: -0.1 }); if (R() < 0.03) { adj(st, { w: 0.6 }); return ["錐が突いた札の番号が、手の中の札と同じでした。小さな当たりでしたが、長屋じゅうに酒をおごるはめになりました。"]; } return ["錐が三度、木札を突きました。三度とも、あなたの番号ではありませんでした。"]; } },
    { label: "行かない", desc: "何も起きない", apply: () => ["行きませんでした。夕方、仲間が外れた札を見せに来ました。"] }
  ], ERA_SRC.tomi) },
  { id: "e_kawaraban", when: (s) => isCity(s) && s.age >= 12 && free(s), build: (s) => ev("読売の声", "編笠をかぶった読売が、瓦版を読み上げながら通りを歩いています。" + pick(["どこかで心中があったそうです。", "どこかの侍が、仇を討ったそうです。", "海に、大きな魚が上がったそうです。"]), [
    { label: "一枚買って読む", desc: "才↑わずか 財↓わずか", apply: (st) => { adj(st, { sai: 1, w: -0.05 }); return ["一枚買って読みました。読み上げより、少しだけ話が地味でした。"]; } },
    { label: "読み上げだけ聞いて通り過ぎる", desc: "何も起きない", apply: () => ["読み上げだけ聞いて、通り過ぎました。続きは、井戸端で聞けます。"] }
  ], ERA_SRC.kawaraban) }
);

/* ---- くぐり抜けたもの：その一生が生き延びた大きな出来事 ---- */
// 史実の大きな出来事（飢饉・大火・地震・疫病・戦乱）のうち、その年その土地にいて、終わったあとも生きていたもの
const SURV_FIX = { "1638": "島原の乱", "1614": "大坂の陣", "1615": "大坂の陣", "1783-disaster": "浅間山の噴火", "1784": "天明の凶作", "1858": "安政のコロリ（コレラ）", "1862": "文久の麻疹（はしか）" };
function survMeta(h) {
  if (h._sv !== undefined) return h._sv;
  const t0 = (h.tags || [])[0];
  if (!t0 || !h.t) return (h._sv = null);
  const y0 = Array.isArray(h.y) ? h.y[0] : h.y;
  if (y0 === 1592 || y0 === 1597) return (h._sv = null); // 海の向こうの戦
  let n = SURV_FIX[y0 + "-" + t0] || SURV_FIX[String(y0)];
  if (!n) { const m = (h.t.match(/（([^）]*)）/g) || []).pop(); n = m ? m.slice(1, -1) : null; }
  if (!n) return (h._sv = null);
  const kind = t0 === "famine" || t0 === "bad_harvest" ? "famine" : t0 === "epidemic" ? "epi" : t0 === "war" ? "war" : /火/.test(n) && !/噴火/.test(n) ? "fire" : "quake";
  return (h._sv = { n, kind });
}
const SURV_TEXT = {
  famine: (n) => n + "を、生き延びました。" + pick(["蔵の底に残ったのは、種籾だけでした。", "生き残った者は、まず死んだ者の数を数えました。", "今年の粥は、少しだけ濃くなりました。"]),
  fire: (n, yake) => yake ? "焼け跡に、新しい柱が立ちました。" + n + "から、一年です。" : n + "の焼け跡に、新しい柱が立ち並び始めました。あなたは、生きています。",
  quake: (n) => n + "から一年。暮らしは、少しずつ元に戻ってきました。",
  epi: (n) => n + "の流行が、ようやく収まりました。生き残った者で、寺へ供養に行きました。",
  war: (n) => n + "が終わりました。あなたは、生き延びました。",
  self: (n) => "焼け跡に、新しい柱が立ちました。火事から、一年です。",
  uchi: (n) => "打ちこわされた店を、建て直しました。表の戸だけは、前より頑丈にしました。"
};
function addSurv(s, n, kind, y) {
  s.survived = s.survived || [];
  if (s.survived.some(x => x.n === n)) return false;
  s.survived.push({ n, k: kind, y });
  return true;
}
// 史実の行（HIST）を流したあとに呼ぶ。終わった出来事を「くぐり抜けたもの」に移し、短い一行を出す
function survYear(s) {
  const f = s.flags, act = {};
  for (const h of HIST) { if (!h.tags || !histMatch(h, s)) continue; const m = survMeta(h); if (m) act[m.n] = m; }
  f.survA = f.survA || {};
  for (const n of Object.keys(f.survA)) {
    if (act[n]) continue;
    const a = f.survA[n]; delete f.survA[n];
    if (addSurv(s, n, a.kind, a.y0)) log(s, SURV_TEXT[a.kind](n, f.yakeY === s.year - 1 && a.kind === "fire"), "surv");
  }
  for (const n of Object.keys(act)) if (!f.survA[n] && !(s.survived || []).some(x => x.n === n)) f.survA[n] = { kind: act[n].kind, y0: s.year };
  // 史実にない、自分の家を焼いた火事・打ちこわし
  if (f.yakeY === s.year - 1 && !(s.survived || []).some(x => x.y === f.yakeY && x.k === "fire")) {
    if (addSurv(s, f.yakeN || "家を焼いた火事（" + f.yakeY + "年）", "fire", f.yakeY)) log(s, f.yakeMove === f.yakeY + 1 ? "移った先の長屋で、火事から一年が過ぎました。" : SURV_TEXT.self(), "surv");
  }
  const u = s.mem && s.mem.uchikowasare;
  if (u && u.y === s.year - 1 && addSurv(s, "打ちこわし（" + u.y + "年）", "uchi", u.y)) log(s, SURV_TEXT.uchi(), "surv");
}
function yake(s, n) { s.flags.yakeY = s.year; s.flags.yakeN = n || null; }
// 土蔵・穴蔵があれば、火事の損が減る（土蔵は手入れしだいで焼け落ちることもある）
function dozoMul(s) { const d = s.flags.dozo; return d === "dozo" ? (R() < 0.8 ? 0.45 : 1) : d === "anagura" ? 0.7 : 1; }

/* ---- 小さな喜び：つらい出来事のあとに来やすい。財は増やさず、縁・徳・体を少し動かすだけ ---- */
const JOY_SRC = {
  miya: "Wikipedia「宮参り」（古くは男児は32日目、女児は33日目に、晴れ着を被せて産土神に参詣した）",
  shichi: "Wikipedia「七五三」（江戸時代に始まった神事。天和元年＝1681年の徳川徳松の髪置祝いを前例にするとも伝える。江戸時代中頃から都市部で華やかな風習になった。数え3歳の髪置き、数え5歳の男児の袴着、数え7歳の女児の帯解き）",
  yabu: "Wikipedia「藪入り」（住み込みの丁稚や女中が実家へ帰ることのできた休日。旧暦1月16日と7月16日。都市の商家を中心に広まったのは江戸時代）",
  hanami: ERA_SRC.hanami, asagao: ERA_SRC.asagao
};
const shichiOk = (s) => (["bushi", "kuge"].includes(s.st)) || (KANTO_EDO.includes(s.region) && s.year >= 1720) || (isCity(s) && s.year >= 1760);
const JOYS = [
  { id: "miya", w: 3, when: (s) => s.children.some(c => c.alive && s.year - c.y <= 0), fx: (s) => { const c = s.children.find(c => c.alive && s.year - c.y <= 0); adj(s, { en: 1 }); return ["生まれた子「" + childName(c, s.year) + "」に晴れ着を被せて、産土神の社にお宮参りに行きました。泣き声が、境内によく響きました。", JOY_SRC.miya]; } },
  { id: "kamioki", w: 3, when: (s) => shichiOk(s) && s.children.some(c => c.alive && s.year - c.y === 2), fx: (s) => { const c = s.children.find(c => c.alive && s.year - c.y === 2); adj(s, { en: 1 }); return ["子「" + childName(c, s.year) + "」の髪置きの祝いをしました。数え三つ。これからは、髪を伸ばします。", JOY_SRC.shichi]; } },
  { id: "hakama", w: 3, when: (s) => shichiOk(s) && s.children.some(c => c.alive && c.sex === "m" && s.year - c.y === 4), fx: (s) => { const c = s.children.find(c => c.alive && c.sex === "m" && s.year - c.y === 4); adj(s, { en: 1 }); return ["子「" + childName(c, s.year) + "」の袴着の祝いをしました。小さな袴の裾を、何度も踏んでいました。", JOY_SRC.shichi]; } },
  { id: "obitoki", w: 3, when: (s) => shichiOk(s) && s.children.some(c => c.alive && c.sex === "f" && s.year - c.y === 6), fx: (s) => { const c = s.children.find(c => c.alive && c.sex === "f" && s.year - c.y === 6); adj(s, { en: 1 }); return ["子「" + childName(c, s.year) + "」の帯解きの祝いをしました。付け紐の着物を卒業して、初めて大人と同じ幅の帯を締めました。", JOY_SRC.shichi]; } },
  { id: "yabu", w: 3, when: (s) => s.children.some(c => c.alive && c.hoko), fx: (s) => { const c = s.children.find(c => c.alive && c.hoko); adj(s, { en: 1, hp: 1 }); return ["藪入りの日、奉公に出た子「" + childName(c, s.year) + "」が、一日だけ帰ってきました。背が伸びて、手が荒れていました。", JOY_SRC.yabu]; } },
  { id: "satogaeri", w: 3, when: (s) => s.children.some(c => c.alive && c.out && c.sex === "f"), fx: (s) => { const c = s.children.find(c => c.alive && c.out && c.sex === "f"); adj(s, { en: 1 }); return ["嫁いだ娘「" + childName(c, s.year) + "」が、久しぶりに里帰りしてきました。台所で、昔と同じ場所に立っていました。"]; } },
  { id: "mago", once: true, when: (s) => s.age >= 38 && s.children.some(c => (c.kids || []).some(g => g.alive)), fx: (s) => { adj(s, { en: 1, hp: 1 }); return ["孫を膝に乗せました。重くなったのが孫なのか、自分の膝が弱ったのかは、分かりません。"]; } },
  { id: "seicho", once: true, when: (s) => s.children.some(c => c.alive && !c.out && s.year - c.y >= 12 && s.year - c.y <= 15), fx: (s) => { const c = s.children.find(c => c.alive && !c.out && s.year - c.y >= 12 && s.year - c.y <= 15); adj(s, { hp: 1 }); return ["子「" + childName(c, s.year) + "」の背丈が、いつの間にか自分に追いつきそうになっていました。"]; } },
  { id: "hosaku", once: true, w: 0.6, when: (s) => farm(s) && !hardYear(s), fx: (s) => { adj(s, { hp: 2 }); return ["今年は、穂がよく実りました。久しぶりに、白い飯を炊きました。"]; } },
  { id: "matsuri", once: true, w: 0.4, when: (s) => s.age >= 6 && !["yujo", "mushuku"].includes(s.st), fx: (s) => { adj(s, { en: 1 }); return [isCity(s) ? "町内の祭りが、何年かぶりに賑やかに出ました。山車の後ろを、子どもたちがどこまでもついて歩きました。" : "鎮守の祭りが、何年かぶりに賑やかに開かれました。その晩だけは、誰も去年のことを口にしませんでした。"]; } },
  { id: "hanami", once: true, when: (s) => s.region === "edo" && s.year >= 1721 && s.age >= 6 && !["yujo"].includes(s.st), fx: (s) => { adj(s, { en: 1 }); return ["飛鳥山で花を見ました。去年のことを話す者は、花の下には一人もいませんでした。", JOY_SRC.hanami]; } },
  { id: "asagao", once: true, when: (s) => isCity(s) && ((s.year >= 1804 && s.year <= 1830) || (s.year >= 1848 && s.year <= 1860)), fx: (s) => { adj(s, { hp: 1 }); return ["軒下の朝顔が、今年は見事に咲きました。毎朝、数を数えるのが楽しみになりました。", JOY_SRC.asagao]; } },
  { id: "kosodate", once: true, w: 0.5, when: (s) => s.age < 15 && s.age >= 4, fx: (s) => { adj(s, { hp: 1 }); return [pick(["近所の子らと、日が暮れるまで遊びました。", "母に、新しい着物を縫ってもらいました。", "初めて、自分の名を字で書けました。"])]; } }
];
function isHard(s) {
  if (s.flags.survA && Object.keys(s.flags.survA).length) return true; // 名のある飢饉・大火・地震・疫病・戦乱の年
  if (s.flags.yakeY === s.year) return true;
  return s.yearLogs.some(l => l.k === "bad" && /亡くな|打ちこわ|質流れ/.test(l.t || ""));
}
// 一年の終わりに呼ぶ（死ななかった年だけ）
function joyYear(s) {
  const f = s.flags, hard = isHard(s);
  if (!hard && f.hardY != null && s.year - f.hardY >= 1 && s.year - f.hardY <= 3 && (f.joyY || -99) < f.hardY && R() < 0.18) {
    f.joyDone = f.joyDone || {};
    const pool = JOYS.filter(j => { try { return (!j.once || !f.joyDone[j.id]) && j.when(s); } catch (e) { return false; } });
    if (pool.length) { const j = wpick(pool.map(x => ({ w: x.w || 1, x }))).x, r = j.fx(s); f.joyY = s.year; f.joyDone[j.id] = 1; log(s, r[0], "good", r[1]); }
  }
  if (hard) f.hardY = s.year;
}

/* ---- その時代のめあて（図鑑）。綴りの記録（recordLife の項目）から判定する ---- */
const ERA_GOALS = [
  { id: "kikin", label: "大飢饉（寛永・享保・天明・天保）を生き延びる", test: (r) => (r.surv || []).some(n => /大飢饉/.test(n)) },
  { id: "taika", label: "江戸や京の大火をくぐり抜ける", test: (r) => (r.surv || []).some(n => /の大火/.test(n)) },
  { id: "jishin", label: "大地震か山の噴火を生き延びる", test: (r) => (r.surv || []).some(n => /地震|噴火|島原大変/.test(n)) },
  { id: "ekibyo", label: "コレラか麻疹の大流行を生き延びる", test: (r) => (r.surv || []).some(n => /コレラ|コロリ|麻疹|はしか/.test(n)) },
  { id: "top", label: "立場の段の、いちばん上に立つ", test: (r) => !!r.top },
  { id: "kanreki", label: "還暦（数え六十一）を迎える", test: (r) => (r.ky || 0) >= 61 },
  { id: "meiji", label: "明治の世を見る", test: (r) => (r.dy || 0) >= 1868 && (r.by || 9999) <= 1868 }
];
function eraGoalsOf(r) { return ERA_GOALS.filter(g => { try { return g.test(r || {}); } catch (e) { return false; } }).map(g => g.id); }
function topOf(s) {
  const k = ladderKey(s); if (!k || s.age < 15) return false;
  const L = ladderDef(s, k); if (!L) return false;
  const cap = L.cap != null ? L.cap : L.names.length - 1;
  return lvOf(s, k) >= cap && cap > ladderStart(s, k);
}

/* ---- 初めての一生：数え十五までは死なない（newLife({ guardChild: true }) のときだけ） ---- */
const GUARD_TEXT = "初めての一生なので、数え十五になるまでは死なないようにしてあります。この時代、大名の家でさえ、生まれた子の3人に1人あまりが5歳を迎えるまでに亡くなりました。このゲームでも、ふだんは3人に1人ほどが5歳を迎えられません。";
const GUARD_SRC = "Wikipedia「江戸時代の日本の人口統計」（1671〜1850年に生まれた大名家の子では、5歳未満までの死亡が378.4‰〈村越一哲 1999〉）";
const GUARD_AGE = 14; // 数え十五まで

/* ---------------- 親と祖父母 ---------------- */
function kinAliveP(age) { return age < 45 ? 0.8 : age < 55 ? 0.6 : age < 65 ? 0.38 : age < 75 ? 0.16 : 0.04; }
function makeKin(s) {
  const st = s.st, upper = isNoble(s) || st === "bushi";
  const fa = Math.round(rnd(upper ? 22 : 20, upper ? 45 : 40)), ma = Math.round(rnd(16, Math.min(fa, 34)));
  const nmF = adultNm(st, "m", s.year - fa, s.region, { uji: s.nm && s.nm.uji, tsuji: s.nm && s.nm.tsuji, tier: tierId(s) || undefined });
  if (s.nm && s.nm.uji) nmF.uji = s.nm.uji;
  const nmM = adultNm(st, "f", s.year - ma, s.region, { avoid: [s.nm && s.nm.call] });
  nmM.callUji = 0;
  const kin = [
    { rel: "父", sex: "m", age: fa, alive: true, nm: nmF, st },
    { rel: "母", sex: "f", age: ma, alive: true, nm: nmM, st }
  ];
  [["父方", fa, nmF], ["母方", ma, nmM]].forEach(([side, pa, pnm]) => {
    ["m", "f"].forEach(sx => {
      const ga = pa + Math.round(rnd(18, 30));
      if (R() < kinAliveP(ga)) {
        const nm = adultNm(st, sx, s.year - ga, s.region, sx === "m" ? { uji: side === "父方" ? pnm.uji : "" } : {});
        nm.callUji = 0;
        kin.push({ rel: (sx === "m" ? "祖父" : "祖母"), side, sex: sx, age: ga, alive: true, st, nm });
      }
    });
  });
  if (s.sex === "f" && R() < 0.2) s.flags.onlyDaughter = 1;
  return kin;
}
function kinName(k) { const n = nameOf(k.nm, 40, k.sex) || k.nm.call || ""; return /^（/.test(n) ? "" : n; }
function kinLabel(k) { return (k.side ? k.side + "の" : "") + k.rel + (kinName(k) ? "「" + kinName(k) + "」" : ""); }
function kinOf(s, rel) { return (s.kin || []).find(k => k.rel === rel && k.alive); }
function parentsAlive(s) { return (s.kin || []).filter(k => (k.rel === "父" || k.rel === "母") && k.alive).length; }
// 住まいを共にしている年長の家族（ドット絵と家計に使う）
function kinAtHome(s) {
  if (!s.kin) return [];
  const home = s.st === s.birthStatus && s.region === s.birthRegion && !["so", "mushuku", "yujo"].includes(s.st) && !s.flags.hoko && !s.flags.oku;
  return s.kin.filter(k => {
    if (!k.alive) return false;
    if (s.age < 15) return (k.rel === "父" || k.rel === "母" || k.side === "父方") && !s.flags.hoko && !s.flags.oku && s.st !== "yujo";
    if (!home) return false;
    if (s.sex === "f" && s.married && !s.flags.muko) return false;
    return k.rel === "父" || k.rel === "母" || (k.side === "父方");
  });
}
function kinYear(s) {
  if (!s.kin) return;
  const tags = s.ytags || new Set();
  const harsh = tags.has("famine") || tags.has("epidemic") ? 1.8 : 1;
  for (const k of s.kin) {
    if (!k.alive) continue;
    k.age++;
    const h = baseHazard(k.age) * (STATUS[k.st] ? STATUS[k.st].haz : 1) * harsh * (k.ninjinY && s.year - k.ninjinY <= 4 ? 0.25 : 1) * (k.weakY && s.year - k.weakY <= 1 ? 3 : 1);
    if (R() < h) {
      k.alive = false; k.diedAt = s.age;
      s.flags.kinDeaths = (s.flags.kinDeaths || 0) + 1;
      const away = awayFromKin(s) && s.age >= 15;
      if (!away && s.age >= 15 && (k.rel === "父" || k.rel === "母")) s.flags.funeral = { who: k.rel + (kinName(k) ? "の「" + kinName(k) + "」" : ""), kind: "parent" };
      log(s, (away ? "故郷から知らせが届きました。" : "") + kinLabel(k) + "が、数えで" + (k.age + 1) + "で亡くなりました。", "bad");
      adj(s, { hp: s.age < 15 && (k.rel === "父" || k.rel === "母") ? -3 : -1 });
      if (k.rel === "父" || k.rel === "母") {
        if (s.age < 15) {
          adj(s, { w: -0.25 * Math.max(0, s.wealth) });
          if (parentsAlive(s) === 0 && !s.flags.hoko && s.st !== "yujo") log(s, "両親を亡くし、親類の家に引き取られることになりました。", "bad");
        } else if (k.rel === "父" && away) {
          log(s, "故郷の家は、" + (R() < 0.5 ? "兄弟" : "親類") + "が継ぎました。遠く離れて暮らすあなたには、知らせが届いただけです。", "n");
        } else if (k.rel === "父" && !k.noInherit && !["so", "mushuku", "yujo"].includes(s.st)) {
          inheritFromFather(s);
        }
      }
    }
  }
}
// 父の死：江戸時代は家督の嫡子単独相続（Wikipedia「家督」）
function inheritFromFather(s) {
  const m = s.sex === "m";
  const key = ladderKey(s);
  if (m && !s.flags.notHeir && (s.st === s.birthStatus || s.flags.katoku != null)) {
    s.wealth += sc(s) * rnd(1, 3);
    if (["hanshi", "hatamoto", "gokenin", "oodana", "shin_shake", "shin_monto", "shin_oshi"].includes(key) && lvOf(s, key) === 0) {
      setLv(s, key, 1); s.flags.katoku = 1; riseTitle(s, "跡目を継ぐ");
      log(s, "父の跡目を継ぎ、" + (s.st === "bushi" ? "当主になりました。家禄も、家の借金も、あなたのものです。" : "家の主になりました。"), "rise", "Wikipedia「家督」（江戸時代には嫡子単独相続が確立した。先代の死亡による相続を跡目相続と呼んだ）");
    } else if (s.st === "hyakusho") log(s, "父の田畑と家を継ぎました。検地帳の名請人の名が、あなたに書き換えられます。", "n");
    else log(s, "父の家と仕事を継ぎました。", "n");
    return;
  }
  if (!m && s.flags.onlyDaughter && !s.married) { s.wealth += sc(s) * rnd(0.5, 1.5); log(s, "父には、あなたのほかに子がいません。婿を取って家を継ぐ話が、親類の間で始まりました。", "n", "Wikipedia「婿養子」"); return; }
  log(s, "家は、兄が継ぎました。", "n");
}
// 子ども時代と、年老いた親にまつわる出来事
const KIN_EVENTS = [
  { p: 0.15, when: (s) => s.age >= 4 && s.age < 13 && s.kin.some(k => k.rel === "祖母" && k.alive && storyFor(s, k)), fx: (s) => {
    const g = s.kin.find(k => k.rel === "祖母" && k.alive && storyFor(s, k));
    const st = storyFor(s, g); (g.told = g.told || []).push(st.id);
    log(s, kinLabel(g) + "が、" + st.t, "n", st.src);
  } },
  { p: 0.15, when: (s) => s.age >= 5 && s.age < 15 && s.kin.some(k => k.rel === "祖父" && k.alive) && oldStory(s), fx: (s) => {
    const g = s.kin.find(k => k.rel === "祖父" && k.alive); const h = oldStory(s);
    log(s, kinLabel(g) + "が、若いころの話をしてくれました。" + h.y + "年、" + h.name + "のときのことです。", "n", h.src);
  } },
  { p: 0.08, when: (s) => s.age >= 5 && s.age < 15 && isRural(s) && kinOf(s, "父"), fx: (s) => { adj(s, { hp: 1 }); log(s, "父" + (kinName(kinOf(s, "父")) ? "の「" + kinName(kinOf(s, "父")) + "」" : "") + "に連れられて、田の水を見回りました。", "n"); } },
  { p: 0.08, when: (s) => s.age >= 5 && s.age < 15 && kinOf(s, "母") && !s.flags.hoko, fx: (s) => log(s, "母が、夜遅くまで繕い物をしていました。家の着物は、みな母の手を通っています。", "n") },
  { p: 0.06, when: (s) => s.age >= 6 && s.age < 15 && s.menoto && s.menoto.alive, src: "Wikipedia「乳母」（乳母の子は乳母子・乳兄弟と呼ばれ、格別な絆で結ばれることがあった）", fx: (s) => { adj(s, { en: 1 }); log(s, "乳母子の「" + nameOf(s.menoto.childNm, s.age, s.menoto.childSex) + "」と、一日じゅう遊びました。生まれたときから、ずっと一緒です。", "good"); } },
  { p: 0.08, when: (s) => s.flags.hoko && s.age >= 10 && s.age < 15 && s.kin.some(k => (k.rel === "母" || k.rel === "父") && k.alive), src: "Wikipedia「丁稚」（親元に帰れるのは正月と盆の藪入りだけ）", fx: (s) => log(s, "藪入りで、家に帰りました。母は、あなたの背が伸びたと言いました。三日後、また店に戻りました。", "n") }
];
const STORIES = [
  { id: "suzume", t: "舌切り雀の話をしてくれました。欲張って大きなつづらを選んだお婆さんが、ひどい目に遭う話です。", src: "Wikipedia「舌切り雀」（江戸時代の赤本などで広く知られた昔話）" },
  { id: "hanasaka", t: "花咲か爺の話をしてくれました。枯れ木に灰をまいて花を咲かせた、正直なお爺さんの話です。真似をした隣のお爺さんは、ひどい目に遭います。", src: "Wikipedia「花咲か爺」（江戸時代の赤本の題は『枯木に花咲かせ爺』）" },
  { id: "urashima", t: "浦島太郎の話をしてくれました。亀の背に乗って竜宮へ行き、帰ってくると、知る人は誰もいなかった話です。", src: "Wikipedia「浦島太郎」（江戸時代には、亀の背に乗って竜宮へ行き来する姿が絵に描かれた）" }
];
function storyFor(s, g) { return STORIES.find(x => !(g.told || []).includes(x.id)); }
function oldStory(s) {
  const g = s.kin && s.kin.find(k => k.rel === "祖父" && k.alive); if (!g) return null;
  const from = s.year - g.age + 15, to = s.year - 1;
  const c = HIST.filter(h => {
    const y = Array.isArray(h.y) ? h.y[0] : h.y;
    return y >= from && y <= to && (!h.reg || h.reg.includes(s.region)) && !h.when && !h.kuni && /（[^）]*(乱|変|一揆|地震|飢饉|大火|戦い|陣|噴火|打ちこわし|参り|コレラ)[^）]*）/.test(h.t || "");
  });
  if (!c.length) return null;
  const h = c[c.length - 1];
  const m = (h.t.match(/（([^）]*)）/g) || []).pop();
  return { y: Array.isArray(h.y) ? h.y[0] : h.y, name: m ? m.slice(1, -1) : "大きな出来事", src: h.src };
}
function kinEvents(s) {
  if (!s.kin) return;
  for (const ev of KIN_EVENTS) {
    if (!ev.when(s) || R() >= ev.p) continue;
    const b = s.yearLogs.length; ev.fx(s);
    const esrc = typeof ev.src === "function" ? ev.src(s) : ev.src; if (esrc) for (let i = b; i < s.yearLogs.length; i++) if (!s.yearLogs[i].src) s.yearLogs[i].src = esrc;
  }
}
function awayFromKin(s) {
  if (s.region !== s.birthRegion) return true;
  if (["mushuku", "yujo"].includes(s.st) || s.flags.hoko || s.flags.oku) return true;
  if (s.st !== s.birthStatus && !["so"].includes(s.st)) return true;
  if (s.sex === "f" && s.married && !s.flags.muko) return true;
  return false;
}
// 弔い：身分と住む場所で葬り方が違う。どの家も檀那寺に葬式を頼む（寺請・檀家制度）
function chFuneral(s, f) {
  const k = sc(s), upper = isNoble(s) || s.st === "bushi";
  const o = [];
  if (s.st === "so") o.push({ label: "自ら経を読んで弔う", desc: "徳↑↑", apply: (st) => { adj(st, { toku: 5 }); return ["自ら枕経を読み、" + f.who + "を弔いました。"]; } });
  if (upper) {
    o.push({ label: "菩提寺で葬儀を営み、法要を重ねる", desc: "財↓↓ 徳↑ 縁↑", apply: (st) => { adj(st, { w: -3 * k, toku: 6, en: 3 }); return [f.who + "の葬儀を菩提寺で営み、四十九日まで法要を重ねました。"]; } });
    o.push({ label: "簡素に葬る", desc: "財↓ 縁↓", apply: (st) => { adj(st, { w: -0.8 * k, en: -2 }); return [f.who + "を簡素に葬りました。家の格に見合わないと、陰で言われました。"]; } });
  } else if (s.st === "yujo") {
    o.push({ label: "廓の外の寺に頼んで葬ってもらう", desc: "何も選べない", apply: (st) => { adj(st, { toku: 1 }); return [f.who + "の弔いは、楼主が寺に頼みました。廓を出られないあなたは、手を合わせるだけでした。"]; } });
  } else {
    o.push({ label: "檀那寺の和尚を呼んで弔う", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -0.8, toku: 3 }); return ["檀那寺の和尚を呼んで経を読んでもらい、" + f.who + "を葬りました。戒名の位で、お布施の額が違います。"]; } });
    o.push({ label: "講や近所の手を借りて、つましく葬る", desc: "財↓ わずか 縁↑", apply: (st) => { adj(st, { w: -0.3, en: 2 }); return ["講の仲間と近所の手を借りて、" + f.who + "をつましく葬りました。棺は、皆で担ぎました。"]; } });
  }
  return branch(s, "弔い", f.who + "を、どう弔いますか。", o, s.st === "so" || upper ? undefined : "Wikipedia「檀家制度」（檀家は葬祭供養の一切を檀那寺に任せ、布施を払った）");
}
function chKinCare(s, k) {
  const k1 = kinLabel(k);
  if (awayFromKin(s)) {
    const tied = ["yujo"].includes(s.st) || s.flags.hoko || s.flags.oku;
    return branch(s, "故郷からの知らせ", "故郷から、" + k1 + "が病に伏せっているという知らせが届きました。数えで" + (k.age + 1) + "。", [
      ...(tied ? [] : [{ label: "故郷へ帰って看病する", desc: "財↓ 体↓ 徳↑ 道中は危うい", apply: (st) => { adj(st, { w: -Math.max(0.5, 1 * sc(st)), hp: -3, toku: 5, en: 1 }); addRisk(st, 0.006, "看病に帰る道中で", "急ぐ旅でした。"); k.cared = 1; return ["故郷へ帰り、看病しました。"]; } }]),
      { label: "薬代を故郷へ送る", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -Math.max(0.3, 0.6 * sc(st)), toku: 2 }); return ["故郷へ向かう飛脚に、薬代を託しました。"]; } },
      { label: "帰れない", desc: "徳↓", apply: (st) => { adj(st, { toku: -1 }); return [tied ? "奉公の身では、勝手に帰ることはできません。" : "帰れませんでした。遠い空の下で、無事を祈るだけです。"]; } }
    ]);
  }
  return branch(s, "老いた親", k1 + "が病に伏せっています。数えで" + (k.age + 1) + "。", [
    { label: "そばで看病する", desc: "体↓ 徳↑ 縁↑", apply: (st) => { adj(st, { hp: -3, toku: 4, en: 2 }); k.cared = 1; return ["つきっきりで看病しました。"]; } },
    { label: "医者を呼ぶ", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -Math.max(0.5, 1 * sc(st)), toku: 2 }); return ["医者を呼んで、診てもらいました。脈を取って、首をかしげて、薬を置いていきました。"]; } },
    { label: "いつもどおり働く", desc: "徳↓", apply: (st) => { adj(st, { toku: -2 }); return ["いつもどおり働きました。誰かが働かなければ、皆が飢えます。"]; } }
  ]);
}

/* ---------------- 家計（世帯）と、財を元手にした稼ぎ ---------------- */
function household(s) {
  const home = s.children.filter(c => c.alive && !c.out && s.year - c.y >= 0);
  const spouse = s.married && s.spouseAlive && !["so", "yujo"].includes(s.st);
  let workers = s.age >= 60 ? 0.5 : 1, mouths = 1;
  if (s.flags.inkyo) workers *= 0.4;
  if (spouse) { workers += s.age >= 60 ? 0.5 : 1; mouths += 1; }
  for (const c of home) {
    const a = s.year - c.y;
    if (a < 10) mouths += 0.45;
    else if (a < 15) { mouths += 0.7; workers += 0.4; }
    else { mouths += 1; workers += 1; }
  }
  if (s.age >= 15 && s.kin && !isNoble(s) && s.st !== "bushi") for (const k of kinAtHome(s)) { mouths += 1; workers += k.age < 60 ? 0.6 : 0.15; }
  const small = home.filter(c => s.year - c.y < 15).length;
  let extra = 0;
  if (isNoble(s)) extra = small * 1.3;
  else if (s.st === "bushi") extra = (spouse ? 1.2 : 0) + small * 0.6;
  return { workers, mouths, extra, size: 1 + (spouse ? 1 : 0) + home.length };
}
function investments(s, tags) {
  const bad = tags.has("famine") || tags.has("disaster");
  if (s.loans > 0) {
    s.wealth += s.loans * 0.15;
    // 貸し金が多いほど、返せない家も増える
    if (R() < (bad ? 0.35 : 0.13) * (1 - s.sai / 200) * (1 + Math.min(1, s.loans / (15 * sc(s))))) {
      const loss = s.loans * rnd(0.25, 0.6); s.loans -= loss;
      log(s, bad ? "この年の災いで、金を貸した家々が返せなくなりました。夜逃げした家もあります。" : "金を貸した家が夜逃げし、貸した分の一部が戻りませんでした。", "bad");
    } else if (R() < 0.08) { adj(s, { en: -2 }); log(s, "利息の取り立てに回りました。近所の目が、年々冷たくなっています。", "n"); }
  }
  if (s.flags.trade) {
    const t = s.flags.trade; s.flags.trade = 0;
    const back = t.amt * (bad ? rnd(0.2, 1.1) : rnd(0.4, 2.0));
    s.wealth += back;
    log(s, (back >= t.amt ? t.ok : t.ng) + "（元手 " + fmtW(t.amt) + " 両 → " + fmtW(back) + " 両）", back >= t.amt ? "good" : "bad");
  }
  if (s.flags.mujin > 0) {
    s.flags.mujin--; s.wealth -= 0.3;
    if (R() < 0.25 && !s.flags.mujinHit) { s.flags.mujinHit = 1; s.wealth += 2.2; log(s, "頼母子講のくじに当たり、まとまった金を受け取りました。残りの年は、掛け金を払い続けます。", "good"); }
    else if (R() < 0.04) { s.flags.mujin = 0; log(s, "頼母子講の世話役が、集めた掛け金を持って消えました。", "bad"); }
  }
  if (s.flags.guard > 0) s.flags.guard--;
  if (s.flags.shutsushiStop > 0) s.flags.shutsushiStop--;
}
/* ---------------- 財の吸い込み口（釣り合いの調整） ---------------- */
// 豊かになった家ほど、出ていく金も増える。生まれたときの暮らしの感触は変えず、貯まったあとの雪だるまを止める。
// 率と額はゲーム上の割り切り。年と身分で絞った史実の出来事には、出典を添える
const BUNGEN_TEXT = {
  hyakusho: ["暮らし向きがよくなると、村の祭りの寄付も、親類の婚礼の祝儀も、分限に応じて求められます。", "名の通った家には、村の入用の立て替えと、親類の無心が回ってきます。", "冠婚葬祭の振る舞いは、家の格に合わせるものです。格が上がれば、膳も増えます。"],
  chonin: ["商いが大きくなると、付き合いは物入りです。町内の祝儀、寺社の奉加帳、奉公人の仕着せ。", "店が大きくなると、親類も、昔なじみも、手代の親も、みな頼みごとを持ってきます。", "盆と暮れの付け届けは、もらうより出すほうが多いものです。"],
  bushi: ["家格に見合った供揃えと、家来の給金、親類の付き合い。武家の体面は、禄より先に財を食います。", "上役と同役への盆暮れの付け届けは、欠かせません。欠かすと、何かが起きます。"],
  kuge: ["装束の新調と、家礼の付き合い。公家の体面は、家禄の何倍も物入りです。"],
  def: ["財ができると、親類や知り合いの無心も増えます。断れば、角が立ちます。", "暮らしに余裕ができると、寺社の寄進の頼みが、毎月のように来ます。"]
};
// 生まれの家の財（身分の規模に対する倍率）。もともと財のある家（公家など）は、そこから数える
function birthW(s) { const d = STATUS[s.st]; if (!d || s.st !== s.birthStatus) return 0; return (d.w0 || 0) * (s.tier && s.tier.wMul || 1) / sc(s); }
function bungen(s) {
  if (s.age < 15 || ["yujo", "so", "mushuku"].includes(s.st) || s.flags.hoko || s.flags.oku) return;
  const k = sc(s), T = Math.max(7, 1.3 * birthW(s)) * k;
  if (s.wealth <= T) return;
  const over = s.wealth - T, r = 0.07 + 0.08 * Math.min(1, over / (20 * k));
  const c = over * r;
  s.wealth -= c;
  if (c >= 0.4 * k && (s.flags.bungenY || -99) <= s.year - 6 && R() < 0.3) {
    s.flags.bungenY = s.year;
    const t = BUNGEN_TEXT[s.st] || BUNGEN_TEXT.def;
    log(s, pick(t) + "この一年で、" + fmtW(c) + " 両が付き合いと扶けに消えました。", "n");
  }
}
// 財に比べて大きな損：財が多いほど狙われやすく、失う額も財に比べて大きい
function wealthShock(s) {
  if (s.age < 18 || ["yujo", "so", "mushuku"].includes(s.st) || s.flags.hoko || s.flags.oku) return;
  const k = sc(s), x = s.wealth / k, x0 = Math.max(5, 1.2 * birthW(s));
  if (x < x0) return;
  const p = Math.min(0.14, 0.02 + 0.025 * Math.log2(x / x0 + 1));
  if (R() >= p) return;
  const city = isCity(s) || s.flags.joka, kin = (s.kin || []).some(q => q.alive && q.rel !== "父" && q.rel !== "母") || s.children.some(c => c.alive && c.out);
  const W = s.wealth;
  const list = [
    { w: city ? 3 : 1.2, id: "kaji", f: rnd(0.3, 0.6), t: city ? "近くの町から出た火が風にあおられ、家と蔵の中の品を焼きました。蔵の戸の目塗りが、間に合いませんでした。" : "夜中に、母屋から火が出ました。家財の多くが灰になりました。" },
    { w: x > 10 ? 2 : 0.8, id: "goto", f: rnd(0.25, 0.45), t: "押し込みが入りました。刃物を突きつけられ、蔵の鍵を渡しました。金のありかは、奉公人か出入りの者が漏らしたようです。" },
    { w: 1.5, id: "mushin", f: rnd(0.15, 0.3), t: kin ? "親類が、商いのしくじりの穴埋めを頼みに来ました。断りきれず、まとまった金を出しました。返ってくるとは、誰も思っていません。" : "昔なじみが、どうしてもと金を借りに来ました。証文は書きましたが、返ってくるとは思っていません。" },
    { w: 1, id: "ukeoi", f: rnd(0.2, 0.4), t: "請け人として判を押した相手が、借りた金を返さずに姿を消しました。貸し手は、判を押したあなたのところへ来ました。" },
    { w: 0.8, id: "kuji", f: rnd(0.15, 0.3), t: "地境と貸し金のことで、出入り（訴訟）になりました。裁きを待つあいだ、公事宿の宿賃と礼金が、毎日かかりました。" }
  ];
  if (s.st === "chonin") list.push({ w: 2, id: "tedai", f: rnd(0.25, 0.5), t: "番頭が、何年も帳面をごまかして店の金を抜いていたことが分かりました。抜かれた金は、もう遊所に消えていました。" });
  if (["chonin", "shokunin", "gyomin"].includes(s.st)) list.push({ w: 1.5, id: "soba", f: rnd(0.25, 0.5), t: "大きく仕入れた品の値が、急に崩れました。売っても、仕入れの値には届きません。" });
  if (s.st === "hyakusho") list.push({ w: 1.5, id: "shichi", f: rnd(0.2, 0.4), t: "質に取った田畑の元の持ち主たちが、質地の請け戻しを求めて寄合で騒ぎ出しました。結局、安い値で返すことになりました。" });
  if (s.loans > 0) list.push({ w: 3, id: "kashi", f: 0, t: "" });
  const e = wpick(list);
  if (e.id === "kashi") {
    const lost = s.loans * rnd(0.5, 0.9); s.loans -= lost;
    log(s, "金を貸していた家々が、続けて返せなくなりました。証文の束は残りましたが、取り立てるあてはありません（貸し金 −" + fmtW(lost) + " 両）。", "bad");
    (s.mem = s.mem || {}).sonshitsu = { l: "kashi", a: s.age, y: s.year };
    return;
  }
  const loss = W * e.f * (e.id === "kaji" ? dozoMul(s) : 1); s.wealth -= loss; if (e.id === "kaji") yake(s);
  log(s, e.t + "（財 −" + fmtW(loss) + " 両）", "bad", e.id === "kuji" ? "Wikipedia「公事宿」（公事訴訟や裁判のために地方から来た者を宿泊させた江戸時代の宿屋）" : e.id === "shichi" ? "Wikipedia「田畑永代売買禁止令」（質流れなどで実際上は土地の売買が行われた）" : undefined);
  (s.mem = s.mem || {}).sonshitsu = { l: e.id, a: s.age, y: s.year };
}
// 江戸の世ならではの、財を吸う出来事（年・地域・身分で絞る）
const TAIKA = [
  { y: 1682, reg: "edo", n: "天和の大火" }, { y: 1772, reg: "edo", n: "明和の大火" }, { y: 1788, reg: "kamigata", n: "天明の大火" },
  { y: 1806, reg: "edo", n: "文化の大火" }, { y: 1829, reg: "edo", n: "文政の大火" }
];
const richCho = (s) => s.st === "chonin" && !s.flags.hoko && (tierId(s) === "oodana" || s.flags.noren || s.wealth > 12 * sc(s));
const richMura = (s) => s.st === "hyakusho" && (tierId(s) === "shoya" || lvOf(s, "hyakusho") >= 3 || s.wealth > 12 * sc(s));
const GOYO_SRC = "Wikipedia「御用金」（江戸幕府・藩・旗本などが財政窮乏を補うため臨時で農民・商人に課した金。体裁は借上金で利子は年2〜3％と低く、時代が下ると元本も利子も払われず、実質は強制献金と同じになった。幕府の御用金は宝暦11年＝1761年以後少なくとも16回。宝暦のときは大坂の有力町人205名から170.3万両を集めた）";
function edoLevy(s) {
  if (s.age < 15 || !s.alive || s.forceDeath) return;
  const y = s.year, f = s.flags, k = sc(s), W = s.wealth;
  // 大火（町に住む者）。明暦の大火（1657）は、江戸の地域の山場の選択で扱う
  for (const T of TAIKA) if (y === T.y && s.region === T.reg && isCity(s) && W > 0.5 && !["yujo", "so"].includes(s.st) && !(T.y === 1788 && s.st !== "kuge" && R() < 0.5)) { // 天明の大火は京の火事（上方のうち大坂の者は焼けない）
    const kura = dozoMul(s), loss = W * rnd(0.35, 0.7) * kura; s.wealth -= loss; yake(s, T.n);
    log(s, T.n + "で、" + (s.st === "chonin" || s.st === "shokunin" ? "店も家財も焼けました。" : "住まいと家財が焼けました。") + (kura < 1 ? (s.flags.dozo === "dozo" ? "目張りをした土蔵の中の品は、焼け残りました（" : "穴蔵にしまった品は、焼け残りました（") : "焼け跡に残ったのは、蔵の中の少しの品だけでした（") + "財 −" + fmtW(loss) + " 両）。", "bad", TAIKA_SRC[T.n]);
  }
  // 宝暦の御用金（大坂の有力町人）
  if (y === 1761 && s.region === "kamigata" && richCho(s) && W > 4 * k) {
    const c = W * rnd(0.25, 0.4); s.wealth -= c;
    log(s, "お上から、御用金を差し出すよう命じられました。大坂の名のある町人二百あまりが呼び出され、あなたの店の名も帳面にありました。年二分か三分の利子で、いずれ返すそうです（財 −" + fmtW(c) + " 両）。", "bad", GOYO_SRC);
    f.goyoY = y; (s.mem = s.mem || {}).goyokin = { l: "1761", a: s.age, y };
  } else if (y > 1761 && isCity(s) && richCho(s) && W > 8 * k && (f.goyoY || -99) <= y - 8 && R() < 0.035) {
    const c = W * rnd(0.15, 0.3); s.wealth -= c; f.goyoY = y; (s.mem = s.mem || {}).goyokin = { l: "fu", a: s.age, y };
    log(s, "町奉行所に呼び出され、" + pick(["海防の費え", "飢えた者の御救いの費え", "御城の普請の費え"]) + "として、御用金を差し出すよう言い渡されました。断るという選択は、ありませんでした（財 −" + fmtW(c) + " 両）。", "bad", GOYO_SRC);
  }
  // 藩の御用金（城下や在の富裕な町人・百姓）
  if (y >= 1680 && !isCity(s) && (richCho(s) || richMura(s)) && W > 8 * k && (f.goyoY || -99) <= y - 8 && R() < 0.03) {
    const c = W * rnd(0.15, 0.3); s.wealth -= c; f.goyoY = y; (s.mem = s.mem || {}).goyokin = { l: "han", a: s.age, y };
    log(s, "藩の台所が苦しく、領内の富裕な家々に御用金が割り当てられました。あなたの家の名は、上から数えたほうが早いところにありました（財 −" + fmtW(c) + " 両）。", "bad", GOYO_SRC);
  }
  // 打ちこわし（狙われる側）。米屋・質屋・酒屋などの富豪が襲われた
  const ucY = { 1733: ["edo"], 1787: ["edo", "kamigata"], 1837: ["kamigata"], 1866: ["edo", "kamigata"] }[y];
  const segyo = (f.segyoY || -99) >= y - 8 ? 0.3 : (f.urioshimiY || -99) >= y - 8 ? 1.8 : 1;
  if (ucY && ucY.includes(s.region) && richCho(s) && !f["uc" + y] && R() < (y === 1837 ? 0.5 : 0.35) * segyo) {
    f["uc" + y] = 1; const loss = W * rnd(0.3, 0.6); s.wealth -= loss; (s.mem = s.mem || {}).uchikowasare = { l: "u", a: s.age, y };
    log(s, (y === 1837 ? "大塩の一党が船場の豪商の店に大砲と火矢を放ち、火はあなたの店にも移りました（大塩焼け）。" : "米の値に怒った町の者たちが、あなたの店に押し寄せました。戸を破り、帳面を破り、米俵を往来にぶちまけていきました。") + "（財 −" + fmtW(loss) + " 両）", "bad", y === 1837 ? "Wikipedia「大塩平八郎の乱」（北船場で三井呉服店や鴻池屋などの豪商を襲い、豪商の家に大砲や火矢を放った。火災〈大塩焼け〉が激しくなった）" : y === 1866 ? "Wikipedia「世直し一揆」（長州征伐の決定で米価が上がり、都市部では打ちこわしが、地方では一揆が頻発した。特に慶応2年＝1866年の第2次長州征伐中に最高潮に達した）" : "Wikipedia「打ちこわし」（民衆が米屋・質屋・酒屋などの富豪を襲い、家屋の破壊や家財の略奪を行った。1733年に江戸で初めて起き、天明年間には江戸・大坂・京都などに及んだ）");
  }
  if (y === 1866 && richMura(s) && !f.uc1866 && R() < 0.25 * segyo) {
    f.uc1866 = 1; const loss = W * rnd(0.25, 0.5); s.wealth -= loss; (s.mem = s.mem || {}).uchikowasare = { l: "u", a: s.age, y };
    log(s, "米の値が上がり続け、近在の村々の者が「世直し」を叫んで、質に取った田畑の証文と米を出せとあなたの家に押しかけました。蔵が開けられました（財 −" + fmtW(loss) + " 両）。", "bad", "Wikipedia「世直し一揆」（慶応2年＝1866年の第2次長州征伐中と、戊辰戦争中に最高潮に達した）");
  }
  // 札差（浅草蔵前）：1724年に株仲間。棄捐令（1789）と無利子年賦返済令（1843）で貸し金を棒引きにされた
  if (s.st === "chonin" && s.region === "edo" && tierId(s) === "oodana" && y >= 1724 && f.fudasashi == null && s.age >= 15) {
    f.fudasashi = R() < 0.35 ? 1 : 0;
    if (f.fudasashi) log(s, "あなたの家の商いは、浅草蔵前の札差です。旗本・御家人の蔵米を受け取って売り、手数料を取ります。蔵米を抵当に、金も貸しています。こちらのほうが、ずっともうかります。", "n", "Wikipedia「札差」（幕府から旗本・御家人に支給される米の仲介を業とした。蔵米を抵当に金を用立てる金融が重要な業務になった。1724年、蔵前の札差109人の株仲間がほぼ認められた）");
  }
  if (f.fudasashi && s.st === "chonin" && (y === 1789 || y === 1843) && W > 0) {
    const loss = W * (y === 1789 ? rnd(0.4, 0.6) : rnd(0.2, 0.35)); s.wealth -= loss; (s.mem = s.mem || {}).kien = { l: "k", a: s.age, y };
    log(s, (y === 1789 ? "お上が棄捐令を出しました。天明四年より前に旗本・御家人に貸した金は、すべて棒引きです。それより後の分も、利子を下げて長い年賦にされました。" : "お上が、札差の貸し金を無利子の年賦で返させるお触れを出しました。五十年に一度の、棒引きです。") + "帳場の証文が、ただの紙になりました（財 −" + fmtW(loss) + " 両）。", "bad", "Wikipedia「棄捐令」（寛政元年＝1789年、天明4年以前の借金は債務免除、以後は年利を18%から6%に下げて永年賦とした。棒引きの総額は札差88人分で118万両余り、1軒平均1万3500両。天保14年＝1843年には無利子年賦返済令が出された）");
  }
  // 相対済し令：金公事（貸し借りの訴え）を奉行所が取り上げなくなる
  if ([1661, 1685, 1702, 1719].includes(y) && s.loans > 0.5) {
    const lost = s.loans * rnd(0.3, 0.5); s.loans -= lost;
    log(s, "お上が、金の貸し借りの訴えはもう取り上げない、当人同士で済ませよと触れを出しました（相対済し令）。返さない家に、打つ手がなくなりました（貸し金 −" + fmtW(lost) + " 両）。", "bad", "Wikipedia「相対済し令」（金公事＝金銀貸借の訴訟を幕府は取り上げず、当事者同士の解決を命じた。寛文元年＝1661年に初めて出され、貞享2年＝1685年・元禄15年＝1702年にも出された。享保4年＝1719年の相対済令は、金公事を永年にわたって取り上げないとした）");
  }
  // 大名貸の踏み倒し（お断り）
  if (f.daimyoKashi > 0) {
    if (R() < (y >= 1800 ? 0.1 : 0.07)) {
      const lost = f.daimyoKashi * rnd(0.6, 1); f.daimyoKashi -= lost; if (f.daimyoKashi < 0.5) f.daimyoKashi = 0;
      (s.mem = s.mem || {}).okotowari = { l: "1", a: s.age, y };
      log(s, "金を貸していた大名家から、使いが来ました。これまでの借りは返せない、と言うのです（お断り）。証文を破られただけで、詫びの品が一つ届きました（貸し金 −" + fmtW(lost) + " 両）。", "bad", "Wikipedia「大名貸」（大坂・京都・江戸などの有力商人が大名に行った金融。藩による一方的な債務破棄〈踏み倒し〉で商人が破産することもあった。三井高房『町人考見録』には、お断りで破産した京都の町人48家の例が記されている）");
    } else { s.wealth += f.daimyoKashi * 0.08; }
  }
  // 主家の改易・減封（大名家の家臣）。江戸の初めは、跡継ぎがいないことや法度に背いたことで取り潰される大名家が多かった
  if (s.st === "bushi" && s.sex === "m" && ["hanshi", "joshi", "kachi"].includes(tierId(s) || "hanshi") && !f.ex && !isCity(s)) {
    const pk = y < 1652 ? 0.008 : 0.0012;
    if (R() < pk) {
      s.st = "ronin"; f.kaieki = 1; f.ex = null; s.region = cityOf(s); f.joka = 0; s.wealth = Math.min(s.wealth, 1.5 * k) * 0.6; adj(s, { en: -8 }); rpReset(s);
      (s.mem = s.mem || {}).kaieki = { l: "1", a: s.age, y };
      log(s, (y < 1652 ? "殿が跡継ぎを定めないまま急に亡くなり、" : "殿が幕府の法度に背いたと咎められ、") + "主家は改易になりました。城は明け渡され、家臣は皆、禄を失いました。あなたは、浪人になりました。", "bad", "Wikipedia「改易」（改易の理由としては、世嗣断絶〈無嗣断絶〉と幕法違反によるものが多かった。改易による藩の取り潰しは必然的に多くの浪人を生んだ）");
    } else if (R() < 0.003) {
      f.ryoLost = (f.ryoLost || 0) + 1; adj(s, { en: -3 });
      log(s, "主家が減封になりました。家臣の禄も、家ごとに削られました。", "bad", "Wikipedia「改易」（大名の改易・減封）");
    }
  }
  // 藩の借上（俸禄の一部を借りる形で支給を止める。返されず、毎年の恒例になった）
  if (f.kariage > 0) f.kariage--;
}
const TAIKA_SRC = {
  "天和の大火": "Wikipedia「天和の大火」（天和2年12月28日＝1683年1月25日）",
  "明和の大火": "Wikipedia「明和の大火」（明和9年2月29日＝1772年4月1日に江戸で発生。明暦の大火・文化の大火とともに江戸三大大火）",
  "天明の大火": "Wikipedia「天明の大火」（天明8年1月30日＝1788年3月7日に京都で発生。御所・二条城などを焼き、京都の市街の8割以上が灰燼に帰した）",
  "文化の大火": "Wikipedia「文化の大火」（文化3年3月4日＝1806年4月22日、芝・車町から出火。延焼530町、焼失家屋12万6000戸、死者1200人を超えた）",
  "文政の大火": "Wikipedia「文政の大火」（文政12年3月21日＝1829年4月24日、神田佐久間町から出火。焼失家屋37万、死者2800人余り）"
};
function skillBonus(s) {
  if (isOfficial(s) || s.st === "yujo" || s.st === "so") return 0;
  const craft = (s.plan && ["k_ude", "p_kufu", "p_umi", "g_keiko", "w_setta", "h_soroban"].includes(s.plan.id)) || s.st === "shokunin";
  return s.sai / (craft ? 160 : 450);
}
function helpFromKin(s) {
  if (s.age < 15 || isNoble(s) || s.st === "so" || s.st === "yujo") return;
  const tags = s.ytags || new Set(), poor = s.wealth < 5;
  const who = s.st === "kawata" ? "村の者" : isCity(s) ? pick(["長屋の隣の家", "大家", "同じ長屋の人", "昔なじみ"]) : pick(["親類", "五人組の家", "近所の人", "同じ村の人"]);
  if (tags.has("famine") && poor && R() < s.en / 110) {
    adj(s, { hp: 5, w: 0.5 });
    for (const r of s.risks || []) if (/飢/.test(r.cause)) r.p *= 0.5;
    log(s, who + "が、自分たちも苦しいなかで、米を少し分けてくれました。", "good");
    return;
  }
  if (s.hp < 28 && (s.flags.careYear || -99) <= s.year - 3 && R() < s.en / 90) {
    s.flags.careYear = s.year; adj(s, { hp: 7 });
    log(s, "寝込んでいるあいだ、" + who + "が代わる代わる様子を見に来てくれました。", "good");
    return;
  }
  if (s.wealth < -3 && (s.flags.debtHelp || -99) <= s.year - 6 && R() < s.en / 160) {
    s.flags.debtHelp = s.year; s.wealth = s.wealth * 0.5;
    log(s, who + "が、借金の半分を肩代わりしてくれました。いつか返さなければなりません。たぶん。", "good");
  }
}
// 日常の危うさ（喧嘩・賭場など）。数値は推計できないためゲーム上の割り切り
function dailyViolence(s) {
  if (s.age < 15) return null;
  if (s.st === "mushuku") return { p: 0.012, k: "mushuku" };
  return null;
}

/* ---------------- 1年の準備（分岐点を積む） ---------------- */
function prepareYear(s) {
  const a = s.age, q = s.queue, f = s.flags;
  s.branchThisYear = false;
  const m = s.sex === "m";
  if (a >= 15) { const rb = riseBranch(s); if (rb) { q.push(rb); s.branchThisYear = true; } }
  // 元服・成人
  if (a === 12 && (isNoble(s) || (s.st === "bushi" && !m)) && !f.genpuku && s.st === s.birthStatus) { q.push(chGenpuku(s)); s.branchThisYear = true; }
  if (a === 14 && s.st === "bushi" && m && !f.coming && s.st === s.birthStatus) { f.genpuku = 1; q.push(chIchinin(s)); s.branchThisYear = true; }
  if (a === 10 && !f.hokoAsked && !s.branchThisYear && s.st === s.birthStatus && ((m && ["chonin", "hyakusho", "gyomin", "shokunin"].includes(s.st) && !["oodana", "shoya", "amimoto", "oyakata"].includes(tierId(s))) || (!m && ["chonin", "hyakusho"].includes(s.st))) && R() < (s.st === "chonin" ? 0.75 : 0.35)) { f.hokoAsked = 1; q.push(chHoko(s)); s.branchThisYear = true; }
  if (a === 15 && ["hyakusho", "gyomin", "chonin", "shokunin", "kawata", "ashigaru", "ronin", "shinshoku", "geino"].includes(s.st) && !f.coming && !f.hoko && !f.oku) { q.push(chIchinin(s)); s.branchThisYear = true; }
  if (a === 15 && !f.coming) f.coming = 1;
  // 政変・大事件
  for (const P of POLITICS) {
    if (P.y !== s.year || f["pol_" + P.id] || !polAffected(s) || !polWho(s, P)) continue;
    if (polChoiceEligible(s)) { q.unshift(polChoice(s, P)); s.branchThisYear = true; }
    else if (s.age >= 6) polAuto(s, P);
  }
  if (a >= 12 && !s.branchThisYear && !["so", "kuge"].includes(s.st)) {
    const b = regionBranch(s);
    if (b) { q.push(b); s.branchThisYear = true; }
    else if (["hyakusho", "gyomin", "kawata"].includes(s.st) && a >= 15 && f.badY === s.year - 1 && s.wealth < 2 * sc(s) && (f.hungerAt || -99) <= a - 6 && R() < 0.5) { f.hungerAt = a; q.push(chHunger(s)); s.branchThisYear = true; }
    else if (s.st === "hyakusho" && m && a >= 18 && s.year >= 1650 && !(f.guard > 0) && (f.ikkiAt || -99) <= a - 12 && R() < (f.badY === s.year - 1 ? 0.09 : 0.025)) { f.ikkiAt = a; q.push(chIkki(s)); s.branchThisYear = true; }
    else if (!m && a >= 12 && a <= 18 && !s.married && !f.miuriAsked && !f.oku && ["hyakusho", "gyomin", "chonin"].includes(s.st) && (s.wealth < -2 || (f.badY === s.year - 1 && ["mizunomi", "tanagari", "amiko"].includes(tierId(s)))) && R() < 0.18) { q.push(chMiuri(s)); s.branchThisYear = true; }
  }
  if (f.funeral && a < 15) f.funeral = null;
  if (!s.branchThisYear) {
    if (s.hp < 22 && s.st !== "so" && a >= 25 && !f.sickAsked) { f.sickAsked = 1; q.push(chSick(s)); s.branchThisYear = true; }
    else if (s.wealth < -4.5 * Math.max(1, sc(s) / 2) && !["yujo", "so"].includes(s.st) && a >= 18 && (f.escAsked || 0) <= a - 5) { f.escAsked = a; q.push(chEscape(s)); s.branchThisYear = true; }
    else if ((!s.married || (!s.spouseAlive && f.widowedAt != null && a - f.widowedAt >= 1)) && !["yujo", "mushuku"].includes(s.st) && !f.oku && !(f.hoko && m) && (s.st !== "so" || (f.sect === "shin" && m)) && a >= (s.sex === "f" ? 15 : 17) && a <= (s.marriages > 0 ? 48 : 40) && R() < marryChance(s)) { q.push(chMarry(s)); s.branchThisYear = true; }
    else if (a >= 18 && s.kin && R() < 0.06 && s.kin.some(k => k.alive && (k.rel === "父" || k.rel === "母") && k.age >= 50 && !k.cared)) { const k = s.kin.find(k => k.alive && (k.rel === "父" || k.rel === "母") && k.age >= 50 && !k.cared); k.cared = 1; q.push(chKinCare(s, k)); s.branchThisYear = true; }
    else if (f.funeral && a >= 15) { const fu = f.funeral; f.funeral = null; q.push(chFuneral(s, fu)); s.branchThisYear = true; }
    else if (a >= 20 && a <= 45 && !["so", "yujo", "mushuku", "kuge"].includes(s.st) && !f.oku && !f.hoko && (f.tenAt || -99) <= a - 8 && R() < 0.02) { f.tenAt = a; const b = chTenshoku(s); if (b) { q.push(b); s.branchThisYear = true; } }
    else if (a >= 55 && !f.inkyoAsked && !f.inkyo && !["so", "yujo", "mushuku"].includes(s.st) && s.children.some(c => c.alive && c.heir && s.year - c.y >= 18) && R() < 0.3) { const b = chInkyo(s); if (b) { q.push(b); s.branchThisYear = true; } }
    if (!s.branchThisYear && a >= 16) { const kb = kakeBranch(s); if (kb) { q.push(kb); s.branchThisYear = true; } }
    if (!s.branchThisYear && a >= 14 && R() < 1.25 * ({ so: 0.26, bushi: 0.25, kuge: 0.22, chonin: 0.27, shokunin: 0.26, gyomin: 0.24, geino: 0.3, kawata: 0.26, ashigaru: 0.25, ronin: 0.28, shinshoku: 0.25, mushuku: 0.3, yujo: 0.3, hyakusho: 0.24 }[s.st] || 0.22)) {
      const yt = yearTags(s);
      const pool = SMALL.filter(e => { try { return e.when(s) && !blocked(e, yt) && !(f["ev_" + e.id] && e.once); } catch (err) { return false; } });
      if (pool.length) {
        const e = wpick(pool.map(x => ({ w: (GENERIC_EV.includes(x.id) ? 0.08 : 1) / (1 + 2.5 * (f["ev_" + x.id] || 0)), x }))).x;
        const b = Object.assign({ kind: "event", evId: e.id }, e.build(s));
        const prev = s.mem && s.mem[e.id];
        if (prev) b.lead += "（" + agoText(s.age - prev.a) + "にも同じようなことがあり、そのときは「" + prev.l + "」を選びました。）";
        f["ev_" + e.id] = (f["ev_" + e.id] || 0) + 1;
        q.push(b); s.branchThisYear = true;
      }
    }
    if (!s.branchThisYear && !["so", "yujo"].includes(s.st) && a >= 50 && a % 5 === 2 && R() < 0.4) {
      q.push(branch(s, "人生の分岐点 ― 出家", "数えで" + (a + 1) + "。白髪も増え、来世のことを考えるようになりました。", [
        { label: "出家する", desc: "徳↑↑ 俗世の身分は手放す（寺への志納 " + fmtW(0.8 * sc(s)) + "）", apply: (st) => { const c = 0.8 * sc(st); st.wealth -= c; return shukke(st).concat(["寺への志納に、" + fmtW(c) + " 両を納めました。"]); } },
        { label: "まだ早い", desc: "俗世にとどまる", apply: () => ["まだ早いと思いました。この時代、それなりに遅い年齢です。"] }
      ]));
      s.branchThisYear = true;
    }
  }
  q.push(() => planPrompt(s));
}
function marryChance(s) {
  let p = 0.12 + s.en / 400 + (s.plan && s.plan.eff.marry ? s.plan.eff.marry : 0);
  if (s.flags.wantMarry) p += 0.15;
  if (s.marriages > 0) p *= 0.85;
  if (s.age > 30) p *= 0.6;
  if (s.flags.noren && !s.married) p += 0.2;
  if (s.st === "chonin" && s.flags.hoko && s.sex === "f") p *= 0.6;
  return clamp(p, 0, 0.7);
}

/* ---------------- 1年の処理 ---------------- */
function runYear(s) {
  s.risks = s.risks || [];
  s.lastRisk = riskOf(s);
  nameMilestones(s);
  ensurePlan(s);
  const a = s.age, e = (s.plan && s.plan.eff) || {}, f = s.flags;
  if (f.katokuLater && a >= 15) { f.katokuLater = 0; const k = ladderKey(s); if (k && lvOf(s, k) === 0) { setLv(s, k, 1); f.katoku = 1; riseTitle(s, "家督を継ぐ"); log(s, "数え十六になり、預かってもらっていた家督を、正式に継ぎました。", "rise", "Wikipedia「家督」"); } }
  const before = { hp: s.hp, sai: s.sai, en: s.en, toku: s.toku };
  if (s.plan && a >= 3) {
    adj(s, { hp: e.hp || 0, sai: e.sai || 0, en: e.en || 0, toku: e.toku || 0 });
    if (e.risk) addRisk(s, e.risk, e.riskC, e.riskD);
    if (e.nyobo && s.sex === "f" && !f.nyobo && R() < 0.03 + s.en / 600 + (f.wantNyobo ? 0.1 : 0)) { f.nyobo = 1; setLv(s, "nyobo", Math.max(1, lvOf(s, "nyobo"))); rpReset(s); riseTitle(s, "女房として出仕"); log(s, "御所の女房として仕えることになりました。", "rise"); }
  }
  // 遊女の年季
  if (s.st === "yujo") {
    if (lvOf(s, "yujo") === 0 && a >= 12) { setLv(s, "yujo", 1); log(s, "振袖新造になりました。座敷には出ますが、まだ客は取りません。", "n", "Wikipedia「遊女」（振袖新造は13〜17歳の遊女候補生）"); }
    else if (lvOf(s, "yujo") === 1 && a >= 16) { setLv(s, "yujo", 2); log(s, "客を取る遊女になりました。", "bad"); }
    if (lvOf(s, "yujo") >= 2) { f.nenki = (f.nenki || 0) + 1 + (s.plan && s.plan.id === "y_kyaku" ? 0.5 : 0); }
  }
  // 経済
  const d2 = STATUS[s.st];
  const hh = household(s);
  const ecoTags = yearTags(s);
  let inc, up;
  const hhMode = !!(d2.wpw && s.age >= 15 && !f.hoko);
  const tMul = s.tier && s.st === s.birthStatus ? s.tier.inc : 1;
  if (hhMode) { inc = d2.wpw * tMul * hh.workers * rnd(0.75, 1.25); up = hh.mouths; }
  else { inc = d2.income * tMul * rnd(0.75, 1.25) * (s.age < 15 && s.kin ? [0.72, 0.88, 1][parentsAlive(s)] : 1); up = d2.upkeep + hh.extra; }
  if (f.hoko && s.age >= 10) { inc = 0.4 * rnd(0.8, 1.2); up = 0.3; } // 住み込み奉公：衣食住は主家持ち
  if (f.oku && s.st !== "so") { inc = 1.2 * rnd(0.8, 1.2); up = 0.8; }
  if (s.st === "yujo") { inc = 0; up = 0; }
  if (s.st === "bushi" && f.ex && s.st !== s.birthStatus) { inc = 9 * rnd(0.85, 1.15); up = 7 + hh.extra; }
  inc += riseIncome(s);
  if (isOfficial(s)) inc += rankIncome(s.rank);
  if (f.noSeedY === s.year) inc *= 0.5;
  if (f.tools) inc += 0.35;
  if (f.hoshika) inc += 0.4;
  if (f.land) inc += f.land * 0.55;
  if (f.shichiLost) inc *= Math.pow(0.88, Math.min(3, f.shichiLost)); // 質流れで田を失った
  if (f.ryoLost) inc *= Math.pow(0.7, f.ryoLost);
  if (f.kariage > 0 && s.st === "bushi") inc *= f.kariageR || 0.8; // 藩の借上（半知）
  if (s.st === "hyakusho" && s.year >= 1737 && lvOf(s, "hyakusho") >= 1) inc *= 0.94; // 享保の改革の終わりからの年貢増徴
  if (e.inc) inc *= (1 + e.inc);
  inc *= 1 + skillBonus(s);
  if (e.gamble) inc *= rnd(0.3, 2.0);
  if (f.shutsushiStop > 0) inc *= 0.7;
  s.wealth += inc - up;
  investments(s, ecoTags);
  if (f.borrowDebt) { s.wealth -= f.borrowDebt; f.borrowDebt = 0; }
  // 借金（利息）
  if (s.wealth < 0 && s.st !== "yujo") {
    if (!f.shakusen) { f.shakusen = 1; log(s, "食べる米が尽き、金を借りました。利息は、待ってくれません。", "bad"); }
    s.wealth = Math.max(s.wealth * 1.12, -25 * sc(s));
    if (s.wealth < -1) adj(s, { hp: -1.4 });
  }
  if (s.st === "yujo") s.wealth = 0;

  // 史実
  s.ytags = yearTags(s);
  for (const h of HIST) {
    if (!histMatch(h, s)) continue;
    if (h.t) { log(s, h.t, h.k || "hist", h.src); (s.seenHist = s.seenHist || []).push(HIST.indexOf(h)); }
    if (h.epi) epidemic(s, h.epi);
    if (h.fx) h.fx(s);
    if (s.forceDeath) break;
  }
  if (!s.forceDeath) survYear(s);
  const dv = dailyViolence(s);
  if (dv) addRisk(s, dv.p, pick([["喧嘩で", "相手の顔も、覚えていませんでした。"], ["行き倒れて", "橋の下で、朝を待っていました。"]])[0], "名も知られずに。");
  // 戦に加わった者
  for (const P of POLITICS) if (f["polWar_" + P.id] && s.year >= P.y && s.year <= (P.resolveY || P.y) && !s.forceDeath) addRisk(s, P.id === "osaka" && f["pol_osaka"] === "lose" ? 0.25 : 0.04, P.title + "で", "どちらの側でも、弾は同じように飛んできました。");
  if (!s.forceDeath) helpFromKin(s);
  if (!s.forceDeath) { edoLevy(s); bungen(s); wealthShock(s); }
  if (!s.forceDeath) for (const P of POLITICS) if ((P.resolveY || P.y) === s.year) polResolve(s, P);

  // ランダムイベント
  if (!s.forceDeath) {
    let n = 0;
    for (const ev of shuffle(EVENTS)) {
      if (n >= 2) break;
      let ok = false; try { ok = ev.when(s) && !blocked(ev, s.ytags); } catch (err) { ok = false; }
      if (!ok) continue;
      if (R() < ev.p) { const b = s.yearLogs.length; ev.fx(s); n++; if (ev.tag) s.ytags.add(ev.tag); const esrc = typeof ev.src === "function" ? ev.src(s) : ev.src; if (esrc) for (let i = b; i < s.yearLogs.length; i++) if (!s.yearLogs[i].src) s.yearLogs[i].src = esrc; }
      if (s.forceDeath) break;
    }
  }
  if (s.ytags && (s.ytags.has("bad_harvest") || s.ytags.has("famine") || s.ytags.has("flood"))) f.badY = s.year;
  if (!s.forceDeath && s.alive) { callbacks(s); kakeLater(s); }
  riseYear(s);
  fallYear(s);
  riseLoanYear(s);
  careerYear(s);
  if (!f.spendHint && a >= 15 && s.st !== "yujo" && s.wealth >= 3 * sc(s)) { f.spendHint = 1; log(s, "財が少し貯まってきました。画面下の「財を使う」から、いつでも使い道を選べます。", "n"); }
  if (a === 50 && !f.raiseHint) {
    f.raiseHint = 1;
    const d = s.toku + (s.st === "so" ? 15 : 0) + (f.rinju ? 10 : 0);
    if (d >= 58) log(s, "檀那寺の和尚に「あなたなら極楽往生も夢ではない」と言われました。お布施の後だったので、お世辞かもしれません。", "n");
    else if (d >= 30) log(s, "檀那寺の和尚に来世の話をされました。このままなら、たぶんまた人に生まれるだろう、とのことです。", "n");
    else log(s, "檀那寺の和尚があなたの顔を見て、黙って地獄の絵の掛け軸を広げ始めました。", "bad");
  }
  if (isOfficial(s) && s.age >= 15 && !s.forceDeath) promote(s);
  family(s);
  kinYear(s);
  kinEvents(s);
  // 加齢
  if (a >= 40) adj(s, { hp: -0.6 });
  if (a >= 55) adj(s, { hp: -0.8 });
  if (a >= 65) adj(s, { hp: -1.2 });
  if (s.wealth > 5 * sc(s) && a >= 5) adj(s, { hp: 0.4 });
  if (s.hp < 45 && a < 50) adj(s, { hp: 0.8 });
  // 死亡判定
  let dead = null;
  if (s.forceDeath) dead = s.forceDeath;
  if (!dead && (s.hp <= 0 || s.hpZeroY === s.year)) dead = exhaustedDeath(s);
  if (!dead) {
    const h = baseHazard(a) * STATUS[s.st].haz * hpMult(s) * (isCity(s) ? CITY_HAZ : 1) * (f.abata ? 0.97 : 1);
    const all = shuffle([{ p: h, cause: null }].concat(s.risks));
    for (const r of all) {
      if (R() < r.p) {
        if (!r.cause) { const nc = naturalCause(s); dead = { cause: nc.c, desc: nc.d }; }
        else dead = { cause: r.cause, desc: r.desc };
        break;
      }
    }
  }
  if (dead && s.guardChild && a <= GUARD_AGE) {
    // 初めての一生の守り：数え十五までは死なない。病や出来事は起きるが、持ち直す
    dead = null; s.forceDeath = null; s.hpZeroY = null; s.hp = Math.max(s.hp, 15);
    f.guardSaved = (f.guardSaved || 0) + 1;
    log(s, pick(["熱が何日も続きましたが、持ち直しました。", "危ないところでしたが、峠を越えました。", "息が細くなった晩がありましたが、朝には泣き声が戻りました。"]), "n");
  }
  if (!dead) joyYear(s);
  if (dead) {
    const rk = s.lastRisk || { reasons: [] };
    s.lastYear = { hp: Math.round(s.hp), wealth: s.wealth, tags: [...(s.ytags || [])], reasons: rk.reasons, level: rk.level };
    s.alive = false; s.cause = dead.cause; s.causeDesc = dead.desc;
    log(s, "数えで" + (a + 1) + "、" + deathPhrase(dead.cause) + "。", "death");
  }
  s.risks = [];
  s.delta = { hp: s.hp - before.hp, sai: s.sai - before.sai, en: s.en - before.en, toku: s.toku - before.toku };
}
function deathPhrase(c) { return /[でて]$/.test(c || "") ? c + "死去" : c + "により死去"; }

/* ---------------- 今年の危うさ（見積もり）と養生 ---------------- */
function riskOf(s) {
  if (!s.alive) return { p: 0, level: 0, reasons: [] };
  const a = s.age, tags = yearTags(s), reasons = [];
  if (s.hp <= 0) return { p: 1, level: 3, label: "とても危うい", reasons: ["体が尽きている"] };
  let p = baseHazard(a) * STATUS[s.st].haz * hpMult(s) * (isCity(s) ? CITY_HAZ : 1);
  if (a < 5) reasons.push("幼さ");
  else if (a >= 50) reasons.push("老い");
  if (s.hp < 30) reasons.push("体の弱り");
  const e = (s.plan && s.plan.eff) || {};
  if (e.risk) { p += e.risk; reasons.push("過ごし方（" + (e.riskC || "危険な仕事") + "）"); }
  const dv = dailyViolence(s);
  if (dv) { p += dv.p; reasons.push("無宿の暮らし"); }
  if (tags.has("epidemic")) { p += s.flags.abata ? 0.02 : 0.06; reasons.push("疫病の流行"); }
  if (tags.has("famine")) { p += poorOf(s) ? 0.07 : 0.01; reasons.push("飢饉"); }
  if (tags.has("war")) { p += s.st === "bushi" || s.st === "ronin" ? 0.05 : 0.015; reasons.push("戦乱"); }
  if (tags.has("disaster")) { p += 0.02; reasons.push("災害"); }
  if (s.wealth < -1 && s.st !== "yujo") { p += 0.01; reasons.push("借金と飢え"); }
  if (isCity(s) && a >= 1) reasons.push("町暮らし（江戸・上方は村より死にやすい）");
  if (s.st === "yujo") reasons.push("廓の暮らし");
  if (s.sex === "f" && s.married && s.spouseAlive && a >= 14 && a <= 42) { p += 0.004; reasons.push("お産"); }
  const level = p < 0.015 ? 0 : p < 0.035 ? 1 : p < 0.07 ? 2 : 3;
  return { p, level, label: ["穏やか", "やや危うい", "危うい", "とても危うい"][level], reasons };
}
function yojoInfo(s) {
  if (!s.alive || s.age < 6) return null;
  const upper = isNoble(s) || s.st === "bushi";
  const cost = s.st === "yujo" ? 0 : (upper ? 2 * sc(s) : 0.6);
  const label = s.st === "so" ? "経を読み、身を慎む" : s.st === "yujo" ? "隙を見て体を休める" : upper ? "医者を呼んで養生する" : "薬草を煎じて養生する";
  return { cost, label, done: s.flags.yojoYear === s.year, can: s.flags.yojoYear !== s.year && (cost === 0 || s.wealth >= cost) };
}
function yojo(s) {
  const y = yojoInfo(s);
  if (!y || !y.can) return null;
  s.flags.yojoYear = s.year;
  s.wealth -= y.cost;
  const know = s.st === "yujo" ? 0 : Math.floor(s.sai / 25);
  adj(s, { hp: (s.st === "yujo" ? 3 : 6) + know });
  if (s.st === "yujo" && R() < 0.3) adj(s, { hp: -4 });
  const t = s.st === "yujo" ? (R() < 0.3 ? "隙を見て休もうとしましたが、やり手に見つかって叱られました。" : "隙を見て、少し体を休めました。") :
    s.st === "so" ? "経を読み、身を慎んで過ごしました。" : y.cost > 1 ? "医者を呼び、薬を煎じてもらって、しばらく体を休めました。" : "山で採れた薬草を煎じて飲み、しばらく体を休めました。" + (know >= 2 ? "どの草が効くか、あなたはよく知っています。" : "");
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
  if (eff.war) out.push("戦で死ににくい");
  if (eff.risk) out.push("命の危険あり");
  return out.length ? "1年ごとに " + out.join("・") : "特に変化なし";
}

// 公家の位：段（官職）ごとに上がれる位の上限
const KUGE_BAND = [10, 11, 13, 15, 16, 17, 18];
function promote(s) {
  const lv = lvOf(s, "kuge"), cap = Math.min(tierId(s) === "sekke" ? 18 : 16, KUGE_BAND[lv] || 16);
  const e = (s.plan && s.plan.eff) || {};
  let p = 0.08 + (s.en + s.sai) / 1000 + (e.promo || 0);
  if (s.rank >= 14) p *= 0.4;
  if (s.flags.shutsushiStop > 0) p *= 0.3;
  if (s.rank >= cap) p = 0;
  if (R() < clamp(p, 0, 0.5)) {
    s.rank++;
    log(s, RANKS[s.rank] + "に昇りました。" + (s.rank === 14 ? "位は上がりましたが、家禄は上がりません。" : ""), "good");
  }
}
function family(s) {
  if (s.married && s.spouseAlive) {
    if (R() < 0.022 + (s.age > 45 ? 0.02 : 0)) {
      s.spouseAlive = false; s.flags.widowedAt = s.age; s.flags.lastLoss = "death"; s.flags.spouseDeaths = (s.flags.spouseDeaths || 0) + 1;
      log(s, (s.sex === "m" ? "妻" : "夫") + "の「" + spouseName(s) + "」が亡くなりました。", "bad"); adj(s, { hp: -3 });
      if (s.sex === "f" && s.age >= 18 && !["yujo", "so"].includes(s.st) && !s.flags.goken) s.flags.gokeQ = 1;
      s.flags.funeral = { who: (s.sex === "m" ? "妻" : "夫") + "の「" + spouseName(s) + "」", kind: "spouse" };
    } else if (s.age < 45 && R() < 0.012) {
      s.spouseAlive = false; s.flags.widowedAt = s.age; s.flags.lastLoss = "divorce";
      if (s.sex === "f" && R() < 0.25 && s.st !== "kuge") { s.flags.enkiri = 1; log(s, "夫との暮らしに耐えかねて、縁切寺に駆け込みました。寺の取り持ちで、夫から離縁状（三行半）を受け取りました。", "bad", "Wikipedia「縁切寺」（夫との離縁を求める妻が駆け込んだ寺。東慶寺・満徳寺）／「離縁状」（三行半。夫が妻に宛てて書く）"); }
      else log(s, s.sex === "f" ? "夫から離縁状（三行半）を渡され、実家に戻りました。" : "妻が実家に帰ったきり戻らないので、離縁状（三行半）を書いて渡しました。", "bad", "Wikipedia「離縁状」（江戸時代、庶民の離婚の際に交付された。字を書けない者は三本の線と半分の線で代えた）");
      adj(s, { en: -2 });
    } else {
      const fertile = s.sex === "f" ? (s.age >= 14 && s.age <= 42) : (s.age >= 16 && s.age <= 60);
      const monkOk = (s.st !== "so" || s.flags.sect === "shin") && s.st !== "yujo";
      if (fertile && monkOk && s.children.length < 12 && R() < 0.27) {
        const sex = R() < 0.5 ? "m" : "f";
        const cSt = ["mushuku", "so", "yujo"].includes(s.st) ? (s.st === "so" ? "shinshoku" : "chonin") : s.st;
        const fatherNm = s.sex === "m" ? s.nm : (s.spouse && s.spouse.nm);
        const ord = s.children.filter(c => c.sex === sex).length;
        const used = s.children.map(c => c.nm && (c.nm.child || c.nm.kana || c.nm.call)).filter(Boolean);
        const fk = fatherNm && (fatherNm.kana || "");
        const famUji = (fatherNm && fatherNm.uji) || (s.nm && s.nm.uji) || "";
        const cnm = makeName(cSt, sex, s.year, s.region, { uji: famUji || undefined, tsuji: fatherNm && (fatherNm.tsuji || (fatherNm.adult || "")[0]), call: cSt === "kuge" ? NM.hime[Math.min(ord, 9)] : undefined, ord, avoid: used, tier: tierId(s) || undefined });
        if (famUji && ["bushi", "ashigaru", "ronin", "kuge"].includes(cSt)) cnm.uji = famUji;
        s.children.push({ y: s.year, sex, alive: true, nm: cnm });
        const n = s.children.length;
        const cName = "名は「" + nameOf(cnm, 0, sex) + "」。";
        if (s.sex === "f") {
          log(s, kanjiNum(n) + "人目の子（" + (sex === "m" ? "男" : "女") + "）を産みました。" + cName, "good");
          if (R() < 0.016 * hpMult(s)) addRisk(s, 1, "お産", "取り上げ婆は、手を尽くしてくれました。");
          adj(s, { hp: -2 });
        } else {
          log(s, kanjiNum(n) + "人目の子（" + (sex === "m" ? "男" : "女") + "）が生まれました。" + cName, "good");
          if (R() < 0.016) { s.spouseAlive = false; s.flags.widowedAt = s.age; s.flags.lastLoss = "death"; s.flags.spouseDeaths = (s.flags.spouseDeaths || 0) + 1; log(s, "妻の「" + spouseName(s) + "」は、お産のあと、そのまま亡くなりました。", "bad"); s.flags.funeral = { who: "妻の「" + spouseName(s) + "」", kind: "spouse" }; }
        }
      }
    }
  }
  s.children.forEach((c, i) => {
    if (!c.alive) return;
    const ca = s.year - c.y;
    if (ca <= 0) return;
    if (R() < baseHazard(ca) * 0.95 * (STATUS[s.st].haz || 1) * (isCity(s) ? CITY_HAZ : 1) * (c.vax && ca < 15 ? 0.9 : 1)) {
      c.alive = false; c.dieAge = ca;
      log(s, kanjiNum(i + 1) + "人目の子「" + childName(c, s.year) + "」が、数えで" + kazoe(ca + 1) + "で亡くなりました。", "bad");
      // 跡取りが亡くなっても、その子（嫡孫）がいれば、嫡孫を跡取りに立てる
      const gs = c.heir && (c.kids || []).filter(g => g.alive).sort((a, b) => (a.sex === "m" ? 0 : 1) - (b.sex === "m" ? 0 : 1) || a.y - b.y)[0];
      if (gs && !heirG(s)) { gs.heir = 1; log(s, "跡取りを亡くしましたが、その子の「" + childName(gs, s.year) + "」がいます。孫を嫡孫として、跡取りに立てることにしました。", "n", CHAKUSON_SRC); }
      if (ca >= 5 && !c.out) s.flags.funeral = { who: "子の「" + childName(c, s.year) + "」", kind: "child" };
      adj(s, { hp: -2 });
    }
  });
  // 子の一人前・元服
  s.children.forEach((c, i) => {
    if (!c.alive || !c.nm || c.nm.grown) return;
    if (s.year - c.y >= 15) {
      const old = childName(c, s.year);
      c.nm.grown = 1;
      if (c.sex === "m" && c.nm.tsuji && s.st === "kuge") c.nm.adult = twoChars(null, c.nm.tsuji, NM.kuge2);
      if (c.sex === "m" && c.nm.tsuji && s.st !== "kuge") c.nm.imina = twoChars(null, c.nm.tsuji, NM.imi2);
      const now = childName(c, s.year);
      if (c.sex === "m" && now !== old) log(s, kanjiNum(i + 1) + "人目の子「" + old + "」が" + (["bushi", "kuge", "ashigaru", "ronin"].includes(s.st) ? "元服し" : "一人前になり") + "、「" + now + "」と名乗りました。", "good");
    }
  });
  if (!["mushuku", "yujo"].includes(s.st) && !(s.st === "so" && s.flags.sect !== "shin")) {
    const grown = s.children.filter(c => c.alive && !c.out && s.year - c.y >= 15);
    if (grown.length && !s.children.some(c => c.alive && c.heir) && !heirG(s)) {
      const h = grown.find(c => c.sex === "m") || grown[0];
      h.heir = 1;
      const n = s.children.indexOf(h) + 1;
      log(s, kanjiNum(n) + "人目の子「" + childName(h, s.year) + "」を跡取りと決めました。" + (h.sex === "f" ? "婿を取って、家を継がせます。" : "家は、この子が一人で継ぎます。"), "n");
    }
    // 嫁がず婿にも行かない息子も、年頃になれば奉公や出稼ぎで家を出ることがある（武家の次男以下は部屋住みとして家に残る）
    s.children.forEach((c, i) => {
      if (!c.alive || c.out || c.heir || c.married || c.sex !== "m") return;
      const ca = s.year - c.y;
      if (ca >= 18 && !["bushi", "kuge"].includes(kidStatus(s)) && R() < 0.08) {
        c.out = 1;
        log(s, kanjiNum(i + 1) + "人目の子「" + childName(c, s.year) + "」が、奉公先に住み込むことになり、家を出ました。食べる口が一つ減りました。", "n");
      }
    });
  }
  kidLives(s);
}

/* ---------------- 子の一生：結婚と孫（docs/ie.md 8） ---------------- */
// 子は大人になると嫁ぎ・婿に入り・嫁を迎え、子（孫）をもうける。年齢・確率はプレイヤー自身の結婚・出産と同じ水準（ゲーム上の設定）
const KID_SRC = "Wikipedia「宗門人別改帳」（婚姻や奉公で土地を離れるときは寺請証文を起こし、移った先の改帳に載せた）／「仲人」（江戸時代の仲人は、相手探しから見合いの段取り、結婚までを世話した）";
const MUKO_SRC = "Wikipedia「婿養子」（養子縁組と同時に養親の娘と婚姻する。家父長制的家督相続を目的として中世に成立した）";
const CHAKUSON_SRC = "Wikipedia「嫡子」（嫡男の嫡男は嫡孫と呼ばれる）／「島津綱貴」（延宝元年＝1673年、父・綱久が42歳で早世したため、祖父の光久から後継者に指名され、貞享4年＝1687年に家督を継いだ）";
// 子が属する家の身分（出家した親の子は、出家前の身分の家の子）
function kidStatus(s) { const b = heirBaseOf(s.st, s, null); return STATUS[b.st] ? b.st : "hyakusho"; }
function kidAgeName(c, year) { return childName(c, c.alive ? year : c.y + (c.dieAge || 0)); }
function heirG(s) {
  for (const c of s.children) for (const g of c.kids || []) if (g.alive && g.heir && g.y <= s.year) return g;
  return null;
}
function kidMarry(s, c, i) {
  const st = kidStatus(s), m = c.sex === "m", ca = s.year - c.y, again = !!c.married;
  const nm = adultNm(["mushuku", "so", "yujo"].includes(st) ? "chonin" : st, m ? "f" : "m", s.year - ca - (m ? -3 : 3), s.region, { ord: Math.floor(R() * 3) });
  c.married = true; c.spAlive = true; c.spouse = nameOf(nm, 30, m ? "f" : "m"); c.myear = s.year;
  const who = kanjiNum(i + 1) + "人目の子「" + childName(c, s.year) + "」";
  if (again) { if (R() < 0.5) log(s, who + "が、新しい連れ合い「" + c.spouse + "」と所帯を持ちました。", "n", KID_SRC); return; }
  if (c.heir) {
    if (m) log(s, "跡取りの" + who + "が、嫁の「" + c.spouse + "」を迎えました。家の帳面に、名が一つ増えました。", "good", KID_SRC);
    else { c.muko = 1; log(s, "跡取りの" + who + "に、婿の「" + c.spouse + "」を迎えました。婿は、この家の人間になりました。", "good", MUKO_SRC); }
    return;
  }
  c.out = 1;
  if (!m) log(s, "娘の" + who + "が、「" + c.spouse + "」のもとへ嫁いでいきました。宗門改帳の名も、嫁ぎ先の村の帳面に移されます。", "n", KID_SRC);
  else if (c.mukoOut) log(s, "息子の" + who + "が、跡取りのいない家に婿養子として入りました。名字も、家の宗旨も、向こうのものになります。", "n", MUKO_SRC);
  else log(s, "息子の" + who + "が、嫁の「" + c.spouse + "」と所帯を持ち、家を出ました。食べる口が一つ減りました。", "n", KID_SRC);
}
function kidBirth(s, c, i) {
  const st = kidStatus(s), sex = R() < 0.5 ? "m" : "f";
  const kids = c.kids || (c.kids = []);
  const ord = kids.filter(g => g.sex === sex).length;
  const inHouse = (c.sex === "m" && !c.mukoOut) || c.muko;   // 内孫（この家の孫）
  const uji = inHouse ? ((c.nm && c.nm.uji) || (s.nm && s.nm.uji) || "") : "";
  const used = kids.map(g => g.nm && (g.nm.child || g.nm.kana || g.nm.call)).filter(Boolean);
  const nm = makeName(["mushuku", "so", "yujo"].includes(st) ? "chonin" : st, sex, s.year, s.region, { uji: uji || undefined, tsuji: inHouse && c.nm ? (c.nm.tsuji || (c.nm.imina || "")[0]) : undefined, ord, avoid: used, call: st === "kuge" ? NM.hime[Math.min(ord, 9)] : undefined });
  if (uji && ["bushi", "ashigaru", "ronin", "kuge"].includes(st)) nm.uji = uji;
  const g = { y: s.year, sex, alive: true, nm };
  kids.push(g);
  const first = !s.children.some(x => x !== c && x.kids && x.kids.length) && kids.length === 1;
  const who = kanjiNum(i + 1) + "人目の子「" + childName(c, s.year) + "」";
  if (first) log(s, "はじめての孫が生まれました。" + who + "の子で、名は「" + nameOf(nm, 0, sex) + "」。" + (s.sex === "m" ? "爺" : "婆") + "と呼ばれる身になりました。", "good");
  else if (R() < 0.3) log(s, who + "に、" + (sex === "m" ? "男" : "女") + "の子が生まれました。孫は、これで" + kanjiNum(s.children.reduce((a, x) => a + (x.kids || []).filter(k => k.alive).length, 0)) + "人です。", "good");
  // お産
  if (c.sex === "f" && R() < 0.016) { c.alive = false; c.dieAge = s.year - c.y; log(s, "娘の" + who + "が、お産のあと亡くなりました。数えで" + kazoe(c.dieAge + 1) + "でした。", "bad"); adj(s, { hp: -2 }); }
  else if (c.sex === "m" && R() < 0.016) c.spAlive = false;
}
function kidLives(s) {
  const st = kidStatus(s), haz = (STATUS[st] || STATUS.hyakusho).haz * (isCity(s) ? CITY_HAZ : 1);
  s.children.forEach((c, i) => {
    // 孫の生き死に（親が亡くなっていても、孫は生きていく）
    for (const g of c.kids || []) {
      if (!g.alive) continue;
      const ga = s.year - g.y;
      if (ga <= 0) continue;
      if (R() < baseHazard(ga) * 0.95 * haz) {
        g.alive = false; g.dieAge = ga;
        if (R() < (g.heir ? 1 : ga >= 5 ? 0.5 : 0.25)) log(s, "孫の「" + childName(g, s.year) + "」（" + childName(c, c.alive ? s.year : c.y + (c.dieAge || 0)) + "の子）が、数えで" + kazoe(ga + 1) + "で亡くなりました。", "bad");
        if (g.heir) g.heir = 0;
      } else if (ga >= 15 && g.nm && !g.nm.grown) g.nm.grown = 1;
    }
    if (!c.alive || c.sold || c.monk) return;
    const ca = s.year - c.y, m = c.sex === "m";
    if (c.married && c.spAlive && R() < 0.022 + (ca > 45 ? 0.02 : 0)) c.spAlive = false;
    // 結婚：娘は数え十六、息子は数え十八から（プレイヤーと同じ）。武家の次男以下は婿養子の口がなければ妻を持てない（部屋住み）
    const minA = m ? 17 : 15, single = !c.married || (!c.spAlive && ca < 45);
    if (single && ca >= minA && ca <= (c.married ? 45 : 40)) {
      const buke = ["bushi", "ashigaru", "kuge"].includes(st) && m && !c.heir && !c.married;
      let p = c.married ? 0.1 : 0.16;
      if (ca > 30) p *= 0.6;
      if (c.hoko && m && ca < 28) p *= 0.3;
      if (buke) p *= 0.35;
      if (R() < p) { if (m && !c.heir && !c.married && (buke || R() < 0.2)) c.mukoOut = 1; kidMarry(s, c, i); }
    }
    // 孫が生まれる（プレイヤーの出産と同じ水準）
    if (c.married && c.spAlive && (c.kids || []).length < 10) {
      const fertile = m ? ca >= 17 && ca <= 50 : ca >= 15 && ca <= 42;
      if (fertile && R() < 0.27) kidBirth(s, c, i);
    }
  });
}

/* ---------------- 進行 API ---------------- */
function headChoice(s) {
  while (s.queue.length) {
    if (typeof s.queue[0] === "function") s.queue[0] = s.queue[0]();
    if (s.queue[0]) return s.queue[0];
    s.queue.shift();
  }
  return null;
}
/* ---------------- 振り返り（死後のエンディング用の記録） ---------------- */
const ALB_KEYS = ["menoto", "st", "region", "rank", "sex", "married", "spouseAlive", "wealth", "birthStatus", "birthRegion", "birthKuni", "age", "year", "tier", "flags", "children", "kin", "marriages", "alive"];
function albSnap(s) { const o = {}; for (const k of ALB_KEYS) o[k] = s[k]; return JSON.parse(JSON.stringify(o)); }
function albState(s) {
  return { st: s.st, married: !!s.married, marriages: s.marriages || 0, kids: s.children.length, kidDeaths: s.children.filter(c => !c.alive).length,
    spDeaths: s.flags.spouseDeaths || 0, kinDeaths: (s.kin || []).filter(k => !k.alive && (k.rel === "父" || k.rel === "母")).length,
    rank: s.rank, ryo: s.flags.ryoLost || 0, katoku: !!s.flags.katoku, ise: !!s.flags.ise, ikki: s.flags.ikki || 0 };
}
const ST_TITLE = { chonin: "町で暮らす", so: "出家", bushi: "武士に", ashigaru: "武家奉公", mushuku: "無宿に", yujo: "廓へ", hyakusho: "百姓として", shokunin: "職人の道へ", ronin: "浪人に", geino: "芸の世界へ" };
function albumCapture(s, logs) {
  if (s.noAlbum) return;
  const p = s._alb || albState(Object.assign({}, s, { st: s.birthStatus, married: false, marriages: 0, children: [], flags: {}, kin: s.kin }));
  const n = albState(s);
  const real = logs.filter(l => l.k !== "faint" && l.k !== "death" && !/^過ごし方を/.test(l.t));
  const find = (re) => real.find(l => re.test(l.t));
  const c = [];
  const ALB_FALLBACK = { "親との別れ": "親を見送りました。", "子との別れ": "子に先立たれました。", "連れ合いとの別れ": "連れ合いに先立たれました。", "結婚": "連れ合いができました。", "再婚": "新しい連れ合いができました。" };
  const add = (pr, title, l) => { const f = ALB_FALLBACK[title]; c.push({ pr, title, l: l || (f ? { t: f } : real.find(x => x.k === "choice") || real[0]) }); };
  if (s.age === (s.ie ? s.ie.age0 : 0)) c.push({ pr: 99, title: s.ie ? "家を継ぐ" : "誕生", l: s.logs[0] });
  if (n.st !== p.st) add(9, ST_TITLE[n.st] || "身分が変わる", find(/出家|足軽|中間|士分|仕官|抜け出|欠落|無宿|百姓|奉公|弟子入り|江戸に出|遊女|飯盛女|廓|浪人|人別帳/) || real.find(l => l.k === "choice"));
  const own = (re) => real.find(l => re.test(l.t) && !/人目の子|子「/.test(l.t));
  if (s.age >= 10 && s.age <= 20 && own(/元服|成人|一人前|若衆/)) add(7, own(/元服/) ? "元服" : "一人前に", own(/元服|成人|一人前|若衆/));
  if (n.marriages > p.marriages) add(8, n.marriages > 1 ? "再婚" : "結婚", find(/夫婦|所帯|嫁|結婚|請け出/));
  if (n.kids > p.kids) { if (find(/人目の子（/)) add(p.kids === 0 ? 8 : 4, p.kids === 0 ? "はじめての子" : (n.kids) + "人目の子", find(/人目の子（/)); else if (find(/養子/)) add(6, "養子を迎える", find(/養子/)); }
  if (n.spDeaths > p.spDeaths) add(7, "連れ合いとの別れ", find(/(夫|妻|連れ合い).*(亡くな|死)/));
  if (n.kidDeaths > p.kidDeaths) add(6, "子との別れ", find(/子「[^」]*」が.*亡くな/));
  if (n.kinDeaths > p.kinDeaths) add(4, "親との別れ", find(/(父|母).*が.*亡くな/));
  if (n.rank >= 14 && p.rank < 14) add(8, "公卿に", find(/公卿/));
  if (n.ryo > p.ryo) add(8, "家禄を失う", find(/家禄/));
  if (n.ise && !p.ise) add(5, "伊勢参り", find(/伊勢/));
  if (n.ikki > p.ikki) add(6, "一揆", find(/一揆|強訴|連判/));
  if (n.katoku && !p.katoku) add(7, "家督を継ぐ", find(/家督|跡目/));
  const riseL = real.find(l => l.k === "rise");
  if (riseL) add(8, s.flags.riseT || "取り立て", riseL);
  s.flags.riseT = null;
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
function hardYear(s) { const t = s.ytags || new Set(); return t.has("famine") || t.has("bad_harvest") || t.has("flood") || t.has("disaster"); }
function callbacks(s) {
  if (!s.mem) return;
  for (const c of CALLBACKS) {
    const m = s.mem[c.ev];
    if (!m || m.l !== c.opt || s.flags["cb_" + c.id] || s.age - m.a < c.gap) continue;
    if (c.when && !c.when(s)) continue;
    if (R() < c.p) { s.flags["cb_" + c.id] = 1; c.fx(s, m); return; }
  }
}
function choose(s, idx) {
  const c = s.queue.shift();
  if (!c) return [];
  const o = c.options[idx];
  if (!o || o.disabled) { s.queue.unshift(c); return null; }
  const lines = o.apply(s) || [];
  if (c.evId) (s.mem = s.mem || {})[c.evId] = { l: o.label, a: s.age, y: s.year };
  if (c.kind === "kake") { (s.kq = s.kq || []).push({ ev: c.evId, l: o.label, a: s.age, y: s.year, d: s.flags._kqd || null }); s.flags._kqd = null; }
  const src = o.src || c.src;
  s.pendingLogs = (s.pendingLogs || []).concat(lines.map((t, i) => ({ age: s.age, year: s.year, t, k: o.k || "choice", src: i === lines.length - 1 ? src : undefined })));
  return lines;
}

/* ---------------- 最期のまとめ ---------------- */
// 辞世（このゲームのために詠んだもの）
const JISEI = {
  generic: "宗門の　帳に記せし　わが名をば　来年よりは　消して給はれ",
  epi: "はやり病　江戸も在所も　わかずして　わが名ばかりは　はやらざりけり",
  poor: "年貢とて　納めし米の　山あれど　わが口に入る　粥のうすさよ",
  town: "九尺二間　店賃払ひて　四十年　つひのすみかは　寺の片すみ",
  hoko: "丁稚より　番頭までの　道のりを　数へてみれば　一生なりけり",
  buke: "家督とて　受けし借財　そのままに　子に譲りけり　これも奉公",
  monk: "檀家より　受けし布施にて　生きし身の　葬式ばかりは　自ら読めず",
  long: "数へれば　知る人みなを　見送りて　われ一人のみ　粥をすすれり",
  rich: "蔵に満つ　米も小判も　持ち行けず　三途の渡し　六文ばかり",
  kuge: "先例を　書き留めにけり　百巻に　わが死に方は　まだ先例なし",
  ronin: "仕官せむ　明日こそはとて　研ぎし刀　質札ばかり　増えにけるかな",
  geino: "舞ひ終へて　幕の向かうへ　去る身なり　拍手はあとの　者に残せよ",
  yujo: "大門を　出でし日数を　指折れば　年季より先に　尽くるわが身か",
  mushuku: "帳外れ　名もなき者と　なりし身の　行き倒れても　届けいらずや"
};
function jisei(s) {
  if (s.age < 12) return null;
  const c = s.cause || "";
  if (s.st === "yujo") return JISEI.yujo;
  if (s.st === "mushuku") return JISEI.mushuku;
  if (s.st === "so") return JISEI.monk;
  if (s.st === "ronin") return JISEI.ronin;
  if (s.st === "geino") return JISEI.geino;
  if (/疱瘡|麻疹|コロリ|流行り/.test(c)) return JISEI.epi;
  if (s.flags.hokoEver && s.st === "chonin" && s.sex === "m") return JISEI.hoko;
  if (s.age >= 65) return JISEI.long;
  if (s.st === "kuge") return JISEI.kuge;
  if (s.st === "bushi") return JISEI.buke;
  if (tierId(s) === "oodana" || s.wealth > 150) return JISEI.rich;
  if (isCity(s) && s.st === "chonin") return JISEI.town;
  if (isCommoner(s) || /飢え/.test(c)) return JISEI.poor;
  return JISEI.generic;
}
function ojo(s) {
  let sc0 = s.toku + (s.st === "so" ? 15 : 0) + (s.flags.rinju ? 10 : 0) + (s.flags.ise ? 4 : 0) + rnd(-12, 12);
  if (s.age < 12) return { k: "rinne", t: "六道輪廻", d: "幼くして亡くなった子は、賽の河原で石を積むと言われます。地蔵菩薩が、助けに来てくれるそうです。" };
  if (sc0 >= 58) return { k: "gokuraku", t: "極楽往生", d: "臨終のとき、紫の雲がたなびいたと周囲が言い張りました。檀那寺の和尚も、そう書きました。" };
  if (sc0 >= 22) return { k: "rinne", t: "六道輪廻", d: "たぶん、また人間に生まれます。次も、どこかの帳面に名が載るでしょう。" };
  return { k: "jigoku", t: "地獄行き", d: "寺の地獄絵で見たとおりの場所に行くようです。絵より、ずっと広いそうです。" };
}
function nextKarma(ojoK, toku) {
  if (ojoK === "gokuraku") return { shuku: 0, kudoku: Math.round(20 + toku * 0.6) };
  if (ojoK === "jigoku") return { shuku: -60, kudoku: 0 };
  return { shuku: clamp(Math.round((toku - 15) * 1.5), 0, 70), kudoku: Math.round(toku * 0.15) };
}
const REBIRTH_COST = 40;
function epithet(s) {
  const a = s.age + 1, f = s.flags, L = (k) => f["L_" + k] || 0;
  const sx = s.sex === "m" ? "男" : "女";
  if (s.age < 5) return "数えで" + kazoe(a) + "の、名もなき幼子";
  if (s.age < 14) return "数えで" + kazoe(a) + "で逝った" + STATUS[s.birthStatus].name + "の" + (s.sex === "m" ? "息子" : "娘");
  if (f.akoRonin && s.cause && /切腹/.test(s.cause)) return "主君の仇を討った赤穂の浪士";
  if (f.akoRonin) return "討ち入りに加わらなかった赤穂の浪人";
  if (L("hanshi") >= 4) return "家老として家中を預かった" + (f.ashiUp ? "足軽上がりの侍" : "重臣");
  if (L("hatamoto") >= 4) return "奉行にまで上った旗本";
  if (L("gokenin") >= 3) return "御家人から旗本の役に上った男";
  if (f.ashiUp) return "足軽から士分に取り立てられた男";
  if (f.shikan) return "浪人から仕官を果たした侍";
  if (f.noren) return "丁稚から暖簾分けまで上った商人";
  if (L("hoko") >= 2) return "番頭として店を差配した奉公人";
  if (L("hoko") === 1) return "手代のまま一生を終えた奉公人";
  if (f.hokoEver && s.sex === "m" && L("hoko") === 0 && s.st === "chonin") return "丁稚のまま年を重ねた奉公人";
  if (L("ooku") >= 4) return "大奥の御年寄に上った" + (f.okuFrom === "kuge" ? "公家の姫" : "女");
  if (L("ooku") >= 3) return "大奥の御中﨟に上った女";
  if (f.ooku) return "大奥に奉公した" + (f.okuFrom === "bushi" ? "武家の娘" : f.okuFrom === "kuge" ? "公家の姫" : "町の娘");
  if (L("hyakusho") >= 4) return "数か村を束ねた大庄屋";
  if (L("hyakusho") >= 3 && tierId(s) !== "shoya") return "水呑から村の長まで上った百姓";
  if (L("hyakusho") >= 3) return "村を預かった" + shoyaName(s);
  if (tierId(s) === "mizunomi" && L("hyakusho") >= 1) return "水呑から本百姓になった" + sx;
  if (L("gyomin") >= 2 && tierId(s) !== "amimoto") return "網子から網元になった漁師";
  if (L("shokunin") >= 2) return "弟子を抱える親方になった職人";
  if (s.st === "kuge" && L("kuge") >= 2) return ladderName(s) + "まで上った公家";
  if (L("nyobo") >= 2) return "御所の女官に上った姫君";
  if (s.st === "yujo") return (s.flags.yujoKind === "meshimori" ? "宿場の旅籠で" : "廓の中で") + "一生を終えた女";
  if (f.yujoEver && f.yarite) return "年季明けのあとも廓に残った女";
  if (f.yujoEver) return "年季を明けて大門を出た女";
  if (s.st === "mushuku" && f.yoseba) return "人足寄場で手に職をつけた無宿";
  if (s.st === "mushuku") return "人別帳から外れて生きた無宿";
  if (f.mushukuEver) return "無宿から人別帳に戻った" + sx;
  if (s.st === "kawata" && L(ladderKey(s)) >= 2) return (ladderKey(s) === "hinin" ? "非人小屋を預かった頭" : "村をまとめたかわたの小頭");
  if (s.st === "kawata") return (ladderKey(s) === "hinin" ? "町の木戸を守った非人" : "皮と雪駄で暮らしを立てた" + sx);
  if (s.st === "so" && L("so_m") >= 3) return "上人号を許された" + (SECT_NAME[f.sect] || "") + "の僧";
  if (s.st === "so" && L("so_m") >= 2) return "檀家を預かった" + (SECT_NAME[f.sect] || "") + "の住職";
  if (s.st === "so") return (f.rinju ? "臨終の床で出家した" : (SECT_NAME[f.sect] || "") + "の寺に生きた") + (s.sex === "m" ? "僧" : "尼");
  if (s.st === "geino" && L(ladderKey(s)) >= 2) return { gei_yakusha: "看板を張った役者", gei_joruri: "浄瑠璃を語った太夫", gei_misemono: "見世物の小屋を張った興行師", geisha: "芸で名を売った女" }[ladderKey(s)] || "芸で名を上げた者";
  if (s.st === "geino") return "芸に生きた" + sx;
  if (s.st === "ronin") return L("ronin") >= 1 ? "町の子に読み書きを教えた浪人" : "仕官の口を待ち続けた浪人";
  if (f.kaieki) return "主家を失って浪人になった侍";
  if (f.oshio) return "救民の旗の下を歩いた" + STATUS[s.birthStatus].name;
  if (f.shimabara) return "原城に籠もった百姓";
  if ((f.ikki || 0) >= 1) return "連判状に名を書いた百姓";
  if (f.uchikowashi) return "米屋の戸を壊した" + (s.st === "chonin" ? "長屋の住人" : sx);
  if (f.enkiri) return "縁切寺に駆け込んだ女";
  if (f.soldChild) return "娘を手放して冬を越した" + STATUS[s.st].name;
  if (f.myoji) return "施しの功で苗字帯刀を許された" + STATUS[s.st].name;
  if (f.gokeninKabu) return "息子に御家人の株を買い与えた町人";
  if (f.goken) return "後家として家を守った女";
  if (s.st === "bushi" && f.katoku) return "家督を継いで勤め上げた" + (s.tier && s.st === s.birthStatus && s.tier.short ? s.tier.short : "武士");
  if (s.st === "bushi") return "部屋住みのまま年を重ねた" + (s.sex === "m" ? "武家の次男坊" : "武家の娘");
  if (s.st === "ashigaru") return "供の列の後ろを歩き続けた" + (L("ashigaru") >= 1 ? "足軽" : "中間");
  if (f.eejanaika) return "ええじゃないかと踊った" + STATUS[s.st].name;
  if (f.okage) return "抜け参りで伊勢を見た" + STATUS[s.st].name;
  if (f.ise) return "伊勢参りが自慢の" + STATUS[s.st].name;
  if (s.st === "chonin" && isCity(s) && tierId(s) === "tanagari") return "裏長屋で一生を過ごした" + sx;
  if (f.kyoEver && s.st === "chonin") return "村を出て江戸で暮らした" + sx;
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
    lineKids: lineageKids(s), grandKids: s.children.reduce((a, c) => a + (c.kids || []).length, 0),
    tier: s.tier ? { label: s.tier.label, share: s.tier.share } : null,
    birthYear: s.birthYear, deathYear: s.year,
    birthWareki: warekiFull(s.birthYear), deathWareki: warekiFull(s.year),
    region: REGION[s.birthRegion] + (s.birthKuni && !CITY.includes(s.birthRegion) ? "（" + s.birthKuni.n + "）" : ""), deathRegion: REGION[s.region],
    kyonen: s.age + 1, age: s.age,
    cause: s.cause, causeDesc: s.causeDesc,
    finalLabel: curLabel(s), rank: s.rank, rankName: RANKS[s.rank],
    wealth: s.wealth, wealthText: fmtW(s.wealth),
    kids, grown, kidsDied: died,
    married: s.marriages,
    jisei: jisei(s), ojo: ojo(s), epithet: (s._ep = s._ep || epithet(s)),
    ie: s.ie ? { gen: s.ie.gen, age0: s.ie.age0, from: s.ie.from, house: s.house ? { id: s.house.id, name: s.house.name, gen: s.house.gen } : null } : null, era: ERA_ID,
    birthP: s.birthP, odds: Math.round(1 / s.birthP),
    sex: s.sex, nameRecorded: !!(s.flags.katoku || lvOf(s, ladderKey(s) || "x") >= 2 || s.st === "bushi" || s.st === "kuge"),
    stats: { hp: Math.round(s.hp), sai: Math.round(s.sai), en: Math.round(s.en), toku: Math.round(s.toku) },
    war: null,
    album: albumPick(s),
    paths: pathsOf(s),
    survived: (s.survived || []).slice(), top: topOf(s), kakeN: s.flags.kakeN || 0, guard: !!s.guardChild,
    eraGoals: eraGoalsOf({ surv: (s.survived || []).map(x => x.n), top: topOf(s), ky: s.age + 1, by: s.birthYear, dy: s.year })
  };
}

/* ---------------- たどった道（図鑑） ---------------- */
const L_ = (s, k) => s.flags["L_" + k] || 0;
const PATHS = [
  { id: "hoko", label: "丁稚奉公に出た", test: (s) => !!s.flags.hokoEver && s.sex === "m" },
  { id: "tedai", label: "手代になった", test: (s) => L_(s, "hoko") >= 1 },
  { id: "banto", label: "番頭になった", test: (s) => L_(s, "hoko") >= 2 },
  { id: "noren", label: "暖簾分けを許された", test: (s) => !!s.flags.noren },
  { id: "jochu", label: "女中奉公に出た", test: (s) => !!s.flags.hokoEver && s.sex === "f" },
  { id: "ooku", label: "大奥に上がった", test: (s) => !!s.flags.ooku },
  { id: "chuuro", label: "大奥の御中﨟に上った", test: (s) => L_(s, "ooku") >= 3 },
  { id: "honbyakusho", label: "水呑から本百姓になった", test: (s) => s.birthStatus === "hyakusho" && s.tier && s.tier.id === "mizunomi" && L_(s, "hyakusho") >= 1 },
  { id: "kumigashira", label: "村の組頭を務めた", test: (s) => L_(s, "hyakusho") >= 2 && !(s.tier && s.tier.id === "shoya") },
  { id: "shoya", label: "名主・庄屋・肝煎を務めた", test: (s) => L_(s, "hyakusho") >= 3 },
  { id: "oshoya", label: "大庄屋になった", test: (s) => L_(s, "hyakusho") >= 4 },
  { id: "iemochi", label: "家持になった", test: (s) => !!s.flags.iemochi },
  { id: "chonyaku", label: "町役人を務めた", test: (s) => L_(s, "iemochi") >= 2 },
  { id: "oyakata", label: "職人の親方になった", test: (s) => L_(s, "shokunin") >= 2 },
  { id: "amimoto", label: "網元になった", test: (s) => L_(s, "gyomin") >= 2 && !(s.tier && s.tier.id === "amimoto") },
  { id: "katoku", label: "家督を継いだ", test: (s) => !!s.flags.katoku },
  { id: "yakutsuki", label: "役付きになった", test: (s) => L_(s, "hanshi") >= 2 || L_(s, "hatamoto") >= 3 || L_(s, "gokenin") >= 2 },
  { id: "karo", label: "家老・奉行に上った", test: (s) => L_(s, "hanshi") >= 4 || L_(s, "hatamoto") >= 4 },
  { id: "muko", label: "婿養子に入った・婿を取った", test: (s) => !!(s.flags.mukoyoshi || s.flags.muko) },
  { id: "kaieki", label: "主家を失い浪人になった", test: (s) => !!(s.flags.kaieki || s.flags.akoRonin) },
  { id: "shikan", label: "浪人から仕官した", test: (s) => !!s.flags.shikan },
  { id: "ashiUp", label: "足軽から士分に取り立てられた", test: (s) => !!s.flags.ashiUp },
  { id: "chugen", label: "中間として武家に奉公した", test: (s) => !!s.flags.ashigaruEver },
  { id: "gokeninKabu", label: "御家人の株を買った", test: (s) => !!s.flags.gokeninKabu },
  { id: "myoji", label: "苗字帯刀を許された", test: (s) => !!s.flags.myoji },
  { id: "edo", label: "村を出て町で暮らした", test: (s) => !!s.flags.kyoEver },
  { id: "mushuku", label: "無宿になった", test: (s) => !!s.flags.mushukuEver },
  { id: "yoseba", label: "人足寄場に入った", test: (s) => !!s.flags.yoseba },
  { id: "ninbetsu", label: "人別帳に戻った", test: (s) => L_(s, "mushuku") >= 2 },
  { id: "yujo", label: "遊女として年季奉公に出された", test: (s) => !!s.flags.yujoEver },
  { id: "nenki", label: "年季を明けて大門を出た", test: (s) => !!s.flags.yujoEver && s.st !== "yujo" },
  { id: "soldChild", label: "娘を年季奉公に出した", test: (s) => !!s.flags.soldChild },
  { id: "kosho", label: "かわたの小頭・非人小屋頭を務めた", test: (s) => L_(s, "kawata") >= 2 || L_(s, "hinin") >= 2 },
  { id: "ise", label: "伊勢参りをした", test: (s) => !!s.flags.ise },
  { id: "okage", label: "おかげ参りで抜け参りした", test: (s) => !!s.flags.okage },
  { id: "eejanaika", label: "ええじゃないかと踊った", test: (s) => !!s.flags.eejanaika },
  { id: "ikki", label: "一揆の連判状に名を書いた", test: (s) => (s.flags.ikki || 0) >= 1 },
  { id: "uchikowashi", label: "打ちこわしに加わった", test: (s) => !!s.flags.uchikowashi },
  { id: "oshio", label: "大塩平八郎の列に加わった", test: (s) => !!s.flags.oshio },
  { id: "shimabara", label: "原城に籠もった", test: (s) => !!s.flags.shimabara },
  { id: "enkiri", label: "縁切寺に駆け込んだ", test: (s) => !!s.flags.enkiri },
  { id: "goken", label: "後家として家を預かった", test: (s) => !!s.flags.goken },
  { id: "inkyo", label: "家督を譲って隠居した", test: (s) => !!s.flags.inkyo },
  { id: "vax", label: "子に種痘を受けさせた", test: (s) => s.children.some(c => c.vax) },
  { id: "shoden", label: "昇殿を許された", test: (s) => L_(s, "kuge") >= 1 },
  { id: "kugyo", label: "公卿に上った", test: (s) => L_(s, "kuge") >= 2 },
  { id: "nyobo", label: "御所の女房になった", test: (s) => !!s.flags.nyobo },
  { id: "jushoku", label: "寺の住職になった", test: (s) => L_(s, "so_m") >= 2 || L_(s, "shin_monto") >= 2 },
  { id: "shonin", label: "上人号を許された", test: (s) => L_(s, "so_m") >= 3 },
  { id: "kannushi", label: "神主になった", test: (s) => L_(s, "shin_shake") >= 2 },
  { id: "oshi", label: "御師の家の主になった", test: (s) => L_(s, "shin_oshi") >= 2 },
  { id: "kanban", label: "芸で看板を張った", test: (s) => L_(s, "gei_yakusha") >= 2 || L_(s, "gei_joruri") >= 2 || L_(s, "gei_misemono") >= 2 || L_(s, "geisha") >= 2 },
  { id: "s_shin", label: "浄土真宗の寺に入った", test: (s) => s.st === "so" && s.flags.sect === "shin" },
  { id: "s_jodo", label: "浄土宗の寺に入った", test: (s) => s.st === "so" && s.flags.sect === "jodo" },
  { id: "s_zen", label: "禅寺に入った", test: (s) => s.st === "so" && s.flags.sect === "zen" },
  { id: "s_obaku", label: "黄檗宗の寺に入った", test: (s) => s.st === "so" && s.flags.sect === "obaku" },
  { id: "s_nichiren", label: "日蓮宗の寺に入った", test: (s) => s.st === "so" && s.flags.sect === "nichiren" },
  { id: "s_mitsu", label: "天台・真言の山の寺に入った", test: (s) => s.st === "so" && s.flags.sect === "mitsu" },
  { id: "tenshoku", label: "家業とは別の道に進んだ", test: (s) => !!s.flags.tenshoku },
  { id: "ieMichi", label: "家は守りつつ、別の道に進んだ", test: (s) => !!s.flags.ieMichi },
  { id: "tenarai", label: "手習い師匠になった", test: (s) => L_(s, "job_tenarai") >= 1 },
  { id: "isha", label: "医者として開業した", test: (s) => L_(s, "job_isha") >= 1 },
  { id: "jusha", label: "私塾を開いた", test: (s) => L_(s, "job_jusha") >= 1 },
  { id: "kokugaku", label: "国学の門人を持った", test: (s) => L_(s, "job_kokugaku") >= 1 },
  { id: "kako", label: "廻船の水主になった", test: (s) => !!s.flags.jobEver_kako },
  { id: "kujira", label: "鯨組に加わった", test: (s) => !!s.flags.jobEver_kujira },
  { id: "ama", label: "海女として潜った", test: (s) => !!s.flags.jobEver_ama },
  { id: "kamiyui", label: "女髪結になった", test: (s) => !!s.flags.jobEver_kamiyui },
  { id: "shibai", label: "町の子から芝居の世界に入った", test: (s) => s.flags.geinoKind === "yakusha" && s.birthStatus !== "geino" },
  { id: "ashiarai", label: "足洗いをして元の身分に戻った", test: (s) => !!s.flags.ashiarai },
  { id: "mago", label: "孫の顔を見た", test: (s) => s.children.some(c => (c.kids || []).some(g => g.y <= s.year)) },
  { id: "long", label: "数え七十を越えて生きた", test: (s) => s.age >= 69 },
  { id: "kids", label: "七人以上の子をもうけた", test: (s) => s.children.length >= 7 }
];
function pathsOf(s) { return PATHS.filter(p => { try { return p.test(s); } catch (e) { return false; } }).map(p => p.id); }

/* ---------------- 家を継ぐ（docs/ie.md） ---------------- */
// 一生が終わったとき、生きている子のひとりとして続きを生きる。受け渡しの形と保存は common/ie.js
const ERA_ID = "edo", ERA_NAME = "江戸", W_UNIT = "両";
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
// 家の性質として受け継ぐもの
const HOUSE_FLAGS = { tools: "千歯扱き", hoshika: "干鰯を入れた畑", land: "質流れで買い足した田畑", iemochi: "家と土地", noren: "暖簾", myoji: "苗字帯刀の許し", joka: "城下の住まい" };
function houseFlagText(f) { return Object.keys(f || {}).filter(k => HOUSE_FLAGS[k]).map(k => HOUSE_FLAGS[k]); }
function houseFlags(s, c, des) {
  const o = {};
  for (const k in HOUSE_FLAGS) if (s.flags[k]) o[k] = s.flags[k];
  if (!des) { for (const k of ["iemochi", "noren", "myoji"]) delete o[k]; if (o.land > 1) o.land = 1; }
  return o;
}
function ieKids(s) { return s.children.filter(c => c.alive && c.y <= s.year); }
// 跡取り：決めてある子、亡き跡取りの子（嫡孫）、年長の息子、年長の子の順
function ieDes(s) {
  const kids = ieKids(s);
  const c = kids.find(c => c.heir);
  if (c) return c;
  const g = heirG(s) || (() => { const d = s.children.find(c => !c.alive && c.heir && (c.kids || []).some(g => g.alive && g.y <= s.year)); return d ? d.kids.filter(g => g.alive && g.y <= s.year).sort((a, b) => (a.sex === "m" ? 0 : 1) - (b.sex === "m" ? 0 : 1) || a.y - b.y)[0] : null; })();
  if (g) return g;
  return kids.filter(c => c.sex === "m").sort((a, b) => a.y - b.y)[0] || kids.slice().sort((a, b) => a.y - b.y)[0] || null;
}
// 孫（生きている孫）。{ c: 間の子, ci, g, gi }
function ieGrand(s) {
  const out = [];
  s.children.forEach((c, ci) => (c.kids || []).forEach((g, gi) => { if (g.alive && g.y <= s.year) out.push({ c, ci, g, gi }); }));
  return out;
}
// 跡取りの指し方：子は番号、孫は「子の番号.孫の番号」（{ ci, gi } でもよい。室町版と同じ形）
function heirRef(i) {
  if (i && typeof i === "object") return { ci: +i.ci, gi: i.gi == null ? null : +i.gi };
  if (typeof i === "string" && /^\d+[.:]\d+$/.test(i)) { const [a, b] = i.split(/[.:]/).map(Number); return { ci: a, gi: b }; }
  return { ci: +i, gi: null };
}
// 跡取りが受け継ぐ身分。出家した親は出家前の身分で数える（浄土真宗の寺は寺の家として）
function heirBaseOf(st, s, c, depth) {
  if (st === "so" && !depth) {
    if (s.flags.sect === "shin" && s.sex === "m") return { st: "shinshoku", birth: "shinshoku", kind: "monto" };
    return heirBaseOf(s.flags.shukkeFrom && s.flags.shukkeFrom !== "so" ? s.flags.shukkeFrom : s.birthStatus, s, c, 1);
  }
  if (st === "mushuku" || st === "yujo") return { st: "chonin", birth: "chonin" };
  if (STATUS[st] && STATUS[st].birth) return { st, birth: st };
  return { st: "hyakusho", birth: "hyakusho" };
}
// 相続：江戸時代には、家督の嫡子単独相続が確立した。跡取り以外の取り分は、ごくわずか
function inheritRule(s, base) {
  const kids = ieKids(s), des = ieDes(s);
  const part = (c) => c === des ? 8 : kids.includes(c) ? (c.sex === "f" ? 0.5 : 1) : 0.3;
  const tot = kids.reduce((a, c) => a + part(c), 0) + (des && !kids.includes(des) ? 8 : 0) || 1;
  const what = base.st === "gyomin" ? "家と舟" : ["chonin", "shokunin", "geino", "ronin"].includes(base.st) ? "家と家財" : base.st === "bushi" || base.st === "ashigaru" ? "家督と家禄" : base.st === "kuge" ? "家督と家業" : "家と田畑";
  return {
    des, n: kids.length, share: (c) => kids.length ? part(c) / tot : 1,
    text: what + "は、跡取りがまとめて継ぎました。ほかの子の取り分は、わずかです。",
    src: "Wikipedia「家督」（江戸幕府の権力を背景に、家督の嫡子単独相続が確立した）"
  };
}
// 孫が継ぐときの相続の文
function viaRule(s, via, g, des) {
  const vn = "「" + kidAgeName(via, s.year) + "」";
  const uchi = (via.sex === "m" && !via.mukoOut) || via.muko;
  if (!via.alive) return (via.heir ? "跡取りだった" : "") + (via.sex === "m" ? "父" : "母") + vn + "は、すでに亡くなっています。" + (des ? "嫡孫として、" : "") + "祖父母の家督を、孫のあなたが継ぎます。" + (uchi ? "" : "嫁ぎ先から、養子として迎えられました。");
  return (via.sex === "m" ? "父" : "母") + vn + "は年をとっていたので、家督はすぐにあなたに譲られました。" + (uchi ? "" : "嫁ぎ先の家から、祖父母の家の養子として迎えられました。");
}
// 家の綴りに残す子と孫の一覧（docs/ie.md 9）
function kidRecs(list, year, deep) {
  return list.map(c => {
    const r = { name: kidAgeName(c, year), sex: c.sex, by: c.y, dy: c.alive ? null : c.y + (c.dieAge || 0), alive: !!c.alive, dieAge: c.alive ? null : (c.dieAge || 0) };
    if (deep) { r.married = !!c.married; r.spouse = c.spouse || ""; r.kids = kidRecs((c.kids || []).filter(g => g.y <= year), year); }
    return r;
  });
}
function lineageKids(s) { return kidRecs(s.children, s.year, true); }
// 受け渡しデータから、間の子の「継がなかった代」の記録を作る（家の綴り。docs/ie.md 8・9）
function viaLineage(h, era) {
  const v = h && h.heir && h.heir.via;
  if (!v) return null;
  return { house: h.house.id, hn: h.house.name, gen: h.house.gen - 1, era: era || h.from, name: v.name || "（名は伝わらない）", sex: v.sex, by: v.by, dy: v.dy, ky: v.ky || (v.dieAge != null ? v.dieAge + 1 : null),
    label: v.label || "家を継がなかった", cause: v.cause || "", ep: "", played: false, kids: v.kids || [], heir: v.gi != null ? { ci: v.gi } : undefined };
}
// 跡取りの暮らし向き：親の代で上った段は、家の格として残る
function ieTier(s, base, c, des) {
  const f = s.flags, L = (k) => f["L_" + k] || 0;
  if (base.birth !== s.birthStatus && !(base.birth === "bushi" && (f.ashiUp || f.shikan))) return null;
  if (base.birth === "hyakusho") return des ? (L("hyakusho") >= 3 ? "shoya" : L("hyakusho") >= 1 ? "hon" : "mizunomi") : (L("hyakusho") >= 1 ? "hon" : "mizunomi");
  if (base.birth === "chonin") return f.noren || L("oodana") >= 1 || tierId(s) === "oodana" ? (des ? "oodana" : "omote") : f.iemochi || tierId(s) === "iemochi" ? (des ? "iemochi" : "omote") : L("tana") >= 1 ? "omote" : (s.tier && s.tier.id) || "tanagari";
  if (base.birth === "gyomin") return des ? (L("gyomin") >= 2 ? "amimoto" : L("gyomin") >= 1 ? "funemochi" : "amiko") : "funemochi";
  if (base.birth === "shokunin") return des && L("shokunin") >= 2 ? "oyakata" : "shoku";
  if (base.birth === "ashigaru") return L("ashigaru") >= 1 ? "ashigaru" : "chugen";
  if (base.birth === "bushi" && (f.ashiUp || f.shikan)) return "kachi";
  if (s.tier && (TIERS[base.birth] || []).some(t => t.id === s.tier.id)) return s.tier.id;
  return null;
}
function fixRegion(st, region, s) {
  if (st === "kuge") return "kamigata";
  return REGION[region] ? region : "kanto";
}
// 生きている子（跡取りの候補）。to は跡取りが生きる版
function heirCandidates(s, I) {
  const Lb = ieLib(I);
  if (!s || !s.children) return [];
  const to = Lb ? Lb.destOf(s.year, ERA_ID).id : ERA_ID;
  const rule = inheritRule(s, heirBaseOf(s.st, s, null));
  const one = (p, i, extra) => Object.assign({
    i, name: childName(p, s.year), sex: p.sex, age: s.year - p.y, kazoe: s.year - p.y + 1, heir: p === rule.des, out: !!p.out,
    to, wealth: Math.round(Math.max(0, s.wealth) * rule.share(p) * 10) / 10, unit: W_UNIT, status: STATUS[heirBaseOf(s.st, s, p).st].name, rel: "子"
  }, extra || {});
  const kids = s.children.map((c, i) => ({ c, i })).filter(x => x.c.alive && x.c.y <= s.year).map(({ c, i }) => one(c, i, { ci: i }));
  // 孫：子が亡くなっているときや、子が年をとりすぎているときの跡取り。息子の子と、婿を迎えた娘の子は内孫、嫁いだ娘の子は外孫（養子に迎える）
  const grand = ieGrand(s).map(({ c, ci, g, gi }) => one(g, ci + "." + gi, { ci, gi, rel: "孫", via: kidAgeName(c, s.year), viaSex: c.sex, viaAlive: !!c.alive, uchi: (c.sex === "m" && !c.mukoOut) || !!c.muko }));
  return kids.sort((a, b) => (b.heir - a.heir) || (b.age - a.age)).concat(grand.sort((a, b) => (b.heir - a.heir) || (b.uchi - a.uchi) || (b.age - a.age)))
    .sort((a, b) => b.heir - a.heir);
}
// 受け渡しデータ（v1）を作る
function makeHandoff(s, i, I) {
  const Lb = ieLib(I);
  const ref = heirRef(i);
  const pc = s.children[ref.ci];
  const c = ref.gi == null ? pc : (pc && pc.kids && pc.kids[ref.gi]);
  if (!c || !c.alive || c.y > s.year) return null;
  const via = ref.gi == null ? null : pc;
  const age = Math.max(0, s.year - c.y);
  const base = heirBaseOf(s.st, s, c), rule = inheritRule(s, heirBaseOf(s.st, s, null));
  const share = rule.share(c), des = rule.des === c;
  const pName = myName(s);
  if (c.nm && childName(c, s.year) === pName && c.nm.kana) c.nm.kana = commonKana();
  // 嫁いだ娘の子を養子に迎えるときは、この家の名字を名乗る
  if (via && c.nm && !((via.sex === "m" && !via.mukoOut) || via.muko) && s.nm && s.nm.uji) c.nm.uji = s.nm.uji;
  const H0 = s.house || null;
  const myoji = (["bushi", "ashigaru", "ronin", "kuge"].includes(base.st) || s.flags.myoji) ? ((c.nm && c.nm.uji) || (s.nm && s.nm.uji) || (H0 && H0.myoji) || "") : ((H0 && H0.myoji) || "");
  const tsuji = (c.nm && c.nm.tsuji) || (H0 && H0.tsuji) || "";
  const house = {
    id: H0 ? H0.id : (Lb ? Lb.newHouseId() : "h_" + Date.now().toString(36)),
    gen: (H0 ? H0.gen : 1) + (via ? 2 : 1), uji: (H0 && H0.uji) || "", myoji, tsuji,
    founder: H0 ? H0.founder : { name: pName, era: ERA_ID, year: s.birthYear },
    origin: H0 ? H0.origin : ERA_ID + ":" + s.birthStatus,
    name: H0 && H0.name && (!myoji || H0.myoji) ? H0.name : houseNameOf({ myoji }, H0 ? H0.founder.name : ((s.nm && s.nm.secular) || pName))
  };
  const ri = (() => { try { return riseInfo(s); } catch (e) { return null; } })();
  const fl = houseFlags(s, c, des);
  const kin = [];
  if (via) {
    // 孫が継ぐ：間の子（父・母）とその連れ合い、祖父母（亡くなったあなたの連れ合い）、兄弟姉妹
    const vAge = s.year - via.y;
    kin.push({ rel: via.sex === "m" ? "父" : "母", sex: via.sex, age: via.alive ? vAge : via.dieAge || 0, alive: !!via.alive, nm: ieClone(via.nm), name: kidAgeName(via, s.year), noInherit: 1 });
    if (via.married) kin.push({ rel: via.sex === "m" ? "母" : "父", sex: via.sex === "m" ? "f" : "m", age: vAge + (via.sex === "m" ? -3 : 3), alive: !!via.spAlive && via.spAlive !== false, nm: { call: via.spouse || "" }, name: via.spouse || "", noInherit: 1 });
    if (s.married && s.spouse && s.spouseAlive) kin.push({ rel: s.sex === "m" ? "祖母" : "祖父", side: via.sex === "m" ? "父方" : "母方", sex: s.sex === "m" ? "f" : "m", age: s.age + (s.sex === "m" ? -Math.round(rnd(0, 6)) : Math.round(rnd(0, 6))), alive: true, nm: ieClone(s.spouse.nm), name: spouseName(s) || "" });
    (via.kids || []).forEach((x, j) => {
      if (j === ref.gi || !x.alive || x.y > s.year) return;
      const older = x.y < c.y || (x.y === c.y && j < ref.gi);
      kin.push({ rel: older ? (x.sex === "m" ? "兄" : "姉") : (x.sex === "m" ? "弟" : "妹"), sex: x.sex, age: s.year - x.y, alive: true, nm: ieClone(x.nm), name: childName(x, s.year) });
    });
  }
  if (!via && s.married && s.spouse) {
    const eldest = Math.max(age, ...ieKids(s).map(x => s.year - x.y));
    const oa = s.sex === "m" ? Math.max(eldest + 15, s.age - Math.round(rnd(0, 9))) : Math.max(eldest + 17, s.age + Math.round(rnd(0, 9)));
    kin.push({ rel: s.sex === "m" ? "母" : "父", sex: s.sex === "m" ? "f" : "m", age: oa, alive: !!s.spouseAlive, nm: ieClone(s.spouse.nm), name: spouseName(s) || "" });
  }
  if (!via) (s.kin || []).filter(k => k.alive && (k.rel === "父" || k.rel === "母")).forEach(k => kin.push({ rel: k.rel === "父" ? "祖父" : "祖母", side: s.sex === "m" ? "父方" : "母方", sex: k.sex, age: k.age, alive: true, nm: ieClone(k.nm), st: k.st, name: kinName(k) || "" }));
  if (!via) s.children.forEach((x, j) => {
    if (j === ref.ci || !x.alive || x.y > s.year) return;
    const older = x.y < c.y || (x.y === c.y && j < ref.ci);
    kin.push({ rel: older ? (x.sex === "m" ? "兄" : "姉") : (x.sex === "m" ? "弟" : "妹"), sex: x.sex, age: s.year - x.y, alive: true, nm: ieClone(x.nm), name: childName(x, s.year), heir: x === rule.des ? 1 : 0 });
  });
  const region = fixRegion(base.st, s.region, s);
  const kuniOk = s.birthKuni && region === s.birthRegion;
  return {
    v: 1, from: ERA_ID, to: Lb ? Lb.destOf(s.year, ERA_ID).id : ERA_ID, year: s.year,
    house,
    heir: {
      nm: ieClone(c.nm), nameText: childName(c, s.year), sex: c.sex, birthYear: c.y, age,
      status: base.st, birth: base.birth, statusLabel: STATUS[base.st].name, tier: ieTier(s, base, c, des), kind: base.kind || null,
      region, birthRegion: region, kuni: kuniOk ? s.birthKuni.n : null,
      wealth: Math.round(Math.max(0, s.wealth) * share * 100) / 100, unit: W_UNIT, incomeRef: STATUS[base.st].income,
      rise: ri ? { name: ri.name } : null, flags: fl,
      designated: des, share: Math.round(share * 1000) / 1000, nShare: rule.n, rule: via ? viaRule(s, via, c, des) : rule.text, ruleSrc: via ? CHAKUSON_SRC + "／" + rule.src : rule.src, note: "",
      who: ref.gi == null ? { ci: ref.ci } : { ci: ref.ci, gi: ref.gi },
      // 間の子（docs/ie.md 8）。家の綴りには「継がなかった代」（played: false）として残す
      via: via ? { name: kidAgeName(via, s.year), sex: via.sex, alive: !!via.alive, by: via.y, dy: via.alive ? null : via.y + (via.dieAge || 0), dieAge: via.alive ? null : (via.dieAge || 0), ky: via.alive ? null : (via.dieAge || 0) + 1, cause: "",
        married: !!via.married, spouse: via.spouse || "", muko: !!via.muko, out: !!via.out, uchi: (via.sex === "m" && !via.mukoOut) || !!via.muko, ci: ref.ci, gi: ref.gi,
        label: via.alive ? (via.sex === "f" && via.out && !via.muko ? "家を継がなかった（他家に嫁いだ）" : "家督をすぐ子に譲り、隠居") : (via.heir ? "跡取りのまま、家を継ぐ前に亡くなった" : "家を継がずに亡くなった"),
        kids: kidRecs(via.kids || [], s.year) } : null
    },
    parent: { name: pName, sex: s.sex, rel: via ? (s.sex === "f" ? "祖母" : "祖父") : (s.sex === "f" ? "母" : "父"), deathYear: s.year, cause: s.cause, finalLabel: curLabel(s), epithet: s._ep || epithet(s), kyonen: s.age + 1, birthYear: s.birthYear, status: s.st, nm: ieClone(s.nm), age: s.age },
    kin, siblings: kin.filter(k => /兄|姉|弟|妹/.test(k.rel)).length
  };
}
// 体・才・縁・徳は受け継がない。同じ生まれで、その年まで育った人を何人か流してみて、値を借りる
function grownLike(birth, st, sex, birthYear, tier, age) {
  let got = null;
  for (let t = 0; t < 6 && age >= 2; t++) {
    const g = newLife({ status: birth, sex, year: birthYear, tier: tier || undefined });
    g.noAlbum = true;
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
function lifeFromHeir(h) {
  const hr = Object.assign({}, h.heir || {});
  const same = h.from === ERA_ID;
  const age = clamp(Math.round(hr.age || 0), 0, 95), year = h.year, birthYear = year - age;
  const sex = hr.sex === "f" ? "f" : "m";
  const base = same ? { st: STATUS[hr.status] ? hr.status : "hyakusho", birth: hr.birth, tier: hr.tier, kind: hr.kind } : mapFrom(h, hr);
  if (!STATUS[base.birth] || !STATUS[base.birth].birth) base.birth = STATUS[base.st] && STATUS[base.st].birth ? base.st : "hyakusho";
  if (!STATUS[base.st]) base.st = base.birth;
  hr.flags = Object.assign({}, same ? hr.flags || {} : {}, base.flags || {});
  const tier = base.tier ? tierById(base.birth, base.tier, birthYear) : null;
  let region = base.region || (REGION[hr.region] ? hr.region : null);
  if (tier && tier.city === "edo") region = "edo";
  if (tier && tier.region) region = tier.region;
  const house = Object.assign({}, h.house || {});
  // 名前：同じ版ならそのまま。前の版からなら、名字（家の名）を引き継いで、この世の名乗りに載せかえる
  let nm = same && hr.nm ? ieClone(hr.nm) : null;
  if (!nm) {
    const myo = house.myoji || house.uji || "";
    nm = makeName(base.birth, sex, birthYear, region || "kanto", { uji: ["bushi", "ashigaru", "ronin", "kuge"].includes(base.birth) && myo ? myo : undefined, tier: base.tier, ord: 0 });
    const o = hr.nm || {};
    if (age < 15 && o.child) nm.child = o.child;
    else if (sex === "m" && o.kana && !["kuge"].includes(base.birth)) nm.kana = o.kana;
    else if (age >= 15 && hr.nameText) nm.custom = hr.nameText.replace(/^\S+\s/, ["bushi", "ashigaru", "ronin", "kuge"].includes(base.birth) && nm.uji ? nm.uji + " " : "");
  }
  const s = newLife({ status: base.birth, sex, year: birthYear, tier: tier || null, nm });
  s.st = base.st; s.origin = base.st;
  if (region) s.region = fixRegion(s.st, region, null);
  s.birthRegion = s.region;
  s.birthKuni = null;
  if (KUNI[s.birthRegion]) s.birthKuni = (hr.kuni && KUNI[s.birthRegion].find(k => k.n === hr.kuni)) || pick(KUNI[s.birthRegion]);
  if (s.region === "edo" || s.region === "kamigata") s.flags.joka = 0;
  Object.assign(s.flags, hr.flags);
  if (base.kind && s.st === "shinshoku") s.flags.shinKind = base.kind;
  s.age = age; s.year = year;
  const g = grownLike(base.birth, base.st, sex, birthYear, tier, age);
  if (g) { for (const k of ["hp", "sai", "en", "toku"]) s[k] = g[k]; }
  else { s.hp = clamp(s.hp - Math.max(0, age - 40) * 0.6, 15, 90); s.sai = clamp(s.sai + Math.min(age, 30) * 0.6, 0, 100); s.en = clamp(s.en + Math.min(age, 30) * 0.3, 0, 100); s.toku = clamp(s.toku + age * 0.15, 0, 100); }
  if (s.hp < 20) s.hp = 20;
  let w = Number(hr.wealth) || 0;
  if (!same && hr.incomeRef > 0) w = w * (STATUS[s.st].income || 1) / hr.incomeRef;
  s.wealth = Math.round(w * 100) / 100;
  const gen = house.gen || 2;
  s.en = clamp(s.en + 3 + Math.min(4, gen - 2) + (s.tier && TIER_RICH.includes(s.tier.id) ? 2 : 0), 0, 100);
  // 親族
  const P = h.parent || {};
  // 孫が継ぐとき（heir.via）：亡くなったのは祖父母。間の子は父・母として生きているか、すでに亡い
  const via = hr.via && typeof hr.via === "object" ? hr.via : null;
  const prel = via ? (P.sex === "f" ? "祖母" : "祖父") : (P.sex === "f" ? "母" : "父");
  const kin = [{ rel: prel, side: via ? (via.sex === "f" ? "母方" : "父方") : undefined, sex: P.sex === "f" ? "f" : "m", age: Math.max(0, (P.kyonen || 30) - 1), alive: false, nm: same && P.nm ? ieClone(P.nm) : { call: P.name || "" }, st: s.st }];
  for (const k of h.kin || []) kin.push({ rel: k.rel, side: k.side, sex: k.sex === "f" ? "f" : "m", age: Math.max(0, k.age || 0), alive: k.alive !== false, nm: same && k.nm ? ieClone(k.nm) : { call: k.name || "" }, st: same && k.st && STATUS[k.st] ? k.st : s.st, noInherit: via && (k.rel === "父" || k.rel === "母") ? 1 : undefined });
  if (via && !kin.some(k => k.rel === (via.sex === "f" ? "母" : "父"))) kin.push({ rel: via.sex === "f" ? "母" : "父", sex: via.sex === "f" ? "f" : "m", age: via.alive ? age + 25 : Math.max(0, via.dieAge != null ? via.dieAge : (via.ky || 30) - 1), alive: !!via.alive, nm: { call: via.name || "" }, st: s.st, noInherit: 1 });
  if (!kin.some(k => k.rel === "父")) kin.push({ rel: "父", sex: "m", age: age + 25, alive: false, nm: { call: "" }, st: s.st });
  if (!kin.some(k => k.rel === "母")) kin.push({ rel: "母", sex: "f", age: age + 22, alive: false, nm: { call: "" }, st: s.st });
  s.kin = kin;
  if (s.menoto && age >= 15) s.menoto.alive = R() < 0.5;
  heirSetup(s, g, base, h, hr);
  let note2 = "";
  const myo = s.nm && !s.nm.custom && s.nm.uji && ["bushi", "ashigaru", "ronin", "kuge"].includes(s.st) ? s.nm.uji : "";
  if (myo && !house.myoji) { house.myoji = myo; house.name = houseNameOf(house); note2 += "この代から、名字「" + myo + "」を名乗ります。"; }
  house.name = house.name || houseNameOf(house, P.name);
  s.house = house;
  const got = [];
  got.push(Math.abs(s.wealth) < 0.05 ? "財：なし" : "財 " + fmtW(Math.abs(s.wealth)) + " " + W_UNIT + (hr.nShare > 1 ? (via ? "（おじ・おばたちと分けて）" : "（子" + hr.nShare + "人で分けて）") : ""));
  const ht = houseFlagText(s.flags);
  if (ht.length) got.push("家に付くもの：" + ht.join("・"));
  if (house.myoji) got.push("名字「" + house.myoji + "」");
  const note = (hr.note || "") + (base.note || "");
  s.ie = { gen, age0: age, from: h.from, fromYear: h.year, prel, via: via ? { name: via.name || "", sex: via.sex === "f" ? "f" : "m", alive: !!via.alive } : null, parent: { name: P.name, sex: P.sex, cause: P.cause, kyonen: P.kyonen, epithet: P.epithet, finalLabel: P.finalLabel, deathYear: P.deathYear },
    got, rule: hr.rule || "", ruleSrc: hr.ruleSrc || base.src, note: note + note2, designated: !!hr.designated, moved: !same };
  s.ie.rite = ieRite(s, P, prel);
  s.ie.joke = ieJoke(s, h, hr);
  const pw = prel + "「" + (P.name || "") + "」";
  const viaT = via ? (via.sex === "f" ? "母" : "父") + "「" + (via.name || "") + "」" + (via.alive ? "は家督をすぐに譲り、" : "はすでに亡く、") + "孫のあなたが" : "";
  s.logs = [{ age, year, t: warekiFull(year) + "（" + year + "年）、" + pw + "が亡くなり、" + viaT + REGION[s.region] + "で家を継ぐ。第" + kanjiNum(gen) + "代、数え" + (age + 1) + "。名は「" + myName(s) + "」。" + (hr.rule || "") + note + note2, k: "birth", src: hr.ruleSrc || base.src }];
  // 一人前を過ぎて家を継いだ者は、家督のあとに一度だけ、家業を続けるか、家は守りつつ別の道に進むかを選ぶ（docs/ie.md 10）
  if (age >= 15 && age <= 50 && !["so", "kuge", "yujo", "mushuku"].includes(s.st)) s.queue.push(() => chIeMichi(s));
  s.birthP = STATUS[s.birthStatus].p || 1;
  s._alb = albState(s);
  return s;
}
function heirSetup(s, g, base, h, hr) {
  const a = s.age, m = s.sex === "m", f = s.flags;
  if (a >= 15 && s.nm) { s.nm.grown = 1; f.coming = 1; }
  if (a >= 12 && (isNoble(s) || s.st === "bushi")) f.genpuku = 1;
  if (isNoble(s) && m && a > 12) s.rank = g && g.st === s.st && g.rank ? g.rank : 9;
  if (a >= 10) f.hokoAsked = 1;
  const key = ladderKey(s);
  const P = h.parent || {};
  // 父の跡目：武家・公家・大店・社家・寺は、跡取りなら家督を継ぐ。幼ければ、数え十六で継ぐ
  if (m && P.sex !== "f" && hr.designated && key && ["hanshi", "hatamoto", "gokenin", "oodana", "shin_shake", "shin_monto", "shin_oshi"].includes(key)) {
    if (a >= 15) { setLv(s, key, Math.max(1, lvOf(s, key))); f.katoku = 1; }
    else f.katokuLater = 1;
  }
  if (m && !hr.designated) f.notHeir = 1;
  if (key === "kuge" && m && a >= 15) setLv(s, "kuge", g && g.flags.L_kuge ? Math.min(g.flags.L_kuge, 1) : 0);
}
function ieRite(s, P, prel) {
  const who = (prel || (P.sex === "f" ? "母" : "父")) + "「" + (P.name || "") + "」";
  if (isNoble(s)) return who + "の葬儀を菩提寺に頼み、法要を終えて、家の主が替わりました。費えの工面のほうが、悲しむより先でした。";
  if (s.st === "bushi") return who + "を菩提寺に葬り、跡目相続の届けを出しました。届けが受理されるまで、家禄が続くかどうか、家の者は息をひそめていました。";
  if (s.st === "kawata") return who + "を村の寺に葬りました。同じ村の者たちが、総出で見送ってくれました。";
  if (s.st === "chonin") return who + "の弔いを檀那寺で済ませると、五人組の家々が、これからはあなたの判が要ると言いに来ました。";
  if (s.st === "shinshoku") return who + "の弔いを済ませると、檀家や氏子の総代が、代替わりの挨拶に来ました。";
  return who + "を檀那寺に葬り、宗門改帳の筆頭の名が、あなたの名に書き換えられました。";
}
function ieJoke(s, h, hr) {
  const a = s.age;
  if (s.wealth < 0) return "借金も、律儀に受け継ぎました。こればかりは、誰も分けてほしがりません。";
  if (a < 5) return "数え" + (a + 1) + "の当主です。家の者は、当主の言いつけより、乳の出を気にしています。";
  if (a >= 45) return "数え" + (a + 1) + "で、ようやく家督です。待たされた分、白髪のほうが先に増えていました。";
  if (hr.via && hr.designated) return "嫡孫です。祖父母の代からの奉公人や親類が、あなたの顔に、亡き人の面影を探しています。";
  if (hr.via) return "孫が家を継ぐのは、珍しいことではありません。おじやおばの顔色をうかがうのは、少しだけ珍しいことです。";
  if (!hr.designated && hr.nShare > 1) return "跡取りは別の子に決まっていました。家を継ぐといっても、取り分は兄弟の分け前ほどです。";
  return pick(["家を継ぐとは、田畑と借金と、親戚づきあいを継ぐことでした。", "先代の口癖も、一緒に受け継いだようです。", "家の者は、新しい主の顔を、まだ少し値踏みしています。"]);
}
// ― 室町の世から受け取る跡取り：身分の対応表 ―
const INHERIT_FROM = {
  from: "muromachi",
  rules: [
    { a: "国人（国人領主の家）・守護・守護代", b: "武士（大名家の家臣。守護・守護代の家は重臣）", src: "Wikipedia「兵農分離」（戦国時代から江戸時代にかけて、武士が農地から離れて城下に集住し、武士とそれ以外の身分が分けられた）" },
    { a: "地侍の家", b: "百姓（跡取りは名主・庄屋の家）", src: "Wikipedia「地侍」（安土桃山期の兵農分離で郷士や百姓身分に戻り、庄屋・名主・肝煎など村の指導者としての地位に就くことが多かった）／「庄屋」（戦国武将の有力な家臣が江戸時代に庄屋となったケースはかなり見られる）／「兵農分離」（江戸時代でも土佐国や九州地方、東北地方では半農制が多く残った）" },
    { a: "国人の若党", b: "足軽・中間", src: "Wikipedia「武家奉公人」（若党・中間・小者などの武家奉公人）" },
    { a: "公家・皇族", b: "公家（このゲームの江戸版には皇族の生まれがないため、皇族の家も公家として生きる）", src: "Wikipedia「公家」（江戸時代には「公家」はほとんど堂上家を指す）" },
    { a: "惣村の百姓（乙名の家は名主・庄屋）", b: "百姓", src: "Wikipedia「名主」（江戸時代に名主〈庄屋〉を務めた家系は、もともと名門家系だったことが多い）／「本百姓」" },
    { a: "下人", b: "水呑百姓", src: "Wikipedia「遊女」（年季奉公が普及し、譜代下人としての男性の売買は17世紀末にはほとんど見られなくなった）／「水呑百姓」" },
    { a: "町衆・馬借・流れ者", b: "町人（土倉・堺や博多の大商人の家は大店）。流れ者の子は、人別帳に載って裏長屋で暮らす", src: "Wikipedia「町人」" },
    { a: "漁民・海の民", b: "漁民" },
    { a: "河原者", b: "かわた（長吏）", src: "Wikipedia「穢多」（中世の皮田や清目や河原者から出来た身分制度の身分のひとつ）" },
    { a: "猿楽の座・声聞師・遊女屋", b: "役者・芸人の家（遊女屋は町人）。猿楽と歌舞伎は別の芸だが、このゲームでは芸の家として続ける" }
  ]
};
const MURO_REGION = { kyo: "kamigata", kinai: "kinai", togoku: "kanto", hokuriku: "hokuriku", saigoku: "saigoku", kyushu: "kyushu", ou: "tohoku" };
function regionOfKuni(n) { for (const r in KUNI) if (KUNI[r].some(k => k.n === n)) return r; return null; }
function mapFrom(h, hr) {
  const f = hr.flags || {}, t = hr.tier, m = hr.sex !== "f", des = !!hr.designated;
  const reg0 = (hr.kuni && regionOfKuni(hr.kuni)) || MURO_REGION[hr.region] || "kanto";
  const rural = reg0 === "kamigata" ? "kinai" : reg0;
  const R_ = INHERIT_FROM.rules;
  if (h.from !== "muromachi") return { st: "hyakusho", birth: "hyakusho", tier: "hon", region: rural, note: "家は、村の百姓として続きます。" };
  switch (hr.status) {
    case "shugo": return { st: "bushi", birth: "bushi", tier: "joshi", region: rural, note: "守護・守護代の家は、大名家の重臣として城下に屋敷を構えていました。", src: R_[0].src };
    case "kokujin":
      if (f.lord || f.shiro || f.chigyo || t === "kokujin") return { st: "bushi", birth: "bushi", tier: "hanshi", region: rural, note: "国人の家は、兵農分離で村を離れ、大名家の家臣として城下に住むことになりました。", src: R_[0].src };
      if (f.rodo) return m ? { st: "ashigaru", birth: "ashigaru", tier: "ashigaru", region: rural, note: "若党の家は、大名家の足軽として仕えます。", src: R_[2].src } : { st: "hyakusho", birth: "hyakusho", tier: "hon", region: rural };
      return { st: "hyakusho", birth: "hyakusho", tier: des ? "shoya" : "hon", region: rural, note: des ? "地侍の家は、刀を置いて村に残り、名主（庄屋）を務める家になりました。" : "地侍の家は、刀を置いて村に残りました。", src: R_[1].src };
    case "kuge": case "kouzoku": return { st: "kuge", birth: "kuge", tier: t === "sekke" ? "sekke" : "dojo", region: "kamigata", note: hr.status === "kouzoku" ? "皇族の家は、このゲームでは公家として生きます。" : "公家の家は、禁中並公家諸法度のもとで続きます。", src: R_[3].src };
    case "hyakusho": return { st: "hyakusho", birth: "hyakusho", tier: (t === "otona" || f.otona) && des ? "shoya" : ["poor", "sakunin"].includes(t) ? "mizunomi" : "hon", region: rural, flags: f.tools ? { tools: 1 } : {}, note: (t === "otona" || f.otona) && des ? "乙名の家は、村の名主（庄屋）を務める家になっていました。" : "", src: R_[4].src };
    case "genin": return { st: "hyakusho", birth: "hyakusho", tier: "mizunomi", region: rural, note: "下人の家の子は、田畑を持たない水呑の百姓として、宗門改帳に載ります。", src: R_[5].src };
    case "machishu": {
      const tier = ["doso", "sakai", "hakata"].includes(t) ? "oodana" : t === "za" ? "iemochi" : t === "shokunin" ? null : f.shop ? "omote" : "tanagari";
      if (t === "shokunin") return { st: "shokunin", birth: "shokunin", tier: "shoku", region: reg0 === "kinai" || reg0 === "kamigata" ? "kamigata" : "edo", note: "職人の家は、町の職人として続きます。" };
      return { st: "chonin", birth: "chonin", tier, region: tier === "oodana" || tier === "tanagari" ? (reg0 === "kyushu" ? "kamigata" : "kamigata") : "kamigata", note: tier === "oodana" ? "大商人の家は、表通りの大店になっていました。" : "町衆の家は、上方の町人として続きます。", src: R_[6].src };
    }
    case "bashaku": return { st: "chonin", birth: "chonin", tier: "omote", region: "kamigata", note: "馬借の家は、町で商いをする家になっていました。", src: R_[6].src };
    case "furo": return { st: "chonin", birth: "chonin", tier: "tanagari", region: "edo", note: "流れ者の家の子は、人別帳に名を載せ、裏長屋で暮らします。", src: R_[6].src };
    case "gyomin": return { st: "gyomin", birth: "gyomin", tier: t === "fune" ? "funemochi" : t === "poor" ? "amiko" : "funemochi", region: rural === "tohoku" || rural === "hokuriku" || rural === "kyushu" || rural === "saigoku" ? rural : "kanto" };
    case "geino":
      if (t === "kawara") return { st: "kawata", birth: "kawata", tier: "kawata", region: rural, note: "河原者の家は、この世では、かわた（長吏）の村の家として数えられます。", src: R_[8].src };
      if (t === "yujo") return { st: "chonin", birth: "chonin", tier: "omote", region: "kamigata", note: "遊女屋の家は、廓の中で商いをする町人の家として続きます。", src: R_[9].src };
      return { st: "geino", birth: "geino", tier: t === "sarugaku" ? "yakusha" : "misemono", note: t === "sarugaku" ? "猿楽の座の家は、芝居町の役者の家として続きます。" : "声聞師の家は、盛り場で芸を見せる家として続きます。", src: R_[9].src };
    case "ashigaru": return { st: "ashigaru", birth: "ashigaru", tier: "ashigaru", region: rural, src: R_[2].src };
    default: return { st: "hyakusho", birth: "hyakusho", tier: "hon", region: rural };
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

const api = {
  heirCandidates, makeHandoff, INHERIT_FROM, lineageKids, viaLineage, careerAudit, careerList, chIchinin, JOBS, ERA_ID, ERA_NAME, houseNameOf, W_UNIT,
  tierById, BIRTH_KEYS, spendOptions, spend, setKanjin, nextKarma, REBIRTH_COST, newLife, advance, choose, summary, simulate, autoLife, wareki: warekiFull, REGION, STATUS, RANKS,
  riseInfo, curLabel, fmtW, kanjiNum, ERA_GOALS: ERA_GOALS.map(g => ({ id: g.id, label: g.label })), eraGoalsOf, GUARD_TEXT, GUARD_AGE,
  _feel: { kakeLater, KAKE_LATER: () => KAKE_LATER.map(c => c.id), KAKE: () => KAKE.map(k => k.id), kakeById: (id) => KAKE.find(k => k.id === id) || null, SMALL_BY: (id) => SMALL.find(e => e.id === id) || null, setLv, lvOf, KK, JOYS: () => JOYS.map(j => j.id), ERA_SMALL: ["e_hanami", "e_asagao", "e_oyama", "e_sumo", "e_kaicho", "e_kenmi", "e_sukego", "e_tomi", "e_kawaraban"], GENERIC_EV, survMeta: (i) => survMeta(HIST[i]), HIST_N: () => HIST.length, kakeBranch, survYear, joyYear, topOf, SMALL_IDS: () => SMALL.map(e => e.id) }, _ladder: (s) => { const k = ladderKey(s); if (!k) return null; const L = ladderDef(s, k); return L ? { key: k, lv: lvOf(s, k), start: ladderStart(s, k), cap: L.cap != null ? L.cap : L.names.length - 1, names: L.names } : null; }, isMilestone, planOptions, setPlan, myName, renameSelf, kinAtHome, kinName, tierId, isCity,
  PATHS: PATHS.map(p => ({ id: p.id, label: p.label })),
  histMeta: (i) => { const h = HIST[i]; if (!h || !h.t || h.k !== "hist") return null; return { y: Array.isArray(h.y) ? h.y[0] : h.y }; },
  HIST_IDS: HIST.map((h, i) => h.t && h.k === "hist" ? i : -1).filter(i => i >= 0),
  riskOf, yojoInfo, yojo, planHint, TIERS, HIST_COUNT: HIST.filter(h => h.t && h.k === "hist").length, histTitle: (i) => { const h = HIST[i]; if (!h) return ""; const m = (h.t.match(/（([^）]*)）/g) || []).pop(); return (Array.isArray(h.y) ? h.y[0] : h.y) + "年 " + (m ? m.slice(1, -1) : h.t.slice(0, 14) + "…"); }, spouseName, childName, makeName, nameOf,
  _count: () => ({ births: BIRTH_KEYS.length, tiers: Object.values(TIERS).reduce((a, t) => a + t.length, 0), hist: HIST.filter(h => h.t && h.k === "hist").length, politics: POLITICS.length, events: EVENTS.length, small: SMALL.length, callbacks: CALLBACKS.length, paths: PATHS.length })
};
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.Edo = api;

})(typeof window !== "undefined" ? window : globalThis);
