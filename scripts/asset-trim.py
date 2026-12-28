#!/usr/bin/env python3
"""把人物立绘裁到实际轮廓，去掉四周的透明边。

为什么要单独做这一步：`asset-prep.py` 会把图居中放进一张固定长宽比的画布，
人物在画布里占多少是随机的（实测 0.75 到 0.85 都有）。代码里 setDisplaySize
给的是画布的尺寸，不是人的尺寸，于是同样的数字出来的人一个大一个小，
而且脚离画布底边还有一截，人会浮在自己的影子上方。

裁到轮廓之后，"这个人在屏幕上多高"就等于代码里写的那个数，见 ui/sprite.js。

只裁人物。零件（好叶片 / 坏叶片）和三张手不能裁：
它们之间要保持同一个取景框，各裁各的会让次品缩放得和良品不一样大、
三个手势对不上位置。

用法：python3 scripts/asset-trim.py foreman agent boy exec mate_a mate_b mate_c
"""
import sys, os
from PIL import Image

def trim(name):
    path = os.path.join('assets', name + '.png')
    im = Image.open(path).convert('RGBA')
    bbox = im.getchannel('A').getbbox()
    if not bbox:
        print(f'{name}: 整张都是透明的，跳过')
        return
    out = im.crop(bbox)
    out.quantize(colors=64, method=Image.FASTOCTREE).save(path, 'PNG', optimize=True)
    print(f'{name}: {im.width}×{im.height} -> {out.width}×{out.height}')

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    for n in sys.argv[1:]:
        trim(n)
