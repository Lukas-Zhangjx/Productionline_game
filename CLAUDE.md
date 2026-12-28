# 再拧一颗就下班 —— 项目规范

竖屏网页小游戏。动手前先读 `docs/GAMEPLAY.md`、`docs/DEV.md`、`docs/COPY.md`。

**文档冲突时：数值以 DEV.md 为准，文字以 COPY.md 为准，其余以 GAMEPLAY.md 为准。**

## 三条最容易踩的

1. **台词一个字都不要自己写。** 全部从 `docs/COPY.md` 原样搬进 `src/data/`。
   不改写、不新增、不"顺手润色"。要加台词先改 COPY.md，并按它开头那节的写法规则来。
2. **数值只写在 `src/config.js`。** 场景和工位里不出现魔法数字。
   改完必须重跑 `npm run simulate`，结果和 DEV.md 那张表对一下。
3. **`COPY.md` 的台词把这几个数钉死了，改它们等于改文案**：
   住宿费 3 块、盖饭 8 块、罚款 2 块、中介费 50 块。涨成本之前先想清楚哪句话会跟着垮。

## 分层

- `src/rules/` —— 纯计算：进状态出状态，不碰画面、存档和时间，也不 import Phaser
- `src/data/` —— 只放台词和结局文字
- `src/config.js` —— 只放数值
- `src/platform.js` —— 存档、声音、分享、安全区。**平台接口只在这里调用**
- `src/scenes/`、`src/stations/`、`src/ui/` —— 画面和触摸

四个工位实现同一个接口：`start(ctx)`、`update(dt)`、`stop()`，结果只通过 `onResult({ ok, x, y })` 上报。

函数不超过 40 行，文件不超过 300 行，超出就拆。
反复出现的零件、气泡、碎屑用对象池，不在 `update` 里新建。

## 钱

内部一律用整数，**1 个内部单位 = 1/8 元**。配置里用 `yuan()` 包一层，所以 `config.js` 里读到的仍然是元。显示时用 `toYuan()`。

不要在别处再写一层换算，也不要把元和内部单位混着传。

## 小红书的限制从第一天就遵守

不联网、禁 `fetch` / `XMLHttpRequest` / `eval` / `new Function` / WebAssembly、禁内联脚本、语法兼容 ES2017、只有一个 `.html` 入口。细则和 Phaser 4.3.0 的实测结果见 `docs/DEV.md`，踩过的坑记在 `docs/XHS-PITFALLS.md`。

**构建走 ESM 入口（`phaser.esm.js`）+ 能 tree-shake 的打包器**，不要直接 `<script>` 引 min 版。理由见 DEV.md：Phaser 的 Loader 里有 12 处 `XMLHttpRequest`，不摇掉可能过不了上传扫描。

## 构建时给 Phaser 打的三处补丁

都在 `scripts/build.mjs`，**升级 Phaser 后打不上会让构建直接失败**，别绕过去：

1. `new Function("return this")` → `window`（小红书禁 `new Function`）
2. `new XMLHttpRequest` → 会抛错的桩（小红书禁 XHR；换成抛错而不是空函数，是为了万一有人写了 `this.load.image()` 会当场炸，不会悄悄坏掉）
3. `finalizeTextureCount(count)` 夹到至少 1 —— Phaser 4.3.0 的 bug，纯图形批次会生成 `sampler2D uMainSampler[0]`，着色器编译失败会让帧循环死掉、游戏冻住

## 命令

```bash
npm test            # rules/ 的单元测试
npm run simulate    # 跑 500 局，看数值配得对不对
npm run build       # 构建 + 扫产物里有没有被禁的调用
npm run serve       # 起本地服务，在浏览器里试玩
```

自测：起 `npm run serve`，页面控制台里 `await import('./smoke.js')`，然后用 `T.startRun()` / `T.step(1.0)` / `T.tapText('盖饭')` 走流程。它会接管帧循环，因为后台标签页的 `requestAnimationFrame` 是冻结的。

## 提交

每个功能一个分支，测完合回 `main`。提交信息用 `feat(station): ...` 这种格式，**正文写为什么，不只写改了什么**。
