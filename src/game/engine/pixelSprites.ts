import { ActorEntity, BossStyle, EnemyArchetype, SectId } from '../types';

export type PixelSpriteKey =
  | 'sect_huashan'
  | 'sect_wudang'
  | 'sect_gaibang'
  | 'sect_emei'
  | 'enemy_bandit'
  | 'enemy_assassin'
  | 'enemy_charger'
  | 'enemy_peach_bandit'
  | 'enemy_peach_assassin'
  | 'enemy_peach_charger'
  | 'enemy_juxian_bandit'
  | 'enemy_juxian_assassin'
  | 'enemy_juxian_charger'
  | 'enemy_bright_bandit'
  | 'enemy_bright_assassin'
  | 'enemy_bright_charger'
  | 'enemy_blackwood_bandit'
  | 'enemy_blackwood_assassin'
  | 'enemy_blackwood_charger'
  | 'enemy_shaolin_bandit'
  | 'enemy_shaolin_assassin'
  | 'enemy_shaolin_charger'
  | 'boss_zuoleng'
  | 'boss_meichaofeng'
  | 'boss_qiuqianren'
  | 'boss_xiexun'
  | 'boss_dongfang'
  | 'boss_saodi'
  | 'boss_yucanghai'
  | 'boss_yuebuqun'
  | 'boss_ouyangke'
  | 'boss_ouyangfeng'
  | 'boss_murongfu'
  | 'boss_dingchunqiu'
  | 'boss_luzhangke'
  | 'boss_chengkun'
  | 'boss_tongbaixiong'
  | 'boss_renwoxing'
  | 'boss_jiumozhi'
  | 'boss_murongbo';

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
  // 1. 苍岳剑宗 · 青锋孤诣 — 青衫斗笠剑客（宽檐斗笠 + 藏青剑袍 + 金丝束带 + 背负青锋）
  sect_huashan: {
    key: 'sect_huashan',
    label: '苍岳青衫剑客',
    pixelSize: 2.9,
    width: 16,
    height: 20,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      t: '#d8bc7d', // straw hat light
      T: '#ab8c4d', // straw hat woven rib
      c: '#3a5c78', // Cangyue azure-navy robe highlight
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

  // 2. 栖云观 · 太虚玄门 — 莲冠鹤袖道长（莲花道冠 + 飘带 + 阴阳道袍 + 碧玉佩）
  sect_wudang: {
    key: 'sect_wudang',
    label: '栖云玄门道长',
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

  // 3. 四海帮 · 义薄云天 — 豪迈布衣帮主（冲天乱发 + 朱红抹额 + 补丁百衲衣 + 朱红酒葫芦）
  sect_gaibang: {
    key: 'sect_gaibang',
    label: '四海豪迈帮主',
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

  // 4. 绯莲阁 · 绯雪流光 — 清雅绯莲女侠（金簪玉鬓 + 月白广袖 + 绯霞长裙）
  sect_emei: {
    key: 'sect_emei',
    label: '绯莲女侠',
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

  // Boss 1: 玄霜盟主 · 厉寒洲 — 寒铁斗笠 + 冰蓝肩甲 + 玄霜寒衣
  boss_zuoleng: {
    key: 'boss_zuoleng',
    label: '玄霜盟主·厉寒洲',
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

  // Boss 2: 幽冥鬼爪 · 柳青煞 — 披散乌发玉簪 + 幽紫裂帛披风 + 冥寒毒光双目
  boss_meichaofeng: {
    key: 'boss_meichaofeng',
    label: '幽冥鬼爪·柳青煞',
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

  // Boss 3: 铁面拳魁 · 石震岳 — 乌铁全覆面具 + 琥珀双目 + 赤金武袍 + 灼热铁砂巨臂
  boss_qiuqianren: {
    key: 'boss_qiuqianren',
    label: '铁面拳魁·石震岳',
    pixelSize: 3.3,
    width: 18,
    height: 22,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      m: '#6d7782', // iron mask highlight
      M: '#3b424a', // iron mask dark gunmetal
      e: '#f5b841', // glowing amber eye slit
      f: '#ff9642', // glowing molten iron-sand palm
      F: '#c44b1d', // ember dark
      k: '#4a2621', // dark maroon robe
      K: '#2e1613', // shadow
    },
    frames: makeFrames(
      [
        '.....hhhhhhhh.....',
        '....hHHHHHHHHh....',
        '....hMMMMMMMMh....',
        '....hMmMMMMmMh....',
        '....MMeeMMeeMM....',
        '....MmMMMMMMmM....',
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

  // Boss 4: 赤发狂徒 · 雷吼天 — 狂放金狮鬃发 + 黄金虎纹战铠 + 赤霄圣火袍
  boss_xiexun: {
    key: 'boss_xiexun',
    label: '赤发狂徒·雷吼天',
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

  // Boss 5: 绯月教主 · 红拂夜 — 赤月金冠 + 绯黑锦袍 + 绯红绸绣飞针
  boss_dongfang: {
    key: 'boss_dongfang',
    label: '绯月教主·红拂夜',
    pixelSize: 3.3,
    width: 18,
    height: 22,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      q: '#d92b4c', // crimson imperial robe
      Q: '#6b1228', // deep crimson shadow
      k: '#26141f', // dark plum-black trim
      n: '#ff8fb1', // glowing embroidery needle
    },
    frames: makeFrames(
      [
        '......gg..gg......',
        '.....gGGggGGg.....',
        '....hHHHHHHHHh....',
        '....hhsssssshh....',
        '....hhseSSeshh....',
        '.....ssSSSSss.....',
        '..qqkQQggggQQkqq..',
        '.qQQQkkQqqQkkQQQq.',
        'n.QQqkkQggQkkqQQ.n',
        'n..qqQQQQQQQQqq..n',
        '..qQQQQggggQQQQq..',
        '..qQQqQkkggkQqQq..',
        '.qqQQQkQQQQkQQQqq.',
        '.qQQQ.kQQQQk.QQQq.',
        '.qQQ..QQQQQQ..QQq.',
        '..Q...QQ..QQ...Q..',
      ],
      [
        '....QQ......QQ....',
        '....bb......bb....',
        '...qqb......bqq...',
        '..................',
        '..................',
        '..................',
      ],
      [
        '...QQ........QQ...',
        '...bb........bb...',
        '..qqb........bqq..',
        '..................',
        '..................',
        '..................',
      ]
    ),
  },

  // Boss 6: 古刹守藏 · 玄尘子 — 白眉长髯 + 灰衲袈裟 + 竹帚金莲掌
  boss_saodi: {
    key: 'boss_saodi',
    label: '古刹守藏·玄尘子',
    pixelSize: 3.4,
    width: 18,
    height: 22,
    anchorY: 0.78,
    palette: {
      ...COMMON_PALETTE,
      c: '#8d877a', // patched grey-ochre robe
      C: '#575248', // robe shadow
      p: '#f7d868', // golden lotus palm glow
      t: '#a88342', // bamboo broom
    },
    frames: makeFrames(
      [
        '......ssssss......',
        '.....sSSSSSSs.....',
        '.....sWSSSSWs.....',
        '.....wwsewsww.....',
        '.....sWWWWWWs.....',
        '......WWWWWW......',
        '...rrCCCCCCCCrr...',
        '..rCCCRrrrrRCCCt..',
        '.prCCCrrggRRCCCt..',
        '.pp.CCCRrrRCCC.t..',
        '....CCCCggCCCC.t..',
        '....CCCCRRCCCC.t..',
        '...cCCCCCCCCCCtt..',
        '...cCCCCCCCCCctt..',
        '...ccCCCCCCCCcdt..',
        '....CCC....CCddd..',
      ],
      [
        '....CC......CC....',
        '....bb......bb....',
        '...BBb......bBB...',
        '..................',
        '..................',
        '..................',
      ],
      [
        '...CC........CC...',
        '...bb........bb...',
        '..BBb........bBB..',
        '..................',
        '..................',
        '..................',
      ]
    ),
  },

  // Populate themed enemy pixel-sprite fallbacks for Chapters 2-6
  enemy_peach_bandit: { key: 'enemy_peach_bandit', label: '绯樱水匪', pixelSize: 2.8, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, v: '#2b5f66', V: '#193b40', k: '#a88c5d', r: '#b9382c', R: '#7d2018' }, frames: makeFrames(['.....tttttt.....','...ttTTTTTTtt...','...tttttttttt...','...hsssssssshh..','...hseSSSSesh...','....ssSSSSss....','...vVVVVVVVVv...','..svVVkkVVkkVs..','..svVVVVVVVVVs..','..s.VVrrrrVV.s..','....VVVVVVVV....','...kVVVVVVVVk...','...kVVVVVVVVk...','...kkVVVVVVkk...','...kk......kk...'].map(r => r.replace(/t/g, 'k').replace(/T/g, 'd')), ['...kk......kk...','...bb......bb...','..BBb......bBB..','................','................'], ['..kk........kk..','..bb........bb..','.BBb........bBB.','................','................']) },
  enemy_peach_assassin: { key: 'enemy_peach_assassin', label: '迷香暗卫', pixelSize: 2.8, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, n: '#8f4775', N: '#4f2240', x: '#7ef2c8' }, frames: makeFrames(['.....nNNNNn.....','....nNNNNNNn....','...nNNNNNNNNn...','...nNNssssNNn...','...nNxSSSSxNn...','...nNNNNNNNNn...','...rRRRRRRRRr...','..nNNNNrrNNNNn..','..nNNNrrrrNNNn..','.nNNNNNrrNNNNNn.','.N.NNNNNNNNNN.N.','...NNNNrrNNNN...','...nNNNNNNNNn...','...nNNNNNNNNn...','...nn......nn...'], ['...NN......NN...','...bb......bb...','..bb........bb..','................','................'], ['..NN........NN..','..bb........bb..','.bb..........bb.','................','................']) },
  enemy_peach_charger: { key: 'enemy_peach_charger', label: '药傀力士', pixelSize: 3.1, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, a: '#5e7a48', A: '#364a28', m: '#b58d46' }, frames: makeFrames(['...g........g...','..gAAaAAAAaAAg..','...aAAAAAAAAa...','...AAssssssAA...','...AseSSSSesA...','...AAmmAAmmAA...','.mmAAAAAAAAAAmm.','maaaAAmmmmAAaaam','mAAAaAmggmAaAAAm','.AA.AAmmmmAA.AA.','....AAAAAAAA....','...mAAAAAAAAm...','...AAAAAAAAmm...','...aAAAAAAAAa...','...AA......AA...'], ['...AA......AA...','...bb......bb...','..BBb......bBB..','................','................'], ['..AA........AA..','..bb........bb..','.BBb........bBB.','................','................']) },

  enemy_juxian_bandit: { key: 'enemy_juxian_bandit', label: '山庄庄丁', pixelSize: 2.8, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, v: '#5e3326', V: '#381c14', k: '#8f6b4b' }, frames: makeFrames(['.....rrrrrr.....','...rrRRRRRRrr...','...rrrrrrrrrr..r','...hsssssssshh..','...hseSSSSesh...','....ssSSSSss....','...vVVVVVVVVv...','..svVVkkVVkkVs..','..svVVVVVVVVVs..','..s.VVggggVV.s..','....VVVVVVVV....','...kVVVVVVVVk...','...kVVVVVVVVk...','...kkVVVVVVkk...','...kk......kk...'], ['...kk......kk...','...bb......bb...','..BBb......bBB..','................','................'], ['..kk........kk..','..bb........bb..','.BBb........bBB.','................','................']) },
  enemy_juxian_assassin: { key: 'enemy_juxian_assassin', label: '裂风飞客', pixelSize: 2.8, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, n: '#5c262b', N: '#2e1215', x: '#ff9642' }, frames: makeFrames(['.....nNNNNn.....','....nNNNNNNn....','...nNNNNNNNNn...','...nNNssssNNn...','...nNxSSSSxNn...','...nNNNNNNNNn...','...rRRRRRRRRr...','..nNNNNrrNNNNn..','..nNNNrrrrNNNn..','.nNNNNNrrNNNNNn.','.N.NNNNNNNNNN.N.','...NNNNrrNNNN...','...nNNNNNNNNn...','...nNNNNNNNNn...','...nn......nn...'], ['...NN......NN...','...bb......bb...','..bb........bb..','................','................'], ['..NN........NN..','..bb........bb..','.bb..........bb.','................','................']) },
  enemy_juxian_charger: { key: 'enemy_juxian_charger', label: '铁甲门神', pixelSize: 3.1, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, a: '#7a838c', A: '#3d434a', m: '#c28a40' }, frames: makeFrames(['...g........g...','..gAAaAAAAaAAg..','...aAAAAAAAAa...','...AAssssssAA...','...AseSSSSesA...','...AAmmAAmmAA...','.mmAAAAAAAAAAmm.','maaaAAmmmmAAaaam','mAAAaAmggmAaAAAm','.AA.AAmmmmAA.AA.','....AAAAAAAA....','...mAAAAAAAAm...','...AAAAAAAAmm...','...aAAAAAAAAa...','...AA......AA...'], ['...AA......AA...','...bb......bb...','..BBb......bBB..','................','................'], ['..AA........AA..','..bb........bb..','.BBb........bBB.','................','................']) },

  enemy_bright_bandit: { key: 'enemy_bright_bandit', label: '赤霄教徒', pixelSize: 2.8, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, v: '#c98834', V: '#8a5219', k: '#e8dec3' }, frames: makeFrames(['.....kkkkkk.....','...kkWWWWWWkk...','...kkkkkkkkkk...','...hsssssssshh..','...hseSSSSesh...','....ssSSSSss....','...vVVVVVVVVv...','..svVVkkVVkkVs..','..svVVVVVVVVVs..','..s.VVrrrrVV.s..','....VVVVVVVV....','...kVVVVVVVVk...','...kVVVVVVVVk...','...kkVVVVVVkk...','...kk......kk...'], ['...kk......kk...','...bb......bb...','..BBb......bBB..','................','................'], ['..kk........kk..','..bb........bb..','.BBb........bBB.','................','................']) },
  enemy_bright_assassin: { key: 'enemy_bright_assassin', label: '曜金暗哨', pixelSize: 2.8, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, n: '#423c33', N: '#24201b', x: '#ffbd42' }, frames: makeFrames(['.....nNNNNn.....','....nNNNNNNn....','...nNNNNNNNNn...','...nNNssssNNn...','...nNxSSSSxNn...','...nNNNNNNNNn...','...gGGGGGGGGg...','..nNNNNggNNNNn..','..nNNNggggNNNn..','.nNNNNNggNNNNNn.','.N.NNNNNNNNNN.N.','...NNNNggNNNN...','...nNNNNNNNNn...','...nNNNNNNNNn...','...nn......nn...'], ['...NN......NN...','...bb......bb...','..bb........bb..','................','................'], ['..NN........NN..','..bb........bb..','.bb..........bb.','................','................']) },
  enemy_bright_charger: { key: 'enemy_bright_charger', label: '铁木护法', pixelSize: 3.1, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, a: '#8c6932', A: '#4f3817', m: '#f28b30' }, frames: makeFrames(['...g........g...','..gAAaAAAAaAAg..','...aAAAAAAAAa...','...AAssssssAA...','...AseSSSSesA...','...AAmmAAmmAA...','.mmAAAAAAAAAAmm.','maaaAAmmmmAAaaam','mAAAaAmggmAaAAAm','.AA.AAmmmmAA.AA.','....AAAAAAAA....','...mAAAAAAAAm...','...AAAAAAAAmm...','...aAAAAAAAAa...','...AA......AA...'], ['...AA......AA...','...bb......bb...','..BBb......bBB..','................','................'], ['..AA........AA..','..bb........bb..','.BBb........bBB.','................','................']) },

  enemy_blackwood_bandit: { key: 'enemy_blackwood_bandit', label: '赤月刀手', pixelSize: 2.8, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, v: '#522940', V: '#2e1424', k: '#b8324b' }, frames: makeFrames(['.....rrrrrr.....','...rrRRRRRRrr...','...rrrrrrrrrr..r','...hsssssssshh..','...hseSSSSesh...','....ssSSSSss....','...vVVVVVVVVv...','..svVVkkVVkkVs..','..svVVVVVVVVVs..','..s.VVggggVV.s..','....VVVVVVVV....','...kVVVVVVVVk...','...kVVVVVVVVk...','...kkVVVVVVkk...','...kk......kk...'], ['...kk......kk...','...bb......bb...','..BBb......bBB..','................','................'], ['..kk........kk..','..bb........bb..','.BBb........bBB.','................','................']) },
  enemy_blackwood_assassin: { key: 'enemy_blackwood_assassin', label: '绯影刺客', pixelSize: 2.8, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, n: '#c72c48', N: '#26141b', x: '#ff8fb1' }, frames: makeFrames(['.....nNNNNn.....','....nNNNNNNn....','...nNNNNNNNNn...','...nNNssssNNn...','...nNxSSSSxNn...','...nNNNNNNNNn...','...rRRRRRRRRr...','..nNNNNrrNNNNn..','..nNNNrrrrNNNn..','.nNNNNNrrNNNNNn.','.N.NNNNNNNNNN.N.','...NNNNrrNNNN...','...nNNNNNNNNn...','...nNNNNNNNNn...','...nn......nn...'], ['...NN......NN...','...bb......bb...','..bb........bb..','................','................'], ['..NN........NN..','..bb........bb..','.bb..........bb.','................','................']) },
  enemy_blackwood_charger: { key: 'enemy_blackwood_charger', label: '断云魔卫', pixelSize: 3.1, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, a: '#3b333d', A: '#1b161c', m: '#c92e4b' }, frames: makeFrames(['...g........g...','..gAAaAAAAaAAg..','...aAAAAAAAAa...','...AAssssssAA...','...AseSSSSesA...','...AAmmAAmmAA...','.mmAAAAAAAAAAmm.','maaaAAmmmmAAaaam','mAAAaAmggmAaAAAm','.AA.AAmmmmAA.AA.','....AAAAAAAA....','...mAAAAAAAAm...','...AAAAAAAAmm...','...aAAAAAAAAa...','...AA......AA...'], ['...AA......AA...','...bb......bb...','..BBb......bBB..','................','................'], ['..AA........AA..','..bb........bb..','.BBb........bBB.','................','................']) },

  enemy_shaolin_bandit: { key: 'enemy_shaolin_bandit', label: '护院武者', pixelSize: 2.8, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, v: '#d49a35', V: '#9c681c', k: '#e8dec8' }, frames: makeFrames(['.....ssssss.....','...ssSSSSSSss...','...ssssssssss...','...hsssssssshh..','...hseSSSSesh...','....ssSSSSss....','...vVVVVVVVVv...','..svVVddVVddVs..','..svVVVVVVVVVs..','..s.VVrrrrVV.s..','....VVVVVVVV....','...kVVVVVVVVk...','...kVVVVVVVVk...','...kkVVVVVVkk...','...kk......kk...'], ['...kk......kk...','...bb......bb...','..BBb......bBB..','................','................'], ['..kk........kk..','..bb........bb..','.BBb........bBB.','................','................']) },
  enemy_shaolin_assassin: { key: 'enemy_shaolin_assassin', label: '暗阁伏影', pixelSize: 2.8, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, n: '#5e6366', N: '#34383b', x: '#f5d27a' }, frames: makeFrames(['.....nNNNNn.....','....nNNNNNNn....','...nNNNNNNNNn...','...nNNssssNNn...','...nNxSSSSxNn...','...nNNNNNNNNn...','...dDDDDDDDDd...','..nNNNNddNNNNn..','..nNNNddddNNNn..','.nNNNNNddNNNNNn.','.N.NNNNNNNNNN.N.','...NNNNddNNNN...','...nNNNNNNNNn...','...nNNNNNNNNn...','...nn......nn...'], ['...NN......NN...','...bb......bb...','..bb........bb..','................','................'], ['..NN........NN..','..bb........bb..','.bb..........bb.','................','................']) },
  enemy_shaolin_charger: { key: 'enemy_shaolin_charger', label: '铜甲金刚', pixelSize: 3.1, width: 16, height: 20, anchorY: 0.78, palette: { ...COMMON_PALETTE, a: '#e0b857', A: '#967121', m: '#b9382c' }, frames: makeFrames(['...g........g...','..gAAaAAAAaAAg..','...aAAAAAAAAa...','...AAaaaaaaAA...','...AaeAAAAeaA...','...AAmmAAmmAA...','.mmAAAAAAAAAAmm.','maaaAAmmmmAAaaam','mAAAaAmggmAaAAAm','.AA.AAmmmmAA.AA.','....AAAAAAAA....','...mAAAAAAAAm...','...AAAAAAAAmm...','...aAAAAAAAAa...','...AA......AA...'], ['...AA......AA...','...bb......bb...','..BBb......bBB..','................','................'], ['..AA........AA..','..bb........bb..','.BBb........bBB.','................','................']) },

  // 12 original Wuxia map villain boss pixel-sprite fallbacks
  boss_yucanghai: { key: 'boss_yucanghai', label: '青岚剑客·沈青河', pixelSize: 3.3, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#2f5e42', C: '#1a3826', p: '#9bd8ff', t: '#7f9ba8' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
  boss_yuebuqun: { key: 'boss_yuebuqun', label: '画皮宗主·温慕白', pixelSize: 3.4, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#6e3a6b', C: '#3d1d3b', p: '#e39eff', t: '#d9d4e8' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
  boss_ouyangke: { key: 'boss_ouyangke', label: '幽篁公子·贺兰辞', pixelSize: 3.3, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#ebe4d3', C: '#b8aa8c', p: '#f5c75d', t: '#d9a441' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
  boss_ouyangfeng: { key: 'boss_ouyangfeng', label: '赤蝎毒尊·墨长渊', pixelSize: 3.5, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#2e3352', C: '#191c2e', p: '#9fe66a', t: '#b89242' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
  boss_murongfu: { key: 'boss_murongfu', label: '燕北少主·萧临渊', pixelSize: 3.3, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#27539c', C: '#152e59', p: '#a8d6ff', t: '#d4dbe6' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
  boss_dingchunqiu: { key: 'boss_dingchunqiu', label: '蚀骨毒师·祝千虫', pixelSize: 3.4, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#246669', C: '#14393b', p: '#cb8aff', t: '#e8e4f0' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
  boss_luzhangke: { key: 'boss_luzhangke', label: '寒渊长老·冷霜鹤', pixelSize: 3.3, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#6f8594', C: '#3d4a54', p: '#8cecff', t: '#c9d7de' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
  boss_chengkun: { key: 'boss_chengkun', label: '隐雷策士·顾长冥', pixelSize: 3.5, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#8a2323', C: '#4a1212', p: '#ffcf4d', t: '#ffe58f' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
  boss_tongbaixiong: { key: 'boss_tongbaixiong', label: '赤月巨汉·熊霸山', pixelSize: 3.4, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#6e3226', C: '#3d1b14', p: '#e39e6d', t: '#adb6bd' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
  boss_renwoxing: { key: 'boss_renwoxing', label: '噬元魔君·厉天澜', pixelSize: 3.5, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#301621', C: '#170a10', p: '#e8385c', t: '#8f1f36' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
  boss_jiumozhi: { key: 'boss_jiumozhi', label: '赤焰法王·萨迦罗', pixelSize: 3.4, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#d18324', C: '#7a3418', p: '#ff9633', t: '#ffd166' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
  boss_murongbo: { key: 'boss_murongbo', label: '藏锋巨枭·萧问鼎', pixelSize: 3.5, width: 18, height: 22, anchorY: 0.78, palette: { ...COMMON_PALETTE, c: '#404247', C: '#202226', p: '#f5dc78', t: '#c9a648' }, frames: makeFrames(['......ssssss......','.....sSSSSSSs.....','.....sWSSSSWs.....','.....wwsewsww.....','.....sWWWWWWs.....','......WWWWWW......','...ggCCCCCCCCgg...','..gCCCgGGGGgCCCt..','.pgCCCggppGGCCCt..','.pp.CCCgGGgCCC.t..','....CCCCppCCCC.t..','....CCCCGGCCCC.t..','...cCCCCCCCCCCtt..','...cCCCCCCCCCctt..','...ccCCCCCCCCcdt..','....CCC....CCddd..'], ['....CC......CC....','....bb......bb....','...BBb......bBB...','..................','..................','..................'], ['...CC........CC...','...bb........bb...','..BBb........bBB..','..................','..................','..................']) },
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

export function resolveActorSpriteKey(
  actor: Pick<
    ActorEntity,
    'isPlayer' | 'isRemote' | 'sectId' | 'archetype' | 'bossStyle' | 'bossSpriteKey' | 'enemySpriteKey'
  >
): PixelSpriteKey {
  if (actor.isPlayer || actor.isRemote) {
    return resolveSectSpriteKey(actor.sectId);
  }
  if (actor.archetype === 'elder_boss' && actor.bossSpriteKey && actor.bossSpriteKey in PIXEL_SPRITES) {
    return actor.bossSpriteKey as PixelSpriteKey;
  }
  if (actor.enemySpriteKey && actor.enemySpriteKey in PIXEL_SPRITES) {
    return actor.enemySpriteKey as PixelSpriteKey;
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
