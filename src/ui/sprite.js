// 人物立绘统一按「身高」摆，不按画布尺寸摆。
//
// 为什么不用 setDisplaySize(w, h)：每张图里人物的宽高比都不一样（胖组长 0.75，
// 瘦主角 0.29），写死一对 w/h 会把人压扁或拉长。立绘已经裁到实际轮廓
// （见 scripts/asset-trim.py），所以这里只定身高，宽度跟着原图比例走。
//
// 原点放在脚底（0.5, 1），这样不管谁多高，脚都踩在同一条地平线上。
import { C } from './palette.js';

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
