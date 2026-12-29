#!/usr/bin/env python3
"""把素材里某一块平涂色整体换成另一个色。

为什么要有这个：工服的浅蓝写在 `src/ui/palette.js` 里，但生成好的立绘里
也烤死了同一个颜色。改工服颜色时，手的袖口要是不跟着换，手和胳膊就会
是两个蓝——手在屏幕下方一直占着三分之一，一眼就看得出来。

重新生成会丢姿势（三张手必须是同一只手），所以改色而不是重画。

做法是整体平移 RGB 差值，不是直接刷成新色：这样平涂块里的描边、
和皮肤交界处的抗锯齿过渡都还在，不会出现硬边。

用法：
  python3 scripts/asset-recolor.py assets/hand_open.png 4f7ea4 6cb8e1
"""
import sys
from PIL import Image

def recolor(path, old, new, tol=70):
    o = tuple(int(old[i:i + 2], 16) for i in (0, 2, 4))
    n = tuple(int(new[i:i + 2], 16) for i in (0, 2, 4))
    d = [n[i] - o[i] for i in range(3)]
    im = Image.open(path).convert('RGBA')
    px = im.load()
    hit = 0
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a < 8:
                continue
            if abs(r - o[0]) + abs(g - o[1]) + abs(b - o[2]) <= tol:
                px[x, y] = (min(255, max(0, r + d[0])),
                            min(255, max(0, g + d[1])),
                            min(255, max(0, b + d[2])), a)
                hit += 1
    im.quantize(colors=64, method=Image.FASTOCTREE).save(path, 'PNG', optimize=True)
    print(f'{path}: 换掉 {hit} 个像素 #{old} -> #{new}')

if __name__ == '__main__':
    if len(sys.argv) != 4:
        print(__doc__)
        sys.exit(1)
    recolor(sys.argv[1], sys.argv[2].lstrip('#'), sys.argv[3].lstrip('#'))
