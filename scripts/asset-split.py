#!/usr/bin/env python3
"""把一张横排多格的图按 alpha 的空隙切开。

为什么按空隙切而不是等分：Gemini 排的格子间距并不均匀，等分会把边缘切掉。
扫描每一列的 alpha，全透明的列就是空隙，连续的非空列是一格。

用法：
  python3 scripts/asset-split.py <文件> <宽> <高> <名字1> <名字2> ...
"""
import sys, os
from PIL import Image
from asset_prep import key_white     # 下载回来可能是 JPEG，白底得先抠掉才有空隙可找

def split(src, w, h, names):
    im = key_white(Image.open(src))
    a = im.getchannel('A')
    W, H = im.size
    # 每一列的最大 alpha
    cols = [max(a.crop((x, 0, x + 1, H)).getdata()) for x in range(W)]
    thr = 8
    segs, start = [], None
    for x, v in enumerate(cols):
        if v > thr and start is None:
            start = x
        elif v <= thr and start is not None:
            if x - start > W * 0.02:
                segs.append((start, x))
            start = None
    if start is not None:
        segs.append((start, W))
    print(f'找到 {len(segs)} 格，需要 {len(names)} 格')
    if len(segs) != len(names):
        segs = sorted(segs, key=lambda s: s[1] - s[0], reverse=True)[:len(names)]
        segs.sort()
        print(f'  取最大的 {len(names)} 格: {segs}')

    os.makedirs('assets', exist_ok=True)
    for (x0, x1), name in zip(segs, names):
        cell = im.crop((x0, 0, x1, H))
        bb = cell.getbbox()
        if bb:
            cell = cell.crop(bb)
        tw, th = w * 2, h * 2
        cell.thumbnail((int(tw * .96), int(th * .96)), Image.LANCZOS)
        c = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
        c.paste(cell, ((tw - cell.width) // 2, (th - cell.height) // 2), cell)
        out = f'assets/{name}.png'
        c.quantize(colors=64, method=Image.FASTOCTREE).save(out, 'PNG', optimize=True)
        print(f'  {name}: {os.path.getsize(out) // 1024} KB')

if __name__ == '__main__':
    split(os.path.expanduser(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:])
