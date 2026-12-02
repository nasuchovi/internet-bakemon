# Internet-bakemon

- `index.html` … インターネット社会的死因診断
- `heian/` … 550万分の1 ― 平安時代に生まれたら（平安時代 人生シミュレーター）
  - `heian/engine.js` … 人生の進行ロジック（DOM非依存。node でも動く）
  - `heian/index.html` … 画面
  - `heian/pixel.js` … ドット絵
  - `heian/sound.js` … 効果音（Web Audio で合成）
  - `heian/ROADMAP.md` … 構想メモ（世代をまたぐモード、縄文〜現代）
  - `heian/kanjin.js` … 勧進帳（寄進してくださった方のうち、掲載を希望された方の名）
  - `heian/tools/passhash.js` … 結縁の合言葉のハッシュを作る（`node heian/tools/passhash.js 合言葉`）
  - 確率・史料の出典はゲーム内「出典と注記」に記載
  - `heian/tests/check.js` … 自動点検（`node heian/tests/check.js`。全身分で数千の人生を流し、例外・文の取り違え・出典の抜けなどを検出）
  - `heian/tests/browser.js` … ブラウザでの通し点検（Playwright が必要。`node heian/tests/browser.js`）

- `kamakura/` … 570万分の1 ― 鎌倉時代に生まれたら（平安版と同じ仕組みで、鎌倉時代の身分・出来事・史実に作り替えたもの）
  - `kamakura/engine.js`・`kamakura/index.html`・`kamakura/pixel.js`・`kamakura/tests/`（点検は `node kamakura/tests/check.js`・`node kamakura/tests/browser.js`）
- `muromachi/` … 1000万分の1 ― 室町時代に生まれたら（南北朝から戦国、室町幕府の滅亡まで）
  - `muromachi/engine.js`・`muromachi/index.html`・`muromachi/pixel.js`・`muromachi/tests/`（点検は `node muromachi/tests/check.js`・`node muromachi/tests/browser.js`）
- `edo/` … 3000万分の1 ― 江戸時代に生まれたら（1603〜幕末。宗門改帳の研究に合わせた寿命、奉公と家督）
  - `edo/engine.js`・`edo/index.html`・`edo/pixel.js`・`edo/tests/`（点検は `node edo/tests/check.js`・`node edo/tests/browser.js`）
- `common/ie.js`・`docs/ie.md` … 家を継ぐ（子や孫で生き続け、時代をまたぐ）の共通部品と設計
- `vrc/BodyScaleFit/` … VRChat アバター改変用の Unity エディタ拡張「素体スケール変換」（共通素体の彼方・悠莉・はるか向けの衣装を各素体のボーンスケールに一発変換。説明は `vrc/BodyScaleFit/README.md`、配布用は `vrc/BodyScaleFit.unitypackage`、作り直しは `python3 vrc/tools/build_unitypackage.py`）
- 四つの時代は、効果音（`heian/sound.js`）と勧進帳（`heian/kanjin.js`）を共有する。功徳・宿世（`heian550_karma`）と結縁（`heian550_kechien`）も共有し、時代をまたいで輪廻できる。過去帳の綴りは時代ごとに別

## 公開のしかた（GitHub Pages）

1. この内容を `main` ブランチに取り込む。
2. リポジトリの Settings → Pages → Build and deployment で、Source を「Deploy from a branch」、Branch を `main`・`/(root)` にして保存する。
3. 数分後、`https://nasuchovi.github.io/internet-bakemon/heian/`・`/kamakura/`・`/muromachi/`・`/edo/` で遊べる。OGP（SNSのプレビュー）もそれぞれのURLに合わせてある。

## 寄進（投げ銭）の設定

1. OFUSE や Ko-fi などで投げ銭のページを作り、そのURLを `heian/index.html` の `SUPPORT_URL` に書く。
2. 結縁の合言葉を決め、`node heian/tools/passhash.js 合言葉` で出た8桁を `KANJIN_HASH`（配列。表記ゆれごとに入れられる）に書く。合言葉そのものは、投げ銭のお礼メッセージで支援者に伝える（リポジトリには書かない）。
3. 勧進帳への掲載を希望された方の名を `heian/kanjin.js` に書き足す。
