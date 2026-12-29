// 拣次品的零件种类。
//
// 只有扇叶一种的话，玩家两关之后就是无脑点红色——所以越往后混进来的种类越多，
// 而且每种的「坏」长得不一样：扇叶是缺一片（看轮廓），电机是轴歪了（看角度），
// 网罩是断了一根丝（看细节）。三种混在一起才需要真的分辨。

export const PART_TYPES = [
  {
    key: 'blade',
    name: '扇叶',
    tell: '缺一片叶子，边上有豁口',
    r: 66,
    tex: { good: 'blade_good', bad: 'blade_bad' }   // 有贴图就用贴图
  },
  {
    key: 'motor',
    name: '电机',
    tell: '轴是歪的',
    r: 58,
    tex: {}
  },
  {
    key: 'guard',
    name: '网罩',
    tell: '断了一根丝',
    r: 70,
    tex: {}
  }
];

/** 第 level 关该有哪几种零件 */
export function typesForLevel(level, typesAt) {
  return PART_TYPES.filter((_, i) => level >= (typesAt[i] ?? 99));
}
