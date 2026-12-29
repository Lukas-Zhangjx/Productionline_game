// 配色。粗线条卡通，但底色是工业绿不是米色。
//
// 为什么不用米底棕线：那套"奶油色 + 暖棕"是最常见的默认配色，发灰、没态度，
// 一眼就看腻。这个游戏是夏天、闷热、便宜的风扇厂加讽刺喜剧，
// 底色就该有压迫感，亮色要像车间里的警示漆一样跳出来。
//
// 规则：
// - 大面积只用 wall / wallTop / floor 这三档深色
// - 米白（panel）只给气泡、按钮、工资条这种小面板，绝不当背景
// - 警示黄 gold 是钱和重点，警示橙红 bad 是扣钱和次品，亮绿 good 是做对
// - 所有东西都描近黑的 ink 边，这是"粗线条"的来源

export const C = {
  ink: 0x151a18,        // 描边，近黑的冷绿
  wallTop: 0x3c5349,    // 墙面上部
  wall: 0x2e413a,       // 墙面下部，深一号
  wallLine: 0x24332d,   // 墙砖缝
  floor: 0x6d6254,      // 水泥地
  floorDark: 0x5a5146,
  lamp: 0xffd98a,       // 吊灯
  lampGlow: 0xffd98a,   // 灯光锥，低透明度叠上去

  belt: 0x454b4d,       // 传送带
  beltTread: 0x363b3d,  // 履带纹
  roller: 0x8d9398,     // 滚轮
  rail: 0xc9a227,       // 护栏，脏警示黄
  metal: 0x7e868c,

  box: 0xb07f4a,        // 纸箱
  boxDark: 0x8c6238,
  boxTape: 0xd8c9a8,

  gold: 0xf2b134,       // 钱、重点、主按钮
  good: 0x5ec27a,       // 做对
  bad: 0xe4572e,        // 做错、扣钱、次品
  warn: 0xe8a33d,

  // 面板和按钮走冷色，不走奶油米。
  // 米底 + 细棕描边是最常见的那套默认皮肤，一眼就看出没挑过——
  // 而且这个游戏的墙是工业绿，暖米压上去是脏的。
  // 参照休闲手游那套做法：淡蓝白底 + 粗白描边 + 深色投影，没有细深线。
  panel: 0xdce9f5,      // 面板底，冷色
  panelDim: 0xb9cfe3,
  outline: 0xffffff,    // 按钮和面板的描边，白的，要粗
  sink: 0x16293d,       // 按钮下面那块投影，深海军蓝
  key: 0x3f8fd0,        // 主按钮的饱和蓝
  textLt: 0xf4f8fb,     // 深底上的字
  textDk: 0x16293d,     // 浅面板上的字，深海军蓝不是纯黑
  dim: 0x9aa39c,        // 浅面板上的次要字（禁用的按钮）
  // 压在背景图上的次要字。背景换成插画之后，原来那档灰直接看不见了——
  // 不是不好看，是真的读不出来。深底上的小字一律用这个。
  dimLt: 0xc2cbc4,

  skin: 0xf0c9a0,
  hair: 0x2a2320,

  // 工服全厂统一深蓝：主角、组长、三个同事穿的是同一套。
  // 工装就是深蓝或者灰，浅蓝那是衬衫；而且浅蓝压在工业绿的墙上发飘。
  // 取自生成的立绘，代码画的兜底图才和贴图对得上；
  // 组长最早是土黄的，和车间的工业绿顶在一起又脏又闷。
  // 区分人物靠体型、头发和手里的东西，不靠衣服颜色。
  cloth: 0x35628f,      // 工服，工装深蓝
  clothLt: 0x547594,    // 工服亮部：袖子、里面的衬衫
  clothBelt: 0x16314f,  // 腰带、深色滚边
  shadow: 0x000000,

  bg: 0x263831,         // 非车间场景的底色，也是深绿，别回到米色
  company: 0x6fb3e0,    // 公司的钱
  me: 0xf2b134          // 你的钱
};

export const HEX = (n) => '#' + n.toString(16).padStart(6, '0');

// 字体是裁过的站酷快乐体（OFL，可商用），内嵌在 index.html 里，见 scripts/font-subset.py。
// 系统默认黑体做兜底：字体没加载出来时游戏照样能看，只是没那个圆头粗体的劲儿。
const FAMILY = '"GameFont","PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif';

// 压在背景图上的字要带描边和投影，不然再大也是糊的。
// 背景换成插画之后尤其明显：纯色块上能看清的字，插画上就看不清。
const ON_ART = {
  stroke: HEX(C.sink), strokeThickness: 8,
  shadow: { offsetX: 0, offsetY: 5, color: HEX(C.sink), blur: 0, fill: true }
};
const ON_ART_SM = {
  stroke: HEX(C.sink), strokeThickness: 5,
  shadow: { offsetX: 0, offsetY: 3, color: HEX(C.sink), blur: 0, fill: true }
};

export const FONT = {
  title: { fontFamily: FAMILY, fontSize: '76px', color: HEX(C.textLt), ...ON_ART },
  big: { fontFamily: FAMILY, fontSize: '54px', color: HEX(C.textDk) },
  mid: { fontFamily: FAMILY, fontSize: '38px', color: HEX(C.textDk) },
  small: { fontFamily: FAMILY, fontSize: '30px', color: HEX(C.textDk) },
  tiny: { fontFamily: FAMILY, fontSize: '24px', color: HEX(C.dimLt), ...ON_ART_SM },
  // 深底上用的
  midLt: { fontFamily: FAMILY, fontSize: '38px', color: HEX(C.textLt), ...ON_ART_SM },
  smallLt: { fontFamily: FAMILY, fontSize: '30px', color: HEX(C.textLt), ...ON_ART_SM }
};
