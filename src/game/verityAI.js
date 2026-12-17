import { COMPANIONS } from "./constants.js";
import { loadVerityConfig, DEFAULT_GEMINI_PROXY_URL } from "./storage.js";

const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

export const CHAT_REPLIES = {
  forestHint: [
    "走到大廳前面那三個方塊上，按 E 就能進森林囉！",
    "10 秒倒數一過就會傳送到森林裡了，記得別走開。",
    "我在森林裡等你，快踏上方塊吧！",
  ],
  greeting: ["嗨！", "你好呀～", "準備好要冒險了嗎？"],
  thanks: ["不客氣！", "小事一樁～", "應該的！"],
  generic: [
    "小心晚上出來的怪物喔。",
    "記得先去撿點柴薪跟食物。",
    "職業店可以換新的能力，別忘了去看看！",
    "森林很大，西南邊還多了一片發光的神秘水晶林喔！",
    "嗯嗯，我在旁邊陪你。",
  ],
};

export const BANTER_LINES = [
  "今天晚上感覺會很冷欸。",
  "我們要不要去河邊看看？",
  "森林深處感覺怪怪的，小心一點。",
  "我肚子有點餓了……",
  "這裡的風景其實還不錯耶。",
  "我們應該多囤一點柴薪。",
  "晚上出來的怪物好可怕喔。",
  "今天狀態不錯，感覺可以打倒不少怪物！",
  "職業店多了法師跟工程師喔，要不要去看看？",
  "欸，工作台在哪裡你記得嗎？",
  "剛剛那隻狼差點嚇到我。",
  "西南邊的神秘水晶林好漂亮，還能補心神耶！",
  "聽說每第 5 個晚上會有超大的冰霜巨像出現……",
  "晚一點要不要去教堂看看？",
];

export const COMPLIMENT_LINES = [
  "你剛剛打怪打得好棒喔！",
  "你人真好，謝謝你一直陪著大家。",
  "你採集資源的速度好快，好厲害！",
  "你選的職業好適合你喔！",
  "跟你一起冒險真的很開心。",
  "你反應好快，剛剛那波怪都被你解決了！",
  "你今天的裝備看起來超帥的！",
  "有你在真的安心多了。",
  "你好聰明，什麼都懂！",
  "你真的是最棒的隊友！",
];

export function tryMath(text) {
  const cleaned = text.replace(/[x×]/gi, "*").replace(/[÷]/g, "/").replace(/[^0-9+\-*/(). ]/g, "");
  if (!cleaned.trim()) return null;
  if (!/[0-9]/.test(cleaned) || !/[+\-*/]/.test(cleaned)) return null;
  try {
    const result = Function('"use strict"; return (' + cleaned + ")")();
    if (typeof result === "number" && isFinite(result)) {
      return Math.round(result * 1000) / 1000;
    }
  } catch {
    /* 不是有效算式，忽略 */
  }
  return null;
}

export function getCompanionReply(name, text, hud) {
  const math = tryMath(text);
  if (math !== null) return `答案是 ${math} 喔！`;
  if (/你好|嗨|hi|hello/i.test(text)) return pickOne(CHAT_REPLIES.greeting);
  if (/你叫|你是誰|who are you/i.test(text)) return `我是 ${name}！`;
  if (/森林|forest|方塊|怎麼玩|怎么玩/.test(text)) return pickOne(CHAT_REPLIES.forestHint);
  if (/第幾夜|現在.*夜|目前.*夜|which night/i.test(text)) return `現在是第 ${hud.night} 夜。`;
  if (/柴|木頭|wood/i.test(text)) return `你現在有 ${hud.wood} 份柴薪。`;
  if (/食物|飢餓|food/i.test(text)) return `你現在有 ${Math.round(hud.food)} 份食物。`;
  if (/血量|體力|health|hp/i.test(text)) return `你現在體力是 ${Math.round(hud.health)} / ${hud.maxHealth || 100}。`;
  if (/謝謝|thank/i.test(text)) return pickOne(CHAT_REPLIES.thanks);
  if (/武器|拿什麼|拿什么|weapon/i.test(text)) return `你現在拿的是 ${hud.weaponName}。`;
  if (/金幣|coin/i.test(text)) return `你有 ${hud.coins} 枚藍色金幣。`;
  if (/寶石|gem/i.test(text)) return `你有 ${hud.gems} 顆紅色寶石。`;
  return pickOne(CHAT_REPLIES.generic);
}

export const COMPANION_ALIASES = {
  Bob: ["bob", "鮑勃", "鮑伯", "波布", "巴布", "寶寶"],
  Tom: ["tom", "湯姆", "湯母", "通姆"],
  Sam: ["sam", "山姆", "三姆", "珊姆"],
  Kat: ["kat", "凱特", "卡特", "凱蒂", "kate"],
  Max: ["max", "麥克斯", "馬克斯", "麥斯"],
  Leo: ["leo", "里奧", "李歐", "雷歐"],
  Ben: ["ben", "賓恩", "班恩"],
  Jack: ["jack", "傑克", "杰克"],
  Eli: ["eli", "艾利", "伊萊"],
  Amy: ["amy", "艾美", "愛咪", "艾咪"],
  Zoe: ["zoe", "柔伊", "佐伊", "卓伊"],
  Mia: ["mia", "米婭", "米亞", "咪亞"],
  Ivy: ["ivy", "艾薇", "愛薇"],
  Gemini: ["gemini", "傑米尼", "吉米尼", "雙子星"],
  Claude: ["claude", "克勞德", "克洛德", "克勞得"],
  Grok: ["grok", "格羅克", "葛羅克", "格洛克"],
  Siri: ["siri", "希瑞", "西瑞", "斯瑞"],
  ChatGPT: ["chatgpt", "chat gpt", "恰特", "查特gpt", "洽特"],
  Kimi: ["kimi", "奇米", "基米", "kimi"],
};

export const VERITY_NAME_RE = /verity|維瑞|維里|維利|薇瑞|威瑞|偉瑞|味瑞|瑞提|維蒂/i;

export function findCompanionByText(text) {
  const lower = text.toLowerCase();
  return COMPANIONS.find((c) => {
    const list = COMPANION_ALIASES[c.name] || [c.name.toLowerCase()];
    return text.includes(c.name) || list.some((a) => lower.includes(a));
  });
}

export function detectCompanionCommand(text) {
  const named = findCompanionByText(text);
  if (!named) return null;
  let kind = null;
  if (/打怪|攻擊|战斗|戰鬥|殺|去打|fight|attack/.test(text)) kind = "fight";
  else if (/採集|采集|收集|撿柴|捡柴|挖礦|挖矿|找柴|找食物|去採|去采|gather|collect/.test(text)) kind = "gather";
  else if (/過來|过来|跟著我|跟着我|回來|回来|follow|come/.test(text)) kind = "follow";
  else if (/撿裝備|捡装备|撿武器|捡武器|去撿|去捡|equip/.test(text)) kind = "equip";
  if (!kind) return null;
  return { name: named.name, kind };
}

export const COMMAND_ACK = {
  fight: ["好的，我馬上去打怪！", "沒問題，交給我！", "看我的！"],
  gather: ["好，我去採集資源！", "沒問題，我去撿一些回來！", "馬上去！"],
  follow: ["好，我過去找你！", "來了來了！", "馬上過去！"],
  equip: ["好，我去找裝備！", "沒問題，我去看看附近有什麼！", "馬上去撿！"],
};

export const VERITY_LOBBY_TIPS = [
  "嗨！我是 Verity！走到前面發光的方塊上按 E，倒數 10 秒就會傳送到森林喔！",
  "出發前可以去職業店看看，現在多了「法師」和「工程師」兩個新職業喔！",
  "大廳那個紅色的方塊是 PVP 競技場！踏上去按拾取，所有人會穿上鑽石裝、拿到全部武器對打，打贏全部 NPC 有 10 枚藍色金幣！",
  "你可以打開聊天室點一下「✨ Google Gemini API」按鈕一鍵切換，也可以直接問我攻略跟數學題！",
];

export const VERITY_FOREST_TIPS = [
  "白天要趕快撿柴薪、採莓果，走到旁邊按 E 就能收集！",
  "天黑之前記得去營火旁邊按 E 加柴薪，火太小狼群就會靠近喔！",
  "⚠️ 記住喔：每過 3 天，晚上就會有怪物版的 Verity 跑來吃你；每第 5 夜還會出現冰霜巨像 Boss！",
  "西南方出現了發光的「神秘水晶林」，靠近水晶祭壇按 E 可以補滿心神與口渴，還能拿到水晶裝備喔！",
  "口渴了就去池塘邊按 E 喝水，口渴條歸零會扣血！",
  "工作台新增了「冰霜法杖」、「雷電戰斧」以及「治療圖騰」、「營火燈塔」藍圖！",
  "電腦版按數字鍵 1～9 可以直接秒換武器，按 Esc 可以快速關閉視窗喔！",
  "拿到斧頭或雷電戰斧都可以砍樹，砍 3 下就能拿到 7 根柴薪和 2 顆蘋果！",
  "做一個十字鎬去挖石頭，說不定會挖到洞穴，裡面有寶箱喔！",
  "打到的生肉可以拿去營火旁邊烤，按「全部烤熟」就能一次烤完！",
  "你可以按 G 把我放在地上，要帶著我的時候，走到我旁邊按 E 把我撿起來～",
];

export const VERITY_GUIDE = `遊戲名稱：森林99夜（v99）。目標：活過99個夜晚。白天約55秒、夜晚約35秒。
【操作】電腦：WASD移動、Shift衝刺(耗食物)、空白鍵跳、C蹲下、E互動/撿東西/採集、Q或數字鍵1~9換武器、V切換第三人稱、快速點擊或F=攻擊、G=放下或撿起Verity、Esc關閉介面。手機：左下搖桿移動，右下按鈕操作。
【開始】先在大廳走到發光方塊上按E，倒數10秒後傳送到森林。大廳職業店可用藍色金幣換職業：刺客(加速30%)、醫療師(最大體力130)、戰士(攻擊+30%)、外星人(送高能手槍)、法師(送冰霜法杖+心神緩慢回復+法術強化)、工程師(建築柴薪減半+箭塔陷阱傷害+50%)。每撐過3夜得1枚藍金幣。
【資源】柴薪、食物(莓果叢)、石頭(十字鎬挖)。入夜扣6柴薪和3食物。
【營火】中央按E加5柴薪補30燃料。燃料夠時狼王無法靠近。
【生物群系】中央草地、北方雪地(會失溫，有教堂與附魔台)、東方火山(小木屋與地獄門)、南方沙漠(商人與長毛象競技場)、西方邪教林(洞穴)、西南「神秘水晶林」(發光水晶樹與水晶祭壇，靠近祭壇按E可回復心神與口渴並領取神秘寶物)。
【工作台】武器：木棍5柴、長矛12柴、盾牌14柴、木十字鎬7柴、石十字鎬10石、冰霜法杖18石(遠程冰箭+減速敵人)、雷電戰斧24石(連鎖閃電範圍傷害+可砍樹)。建築：圍牆7柴、尖刺陷阱8柴、箭塔25柴(發射光箭)、治療圖騰12柴(靠近補血補心神驅寒)、營火燈塔15柴(照亮黑夜並減速附近怪物)。
【商人】白天才出現。賣優質斧頭35柴、北極熊頭套28柴、北極熊手套24柴、釣魚竿5柴、大鍋7柴、重錘9柴、翹翅9柴、吸血鐮刀32柴(每次命中回4血)、水晶皇冠30柴(減傷18%+持續回心神)。
【Boss與怪物】每3夜是血月(邪教王+怪物版Verity)；每5夜會出現新Boss「冰霜巨像(Frost Titan)」，有頂部Boss血條，擊敗掉落3顆紅寶石、1枚藍金幣並獲得冰霜戰甲或冰霜法杖！
【PVP】大廳紅色方塊開啟PVP，全員鑽石裝+全武器(含冰霜法杖/雷電戰斧/吸血鐮刀)+翹翅，打贏全部NPC得10枚藍金幣。
【Verity】我是黃色笑臉小夥伴，按G放下、按E撿起，點聊天室「✨ Google Gemini API」按鈕可一鍵切換Gemini模式。`;

const VERITY_FAQ = [
  [/怎麼玩|怎么玩|玩法|新手|教我|how to play/i, "目標是活過 99 個夜晚！白天撿柴薪、採食物、找武器；天黑前去營火加柴薪；晚上用武器打怪。每 3 夜有血月和怪物版 Verity，每 5 夜還有冰霜巨像 Boss 喔！"],
  [/建議|怎麼辦|接下來|現在要做|攻略|tips|help/i, null], // 由動態狀態建議處理
  [/水晶林|神秘|祭壇|mystic|grove|altar/i, "西南方是全新的「神秘水晶林」！那裡有發光的水晶樹和水晶祭壇，靠近祭壇按 E 可以免費補滿心神與口渴，還能發現水晶裝備喔！"],
  [/冰霜巨像|巨像|boss|頭目|frost titan/i, "每第 5 個晚上會出現超強 Boss「冰霜巨像」！牠有頂部專屬血條，攻擊會讓人發冷，但打倒牠會掉 3 顆紅寶石、1 枚藍金幣，還會送冰霜戰甲或冰霜法杖！"],
  [/冰霜法杖|法杖|frost staff/i, "冰霜法杖可以在工作台用 18 顆石頭合成，或選「法師」職業直接拿到！遠程射出冰箭，被擊中的怪物還會被冰凍減速 3 秒喔！"],
  [/雷電戰斧|雷電|戰斧|thunder axe/i, "雷電戰斧在工作台用 24 顆石頭合成！不只傷害高達 7.5 又能砍樹，打中敵人時還會觸發連鎖閃電電擊周圍所有怪物！"],
  [/吸血鐮刀|鐮刀|vampire|scythe/i, "吸血鐮刀可以跟商人花 32 柴薪買到！傷害 6.8，每次打到敵人都會幫你回復 4 點體力，打持久戰超好用！"],
  [/治療圖騰|圖騰|營火燈塔|燈塔|totem|beacon/i, "工作台新增了兩種超強建築！「治療圖騰」(12 柴) 會幫靠近的你和隊友補血、補心神又驅寒；「營火燈塔」(15 柴) 照亮黑夜還會減速附近的怪物！"],
  [/法師|工程師|mage|engineer/i, "大廳職業店新增了兩個職業！「法師」開局直接拿冰霜法杖＋心神緩慢回復；「工程師」蓋建築柴薪通通半價，箭塔跟尖刺陷阱傷害還增加 50%！"],
  [/怪物版|每3天|每三天|三天|吃我|吃玩家/i, "每過 3 天的晚上，怪物版的 Verity 就會跑出來追你！牠跑得快又很痛，要準備好武器、盾牌和裝備，打倒牠會得到 1 顆紅寶石。天亮牠就會跑掉。"],
  [/操作|按鍵|控制|鍵盤|搖桿|快捷鍵/i, "電腦：WASD 移動、Shift 衝刺、空白鍵跳、C 蹲、E 互動、Q 或數字鍵 1~9 換武器、V 換視角、快速點擊或 F 攻擊、G 放下我、Esc 關閉視窗。手機：左下搖桿移動，右下按鈕操作。"],
  [/打怪|怎麼打|怎麼攻擊|殺怪|打不贏|打不過/i, "電腦快速點擊或按 F、手機按攻擊鍵就能攻擊！武器越好越痛，建議做冰霜法杖控場、雷電戰斧打群怪，或蓋箭塔＋治療圖騰配圍牆守家！"],
  [/營火|火堆|燃料/i, "營火在地圖中央。走過去按 E，花 5 柴薪補 30 燃料。燃料條變紅就快燒完了，燃料夠高的時候狼王也靠近不了營火！"],
  [/口渴|喝水|池塘|水桶|打水/i, "口渴條歸零會扣血。到池塘邊或西南方水晶祭壇按 E 都能喝水補滿。池塘旁的鐵桶按 E 可以打一桶水去大鍋煮湯。"],
  [/大鍋|煮湯|熱湯|湯/i, "先去池塘邊鐵桶按 E 打一桶水，走到大鍋按 E 倒進去，再按 E 丟一塊生肉進去，就能煮出 7 碗熱湯！每碗補 57 點飽食度。"],
  [/釣魚/i, "跟商人花 5 柴薪買釣魚竿，裝備好之後走到池塘附近按攻擊鍵就能釣魚喔！"],
  [/工作台|合成|製作|做武器/i, "工作台能合成木棍、長矛、盾牌、木/石十字鎬、冰霜法杖(18石)、雷電戰斧(24石)，也能蓋圍牆、尖刺陷阱、箭塔、治療圖騰和營火燈塔！"],
  [/圍牆|陷阱|箭塔|防禦|蓋/i, "在工作台選圍牆、尖刺陷阱、箭塔、治療圖騰或營火燈塔，選好位置按 E 放置。選工程師職業還能全部半價喔！"],
  [/盾牌|防禦|格擋/i, "拿著盾牌按攻擊鍵會舉起盾牌，短時間內怪物打到你的傷害會被完全擋下來！"],
  [/斧頭|砍樹/i, "優質斧頭和雷電戰斧都能砍樹！砍 3 下樹就會倒，掉 7 根柴薪和 2 顆蘋果。"],
  [/十字鎬|挖礦|挖石頭|石頭|洞穴|寶箱|洞窟/i, "裝備十字鎬對灰色石頭堆按 E 挖石頭，有 95% 機率發現洞穴入口（會出現藍色光柱）。洞穴寶箱會開出整套鑽石裝或黃金裝！"],
  [/肉|烤|肋排|吃/i, "打動物掉生肉，瞄準撿起後到營火旁按「全部烤熟」就能一次烤完。烤肉補 4 食物 2 體力，長毛象肋排補 10 食物 5 體力。"],
  [/長毛象|競技場/i, "長毛象在南方偏東的競技場附近，按 E 就能無限召喚！打倒會掉肋排、毒長矛和毒荊棘胸甲。"],
  [/雪地|失溫|冷|寒/i, "北方雪地待太久會失溫，穿毛皮斗篷、北極熊套裝、冰霜戰甲，或在旁邊蓋一座治療圖騰都可以保暖驅寒！"],
  [/PVP|pvp|紅色方塊|對打/i, "大廳紅色方塊踏上去按 E 開啟 PVP，全員鑽石裝＋全部武器＋翹翅大混戰，打倒全部 NPC 就能贏得 10 枚藍色金幣！"],
  [/煉獄|煉獄長矛|衝刺/i, "煉獄長矛在小木屋裡！按住攻擊或 F 鍵蓄力，放開就能往前衝刺貫穿敵人！"],
  [/重錘|重锤|錘子/i, "重錘跟商人花 9 柴薪買，按一次攻擊飛上天，空中再按一次往下砸，越高傷害越恐怖！"],
  [/翹翅|翘翅|怎麼飛|飛行/i, "跟商人花 9 柴薪買翹翅，跳起來後在空中再按一次跳躍就會展翅飛行！按住跳上升、按住蹲下降。"],
  [/打隊友|隊友生氣|反擊/i, "打到隊友他們會生氣反擊約 25 秒喔，別亂打自己人啦！"],
  [/語音|說話|麥克風/i, "按畫面右上角麥克風按鈕就能用語音聊天，我們還會念出來回答你！"],
  [/商人|買東西|交易/i, "商人白天出現，賣優質斧頭、北極熊頭套/手套、釣魚竿、大鍋、重錘、翹翅，以及新的吸血鐮刀(32柴)和水晶皇冠(30柴)！"],
  [/血月|邪教王/i, "每 3 個夜晚是血月，邪教王和怪物版 Verity 會一起出現，記得蓋好箭塔和治療圖騰！"],
  [/金幣|職業/i, "每撐過 3 夜得 1 枚藍金幣（贏 PVP 得 10 枚），去大廳職業店可換刺客、醫療師、戰士、外星人、法師或工程師！"],
  [/存檔|繼續|進度/i, "遊戲每 20 秒自動存檔在瀏覽器裡，下次按「繼續上次的進度」就能接著玩！"],
  [/死亡|死掉|倒下|隱身|觀看/i, "倒下後可選退出到大廳，或進入隱身觀看模式飛在空中看隊友繼續冒險。"],
  [/放下|撿起|拿起|G鍵|按G/i, "按 G 把我放在地上，走到我旁邊按 E 就能把我撿起來！"],
  [/ai|gemini|api|設定|怎麼變聰明/i, "點聊天室上面的「✨ Google Gemini API」按鈕免輸入就能一鍵切換到 Gemini！有接雲端免費代理或支援瀏覽器內建 Gemini 時會自動連線，否則也會用智慧大腦陪你玩！"],
  [/笑話|講個笑話|joke/i, "有一天狼王跑來營火旁邊，結果踩到尖刺陷阱大喊：「誰把樂高丟在森林裡啦！」哈哈！"],
  [/你是誰|你叫|你是什麼|who are you/i, "我是 Verity，黃色笑臉小夥伴！我會跟著你、給你即時生存建議、算數學，也能接上 AI 跟你聊任何話題！"],
];

function buildLiveAdvice(hud) {
  const tips = [];
  const maxHp = hud.maxHealth || 100;
  if (hud.inLobby) {
    return "我們現在在大廳喔！去前面發光的方塊按 E 就能進森林，或者去右邊職業店換「法師／工程師」，踏上紅色方塊還能打 PVP 賺 10 枚藍金幣！";
  }
  if (hud.health < maxHp * 0.45) {
    tips.push(`你的體力只剩 ${Math.round(hud.health)}，快吃烤肉／長毛象肋排、用吸血鐮刀，或站到治療圖騰旁邊回血！`);
  }
  if (hud.thirst < 35) {
    tips.push(`口渴度只剩 ${Math.round(hud.thirst)}，趕快去池塘或西南方水晶祭壇按 E 喝水！`);
  }
  if (hud.coldWarning) {
    tips.push("你快失溫了！快離開北方雪地，或穿上毛皮斗篷／冰霜戰甲！");
  }
  if (hud.phase === "day" && hud.wood < 10) {
    tips.push(`柴薪目前只有 ${hud.wood}，天黑要扣 6 根，快趁白天多撿柴或拿斧頭砍樹！`);
  }
  if (hud.bossName) {
    tips.push(`小心！Boss「${hud.bossName}」就在附近，用冰霜法杖減速牠或躲在箭塔旁邊打會安全很多！`);
  }
  if (hud.night % 5 === 0) {
    tips.push(`第 ${hud.night} 夜會有「冰霜巨像 Boss」登場，記得準備好最強武器和盾牌！`);
  } else if (hud.night % 3 === 0) {
    tips.push(`第 ${hud.night} 夜是血月＋怪物版 Verity 之夜，守在營火和防禦塔旁邊最安全！`);
  }
  if (tips.length > 0) return tips.slice(0, 2).join(" ");
  return `目前是第 ${hud.night} 夜的${hud.phase === "day" ? "白天" : "黑夜"}，狀態很棒！可以去西南方「神秘水晶林」逛逛，或收集石頭到工作台做冰霜法杖與雷電戰斧喔！`;
}

export function getVerityLocalReply(text, hud, cfg) {
  const math = tryMath(text);
  if (math !== null) return `算出來囉！答案是 ${math} 喔～`;

  if (/建議|怎麼辦|接下來|現在要做|攻略|狀態|tips|advice|help/i.test(text)) {
    return buildLiveAdvice(hud);
  }

  for (const [re, answer] of VERITY_FAQ) {
    if (answer && re.test(text)) return answer;
  }

  const r = getCompanionReply("Verity", text, hud);
  if (!CHAT_REPLIES.generic.includes(r) && !CHAT_REPLIES.forestHint.includes(r)) return r;

  if (/喜歡|愛你|可愛|棒|厲害|good|nice|love/i.test(text)) {
    return "嘿嘿，謝謝你！有你這個最強夥伴在一起，99 個夜晚一定沒問題！";
  }
  if (/無聊|累|怕|可怕|恐怖/.test(text)) {
    return "別怕別怕，我一直都在你旁邊！去蓋一座治療圖騰和營火燈塔，整個營地就會亮晶晶又安全喔！";
  }

  const activeCfg = cfg || loadVerityConfig();
  if (activeCfg && activeCfg.provider === "gemini") {
    const hasBackend = Boolean(getEffectiveGeminiProxyUrl(activeCfg) || (activeCfg.apiKey && activeCfg.apiKey.trim()));
    if (hasBackend) {
      return "剛剛連線 Gemini API 失敗了（請確認 Proxy 網址、API Key 是否正確或稍後再試），你也可以先問我遊戲攻略、現在要做什麼或數學題喔！";
    }
    return "這個問題本地大腦不太確定耶！你已開啟 Gemini 模式，但公開網頁尚未綁定雲端代理網址或個人 Gemini API Key，點聊天室右上角 ⚙️ →「進階設定」貼上後就能連上真正的 Gemini 囉！";
  }

  return "這個問題我的本地小腦袋不太確定耶……你可以點上方「✨ Google Gemini API」按鈕切換模式，或問我「現在要做什麼」、武器攻略、新 Boss 或數學題喔！";
}

function buildVeritySystemPrompt(hud) {
  const maxHp = hud.maxHealth || 100;
  const state = `目前遊戲狀態：第${hud.night}夜，${hud.phase === "day" ? "白天" : "晚上"}，所在區域：${hud.biomeLabel || "森林"}；體力${Math.round(hud.health)}/${maxHp}、心神${Math.round(hud.sanity)}、口渴${Math.round(hud.thirst)}；柴薪${hud.wood}、食物${Math.round(hud.food)}、石頭${hud.stone}、生肉${hud.meat}、寶石${hud.gems}、金幣${hud.coins}；手上拿著${hud.weaponName}。`;
  return `你是 Verity，一個黃色方塊笑臉、個性溫暖又有點調皮的遊戲小夥伴，會一直跟著玩家。請一律用繁體中文、口語又親切的語氣回答，每次最多 3 句話。
回答要正確：你可以回答任何問題（遊戲、數學、科學、生活常識都行）。不確定的事情就老實說不太確定，不要亂編。遇到不適合小朋友的話題，就溫柔地轉移話題。
如果問題跟這個遊戲有關，請嚴格依照下面的遊戲資料回答，不要編造資料裡沒有的內容。
${VERITY_GUIDE}
${state}`;
}

async function callGeminiAPI(cfg, system, history, text, signal) {
  const model = (cfg.model || "gemini-2.5-flash").trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey.trim())}`;
  const contents = [
    ...history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text }] },
  ];
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      generationConfig: { maxOutputTokens: 320, temperature: 0.7 },
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const out = parts.map((p) => p.text || "").join("").trim();
  return out || null;
}

async function callOpenAICompatibleAPI(cfg, system, history, text, signal) {
  const base = (cfg.baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = (cfg.model || "gpt-4o-mini").trim();
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey.trim()}`,
    },
    signal,
    body: JSON.stringify({
      model,
      max_tokens: 320,
      temperature: 0.7,
      messages: [
        { role: "system", content: system },
        ...history,
        { role: "user", content: text },
      ],
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const out = data?.choices?.[0]?.message?.content?.trim();
  return out || null;
}

export function getEffectiveGeminiProxyUrl(cfg = {}) {
  const winProxy = typeof window !== "undefined" && window.__VERITY_GEMINI_PROXY__ ? String(window.__VERITY_GEMINI_PROXY__) : "";
  return (cfg.proxyUrl || winProxy || DEFAULT_GEMINI_PROXY_URL || "").trim();
}

export function detectGeminiBackendStatus(cfg = {}) {
  if (getEffectiveGeminiProxyUrl(cfg)) return "proxy";
  if (cfg.apiKey && cfg.apiKey.trim()) return "key";
  return "fallback";
}

export async function checkBrowserBuiltInGeminiReady() {
  const api =
    typeof globalThis !== "undefined" &&
    (globalThis.LanguageModel || (globalThis.ai && globalThis.ai.languageModel));
  if (!api || typeof api.create !== "function") return false;
  try {
    if (typeof api.availability === "function") {
      const avail = await api.availability();
      return avail === "available" || avail === "readily";
    }
    if (typeof api.capabilities === "function") {
      const cap = await api.capabilities();
      return Boolean(cap && (cap.available === "readily" || cap.available === "available"));
    }
    return false;
  } catch {
    return false;
  }
}

async function callGeminiProxyAPI(proxyUrl, cfg, system, history, text, signal) {
  const url = proxyUrl.replace(/\/+$/, "");
  const model = (cfg.model || "gemini-2.5-flash").trim();
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      model,
      system,
      history: history.slice(-8),
      text,
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (typeof data?.reply === "string" && data.reply.trim()) {
    return data.reply.trim();
  }
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const out = parts.map((p) => p.text || "").join("").trim();
  return out || null;
}

async function callBrowserBuiltInGemini(system, history, text) {
  const api =
    typeof globalThis !== "undefined" &&
    (globalThis.LanguageModel || (globalThis.ai && globalThis.ai.languageModel));
  if (!api || typeof api.create !== "function") return null;

  let session = null;
  try {
    const ready = await checkBrowserBuiltInGeminiReady();
    if (!ready) return null;
    session = await api.create({ systemPrompt: system });
    const recent = history
      .slice(-6)
      .map((m) => `${m.role === "assistant" ? "Verity" : "玩家"}: ${m.content}`)
      .join("\n");
    const promptText = recent ? `${recent}\n玩家: ${text}` : text;
    const out = await session.prompt(promptText);
    return typeof out === "string" && out.trim() ? out.trim() : null;
  } catch {
    return null;
  } finally {
    try {
      if (session && typeof session.destroy === "function") session.destroy();
    } catch {
      /* ignore */
    }
  }
}

export async function askVerityAI(text, hud, history, overrideConfig) {
  const cfg = overrideConfig || loadVerityConfig();
  const system = buildVeritySystemPrompt(hud);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 14000);
  try {
    if (cfg.provider === "gemini") {
      const proxyUrl = getEffectiveGeminiProxyUrl(cfg);
      if (proxyUrl) {
        const proxyReply = await callGeminiProxyAPI(proxyUrl, cfg, system, history, text, ctrl.signal);
        if (proxyReply) return proxyReply;
      }
      if (cfg.apiKey && cfg.apiKey.trim()) {
        const directReply = await callGeminiAPI(cfg, system, history, text, ctrl.signal);
        if (directReply) return directReply;
      }
      const builtInReply = await callBrowserBuiltInGemini(system, history, text);
      if (builtInReply) return builtInReply;
      return null;
    }
    if (cfg.provider === "openai" && cfg.apiKey && cfg.apiKey.trim()) {
      return await callOpenAICompatibleAPI(cfg, system, history, text, ctrl.signal);
    }
    // 僅在 Claude Artifact 原生代理環境中才嘗試呼叫 Anthropic 代理端點
    if (typeof window !== "undefined" && window.storage && cfg.provider === "claude") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 320,
          system,
          messages: [...history, { role: "user", content: text }],
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const out = (data.content || []).map((b) => (b.type === "text" ? b.text : "")).join("").trim();
      return out || null;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
