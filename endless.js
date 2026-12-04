// 《锦衣听辞》无尽模式 · 殿内无双（纯粹步骤三爽打 + 每波三选一技能强化 + 6大主动技 + 拾连斩裂字回血 + 华丽战报分享）
// 保持与主线「殿内擒凶」一致的明代紫檀享殿画风与鎏金朱红 UI 质感
import { generateAndDownloadSharePoster } from './sharePoster.js';

const COMBO_SHATTER = 10;
const MAX_ACTIVE_ENEMIES = 16; // 场上同时存在怪上限，保证高波次如潮增援但 60fps 绝不卡顿

const WIDTH = 860;
const HEIGHT = 480;
const FLOOR = { left: 72, top: 118, right: 788, bottom: 426 };
const PILLARS = [
  { x: 240, y: 224, r: 23 },
  { x: 620, y: 224, r: 23 },
  { x: 240, y: 354, r: 23 },
  { x: 620, y: 354, r: 23 },
];
const TAU = Math.PI * 2;
const BEST_WAVE_KEY = 'jinyi_endless_best_wave_v1';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const UPGRADE_POOL = [
  {
    id: 'slash_power',
    icon: '🗡️',
    name: '绣春狂斩',
    tag: '普攻强化',
    desc: '拔刀伤害 +1，挥砍范围 +18%，弧度更广',
    apply(u) { u.slashDmg += 1; u.slashReach *= 1.18; u.slashSpread = Math.min(2.6, u.slashSpread + 0.25); },
  },
  {
    id: 'blade_wave',
    icon: '🌪️',
    name: '凌波刀气',
    tag: '新增远程',
    desc: '每次拔刀顺势斩出穿透金红剑气（叠加增加剑气道数）',
    apply(u) { u.waveCount += 1; },
  },
  {
    id: 'multi_chain',
    icon: '⛓️',
    name: '三连锁魂',
    tag: 'Q 飞锁强化',
    desc: '玄铁飞锁额外齐发 +2 道锁链，冷却缩短 18%',
    apply(u) { u.chainExtra += 2; u.chainCdMult *= 0.82; },
  },
  {
    id: 'shock_thunder',
    icon: '💥',
    name: '惊雷震岳',
    tag: 'E 震荡强化',
    desc: '绣春震荡范围 +28%，伤害 +2，冷却缩短 18%',
    apply(u) { u.shockRadius *= 1.28; u.shockDmg += 2; u.shockCdMult *= 0.82; },
  },
  {
    id: 'ult_dragon',
    icon: '🐉',
    name: '飞鱼绝斩·极',
    tag: 'R 大招强化',
    desc: '无尽大招伤害 +3，范围扩大，冷却缩短 22%',
    apply(u) { u.ultDmg += 3; u.ultRadius *= 1.18; u.ultCdMult *= 0.78; },
  },
  {
    id: 'fire_dash',
    icon: '🔥',
    name: '踏雪炎步',
    tag: 'Space 强化',
    desc: '移速 +14%，疾步冷却 -22%，路径留下灼烧火墙',
    apply(u) { u.speedMult *= 1.14; u.dashCdMult *= 0.78; u.fireTrail += 1; },
  },
  {
    id: 'kill_haste',
    icon: '⚡',
    name: '连斩回气',
    tag: '全技减CD',
    desc: '每击杀 1 名敌人，所有技能冷却额外缩减 0.45 秒',
    apply(u) { u.killRefund += 0.45; },
  },
  {
    id: 'parry_master',
    icon: '🛡️',
    name: '金钟弹反',
    tag: '右键/K 强化',
    desc: '弹反窗口 +35%，弹反反伤 +2，每次完美弹反全技能冷却 -1.2 秒',
    apply(u) { u.parryWindow += 0.14; u.parryDmg += 2; u.parryRefund += 1.2; },
  },
  {
    id: 'heal_elixir',
    icon: '❤️',
    name: '金疮回春',
    tag: '续航强化',
    desc: '立即回复 2 点气血，气血上限 +1',
    apply(u, p) { p.maxHp += 1; p.hp = Math.min(p.maxHp, p.hp + 2); },
  },
];

const ENEMY_TEMPLATES = {
  sentinel: { label: '暗卫', hp: 2, speed: 128, r: 14, color: '#2b313a', trim: '#c7a05e', melee: true },
  raider: { label: '伏兵', hp: 2, speed: 158, r: 14, color: '#4a2120', trim: '#e0a95b', melee: true },
  marksman: { label: '镖手', hp: 2, speed: 120, r: 14, color: '#3b242c', trim: '#df8c52', ranged: 'dart', range: 230, cd: 2.3 },
  shade: { label: '影傀', hp: 2, speed: 112, r: 14, color: '#1b3538', trim: '#70d6cb', ranged: 'talisman', range: 220, cd: 2.5 },
  acolyte: { label: '教众', hp: 3, speed: 146, r: 15, color: '#2d213a', trim: '#d5a9f0', melee: true },
  boss_lu: { label: '陆承恩', hp: 10, speed: 132, r: 19, color: '#243a4d', trim: '#f2cf7e', boss: true, ranged: 'smoke', range: 240, cd: 1.9 },
  boss_wei: { label: '魏忠良', hp: 12, speed: 142, r: 19, color: '#5c181d', trim: '#f8d585', boss: true, ranged: 'dartFan', range: 250, cd: 2.1 },
  boss_taoist: { label: '玄冥道人', hp: 14, speed: 126, r: 20, color: '#22382f', trim: '#82f0d6', boss: true, shield: true, ranged: 'talismanRing', range: 260, cd: 2.3 },
};

function legalPos(x, y, r) {
  if (x < FLOOR.left + r || x > FLOOR.right - r || y < FLOOR.top + r || y > FLOOR.bottom - r) return false;
  return PILLARS.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r);
}

function moveWithSlide(actor, dx, dy) {
  if (legalPos(actor.x + dx, actor.y, actor.r)) actor.x += dx;
  if (legalPos(actor.x, actor.y + dy, actor.r)) actor.y += dy;
}

export function startEndlessMinigame(container, { sound, onBackMenu } = {}) {
  const bestStored = Number(localStorage.getItem(BEST_WAVE_KEY) || 1);

  container.innerHTML = `
    <div class="endless-wrap" style="position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#140c09;overflow:hidden;user-select:none;">
      <div class="endless-hud" style="position:absolute;top:10px;left:16px;right:16px;z-index:8;display:flex;align-items:center;justify-content:space-between;gap:12px;pointer-events:none;">
        <div style="display:flex;align-items:center;gap:10px;background:rgba(28,16,12,0.88);border:1px solid rgba(235,194,118,0.45);border-radius:8px;padding:6px 14px;">
          <span id="endWaveText" style="font-family:var(--font-serif);font-size:16px;font-weight:700;color:#f8d896;">第 1 波</span>
          <span style="color:rgba(255,255,255,0.28)">|</span>
          <span id="endRemainText" style="font-size:12.5px;color:#e8d8c2;">余敌 0</span>
          <span style="color:rgba(255,255,255,0.28)">|</span>
          <span id="endKillText" style="font-size:12.5px;color:#ffb4a8;">斩获 0</span>
          <span style="color:rgba(255,255,255,0.28)">|</span>
          <span id="endBestText" style="font-size:12px;color:#8ee5c2;">最高 第 ${bestStored} 波</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <div id="endComboBadge" style="display:none;font-family:var(--font-serif);font-size:18px;font-weight:700;color:#ffe28a;text-shadow:0 0 12px rgba(224,69,56,0.85);background:rgba(150,28,22,0.8);border:1px solid #f8d896;border-radius:99px;padding:3px 14px;">0 连斩</div>
          <div id="endHpBar" style="background:rgba(28,16,12,0.88);border:1px solid rgba(224,69,56,0.55);border-radius:8px;padding:6px 12px;font-size:15px;letter-spacing:2px;">❤️❤️❤️❤️❤️</div>
        </div>
      </div>

      <canvas id="endlessCanvas" width="${WIDTH}" height="${HEIGHT}" style="width:100%;height:100%;max-width:1060px;max-height:590px;object-fit:contain;border-radius:8px;cursor:crosshair;"></canvas>

      <div id="endSkillBar" style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);z-index:8;display:flex;align-items:center;gap:7px;background:rgba(24,13,10,0.92);border:1px solid rgba(235,194,118,0.45);border-radius:10px;padding:6px 12px;pointer-events:none;">
        <div class="esk" data-k="slash" style="padding:4px 9px;border-radius:6px;background:rgba(223,169,88,0.16);border:1px solid rgba(223,169,88,0.45);font-size:12px;color:#f8d896;"><strong>左键/J</strong> 拔刀</div>
        <div class="esk" data-k="parry" style="padding:4px 9px;border-radius:6px;background:rgba(85,180,155,0.2);border:1px solid rgba(110,224,196,0.65);font-size:12px;color:#9ef2de;"><strong>右键/K</strong> 弹反 <span class="ecd"></span></div>
        <div class="esk" data-k="dash" style="padding:4px 9px;border-radius:6px;background:rgba(255,255,255,0.06);border:1px solid rgba(223,169,88,0.35);font-size:12px;color:#eee;"><strong>Space</strong> 疾步 <span class="ecd"></span></div>
        <div class="esk" data-k="chain" style="padding:4px 9px;border-radius:6px;background:rgba(255,255,255,0.06);border:1px solid rgba(110,198,188,0.45);font-size:12px;color:#9de8df;"><strong>Q</strong> 飞锁 <span class="ecd"></span></div>
        <div class="esk" data-k="shock" style="padding:4px 9px;border-radius:6px;background:rgba(255,255,255,0.06);border:1px solid rgba(242,188,92,0.45);font-size:12px;color:#ffd88a;"><strong>E</strong> 震荡 <span class="ecd"></span></div>
        <div class="esk" data-k="ult" style="padding:4px 11px;border-radius:6px;background:linear-gradient(135deg,rgba(184,45,35,0.62),rgba(110,22,16,0.85));border:1px solid #f8d896;font-size:12px;color:#fff0d4;"><strong>R</strong> 飞鱼绝斩 <span class="ecd"></span></div>
      </div>

      <div id="endUpgradeOverlay" class="hidden" style="position:absolute;inset:0;z-index:20;background:rgba(12,7,5,0.86);backdrop-filter:blur(6px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;">
        <div style="font-family:var(--font-serif);font-size:13px;letter-spacing:5px;color:#dfa958;margin-bottom:6px;">波 次 告 捷 · 锦 衣 进 阶</div>
        <h3 id="endUpgradeTitle" style="font-family:var(--font-serif);font-size:26px;color:#f8d896;margin-bottom:18px;">第 1 波清剿完毕！请选择一项武学强化（按 1 / 2 / 3）</h3>
        <div id="endUpgradeCards" style="display:grid;grid-template-columns:repeat(3,minmax(190px,240px));gap:14px;"></div>
      </div>

      <div id="endGameOverOverlay" class="hidden" style="position:absolute;inset:0;z-index:22;background:rgba(14,7,6,0.9);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px;">
        <div style="max-width:460px;width:100%;background:linear-gradient(180deg,#281510,#150b09);border:2px solid #f8d896;border-top:5px solid #e04538;border-radius:12px;padding:24px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.85);">
          <div style="font-family:var(--font-serif);font-size:12px;letter-spacing:5px;color:#dfa958;margin-bottom:6px;">无 尽 战 报 · 锦 衣 无 双</div>
          <h3 style="font-family:var(--font-serif);font-size:28px;color:#f8d896;margin-bottom:14px;">力 战 终 局</h3>
          <div id="endSummaryStats" style="font-family:var(--font-serif);font-size:15px;line-height:1.9;color:#f0e4d0;margin-bottom:20px;"></div>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
            <button id="btnEndRetry" class="btn btn-crimson">⚔️ 再战无尽</button>
            <button id="btnEndShare" class="btn btn-gold">🖼️ 保存华丽分享图</button>
            <button id="btnEndMenu" class="btn btn-ghost">🏮 返回主界面</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#endlessCanvas');
  const ctx = canvas.getContext('2d');
  const elWave = container.querySelector('#endWaveText');
  const elRemain = container.querySelector('#endRemainText');
  const elKill = container.querySelector('#endKillText');
  const elBest = container.querySelector('#endBestText');
  const elCombo = container.querySelector('#endComboBadge');
  const elHp = container.querySelector('#endHpBar');
  const elUpOverlay = container.querySelector('#endUpgradeOverlay');
  const elUpTitle = container.querySelector('#endUpgradeTitle');
  const elUpCards = container.querySelector('#endUpgradeCards');
  const elOver = container.querySelector('#endGameOverOverlay');
  const elOverStats = container.querySelector('#endSummaryStats');
  const skillNodes = {};
  container.querySelectorAll('.esk').forEach((n) => { skillNodes[n.dataset.k] = n; });

  const sfx = (fn) => {
    try { sound?.[fn]?.(); } catch { /* ignore */ }
  };

  let destroyed = false;
  let rafId = null;
  let lastTs = performance.now();
  let currentChoices = [];

  const keys = new Set();
  const state = createFreshState(bestStored);

  function createFreshState(bestWave) {
    return {
      mode: 'playing', // 'playing' | 'upgrade' | 'gameover'
      wave: 1,
      bestWave,
      kills: 0,
      combo: 0,
      maxCombo: 0,
      shatterCount: 0,
      chosenUpgrades: [],
      comboTimer: 0,
      shatters: [],
      hitstop: 0,
      shake: 0,
      flash: 0,
      damageFlash: 0,
      lowHpPhase: 0,
      banner: { text: '第 1 波 · 暗卫来袭！', life: 1.8 },
      player: {
        x: 430, y: 310, r: 15, facing: -Math.PI / 2,
        hp: 5, maxHp: 5, invuln: 0,
        dashTime: 0, dashAngle: 0,
        parryTime: 0, parrySuccessFlash: 0,
        cdDash: 0, cdSlash: 0, cdParry: 0, cdChain: 0, cdShock: 0, cdUlt: 0,
      },
      upg: {
        slashDmg: 2,
        slashReach: 88,
        slashSpread: 1.35,
        parryWindow: 0.4,
        parryDmg: 3,
        parryRefund: 0.6,
        waveCount: 0,
        chainExtra: 0,
        chainCdMult: 1,
        shockRadius: 145,
        shockDmg: 3,
        shockCdMult: 1,
        ultDmg: 6,
        ultRadius: 280,
        ultCdMult: 1,
        speedMult: 1,
        dashCdMult: 1,
        fireTrail: 0,
        killRefund: 0.35,
      },
      enemies: [],
      projectiles: [], // enemy projectiles
      playerWaves: [], // player blade waves
      chains: [],
      fireZones: [],
      rings: [],
      slashes: [],
      sparks: [],
      floats: [],
      pendingSpawns: [],
      spawnTimer: 0,
    };
  }

  function addSpark(x, y, color, count = 10, speed = 150) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const sp = 40 + Math.random() * speed;
      state.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.25 + Math.random() * 0.22, color, size: 2 + Math.random() * 2.5 });
    }
    if (state.sparks.length > 260) state.sparks.splice(0, state.sparks.length - 260);
  }

  function addFloat(x, y, text, color = '#ffe28a') {
    state.floats.push({ x, y, text, color, life: 0.72 });
  }

  function spawnWave(waveNum) {
    state.wave = waveNum;
    if (waveNum > state.bestWave) {
      state.bestWave = waveNum;
      localStorage.setItem(BEST_WAVE_KEY, String(waveNum));
    }
    state.pendingSpawns = [];
    // 波次越往后总兵力越多，配合场上上限 16 只形成源源不断的流畅增援潮
    const baseCount = 6 + Math.floor(waveNum * 3.2);
    const pool = waveNum === 1
      ? ['sentinel', 'raider', 'marksman']
      : waveNum === 2
        ? ['sentinel', 'raider', 'marksman', 'shade']
        : ['sentinel', 'raider', 'marksman', 'shade', 'acolyte'];

    for (let i = 0; i < baseCount; i++) {
      const type = pool[Math.floor(Math.random() * pool.length)];
      state.pendingSpawns.push({ type, delay: i < 5 ? 0 : 0.35 });
    }

    let title = `第 ${waveNum} 波 · 群敌围攻！`;
    if (waveNum % 3 === 0) {
      const bosses = ['boss_lu', 'boss_wei', 'boss_taoist'];
      const bType = bosses[(Math.floor(waveNum / 3) - 1) % bosses.length];
      state.pendingSpawns.unshift({ type: bType, delay: 0 });
      title = `第 ${waveNum} 波 · 首领「${ENEMY_TEMPLATES[bType].label}」现身！`;
    }
    state.banner = { text: title, life: 2.1 };
    state.spawnTimer = 0.05;
    updateHud();
  }

  function createEnemy(typeKey) {
    const tpl = ENEMY_TEMPLATES[typeKey];
    const hpScale = 1 + (state.wave - 1) * 0.14;
    const speedScale = 1 + Math.min(0.45, (state.wave - 1) * 0.035);
    const edge = Math.floor(Math.random() * 4);
    let x = 430;
    let y = 140;
    if (edge === 0) { x = 130 + Math.random() * 600; y = FLOOR.top + 22; }
    else if (edge === 1) { x = 130 + Math.random() * 600; y = FLOOR.bottom - 22; }
    else if (edge === 2) { x = FLOOR.left + 22; y = 150 + Math.random() * 250; }
    else { x = FLOOR.right - 22; y = 150 + Math.random() * 250; }
    const maxHp = Math.max(1, Math.round(tpl.hp * hpScale));
    return {
      ...tpl,
      x, y,
      hp: maxHp,
      maxHp,
      speed: tpl.speed * speedScale,
      facing: 0,
      stun: 0,
      hurt: 0,
      kx: 0, ky: 0,
      // 刚入场立刻具备极强攻击欲望，不再发呆
      fireCd: 0.22 + Math.random() * 0.32,
      meleeCd: 0.14,
      meleeWind: 0,
      ward: Boolean(tpl.shield),
      wardTimer: 0,
    };
  }

  function nearestEnemyAngle() {
    let best = null;
    let bestD = Infinity;
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const d = dist(state.player, e);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best ? angleTo(state.player, best) : state.player.facing;
  }

  function damageEnemy(e, dmg, knockAngle, knockForce = 220, stunTime = 0.22) {
    if (e.hp <= 0) return;
    if (e.ward && dmg < 4) {
      e.ward = false;
      e.wardTimer = 6.5;
      addFloat(e.x, e.y - 22, '破盾!', '#82f0d6');
      addSpark(e.x, e.y, '#82f0d6', 14, 170);
      sfx('playGavel');
      return;
    }
    e.hp -= dmg;
    e.hurt = 0.16;
    e.stun = Math.max(e.stun, stunTime);
    e.kx = Math.cos(knockAngle) * knockForce;
    e.ky = Math.sin(knockAngle) * knockForce;

    // 每次命中累计连斩并直接显示在受击敌人头顶；达 10 连斩轰然裂字特效 + 回复半颗心 + 从头计数！
    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    state.comboTimer = 3.2;
    e.comboTag = { count: state.combo, life: 0.95 };

    if (state.combo >= COMBO_SHATTER) {
      state.combo = 0;
      state.shatterCount += 1;
      state.hitstop = 0.065;
      state.shake = Math.max(state.shake, 11);
      state.rings.push({ x: e.x, y: e.y, maxR: 128, life: 0.42, max: 0.42, color: '#ffe28a' });
      state.rings.push({ x: e.x, y: e.y, maxR: 88, life: 0.34, max: 0.34, color: '#ff5d52' });
      addSpark(e.x, e.y - 16, '#ffe28a', 26, 260);
      addSpark(e.x, e.y - 16, '#ff5d52', 14, 220);
      // 裂开的两半书法大字飞散（不再自动回血，改为强力破斩震荡 + 全技能缩减 1.5s 冷却）
      state.shatters.push(
        { x: e.x - 10, y: e.y - 26, vx: -135, vy: -95, rot: -0.05, vrot: -2.8, text: '拾连', life: 0.78, max: 0.78 },
        { x: e.x + 12, y: e.y - 26, vx: 135, vy: -88, rot: 0.05, vrot: 2.8, text: '斩破!', life: 0.78, max: 0.78 },
      );
      const p = state.player;
      p.cdDash = Math.max(0, p.cdDash - 1.5);
      p.cdChain = Math.max(0, p.cdChain - 1.5);
      p.cdShock = Math.max(0, p.cdShock - 1.5);
      p.cdUlt = Math.max(0, p.cdUlt - 1.5);
      addFloat(p.x, p.y - 30, '⚡ 破斩回气 -1.5s!', '#ffe28a');
      sfx('playDiscover');
    }

    addFloat(e.x, e.y - 20, `-${dmg}`, dmg >= 4 ? '#ff6f61' : '#ffe28a');
    addSpark(e.x, e.y, e.boss ? '#ff6f61' : '#f8d896', e.boss ? 14 : 8, 165);

    if (e.hp <= 0) {
      state.kills += 1;
      const p = state.player;
      const ref = state.upg.killRefund;
      p.cdDash = Math.max(0, p.cdDash - ref);
      p.cdChain = Math.max(0, p.cdChain - ref);
      p.cdShock = Math.max(0, p.cdShock - ref);
      p.cdUlt = Math.max(0, p.cdUlt - ref * 0.7);
      addSpark(e.x, e.y, '#e04538', 18, 210);
      state.shake = Math.max(state.shake, e.boss ? 9 : 4);
      sfx(e.boss ? 'playDiscover' : 'playGavel');
    } else {
      sfx('playClick');
    }
  }

  function triggerPerfectParry(sourceEnemy = null) {
    const p = state.player;
    p.parrySuccessFlash = 0.28;
    p.cdParry = 0.16; // 完美弹反立刻重置冷却，可连续弹反弹幕雨！
    const ref = state.upg.parryRefund;
    p.cdDash = Math.max(0, p.cdDash - ref);
    p.cdChain = Math.max(0, p.cdChain - ref);
    p.cdShock = Math.max(0, p.cdShock - ref);
    p.cdUlt = Math.max(0, p.cdUlt - ref);
    state.hitstop = 0.06;
    state.shake = Math.max(state.shake, 7);
    state.rings.push({ x: p.x, y: p.y, maxR: 78, life: 0.28, max: 0.28, color: '#9ef2de' });
    addSpark(p.x, p.y, '#9ef2de', 18, 210);
    addFloat(p.x, p.y - 28, '🛡️ 完美弹反！', '#9ef2de');
    sfx('playDefend');
    // 弹反震荡反击周围近身敌人
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (e === sourceEnemy || dist(p, e) <= 95 + e.r) {
        if (e.ward) { e.ward = false; e.wardTimer = 7.0; addFloat(e.x, e.y - 26, '弹碎金盾!', '#82f0d6'); }
        damageEnemy(e, state.upg.parryDmg, angleTo(p, e), 340, 1.45);
      }
    }
  }

  function hurtPlayer(amount = 1, sourceEnemy = null) {
    const p = state.player;
    if (p.parryTime > 0) {
      triggerPerfectParry(sourceEnemy);
      return;
    }
    if (p.invuln > 0 || p.dashTime > 0) return;
    p.hp = Math.max(0, p.hp - amount);
    p.invuln = 0.95;
    state.shake = 10;
    state.damageFlash = 0.32;
    state.combo = 0;
    addFloat(p.x, p.y - 24, `-${amount} 气血`, '#ff5d52');
    addSpark(p.x, p.y, '#ff5d52', 16, 180);
    sfx('playShaken');
    updateHud();
    if (p.hp <= 0) {
      state.mode = 'gameover';
      showGameOver();
    }
  }

  // ===== 6 大主动技能（含右键/K 绣春弹反） =====
  function castParry() {
    const p = state.player;
    if (p.cdParry > 0 || state.mode !== 'playing') return;
    p.parryTime = state.upg.parryWindow;
    p.cdParry = 1.35;
    p.facing = nearestEnemyAngle();
    sfx('playDefend');
    addSpark(p.x, p.y, '#9ef2de', 8, 90);
  }
  function castSlash() {
    const p = state.player;
    if (p.cdSlash > 0 || state.mode !== 'playing') return;
    const angle = nearestEnemyAngle();
    p.facing = angle;
    p.cdSlash = 0.28;
    state.slashes.push({ x: p.x, y: p.y, angle, reach: state.upg.slashReach, spread: state.upg.slashSpread, life: 0.18, max: 0.18 });
    sfx('playClick');

    // 近战弧形斩击 + 劈飞敌方暗器
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (dist(p, e) <= state.upg.slashReach + e.r) {
        const diff = Math.abs(wrapAngle(angleTo(p, e) - angle));
        if (diff <= state.upg.slashSpread * 0.65) {
          damageEnemy(e, state.upg.slashDmg, angleTo(p, e), 240, 0.24);
        }
      }
    }
    for (const proj of state.projectiles) {
      if (dist(p, proj) <= state.upg.slashReach + 12) {
        proj.dead = true;
        addSpark(proj.x, proj.y, '#f8d896', 6, 120);
        addFloat(proj.x, proj.y - 10, '格挡!', '#8ee5c2');
      }
    }

    // 强化：凌波刀气（穿透剑气）
    if (state.upg.waveCount > 0) {
      const n = state.upg.waveCount;
      for (let i = 0; i < n; i++) {
        const offset = (i - (n - 1) / 2) * 0.22;
        const a = angle + offset;
        state.playerWaves.push({
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 440,
          vy: Math.sin(a) * 440,
          angle: a,
          dmg: Math.max(1, state.upg.slashDmg - 1),
          life: 0.72,
          hit: new Set(),
        });
      }
    }
  }

  function castDash() {
    const p = state.player;
    if (p.cdDash > 0 || state.mode !== 'playing') return;
    p.dashTime = 0.16;
    p.dashAngle = p.facing;
    p.cdDash = 0.85 * state.upg.dashCdMult;
    sfx('playSwitch');
    addSpark(p.x, p.y, '#f8d896', 10, 120);
  }

  function castChain() {
    const p = state.player;
    if (p.cdChain > 0 || state.mode !== 'playing') return;
    const baseAngle = nearestEnemyAngle();
    p.facing = baseAngle;
    p.cdChain = 4.0 * state.upg.chainCdMult;
    const total = 1 + state.upg.chainExtra;
    for (let i = 0; i < total; i++) {
      const offset = (i - (total - 1) / 2) * 0.24;
      const a = baseAngle + offset;
      state.chains.push({
        ox: p.x, oy: p.y, x: p.x, y: p.y,
        vx: Math.cos(a) * 620, vy: Math.sin(a) * 620,
        life: 0.46, hit: new Set(),
      });
    }
    sfx('playSwitch');
  }

  function castShock() {
    const p = state.player;
    if (p.cdShock > 0 || state.mode !== 'playing') return;
    p.cdShock = 5.8 * state.upg.shockCdMult;
    const r = state.upg.shockRadius;
    state.rings.push({ x: p.x, y: p.y, maxR: r, life: 0.36, max: 0.36, color: '#f8d896' });
    state.shake = 8;
    sfx('playGavel');

    for (const proj of state.projectiles) {
      if (dist(p, proj) <= r) { proj.dead = true; addSpark(proj.x, proj.y, '#f8d896', 5, 110); }
    }
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (dist(p, e) <= r + e.r) {
        if (e.ward) { e.ward = false; e.wardTimer = 7.0; addFloat(e.x, e.y - 24, '震碎金盾!', '#82f0d6'); }
        damageEnemy(e, state.upg.shockDmg, angleTo(p, e), 360, 0.75);
      }
    }
  }

  function castUlt() {
    const p = state.player;
    if (p.cdUlt > 0 || state.mode !== 'playing') return;
    p.cdUlt = 11.0 * state.upg.ultCdMult;
    const r = state.upg.ultRadius;
    state.rings.push({ x: p.x, y: p.y, maxR: r, life: 0.55, max: 0.55, color: '#ff5d52' });
    state.rings.push({ x: p.x, y: p.y, maxR: r * 0.72, life: 0.45, max: 0.45, color: '#ffe28a' });
    state.flash = 0.35;
    state.hitstop = 0.08;
    state.shake = 14;
    state.banner = { text: '⚔️ 飞鱼绝斩 · 万刃齐发！', life: 1.1 };
    sfx('playVerdict');

    // 清空全场暗器
    for (const proj of state.projectiles) {
      proj.dead = true;
      addSpark(proj.x, proj.y, '#ffe28a', 5, 140);
    }
    // 对大范围内全部敌人造成毁灭性多段刀光打击
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (dist(p, e) <= r + e.r) {
        e.ward = false;
        damageEnemy(e, state.upg.ultDmg, angleTo(p, e), 400, 1.0);
        state.slashes.push({ x: e.x, y: e.y, angle: Math.random() * TAU, reach: 54, spread: 2.2, life: 0.24, max: 0.24 });
      }
    }
  }

  // ===== 波次结束三选一强化 =====
  function showUpgradePicker() {
    state.mode = 'upgrade';
    sfx('playDiscover');
    const shuffled = [...UPGRADE_POOL].sort(() => Math.random() - 0.5);
    currentChoices = shuffled.slice(0, 3);
    elUpTitle.textContent = `第 ${state.wave} 波清剿完毕！择一锦衣绝学迎战第 ${state.wave + 1} 波`;
    elUpCards.innerHTML = currentChoices.map((u, idx) => `
      <button class="end-up-card" data-idx="${idx}" style="background:linear-gradient(180deg,rgba(54,30,20,0.96),rgba(28,15,11,0.98));border:1.5px solid #dfa958;border-radius:10px;padding:18px 16px;text-align:left;cursor:pointer;color:#f6ead6;transition:transform 0.18s,border-color 0.18s,box-shadow 0.18s;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:28px;">${u.icon}</span>
          <span style="font-size:11px;padding:2px 8px;border-radius:99px;background:rgba(224,69,56,0.28);border:1px solid rgba(224,69,56,0.6);color:#ffccc6;">按 ${idx + 1} · ${u.tag}</span>
        </div>
        <div style="font-family:var(--font-serif);font-size:18px;font-weight:700;color:#f8d896;margin-bottom:6px;">${u.name}</div>
        <div style="font-size:12.5px;line-height:1.55;color:#dfd0bc;">${u.desc}</div>
      </button>
    `).join('');

    elUpCards.querySelectorAll('.end-up-card').forEach((btn) => {
      btn.addEventListener('pointerenter', () => {
        btn.style.transform = 'translateY(-4px)';
        btn.style.borderColor = '#fff0c4';
        btn.style.boxShadow = '0 12px 28px rgba(248,216,150,0.28)';
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
        btn.style.borderColor = '#dfa958';
        btn.style.boxShadow = '';
      });
      btn.addEventListener('click', () => pickUpgrade(Number(btn.dataset.idx)));
    });
    elUpOverlay.classList.remove('hidden');
  }

  function pickUpgrade(idx) {
    if (state.mode !== 'upgrade') return;
    const u = currentChoices[idx];
    if (!u) return;
    u.apply(state.upg, state.player);
    state.chosenUpgrades.push(`${u.icon} ${u.name}`);
    sfx('playGavel');
    elUpOverlay.classList.add('hidden');
    state.mode = 'playing';
    spawnWave(state.wave + 1);
  }

  function showGameOver() {
    elOverStats.innerHTML = `
      <div>坚守波次：<strong style="color:#f8d896;">第 ${state.wave} 波</strong>（历史最高：第 ${state.bestWave} 波）</div>
      <div>累计斩获：<strong style="color:#ff8b80;">${state.kills} 名逆贼</strong></div>
      <div>破斩裂字：<strong style="color:#ffe28a;">${state.shatterCount} 次</strong>（触发全技回气）</div>
    `;
    elOver.classList.remove('hidden');
  }

  function renderHearts(hp, maxHp) {
    const full = Math.floor(hp);
    const half = hp - full >= 0.45 ? 1 : 0;
    const empty = Math.max(0, Math.floor(maxHp) - full - half);
    return `${'❤️'.repeat(full)}${half ? '🧡' : ''}${'🖤'.repeat(empty)} <span style="font-size:12px;color:#f8d896;letter-spacing:0;">${hp.toFixed(1).replace(/\.0$/, '')}/${maxHp}</span>`;
  }

  function updateHud() {
    const alive = state.enemies.filter((e) => e.hp > 0).length + state.pendingSpawns.length;
    elWave.textContent = `第 ${state.wave} 波`;
    elRemain.textContent = `余敌 ${alive}`;
    elKill.textContent = `斩获 ${state.kills}`;
    elBest.textContent = `最高 第 ${state.bestWave} 波`;
    elHp.innerHTML = renderHearts(state.player.hp, state.player.maxHp);
    if (state.combo >= 1) {
      elCombo.style.display = 'block';
      elCombo.textContent = `${state.combo} / ${COMBO_SHATTER} 连斩`;
    } else {
      elCombo.style.display = 'none';
    }
    const cdMap = {
      parry: state.player.cdParry,
      dash: state.player.cdDash,
      chain: state.player.cdChain,
      shock: state.player.cdShock,
      ult: state.player.cdUlt,
    };
    for (const [k, cd] of Object.entries(cdMap)) {
      const node = skillNodes[k];
      if (!node) continue;
      const span = node.querySelector('.ecd');
      if (span) span.textContent = cd > 0.05 ? `${cd.toFixed(1)}s` : '就绪';
      node.style.opacity = cd > 0.05 ? '0.52' : '1';
    }
  }

  function step(dt) {
    if (state.mode !== 'playing') return;
    if (state.hitstop > 0) { state.hitstop -= dt; return; }

    state.shake = Math.max(0, state.shake - dt * 26);
    state.flash = Math.max(0, state.flash - dt);
    state.damageFlash = Math.max(0, state.damageFlash - dt);
    state.lowHpPhase += dt * (state.player.hp <= 1 ? 7.5 : 4.2);
    if (state.banner) {
      state.banner.life -= dt;
      if (state.banner.life <= 0) state.banner = null;
    }
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // 分批刷怪（严格控制同屏怪数 ≤ MAX_ACTIVE_ENEMIES，杀一只立刻补一只，高波次也丝滑不卡）
    if (state.pendingSpawns.length > 0 && state.enemies.length < MAX_ACTIVE_ENEMIES) {
      state.spawnTimer -= dt;
      while (
        state.pendingSpawns.length > 0 &&
        state.enemies.length < MAX_ACTIVE_ENEMIES &&
        state.spawnTimer <= 0
      ) {
        const next = state.pendingSpawns.shift();
        state.enemies.push(createEnemy(next.type));
        state.spawnTimer = state.pendingSpawns[0]?.delay ?? 0;
      }
    }

    // 玩家移动与冷却
    const p = state.player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.parryTime = Math.max(0, p.parryTime - dt);
    p.parrySuccessFlash = Math.max(0, p.parrySuccessFlash - dt);
    p.cdDash = Math.max(0, p.cdDash - dt);
    p.cdSlash = Math.max(0, p.cdSlash - dt);
    p.cdParry = Math.max(0, p.cdParry - dt);
    p.cdChain = Math.max(0, p.cdChain - dt);
    p.cdShock = Math.max(0, p.cdShock - dt);
    p.cdUlt = Math.max(0, p.cdUlt - dt);

    let mx = 0, my = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    const mLen = Math.hypot(mx, my);
    if (mLen > 0) { mx /= mLen; my /= mLen; }

    if (p.dashTime > 0) {
      p.dashTime -= dt;
      const sp = 540;
      moveWithSlide(p, Math.cos(p.dashAngle) * sp * dt, Math.sin(p.dashAngle) * sp * dt);
      if (state.upg.fireTrail > 0 && Math.random() < 0.55) {
        state.fireZones.push({ x: p.x, y: p.y, r: 26, life: 1.5, tick: 0, dmg: state.upg.fireTrail });
      }
    } else if (mLen > 0) {
      p.facing = Math.atan2(my, mx);
      const sp = 215 * state.upg.speedMult;
      moveWithSlide(p, mx * sp * dt, my * sp * dt);
    }

    // 火焰路径灼烧
    for (const f of state.fireZones) {
      f.life -= dt;
      f.tick -= dt;
      if (f.tick <= 0) {
        f.tick = 0.32;
        for (const e of state.enemies) {
          if (e.hp > 0 && dist(f, e) <= f.r + e.r) {
            damageEnemy(e, f.dmg, angleTo(f, e), 80, 0.08);
          }
        }
      }
    }
    state.fireZones = state.fireZones.filter((f) => f.life > 0);

    // 玩家穿透刀气
    for (const w of state.playerWaves) {
      w.life -= dt;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      for (const e of state.enemies) {
        if (e.hp > 0 && !w.hit.has(e) && dist(w, e) <= e.r + 18) {
          w.hit.add(e);
          damageEnemy(e, w.dmg, w.angle, 170, 0.18);
        }
      }
    }
    state.playerWaves = state.playerWaves.filter((w) => w.life > 0);

    // 玄铁飞锁
    for (const c of state.chains) {
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      for (const e of state.enemies) {
        if (e.hp > 0 && !c.hit.has(e) && dist(c, e) <= e.r + 16) {
          c.hit.add(e);
          if (e.ward) { e.ward = false; e.wardTimer = 6.5; addFloat(e.x, e.y - 24, '锁破金盾!', '#82f0d6'); }
          damageEnemy(e, 2, Math.atan2(c.vy, c.vx), 160, 1.35);
        }
      }
    }
    state.chains = state.chains.filter((c) => c.life > 0);

    // 敌人 AI 与弹幕
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      e.hurt = Math.max(0, e.hurt - dt);
      if (e.shield && !e.ward) {
        e.wardTimer -= dt;
        if (e.wardTimer <= 0) e.ward = true;
      }
      if (e.stun > 0) {
        e.stun -= dt;
        moveWithSlide(e, e.kx * dt, e.ky * dt);
        e.kx *= Math.exp(-10 * dt);
        e.ky *= Math.exp(-10 * dt);
        continue;
      }
      const d = dist(e, p);
      const a = angleTo(e, p);
      e.facing = a;

      if (e.ranged) {
        if (d > e.range * 0.78) moveWithSlide(e, Math.cos(a) * e.speed * dt, Math.sin(a) * e.speed * dt);
        else if (d < 110) moveWithSlide(e, -Math.cos(a) * e.speed * 0.65 * dt, -Math.sin(a) * e.speed * 0.65 * dt);
        e.fireCd -= dt;
        if (e.fireCd <= 0) {
          e.fireCd = e.cd;
          const spreads = e.ranged === 'dartFan' ? [-0.28, 0, 0.28] : e.ranged === 'talismanRing' ? [-0.45, -0.15, 0.15, 0.45] : [0];
          const spd = e.ranged === 'smoke' ? 210 : e.ranged.startsWith('talisman') ? 195 : 275;
          const color = e.ranged === 'smoke' ? '#95b2a8' : e.ranged.startsWith('talisman') ? '#74f0e0' : '#ff9966';
          for (const off of spreads) {
            state.projectiles.push({ x: e.x, y: e.y, vx: Math.cos(a + off) * spd, vy: Math.sin(a + off) * spd, r: 6, color, life: 2.8 });
          }
        }
      } else {
        // 近战敌入场即全速突袭，靠近后蓄力红光斩击（方便玩家观察并用右键弹反！）
        if (e.meleeWind > 0) {
          e.meleeWind -= dt;
          moveWithSlide(e, Math.cos(a) * e.speed * 1.45 * dt, Math.sin(a) * e.speed * 1.45 * dt);
          if (e.meleeWind <= 0) {
            e.meleeCd = 0.85;
            if (dist(e, p) <= e.r + p.r + 18) {
              hurtPlayer(1, e);
            }
          }
        } else {
          if (d > e.r + p.r + 4) {
            moveWithSlide(e, Math.cos(a) * e.speed * dt, Math.sin(a) * e.speed * dt);
          }
          e.meleeCd = Math.max(0, e.meleeCd - dt);
          if (d <= e.r + p.r + 28 && e.meleeCd <= 0) {
            e.meleeWind = 0.24;
          }
        }
      }
    }
    state.enemies = state.enemies.filter((e) => e.hp > 0);

    // 敌方弹幕更新（弹反期间直接反弹为金色高伤反击暗器！）
    for (const proj of state.projectiles) {
      proj.life -= dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      if (!legalPos(proj.x, proj.y, 4)) proj.dead = true;
      if (!proj.dead && p.parryTime > 0 && dist(proj, p) <= p.r + proj.r + 22) {
        proj.dead = true;
        const backAngle = nearestEnemyAngle();
        state.playerWaves.push({
          x: proj.x, y: proj.y,
          vx: Math.cos(backAngle) * 520, vy: Math.sin(backAngle) * 520,
          angle: backAngle,
          dmg: state.upg.parryDmg,
          life: 0.9,
          hit: new Set(),
        });
        triggerPerfectParry(null);
      } else if (!proj.dead && dist(proj, p) <= p.r + proj.r) {
        proj.dead = true;
        hurtPlayer(1, null);
      }
    }
    state.projectiles = state.projectiles.filter((proj) => !proj.dead && proj.life > 0);

    for (const e of state.enemies) {
      if (e.comboTag) {
        e.comboTag.life -= dt;
        if (e.comboTag.life <= 0) e.comboTag = null;
      }
    }
    for (const sh of state.shatters) {
      sh.life -= dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.vy += 260 * dt;
      sh.rot += sh.vrot * dt;
    }
    state.shatters = state.shatters.filter((sh) => sh.life > 0);

    // 特效衰减
    for (const s of state.slashes) s.life -= dt;
    state.slashes = state.slashes.filter((s) => s.life > 0);
    for (const r of state.rings) r.life -= dt;
    state.rings = state.rings.filter((r) => r.life > 0);
    for (const sp of state.sparks) { sp.life -= dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt; }
    state.sparks = state.sparks.filter((sp) => sp.life > 0);
    for (const fl of state.floats) { fl.life -= dt; fl.y -= 34 * dt; }
    state.floats = state.floats.filter((fl) => fl.life > 0);

    // 检查波次清剿
    if (state.pendingSpawns.length === 0 && state.enemies.length === 0) {
      showUpgradePicker();
    }
    updateHud();
  }

  function render() {
    ctx.save();
    if (state.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * state.shake * 2, (Math.random() - 0.5) * state.shake * 2);
    }

    // 1. 明代紫檀享殿地面与边框
    ctx.fillStyle = '#1b110d';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const floorGrad = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 40, WIDTH / 2, HEIGHT / 2, 440);
    floorGrad.addColorStop(0, '#3a2419');
    floorGrad.addColorStop(1, '#1e120d');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(FLOOR.left, FLOOR.top, FLOOR.right - FLOOR.left, FLOOR.bottom - FLOOR.top);

    // 青砖暗纹
    ctx.strokeStyle = 'rgba(223,169,88,0.09)';
    ctx.lineWidth = 1;
    for (let x = FLOOR.left; x <= FLOOR.right; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, FLOOR.top); ctx.lineTo(x, FLOOR.bottom); ctx.stroke();
    }
    for (let y = FLOOR.top; y <= FLOOR.bottom; y += 48) {
      ctx.beginPath(); ctx.moveTo(FLOOR.left, y); ctx.lineTo(FLOOR.right, y); ctx.stroke();
    }
    ctx.strokeStyle = '#c89b52';
    ctx.lineWidth = 3;
    ctx.strokeRect(FLOOR.left, FLOOR.top, FLOOR.right - FLOOR.left, FLOOR.bottom - FLOOR.top);

    // 中央金色地毯纹章
    ctx.strokeStyle = 'rgba(235,194,118,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(WIDTH / 2, 272, 62, 0, TAU); ctx.stroke();

    // 2. 火焰路径
    for (const f of state.fireZones) {
      const alpha = Math.min(0.6, f.life * 0.5);
      const g = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, f.r);
      g.addColorStop(0, `rgba(255,214,110,${alpha})`);
      g.addColorStop(0.55, `rgba(224,69,56,${alpha * 0.85})`);
      g.addColorStop(1, 'rgba(224,69,56,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill();
    }

    // 3. 四根朱红漆金盘龙柱
    for (const pil of PILLARS) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(pil.x, pil.y + 8, pil.r + 5, pil.r * 0.72, 0, 0, TAU); ctx.fill();
      const pg = ctx.createRadialGradient(pil.x - 6, pil.y - 6, 4, pil.x, pil.y, pil.r);
      pg.addColorStop(0, '#a82c22');
      pg.addColorStop(1, '#4c120d');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(pil.x, pil.y, pil.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#dfa958';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // 4. 震荡与大招金红波环
    for (const r of state.rings) {
      const prog = 1 - r.life / r.max;
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, 1 - prog);
      ctx.lineWidth = 6 * (1 - prog) + 2;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.maxR * prog, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 5. 玄铁飞锁
    for (const c of state.chains) {
      ctx.strokeStyle = '#9de8df';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(c.ox, c.oy); ctx.lineTo(c.x, c.y); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, TAU); ctx.fill();
    }

    // 6. 玩家穿透刀气
    for (const w of state.playerWaves) {
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(w.angle);
      ctx.strokeStyle = '#ffdf8e';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 20, -0.9, 0.9); ctx.stroke();
      ctx.strokeStyle = '#e04538';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(-3, 0, 18, -0.8, 0.8); ctx.stroke();
      ctx.restore();
    }

    // 7. 敌人绘制（手绘明代官袍 / 斗笠暗卫 / 妖道冠帽风格）
    for (const e of state.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      ctx.beginPath(); ctx.ellipse(0, e.r * 0.72, e.r * 1.05, e.r * 0.45, 0, 0, TAU); ctx.fill();

      // 官袍/劲装躯干
      ctx.fillStyle = e.hurt > 0 ? '#ffffff' : e.color;
      ctx.beginPath(); ctx.ellipse(0, 2, e.r * 0.95, e.r * 0.78, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = e.trim;
      ctx.lineWidth = e.boss ? 2.6 : 1.8;
      ctx.stroke();

      // 头部 + 明代冠帽/竹编斗笠
      if (e.boss) {
        ctx.fillStyle = '#e7c39c';
        ctx.beginPath(); ctx.arc(0, -5, e.r * 0.48, 0, TAU); ctx.fill();
        ctx.fillStyle = e.shield ? '#1b3532' : '#1b1719';
        ctx.fillRect(-e.r * 0.55, -e.r * 0.85, e.r * 1.1, e.r * 0.36);
        ctx.fillStyle = e.trim;
        ctx.fillRect(-e.r * 0.72, -e.r * 0.65, e.r * 1.44, 3);
      } else {
        // 斗笠 / 巾帻
        ctx.fillStyle = e.ranged ? '#3b241c' : '#25211e';
        ctx.beginPath(); ctx.arc(0, -3, e.r * 0.76, 0, TAU); ctx.fill();
        ctx.strokeStyle = e.trim;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = e.trim;
        ctx.beginPath(); ctx.arc(0, -3, 3, 0, TAU); ctx.fill();
      }

      if (e.ward) {
        ctx.strokeStyle = '#82f0d6';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, e.r + 6, 0, TAU); ctx.stroke();
      }
      if (e.meleeWind > 0) {
        // 红色挥刀前摇预警，提示玩家可立刻按右键/K 完美弹反！
        ctx.strokeStyle = '#ff4d42';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, e.r + 5, 0, TAU); ctx.stroke();
      }

      // 血条
      const bw = e.boss ? 48 : 26;
      const bx = -bw / 2;
      const by = -e.r - 14;
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillStyle = e.boss ? '#ff5d52' : '#f2c166';
      ctx.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), 4);
      if (e.boss) {
        ctx.font = 'bold 12px serif';
        ctx.fillStyle = '#ffe28a';
        ctx.textAlign = 'center';
        ctx.fillText(e.label, 0, by - 4);
      }
      // 直接显示在被砍敌人身上的递进连斩文字
      if (e.comboTag) {
        const c = e.comboTag.count;
        const scale = 1 + Math.min(0.45, c * 0.045);
        ctx.save();
        ctx.globalAlpha = clamp(e.comboTag.life * 1.6, 0, 1);
        ctx.scale(scale, scale);
        ctx.font = 'bold 16px "Songti SC", serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#3a0d08';
        ctx.lineWidth = 3.5;
        const label = `${c} 连斩`;
        ctx.strokeText(label, 0, by - (e.boss ? 20 : 10));
        ctx.fillStyle = c >= 8 ? '#ff6f61' : c >= 5 ? '#ffe28a' : '#fff3d6';
        ctx.fillText(label, 0, by - (e.boss ? 20 : 10));
        ctx.restore();
      }
      ctx.restore();
    }

    // 8. 锦衣卫主角（飞鱼服朱红鎏金 + 乌纱斗笠 + 绣春刀 + 弹反金青光盾）
    const p = state.player;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0) ctx.globalAlpha = 0.45;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.ellipse(0, 11, 17, 8, 0, 0, TAU); ctx.fill();
    // 飞鱼服肩甲与披风
    ctx.fillStyle = '#9e2119';
    ctx.beginPath(); ctx.ellipse(0, 2, 16, 13, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#f8d896';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // 锦衣卫乌金宽檐帽
    ctx.fillStyle = '#1b1412';
    ctx.beginPath(); ctx.arc(0, -4, 11, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#dfa958';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#e04538';
    ctx.beginPath(); ctx.arc(0, -4, 3.2, 0, TAU); ctx.fill();
    // 手持绣春刀（随朝向摆动）
    ctx.save();
    ctx.rotate(p.facing);
    ctx.strokeStyle = '#fff1cc';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(8, 6); ctx.lineTo(24, 1); ctx.stroke();
    ctx.restore();

    // 弹反防御期间的「绣春金青护盾光弧」
    if (p.parryTime > 0 || p.parrySuccessFlash > 0) {
      const flash = p.parrySuccessFlash > 0;
      ctx.strokeStyle = flash ? '#ffffff' : '#9ef2de';
      ctx.lineWidth = flash ? 5 : 3.5;
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.stroke();
      ctx.fillStyle = flash ? 'rgba(158,242,222,0.34)' : 'rgba(110,224,196,0.16)';
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fill();
    }
    ctx.restore();

    // 9. 绣春刀斩击弧光
    for (const sl of state.slashes) {
      const alpha = sl.life / sl.max;
      ctx.save();
      ctx.translate(sl.x, sl.y);
      ctx.rotate(sl.angle);
      ctx.strokeStyle = `rgba(255,224,140,${alpha})`;
      ctx.lineWidth = 10 * alpha + 2;
      ctx.beginPath(); ctx.arc(0, 0, sl.reach * 0.78, -sl.spread * 0.55, sl.spread * 0.55); ctx.stroke();
      ctx.strokeStyle = `rgba(224,69,56,${alpha * 0.85})`;
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath(); ctx.arc(0, 0, sl.reach * 0.62, -sl.spread * 0.5, sl.spread * 0.5); ctx.stroke();
      ctx.restore();
    }

    // 10. 敌方弹幕
    for (const proj of state.projectiles) {
      ctx.fillStyle = proj.color;
      ctx.beginPath(); ctx.arc(proj.x, proj.y, proj.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // 11. 火星与飘字
    for (const sp of state.sparks) {
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = clamp(sp.life * 2.5, 0, 1);
      ctx.fillRect(sp.x - sp.size / 2, sp.y - sp.size / 2, sp.size, sp.size);
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 14px serif';
    ctx.textAlign = 'center';
    for (const fl of state.floats) {
      ctx.fillStyle = fl.color;
      ctx.globalAlpha = clamp(fl.life * 1.8, 0, 1);
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;

    // 拾连斩文字轰然裂开飞散特效！
    for (const sh of state.shatters) {
      const a = clamp(sh.life / sh.max, 0, 1);
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.globalAlpha = a;
      ctx.font = 'bold 30px "Songti SC", serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#5c110a';
      ctx.lineWidth = 5;
      ctx.strokeText(sh.text, 0, 0);
      ctx.fillStyle = '#ffe694';
      ctx.fillText(sh.text, 0, 0);
      ctx.restore();
    }

    // 12. 波次横幅、大招闪屏 & 低血量全屏红光心跳预警
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,224,150,${state.flash * 0.7})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    // 受击瞬间全屏红边冲击 + 低血量（≤2 气血）持续全屏红光心跳预警
    const hpLow = state.player.hp > 0 && state.player.hp <= 2;
    if (state.damageFlash > 0 || hpLow) {
      const pulse = hpLow ? (0.5 + 0.5 * Math.sin(state.lowHpPhase)) : 0;
      const baseAlpha = state.player.hp <= 1 ? 0.24 + pulse * 0.34 : hpLow ? 0.12 + pulse * 0.2 : 0;
      const hitAlpha = state.damageFlash > 0 ? (state.damageFlash / 0.32) * 0.42 : 0;
      const edgeAlpha = Math.min(0.68, Math.max(baseAlpha, hitAlpha));

      const vig = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, HEIGHT * 0.34, WIDTH / 2, HEIGHT / 2, WIDTH * 0.62);
      vig.addColorStop(0, 'rgba(180, 18, 14, 0)');
      vig.addColorStop(0.7, `rgba(185, 22, 16, ${edgeAlpha * 0.45})`);
      vig.addColorStop(1, `rgba(220, 24, 18, ${edgeAlpha})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      if (state.player.hp <= 1 && state.player.hp > 0) {
        ctx.save();
        ctx.globalAlpha = 0.55 + pulse * 0.45;
        ctx.font = 'bold 16px "Songti SC", serif';
        ctx.fillStyle = '#ff8a7e';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 10;
        ctx.fillText('⚠️ 气血危急 · 留意右键弹反与走位！', WIDTH / 2, 56);
        ctx.restore();
      }
    }

    if (state.banner) {
      const a = clamp(state.banner.life * 1.4, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(28,12,10,0.84)';
      ctx.fillRect(WIDTH / 2 - 210, 68, 420, 38);
      ctx.strokeStyle = '#f8d896';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(WIDTH / 2 - 210, 68, 420, 38);
      ctx.font = 'bold 18px serif';
      ctx.fillStyle = '#ffe39b';
      ctx.textAlign = 'center';
      ctx.fillText(state.banner.text, WIDTH / 2, 93);
      ctx.restore();
    }
    ctx.restore();
  }

  function loop(ts) {
    if (destroyed) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    step(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  // ===== 输入绑定 =====
  const onKeyDown = (e) => {
    keys.add(e.code);
    if (state.mode === 'upgrade') {
      if (e.code === 'Digit1') pickUpgrade(0);
      else if (e.code === 'Digit2') pickUpgrade(1);
      else if (e.code === 'Digit3') pickUpgrade(2);
      return;
    }
    if (state.mode !== 'playing') return;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') { e.preventDefault(); castDash(); }
    else if (e.code === 'KeyJ') castSlash();
    else if (e.code === 'KeyK') castParry();
    else if (e.code === 'KeyQ') castChain();
    else if (e.code === 'KeyE') castShock();
    else if (e.code === 'KeyR') castUlt();
  };
  const onKeyUp = (e) => keys.delete(e.code);
  const onMouseDown = (e) => {
    if (state.mode !== 'playing') return;
    if (e.button === 0) castSlash();
    else if (e.button === 2) { e.preventDefault(); castParry(); }
  };
  const onContextMenu = (e) => e.preventDefault();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('contextmenu', onContextMenu);

  container.querySelector('#btnEndRetry')?.addEventListener('click', () => {
    Object.assign(state, createFreshState(state.bestWave));
    elOver.classList.add('hidden');
    elUpOverlay.classList.add('hidden');
    spawnWave(1);
  });
  container.querySelector('#btnEndShare')?.addEventListener('click', async () => {
    sfx('playDiscover');
    const rank = state.wave >= 10 ? '无双' : state.wave >= 6 ? '战神' : state.wave >= 3 ? '千户' : '百户';
    await generateAndDownloadSharePoster({
      mode: 'endless',
      title: '无尽模式 · 殿内无双斩将录',
      subtitle: '北 镇 抚 司 · 锦 衣 无 双 战 报',
      sealText: '锦衣\n无双',
      rankBadge: rank,
      stats: [
        { label: '坚守波次', value: `第 ${state.wave} 波`, accent: '#f8d896' },
        { label: '历史最高', value: `第 ${state.bestWave} 波`, accent: '#8ee5c2' },
        { label: '累计斩获', value: `${state.kills} 贼`, accent: '#ff8b80' },
        { label: '拾连破斩', value: `${state.shatterCount} 次`, accent: '#ffe28a' },
      ],
      tags: state.chosenUpgrades.length ? state.chosenUpgrades : ['🗡️ 绣春拔刀', '🛡️ 金钟弹反', '🐉 飞鱼绝斩'],
      quote: '一刀断风霜，拾连破敌胆，飞鱼卫皇陵！',
      bgUrl: './assets/menu_hero_bg.png',
      filename: `锦衣听辞-无尽第${state.wave}波-分享战报.png`,
    });
  });
  container.querySelector('#btnEndMenu')?.addEventListener('click', () => {
    onBackMenu?.();
  });

  spawnWave(1);
  rafId = requestAnimationFrame(loop);

  return {
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('contextmenu', onContextMenu);
    },
  };
}
