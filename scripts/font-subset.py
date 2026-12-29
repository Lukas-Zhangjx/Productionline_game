#!/usr/bin/env python3
"""把字体裁成「这个游戏真会显示的那些字」，然后内嵌进 index.html。

为什么必须裁：一个完整的中文字体 1.4 MB 起步，小红书整包上限 10 MB，
而且用户要等它下完才看见正确的字。这个游戏的文字是固定的——
台词全在 src/data/，界面文案全是源码里的字符串——所以能精确地只留用到的字。
实测 1.4 MB -> 几十 KB。

内嵌成 base64 而不是单独放一个文件，是为了不出现「先用系统字渲染一遍、
字体到了再跳一次」的闪动：Phaser 的文字是画进纹理的，跳一次就要全部重画。

用法：python3 scripts/font-subset.py
"""
import base64, glob, os, re, subprocess, sys

SRC = 'vendor/fonts/ZCOOLKuaiLe-Regular.ttf'
OUT = 'vendor/fonts/game-subset.woff2'
FAMILY = 'GameFont'

# 界面上可能出现、但源码里不一定写死的字符
EXTRA = ('0123456789'
         'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
         ' ．·.,:;!?()[]{}+-*/%=<>@#&_|\\"\'' 
         '　，。、；：！？（）【】《》“”‘’…—～·'
         '元天个只秒分块钱级')


def chars_in_source():
    got = set(EXTRA)
    for f in glob.glob('src/**/*.js', recursive=True) + ['index.html']:
        text = open(f, encoding='utf-8').read()
        # 只收字符串字面量里的字，省得把变量名也塞进去
        for m in re.finditer(r"'([^'\\\n]*)'|\"([^\"\\\n]*)\"|`([^`\\]*)`", text):
            got.update(m.group(1) or m.group(2) or m.group(3) or '')
    return {c for c in got if c.strip()}


def main():
    if not os.path.exists(SRC):
        sys.exit(f'没有 {SRC}，先下载字体')
    cs = sorted(chars_in_source())
    print(f'用到 {len(cs)} 个字符')
    subprocess.run([
        sys.executable, '-m', 'fontTools.subset', SRC,
        '--text=' + ''.join(cs),
        '--output-file=' + OUT,
        '--flavor=woff2',
        '--layout-features=',
        '--no-hinting', '--desubroutinize',
        '--name-IDs=', '--drop-tables+=DSIG',
    ], check=True)
    kb = os.path.getsize(OUT) / 1024
    print(f'{os.path.getsize(SRC)/1024:.0f} KB -> {kb:.0f} KB')

    b64 = base64.b64encode(open(OUT, 'rb').read()).decode()
    css = (f"@font-face{{font-family:'{FAMILY}';"
           f"src:url(data:font/woff2;base64,{b64}) format('woff2');"
           "font-display:block;}")
    html = open('index.html', encoding='utf-8').read()
    html = re.sub(r"@font-face\{[^}]*\}", '', html)
    html = html.replace('<style>', '<style>\n  ' + css + '\n', 1)
    open('index.html', 'w', encoding='utf-8').write(html)
    print(f'已内嵌进 index.html（+{len(b64)/1024:.0f} KB base64）')


if __name__ == '__main__':
    main()
