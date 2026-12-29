# 再拧一颗就下班

竖屏中文网页小游戏。你是风扇厂流水线上的新人，在「干得太差公司倒闭」和
「干得太好公司换机器」之间攒钱给自己找条出路。目标平台是小红书小工具。

全厂最大的笑话：生产风扇的车间，热得没有风扇。

```bash
npm install
npm run serve     # 起本地服务，浏览器里玩
```

## 接手前先读这四份

顺序别换，后面的依赖前面的：

| 文档 | 管什么 | 什么时候必须看 |
| --- | --- | --- |
| [CLAUDE.md](CLAUDE.md) | 项目规范、分层、三条最容易踩的 | **动任何代码之前** |
| [docs/GAMEPLAY.md](docs/GAMEPLAY.md) | 玩法、一天的流程、22 个结局 | 改玩法之前 |
| [docs/DEV.md](docs/DEV.md) | 技术约束、数值、踩过的工程坑 | 改代码或改数值之前 |
| [docs/COPY.md](docs/COPY.md) | 全部台词 | **写任何一句台词之前** |

补充的两份：[docs/ASSETS.md](docs/ASSETS.md)（素材规格和生成流程）、
[docs/XHS-PITFALLS.md](docs/XHS-PITFALLS.md)（小红书平台限制）。
[CHANGELOG.md](CHANGELOG.md) 记的是每一轮改了什么、**以及为什么**——
很多决定的理由只写在那儿。

## 三条铁律

1. **台词一个字都不要自己写。** 全部从 `docs/COPY.md` 原样搬进 `src/data/`。
   要加台词先改 COPY.md。
2. **数值只写在 `src/config.js`。** 改完必须重跑 `npm run simulate`。
3. **`COPY.md` 的台词把几个数钉死了**：住宿费 3 块、盖饭 8 块、罚款 2 块、
   中介费 50 块。涨成本之前先想清楚哪句话会跟着垮。

## 命令

```bash
npm test            # rules/ 的单元测试（纯函数，不碰画面）
npm run simulate    # 跑 500 局，验数值。改了 config.js 就必须跑
npm run build       # 构建 + 扫产物里有没有平台禁用的调用
npm run serve       # 本地试玩
node scripts/check.mjs   # 静态自查：素材 / 台词 key / 导入 / 文件长度
```

浏览器里还有一层自查（先 `await import('./smoke.js')`）：

```js
T.auditAll()    // 每屏用了几张贴图、有没有背景图
T.motion(240)   // 抓「只平移没动画」和「朝向跟走向反了」
T.offscreen()   // 抓画到屏幕外面的文字和气泡
T.day()         // 跑完一整天
```

**改完画面就跑这三条。** 它们存在的原因是：这类毛病不报错、测试不红、
构建也过——组长倒着走了好几天才被人发现。

## 踩过的坑，按「在哪儿会咬到你」分

| 你要做什么 | 先读 |
| --- | --- |
| 升级 Phaser / 动构建 | DEV.md「构建时给 Phaser 打的三处补丁」——不打上游戏会整个冻住 |
| 加一屏、加文字 | DEV.md「中文换行」「容器按钮的命中区」 |
| 拆文件、搬代码 | DEV.md「自查」——漏导入时 `node --check` 和构建都不报，只有运行到那行才炸 |
| 生成/处理素材 | ASSETS.md 全文，尤其「立绘按身高摆」和「工服颜色」 |
| 做动画 | ASSETS.md「动起来：逐帧图」——GIF 和视频在引擎里用不了 |
| 调数值 | DEV.md「被人盯着」——模拟器里连续性的事件不能按每件独立抽样 |
| 发布到小红书 | XHS-PITFALLS.md 全文 |

本地仓库还设了两项 git 配置（带素材的包推不上去时会报 HTTP 400）：

```bash
git config http.postBuffer 524288000
git config http.version HTTP/1.1
```

## 现在到哪了

一局能从第 1 天打到结局，画面、动画、音效、数值都在。

**没做的是真人试玩验收**：找 3 个人玩，不解释规则，至少 2 个主动再来一局。
这条写在 GAMEPLAY.md 里，一直没做——所有「好不好玩」的结论目前都只是推断。
