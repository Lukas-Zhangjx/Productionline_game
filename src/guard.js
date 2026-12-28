// 兜底：把真实原因显示出来，别让玩家只看到一个卡住的画面。
//
// 为什么需要：Phaser 的帧循环是在回调跑完之后才排下一帧的，
// 回调里一抛异常，循环就再也排不上，游戏整个冻住，控制台之外什么都看不见。
// 真机和小红书容器里没有控制台，所以必须把原因画到屏幕上。
//
// 已知会触发的一种：Phaser 4.3.0 的着色器按批次里的纹理数生成，
// 纯图形批次会算出 TEXTURE_COUNT 0，编译出 `sampler2D uMainSampler[0]`，
// GLSL 不允许零长度数组。详见 docs/XHS-PITFALLS.md。

let shown = false;

function overlay(title, detail) {
  if (shown) return;
  shown = true;
  const d = document.createElement('div');
  d.setAttribute('style', [
    'position:fixed', 'inset:0', 'z-index:9999',
    'background:rgba(43,38,34,.94)', 'color:#f2ece1',
    'font:14px/1.6 system-ui,sans-serif', 'padding:24px',
    'overflow:auto', 'white-space:pre-wrap', 'word-break:break-all'
  ].join(';'));
  d.textContent = `${title}\n\n${detail}\n\n把这段原样发给开发，别只说「卡住了」。`;
  document.body.appendChild(d);
}

const describe = (e) => {
  const msg = e?.message || String(e);
  if (/Fragment Shader|Vertex Shader|array size/i.test(msg)) {
    return `渲染器着色器编译失败（Phaser 4.3.0 已知问题）\n${msg}`;
  }
  return `${msg}\n${(e?.stack || '').split('\n').slice(0, 6).join('\n')}`;
};

/** 包住帧循环：出错时保住循环，并把原因显示出来。 */
export function guard(game) {
  const inner = game.loop.callback;
  let failures = 0;
  game.loop.callback = function (time, delta) {
    try {
      inner.call(this, time, delta);
    } catch (e) {
      failures += 1;
      console.error('[帧循环出错 第 %d 次]', failures, e);
      // 连着错 30 帧说明不是偶发，这一帧跳过也救不回来了，报给玩家
      if (failures >= 30) overlay('游戏出错了', describe(e));
    }
  };

  globalThis.addEventListener?.('error', (ev) => {
    overlay('游戏出错了', describe(ev.error || ev.message));
  });
  globalThis.addEventListener?.('unhandledrejection', (ev) => {
    overlay('游戏出错了', describe(ev.reason));
  });
}
