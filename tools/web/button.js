// Draws the README's button, doc/dipmax/install-button.png: node tools/web/button.js (needs Playwright)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..');
const font = fs.readFileSync(root + '/docs/fonts/permanent-marker-latin-400-normal.woff2').toString('base64');
const wall = fs.readFileSync(root + '/docs/style.css', 'utf8').match(/\.wall\{background:([^\n]+)\}/)[1];
const drips = [[96, 34, 5], [131, 20, 4], [398, 46, 6], [425, 24, 4], [560, 30, 5]];
const html = `<style>@font-face{font-family:Marker;src:url(data:font/woff2;base64,${font})}body{margin:0}
#b{position:relative;width:640px;height:150px;border-radius:16px;overflow:hidden;background:${wall};box-shadow:inset 0 0 0 3px #f030d8}
svg{position:absolute;inset:0}text{font:46px Marker;text-anchor:middle}</style>
<div id="b"><svg viewBox="0 0 640 150"><defs><filter id="r" filterUnits="userSpaceOnUse" x="0" y="0" width="640" height="150"><feTurbulence baseFrequency=".035" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter><filter id="g" filterUnits="userSpaceOnUse" x="0" y="0" width="640" height="150"><feGaussianBlur stdDeviation="9"/></filter></defs>
<path d="M58 68H582" stroke="#f030d8" stroke-width="80" stroke-linecap="round" opacity=".55" filter="url(#g)"/>
<path d="M58 70L582 64" stroke="#f030d8" stroke-width="76" stroke-linecap="round" filter="url(#r)"/>
${drips.map(([x, l, w]) => `<path d="M${x} 95v${l}" stroke="#f030d8" stroke-width="${w}" stroke-linecap="round"/><circle cx="${x}" cy="${95 + l}" r="${w * 0.8}" fill="#f030d8"/>`).join('')}
<text x="320" y="83" fill="#1a0420">Install in your browser</text></svg></div>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 640, height: 150 }, deviceScaleFactor: 2 });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.locator('#b').screenshot({ path: root + '/doc/dipmax/install-button.png', omitBackground: true }); await b.close();
})();
