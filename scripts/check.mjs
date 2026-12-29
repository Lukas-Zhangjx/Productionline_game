// 静态自查：素材、台词、数值这三样最容易对不上，而且对不上也不报错。
//
// 为什么要有：缺一张图游戏会悄悄退回代码画的图形，多一张图会白占包体，
// 台词写错 key 会弹不出来——这几类都不会让构建失败，只能主动查。
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(p, 'utf8');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);

const srcFiles = walk('src').filter((f) => f.endsWith('.js'));
const allSrc = srcFiles.map(read).join('\n');
const manifest = read('src/assets.js');
const onDisk = new Set(readdirSync('assets'));

const bad = [];
const note = (kind, msg) => bad.push(`${kind}  ${msg}`);

// 1. 清单里写了、assets/ 里没有
const entries = [...manifest.matchAll(/\{ key: '([^']+)', file: '([^']+)'([^}]*)\}/g)]
  .map((m) => ({ key: m[1], file: m[2], extra: m[3] }));
entries.forEach((e) => { if (!onDisk.has(e.file)) note('缺文件', `${e.key} -> assets/${e.file}`); });

// 2. assets/ 里有、清单里没写（白占包体）
const listed = new Set(entries.map((e) => e.file));
[...onDisk].forEach((f) => { if (!listed.has(f)) note('没登记', `assets/${f}`); });

// 3. 清单里写了、代码里从来没用过。
//    key 经常是拼出来的（'face_' + mood、'hand_' + name、'food_' + m.key），
//    所以除了整名匹配，还要认「前缀 + 拼接」这种写法，不然全是误报。
const body = allSrc.replace(manifest, '');
entries.forEach((e) => {
  const whole = new RegExp(`['"\`]${e.key}['"\`]`).test(body);
  // 拼前缀：'face_' + mood
  const prefix = e.key.includes('_')
    && new RegExp(`['"\`]${e.key.split('_')[0]}_['"\`]\\s*\\+`).test(body);
  // 拼后缀：key + '_walk'
  const suffix = /_[a-z]+$/.test(e.key)
    && new RegExp(`\\+\\s*['"\`]_${e.key.split('_').pop()}['"\`]`).test(body);
  if (!whole && !prefix && !suffix) note('没人用', e.key);
});

// 4. 逐帧图必须写 frameWidth/frameHeight，否则会被当整张图贴上去
entries.forEach((e) => {
  if (/_walk|_anim/.test(e.key) && !/frameWidth/.test(e.extra)) note('逐帧图没写帧宽', e.key);
});

// 5. 台词 key：data/lines.js 里的 on 值，场景里有没有真的触发
const lines = read('src/data/lines.js');
const keys = [...lines.matchAll(/on: '([^']+)'/g)].map((m) => m[1]);
[...new Set(keys)].forEach((k) => {
  if (!new RegExp(`['"\`]${k}['"\`]`).test(allSrc.replace(lines, ''))) note('台词没人触发', k);
});

// 6. 用了却没导入的共享符号。
//    拆文件时最容易漏这个：node --check 和构建都不报（它们不做作用域分析），
//    只有运行到那一行才炸。已经被咬过两次——flashAlarm 用的 C、say 用的 lines。
const SHARED = ['CONFIG', 'C', 'FONT', 'HEX', 'toYuan', 'showBubble', 'platform',
  'BOSS_LINES', 'EXEC_LINES', 'MATE_LINES', 'STATION_NAMES', 'cjkWrap', 'makeButton',
  'has', 'lines', 'econ', 'sp'];
const stripComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
srcFiles.forEach((f) => {
  const t = stripComments(read(f));
  const head = t.split('\n').filter((l) => l.startsWith('import ')).join('\n');
  SHARED.forEach((n) => {
    const used = new RegExp(`(?<![.\\w'"\`])${n}\\s*[.([]`).test(t.replace(head, ''));
    const imported = new RegExp(`\\b${n}\\b`).test(head);
    const declared = new RegExp(`(const|let|function|class)\\s+${n}\\b`).test(t)
      // 同名的函数参数也算声明过（rules/lines.js 的 pickLine(lines, ...) 就是）
      || new RegExp(`\\(([^)]*\\b${n}\\b[^)]*)\\)\\s*(=>|\\{)`).test(t);
    if (used && !imported && !declared) note('用了没导入', `${f} -> ${n}`);
  });
});

// 7. 文件行数：规范是 300
srcFiles.forEach((f) => {
  const n = read(f).split('\n').length;
  if (n > 300) note('文件过长', `${f} ${n} 行`);
});

console.log(bad.length ? bad.join('\n') : '静态自查：没发现问题');
console.log(`\n共 ${bad.length} 条`);
