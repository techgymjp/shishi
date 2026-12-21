// 使い方：python3 -m http.server 8765 でリポジトリを配信してから
// node scripts/store-images/capture.cjs <撮影先> ja,en,es,...（言語はゲームの言語コード）
// 各言語のゲーム画面を撮る（1080x1920）。node capture.cjs <出力先> <言語,...>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [outDir, langsArg] = process.argv.slice(2);
const URL = 'http://localhost:8765/?debug';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const lang of langsArg.split(',')) {
    const dir = path.join(outDir, lang); fs.mkdirSync(dir, { recursive: true });
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, locale: lang === 'zh-TW' ? 'zh-TW' : lang });
    await ctx.addInitScript((l) => {
      localStorage.setItem('kakoon.settings', JSON.stringify({ sound: false, bgm: false, vibe: false, gimmick: 'auto', lang: l }));
      localStorage.setItem('kakoon.stats', JSON.stringify({ plays: 24, totalScore: 980, best: 3120, perfectTotal: 41, maxCombo: 18, bestPerfectStreak: 6 }));
    }, lang);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => console.log(lang, 'ERR', e.message));
    await p.goto(URL, { timeout: 180000 });
    await p.waitForFunction(() => window.__kakoon && window.__kakoon.game.mode === 'title', null, { timeout: 180000 });
    // ストア画像には Web 版だけのリンクを出さない
    await p.addStyleTag({ content: '.store-link{display:none!important}' });
    await sleep(6000);
    const shot = async (n, wait = 400) => { await p.evaluate(() => { window.__kakoon.game.paused = true; document.getAnimations().forEach((a) => a.pause()); }); await sleep(wait); await p.screenshot({ path: path.join(dir, n + '.png') }); await p.evaluate(() => { window.__kakoon.game.paused = false; document.getAnimations().forEach((a) => a.play()); }); };
    await shot('title');
    // プレイ中：輪が石に近づいたところ
    const startPlay = async (gimmick, score, combo) => {
      await p.evaluate(([g, sc, co]) => {
        const k = window.__kakoon; k.settings.gimmick = g; k.startGame();
        Object.assign(k.game, { score: sc, combo: co, maxCombo: co, successes: 8, perfects: 9 });
        k.updateHud();
      }, [gimmick, score, combo]);
    };
    const waitRing = (lo, hi) => p.waitForFunction(([lo, hi]) => {
      const u = window.__kakoon.units[0]; const r = u.sim.impactTime - u.sim.time;
      return u.sim.phase !== 'fill' && r < hi && r > lo;
    }, [lo, hi], { timeout: 120000, polling: 'raf' });
    await startPlay('auto', 1840, 11);
    await waitRing(0.25, 0.45); await shot('timing');
    // PERFECT：衝突の瞬間にタップする
    await p.evaluate(() => new Promise((res) => {
      const k = window.__kakoon;
      const loop = () => { const u = k.units[0]; const r = u.sim.impactTime - u.sim.time;
        if (u.sim.phase !== 'fill' && r <= 0.03 && r > -0.04) { Object.assign(k.game, { misses: 0, combo: 11, perfectStreak: 4 }); const b = { r }; k.onTap(); k.updateHud(); res({ b, a: { m: k.game.misses, c: k.game.combo, p: k.game.perfects } }); } else requestAnimationFrame(loop); };
      loop();
    })).then((x) => console.log(lang, JSON.stringify(x)));
    await sleep(700);
    await p.evaluate(() => { window.__kakoon.game.paused = true; for (const a of document.getAnimations()) { a.pause(); if (a.effect && a.effect.target && a.effect.target.id === 'judge') a.currentTime = 450; } });
    await sleep(200); await p.screenshot({ path: path.join(dir, 'perfect.png') });
    await p.evaluate(() => { window.__kakoon.game.paused = false; document.getAnimations().forEach((a) => a.play()); });
    // 夜の庭
    await startPlay('night', 3560, 21);
    await sleep(4000);
    await waitRing(0.2, 0.5); await shot('night');
    // 結果
    await p.evaluate(() => { const k = window.__kakoon; k.settings.gimmick = 'auto';
      Object.assign(k.game, { mode: 'ending', score: 4860, perfects: 38, greats: 21, goods: 9, maxCombo: 27, maxPerfectStreak: 8, continues: 0 }); k.showResult(); });
    await sleep(2500); await shot('result');
    console.log('done', lang);
    await ctx.close();
  }
  await b.close();
})();
