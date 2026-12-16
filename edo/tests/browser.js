/* =========================================================
   3000万分の1 ― 江戸版 ブラウザでの通し点検（node edo/tests/browser.js）
   Playwright が必要。画面を一通り操作して、エラーと表示崩れを確かめる。
   - 表紙 → 生まれ → 一生（早送り）→ 振り返り → 過去帳 → 次の生まれ
   - 前の世（輪廻・地獄・極楽）の表示と、功徳による生まれ直し
   - 過去帳の綴り・図鑑、出典の画面
   - 幅320pxで横にはみ出さないこと
   - 家を継ぐ：過去帳の「家を継ぐ」→家督の画面→跡取りの一生、家の綴り、表紙の案内、室町の世から来た跡取りの受け取り
   - 孫を跡取りにする受け渡しと、家系図（綴りの「家」の欄。common/kakeizu.js）
   - 一人前の分岐・家督のあとの分岐（家業と、ほかの職への道）が幅320pxで崩れないこと
   - ドット絵：生まれ・暮らし向きごとの住まいがエラーなく描けること
   - 手触り：初めての一生の守りの一行（初回だけ）、賭けどころの選択の見出し、過去帳の「くぐり抜けたもの」、
     図鑑の「めあて」、立場の行の積もり具合、次の時代までの年数（江戸では出ない。出るときも幅320pxで崩れない）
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
  for (const [st, ans] of [["kuge", "#eaYes"], ["hyakusho", "#eaNo"], ["kawata", "#eaYes"], ["geino", "#eaYes"], ["chonin", "#eaNo"], ["bushi", "#eaYes"]]) {
    await p.evaluate((x) => { if (!window._origNew) window._origNew = Edo.newLife; Edo.newLife = (o) => window._origNew(Object.assign({}, o, { status: x })); }, st);
    if (await p.isVisible("#btnAgain")) await p.click("#btnAgain"); else await p.click("#btnBorn");
    await p.waitForTimeout(6500);
    ok(await wide(p) <= 320, st + "：生まれの画面が横にはみ出す");
    // 初めての一生（綴りも家の綴りも空）だけ、数え十五までの守りがつき、生まれの画面に正直な一行が出る
    const gv = await p.isVisible("#bGuard"), gt = (await p.textContent("#bGuard")) || "";
    if (st === "kuge") { ok(gv && /初めての一生/.test(gt) && /3人に1人/.test(gt), "初回の守りの一行が出ない"); ok(await p.evaluate(() => !!S.guardChild), "初回なのに守りがつかない"); }
    else { ok(!gv, st + "：二度目の一生なのに守りの一行が出る"); ok(await p.evaluate(() => !S.guardChild), st + "：二度目の一生なのに守りがつく"); }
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
    ok(((await p.textContent("#kSurv")) || "").trim().length > 0, st + "：過去帳の「くぐり抜けたもの」が空");
    const sv = await p.evaluate(() => (RES.survived || []).map(x => x.n));
    for (const n of sv) ok(((await p.textContent("#kSurv")) || "").includes(n), st + "：くぐり抜けたもの「" + n + "」が過去帳に出ない");
    ok(await p.evaluate(() => { const b = loadBook(); const x = b[b.length - 1]; return Array.isArray(x.surv) && Array.isArray(x.eg); }), st + "：綴りの記録に、くぐり抜けたもの・めあてがない");
    ok(await wide(p) <= 320, st + "：過去帳が横にはみ出す");
  }
  await p.evaluate(() => { Edo.newLife = window._origNew; });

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
  await p.evaluate(() => { const o = window._origNew || Edo.newLife; Edo.newLife = (x) => o(Object.assign({}, x, { status: "bushi" })); });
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
  await p.evaluate(() => { const o = window._origNew || Edo.newLife; Edo.newLife = (x) => o(Object.assign({}, x, { status: "kuge" })); });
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
  // 図鑑の「めあて」：家のめあて（Ie.houseGoals）と、江戸の世のめあて。済んだもの・まだのものが分かる
  const gl = await p.evaluate(() => { const h = [...document.querySelectorAll("#paneDex h3")].map(x => x.firstChild.textContent); const li = [...document.querySelectorAll("#paneDex ul.goals li")]; return { h, n: li.length, done: li.filter(x => x.classList.contains("done")).length, no: li.filter(x => x.classList.contains("goal-no")).length, want: Ie.houseGoals().length + Edo.ERA_GOALS.length }; });
  ok(gl.h.includes("めあて"), "図鑑に「めあて」の節がない");
  ok(gl.n === gl.want && gl.done + gl.no === gl.n, "めあての数が合わない（" + gl.n + "／" + gl.want + "）");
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
  const G = "Edo", NEXT = null;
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
  ok(((await p.textContent("#paneIe")) || "").includes("第二代"), "家を継ぐ：家の綴りに第二代が出ない");
  ok((await p.$$("#paneIe .kz-gen")).length >= 2, "家系図：代々の枠が描かれない");
  ok((await p.$$("#paneIe .kz-kid.heir")).length >= 1, "家系図：跡取りの印が出ない");
  ok(await wide(p) <= 320, "家を継ぐ：家の綴りが横にはみ出す");
  await p.click("#tabLives"); await p.click("#btnBookBack"); await p.waitForTimeout(300);

  // 孫を跡取りにする（docs/ie.md 8）：過去帳に孫のボタン → 家督の画面（祖父母の跡）→ 家系図に「継がなかった代」
  await p.evaluate(() => { Ie.clearLineage(); Ie.clearHandoff(); });
  const gOk = await p.evaluate((G) => {
    const E = window[G];
    for (let i = 0; i < 6000; i++) {
      const s = E.autoLife({ status: E.BIRTH_KEYS[i % (E.BIRTH_KEYS.length - 1)], year: 1640 + (i % 150) });
      const c = E.heirCandidates(s, Ie);
      if (!c.some(x => x.rel === "孫" && x.to === ERA)) continue;
      S = s; RES = null; finish(); return true;
    }
    return false;
  }, G);
  ok(gOk, "孫が継ぐ：孫のいる一生が作れない");
  if (gOk) {
    await p.waitForTimeout(500);
    ok(((await p.textContent("#kIeList")) || "").includes("孫・"), "孫が継ぐ：過去帳に孫のボタンが出ない");
    ok(await wide(p) <= 320, "孫が継ぐ：過去帳の「家を継ぐ」の欄が横にはみ出す");
    const gb = await p.$$("#kIeList .btn");
    let clicked = false;
    for (const b of gb) if (((await b.textContent()) || "").includes("孫・")) { await b.click(); clicked = true; break; }
    ok(clicked, "孫が継ぐ：孫のボタンが押せない");
    await p.waitForTimeout(3600);
    ok(await p.isVisible("#screen-heir.active"), "孫が継ぐ：家督の画面が出ない");
    ok(/祖父|祖母/.test((await p.textContent("#ihPrev")) || ""), "孫が継ぐ：先代が祖父母として出ない");
    ok(((await p.textContent("#ihHouse")) || "").includes("第三代"), "孫が継ぐ：家の代が二つ進まない（" + (await p.textContent("#ihHouse")) + "）");
    ok(!/undefined|NaN/.test((await p.textContent("#screen-heir")) || ""), "孫が継ぐ：家督の画面に undefined が混ざる");
    ok(await wide(p) <= 320, "孫が継ぐ：家督の画面が横にはみ出す");
    const lin2 = await p.evaluate(() => Ie.loadLineage().map(r => r.gen + ":" + (r.played === false ? "x" : "o") + ":" + (r.heir ? "h" : "-")));
    ok(lin2.join(",") === "1:o:h,2:x:h", "孫が継ぐ：家の綴りの記録が違う（" + lin2.join(",") + "）");
    await p.evaluate(() => { renderIeBook(); show("book"); setTab("ie"); });
    await p.waitForTimeout(300);
    ok(((await p.textContent("#paneIe")) || "").includes("継がなかった代"), "家系図：継がなかった代が出ない");
    ok(((await p.textContent("#paneIe")) || "").includes("跡取り"), "家系図：孫の跡取りが出ない");
    ok(await wide(p) <= 320, "家系図：孫の代の家系図が横にはみ出す");
    await p.click("#tabLives"); await p.click("#btnBookBack"); await p.waitForTimeout(300);
  }

  // 家業と、ほかの職への道（docs/ie.md 10）：一人前の分岐と、家督のあとの分岐
  for (const [st, sex] of [["chonin", "m"], ["hyakusho", "f"], ["kawata", "m"], ["bushi", "m"], ["gyomin", "f"], ["ronin", "m"]]) {
    const n = await p.evaluate(([st, sex]) => { paused = true; show("life"); S = (window._origNew || Edo.newLife)({ status: st, sex, year: 1790 }); S.age = st === "bushi" ? 14 : 15; S.year = S.birthYear + S.age; S.queue = []; const c = Edo.chIchinin(S); S.queue.push(c); openChoice(c); return c.options.length; }, [st, sex]);
    await p.waitForTimeout(200);
    ok(n >= 3, st + "/" + sex + "：一人前の分岐の道が少ない（" + n + "）");
    ok(await p.isVisible("#choiceBg.show"), st + "/" + sex + "：一人前の分岐が出ない");
    ok(await wide(p) <= 320, st + "/" + sex + "：一人前の分岐が横にはみ出す");
    const o = await p.$$("#cOpts .opt:not([disabled])");
    await o[o.length - 1].click(); await p.waitForTimeout(200);
    await p.evaluate(() => { paused = true; });
    ok(await p.evaluate(() => (S.age < 15 || !!Edo.riseInfo(S)) && !!Edo.curLabel(S)), st + "/" + sex + "：道を選んだあとの段がない");
  }
  {
    const hOk = await p.evaluate((G) => { const E = window[G]; for (let i = 0; i < 4000; i++) { const s = E.autoLife({ status: ["chonin", "hyakusho", "gyomin", "shokunin"][i % 4] }); const c = E.heirCandidates(s, Ie).filter(x => x.rel === "子" && x.age >= 18 && x.age <= 40 && x.to === ERA); if (!c.length) continue; E.summary(s); Ie.saveHandoff(E.makeHandoff(s, c[0].i, Ie)); renderIeWait(); show("title"); return true; } return false; }, G);
    ok(hOk, "家督のあと：大人の跡取りが作れない");
    await p.waitForTimeout(300);
    await p.click("#btnIeGo"); await p.waitForTimeout(3600);
    await p.evaluate(() => { paused = false; });
    await p.click("#btnHeirLive"); await p.waitForTimeout(1500);
    ok(await p.isVisible("#choiceBg.show") && ((await p.textContent("#cTitle")) || "").includes("家督のあとで"), "家督のあと：家業を続けるか別の道に進むかの分岐が出ない（" + (await p.textContent("#cTitle")) + "）");
    ok(((await p.textContent("#cOpts")) || "").includes("家は守りつつ、"), "家督のあと：「家は守りつつ、」の道が出ない");
    ok(await wide(p) <= 320, "家督のあと：分岐が横にはみ出す");
    ok(await liveToDeath(p, true), "家督のあと：跡取りの一生が終わらない");
    for (let k = 0; k < 40 && !(await p.isVisible("#screen-death.active")); k++) { if (await p.isVisible("#endAsk.show")) await p.click("#eaNo"); await p.waitForTimeout(250); }
  }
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

  // 室町の世から来た跡取り（室町の版の makeHandoff で作った受け渡しデータ）を、江戸のページで受け取る
  {
    const M = require(path.resolve(__dirname, "..", "..", "muromachi", "engine.js"));
    const IeLib = require(path.resolve(__dirname, "..", "..", "common", "ie.js"));
    let h = null;
    for (let i = 0; i < 6000 && !h; i++) {
      const s = M.autoLife({ status: M.BIRTH_KEYS[i % M.BIRTH_KEYS.length], year: 1540 + (i % 20) });
      const c = M.heirCandidates(s, IeLib);
      if (!c.length) continue;
      M.summary(s);
      const x = M.makeHandoff(s, c[0].i, IeLib);
      if (x.year < 1603) { const d = 1603 - x.year; x.year += d; x.heir.birthYear += d; }
      x.to = "edo"; h = x;
    }
    ok(!!h, "室町から：受け渡しデータが作れない");
    if (h) {
      await p.evaluate((h) => { Ie.saveHandoff(h); renderIeWait(); show("title"); }, h);
      await p.waitForTimeout(300);
      ok(await p.isVisible("#ieWait"), "室町から：表紙に跡取りの案内が出ない");
      await p.click("#btnIeGo"); await p.waitForTimeout(3600);
      ok(await p.isVisible("#screen-heir.active"), "室町から：家督の画面が出ない");
      ok(((await p.textContent("#ihMove")) || "").includes("移りました"), "室町から：時代が移ったことが出ない");
      ok(!/undefined|NaN/.test((await p.textContent("#screen-heir")) || ""), "室町から：家督の画面に undefined が混ざる");
      ok(await wide(p) <= 320, "室町から：家督の画面が横にはみ出す");
      const st = await p.evaluate(() => S && Edo.STATUS[S.st] ? S.st : null);
      ok(!!st, "室町から：跡取りの身分が江戸の身分にならない（" + st + "）");
      await p.click("#btnHeirLive");
      ok(await liveToDeath(p, true), "室町から：跡取りの一生が終わらない");
    }
  }

  // 手触り：一生の画面の小さな表示（幅320px）
  {
    await p.evaluate(() => { const o = window._origNew || Edo.newLife; Edo.newLife = (x) => o(Object.assign({}, x, { status: "hyakusho", sex: "m" })); });
    await p.evaluate(() => { clearTimeout(timer); document.getElementById("endAsk").classList.toggle("show", false); document.getElementById("choiceBg").classList.toggle("show", false); startBirth(false); });
    await p.waitForTimeout(6500);
    await p.evaluate(() => document.getElementById("btnLive").click());
    await p.evaluate(() => { SPEED.fast = 5; QUIET.fast = 5; speed = "fast"; });
    for (let i = 0; i < 3000; i++) {
      if (await p.evaluate(() => !S.alive || (S.age >= 30 && !document.getElementById("choiceBg").classList.contains("show")))) break;
      if (await p.isVisible("#choiceBg.show")) { const o = await p.$$("#cOpts .opt:not([disabled])"); if (o.length) await o[0].click(); }
      await p.waitForTimeout(20);
    }
    if (await p.evaluate(() => S.alive)) {
      await p.evaluate(() => { paused = true; clearTimeout(timer); setPauseIcon(); hud(); });
      // 江戸は最後の版なので、次の時代までの年数は出ない
      ok(!(await p.isVisible("#hNext")), "江戸なのに、次の時代までの年数が出る");
      // 出るとき（仮に次の版があるとして）も、幅320pxで崩れない
      await p.evaluate(() => { window._ne = Ie.nextEra; Ie.nextEra = () => ({ id: "x", name: "明治", from: 1868, left: 123 }); hud(); });
      ok(await p.isVisible("#hNext") && /明治の世まで あと123年/.test(await p.textContent("#hNext")), "次の時代までの年数が出ない");
      ok(await wide(p) <= 320, "次の時代までの年数で一生の画面が横にはみ出す");
      ok(await p.evaluate(() => { const r = document.getElementById("hNext").getBoundingClientRect(); return r.right <= document.documentElement.clientWidth + 0.5; }), "次の時代までの年数が画面からはみ出す");
      await p.evaluate(() => { Ie.nextEra = window._ne; hud(); });
      // 立場の行に、次の段までの積もり具合
      const ri = await p.evaluate(() => { const i = Edo.riseInfo(S); return { vis: !document.getElementById("hRise").hidden, next: i && i.next, short: i && i.short, num: document.getElementById("hRiseNum").textContent }; });
      if (ri.vis && ri.next) ok(ri.num && ri.num === ri.short, "立場の行に積もり具合が出ない（" + ri.num + "）");
      ok(await wide(p) <= 320, "立場の行で一生の画面が横にはみ出す");
      // 賭けどころの選択：見出しが「賭けどころ」になり、選択肢に賭けるものが書いてある
      const kk = await p.evaluate(() => { const k = Edo._feel.kakeById("iseko"), b = Object.assign({ kind: "kake", evId: "kk_iseko" }, k.build(S)); S.queue.unshift(b); openChoice(b); return document.getElementById("cKind").textContent; });
      ok(kk === "賭けどころ", "賭けどころの見出しが出ない（" + kk + "）");
      ok(((await p.textContent("#cOpts")) || "").includes("賭け："), "賭けどころの選択肢に、賭けるものが書いていない");
      ok(await wide(p) <= 320, "賭けどころの選択が横にはみ出す");
      const o = await p.$$("#cOpts .opt:not([disabled])"); if (o.length) await o[0].click();
      await p.evaluate(() => { if (paused) togglePause(); });
    }
    ok(await liveToDeath(p, true), "手触り：一生が終わらない");
    if (await p.isVisible("#endAsk.show")) await p.click("#eaNo");
    await p.waitForTimeout(800);
    await p.evaluate(() => { Edo.newLife = window._origNew || Edo.newLife; });
  }

  // ドット絵：生まれ・暮らし向き・年頃ごとに描いてみる
  const pxErr = await p.evaluate(() => {
    const out = [], c = document.createElement("canvas"); c.width = 128; c.height = 64; const ctx = c.getContext("2d");
    for (const st of Edo.BIRTH_KEYS) for (const t of Edo.TIERS[st] || []) for (const sex of ["m", "f"]) {
      try {
        const s = Edo.newLife({ status: st, tier: Edo.tierById(st, t.id, 1750), sex, year: 1750 });
        for (let i = 0; i < 40 && s.alive; i++) { const r = Edo.advance(s); if (r.choice) { const j = r.choice.options.findIndex(o => !o.disabled); Edo.choose(s, Math.max(0, j)); } }
        EdoPixel.draw(ctx, s, { t: 0 }); EdoPixel.draw(ctx, s, { t: 0, dead: true });
        EdoPixel.draw(ctx, s, EdoPixel.fxFromLogs([{ t: "火事、大雪、地震、祭、飢饉、コロリ、打ちこわし" }]));
      } catch (e) { out.push(st + "/" + t.id + "/" + sex + "：" + e.message); }
    }
    return out;
  });
  for (const e of pxErr) problems.push("ドット絵：" + e);

  for (const e of errs) problems.push("ページのエラー：" + e);
  await b.close();
  if (problems.length) { console.log("問題 " + problems.length + " 件"); problems.forEach((x) => console.log("・" + x)); process.exit(1); }
  console.log("問題なし");
})();
