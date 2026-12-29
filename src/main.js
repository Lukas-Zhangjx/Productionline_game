// 启动 Phaser，注册场景。数值全在 config.js，这里只管装配。
import { AUTO, Game, Scale } from 'phaser';
import { CONFIG } from './config.js';
import { guard } from './guard.js';
import { C } from './ui/palette.js';
import { Boot } from './scenes/Boot.js';
import { Title } from './scenes/Title.js';
import { Settings } from './scenes/Settings.js';
import { Intro } from './scenes/Intro.js';
import { Guide } from './scenes/Guide.js';
import { Shift } from './scenes/Shift.js';
import { Lunch } from './scenes/Lunch.js';
import { Payslip } from './scenes/Payslip.js';
import { Night } from './scenes/Night.js';
import { Overtime } from './scenes/Overtime.js';
import { DayEnd } from './scenes/DayEnd.js';
import { Upgrade } from './scenes/Upgrade.js';
import { Ending } from './scenes/Ending.js';
import { Wall } from './scenes/Wall.js';
import { Paused } from './scenes/Paused.js';

const L = CONFIG.layout;

const game = new Game({
  type: AUTO,
  parent: 'game',
  width: L.w,
  height: L.h,
  backgroundColor: C.bg,
  scale: {
    mode: Scale.FIT,
    autoCenter: Scale.CENTER_BOTH
  },
  // 小红书容器禁音频加载，声音一律走 platform.js 里的 <audio>
  audio: { noAudio: true },
  scene: [Boot, Title, Settings, Intro, Guide, Shift, Lunch, Payslip, Night, Overtime, DayEnd, Upgrade, Ending, Wall, Paused]
});

guard(game);

// 暴露出来给 scripts/smoke-test 用。留在正式包里也没事：
// 不联网、没有服务端，这个引用拿不到任何别人的东西。
globalThis.__game = game;
