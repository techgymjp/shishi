// 全言語で各画面を開き、はみ出し（画面外・枠外）を調べて、あそびかた・設定・一時停止の画面を撮る
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [outDir, langsArg] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const lang of langsArg.split(',')) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1 });
    await ctx.addInitScript((l) => localStorage.setItem('kakoon.settings', JSON.stringify({ sound: false, bgm: false, vibe: false, gimmick: 'auto', lang: l })), lang);
    const p = await ctx.newPage();
    await p.goto('http://localhost:8765/?debug', { timeout: 180000 });
    await p.waitForFunction(() => window.__kakoon && window.__kakoon.game.mode === 'title', null, { timeout: 180000 });
    await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
    const probe = (name) => p.evaluate((name) => {
      const bad = [];
      for (const e of document.querySelectorAll('.screen.active *, #hud *')) {
        if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
        const r = e.getBoundingClientRect(); if (!r.width) continue;
        const txt = (e.textContent || '').trim().slice(0, 40);
        if (r.left < -1 || r.right > innerWidth + 1) bad.push(`${name}: off-screen <${e.tagName}> "${txt}"`);
        else if (e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible') bad.push(`${name}: clipped <${e.tagName}> "${txt}"`);
        else if (['BUTTON', 'A', 'SELECT'].includes(e.tagName) && e.scrollWidth > e.clientWidth + 2) bad.push(`${name}: overflow <${e.tagName}> "${txt}"`);
      }
      return bad;
    }, name);
    const issues = [];
    issues.push(...await probe('title'));
    await p.click('#btn-howto'); await sleep(300); issues.push(...await probe('howto'));
    await p.screenshot({ path: path.join(outDir, `howto-${lang}.png`) });
    await p.click('#btn-howto-back'); await sleep(300);
    await p.click('#btn-settings'); await sleep(300); issues.push(...await probe('settings'));
    await p.screenshot({ path: path.join(outDir, `settings-${lang}.png`), fullPage: false });
    await p.click('#btn-settings-close'); await sleep(200);
    await p.evaluate(() => window.__kakoon.startGame()); await sleep(500);
    await p.click('#btn-pause'); await sleep(300); issues.push(...await probe('pause'));
    await p.screenshot({ path: path.join(outDir, `pause-${lang}.png`) });
    console.log(lang, issues.length ? '\n  ' + [...new Set(issues)].join('\n  ') : 'OK');
    await ctx.close();
  }
  await b.close();
})();
