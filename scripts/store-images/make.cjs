// ストア画像（15言語のスクリーンショットとフィーチャーグラフィック）を作る
// node scripts/store-images/make.cjs scripts/store-images/captions.json docs/store fastlane/metadata/android
// 文字は Noto フォント（fonts-noto-cjk・fonts-noto-core）で描く。Playwright の Chromium を使う
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [dataPath, storeDir, outRoot] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const names = ['1-title', '2-timing', '3-perfect', '4-night', '5-result'];
const img = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(storeDir, f)).toString('base64');
const FONT = "'Noto Sans','Noto Sans Thai','Noto Sans Arabic','Noto Sans CJK JP',sans-serif";
const fontFor = (lang) => ({ ja: "'Noto Sans CJK JP'", ko: "'Noto Sans CJK KR'", 'zh-TW': "'Noto Sans CJK TC'", th: "'Noto Sans Thai','Noto Sans'", ar: "'Noto Sans Arabic','Noto Sans'" }[lang] || "'Noto Sans'") + ',' + FONT;
const serifFor = (lang) => ({ ja: "'Noto Serif CJK JP'", ko: "'Noto Serif CJK KR'", 'zh-TW': "'Noto Serif CJK TC'", th: "'Noto Serif Thai','Noto Serif'", ar: "'Noto Naskh Arabic','Noto Serif'" }[lang] || "'Noto Serif'") + ',serif';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const fg = img('feature-graphic-en.png');
  for (const [loc, d] of Object.entries(data)) {
    const dir = path.join(outRoot, loc, 'images');
    fs.mkdirSync(path.join(dir, 'phoneScreenshots'), { recursive: true });
    const src = d.shots || 'en';
    for (let i = 0; i < 5; i++) {
      const html = `<!doctype html><html lang="${d.lang}" dir="${d.dir || 'ltr'}"><meta charset="utf-8"><style>
        html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:linear-gradient(#1d3326,#0d1812);}
        .band{position:absolute;top:0;left:0;right:0;height:300px;display:flex;align-items:center;justify-content:center;padding:0 70px;box-sizing:border-box;}
        .band p{margin:0;color:#f6f2e6;font:700 64px/1.3 ${fontFor(d.lang)};text-align:center;}
        .band b{display:block;width:90px;height:5px;background:#f0c24b;margin:0 auto 26px;border-radius:3px}
        img{position:absolute;top:300px;left:50%;transform:translateX(-50%);height:1580px;border-radius:36px;box-shadow:0 12px 40px rgba(0,0,0,.55);}
      </style><div class="band"><div><b></b><p>${d.cap[i]}</p></div></div><img src="${img(src + '-' + names[i] + '.png')}">`;
      await p.setViewportSize({ width: 1080, height: 1920 });
      await p.setContent(html); await p.evaluate(() => document.fonts.ready);
      // 長い文は文字を小さくして 2 行に収める
      await p.evaluate(() => { const el = document.querySelector('.band p'); let s = 64; while (el.offsetHeight > 2 * s * 1.3 + 2 && s > 40) { s -= 2; el.style.fontSize = s + 'px'; } });
      await p.screenshot({ path: path.join(dir, 'phoneScreenshots', `${i + 1}.png`) });
    }
    const t = d.titleHtml || d.title;
    const fhtml = `<!doctype html><html lang="${d.lang}" dir="${d.dir || 'ltr'}"><meta charset="utf-8"><style>
      html,body{margin:0;width:1024px;height:500px;overflow:hidden;background:#0d1812;}
      .shade{position:absolute;inset:0;background:linear-gradient(${d.dir === 'rtl' ? 'to left' : 'to right'},#0d1812 0,#0d1812 46%,rgba(13,24,18,.75) 58%,rgba(13,24,18,0) 72%);}
      .bg{position:absolute;inset:0;background:url(${fg}) no-repeat center/cover;${d.dir === 'rtl' ? 'transform:scaleX(-1);' : ''}}
      .t{position:absolute;top:0;bottom:0;${d.dir === 'rtl' ? 'right' : 'left'}:48px;width:500px;display:flex;flex-direction:column;justify-content:center;}
      .t b{display:block;width:70px;height:4px;background:#f0c24b;border-radius:2px;margin-bottom:22px}
      h1{margin:0;color:#f6f2e6;font:700 60px/1.25 ${serifFor(d.lang)};text-shadow:0 2px 10px rgba(0,0,0,.6)}
    </style><div class="bg"></div><div class="shade"></div><div class="t"><b></b><h1>${t}</h1></div>`;
    await p.setViewportSize({ width: 1024, height: 500 });
    await p.setContent(fhtml); await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => { const el = document.querySelector('h1'); let s = 60; while ((el.scrollWidth > 500 || el.offsetHeight > 3 * s * 1.25) && s > 34) { s -= 2; el.style.fontSize = s + 'px'; } });
    await p.screenshot({ path: path.join(dir, 'featureGraphic.png') });
    console.log('done', loc);
  }
  await b.close();
})();
