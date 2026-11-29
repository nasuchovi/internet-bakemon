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

## 公開のしかた（GitHub Pages）

1. この内容を `main` ブランチに取り込む。
2. リポジトリの Settings → Pages → Build and deployment で、Source を「Deploy from a branch」、Branch を `main`・`/(root)` にして保存する。
3. 数分後、`https://nasuchovi.github.io/internet-bakemon/heian/` で遊べる。OGP（SNSのプレビュー）もこのURLに合わせてある。

## 寄進（投げ銭）の設定

1. OFUSE や Ko-fi などで投げ銭のページを作り、そのURLを `heian/index.html` の `SUPPORT_URL` に書く。
2. 結縁の合言葉を決め、`node heian/tools/passhash.js 合言葉` で出た8桁を `KANJIN_HASH`（配列。表記ゆれごとに入れられる）に書く。合言葉そのものは、投げ銭のお礼メッセージで支援者に伝える（リポジトリには書かない）。
3. 勧進帳への掲載を希望された方の名を `heian/kanjin.js` に書き足す。
