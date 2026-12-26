// node peek.mjs 寬 高 檔名 '一段程式（會看到 V、G）' ...  每一段畫一張
import { open, SHOTS } from './open.mjs'; const [, , w, h, tag, ...codes] = process.argv; const o = await open(w, h, 1, 'tools/peek.html'); await o.p.waitForFunction(() => globalThis.G && G.ready, null, { timeout: 60000 }).catch(() => console.log('沒載入'));
for (let i = 0; i < codes.length; i++) { await o.p.evaluate((c) => { new Function('V', 'G', c)(G.view, G); G.view.frame(0); }, codes[i]); await o.p.screenshot({ path: `${SHOTS}/${tag}${i}.png` }); } await o.end();
