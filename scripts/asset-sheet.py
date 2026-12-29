#!/usr/bin/env python3
"""把「一排分解动作」的生成图切成 Phaser 能播的逐帧图。

和 asset-split.py 的区别，也是这个脚本存在的理由：
split 是把几个**不同**的东西切成几张独立素材，每张各自裁到自己的轮廓；
sheet 切的是**同一个人**的几帧，所有帧必须共用一个取景框——
各裁各的，播起来人会上下左右乱抖，一眼就露馅。

所以这里：按 alpha 的竖直空隙找出每一帧 → 取所有帧并集的高度和最大宽度
当统一格子 → 每帧**按脚底对齐**放进格子（走路时头会上下起伏，脚不会）。

输出一张横向排列、格子等宽的 PNG，配 frameWidth / frameHeight 给
Phaser 的 spritesheet 用。

用法：
  python3 scripts/asset-sheet.py <文件> <名字> <帧数> <每帧高度>
  python3 scripts/asset-sheet.py ~/Downloads/x.jpeg foreman_walk 4 280
"""
import sys, os
from PIL import Image
from asset_prep import key_white


def frames_of(im, n, thr=8):
    """把图切成 n 帧。

    先找全透明的竖列；人物挨得近时（胳膊腿会伸进邻格）一列都找不到，
    这时退回「等分 + 在接缝附近挑最空的那一列下刀」——
    生成图里几帧总是均匀排开的，等分能落在缝里，再微调就不会切到胳膊。
    """
    a = im.getchannel('A')
    W, H = im.size
    ink = [sum(1 for v in a.crop((x, 0, x + 1, H)).getdata() if v > thr) for x in range(W)]

    segs, start = [], None
    for x, v in enumerate(ink):
        if v > 0 and start is None:
            start = x
        elif v == 0 and start is not None:
            if x - start > W * 0.02:
                segs.append((start, x))
            start = None
    if start is not None:
        segs.append((start, W))
    if len(segs) == n:
        return segs

    x0 = next(x for x, v in enumerate(ink) if v > 0)
    x1 = len(ink) - next(i for i, v in enumerate(reversed(ink)) if v > 0)
    step = (x1 - x0) / n
    cuts = [x0]
    for i in range(1, n):
        guess = int(x0 + step * i)
        lo, hi = max(x0 + 1, guess - int(step * 0.3)), min(x1 - 1, guess + int(step * 0.3))
        cuts.append(min(range(lo, hi), key=lambda x: ink[x]))
    cuts.append(x1)
    return [(cuts[i], cuts[i + 1]) for i in range(n)]


def sheet(src, name, n, h, pad=0.04):
    im = key_white(Image.open(src), holes=True)   # 两腿之间的白也要抠
    segs = frames_of(im, n)
    print(f'切出 {len(segs)} 帧')

    cells = [im.crop((x0, 0, x1, im.height)) for x0, x1 in segs]
    boxes = [c.getchannel('A').getbbox() for c in cells]
    # 统一格子：最宽的那帧 + 从最高的头顶到最低的脚底
    cw = max(b[2] - b[0] for b in boxes)
    ch = max(b[3] - b[1] for b in boxes)
    cw = int(cw * (1 + pad * 2)); ch = int(ch * (1 + pad * 2))

    sheet_im = Image.new('RGBA', (cw * n, ch), (0, 0, 0, 0))
    for i, (c, b) in enumerate(zip(cells, boxes)):
        part = c.crop(b)
        x = i * cw + (cw - part.width) // 2        # 横向居中
        y = ch - part.height - int(ch * pad)       # 脚底对齐，不是居中
        sheet_im.paste(part, (x, y), part)

    scale = (h * 2) / ch                            # 按 2 倍出
    sheet_im = sheet_im.resize((round(cw * n * scale), round(ch * scale)), Image.LANCZOS)
    fw = sheet_im.width // n
    sheet_im = sheet_im.crop((0, 0, fw * n, sheet_im.height))   # 保证能整除
    out = os.path.join('assets', name + '.png')
    sheet_im.quantize(colors=64, method=Image.FASTOCTREE).save(out, 'PNG', optimize=True)
    print(f'{name}: {n} 帧，每帧 {fw}×{sheet_im.height}，'
          f'{os.path.getsize(out) / 1024:.0f} KB  -> {out}')
    print(f'  清单里写：{{ key: \'{name}\', file: \'{name}.png\', frameWidth: {fw}, frameHeight: {sheet_im.height} }}')


if __name__ == '__main__':
    if len(sys.argv) != 5:
        print(__doc__)
        sys.exit(1)
    sheet(os.path.expanduser(sys.argv[1]), sys.argv[2], int(sys.argv[3]), int(sys.argv[4]))
