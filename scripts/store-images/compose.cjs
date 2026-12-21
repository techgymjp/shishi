// 撮った画面に各言語の見出しを付けて、ストア用のスクリーンショット（JPEG）とフィーチャーグラフィックを作る
// node compose.cjs <captions.json> <撮影画像のフォルダ> <フィーチャーグラフィックの背景> <出力先 docs/store/play>
// node scripts/store-images/compose.cjs scripts/store-images/captions-play.json <撮影先> docs/store/feature-graphic-en.png docs/store/play
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [dataPath, shotsDir, fgBg, outRoot] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const ORDER = ['perfect', 'timing', 'night', 'title', 'result'];   // 1枚目は一番の見どころ（PERFECT）
const img = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const SANS = { ja: "'Noto Sans CJK JP'", ko: "'Noto Sans CJK KR'", 'zh-TW': "'Noto Sans CJK TC'", th: "'Noto Sans Thai','Noto Sans'", ar: "'Noto Sans Arabic','Noto Sans'" };
const SERIF = { ja: "'Noto Serif CJK JP'", ko: "'Noto Serif CJK KR'", 'zh-TW': "'Noto Serif CJK TC'", th: "'Noto Serif Thai','Noto Serif'", ar: "'Noto Naskh Arabic','Noto Serif'" };
const sans = (l) => (SANS[l] || "'Noto Sans'") + ",'Noto Sans','Noto Sans CJK JP',sans-serif";
const serif = (l) => (SERIF[l] || "'Noto Serif'") + ',serif';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const fg = img(fgBg);
  for (const [loc, d] of Object.entries(data)) {
    const out = path.join(outRoot, loc, 'screenshots');
    fs.mkdirSync(out, { recursive: true });
    for (let i = 0; i < ORDER.length; i++) {
      const big = i === 0;
      const html = `<!doctype html><html lang="${d.lang}" dir="${d.dir || 'ltr'}"><meta charset="utf-8"><style>
        html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:linear-gradient(#1d3326,#0d1812);}
        .band{position:absolute;top:0;left:0;right:0;height:${big ? 340 : 300}px;display:flex;align-items:center;justify-content:center;padding:0 60px;box-sizing:border-box;}
        .band p{margin:0;color:${big ? '#f0c24b' : '#f6f2e6'};font:800 ${big ? 92 : 64}px/1.25 ${sans(d.lang)};text-align:center;}
        .band b{display:block;width:90px;height:5px;background:#f0c24b;margin:0 auto 24px;border-radius:3px}
        img{position:absolute;top:${big ? 340 : 300}px;left:50%;transform:translateX(-50%);height:${big ? 1550 : 1590}px;border-radius:36px;box-shadow:0 12px 40px rgba(0,0,0,.55);}
      </style><div class="band"><div><b></b><p>${d.cap[i]}</p></div></div><img src="${img(path.join(shotsDir, d.game, ORDER[i] + '.png'))}">`;
      await p.setViewportSize({ width: 1080, height: 1920 });
      await p.setContent(html); await p.evaluate(() => document.fonts.ready);
      await p.evaluate((big) => { const el = document.querySelector('.band p'); let s = big ? 92 : 64; const max = 2;
        while ((el.offsetHeight > max * s * 1.25 + 4 || el.scrollWidth > el.clientWidth) && s > 36) { s -= 2; el.style.fontSize = s + 'px'; } }, big);
      await p.screenshot({ path: path.join(out, `${i + 1}.jpg`), type: 'jpeg', quality: 90 });
    }
    const fhtml = `<!doctype html><html lang="${d.lang}" dir="${d.dir || 'ltr'}"><meta charset="utf-8"><style>
      html,body{margin:0;width:1024px;height:500px;overflow:hidden;background:#0d1812;}
      .bg{position:absolute;inset:0;background:url(${fg}) no-repeat center/cover;${d.dir === 'rtl' ? 'transform:scaleX(-1);' : ''}}
      .shade{position:absolute;inset:0;background:linear-gradient(${d.dir === 'rtl' ? 'to left' : 'to right'},#0d1812 0,#0d1812 46%,rgba(13,24,18,.75) 58%,rgba(13,24,18,0) 72%);}
      .t{position:absolute;top:0;bottom:0;${d.dir === 'rtl' ? 'right' : 'left'}:48px;width:500px;display:flex;flex-direction:column;justify-content:center;}
      .t b{display:block;width:70px;height:4px;background:#f0c24b;border-radius:2px;margin-bottom:22px}
      h1{margin:0;color:#f6f2e6;font:700 60px/1.25 ${serif(d.lang)};text-shadow:0 2px 10px rgba(0,0,0,.6)}
    </style><div class="bg"></div><div class="shade"></div><div class="t"><b></b><h1>${d.titleHtml || d.title}</h1></div>`;
    await p.setViewportSize({ width: 1024, height: 500 });
    await p.setContent(fhtml); await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => { const el = document.querySelector('h1'); let s = 60; while ((el.scrollWidth > 500 || el.offsetHeight > 3 * s * 1.25) && s > 34) { s -= 2; el.style.fontSize = s + 'px'; } });
    await p.screenshot({ path: path.join(outRoot, loc, 'feature-graphic.png') });
    console.log('done', loc);
  }
  await b.close();
})();
