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

  panel: 0xf0ead8,      // 面板底，只给小面积
  panelDim: 0xd6cfbd,
  textLt: 0xf2ece1,     // 深底上的字
  textDk: 0x151a18,     // 浅面板上的字
  dim: 0x9aa39c,        // 浅面板上的次要字（禁用的按钮）
  // 压在背景图上的次要字。背景换成插画之后，原来那档灰直接看不见了——
  // 不是不好看，是真的读不出来。深底上的小字一律用这个。
  dimLt: 0xc2cbc4,

  skin: 0xf0c9a0,
  hair: 0x2a2320,

  // 工服全厂统一浅蓝：主角、组长、三个同事穿的是同一套。
  // 取自生成的立绘，代码画的兜底图才和贴图对得上；
  // 原来组长是土黄的，和车间的工业绿顶在一起又脏又闷。
  // 区分人物靠体型、头发和手里的东西，不靠衣服颜色。
  cloth: 0x6cb8e1,      // 工服
  clothLt: 0x8bcbe6,    // 工服亮部：袖子、里面的衬衫
  clothBelt: 0x1d4685,  // 腰带、深色滚边
  shadow: 0x000000,

  bg: 0x263831,         // 非车间场景的底色，也是深绿，别回到米色
  company: 0x6fb3e0,    // 公司的钱
  me: 0xf2b134          // 你的钱
};

export const HEX = (n) => '#' + n.toString(16).padStart(6, '0');

const FAMILY = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif';

export const FONT = {
  title: { fontFamily: FAMILY, fontSize: '76px', color: HEX(C.textLt) },
  big: { fontFamily: FAMILY, fontSize: '54px', color: HEX(C.textDk) },
  mid: { fontFamily: FAMILY, fontSize: '38px', color: HEX(C.textDk) },
  small: { fontFamily: FAMILY, fontSize: '30px', color: HEX(C.textDk) },
  tiny: { fontFamily: FAMILY, fontSize: '24px', color: HEX(C.dimLt) },
  // 深底上用的
  midLt: { fontFamily: FAMILY, fontSize: '38px', color: HEX(C.textLt) },
  smallLt: { fontFamily: FAMILY, fontSize: '30px', color: HEX(C.textLt) }
};
