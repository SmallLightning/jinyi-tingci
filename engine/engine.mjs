const randomUUID = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `sess-${Date.now()}-${Math.random().toString(16).slice(2)}`);
import {
  ASK_RESPONSES,
  CASE_META,
  INITIAL_EVIDENCES,
  INITIAL_SUSPECTS,
  INTENT_RULES,
  TESTIMONY_CATALOG,
  TRUTH_REVEAL,
  VERDICT_LABELS,
} from './caseData.mjs';
import {
  applyProfileToSession,
  getCaseProfile,
  localizeTestimony,
  localizeText,
} from './caseLocalizer.mjs';

const sessions = new Map();

export class EngineError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'EngineError';
    this.statusCode = statusCode;
  }
}

function deepClone(value) {
  return structuredClone(value);
}

export function computeEmotion(defense) {
  if (defense <= 0) return 'broken';
  if (defense <= 40) return 'panicked';
  if (defense <= 75) return 'shaken';
  return 'calm';
}

function serializeSession(session) {
  return {
    id: session.id,
    caseId: session.caseId || 'dingling',
    caseTitle: session.caseTitle,
    caseTime: session.caseTime,
    timeLeft: session.timeLeft,
    maxTime: session.maxTime,
    authority: session.authority,
    maxAuthority: session.maxAuthority,
    status: session.status,
    suspects: deepClone(session.suspects),
    evidences: deepClone(session.evidences),
    testimonies: deepClone(session.testimonies),
    logs: deepClone(session.logs),
    verdict: deepClone(session.verdict),
  };
}

export function createSession(caseId = 'dingling') {
  const safeCaseId = getCaseProfile(caseId) ? caseId : 'dingling';
  const id = randomUUID();
  const initialTestimonies = ['t_lu_1', 't_shen_1', 't_hu_1'].map((tid) =>
    deepClone(TESTIMONY_CATALOG[tid])
  );

  const session = {
    id,
    caseId: safeCaseId,
    caseTitle: CASE_META.caseTitle,
    caseTime: CASE_META.caseTime,
    timeLeft: CASE_META.maxTime,
    maxTime: CASE_META.maxTime,
    authority: CASE_META.maxAuthority,
    maxAuthority: CASE_META.maxAuthority,
    status: 'investigating',
    suspects: deepClone(INITIAL_SUSPECTS),
    evidences: deepClone(INITIAL_EVIDENCES),
    testimonies: initialTestimonies,
    logs: deepClone(CASE_META.introLogs),
    verdict: null,
    _turn: 0,
    _logSeq: CASE_META.introLogs.length,
    _flags: {
      hu_stage1: false,
      hu_stage2: false,
      shen_stage1: false,
      shen_stage2: false,
      lu_stage1: false,
      lu_stage2: false,
      lu_stage3: false,
    },
  };

  applyProfileToSession(session);
  sessions.set(id, session);
  return serializeSession(session);
}

export function getSession(sessionId) {
  const session = sessions.get(sessionId);
  if (!session) {
    throw new EngineError('案卷不存在或已封存', 404);
  }
  return serializeSession(session);
}

export function resetSession(sessionId) {
  if (!sessions.has(sessionId)) {
    throw new EngineError('案卷不存在或已封存', 404);
  }
  sessions.delete(sessionId);
  return createSession();
}

export function clearSessions() {
  sessions.clear();
}

function getRawSession(sessionId) {
  const session = sessions.get(sessionId);
  if (!session) {
    throw new EngineError('案卷不存在或已封存', 404);
  }
  return session;
}

function appendLog(session, entry) {
  session._logSeq += 1;
  session.logs.push({
    id: `log_${session._logSeq}`,
    turn: session._turn,
    type: entry.type,
    suspectId: entry.suspectId ?? null,
    speaker: entry.speaker,
    text: entry.text,
    emotion: entry.emotion ?? 'calm',
  });
}

function unlockEvidence(session, evidenceId) {
  const ev = session.evidences.find((item) => item.id === evidenceId);
  if (!ev || ev.unlocked) return null;
  ev.unlocked = true;
  return deepClone(ev);
}

function unlockTestimony(session, testimonyId) {
  if (session.testimonies.some((item) => item.id === testimonyId)) {
    return null;
  }
  const tpl = TESTIMONY_CATALOG[testimonyId];
  if (!tpl) return null;
  const testimony = localizeTestimony(session.caseId, deepClone(tpl));
  session.testimonies.push(testimony);
  const suspect = session.suspects.find((s) => s.id === testimony.suspectId);
  if (suspect && !suspect.unlockedTestimonyIds.includes(testimonyId)) {
    suspect.unlockedTestimonyIds.push(testimonyId);
  }
  return deepClone(testimony);
}

export function detectIntent(message) {
  const text = String(message || '').trim();
  if (!text) return 'default';

  let bestIntent = 'default';
  let bestScore = 0;

  for (const rule of INTENT_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (text.includes(kw)) {
        score += kw.length >= 3 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIntent = rule.intent;
    }
  }

  return bestIntent;
}

function resolveAskResponse(suspect, message) {
  const intent = detectIntent(message);
  const suspectBank = ASK_RESPONSES[suspect.id] || {};
  const intentBank = suspectBank[intent] || suspectBank.default;
  const chosen =
    intentBank[suspect.emotion] ||
    intentBank.calm ||
    suspectBank.default[suspect.emotion] ||
    suspectBank.default.calm;

  return {
    intent,
    reply: chosen.reply,
    hint: chosen.hint,
  };
}

function updateSuggestedQuestions(suspect, flags) {
  if (suspect.id === 'hu_zhenhai') {
    if (flags.hu_stage2) {
      suspect.suggestedQuestions = [
        '观星台黑影是何模样？',
        '内府密函从何而来？',
        '符牌是被谁顺走的？',
      ];
    } else if (flags.hu_stage1) {
      suspect.suggestedQuestions = [
        '观星台石阶可曾拾得异物？',
        '那提漆盒的黑影往哪去了？',
        '你靴筒里藏了何物？',
      ];
    }
  } else if (suspect.id === 'shen_qingwu') {
    if (flags.shen_stage2) {
      suspect.suggestedQuestions = [
        '陆承恩在西廊焚毁何物？',
        '西壁暗格通向何处？',
        '袖口朱砂与沉香可曾看清？',
      ];
    } else if (flags.shen_stage1) {
      suspect.suggestedQuestions = [
        '戌末西廊你究竟见了谁？',
        '这龙涎沉香你可曾闻过？',
        '暗格底图是被谁抽走的？',
      ];
    }
  } else if (suspect.id === 'lu_chengen') {
    if (flags.lu_stage3) {
      suspect.suggestedQuestions = [
        '三年前为何以岫玉换苍璧？',
        '更漏究竟调快了多少？',
        '假玉圭如今藏在何处？',
      ];
    } else if (flags.lu_stage2) {
      suspect.suggestedQuestions = [
        '明日内府复验玉圭你可知晓？',
        '观星台石阶你可落下何物？',
        '苍璧玉圭如今是真是假？',
      ];
    } else if (flags.lu_stage1) {
      suspect.suggestedQuestions = [
        '戌末你为何现身西廊？',
        '享殿西壁暗格你可认得？',
        '铜壶更漏当真没有偏差？',
      ];
    }
  }
}

async function generateLlmReply({ aiConfig, suspect, actionType, playerText, localOutcome }) {
  if (!aiConfig || !aiConfig.enabled || !aiConfig.apiKey) {
    return null;
  }

  const baseUrl = String(aiConfig.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = aiConfig.model || 'gpt-4o-mini';
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  const emotionDesc = {
    calm: '镇定自若、言辞周密',
    shaken: '心神微乱、暗自戒备',
    panicked: '仓皇失措、语无伦次',
    broken: '彻底崩溃、供认不讳',
  }[localOutcome.nextEmotion] || '镇定';

  const systemPrompt = [
    `你是明代万历十四年历史探案游戏《锦衣听辞：定陵玉圭案》中的嫌疑人「${suspect.name}」（${suspect.title}，${suspect.age}岁）。`,
    `人物小传：${suspect.bio}`,
    `当前情绪状态：${emotionDesc}。`,
    `请用文白相间的明代官场审讯口吻回复锦衣卫审讯官，字数控制在 45 至 110 字之间，不要使用现代网络用语，不要输出动作括号外的旁白。`,
    localOutcome.isBreakthrough
      ? `本回合你的心理防线被关键证据/言辞击破（${localOutcome.breakthroughTitle}），你必须顺着以下核心事实作答，不可推翻：${localOutcome.reply}`
      : `请贴合以下基准意图与事实边界作答，不可提前剧透未解锁真相：${localOutcome.reply}`,
  ].join('\n');

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiConfig.apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        max_tokens: 220,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `锦衣卫审讯官采取「${actionType}」手段：${playerText}`,
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    return content || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

function evaluateLocalAction(session, suspect, { actionType, message, evidenceId, testimonyId }) {
  const flags = session._flags;
  const result = {
    defenseDelta: 0,
    authorityDelta: 0,
    timeDelta: actionType === 'ask' ? 0 : -1,
    isBreakthrough: false,
    breakthroughTitle: '',
    unlockEvidenceIds: [],
    unlockTestimonyIds: [],
    reply: '',
    hint: '',
    playerLogText: '',
  };

  if (actionType === 'ask') {
    const trimmed = String(message || '').trim();
    if (!trimmed) {
      throw new EngineError('审问辞令不可为空', 400);
    }
    result.playerLogText = `【审问 ${suspect.name}】${trimmed}`;
    const askRes = resolveAskResponse(suspect, trimmed);
    result.reply = askRes.reply;
    result.hint = askRes.hint;
    return result;
  }

  if (actionType === 'courtesy') {
    result.playerLogText = `【以礼相待 · ${suspect.name}】赐座奉茶，温言安抚，请其如实道来。`;

    if (suspect.id === 'hu_zhenhai' && !flags.hu_stage1) {
      flags.hu_stage1 = true;
      result.defenseDelta = -50;
      result.isBreakthrough = true;
      result.breakthroughTitle = '【破绽击破】符牌失窃与酒肆行踪';
      result.unlockEvidenceIds = ['ev_wine_bill'];
      result.unlockTestimonyIds = ['t_hu_2'];
      result.reply =
        '大人如此体恤武夫，末将若再瞒着便不是好汉！实话招了吧：亥初末将嘴馋溜去昌平「醉仙居」赊酒，腰间金丝楠木符牌早不知被谁顺走了！亥正回陵路过观星台下，还亲眼撞见个青袍黑影提着黑漆长盒急匆匆往西廊去！';
      result.hint =
        '已解锁「昌平酒肆亥初赊账单」与胡振海口供「亥初观星台见黑影提漆盒」。胡振海防线已降至 50，似仍有隐瞒，可出示赊账单或以威压/礼待彻底突破！';
      return result;
    }

    if (suspect.id === 'hu_zhenhai' && flags.hu_stage1 && !flags.hu_stage2 && suspect.defense <= 50) {
      flags.hu_stage2 = true;
      result.defenseDelta = -suspect.defense;
      result.isBreakthrough = true;
      result.breakthroughTitle = '【防线溃散】石阶密函现世';
      result.unlockEvidenceIds = ['ev_secret_letter'];
      result.unlockTestimonyIds = ['t_hu_3'];
      result.reply =
        '大人真乃青天！末将这就把靴筒里的东西掏出来——方才撞见那青袍黑影时，他仓皇避让，从袖里滑落这封烫金密函在观星台石阶上！末将见是内府公文怕惹祸上身，才藏起来没敢报官！';
      result.hint =
        '已彻底击溃胡振海，获得关键物证「内府验玉密函」与口供「密函拾于观星台石阶」！此物足以成为压垮真凶的最后一根稻草。';
      return result;
    }

    if (suspect.id === 'shen_qingwu' && !flags.shen_stage1) {
      flags.shen_stage1 = true;
      result.defenseDelta = -35;
      result.isBreakthrough = true;
      result.breakthroughTitle = '【心防松动】西壁暗格旧图';
      result.unlockTestimonyIds = ['t_shen_2'];
      result.reply =
        '大人待下官以礼，下官岂敢再有所隐瞒？三年前修缮定陵享殿时，西壁后方确留有一道通往供桌内室的检修暗格。下官曾将其绘入工部底图，可近日核档时，独独那一页不翼而飞了……';
      result.hint =
        '已解锁口供「享殿西壁暗格曾绘于图」，沈青梧防备大减。不妨出示「龙涎沉香灰样本」或用胡振海的「观星台黑影」口供继续对质！';
      return result;
    }

    if (suspect.defense <= 0) {
      result.reply = `${suspect.name}拱手叹道：大人厚恩，下官既已据实招供，再无半分隐情可言。`;
      result.hint = `${suspect.name}防线已破，不必再耗费更漏，请转向其余嫌疑人或呈递奏疏。`;
      return result;
    }

    if (suspect.id === 'lu_chengen') {
      result.defenseDelta = suspect.defense > 95 ? -5 : 0;
      result.reply =
        '大人礼贤下士，下官深感钦佩。然下官于此事确实问心无愧，纵然再饮三盏清茶，所言亦与方才无异。';
      result.hint = '陆承恩老谋深算，单靠以礼相待难以攻破，须以「龙涎沉香灰」「暗格图纸」「内府密函」等铁证层层逼问！';
      return result;
    }

    result.reply =
      '大人宽厚，下官铭感五内。只是此事关乎身家性命，若无确凿物证佐证，下官实在不敢妄下断语。';
    result.hint = '对方已有所缓和，请结合物证出示或口供对质完成突破。';
    return result;
  }

  if (actionType === 'pressure') {
    result.playerLogText = `【绣春威压 · ${suspect.name}】按刀拍案，以诏狱重典厉声震慑！`;

    if (suspect.id === 'hu_zhenhai' && !flags.hu_stage2 && suspect.defense <= 50) {
      flags.hu_stage2 = true;
      result.defenseDelta = -suspect.defense;
      result.isBreakthrough = true;
      result.breakthroughTitle = '【防线溃散】石阶密函现世';
      result.unlockEvidenceIds = ['ev_secret_letter'];
      result.unlockTestimonyIds = ['t_hu_3'];
      result.reply =
        '大人饶命！别、别动大刑！末将全交出来！那黑影在观星台石阶仓皇避让时，袖口掉出这封内府验玉密函，末将一时糊涂藏在靴筒里，这就原封不动献给大人！';
      result.hint =
        '威压奏效！胡振海彻底崩溃，交出「内府验玉密函」与口供「密函拾于观星台石阶」。';
      return result;
    }

    if (suspect.defense <= 0) {
      result.reply = `${suspect.name}面如死灰，俯首道：大人息怒，所知皆已招认画押，纵加严刑也无新辞。`;
      result.hint = `${suspect.name}已彻底招供，切勿再浪费更漏。`;
      return result;
    }

    result.authorityDelta = -1;
    if (suspect.id === 'lu_chengen') {
      result.reply =
        '大人纵掌北镇抚司，也须讲个朝廷法度！无凭无据便欲以绣春刀相逼，下官虽为五品文臣，亦敢赴午门撞柱鸣冤！';
      result.hint = '在缺乏实证时贸然威压陆承恩，反损锦衣威望！请先用物证与口供击破其防线。';
    } else if (suspect.id === 'shen_qingwu') {
      result.reply =
        '大人息怒……下官吓得魂飞魄散，脑中一片空白，实在什么都想不起来了！';
      result.hint = '沈青梧生性胆怯，威压只会令其闭口且损耗威望，对他应以礼相待或示以实证。';
    } else {
      result.reply =
        '好汉做事好汉当！没凭没据便想屈打成招，末将拼了这身官皮也不认这莫须有的罪名！';
      result.hint = '胡振海防线仍高（>50），先用「半枚金丝楠木符牌」或「以礼相待」打破其硬壳，再行施压！';
    }
    return result;
  }

  if (actionType === 'present') {
    const ev = session.evidences.find((item) => item.id === evidenceId);
    if (!ev || !ev.unlocked) {
      throw new EngineError('该物证尚未查获，无法出示', 400);
    }
    result.playerLogText = `【出示物证 · ${suspect.name}】呈上「${ev.name}」当堂质证！`;

    // 胡振海线：半枚金丝楠木符牌
    if (suspect.id === 'hu_zhenhai' && evidenceId === 'ev_wood_token') {
      if (!flags.hu_stage1) {
        flags.hu_stage1 = true;
        result.defenseDelta = -50;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【破绽击破】符牌失窃与酒肆行踪';
        result.unlockEvidenceIds = ['ev_wine_bill'];
        result.unlockTestimonyIds = ['t_hu_2'];
        result.reply =
          '这、这真是末将的腰牌！断口木茬这么新，分明是有人顺走刻意折断塞进门缝栽赃的！大人明察，末将招认亥初擅离职守去昌平「醉仙居」赊酒，亥正回陵途经观星台下，撞见一个青袍黑影提着黑漆长盒往西廊疾走！';
        result.hint =
          '已解锁「昌平酒肆亥初赊账单」与口供「亥初观星台见黑影提漆盒」！胡振海防线降至 50，可再出示赊账单或施以威压/礼待套出观星台石阶的秘密。';
        return result;
      }
      result.reply = '那半枚符牌末将方才已认下了，确是被贼人顺走嫁祸的，大人可去查昌平酒肆账单！';
      result.hint = '此物证已起效，请换用「昌平酒肆亥初赊账单」或对防线 ≤ 50 的胡振海施压/礼待。';
      return result;
    }

    // 胡振海线：昌平酒肆亥初赊账单
    if (suspect.id === 'hu_zhenhai' && evidenceId === 'ev_wine_bill') {
      if (!flags.hu_stage2) {
        flags.hu_stage1 = true;
        flags.hu_stage2 = true;
        result.defenseDelta = -suspect.defense;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【防线溃散】石阶密函现世';
        result.unlockEvidenceIds = ['ev_secret_letter'];
        result.unlockTestimonyIds = ['t_hu_3'];
        result.reply =
          '哎呀！大人连酒肆赊账单都查得一清二楚，末将再不敢瞒半分！亥正回陵撞见那青袍黑影时，他仓皇躲闪，从袖中掉出一封烫金密函落在观星台石阶上。末将怕惹祸藏进靴筒，如今一并呈交大人！';
        result.hint =
          '胡振海防线彻底溃散！获得关键物证「内府验玉密函」与口供「密函拾于观星台石阶」，快去质证陆承恩！';
        return result;
      }
      result.reply = '酒肆赊账与石阶密函末将都招了个干净，大人快拿那密函去办真凶吧！';
      result.hint = '胡振海已彻底突破，请转向沈青梧或陆承恩。';
      return result;
    }

    // 沈青梧线：苍璧玉圭礼器档
    if (suspect.id === 'shen_qingwu' && evidenceId === 'ev_jade_record') {
      if (!flags.shen_stage1) {
        flags.shen_stage1 = true;
        result.defenseDelta = -35;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【心防松动】西壁暗格旧图';
        result.unlockTestimonyIds = ['t_shen_2'];
        result.reply =
          '礼器档上竟写着明日内府复验……既关乎秋祭社稷，下官不敢再藏私。三年前修缮享殿时，西壁后方确留有一道检修暗格直通供桌内室，下官曾绘于工部底图，前日却发现那一页遭人抽走了！';
        result.hint =
          '已解锁口供「享殿西壁暗格曾绘于图」，沈青梧防线降至 65。出示「龙涎沉香灰样本」或用「观星台黑影」口供对质可彻底打破其顾虑！';
        return result;
      }
      result.reply = '玉圭礼器档的干系下官已然明白，西壁暗格之事也已禀报大人。';
      result.hint = '请进一步出示「龙涎沉香灰样本」或用胡振海口供「亥初观星台见黑影提漆盒」对质沈青梧。';
      return result;
    }

    // 沈青梧线：龙涎沉香灰样本
    if (suspect.id === 'shen_qingwu' && evidenceId === 'ev_incense_ash') {
      if (!flags.shen_stage2) {
        flags.shen_stage1 = true;
        flags.shen_stage2 = true;
        result.defenseDelta = -suspect.defense;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【破绽击破】西廊焚图实证';
        result.unlockEvidenceIds = ['ev_blueprint'];
        result.unlockTestimonyIds = ['t_shen_2', 't_shen_3'];
        result.reply =
          '这、这正是那股龙涎沉香混着朱砂的气味！大人既已查到殿中香灰，下官不再怕报复了——戌末时分，下官在西廊亲眼见陆承恩监副在角炉旁焚烧暗格底图，袖口沾满朱砂与沉香！他走后，下官从灰烬里抢出这半页残图，今愿呈作铁证！';
        result.hint =
          '沈青梧彻底配合！解锁关键物证「享殿暗格图纸残页」与口供「戌末西廊见陆承恩焚纸」，快去质证陆承恩！';
        return result;
      }
      result.reply = '那龙涎沉香与西廊焚图残页皆已呈交大人，陆监副绝难抵赖！';
      result.hint = '沈青梧线已全部突破，请携带图纸残页与口供审讯陆承恩。';
      return result;
    }

    // 陆承恩线 Stage 1：龙涎沉香灰样本
    if (suspect.id === 'lu_chengen' && evidenceId === 'ev_incense_ash') {
      if (!flags.lu_stage1) {
        flags.lu_stage1 = true;
        result.defenseDelta = -30;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【破绽击破】沉香溯源';
        result.unlockTestimonyIds = ['t_lu_2'];
        result.reply =
          '（面色微变，强自镇定）龙涎沉香灰……此香确为钦天监观星台独用，然秋夜山风凛冽，些许香灰随风飘入享殿，或沾染礼官袍袖带入内室，岂能仅凭一撮灰末便污蔑下官盗圭？';
        result.hint =
          '陆承恩首度动摇，解锁口供「辩称沉香仅限观星台」！接下来用「享殿暗格图纸残页」或沈青梧的「戌末西廊见陆承恩焚纸」口供重创他！';
        return result;
      }
      result.reply = '香灰之事下官已经解释过，山风裹挟微尘，算不得铁证！';
      result.hint = '香灰已令陆承恩动摇，请改用「享殿暗格图纸残页」「内府验玉密函」或关键口供继续质证。';
      return result;
    }

    // 陆承恩线 Stage 2：享殿暗格图纸残页
    if (suspect.id === 'lu_chengen' && evidenceId === 'ev_blueprint') {
      if (!flags.lu_stage2) {
        flags.lu_stage2 = true;
        result.defenseDelta = -35;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【重创防线】暗格与更漏之诡';
        result.unlockTestimonyIds = ['t_lu_3'];
        result.reply =
          '（瞳孔骤缩，冷汗涔涔）这半页焦黑图纸……沈青梧竟敢私藏残页构陷上官！纵然西壁有旧年暗格，亥初下官分明在观星台守着更漏——秋寒露重，铜壶更漏偶快一两刻乃常事，大人无凭无据休想定下官之罪！';
        result.hint =
          '陆承恩防线遭受重创，竟脱口暴露「更漏偶快一两刻」！快出示「内府验玉密函」或用胡振海的「密函拾于观星台石阶」口供将其彻底击溃！';
        return result;
      }
      result.reply = '这残页图纸不过工部废纸，大人莫要一再拿来恫吓下官！';
      result.hint = '暗格与更漏已破，请出示「内府验玉密函」或用「密函拾于观星台石阶」对质完成绝杀！';
      return result;
    }

    // 陆承恩线 Stage 3：内府验玉密函
    if (suspect.id === 'lu_chengen' && evidenceId === 'ev_secret_letter') {
      if (!flags.lu_stage3) {
        flags.lu_stage3 = true;
        result.defenseDelta = -suspect.defense;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【铁证如山】画押认罪';
        result.unlockTestimonyIds = ['t_lu_4'];
        result.reply =
          '（如遭雷击，瘫坐于地）内府验玉密函……竟落在了大人手里！罢了，天意如此！罪臣招认：三年前因赌债逼迫，私以岫玉偷换苍璧玉圭；今闻明日内府复验，畏罪之下遂顺走胡振海符牌嫁祸，焚图灭迹，调快更漏潜入西壁暗格盗走假圭……罪臣愿画押伏法！';
        result.hint =
          '真凶陆承恩彻底溃败并解锁「陆承恩画押认罪状」！人赃并获，请即刻前往「呈递奏疏」定案！';
        return result;
      }
      result.reply = '罪臣既已画押认罪，愿听圣裁……';
      result.hint = '陆承恩已认罪伏法，请呈递奏疏结案。';
      return result;
    }

    // 无关物证惩罚
    result.authorityDelta = -1;
    result.reply = `${suspect.name}扫了一眼「${ev.name}」，摇头道：此物与下官所言风马牛不相及，大人莫非拿错了案卷？`;
    result.hint = `「${ev.name}」未能击中${suspect.name}的要害，反而损耗了 1 点锦衣威望。请仔细研读物证详情与口供关联。`;
    return result;
  }

  if (actionType === 'confront') {
    const testimony = session.testimonies.find((item) => item.id === testimonyId);
    if (!testimony) {
      throw new EngineError('该口供尚未取得，无法对质', 400);
    }
    result.playerLogText = `【口供对质 · ${suspect.name}】引「${testimony.suspectName} · ${testimony.title}」当堂对质！`;

    // 胡振海线对质：引陆承恩或沈青梧口供戳破其夜巡谎言
    if (suspect.id === 'hu_zhenhai' && (testimonyId === 't_lu_1' || testimonyId === 't_shen_2')) {
      if (!flags.hu_stage1) {
        flags.hu_stage1 = true;
        result.defenseDelta = -50;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【破绽击破】夜巡离岗供认';
        result.unlockEvidenceIds = ['ev_wine_bill'];
        result.unlockTestimonyIds = ['t_hu_2'];
        result.reply =
          '既已对上时辰，末将再不敢狡辩！亥初末将确因嘴馋溜去昌平「醉仙居」赊酒，腰间金丝楠木符牌早不知被谁顺走了！亥正回陵路过观星台下，还亲眼撞见个青袍黑影提着黑漆长盒往西廊疾行！';
        result.hint =
          '口供对质奏效！已解锁「昌平酒肆亥初赊账单」与胡振海口供「亥初观星台见黑影提漆盒」。继续施压或出示赊账单即可彻底击溃他！';
        return result;
      }
      result.reply = '亥初离岗之事末将方才已全盘托出，大人快查那青袍黑影吧！';
      result.hint = '此阶段已突破，请出示「昌平酒肆亥初赊账单」或直接「绣春威压」逼出密函！';
      return result;
    }

    if (suspect.id === 'hu_zhenhai' && testimonyId === 't_shen_3') {
      if (!flags.hu_stage2) {
        flags.hu_stage1 = true;
        flags.hu_stage2 = true;
        result.defenseDelta = -suspect.defense;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【防线溃散】石阶密函现世';
        result.unlockEvidenceIds = ['ev_secret_letter'];
        result.unlockTestimonyIds = ['t_hu_3'];
        result.reply =
          '连沈画师都亲眼见着陆承恩在西廊焚图了？！末将这就把靴筒里的东西掏出来——亥正撞见那黑影时，他袖中滑落这封烫金密函在观星台石阶上，今全盘呈交大人！';
        result.hint =
          '口供交叉印证大获全胜！胡振海彻底溃败，交出「内府验玉密函」与关键口供！';
        return result;
      }
      result.reply = '石阶密函末将已呈交大人，绝无半句虚言！';
      result.hint = '胡振海已彻底突破，请转向主犯质证。';
      return result;
    }

    // 沈青梧线对质：引陆承恩自述或沉香辩辞打破其顾虑
    if (suspect.id === 'shen_qingwu' && (testimonyId === 't_lu_1' || testimonyId === 't_lu_2')) {
      if (!flags.shen_stage1) {
        flags.shen_stage1 = true;
        result.defenseDelta = -40;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【心防松动】西壁暗格旧图';
        result.unlockTestimonyIds = ['t_shen_2'];
        result.reply =
          '陆承恩竟敢在堂上矢口否认暗格与沉香？大人明鉴，三年前修缮享殿时，西壁后方确留有一道检修暗格直通供桌内室，下官曾将其绘入工部底图，前日却发现那一页被人抽走了！';
        result.hint =
          '口供对质奏效！已解锁口供「享殿西壁暗格曾绘于图」。再出示「龙涎沉香灰样本」或用「观星台黑影」口供对质即可彻底破防！';
        return result;
      }
      result.reply = '西壁暗格之事下官已据实禀报，若能印证昨夜黑影行踪，下官定交出铁证！';
      result.hint = '请用「龙涎沉香灰样本」或胡振海口供「亥初观星台见黑影提漆盒」完成突破！';
      return result;
    }

    // 沈青梧线 Stage 2：用 t_hu_2 对质（任意防线均生效：防线 <= 65 直接击溃，否则先大幅破防 -45 并解锁暗格口供）
    if (suspect.id === 'shen_qingwu' && testimonyId === 't_hu_2') {
      if (!flags.shen_stage2 && (suspect.defense <= 65 || flags.shen_stage1)) {
        flags.shen_stage1 = true;
        flags.shen_stage2 = true;
        result.defenseDelta = -suspect.defense;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【破绽击破】西廊焚图实证';
        result.unlockEvidenceIds = ['ev_blueprint'];
        result.unlockTestimonyIds = ['t_shen_2', 't_shen_3'];
        result.reply =
          '胡千户亥正竟在观星台下撞见提漆盒的青袍黑影？！如此说来，下官便不再惧怕陆监副权势了！戌末时分，下官在西廊亲眼见陆承恩在角炉旁焚烧暗格底图，袖沾朱砂与龙涎沉香，这半页抢出的残图请大人收作铁证！';
        result.hint =
          '沈青梧彻底消除顾虑！解锁关键物证「享殿暗格图纸残页」与口供「戌末西廊见陆承恩焚纸」，快去质证陆承恩！';
        return result;
      }
      if (!flags.shen_stage1) {
        flags.shen_stage1 = true;
        result.defenseDelta = -45;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【心防松动】西壁暗格旧图';
        result.unlockTestimonyIds = ['t_shen_2'];
        result.reply =
          '（神色骤变）胡千户昨夜果真撞见了提漆盒的青袍黑影……大人，下官不敢再瞒：三年前修缮享殿时，西壁确留有一道检修暗格，底图前日被人抽走了！';
        result.hint =
          '沈青梧心防已大幅动摇！再次用此口供对质或出示「龙涎沉香灰样本」即可令其交出暗格残图！';
        return result;
      }
      if (flags.shen_stage2) {
        result.reply = '胡千户所见与下官在西廊目击前后印证，陆监副已无路可逃！';
        result.hint = '沈青梧已全部交代，请转向陆承恩质证。';
        return result;
      }
    }

    // 陆承恩线 Stage 1：用 t_hu_2 或 t_shen_2 对质（破除其不在场与无暗格辩解！）
    if (suspect.id === 'lu_chengen' && (testimonyId === 't_hu_2' || testimonyId === 't_shen_2')) {
      if (!flags.lu_stage1) {
        flags.lu_stage1 = true;
        result.defenseDelta = -30;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【破绽击破】行踪与暗格露馅';
        result.unlockTestimonyIds = ['t_lu_2'];
        result.reply =
          '（眼神骤冷，强作镇定）胡言乱语！夜色昏暗，单凭一抹黑影或旧年修缮暗格便欲构陷朝廷命官？纵然龙涎沉香为观星台独用，秋风吹拂带入享殿亦不足为奇！';
        result.hint =
          '口供对质重挫陆承恩！解锁口供「辩称沉香仅限观星台」，继续用「享殿暗格图纸残页」或「戌末西廊见陆承恩焚纸」重创他！';
        return result;
      }
      result.reply = '那些捕风捉影的旁证方才已辩驳过，大人若无确凿实证，休想污蔑下官！';
      result.hint = '第一道防线已破，请用「享殿暗格图纸残页」「内府验玉密函」或更核心的目击口供继续施压！';
      return result;
    }

    // 陆承恩线 Stage 2：用 t_shen_3 对质
    if (suspect.id === 'lu_chengen' && testimonyId === 't_shen_3') {
      if (!flags.lu_stage2) {
        flags.lu_stage2 = true;
        result.defenseDelta = -35;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【重创防线】暗格与更漏之诡';
        result.unlockTestimonyIds = ['t_lu_3'];
        result.reply =
          '（强撑镇定，额头青筋暴起）一派胡言！沈青梧竟敢血口喷人，污蔑下官在西廊焚烧暗格图纸！亥初之时下官正在观星台……铜壶更漏受寒偶快一两刻本是常情，绝非下官有意作伪！';
        result.hint =
          '陆承恩已被重创并露出「更漏作伪」破绽！请出示「内府验玉密函」或用胡振海口供「密函拾于观星台石阶」完成绝杀！';
        return result;
      }
      result.reply = '沈青梧的一面之词方才已辩驳过，大人若无更硬的铁证，下官绝不认罪！';
      result.hint = '请使用「内府验玉密函」或「密函拾于观星台石阶」对质以彻底击溃陆承恩！';
      return result;
    }

    // 陆承恩线 Stage 3：用 t_hu_3 对质
    if (suspect.id === 'lu_chengen' && testimonyId === 't_hu_3') {
      if (!flags.lu_stage3) {
        flags.lu_stage3 = true;
        result.defenseDelta = -suspect.defense;
        result.isBreakthrough = true;
        result.breakthroughTitle = '【铁证如山】画押认罪';
        result.unlockTestimonyIds = ['t_lu_4'];
        result.reply =
          '（脸色惨白，长叹跪地）观星台石阶……竟被胡振海捡去了那封内府验玉密函！事到如今，辩无可辩！三年前罪臣因债所迫以岫玉偷换苍璧，闻明日复验恐抄家灭族，遂嫁祸胡振海、焚图调漏、潜入西壁暗格盗走假圭……罪臣认罪画押！';
        result.hint =
          '陆承恩防线归零，解锁「陆承恩画押认罪状」！真相已然大白，请前往「呈递奏疏」定案！';
        return result;
      }
      result.reply = '罪臣已然认罪伏法，甘受国法惩处。';
      result.hint = '真凶已伏法，请呈递奏疏结案。';
      return result;
    }

    // 无效对质惩罚
    result.authorityDelta = -1;
    result.reply = `${suspect.name}冷哼一声：拿「${testimony.title}」来质问下官，未免牵强附会，岂能令人信服？`;
    result.hint = `此口供未能击中${suspect.name}的矛盾点，损耗 1 点锦衣威望。请比对各人时间线与关键物证后再行对质。`;
    return result;
  }

  throw new EngineError(`不支持的审讯手段：${actionType}`, 400);
}

export async function handleAction(sessionId, payload = {}) {
  const session = getRawSession(sessionId);

  if (session.status === 'concluded') {
    throw new EngineError('本案已呈递奏疏结案，请重开新案', 400);
  }

  const { suspectId, actionType, message, evidenceId, testimonyId, aiConfig } = payload;

  const validActions = ['ask', 'courtesy', 'present', 'confront', 'pressure'];
  if (!validActions.includes(actionType)) {
    throw new EngineError(`无效的审讯动作：${actionType}`, 400);
  }

  const suspect = session.suspects.find((s) => s.id === suspectId);
  if (!suspect) {
    throw new EngineError('指定的嫌疑人不在提审名册之中', 400);
  }

  if (actionType !== 'ask' && session.timeLeft <= 0) {
    throw new EngineError('更漏已尽，天明卯正在即，请即刻呈递奏疏结案', 400);
  }

  const outcome = evaluateLocalAction(session, suspect, {
    actionType,
    message,
    evidenceId,
    testimonyId,
  });

  // Apply state mutations
  if (actionType !== 'ask') {
    session._turn += 1;
  }
  session.timeLeft = Math.max(0, Math.min(session.maxTime, session.timeLeft + outcome.timeDelta));
  session.authority = Math.max(
    0,
    Math.min(session.maxAuthority, session.authority + outcome.authorityDelta)
  );
  suspect.defense = Math.max(0, Math.min(suspect.maxDefense, suspect.defense + outcome.defenseDelta));
  suspect.emotion = computeEmotion(suspect.defense);

  const unlockedEvidences = [];
  for (const evId of outcome.unlockEvidenceIds) {
    const unlocked = unlockEvidence(session, evId);
    if (unlocked) unlockedEvidences.push(unlocked);
  }

  const unlockedTestimonies = [];
  for (const tId of outcome.unlockTestimonyIds) {
    const unlocked = unlockTestimony(session, tId);
    if (unlocked) unlockedTestimonies.push(unlocked);
  }

  updateSuggestedQuestions(suspect, session._flags);
  if (session.caseId && session.caseId !== 'dingling') {
    suspect.suggestedQuestions = (suspect.suggestedQuestions || []).map((q) =>
      localizeText(session.caseId, q)
    );
    outcome.reply = localizeText(session.caseId, outcome.reply);
    outcome.hint = localizeText(session.caseId, outcome.hint);
    outcome.breakthroughTitle = localizeText(session.caseId, outcome.breakthroughTitle);
    outcome.playerLogText = localizeText(session.caseId, outcome.playerLogText);
  }

  // Optional LLM dialogue enhancement with graceful 8s timeout fallback
  let finalReply = outcome.reply;
  let usedLlm = false;
  if (aiConfig?.enabled && aiConfig?.apiKey) {
    const llmReply = await generateLlmReply({
      aiConfig,
      suspect,
      actionType,
      playerText: outcome.playerLogText,
      localOutcome: {
        ...outcome,
        nextEmotion: suspect.emotion,
      },
    });
    if (llmReply) {
      finalReply = llmReply;
      usedLlm = true;
    }
  }

  appendLog(session, {
    type: 'player',
    suspectId: suspect.id,
    speaker: '北镇抚司经历',
    text: outcome.playerLogText,
    emotion: 'calm',
  });

  appendLog(session, {
    type: outcome.isBreakthrough ? 'breakthrough' : 'suspect',
    suspectId: suspect.id,
    speaker: suspect.name,
    text: outcome.isBreakthrough ? `${outcome.breakthroughTitle} ${finalReply}` : finalReply,
    emotion: suspect.emotion,
  });

  const feedback = {
    suspectId: suspect.id,
    speaker: suspect.name,
    emotion: suspect.emotion,
    reply: finalReply,
    defenseDelta: outcome.defenseDelta,
    authorityDelta: outcome.authorityDelta,
    timeDelta: outcome.timeDelta,
    isBreakthrough: outcome.isBreakthrough,
    breakthroughTitle: outcome.breakthroughTitle,
    unlockedEvidences,
    unlockedTestimonies,
    hint: outcome.hint,
    usedLlm,
  };

  return {
    ok: true,
    session: serializeSession(session),
    feedback,
  };
}

export function evaluateVerdict(sessionId, payload = {}) {
  const session = getRawSession(sessionId);

  if (session.status === 'concluded' && session.verdict) {
    return {
      ok: true,
      session: serializeSession(session),
      result: deepClone(session.verdict),
    };
  }

  const { culpritId, methodKey, motiveKey } = payload;

  if (!VERDICT_LABELS.culprit[culpritId]) {
    throw new EngineError('请选择有效的定案真凶', 400);
  }
  if (!VERDICT_LABELS.method[methodKey]) {
    throw new EngineError('请选择有效的作案手法', 400);
  }
  if (!VERDICT_LABELS.motive[motiveKey]) {
    throw new EngineError('请选择有效的作案动机', 400);
  }

  const culpritCorrect = culpritId === CASE_META.truth.culpritId;
  const methodCorrect = methodKey === CASE_META.truth.methodKey;
  const motiveCorrect = motiveKey === CASE_META.truth.motiveKey;

  const lu = session.suspects.find((s) => s.id === 'lu_chengen');
  const luBroken = Boolean(lu && lu.defense === 0);
  const unlockedEvCount = session.evidences.filter((e) => e.unlocked).length;
  const unlockedKeyTestimonies = session.testimonies.filter((t) => t.isKey).length;

  let endingId;
  let endingTitle;
  let rank;
  let score;
  let summary;
  let memorialText;

  const culpritName = VERDICT_LABELS.culprit[culpritId];
  const methodDesc = VERDICT_LABELS.method[methodKey];
  const motiveDesc = VERDICT_LABELS.motive[motiveKey];

  if (culpritCorrect && methodCorrect && motiveCorrect && luBroken) {
    endingId = 'perfect';
    endingTitle = '真相大白 · 圣眷正隆';
    rank = '甲上';
    score = Math.min(
      100,
      86 +
        Math.min(6, session.timeLeft) +
        Math.min(5, session.authority) +
        (unlockedEvCount === 6 ? 3 : 0)
    );
    summary = `一夜审明定陵玉圭大案！成功查获全部 ${unlockedEvCount}/6 件物证与 ${unlockedKeyTestimonies} 份关键口供，令真凶陆承恩画押认罪，秋祭大典得以如期举行，圣上大悦，钦赐蟒服飞鱼。`;
    memorialText = [
      '臣锦衣卫北镇抚司经历谨奏：为审明定陵苍璧玉圭失窃巨案、拿获真凶并追回礼器事。',
      `臣奉圣谕连夜提审涉案官吏，查得真凶实系${culpritName}。其人${motiveDesc}；昨夜复${methodDesc}。`,
      '臣等抽丝剥茧，起获龙涎沉香灰、西壁暗格残图及内府验玉密函等铁证，陆承恩俯首画押，供认不讳，守陵千户胡振海与工部画师沈青梧亦已洗雪冤屈。',
      '谨具疏上闻，伏乞圣裁。万历十四年秋祭卯正谨呈。',
    ].join('\n');
  } else if (session.timeLeft <= 0 && (!luBroken || !methodCorrect || !motiveCorrect)) {
    endingId = 'timeout';
    endingTitle = '更漏已尽 · 仓促结案';
    rank = culpritCorrect ? '丙上' : '丁中';
    score = Math.min(
      69,
      30 +
        (culpritCorrect ? 20 : 0) +
        (methodCorrect ? 8 : 0) +
        (motiveCorrect ? 8 : 0) +
        unlockedEvCount
    );
    summary =
      '天明卯正鼓响，更漏已尽而审讯未竟。北镇抚司只得仓促呈递奏疏，虽勉强指陈案情，然证据链尚有缺环，未能令真凶当堂画押，司礼监与都察院颇有微词。';
    memorialText = [
      '臣锦衣卫北镇抚司经历谨奏：为定陵玉圭案限期已至、先呈初勘情由事。',
      `因天明秋祭迫在眉睫，臣连夜勘问，拟定${culpritName}为首恶，疑其${motiveDesc}，并以${methodDesc}行窃。`,
      '惟时辰紧迫，尚缺真凶当堂画押与部分旁证，容臣候旨续查补呈。伏乞圣鉴。',
    ].join('\n');
  } else if (!culpritCorrect) {
    endingId = 'wrong_culprit';
    endingTitle = '冤狱错判 · 龙颜震怒';
    rank = '丁下';
    score = Math.max(15, Math.min(48, 20 + unlockedEvCount * 3 + session.authority * 2));
    summary = `奏疏误将无辜之${culpritName}定为首恶！三日后内府查实真凶乃钦天监监副陆承恩，陆氏已畏罪潜逃，圣上震怒，降旨切责北镇抚司失察误国。`;
    memorialText = [
      '臣锦衣卫北镇抚司经历谨奏：为定陵玉圭失窃案拟罪请旨事。',
      `臣连夜讯问，断定${culpritName}系盗圭元凶，指其${motiveDesc}，且${methodDesc}。`,
      '【御批朱红】所奏疏漏百出，竟以无辜官吏充数，致使真凶漏网！着北镇抚司罚俸降级，即刻重审！',
    ].join('\n');
  } else {
    endingId = 'good';
    endingTitle = '元凶伏法 · 尚留余疑';
    rank = luBroken ? '甲下' : '乙上';
    score = Math.min(
      89,
      62 +
        (methodCorrect ? 10 : 0) +
        (motiveCorrect ? 10 : 0) +
        (luBroken ? 5 : 0) +
        Math.min(2, session.authority)
    );
    summary = `成功锁定真凶陆承恩，避免冤狱错判！但${
      !luBroken
        ? '尚未在堂上彻底击溃陆承恩使其画押认罪，'
        : ''
    }${!methodCorrect || !motiveCorrect ? '奏疏中对作案手法或动机的推断仍有偏差，' : ''}虽获嘉许，尚距「甲上」完美断案一步之遥。`;
    memorialText = [
      '臣锦衣卫北镇抚司经历谨奏：为定陵玉圭失窃案缉拿元凶事。',
      `臣详勘现场物证并连夜提审，查明${culpritName}实为主谋，奏称其${motiveDesc}，并${methodDesc}。`,
      '虽元凶已入诏狱候审，然堂上供词与部分细节尚待三法司会审覆核。谨此奏闻，伏乞圣裁。',
    ].join('\n');
  }

  const profile = getCaseProfile(session.caseId);
  const verdictResult = {
    endingId,
    endingTitle,
    rank,
    score,
    memorialText: localizeText(session.caseId, memorialText),
    summary: localizeText(session.caseId, summary),
    truthReveal: profile?.truthReveal || TRUTH_REVEAL,
  };

  session.status = 'concluded';
  session.verdict = verdictResult;

  appendLog(session, {
    type: 'system',
    suspectId: null,
    speaker: '镇抚司案牍',
    text: `【呈递奏疏 · ${endingTitle}（${rank} / ${score}分）】${summary}`,
    emotion: 'calm',
  });

  return {
    ok: true,
    session: serializeSession(session),
    result: deepClone(verdictResult),
  };
}
