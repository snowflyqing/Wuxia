import { ActorEntity, BossStyle, EnemyArchetype, SectId } from '../types';

export type PixelSpriteKey =
  | 'sect_huashan'
  | 'sect_wudang'
  | 'sect_gaibang'
  | 'sect_emei'
  | 'enemy_bandit'
  | 'enemy_assassin'
  | 'enemy_charger'
  | 'boss_zuoleng'
  | 'boss_meichaofeng'
  | 'boss_qiuqianren'
  | 'boss_xiexun';

export interface PixelSpriteTemplate {
  key: PixelSpriteKey;
  label: string;
  pixelSize: number;
  width: number;
  height: number;
  anchorY: number; // fraction from top (0..1) aligned to actor ground shadow center
  palette: Record<string, string>;
  frames: [string[], string[]];
}

// Shared human & ink tones (can be overridden per character palette)
const COMMON_PALETTE: Record<string, string> = {
  s: '#eec49b', // skin highlight
  S: '#d6a173', // skin shadow
  e: '#181e1c', // eye
  w: '#f4efe2', // off-white cloth/highlight
  W: '#cfd6cf', // light silver-grey cloth shadow
  g: '#e8bd63', // bright gold
  G: '#b3822e', // dark gold/bronze
  b: '#221c18', // dark leather boot
  B: '#3a3028', // boot highlight
  h: '#1d1c21', // raven black hair
  H: '#383640', // hair highlight
  r: '#b9382c', // cinnabar crimson
  R: '#7d2018', // deep crimson shadow
  d: '#573a25', // wood/hilt brown
  D: '#362214', // dark wood
};

function makeFrames(bodyRows: string[], legsA: string[], legsB: string[]): [string[], string[]] {
  return [
    [...bodyRows, ...legsA],
    [...bodyRows, ...legsB],
  ];
}

export const PIXEL_SPRITES: Record<PixelSpriteKey, PixelSpriteTemplate> = {
  // 1. 华山派 · 君子剑宗 — 青衫斗笠剑客（宽檐斗笠 + 藏青剑袍 + 金丝束带 + 背负青锋）
  sect_huashan: {
    key: 'sect_huashan',
    label: '华山青衫剑客',
    pixelSize: 2.9,
    width: 16,
    height: 20,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      t: '#d8bc7d', // straw hat light
      T: '#ab8c4d', // straw hat woven rib
      c: '#3a5c78', // Huashan azure-navy robe highlight
      C: '#243a4e', // robe shadow
      i: '#dceeff', // sword sheath glint
    },
    frames: makeFrames(
      [
        '.......gg.......',
        '.....ttTTtt.....',
        '...ttTTTTTTtt...',
        '.ttTTTTTTTTTTtt.',
        '...hhsssssshh..i',
        '...hheswwsehh.i.',
        '....ssSSSSss.d..',
        '...cCCCCCCCCc...',
        '..ccCCggggCCcc..',
        '..cCCCcggcCCCc..',
        '.scCCCcggcCCCcs.',
        '.s.CCCggggCCC.s.',
        '...CCCgCCgCCC...',
        '...CCCCCCCCCC...',
        '...CCcCCCCcCC...',
      ],
      [
        '...CCc....cCC...',
        '...CC......CC...',
        '...bb......bb...',
        '..BBb......bBB..',
        '................',
      ],
      [
        '...CCc....cCC...',
        '..CC........CC..',
        '..bb........bb..',
        '.BBb........bBB.',
        '................',
      ]
    ),
  },

  // 2. 武当派 · 太极玄门 — 莲冠鹤袖道长（莲花道冠 + 飘带 + 太极阴阳道袍 + 碧玉佩）
  sect_wudang: {
    key: 'sect_wudang',
    label: '武当玄门道长',
    pixelSize: 2.9,
    width: 16,
    height: 20,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      q: '#53b597', // jade taiji trim
      Q: '#2f7a64', // deep jade
      t: '#2c4848', // Taoist teal robe light
      T: '#1d3030', // Taoist teal dark
    },
    frames: makeFrames(
      [
        '......gggg......',
        '.....hhgghh.....',
        '...whhhhhhhhw...',
        '..w..ssssss..w..',
        '....hsessesh....',
        '....sswwwwss....',
        '.....swWWws.....',
        '...wwTTTTTTtt...',
        '..wwwTTqqTTttt..',
        '.wwwwTqwWqTtttt.',
        '.swwTTqWWqTTtts.',
        '..w.TTqqqqTT.t..',
        '...tTTTqqTTTt...',
        '...tTTTTTTTTt...',
        '...ttTTTTTTtt...',
      ],
      [
        '...ww......TT...',
        '...wW......Tt...',
        '...bb......bb...',
        '..BBb......bBB..',
        '................',
      ],
      [
        '...ww......TT...',
        '..wW........Tt..',
        '..bb........bb..',
        '.BBb........bBB.',
        '................',
      ]
    ),
  },

  // 3. 丐帮 · 义薄云天 — 豪迈布衣帮主（冲天乱发 + 朱红抹额 + 补丁百衲衣 + 朱红酒葫芦）
  sect_gaibang: {
    key: 'sect_gaibang',
    label: '丐帮豪迈帮主',
    pixelSize: 2.9,
    width: 16,
    height: 20,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      f: '#705840', // hemp vest light
      F: '#4a3929', // hemp vest shadow
      p: '#8c7254', // stitched cloth patch
      o: '#e09b3d', // amber gourd highlight
    },
    frames: makeFrames(
      [
        '....hh.hh.hh....',
        '...hHHHHHHHHh...',
        '...rrrrrrrrrr...',
        '...hsssssssshh..',
        '...hseSSSSesh...',
        '....ssSSSSss....',
        '...ffFFFFFFff...',
        '..sfFFrrFFppfs..',
        '.ssfFFrrFFFFfss.',
        '.ss.FpFFooFF.ss.',
        '....FFoGGooF....',
        '...fFFrrrrFFf...',
        '...fFFFFpFFFf...',
        '...fFFFFFFFFf...',
        '...ffFFFFFFff...',
      ],
      [
        '...FF......FF...',
        '...SS......SS...',
        '...bb......bb...',
        '..BBb......bBB..',
        '................',
      ],
      [
        '...FF......FF...',
        '..SS........SS..',
        '..bb........bb..',
        '.BBb........bBB.',
        '................',
      ]
    ),
  },

  // 4. 峨眉派 · 金顶佛光 — 清雅莲华女侠（金簪玉鬓 + 月白广袖 + 绯霞长裙）
  sect_emei: {
    key: 'sect_emei',
    label: '峨眉莲华女侠',
    pixelSize: 2.9,
    width: 16,
    height: 20,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      f: '#fbe0c8', // fair porcelain skin
      k: '#f29ea6', // soft rosy cheek blush
      m: '#d64f68', // lotus crimson silk
      M: '#91293d', // deep crimson fold
      p: '#f7cad4', // sakura silk sleeve & ribbon
      P: '#e098aa', // silk shade
    },
    frames: makeFrames(
      [
        '......ghhg......',
        '....ggHHHHgg....',
        '...hhHHHHHHhh...',
        '...hHffffffHh...',
        '...hfeffffefh...',
        '...hhkffffkhh...',
        '....hfwwwwfh....',
        '..ppwwwmmwwwpp..',
        '.pppwwmmmmwwppp.',
        '.sp.wwmggmww.ps.',
        '..p..mMMMMm..p..',
        '..p.mMMppMMm.p..',
        '...mmMMppMMmm...',
        '...mMMMppMMMm...',
        '..mmMMMppMMMmm..',
      ],
      [
        '..ppMMMwwMMMpp..',
        '....mM....Mm....',
        '....wM....Mw....',
        '................',
        '................',
      ],
      [
        '..ppMMMwwMMMpp..',
        '...mM......Mm...',
        '...wM......Mw...',
        '................',
        '................',
      ]
    ),
  },

  // Enemy 1: 山贼喽啰 — 裹头布巾 + 褐红短褂 + 粗布绑腿
  enemy_bandit: {
    key: 'enemy_bandit',
    label: '绿林山贼',
    pixelSize: 2.8,
    width: 16,
    height: 20,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      v: '#6e3b32', // bandit vest
      V: '#47231d', // vest dark
      k: '#9c7853', // tan cloth wraps
    },
    frames: makeFrames(
      [
        '.....rrrrrr.....',
        '...rrRRRRRRrr...',
        '...rrrrrrrrrr..r',
        '...hsssssssshh..',
        '...hseSSSSesh...',
        '....ssSSSSss....',
        '...vVVVVVVVVv...',
        '..svVVkkVVkkVs..',
        '..svVVVVVVVVVs..',
        '..s.VVggggVV.s..',
        '....VVVVVVVV....',
        '...kVVVVVVVVk...',
        '...kVVVVVVVVk...',
        '...kkVVVVVVkk...',
        '...kk......kk...',
      ],
      [
        '...kk......kk...',
        '...bb......bb...',
        '..BBb......bBB..',
        '................',
        '................',
      ],
      [
        '..kk........kk..',
        '..bb........bb..',
        '.BBb........bBB.',
        '................',
        '................',
      ]
    ),
  },

  // Enemy 2: 黑衣刺客 — 蒙面夜行兜帽 + 暗灰护肩 + 红目寒芒
  enemy_assassin: {
    key: 'enemy_assassin',
    label: '夜行刺客',
    pixelSize: 2.8,
    width: 16,
    height: 20,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      n: '#2b3940', // dark steel cloth
      N: '#172024', // midnight cloth
      x: '#ff5d4d', // glaring crimson eye glint
    },
    frames: makeFrames(
      [
        '.....nNNNNn.....',
        '....nNNNNNNn....',
        '...nNNNNNNNNn...',
        '...nNNssssNNn...',
        '...nNxSSSSxNn...',
        '...nNNNNNNNNn...',
        '...rRRRRRRRRr...',
        '..nNNNNrrNNNNn..',
        '..nNNNrrrrNNNn..',
        '.nNNNNNrrNNNNNn.',
        '.N.NNNNNNNNNN.N.',
        '...NNNNrrNNNN...',
        '...nNNNNNNNNn...',
        '...nNNNNNNNNn...',
        '...nn......nn...',
      ],
      [
        '...NN......NN...',
        '...bb......bb...',
        '..bb........bb..',
        '................',
        '................',
      ],
      [
        '..NN........NN..',
        '..bb........bb..',
        '.bb..........bb.',
        '................',
        '................',
      ]
    ),
  },

  // Enemy 3: 铁甲力士 — 铁盔铜角 + 宽厚重甲肩铠 + 战裙重靴
  enemy_charger: {
    key: 'enemy_charger',
    label: '铁甲重卫',
    pixelSize: 3.1,
    width: 16,
    height: 20,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      a: '#6d777e', // iron armor highlight
      A: '#40484e', // iron armor shadow
      m: '#c9883b', // bronze trim
    },
    frames: makeFrames(
      [
        '...g........g...',
        '..gAAaAAAAaAAg..',
        '...aAAAAAAAAa...',
        '...AAssssssAA...',
        '...AseSSSSesA...',
        '...AAmmAAmmAA...',
        '.mmAAAAAAAAAAmm.',
        'maaaAAmmmmAAaaam',
        'mAAAaAmggmAaAAAm',
        '.AA.AAmmmmAA.AA.',
        '....AAAAAAAA....',
        '...mAAAAAAAAm...',
        '...AAAAAAAAmm...',
        '...aAAAAAAAAa...',
        '...AA......AA...',
      ],
      [
        '...AA......AA...',
        '...bb......bb...',
        '..BBb......bBB..',
        '................',
        '................',
      ],
      [
        '..AA........AA..',
        '..bb........bb..',
        '.BBb........bBB.',
        '................',
        '................',
      ]
    ),
  },

  // Boss 1: 天魔长老 · 左冷 — 寒铁斗笠 + 冰蓝肩甲 + 玄魔寒衣
  boss_zuoleng: {
    key: 'boss_zuoleng',
    label: '天魔长老·左冷',
    pixelSize: 3.3,
    width: 18,
    height: 22,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      i: '#7ee6ff', // frost crystal highlight
      I: '#2d7a96', // frost deep cyan
      k: '#263440', // dark iron-slate hat & robe
      K: '#141d24', // shadow
    },
    frames: makeFrames(
      [
        '........ii........',
        '.....kkkIIkkk.....',
        '...kkKKKKKKKKkk...',
        '.kkKKKKKKKKKKKKkk.',
        '....hhsssssshh....',
        '....hhsissishh....',
        '.....ssSSSSss.....',
        '..iiKKKKKKKKKKii..',
        '.iIIKKKiiiiKKKIIi.',
        '.iKKKIKiWWiKIKKKi.',
        '..KK.KKiiiiKK.KK..',
        '....KKKKggKKKK....',
        '....KKKKKKKKKK....',
        '...kkKKKKKKKKkk...',
        '...kkKKKiiKKKkk...',
        '...kkKKKKKKKKkk...',
      ],
      [
        '....KKK....KKK....',
        '....KK......KK....',
        '....bb......bb....',
        '...BBb......bBB...',
        '..................',
        '..................',
      ],
      [
        '....KKK....KKK....',
        '...KK........KK...',
        '...bb........bb...',
        '..BBb........bBB..',
        '..................',
        '..................',
      ]
    ),
  },

  // Boss 2: 落英毒医 · 梅超风 — 披散乌发玉簪 + 幽紫裂帛披风 + 九阴毒光双目
  boss_meichaofeng: {
    key: 'boss_meichaofeng',
    label: '落英毒医·梅超风',
    pixelSize: 3.2,
    width: 18,
    height: 22,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      v: '#9452a8', // plum violet cloth
      V: '#4b2359', // deep violet shadow
      p: '#f5b8d8', // jade-pink hairpin / poison highlight
      x: '#d57bff', // eerie violet eye
    },
    frames: makeFrames(
      [
        '......hhhhhh......',
        '....hhhhhhhhhh....',
        '..pphHHHHHHHHhpp..',
        '...hhhsssssshhh...',
        '...hhhsxssxshhh...',
        '...hhhsSSSSshhh...',
        '...hhVVVVVVVVhh...',
        '..vvVVVppppVVVvv..',
        '.svVVVpVVVVpVVVvs.',
        '.s.vVVVppppVVVv.s.',
        '...VVVVVVVVVVVV...',
        '..vVVVVpVVpVVVVv..',
        '..vVVVVVVVVVVVVv..',
        '..VVVV.VVVV.VVVV..',
        '..vVV..VVVV..VVv..',
        '..vV....VV....Vv..',
      ],
      [
        '....VV......VV....',
        '....bb......bb....',
        '...pp........pp...',
        '..................',
        '..................',
        '..................',
      ],
      [
        '...VV........VV...',
        '...bb........bb...',
        '..pp..........pp..',
        '..................',
        '..................',
        '..................',
      ]
    ),
  },

  // Boss 3: 铁掌帮主 · 裘千仞 — 铁面银髯 + 赤金敞胸武袍 + 灼热铁砂巨臂
  boss_qiuqianren: {
    key: 'boss_qiuqianren',
    label: '铁掌帮主·裘千仞',
    pixelSize: 3.3,
    width: 18,
    height: 22,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      f: '#ff9642', // glowing molten iron-sand palm
      F: '#c44b1d', // ember dark
      k: '#4a2621', // dark maroon robe
      K: '#2e1613', // shadow
    },
    frames: makeFrames(
      [
        '.....rrrrrrrr.....',
        '....hHHHHHHHHh....',
        '....hsssssssshh...',
        '....hseSSSSeshh...',
        '....sWWSSSSWWs....',
        '.....WWWWWWWW.....',
        '..rrKKKKKKKKKKrr..',
        '.rKKKssGGGGssKKKr.',
        '.fKKssGGffGGssKKf.',
        '.Ff.KKGGGGGGKK.fF.',
        '....KKKKKKKKKK....',
        '....KKKrrrrKKK....',
        '...kKKKKKKKKKKk...',
        '...kKKKKKKKKKKk...',
        '...kkKKKKKKKKkk...',
        '....KK......KK....',
      ],
      [
        '....KK......KK....',
        '....bb......bb....',
        '...BBb......bBB...',
        '..................',
        '..................',
        '..................',
      ],
      [
        '...KK........KK...',
        '...bb........bb...',
        '..BBb........bBB..',
        '..................',
        '..................',
        '..................',
      ]
    ),
  },

  // Boss 4: 金毛狮王 · 谢逊 — 狂放金狮鬃发 + 黄金虎纹战铠 + 明教圣火袍
  boss_xiexun: {
    key: 'boss_xiexun',
    label: '金毛狮王·谢逊',
    pixelSize: 3.4,
    width: 18,
    height: 22,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      l: '#f5cb5c', // bright golden lion mane
      L: '#c28823', // deep gold mane
      a: '#59331d', // tiger-bronze armor
      A: '#331b0e', // dark armor
    },
    frames: makeFrames(
      [
        '..l..ll..ll..ll..l',
        '.llLLLllllllLLLll.',
        '.lLLssssssssssLLl.',
        '.lLssrrSSSSrrssLl.',
        '.lLLsSSSSSSSSsLLl.',
        '..llLLllllllLLll..',
        '.ggAAAAAAAAAAAAgg.',
        'gllAAAggggggAAAllg',
        'gAAaAAgGGGGgAAaAAg',
        '.AA.AAggggggAA.AA.',
        '...rrAAAAAAAArr...',
        '...rAAAAAAAAAArr..',
        '...AAAAAAAAAAAA...',
        '...lAAAAAAAAAAAl..',
        '...lAAAA..AAAAl...',
        '....AAA....AAA....',
      ],
      [
        '....AA......AA....',
        '....bb......bb....',
        '...ggb......bgg...',
        '..................',
        '..................',
        '..................',
      ],
      [
        '...AA........AA...',
        '...bb........bb...',
        '..ggb........bgg..',
        '..................',
        '..................',
        '..................',
      ]
    ),
  },
};

export function resolveBossSpriteKey(bossStyle?: BossStyle): PixelSpriteKey {
  switch (bossStyle) {
    case 'fan_darts':
      return 'boss_meichaofeng';
    case 'rush_slam':
      return 'boss_qiuqianren';
    case 'nova_burst':
      return 'boss_xiexun';
    case 'heavy_slash':
    default:
      return 'boss_zuoleng';
  }
}

export function resolveSectSpriteKey(sectId?: SectId): PixelSpriteKey {
  switch (sectId) {
    case 'wudang':
      return 'sect_wudang';
    case 'gaibang':
      return 'sect_gaibang';
    case 'emei':
      return 'sect_emei';
    case 'huashan':
    default:
      return 'sect_huashan';
  }
}

export function resolveEnemySpriteKey(
  archetype?: EnemyArchetype,
  bossStyle?: BossStyle
): PixelSpriteKey {
  if (archetype === 'elder_boss') return resolveBossSpriteKey(bossStyle);
  if (archetype === 'assassin') return 'enemy_assassin';
  if (archetype === 'charger') return 'enemy_charger';
  return 'enemy_bandit';
}

export function resolveActorSpriteKey(actor: Pick<ActorEntity, 'isPlayer' | 'isRemote' | 'sectId' | 'archetype' | 'bossStyle'>): PixelSpriteKey {
  if (actor.isPlayer || actor.isRemote) {
    return resolveSectSpriteKey(actor.sectId);
  }
  return resolveEnemySpriteKey(actor.archetype, actor.bossStyle);
}

const bakedSpriteCache = new Map<string, HTMLCanvasElement>();

function bakePixelSpriteCanvas(
  tpl: PixelSpriteTemplate,
  frameIndex: 0 | 1,
  flashWhite: boolean
): HTMLCanvasElement {
  const cacheKey = `${tpl.key}_${frameIndex}_${flashWhite ? 'f' : 'n'}`;
  const existing = bakedSpriteCache.get(cacheKey);
  if (existing) return existing;

  const grid = tpl.frames[frameIndex];
  const pad = 1;
  const cols = tpl.width + pad * 2;
  const rows = tpl.height + pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const isFilled = (gx: number, gy: number): boolean => {
    if (gx < 0 || gy < 0 || gx >= tpl.width || gy >= tpl.height) return false;
    const ch = grid[gy]?.[gx];
    return Boolean(ch && ch !== '.');
  };

  // Pass 1: automatic 1px pixel-art ink outline around opaque pixels
  ctx.fillStyle = flashWhite ? '#ffffff' : '#111615';
  for (let gy = -1; gy <= tpl.height; gy++) {
    for (let gx = -1; gx <= tpl.width; gx++) {
      if (isFilled(gx, gy)) continue;
      if (
        isFilled(gx - 1, gy) ||
        isFilled(gx + 1, gy) ||
        isFilled(gx, gy - 1) ||
        isFilled(gx, gy + 1)
      ) {
        ctx.fillRect(gx + pad, gy + pad, 1, 1);
      }
    }
  }

  // Pass 2: crisp painted pixels
  for (let gy = 0; gy < tpl.height; gy++) {
    const row = grid[gy] ?? '';
    for (let gx = 0; gx < tpl.width; gx++) {
      const ch = row[gx];
      if (!ch || ch === '.') continue;
      const col = flashWhite ? '#fff6e0' : (tpl.palette[ch] ?? '#ff00ff');
      ctx.fillStyle = col;
      ctx.fillRect(gx + pad, gy + pad, 1, 1);
    }
  }

  bakedSpriteCache.set(cacheKey, canvas);
  return canvas;
}

export function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  key: PixelSpriteKey,
  options: {
    x?: number;
    y?: number;
    facingRight?: boolean;
    frame?: 0 | 1;
    flashWhite?: boolean;
    scaleMult?: number;
  } = {}
): void {
  const tpl = PIXEL_SPRITES[key];
  const frame = options.frame ?? 0;
  const flashWhite = options.flashWhite ?? false;
  const baked = bakePixelSpriteCanvas(tpl, frame, flashWhite);
  const scale = tpl.pixelSize * (options.scaleMult ?? 1);
  const drawW = baked.width * scale;
  const drawH = baked.height * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (options.x !== undefined || options.y !== undefined) {
    ctx.translate(options.x ?? 0, options.y ?? 0);
  }
  if (options.facingRight === false) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(baked, -drawW * 0.5, -drawH * tpl.anchorY, drawW, drawH);
  ctx.restore();
}
