# 踩坑记录

边做边记。每条写清楚：**现象 → 真实原因 → 怎么绕过**。不要只写结论。

小红书部分的依据：[小工具开发文档](https://miniapp-sandbox.xiaohongshu.com/minitool/doc)

---

## Phaser 4.3.0：纯图形批次会生成非法着色器，游戏直接冻死

**现象**：玩着玩着画面卡住，控制台一行 `Fragment Shader failed: ERROR: 0:14: '' : array size must be greater than zero`，之后每一帧都报同一句。不是必现，玩个两三分钟才撞上一次。

**真实原因**：Phaser 的着色器按**当前批次里有几个纹理**生成。`BatchHandlerQuad.finalizeTextureCount(count)` 对 `count === 0` 没有兜底，于是生成了

```glsl
#define TEXTURE_COUNT 0
uniform sampler2D uMainSampler[TEXTURE_COUNT];   // 零长度数组，GLSL 不允许
```

一个批次里一个纹理都没有的情况，就是连着画一串纯 Graphics（我们这游戏到处都是）。

**为什么会冻死而不只是花屏**：Phaser 的帧循环是在回调跑完之后才排下一帧的。编译失败抛出来的异常把回调打断，下一帧就再也排不上，整个游戏停在那儿。真机和小红书容器里没有控制台，玩家只看到画面不动。

**怎么绕过**：构建时把入参夹到至少 1。纯图形批次本来就用不到那个采样器，多声明一个无害。

```js
// scripts/build.mjs
js.replace(/finalizeTextureCount:function\((\w+)\)\{/,
  (m, arg) => `finalizeTextureCount:function(${arg}){${arg}=${arg}||1;`);
```

**升级 Phaser 后这个补丁打不上，构建会直接失败**，不会悄悄带着 bug 发出去。到时候先确认新版本修没修（去看 `finalizeTextureCount`），修了就把补丁和这一节一起删掉。

另外 `src/guard.js` 包住了帧循环：真出错时循环不死，连错 30 帧就把真实原因画到屏幕上，让试玩的人能把原话发回来，而不是只说「卡住了」。

---

## Phaser 4.3.0：ESM 入口能把 Loader 里的 XMLHttpRequest 摇掉 12 处中的 11 处

`npm pack phaser@4.3.0` 解开扫过（2026-12-28）：

| 项目 | 未打包的 dist | 我们的产物 |
| --- | --- | --- |
| `new Function` | 1 处（`new Function("return this")`） | 0（构建时换成 `window`） |
| `eval(` | 2 处，**全在注释里**，min 版 0 处 | 0 |
| `WebAssembly` | 0 处 | 0 |
| `XMLHttpRequest` | **12 处**（Phaser 自己的 Loader） | 0 |
| 体积 | `phaser.min.js` 1.49 MB | 1.58 MB（含游戏代码） |

我们从不走 Phaser 的加载器——图片用 `<img>` 载入后加进纹理，音频用 `<audio>`。但那些代码本来还在包里，**如果小红书的上传检查是对产物做正则扫描，没调用也会被扫出来**。

走 ESM 入口（`phaser.esm.js`）+ esbuild 的 tree-shaking，12 处摇到只剩 1 处；剩下那处被 Scene 的 Loader 插件带着，摇不掉，构建时换成了会报错的桩：

```js
js.replace(/new XMLHttpRequest/g,
  '(function(){throw new Error("不要用 Phaser 的加载器：小红书容器禁 XHR")})()');
```

换成会抛错的桩而不是空函数，是为了**万一以后有人写了 `this.load.image()`，会当场炸出来**，不会悄悄坏掉。

所以构建脚本从第一天就不能图省事直接 `<script>` 引 min 版——那样 12 处全在，到第 4 期再想摇掉，入口形态已经定死，改不动了。

**这条还没在真机上验证过**，不知道他们的扫描到底是静态正则还是运行时拦截。第 4 期第一次上传时把结果补在这里。

---

## Phaser 复用场景实例，`create()` 里不重置的属性会活过重启

**现象**：重开一局之后，第一句开场台词不说了。

**真实原因**：`scene.start()` 不会新建场景对象，`create()` 在同一个实例上再跑一遍。我在 `say()` 里用 `this.lastLineT` 记上一句台词的时间做 8 秒冷却，这个值活过了重启——上一局最后一句话的时间戳还在，新一局开头那句就被冷却规则压掉了。

同一个坑更危险的版本：对象池 `this.flecks` 不重置的话，池子里装的是上一局**已经被销毁**的对象，复用就炸。

**怎么绕过**：凡是挂在场景实例上的状态，一律在 `create()` 里显式重置，别靠字段初始值或 `||=`。

---

## 「忍住不点」也是在干活，别让偷懒判定罚错人

**现象**：拣次品工位一个错都没做，工资条上却有 2 块罚款。

**真实原因**：规则是「停手 5 秒算一次偷懒」，我用「上一次上报结果到现在」来计时。但拣次品里**放过好扇叶是正确操作，不产生上报**。48 片里 24 片是好的，随机排下来连着来六片好的很常见，6 × 0.9 = 5.4 秒，玩家什么都没做错就挨罚。

**怎么绕过**：好扇叶自己过去的时候也把计时清零。偷懒计时量的是「该动手时没动手」，不是「有没有产生分数」。
