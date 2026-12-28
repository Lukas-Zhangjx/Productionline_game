// 中文换行。
//
// Phaser 自带的 wordWrap 是按空格断词的，中文一句话里一个空格都没有，
// 所以整段话会直接冲出屏幕。这里按实际像素宽度逐字断行，
// 顺便把标点挤到行尾，不让行首出现「，。」这种。
//
// 所有可能变长的中文（台词、结局正文、新闻）都要走这里。

const NO_LINE_START = '，。、！？：；）」』”’》%';
const NO_LINE_END = '（「『“‘《';

/** 给 Phaser 的 wordWrap.callback 用 */
export function cjkWrap(width) {
  return function (text, obj) {
    const ctx = obj.context;
    if (!ctx) return text;
    const out = [];
    for (const para of String(text).split('\n')) {
      let line = '';
      for (const ch of para) {
        if (line && ctx.measureText(line + ch).width > width) {
          // 标点不能顶在行首：把上一个字一起挪下来
          if (NO_LINE_START.includes(ch)) {
            const last = line.slice(-1);
            if (line.length > 1 && !NO_LINE_END.includes(last)) {
              out.push(line.slice(0, -1));
              line = last + ch;
              continue;
            }
          }
          out.push(line);
          line = ch;
        } else {
          line += ch;
        }
      }
      out.push(line);
    }
    return out.join('\n');
  };
}

/** 带中文换行的文字。style 里不用再写 wordWrap。 */
export function wrapText(scene, x, y, str, style, width) {
  return scene.add.text(x, y, str, {
    ...style,
    wordWrap: { width, callback: cjkWrap(width), callbackScope: null }
  });
}
