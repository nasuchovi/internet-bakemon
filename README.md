# Internet-bakemon

- `index.html` … インターネット社会的死因診断
- `heian/` … 550万分の1 ― 平安時代に生まれたら（平安時代 人生シミュレーター）
  - `heian/engine.js` … 人生の進行ロジック（DOM非依存。node でも動く）
  - `heian/index.html` … 画面
  - `heian/pixel.js` … ドット絵
  - `heian/sound.js` … 効果音（Web Audio で合成）
  - `heian/ROADMAP.md` … 構想メモ（世代をまたぐモード、縄文〜現代）
  - 確率・史料の出典はゲーム内「出典と注記」に記載
  - `heian/tests/check.js` … 自動点検（`node heian/tests/check.js`。全身分で数千の人生を流し、例外・文の取り違え・出典の抜けなどを検出）
  - `heian/tests/browser.js` … ブラウザでの通し点検（Playwright が必要。`node heian/tests/browser.js`）
