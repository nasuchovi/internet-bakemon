/* =========================================================
   1000万分の1 ― 室町時代に生まれたら
   人生エンジン（DOM非依存。ブラウザでも node でも動く）
   ※確率・数値は史料・研究をもとにゲーム用に丸めた推定値
   ※平安版（heian/engine.js）の仕組みを引き継ぎ、中身を室町時代（南北朝・戦国を含む）に差し替えたもの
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
// 北朝（室町幕府）の元号。1392年の南北朝合一（明徳の和約）までは、南朝の元号も併記する
const ERAS = [
  // 前の時代に生まれた跡取り（家を継ぐ）のための元号。鎌倉版の表と同じ
  [1185,"文治"],[1190,"建久"],[1199,"正治"],[1201,"建仁"],[1204,"元久"],[1206,"建永"],[1207,"承元"],[1211,"建暦"],[1213,"建保"],[1219,"承久"],[1222,"貞応"],[1224,"元仁"],[1225,"嘉禄"],[1227,"安貞"],[1229,"寛喜"],[1232,"貞永"],[1233,"天福"],[1234,"文暦"],[1235,"嘉禎"],[1238,"暦仁"],[1239,"延応"],[1240,"仁治"],[1243,"寛元"],[1247,"宝治"],[1249,"建長"],[1256,"康元"],[1257,"正嘉"],[1259,"正元"],[1260,"文応"],[1261,"弘長"],[1264,"文永"],[1275,"建治"],[1278,"弘安"],[1288,"正応"],[1293,"永仁"],[1299,"正安"],[1302,"乾元"],[1303,"嘉元"],[1306,"徳治"],[1308,"延慶"],[1311,"応長"],[1312,"正和"],[1317,"文保"],[1319,"元応"],[1321,"元亨"],[1324,"正中"],[1326,"嘉暦"],[1329,"元徳"],[1331,"元弘"],
  [1334,"建武"],[1338,"暦応"],[1342,"康永"],[1345,"貞和"],[1350,"観応"],[1352,"文和"],[1356,"延文"],
  [1361,"康安"],[1362,"貞治"],[1368,"応安"],[1375,"永和"],[1379,"康暦"],[1381,"永徳"],[1384,"至徳"],
  [1387,"嘉慶"],[1389,"康応"],[1390,"明徳"],[1394,"応永"],[1428,"正長"],[1429,"永享"],[1441,"嘉吉"],
  [1444,"文安"],[1449,"宝徳"],[1452,"享徳"],[1455,"康正"],[1457,"長禄"],[1460,"寛正"],[1466,"文正"],
  [1467,"応仁"],[1469,"文明"],[1487,"長享"],[1489,"延徳"],[1492,"明応"],[1501,"文亀"],[1504,"永正"],
  [1521,"大永"],[1528,"享禄"],[1532,"天文"],[1555,"弘治"],[1558,"永禄"],[1570,"元亀"],[1573,"天正"],
  [1592,"文禄"],[1596,"慶長"],[1615,"元和"],[1624,"寛永"]
];
const SOUTH = [[1336,"延元"],[1340,"興国"],[1346,"正平"],[1370,"建徳"],[1372,"文中"],[1375,"天授"],[1381,"弘和"],[1384,"元中"]];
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
// 南北朝の時代は、北朝の元号のあとに「／」で南朝の元号を添える
function warekiFull(y) { return y >= 1336 && y < 1392 ? wareki(y) + "／" + eraOf(SOUTH, y) : wareki(y); }

/* ---------------- 地域 ---------------- */
const REGION = {
  kyo: "京", kinai: "畿内", togoku: "東国", hokuriku: "北陸", saigoku: "西国", kyushu: "九州", ou: "奥羽"
};
const RURAL_REGIONS = [
  { k: "kinai", w: 15 }, { k: "togoku", w: 25 }, { k: "hokuriku", w: 10 }, { k: "saigoku", w: 25 }, { k: "kyushu", w: 13 }, { k: "ou", w: 12 }
];
// 生まれた国。国ごとの出来事（山城国一揆・加賀の一向一揆・播磨の土一揆など）に使う
// 都までの日数は、この時代の確かな数字が得られないので出さない。かわりに関所の多さを語る
const KUNI = {
  kinai: [{ n: "山城" }, { n: "大和" }, { n: "近江" }, { n: "摂津" }, { n: "河内" }, { n: "和泉" }],
  togoku: [{ n: "武蔵" }, { n: "相模" }, { n: "下総" }, { n: "常陸" }, { n: "上野" }, { n: "駿河" }, { n: "遠江" }],
  hokuriku: [{ n: "越前" }, { n: "加賀" }, { n: "越中" }, { n: "越後" }],
  saigoku: [{ n: "播磨" }, { n: "備前" }, { n: "周防" }, { n: "出雲" }, { n: "伊予" }, { n: "土佐" }],
  kyushu: [{ n: "筑前" }, { n: "豊後" }, { n: "肥後" }, { n: "薩摩" }],
  ou: [{ n: "陸奥" }, { n: "出羽" }]
};
const SEKI_SRC = "Wikipedia「関所」（中世には朝廷・武家・荘園領主・寺社がおのおの関所を置き、関銭を取った。室町時代には京都七口関が置かれた）";
// 釣り合いの調整（財の吸い込み口・礼銭・失脚・職を変える出費）で使う出典
const SRC_UTOKU = "Wikipedia「有徳銭」（富裕な者に限って課された臨時の課税。室町時代には幕府・守護大名・寺社が臨時の経費をまかなうためにしばしば徴収し、長禄から文明年間に頂点を迎えた。富裕の度合いで額を変え、上中下の三段に分けた例もある）";
const SRC_DOSO_IKKI = "Wikipedia「土倉」（土倉・酒屋はたびたび徳政一揆の襲撃の対象になり、金で用心棒を雇って自衛した。分一銭は債権額の1/10、のちに1/5）";
const SRC_BUICHI = "Wikipedia「徳政令」（1454年の土一揆を機に分一銭。債権債務額の1割を手数料として幕府に納めた者に、債権の存続か債務の放棄を認めた。のちに幕府財政のために濫用された）";
const SRC_YOSHINORI = "Wikipedia「足利義教」（中山定親『薩戒記』によれば、永享6年＝1434年6月までに義教に処罰された者は公卿59名、神官3名、僧侶11名、女房7名。1440年には赤松義雅の所領を没収し、分家の赤松貞村に与えた）";
const SRC_KESSHO = "Wikipedia「闕所」（室町時代には、戦の敗者や罪を犯した者の所領を没収することを闕所と呼んだ。全財産の没収を闕所、一部を収公と区別した）";
const SRC_SHUGOUKE = "Wikipedia「守護請」（室町時代、守護は荘園・公領へ侵出し、段銭・兵糧・人夫を徴発した。請所では、ほぼ例外なく年貢の未進が起きた）";
const SRC_ZAIKYO = "Wikipedia「土一揆」（鎮圧にあたった守護大名配下の武士にも、長年の京都滞在に伴う生活の逼迫から一揆に同情して寝返る者がいた）";
const SRC_REI = "Wikipedia「礼銭」（室町・戦国時代、官職・役職への補任や継目安堵の文書の発給には礼銭の献上が期待され、やがて礼銭の多寡によって発給の是非が決まるようになった）";
function kuniOf(s) { return s.birthKuni || null; }
function kuniIs(s, ...names) { const k = kuniOf(s); return !!(k && names.includes(k.n)); }
// 京までの道のりの一文
function michiText(k) {
  if (!k) return "";
  if (["山城", "近江", "摂津"].includes(k.n)) return k.n + "の村なので、京はすぐそこです。";
  if (["大和", "河内", "和泉"].includes(k.n)) return k.n + "から京までは、何日もかかりません。関所は、いくつもありますが。";
  return k.n + "から京までは遠い道のりです。道の途中には、寺社や武家や荘園領主がそれぞれに置いた関所があり、そのたびに関銭を取られます。";
}

/* ---------------- 身分 ---------------- */
// p: 生まれる確率（推定）。income/upkeep: 年あたりの財（貫文換算・ゲーム単位）
const STATUS = {
  kouzoku:  { name: "皇族", p: 0.000004, income: 40, upkeep: 31, haz: 0.8, sc: 20, w0: 300, noble: true, official: true,
    birth: ["天皇の皇子", "天皇の皇女"] },
  kuge:     { name: "公家", p: 0.00015, income: 32, upkeep: 21, haz: 0.82, sc: 12, w0: 120, noble: true, official: true,
    birth: ["公家の家の若君", "公家の家の姫君"] },
  shugo:    { name: "守護・守護代", p: 0.0002, income: 60, upkeep: 44, haz: 0.9, sc: 25, w0: 300, buke: true,
    birth: ["守護・守護代の家の息子", "守護・守護代の家の娘"] },
  kokujin:  { name: "国人・地侍", p: 0.03, income: 12, upkeep: 8.6, haz: 0.92, sc: 6, w0: 40, buke: true,
    birth: ["国人・地侍の家の息子", "国人・地侍の家の娘"] },
  machishu: { name: "町衆", p: 0.02, wpw: 1.25, income: 2.9, upkeep: 2.4, haz: 1.1, sc: 1, w0: 2,
    birth: ["町衆の家の息子", "町衆の家の娘"] },
  bashaku:  { name: "馬借・車借", p: 0.004, wpw: 1.15, income: 2.6, upkeep: 2.2, haz: 1.05, sc: 1, w0: 1.5,
    birth: ["馬借の家の息子", "馬借の家の娘"] },
  gyomin:   { name: "漁民・海の民", p: 0.035, wpw: 1.08, income: 2.45, upkeep: 2.05, haz: 1.05, sc: 1, w0: 1,
    birth: ["海辺の漁民の家の息子", "海辺の漁民の家の娘"] },
  geino:    { name: "河原者・芸能民", p: 0.003, income: 2.5, upkeep: 2.1, haz: 1.12, sc: 1, w0: 1,
    birth: ["河原者・芸能民の家の息子", "河原者・芸能民の家の娘"] },
  genin:    { name: "下人", p: 0.05, income: 0, upkeep: 0, haz: 1.22, sc: 0, w0: 0,
    birth: ["下人の息子", "下人の娘"] },
  hyakusho: { name: "百姓", p: 0, wpw: 1.1, income: 2.5, upkeep: 2.1, haz: 1.0, sc: 1, w0: 1.5,
    birth: ["惣村の百姓の家の息子", "惣村の百姓の家の娘"] },
  // 途中でなれる身分
  so:       { name: "僧", income: 1.9, upkeep: 1.5, haz: 0.92, sc: 1, w0: 0 },
  furo:     { name: "流れ者", wpw: 0.92, income: 1.95, upkeep: 1.7, haz: 1.15, sc: 1, w0: 0 },
  ashigaru: { name: "足軽", income: 2.3, upkeep: 1.9, haz: 1.12, sc: 1, w0: 0 }
};
(function () {
  let s = 0;
  for (const k in STATUS) if (k !== "hyakusho" && STATUS[k].p) s += STATUS[k].p;
  STATUS.hyakusho.p = 1 - s;
})();
const BIRTH_KEYS = ["kouzoku","kuge","shugo","kokujin","machishu","bashaku","gyomin","geino","genin","hyakusho"];
function isBuke(s) { return s.st === "shugo" || s.st === "kokujin"; }

/* ---------------- 家の暮らし向き（同じ身分の中での差） ---------------- */
const TIERS = {
  hyakusho: [
    { id: "otona", p: 0.12, short: "おとな", label: "村のおとな（乙名）を務める名主の家", desc: "村の寄合で上座に座る、名主の家です。鎮守の祭りの座では乙名として上座に着き、村の掟づくりにも加わります。", w: 3, inc: 1.25, en: 8, flags: { ox: 1, tools: 1 }, src: "Wikipedia「名主」（14世紀中期以降、名主は惣村の中で乙名などの指導的な立場を務めた）／「宮座」（祭祀の組織。若衆・中老・乙名の区分。「宮座」の語自体は近世以後のもの）" },
    { id: "mid", p: 0.50, label: "人並みの百姓の家", desc: "自分の田を耕し、年貢と公事を納めて暮らす、ごく普通の家です。寄合にも出ます。発言の順番は、だいぶ後ろです。", w: 1, inc: 1 },
    { id: "poor", p: 0.26, short: "田の少ない家", label: "田の少ない家", desc: "田畑がわずかで、凶作の年はすぐに食べ物が尽きます。", w: 0.3, inc: 0.93 },
    { id: "sakunin", p: 0.12, short: "作人", label: "名主の田を請けて耕す家", desc: "自分の田がほとんどなく、名主の田を請け作りして暮らします（作人）。", w: 0, inc: 0.88, src: "Wikipedia「名主」「作人」" }
  ],
  gyomin: [
    { id: "fune", p: 0.25, short: "舟持ち", label: "舟を持つ家", desc: "自分の舟を持ち、人を乗せて漁に出る家です。", w: 2, inc: 1.2 },
    { id: "mid", p: 0.50, label: "人並みの漁民の家", desc: "小さな舟で、家族と漁をして暮らしています。", w: 1, inc: 1 },
    { id: "poor", p: 0.25, short: "雇われ", label: "人の舟に乗る家", desc: "舟を持たず、人の舟に乗って分け前をもらいます。", w: 0.3, inc: 0.9 }
  ],
  machishu: [
    { id: "doso", p: 0.10, short: "土倉・酒屋", label: "土倉と酒屋を営む家", desc: "酒を造り、銭を貸す、京の金持ちの家です。幕府に土倉役・酒屋役を納めています。土一揆が来るときは、だいたい最初に来ます。", w: 6, inc: 1.6, en: 4, region: "kyo", src: "Wikipedia「土倉」（土倉を営む酒屋が多数現れ、幕府は土倉役・酒屋役を課して主要財源とした）" },
    { id: "za", p: 0.18, short: "油座の神人", label: "大山崎の油座の家", desc: "離宮八幡宮の神人として、荏胡麻の油を売る座の家です。本務は石清水八幡宮に灯明の油を納めること。副業の商いのほうが、ずっと忙しいのですが。", w: 2, inc: 1.25, en: 3, region: "kinai", src: "Wikipedia「大山崎油座」（離宮八幡宮の神人が荏胡麻油を独占販売した中世最大の油座）" },
    { id: "shokunin", p: 0.30, short: "職人", label: "京の職人の家", desc: "下京で、注文を受けて物を作る職人の家です。", w: 1, inc: 1, region: "kyo" },
    { id: "sakai", p: 0.10, short: "堺の商人", label: "堺の商人の家", desc: "海の向こうとも商いをする、堺の町の商人の家です。", w: 2.5, inc: 1.3, en: 2, region: "kinai", src: "Wikipedia「堺」（中世に貿易港として栄え、会合衆による自治が行われた）" },
    { id: "hakata", p: 0.06, short: "博多の商人", label: "博多の商人の家", desc: (y) => "大陸や朝鮮との商いでにぎわう、博多の商人の家です。" + (y >= 1401 ? "足利義満に明との貿易の利を説いたのも、博多の商人・肥富だったといいます。" : ""), w: 2.5, inc: 1.3, en: 2, region: "kyushu", src: "Wikipedia「日明貿易」（義満は博多商人肥富から対明貿易の利を聞いた）" },
    { id: "poor", p: 0.26, short: "日銭稼ぎ", label: "日銭で暮らす家", desc: "決まった仕事がなく、日雇いで食いつなぐ家です。", w: 0.2, inc: 0.88, region: "kyo" }
  ],
  bashaku: [
    { id: "toiya", p: 0.20, short: "問屋", label: "問屋を兼ねる馬借の家", desc: "何頭もの馬と人を抱え、荷を預かり、銭も貸す馬借の家です。", w: 3, inc: 1.35, en: 4, src: "Wikipedia「馬借」（馬借の中にも高利貸的名主と考えられる問屋層と、一般交通労務者の階層があった）" },
    { id: "mid", p: 0.55, label: "馬を引く馬借の家", desc: "一、二頭の馬で、近江の湖の湊から京へ米や荷を運ぶ家です。", w: 1, inc: 1, src: "Wikipedia「馬借」（鎌倉時代末ごろから近畿・越前・若狭などで発達した運送業者）" },
    { id: "poor", p: 0.25, short: "雇われ", label: "人の馬を引く家", desc: "自分の馬を持たず、問屋の馬を引いて日銭をもらう家です。大部分の馬借は、こちらです。", w: 0.3, inc: 0.88, src: "Wikipedia「馬借」（一般交通労務者には専業と副業があり、大部分が零細だった）" }
  ],
  geino: [
    { id: "sarugaku", p: 0.30, short: "猿楽の座", label: "大和猿楽の座の家", desc: "興福寺や春日社の神事に奉仕する、猿楽の座の家です。大和には外山・坂戸・円満井・結崎の四座があります。", w: 1.3, inc: 1.1, en: 3, region: "kinai", src: "Wikipedia「大和猿楽」（大和四座）" },
    { id: "kawara", p: 0.30, short: "河原者", label: "河原者の家", desc: "河原に住み、牛馬の皮をなめし、井戸を掘り、ときに庭を造る家です。人として扱われないこともあります。", w: 1, inc: 1, region: "kyo", src: "Wikipedia「河原者」（屠畜・皮革加工のほか、井戸掘り・芸能・作庭などに従事した）" },
    { id: "shomonji", p: 0.20, short: "声聞師", label: "声聞師の家", desc: "金鼓を打ち、暦を配り、正月には千秋万歳を舞って家々を回る家です。", w: 0.8, inc: 0.95, region: "kyo", src: "Wikipedia「声聞師」（金鼓打ち、暦の頒布、民間の陰陽師、千秋万歳などの芸能）" },
    { id: "yujo", p: 0.20, short: "遊女の家", label: "遊女屋の家", desc: "京の遊女屋の家です。客は選べません。税は取られます。", w: 1.2, inc: 1.1, region: "kyo", src: "Wikipedia「遊女」（室町幕府も遊女を取り締まり、税を徴収した）" }
  ],
  // 下人は主人の種類で暮らしが変わる（Wikipedia「下人」）
  genin: [
    { id: "jizamurai", p: 0.35, from: 1400, short: "地侍の家", label: "地侍の家の下人", desc: "村の地侍の家で、田の仕事と馬の世話をする家です。主人が戦に出れば、ついていきます。", w: 1, inc: 1, src: "Wikipedia「下人」（耕作・雑務・馬引きのほか、合戦にも駆り出された）" },
    { id: "myoshu", p: 0.30, short: "名主の家", label: "名主の家の下人", desc: "村の名主の家で、朝から晩まで田を耕す家です。", w: 1, inc: 1, src: "Wikipedia「下人」（私的隷属民。売買・譲渡・相続の対象とされた）" },
    { id: "tera", p: 0.20, short: "寺の下人", label: "寺の下人", desc: "大きな寺に仕え、法会の支度や寺領の田の仕事をする家です。", w: 1, inc: 1, region: "kinai", src: "Wikipedia「下人」（貴族・寺社などの家内で使役された）" },
    { id: "kuge", p: 0.15, short: "公家の屋敷", label: "公家の屋敷の下人", desc: "京の公家の屋敷で、掃除や使い走りをする家です。主人の家も、近ごろ苦しいようです。", w: 1, inc: 1, region: "kyo", src: "Wikipedia「下人」（貴族・寺社などの家内で使役された）" }
  ],
  kokujin: [
    { id: "kokujin", p: 0.25, short: "国人領主", label: "国人領主の家", desc: "いくつもの村を治め、城館を構える在地の領主の家です。守護の言うことを、聞くときもあれば聞かないときもあります。", w: 2, inc: 1.5, en: 6, src: "Wikipedia「国人」（在国の領主。国人一揆を結び、守護大名の支配に対抗することもあった）" },
    { id: "jizamurai", p: 0.75, from: 1400, short: "地侍", label: "地侍の家", desc: "村の有力な百姓でありながら、守護や国人と主従の縁を結んで侍の身分を得た家です。田も耕すし、戦にも出ます。", w: 0.5, inc: 0.8, src: "Wikipedia「地侍」（名主などの有力百姓が守護大名や国人と主従関係を結び、侍身分を得た）" }
  ],
  shugo: [
    { id: "shugo", p: 0.30, short: "守護大名", label: "守護大名の家", desc: "一国あるいは数か国の守護を務める家です。当主は京に屋敷を構えて幕府に出仕し、領国は守護代に任せています。", w: 2, inc: 1.6, en: 10, region: "kyo", src: "Wikipedia「守護大名」（有力守護は在京することが多く、領国には守護代を置いた）" },
    { id: "shugodai", p: 0.70, short: "守護代", label: "守護代の家", desc: "京にいる守護に代わって、領国を治める家です。主家より土地に詳しく、ときには主家より兵が多い家です。", w: 1, inc: 1, en: 4, src: "Wikipedia「守護代」（守護の職務を代行した）" }
  ],
  kuge: [
    { id: "sekke", p: 0.15, short: "摂家・清華", label: "摂家・清華家の家", desc: "公家の中でも最も家格の高い家です。ただし、家格で米は炊けません。", w: 2, inc: 1.6, en: 10, src: "Wikipedia「家格」（摂関家・清華家・大臣家・羽林家・名家・半家）" },
    { id: "mid", p: 0.55, label: "名家・羽林家などの公家の家", desc: "朝廷の実務や儀式を代々務める公家の家です。家の日記と先例が、何よりの財産です。", w: 1, inc: 1, src: "Wikipedia「家格」" },
    { id: "hinkyu", p: 0.30, short: "困窮", label: "家領の年貢が届かない公家の家", desc: "家領の荘園は、守護や国人に押さえられています。年貢の催促状を書くのが、主な仕事です。", w: 0.3, inc: 0.7, en: -3, src: "Wikipedia「一条教房」（応仁の乱を避け、家領の土佐国幡多荘へ下向した）ほか" }
  ]
};
// 宿世（前世の行い）による生まれの傾き。k>0 で恵まれた生まれ、k<0 で苦しい生まれに傾く
const BIRTH_GOOD = { genin: -1, geino: -0.4, hyakusho: -0.3, gyomin: -0.3, bashaku: -0.2, machishu: 0.1, kokujin: 0.4, shugo: 0.9, kuge: 0.8, kouzoku: 1 };
const TIER_RICH = ["otona", "fune", "doso", "za", "sakai", "hakata", "toiya", "sarugaku", "kokujin", "shugo", "sekke"], TIER_POOR = ["poor", "sakunin", "hinkyu", "shomonji"];
function shukuK(shuku) { return clamp(shuku || 0, -100, 100) / 100 * Math.log(3); }
function tierObj(t, year, wMul) { return { id: t.id, short: t.short, label: t.label, desc: typeof t.desc === "function" ? t.desc(year) : t.desc, src: typeof t.src === "function" ? t.src(year) : t.src, share: t.p, wMul, inc: t.inc, en: t.en || 0, flags: t.flags || {}, region: t.region }; }
function tierById(st, id, year) {
  const t = (TIERS[st] || []).find(x => x.id === id);
  return t ? tierObj(t, year, t.w) : undefined;
}
function pickTier(st, year, k) {
  const list = TIERS[st] && TIERS[st].filter(x => !x.from || (year || 9999) >= x.from); // from: その年より前には出ない暮らし向き
  if (!list || !list.length) return null;
  const tg = (x) => TIER_RICH.includes(x.id) ? 1 : TIER_POOR.includes(x.id) ? -1 : 0;
  const t = wpick(list.map(x => Object.assign({}, x, { w: x.p * Math.exp((k || 0) * 0.7 * tg(x)), wMul: x.w })));
  return tierObj(t, year, t.wMul);
}
// 家業を離れて同じ身分の別の職に就いたときは、生まれの暮らし向きの代わりに、その職（JOBS）で数える
function jobOf(s) { const f = s.flags || {}; return f.job && f.jobSt === s.st && JOBS[f.job] ? JOBS[f.job] : null; }
function tierId(s) { const J = jobOf(s); if (J) return J.tier || null; return s.tier && s.st === s.birthStatus ? s.tier.id : null; }
function tierInc(s) {
  const J = jobOf(s);
  if (J) { const t = J.tier && (TIERS[s.st] || []).find(x => x.id === J.tier); return (t ? t.inc : 1) * (J.inc || 1); }
  return s.tier && s.st === s.birthStatus ? s.tier.inc : 1;
}
function tierShort(s) { const J = jobOf(s); if (J) return J.short; return s.tier && s.tier.short && s.st === s.birthStatus ? s.tier.short : ""; }

/* ---------------- 官位（公家の位階。室町時代も公家の序列は位階と官職で表された） ---------------- */
const RANKS = ["無位","少初位","大初位","従八位","正八位","従七位","正七位","従六位","正六位",
  "従五位下","従五位上","正五位","従四位","正四位","従三位","正三位","従二位","正二位","従一位","正一位"];
// 位による収入は、平安時代よりずっと小さい（家領の年貢が頼り）
function rankIncome(r) {
  if (r < 9) return 0;
  return 2.5 * Math.pow(r - 8, 1.25);
}

/* ---------------- 年齢別の基礎死亡率（年あたり） ---------------- */
// 室町時代について、年齢別の死亡率を推計した生命表は得られなかった。平安版と同じ値（Farris の古代の推計に合わせたもの）を使う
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
  const a = s.age, rich = s.noble || isNoble(s) || s.st === "shugo";
  if (a < 5) return wpick([
    { w: 34, c: "痢病（下痢）", d: "この時代、子どもの命を最も多く奪ったのは、ありふれたお腹の病でした。" },
    { w: 24, c: "咳の病", d: "ただの咳の病でした。ただの咳の病で、十分でした。" },
    { w: 20, c: "疳の病", d: "夜泣きがひどく、やせていきました。虫のせいだと言われました。" },
    { w: rich ? 2 : 16, c: "飢え", d: "家族の分の粥も、あなたに回されていました。" }
  ]);
  if (a < 15) return wpick([
    { w: 30, c: "痢病（下痢）", d: "井戸の水が悪かったのかもしれません。誰にも分かりませんでした。" },
    { w: 22, c: "瘧（おこり）", d: "熱と震えを繰り返す病でした。マラリアの類だったと考えられています。" },
    { w: s.st === "gyomin" ? 30 : 12, c: "溺死", d: "川（あるいは海）は、いつも通りそこにありました。" },
    { w: 14, c: "物の怪", d: "祈祷の僧は「狐がついていた」と言いました。" }
  ]);
  if (a < 50) return wpick([
    { w: 26, c: "痢病（下痢）", d: "大人でも、普通に死ぬ病でした。" },
    { w: 18, c: "瘧（おこり）", d: "熱が引いたと思った三日後に、また熱が出ました。それを繰り返しました。" },
    { w: 16, c: "咳病（流行り風邪）", d: "京でも村でも、毎年のように流行っていました。" },
    { w: rich ? 18 : 8, c: "物の怪", d: "枕元で僧が経を読み、山伏が祈りました。どちらの手柄にもなりませんでした。" },
    { w: 10, c: "傷が膿んで", d: "小さな傷でした。薬は、ありませんでした。" },
    { w: rich ? 2 : 8, c: "辻斬りに遭って", d: "犯人は捕まりませんでした。探されもしませんでした。" }
  ]);
  return wpick([
    { w: a >= 62 ? 40 : 8, c: "老衰", d: "この時代としては、かなりの大往生です。" },
    { w: 20, c: "中風（卒中）", d: "朝、起きてきませんでした。" },
    { w: 16, c: "胸の病", d: "長く咳が続いていました。" },
    { w: rich ? 12 : 8, c: "物の怪", d: "最期まで「あの者の霊が来る」とうなされていました。心当たりはあったようです。" },
    { w: 12, c: "痢病（下痢）", d: "年を取ると、お腹の病はなおさら命取りでした。" },
    { w: rich ? 10 : 2, c: "腫れ物", d: "背中にできた腫れ物が、なかなか治りませんでした。" }
  ]);
}
// 体が尽きたとき（体0）：その年のうちに死ぬ。死因は、その年の事情から
function exhaustedDeath(s) {
  s.hp = 0;
  const t = s.ytags || new Set();
  if (t.has("famine") || t.has("bad_harvest") || t.has("drought") || s.flags.noSeedY === s.year) return { cause: "飢え", desc: "最後に食べたのは、草の根を煮たものでした。" };
  if (s.st === "genin") return { cause: "飢えと疲れ", desc: "倒れた日も、朝は田に出ていました。" };
  if (s.age < 5) return { cause: "衰弱", desc: "乳が、足りませんでした。" };
  if (s.age >= 60) return { cause: "老衰", desc: "体が、もう持ちませんでした。" };
  return { cause: "衰弱", desc: "体が、もう持ちませんでした。" };
}

/* ---------------- 名前（名付けの慣習は史料・研究の実例にならう） ---------------- */
const NM = {
  // 幼名の実例（Wikipedia「幼名」：松寿丸・幸鶴丸・虎寿丸・勝千代・虎千代・塩法師丸・鶴丸・吉法師・日吉丸・犬千代・竹千代・梵天丸。一休は千菊丸、太田道灌は鶴千代）
  boy: ["松寿丸", "幸鶴丸", "虎寿丸", "勝千代", "虎千代", "塩法師丸", "鶴丸", "吉法師", "日吉丸", "犬千代", "竹千代", "梵天丸", "千菊丸", "鶴千代"],
  boyCommon: ["鶴丸", "日吉丸", "犬千代", "千菊丸", "鶴千代", "松寿丸"],
  // 仮名（通称）：生まれ順の太郎・次郎…と、官職にちなむ「〜左衛門」「〜兵衛」など。両方を合わせて名乗ることもあった（Wikipedia「仮名 (通称)」）
  order: ["太郎", "次郎", "三郎", "四郎", "五郎", "六郎"],
  kanto: ["左衛門", "右衛門", "兵衛"],
  // 武家の名字（このゲームの架空の家。地名風の名字を使う）
  myoji: ["山田", "中村", "岡部", "長田", "小川", "大井", "野村", "堀田", "上野", "下田", "森本", "石原"],
  // 武家の実名：将軍の偏諱を受けた例にならう字（持・教・義・政など）と、二字目
  bukeTsuji: ["義", "持", "教", "政", "満", "氏", "貞", "元", "勝", "晴"],
  bukeSecond: ["国", "豊", "元", "久", "光", "清", "高", "綱", "信", "広"],
  // 公家の家名と通字（実在の家。一条兼良・教房、近衛政家、三条西実隆、中御門宣胤、甘露寺親長、山科言継、勧修寺教秀）
  kugeHouse: { sekke: [["一条", "教"], ["近衛", "政"]], mid: [["三条西", "実"], ["中御門", "宣"], ["甘露寺", "親"], ["山科", "言"], ["勧修寺", "教"]] },
  kugeSecond: ["長", "家", "良", "隆", "房", "胤", "秀", "継", "綱", "光"],
  // 皇族の諱の実例（後柏原天皇の勝仁、伏見宮の栄仁親王・貞成親王）
  shinno: ["勝仁", "栄仁", "貞成"],
  // 禅僧の法諱の字（一休宗純、義堂周信、絶海中津、春屋妙葩、雪舟等楊、華叟宗曇）
  monk1: ["宗", "周", "中", "妙", "等"], monk2: ["純", "信", "津", "葩", "楊", "曇"],
  // 阿弥号（時衆に始まり、同朋衆や観阿弥・世阿弥・善阿弥らが名乗った）
  ami: ["観", "世", "善", "道", "光", "性", "円", "能"],
  // 武家・公家の娘の呼び名（出生順）
  hime: ["大姫", "中姫", "三の姫", "四の姫", "五の姫", "六の姫", "七の姫", "八の姫", "九の姫", "十の姫"],
  jo: ["", "次", "三", "四", "五", "六", "七", "八", "九", "十"]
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
function kanaName(ord) { const b = NM.order[clamp(ord == null ? Math.floor(R() * 3) : ord, 0, 5)]; return R() < 0.45 ? b + pick(NM.kanto) : b; }
function daughterCall(fk, ord) { return (fk || kanaName()) + (ord ? "の" + NM.jo[Math.min(ord, 9)] + "女" : "女"); }
// 人の名前を作る
function makeName(st, sex, year, region, opt) {
  opt = opt || {};
  AVOID = opt.avoid || [];
  const nm = { uji: "", child: "", kana: "", adult: "", call: "", given: "" };
  const m = sex === "m";
  if (st === "genin") {
    if (m) { nm.child = pickN(NM.boyCommon); nm.kana = kanaName(opt.ord); } else nm.call = "下女";
    return nm;
  }
  if (st === "kouzoku") {
    if (m) nm.given = pickN(NM.shinno); else nm.call = "皇女";
    return nm;
  }
  if (st === "kuge") {
    const pool = opt.tier === "sekke" ? NM.kugeHouse.sekke : NM.kugeHouse.mid;
    const h = opt.uji ? [opt.uji, opt.tsuji || pick(NM.kugeSecond)] : pick(pool);
    nm.uji = h[0];
    if (m) { nm.child = pickN(NM.boy); nm.tsuji = opt.tsuji || h[1]; }
    else { nm.call = opt.call || NM.hime[0]; nm.htsuji = h[1]; }
    return nm;
  }
  if (st === "shugo" || st === "kokujin") {
    nm.uji = opt.uji || pick(NM.myoji);
    if (m) { nm.child = pickN(NM.boy); nm.kana = kanaName(opt.ord); if (st === "shugo") nm.tsuji = opt.tsuji || pick(NM.bukeTsuji); }
    else nm.call = opt.call || NM.hime[0];
    return nm;
  }
  // 庶民（百姓・漁民・馬借・町衆・芸能民）：名字は名乗らない。女性は文書に実名が残りにくいので、父の通称に「女」をつけて呼ぶ
  if (m) {
    nm.child = pickN(NM.boyCommon);
    if (st === "geino" && opt.tier !== "shomonji" && R() < 0.6) nm.kana = pick(NM.ami) + "阿弥";
    else nm.kana = kanaName(opt.ord);
  } else {
    nm.fk = opt.fatherKana || kanaName();
    nm.call = daughterCall(nm.fk, opt.ord);
  }
  return nm;
}
function adultNm(st, sex, year, region, opt) {
  const nm = makeName(st, sex, year, region, opt);
  if (sex === "m" && nm.tsuji && !nm.adult) nm.adult = twoChars(null, nm.tsuji, st === "kuge" ? NM.kugeSecond : NM.bukeSecond);
  if (st === "kouzoku" && sex === "m") nm.adult = nm.given + "親王";
  return nm;
}
// 表示名。age は数えではなく満
function nameOf(nm, age, sex) {
  if (!nm) return "";
  if (nm.dharma) return nm.dharma;
  if (age < 13 && nm.child) return nm.child;
  if (nm.call) return (nm.uji ? nm.uji + "家の" : "") + nm.call;
  if (nm.adult) return (nm.uji ? nm.uji + " " : "") + nm.adult;
  if (nm.kana) return (nm.uji ? nm.uji + " " : "") + nm.kana;
  if (nm.given) return nm.given;
  return nm.child || "";
}
function myName(s) { return s.nm && s.nm.custom ? s.nm.custom : nameOf(s.nm, s.age, s.sex); }
function renameSelf(s, how) {
  if (how && how.custom != null) { const t = String(how.custom).trim().slice(0, 12); s.nm.custom = t || null; }
  else { const fk = s.nm && s.nm.fk; s.nm = makeName(s.birthStatus, s.sex, s.birthYear, s.birthRegion, { tier: s.tier && s.tier.id, avoid: [myName(s)], uji: s.nm && s.nm.uji, fatherKana: fk }); }
  s.logs[0].t = s.logs[0].t.replace(/名は「[^」]*」。/, "名は「" + myName(s) + "」。");
  return myName(s);
}
function spouseName(s) { return s.spouse ? nameOf(s.spouse.nm, 30, s.sex === "m" ? "f" : "m") : ""; }
function childName(c, year) { return nameOf(c.nm, year - c.y, c.sex); }
// 節目で名が変わる（元服・出家）
function nameMilestones(s) {
  const nm = s.nm; if (!nm) return;
  const m = s.sex === "m";
  if (m && s.flags.genpuku && !nm.adult && nm.tsuji && s.st !== "so") {
    nm.adult = twoChars(null, nm.tsuji, s.birthStatus === "kuge" ? NM.kugeSecond : NM.bukeSecond);
    log(s, "元服して、幼名の「" + (nm.child || "") + "」を改め、「" + (nm.uji ? nm.uji + " " : "") + nm.adult + "」と名乗ることになりました。" + (s.birthStatus === "shugo" ? "一字は、主君筋から偏諱としてもらったことにしています。" : ""), "choice", "Wikipedia「諱」（通字・偏諱の慣習）");
  }
  if (s.st === "so" && !nm.dharma) {
    nm.secular = nameOf(nm, s.age, s.sex);
    nm.dharma = s.sex === "f" ? "尼" + pick(["妙", "宗", "寿"]) + pick(["順", "心", "円", "清"]) : twoChars(null, pick(NM.monk1), NM.monk2);
    log(s, "法名を「" + nm.dharma + "」としました。" + (s.sex === "m" ? "禅僧なら、師から一字をもらうことも多い名です（一休宗純の師は華叟宗曇）。" : ""), "choice", s.sex === "m" ? "Wikipedia「一休宗純」（師は華叟宗曇）" : undefined);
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
    const r = R() * tot; let acc = 0; st = "hyakusho";
    for (let i = 0; i < BIRTH_KEYS.length; i++) { acc += ws[i]; if (r < acc) { st = BIRTH_KEYS[i]; break; } }
  }
  const sex = opt.sex || (R() < 0.5 ? "m" : "f");
  const def = STATUS[st];
  const year = opt.year || (1336 + Math.floor(R() * 215)); // 1336〜1550
  const region = (def.noble) ? "kyo" : st === "bashaku" ? "kinai" : wpick(RURAL_REGIONS.map(x => ({ w: x.w, k: x.k }))).k;
  const s = {
    birthStatus: st, st, sex, region, birthRegion: region, birthYear: year, year, age: 0,
    hp: Math.round(rnd(40, 68)),
    sai: def.noble ? 18 : (st === "shugo" ? 12 : 2),
    en: def.noble ? 30 : (st === "shugo" ? 26 : st === "kokujin" ? 16 : (st === "genin" ? 2 : 8)),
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
  if (st === "kouzoku") s.en = 44;
  const tier = opt.tier === undefined ? pickTier(st, year, kk) : opt.tier;
  if (tier && tier.region) { s.region = s.birthRegion = tier.region; }
  if (st === "bashaku") s.birthKuni = { n: "近江" };
  else if (["hyakusho", "gyomin", "kokujin", "genin", "shugo"].includes(st) && KUNI[s.birthRegion]) {
    const pool = st === "gyomin" ? KUNI[s.birthRegion].filter(k => !["山城", "大和", "上野"].includes(k.n)) : KUNI[s.birthRegion];
    s.birthKuni = pick(pool);
  }
  s.shuku = opt.shuku || 0;
  s.nm = opt.nm || makeName(st, sex, year, s.region, { tier: tier && tier.id, ord: Math.floor(R() * 3) });
  if (tier) {
    s.tier = tier;
    s.wealth *= tier.wMul;
    s.en = clamp(s.en + tier.en, 0, 100);
    Object.assign(s.flags, tier.flags);
  }
  s.kin = makeKin(s);
  // 公家・皇族・守護の子は乳母に育てられる
  if (def.noble || (st === "shugo" && tier && tier.id === "shugo")) {
    const msex = R() < 0.5 ? "m" : "f";
    s.menoto = { childNm: adultNm("kokujin", msex, year, "kyo", { ord: 0 }), childSex: msex, alive: true };
  }
  s.logs.push({ age: 0, year, t: birthText(s) + (s.tier ? "暮らし向きは「" + s.tier.label + "」。" : "") + "名は「" + myName(s) + "」。" + kinIntro(s), k: "birth", src: s.tier && s.tier.src });
  if (opt.guardChild) { s.guardChild = true; s.logs.push({ age: 0, year, t: GUARD_NOTE, k: "n", src: "Farris の推計（古代の戸籍から。室町時代の子どもの死亡率を示す確かな数字は得られていない）" }); }
  return s;
}
function kinIntro(s) {
  if (!s.kin) return "";
  const f = s.kin.find(k => k.rel === "父"), m = s.kin.find(k => k.rel === "母");
  const g = s.kin.filter(k => k.side);
  return "父は" + (kinName(f) ? "「" + kinName(f) + "」（数え" + (f.age + 1) + "）" : "数え" + (f.age + 1)) + "、母は" + (kinName(m) ? "「" + kinName(m) + "」（数え" + (m.age + 1) + "）" : "数え" + (m.age + 1)) + "。" + (g.length ? g.map(x => x.side + "の" + x.rel).join("・") + "も健在です。" : "祖父母は、もういません。");
}
function placeText(s) { const k = s.birthKuni; return REGION[s.region] + (k && s.region === s.birthRegion && s.region !== "kyo" ? "の" + k.n : ""); }
function birthText(s) {
  return warekiFull(s.year) + "（" + s.year + "年）、" + placeText(s) + "にて、" + STATUS[s.st].birth[s.sex === "m" ? 0 : 1] + "として生まれる。";
}
function birthLabel(s) { return STATUS[s.birthStatus].birth[s.sex === "m" ? 0 : 1]; }
function isNoble(s) { return s.st === "kouzoku" || s.st === "kuge"; }
function isOfficial(s) { return (s.st === "kouzoku" || s.st === "kuge") && s.sex === "m" && s.flags.genpuku; }
function isRural(s) { return ["hyakusho", "gyomin", "kokujin", "furo", "bashaku"].includes(s.st) || (s.st === "genin" && s.region !== "kyo"); }
function isCommoner(s) { return ["hyakusho", "gyomin", "machishu", "bashaku", "furo", "geino"].includes(s.st); }
function curLabel(s) {
  if (s.st === "so") { const i = monkInfo(s); return i.name + (s.flags.monzeki && i.name !== "門跡" ? "（門跡）" : ""); }
  if (s.st === "kouzoku") return s.sex === "m" ? (s.flags.shinnoSenge ? HON[s.flags.hon || 0] + "の親王" : "皇子") : (s.flags.naishinno ? (s.flags.hon ? HON[s.flags.hon] + "の" : "") + "内親王" : "皇女");
  if (isOfficial(s)) return kugeName(s);
  if (s.flags.nyobo && s.st === "kuge") return (riseInfo2(s) || { name: "女房" }).name;
  if (s.sex === "f" && (isBuke(s) || s.st === "kuge") && s.age >= 15) return wifeInfo(s).name;
  if (s.st === "kokujin" && s.flags.rodo) return "国人の若党";
  if (isBushiMan(s) && s.age >= 15) return bushiName(s) + (s.flags.katoku ? "（惣領）" : "") + (s.flags.hokoshu ? "（奉公衆）" : "");
  if (s.st === "ashigaru") return s.flags.ashiTaisho ? "足軽大将" : "足軽";
  if (s.st === "hyakusho" && s.flags.otona && tierId(s) !== "otona") return "百姓（おとな）" + (s.flags.monto ? "（一向宗の門徒）" : "");
  if (s.st === "machishu" && (s.flags.shop || s.flags.gachi || s.flags.doso)) return "町衆（" + (tierShort(s) && !s.flags.doso && !jobOf(s) ? tierShort(s) + "・" : "") + riseInfo2(s).name + "）";
  if (s.st === "shugo" && s.sex === "m" && s.age >= 15) { const n = riseInfo2(s).name; return n + (s.flags.katoku && !/当主|一門/.test(n) ? "（当主）" : "") + (s.flags.hokoshu ? "（奉公衆）" : ""); }
  if (s.st === "shugo") return (s.flags.sengoku ? "戦国大名" : (tierId(s) === "shugodai" || s.flags.gekokujo === "fail" ? "守護代" : "守護")) + (s.flags.katoku ? "（当主）" : "");
  if (s.st === "bashaku" && (s.flags.toiya || s.flags.uma2)) return "馬借（" + (s.flags.toiya ? "問屋" : "馬持ち") + "）";
  if (s.st === "gyomin" && (s.flags.keigo || s.flags.bigboat)) return "漁民（" + (s.flags.keigo ? "警固衆" : "舟持ち") + "）";
  if (s.st === "geino" && (s.flags.kuse || s.flags.gz || s.flags.niwashi || s.flags.yujoya || s.flags.doboshu)) return "芸能民（" + riseInfo2(s).name + "）";
  if (s.flags.monto && ["hyakusho", "gyomin", "bashaku", "furo"].includes(s.st)) return STATUS[s.st].name + "（一向宗の門徒）";
  return STATUS[s.st].name + (tierShort(s) ? "（" + tierShort(s) + "）" : "");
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
function sc(s) { if (s.st === "kokujin" && s.flags.rodo) return 2; if (s.st === "kokujin" && tierId(s) === "jizamurai") return 3.5; return STATUS[s.st].sc || 1; }
function fmtW(w) {
  const a = Math.abs(w);
  const v = a >= 100 ? Math.round(a) : (a >= 10 ? a.toFixed(0) : a.toFixed(1));
  return (w < 0 ? "−" : "") + v;
}

/* ---------------- 過ごし方（いつでも変えられる） ---------------- */
// 手柄を求める過ごし方（侍・足軽）：小競り合いが増え、武功を得やすいが危ない
const TEGARA = { id: "b_tegara", label: "手柄を求めて、戦のたびに前に出る", desc: "武功↑↑ 小競り合いが増える 命の危険", eff: { ko: 0.4, en: 0.5, risk: 0.008, riskC: "先駆けして討たれて", riskD: "一番に駆け入った者は、一番に狙われました。" } };
const MARRY_PLAN = (m) => ({ id: "p_en", label: m ? "嫁取りの話を探す" : "縁談を待つ", desc: "縁↑ 結婚↑", eff: { en: 2, marry: 0.25 } });
function plansFor(s) {
  const a = s.age, m = s.sex === "m", tid = tierId(s);
  if (s.st === "genin") {
    const mt = geninMaster(s);
    const o = [
      { id: "g_serve", label: "主人に尽くす", desc: "縁↑ まれに解き放たれることも", eff: { en: 2, hp: -0.5, free: 0.03 } },
      { id: "g_work", label: "黙々と働く", desc: "体↓ 何も起きない", eff: { hp: -1 } },
      { id: "g_run", label: "こっそり逃げる準備をする", desc: "逃げる機会が来るかも 見つかると危険", eff: { escape: 0.25, risk: 0.006, riskC: "逃げそこねて", riskD: "連れ戻され、ひどく打たれました。" } }
    ];
    if (a >= 15 && mt === "jizamurai" && m) o.push({ id: "g_uma", label: "主人の馬を引き、戦について行く", desc: "体↑ 縁↑ 主人の戦に巻き込まれる", eff: { hp: 0.5, en: 1, uma: 1 } });
    if (a >= 15 && mt === "kuge") o.push({ id: "g_tsukai", label: "主人の使い走りで京を駆け回る", desc: "縁↑ 才↑", eff: { en: 1.2, sai: 1, hp: -0.3 } });
    if (a >= 12 && mt === "tera") o.push({ id: "g_kyo", label: "僧の読む経を聞き覚える", desc: "徳↑ 才↑", eff: { toku: 1.5, sai: 1, hp: -0.3 } });
    return o;
  }
  if (a < 15) {
    if (isNoble(s)) return [
      { id: "c_kanseki", label: "漢籍と『庭訓往来』で手習いをする", desc: "才↑↑", eff: { sai: 3.5, hp: -0.3 } },
      { id: "c_waka", label: "和歌と蹴鞠を習う", desc: "才↑ 縁↑", eff: { sai: 2, en: 2 } },
      { id: "c_play", label: "遊びに明け暮れる", desc: "体↑ 縁↑", eff: { hp: 1.5, en: 1 } }
    ];
    if (isBuke(s)) return [
      { id: "c_bu", label: "弓と馬の稽古をする", desc: "体↑ 縁↑", eff: { hp: 1.5, en: 1 } },
      { id: "c_kanseki", label: "寺に通って『庭訓往来』で手習いをする", desc: "才↑↑", eff: { sai: 3, hp: -0.2 } },
      { id: "c_play", label: "野山を駆け回る", desc: "体↑ 川や崖が危ない", eff: { hp: 1.8, risk: 0.003, riskC: "溺死", riskD: "夏の川遊びでした。" } }
    ];
    return [
      { id: "c_help", label: "親の仕事を手伝う", desc: "財↑ 体↓", eff: { inc: 0.12, hp: -0.3 } },
      { id: "c_run", label: "野山を走り回る", desc: "体↑ 川や崖が危ない", eff: { hp: 1.8, risk: 0.004, riskC: "溺死", riskD: "夏の川遊びでした。" } },
      { id: "c_tera", label: "寺で読み書きを習う", desc: "才↑ 徳↑", eff: { sai: 2.5, toku: 1, inc: -0.05 } }
    ];
  }
  if (s.st === "so") {
    const sect = s.flags.sect, zenish = sect === "zen" || sect === "rinka";
    const o = [
      { id: "s_zazen", label: zenish ? "坐禅と修行に打ち込む" : "経を読み、修行に打ち込む", desc: "徳↑↑ 体↓", eff: { toku: 4, hp: -0.8 } },
      { id: "s_kitou", label: "祈祷と葬式で稼ぐ", desc: "財↑ 縁↑", eff: { inc: 0.6, en: 2, toku: 0.5 } },
      { id: "s_nen", label: "静かに念仏を唱える", desc: "徳↑ 体→", eff: { toku: 2.5 } },
      { id: "s_kanjin", label: "堂の修理のために勧進して回る", desc: "縁↑ 体↓", eff: { en: 2.5, toku: 1, hp: -0.6, inc: 0.1 } }
    ];
    if (m && !s.flags.shido && sect === "zen") o.push({ id: "s_gozan", label: "漢詩文を学ぶ（五山の学問）", desc: "才↑↑ 縁↑ 出世↑", eff: { sai: 3, en: 1, promo: 0.02 } });
    if (m && (sect === "mitsu" || s.flags.monzeki)) o.push({ id: "s_shugaku", label: "経論を学び、論義に備える", desc: "才↑↑ 縁↑ 出世↑", eff: { sai: 3, en: 0.8 } });
    if (m && sect === "ikko") {
      o.push({ id: "s_ofumi", label: s.year >= 1471 ? "蓮如の『御文』を読み聞かせ、門徒を集める" : "道場で念仏を勧め、門徒を集める", desc: "縁↑↑ 門徒↑", eff: { en: 2.5, toku: 1 } });
      if ((s.flags.mlv || 0) >= 1) o.push({ id: "s_kou", label: "講を開き、門徒の寄り合いをまとめる", desc: "縁↑↑ 財↑", eff: { en: 3, inc: 0.2 } });
      if (!s.married && a < 40) o.push(MARRY_PLAN(true));
    }
    if (m && sect === "hokke") o.push({ id: "s_tsuji", label: "辻に立って題目を唱え、他宗を論破する", desc: "縁↑ 檀那↑ 恨みも買う", eff: { en: 1.5, toku: 1, risk: 0.003, riskC: "辻説法の争いで", riskD: "論破した相手の門徒が、夜道で待っていました。" } });
    if (m && sect === "ji") o.push({ id: "s_fusan", label: "念仏札を配って歩く（賦算）", desc: "徳↑ 縁↑ 道中が危ない", eff: { toku: 2, en: 1.5, risk: 0.004, riskC: "遊行の旅の途中の行き倒れ", riskD: "次の道場まで、あと一里でした。" } });
    if (!m) o.push({ id: "s_bodai", label: "亡き人の菩提を弔う", desc: "徳↑↑", eff: { toku: 3 } });
    if (m && s.flags.shido) o.push({ id: "s_tabi", label: "諸国を回って念仏を勧める", desc: "縁↑ 徳↑ 道中が危ない", eff: { en: 1.5, toku: 2, risk: 0.004, riskC: "旅の途中の行き倒れ", riskD: "次の村まで、あと一里でした。" } });
    if (m && (s.region === "kinai" || s.region === "kyo") && !s.flags.shido && sect === "mitsu") o.push({ id: "s_gouso", label: "山門の強訴に加わる", desc: "縁↑ 徳↓ 危険", eff: { en: 3, toku: -2, risk: 0.012, riskC: "強訴の乱闘", riskD: "神輿を担いで京へ押しかけ、そのまま戻りませんでした。" } });
    return o;
  }
  if (s.st === "furo") return [
    { id: "f_hiyatoi", label: "日雇いで食いつなぐ", desc: "財↑ 体↓", eff: { inc: 0.3, hp: -0.8 } },
    { id: "f_hijiri", label: "聖のなりをして托鉢する", desc: "徳↑ 財↓", eff: { toku: 2, inc: -0.2 } },
    { id: "f_tou", label: "盗賊の仲間に入る", desc: "財↑↑ 徳↓↓ とても危険", eff: { inc: 1.2, toku: -4, risk: 0.04, riskC: "盗みの現場で討たれて", riskD: "村の者に囲まれました。村には自検断があります。" } }
  ];
  if (s.st === "ashigaru") {
    const o = [
      { id: "a_ranbo", label: "戦のたびに乱妨取りで稼ぐ", desc: "財が大きく増えたり減ったり 徳↓", eff: { gamble: 1, toku: -1.5, risk: 0.006, riskC: "乱妨取りの最中に", riskD: "荷を背負いすぎて、逃げ遅れました。" } },
      { id: "a_iki", label: "危ない陣は避け、生き延びることを考える", desc: "戦では死ににくい 財↓", eff: { war: -0.4, inc: -0.2 } },
      { id: "a_kumi", label: "足軽仲間と組んで夜討ちに出る", desc: "財↑ 縁↑ 危険", eff: { inc: 0.4, en: 1.5, risk: 0.01, riskC: "夜討ちで討たれて", riskD: "暗がりでは、敵も味方も同じ顔でした。" } },
      TEGARA
    ];
    if (s.flags.ashiTaisho) o.push({ id: "a_taisho", label: "配下の足軽を率いて、雇い主から銭を引き出す", desc: "財↑↑ 縁↑ 武功↑ 危険", eff: { inc: 0.6, en: 1, ko: 0.2, risk: 0.012, riskC: "足軽大将として討たれて", riskD: "稲荷山の骨皮道賢も、名が知れてからは早かった。" } });
    return o;
  }
  if (s.st === "kokujin") {
    if (s.flags.rodo) return [
      { id: "b_bu", label: "弓と馬の腕を磨く", desc: "体↑ 縁↑ 戦では強い", eff: { hp: 1, en: 1.5, war: -0.4 } },
      { id: "r_serve", label: "主人のそばを離れず尽くす", desc: "縁↑↑", eff: { en: 2.5 } },
      { id: "p_mid", label: "ほどほどに務める", desc: "変化なし", eff: {} },
      TEGARA
    ];
    if (!m) {
      const o = [
        { id: "bf_ie", label: "家の切り盛りをする", desc: "財↑ 縁↑", eff: { inc: 0.15, en: 1 } },
        { id: "bf_waka", label: "和歌と物語に親しむ", desc: "才↑↑", eff: { sai: 3 } },
        { id: "bf_bud", label: "仏道に励む", desc: "徳↑↑", eff: { toku: 3.5 } }
      ];
      womanPlans(s, o);
      if (!s.married && a < 30) o.push(MARRY_PLAN(false));
      return o;
    }
    const o = [
      { id: "b_bu", label: "弓と馬の腕を磨く", desc: "体↑ 縁↑ 戦では強い", eff: { hp: 1, en: 1.5, war: -0.4 } },
      { id: "b_ryo", label: "所領の経営に力を入れる", desc: "財↑", eff: { inc: 0.35 } },
      { id: "b_ikki", label: "近隣の国人と寄り合い、一揆の約束を結ぶ", desc: "縁↑↑", eff: { en: 3 } },
      { id: "b_hikan", label: "守護に出仕して、被官としての務めを果たす", desc: "縁↑ 財↓ 戦に駆り出されやすい", eff: { en: 2, inc: -0.15, hikan: 1 } },
      { id: "b_renga", label: "連歌の会に顔を出す", desc: "才↑ 縁↑ 財↓", eff: { sai: 1.5, en: 1.5, inc: -0.1 } }
    ];
    if (tid === "jizamurai" && !s.flags.lord) o.push({ id: "j_ta", label: "自分でも田を耕す", desc: "財↑ 体↓", eff: { inc: 0.3, hp: -0.6 } });
    if (a < 50) o.push(TEGARA);
    if (s.flags.shiro) o.push({ id: "b_jo", label: "城館の普請と、被官の調練に励む", desc: "戦で死ににくい 武功↑ 財↓", eff: { war: -0.4, ko: 0.25, inc: -0.1 } });
    if (s.flags.jushin) o.push({ id: "b_yoriko", label: "寄子の地侍たちの面倒を見る", desc: "縁↑↑ 財↓ 武功↑", eff: { en: 3, inc: -0.15, ko: 0.15 } });
    if (!s.married && a < 35) o.push(MARRY_PLAN(true));
    return o;
  }
  if (s.st === "shugo") {
    if (!m) {
      const o = [
        { id: "bf_ie", label: "奥向きを取り仕切る", desc: "財↑ 縁↑", eff: { inc: 0.15, en: 1.5 } },
        { id: "bf_waka", label: "和歌と連歌、源氏物語に親しむ", desc: "才↑↑", eff: { sai: 3 } },
        { id: "bf_bud", label: "仏道に励む", desc: "徳↑↑", eff: { toku: 3.5 } }
      ];
      womanPlans(s, o);
      if (!s.married && a < 30) o.push(MARRY_PLAN(false));
      return o;
    }
    const dai = tid === "shugodai" && !s.flags.sengoku;
    const o = dai ? [
      { id: "sd_ryo", label: "守護に代わって領国を治める", desc: "財↑ 縁↑", eff: { inc: 0.3, en: 1 } },
      { id: "sd_kokujin", label: "国人たちを手なずける", desc: "縁↑↑ 財↓", eff: { en: 3, inc: -0.15, kokujinEn: 1 } },
      { id: "sd_kyo", label: "京の主家に、こまめに年貢と贈り物を届ける", desc: "主家の覚え↑ 財↓", eff: { en: 1.5, inc: -0.25, loyal: 1 } }
    ] : [
      { id: "sg_kyo", label: "京にとどまり、幕府に出仕する", desc: "縁↑↑ 財↓", eff: { en: 3, inc: -0.2 } },
      { id: "sg_ryo", label: "領国に下り、国人たちを抑える", desc: "財↑ 体↓", eff: { inc: 0.35, hp: -0.3 } },
      { id: "sg_bunka", label: "連歌と猿楽と茶の湯の会を催す", desc: "才↑ 縁↑ 財↓↓", eff: { sai: 2, en: 2, inc: -0.35 } }
    ];
    o.push({ id: "b_bu", label: "弓と馬の腕を磨く", desc: "体↑ 戦では強い", eff: { hp: 1, en: 0.5, war: -0.4 } });
    if (s.flags.shoban) o.push({ id: "sg_shoban", label: "将軍の宴や他家訪問に相伴する", desc: "縁↑↑ 財↓", eff: { en: 3.5, inc: -0.25 } });
    if (s.flags.sengoku || (s.year >= 1500 && s.flags.katoku)) o.push({ id: "sg_bunkoku", label: "領国の掟（分国法）を定め、家臣を束ねる", desc: "縁↑ 財↑ 才↑", eff: { en: 1.5, inc: 0.2, sai: 1 } });
    if (!s.married && a < 35) o.push(MARRY_PLAN(true));
    return o;
  }
  if (isNoble(s)) {
    if (m) {
      if (s.st === "kouzoku") {
        const ko = [
          { id: "ko_gishiki", label: "宮中の儀式に連なる", desc: "縁↑", eff: { en: 1.5 } },
          { id: "ko_waka", label: "和歌と管弦に明け暮れる", desc: "才↑↑ 縁↑", eff: { sai: 2.5, en: 1 } },
          { id: "n_bud", label: "仏道に心を寄せる", desc: "徳↑↑", eff: { toku: 3 } }
        ];
        if (s.flags.shikibu) ko.push({ id: "ko_shikibu", label: "式部卿として儀式に連なる", desc: "縁↑ 才↑", eff: { en: 1.5, sai: 1 } });
        return ko;
      }
      const o = [
        { id: "n_work", label: "朝廷に出仕し、儀式を務める", desc: "出世↑ 縁↑", eff: { en: 1.2, promo: 0.06 } },
        { id: "k_kagaku", label: "家の道（和歌・有職故実）を磨く", desc: "才↑↑ 出世↑", eff: { sai: 3, promo: 0.02 } },
        { id: "k_nikki", label: "日記をつけ、先例を書き写す", desc: "才↑ 縁↑", eff: { sai: 2, en: 1 } },
        { id: "k_buke", label: "大名の屋敷に出入りし、和歌や古典を教えて謝礼をもらう", desc: "財↑ 縁↑ 出世↓", eff: { inc: 0.4, en: 1, promo: -0.03 } },
        { id: "k_geko", label: "家領の荘園に下り、年貢を取り立てる", desc: "財↑↑ 体↓ 道中が危ない", eff: { inc: 0.6, hp: -0.4, risk: 0.004, riskC: "家領へ下る道中で", riskD: "関所の先で、待ち伏せに遭いました。" } }
      ];
      if ((s.flags.kg || 0) >= 3) o.push({ id: "k_kugyo", label: "公卿として朝廷の儀式を差配する", desc: "縁↑↑ 出仕の功↑", eff: { en: 2.5 } });
      if (s.flags.denju) o.push({ id: "k_denju", label: "家の道を弟子に伝授する", desc: "財↑ 縁↑", eff: { inc: 0.35, en: 1.5 } });
      if (a >= 45) o.push({ id: "n_bud", label: "仏道に心を寄せる", desc: "徳↑↑", eff: { toku: 3, promo: -0.03 } });
      if (!s.married && a < 35) o.push(MARRY_PLAN(true));
      return o;
    }
    const of = [];
    if (s.st === "kuge") of.push({ id: "nf_nyobo", label: "内裏に女房として仕える", desc: "縁↑↑ 才↑ 財↑", eff: { en: 3, sai: 1.5, inc: 0.15, nyobo: 1 } });
    of.push({ id: "nf_mono", label: "『源氏物語』を読みふける", desc: "才↑↑", eff: { sai: 3 } });
    of.push({ id: "nf_waka", label: "和歌と連歌に励む", desc: "才↑ 縁↑", eff: { sai: 1.5, en: 1.5 } });
    if (!s.married && s.st !== "kouzoku" && a < 30) of.push(MARRY_PLAN(false));
    of.push({ id: "nf_bud", label: "仏道に励む", desc: "徳↑↑", eff: { toku: 3.5 } });
    if (s.flags.oyudono) of.push({ id: "nf_nikki", label: "御湯殿の上の日記の当番を務める", desc: "才↑ 縁↑", eff: { sai: 2, en: 1 } });
    if (s.st === "kuge" && s.married) of.push({ id: "bf_ie", label: "家の切り盛りをする", desc: "財↑ 縁↑", eff: { inc: 0.15, en: 1 } });
    if (s.st === "kuge") womanPlans(s, of);
    return of;
  }
  if (s.st === "geino") {
    const o = [];
    const g = gkind(s);
    if (g === "sarugaku" && !m) o.push({ id: "q_ishou", label: "一座の装束を縫い繕う", desc: "財↑ 才↑", eff: { inc: 0.2, sai: 1.5 } });
    else if (g === "kawara" && !m) o.push({ id: "q_kawa", label: "皮をなめし、草履を編む", desc: "財↑ 体↓", eff: { inc: 0.35, hp: -0.6 } });
    else if (g === "sarugaku") { o.push({ id: "q_gei", label: "芸を磨く", desc: "才↑↑ 名が上がれば貴人に召されることも", eff: { sai: 3, hp: -0.2 } }); o.push({ id: "q_kanjin", label: "勧進猿楽の舞台に立つ", desc: "財↑ 縁↑", eff: { inc: 0.35, en: 1.5 } }); }
    else if (g === "kawara") { o.push({ id: "q_kawa", label: "皮をなめし、井戸を掘る", desc: "財↑ 体↓", eff: { inc: 0.4, hp: -0.8 } }); o.push({ id: "q_niwa", label: "庭づくりの手伝いに出る", desc: "才↑↑ 縁↑", eff: { sai: 2.5, en: 1, niwa: 1 } }); }
    else if (g === "shomonji") { o.push({ id: "q_manzai", label: "千秋万歳を舞って家々を回る", desc: "財↑ 縁↑", eff: { inc: 0.3, en: 1.5 } }); o.push({ id: "q_koyomi", label: "暦を配り、占いをする", desc: "才↑ 財↑", eff: { sai: 1.5, inc: 0.15 } }); }
    else { o.push({ id: "q_utage", label: m ? "遊女屋の客引きをする" : "客を取る", desc: "財↑↑ 体↓ 徳↓", eff: { inc: 0.5, hp: -0.8, toku: -0.5 } }); o.push({ id: "q_uta", label: "小歌と舞を磨く", desc: "才↑↑", eff: { sai: 3 } }); }
    o.push({ id: "q_tabi", label: "地方を回って稼ぐ", desc: "財↑ 縁↑ 体↓ 道中が危ない", eff: { inc: 0.35, en: 1.5, hp: -0.6, risk: 0.004, riskC: "旅の途中の行き倒れ", riskD: "次の宿まで、あと一里でした。" } });
    o.push({ id: "q_ketsuen", label: "寺に参って仏と縁を結ぶ", desc: "徳↑↑ 財↓", eff: { toku: 3, inc: -0.15 } });
    if (!m || g === "shomonji") o.push({ id: "q_kusemai", label: "曲舞を習い、舞う", desc: "才↑ 縁↑", eff: { sai: 2, en: 1.5 } });
    if (m && (s.flags.gz || 0) >= 2 && !s.flags.gzNo) o.push({ id: "q_za", label: "座を率いて興行する", desc: "財↑↑ 縁↑", eff: { inc: 0.5, en: 2 } });
    if (m && s.flags.niwaTop) o.push({ id: "q_teien", label: "寺や武家の庭を任される", desc: "財↑↑ 才↑", eff: { inc: 0.5, sai: 1 } });
    if (!s.married && a < 32) o.push(MARRY_PLAN(m));
    return o;
  }
  // 百姓・漁民・町衆・馬借
  const o = [
    { id: "p_hard", label: "ひたすら働く", desc: "財↑↑ 体↓", eff: { inc: 0.4, hp: -1.4 } },
    { id: "p_mid", label: "ほどほどに働く", desc: "変化なし", eff: {} },
    { id: "p_tera", label: "寺や道場に通い、念仏を唱える", desc: "徳↑↑ 財↓", eff: { toku: 3, inc: -0.15 } }
  ];
  if (!s.married && a < 35) o.push(MARRY_PLAN(m));
  if (s.st === "gyomin" && !m) o[0] = { id: "p_iso", label: "浜や磯で貝や海藻をとる", desc: "財↑ 体↓", eff: { inc: 0.4, hp: -0.8 } };
  if (s.st === "gyomin" && m) o[0] = { id: "p_sea", label: "遠くの漁場まで舟を出す", desc: "財↑↑ 海が危ない", eff: { inc: 0.6, risk: 0.012, riskC: "海難", riskD: "その日の海は、朝だけ穏やかでした。" } };
  if (s.st === "gyomin" && a < 60) o.push({ id: "p_umi", label: "年寄りの漁師に、潮と魚の読み方を習う", desc: "才↑↑ 才が伸びるほど嵐に遭いにくく稼ぎ↑", eff: { sai: 2.6 } });
  if (s.st === "gyomin") o.push({ id: "p_shio", label: "浜で塩を焼いて売る", desc: "財↑ 体↓", eff: { inc: 0.3, hp: -0.6 } });
  if (s.st === "gyomin" && s.flags.keigo) o.push({ id: "p_keigo", label: "警固料を取って、通る船を守る", desc: "財↑↑ 徳↓ 海の争い", eff: { inc: 0.6, toku: -0.5, risk: 0.006, riskC: "海の争いで", riskD: "警固料を払わない船にも、弓を持った者が乗っていました。" } });
  if (s.st === "bashaku") {
    o[0] = { id: "p_hakobi", label: "毎日、荷を運び続ける", desc: "財↑↑ 体↓↓", eff: { inc: 0.45, hp: -1.4 } };
    o.push({ id: "p_toiya", label: "問屋に取り入り、よい荷を回してもらう", desc: "縁↑ 財↑", eff: { en: 1.5, inc: 0.15 } });
    o.push({ id: "p_nakama", label: "馬借仲間の寄り合いに出る", desc: "縁↑↑ 一揆に誘われやすい", eff: { en: 2.5 } });
    if (tid === "toiya" || s.flags.toiya) o.push({ id: "p_toiya2", label: "荷を預かり、銭を貸す", desc: "財↑↑ 縁↓ 徳↓", eff: { inc: 0.45, en: -0.3, toku: -0.5 } });
  }
  if (s.st === "machishu") {
    o[1] = { id: "p_ichi", label: "市で商いをする", desc: "財が大きく増えたり減ったり", eff: { gamble: 1 } };
    o.push({ id: "p_shoku", label: "職人の腕を磨く", desc: "才↑↑ 体↓ 才が伸びるほど稼ぎ↑", eff: { sai: 2.6, inc: 0.1, hp: -0.4 } });
    o.push({ id: "p_cho", label: "町の寄り合いに出て、町の用を務める", desc: "縁↑↑", eff: { en: 2.5 } });
    if (s.flags.egoshu || s.flags.godo) o.push({ id: "m_egou", label: s.flags.godo ? "大商人の合議に出る" : "会合衆の評定に出る", desc: "縁↑↑ 才↑", eff: { en: 2.5, sai: 1 } });
    if (tid === "doso" || s.flags.doso) o.push({ id: "m_kashi", label: "銭を貸して利を取る", desc: "財↑↑ 縁↓ 徳↓ 一揆に狙われる", eff: { inc: 0.5, en: -0.5, toku: -0.8, kashi: 1 } });
    if (tid === "sakai" || tid === "hakata") o.push({ id: "m_fune", label: "海の向こうへ行く船の荷に出資する", desc: "財が大きく増えたり減ったり", eff: { gamble: 1, inc: 0.2 } });
  }
  if (s.st === "hyakusho") {
    if (tid === "otona" || s.flags.otona) {
      o.push({ id: "f_yoriai", label: "寄合をまとめ、村の争いを収める", desc: "縁↑↑", eff: { en: 2.5 } });
      o.push({ id: "f_kashi", label: "近隣に米や銭を貸して利を取る", desc: "財↑ 縁↓ 徳↓", eff: { inc: 0.3, en: -0.5, toku: -0.5 } });
    }
    if (tid === "poor" || tid === "sakunin") {
      o.push({ id: "f_yatoi", label: "よその田を手伝って食いつなぐ", desc: "財↑ 体↓", eff: { inc: 0.15, hp: -0.8 } });
      o.push({ id: "f_takigi", label: "山で薪をとって市で売る", desc: "財↑ 山は危ない", eff: { inc: 0.12, hp: -0.3, risk: 0.003, riskC: "山で足を滑らせて", riskD: "薪の重さで、踏ん張りがききませんでした。" } });
    }
    if (a < 60) o.push({ id: "p_kufu", label: "田の作り方を工夫する（裏作の麦・用水）", desc: "才↑↑ 体↓ 才が伸びるほど稼ぎ↑", eff: { sai: 2.6, hp: -0.3 } });
    if (m && a < 40 && s.year >= 1450) o.push({ id: "p_bu", label: "刀と槍を手に、村の守りに加わる", desc: "体↑ 縁↑ 戦に巻き込まれやすい", eff: { hp: 0.8, en: 1.5, bu: 1 } });
  }
  return o;
}
const PLAN_SHORT = {
  g_serve: "主人に尽くす", g_work: "黙々と働く", g_run: "逃げる準備", g_uma: "馬引き", g_tsukai: "使い走り", g_kyo: "経を聞き覚える",
  c_kanseki: "手習い", c_waka: "和歌と蹴鞠", c_play: "遊び", c_bu: "弓馬の稽古", c_help: "親の手伝い", c_run: "野山で遊ぶ", c_tera: "寺で読み書き",
  s_zazen: "修行", s_shugaku: "論義に備える", s_ofumi: "門徒を集める", s_kou: "講を開く", s_tsuji: "辻説法", s_fusan: "賦算",
  k_kugyo: "公卿の務め", k_denju: "家の道の伝授", nf_nikki: "日記の当番", ko_shikibu: "式部卿", sg_shoban: "相伴", bf_en: "縁組の取り持ち", bf_inban: "印判で家を守る",
  q_kusemai: "曲舞", q_za: "座の興行", q_teien: "庭を任される", p_toiya2: "問屋の商い", p_keigo: "警固料", m_egou: "町の評定", s_kitou: "祈祷と葬式", s_nen: "念仏", s_kanjin: "勧進", s_gozan: "五山の学問", s_bodai: "菩提を弔う", s_tabi: "念仏を勧める", s_gouso: "強訴",
  f_hiyatoi: "日雇い", f_hijiri: "托鉢", f_tou: "盗賊",
  a_ranbo: "乱妨取り", a_iki: "生き延びる", a_kumi: "夜討ち", a_taisho: "足軽を率いる", b_tegara: "手柄を求める", b_jo: "城の普請", b_yoriko: "寄子の面倒",
  b_bu: "弓馬の腕", r_serve: "主人に尽くす", b_ryo: "所領の経営", b_ikki: "国人一揆", b_hikan: "守護に出仕", b_renga: "連歌の会", j_ta: "田も耕す",
  bf_ie: "家の切り盛り", bf_waka: "和歌と物語", bf_bud: "仏道",
  sd_ryo: "領国を治める", sd_kokujin: "国人を手なずける", sd_kyo: "主家に贈り物", sg_kyo: "在京して出仕", sg_ryo: "領国に下る", sg_bunka: "連歌・猿楽・茶", sg_bunkoku: "分国法",
  ko_gishiki: "宮中の儀式", ko_waka: "和歌と管弦", n_bud: "仏道", n_work: "朝廷に出仕", k_kagaku: "家の道", k_nikki: "日記と先例", k_buke: "大名に教える", k_geko: "家領に下る",
  nf_nyobo: "女房勤め", nf_mono: "源氏物語", nf_waka: "和歌と連歌", nf_bud: "仏道",
  q_gei: "芸を磨く", q_kanjin: "勧進猿楽", q_kawa: "皮と井戸", q_niwa: "庭づくり", q_manzai: "千秋万歳", q_koyomi: "暦と占い", q_utage: "客商売", q_uta: "小歌と舞", q_tabi: "地方回り", q_ketsuen: "寺で結縁", q_ishou: "装束の繕い",
  p_hard: "ひたすら働く", p_mid: "ほどほどに働く", p_tera: "寺通い", p_iso: "磯の採集", p_sea: "遠くの漁場", p_umi: "海を習う", p_shio: "塩焼き",
  p_hakobi: "荷を運び続ける", p_toiya: "問屋に取り入る", p_nakama: "馬借の寄り合い", p_ichi: "市で商い", p_shoku: "職人の腕", p_cho: "町の寄り合い", m_kashi: "銭貸し", m_fune: "船に出資",
  f_yoriai: "寄合をまとめる", f_kashi: "米や銭を貸す", f_yatoi: "よその田の手伝い", f_takigi: "薪を売る", p_kufu: "田の工夫", p_bu: "村の守り"
};
function planShort(p, s) {
  if (p.id === "p_en") return s.sex === "m" ? "嫁取り" : "縁談を待つ";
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
  const k = sc(s), W = s.wealth, o = [], tid = tierId(s);
  const upper = isNoble(s) || isBuke(s);
  const opt = (label, desc, cost, fn, kk) => o.push({ label, desc: desc + (cost > 0 ? "（財 " + fmtW(cost) + "）" : ""), cost, k: kk, disabled: cost > 0 && W < cost, reason: "財が足りない", apply: (st) => { st.wealth -= cost; return fn(st); } });
  opt("蓄えておく", "何もしない", 0, () => ["財を蓄えておくことにしました。"]);
  opt("寺社に寄進する", "徳↑↑", 2 * k, (st) => { adj(st, { toku: 9 }); return ["寺に寄進しました。功徳を積みました。住持の暮らしも少し良くなりました。" + kanjinNote()]; });
  if (upper || s.st === "machishu") {
    opt("明から渡った薬を買い求める", "体↑↑", 3 * k, (st) => { adj(st, { hp: 12 }); return ["遣明船で渡ってきた薬を買い求めました。中身はよく分かりませんが、高かったので効いた気がします。"]; });
  } else {
    opt("薬草を煎じて飲む", "体↑", 0.6, (st) => { adj(st, { hp: 5 }); return ["山で採れた薬草を煎じて飲みました。苦いので効いていると信じています。"]; });
  }
  opt("山伏に祈祷を頼む", "効果は運しだい", 1.2 * k, (st) => {
    if (R() < 0.5) { adj(st, { hp: 4 }); return ["山伏がほら貝を吹き、護摩を焚いて祈りました。なんとなく体が軽くなりました。"]; }
    return ["山伏がほら貝を吹き、護摩を焚いて祈りました。特に何も起きませんでした。山伏は満足そうでした。"];
  });
  if (s.st === "so") opt("法会を開いて人々にふるまう", "縁↑↑ 徳↑", 2 * k, (st) => { adj(st, { en: 8, toku: 2 }); return ["法会を開きました。集まった人の目当ては、主に読経のあとの食事でした。"]; });
  else if (upper) opt("連歌の会を催す", "縁↑↑ 才↑", 2 * k, (st) => { adj(st, { en: 8, sai: 1 }); return ["連歌の会を催しました。百句続けるうちに、誰が何を詠んだかは、だれも覚えていませんでした。"]; });
  else opt("酒と餅をふるまう", "縁↑↑", 2 * k, (st) => { adj(st, { en: 9 }); return ["近所に酒と餅をふるまいました。次に困ったとき、誰かが助けてくれるかもしれません。"]; });
  if (s.st === "hyakusho") {
    if (!s.flags.ox) opt("田を耕す牛を手に入れる", "以後ずっと財↑", 4, (st) => { st.flags.ox = 1; return ["牛を手に入れました。家族の中で一番大事に扱われています。牛の糞も、田の肥やしになります。"]; });
    if (!s.flags.tools) opt("鉄の鍬と鋤をそろえる", "以後ずっと財↑", 2, (st) => { st.flags.tools = 1; return ["鉄の鍬と鋤をそろえました。木の鍬とは、土の起き方がまるで違います。"]; });
    if (s.age >= 20 && !s.flags.otona && tid !== "otona" && W >= WS.otona) opt("名主職を買い取る", "村のおとなに 財↑", WS.otona, (st) => { riseTitle(st, "おとなに"); st.flags.otona = 1; st.flags.land = (st.flags.land || 0) + 1; adj(st, { en: 5 }); return ["隣の家から、田とその名主職を買い取りました。売券には「先祖相伝の地なれども、要用あるによって」と書いてありました。今日から、寄合の座る場所が少し前になります。"]; }, "rise");
  }
  if (["hyakusho", "kokujin"].includes(s.st) && s.age >= 18) opt("田を買い足す", "以後ずっと財↑ 買うほど値が上がる", Math.round((s.st === "kokujin" ? 3 : 5) * k * (1 + 0.5 * (s.flags.land || 0)) * 10) / 10, (st) => { st.flags.land = (st.flags.land || 0) + 1; return ["田を買い足しました。売券には、村のおとなが証人として名を連ねました。"]; });
  if (isBuke(s) && s.age >= 16) {
    if (!s.flags.goodHorse) opt("よい馬を買う", "戦で死ににくくなる", 4 * k, (st) => { st.flags.goodHorse = 1; adj(st, { en: 2 }); return ["よい馬を買い求めました。馬が逃げ足を決めることもあります。"]; });
    if (!s.flags.yashiki && s.sex === "m") opt("館に堀と土塁をめぐらす", "戦で死ににくくなる 財↓", 8 * k, (st) => { st.flags.yashiki = 1; adj(st, { en: 2 }); return ["館のまわりに堀を掘り、土塁を築きました。見た目は、ほとんど城です。"]; });
    if (s.year >= 1550 && !s.flags.teppo && s.sex === "m") opt("鉄砲を一挺買い求める", "戦で強くなる 財↓↓", 12 * k / (s.st === "shugo" ? 2 : 1), (st) => { st.flags.teppo = 1; adj(st, { en: 3 }); return ["鉄砲を一挺、買い求めました。種子島に伝わったという年から、" + kanjiNum(st.year - 1543) + "年。火薬の値段も、なかなかです。"]; });
  }
  if ((upper || tid === "doso" || tid === "sakai" || tid === "hakata") && W >= 10 * k && !s.flags.karamono) opt("唐物の茶入れを買い求める", "縁↑↑", 6 * k, (st) => { st.flags.karamono = 1; adj(st, { en: 7 }); return ["唐物の茶入れを買い求めました。高いものほど、使うのが怖くなります。唐物は、大名たちが大金を出して集める品です。"]; });
  // ---- 財が貯まったときの使い道 ----
  const nonPoor = !["genin", "furo", "ashigaru"].includes(s.st);
  if (nonPoor && s.st !== "so" && s.age >= 20 && (s.flags.houseY || -99) <= s.year - 15) opt(upper ? "屋敷を建て替える" : "家を建て替える", "体↑ 縁↑ 住まいが立派になる", 6 * k, (st) => { st.flags.houseY = st.year; st.flags.house = 1; adj(st, { hp: 3, en: 3 }); return [upper ? "屋敷を建て替え、客を迎える座敷を広くしました。" : "太い柱の家を建てました。近所の者が見物に来ました。"]; });
  if (nonPoor && W >= 15 * k) opt("仏像を造らせて寺に納める", "徳↑↑↑ 縁↑", 8 * k, (st) => { adj(st, { toku: 15, en: 3 }); return ["仏師に地蔵菩薩の像を造らせ、寺に納めました。台座の裏に、あなたの名が書き込まれました。" + kanjinNote()]; });
  if (s.st === "gyomin" && !s.flags.bigboat && tid !== "fune") opt("大きな舟を新調する", "以後ずっと財↑ 舟持ちになる", WS.fune, (st) => { st.flags.bigboat = 1; riseTitle(st, "舟持ちに"); return ["人を乗せて漁に出られる、大きな舟を新調しました。今日からあなたも舟持ちです。"]; }, "rise");
  if (s.st === "machishu" && s.age >= 20 && !s.flags.shop && tid !== "doso" && !s.flags.doso) opt("通りに面して店を構える", "以後ずっと財↑ 店持ちになる", WS.shop, (st) => { st.flags.shop = 1; riseTitle(st, "店を構える"); return ["通りに面して店を構えました。毎朝、同じ場所で同じ顔ぶれに会います。"]; }, "rise");
  if (s.st === "bashaku" && !s.flags.uma2 && tid !== "toiya" && !s.flags.toiya) opt(tid === "poor" ? "自分の馬を買う" : "馬をもう一頭買う", "以後ずっと財↑", WS.uma, (st) => { st.flags.uma2 = 1; riseTitle(st, "馬を持つ"); return ["馬を買いました。運べる荷が増えました。食べる飼い葉も増えました。"]; }, "rise");
  if (nonPoor && yearTags(s).has("famine") && W >= 3 * k) opt("飢えた人々に粥をふるまう", "徳↑↑ 縁↑↑", 3 * k, (st) => { adj(st, { toku: 10, en: 6 }); return ["門の前で、飢えた人々に粥をふるまいました。列は、日暮れまで途切れませんでした。"]; });
  // ---- 財を元手にする ----
  if (nonPoor && !isNoble(s) && W >= 4 * k) {
    const amt = Math.round(Math.min(W * 0.3, 15 * k) * 10) / 10;
    opt("近隣に銭を貸し付ける", "毎年それなりの利息 取りはぐれや恨み、徳政も", amt, (st) => {
      st.loans = (st.loans || 0) + amt; adj(st, { toku: -2 });
      return ["近隣の家々に銭を貸し付けました。借りた側は、徳政の噂を楽しみにしています。"];
    });
  }
  if (["machishu", "gyomin", "kokujin", "shugo", "kuge", "bashaku"].includes(s.st) && !(s.st === "kokujin" && s.flags.rodo) && !((s.st === "shugo" || s.st === "kuge") && s.sex === "f") && !((s.st === "shugo" || s.st === "kuge") && (s.year < 1401 || s.year > 1549)) && W >= 2 * k) {
    const t = {
      machishu: ["市で布と塩を仕入れて売る", "市での商いがうまくいきました。", "仕入れた品が売れ残りました。撰銭で、受け取った銭の半分が悪銭でした。"],
      gyomin: ["干物と塩を内陸の市へ運んで売る", "干物と塩が、山の村でよく売れました。", "運ぶ途中の関所で関銭を取られ、ほとんど残りませんでした。"],
      kokujin: ["馬を育てて売る", "育てた馬が、いい値で売れました。", "育てた馬が病で死にました。"],
      bashaku: ["自分で荷を仕入れて運び、売る", "運んだ米が、京で高く売れました。", "途中の関所で、関銭をいくつも取られました。"],
      shugo: ["遣明船に荷を積ませて出資する", "遣明船が戻り、出資した分が何倍にもなって返ってきました。", "遣明船の荷は、ほかの大名の船と争いになって戻りませんでした。"],
      kuge: ["遣明船の荷に出資する", "遣明船が戻り、出資が報われました。" + (s.year >= 1483 ? "甘露寺親長のように、遣明船に出資して勘合貿易の利を得る公家もいます。" : ""), "遣明船の荷は、思ったほど売れませんでした。"]
    }[s.st];
    const amt = 2 * k;
    opt(t[0], "1年後に増えるか減るか", amt, (st) => { st.flags.trade = { amt, ok: t[1], ng: t[2] }; return [t[0].replace(/する$/, "") + "ことにしました。結果は一年後です。"]; });
  }
  if (["hyakusho", "gyomin", "bashaku"].includes(s.st) && !(s.flags.guard > 0)) opt("代官に礼銭を届ける", "数年は取り立てが緩む", 1.2 * k, (st) => { st.flags.guard = 5; return ["代官の館に礼銭を届けました。しばらくは、取り立てに来る使いの顔つきが穏やかになるはずです。"]; });
  if (s.st === "kokujin" && s.sex === "m" && !s.flags.rodo && !(s.flags.guard > 0)) opt("守護に礼銭を贈る", "数年は段銭の取り立てが緩む", 2 * k, (st) => { st.flags.guard = 5; return ["守護の館に礼銭と太刀を贈りました。段銭の取り立てが、しばらく緩むはずです。"]; });
  if (isOfficial(s) && s.st === "kuge" && !s.flags.kgNo && (s.flags.kg || 0) < kugeMax(s) && W >= 4 * k) opt("昇進を願い、武家に口添えを頼む", "出仕の功↑ 財↓", 4 * k, (st) => {
    if (R() < 0.6) return ["有力な武家に礼銭を贈って、昇進の口添えを頼みました。官位の世界も、いまは武家の顔色しだいです。" + gainRp(st, 6)];
    return ["礼銭は受け取られましたが、口添えは届きませんでした。"];
  });
  if ((s.st === "kuge" || s.st === "shugo") && s.sex === "m" && !s.flags.engumi && s.children.some(c => c.alive && c.sex === "f" && s.year - c.y >= 13 && !c.out)) {
    opt(s.st === "kuge" ? "娘を地方の大名に嫁がせる" : "娘を他家に嫁がせて縁を結ぶ", "縁↑↑ 財↑", 3 * k, (st) => {
      st.flags.engumi = 1; const d = st.children.find(c => c.alive && c.sex === "f" && st.year - c.y >= 13 && !c.out); if (d) { d.heir = 0; childMarry(st, d, true); }
      adj(st, { en: 10, w: st.st === "kuge" ? 8 * sc(st) : 2 * sc(st) });
      return [st.st === "kuge" ? "娘を、地方の大名に嫁がせました。中御門宣胤の娘が駿河の今川氏親に嫁いだように、公家の娘が大名家に入るのは珍しくありません。持たせた嫁入り道具より、届く礼の品のほうが多くなりました。" : "娘を近隣の家に嫁がせ、縁を結びました。この縁が、次の戦でどちら向きに働くかは分かりません。"];
    });
  }
  return o;
}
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
  const logs = lines.map(t => ({ age: s.age, year: s.year, t, k: o.k || "choice" }));
  s.logs.push(...logs);
  return logs;
}
function rankCap(s) {
  if (tierId(s) === "sekke") return 18;
  if (tierId(s) === "hinkyu") return 14;
  return 16;
}

/* ---------------- 人生の分岐点 ---------------- */
function branch(s, title, lead, options, src) { return { kind: "branch", title, lead, options, src }; }
// 出費のかかる選択肢（入寺の寄進など）：説明に財を書き、足りなければ選べない
function costOpt(s, o, cost, what, irrev) {
  cost = Math.round(cost * 10) / 10;
  const f0 = o.apply;
  return Object.assign(o, { desc: o.desc + "（財 " + fmtW(cost) + (irrev ? "・後戻りできない" : "") + "）", cost, disabled: s.wealth < cost, reason: "財が足りない（" + what + "に " + fmtW(cost) + "）", apply: (st) => { st.wealth -= cost; return f0(st); } });
}

// 公家の男子の元服
function chGenpuku(s) {
  const m = s.sex === "m";
  if (s.st === "kouzoku") return m ? chGenpukuShinno(s) : chSeijinF(s);
  if (!m) return chSeijinF(s);
  const tid = tierId(s);
  const start = tid === "sekke" ? 10 : (tid === "hinkyu" ? 8 : 9);
  const o = [
    { label: "家を継ぐ者として朝廷に出仕する", desc: "位を授かり、家の務めを継ぐ", apply: (st) => { st.flags.genpuku = 1; st.rank = Math.max(st.rank, start); return ["元服し、" + RANKS[st.rank] + "に叙されました。公家の子は、早くから位を授かります。" + (st.year >= 1444 ? "中御門宣胤などは、数え二歳で叙爵しています。" : "")]; }, src: "Wikipedia「中御門宣胤」（数え2歳で叙爵）" },
    costOpt(s, { label: "門跡寺院に入り、出家する", desc: "徳↑↑ 家の子が寺の主になる道。入室には家から財を持たせる", apply: (st) => { st.flags.genpuku = 1; st.flags.monzeki = 1; st.flags.sect = "mon"; const l = shukke(st, false); l.push(st.year >= 1438 ? "一条兼良の子・尋尊が興福寺の大乗院門跡となったように、公家の子が大寺の門跡に入るのは、よくある道です。" : "公家の子が大寺の門跡に入るのは、よくある道です。"); adj(st, { en: 5 }); return l; }, src: "Wikipedia「尋尊」（一条兼良の子。永享10年＝1438年に大乗院に入る。日記は『大乗院寺社雑事記』）／「門跡」（入寺した貴族の子弟は荘園を持ち、その経済力を背景に寺内の支配権を握った）" }, 1.5 * sc(s), "入室の支度", true)
  ];
  o.push(...careerOpts(s, 1, "coming").map(x => Object.assign(x, { apply: ((f) => (st) => { st.flags.genpuku = 1; return f(st); })(x.apply) })));
  if (tid === "hinkyu" || s.year >= 1467) o.push({ label: "家領の荘園に下り、在国して暮らす", desc: "財↑ 都の出世からは遠のく" + careerRisk(s, "zaikoku", "coming").tag, cost: careerRisk(s, "zaikoku", "coming").cost, disabled: s.wealth < careerRisk(s, "zaikoku", "coming").cost, reason: "財が足りない（下向の路銀）", apply: (st) => { st.flags.genpuku = 1; const k = careerRisk(st, "zaikoku", "coming"); st.wealth -= k.cost; if (R() < k.fail) { st.flags.careerNg = (st.flags.careerNg || 0) + 1; st.flags._k = "bad"; st.flags._src = SRC_SHUGOUKE; st.rank = Math.max(st.rank, start - 1); return ["元服ののち、家領の荘園に下ろうとしましたが、荘園は国人に押さえられていて、館にも入れてもらえませんでした。京へ戻り、出仕することにしました。"]; } st.rank = Math.max(st.rank, start - 1); st.flags.zaikoku = 1; st.region = pick(["saigoku", "hokuriku", "togoku"]); adj(st, { en: -3 }); return ["元服ののち、家領のある" + REGION[st.region] + "の荘園に下り、そこで暮らすことにしました。" + (st.year >= 1468 ? "応仁の乱のさなか、前関白の一条教房も家領の土佐国幡多荘に下り、そのまま中村に住みつきました。" : "")]; }, src: "Wikipedia「一条教房」（1468年、家領の土佐国幡多荘に下向し、中村に住んだ）" });
  return branch(s, "元服", "数えで" + (s.age + 1) + "。元服の日、この先の身の振り方を問われました。", o);
}
// 皇子の元服
function chGenpukuShinno(s) {
  return branch(s, "元服 ― 皇子の道", "数えで" + (s.age + 1) + "。元服の日、この先の身の振り方を問われました。皇位を継げるのは、皇子のうちのひとりだけです。", [
    { label: "親王宣下を受け、朝廷に連なる", desc: "縁↑", apply: (st) => { st.flags.genpuku = 1; st.flags.shinnoSenge = 1; st.nm.adult = st.nm.given + "親王"; adj(st, { en: 5 }); return ["親王宣下を受け、「" + st.nm.adult + "」と呼ばれる身になりました。朝廷の台所は苦しく、親王の暮らしも楽ではありません。"]; } },
    costOpt(s, { label: "出家して門跡寺院に入る", desc: "徳↑↑ 法親王と呼ばれる身に", apply: (st) => { st.flags.genpuku = 1; st.flags.monzeki = 1; st.flags.sect = "mon"; const l = shukke(st, false); adj(st, { en: 5 }); l.push("皇室と縁の深い門跡寺院に入りました。出家した皇子は、法親王として門跡を務めます。"); return l; } }, 1 * sc(s), "入室の支度", true),
    { label: "宮を離れ、禅寺の一僧として修行する", desc: "徳↑↑ 門跡の格式は持たない", apply: (st) => { st.flags.genpuku = 1; st.flags.sect = "zen"; const l = shukke(st, false); l.push("門跡ではなく、禅寺の一僧として修行する道を選びました。" + (st.year >= 1400 ? "後小松天皇の落胤と伝えられる一休宗純も、幼くして禅寺に入っています。" : "")); return l; }, src: "Wikipedia「一休宗純」（後小松天皇の落胤と伝えられ、6歳で出家した）" }
  ], "Wikipedia「法親王」（皇室と縁の深い門跡を務めた）／「伏見宮」（1409年、栄仁親王を初代として創設）");
}
// 公家・皇族・武家の娘の成人
function chSeijinF(s) {
  const o = [];
  if (s.st === "kouzoku" || tierId(s) === "sekke") o.push(costOpt(s, { label: "比丘尼御所に入る", desc: "徳↑↑ 御所のような暮らしのまま尼になる", apply: (st) => { st.flags.genpuku = 1; st.flags.bikuni = 1; const l = shukke(st, false); l.push("比丘尼御所に入りました。天皇家や将軍家、摂関家の娘が住持となる尼寺で、厳しい修行より、御所の暮らしを引き継ぐ場所です。"); return l; }, src: "Wikipedia「比丘尼御所」（天皇家・将軍家・摂関家などに生まれた女性が住持となった尼寺）" }, 1 * sc(s), "入寺の支度", true));
  if (s.st === "kuge") o.push({ label: "内裏に女房として仕える", desc: "縁↑ 才↑", apply: (st) => { st.flags.genpuku = 1; st.flags.wantNyobo = 1; adj(st, { en: 4 }); return ["内裏の女房として仕える支度を始めました。"]; }, src: SRC_NYOBO });
  if (s.st !== "kouzoku") o.push({ label: "家と家を結ぶ縁談を待つ", desc: "結婚↑ 相手は家が決める", apply: (st) => { st.flags.genpuku = 1; st.flags.wantMarry = 1; return [isBuke(st) ? "縁談を待つことにしました。武家の娘の縁談は、家と家との約束ごとです。本人の気持ちは、あまり聞かれません。" : (st.year >= 1505 ? "縁談を待つことにしました。公家の娘が、駿河の今川家のような地方の大名家に嫁ぐこともあります。" : "縁談を待つことにしました。")]; }, src: s.st === "kuge" ? "Wikipedia「寿桂尼」（今川氏親の正室は権大納言中御門宣胤の娘。永正2年または5年に嫁いだ）" : undefined });
  if (s.st === "kouzoku") o.push({ label: "皇女のまま、静かに暮らす", desc: "何も起きない", apply: (st) => { st.flags.genpuku = 1; st.flags.dokushin = 1; return ["皇女のまま、御所で静かに暮らすことにしました。"]; } });
  if (isBuke(s) || (s.st === "kuge" && tierId(s) !== "sekke")) o.push(costOpt(s, { label: "尼寺に入る", desc: "徳↑↑", apply: (st) => { st.flags.genpuku = 1; return shukke(st, false); } }, 0.5 * sc(s), "寺への寄進", true));
  if (s.st === "kouzoku") o.push(costOpt(s, { label: "尼五山の禅の尼寺に入る", desc: "徳↑↑ 坐禅と勤行の暮らし", apply: (st) => { st.flags.genpuku = 1; st.flags.sect = "zen"; return shukke(st, false); }, src: "Wikipedia「尼五山」（室町時代、五山の制にならって臨済宗の尼寺に導入された寺格）" }, 0.5 * sc(s), "寺への寄進", true));
  if (isBuke(s)) o.push(...careerOpts(s, 2, "coming").map(x => Object.assign(x, { apply: ((f) => (st) => { st.flags.genpuku = 1; return f(st); })(x.apply) })));
  return branch(s, "成人", "数えで" + (s.age + 1) + "。大人の女性として扱われる年になりました。この先をどう生きますか。", o);
}

// 庶民の一人前（百姓・漁民・馬借・町衆・芸能民・下人）：家業を継ぐか、その身分で選びえた別の道か（docs/ie.md 10）
function chComing(s) {
  const t = tradeOpt(s);
  const o = [{ label: t.label, desc: t.desc, src: t.src, apply: (st) => { st.flags.coming = 1; return [t.line]; } }].concat(careerOpts(s, 4, "coming"));
  return branch(s, "人生の分岐点", "数えで" + (s.age + 1) + "。" + (s.st === "genin" ? "体も一人前になりました。下人の身でも、この先を考えないわけにはいきません。" : "一人前とみなされる年になりました。家の仕事を継ぎますか。それとも、別の道を行きますか。"), o);
}
// 国人・地侍・守護の子の一人前
function chComingBuke(s) {
  const tid = tierId(s), shugo = s.st === "shugo";
  const o = [{ label: "家に残り、跡を継ぐために学ぶ", desc: "縁↑", apply: (st) => { st.flags.coming = 1; adj(st, { en: 3 }); return ["家に残り、父について所領のことを学ぶことにしました。"]; } }];
  if (!shugo) o.push({ label: "守護の館に出仕し、被官になる", desc: "縁↑↑ 主家の戦に出ることになる", apply: (st) => { st.flags.coming = 1; st.flags.hikan = 1; adj(st, { en: 6 }); return ["守護の館に出仕し、被官として仕えることになりました。主従の約束は、守られるときもあれば、守られないときもあります。"]; }, src: "Wikipedia「被官」「地侍」" });
  if (shugo && tid === "shugo") o.push({ label: "京の屋敷で、幕府の作法を学ぶ", desc: "縁↑↑ 才↑", apply: (st) => { st.flags.coming = 1; st.region = "kyo"; adj(st, { en: 6, sai: 4 }); return ["京の屋敷で、幕府への出仕の作法と、連歌や猿楽のたしなみを学ぶことになりました。守護の家の者は、京にいるのが務めです。"]; }, src: "Wikipedia「守護大名」（有力守護は幕府に出仕するため在京することが多かった）" });
  if (tid === "jizamurai") o.push({ label: "田を耕しながら、村の守りを担う", desc: "財↑ 体↑", apply: (st) => { st.flags.coming = 1; adj(st, { hp: 4, w: 1 }); return ["田を耕しながら、いざというときは刀を取る暮らしを選びました。地侍とは、そういうものです。"]; } });
  o.push(...careerOpts(s, 2, "coming"));
  o.push(costOpt(s, { label: "禅寺に入って出家する", desc: "徳↑↑ 家の祈りを担う", apply: (st) => { st.flags.coming = 1; st.flags.sect = "zen"; return shukke(st, false); } }, 1 * sc(s), "寺への寄進", true));
  return branch(s, "人生の分岐点 ― 武家の子", "数えで" + (s.age + 1) + "。" + (shugo ? "守護の家" : "侍の家") + "の子として、この先の道を決める年になりました。", o);
}
function becomeRodo(s) { s.st = "kokujin"; s.flags.rodo = 1; s.flags.rodoEver = 1; adj(s, { hp: 2 }); if (s.region === "kyo") s.region = s.birthRegion === "kyo" ? "kinai" : s.birthRegion; }
function becomeAshigaru(s) { s.st = "ashigaru"; s.flags.ashigaruEver = 1; s.flags.ashiY = s.year; s.region = s.year <= 1477 ? "kyo" : s.region; adj(s, { hp: 1 }); }
function shukke(s, shido) {
  const wasNoble = isNoble(s);
  s.flags.shukkeFrom = s.st;
  s.st = "so"; s.flags.nyobo = 0;
  if (shido) s.flags.shido = 1;
  adj(s, { toku: 15 });
  if (wasNoble) s.flags.nobleMonk = 1;
  if (!s.flags.sect) s.flags.sect = s.flags.monzeki ? "mon" : s.flags.bikuni ? "bikuni" : s.flags.monto ? "ikko" : s.flags.hokke ? "hokke" : s.flags.rinju ? "jodo" : null;
  s.rp = 0; s.flags.rpOff = 0; s.flags.risePending = 0;
  if (!s.flags.sect) s.queue.unshift(() => chShuha(s)); // どの宗旨の寺に入るかを選ぶ
  const lines = [];
  if (shido) lines.push("頭を剃り、自分で出家しました。誰に許しを得たわけでもありません。");
  else lines.push(s.sex === "m" ? "髪を下ろし、出家しました。" + ({ zen: "禅宗の寺に入りました。", ikko: "一向宗の道場に身を寄せました。", hokke: "法華宗の寺に入りました。", jodo: "浄土宗の寺に入りました。", ji: "時衆に加わり、阿弥陀仏の名を唱えて歩く身になりました。" }[s.flags.sect] || "") : "髪を下ろし、尼になりました。");
  if (!shido && s.sex === "m" && s.age < 18 && s.flags.sect === "zen") lines.push("はじめは喝食（かっしき）として、前髪を垂らしたまま寺の用を務めます。");
  if (s.flags.sect === "jodo" && s.flags.rinju) lines.push("枕元の僧は、浄土宗の念仏の僧でした。");
  return lines;
}
/* ---------------- 家業と、ほかの職への道（docs/ie.md 10） ----------------
   一人前の分岐・一生の途中の転機・家督のあとの選択で使う。どの道も、その身分の者が室町の世で実際に選びえた道に限る（出典つき）。
   同じ身分のまま家業を離れたときは、生まれの暮らし向きの代わりに JOBS で数える（tierId・tierInc・curLabel） */
const JOBS = {
  hoko_doso: { short: "土倉・酒屋の奉公人", servant: 1, next: "店持ち（店を分けてもらう）", tier: null },
  shokunin: { short: "職人", tier: "shokunin" },
  kogei: { short: "機織・染めの職人", tier: "shokunin" },
  za: { short: "座の商人", tier: null, inc: 1.08 },
  uri: { short: "物売り", tier: null, inc: 1.04 },
  hisagi: { short: "販女", tier: null, inc: 1.06 },
  ohara: { short: "大原女", tier: null, inc: 1.06 },
  sarugaku: { short: "猿楽の座", tier: "sarugaku" },
  kusemai: { short: "曲舞の一座", tier: "shomonji" },
  gyosho: { short: "行商", tier: null, inc: 1.05 }
};
function setJob(st, key) { st.flags.job = key; st.flags.jobSt = st.st; st.flags.jobEver = 1; }
const SRC_NYOBO = "Wikipedia「女房」（平安時代から江戸時代頃まで、朝廷や貴顕の人々に仕えた奥向きの女官もしくは女性使用人）";
const SRC_ASHI = "Wikipedia「足軽」（応仁の乱で足軽が活躍した。一条兼良は『樵談治要』で「超過したる悪党」と記した）";
const SRC_SHOKUNIN = "Wikipedia「七十一番職人歌合」（1500年ごろ成立。142職種の職人を描き、紺掻・機織・檜物師・塗師などの工人に加え、女性の工人や物売りも取り入れている）";
function ashiText(y) { return y < 1478 ? "のちに一条兼良は、足軽を「超過したる悪党」と書き残します。あなたも、その一人になりました。" : "一条兼良は、将軍に贈った『樵談治要』で、足軽を「超過したる悪党」と書いています。あなたも、その一人になりました。"; }
// その人（今の身分・性別・年・土地）が選べる道の一覧。ctx：coming（一人前）・mid（一生の途中）・heir（家督のあと）
function careerPaths(s, ctx) {
  const m = s.sex === "m", y = s.year, st = s.st, k = kuniOf(s), tid = tierId(s), g = st === "geino" ? gkind(s) : null, f = s.flags;
  const kinaiish = s.region === "kyo" || s.region === "kinai";
  const P = [];
  const add = (id, cond, o) => { if (cond) P.push(Object.assign({ id }, o)); };
  // 庶民
  add("kyo", ((["hyakusho", "gyomin", "bashaku", "furo"].includes(st) && s.region !== "kyo") || (st === "geino" && g !== "kawara")), {
    label: st === "geino" ? "町の家に奉公に出る" : "京へ出て奉公する", desc: st === "geino" ? "町衆の家で働く。芸の家を離れる" : "町衆の家で働く。故郷には、たやすく戻れない", src: SEKI_SRC,
    apply: (x) => { const far = x.region !== "kyo"; x.st = "machishu"; x.region = "kyo"; x.flags.kyoEver = 1; x.wealth = Math.min(x.wealth, 1); adj(x, { en: 1 }); return [(far ? michiText(kuniOf(x)) : "") + "京の町衆の家に奉公することになりました。"]; } });
  add("rodo", m && ["hyakusho", "gyomin", "bashaku", "machishu", "furo"].includes(st), {
    label: "国人の館に入り、若党として仕える", desc: "弓と刀の世界へ。戦があれば真っ先に危ない", src: "Wikipedia「武家奉公人」（武家の武士に奉公する農民や町人出身の従者）",
    apply: (x) => { becomeRodo(x); return ["近くの国人の館に入り、若党として仕えることになりました。主人の戦は、あなたの戦です。"]; } });
  add("ashigaru", m && y >= 1467 && ["hyakusho", "gyomin", "bashaku", "machishu", "geino", "furo"].includes(st), { rare: 1,
    label: "足軽になる", desc: "戦のある所へ。稼ぎも死も近い", src: SRC_ASHI,
    apply: (x) => { becomeAshigaru(x); return ["足軽の群れに加わりました。" + ashiText(x.year)]; } });
  const ech = st === "hyakusho" && k && k.n === "越前";
  add("bashaku", m && ((st === "hyakusho" && k && ["近江", "山城", "越前"].includes(k.n)) || (st === "machishu" && kinaiish)), { rare: st === "hyakusho" ? 1 : 0,
    label: ech ? "湊の荷を運ぶ馬借の仲間に入る" : "坂本や大津へ出て、馬借になる", desc: "馬で荷を運ぶ。一揆の先頭に立つこともある", src: "Wikipedia「馬借」（近畿・越前・若狭などで発達した運送業者。交通の要点の村の農民も加わり、大部分は零細な農民の出だった）",
    apply: (x) => { const e = x.st === "hyakusho" && kuniIs(x, "越前"); x.st = "bashaku"; if (!e) { x.birthKuni = { n: "近江" }; x.region = "kinai"; } adj(x, { en: 1 }); return [e ? "越前の湊から荷を運ぶ、馬借の仲間に入りました。" : "近江の坂本へ出て、馬借の仲間に入りました。湖の湊から京へ、米や荷を運びます。"]; } });
  add("kakeochi", st === "hyakusho" && ctx === "coming", {
    label: y >= 1467 ? "村を抜け出す（欠落）" : "村を抜け出す", desc: "年貢も掟も置いていく。流れ者になる", src: "Wikipedia「欠落」（中世にも、年貢や公事を納められないことなどを理由に居住地を離れる者がいた。「欠落」の語は戦国時代の頃から見られる）",
    apply: (x) => { x.st = "furo"; x.region = pick(["kyo", "kinai", "togoku", "saigoku"].filter(r => r !== x.region)); x.wealth = Math.min(x.wealth, 0.5); adj(x, { en: -4 }); return ["夜のうちに村を抜け出し、" + REGION[x.region] + "へ流れました。村の寄合では、あなたの家の名が何度も出たはずです。"]; } });
  const ohara = st === "hyakusho" && k && k.n === "山城";
  add("hisagi", !m && ["hyakusho", "gyomin", "bashaku"].includes(st) && !jobOf(s), {
    label: ohara ? "薪を頭に載せて、京へ売りに行く（大原女）" : st === "gyomin" ? "浜の魚を、町へ売り歩く（販女）" : "市や町へ、物を売り歩く（販女）", desc: "財↑ 家の仕事の合間に行商する",
    src: ohara ? "Wikipedia「大原女」（山城国大原の女が、薪を頭に載せて京で売った。中世の職人歌合にも記される）" : "Wikipedia「物売」（行商する女性を総称して、販女・販婦（ひさぎめ）と呼んだ）",
    apply: (x) => { setJob(x, ohara ? "ohara" : "hisagi"); adj(x, { en: 1 }); return [ohara ? "大原の女たちにまじって、薪を頭に載せて京へ売りに行くようになりました。帰りの道は、少しだけ軽くなります。" : x.st === "gyomin" ? "浜で揚がった魚を桶に入れ、町へ売り歩くようになりました。売り声は、母から習いました。" : "村でとれた物を担いで、市や町へ売り歩くようになりました。"]; } });
  // 町衆
  add("hoko_doso", m && st === "machishu" && tid !== "doso" && !f.doso && !f.shop && kinaiish && !jobOf(s), {
    label: "土倉・酒屋に奉公する", desc: "銭と酒の商いを覚える。土一揆には狙われる", src: "Wikipedia「土倉」（鎌倉後期から室町時代、土倉を営む酒屋が多数現れた。京都では正和年間に330件、嵯峨や坂本にも多くの土倉があった）",
    apply: (x) => { setJob(x, "hoko_doso"); x.region = "kyo"; return ["京の土倉・酒屋に奉公することになりました。帳場の奥には、質に取った刀や着物が積まれています。"]; } });
  add("deshi", st === "machishu" && tid !== "shokunin" && !f.doso && !f.shop, {
    label: m ? "職人に弟子入りする" : "機織や染めの職人の家に入る", desc: "才↑ 才が伸びるほど稼ぎ↑", src: SRC_SHOKUNIN,
    apply: (x) => { setJob(x, x.sex === "m" ? "shokunin" : "kogei"); adj(x, { sai: 2 }); return [x.sex === "m" ? pick(["檜物師", "塗師", "研師", "弓作", "筆結"]) + "の親方に弟子入りしました。はじめの何年かは、道具の手入れと使い走りです。" : pick(["機織", "紺掻（藍染め）"]) + "の家に入り、仕事を習うことになりました。"]; } });
  add("za", m && st === "machishu" && tid !== "za" && !f.doso && !jobOf(s), {
    label: "座に入る", desc: "座役を納め、商いの独占に加わる 財↑", src: "Wikipedia「座」（商工業者や芸能者の同業者組合。貴族・寺社に金銭などを払う代わりに、営業や販売の独占権を認められた）",
    apply: (x) => { setJob(x, "za"); adj(x, { en: 2 }); return ["本所の寺社に座役を納めて、商いの座に加わりました。座に入っていない者は、この品を売れません。"]; } });
  add("uri", !m && st === "machishu" && !jobOf(s) && !f.shop && !f.doso, {
    label: "市に立って物を売る", desc: "財が大きく増えたり減ったり", src: "Wikipedia「物売」（行商する女性を販女と呼んだ）／" + SRC_SHOKUNIN,
    apply: (x) => { setJob(x, "uri"); return [pick(["帯", "白粉", "魚", "餅"]) + "を仕入れて、市に立つことにしました。売り声は、隣の売り手に負けないように。"]; } });
  // 芸能民
  add("saru", m && st === "geino" && g !== "sarugaku" && !f.doboshu, {
    label: "猿楽の座に入る", desc: "芸を磨き、シテや大夫を目指す", src: "Wikipedia「座」（芸能者も座をつくった）／「河原者」（河原者は芸能にも従事した）",
    apply: (x) => { setJob(x, "sarugaku"); x.flags.geinoKind = "sarugaku"; x.flags.gz = 0; adj(x, { en: 1 }); return ["猿楽の座に入りました。はじめは、楽屋の掃除と面の手入れからです。"]; } });
  add("niwa", m && st === "geino" && g === "kawara" && !f.niwashi, {
    label: "庭づくりの親方について、石を据える", desc: "山水河原者（庭師）になる 才↑", src: "Wikipedia「河原者」（井戸掘り・芸能・行商・造園などにも従事した。足利義政に仕えた庭師の善阿弥が名高い）",
    apply: (x) => { x.flags.niwashi = 1; adj(x, { sai: 2 }); return ["庭づくりの親方について、石を据える仕事を覚えることにしました。作庭に携わる河原者は、山水河原者とも呼ばれます。"]; } });
  add("kuse", m && st === "geino" && g !== "shomonji" && !f.doboshu, {
    label: "曲舞の一座に加わる", desc: "物語に節をつけて謡い、舞う芸の道", src: "Wikipedia「曲舞」（物語に韻律を付し、節と伴奏をともなう歌舞。踊り手には稚児と男があった）",
    apply: (x) => { x.flags.geinoKind = "shomonji"; setJob(x, "kusemai"); return ["曲舞の一座に加わりました。直垂を着て、扇を手に舞う稽古から始めます。"]; } });
  add("gyosho", !m && st === "geino" && !jobOf(s), {
    label: g === "kawara" ? "草履や細工物を売り歩く" : "市や門口で、物を売り歩く", desc: "財↑ 家の仕事の合間に行商する", src: "Wikipedia「河原者」（井戸掘り・芸能・行商・造園などにも従事した）／「物売」（行商する女性を販女と呼んだ）",
    apply: (x) => { x.flags.geinoKind = gkind(x); setJob(x, "gyosho"); return [g === "kawara" ? "編んだ草履や細工物を担いで、町を売り歩くようになりました。" : "家の仕事の合間に、市や家々の門口で物を売り歩くようになりました。"]; } });
  add("jishu", m && st === "geino" && ctx !== "mid", {
    label: "時衆に入り、阿弥号を名乗る", desc: "徳↑ 同朋衆として将軍家に仕える道もある", src: "Wikipedia「同朋衆」（将軍の近くで雑務や芸能にあたった人々。時衆に芸能に優れた者が集まったのが起源とされ、阿弥号を名乗った）",
    apply: (x) => { x.flags.sect = "ji"; return shukke(x, false); } });
  add("kumano", !m && ["geino", "machishu", "furo"].includes(st) && y >= 1480, { rare: 1,
    label: "熊野比丘尼になり、絵解きをして諸国を回る", desc: "徳↑ 縁↑ 旅の暮らし", src: "Wikipedia「絵解き」（室町時代後期から、熊野三所権現の勧進のために諸国を歩く熊野比丘尼が現れた。絵巻で絵解きをし、熊野牛王符を配った）",
    apply: (x) => { x.flags.sect = "kumano"; x.flags.kumano = 1; const l = shukke(x, false); l.push("小脇に絵巻を抱え、地獄と極楽の絵を解きながら、熊野の牛王符を配って歩きます。"); adj(x, { en: 2 }); return l; } });
  add("shukke", ctx !== "mid" && (["hyakusho", "gyomin", "bashaku", "machishu", "furo"].includes(st) || (st === "geino" && !m)), {
    label: "寺に入って出家する", desc: "徳↑↑ 経と掃除の日々", apply: (x) => shukke(x, false) });
  // 下人
  add("nige", st === "genin" && ctx !== "heir", {
    label: "主人のもとから逃げる", desc: "うまくいけば流れ者。捕まれば…", src: "Wikipedia「欠落」（南北朝時代の松浦党の一揆契状は、逃げてきた下人は元の主人が求めれば返すと定めた）",
    apply: (x) => {
      if (R() < 0.6) { x.st = "furo"; x.region = pick(["kyo", "kinai", "togoku", "saigoku", "kyushu", "hokuriku"].filter(r => r !== x.region)); return ["逃げ切りました。" + REGION[x.region] + "で、名前を変えて暮らし始めました。"]; }
      adj(x, { hp: -15 }); addRisk(x, 0.08, "逃げそこねて", "連れ戻され、ひどく打たれました。"); return ["捕まりました。"];
    } });
  add("jiritsu", st === "genin", {
    label: "主人に願い出て、田を分けてもらう", desc: "認められれば百姓になれる。縁が厚いほど通りやすい", src: "Wikipedia「下人」（南北朝の争乱以降、土地を与えられて自立する下人が現れた）",
    apply: (x) => {
      if (R() < 0.3 + x.en / 150) { x.st = "hyakusho"; if (x.region === "kyo") x.region = "kinai"; x.wealth = 0; adj(x, { en: 2 }); riseTitle(x, "田を分けてもらう"); return ["主人は、村はずれの田を少し分けてくれました。今日からは、年貢を納める百姓です。"]; }
      adj(x, { en: -2 }); return ["願いは聞き入れられませんでした。主人は、あなたの顔をしばらく見ていました。"];
    } });
  add("ashigaruG", m && st === "genin" && y >= 1467, { rare: 1,
    label: "戦の混乱にまぎれて、足軽の群れに加わる", desc: "下人の身を抜け出す。戦で死にやすい", src: "Wikipedia「足軽」（雑兵は、戦いのたびに金銭で雇われた）",
    apply: (x) => { becomeAshigaru(x); return ["戦の騒ぎにまぎれて主人の家を抜け出し、足軽の群れに加わりました。足軽の頭は、どこの誰かを尋ねませんでした。"]; } });
  // 武家の男
  add("hokoshu", m && y >= 1380 && y <= 1492 && !f.hokoshu && ((st === "kokujin" && !f.rodo && (tid === "kokujin" || f.lord)) || (st === "shugo" && !f.katoku && !f.sengoku)), { rare: 1,
    label: "京に上り、将軍に仕える奉公衆に加わる", desc: "縁↑↑ 在京して御所の番を務める", src: "Wikipedia「奉公衆」（将軍直属の軍事力。足利一門・守護大名家の庶流・地方の有力国人領主から選ばれ、明応の政変（1493年）で事実上崩壊した）",
    apply: (x) => { x.flags.hokoshu = 1; x.region = "kyo"; adj(x, { en: 6 }); return ["京に上り、将軍家の奉公衆に加わりました。番を組んで御所に詰め、将軍が出陣するときは、その馬の回りを固めます。"]; } });
  add("zen", m && ["kokujin", "shugo"].includes(st) && ctx === "heir", {
    label: "禅寺に入って出家する", desc: "徳↑↑ 家の祈りを担う", apply: (x) => { x.flags.sect = "zen"; return shukke(x, false); } });
  // 武家・公家の娘
  add("jijo", !m && st === "kokujin" && !s.married && !f.jijo && s.age < 30, {
    label: "守護や大名の奥方に、侍女として仕える", desc: "縁↑ 才↑ 良い縁談が来やすい", src: "Wikipedia「侍女」（武士階級の貴人、主に大名以上の正室・姫君に付き従う女）",
    apply: (x) => { x.flags.jijo = 1; x.flags.wantMarry = 1; adj(x, { en: 4, sai: 2 }); return ["守護の館に上がり、奥方の侍女として仕えることになりました。奥方の和歌の相手と、文の取り次ぎが仕事です。"]; } });
  add("muko", !m && isBuke(s) && !s.married && !f.muko && ctx !== "mid", {
    label: "嫁がずに、家に婿を迎える", desc: "家の名は、あなたの側に残る", src: "Wikipedia「婿養子」（家督相続を目的として中世に成立し、室町時代には婿養子の風習が見られた）",
    apply: (x) => { x.flags.muko = 1; x.flags.wantMarry = 1; return ["嫁ぐのではなく、家に婿を迎えることにしました。家の名は、あなたの側に残ります。"]; } });
  add("amaK", !m && (st === "kuge" || isBuke(s)) && ctx === "heir", {
    label: "尼寺に入る", desc: "徳↑↑", apply: (x) => shukke(x, false) });
  // 公家の男
  add("kado", m && st === "kuge" && isOfficial(s) && y >= 1467 && !f.kado && s.age >= 18, { rare: 1,
    label: "大名に招かれて地方へ下り、和歌を教える", desc: "財↑↑ 縁↑ 朝廷での出世は遠のく", src: "Wikipedia「冷泉為和」（戦国時代の公卿・歌人。駿河・能登・近江などへ下向し、今川氏の依頼で後北条氏や武田氏のもとにも滞在して在地の歌壇を指導した）",
    apply: (x) => { x.flags.kado = 1; x.region = pick(["togoku", "hokuriku", "saigoku"]); adj(x, { en: 4, w: 4 * sc(x) }); return ["大名に招かれ、" + REGION[x.region] + "へ下りました。城の歌会で、家の歌の道を教えます。謝礼は、京の家領の年貢より、よほど確かです。"]; } });
  add("zaikoku", m && st === "kuge" && isOfficial(s) && !f.zaikoku && !f.kado && (tid === "hinkyu" || y >= 1467) && ctx !== "coming", {
    label: "家領の荘園に下り、在国して暮らす", desc: "財↑ 都の出世からは遠のく", src: "Wikipedia「一条教房」（1468年、家領の土佐国幡多荘に下向し、中村に住んだ）",
    apply: (x) => { x.flags.zaikoku = 1; x.region = pick(["saigoku", "hokuriku", "togoku"]); adj(x, { en: -3 }); return ["家領のある" + REGION[x.region] + "の荘園に下り、そこで暮らすことにしました。"]; } });
  add("gakuryo", m && (["kuge", "shugo"].includes(st) ? ctx !== "mid" : st === "kokujin" && ctx === "heir"), {
    label: "比叡山や大寺に入り、学侶になる", desc: "徳↑↑ 才↑ 家の出が高いほど、高い位に届く", src: "Wikipedia「学侶」（公家や武家の出の僧が占め、検校や阿闍梨などの高位を独占した）",
    apply: (x) => { x.flags.sect = "mitsu"; return shukke(x, false); } });
  add("nyoboK", !m && st === "kuge" && !s.married && !f.nyobo && !f.wantNyobo && ctx !== "coming", {
    label: "内裏に女房として仕える", desc: "縁↑ 才↑", src: SRC_NYOBO, apply: (x) => { x.flags.wantNyobo = 1; adj(x, { en: 3 }); return ["内裏の女房として仕える支度を始めました。"]; } });
  return P;
}
/* 職を変える出費と危うさ（釣り合いの調整）。cost は財（身分の規模 sc を掛ける）、fail はしくじる確率、ng はしくじったときの成り行き。
   家業を継ぐ・一人前のときの年季奉公や弟子入り（comingFree）・嫁入りと婿取り・侍女の奉公は、出費も危うさもない。
   一生の途中の転機は一人前の分岐より重く、家督のあとの別の道はその間 */
const CAREER_RISK = {
  kyo: { cost: 0.6, fail: 0.12, what: "道中の関銭と支度", src: SEKI_SRC, ng: (x) => { x.st = "furo"; x.region = "kyo"; x.flags.kyoEver = 1; x.wealth = Math.min(x.wealth, 0.3); return ["京へ出ましたが、奉公先は見つかりませんでした。路銀も尽き、そのまま京の町をさまよう身になりました。"]; } },
  rodo: { cost: 1, fail: 0.12, what: "具足と刀の支度", ng: () => ["国人の館で腕を試され、追い返されました。そろえた具足だけが残りました。"] },
  ashigaru: { risk: "命の危うさ大" },
  ashigaruG: { risk: "命の危うさ大" },
  bashaku: { cost: 1, fail: 0.15, what: "仲間入りの礼と馬の借り賃", ng: () => ["馬借の仲間には、よそ者はなかなか入れてもらえませんでした。"] },
  kakeochi: { fail: 0.15, irrev: 1, ng: (x) => { adj(x, { hp: -4, en: -3, w: -0.5 }); return ["村を抜ける途中で、村の若衆に見つかって連れ戻されました。寄合で、過料を科されました。"]; }, src: "Wikipedia「惣村」（寄合で惣掟を定め、違反者を罰した〈自検断〉）" },
  hisagi: { cost: 0.3, what: "仕入れの元手" },
  hoko_doso: { cost: 0.5, comingFree: 1, fail: 0.12, what: "請人への礼", ng: () => ["奉公はひと月で暇を出されました。帳場の銭が合わなかったのです。あなたのせいでは、たぶんありません。"] },
  deshi: { cost: 1.5, comingFree: 1, fail: 0.18, what: "弟子入りの礼", ng: () => ["親方と反りが合わず、一年もたたずに破門されました。"] },
  za: { cost: 3, fail: 0.15, what: "座役と本所への礼銭", noBack: 1, src: "Wikipedia「礼銭」（座などの商業上の特権の付与を求める者にも礼銭が求められた）", ng: (x, c) => { x.wealth += c / 2; return ["本所の寺社に、座への加入を断られました。納めた礼銭は、半分しか戻りませんでした。"]; } },
  uri: { cost: 1, what: "仕入れの元手" },
  saru: { cost: 1, fail: 0.2, what: "入座の礼", ng: () => ["座の大夫に「筋がない」と言われ、座を出されました。"] },
  niwa: { cost: 0.5, comingFree: 1, fail: 0.15, what: "親方への礼", ng: () => ["親方の据えた石を勝手に動かしてしまい、出入りを止められました。"] },
  kuse: { cost: 0.5, fail: 0.15, what: "装束と扇", ng: () => ["一座の稽古についていけず、追い出されました。"] },
  gyosho: { cost: 0.3, what: "仕入れの元手" },
  jishu: { cost: 0.5, irrev: 1, what: "遊行の支度" },
  kumano: { cost: 0.5, irrev: 1, what: "絵巻と旅の支度" },
  shukke: { cost: 1.2, fail: 0.1, irrev: 1, what: "寺への礼物と衣の支度", ng: () => ["寺に入りましたが、修行の厳しさに耐えかねて、半年で寺を出ました。"] },
  nige: { risk: "捕まれば打たれる" },
  jiritsu: { risk: "断られることもある" },
  hokoshu: { cost: 1.5, fail: 0.15, what: "在京の支度", src: SRC_ZAIKYO, ng: () => ["奉公衆の番に加わる話は、別の家の者に回りました。京で使った支度の銭だけが残りました。"] },
  zen: { cost: 1, irrev: 1, what: "寺への寄進" },
  amaK: { cost: 0.5, irrev: 1, what: "寺への寄進" },
  gakuryo: { cost: 1.5, irrev: 1, what: "入寺の寄進" },
  kado: { cost: 0.8, fail: 0.15, what: "下向の路銀", ng: () => ["下向の途中、関所と国人の手勢に足止めされ、京へ引き返しました。"] },
  zaikoku: { cost: 0.5, fail: 0.25, what: "下向の路銀", src: SRC_SHUGOUKE, ng: () => ["荘園に着いてみると、国人に押さえられていて、館にも入れてもらえませんでした。京へ戻りました。"] },
  nyoboK: { cost: 0.8, what: "出仕の装束" }
};
const CAREER_MUL = { coming: [1, 1], heir: [1.3, 1.2], mid: [1.6, 1.4] }; // [出費, しくじり]
function careerRisk(s, id, ctx) {
  const r = CAREER_RISK[id] || {}, free = ctx === "coming" && r.comingFree, M = CAREER_MUL[ctx] || [1, 1];
  const cost = free ? 0 : Math.round((r.cost || 0) * sc(s) * M[0] * 10) / 10, fail = free ? 0 : clamp((r.fail || 0) * M[1], 0, 0.5);
  // 庶民の道は、財が足りなければ親類や請人から借りて進める（翌年に二割増しで返す）
  const loan = cost > 0 && isCommoner(s) && s.st !== "furo" ? 1 : 0;
  const tags = [];
  if (cost > 0) tags.push("財 " + fmtW(cost) + (loan && s.wealth < cost ? "・足りない分は借りる" : ""));
  if (fail > 0) tags.push("しくじることもある");
  if (r.risk) tags.push(r.risk);
  if (r.irrev) tags.push("後戻りできない");
  return { r, cost, fail, loan, tag: tags.length ? "（" + tags.join("・") + "）" : "" };
}
// 選べる道から n 個（時代や土地に限られる道を先に、残りはその都度入れかえて）
function careerOpts(s, n, ctx) {
  const all = careerPaths(s, ctx);
  const list = shuffle(all.filter(p => p.rare)).concat(shuffle(all.filter(p => !p.rare))).slice(0, n);
  return list.map(p => { const k = careerRisk(s, p.id, ctx); return { label: p.label, desc: p.desc + k.tag, src: p.src, career: p.id, cost: k.cost, fail: k.fail, disabled: k.cost > 0 && !k.loan && s.wealth < k.cost, reason: "財が足りない（" + (k.r.what || "支度") + "に " + fmtW(k.cost) + "）", apply: (st) => careerApply(st, p, ctx, k) }; });
}
// 道を選んだあと：身分や職が変わったら、段の積もりを入り口から数え直し、過ごし方は翌年に選び直す
function careerApply(st, p, ctx, k) {
  const st0 = st.st, j0 = st.flags.job;
  if (ctx === "coming") st.flags.coming = 1;
  k = k || careerRisk(st, p.id, ctx);
  let lines, owe = 0;
  if (k.cost > 0) { const have = Math.max(0, st.wealth); if (k.loan && have < k.cost) { owe = Math.round((k.cost - have) * 1.2 * 10) / 10; st.wealth -= have; st.flags.borrowDebt = (st.flags.borrowDebt || 0) + owe; } else st.wealth -= k.cost; }
  const oweT = owe > 0 ? "支度の銭の足りない分は、親類から借りました。来年、" + fmtW(owe) + " 貫にして返します。" : "";
  if (k.fail > 0 && R() < k.fail) {
    st.flags.careerNg = (st.flags.careerNg || 0) + 1; st.flags._k = "bad"; if (k.r.src) st.flags._src = k.r.src;
    lines = (k.r.ng ? k.r.ng(st, k.cost) : ["しくじりました。"]).slice();
    if (k.cost > 0 && !k.r.noBack) lines[lines.length - 1] += "（" + (k.r.what || "支度") + "に使った " + fmtW(k.cost) + " 貫は戻りません）";
    if (oweT) lines.push(oweT);
    if (st.st === st0) return lines;
  } else { lines = (p.apply(st) || []).slice(); if (oweT) lines.push(oweT); }
  if (st.st !== st0 || st.flags.job !== j0 || ["niwa", "hokoshu", "kado", "zaikoku", "jijo"].includes(p.id)) {
    if (st.st !== st0 && st.flags.jobSt !== st.st) { delete st.flags.job; delete st.flags.jobSt; }
    if (st.st !== st0) { st.flags.koOff = st.ko || 0; if (st.plan && !plansFor(st).some(x => x.id === st.plan.id)) st.plan = null; }
    rpReset(st); st.flags.risePending = 0;
    st.flags.careerY = st.year; (st.flags.careers = st.flags.careers || []).push(p.id);
    if (ctx !== "coming") st.flags.careerMid = 1;
  }
  return lines;
}
// 家業の続け方（一人前の分岐の最初の選択肢）
function tradeOpt(s) {
  const t = tierId(s), st = s.st, rural = !["machishu", "geino"].includes(st) && s.region !== "kyo";
  let label, desc, line;
  if (st === "genin") { label = "主人の家で働き続ける"; desc = "暮らしは変わらない"; line = "主人の家で働き続けることにしました。明日も、同じ朝が来ます。"; }
  else if (st === "hyakusho" || (rural && st !== "gyomin" && st !== "bashaku" && !isBuke(s))) { label = "このまま村で暮らす"; desc = "惣村の一員として生きる"; line = "村に残ることにしました。鎮守の祭りの座の若衆に加わり、祭りの日には神輿を担ぎます。"; }
  else if (st === "gyomin") { label = s.sex === "m" ? "浦に残り、家の舟で漁をする" : "浦に残り、浜の仕事を継ぐ"; desc = "生まれた浦で生きる"; line = "浦に残ることにしました。潮の満ち干で、一日の決まる暮らしです。"; }
  else if (st === "bashaku") { label = s.sex === "m" ? "家の馬を引き、馬借を続ける" : "家に残り、馬借の家の仕事を支える"; desc = "馬と歩く暮らし"; line = "家の馬借を続けることにしました。馬の機嫌は、人の機嫌よりよく分かります。"; }
  else if (st === "machishu") { label = t === "doso" ? "家の土倉・酒屋を継ぐ" : t === "za" ? "油座の神人として、家の商いを継ぐ" : t === "shokunin" ? "家の職を継ぐ" : t === "poor" ? "日銭を稼ぐ暮らしを続ける" : "家の商いを継ぐ"; desc = "生まれた町で生きる"; line = "家の仕事を継ぐことにしました。"; }
  else if (st === "geino") { const g = gkind(s); label = g === "sarugaku" ? "座に残り、家の芸を継ぐ" : g === "kawara" ? "河原の家の仕事を継ぐ" : g === "yujo" ? "遊女屋の家に残る" : "家の芸（千秋万歳と暦配り）を継ぐ"; desc = "生まれた家の芸と仕事で生きる"; line = "家の仕事を継ぐことにしました。"; }
  else if (isBuke(s)) { label = s.sex === "m" ? "家の所領を守り、家督の務めを果たす" : "家の奥を守る"; desc = "武家の家の務めを続ける"; line = "家の務めを続けることにしました。"; }
  else if (isNoble(s)) { label = s.sex === "m" ? "朝廷に出仕し、家の務めを続ける" : "家の務めを続ける"; desc = "公家の家の務めを続ける"; line = "家の務めを続けることにしました。"; }
  else if (st === "genin") { label = "主人の家で働き続ける"; desc = "暮らしは変わらない"; line = "主人の家で働き続けることにしました。明日も、同じ朝が来ます。"; }
  else { label = "今の暮らしを続ける"; desc = "変えない"; line = "今の暮らしを続けることにしました。"; }
  return { label, desc, line, src: st === "hyakusho" ? "Wikipedia「宮座」（若衆・中老・乙名の区分。「宮座」の語自体は近世以後のもの）" : undefined };
}
// 一生の途中の転機：別の稼ぎ口の話（年・土地・身分で絞る）
function chCareerMid(s) {
  const o = careerOpts(s, 2, "mid");
  if (!o.length) return null;
  const lead = s.st === "genin" ? "主人の家で働きながら、ふと、このままでいいのかと考えました。" : s.st === "kuge" ? "家領の年貢は、今年も届きません。知り合いの公家から、別の暮らし方の話を聞きました。" : isBuke(s) ? "京の知り合いから、別の奉公の口があると知らせが来ました。" : "知り合いから、別の稼ぎ口の話を持ちかけられました。";
  o.push({ label: "今の暮らしを続ける", desc: "変えない", apply: () => ["話は断りました。今の暮らしにも、慣れた良さがあります。"] });
  return branch(s, "人生の分岐点 ― 転機", "数えで" + (s.age + 1) + "。" + lead, o);
}
// 家督のあと：家業を続けるか、家は守りつつ別の道に進むか（一人前を過ぎて家を継いだ跡取りに一度だけ）
function chIeCareer(s) {
  const paths = careerPaths(s, "heir");
  if (!paths.length) return null;
  const t = tradeOpt(s);
  return branch(s, "家督のあと ― 家業と、ほかの道", "家を継ぎました。家の仕事（" + curLabel(s) + "）を続けますか。それとも、家の名と財は守りつつ、別の道に進みますか。", [
    { label: "家業を続ける", desc: t.label, apply: () => ["家業を続けることにしました。先代のやり方を、しばらくはなぞってみます。"] },
    { label: "家は守りつつ、別の道に進む", desc: "家の名と財は持ったまま、身分や職が変わる", apply: (st) => {
      const o = careerOpts(st, 4, "heir");
      o.push({ label: "やはり家業を続ける", desc: "変えない", apply: () => ["考え直して、家業を続けることにしました。"] });
      st.queue.unshift(branch(st, "家督のあと ― どの道に進むか", "家の名と財は守ったまま、どの道に進みますか。", o));
      return ["家の名と財は守ったまま、別の道を探すことにしました。"];
    } }
  ]);
}
function chMarry(s) {
  const m = s.sex === "m", upper = isNoble(s) || isBuke(s);
  let lead;
  if (s.st === "genin") lead = "主人が、あなたの結婚相手を決めてきました。";
  else if (upper) lead = m ? "ある家から、娘を嫁がせたいという話が来ました。仲人は、家同士の釣り合いばかり話しています。" : "ある家から、あなたを嫁に迎えたいという話が来ました。相手の顔は、まだ見たことがありません。";
  else lead = m ? "隣の村に、気になる相手ができました。祭りの夜に、少し話しました。" : "隣の村の男から、嫁に来てほしいという話がありました。";
  if (s.marriages > 0) lead = (s.flags.lastLoss === "divorce" ? "連れ合いと別れてしばらく経ちました。" : "連れ合いを亡くしてしばらく経ちました。") + lead;
  return branch(s, "結婚", lead, [
    { label: s.st === "genin" ? "従う" : (s.marriages > 0 ? "再婚する" : "結婚する"), desc: "子ができ、家が続く。出産は命がけ", apply: (st) => {
      const again = st.marriages > 0;
      st.married = true; st.spouseAlive = true; st.marriages++; st.flags.widowedAt = null; st.flags.marryAge = st.age;
      const spSt = ["ashigaru", "furo", "so"].includes(st.st) ? "hyakusho" : (st.st === "kouzoku" ? "kuge" : st.st);
      st.spouse = { nm: adultNm(spSt, st.sex === "m" ? "f" : "m", st.year - 20, st.region, { ord: Math.floor(R() * 3) }) };
      (st.spouses = st.spouses || []).push(spouseName(st));
      const who = "相手は「" + spouseName(st) + "」。";
      if (again && st.st !== "genin") return ["新しい連れ合いと所帯を持ちました。この時代、再婚はまったく珍しくありません。" + who];
      if (st.st === "genin") return ["主人の決めた相手と夫婦になりました。生まれる子も、主人のものになります。" + who];
      if (upper) return [(m ? "嫁を迎えました。輿入れの行列に、家の格が表れます。" : "輿に乗って、相手の家に嫁ぎました。") + who];
      if (st.st === "so") return ["妻を迎えました。浄土真宗では、坊主の妻を坊守と呼びます。" + who];
      return ["夫婦になりました。祝いの酒は、" + (isRural(st) ? "村の皆" : "近所の皆") + "で飲み干しました。" + who];
    } },
    { label: s.st === "genin" ? "拒む" : "見送る", desc: "まだ一人でいる", apply: (st) => {
      if (st.st === "genin") { adj(st, { hp: -6, en: -3 }); return ["拒みました。主人の機嫌を損ね、食事を減らされました。"]; }
      return ["見送りました。"];
    } }
  ], s.st === "genin" ? "Wikipedia「下人」（息子は父の、娘は母の身分を継いで主人に所有されたという、1587年のマニラでの証言）" : undefined);
}

// 地域の大事件と、庶民の決断
function tokusei(s, kind) {
  // 徳政：借りが消える（貸していた分も消える）
  const had = s.wealth < 0;
  if (had) s.wealth = 0;
  if (s.loans > 0) { s.loans = 0; log(s, "徳政で、貸していた銭の証文が、ただの紙になりました。", "bad"); }
  s.flags.tokuseiY = s.year;
  return had;
}
function regionBranch(s) {
  const y = s.year, r = s.region, f = s.flags, m = s.sex === "m";
  const kinaiish = r === "kinai" || r === "kyo";
  // 観応の半済令（1352）
  if (y === 1352 && s.st === "hyakusho" && kuniIs(s, "近江") && !f.rb1352) {
    f.rb1352 = 1;
    return branch(s, "人生の分岐点 ― 半済", "守護の使いが来て、今年の年貢の半分は兵粮料として守護に納めよと言います。荘園領主の代官は、全部こちらへ納めよと言っています。", [
      { label: "守護の使いに半分を渡す", desc: "代官ににらまれる", apply: (st) => { adj(st, { w: -0.3 * sc(st), en: -1 }); return ["守護の使いに半分を渡しました。代官は、帳面に何か書き込んでいました。"]; } },
      { label: "代官に全部を納める", desc: "守護の兵ににらまれる", apply: (st) => { if (R() < 0.4) { adj(st, { w: -0.6 * sc(st), hp: -4 }); return ["代官に全部を納めました。その秋、守護の兵が来て、蔵の米を兵粮だと言って持っていきました。"]; } return ["代官に全部を納めました。"]; } },
      { label: "村の寄合で決めてもらう", desc: "縁↑ 結果は寄合しだい", apply: (st) => { adj(st, { en: 2 }); return ["寄合で話し合い、村として半分ずつ渡すことにしました。どちらからも少しずつ恨まれる、いちばん穏やかなやり方です。"]; } }
    ], "Wikipedia「半済令」（1352年、近江・美濃・尾張の本所領を対象に、その年の収穫に限り守護に年貢半分の徴発を認めた）");
  }
  // 正長の土一揆（1428）
  if (y === 1428 && (kinaiish || s.st === "bashaku") && !f.rb1428 && (s.st !== "machishu" || tierId(s) === "poor" || s.wealth < 0)) {
    f.rb1428 = 1;
    return branch(s, "人生の分岐点 ― 正長の土一揆", "近江の坂本や大津の馬借が、徳政（借りの帳消し）を求めて立ち上がりました。一揆の群れが、京の酒屋や土倉、寺を襲いに行くそうです。" + (s.wealth < 0 ? "あなたにも、借りがあります。" : ""), [
      { label: "一揆に加わる", desc: "借りが消えるかも。討たれる危険", apply: (st) => { addRisk(st, 0.03, "正長の土一揆で討たれて", "管領の兵が、思ったより早く来ました。"); st.flags.ikki = (st.flags.ikki || 0) + 1; const had = tokusei(st); adj(st, { w: R() < 0.4 ? 0.8 : 0, en: 2, toku: -1 }); return ["一揆に加わり、土倉に押し入って証文を破り捨てました（私徳政）。" + (had ? "あなたの借りの証文も、その中にありました。" : "")]; } },
      { label: "加わらない", desc: "何も起きない", apply: (st) => { adj(st, { en: -1 }); return ["加わりませんでした。家の戸を閉めて、通り過ぎる一揆の声を聞いていました。"]; } }
    ], "Wikipedia「正長の土一揆」（尋尊『大乗院日記目録』「日本開白以来、土民の蜂起、是初めなり」）");
  }
  // 嘉吉の徳政一揆（1441）
  if (y === 1441 && (kinaiish || s.st === "bashaku") && !f.rb1441 && (s.st !== "machishu" || tierId(s) === "poor" || s.wealth < 0)) {
    f.rb1441 = 1;
    return branch(s, "人生の分岐点 ― 嘉吉の徳政一揆", "将軍が殺され、幼い跡継ぎが立ちました。代替わりには徳政を、と馬借や百姓が立ち上がり、地侍に率いられて京を取り囲もうとしています。", [
      { label: "一揆に加わる", desc: "徳政令が出るかも。討たれる危険", apply: (st) => { addRisk(st, 0.025, "嘉吉の徳政一揆で討たれて", "一揆が立てこもった東寺のあたりで、倒れました。"); st.flags.ikki = (st.flags.ikki || 0) + 1; const had = tokusei(st); adj(st, { en: 2 }); return ["一揆に加わり、京の出入り口を塞ぎました。数万人の群れでした。とうとう幕府が徳政令を出しました。" + (had ? "あなたの借りも、消えました。" : "")]; } },
      { label: "加わらない", desc: "それでも徳政令は出るかもしれない", apply: (st) => { const had = R() < 0.5 && tokusei(st); return ["加わりませんでした。" + (had ? "それでも徳政令が出て、あなたの借りも消えました。立ち上がった人のおかげです。" : "")]; } }
    ], "Wikipedia「嘉吉の徳政一揆」（1441年、京都・近江坂本の馬借を中心に農民が蜂起し、地侍が指導。数万人が京都を包囲し、幕府は徳政令を出した）");
  }
  // 寛正の飢饉（1460〜61）
  if ((y === 1460 || y === 1461) && r !== "kyo" && s.wealth < 2 * sc(s) && !f.rb1461 && ["hyakusho", "gyomin", "furo"].includes(s.st)) {
    f.rb1461 = 1;
    return branch(s, "人生の分岐点 ― 寛正の飢饉", "日照りと長雨と虫が、交代でやって来ました。村の蓄えは尽きました。京へ行けば、施しの粥があると噂されています。", [
      { label: "京へ行って施しを受ける", desc: "噂を信じる", apply: (st) => { st.region = "kyo"; st.st = "furo"; adj(st, { en: -2 }); addRisk(st, 0.12, "飢え（寛正の飢饉）", "粥の列は、六角堂の南から長く続いていました。あなたの番は、来ませんでした。"); return ["京へ向かいました。京には、同じ噂を信じた人々が数万人いました。"]; } },
      { label: "村に残って、草の根を掘る", desc: "体↓", apply: (st) => { adj(st, { hp: -8 }); addRisk(st, 0.06, "飢え（寛正の飢饉）", "最後に食べたのは、蕨の根を晒したものでした。"); return ["村に残り、山で草の根や木の実を探しました。"]; } }
    ], "Wikipedia「長禄・寛正の飢饉」（1461年正月、京には乞食が数万人。最初の2か月で8万2千の餓死者）");
  }
  // 応仁の乱（1467、京とその周辺）
  if (y === 1467 && r === "kyo" && !f.rb1467 && ["machishu", "furo", "geino", "genin"].includes(s.st) && s.st !== "genin") {
    f.rb1467 = 1;
    const o = [
      { label: "身内を頼って京を離れる", desc: "財↓↓ 命は助かりやすい", apply: (st) => { st.region = "kinai"; st.wealth *= 0.4; adj(st, { en: -2 }); return ["家財の大半を置いて、京を離れました。振り返ると、上京のほうから煙が上がっていました。"]; } },
      { label: "京に残る", desc: "火と足軽が危うい", apply: (st) => { addRisk(st, 0.05, "応仁の乱の兵火で", "火は、敵も味方も区別しませんでした。"); st.wealth *= 0.7; return ["京に残りました。隣の町は、昨日まで町でした。"]; } }
    ];
    if (m && s.age < 45) o.push({ label: "足軽の群れに加わる", desc: "稼ぎも死も近い", apply: (st) => { becomeAshigaru(st); return ["足軽の群れに加わりました。昨日まで隣にいた人たちと、同じ顔ぶれです。"]; } });
    return branch(s, "人生の分岐点 ― 応仁の乱", "細川と山名の軍勢が、京の町の真ん中で戦を始めました。屋敷も寺も燃えています。", o, "Wikipedia「応仁の乱」（1467〜1477年。京都が戦場となり荒廃した）");
  }
  // 山城国一揆（1485）
  if (y === 1485 && kuniIs(s, "山城") && !f.rb1485 && ["hyakusho", "kokujin"].includes(s.st)) {
    f.rb1485 = 1;
    return branch(s, "人生の分岐点 ― 山城国一揆", "畠山の両軍が居座る南山城で、国人や百姓が宇治の平等院に集まり、両軍に出て行けと迫ることになりました。", [
      { label: "平等院の集まりに加わる", desc: "縁↑↑ 掟づくりに関わる", apply: (st) => { st.flags.yamashiro = 1; adj(st, { en: 6 }); return ["平等院の評定に加わりました。国中の掟（国中掟法）を定め、両畠山の兵を国から追い出すことになりました。百姓の自分も、その場にいました。"]; } },
      { label: "様子を見る", desc: "何も起きない", apply: (st) => { adj(st, { en: -1 }); return ["様子を見ました。やがて国中の掟が定められ、両畠山の力は南山城から締め出されました。"]; } }
    ], "Wikipedia「山城国一揆」（1485年、南山城の国人や農民が平等院で評定し「国中掟法」を定め、三十六人衆による自治を8年間行った）");
  }
  // 加賀の一向一揆（1488）
  if (y === 1488 && kuniIs(s, "加賀") && !f.rb1488 && ["hyakusho", "kokujin", "gyomin"].includes(s.st)) {
    f.rb1488 = 1;
    return branch(s, "人生の分岐点 ― 加賀の一向一揆", "一向宗の門徒と国人たちが、守護の富樫政親を高尾城に囲んでいます。" + (s.flags.monto ? "道場の仲間も、みな出ていきます。" : "村の門徒たちが、あなたにも加われと言っています。"), [
      { label: "一揆に加わる", desc: "縁↑ 討たれる危険", apply: (st) => { st.flags.kaga = 1; st.flags.monto = 1; addRisk(st, 0.05, "高尾城の攻めで", "城からの矢は、念仏の声の方へ飛んできました。"); adj(st, { en: 5 }); return ["一揆に加わり、高尾城へ向かいました。十万とも二十万とも言われる人の群れの、ひとりです。" + gainKo(st, 3)]; } },
      { label: "家に残る", desc: "縁↓（門徒のあいだで）", apply: (st) => { adj(st, { en: -3 }); return ["家に残りました。高尾城が落ち、富樫政親が死んだと聞きました。"]; } }
    ], "Wikipedia「加賀一向一揆」（1488年、一向一揆が富樫政親を高尾城に攻め滅ぼした。以後1580年まで「百姓の持ちたる国」と呼ばれた）");
  }
  // 天文法華の乱（1536、京の法華門徒の町衆）
  if (y === 1536 && r === "kyo" && s.st === "machishu" && !f.rb1536) {
    f.rb1536 = 1;
    const o = [
      { label: "店をたたんで京を離れる", desc: "財↓↓", apply: (st) => { st.region = "kinai"; st.wealth *= 0.4; return ["店をたたんで京を離れました。延暦寺と六角の兵が京に攻め入り、法華宗の寺々は焼かれ、下京はすべて燃えたと聞きました。"]; } },
      { label: "町に残る", desc: "火が危うい", apply: (st) => { addRisk(st, st.flags.hokke ? 0.08 : 0.04, "天文法華の乱の兵火で", "下京は、ほとんど焼けました。"); st.wealth *= 0.6; return ["町に残りました。"]; } }
    ];
    if (s.flags.hokke && m) o.push({ label: "法華の寺を守って戦う", desc: "縁↑ とても危険", apply: (st) => { addRisk(st, 0.18, "天文法華の乱で討たれて", "寺の門は、半日ともちませんでした。"); adj(st, { en: 5, toku: 2 }); return ["法華の寺を守って戦いました。"]; } });
    return branch(s, "人生の分岐点 ― 天文法華の乱", "京の法華宗の町衆と、比叡山延暦寺が争っています。延暦寺の僧兵が京に攻め入ってくるという噂です。馬借たちは、京に通じる関所を塞いでしまいました。", o, "Wikipedia「天文法華の乱」（1536年。京都の法華宗勢力と延暦寺の争い）／「馬借」（天文法華の乱では、馬借が京都につながる関所を封鎖した）");
  }
  return null;
}
// 不作の翌春：端境期の決断
function chHunger(s) {
  const kid = s.children.find(c => c.alive && !c.out && s.year - c.y >= 6 && s.year - c.y <= 12);
  const o = [
    { label: "種籾に手をつける", desc: "今年は飢えずに済む。秋の実りが減る", apply: (st) => { adj(st, { hp: 5 }); st.flags.noSeedY = st.year; return ["種籾に手をつけました。今日を生きるために、秋を少し食べました。"]; } },
    { label: "山で木の実や草の根を探す", desc: "体↓ しのげるかどうか", apply: (st) => { if (R() < 0.6) { adj(st, { hp: -2 }); return ["山で木の実や草の根を探して、春をしのぎました。"]; } adj(st, { hp: -8 }); return ["山を歩き回りましたが、ほかの村の者も同じことを考えていました。"]; } },
    { label: "銭を借りて米を買う", desc: "今は財↑ 利息がかさむ", apply: (st) => { adj(st, { w: 1 }); st.flags.borrowDebt = (st.flags.borrowDebt || 0) + 1.4; return ["隣村の有徳人から銭を借りて、米を買いました。返すあてはありません。徳政の噂だけが、頼りです。"]; } }
  ];
  if (kid) o.push({ label: "子を寺に預ける", desc: "口が一つ減る。子は寺の小僧に", apply: (st) => { kid.out = true; kid.tera = 1; adj(st, { hp: 3, toku: 1 }); return ["子を寺に預けました。寺なら、少なくとも粥は出ます。別れ際、子は振り返りませんでした。"]; } });
  return branch(s, "人生の分岐点 ― 端境期", "去年の不作で、春のうちに蓄えが尽きました。秋の実りまで、まだ遠い。", o);
}
// 代官や守護の取り立て（惣村は逃散や強訴で抗った）
function chChosan(s) {
  return branch(s, "人生の分岐点 ― 代官の非法", "新しく来た代官が、決まりにない夫役と銭を取り立てています。寄合では、もう限界だという声ばかりです。", [
    { label: "村じゅうで逃散する", desc: "田を捨てて山にこもり、要求が通るのを待つ", apply: (st) => { st.flags.chosan = 1; adj(st, { hp: -4 }); if (R() < 0.5) { st.flags.guard = 6; adj(st, { en: 3 }); return ["村じゅうで山にこもりました（逃散）。田が荒れるのを嫌った領主が折れ、代官は替えられました。"]; } adj(st, { w: -0.6 * sc(st), en: 1 }); return ["村じゅうで山にこもりました（逃散）。ひと月して村に戻ると、田は荒れ、取り立ては元のままでした。"]; } },
    { label: "惣の連署で、領主に訴え出る", desc: "危険な賭け。うまくいけば代官は替わる", apply: (st) => { if (R() < 0.35) { st.flags.guard = 6; adj(st, { en: 4 }); return ["村のおとなたちと連署して、荘園の領主に訴え出ました。代官は替えられました。"]; } adj(st, { en: -2, hp: -4 }); addRisk(st, 0.01, "訴えの見せしめに", "訴状の筆頭に名があったので。"); return ["訴えは取り上げられませんでした。代官の手下が、村を見回るようになりました。"]; } },
    { label: "耐える", desc: "財↓", apply: (st) => { adj(st, { w: -0.8 * sc(st), hp: -3 }); return ["耐えることにしました。次の代官が、ましだとは限りません。"]; } }
  ], "Wikipedia「逃散」「惣村」（惣村は支配者に対して一揆を結び、強訴や逃散を行った）");
}
function chEscape(s) {
  return branch(s, "人生の分岐点 ― 借銭", "借銭が膨らみ、返せる見込みがありません。貸した側は、田と家を差し押さえると言っています。", [
    { label: "夜のうちに逃げる（欠落）", desc: "流れ者になる。借りも家も置いていく", apply: (st) => {
      st.st = "furo"; st.wealth = 0; st.region = pick(["kyo", "kinai", "togoku", "saigoku", "kyushu", "hokuriku"].filter(r => r !== st.region));
      adj(st, { en: -8 });
      return ["夜のうちに村を抜け出し、" + REGION[st.region] + "へ流れました。"];
    } },
    { label: "身を売って、下人になる", desc: "借りは消える。自由も消える", apply: (st) => { st.st = "genin"; st.wealth = 0; adj(st, { en: -5 }); return ["借りの代わりに、身を差し出しました。今日からあなたは、ある名主の家の下人です。証文には、あなたの値段が書いてあります。"]; }, src: "Wikipedia「下人」（売買・譲渡・相続の対象とされた）" },
    { label: "徳政を待つ", desc: "このまま耐える。徳政が出れば消える", apply: (st) => { adj(st, { hp: -4 }); return ["耐えて、徳政を待つことにしました。利息のほうが、徳政より先に来ます。"]; } }
  ]);
}
function chSick(s) {
  return branch(s, "病床にて", "重い病で、起き上がれなくなりました。枕元の僧が、出家を勧めています。", [
    { label: "出家する（臨終出家）", desc: "徳↑↑ 死んだら往生しやすい", apply: (st) => { st.flags.rinju = 1; shukke(st, false); adj(st, { hp: 8 }); return ["病床で髪を下ろし、出家しました（臨終出家）。極楽への、駆け込みです。"]; } },
    { label: "まだ俗世に未練がある", desc: "生きる気力で治す", apply: (st) => { adj(st, { hp: R() < 0.5 ? 10 : 2 }); return ["出家を断りました。まだやり残したことがあります。具体的には特に思いつきませんが。"]; } }
  ]);
}
// 百姓が侍になる（地侍）
function chRise(s) {
  return branch(s, "人生の分岐点 ― 侍になる", "蔵には米と銭があり、村では一目置かれています。近くの国人が、被官として仕えないかと誘ってきました。", [
    { label: "国人と主従を結び、侍になる", desc: "地侍になる。戦にも出る", k: "rise", apply: (st) => { st.st = "kokujin"; st.flags.risen = 1; st.nm.uji = st.nm.uji || pick(NM.myoji); adj(st, { en: 6 }); return ["国人と主従の縁を結び、侍の身分になりました。名字も名乗ることにしました。「" + st.nm.uji + "」。田も、これまでどおり耕します。"]; }, src: "Wikipedia「地侍」（名主などの有力百姓が、守護大名や国人と主従関係を結んで侍身分を得た）" },
    { label: "百姓のままでいい", desc: "目立つと、戦に引っぱり出される", apply: () => ["百姓のままでいることにしました。侍になれば、戦にも出なければなりません。"] }
  ]);
}
// 守護代の下剋上
function chGekokujo(s) {
  return branch(s, "人生の分岐点 ― 下剋上", "主家の守護は京にいて、領国のことはあなた任せです。国人たちが、あなたを担いで主家を追い出そうと言っています。", [
    { label: "主家を追い、国を奪う", desc: "成功すれば戦国の大名。失敗すれば…", apply: (st) => {
      if (R() < 0.45 + st.en / 400) { st.flags.sengoku = 1; st.flags.gekokujo = "ok"; st.wealth = st.wealth * 1.8 + 30; adj(st, { en: 10, toku: -4 }); return ["主家の代官を追い出し、国を手に入れました。守護は守護代に実権を奪われる――世の人はこれを下剋上と呼びます。"]; }
      st.flags.gekokujo = "fail"; adj(st, { en: -12 }); addRisk(st, 0.45, "下剋上にしくじって", "担いだ国人たちは、翌朝には向こう側にいました。"); return ["兵を挙げましたが、国人たちの足並みはそろいませんでした。"];
    }, src: "Wikipedia「下剋上」（公家は武家に、将軍は管領に、守護は守護代にと下位の者に実権を奪われた）" },
    { label: "主家に忠義を尽くす", desc: "縁↑ 国人たちは不満", apply: (st) => { st.flags.gekokujo = "loyal"; adj(st, { en: 3 }); return ["主家に忠義を尽くすと答えました。国人たちは、黙って帰っていきました。"]; } },
    { label: "返事をしない", desc: "何も起きない。たぶん", apply: (st) => { st.flags.gekokujo = "none"; return ["返事をしませんでした。返事をしないのも、返事のうちです。"]; } }
  ]);
}
// 家督争い（武家の当主の死）
function chKatoku(s) {
  return branch(s, "人生の分岐点 ― 家督", "父が亡くなり、家督を誰が継ぐかで家中が割れています。兄弟の後ろには、それぞれ別の家臣がついています。", [
    { label: "家督を継ぐと名乗り出る", desc: "当主になる。争いになれば危うい", apply: (st) => { st.flags.katoku = 1; if (R() < 0.35 - Math.min(0.2, (st.ko || 0) / 150)) { addRisk(st, 0.12, "家督争いで討たれて", "兄弟の家臣が、夜に来ました。"); adj(st, { en: -3 }); return ["家督を継ぐと名乗り出ました。兄弟の側の家臣たちは、館に戻ってきませんでした。"]; } adj(st, { en: 6, w: 4 * sc(st) }); return ["家督を継ぎました。今日から、あなたが当主です。"]; } },
    { label: "兄弟に譲る", desc: "縁↓ 命は助かりやすい", apply: (st) => { st.flags.katokuNo = 1; adj(st, { en: -4 }); return ["家督を兄弟に譲りました。家臣の何人かが、あからさまにがっかりしていました。"]; } },
    { label: "出家して争いから身を引く", desc: "徳↑↑", apply: (st) => shukke(st, false) }
  ], "Wikipedia「長禄・寛正の飢饉」（畠山氏の家督争い、斯波氏の長禄合戦）／「応仁の乱」");
}
// 足軽のその後
function chAshigaruEnd(s) {
  return branch(s, "人生の分岐点 ― 足軽のその後", s.year >= 1477 && s.year <= 1479 ? "京の戦が終わりました。西軍の陣は引き払われ、足軽を雇う者もいなくなりました。" : "足軽として何年か生き延びました。この先、どうしますか。", [
    { label: "村に帰る", desc: "百姓に戻る", apply: (st) => { st.st = "hyakusho"; st.region = st.birthRegion === "kyo" ? "kinai" : st.birthRegion; adj(st, { en: -2 }); return ["村に帰りました。足軽のころの話は、誰にもしませんでした。"]; } },
    { label: "武家に仕えて若党になる", desc: "腕っぷしだけが頼り", apply: (st) => { becomeRodo(st); st.flags.koOff = st.ko || 0; return ["腕を見込まれ、ある国人の若党になりました。足軽のころの手柄は、新しい主人には関係ありません。"]; } },
    { label: "次の戦を探す", desc: "足軽のまま", apply: (st) => { st.flags.ashiY = st.year; return ["次の戦を探すことにしました。戦は、どこかにはあります。"]; } }
  ]);
}

/* ---------------- 立身：立場の段と、次の段までの道のり ---------------- */
// 侍（若党・地侍・国人）と足軽は、小競り合いで武功を立てると取り立ての話が来る。百姓は財で「おとな」から地侍へ、町衆は店を構えて月行事へ。
// 次の段まであとどれだけかを、いつも見せる。武功の数・段の境目・確率はゲーム上の設定
// 段の境目は、取り立てが簡単すぎないように高めにしてある（釣り合いの調整）
const RISE_BUSHI = [12, 50, 95], RISE_ASHI = [12, 40];
const JIZA_STEP = [16, 32]; // 地侍の段の途中の取り立て：給人・主家の代官
const isBushiMan = (s) => s.st === "kokujin" && s.sex === "m";
function daikanInc(s) { return s.flags.daikan === "kibishi" ? 4 : s.flags.daikan ? 2.5 : 0; }
function bushiStep(s) { const f = s.flags; return f.jushin ? 3 : f.rodo ? 0 : (f.lord || tierId(s) === "kokujin") ? 2 : 1; }
function bushiName(s, i, plain) {
  if (i === undefined) i = bushiStep(s);
  if (i === 0) return "若党";
  if (i === 1) return (s.year >= 1400 ? "地侍" : "侍") + (s.flags.chigyo && !plain ? "（給人）" : "");
  if (i === 2) return s.year >= 1467 ? "城持ちの国人" : "国人領主";
  return (s.year >= 1467 ? "大名家" : "守護家") + "の重臣（寄親）";
}
// 武功は通算で数える。別の道から移ってきたときは、その段の入り口から数え直す（koOff）
function koCur(s) { return Math.max(0, Math.floor((s.ko || 0) - (s.flags.koOff || 0))); }
function riseInfo(s) {
  if (!s || !s.alive || s.age < 15) return null;
  const f = s.flags;
  if (isBushiMan(s)) {
    const i = bushiStep(s), cur = koCur(s);
    if (i >= 3 || (i === 2 && f.jushinNo)) return { name: bushiName(s, i), next: null, metric: "功", cur };
    if (i === 1 && !f.chigyo) return { name: bushiName(s, 1), next: "給人（知行取り）", metric: "功", cur, need: JIZA_STEP[0], how: "小競り合いの武功と、主家への奉公（使者・普請・年貢の催促・被官の務め）で功を積む" };
    if (i === 1 && !f.daikan) return { name: bushiName(s, 1), next: "主家の代官", metric: "功", cur, need: JIZA_STEP[1], how: "小競り合いの武功と、主家への奉公で功を積む。代官になると主家の所領を預かる" };
    return { name: bushiName(s, i) + (i === 1 && f.daikan ? "・代官" : ""), next: bushiName(s, i + 1, true), metric: "功", cur, need: RISE_BUSHI[i], how: "小競り合いや城の番で手柄を立て、主家への奉公を重ねる。先駆けするほど武功は大きい。取り立てには安堵状の礼銭も要り、話が立ち消えになることもある" };
  }
  if (s.st === "ashigaru") {
    const i = f.ashiTaisho ? 1 : 0, cur = koCur(s);
    if (f.ashiTop) return { name: "足軽大将", next: null, metric: "武功", cur };
    return { name: i ? "足軽大将" : "足軽", next: i ? "給人（知行取りの侍）" : "取り立て（足軽大将か若党）", metric: "武功", cur, need: RISE_ASHI[i], how: "放火や夜討ち、小競り合いで手柄を立てる" };
  }
  if (s.st === "hyakusho") {
    const otona = tierId(s) === "otona" || f.otona;
    if (!otona) return { name: s.sex === "m" && s.age < 30 ? "百姓（若衆）" : "百姓", next: "村のおとな（乙名）", metric: "財", cur: Math.max(0, s.wealth), need: WS.otona, how: "財が" + WS.otona + "貯まると、名主職を買い取る話が来る（数え21から。「財を使う」からも買える）。数え36を過ぎて縁が厚ければ（40ほど）、寄合で選ばれることもある" };
    if (s.sex === "m" && s.year >= 1400 && !f.riseAsked) return { name: "村のおとな（乙名）", next: "地侍", metric: "財", cur: Math.max(0, s.wealth), need: WS.jiza, how: "財が貯まると、国人から被官にならないかと誘いが来る" };
    return { name: "村のおとな（乙名）", next: null };
  }
  const r2 = riseInfo2(s);
  if (r2 && r2.next && r2.key && REI[r2.key] && r2.how) { const c = reiCost(s, r2.key); if (c > 0) r2.how += "。届いたときに、" + REI[r2.key].what + "（財 " + fmtW(c) + "ほど）も要る。積んでも通らないことがある"; }
  return r2;
}
// 武功を得る。次の段に届いたら、翌年に取り立ての話が来る
function gainKo(s, n) {
  if (!(n > 0) || !(isBushiMan(s) || s.st === "ashigaru")) return "";
  const e = (s.plan && s.plan.eff) || {};
  n = Math.round(n * (isBushiMan(s) && bushiStep(s) >= 2 ? 1.25 : 1) * (1 + (e.ko || 0)));
  s.ko = (s.ko || 0) + n;
  const i = riseInfo(s);
  if (i && i.need && koCur(s) >= i.need) { if (s.flags.risePending) return "（功 +" + n + "）"; s.flags.risePending = 1; return "（功 +" + n + "。働きが、上の者の耳に入ったようです）"; }
  return i && i.need ? "（功 +" + n + "。「" + i.next + "」まで、あと " + Math.max(0, i.need - koCur(s)) + "）" : "（功 +" + n + "）";
}
// 足軽から侍へ（知行取りの給人。地侍の段の途中から数える）
function ashiToBushi(s) {
  s.st = "kokujin"; s.flags.rodo = 0; s.flags.ashiUp = 1; s.flags.chigyo = (s.flags.chigyo || 0) + 1;
  s.flags.koOff = (s.ko || 0) - RISE_BUSHI[0];
  s.nm.uji = s.nm.uji || pick(NM.myoji);
  if (s.region === "kyo") s.region = s.birthRegion === "kyo" ? "kinai" : s.birthRegion;
}
// 取り立て：褒美を選ぶ
function chRisshin(s) {
  const f = s.flags;
  f.risePending = 0;
  // 運：取り立ての話が立ち消えになることもある。侍の取り立てには、安堵状の礼銭も要る
  if (isBushiMan(s) && R() < 0.25) {
    const i0 = riseInfo(s); if (i0 && i0.need) f.koOff = (s.ko || 0) - Math.floor(i0.need * 0.7);
    const ng = pick([["取り立ての話がまとまりかけたところで、主家の当主が急に亡くなりました。話は、跡目争いの騒ぎのなかに消えました。"], ["取り立ての話は、主家の奉行人のところで止まりました。礼銭を持って行った別の侍の話が、先に通ったそうです。", SRC_REI], ["取り立ての話が来ましたが、主家の重臣のひとりが「あの者は、まだ早い」と言ったそうです。"]]);
    return branch(s, "取り立て ― 沙汰止み", ng[0], [{ label: "次の機会を待つ", desc: "武功を積み直す", apply: () => ["次の機会を待つことにしました。"] }], ng[1]);
  }
  const b = chRisshin0(s);
  if (isBushiMan(s) && bushiStep(s) >= 1 && !f.rodo) { const i1 = riseInfo(s); if (i1 && i1.need) return reiWrap(s, b, { key: "bushi", need: i1.need }); }
  return b;
}
function chRisshin0(s) {
  const f = s.flags;
  if (s.st === "ashigaru" && !f.ashiTaisho) return branch(s, "取り立て ― 足軽の働き", "あなたの働きが、陣の中で噂になっています。仲間の足軽を集めて率いないかという話と、ある国人が若党として召し抱えたいという話が、同時に来ました。", [
    { label: "足軽を集めて、足軽大将になる", desc: "以後、稼ぎ↑ 武功↑ 小競り合いが増える 討たれやすい", k: "rise", apply: (st) => { st.flags.ashiTaisho = 1; st.flags.ashiY = st.year; adj(st, { en: 4, w: 1.5 }); return ["仲間の足軽を集め、その頭になりました。足軽大将です。応仁の乱の骨皮道賢は、三百人ほどを率いて放火と後方の攪乱を受け持ちました。日記にその名が見えるのは、討たれるまでの六日間だけです。"]; } },
    { label: "国人の若党として召し抱えられる", desc: "以後、稼ぎが安定する 侍への道", k: "rise", apply: (st) => { becomeRodo(st); st.flags.koOff = st.ko || 0; adj(st, { en: 3 }); return ["ある国人に、若党として召し抱えられました。槍は、借り物ではなく主人から渡されたものになりました。"]; } }
  ], "Wikipedia「骨皮道賢」（足軽大将。約300人の配下で放火や後方攪乱を担当。禅僧の日記に見える活躍は6日間）");
  if (s.st === "ashigaru") return branch(s, "取り立て ― 足軽大将から侍へ", "あなたの足軽たちの働きを見ていた大将が、知行を与えて家臣にしたいと言ってきました。土地を持つ侍は「給人」と呼ばれます。", [
    { label: "知行を受けて、給人になる", desc: "以後、毎年の実り↑ 侍になる", k: "rise", apply: (st) => { ashiToBushi(st); st.flags.chigyo++; adj(st, { en: 5 }); return ["知行を受け、侍に取り立てられました。名字は「" + st.nm.uji + "」。わずかな土地ですが、あなたの土地です。戦国時代には、知行地を持たない者は下級の武士と見なされました。"]; } },
    { label: "胴丸と馬を賜って、侍になる", desc: "以後、戦で討たれにくい 侍になる", k: "rise", apply: (st) => { ashiToBushi(st); st.flags.doumaru = 1; st.flags.goodHorse = 1; adj(st, { en: 4 }); return ["胴丸と馬を賜り、侍に取り立てられました。名字は「" + st.nm.uji + "」。足軽のころは、鎧などありませんでした。"]; } },
    { label: "足軽大将のままでいる", desc: "財↑ 主を選ばずにすむ", apply: (st) => { st.flags.ashiTop = 1; adj(st, { w: 3 }); return ["断りました。足軽大将は、払いのいいほうに付けます。払いの悪いほうに付いた日のことは、考えないことにしています。"]; } }
  ], "Wikipedia「給人」（室町時代から江戸初頭、領地を持つ武士。戦国時代には知行地を持たず俸禄を受ける武士は下級とみなされた）／「胴丸」（もとは徒歩の下級武士の鎧）");
  const i = bushiStep(s), my = s.year >= 1467 ? "大名" : "守護";
  if (i === 0) return branch(s, "取り立て ― 若党から" + bushiName(s, 1, true) + "へ", "主人が、これまでの働きに報いると言います。若党から、一人前の侍として取り立てられます。褒美を選べます。", [
    { label: "わずかな知行を賜る", desc: "以後、毎年の実り↑ 給人になる", k: "rise", apply: (st) => { st.flags.rodo = 0; st.flags.rodoUp = 1; st.flags.chigyo = (st.flags.chigyo || 0) + 1; st.nm.uji = st.nm.uji || pick(NM.myoji); adj(st, { en: 4, w: 2 }); return ["若党から、一人前の侍に取り立てられました。主人から、わずかな知行を賜りました。名字は「" + st.nm.uji + "」。土地を持つ侍は、給人と呼ばれます。"]; } },
    { label: "主人の胴丸と馬を賜る", desc: "以後、戦や私闘で討たれにくい", k: "rise", apply: (st) => { st.flags.rodo = 0; st.flags.rodoUp = 1; st.flags.doumaru = 1; st.flags.goodHorse = 1; st.nm.uji = st.nm.uji || pick(NM.myoji); adj(st, { en: 4 }); return ["若党から、一人前の侍に取り立てられました。主人から胴丸と馬を賜りました。名字は「" + st.nm.uji + "」。胴丸は、もとは徒歩の侍の鎧です。今のあなたに、ちょうどいい。"]; } }
  ], "Wikipedia「給人」「胴丸」");
  if (i === 1 && !f.chigyo) return branch(s, "取り立て ― 給人へ", "主家が、これまでの働きと奉公に報いると言います。知行（領地）を宛行われ、給人として家臣の列に加わります。", [
    { label: "知行を宛行われる", desc: "以後、毎年の実り↑", k: "rise", apply: (st) => { st.flags.chigyo = (st.flags.chigyo || 0) + 1; adj(st, { en: 3 }); st.wealth += 1.5 * sc(st); return ["知行を宛行われ、給人になりました。小さな村の年貢の一部が、毎年あなたに入ります。"]; } },
    { label: "知行は小さくてよいので、主家の館に詰める", desc: "縁↑↑ 主家の覚えがよくなり、奉公の功が積もりやすい", k: "rise", apply: (st) => { st.flags.chigyo = (st.flags.chigyo || 0) + 1; st.flags.tsume = 1; adj(st, { en: 7 }); return ["わずかな知行を受け、主家の館に詰めることになりました。主家の顔を、毎日見ることになります。"]; } }
  ], "Wikipedia「給人」（室町時代から江戸初頭、領地を持つ武士）／「被官」（守護に従属する国人。国人も庶家や地侍を被官とした）");
  if (i === 1 && !f.daikan) return branch(s, "取り立て ― 主家の代官", "主家が、所領の一つを預ける代官を任せたいと言ってきました。年貢を集め、村の揉め事を裁き、主家に納めます。", [
    { label: "年貢をきっちり取り立てる", desc: "財↑↑ 主家の覚え↑ 村には恨まれる 徳↓", k: "rise", apply: (st) => { st.flags.daikan = "kibishi"; adj(st, { en: 3, toku: -3 }); st.wealth += 3 * sc(st); return ["代官を任されました。年貢は、決まりどおりに一粒残らず取り立てることにしました。主家は満足しています。村の者は、あなたが通ると黙ります。"]; } },
    { label: "村と折り合いをつけて取り立てる", desc: "縁↑↑ 財↑ 村に慕われる", k: "rise", apply: (st) => { st.flags.daikan = "odayaka"; adj(st, { en: 6, toku: 2 }); st.wealth += 1.5 * sc(st); return ["代官を任されました。凶作の年は待ち、豊作の年にしっかり取る、と村と約束しました。主家への納めは少し遅れがちです。"]; } }
  ], "Wikipedia「代官」（君主・領主に代わって任地の事務を司る者。中世以降の武家政権の役職）");
  if (i === 1) return branch(s, "取り立て ― " + bushiName(s, 2, true) + "へ", "近隣の侍たちのあいだで、あなたの名が知られるようになりました。被官になりたいという村の地侍が、館を訪ねてきます。主家も、新しい所領を与えると言っています。", [
    { label: "城館を構え、被官を抱える", desc: "以後、実り↑ 武功↑（被官も働く）「城の普請」の過ごし方", k: "rise", apply: (st) => { st.flags.lord = 1; st.flags.shiro = 1; st.flags.yashiki = 1; adj(st, { en: 5 }); return ["堀と土塁をめぐらせた城館を構え、村の地侍たちを被官に抱えました。国人とは、こうして被官を抱えて力をつけた在地の領主です。被官たちの食い扶持も、あなたが持ちます。"]; } },
    { label: "新恩の所領を賜る", desc: "以後、毎年の実り↑↑", k: "rise", apply: (st) => { st.flags.lord = 1; st.flags.chigyo = (st.flags.chigyo || 0) + 2; adj(st, { en: 4 }); st.wealth += 2 * sc(st); return ["新しい所領を賜りました。恩賞として新たに土地を与えることを、新恩給与といいます。あなたも、村をいくつか治める身になりました。"]; } }
  ], "Wikipedia「国人」（領内の地侍を被官化して軍事力を得た）／「軍忠状」（軍功に対して新領地を恩賞として与える新恩給与）");
  return branch(s, "取り立て ― 重臣の列へ", "主家の" + my + "が、あなたを重臣の列に加え、寄親として近隣の地侍たちを寄子に預けたいと言ってきました。" + (s.year >= 1467 ? "国人の多くは、こうして戦国大名の家臣団に組み込まれていきました。" : ""), [
    { label: "引き受け、寄子を預かる", desc: "縁↑↑ 実り↑ 主家の戦に必ず出る", k: "rise", apply: (st) => { st.flags.jushin = 1; adj(st, { en: 8 }); st.wealth += 3 * sc(st); return ["重臣の列に加わり、寄子の地侍たちを預かる寄親になりました。寄子に与える所領も、主家から預かります。寄子の喧嘩の後始末も、あなたの仕事です。"]; } },
    { label: "断り、独り立ちの国人でいる", desc: "今のまま。主家の顔が少し曇る", apply: (st) => { st.flags.jushinNo = 1; adj(st, { en: -2 }); return ["断りました。主家の家臣になれば、主家の戦は全部あなたの戦です。国人どうしで一揆を結んでいるほうが、気楽です。"]; } }
  ], "Wikipedia「寄親・寄子」（守護大名や戦国大名は有力武士を寄親として、寄子に与える所領〈寄子給〉を与えることもあった）／「国人」");
}
// 小競り合い：先駆けすれば武功は大きいが、討たれやすい
function warEra(y) { return (y >= 1336 && y <= 1392) || (y >= 1467 && y <= 1590); }
function fightP(s) {
  if (!(isBushiMan(s) || s.st === "ashigaru") || s.age < 16 || s.age > 60) return 0;
  let p = warEra(s.year) ? 0.4 : 0.2;
  if (yearTags(s).has("war")) p = Math.max(p, 0.55);
  if (s.st === "ashigaru") p += 0.1;
  if (s.flags.ashiTaisho || s.flags.jushin) p += 0.06;
  if (s.plan && s.plan.eff.ko) p += 0.08;
  return Math.min(p, 0.7);
}
function chGunchu(s, kubi) {
  return branch(s, "軍忠状", "戦が終わりました。" + (kubi ? "首を取った" : "傷を負った") + "ことを軍忠状に書いて大将の奉行所に差し出し、証判をもらっておけば、後日の恩賞の証拠になります。同じ場で戦った者の名を、証人として書き添えます。傷を負ったことも、手柄のうちです。", [
    { label: "ありのままに書く", desc: "武功↑ 確か", apply: (st) => { st.flags.gunchu = (st.flags.gunchu || 0) + 1; return ["ありのままに書いて差し出しました。大将の花押と「一見了」の文字が書き添えられて、戻ってきました。" + gainKo(st, 2)]; } },
    { label: "首をもうひとつ、書き足す", desc: "武功↑↑ ばれれば縁↓↓", apply: (st) => {
      if (R() < 0.55) { st.flags.gunchu = (st.flags.gunchu || 0) + 1; adj(st, { toku: -1 }); return ["首をひとつ書き足して差し出しました。証判は、すんなり下りました。" + gainKo(st, 5)]; }
      adj(st, { en: -7 }); return ["首をひとつ書き足して差し出しました。証人に名を書いた者が、そんな首は見ていないと言いました。証判は下りず、陣中であなたの名は笑い話になりました。"];
    } },
    { label: "書かずにおく", desc: "何も起きない", apply: () => ["軍忠状は書きませんでした。手柄は、あなたの胸の中にだけ残りました。"] }
  ], "Wikipedia「軍忠状」（軍忠の事実と同所で戦った者の名を書き、統括者が花押と「一見了」「承了」などを書き添えて効力が生じた。負傷や戦死も手柄とされた）");
}
function fightOutcome(s, lvl, k) {
  const f = s.flags, ashi = s.st === "ashigaru";
  f.fights = (f.fights || 0) + 1;
  if (lvl === 3) f.sakigake = (f.sakigake || 0) + 1;
  const prot = (f.goodHorse ? 0.85 : 1) * (f.doumaru ? 0.8 : 1) * (s.plan && s.plan.eff.war ? 0.85 : 1);
  const riskP = [0, 0.004, 0.018, 0.048][lvl] * hpMult(s) * prot * (ashi ? 1.2 : 1);
  if (R() < riskP) {
    const d = f.ashiTaisho ? ["囲みを抜けようと、女の着物をかぶって逃げましたが、見破られました。骨皮道賢と同じ手でした。", "配下の足軽は、払いのいい敵方に移っていました。"] : ashi ? ["足軽の名は、首帳にも載りません。", "取った鍋を背負ったままでした。"] : ["名乗りを上げた次の瞬間でした。", "足軽の槍は、名乗りを聞いてくれませんでした。", "首を取ったつもりが、取られる側でした。"];
    addRisk(s, 1, k.t + "で討たれて", pick(d));
    return [lvl === 3 ? "真っ先に斬り込みました。深手を負いました。" : "戦いの中で、深手を負いました。"];
  }
  if (lvl === 1) {
    const r = R();
    if (r < 0.25 && !ashi) { adj(s, { en: -2 }); return ["後ろに控えていました。あとで、後ろで見ていただけだと陰口を言われました。"]; }
    if (r < 0.4) return ["後ろに控えていました。逃げる敵を追って首をひとつ拾いましたが、追い首は手柄になりません。"];
    return ["後ろに控えていました。無事に帰れました。手柄は、ありません。"];
  }
  const r = R(), kubi = r < (lvl === 3 ? 0.45 : 0.22), hurt = !kubi && r < (lvl === 3 ? 0.75 : 0.42);
  const fire = k.fire, nob = k.nobuse;
  let ko = lvl === 3 ? 4 : 2, t;
  if (kubi) {
    f.kubi = (f.kubi || 0) + 1; ko += lvl === 3 ? 3 : 2; s.wealth += ashi ? 0.6 : 0.5 * sc(s);
    t = fire ? "真っ先に火を放ち、駆けつけた敵をひとり討ち取りました。" : nob ? "野伏のひとりを斬り伏せ、囲みを破って逃げ延びました。" : lvl === 3 ? (k.ichiban ? "一番槍をつけ、敵の首をひとつ取りました。" : "真っ先に駆け入り、敵の首をひとつ取りました。") : "味方とともに戦い、敵の首をひとつ取りました。";
  } else if (hurt) {
    adj(s, { hp: lvl === 3 ? -9 : -5 }); ko += 1;
    t = fire ? "火を放ちましたが、逃げる途中で矢傷を負いました。" : lvl === 3 ? "先駆けして敵を押し崩しましたが、矢傷を負いました。" : "味方とともに戦い、浅い傷を負いました。";
  } else t = fire ? (lvl === 3 ? "真っ先に火を放ち、敵の陣をかき乱しました。" : "仲間とともに火を放って回りました。") : nob ? "野伏を追い払い、山を抜けました。" : lvl === 3 ? "先駆けして敵を押し崩しました。" : "味方とともに戦い、敵を退けました。";
  const out = [t + gainKo(s, ko)];
  if (!ashi && (kubi || hurt) && s.year < 1467 && R() < 0.6 && s.alive) s.queue.unshift(chGunchu(s, kubi));
  else if (!ashi && kubi && lvl === 3 && !nob && s.year >= 1467 && R() < 0.3) { f.kanjo = (f.kanjo || 0) + 1; adj(s, { en: 3 }); out.push("主君から、働きを褒める感状を賜りました。感状は、主家が替わっても次の主に見せられる、侍の履歴書です。" + gainKo(s, 2)); }
  return out;
}
function chKassen(s) {
  const y = s.year, r = s.region, f = s.flags, ashi = s.st === "ashigaru", rodo = f.rodo, my = rodo ? "主人の" : "";
  const war = yearTags(s).has("war");
  const kinds = [];
  if (ashi) {
    kinds.push({ t: "放火と攪乱", fire: true, lead: "今夜、敵方の陣の裏手に回って火を放ち、かき乱してこいと命じられました。", src: "Wikipedia「足軽」（南北朝・室町期にも、市中への放火や敵陣の撹乱を担った）／「骨皮道賢」" });
    kinds.push({ t: "夜討ち", lead: "足軽仲間と、敵の陣に夜討ちをかけることになりました。暗がりでは、敵も味方も同じ顔です。" });
    kinds.push({ t: "焼け跡の小競り合い", lead: "敵方の足軽の群れと、焼け跡の町なかで出くわしました。向こうも、こちらと同じ顔ぶれです。" });
  } else {
    kinds.push({ t: "境目の小競り合い", lead: "隣の国人が、" + my + "所領の境目の田に人を入れ、稲を刈り取ろうとしています。" + (rodo ? "主人が、若党を集めて押し返すと言っています。" : "被官と若党を集めて、押し返すことにしました。") });
    kinds.push(y >= 1467 ? { t: "城の番", lead: "境目の城の番に詰めています。夜更けに、敵の小勢が堀を越えて忍び寄ってきました。", src: "Wikipedia「城番」（戦国時代から城の守衛にあたった兵）" } : { t: "館の守り", lead: my + "館の守りに詰めています。夜更けに、恨みを持つ隣の国人の手勢が忍び寄ってきました。" });
    if (R() < 0.5) kinds.push({ t: "野伏", nobuse: true, lead: "負け戦から引き上げる途中、山道で野伏の群れに囲まれました。落ち武者の鎧と馬は、村の者のいい稼ぎになります。", src: "Wikipedia「野伏 (日本史)」（山野で落ち武者狩りなどを行った武装した民衆。大半は農民だったと考えられている）" });
    if (y >= 1336 && y <= 1392) kinds.push({ t: "城攻め", lead: (R() < 0.5 ? "南朝" : "北朝") + "方の小さな城を攻める軍勢に加わりました。恩賞めあてに国から国へと戦を渡り歩く侍も、陣には大勢います。", src: "Wikipedia「悪党」（南北朝の動乱が長期化すると、武功による恩賞を目当てに全国を転戦する武士が現れた）" });
    if (y >= 1490) kinds.push({ t: "一番槍", ichiban: true, lead: "明日の合戦で、だれが一番槍をつけるかが陣中の話題です。一番槍は、軍目付や同輩の証言があってはじめて認められる手柄です。", src: "Wikipedia「一番槍」（主に戦国時代の合戦の語。恩賞の対象となったが、判別には軍目付や同僚の証言が必須だった）" });
  }
  if ((r === "kinai" || r === "kyo") && y >= 1428 && y < 1500) kinds.push({ t: "土一揆", ikki: true, lead: "徳政を求める土一揆が、また起きました。" + (ashi ? "雇い主の命で、" : "守護の命で、") + "一揆勢を追い散らしに行きます。一揆の中には、顔見知りの地侍や馬借もいます。", src: "Wikipedia「土一揆」（しだいに毎年のように起きた。鎮圧にあたった守護配下の武士の中には、一揆側に寝返る者も現れた）" });
  if ((r === "hokuriku" || r === "kinai") && y >= 1488 && y <= 1580 && !f.monto) kinds.push({ t: "一向一揆", lead: "一向宗の門徒の一揆勢と、川をはさんでにらみ合っています。向こう岸から、念仏の声が聞こえてきます。", src: "Wikipedia「一向一揆」（1466〜1582年ごろ、各地で起きた本願寺門徒の一揆の総称）" });
  if (war) kinds.push({ t: "合戦のさなか", lead: "大きな戦のさなか、敵の小勢と出くわしました。" });
  const k = (war && R() < 0.5) ? kinds[kinds.length - 1] : pick(kinds);
  const i = riseInfo(s), goal = i && i.need ? "（武功 " + koCur(s) + "／「" + i.next + "」まで " + i.need + "）" : "";
  const o = [
    { label: k.ichiban ? "一番槍を狙う" : k.fire ? "真っ先に火を放つ" : k.nobuse ? "先頭に立って斬り抜ける" : "先駆けする", desc: "武功↑↑ 討たれやすい", apply: (st) => fightOutcome(st, 3, k) },
    { label: k.fire ? "仲間とともに火を放つ" : "味方とともに戦う", desc: "武功↑ 危険はほどほど", apply: (st) => fightOutcome(st, 2, k) },
    { label: k.nobuse ? "皆の後ろについて逃げる" : "後ろに控える", desc: "危険は少ない。武功はない", apply: (st) => fightOutcome(st, 1, k) }
  ];
  if (k.ikki) o.push({ label: "一揆の側に寝返る", desc: "借りが消えるかも 主家ににらまれる", apply: (st) => {
    st.flags.fights = (st.flags.fights || 0) + 1; st.flags.ikki = (st.flags.ikki || 0) + 1;
    const had = tokusei(st); adj(st, { en: -4 });
    if (R() < 0.3) addRisk(st, 0.15, "一揆に寝返った咎で", "守護の兵は、一揆より先に、寝返った侍を探しに来ました。");
    return ["一揆の側に寝返りました。鎮めに来た侍が一揆に加わるのは、この時代、珍しいことではありません。" + (had ? "あなたの借りの証文も、ほかの証文と一緒に破られました。" : "")];
  } });
  return branch(s, "小競り合い ― " + k.t, k.lead + goal, o, k.src || "Wikipedia「軍忠状」（軍忠状の内容から、戦闘の規模は小さく、死傷者も少なかったことが分かる）");
}
// 寄合でおとなに選ばれる・町の月行事（財や縁で上がる段）
function chOtonaSel(s) {
  s.flags.otonaAsked = 1;
  return branch(s, "寄合 ― おとなの選び", "寄合で、村のおとな（乙名）を選び直すことになりました。年かさで、村のために骨を折ってきた者が選ばれます。あなたの名が挙がりました。", [
    { label: "引き受ける", desc: "村のおとなになる 縁↑ 年貢や用水の掛け合いを背負う", k: "rise", apply: (st) => { st.flags.otona = 1; st.flags.otonaSel = 1; adj(st, { en: 5 }); return ["村のおとなに選ばれました。寄合の座る場所が、上座に移りました。領主の代官との掛け合いも、これからはあなたの番です。"]; } },
    { label: "辞退する", desc: "今のまま", apply: (st) => { adj(st, { en: -1 }); return ["辞退しました。おとなになれば、年貢が足りないとき、真っ先に呼び出されるのもあなたです。"]; } }
  ], "Wikipedia「惣村」（乙名は年齢や経験が上位の者で、自主的に選ばれた。複数人で年貢・課役の徴収や用水の問題の調整にあたった）");
}
function chGachi(s) {
  s.flags.gachiAsked = 1;
  return branch(s, "町の寄り合い ― 月行事", "町の寄り合いで、来月の月行事に、あなたの名が挙がりました。町の取り決めや揉めごとの始末、構えの木戸の番までを、月ごとの持ち回りで預かる役です。", [
    { label: "引き受ける", desc: "縁↑↑ 財↓ 町の顔になる", k: "rise", apply: (st) => { st.flags.gachi = 1; adj(st, { en: 7, w: -0.5 }); return ["月行事を務めました。ひと月のあいだ、町じゅうの揉めごとがあなたの家に持ち込まれました。月が替わると、隣の家に持ち込まれるようになりました。"]; } },
    { label: "店が忙しいと断る", desc: "縁↓", apply: (st) => { adj(st, { en: -3 }); return ["店が忙しいと断りました。持ち回りなので、いずれまた回ってきます。"]; } }
  ], "Wikipedia「月行事」（月単位の持ち回りの幹事役。戦国時代に入ると、京都や堺などの町衆の自治組織で責任者を月行事で決める例が現れた）");
}


/* ---------------- 立身（つづき）：武家の男・足軽・百姓のほかの段 ---------------- */
// 公家の官職、内裏の女房、皇族の品位、守護家・守護代家、武家と公家の妻、町衆・馬借・漁民の家、芸能民、下人、流れ者、
// そして出家した者の宗派ごとの段。「〜の功」は毎年の過ごし方と出来事で積もり、届くと翌年に分岐が来る。
// 段の境目・積もり方・褒美はゲーム上の設定（言葉と身分の関係は典拠による）
function rpCur(s) { return Math.max(0, Math.floor((s.rp || 0) - (s.flags.rpOff || 0))); }
function rpReset(s) { s.flags.rpOff = s.rp || 0; }
// 功（武家以外）を得る。届いたら翌年に分岐が来る。返す文は記録の末尾に添える
function gainRp(s, n) {
  if (!(n > 0) || !s.alive) return "";
  s.rp = (s.rp || 0) + n;
  const i = riseInfo(s);
  if (!i || !i.rp || !i.need) return "";
  if (rpCur(s) >= i.need) { if (s.flags.risePending) return ""; s.flags.risePending = 1; return "（" + i.metric + "が「" + i.next + "」に届きました）"; }
  return "（" + i.metric + " +" + Math.round(n) + "。「" + i.next + "」まで、あと " + Math.max(0, i.need - rpCur(s)) + "）";
}
// 毎年の積もり：基本 + 過ごし方（boost に挙げたもの）+ 縁と才
function riseYear(s) {
  if (s.age < 15 || !s.alive || s.forceDeath) return;
  const i = riseInfo(s);
  if (!i || !i.rp || !i.need) return;
  const pid = s.plan && s.plan.id;
  // 過ごし方で狙った者ほど早い。ただ漫然と務めているだけでは、なかなか積もらない（運の振れ幅も大きい）
  const keep = RISE_KEEP.includes(i.key);
  let g = keep ? (i.base == null ? 1 : i.base) + (i.boost && i.boost.includes(pid) ? 2.5 : 0) + s.en / 200 + s.sai / 250
    : (i.base == null ? 1 : i.base) * 0.5 + (i.boost && i.boost.includes(pid) ? 2.5 : 0) + s.en / 300 + s.sai / 400;
  g *= (i.mult || 1) * (keep ? rnd(0.8, 1.2) : rnd(0.6, 1.4));
  s.rp = (s.rp || 0) + g;
  if (rpCur(s) >= i.need && !s.flags.risePending) s.flags.risePending = 1;
}
function riseTitle(st, t) { st.flags.riseT = t; }
// 段の情報を組み立てる小道具
// 財で上がる段の境目と、そのときの出費（釣り合いの調整で引き上げた）
const WS = { otona: 14, jiza: 24, shop: 7, doso: 35, dosoNeed: 55, uma: 7, toiya: 22, toiyaNeed: 35, fune: 8, yujoya: 6, yujoyaNeed: 14 };
const RISE_NEED = 2; // 「〜の功」の段の境目の倍率（釣り合いの調整で引き上げた）
// 流れ者の落ち着き先と下人の解き放ちは、出世ではなく暮らしの立て直しなので、もとのままの速さ（死にやすさを変えないため）
const RISE_KEEP = ["furo", "genin"];
function rpStep(s, name, next, need, metric, how, extra) { const keep = extra && RISE_KEEP.includes(extra.key); return Object.assign({ name, next, metric, cur: rpCur(s), need: keep ? need : Math.round(need * RISE_NEED), how, rp: true }, extra || {}); }

// ---- 公家：叙爵 → 昇殿（殿上人）→ 蔵人頭 → 参議（公卿）→ 中納言 → 大納言 →（摂家・清華家のみ）大臣 ----
const KUGE_STEP = ["叙爵", "殿上人", "蔵人頭", "参議", "中納言", "大納言", "大臣"];
const RP_KUGE = [10, 20, 30, 44, 60, 80];
const KUGE_RANK = [9, 10, 12, 14, 15, 16, 17]; // その段に上がったときの位の下限
const KUGE_BAND = [10, 11, 13, 14, 15, 16, 18]; // その段のあいだに自然に上がれる位の上限
function kugeMax(s) { const t = s.tier && s.tier.id; return t === "sekke" ? 6 : t === "hinkyu" ? 3 : 5; }
function kugeName(s) {
  const k = s.flags.kg || 0, ben = s.flags.kgPath === "ben";
  const n = k === 0 ? (s.rank >= 9 ? "叙爵した公家" : "位の低い公家") : k === 1 ? (ben ? "殿上人（弁官）" : "殿上人（近衛少将）") : k === 2 ? (ben ? "蔵人頭（頭弁）" : "蔵人頭（頭中将）") : k === 3 ? "参議（公卿）" : KUGE_STEP[k];
  return n + "・" + RANKS[s.rank];
}
// ---- 皇族：品位（親王・内親王の位階） ----
const HON = ["無品", "三品", "二品", "一品"];
// ---- 僧・尼：宗派ごとの段 ----
const SECT_NAME = { zen: "臨済宗（五山）", rinka: "林下の禅", ikko: "浄土真宗（一向宗）", hokke: "法華宗", ji: "時衆", jodo: "浄土宗", mitsu: "天台・真言", mon: "門跡", bikuni: "比丘尼御所" };
function monkHighBorn(s) { return ["shugo", "kokujin", "kuge", "kouzoku"].includes(s.flags.shukkeFrom || s.birthStatus); }
function monkLadder(s) {
  const f = s.flags, m = s.sex === "m", sect = f.sect, y = s.year;
  if (!m) {
    if (f.kumano) return { names: ["熊野比丘尼"], need: [], metric: "結縁", how: "絵解きをして諸国を回る" };
    if (f.bikuni) return { names: ["比丘尼御所の尼", "比丘尼御所の住持"], need: [30], metric: "勤行", boost: ["s_bodai", "s_nen", "s_zazen"], how: "勤行と菩提の弔いを重ねるほど積もる" };
    if (sect === "zen" || sect === "rinka") return { names: ["禅の尼", "尼寺の住持", "尼五山の住持"], need: [24, 56], cap: (s.region === "kyo" || s.region === "togoku") && y < 1500 ? 2 : 1, metric: "修行", boost: ["s_zazen", "s_bodai"], how: "坐禅と勤行に励むほど積もる。京と鎌倉には、五山にならって尼寺の格付け（尼五山）がある" };
    return { names: ["尼", "尼寺の住持"], need: [30], metric: "結縁", boost: ["s_bodai", "s_nen", "s_kanjin"], how: "菩提を弔い、念仏を勧めて人と縁を結ぶほど積もる" };
  }
  if (f.monzeki) return { names: ["門跡", "僧都", "僧正", s.birthStatus === "kouzoku" ? "天台座主" : "大寺の別当"], need: [16, 40, 140], metric: "修学と法会", boost: ["s_shugaku", "s_kitou", "s_zazen"], how: "経論を学び、法会と祈祷を務めるほど積もる" };
  if (sect === "zen") return { names: [s.age < 18 ? "喝食" : "禅僧", "諸山の住持", "十刹の住持", "五山の住持"], need: [16, 40, 100], metric: "学問と修行", boost: ["s_gozan", "s_zazen"], lv: f.sogo || 0, how: "坐禅と五山の学問（漢詩文）に励むほど積もる。届くと、将軍家から住持に任じる公帖が出る" };
  if (sect === "rinka") return { names: ["林下の禅僧", "地方の禅寺の住持", (f.rinkaJi === "myoshin" ? "妙心寺" : "大徳寺") + "の住持"], need: [18, 64], metric: "修行", boost: ["s_zazen", "s_kanjin"], how: "幕府の五山とは一線を画し、坐禅の修行に打ち込むほど積もる" };
  if (sect === "ikko") return { names: ["門徒の僧", "道場の坊主", "寺内町の坊主"], need: [14, 56], cap: y >= 1471 ? 2 : 1, metric: "門徒", boost: ["s_ofumi", "s_kou", "s_kitou"], how: "道場で念仏を勧め、" + (y >= 1471 ? "蓮如の『御文』を読み聞かせて" : "") + "門徒を集めるほど増える" + (y < 1471 ? "（寺内町ができるのは、蓮如が吉崎に坊舎を建てる1471年から）" : "") };
  if (sect === "hokke") return { names: ["法華の僧", "法華の寺の住持", "僧都", "僧正"], need: [16, 40, 100], metric: "檀那", boost: ["s_tsuji", "s_kitou"], how: "辻に立って題目を唱え、檀那を増やすほど積もる" };
  if (sect === "ji") return { names: ["時衆の僧", f.dobo ? "同朋衆（阿弥号）" : f.jinsoLord ? "大名の陣僧" : "同朋衆か大名の陣僧"], need: [30], metric: "結縁", boost: ["s_fusan", "s_tabi", "s_kitou"], how: "念仏札を配って結縁を広めるほど積もる。届くと、将軍家の同朋衆か、大名の陣僧に召される" };
  if (sect === "jodo") return { names: ["浄土宗の僧", "念仏の寺の住持"], need: [18], metric: "檀那", boost: ["s_nen", "s_kitou"], how: "念仏を勧め、檀那の葬式を務めるほど積もる" };
  if (sect === "mitsu") return monkHighBorn(s)
    ? { names: ["学侶", "阿闍梨", "僧都", "僧正"], need: [16, 40, 100], metric: "修学", boost: ["s_shugaku", "s_kitou"], how: "経論を学び、祈祷を務めるほど積もる。高い位は、武家や公家の出の学侶が占めている" }
    : { names: ["堂衆", "寺の実務を預かる堂衆"], need: [20], metric: "寺の務め", boost: ["s_shugaku", "s_kanjin", "s_gouso"], how: "寺の実務と修学に励むほど積もる。身分の低い出の堂衆は、阿闍梨などの高い位からは締め出されている" };
  return null;
}
function monkInfo(s) {
  const f = s.flags;
  if (!f.sect && !f.monzeki && !f.bikuni) return { name: s.sex === "m" ? "僧" : "尼", next: null };
  const L = monkLadder(s);
  if (!L) return { name: s.sex === "m" ? "僧" : "尼", next: null };
  const lv = L.lv != null ? L.lv : (f.mlv || 0);
  const cap = L.cap != null ? L.cap : L.need.length;
  const name = L.names[Math.min(lv, L.names.length - 1)];
  if (lv >= cap || f.mNo) return { name, next: null };
  return rpStep(s, name, L.names[lv + 1], L.need[lv], L.metric, L.how, { boost: L.boost, key: "monk" });
}

// ---- 武家・公家の妻：正室 → 奥を取り仕切る → 後家（子の後見・一期分） ----
function houseOf(s) { return s.st === "kuge" ? "公家" : s.st === "shugo" ? (tierId(s) === "shugodai" ? "守護代家" : "守護家") : "武家"; }
function wifeInfo(s) {
  const f = s.flags, h = houseOf(s);
  if (f.goken) return { name: f.goken === "kouken" ? "後家（家督を継いだ子の後見）" : "後家（一期分の所領を預かる）", next: null };
  if (s.married && !s.spouseAlive && f.lastLoss === "death") return { name: "後家", next: f.gokeDone ? (s.age < 45 ? "再縁" : null) : "後家として家を預かる", how: f.gokeDone ? "縁が厚いほど、次の縁談が来やすい" : "夫を亡くした武家や公家の妻は、後家として夫の家の所領の一部を一期分（一代限り）として預かることがあった" };
  if (s.married && s.spouseAlive) {
    if (!f.oku) return rpStep(s, h + "の正室", "奥を取り仕切る", 18, "家の切り盛り", "過ごし方「家の切り盛りをする」「奥向きを取り仕切る」を選ぶほど積もる", { boost: ["bf_ie"], key: "wife" });
    return { name: h + "の正室（奥を取り仕切る）", next: "後家として家を預かる", how: "夫に先立たれたとき、跡を継ぐ子がいれば、後見として家の文書を出すこともある。今川氏親の正室・寿桂尼は、夫の死後、幼い当主に代わって自分の印判で今川家の文書を出した" };
  }
  if (!s.married) return { name: h + "の娘" + (f.jijo ? "（侍女）" : ""), next: h + "の正室", how: "縁談は家と家とで決まる。過ごし方「縁談を待つ」を選び、縁を厚くしておくと話が来やすい" };
  return { name: h + "の娘（実家に戻る）", next: s.age < 45 ? "再縁" : null, how: "縁が厚いほど、次の縁談が来やすい" };
}

function riseInfo2(s) {
  const f = s.flags, m = s.sex === "m", W = Math.max(0, s.wealth), tid = tierId(s);
  // 僧・尼
  if (s.st === "so") return monkInfo(s);
  // 公家の男
  if (s.st === "kuge" && m && isOfficial(s)) {
    const k = f.kg || 0;
    if (k >= kugeMax(s) || f.kgNo) return { name: kugeName(s), next: null };
    return rpStep(s, kugeName(s), k === 0 ? "昇殿（殿上人）" : k === 2 ? "参議（公卿）" : KUGE_STEP[k + 1], RP_KUGE[k], "出仕の功",
      "朝廷に出仕して儀式を務め（過ごし方「朝廷に出仕し、儀式を務める」）、家の道（和歌・有職故実）や日記と先例に励むほど積もる。縁と才が厚いほど早い" + (f.zaikoku || f.kado ? "。京を離れていると、ほとんど積もらない" : ""),
      { boost: ["n_work", "k_kagaku", "k_nikki", "k_kugyo"], mult: (f.zaikoku || f.kado ? 0.3 : 1) * (f.kgTou ? 1.25 : 1), key: "kuge" });
  }
  // 公家の女：内裏の女房 → 掌侍（内侍）→ 典侍・勾当内侍
  if (s.st === "kuge" && !m && (f.nyobo || f.ny || !s.married)) {
    const n = f.ny || (f.nyobo ? 1 : 0);
    if (!n) return { name: "公家の姫君", next: "内裏の女房", how: "過ごし方「内裏に女房として仕える」を選ぶと、出仕の口がかかる。縁が厚いほど早い" + (s.married ? "" : "。縁談を待つ道もある") };
    if (n >= 3) return { name: f.nyTop === "kotou" ? "勾当内侍（長橋局）" : "典侍", next: null };
    return rpStep(s, n === 1 ? "内裏の女房" : "掌侍（内侍）", n === 1 ? "掌侍（内侍）" : "典侍", n === 1 ? 14 : 44, "宮仕えの功", "内裏の女房として仕え、和歌と日記の務めに励むほど積もる", { boost: ["nf_nyobo", "nf_waka", "nf_nikki"], key: "nyobo" });
  }
  // 皇族
  if (s.st === "kouzoku" && m && f.shinnoSenge) {
    const h = f.hon || 0;
    const nm = HON[h] + "の親王" + (f.shikibu ? "（式部卿）" : "");
    if (h >= 3) return { name: nm, next: null };
    return rpStep(s, nm, HON[h + 1], [22, 50, 110][h], "宮中の務め", "宮中の儀式に連なり、和歌と管弦の会に出るほど積もる。品位は、親王・内親王に授けられる位階", { boost: ["ko_gishiki", "ko_waka", "ko_shikibu"], key: "kouzokuM" });
  }
  if (s.st === "kouzoku" && !m) {
    if (!f.naishinno) return rpStep(s, "皇女", "内親王（内親王宣下）", 22, "宮中の務め", "和歌や物語に親しみ、宮中の儀式に連なるほど積もる", { boost: ["nf_waka", "nf_mono"], key: "kouzokuF" });
    if (!f.hon) return rpStep(s, "内親王", "品位（三品）", 56, "宮中の務め", "和歌や物語に親しみ、宮中の儀式に連なるほど積もる。品位は、親王・内親王に授けられる位階", { boost: ["nf_waka", "nf_mono"], key: "kouzokuF" });
    return { name: HON[f.hon] + "の内親王", next: null };
  }
  // 公家・武家の女（妻の段）
  if (!m && (s.st === "kuge" || isBuke(s))) return wifeInfo(s);
  // 守護家・守護代家の男
  if (s.st === "shugo" && m) {
    const dai = tid === "shugodai";
    if (f.sengoku) return { name: "戦国大名", next: null };
    if (f.gekokujo === "fail") return { name: "守護代", next: null };
    if (!f.katoku) {
      if (f.katokuNo) return { name: dai ? "守護代家の一門" : "守護家の一門", next: null };
      if (dai && !f.kosd) return rpStep(s, "守護代家の子", "小守護代", 10, "家中の信望", "守護代の父を助けて領国の政務を見るほど（過ごし方「守護に代わって領国を治める」「国人たちを手なずける」）積もる", { boost: ["sd_ryo", "sd_kokujin"], key: "shugo" });
      return rpStep(s, dai ? "小守護代" : "守護家の子", dai ? "守護代（家督）" : "守護（家督）", dai ? 20 : 24, "家中の信望", (dai ? "領国の政務と国人の取りまとめ" : "在京して幕府に出仕するか、領国に下って国人を抑える") + "ほど積もる。届けば、父が家督を譲ると言い出す。父が先に亡くなれば、家督争いになる", { boost: dai ? ["sd_ryo", "sd_kokujin", "sd_kyo"] : ["sg_kyo", "sg_ryo", "b_bu"], key: "shugo" });
    }
    if (dai) {
      if (s.year >= 1467) return { name: "守護代", next: "戦国大名", metric: "縁", cur: Math.round(s.en), how: "下剋上の誘いが来たとき、縁が厚いほど国人たちがついてくる" };
      return { name: "守護代", next: "戦国大名（応仁の乱のあと）", metric: "縁", cur: Math.round(s.en), how: "1467年の応仁の乱のあと、守護を追って国を奪う守護代が現れる（下剋上）。そのとき縁が厚いほど、国人たちがついてくる" };
    }
    if (s.year >= 1467) return rpStep(s, f.shoban ? "守護（相伴衆）" : "守護", "戦国大名", 30, "領国の掌握", "領国に下って国人を抑え、分国法を定めるほど（過ごし方「領国に下り、国人たちを抑える」「分国法」）積もる。駿河の今川や甲斐の武田のように、守護から戦国大名になった家もある", { boost: ["sg_ryo", "sg_bunkoku", "b_bu"], key: "shugo" });
    if (f.shoban) return { name: "守護（相伴衆）", next: "戦国大名（応仁の乱のあと）", how: "1467年の応仁の乱のあと、守護の中には、領国を自分の力で治める戦国大名になる家が出てくる" };
    if (s.year >= 1429) return rpStep(s, "守護", "相伴衆", 28, "幕府での覚え", "京にとどまって幕府に出仕し、連歌や猿楽の会で顔を広げるほど（過ごし方「京にとどまり、幕府に出仕する」「連歌と猿楽と茶の湯の会」）積もる", { boost: ["sg_kyo", "sg_bunka"], key: "shugo" });
    return { name: "守護", next: "相伴衆（永享年間から）", how: "将軍の宴や他家訪問に相伴する相伴衆という格式は、足利義教の永享年間（1429年〜）にできる" };
  }
  // 町衆：（奉公人）→ 店持ち →（月行事・会合衆・町の合議）→ 土倉・酒屋
  if (s.st === "machishu") {
    const J = jobOf(s), hoko = J && J.servant;
    const servant = hoko || (f.kyoEver && s.birthStatus !== "machishu" && !J), doso = tid === "doso" || f.doso;
    if (!f.shop && !doso) {
      if (servant) return rpStep(s, hoko ? J.short : "町衆の家の奉公人", hoko ? J.next : "店持ち", 14, "奉公", "主人の店でよく働き、町の用を務めるほど（過ごし方「ひたすら働く」「町の寄り合い」「職人の腕を磨く」）積もる。財が5貯まれば、自分で店を構える話も来る", { boost: ["p_hard", "p_cho", "p_shoku"], key: "machi" });
      return { name: J ? "町衆（" + J.short + "）" : "町衆", next: "店持ち", metric: "財", cur: W, need: WS.shop, how: "財が" + WS.shop + "貯まると、通りに店を構える話が来る（「財を使う」からも構えられる）" };
    }
    const base = doso ? "土倉・酒屋" : "店持ち";
    const egoOK = tid === "sakai" && m && s.year >= 1484, hakOK = tid === "hakata" && m;
    const gachiOK = !egoOK && m && s.year >= 1480 && ["kyo", "kinai"].includes(s.region);
    const tag = f.egoshu ? "（会合衆）" : f.godo ? "（町の合議に加わる）" : f.gachi ? "（月行事を務めた）" : "";
    if (egoOK && !f.egoshu && !f.egoAsked) return { name: base, next: "会合衆", metric: "縁", cur: Math.round(s.en), need: 45, how: "町の寄り合いに出て顔を広げると、堺の会合衆に加わる話が来る" };
    if (hakOK && !f.godo && !f.godoAsked) return { name: base, next: "町の合議に加わる大商人", metric: "縁", cur: Math.round(s.en), need: 45, how: "博多の町は、大商人たちの合議で治められている。顔を広げると、その座に呼ばれる" };
    if (gachiOK && !f.gachi && !f.gachiAsked) return { name: base, next: "町の月行事", metric: "縁", cur: Math.round(s.en), need: 40, how: "町の寄り合いに出て顔を広げると、月行事の番が回ってくる" };
    if (!doso && ["kyo", "kinai"].includes(s.region)) return { name: base + tag, next: "土倉・酒屋", metric: "財", cur: W, need: WS.dosoNeed, how: "財が" + WS.dosoNeed + "貯まると、酒を造り銭を貸す土倉・酒屋を始める話が来る（始めるには" + WS.doso + "かかる）" };
    return { name: base + tag, next: null };
  }
  // 馬借：馬借 → 馬持ち → 問屋
  if (s.st === "bashaku") {
    if (tid === "toiya" || f.toiya) return { name: "問屋", next: null };
    if (!f.uma2) return { name: tid === "poor" ? "馬借（人の馬を引く）" : "馬借", next: tid === "poor" ? "自分の馬を持つ" : "馬持ち（二頭）", metric: "財", cur: W, need: WS.uma, how: "財が" + WS.uma + "貯まると、馬を買う話が来る（「財を使う」からも買える）" };
    return { name: "馬持ちの馬借", next: "問屋", metric: "財", cur: W, need: WS.toiyaNeed, how: "財が" + WS.toiyaNeed + "貯まると、荷を預かり銭も貸す問屋を構える話が来る（構えるには" + WS.toiya + "かかる）" };
  }
  // 漁民：漁民 → 舟持ち →（瀬戸内・九州の男）警固衆
  if (s.st === "gyomin") {
    if (f.keigo) return { name: "警固衆", next: null };
    if (!(tid === "fune" || f.bigboat)) return { name: tid === "poor" ? "漁民（人の舟に乗る）" : "漁民", next: "舟持ち", metric: "財", cur: W, need: WS.fune, how: "財が" + WS.fune + "貯まると、大きな舟を新調する話が来る（「財を使う」からも新調できる）" };
    if (m && ["saigoku", "kyushu"].includes(s.region)) return rpStep(s, "舟持ち", "警固衆", 36, "海の顔", "遠くの漁場まで舟を出し、潮と魚の読み方を覚えるほど積もる。瀬戸内や九州の海では、守護大名が海の者を警固衆に組み入れている", { boost: ["p_sea", "p_umi"], key: "gyomin" });
    return { name: "舟持ち", next: null };
  }
  // 芸能民
  if (s.st === "geino") {
    const g = gkind(s);
    if (f.doboshu) return { name: "同朋衆（阿弥号）", next: null };
    if (!m || g === "shomonji") {
      const n = f.kuse || 0;
      if (n >= 2) return { name: "曲舞の名手", next: null };
      const start = m ? "声聞師" : g === "yujo" ? "遊女" : g === "kawara" ? "河原者の家の女" : g === "sarugaku" ? "猿楽の座の家の女" : "声聞師の家の女";
      return rpStep(s, n ? (m ? "曲舞の舞手" : "女曲舞の舞手") : start, n ? "曲舞の名手" : (m ? "曲舞の舞手" : "女曲舞の舞手"), n ? 56 : 14, "芸の評判", "曲舞を習い、小歌と舞を磨くほど（過ごし方「曲舞を習い、舞う」）積もる" + (m ? "" : "。曲舞には、男装した女性が舞う女曲舞もあった"), { boost: ["q_kusemai", "q_uta", "q_manzai"], key: "kuse" });
    }
    if (g === "sarugaku") {
      const n = f.gz || 0;
      if (n >= 2) return { name: "猿楽の座の大夫", next: null };
      return rpStep(s, n ? "シテを務める役者" : "猿楽の座の者", n ? "座の大夫" : "シテを務める役者", n ? 56 : 16, "芸の評判", "芸を磨き、勧進猿楽の舞台に立つほど（過ごし方「芸を磨く」「勧進猿楽の舞台に立つ」）積もる", { boost: ["q_gei", "q_kanjin"], key: "saru" });
    }
    if (g === "kawara") {
      if (f.niwaTop) return { name: "名のある庭師", next: null };
      return rpStep(s, f.niwashi ? "山水河原者（庭師）" : "河原者", f.niwashi ? "名のある庭師" : "山水河原者（庭づくり）", f.niwashi ? 56 : 16, "庭の腕", "庭づくりの手伝いに出るほど（過ごし方「庭づくりの手伝いに出る」）積もる。才が高いほど早い", { boost: ["q_niwa"], key: "niwa" });
    }
    if (f.yujoya) return { name: "遊女屋の主", next: null };
    return { name: "遊女屋の家の者", next: "遊女屋の主", metric: "財", cur: W, need: WS.yujoyaNeed, how: "財が" + WS.yujoyaNeed + "貯まると、店を任される話が来る" };
  }
  // 下人
  if (s.st === "genin") return rpStep(s, "下人", "解き放たれる", 40, "主人の信頼", "主人に尽くすほど（過ごし方「主人に尽くす」「主人の馬を引き、戦について行く」「主人の使い走り」）積もる", { boost: ["g_serve", "g_uma", "g_tsukai"], base: 0.3, key: "genin" });
  // 流れ者
  if (s.st === "furo") return rpStep(s, "流れ者", "落ち着き先", 20, "縁故", "日雇いや托鉢で食いつなぎ、人と縁を結ぶほど積もる", { boost: ["f_hiyatoi", "f_hijiri"], base: 0.5, key: "furo" });
  return null;
}

/* ---- 分岐：段に届いたとき ---- */
function riseBranch(s) {
  const f = s.flags;
  if (f.gokeQ || (!f.gokeDone && !f.goken && s.sex === "f" && (isBuke(s) || s.st === "kuge") && s.married && !s.spouseAlive && f.lastLoss === "death")) { f.gokeQ = 0; if (s.st !== "so" && (isBuke(s) || isNoble(s)) && s.sex === "f" && !f.goken && !f.gokeDone) return chGoke(s); }
  const i = riseInfo(s);
  if (f.risePending) {
    f.risePending = 0;
    if (i && i.rp && i.need && rpCur(s) >= i.need) { rpReset(s); return chRiseRp(s, i); }
  }
  if (!i || !i.need) return null;
  if (i.metric === "財" && s.wealth >= i.need && (f.wAskY || -99) <= s.year - 3 && R() < 0.4) { const b = chRiseW(s); if (b) { f.wAskY = s.year; return b; } }
  if (i.metric === "縁" && s.en >= i.need && R() < 0.2) {
    if (i.next === "会合衆") return chEgo(s);
    if (i.next === "町の合議に加わる大商人") return chGodo(s);
  }
  return null;
}
/* ---- 段に届いたときの礼銭と運（釣り合いの調整） ----
   官職・役職への補任や安堵には礼銭が要り、礼銭を積んでも通らないことがある。足りなければ見送るしかない */
function monkLv(s) { const L = monkLadder(s); return L ? (L.lv != null ? L.lv : (s.flags.mlv || 0)) : 0; }
const REI = {
  kuge: { cost: (s) => (1.5 + 0.6 * (s.flags.kg || 0)) * sc(s), fail: 0.35, what: "任官の礼銭", ng: "礼銭は受け取られましたが、その官は、もっと多くの礼銭を積んだ家の者に決まりました。", src: SRC_REI },
  nyobo: { cost: (s) => 1 * sc(s), fail: 0.3, what: "出仕の装束と御所への礼", ng: "装束をそろえて待ちましたが、その席は、ほかの家の娘に決まりました。" },
  kouzokuM: { cost: (s) => 1 * sc(s), fail: 0.3, what: "宣下の費え", ng: "宣下の話は、御所の費えが足りないとして先送りになりました。朝廷の台所は、いつも苦しいのです。", src: "Wikipedia「応仁の乱」（朝廷は幕府からの経済支援が乏しくなって財政難に喘ぎ、戦国期には献金による売官も行われた）" },
  kouzokuF: { cost: (s) => 0.8 * sc(s), fail: 0.3, what: "宣下の費え", ng: "宣下の話は、御所の費えが足りないとして先送りになりました。朝廷の台所は、いつも苦しいのです。", src: "Wikipedia「応仁の乱」（朝廷は幕府からの経済支援が乏しくなって財政難に喘ぎ、戦国期には献金による売官も行われた）" },
  shugo: { cost: (s) => (s.flags.katoku ? (s.year >= 1467 ? 0 : 2) : 1.5) * sc(s), fail: 0.25, what: "安堵の礼銭", ng: "幕府に礼銭を納めましたが、御判は下りませんでした。奉行人は、もう少し積めば早いと言いました。", src: SRC_REI },
  bushi: { cost: (s) => (0.5 + 0.3 * bushiStep(s)) * sc(s), fail: 0, what: "安堵状の礼銭と奉行人への付け届け", ng: "", src: SRC_REI },
  monk: { cost: (s) => (s.flags.sect === "zen" && s.sex === "m" && !s.flags.monzeki ? 2 + 2 * monkLv(s) : 1 + monkLv(s)) * Math.max(1, scR(s) * 0.25), fail: 0.3,
    what: "礼銭と寺への礼物", ng: "礼銭を納めましたが、その寺の住持には、別の僧が決まりました。", src: "Wikipedia「公帖」（住持の辞令。坐公文の礼銭は幕府の重要な財源になった）／" + SRC_REI }
};
function reiCost(s, key) { const R0 = REI[key]; return R0 ? Math.round(R0.cost(s) * 10) / 10 : 0; }
function reiWrap(s, b, i) {
  const R0 = REI[i.key], cost = reiCost(s, i.key);
  if (!R0 || !(cost > 0)) return b;
  const need = i.need, failP = clamp(R0.fail * (1.2 - s.en / 200), 0.08, 0.4);
  const back = (st, r) => { if (i.key === "bushi") st.flags.koOff = (st.ko || 0) - Math.floor(need * r); else st.flags.rpOff = (st.rp || 0) - Math.floor(need * r); st.flags.risePending = 0; };
  let any = false;
  b.options = b.options.map(o => {
    if (o.k !== "rise") return o;
    any = true;
    const f0 = o.apply;
    return Object.assign({}, o, { desc: o.desc + "（" + R0.what + " " + fmtW(cost) + (R0.fail > 0 ? "・通らないこともある）" : "）"), disabled: s.wealth < cost, reason: "財が足りない（" + R0.what + "に " + fmtW(cost) + "）",
      apply: (st) => {
        st.wealth -= cost;
        if (R0.fail > 0 && R() < failP) { back(st, 0.5); st.flags._k = "bad"; if (R0.src) st.flags._src = R0.src; st.flags.reiNg = (st.flags.reiNg || 0) + 1; return [R0.ng + "（" + R0.what + " " + fmtW(cost) + " 貫は戻りません）"]; }
        return f0(st);
      } });
  });
  if (any) b.options.push({ label: "礼銭が用意できるまで見送る", desc: "財を貯めて、次の機会を待つ", apply: (st) => { back(st, 0.7); return ["今回は見送りました。礼銭なしに通る話ではありません。"]; } });
  b.lead += "（" + R0.what + "：" + fmtW(cost) + "）";
  return b;
}
const SRC_KUGE = "Wikipedia「殿上人」（清涼殿の殿上間に昇ることを許された四位・五位の者）／「羽林家」（近衛少将・中将を兼ね、参議から中納言、最高は大納言まで）／「名家 (公家)」（侍従や弁官〈蔵人・蔵人頭を兼任〉などの文官職を経て中納言・大納言へ）";
function chRiseRp(s, i) { const b = chRiseRp0(s, i); return b ? reiWrap(s, b, i) : b; }
function chRiseRp0(s, i) {
  const f = s.flags, k = i.key;
  if (k === "kuge") return chRiseKuge(s);
  if (k === "nyobo") {
    if ((f.ny || 1) === 1) return branch(s, "宮仕え ― 掌侍（内侍）へ", "長年の宮仕えが認められ、掌侍（内侍）に加えられることになりました。典侍に従って天皇の近くに仕え、内裏の儀礼や事務を取り仕切る女官です。", [
      { label: "掌侍となる", desc: "縁↑↑ 宮仕えの暮らしが少し楽になる", k: "rise", apply: (st) => { st.flags.ny = 2; st.flags.nyobo = 1; adj(st, { en: 6, w: 1.5 * sc(st) }); riseTitle(st, "掌侍に"); return ["掌侍（内侍）に加えられました。命婦や女孺を指図して、内裏の儀礼の支度をします。"]; } },
      ...(s.year >= 1477 ? [{ label: "掌侍となり、御湯殿の上の日記の当番も引き受ける", desc: "才↑↑ 新しい過ごし方「日記の当番」", k: "rise", apply: (st) => { st.flags.ny = 2; st.flags.nyobo = 1; st.flags.oyudono = 1; adj(st, { sai: 4, en: 3 }); riseTitle(st, "掌侍に"); return ["掌侍となり、御湯殿の上に備えた日記の当番にも加わりました。当番の女官が仮名で書き継ぐ、宮中の日記です。"]; }, src: "Wikipedia「お湯殿の上の日記」（御所に仕える女官が当番制で書き継いだ日記。文明9年＝1477年から伝わる）" }] : [])
    ], "Wikipedia「掌侍」（尚侍・典侍とともに後宮の実務を取り仕切った。掌侍の第一臈を勾当内侍という）");
    return branch(s, "宮仕え ― 女官の筆頭へ", "あなたの務めぶりは、御所の誰もが知るところになりました。女官の上の段へ進む話が来ています。", [
      { label: "典侍に上る", desc: "縁↑↑↑ 上の女房の筆頭", k: "rise", apply: (st) => { st.flags.ny = 3; st.flags.nyTop = "suke"; adj(st, { en: 10, w: 3 * sc(st) }); riseTitle(st, "典侍に"); return ["典侍に上りました。天皇に仕える上の女房の筆頭で、事実上の女官長です。"]; }, src: "Wikipedia「女房」（上の女房の筆頭は典侍〈事実上の女官長〉で、掌侍がこれに次ぐ）" },
      { label: "勾当内侍として、御所の事務を取り仕切る", desc: "縁↑↑ 財↑", k: "rise", apply: (st) => { st.flags.ny = 3; st.flags.nyTop = "kotou"; adj(st, { en: 7, w: 5 * sc(st) }); riseTitle(st, "勾当内侍に"); return ["掌侍の第一臈、勾当内侍になりました。御所の長橋に部屋があることから、長橋局とも呼ばれます。"]; }, src: "Wikipedia「掌侍」（勾当内侍は掌侍の上首。御所の長橋に居室があったことから長橋局とも）" }
    ], "Wikipedia「典侍」「掌侍」");
  }
  if (k === "kouzokuM") {
    const h = f.hon || 0;
    const o = [{ label: HON[h + 1] + "に叙される", desc: "縁↑↑", k: "rise", apply: (st) => { st.flags.hon = h + 1; adj(st, { en: 6 }); riseTitle(st, "品位を授かる"); return [HON[h + 1] + "に叙されました。親王の位階は「品」で数え、一品から四品まであります。"]; } }];
    if (!f.shikibu) o.push({ label: HON[h + 1] + "に叙され、式部卿に任じられる", desc: "縁↑ 新しい過ごし方「式部卿として儀式に連なる」", k: "rise", apply: (st) => { st.flags.hon = h + 1; st.flags.shikibu = 1; adj(st, { en: 3, sai: 2 }); riseTitle(st, "式部卿に"); return [HON[h + 1] + "に叙され、式部卿に任じられました。四品以上の親王が任じられるのが慣例の官職です。"]; }, src: "Wikipedia「式部卿」（812年より四品以上の親王が任じられる慣例）" });
    return branch(s, "宮中 ― 品位", "宮中の務めが重なり、品位を進めるとの話が来ました。", o, "Wikipedia「品位 (位階)」（親王・内親王の位階。一品から四品まで。品位に叙せられていない親王は無品）");
  }
  if (k === "kouzokuF") {
    if (!f.naishinno) return branch(s, "宮中 ― 内親王宣下", "あなたを内親王とする宣下が下されることになりました。", [
      { label: "内親王宣下を受ける", desc: "縁↑↑", k: "rise", apply: (st) => { st.flags.naishinno = 1; adj(st, { en: 6 }); riseTitle(st, "内親王に"); return ["内親王宣下を受けました。未婚のまま比丘尼御所に入る内親王も多い時代です。"]; } }
    ], "Wikipedia「内親王」（親王宣下の制度）／「比丘尼御所」（未婚の内親王が出家して比丘尼御所で生活を送ったとする説）");
    return branch(s, "宮中 ― 品位", "内親王として長く宮中にあったことで、品位を授けるとの話が来ました。", [
      { label: "三品に叙される", desc: "縁↑↑", k: "rise", apply: (st) => { st.flags.hon = 1; adj(st, { en: 6 }); riseTitle(st, "品位を授かる"); return ["三品に叙されました。品位は、親王と内親王に授けられる位階です。"]; } }
    ], "Wikipedia「品位 (位階)」");
  }
  if (k === "wife") return branch(s, "家の内 ― 奥を取り仕切る", "嫁いで年月が経ち、家の奥向きのことは、あなたに任されるようになりました。何を引き受けますか。", [
    { label: "家臣の妻や侍女たちをまとめ、縁組を取り持つ", desc: "縁↑↑ 新しい過ごし方「家臣の縁組を取り持つ」", k: "rise", apply: (st) => { st.flags.oku = "en"; adj(st, { en: 7 }); riseTitle(st, "奥を預かる"); return ["家臣の妻や侍女たちをまとめる役を引き受けました。家中の縁組の相談が、あなたのところに来るようになりました。"]; } },
    { label: "所領の年貢と蔵の帳簿を預かる", desc: "以後、毎年の実り↑", k: "rise", apply: (st) => { st.flags.oku = "kura"; adj(st, { sai: 2 }); riseTitle(st, "奥を預かる"); return ["所領の年貢と蔵の帳簿を預かることになりました。夫より、あなたのほうが米の数をよく知っています。"]; } }
  ], "Wikipedia「正室」（正式の妻。家の後継者の生母となることが多い）");
  if (k === "shugo") return chRiseShugo(s);
  if (k === "machi") return branch(s, "奉公 ― 店を任される", "長年の奉公ぶりを見ていた主人が、あなたに店を持たせてやろうと言ってきました。", [
    { label: "主人の店の一つを任される", desc: "店持ちになる 縁↑", k: "rise", apply: (st) => { st.flags.shop = 1; adj(st, { en: 4 }); riseTitle(st, "店持ちに"); return ["主人の店の一つを任されました。のれんの向こうに座るのは、今日からあなたです。"]; } },
    { label: "暇をもらい、貯めた銭で自分の小さな店を出す", desc: "店持ちになる 財↓ 主人に気兼ねしない", k: "rise", apply: (st) => { st.flags.shop = 1; st.wealth -= 1; adj(st, { en: 1 }); riseTitle(st, "店持ちに"); return ["暇をもらい、貯めた銭で通りに小さな店を出しました。主人は、最初の客になってくれました。"]; } }
  ]);
  if (k === "gyomin") return branch(s, "海の取り立て ― 警固衆", "このあたりの海を押さえる大名から、警固衆に加わらないかと誘いが来ました。海の者は、所領を「警固料」として与えられるかわりに、大名の船を守り、戦では水軍として働きます。", [
    { label: "警固衆に加わり、警固料の所領を受ける", desc: "以後、毎年の実り↑ 新しい過ごし方「警固料を取って船を守る」 海の戦に出る", k: "rise", apply: (st) => { st.flags.keigo = 1; adj(st, { en: 5 }); riseTitle(st, "警固衆に"); return ["警固衆に加わり、浦の田畑を警固料として受けました。舟には、大名の旗が立つことになりました。"]; } },
    { label: "断り、漁を続ける", desc: "今のまま", apply: (st) => { st.flags.keigoNo = 1; st.flags.keigo = 0; return ["断りました。旗を立てれば、旗の敵も増えます。"]; } }
  ], "Wikipedia「水軍」（室町時代、守護大名は周辺の海賊衆を、領内の田畑を警固料の名目で所領として与える代わりに警固衆に組み入れた）");
  if (k === "kuse") {
    const n = f.kuse || 0, m = s.sex === "m";
    if (!n) return branch(s, "芸の取り立て ― 曲舞", "曲舞の一座から、舞い手として加わらないかと誘われました。物語に節をつけて謡い、扇を手に舞う芸です。" + (m ? "" : "男装して舞う女曲舞も、人気があります。"), [
      { label: m ? "曲舞の一座に加わる" : "女曲舞の舞い手になる", desc: "以後、毎年の実り↑ 縁↑", k: "rise", apply: (st) => { st.flags.kuse = 1; adj(st, { en: 4 }); riseTitle(st, "曲舞の舞台に"); return [m ? "曲舞の一座に加わりました。直垂を着て、扇を手に舞います。" : "女曲舞の舞い手になりました。男の装束を着て、扇を手に舞います。"]; } }
    ], "Wikipedia「曲舞」（物語に韻律をつけ、節と伴奏をともなう歌舞。男装した女性による女曲舞もあった）／「観阿弥」（南北朝に流行した曲舞の音曲を猿楽に取り入れた）");
    return branch(s, "芸の取り立て ― 貴人の宴", "あなたの曲舞が評判になり、武家の屋敷の宴に呼ばれるようになりました。", [
      { label: "武家の宴で舞う", desc: "以後、毎年の実り↑↑ 縁↑↑", k: "rise", apply: (st) => { st.flags.kuse = 2; adj(st, { en: 7, w: 1 }); riseTitle(st, "名手に"); return ["武家の屋敷の宴で舞いました。" + (st.year >= 1450 ? "曲舞の一つ、幸若舞は、武士の物語を謡って武家に好まれています。" : "曲舞は、いま都で流行の芸です。")]; }, src: "Wikipedia「幸若舞」（室町時代に流行した曲舞の一種。武家に愛好された）" }
    ], "Wikipedia「曲舞」");
  }
  if (k === "saru") {
    if (!f.gz) return branch(s, "芸の取り立て ― シテ", "座の大夫が、次の勧進猿楽でシテ（主役）を務めてみよと言いました。", [
      { label: "シテを務める", desc: "縁↑↑ 以後、毎年の実り↑", k: "rise", apply: (st) => { st.flags.gz = 1; adj(st, { en: 5 }); riseTitle(st, "シテに"); return ["勧進猿楽の舞台で、シテを務めました。面をつけると、客席の顔が見えなくなりました。それで、ちょうどよかったのです。"]; } }
    ], "Wikipedia「太夫」（猿楽座の長を大夫といい、古くは「シテ」の尊称としても使われた）");
    return branch(s, "芸の取り立て ― 座の大夫", "座の者たちが、あなたに大夫を継いでほしいと言っています。大夫は、猿楽の座の長です。", [
      { label: "大夫を継ぎ、座を率いる", desc: "以後、毎年の実り↑↑ 新しい過ごし方「座を率いて興行する」", k: "rise", apply: (st) => { st.flags.gz = 2; adj(st, { en: 8 }); riseTitle(st, "大夫に"); return ["大夫を継ぎ、座を率いることになりました。" + (st.year >= 1433 ? "観世の座では、音阿弥が将軍足利義教の後ろ盾で大夫の座についています。" : "観世の座の観阿弥も、もとは大和の座の役者でした。")]; }, src: "Wikipedia「音阿弥」（永享5年＝1433年に観世大夫の地位に就いた。足利義教の支援を受けた）" },
      { label: "大夫は譲り、シテ一筋でいく", desc: "才↑↑", apply: (st) => { st.flags.gz = 2; st.flags.gzNo = 1; adj(st, { sai: 5 }); return ["大夫の役は年上の者に譲りました。舞台の上だけを、考えていたいのです。"]; } }
    ], "Wikipedia「太夫」（猿楽座や流派の長を大夫と呼んだ。観世大夫など）");
  }
  if (k === "niwa") {
    if (!f.niwashi) return branch(s, "芸の取り立て ― 庭づくり", "庭づくりの親方が、あなたに石の据え場所を任せてみようと言いました。", [
      { label: "石の据え場所を任される", desc: "以後、稼ぎ↑ 才↑", k: "rise", apply: (st) => { st.flags.niwashi = 1; adj(st, { sai: 3, en: 3 }); riseTitle(st, "庭師に"); return ["石の据え場所を任されました。作庭に携わる腕のいい河原者は、山水河原者とも呼ばれます。"]; } }
    ], "Wikipedia「善阿弥」（作庭に携わった熟練の河原者を、特に山水河原者とも称する）");
    return branch(s, "芸の取り立て ― 名のある庭師", "あなたの据えた石の庭が評判になり、寺や武家から庭を任せたいという話が来ました。", [
      { label: "庭を任される", desc: "以後、毎年の実り↑↑ 縁↑↑ 新しい過ごし方「寺や武家の庭を任される」", k: "rise", apply: (st) => { st.flags.niwaTop = 1; adj(st, { en: 8 }); riseTitle(st, "名のある庭師に"); return ["寺や武家の庭を任されるようになりました。" + (st.year >= 1440 && st.year <= 1482 ? "河原者の出の善阿弥は、将軍足利義政に重く用いられているそうです。" : "河原者の出でも、庭の腕は身分を問われません。たいていは。")]; }, src: "Wikipedia「善阿弥」（河原者の出身ながら足利義政に重用された庭師）" }
    ], "Wikipedia「河原者」（京都の中世以降の石庭の多くは河原者の作）");
  }
  if (k === "genin") {
    const kyo = s.region === "kyo";
    return branch(s, "人生の分岐点 ― 解き放ち", "長年の働きぶりを見ていた主人が、あなたを解き放ってやろうと言いました。", [
      { label: kyo ? "解き放たれて、町衆の家に奉公する" : "解き放たれて、百姓として田を分けてもらう", desc: kyo ? "町衆になる" : "百姓になる 年貢を納める側に", k: "rise", apply: (st) => { if (kyo) { st.st = "machishu"; st.flags.kyoEver = 1; } else st.st = "hyakusho"; st.wealth = 0; adj(st, { en: 3 }); riseTitle(st, "解き放たれる"); return [kyo ? "解き放たれ、町衆の家に奉公することになりました。今度の奉公には、年季があります。" : "解き放たれ、わずかな田を分けてもらいました。今日からは、年貢を納める側です。"]; } },
      { label: "このまま主人の家に残る", desc: "縁↑ 暮らしは変わらない", apply: (st) => { adj(st, { en: 4 }); return ["主人の家に残ることにしました。主人は、少しだけ驚いた顔をしました。"]; } }
    ], "Wikipedia「下人」（私的隷属民。売買・譲渡・相続の対象とされた）");
  }
  if (k === "furo") return branch(s, "人生の分岐点 ― 落ち着き先", "流れ歩くうちに知り合った人から、落ち着き先の世話をしてやろうと言われました。", [
    { label: "京の町衆の家に奉公する", desc: "町衆になる", k: "rise", apply: (st) => { st.st = "machishu"; st.region = "kyo"; st.flags.kyoEver = 1; adj(st, { en: 2 }); riseTitle(st, "落ち着き先"); return [michiText(kuniOf(st)) + "京に入り、町衆の家に奉公することになりました。"]; }, src: SEKI_SRC },
    { label: "村に住みつき、名主の田を請けて耕す", desc: "百姓になる", k: "rise", apply: (st) => { st.st = "hyakusho"; adj(st, { en: 2 }); riseTitle(st, "落ち着き先"); return ["ある村に住みつき、名主の田を請けて耕すことになりました。寄合では、いちばん後ろに座ります。"]; } }
  ]);
  if (k === "monk") return chRiseMonk(s);
  return null;
}
function chRiseKuge(s) {
  const f = s.flags, k = f.kg || 0;
  const up = (st, n, r) => { st.flags.kg = n; st.rank = Math.max(st.rank, r); };
  if (k === 0) return branch(s, "昇殿 ― 殿上人へ", "長年の出仕が認められ、清涼殿の殿上間に昇ることを許されることになりました（昇殿）。あわせて官職を賜ります。家の慣わしもありますが、どの道を進みますか。", [
    { label: "近衛少将に任じられる（羽林の道）", desc: "縁↑↑ 武官の官を経て参議・中納言へ進む道", k: "rise", apply: (st) => { up(st, 1, KUGE_RANK[1]); st.flags.kgPath = "urin"; adj(st, { en: 7 }); riseTitle(st, "昇殿"); return ["昇殿を許され、近衛少将に任じられました。殿上人の仲間入りです。" + RANKS[st.rank] + "になりました。"]; } },
    { label: "弁官に任じられる（名家の道）", desc: "才↑ 以後、毎年の実り↑（朝廷の実務を担う）", k: "rise", apply: (st) => { up(st, 1, KUGE_RANK[1]); st.flags.kgPath = "ben"; adj(st, { sai: 3 }); riseTitle(st, "昇殿"); return ["昇殿を許され、弁官に任じられました。朝廷の文書の行き来は、弁官の手を通ります。" + RANKS[st.rank] + "になりました。"]; } }
  ], SRC_KUGE);
  if (k === 1) return branch(s, "取り立て ― 蔵人頭", "蔵人頭に補されることになりました。定員は二名。蔵人と殿上人を指揮し、勅旨や上奏を取り次ぐ役で、公卿への登竜門とされます。", [
    { label: "殿上の首席として、殿上人をまとめる", desc: "縁↑↑", k: "rise", apply: (st) => { up(st, 2, KUGE_RANK[2]); adj(st, { en: 8 }); riseTitle(st, "蔵人頭に"); return ["蔵人頭に補されました。殿上の首席に座るので、「貫首」とも呼ばれます。" + RANKS[st.rank] + "になりました。"]; } },
    { label: "天皇の身辺の世話と、奏上の取り次ぎに励む", desc: "以後、出仕の功が積もりやすい", k: "rise", apply: (st) => { up(st, 2, KUGE_RANK[2]); st.flags.kgTou = 1; adj(st, { en: 3 }); riseTitle(st, "蔵人頭に"); return ["蔵人頭に補されました。天皇の身辺のことから奏上の取り次ぎまで、朝から晩まで御所にいます。" + RANKS[st.rank] + "になりました。"]; } }
  ], "Wikipedia「蔵人頭」（定員2名。蔵人と殿上人を指揮し、勅旨や上奏の伝達、天皇身辺の世話を取り仕切った。殿上の首席で「貫首」。三位や参議に任じられると離任した）");
  if (k === 2) return branch(s, "取り立て ― 参議（公卿）", "参議に任じられ、公卿の列に加わることになりました。公卿とは、大臣・納言・参議と、三位以上の者のことです。", [
    { label: "公卿として朝廷の儀式を差配する", desc: "縁↑↑ 新しい過ごし方「公卿の務め」", k: "rise", apply: (st) => { up(st, 3, KUGE_RANK[3]); adj(st, { en: 8 }); riseTitle(st, "公卿に"); return ["参議に任じられ、" + RANKS[st.rank] + "に叙されて、公卿の仲間入りを果たしました。位は上がりましたが、家領の年貢は上がりません。"]; } },
    { label: "家の道の師として、弟子を取る", desc: "財↑ 新しい過ごし方「家の道を伝授する」", k: "rise", apply: (st) => { up(st, 3, KUGE_RANK[3]); st.flags.denju = 1; adj(st, { en: 4, sai: 2 }); riseTitle(st, "公卿に"); return ["参議に任じられ、" + RANKS[st.rank] + "に叙されて、公卿の仲間入りを果たしました。家の道を学びたいという武家が、謝礼を持って訪ねてくるようになりました。"]; }, src: "Wikipedia「飛鳥井家」（飛鳥井雅親は将軍足利義政・義尚や公家・諸大名に和歌・蹴鞠を伝授した）／「山科家」（装束・衣紋を家業とした）" }
  ], "Wikipedia「公卿」（大臣・大納言・中納言・参議の議政官と、従三位以上の位階を持つ者）／" + SRC_KUGE);
  const nm = KUGE_STEP[k + 1];
  return branch(s, "取り立て ― " + nm, nm + "に任じられるとの話が来ました。" + (k === 5 ? "大臣の位に進めるのは、摂家と清華家の生まれの者だけです。" : "") + "公家の昇進には、いまは武家への礼銭や口添えもものを言います。", [
    { label: nm + "に任じられる", desc: "縁↑↑ 財↑", k: "rise", apply: (st) => { up(st, k + 1, KUGE_RANK[k + 1]); adj(st, { en: 8 }); st.wealth += 3 * sc(st); riseTitle(st, nm + "に"); return [nm + "に任じられ、" + RANKS[st.rank] + "に叙されました。拝賀の装束をそろえる費えも、なかなかです。"]; } },
    { label: "辞退し、今の官のまま家の道に専念する", desc: "才↑ この先の昇進はない", apply: (st) => { st.flags.kgNo = 1; adj(st, { sai: 3 }); return ["辞退しました。官職が上がるほど、礼銭と装束の費えもかさみます。"]; } }
  ], k === 5 ? "Wikipedia「清華家」（大臣・大将を兼ねて太政大臣になれる家格）／「摂家」" : "Wikipedia「羽林家」（参議から中納言、最高は大納言まで）／「名家 (公家)」");
}
function chRiseShugo(s) {
  const f = s.flags, dai = tierId(s) === "shugodai";
  const father = (s.kin || []).find(x => x.rel === "父" && x.alive);
  if (!f.katoku && dai && !f.kosd) return branch(s, "家中 ― 小守護代", "父の守護代が、自分の代理として領国の一部の政務をあなたに任せたいと言っています。守護代も、自分の代理人を置くものです。", [
    { label: "小守護代として、父の代理を務める", desc: "以後、毎年の実り↑ 縁↑", k: "rise", apply: (st) => { st.flags.kosd = 1; adj(st, { en: 5 }); riseTitle(st, "小守護代に"); return ["小守護代として、父の代理を務めることになりました。国人たちが、あなたの館にも挨拶に来るようになりました。"]; } }
  ], "Wikipedia「守護代」（守護代も自らの代理人として小守護代を置いた）");
  if (!f.katoku) return branch(s, "家中 ― 家督", (father ? "父が、" + (dai ? "守護代" : "守護") + "の家督をあなたに譲りたいと言い出しました。家臣たちも、あなたを当主に推しています。" : "父亡きあと、家中の者たちがあなたを当主に推しています。"), [
    { label: "家督を継ぐ", desc: "当主になる 縁↑↑", k: "rise", apply: (st) => { st.flags.katoku = 1; st.flags.katokuAsked = 1; adj(st, { en: 7 }); st.wealth += 3 * sc(st); riseTitle(st, "家督を継ぐ"); return [(father ? "父から" : "") + "家督を継ぎました。今日から、あなたが" + (dai ? "守護代" : "守護") + "家の当主です。" + (father ? "父は、隠居してからのほうが口数が多くなりました。" : "")]; }, src: "Wikipedia「家督」（室町時代には家督・遺産とも嫡子相続を原則とした）" },
    { label: "まだ早いと辞退する", desc: "縁↑ 今のまま", apply: (st) => { adj(st, { en: 2 }); return ["まだ早いと辞退しました。家臣たちは、少しほっとしたような顔をしました。"]; } }
  ], "Wikipedia「惣領制」（南北朝時代から室町時代にかけて、惣領による嫡子単独相続が進んだ）");
  if (s.year >= 1467) return branch(s, "取り立て ― 戦国大名へ", "領国の国人たちは、もう幕府ではなく、あなたの顔色をうかがっています。幕府の命を待たずに、自分の力で国を治めるときが来たのかもしれません。", [
    { label: "分国法を定め、国人を家臣として束ねる", desc: "以後、毎年の実り↑↑ 戦に巻き込まれやすい", k: "rise", apply: (st) => { st.flags.sengoku = 1; st.flags.sengokuVia = "shugo"; adj(st, { en: 8 }); riseTitle(st, "戦国大名に"); return ["国の掟を定め、国人たちを家臣として束ねました。幕府の命がなくても、国はあなたの名で動きます。守護大名の中には、こうして戦国大名になった家があります。"]; } },
    { label: "幕府をはばかり、守護のままでいる", desc: "縁↑ 今のまま", apply: (st) => { adj(st, { en: 2 }); return ["幕府をはばかって、守護のままでいることにしました。国人たちは、何も言いませんでした。今のところは。"]; } }
  ], "Wikipedia「守護大名」（15世紀後期〜16世紀初頭ごろ、一部は戦国大名となった）／「戦国大名」（東国の駿河今川氏や甲斐武田氏など、守護大名に出自をもつ大名家もある）");
  return branch(s, "取り立て ― 相伴衆", "将軍から、あなたを相伴衆に加えるとの話が来ました。将軍が殿中で宴を開くときや、他家を訪ねるときに随って相伴する役で、管領に次ぐ席次が与えられます。", [
    { label: "相伴衆に加わる", desc: "縁↑↑↑ 新しい過ごし方「将軍の宴に相伴する」", k: "rise", apply: (st) => { st.flags.shoban = 1; adj(st, { en: 10 }); riseTitle(st, "相伴衆に"); return ["相伴衆に加えられました。山名・一色・赤松・京極・大内などの有力な守護と、同じ席に並びます。"]; } },
    { label: "国許が大事と、辞退する", desc: "縁↓ 今のまま", apply: (st) => { adj(st, { en: -2 }); return ["辞退しました。将軍の宴の席より、国人たちの顔色のほうが気になります。"]; } }
  ], "Wikipedia「相伴衆」（将軍の殿中の宴席や他家訪問に随従・相伴した。管領家の庶家や有力守護大名に限られ、管領に次ぐ席次を与えられた。役職としての成立は足利義教の永享年間と推定）");
}
// 後家
function chGoke(s) {
  const f = s.flags, son = s.children.find(c => c.alive && c.sex === "m" && !c.out);
  f.gokeDone = 1;
  const o = [];
  if (son) o.push({ label: "跡を継いだ子の後見として、自分の印判で文書を出す", desc: "縁↑↑ 才↑ 新しい過ごし方「印判で家を取り仕切る」", k: "rise", apply: (st) => { st.flags.goken = "kouken"; adj(st, { en: 7, sai: 2 }); riseTitle(st, "後見に"); return ["跡を継いだ子「" + childName(son, st.year) + "」の後見として、家のことを取り仕切ることになりました。自分の印判を彫らせ、家の文書を出します。" + (st.year >= 1526 ? "駿河の今川家では、氏親の死後、正室の寿桂尼が自分の印判で文書を出し、国務を取り仕切ったそうです。" : "")]; }, src: "Wikipedia「寿桂尼」（大永6年＝1526年に氏親が没し、14歳の氏輝が家督を継ぐと、寿桂尼は自身の印判を用いて公的文書を発給し、今川氏の国務を取り仕切った）" });
  o.push({ label: "夫の所領の一部を、一期分として預かる", desc: "以後、毎年の実り↑", k: "rise", apply: (st) => { st.flags.goken = "ichigo"; adj(st, { en: 2 }); riseTitle(st, "後家として"); return ["夫の所領の一部を、一期分として預かることになりました。あなた一代かぎりの所領です。あなたが死ねば、夫の家に戻ります。"]; }, src: "Wikipedia「一期分」（後家や女子に与えられた所領は一代限りとされ、死後は惣領に返還された）" });
  o.push({ label: "髪を下ろし、夫の菩提を弔う", desc: "徳↑↑ 俗世を離れる", apply: (st) => shukke(st, false) });
  return branch(s, "人生の分岐点 ― 後家", "夫の四十九日が明けました。家の者たちが、これからのことを相談に来ています。", o);
}
// 財で上がる段
function chRiseW(s) {
  const f = s.flags, tid = tierId(s);
  const no = (t) => ({ label: "まだ見送る", desc: "財を蓄えておく", apply: () => [t] });
  if (s.st === "machishu" && !f.shop && !(tid === "doso" || f.doso) && s.age >= 20) return branch(s, "商い ― 店を構える", "銭が少し貯まりました。通りに面した空き家を借りて、店を構えないかと勧められています。", [
    { label: "通りに面して店を構える", desc: "財↓（" + WS.shop + "） 以後ずっと財↑ 店持ちになる", k: "rise", apply: (st) => { st.flags.shop = 1; st.wealth -= WS.shop; riseTitle(st, "店を構える"); return ["通りに面して店を構えました。毎朝、同じ場所で同じ顔ぶれに会います。店を持つと、町の寄り合いでの扱いも変わります。"]; } },
    no("まだ早いと見送りました。店を構えれば、地子銭もかかります。")
  ]);
  if (s.st === "machishu" && f.shop && s.wealth >= WS.dosoNeed && !(tid === "doso" || f.doso)) return branch(s, "商い ― 土倉・酒屋", "蔵に銭が貯まってきました。酒を造って売り、蔵に質物を預かって銭を貸す、土倉・酒屋を始めないかと勧められています。幕府には、土倉役・酒屋役を納めることになります。", [
    { label: "土倉・酒屋を始める", desc: "財↓↓（" + WS.doso + "） 以後、毎年の実り↑↑ 新しい過ごし方「銭を貸して利を取る」 一揆と徳政に狙われる", k: "rise", apply: (st) => { st.flags.doso = 1; st.wealth -= WS.doso; adj(st, { en: 3 }); riseTitle(st, "土倉を開く"); return ["酒蔵と土蔵を構え、土倉・酒屋を始めました。土一揆の噂が立つたびに、蔵の戸締まりを確かめるようになりました。"]; } },
    no("見送りました。土一揆が来るのは、たいてい土倉からです。")
  ], "Wikipedia「土倉」（鎌倉後期から室町時代に土倉を営む酒屋が多数現れ、幕府は土倉役・酒屋役を課した）");
  if (s.st === "bashaku" && !f.uma2) return branch(s, "商い ― 馬を買う", "銭が少し貯まりました。問屋の知り合いが、手ごろな馬を売りたがっています。", [
    { label: "馬を買う", desc: "財↓ 以後ずっと財↑", k: "rise", apply: (st) => { st.flags.uma2 = 1; st.wealth -= WS.uma; riseTitle(st, "馬を持つ"); return [tid === "poor" ? "自分の馬を買いました。人の馬を引いていたころより、荷を選べるようになりました。" : "馬をもう一頭買いました。運べる荷が倍になりました。食べる飼い葉も倍になりました。"]; } },
    no("見送りました。馬は、病むと一晩で死にます。")
  ]);
  if (s.st === "bashaku") return branch(s, "商い ― 問屋を構える", "馬も人も増えてきました。荷主から荷を預かり、運ぶ手配をし、銭も貸す問屋を構えないかと勧められています。", [
    { label: "問屋を構える", desc: "財↓↓ 以後、毎年の実り↑↑ 新しい過ごし方「荷を預かり、銭を貸す」", k: "rise", apply: (st) => { st.flags.toiya = 1; st.wealth -= WS.toiya; adj(st, { en: 4 }); riseTitle(st, "問屋に"); return ["問屋を構えました。湊に着いた荷は、まずあなたの蔵に入ります。馬借の中には、こうして銭を貸す問屋になった者もいます。"]; } },
    no("見送りました。馬の背で運ぶほうが、性に合っています。")
  ], "Wikipedia「馬借」（馬借の中にも、高利貸的な問屋層と、一般の交通労務者の層があった）／「問丸」（室町時代には問屋へと展開した）");
  if (s.st === "gyomin") return branch(s, "海 ― 舟を新調する", "銭が少し貯まりました。人を乗せて漁に出られる大きな舟を、新しく造らないかと船大工が言ってきました。", [
    { label: "大きな舟を新調する", desc: "財↓ 以後ずっと財↑ 舟持ちになる", k: "rise", apply: (st) => { st.flags.bigboat = 1; st.wealth -= WS.fune; riseTitle(st, "舟持ちに"); return ["人を乗せて漁に出られる、大きな舟を新調しました。今日からあなたも舟持ちです。網を引く人手は、浦の者を雇います。"]; } },
    no("見送りました。海は、舟の大きさを選んで荒れるわけではありません。")
  ]);
  if (s.st === "hyakusho" && s.age >= 20 && !f.otona && tid !== "otona") return branch(s, "村 ― 名主職を買う", "隣の家が、田とその名主職を手放したいと言ってきました。名主職を持てば、寄合で座る場所が前になります。", [
    { label: "名主職を買い取る", desc: "財↓↓ 村のおとなに 以後、財↑", k: "rise", apply: (st) => { st.flags.otona = 1; st.flags.land = (st.flags.land || 0) + 1; st.wealth -= WS.otona; adj(st, { en: 5 }); riseTitle(st, "おとなに"); return ["隣の家から、田とその名主職を買い取りました。売券には「先祖相伝の地なれども、要用あるによって」と書いてありました。今日から、寄合の座る場所が少し前になります。"]; } },
    no("見送りました。名主職には、年貢の取りまとめもついてきます。")
  ], "Wikipedia「名主」（名主職は売買され、売券に「先祖相伝の地」「要用あるにより」などと記された）");
  if (s.st === "geino" && !f.yujoya) return branch(s, "家業 ― 店を任される", "家の遊女屋を、あなたに任せたいという話になりました。", [
    { label: "遊女屋を任される", desc: "以後、毎年の実り↑ 徳↓", k: "rise", apply: (st) => { st.flags.yujoya = 1; st.wealth -= WS.yujoya; adj(st, { toku: -2 }); riseTitle(st, "店の主に"); return ["家の遊女屋を任されました。帳場に座ると、客と女たちの顔が、銭の額に見えてきます。" + (st.year >= 1528 ? "幕府は傾城局を設けて、遊女屋から税を取っています。" : "")]; }, src: "Wikipedia「遊女」（室町幕府も遊女を取り締まり税を徴収した。1528年に傾城局を設けた）" },
    no("見送りました。")
  ]);
  return null;
}
function chEgo(s) {
  s.flags.egoAsked = 1;
  return branch(s, "町の寄り合い ― 会合衆", "堺の町の会合衆から、あなたを仲間に加えたいという話が来ました。会合衆は、町の祭礼の頭を務め、町のことを評定する商人たちです。", [
    { label: "会合衆に加わる", desc: "縁↑↑↑ 新しい過ごし方「会合衆の評定に出る」", k: "rise", apply: (st) => { st.flags.egoshu = 1; adj(st, { en: 9 }); riseTitle(st, "会合衆に"); return ["会合衆に加わりました。開口神社の祭礼で頭を務める顔ぶれに、あなたの名も並びます。"]; } },
    { label: "店が忙しいと断る", desc: "縁↓", apply: (st) => { adj(st, { en: -3 }); return ["店が忙しいと断りました。"]; } }
  ], "Wikipedia「会合衆」（室町時代から安土桃山時代の都市で自治の指導的役割を果たした組織。堺での初見は1484年、三村社〈開口神社〉の祭礼の頭を務めた記事。人数は36人とされるが、文明年間は10人と見える）");
}
function chGodo(s) {
  s.flags.godoAsked = 1;
  return branch(s, "町の寄り合い ― 大商人の合議", "博多の町を治める大商人たちの合議に、あなたも加わってほしいという話が来ました。", [
    { label: "合議に加わる", desc: "縁↑↑↑", k: "rise", apply: (st) => { st.flags.godo = 1; adj(st, { en: 9 }); riseTitle(st, "町の合議に"); return ["大商人たちの合議に加わりました。海の向こうの商いの話と、町の掟の話が、同じ席で出ます。"]; } },
    { label: "断る", desc: "縁↓", apply: (st) => { adj(st, { en: -3 }); return ["断りました。"]; } }
  ], "Wikipedia「博多」（中世には大商人たちによる合議制で治められた）");
}

/* ---- 出家：宗派を選ぶ ---- */
function chShuha(s) {
  if (s.st !== "so" || s.flags.sect) return null;
  const m = s.sex === "m", y = s.year, o = [];
  const set = (sect, lines, extra) => (st) => { st.flags.sect = sect; if (extra) extra(st); riseTitle(st, "出家"); return lines(st); };
  if (m) {
    o.push({ label: "五山の禅寺に入る（臨済宗）", desc: "学問と寺格の出世（諸山→十刹→五山の住持）。漢詩文の才が生きる", apply: set("zen", (st) => ["五山の禅寺に入りました。幕府が寺格を定め、住持は将軍家の公帖で任じられます。" + (st.age < 18 ? "はじめは喝食（かっしき）として、前髪を垂らしたまま寺の用を務めます。" : "")]), src: "Wikipedia「五山」「公帖」（足利将軍家が五山十刹などの住持を任命する辞令を公帖と呼んだ）" });
    o.push({ label: "林下の禅寺に入る（大徳寺・妙心寺）", desc: "幕府の五山とは一線を画し、坐禅の修行に打ち込む。商人や大名の帰依", apply: set("rinka", (st) => ["林下の禅寺、" + (st.flags.rinkaJi === "myoshin" ? "妙心寺" : "大徳寺") + "の門をたたきました。五山の禅僧が漢詩を作っているあいだ、こちらは坐っています。"], (st) => { st.flags.rinkaJi = R() < 0.5 ? "myoshin" : "daitoku"; }), src: "Wikipedia「林下」（五山十刹など幕府の庇護と統制下にあった叢林に対し、在野の禅寺。座禅修行に専心する厳しい禅風）" });
    o.push({ label: y >= 1457 ? "本願寺の門徒の道場に入る（一向宗）" : "浄土真宗の道場に入る（一向宗）", desc: "妻を持てる。門徒を集めて道場の坊主へ。一揆に巻き込まれることも", apply: set("ikko", () => ["浄土真宗の道場に身を寄せました。この宗派では、僧も妻を持ち、肉を食べます。" + (y >= 1457 ? "本願寺では、蓮如が門徒を増やしています。" : "")]), src: "Wikipedia「浄土真宗」（僧侶にも肉食妻帯が許される）" });
    o.push({ label: "法華宗の寺に入る（日蓮宗）", desc: "辻説法で檀那を増やす。京の町衆に広まるが、他宗と争う", apply: set("hokke", () => ["法華宗の寺に入りました。題目を唱え、ほかの宗旨は誤りだと説きます。言われたほうは、あまりいい顔をしません。"]), src: "Wikipedia「日親」（京都で辻説法を行い、延暦寺や他宗派から弾圧を受けた）" });
    o.push({ label: "時衆に加わる", desc: "念仏札を配って歩く。陣僧や、将軍家の同朋衆への道", apply: set("ji", () => ["時衆に加わり、阿弥陀仏の名を唱えて歩く身になりました。名には、阿弥号がつきます。"]), src: "Wikipedia「賦算」（時宗で「南無阿弥陀仏」の念仏札を配ること。鎌倉時代から室町時代にかけて大いに発展した）" });
    o.push({ label: "浄土宗の寺に入る", desc: "念仏を勧め、檀那の葬式を務める。穏やかな寺の暮らし", apply: set("jodo", () => ["浄土宗の寺に入りました。念仏を唱え、檀那の家の葬式で経を読みます。"]) });
    o.push({ label: "比叡山や高野山などの大寺に入る（天台・真言）", desc: monkHighBorn(s) ? "学侶として経論を学び、阿闍梨・僧都・僧正へ" : "身分の低い出は堂衆として寺の実務を担う。高い位は望みにくい", apply: set("mitsu", (st) => [monkHighBorn(st) ? "大寺に入り、学侶として経論を学ぶことになりました。" : "大寺に入りました。あなたの出では学侶にはなれず、堂衆として寺の実務を担います。高い位は、武家や公家の出の学侶が占めています。"]), src: "Wikipedia「学侶」（公家や武家の出の僧が占め、検校や阿闍梨などの高位を独占した。身分の低い出の堂衆や行人は世俗の業務に従事させられた）" });
  } else {
    o.push({ label: "禅の尼寺に入る", desc: "坐禅と勤行。京や鎌倉には尼寺の格付け（尼五山）がある", apply: set("zen", () => ["禅の尼寺に入りました。"]), src: "Wikipedia「尼五山」（室町時代、五山の制にならって臨済宗の尼寺に導入された寺格）" });
    o.push({ label: "念仏の尼寺に入る（浄土宗）", desc: "念仏を唱え、亡き人の菩提を弔う", apply: set("jodo", () => ["念仏の尼寺に入りました。"]) });
    o.push({ label: "法華宗の尼寺に入る", desc: "題目を唱える。京の町衆の女たちとの縁", apply: set("hokke", () => ["法華宗の尼寺に入りました。"]) });
  }
  return branch(s, "出家 ― どの寺に入るか", "髪を下ろしました。どの宗旨の寺に身を寄せますか。室町の世には、幕府に守られた五山の禅寺から、村の念仏の道場まで、さまざまな寺があります。", o);
}
// 僧・尼の取り立て
function chRiseMonk(s) {
  const f = s.flags, m = s.sex === "m", L = monkLadder(s), lv = L.lv != null ? L.lv : (f.mlv || 0), to = L.names[lv + 1];
  const nextLv = (st) => { if (st.flags.sect === "zen" && st.sex === "m" && !st.flags.monzeki) st.flags.sogo = lv + 1; else st.flags.mlv = lv + 1; };
  const one = (label, desc, text, extra, src) => ({ label, desc, k: "rise", apply: (st) => { nextLv(st); if (extra) extra(st); riseTitle(st, to.replace(/（.*$/, "") + "に"); return [text]; }, src });
  const sect = f.sect;
  if (!m) {
    const o = [one(to + "となる", "縁↑↑ 以後、寺の実入り↑", f.bikuni ? "比丘尼御所の住持となりました。御所のような暮らしと、御所のような気苦労が、ついてきます。" : lv === 1 ? "尼五山に数えられる尼寺の住持となりました。京では景愛寺が筆頭とされています。" : "尼寺の住持となりました。村の女たちの相談ごとが、まずあなたのところに来ます。", (st) => adj(st, { en: 6 }), lv === 1 ? "Wikipedia「尼五山」（京都の尼五山は景愛寺・護念寺・檀林寺・恵林寺・通玄寺。筆頭は景愛寺）" : undefined)];
    return branch(s, "取り立て ― " + to, "長年の勤めが認められ、" + to + "に推されました。", o, f.bikuni ? "Wikipedia「比丘尼御所」（天皇家・将軍家・摂関家などに生まれた女性が住持となった尼寺）" : undefined);
  }
  if (f.monzeki) {
    const top = lv === 2;
    return branch(s, "取り立て ― " + to, top ? (s.birthStatus === "kouzoku" ? "天台座主に任じるとの宣下が下りることになりました。比叡山の長です。中世には、天台の三門跡から法親王が座主に就くことが多くなっています。" : "大寺の別当に任じられることになりました。寺の一切を統べる長です。") : to + "に任じられることになりました。僧綱は、僧正・僧都・律師からなる僧官です。", [
      one(to + "に任じられる", "縁↑↑", top ? (s.birthStatus === "kouzoku" ? "天台座主に就きました。" : "大寺の別当に就きました。一条兼良の子・尋尊も、少僧都・大僧都を経て僧正となり、興福寺の別当になっています。") : to + "に任じられました。", (st) => adj(st, { en: 7 }))
    ], top ? (s.birthStatus === "kouzoku" ? "Wikipedia「天台座主」（中世には妙法院・青蓮院・三千院の天台三門跡から法親王が天台座主に就くことが多くなった）" : "Wikipedia「尋尊」（少僧都・大僧都を経て僧正、康正2年＝1456年に興福寺別当）") : "Wikipedia「僧綱」（僧正・僧都・律師からなる僧官）／「尋尊」");
  }
  if (sect === "zen") {
    const o = [one("公帖を受けて入寺する", "縁↑↑ 以後、寺の実入り↑", to + "に任じる公帖が、将軍家から下りました。新しい寺に入る日、寺の者たちが門の前に並んでいました。" + (lv === 2 ? "五山の住持の人事は、相国寺鹿苑院の院主が兼ねる僧録が取り仕切っています。" : ""), (st) => adj(st, { en: 6 }), lv === 2 ? "Wikipedia「僧録」（1398年以後、相国寺鹿苑院の院主が僧録司を兼ね、鹿苑僧録は五山以下を統べた）" : "Wikipedia「公帖」（足利将軍家が発給した五山十刹などの住持の辞令）")];
    if (s.year >= 1430 && lv >= 1) o.push(one("礼銭を納め、名だけの住持職（坐公文）を受ける", "財↓ 縁↑↑ 寺は移らない", "礼銭を納めて、" + to + "の公帖を受けました。実際にその寺へ住むわけではありません。名誉の住持職を「坐公文」といい、その礼銭は幕府の大事な実入りになっています。", (st) => { st.wealth -= 3; adj(st, { en: 8 }); }, "Wikipedia「公帖」（室町時代中期以後、実際には居住しない僧に名誉職として住持職を与える「坐公文」が出された。その礼銭は幕府の重要な財源になった）"));
    return branch(s, "取り立て ― " + to, "学問と修行が認められ、" + to + "に推されることになりました。禅寺の格付けは、五山を頂点に、十刹、諸山と続きます。", o, "Wikipedia「十刹」（五山に次ぎ、諸山の上）／「諸山」（五山・十刹の下の寺格）");
  }
  if (sect === "rinka") {
    const ji = f.rinkaJi === "myoshin" ? "妙心寺" : "大徳寺";
    if (lv === 0) return branch(s, "取り立て ― " + to, "修行が認められ、ある寺の住持に招かれることになりました。", [
      one("国の守護に招かれ、領国に寺を開く", "縁↑↑ 以後、寺の実入り↑", "国の守護に招かれ、領国に寺を開きました。林下の禅は、こうして地方へ広がっています。", (st) => adj(st, { en: 6 })),
      one("商人の帰依を受け、町の寺の住持になる", "財↑↑ 以後、寺の実入り↑", "町の商人たちの帰依を受け、寺の住持になりました。寄進の銭が、きちんと届きます。", (st) => { st.wealth += 4; }, "Wikipedia「大徳寺」（貴族・大名・商人・文化人など幅広い層の保護を受けた。応仁の乱後は一休が堺の豪商・尾和宗臨らの協力で復興した）")
    ], "Wikipedia「林下」");
    return branch(s, "取り立て ― " + to, ji + "の住持に推されることになりました。", [
      one(ji + "の住持になる", "縁↑↑↑", ji + "の住持になりました。" + (ji === "大徳寺" && s.year >= 1474 ? "一休宗純も、後土御門天皇の勅命で大徳寺の住持になっています。" : ""), (st) => adj(st, { en: 9 }), ji === "大徳寺" ? "Wikipedia「一休宗純」（文明6年＝1474年、後土御門天皇の勅命により大徳寺の住持）" : "Wikipedia「妙心寺」")
    ], "Wikipedia「林下」（代表的な林下の寺院に大徳寺・妙心寺）");
  }
  if (sect === "ikko") {
    if (lv === 0) return branch(s, "取り立て ― 道場の坊主", "あなたのもとに通う門徒が増え、道場の坊主を務めてほしいという話になりました。", [
      one("村の惣道場を預かる坊主になる", "縁↑↑ 新しい過ごし方「講を開き、門徒をまとめる」", "村の惣道場を預かる坊主になりました。月に一度の講の日には、村じゅうの門徒が集まります。", (st) => adj(st, { en: 7 })),
      one("自分の道場を開き、本尊の名号を受ける", "徳↑ 以後、門徒が集まりやすい", "自分の道場を開きました。" + (s.year >= 1457 ? "本願寺の蓮如から、道場の本尊として名号を受けました。" : "本尊には、阿弥陀仏の名号を掛けました。"), (st) => { adj(st, { toku: 3 }); st.flags.dojo = 1; })
    ], "Wikipedia「蓮如」（門徒個人が所有する「道場」、村落ごとの「惣道場」の本尊に十字名号・六字名号・阿弥陀如来絵像を与えた）");
    return branch(s, "取り立て ― 寺内町の坊主", "門徒の数は、もう道場に入りきりません。堀と土塁に囲まれた寺内町の寺に移って、坊主を務めてほしいと頼まれました。", [
      one("寺内町の寺に移る", "縁↑↑↑ 以後、寺の実入り↑ 一揆と戦に巻き込まれやすい", "寺内町の寺に移りました。堀の内側には、坊主の住まいと門徒の町屋が並んでいます。" + (s.year >= 1471 && s.year < 1475 ? "吉崎には、門徒が泊まる多屋が立ち並んでいるそうです。" : ""), (st) => adj(st, { en: 9 }))
    ], "Wikipedia「寺内町」（中世後期から浄土真宗などの寺院を中心に建設された都市。多くは環濠で囲われ、坊主など宗教関係者と信仰者の町屋で構成された）");
  }
  if (sect === "hokke") {
    if (lv === 0) return branch(s, "取り立て ― 住持", "あなたの説法に帰依する檀那が増え、寺の住持に推されることになりました。", [
      one("京の町衆を檀那に持つ寺の住持になる", "財↑ 以後、寺の実入り↑", "京の町衆を檀那に持つ寺の住持になりました。題目を唱える声は、町の辻から辻へ伝わっていきます。", (st) => { st.region = "kyo"; st.wealth += 2; }, "Wikipedia「法華一揆」（天文年間、京都では日蓮宗の信仰が多くの町衆に浸透した）"),
      one("地方に下って寺を開く", "縁↑↑ 以後、寺の実入り↑", "地方に下って寺を開きました。都の騒ぎからは、少し遠くなります。", (st) => adj(st, { en: 5 }))
    ]);
    return branch(s, "取り立て ― " + to, "朝廷から、あなたを" + to + "に任じるとの話が来ました。", [
      one(to + "に任じられる", "縁↑↑", to + "に任じられました。法華の僧が僧綱に任じられることに、延暦寺は面白くない顔をしています。", (st) => adj(st, { en: 7 }))
    ], "Wikipedia「法華一揆」（朝廷の公認を得て広まり、僧正・僧都に任じられる者が多くなると、延暦寺の反発が起きた）");
  }
  if (sect === "ji") return branch(s, "取り立て ― 召し出し", "あなたの念仏と目利きの評判を聞いた武家から、召し出しの話が来ました。", [
    one("将軍家の同朋衆として仕える", "以後、毎年の実り↑↑ 縁↑↑ 京に移る", "将軍家の同朋衆に加えられ、阿弥号を名乗って将軍の近くで雑務や芸能を務めることになりました。", (st) => { st.flags.dobo = 1; st.flags.doboshu = 1; st.region = "kyo"; adj(st, { en: 8 }); }, "Wikipedia「同朋衆」（将軍の近くで雑務や芸能にあたり、時衆に由来する阿弥号を名乗った）"),
    one("大名の陣僧として仕える", "以後、毎年の実り↑ 戦場に出る", "大名の陣僧として仕えることになりました。戦のたびに陣に従い、討ち死にした者を弔います。", (st) => { st.flags.jinsoLord = 1; adj(st, { en: 4 }); }, "Wikipedia「同朋衆」（合戦に同行する陣僧の中に時衆の僧が多かった）")
  ]);
  if (sect === "jodo") return branch(s, "取り立て ― 住持", "檀那たちに推されて、念仏の寺の住持になることになりました。", [
    one("寺の住持になる", "縁↑↑ 以後、寺の実入り↑", "念仏の寺の住持になりました。檀那の家の葬式は、これからはあなたが仕切ります。", (st) => adj(st, { en: 6 }))
  ]);
  if (sect === "mitsu") {
    const hi = monkHighBorn(s);
    if (!hi) return branch(s, "取り立て ― 堂衆", "寺の実務の多くを、あなたが預かることになりました。", [
      one("寺の実務を預かる", "財↑ 縁↑", "寺の警備や運営の実務を預かることになりました。学侶たちは経を読み、あなたは蔵の鍵を持っています。", (st) => { st.wealth += 2; adj(st, { en: 4 }); })
    ], "Wikipedia「堂衆」（学侶より下位、行人より上位とされ、寺院内の警備や管理運営の実務を扱った）");
    return branch(s, "取り立て ― " + to, lv === 0 ? "修学が認められ、阿闍梨の位を受けることになりました。" : to + "に任じられることになりました。", [
      one(lv === 0 ? "阿闍梨の位を受ける" : to + "に任じられる", "縁↑↑ 以後、寺の実入り↑", lv === 0 ? "阿闍梨の位を受けました。衆僧の模範となるべき高い位です。" : to + "に任じられました。", (st) => adj(st, { en: 6 }), lv === 0 ? "Wikipedia「阿闍梨」（中世の日本密教では、衆僧の模範となる特別な資格を持つ高位の僧の称号）" : "Wikipedia「僧綱」")
    ], "Wikipedia「学侶」");
  }
  return null;
}
// 武家・公家の女が段を上がると増える過ごし方
function womanPlans(s, o) {
  if (s.flags.oku === "en" && s.married && s.spouseAlive) o.push({ id: "bf_en", label: "家臣の縁組を取り持つ", desc: "縁↑↑", eff: { en: 3 } });
  if (s.flags.goken === "kouken") o.push({ id: "bf_inban", label: "自分の印判で文書を出し、家を取り仕切る", desc: "縁↑ 財↑ 才↑", eff: { en: 1.5, inc: 0.2, sai: 1 } });
}
// 段を上がったことによる毎年の実入り（増える分を返す）
function riseIncome(s, inc) {
  const f = s.flags; let a = 0;
  if (s.st === "kuge" && isOfficial(s)) { if (f.kgBen) a += 2; if (f.denju) a += 3; }
  if (s.st === "kuge" && s.sex === "f" && f.ny >= 2) a += f.ny >= 3 ? 4 : 2;
  if (s.st === "shugo" && s.sex === "m") { if (f.katoku) a += inc * 0.1; if (f.kosd && !f.katoku) a += inc * 0.06; }
  if (s.sex === "f" && (isBuke(s) || s.st === "kuge")) { if (f.oku === "kura") a += inc * 0.06; if (f.goken === "ichigo") a += inc * 0.15; if (f.goken === "kouken") a += inc * 0.1; }
  if (s.st === "machishu") { if (f.doso) a += 3; if (f.egoshu || f.godo) a += 1; }
  if (s.st === "bashaku" && f.toiya) a += 2;
  if (s.st === "gyomin" && f.keigo) a += 2.5;
  if (s.st === "geino") { a += [0, 0.8, 2][f.kuse || 0] + (f.gz ? (f.gz >= 2 ? (f.gzNo ? 1.5 : 2.5) : 0.8) : 0) + (f.niwaTop ? 2.5 : 0) + (f.yujoya ? 1.5 : 0); }
  if (s.st === "so") { if (f.mlv) a += [0, 1.5, 3, 6][Math.min(3, f.mlv)] * (f.nobleMonk ? 3 : 1); if (f.jinsoLord) a += 2; }
  return a;
}

/* ---------------- 史実イベント（年・地域固定） ---------------- */
// y: 年 or [開始, 終了], reg: 地域配列（null=全国）, kuni: 国名配列, when: 追加条件
function poorOf(s) { return !(isNoble(s) || s.st === "shugo" || (s.st === "kokujin" && !s.flags.rodo) || s.wealth > 20); }
function famineFx(name, desc, base) {
  return (s) => {
    const poor = poorOf(s);
    adj(s, { hp: poor ? -10 : -2, w: poor ? -1 : -0.05 * Math.max(0, s.wealth) });
    addRisk(s, poor ? base : 0.01, "飢え（" + name + "）", desc);
  };
}
const HIST = [
  { y: 1336, t: "足利尊氏が京を押さえ、建武式目を定めました。後醍醐天皇は吉野へ逃れ、朝廷が二つになりました。ここから約六十年、元号も二つあります（南北朝の分裂）。", k: "hist", src: "Wikipedia「建武式目」（建武3年11月7日）／「元号一覧 (日本)」（延元への改元と吉野朝廷の成立）" },
  { y: 1336, reg: ["kinai"], tags: ["war"], t: "五月、摂津の湊川で、足利の大軍と新田義貞・楠木正成の軍が戦いました。楠木正成は討ち死にしました（湊川の戦い）。", k: "hist", src: "Wikipedia「湊川の戦い」（延元元年/建武3年5月25日）", fx: (s) => addRisk(s, s.st === "kokujin" && s.sex === "m" && s.age >= 15 ? 0.04 : 0.005, "湊川の戦いに巻き込まれて", "兵の通り道に、たまたま家がありました。") },
  { y: 1348, reg: ["kinai"], tags: ["war"], t: "正月、河内の四條畷で、楠木正成の子・正行が幕府の大軍に挑み、討ち死にしました（四條畷の戦い）。", k: "hist", src: "Wikipedia「四條畷の戦い」（正平3年/貞和4年1月5日。幕府の決定的勝利）", fx: (s) => addRisk(s, s.st === "kokujin" && s.sex === "m" && s.age >= 15 ? 0.03 : 0.004, "四條畷の戦いに巻き込まれて", "野崎の村は、戦の通り道でした。") },
  { y: 1350, reg: ["kyushu", "saigoku"], t: "海の向こうの高麗の記録は、この年を「倭寇の侵すは此より始まる」と書きました（庚寅の倭寇）。浜の誰それが、近ごろ羽振りがいいそうです。", k: "hist", src: "Wikipedia「倭寇」（『高麗史』庚寅＝1350年2月条。ただしそれ以前にも記事は多い）" },
  { y: [1350, 1352], when: (s) => !polAffected(s), t: "将軍の足利尊氏と弟の直義が争い、武士たちが二つに割れています（観応の擾乱）。昨日の味方が、今日の敵です。", k: "hist", src: "Wikipedia「観応の擾乱」（1350〜1352年）" },
  { y: 1352, reg: ["kinai", "togoku"], when: (s) => !s.flags.rb1352, t: "幕府が半済令を出しました。近江・美濃・尾張の荘園では、今年の年貢の半分を、守護が兵粮料として取ってよいことになりました。半分で済むと思っている人は、いません。", k: "hist", src: "Wikipedia「半済令」（1352年7月。8月には河内・和泉・伊賀・伊勢・志摩へ拡大）" },
  { y: 1356, reg: ["kyo"], when: (s) => isNoble(s) || s.st === "shugo", t: "二条良基が、連歌師の救済とともに連歌集『菟玖波集』を編みました。翌年には勅撰に准じる扱いを受けます。連歌が、和歌と肩を並べました。", k: "hist", src: "Wikipedia「菟玖波集」（1356年成立、1357年閏7月に准勅撰）" },
  { y: 1361, reg: ["kinai", "saigoku"], tags: ["disaster"], t: "六月、大きな地震があり、畿内や熊野、紀伊水道の浦々に津波が来ました（正平地震）。", k: "hist", src: "Wikipedia「正平地震」（正平16年6月24日。M8 1/4〜8.5）", fx: (s) => { adj(s, { w: -0.3 * sc(s) }); addRisk(s, s.st === "gyomin" ? 0.1 : 0.01, "正平地震", s.st === "gyomin" ? "海が引いていくのを、浜で見ていました。" : "家が潰れ、そのまま梁の下にいました。"); } },
  { y: 1368, when: (s) => ["kokujin", "shugo", "kuge", "hyakusho"].includes(s.st), t: "幕府が応安の半済令を出しました。皇族や寺社、摂関家の領地などを除き、荘園の年貢を領主と守護方の武士で半分ずつ分けることが、ずっと認められることになりました。", k: "hist", src: "Wikipedia「半済令」（1368年6月の応安の半済令）", fx: (s) => { if (s.st === "kuge") { adj(s, { w: -0.4 * sc(s) }); s.flags.hanzei = 1; } } },
  { y: 1375, reg: ["kyo"], t: "京の新熊野神社で、大和の猿楽の観阿弥と、その子の世阿弥が演じた猿楽能を、若い将軍の足利義満が見物しました。以来、将軍が観世の一座をひいきにしています。", k: "hist", src: "Wikipedia「観阿弥」（1375年、1374年説もあり。京都新熊野神社）" },
  { y: 1386, when: (s) => s.st === "so", t: "幕府が禅寺の格付け（五山）を改めました。南禅寺を「五山の上」とし、将軍家の相国寺を五山に入れ、京都五山と鎌倉五山に分けました。", k: "hist", src: "Wikipedia「五山」（至徳3年7月10日）" },
  { y: 1391, reg: ["kyo"], tags: ["war"], when: (s) => !polAffected(s), t: "山名氏清らが幕府に背いて京に攻め入り、敗れて討たれました（明徳の乱）。", k: "hist", src: "Wikipedia「明徳の乱」", fx: (s) => addRisk(s, 0.005, "明徳の乱の兵に巻き込まれて", "京での戦は、すぐに終わりました。あなたの一生も。") },
  { y: 1392, t: "南朝の後亀山天皇が吉野から京に戻り、三種の神器を北朝の後小松天皇に渡しました。朝廷が一つに戻り、元号も一つになりました（南北朝の合一）。", k: "hist", src: "Wikipedia「明徳の和約」（明徳3年閏10月5日）" },
  { y: 1393, reg: ["kyo"], when: (s) => s.st === "machishu" && tierId(s) === "doso", t: "幕府が、京の土倉に年六千貫の役銭を納めさせることにしました。そのかわり、寺社などからの臨時の取り立ては認めないそうです。払う先が一つにまとまりました。額は、まとまっていません。", k: "hist", src: "Wikipedia「土倉」（明徳4年＝1393年、年間6,000貫文の納付と引き換えに寺社等の支配権を否定）", fx: (s) => adj(s, { w: -0.5 * sc(s) }) },
  { y: 1394, tags: ["epidemic"], epi: "hoso", t: "疱瘡が流行り、そのために元号が「応永」に改められました。病のほうは、改元を気にしていません（応永の改元）。", k: "hist", src: "Wikipedia「元号一覧 (日本)」（応永：疫病〈疱瘡〉の流行による改元）" },
  { y: 1397, reg: ["kyo"], t: "足利義満が、北山に山荘を造り始めました。のちの鹿苑寺、金閣です。", k: "hist", src: "Wikipedia「鹿苑寺」（応永4年＝1397年創建、開基は足利義満）" },
  { y: 1399, reg: ["kinai"], tags: ["war"], t: "大内義弘が堺に立てこもって幕府に背き、討たれました（応永の乱）。堺の町は、戦場になりました。", k: "hist", src: "Wikipedia「応永の乱」（1399年、場所は堺）", fx: (s) => { if (tierId(s) === "sakai") { addRisk(s, 0.04, "応永の乱の兵火で", "堺の町は、焼かれました。"); s.wealth *= 0.6; } } },
  { y: 1404, reg: ["kyushu", "kinai", "kyo"], t: "明との貿易は、勘合を持った船に限られるようになりました。博多や堺の商人が、遣明船に荷を積もうと動いています（勘合貿易）。", k: "hist", src: "Wikipedia「日明貿易」（1401年から1549年まで19回。1404年以降は勘合を持つ者に限られた）" },
  { y: 1416, reg: ["togoku"], tags: ["war"], t: "前の関東管領・上杉禅秀が鎌倉公方の足利持氏に背き、鎌倉を攻めました。翌年正月、禅秀は鎌倉の雪ノ下で自害しました（上杉禅秀の乱）。", k: "hist", src: "Wikipedia「上杉禅秀の乱」（応永23年＝1416年。翌年1月10日に自害して収束）", fx: (s) => addRisk(s, s.st === "kokujin" && s.sex === "m" && s.age >= 15 ? 0.03 : 0.004, "上杉禅秀の乱で", "鎌倉へ向かう道でした。") },
  { y: 1419, reg: ["kyushu"], t: "六月、朝鮮の大軍が対馬に攻め寄せ、ひと月足らずで引き上げました（応永の外寇）。", k: "hist", src: "Wikipedia「応永の外寇」（応永26年6月20日〜7月3日。朝鮮軍17,285人）" },
  { y: [1420, 1421], tags: ["famine"], t: "異常な天気が続き、大飢饉です（応永の大飢饉）。", k: "hist", src: "Wikipedia「正長の土一揆」（応永27年と翌28年の大飢饉）", fx: famineFx("応永の大飢饉", "冷たい夏のあとの、長い冬でした。", 0.045) },
  { y: 1428, tags: ["epidemic"], t: "飢饉に続いて、三日病という疫病が流行っています。将軍も帝も代替わりし、世の中が落ち着きません。", k: "hist", src: "Wikipedia「正長の土一揆」（正長元年、飢饉と疫病〈三日病〉、足利義持から義教への交代、称光天皇の死）", epi: "mikka" },
  { y: 1428, reg: ["kinai", "kyo"], t: "九月、徳政を求める一揆が京に乱入し、酒屋や土倉を打ち壊して、借銭の証文を破りました。のちに奈良の尋尊は、これを「日本開白以来、土民の蜂起、是初めなり」と書き記します（正長の土一揆）。大和の柳生の地蔵の石には、「正長元年ヨリサキ者カンヘ四カンカウニヲヰメアルヘカラス」（正長元年より前の借りは、神戸四か郷にはない）と刻まれました。", k: "hist", src: "Wikipedia「正長の土一揆」（『大乗院日記目録』は1430年生まれの尋尊が後年に記した評価。柳生の徳政碑文）" },
  { y: 1434, reg: ["kyo"], when: (s) => s.st === "geino" || isNoble(s), t: "世阿弥が、将軍の足利義教に佐渡へ流されたそうです。理由は、誰も知りません。世阿弥はのちに『金島書』で、無実の罪だと書き残します。", k: "hist", src: "Wikipedia「世阿弥」（1434年佐渡配流。公的記録に流罪の記録はなく、原因は不明。『金島書』）" },
  { y: 1438, reg: ["togoku"], tags: ["war"], t: "鎌倉公方の足利持氏が幕府と争い、敗れました。持氏は翌年、自害に追い込まれます（永享の乱）。", k: "hist", src: "Wikipedia「永享の乱」（永享10〜11年）", fx: (s) => addRisk(s, s.st === "kokujin" && s.sex === "m" && s.age >= 15 ? 0.03 : 0.004, "永享の乱で", "鎌倉の谷戸は、逃げ場がありませんでした。") },
  { y: 1440, reg: ["togoku"], tags: ["war"], t: "持氏の遺児を担いで、下総の結城氏朝が結城城に立てこもりました。幕府の大軍が城を囲んでいます（結城合戦）。", k: "hist", src: "Wikipedia「結城合戦」（永享12年＝1440年〜嘉吉元年）", fx: (s) => addRisk(s, kuniIs(s, "下総", "常陸") ? 0.02 : 0.003, "結城合戦で", "城の外の村は、囲む側の兵の宿でした。") },
  { y: 1441, reg: ["kyo"], when: (s) => !polAffected(s), t: "六月、播磨などの守護・赤松満祐が、将軍の足利義教を自分の屋敷に招いて殺しました（嘉吉の乱）。赤松の一族は屋敷に火を放ち、将軍の首を槍の先に掲げて、播磨へ引き上げていきました。", k: "hist", src: "Wikipedia「嘉吉の乱」（嘉吉元年＝1441年6月。満祐らは邸に火を放ち、将軍の首を槍先に掲げて京を退去した）" },
  { y: 1441, reg: ["saigoku"], kuni: ["播磨", "備前"], tags: ["war"], t: "赤松満祐が播磨に戻り、幕府の討伐軍を迎え撃っています。九月までに、満祐は討たれました（嘉吉の乱）。", k: "hist", src: "Wikipedia「嘉吉の乱」（領国の播磨で幕府方討伐軍に敗れて討たれた）", fx: (s) => addRisk(s, s.st === "kokujin" && s.sex === "m" ? 0.06 : 0.01, "嘉吉の乱の戦で", "赤松の城は、九月までに落ちました。") },
  { y: 1444, reg: ["kyo"], t: "比叡山の強訴を受けて、幕府が北野社の麹座の独り占めをやめさせました。怒った麹座の神人が北野社に立てこもり、四月、管領の兵が攻めて、北野社のあたりは焼けました（文安の麹騒動）。", k: "hist", src: "Wikipedia「文安の麹騒動」（文安元年4月13日）" },
  { y: 1454, reg: ["kyo", "kinai"], t: "また土一揆です。今度の幕府は、借りた額か貸した額の一割を納めれば、帳消しにも据え置きにもしてやる、という徳政令を出しました（分一銭）。どちらに転んでも、幕府には一割が入ります。", k: "hist", src: "Wikipedia「徳政令」（1454年の土一揆を機に分一銭。債権債務額の1割を幕府に納めさせた）" },
  { y: 1455, reg: ["togoku"], tags: ["war"], t: "鎌倉公方の足利成氏が関東管領の上杉憲忠を殺し、関東が二つに割れました。この戦は、二十八年続きます（享徳の乱）。", k: "hist", src: "Wikipedia「享徳の乱」（享徳3年12月27日＝1455年1月15日〜1483年）", fx: (s) => addRisk(s, s.st === "kokujin" && s.sex === "m" && s.age >= 15 ? 0.04 : 0.005, "享徳の乱の戦で", "分倍河原か、五十子か。どこで倒れたのかは分かりません。") },
  { y: 1457, reg: ["togoku"], kuni: ["武蔵", "相模"], t: "扇谷上杉家の家宰・太田道灌が、武蔵の江戸に城を築きました。", k: "hist", src: "Wikipedia「太田道灌」（康正2年〜長禄元年に河越城・江戸城を築いた）" },
  { y: 1457, reg: ["ou"], t: "海の向こうの渡島で、アイヌの首領コシャマインが和人と戦っていると伝わってきました。志濃里の鍛冶屋と客のアイヌとの口論が、きっかけだったそうです（コシャマインの戦い）。", k: "hist", src: "Wikipedia「コシャマインの戦い」（1457年。伝える『新羅之記録』は200年後の文献で、検証が必要とされる）" },
  { y: 1459, reg: ["kyo"], tags: ["flood"], t: "八月、大風が京を直撃し、賀茂川があふれて、多くの家が流されました。", k: "hist", src: "Wikipedia「長禄・寛正の飢饉」（長禄3年旧暦8月、台風で賀茂川が氾濫）", fx: (s) => { adj(s, { w: -0.2 * sc(s) }); addRisk(s, s.st === "geino" && tierId(s) === "kawara" ? 0.05 : 0.008, "賀茂川の洪水", "河原の小屋は、川のいちばん近くにありました。"); } },
  { y: [1460, 1461], reg: ["togoku", "hokuriku", "saigoku", "kyushu", "ou", "kinai"], tags: ["famine"], t: "日照りと長雨と虫と疫病が、かわるがわる来ます。大飢饉です（寛正の飢饉）。", k: "hist", src: "Wikipedia「長禄・寛正の飢饉」（1459〜1461年。全国に飢饉が広がった）", fx: famineFx("寛正の飢饉", "蕨の根も、もう掘り尽くされていました。", 0.05) },
  { y: 1461, reg: ["kyo"], tags: ["famine"], t: "京には飢えた人々が流れ込み、この年の最初の二か月で八万二千人が死んだといいます。時衆の願阿弥が六角堂の南で粟粥をふるまいましたが、ひと月もたずにやめ、四条と五条の橋の下に、ひと穴に千体とも二千体ともいう亡骸を埋めました（寛正の飢饉）。将軍の足利義政は、花の御所の造り替えに夢中です。", k: "hist", src: "Wikipedia「長禄・寛正の飢饉」（『碧山日録』ほか。8万2千の餓死者、願阿弥の施行、義政の花の御所改築）", fx: famineFx("寛正の飢饉", "鴨川の水は、もう誰も飲みませんでした。", 0.12) },
  { y: [1467, 1477], reg: ["kyo"], tags: ["war"], t: "京の町なかで、東軍と西軍の戦が続いています（応仁の乱）。屋敷も寺も、片端から焼けていきます。", k: "hist", src: "Wikipedia「応仁の乱」（1467〜1477年）", fx: (s) => { adj(s, { w: -0.08 * Math.max(0, s.wealth) }); addRisk(s, 0.012, "応仁の乱の兵火で", "火は、東軍の陣からとも、西軍の陣からとも言われました。"); } },
  { y: 1467, when: (s) => s.st === "so" && s.flags.sect === "zen", t: "画僧の雪舟が、遣明船に乗って明へ渡ったそうです。", k: "hist", src: "Wikipedia「雪舟」（応仁元年に遣明船で明へ渡航）" },
  { y: 1468, reg: ["kyo"], t: "三月、東軍の足軽大将・骨皮道賢が稲荷山に陣を張っていましたが、西軍に攻められて討ち死にし、稲荷社は焼けました（応仁の乱）。足軽にも、大将がいます。", k: "hist", src: "Wikipedia「応仁の乱」（応仁2年3月21日）" },
  { y: 1468, reg: ["saigoku"], kuni: ["土佐"], t: "京の戦を避けて、前の関白・一条教房が、家領の幡多荘に下ってきました。四万十川のほとりの中村に館を構え、京から公家や職人もついてきたそうです。", k: "hist", src: "Wikipedia「一条教房」（応仁2年＝1468年9月、土佐国幡多荘に下向し中村に住む）" },
  { y: 1471, reg: ["hokuriku"], t: "本願寺の蓮如が、越前の吉崎に坊舎を建てました。門徒が奥羽からも集まり、荒れ地だった吉崎に、宿坊が立ち並んでいます。", k: "hist", src: "Wikipedia「蓮如」（文明3年＝1471年、越前吉崎に吉崎御坊を建立。信者は奥羽からも集まった）", fx: (s) => { if (s.age >= 10 && R() < 0.3) s.flags.monto = 1; } },
  { y: 1477, reg: ["kyo"], t: "十一月、西軍の陣が引き払われ、十一年続いた京の戦が終わりました（応仁の乱）。勝った者は、特にいません。", k: "hist", src: "Wikipedia「応仁の乱」（文明9年11月。西軍の消滅、京都の荒廃）" },
  { y: 1480, reg: ["kyo"], t: "京の七つの入り口に置かれた関所で、関銭が取られています。内裏の修理のためという話でしたが、将軍の妻・日野富子が懐に入れているそうです。怒った人々が一揆を起こし、関所を打ち壊しました。", k: "hist", src: "Wikipedia「日野富子」（長禄3年以降の京都七口関。文明12年＝1480年の徳政一揆で関所破壊）" },
  { y: 1482, reg: ["kyo"], t: "前の将軍・足利義政が、東山に山荘を造り始めました。のちの慈照寺、銀閣です。庭は、河原者の善阿弥の子や孫が手がけたといいます。", k: "hist", src: "Wikipedia「慈照寺」（文明14年＝1482年から東山山荘を造営）／「河原者」（銀閣寺の庭園は善阿弥の子と孫の作）" },
  { y: 1483, reg: ["kyo", "kinai"], when: (s) => ["hyakusho", "machishu", "bashaku", "gyomin"].includes(s.st), t: "京の東寺が、「近ごろ境内の地下人どもが勝手に名字を名乗っている。先代未聞である」として、名字を名乗るのを禁じたそうです。百姓が名字を欲しがる時代です。", k: "hist", src: "Wikipedia「名字」（1483年、東寺の僧侶らの決定）" },
  { y: 1486, reg: ["togoku"], t: "江戸城を築いた太田道灌が、主君の上杉定正の館に招かれ、殺されました。", k: "hist", src: "Wikipedia「太田道灌」（文明18年＝1486年。主君の上杉定正に疎まれ暗殺された）" },
  { y: 1488, reg: ["hokuriku"], t: "加賀の一向一揆が、守護の富樫政親を高尾城に滅ぼしました。こののち加賀は「百姓の持ちたる国」と呼ばれます。", k: "hist", src: "Wikipedia「加賀一向一揆」（長享2年＝1488年。以後1580年まで）" },
  { y: 1493, reg: ["kyo"], when: (s) => !polAffected(s), t: "管領の細川政元が将軍の足利義材を追い落とし、別の将軍を立てました（明応の政変）。将軍を家臣が取り替える時代になりました。", k: "hist", src: "Wikipedia「明応の政変」（明応2年＝1493年4月）" },
  { y: 1493, reg: ["togoku"], kuni: ["駿河", "相模", "武蔵"], t: "伊勢新九郎盛時（のちの伊勢宗瑞。後の世には北条早雲の名で知られます）が、伊豆に攻め込みました。本人は、生涯一度も「北条」とは名乗っていません。", k: "hist", src: "Wikipedia「北条早雲」（明応2年の伊豆討ち入り。俗名は伊勢盛時で、明応4年までに出家して早雲庵宗瑞。本人は伊勢宗瑞などと署名した）" },
  { y: 1498, reg: ["togoku", "kinai"], tags: ["disaster"], t: "八月、東海道の沖で大地震があり、大津波が来ました（明応地震）。遠江の浜名湖は、海とつながりました。鎌倉では、津波が大仏の堂まで来たといいます。", k: "hist", src: "Wikipedia「明応地震」（明応7年8月25日。浜名湖が今切で海とつながる。鎌倉の鶴岡八幡宮参道・高徳院にも津波）", fx: (s) => { const coast = s.st === "gyomin" || kuniIs(s, "遠江", "駿河", "相模"); adj(s, { w: -0.3 * sc(s) }); addRisk(s, s.st === "gyomin" ? 0.15 : coast ? 0.03 : 0.004, "明応地震の津波", "海が、いったん遠くへ下がりました。それを見に行ったのが、いけませんでした。"); } },
  { y: 1500, reg: ["kyo"], t: "応仁の乱から三十三年止まっていた祇園会が、町衆の手で再び行われました。幕府の奉行が古老から昔の山鉾のことを聞き取り、乱の前には六十基の山鉾があったと書き残しました。", k: "hist", src: "Wikipedia「祇園祭」（1500年＝明応9年に再興。乱前の山鉾60基）", fx: (s) => { if (s.st === "machishu") adj(s, { en: 2 }); } },
  { y: 1500, reg: ["kyo"], when: (s) => isNoble(s) || s.st === "machishu", t: "九月、後土御門天皇が亡くなりました。葬儀の費用がなく、亡骸は四十三日も御所に置かれたままでした。", k: "hist", src: "Wikipedia「後土御門天皇」（『後法興院記』明応9年11月11日条「崩御以降四十三日なり」）" },
  { y: 1510, reg: ["kyushu"], t: "朝鮮の三浦に住む日本人と対馬の者たちが、朝鮮で兵を挙げ、敗れました（三浦の乱）。", k: "hist", src: "Wikipedia「三浦の乱」（1510年4月）" },
  { y: 1512, reg: ["kyo", "kinai", "kyushu"], t: "見慣れない瘡の病が、文献に書かれるようになりました。のちの名を、梅毒といいます。海を渡ってきたようです。", k: "hist", src: "Wikipedia「梅毒」（日本では1512年に初めて文献に登場。倭寇によると考えられている）" },
  { y: 1518, reg: ["kyo", "kinai"], t: "富士を望む庵に住む世捨て人が、小歌を集めた『閑吟集』を編んだそうです。「なにせうぞ くすんで 一期は夢よ ただ狂へ」。", k: "hist", src: "Wikipedia「閑吟集」（永正15年＝1518年成立）" },
  { y: 1521, reg: ["kyo"], t: "後柏原天皇が、位を継いでから二十二年目にして、ようやく即位の礼を挙げました。費用が集まらなかったのです。", k: "hist", src: "Wikipedia「後柏原天皇」（大永元年＝1521年3月22日、即位22年目に即位の礼）" },
  { y: 1523, reg: ["kyushu", "kinai"], when: (s) => ["machishu", "shugo", "kokujin"].includes(s.st), t: "明の寧波で、日本から渡った遣明船の一行どうしが争い、騒ぎになったそうです（寧波の乱）。", k: "hist", src: "Wikipedia「寧波の乱」（1523年＝大永3年）" },
  { y: 1526, reg: ["togoku"], kuni: ["駿河", "遠江"], t: "今川氏親が、領国の掟『今川仮名目録』三十三か条を定めました。", k: "hist", src: "Wikipedia「分国法」（今川仮名目録。大永6年＝1526年、33か条）" },
  { y: 1528, reg: ["kyo"], when: (s) => s.st === "geino", t: "幕府が傾城局を設け、遊女屋を取り締まって、税を取ることにしました。", k: "hist", src: "Wikipedia「遊女」（大永8年＝1528年に傾城局を設けた）", fx: (s) => { if (tierId(s) === "yujo") adj(s, { w: -0.4 }); } },
  { y: 1532, reg: ["kyo", "kinai"], tags: ["war"], t: "八月、山科の本願寺が、六角の兵と京の法華宗の門徒に焼き討ちされました。土塁に囲まれた寺内町ごと、燃えました。", k: "hist", src: "Wikipedia「山科本願寺」（天文元年8月24日）", fx: (s) => { if ((s.flags.monto || (s.st === "so" && s.flags.sect === "ikko")) && s.region === "kinai") addRisk(s, 0.04, "山科本願寺の焼き討ちで", "土塁の内側にいました。"); } },
  { y: 1536, reg: ["ou"], kuni: ["陸奥"], t: "伊達稙宗が、百七十一か条の『塵芥集』を定めました。", k: "hist", src: "Wikipedia「分国法」（塵芥集。天文5年＝1536年、171か条）" },
  { y: 1536, reg: ["kyo"], tags: ["war"], t: "七月、延暦寺と六角の兵が京に攻め入り、法華宗の寺々を焼きました。火は燃え広がり、下京はすべて、上京も三分の一ほどが焼けました（天文法華の乱）。", k: "hist", src: "Wikipedia「天文法華の乱」（1536年。兵火の被害は応仁の乱を上回った）", fx: (s) => { adj(s, { w: -0.25 * Math.max(0, s.wealth) }); addRisk(s, s.flags.hokke || (s.st === "so" && s.flags.sect === "hokke") ? 0.04 : 0.015, "天文法華の乱の兵火で", "下京は、一日で燃えました。"); } },
  { y: 1540, tags: ["famine", "epidemic"], t: "去年の大雨と蝗に続いて、大飢饉と疫病です（天文の飢饉）。後奈良天皇は、金字で般若心経を写し、「民の父母として徳が足りず、心が痛む」と書き添えました。", k: "hist", src: "Wikipedia「天文の飢饉」（天文9年＝1540年）／「後奈良天皇」（1540年6月、疾病終息を願った般若心経の奥書）", fx: famineFx("天文の飢饉", "春の大水のあとでした。", 0.045) },
  { y: 1543, reg: ["kyushu"], t: "八月、大隅の種子島に一艘の船が流れ着きました。そこから、鉄砲という武器が伝わったといいます（鉄砲伝来）。", k: "hist", src: "Wikipedia「鉄砲伝来」（『鉄炮記』による天文12年＝1543年8月25日。年代には諸説ある）" },
  { y: 1547, reg: ["togoku"], t: "甲斐の武田晴信（のちの信玄）が、『甲州法度之次第』を定めました。", k: "hist", src: "Wikipedia「分国法」（甲州法度次第。天文16年＝1547年）" },
  { y: 1549, reg: ["kinai"], kuni: ["近江"], t: "近江の観音寺城の城下、石寺の新市が「楽市」とされていることが、六角氏の文書に見えます。座に入っていなくても、商いができる市です。", k: "hist", src: "Wikipedia「楽市・楽座」（天文18年＝1549年12月の六角氏奉行人連署奉書案が「楽市」の初見。石寺新市が楽市であったことを示すが、設定した主体は明らかでない）" },
  { y: 1549, reg: ["kyushu"], t: "鹿児島に、フランシスコ・ザビエルという南蛮の僧がやって来て、キリストの教えを説き始めました。", k: "hist", src: "Wikipedia「フランシスコ・ザビエル」（1549年＝天文18年、日本に初めてキリスト教を伝えた）" },
  { y: 1551, reg: ["saigoku", "kyushu"], t: "周防の大内義隆が、重臣の陶隆房に背かれ、長門の大寧寺で自害しました（大寧寺の変）。", k: "hist", src: "Wikipedia「大寧寺の変」（天文20年＝1551年。陶軍が山口に侵攻し、大内義隆は長門の大寧寺で自害）", fx: (s) => { if (kuniIs(s, "周防")) addRisk(s, s.st === "kokujin" ? 0.04 : 0.005, "大寧寺の変で", "山口の町に、陶の兵がなだれ込んできました。"); } },
  { y: 1553, reg: ["kyo"], t: "将軍の足利義輝が三好長慶に敗れ、近江の朽木谷へ逃れました。京には、将軍がいません。", k: "hist", src: "Wikipedia「室町幕府」（天文22年＝1553年8月、義輝が朽木谷に逃れ、1558年に和議して入京）" },
  { y: 1561, reg: ["kinai"], when: (s) => tierId(s) === "sakai" || s.st === "so", t: "堺に来た南蛮の僧ガスパル・ヴィレラが、「堺の町はベニスのように執政官が治める」と本国に書き送ったそうです。", k: "hist", src: "Wikipedia「堺」（『耶蘇会士日本通信』永禄4年8月17日付書簡）" },
  { y: 1568, reg: ["kyo", "kinai"], t: "尾張の織田信長が、足利義昭を担いで京に上りました。義昭は十五代将軍になりました。", k: "hist", src: "Wikipedia「足利義昭」（永禄11年＝1568年、信長に擁されて上洛し15代将軍に）" },
  { y: 1571, reg: ["kinai", "kyo"], tags: ["war"], t: "九月、織田信長が比叡山を焼き討ちしました。", k: "hist", src: "Wikipedia「比叡山焼き討ち (1571年)」（元亀2年9月12日）", fx: (s) => addRisk(s, s.st === "so" && s.region === "kinai" ? (s.flags.sect === "mitsu" || s.flags.monzeki ? 0.12 : 0.01) : 0.003, "比叡山焼き討ちで", "山の上には、逃げ道がありませんでした。") },
  { y: 1573, t: "将軍の足利義昭が、織田信長に京から追い出されました。教科書的には室町幕府が終わり、時代が変わりましたが、あなたの暮らしは特に変わりません。", k: "hist", src: "Wikipedia「室町幕府」（元亀4年＝1573年7月の義昭追放を滅亡とするのが一般的）" },
  { y: 1580, reg: ["hokuriku"], kuni: ["加賀"], t: "加賀の一向一揆が、織田の軍に敗れました。「百姓の持ちたる国」は、九十年あまりで終わりました。", k: "hist", src: "Wikipedia「加賀一向一揆」（天正8年＝1580年、織田信長に敗れる）" },
  { y: 1582, reg: ["kyo", "kinai"], t: "六月、京の本能寺で、織田信長が家臣の明智光秀に討たれました（本能寺の変）。下剋上は、まだ続いています。", k: "hist", src: "Wikipedia「本能寺の変」（天正10年6月2日）" },
  { y: 1588, t: "豊臣秀吉が、百姓から刀や槍を取り上げる命令（刀狩令）を出しました。村の守りは、これからどうなるのでしょう。", k: "hist", src: "Wikipedia「刀狩」（天正16年7月8日。同じ年に海賊停止令も）", fx: (s) => { if (s.flags.bu || s.st === "hyakusho") s.flags.katanagari = 1; } },
  { y: 1603, t: "徳川家康が、江戸に幕府を開きました。また時代が変わりましたが、あなたの暮らしは、やはり特に変わりません。", k: "hist", src: "Wikipedia「江戸幕府」（慶長8年＝1603年）" },
  // ---- 宗派と立身の出来事（その宗旨の僧・門徒、その身分の者にだけ届く） ----
  { y: 1379, when: (s) => s.st === "so" && s.flags.sect === "zen", t: "春屋妙葩が、はじめて僧録に任じられました。禅宗の寺と僧の人事を、幕府の名で取り仕切る役です。", k: "hist", src: "Wikipedia「僧録」（1379年、春屋妙葩が初代の僧録司に任じられた）" },
  { y: 1393, reg: ["togoku"], when: (s) => s.st === "so" && s.flags.sect === "jodo", t: "武蔵の貝塚で、浄土宗の聖聡が真言宗の寺を浄土宗に改め、増上寺と名を改めたそうです。", k: "hist", src: "Wikipedia「増上寺」（明徳4年＝1393年、浄土宗第8祖の酉誉聖聡のとき真言宗から浄土宗に改宗）" },
  { y: 1398, when: (s) => s.st === "so" && s.flags.sect === "zen", t: "相国寺鹿苑院の院主・絶海中津が僧録に任じられました。これからは、鹿苑院の院主が僧録を兼ね、五山以下の禅寺を統べます（鹿苑僧録）。", k: "hist", src: "Wikipedia「僧録」（1398年、絶海中津が僧録司に。以後、鹿苑院の院主が兼務した）" },
  { y: 1399, when: (s) => s.st === "so" && (s.flags.sect === "rinka" || s.flags.sect === "zen"), t: "妙心寺の住持が、応永の乱を起こした大内義弘と親しかったとして罪に問われました。義満は、妙心寺の寺領を取り上げたそうです。", k: "hist", src: "Wikipedia「妙心寺」（応永6年＝1399年、義満は寺領を没収し、拙堂宗朴は大内義弘に連座して幽閉された）" },
  { y: 1435, reg: ["kyo", "kinai"], when: (s) => s.st === "so", t: "二月、将軍足利義教に有力な僧を斬られた比叡山の僧たちが、根本中堂に立てこもり、火を放って自ら命を絶ちました（永享の山門騒乱）。", k: "hist", src: "Wikipedia「延暦寺」（永享7年＝1435年。義教が謀略で有力僧を斬首し、反発した僧たちが根本中堂に火を放って焼身自殺した）" },
  { y: 1440, reg: ["kyo", "kinai"], when: (s) => (s.st === "so" && s.flags.sect === "hokke") || s.flags.hokke, t: "法華宗の日親が、『立正治国論』で将軍足利義教に直訴しようとして捕らえられたそうです。焼けた鍋を頭にかぶせられたという噂で、「鍋かぶり日親」と呼ばれています。", k: "hist", src: "Wikipedia「日親」（永享12年＝1440年に投獄。灼熱の鍋をかぶせられたという伝説から「鍋かぶり日親」）" },
  { y: 1453, when: (s) => s.st === "so" && s.flags.sect === "rinka", t: "大徳寺が火事で焼けたそうです。", k: "hist", src: "Wikipedia「大徳寺」（享徳2年＝1453年の火災、次いで応仁の乱で仏殿や法堂を失った）" },
  { y: 1457, when: (s) => (s.st === "so" && s.flags.sect === "ikko") || s.flags.monto, t: "本願寺で、蓮如が父の跡を継いで八代目になったそうです。本願寺は、まだ天台の末寺のような小さな寺です。", k: "hist", src: "Wikipedia「蓮如」（長禄元年＝1457年、本願寺第8代を継ぐ）／「浄土真宗」（本願寺は蓮如の登場までは天台宗の末寺として存続していたに過ぎなかった）" },
  { y: 1464, reg: ["kyo"], when: (s) => s.st === "geino" || (s.st === "so" && s.flags.sect === "ji"), t: "糺河原で、将軍足利義政の後ろ盾による勧進猿楽が催されました。観世の音阿弥も舞台に立ったそうです。", k: "hist", src: "Wikipedia「音阿弥」（寛正5年＝1464年、義政の後援で行われた糺河原の勧進猿楽）" },
  { y: 1467, when: (s) => s.st === "so" && s.flags.sect === "rinka", t: "妙心寺の伽藍が、応仁の乱の兵火で焼けたそうです。", k: "hist", src: "Wikipedia「妙心寺」（応仁元年＝1467年に伽藍を焼失）" },
  { y: 1471, when: (s) => s.st === "so" && s.flags.sect === "ikko" && s.region !== "hokuriku", t: "蓮如が越前の吉崎に坊舎を建てたそうです。門徒が泊まる多屋が立ち並び、奥羽からも門徒が集まっています。", k: "hist", src: "Wikipedia「蓮如」（文明3年＝1471年、吉崎御坊を建立。坊舎や多屋が立ち並び寺内町が形成され、信者は奥羽からも集まった）" },
  { y: 1473, when: (s) => (s.st === "so" && s.flags.sect === "ikko") || s.flags.monto, t: "吉崎で、親鸞の『正信偈』と『三帖和讃』が版木で刷られたそうです。朝夕のお勤めで、門徒が皆で唱えるためです。", k: "hist", src: "Wikipedia「蓮如」（文明5年＝1473年3月、吉崎で『正信念仏偈』『三帖和讃』を開版。朝夕の勤行で唱える形に改めた）" },
  { y: 1474, reg: ["kyo", "kinai"], when: (s) => s.st === "so" && (s.flags.sect === "rinka" || s.flags.sect === "zen"), t: "一休宗純が、後土御門天皇の勅命で大徳寺の住持になったそうです。", k: "hist", src: "Wikipedia「一休宗純」（文明6年＝1474年、勅命により大徳寺の住持）" },
  { y: 1477, when: (s) => s.st === "kuge" && s.flags.nyobo, t: "御湯殿の上の控えの間で、女官たちが当番で仮名の日記を書き継いでいます。", k: "hist", src: "Wikipedia「お湯殿の上の日記」（御所に仕える女官が当番制で書き継いだ日記。文明9年＝1477年の分から伝わる）" },
  { y: 1477, when: (s) => s.st === "so" && s.flags.sect === "rinka", t: "雪江宗深が後土御門天皇の綸旨を得て、焼けた妙心寺を建て直したそうです。", k: "hist", src: "Wikipedia「妙心寺」（文明9年＝1477年に再興）" },
  { y: 1483, when: (s) => (s.st === "so" && s.flags.sect === "ikko") || s.flags.monto, t: "山科に、本願寺が落成しました。堀と土塁に囲まれ、まわりに寺内町ができています。", k: "hist", src: "Wikipedia「山科本願寺」（文明15年＝1483年8月22日完成。堀と土塁を築いて寺内町を形成）" },
  { y: 1484, reg: ["kinai"], when: (s) => s.st === "machishu" && tierId(s) === "sakai", t: "八月、開口神社の祭礼で、会合衆の商人たちが頭を務めました。", k: "hist", src: "Wikipedia「会合衆」（堺での初見は1484年8月1日、三村社〈開口神社〉の祭礼で頭を務めた記事）" },
  { y: 1489, when: (s) => s.st === "so" && s.flags.sect === "ikko", t: "蓮如が寺務を譲り、子の実如が本願寺の九代目を継ぎました。", k: "hist", src: "Wikipedia「蓮如」（延徳元年＝1489年、寺務を5男の実如に譲った）" },
  { y: 1496, reg: ["kinai", "kyo"], when: (s) => (s.st === "so" && s.flags.sect === "ikko") || s.flags.monto, t: "蓮如が、大坂の石山に坊舎を建てて移り住んだそうです（大坂御坊）。", k: "hist", src: "Wikipedia「蓮如」（明応5年＝1496年、大坂石山に大坂御坊を建立）" },
  { y: 1516, when: (s) => s.st === "so" && s.flags.sect === "ikko", t: "本願寺の実如が、一門衆と一家衆を定めました。法主の血筋の者たちの序列です。", k: "hist", src: "Wikipedia「一家衆」（永正13年＝1516年、第9世実如が一門衆とともに定めた）" },
  { y: 1526, when: (s) => s.sex === "f" && (isBuke(s) || s.st === "kuge") && s.age >= 12, t: "駿河の今川氏親が亡くなったそうです。跡を継いだ氏輝はまだ十四歳で、母の寿桂尼が自分の印判で文書を出し、国の政を取り仕切っているといいます。", k: "hist", src: "Wikipedia「寿桂尼」（大永6年＝1526年。寿桂尼は自身の印判を用いて公的文書を発給し、今川氏の国務を取り仕切った）" },
  { y: 1532, reg: ["kyo", "kinai"], when: (s) => (s.st === "so" && s.flags.sect === "hokke") || s.flags.hokke, t: "法華宗の門徒が、将軍足利義晴の命で、細川晴元や六角定頼の軍とともに一向一揆と戦っています。", k: "hist", src: "Wikipedia「法華一揆」（天文元年から2年、日蓮宗徒は将軍足利義晴の命で細川晴元・六角定頼らと一向一揆と戦った）" },
  { y: 1547, reg: ["kyo", "kinai"], when: (s) => (s.st === "so" && s.flags.sect === "hokke") || s.flags.hokke, t: "六角定頼の仲立ちで、延暦寺と法華宗のあいだに和議が成りました。焼かれた法華の本山も、建て直しが始まっています。", k: "hist", src: "Wikipedia「法華一揆」（天文16年＝1547年2月に和議。その後、日蓮宗二十一本山のうち15か寺が再建された）" },
  { y: 1570, reg: ["kinai", "kyo", "hokuriku"], tags: ["war"], when: (s) => (s.st === "so" && s.flags.sect === "ikko") || s.flags.monto, t: "九月、大坂の本願寺が、織田信長と戦を始めました。各地の門徒に、大坂へ集まれという檄が飛んでいます（石山合戦）。", k: "hist", src: "Wikipedia「石山合戦」（元亀元年＝1570年9月12日〜天正8年＝1580年）", fx: (s) => { if (s.region === "kinai" && s.age >= 15) addRisk(s, 0.03, "石山合戦で", "大坂の寺の堀の内側にいました。"); } },
  { y: 1580, reg: ["kinai", "kyo", "hokuriku"], when: (s) => (s.st === "so" && s.flags.sect === "ikko") || s.flags.monto, t: "十年に及んだ大坂の本願寺の戦が、終わりました。", k: "hist", src: "Wikipedia「石山合戦」（1570〜1580年）" }
];
// 国を限った史実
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

/* ---------------- 政変（武家・公家が「どちらにつくか」を選ぶ） ---------------- */
// sides: win=勝った側 lose=負けた側 mid=関わらない。sev: 負けた側への処分（death=討たれる危険 / ryo=所領を失う / dismiss=出仕を止められる）
const POLITICS = [
  { id: "kanno", y: 1350, title: "観応の擾乱", src: "Wikipedia「観応の擾乱」（1350〜1352年。尊氏党の勝利。直義は1352年に急死）",
    lead: "将軍の足利尊氏と、政務を預かる弟の直義が争い始めました。執事の高師直をめぐって、武士たちが二つに割れています。",
    sides: [["win", "尊氏・師直の側につく", "将軍の側"], ["lose", "直義の側につく", "弟の側"], ["mid", "どちらにもつかない", "様子を見る"]],
    winText: "尊氏の側が勝ちました。高師直は直義派に殺され、その直義も、師直の一周忌の日に急死しました。毒だったとも言われます。", sev: "death", resolveY: 1352, who: "buke" },
  { id: "meitoku", y: 1391, title: "明徳の乱", src: "Wikipedia「明徳の乱」（1391年。山名氏清・満幸が京都で幕府に敗れた）",
    lead: "山名一族の氏清が、将軍の足利義満に背こうとしています。あなたにも誘いが来ました。",
    sides: [["win", "将軍の足利義満に従う", "幕府の側"], ["lose", "山名氏清に味方する", "山名の側"], ["mid", "どちらにもつかない", "様子を見る"]],
    winText: "山名氏清は、京での戦に敗れて討たれました。", sev: "death", who: "buke", reg: ["kyo", "kinai", "saigoku"] },
  { id: "oei", y: 1399, title: "応永の乱", src: "Wikipedia「応永の乱」（1399年、堺。大内義弘は討死）",
    lead: "周防の大内義弘が、堺に立てこもり、将軍の足利義満に逆らう構えです。",
    sides: [["win", "義満の討伐軍に加わる", "幕府の側"], ["lose", "大内義弘に味方する", "大内の側"], ["mid", "動かない", "様子を見る"]],
    winText: "大内義弘は、堺で討ち死にしました。", sev: "death", who: "buke", reg: ["kinai", "saigoku", "kyushu"] },
  { id: "zenshu", y: 1416, title: "上杉禅秀の乱", src: "Wikipedia「上杉禅秀の乱」（応永23年。禅秀は翌年1月、鎌倉雪ノ下で自害）",
    lead: "前の関東管領・上杉禅秀が、鎌倉公方の足利持氏に背いて鎌倉を攻めました。関東の武士は、どちらかにつけと迫られています。",
    sides: [["win", "鎌倉公方の持氏につく", "公方の側"], ["lose", "上杉禅秀につく", "禅秀の側"], ["mid", "館に籠もる", "様子を見る"]],
    winText: "幕府が持氏に味方し、禅秀は翌年の正月、鎌倉の雪ノ下で自害しました。禅秀に味方した者は、追われる身になりました。", sev: "death", resolveY: 1417, who: "buke", reg: ["togoku"] },
  { id: "eikyo", y: 1438, title: "永享の乱", src: "Wikipedia「永享の乱」（永享10〜11年。持氏は自害）",
    lead: "鎌倉公方の足利持氏と、関東管領の上杉憲実が対立し、将軍の足利義教が憲実に味方して兵を送りました。",
    sides: [["win", "上杉憲実と幕府の側につく", "管領の側"], ["lose", "鎌倉公方の持氏につく", "公方の側"], ["mid", "館に籠もる", "様子を見る"]],
    winText: "持氏は追い詰められ、翌年、自害しました。", sev: "death", resolveY: 1439, who: "buke", reg: ["togoku"] },
  { id: "kakitsu", y: 1441, title: "嘉吉の乱", src: "Wikipedia「嘉吉の乱」（1441年。赤松満祐は播磨で討たれた）",
    lead: "赤松満祐が将軍の足利義教を殺し、播磨へ帰って城に籠もりました。幕府は討伐の軍を集めています。",
    sides: [["win", "討伐軍に加わる", "幕府の側"], ["lose", "赤松に味方する", "赤松の側"], ["mid", "動かない", "様子を見る"]],
    winText: "赤松満祐は、領国の播磨で討伐軍に敗れ、討たれました。", sev: "death", who: "buke", reg: ["kyo", "kinai", "saigoku"] },
  { id: "kyotoku", y: 1455, title: "享徳の乱", src: "Wikipedia「享徳の乱」（1455〜1483年。都鄙和睦で終わる）",
    lead: "鎌倉公方の足利成氏が、関東管領の上杉憲忠を殺しました。関東の武士は、公方につくか、上杉につくかを迫られています。",
    sides: [["win", "上杉と幕府の側につく", "管領の側"], ["lose", "足利成氏につく", "公方（のちの古河公方）の側"], ["mid", "館に籠もる", "様子を見る"]],
    winText: "成氏は鎌倉を追われて下総の古河に移りましたが、どちらも勝ちきれず、関東の戦は二十八年続きました。", sev: "ryo", who: "buke", reg: ["togoku"] },
  { id: "onin", y: 1467, title: "応仁の乱", src: "Wikipedia「応仁の乱」（1467〜1477年。西軍の消滅、京都の荒廃）",
    lead: "畠山と斯波の家督争いに、細川勝元と山名宗全が乗り出し、京で東軍と西軍に分かれて戦が始まりました。どちらにつきますか。",
    sides: [["win", "細川勝元の東軍につく", "東の陣"], ["lose", "山名宗全の西軍につく", "西の陣の側"], ["mid", "関わらない", "屋敷にこもる"]],
    winText: "十一年たって、西軍は陣を引き払いました。勝った側も、焼けた京と、空になった蔵が残っただけでした。", sev: "ryo", resolveY: 1477, who: "all" },
  { id: "meio", y: 1493, title: "明応の政変", src: "Wikipedia「明応の政変」（1493年。義材は幽閉、葉室光忠は殺害された）",
    lead: "将軍の足利義材が京を留守にしているあいだに、管領の細川政元が別の将軍を立てようとしています。",
    sides: [["win", "細川政元に従う", "新しい将軍の側"], ["lose", "将軍の足利義材に従う", "今の将軍の側"], ["mid", "関わらない", "屋敷にこもる"]],
    winText: "義材は捕らえられて幽閉され、その側近の公家・葉室光忠は殺されました。細川政元が、京の主になりました。", sev: "death", who: "kyo", reg: ["kyo", "kinai"] },
  { id: "taineiji", y: 1551, title: "大寧寺の変", src: "Wikipedia「大寧寺の変」（天文20年。大内義隆は自害）",
    lead: "周防の大内義隆と、重臣の陶隆房の仲が、もう戻らないところまで来ています。家中が割れています。",
    sides: [["win", "陶隆房につく", "重臣の側"], ["lose", "大内義隆に忠義を尽くす", "主君の側"], ["mid", "館に籠もる", "様子を見る"]],
    winText: "陶隆房の兵が山口を攻め、大内義隆は長門の大寧寺で自害しました。", sev: "death", who: "buke", reg: ["saigoku", "kyushu"] },
  { id: "joraku", y: 1568, title: "信長の上洛", src: "Wikipedia「足利義昭」（1568年、信長に擁されて上洛し15代将軍に）",
    lead: "尾張の織田信長が、足利義昭を担いで京へ上ってきます。京の周りの者は、迎えるか、逆らうかを迫られています。",
    sides: [["win", "信長と義昭を迎える", "上ってくる側"], ["lose", "上洛に逆らう", "今の京の主の側"], ["mid", "関わらない", "屋敷にこもる"]],
    winText: "義昭が、十五代将軍になりました。", sev: "ryo", who: "kyo", reg: ["kyo", "kinai"] }
];
function polWho(s, P) {
  if (P.reg && !P.reg.includes(s.region)) return false;
  if (P.who === "buke") return isBuke(s) && !s.flags.rodo;
  if (P.who === "kyo") return isNoble(s) || (isBuke(s) && !s.flags.rodo);
  return isNoble(s) || (isBuke(s) && !s.flags.rodo);
}
function polChoiceEligible(s) { return s.sex === "m" && s.age >= 15 && ((isOfficial(s)) || (isBuke(s) && !s.flags.rodo)); }
function polAffected(s) { return isNoble(s) || (isBuke(s) && !s.flags.rodo); }
function polChoice(s, P) {
  return branch(s, "政変 ― " + P.title, P.lead, P.sides.map(([k, label, desc]) => ({
    label, desc, apply: (st) => { st.flags["pol_" + P.id] = k; if (k !== "mid" && isBuke(st)) st.flags["polWar_" + P.id] = 1; return [k === "mid" ? "どちらにも与せず、成り行きを見守ることにしました。" : label + "ことにしました。"]; }
  })), P.src);
}
function polAuto(s, P) {
  const r = R(), winP = 0.35 + s.en / 250;
  const k = r < winP ? "win" : (r < winP + 0.25 ? "lose" : "mid");
  s.flags["pol_" + P.id] = k; s.flags["polAuto_" + P.id] = 1;
}
function loseRyo(s, why) {
  s.flags.ryoLost = (s.flags.ryoLost || 0) + 1; s.flags.lostWhy = why;
  s.wealth *= 0.5; adj(s, { en: -12 });
  log(s, why + "で負けた側についたため、所領の多くを取り上げられました。", "bad");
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
    if (!auto && isOfficial(s) && R() < 0.4 && s.rank < rankCap(s)) { s.rank++; log(s, "勝った側についた見返りに、" + RANKS[s.rank] + "に昇りました。", "good"); }
    else if (!auto && isBuke(s) && R() < 0.5) { adj(s, { w: 4 * sc(s) }); log(s, "勝った側についた恩賞として、新しい所領をもらいました。" + gainKo(s, 4), "good"); }
    else log(s, who + "は勝った側でした。周りの態度が、少し丁寧になりました。" + (auto ? "" : gainKo(s, 3)), "good");
  } else if (k === "mid") {
    adj(s, { en: -1 });
    log(s, who + "はどちらにも与しませんでした。嵐は頭の上を通り過ぎていきました。", "n");
  } else {
    if (auto) { adj(s, { en: -6 }); log(s, who + "は負けた側でした。後ろ盾を失い、肩身の狭い思いをしています。", "bad"); return; }
    if (R() < 0.45) { adj(s, { en: -8 }); log(s, "負けた側でしたが、咎めは免れました。ただし、これからは肩身が狭くなります。", "bad"); return; }
    if (isNoble(s)) { s.flags.shutsushiStop = 3; adj(s, { en: -10 }); log(s, "負けた側に近かったとして、しばらく出仕を止められました。", "bad"); return; }
    if (P.sev === "death" && R() < 0.35) { log(s, "負けた側の者として、討手を差し向けられました。", "bad"); addRisk(s, 0.55, P.title + "の残党狩りで", "逃げ込んだ寺の門は、閉ざされていました。"); if (R() < 0.5) return; }
    loseRyo(s, P.title);
  }
}

/* ---------------- 疫病 ---------------- */
function hpMult(s) { return clamp(1.6 - s.hp / 80, 0.45, 1.8); }
function epidemic(s, kind) {
  const hm = hpMult(s);
  if (kind === "hoso") {
    if (s.flags.abata) { log(s, "一度かかった者は、二度はかからないようです。あばたが、お守りの代わりになりました。", "n"); return; }
    if (R() >= 0.5) { log(s, "幸い、うつりませんでした。", "n"); return; }
    const pd = clamp(0.3 * hm * (s.age < 10 ? 1.25 : 1), 0.08, 0.55);
    if (R() < pd) { s.forceDeath = { cause: "疱瘡（天然痘）", desc: "高い熱と全身の発疹。この時代、最も恐れられた病のひとつでした。" }; return; }
    s.flags.abata = 1; adj(s, { hp: -10 });
    log(s, "疱瘡にかかりましたが、生き延びました。顔にあばたが残りました。伊達政宗の右目を奪ったのも、この病だと言われます。", "bad", "Wikipedia「天然痘」（伊達政宗の失明は天然痘によるとされる。痘瘡の語は室町時代が初出）");
  } else {
    const pd = clamp(0.06 * hm * (s.region === "kyo" ? 1.4 : 1), 0.02, 0.22);
    if (R() < pd) { s.forceDeath = { cause: "疫病（三日病）", desc: "名前のわりに、三日では治りませんでした。" }; return; }
    adj(s, { hp: -6 });
  }
}

/* ---------------- 毎年のランダムイベント ---------------- */
const isVillager = (s) => ["hyakusho", "kokujin"].includes(s.st) || (s.st === "genin" && s.region !== "kyo");
const farm = (s) => ["hyakusho", "kokujin", "furo"].includes(s.st) || (s.st === "genin" && s.region !== "kyo");
const kyoTown = (s) => s.region === "kyo" && s.age >= 6;
const EVENTS = [
  // ---- 宗派の暮らし（立身の功が積もる） ----
  { p: 0.05, when: (s) => s.st === "so" && s.flags.sect === "ji" && s.age >= 15, src: "Wikipedia「賦算」（時宗で「南無阿弥陀仏、決定往生六十万人」と記した念仏札を配ること）", fx: (s) => log(s, "念仏札を配って歩きました。札には「南無阿弥陀仏 決定往生六十万人」と刷ってあります。受け取った子どもが、札を額に当てて走っていきました。" + gainRp(s, 2), "n") },
  { p: 0.05, when: (s) => s.st === "so" && (s.flags.sect === "mitsu" || s.flags.monzeki) && s.age >= 15, src: "Wikipedia「学侶」（仏教の学問や研究、祈祷に専念する僧侶）", fx: (s) => { adj(s, { sai: 1 }); log(s, pick(["経論の論義の場に出ました。問う側の僧は、答えが分かっていて問うてきます。", "夜通し経典を書き写しました。灯明の油が、また値上がりしています。"]) + gainRp(s, 2), "n"); } },
  { p: 0.04, when: (s) => s.st === "so" && s.flags.sect === "rinka" && s.age >= 15, src: "Wikipedia「林下」（座禅修行に専心する厳しい禅風）", fx: (s) => { adj(s, { toku: 1, hp: -1 }); log(s, "冬の禅堂で、七日のあいだ坐り続けました。足の感覚がなくなったのは、三日目でした。" + gainRp(s, 2), "n"); } },
  { p: 0.05, when: (s) => s.st === "so" && s.flags.sect === "jodo" && s.age >= 15, fx: (s) => log(s, "檀那の家の法事で、念仏を唱えました。集まった親類が、声を合わせてくれました。" + gainRp(s, 2), "n") },
  { p: 0.04, when: (s) => s.st === "so" && s.sex === "f" && s.age >= 15, fx: (s) => log(s, pick(["村の女たちが、亡くした子の供養を頼みに来ました。", "尼寺の庭の草を、朝のうちに抜きました。抜いても抜いても生えます。"]) + gainRp(s, 1.5), "n") },
  { p: 0.04, when: (s) => s.st === "so" && s.flags.sect === "mitsu" && s.region === "kinai" && s.year >= 1544 && s.year <= 1560 && !s.flags.negoroTeppo, src: "Wikipedia「根来寺」（室町時代末期に坊舎450を数え、1万余の根来衆を擁した。種子島から伝来したばかりの火縄銃一挺を根来寺の僧が持ち帰った）", fx: (s) => { s.flags.negoroTeppo = 1; log(s, "紀伊の根来寺の僧が、種子島から火縄銃を一挺持ち帰ったそうです。根来の僧兵は、一万を超えるといいます。", "n"); } },
  { p: 0.05, when: (s) => s.st === "kuge" && s.flags.nyobo && s.age >= 15, src: "Wikipedia「掌侍」（天皇に近侍し、内裏の儀礼や事務処理を行った）", fx: (s) => log(s, pick(["内裏の和歌の会で、題を書き出す役を務めました。", "節会の支度で、夜明け前から装束を整えました。内裏の台所は、今年も苦しいようです。"]) + gainRp(s, 2), "n") },
  { p: 0.04, when: (s) => s.st === "kouzoku" && s.age >= 15 && !(s.sex === "f" && s.married), fx: (s) => log(s, pick(["宮中の和歌の会に連なりました。", "内裏の節会に参りました。費えは、どこかの大名の献金でまかなわれたそうです。"]) + gainRp(s, 2), "n") },
  // ---- 村と田 ----
  { p: 0.11, tag: "good_harvest", block: ["famine", "bad_harvest", "flood", "disaster", "war"], when: (s) => ["hyakusho", "kokujin"].includes(s.st), fx: (s) => { adj(s, { w: 0.9 * sc(s) }); log(s, pick(["豊作でした。増えた分は、だいたい年貢と公事で消えました。", "豊作でした。借りた米を、今年は利息ごと返せました。"]), "good"); } },
  { p: 0.055, tag: "bad_harvest", block: ["good_harvest", "flood"], when: farm, fx: (s) => { s.ytags.add("drought"); adj(s, { w: -1.2 * sc(s), hp: -4 }); log(s, "日照りでした。鎮守の社で、村じゅうで雨乞いをしました。雨は、祭りの翌月に降りました。", "bad"); } },
  { p: 0.055, tag: "bad_harvest", block: ["good_harvest", "drought"], when: farm, fx: (s) => { s.ytags.add("rain"); adj(s, { w: -1.2 * sc(s), hp: -4 }); log(s, pick(["長雨で稲が腐りました。", "虫の害で、稲が一晩で枯れました。"]), "bad"); } },
  { p: 0.04, when: (s) => isVillager(s) && s.st !== "genin" && !(s.flags.guard > 0), src: "Wikipedia「段銭」（室町時代になると度々課せられ、恒常的な税に変わった。徴収する側が上乗せすることもあった）", fx: (s) => { adj(s, { w: -0.8 * sc(s) }); log(s, pick(["守護の段銭が、また課されました。臨時のはずの取り立てが、毎年来ます。", "段銭の取り立てに来た使いが、決められた額より多く持っていきました。差額が誰の懐に入ったかは、誰でも分かります。"]), "bad"); } },
  { p: 0.035, when: (s) => ["hyakusho", "bashaku"].includes(s.st) && s.sex === "m" && s.age >= 17 && s.age < 60, fx: (s) => { adj(s, { hp: -4 }); log(s, pick(["守護の城の普請に、人夫として駆り出されました。", "領主の館の堀を掘る人夫に駆り出されました。田植えの最中でした。"]), "bad"); } },
  { p: 0.04, tag: "flood", block: ["good_harvest", "drought"], when: (s) => isRural(s), fx: (s) => { adj(s, { w: -0.6 * sc(s) }); log(s, s.st === "gyomin" ? "高潮で、浜の小屋と干していた網が流されました。" : s.st === "genin" ? "川があふれ、主人の田が流されました。泥のかき出しに、何日も駆り出されました。" : "川があふれ、田が流されました。", "bad"); addRisk(s, 0.008, "洪水", "濁流は、夜に来ました。"); } },
  { p: 0.03, when: (s) => isRural(s) || s.st === "machishu" || s.st === "geino", fx: (s) => { adj(s, { w: -0.4 * sc(s) }); log(s, "盗人に入られました。盗られて困るものは、あまりありませんでした。", "bad"); addRisk(s, 0.006, "盗人に襲われて", "抵抗したのが、まずかったようです。"); } },
  { p: 0.035, when: (s) => isRural(s) && s.st !== "gyomin", fx: (s) => { adj(s, { w: -0.3 * sc(s) }); log(s, pick(["猪が田を荒らしました。", "鹿が稲穂を食べていきました。"]), "bad"); } },
  { p: 0.04, when: (s) => isRural(s) && ["togoku", "ou", "hokuriku"].includes(s.region), fx: (s) => { adj(s, { hp: -3 }); log(s, pick(["大雪で、家が半分埋まりました。", "冬が長く、蓄えの稗が春までもちませんでした。"]), "bad"); } },
  { p: 0.015, when: (s) => isRural(s) && ["togoku", "ou", "hokuriku"].includes(s.region) && s.age >= 10, fx: (s) => { log(s, "山で熊に出くわしました。", "bad"); addRisk(s, 0.08, "熊に襲われて", "山菜採りの帰りでした。"); } },
  { p: 0.03, when: (s) => s.age >= 6, fx: (s) => { adj(s, { hp: -1 }); log(s, "雷が近くの大木に落ちました。", "n"); } },
  { p: 0.04, tag: "fest", block: ["famine", "epidemic", "war", "disaster"], when: (s) => ["hyakusho", "kokujin"].includes(s.st) && s.region !== "kyo", src: "Wikipedia「宮座」（神社の祭祀を担う村の組織。頭屋を年齢や家順、籤引などで決めた。「宮座」の語は近世以後）", fx: (s) => { adj(s, { en: 1 }); log(s, s.age < 15 ? "鎮守の祭りでした。祭りの座の大人たちが、上座から順に盃を回していました。" : pick(["鎮守の祭りでした。今年の頭屋は籤で決まり、隣の家が当たりました。費えがかさむので、隣の主人は複雑な顔でした。", "鎮守の祭りでした。座の席順は、去年と同じでした。来年も同じです。"]), "n"); } },
  { p: 0.035, when: (s) => ["hyakusho", "kokujin"].includes(s.st) && s.age >= 15, src: "Wikipedia「惣村」（寄合で惣掟を定め、森や山を入会地とした）", fx: (s) => { adj(s, { en: 0.5 }); log(s, pick(["寄合で、入会の山で木を伐ってよい日を決めました。決まりを破った者には、罰があります。", "寄合で、村の神田を誰が耕すかを決めました。今年は、あなたの家にも番が回ってきました。", "寄合がありました。話し合いは、夜更けまで続きました。決まったことは、去年と同じでした。"]), "n"); } },
  { p: 0.02, when: (s) => ["hyakusho", "kokujin"].includes(s.st) && s.age >= 10, src: "Wikipedia「惣村」（自検断。窃盗や傷害に対する検断は厳しく、死罪となることも少なくなかった）", fx: (s) => log(s, pick(["村で盗みを働いた者がいて、寄合の決めで村を追い出されました。村には、自分たちで裁く力（自検断）があります。", "隣の村の者が、稲を盗んで捕まりました。村の掟で、命までは取られませんでした。今回は。"]), "n") },
  { p: 0.03, when: (s) => s.st === "hyakusho" && s.age >= 12, src: "Wikipedia「惣村」（農業用水の配分調整などに主体的に取り組んだ）", fx: (s) => { adj(s, { en: 0.5, hp: -1 }); log(s, "用水の分け方をめぐって、隣の村と揉めました。村じゅうの男が、鍬を持って堰に集まりました。", "bad"); addRisk(s, s.sex === "m" && s.age >= 15 ? 0.004 : 0, "水争いの喧嘩で", "鍬は、本来は田を耕す道具です。"); } },
  { p: 0.03, block: ["famine"], when: (s) => s.st === "hyakusho" && (s.region !== "ou"), src: "Wikipedia「二毛作」（鎌倉時代に畿内・西日本に広まり、南北朝時代には関東でも行われた）", fx: (s) => { if (s.region === "togoku" && s.year < 1350) { log(s, "西の国では、稲を刈ったあとの田に麦を蒔くのが当たり前になっているそうです。", "n"); return; } adj(s, { w: 0.3 * sc(s), hp: -1 }); log(s, "稲を刈ったあとの田に、麦を蒔きました。田が休む暇は、あなたにもありません。", "n"); } },
  { p: 0.025, when: (s) => s.st === "hyakusho" && ["saigoku", "kyushu"].includes(s.region), src: "Wikipedia「大唐米」（日照りに強い占城稲。室町時代に西国を中心に広まったが、味は淡白で領主には好まれなかった）", fx: (s) => { adj(s, { w: 0.3 * sc(s) }); log(s, "日照りに強い大唐米を植えました。よく採れます。年貢で納めると、領主には嫌な顔をされます。", "n"); } },
  { p: 0.025, when: (s) => s.st === "hyakusho" && s.age >= 10, src: "Wikipedia「二毛作」（地力を補うために厩肥や下肥の使用が広まった）", fx: (s) => log(s, pick(["肥やしを田に運びました。においのきついものほど、よく効くそうです。", "牛小屋の藁を、肥やしにして田に入れました。"]), "n") },
  { p: 0.035, when: (s) => (isRural(s) || s.st === "bashaku") && s.year >= 1470 && s.age >= 10 && s.st !== "genin", src: "Wikipedia「六斎市」（月に6回の定期市。応仁の乱後に一般化し、百姓は農産物を売って貨幣を手にした）", fx: (s) => { adj(s, { w: 0.2 }); log(s, "六斎市に、麦と薪を売りに行きました。帰りに、その銭で塩と針を買いました。", "n"); } },
  { p: 0.03, when: (s) => (isCommoner(s) || isBuke(s)) && s.age >= 12, src: "Wikipedia「撰銭」（劣悪な銭を嫌って受け取りを拒むこと。明銭や私鋳銭は忌避された）", fx: (s) => { adj(s, { w: -0.15 * sc(s) }); log(s, (["hyakusho", "kokujin"].includes(s.st) && R() < 0.5) ? "年貢を銭で納めに行くと、欠けた銭と私鋳の銭をより分けられ、足りないと言われました。" : "市で受け取った銭のうち、何枚かを「悪銭だ」と突き返されました。銭にも、上等と下等があります。", "bad"); } },
  { p: 0.035, tag: "fest", block: ["famine", "epidemic", "war"], when: (s) => s.age >= 6 && s.age < 55 && !["genin", "so", "kuge", "kouzoku", "ashigaru"].includes(s.st), src: "Wikipedia「盆踊り」（文献に最初に現れるのは室町時代。新盆の家の前で輪を作って踊り、家人は踊り手をもてなした）", fx: (s) => { adj(s, { en: 1 }); log(s, "盆に、新盆を迎えた家の前で輪になって踊りました。家の人が、踊り手にごちそうをふるまってくれました。", "n"); } },
  { p: 0.015, when: (s) => s.st === "hyakusho" && s.age >= 18, src: "Wikipedia「惣村」（地下請。惣村が一括して年貢納入を請け負い、履行されなければ惣村の責任が問われた）", fx: (s) => { adj(s, { en: 1 }); log(s, "年貢は、村がまとめて領主に請け負うことになりました（地下請）。納めきれなければ、村ぐるみで責めを負います。隣の家の不作が、他人事でなくなりました。", "n"); } },
  { p: 0.07, tag: "war", when: (s) => isRural(s) && s.region !== "kyo" && s.year >= 1467 && s.st !== "gyomin", fx: (s) => { adj(s, { w: -0.4 * sc(s) }); log(s, pick(["国人どうしの戦があり、兵が村を通っていきました。兵糧だと言って、米を持っていきました。", "近くで戦がありました。どちらの兵かは分かりませんが、どちらの兵も同じことをしました。", "戦の噂が立ち、村の者は山の小屋に食べ物を隠しました。"]), "bad"); addRisk(s, 0.006, "通りがかりの兵に", "どちらの兵だったのかも、分かりませんでした。"); } },
  { p: 0.02, when: (s) => ["hyakusho", "kokujin"].includes(s.st) && s.sex === "m" && s.age >= 15 && s.ytags.has("war"), fx: (s) => { log(s, "負けた側の落ち武者が、村はずれを通りました。村の若い衆が、鎧と刀を剥ぎに行きました。", "n"); addRisk(s, 0.004, "落ち武者に斬られて", "相手は、まだ刀を握っていました。"); } },
  { p: 0.04, when: (s) => s.region === "hokuriku" && s.year >= 1471 && s.age >= 10 && !s.flags.monto && s.st !== "so", src: "Wikipedia「蓮如」（『御文』）／「講」（浄土真宗の講の組織が加賀一向一揆を支えた）", fx: (s) => { if (R() < 0.5) { s.flags.monto = 1; adj(s, { toku: 2, en: 2 }); log(s, "村の道場の講に加わりました。蓮如の『御文』を、字の読める者が皆の前で読み上げます。仏の前では、名主も下人も同じだそうです。", "good"); } else log(s, "村の道場から、念仏の声が聞こえます。講に加わる家が、増えています。", "n"); } },
  { p: 0.02, when: (s) => s.age >= 8 && s.year >= 1500, src: "Wikipedia「七福神」（七柱の神仏の組み合わせができたのは室町時代末ごろ、近畿地方から）", fx: (s) => log(s, "恵比寿・大黒・弁才天に、布袋や福禄寿まで加えた七人の神さまの絵を拝む人が出てきました。神さまの数も、増える時代です。", "n") },
  // ---- 海 ----
  { p: 0.035, block: ["famine", "disaster", "war"], when: (s) => s.st === "gyomin", fx: (s) => { adj(s, { w: 0.8 }); log(s, "大漁でした。干物にして、市に出しました。", "good"); } },
  { p: 0.03, when: (s) => s.st === "gyomin" && R() > s.sai / 120, fx: (s) => { log(s, "嵐で舟が壊れました。", "bad"); adj(s, { w: -0.8 }); addRisk(s, 0.02, "海難", "嵐の夜、浜に戻ってきたのは舟の板だけでした。"); } },
  { p: 0.03, when: (s) => s.st === "gyomin" && ["kyushu", "saigoku"].includes(s.region), src: "Wikipedia「倭寇」（前期倭寇は朝鮮・中国の沿岸で活動した）", fx: (s) => log(s, "沖を、見慣れない大きな船が西へ向かっていきました。浜の年寄りは、黙って見送っていました。", "n") },
  { p: 0.03, when: (s) => s.st === "gyomin" && s.age >= 12, fx: (s) => { adj(s, { w: 0.4, hp: -1 }); log(s, "浜で塩を焼く手伝いをしました。煙が目にしみました。", "n"); } },
  { p: 0.025, when: (s) => s.st === "gyomin" && s.age >= 10, fx: (s) => { adj(s, { w: 0.3 }); log(s, "浜に、見たことのない荷が流れ着きました。中身は、乾いた何かの葉でした。売れるかどうかは分かりません。", "n"); } },
  { p: 0.025, when: (s) => s.st === "gyomin" && s.sex === "m" && s.age >= 15, src: SEKI_SRC, fx: (s) => { adj(s, { w: -0.3 }); log(s, "干物を内陸の市へ運ぶ途中、関所を三つ通り、三回関銭を取られました。", "bad"); } },
  // ---- 京と町 ----
  { p: 0.05, when: (s) => s.region === "kyo", fx: (s) => { adj(s, { w: -0.12 * Math.max(0, s.wealth) - 0.2 }); log(s, "近所から火が出ました。京は、よく燃える町です。", "bad"); addRisk(s, 0.004, "火事", "煙が先に来ました。"); } },
  { p: 0.05, tag: "fest", block: ["epidemic", "famine", "war"], when: (s) => kyoTown(s) && (s.year < 1467 || s.year >= 1500), src: "Wikipedia「祇園祭」（応仁の乱で33年中断し、1500年に再興。乱の前には60基の山鉾があった）", fx: (s) => { adj(s, { en: 1 }); log(s, s.st === "machishu" ? "祇園会でした。町ごとに山や鉾を出します。あなたの町の鉾は、去年より少し飾りが増えました。" : "祇園会の山鉾を見物しました。町衆が、競うように飾り立てていました。", "n"); } },
  { p: 0.03, when: (s) => s.region === "kyo" && (s.ytags.has("famine") || s.ytags.has("war")), fx: (s) => log(s, "鴨川の河原に、また亡骸が置かれていました。もう誰も驚きません。", "n") },
  { p: 0.03, when: (s) => kyoTown(s) && s.year >= 1477, src: "Wikipedia「京都の歴史」（室町時代後期、上京・下京は惣構を築いて都市を防衛し、住民の自治組織である町組が形成された）", fx: (s) => { adj(s, { en: 1 }); log(s, pick(["町の者が総出で、町の囲い（構え）の堀と木戸を直しました。", "町の寄り合いで、夜回りの順番が決まりました。"]), "n"); } },
  { p: 0.03, when: (s) => kyoTown(s) && s.year >= 1480 && s.year < 1536 && !s.flags.hokke && s.st !== "so", src: "Wikipedia「天文法華の乱」（天文年間、京都では日蓮宗が多くの町衆に浸透した）", fx: (s) => { if (s.st === "machishu" && R() < 0.5) { s.flags.hokke = 1; adj(s, { toku: 1, en: 2 }); log(s, "町の仲間に誘われ、法華宗の寺の檀那になりました。題目を唱える声が、町じゅうから聞こえます。", "good"); } else log(s, "町の辻で、法華宗の僧が題目を唱えています。足を止める町衆が、増えています。", "n"); } },
  { p: 0.025, when: (s) => kyoTown(s) && s.year < 1470, src: "Wikipedia「闘茶」（茶の産地を飲み当てる遊び。南北朝時代から室町時代初期が全盛期）／「茶の湯」（博打がつきものだった）", fx: (s) => { if (s.age >= 15 && R() < 0.5) { adj(s, { w: -0.3 * sc(s), en: 1 }); log(s, "茶寄合で闘茶をしました。茶の産地を飲み当てる遊びです。当てたのは隣の人で、賭けた銭は、隣の人のものになりました。", "n"); } else log(s, "茶寄合から、笑い声と賭けの声が聞こえてきます。", "n"); } },
  { p: 0.03, tag: "fest", block: ["war", "famine"], when: (s) => kyoTown(s) || (s.region === "kinai" && s.age >= 6), src: "Wikipedia「大和猿楽」（大和四座。観阿弥・世阿弥父子が将軍家に重んじられた）", fx: (s) => { adj(s, { en: 0.5 }); log(s, pick(["河原に舞台がかかり、猿楽を見物しました。合間の狂言で、皆が笑いました。", "勧進の猿楽を見物しました。見物料の銭は、寺の修理に回るそうです。"]), "n"); } },
  { p: 0.025, when: (s) => (s.region === "kyo" || s.region === "kinai") && s.age >= 5, src: "Wikipedia「声聞師」（千秋万歳などの予祝芸能。正月に家々を訪れた）", fx: (s) => log(s, "正月、声聞師が門口に来て、千秋万歳を舞っていきました。めでたい文句を並べて、米をもらって帰りました。", "n") },
  { p: 0.02, when: (s) => s.age >= 5, src: "Wikipedia「節分」（室町時代ごろ、桃の枝への信仰にかわって、炒った豆で鬼を追い払う行事になっていった）", fx: (s) => log(s, "節分の夜、炒った豆をまいて鬼を追い払いました。鬼は、毎年来ることになっています。", "n") },
  { p: 0.03, when: (s) => s.region === "kyo" && isCommoner(s) && s.age >= 15, src: "Wikipedia「土倉」（質を取って銭を貸した金融業者）", fx: (s) => { adj(s, { w: 0.3 }); log(s, "冬の着物を土倉に質入れして、銭を借りました。春に請け出せるかは、春の自分しだいです。", "n"); } },
  { p: 0.02, when: (s) => s.region === "kyo" && s.age >= 15 && s.st !== "kuge" && s.st !== "kouzoku", fx: (s) => { log(s, "夜道で、辻斬りが出たという噂の辻を通りました。", "n"); addRisk(s, 0.004, "辻斬りに遭って", "犯人は捕まりませんでした。探されもしませんでした。"); } },
  { p: 0.03, when: (s) => kyoTown(s) && s.year >= 1459 && s.year < 1481, src: "Wikipedia「日野富子」（長禄3年以降、京都七口に関所が置かれ関銭を徴収した）", fx: (s) => { adj(s, { w: -0.1 }); log(s, "京の入り口の関で、関銭を払いました。内裏の修理のためだそうです。内裏は、直っていません。", "bad"); } },
  // ---- 町衆 ----
  { p: 0.06, when: (s) => s.st === "machishu" && s.plan && s.plan.id === "p_shoku", fx: (s) => { adj(s, { sai: 1 }); log(s, pick(["親方に、漆の塗り重ね方を教わりました。", "親方に叱られながら、鋸の目立てを覚えました。", "鍛冶場で、ふいごを踏み続けました。"]), "n"); } },
  { p: 0.05, when: (s) => s.st === "machishu" && tierId(s) === "doso", src: "Wikipedia「土倉」（幕府は土倉役・酒屋役を課し、主要な財源とした）", fx: (s) => { adj(s, { w: -0.4 * sc(s) }); log(s, pick(["幕府の使いが、酒屋役の銭を受け取りに来ました。", "質流れの品が、蔵にたまってきました。持ち主たちが取りに来る日は、だいたい一揆の日です。"]), "n"); } },
  { p: 0.04, when: (s) => s.st === "machishu" && tierId(s) === "za", src: "Wikipedia「大山崎油座」（座の構成員は主として離宮八幡宮の神人で、石清水八幡宮内殿への灯油貢納を本務とした）", fx: (s) => { adj(s, { en: 1 }); log(s, pick(["石清水八幡宮に、灯明の油を納めました。座の特権は、この油のおかげです。", "荏胡麻を仕入れに行き、ついでに塩と麹も買い付けました。座の商いは、油だけではありません。"]), "n"); } },
  { p: 0.03, when: (s) => s.st === "machishu" && s.age >= 15 && s.year >= 1500, src: "Wikipedia「楽市・楽座」（1549年の六角氏の文書は、紙の専売権を持つ枝村商人と保内商人の争いの裁許）", fx: (s) => { adj(s, { w: -0.2 }); log(s, "座に入っていない商人が、勝手に同じ品を売っていると騒ぎになりました。座の特権は、守る人がいてこそです。", "n"); } },
  { p: 0.04, when: (s) => (tierId(s) === "sakai" || tierId(s) === "hakata") && s.age >= 12 && s.year >= 1401 && s.year <= 1549, src: "Wikipedia「日明貿易」（1401年から1549年まで19回）／「遣明船」（輸入品は銅銭・織物・生糸・薬材・書画など）", fx: (s) => { if (R() < 0.5) { adj(s, { w: 0.6 * sc(s) }); log(s, "明から戻った船の荷が、港にあふれました。生糸と銅銭と薬材と書画です。", "good"); } else log(s, "港で、明へ行く船の荷積みを見ました。うまくいけば、何倍にもなって戻ってくるそうです。", "n"); } },
  { p: 0.04, when: (s) => s.region === "kyushu" && s.year >= 1550 && s.age >= 10, fx: (s) => log(s, "九州の港に、南蛮の船が来ているそうです。鼻の高い人を見に行った人が、帰ってきて同じ話を十回しました。", "n") },
  // ---- 馬借 ----
  { p: 0.08, when: (s) => s.st === "bashaku" && s.age >= 12, src: SEKI_SRC, fx: (s) => { adj(s, { w: -0.2 }); log(s, pick(["荷を運ぶ道で、関所を通るたびに関銭を取られました。", "米俵を馬の背に積み、湖の湊から京へ運びました。往きも帰りも、同じ関で銭を払いました。"]), "n"); } },
  { p: 0.04, when: (s) => s.st === "bashaku" && s.age >= 15, fx: (s) => { adj(s, { w: -0.6 }); log(s, "馬が病で倒れました。家族のなかで、いちばん稼ぐ者でした。", "bad"); } },
  { p: 0.04, when: (s) => s.st === "bashaku" && s.age >= 15, src: "Wikipedia「馬借」（土一揆の先鋒を務め、その成否は馬借の賛否によるとまでいわれた）", fx: (s) => { adj(s, { en: 1 }); log(s, "馬借仲間の寄り合いで、「酒屋と土倉は取りすぎだ」という話になりました。毎年、この話になります。", "n"); } },
  { p: 0.03, when: (s) => s.st === "bashaku" && s.age >= 15, fx: (s) => { log(s, "雪の峠道で、馬が足を滑らせました。", "bad"); addRisk(s, 0.01, "峠道で馬もろとも", "谷は、思ったより深かったのです。"); } },
  // ---- 武家 ----
  { p: 0.05, when: (s) => s.st === "kokujin" && s.sex === "m" && s.age >= 15 && !s.flags.rodo, fx: (s) => { adj(s, { en: 1 }); log(s, "隣の国人と、境目の山の木をめぐって小競り合いになりました。", "bad"); addRisk(s, 0.015, "所領の境争いで", "境の杭一本のための戦いでした。"); } },
  { p: 0.04, when: (s) => isBuke(s) && s.sex === "m" && s.age >= 15 && !s.flags.rodo, src: "Wikipedia「国人」（南北朝時代から室町時代にかけて、国人領主同士が国人一揆を結んだ）", fx: (s) => { adj(s, { en: 2 }); log(s, "近隣の国人たちと寄り合い、互いに助け合う約束を起請文に書きました。神仏に誓ったので、破るときは少し気がとがめます。", "n"); } },
  { p: 0.035, when: (s) => isBuke(s) && s.age >= 15, src: "Wikipedia「連歌」（室町時代が最盛期。応仁の乱で京都の文化が地方に伝わった）", fx: (s) => { if (s.sai >= 40) { adj(s, { en: 3 }); log(s, "連歌の会で、あなたの付けた句が座を沸かせました。", "good"); } else { adj(s, { en: -0.5 }); log(s, "連歌の会に出ました。あなたの付けた句で、座が静かになりました。", "n"); } } },
  { p: 0.03, when: (s) => isBuke(s) && s.age >= 15 && s.year >= 1480, src: "Wikipedia「茶の湯」（唐物を集めて盛大な茶会を催す唐物数寄が流行。村田珠光は博打や飲酒を禁じ、亭主と客の交流を重んじた）", fx: (s) => log(s, s.flags.karamono ? "茶会を開き、唐物の茶入れを披露しました。客は茶より、茶入れの値段の話ばかりしていました。" : "近ごろの茶の湯は、四畳半の狭い座敷で、静かに一服を味わうのがよいそうです。広い座敷を持っていない家には、朗報です。", "n") },
  { p: 0.03, when: (s) => isBuke(s) && s.sex === "m" && s.age >= 15, fx: (s) => { log(s, "馬から落ちました。", "bad"); adj(s, { hp: -3 }); addRisk(s, 0.006, "落馬", "馬は、そのまま家に帰ってきました。"); } },
  { p: 0.03, when: (s) => s.st === "shugo" && s.region === "kyo" && s.age >= 15, src: "Wikipedia「守護大名」（有力守護は幕府に出仕するため在京し、領国には守護代を置いた）", fx: (s) => { adj(s, { w: -0.5 * sc(s) }); log(s, "京の屋敷の費えが、領国から届く年貢を上回りました。守護代からの便りは、年々短くなっています。", "n"); } },
  { p: 0.03, when: (s) => s.st === "shugo" && tierId(s) !== "shugodai" && !s.flags.sengoku && s.year >= 1467 && s.age >= 15, src: "Wikipedia「下剋上」（守護は守護代にと、下位の者に実権を奪われた）", fx: (s) => { adj(s, { en: -1 }); log(s, "領国の守護代が、近ごろ自分の名で国人に書状を出しているそうです。", "bad"); } },
  { p: 0.12, tag: "war", when: (s) => isBuke(s) && s.sex === "m" && s.age >= 16 && s.age < 60 && s.year >= 1467 && s.region !== "kyo", fx: (s) => { const w = pick(["近隣との戦に出ました。", "主家の戦に、兵を率いて加わりました。", "城の守りに詰めました。敵は来ませんでした。今年は。"]); log(s, w + (/敵は来ません/.test(w) ? "" : gainKo(s, 1)), "bad"); addRisk(s, s.flags.rodo ? 0.03 : 0.02, "戦で討たれて", pick(["名乗りを上げる前に、矢が来ました。", "足軽の槍は、名乗りを聞いてくれませんでした。"])); } },
  { p: 0.02, when: (s) => s.st === "kokujin" && s.flags.rodo, fx: (s) => { adj(s, { en: 1 }); log(s, "主人の館で、夜通し見張りに立ちました。", "n"); } },
  // ---- 公家・皇族 ----
  { p: 0.08, when: (s) => isNoble(s) && s.age >= 12, src: "Wikipedia「一条教房」（家領の土佐国幡多荘に下向した）ほか", fx: (s) => { adj(s, { w: -0.3 * sc(s) }); log(s, pick(["家領の荘園から、今年も年貢が届きませんでした。届いたのは、守護方の武士が押さえているという知らせだけです。", "家領に催促の使いを出しました。使いは、手ぶらで戻ってきました。", "家領の代官から、「今年は不作で」という書状が届きました。去年も、その前の年も不作でした。"]), "bad"); } },
  { p: 0.05, when: (s) => isNoble(s) && s.age >= 15 && s.year >= 1467, src: "Wikipedia「後柏原天皇」（費用調達のために朝廷の儀式を中止するなど経費を節約した）", fx: (s) => log(s, pick(["今年も、費えがなくて宮中の儀式がいくつか取りやめになりました。先例を書き留めるのが、ますます大事になります。", "元日の儀式は、なんとか形だけ行われました。"]), "n") },
  { p: 0.05, when: (s) => s.st === "kuge" && s.sex === "m" && s.age >= 18, src: "Wikipedia「三条西実隆」（周防の大内義隆や駿河の今川氏親とも親交が深かった）", fx: (s) => { adj(s, { w: 0.5 * sc(s), en: 1 }); log(s, pick(["地方の大名から、『源氏物語』の講釈を頼まれました。謝礼の品は、家領の年貢より確かに届きます。", "大名に頼まれて、和歌の添削をしました。礼に、太刀と銭が届きました。"]), "good"); } },
  { p: 0.04, when: (s) => s.st === "kuge" && s.age >= 15, src: "Wikipedia「山科言継」（日記『言継卿記』。自ら治療に携わった記録は、現存最古のまとまった診療録とも言われる）", fx: (s) => log(s, pick(["日記に、今日の儀式の次第を細かく書き留めました。いつか誰かが、この日記を頼りにするはずです。", "知り合いの公家が、薬を調合して人に配っているそうです。和歌より、こちらのほうが喜ばれています。"]), "n") },
  { p: 0.04, tag: "fest", block: ["war", "famine"], when: (s) => isNoble(s) && s.age >= 15, fx: (s) => { if (s.sai >= 45) { adj(s, { en: 3 }); log(s, "和歌の会で、あなたの歌が褒められました。", "good"); } else { adj(s, { en: -0.5 }); log(s, "和歌の会に出ました。題は「寄恋」。あなたの歌は、恋より先例に寄っていました。", "n"); } } },
  { p: 0.03, when: (s) => s.st === "kouzoku" && s.age >= 20 && s.year >= 1526 && s.year <= 1557, src: "Wikipedia「後奈良天皇」（宸筆を売って収入の足しにしていたという逸話。新井白石『白石先生紳書』に記されるが、異論もある）", fx: (s) => log(s, "御所の築地塀が破れたままになっています。のちの世には、帝が書を売って暮らしの足しにした、という話まで語られます。確かな話ではありません。", "n") },
  // ---- 僧 ----
  { p: 0.05, when: (s) => s.st === "so" && s.flags.sect === "zen" && s.sex === "m" && !s.flags.shido, src: "Wikipedia「五山文学」（禅の法語や漢詩文。義堂周信『空華集』、絶海中津『蕉堅稿』など）", fx: (s) => { adj(s, { sai: 1 }); log(s, pick(["漢詩をひとつ作りました。師は黙って読み、一字だけ直しました。", "明へ送る外交の書状の下書きを手伝いました。禅僧の漢文は、幕府の役にも立ちます。"]) + gainRp(s, 2), "n"); } },
  { p: 0.04, when: (s) => s.st === "so" && s.sex === "m" && s.age < 18 && s.flags.sect === "zen", src: "Wikipedia「喝食」（幼くして禅寺に入り、剃髪せず前髪を垂らして務めた）", fx: (s) => log(s, "喝食として、食事の時刻を告げて回りました。前髪は、まだ剃っていません。", "n") },
  { p: 0.05, when: (s) => s.st === "so" && s.age >= 15, fx: (s) => { adj(s, { w: 0.3 }); log(s, pick(["檀家の葬式で経を読みました。", "村の念仏講に呼ばれました。", "寺の屋根の雨漏りを、自分で直しました。"]), "n"); } },
  { p: 0.04, when: (s) => s.st === "so" && s.flags.sect === "ji", src: "Wikipedia「同朋衆」（鎌倉時代末期から、合戦に同行する陣僧の中に時衆の僧が多かった）", fx: (s) => { log(s, "武士に頼まれて、陣僧として戦について行きました。討ち死にした者に、念仏を唱えて回ります。", "n"); addRisk(s, s.year >= 1467 ? 0.01 : 0.004, "陣僧として戦場で", "念仏を唱える僧も、矢は避けてくれませんでした。"); } },
  { p: 0.02, when: (s) => s.st === "so" && s.year >= 1415 && s.year <= 1481 && (s.region === "kyo" || s.region === "kinai"), src: "Wikipedia「一休宗純」（臨済宗大徳寺派。号は狂雲子。『狂雲集』）", fx: (s) => log(s, "大徳寺の一休という禅僧が、「狂雲子」と名乗って型破りなことをしているそうです。師匠方は眉をひそめ、町衆は面白がっています。", "n") },
  // ---- 下人 ----
  { p: 0.05, when: (s) => s.st === "genin", src: "Wikipedia「下人」（私的隷属民として売買・譲渡・相続の対象となった）", fx: (s) => { adj(s, { hp: -3 }); log(s, pick(["主人の家の譲状に、田や牛と一緒に、あなたの名が書かれていました。", "主人が別の家と取引し、あなたの兄弟が譲り渡されていきました。", "朝から晩まで主人の田で働きました。明日も同じです。"]), "bad"); } },
  { p: 0.03, when: (s) => s.st === "genin" && s.sex === "m" && geninMaster(s) === "jizamurai" && s.age >= 15 && s.year >= 1450, src: "Wikipedia「下人」（合戦にも駆り出された）", fx: (s) => { log(s, "主人の戦に、荷を担いでついて行きました。", "bad"); addRisk(s, 0.02, "主人の戦で", "主人は逃げ切りました。荷を担いでいたあなたは、逃げ遅れました。"); } },
  // ---- 流れ者・足軽 ----
  { p: 0.05, when: (s) => s.st === "furo", fx: (s) => { adj(s, { hp: -3 }); log(s, pick(["寝る場所を探して、寺の軒下を転々としました。", "村に入ろうとして、木戸で追い返されました。よそ者は、どこでも疑われます。"]), "bad"); } },
  { p: 0.08, when: (s) => s.st === "ashigaru", src: "Wikipedia「足軽」（『真如堂縁起絵巻』に、真如堂の建物から建材を略奪する足軽が描かれる）", fx: (s) => { adj(s, { w: 0.5, toku: -1 }); log(s, pick(["焼け残った寺の柱を剥がして、薪にして売りました。仏さまには、あとで謝るつもりです。", "空き家になった屋敷から、戸板と鍋を持ち出しました。"]), "n"); } },
  { p: 0.06, when: (s) => s.st === "ashigaru", fx: (s) => { adj(s, { w: -0.3 }); log(s, pick(["雇い主が、約束の米を払わずに陣を引き払いました。", "雇い主の大将が負けて、足軽の群れは散り散りになりました。"]), "bad"); } },
  { p: 0.05, when: (s) => s.st === "ashigaru", fx: (s) => { adj(s, { hp: -5 }); log(s, "陣中で腹の病が流行りました。戦より、こちらで死ぬ者のほうが多いくらいです。", "bad"); addRisk(s, 0.01, "陣中の病", "敵の顔を見る前でした。"); } },
  // ---- 河原者・芸能民 ----
  { p: 0.05, when: (s) => s.st === "geino" && tierId(s) === "kawara", src: "Wikipedia「河原者」（屠畜・皮革加工を生業とし、河原やその周辺に住んだ）", fx: (s) => { adj(s, { hp: -1 }); log(s, pick(["死んだ牛の皮をはぎ、川の水でなめしました。", "町の井戸を掘る仕事に呼ばれました。水が出た瞬間だけ、皆があなたに笑いかけました。"]), "n"); } },
  { p: 0.04, when: (s) => s.st === "geino" && tierId(s) === "kawara" && s.age >= 12, fx: (s) => { adj(s, { en: -1 }); log(s, "町を歩いていると、子どもに石を投げられました。親は止めませんでした。", "bad"); } },
  { p: 0.04, when: (s) => s.st === "geino" && tierId(s) === "sarugaku" && s.age >= 10, src: "Wikipedia「観阿弥」（興福寺の薪猿楽をつとめた）", fx: (s) => { adj(s, { sai: 1, en: 1 }); log(s, "興福寺の薪猿楽に出ました。夜の舞台は寒く、篝火の前だけが暖かでした。", "n"); } },
  { p: 0.04, when: (s) => s.st === "geino" && tierId(s) === "shomonji" && s.age >= 10, src: "Wikipedia「声聞師」（暦の頒布や民間の陰陽師として卜占を行った）", fx: (s) => { adj(s, { w: 0.2 }); log(s, pick(["暦を配って回りました。来年の吉日と凶日が書いてあります。", "頼まれて、家の新築の日取りを占いました。"]), "n"); } },
  { p: 0.05, when: (s) => s.st === "geino" && tierId(s) === "yujo" && s.age >= 14, fx: (s) => { adj(s, { hp: -2 }); log(s, pick(["客の侍が、代金の代わりに刀の鞘を置いていきました。", "酔った客が、明日は戦に出ると言って泣いていました。"]), "n"); } },
  // ---- 全般 ----
  { p: 0.04, when: (s) => s.age >= 8, fx: (s) => { adj(s, { hp: -6 }); const k = R(); log(s, k < 0.34 ? "瘧（おこり）にかかり、熱と震えを繰り返しました。" : (k < 0.67 ? "ひどい腹下しで寝込みました。" : "咳の病が流行り、寝込みました。"), "bad"); } },
  { p: 0.02, when: (s) => s.age >= 10 && s.region !== "kyo", fx: (s) => { adj(s, { toku: 2 }); log(s, "旅の念仏聖が村に来て、念仏を勧めていきました。", "n"); } },
  { p: 0.025, when: (s) => s.age >= 5 && s.age < 13, src: "Wikipedia「御伽草子」（一寸法師・浦島太郎・酒顛童子など）／「ものぐさ太郎」", fx: (s) => log(s, pick(["一寸法師の話を聞きました。小さくても、鬼を倒せるそうです。", "信濃の「ものくさ太郎」の話を聞きました。寝てばかりいた男が、都へ出て出世する話です。大人たちは、なぜか苦笑いしていました。", "大江山の酒顛童子の話を聞いて、その夜は眠れませんでした。"]), "n") },
  { p: 0.02, when: (s) => s.age >= 6 && s.age < 15 && s.region === "hokuriku" && s.year >= 1555, src: "Wikipedia「寺子屋」（天文24年＝1555年、越前国江良浦で「いろは字」を教える者がおらず、旅僧の宗幸に家を提供して滞在させた）", fx: (s) => { adj(s, { sai: 2 }); log(s, "村に、いろは字を教えてくれる旅の僧が来ました。村の者が、家を一軒あけて住んでもらうことにしました。", "good"); } },
  { p: 0.02, when: (s) => s.age >= 6, fx: (s) => log(s, "狐が人に化けた、という話を隣の村の者がしていました。化かされたのは、だいたい酒を飲んだ帰りです。", "n") },
  { p: 0.02, when: (s) => s.age >= 10, fx: (s) => { adj(s, { hp: -1 }); log(s, "夜中に地震がありました。皆、外に飛び出しました。", "n"); } }
];

/* ---------------- 小さな出来事（選択式） ---------------- */
function geninMaster(s) { return s.birthStatus === "genin" && s.tier ? s.tier.id : "myoshu"; }
function gkind(s) { return tierId(s) || s.flags.geinoKind || "shomonji"; }
let KANJIN = [];
function setKanjin(list) { KANJIN = (Array.isArray(list) ? list : []).filter(x => typeof x === "string" && x.trim()).map(x => x.trim().slice(0, 20)); }
function kanjinNote() { return KANJIN.length && R() < 0.6 ? "勧進帳には、「" + pick(KANJIN) + "」の名も記されていました。" : ""; }
function ev(title, lead, options, src) { return { title, lead, options, src }; }
const vill = (s) => (s.st === "hyakusho" || (s.st === "kokujin" && !s.flags.rodo)) && s.region !== "kyo";
const SMALL = [
  // ---- 立身の出来事 ----
  { id: "kagyo", when: (s) => s.st === "kuge" && isOfficial(s) && s.age >= 20 && s.year >= 1400, build: (s) => ev("家の道の伝授", "ある大名から、家の道（和歌・蹴鞠・装束など）を伝授してほしいと頼まれました。謝礼は、たっぷり出すそうです。", [
    { label: "引き受け、作法をていねいに教える", desc: "財↑ 出仕の功↑", apply: (st) => { st.wealth += 2 * sc(st); adj(st, { en: 2 }); return ["大名の屋敷に通い、家の道を伝授しました。謝礼の太刀と銭が、屋敷に届きました。" + gainRp(st, 3)]; } },
    { label: "家の秘事は軽々しく伝えられないと断る", desc: "才↑ 縁↓", apply: (st) => { adj(st, { sai: 2, en: -2 }); return ["断りました。家の道は、家の財産です。財産は、たいてい家計の足しにはなりませんが。"]; } }
  ], "Wikipedia「飛鳥井家」（飛鳥井雅親は将軍足利義政・義尚や公家・諸大名に和歌・蹴鞠を伝授した）／「山科家」（装束・衣紋を家業とした）") },
  { id: "mondo", when: (s) => s.st === "so" && s.flags.sect === "hokke" && s.sex === "m" && s.age >= 18, build: (s) => ev("辻の問答", "辻で題目を唱えていると、ほかの宗旨の僧が問答を挑んできました。見物の町衆が、輪になって集まっています。", [
    { label: "受けて立ち、論破する", desc: "檀那↑ 恨みを買う", apply: (st) => { if (st.sai + R() * 40 >= 45) { adj(st, { en: 3 }); return ["問答を受けて立ち、相手を言い負かしました。見物の中から、檀那になりたいという者が出ました。" + gainRp(st, 4)]; } adj(st, { en: -2 }); addRisk(st, 0.004, "問答のあとの争いで", "言い負かした相手の門徒が、夜道で待っていました。"); return ["問答を受けて立ちましたが、言い負かされました。見物の町衆は、笑って帰っていきました。"]; } },
    { label: "相手にせず、題目を唱え続ける", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["相手にせず、題目を唱え続けました。相手のほうが、先に疲れました。"]; } }
  ], "Wikipedia「日親」（京都で辻説法を行い、他宗派から激しい弾圧を受けた）") },
  { id: "dojo", when: (s) => s.st === "so" && s.flags.sect === "ikko" && s.sex === "m" && s.age >= 18, build: (s) => ev("道場の普請", "門徒たちが、道場が手狭になったので建て増したいと言っています。材木は門徒が持ち寄り、手間も門徒が出すそうです。", [
    { label: "建て増しを任せる", desc: "門徒↑ 縁↑", apply: (st) => { adj(st, { en: 3 }); return ["門徒たちに建て増しを任せました。屋根が上がった日、門徒が持ち寄った酒で祝いました。" + gainRp(st, 4)]; } },
    { label: "質素なままでよいと止める", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["質素なままでよいと言いました。門徒たちは、少し残念そうでした。"]; } }
  ], "Wikipedia「蓮如」（門徒個人の道場、村落ごとの惣道場が広がった）") },
  { id: "kouja", when: (s) => s.st === "so" && s.flags.sect === "zen" && s.sex === "m" && s.age >= 20 && s.year >= 1401 && s.year <= 1549, build: (s) => ev("明への国書", "幕府から寺に、明へ送る国書の下書きを手伝うようにと言ってきました。五山の禅僧の漢文は、幕府の外交の道具です。", [
    { label: "引き受けて、漢文を練る", desc: "才↑ 学問と修行↑", apply: (st) => { adj(st, { sai: 3 }); return ["国書の下書きを手伝いました。一字一句に、先例があります。" + gainRp(st, 4)]; } },
    { label: "修行の妨げと断る", desc: "徳↑ 縁↓", apply: (st) => { adj(st, { toku: 2, en: -2 }); return ["修行の妨げになると断りました。師は、少し困った顔をしました。"]; } }
  ], "Wikipedia「五山文学」（禅僧の漢詩文。幕府の外交文書の起草にもあたった）／「日明貿易」（1401〜1549年）") },
  { id: "jinsoL", when: (s) => s.st === "so" && s.flags.jinsoLord && s.age >= 20 && yearTags(s).has("war"), build: (s) => ev("陣中の弔い", "仕える大名の戦に、陣僧として従いました。合戦のあと、討ち死にした者たちが並べられています。", [
    { label: "敵味方の区別なく念仏を唱える", desc: "徳↑↑ 結縁↑", apply: (st) => { adj(st, { toku: 4 }); addRisk(st, 0.01, "陣僧として戦場で", "念仏を唱える僧も、矢は避けてくれませんでした。"); return ["敵味方の区別なく、念仏を唱えて回りました。" + gainRp(st, 2)]; } },
    { label: "味方の者だけを弔い、早く陣を下がる", desc: "安全", apply: (st) => { adj(st, { toku: -1 }); return ["味方の者だけを弔い、早めに陣を下がりました。"]; } }
  ], "Wikipedia「同朋衆」（合戦に同行する陣僧の中に時衆の僧が多かった）") },
  { id: "kenbutsu", when: (s) => s.st === "geino" && s.age >= 15 && s.age < 50, build: (s) => ev("貴人の見物", "今日の舞台に、身なりのいい武家が見物に来ているそうです。", [
    { label: "いつもより大きく舞う", desc: "評判↑ しくじることも", apply: (st) => { if (st.sai + R() * 50 >= 50) { adj(st, { en: 3 }); return ["いつもより大きく舞いました。見物の武家が、扇で膝を打ちました。" + gainRp(st, 4)]; } adj(st, { en: -1 }); return ["大きく舞おうとして、足がもつれました。見物の武家は、途中で帰りました。"]; } },
    { label: "いつもどおりに舞う", desc: "何も起きない", apply: () => ["いつもどおりに舞いました。いつもどおりの拍手でした。"] }
  ], "Wikipedia「曲舞」「幸若舞」（武家に愛好された）") },
  { id: "ishigumi", when: (s) => s.st === "geino" && gkind(s) === "kawara" && s.sex === "m" && s.age >= 16 && s.flags.niwashi && !s.flags.niwaTop, build: (s) => ev("寺の庭", "ある寺の住持が、方丈の前の庭を造ってほしいと言ってきました。水を使わず、石と砂だけで山水を表す庭です。", [
    { label: "石を選ぶところから自分でやる", desc: "庭の腕↑ 体↓", apply: (st) => { adj(st, { hp: -2, sai: 2 }); return ["山に入り、石を選ぶところから始めました。運ぶ人足の数が、見積もりの倍になりました。" + gainRp(st, 5)]; } },
    { label: "親方の図面どおりに据える", desc: "何も起きない", apply: () => ["親方の図面どおりに据えました。図面どおりの庭ができました。"] }
  ], "Wikipedia「河原者」（京都の中世以降の石庭の多くは河原者の作）") },
  { id: "kouken", when: (s) => s.flags.goken === "kouken" && s.age >= 30, build: (s) => ev("後見の判断", "家臣の二人が、所領の境をめぐって争っています。若い当主は、母のあなたの判断を待っています。", [
    { label: "印判を押した文書で裁く", desc: "縁↑ 片方には恨まれる", apply: (st) => { adj(st, { en: 2 }); return ["双方の言い分を聞き、自分の印判を押した文書で裁きました。負けた側の家臣は、当主ではなくあなたを恨んでいます。それで、当主は守られます。"]; } },
    { label: "当主に裁かせ、後ろで見守る", desc: "子が育つ 縁↓", apply: (st) => { adj(st, { en: -1, toku: 1 }); return ["若い当主に裁かせました。裁きは少し危なっかしいものでしたが、家臣たちは当主の顔を立てました。"]; } }
  ], "Wikipedia「寿桂尼」（夫の死後、幼い当主に代わって印判状を発給した）") },
  // ---- 侍の奉公（被官の務め）：戦のない年にも、功を積む道 ----
  { id: "hoko_shisha", when: (s) => isBushiMan(s) && bushiStep(s) >= 1 && bushiStep(s) <= 2 && s.age >= 18 && s.age < 60, build: (s) => ev("主家の使者", "主家から、隣国の" + (s.year >= 1467 ? "大名" : "守護") + "のもとへ書状を届ける使者に立つよう命じられました。口上も任されます。", [
    { label: "引き受ける", desc: "功↑ 道中は危うい", apply: (st) => { addRisk(st, 0.01, "使者の道中で", "関所の向こうは、もう敵の国でした。"); adj(st, { en: 2 }); return ["使者に立ち、口上を述べて返書を持ち帰りました。" + gainKo(st, 3 + (st.flags.tsume ? 1 : 0))]; } },
    { label: "病と称して断る", desc: "何も起きない。主家の覚えは下がる", apply: (st) => { adj(st, { en: -2 }); return ["病と称して断りました。代わりに行った同輩が、褒美の太刀を持って帰ってきました。"]; } }
  ], "Wikipedia「被官」（守護に従属する国人。主従関係）") },
  { id: "hoko_fushin", when: (s) => isBushiMan(s) && bushiStep(s) >= 1 && bushiStep(s) <= 2 && s.age >= 18 && s.age < 60, build: (s) => ev("城の普請", "主家の" + (s.year >= 1467 ? "城" : "館") + "の堀と土塁を直す普請に、人足を出すよう命じられました。", [
    { label: "自ら人足を率いて出る", desc: "功↑ 財↓ 体↓", apply: (st) => { adj(st, { hp: -3, w: -0.5 * sc(st) }); return ["村の者を率いて普請に出ました。土塁が一段高くなりました。" + gainKo(st, 2 + (st.flags.tsume ? 1 : 0))]; } },
    { label: "銭を出して済ませる", desc: "財↓ 功はない", apply: (st) => { adj(st, { w: -1 * sc(st) }); return ["銭を出して済ませました。銭は、土塁よりも早く崩れます。"]; } }
  ], "Wikipedia「普請」") },
  { id: "hoko_nengu", when: (s) => isBushiMan(s) && bushiStep(s) >= 1 && bushiStep(s) <= 2 && s.age >= 20 && s.age < 60, build: (s) => ev("年貢の催促", "主家の命で、年貢の滞っている村々を回って催促することになりました。", [
    { label: "厳しく取り立てる", desc: "功↑↑ 縁↓ 徳↓", apply: (st) => { adj(st, { en: -3, toku: -2 }); return ["厳しく取り立てました。蔵が埋まり、主家は満足しました。村の者は、あなたの顔を覚えました。" + gainKo(st, 3 + (st.flags.tsume ? 1 : 0))]; } },
    { label: "事情を聞いて、待ってやる", desc: "功↑ 縁↑", apply: (st) => { adj(st, { en: 3, toku: 1 }); return ["事情を聞き、秋まで待つことにしました。主家には、少しだけ言い訳をしました。" + gainKo(st, 1)]; } }
  ], "Wikipedia「代官」（領主に代わって任地の事務を司る）") },
  { id: "hoko_kyoou", when: (s) => isBushiMan(s) && bushiStep(s) >= 1 && bushiStep(s) <= 2 && s.age >= 20 && s.age < 60 && s.wealth >= 2 * sc(s), build: (s) => ev("主家の饗応", "主家が客人を招く宴で、膳の支度と接待を任されました。費えの一部は、あなたが持つことになります。", [
    { label: "引き受け、手を尽くす", desc: "功↑ 縁↑ 財↓", apply: (st) => { adj(st, { en: 3, w: -1.2 * sc(st) }); return ["手を尽くして客人をもてなしました。主家の顔が立ちました。あなたの蔵は、少し寂しくなりました。" + gainKo(st, 2 + (st.flags.tsume ? 1 : 0))]; } },
    { label: "手元が苦しいと断る", desc: "何も起きない", apply: () => ["手元が苦しいと断りました。本当に苦しいので、嘘ではありません。"] }
  ]) },
  // ---- 村 ----
  { id: "tabiso", when: (s) => !["genin", "kouzoku", "kuge", "shugo"].includes(s.st) && !(s.st === "so" && s.flags.nobleMonk), build: (s) => ev("旅の僧", "日暮れに、旅の僧が一夜の宿を求めてきました。墨染の衣は、ほころびだらけです。", [
    { label: "泊めて食べさせる", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 3, w: -0.2 }); return ["僧を泊め、粥をふるまいました。僧は朝早く、経を一巻読んでから出ていきました。"]; } },
    { label: "追い返す", desc: "何も起きない", apply: () => ["追い返しました。僧は、隣の家の戸を叩いていました。"] }
  ]) },
  { id: "mizu", when: (s) => s.st === "hyakusho" && s.age >= 15, build: (s) => ev("水争い", "日照り続きで、用水が足りません。隣の家の田と、どちらに水を入れるかで揉めています。", [
    { label: "水を譲る", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 2, w: -0.4 * sc(st) }); return ["水を譲りました。あなたの田の稲は、少し背が低いままでした。"]; } },
    { label: "夜中にこっそり水を引く", desc: "財↑ 見つかれば揉める", apply: (st) => { if (R() < 0.4) { adj(st, { en: -4 }); return ["夜中に水を引きました。翌朝、見つかって寄合に呼び出されました。"]; } adj(st, { w: 0.3 * sc(st) }); return ["夜中に水を引きました。誰にも見つかりませんでした。たぶん。"]; } }
  ], "Wikipedia「惣村」（農業用水の配分の調整に取り組んだ）") },
  { id: "kanbyo", when: (s) => isCommoner(s) && s.age >= 15, build: (s) => ev("隣の病人", "隣の家の者が、熱を出して寝込んでいます。家の者も、みな倒れているようです。", [
    { label: "看病する", desc: "徳↑ 縁↑ うつるかも", apply: (st) => { adj(st, { toku: 3, en: 2 }); if (R() < 0.25) { adj(st, { hp: -6 }); return ["看病しました。数日後、あなたも熱を出しました。"]; } return ["看病しました。隣の者は、なんとか持ち直しました。"]; } },
    { label: "うつるのを恐れて近づかない", desc: "何も起きない", apply: () => ["近づかないことにしました。戸を閉めても、咳の音は聞こえました。"] }
  ]) },
  { id: "kitsune", when: (s) => isRural(s) && s.age >= 8, build: (s) => ev("罠の狐", "仕掛けた罠に、狐がかかっていました。じっとこちらを見ています。", [
    { label: "逃がしてやる", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["逃がしてやりました。狐は、一度だけ振り返りました。"]; } },
    { label: "皮をはいで売る", desc: "財↑ 徳↓", apply: (st) => { adj(st, { w: 0.4, toku: -2 }); return ["皮をはいで、市で売りました。その夜、妙な夢を見ました。"]; } }
  ]) },
  { id: "okite", when: (s) => vill(s) && s.sex === "m" && s.age >= 20, build: (s) => ev("寄合の裁き", "村の若い者が、隣の家の稲を盗んだと訴えられました。寄合で、どう裁くかを決めます。", [
    { label: "掟どおり、村から追い出す", desc: "縁↑ 徳↓", apply: (st) => { adj(st, { en: 2, toku: -1 }); return ["掟どおり、村から追い出すことに賛成しました。若者は、その日のうちに村を出ていきました。"]; } },
    { label: "償いをさせて許す", desc: "徳↑ 縁↓（村の年寄りから）", apply: (st) => { adj(st, { toku: 2, en: -1 }); return ["償いの米を納めさせて許すことにしました。年寄りたちは、甘いと言いました。"]; } }
  ], "Wikipedia「惣村」（惣掟に違反した者には、惣村自ら追放刑や財産没収などを行った＝自検断）") },
  { id: "touya", when: (s) => vill(s) && s.age >= 25 && s.sex === "m", build: (s) => ev("頭屋の籤", "鎮守の祭りの座の籤で、来年の頭屋に当たりました。祭りの支度と、座の者へのもてなしは、頭屋の家の持ち出しです。", [
    { label: "引き受ける", desc: "縁↑↑ 財↓", apply: (st) => { adj(st, { en: 5, w: -0.8 * sc(st) }); return ["頭屋を務めました。蔵の米は減り、村での顔は大きくなりました。"]; } },
    { label: "なんとか断る", desc: "縁↓", apply: (st) => { adj(st, { en: -3 }); return ["蓄えがないと言って、断りました。座の席が、ひとつ後ろに下がった気がします。"]; } }
  ], "Wikipedia「頭役」「宮座」（頭人・頭屋は家順・くじなどで決め、祭祀の準備の責任者となった）") },
  { id: "ichimi", once: true, when: (s) => s.st === "hyakusho" && s.region !== "kyo" && s.sex === "m" && s.age >= 18 && s.age < 55, build: (s) => ev("一味神水", "代官の非法を訴えるため、村の男たちが鎮守の社に集まりました。誓いを書いた紙を焼き、その灰を溶かした水を、皆で回し飲みするそうです。", [
    { label: "神水を飲む", desc: "縁↑↑ 一揆の仲間になる", apply: (st) => { st.flags.ichimi = 1; adj(st, { en: 5 }); return ["神水を飲みました。苦い味がしました。これで、皆と同じ一揆の仲間です。抜けたら、神罰が下ります。"]; } },
    { label: "腹が痛いと言って帰る", desc: "縁↓↓", apply: (st) => { adj(st, { en: -5 }); return ["腹が痛いと言って帰りました。翌日から、村の者の目が冷たくなりました。"]; } }
  ], "Wikipedia「一揆」（起請文を焼いて灰にし、水に溶かして飲む一味神水）") },
  { id: "minou", when: (s) => s.st === "hyakusho" && s.age >= 20 && (tierId(s) === "otona" || s.flags.otona || s.wealth >= 3), build: (s) => ev("年貢の未進", "隣の家が、今年の年貢を納められないと言っています。年貢は村でまとめて請け負っているので、足りない分は誰かがかぶらなければなりません。", [
    { label: "肩代わりしてやる", desc: "縁↑↑ 財↓", apply: (st) => { adj(st, { en: 4, toku: 2, w: -0.8 * sc(st) }); return ["足りない分を肩代わりしました。隣の主人は、何度も頭を下げていました。"]; } },
    { label: "村の掟どおり、田を取り上げる", desc: "財↑ 縁↓", apply: (st) => { adj(st, { en: -3, w: 0.5 * sc(st), toku: -2 }); return ["掟どおり、隣の家の田の一部を村で預かることになりました。その田は、あなたが耕すことになりました。"]; } }
  ], "Wikipedia「惣村」（地下請。年貢納入が履行されなければ惣村の責任が問われた）") },
  { id: "iriai", when: (s) => vill(s) && s.sex === "m" && s.age >= 16 && s.age < 55, build: (s) => ev("入会の山", "隣の村の者が、こちらの入会の山で草や木を刈っています。村の男たちが、鎌と棒を持って集まり始めました。", [
    { label: "加わって山へ向かう", desc: "縁↑ ケガや死の危険", apply: (st) => { adj(st, { en: 3 }); addRisk(st, 0.01, "入会の山の争いで", "相手の村も、同じことを考えていました。"); return ["村の男たちと山へ向かいました。棒と鎌が飛び交いました。"]; } },
    { label: "村の年寄りと、和解の使いに立つ", desc: "縁↑ うまくいけば", apply: (st) => { if (R() < 0.5 + st.en / 200) { adj(st, { en: 4 }); return ["年寄りと隣村に出向き、刈ってよい日を決めて和解しました。"]; } adj(st, { en: -1 }); return ["和解の使いに立ちましたが、話はまとまりませんでした。"]; } }
  ], "Wikipedia「惣村」（森・林・山を惣有財産とし、入会地とした）") },
  { id: "ochimusha", when: (s) => vill(s) && s.age >= 15 && s.year >= 1350, build: (s) => ev("落ち武者", "戦に負けた侍が一人、傷を負って村に逃げ込んできました。かくまってくれと言っています。追っ手が来るかもしれません。", [
    { label: "かくまう", desc: "徳↑ 見つかれば危うい", apply: (st) => { adj(st, { toku: 3 }); if (R() < 0.25) { adj(st, { en: -4 }); addRisk(st, 0.03, "落ち武者をかくまって", "追っ手は、蔵の中まで調べました。"); return ["納屋にかくまいました。三日後、追っ手が村に来ました。"]; } return ["納屋にかくまいました。侍は傷が癒えると、礼を言って去っていきました。"]; } },
    { label: "追っ手に突き出す", desc: "財↑ 徳↓", apply: (st) => { adj(st, { w: 0.6 * sc(st), toku: -3 }); return ["追っ手に突き出しました。褒美に米をもらいました。"]; } },
    { label: "村の者と鎧を剥ぐ", desc: "財↑↑ 徳↓↓", apply: (st) => { adj(st, { w: 1 * sc(st), toku: -5 }); return ["村の者と組んで、侍を討ち、鎧と刀を剥ぎました。落ち武者狩りは、村の稼ぎのひとつです。"]; } }
  ]) },
  { id: "jinpu", when: (s) => ["hyakusho", "bashaku"].includes(s.st) && s.sex === "m" && s.age >= 17 && s.age < 50 && s.year >= 1467, build: (s) => ev("陣夫", "領主の戦のために、村から人夫を出せと言ってきました。荷を担いで、陣について行く役です。", [
    { label: "人夫として出る", desc: "財↑ 危険", apply: (st) => { adj(st, { w: 0.3, hp: -3 }); addRisk(st, 0.02, "陣夫として戦場で", "荷を担いだままでは、走れませんでした。"); return ["人夫として陣について行きました。"]; } },
    { label: "銭を払って、代わりを出してもらう", desc: "財↓", apply: (st) => { adj(st, { w: -0.6 * sc(st) }); return ["銭を払って、代わりの者を出してもらいました。代わりの者が無事に戻ることを祈りました。"]; } }
  ]) },
  { id: "kou", when: (s) => ["hokuriku", "kinai", "togoku"].includes(s.region) && s.year >= 1471 && !s.flags.monto && !s.flags.hokke && ["hyakusho", "gyomin", "bashaku", "furo", "kokujin"].includes(s.st) && s.age >= 15, build: (s) => ev("講の誘い", "村の道場の講に入らないかと誘われました。月に一度集まって、念仏を唱え、蓮如の『御文』を聞くそうです。", [
    { label: "講に入る", desc: "徳↑ 縁↑ 一向宗の門徒になる", apply: (st) => { st.flags.monto = 1; adj(st, { toku: 3, en: 3 }); return ["講に入りました。「阿弥陀仏におまかせすれば、誰でも往生できる」と聞いて、少し肩の力が抜けました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。講の集まりの日は、村が少し静かになります。"] }
  ], "Wikipedia「蓮如」（『御文』）／「講」（浄土真宗の講の組織によって加賀一向一揆などが行われた）") },
  { id: "yamabushi", when: (s) => isRural(s) && s.age >= 15 && s.st !== "genin", build: (s) => ev("山伏", "ほら貝を吹きながら、山伏が村に来ました。病よけの祈祷をしてやろうと言っています。", [
    { label: "祈祷を頼む", desc: "財↓ 体↑かも", apply: (st) => { adj(st, { w: -0.3 }); if (R() < 0.5) { adj(st, { hp: 4 }); return ["祈祷を頼みました。護摩の煙を浴びると、体が軽くなった気がしました。"]; } return ["祈祷を頼みました。山伏は、次の村でも同じ祈祷をしていました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。ほら貝の音が、遠ざかっていきました。"] }
  ], "Wikipedia「山伏」（修験道の行者）") },
  { id: "nusubito", when: (s) => vill(s) && s.age >= 15, build: (s) => ev("夜の盗人", "夜中、蔵の前で物音がしました。見に行くと、痩せた男が米俵を引きずっています。隣の村の者のようです。", [
    { label: "寄合に突き出す", desc: "縁↑ 徳↓", apply: (st) => { adj(st, { en: 2, toku: -1 }); return ["男を捕らえ、寄合に突き出しました。男がその後どうなったかは、聞かないことにしました。"]; } },
    { label: "米を少し持たせて逃がす", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 3, w: -0.3 }); return ["米を少し持たせて逃がしました。男は、礼も言わずに走っていきました。"]; } }
  ], "Wikipedia「惣村」（窃盗に対する検断は非常に厳しかった）") },
  { id: "mugi", when: (s) => s.st === "hyakusho" && s.age >= 16 && s.region !== "ou", build: (s) => ev("裏作", "稲を刈ったあとの田に、麦を蒔くかどうか迷っています。麦を作れば、肥やしも人手も倍かかります。", [
    { label: "麦を蒔く", desc: "財↑ 体↓", apply: (st) => { adj(st, { w: 0.6 * sc(st), hp: -3 }); return ["麦を蒔きました。春に、田が緑になりました。あなたの顔色は、そうでもありません。"]; } },
    { label: "田を休ませる", desc: "体→", apply: () => ["田を休ませました。あなたも、少し休みました。"] }
  ], "Wikipedia「二毛作」（稲を表作、麦を裏作とする。2倍の肥料が要り、厩肥や下肥が広まった）") },
  { id: "hitokai", when: (s) => isCommoner(s) && s.age >= 25 && s.wealth < 0 && s.children.some(c => c.alive && !c.out && s.year - c.y >= 7 && s.year - c.y <= 14), build: (s) => ev("人買い", "借りがかさんで、食べる物もありません。村に来た人買いが、子をひとり買い取ろうかと言っています。証文には「飢饉のため」と書けば、それで通るそうです。", [
    { label: "子を売る", desc: "財↑↑ 徳↓↓", apply: (st) => { const c = st.children.find(c => c.alive && !c.out && st.year - c.y >= 7 && st.year - c.y <= 14); if (c) { c.out = 1; c.sold = 1; } st.wealth = Math.max(st.wealth, 0) + 1.5; adj(st, { toku: -6, hp: -2 }); st.flags.soldChild = 1; return ["子を売りました。子は、人買いに手を引かれて、何度も振り返りながら村を出ていきました。"]; } },
    { label: "売らない", desc: "このまま飢えをしのぐ", apply: (st) => { adj(st, { hp: -4 }); return ["売りませんでした。家族そろって、もう一冬を耐えることにしました。"]; } }
  ], "Wikipedia「人身売買」（飢饉下であると契約書に記せば安価な取引が認められ、戦国時代末期まで続いた）") },
  { id: "shonin", when: (s) => s.st === "hyakusho" && (tierId(s) === "otona" || s.flags.otona) && s.age >= 30, build: (s) => ev("売券の証人", "村の者が、田とその名主職を売ることになりました。売券に、証人として名を書いてほしいと頼まれました。", [
    { label: "名を書く", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["売券に、証人として名を書きました。揉め事になれば、あなたも呼ばれます。"]; } },
    { label: "断る", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["断りました。売り手の家は、別のおとなに頼みに行きました。"]; } }
  ], "Wikipedia「名主」（名主職の売券の例。直銭四十一貫文で永代売り渡す）") },
  { id: "kashiage", when: (s) => s.plan && ["f_kashi", "m_kashi"].includes(s.plan.id) && s.age >= 20, build: (s) => ev("利息の取り立て", "米や銭を貸した家のひとつが、今年も利息を払えないと言ってきました。", [
    { label: "取り立てる", desc: "財↑ 縁↓ 徳↓", apply: (st) => { adj(st, { w: 0.5 * sc(st), en: -3, toku: -2 }); return ["鍋と農具を、かたに取ってきました。"]; } },
    { label: "来年まで待つ", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["来年まで待つことにしました。"]; } }
  ]) },
  // ---- 海 ----
  { id: "tairyo", when: (s) => s.st === "gyomin" && s.age >= 15, build: (s) => ev("大漁", "浦の舟が総出で網を引き、大漁になりました。分け方を決めなければなりません。", [
    { label: "浦の皆で均等に分ける", desc: "縁↑", apply: (st) => { adj(st, { en: 3, w: 0.4 }); return ["皆で均等に分けました。"]; } },
    { label: "自分の取り分を多くする", desc: "財↑ 縁↓", apply: (st) => { adj(st, { w: 1, en: -3 }); return ["舟を出した分だけ、取り分を多くしてもらいました。何人かが、黙って網を片付けていました。"]; } }
  ]) },
  { id: "wako", once: true, when: (s) => s.st === "gyomin" && s.sex === "m" && ["kyushu", "saigoku"].includes(s.region) && s.age >= 16 && s.age < 45 && s.year >= 1350, build: (s) => ev("海の向こうへ", "浦の顔役が、海の向こうの浜を荒らしに行く船に乗らないかと誘ってきました。帰ってきた者は、見たこともない銭と布を持っています。帰ってこない者もいます。", [
    { label: "船に乗る", desc: "財↑↑↑ 徳↓↓ とても危険", apply: (st) => { st.flags.wako = 1; addRisk(st, 0.15, "海の向こうで討たれて", "向こうの浜にも、守る者がいました。"); adj(st, { w: 3, toku: -6 }); return ["船に乗りました。向こうの記録には、あなたたちは「倭寇」と書かれます。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。船は、あなたを乗せずに出ていきました。"] }
  ], "Wikipedia「倭寇」（前期倭寇は朝鮮半島や中国の沿岸で活動した）") },
  { id: "hyochaku", when: (s) => s.st === "gyomin" && s.age >= 15, build: (s) => ev("流れ着いた荷", "嵐のあと、浜に荷箱が流れ着いていました。どこかの船の荷のようです。", [
    { label: "浦の顔役に届け出る", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["顔役に届け出ました。中身は、浦の皆で分けることになりました。あなたの分は、手ぬぐい一本でした。"]; } },
    { label: "こっそり自分のものにする", desc: "財↑ 見つかれば揉める", apply: (st) => { if (R() < 0.3) { adj(st, { en: -4 }); return ["家に持ち帰りましたが、見られていました。"]; } adj(st, { w: 0.8 }); return ["家に持ち帰りました。中身は、上等の布でした。"]; } }
  ]) },
  { id: "gyoba", when: (s) => s.st === "gyomin" && s.sex === "m" && s.age >= 16, build: (s) => ev("漁場の争い", "隣の浦の舟が、こちらの漁場で網を入れています。", [
    { label: "舟を出して追い払う", desc: "縁↑ ケガの危険", apply: (st) => { adj(st, { en: 2 }); addRisk(st, 0.008, "漁場の争いで", "櫂で殴られ、海に落ちました。"); return ["舟を出して追い払いました。"]; } },
    { label: "見なかったことにする", desc: "財↓", apply: (st) => { adj(st, { w: -0.3 }); return ["見なかったことにしました。その日の漁は、少なめでした。"]; } }
  ]) },
  // ---- 京と町 ----
  { id: "ichi2", when: (s) => s.st === "machishu" && s.age >= 15, build: (s) => ev("市の喧嘩", "隣の店の主が、あなたの客を横取りしたと言いがかりをつけてきました。", [
    { label: "言い返す", desc: "縁↓ 財↑", apply: (st) => { adj(st, { en: -2, w: 0.2 }); return ["言い返しました。客は、あなたの店で買っていきました。"]; } },
    { label: "譲る", desc: "縁↑ 財↓", apply: (st) => { adj(st, { en: 2, w: -0.2 }); return ["客を譲りました。隣の主は、少しばつが悪そうでした。"]; } }
  ]) },
  { id: "hokoboko", when: (s) => s.st === "machishu" && s.region === "kyo" && s.age >= 20 && (s.year < 1467 || s.year >= 1500), build: (s) => ev("鉾の費え", "祇園会で町が出す鉾の費えを、町の家々で出し合うことになりました。", [
    { label: "たっぷり出す", desc: "縁↑↑ 財↓", apply: (st) => { adj(st, { en: 5, w: -0.8 * sc(st) }); return ["たっぷり出しました。鉾に、新しい飾り幕がつきました。"]; } },
    { label: "決まった分だけ出す", desc: "何も起きない", apply: (st) => { adj(st, { w: -0.3 }); return ["決まった分だけ出しました。"]; } }
  ], "Wikipedia「祇園祭」（応仁の乱後は町衆の手で再興された）") },
  { id: "kaji", when: (s) => s.region === "kyo" && s.age >= 15 && !["genin", "kuge", "kouzoku", "shugo"].includes(s.st) && !(s.st === "so" && s.flags.nobleMonk), build: (s) => ev("隣の火事", "隣の家から火が出ました。風が、こちらへ吹いています。", [
    { label: "火消しに加わる", desc: "縁↑ 危険", apply: (st) => { adj(st, { en: 3 }); addRisk(st, 0.01, "火事場で", "崩れてきた梁が、思ったより重かったのです。"); return ["町の者と、隣の家を引き倒して火を止めました。"]; } },
    { label: "家財を運び出す", desc: "財を守る", apply: (st) => { adj(st, { en: -1 }); return ["家財を運び出しました。火は、二軒向こうで止まりました。"]; } }
  ]) },
  { id: "seki7", when: (s) => (s.region === "kyo" || s.region === "kinai") && s.age >= 15 && s.year >= 1459 && ["machishu", "bashaku", "hyakusho", "furo", "geino"].includes(s.st), build: (s) => ev("七口の関", "京の入り口の関所で、関銭を払えと言われました。荷が多いので、なかなかの額です。脇の抜け道を知っている者もいます。", [
    { label: "関銭を払う", desc: "財↓", apply: (st) => { adj(st, { w: -0.3 * sc(st) }); return ["関銭を払いました。"]; } },
    { label: "抜け道を通る", desc: "見つかれば荷を取られる", apply: (st) => { if (R() < 0.3) { adj(st, { w: -0.8 * sc(st) }); return ["抜け道で関の者に見つかり、荷を半分取られました。"]; } return ["抜け道を通りました。関の者は、昼寝をしていました。"]; } }
  ], "Wikipedia「日野富子」（長禄3年以降、京都七口に関所が置かれた）") },
  { id: "erizeni", when: (s) => (s.st === "machishu" || s.st === "bashaku") && s.age >= 15, build: (s) => ev("悪銭", "代金として受け取った銭の中に、欠けたものや、明らかに私鋳の悪銭が混じっています。", [
    { label: "黙って受け取る", desc: "財↓ 縁↑", apply: (st) => { adj(st, { w: -0.2, en: 1 }); return ["黙って受け取りました。次に払うとき、混ぜて使うつもりです。"]; } },
    { label: "突き返す", desc: "縁↓", apply: (st) => { adj(st, { en: -1 }); return ["突き返しました。客は文句を言いながら、良い銭を出しなおしました。"]; } }
  ], "Wikipedia「撰銭」（劣悪な銭を嫌って受け取りを拒むこと。しばしば争いの原因になった）") },
  { id: "kenmin", once: true, when: (s) => (tierId(s) === "sakai" || tierId(s) === "hakata") && s.sex === "m" && s.age >= 18 && s.age < 45 && s.year >= 1401 && s.year <= 1549, build: (s) => ev("遣明船", "明へ渡る遣明船に、商人として乗らないかと誘われました。荷が売れれば大もうけ。海は荒れます。", [
    { label: "船に乗る", desc: "財↑↑ 才↑ 海が危ない", apply: (st) => { st.flags.kenmin = 1; addRisk(st, 0.06, "遣明船の海難", "帰りの船は、沖で見えなくなりました。"); adj(st, { w: 4 * sc(st), sai: 5 }); return ["遣明船に乗り、明の港で荷を売りさばきました。帰りの船には、銅銭と生糸と書画を積みました。"]; } },
    { label: "出資だけにする", desc: "財が増えるか減るか", apply: (st) => { st.flags.trade = { amt: 1, ok: "遣明船が戻り、出資が報われました。", ng: "遣明船の荷は、思ったほど売れませんでした。" }; return ["出資だけにしました。"]; } }
  ], "Wikipedia「日明貿易」（1401年から1549年まで19回）／「遣明船」（輸入品は銅銭・織物・生糸・薬材・書画など）") },
  { id: "nanban", once: true, when: (s) => ((s.region === "kyushu" && s.year >= 1550) || (tierId(s) === "sakai" && s.year >= 1561) || (s.region === "kyo" && s.year >= 1560)) && s.age >= 15 && s.st !== "so", build: (s) => ev("南蛮の教え", "南蛮から来た僧が、デウスという神の教えを説いています。聞きに行く人が、少しずつ増えています。", [
    { label: "話を聞きに行く", desc: "才↑ 何かが変わるかも", apply: (st) => { adj(st, { sai: 3 }); if (R() < 0.3) { st.flags.kirishitan = 1; return ["話を聞き、洗礼というものを受けました。新しい名をもらいました。"]; } return ["話を聞きました。分からないことが、たくさんありました。"]; } },
    { label: "行かない", desc: "何も起きない", apply: () => ["行きませんでした。"] }
  ], "Wikipedia「フランシスコ・ザビエル」（1549年、日本に初めてキリスト教を伝えた）／「ガスパル・ヴィレラ」（1560年、将軍足利義輝から京での宣教許可の制札を受けた。のち堺でも布教）") },
  // ---- 馬借 ----
  { id: "bikki", when: (s) => s.st === "bashaku" && s.age >= 16 && ![1428, 1441].includes(s.year), build: (s) => ev("馬借の寄り合い", "馬借仲間が集まり、「また土倉に押しかけて、借りの証文を破ろう」と息巻いています。", [
    { label: "加わる", desc: "借りが消えるかも 危険", apply: (st) => { st.flags.ikki = (st.flags.ikki || 0) + 1; addRisk(st, 0.02, "土一揆の騒ぎで", "土倉の雇った侍は、思ったより多かったのです。"); if (R() < 0.5) { const had = tokusei(st); return ["土倉に押しかけ、証文を破りました。" + (had ? "あなたの借りも、消えました。" : "")]; } return ["土倉に押しかけましたが、侍に追い散らされました。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。馬を休ませる日にしました。"] }
  ], "Wikipedia「馬借」（土一揆の先鋒を務めた）") },
  { id: "ayashi", when: (s) => s.st === "bashaku" && s.age >= 16, build: (s) => ev("怪しい荷", "見知らぬ男が、中身を言わずに荷を運んでくれと言っています。駄賃は、いつもの三倍です。", [
    { label: "運ぶ", desc: "財↑↑ 危険かも", apply: (st) => { if (R() < 0.3) { adj(st, { en: -3 }); addRisk(st, 0.03, "怪しい荷の始末で", "荷を探している者たちに、追いつかれました。"); return ["運びました。途中で、荷を探している侍たちとすれ違いました。"]; } adj(st, { w: 1 }); return ["運びました。中身は、知らないままです。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ]) },
  // ---- 武家 ----
  { id: "sakaime", when: (s) => s.st === "kokujin" && !s.flags.rodo && s.sex === "m" && s.age >= 20, build: (s) => ev("境目の争い", "隣の国人が、境目の田に勝手に杭を打ちました。家臣たちは、すぐにも兵を出せと言っています。", [
    { label: "兵を出す", desc: "財↑かも 討たれる危険", apply: (st) => { addRisk(st, 0.025, "境目の争いで", "杭一本のための戦いでした。"); if (R() < 0.5) { adj(st, { w: 1.5 * sc(st), en: 2 }); return ["兵を出し、杭を抜いて、向こうの田まで刈り取りました。"]; } adj(st, { en: -2 }); return ["兵を出しましたが、向こうも兵を出していました。痛み分けです。"]; } },
    { label: "守護に訴え出る", desc: "時間がかかる 縁しだい", apply: (st) => { if (R() < 0.3 + st.en / 200) { adj(st, { en: 2 }); return ["守護に訴え、杭は抜かれました。"]; } adj(st, { w: -0.5 * sc(st) }); return ["守護に訴えましたが、礼銭だけ取られて、沙汰はありませんでした。"]; } },
    { label: "譲る", desc: "縁↓", apply: (st) => { adj(st, { en: -3 }); return ["譲りました。家臣たちは、口には出さずに不満そうでした。"]; } }
  ]) },
  { id: "negaeri", when: (s) => isBuke(s) && !s.flags.rodo && s.sex === "m" && s.age >= 20 && s.year >= 1467, build: (s) => ev("誘いの書状", "敵方から、ひそかに書状が届きました。こちらにつけば、所領を倍にするそうです。", [
    { label: "寝返る", desc: "財↑ 縁↓ 危険", apply: (st) => { st.flags.negaeri = 1; if (R() < 0.6) { adj(st, { w: 3 * sc(st), en: -4 }); return ["寝返りました。所領は増えました。倍ではありませんでしたが。"]; } addRisk(st, 0.2, "寝返りが露見して", "書状は、出した相手より先に、主家の手に渡っていました。"); return ["寝返ろうとしましたが、事が漏れました。"]; } },
    { label: "主家に書状を差し出す", desc: "縁↑", apply: (st) => { adj(st, { en: 4 }); return ["書状を主家に差し出しました。主家は、あなたの忠義を褒めました。次の戦で、いちばん危ない持ち場をくれました。"]; } },
    { label: "握りつぶす", desc: "何も起きない", apply: () => ["書状を燃やしました。どちらにも、何も言いませんでした。"] }
  ]) },
  { id: "kishomon", when: (s) => isBuke(s) && !s.flags.rodo && s.sex === "m" && s.age >= 18, build: (s) => ev("起請文", "近隣の国人たちが、互いに助け合う約束を結ぼうとしています。熊野の牛王宝印の裏に、誓いを書くそうです。", [
    { label: "名を連ねる", desc: "縁↑↑", apply: (st) => { st.flags.kishomon = 1; adj(st, { en: 5 }); return ["起請文に名を連ねました。熊野の牛王に誓った約束を破ると、熊野のカラスが三羽死ぬそうです。死ぬのはカラスなので、気は楽です。"]; } },
    { label: "加わらない", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["加わりませんでした。"]; } }
  ], "Wikipedia「起請文」（鎌倉後期から牛王宝印の裏に書くのが通例。熊野の牛王に書いた約束を破ると、熊野の神使のカラスが3羽死ぬ）") },
  { id: "hitojichi", once: true, when: (s) => s.st === "kokujin" && !s.flags.rodo && s.sex === "m" && s.year >= 1480 && s.children.some(c => c.alive && !c.out && s.year - c.y >= 6 && s.year - c.y <= 14), build: (s) => ev("人質", "主家から、忠義の証に子をひとり差し出せと言ってきました。", [
    { label: "子を差し出す", desc: "縁↑↑", apply: (st) => { const c = st.children.find(c => c.alive && !c.out && st.year - c.y >= 6 && st.year - c.y <= 14); if (c) { c.out = 1; c.hitojichi = 1; } adj(st, { en: 6 }); return ["子を主家に差し出しました。主家の城で、ほかの家の人質の子たちと一緒に暮らすそうです。"]; } },
    { label: "断る", desc: "主家ににらまれる", apply: (st) => { adj(st, { en: -8 }); return ["断りました。主家からの書状が、来なくなりました。"]; } }
  ]) },
  { id: "youchi", when: (s) => (s.st === "kokujin" || s.st === "ashigaru") && s.sex === "m" && s.age >= 16 && s.age < 50 && s.year >= 1460, build: (s) => ev("夜討ち", "今夜、敵の陣に夜討ちをかけるそうです。加わる者を募っています。", [
    { label: "加わる", desc: "財↑ 縁↑ 危険", apply: (st) => { addRisk(st, 0.03, "夜討ちで討たれて", "暗がりでは、敵も味方も同じ顔でした。"); adj(st, { en: 3, w: 0.5 * sc(st) }); return ["夜討ちに加わりました。"]; } },
    { label: "見張りに回る", desc: "何も起きない", apply: () => ["見張りに回りました。"] }
  ]) },
  { id: "teppo", once: true, when: (s) => isBuke(s) && s.sex === "m" && s.age >= 15 && s.year >= 1555, build: (s) => ev("鉄砲", "鉄砲というものを撃ってみないかと言われました。大きな音がして、遠くの的が割れるそうです。", [
    { label: "撃ってみる", desc: "才↑ 縁↑", apply: (st) => { adj(st, { sai: 3, en: 2 }); if (R() < 0.1) { adj(st, { hp: -8 }); return ["撃ってみました。火薬の量を間違え、顔をやけどしました。"]; } return ["撃ってみました。耳がしばらく聞こえませんでした。的は、無事でした。"]; } },
    { label: "弓でいい", desc: "何も起きない", apply: () => ["弓でいいと言いました。弓は、雨の日でも引けます。"] }
  ], "Wikipedia「鉄砲伝来」") },
  { id: "kenkoku", when: (s) => s.st === "shugo" && s.sex === "m" && s.age >= 20 && !s.flags.sengoku && tierId(s) !== "shugodai", build: (s) => ev("守護代の書状", "領国の守護代から書状が届きました。国人たちが年貢を出し渋っているので、京から下ってきてほしいそうです。", [
    { label: "領国へ下る", desc: "財↑ 縁↓（京で）", apply: (st) => { adj(st, { w: 2 * sc(st), en: -2 }); st.region = st.birthRegion === "kyo" ? pick(["saigoku", "togoku", "hokuriku"]) : st.birthRegion; return ["領国へ下りました。国人たちは、あなたの顔を初めて見たような顔をしていました。"]; } },
    { label: "守護代に任せる", desc: "楽 下剋上の芽が育つかも", apply: (st) => { st.flags.makase = (st.flags.makase || 0) + 1; return ["守護代に任せると返事をしました。"]; } }
  ], "Wikipedia「守護大名」（有力守護は在京し、領国には守護代を置いた）") },
  { id: "saiban", when: (s) => (s.flags.sengoku || (s.st === "shugo" && s.flags.katoku)) && s.sex === "m" && s.age >= 20, build: (s) => ev("家臣の喧嘩", "家臣どうしが喧嘩をし、一人が斬られました。斬った側の家臣は、相手が先に抜いたと言っています。", [
    { label: "掟どおり、両方を罰する", desc: "縁↓ 家中が締まる", apply: (st) => { adj(st, { en: -2 }); return ["喧嘩はどちらも罰するという掟どおりに裁きました。家臣たちは、黙って聞いていました。"]; } },
    { label: "言い分を聞いて裁く", desc: "縁↑ 揉めるかも", apply: (st) => { if (R() < 0.5) { adj(st, { en: 3 }); return ["双方の言い分を聞いて裁きました。家臣たちは納得したようです。"]; } adj(st, { en: -4 }); return ["言い分を聞いて裁きましたが、負けた側の一族が、館に出てこなくなりました。"]; } }
  ], "Wikipedia「分国法」（戦国大名が領国支配のために定めた法）") },
  { id: "renga", when: (s) => ((isBuke(s) && !s.flags.rodo) || isNoble(s)) && s.age >= 18, build: (s) => ev("連歌の座", "連歌の会で、あなたが句を付ける番が回ってきました。前の句は、ひどく難しい題です。", [
    { label: "思い切って付ける", desc: "才しだい", apply: (st) => { if (st.sai >= 45) { adj(st, { en: 4, sai: 1 }); return ["付けた句に、宗匠がうなずきました。"]; } adj(st, { en: -1, sai: 1 }); return ["付けた句で、座がしんとしました。宗匠が、さらりと次の句でつないでくれました。"]; } },
    { label: "宗匠に譲る", desc: "縁→", apply: () => ["宗匠に譲りました。百韻のうち、あなたの句は三つでした。"] }
  ], "Wikipedia「連歌」（室町時代が最盛期。宗祇・心敬らの連歌師が出現した）") },
  { id: "karamono", when: (s) => ((isBuke(s) && !s.flags.rodo) || isNoble(s) || ["doso", "sakai", "hakata"].includes(tierId(s))) && s.age >= 20 && s.wealth >= 5 * sc(s), build: (s) => ev("唐物の目利き", "商人が、明から渡った名物の茶碗だという品を持ってきました。値は張りますが、本物なら家の宝になります。", [
    { label: "買う", desc: "財↓↓ 本物なら縁↑↑", apply: (st) => { adj(st, { w: -3 * sc(st) }); if (R() < 0.5 + st.sai / 200) { adj(st, { en: 6 }); st.flags.karamono = 1; return ["買いました。茶会で披露すると、客がどよめきました。"]; } adj(st, { en: -2 }); return ["買いました。茶会で披露すると、客のひとりが「これは近ごろの焼き物ですな」と言いました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ], "Wikipedia「茶の湯」（唐物を大金で集めて茶会を催す唐物数寄が流行した）") },
  { id: "sarugakuyobi", when: (s) => s.st === "shugo" && s.age >= 20 && s.sex === "m", build: (s) => ev("猿楽の招き", "屋敷に猿楽の一座を招いて、客をもてなそうという話が出ています。", [
    { label: "招く", desc: "縁↑↑ 財↓↓", apply: (st) => { adj(st, { en: 6, w: -2 * sc(st) }); return ["猿楽の一座を招きました。客たちは、舞台より、誰が招かれたかの話をしていました。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。"] }
  ], "Wikipedia「観阿弥」（将軍はじめ有力武家・公家の愛顧を得た）") },
  // ---- 公家 ----
  { id: "saisoku", when: (s) => s.st === "kuge" && s.sex === "m" && s.age >= 20, build: (s) => ev("家領の年貢", "家領の荘園から、何年も年貢が届いていません。押さえている国人に、どう掛け合いますか。", [
    { label: "自ら家領に下って掛け合う", desc: "財↑かも 道中が危ない", apply: (st) => { addRisk(st, 0.015, "家領へ下る道中で", "関所の先で、待ち伏せに遭いました。"); if (R() < 0.5) { adj(st, { w: 3 * sc(st) }); return ["家領に下って掛け合い、年貢の一部を取り戻しました。"]; } return ["家領に下りましたが、国人は会ってもくれませんでした。"]; } },
    { label: "幕府に訴え出る", desc: "礼銭がかかる", apply: (st) => { adj(st, { w: -0.5 * sc(st) }); if (R() < 0.3) { adj(st, { w: 2 * sc(st) }); return ["幕府から返すようにという命令が出て、年貢が少し届きました。"]; } return ["幕府の命令は出ましたが、年貢は届きませんでした。命令の紙だけが増えました。"]; } },
    { label: "あきらめる", desc: "何も起きない", apply: () => ["あきらめました。家領の名前だけが、帳面に残っています。"] }
  ]) },
  { id: "koushaku", when: (s) => s.st === "kuge" && s.sex === "m" && s.age >= 25 && s.sai >= 30, build: (s) => ev("講釈の招き", "地方の大名から、『源氏物語』の講釈に来てほしいという招きがありました。礼はたっぷりはずむそうです。", [
    { label: "下っていく", desc: "財↑↑ 縁↑ 道中が危ない", apply: (st) => { adj(st, { w: 4 * sc(st), en: 2 }); addRisk(st, 0.01, "地方へ下る道中で", "峠に、山賊がいました。"); return ["下っていって講釈しました。大名は熱心に聞き、家臣たちは熱心に居眠りしていました。"]; } },
    { label: "京を離れない", desc: "何も起きない", apply: () => ["京を離れないことにしました。"] }
  ], "Wikipedia「三条西実隆」（周防の大内義隆や駿河の今川氏親とも親交が深かった）") },
  { id: "denju", once: true, when: (s) => s.st === "kuge" && s.sex === "m" && s.age >= 25 && s.sai >= 55 && s.year >= 1475, build: (s) => ev("古今伝授", "『古今和歌集』の読み方と解釈を、秘伝として授けてもよいという話が来ました。授かれば、歌の家の格が上がります。", [
    { label: "授かる", desc: "才↑↑ 縁↑↑ 財↓", apply: (st) => { st.flags.kokin = 1; adj(st, { sai: 6, en: 8, w: -1 * sc(st) }); return ["古今伝授を授かりました。連歌師の宗祇も、東常縁から授かったといいます。"]; } },
    { label: "辞退する", desc: "何も起きない", apply: () => ["辞退しました。秘伝は、秘伝のままです。"] }
  ], "Wikipedia「古今伝授」（1471年、東常縁が宗祇に伝授。宗祇は三条西実隆と肖柏に伝えた）") },
  { id: "nikkikashi", when: (s) => s.st === "kuge" && s.sex === "m" && s.age >= 30, build: (s) => ev("日記を借りたい", "ほかの家の公家が、儀式の先例を調べたいので、あなたの家の日記を貸してほしいと言ってきました。", [
    { label: "貸す", desc: "縁↑ 返ってこないかも", apply: (st) => { adj(st, { en: 3 }); return ["貸しました。三年後に、写しを取ったという礼状と一緒に戻ってきました。"]; } },
    { label: "家の秘事だと断る", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["断りました。先例は、家の財産です。"]; } }
  ]) },
  // ---- 僧 ----
  { id: "kitou", when: (s) => s.st === "so" && !s.flags.shido, build: (s) => ev("病床の祈祷", "長者の家の主が重い病で、祈祷を頼まれました。", [
    { label: "引き受ける", desc: "財↑ 縁↑ 治らなければ…", apply: (st) => { if (R() < 0.5) { adj(st, { w: 1, en: 3 }); return ["祈祷しました。主は持ち直し、たっぷり布施をもらいました。"]; } adj(st, { en: -2 }); return ["祈祷しましたが、主は亡くなりました。葬式の読経も頼まれました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ]) },
  { id: "deshi", once: true, when: (s) => s.st === "so" && s.age >= 30, build: (s) => ev("弟子入りの願い", "村の子が、弟子にしてほしいと寺に来ました。", [
    { label: "弟子にする", desc: "縁↑ 徳↑", apply: (st) => { adj(st, { en: 2, toku: 2 }); return ["弟子にしました。朝の掃除が、少し楽になりました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ]) },
  { id: "sake", when: (s) => s.st === "so", build: (s) => ev("法会のあとの宴", "法会のあと、檀那が酒を出してきました。", [
    { label: "飲む", desc: "縁↑ 徳↓", apply: (st) => { adj(st, { en: 2, toku: -2 }); return ["飲みました。戒めのことは、明日考えることにしました。"]; } },
    { label: "断る", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["断りました。"]; } }
  ]) },
  { id: "koan", when: (s) => s.st === "so" && s.flags.sect === "zen" && s.age >= 18, build: (s) => ev("公案", "師から公案を与えられました。「犬にも仏性はあるか」と問われた趙州和尚が「無」と答えた、その「無」とは何か、という問いです（趙州狗子）。", [
    { label: "何日も坐って考える", desc: "徳↑ 才↑ 体↓", apply: (st) => { adj(st, { toku: 3, sai: 2, hp: -2 }); return ["何日も坐りました。答えたら、師に棒で打たれました。正解だったのかどうかは、分かりません。"]; } },
    { label: "兄弟子に答えを聞く", desc: "縁↑ 徳↓", apply: (st) => { adj(st, { en: 1, toku: -1 }); return ["兄弟子に答えを聞きました。兄弟子も、知りませんでした。"]; } }
  ], "Wikipedia「狗子仏性」（『無門関』第1則「趙州狗子」）") },
  { id: "jinso", when: (s) => s.st === "so" && s.sex === "m" && s.age >= 20 && s.year >= 1350 && s.flags.sect === "ji", build: (s) => ev("陣僧の頼み", "出陣する武士から、陣僧としてついてきてほしいと頼まれました。討ち死にした者の最期を見届け、弔う役です。", [
    { label: "引き受ける", desc: "徳↑ 縁↑ 危険", apply: (st) => { adj(st, { toku: 3, en: 3 }); addRisk(st, 0.015, "陣僧として戦場で", "念仏を唱える僧も、矢は避けてくれませんでした。"); return ["陣僧として戦について行きました。帰りの道で、名も知らない者の名を何人も唱えました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ], "Wikipedia「同朋衆」（鎌倉時代末期から、合戦に同行する陣僧の中に時衆の僧が多かった）") },
  { id: "ama", once: true, when: (s) => s.st === "so" && s.sex === "f", build: (s) => ev("尼の暮らし", "尼寺の暮らしにも慣れました。村の女たちが、相談事を持ってくるようになりました。", [
    { label: "親身に聞く", desc: "縁↑ 徳↑", apply: (st) => { adj(st, { en: 3, toku: 2 }); return ["親身に聞きました。答えは出ませんでしたが、皆少し軽い顔で帰っていきました。"]; } },
    { label: "経に専念する", desc: "徳↑↑", apply: (st) => { adj(st, { toku: 4 }); return ["経に専念しました。"]; } }
  ]) },
  { id: "gouso", when: (s) => s.st === "so" && s.sex === "m" && (s.region === "kinai" || s.region === "kyo") && !s.flags.shido && !s.flags.nobleMonk && s.flags.sect === "mitsu", build: (s) => ev("強訴", "延暦寺の大衆が、神輿を担いで京へ押しかけるそうです。あなたにも加われという声がかかっています。", [
    { label: "加わる", desc: "縁↑ 徳↓ 危険", apply: (st) => { adj(st, { en: 3, toku: -2 }); addRisk(st, 0.02, "強訴の乱闘", "神輿を守る側と、止める側がぶつかりました。"); return ["神輿を担いで京へ押しかけました。"]; } },
    { label: "加わらない", desc: "縁↓", apply: (st) => { adj(st, { en: -1 }); return ["加わりませんでした。"]; } }
  ], "Wikipedia「文安の麹騒動」（1444年、延暦寺が京都に向けて強訴を行い、幕府が屈した）") },
  // ---- 下人 ----
  { id: "kusu", when: (s) => s.st === "genin" && (s.hp < 55 || yearTags(s).has("famine")), build: (s) => ev("台所の米", "ひもじくて眠れません。台所には、主人の家の米があります。", [
    { label: "少しくすねる", desc: "体↑ 見つかれば…", apply: (st) => { adj(st, { hp: 4 }); return ["ひとつかみ、くすねました。"]; } },
    { label: "我慢する", desc: "体↓", apply: (st) => { adj(st, { hp: -2 }); return ["我慢しました。"]; } }
  ]) },
  { id: "tsukai", when: (s) => s.st === "genin" && s.age >= 12 && s.age < 55, build: (s) => ev("遠い使い", "主人から、遠くの村まで書状を届ける使いを言いつけられました。", [
    { label: "急いで行く", desc: "体↓ 縁↑", apply: (st) => { adj(st, { hp: -2, en: 1 }); return ["急いで行って、急いで帰ってきました。"]; } },
    { label: "道草を食う", desc: "体↑ 縁↓", apply: (st) => { adj(st, { hp: 2, en: -1 }); return ["途中の川で、足を冷やして休みました。帰りが遅いと叱られました。"]; } }
  ]) },
  { id: "hoshi", once: true, when: (s) => s.st === "genin" && s.age >= 40, build: (s) => ev("解き放ちの願い", "長年仕えてきました。主人に、解き放ってほしいと願い出ることもできます。", [
    { label: "願い出る", desc: "縁しだい", apply: (st) => { if (R() < 0.2 + st.en / 150) { st.st = "hyakusho"; st.wealth = 0; return ["主人は、しばらく考えてから、うなずきました。小さな田を、ひとつ請け作りさせてもらうことになりました。"]; } adj(st, { en: -3 }); return ["主人は、聞かなかったことにしました。"]; } },
    { label: "言わずにおく", desc: "何も起きない", apply: () => ["言わずにおきました。"] }
  ]) },
  { id: "gkassen", when: (s) => s.st === "genin" && s.sex === "m" && geninMaster(s) === "jizamurai" && s.age >= 16 && s.age < 50, build: (s) => ev("主人の戦", "主人が戦に出ます。あなたも、槍を持ってついて来いと言われました。", [
    { label: "ついて行き、前に出る", desc: "働きしだいで取り立てられるかも 危険", apply: (st) => { addRisk(st, 0.05, "主人の戦で", "主人の盾になりました。"); if (R() < 0.15) { st.st = "kokujin"; becomeRodo(st); return ["乱戦のなかで、主人の命を救いました。下人の取った首は手柄になりませんが、主人はこの働きを買って、あなたを若党に取り立てました。"]; } return ["前に出ました。生きて帰れただけで、十分でした。"]; } },
    { label: "荷を担いで後ろにつく", desc: "危険は少なめ", apply: (st) => { addRisk(st, 0.015, "主人の戦で", "後ろにも、矢は来ました。"); return ["荷を担いで、後ろについて行きました。"]; } }
  ], "Wikipedia「下人」（合戦にも駆り出された。下人・所従は武士身分でないため、戦場で首を取っても手柄にはならなかった）") },
  // ---- 流れ者・足軽 ----
  { id: "ashisasoi", once: true, when: (s) => (s.st === "furo" || (s.st === "hyakusho" && ["poor", "sakunin"].includes(tierId(s)))) && s.sex === "m" && s.age >= 16 && s.age < 40 && s.year >= 1467, build: (s) => ev("足軽の誘い", "足軽を集めている男が来ました。戦に出れば、米がもらえて、取った物は自分のものだそうです。", [
    { label: "足軽になる", desc: "稼ぎも死も近い", apply: (st) => { becomeAshigaru(st); return ["足軽になりました。槍を一本、渡されました。鎧は、ありませんでした。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ], "Wikipedia「足軽」") },
  { id: "hitotori", when: (s) => s.st === "ashigaru" && s.age >= 16, build: (s) => ev("乱妨取り", "戦が終わり、負けた側の村に、足軽たちがなだれ込んでいきます。人を捕まえて売る者もいます。", [
    { label: "物を奪う", desc: "財↑ 徳↓", apply: (st) => { adj(st, { w: 0.8, toku: -3 }); return ["鍋と着物と米を奪いました。"]; } },
    { label: "人を捕まえて売る", desc: "財↑↑ 徳↓↓↓", apply: (st) => { adj(st, { w: 2, toku: -10 }); st.flags.hitotori = 1; return ["逃げ遅れた女と子を捕まえ、人買いに売りました。"]; } },
    { label: "何もしない", desc: "徳↑ 仲間から浮く", apply: (st) => { adj(st, { toku: 3, en: -2 }); return ["何もしませんでした。仲間からは、変わり者だと言われました。"]; } }
  ], "Wikipedia「乱妨取り」（戦いの後で兵士が人や物を掠奪した。人身売買目的の誘拐は「人取り」と呼ばれた）") },
  { id: "yatoi", when: (s) => s.st === "ashigaru" && s.age >= 16, build: (s) => ev("雇い主", "敵方の足軽大将が、こちらより多くの米を出すと誘っています。", [
    { label: "向こうに移る", desc: "財↑", apply: (st) => { adj(st, { w: 0.6, en: -2 }); return ["向こうに移りました。昨日の仲間と、今日は向かい合っています。"]; } },
    { label: "今の陣に残る", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["今の陣に残りました。"]; } }
  ]) },
  // ---- 河原者・芸能民 ----
  { id: "niwa", when: (s) => s.st === "geino" && gkind(s) === "kawara" && s.sex === "m" && s.plan && s.plan.eff.niwa && s.age >= 16, build: (s) => ev("石の置き方", "庭づくりの手伝いで、石を運んでいます。親方の置こうとしている石の向きが、あなたには少し違って見えます。", [
    { label: "口を出す", desc: "才しだい", apply: (st) => { if (st.sai >= 40) { adj(st, { en: 4, sai: 2 }); st.flags.niwashi = 1; return ["口を出しました。親方は黙って石を回し、うなずきました。次から、石の置き場所を聞かれるようになりました。"]; } adj(st, { en: -2 }); return ["口を出しました。親方に怒鳴られました。"]; } },
    { label: "黙って運ぶ", desc: "体↓", apply: (st) => { adj(st, { hp: -1 }); return ["黙って運びました。"]; } }
  ], "Wikipedia「善阿弥」（河原者出身の庭師。足利義政に重用された）／「河原者」（京都の中世以降の石庭の多くは河原者の作）") },
  { id: "kanjinsaru", when: (s) => s.st === "geino" && gkind(s) === "sarugaku" && s.sex === "m" && s.age >= 14, build: (s) => ev("勧進猿楽", "寺の修理のための勧進猿楽で、舞台に立つ役が回ってきました。", [
    { label: "舞台に立つ", desc: "才しだい", apply: (st) => { if (st.sai >= 40) { adj(st, { en: 4, w: 0.6 }); return ["舞いました。見物の中に、身なりのいい武家の姿がありました。"]; } adj(st, { en: -1 }); return ["舞いました。見物は、狂言のほうで笑っていました。"]; } },
    { label: "裏方に回る", desc: "何も起きない", apply: () => ["裏方に回りました。面を磨く手つきだけは、誰にも負けません。"] }
  ]) },
  { id: "meshi", once: true, when: (s) => s.st === "geino" && ["sarugaku", "kawara"].includes(gkind(s)) && s.sex === "m" && s.sai >= 50 && s.age >= 18, build: (s) => ev("貴人のお召し", "あなたの芸（腕）を、将軍家の者が見たいと言っているそうです。", [
    { label: "参上する", desc: "縁↑↑ 運しだい", apply: (st) => { if (R() < 0.5) { st.flags.doboshu = 1; st.nm.kana = st.nm.kana && /阿弥$/.test(st.nm.kana) ? st.nm.kana : pick(NM.ami) + "阿弥"; adj(st, { en: 10, w: 3 }); return ["参上しました。気に入られ、阿弥号を名乗って将軍の近くに仕えることになりました。河原から、御所の庭までの道のりです。"]; } adj(st, { en: 2 }); return ["参上しました。お褒めの言葉と、銭をいただきました。それきりでした。"]; } },
    { label: "辞退する", desc: "何も起きない", apply: () => ["辞退しました。"] }
  ], "Wikipedia「同朋衆」（将軍の近くで雑務や芸能にあたった人々。阿弥号を名乗った）／「善阿弥」") },
  { id: "manzai", when: (s) => s.st === "geino" && gkind(s) === "shomonji" && s.age >= 12, build: (s) => ev("正月の門付け", "正月です。どの家から回りますか。", [
    { label: "武家屋敷を回る", desc: "財↑ 追い払われるかも", apply: (st) => { if (R() < 0.6) { adj(st, { w: 0.6 }); return ["武家屋敷を回り、千秋万歳を舞いました。米と銭をもらいました。"]; } return ["武家屋敷を回りましたが、門番に追い払われました。"]; } },
    { label: "町の家々を回る", desc: "財↑", apply: (st) => { adj(st, { w: 0.3, en: 1 }); return ["町の家々を回りました。子どもたちが、後ろをついてきました。"]; } }
  ], "Wikipedia「声聞師」") },
  { id: "miuke", once: true, when: (s) => s.st === "geino" && gkind(s) === "yujo" && s.sex === "f" && !s.married && s.age >= 18 && s.age < 35, build: (s) => ev("身請けの話", "なじみの客の町衆が、あなたを請け出して妻にしたいと言っています。", [
    { label: "受ける", desc: "町衆の妻になる", apply: (st) => { st.st = "machishu"; st.married = true; st.spouseAlive = true; st.marriages++; st.spouse = { nm: adultNm("machishu", "m", st.year - 30, "kyo", {}) }; (st.spouses = st.spouses || []).push(spouseName(st)); st.flags.marryAge = st.age; return ["請け出され、町衆の妻になりました。相手は「" + spouseName(st) + "」。近所の目は、しばらく冷たいままでした。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。客の言葉を、信じきれませんでした。"] }
  ]) },
  { id: "kscout", once: true, when: (s) => s.sex === "f" && ["hyakusho", "gyomin", "machishu"].includes(s.st) && s.age >= 13 && s.age <= 22 && !s.married && s.wealth < 1, build: (s) => ev("遊女屋の女", "京の遊女屋の女が、あなたに目をつけたようです。「うちに来れば、毎日白い飯が食べられる」と言います。", [
    { label: "ついて行く", desc: "遊女になる。戻るのは難しい", apply: (st) => { st.st = "geino"; st.flags.geinoKind = "yujo"; st.region = "kyo"; st.wealth = 0; adj(st, { en: -3 }); return ["ついて行きました。白い飯は、本当に出ました。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ]) },
  // ---- 全般 ----
  { id: "koibumi", when: (s) => !s.married && s.age >= 14 && s.age < 30 && s.st !== "so" && s.st !== "genin", build: (s) => ev("文", s.sex === "m" ? "祭りで見かけた相手から、文が届きました。小歌の一節が、書いてあります。" : "祭りで見かけた男から、文が届きました。小歌の一節が、書いてあります。", [
    { label: "返事を書く", desc: "縁↑ 結婚↑", apply: (st) => { adj(st, { en: 2 }); st.flags.wantMarry = 1; return ["返事を書きました。「一期は夢よ」で始まる小歌を、そのまま書き写しました。"]; } },
    { label: "返さない", desc: "何も起きない", apply: () => ["返しませんでした。"] }
  ], "Wikipedia「閑吟集」（1518年成立の小歌の歌謡集）") },
  { id: "teikin", when: (s) => s.age >= 8 && s.age < 15 && s.year >= 1450 && (isBuke(s) || isNoble(s) || ["doso", "otona", "sakai", "hakata"].includes(tierId(s))), build: (s) => ev("手習い", "寺で『庭訓往来』を写して手習いをしています。正月から十二月までの手紙のやりとりで、世の中の物の名を覚える本です。", [
    { label: "真面目に写す", desc: "才↑↑", apply: (st) => { adj(st, { sai: 4 }); return ["真面目に写しました。武具の名と、薬の名と、魚の名を覚えました。"]; } },
    { label: "抜け出して遊ぶ", desc: "体↑", apply: (st) => { adj(st, { hp: 2 }); return ["抜け出して川で遊びました。和尚は、知っていて黙っていました。"]; } }
  ], "Wikipedia「庭訓往来」（南北朝時代末期から室町時代前期の成立。往来物の初級教科書）") },
  { id: "jizo", when: (s) => s.age >= 20 && s.children.some(c => !c.alive) && s.st !== "so", build: (s) => ev("子の供養", "亡くした子のことを、ときどき思い出します。村はずれの地蔵に、何か供えようかと思っています。", [
    { label: "地蔵に供え物をする", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 3, w: -0.2 }); return ["地蔵の前に、団子を供えました。地蔵は、子どもを守ってくれるそうです。"]; } },
    { label: "思い出さないようにする", desc: "体↑", apply: (st) => { adj(st, { hp: 1 }); return ["思い出さないようにしました。うまくいきませんでした。"]; } }
  ]) }
];

/* ---------------- 追加の毎年の出来事 ---------------- */
EVENTS.push(
  { p: 0.04, when: (s) => isBuke(s) && s.sex === "m" && s.age >= 15 && s.year >= 1555, src: "Wikipedia「鉄砲伝来」", fx: (s) => log(s, s.flags.teppo ? "鉄砲の稽古をしました。雨の日は、火縄が湿って使えません。" : "近ごろの戦では、鉄砲を持った足軽が前に並ぶそうです。名乗りを上げる暇は、なくなりました。", "n") },
  { p: 0.03, when: (s) => (s.st === "machishu" || s.st === "bashaku") && s.year >= 1567 && s.age >= 15, src: "Wikipedia「楽市・楽座」（1549年の石寺新市が初見。1566年の今川氏真の富士大宮楽市、1567年の織田信長の美濃加納の楽市など、後北条氏・今川氏・織田氏も楽市令を出した）", fx: (s) => log(s, "座に入っていなくても商いのできる市が、あちこちの城下にできているそうです。座の商人は、苦い顔をしています。", "n") },
  { p: 0.03, when: (s) => s.age >= 10 && s.year >= 1518 && (s.region === "kyo" || s.region === "kinai"), src: "Wikipedia「閑吟集」（「なにせうぞ くすんで 一期は夢よ ただ狂へ」）", fx: (s) => log(s, "誰かが、「一期は夢よ、ただ狂へ」と小歌を口ずさみながら通っていきました。", "n") },
  { p: 0.03, when: (s) => s.st === "hyakusho" && s.age >= 12, fx: (s) => { adj(s, { w: -0.1 }); log(s, "村の鍛冶屋に、鍬の刃を打ち直してもらいました。", "n"); } },
  { p: 0.03, when: (s) => s.st === "hyakusho" && (s.flags.otona || tierId(s) === "otona") && s.sex === "m" && s.age >= 45, src: "Wikipedia「宮座」（乙名の中の総責任者を一臈といい、一臈が祭事の神主を務めることもあった）", fx: (s) => { adj(s, { en: 2, toku: 1 }); log(s, "祭りの座のいちばん上の年寄り（一臈）として、今年の祭りの神主役を務めました。", "good"); } },
  { p: 0.03, when: (s) => isRural(s) && ["togoku", "ou", "hokuriku"].includes(s.region) && s.st !== "gyomin", fx: (s) => { adj(s, { w: -0.4 * sc(s) }); log(s, "夏になっても寒く、稲の穂が出そろいませんでした。", "bad"); } },
  { p: 0.025, when: (s) => s.st === "hyakusho" && s.age >= 15 && !s.flags.ox, fx: (s) => log(s, "名主の家から牛を借りて、田を起こしました。礼に、三日ぶん名主の田を手伝いました。", "n") },
  { p: 0.03, when: (s) => s.st === "gyomin" && s.age >= 12, fx: (s) => { adj(s, { w: 0.3 }); log(s, pick(["鯛がよく獲れました。京へ運ぶ商人に売りました。", "干した魚を、山の村の人が米と替えに来ました。"]), "good"); } },
  { p: 0.03, when: (s) => s.st === "kuge" && s.sex === "m" && s.age >= 20 && s.year >= 1467, fx: (s) => log(s, "内裏の塀の修理の費えを、武家に頼みに行く使いを務めました。返事は、「考えておく」でした。", "n") },
  { p: 0.03, when: (s) => isNoble(s) && s.age >= 20, fx: (s) => { adj(s, { w: 0.4 * sc(s) }); log(s, "地方の大名から、年始の礼に太刀と馬代の銭が届きました。今年の台所は、これで回ります。", "good"); } },
  { p: 0.03, when: (s) => isBuke(s) && !s.flags.rodo && s.sex === "m" && s.age >= 18, fx: (s) => { adj(s, { hp: 1, en: 1 }); log(s, "鷹狩に出ました。獲物より、供の者の数のほうが多い一日でした。", "n") ; } },
  { p: 0.03, when: (s) => s.st === "shugo" && s.region === "kyo" && s.sex === "m" && s.age >= 20 && !s.flags.sengoku, fx: (s) => log(s, "幕府の会議に出ました。管領の顔色を見て、うなずく役でした。", "n") },
  { p: 0.04, when: (s) => s.st === "so" && s.flags.sect === "ikko", src: "Wikipedia「蓮如」（『御文』）", fx: (s) => { adj(s, { en: 1, toku: 1 }); log(s, (s.year >= 1471 ? "道場に門徒が集まり、御文を読み上げました。字の読めない者のほうが、よく覚えています。" : "道場に門徒が集まり、皆で念仏を唱えました。") + gainRp(s, 2), "n"); } },
  { p: 0.04, when: (s) => s.st === "so" && s.flags.sect === "hokke", src: "Wikipedia「天文法華の乱」（日蓮宗の信仰が京の町衆に浸透した）", fx: (s) => log(s, "辻に立って題目を唱え、ほかの宗旨を論破しました。論破された側は、たいてい二度と来ません。" + gainRp(s, 2), "n") },
  { p: 0.04, when: (s) => s.st === "so" && s.age >= 20 && s.flags.sect !== "zen", fx: (s) => { adj(s, { w: 0.3 }); log(s, "檀那の家の葬式で、引導を渡しました。", "n"); } },
  { p: 0.02, when: (s) => s.age >= 10 && s.region !== "kyo", fx: (s) => log(s, "大雨で道が崩れ、しばらく市に行けませんでした。", "n") },
  { p: 0.015, when: (s) => s.age >= 6 && s.st !== "genin", fx: (s) => log(s, "どこからか猫が来て、家に居つきました。鼠が減りました。", "good") },
  { p: 0.03, when: (s) => s.age >= 6 && s.age < 13 && s.st !== "genin", fx: (s) => { adj(s, { hp: -1 }); log(s, "隣の村の子どもたちと、川を挟んで石を投げ合いました。額にこぶができました。", "n"); } },
  { p: 0.03, when: (s) => s.age >= 7 && s.age < 13 && isCommoner(s), fx: (s) => { adj(s, { sai: 1 }); log(s, "寺の和尚に、いろはを少し習いました。", "n"); } },
  { p: 0.03, when: (s) => s.st === "geino" && gkind(s) === "yujo" && s.year >= 1528, src: "Wikipedia「遊女」（1528年に傾城局を設け、遊女屋を取り締まって税を取った）", fx: (s) => { adj(s, { w: -0.3 }); log(s, "傾城局の役人が来て、今年の分の銭を取っていきました。", "bad"); } },
  { p: 0.04, when: (s) => s.st === "geino" && gkind(s) === "shomonji" && s.age >= 12, src: "Wikipedia「声聞師」（読経・曲舞・卜占などの芸能）", fx: (s) => { adj(s, { w: 0.2 }); log(s, "曲舞を舞って、見物の人から銭をもらいました。", "n"); } },
  { p: 0.03, when: (s) => s.st === "bashaku" && s.age >= 10, fx: (s) => log(s, "湖から吹く風が冷たい日でした。馬に、藁の覆いをかけてやりました。", "n") },
  { p: 0.03, when: (s) => s.st === "machishu" && s.age >= 15, fx: (s) => log(s, pick(["町内の木戸の番が、今夜はあなたの家に回ってきました。", "町の者が集まって、溝の掃除をしました。"]), "n") },
  { p: 0.02, when: (s) => (s.st === "machishu" || s.st === "geino") && s.region === "kyo" && s.age >= 15, fx: (s) => { adj(s, { w: -0.2 }); log(s, "地子銭（屋敷の地代）を納めました。誰に納めるのが正しいのか、年によって変わります。", "n"); } },
  { p: 0.02, when: (s) => s.age >= 8 && s.region !== "kyo" && s.st !== "genin", fx: (s) => { adj(s, { toku: 1 }); log(s, "村の辻の地蔵に、花を供えました。", "n"); } },
  { p: 0.025, when: (s) => isRural(s) && s.age >= 6 && s.ytags && s.ytags.has("famine"), fx: (s) => log(s, "村はずれで、行き倒れの人を見つけました。どこの村の人かは、分かりませんでした。", "bad") },
  { p: 0.03, when: (s) => (s.ytags && !s.ytags.has("epidemic")) && (s.age < 10 || s.children.some(c => c.alive && !c.out && s.year - c.y < 10)), fx: (s) => log(s, s.age < 10 ? "疱瘡が隣の郷で流行っているという噂で、家の者があなたを外に出してくれませんでした。噂は、噂で終わりました。" : "疱瘡が隣の郷で流行っているという噂で、子どもを外に出さないようにしました。噂は、噂で終わりました。", "n") },
  { p: 0.02, when: (s) => s.st === "kokujin" && s.flags.monto && s.region === "hokuriku", fx: (s) => log(s, "侍の身でも、道場の講では百姓と同じ座に座ります。少し、居心地が悪いです。", "n") },
  { p: 0.02, when: (s) => s.st === "ashigaru" && s.year >= 1555, src: "Wikipedia「鉄砲伝来」", fx: (s) => log(s, "隣の足軽が、鉄砲の弾込めを習っていました。弓より早く覚えられるそうです。", "n") },
  { p: 0.03, when: (s) => s.st === "genin" && s.age >= 10, fx: (s) => { adj(s, { hp: -1 }); log(s, pick(["主人の家の子の子守をしました。", "主人の家の牛の世話をしました。牛のほうが、よく食べています。"]), "n"); } }
);

/* ---------------- 追加の小さな出来事 ---------------- */
SMALL.push(
  { id: "terago", when: (s) => isCommoner(s) && s.age >= 25 && s.children.some(c => c.alive && !c.out && c.sex === "m" && s.year - c.y >= 7 && s.year - c.y <= 12), build: (s) => ev("寺に入れる", "寺の和尚が、あなたの息子を寺で預かってもよいと言っています。読み書きを覚え、いずれは僧になるかもしれません。", [
    { label: "寺に入れる", desc: "徳↑ 働き手が減る", apply: (st) => { const c = st.children.find(c => c.alive && !c.out && c.sex === "m" && st.year - c.y >= 7 && st.year - c.y <= 12); if (c) { c.out = 1; c.tera = 1; } adj(st, { toku: 3 }); return ["息子を寺に入れました。たまに会いに行くと、少しずつ口のきき方が変わっていきました。"]; } },
    { label: "家に置く", desc: "何も起きない", apply: () => ["家に置くことにしました。田には、人手が要ります。"] }
  ]) },
  { id: "yomeiri", when: (s) => s.age >= 35 && s.children.some(c => c.alive && !c.out && c.sex === "f" && s.year - c.y >= 14 && s.year - c.y <= 20) && !["genin", "so"].includes(s.st), build: (s) => ev("娘の嫁入り", "娘の嫁入りが決まりました。嫁入り道具を、どれだけそろえますか。", [
    { label: "奮発する", desc: "縁↑ 財↓↓", apply: (st) => { const c = st.children.find(c => c.alive && !c.out && c.sex === "f" && st.year - c.y >= 14); if (c) { c.heir = 0; childMarry(st, c, true); } adj(st, { en: 4, w: -1.2 * sc(st) }); return ["着物も鏡も、精いっぱいそろえて送り出しました。"]; } },
    { label: "身の丈に合わせる", desc: "財↓", apply: (st) => { const c = st.children.find(c => c.alive && !c.out && c.sex === "f" && st.year - c.y >= 14); if (c) { c.heir = 0; childMarry(st, c, true); } adj(st, { w: -0.4 * sc(st) }); return ["身の丈に合った支度で、送り出しました。"]; } }
  ]) },
  { id: "kakushida", when: (s) => s.st === "hyakusho" && s.age >= 20, build: (s) => ev("隠し田", "山あいに、領主の帳面に載っていない小さな田があります。代官が、田の広さを改めに来るそうです。", [
    { label: "黙っておく", desc: "財↑ 見つかれば…", apply: (st) => { adj(st, { w: 0.4 * sc(st) }); return ["黙っておきました。代官は、山あいまでは来ませんでした。"]; } },
    { label: "正直に申し出る", desc: "財↓ 縁↑", apply: (st) => { adj(st, { w: -0.3 * sc(st), en: 1 }); return ["正直に申し出ました。代官は、少し驚いた顔をしました。"]; } }
  ]) },
  { id: "yoshi", once: true, when: (s) => (isBuke(s) || s.st === "kuge") && s.sex === "m" && s.age >= 40 && !s.children.some(c => c.alive && c.sex === "m"), build: (s) => ev("養子の話", "跡を継ぐ男子がいません。親類から、子をひとり養子に迎えてはどうかという話が来ました。", [
    { label: "養子を迎える", desc: "家が続く 縁↑", apply: (st) => { const nm = makeName(st.st === "kuge" ? "kuge" : "kokujin", "m", st.year - 12, st.region, { uji: st.nm.uji, tsuji: st.nm.tsuji }); st.children.push({ y: st.year - 12, sex: "m", alive: true, nm, heir: 1, adopted: 1 }); adj(st, { en: 3 }); return ["親類の子を養子に迎えました。名は「" + nameOf(nm, 12, "m") + "」。あなたより、家の系図に詳しい子です。"]; } },
    { label: "まだ待つ", desc: "何も起きない", apply: () => ["まだ待つことにしました。"] }
  ]) },
  { id: "chakai", when: (s) => ((isBuke(s) && !s.flags.rodo) || isNoble(s) || tierId(s) === "doso" || tierId(s) === "sakai") && s.age >= 20 && s.year >= 1480, build: (s) => ev("茶の湯の招き", "知り合いから、狭い茶室での茶の湯に招かれました。近ごろは、飾り立てない茶がよいとされているそうです。", [
    { label: "行く", desc: "縁↑ 才↑", apply: (st) => { adj(st, { en: 2, sai: 1 }); return ["招かれて行きました。四畳半に、客が三人。茶碗は、地味でした。値段は、地味ではないそうです。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ], "Wikipedia「茶の湯」（村田珠光が亭主と客の交流を重んじる茶会を説き、わび茶の源流となった。東求堂同仁斎は四畳半）") },
  { id: "shogi", when: (s) => ((isBuke(s) && !s.flags.rodo) || isNoble(s)) && s.age >= 16, build: (s) => ev("将棋", "将棋を指そうと誘われました。相手は、負けると機嫌が悪くなることで知られています。", [
    { label: "本気で指す", desc: "才しだい 縁↓かも", apply: (st) => { if (st.sai >= 40) { adj(st, { en: -1, sai: 1 }); return ["本気で指して、勝ちました。相手は、その日はもう口をききませんでした。"]; } adj(st, { sai: 1 }); return ["本気で指して、負けました。"]; } },
    { label: "うまく負ける", desc: "縁↑", apply: (st) => { adj(st, { en: 2 }); return ["うまく負けました。相手は上機嫌で、酒を出してくれました。"]; } }
  ], "Wikipedia「三条西実隆」（将棋や囲碁にも熱中し、将棋の駒の字も書いた）") },
  { id: "honganji", once: true, when: (s) => s.flags.monto && s.sex === "m" && s.age >= 16 && s.age < 55 && s.year >= 1570 && s.year <= 1580 && ["kinai", "hokuriku"].includes(s.region), build: (s) => ev("本願寺の呼びかけ", "本願寺が織田信長と戦っています。門徒は大坂へ馳せ参じよ、という呼びかけが道場に届きました。", [
    { label: "大坂へ向かう", desc: "徳↑ とても危険", apply: (st) => { adj(st, { toku: 4, en: 3 }); addRisk(st, 0.12, "石山合戦で", "念仏の声が、陣じゅうに響いていました。"); return ["大坂の本願寺に馳せ参じました。"]; } },
    { label: "村で米を送るだけにする", desc: "財↓", apply: (st) => { adj(st, { w: -0.6 * sc(st) }); return ["村で米を集めて、大坂へ送りました。"]; } }
  ], "Wikipedia「石山合戦」（1570〜1580年。本願寺と織田信長の戦い）") },
  { id: "hokkeikki", once: true, when: (s) => s.flags.hokke && s.region === "kyo" && s.sex === "m" && s.age >= 16 && s.year >= 1532 && s.year <= 1535, build: (s) => ev("法華一揆", "京の法華宗の門徒たちが、一向宗の攻めに備えて武器を取り、町を守ろうとしています。", [
    { label: "加わる", desc: "縁↑ 危険", apply: (st) => { adj(st, { en: 4 }); addRisk(st, 0.03, "法華一揆の戦で", "山科の土塁は、思ったより高かったのです。"); return ["法華の門徒の一揆に加わりました。町の警固は、しばらく町衆が自分たちで務めます。"]; } },
    { label: "加わらない", desc: "縁↓", apply: (st) => { adj(st, { en: -2 }); return ["加わりませんでした。"]; } }
  ], "Wikipedia「天文法華の乱」（1532年、法華衆は細川晴元らとともに一向一揆と戦い、山科本願寺を焼いた。その後約5年、京都で自治を行った）") },
  { id: "dainou", when: (s) => (s.st === "hyakusho" || (s.st === "kokujin" && !s.flags.rodo)) && s.age >= 20 && s.year >= 1350, build: (s) => ev("年貢を銭で", "今年の年貢は、米で納めても銭で納めてもよいと言われました。市で米を売るなら、撰銭に気をつけなければなりません。", [
    { label: "米で納める", desc: "何も起きない", apply: () => ["米で納めました。"] },
    { label: "米を売って銭で納める", desc: "財が少し増えるか減るか", apply: (st) => { if (R() < 0.5) { adj(st, { w: 0.3 * sc(st) }); return ["米が高く売れ、残った銭が手元に残りました。"]; } adj(st, { w: -0.3 * sc(st) }); return ["受け取った銭に悪銭が混じっていて、納めるときに突き返されました。"]; } }
  ], "Wikipedia「代銭納」（年貢などを貨幣で納入する制度。南北朝時代には全国的に普及した）／「撰銭」") },
  { id: "sanzoku", when: (s) => ["machishu", "bashaku", "geino"].includes(s.st) && s.age >= 15, build: (s) => ev("峠の山賊", "荷を運ぶ峠道で、山賊が出たという噂を聞きました。", [
    { label: "遠回りする", desc: "体↓ 財↓", apply: (st) => { adj(st, { hp: -2, w: -0.2 }); return ["遠回りしました。二日、余計にかかりました。"]; } },
    { label: "そのまま行く", desc: "運しだい", apply: (st) => { if (R() < 0.25) { adj(st, { w: -1 }); addRisk(st, 0.02, "峠の山賊に", "荷を渡しても、見逃してはもらえませんでした。"); return ["そのまま行き、山賊に荷を取られました。"]; } return ["そのまま行きました。何も出ませんでした。"]; } }
  ]) },
  { id: "kanjinhashi", when: (s) => !["genin", "so"].includes(s.st) && s.age >= 18, build: (s) => ev("橋の勧進", "勧進聖が、流された橋を架け直すための寄進を集めています。", [
    { label: "寄進する", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 3, w: -0.3 * sc(st) }); return ["寄進しました。" + kanjinNote()]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。橋は、たぶん誰かが架けてくれます。"] }
  ]) },
  { id: "furyu", when: (s) => (vill(s) || s.st === "machishu") && s.age >= 15 && s.year >= 1400, build: (s) => ev("風流踊り", "盆の踊りに、今年は派手な衣装と作り物を出そうと、若い衆が張り切っています。", [
    { label: "派手にやる", desc: "縁↑↑ 財↓", apply: (st) => { adj(st, { en: 4, w: -0.4 * sc(st) }); return ["派手にやりました。隣の村の踊りより、目立ちました。たぶん。"]; } },
    { label: "例年どおりにする", desc: "何も起きない", apply: () => ["例年どおりにしました。"] }
  ], "Wikipedia「盆踊り」（文献に現れるのは室町時代。念仏踊りが盂蘭盆会と結びついた。風流踊）") },
  { id: "inu", when: (s) => s.age >= 8 && s.st !== "genin", build: (s) => ev("迷い犬", "痩せた犬が、家の前から離れません。", [
    { label: "残り物をやる", desc: "徳↑", apply: (st) => { adj(st, { toku: 1 }); st.flags.inu = 1; return ["残り物をやりました。犬は、そのまま居つきました。"]; } },
    { label: "追い払う", desc: "何も起きない", apply: () => ["追い払いました。犬は、隣の家の前に座りました。"] }
  ]) },
  { id: "kenka", when: (s) => (vill(s) || s.st === "machishu") && s.sex === "m" && s.age >= 30, build: (s) => ev("若い衆の喧嘩", "祭りの夜、村の若い衆と隣村の若い衆が喧嘩になり、ケガ人が出ました。どちらの村も、相手を差し出せと言っています。", [
    { label: "間に入って収める", desc: "縁↑ 危険", apply: (st) => { if (R() < 0.6) { adj(st, { en: 4 }); return ["間に入り、両方の村から酒を出させて手打ちにしました。"]; } adj(st, { hp: -4, en: 1 }); return ["間に入りましたが、殴られました。"]; } },
    { label: "村の者をかばう", desc: "縁↑（村で） 争いが長引く", apply: (st) => { adj(st, { en: 2 }); return ["村の者をかばいました。隣村とは、しばらく口をききません。"]; } }
  ]) },
  { id: "kuchiyose", when: (s) => s.age >= 20 && s.kin && s.kin.some(k => !k.alive && (k.rel === "父" || k.rel === "母")) && !["so", "genin"].includes(s.st), build: (s) => ev("亡き親の声", "旅の巫女が来て、亡き人の言葉を伝えてくれるそうです。", [
    { label: "頼んでみる", desc: "財↓", apply: (st) => { adj(st, { w: -0.2, toku: 1 }); return ["頼んでみました。親は、巫女の口を借りて「達者で暮らせ」と言いました。巫女は、どの家でも同じことを言うそうです。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。"] }
  ]) },
  { id: "noh", when: (s) => ((isBuke(s) && !s.flags.rodo) || isNoble(s)) && s.age >= 12 && s.age < 40, build: (s) => ev("謡の稽古", "猿楽の謡を習ってみないかと誘われました。武家や公家のあいだで、はやっているそうです。", [
    { label: "習う", desc: "才↑ 縁↑ 財↓", apply: (st) => { adj(st, { sai: 2, en: 2, w: -0.3 * sc(st) }); return ["謡を習い始めました。声は大きくなりました。うまくなったかは、分かりません。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。"] }
  ], "Wikipedia「観阿弥」（将軍はじめ有力武家、公家らの愛顧を得た）") },
  { id: "kinkasen", when: (s) => s.st === "machishu" && tierId(s) === "poor" && s.age >= 18, build: (s) => ev("日雇いの口", "焼けた寺の普請に、人足を集めているそうです。日当は悪くありません。", [
    { label: "働きに行く", desc: "財↑ 体↓", apply: (st) => { adj(st, { w: 0.6, hp: -3 }); return ["働きに行きました。材木を担いで、肩の皮がむけました。"]; } },
    { label: "やめておく", desc: "何も起きない", apply: () => ["やめておきました。"] }
  ]) },
  { id: "akusen2", when: (s) => s.st === "machishu" && ["doso", "shokunin", "za"].includes(tierId(s)) && s.age >= 18, build: (s) => ev("徒弟の願い", "近所の貧しい家の子が、弟子にしてほしいと頭を下げに来ました。", [
    { label: "弟子にとる", desc: "徳↑ 財↓", apply: (st) => { adj(st, { toku: 2, w: -0.3 }); return ["弟子にとりました。よく食べる子でした。"]; } },
    { label: "断る", desc: "何も起きない", apply: () => ["断りました。"] }
  ]) }
);

/* ---------------- 親と祖父母 ---------------- */
function kinAliveP(age) { return age < 45 ? 0.8 : age < 55 ? 0.6 : age < 65 ? 0.38 : age < 75 ? 0.16 : 0.04; }
function makeKin(s) {
  const st = s.st, noble = isNoble(s) || st === "shugo";
  const fa = Math.round(rnd(noble ? 22 : 19, noble ? 45 : 40)), ma = Math.round(rnd(15, Math.min(fa, 34)));
  const nmF = st === "kouzoku" ? { call: "帝" } : adultNm(st, "m", s.year - fa, s.region, { uji: s.nm && s.nm.uji, tsuji: s.nm && (s.nm.tsuji || s.nm.htsuji), tier: tierId(s) || undefined });
  if (s.nm && s.nm.uji && st !== "kouzoku") nmF.uji = s.nm.uji;
  if (s.nm && s.nm.fk && !nmF.uji) nmF.kana = s.nm.fk;
  const momSt = st === "kouzoku" ? "kuge" : st;
  const nmM = adultNm(momSt, "f", s.year - ma, s.region, {});
  for (let g = 0; g < 8 && nmM.uji && nmM.uji === nmF.uji; g++) nmM.uji = momSt === "kuge" ? pick(NM.kugeHouse.mid)[0] : pick(NM.myoji);
  if (momSt !== "kuge" && momSt !== "shugo" && momSt !== "kokujin") nmM.call = (nmF.kana || "") + "の妻";
  if (momSt === "genin") nmM.call = "下女";
  const kin = [
    { rel: "父", sex: "m", age: fa, alive: true, nm: nmF, st },
    { rel: "母", sex: "f", age: ma, alive: true, nm: nmM, st: momSt }
  ];
  [["父方", fa, nmF], ["母方", ma, nmM]].forEach(([side, pa, pnm]) => {
    ["m", "f"].forEach(sx => {
      const ga = pa + Math.round(rnd(17, 30));
      if (R() < kinAliveP(ga)) {
        const gst = side === "父方" ? st : momSt;
        const nm = st === "kouzoku" && side === "父方" ? { call: sx === "m" ? "上皇" : "女院" } : adultNm(gst === "kouzoku" ? "kuge" : gst, sx, s.year - ga, s.region, sx === "m" ? { uji: side === "父方" ? pnm.uji : "" } : {});
        if (sx === "f" && !["kuge", "shugo", "kokujin", "kouzoku"].includes(gst)) nm.call = gst === "genin" ? "下女" : "";
        kin.push({ rel: (sx === "m" ? "祖父" : "祖母"), side, sex: sx, age: ga, alive: true, st: gst, nm });
      }
    });
  });
  return kin;
}
function kinName(k) { const n = nameOf(k.nm, 40, k.sex) || k.nm.call || ""; return /^（/.test(n) ? "" : n; }
function kinLabel(k) { return (k.side ? k.side + "の" : "") + k.rel + (kinName(k) ? "「" + kinName(k) + "」" : ""); }
function kinOf(s, rel) { return (s.kin || []).find(k => k.rel === rel && k.alive); }
function parentsAlive(s) { return (s.kin || []).filter(k => (k.rel === "父" || k.rel === "母") && k.alive).length; }
// 住まいを共にしている年長の家族（ドット絵と家計に使う）。この時代は、子は父の家で育ち、嫁は夫の家に入る
function kinAtHome(s) {
  if (!s.kin) return [];
  const home = s.st === s.birthStatus && s.region === s.birthRegion && !["so", "furo", "genin", "ashigaru"].includes(s.st);
  return s.kin.filter(k => {
    if (!k.alive) return false;
    if (s.age < 15) return k.rel === "父" || k.rel === "母" || k.side === "父方";
    if (!home) return false;
    if (s.sex === "f" && s.married) return false;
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
    const h = baseHazard(k.age) * (STATUS[k.st] ? STATUS[k.st].haz : 1) * harsh;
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
          if (parentsAlive(s) === 0 && s.st !== "genin") log(s, "両親を亡くし、親類の家に引き取られることになりました。", "bad");
        } else if (k.rel === "父" && !["genin", "so"].includes(s.st) && away) {
          log(s, "故郷の家は、" + (R() < 0.5 ? "兄弟" : "親類") + "が継ぎました。遠く離れて暮らすあなたには、知らせが届いただけです。", "n");
        } else if (k.rel === "父" && !["genin", "so"].includes(s.st)) {
          // 鎌倉後期から、女子への分け前は一期分（一代限り）とされ、のちには嫡子の単独相続へ
          const daughter = s.sex === "f";
          const gain = Math.max(0.5, sc(s) * rnd(1, 4) * (daughter ? 0.35 : 1));
          s.wealth += gain;
          if (isBuke(s) && s.sex === "m" && !s.flags.katoku && s.age >= 15 && s.st !== "furo" && !s.flags.rodo && !s.flags.katokuAsked) s.flags.katokuQ = 1;
          if (daughter && (isBuke(s) || isNoble(s))) log(s, "父の譲状で、あなたにも少しの所領が分けられました。ただし一期分、あなた一代限りで、死後は実家の惣領に返す決まりです。", "n", "Wikipedia「一期分」（後家や女子に与えられた所領は一生涯に限って知行が認められ、死後は惣領に返還されるか、指定された相手に譲られた）");
          else if (isBuke(s) || isNoble(s)) log(s, "父は譲状を書き残していました。家の所領と財の多くを受け継ぎました。", "n", "Wikipedia「譲状」");
          else log(s, "父の田と家財を受け継ぎました。", "n");
        }
      }
    }
  }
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
  { p: 0.08, when: (s) => s.age >= 5 && s.age < 15 && isRural(s) && kinOf(s, "母"), fx: (s) => log(s, "母が、夜遅くまで麻の糸を績んでいました。家の着物は、みな母の手から出てきます。", "n") },
  { p: 0.06, when: (s) => s.age >= 6 && s.age < 15 && s.menoto && s.menoto.alive, src: "Wikipedia「乳母」（乳母の子は乳母子・乳兄弟と呼ばれ、格別な絆で結ばれることがあった）", fx: (s) => { adj(s, { en: 1 }); log(s, "乳母子の「" + nameOf(s.menoto.childNm, s.age, s.menoto.childSex) + "」と、一日じゅう遊びました。生まれたときから、ずっと一緒です。", "good"); } }
];
const STORIES = [
  { id: "issun", t: "一寸法師の話をしてくれました。お椀の舟に乗って都へ上り、鬼を退治して、大きくなる話です。", src: "Wikipedia「御伽草子」（一寸法師）" },
  { id: "urashima", t: "浦島太郎の話をしてくれました。亀を助けて竜宮へ行き、帰ってくると、知る人は誰もいなかった話です。", src: "Wikipedia「御伽草子」（浦島太郎）" },
  { id: "monokusa", t: "ものくさ太郎の話をしてくれました。信濃の道ばたで寝てばかりいた男が、都へ出て出世する話です。「だから寝ていてもいいの」と聞いたら、叱られました。", src: "Wikipedia「ものぐさ太郎」（信濃国つるまの郡あたらしの郷）" }
];
function storyFor(s, g) { return STORIES.find(x => !(g.told || []).includes(x.id)); }
function oldStory(s) {
  const g = s.kin && s.kin.find(k => k.rel === "祖父" && k.alive); if (!g) return null;
  const from = s.year - g.age + 15, to = s.year - 1;
  const c = HIST.filter(h => {
    const y = Array.isArray(h.y) ? h.y[0] : h.y;
    return y >= from && y <= to && (!h.reg || h.reg.includes(s.region)) && !h.when && !h.kuni && /（[^）]*(乱|変|一揆|地震|飢饉|合戦|戦い|疫|擾乱|外寇)[^）]*）/.test(h.t || "");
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
function awayFromKin(s) {
  if (s.region !== s.birthRegion) return true;
  if (["furo", "ashigaru"].includes(s.st)) return true;
  if (s.st === "geino" && s.birthStatus !== "geino") return true;
  if (s.st === "machishu" && s.birthStatus !== "machishu") return true;
  if (s.sex === "f" && s.married && s.st !== "genin") return true; // 嫁いだ娘は、生家を離れている
  return false;
}
// 弔い：身分と住む場所で葬り方が違う
function chFuneral(s, f) {
  const k = sc(s), kyo = s.region === "kyo", upper = isNoble(s) || isBuke(s);
  const o = [];
  if (s.st === "so") o.push({ label: "自ら経を読んで弔う", desc: "徳↑↑", apply: (st) => { adj(st, { toku: 5 }); return ["自ら枕経を読み、" + f.who + "を弔いました。"]; } });
  if (upper) {
    o.push({ label: "寺で荼毘に付し、四十九日の法要を営む", desc: "財↓↓ 徳↑ 縁↑", apply: (st) => { adj(st, { w: -3 * k, toku: 6, en: 3 }); return [f.who + "を寺で荼毘に付し、四十九日まで僧を招いて法要を営みました。"]; } });
    o.push({ label: "簡素に葬る", desc: "財↓ 縁↓", apply: (st) => { adj(st, { w: -0.8 * k, en: -2 }); return [f.who + "を簡素に葬りました。家の格に見合わないと、陰で言われました。"]; } });
  } else if (s.st === "genin") {
    o.push({ label: "主人の言うとおり、村の外れに葬る", desc: "何も選べない", apply: () => [f.who + "は、主人の言いつけで、村の外れに葬られました。弔いの日も、仕事は休めませんでした。"] });
  } else if (kyo) {
    o.push({ label: "鳥辺野に葬る", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -0.8, toku: 2 }); return [f.who + "を、鳥辺野に葬りました。"]; }, src: "Wikipedia「鳥辺野」（京の葬送の地）" });
    o.push({ label: "時衆の聖に頼んで弔ってもらう", desc: "財↓ わずか 徳↑", apply: (st) => { adj(st, { w: -0.3, toku: 2 }); return ["念仏を唱える時衆の聖に頼み、" + f.who + "を弔ってもらいました。"]; } });
    o.push({ label: "河原に置いてくる", desc: "費えはかからない 徳↓", apply: (st) => { adj(st, { toku: -3 }); return [f.who + "を、鴨川の河原に置いてきました。この街では、珍しいことではありません。"]; } });
  } else {
    o.push({ label: "寺の僧を呼んで弔い、土に葬る", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -0.8, toku: 3 }); return ["寺の僧を呼んで経を読んでもらい、" + f.who + "を土に葬りました。"]; } });
    if (s.flags.monto) o.push({ label: "道場の仲間と念仏で送る", desc: "縁↑ 徳↑", apply: (st) => { adj(st, { en: 2, toku: 2 }); return ["講の仲間が集まり、念仏を唱えて" + f.who + "を送りました。"]; } });
    o.push({ label: "村の墓地に葬る", desc: "財↓ わずか", apply: (st) => { adj(st, { w: -0.2 }); return [f.who + "を、村はずれの墓地に葬りました。"]; } });
  }
  return branch(s, "弔い", f.who + "を、どう弔いますか。", o);
}
function chKinCare(s, k) {
  const k1 = kinLabel(k);
  if (awayFromKin(s)) {
    const tied = s.st === "ashigaru";
    return branch(s, "故郷からの知らせ", "故郷から、" + k1 + "が病に伏せっているという知らせが届きました。数えで" + (k.age + 1) + "。", [
      ...(tied ? [] : [{ label: "故郷へ帰って看病する", desc: "財↓ 体↓ 徳↑ 道中は危うい", apply: (st) => { adj(st, { w: -Math.max(0.5, 1 * sc(st)), hp: -3, toku: 5, en: 1 }); addRisk(st, 0.012, "看病に帰る道中で", "急ぐ旅でした。関所を、いくつも越えました。"); k.cared = 1; return ["故郷へ帰り、看病しました。"]; } }]),
      { label: "米や銭を故郷へ送る", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -Math.max(0.3, 0.6 * sc(st)), toku: 2 }); return ["故郷へ向かう人に、銭を託しました。届いたかどうかは、分かりません。"]; } },
      { label: "帰れない", desc: "徳↓", apply: (st) => { adj(st, { toku: -1 }); return [tied ? "陣を離れれば、逃げたとみなされます。" : "帰れませんでした。遠い空の下で、無事を祈るだけです。"]; } }
    ]);
  }
  return branch(s, "老いた親", k1 + "が病に伏せっています。数えで" + (k.age + 1) + "。", [
    { label: "そばで看病する", desc: "体↓ 徳↑ 縁↑", apply: (st) => { adj(st, { hp: -3, toku: 4, en: 2 }); k.cared = 1; return ["つきっきりで看病しました。"]; } },
    { label: "僧を呼んで祈祷してもらう", desc: "財↓ 徳↑", apply: (st) => { adj(st, { w: -Math.max(0.5, 1 * sc(st)), toku: 2 }); return ["僧を呼んで、祈祷してもらいました。"]; } },
    { label: "いつもどおり働く", desc: "徳↓", apply: (st) => { adj(st, { toku: -2 }); return ["いつもどおり働きました。誰かが働かなければ、皆が飢えます。"]; } }
  ]);
}

/* ---------------- 家計（世帯）と、財を元手にした稼ぎ ---------------- */
function household(s) {
  const home = s.children.filter(c => c.alive && !c.out && s.year - c.y >= 0);
  const spouse = s.married && s.spouseAlive && s.st !== "so" && s.st !== "ashigaru";
  let workers = s.age >= 60 ? 0.5 : 1, mouths = 1;
  if (spouse) { workers += s.age >= 60 ? 0.5 : 1; mouths += 1; }
  for (const c of home) {
    const a = s.year - c.y;
    if (a < 10) mouths += 0.45;
    else if (a < 15) { mouths += 0.7; workers += 0.4; }
    else { mouths += 1; workers += 1; }
  }
  if (s.age >= 15 && s.kin && !isNoble(s) && !isBuke(s)) for (const k of kinAtHome(s)) { mouths += 1; workers += k.age < 60 ? 0.6 : 0.15; }
  const small = home.filter(c => s.year - c.y < 15).length;
  let extra = 0;
  if (isNoble(s)) extra = small * 1.5;
  else if (isBuke(s)) extra = (spouse ? 1.5 : 0) + small * 0.8;
  return { workers, mouths, extra, size: 1 + (spouse ? 1 : 0) + home.length };
}
function investments(s, tags) {
  const bad = tags.has("famine") || tags.has("disaster") || tags.has("war");
  if (s.loans > 0) {
    s.wealth += s.loans * 0.15;
    if (R() < (bad ? 0.35 : 0.12) * (1 - s.sai / 200)) {
      const loss = s.loans * rnd(0.2, 0.5); s.loans -= loss;
      log(s, bad ? "この年の災いで、銭を貸した家々が返せなくなりました。夜逃げした家もあります。" : "銭を貸した家が逃げ、貸した分の一部が戻りませんでした。", "bad");
    } else if (R() < 0.08) { adj(s, { en: -2 }); log(s, "利息の取り立てに回りました。隣人の目が、年々冷たくなっています。", "n"); }
  }
  if (s.flags.trade) {
    const t = s.flags.trade; s.flags.trade = 0;
    const back = t.amt * (bad ? rnd(0.2, 1.1) : rnd(0.4, 2.0));
    s.wealth += back;
    log(s, back >= t.amt ? t.ok + "（元手 " + fmtW(t.amt) + " 貫 → " + fmtW(back) + " 貫）" : t.ng + "（元手 " + fmtW(t.amt) + " 貫 → " + fmtW(back) + " 貫）", back >= t.amt ? "good" : "bad");
  }
  if (s.flags.guard > 0) s.flags.guard--;
  if (s.flags.shutsushiStop > 0) s.flags.shutsushiStop--;
}
function skillBonus(s) {
  if (isOfficial(s) || s.st === "genin" || s.st === "so") return 0;
  const craft = (s.plan && ["p_shoku", "p_kufu", "p_umi", "q_niwa", "q_gei"].includes(s.plan.id)) || ["shokunin", "toiya"].includes(tierId(s)) || s.flags.niwashi;
  return s.sai / (craft ? 160 : 450);
}
function helpFromKin(s) {
  if (s.age < 15 || isNoble(s) || s.st === "so") return;
  const tags = s.ytags || new Set(), poor = s.wealth < 5;
  const who = s.st === "genin" ? "同じ家の下人仲間" : s.flags.monto ? "講の仲間" : pick(["親類", "近所の人", "昔なじみ", "同じ村の人"]);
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
// 武家・足軽の日常の危険（私闘・待ち伏せ）。数値は推計できないためゲーム上の割り切り
function dailyViolence(s) {
  if (s.age < 15) return null;
  const e = (s.plan && s.plan.eff) || {};
  if (s.st === "kokujin" && s.sex === "m") {
    const p = (s.flags.rodo ? 0.014 : 0.009) * (e.war ? 0.75 : 1) * (s.flags.goodHorse ? 0.85 : 1) * (s.flags.yashiki ? 0.85 : 1) * (s.flags.doumaru ? 0.85 : 1) * (s.year >= 1467 ? 1.3 : 1);
    return { p, k: "bushi" };
  }
  if (s.st === "shugo" && s.sex === "m") return { p: 0.006 * (s.flags.sengoku ? 1.5 : 1), k: "bushi" };
  if (s.st === "ashigaru") return { p: 0.03 * (e.war ? 0.7 : 1) * (s.flags.ashiTaisho ? 1.15 : 1), k: "ashigaru" };
  return null;
}

/* ---------------- 釣り合い：豊かになったあとの出費と損、段の上がり下がり ----------------
   豊かになった者ほど出ていく（見栄・付き合い・一族や家来の扶養）。財が多いほど狙われる（火事・盗賊・貸し倒れ・一族の無心・讒言）。
   そして、この時代に実際にあった取り立て（有徳銭・徳政と分一銭・半済・押領・将軍の御成）。段が高いほど、失脚もしやすい。
   割合と確率はゲーム上の設定。出来事そのものは典拠による */
const TOKUSEI_Y = [1428, 1441, 1454, 1457, 1462, 1478, 1480]; // Wikipedia「土一揆」「徳政令」に挙がる主な土一揆と徳政令の年
const isYoshinori = (y) => y >= 1429 && y <= 1441;
// 身分が変わっても（出家など）、家から持ってきた財の規模で数える
function scR(s) { return Math.max(sc(s), (STATUS[s.birthStatus] && STATUS[s.birthStatus].sc) || 1); }
function richRel(s) { return (Math.max(0, s.wealth) + Math.max(0, s.loans || 0)) / scR(s); }
// 見栄・付き合い・扶養：財/規模がこの境を超えた分の MIE_R を、毎年。境は生まれたときの蓄えより上にしてある
const MIE_T = { kouzoku: 24, kuge: 18, shugo: 16, kokujin: 10, hyakusho: 12, gyomin: 12, so: 8 }, MIE_R = 0.04;
function mieT(s) { return Math.max(MIE_T[s.st] || 8, MIE_T[s.birthStatus] || 8); }
function mieWhat(s) {
  const m = s.sex === "m";
  switch (s.st) {
    case "kouzoku": return "宮家の家司や女房たちの扶持と、節会の装束";
    case "kuge": return "家礼や青侍の扶持、拝賀と節会の装束、武家への付け届け";
    case "shugo": return s.region === "kyo" ? "京の屋敷の普請、在京する被官たちの扶持、幕府への出仕と贈答" : "被官たちの扶持と、近隣の国人への贈答";
    case "kokujin": return "一族と被官・若党の扶持、近隣の国人との付き合い";
    case "machishu": return "奉公人の食い扶持、町の寄り合いと祭礼の費え、親類の無心";
    case "bashaku": return "馬の飼い葉と雇った馬子の手間賃、仲間内の付き合い";
    case "gyomin": return "網子たちの分け前、浦の祭りの費え、親類の無心";
    case "geino": return "座の者たちの食い扶持と、贔屓筋への付け届け";
    case "so": return "寺の修理と、檀那との付き合い";
    case "hyakusho": return (m ? "宮座の頭役と寄合の振る舞い、" : "") + "親類の扶養と、村の付き合い";
    default: return "見栄と付き合いと、身内の扶養";
  }
}
function mieYear(s) {
  if (s.age < 15 || s.st === "genin" || s.wealth <= 0) return;
  const over = richRel(s) - mieT(s);
  if (over <= 0) { if ((s.flags.mieAcc || 0) < 0.5 * scR(s)) { s.flags.mieY = null; s.flags.mieAcc = 0; } return; }
  const zaikyo = s.st === "shugo" && s.region === "kyo" && s.year < 1493;
  // 超えた分が大きいほど割合も上がる（累進）
  // 出家した者は、寺の修理と檀那との付き合いだけ（累進にしない）
  const d = Math.min(s.wealth, s.st === "so" ? 0.02 * over * scR(s) : MIE_R * (zaikyo ? 1.3 : 1) * over * (1 + over / (2 * mieT(s))) * scR(s));
  s.wealth -= d; s.flags.mieAcc = (s.flags.mieAcc || 0) + d;
  if (s.flags.mieY == null) s.flags.mieY = s.year;
  if (s.year - s.flags.mieY >= 10 && s.flags.mieAcc < 0.5 * scR(s)) { s.flags.mieAcc = 0; s.flags.mieY = s.year; }
  else if (s.year - s.flags.mieY >= 5 && s.flags.mieAcc >= 0.5 * scR(s)) {
    const n = s.year - s.flags.mieY;
    log(s, (s.flags.mieTold ? "" : "財が増えると、出ていく先も増えます。") + "この" + kanjiNum(n) + "年で、" + mieWhat(s) + "に、およそ " + fmtW(s.flags.mieAcc) + " 貫が消えていきました。" + (zaikyo ? "在京の暮らしは、とにかく物入りです。" : ""), "n", zaikyo ? SRC_ZAIKYO : undefined);
    s.flags.mieTold = 1; s.flags.mieAcc = 0; s.flags.mieY = s.year;
  }
}
// 財に比例する損：財が多いほど狙われる。どの損も、なぜ起きたかを一行で言う
function lossKinds(s) {
  const y = s.year, kyo = s.region === "kyo", kinaiish = kyo || s.region === "kinai", L = [];
  const buke = isBuke(s) && !s.flags.rodo, noble = isNoble(s) || s.flags.nobleMonk;
  L.push({ t: kyo ? "隣の町から出た火が、屋敷と蔵にまで回りました。京は、よく燃える町です。" : "夜中に火が出て、家と蔵が焼けました。蔵の中身ごとです。" });
  if (!kyo) L.push({ t: "夜討ちの盗賊が、蔵を破りました。蓄えのある家は、遠くからでも分かるものです。", src: "Wikipedia「有徳人」（中世、富裕層は有徳人と呼ばれ、その富裕ぶりは人々の注目を集めた）" });
  L.push({ t: (s.children.some(c => c.alive && c.sex === "m" && y - c.y >= 18) ? "息子" : "一族の者") + "が借銭で首が回らなくなり、肩代わりを泣きつかれました。断れば、一族の縁が切れます。" });
  if ((s.loans || 0) > 0 || ["machishu", "bashaku"].includes(s.st) || (s.st === "hyakusho" && s.flags.otona)) L.push({ loans: 1, t: "銭や米を貸していた家々が、そろって" + (isRural(s) ? "村を逃げ出しました" : "町から姿を消しました") + "。証文は残りましたが、返す者がいません。" });
  if (buke || s.st === "kuge") L.push({ t: (s.st === "kuge" ? "武家" : "主家") + "に、あなたを讒言する者がありました。申し開きを通すために、奉行人たちへ礼銭を配り歩きました。", src: SRC_REI });
  if (noble) L.push({ t: "家領の年貢を請け負わせていた代官が、取り立てた年貢を持ったまま行方をくらましました。", src: SRC_SHUGOUKE });
  if (kinaiish && y >= 1428 && y <= 1500 && ((s.loans || 0) > 0 || tierId(s) === "doso" || s.flags.doso || s.flags.toiya || tierId(s) === "toiya")) L.push({ loans: 1, t: "徳政を叫ぶ土一揆が押し寄せ、蔵の質物と証文を奪っていきました。土一揆は、毎年のように来ます。", src: "Wikipedia「土一揆」（しだいに毎年のように起きた。土倉や寺院は自ら兵を雇って防ぐほかなかった）" });
  if (kyo && y >= 1467 && y <= 1477) L.push({ t: "屋敷が、戦の火で焼け落ちました。運び出せたのは、手に持てた分だけです。", src: "Wikipedia「応仁の乱」（文明2年頃には戦火で京都の寺社や公家・武家邸の大半が焼失した）" });
  if (s.st === "gyomin" || ["sakai", "hakata"].includes(tierId(s))) L.push({ t: "荷を満載した船が、嵐で沈みました。船も荷も、海の底です。" });
  if (s.st === "hyakusho" || (s.st === "kokujin" && !s.flags.lord)) L.push({ t: "隣の村との山と水の争いで、村が負けました。詫びの銭は、蓄えのある家から出すことになりました。", src: "Wikipedia「惣村」（惣村は入会地や用水をめぐって近隣と争い、自力で解決した）" });
  return L;
}
function lossYear(s) {
  if (s.age < 18 || s.st === "genin" || s.forceDeath) return;
  const rel = richRel(s), T = mieT(s);
  if (rel <= T || s.wealth <= 2 * scR(s)) return;
  let p = Math.min(0.03, 0.006 + 0.0012 * (rel - T));
  if (s.st === "machishu") p *= 0.35; // 町衆はもともと損の多い暮らし。これ以上は厳しくしない
  if ((s.flags.lossY || -99) >= s.year - 2) p *= 0.3;
  if (R() >= p) return;
  const k = pick(lossKinds(s)), fr = rnd(0.3, 0.45), amt = s.wealth * fr;
  s.wealth -= amt; s.flags.lossY = s.year; s.flags.bigLoss = (s.flags.bigLoss || 0) + 1;
  if (/焼け/.test(k.t)) burned(s);
  if (k.loans && s.loans > 0) s.loans *= 0.4;
  log(s, k.t + "（財 −" + fmtW(amt) + "）", "bad", k.src);
}
// 有徳銭：富裕な者だけに課す臨時の取り立て。蔵が大きいほど額も大きい
function utokuYear(s) {
  if (s.age < 18 || s.year < 1400 || s.year > 1560 || !(isCommoner(s) || s.st === "kokujin") || s.st === "furo") return;
  const rel = richRel(s);
  if (rel < 10 || s.wealth <= 0) return;
  const peak = s.year >= 1457 && s.year <= 1487;
  if (R() >= (peak ? 0.1 : 0.04)) return;
  const rank = rel >= 30 ? 0 : rel >= 18 ? 1 : 2, amt = s.wealth * [0.12, 0.08, 0.05][rank];
  s.wealth -= amt;
  log(s, (s.region === "kyo" ? "幕府" : pick(["守護", "近くの大きな寺"])) + "から、有徳銭を課されました。" + ["上", "中", "下"][rank] + "の家とされ、" + fmtW(amt) + " 貫を納めました。蔵のある家ほど、額が大きくなります。", "bad", SRC_UTOKU);
}
// 徳政（貸し手の側）：土倉・酒屋と、銭を貸していた者。分一銭の年は、払って証文を守るかを選ぶ
function lender(s) { return (s.loans || 0) > 0 || (s.st === "machishu" && (tierId(s) === "doso" || s.flags.doso)); }
function lendAmt(s) { return (s.loans || 0) + (s.st === "machishu" && (tierId(s) === "doso" || s.flags.doso) ? 0.5 * Math.max(0, s.wealth) : 0); }
function tokuseiLender(s) {
  // 正長（私徳政）・嘉吉（幕府の徳政令）：選ぶ余地はない
  const doso = s.st === "machishu" && (tierId(s) === "doso" || s.flags.doso);
  const had = s.loans || 0;
  s.loans = 0;
  const amt = doso ? s.wealth * rnd(0.3, 0.45) : 0;
  s.wealth -= amt;
  if (doso || had > 0) log(s, (s.year === 1428 ? "一揆が蔵に押し入り、借銭の証文を破り捨てていきました（私徳政）。" : "幕府が徳政令を出しました。貸した銭は、もう戻りません。") + (amt > 0 ? "蔵の質物も持ち去られました（財 −" + fmtW(amt) + "）。" : "（貸していた " + fmtW(had) + " 貫が消えました）"), "bad", s.year === 1428 ? "Wikipedia「正長の土一揆」（酒屋・土倉・寺院を襲い、借金証文を破棄した）" : "Wikipedia「嘉吉の徳政一揆」（幕府は徳政令を出した）");
}
function chBuichi(s) {
  const y = s.year, official = y === 1454, L = lendAmt(s), fee = Math.round(L * 0.1 * 10) / 10, guard = Math.round(Math.max(0.5, 0.06 * Math.max(0, s.wealth)) * 10) / 10;
  const doso = s.st === "machishu" && (tierId(s) === "doso" || s.flags.doso);
  const name = y === 1457 ? "長禄の土一揆" : y === 1462 ? "寛正の土一揆" : y >= 1478 ? "山城の土一揆" : "土一揆";
  const lose = (st, f) => { const had = st.loans || 0; st.loans = 0; const amt = doso ? st.wealth * f : 0; st.wealth -= amt; return "（貸していた銭" + (amt > 0 ? "と質物、財 −" + fmtW(amt + had) : " " + fmtW(had) + " 貫") + "）"; };
  const o = [];
  if (official) o.push({ label: "分一銭を納めて、証文を守る", desc: "財↓（" + fmtW(fee) + "） 貸した銭は残る。それでも一揆は来るかもしれない", disabled: s.wealth < fee, reason: "財が足りない（分一銭 " + fmtW(fee) + "）", apply: (st) => { st.wealth -= fee; if (doso && R() < 0.3) { const amt = st.wealth * rnd(0.15, 0.3); st.wealth -= amt; return ["分一銭を納めて、証文は守りました。それでも一揆は蔵に押し寄せ、質物の一部を持っていきました（財 −" + fmtW(amt) + "）。幕府の御判は、一揆には読めません。"]; } return ["分一銭を納めて、証文を守りました。どちらに転んでも、幕府には銭が入ります。"]; } });
  o.push({ label: "用心棒を雇って、蔵を守る", desc: "財↓（" + fmtW(guard) + "） 守れるかは運しだい", disabled: s.wealth < guard, reason: "財が足りない", src: SRC_DOSO_IKKI, apply: (st) => { st.wealth -= guard; if (R() < 0.55) return ["牢人を雇って、蔵の前に立たせました。一揆は、隣の土倉に向かいました。"]; return ["牢人を雇って蔵を守らせましたが、一揆の数が多すぎました。用心棒は、真っ先に逃げました。" + lose(st, rnd(0.3, 0.45))]; } });
  if (!official) o.push({ label: "証文を差し出して、蔵だけは見逃してもらう", desc: "貸した銭は消える。蔵は守れるかもしれない", apply: (st) => { const had = st.loans || 0; st.loans = 0; const amt = doso ? st.wealth * rnd(0.05, 0.15) : 0; st.wealth -= amt; return ["借銭の証文の束を、門の前で一揆に差し出しました。証文は燃やされ、蔵の戸は破られずに済みました（貸していた " + fmtW(had + amt) + " 貫ぶん）。"]; } });
  o.push({ label: "何もしない", desc: "貸した銭は消える" + (doso ? "。蔵も襲われる" : ""), apply: (st) => ["何もしませんでした。証文は、ただの紙になりました。" + lose(st, rnd(0.3, 0.5))] });
  return Object.assign(branch(s, official ? "徳政 ― 分一銭" : "徳政 ― " + name, official ? "また土一揆です。幕府は、借りた額か貸した額の一割を分一銭として納めた者の言い分を通す、という徳政令を出しました。" + (doso ? "あなたの蔵の証文は、" : "あなたの貸した銭は、") + "どうしますか。" : name + "です。徳政を叫ぶ群れが、土倉や酒屋、銭を貸している家を襲って回っています。" + (doso ? "あなたの蔵にも、来るでしょう。" : "あなたの家にも、来るかもしれません。"), o, official ? SRC_BUICHI : "Wikipedia「土一揆」（1428年の正長の土一揆、1441年の嘉吉の徳政一揆、1457年の長禄の土一揆、1462年の寛正の土一揆、1478年および1480年の山城土一揆などが知られる）／" + SRC_DOSO_IKKI), { kind: "event", evId: "buichi" });
}
// 押領：公家の家領の荘園を、国人や守護方の武士が押さえる。幕府に訴えるには礼銭が要る
function chOryo(s) {
  const sho = pick(["丹波", "播磨", "近江", "越前", "若狭", "美濃", "備中"]), cost = Math.round(2.5 * sc(s));
  return Object.assign(branch(s, "家領 ― 押領", "家領のうち、" + sho + "の荘園を、近くの国人が押さえてしまいました（押領）。今年から、年貢は一粒も届きません。", [
    { label: "幕府に訴え、礼銭を積んで遵行を頼む", desc: "財↓（礼銭 " + fmtW(cost) + "） 通れば年貢が戻る。通らないこともある", disabled: s.wealth < cost, reason: "財が足りない（礼銭 " + fmtW(cost) + "）", src: SRC_REI, apply: (st) => { st.wealth -= cost; if (R() < 0.45 + st.en / 300) return ["幕府に訴え、奉行人たちに礼銭を配りました。守護の使いが遵行の書状を持って荘園に入り、年貢はまた届くようになりました。今のところは。"]; st.flags.oryo = (st.flags.oryo || 0) + 1; st.flags._k = "bad"; return ["幕府に訴え、礼銭を配りました。御判は下りましたが、国人は書状を受け取りもしませんでした（毎年の実り↓）。"]; } },
    { label: "守護に年貢の請負を頼む（守護請）", desc: "年貢の一部は戻る。残りは守護の取り分", src: SRC_SHUGOUKE, apply: (st) => { st.flags.oryo = (st.flags.oryo || 0) + 0.5; return ["守護に年貢の取り立てを請け負ってもらうことにしました。決めた額の半分ほどは届くようになりました。決めた額が届いた年は、ありません。"]; } },
    { label: "あきらめる", desc: "毎年の実り↓", apply: (st) => { st.flags.oryo = (st.flags.oryo || 0) + 1; adj(st, { en: -2 }); return ["あきらめました。荘園の名だけが、家の帳面に残りました。"]; } }
  ], "Wikipedia「押領」（武力などの実力で他人の所領や年貢を侵奪すること）／" + SRC_SHUGOUKE), { kind: "event", evId: "oryo" });
}
// 将軍の御成：在京する守護の屋敷に将軍が来る。名誉で、大きな物入り
function chOnari(s) {
  const big = Math.round(4 * sc(s)), mid = Math.round(2 * sc(s));
  s.flags.onariY = s.year;
  return Object.assign(branch(s, "将軍の御成", "将軍が、あなたの屋敷に御成になると知らせが来ました。将軍が家臣の館を訪ねて祝宴を開く御成は、大事な儀式です。猿楽を催し、引出物をそろえ、供の者までもてなします。", [
    { label: "猿楽を催し、盛大にもてなす", desc: "財↓↓（" + fmtW(big) + "） 縁↑↑ 幕府での覚え↑", disabled: s.wealth < big, reason: "財が足りない（" + fmtW(big) + "）", apply: (st) => { st.wealth -= big; adj(st, { en: 8 }); return ["猿楽を催し、引出物の太刀と馬をそろえて、盛大にもてなしました。将軍は上機嫌で帰っていきました。蔵は、だいぶ軽くなりました。" + gainRp(st, 8)]; } },
    { label: "分相応にもてなす", desc: "財↓（" + fmtW(mid) + "） 縁↑", disabled: s.wealth < mid, reason: "財が足りない（" + fmtW(mid) + "）", apply: (st) => { st.wealth -= mid; adj(st, { en: 2 }); return ["分相応にもてなしました。将軍の供の者が、ほかの家の御成の話を、何度もしていました。"]; } },
    { label: "病と称して、御成を辞退する", desc: "財は減らない。将軍の機嫌は損ねる", apply: (st) => { st.flags.onariNo = 1; adj(st, { en: -6 }); return ["病と称して、御成を辞退しました。将軍の側近が、あなたの名を帳面に書きつけていました。"]; } }
  ], "Wikipedia「足利義教」（将軍が家臣の館に出向き祝宴を行う御成は重要な政治儀式であった。嘉吉元年＝1441年、赤松邸の御成で猿楽が催され、その席で義教は討たれた）"), { kind: "event", evId: "onari" });
}
// 失脚・降格：段が高いほど起きやすい。足利義教の世（1429〜41）は、とくに危うい
function fall(s, t, src, wMul) { s.flags.falls = (s.flags.falls || 0) + 1; s.flags.fallY = s.year; if (wMul) s.wealth *= wMul; rpReset(s); s.flags.risePending = 0; log(s, t, "bad", src); }
function fallYear(s) {
  if (s.age < 20 || s.forceDeath || !s.alive || (s.flags.fallY || -99) >= s.year - 4) return;
  const f = s.flags, y = s.year, Y = isYoshinori(y), m = s.sex === "m";
  if (s.st === "kuge" && isOfficial(s) && (f.kg || 0) >= 1) {
    if (R() < 0.01 * f.kg + (Y ? 0.025 : 0)) {
      f.kg--; f.shutsushiStop = 3;
      return fall(s, Y ? "将軍足利義教の機嫌を損ねたとして、官を解かれ、家領の一部を取り上げられました。いまは" + kugeName(s) + "です。この将軍に罰せられた公卿は、数十人にのぼります。" : "望んでいた官を、武家に多くの礼銭を積んだ別の家の者に回され、今の官まで解かれました。いまは" + kugeName(s) + "です。", Y ? SRC_YOSHINORI : SRC_REI, Y ? 0.8 : 0.9);
    }
    return;
  }
  if (s.st === "kouzoku" && m && (f.hon || 0) >= 1) {
    if (Y && R() < 0.02) { f.hon--; return fall(s, "将軍足利義教の不興を買ったとして、宮中で遠ざけられ、品位にふさわしい扱いを受けなくなりました。この将軍は、皇族や関白でさえ罰しています。", SRC_YOSHINORI, 0.9); }
    return;
  }
  if (s.st === "kuge" && !m && (f.ny || 0) >= 2) {
    if (R() < 0.01 + (Y ? 0.02 : 0)) { f.ny--; f.nyTop = 0; return fall(s, Y ? "将軍足利義教の怒りに触れた女房たちの一件に連なったとして、宮仕えの役を退けられました。" : "御所の女房どうしの争いに巻き込まれ、役を退くことになりました。", Y ? SRC_YOSHINORI : undefined); }
    return;
  }
  if (s.st === "shugo" && m && f.katoku) {
    const p = 0.014 + (f.shoban ? 0.008 : 0) + (f.sengoku ? 0.008 : 0) + (Y ? 0.03 : 0) + (f.onariNo ? 0.015 : 0);
    if (R() >= p) return;
    if (f.shoban) { f.shoban = 0; return fall(s, "将軍の不興を買い、相伴衆の席を外されました。宴の席順は、そのまま家の格です。", Y ? SRC_YOSHINORI : undefined, 0.85); }
    f.ryoLost = (f.ryoLost || 0) + 1; f.lostWhy = "守護職の改替";
    if (f.sengoku) return fall(s, "領国の国人たちが一揆を結んで背き、国の半ばが手を離れました（毎年の実り↓）。", "Wikipedia「国人」（国人一揆を結び、守護大名の支配に対抗することもあった）", 0.7);
    return fall(s, Y ? "将軍足利義教に守護職を召し上げられ、一族の別の者に与えられました（毎年の実り↓）。" : "将軍が、守護職を一族の庶流の者に与えました。家中は二つに割れ、あなたの側に残った所領は半ばです（毎年の実り↓）。", Y ? SRC_YOSHINORI : "Wikipedia「守護大名」（将軍は守護大名家の庶流に宗家とは別に守護職を与え、守護家の分裂と弱体化を誘った）", 0.7);
  }
  if (isBushiMan(s) && !f.rodo) {
    const st = bushiStep(s), p = 0.007 * st + (f.daikan ? 0.01 : 0) + (f.jushin ? 0.012 : 0);
    if (R() >= p) return;
    let t;
    if (f.jushin) { f.jushin = 0; t = "主家の家中で讒言され、寄親の役を解かれて、寄子を取り上げられました。"; }
    else if (f.daikan) { f.daikan = 0; t = "代官として納めた年貢に不足があると咎められ、代官職を取り上げられました。"; }
    else if (st >= 2) { f.ryoLost = (f.ryoLost || 0) + 1; f.lostWhy = "闕所"; t = "主家の家督争いで負けた側に近いとされ、所領の一部を闕所にされました（毎年の実り↓）。"; }
    else if ((f.chigyo || 0) > 0) { f.chigyo--; t = "主家の家督争いで負けた側に近いとされ、知行の一部を闕所にされました。"; }
    else return;
    const i = riseInfo(s); if (i && i.need) f.koOff = (s.ko || 0) - Math.floor(i.need * 0.5);
    return fall(s, t + "（いまは「" + bushiName(s) + "」）", SRC_KESSHO, 0.75);
  }
  if (s.st === "geino" && m && ((f.gz || 0) >= 2 || f.niwaTop)) {
    if (R() >= 0.01 + (Y && f.gz >= 2 ? 0.03 : 0)) return;
    if (f.gz >= 2) { f.gz = 1; return fall(s, Y ? "将軍の贔屓が別の座の役者に移り、大夫の座を追われました。この将軍は、世阿弥でさえ佐渡へ流しています。" : "座の者たちが別の役者を大夫に担ぎ、あなたは大夫の座を降りることになりました。", Y ? "Wikipedia「足利義教」（音阿弥を重く用いる一方、世阿弥を冷遇して佐渡へ配流した）" : undefined, 0.85); }
    f.niwaTop = 0; return fall(s, "据えた石が気に入らないと、施主の武家から出入りを差し止められました。庭の評判は、一度落ちると戻りません。", undefined, 0.85);
  }
  if (s.st === "so" && m && ((f.mlv || 0) >= 2 || (f.sogo || 0) >= 2)) {
    if (R() >= 0.006 * Math.max(f.mlv || 0, f.sogo || 0)) return;
    if ((f.sogo || 0) >= 2) f.sogo--; else f.mlv--;
    return fall(s, "寺の銭の使い道をめぐって寺内が割れ、住持の座を退くことになりました。");
  }
}
function balanceYear(s) {
  if (!s.alive || s.forceDeath) return;
  const y = s.year;
  mieYear(s);
  utokuYear(s);
  lossYear(s);
  // 正長・嘉吉の徳政（貸し手の側）
  if ((y === 1428 || y === 1441) && (s.region === "kyo" || s.region === "kinai") && lender(s) && s.flags.tokuseiL !== y) { s.flags.tokuseiL = y; tokuseiLender(s); }
  // 村や国の私徳政（貸し手の側）
  else if (y >= 1428 && (s.loans || 0) > 0 && !["kyo", "kinai"].includes(s.region) && R() < 0.03) { const had = s.loans; s.loans = 0; log(s, "国じゅうで私徳政が起き、貸していた銭の証文が破り捨てられました（" + fmtW(had) + " 貫）。", "bad", "Wikipedia「徳政令」（一揆勢力や在地勢力が独自に行う私徳政もあった）"); }
  fallYear(s);
}
// 分一銭の年・押領・将軍の御成（選ぶ出来事）
function balanceBranch(s) {
  const y = s.year, f = s.flags, kinaiish = s.region === "kyo" || s.region === "kinai";
  if (TOKUSEI_Y.includes(y) && y >= 1454 && kinaiish && lender(s) && lendAmt(s) >= 1 && f.tokuseiL !== y) { f.tokuseiL = y; return chBuichi(s); }
  if (s.st === "kuge" && isOfficial(s) && s.age >= 20 && (f.oryo || 0) < 2 && R() < 0.035) return chOryo(s);
  if (s.st === "shugo" && s.sex === "m" && f.katoku && tierId(s) === "shugo" && s.region === "kyo" && y >= 1380 && y <= 1466 && s.age >= 25 && (f.onariY || -99) <= y - 10 && R() < 0.06) return chOnari(s);
  return null;
}

/* ---------------- 1年の準備（分岐点を積む） ---------------- */
function prepareYear(s) {
  const a = s.age, q = s.queue;
  s.branchThisYear = false;
  const m = s.sex === "m";
  // 取り立て（武功が次の段に届いた翌年）
  if (s.flags.risePending && (isBushiMan(s) || s.st === "ashigaru") && a >= 15) {
    const ri = riseInfo(s);
    if (ri && ri.need && !ri.rp && ri.cur >= ri.need) { q.push(chRisshin(s)); s.branchThisYear = true; } else s.flags.risePending = 0;
  } else if (a >= 15) { const rb = riseBranch(s); if (rb) { q.push(rb); s.branchThisYear = true; } } // 公家・女房・皇族・守護家・妻・町衆・馬借・漁民・芸能民・下人・僧の段
  // 元服・成人
  if (a === 12 && (isNoble(s) || (isBuke(s) && !m)) && !s.flags.genpuku && s.st === s.birthStatus) { q.push(chGenpuku(s)); s.branchThisYear = true; }
  if (a === 14 && isBuke(s) && m && !s.flags.coming && s.st === s.birthStatus) { s.flags.genpuku = 1; q.push(chComingBuke(s)); s.branchThisYear = true; }
  if (a === 15 && ["hyakusho", "gyomin", "bashaku", "machishu", "geino", "genin"].includes(s.st) && !s.flags.coming) { q.push(chComing(s)); s.branchThisYear = true; }
  // 政変
  for (const P of POLITICS) {
    if (P.y !== s.year || s.flags["pol_" + P.id] || !polAffected(s) || !polWho(s, P)) continue;
    if (polChoiceEligible(s)) { q.unshift(polChoice(s, P)); s.branchThisYear = true; }
    else if (s.age >= 6) polAuto(s, P);
  }
  if (["hyakusho", "gyomin", "bashaku", "machishu", "furo", "geino", "kokujin"].includes(s.st) && a >= 15 && !s.branchThisYear) {
    const b = regionBranch(s);
    if (b) { q.push(b); s.branchThisYear = true; }
    else if (["hyakusho", "gyomin"].includes(s.st) && s.flags.badY === s.year - 1 && s.wealth < 2 * sc(s) && (s.flags.hungerAt || -99) <= a - 6 && R() < 0.5) { s.flags.hungerAt = a; q.push(chHunger(s)); s.branchThisYear = true; }
    else if (s.st === "hyakusho" && a >= 20 && !s.flags.chosanAsked && !(s.flags.guard > 0) && R() < 0.06) { s.flags.chosanAsked = 1; q.push(chChosan(s)); s.branchThisYear = true; }
  }
  if (s.flags.funeral && a < 15) s.flags.funeral = null;
  if (!s.branchThisYear && a >= 18) { const bb = balanceBranch(s); if (bb) { q.push(bb); s.branchThisYear = true; } }
  if (!s.branchThisYear) {
    if (s.hp < 22 && s.st !== "so" && a >= 25 && !s.flags.sickAsked) { s.flags.sickAsked = 1; q.push(chSick(s)); s.branchThisYear = true; }
    else if (s.wealth < -4.5 && ["hyakusho", "gyomin", "machishu", "bashaku"].includes(s.st) && a >= 15 && (s.flags.escAsked || 0) <= a - 5) { s.flags.escAsked = a; q.push(chEscape(s)); s.branchThisYear = true; }
    else if (s.st === "genin" && a >= 14 && s.plan && s.plan.eff.escape && R() < s.plan.eff.escape) {
      q.push(branch(s, "人生の分岐点 ― 逃亡", "見張りが手薄な夜が来ました。今なら逃げられそうです。", [
        { label: "逃げる", desc: "成功すれば流れ者。失敗すれば…", apply: (st) => {
          if (R() < 0.6) { st.st = "furo"; st.region = pick(["kyo", "kinai", "togoku", "saigoku", "kyushu", "hokuriku"].filter(r => r !== st.region)); return ["逃げ切りました。" + REGION[st.region] + "で、名前を変えて暮らし始めました。"]; }
          adj(st, { hp: -15 }); addRisk(st, 0.08, "逃げそこねて", "連れ戻され、ひどく打たれました。"); return ["捕まりました。"];
        } },
        { label: "やめておく", desc: "今夜は見送る", apply: () => ["やめておきました。明日も同じ朝が来ます。"] }
      ]));
      s.branchThisYear = true;
    }
    else if (s.flags.katokuQ && !s.flags.katokuAsked && isBuke(s) && m) { s.flags.katokuAsked = 1; s.flags.katokuQ = 0; q.push(chKatoku(s)); s.branchThisYear = true; }
    else if (s.st === "shugo" && m && (tierId(s) === "shugodai") && !s.flags.gekokujo && s.year >= 1467 && a >= 25 && a <= 55 && R() < 0.12) { q.push(chGekokujo(s)); s.branchThisYear = true; }
    else if (s.st === "ashigaru" && ((s.year >= 1477 && s.year <= 1479 && (s.flags.ashiY || 0) < 1477) || s.year - (s.flags.ashiY || s.year) >= 6)) { q.push(chAshigaruEnd(s)); s.branchThisYear = true; }
    else if ((!s.married || (!s.spouseAlive && s.flags.widowedAt != null && a - s.flags.widowedAt >= 1)) && (s.st !== "so" || (s.flags.sect === "ikko" && s.sex === "m")) && a >= (s.sex === "f" ? 13 : 15) && a <= (s.marriages > 0 ? 48 : 40) && R() < marryChance(s)) { q.push(chMarry(s)); s.branchThisYear = true; }
    else if (a >= 18 && s.kin && R() < 0.06 && s.kin.some(k => k.alive && (k.rel === "父" || k.rel === "母") && k.age >= 50 && !k.cared)) { const k = s.kin.find(k => k.alive && (k.rel === "父" || k.rel === "母") && k.age >= 50 && !k.cared); k.cared = 1; q.push(chKinCare(s, k)); s.branchThisYear = true; }
    else if (s.flags.funeral && a >= 15) { const f = s.flags.funeral; s.flags.funeral = null; q.push(chFuneral(s, f)); s.branchThisYear = true; }
    else if (s.st === "hyakusho" && m && a >= 20 && !s.flags.riseAsked && s.wealth >= WS.jiza && s.year >= 1400 && (tierId(s) === "otona" || s.flags.otona || (s.loans || 0) >= 5)) { s.flags.riseAsked = 1; q.push(chRise(s)); s.branchThisYear = true; }
    else if (R() < fightP(s)) { q.push(chKassen(s)); s.branchThisYear = true; }
    else if (s.st === "hyakusho" && m && a >= 35 && s.en >= 40 && !s.flags.otona && tierId(s) !== "otona" && !s.flags.otonaAsked && R() < 0.15) { q.push(chOtonaSel(s)); s.branchThisYear = true; }
    else if (s.st === "machishu" && s.flags.shop && s.en >= 40 && s.year >= 1480 && ["kyo", "kinai"].includes(s.region) && !s.flags.gachiAsked && R() < 0.2) { q.push(chGachi(s)); s.branchThisYear = true; }
    else if (a >= 20 && a <= 45 && (s.flags.careerAskA == null || s.flags.careerAskA <= a - 8) && !["so", "ashigaru", "kouzoku"].includes(s.st) && !(s.st === "kokujin" && s.flags.rodo) && R() < 0.05) { s.flags.careerAskA = a; const b = chCareerMid(s); if (b) { q.push(b); s.branchThisYear = true; } }
    else if (a >= 14 && R() < ({ so: 0.26, kokujin: 0.24, shugo: 0.22, machishu: 0.26, genin: 0.3, kuge: 0.2, kouzoku: 0.15, bashaku: 0.28, geino: 0.3, ashigaru: 0.35, gyomin: 0.24 }[s.st] || 0.2)) {
      const yt = yearTags(s);
      const pool = SMALL.filter(e => e.when(s) && !blocked(e, yt) && !(s.flags["ev_" + e.id] && e.once));
      if (pool.length) {
        const e = wpick(pool.map(x => ({ w: (x.w == null ? 1 : x.w) / (1 + 2.5 * (s.flags["ev_" + x.id] || 0)), x }))).x;
        const b = Object.assign({ kind: "event", evId: e.id }, e.build(s));
        const prev = s.mem && s.mem[e.id];
        if (prev) b.lead += "（" + agoText(s.age - prev.a) + "にも同じようなことがあり、そのときは「" + prev.l + "」を選びました。）";
        s.flags["ev_" + e.id] = (s.flags["ev_" + e.id] || 0) + 1;
        q.push(b); s.branchThisYear = true;
      }
    }
    else if (s.st !== "so" && a >= 50 && a % 5 === 2 && R() < 0.45) {
      q.push(branch(s, "人生の分岐点 ― 出家", "数えで" + (a + 1) + "。白髪も増え、来世のことを考えるようになりました。", [
        { label: "出家する", desc: "徳↑↑ 俗世の身分は手放す", apply: (st) => shukke(st, false) },
        { label: "まだ早い", desc: "俗世にとどまる", apply: () => ["まだ早いと思いました。この時代、それなりに遅い年齢です。"] }
      ]));
      s.branchThisYear = true;
    }
    else if (s.married && !s.spouseAlive && s.flags.lastLoss === "death" && s.st !== "so" && s.flags.widowedAt === a - 1 && a >= 30 && R() < 0.5) {
      q.push(branch(s, "人生の分岐点", "連れ合いの四十九日が明けました。", [
        { label: "出家して菩提を弔う", desc: "徳↑↑", apply: (st) => shukke(st, false) },
        { label: "俗世で生きていく", desc: "再婚もありうる", apply: () => ["俗世で生きていくことにしました。"] }
      ]));
      s.branchThisYear = true;
    }
  }
  // 一人前を過ぎて家を継いだ跡取りに、一度だけ：家業を続けるか、家は守りつつ別の道に進むか
  if (s.ie && !s.flags.ieCareer && s.age === s.ie.age0 && a >= 15 && (s.flags.coming || s.flags.genpuku || s.st === "genin")) { s.flags.ieCareer = 1; const b = chIeCareer(s); if (b) q.push(b); }
  // 節目の賭け（数年に一度）
  { const kb = kakeBranch(s); if (kb) { q.push(kb); s.branchThisYear = true; } }
  q.push(() => planPrompt(s));
}
function marryChance(s) {
  if (s.st === "kouzoku" && s.sex === "f") return s.flags.dokushin ? 0 : 0.03;
  let p = 0.12 + s.en / 400 + (s.plan && s.plan.eff.marry ? s.plan.eff.marry : 0);
  if (s.flags.wantMarry) p += 0.15;
  if (s.marriages > 0) p *= 0.85;
  if (s.age > 30) p *= 0.6;
  if (s.st === "genin") p = 0.1;
  return clamp(p, 0, 0.7);
}

/* ---------------- 1年の処理 ---------------- */
function runYear(s) {
  s.risks = s.risks || [];
  s.lastRisk = riskOf(s);
  survNews(s); // 去年くぐり抜けた大きな出来事
  nameMilestones(s);
  ensurePlan(s);
  const a = s.age, e = (s.plan && s.plan.eff) || {};
  const before = { hp: s.hp, sai: s.sai, en: s.en, toku: s.toku };
  if (s.plan && a >= 3) {
    adj(s, { hp: e.hp || 0, sai: e.sai || 0, en: e.en || 0, toku: e.toku || 0 });
    if (e.risk) addRisk(s, e.risk, e.riskC, e.riskD);
    if (e.nyobo && s.sex === "f" && !s.flags.nyobo && R() < 0.03 + s.en / 800 + (s.flags.wantNyobo ? 0.06 : 0)) { s.flags.nyobo = 1; s.flags.ny = 1; rpReset(s); riseTitle(s, "女房として出仕"); log(s, "内裏の女房として仕えることになりました。内裏の台所事情は苦しく、女房たちの暮らしもつましいものです。", "rise"); }
    if (e.free && R() < e.free) { s.st = "hyakusho"; s.wealth = 0; riseTitle(s, "解き放たれる"); log(s, "長年の働きを認められ、主人から解き放たれました。今日からは、年貢を納める側です。", "rise"); }
    if (e.bu && s.st === "hyakusho" && s.sex === "m" && R() < 0.03 && s.year >= 1450) { s.st = "kokujin"; s.flags.risen = 1; s.nm.uji = s.nm.uji || pick(NM.myoji); log(s, "村の守りで名を上げ、近くの国人に取り立てられて侍になりました。名字は「" + s.nm.uji + "」。", "good", "Wikipedia「地侍」"); }
  }
  // 経済
  const d2 = STATUS[s.st];
  const hh = household(s);
  const ecoTags = yearTags(s);
  let inc, up;
  const hhMode = !!(d2.wpw && s.age >= 15);
  const tMul = tierInc(s);
  if (hhMode) { inc = d2.wpw * tMul * hh.workers * rnd(0.75, 1.25); up = hh.mouths; }
  else { inc = d2.income * tMul * rnd(0.75, 1.25) * (s.age < 15 && s.kin ? [0.72, 0.88, 1][parentsAlive(s)] : 1); up = d2.upkeep + hh.extra; }
  if (s.st === "kokujin" && s.flags.rodo) { inc = 8 * rnd(0.75, 1.25); up = 6 + hh.extra; }
  // 地侍：田も耕す侍。家族の働き手と食べる口で収支を出す（百姓より少しゆとりがある）
  else if (s.st === "kokujin" && s.age >= 15 && (tierId(s) === "jizamurai" || s.flags.risen) && !s.flags.lord) { inc = 1.7 * hh.workers * rnd(0.75, 1.25); up = hh.mouths * 1.1; }
  // 取り立てで得た知行・城館・寄親の役料、足軽大将の稼ぎ
  if (s.st === "kokujin" && !s.flags.rodo) inc += (s.flags.chigyo || 0) * 2.5 + (s.flags.shiro ? 3 : 0) + (s.flags.jushin ? 8 : 0) + daikanInc(s);
  if (s.st === "ashigaru" && s.flags.ashiTaisho) inc += 2.5;
  if (s.st === "so" && s.flags.nobleMonk) { inc = 30 * rnd(0.8, 1.2); up = 20; }
  if (s.st === "so" && s.flags.sogo) inc += [0, 6, 14, 30][s.flags.sogo];
  inc += riseIncome(s, inc);
  if (isOfficial(s)) inc += rankIncome(s.rank);
  if (isNoble(s) && s.year >= 1467) inc *= 0.8; // 応仁の乱のあと、家領の年貢はいっそう届かなくなる
  if (s.st === "shugo" && s.flags.sengoku) inc *= 1.6;
  if (s.flags.noSeedY === s.year) inc *= 0.5;
  if (s.flags.ox) inc += 0.6;
  if (s.flags.tools) inc += 0.35;
  if (s.flags.land) inc += s.flags.land * (s.st === "kokujin" ? 1.2 * sc(s) : 0.55);
  if (s.flags.otona && s.st === "hyakusho") inc += 0.5;
  if (s.st === "gyomin" && s.flags.bigboat) inc += 0.8;
  if (s.st === "machishu" && s.flags.shop) inc += 0.7;
  if (s.st === "bashaku" && s.flags.uma2) inc += 0.8;
  if (s.flags.doboshu) inc += 3;
  if (s.flags.nyobo) inc += 2;
  if (s.flags.ryoLost) inc *= Math.pow(0.7, s.flags.ryoLost);
  if (s.flags.oryo && s.st === "kuge") inc *= Math.pow(0.85, s.flags.oryo); // 家領の押領
  if (s.flags.hanzei && s.st === "kuge" && tierId(s) !== "sekke") inc *= 0.85; // 応安の半済令（摂関家の領地は例外）
  if (e.inc) inc *= (1 + e.inc);
  inc *= 1 + skillBonus(s);
  if (e.gamble) inc *= rnd(0.3, 2.0);
  if (s.flags.shutsushiStop > 0) inc *= 0.6;
  s.wealth += inc - up;
  investments(s, ecoTags);
  if (s.flags.borrowDebt) { s.wealth -= s.flags.borrowDebt; s.flags.borrowDebt = 0; }
  balanceYear(s); // 豊かになったあとの出費と損・徳政・失脚
  // 借銭（利息）
  if (s.wealth < 0 && s.st !== "genin") {
    if (!s.flags.shakusen) { s.flags.shakusen = 1; log(s, "食べる米が尽き、銭を借りました。利息は、待ってくれません。", "bad"); }
    s.wealth = Math.max(s.wealth * 1.3, -25 * sc(s));
    if (s.wealth < -1) adj(s, { hp: -2 });
  }
  if (s.st === "genin") s.wealth = 0;

  // 史実
  s.ytags = yearTags(s);
  for (const h of HIST) {
    if (!histMatch(h, s)) continue;
    if (h.t) { log(s, h.t, h.k || "hist", h.src); (s.seenHist = s.seenHist || []).push(HIST.indexOf(h)); }
    if (h.epi) epidemic(s, h.epi);
    if (h.fx) h.fx(s);
    if (s.forceDeath) break;
  }
  // 京の兵火で焼け出される（天文法華の乱は下京すべてと上京の三分の一、応仁の乱は毎年少しずつ）
  if (!s.forceDeath && s.region === "kyo" && ((s.year === 1536 && R() < 0.55) || (s.year >= 1467 && s.year <= 1477 && R() < 0.12))) burned(s);
  // 徳政の年（正長・嘉吉）：一揆に加わらなかった者の借りも、運が良ければ消える
  if (!s.forceDeath && [1428, 1441].includes(s.year) && (s.region === "kyo" || s.region === "kinai") && s.flags.tokuseiY !== s.year && s.wealth < 0 && R() < 0.35) { tokusei(s); log(s, "徳政の騒ぎで、借銭の証文がうやむやになりました。", "good"); }
  // 武家・足軽の日常の危険
  const dv = dailyViolence(s);
  if (dv) {
    const c = dv.k === "ashigaru" ? pick([["戦で討たれて", "足軽の名は、首帳にも載りません。"], ["流れ矢に当たって", "矢は、誰を狙ったわけでもありませんでした。"]]) :
      pick([["私闘で討たれて", "恨みを買った覚えは、数えきれないほどありました。"], ["待ち伏せにあって", "馬を下りた先に、相手の郎党がいました。"], ["刀傷が膿んで", "かすり傷のはずでした。"]]);
    addRisk(s, dv.p, c[0], c[1]);
  }
  // 若党の戦（その土地で戦乱がある年）
  if (s.st === "kokujin" && s.flags.rodo && s.ytags.has("war") && !s.forceDeath) {
    addRisk(s, 0.05, "主人の戦で討たれて", "若党は、主人より先に前へ出るものでした。");
    log(s, "主人に従って戦に出ました。生きて帰れただけで十分です。" + gainKo(s, 3), "bad");
  }
  // 足軽の戦
  if (s.st === "ashigaru" && !s.forceDeath) {
    if (s.ytags.has("war") || s.year >= 1467 && s.year <= 1477) addRisk(s, 0.05 * (e.war ? 0.6 : 1), "戦で討たれて", "名乗る名も、ありませんでした。");
  }
  // 政変で戦に加わった武家
  for (const P of POLITICS) if (s.flags["polWar_" + P.id] && s.year >= P.y && s.year <= (P.resolveY || P.y) && !s.forceDeath) addRisk(s, 0.04 * (e.war ? 0.7 : 1), P.title + "の戦で", "どちらの側でも、矢は同じように飛んできました。");
  if (!s.forceDeath) helpFromKin(s);
  // 政変の決着
  if (!s.forceDeath) for (const P of POLITICS) if ((P.resolveY || P.y) === s.year) polResolve(s, P);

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
  if (isBushiMan(s) && s.plan && s.plan.id === "b_hikan" && s.alive && !s.forceDeath && R() < 0.4) log(s, "主家に出仕し、被官としての務めを果たしました。" + gainKo(s, 2 + (s.flags.tsume ? 1 : 0)), "n");
  if (!s.forceDeath && s.alive) callbacks(s);
  joyYear(s); // つらい年のあとの小さな喜び
  riseYear(s);
  if (!s.flags.spendHint && a >= 15 && s.st !== "genin" && s.wealth >= 3 * sc(s)) { s.flags.spendHint = 1; log(s, "財が少し貯まってきました。画面下の「財を使う」から、いつでも使い道を選べます。", "n"); }
  if (a === 50 && !s.flags.raiseHint) {
    s.flags.raiseHint = 1;
    const d = s.toku + (s.st === "so" ? 15 : 0) + (s.flags.rinju ? 10 : 0) + (s.flags.monto ? 8 : 0);
    if (d >= 58) log(s, "寺の僧に「あなたなら極楽往生も夢ではない」と言われました。お布施の後だったので、お世辞かもしれません。", "n");
    else if (d >= 30) log(s, "寺の僧に来世の話をされました。このままなら、たぶんまた人に生まれるだろう、とのことです。極楽はもう少し先です。", "n");
    else log(s, "寺の僧があなたの顔を見て、黙って地獄の絵解きを始めました。", "bad");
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
  // 初めての一生の守り（数え15になるまでは死なない。病や災いそのものは起きる）
  if (dead && s.guardChild && a < 14) {
    s.forceDeath = null; s.hpZeroY = null; s.hp = Math.max(s.hp, 12); s.flags.guarded = (s.flags.guarded || 0) + 1;
    log(s, "危ないところでしたが、持ち直しました。", "n");
    dead = null;
  }
  if (dead) {
    const rk = s.lastRisk || { reasons: [] };
    s.lastYear = { hp: Math.round(s.hp), wealth: s.wealth, tags: [...(s.ytags || [])], reasons: rk.reasons, level: rk.level };
    s.alive = false; s.cause = dead.cause; s.causeDesc = dead.desc;
    log(s, "数えで" + (a + 1) + "、" + deathPhrase(dead.cause) + "。", "death");
  }
  if (s.alive) { hardMark(s); survTrack(s); if (s.yearLogs.some(l => l.k === "rise")) s.flags.rises = (s.flags.rises || 0) + 1; if (s.flags.rises) { const ri = riseInfo(s); if (ri && !ri.next) s.flags.topReached = 1; } }
  s.risks = [];
  s.delta = { hp: s.hp - before.hp, sai: s.sai - before.sai, en: s.en - before.en, toku: s.toku - before.toku };
}

// 「〜で」「〜て」で終わる死因は「により」を挟まない（「傷が膿んで死去」）
function deathPhrase(c) { return /[でて]$/.test(c || "") ? c + "死去" : c + "により死去"; }

/* ---------------- 今年の危うさ（見積もり）と養生 ---------------- */
function riskOf(s) {
  if (!s.alive) return { p: 0, level: 0, reasons: [] };
  const a = s.age, tags = yearTags(s), reasons = [];
  if (s.hp <= 0) return { p: 1, level: 3, label: "とても危うい", reasons: ["体が尽きている"] };
  let p = baseHazard(a) * STATUS[s.st].haz * hpMult(s);
  if (a < 5) reasons.push("幼さ");
  else if (a >= 50) reasons.push("老い");
  if (s.hp < 30) reasons.push("体の弱り");
  const e = (s.plan && s.plan.eff) || {};
  if (e.risk) { p += e.risk; reasons.push("過ごし方（" + (e.riskC || "危険な仕事") + "）"); }
  const dv = dailyViolence(s);
  if (dv) { p += dv.p; reasons.push(dv.k === "ashigaru" ? "足軽の暮らし" : "武士の私闘"); }
  if (tags.has("epidemic")) { p += s.flags.abata ? 0.02 : 0.06; reasons.push("疫病の流行"); }
  if (tags.has("famine")) { p += poorOf(s) ? 0.07 : 0.01; reasons.push("飢饉"); }
  if (tags.has("war")) { p += isBuke(s) || s.st === "ashigaru" ? 0.06 : 0.015; reasons.push("戦乱"); }
  if (tags.has("disaster")) { p += 0.02; reasons.push("災害"); }
  if (s.wealth < -1 && s.st !== "genin") { p += 0.01; reasons.push("借銭と飢え"); }
  if (s.sex === "f" && s.married && s.spouseAlive && a >= 14 && a <= 42) { p += 0.004; reasons.push("お産"); }
  const level = p < 0.015 ? 0 : p < 0.035 ? 1 : p < 0.07 ? 2 : 3;
  return { p, level, label: ["穏やか", "やや危うい", "危うい", "とても危うい"][level], reasons };
}
function yojoInfo(s) {
  if (!s.alive || s.age < 6) return null;
  const upper = isNoble(s) || isBuke(s);
  const cost = s.st === "genin" ? 0 : (upper ? 2 * sc(s) : 0.6);
  const label = s.st === "so" ? "経を読み、身を慎む" : s.st === "genin" ? "隙を見て体を休める" : upper ? "医師を呼んで養生する" : "薬草を煎じて養生する";
  return { cost, label, done: s.flags.yojoYear === s.year, can: s.flags.yojoYear !== s.year && (cost === 0 || s.wealth >= cost) };
}
function yojo(s) {
  const y = yojoInfo(s);
  if (!y || !y.can) return null;
  s.flags.yojoYear = s.year;
  s.wealth -= y.cost;
  const know = s.st === "genin" ? 0 : Math.floor(s.sai / 25);
  adj(s, { hp: (s.st === "genin" ? 3 : 6) + know });
  if (s.st === "genin" && R() < 0.3) adj(s, { hp: -4 });
  const t = s.st === "genin" ? (R() < 0.3 ? "隙を見て休もうとしましたが、見つかって叱られました。" : "隙を見て、少し体を休めました。") :
    s.st === "so" ? "経を読み、身を慎んで過ごしました。" : y.cost > 1 ? "医師を呼び、明から渡った薬を飲んで、しばらく体を休めました。" : "山で採れた薬草を煎じて飲み、しばらく体を休めました。" + (know >= 2 ? "どの草が効くか、あなたはよく知っています。" : "");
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
  if (eff.ko) out.push("武功を得やすい");
  if (eff.risk) out.push("命の危険あり");
  return out.length ? "1年ごとに " + out.join("・") : "特に変化なし";
}
// 禅僧の出世（諸山 → 十刹 → 五山の住持）
function monkPromote(s) {
  if (s.st !== "so" || s.flags.shido || s.sex !== "m" || s.flags.sect !== "zen") return;
  const lv = s.flags.sogo || 0;
  if (lv >= 3) return;
  const e = (s.plan && s.plan.eff) || {};
  const p = (0.006 + s.en / 2500 + s.sai / 4000 + (s.flags.nobleMonk ? 0.03 : 0) + (e.promo || 0)) * (lv === 0 ? 1 : 0.6);
  if (R() < p) {
    s.flags.sogo = lv + 1;
    adj(s, { en: 6 });
    log(s, SOI[lv + 1] + "に任じられました。禅寺にも格付けがあり、五山を頂点に、十刹、諸山と続きます。", "good", "Wikipedia「十刹」（五山に次ぎ、諸山の上に位置する寺格）");
  }
}
function promote(s) {
  if (s.st === "kouzoku") return;
  const cap = Math.min(rankCap(s), KUGE_BAND[s.flags.kg || 0]);
  const e = (s.plan && s.plan.eff) || {};
  let p = 0.08 + (s.en + s.sai) / 1000 + (e.promo || 0);
  if (s.rank >= 14) p *= 0.4;
  if (s.flags.shutsushiStop > 0 || s.flags.zaikoku || s.flags.kado) p *= 0.3;
  if (s.rank >= cap) p = 0;
  if (R() < clamp(p, 0, 0.5)) {
    s.rank++;
    if (s.rank === 14) log(s, RANKS[s.rank] + "に叙され、公卿の仲間入りを果たしました。位は上がりましたが、家領の年貢は上がりません。", "good");
    else log(s, RANKS[s.rank] + "に昇りました。", "good");
  } else if (R() < 0.05) log(s, "今年も、望んだ官職には別の人がつきました。その人は、武家に太刀を贈ったそうです。", "bad");
}

function family(s) {
  if (s.married && s.spouseAlive) {
    if (R() < 0.022 + (s.age > 45 ? 0.02 : 0)) {
      s.spouseAlive = false; s.flags.widowedAt = s.age; s.flags.lastLoss = "death"; s.flags.spouseDeaths = (s.flags.spouseDeaths || 0) + 1;
      log(s, (s.sex === "m" ? "妻" : "夫") + "の「" + spouseName(s) + "」が亡くなりました。", "bad"); adj(s, { hp: -3 });
      if (s.sex === "f" && s.age >= 20 && (isBuke(s) || isNoble(s))) { if (!s.flags.goken && !s.flags.gokeDone) s.flags.gokeQ = 1; s.wealth += sc(s) * rnd(0.5, 2); log(s, "後家として、夫の家の財の一部を預かることになりました。家は、子が継ぎます。", "n"); }
      s.flags.funeral = { who: (s.sex === "m" ? "妻" : "夫") + "の「" + spouseName(s) + "」", kind: "spouse" };
    } else if (s.age < 45 && s.st !== "genin" && R() < 0.012) {
      s.spouseAlive = false; s.flags.widowedAt = s.age; s.flags.lastLoss = "divorce";
      log(s, s.sex === "f" ? "夫から離縁を言い渡され、実家に戻りました。" : "妻が、実家に帰ったきり戻ってきません。離縁です。", "bad");
      adj(s, { en: -2 });
    } else {
      const fertile = s.sex === "f" ? (s.age >= 14 && s.age <= 42) : (s.age >= 16 && s.age <= 60);
      const monkOk = s.st !== "so" || s.flags.sect === "ikko";
      if (fertile && monkOk && s.children.length < 12 && R() < 0.27) {
        const sex = R() < 0.5 ? "m" : "f";
        const cSt = ["ashigaru", "furo", "so"].includes(s.st) ? "hyakusho" : (s.st === "kouzoku" ? "kuge" : s.st);
        const fatherNm = s.sex === "m" ? s.nm : (s.spouse && s.spouse.nm);
        const ord = s.children.filter(c => c.sex === sex).length;
        const used = s.children.map(c => c.nm && (c.nm.child || c.nm.kana || c.nm.call)).filter(Boolean);
        const fk = fatherNm && (fatherNm.kana || "");
        const famUji = (fatherNm && fatherNm.uji) || (s.nm && s.nm.uji) || "";
        const cnm = makeName(cSt, sex, s.year, s.region, { uji: famUji || undefined, tsuji: fatherNm && (fatherNm.tsuji || (fatherNm.adult || "")[0]), call: NM.hime[Math.min(ord, 9)], ord, fatherKana: fk || undefined, avoid: used, tier: tierId(s) || undefined });
        if (famUji && !["genin"].includes(cSt) && (isBuke(s) || isNoble(s))) cnm.uji = famUji;
        s.children.push({ y: s.year, sex, alive: true, nm: cnm });
        const n = s.children.length;
        const cName = "名は「" + nameOf(cnm, 0, sex) + "」。";
        if (s.sex === "f") {
          log(s, kanjiNum(n) + "人目の子（" + (sex === "m" ? "男" : "女") + "）を産みました。" + cName, "good");
          if (R() < 0.016 * hpMult(s)) addRisk(s, 1, "お産", "産屋の外では、山伏が祈っていました。祈りは、届きませんでした。");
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
    if (R() < baseHazard(ca) * 0.95 * (STATUS[s.st].haz || 1)) {
      c.alive = false; c.dieAge = ca;
      log(s, kanjiNum(i + 1) + "人目の子「" + childName(c, s.year) + "」が、数えで" + kazoe(ca + 1) + "で亡くなりました。", "bad");
      if (ca >= 5 && !c.out) s.flags.funeral = { who: "子の「" + childName(c, s.year) + "」", kind: "child" };
      adj(s, { hp: -2 });
    }
  });
  // 武家・公家の男の子の元服（実名を名乗る）
  s.children.forEach((c, i) => {
    if (!c.alive || c.sex !== "m" || !c.nm || c.nm.adult || !c.nm.tsuji) return;
    if (s.year - c.y >= 14) {
      const old = c.nm.child;
      c.nm.adult = twoChars(null, c.nm.tsuji, s.st === "kuge" ? NM.kugeSecond : NM.bukeSecond);
      log(s, kanjiNum(i + 1) + "人目の子「" + old + "」が元服し、「" + (c.nm.uji ? c.nm.uji + " " : "") + c.nm.adult + "」と名乗りました。", "good");
    }
  });
  kidsYear(s);
  if (!["so", "genin", "ashigaru"].includes(s.st)) {
    const grown = s.children.filter(c => c.alive && !c.out && s.year - c.y >= 15);
    if (!s.children.some(c => c.alive && c.heir) && !grandHeir(s)) {
      // 跡取りの子が亡くなっていて、その子（嫡孫）が生きていれば、嫡孫を跡取りにする（尼子晴久の例）
      const dead = s.children.find(c => !c.alive && c.heir && (c.kids || []).some(g => g.alive));
      if (dead) {
        const g = dead.kids.filter(g => g.alive).sort((a, b) => (a.sex === "m" ? 0 : 1) - (b.sex === "m" ? 0 : 1) || a.y - b.y)[0];
        g.heir = 1;
        log(s, "亡くなった子「" + childName(dead, dead.y + dead.dieAge) + "」の子、孫の「" + childName(g, s.year) + "」を跡取り（嫡孫）と決めました。" + (s.year - g.y < 10 ? "まだ幼いので、それまではあなたが家を守ります。" : ""), "n", SRC_CHAKUSON);
      } else if (grown.length) {
        const h = grown.find(c => c.sex === "m") || grown[0];
        h.heir = 1;
        const n = s.children.indexOf(h) + 1;
        log(s, kanjiNum(n) + "人目の子「" + childName(h, s.year) + "」を跡取りと決めました。" + (h.sex === "f" ? "婿を取って、家を継がせます。" : ""), "n");
      }
    }
    s.children.forEach((c, i) => {
      if (!c.alive || c.out || c.heir || c.sex === "f") return; // 娘は、嫁ぐときに家を出る（kidsYear）
      const ca = s.year - c.y;
      if (ca >= 16 && R() < 0.25) {
        c.out = 1;
        log(s, kanjiNum(i + 1) + "人目の子「" + childName(c, s.year) + "」が独立して、自分の所帯を持ちました。食べる口が一つ減りました。", "n");
      }
    });
  }
}
/* ---- 子の一生（裏で進む）：結婚・孫の誕生と死（docs/ie.md 8） ----
   結婚の年と起こりやすさ・子の生まれやすさ・死にやすさは、あなた自身の結婚・出産と同じ水準にしている
   （結婚の話は女は数え14、男は数え16から。夫婦でいれば年に27%で子が生まれ、子の死にやすさは年齢別の死亡率に身分の係数をかけたもの） */
const SRC_CHAKUSON = "Wikipedia「尼子晴久」（尼子経久の嫡男・政久が1518年に陣没したため、政久の子の晴久が祖父経久の世子に繰り上がり、1537年に家督を継いだ）";
function kidSt(s) { return ["ashigaru", "furo", "so"].includes(s.st) ? "hyakusho" : (s.st === "kouzoku" ? "kuge" : s.st); }
function grandHeir(s) { for (const c of s.children) for (const g of c.kids || []) if (g.heir && g.alive) return { c, g }; return null; }
function relOf(c) { return c.sex === "m" ? "息子" : "娘"; }
function childMarry(s, c, quiet) {
  const again = !!c.married;
  const sp = adultNm(kidSt(s), c.sex === "m" ? "f" : "m", c.y + (c.sex === "m" ? 3 : -3), s.region, { ord: Math.floor(R() * 3) });
  c.married = true; c.spAlive = true; c.spNm = sp; c.spouse = nameOf(sp, 30, c.sex === "m" ? "f" : "m"); c.mY = s.year;
  const muko = c.sex === "f" && c.heir;
  if (c.sex === "f" && !c.heir) c.out = 1;
  if (!quiet) log(s, relOf(c) + "の「" + childName(c, s.year) + "」が" + (muko ? "婿を迎えました" : c.sex === "f" ? (again ? "再び嫁ぎました" : "嫁いでいきました") : (again ? "新しい連れ合いを迎えました" : "嫁を迎えました")) + "。相手は「" + c.spouse + "」。", "n");
}
function kidsYear(s) {
  const hz = STATUS[s.st].haz || 1, cst = kidSt(s);
  s.children.forEach((c) => {
    if (!c.alive) return;
    const ca = s.year - c.y;
    c.kids = c.kids || [];
    // 孫の死
    c.kids.forEach((g) => {
      if (!g.alive) return;
      const ga = s.year - g.y;
      if (ga <= 0) return;
      if (R() < baseHazard(ga) * 0.95 * hz) {
        g.alive = false; g.dieAge = ga;
        if (ga >= 1 || R() < 0.5) log(s, relOf(c) + "の「" + childName(c, s.year) + "」の子、孫の「" + childName(g, s.year) + "」が、数えで" + kazoe(ga + 1) + "で亡くなりました。", "bad");
      }
      if (g.alive && g.sex === "m" && g.nm && g.nm.tsuji && !g.nm.adult && s.year - g.y >= 14) g.nm.adult = twoChars(null, g.nm.tsuji, s.st === "kuge" ? NM.kugeSecond : NM.bukeSecond);
    });
    if (c.tera || c.sold || c.hitojichi) return; // 寺に入った子・売った子・人質の子は、ここでは数えない
    // 連れ合いの死
    if (c.married && c.spAlive && R() < 0.02 + (ca > 45 ? 0.02 : 0)) { c.spAlive = false; c.widY = s.year; }
    // 結婚（初婚は女は数え14、男は数え16から。連れ合いを亡くしたら、翌年から再婚もありうる）
    const minA = c.sex === "f" ? 13 : 15;
    if ((!c.married || (!c.spAlive && s.year - c.widY >= 1 && ca <= 45)) && ca >= minA && ca <= 40) {
      let p = s.st === "genin" ? 0.1 : (c.sex === "f" ? (ca >= 15 ? 0.25 : 0.12) : 0.16);
      if (ca > 30) p *= 0.6;
      if (c.married) p *= 0.85;
      if (R() < p) childMarry(s, c);
    }
    // 孫の誕生（妻の年で数える。夫が子のときは、妻は三つ年下とする）
    if (c.married && c.spAlive && c.kids.length < 12) {
      const wa = c.sex === "f" ? ca : ca - 3;
      if (wa >= 14 && wa <= 42 && ca <= 60 && R() < 0.27) {
        const sex = R() < 0.5 ? "m" : "f", ord = c.kids.filter(x => x.sex === sex).length;
        const used = c.kids.map(x => x.nm && (x.nm.child || x.nm.kana || x.nm.call)).filter(Boolean);
        const inner = c.sex === "m" || (c.heir && !c.out); // 息子の子と、婿を取った娘の子は家の孫（内孫）
        const fnm = c.sex === "m" ? c.nm : c.spNm;
        const fuji = inner ? c.nm && c.nm.uji : fnm && fnm.uji; // 家の孫は家の名字、外孫は嫁ぎ先の名字
        const nm = makeName(cst, sex, s.year, s.region, { uji: fuji || undefined, tsuji: fnm ? (fnm.tsuji || (fnm.adult || "")[0]) || undefined : undefined, call: NM.hime[Math.min(ord, 9)], ord, fatherKana: fnm && fnm.kana || undefined, avoid: used });
        if (fuji && (isBuke(s) || isNoble(s))) nm.uji = fuji;
        c.kids.push({ y: s.year, sex, alive: true, nm });
        const first = !s.children.some(x => x !== c && (x.kids || []).length) && c.kids.length === 1;
        if (first || R() < 0.5) log(s, (first ? "はじめての孫が生まれました。" : "孫が生まれました。") + relOf(c) + "の「" + childName(c, s.year) + "」の子（" + (sex === "m" ? "男" : "女") + "）で、名は「" + nameOf(nm, 0, sex) + "」。", "good");
        if (c.sex === "f" && R() < 0.016) { c.alive = false; c.dieAge = ca; c.cause = "お産"; log(s, "娘の「" + childName(c, s.year) + "」が、お産のあと、そのまま亡くなりました。", "bad"); }
        else if (c.sex === "m" && R() < 0.016) { c.spAlive = false; c.widY = s.year; }
      }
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
    rank: s.rank, ryo: s.flags.ryoLost || 0, sogo: s.flags.sogo || 0, katoku: !!s.flags.katoku, sengoku: !!s.flags.sengoku, monto: !!s.flags.monto };
}
const ST_TITLE = { machishu: "京に出る", so: "出家", kokujin: "侍として", ashigaru: "足軽に", furo: "流れ者に", genin: "下人に", hyakusho: "百姓として", geino: "芸の世界へ", bashaku: "馬借に" };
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
  if (n.st !== p.st) add(9, ST_TITLE[n.st] || "身分が変わる", find(/出家|足軽|若党|侍|逃げ|抜け出|身を差し出|百姓|解き放|奉公|馬借|遊女|請け出|京へ/) || real.find(l => l.k === "choice"));
  const own = (re) => real.find(l => re.test(l.t) && !/人目の子|子「/.test(l.t));
  if (s.age >= 10 && s.age <= 20 && own(/元服|成人|一人前|若衆/)) add(7, own(/元服/) ? "元服" : "一人前に", own(/元服|成人|一人前|若衆/));
  if (n.marriages > p.marriages) add(8, n.marriages > 1 ? "再婚" : "結婚", real.find(l => /夫婦|所帯|嫁|結婚|請け出/.test(l.t) && !/^(息子|娘)の「|孫/.test(l.t)));
  if (n.kids > p.kids) { if (find(/人目の子（/)) add(p.kids === 0 ? 8 : 4, p.kids === 0 ? "はじめての子" : (n.kids) + "人目の子", find(/人目の子（/)); else if (find(/養子/)) add(6, "養子を迎える", find(/養子/)); }
  if (n.spDeaths > p.spDeaths) add(7, "連れ合いとの別れ", find(/(夫|妻|連れ合い).*(亡くな|死)/));
  if (n.kidDeaths > p.kidDeaths) add(6, "子との別れ", find(/子「[^」]*」が.*亡くな/));
  if (n.kinDeaths > p.kinDeaths) add(4, "親との別れ", find(/(父|母).*が.*亡くな/));
  if (n.rank >= 14 && p.rank < 14) add(8, "公卿に", find(/公卿/));
  if (n.ryo > p.ryo) add(8, "所領を失う", find(/所領/));
  if (n.sogo > p.sogo) add(6, "住持に", find(/住持/));
  if (n.katoku && !p.katoku) add(7, "家督を継ぐ", find(/家督/));
  if (n.sengoku && !p.sengoku) add(9, "下剋上", find(/国を手に入れ|下剋上/));
  if (n.monto && !p.monto) add(5, "講に入る", find(/講|門徒|一揆/));
  const riseL = real.find(l => l.k === "rise");
  if (riseL) add(8, s.flags.riseT || (/おとなに選ばれ/.test(riseL.t) ? "おとなに選ばれる" : /月行事/.test(riseL.t) ? "月行事を務める" : "取り立て"), riseL);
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
    if (!first || /^(また|今年も|今年もまた|この|財が増える)/.test(first) || first.length < 4) continue;
    l.t = (n >= 2 ? "今年もまた、" : "また、") + first + "。";
    l.src = undefined;
  }
}
/* ---------------- 後日談：過去の選択が、何年か後に返ってくる ---------------- */
function agoText(d) { return d <= 1 ? "去年" : kanjiNum(d) + "年前"; }
function yearsAgo(s, m) { return agoText(s.age - m.a); }
function hardYear(s) { const t = s.ytags || new Set(); return t.has("famine") || t.has("bad_harvest") || t.has("drought") || t.has("flood") || t.has("disaster"); }
const CALLBACKS = [
  { id: "tabiso_y", ev: "tabiso", opt: "泊めて食べさせる", gap: 3, p: 0.12, when: (s) => s.st !== "genin", fx: (s, m) => { adj(s, { toku: 2, en: 2 }); log(s, yearsAgo(s, m) + "に泊めた旅の僧が、また通りかかりました。あのときの礼だと言って、家の前で経を読んでいきました。近所の人も、手を合わせていました。", "good"); } },
  { id: "tabiso_n", ev: "tabiso", opt: "追い返す", gap: 3, p: 0.08, fx: (s, m) => { adj(s, { toku: -1 }); log(s, yearsAgo(s, m) + "に追い返した僧が、近ごろ評判の聖になっているそうです。会いに行く気には、なれません。", "n"); } },
  { id: "mizu_y", ev: "mizu", opt: "水を譲る", gap: 2, p: 0.7, when: hardYear, fx: (s, m) => { adj(s, { w: 0.8 * sc(s), hp: 3 }); log(s, "不作の年です。" + yearsAgo(s, m) + "に水を譲った隣の家が、「あのときのお返しだ」と米を少し分けてくれました。", "good"); } },
  { id: "mizu_n", ev: "mizu", opt: "夜中にこっそり水を引く", gap: 2, p: 0.7, when: hardYear, fx: (s, m) => { adj(s, { hp: -3, en: -2 }); log(s, "不作の年です。隣の家は、" + yearsAgo(s, m) + "の水のことを忘れていませんでした。米を分けてくれる家は、ありませんでした。", "bad"); } },
  { id: "kanbyo_y", ev: "kanbyo", opt: "看病する", gap: 2, p: 0.5, when: (s) => s.hp < 45, fx: (s, m) => { adj(s, { hp: 7, en: 1 }); log(s, "熱で寝込みました。" + yearsAgo(s, m) + "にあなたが看病した隣の家の者が、今度は粥を作りに来てくれました。", "good"); } },
  { id: "kanbyo_n", ev: "kanbyo", opt: "うつるのを恐れて近づかない", gap: 2, p: 0.5, when: (s) => s.hp < 45, fx: (s, m) => { adj(s, { en: -1 }); log(s, "熱で寝込みました。隣の家は、戸を閉めたままです。" + yearsAgo(s, m) + "のあなたと、同じです。", "bad"); } },
  { id: "kitsune_y", ev: "kitsune", opt: "逃がしてやる", gap: 2, p: 0.06, when: (s) => s.age >= 15 && s.age < 45, fx: (s, m) => { adj(s, { en: 1 }); log(s, "ある夕暮れ、見知らぬ" + (s.sex === "m" ? "女" : "旅の女") + "が一夜の宿を求めてきました。" + yearsAgo(s, m) + "に逃がした狐のことを、少しだけ思い出しました。女は、朝には消えていました。", "n"); } },
  { id: "tairyo_y", ev: "tairyo", opt: "浦の皆で均等に分ける", gap: 2, p: 0.6, when: (s) => s.st === "gyomin" && hardYear(s), fx: (s, m) => { adj(s, { w: 0.6, hp: 3 }); log(s, "不漁の年です。" + yearsAgo(s, m) + "の大漁を分け合った浦の者たちが、少しずつ魚を回してくれました。", "good"); } },
  { id: "tairyo_n", ev: "tairyo", opt: "自分の取り分を多くする", gap: 2, p: 0.6, when: (s) => s.st === "gyomin" && hardYear(s), fx: (s, m) => { adj(s, { en: -2 }); log(s, "不漁の年です。浦の者たちは、" + yearsAgo(s, m) + "の大漁の取り分のことを覚えていました。", "bad"); } },
  { id: "kusu_y", ev: "kusu", opt: "少しくすねる", gap: 1, p: 0.15, when: (s) => s.st === "genin", fx: (s, m) => { adj(s, { hp: -5, en: -2 }); log(s, yearsAgo(s, m) + "に台所の米をくすねたことが、今になって知られました。主人の家の帳面は、思ったより細かかったのです。", "bad"); } },
  { id: "kusu_n", ev: "kusu", opt: "我慢する", gap: 1, p: 0.12, when: (s) => s.st === "genin", fx: (s, m) => { adj(s, { en: 3 }); log(s, "台所の米が減っていると騒ぎになり、下人が皆疑われました。" + yearsAgo(s, m) + "にひもじさを我慢したあなたは、疑われずに済みました。", "good"); } },
  { id: "tsukai_y", ev: "tsukai", opt: "急いで行く", gap: 2, p: 0.15, when: (s) => s.st === "genin", fx: (s, m) => { adj(s, { en: 3 }); s.flags.trusted = 1; log(s, "主人が、" + yearsAgo(s, m) + "の急ぎの使いを覚えていました。「あれは足が速い」。大事な使いを任されるようになりました。", "good"); } },
  { id: "ochi_y", ev: "ochimusha", opt: "かくまう", gap: 3, p: 0.12, when: (s) => s.alive, fx: (s, m) => { adj(s, { w: 1.5 * sc(s), en: 3 }); log(s, yearsAgo(s, m) + "にかくまった侍が、今は国人になって、礼の品を届けてきました。太刀が一振りと、米が十俵。名乗りを聞いても、顔は思い出せませんでした。", "good"); } },
  { id: "ochi_n", ev: "ochimusha", opt: "村の者と鎧を剥ぐ", gap: 2, p: 0.1, fx: (s, m) => { log(s, yearsAgo(s, m) + "に討った落ち武者の一族が、仇を探して村の近くを回っているそうです。剥いだ鎧は、もう売ってしまいました。", "bad"); addRisk(s, 0.01, "落ち武者の一族の仇討ちで", "名を名乗る前に、斬りかかってきました。"); } },
  { id: "touya_y", ev: "touya", opt: "引き受ける", gap: 2, p: 0.3, when: (s) => vill(s), fx: (s, m) => { adj(s, { en: 3 }); log(s, "寄合で、あなたの席がひとつ上座に移りました。" + yearsAgo(s, m) + "に頭屋を務めたことを、皆が覚えていました。", "good"); } },
  { id: "nusu_n", ev: "nusubito", opt: "米を少し持たせて逃がす", gap: 3, p: 0.1, fx: (s, m) => { adj(s, { toku: 2 }); log(s, "隣の村から、米俵がひとつ、黙って戸口に置かれていました。" + yearsAgo(s, m) + "の夜のことを、思い出しました。", "good"); } },
  { id: "minou_y", ev: "minou", opt: "肩代わりしてやる", gap: 2, p: 0.5, when: hardYear, fx: (s, m) => { adj(s, { w: 0.6 * sc(s), hp: 3 }); log(s, "不作の年です。" + yearsAgo(s, m) + "に年貢を肩代わりした隣の家が、今年はあなたの分を少し出してくれました。", "good"); } },
  { id: "kou_y", ev: "kou", opt: "講に入る", gap: 2, p: 0.4, when: hardYear, fx: (s, m) => { adj(s, { hp: 4, w: 0.3 }); log(s, "不作の年です。講の仲間が、道場に米を持ち寄り、困っている家に分けました。あなたの家にも回ってきました。", "good"); } },
  { id: "negaeri_y", ev: "negaeri", opt: "寝返る", gap: 3, p: 0.15, when: (s) => isBuke(s), fx: (s, m) => { adj(s, { en: -4 }); log(s, "新しい主家の評定で、" + yearsAgo(s, m) + "の寝返りのことを持ち出されました。「一度裏切る者は、二度裏切る」と。", "bad"); } },
  { id: "hitojichi_y", ev: "hitojichi", opt: "子を差し出す", gap: 6, p: 0.3, when: (s) => s.children.some(c => c.hitojichi && c.alive), fx: (s, m) => { const c = s.children.find(c => c.hitojichi && c.alive); c.out = 0; adj(s, { en: 3 }); log(s, yearsAgo(s, m) + "に人質に出した子「" + childName(c, s.year) + "」が、戻ってきました。主家の城で育った子は、あなたより主家の作法をよく知っていました。", "n"); } },
  { id: "deshi_y", ev: "deshi", opt: "弟子にする", gap: 5, p: 0.2, when: (s) => s.st === "so", fx: (s, m) => { adj(s, { en: 3, toku: 2 }); log(s, yearsAgo(s, m) + "に弟子にした子が、一人前の僧になりました。経の節回しが、あなたにそっくりです。", "good"); } },
  { id: "koibumi_y", ev: "koibumi", opt: "返事を書く", gap: 0, p: 0.5, when: (s) => s.married && s.flags.marryAge != null && s.mem.koibumi && s.flags.marryAge >= s.mem.koibumi.a && s.flags.marryAge - s.mem.koibumi.a <= 3, fx: (s, m) => { log(s, "今の連れ合いが、" + yearsAgo(s, m) + "の文の主だったことを、ふと思い出しました。あのとき書き写した小歌を、相手はまだ覚えています。あなたは、覚えていません。", "n"); } },
  // 釣り合いの調整で足した出来事の後日談
  { id: "oryo_y", ev: "oryo", opt: "幕府に訴え、礼銭を積んで遵行を頼む", gap: 4, p: 0.15, when: (s) => s.st === "kuge" && (s.flags.oryo || 0) < 2, fx: (s, m) => { s.flags.oryo = (s.flags.oryo || 0) + 0.5; log(s, yearsAgo(s, m) + "に遵行の書状で取り戻した荘園に、また国人の手の者が入り込みました。書状は、二度目にはもう効きません（毎年の実り↓）。", "bad", SRC_SHUGOUKE); } },
  { id: "oryo_n", ev: "oryo", opt: "あきらめる", gap: 6, p: 0.08, when: (s) => s.st === "kuge", fx: (s, m) => { adj(s, { w: 0.5 * sc(s) }); log(s, yearsAgo(s, m) + "に押領された荘園の国人から、思い出したように少しだけ年貢が届きました。添え状には「ご無沙汰を」とだけありました。", "good"); } },
  { id: "onari_no", ev: "onari", opt: "病と称して、御成を辞退する", gap: 2, p: 0.25, when: (s) => s.st === "shugo", fx: (s, m) => { adj(s, { w: -1.5 * sc(s), en: -2 }); log(s, "幕府の普請の役が、あなたの家に重く割り当てられました。奉行人は、" + yearsAgo(s, m) + "の御成の辞退のことを、口にはしませんでした。", "bad"); } },
  { id: "onari_y", ev: "onari", opt: "猿楽を催し、盛大にもてなす", gap: 2, p: 0.2, when: (s) => s.st === "shugo", fx: (s, m) => { adj(s, { en: 3 }); log(s, yearsAgo(s, m) + "の御成で猿楽を舞った大夫が、あなたの屋敷の名を、ほかの大名家でも口にしているそうです。安くない宣伝でした。", "good"); } },
  { id: "buichi_n", ev: "buichi", opt: "何もしない", gap: 3, p: 0.25, when: (s) => (s.loans || 0) > 0, fx: (s, m) => { s.loans *= 0.7; log(s, yearsAgo(s, m) + "の徳政で証文を失って以来、借り手たちは、徳政の噂が立つたびに返済を渋るようになりました。", "bad", SRC_BUICHI); } },
  { id: "buichi_y", ev: "buichi", opt: "分一銭を納めて、証文を守る", gap: 3, p: 0.2, when: (s) => s.st === "machishu", fx: (s, m) => { adj(s, { en: -2 }); log(s, yearsAgo(s, m) + "に分一銭を納めて証文を守った土倉として、町の評判は「徳政も効かない蔵」です。次の一揆の目印にならなければよいのですが。", "n"); } },
  { id: "hitokai_y", ev: "hitokai", opt: "子を売る", gap: 4, p: 0.15, fx: (s, m) => { adj(s, { toku: 1, hp: -2 }); log(s, "旅の者から、" + yearsAgo(s, m) + "に売った子に似た者を、遠くの町で見かけたと聞きました。確かめるすべは、ありません。", "n"); } }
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
function choose(s, idx) {
  const c = s.queue.shift();
  if (!c) return [];
  const o = c.options[idx];
  if (!o || o.disabled) { s.queue.unshift(c); return null; }
  const lines = o.apply(s) || [];
  if (c.evId) (s.mem = s.mem || {})[c.evId] = { l: o.label, a: s.age, y: s.year };
  // 戦いを伴う出来事の選択には武功がつく
  const KO_EV = { sakaime: [3, 0, 0], youchi: [3, 0], negaeri: [0, 2, 0], gkassen: [2, 0], honganji: [4, 0] };
  if (c.evId && KO_EV[c.evId] && KO_EV[c.evId][idx] && s.alive && lines.length) lines[lines.length - 1] += gainKo(s, KO_EV[c.evId][idx]);
  // 選んだ結果がしくじりだったときは、apply の側で記録の種類と出典を差しかえる（_k・_src）
  const src = s.flags._src || o.src || c.src, kk = s.flags._k || o.k || "choice";
  delete s.flags._k; delete s.flags._src;
  s.pendingLogs = (s.pendingLogs || []).concat(lines.map((t, i) => ({ age: s.age, year: s.year, t, k: kk, src: i === lines.length - 1 ? src : undefined })));
  return lines;
}

/* ---------------- 手触り：節目の賭け・時代の小さな出来事・小さな喜び・くぐり抜けたもの・めあて ----------------
   - 節目の賭け（KAKE）：数年に一度、生まれ・年齢・土地・年に合った重い選択。賭けるものと起こりうることを選択肢に書く。
     結果はその場のものと、何年か後に後日談（CALLBACKS）で返ってくるものを混ぜる。財は膨らみすぎないよう、期待値はほぼ五分。
   - 時代の小さな出来事：迷い犬・旅の僧・法会のあとの宴などの汎用の話の出る重みを下げ、室町らしい話を足す。
   - 小さな喜び（JOYS）：つらい年のあとに来やすい。財はほとんど動かさず、縁・徳・体を少しだけ。
   - くぐり抜けたもの（SURV）：名のある飢饉・戦乱・地震・疫病・土一揆と、火事・戦。翌年に一行を出し、過去帳と綴りに残す。 */
const SRC_CHIGO = "Wikipedia「稚児」（学問や躾のために寺院に預けられた少年。僧が学問を教え、芸事や日々の生活を躾けた。禅宗では喝食と呼ばれた）";
const SRC_ERA = "Wikipedia「寺子屋」（天文24年＝1555年の越前国江良浦の古文書には、この地に「いろは字」を「見る者」がいなかったので、旅の僧に家を与えて滞在させたとある）";
const SRC_UTOKUNIN = "Wikipedia「有徳人」（中世の富裕層の呼称。富裕層の人々は神仏から貪欲を責められることを恐れ、あるいは功徳を得るために寺社へ喜捨した）／「寛正の飢饉」（時宗の願阿弥が六角堂の南に舎屋を設け、流民に粟粥を施した）";
const SRC_ATOME = "Wikipedia「応仁の乱」（家督相続の方式が定まっていなかったこともあり、将軍家・守護大名家ではしばしば後継者争いやお家騒動が起きた）";
const SRC_SOKAI = "Wikipedia「応仁の乱」（京都を追われた公家や民衆は、山科・宇治・大津・奈良・堺などの周辺都市や、地方の所領に疎開した）";
const SRC_MUJIN = "Wikipedia「無尽」（頼母子。起源は奈良時代にさかのぼるといい、鎌倉時代の追加法にも記述がある。庶民の相互扶助として始まった）／「惣村」（村の神社の行事や無尽講・頼母子講などを宮座が取り仕切った）";
const SRC_MYOSHU = "Wikipedia「名主」（名主職は売り買いされ、室町期の名主職の売券が残る）／「徳政令」（徳政では、すでに売った土地や質流れの土地の無償の返付も行われた）";
const SRC_KENMIN = "Wikipedia「日明貿易」（遣明船に同乗した商人は、持ち帰った品の相場の1割を抽分銭として納めたが、それでも十分な利益が出たと考えられている。1523年には寧波の乱が起きた）／「甘露寺親長」（文明15年＝1483年の遣明船に自ら投資して利益を得た）";
const SRC_GEKO = SRC_SOKAI + "／「一条教房」（応仁2年＝1468年、一条家領のある土佐国幡多荘に下向し、土佐の国人に迎えられた）／「大寧寺の変」（1551年、大内義隆とともに逃れた公家たちもいた）";
const SRC_ZAIKYO2 = "Wikipedia「守護大名」（有力守護は幕府に出仕するため在京することが多く、領国では守護代が代官を務めた。応仁の乱の前後から、国人層の独立志向が顕著になった）";
const SRC_DAITO = "Wikipedia「大唐米」（日照りに強い占城稲。室町時代に西国を中心に広まったが、味は淡白で領主には好まれなかった）";
const SRC_KANJIN2 = "Wikipedia「勧進」（勧進を行う者は勧進帳をたずさえて諸国を遍歴し、橋のたもとや寺社の門前、関所などで「一紙半銭」の寄付を募った）";
const SRC_HAKAMA = "Wikipedia「着袴」（子が幼児から児童に育ったことを祝い、初めて袴をはかせる儀式。平安時代中期には公家社会に定着していた）／「袴着」（のちに武家、さらに庶民の間にも行われるようになった）";
const SRC_FURYU = "Wikipedia「風流踊」（鉦・太鼓・笛や小歌に合わせ、さまざまな衣装を着た人びとが群れて踊る中世の芸能。室町時代に流行した）";
const SRC_ETOKI = "Wikipedia「絵解き」（説話画を説き語る芸能。鎌倉時代以降に大衆化し、地獄絵や十王図などが好まれた。町中で絵解きを生業とする者も現れた）";
const SRC_SOGI = "Wikipedia「宗祇」（連歌師。関東を旅して太田道真・道灌父子の保護を受けて連歌を指導し、大内政弘の庇護も受けた）／「連歌」（南北朝時代から室町時代にかけて大成された）";
const SRC_TOCHA = "Wikipedia「闘茶」（茶を飲み当てる遊び。金品を賭けることもあり、二条河原落書で批判され、『建武式目』でも茶寄合が禁じられた。全盛は南北朝時代から室町時代初期）";
const SRC_SHIDO = "Wikipedia「祠堂銭」（中世には、祠堂銭を元手に寺院が貸付を行った。禅宗の寺は荘園に代わる財源を祠堂銭の利息に求め、のちに幕府は祠堂銭を徳政令の対象外とした）";
const SRC_GOZAN = "Wikipedia「五山文学」（室町時代、鎌倉・京都の五山では、幕府の外交文書を起草する必要もあって漢詩や四六文の才が重んじられた。義堂周信『空華集』、絶海中津『蕉堅稿』など）";
const SRC_SOU = "Wikipedia「惣村」（寄合で惣掟を定め、違反した者には惣村自らが追放・財産没収などの罰を科した）";
const SRC_ROKUSAI = "Wikipedia「六斎市」（月に6回の定期市。応仁の乱後に一般化し、百姓は農産物を売って貨幣を手にした）";
const SRC_JIGE = "Wikipedia「地下請」（南北朝期以降、惣村は領主と交渉して年貢徴収を請け負い、毎年一定額の年貢を領主へ納めた）／「惣村」（年貢納入が履行されなければ、惣村の責任が強く問われた）";
const SRC_JINAI = "Wikipedia「寺内町」（多くは環濠で囲われ、領主から座の特権の公認や公事・徳政などの免除を獲得し、住民の年貢負担も低く抑えられていた。吉崎御坊・山科本願寺・大坂本願寺など）";
const SRC_KUMANO = "Wikipedia「熊野詣」（室町時代には熊野先達が全国を巡って熊野信仰を広め、民衆も頻繁に参詣するようになり、俗に「蟻の熊野詣で」と呼ばれるほど盛んになった）";
const SRC_KUNIKKI = "Wikipedia「国人一揆」（南北朝・室町時代の領主層の連合。新任の守護に対抗して組織される場合などがあり、脅威が去ると解体された。安芸国人一揆など）";
const SRC_SORYO = "Wikipedia「惣領制」（中世の武士の相続はもとは諸子間の分割相続だったが、南北朝時代から室町時代にかけて惣領職の嫡長子単独相続が行われ、庶子や女子は惣領に従属するようになった）／「譲状」（単独相続制が成立した室町時代中期以降は、ほとんど作られなくなった）";
const SRC_GION2 = "Wikipedia「祇園祭」（応仁の乱で33年中断し、1500年に町衆の手で再興された）";

function kakeWon(s) { s.flags.kakeWin = (s.flags.kakeWin || 0) + 1; }
function kidFind(s, f) { return s.children.find(c => c.alive && !c.out && !c.tera && !c.sold && !c.hitojichi && f(c, s.year - c.y)); }
function kakeOpt(label, desc, apply) { return { label, desc, apply }; }

/* ---- 節目の賭け ---- */
const KAKE = [
  // 子を稚児として寺に預け、読み書きを習わせる（戻ってくれば家の助け、寺に残ることも）
  { id: "k_chigo", when: (s) => (isCommoner(s) || (s.st === "kokujin" && !s.flags.rodo)) && s.st !== "furo" && s.age >= 22 && s.age <= 50 && !!kidFind(s, (c, a) => c.sex === "m" && a >= 6 && a <= 10 && !c.chigoAsked),
    build: (s) => { const c = kidFind(s, (c, a) => c.sex === "m" && a >= 6 && a <= 10 && !c.chigoAsked); c.chigoAsked = 1; const cost = Math.round(0.8 * sc(s) * 10) / 10;
      return { title: "節目 ― 子を寺に預ける", lead: "数え" + (s.year - c.y + 1) + "の息子「" + childName(c, s.year) + "」を、近くの寺に稚児として預けないかという話があります。寺では、僧が読み書きと行儀を教えるそうです。預ける礼の銭が要り、家の手は一人減ります。", src: SRC_CHIGO, options: [
        kakeOpt("借りてでも、寺に預ける", "賭け：財 −" + fmtW(cost) + "貫（足りなければ借りる）と、働き手ひとり／字を覚えて戻れば、何年か後に家の助けになる。寺に残ってしまうこともある", (st) => { st.wealth -= cost; c.chigo = 1; c.out = 1; st.flags.kk_chigo = { ci: st.children.indexOf(c) }; return ["「" + childName(c, st.year) + "」を寺に預けました。小さな背中に、着替えの包みがひとつ。門の前で一度だけ振り返りました。"]; }),
        kakeOpt("家で働かせる", "財も手も減らない／家に、字の読める者はいないまま", () => ["家で働かせることにしました。字は読めなくても、田の水の加減は覚えます。"])
      ] }; } },
  // 飢饉・不作の年の蔵（有徳人の賭け）
  { id: "k_kura", when: (s) => !["genin", "so", "ashigaru", "furo"].includes(s.st) && s.age >= 25 && s.wealth >= 3 * sc(s) && richRel(s) >= 3 && (s.flags.badY === s.year - 1 || yearTags(s).has("famine")) && (s.flags.kuraA == null || s.flags.kuraA <= s.age - 8),
    build: (s) => { s.flags.kuraA = s.age; const fam = yearTags(s).has("famine"), out = Math.round(0.3 * s.wealth * 10) / 10;
      return { title: "節目 ― 飢えの年の蔵", lead: (fam ? "大飢饉です。" : "去年の不作で、") + "米の値が跳ね上がり、" + (isRural(s) ? "村" : "町") + "には食べるものに困る家が出ています。あなたの家の蔵には、まだ蓄えがあります。", src: SRC_UTOKUNIN + "／" + SRC_DOSO_IKKI, options: [
        kakeOpt("蔵を開け、粥を施す", "賭け：財 −" + fmtW(out) + "貫／徳と縁↑。施した恩は、いつか返ってくるかもしれない", (st) => { st.wealth -= out; adj(st, { toku: 4, en: 4 }); st.flags.kk_kura = "open"; return ["蔵を開け、門の前で粥を炊きました。並んだ列は、夕方まで途切れませんでした。"]; }),
        kakeOpt("利息をつけて貸す", "賭け：財の一部を貸しに回す（利息つきで戻る）／徳政が来れば、証文ごと消える", (st) => { const amt = Math.round(0.25 * st.wealth * 10) / 10; st.wealth -= amt; st.loans = (st.loans || 0) + amt; adj(st, { en: -1 }); return ["米を貸し付けました。証文が、" + kanjiNum(Math.max(2, Math.round(amt))) + "枚ほど増えました。"]; }),
        kakeOpt("蔵を閉じ、値の上がるのを待つ", "賭け：財↑（高値で売る）／恨みを買う。一揆や寄合で、あとで返ってくることがある", (st) => { const g = Math.round(0.15 * st.wealth * 10) / 10; st.wealth += g; adj(st, { en: -4, toku: -2 }); st.flags.kk_kura = "close"; return ["蔵を閉じ、値が上がりきるのを待って売りました（財 +" + fmtW(g) + "）。門の外の声は、聞こえないことにしました。"]; })
      ] }; } },
  // 主家の跡目争い（どちらに付くか）
  { id: "k_atome", when: (s) => isBushiMan(s) && !s.flags.rodo && bushiStep(s) >= 1 && bushiStep(s) <= 2 && s.age >= 20 && s.age <= 58 && s.year >= 1440 && s.year <= 1573 && (s.flags.atomeA == null || s.flags.atomeA <= s.age - 12),
    build: (s) => { s.flags.atomeA = s.age;
      return { title: "節目 ― 主家の跡目争い", lead: "主家の当主が亡くなり、跡目をめぐって家中が割れました。兄筋を推す者と、弟筋を推す者がいます。家督の決まりがはっきりしないのは、この頃の大名家ではよくあることです。", src: SRC_ATOME, options: [
        kakeOpt("兄筋に付く", "賭け：命と所領／勝てば恩賞、負ければ所領を削られる。決着は数年のうち（兄筋がやや有利）", (st) => { st.flags.kk_atome = { side: "兄", win: R() < 0.58 }; addRisk(st, 0.015, "主家の跡目争いの戦で", "どちらが勝っても、討たれた者は戻りません。"); return ["兄筋に付くと、起請文に名を連ねました。"]; }),
        kakeOpt("弟筋に付く", "賭け：命と所領／勢いのある側。勝てば恩賞は厚く、負ければ所領を削られる", (st) => { st.flags.kk_atome = { side: "弟", win: R() < 0.42 }; addRisk(st, 0.015, "主家の跡目争いの戦で", "どちらが勝っても、討たれた者は戻りません。"); return ["弟筋に付くと、起請文に名を連ねました。"]; }),
        kakeOpt("どちらにも付かず、様子を見る", "命は守れる／どちらが勝っても、あとで冷たくされる", (st) => { adj(st, { en: -1 }); return ["病と称して、館にこもりました。両方から使者が来て、両方に同じ返事をしました。"]; })
      ] }; } },
  // 焼け跡（建て直すか、しのぐか、京を離れるか）
  { id: "k_yake", when: (s) => s.flags.burnY != null && s.flags.burnY >= s.year - 2 && s.flags.yakeAsk !== s.flags.burnY && !["genin", "so", "ashigaru"].includes(s.st) && s.age >= 18,
    build: (s) => { s.flags.yakeAsk = s.flags.burnY; const cost = Math.round(1.0 * sc(s) * 10) / 10, kyo = s.region === "kyo";
      const o = [
        kakeOpt("借りてでも、同じ所に建て直す", "賭け：財 −" + fmtW(cost) + "貫（借りる）／近所の縁は保てる。また焼けるかもしれない", (st) => { st.wealth -= cost; adj(st, { en: 2 }); st.flags.kk_yake = "re"; return ["焼け跡を片付け、大工を頼みました。手間賃は、借りた銭から出ました。"]; }),
        kakeOpt("小屋掛けでしのぎ、銭を残す", "財は守れる／冬が体にこたえる", (st) => { adj(st, { hp: -4 }); return ["焼け残りの材木で小屋を掛けました。隙間風は、遠慮なく入ってきます。"]; })
      ];
      if (kyo && ["machishu", "geino", "kuge", "bashaku"].includes(s.st)) o.push(kakeOpt("京を離れ、縁者を頼って近江へ移る", "賭け：京で積んだ縁の多く／戦と火からは遠ざかる", (st) => { st.region = "kinai"; adj(st, { en: -6, hp: 2 }); st.flags.kk_yake = "sokai"; return ["京を離れ、近江の縁者を頼りました。" + (st.year >= 1467 && st.year <= 1477 ? "同じように京を出る人の列が、逢坂の関まで続いていました。" : "振り返ると、東山が少しだけ見えました。")]; }));
      return { title: "節目 ― 焼け跡", lead: "火で焼けた家の跡に、まだ黒い柱が立っています。" + (kyo ? "京では、火はいつでもまた来ます。" : "春までに、どうするか決めなければなりません。"), src: kyo ? SRC_SOKAI : undefined, options: o }; } },
  // 頼母子に加わる
  { id: "k_tano", w: 0.45, when: (s) => (vill(s) || ["machishu", "gyomin", "bashaku", "geino"].includes(s.st)) && s.age >= 20 && s.age <= 58 && (s.flags.tanoA == null || s.flags.tanoA <= s.age - 12),
    build: (s) => { s.flags.tanoA = s.age; const k = Math.round(0.5 * sc(s) * 10) / 10;
      return { title: "節目 ― 頼母子", lead: (isRural(s) ? "村" : "町") + "の寄り合いで、頼母子をつくる話がまとまりました。皆で少しずつ銭を出し合い、籤で当たった者がまとめて受け取ります。", src: SRC_MUJIN, options: [
        kakeOpt("加わる", "賭け：掛け銭 −" + fmtW(k) + "貫／籤に当たれば、まとまった銭。世話役が持ち逃げすれば、出した分は戻らない", (st) => { st.wealth -= k; adj(st, { en: 1 }); st.flags.kk_tano = k; return ["頼母子に加わり、最初の掛け銭を出しました。帳面の末に、あなたの名が書き足されました。"]; }),
        kakeOpt("断る", "財は出ていかない／寄り合いでは、少し肩身が狭い", (st) => { adj(st, { en: -1 }); return ["断りました。寄り合いの帰り道、誰も話しかけてきませんでした。"]; })
      ] }; } },
  // 名主職を買う
  { id: "k_myo", when: (s) => s.st === "hyakusho" && s.age >= 25 && s.age <= 55 && s.year >= 1350 && s.wealth >= 4 * sc(s) && (s.flags.myoA == null || s.flags.myoA <= s.age - 12),
    build: (s) => { s.flags.myoA = s.age; const cost = Math.round(Math.max(3 * sc(s), 0.6 * s.wealth) * 10) / 10;
      return { title: "節目 ― 名主職の売り物", lead: "隣の家が借銭に詰まり、名主職を売りに出しました。田と屋敷つきです。売券は、寄合の年寄りが証人になって書くそうです。", src: SRC_MYOSHU, options: [
        kakeOpt("買う", "賭け：財 −" + fmtW(cost) + "貫／田が増え、毎年の実りが上がる。徳政が出れば、売り主に取り戻されることもある", (st) => { st.wealth -= cost; st.flags.land = (st.flags.land || 0) + 1; st.flags.kk_myo = 1; adj(st, { en: 1 }); return ["名主職を買いました。売券の末に、あなたの名と、証人たちの略押が並びました。"]; }),
        kakeOpt("見送る", "財は手元に残る／田は、ほかの誰かのものになる", () => ["見送りました。名主職は、隣の村の有徳人が買ったそうです。"])
      ] }; } },
  // 遣明船に出資する
  { id: "k_kenmin", when: (s) => s.age >= 25 && s.age <= 65 && ((s.year >= 1404 && s.year <= 1410) || (s.year >= 1432 && s.year <= 1547)) && ["kyo", "kinai", "kyushu", "saigoku"].includes(s.region) && richRel(s) >= 4 && s.wealth >= 3 * sc(s) && (s.st === "kuge" || s.st === "shugo" || (s.st === "so" && s.flags.nobleMonk) || (s.st === "machishu" && ["doso", "sakai", "hakata", "toiya", "za"].includes(tierId(s)))) && (s.flags.kenA == null || s.flags.kenA <= s.age - 12),
    build: (s) => { s.flags.kenA = s.age; const big = Math.round(0.3 * s.wealth * 10) / 10, small = Math.round(0.1 * s.wealth * 10) / 10;
      return { title: "節目 ― 遣明船", lead: "次の遣明船に、銭を出す者を募っているそうです。唐物を持ち帰れば何倍にもなる、という話です。海が荒れなければ、ですが。", src: SRC_KENMIN, options: [
        kakeOpt("大きく出資する", "賭け：財 −" + fmtW(big) + "貫／数年後、倍近くになって返るか、ほとんど失うか", (st) => { st.wealth -= big; st.flags.kk_ken = big; return ["遣明船に、" + fmtW(big) + "貫を出しました。船が出たのは、その年の秋でした。"]; }),
        kakeOpt("少しだけ出資する", "賭け：財 −" + fmtW(small) + "貫／当たっても外れても、ほどほど", (st) => { st.wealth -= small; st.flags.kk_ken = small; return ["遣明船に、" + fmtW(small) + "貫を出しました。"]; }),
        kakeOpt("見送る", "財は動かない", () => ["見送りました。海の向こうのことは、海の向こうの人に任せます。"])
      ] }; } },
  // 公家の下向
  { id: "k_geko", when: (s) => s.st === "kuge" && isOfficial(s) && s.region === "kyo" && s.age >= 25 && s.age <= 62 && s.year >= 1467 && s.year <= 1573 && !s.flags.gekoAsked,
    build: (s) => { s.flags.gekoAsked = 1; const to = pick(["saigoku", "togoku", "hokuriku"]);
      return { title: "節目 ― 下向の誘い", lead: "京の屋敷は傷み、家領の年貢は届きません。" + REGION[to] + "の大名から、「こちらに下って、歌や作法を教えてほしい」と誘いが来ました。", src: SRC_GEKO, options: [
        kakeOpt("大名を頼って下る", "賭け：内裏との縁／暮らしは楽になる。下った先が戦になれば、巻き込まれる", (st) => { st.region = to; st.wealth += 1.2 * sc(st); adj(st, { en: -5 }); st.flags.kk_geko = to; return [REGION[to] + "へ下りました。迎えの者が、街道の途中まで出てきていました。"]; }),
        kakeOpt("京にとどまり、内裏に仕える", "暮らしは苦しいまま／出仕の功が積もる", (st) => { adj(st, { w: -0.5 * sc(st), en: 2 }); return ["京にとどまりました。雨漏りのする屋敷で、日記だけは欠かさずつけています。" + gainRp(st, 3)]; })
      ] }; } },
  // 守護：京にとどまるか、国へ下るか
  { id: "k_shugo", when: (s) => s.st === "shugo" && s.sex === "m" && s.flags.katoku && tierId(s) === "shugo" && s.region === "kyo" && s.year >= 1467 && s.year <= 1500 && s.age >= 20 && !s.flags.sgAsked,
    build: (s) => { s.flags.sgAsked = 1;
      return { title: "節目 ― 在京か、下国か", lead: "京の戦が長引くうちに、国では守護代や国人たちが勝手に動き始めているようです。京にとどまって幕府に仕えるか、国へ下って自ら治めるか。", src: SRC_ZAIKYO2, options: [
        kakeOpt("国へ下り、自ら治める", "賭け：幕府での立場／国人を抑えられれば国は保てる。抑えきれないこともある", (st) => { st.region = st.birthRegion && st.birthRegion !== "kyo" ? st.birthRegion : "saigoku"; adj(st, { en: -2 }); st.flags.kk_sg = "geko"; return ["国へ下りました。館の門で、守護代が深々と頭を下げました。目は、笑っていませんでした。"]; }),
        kakeOpt("京にとどまる", "幕府での立場を保つ／国は守護代任せのまま", (st) => { adj(st, { en: 2 }); st.flags.kk_sg = "kyo"; return ["京にとどまりました。国のことは、守護代からの書状で知るだけです。"]; })
      ] }; } },
  // 大唐米を植えるか
  { id: "k_daito", when: (s) => s.st === "hyakusho" && ["saigoku", "kyushu", "kinai"].includes(s.region) && s.age >= 18 && s.age <= 55 && !s.flags.daitoAsked,
    build: (s) => { s.flags.daitoAsked = 1;
      return { title: "節目 ― 大唐米", lead: "隣の村で、大唐米という日照りに強い稲を植え始めたそうです。よく採れるが味は淡く、領主は年貢に受け取りたがらないといいます。", src: SRC_DAITO, options: [
        kakeOpt("田の一部に植えてみる", "賭け：年貢の納めで嫌な顔をされる（縁↓）／日照りの年に、家を救うかもしれない", (st) => { st.flags.daito = 1; adj(st, { en: -1 }); return ["田の一部に、大唐米を植えました。穂の色が、まわりの田と少し違います。"]; }),
        kakeOpt("いつもの稲を植える", "何も変わらない／日照りの年は、いつもどおりに困る", () => ["いつもの稲を植えました。"])
      ] }; } },
  // 僧：勧進聖となって諸国を回る
  { id: "k_kanjin", w: 0.5, when: (s) => s.st === "so" && s.age >= 25 && s.age <= 60 && !s.flags.nobleMonk && (s.flags.kanjinA == null || s.flags.kanjinA <= s.age - 10),
    build: (s) => { s.flags.kanjinA = s.age;
      return { title: "節目 ― 堂の勧進", lead: "寺の堂が傷み、雨漏りがひどくなりました。勧進帳を持って諸国を回れば、建て直すだけの寄進が集まるかもしれません。", src: SRC_KANJIN2, options: [
        kakeOpt("勧進帳を持って、諸国を回る", "賭け：体（旅は危うい）／集まれば堂が建ち、徳も積もる。集めた銭を奪われることもある", (st) => { adj(st, { hp: -4 }); addRisk(st, 0.008, "勧進の旅の途中で", "峠の向こうに、寺はありませんでした。"); st.flags.kk_kanjin = 1; return ["勧進帳を背負って、寺を出ました。橋のたもとで、最初の一銭をもらいました。"]; }),
        kakeOpt("寺にとどまり、少しずつ直す", "危うさはない／堂は傷んだまま", (st) => { adj(st, { toku: 1 }); return ["寺にとどまり、雨漏りの下に桶を置きました。桶は、毎日いっぱいになります。"]; })
      ] }; } },
  // 村で年貢を請け負う（地下請）
  { id: "k_jige", when: (s) => vill(s) && s.st === "hyakusho" && s.age >= 25 && s.age <= 60 && s.year >= 1350 && ["kinai", "saigoku", "kyo"].includes(s.region) && (s.flags.jigeA == null || s.flags.jigeA <= s.age - 12),
    build: (s) => { s.flags.jigeA = s.age;
      return { title: "節目 ― 地下請", lead: "寄合で、荘園の年貢を村でまとめて請け負おうという話が出ました。豊作でも不作でも、毎年決まった額を領主に納めます。あなたの家も、請文に名を連ねるかどうか決めなければなりません。", src: SRC_JIGE, options: [
        kakeOpt("請文に名を連ねる", "賭け：不作の年は村の不足を家で埋める（財↓）／豊作の年は余りが村に残る。縁↑", (st) => { adj(st, { en: 2 }); st.flags.kk_jige = st.year; return ["請文に名を連ねました。これで、代官の顔色より、隣の家の田の出来が気になるようになります。"]; }),
        kakeOpt("名は連ねず、言われた分だけ納める", "危うさは少ない／寄合での重みは下がる", (st) => { adj(st, { en: -2 }); return ["名は連ねませんでした。寄合では、あなたの意見を聞く人が少し減りました。"]; })
      ] }; } },
  // 寺内町に移る
  { id: "k_jinai", when: (s) => ["hyakusho", "machishu", "bashaku"].includes(s.st) && ((s.region === "hokuriku" && s.year >= 1471 && s.year <= 1475) || (s.region === "kinai" && s.year >= 1483 && s.year <= 1580)) && s.age >= 20 && s.age <= 55 && !s.flags.jinai && !s.flags.hokke && (s.flags.jinaiA == null || s.flags.jinaiA <= s.age - 12),
    build: (s) => { s.flags.jinaiA = s.age; const cost = Math.round(0.6 * sc(s) * 10) / 10, place = s.region === "hokuriku" ? "吉崎" : s.year < 1533 ? "山科" : "大坂";
      return { title: "節目 ― 寺内町", lead: place + "の本願寺のまわりに、堀で囲まれた寺内町ができています。住む者の年貢は軽く、徳政や公事も免じられているそうです。そのかわり、門徒として寺と運命を共にします。", src: SRC_JINAI, options: [
        kakeOpt("家をたたみ、寺内町に移る", "賭け：財 −" + fmtW(cost) + "貫と、村や町の縁／年貢は軽くなる。寺が攻められれば、巻き込まれる", (st) => { st.wealth -= cost; st.flags.jinai = place; st.flags.monto = 1; adj(st, { en: -3, toku: 2 }); return [place + "の寺内町に移りました。堀の内側では、朝夕に念仏の声が聞こえます。"]; }),
        kakeOpt("今の土地にとどまる", "何も変わらない", () => ["今の土地にとどまりました。"])
      ] }; } },
  // 熊野詣に出る
  { id: "k_kumano", w: 0.8, when: (s) => !["genin", "furo", "ashigaru", "kouzoku"].includes(s.st) && s.age >= 30 && s.age <= 66 && s.hp >= 25 && (s.flags.kumanoA == null || s.flags.kumanoA <= s.age - (s.st === "so" ? 10 : 12)),
    build: (s) => { s.flags.kumanoA = s.age; const cost = Math.round(0.4 * sc(s) * 10) / 10;
      return { title: "節目 ― 熊野詣", lead: "熊野の先達が、" + (isRural(s) ? "村" : "町") + "に参詣の者を募りに来ました。山の道は険しく、帰ってこない者もいますが、一度は詣でたいと言う人が多いのも本当です。", src: SRC_KUMANO, options: [
        kakeOpt("先達について、熊野に詣でる", "賭け：体と財 −" + fmtW(cost) + "貫（旅は危うい）／詣でれば徳が積もり、帰って皆に話せる", (st) => { st.wealth -= cost; adj(st, { hp: -5 }); addRisk(st, 0.01, "熊野詣の山道で", "白装束のまま、谷へ落ちました。"); st.flags.kk_kumano = 1; return ["白い装束で、熊野へ向かいました。行列は、蟻のように細く長く山道に続いていました。"]; }),
        kakeOpt("家にとどまる", "危うさはない", () => ["家にとどまりました。熊野は、話に聞くだけにしておきます。"])
      ] }; } },
  // 国人一揆に加わる
  { id: "k_kunikki", when: (s) => s.st === "kokujin" && !s.flags.rodo && s.sex === "m" && s.age >= 20 && s.age <= 60 && s.region !== "kyo" && s.year >= 1350 && s.year <= 1573 && (s.flags.kunikkiA == null || s.flags.kunikkiA <= s.age - 15),
    build: (s) => { s.flags.kunikkiA = s.age;
      return { title: "節目 ― 国人一揆", lead: "新しく来た守護が、国人の所領に段銭や人夫を重くかけてきます。近くの国人たちが、互いに助け合う一揆の契状を結ぼうと誘ってきました。", src: SRC_KUNIKKI, options: [
        kakeOpt("一揆の契状に名を連ねる", "賭け：守護との戦の危うさ／一揆が守り通せば所領は安泰。一揆が割れれば孤立する", (st) => { adj(st, { en: 3 }); addRisk(st, 0.01, "守護方との小競り合いで", "一揆の仲間は、少し遅れて駆けつけました。"); st.flags.kk_kunikki = 1; return ["一揆の契状に名を連ね、皆で神水を飲みました。"]; }),
        kakeOpt("守護に従う", "守護の覚えはよくなる／近隣の国人とは気まずくなる", (st) => { adj(st, { en: -2 }); return ["守護に従い、段銭を納めました。近隣の国人の館とは、行き来が減りました。"]; })
      ] }; } },
  // 武家の置文：嫡子に一括して継がせるか、子らに分けるか
  { id: "k_yuzuri", when: (s) => (isBuke(s) && !s.flags.rodo) && s.age >= 40 && s.age <= 68 && !s.flags.yuzuriAsked && s.children.filter(c => c.alive && !c.tera && !c.sold && s.year - c.y >= 10).length >= 2 && s.children.some(c => c.alive && c.sex === "m" && s.year - c.y >= 10),
    build: (s) => { s.flags.yuzuriAsked = 1;
      return { title: "節目 ― 置文", lead: "そろそろ、家の行く末を書き残しておく年です。昔の武家は所領を子らに分けて譲りましたが、近ごろは嫡子ひとりに惣領職をまとめ、ほかの子は惣領に従わせる家が増えています。", src: SRC_SORYO, options: [
        kakeOpt("嫡子にまとめて継がせる置文を書く", "賭け：ほかの子の不満／家と所領はひとつにまとまる", (st) => { adj(st, { en: 1 }); st.flags.kk_yuzuri = "one"; return ["嫡子にまとめて継がせる置文を書きました。ほかの子らは、黙って文面を読んでいました。"]; }),
        kakeOpt("子らに分けて譲る", "賭け：所領が細っていく／子らの恨みは買わない", (st) => { adj(st, { toku: 1 }); st.flags.kk_yuzuri = "split"; return ["所領を子らに分けて譲る譲状を書きました。昔ながらのやり方です。"]; })
      ] }; } },
  // 土倉・酒屋：用心棒を雇うか
  { id: "k_yojin", when: (s) => s.st === "machishu" && ["kyo", "kinai"].includes(s.region) && s.year >= 1428 && s.year <= 1530 && s.age >= 25 && (lender(s) || richRel(s) >= 4) && (s.flags.yojinA == null || s.flags.yojinA <= s.age - 10),
    build: (s) => { s.flags.yojinA = s.age; const cost = Math.round(0.12 * Math.max(0, s.wealth) * 10) / 10 || 0.5;
      return { title: "節目 ― 用心棒", lead: "近ごろ、また徳政を叫ぶ一揆が来るという噂です。同じ町の土倉は、牢人を雇って蔵を守らせるそうです。", src: SRC_DOSO_IKKI, options: [
        kakeOpt("牢人を雇って、蔵を守らせる", "賭け：財 −" + fmtW(cost) + "貫／一揆が来ても、蔵は守れるかもしれない", (st) => { st.wealth -= cost; st.flags.kk_yojin = "y"; return ["牢人を三人雇いました。よく食べ、よく寝ます。"]; }),
        kakeOpt("雇わず、噂がはずれるのを待つ", "財は守れる／噂が本当なら、蔵ごと狙われる", (st) => { st.flags.kk_yojin = "n"; return ["雇いませんでした。噂は、たいていはずれるものです。"]; })
      ] }; } }
];
// 年に一度、賭けの話が来るか（数年に一度。ほかの分岐がある年は控えめ）
function kakeBranch(s) {
  if (s.age < 16 || !s.alive || s.st === "genin") return null;
  const last = s.flags.kakeA == null ? -99 : s.flags.kakeA;
  if (s.age - last < 2) return null;
  if (R() >= (s.branchThisYear ? 0.4 : 0.95)) return null;
  const pool = KAKE.filter(k => { try { return k.when(s); } catch (e) { return false; } });
  if (!pool.length) return null;
  const k = wpick(pool.map(x => ({ w: x.w == null ? 1 : x.w, x }))).x, b = k.build(s);
  if (!b) return null;
  s.flags.kakeA = s.age; s.flags.kakeN = (s.flags.kakeN || 0) + 1;
  return Object.assign({ kind: "kake", evId: k.id }, b);
}

/* ---- 賭けの後日談 ---- */
CALLBACKS.push(
  { id: "k_chigo_y", ev: "k_chigo", opt: "借りてでも、寺に預ける", gap: 4, p: 0.45, fx: (s, m) => { const f = s.flags.kk_chigo, c = f && s.children[f.ci]; if (!c || !c.alive) { log(s, yearsAgo(s, m) + "に寺に預けた子のことを、ときどき思い出します。", "n"); return; } const r = R();
      if (r < 0.55) { c.out = 0; c.chigo = 2; adj(s, { en: 3, toku: 1 }); kakeWon(s); log(s, yearsAgo(s, m) + "に寺に預けた「" + childName(c, s.year) + "」が、字を覚えて戻ってきました。" + (isRural(s) ? "村の売券や寄合の書き付けを、皆の前で読んで聞かせています。" : "店の帳面を、あなたより早くつけます。"), "good", SRC_ERA); }
      else if (r < 0.8) { c.tera = 1; adj(s, { toku: 2 }); log(s, "寺に預けた「" + childName(c, s.year) + "」から、このまま寺に残って僧になりたいと言ってきました。家の手は、戻ってきません。", "n", SRC_CHIGO); }
      else { c.out = 0; log(s, "預けた寺が戦で焼け、「" + childName(c, s.year) + "」が戻ってきました。読めるのは、いろはの半分までです。", "n"); } } },
  { id: "k_chigo_n", ev: "k_chigo", opt: "家で働かせる", gap: 6, p: 0.12, when: (s) => isRural(s), fx: (s, m) => { adj(s, { w: -0.4 * sc(s) }); log(s, "田の売券の文言を読める者が家におらず、言われるまま判を押しました。あとで、田の境が一筋ずれていたことが分かりました。", "bad", SRC_ERA); } },
  { id: "k_kura_o", ev: "k_kura", opt: "蔵を開け、粥を施す", gap: 2, p: 0.35, fx: (s, m) => { adj(s, { en: 3, hp: 2 }); kakeWon(s); log(s, isRural(s) ? yearsAgo(s, m) + "の飢えの年に粥をもらった家の者たちが、田植えの手伝いに来てくれました。誰も頼んでいないのに。" : "一揆勢が町に押し寄せたとき、" + yearsAgo(s, m) + "に粥をもらった者たちが、あなたの蔵の前に立って「この家は違う」と言ってくれました。", "good"); } },
  { id: "k_kura_c", ev: "k_kura", opt: "蔵を閉じ、値の上がるのを待つ", gap: 1, p: 0.3, fx: (s, m) => { if (["kyo", "kinai"].includes(s.region) && s.year >= 1428 && s.wealth > 0) { const amt = 0.3 * s.wealth; s.wealth -= amt; log(s, "徳政を叫ぶ一揆が来ました。" + yearsAgo(s, m) + "に蔵を閉じた家のことを、町の者は覚えていました。真っ先に、あなたの蔵が打ち壊されました（財 −" + fmtW(amt) + "）。", "bad", SRC_DOSO_IKKI); } else { adj(s, { en: -3 }); log(s, "寄合で、あなたの家だけ入会の山に入るのを後回しにされました。" + yearsAgo(s, m) + "の蔵のことは、誰も口にしませんでした。", "bad"); } } },
  { id: "k_atome_a", ev: "k_atome", opt: "兄筋に付く", gap: 2, p: 0.7, fx: (s, m) => atomeEnd(s, m) },
  { id: "k_atome_b", ev: "k_atome", opt: "弟筋に付く", gap: 2, p: 0.7, fx: (s, m) => atomeEnd(s, m) },
  { id: "k_atome_c", ev: "k_atome", opt: "どちらにも付かず、様子を見る", gap: 2, p: 0.6, fx: (s, m) => { adj(s, { en: -3 }); log(s, yearsAgo(s, m) + "の跡目争いは片がつきました。日和見をした家として、新しい当主の評定では末席に回されました。命があるだけ、ましです。", "bad", SRC_ATOME); } },
  { id: "k_yake_re", ev: "k_yake", opt: "借りてでも、同じ所に建て直す", gap: 1, p: 0.6, fx: (s, m) => { adj(s, { en: 2, hp: 2 }); kakeWon(s); log(s, "建て直した家に、近所の者が祝いの酒を持ってきてくれました。新しい柱の木の香りが、まだ抜けません。", "good"); } },
  { id: "k_yake_so", ev: "k_yake", opt: "京を離れ、縁者を頼って近江へ移る", gap: 3, p: 0.3, fx: (s, m) => { adj(s, { en: 2 }); log(s, yearsAgo(s, m) + "に京を出て以来、近江の暮らしにも慣れました。京の噂は、湖を渡って少し遅れて届きます。", "n", SRC_SOKAI); } },
  { id: "k_tano_y", ev: "k_tano", opt: "加わる", gap: 2, p: 0.4, fx: (s, m) => { const k = s.flags.kk_tano || 0.5 * sc(s); if (R() < 0.72) { const g = Math.round(k * 2 * 10) / 10; s.wealth += g; kakeWon(s); log(s, "頼母子の籤に当たり、まとまった銭を受け取りました（財 +" + fmtW(g) + "）。" + yearsAgo(s, m) + "から掛け続けた分より、少しだけ多い額です。", "good", SRC_MUJIN); } else { adj(s, { en: -1, w: -0.3 * k }); log(s, "頼母子の世話役が、集めた銭を持って姿を消しました。帳面だけが残りました。", "bad", SRC_MUJIN); } } },
  { id: "k_myo_y", ev: "k_myo", opt: "買う", gap: 3, p: 0.1, when: (s) => s.year >= 1428 && (s.flags.land || 0) >= 1, fx: (s, m) => { s.flags.land = Math.max(0, (s.flags.land || 0) - 0.5); log(s, "徳政の噂が立つと、" + yearsAgo(s, m) + "に名主職を売った家の者が、売券を返せと言ってきました。寄合が間に入り、田の半分を返すことになりました。", "bad", SRC_MYOSHU); } },
  { id: "k_myo_y2", ev: "k_myo", opt: "買う", gap: 5, p: 0.15, when: (s) => !s.flags.cb_k_myo_y, fx: (s, m) => { adj(s, { en: 2 }); kakeWon(s); log(s, yearsAgo(s, m) + "に買った田で、今年も稲が実りました。名主職の家として、寄合の席が少し上座に移りました。", "good", SRC_MYOSHU); } },
  { id: "k_ken_big", ev: "k_kenmin", opt: "大きく出資する", gap: 2, p: 0.55, fx: (s, m) => kenminEnd(s, m) },
  { id: "k_ken_small", ev: "k_kenmin", opt: "少しだけ出資する", gap: 2, p: 0.55, fx: (s, m) => kenminEnd(s, m) },
  { id: "k_geko_y", ev: "k_geko", opt: "大名を頼って下る", gap: 3, p: 0.3, fx: (s, m) => { if (R() < 0.35) { adj(s, { hp: -4, en: -2 }); addRisk(s, 0.02, "下った先の戦に巻き込まれて", "歌を教えに来たはずでした。"); log(s, yearsAgo(s, m) + "に頼って下った大名の家で、家中の争いが起きました。客人の公家にも、刀を持った者が訪ねてきます。", "bad", SRC_GEKO); } else { adj(s, { en: 3 }); s.wealth += 0.5 * sc(s); kakeWon(s); log(s, "下った先で、歌の弟子が増えました。弟子たちは、京の話を聞きたがります。京のことは、あなたも年々忘れていきます。", "good", SRC_GEKO); } } },
  { id: "k_sg_geko", ev: "k_shugo", opt: "国へ下り、自ら治める", gap: 3, p: 0.5, fx: (s, m) => { if (R() < 0.6) { adj(s, { en: 4 }); kakeWon(s); log(s, "国の国人たちが、" + yearsAgo(s, m) + "に下ってきたあなたの館へ、年始の挨拶に来るようになりました。守護代は、少し静かになりました。", "good", SRC_ZAIKYO2); } else { s.wealth *= 0.85; log(s, "国人の一人が、隣国の守護と通じていました。気づいたときには、郡ひとつ分の年貢が届かなくなっていました。", "bad", SRC_ZAIKYO2); } } },
  { id: "k_sg_kyo", ev: "k_shugo", opt: "京にとどまる", gap: 4, p: 0.4, fx: (s, m) => { adj(s, { w: -1 * sc(s) }); log(s, "国から、守護代が年貢を送ってこなくなったという知らせが届きました。書状の文面だけは、相変わらず丁寧です。", "bad", SRC_ZAIKYO2); } },
  { id: "k_daito_y", ev: "k_daito", opt: "田の一部に植えてみる", gap: 0, p: 0.9, when: (s) => !!(s.ytags && s.ytags.has("drought")), fx: (s, m) => { adj(s, { w: 0.8 * sc(s), hp: 3 }); kakeWon(s); log(s, "日照りの年でしたが、大唐米の田だけは穂を垂れました。味は淡くても、腹はふくれます。", "good", SRC_DAITO); } },
  { id: "k_daito_n", ev: "k_daito", opt: "いつもの稲を植える", gap: 0, p: 0.5, when: (s) => !!(s.ytags && s.ytags.has("drought")), fx: (s, m) => { log(s, "日照りの年です。隣の村の大唐米の田だけが、青々としていました。", "n", SRC_DAITO); } },
  { id: "k_kanjin_y", ev: "k_kanjin", opt: "勧進帳を持って、諸国を回る", gap: 2, p: 0.55, fx: (s, m) => { if (R() < 0.72) { adj(s, { toku: 4, en: 2 }); kakeWon(s); log(s, yearsAgo(s, m) + "から集めて回った寄進で、堂の屋根が葺き替えられました。勧進帳には、" + (kanjinNote() || "見知らぬ人の名がびっしりと並んでいます。"), "good", SRC_KANJIN2); } else { adj(s, { hp: -3 }); log(s, "集めた寄進の銭を、峠で山賊に奪われました。勧進帳だけは、返してくれました。", "bad", SRC_KANJIN2); } } },
  { id: "k_jige_bad", ev: "k_jige", opt: "請文に名を連ねる", gap: 1, p: 0.6, when: hardYear, fx: (s, m) => { adj(s, { w: -0.6 * sc(s), hp: -2 }); log(s, "不作の年です。" + yearsAgo(s, m) + "に村で請け負った年貢の額は、豊作の年と同じです。足りない分を、請文に名のある家で埋めました。", "bad", SRC_JIGE); } },
  { id: "k_jige_good", ev: "k_jige", opt: "請文に名を連ねる", gap: 2, p: 0.25, when: (s) => !hardYear(s) && !s.flags.cb_k_jige_bad, fx: (s, m) => { adj(s, { w: 0.4 * sc(s), en: 2 }); kakeWon(s); log(s, "豊作でした。請け負った年貢を納めても米が余り、村の蔵に入れました。代官の取り分が、村の取り分になりました。", "good", SRC_JIGE); } },
  { id: "k_jinai_y", ev: "k_jinai", opt: "家をたたみ、寺内町に移る", gap: 3, p: 0.3, when: (s) => !!s.flags.jinai, fx: (s, m) => { adj(s, { w: 0.5 * sc(s), en: 2 }); kakeWon(s); log(s, s.flags.jinai + "の寺内町に移って" + agoText(s.age - m.a).replace("去年", "一年") + "。年貢の軽さに、ようやく慣れてきました。徳政の騒ぎも、堀の外の話です。", "good", SRC_JINAI); } },
  { id: "k_kumano_y", ev: "k_kumano", opt: "先達について、熊野に詣でる", gap: 1, p: 0.5, fx: (s, m) => { adj(s, { toku: 4, en: 2 }); kakeWon(s); log(s, yearsAgo(s, m) + "の熊野詣の話を、" + (isRural(s) ? "村" : "町") + "の者がまた聞きに来ました。話すたびに、山道が少しずつ険しくなっていきます。", "good", SRC_KUMANO); } },
  { id: "k_kunikki_y", ev: "k_kunikki", opt: "一揆の契状に名を連ねる", gap: 2, p: 0.5, fx: (s, m) => { if (R() < 0.62) { adj(s, { en: 3 }); s.wealth += 0.5 * sc(s); kakeWon(s); log(s, yearsAgo(s, m) + "に結んだ国人一揆が、守護の兵を押し返しました。守護は、段銭を引き下げると言ってきました。", "good", SRC_KUNIKKI); } else { adj(s, { en: -3 }); s.wealth *= 0.85; log(s, "国人一揆の仲間の一人が、守護に寝返りました。一揆は割れ、あなたの所領にも守護の兵が入りました。", "bad", SRC_KUNIKKI); } } },
  { id: "k_yuzuri_one", ev: "k_yuzuri", opt: "嫡子にまとめて継がせる置文を書く", gap: 3, p: 0.35, fx: (s, m) => { if (R() < 0.6) { adj(s, { en: 2 }); kakeWon(s); log(s, yearsAgo(s, m) + "の置文のとおり、家はひとつにまとまっています。庶子たちも、惣領の陣について戦に出るようになりました。", "good", SRC_SORYO); } else { adj(s, { en: -3 }); log(s, "置文に不満を抱いた子のひとりが、家を出て、隣の国人に仕えたそうです。手紙は、来ません。", "bad", SRC_SORYO); } } },
  { id: "k_yuzuri_split", ev: "k_yuzuri", opt: "子らに分けて譲る", gap: 4, p: 0.3, fx: (s, m) => { if (R() < 0.5) { s.wealth *= 0.85; log(s, yearsAgo(s, m) + "に分けて譲った所領は、子らの代でさらに細かく分かれそうです。隣の惣領家の当主が、あなたの家の境をじっと見ています。", "bad", SRC_SORYO); } else { adj(s, { en: 2, hp: 1 }); log(s, "子らが、そろって正月の挨拶に来ました。誰も、取り分のことは口にしませんでした。", "good"); } } },
  { id: "k_yojin_y", ev: "k_yojin", opt: "牢人を雇って、蔵を守らせる", gap: 1, p: 0.3, fx: (s, m) => { adj(s, { en: 1 }); kakeWon(s); log(s, "一揆勢が町に来ましたが、雇った牢人たちが門を固め、あなたの蔵は破られずに済みました。隣の蔵は、そうはいきませんでした。", "good", SRC_DOSO_IKKI); } },
  { id: "k_yojin_n", ev: "k_yojin", opt: "雇わず、噂がはずれるのを待つ", gap: 1, p: 0.25, fx: (s, m) => { const amt = 0.25 * Math.max(0, s.wealth); s.wealth -= amt; if (s.loans) s.loans *= 0.6; log(s, "噂は、はずれませんでした。一揆勢が蔵を破り、質物と証文を持ち去りました（財 −" + fmtW(amt) + "）。", "bad", SRC_DOSO_IKKI); } }
);
function atomeEnd(s, m) {
  const f = s.flags.kk_atome || { side: "兄", win: R() < 0.5 };
  if (f.win) { adj(s, { en: 4 }); s.wealth += 0.8 * sc(s); kakeWon(s); log(s, yearsAgo(s, m) + "の跡目争いは、あなたの付いた" + f.side + "筋が勝ちました。新しい当主から、恩賞の太刀と所領の一部を与えられました。" + gainKo(s, 4), "good", SRC_ATOME); }
  else { s.wealth *= 0.7; adj(s, { en: -4 }); log(s, yearsAgo(s, m) + "の跡目争いは、あなたの付いた" + f.side + "筋が負けました。所領の一部を取り上げられました。首がつながっているのは、取りなしてくれた縁者のおかげです。", "bad", SRC_ATOME); }
}
function kenminEnd(s, m) {
  const st = s.flags.kk_ken || 0;
  if (R() < 0.58) { const g = Math.round(st * 1.8 * 10) / 10; s.wealth += g; kakeWon(s); log(s, yearsAgo(s, m) + "に出資した遣明船が戻りました。持ち帰った唐物の絹と書画が高く売れ、出した銭が" + fmtW(g) + "貫になって返ってきました。", "good", SRC_KENMIN); }
  else { const g = Math.round(st * 0.2 * 10) / 10; s.wealth += g; log(s, yearsAgo(s, m) + "に出資した遣明船は、" + (s.year >= 1523 && s.year <= 1526 ? "明の寧波で騒ぎに巻き込まれ、" : "帰りの海で嵐に遭い、") + "積荷の大半を失いました。戻ってきたのは" + fmtW(g) + "貫ぶんだけです。", "bad", SRC_KENMIN); }
}

/* ---- 時代の小さな出来事（選択つき）。汎用の話は重みを下げる ---- */
SMALL.push(
  { id: "seki_kuni", w: 1.2, when: (s) => ["bashaku", "machishu", "geino", "gyomin", "hyakusho"].includes(s.st) && s.age >= 15 && s.region !== "kyo" && !(s.region === "kinai" && s.year >= 1459), build: (s) => ev("川の関", "市へ荷を運ぶ道の途中、川の渡しに関所が置かれていました。関銭を払えと言われます。番の者は、一人だけです。", [
    { label: "関銭を払う", desc: "財↓ 何事もなく通れる", apply: (st) => { adj(st, { w: -0.2 * sc(st) }); return ["関銭を払って通りました。この先に、あと二つ関があるそうです。"]; } },
    { label: "日暮れを待って、脇の浅瀬を渡る", desc: "うまくいけば財は減らない／見つかれば荷を取られる", apply: (st) => { if (R() < 0.6) { adj(st, { hp: -1 }); return ["日暮れを待って、脇の浅瀬を渡りました。足は冷えましたが、関銭は浮きました。"]; } adj(st, { w: -0.5 * sc(st), en: -1 }); return ["浅瀬で見つかり、荷の半分を取り上げられました。関銭のほうが、ずっと安くつきました。"]; } }
  ], SEKI_SRC) },
  { id: "tocha", w: 1.2, when: (s) => s.year <= 1460 && s.age >= 18 && (((isBuke(s) && !s.flags.rodo) || isNoble(s)) || ["doso", "sakai", "hakata", "toiya", "za"].includes(tierId(s))), build: (s) => ev("闘茶の誘い", "知り合いの屋敷で、茶寄合があるそうです。茶を飲んで産地を当てる遊びで、当てた者が賭けの品を取ります。", [
    { label: "賭けて加わる", desc: "勝てば財↑ 負ければ財↓", apply: (st) => { if (R() < 0.45 + st.sai / 300) { adj(st, { w: 0.4 * sc(st), en: 1 }); return ["十服のうち七つを当て、賭けの品の唐物の扇を持ち帰りました。"]; } adj(st, { w: -0.4 * sc(st), en: 1 }); return ["十服のうち二つしか当たりませんでした。賭けた銭は、隣の客のものになりました。"]; } },
    { label: "飲むだけにする", desc: "縁↑", apply: (st) => { adj(st, { en: 1 }); return ["賭けずに茶だけ飲みました。茶は、賭けなくてもおいしいものでした。"]; } },
    { label: "断る", desc: "徳↑ 縁↓（茶寄合は御法度）", apply: (st) => { adj(st, { toku: 1, en: -1 }); return ["断りました。茶寄合は、建武式目で禁じられているはずです。守っている人は、あまり見かけませんが。"]; } }
  ], SRC_TOCHA) },
  { id: "dosotori", w: 1.3, when: (s) => s.wealth < 0 && s.age >= 18 && ["kyo", "kinai"].includes(s.region) && !["genin", "so", "kuge", "kouzoku"].includes(s.st), build: (s) => ev("土倉の使い", "土倉の使いが、借銭の利息の取り立てに来ました。質に入れた冬の着物は、もうすぐ流れます。", [
    { label: "質の着物を流す", desc: "借りが少し減る 冬が寒い", apply: (st) => { adj(st, { w: 0.3 * sc(st), hp: -2 }); return ["着物を流しました。冬は、重ね着せずに越すことになります。"]; } },
    { label: "徳政の噂に賭けて、返済を延ばしてもらう", desc: "賭け：噂が本当なら借りが消える／はずれれば利息が膨らむ", apply: (st) => { if (TOKUSEI_Y.includes(st.year) || TOKUSEI_Y.includes(st.year + 1) || R() < 0.15) { st.wealth = Math.max(st.wealth, -0.5 * sc(st)); kakeWon(st); return ["噂は本当でした。徳政の騒ぎで、借銭の証文がうやむやになりました。"]; } st.wealth *= 1.15; return ["噂は、ただの噂でした。延ばしてもらった分だけ、利息が膨らみました。"]; } },
    { label: "親類に頭を下げて借りる", desc: "借りが減る 縁↓", apply: (st) => { adj(st, { w: 0.5 * sc(st), en: -2 }); return ["親類に頭を下げて借り、土倉に返しました。借りる相手が変わっただけ、とも言えます。"]; } }
  ], "Wikipedia「土倉」（質物を取って銭を貸した金融業者）／" + SRC_BUICHI) },
  { id: "tsutsumi", w: 1.3, when: (s) => vill(s) && s.age >= 18 && s.age < 65, build: (s) => ev("寄合 ― 堤の普請", "村の堤が切れかけています。寄合で、家ごとに人足を出して直すことに決まりました。出さない家には、惣の掟で罰があります。", [
    { label: "自分で人足に出る", desc: "体↓ 縁↑", apply: (st) => { adj(st, { hp: -3, en: 2 }); return ["人足に出て、土の俵を担ぎました。堤の上で食べた握り飯が、やけにおいしかったです。"]; } },
    { label: "銭を出して、人を雇って出す", desc: "財↓", apply: (st) => { adj(st, { w: -0.3 * sc(st) }); return ["銭を出して、代わりの人足を雇いました。堤は、誰が積んでも堤です。"]; } },
    { label: "今年は出られないと言う", desc: "縁↓↓ 掟の罰", apply: (st) => { adj(st, { en: -4, w: -0.15 * sc(st) }); return ["出られないと言うと、寄合で罰の銭を課されました。秋の祭りでは、あなたの家の席が下座に移りました。"]; } }
  ], SRC_SOU) },
  { id: "rengashi", w: 1.2, when: (s) => s.year >= 1466 && s.year <= 1573 && s.age >= 20 && ["togoku", "saigoku", "hokuriku", "kyushu", "ou"].includes(s.region) && ((isBuke(s) && !s.flags.rodo) || isNoble(s) || (s.st === "hyakusho" && (tierId(s) === "otona" || s.flags.otona))), build: (s) => ev("旅の連歌師", "京から下ってきた連歌師が、一夜の宿を求めてきました。京の戦を逃れて、諸国の大名や国人を訪ね歩いているそうです。", [
    { label: "泊めて、連歌の座を設ける", desc: "才↑ 縁↑ 財↓", apply: (st) => { adj(st, { sai: 2, en: 3, w: -0.3 * sc(st) }); return ["近くの者を呼び、連歌の座を設けました。あなたの付けた句に、連歌師が少しだけ眉を上げました。"]; } },
    { label: "礼の品だけ渡して送り出す", desc: "財↓（少し）", apply: (st) => { adj(st, { w: -0.1 * sc(st) }); return ["礼の品を渡して送り出しました。連歌師は、次の館へ向かいました。"]; } }
  ], SRC_SOGI) },
  { id: "etoki", w: 1.0, when: (s) => s.age >= 8 && !["kuge", "kouzoku", "genin"].includes(s.st) && s.st !== "so", build: (s) => ev("辻の絵解き", "辻で、絵解きが地獄の絵を広げています。人だかりの後ろから、閻魔の顔が見えます。", [
    { label: "布施を置いて、終わりまで聞く", desc: "徳↑", apply: (st) => { adj(st, { toku: 2, w: -0.05 }); return ["終わりまで聞きました。地獄の話のあとに、極楽の話が少しだけありました。少しだけです。"]; } },
    { label: "通り過ぎる", desc: "何も起きない", apply: () => ["通り過ぎました。閻魔の目が、背中を追ってくる気がしました。"] }
  ], SRC_ETOKI) },
  { id: "shidosen", w: 1.3, when: (s) => s.st === "so" && s.sex === "m" && ["zen", "rinka", "mitsu"].includes(s.flags.sect) && s.age >= 25, build: (s) => ev("祠堂銭", "檀那から寄進された祠堂銭が、寺にたまっています。近くの村の者が、それを貸してほしいと言ってきました。", [
    { label: "利息をつけて貸し付ける", desc: "財↑ 縁↓", apply: (st) => { adj(st, { w: 0.5 * sc(st), en: -2 }); return ["利息をつけて貸し付けました。寺の帳面に、借り手の名が並びます。祠堂銭の証文は、徳政でも破れないと言われています。"]; } },
    { label: "利息を取らずに貸す", desc: "徳↑↑", apply: (st) => { adj(st, { toku: 3 }); return ["利息を取らずに貸しました。返ってくるかは、仏さまにお任せします。"]; } },
    { label: "貸さない", desc: "何も起きない", apply: () => ["貸しませんでした。祠堂銭は、故人の供養のための銭です。建前としては。"] }
  ], SRC_SHIDO) },
  { id: "shikai", w: 1.3, when: (s) => s.st === "so" && s.flags.sect === "zen" && s.age >= 18, build: (s) => ev("詩会", "寺の僧たちが集まって、漢詩の会を開くそうです。五山では、詩文の才が出世を左右するといわれます。", [
    { label: "夜を徹して、詩を練る", desc: "才↑ 体↓", apply: (st) => { adj(st, { sai: 3, hp: -2 }); return ["夜を徹して詩を練りました。会では、韻の踏み方を一か所だけ褒められました。" + gainRp(st, 2)]; } },
    { label: "坐禅の務めを優先する", desc: "徳↑", apply: (st) => { adj(st, { toku: 2 }); return ["坐禅の務めを優先しました。詩は、詠まない人のほうが多い会でした。"]; } }
  ], SRC_GOZAN) },
  { id: "goso", w: 1.3, when: (s) => s.st === "so" && s.sex === "m" && s.flags.sect === "mitsu" && s.age >= 18 && s.year <= 1500 && ["kyo", "kinai"].includes(s.region), build: (s) => ev("強訴の議決", "山の大衆の集会で、寺の荘園を侵した者を訴えるため、日吉の神輿を担いで京へ押しかけようという声が上がりました。覆面の僧たちが、声色を変えて賛否を叫んでいます。", [
    { label: "「尤も、尤も」と声を上げ、神輿について行く", desc: "縁↑ 危うい", apply: (st) => { adj(st, { en: 3, hp: -2 }); addRisk(st, 0.006, "強訴の騒ぎで", "神輿の前に立ったのは、武士のほうでした。"); return ["神輿について、京へ下りました。御所の門前に神輿を置いて、皆で引き上げました。神輿は、置かれたほうが困るものです。"]; } },
    { label: "「謂われなし」と声を上げる", desc: "徳↑ 縁↓", apply: (st) => { adj(st, { toku: 2, en: -3 }); return ["「謂われなし」と声を上げました。覆面の下から、いくつもの目がこちらを見ました。"]; } },
    { label: "黙って、経蔵の番に残る", desc: "何も起きない", apply: () => ["黙って経蔵の番に残りました。経は、どこへも押しかけません。"] }
  ], "Wikipedia「強訴」（延暦寺は日吉大社の神輿を担いで洛中内裏に押し掛け、要求が通らないときは神輿を御所の門前に放置した。僧たちは覆面をつけ声色を変えて議決し、賛成は「尤も尤も」、反対は「謂われなし」と声を上げた。寺社の強訴は室町時代ごろまで盛んだった）") },
  { id: "ofumi", w: 1.3, when: (s) => s.st === "so" && s.flags.sect === "ikko" && s.age >= 18 && s.year >= 1471, build: (s) => ev("御文", "本願寺から、仮名書きの御文が届きました。字の読めない門徒のために、道場で読み上げるものです。", [
    { label: "書き写して、近くの道場にも配る", desc: "才↑ 徳↑ 門徒↑", apply: (st) => { adj(st, { sai: 1, toku: 2, en: 2 }); return ["夜なべして御文を書き写し、近くの道場にも配りました。" + gainRp(st, 2)]; } },
    { label: "道場で読み上げるだけにする", desc: "徳↑", apply: (st) => { adj(st, { toku: 1 }); return ["道場で読み上げました。「あなかしこ、あなかしこ」のところで、皆が声をそろえます。"]; } }
  ], "Wikipedia「御文」（浄土真宗本願寺の蓮如が、布教のために全国の門徒へ送った仮名書きの法語）") },
  { id: "rokusai", w: 1.1, when: (s) => (s.st === "hyakusho" || s.st === "gyomin") && s.year >= 1470 && s.age >= 14, build: (s) => ev("六斎市", "今月も六斎市が立ちます。何を持っていきましょう。", [
    { label: s.st === "gyomin" ? "干物と塩を持っていく" : "麦と薪を持っていく", desc: "財↑（少し）", apply: (st) => { adj(st, { w: 0.25 * sc(st) }); return ["売りに行きました。手に入れた銭で、針と塩を買って帰りました。"]; } },
    { label: "夜なべで織った布を持っていく", desc: "財↑ 体↓", apply: (st) => { adj(st, { w: 0.45 * sc(st), hp: -2 }); return ["布を売りに行きました。思ったより高く売れました。目の下の隈の分くらいは。"]; } },
    { label: "今月は行かない", desc: "体↑（少し）", apply: (st) => { adj(st, { hp: 1 }); return ["今月は行かずに休みました。"]; } }
  ], SRC_ROKUSAI) }
);
// 汎用の話（時代を問わない）の出る重みを下げる。消しはしない
const GENERIC_W = { inu: 0.12, tabiso: 0.12, sake: 0.1, kitsune: 0.3, kitou: 0.15, kanbyo: 0.55, kuchiyose: 0.55, deshi: 0.6, ama: 0.6, kusu: 0.7, tsukai: 0.7 };
SMALL.forEach(e => { if (GENERIC_W[e.id] != null) e.w = GENERIC_W[e.id]; });

/* ---- 小さな喜び（つらい年のあとに来やすい。財はほとんど動かさない） ---- */
const JOYS = [
  { id: "gion", when: (s) => kyoTown(s) && (s.year < 1467 || s.year >= 1500), fx: (s) => { adj(s, { en: 1 }); log(s, s.year === 1500 ? "三十三年ぶりに、祇園会の山鉾が町を巡りました。年寄りが、鉾を見上げて泣いていました。" : "今年も、祇園会の鉾が立ちました。囃子の音を聞くと、去年のことを少し忘れられます。", "good", SRC_GION2); } },
  { id: "furyu", when: (s) => (isRural(s) || s.st === "machishu") && s.st !== "genin" && s.year >= 1400 && s.age >= 6, fx: (s) => { adj(s, { en: 1, hp: 1 }); log(s, "盆の風流踊りで、村じゅうが派手な衣装で踊りました。こんなに笑ったのは、久しぶりです。", "good", SRC_FURYU); } },
  { id: "hakama", when: (s) => (isNoble(s) || s.st === "shugo") && !!kidFind(s, (c, a) => a >= 2 && a <= 6 && !c.hakama), fx: (s) => { const c = kidFind(s, (c, a) => a >= 2 && a <= 6 && !c.hakama); c.hakama = 1; adj(s, { en: 1, toku: 1 }); log(s, "子の「" + childName(c, s.year) + "」の袴着を祝いました。初めての袴は、裾を引きずるほど大きめに仕立ててあります。すぐに合うようになるはずです。", "good", SRC_HAKAMA); } },
  { id: "kidgrow", when: (s) => !isNoble(s) && !!kidFind(s, (c, a) => a >= 6 && a <= 11 && !c.grewJoy), fx: (s) => { const c = kidFind(s, (c, a) => a >= 6 && a <= 11 && !c.grewJoy); c.grewJoy = 1; adj(s, { hp: 1, en: 1 }); log(s, "子の「" + childName(c, s.year) + "」が、" + (isRural(s) ? "初めて一人で田の水を見に行き、得意げに帰ってきました。" : "初めて一人で使いに行き、釣り銭を一枚も落とさずに帰ってきました。"), "good"); } },
  { id: "mago", when: (s) => s.children.some(c => (c.kids || []).some(g => g.alive && s.year - g.y >= 1 && s.year - g.y <= 2 && !g.joy)), fx: (s) => { let g0 = null; s.children.forEach(c => (c.kids || []).forEach(g => { if (!g0 && g.alive && s.year - g.y >= 1 && s.year - g.y <= 2 && !g.joy) g0 = g; })); g0.joy = 1; adj(s, { hp: 2, en: 1 }); log(s, "孫の「" + childName(g0, s.year) + "」を膝に乗せました。重くなったものです。", "good"); } },
  { id: "saikai", when: (s) => s.age >= 20 && s.st !== "genin", fx: (s) => { adj(s, { en: 2 }); log(s, pick(["長く会っていなかった幼なじみが訪ねてきて、夜遅くまで話しました。", "遠くに住む親類が、久しぶりに訪ねてきました。" + (s.age >= 40 ? "お互い、白髪が増えました。" : "子どものころの話で、夜が更けました。"), "戦で行方の知れなかった知り合いが、ひょっこり戻ってきました。"]), "good"); } },
  { id: "aki", when: (s) => (s.st === "hyakusho" || (s.st === "kokujin" && !s.flags.lord)) && s.age >= 10, block: ["bad_harvest", "drought", "flood"], fx: (s) => { adj(s, { hp: 2, en: 1 }); log(s, "取り入れが、無事に終わりました。鎮守に新しい米を供えて、皆で少しだけ酒を飲みました。", "good"); } },
  { id: "etoki", w: 0.35, when: (s) => s.age >= 8 && !isNoble(s), fx: (s) => { adj(s, { toku: 1 }); log(s, "辻の絵解きで、地獄の絵のあとに極楽の絵を見せてもらいました。極楽は、思ったより静かな所でした。", "good", SRC_ETOKI); } },
  { id: "renga", when: (s) => ((isBuke(s) && !s.flags.rodo) || isNoble(s)) && s.age >= 18 && s.year >= 1466 && s.region !== "kyo", fx: (s) => { adj(s, { en: 1, sai: 1 }); log(s, "旅の連歌師が館に立ち寄り、一夜、連歌の座を囲みました。久しぶりに、戦の話をしない夜でした。", "good", SRC_SOGI); } },
  { id: "sakura", w: 0.35, when: (s) => s.age >= 10, fx: (s) => { adj(s, { hp: 1 }); log(s, "山の桜が咲きました。今年は、見上げる余裕がありました。", "good"); } },
  { id: "mon", when: (s) => s.st === "so" && s.age >= 25, fx: (s) => { adj(s, { toku: 1, en: 1 }); log(s, "幼い弟子が、初めて経を空で読みきりました。途中で一度、つかえましたが。", "good"); } },
  { id: "genin", when: (s) => s.st === "genin", fx: (s) => { adj(s, { hp: 2 }); log(s, "主人の家の祝いの餅が、下人にも一つずつ回ってきました。", "good"); } }
];
// つらい年（飢饉・凶作・洪水・戦・疫病・火事・家族の死）を覚えておく
function hardMark(s) {
  const t = s.ytags || new Set();
  const hard = t.has("famine") || t.has("bad_harvest") || t.has("drought") || t.has("flood") || t.has("war") || t.has("epidemic") || t.has("disaster") || s.flags.burnY === s.year || s.yearLogs.filter(l => l.k === "bad").length >= 3;
  if (hard) s.flags.hardA = s.age;
}
function joyYear(s) {
  if (!s.alive || s.forceDeath || s.age < 6) return;
  const t = s.ytags || new Set();
  if (t.has("famine") || t.has("war") || t.has("epidemic")) return; // 喜びは、つらい年のあとに来る
  const since = s.flags.hardA == null ? 99 : s.age - s.flags.hardA;
  let p = since >= 1 && since <= 3 ? 0.11 : 0.015;
  if (s.flags.joyY === s.year - 1) p *= 0.5;
  if (R() >= p) return;
  const pool = JOYS.filter(j => j.when(s) && !(j.block && j.block.some(x => t.has(x))) && s.flags["joy_" + j.id] !== s.year - 1);
  if (!pool.length) return;
  const j = wpick(pool.map(x => ({ w: (x.w == null ? 1 : x.w) / (1 + (s.flags["joyN_" + x.id] || 0)), x }))).x;
  s.flags["joy_" + j.id] = s.year; s.flags["joyN_" + j.id] = (s.flags["joyN_" + j.id] || 0) + 1; s.flags.joyY = s.year;
  j.fx(s);
}

/* ---- くぐり抜けたもの ---- */
// 名のある出来事は名で、火事と戦は回数で数える。翌年まで生きていれば記録して一行を出す
const SURV_NAME = { 1394: "疱瘡の流行", 1428: "三日病の流行", 1459: "賀茂川の大水", 1532: "山科本願寺の焼き討ち", 1571: "比叡山の焼き討ち" };
function survName(h) {
  const y = Array.isArray(h.y) ? h.y[0] : h.y;
  if (SURV_NAME[y]) return SURV_NAME[y];
  const m = (h.t.match(/（([^）]*)）/g) || []).map(x => x.slice(1, -1)).filter(x => !/^\d|年|万人/.test(x));
  return m.length ? m[m.length - 1] : null;
}
function survTrack(s) {
  if (!s.alive) return;
  const pend = s.survPend = s.survPend || [];
  const have = (n) => (s.surv || []).some(x => x.n === n) || pend.some(x => x.n === n);
  let named = false;
  for (const h of HIST) {
    if (!h.t || !h.tags || !h.tags.some(x => ["famine", "war", "disaster", "flood", "epidemic"].includes(x)) || !histMatch(h, s)) continue;
    if (Array.isArray(h.y) && s.year !== h.y[1]) { named = true; continue; } // 何年も続くものは、終わりの年まで生きていれば
    const n = survName(h);
    if (!n) continue;
    named = true;
    if (!have(n)) pend.push({ n, y: s.year, k: h.tags.includes("famine") ? "famine" : h.tags.includes("war") ? "war" : h.tags.includes("epidemic") ? "epi" : "disaster" });
  }
  if ((s.year === 1428 || s.year === 1441) && ["kyo", "kinai"].includes(s.region) && s.age >= 5) { const n = s.year === 1428 ? "正長の土一揆" : "嘉吉の徳政一揆"; if (!have(n)) pend.push({ n, y: s.year, k: "ikki" }); }
  const t = s.ytags || new Set();
  if (s.flags.burnY === s.year) pend.push({ n: "火事", y: s.year, k: "fire", g: 1 });
  else if (t.has("war") && !named && s.age >= 5) pend.push({ n: "戦乱", y: s.year, k: "war", g: 1 });
}
function survNews(s) {
  const pend = s.survPend || [];
  if (!pend.length) return;
  s.survPend = [];
  s.surv = s.surv || [];
  for (const p of pend) {
    if (p.g) { // 火事・戦は回数で数え、二度目までだけ一行を出す
      const e = s.surv.find(x => x.n === p.n); if (e) { e.c++; e.y = p.y; } else s.surv.push({ n: p.n, y: p.y, c: 1, g: 1 });
      const c = (s.surv.find(x => x.n === p.n) || {}).c || 1;
      if (c > (p.k === "fire" ? 2 : 1)) continue;
      if (p.k === "fire") log(s, "焼け跡に、新しい柱が立ちました。", "good");
      else log(s, isRural(s) ? "戦で荒らされた田に、苗を植え直しました。" : isBuke(s) || s.st === "ashigaru" ? "戦から戻り、鎧の紐を結び直しました。今年も、生きています。" : "戦の噂が遠のき、町に市が戻ってきました。", "good");
      continue;
    }
    s.surv.push({ n: p.n, y: p.y, k: p.k });
    log(s, p.k === "famine" ? p.n + "を、生き延びました。" : p.k === "war" ? p.n + "の戦火を、くぐり抜けました。" : p.k === "ikki" ? p.n + "の騒ぎを、くぐり抜けました。" : p.k === "epi" ? p.n + "を、生き延びました。" : p.n + "のあと、崩れた家の片付けがようやく終わりました。", "good");
  }
}
// 火事で焼け出された年を覚える（焼け跡の賭けと、くぐり抜けたものの記録に使う）
function burned(s) { s.flags.burnY = s.year; }

/* ---- 立場：数でない条件のとき、要るものを短く ---- */
function riseReq(s, i) {
  if (!i || i.need || !i.next) return "";
  const n = i.next, en = Math.round(s.en);
  if (/戦国大名/.test(n)) return (s.year < 1467 ? "応仁の乱のあと・" : "") + "縁 " + en;
  if (/正室$|^再縁$|女房/.test(n)) return "縁談しだい・縁 " + en;
  if (/後家/.test(n)) return "夫に先立たれたとき";
  return "時と運しだい";
}

/* ---- この時代のめあて（図鑑）。綴りの記録（recordLife）から判定する ---- */
const ERA_GOALS = [
  { id: "onin", label: "応仁の乱の京を生き延びる", test: (r) => (r.surv || []).includes("応仁の乱") },
  { id: "kikin", label: "名のある大飢饉（応永・寛正・天文）を生き延びる", test: (r) => (r.surv || []).some(n => /飢饉/.test(n)) },
  { id: "ikki", label: "正長か嘉吉の土一揆の京・畿内を生き延びる", test: (r) => (r.surv || []).some(n => /土一揆|徳政一揆/.test(n)) },
  { id: "san", label: "名のある災いを、一生で三つくぐり抜ける", test: (r) => (r.surv || []).length >= 3 },
  { id: "top", label: "立場の段の、いちばん上に立つ", test: (r) => !!r.top },
  { id: "kake", label: "節目の賭けで、一生のうちに三度報われる", test: (r) => (r.kw || 0) >= 3 },
  { id: "mago", label: "孫の顔を見る", test: (r) => (r.gk || 0) > 0 },
  { id: "kanreki", label: "数え六十一を迎える", test: (r) => (r.ky || 0) >= 61 }
];
function eraGoals(book) { const b = Array.isArray(book) ? book : []; return ERA_GOALS.map(g => ({ id: g.id, label: g.label, done: b.some(r => { try { return g.test(r); } catch (e) { return false; } }) })); }
const GUARD_NOTE = "初めての一生なので、幼いうちには死なないようにしてあります（数え15まで）。この時代、実際には、生まれた子の3人に1人以上が5歳を迎えられなかったと推計されています。";

/* ---------------- 最期のまとめ ---------------- */
// 辞世（このゲームのために詠んだもの）
const JISEI = {
  generic: "一期は夢　夢と知りつつ　はたらきて　覚めて見たれば　また夢のうち",
  epi: "はやり病　京も田舎も　わかずして　わが名ばかりは　はやらざりけり",
  poor: "年貢とて　納めし米の　山あれど　わが口に入る　粥のうすさよ",
  war: "名を上げむ　首を取らむと　出でしかど　取られし首は　わがものなりき",
  ashigaru: "槍一本　借りて出でたる　この身こそ　首帳にさへ　名は残らざれ",
  monk: "坐りても　坐りても見ぬ　わが心　灰になりなば　見ゆるものかは",
  long: "数へれば　知る人みなを　見送りて　われ一人のみ　粥をすすれり",
  rich: "土倉に　積みし証文　徳政の　風に吹かれて　あとかたもなし",
  kuge: "先例を　書き留めにけり　百巻に　わが死に方は　まだ先例なし",
  nameless: "譲状の　牛と田のあと　わが名あり　値の高さこそ　生きしあかしか",
  gekokujo: "主を討ち　国を取りしも　つかの間に　下より来たる　足音を聞く",
  geino: "舞ひ終へて　幕の向かうへ　去る身なり　拍手はあとの　者に残せよ",
  monto: "南無阿弥陀　ただひとことに　まかせたり　あとは御仏の　お手並み拝見"
};
function jisei(s) {
  if (s.age < 12) return null;
  const c = s.cause || "";
  if (s.flags.sengoku || s.flags.gekokujo === "ok") return JISEI.gekokujo;
  if (s.st === "ashigaru") return JISEI.ashigaru;
  if (/乱|合戦|戦|討たれ|強訴|所領|夜討ち|寝返り|下剋上/.test(c)) return JISEI.war;
  if (s.st === "so") return JISEI.monk;
  if (s.flags.monto) return JISEI.monto;
  if (s.st === "geino") return JISEI.geino;
  if (/疱瘡|疫病|三日病/.test(c)) return JISEI.epi;
  if (s.age >= 65) return JISEI.long;
  if (tierId(s) === "doso" || s.wealth > 300) return JISEI.rich;
  if (s.st === "kuge") return JISEI.kuge;
  if (s.st === "genin" || s.st === "furo") return JISEI.nameless;
  if (isCommoner(s) || /飢え/.test(c)) return JISEI.poor;
  return JISEI.generic;
}
function ojo(s) {
  let sc = s.toku + (s.st === "so" ? 15 : 0) + (s.flags.rinju ? 10 : 0) + (s.flags.monto ? 10 : 0) + rnd(-12, 12);
  if (s.age < 12) return { k: "rinne", t: "六道輪廻", d: "幼くして亡くなった子は、賽の河原で石を積むと言われます。地蔵菩薩が、助けに来てくれるそうです。" };
  if (sc >= 58) return { k: "gokuraku", t: "極楽往生", d: s.flags.monto ? "阿弥陀仏にすべてをまかせた人です。往生は、仏のほうで決めてくれたようです。" : "臨終のとき、紫の雲がたなびいたと周囲が言い張りました。往生伝によくある話です。" };
  if (sc >= 22) return { k: "rinne", t: "六道輪廻", d: "たぶん、また人間に生まれます。次も戦の世かもしれません。" };
  return { k: "jigoku", t: "地獄行き", d: "地獄の絵解きで見たとおりの場所に行くようです。絵より、ずっと広いそうです。" };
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
  if (s.age < 5) return "数えで" + kazoe(a) + "の、名もなき幼子";
  if (s.age < 14) return "数えで" + kazoe(a) + "で逝った" + STATUS[s.birthStatus].name + "の" + (s.sex === "m" ? "息子" : "娘");
  if (s.flags.sengokuVia === "shugo") return "守護から戦国大名になった当主";
  if (s.flags.sengoku) return "主家を倒して国を奪った守護代";
  if (s.flags.gekokujo === "fail") return "下剋上にしくじった守護代";
  if (s.flags.monzeki && s.st === "so") return s.birthStatus === "kouzoku" ? "法親王となった皇子" : "門跡となった公家の子";
  if (s.flags.bikuni) return "比丘尼御所に入った" + (s.birthStatus === "kouzoku" ? "皇女" : "姫君");
  if (s.flags.kokin) return "古今伝授を受けた公家";
  if (s.st === "kuge" && isOfficial(s) && (s.flags.kg || 0) >= 4) return KUGE_STEP[s.flags.kg] + "まで上った公家";
  if (s.flags.ny >= 3) return s.flags.nyTop === "kotou" ? "勾当内侍として御所を切り盛りした姫君" : "典侍に上った姫君";
  if (s.st === "kouzoku" && (s.flags.hon || 0) >= 1) return HON[s.flags.hon] + "に叙された" + (s.sex === "m" ? "親王" : "内親王");
  if (s.flags.shoban && s.st === "shugo") return "相伴衆に列した守護";
  if (s.flags.goken) return s.flags.goken === "kouken" ? "印判で家を守った後家" : "一期分を預かった後家";
  if (s.rank >= 14 && s.st !== "so") return "公卿まで上った貧乏公家";
  if (s.flags.zaikoku) return "家領の荘園に下った公家";
  if (s.flags.doboshu) return "阿弥号で将軍に仕えた" + (s.birthStatus === "geino" ? "河原の芸人" : "者");
  if (s.flags.niwashi) return "石の声を聞いた河原の庭師";
  if (s.flags.sogo === 3) return "五山の住持に上った禅僧";
  if (s.st === "so" && (s.flags.mlv || 0) >= 1 && !s.flags.monzeki && !s.flags.bikuni) { const i = monkInfo(s); return i.name.replace(/（.*$/, "") + "になった" + ({ ikko: "念仏の", hokke: "法華の", ji: "時衆の", rinka: "禅の", zen: "禅の", jodo: "念仏の", mitsu: "大寺の" }[s.flags.sect] || "") + (s.sex === "m" ? "僧" : "尼"); }
  if (s.flags.egoshu) return "堺の会合衆に加わった商人";
  if (s.flags.godo) return "博多の合議に加わった大商人";
  if (s.flags.keigo) return "警固衆として海に出た漁師";
  if ((s.flags.gz || 0) >= 2 && !s.flags.gzNo) return "座を率いた猿楽の大夫";
  if (s.flags.niwaTop) return "名のある庭師になった河原者";
  if ((s.flags.kuse || 0) >= 2) return "曲舞で名を上げた" + (s.sex === "m" ? "舞い手" : "女");
  if (s.flags.toiya && s.st === "bashaku") return "馬借から問屋になった" + (s.sex === "m" ? "男" : "女");
  if (s.flags.doso && s.st === "machishu") return "土倉・酒屋を開いた町衆";
  if (s.flags.kaga) return "百姓の持ちたる国をつくった門徒";
  if (s.flags.yamashiro) return "平等院の評定に座った山城の百姓";
  if (s.flags.wako) return "海の向こうで倭寇と呼ばれた男";
  if (s.flags.kenmin) return "遣明船で明を見た商人";
  if (s.flags.kirishitan) return "南蛮の神に祈った" + STATUS[s.st].name;
  if (s.flags.jushin && s.st === "kokujin") return (s.flags.ashiUp ? "足軽から" : s.flags.risen ? "百姓から" : s.flags.rodoEver ? "若党から" : "") + "重臣の列に上った" + (s.flags.ashiUp || s.flags.risen || s.flags.rodoEver ? "侍" : "国人");
  if (s.flags.ashiUp && s.st === "kokujin") return "足軽から侍に取り立てられた男";
  if (s.flags.ashiTaisho && s.st === "ashigaru") return "足軽を率いた足軽大将";
  if ((s.flags.kubi || 0) >= 3 && (s.st === "kokujin" || s.st === "ashigaru")) return "首を" + kanjiNum(s.flags.kubi) + "つ挙げた" + curLabel(s).replace(/（.*$/, "");
  if ((s.flags.fights || 0) >= 6 && (s.st === "kokujin" || s.st === "ashigaru")) return "小競り合いに明け暮れた" + curLabel(s).replace(/（.*$/, "");
  if (s.flags.hitotori) return "人を売って生きのびた足軽";
  if (s.flags.ryoLost && isBuke(s)) return (s.flags.lostWhy || "政変") + "で負け側についた" + STATUS[s.st].name;
  if (s.flags.katoku && isBuke(s)) return "家督を継いだ" + (s.st === "shugo" ? (tierId(s) === "shugodai" ? "守護代家の当主" : "守護家の当主") : "国人");
  if (s.st === "so") return (s.flags.shido ? "自分で頭を剃った" : ({ zen: "禅寺に生きた", rinka: "坐禅に生きた", ikko: "念仏の道場を守った", hokke: "題目を唱え続けた", ji: "念仏を唱えて歩いた", jodo: "念仏にすがった", mitsu: "山の大寺に生きた" }[s.flags.sect] || "仏にすがった")) + (s.sex === "m" ? "僧" : "尼");
  if (s.st === "ashigaru") return "槍一本で戦を渡った足軽";
  if (s.flags.ashigaruEver) return "足軽から足を洗った男";
  if (s.flags.rodoUp) return "若党から身を起こした侍";
  if (s.flags.risen) return "百姓から侍になった地侍";
  if (s.st === "kokujin" && s.flags.rodo) return "主人の戦に生きた若党";
  if ((s.flags.ikki || 0) >= 1) return "土倉の証文を破った" + STATUS[s.st].name;
  if (s.flags.soldChild) return "子を手放して冬を越した" + STATUS[s.st].name;
  if (s.flags.chosan) return "村ごと山にこもった百姓";
  if (s.flags.monto) return "講の念仏に生きた" + STATUS[s.st].name;
  if (s.flags.hokke) return "題目を唱えた京の町衆";
  if (s.st === "furo") return "村を捨てた流れ者";
  if (s.st === "geino") {
    const g = gkind(s);
    if (s.birthStatus !== "geino") return "遊女屋に入った" + STATUS[s.birthStatus].name + "の娘";
    return { sarugaku: "猿楽の舞台に生きた芸人", kawara: "河原に生きた河原者", shomonji: "家々の門口で舞った声聞師", yujo: "京の遊女屋に生きた" + sx }[g] || "芸に生きた者";
  }
  if (s.st === "genin") return { jizamurai: "地侍の館に仕えた下人", myoshu: "名主の田を耕し続けた下人", tera: "経を聞きながら働いた寺の下人", kuge: "貧乏公家に仕えた下人" }[geninMaster(s)] || "名を残さなかった下人";
  if (s.birthStatus === "genin" && s.st !== "genin") return "下人の身から抜け出した" + STATUS[s.st].name;
  if (s.flags.nyobo) return "内裏の女房となった姫君";
  if (s.st === "bashaku") return "馬と歩いた近江の馬借";
  if (tierId(s) === "doso") return "一揆に怯えて暮らした土倉";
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
    kidsTree: lineageKids(s), grandKids: s.children.reduce((a, c) => a + (c.kids || []).length, 0),
    tier: s.tier ? { label: s.tier.label, share: s.tier.share } : null,
    birthYear: s.birthYear, deathYear: s.year,
    birthWareki: warekiFull(s.birthYear), deathWareki: warekiFull(s.year),
    region: REGION[s.birthRegion] + (s.birthKuni && s.birthRegion !== "kyo" ? "（" + s.birthKuni.n + "）" : ""), deathRegion: REGION[s.region],
    kyonen: s.age + 1, age: s.age,
    cause: s.cause, causeDesc: s.causeDesc,
    finalLabel: curLabel(s), rank: s.rank, rankName: RANKS[s.rank],
    wealth: s.wealth, wealthText: fmtW(s.wealth),
    kids, grown, kidsDied: died,
    married: s.marriages,
    jisei: jisei(s), ojo: ojo(s), epithet: (s._ep = s._ep || epithet(s)),
    ie: s.ie ? { gen: s.ie.gen, age0: s.ie.age0, from: s.ie.from, house: s.house ? { id: s.house.id, name: s.house.name, gen: s.house.gen } : null } : null, era: ERA_ID,
    birthP: s.birthP, odds: Math.round(1 / s.birthP),
    sex: s.sex, nameRecorded: s.sex === "m" ? ((isOfficial(s) && s.rank >= 9) || s.st === "shugo" || s.flags.sengoku) : false,
    stats: { hp: Math.round(s.hp), sai: Math.round(s.sai), en: Math.round(s.en), toku: Math.round(s.toku) },
    war: s.flags.fights ? { fights: s.flags.fights, kubi: s.flags.kubi || 0, sakigake: s.flags.sakigake || 0, ko: Math.floor(s.ko || 0), kanjo: s.flags.kanjo || 0, gunchu: s.flags.gunchu || 0 } : null,
    album: albumPick(s),
    paths: pathsOf(s),
    // くぐり抜けたもの（名のある出来事は名で、火事と戦は回数で）と、節目の賭け・段の頂上（図鑑のめあて）
    surv: (s.surv || []).filter(x => !x.g).map(x => x.n),
    survList: (s.surv || []).map(x => ({ n: x.n, y: x.y, c: x.c || 0 })),
    kakeN: s.flags.kakeN || 0, kakeWin: s.flags.kakeWin || 0, top: !!s.flags.topReached, guarded: !!s.guardChild
  };
}

/* ---------------- たどった道（図鑑） ---------------- */
const PATHS = [
  { id: "shukke", label: "出家した", test: (s) => s.st === "so" && !s.flags.shido },
  { id: "shido", label: "自分で頭を剃った", test: (s) => !!s.flags.shido },
  { id: "zenji", label: "五山・十刹・諸山の住持になった", test: (s) => !!s.flags.sogo },
  { id: "furo", label: "村を捨てて流れ者になった", test: (s) => s.st === "furo" },
  { id: "kyo", label: "村を出て京で暮らした", test: (s) => !!s.flags.kyoEver || (s.region === "kyo" && s.birthRegion !== "kyo") },
  { id: "rodo", label: "国人の若党として仕えた", test: (s) => !!s.flags.rodoEver },
  { id: "rodoUp", label: "若党から侍に取り立てられた", test: (s) => !!s.flags.rodoUp },
  { id: "risen", label: "百姓から侍になった", test: (s) => !!s.flags.risen },
  { id: "ashigaru", label: "足軽になった", test: (s) => !!s.flags.ashigaruEver },
  { id: "ashiTaisho", label: "足軽大将になった", test: (s) => !!s.flags.ashiTaisho },
  { id: "ashiUp", label: "足軽から侍に取り立てられた", test: (s) => !!s.flags.ashiUp },
  { id: "sakigake", label: "先駆けで武功を立てた", test: (s) => (s.flags.sakigake || 0) >= 3 },
  { id: "gunchu", label: "軍忠状の証判をもらった", test: (s) => !!s.flags.gunchu },
  { id: "kanjo", label: "感状を賜った", test: (s) => !!s.flags.kanjo },
  { id: "lord", label: "国人領主に取り立てられた", test: (s) => !!s.flags.lord },
  { id: "jushin", label: "寄親として寄子を預かった", test: (s) => !!s.flags.jushin },
  { id: "otonaSel", label: "寄合でおとなに選ばれた", test: (s) => !!s.flags.otonaSel },
  { id: "gachi", label: "町の月行事を務めた", test: (s) => !!s.flags.gachi },
  { id: "genin", label: "下人に身を落とした", test: (s) => s.st === "genin" && s.birthStatus !== "genin" },
  { id: "freed", label: "下人の身から抜け出した", test: (s) => s.birthStatus === "genin" && s.st !== "genin" },
  { id: "bashaku", label: "馬借になった", test: (s) => s.st === "bashaku" && s.birthStatus !== "bashaku" },
  { id: "yujo", label: "遊女屋に入った", test: (s) => s.flags.geinoKind === "yujo" },
  { id: "ikki", label: "土一揆に加わった", test: (s) => (s.flags.ikki || 0) >= 1 },
  { id: "ichimi", label: "一味神水を飲んだ", test: (s) => !!s.flags.ichimi },
  { id: "chosan", label: "村ごと逃散した", test: (s) => !!s.flags.chosan },
  { id: "monto", label: "一向宗の門徒になった", test: (s) => !!s.flags.monto },
  { id: "hokke", label: "法華宗の檀那になった", test: (s) => !!s.flags.hokke },
  { id: "katoku", label: "家督を継いだ", test: (s) => !!s.flags.katoku },
  { id: "ryo", label: "負け側について所領を失った", test: (s) => !!s.flags.ryoLost },
  { id: "kishomon", label: "起請文に名を連ねた", test: (s) => !!s.flags.kishomon },
  { id: "teppo", label: "鉄砲を手に入れた", test: (s) => !!s.flags.teppo },
  { id: "karamono", label: "唐物を手に入れた", test: (s) => !!s.flags.karamono },
  { id: "soldChild", label: "子を手放した", test: (s) => !!s.flags.soldChild },
  { id: "yamashiro", label: "山城国一揆の評定に加わった", test: (s) => !!s.flags.yamashiro },
  { id: "kaga", label: "加賀の一向一揆に加わった", test: (s) => !!s.flags.kaga },
  { id: "wako", label: "倭寇の船に乗った", test: (s) => !!s.flags.wako },
  { id: "kenmin", label: "遣明船に乗った", test: (s) => !!s.flags.kenmin },
  { id: "kirishitan", label: "南蛮の教えを受けた", test: (s) => !!s.flags.kirishitan },
  { id: "gekokujo", label: "下剋上を果たした", test: (s) => !!s.flags.sengoku },
  { id: "kugyo", label: "公卿に上った", test: (s) => s.rank >= 14 },
  { id: "zaikoku", label: "家領の荘園に下った", test: (s) => !!s.flags.zaikoku },
  { id: "kokin", label: "古今伝授を受けた", test: (s) => !!s.flags.kokin },
  { id: "nyobo", label: "内裏の女房になった", test: (s) => !!s.flags.nyobo },
  { id: "monzeki", label: "門跡寺院に入った", test: (s) => !!s.flags.monzeki },
  { id: "bikuni", label: "比丘尼御所に入った", test: (s) => !!s.flags.bikuni },
  { id: "doboshu", label: "阿弥号で将軍に仕えた", test: (s) => !!s.flags.doboshu },
  { id: "niwashi", label: "庭づくりで名を上げた", test: (s) => !!s.flags.niwashi },
  { id: "s_zen", label: "五山の禅寺に入った", test: (s) => s.st === "so" && s.flags.sect === "zen" },
  { id: "s_rinka", label: "林下の禅寺に入った", test: (s) => s.st === "so" && s.flags.sect === "rinka" },
  { id: "s_ikko", label: "一向宗の道場に入った", test: (s) => s.st === "so" && s.flags.sect === "ikko" },
  { id: "s_hokke", label: "法華宗の寺に入った", test: (s) => s.st === "so" && s.flags.sect === "hokke" },
  { id: "s_ji", label: "時衆に加わった", test: (s) => s.st === "so" && s.flags.sect === "ji" },
  { id: "s_jodo", label: "浄土宗の寺に入った", test: (s) => s.st === "so" && s.flags.sect === "jodo" },
  { id: "s_mitsu", label: "比叡山・高野山などの大寺に入った", test: (s) => s.st === "so" && s.flags.sect === "mitsu" },
  { id: "jushoku", label: "寺の住持や坊主になった", test: (s) => (s.flags.mlv || 0) >= 1 },
  { id: "shoden", label: "昇殿を許された", test: (s) => (s.flags.kg || 0) >= 1 },
  { id: "naishi", label: "掌侍（内侍）になった", test: (s) => (s.flags.ny || 0) >= 2 },
  { id: "hon", label: "品位を授かった", test: (s) => (s.flags.hon || 0) >= 1 },
  { id: "shoban", label: "相伴衆に加わった", test: (s) => !!s.flags.shoban },
  { id: "daimyo", label: "守護から戦国大名になった", test: (s) => s.flags.sengokuVia === "shugo" },
  { id: "oku", label: "嫁ぎ先の奥を取り仕切った", test: (s) => !!s.flags.oku },
  { id: "goken", label: "後家として家を預かった", test: (s) => !!s.flags.goken },
  { id: "shop", label: "店を構えた", test: (s) => !!s.flags.shop },
  { id: "doso", label: "土倉・酒屋を開いた", test: (s) => !!s.flags.doso },
  { id: "egoshu", label: "会合衆や町の合議に加わった", test: (s) => !!(s.flags.egoshu || s.flags.godo) },
  { id: "toiya", label: "問屋を構えた", test: (s) => !!s.flags.toiya },
  { id: "funemochi", label: "舟持ちになった", test: (s) => !!s.flags.bigboat },
  { id: "keigo", label: "警固衆に加わった", test: (s) => !!s.flags.keigo },
  { id: "tayu", label: "猿楽の座の大夫になった", test: (s) => (s.flags.gz || 0) >= 2 && !s.flags.gzNo },
  { id: "kuse", label: "曲舞の舞台に立った", test: (s) => (s.flags.kuse || 0) >= 1 },
  { id: "long", label: "数え七十を越えて生きた", test: (s) => s.age >= 69 },
  { id: "kids", label: "七人以上の子をもうけた", test: (s) => s.children.length >= 7 },
  { id: "mago", label: "孫の顔を見た", test: (s) => s.children.some(c => (c.kids || []).length) },
  { id: "chakuson", label: "孫として家を継いだ", test: (s) => !!(s.ie && s.ie.via) },
  { id: "career", label: "家業を離れて別の道に進んだ", test: (s) => (s.flags.careers || []).length > 0 },
  { id: "hokoshu", label: "将軍の奉公衆に加わった", test: (s) => !!s.flags.hokoshu },
  { id: "kumano", label: "熊野比丘尼として諸国を回った", test: (s) => !!s.flags.kumano },
  { id: "kado", label: "大名に招かれて和歌を教えた", test: (s) => !!s.flags.kado }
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
// 生きている孫。inner：家の孫（息子の子と、家に残った娘の子）。嫁いだ娘の子は外孫
function ieGrand(s) {
  const o = [];
  s.children.forEach((c, ci) => (c.kids || []).forEach((g, gi) => { if (g.alive && g.y <= s.year) o.push({ c, ci, g, gi, inner: c.sex === "m" || !c.out }); }));
  return o;
}
function viaOf(s, g) { return s.children.find(c => (c.kids || []).includes(g)) || null; }
// 跡取りに決まっている子（決まっていなければ、いちばん上の男子、いなければいちばん上の子）。
// 跡取りの子が亡くなって嫡孫が決まっていれば嫡孫。子が皆亡くなっていれば、家の孫のいちばん上の男子（継嗣令・尼子晴久）
function ieDes(s) {
  const kids = ieKids(s);
  const h = kids.find(c => c.heir); if (h) return h;
  const gh = grandHeir(s); if (gh) return gh.g;
  const old = (a) => a.slice().sort((x, y) => x.y - y.y)[0];
  const k = old(kids.filter(c => c.sex === "m")) || old(kids); if (k) return k;
  const gs = ieGrand(s).filter(x => x.inner).map(x => x.g);
  return old(gs.filter(g => g.sex === "m")) || old(gs) || null;
}
const SRC_GAISON = "Wikipedia「吉川元春」（母は吉川国経の娘。父の毛利元就によって母の実家の吉川氏に養子として送り込まれ、家督を継いだ）";
// 生きている子と孫（跡取りの候補）。to は跡取りが生きる版。孫の i は「子の番号.孫の番号」
function heirCandidates(s, I) {
  const L = ieLib(I);
  if (!s || !s.children) return [];
  const to = L ? L.destOf(s.year, ERA_ID).id : ERA_ID;
  const rule = inheritRule(s, heirBaseOf(s.st, s, null));
  const stName = STATUS[heirBaseOf(s.st, s, null).st].name;
  const kids = s.children.map((c, i) => ({ c, i })).filter(x => x.c.alive && x.c.y <= s.year).map(({ c, i }) => ({
    i, ci: i, name: childName(c, s.year), sex: c.sex, age: s.year - c.y, kazoe: s.year - c.y + 1, heir: c === rule.des, out: !!c.out, rel: c.sex === "m" ? "息子" : "娘",
    to, wealth: Math.round(s.wealth * rule.share(c) * 10) / 10, unit: W_UNIT, status: STATUS[heirBaseOf(s.st, s, c).st].name
  })).sort((a, b) => (b.heir - a.heir) || (b.age - a.age));
  const grand = ieGrand(s).map(({ c, ci, g, gi, inner }) => ({
    i: ci + "." + gi, ci, gi, grand: true, name: childName(g, s.year), sex: g.sex, age: s.year - g.y, kazoe: s.year - g.y + 1, heir: g === rule.des, out: false,
    rel: inner ? "孫" : "外孫", via: { name: childName(c, c.alive ? s.year : c.y + (c.dieAge || 0)), sex: c.sex, alive: !!c.alive, rel: c.sex === "m" ? "息子" : "娘" },
    to, wealth: Math.round(s.wealth * rule.share(g) * 10) / 10, unit: W_UNIT, status: stName
  })).sort((a, b) => (b.heir - a.heir) || (a.ci - b.ci) || (b.age - a.age));
  return kids.concat(grand).sort((a, b) => b.heir - a.heir);
}
// 候補の番号（子は数、孫は「子.孫」）から、その人と間の子を引く
function ieWho(s, i) {
  let ci = i, gi = null;
  if (i && typeof i === "object") { ci = i.ci; gi = i.gi == null ? null : i.gi; }
  else if (typeof i === "string" && i.includes(".")) { const p = i.split("."); ci = +p[0]; gi = +p[1]; }
  else ci = +i;
  const via = gi == null ? null : s.children[ci];
  const c = gi == null ? s.children[ci] : via && (via.kids || [])[gi];
  return { c, via, ci, gi };
}
// 家系図に載せる子と孫（docs/ie.md 9）。dy は亡くなった年
function kidRec(k, year) {
  const dead = !k.alive;
  return { name: nameOf(k.nm, dead ? (k.dieAge || 0) : year - k.y, k.sex) || "（名は伝わらない）", sex: k.sex, by: k.y, dy: dead ? k.y + (k.dieAge || 0) : null, alive: !dead, dieAge: dead ? k.dieAge || 0 : null };
}
function lineageKids(s) {
  return s.children.map(c => Object.assign(kidRec(c, s.year), { married: !!c.married, spouse: c.spouse || "", kids: (c.kids || []).map(g => kidRec(g, s.year)) }));
}
// 孫が継いだとき、間の子を家の綴りに「継がなかった代」として残す記録
function ieViaRec(h) {
  const v = h && h.heir && h.heir.via;
  if (!v) return null;
  const num = (x) => typeof x === "number" && isFinite(x);
  return { house: h.house.id, hn: h.house.name, gen: h.house.gen - 1, era: h.from, name: v.name || "（名は伝わらない）", sex: v.sex === "f" ? "f" : "m", by: num(v.by) ? v.by : null, dy: v.alive === false && num(v.dy) ? v.dy : null, ky: v.alive === false && num(v.dy) && num(v.by) ? v.dy - v.by + 1 : null,
    label: v.label || "家を継がなかった", cause: v.cause || "", ep: "", played: false, kids: v.kids || [], heir: v.gi != null ? { ci: v.gi } : undefined };
}
// 受け渡しデータ（v1）を作る
function makeHandoff(s, i, I) {
  const L = ieLib(I);
  const W = ieWho(s, i), c = W.c, via = W.via;
  if (!c || !c.alive || c.y > s.year) return null;
  const age = Math.max(0, s.year - c.y);
  const base = heirBaseOf(s.st, s, c), rule = inheritRule(s, heirBaseOf(s.st, s, null));
  const share = rule.share(c), des = rule.des === c || (!!via && rule.des === via);
  const pName = myName(s);
  // 親と同じ名にならないように（通字は残して、二文字目を替える）
  if (c.nm && childName(c, s.year) === pName) for (const k of ["adult", "given"]) if (c.nm[k] && c.nm[k].length >= 2 && !/親王/.test(c.nm[k])) { const ch = ["光", "長", "信", "経", "時", "親", "重", "資", "俊", "忠", "房", "業"].filter(x => x !== c.nm[k][1]); c.nm[k] = c.nm[k][0] + pick(ch) + c.nm[k].slice(2); break; }
  const H0 = s.house || null;
  // 孫が継ぐとき：嫁いだ娘の子（外孫）は、養子として家の名字を名乗る
  const cn = c.nm ? ieClone(c.nm) : c.nm;
  if (via && cn && cn.uji) { const hu = (H0 && H0.uji) || (s.nm && s.nm.uji) || (via.nm && via.nm.uji) || ""; if (hu) cn.uji = hu; }
  const cText = via ? nameOf(cn, age, c.sex) : childName(c, s.year);
  const uji = base.uji || (cn && cn.uji) || (H0 && H0.uji) || "";
  const myoji = (cn && cn.myoji) || (H0 && H0.myoji) || "";
  const tsuji = (cn && cn.tsuji) || (H0 && H0.tsuji) || "";
  const house = {
    id: H0 ? H0.id : (L ? L.newHouseId() : "h_" + Date.now().toString(36)),
    gen: (H0 ? H0.gen : 1) + (via ? 2 : 1), uji, myoji, tsuji,
    founder: H0 ? H0.founder : { name: pName, era: ERA_ID, year: s.birthYear },
    origin: H0 ? H0.origin : ERA_ID + ":" + s.birthStatus,
    name: H0 && H0.name && (!myoji || H0.myoji) ? H0.name : houseNameOf({ uji: base.st === "genin" ? "" : uji, myoji }, H0 ? H0.founder.name : ((s.nm && s.nm.secular) || pName))
  };
  const ri = (() => { try { return riseInfo(s); } catch (e) { return null; } })();
  const fl = Object.assign({}, houseFlags(s, c, des), base.flags || {});
  if (jobOf(s) && base.st === s.st && !jobOf(s).servant) fl.job = s.flags.job; // 職人・座・芸の座は、家の職として子に伝わる
  // 親族：もう一人の親・祖父母・兄弟姉妹（跡取りから見た続柄）。孫が継ぐときは、間の子とその連れ合い・兄弟姉妹・おじおば
  const kin = [];
  if (via) {
    const va = s.year - via.y, side = via.sex === "m" ? "父方" : "母方";
    kin.push({ rel: via.sex === "m" ? "父" : "母", sex: via.sex, age: via.alive ? va : (via.dieAge || 0), alive: !!via.alive, nm: ieClone(via.nm), name: childName(via, via.alive ? s.year : via.y + (via.dieAge || 0)) });
    if (via.married && via.spNm) kin.push({ rel: via.sex === "m" ? "母" : "父", sex: via.sex === "m" ? "f" : "m", age: Math.max(age + 15, va + (via.sex === "m" ? -3 : 3)), alive: !!via.spAlive, nm: ieClone(via.spNm), name: via.spouse || "" });
    if (s.married && s.spouse) kin.push({ rel: s.sex === "m" ? "祖母" : "祖父", side, sex: s.sex === "m" ? "f" : "m", age: Math.max(va + 16, s.age + (s.sex === "m" ? -3 : 3)), alive: !!s.spouseAlive, nm: ieClone(s.spouse.nm), name: spouseName(s) || "" });
    (via.kids || []).forEach((x, j) => {
      if (x === c || !x.alive || x.y > s.year) return;
      const older = x.y < c.y || (x.y === c.y && j < W.gi);
      kin.push({ rel: older ? (x.sex === "m" ? "兄" : "姉") : (x.sex === "m" ? "弟" : "妹"), sex: x.sex, age: s.year - x.y, alive: true, nm: ieClone(x.nm), name: childName(x, s.year) });
    });
    s.children.forEach((x) => {
      if (x === via || !x.alive || x.y > s.year) return;
      const older = x.y < via.y;
      kin.push({ rel: x.sex === "m" ? (older ? "伯父" : "叔父") : (older ? "伯母" : "叔母"), side, sex: x.sex, age: s.year - x.y, alive: true, nm: ieClone(x.nm), name: childName(x, s.year) });
    });
  }
  if (!via && s.married && s.spouse) {
    const eldest = Math.max(age, ...ieKids(s).map(x => s.year - x.y));
    const oa = s.sex === "m" ? Math.max(eldest + 15, s.age - Math.round(rnd(0, 9))) : Math.max(eldest + 17, s.age + Math.round(rnd(0, 9)));
    kin.push({ rel: s.sex === "m" ? "母" : "父", sex: s.sex === "m" ? "f" : "m", age: oa, alive: !!s.spouseAlive, nm: ieClone(s.spouse.nm), name: spouseName(s) || "" });
  }
  if (!via) (s.kin || []).filter(k => k.alive && (k.rel === "父" || k.rel === "母")).forEach(k => kin.push({ rel: k.rel === "父" ? "祖父" : "祖母", side: s.sex === "m" ? "父方" : "母方", sex: k.sex, age: k.age, alive: true, nm: ieClone(k.nm), st: k.st, name: kinName(k) || "" }));
  if (!via) s.children.forEach((x, j) => {
    if (x === c || !x.alive || x.y > s.year) return;
    const older = x.y < c.y || (x.y === c.y && j < i);
    kin.push({ rel: older ? (x.sex === "m" ? "兄" : "姉") : (x.sex === "m" ? "弟" : "妹"), sex: x.sex, age: s.year - x.y, alive: true, nm: ieClone(x.nm), name: childName(x, s.year), heir: x === rule.des ? 1 : 0 });
  });
  const region = fixRegion(base.st, s.region, s);
  const kuniOk = s.birthKuni && region === s.birthRegion;
  return {
    v: 1, from: ERA_ID, to: L ? L.destOf(s.year, ERA_ID).id : ERA_ID, year: s.year,
    house,
    heir: {
      nm: cn, nameText: cText, sex: c.sex, birthYear: c.y, age,
      status: base.st, birth: base.birth, statusLabel: STATUS[base.st].name, tier: ieTier(s, base, c, des),
      region, birthRegion: region, kuni: kuniOk ? s.birthKuni.n : null,
      wealth: Math.round(s.wealth * share * 100) / 100, unit: W_UNIT, incomeRef: STATUS[base.st].income,
      rise: ri ? { name: ri.name } : null, flags: fl,
      newName: !!base.newName, designated: des, share: Math.round(share * 1000) / 1000, nShare: rule.n, rule: via ? viaRule(s, c, via, W, rule) : rule.text, ruleSrc: via ? (via.sex === "f" && via.out ? SRC_GAISON : SRC_CHAKUSON) : rule.src, note: base.note || "",
      via: via ? { name: childName(via, via.alive ? s.year : via.y + (via.dieAge || 0)), sex: via.sex, alive: !!via.alive, by: via.y, dy: via.alive ? null : via.y + (via.dieAge || 0), dieAge: via.alive ? null : via.dieAge || 0, cause: via.alive ? "" : via.cause || "",
        married: !!via.married, spouse: via.spouse || "", ci: W.ci, gi: W.gi, label: via.alive ? "家を継がなかった（" + (via.sex === "m" ? "子に家を譲った" : via.out ? "他家に嫁いだ" : "子に家を譲った") + "）" : "家を継がずに亡くなった", kids: (via.kids || []).map(g => kidRec(g, s.year)) } : undefined
    },
    parent: { name: pName, sex: s.sex, rel: via ? (s.sex === "f" ? "祖母" : "祖父") : (s.sex === "f" ? "母" : "父"), deathYear: s.year, cause: s.cause, finalLabel: curLabel(s), epithet: s._ep || epithet(s), kyonen: s.age + 1, birthYear: s.birthYear, status: s.st, nm: ieClone(s.nm), age: s.age },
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
  if (s.flags.job) { if (same && JOBS[s.flags.job] && !JOBS[s.flags.job].servant) { s.flags.jobSt = s.st; if (s.flags.job === "sarugaku") s.flags.geinoKind = "sarugaku"; } else delete s.flags.job; }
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
  const P = h.parent || {}, via = hr.via || null;
  // 孫が継ぐときは、亡くなったのは祖父（祖母）。間の子（父か母）は、生きていることもある
  const relP = via ? (P.sex === "f" ? "祖母" : "祖父") : (P.sex === "f" ? "母" : "父");
  const kin = [{ rel: relP, side: via ? (via.sex === "f" ? "母方" : "父方") : undefined, sex: P.sex === "f" ? "f" : "m", age: Math.max(0, (P.kyonen || 30) - 1), alive: false, nm: same && P.nm ? ieClone(P.nm) : { call: P.name || "" }, st: s.st }];
  if (via && !(h.kin || []).some(k => k.rel === (via.sex === "f" ? "母" : "父"))) kin.push({ rel: via.sex === "f" ? "母" : "父", sex: via.sex === "f" ? "f" : "m", age: Math.max(age + 15, via.by != null ? (via.alive ? year - via.by : (via.dieAge || 0)) : age + 20), alive: via.alive !== false, nm: { call: via.name || "" }, st: s.st });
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
  got.push(Math.abs(s.wealth) < 0.05 ? "財：なし" : "財 " + (s.wealth < 0 ? "借財 " : "") + fmtW(Math.abs(s.wealth)) + " " + W_UNIT + (hr.nShare > 1 ? (hr.via ? "（子" + hr.nShare + "人の取り分のうち）" : "（子" + hr.nShare + "人で分けて）") : ""));
  const ht = houseFlagText(s.flags);
  if (ht.length) got.push("家に付くもの：" + ht.join("・"));
  if (house.myoji || house.uji) got.push((house.myoji ? "名字「" + house.myoji + "」" : "氏「" + house.uji + "」") + (house.tsuji ? "と、通字の「" + house.tsuji + "」" : ""));
  s.ie = { gen, age0: age, from: h.from, fromYear: h.year, parent: { name: P.name, sex: P.sex, rel: relP, cause: P.cause, kyonen: P.kyonen, epithet: P.epithet, finalLabel: P.finalLabel, deathYear: P.deathYear },
    via: via ? { name: via.name, sex: via.sex, alive: via.alive !== false } : null,
    got, rule: hr.rule || (via ? "孫として家を継ぎました。" : ""), ruleSrc: hr.ruleSrc, note: note + note2, designated: !!hr.designated, moved: !same };
  s.ie.rite = ieRite(s, P);
  s.ie.joke = ieJoke(s, h, hr);
  const pw = relP + "「" + (P.name || "") + "」";
  s.logs = [{ age, year, t: ieWareki(year) + "（" + year + "年）、" + pw + "が亡くなり、" + REGION[s.region] + "で家を継ぐ。第" + kanjiNum(gen) + "代、数え" + (age + 1) + "。名は「" + myName(s) + "」。" + s.ie.rule + note + note2, k: "birth", src: hr.ruleSrc || base.src }];
  s.birthP = STATUS[s.birthStatus].p || 1;
  s._alb = albState(s);
  return s;
}
function ieJokeBase(s, h, hr) {
  const a = s.age;
  if (s.st === "genin") return "受け継いだのは、主人の家での仕事です。主人のほうは、代替わりの挨拶もしませんでした。";
  if (hr.via && hr.via.alive !== false && a >= 15) return (hr.via.sex === "f" ? "母" : "父") + "は健在ですが、家の主はあなたです。正月の上座にどちらが座るかで、少しもめました。";
  if (hr.via && hr.via.alive === false && a < 15) return "祖父母の代から、あなたを待っていた家です。家の者は、亡き" + (hr.via.sex === "f" ? "母" : "父") + "の面影を、あなたの顔に探しています。";
  if (s.wealth < 0) return "借財も、律儀に受け継ぎました。こればかりは、誰も分けてほしがりません。";
  if (a < 5) return "数え" + (a + 1) + "の当主です。家の者は、当主の言いつけより、乳の出を気にしています。";
  if (a >= 45) return "数え" + (a + 1) + "で、ようやく家督です。待たされた分、白髪のほうが先に増えていました。";
  if (!hr.designated && hr.nShare > 1) return "跡取りは別の子に決まっていました。家を継ぐといっても、取り分は兄弟の分け前ほどです。";
  if (hr.nShare >= 5) return "兄弟姉妹は、あなたを入れて" + hr.nShare + "人。分ければ、一人分はこのくらいです。";
  return null;
}
// ― 室町版の決まり ―
const ERA_ID = "muromachi", ERA_NAME = "室町", W_UNIT = "貫";
function ieWareki(y) { return warekiFull(y); }
// 跡取りが受け継ぐ身分（この版の身分のキー）。出家した親は、出家前の身分で数える。c は跡取り
function heirBaseOf(st, s, c, depth) {
  if (st === "so" && !depth) return heirBaseOf(s.flags.shukkeFrom && s.flags.shukkeFrom !== "so" ? s.flags.shukkeFrom : s.birthStatus, s, c, 1);
  if (st === "kouzoku") return { st: "kouzoku", birth: "kouzoku", newName: true };
  // 足軽・流れ者の子は、村の百姓として数える（足軽は戦のときに雇われる身）
  if (st === "ashigaru") return { st: "hyakusho", birth: "hyakusho" };
  if (st === "furo") return { st: "furo", birth: "hyakusho" };
  if (STATUS[st] && STATUS[st].birth) return { st, birth: st };
  return { st: "hyakusho", birth: "hyakusho" };
}
// 家の性質として受け継ぐもの（所領・家職・暮らし向き）。位階・官職・僧の位・武功は受け継がない
const HOUSE_FLAGS = { ox: "牛", tools: "農具", land: "田と名主職", otona: "乙名の家", chigyo: "知行", yashiki: "堀をめぐらせた館", shiro: "城館", lord: "城館の主の家", toiya: "問屋", doso: "土倉", shop: "店", bigboat: "大きな舟", goodHorse: "名馬", risen: "村の有力な家" };
function houseFlags(s, c, des) {
  const o = {};
  for (const k in HOUSE_FLAGS) if (s.flags[k]) o[k] = s.flags[k];
  // 家督を継がない子には、家に付くものはほとんど残らない
  if (!des) { for (const k of ["otona", "chigyo", "yashiki", "shiro", "lord", "toiya", "doso", "goodHorse", "risen"]) delete o[k]; if (o.land > 1) o.land = 1; }
  return o;
}
function ieBuke(st) { return st === "shugo" || st === "kokujin"; }
// 相続：南北朝から室町にかけて、家督も財も嫡子が継ぐ単独相続が原則になっていく。庶子と娘の取り分は、ごくわずか
function inheritRule(s, base) {
  const kids = ieKids(s), des = ieDes(s);
  const pool = kids.slice(); if (des && !pool.includes(des)) pool.push(des); // 嫡孫が跡取りなら、子と並んで数える
  const upper = ieBuke(base.st) || base.st === "kuge" || base.st === "kouzoku";
  const part = (c) => upper ? (c === des ? 9 : (c.sex === "f" ? 0.4 : 1)) : (c === des ? 4 : 1);
  const tot = pool.reduce((a, c) => a + part(c), 0) || 1;
  // 孫の取り分：間の子が生きていれば、その子の分をそのまま譲り受ける。亡くなっていれば、兄弟の一人分ほど
  const share = (c) => { if (pool.includes(c)) return part(c) / tot; const v = viaOf(s, c); if (v && pool.includes(v)) return part(v) / tot; return part(c) / (tot + part(c)); };
  const what = base.st === "gyomin" ? "家と舟" : ["machishu", "geino", "furo", "bashaku"].includes(base.st) ? "家と家財" : "家と田";
  return {
    des, n: pool.length, share: (c) => pool.length ? share(c) : 1,
    text: base.st === "genin" ? "下人の家には、分けるほどの財はありません。"
      : upper ? "家督と家の財は、嫡子がまとめて継ぎました。庶子と娘の取り分は、わずかです。" : what + "は跡取りが継ぎ、残りを兄弟で少しずつ分けました。",
    src: upper ? "Wikipedia「家督」（鎌倉時代は家督の嫡子単独相続・遺産の分割相続が原則、室町時代には両者とも嫡子相続が原則とされた）／「惣領制」（南北朝時代から室町時代にかけて、惣領職の嫡長子単独相続制）" : undefined
  };
}
// 孫が継ぐときの相続の文
function viaRule(s, c, via, W, rule) {
  const pr = via.sex === "m" ? "父" : "母", vn = "「" + childName(via, via.alive ? s.year : via.y + (via.dieAge || 0)) + "」";
  if (via.sex === "f" && via.out) return "他家に嫁いだ母" + vn + "の実家に、外孫のあなたが養子として迎えられ、家を継ぎました。";
  if (!via.alive) return "跡を継ぐはずだった" + pr + vn + "は先に亡くなっていたので、その子のあなたが嫡孫として家を継ぎました。" + (rule.des === c ? "家督と家の財は、あなたがまとめて継ぎます。" : "取り分は、おじやおばと分けた残りです。");
  return pr + vn + "は家を継がず、その子のあなたに家が渡りました。" + (rule.des === via ? "家督と家の財は、" + pr + "の分をそのまま受け継ぎます。" : "取り分は、" + pr + "の分を受け継いだだけです。");
}
function ieTier(s, base, c, des) {
  const tid = tierId(s);
  if (jobOf(s)) return tid && (TIERS[base.birth] || []).some(t => t.id === tid) ? tid : null; // 家業を離れていたら、その職の暮らし向き
  if (base.birth === s.birthStatus && s.tier && (TIERS[base.birth] || []).some(t => t.id === s.tier.id)) return s.tier.id;
  if (base.birth === "hyakusho" && s.flags.otona && des) return "otona";
  return null;
}
function fixRegion(st, region, s) {
  if (["kouzoku", "kuge"].includes(st)) return region === "kyo" || !REGION[region] ? "kyo" : region; // 在国する公家もいる
  if (region === "kyo" && ["hyakusho", "gyomin", "kokujin", "bashaku"].includes(st)) return s && s.birthRegion && s.birthRegion !== "kyo" ? s.birthRegion : "kinai";
  return REGION[region] ? region : "kinai";
}
const KUNI_ST = ["hyakusho", "gyomin", "kokujin", "genin", "shugo", "furo"];
function ieMakeName(birth, sex, year, region, house, hr) {
  const uji = house.myoji || house.uji || undefined;
  const nm = makeName(birth, sex, year, region, { uji: ["kuge", "shugo", "kokujin"].includes(birth) ? uji : undefined, tsuji: house.tsuji || undefined, ord: 0 });
  if (uji && ["kuge", "shugo", "kokujin"].includes(birth)) nm.uji = uji;
  // 前の世の名を、この世の名乗り（名字と実名）に載せかえる
  const o = hr && hr.nm;
  if (o && ["kuge", "shugo", "kokujin"].includes(birth) && sex === "m" && (hr.age || 0) >= 13 && (o.given || o.adult) && !/親王|麻呂|丸$/.test(o.given || o.adult)) {
    nm.adult = (o.given || o.adult).slice(0, 2); if (o.kana) nm.kana = o.kana; nm._keep = 1;
  }
  return nm;
}
function heirSetup(s, g, base, h, hr) {
  const a = s.age, m = s.sex === "m", nm = s.nm;
  if (isNoble(s) && a > 12) {
    s.flags.genpuku = 1;
    if (m) s.rank = g && g.st === s.st && g.flags.genpuku ? g.rank : 0;
  }
  if (isBuke(s) && !m && a > 12) s.flags.genpuku = 1;
  if (isBuke(s) && m && a > 14) { s.flags.genpuku = 1; s.flags.coming = 1; }
  if (m && s.flags.genpuku && nm && nm.tsuji && !nm.adult && !nm.custom) nm.adult = twoChars(null, nm.tsuji, s.birthStatus === "kuge" ? NM.kugeSecond : NM.bukeSecond);
  if (["hyakusho", "gyomin", "bashaku", "machishu", "geino", "furo", "genin"].includes(s.st) && a > 15) s.flags.coming = 1;
  // 父が亡くなったあとの家督：兄弟がいれば家中が割れることもある（家督争い）。いなければ、そのまま当主に
  const P = h.parent || {};
  const bro = (h.kin || []).some(k => k.rel === "兄" || k.rel === "弟");
  if (isBuke(s) && m && a >= 15 && P.sex !== "f" && !s.flags.rodo) {
    if (hr.designated && !bro) s.flags.katoku = 1;
    else s.flags.katokuQ = 1;
  }
}
function ieRite(s, P) {
  const who = (s.ie && s.ie.parent && s.ie.parent.rel || (P.sex === "f" ? "母" : "父")) + "「" + (P.name || "") + "」";
  if (s.st === "genin") return who + "は、主人の言いつけで村の外れに葬られました。弔いの翌日も、仕事は休めませんでした。";
  if (isNoble(s)) return who + "の葬儀を寺に頼み、中陰の法要を終えて、家の主が替わりました。費えの工面のほうが、悲しむより先でした。";
  if (isBuke(s)) return who + "を菩提寺に葬り、四十九日が明けると、家臣たちが新しい主の顔をうかがいに来ました。";
  if (s.st === "machishu") return who + "の弔いを済ませると、町内の者が、これからは寄合に顔を出すようにと言いに来ました。";
  if (s.st === "geino") return who + "を河原の近くに葬り、翌日にはもう、次の興行の支度が始まっていました。";
  return who + "を村の墓に葬り、惣の寄合で、家を継いだことが告げられました。";
}
function ieJoke(s, h, hr) {
  if (isBuke(s) && s.sex === "m" && s.flags.katokuQ) return "家督の行方は、まだ決まっていません。家臣たちは、葬儀のあいだも兄弟の顔色を見比べていました。";
  return ieJokeBase(s, h, hr) || pick(["家を継ぐとは、田と借銭と、親戚づきあいを継ぐことでした。", "先代の口癖も、一緒に受け継いだようです。", "家の者は、新しい主の顔を、まだ少し値踏みしています。"]);
}
// ― 鎌倉の世から受け取る跡取り：身分の対応表 ―
const INHERIT_FROM = {
  from: "kamakura",
  rules: [
    { a: "御家人", b: "国人（国人領主の家）", src: "Wikipedia「国人」（国人の直接の源流は鎌倉時代の地頭職の武士で、土着して在地領主となった）" },
    { a: "荘官・非御家人", b: "国人・地侍（荘官の家は国人領主、ほかは侍の家）", src: "Wikipedia「国人」（荘官・郡司・郷司・保司の階層や、そこに出自することの多い地頭の系譜を引く武士）／「地侍」" },
    { a: "武士の郎従", b: "国人の若党" },
    { a: "公卿の家・諸大夫の家・地下の官人", b: "公家", src: "Wikipedia「公家」（鎌倉時代以降、武家に対比して宮廷貴族一般を公家と呼ぶようになった）" },
    { a: "百姓（名主の家は乙名）", b: "惣村の百姓", src: "Wikipedia「惣村」（鎌倉後期ごろから、百姓が地縁的に結合した自治的な村落が生まれた）／「名主」（名主は惣村・郷村の中で乙名などの指導的な立場を務めるようになった）" },
    { a: "町の民（借上の家は土倉）", b: "町衆", src: "Wikipedia「町衆」（室町時代から戦国時代の、土倉などの京都の裕福な商工業者）／「土倉」（借上が担保の品を土蔵に保管したことから土倉と呼ばれるようになった）" },
    { a: "遊女・傀儡", b: "芸能民（遊女屋・猿楽の座）", src: "Wikipedia「傀儡子」（傀儡子らの芸は、のちに猿楽に昇華した）" },
    { a: "非人", b: "河原者", src: "Wikipedia「河原者」（中世の代表的な被差別民の一種。非人に含まれるかどうかは論争がある）" },
    { a: "漁民・下人・流れ者・皇族", b: "漁民・海の民、下人、流れ者、皇族" }
  ]
};
function mapFrom(h, hr) {
  const f = hr.flags || {}, t = hr.tier, m = hr.sex !== "f", des = !!hr.designated, y = h.year;
  const reg0 = hr.region === "kamakura" ? "togoku" : hr.region === "michinoku" ? "ou" : REGION[hr.region] ? hr.region : "kinai";
  const R_ = INHERIT_FROM.rules;
  const jiza = y >= 1400 ? "jizamurai" : null;
  switch (hr.status) {
    case "gokenin": return { st: "kokujin", birth: "kokujin", tier: "kokujin", region: reg0, flags: des && f.shoryo ? { yashiki: 1 } : {}, note: "地頭職を足がかりに土地に根を張った家は、この世では国人と呼ばれます。", src: R_[0].src };
    case "gozoku": return t === "gesu" ? { st: "kokujin", birth: "kokujin", tier: "kokujin", region: reg0, note: "荘官の職を足場に、土地の国人として数えられる家になっていました。", src: R_[1].src }
      : { st: "kokujin", birth: "kokujin", tier: jiza, region: reg0, note: "在地の侍の家として、国人や地侍の列に連なります。", src: R_[1].src };
    case "bushi": return m ? { st: "kokujin", birth: "kokujin", tier: jiza, region: reg0, flags: { rodo: 1 }, note: "国人の家の若党として仕えます。" } : { st: "hyakusho", birth: "hyakusho", region: reg0 };
    case "kugyo": return { st: "kuge", birth: "kuge", tier: t === "sekke" ? "sekke" : "mid", region: "kyo", note: "公卿の家は、この世ではまとめて「公家」と呼ばれます。", src: R_[3].src };
    case "kizoku": return { st: "kuge", birth: "kuge", tier: t === "raku" ? "hinkyu" : "mid", region: "kyo", note: "諸大夫の家は、この世では「公家」の一つに数えられます。", src: R_[3].src };
    case "kanjin": return { st: "kuge", birth: "kuge", tier: "hinkyu", region: "kyo", note: "地下の官人の家も、この世では「公家」の末に数えられます。暮らし向きは、相変わらずです。", src: R_[3].src };
    case "kouzoku": return { st: "kouzoku", birth: "kouzoku", region: "kyo", newName: true };
    case "nomin": {
      const ot = (t === "myoshu" || f.myoshu) && des;
      return { st: "hyakusho", birth: "hyakusho", tier: ot ? "otona" : (["poor", "sakunin"].includes(t) ? t : "mid"), region: reg0, flags: Object.assign({}, f.ox ? { ox: 1 } : {}, f.tools ? { tools: 1 } : {}, f.land ? { land: 1 } : {}, ot ? { otona: 1 } : {}),
        note: ot ? "名主の家は、惣村の乙名として、村の寄合を取り仕切る家になっていました。" : "村は、百姓たちが寄合で物事を決める惣村になっていました。", src: ot ? R_[4].src : "Wikipedia「惣村」" };
    }
    case "gyomin": return { st: "gyomin", birth: "gyomin", tier: ["fune", "mid", "poor"].includes(t) ? t : "mid", region: reg0 };
    case "kyomin": {
      const tier = (t === "kashiage" || f.kashi) ? "doso" : (t === "shoku" || f.daiku || t === "ichi") ? "shokunin" : "poor";
      return { st: "machishu", birth: "machishu", tier, flags: t === "ichi" || f.shop ? { shop: 1 } : {}, note: (tier === "doso" ? "借上の家は、質物を土倉に預かる土倉になっていました。" : "町の民の家は、この世では町衆の一人です。") + (hr.region === "kamakura" ? "家は、鎌倉から京へ移っていました。" : ""), src: R_[5].src };
    }
    case "genin": return { st: "genin", birth: "genin", tier: t === "kuge" ? "kuge" : t === "tera" ? "tera" : t === "gokenin" && jiza ? "jizamurai" : "myoshu", region: reg0 };
    case "kugutsu": return { st: "geino", birth: "geino", tier: t === "ichiza" ? "sarugaku" : "yujo", note: t === "ichiza" ? "旅の傀儡の一座は、猿楽の座に加わっていました。" : "遊女の家は、この世でも遊女屋を営んでいます。", src: R_[6].src };
    case "hinin": return { st: "geino", birth: "geino", tier: "kawara", note: "河原に住み、庭づくりや皮の仕事を請け負う河原者の家として数えられます。", src: R_[7].src };
    case "furo": return { st: "furo", birth: "hyakusho", region: reg0 };
    default: return { st: "hyakusho", birth: "hyakusho", region: reg0 };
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
  heirCandidates, makeHandoff, INHERIT_FROM, ERA_ID, houseNameOf, ieViaRec, lineageKids, careerPaths, JOBS,
  tierById, BIRTH_KEYS, spendOptions, spend, setKanjin, nextKarma, REBIRTH_COST, newLife, advance, choose, summary, simulate, autoLife, wareki: warekiFull, REGION, STATUS, RANKS,
  riseInfo, curLabel, fmtW, kanjiNum, isMilestone, planOptions, setPlan, myName, renameSelf, kinAtHome, kinName, tierId,
  // 釣り合いの調整の点検用（tests/check.js）
  _bal: { careerOpts, careerRisk, CAREER_RISK, mieYear, lossYear, utokuYear, fallYear, balanceBranch, balanceYear, richRel, mieT, reiCost, REI, TOKUSEI_Y, chRiseRp, prepareYear },
  PATHS: PATHS.map(p => ({ id: p.id, label: p.label })),
  histMeta: (i) => { const h = HIST[i]; if (!h || !h.t || h.k !== "hist") return null; return { y: Array.isArray(h.y) ? h.y[0] : h.y }; },
  HIST_IDS: HIST.map((h, i) => h.t && h.k === "hist" ? i : -1).filter(i => i >= 0),
  riskOf, yojoInfo, yojo, planHint, TIERS,
  // 手触り：めあて・段の要るもの・初回の守りの一行（図鑑と一生の画面）、点検用
  eraGoals, riseReq, GUARD_NOTE, ERA_GOALS: ERA_GOALS.map(g => ({ id: g.id, label: g.label })),
  _feel: { kakeBranch, KAKE, JOYS, joyYear, survTrack, survNews, survName, hardMark, burned, GENERIC_W, SMALL_IDS: () => SMALL.map(e => e.id), smallW: (id) => { const e = SMALL.find(x => x.id === id); return e ? (e.w == null ? 1 : e.w) : null; } }, HIST_COUNT: HIST.filter(h => h.t && h.k === "hist").length, histTitle: (i) => { const h = HIST[i]; if (!h) return ""; const m = (h.t.match(/（([^）]*)）/g) || []).pop(); return (Array.isArray(h.y) ? h.y[0] : h.y) + "年 " + (m ? m.slice(1, -1) : h.t.slice(0, 14) + "…"); }, spouseName, childName, makeName, nameOf,
  _count: () => ({ births: BIRTH_KEYS.length, tiers: Object.values(TIERS).reduce((a, t) => a + t.length, 0), hist: HIST.filter(h => h.t && h.k === "hist").length, politics: POLITICS.length, events: EVENTS.length, small: SMALL.length, callbacks: CALLBACKS.length, paths: PATHS.length })
};
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.Muromachi = api;

})(typeof window !== "undefined" ? window : globalThis);
