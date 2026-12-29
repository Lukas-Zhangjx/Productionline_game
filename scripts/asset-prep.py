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
from PIL import Image, ImageChops, ImageDraw, ImageFilter


def key_white(im, block=4, white=240, holes=False):
    """把白底抠成透明。Gemini 现在有时给 JPEG，没有 alpha，直接按 alpha 裁会裁出一条。

    不能简单地"凡是白的就透明"——牙齿、眼白、衬衫上的白块会被打出洞。
    所以从四边往里漫水填充，只有和画面边缘连通的那片白才算背景。

    holes=True 时连「被轮廓围住的白」也一起抠掉。走路分解图要开这个：
    两腿之间那块白是背景，被腿和地面围死了，从边上漫不进去。
    画脸的时候绝对不能开——牙齿和眼白就是被围住的白。

    漫水在 1/block 的缩略图上做（全尺寸是四百万像素，纯 Python 的
    floodfill 太慢）。缩的时候用 BOX 再卡死 255，等于"整块全白才算白"，
    黑描边在小图上反而变粗，水漏不进人物里面。
    """
    im = im.convert('RGBA')
    if im.getchannel('A').getextrema()[0] < 255:
        return im                                   # 本来就有透明通道，不用抠

    r, g, b = im.convert('RGB').split()
    lum = ImageChops.darker(ImageChops.darker(r, g), b)      # 三通道取最小
    mask = lum.point(lambda v: 255 if v >= white else 0)

    w, h = im.size
    small = mask.resize((max(1, w // block), max(1, h // block)), Image.BOX)
    small = small.point(lambda v: 255 if v >= 255 else 0)
    d = ImageDraw.Draw(small)
    for xy in [(0, 0), (small.width - 1, 0), (0, small.height - 1), (small.width - 1, small.height - 1)]:
        if small.getpixel(xy) == 255:
            ImageDraw.floodfill(small, xy, 128, thresh=0)
    if holes:
        for yy in range(small.height):
            for xx in range(small.width):
                if small.getpixel((xx, yy)) == 255:
                    ImageDraw.floodfill(small, (xx, yy), 128, thresh=0)
    bg = small.point(lambda v: 255 if v == 128 else 0).resize((w, h), Image.NEAREST)
    bg = bg.filter(ImageFilter.MaxFilter(7))                 # 把 BOX 保守掉的那几像素补回来

    # 背景区里按"离白多远"给 alpha，描边的抗锯齿边就不会留一圈白毛；
    # 背景区以外一律不透明。
    soft = lum.point(lambda v: 255 - v)
    im.putalpha(ImageChops.lighter(soft, ImageChops.invert(bg)))
    return im

def prep(src, name, w, h, pad=0.02, colors=64):
    im = key_white(Image.open(src))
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
