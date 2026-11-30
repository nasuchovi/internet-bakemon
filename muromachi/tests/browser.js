/* =========================================================
   1000万分の1 ― 室町版 ブラウザでの通し点検（node muromachi/tests/browser.js）
   Playwright が必要。画面を一通り操作して、エラーと表示崩れを確かめる。
   - 表紙 → 生まれ → 一生（早送り）→ 振り返り → 過去帳 → 次の生まれ
   - 前の世（輪廻・地獄・極楽）の表示と、功徳による生まれ直し
   - 過去帳の綴り・図鑑、出典の画面
   - 幅320pxで横にはみ出さないこと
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

  // 綴り・図鑑・出典
  await p.click("#btnBook2"); await p.waitForTimeout(300);
  ok(await p.isVisible("#screen-book.active"), "綴りの画面が出ない");
  await p.click("#tabDex"); await p.waitForTimeout(200);
  ok(await wide(p) <= 320, "図鑑が横にはみ出す");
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

  for (const e of errs) problems.push("ページのエラー：" + e);
  await b.close();
  if (problems.length) { console.log("問題 " + problems.length + " 件"); problems.forEach((x) => console.log("・" + x)); process.exit(1); }
  console.log("問題なし");
})();
