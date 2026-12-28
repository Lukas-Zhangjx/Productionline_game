// 素材清单。文件放进 assets/ 就自动生效，没有的自动退回代码画的图形。
//
// 为什么要这样兜底：素材是外部生成的，可能缺、可能晚到、可能某一张不合格。
// 缺一张就白屏或者报错，这游戏就没法边做边试玩了。
// 规格和生成提示词见 docs/ASSETS.md。

export const IMAGES = [
  { key: 'foreman', file: 'foreman.png', w: 420, h: 560 },

  { key: 'face_bright', file: 'face_bright.png', w: 420, h: 420 },
  { key: 'face_fakeSmile', file: 'face_fakesmile.png', w: 420, h: 420 },
  { key: 'face_tired', file: 'face_tired.png', w: 420, h: 420 },
  { key: 'face_soul', file: 'face_soul.png', w: 420, h: 420 },
  { key: 'face_asleep', file: 'face_asleep.png', w: 420, h: 420 },

  { key: 'blade_good', file: 'blade_good.png', w: 180, h: 180 },
  { key: 'blade_bad', file: 'blade_bad.png', w: 180, h: 180 },
  { key: 'screw', file: 'screw.png', w: 240, h: 240 },
  { key: 'carton', file: 'carton.png', w: 320, h: 320 },
  { key: 'label', file: 'label.png', w: 220, h: 140 },

  { key: 'workshop', file: 'workshop.png', w: 780, h: 1210 }
];

// 手也不走素材：手要能分指、能转腕、能跟着打螺丝的进度拧，
// 一张静态贴图做不到这些，只能上下平移，一眼就假。
// 诚信哥和开场漫画用代码画，不走素材。
// 理由：Gemini 画带场景的格子会漂回半写实插画（喷枪渐变、一堆细节背景），
// 和车间、传送带、工位那套扁平矢量对不上。同一套语言下代码画的反而更统一。

export const SOUNDS = [
  { key: 'bgm_shift', file: 'bgm_shift.mp3', loop: true },
  { key: 'sfx_ok', file: 'sfx_ok.wav' },
  { key: 'sfx_bad', file: 'sfx_bad.wav' },
  { key: 'sfx_bonus', file: 'sfx_bonus.wav' },
  { key: 'sfx_fine', file: 'sfx_fine.wav' }
];

export const DIR = 'assets/';

/** 有没有这张图。画之前问一句，没有就走代码画的那条路。 */
export const has = (scene, key) => scene.textures.exists(key);
