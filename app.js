import { createSession as localCreateSession, handleAction as localHandleAction, evaluateVerdict as localEvaluateVerdict } from './engine/engine.mjs';
import { sound } from './audio.js?v=20261204';
import { ICONS, getEvidenceIcon } from './icons.js';
import { fx } from './fx.js';
import { generateAndDownloadSharePoster } from './sharePoster.js?v=20261204';

const EMOTION_META = {
  calm: { label: '😌 镇定', emoji: '😌', cls: 'emotion-calm' },
  shaken: { label: '😥 动摇', emoji: '😥💦', cls: 'emotion-shaken' },
  panicked: { label: '😰 慌乱', emoji: '😰❗', cls: 'emotion-panicked' },
  broken: { label: '😵 溃败', emoji: '😵💔', cls: 'emotion-broken' },
};

function spawnEmotionBubble(emotionKey) {
  const em = EMOTION_META[emotionKey] || EMOTION_META.shaken;
  const rect = el.portraitFrame.getBoundingClientRect();
  const node = document.createElement('div');
  node.className = 'emotion-bubble';
  node.textContent = em.emoji;
  node.style.left = `${rect.right - 24}px`;
  node.style.top = `${rect.top + 38}px`;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 1400);
}

const KEY_TERMS = [
  '苍璧玉圭', '半枚金丝楠木符牌', '金丝楠木符牌', '龙涎沉香灰样本', '龙涎沉香灰',
  '享殿暗格图纸残页', '享殿暗格', '昌平酒肆亥初赊账单', '赊账单', '内府验玉密函',
  '验玉密函', '以岫玉充苍璧', '调快更漏', '通风暗格', '朱砂', '亥初', '亥正', '戌末',
  '陆承恩', '沈青梧', '胡振海', '观星台', '醉仙居', '绣春威压', '以礼相待', '呈递奏疏',
  '十万两官银', '官银铅锭箱账', '银库铁门残牌', '库房迷香残炉', '昌平客栈销赃账簿',
  '地库暗道残图', '东厂密调银库密信', '魏忠良', '周明远', '赵铁衣', '暗灰铅锭', '聚义栈',
  '宣德金印', '明黄宝印勘合', '宝殿御赐金印匣', '妖阵青烟幻粉', '白莲香堂夜会密契',
  '八卦破盾秘图', '钦差密察妖道朱批', '玄冥道人', '林清晏', '秦百川', '鎏金铜印',
];

function highlightKeyTerms(raw = '') {
  let html = escapeHtml(raw);
  for (const term of KEY_TERMS) {
    html = html.replaceAll(term, `<strong class="kw-red">${term}</strong>`);
  }
  return html;
}

const CASE_SUSPECT_THEMES = {
  dingling: {
    lu_chengen: { name: '陆承恩', title: '钦天监监副', portrait: './assets/portrait_lu.png' },
    shen_qingwu: { name: '沈青梧', title: '工部营造司画师', portrait: './assets/portrait_shen.png' },
    hu_zhenhai: { name: '胡振海', title: '天寿山守陵千户', portrait: './assets/portrait_hu.png' },
  },
  yongling: {
    lu_chengen: { name: '魏忠良', title: '东厂叛档头', portrait: './assets/portrait_c2_eunuch.png' },
    shen_qingwu: { name: '周明远', title: '户部银库主事', portrait: './assets/portrait_c2_clerk.png' },
    hu_zhenhai: { name: '赵铁衣', title: '叛逃番子头目', portrait: './assets/portrait_c2_spy.png' },
  },
  xuande: {
    lu_chengen: { name: '玄冥道人', title: '白莲妖道首领', portrait: './assets/portrait_c3_taoist.png' },
    shen_qingwu: { name: '林清晏', title: '尚宝司女司印', portrait: './assets/portrait_c3_keeper.png' },
    hu_zhenhai: { name: '秦百川', title: '宣德宝殿守印校尉', portrait: './assets/portrait_c3_guard.png' },
  },
};

function getSuspectTheme(suspectId) {
  const caseTheme = CASE_SUSPECT_THEMES[state.activeChaseCase] || CASE_SUSPECT_THEMES.dingling;
  return caseTheme[suspectId] || CASE_SUSPECT_THEMES.dingling[suspectId];
}

function applyCaseSuspectThemesToSession() {
  if (!state.session) return;
  state.session.suspects.forEach((sp) => {
    const t = getSuspectTheme(sp.id);
    if (t) {
      sp.name = t.name;
      sp.title = t.title;
      sp.portrait = t.portrait;
    }
  });
  state.session.testimonies.forEach((tm) => {
    const t = getSuspectTheme(tm.suspectId);
    if (t) tm.suspectName = t.name;
  });
  // 同步更新结案弹窗三人高清头像点选卡
  el.culpritGrid?.querySelectorAll('.culprit-pick').forEach((btn) => {
    const t = getSuspectTheme(btn.dataset.culprit);
    if (!t) return;
    const img = btn.querySelector('img');
    const strong = btn.querySelector('strong');
    const span = btn.querySelector('span');
    if (img) img.src = t.portrait;
    if (strong) strong.textContent = t.name;
    if (span) span.textContent = t.title;
  });
}

const SUSPECT_PORTRAIT_MAP = {
  lu_chengen: './assets/portrait_lu.png',
  shen_qingwu: './assets/portrait_shen.png',
  hu_zhenhai: './assets/portrait_hu.png',
};

const PORTRAIT_REACTIONS = {
  lu_chengen: '（陆承恩拂袖冷哼）大人目不转睛盯着下官作甚？无凭无据，休想污蔑钦天监清誉！',
  shen_qingwu: '（沈青梧轻攥画卷，神色微紧）大人若有实证问询，民女自当据实以告……',
  hu_zhenhai: '（胡振海挠头急道）大人别这么盯着末将看！那半枚金丝楠木符牌真不是末将自己扔进门缝的！',
};

const CASE_EVIDENCE_ART = {
  dingling: {
    ev_wood_token: './assets/ev_wood_token.png',
    ev_jade_record: './assets/ev_jade_record.png',
    ev_incense_ash: './assets/ev_incense_ash.png',
    ev_blueprint: './assets/ev_blueprint.png',
    ev_wine_bill: './assets/ev_wine_bill.png',
    ev_secret_letter: './assets/ev_secret_letter.png',
  },
  yongling: {
    ev_wood_token: './assets/case2_dart_token.png',
    ev_jade_record: './assets/case2_yongling_cover.png',
    ev_incense_ash: './assets/case2_sleep_censer.png',
    ev_blueprint: './assets/case2_tunnel_map.png',
    ev_wine_bill: './assets/case2_inn_ledger.png',
    ev_secret_letter: './assets/case2_eunuch_edict.png',
  },
  xuande: {
    ev_wood_token: './assets/case3_xuande_cover.png',
    ev_jade_record: './assets/case3_seal_edict.png',
    ev_incense_ash: './assets/case3_mystic_powder.png',
    ev_blueprint: './assets/case3_array_scroll.png',
    ev_wine_bill: './assets/case3_lotus_pact.png',
    ev_secret_letter: './assets/case3_imperial_dossier.png',
  },
};

function getEvidenceArt(id) {
  const map = CASE_EVIDENCE_ART[state.activeChaseCase] || CASE_EVIDENCE_ART.dingling;
  return map[id] || CASE_EVIDENCE_ART.dingling[id] || './assets/ev_jade_record.png';
}

// 锦衣三案总卷宗（每宗案件各自独立拥有 一·提灯验物 -> 二·堂审戳谎 -> 三·殿内擒凶 完整三幕）
const CASE_CATALOG = {
  dingling: {
    id: 'dingling',
    title: '卷一 · 定陵玉圭案',
    meta: '万历十四年秋 · 昌平天寿山定陵享殿',
    exploreBg: './assets/bg_hall.png',
    chaseHeading: '卷一 · 定陵玉圭案 · 殿内擒凶',
    exploreIntro: '今夜亥初「苍璧玉圭」于定陵享殿失窃。提灯查明 4 处疑点后移步公堂，终局擒拿陆承恩与暗卫！',
    spots: {
      spot_token: { label: '享殿朱红门缝', title: '享殿朱红门缝 · 放大镜找破绽', desc: '移动放大镜细查木牌，镜框泛红时点击「新鲜锯断木茬」处！', art: './assets/ev_wood_token.png', targetX: 50, targetY: 48, radius: 22, clue: '半枚「金丝楠木符牌」，刻「守陵千户」；断口木茬极新，显系刻意折断嫁祸！' },
      spot_record: { label: '供桌礼器档册', title: '供桌礼器档册 · 放大镜找破绽', desc: '移动放大镜细查档册，镜框泛红时点击「苍璧玉圭图样与朱批」处！', art: './assets/ev_jade_record.png', targetX: 54, targetY: 45, radius: 24, clue: '《苍璧玉圭礼器档》注：三年前曾移交钦天监，明日卯时内府复验成色！' },
      spot_incense: { label: '青铜香炉案几', title: '青铜香炉案几 · 放大镜找破绽', desc: '移动放大镜细查案几，镜框泛红时点击「淡青龙涎沉香灰包」处！', art: './assets/ev_incense_ash.png', targetX: 36, targetY: 64, radius: 24, clue: '「龙涎沉香灰」样本，气味清冷，乃宫中专赐钦天监占星密室之物！' },
      spot_vent: { label: '西壁藻井暗格', title: '西壁藻井暗格 · 放大镜找破绽', desc: '移动放大镜细查图纸，镜框泛红时点击「红圈暗格与朱砂痕」处！', art: './assets/ev_blueprint.png', targetX: 55, targetY: 46, radius: 24, clue: '暗格内缘沾有新鲜朱砂与沉香粉，凶手正是绕过正门封条由此潜入！' },
    },
  },
  yongling: {
    id: 'yongling',
    title: '卷二 · 永陵失银案',
    meta: '万历十五年春 · 昌平永陵内帑银库',
    exploreBg: './assets/case2_yongling_bg.png',
    chaseHeading: '卷二 · 永陵失银案 · 双贼与番子伏兵激战',
    exploreIntro: '永陵修缮官银十万两不翼而飞！请提灯查验银库 4 处破绽，公堂戳穿双贼供词，终局迎战东厂叛档头与番子伏兵！',
    spots: {
      spot_token: { label: '银库铁门残牌', title: '银库铁门残牌 · 放大镜找破绽', desc: '移动放大镜细查残牌与飞镖，镜框泛红时点击「断口封漆与三棱镖」处！', art: './assets/case2_dart_token.png', targetX: 50, targetY: 50, radius: 24, clue: '东厂番子夜巡腰牌残片与铁蒺藜飞镖，断口夹着银库封漆碎屑，显系内鬼里应外合！' },
      spot_record: { label: '官银铅锭箱账', title: '官银铅锭箱账 · 放大镜找破绽', desc: '移动放大镜细查翻倒银箱，镜框泛红时点击「调包铅锭与改账」处！', art: './assets/case2_yongling_cover.png', targetX: 50, targetY: 50, radius: 24, clue: '十万两纹银竟早被调包成暗灰铅锭，箱盖还插着东厂飞镖与朱笔改账！' },
      spot_incense: { label: '库房迷香残炉', title: '库房迷香残炉 · 放大镜找破绽', desc: '移动放大镜细查铜兽炉，镜框泛红时点击「迷烟炉盖与倾倒茶盏」处！', art: './assets/case2_sleep_censer.png', targetX: 48, targetY: 52, radius: 24, clue: '东厂秘制迷魂沉香炉与残茶，库丁亥初昏睡皆因此物所致！' },
      spot_vent: { label: '地库暗道残图', title: '地库暗道残图 · 放大镜找破绽', desc: '移动放大镜细查暗道草图，镜框泛红时点击「红漆标记运银暗道口」处！', art: './assets/case2_tunnel_map.png', targetX: 52, targetY: 48, radius: 24, clue: '银库地下暗道直通陵外马车驿站，双贼正欲率番子连夜突围！' },
    },
  },
  xuande: {
    id: 'xuande',
    title: '卷三 · 宣德金印案',
    meta: '万历十六年冬 · 天寿山宣德宝印大殿',
    exploreBg: './assets/case3_xuande_bg.png',
    chaseHeading: '卷三 · 宣德金印案 · 白莲妖道与影傀大阵',
    exploreIntro: '御赐「宣德金印」遭白莲妖道劫夺！请提灯查验大殿 4 处妖阵破绽，公堂破局后迎战护体金盾妖道与成群影傀！',
    spots: {
      spot_token: { label: '宝殿御赐金印匣', title: '宝殿御赐金印匣 · 放大镜找破绽', desc: '移动放大镜细查盘龙金印与黄符，镜框泛红时点击「朱砂妖符与印匣」处！', art: './assets/case3_xuande_cover.png', targetX: 50, targetY: 50, radius: 24, clue: '御赐盘龙宣德金印旁散落白莲教破禁雷击黄符，专破大殿铜锁与金印封匣！' },
      spot_record: { label: '明黄宝印勘合', title: '明黄宝印勘合 · 放大镜找破绽', desc: '移动放大镜细查圣旨勘合，镜框泛红时点击「朱红龙印拓纹」处！', art: './assets/case3_seal_edict.png', targetX: 50, targetY: 48, radius: 24, clue: '明黄勘合载明金印内藏天寿山堪舆秘钥，若落入妖道之手必生大乱！' },
      spot_incense: { label: '妖阵青烟幻粉', title: '妖阵青烟幻粉 · 放大镜找破绽', desc: '移动放大镜细查黑陶符瓶，镜框泛红时点击「幽蓝荧光幻术烟粉」处！', art: './assets/case3_mystic_powder.png', targetX: 48, targetY: 56, radius: 24, clue: '白莲教幻术青烟粉，正是殿内诸多影傀分身化形之源，可用绣春震荡一举震散！' },
      spot_vent: { label: '八卦破盾秘图', title: '八卦破盾秘图 · 放大镜找破绽', desc: '移动放大镜细查八卦阵图，镜框泛红时点击「中央朱砂阵眼」处！', art: './assets/case3_array_scroll.png', targetX: 50, targetY: 50, radius: 24, clue: '秘图标明妖道护体金盾畏玄铁飞锁与震荡金波，破盾后即可一举擒拿！' },
    },
  },
};

function getActiveCase() {
  return CASE_CATALOG[state.activeChaseCase] || CASE_CATALOG.dingling;
}

function getExploreSpot(spotId) {
  return getActiveCase().spots[spotId] || CASE_CATALOG.dingling.spots[spotId];
}

// 公堂逐句戳穿谎言证词（三宗案件各自独立，每位嫌疑人 3 句可翻阅证词）
const CASE_STATEMENTS = {
  dingling: {
    hu_zhenhai: [
      { text: '末将驻守天寿山十余载，平日虽好喝两口烧刀子，却绝不敢染指皇陵重器！', isLie: false },
      { text: '那享殿门缝里的半枚金丝楠木符牌绝非末将所有，末将亥初一直寸步未离神道巡防！', isLie: true, hintEv: 'ev_wood_token' },
      { text: '况且夜里雾大天黑，末将啥也没瞧见，更没去过观星台附近！', isLie: true, hintEv: 'ev_wine_bill' },
    ],
    shen_qingwu: [
      { text: '民女奉工部之命修缮享殿藻井彩画，戌末收工后便径直回了工棚歇息。', isLie: false },
      { text: '享殿四壁皆是厚砖实墙，哪有什么能通往密室的暗格图纸？大人定是听信流言了。', isLie: true, hintEv: 'ev_incense_ash' },
      { text: '西廊那晚静悄悄的，民女既未闻见异香，也不曾撞见任何穿官袍之人。', isLie: true, hintEv: 'ev_incense_ash' },
    ],
    lu_chengen: [
      { text: '下官乃钦天监监副，秋祭择吉乃分内之事，岂会行此宵小窃盗之举？', isLie: false },
      { text: '亥初下官一直在观星台校准更漏，从未踏足享殿半步，龙涎沉香更与享殿无关！', isLie: true, hintEv: 'ev_incense_ash' },
      { text: '至于明日内府复验苍璧玉圭成色，下官问心无愧，三年前监造并无任何隐情！', isLie: true, hintEv: 'ev_secret_letter' },
    ],
  },
  yongling: {
    hu_zhenhai: [
      { text: '小的领着弟兄们在永陵银库外围巡夜，纵然爱贪两口酒，也绝不敢劫掠皇陵官银！', isLie: false },
      { text: '银库铁门缝里的残牌与三棱飞镖定是奸人栽赃，小的亥初一直寸步未离银库！', isLie: true, hintEv: 'ev_wood_token' },
      { text: '夜里黑漆漆的，小的没去过昌平聚义栈，更没在西廊撞见什么运银黑影！', isLie: true, hintEv: 'ev_wine_bill' },
    ],
    shen_qingwu: [
      { text: '下官奉户部之命清点银库账册，戌末封库后便回了值房核账。', isLie: false },
      { text: '银库四壁皆是铁皮青砖，哪有什么能通往陵外驿站的地库暗道？大人莫信流言。', isLie: true, hintEv: 'ev_incense_ash' },
      { text: '西廊那晚毫无动静，下官既未闻见东厂迷魂香，也不曾见魏档头焚烧残图。', isLie: true, hintEv: 'ev_incense_ash' },
    ],
    lu_chengen: [
      { text: '咱家奉旨督办永陵修缮款项，忠君报国，岂会行此监守自盗之举？', isLie: false },
      { text: '亥初咱家一直在东厂值房核账，从未踏足银库半步，那迷香残炉更与咱家无关！', isLie: true, hintEv: 'ev_incense_ash' },
      { text: '至于明日户部钦差开箱盘库，咱家问心无愧，十万两官银绝无半点铅锭调包！', isLie: true, hintEv: 'ev_secret_letter' },
    ],
  },
  xuande: {
    hu_zhenhai: [
      { text: '末将守卫宣德宝殿多年，忠心耿耿，绝不敢勾结妖道窃取御赐金印！', isLie: false },
      { text: '金印封匣旁的断牌与雷击黄符绝非末将遗落，末将亥初一直寸步未离宝殿！', isLie: true, hintEv: 'ev_wood_token' },
      { text: '夜里大风刮得紧，末将没去过城外酒肆，更没在法坛石阶拾过什么朱批密折！', isLie: true, hintEv: 'ev_wine_bill' },
    ],
    shen_qingwu: [
      { text: '民女奉尚宝司之命核验宝印勘合，戌末验毕便径直回了值舍。', isLie: false },
      { text: '宣德宝殿铜锁森严，哪有什么能直通印台的八卦暗格秘图？', isLie: true, hintEv: 'ev_incense_ash' },
      { text: '西廊那晚寂静无声，民女既未闻见青烟幻粉，也不曾见玄冥道人焚烧阵图。', isLie: true, hintEv: 'ev_incense_ash' },
    ],
    lu_chengen: [
      { text: '贫道乃受邀为冬祭祈福的方外之人，岂会觊觎朝廷御赐的宣德金印？', isLie: false },
      { text: '亥初贫道一直在法坛作法，从未踏足宝殿半步，妖阵青烟幻粉更与宝殿无关！', isLie: true, hintEv: 'ev_incense_ash' },
      { text: '至于明日钦差复验宣德金印真伪，贫道清白坦荡，绝无鎏金铜印调包之事！', isLie: true, hintEv: 'ev_secret_letter' },
    ],
  },
};

function getSuspectStatements(suspectId) {
  const bank = CASE_STATEMENTS[state.activeChaseCase] || CASE_STATEMENTS.dingling;
  return bank[suspectId] || [];
}

const state = {
  session: null,
  scene: 'explore', // 'explore' | 'trial'
  inspectedSpots: new Set(),
  uncoveredSpots: new Set(),
  currentInspectSpotId: null,
  inspectProgress: 0,
  inspectHolding: false,
  inspectRaf: null,
  currentSuspectId: 'lu_chengen',
  statementIndex: 0,
  chaseController: null,
  chaseTriggered: false,
  activeChaseCase: 'dingling',
  clearedChaseCases: new Set(),
  dossierTab: 'evidences',
  busy: false,
  newEvidenceIds: new Set(),
  newTestimonyIds: new Set(),
  unreadEvidences: false,
  unreadTestimonies: false,
  typewriterTimer: null,
  fullDialogueText: '',
  gavelActive: false,
  gavelPos: 0,
  gavelDir: 1,
  gavelRaf: null,
  gavelResolve: null,
  aiConfig: {
    enabled: false,
    baseUrl: '',
    apiKey: '',
    model: '',
  },
};

const el = {
  activeCasePill: document.getElementById('activeCasePill'),
  mainMenu: document.getElementById('mainMenu'),
  menuCaseGrid: document.getElementById('menuCaseGrid'),
  btnMenuStartStory: document.getElementById('btnMenuStartStory'),
  btnMenuEndless: document.getElementById('btnMenuEndless'),
  btnBackMenu: document.getElementById('btnBackMenu'),
  btnCenterScrollConfirm: document.getElementById('btnCenterScrollConfirm'),
  btnResultMenu: document.getElementById('btnResultMenu'),
  btnResultShare: document.getElementById('btnResultShare'),
  btnNextCase: document.getElementById('btnNextCase'),
  sceneSwitcher: document.getElementById('sceneSwitcher'),
  statusCluster: document.querySelector('.status-cluster'),
  chaseCaseSubtitle: document.getElementById('chaseCaseSubtitle'),
  cutsceneOverlay: document.getElementById('cutsceneOverlay'),
  cutsceneKicker: document.getElementById('cutsceneKicker'),
  cutsceneImg: document.getElementById('cutsceneImg'),
  cutsceneTitle: document.getElementById('cutsceneTitle'),
  cutsceneBody: document.getElementById('cutsceneBody'),
  btnCutsceneContinue: document.getElementById('btnCutsceneContinue'),
  brandMeta: document.getElementById('brandMeta'),
  chaseCaseHeading: document.getElementById('chaseCaseHeading'),
  sceneCurtain: document.getElementById('sceneCurtain'),
  curtainKicker: document.getElementById('curtainKicker'),
  curtainTitle: document.getElementById('curtainTitle'),
  tabSceneExplore: document.getElementById('tabSceneExplore'),
  tabSceneTrial: document.getElementById('tabSceneTrial'),
  tabSceneChase: document.getElementById('tabSceneChase'),
  exploreBadge: document.getElementById('exploreBadge'),
  sceneExplore: document.getElementById('sceneExplore'),
  sceneTrial: document.getElementById('sceneTrial'),
  sceneChase: document.getElementById('sceneChase'),
  chaseMount: document.getElementById('chaseMount'),
  chaseCaseTabs: document.getElementById('chaseCaseTabs'),
  btnChaseBackTrial: document.getElementById('btnChaseBackTrial'),
  btnChaseSkip: document.getElementById('btnChaseSkip'),
  exploreCanvas: document.getElementById('exploreCanvas'),
  exploreStatusText: document.getElementById('exploreStatusText'),
  exploreProgressText: document.getElementById('exploreProgressText'),
  btnGoTrial: document.getElementById('btnGoTrial'),
  inspectModal: document.getElementById('inspectModal'),
  inspectTitle: document.getElementById('inspectTitle'),
  inspectDesc: document.getElementById('inspectDesc'),
  inspectIconWrap: document.getElementById('inspectIconWrap'),
  inspectArtImg: document.getElementById('inspectArtImg'),
  inspectVeil: document.getElementById('inspectVeil'),
  inspectSearchControls: document.getElementById('inspectSearchControls'),
  inspectProgressFill: document.getElementById('inspectProgressFill'),
  btnInspectHold: document.getElementById('btnInspectHold'),
  inspectLens: document.getElementById('inspectLens'),
  inspectStampMark: document.getElementById('inspectStampMark'),
  inspectClueText: document.getElementById('inspectClueText'),
  inspectDoneFooter: document.getElementById('inspectDoneFooter'),
  btnInspectCollect: document.getElementById('btnInspectCollect'),
  btnToggleCompass: document.getElementById('btnToggleCompass'),
  compassCard: document.getElementById('compassCard'),
  btnStmtPrev: document.getElementById('btnStmtPrev'),
  btnStmtNext: document.getElementById('btnStmtNext'),
  stmtIndexLabel: document.getElementById('stmtIndexLabel'),
  btnCallOutLie: document.getElementById('btnCallOutLie'),
  verdictEvidenceStrip: document.getElementById('verdictEvidenceStrip'),
  timeStatPill: document.getElementById('timeStatPill'),
  authorityStatPill: document.getElementById('authorityStatPill'),
  timeLeftValue: document.getElementById('timeLeftValue'),
  timeBarFill: document.getElementById('timeBarFill'),
  authorityValue: document.getElementById('authorityValue'),
  authorityTokens: document.getElementById('authorityTokens'),
  suspectList: document.getElementById('suspectList'),
  dossierList: document.getElementById('dossierList'),
  evidenceCount: document.getElementById('evidenceCount'),
  testimonyCount: document.getElementById('testimonyCount'),
  unreadEvDot: document.getElementById('unreadEvDot'),
  unreadTestDot: document.getElementById('unreadTestDot'),
  tabEvidences: document.getElementById('tabEvidences'),
  tabTestimonies: document.getElementById('tabTestimonies'),
  stagePanel: document.getElementById('stagePanel'),
  vnArena: document.getElementById('vnArena'),
  vnDropHalo: document.getElementById('vnDropHalo'),
  portraitFrame: document.getElementById('portraitFrame'),
  suspectPortrait: document.getElementById('suspectPortrait'),
  emotionBadge: document.getElementById('emotionBadge'),
  suspectName: document.getElementById('suspectName'),
  suspectTitle: document.getElementById('suspectTitle'),
  defenseBox: document.getElementById('defenseBox'),
  defenseValue: document.getElementById('defenseValue'),
  defenseFill: document.getElementById('defenseFill'),
  breakthroughOverlay: document.getElementById('breakthroughOverlay'),
  stampKicker: document.getElementById('stampKicker'),
  breakthroughTitle: document.getElementById('breakthroughTitle'),
  centerMeterCutin: document.getElementById('centerMeterCutin'),
  cutinKicker: document.getElementById('cutinKicker'),
  cutinDelta: document.getElementById('cutinDelta'),
  cutinTitle: document.getElementById('cutinTitle'),
  cutinBarTrack: document.getElementById('cutinBarTrack'),
  cutinBarGhost: document.getElementById('cutinBarGhost'),
  cutinBarFill: document.getElementById('cutinBarFill'),
  cutinTransition: document.getElementById('cutinTransition'),
  vnDialogueBox: document.getElementById('vnDialogueBox'),
  vnSpeaker: document.getElementById('vnSpeaker'),
  vnDialogueMeta: document.getElementById('vnDialogueMeta'),
  vnDialogueText: document.getElementById('vnDialogueText'),
  btnOpenHistory: document.getElementById('btnOpenHistory'),
  historyModal: document.getElementById('historyModal'),
  historyList: document.getElementById('historyList'),
  askForm: document.getElementById('askForm'),
  askInput: document.getElementById('askInput'),
  quickQuestions: document.getElementById('quickQuestions'),
  hintText: document.getElementById('hintText'),
  btnAudio: document.getElementById('btnAudio'),
  btnAiConfig: document.getElementById('btnAiConfig'),
  aiStatusDot: document.getElementById('aiStatusDot'),
  aiModeLabel: document.getElementById('aiModeLabel'),
  btnRestart: document.getElementById('btnRestart'),
  btnVerdict: document.getElementById('btnVerdict'),
  btnCourtesy: document.getElementById('btnCourtesy'),
  btnPresent: document.getElementById('btnPresent'),
  btnConfront: document.getElementById('btnConfront'),
  btnPressure: document.getElementById('btnPressure'),
  pressureDesc: document.getElementById('pressureDesc'),
  btnToggleTally: document.getElementById('btnToggleTally'),
  btnToggleInquiry: document.getElementById('btnToggleInquiry'),
  tallyPopover: document.getElementById('tallyPopover'),
  inquiryPopover: document.getElementById('inquiryPopover'),
  btnCloseTally: document.getElementById('btnCloseTally'),
  btnCloseInquiry: document.getElementById('btnCloseInquiry'),
  gavelOverlay: document.getElementById('gavelOverlay'),
  gavelActionLabel: document.getElementById('gavelActionLabel'),
  gavelLeftImg: document.getElementById('gavelLeftImg'),
  gavelRightImg: document.getElementById('gavelRightImg'),
  gavelBlock: document.getElementById('gavelBlock'),
  gavelNeedle: document.getElementById('gavelNeedle'),
  btnGavelStrike: document.getElementById('btnGavelStrike'),
  compassStep: document.getElementById('compassStep'),
  compassBody: document.getElementById('compassBody'),
  btnCompassGo: document.getElementById('btnCompassGo'),
  centerScrollModal: document.getElementById('centerScrollModal'),
  centerScrollImg: document.getElementById('centerScrollImg'),
  centerScrollKicker: document.getElementById('centerScrollKicker'),
  centerScrollTitle: document.getElementById('centerScrollTitle'),
  centerScrollBody: document.getElementById('centerScrollBody'),
  culpritGrid: document.getElementById('culpritGrid'),
  introModal: document.getElementById('introModal'),
  btnStartCase: document.getElementById('btnStartCase'),
  pickerModal: document.getElementById('pickerModal'),
  pickerTitle: document.getElementById('pickerTitle'),
  pickerDesc: document.getElementById('pickerDesc'),
  pickerList: document.getElementById('pickerList'),
  verdictModal: document.getElementById('verdictModal'),
  verdictForm: document.getElementById('verdictForm'),
  verdictCulprit: document.getElementById('verdictCulprit'),
  verdictMethod: document.getElementById('verdictMethod'),
  verdictMotive: document.getElementById('verdictMotive'),
  resultModal: document.getElementById('resultModal'),
  resultRank: document.getElementById('resultRank'),
  resultScore: document.getElementById('resultScore'),
  resultTitle: document.getElementById('resultTitle'),
  rewardBounty: document.getElementById('rewardBounty'),
  rewardTitleGrant: document.getElementById('rewardTitleGrant'),
  achievementShelf: document.getElementById('achievementShelf'),
  resultMemorial: document.getElementById('resultMemorial'),
  resultTruth: document.getElementById('resultTruth'),
  btnPlayAgain: document.getElementById('btnPlayAgain'),
  aiModal: document.getElementById('aiModal'),
  aiConfigForm: document.getElementById('aiConfigForm'),
  aiEnabled: document.getElementById('aiEnabled'),
  aiBaseUrl: document.getElementById('aiBaseUrl'),
  aiApiKey: document.getElementById('aiApiKey'),
  aiModel: document.getElementById('aiModel'),
  toast: document.getElementById('toast'),
};

function mountStaticIcons() {
  document.getElementById('iconHourglass').innerHTML = ICONS.hourglass;
  document.getElementById('iconAuthority').innerHTML = ICONS.authority;
  document.getElementById('iconSeal').innerHTML = ICONS.seal;
  document.getElementById('iconCourtesy').innerHTML = ICONS.courtesy;
  document.getElementById('iconPresent').innerHTML = ICONS.present;
  document.getElementById('iconConfront').innerHTML = ICONS.confront;
  document.getElementById('iconPressure').innerHTML = ICONS.pressure;
}

function openModal(m) { m?.classList.add('open'); }
function closeModal(m) { m?.classList.remove('open'); }

let toastTimer = null;
function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 2800);
}

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function api(path, options = {}) {
  const body = options.body ? JSON.parse(options.body) : {};
  if (path === '/api/session') {
    const session = localCreateSession(body.caseId || 'dingling');
    return { ok: true, session };
  }
  const mAction = path.match(/^\/api\/session\/([^/]+)\/action$/);
  if (mAction) {
    return await localHandleAction(mAction[1], body);
  }
  const mVerdict = path.match(/^\/api\/session\/([^/]+)\/verdict$/);
  if (mVerdict) {
    return localEvaluateVerdict(mVerdict[1], body);
  }
  throw new Error('未知接口: ' + path);
}

function getCurrentSuspect() {
  if (!state.session) return null;
  return state.session.suspects.find((s) => s.id === state.currentSuspectId) || state.session.suspects[0];
}

function playSceneCurtain(actTitle) {
  if (!el.sceneCurtain) return;
  const c = getActiveCase();
  el.curtainKicker.textContent = c.title;
  el.curtainTitle.textContent = actTitle;
  el.sceneCurtain.classList.remove('hidden');
  el.sceneCurtain.style.animation = 'none';
  void el.sceneCurtain.offsetWidth;
  el.sceneCurtain.style.animation = '';
  setTimeout(() => el.sceneCurtain.classList.add('hidden'), 620);
}

const CASE_ORDER = ['dingling', 'yongling', 'xuande'];
let centerScrollOnConfirm = null;

function updateMenuStatuses() {
  CASE_ORDER.forEach((cid) => {
    const badge = document.getElementById(`menuStatus_${cid}`);
    if (!badge) return;
    const done = state.clearedChaseCases.has(cid);
    badge.textContent = done ? '已破案 ✓' : '待启封';
    badge.classList.toggle('done', done);
  });
}

function showMainMenu() {
  if (state.chaseController) {
    state.chaseController.destroy();
    state.chaseController = null;
  }
  updateMenuStatuses();
  el.mainMenu?.classList.remove('hidden');
  sound.startMusic('menu');
  sound.setMode('menu');
}

function initMenuParticlesAndAudio() {
  const canvas = document.getElementById('menuParticles');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const embers = Array.from({ length: 68 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.1 + Math.random() * 2.8,
      vy: 12 + Math.random() * 28,
      vx: (Math.random() - 0.5) * 14,
      phase: Math.random() * Math.PI * 2,
      warm: Math.random() < 0.72,
    }));

    let last = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      if (el.mainMenu && !el.mainMenu.classList.contains('hidden')) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of embers) {
          p.phase += dt * 1.4;
          p.y -= p.vy * dt;
          p.x += (p.vx + Math.sin(p.phase) * 16) * dt;
          if (p.y < -12) { p.y = canvas.height + 12; p.x = Math.random() * canvas.width; }
          if (p.x < -12) p.x = canvas.width + 12;
          if (p.x > canvas.width + 12) p.x = -12;
          const alpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(p.phase * 1.6));
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.2);
          grad.addColorStop(0, p.warm ? `rgba(255,224,148,${alpha})` : `rgba(255,112,86,${alpha})`);
          grad.addColorStop(1, 'rgba(255,190,90,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // 浏览器允许首次交互后立即奏响主界面专属古琴曲
  const unlockMenuBgm = () => {
    if (el.mainMenu && !el.mainMenu.classList.contains('hidden')) {
      sound.startMusic('menu');
      sound.setMode('menu');
    }
    window.removeEventListener('pointerdown', unlockMenuBgm);
    window.removeEventListener('keydown', unlockMenuBgm);
  };
  window.addEventListener('pointerdown', unlockMenuBgm);
  window.addEventListener('keydown', unlockMenuBgm);
}

async function startEndlessFlow() {
  if (state.chaseController) {
    state.chaseController.destroy();
    state.chaseController = null;
  }
  el.mainMenu?.classList.add('hidden');
  sound.startMusic('chase');
  sound.setMode('chase');
  state.scene = 'chase';
  el.sceneExplore.classList.add('hidden');
  el.sceneTrial.classList.add('hidden');
  el.sceneChase.classList.remove('hidden');
  el.sceneSwitcher?.classList.add('hidden');
  el.statusCluster?.classList.add('hidden');
  el.chaseCaseSubtitle?.classList.add('hidden');
  if (el.activeCasePill) el.activeCasePill.textContent = '无尽模式 · 锦衣无双';
  if (el.brandMeta) el.brandMeta.textContent = '殿内无双 · 每波三选一武学强化 · 拾连斩裂字回血';
  if (el.chaseCaseHeading) el.chaseCaseHeading.textContent = '无尽模式 · 殿内无双';
  if (el.btnChaseBackTrial) el.btnChaseBackTrial.classList.add('hidden');
  if (el.btnChaseSkip) el.btnChaseSkip.classList.add('hidden');
  playSceneCurtain('无尽模式 · 殿内无双');
  el.chaseMount.innerHTML = '<div class="chase-loading">正在布阵无尽无双享殿……</div>';
  try {
    const mod = await import(`./endless.js?v=${Date.now()}`);
    state.chaseController = mod.startEndlessMinigame(el.chaseMount, {
      sound,
      onBackMenu: () => showMainMenu(),
    });
  } catch (err) {
    el.chaseMount.innerHTML = '<div class="chase-loading">无尽模式加载失败，请刷新重试。</div>';
  }
}

async function startCaseFlow(caseId = 'dingling') {
  el.sceneSwitcher?.classList.remove('hidden');
  el.statusCluster?.classList.remove('hidden');
  el.chaseCaseSubtitle?.classList.remove('hidden');
  if (el.btnChaseBackTrial) el.btnChaseBackTrial.classList.remove('hidden');
  if (el.btnChaseSkip) el.btnChaseSkip.classList.remove('hidden');
  state.activeChaseCase = caseId;
  state.chaseTriggered = false;
  state.inspectedSpots.clear();
  state.uncoveredSpots.clear();
  el.mainMenu?.classList.add('hidden');
  sound.startMusic('explore');
  applyCaseMetadata();
  updateExploreProgress();
  await createNewSession();
  await switchScene('explore', true);
  playSceneCurtain('第一幕 · 提灯验物');
  showToast(`已启封卷宗：${getActiveCase().title}`);
}

let cutsceneOnContinue = null;

function playStoryCutscene({ kicker, img, title, body, btnText, onContinue }) {
  sound.playGavel(true);
  el.cutsceneKicker.textContent = kicker || '紧 急 变 故';
  el.cutsceneImg.src = img || './assets/portrait_lu.png';
  el.cutsceneTitle.textContent = title || '剧情推进';
  el.cutsceneBody.innerHTML = highlightKeyTerms(body || '');
  el.btnCutsceneContinue.textContent = btnText || '继续';
  cutsceneOnContinue = onContinue || null;
  el.cutsceneOverlay.classList.remove('hidden');
}

function updateLinearStepper(scene) {
  const order = { explore: 0, trial: 1, chase: 2 };
  const cur = order[scene] ?? 0;
  [
    { el: el.tabSceneExplore, idx: 0 },
    { el: el.tabSceneTrial, idx: 1 },
    { el: el.tabSceneChase, idx: 2 },
  ].forEach(({ el: tab, idx }) => {
    if (!tab) return;
    tab.classList.toggle('active', idx === cur);
    tab.classList.toggle('done', idx < cur);
    tab.classList.toggle('locked', idx > cur);
  });
}
function applyCaseMetadata() {
  const c = getActiveCase();
  if (el.activeCasePill) el.activeCasePill.textContent = c.title;
  if (el.brandMeta) el.brandMeta.textContent = c.meta;
  if (el.chaseCaseHeading) el.chaseCaseHeading.textContent = c.chaseHeading;
  if (el.exploreCanvas && c.exploreBg) {
    el.exploreCanvas.style.backgroundImage = `url('${c.exploreBg}')`;
  }
  if (el.exploreStatusText && state.inspectedSpots.size === 0) {
    el.exploreStatusText.textContent = c.exploreIntro;
  }
  el.exploreCanvas?.querySelectorAll('.hotspot').forEach((btn) => {
    const sp = c.spots[btn.dataset.spot];
    const lbl = btn.querySelector('.hotspot-label');
    if (sp && lbl) lbl.textContent = sp.label;
  });
}

// ===== 三场景切换（提灯验物 / 堂审戳谎 / 殿内擒凶）与黑金幕间转场 =====
async function switchScene(scene, skipCurtain = false) {
  if (state.scene === 'chase' && scene !== 'chase' && state.chaseController) {
    state.chaseController.destroy();
    state.chaseController = null;
  }
  const actNames = {
    explore: '第一幕 · 提灯验物',
    trial: '第二幕 · 北镇抚司堂审',
    chase: '第三幕 · 殿内擒凶',
  };
  if (!skipCurtain && state.scene !== scene) {
    playSceneCurtain(actNames[scene] || '锦衣听辞');
  }
  state.scene = scene;
  el.sceneExplore.classList.toggle('hidden', scene !== 'explore');
  el.sceneTrial.classList.toggle('hidden', scene !== 'trial');
  el.sceneChase.classList.toggle('hidden', scene !== 'chase');
  updateLinearStepper(scene);

  if (scene === 'explore') {
    sound.setMode('explore');
  } else if (scene === 'trial') {
    const sp = getCurrentSuspect();
    sound.setMode(sp && sp.defense <= 50 ? 'climax' : 'trial');
    renderCurrentStatement();
  } else if (scene === 'chase') {
    sound.setMode('chase');
    await mountChaseMinigame(state.activeChaseCase);
  }
}

function renderChaseCaseTabs() {
  el.chaseCaseTabs?.querySelectorAll('.chase-case-btn').forEach((btn) => {
    const cid = btn.dataset.chaseCase;
    btn.classList.toggle('active', cid === state.activeChaseCase);
    btn.classList.toggle('cleared', state.clearedChaseCases.has(cid));
  });
}

async function mountChaseMinigame(caseId = state.activeChaseCase) {
  state.activeChaseCase = caseId;
  renderChaseCaseTabs();
  if (state.chaseController) {
    state.chaseController.destroy();
    state.chaseController = null;
  }
  el.chaseMount.innerHTML = '<div class="chase-loading">正在布阵明代享殿追捕场……</div>';
  try {
    const mod = await import(`./chase.js?v=${Date.now()}`);
    state.chaseController = mod.startChaseMinigame(el.chaseMount, {
      caseId: state.activeChaseCase,
      sound,
      onWin: () => {
        state.clearedChaseCases.add(state.activeChaseCase);
        updateMenuStatuses();
        sound.playDiscover();
        showToast(`${getActiveCase().title} 元凶已当场擒获！请即刻呈递定案奏疏领赏！`);
        switchScene('trial', true);
        renderVerdictEvidenceStrip();
        setTimeout(() => openModal(el.verdictModal), 360);
      },
      onSkip: () => {
        switchScene('trial');
        renderVerdictEvidenceStrip();
        openModal(el.verdictModal);
      },
    });
  } catch (err) {
    el.chaseMount.innerHTML = '<div class="chase-loading">殿内擒凶模块正在部署中，请稍候片刻再切换案件。</div>';
  }
}

// ===== 场景一：提灯夜勘 + 高清文物光学放大镜找破绽 =====
function setupLanternExplore() {
  el.exploreCanvas.addEventListener('pointermove', (e) => {
    const rect = el.exploreCanvas.getBoundingClientRect();
    el.exploreCanvas.style.setProperty('--lx', `${e.clientX - rect.left}px`);
    el.exploreCanvas.style.setProperty('--ly', `${e.clientY - rect.top}px`);
  });

  el.exploreCanvas.querySelectorAll('.hotspot').forEach((btn) => {
    btn.addEventListener('pointerenter', () => sound.playHover());
    btn.addEventListener('click', () => {
      sound.playPaper();
      openInspectModal(btn.dataset.spot);
    });
  });

  // 第一阶段：按住拨开表层搜寻物证（约 0.85 秒爽快拨雾，随后进入第二阶段放大镜找破绽）
  const startHold = () => {
    const id = state.currentInspectSpotId;
    if (!id || state.uncoveredSpots.has(id) || state.inspectProgress >= 100) return;
    state.inspectHolding = true;
    el.inspectIconWrap.classList.add('holding');
    tickInspectHold();
  };

  const stopHold = () => {
    state.inspectHolding = false;
    el.inspectIconWrap.classList.remove('holding');
    if (state.inspectRaf) cancelAnimationFrame(state.inspectRaf);
  };

  el.btnInspectHold?.addEventListener('pointerdown', startHold);
  window.addEventListener('pointerup', stopHold);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && el.inspectModal.classList.contains('open') && !state.inspectHolding) {
      const id = state.currentInspectSpotId;
      if (id && !state.uncoveredSpots.has(id)) {
        e.preventDefault();
        startHold();
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && el.inspectModal.classList.contains('open')) stopHold();
  });

  // 第二阶段：光学放大镜移动与点击寻找真实破绽点（拨开表层后自动激活）
  el.inspectIconWrap.addEventListener('pointermove', (e) => {
    const id = state.currentInspectSpotId;
    if (id && !state.uncoveredSpots.has(id)) {
      el.inspectLens.classList.add('hidden');
      return;
    }
    const spot = getExploreSpot(id);
    const rect = el.inspectIconWrap.getBoundingClientRect();
    const rx = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const ry = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    const px = (rx / rect.width) * 100;
    const py = (ry / rect.height) * 100;

    el.inspectLens.classList.remove('hidden');
    el.inspectLens.style.left = `${rx}px`;
    el.inspectLens.style.top = `${ry}px`;
    const zoom = 1.85;
    el.inspectLens.style.backgroundImage = `url('${el.inspectArtImg.src}')`;
    el.inspectLens.style.backgroundSize = `${rect.width * zoom}px ${rect.height * zoom}px`;
    el.inspectLens.style.backgroundPosition = `${56 - rx * zoom}px ${56 - ry * zoom}px`;

    if (spot && !state.inspectedSpots.has(id)) {
      const dist = Math.hypot(px - spot.targetX, py - spot.targetY);
      el.inspectLens.classList.toggle('lens-hot', dist <= spot.radius);
      el.inspectLens.classList.toggle('lens-warm', dist > spot.radius && dist <= spot.radius * 1.8);
    } else {
      el.inspectLens.classList.remove('lens-hot', 'lens-warm');
    }
  });

  el.inspectIconWrap.addEventListener('pointerleave', () => {
    el.inspectLens.classList.add('hidden');
  });

  el.inspectIconWrap.addEventListener('click', (e) => {
    const id = state.currentInspectSpotId;
    const spot = getExploreSpot(id);
    if (!spot || !state.uncoveredSpots.has(id) || state.inspectedSpots.has(id)) return;
    const rect = el.inspectIconWrap.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const dist = Math.hypot(px - spot.targetX, py - spot.targetY);

    if (dist <= spot.radius) {
      state.inspectedSpots.add(id);
      el.inspectStampMark.style.left = `${spot.targetX}%`;
      el.inspectStampMark.style.top = `${spot.targetY}%`;
      el.inspectStampMark.classList.remove('hidden');
      el.inspectClueText.innerHTML = highlightKeyTerms(spot.clue);
      el.inspectClueText.classList.add('revealed');
      el.inspectDoneFooter.classList.remove('hidden');
      el.inspectDesc.textContent = '破绽已查明！点击「收入案卷」继续勘验。';
      sound.playDiscover();
      fx.spawnBurstAtElement(el.inspectStampMark, 'crimson');
      updateExploreProgress();
    } else {
      sound.playClick();
      el.inspectDesc.textContent = dist <= spot.radius * 1.8
        ? '很接近了！留意放大镜泛红发光处，再点击细查！'
        : '此处并无明显异样，请移动放大镜查看文物其他部位。';
    }
  });

  el.btnInspectCollect.addEventListener('click', () => {
    sound.playClick();
    closeModal(el.inspectModal);
    updateExploreProgress();
  });
}

function tickInspectHold() {
  if (!state.inspectHolding) return;
  const prevBucket = Math.floor(state.inspectProgress / 25);
  state.inspectProgress = Math.min(100, state.inspectProgress + 3.2);
  const nextBucket = Math.floor(state.inspectProgress / 25);
  el.inspectProgressFill.style.width = `${state.inspectProgress}%`;
  el.inspectVeil.style.opacity = `${Math.max(0, 1 - state.inspectProgress / 100)}`;
  if (nextBucket > prevBucket && state.inspectProgress < 100) {
    sound.playInspectProgress(state.inspectProgress);
  }
  if (state.inspectProgress >= 100) {
    state.inspectHolding = false;
    el.inspectIconWrap.classList.remove('holding');
    el.inspectVeil.style.opacity = '0';
    el.inspectVeil.classList.add('hidden');
    el.inspectSearchControls.classList.add('hidden');
    state.uncoveredSpots.add(state.currentInspectSpotId);
    const spot = getExploreSpot(state.currentInspectSpotId);
    el.inspectDesc.textContent = `第二步：${spot?.desc || '移动放大镜寻找文物破绽处并点击！'}`;
    sound.playSwitch();
    fx.spawnBurstAtElement(el.inspectIconWrap, 'gold');
    return;
  }
  state.inspectRaf = requestAnimationFrame(tickInspectHold);
}

function openInspectModal(spotId) {
  const spot = getExploreSpot(spotId);
  if (!spot) return;
  state.currentInspectSpotId = spotId;
  const done = state.inspectedSpots.has(spotId);
  const uncovered = done || state.uncoveredSpots.has(spotId);
  state.inspectProgress = uncovered ? 100 : 0;

  el.inspectTitle.textContent = spot.title;
  el.inspectArtImg.src = spot.art;
  el.inspectVeil.classList.toggle('hidden', uncovered);
  el.inspectVeil.style.opacity = uncovered ? '0' : '1';
  el.inspectSearchControls.classList.toggle('hidden', uncovered);
  el.inspectProgressFill.style.width = `${state.inspectProgress}%`;
  el.inspectLens.classList.add('hidden');
  el.inspectStampMark.style.left = `${spot.targetX}%`;
  el.inspectStampMark.style.top = `${spot.targetY}%`;
  el.inspectStampMark.classList.toggle('hidden', !done);
  el.inspectClueText.innerHTML = highlightKeyTerms(spot.clue);
  el.inspectClueText.classList.toggle('revealed', done);
  el.inspectDoneFooter.classList.toggle('hidden', !done);
  el.inspectDesc.textContent = done
    ? '此处破绽已查明，可移动放大镜重温细节。'
    : uncovered
      ? `第二步：${spot.desc}`
      : '第一步：按住按钮（或长按 Space）拨开表层搜出物证！';
  openModal(el.inspectModal);
}

// 堂审点击物证大图时的纯高清检视模式
function openEvidenceViewer(ev) {
  state.currentInspectSpotId = null;
  el.inspectTitle.textContent = ev.name;
  el.inspectDesc.textContent = `${ev.category} · 移动鼠标可用放大镜细看文物纹理`;
  el.inspectArtImg.src = getEvidenceArt(ev.id);
  el.inspectVeil.classList.add('hidden');
  el.inspectSearchControls.classList.add('hidden');
  el.inspectLens.classList.add('hidden');
  el.inspectStampMark.classList.add('hidden');
  el.inspectClueText.innerHTML = highlightKeyTerms(ev.detail || ev.summary);
  el.inspectClueText.classList.add('revealed');
  el.inspectDoneFooter.classList.remove('hidden');
  openModal(el.inspectModal);
}

// ===== 逐句戳穿谎言翻页逻辑 =====
function renderCurrentStatement() {
  const sp = getCurrentSuspect();
  if (!sp) return;
  if (sp.defense <= 0) {
    el.stmtIndexLabel.textContent = '已画押认罪';
    playDialogue(sp.name, `（垂首丧气、面如死灰）大人不必再审，罪臣所知所为皆已当堂画押招供，再无半分隐瞒……`, '该嫌疑人防线已彻底击溃');
    return;
  }
  const list = getSuspectStatements(sp.id);
  if (!list.length) return;
  const idx = ((state.statementIndex % list.length) + list.length) % list.length;
  state.statementIndex = idx;
  el.stmtIndexLabel.textContent = `证词 ${idx + 1} / ${list.length}`;
  playDialogue(sp.name, `「${list[idx].text}」`, '翻阅证词揪出谎言，点击「戳穿此句」或拖入物证！');
}

const CASE_VERDICT_OPTIONS = {
  dingling: {
    method: {
      hidden_passage_clock: '调快观星台更漏伪造时辰，借西壁检修暗格绕过封条潜入',
      bribe_guard: '贿赂守陵千户胡振海，夜半开启享殿正门盗取玉圭',
      roof_breakin: '夜潜享殿屋脊，揭瓦破窗坠绳入室行窃',
    },
    motive: {
      cover_fake_jade: '三年前私以岫玉偷换苍璧，畏惧明日内府复验败露而毁证',
      sell_treasure: '勾结京外黑市巨贾，盗卖苍璧玉圭牟取暴利',
      frame_rival: '与工部画师沈青梧素有私怨，蓄意构陷同僚',
    },
  },
  yongling: {
    method: {
      hidden_passage_clock: '调快更漏伪造时辰，借迷魂沉香炉与地库暗道运走十万两官银',
      bribe_guard: '贿赂叛逃番子头目赵铁衣，夜半开启银库铁门运走官银',
      roof_breakin: '夜潜永陵银库屋脊，撬开气窗吊运十万两官银',
    },
    motive: {
      cover_fake_jade: '早年贪墨官银以暗灰铅锭充数，畏惧明日钦差盘库败露灭迹',
      sell_treasure: '勾结陵外马帮，盗卖永陵修缮官银中饱私囊',
      frame_rival: '与户部银库主事周明远素有私怨，蓄意构陷夺权',
    },
  },
  xuande: {
    method: {
      hidden_passage_clock: '调快法坛漏刻伪造时辰，借青烟幻粉与宝殿八卦暗格潜入窃印',
      bribe_guard: '贿赂守印校尉秦百川，夜半开殿门盗走宣德金印',
      roof_breakin: '夜施轻功跃上宝殿屋脊，破窗盗取御赐宣德金印',
    },
    motive: {
      cover_fake_jade: '三年前以鎏金铜印偷换真印，畏惧明日钦差验印败露灭迹',
      sell_treasure: '盗取御赐宣德金印变卖筹集白莲教军资',
      frame_rival: '与尚宝司女司印林清晏素有积怨，蓄意构陷夺权',
    },
  },
};

function renderVerdictEvidenceStrip() {
  if (!state.session || !el.verdictEvidenceStrip) return;
  const evs = state.session.evidences.filter((e) => e.unlocked);
  el.verdictEvidenceStrip.innerHTML = evs
    .map((ev) => `
      <div class="verdict-ev-chip" title="${escapeHtml(ev.summary)}">
        <img src="${escapeHtml(getEvidenceArt(ev.id))}" alt="${escapeHtml(ev.name)}" />
        <span>${escapeHtml(ev.name.slice(0, 6))}</span>
      </div>
    `).join('');

  // 同步更新结案弹窗中的作案手法与动机选项文案（贴合当前卷宗）
  const opts = CASE_VERDICT_OPTIONS[state.activeChaseCase] || CASE_VERDICT_OPTIONS.dingling;
  if (el.verdictMethod) {
    Array.from(el.verdictMethod.options).forEach((o) => {
      if (opts.method[o.value]) o.textContent = opts.method[o.value];
    });
  }
  if (el.verdictMotive) {
    Array.from(el.verdictMotive.options).forEach((o) => {
      if (opts.motive[o.value]) o.textContent = opts.motive[o.value];
    });
  }
}

function updateExploreProgress() {
  const count = state.inspectedSpots.size;
  const remain = Math.max(0, 4 - count);
  el.exploreBadge.textContent = `${count}/4`;
  el.exploreProgressText.textContent = `已验明 ${count} / 4`;
  el.exploreCanvas.querySelectorAll('.hotspot').forEach((btn) => {
    btn.classList.toggle('done', state.inspectedSpots.has(btn.dataset.spot));
  });
  if (count >= 4) {
    el.exploreStatusText.textContent = '4 处现场破绽已悉数查明！请即刻移步「北镇抚司堂审」提审涉案人等！';
    el.btnGoTrial.disabled = false;
    el.btnGoTrial.textContent = '验物已毕 · 升堂提审 →';
    el.btnGoTrial.classList.add('ready-pulse');
  } else {
    el.btnGoTrial.disabled = true;
    el.btnGoTrial.textContent = `尚余 ${remain} 处待验`;
    el.btnGoTrial.classList.remove('ready-pulse');
    if (count > 0) {
      el.exploreStatusText.textContent = `已查明 ${count} / 4 处破绽，请继续提灯查完剩余 ${remain} 处后即可升堂！`;
    }
  }
}

// ===== 12+ 零门槛实时推理罗盘（严格按已解锁口供阶段推导，绝不重复推荐已用物证） =====
function computeCompass() {
  const s = state.session;
  if (!s) return null;
  const hasEv = (id) => s.evidences.some((e) => e.id === id && e.unlocked);
  const hasTest = (id) => s.testimonies.some((t) => t.id === id);
  const evName = (id) => s.evidences.find((e) => e.id === id)?.name || id;
  const getSp = (id) => s.suspects.find((x) => x.id === id);
  const hu = getSp('hu_zhenhai');
  const shen = getSp('shen_qingwu');
  const lu = getSp('lu_chengen');

  if (!hasEv('ev_wine_bill')) {
    return {
      step: '线索 1 / 5',
      body: `先提审${hu?.name || '守卫'}，向其出示「${evName('ev_wood_token')}」，查清门缝残证的来历！`,
      targetSuspectId: 'hu_zhenhai',
      recommendEvidenceId: 'ev_wood_token',
      btnLabel: `去审${hu?.name || '守卫'}`,
    };
  }
  if (!hasEv('ev_secret_letter')) {
    return {
      step: '线索 2 / 5',
      body: hu && hu.defense <= 50
        ? `${hu.name}心防已动摇！趁热出示「${evName('ev_wine_bill')}」或发动「绣春威压」，逼出关键密件！`
        : `继续提审${hu?.name || '守卫'}，出示「${evName('ev_wine_bill')}」追问其夜里拾得何物！`,
      targetSuspectId: 'hu_zhenhai',
      recommendEvidenceId: 'ev_wine_bill',
      btnLabel: `继续审${hu?.name || '守卫'}`,
    };
  }
  if (!hasEv('ev_blueprint')) {
    return {
      step: '线索 3 / 5',
      body: shen && !hasTest('t_shen_2')
        ? `转审${shen.name}，先点「以礼相待」或出示「${evName('ev_jade_record')}」卸下戒心，再以「${evName('ev_incense_ash')}」破防！`
        : `${shen?.name || '知情人'}已松口！向其出示「${evName('ev_incense_ash')}」，套出「${evName('ev_blueprint')}」！`,
      targetSuspectId: 'shen_qingwu',
      recommendEvidenceId: shen && hasTest('t_shen_2') ? 'ev_incense_ash' : 'ev_jade_record',
      btnLabel: `去审${shen?.name || '知情人'}`,
    };
  }
  if (lu && lu.defense > 0) {
    // 严格按后端 flags 对应的口供节点判断：未出 t_lu_2 -> 香灰/幻粉；未出 t_lu_3 -> 残图；已出 t_lu_3 -> 密函绝杀！
    let nextEv = 'ev_secret_letter';
    if (!hasTest('t_lu_2')) {
      nextEv = 'ev_incense_ash';
    } else if (!hasTest('t_lu_3')) {
      nextEv = 'ev_blueprint';
    } else {
      nextEv = 'ev_secret_letter';
    }
    return {
      step: '线索 4 / 5',
      body: `所有线索直指真凶${lu.name}！提审他并出示「${evName(nextEv)}」击破其心理防线！`,
      targetSuspectId: 'lu_chengen',
      recommendEvidenceId: nextEv,
      btnLabel: `提审${lu.name}`,
    };
  }
  if (!state.clearedChaseCases.has(state.activeChaseCase)) {
    return {
      step: '终局 · 擒凶',
      body: `真凶${lu?.name || ''}心防彻底崩溃，掀翻案几企图夺路而逃！立刻拔刀进入「三 · 殿内擒凶」将其生擒！`,
      targetSuspectId: null,
      recommendEvidenceId: null,
      goChase: true,
      btnLabel: '⚔️ 拔刀擒凶',
    };
  }
  return {
    step: '终局 5 / 5',
    body: '真凶已当场擒获！真相大白，立刻点击右上角「呈递奏疏」指认真凶封赏结案！',
    targetSuspectId: null,
    recommendEvidenceId: null,
    openVerdict: true,
    btnLabel: '立刻呈递奏疏',
  };
}

function showCenterScroll({ img, kicker, title, body, confirmText = '明白，继续审讯', onConfirm = null }) {
  sound.playPaper();
  const src = img || './assets/bg_hall.png';
  el.centerScrollImg.src = src;
  const mediaBox = el.centerScrollImg.closest('.center-scroll-media');
  if (mediaBox) {
    mediaBox.classList.toggle('is-portrait', src.includes('portrait_'));
  }
  el.centerScrollKicker.textContent = kicker || '破绽击破 · 关键招供';
  el.centerScrollTitle.textContent = title || '关键线索';
  el.centerScrollBody.innerHTML = highlightKeyTerms(body || '');
  if (el.btnCenterScrollConfirm) el.btnCenterScrollConfirm.textContent = confirmText;
  centerScrollOnConfirm = onConfirm;
  openModal(el.centerScrollModal);
}

// ===== 惊堂木精准拍案 QTE（丝滑从容，金色区宽 40% 且实时亮灯提示） =====
function runGavelQte(actionLabel, leftImgUrl) {
  return new Promise((resolve) => {
    state.gavelActive = true;
    state.gavelPos = 10;
    state.gavelDir = 1;
    state.gavelResolve = resolve;
    el.gavelActionLabel.textContent = actionLabel;
    const sp = getCurrentSuspect();
    el.gavelLeftImg.src = leftImgUrl || './assets/ev_wood_token.png';
    el.gavelRightImg.src = sp ? sp.portrait : './assets/portrait_lu.png';
    el.gavelBlock.classList.remove('slam');
    el.gavelOverlay.classList.remove('hidden');
    const sweet = el.gavelOverlay.querySelector('.gavel-sweetspot');
    sound.setMode('climax');

    const loop = () => {
      if (!state.gavelActive) return;
      state.gavelPos += state.gavelDir * 1.22;
      if (state.gavelPos >= 94) { state.gavelPos = 94; state.gavelDir = -1; }
      if (state.gavelPos <= 6) { state.gavelPos = 6; state.gavelDir = 1; }
      el.gavelNeedle.style.left = `${state.gavelPos}%`;
      const inZone = state.gavelPos >= 30 && state.gavelPos <= 70;
      sweet?.classList.toggle('in-zone', inZone);
      el.btnGavelStrike.classList.toggle('ready-pulse', inZone);
      state.gavelRaf = requestAnimationFrame(loop);
    };
    state.gavelRaf = requestAnimationFrame(loop);
  });
}

function triggerGavelStrike() {
  if (!state.gavelActive) return;
  state.gavelActive = false;
  if (state.gavelRaf) cancelAnimationFrame(state.gavelRaf);

  const perfect = state.gavelPos >= 30 && state.gavelPos <= 70;
  el.gavelBlock.classList.add('slam');
  sound.playGavel(perfect);
  fx.spawnBurstAtElement(el.gavelBlock, perfect ? 'crimson' : 'gold');

  const resolve = state.gavelResolve;
  state.gavelResolve = null;
  setTimeout(() => {
    el.gavelOverlay.classList.add('hidden');
    resolve?.(perfect);
  }, 240);
}

// ===== 视觉小说打字机演播（重点词自动加粗标红） =====
function playDialogue(speaker, text, meta = '点击对话区可快进') {
  if (state.typewriterTimer) clearInterval(state.typewriterTimer);
  el.vnSpeaker.textContent = speaker;
  el.vnDialogueMeta.textContent = meta;
  state.fullDialogueText = text;
  el.vnDialogueText.textContent = '';

  let idx = 0;
  state.typewriterTimer = setInterval(() => {
    idx += 3;
    if (idx >= text.length) {
      el.vnDialogueText.innerHTML = highlightKeyTerms(text);
      clearInterval(state.typewriterTimer);
      state.typewriterTimer = null;
    } else {
      el.vnDialogueText.textContent = text.slice(0, idx);
    }
  }, 20);
}

function finishDialogueImmediately() {
  if (state.typewriterTimer) {
    clearInterval(state.typewriterTimer);
    state.typewriterTimer = null;
    el.vnDialogueText.innerHTML = highlightKeyTerms(state.fullDialogueText);
  }
}

function triggerActorPose(poseClass) {
  el.portraitFrame.classList.remove('act-speak', 'act-flinch', 'act-defend');
  void el.portraitFrame.offsetWidth;
  el.portraitFrame.classList.add(poseClass);
}

function spawnCustomBubble(text) {
  const rect = el.portraitFrame.getBoundingClientRect();
  const node = document.createElement('div');
  node.className = 'emotion-bubble';
  node.textContent = text;
  node.style.left = `${rect.right - 24}px`;
  node.style.top = `${rect.top + 38}px`;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 1400);
}

function triggerCameraZoom() {
  el.vnArena.classList.add('cam-zoom');
  setTimeout(() => el.vnArena.classList.remove('cam-zoom'), 520);
}

// ===== 核心渲染 =====
async function createNewSession() {
  state.busy = true;
  try {
    const data = await api('/api/session', {
      method: 'POST',
      body: JSON.stringify({ caseId: state.activeChaseCase || 'dingling' }),
    });
    state.session = data.session;
    state.currentSuspectId = state.session.suspects[0].id;
    state.newEvidenceIds.clear();
    state.newTestimonyIds.clear();
    state.unreadEvidences = false;
    state.unreadTestimonies = false;
    state.inspectedSpots.clear();
    state.uncoveredSpots.clear();
    updateExploreProgress();
    renderAll();
    const lastLog = state.session.logs[state.session.logs.length - 1];
    if (lastLog) playDialogue(lastLog.speaker, lastLog.text);
  } catch (err) {
    showToast(err.message);
  } finally {
    state.busy = false;
  }
}

function renderHeader() {
  const s = state.session;
  if (!s) return;
  el.timeLeftValue.textContent = `${s.timeLeft} / ${s.maxTime} 刻`;
  el.timeBarFill.style.width = `${Math.max(0, (s.timeLeft / s.maxTime) * 100)}%`;
  el.timeStatPill.classList.toggle('alert-danger', s.timeLeft <= 3);

  el.authorityValue.textContent = `${s.authority} / ${s.maxAuthority}`;
  el.authorityStatPill.classList.toggle('alert-danger', s.authority <= 1);
  el.authorityTokens.innerHTML = Array.from({ length: s.maxAuthority }, (_, i) => {
    return `<span class="auth-token ${i >= s.authority ? 'spent' : ''}"></span>`;
  }).join('');

  const llmOn = state.aiConfig.enabled && Boolean(state.aiConfig.apiKey.trim());
  el.aiStatusDot.classList.toggle('llm-on', llmOn);
  el.aiModeLabel.textContent = llmOn ? 'LLM 增强' : '本地引擎';
}

function renderSuspects() {
  const s = state.session;
  if (!s) return;
  const compass = computeCompass();
  el.suspectList.innerHTML = s.suspects
    .map((sp) => {
      const em = EMOTION_META[sp.emotion] || EMOTION_META.calm;
      const pct = Math.max(0, Math.min(100, Math.round((sp.defense / sp.maxDefense) * 100)));
      const active = sp.id === state.currentSuspectId ? 'active' : '';
      const isRec = compass && compass.targetSuspectId === sp.id && sp.id !== state.currentSuspectId;
      return `
        <button class="suspect-card ${active} ${isRec ? 'guide-recommend' : ''}" data-suspect-id="${sp.id}">
          <img class="suspect-thumb" src="${escapeHtml(sp.portrait)}" alt="${escapeHtml(sp.name)}" />
          <div class="suspect-card-info">
            <div class="suspect-card-top">
              <span class="suspect-card-name">${escapeHtml(sp.name)}</span>
              ${isRec ? '<span class="recommend-tag">荐</span>' : `<span class="emotion-pill ${em.cls}">${em.label}</span>`}
            </div>
            <div class="suspect-card-role">${escapeHtml(sp.title)} · 防线 ${sp.defense}</div>
            <div class="mini-bar"><div class="mini-bar-fill ${pct <= 40 ? 'low' : ''}" style="width:${pct}%"></div></div>
          </div>
        </button>
      `;
    })
    .join('');

  el.suspectList.querySelectorAll('.suspect-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playSwitch();
      state.currentSuspectId = btn.dataset.suspectId;
      state.statementIndex = 0;
      renderAll();
      const sp = getCurrentSuspect();
      if (sp) {
        triggerActorPose('act-speak');
        renderCurrentStatement();
        if (state.scene === 'trial') sound.setMode(sp.defense <= 50 ? 'climax' : 'trial');
      }
    });
  });
}

// 根据【当前正在提审的嫌疑人】与真实已解锁口供节点动态计算最有效物证（绝不重复推荐已用物证）
function getRecommendedEvidenceForCurrentSuspect() {
  const s = state.session;
  const sp = getCurrentSuspect();
  if (!s || !sp || sp.defense <= 0) return null;
  const hasEv = (id) => s.evidences.some((e) => e.id === id && e.unlocked);
  const hasTest = (id) => s.testimonies.some((t) => t.id === id);

  if (sp.id === 'hu_zhenhai') {
    if (!hasEv('ev_wine_bill')) return 'ev_wood_token';
    if (!hasEv('ev_secret_letter')) return 'ev_wine_bill';
    return null;
  }
  if (sp.id === 'shen_qingwu') {
    if (!hasEv('ev_blueprint')) {
      return !hasTest('t_shen_2') ? 'ev_jade_record' : 'ev_incense_ash';
    }
    return null;
  }
  if (sp.id === 'lu_chengen') {
    if (!hasTest('t_lu_2')) return 'ev_incense_ash';
    if (!hasTest('t_lu_3') && hasEv('ev_blueprint')) return 'ev_blueprint';
    if (hasEv('ev_secret_letter')) return 'ev_secret_letter';
    if (hasEv('ev_blueprint') && !hasTest('t_lu_3')) return 'ev_blueprint';
    return null;
  }
  return null;
}

function renderDossier() {
  const s = state.session;
  if (!s) return;
  const unlockedEvs = s.evidences.filter((e) => e.unlocked);
  el.evidenceCount.textContent = `${unlockedEvs.length}/${s.evidences.length}`;
  el.testimonyCount.textContent = `${s.testimonies.length}`;
  el.tabEvidences.classList.toggle('active', state.dossierTab === 'evidences');
  el.tabTestimonies.classList.toggle('active', state.dossierTab === 'testimonies');
  el.unreadEvDot.classList.toggle('hidden', !state.unreadEvidences);
  el.unreadTestDot.classList.toggle('hidden', !state.unreadTestimonies);

  const recEvId = getRecommendedEvidenceForCurrentSuspect();
  if (state.dossierTab === 'evidences') {
    el.dossierList.innerHTML = unlockedEvs
      .map((ev) => {
        const isNew = state.newEvidenceIds.has(ev.id);
        const isRec = recEvId === ev.id;
        return `
        <div class="dossier-item ${isNew ? 'is-new' : ''} ${isRec ? 'guide-recommend' : ''}" draggable="true" data-drag-type="evidence" data-drag-id="${ev.id}">
          <div class="evidence-art-banner" data-view-ev="${ev.id}" title="点击放大检视文物细节">
            <img src="${escapeHtml(getEvidenceArt(ev.id))}" alt="${escapeHtml(ev.name)}" />
            ${isRec ? '<span class="new-badge" style="background:#dfa958;color:#1d1109;">推荐出示</span>' : isNew ? '<span class="new-badge">NEW</span>' : ''}
          </div>
          <div class="evidence-card-foot">
            <div class="evidence-card-meta">
              <div class="dossier-title">${escapeHtml(ev.name)}</div>
              <div class="evidence-card-sub">${escapeHtml(ev.summary)}</div>
            </div>
            <button class="mini-action-btn" data-quick-present="${ev.id}">拍案出示</button>
          </div>
        </div>
      `;
      })
      .join('');

    el.dossierList.querySelectorAll('[data-view-ev]').forEach((box) => {
      box.addEventListener('click', () => {
        const ev = unlockedEvs.find((x) => x.id === box.dataset.viewEv);
        if (ev) { sound.playClick(); openEvidenceViewer(ev); }
      });
    });

    el.dossierList.querySelectorAll('[data-quick-present]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.newEvidenceIds.delete(btn.dataset.quickPresent);
        performActionWithQte({ actionType: 'present', evidenceId: btn.dataset.quickPresent }, '拍案亮证 · 惊堂对决');
      });
    });
  } else {
    el.dossierList.innerHTML = s.testimonies
      .map((t) => {
        const isNew = state.newTestimonyIds.has(t.id);
        const avatar = getSuspectTheme(t.suspectId)?.portrait || SUSPECT_PORTRAIT_MAP[t.suspectId] || './assets/portrait_lu.png';
        return `
        <div class="dossier-item ${isNew ? 'is-new' : ''}" draggable="true" data-drag-type="testimony" data-drag-id="${t.id}">
          <div class="dossier-item-row">
            <img class="suspect-thumb" src="${avatar}" alt="${escapeHtml(t.suspectName)}" />
            <div class="dossier-main">
              <div class="dossier-item-head">
                <span class="dossier-title">${escapeHtml(t.title)}</span>
                ${isNew ? '<span class="new-badge">NEW</span>' : `<span class="dossier-cat">${escapeHtml(t.suspectName)}</span>`}
              </div>
              <p class="dossier-body">「${highlightKeyTerms(t.content)}」</p>
              <div class="dossier-action-row">
                <button class="mini-action-btn" data-quick-confront="${t.id}">以此对质</button>
              </div>
            </div>
          </div>
        </div>
      `;
      })
      .join('');

    el.dossierList.querySelectorAll('[data-quick-confront]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.newTestimonyIds.delete(btn.dataset.quickConfront);
        performActionWithQte({ actionType: 'confront', testimonyId: btn.dataset.quickConfront }, '口供对质 · 揭穿谎言');
      });
    });
  }

  // 绑定拖拽拍案事件 + 抓起音效
  el.dossierList.querySelectorAll('[draggable="true"]').forEach((card) => {
    card.addEventListener('dragstart', (e) => {
      sound.playDragStart();
      e.dataTransfer.setData('text/plain', JSON.stringify({
        type: card.dataset.dragType,
        id: card.dataset.dragId,
      }));
    });
  });
}

function renderStage() {
  const sp = getCurrentSuspect();
  if (!sp) return;
  const em = EMOTION_META[sp.emotion] || EMOTION_META.calm;
  const pct = Math.max(0, Math.min(100, Math.round((sp.defense / sp.maxDefense) * 100)));

  el.vnArena.className = `vn-arena mood-${sp.emotion || 'calm'}`;
  el.portraitFrame.classList.toggle('act-collapse', sp.defense === 0);
  el.suspectPortrait.src = sp.portrait;
  el.suspectPortrait.alt = sp.name;
  el.emotionBadge.className = `emotion-pill ${em.cls}`;
  el.emotionBadge.textContent = em.label;
  el.suspectName.textContent = sp.name;
  el.suspectTitle.textContent = sp.title;
  el.defenseValue.textContent = `${sp.defense} / ${sp.maxDefense}`;
  el.defenseFill.style.width = `${pct}%`;
  el.defenseFill.className = `defense-fill ${pct <= 35 ? 'critical' : pct <= 70 ? 'shaken' : ''}`;

  const canPressure = sp.defense > 0 && sp.defense <= 50;
  el.btnPressure.classList.toggle('ready-pulse', canPressure);
  el.btnToggleTally?.classList.toggle('ready-pulse', canPressure);
  el.pressureDesc.textContent = sp.defense === 0
    ? '目标已彻底破防'
    : canPressure
      ? '时机成熟！可强行突破'
      : '防线 ≤ 50 可强行突破';

  el.quickQuestions.innerHTML = (sp.suggestedQuestions || [])
    .map((q) => `<button type="button" class="quick-chip" data-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`)
    .join('');

  el.quickQuestions.querySelectorAll('.quick-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      closeAllPopovers();
      runAction({ actionType: 'ask', message: chip.dataset.q }, false);
    });
  });
}

function renderHistoryModal() {
  if (!state.session) return;
  el.historyList.innerHTML = state.session.logs
    .map((entry) => `
      <div class="history-entry ${entry.type === 'breakthrough' ? 'breakthrough' : ''}">
        <div class="history-speaker">${escapeHtml(entry.speaker)}</div>
        <div>${escapeHtml(entry.text)}</div>
      </div>
    `)
    .join('');
}

function renderCompass() {
  const c = computeCompass();
  if (!c) return;
  el.compassStep.textContent = c.step;
  el.compassBody.innerHTML = highlightKeyTerms(c.body);
  el.btnCompassGo.textContent = c.btnLabel;
}

function renderAll() {
  applyCaseSuspectThemesToSession();
  renderHeader();
  renderSuspects();
  renderDossier();
  renderStage();
  renderCompass();
}

function triggerBreakthroughFx(title, defenseDelta, perfectGavel = false) {
  triggerCameraZoom();
  triggerActorPose('act-flinch');

  el.stagePanel.classList.remove('shake');
  void el.stagePanel.offsetWidth;
  el.stagePanel.classList.add('shake');

  fx.spawnBurstAtElement(el.portraitFrame, 'crimson');
  fx.spawnBurstAtElement(el.defenseBox, 'gold');
}

async function performActionWithQte(payload, label) {
  if (!state.session || state.busy) return;
  if (state.session.status === 'concluded') {
    showToast('本案已结案，请点击「重审」开启新局');
    return;
  }
  const leftImg = payload.evidenceId ? getEvidenceArt(payload.evidenceId) : './assets/bg_hall.png';
  const perfect = await runGavelQte(label, leftImg);
  await runAction(payload, perfect);
}

let cutinTimer = null;
function showCenterMeterCutin({ kicker, deltaText, title, fromPct, toPct, transitionText, warnMode = false }) {
  if (!el.centerMeterCutin) return;
  clearTimeout(cutinTimer);
  el.centerMeterCutin.classList.toggle('warn-mode', warnMode);
  el.cutinKicker.textContent = kicker;
  el.cutinDelta.textContent = deltaText;
  el.cutinTitle.textContent = title;
  el.cutinTransition.textContent = transitionText;

  // 先把残影条和主条定格在旧值，再触发平滑延迟扣血动画
  el.cutinBarGhost.style.transition = 'none';
  el.cutinBarFill.style.transition = 'none';
  el.cutinBarGhost.style.width = `${Math.max(0, Math.min(100, fromPct))}%`;
  el.cutinBarFill.style.width = `${Math.max(0, Math.min(100, fromPct))}%`;
  el.centerMeterCutin.classList.remove('hidden');

  requestAnimationFrame(() => {
    void el.centerMeterCutin.offsetWidth;
    el.cutinBarFill.style.transition = 'width 0.32s cubic-bezier(0.22, 1, 0.36, 1)';
    el.cutinBarGhost.style.transition = 'width 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.25s';
    el.cutinBarFill.style.width = `${Math.max(0, Math.min(100, toPct))}%`;
    el.cutinBarGhost.style.width = `${Math.max(0, Math.min(100, toPct))}%`;
  });

  cutinTimer = setTimeout(() => {
    el.centerMeterCutin.classList.add('hidden');
  }, 1550);
}

async function runAction(payload, perfectGavel = false) {
  if (!state.session || state.busy) return;
  if (state.session.status === 'concluded') {
    showToast('本案已结案，请点击「重审」开启新局');
    return;
  }

  // 记录动作前的防线、情绪与公信，供屏幕正中特写条做旧值→新值残影动画
  const prevSp = getCurrentSuspect();
  const prevDefense = prevSp ? prevSp.defense : 100;
  const prevMaxDefense = prevSp ? prevSp.maxDefense : 100;
  const prevEmotion = prevSp ? prevSp.emotion : 'calm';
  const prevAuthority = state.session.authority;
  const maxAuthority = state.session.maxAuthority;

  state.busy = true;
  try {
    const res = await api(`/api/session/${state.session.id}/action`, {
      method: 'POST',
      body: JSON.stringify({
        suspectId: state.currentSuspectId,
        ...payload,
        aiConfig: state.aiConfig,
      }),
    });

    const fb = res.feedback;
    if (fb.unlockedEvidences?.length) {
      fb.unlockedEvidences.forEach((ev) => state.newEvidenceIds.add(ev.id));
      if (state.dossierTab !== 'evidences') state.unreadEvidences = true;
    }
    if (fb.unlockedTestimonies?.length) {
      fb.unlockedTestimonies.forEach((t) => state.newTestimonyIds.add(t.id));
      if (state.dossierTab !== 'testimonies') state.unreadTestimonies = true;
    }

    state.session = res.session;
    renderAll();

    const spAfter = getCurrentSuspect();
    const afterDefense = spAfter ? spAfter.defense : prevDefense;
    const afterEmotion = spAfter ? spAfter.emotion : prevEmotion;
    const prevEmLabel = (EMOTION_META[prevEmotion] || EMOTION_META.calm).label;
    const afterEmLabel = (EMOTION_META[afterEmotion] || EMOTION_META.calm).label;

    if (fb.isBreakthrough) {
      triggerBreakthroughFx(fb.breakthroughTitle, fb.defenseDelta, perfectGavel);
      spawnEmotionBubble(afterEmotion);
      el.vnDialogueText.classList.remove('lie-shatter');
      void el.vnDialogueText.offsetWidth;
      el.vnDialogueText.classList.add('lie-shatter');
      if (fb.defenseDelta < 0) {
        showCenterMeterCutin({
          kicker: perfectGavel ? '惊堂绝杀 · 谎言碎裂！' : '破绽击破 · 心理防线骤降',
          deltaText: `${fb.defenseDelta}`,
          title: `${spAfter?.name || fb.speaker} · 防线 ${prevDefense} → ${afterDefense}`,
          fromPct: (prevDefense / prevMaxDefense) * 100,
          toPct: (afterDefense / prevMaxDefense) * 100,
          transitionText: prevEmotion !== afterEmotion ? `${prevEmLabel}  →  ${afterEmLabel}` : `${afterEmLabel} · 谎言已被戳穿`,
        });
      }
      // 线性剧情推进：真凶防线归 0（或全员防线归 0）时，触发全屏「元凶夺路而逃」过渡动画 -> 自动进入第三幕擒凶！
      const allZero = state.session.suspects.every((x) => x.defense <= 0);
      const luBroken = ((spAfter && spAfter.id === 'lu_chengen' && afterDefense === 0) || allZero) && !state.chaseTriggered;
      const unlockedEv = fb.unlockedEvidences?.[0];
      setTimeout(() => {
        if (luBroken) {
          state.chaseTriggered = true;
          playStoryCutscene({
            kicker: '紧 急 变 故 · 元 凶 欲 逃',
            img: getSuspectTheme('lu_chengen')?.portrait || './assets/portrait_lu.png',
            title: `${getSuspectTheme('lu_chengen')?.name || '主犯'}防线尽溃 · 掀案夺路而逃！`,
            body: `${fb.reply}\n\n眼见铁证如山、主犯已无从抵赖，竟趁乱掀翻案几并召出伏兵企图夺路毁证！岂能容其走脱——即刻拔刀进入第三幕「殿内擒凶」！`,
            btnText: '⚔️ 拔刀追捕 · 进入殿内擒凶！',
            onContinue: () => switchScene('chase'),
          });
        } else {
          showCenterScroll({
            img: unlockedEv ? getEvidenceArt(unlockedEv.id) : (spAfter?.portrait || './assets/bg_hall.png'),
            kicker: perfectGavel ? '惊堂绝杀 · 破绽击破' : '破绽击破 · 关键招供',
            title: fb.breakthroughTitle || '防线受挫',
            body: unlockedEv
              ? `${fb.reply}\n\n【新获铁证】已解锁「${unlockedEv.name}」：${unlockedEv.summary}`
              : fb.reply,
          });
        }
      }, 1550);
    } else {
      const isDefended =
        fb.defenseDelta === 0 &&
        (payload.actionType === 'present' || payload.actionType === 'confront' || payload.actionType === 'pressure');
      if (isDefended) {
        // 拿错物证/质证未中：绝不播心理防线扣血动画，播放嫌疑人「护盾防御」动画与清脆格挡音
        sound.playDefend();
        triggerActorPose('act-defend');
        spawnCustomBubble('🛡️ 心防稳固');
        showToast('此证未能戳中破绽，嫌疑人从容挡回！（心理防线未减）');
      } else {
        if (perfectGavel) triggerCameraZoom();
        triggerActorPose(fb.defenseDelta < 0 ? 'act-flinch' : 'act-speak');
        if (fb.defenseDelta < 0) {
          sound.playShaken();
          spawnEmotionBubble(afterEmotion);
          showCenterMeterCutin({
            kicker: '心防动摇',
            deltaText: `${fb.defenseDelta}`,
            title: `${spAfter?.name || fb.speaker} · 防线 ${prevDefense} → ${afterDefense}`,
            fromPct: (prevDefense / prevMaxDefense) * 100,
            toPct: (afterDefense / prevMaxDefense) * 100,
            transitionText: prevEmotion !== afterEmotion ? `${prevEmLabel}  →  ${afterEmLabel}` : `${afterEmLabel} · 言辞露出破绽`,
          });
        }
      }
    }
    if (fb.authorityDelta < 0) {
      fx.spawnFloatText(el.authorityStatPill, `${fb.authorityDelta} 公信`, 'authority');
    }

    const meta = perfectGavel ? '惊堂绝杀！点击可快进' : '点击对话区可快进';
    playDialogue(fb.speaker, fb.reply, meta);

    const sp = getCurrentSuspect();
    if (sp && state.scene === 'trial') {
      sound.setMode(sp.defense <= 50 ? 'climax' : 'trial');
    }

    if (fb.hint) el.hintText.innerHTML = highlightKeyTerms(fb.hint);

    if (fb.unlockedEvidences?.length) {
      sound.playDiscover();
      showToast(`获得新物证：${fb.unlockedEvidences.map((e) => e.name).join('、')}`);
    } else if (fb.unlockedTestimonies?.length) {
      showToast(`录得关键口供：${fb.unlockedTestimonies.map((t) => t.title).join('、')}`);
    }

    if (state.session.timeLeft <= 0 && state.session.status === 'investigating') {
      showToast('刻漏已尽，寅时将至！请即刻呈递奏疏定案。');
      setTimeout(() => openModal(el.verdictModal), 450);
    }
  } catch (err) {
    showToast(err.message);
  } finally {
    state.busy = false;
  }
}

function openPicker(mode) {
  if (!state.session) return;
  const sp = getCurrentSuspect();
  if (mode === 'present') {
    const items = state.session.evidences.filter((e) => e.unlocked);
    el.pickerTitle.textContent = `向「${sp.name}」出示物证`;
    el.pickerDesc.textContent = '选择一件物证进入惊堂拍案对决（消耗 1 刻）。';
    el.pickerList.innerHTML = items
      .map((ev) => `
        <button class="picker-item" data-pick-id="${ev.id}">
          <img class="picker-thumb" src="${escapeHtml(getEvidenceArt(ev.id))}" alt="${escapeHtml(ev.name)}" />
          <div class="dossier-main">
            <div class="dossier-title">${escapeHtml(ev.name)}</div>
            <div class="dossier-body">${escapeHtml(ev.summary)}</div>
          </div>
        </button>
      `).join('');
    el.pickerList.querySelectorAll('.picker-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeModal(el.pickerModal);
        state.newEvidenceIds.delete(btn.dataset.pickId);
        performActionWithQte({ actionType: 'present', evidenceId: btn.dataset.pickId }, '拍案亮证 · 惊堂对决');
      });
    });
  } else {
    // 按【当前正在提审的嫌疑人】精准筛选有效口供（与后端 engine.mjs 对质判定 100% 同步！）
    const EFFECTIVE_CONFRONT = {
      shen_qingwu: new Set(['t_hu_2', 't_lu_1', 't_lu_2']),
      lu_chengen: new Set(['t_shen_3', 't_hu_3', 't_hu_2', 't_shen_2']),
      hu_zhenhai: new Set(['t_lu_1', 't_shen_2', 't_shen_3']),
    };
    const effectiveSet = EFFECTIVE_CONFRONT[sp.id] || new Set();
    const otherTestimonies = state.session.testimonies.filter((t) => t.suspectId !== sp.id);
    const effectiveItems = otherTestimonies.filter((t) => effectiveSet.has(t.id));
    // 优先展示有效矛盾口供；若尚未解锁有效口供，仅最多展示 2 条其他人的关键证词作为参考并明确提示
    const items = effectiveItems.length > 0 ? effectiveItems : otherTestimonies.slice(0, 2);

    el.pickerTitle.textContent = `向「${sp.name}」发起口供对质`;
    el.pickerDesc.textContent =
      effectiveItems.length > 0
        ? `已为你筛选出 ${effectiveItems.length} 条可与「${sp.name}」交叉质证的有效口供（消耗 1 刻）。`
        : `尚未录得可直接击破「${sp.name}」的矛盾口供，建议先审讯其他涉案人或出示物证！`;

    if (items.length === 0) {
      el.pickerList.innerHTML = `<div class="modal-desc" style="text-align:center;padding:18px 0;">暂无可与「${escapeHtml(sp.name)}」对质的他人口供，请先提审他人套取新供词。</div>`;
    } else {
      el.pickerList.innerHTML = items
        .map((t) => {
          const isEffective = effectiveSet.has(t.id);
          const avatar = getSuspectTheme(t.suspectId)?.portrait || SUSPECT_PORTRAIT_MAP[t.suspectId] || './assets/portrait_lu.png';
          return `
          <button class="picker-item confront-item sp-${escapeHtml(t.suspectId)} ${isEffective ? 'is-cross' : ''}" data-pick-id="${t.id}">
            <img class="confront-avatar" src="${avatar}" alt="${escapeHtml(t.suspectName)}" />
            <div class="dossier-main">
              <div class="confront-head">
                <div class="dossier-title">${escapeHtml(t.title)} · ${escapeHtml(t.suspectName)}</div>
                <div class="confront-badges">
                  ${isEffective ? '<span class="confront-badge cross">⚡ 有效矛盾·可击破</span>' : '<span class="confront-badge self">他人口供</span>'}
                </div>
              </div>
              <div class="dossier-body">「${highlightKeyTerms(t.content)}」</div>
            </div>
          </button>
        `;
        }).join('');
    }
    el.pickerList.querySelectorAll('.picker-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeModal(el.pickerModal);
        state.newTestimonyIds.delete(btn.dataset.pickId);
        performActionWithQte({ actionType: 'confront', testimonyId: btn.dataset.pickId }, '口供对质 · 揭穿谎言');
      });
    });
  }
  openModal(el.pickerModal);
}

// ===== 拖拽投放区绑定 =====
el.vnArena.addEventListener('dragover', (e) => {
  e.preventDefault();
  el.vnArena.classList.add('drop-active');
  el.vnDropHalo.classList.remove('hidden');
});
el.vnArena.addEventListener('dragleave', () => {
  el.vnArena.classList.remove('drop-active');
  el.vnDropHalo.classList.add('hidden');
});
el.vnArena.addEventListener('drop', (e) => {
  e.preventDefault();
  el.vnArena.classList.remove('drop-active');
  el.vnDropHalo.classList.add('hidden');
  sound.playDrop();
  try {
    const payload = JSON.parse(e.dataTransfer.getData('text/plain'));
    if (payload.type === 'evidence') {
      state.newEvidenceIds.delete(payload.id);
      performActionWithQte({ actionType: 'present', evidenceId: payload.id }, '飞掷物证 · 拍案惊堂');
    } else if (payload.type === 'testimony') {
      state.newTestimonyIds.delete(payload.id);
      performActionWithQte({ actionType: 'confront', testimonyId: payload.id }, '口供对质 · 揭穿谎言');
    }
  } catch { /* ignore */ }
});

// ===== 事件绑定 =====
// 主界面与卷宗事件绑定
el.btnMenuStartStory?.addEventListener('click', () => {
  sound.playDiscover();
  startCaseFlow('dingling');
});

el.btnMenuEndless?.addEventListener('click', () => {
  sound.playDiscover();
  startEndlessFlow();
});

el.menuCaseGrid?.querySelectorAll('.menu-scroll-card').forEach((card) => {
  card.addEventListener('pointerenter', () => sound.playHover());
  card.addEventListener('click', () => {
    sound.playDiscover();
    startCaseFlow(card.dataset.startCase);
  });
});

document.getElementById('btnMenuAudio')?.addEventListener('click', (e) => {
  const on = sound.toggle();
  e.currentTarget.textContent = `🎵 乐音：${on ? '开' : '关'}`;
  el.btnAudio.textContent = `乐音：${on ? '开' : '关'}`;
});

document.getElementById('btnMenuAi')?.addEventListener('click', () => {
  sound.playClick();
  el.btnAiConfig.click();
});

el.btnBackMenu?.addEventListener('click', () => {
  sound.playSwitch();
  showMainMenu();
});

el.btnCenterScrollConfirm?.addEventListener('click', () => {
  sound.playClick();
  closeModal(el.centerScrollModal);
  const cb = centerScrollOnConfirm;
  centerScrollOnConfirm = null;
  if (typeof cb === 'function') cb();
});

el.btnResultMenu?.addEventListener('click', () => {
  sound.playSwitch();
  closeModal(el.resultModal);
  showMainMenu();
});

el.btnResultShare?.addEventListener('click', async () => {
  sound.playDiscover();
  const c = getActiveCase();
  const rank = el.resultRank?.textContent || '甲上';
  const score = (el.resultScore?.textContent || '96 分').replace('断案评分：', '');
  const bounty = el.rewardBounty?.textContent || '钦赐赏银';
  const tags = Array.from(el.achievementShelf?.querySelectorAll('.ach-pill:not(.locked)') || []).map((n) => n.textContent.trim());
  await generateAndDownloadSharePoster({
    mode: 'story',
    title: `${c.title} · 奏疏结案录`,
    subtitle: '北 镇 抚 司 · 钦 赐 封 赏 战 报',
    sealText: '圣旨\n御批',
    rankBadge: rank,
    stats: [
      { label: '本案卷宗', value: c.title.replace(/^卷. · /, ''), accent: '#f8d896' },
      { label: '断案评分', value: score, accent: '#ffe28a' },
      { label: '圣旨封赏', value: bounty.split('·')[0].trim(), accent: '#ff9688' },
      { label: '查获物证', value: `${state.session?.evidences?.filter((e) => e.unlocked).length || 6} / 6`, accent: '#8ee5c2' },
    ],
    tags: tags.length ? tags : ['🏮 明察秋毫', '📜 铁证如山', '⚔️ 飞鱼擒凶'],
    quote: '绣春刀下无冤案，锦衣听辞镇皇陵。',
    bgUrl: c.exploreBg || './assets/menu_hero_bg.png',
    filename: `锦衣听辞-${c.id}-结案分享图.png`,
  });
  showToast('已生成华丽战报预览，可点击「保存高清海报到本地」下载 PNG！');
});

el.btnNextCase?.addEventListener('click', () => {
  sound.playDiscover();
  closeModal(el.resultModal);
  const idx = CASE_ORDER.indexOf(state.activeChaseCase);
  const nextId = idx >= 0 && idx < CASE_ORDER.length - 1 ? CASE_ORDER[idx + 1] : null;
  if (nextId) {
    startCaseFlow(nextId);
  } else {
    showMainMenu();
  }
});

el.btnCutsceneContinue?.addEventListener('click', () => {
  sound.playDiscover();
  el.cutsceneOverlay.classList.add('hidden');
  const cb = cutsceneOnContinue;
  cutsceneOnContinue = null;
  if (typeof cb === 'function') cb();
});

// 严控线性推进：顶栏一/二/三幕不可随意跳点，由剧情自动解锁推进
el.btnGoTrial.addEventListener('click', () => {
  if (state.inspectedSpots.size < 4) {
    showToast(`尚余 ${4 - state.inspectedSpots.size} 处现场破绽未验明，请先提灯查完！`);
    return;
  }
  playStoryCutscene({
    kicker: '第 一 幕 完 毕 · 移 步 公 堂',
    img: getActiveCase().exploreBg || './assets/bg_hall.png',
    title: '四处破绽尽现 · 升堂提审涉案人等！',
    body: '现场铁证已悉数收入案卷！北镇抚司公堂业已备妥，三名涉案官员均已带至堂下，请大人升堂审问、逐句戳穿谎言！',
    btnText: '🏮 升堂开审 · 进入第二幕',
    onContinue: () => switchScene('trial'),
  });
});
el.btnChaseBackTrial?.addEventListener('click', () => { sound.playSwitch(); switchScene('trial'); });
el.chaseCaseTabs?.querySelectorAll('.chase-case-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playSwitch();
    mountChaseMinigame(btn.dataset.chaseCase);
  });
});
el.btnChaseSkip?.addEventListener('click', () => {
  sound.playClick();
  switchScene('trial');
  renderVerdictEvidenceStrip();
  openModal(el.verdictModal);
});

el.btnToggleCompass?.addEventListener('click', () => {
  sound.playPaper();
  const isHidden = el.compassCard.classList.toggle('hidden');
  el.btnToggleCompass.textContent = isHidden ? '💡 求锦囊提示' : '收起锦囊';
});

el.btnStmtPrev?.addEventListener('click', () => {
  sound.playPaper();
  state.statementIndex -= 1;
  renderCurrentStatement();
});

el.btnStmtNext?.addEventListener('click', () => {
  sound.playPaper();
  state.statementIndex += 1;
  renderCurrentStatement();
});

el.btnCallOutLie?.addEventListener('click', () => {
  sound.playClick();
  const sp = getCurrentSuspect();
  if (sp && sp.defense <= 0) {
    showToast(`${sp.name}防线已彻底溃败，请转向其他涉案人或进入终局！`);
    return;
  }
  const list = getSuspectStatements(sp?.id);
  const stmt = list[state.statementIndex];
  if (stmt && !stmt.isLie) {
    sound.playShaken();
    showToast('这一句听来并无明显破绽，再翻翻上一句或下一句证词试试！');
    return;
  }
  openPicker('present');
});

el.tabEvidences.addEventListener('click', () => { sound.playPaper(); state.dossierTab = 'evidences'; state.unreadEvidences = false; renderDossier(); });
el.tabTestimonies.addEventListener('click', () => { sound.playPaper(); state.dossierTab = 'testimonies'; state.unreadTestimonies = false; renderDossier(); });

el.vnDialogueBox.addEventListener('click', finishDialogueImmediately);
el.btnOpenHistory.addEventListener('click', () => {
  sound.playPaper();
  renderHistoryModal();
  openModal(el.historyModal);
});

function closeAllPopovers() {
  el.tallyPopover?.classList.add('hidden');
  el.inquiryPopover?.classList.add('hidden');
}

el.btnToggleTally?.addEventListener('click', () => {
  const wasHidden = el.tallyPopover.classList.contains('hidden');
  closeAllPopovers();
  if (wasHidden) {
    sound.playPaper();
    el.tallyPopover.classList.remove('hidden');
  } else {
    sound.playClick();
  }
});

el.btnToggleInquiry?.addEventListener('click', () => {
  const wasHidden = el.inquiryPopover.classList.contains('hidden');
  closeAllPopovers();
  if (wasHidden) {
    sound.playPaper();
    el.inquiryPopover.classList.remove('hidden');
    el.askInput.focus();
  } else {
    sound.playClick();
  }
});

el.btnCloseTally?.addEventListener('click', () => { sound.playClick(); el.tallyPopover.classList.add('hidden'); });
el.btnCloseInquiry?.addEventListener('click', () => { sound.playClick(); el.inquiryPopover.classList.add('hidden'); });

el.askForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = el.askInput.value.trim();
  if (!text) return;
  el.askInput.value = '';
  closeAllPopovers();
  runAction({ actionType: 'ask', message: text }, false);
});

el.askInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    el.askForm.requestSubmit();
  }
});

el.btnCourtesy.addEventListener('click', () => { closeAllPopovers(); sound.playClick(); runAction({ actionType: 'courtesy' }, false); });
el.btnPresent.addEventListener('click', () => { closeAllPopovers(); sound.playClick(); openPicker('present'); });
el.btnConfront.addEventListener('click', () => { closeAllPopovers(); sound.playClick(); openPicker('confront'); });
el.btnPressure.addEventListener('click', () => { closeAllPopovers(); performActionWithQte({ actionType: 'pressure' }, '绣春威压 · 强破心防'); });

el.btnGavelStrike.addEventListener('click', triggerGavelStrike);
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && state.gavelActive) {
    e.preventDefault();
    triggerGavelStrike();
  }
});

el.btnStartCase.addEventListener('click', () => {
  sound.playClick();
  sound.startMusic('explore');
  closeModal(el.introModal);
});

el.btnCompassGo.addEventListener('click', () => {
  sound.playClick();
  const c = computeCompass();
  if (!c) return;
  if (c.goChase) {
    switchScene('chase');
    return;
  }
  if (c.openVerdict) {
    renderVerdictEvidenceStrip();
    openModal(el.verdictModal);
    return;
  }
  if (c.targetSuspectId) {
    state.currentSuspectId = c.targetSuspectId;
    if (c.recommendEvidenceId) state.dossierTab = 'evidences';
    renderAll();
    const sp = getCurrentSuspect();
    if (sp) {
      triggerActorPose('act-speak');
      playDialogue(sp.name, sp.bio, '已按推理罗盘提审目标');
    }
  }
});

// 点击公堂大立绘触发角色互动反馈（区分溃败认罪态 vs 嘴硬防御态，且贴合当前案件人物）
el.portraitFrame.style.cursor = 'pointer';
el.portraitFrame.title = '点击观察嫌疑人反应';
el.portraitFrame.addEventListener('click', () => {
  const sp = getCurrentSuspect();
  if (!sp) return;
  if (sp.defense <= 0) {
    sound.playPaper();
    spawnEmotionBubble('broken');
    const brokenLine =
      sp.id === 'lu_chengen'
        ? `（${sp.name}瘫软在地、面如死灰）罪臣业已画押认罪，愿听朝廷发落……大人莫再逼视罪臣了……`
        : `（${sp.name}垂首拱手、神色惶然）大人明察秋毫，下官所知一切皆已和盘托出，绝无半句隐瞒！`;
    playDialogue(sp.name, brokenLine, '心防已破 · 认罪伏法');
    return;
  }
  sound.playShaken();
  triggerActorPose('act-speak');
  spawnEmotionBubble(sp.emotion || 'calm');
  const activeReaction =
    sp.id === 'lu_chengen'
      ? `（${sp.name}拂袖冷哼）大人目不转睛盯着作甚？无凭无据，休想污蔑清誉！`
      : sp.id === 'shen_qingwu'
        ? `（${sp.name}神色微紧、低眉避视）大人若有实证问询，自当据实以告……`
        : `（${sp.name}神色慌张地挠头）大人别这么盯着看！现场那件残证真不是自己留下的！`;
  playDialogue(sp.name, activeReaction, '堂上对视 · 察言观色');
});

// 结案弹窗三人高清头像点选
el.culpritGrid?.querySelectorAll('.culprit-pick').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playClick();
    el.verdictCulprit.value = btn.dataset.culprit;
    el.culpritGrid.querySelectorAll('.culprit-pick').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
  });
});

el.btnAudio.addEventListener('click', () => {
  const on = sound.toggle();
  el.btnAudio.textContent = `乐音：${on ? '开' : '关'}`;
});

el.btnRestart.addEventListener('click', () => {
  state.chaseTriggered = false;
  createNewSession();
  switchScene('explore');
});

el.btnPlayAgain.addEventListener('click', () => {
  state.chaseTriggered = false;
  closeModal(el.resultModal);
  createNewSession();
  switchScene('explore');
});

el.btnVerdict.addEventListener('click', () => {
  sound.playClick();
  renderVerdictEvidenceStrip();
  openModal(el.verdictModal);
});

el.verdictForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.session || state.busy) return;
  state.busy = true;
  try {
    const res = await api(`/api/session/${state.session.id}/verdict`, {
      method: 'POST',
      body: JSON.stringify({
        culpritId: el.verdictCulprit.value,
        methodKey: el.verdictMethod.value,
        motiveKey: el.verdictMotive.value,
      }),
    });
    state.session = res.session;
    const r = res.result;
    closeModal(el.verdictModal);
    el.resultRank.textContent = r.rank;
    el.resultScore.textContent = `断案评分：${r.score} 分`;
    el.resultTitle.textContent = r.endingTitle;
    el.resultMemorial.innerHTML = highlightKeyTerms(r.memorialText);
    el.resultTruth.innerHTML = highlightKeyTerms(r.truthReveal);

    // 圣旨恩赏（赏银封爵）与本局成就勋章结算
    const rewardMap = {
      perfect: { bounty: '钦赐赏银 五千两 · 赐蟒袍玉带', title: '晋升：锦衣卫北镇抚司指挥佥事' },
      good: { bounty: '钦赐赏银 两千两 · 赐飞鱼服一袭', title: '晋升：锦衣卫北镇抚司正千户' },
      wrong_culprit: { bounty: '罚俸半年 · 戴罪立功', title: '圣旨批示：着令重审此案，毋枉毋纵' },
      timeout: { bounty: '罚俸三月 · 记过察看', title: '圣旨批示：虽逾时辰，仍须严查余党' },
    };
    const rw = rewardMap[r.endingId] || rewardMap.good;
    if (el.rewardBounty) el.rewardBounty.textContent = rw.bounty;
    if (el.rewardTitleGrant) el.rewardTitleGrant.textContent = rw.title;

    const unlockedCount = state.session.evidences.filter((ev) => ev.unlocked).length;
    const achievements = [
      { icon: '🏮', name: '明察秋毫', unlocked: state.inspectedSpots.size >= 4, tip: '提灯验明全部 4 处破绽' },
      { icon: '📜', name: '铁证如山', unlocked: unlockedCount >= 6, tip: '集齐全部 6 件明代物证' },
      { icon: '🛡️', name: '礼法兼备', unlocked: state.session.authority >= 4, tip: '保持锦衣公信 ≥ 4' },
      { icon: '⚔️', name: '飞鱼擒凶', unlocked: state.clearedChaseCases.size >= 1, tip: '殿内擒凶亲手擒获元凶' },
      { icon: '👑', name: '圣眷正隆', unlocked: r.endingId === 'perfect', tip: '达成甲上完美结案' },
    ];
    if (el.achievementShelf) {
      el.achievementShelf.innerHTML = achievements
        .map((a) => `<span class="ach-pill ${a.unlocked ? '' : 'locked'}" title="${a.tip}">${a.icon} ${a.name}${a.unlocked ? ' ✓' : ''}</span>`)
        .join('');
    }

    // 结案后自动衔接下一卷（卷一 -> 卷二 -> 卷三）
    state.clearedChaseCases.add(state.activeChaseCase);
    updateMenuStatuses();
    if (el.btnNextCase) {
      const curIdx = CASE_ORDER.indexOf(state.activeChaseCase);
      const nextId = curIdx >= 0 && curIdx < CASE_ORDER.length - 1 ? CASE_ORDER[curIdx + 1] : null;
      el.btnNextCase.textContent = nextId
        ? `📜 启封下一案：${CASE_CATALOG[nextId].title} →`
        : '👑 三案全破 · 返回主界面';
    }

    setTimeout(() => {
      openModal(el.resultModal);
      sound.playVerdict();
      fx.spawnBurstAtElement(el.resultRank, 'gold');
      fx.spawnBurstAtElement(el.rewardBounty, 'crimson');
    }, 200);
    renderAll();
  } catch (err) {
    showToast(err.message);
  } finally {
    state.busy = false;
  }
});

el.btnAiConfig.addEventListener('click', () => {
  el.aiEnabled.checked = state.aiConfig.enabled;
  el.aiBaseUrl.value = state.aiConfig.baseUrl;
  el.aiApiKey.value = state.aiConfig.apiKey;
  el.aiModel.value = state.aiConfig.model;
  openModal(el.aiModal);
});

el.aiConfigForm.addEventListener('submit', (e) => {
  e.preventDefault();
  state.aiConfig = {
    enabled: el.aiEnabled.checked,
    baseUrl: el.aiBaseUrl.value.trim(),
    apiKey: el.aiApiKey.value.trim(),
    model: el.aiModel.value.trim(),
  };
  closeModal(el.aiModal);
  renderHeader();
  showToast(
    state.aiConfig.enabled && state.aiConfig.apiKey
      ? `已切换至外部 LLM 增强模式（${state.aiConfig.model || '默认 gpt-4o-mini'}）`
      : '已启用本地内置语义推理引擎（离线可用）'
  );
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => closeModal(document.getElementById(btn.dataset.close)));
});

// 初始化
mountStaticIcons();
fx.init();
setupLanternExplore();
initMenuParticlesAndAudio();
applyCaseMetadata();
createNewSession();
