// 多案独立剧本与文言本地化层（卷一 · 定陵玉圭案 / 卷二 · 永陵失银案 / 卷三 · 宣德金印案）
// 保持底层状态机与 ID 契约零破坏，让卷二与卷三拥有 100% 独立的人物、物证、口供、审讯辞令与结案奏疏。

export const CASE_PROFILES = {
  dingling: null, // 默认基准剧本，直接使用 caseData.mjs 原文

  yongling: {
    caseId: 'yongling',
    caseTitle: '永陵失银巨案',
    caseTime: '万历十五年 · 春祭前夜',
    introLogs: [
      {
        id: 'log_1',
        turn: 0,
        type: 'system',
        suspectId: null,
        speaker: '镇抚司案牍',
        text: '万历十五年春祭前夜，昌平永陵内帑银库突发巨案：修缮皇陵所用「十万两官银」一夜化作暗灰铅锭。银库铁门封漆完好，唯有门缝遗留东厂番子残牌与三棱飞镖，值守案几残存迷魂沉香炉。',
        emotion: 'calm',
      },
      {
        id: 'log_2',
        turn: 0,
        type: 'system',
        suspectId: null,
        speaker: '镇抚司案牍',
        text: '奉圣谕，由北镇抚司连夜提审东厂叛档头魏忠良、户部银库主事周明远、叛逃番子头目赵铁衣三人。天明卯正前须呈递奏疏定案并追回官银！',
        emotion: 'calm',
      },
    ],
    suspects: {
      lu_chengen: {
        name: '魏忠良',
        title: '东厂叛档头',
        age: 45,
        portrait: './assets/portrait_c2_eunuch.png',
        bio: '掌永陵修缮款项核查与东厂暗桩调度，阴鸷狡诈，口蜜腹剑，城府极深。',
        suggestedQuestions: [
          '亥初你在何处？',
          '这库房迷香残炉你可认得？',
          '明日户部盘库你可知情？',
        ],
      },
      shen_qingwu: {
        name: '周明远',
        title: '户部银库主事',
        age: 34,
        portrait: './assets/portrait_c2_clerk.png',
        bio: '执掌永陵银库账册与地库修缮图样，为人谨慎胆小，深畏东厂罗织罪名。',
        suggestedQuestions: [
          '银库地底可有运银暗道？',
          '戌末你在西廊见过何人？',
          '地库暗道残图如今安在？',
        ],
      },
      hu_zhenhai: {
        name: '赵铁衣',
        title: '叛逃番子头目',
        age: 39,
        portrait: './assets/portrait_c2_spy.png',
        bio: '原领永陵外围夜巡番子，性情悍勇贪杯，爱财惜命却最惧诏狱酷刑。',
        suggestedQuestions: [
          '你的夜巡残牌与飞镖何在？',
          '亥初巡夜为何擅离银库？',
          '陵外石阶可曾拾得密信？',
        ],
      },
    },
    evidences: {
      ev_jade_record: {
        name: '官银铅锭箱账',
        category: '卷宗文书',
        summary: '户部银库清册，记十万两官银早被调包成铅锭，并有朱笔改账。',
        detail: '册载修缮官银十万两曾由东厂经手转运；批注提及明日春祭前，户部钦差将当众开箱盘验成色，铅锭调包必将败露。',
      },
      ev_wood_token: {
        name: '银库铁门残牌',
        category: '现场物证',
        summary: '银库铁门缝拾获的东厂夜巡腰牌残片与三棱飞镖。',
        detail: '断口夹着银库新鲜封漆碎屑，显系被人顺走刻意折断塞入门缝嫁祸守夜番子头目赵铁衣。',
      },
      ev_incense_ash: {
        name: '库房迷香残炉',
        category: '现场物证',
        summary: '银库案几提取的东厂秘制迷魂沉香炉与倾倒茶盏。',
        detail: '炉灰夹杂曼陀罗与沉香细末，乃东厂审讯秘制迷香，库丁亥初昏睡不醒皆因此物所致。',
      },
      ev_wine_bill: {
        name: '昌平客栈销赃账簿',
        category: '暗查所得',
        summary: '昌平镇「聚义栈」账页，记赵铁衣亥初二刻赊酒按印。',
        detail: '店小二批注：赵头目亥初二刻独饮烈酒，席间大骂自己腰牌与飞镖不知被谁顺走。足证亥初其人不在银库。',
      },
      ev_blueprint: {
        name: '地库暗道残图',
        category: '卷宗文书',
        summary: '边缘焦黑的银库地窖图残片，标明运银暗道直通陵外驿站。',
        detail: '图上以朱笔勾勒银库西壁通往陵外马车驿站的暗道，可绕过铁门封漆运走官银。角落残留火焚焦痕与朱砂指印。',
      },
      ev_secret_letter: {
        name: '东厂密调银库密信',
        category: '暗查所得',
        summary: '司礼监密查东厂以铅锭调包永陵官银的密令文书。',
        detail: '密信指明：有密报称永陵十万两官银早遭东厂档头魏忠良以铅锭调包，明日卯时钦差突击盘库，若实则立斩。',
      },
    },
    testimonies: {
      t_lu_1: {
        suspectName: '魏忠良',
        title: '亥初核账自述',
        content: '亥初之时，咱家正在东厂值房核对春祭仪仗，从未踏足永陵银库半步，更不知什么地库暗道。',
      },
      t_lu_2: {
        suspectName: '魏忠良',
        title: '辩称迷香非己所用',
        content: '那迷魂沉香确是东厂旧方，然库房阴湿，许是手下番子私自带入驱虫，岂能仅凭一只残炉便污蔑咱家盗银？',
      },
      t_lu_3: {
        suspectName: '魏忠良',
        title: '更漏值房偶有偏差',
        content: '春寒露重，值房更漏偶快一两刻本属寻常！至于银库西壁废旧地窖，不过前朝排水道，大人休得血口喷人！',
      },
      t_lu_4: {
        suspectName: '魏忠良',
        title: '魏忠良画押认罪状',
        content: '罪臣招认！去年修陵时因贪墨挥霍，私以暗灰铅锭偷换十万两官银。今闻明日钦差突击盘库，遂调快更漏、顺走赵铁衣腰牌飞镖嫁祸、焚毁地库残图、迷倒库丁潜入暗道欲连夜销赃灭迹！',
      },
      t_shen_1: {
        suspectName: '周明远',
        title: '银库清册旧档',
        content: '下官奉户部之命掌管永陵银库清册，一箱一锭皆有封条锁钥，从未听闻库内有何运银暗道。',
      },
      t_shen_2: {
        suspectName: '周明远',
        title: '地库暗道曾绘于图',
        content: '不敢再瞒大人。前岁修缮银库时，西壁地底确留有一道通往陵外驿站的暗道，下官曾绘入户部底图，却不知何时被人抽走一页。',
      },
      t_shen_3: {
        suspectName: '周明远',
        title: '戌末西廊见魏忠良焚图',
        content: '戌末之时，下官在库外西廊整理账匣，亲眼见魏忠良在角炉旁焚烧地库暗道图残页，周身尽是迷魂沉香之气！下官趁其离去从灰中抢出这半页残图。',
      },
      t_hu_1: {
        suspectName: '赵铁衣',
        title: '银库夜巡辩辞',
        content: '小的整夜都在永陵银库外围巡哨，寸步未离！那铁门缝的残牌与三棱飞镖定是奸人伪造栽赃，大人明察！',
      },
      t_hu_2: {
        suspectName: '赵铁衣',
        title: '亥正陵外见黑影运箱',
        content: '小的实话招了！亥初确因贪杯溜去昌平聚义栈赊酒，腰牌飞镖不知何时被人顺走。亥正回陵途经西廊，撞见一蟒袍黑影指挥车马往暗道口疾行，身形酷似魏档头！',
      },
      t_hu_3: {
        suspectName: '赵铁衣',
        title: '密信拾于银库石阶',
        content: '那黑影仓皇避让时，自袖中滑落一封东厂密调密信在石阶上。小的拾起一看竟是司礼监密查公文，唯恐灭口才藏进靴筒未敢声张！',
      },
    },
    verdictOptions: {
      method: {
        hidden_passage_clock: '调快更漏伪造时辰，借迷魂香与地库暗道调包十万两官银',
        bribe_guard: '贿赂守库番子赵铁衣，夜半开启银库铁门运走官银',
        roof_breakin: '夜潜永陵屋脊，撬开银库气窗吊运官银',
      },
      motive: {
        cover_fake_jade: '早年贪墨官银以铅锭充数，畏惧明日钦差盘库败露灭迹',
        sell_treasure: '勾结陵外马帮，盗银变卖中饱私囊',
        frame_rival: '与户部主事周明远素有积怨，蓄意构陷夺权',
      },
    },
    truthReveal:
      '【永陵失银案真相还原】一年前永陵修缮拨银十万两，东厂档头魏忠良监守自盗，暗以暗灰铅锭偷换纹银。近闻司礼监与户部明日卯时突击盘库，魏忠良畏罪之下顺走番子赵铁衣腰牌飞镖嫁祸，戌末焚毁地库暗道底图，亥初以东厂迷香熏倒库丁并调快更漏，借地库暗道欲连夜运走残银灭迹。如今铁证如山，双贼伏法！',
    replacements: [
      ['定陵苍璧玉圭失窃巨案', '永陵十万两官银失窃巨案'],
      ['定陵玉圭失窃案', '永陵失银巨案'],
      ['定陵玉圭大案', '永陵失银大案'],
      ['定陵玉圭案', '永陵失银案'],
      ['苍璧玉圭礼器档', '官银铅锭箱账'],
      ['苍璧玉圭', '十万两官银'],
      ['半枚金丝楠木符牌', '银库铁门残牌'],
      ['金丝楠木符牌', '银库夜巡残牌'],
      ['龙涎沉香灰样本', '库房迷香残炉'],
      ['龙涎沉香灰', '迷魂沉香炉灰'],
      ['龙涎沉香', '东厂迷魂沉香'],
      ['昌平酒肆亥初赊账单', '昌平客栈销赃账簿'],
      ['昌平酒肆', '昌平聚义栈'],
      ['醉仙居', '聚义栈'],
      ['赊账单', '销赃账簿'],
      ['享殿暗格图纸残页', '地库暗道残图'],
      ['享殿西壁暗格曾绘于图', '地库暗道曾绘于图'],
      ['享殿西壁暗格', '银库地底暗道'],
      ['西壁暗格', '地库暗道'],
      ['享殿修缮旧档', '银库清册旧档'],
      ['内府验玉密函', '东厂密调银库密信'],
      ['验玉密函', '东厂密信'],
      ['内府复验', '钦差盘库'],
      ['以岫玉偷换苍璧', '以铅锭偷换官银'],
      ['岫玉偷换苍璧', '铅锭偷换官银'],
      ['岫玉', '暗灰铅锭'],
      ['玉圭', '官银'],
      ['盗圭', '盗银'],
      ['钦天监监副', '东厂叛档头'],
      ['钦天监', '东厂'],
      ['工部营缮司画师', '户部银库主事'],
      ['工部画师', '户部主事'],
      ['工部', '户部'],
      ['天寿山守陵千户', '叛逃番子头目'],
      ['守陵千户', '番子头目'],
      ['陆监副', '魏档头'],
      ['陆承恩', '魏忠良'],
      ['沈青梧', '周明远'],
      ['胡千户', '赵头目'],
      ['胡振海', '赵铁衣'],
      ['观星台石阶', '银库石阶'],
      ['观星台', '东厂值房'],
      ['定陵享殿', '永陵银库'],
      ['享殿', '银库'],
      ['秋祭', '春祭'],
      ['符牌', '残牌'],
      ['密函', '密信'],
      ['漆盒', '银箱'],
    ],
  },

  xuande: {
    caseId: 'xuande',
    caseTitle: '宣德金印失窃案',
    caseTime: '万历十六年 · 冬祭前夜',
    introLogs: [
      {
        id: 'log_1',
        turn: 0,
        type: 'system',
        suspectId: null,
        speaker: '镇抚司案牍',
        text: '万历十六年冬祭前夜，天寿山宣德宝印大殿突发奇案：御赐「宣德盘龙金印」遭人劫夺！大殿铜锁完好，唯有金印封匣旁散落白莲教雷击黄符，案几残留幽蓝幻术青烟粉。',
        emotion: 'calm',
      },
      {
        id: 'log_2',
        turn: 0,
        type: 'system',
        suspectId: null,
        speaker: '镇抚司案牍',
        text: '奉圣谕，由北镇抚司连夜提审白莲妖道首领玄冥道人、尚宝司女司印林清晏、宣德宝殿守印校尉秦百川三人。天明卯正前须破阵擒凶、追回宣德金印！',
        emotion: 'calm',
      },
    ],
    suspects: {
      lu_chengen: {
        name: '玄冥道人',
        title: '白莲妖道首领',
        age: 52,
        portrait: './assets/portrait_c3_taoist.png',
        bio: '假借堪舆祈福混入天寿山，精通幻术青烟与八卦阵法，高深莫测，心机毒辣。',
        suggestedQuestions: [
          '亥初你在何处作法？',
          '这妖阵青烟幻粉你可认得？',
          '明日钦差复验金印你可知晓？',
        ],
      },
      shen_qingwu: {
        name: '林清晏',
        title: '尚宝司女司印',
        age: 28,
        portrait: './assets/portrait_c3_keeper.png',
        bio: '执掌宣德宝印勘合与宝殿旧图，聪慧沉静，因忌惮白莲妖道邪术而不敢轻言。',
        suggestedQuestions: [
          '宝殿西壁可有八卦暗格？',
          '戌末你在西廊见过何人？',
          '八卦破盾秘图如今安在？',
        ],
      },
      hu_zhenhai: {
        name: '秦百川',
        title: '宣德宝殿守印校尉',
        age: 41,
        portrait: './assets/portrait_c3_guard.png',
        bio: '掌宣德宝殿外围守卫，忠直刚烈却偶贪杯中物，最怕因失职连累袍泽。',
        suggestedQuestions: [
          '金印封匣旁的黄符从何而来？',
          '亥初守殿为何离岗？',
          '宝殿石阶可曾拾得朱批密折？',
        ],
      },
    },
    evidences: {
      ev_jade_record: {
        name: '明黄宝印勘合',
        category: '卷宗文书',
        summary: '尚宝司御赐勘合，载明宣德金印内藏天寿山堪舆秘钥。',
        detail: '勘合载明宣德盘龙金印三年前曾移交道录司开光祈福；批注提及明日卯时钦差将亲临验印，真伪立判。',
      },
      ev_wood_token: {
        name: '宝殿御赐金印匣',
        category: '现场物证',
        summary: '金印封匣与白莲教雷击破禁黄符，断口新裂显系嫁祸。',
        detail: '封匣旁遗留守殿校尉秦百川断绳腰牌与破禁黄符，显然是妖道顺走腰牌故意留作替罪之物。',
      },
      ev_incense_ash: {
        name: '妖阵青烟幻粉',
        category: '现场物证',
        summary: '黑陶符瓶内幽蓝荧光幻术烟粉，乃影傀分身化形之源。',
        detail: '烟粉混有朱砂与白莲秘草，遇火生幽蓝幻雾，天寿山唯玄冥道人祈福坛独用此物。',
      },
      ev_wine_bill: {
        name: '白莲香堂夜会密契',
        category: '暗查所得',
        summary: '昌平城外暗堂账契，记秦百川亥初误入酒肆失落腰牌。',
        detail: '暗契旁记秦校尉亥初二刻离岗沽酒时腰牌遭窃，亥正回殿撞见玄冥道人提印匣施展幻雾遁走。',
      },
      ev_blueprint: {
        name: '八卦破盾秘图',
        category: '卷宗文书',
        summary: '边缘焦黑的八卦阵图残片，绘有宝殿暗格与破盾阵眼。',
        detail: '图上朱笔标明宝殿西壁暗格机关，并注妖道护体金盾畏玄铁飞锁与震荡金波。',
      },
      ev_secret_letter: {
        name: '钦差密察妖道朱批',
        category: '暗查所得',
        summary: '朝廷密察白莲教偷换宣德金印的朱批密折，明日卯时围剿。',
        detail: '密折指明：密报称宣德金印早遭白莲妖道以鎏金铜印调包，明日卯时钦差当众验印并围剿白莲余孽。',
      },
    },
    testimonies: {
      t_lu_1: {
        suspectName: '玄冥道人',
        title: '亥初祈福自述',
        content: '亥初之时，贫道正在观星法坛为圣上冬祭祈福，从未踏足宣德宝殿半步，更不识什么八卦暗格。',
      },
      t_lu_2: {
        suspectName: '玄冥道人',
        title: '辩称青烟粉仅作祈福',
        content: '青烟幻粉确为道坛祭星之物，然冬夜朔风劲急，粉尘随风飘入宝殿亦不足为奇，大人岂能凭此污蔑方外之人？',
      },
      t_lu_3: {
        suspectName: '玄冥道人',
        title: '法坛漏刻偶有偏差',
        content: '冬寒冰结，法坛漏刻偶快一两刻本属寻常！至于宝殿西壁旧年暗格，贫道一介道人岂会知晓？',
      },
      t_lu_4: {
        suspectName: '玄冥道人',
        title: '玄冥道人画押认罪状',
        content: '贫道认栽！三年前借开光之机以鎏金铜印偷换宣德真印。今闻钦差明日验印围剿，遂顺走秦百川腰牌嫁祸、焚毁八卦阵图、调快漏刻潜入西壁暗格盗走假印并布下影傀大阵！',
      },
      t_shen_1: {
        suspectName: '林清晏',
        title: '尚宝司旧档证词',
        content: '民女奉尚宝司之命核验宝印勘合，宝殿锁钥森严，从未听闻殿内有何私密暗格。',
      },
      t_shen_2: {
        suspectName: '林清晏',
        title: '宝殿暗格曾绘于秘图',
        content: '不敢再瞒大人。前岁修缮宣德宝殿时，西壁确留有一道机关暗格直通印台，民女曾绘入秘图，却不知何时被人抽走一页。',
      },
      t_shen_3: {
        suspectName: '林清晏',
        title: '戌末西廊见玄冥焚图',
        content: '戌末之时，民女在西廊巡检印匣，亲眼见玄冥道人在角炉旁焚烧八卦暗格图残页，周身尽是幽蓝青烟粉气息！民女趁其离去从灰中抢出这半页残图。',
      },
      t_hu_1: {
        suspectName: '秦百川',
        title: '宝殿夜巡辩辞',
        content: '末将整夜都在宣德宝殿外围值守，寸步未离！那印匣旁的断牌与妖符定是妖道栽赃陷害！',
      },
      t_hu_2: {
        suspectName: '秦百川',
        title: '亥正法坛见黑袍提印匣',
        content: '末将实话招了！亥初确因贪杯溜去城外沽酒，腰牌不知何时被顺走。亥正回殿途经法坛石阶，撞见一黑袍妖道提着金印封匣御风疾行，正是玄冥道人！',
      },
      t_hu_3: {
        suspectName: '秦百川',
        title: '朱批密折拾于法坛石阶',
        content: '那妖道仓皇避让时，自袖中滑落一封钦差密察朱批在石阶上。末将拾起一看事关白莲谋逆，唯恐妖术报复才藏进靴筒未敢声张！',
      },
    },
    verdictOptions: {
      method: {
        hidden_passage_clock: '调快法坛漏刻，借青烟幻粉与宝殿八卦暗格潜入窃印',
        bribe_guard: '贿赂守殿校尉秦百川，夜半开殿门盗走宣德金印',
        roof_breakin: '夜施轻功跃上宝殿屋脊，破窗盗取金印',
      },
      motive: {
        cover_fake_jade: '三年前以鎏金铜印偷换真印，畏惧明日钦差验印败露灭迹',
        sell_treasure: '盗取御赐金印变卖筹集白莲教军资',
        frame_rival: '蓄意构陷尚宝司女司印林清晏以夺取宝殿大权',
      },
    },
    truthReveal:
      '【宣德金印案真相还原】三年前白莲妖道首领玄冥道人借开光祈福之机，以鎏金铜印偷换御赐宣德金印。今闻钦差明日卯时复验真伪，玄冥道人遂顺走校尉秦百川腰牌嫁祸，戌末焚毁八卦暗格秘图，亥初调快法坛漏刻潜入西壁暗格盗走假印，并于败露后召出影傀大阵负隅顽抗。终被锦衣卫破盾生擒！',
    replacements: [
      ['定陵苍璧玉圭失窃巨案', '宣德盘龙金印失窃巨案'],
      ['定陵玉圭失窃案', '宣德金印失窃案'],
      ['定陵玉圭大案', '宣德金印大案'],
      ['定陵玉圭案', '宣德金印案'],
      ['苍璧玉圭礼器档', '明黄宝印勘合'],
      ['苍璧玉圭', '宣德金印'],
      ['半枚金丝楠木符牌', '宝殿御赐金印匣'],
      ['金丝楠木符牌', '守殿腰牌与黄符'],
      ['龙涎沉香灰样本', '妖阵青烟幻粉'],
      ['龙涎沉香灰', '妖阵青烟幻粉'],
      ['龙涎沉香', '青烟幻粉'],
      ['昌平酒肆亥初赊账单', '白莲香堂夜会密契'],
      ['昌平酒肆', '城外暗堂酒肆'],
      ['醉仙居', '白莲暗堂'],
      ['赊账单', '夜会密契'],
      ['享殿暗格图纸残页', '八卦破盾秘图'],
      ['享殿西壁暗格曾绘于图', '宝殿暗格曾绘于秘图'],
      ['享殿西壁暗格', '宝殿八卦暗格'],
      ['西壁暗格', '八卦暗格'],
      ['享殿修缮旧档', '尚宝司旧档证词'],
      ['内府验玉密函', '钦差密察妖道朱批'],
      ['验玉密函', '钦差朱批'],
      ['内府复验', '钦差验印'],
      ['以岫玉偷换苍璧', '以鎏金铜印偷换真印'],
      ['岫玉偷换苍璧', '铜印偷换真印'],
      ['岫玉', '鎏金铜印'],
      ['玉圭', '宣德金印'],
      ['盗圭', '窃印'],
      ['钦天监监副', '白莲妖道首领'],
      ['钦天监', '白莲法坛'],
      ['工部营缮司画师', '尚宝司女司印'],
      ['工部画师', '尚宝司司印'],
      ['工部', '尚宝司'],
      ['天寿山守陵千户', '宣德宝殿守印校尉'],
      ['守陵千户', '守印校尉'],
      ['陆监副', '玄冥妖道'],
      ['陆承恩', '玄冥道人'],
      ['沈青梧', '林清晏'],
      ['胡千户', '秦校尉'],
      ['胡振海', '秦百川'],
      ['观星台石阶', '法坛石阶'],
      ['观星台', '观星法坛'],
      ['定陵享殿', '宣德宝殿'],
      ['享殿', '宣德宝殿'],
      ['秋祭', '冬祭'],
      ['符牌', '黄符腰牌'],
      ['密函', '朱批密折'],
      ['漆盒', '金印封匣'],
    ],
  },
};

export function getCaseProfile(caseId) {
  return CASE_PROFILES[caseId] || null;
}

export function localizeText(caseId, text) {
  if (!text || typeof text !== 'string') return text;
  const profile = getCaseProfile(caseId);
  if (!profile) return text;
  let out = text;
  for (const [from, to] of profile.replacements) {
    out = out.replaceAll(from, to);
  }
  return out;
}

export function applyProfileToSession(session) {
  const profile = getCaseProfile(session.caseId);
  if (!profile) return;

  session.caseTitle = profile.caseTitle;
  session.caseTime = profile.caseTime;
  session.logs = structuredClone(profile.introLogs);

  for (const sp of session.suspects) {
    const ov = profile.suspects[sp.id];
    if (ov) {
      sp.name = ov.name;
      sp.title = ov.title;
      sp.age = ov.age;
      sp.portrait = ov.portrait;
      sp.bio = ov.bio;
      sp.suggestedQuestions = [...ov.suggestedQuestions];
    }
  }

  for (const ev of session.evidences) {
    const ov = profile.evidences[ev.id];
    if (ov) {
      ev.name = ov.name;
      ev.category = ov.category;
      ev.summary = ov.summary;
      ev.detail = ov.detail;
    }
  }

  for (const t of session.testimonies) {
    const ov = profile.testimonies[t.id];
    if (ov) {
      t.suspectName = ov.suspectName;
      t.title = ov.title;
      t.content = ov.content;
    }
  }
}

export function localizeTestimony(caseId, testimony) {
  const profile = getCaseProfile(caseId);
  if (!profile) return testimony;
  const ov = profile.testimonies[testimony.id];
  if (ov) {
    testimony.suspectName = ov.suspectName;
    testimony.title = ov.title;
    testimony.content = ov.content;
  } else {
    testimony.suspectName = localizeText(caseId, testimony.suspectName);
    testimony.title = localizeText(caseId, testimony.title);
    testimony.content = localizeText(caseId, testimony.content);
  }
  return testimony;
}
