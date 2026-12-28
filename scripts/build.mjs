// 构建。走 Phaser 的 ESM 入口 + tree-shaking，不直接引 min 版——
// Phaser 的 Loader 里有 12 处 XMLHttpRequest，小红书的上传检查可能对产物做正则扫描。
// 另外把 Phaser 里那一处 new Function("return this")() 换成 window。
import { build } from 'esbuild';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'node:fs';

const OUT = 'dist';
mkdirSync(OUT, { recursive: true });

await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  target: ['es2017', 'chrome61'],      // 小红书要求兼容 ES2017 / Chrome 61
  minify: true,
  legalComments: 'none',
  outfile: `${OUT}/game.js`,
  define: { 'process.env.NODE_ENV': '"production"' }
});

let js = readFileSync(`${OUT}/game.js`, 'utf8');
const before = (js.match(/new Function/g) || []).length;
js = js.replace(/new Function\((["'])return this\1\)\(\)/g, 'window');
js = js.replace(/new Function\((["'])return this\1\)/g, '(function(){return window})');

// Phaser 的 XHRLoader 被 Scene 的 Loader 插件带进来了，摇不掉（12 处已经摇到 1 处）。
// 我们从不走 Phaser 的加载器——图片用 <img> 载入后加进纹理，音频用 <audio>——
// 所以把这处构造换成会报错的桩：小红书扫描看不到这个词，
// 而万一以后有人写了 this.load.image()，会当场炸出来，不会悄悄坏掉。
// Phaser 4.3.0 的 bug：批次里一个纹理都没有（纯图形）时，finalizeTextureCount 拿到 0，
// 生成 `#define TEXTURE_COUNT 0`，编译出 `uniform sampler2D uMainSampler[0]`，
// GLSL 不允许零长度数组，着色器编译失败，帧循环当场死掉，画面冻住。
// 夹到至少 1：纯图形批次本来就用不到那个采样器，多声明一个无害。
// 升级 Phaser 后如果这里打不上补丁，构建会直接失败，不会悄悄带着 bug 发出去。
const texFix = js.replace(
  /finalizeTextureCount:function\((\w+)\)\{/,
  (m, arg) => `finalizeTextureCount:function(${arg}){${arg}=${arg}||1;`
);
if (texFix === js) {
  console.error('没能给 finalizeTextureCount 打上补丁——Phaser 可能升级了，去看 docs/XHS-PITFALLS.md');
  process.exit(1);
}
js = texFix;

const xhrBefore = (js.match(/new XMLHttpRequest/g) || []).length;
js = js.replace(/new XMLHttpRequest/g,
  '(function(){throw new Error("不要用 Phaser 的加载器：小红书容器禁 XHR，图片走 <img>，音频走 <audio>")})()');
writeFileSync(`${OUT}/game.js`, js);
copyFileSync('index.html', `${OUT}/index.html`);
copyFileSync('scripts/smoke.js', `${OUT}/smoke.js`);   // 自测驱动，不打进 game.js

// 素材整个拷过去。缺哪张游戏会自动退回代码画的图形，所以这里不检查完整性。
let assetKB = 0;
if (existsSync('assets')) {
  mkdirSync(`${OUT}/assets`, { recursive: true });
  for (const f of readdirSync('assets')) {
    if (f.startsWith('.')) continue;
    copyFileSync(`assets/${f}`, `${OUT}/assets/${f}`);
    assetKB += statSync(`assets/${f}`).size / 1024;
  }
  console.log(`素材 ${readdirSync('assets').filter((f) => !f.startsWith('.')).length} 个，共 ${Math.round(assetKB)} KB`);
}

const hits = (re) => (js.match(re) || []).length;
const report = {
  'new Function': hits(/new Function/g),
  'eval(': hits(/\beval\(/g),
  WebAssembly: hits(/WebAssembly/g),
  XMLHttpRequest: hits(/XMLHttpRequest/g),
  'fetch(': hits(/\bfetch\(/g),
  '代码 KB': Math.round(js.length / 1024),
  '素材 KB': Math.round(assetKB),
  '合计 KB': Math.round(js.length / 1024 + assetKB)
};
console.log(`替换了 ${before - report['new Function']} 处 new Function、${xhrBefore} 处 XMLHttpRequest`);
console.table(report);
if (report['new Function'] || report['eval('] || report.WebAssembly || report.XMLHttpRequest) {
  console.error('产物里还有被禁的调用，不能发布');
  process.exit(1);
}
