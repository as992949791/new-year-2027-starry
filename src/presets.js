/* Presets, themes, phrases, and share-link codec */
const THEMES = {
  rose: {
    id: 'rose',
    name: '粉雪玫瑰',
    swatch: 'radial-gradient(circle at 32% 30%, #ffd4e8 0%, #f082b4 55%, #b5457e 100%)',
    accent: '#f598c4',
    accentStrong: '#ff7db8',
    accentSoft: 'rgba(245, 152, 196, 0.22)',
    accentBorder: 'rgba(245, 152, 196, 0.65)',
    wordColors: ['#ffc6e3', '#ffe2b0', '#f7a3cf', '#e8c4ff', '#fff0f7', '#ffb5d8'],
    heartColors: ['#e072b4', '#f29ccc', '#c97ee8', '#f7b8dd', '#f5dff0'],
    ringColor: '#f5b8dc',
    fireworkColors: ['#fff5d6', '#ffd29d', '#ffb5d8', '#ffffff', '#f7a1ff'],
    nebulaTint: [158, 72, 188],
    nebulaWarm: [224, 112, 178],
    bgDeep: '#090517',
    bgMid: '#150a2c',
    drawTextDark: '#ad1b5a',
    drawTextMid: '#d95488',
    drawTextSoft: 'rgba(218, 96, 146, 0.48)',
    pencilBody1: '#ff96c5',
    pencilBody2: '#e85d99',
  },
  gold: {
    id: 'gold',
    name: '流金岁暖',
    swatch: 'radial-gradient(circle at 32% 30%, #fff0c4 0%, #ebb973 55%, #a87434 100%)',
    accent: '#f2c87e',
    accentStrong: '#ffd485',
    accentSoft: 'rgba(242, 200, 126, 0.22)',
    accentBorder: 'rgba(242, 200, 126, 0.68)',
    wordColors: ['#ffe4ad', '#ffd28a', '#fff4d6', '#ffb899', '#f7d9a6', '#ffeaad'],
    heartColors: ['#e6b868', '#f2d59a', '#e89d5d', '#f5e4be', '#fff0d4'],
    ringColor: '#ffe0a3',
    fireworkColors: ['#fff8dc', '#ffd884', '#ffb56b', '#ffffff', '#ffe5a8'],
    nebulaTint: [168, 112, 62],
    nebulaWarm: [232, 166, 86],
    bgDeep: '#100a08',
    bgMid: '#21150e',
    drawTextDark: '#9c5611',
    drawTextMid: '#cc8233',
    drawTextSoft: 'rgba(208, 138, 62, 0.48)',
    pencilBody1: '#ffd994',
    pencilBody2: '#d98f45',
  },
  blue: {
    id: 'blue',
    name: '星海冰蓝',
    swatch: 'radial-gradient(circle at 32% 30%, #d8f4ff 0%, #7ecbf2 55%, #377eb0 100%)',
    accent: '#8cd6f8',
    accentStrong: '#72d2ff',
    accentSoft: 'rgba(140, 214, 248, 0.22)',
    accentBorder: 'rgba(140, 214, 248, 0.68)',
    wordColors: ['#bceaff', '#e0f6ff', '#9cd8ff', '#d2ccff', '#fff0c8', '#a3e4ff'],
    heartColors: ['#68bfe8', '#a6dcf7', '#86a6eb', '#cceeff', '#e6f7ff'],
    ringColor: '#aee6ff',
    fireworkColors: ['#eaf9ff', '#96dfff', '#c4d4ff', '#ffffff', '#ffe9b8'],
    nebulaTint: [54, 126, 206],
    nebulaWarm: [108, 180, 240],
    bgDeep: '#050b1a',
    bgMid: '#0b1834',
    drawTextDark: '#175a8a',
    drawTextMid: '#3f8ec4',
    drawTextSoft: 'rgba(72, 152, 208, 0.46)',
    pencilBody1: '#9ee0ff',
    pencilBody2: '#4697d1',
  },
  purple: {
    id: 'purple',
    name: '星云幻紫',
    swatch: 'radial-gradient(circle at 32% 30%, #ebd6ff 0%, #b785f0 55%, #6f42b0 100%)',
    accent: '#c496ff',
    accentStrong: '#b982ff',
    accentSoft: 'rgba(196, 150, 255, 0.22)',
    accentBorder: 'rgba(196, 150, 255, 0.68)',
    wordColors: ['#dfc2ff', '#f5c6ff', '#c4a8ff', '#ffe2b8', '#efe0ff', '#d4a6ff'],
    heartColors: ['#af78eb', '#d2aef7', '#df88eb', '#e8d0fa', '#f3e6ff'],
    ringColor: '#d9b5ff',
    fireworkColors: ['#f8ecff', '#d7a6ff', '#ffb8e8', '#ffffff', '#ffe4b0'],
    nebulaTint: [122, 68, 212],
    nebulaWarm: [188, 102, 232],
    bgDeep: '#080518',
    bgMid: '#180d36',
    drawTextDark: '#5b2899',
    drawTextMid: '#8a54cc',
    drawTextSoft: 'rgba(144, 96, 208, 0.48)',
    pencilBody1: '#d1a6ff',
    pencilBody2: '#8a4fd4',
  }
};

const FESTIVAL_PRESETS = {
  romance: {
    id: 'romance',
    name: '浪漫表白',
    envelopeTitle: '是否要收下这份专属心动？',
    letterTag: 'LOVE LETTER',
    letterLines: [
      '见字如晤。',
      '星河滚烫，你是人间理想，',
      '往后朝夕，四季温柔，',
      '想把所有的偏爱都留给你。'
    ],
    phrases: [
      '满眼都是你', '余生请多指教', '你是我的星河', '偏爱只给你', '想见你呀',
      '心动不止今天', '岁岁年年在一起', '温柔且坚定', '山海皆可平', '与你共赴浪漫',
      '世界很吵你很甜', '晚风也很温柔', '好好爱自己', '别熬夜', '早点休息',
      '今天也很想你', '保持微笑呀', '一切都会变好的', '我的小幸运', '期待下一次见面',
      '所求皆如愿', '平安喜乐', '星辰大海都是你', '朝朝暮暮', '一直陪着你'
    ]
  },
  solstice: {
    id: 'solstice',
    name: '冬至暖意',
    envelopeTitle: '是否要收下这份冬日暖意？',
    letterTag: 'WINTER LETTER',
    letterLines: [
      '冬至大如年，人间小团圆。',
      '愿这漫长冬夜里，',
      '灯火可亲，三餐温暖，',
      '所有美好如期而至。'
    ],
    phrases: [
      '冬至快乐呀', '记得吃饺子', '添衣保暖', '冬日暖阳', '岁寒情暖',
      '长安宁，多喜乐', '平安喜乐', '灯火可亲', '温暖过冬', '别熬夜',
      '早点休息', '照顾好自己', '好好吃饭', '愿所有烦恼都消失', '万事胜意',
      '保持好心情', '一切都会变好的', '保持微笑呀', '顺顺利利', '期待春天',
      '未来可期', '岁岁常欢愉', '人间烟火气', '温暖常伴'
    ]
  },
  christmas: {
    id: 'christmas',
    name: '圣诞奇遇',
    envelopeTitle: '是否要收下这份圣诞的礼物？',
    letterTag: 'CHRISTMAS LETTER',
    letterLines: [
      'Merry Christmas.',
      '愿冬夜的雪花与星光，',
      '捎去我藏在心底的祝福，',
      '平安喜乐，万事胜意。'
    ],
    phrases: [
      '圣诞快乐呀', '平安夜快乐', '平安喜乐', '星光落满肩', '冬夜奇遇',
      '圣诞老人偏爱你', '苹果甜甜的', '雪花落下来啦', '所求皆如愿', '多喜乐，长安宁',
      '好运连连', '梦想成真', '一切都会变好的', '保持微笑呀', '照顾好自己',
      '别熬夜', '早点休息', '温暖常在', '岁岁常欢愉', '期待下一次见面',
      '万事皆胜意', '浪漫满屋', '好好爱自己', '要相信自己奥'
    ]
  },
  newyear: {
    id: 'newyear',
    name: '跨年元旦',
    envelopeTitle: '是否要收下这份新年礼物？',
    letterTag: 'NEW YEAR LETTER',
    letterLines: [
      '写给我的女孩，蓓蓓：',
      '',
      '2026 快要翻篇了，',
      '今年走过很多路，',
      '也遇到过很多疲惫的时刻，',
      '但只要回头看见你在，',
      '心里就一下子有了底气。',
      '',
      '我好像不太擅长说漂亮话，',
      '可这一年里每一次开心、',
      '每一个想分享的瞬间，',
      '我第一个想到的，始终是你。',
      '',
      '谢谢你那么温柔地接住我，',
      '陪我把平淡无奇的日子，',
      '过成了值得回味的时光。',
      '',
      '新的一年，',
      '不用急着变得多厉害，',
      '累了就往我怀里躲一躲，',
      '委屈了就第一时间告诉我。',
      '你只管做你自己，',
      '剩下的，有我陪你一起扛。',
      '',
      '2027，你好。',
      '烟火会落，时间会走，',
      '但我对你的偏爱不会过期。',
      '往后每一个跨年，',
      '我都想牵着你的手，',
      '岁岁年年，一直是你。'
    ],
    phrases: [
      '2027你好', '蓓蓓新年快乐', '新年快乐呀', '跨年快乐', '新岁启封', '万象更新',
      '烟火向星辰', '所求皆如愿', '万事皆胜意', '岁岁常欢愉', '年年有今日',
      '岁岁有今朝', '多喜乐，长安宁', '平安喜乐', '顺顺利利', '好运连连',
      '前程似锦', '未来可期', '梦想成真', '所行化坦途', '奔赴下一场山海',
      '暴富暴美', '一切都会变好的', '愿所有烦恼都消失', '保持微笑呀', '保持好心情',
      '要相信自己奥', '好好爱自己', '照顾好自己', '别熬夜', '早点休息',
      '好好吃饭', '有你在真好', '要一直开心呀', '一起看烟花'
    ]
  },
  birthday: {
    id: 'birthday',
    name: '生日快乐',
    envelopeTitle: '是否要收下这份生日惊喜？',
    letterTag: 'BIRTHDAY LETTER',
    letterLines: [
      '祝你生日快乐。',
      '又长大了一岁，依然闪闪发光，',
      '愿你永远自由热烈，',
      '被世界温柔以待，所愿皆成真。'
    ],
    phrases: [
      '生日快乐呀', '年年有今日', '岁岁有今朝', '永远十八岁', '闪闪发光呀',
      '所求皆如愿', '梦想成真', '暴富暴美', '自由且热烈', '平安喜乐',
      '顺顺利利', '好运连连', '前程似锦', '未来可期', '保持微笑呀',
      '保持好心情', '好好爱自己', '照顾好自己', '别熬夜', '早点休息',
      '愿所有烦恼都消失', '一切都会变好的', '被爱包围', '岁岁常欢愉'
    ]
  },
  qixi: {
    id: 'qixi',
    name: '七夕情人节',
    envelopeTitle: '是否要收下这份心动礼物？',
    letterTag: 'QIXI LETTER',
    letterLines: [
      '银河鹊桥，星光漫漫。',
      '何其有幸，岁岁并进，',
      '愿我们朝朝暮暮，',
      '不止七夕，更在朝夕。'
    ],
    phrases: [
      '七夕快乐呀', '不止七夕更在朝夕', '满眼都是你', '星河为你而来', '鹊桥相会',
      '你是人间星光', '偏爱与例外', '浪漫永不落幕', '一直在一起', '想你每一天',
      '岁岁常欢愉', '所求皆如愿', '平安喜乐', '期待下一次见面', '好好爱自己',
      '照顾好自己', '保持微笑呀', '别熬夜', '早点休息', '一切都会变好的',
      '世界因你温柔', '心动永恒', '与你共赴山海', '余生皆是你'
    ]
  }
};

const CLASSIC_DRAW_COLORS = [
  { id: 'classic-blush', name: '樱雪浅粉', bg: ['#fff8f2', '#f7d2df', '#ebb4c9'], light: true },
  { id: 'classic-midnight', name: '星绒午夜', bg: ['#1c1138', '#110a24', '#080514'], light: false },
  { id: 'classic-amber', name: '流金暖纸', bg: ['#fffaf0', '#f7dfb9', '#e8c18c'], light: true },
  { id: 'classic-indigo', name: '极光幽蓝', bg: ['#122645', '#0b1830', '#060c1b'], light: false },
];

const DEFAULT_CONFIG = {
  preset: 'newyear',
  theme: 'rose',
  to: '蓓蓓',
  from: '一直陪在你身边的我',
  envelopeTitle: '是否要收下这份新年礼物？',
  letterLines: FESTIVAL_PRESETS.newyear.letterLines.join('\n'),
  customPhrases: '',
  roamMode: 'orbit', // Default to 'orbit' so the central glowing 3D particle heart & Saturn rings appear immediately!
  atmosphere: 'meteor', // 'romantic' | 'snow' | 'meteor'
  drawBg: 'sakura', // 'whale' | 'lantern' | 'sakura' | 'classic-*'
  density: 1.0,
  speed: 1.0,
  particleBoost: 1.0,
  fontScale: 1.0,
  autoRotate: true,
};

function encodeShareConfig(cfg) {
  // Compact delta encoding: only include non-default fields so share URLs & QR codes stay short and crisp!
  const preset = FESTIVAL_PRESETS[cfg.preset] || FESTIVAL_PRESETS.newyear;
  const payload = {};
  if (cfg.preset !== DEFAULT_CONFIG.preset) payload.p = cfg.preset;
  if (cfg.theme !== DEFAULT_CONFIG.theme) payload.t = cfg.theme;
  if (cfg.to && cfg.to !== DEFAULT_CONFIG.to) payload.to = cfg.to;
  if (cfg.from && cfg.from !== DEFAULT_CONFIG.from) payload.fr = cfg.from;
  if (cfg.envelopeTitle && cfg.envelopeTitle !== preset.envelopeTitle) payload.et = cfg.envelopeTitle;
  if (cfg.letterLines && cfg.letterLines.trim() !== preset.letterLines.join('\n')) payload.ll = cfg.letterLines.trim();
  if (cfg.customPhrases && cfg.customPhrases.trim()) payload.cp = cfg.customPhrases.trim();
  if (cfg.roamMode !== DEFAULT_CONFIG.roamMode) payload.rm = cfg.roamMode;
  if (cfg.atmosphere !== DEFAULT_CONFIG.atmosphere) payload.at = cfg.atmosphere;
  if (cfg.drawBg !== DEFAULT_CONFIG.drawBg) payload.db = cfg.drawBg;
  if (Object.keys(payload).length === 0) return '';
  try {
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch (e) {
    return '';
  }
}

function decodeShareConfig() {
  const merged = { ...DEFAULT_CONFIG };
  try {
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash || '';
    const m = hash.match(/c=([A-Za-z0-9\-_]+)/);
    const code = m ? m[1] : params.get('c');
    if (code) {
      let b64 = code.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const obj = JSON.parse(new TextDecoder().decode(bytes));
      if (obj.p && FESTIVAL_PRESETS[obj.p]) {
        merged.preset = obj.p;
        merged.envelopeTitle = FESTIVAL_PRESETS[obj.p].envelopeTitle;
        merged.letterLines = FESTIVAL_PRESETS[obj.p].letterLines.join('\n');
      }
      if (obj.t && THEMES[obj.t]) merged.theme = obj.t;
      if (typeof obj.to === 'string' && obj.to.trim()) merged.to = obj.to.trim();
      if (typeof obj.fr === 'string' && obj.fr.trim()) merged.from = obj.fr.trim();
      if (typeof obj.et === 'string' && obj.et.trim()) merged.envelopeTitle = obj.et.trim();
      if (typeof obj.ll === 'string' && obj.ll.trim()) merged.letterLines = obj.ll.trim();
      if (typeof obj.cp === 'string') merged.customPhrases = obj.cp;
      if (obj.rm) merged.roamMode = obj.rm;
      if (obj.at) merged.atmosphere = obj.at;
      if (obj.db) merged.drawBg = obj.db;
    }
    if (params.get('to')) merged.to = params.get('to');
    if (params.get('from')) merged.from = params.get('from');
    if (params.get('theme') && THEMES[params.get('theme')]) merged.theme = params.get('theme');
    if (params.get('preset') && FESTIVAL_PRESETS[params.get('preset')]) {
      merged.preset = params.get('preset');
      merged.envelopeTitle = FESTIVAL_PRESETS[merged.preset].envelopeTitle;
      merged.letterLines = FESTIVAL_PRESETS[merged.preset].letterLines.join('\n');
    }
  } catch (e) {
    // fallback gracefully to defaults
  }
  return merged;
}
