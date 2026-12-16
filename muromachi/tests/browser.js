/* =========================================================
   1000万分の1 ― 室町版 ブラウザでの通し点検（node muromachi/tests/browser.js）
   Playwright が必要。画面を一通り操作して、エラーと表示崩れを確かめる。
   - 表紙 → 生まれ → 一生（早送り）→ 振り返り → 過去帳 → 次の生まれ
   - 前の世（輪廻・地獄・極楽）の表示と、功徳による生まれ直し
   - 過去帳の綴り・図鑑、出典の画面
   - 幅320pxで横にはみ出さないこと
   - 家を継ぐ：過去帳の「家を継ぐ」→家督の画面→跡取りの一生、家の綴り、表紙の案内、次の時代のページへの受け渡し
   - 孫が継ぐ：過去帳の孫のボタン→家督の画面（祖父・祖母）、綴りの「家」の家系図（継がなかった代・跡取りの印）を幅320pxで
   - 手触り：初回の守りの一行（初めての一生だけ）、次の時代までの年数、段の積もりと要るもの、賭けどころの画面、
     過去帳の「くぐり抜けたもの」、図鑑の「めあて」を幅320pxと390pxで
========================================================= */
"use strict";
const path = require("path");
const { chromium } = require("playwright");
const URL = "file://" + path.resolve(__dirname, "..", "index.html");
const problems = [];
const ok = (cond, msg) => { if (!cond) problems.push(msg); };

// cont: すでに一生の途中なら、「生きる」を押し直さない
async function liveToDeath(p, cont) {
  if (!cont) {
    await p.evaluate(() => document.getElementById("btnLive").click());
    await p.click('.speed [data-sp="fast"]');
  }
  await p.evaluate(() => { SPEED.fast = 5; QUIET.fast = 5; speed = "fast"; });
  for (let i = 0; i < 4000; i++) {
    if (await p.isVisible("#endAsk.show") || await p.isVisible("#screen-death.active")) return true;
    if (await p.isVisible("#choiceBg.show")) {
      const o = await p.$$("#cOpts .opt:not([disabled])");
      if (o.length) await o[Math.floor(Math.random() * o.length)].click();
    }
    await p.waitForTimeout(25);
  }
  return false;
}
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth);

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 320, height: 640 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  await p.goto(URL);
  await p.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  await p.reload();
  await p.waitForTimeout(400);
  ok(await wide(p) <= 320, "表紙が横にはみ出す");

  // 長生きしやすい生まれで一生を通す
  for (const [st, ans] of [["kuge", "#eaYes"], ["hyakusho", "#eaNo"], ["genin", "#eaYes"], ["geino", "#eaYes"], ["machishu", "#eaNo"], ["kokujin", "#eaYes"]]) {
    await p.evaluate((x) => { if (!window._origNew) window._origNew = Muromachi.newLife; Muromachi.newLife = (o) => window._origNew(Object.assign({}, o, { status: x })); }, st);
    if (await p.isVisible("#btnAgain")) await p.click("#btnAgain"); else await p.click("#btnBorn");
    await p.waitForTimeout(6500);
    ok(await wide(p) <= 320, st + "：生まれの画面が横にはみ出す");
    // 初回の守り：綴りが空の最初の一生だけ、生まれの画面に一行が出る
    const gN = await p.evaluate(() => ({ vis: !document.getElementById("bGuard").hidden, t: document.getElementById("bGuard").textContent, g: !!S.guardChild }));
    if (st === "kuge") ok(gN.vis && gN.g && /初めての一生/.test(gN.t), "初回の守り：最初の一生に守りの一行が出ない");
    else ok(!gN.vis && !gN.g, st + "：二度目からの一生にも守りがかかる");
    ok(await liveToDeath(p), st + "：一生が終わらない");
    ok(await wide(p) <= 320, st + "：一生の画面が横にはみ出す");
    if (await p.isVisible("#endAsk.show")) {
      await p.click(ans);
      for (let k = 0; k < 14 && await p.isVisible("#screen-ending.active"); k++) {
        ok(((await p.textContent("#endTitle")) || "").trim().length > 0, st + "：振り返りの題が空");
        await p.waitForTimeout(350);
        await p.click("#btnEndNext");
      }
    }
    await p.waitForTimeout(800);
    ok(await p.isVisible("#screen-death.active"), st + "：過去帳が出ない");
    ok(((await p.textContent("#kOjoBox")) || "").includes("次の生へ"), st + "：持ち越しの表示がない");
    ok(await wide(p) <= 320, st + "：過去帳が横にはみ出す");
  }
  await p.evaluate(() => { Muromachi.newLife = window._origNew; });

  // 前の世の表示（輪廻・地獄・極楽）と生まれ直し
  for (const from of ["rinne", "jigoku", "gokuraku"]) {
    await p.evaluate((f) => { localStorage.setItem("heian550_karma", JSON.stringify({ shuku: f === "jigoku" ? -60 : f === "rinne" ? 40 : 0, kudoku: 90, from: f })); KARMA = loadKarma(); }, from);
    await p.click("#btnAgain").catch(async () => { await p.click("#btnBorn"); });
    await p.waitForTimeout(6500);
    ok(await p.isVisible("#bl0"), from + "：前の世の欄が出ない");
    ok(((await p.textContent("#bPrevD")) || "").length > 10, from + "：前の世の説明が空");
    ok(await p.isVisible("#btnRebirth"), from + "：生まれ直しのボタンが出ない");
    await p.click("#btnRebirth");
    await p.waitForTimeout(6500);
    const k = await p.evaluate(() => KARMA.kudoku);
    ok(k === 50, from + "：生まれ直しで功徳が減らない（" + k + "）");
    // 過去帳の画面へ戻るため一生を通す
    ok(await liveToDeath(p), from + "：一生が終わらない");
    if (await p.isVisible("#endAsk.show")) await p.click("#eaNo");
    await p.waitForTimeout(800);
  }

  // 財を使う（いつでも）
  await p.evaluate(() => { const o = window._origNew || Muromachi.newLife; Muromachi.newLife = (x) => o(Object.assign({}, x, { status: "kokujin" })); });
  await p.click("#btnAgain"); await p.waitForTimeout(6500);
  await p.evaluate(() => document.getElementById("btnLive").click());
  await p.click('.speed [data-sp="fast"]');
  await p.evaluate(() => { SPEED.fast = 5; QUIET.fast = 5; });
  for (let i = 0; i < 2000; i++) {
    if (await p.evaluate(() => S.age >= 16 || !S.alive)) break;
    if (await p.isVisible("#choiceBg.show")) { const o = await p.$$("#cOpts .opt:not([disabled])"); if (o.length) await o[0].click(); }
    await p.waitForTimeout(25);
  }
  if (await p.evaluate(() => S.alive)) {
    // 一時停止して、開いている選択を片づけてから試す
    await p.evaluate(() => { paused = true; clearTimeout(timer); setPauseIcon(); });
    for (let k = 0; k < 5 && await p.isVisible("#choiceBg.show"); k++) { const o = await p.$$("#cOpts .opt:not([disabled])"); if (o.length) await o[0].click(); await p.waitForTimeout(200); }
    await p.evaluate(() => { S.wealth = 500; hud(); });
    ok(await p.isVisible("#btnSpend"), "財を使うボタンが出ない");
    await p.click("#btnSpend"); await p.waitForTimeout(300);
    ok(await p.isVisible("#spendBg.show"), "財の使い道の画面が出ない");
    const before = await p.evaluate(() => S.wealth);
    const b1 = await p.$("#spOpts .opt:not([disabled])");
    if (b1) await b1.click();
    await p.waitForTimeout(200);
    ok(await p.evaluate(() => S.wealth) < before, "財を使っても財が減らない");
    ok(await wide(p) <= 320, "財の使い道の画面が横にはみ出す");
    await p.click("#btnSpendClose"); await p.waitForTimeout(300);
    ok(!(await p.isVisible("#spendBg.show")), "財の使い道の画面が閉じない");
    await p.evaluate(() => { if (paused) togglePause(); });
    // 選択が出たら答えながら、時間が進むのを待つ
    const a0 = await p.evaluate(() => S.age);
    let moved = false;
    for (let k = 0; k < 80 && !moved; k++) {
      if (await p.isVisible("#choiceBg.show")) { const o = await p.$$("#cOpts .opt:not([disabled])"); if (o.length) await o[0].click(); }
      moved = await p.evaluate((x) => S.age > x || !S.alive, a0);
      if (!moved) await p.waitForTimeout(100);
    }
    ok(moved, "財を使ったあと、時間が進まない");
    ok(await liveToDeath(p, true), "財を使ったあとの一生が終わらない");
    if (await p.isVisible("#endAsk.show")) await p.click("#eaNo");
    await p.waitForTimeout(800);
  }

  // 途中で亡くなっていても、過去帳まで進める
  if (await p.isVisible("#endAsk.show")) await p.click("#eaNo");
  for (let k = 0; k < 40 && !(await p.isVisible("#screen-death.active")); k++) {
    if (await p.isVisible("#endAsk.show")) await p.click("#eaNo");
    await p.waitForTimeout(250);
  }

  // 寄進の画面と、結縁（合言葉のハッシュが node 側と一致するか、金泥の過去帳になるか）
  ok(await p.evaluate(() => passHash("テスト")) === "82a38dd8", "合言葉のハッシュが tools/passhash.js と一致しない");
  await p.click("#btnKishin2"); await p.waitForTimeout(300);
  ok(await p.isVisible("#screen-kishin.active"), "寄進の画面が出ない");
  ok(await wide(p) <= 320, "寄進の画面が横にはみ出す");
  await p.click("#btnKishinBack"); await p.waitForTimeout(300);
  await p.evaluate(() => localStorage.setItem("heian550_kechien", "1"));
  await p.evaluate(() => { const o = window._origNew || Muromachi.newLife; Muromachi.newLife = (x) => o(Object.assign({}, x, { status: "kuge" })); });
  await p.click("#btnAgain"); await p.waitForTimeout(6500);
  ok(await liveToDeath(p), "結縁後の一生が終わらない");
  if (await p.isVisible("#endAsk.show")) await p.click("#eaNo");
  await p.waitForTimeout(800);
  ok(await p.evaluate(() => document.querySelector("#screen-death .sheet").classList.contains("gold")), "結縁しても金泥の過去帳にならない");
  await p.evaluate(() => { drawCard(RES); });

  // 過去帳の「くぐり抜けたもの」
  ok(((await p.textContent("#kSurv")) || "").trim().length > 3, "過去帳に「くぐり抜けたもの」が出ない");
  // 綴り・図鑑・出典
  await p.click("#btnBook2"); await p.waitForTimeout(300);
  ok(await p.isVisible("#screen-book.active"), "綴りの画面が出ない");
  await p.click("#tabDex"); await p.waitForTimeout(200);
  ok(await wide(p) <= 320, "図鑑が横にはみ出す");
  const dexT = (await p.textContent("#paneDex")) || "";
  ok(dexT.includes("めあて") && dexT.includes("家のめあて") && dexT.includes("室町のめあて"), "図鑑に「めあて」の節が出ない");
  ok(await p.evaluate(() => document.querySelectorAll("#paneDex ul.goals li").length >= 9), "図鑑のめあてが足りない");
  // 一生の画面：次の時代までの年数・段の積もり（数）と要るもの（数でない条件）・賭けどころの画面
  for (const w of [320, 390]) {
    await p.setViewportSize({ width: w, height: 700 });
    await p.evaluate(() => { const o = window._origNew || Muromachi.newLife; S = o({ status: "kokujin", sex: "f", year: 1460 }); S.age = 16; S.year = 1476; S.flags.coming = 1; show("life"); hud(); });
    ok(/^江戸の世まで あと127年$/.test(((await p.textContent("#hNext")) || "").trim()) && await p.isVisible("#hNext"), w + "px：次の時代までの年数が出ない");
    ok(await p.isVisible("#hRiseReq") && /要るもの：/.test((await p.textContent("#hRiseReq")) || ""), w + "px：数でない段の条件に要るものが出ない");
    ok(await wide(p) <= w, w + "px：一生の画面が横にはみ出す（要るもの）");
    const hn = await p.evaluate(() => { const e = document.getElementById("hNext"); return e.scrollWidth <= e.clientWidth + 1; });
    ok(hn, w + "px：次の時代までの表示が切れる");
    await p.evaluate(() => { const o = window._origNew || Muromachi.newLife; S = o({ status: "kokujin", sex: "m", year: 1460 }); S.age = 25; S.year = 1485; S.flags.coming = 1; hud(); });
    ok(/功 \d+／\d+/.test((await p.textContent("#hRiseNum")) || "") && !(await p.isVisible("#hRiseReq")), w + "px：段の積もり（功）が数で出ない");
    const rb = await p.evaluate(() => { const b = document.getElementById("hRise").getBoundingClientRect(); return b.right <= document.documentElement.clientWidth + 1; });
    ok(rb, w + "px：立場の行が崩れる");
    // 賭けどころの画面
    await p.evaluate(() => { const k = Muromachi._feel.KAKE.find(x => x.id === "k_kumano"); S.age = 40; S.hp = 60; const c = Object.assign({ kind: "kake", evId: k.id }, k.build(S)); S.queue = [c]; openChoice(c); });
    ok(((await p.textContent("#cKind")) || "") === "賭けどころ" && /賭け：/.test((await p.textContent("#cOpts")) || ""), w + "px：賭けどころの画面に賭けるものが出ない");
    ok(await wide(p) <= w, w + "px：賭けどころの画面が横にはみ出す");
    await p.evaluate(() => { document.getElementById("choiceBg").classList.remove("show"); S.queue = []; });
  }
  await p.setViewportSize({ width: 320, height: 640 });
  await p.evaluate(() => show("book"));
  await p.click("#btnBookBack"); await p.waitForTimeout(300);
  await p.click("#btnSrc2"); await p.waitForTimeout(300);
  ok(await p.isVisible("#screen-src.active"), "出典の画面が出ない");
  ok(!((await p.textContent("#screen-src")) || "").includes("\\1"), "出典に置換ミスが残っている");
  ok(await wide(p) <= 320, "出典の画面が横にはみ出す");

  // 過去帳から表紙に戻り、そこからまた生まれられる
  await p.click("#btnSrcBack"); await p.waitForTimeout(300);
  ok(await p.isVisible("#screen-death.active"), "出典から過去帳に戻れない");
  await p.click("#btnTitle2"); await p.waitForTimeout(300);
  ok(await p.isVisible("#screen-title.active"), "過去帳から表紙に戻れない");
  await p.click("#btnBorn"); await p.waitForTimeout(800);
  ok(await p.isVisible("#screen-birth.active"), "表紙に戻ったあと生まれられない");

  // 家を継ぐ（docs/ie.md）：過去帳の「家を継ぐ」→ 家督の画面 → 跡取りの一生 → 過去帳。家の綴り・表紙の案内・試しモード・家が絶えたとき・次の時代へ
  const G = "Muromachi", NEXT = null;
  // 条件に合う一生を作って、過去帳を出す（want: 跡取りの行き先。"none" は生きている子がいない一生）
  const deathWith = (want, year, test) => p.evaluate(([G, want, year, test]) => {
    const E = window[G];
    for (let i = 0; i < 4000; i++) {
      const o = { status: E.BIRTH_KEYS[i % (E.BIRTH_KEYS.length - 1)] };
      if (year) o.year = year + (i % 15);
      const s = E.autoLife(o), c = E.heirCandidates(s, Ie);
      if (want === "none" ? c.length : !(c.length && c[0].to === want && !(c[0].grand || c[0].mago || c[0].gi != null))) continue; // 先頭が孫だと代が二つ進むので、子が先頭の一生を使う
      S = s; if (test) S.test = true; RES = null; finish(); return true;
    }
    return false;
  }, [G, want, year, test]);
  await p.evaluate(() => { Ie.clearLineage(); Ie.clearHandoff(); });
  ok(await deathWith(await p.evaluate(() => ERA), 0, false), "家を継ぐ：子のいる一生が作れない");
  await p.waitForTimeout(500);
  ok(await p.isVisible("#kIe"), "家を継ぐ：過去帳に「家を継ぐ」の欄が出ない");
  ok(((await p.textContent("#kIeList")) || "").includes("として生きる"), "家を継ぐ：跡取りのボタンが出ない");
  ok(await wide(p) <= 320, "家を継ぐ：過去帳の「家を継ぐ」の欄が横にはみ出す");
  await p.click("#kIeList .btn");
  await p.waitForTimeout(3600);
  ok(await p.isVisible("#screen-heir.active"), "家を継ぐ：家督の画面が出ない");
  ok(((await p.textContent("#ihHouse")) || "").includes("第二代"), "家を継ぐ：家督の画面に代が出ない");
  for (const id of ["#ihPrev", "#ihRite", "#ihGot", "#ihWho", "#ihJoke"]) ok(((await p.textContent(id)) || "").trim().length > 1, "家を継ぐ：家督の画面の " + id + " が空");
  ok(!/undefined|NaN/.test((await p.textContent("#screen-heir")) || ""), "家を継ぐ：家督の画面に undefined が混ざる");
  ok(await wide(p) <= 320, "家を継ぐ：家督の画面が横にはみ出す");
  ok(await p.evaluate(() => !Ie.loadHandoff()), "家を継ぐ：受け渡しデータが消えない");
  await p.click("#btnHeirLive");
  ok(await liveToDeath(p, true), "家を継ぐ：跡取りの一生が終わらない");
  for (let k = 0; k < 20 && await p.isVisible("#endAsk.show"); k++) { await p.click("#eaNo"); await p.waitForTimeout(300); }
  for (let k = 0; k < 40 && !(await p.isVisible("#screen-death.active")); k++) { if (await p.isVisible("#endAsk.show")) await p.click("#eaNo"); await p.waitForTimeout(250); }
  ok(await p.isVisible("#screen-death.active"), "家を継ぐ：跡取りの過去帳が出ない");
  ok(((await p.textContent("#kBirth")) || "").includes("家を継ぐ"), "家を継ぐ：過去帳に家を継いだことが出ない");
  const lin = await p.evaluate(() => Ie.loadLineage().map(r => r.gen + ":" + r.house));
  ok(lin.length === 2 && lin[0].startsWith("1:") && lin[1].startsWith("2:") && lin[0].slice(2) === lin[1].slice(2), "家を継ぐ：家の綴りに代々が残らない（" + lin.join(",") + "）");
  // 綴りの「家」の欄
  await p.click("#btnBook2"); await p.waitForTimeout(300);
  await p.click("#tabIe"); await p.waitForTimeout(200);
  ok(await p.isVisible("#paneIe .ie-tree"), "家を継ぐ：綴りの「家」の欄が出ない");
  ok(/第2代|第二代/.test((await p.textContent("#paneIe")) || ""), "家を継ぐ：家の綴りに第2代が出ない");
  ok(await p.isVisible("#paneIe .kz"), "家を継ぐ：綴りの「家」の欄に家系図が出ない");
  ok(await wide(p) <= 320, "家を継ぐ：家の綴りが横にはみ出す");
  await p.click("#tabLives"); await p.click("#btnBookBack"); await p.waitForTimeout(300);
  // 家が絶えたとき・試しモード
  ok(await deathWith("none", 0, false), "家を継ぐ：子のいない一生が作れない");
  await p.waitForTimeout(300);
  ok(((await p.textContent("#kIe")) || "").includes("家は、ここで絶えました"), "家を継ぐ：「家は、ここで絶えました」が出ない");
  ok(await deathWith(await p.evaluate(() => ERA), 0, true), "家を継ぐ：試しモードの一生が作れない");
  await p.waitForTimeout(300);
  ok(((await p.textContent("#kIe")) || "").includes("試しモード") && !(await p.$("#kIeList .btn")), "家を継ぐ：試しモードでも家を継げてしまう");
  // 表紙の案内：受け渡し中の跡取りがいれば「家を継いで、◯◯として生きる」
  await p.evaluate((G) => { const E = window[G]; for (let i = 0; i < 4000; i++) { const s = E.autoLife({ status: E.BIRTH_KEYS[i % 3] }); const c = E.heirCandidates(s, Ie); if (c.length && c[0].to === ERA) { E.summary(s); Ie.saveHandoff(E.makeHandoff(s, c[0].i, Ie)); break; } } renderIeWait(); show("title"); }, G);
  await p.waitForTimeout(300);
  ok(await p.isVisible("#ieWait"), "家を継ぐ：表紙に跡取りの案内が出ない");
  ok(((await p.textContent("#btnIeGo")) || "").includes("家を継いで、"), "家を継ぐ：表紙のボタンの文が違う");
  ok(await wide(p) <= 320, "家を継ぐ：表紙の案内が横にはみ出す");
  await p.click("#btnIeGo"); await p.waitForTimeout(3600);
  ok(await p.isVisible("#screen-heir.active"), "家を継ぐ：表紙から家督の画面に進めない");
  // 孫が継ぐ（docs/ie.md 8・9）：過去帳で孫を選ぶ → 家督の画面に祖父母 → 綴りの家系図に「継がなかった代」と跡取りの印
  await p.evaluate(() => { Ie.clearLineage(); Ie.clearHandoff(); });
  const gotG = await p.evaluate((G) => {
    const E = window[G];
    for (let i = 0; i < 8000; i++) {
      const s = E.autoLife({ status: E.BIRTH_KEYS[i % (E.BIRTH_KEYS.length - 1)] }), c = E.heirCandidates(s, Ie);
      if (c.some(x => x.grand && x.to === ERA)) { S = s; RES = null; finish(); return true; }
    }
    return false;
  }, G);
  ok(gotG, "孫が継ぐ：孫のいる一生が作れない");
  if (gotG) {
    await p.waitForTimeout(500);
    const btns = await p.$$("#kIeList .btn");
    let gb = null;
    for (const b of btns) if (/（数え[^）]*(孫|外孫)・/.test((await b.textContent()) || "")) { gb = b; break; }
    ok(!!gb, "孫が継ぐ：過去帳に孫のボタンが出ない");
    ok(await wide(p) <= 320, "孫が継ぐ：過去帳の「家を継ぐ」の欄が横にはみ出す");
    if (gb) {
      await gb.click();
      await p.waitForTimeout(3600);
      ok(await p.isVisible("#screen-heir.active"), "孫が継ぐ：家督の画面が出ない");
      ok(/祖父|祖母/.test((await p.textContent("#ihPrev")) || ""), "孫が継ぐ：家督の画面に祖父・祖母と出ない");
      ok(((await p.textContent("#ihHouse")) || "").includes("第三代"), "孫が継ぐ：家督の画面が第三代にならない");
      ok(!/undefined|NaN/.test((await p.textContent("#screen-heir")) || ""), "孫が継ぐ：家督の画面に undefined が混ざる");
      ok(await wide(p) <= 320, "孫が継ぐ：家督の画面が横にはみ出す");
      const lin2 = await p.evaluate(() => Ie.loadLineage().map(r => ({ gen: r.gen, played: r.played, heir: r.heir, kids: (r.kids || []).length })));
      ok(lin2.length === 2 && lin2[0].gen === 1 && lin2[0].heir && lin2[0].heir.gi != null && lin2[1].gen === 2 && lin2[1].played === false, "孫が継ぐ：家の綴りに継がなかった代と跡取りの印が残らない（" + JSON.stringify(lin2) + "）");
      await p.evaluate(() => show("death"));
      await p.click("#btnBook2"); await p.waitForTimeout(300);
      await p.click("#tabIe"); await p.waitForTimeout(200);
      const kz = (await p.textContent("#paneIe")) || "";
      ok(kz.includes("継がなかった代") && kz.includes("跡取り"), "孫が継ぐ：家系図に継がなかった代・跡取りの印が出ない");
      ok(await wide(p) <= 320, "孫が継ぐ：家系図が横にはみ出す");
      if (process.env.KZ_SHOT) await p.screenshot({ path: process.env.KZ_SHOT, fullPage: true });
      await p.click("#tabLives"); await p.click("#btnBookBack"); await p.waitForTimeout(300);
    }
  }
  // 次の時代へ（その版のページへ移り、そこで家督の画面が出る）
  if (NEXT) {
    ok(await deathWith(NEXT, NEXT === "kamakura" ? 1150 : 1290, false), "家を継ぐ：次の時代へ移る跡取りが作れない");
    await p.waitForTimeout(300);
    ok(((await p.textContent("#kIeList")) || "").includes("の世へ）"), "家を継ぐ：次の時代へ移ることがボタンに出ない");
    await Promise.all([p.waitForNavigation({ timeout: 10000 }).catch(() => null), p.click("#kIeList .btn")]);
    await p.waitForTimeout(3800);
    ok(p.url().includes("/" + NEXT + "/"), "家を継ぐ：次の時代のページへ移らない（" + p.url() + "）");
    ok(await p.isVisible("#screen-heir.active"), "家を継ぐ：次の時代のページで家督の画面が出ない");
    ok(((await p.textContent("#ihMove")) || "").includes("移りました"), "家を継ぐ：時代が移ったことが出ない");
    ok(!/undefined|NaN/.test((await p.textContent("#screen-heir")) || ""), "家を継ぐ：次の時代の家督の画面に undefined が混ざる");
    ok(await wide(p) <= 320, "家を継ぐ：次の時代の家督の画面が横にはみ出す");
    ok(await p.evaluate(() => !Ie.loadHandoff()), "家を継ぐ：次の時代で受け渡しデータが消えない");
  }

  for (const e of errs) problems.push("ページのエラー：" + e);
  await b.close();
  if (problems.length) { console.log("問題 " + problems.length + " 件"); problems.forEach((x) => console.log("・" + x)); process.exit(1); }
  console.log("問題なし");
})();
