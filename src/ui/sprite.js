// 人物立绘统一按「身高」摆，不按画布尺寸摆。
//
// 为什么不用 setDisplaySize(w, h)：每张图里人物的宽高比都不一样（胖组长 0.75，
// 瘦主角 0.29），写死一对 w/h 会把人压扁或拉长。立绘已经裁到实际轮廓
// （见 scripts/asset-trim.py），所以这里只定身高，宽度跟着原图比例走。
//
// 原点放在脚底（0.5, 1），这样不管谁多高，脚都踩在同一条地平线上。
import { C } from './palette.js';
import { CONFIG } from '../config.js';

/** 返回一个「影子 + 立绘」的容器，h 是人物在屏幕上的高度 */
export function personSprite(scene, key, h, shadowW) {
  const img = scene.add.image(0, 0, key).setOrigin(0.5, 1);
  img.setScale(h / img.height);
  const sh = scene.add.graphics();
  sh.fillStyle(C.shadow, 0.26).fillEllipse(0, 0, shadowW ?? img.displayWidth * 0.85, h * 0.075);
  const box = scene.add.container(0, 0, [sh, img]);
  box.art = img;
  return box;
}

/**
 * 整屏铺底。没有这张图就返回 null，场景自己用原来的色块顶上。
 *
 * 为什么要配一层压暗：背景是实打实的插画，亮度和对比都比纯色块高，
 * 白字压上去会糊。dim 是这屏的「可读性预算」，不是装饰。
 */
export function backdrop(scene, key, dim = 0.45) {
  if (!scene.textures.exists(key)) return null;
  const { w, h } = CONFIG.layout;
  const img = scene.add.image(0, 0, key).setOrigin(0, 0);
  const s = Math.max(w / img.width, h / img.height);      // 盖满，宁可裁掉边
  img.setScale(s).setPosition((w - img.width * s) / 2, (h - img.height * s) / 2);
  img.setDepth(-100);
  if (dim > 0) {
    const g = scene.add.graphics().setDepth(-99);
    g.fillStyle(C.ink, dim).fillRect(0, 0, w, h);
  }
  return img;
}

/**
 * 逐帧动画的人物。没有逐帧图就返回 null，调用方退回静止立绘。
 *
 * 动画是全局注册的（scene.anims 挂在 game 上），场景重启会重复建，所以要 exists 挡一下。
 */
export function walkSprite(scene, key, h, frames = 4, fps = 8) {
  if (!scene.textures.exists(key)) return null;
  const anim = key + '_play';
  if (!scene.anims.exists(anim)) {
    scene.anims.create({
      key: anim,
      frames: scene.anims.generateFrameNumbers(key, { start: 0, end: frames - 1 }),
      frameRate: fps,
      repeat: -1
    });
  }
  const sp = scene.add.sprite(0, 0, key).setOrigin(0.5, 1);
  sp.setScale(h / sp.height);
  sp.play(anim);
  return sp;
}

/** 画在某个矩形里的小背景（开场漫画的格子用） */
export function panelArt(scene, key, x, y, w, h) {
  if (!scene.textures.exists(key)) return null;
  const img = scene.add.image(x + w / 2, y + h / 2, key);
  const s = Math.max(w / img.width, h / img.height);
  img.setScale(s);
  const mask = scene.make.graphics({ x: 0, y: 0 }, false);
  mask.fillStyle(0xffffff).fillRoundedRect(x, y, w, h, 12);
  img.setMask(mask.createGeometryMask());
  return img;
}

/**
 * 站着一张图、走起来一套逐帧图的人。
 *
 * 朝向用 flipX 而不是 scaleX = -1：同事走近时整体缩放一直在变（远小近大），
 * 用 scaleX 兼做翻转的话，一翻就把远近也翻了。两件事必须分开管。
 *
 * 走路图一律是朝右画的，所以 face(1) 不翻、face(-1) 翻。
 */
export function personWalker(scene, standKey, walkKey, h, shadowW) {
  const box = personSprite(scene, standKey, h, shadowW);
  const walk = walkSprite(scene, walkKey, h);
  if (walk) { box.add(walk); walk.setVisible(false); }
  box.face = (dir) => {
    box.art.setFlipX(dir < 0);
    if (walk) walk.setFlipX(dir < 0);
  };
  box.step = (moving) => {
    if (!walk) return;                 // 没有走路图就只能站着，至少不会错
    walk.setVisible(moving);
    box.art.setVisible(!moving);
  };
  return box;
}
