# 素材清单

**当前进度：29 / 29 张就位**，每一屏都有背景图了。

之前人物全换成立绘、背景还是第一期的代码色块，两套东西摆一起特别廉价。
这种事不报错、测试也不红，只能一屏屏看——所以把它做成了能跑的检查，见下面那节。

**场景图只画「空场子」，不画人**：人物一律单独出图，构图和站位留给代码。
让 Gemini 画「带人物的一整格」会漂回半写实插画，和这套扁平矢量对不上。
缺的那些游戏会自动用代码画的图形顶上，所以可以一张一张补。


把文件按下面的名字放进 `assets/`，**丢进去就生效，不用改代码**。缺哪张就用代码画的图形顶上，游戏照常能玩，所以可以一张一张来，不用等齐。

规格里的尺寸是设计尺寸（整屏 780 × 1380）下的像素。**出图请按 2 倍出**（表里写 420×560 就出 840×1120），缩下去更干净。

## 统一画风

画风参考《沙威玛传奇》那类休闲手游：**大头身比例、扁平色块、粗黑描边、点点眼**。不要写实，不要渐变，不要赛璐璐高光。

粘给 Gemini 的风格前缀（每张图都带上）：

```
Flat 2D casual mobile game art, chibi proportions with oversized head,
bold uniform dark outline (6-8px at 2x), flat color fills with no gradients
and no cel-shading highlights, simple dot eyes, friendly readable silhouette.
Transparent background (PNG with alpha). No text, no watermark, no border.
Palette: deep industrial green #2e413a / #3c5349, concrete #6d6254,
hazard yellow #c9a227, warning orange-red #e4572e, warm highlight #f2b134,
skin #f0c9a0, cloth blue #4f7fa8, cardboard #b07f4a.
```

题材背景：中国南方一家便宜的风扇厂车间，夏天，闷热，讽刺喜剧基调。**不要出现任何文字。**

---

## 人物

| 文件名 | 尺寸 | 内容 | 追加提示词 |
| --- | --- | --- | --- |
| `foreman.png` | 420 × 560 | 组长：秃头戴一顶小帽，两撇细胡子，大肚子，芥末黄背带工装，脖子上挂哨子，两手叉腰。**轮廓要圆要宽**，远远一眼就认得出是他 | `A short fat bald factory foreman with a tiny cap perched on his head, thin curled mustache, huge round belly, mustard-yellow overalls, a whistle on a cord around his neck, both hands on his hips, flat 2D cartoon, thick outlines, standing front view, full body including feet` |
| `exec.png` | 300 × 420 | 西装领导：深蓝西装、红领带、公文包，身板又高又瘦。**轮廓要和组长相反**（组长圆胖矮，他瘦高），不用画凶，礼貌闭嘴微笑就行 | `A tall slim company executive in a navy business suit with a red tie, holding a briefcase, neat short hair, polite closed-mouth smile, flat 2D cartoon, thick outlines, standing front view, full body including shoes` |
| `mate_a.png` `mate_b.png` `mate_c.png` | 各 240 × 330 | 三个同事，统一的蓝色工衣：马尾女工拿记录板 / 白头发男工耳朵上夹铅笔 / 胖男工戴耳机。**一张图里排三个人再切开** | `Three factory workers standing side by side with clear gaps between them, all wearing the same blue work shirt: a woman with a ponytail holding a clipboard, a grey-haired man with a pencil behind his ear, a chubby man wearing headphones. Flat 2D cartoon, thick outlines, front view, full body, plain white background` |
| `boy.png` | 300 × 420 | 主角：瘦，浅蓝工服，拎帆布包，怯生生的闭嘴笑。**窄轮廓** | `A thin shy teenage boy worker in a light blue work shirt and dark trousers, short black hair, small closed-mouth smile, holding a canvas bag` |
| `agent.png` | 420 × 560 | 诚信哥：墨镜、大金链、花衬衫、一颗金牙、腋下夹皮包、竖大拇指。**要多可疑有多可疑，嘴上要多热情有多热情**。他不是厂里的人，所以不穿工服 | `A cheerful over-friendly job recruiter: big round head, dark sunglasses, slicked-back black hair, a thick gold chain necklace, a loud floral shirt with a big flower pattern, one gold tooth showing in a wide grin, a small leather pouch tucked under one arm, the other hand giving a thumbs up` |

三个同事是一张图切出来的，用：

```bash
python3 scripts/asset-split.py ~/Downloads/Gemini_xxx.png 240 330 mate_a mate_b mate_c
```

### 背景图

| 文件名 | 尺寸 | 用在哪 |
| --- | --- | --- |
| `workshop.png` | 780 × 1210 | 车间（上工、指引、加班、换机器、标题、称号墙、设置）|
| `canteen.png` | 780 × 900 | 食堂（午饭、晚饭）|
| `dorm.png` | 780 × 900 | 宿舍（工资条、睡觉、当天结算）|
| `scene_bus.png` | 660 × 420 | 开场漫画第 1 格：汽车站 |
| `scene_gate.png` | 660 × 420 | 开场漫画第 2、3 格：工厂大门；结局也用它 |
| `food_none/bun/rice/drink.png` | 各 150 × 150 | 食堂四个选项上的菜 |

背景走 `ui/sprite.js` 的 `backdrop(scene, key, dim)`：等比放大到盖满、居中裁、
深度 -100，上面压一层 `dim` 的暗色。**`dim` 是这屏的可读性预算，不是装饰**——
插画的亮度和对比都比纯色块高，白字直接压上去会糊。压暗之后小字还是看不清的，
用 `C.dimLt` 而不是 `C.dim`。

背景图不能走 `asset-prep.py`：那套会抠白底，而天空和瓷砖墙本来就浅，会被抠出窟窿。
背景用「盖满 + 居中裁 + 96 色量化」单独处理。

### 动起来：逐帧图，不是 GIF 也不是视频

**GIF 和视频在引擎里用不了。** Phaser 把 `<img>` 当纹理上传，GIF 只取第一帧；
视频没有透明通道，抠完背景一压缩就是一圈毛边。能用的是逐帧图：
一张图里横排几帧，引擎按帧播。

所以不要让 Gemini「Animate」出视频再抠帧，直接让它画**分解动作**：

> A walk cycle sprite sheet: the SAME character drawn 4 times in a horizontal row
> with clear wide white gaps between each pose … Draw him at exactly the same size
> and the same height in all four poses, feet on the same baseline.

```bash
python3 scripts/asset-sheet.py ~/Downloads/x.jpeg foreman_walk 4 280
```

它和 `asset-split.py` 的区别就是这个脚本存在的理由：split 切的是几个**不同**的
东西，每张各自裁到自己的轮廓；sheet 切的是**同一个人**的几帧，所有帧必须共用
一个取景框，而且**按脚底对齐**（走路时头会起伏，脚不会）——各裁各的，播起来人会乱抖。

两个实测的坑：

- 几个姿势会挨得很近，胳膊腿伸进邻格，**一列全透明的都找不到**。所以切不出来时
  退回「等分 + 在接缝附近挑最空的一列下刀」。
- 两腿之间那块白被腿和地面围死了，从画面边上漫不进去，会留下白块。
  `key_white(holes=True)` 把被围住的白也抠掉——**画脸时绝对不能开**，牙齿和眼白
  就是被围住的白。

清单里写上 `frameWidth` / `frameHeight` 就会走 `addSpriteSheet`，
用 `ui/sprite.js` 的 `walkSprite(scene, key, 身高)` 播。
组长站着用正面立绘、走起来切到侧面逐帧。

### 字体和配色

**字体是裁过的站酷快乐体**（SIL OFL，可商用），原文件在 `vendor/fonts/`。

完整中文字体 1.4 MB 起步，整包上限才 10 MB。但这个游戏的文字是固定的——
台词全在 `src/data/`，界面文案全是源码里的字符串——所以能精确地只留用到的字：

```bash
python3 scripts/font-subset.py     # 771 个字符，1.4 MB -> 72 KB
```

它把子集 base64 内嵌进 `index.html`。**不单独放文件**，是为了不出现「先用系统字
渲染一遍、字体到了再跳一次」——Phaser 的文字是画进纹理的，跳一次要全部重画。
`platform.fontReady()` 在开机时等字体就位（最多 2.5 秒，超时就先用兜底字）。

**配色别用奶油米。** 面板和按钮一律冷色：淡蓝白底 `C.panel`、粗白描边 `C.outline`、
深海军蓝底座 `C.sink`。米底 + 细棕描边是最常见的那套默认皮肤，一眼就看出没挑过，
而且这个游戏的墙是工业绿，暖米压上去是脏的。

按钮的画法是「底座 + 面色 + 粗白边」，按下去是**压进底座**不是整体缩小——
缩小看着像后退，下沉才像按钮。

压在背景图上的字一律带描边和投影（`FONT` 里的 `ON_ART`），不然再大也是糊的。

### 画面自检：别等人来说「太简陋」

```js
await import('./smoke.js'); T.auditAll()
```

逐屏统计用了几张贴图、几个代码画的图形、**有没有铺满的背景图**，
并把还没有背景图的屏单独列出来。第一次跑出来是 10 屏全无，一屏不落。

改完画面就跑一次，别靠人一屏屏看。

### 立绘按「身高」摆，不按画布尺寸摆

出图之后要跑一遍 `asset-trim.py` 把透明边裁掉：

```bash
python3 scripts/asset-trim.py foreman agent boy exec mate_a mate_b mate_c
```

不裁的话，人物在画布里占多少是随机的（实测 0.75 到 0.85 都有）：
代码里给的 `setDisplaySize` 是画布的尺寸不是人的尺寸，同样的数字出来一个大一个小，
而且脚离画布底边还有一截，人会浮在自己的影子上方。

裁完用 `ui/sprite.js` 的 `personSprite(scene, key, 身高)` 摆，宽度跟着原图比例走，
原点在脚底，谁都踩在同一条地平线上。现在的身高：组长 235、领导 278、同事 240、
诚信哥 290、主角 278。

**零件和手不能裁**：好叶片和坏叶片要保持同一个取景框，各裁各的会让次品缩放得
和良品不一样大；三张手势图同理，裁了就对不上位置。

### 工服统一深蓝 `#35628f`

主角、组长、三个同事穿的是同一套工服，颜色是 `src/ui/palette.js` 里的 `C.cloth`。
出图时一定要在提示词里写 **dark navy work uniform**，别让它自己挑：
工装就是深蓝或者灰，浅蓝那是衬衫，而且浅蓝压在工业绿的墙上发飘。
组长最早那版是土黄的，和工业绿顶在一起又脏又闷。

区分人物靠体型、头发和手里的东西，**不靠衣服颜色**。
诚信哥（花衬衫）和西装领导（深蓝西装）不是厂里的人，不穿工服，这个对比本身就是信息。

生成的立绘里颜色是烤死的，所以改工服颜色时贴图要跟着换，别只改 `palette.js`：

```bash
python3 scripts/asset-recolor.py assets/hand_open.png 6cb8e1 35628f
```

它整体平移 RGB 差值而不是直接刷色，平涂块的描边和抗锯齿过渡都还在。
**手的袖口尤其不能漏**——手在屏幕下方一直占着三分之一，和胳膊两个蓝一眼就看得出来。
逐帧图也别漏：它是后生成的，烤进去的蓝和立绘未必是同一个值，
改色前先采样一次（深浅两档都要采，容差只有 70，亮部那档常常落在外面）。

**生成人物的三条经验**（都是实际撞上的）：

- 下载下来**可能是 JPEG，没有 alpha**。`asset-prep.py` 会先把白底抠掉再裁：
  从四边漫水填充，只有和画面边缘连通的那片白才算背景，所以牙齿、眼白不会被打出洞。

- 一次对话里出过错，后面再怎么改提示词都会继续出错。**换一个新对话重开**，别在原对话里纠缠。
- 带"凶"「menacing」「冷笑」这类词会被拒。西装领导改成中性的 `polite closed-mouth smile` 就过了——
  反正"吓人"是靠他出现的时机和开除规则做出来的，不靠那张脸。

## 手（三张定格）

| 文件名 | 尺寸 | 内容 | 追加提示词 |
| --- | --- | --- | --- |
| `hand_open.png` | 200 × 260 | 五指张开的手背，蓝袖口 | `A single cartoon worker hand seen from the back, fingers spread open, blue sleeve cuff, flat 2D cartoon, thick outlines` |
| `hand_point.png` | 200 × 260 | 伸食指，其余握起 | `A single cartoon worker hand seen from the back, index finger pointing forward, other fingers curled, blue sleeve cuff, flat 2D cartoon, thick outlines` |
| `hand_grip.png` | 200 × 260 | 握拳（拧螺丝用） | `A single cartoon worker hand seen from the back, closed into a grip as if turning a screwdriver, blue sleeve cuff, flat 2D cartoon, thick outlines` |

**只出一只右手，代码会镜像出另一只。** 位移、旋转、跟着拧螺丝的进度转，全部由引擎做——
一张图只平移看着就是假的，三张定格加引擎变换就不假了。前臂是每帧现画的，
所以手怎么动都不会和画面断开。

## 主角表情（五张，同一张脸不同表情）

一律 420 × 420，**只要头，不要身子**，正面，大头。五张的五官位置要一致，只换表情。

| 文件名 | 表情 | 追加提示词 |
| --- | --- | --- |
| `face_bright.png` | 两眼放光，嘴角上扬 | `bright sparkling eyes, wide happy smile, cheerful` |
| `face_fakesmile.png` | 标准营业假笑 | `flat straight-line mouth, blank polite eyes, forced neutral expression` |
| `face_tired.png` | 黑眼圈，目光呆滞 | `heavy dark circles under the eyes, drooping half-closed eyes, slack frowning mouth` |
| `face_soul.png` | 灵魂从嘴里飘出来 | `mouth hanging open with a small translucent white ghost-wisp floating out of it, blank dead eyes drawn as simple curved lines` |
| `face_asleep.png` | 站着睡着了 | `both eyes closed as simple curved lines, mouth a small round o, a sleep bubble at one nostril` |

主角设定：刚满 18 岁，没考上大学，老实，慢半拍。短黑发，蓝色工服。

## 零件

| 文件名 | 尺寸 | 内容 | 追加提示词 |
| --- | --- | --- | --- |
| `blade_good.png` | 180 × 180 | 合格的三叶风扇叶片，正面俯视，浅米白 | `A top-down circular three-blade fan rotor, clean and intact, pale cream plastic, small hub in the center` |
| `blade_bad.png` | 180 × 180 | 次品：**缺一片叶子 + 边上一道豁口 + 一条红裂纹**，颜色发暗 | `A top-down circular three-blade fan rotor that is visibly defective: one blade missing, a jagged chunk broken out of the rim, a red crack line, dull dirty plastic` |
| `screw.png` | 240 × 240 | 风扇机头的螺丝孔，正面俯视，中间一字槽 | `A top-down view of a fan motor hub with a single large flat-head screw in the center, metal ring around it` |
| `carton.png` | 320 × 320 | 待贴标签的纸箱，正面，封箱胶带 | `A cardboard shipping box seen from the front, packing tape across the middle, blank area in the center where a label goes` |
| `label.png` | 220 × 140 | 白色物流标签，有条纹和一角色块，**一头要明显不对称**（倒着贴看得出来） | `A white shipping label sticker, two horizontal grey text-lines, a solid orange-red color bar in one corner only so the orientation is obvious, slight paper shadow` |

**`blade_good` 和 `blade_bad` 必须一眼能分出来**，整个拣次品玩法就靠这一眼。不要只靠颜色深浅，要靠轮廓。

## 场景

| 文件名 | 尺寸 | 内容 | 追加提示词 |
| --- | --- | --- | --- |
| `workshop.png` | 780 × 1210 | 车间背景（不含传送带和人物，那些是代码画的）。上部墙面带通风口和吊灯，中间地平线，下部水泥地。**墙边堆着印有风扇图案的纸箱** | `A cheap fan factory interior background, flat 2D cartoon, deep industrial green walls with horizontal panel lines, two metal louvered vents, three hanging cone lamps casting warm light pools, concrete floor with perspective seam lines, stacks of cardboard boxes against the wall with a fan icon printed on each box, empty in the middle and lower area, no people, no conveyor belt` |

全厂最大的笑话是：生产风扇的车间，热得没有风扇。**所以画面里不能出现任何在转的风扇，风扇全都封在箱子里。**

## 开场漫画（三格）

一律 660 × 560。诚信哥忽悠主角进厂。

| 文件名 | 内容 | 追加提示词 |
| --- | --- | --- |
| `intro_1.png` | 诚信哥搭着主角肩膀，热情地比划 | `The sleazy cheerful job broker with his arm around a skinny shy teenage boy, gesturing enthusiastically, outside a bus station` |
| `intro_2.png` | 两人站在工厂门口，主角抬头看 | `The broker pointing proudly at a shabby factory gate, the teenage boy looking up at it uncertainly, hot summer sunlight` |
| `intro_3.png` | 诚信哥伸手要钱，主角掏口袋 | `The broker holding out an open palm for money with a huge grin, the teenage boy reaching into his empty pocket, looking down` |

---

## 声音

放进同一个 `assets/`。**总包要小于 10 MB**（小红书限制），音乐压到 96 kbps 单声道就够。

| 文件名 | 时长 | 内容 |
| --- | --- | --- |
| `bgm_shift.mp3` | 60–90 秒，**要能无缝循环** | 上工时的背景乐。机械、重复、略带滑稽的律动，像流水线在走。不要激昂，不要煽情——这游戏的心酸藏在数字里，音乐只管撑节奏 |
| `sfx_ok.wav` | < 0.3 秒 | 做对：短促、清脆、有弹性的"咔哒" |
| `sfx_bad.wav` | < 0.4 秒 | 做错：闷的、泄气的"噗"，不要刺耳 |
| `sfx_bonus.wav` | < 0.8 秒 | 发奖金：小小的上行音阶，要廉价感，像老式电子表 |
| `sfx_fine.wav` | < 0.6 秒 | 罚款：下行两个音，收银机式的"叮—咚" |

给 Gemini 的音乐提示词：

```
A 75-second seamless loop of light comedic background music for a factory
assembly-line mobile game. Mechanical, repetitive, slightly absurd groove at
about 110 BPM. Plucked bass, woodblock and light percussion suggesting
machinery. Keep it understated and loopable — not triumphant, not emotional,
not cinematic. Mono, no vocals.
```

---

## 怎么生成（已经验证过的流程）

在 Gemini 网页版里生成，下载，然后本地处理。Gemini 会老老实实出透明底的 PNG，但单张 1728×2304、6 MB 以上，必须处理过才能用——不然光素材就撑爆小红书的 10 MB 包体。

```bash
# 单张：裁掉空白 -> 缩到 2 倍目标尺寸 -> 量化到 64 色
python3 scripts/asset-prep.py ~/Downloads/Gemini_Generated_Image_xxx.png foreman 420 560

# 横排多格的图（比如五个表情一张出）：按 alpha 的空隙自动切开
python3 scripts/asset-split.py ~/Downloads/Gemini_xxx.png 420 420 \
  face_bright face_fakesmile face_tired face_soul face_asleep
```

处理后一张大约 11–60 KB，17 张加起来不到 1 MB。

**能一张出多格就别分开出**：同一次生成里的几个对象画风一致，分几次出会明显对不上。五个表情、两片扇叶都是这么做的。切片按 alpha 的空隙找，不是等分——Gemini 排的间距并不均匀，等分会把边缘切掉。

## 放好之后怎么验

```bash
npm run serve
```

控制台会打印 `[素材] N/17 张就位，缺的那些用代码画的图形顶上`。数字对得上就说明载进去了。
