// 素材清单。文件放进 assets/ 就自动生效，没有的自动退回代码画的图形。
//
// 为什么要这样兜底：素材是外部生成的，可能缺、可能晚到、可能某一张不合格。
// 缺一张就白屏或者报错，这游戏就没法边做边试玩了。
// 规格和生成提示词见 docs/ASSETS.md。

export const IMAGES = [
  { key: 'foreman', file: 'foreman.png', w: 420, h: 560 },
  { key: 'agent', file: 'agent.png', w: 420, h: 560 },
  { key: 'boy', file: 'boy.png', w: 300, h: 420 },
  { key: 'exec', file: 'exec.png', w: 300, h: 420 },

  // 逐帧图：一张图里横排几帧，引擎按帧播。frameWidth/frameHeight 一写，
  // 它就走 addSpriteSheet 而不是 addImage（见 platform.loadImage）。
  // 为什么不用 GIF 或视频：引擎把 <img> 当纹理上传，GIF 只取第一帧；
  // 视频没有透明通道，抠完背景一压缩就是一圈毛边。
  { key: 'foreman_walk', file: 'foreman_walk.png', frameWidth: 288, frameHeight: 560, frames: 4 },
  { key: 'mate_a_walk', file: 'mate_a_walk.png', frameWidth: 190, frameHeight: 480, frames: 4 },
  { key: 'mate_b_walk', file: 'mate_b_walk.png', frameWidth: 198, frameHeight: 480, frames: 4 },
  { key: 'mate_c_walk', file: 'mate_c_walk.png', frameWidth: 198, frameHeight: 480, frames: 4 },
  { key: 'exec_walk', file: 'exec_walk.png', frameWidth: 240, frameHeight: 556, frames: 4 },
  { key: 'mate_a', file: 'mate_a.png', w: 240, h: 330 },
  { key: 'mate_b', file: 'mate_b.png', w: 240, h: 330 },
  { key: 'mate_c', file: 'mate_c.png', w: 240, h: 330 },

  { key: 'face_bright', file: 'face_bright.png', w: 420, h: 420 },
  { key: 'face_fakeSmile', file: 'face_fakesmile.png', w: 420, h: 420 },
  { key: 'face_tired', file: 'face_tired.png', w: 420, h: 420 },
  { key: 'face_soul', file: 'face_soul.png', w: 420, h: 420 },
  { key: 'face_asleep', file: 'face_asleep.png', w: 420, h: 420 },

  { key: 'hand_open', file: 'hand_open.png', w: 200, h: 260 },
  { key: 'hand_point', file: 'hand_point.png', w: 200, h: 260 },
  { key: 'hand_grip', file: 'hand_grip.png', w: 200, h: 260 },

  { key: 'blade_good', file: 'blade_good.png', w: 180, h: 180 },
  { key: 'blade_bad', file: 'blade_bad.png', w: 180, h: 180 },
  { key: 'screw', file: 'screw.png', w: 240, h: 240 },
  { key: 'carton', file: 'carton.png', w: 320, h: 320 },
  { key: 'label', file: 'label.png', w: 220, h: 140 },

  { key: 'workshop', file: 'workshop.png', w: 780, h: 1210 },
  { key: 'canteen', file: 'canteen.png', w: 780, h: 900 },
  { key: 'dorm', file: 'dorm.png', w: 780, h: 900 },
  { key: 'scene_bus', file: 'scene_bus.png', w: 660, h: 420 },
  { key: 'scene_gate', file: 'scene_gate.png', w: 660, h: 420 },

  { key: 'food_none', file: 'food_none.png', w: 150, h: 150 },
  { key: 'food_bun', file: 'food_bun.png', w: 150, h: 150 },
  { key: 'food_rice', file: 'food_rice.png', w: 150, h: 150 },
  { key: 'food_drink', file: 'food_drink.png', w: 150, h: 150 }
];

// 手是「姿势用图、运动用引擎」：三张定格（张开 / 伸食指 / 握拳）由生成图提供，
// 位移、旋转、跟着打螺丝的进度拧，全部由引擎做。
// 一张图只会平移才假，三张图加变换就不假了，而且比代码画的好看。
// 缺图时退回代码画的手（见 ui/Hands.js），游戏照样能玩。
//
// 开场漫画的三个格子用代码画，但格子里的诚信哥用贴图。
// 理由：让 Gemini 画「带场景的一整格」会漂回半写实插画（喷枪渐变、一堆细节背景），
// 和车间、传送带那套扁平矢量对不上；只画「白底上的一个人」就很稳。
// 所以人物一律单独出图，场景和构图留给代码。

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
