/* =========================================================
   550万分の1 ― ブラウザでの通し点検（node heian/tests/browser.js）
   Playwright が必要。画面を一通り操作して、エラーと表示崩れを確かめる。
   - 表紙 → 生まれ → 一生（早送り）→ 振り返り → 過去帳 → 次の生まれ
   - 前の世（輪廻・地獄・極楽）の表示と、功徳による生まれ直し
   - 過去帳の綴り・図鑑、出典の画面
   - 幅320pxで横にはみ出さないこと
   - 家を継ぐ：過去帳の「家を継ぐ」→家督の画面→跡取りの一生、家の綴り、表紙の案内、次の時代のページへの受け渡し
   - 孫を跡取りにする（祖父母の跡を継ぐ）、家系図（common/kakeizu.js）、家督のあとの「家業を続ける／別の道」、一人前の分岐の道
   - 手触り：初回の守りの一行、「鎌倉の世まで あと◯年」、立場の行の積もり（数でない段は要るもの）、賭けどころの選択、過去帳の「くぐり抜けたもの」、図鑑のめあて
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
      if (o.length) await o[Math.floor(Math.random() * o.length)].click({ timeout: 3000 }).catch(() => null); // 選んだ直後に次の選択へ描き替わると、ボタンが外れていることがある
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
  for (const [st, ans] of [["kizoku", "#eaYes"], ["nomin", "#eaNo"], ["genin", "#eaYes"], ["fushu", "#eaYes"], ["kugutsu", "#eaNo"]]) {
    await p.evaluate((x) => { if (!window._origNew) window._origNew = Heian.newLife; Heian.newLife = (o) => window._origNew(Object.assign({}, o, { status: x })); }, st);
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
  await p.evaluate(() => { Heian.newLife = window._origNew; });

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
  await p.evaluate(() => { const o = window._origNew || Heian.newLife; Heian.newLife = (x) => o(Object.assign({}, x, { status: "gozoku" })); });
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
  await p.evaluate(() => { const o = window._origNew || Heian.newLife; Heian.newLife = (x) => o(Object.assign({}, x, { status: "kizoku" })); });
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

  // 家を継ぐ（docs/ie.md）：過去帳の「家を継ぐ」→ 家督の画面 → 跡取りの一生 → 過去帳。家の綴り・表紙の案内・試しモード・家が絶えたとき・次の時代へ
  const G = "Heian", NEXT = "kamakura";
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
  const heirAdult = await p.evaluate(() => S.age > Heian.ichininAge(S.st) && S.st !== "so");
  await p.click("#btnHeirLive");
  if (heirAdult) {
    for (let k = 0; k < 40 && !(await p.isVisible("#choiceBg.show")); k++) await p.waitForTimeout(100);
    ok(((await p.textContent("#cTitle")) || "").startsWith("家督のあとで"), "家を継ぐ：一人前を過ぎた跡取りに「家業を続ける／別の道」が出ない（" + (await p.textContent("#cTitle")) + "）");
    ok(((await p.textContent("#cOpts")) || "").includes("家業を続ける"), "家を継ぐ：家督のあとの選択に「家業を続ける」がない");
    ok(await wide(p) <= 320, "家を継ぐ：家督のあとの選択が横にはみ出す");
    // 別の道を選ぶ
    const o = await p.$$("#cOpts .opt:not([disabled])");
    if (o.length > 1) await o[1].click();
  }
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
  ok(await p.isVisible("#paneIe .kz-gen"), "家系図：綴りの「家」の欄に家系図が出ない");
  ok(((await p.textContent("#paneIe")) || "").includes("第二代"), "家を継ぐ：家系図に第二代が出ない");
  ok(await p.isVisible("#paneIe .kz-kid.heir"), "家系図：跡を継いだ子の印が出ない");
  ok(await wide(p) <= 320, "家を継ぐ：家の綴りが横にはみ出す");
  await p.click("#tabLives"); await p.click("#btnBookBack"); await p.waitForTimeout(300);
  // 孫を跡取りにする：祖父母の跡を継ぐ。家の代は一代飛ばし、間の子は「継がなかった代」
  await p.evaluate(() => { Ie.clearLineage(); Ie.clearHandoff(); });
  ok(await p.evaluate(() => {
    const E = window.Heian;
    for (let i = 0; i < 6000; i++) {
      const s = E.autoLife({ status: E.BIRTH_KEYS[i % (E.BIRTH_KEYS.length - 1)], year: 820 + (i % 200) });
      const c = E.heirCandidates(s, Ie);
      if (!c.some(x => x.grand && x.to === ERA)) continue;
      S = s; RES = null; finish(); return true;
    }
    return false;
  }), "孫：孫のいる一生が作れない");
  await p.waitForTimeout(500);
  ok(((await p.textContent("#kIeList")) || "").includes("の孫）として生きる"), "孫：過去帳に孫の跡取りが出ない");
  ok(((await p.textContent("#kKids")) || "").includes("孫 "), "孫：過去帳の子の欄に孫の数が出ない");
  ok(await wide(p) <= 320, "孫：過去帳の「家を継ぐ」の欄が横にはみ出す");
  ok(await p.isVisible("#kIeList details.ie-grand summary"), "孫：孫を選ぶ欄（折りたたみ）が出ない");
  await p.evaluate(() => { const d = document.querySelector("#kIeList details.ie-grand"); if (d) d.open = true; });
  ok(await wide(p) <= 320, "孫：孫の一覧を開くと横にはみ出す");
  const gBtn = await p.evaluateHandle(() => [...document.querySelectorAll("#kIeList .btn")].find(b => /の孫）として生きる/.test(b.textContent) && !/の世へ/.test(b.textContent)));
  await gBtn.asElement().click();
  await p.waitForTimeout(3600);
  ok(await p.isVisible("#screen-heir.active"), "孫：家督の画面が出ない");
  ok(/^祖(父|母)「/.test((await p.textContent("#ihPrev")) || ""), "孫：家督の画面で先代が祖父・祖母になっていない（" + (await p.textContent("#ihPrev")) + "）");
  ok(((await p.textContent("#ihHouse")) || "").includes("第三代"), "孫：家督の画面で代が一代飛ばしにならない（" + (await p.textContent("#ihHouse")) + "）");
  ok(((await p.textContent("#ihRule")) || "").includes("継嗣令"), "孫：継嗣令の説明が出ない");
  ok(!/undefined|NaN/.test((await p.textContent("#screen-heir")) || ""), "孫：家督の画面に undefined が混ざる");
  ok(await wide(p) <= 320, "孫：家督の画面が横にはみ出す");
  const gl = await p.evaluate(() => Ie.houseLineage(S.house.id).map(r => r.gen + (r.played === false ? "x" : "") + (r.heir ? "h" : "")));
  ok(gl.join(",") === "1h,2xh", "孫：家の綴りに祖父母と「継がなかった代」が残らない（" + gl.join(",") + "）");
  // 孫の一生を終えたことにして、家系図を描く
  await p.evaluate(() => { S.alive = false; S.cause = "病"; S.causeDesc = ""; RES = null; finish(); });
  for (let k = 0; k < 10 && !(await p.isVisible("#screen-death.active")); k++) await p.waitForTimeout(200);
  await p.evaluate(() => { show("book"); setTab("ie"); renderIeBook(); });
  await p.waitForTimeout(300);
  ok(((await p.textContent("#paneIe")) || "").includes("継がなかった代"), "家系図：「継がなかった代」が描かれない");
  ok(((await p.textContent("#paneIe")) || "").includes("第三代"), "家系図：孫の代（第三代）が描かれない");
  ok(await p.isVisible("#paneIe .kz-gen.unplayed"), "家系図：継がなかった代の枠が出ない");
  ok(await wide(p) <= 320, "家系図：孫の家系図が横にはみ出す");
  await p.evaluate(() => { setTab(false); show("death"); });
  // 一人前の分岐：京の庶民の子にも、家業のほかの道が出る
  await p.evaluate(() => { const o = window._origNew || Heian.newLife; window._origNew = o; Heian.newLife = (x) => o(Object.assign({}, x, { status: "kyomin", sex: "m", year: 1000 })); });
  await p.click("#btnAgain").catch(async () => { await p.click("#btnBorn"); });
  await p.waitForTimeout(6500);
  await p.evaluate(() => { Heian.newLife = window._origNew; });
  await p.evaluate(() => { S.hp = 90; document.getElementById("btnLive").click(); });
  await p.click('.speed [data-sp="fast"]');
  await p.evaluate(() => { SPEED.fast = 5; QUIET.fast = 5; });
  let ichi = false;
  for (let i = 0; i < 3000 && !ichi; i++) {
    if (await p.evaluate(() => !S.alive)) break;
    if (await p.evaluate(() => S.age < 13)) await p.evaluate(() => { S.hp = Math.max(S.hp, 70); });
    if (await p.isVisible("#choiceBg.show")) {
      if (((await p.textContent("#cTitle")) || "").includes("一人前")) { ichi = true; break; }
      const o = await p.$$("#cOpts .opt:not([disabled])"); if (o.length) await o[0].click();
    }
    await p.waitForTimeout(25);
  }
  if (await p.evaluate(() => S.alive || S.age >= 14)) {
    ok(ichi, "一人前：京の庶民の子に一人前の分岐が出ない");
    if (ichi) {
      const t = (await p.textContent("#cOpts")) || "";
      ok(t.includes("家業を継ぐ") && /弟子入り|奉公|市で商い|郎党|出家/.test(t), "一人前：家業のほかの道が出ない（" + t.slice(0, 80) + "）");
      ok(await wide(p) <= 320, "一人前：分岐の画面が横にはみ出す");
      const o = await p.$$("#cOpts .opt:not([disabled])"); if (o.length > 1) await o[1].click();
    }
  }
  ok(await liveToDeath(p, true), "一人前：その後の一生が終わらない");
  for (let k = 0; k < 20 && await p.isVisible("#endAsk.show"); k++) { await p.click("#eaNo"); await p.waitForTimeout(300); }
  for (let k = 0; k < 40 && !(await p.isVisible("#screen-death.active")); k++) { if (await p.isVisible("#endAsk.show")) await p.click("#eaNo"); await p.waitForTimeout(250); }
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

  // 手触り：初回の守り・次の時代までの年数・段の積もり・賭けどころ・くぐり抜けたもの・図鑑のめあて（幅320）
  {
    const q = await b.newPage({ viewport: { width: 320, height: 640 } });
    q.on("pageerror", (e) => errs.push(e.message));
    q.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    await q.goto(URL);
    await q.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
    await q.reload(); await q.waitForTimeout(400);
    await q.evaluate(() => { const o = Heian.newLife; Heian.newLife = (x) => o(Object.assign({}, x, x && x.heir ? {} : { status: "kizoku", sex: "m", year: 1120 })); });
    await q.click("#btnBorn"); await q.waitForTimeout(6500);
    ok(await q.isVisible("#bGuard") && /初めての一生/.test((await q.textContent("#bGuard")) || ""), "初回の守り：生まれの画面に一行が出ない");
    ok(await q.evaluate(() => !!S.guardChild), "初回の守り：初めての一生に守りがつかない");
    ok(await wide(q) <= 320, "初回の守り：生まれの画面が横にはみ出す");
    await q.evaluate(() => document.getElementById("btnLive").click());
    await q.evaluate(() => { SPEED.fast = 5; QUIET.fast = 5; speed = "fast"; });
    let sawKake = false, pushed = false;
    for (let i = 0; i < 4000; i++) {
      if (!(await q.evaluate(() => S.alive && S.age < 24))) break;
      if (!pushed && await q.evaluate(() => S.age >= 8 && !document.getElementById("choiceBg").classList.contains("show"))) {
        await q.evaluate(() => { const k = Heian._KAKE.find(x => x.id === "seki"); S.queue.unshift(Object.assign({ kind: "kake", evId: "kk_seki" }, k.build(S))); });
        pushed = true;
      }
      if (await q.isVisible("#choiceBg.show")) {
        if ((await q.textContent("#cKind")) === "賭けどころ") { sawKake = true; ok(/賭けるもの：/.test((await q.textContent("#cOpts")) || ""), "賭けどころ：選択肢に賭けるものが出ない"); ok(await wide(q) <= 320, "賭けどころ：選択の画面が横にはみ出す"); }
        await q.evaluate(() => { const o = document.querySelector("#cOpts .opt:not([disabled])"); if (o) o.click(); });
      }
      await q.waitForTimeout(20);
    }
    ok(sawKake, "賭けどころ：「賭けどころ」の選択が出ない");
    if (await q.evaluate(() => S.alive)) {
      await q.evaluate(() => { paused = true; hud(); });
      ok(/^鎌倉の世まで あと\d+年$/.test(((await q.textContent("#hNextEra")) || "").trim()) && await q.isVisible("#hNextEra"), "次の時代：一生の画面に「鎌倉の世まで あと◯年」が出ない");
      ok(await q.isVisible("#hRise") && ((await q.textContent("#hRiseNum")) || "").trim().length > 0, "段の積もり：立場の行に積もりが出ない");
      await q.evaluate(() => { S.sex = "f"; S.married = false; S.flags.nyobo = 0; hud(); });
      ok(/要るもの：/.test((await q.textContent("#hRiseNum")) || ""), "段の積もり：数でない段に、要るものが出ない");
      ok(await wide(q) <= 320, "段の積もり：立場の行が横にはみ出す");
      await q.evaluate(() => { S.sex = "m"; S.year = 1190; hud(); });
      ok(!(await q.isVisible("#hNextEra")), "次の時代：鎌倉の世に入ってからも年数が出る");
      await q.evaluate(() => { S.year = S.birthYear + S.age; paused = false; schedule(50); });
    }
    ok(await liveToDeath(q, true), "手触り：一生が終わらない");
    if (await q.isVisible("#endAsk.show")) await q.click("#eaNo");
    await q.waitForTimeout(1200);
    const kt = ((await q.textContent("#kTrials")) || "").trim();
    ok(kt.length > 0 && !/undefined|NaN/.test(kt), "くぐり抜けたもの：過去帳の欄が空かおかしい");
    ok(await q.evaluate(() => Array.isArray(JSON.parse(localStorage.getItem(BOOK_KEY) || "[]").slice(-1)[0].tr)), "くぐり抜けたもの：綴りの記録に残らない");
    ok(await wide(q) <= 320, "くぐり抜けたもの：過去帳が横にはみ出す");
    await q.click("#btnBook2"); await q.waitForTimeout(300); await q.click("#tabDex"); await q.waitForTimeout(200);
    const dx = (await q.textContent("#paneDex")) || "";
    ok(/めあて/.test(dx) && /平安の世のめあて/.test(dx) && /家のめあて/.test(dx), "めあて：図鑑にめあての節が出ない");
    ok(await q.evaluate(() => document.querySelectorAll("#paneDex .goal-done, #paneDex .goal-todo").length >= 9), "めあて：済み・まだの印がつかない");
    ok(await wide(q) <= 320, "めあて：図鑑が横にはみ出す");
    await q.click("#btnBookBack"); await q.waitForTimeout(300);
    await q.click("#btnAgain"); await q.waitForTimeout(800);
    ok(await q.evaluate(() => !S.guardChild) && !(await q.isVisible("#bGuard")), "初回の守り：二度目の一生にも守りがつく");
    await q.close();
  }

  for (const e of errs) problems.push("ページのエラー：" + e);
  await b.close();
  if (problems.length) { console.log("問題 " + problems.length + " 件"); problems.forEach((x) => console.log("・" + x)); process.exit(1); }
  console.log("問題なし");
})();
