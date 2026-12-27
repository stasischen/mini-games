// 不開瀏覽器也能跑遊戲：jsdom 當網頁、headless-gl 畫 WebGL2、@napi-rs/canvas 畫字。
// 版面（標題、選單）另外用 weasyprint 看。套件裝在 repo 外面，用 TOOLS 指過去，預設 /tmp/dragon-tools（npm i gl@9.0.0-rc.9 jsdom@26 @napi-rs/canvas）
const fs = require('fs'), path = require('path'), W0 = process.env.TOOLS || '/tmp/dragon-tools', req = require('module').createRequire(W0 + '/node_modules/'), createGL = req('gl'), { JSDOM } = req('jsdom'), NC = req('@napi-rs/canvas'), vm = require('vm');
exports.rig = function (o = {}) {
  const root = process.env.ROOT || path.join(__dirname, '..'), w = o.w || 390, h = o.h || 844, dpr = o.dpr || 1, html = o.html || fs.readFileSync(root + '/index.html', 'utf8');
  const dom = new JSDOM(html.replace(/<script[\s\S]*?<\/script>/g, ''), { pretendToBeVisual: false, url: 'http://localhost/mini-games/games/dragon-king-shrimp/' }), win = dom.window, g = globalThis;
  for (const f of fs.existsSync(root + '/font') ? fs.readdirSync(root + '/font').filter((f) => /woff2$/.test(f)) : []) NC.GlobalFonts.registerFromPath(root + '/font/' + f, 'Shrimp');
  let gl; const back = (c) => { if (!c._nc || c._nc.width !== c.width || c._nc.height !== c.height) c._nc = NC.createCanvas(c.width || 1, c.height || 1); return c._nc; };
  win.HTMLCanvasElement.prototype.getContext = function (t) {
    if (t === '2d') { if (!this._2d) { const c = this; const real = () => back(c).getContext('2d'); this._2d = new Proxy({}, { get(_, k) { if (k === 'canvas') return c; const r = real(), v = r[k]; return typeof v === 'function' ? (...a) => v.apply(r, a.map((x) => (x && x._2d !== undefined ? back(x) : x))) : v; }, set(_, k, v) { real()[k] = v; return true; } }); } return this._2d; }
    if (gl) return gl; gl = createGL(this.width, this.height, { createWebGL2Context: true, antialias: false, alpha: false, preserveDrawingBuffer: true, depth: true }); rc = this;
    const px = (s) => { const n = back(s), d = n.getContext('2d').getImageData(0, 0, n.width, n.height).data; return [new Uint8Array(d.buffer, d.byteOffset, d.length), n.width, n.height]; }, t2 = gl.texImage2D.bind(gl), s2 = gl.texSubImage2D.bind(gl);
    gl.texImage2D = (...a) => { if (a.length === 6) { const [d, W, H] = px(a[5]); return t2(a[0], a[1], a[2], W, H, 0, a[3], a[4], d); } return t2(...a); }; gl.texSubImage2D = (...a) => { if (a.length === 7) { const [d, W, H] = px(a[6]); return s2(a[0], a[1], a[2], a[3], W, H, a[4], a[5], d); } return s2(...a); };
    gl.canvas = this; const gp = gl.getParameter.bind(gl); gl.getContextAttributes = () => ({ alpha: false, antialias: false, depth: true }); if (o.gl) o.gl(gl); return gl;
  };
  let rc = null; class WebGL2RenderingContext {} g.WebGL2RenderingContext = WebGL2RenderingContext; const CG = createGL; Object.defineProperty(win, 'innerWidth', { value: w, writable: true }); Object.defineProperty(win, 'innerHeight', { value: h, writable: true }); win.devicePixelRatio = dpr;
  const raf = []; let now = 0; const def = (k, v) => Object.defineProperty(g, k, { value: v, writable: true, configurable: true });
  def('window', g); def('document', win.document); def('navigator', { maxTouchPoints: 5, deviceMemory: 8, userAgent: 'rig', vibrate: (p) => { api.buzz.push(p); return true; } }); def('localStorage', win.localStorage); def('innerWidth', w); def('innerHeight', h); def('devicePixelRatio', dpr); def('matchMedia', (q) => ({ matches: /coarse/.test(q), addEventListener() {}, addListener() {} })); def('requestAnimationFrame', (f) => raf.push(f)); def('cancelAnimationFrame', () => {}); def('performance', { now: () => now }); def('Image', win.Image); def('self', g); def('getComputedStyle', win.getComputedStyle.bind(win)); def('location', win.location); def('Path2D', NC.Path2D);
  def('addEventListener', win.addEventListener.bind(win)); def('removeEventListener', win.removeEventListener.bind(win)); def('dispatchEvent', win.dispatchEvent.bind(win)); if (win.document.fonts === undefined) Object.defineProperty(win.document, 'fonts', { value: { load: async () => [], ready: Promise.resolve() } });
  win.HTMLElement.prototype.setPointerCapture = () => {}; const api = { win, doc: win.document, w, h, dpr, buzz: [], errs: [], get gl() { return gl; }, get now() { return now; } };
  win.HTMLElement.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 }; };
  api.load = (list) => {
    require('./words.cjs')(root, win.document);
    MGI18N.apply();
    for (const f of list || [...html.matchAll(/^\s*<script src="([^"]+)"/gm)].map((m) => m[1])) {
      if (f.startsWith('..') || f.startsWith('lang/')) continue;
      vm.runInThisContext(fs.readFileSync(root + '/' + f.split('?')[0], 'utf8'), { filename: f });
    }
  };
  // 跑一格
  api.tick = (ms = 16.667) => { now += ms; const q = raf.splice(0); for (const f of q) f(now); };
  api.touch = (type, x, y, id = 1) => { const e = new win.Event('pointer' + type, { bubbles: true, cancelable: true }); Object.assign(e, { pointerId: id, clientX: x, clientY: y, pointerType: 'touch', button: 0, isPrimary: true }); (api.target || win.document.getElementById('view')).dispatchEvent(e); };
  // 把畫面和上面那層字疊起來存成圖
  api.shot = (file, over) => { const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, b = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b); const c = NC.createCanvas(W, H), x = c.getContext('2d'), im = x.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(b.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); if (over) x.drawImage(back(over), 0, 0, W, H); if (file) fs.writeFileSync(file, c.toBuffer('image/jpeg', 90)); return b; };
  api.px = (over) => api.shot(null, over); return api;
};
