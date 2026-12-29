// 自测驱动。不打进 game.js，构建时单独拷到 dist/。
// 在页面里 import('./smoke.js') 之后用 window.T。
//
// 为什么要手动推帧：标签页/面板不可见时浏览器会把 requestAnimationFrame 节流到
// 约 1 帧每秒（document.hidden 为 true 时），scene.time.delayedCall(500) 要等 33 秒才触发，
// 靠 setTimeout 等场景切换只会等到超时。接管帧循环后，自测也不依赖墙上时间，
// 一整天几秒钟就能跑完。
//
// 反过来说：这个驱动下截图可能截到渲染中间的一帧（画面缺东西），那是推帧的产物不是 bug。
// 要看真实画面，让页面可见、别加载这个文件。
const g = globalThis.__game;
const c = g.canvas;
const W = 780, H = 1380;
const CONF = { w: W, h: H };

const pos = (x, y) => {
  const r = c.getBoundingClientRect();
  return { clientX: r.left + (x / W) * r.width, clientY: r.top + (y / H) * r.height };
};
const fire = (type, x, y, buttons) =>
  c.dispatchEvent(new MouseEvent(type, { ...pos(x, y), bubbles: true, button: 0, buttons }));

g.loop.raf.stop();
let clock = g.loop.time;

export const T = {
  move: (x, y) => fire('mousemove', x, y, 0),
  down: (x, y) => { fire('mousemove', x, y, 0); fire('mousedown', x, y, 1); },
  up: (x, y) => fire('mouseup', x, y, 0),
  tap(x, y) { this.down(x, y); this.up(x, y); },
  drag(x1, y1, x2, y2, steps = 6) {
    this.down(x1, y1);
    for (let i = 1; i <= steps; i++) fire('mousemove', x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps, 1);
    this.up(x2, y2);
  },

  tick(frames = 1, dtMs = 16.666) {
    for (let i = 0; i < frames; i++) { clock += dtMs; g.loop.step(clock); }
    return this.scene();
  },
  sec(s) { return this.tick(Math.round(s * 60)); },

  /**
   * 快进：推帧时把渲染关掉。
   * 一整天要推六万帧，每帧都渲染的话一次 eval 根本跑不完（超时）。
   * 游戏逻辑全部按 dt 走，不渲染不影响结果；要看画面时再 tick 几帧就回来了。
   */
  fast(fn) {
    const r = g.renderer;
    const real = r.render;
    r.render = () => {};
    try { return fn(); } finally { r.render = real; }
  },

  scene: () => g.scene.scenes.filter((s) => s.sys.settings.status === 5).map((s) => s.scene.key),
  cur: () => g.scene.scenes.find((s) => s.sys.settings.status === 5),
  run: () => g.registry.get('run'),
  led: () => T.cur()?.led || g.registry.get('led'),

  /** 读出当前场景里所有文字，用来断言画面上写了什么 */
  texts() {
    const out = [];
    const walk = (o) => {
      if (!o) return;
      if (typeof o.text === 'string') out.push(o.text);
      (o.list || []).forEach(walk);
    };
    T.cur()?.children.list.forEach(walk);
    return out;
  },

  /**
   * 按文字找按钮并点它。只认可点击的对象——
   * 不然「睡觉还是加班？」这种说明文字会抢在真按钮前面被匹配到。
   */
  tapText(frag) {
    const hit = [];
    const walk = (o, parent) => {
      if (!o) return;
      if (typeof o.text === 'string' && o.text.includes(frag) && (parent || o).input) hit.push(parent || o);
      (o.list || []).forEach((k) => walk(k, o));
    };
    T.cur()?.children.list.forEach((o) => walk(o, null));
    if (!hit.length) throw new Error(`画面上没有可点的「${frag}」：${JSON.stringify(T.texts())}`);
    const b = hit[0];
    if (b.input.enabled === false) throw new Error(`「${frag}」按钮是灰的，点不了`);
    T.tap(b.x, b.y);
    return true;
  },

  /**
   * 把当前工位玩完。accuracy 是「想做对的比例」。
   *
   * 注意：**它不等于实际良率**。三排传送带之后，这个驱动一帧只点一个，
   * 另外两排的次品会直接溜走，溜走算漏，所以 accuracy=0.95 实测只有五成左右，
   * 一整天下来足够把公司扣穿、触发破产结局。
   *
   * 那是判定正确，不是 bug——但别拿它验数值。**数值一律以 npm run simulate 为准**，
   * 那边是纯规则层的蒙特卡洛，不受点击手速影响。这里只用来验流程跑不跑得通。
   */
  auto(maxFrames = 5000, accuracy = 1) {
    const want = () => Math.random() < accuracy;
    const from = T.scene()[0];
    let n = 0;
    while (n < maxFrames) {
      const sc = T.cur();
      if (!sc || T.scene()[0] !== from) break;
      const st = sc.station;
      if (!st || st.finished) { T.tick(1); n += 1; continue; }

      if (st.key === 'pick') {
        const bad = st.items.find((i) => !i.dead && i.bad && i.x > 90 && i.x < 700);
        const good = st.items.find((i) => !i.dead && !i.bad && i.x > 90 && i.x < 700);
        const it = want() ? bad : (good || bad);
        if (it) T.tap(it.x, it.y);
        T.tick(1); n += 1;
      } else if (st.key === 'screw') {
        // 一帧只做一个动作。之前在内层 while 里反复按下、还用上一帧的进度判松手，
        // 结果把 95% 的目标准确率打成了 72%，经济数值全量歪。
        if (st.cur) {
          if (st.progress === 0) { st._wantOk = want(); T.down(390, 820); }
          else if (st.progress > (st._wantOk ? 0.85 : 1.15)) T.up(390, 820);
        }
        T.tick(1); n += 1;
      } else if (st.key === 'label') {
        if (st.cur) {
          const it = st.cur;
          if (it.flipped) T.tap(it.tag.x, it.tag.y);
          else T.drag(it.tag.x, it.tag.y, it.x + (want() ? 0 : 95), it.y, 3);
        }
        T.tick(1); n += 1;
      } else if (st.key === 'dust') {
        const it = st.items.find((i) => !i.dead);
        if (it) T.tap(it.x, it.y);
        T.tick(1); n += 1;
      } else { T.tick(1); n += 1; }
    }
    return n;
  },

  /** 把一个半天的三个工位全做完 */
  autoHalf(accuracy = 1) {
    for (let i = 0; i < 4 && T.scene()[0] === 'Shift'; i++) { T.auto(6000, accuracy); T.tick(150); }
    return T.scene();
  },

  money: (n) => n / 8,

  /**
   * 跑完一整天，返回每一步的断言材料。
   * opts: { lunch, accuracy, night }  night = 'overtime' | 'sleep'
   * 分段跑：整天一次推完要 60 秒以上，会把 eval 卡超时。
   */
  startRun() {
    T.tapText('开工'); T.tick(5);
    for (let i = 0; i < 3; i++) { T.tap(390, 1000); T.tick(4); }
    T.sec(1);
    return T.scene();
  },

  step(accuracy = 1) {            // 把当前这个工位做完
    T.fast(() => { T.auto(6000, accuracy); T.tick(150); });
    T.tick(2);
    return { scene: T.scene(), station: T.cur()?.station?.key, led: T.snap() };
  },

  /** 一天：三工位 -> 午饭 -> 三工位 -> 工资条 -> 晚上 -> 结算。返回落到哪个场景。 */
  /**
   * 新手指引挡在工位前面，按它自己的「开始」过去。
   *
   * 别用坐标瞎点：指引是后加的，按钮位置会变，点空了自测就在这儿空转，
   * 看上去像「一整天 0 个操作」，很难查。按文字点，位置怎么挪都不怕。
   */
  skipGuide() {
    for (let i = 0; i < 4 && T.scene()[0] === 'Guide'; i++) {
      try { T.tapText('开始'); } catch { T.tap(390, T.cur().sys.game.config.height - 120); }
      T.tick(40);
    }
    return T.scene()[0];
  },

  day({ accuracy = 1, lunch = '盖饭', night = '睡觉', dinner = '馒头' } = {}) {
    return T.fast(() => {
      T.skipGuide();
      for (let i = 0; i < 5 && (T.scene()[0] === 'Shift' || T.scene()[0] === 'Guide'); i++) {
        T.skipGuide(); T.auto(6000, accuracy); T.tick(120);
      }
      if (T.scene()[0] === 'Lunch') { T.tapText(lunch); T.tick(8); T.tapText('回车间'); T.tick(12); }
      for (let i = 0; i < 5 && (T.scene()[0] === 'Shift' || T.scene()[0] === 'Guide'); i++) {
        T.skipGuide(); T.auto(6000, accuracy); T.tick(120);
      }
      if (T.scene()[0] === 'Payslip') { T.tapText('明天继续'); T.tick(12); }
      if (T.scene()[0] === 'Night') {
        if (night === '加班') { T.tapText('加班 30'); T.tick(20); T.auto(4000, accuracy); T.tick(120); }
        // 选睡觉之后组长要先说一句（1.5 秒）才切场景，等够了再点下一个
        else { T.tapText('睡觉'); T.tick(110); T.tapText(dinner); T.tick(10); T.tapText('睡觉'); T.tick(24); }
      }
      return T.scene()[0];
    });
  },

  /** 一路打到结局，返回每天落到哪。名字别叫 run——那个是读状态的。 */
  playToEnd(opts = {}, maxDays = 12) {
    const log = [];
    for (let d = 0; d < maxDays; d++) {
      const at = T.day(opts);
      log.push(`第${T.run().day}天 -> ${at}`);
      if (at === 'Ending') break;
      if (at !== 'DayEnd') break;
      if (T.nextDay() === 'Ending') { log.push('-> Ending'); break; }
    }
    return log;
  },

  /** 从结算页走到下一天（可能经过新机器进厂） */
  nextDay() {
    if (T.scene()[0] !== 'DayEnd') return T.scene()[0];
    return T.fast(() => {
      const btn = T.texts().find((t) => /看结果|车间好像|^第 \d+ 天$/.test(t));
      if (!btn) return T.scene()[0];
      T.tapText(btn); T.tick(20);
      if (T.scene()[0] === 'Upgrade') T.sec(4);
      return T.scene()[0];
    });
  },

  /**
   * 画面自检：这一屏是贴图撑起来的，还是一堆代码画的色块？
   *
   * 为什么要有：人物换成立绘之后，背景还是第一期的矩形，两套东西摆一起
   * 特别廉价——而这种事不会报错、测试也不会红，只能靠人一屏屏看。
   * 看漏了就等着被骂「太简陋」。所以把它变成能跑的检查。
   *
   * 判定「有背景」：存在一张铺满至少 60% 画面的贴图。
   */
  audit() {
    const sc = T.cur();
    if (!sc) return null;
    const W = CONF.w, H = CONF.h;
    const imgs = [], gfx = [];
    const walk = (o) => {
      if (!o) return;
      const t = o.type;
      if (t === 'Image' || t === 'Sprite') imgs.push(o);
      else if (t === 'Graphics') gfx.push(o);
      (o.list || []).forEach(walk);
    };
    sc.children.list.forEach(walk);
    const covers = imgs.filter((i) => {
      const b = i.getBounds ? i.getBounds() : null;
      return b && b.width * b.height > W * H * 0.6;
    });
    return {
      scene: sc.scene.key,
      贴图: imgs.length,
      代码图形: gfx.length,
      有背景图: covers.length > 0,
      用到的贴图: [...new Set(imgs.map((i) => i.texture && i.texture.key))].filter(Boolean)
    };
  },

  /**
   * 出界检查：有没有东西画到屏幕外面去了。
   *
   * 文字和气泡最容易中招——气泡贴着人走，人走到边上气泡就被切掉半句话。
   * 这种事截图不一定拍得到（人得正好站在那个位置），所以要能主动查。
   */
  offscreen() {
    const W = CONF.w, H = CONF.h, out = [];
    const walk = (o) => {
      if (!o) return;
      if (o.visible && o.getBounds && (typeof o.text === 'string' || o.type === 'Container')) {
        const b = o.getBounds();
        if (b.width > 2 && b.height > 2 && (b.x < -2 || b.right > W + 2 || b.y < -2 || b.bottom > H + 2)) {
          const what = typeof o.text === 'string' ? `「${o.text.slice(0, 12)}」` : o.type;
          if (typeof o.text === 'string' || (o.list || []).some((k) => typeof k.text === 'string')) {
            out.push(`出界: ${what} 左${Math.round(b.x)} 右${Math.round(b.right)}`);
          }
        }
      }
      (o.list || []).forEach(walk);
    };
    T.cur().children.list.forEach(walk);
    return [...new Set(out)];
  },

  /**
   * 动态自检：抓「会动但没动画」和「朝向跟走向反了」这两类。
   *
   * 为什么要专门查这两样：它们不报错、测试不红、截图也看不出来——
   * 组长倒着走了好几天才被人发现。所以采两帧位置，自己比。
   *
   * 用法：T.motion(120) 先让画面自己跑 120 帧，再看结果。
   */
  motion(frames = 120) {
    const seen = new Map();
    const sample = () => {
      const walk = (o) => {
        if (!o) return;
        if (o.type === 'Container' || o.type === 'Sprite' || o.type === 'Image') {
          if (o.visible) {
            const r = seen.get(o) || { xs: [], anim: false, face: 1 };
            r.xs.push(o.x);
            r.anim = r.anim || !!(o.anims && o.anims.isPlaying);
            const sp = (o.list || []).find((k) => k.anims && k.anims.isPlaying);
            r.anim = r.anim || !!sp;
            // 朝向是「容器的 scaleX 符号」乘「这张图有没有被 flipX」。
            // 只看 scaleX 会漏：同事走近时缩放一直在变，朝向是用 flipX 做的。
            const shown = sp || (o.list || []).find((k) => k.visible && k.flipX !== undefined);
            r.face = (o.scaleX < 0 ? -1 : 1) * (shown && shown.flipX ? -1 : 1);
            r.label = o.texKey || (o.texture && o.texture.key) ||
              ((o.list || []).map((k) => k.texture && k.texture.key).filter(Boolean)[0]) || o.type;
            seen.set(o, r);
          }
        }
        (o.list || []).forEach(walk);
      };
      T.cur().children.list.forEach(walk);
    };
    for (let i = 0; i < frames; i++) { T.tick(1); if (i % 2 === 0) sample(); }

    // 只看人。零件在传送带上平移是对的——它本来就是个硬东西，不该有走路动作。
    const PEOPLE = /^(foreman|exec|agent|boy|mate_)/;
    const out = [];
    seen.forEach((r) => {
      if (!PEOPLE.test(String(r.label))) return;
      const move = Math.max(...r.xs) - Math.min(...r.xs);
      if (move < 24) return;                       // 基本没动的不算
      const dir = r.xs[r.xs.length - 1] - r.xs[0];
      if (!r.anim) out.push(`只平移没动画: ${r.label}（走了 ${Math.round(move)} 像素）`);
      else if (dir > 0 && r.face < 0) out.push(`倒着走: ${r.label} 往右走却朝左`);
      else if (dir < 0 && r.face > 0) out.push(`倒着走: ${r.label} 往左走却朝右`);
    });
    return out.length ? out : ['没发现只平移或者倒着走的'];
  },

  /** 把能到的每一屏走一遍，各自自检一次。简陋的屏会被列出来。 */
  auditAll() {
    const out = [];
    const log = () => { const a = T.audit(); if (a && !out.some((x) => x.scene === a.scene)) out.push(a); };
    log();
    T.tapText('称号墙'); T.tick(30); log(); T.tapText('返回'); T.tick(30);
    T.tapText('设置'); T.tick(30); log(); T.tapText('返回'); T.tick(30);
    T.tapText('开始游戏'); T.tick(40); log();                     // Intro
    T.fast(() => {
      for (let i = 0; i < 60 && T.scene()[0] !== 'Payslip'; i++) {
        const k = T.scene()[0];
        log();
        if (k === 'Shift') { T.auto(6000, 1); T.tick(150); }
        else if (k === 'Lunch') { T.tapText('馒头'); T.tick(10); T.tapText('回车间'); T.tick(14); }
        else { T.tap(390, 1180); T.tick(30); }
      }
      log();
      T.tapText('明天继续'); T.tick(20); log();                   // Night
      T.tapText('睡觉'); T.tick(14); log();                       // Lunch(晚饭)
      T.tapText('馒头'); T.tick(10); T.tapText('睡觉'); T.tick(24);
      log();                                                      // DayEnd
    });
    return { 每屏: out, 还没有背景图的: out.filter((a) => !a.有背景图).map((a) => a.scene) };
  },

  snap() {
    const l = T.led();
    if (!l) return null;
    return {
      ok: l.ok, bad: l.bad, 良率: l.ok + l.bad ? Math.round(l.ok / (l.ok + l.bad) * 100) : 0,
      公司: l.companyDelta / 8, 你: l.meDelta / 8, 奖金: l.bonuses / 8, 罚款: l.fines / 8,
      免扣剩: l.freeBadLeft
    };
  }
};

globalThis.T = T;
