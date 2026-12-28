#!/usr/bin/env python3
"""把 Gemini 下载的大图处理成游戏能用的素材。

Gemini 出的图是 1728×2304 这种尺寸、单张 6 MB 以上，直接用会撑爆小红书的 10 MB 包体，
而且边上一圈空白会让贴图在游戏里显得小。所以统一做三件事：
按 alpha 裁掉空白 → 缩到目标尺寸的 2 倍 → 重新压成 PNG。

用法：
  python3 scripts/asset-prep.py <下载的文件> <目标名> <宽> <高>
  python3 scripts/asset-prep.py ~/Downloads/Gemini_xxx.png foreman 420 560
"""
import sys, os
from PIL import Image

def prep(src, name, w, h, pad=0.02, colors=64):
    im = Image.open(src).convert('RGBA')
    bbox = im.getbbox()                       # 按 alpha 裁掉四周空白
    if bbox:
        im = im.crop(bbox)
    tw, th = w * 2, h * 2                     # 按 2 倍出，缩下去更干净
    inner = (int(tw * (1 - pad * 2)), int(th * (1 - pad * 2)))
    im.thumbnail(inner, Image.LANCZOS)
    canvas = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    canvas.paste(im, ((tw - im.width) // 2, (th - im.height) // 2), im)

    # 扁平色块的图用不了那么多颜色。量化到 64 色能小一个数量级，
    # 而且这种画风肉眼看不出差别——整包要塞进小红书的 10 MB 限制里。
    q = canvas.quantize(colors=colors, method=Image.FASTOCTREE)

    out = os.path.join('assets', name + '.png')
    os.makedirs('assets', exist_ok=True)
    q.save(out, 'PNG', optimize=True)
    before = os.path.getsize(src) / 1024
    after = os.path.getsize(out) / 1024
    print(f'{name}: {im.width}×{im.height} -> {tw}×{th}　{before:.0f} KB -> {after:.0f} KB　{out}')
    return out

if __name__ == '__main__':
    if len(sys.argv) != 5:
        print(__doc__)
        sys.exit(1)
    prep(os.path.expanduser(sys.argv[1]), sys.argv[2], int(sys.argv[3]), int(sys.argv[4]))
