// 存档、声音、安全区。平台接口只在这个文件里调用。
// 浏览器版用 localStorage；第 4 期接小红书容器时，只改这里。
const KEY = 'ptl.save.v1';
const DEFAULT_SAVE = { v: 1, endings: [], runs: 0, sound: true };

export const platform = {
  name: 'browser',

  /** 读档失败或版本不对时返回默认值，不报错，不白屏。 */
  loadSave() {
    try {
      const raw = globalThis.localStorage?.getItem(KEY);
      if (!raw) return { ...DEFAULT_SAVE };
      const data = JSON.parse(raw);
      if (data?.v !== DEFAULT_SAVE.v) return { ...DEFAULT_SAVE };
      return { ...DEFAULT_SAVE, ...data };
    } catch {
      return { ...DEFAULT_SAVE };
    }
  },

  saveSave(data) {
    try {
      globalThis.localStorage?.setItem(KEY, JSON.stringify(data));
    } catch {
      // 存不进去就算了，不能因为存档挂掉游戏
    }
  },

  /**
   * 图片用 <img> 载入后加进 Phaser 的纹理管理器。
   * 不走 Phaser 的加载器，因为小红书容器禁 fetch / XMLHttpRequest，
   * 而 <img src> 是普通资源加载，不受影响。
   * 载不到就返回 false，调用方退回代码画的图形——素材缺了游戏也要能玩。
   */
  loadImage(scene, key, url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          if (!scene.textures.exists(key)) scene.textures.addImage(key, img);
          resolve(true);
        } catch {
          resolve(false);
        }
      };
      img.onerror = () => resolve(false);
      img.src = url;
    });
  },

  /** 音频用 <audio> 播，同样不走 Phaser 的加载器。 */
  playSound(name, { volume = 0.7, loop = false } = {}) {
    if (this._muted) return null;              // 设置里关掉音效就彻底不响
    const el = this._audio?.[name];
    if (!el) return null;
    try {
      el.loop = loop;
      el.volume = volume;
      el.currentTime = 0;
      el.play().catch(() => {});   // 没有用户手势时浏览器会拒绝，忽略
      return el;
    } catch {
      return null;
    }
  },

  stopSound(name) {
    try { this._audio?.[name]?.pause(); } catch { /* 无所谓 */ }
  },

  /** 预挂 <audio> 元素。载不到的不挂，playSound 会安静地什么都不做。 */
  /** 设置里的「音效和音乐」开关 */
  setMuted(muted) {
    this._muted = !!muted;
    if (muted) Object.values(this._audio || {}).forEach((el) => { try { el.pause(); } catch { /* 无所谓 */ } });
  },

  registerAudio(name, url) {
    this._audio ||= {};
    try {
      const el = new Audio();
      el.preload = 'auto';
      el.src = url;
      this._audio[name] = el;
    } catch { /* 挂不上就算了 */ }
  },

  /** 系统开了「减少动态效果」就不抖屏。 */
  reduceMotion() {
    try {
      return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    } catch {
      return false;
    }
  },

  safeArea() {
    return { top: 0, bottom: 0 };
  }
};
