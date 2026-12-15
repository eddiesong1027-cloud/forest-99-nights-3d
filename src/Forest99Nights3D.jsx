import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Heart, Brain, TreePine, Apple, Moon, Sun, Skull, Sword, Drumstick, Shield, Backpack, Droplet } from "lucide-react";

/* ---------------- 常數 ---------------- */

const TOTAL_NIGHTS = 99;
const SAVE_KEY = "forest99-save-v1";

async function storageGet(key) {
  if (typeof window !== "undefined" && window.storage && typeof window.storage.get === "function") {
    const res = await window.storage.get(key, false);
    return res ? res.value : null;
  }
  try {
    return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

async function storageSet(key, value) {
  if (typeof window !== "undefined" && window.storage && typeof window.storage.set === "function") {
    await window.storage.set(key, value, false);
    return;
  }
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
  } catch {
    /* ignore quota/private-mode errors */
  }
}

async function storageDelete(key) {
  if (typeof window !== "undefined" && window.storage && typeof window.storage.delete === "function") {
    await window.storage.delete(key, false);
    return;
  }
  try {
    if (typeof localStorage !== "undefined") localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}
const DAY_SECONDS = 55;
const NIGHT_SECONDS = 35;
const BOUNDARY_R = 85;
const CLEARING_R = 6;
const CLEARING_BIOME_R = 55; // 中間草地生物群系的半徑，佔地圖大部分面積，其他群系只在外圍一圈
const MOVE_SPEED = 6.5;
const SPRINT_MULT = 1.7;
const SPRINT_FOOD_COST = 6; // 每秒消耗的食物
const CROUCH_SPEED_MULT = 0.5;
const STAND_EYE_Y = 1.65;
const CROUCH_EYE_Y = 1.15;
const JUMP_VELOCITY = 6.5;
const GRAVITY = 18;
const INTERACT_RANGE = 3.3;
const NIGHT_WOOD_COST = 6;
const FUEL_DRAIN_RATE = 100 / 80; // 約 80 秒燒完一整條燃料
const FIRE_SAFE_RADIUS = 9; // 燃料足夠時，狼王無法靠近的安全範圍
const SMASH_LAUNCH_V = 17; // 重錘把玩家彈上天的初速（約彈到 8 格高）
const SMASH_PER_UNIT = 4; // 重錘：每高 1 格，砸下去多 4 點傷害
const FLY_SPEED = 6; // 隱身觀看模式：按跳飛起來、按蹲降下來的速度
const THIRST_DRAIN_RATE = 100 / 150; // 約 150 秒口渴度會見底，需要去池塘喝水
const COLD_GRACE = 12; // 在雪地待超過這麼多秒，警示條才會出現
const COLD_DANGER = 15; // 警示條出現後，再撐這麼多秒沒離開雪地就會開始失溫扣血
const NIGHT_FOOD_COST = 3;
const TREE_COUNT = 160;
const NODE_COUNT_EACH = 11;
const RESPAWN_SECONDS = 24;
const JOY_RADIUS = 46;

const WEAPONS = {
  fists: { key: "fists", name: "徒手", nameEn: "Fists", dmg: 1, range: 2.2 },
  stick: { key: "stick", name: "木棍", nameEn: "Stick", dmg: 2, range: 3 },
  spear: { key: "spear", name: "長矛", nameEn: "Spear", dmg: 3.2, range: 3.7 },
  torch: { key: "torch", name: "火把", nameEn: "Torch", dmg: 2.2, range: 3, repel: true },
  diamondsword: { key: "diamondsword", name: "鑽石劍", nameEn: "Diamond Sword", dmg: 6, range: 4.2 },
  energygun: { key: "energygun", name: "高能槍", nameEn: "Energy Gun", dmg: 4.5, range: 22, gun: true },
  goodaxe: { key: "goodaxe", name: "優質斧頭", nameEn: "Fine Axe", dmg: 4.2, range: 3.6, axe: true },
  mace: { key: "mace", name: "狼牙棒", nameEn: "Mace", dmg: 99, range: 3.5 },
  poisonspear: { key: "poisonspear", name: "毒長矛", nameEn: "Poison Spear", dmg: 3.5, range: 3.8, poison: true },
  alienpistol: { key: "alienpistol", name: "外星高能手槍", nameEn: "Alien Blaster", dmg: 4.5, range: 20, gun: true },
  shield: { key: "shield", name: "盾牌", nameEn: "Shield", dmg: 0, range: 0, block: true },
  soup: { key: "soup", name: "熱湯", nameEn: "Hot Soup", dmg: 0, range: 0, drink: true },
  meat: { key: "meat", name: "生肉", nameEn: "Raw Meat", dmg: 0, range: 0, throwable: true },
  roastedmeat: { key: "roastedmeat", name: "烤肉", nameEn: "Roasted Meat", dmg: 0, range: 0, eat: true },
  ribs: { key: "ribs", name: "長毛象肋排", nameEn: "Mammoth Ribs", dmg: 0, range: 0, eatRibs: true },
  fishingrod: { key: "fishingrod", name: "釣魚竿", nameEn: "Fishing Rod", dmg: 0, range: 0, fish: true },
  woodpickaxe: { key: "woodpickaxe", name: "木製十字鎬", nameEn: "Wooden Pickaxe", dmg: 1.5, range: 3, mine: true },
  stonepickaxe: { key: "stonepickaxe", name: "石製十字鎬", nameEn: "Stone Pickaxe", dmg: 2.5, range: 3.2, mine: true },
  infernospear: { key: "infernospear", name: "煉獄長矛", nameEn: "Inferno Spear", dmg: 7, range: 4.2, dash: true },
  heavymace: { key: "heavymace", name: "重錘", nameEn: "Heavy Mace", dmg: 8, range: 3.6, smash: true },
  goldsword: { key: "goldsword", name: "黃金劍", nameEn: "Gold Sword", dmg: 5.2, range: 4 },
};

const ARMOR_SLOTS = ["helmet", "chest", "legs", "hands", "warmth"];
const SLOT_LABELS = { helmet: "頭盔", chest: "胸甲", legs: "護腿", hands: "手套", warmth: "保暖" };
const SLOT_LABELS_EN = { helmet: "Helmet", chest: "Chest", legs: "Legs", hands: "Hands", warmth: "Warmth" };

const ARMORS = {
  diamondhelmet: { key: "diamondhelmet", slot: "helmet", name: "鑽石頭盔", nameEn: "Diamond Helmet", reduce: 0.12 },
  diamondchest: { key: "diamondchest", slot: "chest", name: "鑽石胸甲", nameEn: "Diamond Chestplate", reduce: 0.22 },
  diamondlegs: { key: "diamondlegs", slot: "legs", name: "鑽石護腿", nameEn: "Diamond Leggings", reduce: 0.16 },
  furcloak: { key: "furcloak", slot: "warmth", name: "毛皮斗篷", nameEn: "Fur Cloak", reduce: 0.05, warmth: 0.6 },
  polarhat: { key: "polarhat", slot: "helmet", name: "北極熊頭套", nameEn: "Polar Bear Hat", reduce: 0.08, warmth: 0.3 },
  polargloves: { key: "polargloves", slot: "hands", name: "北極熊手套", nameEn: "Polar Bear Gloves", reduce: 0.05, warmth: 0.35 },
  thornchest: { key: "thornchest", slot: "chest", name: "荊棘胸甲", nameEn: "Thorn Chestplate", reduce: 0.18 },
  hellhelmet: { key: "hellhelmet", slot: "helmet", name: "地獄頭盔", nameEn: "Hell Helmet", reduce: 0.15 },
  advthornchest: { key: "advthornchest", slot: "chest", name: "進階荊棘胸甲", nameEn: "Advanced Thorn Chestplate", reduce: 0.3 },
  infernohelmet: { key: "infernohelmet", slot: "helmet", name: "煉獄頭盔", nameEn: "Inferno Helmet", reduce: 0.22 },
  poisonthorn: { key: "poisonthorn", slot: "chest", name: "毒荊棘胸甲", nameEn: "Poison Thorn Chestplate", reduce: 0.2 },
  goldhelmet: { key: "goldhelmet", slot: "helmet", name: "黃金頭盔", nameEn: "Gold Helmet", reduce: 0.1 },
  goldchest: { key: "goldchest", slot: "chest", name: "黃金胸甲", nameEn: "Gold Chestplate", reduce: 0.18 },
  goldlegs: { key: "goldlegs", slot: "legs", name: "黃金護腿", nameEn: "Gold Leggings", reduce: 0.13 },
};

const SHOP_ITEMS = [
  { kind: "weapon", type: "goodaxe", name: "優質斧頭", nameEn: "Fine Axe", cost: 35 },
  { kind: "armor", type: "polarhat", name: "北極熊頭套", nameEn: "Polar Bear Hat", cost: 28 },
  { kind: "armor", type: "polargloves", name: "北極熊手套", nameEn: "Polar Bear Gloves", cost: 24 },
  { kind: "weapon", type: "fishingrod", name: "釣魚竿", nameEn: "Fishing Rod", cost: 5 },
  { kind: "blueprint", type: "cauldron", name: "大鍋", nameEn: "Cauldron", cost: 7 },
  { kind: "weapon", type: "heavymace", name: "重錘", nameEn: "Heavy Mace", cost: 9 },
  { kind: "gear", type: "elytra", name: "翹翅", nameEn: "Elytra", cost: 9 },
];

const CRAFT_WEAPONS = [
  { type: "stick", name: "木棍", nameEn: "Stick", cost: 5 },
  { type: "spear", name: "長矛", nameEn: "Spear", cost: 12 },
  { type: "shield", name: "盾牌", nameEn: "Shield", cost: 14 },
  { type: "woodpickaxe", name: "木製十字鎬", nameEn: "Wooden Pickaxe", cost: 7 },
  { type: "stonepickaxe", name: "石製十字鎬", nameEn: "Stone Pickaxe", cost: 10, costType: "stone" },
];

const BLUEPRINTS = [
  { type: "wall", name: "圍牆", nameEn: "Wall", cost: 7, desc: "擋開靠近的怪物", descEn: "Blocks monsters from getting close" },
  { type: "spike", name: "尖刺陷阱", nameEn: "Spike Trap", cost: 8, desc: "怪物靠近會持續受傷", descEn: "Damages monsters that walk over it" },
  { type: "tower", name: "箭塔", nameEn: "Arrow Tower", cost: 25, desc: "自動攻擊附近的怪物", descEn: "Auto-attacks nearby monsters" },
  { type: "cauldron", name: "大鍋", nameEn: "Cauldron", cost: 7, desc: "倒水加肉可以煮出熱湯", descEn: "Pour in water and meat to cook soup" },
];

const HUT_POS = { x: 70, z: -15 };
const MERCHANT_POS = { x: -8, z: 60 };
const WORKBENCH_POS = { x: 6, z: 12 };
const CHURCH_POS = { x: 0, z: -68 };
const POND_POS = { x: -30, z: 20 };
const GEM_WEAPON_COST = 3;
const GEM_ARMOR_COST = 2;

const HELL_PORTAL_POS = { x: 75, z: 0 };
const HELL_ZONE = { x: 400, z: 400, radius: 55 };
const HELL_CASTLE_POS = { x: HELL_ZONE.x + 20, z: HELL_ZONE.z - 15 };
const HELL_RETURN_PORTAL_POS = { x: HELL_ZONE.x, z: HELL_ZONE.z };
const MAIN_RETURN_POS = { x: 0, z: 16 };

const COLOSSEUM_POS = { x: 24, z: 66 };
const CAVE_POS = { x: -70, z: -50 };
const CAVE_ZONE = { x: 500, z: -500, radius: 26 };
const CAVE_RETURN_PORTAL_POS = { x: CAVE_ZONE.x, z: CAVE_ZONE.z };
const CAVE_EXIT_POS = { x: CAVE_POS.x, z: CAVE_POS.z + 4 };
const ARENA_ZONE = { x: -520, z: 520, radius: 68 }; // PVP 大競技場
const PVP_NPC_HP = 600; // PVP 裡 NPC 的生命值（非常高，一般怪物只有幾十點）
const PVP_PLAYER_MAXHP = 400;
const PVP_PLAYER_REGEN = 2; // PVP 中玩家每秒回復的血量
const PVP_WIN_COINS = 10;
const PVP_WEAPON_KEYS = Object.keys(WEAPONS).filter((k) => !["soup", "meat", "roastedmeat", "ribs", "fishingrod"].includes(k));
const COMPANION_WORN_POS = {
  helmet: [0, 1.73, 0, 0.95],
  chest: [0, 1.15, 0, 0.9],
  warmth: [0, 1.2, -0.16, 0.95],
  legs: [0, 0.65, 0, 0.85],
  hands: [0.3, 0.75, 0.06, 0.55],
};

const BLOOD_MOON_INTERVAL = 3;
const COIN_INTERVAL = 3;

const LOBBY_POS = { x: -600, z: -600 };
const LOBBY_BLOCKS = [
  { x: LOBBY_POS.x - 2.4, z: LOBBY_POS.z - 6 },
  { x: LOBBY_POS.x, z: LOBBY_POS.z - 6 },
  { x: LOBBY_POS.x + 2.4, z: LOBBY_POS.z - 6 },
];
const CAREER_SHOP_POS = { x: LOBBY_POS.x + 6, z: LOBBY_POS.z };
const FOREST_SPAWN = { x: 0, z: 20 };
const COUNTDOWN_SECONDS = 10;

const CLASSES = [
  { key: "assassin", name: "刺客", nameEn: "Assassin", desc: "移動速度提升", descEn: "Increased movement speed", cost: 1 },
  { key: "healer", name: "醫療師", nameEn: "Healer", desc: "最大體力提升", descEn: "Increased max health", cost: 1 },
  { key: "warrior", name: "戰士", nameEn: "Warrior", desc: "攻擊力提升", descEn: "Increased attack power", cost: 1 },
  { key: "alien", name: "外星人", nameEn: "Alien", desc: "獲得高能手槍（攻擊力 4.5）", descEn: "Get an Alien Blaster (4.5 dmg)", cost: 1 },
];

const COMPANIONS = [
  { key: "bob", name: "Bob", color: 0x3a6ea8 },
  { key: "tom", name: "Tom", color: 0xa8562a },
  { key: "sam", name: "Sam", color: 0x4a9a52 },
  { key: "kat", name: "Kat", color: 0xc9a0e8 },
  { key: "max", name: "Max", color: 0xe0b030 },
  { key: "leo", name: "Leo", color: 0xd85a3a },
  { key: "ben", name: "Ben", color: 0x2f8f8a },
  { key: "jack", name: "Jack", color: 0x7a5aa8 },
  { key: "eli", name: "Eli", color: 0x6f7f3a },
  { key: "amy", name: "Amy", color: 0xe88aa8 },
  { key: "zoe", name: "Zoe", color: 0x3ab0e0 },
  { key: "mia", name: "Mia", color: 0xf0a060 },
  { key: "ivy", name: "Ivy", color: 0x9ad06a },
  { key: "gemini", name: "Gemini", color: 0x4285f4 },
  { key: "claude", name: "Claude", color: 0xd97757 },
  { key: "grok", name: "Grok", color: 0x555a66 },
  { key: "siri", name: "Siri", color: 0xb06af0 },
  { key: "chatgpt", name: "ChatGPT", color: 0x10a37f },
  { key: "kimi", name: "Kimi", color: 0xe8ecf4 },
];

const CHAT_REPLIES = {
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
    "森林很大，慢慢探索吧。",
    "嗯嗯，我在旁邊陪你。",
  ],
};

const BANTER_LINES = [
  "今天晚上感覺會很冷欸。",
  "我們要不要去河邊看看？",
  "森林深處感覺怪怪的，小心一點。",
  "我肚子有點餓了……",
  "這裡的風景其實還不錯耶。",
  "我們應該多囤一點柴薪。",
  "晚上出來的怪物好可怕喔。",
  "今天狀態不錯，感覺可以打倒不少怪物！",
  "職業店那邊好像可以換新的能力喔。",
  "欸，工作台在哪裡你記得嗎？",
  "剛剛那隻狼差點嚇到我。",
  "我們一起去打獵吧！",
  "覺得這片森林越走越大了。",
  "晚一點要不要去教堂看看？",
];

const COMPLIMENT_LINES = [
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

function pickOne(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function tryMath(text) {
  const cleaned = text.replace(/x/gi, "*").replace(/[^0-9+\-*/(). ]/g, "");
  if (!cleaned.trim()) return null;
  if (!/[0-9]/.test(cleaned) || !/[+\-*/]/.test(cleaned)) return null;
  try {
    const result = Function('"use strict"; return (' + cleaned + ")")();
    if (typeof result === "number" && isFinite(result)) {
      return Math.round(result * 1000) / 1000;
    }
  } catch (err) {
    /* 不是有效算式，忽略 */
  }
  return null;
}

function getCompanionReply(name, text, hud) {
  const math = tryMath(text);
  if (math !== null) return `答案是 ${math} 喔！`;
  if (/你好|嗨|hi|hello/i.test(text)) return pickOne(CHAT_REPLIES.greeting);
  if (/你叫|你是誰|who are you/i.test(text)) return `我是 ${name}！`;
  if (/森林|forest|方塊|怎麼玩|怎么玩/.test(text)) return pickOne(CHAT_REPLIES.forestHint);
  if (/第幾夜|現在.*夜|目前.*夜|which night/i.test(text)) return `現在是第 ${hud.night} 夜。`;
  if (/柴|木頭|wood/i.test(text)) return `你現在有 ${hud.wood} 份柴薪。`;
  if (/食物|飢餓|food/i.test(text)) return `你現在有 ${hud.food} 份食物。`;
  if (/血量|體力|health|hp/i.test(text)) return `你現在體力是 ${Math.round(hud.health)}。`;
  if (/謝謝|thank/i.test(text)) return pickOne(CHAT_REPLIES.thanks);
  if (/武器|拿什麼|拿什么|weapon/i.test(text)) return `你現在拿的是 ${hud.weaponName}。`;
  if (/金幣|coin/i.test(text)) return `你有 ${hud.coins} 枚藍色金幣。`;
  if (/寶石|gem/i.test(text)) return `你有 ${hud.gems} 顆紅色寶石。`;
  return pickOne(CHAT_REPLIES.generic);
}

const COMPANION_ALIASES = {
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
const VERITY_NAME_RE = /verity|維瑞|維里|維利|薇瑞|威瑞|偉瑞|味瑞|瑞提|維蒂/i;
function findCompanionByText(text) {
  const lower = text.toLowerCase();
  return COMPANIONS.find((c) => {
    const list = COMPANION_ALIASES[c.name] || [c.name.toLowerCase()];
    return text.includes(c.name) || list.some((a) => lower.includes(a));
  });
}

function detectCompanionCommand(text) {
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

const COMMAND_ACK = {
  fight: ["好的，我馬上去打怪！", "沒問題，交給我！", "看我的！"],
  gather: ["好，我去採集資源！", "沒問題，我去撿一些回來！", "馬上去！"],
  follow: ["好，我過去找你！", "來了來了！", "馬上過去！"],
  equip: ["好，我去找裝備！", "沒問題，我去看看附近有什麼！", "馬上去撿！"],
};


/* ===== Verity（黃色笑臉小夥伴）：教玩家怎麼玩、回答問題 ===== */
const VERITY_LOBBY_TIPS = [
  "嗨！我是 Verity！走到前面發光的方塊上按 E，倒數 10 秒就會傳送到森林喔！",
  "出發前可以去職業店看看，有藍色金幣就能換職業！",
  "大廳那個紅色的方塊是 PVP 競技場！踏上去按拾取，所有人會穿上鑽石裝、拿到全部武器對打，打贏全部 NPC 有 10 枚藍色金幣！",
  "你可以打開聊天室，按「問 Verity」問我任何問題，我都會回答你！",
];
const VERITY_FOREST_TIPS = [
  "白天要趕快撿柴薪、採莓果，走到旁邊按 E 就能收集！",
  "天黑之前記得去營火旁邊按 E 加柴薪，火太小狼群就會靠近喔！",
  "⚠️ 記住喔：每過 3 天，晚上就會有怪物版的 Verity 跑來吃你！要準備好武器和盾牌！",
  "口渴了就去池塘邊按 E 喝水，口渴條歸零會扣血！",
  "去工作台用柴薪合成武器和盾牌，拿著盾牌按攻擊就能防禦！",
  "拿到斧頭可以砍樹，砍 3 下就能拿到 7 根柴薪和 2 顆蘋果！",
  "做一個十字鎬去挖石頭，說不定會挖到洞穴，裡面有寶箱喔！",
  "打到的生肉可以拿去營火旁邊烤，按「全部烤熟」就能一次烤完！",
  "雪地待太久會失溫，看到藍色的警示條就要快點離開！",
  "你可以按 G 把我放在地上，要帶著我的時候，走到我旁邊按 E 把我撿起來～",
  "⚠️ 別忘了：每 3 天的晚上，怪物版的 Verity 會來吃你，要打倒牠或是躲開喔！",
];

const VERITY_GUIDE = `遊戲名稱：森林99夜。目標：活過99個夜晚。白天約55秒、夜晚約35秒。
【操作】電腦：WASD移動、Shift衝刺(會消耗食物)、空白鍵跳、C蹲下、E互動/撿東西/採集、Q換武器、V切換第三人稱、快速點擊=攻擊、G=放下或撿起Verity。手機：左下搖桿移動，右下按鈕操作。
【開始】先在大廳走到發光方塊上按E，倒數10秒後傳送到森林。大廳有職業店，用藍色金幣換職業(刺客加速、醫療師加血量、戰士加攻擊、外星人給高能手槍)。每撐過3個夜晚會得到1枚藍色金幣。
【資源】柴薪、食物(莓果叢)、石頭(要裝備十字鎬才能挖)。每個夜晚開始時要用掉6柴薪和3食物，不夠的話營火會變暗、人會餓，會持續扣體力和心神。
【營火】在地圖中央，按E加5柴薪可增加30燃料，燃料條綠色變紅色代表快燒完。燃料夠高時狼王靠近不了營火。
【口渴】口渴條會慢慢下降，歸零會扣血。到池塘邊按E喝水就會補滿。池塘旁邊有鐵桶，按E打一桶水。
【工作台】合成：木棍5柴、長矛12柴、盾牌14柴、木十字鎬7柴、石十字鎬10石頭。蓋防禦：圍牆7柴、尖刺陷阱8柴、箭塔25柴。蓋好後生物都不能穿過。
【商人】白天才會出現。賣優質斧頭35柴、北極熊頭套28柴、北極熊手套24柴、釣魚竿5柴、大鍋7柴。
【斧頭】可以砍樹，砍3下掉7柴薪和2顆蘋果。
【盾牌】拿著盾牌按攻擊就會防禦，擋住怪物攻擊。
【挖礦】裝備十字鎬對著灰色石頭堆按E挖石頭，每次挖有95%機率發現洞穴入口，會出現藍色光柱。洞穴裡有骷髏、殭屍和一個寶箱，寶箱會開出一整套鑽石裝備加鑽石劍，或一整套黃金裝備加黃金劍，只能開一次。
【煮湯】在池塘鐵桶打水，走到大鍋按E倒水，再按E丟一塊生肉進去，煮出7碗熱湯。每碗熱湯補57點飽食度，點HUD上的熱湯標籤就能喝。釣魚竿在池塘附近按攻擊可以釣魚。
【肉】打動物會掉生肉，用橘色十字準心瞄準按拾取鍵把肉拿起來，再按一次收進物品欄。在營火旁邊可以烤肉或按「全部烤熟」。烤肉補4食物2體力。長毛象掉的肋排補10食物5體力。
【怪物】晚上有狼、邪教徒、狼王、北極熊等。每3個夜晚是血月，邪教王會出現。長毛象可以在競技場(南方偏東)附近按E無限召喚，打倒會掉肋排、毒長矛和毒荊棘胸甲。
【雪地】北方是雪地，待太久會失溫，物品欄上方出現藍色警示條，白線到最左邊就會扣血，穿保暖裝備可以減少傷害。
【存檔】每20秒自動存檔，標題畫面可以按「繼續上次的進度」。死亡後可以選退出到大廳，或隱身觀看模式(按跳飛起來、按蹲降下來)。
【重錘】跟商人花9柴薪買。拿著重錘按一次攻擊會被彈到空中，在空中再按一次攻擊就會往下砸，砸下去的地方越高傷害越大(每高1格多4點傷害)。
【翹翅】跟商人花9柴薪買。跳起來之後在空中再按一次跳躍就會展開翹翅飛起來，按住跳躍上升、按住蹲下下降，飛行時移動也更快，而且飛在空中的時候不會被攻擊到(但餓、渴、失溫還是會扣血)，落到地面就會收起來。
【煉獄長矛】在小木屋裡跟鑽石裝備、鑽石劍、高能槍放在一起。拿著它按攻擊會往前衝刺並刺向敵人，按住攻擊蓄力後再放開，會衝得更遠、傷害也更高(電腦也可以用F鍵)。
【PVP】大廳裡有一個紅色的方塊，踏上去按拾取(E)就會開啟PVP：所有NPC和玩家都會穿上全套鑽石裝、拿到所有武器和翹翅，被傳送到很大的競技場。NPC的生命值非常高，而且會使用煉獄長矛突刺、重錘重擊、翹翅俯衝。打倒全部NPC會回到大廳並得到10枚藍色金幣；你被打倒也只是回到大廳，沒有損失，PVP結束後你原本的裝備會還給你。
【打隊友】如果打到隊友(一共19位：Bob、Tom、Sam、Kat、Max、Leo、Ben、Jack、Eli、Amy、Zoe、Mia、Ivy、Gemini、Claude、Grok、Siri、ChatGPT、Kimi)，他們會生氣，追著你反擊約25秒，也可能被你打死，所以不要亂打朋友喔。
【語音】畫面右上角的麥克風按鈕可以用說話的方式跟隊友和Verity聊天，他們會用聲音回答你(要瀏覽器支援語音，並允許使用麥克風)。
【怪物版Verity】每3天的晚上，怪物版的Verity會出現來吃玩家，牠很快又很痛，要準備好武器、盾牌和裝備去打倒牠(打倒會得到1顆紅寶石)。天亮牠就會跑掉。
【Verity】Verity是黃色方塊笑臉的好朋友，會一直跟著玩家，教玩家怎麼玩。玩家按G可以把他放在地上，走到他旁邊按E可以撿起來。`;

const VERITY_FAQ = [
  [/怎麼玩|怎么玩|玩法|新手|教我|how to play/i, "目標是活過 99 個夜晚！白天撿柴薪、採食物、找武器；天黑前去營火加柴薪；晚上用武器打怪。還有每 3 天會有怪物版的我來吃你，要小心喔！"],
  [/怪物版|每3天|每三天|三天|吃我|吃玩家/i, "每過 3 天的晚上，怪物版的 Verity 就會跑出來追你、想吃你！牠跑得快又很痛，要準備好武器、盾牌和裝備，打倒牠會得到 1 顆紅寶石。天亮牠就會跑掉。"],
  [/操作|按鍵|控制|鍵盤|搖桿/i, "電腦：WASD 移動、Shift 衝刺、空白鍵跳、C 蹲、E 互動撿東西、Q 換武器、V 換視角、快速點擊攻擊、G 放下我。手機：左下搖桿移動，右下按鈕操作。"],
  [/打怪|怎麼打|怎麼攻擊|殺怪|打不贏|打不過/i, "電腦用快速點擊、手機按右下的攻擊鍵就能攻擊，要靠近怪物、面對牠才打得到。武器越好傷害越高，可以去工作台做長矛，或跟商人買斧頭。打不贏的時候用盾牌擋、穿裝備，或是蓋圍牆和箭塔幫忙！"],
  [/營火|火堆|燃料/i, "營火在地圖中央。走過去按 E，花 5 柴薪補 30 燃料。燃料條變紅就快燒完了，燃料夠高的時候狼王也靠近不了營火！"],
  [/口渴|喝水|池塘|水桶|打水/i, "口渴條歸零會扣血。到池塘邊按 E 就能喝水補滿。鐵桶在池塘旁邊，按 E 可以打一桶水，拿去倒進大鍋煮湯。"],
  [/大鍋|煮湯|熱湯|湯/i, "先去池塘邊鐵桶按 E 打一桶水，走到大鍋按 E 倒進去，再按 E 丟一塊生肉進去，就能煮出 7 碗熱湯！點 HUD 上的熱湯標籤就能喝，每碗補 57 點飽食度。大鍋要跟商人花 7 柴薪買。"],
  [/釣魚/i, "跟商人花 5 柴薪買釣魚竿，裝備好之後走到池塘附近按攻擊鍵就能釣魚，有機會釣到魚補食物喔！"],
  [/工作台|合成|製作|做武器/i, "走到工作台旁邊可以合成：木棍 5 柴、長矛 12 柴、盾牌 14 柴、木十字鎬 7 柴、石十字鎬 10 石頭。也可以蓋圍牆 7 柴、尖刺陷阱 8 柴、箭塔 25 柴。"],
  [/圍牆|陷阱|箭塔|防禦|蓋/i, "在工作台選圍牆、尖刺陷阱或箭塔，再選個地方放下去。蓋好之後怪物和動物都穿不過去，尖刺會扎傷靠近的怪物，箭塔會自動射怪。"],
  [/盾牌|防禦|格擋/i, "拿著盾牌按攻擊鍵會舉起盾牌，短時間內怪物打到你的傷害會被完全擋下來！盾牌在工作台花 14 柴薪就能合成。"],
  [/斧頭|砍樹/i, "斧頭可以砍樹！附近沒怪物時揮斧頭，砍 3 下樹就會倒，掉 7 根柴薪和 2 顆蘋果。斧頭跟商人花 35 柴薪可以買到。"],
  [/十字鎬|挖礦|挖石頭|石頭|洞穴|寶箱|洞窟/i, "先在工作台做十字鎬，裝備後對灰色石頭堆按 E 挖石頭。每次挖都有 95% 機率發現洞穴，會出現藍色光柱。洞穴裡有骷髏、殭屍和寶箱，寶箱會開出整套鑽石裝備和鑽石劍，或整套黃金裝備和黃金劍！"],
  [/肉|烤|肋排|吃/i, "打動物會掉生肉，瞄準後按拾取鍵拿起來、再按一次收進物品欄。走到營火旁邊按「全部烤熟」可以一次烤完。烤肉補 4 食物 2 體力，長毛象肋排補 10 食物 5 體力。"],
  [/長毛象|競技場/i, "長毛象在南方偏東的競技場附近，按 E 就能召喚，而且可以一直召喚！打倒牠會掉 10 到 12 塊肋排，還有毒長矛和毒荊棘胸甲。"],
  [/雪地|失溫|冷|寒/i, "北方是雪地，待太久會失溫！物品欄上方的藍色條有一條白線，白線到最左邊就會扣血。快離開雪地，或是穿保暖的毛皮、北極熊裝備。"],
  [/PVP|pvp|競技場|紅色方塊|紅色正方形|對打/i, "大廳那個紅色的方塊是 PVP 競技場！踏上去按拾取，所有人都會穿上全套鑽石裝、拿到所有武器和翹翅，被傳送到大競技場。NPC 血量超高，還會用煉獄長矛突刺、重錘重擊和翹翅俯衝。打倒全部 NPC 就能回到大廳，得到 10 枚藍色金幣！"],
  [/煉獄|煉獄長矛|衝刺/i, "煉獄長矛放在小木屋裡，跟鑽石裝備、鑽石劍、高能槍放在一起！拿著它按攻擊會往前衝刺、刺中敵人；按住攻擊蓄力，放開後會衝得更遠，傷害也更高。電腦也可以用 F 鍵蓄力。"],
  [/重錘|重锤|錘子/i, "重錘跟商人花 9 柴薪就能買。拿著它按一次攻擊，你會被彈到空中；在空中再按一次攻擊就會往下砸，砸下去的地方越高，傷害越大（每高 1 格多 4 點傷害）！"],
  [/翹翅|翘翅|怎麼飛|怎么飞|飛行|飞行/i, "翹翅跟商人花 9 柴薪買。先跳起來，在空中再按一次跳躍就會展開翹翅飛起來！按住跳躍上升、按住蹲下下降，而且飛在空中的時候不會被攻擊到喔(但餓、渴、失溫還是會扣血)，落到地面就會收起來。另外，死亡後的隱身觀看模式也能飛。"],
  [/打隊友|打隊友|隊友生氣|反擊|反击/i, "如果你打到隊友，他們會生氣，追著你反擊大約 25 秒，還可能被你打死，所以不要亂打朋友喔！"],
  [/語音|說話|麥克風|麦克风/i, "按畫面右上角的麥克風按鈕，就可以直接說話跟隊友和我聊天，我們會用聲音回答你！記得要允許瀏覽器使用麥克風喔。"],
  [/商人|買東西|交易/i, "商人只有白天才會出現。賣優質斧頭 35 柴、北極熊頭套 28 柴、北極熊手套 24 柴、釣魚竿 5 柴、大鍋 7 柴。"],
  [/血月|邪教王/i, "每 3 個夜晚就是血月，邪教王會跑出來，很危險！記得準備好武器和裝備。"],
  [/金幣|職業/i, "每撐過 3 個夜晚會得到 1 枚藍色金幣。到大廳的職業店可以換職業：刺客跑更快、醫療師血更多、戰士攻擊更強、外星人會得到高能手槍。"],
  [/存檔|繼續|進度/i, "遊戲每 20 秒會自動存檔！下次在標題畫面按「繼續上次的進度」就可以接著玩，連你蓋的圍牆和大鍋都還在。"],
  [/死亡|死掉|倒下|隱身|觀看/i, "體力或心神歸零你會倒下，可以選退出到大廳，或是隱身觀看模式：變成幽靈在旁邊看，按跳飛起來、按蹲降下來。"],
  [/放下|撿起|拿起|G鍵|按G/i, "按 G 可以把我放在地上，我會在原地等你。想帶我走的時候，走到我旁邊按 E 就能把我撿起來！"],
  [/你是誰|你叫|你是什麼|who are you/i, "我是 Verity，一個黃色笑臉的小夥伴！我會一直跟著你、教你怎麼玩。不過要小心喔，每 3 天會有怪物版的我跑來吃你！"],
];

function getVerityLocalReply(text, hud) {
  for (const [re, answer] of VERITY_FAQ) {
    if (re.test(text)) return answer;
  }
  const r = getCompanionReply("Verity", text, hud);
  if (!CHAT_REPLIES.generic.includes(r) && !CHAT_REPLIES.forestHint.includes(r)) return r;
  return "這個問題我不太確定耶……不過你可以問我怎麼玩、怎麼打怪、怎麼蓋圍牆、怎麼煮湯，或是問我數學題喔！";
}

async function askVerityAI(text, hud, history) {
  // 在非 Claude Artifact 環境（無代理 API）直接交由本地回覆，避免等待超時或 CORS 錯誤
  if (typeof window === "undefined" || !window.storage) return null;
  const state = `目前遊戲狀態：第${hud.night}夜，${hud.phase === "day" ? "白天" : "晚上"}；體力${Math.round(hud.health)}、心神${Math.round(hud.sanity)}、口渴${Math.round(hud.thirst)}；柴薪${hud.wood}、食物${Math.round(hud.food)}、石頭${hud.stone}、生肉${hud.meat}；手上拿著${hud.weaponName}。`;
  const system = `你是 Verity，一個黃色方塊笑臉、個性溫暖又有點調皮的遊戲小夥伴，會一直跟著玩家。玩家是小朋友，請一律用繁體中文、口語又親切的語氣回答，每次最多 3 句話。
回答要正確：你可以回答任何問題（遊戲、數學、科學、生活常識都行）。不確定的事情就老實說不太確定，不要亂編。遇到不適合小朋友的話題，就溫柔地轉移話題。
如果問題跟這個遊戲有關，請嚴格依照下面的遊戲資料回答，不要編造資料裡沒有的內容。
${VERITY_GUIDE}
${state}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: ctrl.signal,
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system,
        messages: [...history, { role: "user", content: text }],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const out = (data.content || []).map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    return out || null;
  } catch (err) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// 四個生物群系（以角度劃分：北=寒冷、東=火山、南=沙漠、西=邪教）
function biomeOf(x, z) {
  const r = Math.hypot(x, z);
  if (r < CLEARING_BIOME_R) return "clearing";
  let ang = (Math.atan2(x, -z) * 180) / Math.PI; // 0=北, 90=東, ±180=南, -90=西
  if (ang > -45 && ang <= 45) return "cold";
  if (ang > 45 && ang <= 135) return "volcanic";
  if (ang > -135 && ang <= -45) return "cult";
  return "desert";
}

const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v));
const rand = (a, b) => a + Math.random() * (b - a);

function detectTouch() {
  if (typeof window === "undefined") return false;
  return "ontouchstart" in window || (navigator.maxTouchPoints || 0) > 0;
}

/* ---------------- 主元件 ---------------- */

export default function Forest99Nights3D() {
  const mountRef = useRef(null);
  const joystickPadRef = useRef(null);
  const joystickKnobRef = useRef(null);
  const lookLayerRef = useRef(null);
  const btnInteractRef = useRef(null);
  const btnAttackRef = useRef(null);
  const btnSwitchRef = useRef(null);
  const btnViewRef = useRef(null);
  const btnJumpRef = useRef(null);
  const btnCrouchRef = useRef(null);

  const [isTouch] = useState(detectTouch);
  const [lang, setLang] = useState("zh");
  const [screen, setScreen] = useState("title");
  const [sessionId, setSessionId] = useState(0);
  const [started, setStarted] = useState(false);
  const [deathCause, setDeathCause] = useState("");
  const [deathChoice, setDeathChoice] = useState(false);
  const [hasSave, setHasSave] = useState(false);
  const pendingResumeRef = useRef(null);

  // 語言切換：L(中文, English) 依照目前語言回傳對應文字；itemName/itemDesc 用在物品資料上
  const L = (zh, en) => (lang === "en" ? en : zh);
  const itemName = (obj) => (lang === "en" && obj && obj.nameEn ? obj.nameEn : obj ? obj.name : "");
  const itemDesc = (obj) => (lang === "en" && obj && obj.descEn ? obj.descEn : obj ? obj.desc : "");
  const slotLabel = (slot) => (lang === "en" ? SLOT_LABELS_EN[slot] : SLOT_LABELS[slot]);

  const [messages, setMessages] = useState([]);
  const [hud, setHud] = useState({
    health: 100,
    sanity: 100,
    thirst: 100,
    wood: 15,
    food: 15,
    stone: 0,
    night: 1,
    phase: "day",
    phaseLeft: DAY_SECONDS,
    bloodMoon: false,
    weaponName: "徒手",
    weaponDmg: 1,
    weaponKey: "fists",
    owned: ["fists"],
    armor: { helmet: "", chest: "", legs: "", hands: "", warmth: "" },
    meat: 0,
    gems: 0,
    coins: 0,
    soup: 0,
    roastedMeat: 0,
    ribs: 0,
    canRoast: false,
    verityState: "follow",
    charge: 0,
    pvp: false,
    carryingWater: false,
    playerClass: null,
    weaponEnchanted: false,
    armorEnchant: { helmet: 0, chest: 0, legs: 0 },
    inLobby: true,
    countdown: 0,
    prompt: "",
    carrying: false,
    spectator: false,
    companionsAlive: 19,
    coldWarning: false,
    coldFrac: 1,
    caveFound: false,
    caveBearing: "北",
    caveDist: 0,
    muted: false,
  });
  const [invOpen, setInvOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [craftOpen, setCraftOpen] = useState(false);
  const [placingType, setPlacingType] = useState(null);
  const [enchantOpen, setEnchantOpen] = useState(false);
  const [classOpen, setClassOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatLog, setChatLog] = useState([
    { sender: "Bob", text: "嗨！準備好要去森林了嗎？", id: Math.random() },
    { sender: "Verity", text: "嗨！我是 Verity！按下面的「問 Verity」，就能問我任何問題喔！", id: Math.random() },
  ]);
  const [verityMode, setVerityMode] = useState(false);
  const [verityThinking, setVerityThinking] = useState(false);
  const verityHistoryRef = useRef([]);
  const [chatInput, setChatInput] = useState("");
  const [aimPos, setAimPos] = useState({ x: 0.5, y: 0.48 });
  const aimPosRef = useRef({ x: 0.5, y: 0.48 });
  const aimDragRef = useRef(false);
  const [playerName, setPlayerName] = useState("");
  const playerNameRef = useRef("你");
  playerNameRef.current = playerName.trim() || "你";

  function moveAim(clientX, clientY) {
    const el = mountRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.min(0.96, Math.max(0.04, (clientX - rect.left) / rect.width));
    const y = Math.min(0.92, Math.max(0.08, (clientY - rect.top) / rect.height));
    aimPosRef.current = { x, y };
    setAimPos({ x, y });
  }

  const pushMessageRef = useRef();
  pushMessageRef.current = (text) => {
    setMessages((prev) => [...prev.slice(-3), { text, id: Math.random() }]);
  };

  const chatPushRef = useRef();
  chatPushRef.current = (sender, text) => {
    setChatLog((prev) => [...prev.slice(-40), { sender, text, id: Math.random() }]);
  };

  const companionCommandRef = useRef(() => {});

  // 隊友／Verity 回話時，如果是用語音問的，就用聲音念出來
  const voiceSpeakRef = useRef(false);
  function speakReply(sender, text) {
    if (!voiceSpeakRef.current) return;
    pushMessageRef.current(`${sender}：${text}`);
    try {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(String(text).slice(0, 140));
      u.lang = "zh-TW";
      const voices = synth.getVoices ? synth.getVoices() : [];
      const v = voices.find((x) => /zh[-_]TW/i.test(x.lang)) || voices.find((x) => /^zh/i.test(x.lang));
      if (v) u.voice = v;
      const prof = { Verity: [1.7, 1.05], Bob: [0.7, 0.95], Tom: [0.9, 1], Sam: [1.1, 1], Kat: [1.5, 1.05] }[sender] || [1, 1];
      u.pitch = prof[0];
      u.rate = prof[1];
      synth.speak(u);
    } catch (err) {
      /* 瀏覽器不支援朗讀就只顯示文字 */
    }
  }
  function companionSay(name, text, delay) {
    setTimeout(() => {
      setChatLog((prev) => [...prev.slice(-40), { sender: name, text, id: Math.random() }]);
      speakReply(name, text);
    }, delay);
  }

  function sendChat() {
    const text = chatInput.trim();
    if (!text) return;
    setChatInput("");
    sendChatText(text, false);
  }

  function sendChatText(text, viaVoice) {
    voiceSpeakRef.current = !!viaVoice;
    setChatLog((prev) => [...prev.slice(-40), { sender: playerNameRef.current, text, id: Math.random() }]);

    if (VERITY_NAME_RE.test(text)) {
      askVerityFlow(text);
      return;
    }

    const cmd = detectCompanionCommand(text);
    if (cmd) {
      companionCommandRef.current(cmd.name, cmd.kind);
      companionSay(cmd.name, pickOne(COMMAND_ACK[cmd.kind]), 400 + Math.random() * 400);
      return;
    }

    if (verityMode) {
      askVerityFlow(text);
      return;
    }

    const named = findCompanionByText(text);
    const companion = named || COMPANIONS[Math.floor(Math.random() * COMPANIONS.length)];
    companionSay(companion.name, getCompanionReply(companion.name, text, hud), 450 + Math.random() * 500);
  }

  async function askVerityFlow(text) {
    setVerityThinking(true);
    const history = verityHistoryRef.current;
    let reply = await askVerityAI(text, hud, history);
    if (!reply) reply = getVerityLocalReply(text, hud);
    history.push({ role: "user", content: text }, { role: "assistant", content: reply });
    while (history.length > 8) history.shift();
    setVerityThinking(false);
    setChatLog((prev) => [...prev.slice(-40), { sender: "Verity", text: reply, id: Math.random() }]);
    speakReply("Verity", reply);
  }

  // 語音按鈕：按一下開始聽，說完會自動送出
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("");
  const recognitionRef = useRef(null);
  const voiceStatusTimerRef = useRef(null);
  function showVoiceStatus(text, ms) {
    setVoiceStatus(text);
    if (voiceStatusTimerRef.current) clearTimeout(voiceStatusTimerRef.current);
    if (ms) voiceStatusTimerRef.current = setTimeout(() => setVoiceStatus(""), ms);
  }
  async function toggleVoice() {
    if (voiceListening) {
      try {
        recognitionRef.current && recognitionRef.current.stop();
      } catch (err) {
        /* 忽略 */
      }
      setVoiceListening(false);
      showVoiceStatus("", 0);
      return;
    }
    const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
    if (!SR) {
      showVoiceStatus("⚠️ 這個瀏覽器不支援語音辨識。已幫你打開聊天室，請用手機鍵盤上的 🎤 麥克風來說話。", 9000);
      setChatOpen(true);
      return;
    }
    // 先確認拿得到麥克風（有些瀏覽器要先問過權限，辨識才會開始）
    try {
      if (typeof navigator !== "undefined" && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const st = await navigator.mediaDevices.getUserMedia({ audio: true });
        st.getTracks().forEach((t) => t.stop());
      }
    } catch (err) {
      showVoiceStatus("⚠️ 拿不到麥克風：這個頁面可能不允許使用麥克風，或是你按了「不允許」。已幫你打開聊天室，可以用鍵盤上的 🎤 來說話。", 10000);
      setChatOpen(true);
      return;
    }
    try {
      const rec = new SR();
      rec.lang = "zh-TW";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.continuous = false;
      let gotResult = false;
      let hadError = false;
      rec.onstart = () => {
        setVoiceListening(true);
        showVoiceStatus("🎤 正在聽，請說話……", 0);
      };
      rec.onresult = (e) => {
        const text = e.results && e.results[0] && e.results[0][0] ? e.results[0][0].transcript.trim() : "";
        if (!text) return;
        gotResult = true;
        showVoiceStatus(`你說：${text}`, 3500);
        sendChatText(text, true);
      };
      rec.onerror = (e) => {
        hadError = true;
        const code = e && e.error;
        if (code === "not-allowed" || code === "service-not-allowed") {
          showVoiceStatus("⚠️ 沒有麥克風權限，語音辨識被擋住了。已幫你打開聊天室，可以用鍵盤上的 🎤 來說話。", 10000);
          setChatOpen(true);
        } else if (code === "no-speech") {
          showVoiceStatus("沒有聽到聲音，再按一次 🎤 試試看。", 4000);
        } else if (code === "network") {
          showVoiceStatus("⚠️ 語音辨識需要網路，現在連不上。", 6000);
        } else if (code !== "aborted") {
          showVoiceStatus("語音辨識失敗了，再按一次 🎤 試試看。", 5000);
        }
      };
      rec.onend = () => {
        setVoiceListening(false);
        if (!gotResult && !hadError) showVoiceStatus("沒有聽到聲音，再按一次 🎤 試試看。", 4000);
      };
      recognitionRef.current = rec;
      rec.start();
      setVoiceListening(true);
      showVoiceStatus("🎤 正在聽，請說話……", 0);
    } catch (err) {
      setVoiceListening(false);
      showVoiceStatus("⚠️ 語音辨識沒辦法啟動，已幫你打開聊天室，可以用鍵盤上的 🎤 來說話。", 8000);
      setChatOpen(true);
    }
  }

  const beginActiveRef = useRef(() => {});
  const equipRef = useRef(() => {});
  const cycleRef = useRef(() => {});
  const toggleViewRef = useRef(() => {});
  const eatMeatRef = useRef(() => {});
  const buyRef = useRef(() => {});
  const craftWeaponRef = useRef(() => {});
  const startPlacingRef = useRef(() => {});
  const confirmPlaceRef = useRef(() => {});
  const cancelPlaceRef = useRef(() => {});
  const jumpRef = useRef(() => {});
  const crouchTouchRef = useRef(() => {});
  const enchantWeaponRef = useRef(() => {});
  const enchantArmorRef = useRef(() => {});
  const spawnMammothRef = useRef(() => {});
  const selectClassRef = useRef(() => {});
  const chooseSpectatorRef = useRef(() => {});
  const exitToLobbyRef = useRef(() => {});
  const toggleMuteRef = useRef(() => {});
  const drinkSoupRef = useRef(() => {});
  const eatRoastedMeatRef = useRef(() => {});
  const eatRibsRef = useRef(() => {});
  const roastAllRef = useRef(() => {});
  const verityRef = useRef(() => {});

  const startGame = () => {
    setDeathCause("");
    setDeathChoice(false);
    setMessages([]);
    setStarted(false);
    setShopOpen(false);
    setCraftOpen(false);
    setPlacingType(null);
    setEnchantOpen(false);
    setClassOpen(false);
    setScreen("play");
    setSessionId((s) => s + 1);
  };

  const newGame = () => {
    pendingResumeRef.current = null;
    startGame();
  };

  const continueGame = async () => {
    try {
      const raw = await storageGet(SAVE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        pendingResumeRef.current = data;
        if (data.playerName) setPlayerName(data.playerName);
      }
    } catch (err) {
      console.error("讀取存檔失敗", err);
    }
    startGame();
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await storageGet(SAVE_KEY);
        if (!cancelled) setHasSave(!!raw);
      } catch (err) {
        if (!cancelled) setHasSave(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [screen]);

  useEffect(() => {
    if (screen !== "play") return;
    const mount = mountRef.current;
    if (!mount) return;

    setStarted(false);
    const activeRef = { current: false };

    /* ----- 狀態 ----- */
    const stats = { health: 100, sanity: 100, wood: 15, food: 15, meat: 0, gems: 0, coins: 0, soup: 0, thirst: 100, stone: 0, roastedMeat: 0, ribs: 0 };
    const world = {
      night: 1,
      phase: "day",
      phaseLeft: DAY_SECONDS,
      unlit: false,
      hungry: false,
      fireFuel: 100,
      carryTarget: null,
      dead: false,
      spectator: false,
      carryingWater: false,
      thirsty: false,
      coldTime: 0,
      coldWarning: false,
      freezing: false,
      caveFound: false,
      muted: false,
      hasElytra: false,
      flying: false,
      charging: false,
      chargeT: 0,
      dash: null,
      pvp: false,
      pvpSnapshot: null,
      equipped: { ...WEAPONS.fists },
      owned: ["fists"],
      armor: { helmet: null, chest: null, legs: null, hands: null, warmth: null },
      weaponEnchants: {}, // { [weaponKey]: true } 火焰附魔
      armorEnchants: { helmet: 0, chest: 0, legs: 0 }, // Protection 等級
      bloodMoon: false,
      inLobby: true,
      countdown: 0,
      countingBlock: -1,
      playerClass: null,
      classSpeedMult: 1,
      classDmgMult: 1,
      maxHealth: 100,
      elapsed: 0,
      ended: false,
    };
    const keys = new Set();
    const touchMove = { x: 0, y: 0 };
    let touchCrouching = false;
    let touchJumpHeld = false;
    let lobbyIdleTimer = 0;
    let banterTimer = rand(14, 24);
    let meatShareCooldown = rand(10, 18);
    let meatSharePending = 0;
    let meatShareOfferer = null;
    let lobbyReminded = false;
    let jumpOffset = 0;
    let velY = 0;
    let grounded = true;
    let crouchAmount = 0;
    const resourceNodes = [];
    const choppableTrees = [];
    const thrownMeats = [];
    const weaponPickups = [];
    const armorPickups = [];
    const gemPickups = [];
    const meatPickups = [];
    const wolves = [];
    const cultists = [];
    const alphas = [];
    const polarBears = [];
    const lavaDemons = [];
    const walls = [];
    const spikes = [];
    const towers = [];
    const cauldrons = [];
    const skeletons = [];
    const zombies = [];
    const monsterVerities = [];
    const hellDemons = [];
    const mammoths = [];
    const cultKings = [];
    let inHellZone = false;
    let inCaveZone = false;
    const deer = [];
    const sheep = [];
    const pigs = [];
    const companions = [];

    /* ----- 場景建立 ----- */
    const width = mount.clientWidth || 800;
    const height = mount.clientHeight || 520;

    const scene = new THREE.Scene();
    const DAY_FOG = new THREE.Color(0x8fae86);
    const NIGHT_FOG = new THREE.Color(0x050a07);
    const BLOOD_FOG = new THREE.Color(0x3a0505);
    const HELL_FOG = new THREE.Color(0x8a1414);
    const LOBBY_FOG = new THREE.Color(0x000000);
    scene.fog = new THREE.Fog(DAY_FOG.getHex(), 14, 105);
    scene.background = DAY_FOG.clone();

    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 300);
    const rig = new THREE.Object3D();
    rig.position.set(LOBBY_POS.x, 1.65, LOBBY_POS.z);
    rig.add(camera);
    let heldWeaponMesh = null;
    let heldWeaponBaseY = -0.38;
    let swingT = 0;
    let blockT = 0;
    let lastDeathCause = "";
    let flyY = 0;
    let fishCooldown = 0;
    let forcedHit = null; // 煉獄長矛衝刺時，直接指定要打的目標
    /* ----- 音效系統（用 Web Audio API 即時合成，不需要載入任何音檔） ----- */
    let audioCtx = null;
    let masterGain = null;
    function ensureAudio() {
      if (audioCtx) {
        if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
        return audioCtx;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AC();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = world.muted ? 0 : 0.55;
        masterGain.connect(audioCtx.destination);
      } catch (err) {
        audioCtx = null;
      }
      return audioCtx;
    }
    function sfxTone(freq, duration, type, vol, freqEnd) {
      const ctx = ensureAudio();
      if (!ctx || !masterGain) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), ctx.currentTime + duration);
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(vol != null ? vol : 0.3, ctx.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start();
      osc.stop(ctx.currentTime + duration + 0.02);
    }
    function sfxNoise(duration, vol, filterFreq) {
      const ctx = ensureAudio();
      if (!ctx || !masterGain) return;
      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol != null ? vol : 0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      if (filterFreq) {
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = filterFreq;
        noise.connect(filter);
        filter.connect(gain);
      } else {
        noise.connect(gain);
      }
      gain.connect(masterGain);
      noise.start();
    }
    function sfxChord(freqs, duration, type, vol) {
      freqs.forEach((f, i) => setTimeout(() => sfxTone(f, duration, type, vol), i * 55));
    }
    const SFX = {
      swing: () => sfxNoise(0.14, 0.18, 2200),
      hit: () => { sfxNoise(0.1, 0.22, 1400); sfxTone(140, 0.12, "square", 0.18); },
      hurt: () => sfxTone(220, 0.22, "sawtooth", 0.22, 90),
      block: () => sfxTone(500, 0.1, "square", 0.2, 300),
      pickup: () => sfxTone(660, 0.1, "sine", 0.22, 990),
      coin: () => sfxChord([880, 1175], 0.14, "sine", 0.2),
      craft: () => sfxChord([440, 660, 880], 0.16, "triangle", 0.2),
      chop: () => sfxNoise(0.1, 0.22, 900),
      mine: () => sfxNoise(0.09, 0.22, 2600),
      eat: () => sfxNoise(0.12, 0.15, 500),
      drink: () => sfxTone(300, 0.18, "sine", 0.16, 220),
      throwItem: () => sfxTone(260, 0.16, "sine", 0.18, 420),
      bowFire: () => sfxTone(900, 0.08, "triangle", 0.15, 300),
      shoot: () => { sfxTone(1200, 0.07, "square", 0.18, 400); sfxNoise(0.06, 0.1, 4000); },
      fish: () => sfxTone(500, 0.2, "sine", 0.18, 700),
      chest: () => sfxChord([523, 659, 784, 1047], 0.22, "triangle", 0.22),
      doorOpen: () => sfxNoise(0.3, 0.15, 600),
      dayStart: () => sfxChord([392, 523, 659], 0.35, "sine", 0.18),
      nightStart: () => sfxChord([220, 196, 164], 0.5, "sawtooth", 0.15),
      death: () => sfxTone(220, 0.9, "sawtooth", 0.22, 50),
      win: () => sfxChord([523, 659, 784, 1047, 1319], 0.4, "sine", 0.22),
      click: () => sfxTone(700, 0.06, "square", 0.14, 900),
      close: () => sfxTone(420, 0.06, "square", 0.12, 280),
      equip: () => sfxTone(520, 0.08, "triangle", 0.16, 700),
      levelUp: () => sfxChord([523, 659, 784], 0.25, "sine", 0.2),
      fuel: () => sfxNoise(0.18, 0.15, 800),
      cold: () => sfxTone(500, 0.3, "sine", 0.12, 350),
    };

    const raycaster = new THREE.Raycaster();
    // 效能優化：共用暫存向量，避免每一幀、每一隻怪物都重新配置新的 Vector3，
    // 長時間遊玩後才不會因為大量小物件配置造成頓卡（垃圾回收壓力）。
    const _hostileDir = new THREE.Vector3();
    const _hostilePush = new THREE.Vector2();
    const _wanderAway = new THREE.Vector3();
    const _wanderToTarget = new THREE.Vector3();
    const _wallPush = new THREE.Vector3();
    const _companionDir = new THREE.Vector3();
    const _moveForward = new THREE.Vector3();
    const _moveRight = new THREE.Vector3();
    const _moveVec = new THREE.Vector3();
    const _moveEuler = new THREE.Euler();
    const _treeDir = new THREE.Vector3();
    const _treeForward = new THREE.Vector3();
    // 效能優化：怪物死亡、拾取物被撿走時，把模型的幾何體與材質一起釋放掉，
    // 避免長時間遊玩後 GPU 記憶體一直累積、越玩越卡。
    function disposeMesh(obj) {
      if (!obj) return;
      obj.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
    }
    const tracers = [];

    /* ----- 玩家角色（全黑、白色眼睛）----- */
    function createPlayerCharMesh() {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshLambertMaterial({ color: 0x050505 });
      const legPivots = [];
      [-0.14, 0.14].forEach((x) => {
        const pivot = new THREE.Group();
        pivot.position.set(x, -0.85, 0);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.18), bodyMat);
        leg.position.set(0, -0.375, 0);
        pivot.add(leg);
        g.add(pivot);
        legPivots.push(pivot);
      });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.8, 0.28), bodyMat);
      torso.position.set(0, -0.45, 0);
      g.add(torso);
      const armPivots = [];
      [-0.3, 0.3].forEach((x) => {
        const pivot = new THREE.Group();
        pivot.position.set(x, -0.295, 0);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.55, 0.15), bodyMat);
        arm.position.set(0, -0.275, 0);
        pivot.add(arm);
        g.add(pivot);
        armPivots.push(pivot);
      });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), bodyMat);
      head.position.set(0, 0.13, 0);
      g.add(head);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      [-0.09, 0.09].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.02), eyeMat);
        eye.position.set(x, 0.14, -0.19);
        g.add(eye);
      });
      g.userData.walkParts = {
        legL: legPivots[0],
        legR: legPivots[1],
        armL: armPivots[0],
        armR: armPivots[1],
      };

      // 裝備掛點（第三人稱時顯示穿戴的裝甲與手上的武器）
      const headSlot = new THREE.Group();
      headSlot.position.set(0, 0.13, 0);
      g.add(headSlot);
      const chestSlot = new THREE.Group();
      chestSlot.position.set(0, -0.45, 0);
      g.add(chestSlot);
      const cloakSlot = new THREE.Group();
      cloakSlot.position.set(0, -0.4, 0.16);
      g.add(cloakSlot);
      const legsSlot = new THREE.Group();
      legsSlot.position.set(0, -0.95, 0);
      g.add(legsSlot);
      const handsSlot = new THREE.Group();
      handsSlot.position.set(0.3, -0.85, -0.06);
      g.add(handsSlot);
      const weaponSlot = new THREE.Group();
      weaponSlot.position.set(0.3, -0.78, -0.1);
      weaponSlot.rotation.set(0.1, -1.0, 0.5);
      g.add(weaponSlot);
      g.userData.slots = { headSlot, chestSlot, cloakSlot, legsSlot, handsSlot, weaponSlot };

      return g;
    }
    const playerCharMesh = createPlayerCharMesh();
    rig.add(playerCharMesh);
    const playerNameTag = createNameSprite(playerNameRef.current || "你", "#e2984a");
    playerNameTag.position.set(0, 0.9, 0);
    playerCharMesh.add(playerNameTag);
    const elytraGroup = new THREE.Group();
    const elytraWings = [];
    [-1, 1].forEach((side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.12, -0.35, 0.2);
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.03, 0.45),
        new THREE.MeshStandardMaterial({ color: 0xb9b0d0, roughness: 0.5, metalness: 0.2, transparent: true, opacity: 0.9 })
      );
      wing.position.x = side * 0.37;
      pivot.add(wing);
      pivot.userData = { side, t: 0 };
      elytraGroup.add(pivot);
      elytraWings.push(pivot);
    });
    elytraGroup.visible = false;
    playerCharMesh.add(elytraGroup);
    const bodySlots = playerCharMesh.userData.slots;
    const walkParts = playerCharMesh.userData.walkParts;
    let walkCycle = 0;
    let walkAmp = 0;

    function createNameSprite(text, color) {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 64;
      const ctx = canvas.getContext("2d");
      ctx.font = "bold 34px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(6,10,8,0.55)";
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(8, 12, 240, 40, 12) : ctx.rect(8, 12, 240, 40);
      ctx.fill();
      ctx.fillStyle = color || "#ffffff";
      ctx.fillText(text, 128, 33);
      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(1.1, 0.28, 1);
      sprite.renderOrder = 999;
      return sprite;
    }

    function clearSlot(slot) {
      while (slot.children.length) slot.remove(slot.children[0]);
    }

    function updateBodyArmor() {
      clearSlot(bodySlots.headSlot);
      clearSlot(bodySlots.chestSlot);
      clearSlot(bodySlots.cloakSlot);
      clearSlot(bodySlots.legsSlot);
      clearSlot(bodySlots.handsSlot);
      if (world.armor.helmet) {
        const m = createArmorMesh(world.armor.helmet.key);
        m.position.set(0, 0, 0);
        m.scale.setScalar(0.95);
        bodySlots.headSlot.add(m);
        if (world.armorEnchants.helmet >= 1) addEnchantGlow(m);
      }
      if (world.armor.chest) {
        const m = createArmorMesh(world.armor.chest.key);
        m.position.set(0, 0, 0);
        m.scale.setScalar(0.9);
        bodySlots.chestSlot.add(m);
        if (world.armorEnchants.chest >= 1) addEnchantGlow(m);
      }
      if (world.armor.warmth) {
        const m = createArmorMesh(world.armor.warmth.key);
        m.position.set(0, 0, 0);
        m.scale.setScalar(0.95);
        bodySlots.cloakSlot.add(m);
      }
      if (world.armor.legs) {
        const m = createArmorMesh(world.armor.legs.key);
        m.position.set(0, 0, 0);
        m.scale.setScalar(0.85);
        bodySlots.legsSlot.add(m);
        if (world.armorEnchants.legs >= 1) addEnchantGlow(m);
      }
      if (world.armor.hands) {
        const m = createArmorMesh(world.armor.hands.key);
        m.position.set(0, 0, 0);
        m.scale.setScalar(0.55);
        bodySlots.handsSlot.add(m);
      }
    }

    // 開場：鏡頭從角色後上方緩緩推進到第一人稱視角
    let introPlaying = false;
    let introT = 0;
    const INTRO_DURATION = 2.2;
    const introStart = new THREE.Vector3(0, 2.6, 3.6);
    const INTRO_END = new THREE.Vector3(0, 0, 0);
    const introStartRotX = -0.55;

    // 第一 / 第三人稱視角切換
    let thirdPerson = false;
    const THIRD_PERSON_OFFSET = new THREE.Vector3(0, 1.3, 2.7);
    scene.add(rig);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xcfe6c8, 0.9);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xfff2d9, 1.1);
    sun.position.set(20, 30, 10);
    scene.add(sun);
    const fireLight = new THREE.PointLight(0xffa552, 2.2, 24, 2);
    fireLight.position.set(0, 1.4, 0);
    scene.add(fireLight);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 220, 1, 1),
      new THREE.MeshLambertMaterial({ color: 0x3c4f31 })
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    /* ----- 生物群系地面色塊 ----- */
    function addBiomePatch(color, angleStart, angleEnd) {
      const rOuter = BOUNDARY_R + 8;
      const rInner = CLEARING_BIOME_R;
      const steps = 16;
      const shape = new THREE.Shape();
      const toXZ = (a, r) => [Math.sin((a * Math.PI) / 180) * r, -Math.cos((a * Math.PI) / 180) * r];
      let p = toXZ(angleStart, rInner);
      shape.moveTo(p[0], p[1]);
      for (let i = 0; i <= steps; i++) {
        const a = angleStart + ((angleEnd - angleStart) * i) / steps;
        p = toXZ(a, rOuter);
        shape.lineTo(p[0], p[1]);
      }
      for (let i = steps; i >= 0; i--) {
        const a = angleStart + ((angleEnd - angleStart) * i) / steps;
        p = toXZ(a, rInner);
        shape.lineTo(p[0], p[1]);
      }
      const geo = new THREE.ShapeGeometry(shape);
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.02;
      scene.add(mesh);
    }
    addBiomePatch(0xdfe9ee, -45, 45); // 北：寒冷
    addBiomePatch(0x3a1a14, 45, 135); // 東：火山
    addBiomePatch(0x241c28, -135, -45); // 西：邪教
    addBiomePatch(0xcdb37a, 135, 180); // 南：沙漠
    addBiomePatch(0xcdb37a, -180, -135); // 南：沙漠

    const fireGroup = new THREE.Group();
    const logsMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 1.1, 6),
      new THREE.MeshLambertMaterial({ color: 0x3a2a1a })
    );
    logsMesh.rotation.z = Math.PI / 2.3;
    logsMesh.position.y = 0.12;
    fireGroup.add(logsMesh);
    const logsMesh2 = logsMesh.clone();
    logsMesh2.rotation.z = -Math.PI / 2.3 + 0.4;
    fireGroup.add(logsMesh2);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.9, 8),
      new THREE.MeshBasicMaterial({ color: 0xf0a34a })
    );
    flame.position.y = 0.65;
    fireGroup.add(flame);
    scene.add(fireGroup);

    /* ----- 營火燃料條（懸浮長方形） ----- */
    const FUEL_BAR_W = 256;
    const FUEL_BAR_H = 40;
    const fuelCanvas = document.createElement("canvas");
    fuelCanvas.width = FUEL_BAR_W;
    fuelCanvas.height = FUEL_BAR_H;
    const fuelCtx = fuelCanvas.getContext("2d");
    const fuelTexture = new THREE.CanvasTexture(fuelCanvas);
    const fuelBarSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: fuelTexture, depthTest: false, transparent: true })
    );
    fuelBarSprite.scale.set(2.6, 0.42, 1);
    fuelBarSprite.position.set(0, 2.5, 0);
    fuelBarSprite.renderOrder = 999;
    scene.add(fuelBarSprite);
    function drawFuelBar(pct) {
      fuelCtx.clearRect(0, 0, FUEL_BAR_W, FUEL_BAR_H);
      fuelCtx.fillStyle = "rgba(20,20,20,0.55)";
      fuelCtx.fillRect(0, 0, FUEL_BAR_W, FUEL_BAR_H);
      // 黑色（空的部分，代表柴薪已燒完的那一段）
      fuelCtx.fillStyle = "#161616";
      fuelCtx.fillRect(4, 4, FUEL_BAR_W - 8, FUEL_BAR_H - 8);
      const fillW = Math.max(0, (FUEL_BAR_W - 8) * (pct / 100));
      // 綠色（燃料充足）／紅色（低於一半，警告）
      fuelCtx.fillStyle = pct > 50 ? "#4ade5f" : "#e34a3a";
      fuelCtx.fillRect(4, 4, fillW, FUEL_BAR_H - 8);
      fuelCtx.strokeStyle = "#f5e6c8";
      fuelCtx.lineWidth = 3;
      fuelCtx.strokeRect(2, 2, FUEL_BAR_W - 4, FUEL_BAR_H - 4);
      fuelTexture.needsUpdate = true;
    }
    drawFuelBar(100);
    let fuelBarLastDrawn = 100;

    /* ----- 樹木與各群系裝飾 ----- */
    const leafColors = [0x2f4a2a, 0x3a5c33, 0x27401f];
    function createTree(frost) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.26, 2.2, 6),
        new THREE.MeshLambertMaterial({ color: frost ? 0x5a6b6e : 0x4a3524 })
      );
      trunk.position.y = 1.1;
      g.add(trunk);
      const leafColor = frost ? 0xd8e6e6 : leafColors[Math.floor(Math.random() * leafColors.length)];
      const leafMat = new THREE.MeshLambertMaterial({ color: leafColor });
      for (let i = 0; i < 3; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3 - i * 0.32, 1.6, 7), leafMat);
        cone.position.y = 2.1 + i * 1.15;
        g.add(cone);
      }
      const s = rand(0.8, 1.3);
      g.scale.set(s, s, s);
      g.rotation.y = rand(0, Math.PI * 2);
      return g;
    }
    function createIceRock() {
      const g = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: 0xe8f2f4 });
      for (let i = 0; i < 3; i++) {
        const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.3, 0.7), 0), mat);
        rock.position.set(rand(-0.4, 0.4), rand(0.2, 0.6), rand(-0.4, 0.4));
        rock.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
        g.add(rock);
      }
      return g;
    }
    function createVolcanicRock() {
      const g = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: 0x2a1a16 });
      for (let i = 0; i < 3; i++) {
        const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.35, 0.8), 0), mat);
        rock.position.set(rand(-0.4, 0.4), rand(0.25, 0.7), rand(-0.4, 0.4));
        rock.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
        g.add(rock);
      }
      if (Math.random() < 0.5) {
        const ember = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 6, 6),
          new THREE.MeshBasicMaterial({ color: 0xff6a2e })
        );
        ember.position.set(0, 0.75, 0);
        g.add(ember);
      }
      return g;
    }
    function createDeadTree() {
      const g = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: 0x1c1620 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.4, 5), mat);
      trunk.position.y = 1.2;
      g.add(trunk);
      for (let i = 0; i < 3; i++) {
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, rand(0.6, 1.1), 4), mat);
        branch.position.set(rand(-0.3, 0.3), rand(1.6, 2.3), rand(-0.3, 0.3));
        branch.rotation.z = rand(-1, 1);
        g.add(branch);
      }
      const s = rand(0.8, 1.2);
      g.scale.set(s, s, s);
      return g;
    }
    function createBrokenWall() {
      const g = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: 0xcdb37a });
      const main = new THREE.Mesh(new THREE.BoxGeometry(rand(2, 3.4), rand(0.8, 1.6), 0.4), mat);
      main.position.y = main.geometry.parameters.height / 2;
      main.rotation.y = rand(-0.2, 0.2);
      g.add(main);
      const chunk = new THREE.Mesh(new THREE.BoxGeometry(rand(0.5, 1), rand(0.4, 0.8), 0.4), mat);
      chunk.position.set(rand(1, 2), chunk.geometry.parameters.height / 2, rand(-0.5, 0.5));
      chunk.rotation.y = rand(-0.5, 0.5);
      g.add(chunk);
      return g;
    }

    for (let i = 0; i < TREE_COUNT; i++) {
      const angle = rand(0, Math.PI * 2);
      const r = rand(CLEARING_R + 3, BOUNDARY_R - 1);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      if (Math.hypot(x - HUT_POS.x, z - HUT_POS.z) < 7) continue;
      if (Math.hypot(x - CHURCH_POS.x, z - CHURCH_POS.z) < 9) continue;
      if (Math.hypot(x - COLOSSEUM_POS.x, z - COLOSSEUM_POS.z) < 12) continue;
      if (Math.hypot(x - HELL_PORTAL_POS.x, z - HELL_PORTAL_POS.z) < 4) continue;
      if (Math.hypot(x - POND_POS.x, z - POND_POS.z) < 8) continue;
      if (Math.hypot(x - CAVE_POS.x, z - CAVE_POS.z) < 8) continue;
      const biome = biomeOf(x, z);
      let deco = null;
      let isChoppable = false;
      if (biome === "desert") {
        if (Math.random() < 0.12) deco = createBrokenWall();
      } else if (biome === "cold") {
        if (Math.random() < 0.5) {
          deco = createTree(true);
          isChoppable = true;
        } else {
          deco = createIceRock();
        }
      } else if (biome === "volcanic") {
        deco = Math.random() < 0.5 ? createTree(false) : createVolcanicRock();
      } else if (biome === "cult") {
        if (Math.random() < 0.6) deco = createDeadTree();
      } else {
        deco = createTree(false);
        isChoppable = true;
      }
      if (!deco) continue;
      deco.position.set(x, 0, z);
      scene.add(deco);
      if (isChoppable) choppableTrees.push({ mesh: deco, hp: 3 });
    }

    /* ----- 小木屋 ----- */
    function createHutMesh() {
      const g = new THREE.Group();
      const wallMat = new THREE.MeshLambertMaterial({ color: 0x5c4230 });
      const walls = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 4), wallMat);
      walls.position.y = 1.1;
      g.add(walls);
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 1.6, 0.06),
        new THREE.MeshLambertMaterial({ color: 0x241608 })
      );
      door.position.set(0, 0.8, 2.03);
      g.add(door);
      [-1.3, 1.3].forEach((x) => {
        const win = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.5, 0.06),
          new THREE.MeshBasicMaterial({ color: 0xf0c878 })
        );
        win.position.set(x, 1.3, 2.03);
        g.add(win);
      });
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(3.3, 1.7, 4),
        new THREE.MeshLambertMaterial({ color: 0x3a2a1a })
      );
      roof.position.y = 3.05;
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
      return g;
    }
    const hutMesh = createHutMesh();
    hutMesh.position.set(HUT_POS.x, 0, HUT_POS.z);
    scene.add(hutMesh);
    const hutLight = new THREE.PointLight(0x8fe8f0, 1.3, 11, 2);
    hutLight.position.set(HUT_POS.x, 1.6, HUT_POS.z + 1.5);
    scene.add(hutLight);

    /* ----- 池塘與鐵桶（打水、釣魚） ----- */
    const pondGroup = new THREE.Group();
    const pondBank = new THREE.Mesh(
      new THREE.CylinderGeometry(6.2, 6.6, 0.15, 20),
      new THREE.MeshLambertMaterial({ color: 0x8a7a52 })
    );
    pondBank.position.y = 0.02;
    pondGroup.add(pondBank);
    const pondWater = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 5.6, 0.12, 24),
      new THREE.MeshLambertMaterial({ color: 0x3f7fb0, transparent: true, opacity: 0.85 })
    );
    pondWater.position.y = 0.08;
    pondGroup.add(pondWater);
    pondGroup.position.set(POND_POS.x, 0, POND_POS.z);
    scene.add(pondGroup);

    function createBucketMesh() {
      const g = new THREE.Group();
      const bucketMat = new THREE.MeshLambertMaterial({ color: 0x9aa1a6 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.35, 10), bucketMat);
      body.position.y = 0.2;
      g.add(body);
      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.02, 5, 10, Math.PI),
        new THREE.MeshLambertMaterial({ color: 0x555a5e })
      );
      handle.position.y = 0.4;
      handle.rotation.z = Math.PI;
      g.add(handle);
      return g;
    }
    const bucketMesh = createBucketMesh();
    bucketMesh.position.set(POND_POS.x + 5.4, 0, POND_POS.z + 1.5);
    scene.add(bucketMesh);

    /* ----- 資源節點 ----- */
    function createWoodMesh() {
      const g = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: 0x6b4a2f });
      for (let i = 0; i < 3; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 6), mat);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = rand(-0.4, 0.4);
        log.position.set(rand(-0.15, 0.15), 0.1 + i * 0.05, rand(-0.15, 0.15));
        g.add(log);
      }
      return g;
    }
    function createFoodMesh() {
      const g = new THREE.Group();
      const bush = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.45, 0),
        new THREE.MeshLambertMaterial({ color: 0x3f6b34 })
      );
      bush.position.y = 0.4;
      g.add(bush);
      const berryMat = new THREE.MeshBasicMaterial({ color: 0xb23a3a });
      for (let i = 0; i < 5; i++) {
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), berryMat);
        const a = rand(0, Math.PI * 2);
        const rr = rand(0.3, 0.45);
        berry.position.set(Math.cos(a) * rr, 0.4 + rand(-0.15, 0.25), Math.sin(a) * rr);
        g.add(berry);
      }
      return g;
    }
    function createStoneMesh() {
      const g = new THREE.Group();
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a8a8f, roughness: 0.85, metalness: 0.05 });
      const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), rockMat);
      main.position.y = 0.3;
      g.add(main);
      for (let i = 0; i < 2; i++) {
        const small = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), rockMat);
        const a = rand(0, Math.PI * 2);
        small.position.set(Math.cos(a) * 0.32, 0.16, Math.sin(a) * 0.32);
        small.rotation.set(rand(0, Math.PI), rand(0, Math.PI), 0);
        g.add(small);
      }
      return g;
    }

    function placeNode(type) {
      let x, z;
      for (let tries = 0; tries < 10; tries++) {
        const angle = rand(0, Math.PI * 2);
        const r = rand(CLEARING_R + 5, BOUNDARY_R - 4);
        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        if (biomeOf(x, z) !== "desert") break;
      }
      const mesh = type === "wood" ? createWoodMesh() : type === "stone" ? createStoneMesh() : createFoodMesh();
      mesh.position.set(x, 0, z);
      scene.add(mesh);
      return { type, mesh, active: true, respawnAt: 0, seed: rand(0, 10) };
    }
    for (let i = 0; i < NODE_COUNT_EACH; i++) resourceNodes.push(placeNode("wood"));
    for (let i = 0; i < NODE_COUNT_EACH; i++) resourceNodes.push(placeNode("food"));
    for (let i = 0; i < 20; i++) resourceNodes.push(placeNode("stone"));

    /* ----- 武器拾取物 ----- */
    function createWeaponMesh(type) {
      const g = new THREE.Group();
      if (type === "fists") {
        const fist = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.16, 1),
          new THREE.MeshStandardMaterial({ color: 0xd8a877, roughness: 0.6, metalness: 0.05 })
        );
        g.add(fist);
      } else if (type === "woodpickaxe" || type === "stonepickaxe") {
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.045, 0.85, 6),
          new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.6, metalness: 0.1 })
        );
        handle.rotation.z = Math.PI / 2.4;
        g.add(handle);
        const headMat = new THREE.MeshStandardMaterial(
          type === "stonepickaxe"
            ? { color: 0x8a8a8f, roughness: 0.85, metalness: 0.05 }
            : { color: 0x9a7a52, roughness: 0.6, metalness: 0.1 }
        );
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.1), headMat);
        head.position.set(0.42, 0.35, 0);
        head.rotation.z = Math.PI / 2.4;
        g.add(head);
      } else if (type === "meat") {
        const held = createMeatMesh();
        held.scale.setScalar(1.3);
        g.add(held);
      } else if (type === "roastedmeat") {
        const held = createRoastedMeatMesh();
        held.scale.setScalar(1.3);
        g.add(held);
      } else if (type === "ribs") {
        const held = createRibMesh();
        held.scale.setScalar(1.3);
        g.add(held);
      } else if (type === "shield") {
        const face = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.08, 8),
          new THREE.MeshStandardMaterial({ color: 0x8a6a3a , roughness: 0.45, metalness: 0.35 })
        );
        face.rotation.z = Math.PI / 2;
        g.add(face);
        const boss = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.12, 8),
          new THREE.MeshStandardMaterial({ color: 0xc9a04a , roughness: 0.45, metalness: 0.35 })
        );
        boss.rotation.z = Math.PI / 2;
        boss.position.x = 0.05;
        g.add(boss);
      } else if (type === "stick") {
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.06, 1.3, 8),
          new THREE.MeshStandardMaterial({ color: 0x6b4a2f , roughness: 0.45, metalness: 0.35 })
        );
        shaft.rotation.z = Math.PI / 3.2;
        g.add(shaft);
      } else if (type === "spear") {
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.055, 1.7, 8),
          new THREE.MeshStandardMaterial({ color: 0x6b4a2f , roughness: 0.45, metalness: 0.35 })
        );
        shaft.rotation.z = Math.PI / 3.2;
        g.add(shaft);
        const tip = new THREE.Mesh(
          new THREE.ConeGeometry(0.09, 0.35, 6),
          new THREE.MeshStandardMaterial({ color: 0x9aa1a6 , roughness: 0.45, metalness: 0.35 })
        );
        tip.position.set(0.75, 0.55, 0);
        tip.rotation.z = Math.PI / 3.2;
        g.add(tip);
      } else if (type === "torch") {
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.065, 1.1, 8),
          new THREE.MeshStandardMaterial({ color: 0x5c4230 , roughness: 0.45, metalness: 0.35 })
        );
        g.add(shaft);
        const flameTip = new THREE.Mesh(
          new THREE.ConeGeometry(0.16, 0.4, 7),
          new THREE.MeshBasicMaterial({ color: 0xffb15c })
        );
        flameTip.position.y = 0.75;
        g.add(flameTip);
      } else if (type === "diamondsword") {
        const hilt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 0.32, 8),
          new THREE.MeshStandardMaterial({ color: 0x3a3a3a , roughness: 0.45, metalness: 0.35 })
        );
        hilt.rotation.z = Math.PI / 3.2;
        g.add(hilt);
        const guard = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.06, 0.08),
          new THREE.MeshStandardMaterial({ color: 0x8a8f94 , roughness: 0.45, metalness: 0.35 })
        );
        guard.position.set(0.16, 0.09, 0);
        guard.rotation.z = Math.PI / 3.2;
        g.add(guard);
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.16, 0.05),
          new THREE.MeshStandardMaterial({ color: 0xa9f2f6 , roughness: 0.45, metalness: 0.35 })
        );
        blade.position.set(0.75, 0.4, 0);
        blade.rotation.z = Math.PI / 3.2;
        g.add(blade);
      } else if (type === "goldsword") {
        const hilt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 0.32, 8),
          new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.6, metalness: 0.1 })
        );
        hilt.rotation.z = Math.PI / 3.2;
        g.add(hilt);
        const guard = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.06, 0.08),
          new THREE.MeshStandardMaterial({ color: 0xe8c33a, roughness: 0.3, metalness: 0.8 })
        );
        guard.position.set(0.16, 0.09, 0);
        guard.rotation.z = Math.PI / 3.2;
        g.add(guard);
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.16, 0.05),
          new THREE.MeshStandardMaterial({ color: 0xe8c33a, roughness: 0.3, metalness: 0.8 })
        );
        blade.position.set(0.75, 0.4, 0);
        blade.rotation.z = Math.PI / 3.2;
        g.add(blade);
      } else if (type === "energygun") {
        const gunMat = new THREE.MeshStandardMaterial({ color: 0x2e3238 , roughness: 0.3, metalness: 0.75 });
        const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.7, 8), gunMat);
        frame.rotation.z = Math.PI / 2;
        frame.position.set(0.1, 0.4, 0);
        g.add(frame);
        const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.16, 14), gunMat);
        muzzle.rotation.z = Math.PI / 2;
        muzzle.position.set(0.52, 0.4, 0);
        g.add(muzzle);
        const core = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, 0.05, 14),
          new THREE.MeshBasicMaterial({ color: 0xff5a3c })
        );
        core.rotation.z = Math.PI / 2;
        core.position.set(0.58, 0.4, 0);
        g.add(core);
        const grip = new THREE.Mesh(
          new THREE.BoxGeometry(0.15, 0.34, 0.16),
          new THREE.MeshStandardMaterial({ color: 0x1c1f22 , roughness: 0.45, metalness: 0.35 })
        );
        grip.position.set(-0.24, 0.18, 0);
        grip.rotation.z = -0.25;
        g.add(grip);
        const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.24), gunMat);
        backPlate.position.set(-0.26, 0.44, 0);
        g.add(backPlate);
      } else if (type === "goodaxe") {
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8),
          new THREE.MeshStandardMaterial({ color: 0x6b4a2f , roughness: 0.45, metalness: 0.35 })
        );
        handle.rotation.z = Math.PI / 3.2;
        g.add(handle);
        const head = new THREE.Mesh(
          new THREE.BoxGeometry(0.34, 0.28, 0.06),
          new THREE.MeshStandardMaterial({ color: 0xb7bec4 , roughness: 0.45, metalness: 0.35 })
        );
        head.position.set(0.62, 0.68, 0);
        head.rotation.z = Math.PI / 3.2;
        g.add(head);
        const edge = new THREE.Mesh(
          new THREE.ConeGeometry(0.17, 0.12, 3),
          new THREE.MeshStandardMaterial({ color: 0xe4e9ec , roughness: 0.45, metalness: 0.35 })
        );
        edge.position.set(0.78, 0.78, 0);
        edge.rotation.z = Math.PI / 3.2 - Math.PI / 2;
        g.add(edge);
      } else if (type === "heavymace") {
        const hm = new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: 0.5, metalness: 0.2 });
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.0, 8), hm);
        handle.rotation.z = Math.PI / 3.2;
        g.add(handle);
        const headMat = new THREE.MeshStandardMaterial({ color: 0x6a6f76, roughness: 0.3, metalness: 0.85 });
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 10), headMat);
        head.position.set(0.7, 0.8, 0);
        head.rotation.z = Math.PI / 3.2 + Math.PI / 2;
        g.add(head);
        const bandMat = new THREE.MeshStandardMaterial({ color: 0xd8b24a, roughness: 0.3, metalness: 0.8 });
        [-0.17, 0.17].forEach((o) => {
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.05, 10), bandMat);
          band.position.set(0.7 + Math.cos(Math.PI / 3.2) * o * -1, 0.8 + Math.sin(Math.PI / 3.2) * o * -1, 0);
          band.rotation.z = Math.PI / 3.2 + Math.PI / 2;
          g.add(band);
        });
      } else if (type === "mace") {
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.05, 0.85, 8),
          new THREE.MeshStandardMaterial({ color: 0x4a3324 , roughness: 0.45, metalness: 0.35 })
        );
        handle.rotation.z = Math.PI / 3.2;
        g.add(handle);
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 8, 8),
          new THREE.MeshStandardMaterial({ color: 0x5a5f64 , roughness: 0.45, metalness: 0.35 })
        );
        head.position.set(0.62, 0.68, 0);
        g.add(head);
        const spikeMat = new THREE.MeshStandardMaterial({ color: 0x8a8f94 , roughness: 0.25, metalness: 0.8 });
        for (let i = 0; i < 6; i++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.13, 4), spikeMat);
          const a = (i / 6) * Math.PI * 2;
          spike.position.set(0.62 + Math.cos(a) * 0.16, 0.68 + Math.sin(a) * 0.16, 0);
          spike.rotation.z = a - Math.PI / 2;
          g.add(spike);
        }
      } else if (type === "poisonspear") {
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.055, 1.7, 8),
          new THREE.MeshStandardMaterial({ color: 0x3a4a2a , roughness: 0.45, metalness: 0.35 })
        );
        shaft.rotation.z = Math.PI / 3.2;
        g.add(shaft);
        const tip = new THREE.Mesh(
          new THREE.ConeGeometry(0.09, 0.35, 6),
          new THREE.MeshBasicMaterial({ color: 0x6de85a })
        );
        tip.position.set(0.75, 0.55, 0);
        tip.rotation.z = Math.PI / 3.2;
        g.add(tip);
        const drip = new THREE.Mesh(
          new THREE.SphereGeometry(0.04, 6, 6),
          new THREE.MeshBasicMaterial({ color: 0x6de85a })
        );
        drip.position.set(0.6, 0.44, 0);
        g.add(drip);
      } else if (type === "infernospear") {
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.055, 1.8, 8),
          new THREE.MeshStandardMaterial({ color: 0x3a1208, roughness: 0.5, metalness: 0.3, emissive: 0x300500 })
        );
        shaft.rotation.z = Math.PI / 3.2;
        g.add(shaft);
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 6), new THREE.MeshBasicMaterial({ color: 0xff4a12 }));
        blade.position.set(0.8, 0.62, 0);
        blade.rotation.z = Math.PI / 3.2;
        g.add(blade);
        const core = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.4, 6), new THREE.MeshBasicMaterial({ color: 0xffd25a }));
        core.position.set(0.8, 0.62, 0.001);
        core.rotation.z = Math.PI / 3.2;
        g.add(core);
        [-1, 1].forEach((side) => {
          const barb = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 5), new THREE.MeshBasicMaterial({ color: 0xff7a1a }));
          barb.position.set(0.62, 0.46, side * 0.1);
          barb.rotation.z = Math.PI / 3.2;
          barb.rotation.x = side * 0.7;
          g.add(barb);
        });
        for (let i = 0; i < 4; i++) {
          const ember = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff9a2a }));
          ember.position.set(0.45 + i * 0.12, 0.34 + i * 0.1 + rand(-0.03, 0.03), rand(-0.07, 0.07));
          g.add(ember);
        }
      } else if (type === "soup") {
        const bowl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.1, 0.12, 10),
          new THREE.MeshStandardMaterial({ color: 0xe8e0c8 , roughness: 0.45, metalness: 0.35 })
        );
        g.add(bowl);
        const soupTop = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.15, 0.03, 10),
          new THREE.MeshStandardMaterial({ color: 0xd68a3a , roughness: 0.45, metalness: 0.35 })
        );
        soupTop.position.y = 0.07;
        g.add(soupTop);
      } else if (type === "fishingrod") {
        const rod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.035, 1.6, 8),
          new THREE.MeshStandardMaterial({ color: 0x6b4a2f , roughness: 0.45, metalness: 0.35 })
        );
        rod.rotation.z = Math.PI / 2.6;
        g.add(rod);
        const line = new THREE.Mesh(
          new THREE.CylinderGeometry(0.006, 0.006, 0.6, 4),
          new THREE.MeshBasicMaterial({ color: 0xd8d8d8 })
        );
        line.position.set(0.68, -0.35, 0);
        g.add(line);
      }
      g.position.y = 1;
      return g;
    }

    function createArmorMesh(type) {
      const g = new THREE.Group();
      const diamondMat = new THREE.MeshStandardMaterial({ color: 0xa9f2f6 , roughness: 0.08, metalness: 0.15 });
      if (type === "diamondchest") {
        const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.24), diamondMat);
        g.add(chest);
        [-0.32, 0.32].forEach((x) => {
          const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.2), diamondMat);
          shoulder.position.set(x, 0.27, 0);
          g.add(shoulder);
        });
      } else if (type === "diamondhelmet") {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.2, 8), diamondMat);
        g.add(band);
        const peak = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.3, 5), diamondMat);
        peak.position.y = 0.24;
        g.add(peak);
        const guard = new THREE.Mesh(
          new THREE.BoxGeometry(0.07, 0.22, 0.06),
          new THREE.MeshStandardMaterial({ color: 0x5fbfc7 , roughness: 0.45, metalness: 0.35 })
        );
        guard.position.set(0, -0.1, 0.23);
        g.add(guard);
      } else if (type === "diamondlegs") {
        [-0.12, 0.12].forEach((x) => {
          const greave = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.18), diamondMat);
          greave.position.set(x, 0, 0);
          g.add(greave);
        });
      } else if (type === "furcloak") {
        const cloakMat = new THREE.MeshStandardMaterial({ color: 0x7a5c3a , roughness: 0.85, metalness: 0 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.18), cloakMat);
        g.add(body);
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.2), cloakMat);
        collar.position.set(0, 0.32, 0);
        g.add(collar);
      } else if (type === "polarhat") {
        const furMat = new THREE.MeshStandardMaterial({ color: 0xf0ece0 , roughness: 0.95, metalness: 0 });
        const dome = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.36), furMat);
        g.add(dome);
        [-0.14, 0.14].forEach((x) => {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), furMat);
          ear.position.set(x, 0.2, 0);
          g.add(ear);
        });
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.14), furMat);
        snout.position.set(0, -0.06, 0.22);
        g.add(snout);
        const nose = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.05, 0.03),
          new THREE.MeshBasicMaterial({ color: 0x2a2a2a })
        );
        nose.position.set(0, -0.06, 0.3);
        g.add(nose);
      } else if (type === "polargloves") {
        const furMat = new THREE.MeshStandardMaterial({ color: 0xf0ece0 , roughness: 0.95, metalness: 0 });
        [-0.15, 0.15].forEach((x) => {
          const paw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.2), furMat);
          paw.position.set(x, 0, 0);
          g.add(paw);
        });
      } else if (type === "thornchest") {
        const chestMat = new THREE.MeshStandardMaterial({ color: 0x3a4a2a , roughness: 0.45, metalness: 0.35 });
        const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.24), chestMat);
        g.add(chest);
        const thornMat = new THREE.MeshStandardMaterial({ color: 0x1c2a14 , roughness: 0.45, metalness: 0.35 });
        for (let i = 0; i < 8; i++) {
          const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.13, 4), thornMat);
          thorn.position.set(rand(-0.22, 0.22), rand(-0.22, 0.22), 0.13);
          thorn.rotation.x = Math.PI / 2 + rand(-0.3, 0.3);
          g.add(thorn);
        }
      } else if (type === "hellhelmet") {
        const hellMat = new THREE.MeshStandardMaterial({ color: 0x2a0e0e , roughness: 0.45, metalness: 0.35 });
        const dome = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.34), hellMat);
        g.add(dome);
        const hornMat = new THREE.MeshBasicMaterial({ color: 0xff5a2e });
        [-0.14, 0.14].forEach((x) => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 5), hornMat);
          horn.position.set(x, 0.24, 0);
          horn.rotation.z = x < 0 ? 0.3 : -0.3;
          g.add(horn);
        });
        const visor = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.06, 0.06),
          new THREE.MeshBasicMaterial({ color: 0xff5a2e })
        );
        visor.position.set(0, -0.02, 0.19);
        g.add(visor);
      } else if (type === "advthornchest") {
        const chestMat = new THREE.MeshStandardMaterial({ color: 0x8a1c1c , roughness: 0.45, metalness: 0.35 });
        const chest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.57, 0.26), chestMat);
        g.add(chest);
        const thornMat = new THREE.MeshStandardMaterial({ color: 0x3a0a0a , roughness: 0.45, metalness: 0.35 });
        for (let i = 0; i < 12; i++) {
          const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 4), thornMat);
          thorn.position.set(rand(-0.24, 0.24), rand(-0.24, 0.24), 0.14);
          thorn.rotation.x = Math.PI / 2 + rand(-0.3, 0.3);
          g.add(thorn);
        }
      } else if (type === "infernohelmet") {
        const hellMat = new THREE.MeshStandardMaterial({ color: 0x6a6f74 , roughness: 0.45, metalness: 0.35 });
        const dome = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.34), hellMat);
        g.add(dome);
        const hornMat = new THREE.MeshStandardMaterial({ color: 0x3a3d40 , roughness: 0.45, metalness: 0.35 });
        [-0.14, 0.14].forEach((x) => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 5), hornMat);
          horn.position.set(x, 0.24, 0);
          horn.rotation.z = x < 0 ? 0.3 : -0.3;
          g.add(horn);
        });
        const visor = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.06, 0.06),
          new THREE.MeshBasicMaterial({ color: 0xff5a2e })
        );
        visor.position.set(0, -0.02, 0.19);
        g.add(visor);
      } else if (type === "poisonthorn") {
        const chestMat = new THREE.MeshStandardMaterial({ color: 0x2a5a2a , roughness: 0.45, metalness: 0.35 });
        const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.24), chestMat);
        g.add(chest);
        const thornMat = new THREE.MeshBasicMaterial({ color: 0x6de85a });
        for (let i = 0; i < 8; i++) {
          const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.13, 4), thornMat);
          thorn.position.set(rand(-0.22, 0.22), rand(-0.22, 0.22), 0.13);
          thorn.rotation.x = Math.PI / 2 + rand(-0.3, 0.3);
          g.add(thorn);
        }
      } else if (type === "goldchest") {
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8c33a, roughness: 0.3, metalness: 0.8 });
        const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.24), goldMat);
        g.add(chest);
        [-0.32, 0.32].forEach((x) => {
          const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.2), goldMat);
          shoulder.position.set(x, 0.27, 0);
          g.add(shoulder);
        });
      } else if (type === "goldhelmet") {
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8c33a, roughness: 0.3, metalness: 0.8 });
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.2, 8), goldMat);
        g.add(band);
        const peak = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.3, 5), goldMat);
        peak.position.y = 0.24;
        g.add(peak);
      } else if (type === "goldlegs") {
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8c33a, roughness: 0.3, metalness: 0.8 });
        [-0.12, 0.12].forEach((x) => {
          const greave = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.18), goldMat);
          greave.position.set(x, 0, 0);
          g.add(greave);
        });
      }
      g.position.y = 1;
      return g;
    }

    // 手持武器模型（顯示在畫面右下角，讓你看得到自己拿的是什麼）
    function updateHeldWeapon() {
      if (heldWeaponMesh) {
        camera.remove(heldWeaponMesh);
        heldWeaponMesh = null;
      }
      clearSlot(bodySlots.weaponSlot);
      const key = world.equipped.key;
      const mesh = createWeaponMesh(key);
      mesh.position.set(0.42, -0.38, -0.75);
      mesh.rotation.set(0.15, -0.5, 0.25);
      mesh.scale.setScalar(key === "fists" ? 0.7 : 0.85);
      mesh.visible = !thirdPerson;
      if (world.weaponEnchants[key]) addEnchantGlow(mesh);
      camera.add(mesh);
      heldWeaponMesh = mesh;
      heldWeaponBaseY = -0.38;

      const bodyMesh = createWeaponMesh(key);
      bodyMesh.position.set(0, 0, 0);
      bodyMesh.rotation.set(0, 0, 0);
      bodyMesh.scale.setScalar(key === "fists" ? 0.65 : 0.8);
      if (world.weaponEnchants[key]) addEnchantGlow(bodyMesh);
      bodySlots.weaponSlot.add(bodyMesh);
    }
    updateHeldWeapon();

    // 第一 / 第三人稱切換
    function toggleView() {
      if (world.ended || !activeRef.current) return;
      thirdPerson = !thirdPerson;
      if (thirdPerson) {
        camera.position.copy(THIRD_PERSON_OFFSET);
      } else {
        camera.position.set(0, 0, 0);
      }
      playerCharMesh.visible = thirdPerson;
      if (heldWeaponMesh) heldWeaponMesh.visible = !thirdPerson;
      pushMessage(thirdPerson ? "切換成第三人稱視角。" : "切換回第一人稱視角。");
    }
    toggleViewRef.current = toggleView;

    function jump() {
      if (world.ended || !activeRef.current || placing || world.spectator) return;
      // 有翹翅：在空中再按一次跳躍就會展開翹翅飛起來
      if (world.hasElytra && !grounded && !world.flying) {
        world.flying = true;
        velY = 0;
        SFX.equip();
        pushMessage("展開了翹翅，飛起來了！按住跳躍上升、按住蹲下下降，落到地面就會收起來。");
        return;
      }
      if (!grounded) return;
      grounded = false;
      velY = JUMP_VELOCITY;
    }
    jumpRef.current = jump;

    function setCrouchTouch(v) {
      touchCrouching = v;
    }
    crouchTouchRef.current = setCrouchTouch;

    const weaponTypes = ["stick", "spear", "torch"];
    weaponTypes.forEach((type) => {
      const angle = rand(0, Math.PI * 2);
      const r = rand(20, BOUNDARY_R - 3);
      const mesh = createWeaponMesh(type);
      mesh.position.set(Math.cos(angle) * r, 1, Math.sin(angle) * r);
      scene.add(mesh);
      weaponPickups.push({ type, mesh, seed: rand(0, 10) });
    });

    // 小木屋裡的高等裝備
    [
      { kind: "weapon", type: "diamondsword", ox: 1.6, oz: 1.2 },
      { kind: "weapon", type: "energygun", ox: -1.6, oz: 1.2 },
      { kind: "weapon", type: "infernospear", ox: 0, oz: 1.2 },
      { kind: "armor", type: "diamondhelmet", ox: 0.9, oz: 2.6 },
      { kind: "armor", type: "diamondchest", ox: 0, oz: 2.9 },
      { kind: "armor", type: "diamondlegs", ox: -0.9, oz: 2.6 },
    ].forEach(({ kind, type, ox, oz }) => {
      const mesh = kind === "weapon" ? createWeaponMesh(type) : createArmorMesh(type);
      mesh.position.set(HUT_POS.x + ox, 1, HUT_POS.z + oz);
      scene.add(mesh);
      if (kind === "weapon") weaponPickups.push({ type, mesh, seed: rand(0, 10) });
      else armorPickups.push({ type, mesh, seed: rand(0, 10) });
    });

    // 保暖衣散落在森林各處的地上
    for (let i = 0; i < 3; i++) {
      const angle = rand(0, Math.PI * 2);
      const r = rand(CLEARING_R + 6, BOUNDARY_R - 3);
      const mesh = createArmorMesh("furcloak");
      mesh.position.set(Math.cos(angle) * r, 0.4, Math.sin(angle) * r);
      scene.add(mesh);
      armorPickups.push({ type: "furcloak", mesh, seed: rand(0, 10), grounded: true });
    }

    // 北邊寒冷群系：地上額外散落幾件北極熊頭套與手套
    ["polarhat", "polargloves", "polarhat"].forEach((type) => {
      const angleDeg = rand(-45, 45);
      const r = rand(CLEARING_BIOME_R + 3, BOUNDARY_R - 3);
      const pos = posAtBiomeAngle(angleDeg, r);
      const mesh = createArmorMesh(type);
      mesh.position.set(pos.x, 0.4, pos.z);
      scene.add(mesh);
      armorPickups.push({ type, mesh, seed: rand(0, 10), grounded: true });
    });

    // 西邊邪教群系：荊棘胸甲、地獄頭盔、狼牙棒
    [
      { kind: "armor", type: "thornchest" },
      { kind: "armor", type: "hellhelmet" },
      { kind: "weapon", type: "mace" },
    ].forEach(({ kind, type }) => {
      const angleDeg = rand(-135, -45);
      const r = rand(CLEARING_BIOME_R + 3, BOUNDARY_R - 5);
      const pos = posAtBiomeAngle(angleDeg, r);
      const mesh = kind === "weapon" ? createWeaponMesh(type) : createArmorMesh(type);
      mesh.position.set(pos.x, kind === "weapon" ? 1 : 0.4, pos.z);
      scene.add(mesh);
      if (kind === "weapon") weaponPickups.push({ type, mesh, seed: rand(0, 10) });
      else armorPickups.push({ type, mesh, seed: rand(0, 10), grounded: true });
    });

    for (let i = 0; i < 4; i++) {
      const angle = rand(0, Math.PI * 2);
      const r = rand(CLEARING_R + 8, BOUNDARY_R - 4);
      const mesh = createDeerMesh();
      mesh.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
      scene.add(mesh);
      deer.push({
        mesh,
        target: new THREE.Vector3(mesh.position.x, 0, mesh.position.z),
        speed: rand(0.9, 1.5),
        hp: 6,
        fleeing: false,
      });
    }

    /* ----- 羊（溫馴，不會攻擊人，打死掉肉）----- */
    function createSheepMesh() {
      const g = new THREE.Group();
      const woolMat = new THREE.MeshLambertMaterial({ color: 0xf2f0ea });
      const legMat = new THREE.MeshLambertMaterial({ color: 0x3a3a3a });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.7), woolMat);
      body.position.set(0, 0.5, 0);
      g.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), new THREE.MeshLambertMaterial({ color: 0x2b2b2b }));
      head.position.set(0, 0.55, 0.46);
      g.add(head);
      [
        [-0.18, 0.44],
        [0.18, 0.44],
        [-0.18, -0.26],
        [0.18, -0.26],
      ].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.1), legMat);
        leg.position.set(x, 0.16, z);
        g.add(leg);
      });
      return g;
    }
    for (let i = 0; i < 5; i++) {
      const angle = rand(0, Math.PI * 2);
      const r = rand(CLEARING_R + 4, BOUNDARY_R - 6);
      const mesh = createSheepMesh();
      mesh.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
      scene.add(mesh);
      sheep.push({
        mesh,
        target: new THREE.Vector3(mesh.position.x, 0, mesh.position.z),
        speed: rand(0.7, 1.1),
        hp: 6,
        fleeing: false,
      });
    }

    /* ----- 豬（溫馴，不會攻擊人，打死掉肉）----- */
    function createPigMesh() {
      const g = new THREE.Group();
      const skinMat = new THREE.MeshLambertMaterial({ color: 0xe8a6ac });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.66), skinMat);
      body.position.set(0, 0.42, 0);
      g.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.22), skinMat);
      head.position.set(0, 0.44, 0.42);
      g.add(head);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.08), new THREE.MeshLambertMaterial({ color: 0xd88b93 }));
      snout.position.set(0, 0.4, 0.56);
      g.add(snout);
      [
        [-0.16, 0.36],
        [0.16, 0.36],
        [-0.16, -0.22],
        [0.16, -0.22],
      ].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), skinMat);
        leg.position.set(x, 0.12, z);
        g.add(leg);
      });
      return g;
    }
    for (let i = 0; i < 5; i++) {
      const angle = rand(0, Math.PI * 2);
      const r = rand(CLEARING_R + 4, BOUNDARY_R - 6);
      const mesh = createPigMesh();
      mesh.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
      scene.add(mesh);
      pigs.push({
        mesh,
        target: new THREE.Vector3(mesh.position.x, 0, mesh.position.z),
        speed: rand(0.6, 1.0),
        hp: 6,
        fleeing: false,
      });
    }

    /* ----- 狼（方塊風格）----- */
    function createWolfMesh() {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshLambertMaterial({ color: 0x2b2b2b });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 1.25), bodyMat);
      body.position.y = 0.5;
      g.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.38, 0.42), bodyMat);
      head.position.set(0, 0.68, 0.78);
      g.add(head);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.24), bodyMat);
      snout.position.set(0, 0.6, 1.05);
      g.add(snout);
      const hornMat = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
      [-0.13, 0.13].forEach((x) => {
        const horn = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.07), hornMat);
        horn.position.set(x, 0.98, 0.7);
        horn.rotation.z = x < 0 ? 0.25 : -0.25;
        g.add(horn);
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
      [-0.12, 0.12].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 3), eyeMat);
        eye.rotation.x = -Math.PI / 2;
        eye.rotation.z = Math.PI;
        eye.position.set(x, 0.72, 1.0);
        g.add(eye);
      });
      const legMat = bodyMat;
      [
        [-0.22, 0.42],
        [0.22, 0.42],
        [-0.22, -0.42],
        [0.22, -0.42],
      ].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.14), legMat);
        leg.position.set(x, 0.24, z);
        g.add(leg);
      });
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.5), bodyMat);
      tail.position.set(0, 0.55, -0.82);
      tail.rotation.x = Math.PI / 2.6;
      g.add(tail);
      return g;
    }

    /* ----- 鹿 ----- */
    function createDeerMesh() {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshLambertMaterial({ color: 0x9c7a52 });
      const legMat = new THREE.MeshLambertMaterial({ color: 0x7a5c3a });

      // 雙腳直立
      [-0.14, 0.14].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.18), legMat);
        leg.position.set(x, 0.35, 0);
        g.add(leg);
      });

      // 身軀（直立）
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.3), bodyMat);
      body.position.set(0, 0.98, 0);
      g.add(body);

      // 雙臂
      [-0.28, 0.28].forEach((x) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.14), bodyMat);
        arm.position.set(x, 0.92, 0.02);
        arm.rotation.x = 0.12;
        g.add(arm);
      });

      // 脖子與頭
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), bodyMat);
      neck.position.set(0, 1.36, 0.02);
      g.add(neck);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.3), bodyMat);
      head.position.set(0, 1.62, 0.08);
      g.add(head);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.16), bodyMat);
      snout.position.set(0, 1.56, 0.28);
      g.add(snout);

      // 鹿角
      const antlerMat = new THREE.MeshLambertMaterial({ color: 0x5c4230 });
      [-0.1, 0.1].forEach((x) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.3, 4), antlerMat);
        stem.position.set(x, 1.9, 0.02);
        stem.rotation.z = x < 0 ? 0.3 : -0.3;
        g.add(stem);
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.17, 4), antlerMat);
        branch.position.set(x * 1.7, 2.02, -0.02);
        branch.rotation.z = x < 0 ? 1.1 : -1.1;
        g.add(branch);
      });

      // 短尾
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.1), new THREE.MeshLambertMaterial({ color: 0xe8ddc8 }));
      tail.position.set(0, 0.98, -0.19);
      g.add(tail);

      return g;
    }

    function spawnWolves(count) {
      for (let i = 0; i < count; i++) {
        const angle = rand(0, Math.PI * 2);
        const r = BOUNDARY_R - 1;
        const mesh = createWolfMesh();
        mesh.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        scene.add(mesh);
        wolves.push({
          mesh,
          hp: 3 + Math.floor(world.night / 25),
          speed: 2.3 + Math.min(world.night * 0.02, 2),
          dmg: 5 + Math.min(world.night * 0.15, 9),
          attackCooldown: 0,
          fleeing: false,
        });
      }
    }
    function clearWolves() {
      wolves.forEach((w) => scene.remove(w.mesh));
      wolves.length = 0;
    }

    /* ----- 邪教徒 ----- */
    function createCultistMesh() {
      const g = new THREE.Group();
      const robeMat = new THREE.MeshLambertMaterial({ color: 0x151515 });
      const robe = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.3, 6), robeMat);
      robe.position.y = 0.65;
      g.add(robe);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), robeMat);
      head.position.y = 1.42;
      g.add(head);
      const hoodPeak = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 5), robeMat);
      hoodPeak.position.y = 1.66;
      g.add(hoodPeak);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xc23a3a });
      [-0.07, 0.07].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
        eye.position.set(x, 1.42, 0.15);
        g.add(eye);
      });
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.7, 5),
        new THREE.MeshLambertMaterial({ color: 0x4a3324 })
      );
      handle.position.set(0.38, 0.95, 0.1);
      handle.rotation.z = 0.5;
      g.add(handle);
      const axeHead = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.2, 0.05),
        new THREE.MeshLambertMaterial({ color: 0x8a8f94 })
      );
      axeHead.position.set(0.58, 1.18, 0.1);
      axeHead.rotation.z = 0.5;
      g.add(axeHead);
      return g;
    }

    function spawnCultists(count) {
      for (let i = 0; i < count; i++) {
        const angle = rand(0, Math.PI * 2);
        const r = BOUNDARY_R - 1;
        const mesh = createCultistMesh();
        mesh.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        scene.add(mesh);
        cultists.push({
          mesh,
          hp: 3 + Math.floor(world.night / 25),
          speed: 1.9 + Math.min(world.night * 0.015, 1.4),
          dmg: 7 + Math.min(world.night * 0.18, 11),
          attackCooldown: 0,
          fleeing: false,
        });
      }
    }
    function clearCultists() {
      for (let i = cultists.length - 1; i >= 0; i--) {
        if (!cultists[i].permanent) {
          scene.remove(cultists[i].mesh);
          cultists.splice(i, 1);
        }
      }
    }

    /* ----- 狼王（Alpha 狼人）----- */
    function createAlphaMesh() {
      const g = new THREE.Group();
      const furMat = new THREE.MeshLambertMaterial({ color: 0x2c2c30 });
      [-0.19, 0.19].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.0, 0.26), furMat);
        leg.position.set(x, 0.5, 0);
        g.add(leg);
      });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.05, 0.4), furMat);
      torso.position.set(0, 1.32, 0);
      g.add(torso);
      [-0.45, 0.45].forEach((x) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 0.22), furMat);
        arm.position.set(x, 1.2, 0.05);
        arm.rotation.z = x < 0 ? 0.18 : -0.18;
        g.add(arm);
        const clawMat = new THREE.MeshBasicMaterial({ color: 0xe8e2d0 });
        for (let i = -1; i <= 1; i++) {
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 4), clawMat);
          claw.position.set(x + i * 0.06, 0.78, 0.16);
          claw.rotation.x = Math.PI / 2.3;
          g.add(claw);
        }
      });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.46), furMat);
      head.position.set(0, 1.98, 0.06);
      g.add(head);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.28), furMat);
      snout.position.set(0, 1.9, 0.32);
      g.add(snout);
      [-0.13, 0.13].forEach((x) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), furMat);
        ear.position.set(x, 2.24, 0);
        g.add(ear);
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffb020 });
      [-0.1, 0.1].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.07, 3), eyeMat);
        eye.rotation.x = -Math.PI / 2;
        eye.rotation.z = Math.PI;
        eye.position.set(x, 2.02, 0.3);
        g.add(eye);
      });
      return g;
    }
    function spawnAlpha() {
      const angle = rand(0, Math.PI * 2);
      const r = BOUNDARY_R - 1;
      const mesh = createAlphaMesh();
      mesh.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
      scene.add(mesh);
      alphas.push({
        mesh,
        hp: 5 + Math.floor(world.night / 25),
        speed: 3.1 + Math.min(world.night * 0.02, 1.5),
        dmg: 55,
        attackCooldown: 0,
        fleeing: false,
      });
    }
    function clearAlphas() {
      for (let i = alphas.length - 1; i >= 0; i--) {
        if (!alphas[i].permanent) {
          scene.remove(alphas[i].mesh);
          alphas.splice(i, 1);
        }
      }
    }

    /* ----- 血月：邪教王 ----- */
    function createCultKingMesh() {
      const g = new THREE.Group();
      const robeMat = new THREE.MeshLambertMaterial({ color: 0x2a0505 });
      const robe = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.9, 7), robeMat);
      robe.position.y = 0.95;
      g.add(robe);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), robeMat);
      head.position.y = 2.05;
      g.add(head);
      const crownMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
      for (let i = 0; i < 5; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 4), crownMat);
        const a = (i / 5) * Math.PI * 2;
        spike.position.set(Math.cos(a) * 0.16, 2.36, Math.sin(a) * 0.16);
        g.add(spike);
      }
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
      [-0.1, 0.1].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
        eye.position.set(x, 2.05, 0.21);
        g.add(eye);
      });
      const staffMat = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 6), staffMat);
      staff.position.set(0.55, 1.3, 0.1);
      g.add(staff);
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff2222 })
      );
      orb.position.set(0.55, 2.4, 0.1);
      g.add(orb);
      return g;
    }
    function spawnCultKing() {
      const angleDeg = rand(-135, -45);
      const r = rand(CLEARING_BIOME_R + 5, BOUNDARY_R - 6);
      const pos = posAtBiomeAngle(angleDeg, r);
      const mesh = createCultKingMesh();
      mesh.position.set(pos.x, 0, pos.z);
      scene.add(mesh);
      cultKings.push({
        mesh,
        hp: 22 + Math.floor(world.night / 10),
        speed: 2.6,
        dmg: 38,
        attackCooldown: 0,
        fleeing: false,
      });
    }
    function clearCultKings() {
      cultKings.forEach((c) => scene.remove(c.mesh));
      cultKings.length = 0;
    }

    // 依「生物群系角度」（0=北，90=東，180/-180=南，-90=西）取得座標，跟 biomeOf() 用同一套換算
    function posAtBiomeAngle(angleDeg, r) {
      const rad = (angleDeg * Math.PI) / 180;
      return { x: Math.sin(rad) * r, z: -Math.cos(rad) * r };
    }

    // 西邊邪教群系：不分晝夜都駐守著的邪教徒與一頭狼王
    function spawnWestGuards() {
      for (let i = 0; i < 3; i++) {
        const angleDeg = rand(-135, -45);
        const r = rand(CLEARING_BIOME_R + 3, BOUNDARY_R - 6);
        const pos = posAtBiomeAngle(angleDeg, r);
        const mesh = createCultistMesh();
        mesh.position.set(pos.x, 0, pos.z);
        scene.add(mesh);
        cultists.push({
          mesh,
          hp: 4,
          speed: 1.9,
          dmg: 8,
          attackCooldown: 0,
          fleeing: false,
          permanent: true,
        });
      }
      const angleDeg = rand(-135, -45);
      const r = rand(CLEARING_BIOME_R + 5, BOUNDARY_R - 6);
      const pos = posAtBiomeAngle(angleDeg, r);
      const mesh = createAlphaMesh();
      mesh.position.set(pos.x, 0, pos.z);
      scene.add(mesh);
      alphas.push({
        mesh,
        hp: 6,
        speed: 3.0,
        dmg: 45,
        attackCooldown: 0,
        fleeing: false,
        permanent: true,
      });
    }
    spawnWestGuards();

    /* ----- 北方寒冷群系：北極熊 ----- */
    function createPolarBearMesh() {
      const g = new THREE.Group();
      const furMat = new THREE.MeshLambertMaterial({ color: 0xeef3f2 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 1.6), furMat);
      body.position.y = 0.7;
      g.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.5), furMat);
      head.position.set(0, 0.85, 0.95);
      g.add(head);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.26), furMat);
      snout.position.set(0, 0.76, 1.22);
      g.add(snout);
      const noseMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.04), noseMat);
      nose.position.set(0, 0.78, 1.35);
      g.add(nose);
      [-0.16, 0.16].forEach((x) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), furMat);
        ear.position.set(x, 1.08, 0.85);
        g.add(ear);
      });
      const legMat = furMat;
      [
        [-0.32, 0.55],
        [0.32, 0.55],
        [-0.32, -0.55],
        [0.32, -0.55],
      ].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.26), legMat);
        leg.position.set(x, 0.32, z);
        g.add(leg);
      });
      return g;
    }
    function spawnPolarBears(count) {
      for (let i = 0; i < count; i++) {
        const angleDeg = rand(-45, 45);
        const r = BOUNDARY_R - 1;
        const pos = posAtBiomeAngle(angleDeg, r);
        const mesh = createPolarBearMesh();
        mesh.position.set(pos.x, 0, pos.z);
        scene.add(mesh);
        polarBears.push({
          mesh,
          hp: 5 + Math.floor(world.night / 20),
          speed: 2.6 + Math.min(world.night * 0.015, 1.2),
          dmg: 14 + Math.min(world.night * 0.2, 10),
          attackCooldown: 0,
          fleeing: false,
        });
      }
    }
    function clearPolarBears() {
      polarBears.forEach((p) => scene.remove(p.mesh));
      polarBears.length = 0;
    }

    /* ----- 東邊火山群系：熔岩惡魔 ----- */
    function createLavaDemonMesh() {
      const g = new THREE.Group();
      const rockMat = new THREE.MeshLambertMaterial({ color: 0x1c1210 });
      const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a1e });
      [-0.19, 0.19].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 0.26), rockMat);
        leg.position.set(x, 0.48, 0);
        g.add(leg);
        const crack = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.02), lavaMat);
        crack.position.set(x, 0.48, 0.14);
        g.add(crack);
      });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.0, 0.4), rockMat);
      torso.position.set(0, 1.26, 0);
      g.add(torso);
      const chestCrack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.02), lavaMat);
      chestCrack.position.set(0, 1.3, 0.21);
      g.add(chestCrack);
      const chestCrack2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.02), lavaMat);
      chestCrack2.position.set(0, 1.15, 0.21);
      g.add(chestCrack2);
      [-0.42, 0.42].forEach((x) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.75, 0.22), rockMat);
        arm.position.set(x, 1.18, 0.05);
        arm.rotation.z = x < 0 ? 0.15 : -0.15;
        g.add(arm);
      });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.38, 0.42), rockMat);
      head.position.set(0, 1.92, 0.05);
      g.add(head);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffcf3a });
      [-0.1, 0.1].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.02), eyeMat);
        eye.position.set(x, 1.94, 0.27);
        g.add(eye);
      });
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 6), lavaMat);
      flame.position.set(0, 2.28, 0);
      g.add(flame);
      return g;
    }
    function spawnLavaDemons(count) {
      for (let i = 0; i < count; i++) {
        const angleDeg = rand(45, 135);
        const r = BOUNDARY_R - 1;
        const pos = posAtBiomeAngle(angleDeg, r);
        const mesh = createLavaDemonMesh();
        mesh.position.set(pos.x, 0, pos.z);
        scene.add(mesh);
        lavaDemons.push({
          mesh,
          hp: 5 + Math.floor(world.night / 20),
          speed: 2.5 + Math.min(world.night * 0.015, 1.2),
          dmg: 18 + Math.min(world.night * 0.2, 10),
          attackCooldown: 0,
          fleeing: false,
        });
      }
    }
    function clearLavaDemons() {
      lavaDemons.forEach((d) => scene.remove(d.mesh));
      lavaDemons.length = 0;
    }

    /* ----- 商人 ----- */
    function createMerchantMesh() {
      const g = new THREE.Group();
      const robeMat = new THREE.MeshLambertMaterial({ color: 0x8a6a45 });
      const robe = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.3, 6), robeMat);
      robe.position.y = 0.65;
      g.add(robe);
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        new THREE.MeshLambertMaterial({ color: 0xc9a876 })
      );
      head.position.y = 1.42;
      g.add(head);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.24, 6), robeMat);
      hat.position.y = 1.66;
      g.add(hat);
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 1.2, 5),
        new THREE.MeshLambertMaterial({ color: 0x4a3324 })
      );
      stick.position.set(0.42, 0.6, 0);
      g.add(stick);
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf0c878 })
      );
      lantern.position.set(0.42, 1.18, 0);
      g.add(lantern);
      return g;
    }
    const merchantMesh = createMerchantMesh();
    merchantMesh.position.set(MERCHANT_POS.x, 0, MERCHANT_POS.z);
    merchantMesh.visible = world.phase === "day";
    scene.add(merchantMesh);

    /* ----- 工作台 ----- */
    function createWorkbenchMesh() {
      const g = new THREE.Group();
      const woodMat = new THREE.MeshLambertMaterial({ color: 0x6b4a2f });
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.9), woodMat);
      top.position.y = 0.8;
      g.add(top);
      [
        [-0.6, -0.35],
        [0.6, -0.35],
        [-0.6, 0.35],
        [0.6, 0.35],
      ].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), woodMat);
        leg.position.set(x, 0.4, z);
        g.add(leg);
      });
      const toolMat = new THREE.MeshLambertMaterial({ color: 0x8a8f94 });
      const hammerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 5), woodMat);
      hammerHandle.rotation.z = Math.PI / 4;
      hammerHandle.position.set(-0.2, 0.98, 0);
      g.add(hammerHandle);
      const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.1), toolMat);
      hammerHead.position.set(-0.02, 1.1, 0);
      g.add(hammerHead);
      return g;
    }
    /* ----- 大廳（遊戲開始的地方）----- */
    const lobbyGround = new THREE.Mesh(
      new THREE.CircleGeometry(16, 24),
      new THREE.MeshLambertMaterial({ color: 0x3e5a34 })
    );
    lobbyGround.rotation.x = -Math.PI / 2;
    lobbyGround.position.set(LOBBY_POS.x, 0.01, LOBBY_POS.z);
    scene.add(lobbyGround);
    const lobbyLight = new THREE.PointLight(0xcfe6ff, 1.2, 26, 2);
    lobbyLight.position.set(LOBBY_POS.x, 4, LOBBY_POS.z);
    scene.add(lobbyLight);

    // 天上的月亮
    const lobbyMoon = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xf2f0e0 })
    );
    lobbyMoon.position.set(LOBBY_POS.x + 12, 34, LOBBY_POS.z - 20);
    scene.add(lobbyMoon);
    const moonGlow = new THREE.PointLight(0xe8e6d8, 0.7, 60, 2);
    moonGlow.position.copy(lobbyMoon.position);
    scene.add(moonGlow);

    // 綠色的草
    function createGrassTuft() {
      const g = new THREE.Group();
      const bladeMat = new THREE.MeshLambertMaterial({ color: 0x4a8a3a });
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.05, rand(0.35, 0.6), 4), bladeMat);
        blade.position.set(rand(-0.12, 0.12), 0.2, rand(-0.12, 0.12));
        blade.rotation.z = rand(-0.3, 0.3);
        g.add(blade);
      }
      return g;
    }
    for (let i = 0; i < 40; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(4, 14.5);
      const tuft = createGrassTuft();
      tuft.position.set(LOBBY_POS.x + Math.cos(a) * r, 0, LOBBY_POS.z + Math.sin(a) * r);
      scene.add(tuft);
    }

    // 圍住大廳邊邊的柵欄
    function createFencePost() {
      const g = new THREE.Group();
      const woodMat = new THREE.MeshLambertMaterial({ color: 0x6b4a2f });
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1, 6), woodMat);
      post.position.y = 0.5;
      g.add(post);
      return g;
    }
    const FENCE_R = 15.5;
    const FENCE_POSTS = 28;
    const fenceRailMat = new THREE.MeshLambertMaterial({ color: 0x5c4230 });
    for (let i = 0; i < FENCE_POSTS; i++) {
      const a = (i / FENCE_POSTS) * Math.PI * 2;
      const x = LOBBY_POS.x + Math.cos(a) * FENCE_R;
      const z = LOBBY_POS.z + Math.sin(a) * FENCE_R;
      const post = createFencePost();
      post.position.set(x, 0, z);
      scene.add(post);
      const next = ((i + 1) / FENCE_POSTS) * Math.PI * 2;
      const nx = LOBBY_POS.x + Math.cos(next) * FENCE_R;
      const nz = LOBBY_POS.z + Math.sin(next) * FENCE_R;
      const midX = (x + nx) / 2;
      const midZ = (z + nz) / 2;
      const segLen = Math.hypot(nx - x, nz - z);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.08, 0.06), fenceRailMat);
      rail.position.set(midX, 0.65, midZ);
      rail.rotation.y = -Math.atan2(nz - z, nx - x);
      scene.add(rail);
    }

    function createLobbyBlockMesh() {
      const g = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.08, 2.2),
        new THREE.MeshLambertMaterial({ color: 0x2f4a5e })
      );
      base.position.y = 0.04;
      g.add(base);
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.02, 1.9),
        new THREE.MeshBasicMaterial({ color: 0x6fd8ff })
      );
      glow.position.y = 0.09;
      g.add(glow);
      const light = new THREE.PointLight(0x6fd8ff, 0.8, 6, 2);
      light.position.y = 0.6;
      g.add(light);
      return g;
    }
    const lobbyBlockMeshes = LOBBY_BLOCKS.map((pos) => {
      const mesh = createLobbyBlockMesh();
      mesh.position.set(pos.x, 0, pos.z);
      scene.add(mesh);
      return mesh;
    });

    function createCareerShopMesh() {
      const g = new THREE.Group();
      const stallMat = new THREE.MeshLambertMaterial({ color: 0x5c4230 });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2, 1.3, 4), stallMat);
      roof.position.y = 2.6;
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2, 6), stallMat);
      post.position.y = 1;
      g.add(post);
      const counter = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.9, 0.6),
        new THREE.MeshLambertMaterial({ color: 0x6b4a2f })
      );
      counter.position.set(0, 0.45, 0.4);
      g.add(counter);
      const coinMat = new THREE.MeshBasicMaterial({ color: 0x6fb0ff });
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 14), coinMat);
      coin.rotation.x = Math.PI / 2;
      coin.position.set(0, 1, 0.4);
      g.add(coin);
      return g;
    }
    const careerShopMesh = createCareerShopMesh();
    careerShopMesh.position.set(CAREER_SHOP_POS.x, 0, CAREER_SHOP_POS.z);
    scene.add(careerShopMesh);

    /* ----- 大廳的紅色方塊：踏上去按拾取，開啟 PVP 競技場 ----- */
    function createPvpPadMesh() {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 2.2), new THREE.MeshLambertMaterial({ color: 0x5e2f2f }));
      base.position.y = 0.04;
      g.add(base);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.02, 1.9), new THREE.MeshBasicMaterial({ color: 0xff3a3a }));
      glow.position.y = 0.09;
      g.add(glow);
      const light = new THREE.PointLight(0xff4040, 0.8, 6, 2);
      light.position.y = 0.6;
      g.add(light);
      return g;
    }
    const pvpPadMesh = createPvpPadMesh();
    pvpPadMesh.position.set(LOBBY_POS.x - 6, 0, LOBBY_POS.z);
    scene.add(pvpPadMesh);
    {
      const pvpTag = createNameSprite("PVP 競技場", "#ff7a7a");
      pvpTag.position.set(0, 1.9, 0);
      pvpPadMesh.add(pvpTag);
    }

    /* ----- PVP 大競技場 ----- */
    {
      const R = ARENA_ZONE.radius;
      const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 3, 64), new THREE.MeshStandardMaterial({ color: 0xcdb98a, roughness: 0.95 }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(ARENA_ZONE.x, -0.02, ARENA_ZONE.z);
      scene.add(floor);
      [0.28, 0.62].forEach((k) => {
        const ring = new THREE.Mesh(new THREE.RingGeometry(R * k, R * k + 1.2, 64), new THREE.MeshBasicMaterial({ color: 0xb23a3a, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(ARENA_ZONE.x, 0.01, ARENA_ZONE.z);
        scene.add(ring);
      });
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.9 });
      const SEG = 56;
      for (let i = 0; i < SEG; i++) {
        const a = (i / SEG) * Math.PI * 2;
        const wall = new THREE.Mesh(new THREE.BoxGeometry((2 * Math.PI * (R + 2)) / SEG + 0.4, 8, 2.2), wallMat);
        wall.position.set(ARENA_ZONE.x + Math.cos(a) * (R + 2), 4, ARENA_ZONE.z + Math.sin(a) * (R + 2));
        wall.rotation.y = -a + Math.PI / 2;
        scene.add(wall);
      }
    }

    /* ----- AI 同伴（Bob / Tom / Sam）----- */
    function createCompanionMesh(color) {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshLambertMaterial({ color });
      [-0.14, 0.14].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.18), bodyMat);
        leg.position.set(x, 0.375, 0);
        g.add(leg);
      });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.8, 0.28), bodyMat);
      torso.position.set(0, 1.15, 0);
      g.add(torso);
      [-0.3, 0.3].forEach((x) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.55, 0.15), bodyMat);
        arm.position.set(x, 1.03, 0);
        g.add(arm);
      });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), bodyMat);
      head.position.set(0, 1.73, 0);
      g.add(head);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      [-0.09, 0.09].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), eyeMat);
        eye.position.set(x, 1.75, 0.19);
        g.add(eye);
      });
      return g;
    }
    function spawnCompanion(c) {
      const mesh = createCompanionMesh(c.color);
      const a = rand(0, Math.PI * 2);
      const spawnR = 3 + COMPANIONS.length * 0.15; // 人多的時候站開一點
      mesh.position.set(LOBBY_POS.x + Math.cos(a) * spawnR, 0, LOBBY_POS.z + Math.sin(a) * spawnR);
      scene.add(mesh);
      const handSlot = new THREE.Group();
      handSlot.position.set(0.3, 1.05, -0.05);
      mesh.add(handSlot);
      const nameTag = createNameSprite(c.name, "#cdeaff");
      nameTag.position.set(0, 2.05, 0);
      mesh.add(nameTag);
      companions.push({
        name: c.name,
        mesh,
        target: mesh.position.clone(),
        speed: rand(1.6, 2.2),
        weaponKey: "fists",
        handSlot,
        armorSlots: { helmet: null, chest: null, legs: null, hands: null, warmth: null },
        attackCooldown: 0,
        gatherCooldown: 0,
        busy: null, // {kind:'resource'|'weapon'|'armor'|'hostile', ref}
        command: null, // 'fight' | 'gather' | 'follow' | 'equip'
        commandTimer: 0,
        hp: 30,
        maxHp: 30,
        hurtCooldown: 0,
        angryTimer: 0,
      });
    }
    function spawnAllCompanions() {
      COMPANIONS.forEach((c) => spawnCompanion(c));
    }
    spawnAllCompanions();

    function setCompanionCommand(name, kind) {
      const c = companions.find((x) => x.name === name);
      if (!c) return;
      c.command = kind;
      c.commandTimer = 30;
    }
    companionCommandRef.current = setCompanionCommand;


    /* ----- Verity：黃色笑臉小夥伴（會跟著玩家、教玩家怎麼玩）與怪物版 ----- */
    function makeVerityFaceTexture(monster) {
      // 球體貼圖：整張圖是球面展開，正面（+Z）在左邊 1/4 處，所以把笑臉畫在 (128,128) 附近
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 256;
      const g = c.getContext("2d");
      g.fillStyle = monster ? "#d9a31a" : "#ffe23a";
      g.fillRect(0, 0, 512, 256);
      g.save();
      const k = 1.15;
      g.translate(128 - 64 * k, 128 - 64 * k);
      g.scale(k, k);
      if (!monster) {
        g.fillStyle = "#1a1a1a";
        g.beginPath();
        g.ellipse(40, 50, 10, 17, 0, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.ellipse(88, 50, 10, 17, 0, 0, Math.PI * 2);
        g.fill();
        g.lineWidth = 8;
        g.strokeStyle = "#1a1a1a";
        g.lineCap = "round";
        g.beginPath();
        g.arc(64, 60, 38, 0.15 * Math.PI, 0.85 * Math.PI);
        g.stroke();
      } else {
        g.fillStyle = "#120000";
        g.beginPath();
        g.ellipse(40, 48, 14, 22, 0, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.ellipse(88, 48, 14, 22, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#ff2a2a";
        g.fillRect(37, 44, 6, 6);
        g.fillRect(85, 44, 6, 6);
        g.fillStyle = "#120000";
        g.beginPath();
        g.moveTo(14, 82);
        g.lineTo(114, 82);
        g.lineTo(100, 118);
        g.lineTo(28, 118);
        g.closePath();
        g.fill();
        g.fillStyle = "#ffffff";
        for (let i = 0; i < 7; i++) {
          const x = 20 + i * 13;
          g.beginPath();
          g.moveTo(x, 82);
          g.lineTo(x + 8, 82);
          g.lineTo(x + 4, 99);
          g.closePath();
          g.fill();
        }
        for (let i = 0; i < 6; i++) {
          const x = 31 + i * 12;
          g.beginPath();
          g.moveTo(x, 118);
          g.lineTo(x + 8, 118);
          g.lineTo(x + 4, 104);
          g.closePath();
          g.fill();
        }
      }
      g.restore();
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }
    function createVerityMesh(monster) {
      // Verity 沒有身體，只有一顆圓圓的黃色笑臉球
      const g = new THREE.Group();
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 32, 24),
        new THREE.MeshStandardMaterial({
          map: makeVerityFaceTexture(monster),
          roughness: 0.55,
          metalness: 0.02,
          emissive: monster ? 0x2a1400 : 0x4a3d00,
        })
      );
      ball.position.y = 0.5;
      g.add(ball);
      if (monster) {
        // 怪物版：圓球四周冒出尖刺
        const spikeMat = new THREE.MeshStandardMaterial({ color: 0x3a2400, roughness: 0.6 });
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 5), spikeMat);
          sp.position.set(Math.cos(a) * 0.46, 0.5 + 0.2, Math.sin(a) * 0.46);
          sp.rotation.z = -Math.cos(a) * 0.9;
          sp.rotation.x = Math.sin(a) * 0.9;
          g.add(sp);
        }
        g.scale.setScalar(1.7);
      }
      return g;
    }

    const verityMesh = createVerityMesh(false);
    verityMesh.position.set(LOBBY_POS.x + 1.6, 0, LOBBY_POS.z + 3);
    scene.add(verityMesh);
    const verityTag = createNameSprite("Verity", "#ffe97a");
    verityTag.position.set(0, 1.55, 0);
    verityMesh.add(verityTag);
    const verity = { mesh: verityMesh, state: "follow", bobT: 0, tipTimer: 4, tipIdx: 0 };

    function veritySay(text) {
      chatPushRef.current("Verity", text);
      pushMessageRef.current(`Verity：${text}`);
      SFX.click();
    }
    function verityNearHorizontal(range) {
      return Math.hypot(rig.position.x - verity.mesh.position.x, rig.position.z - verity.mesh.position.z) < range;
    }
    function putDownVerity() {
      const fwd = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, rig.rotation.y, 0));
      verity.mesh.position.set(rig.position.x + fwd.x * 1.6, 0, rig.position.z + fwd.z * 1.6);
      verity.state = "placed";
      veritySay("我在這裡等你喔！想帶我走的話，走到我旁邊按 E 把我撿起來～");
    }
    function pickUpVerity() {
      verity.state = "follow";
      veritySay("耶！我又可以跟著你了！");
    }
    function toggleVerity() {
      if (world.ended || !activeRef.current || world.spectator) return;
      if (verity.state === "follow") putDownVerity();
      else if (verityNearHorizontal(3.5)) pickUpVerity();
      else pushMessage("Verity 在遠方的地上等你，走到他旁邊按 E 把他撿起來。");
    }
    verityRef.current = toggleVerity;

    function updateVerity(dt) {
      verity.bobT += dt;
      const m = verity.mesh;
      if (verity.state === "follow") {
        const th = rig.rotation.y;
        const fx = -Math.sin(th);
        const fz = -Math.cos(th);
        const rx = Math.cos(th);
        const rz = -Math.sin(th);
        const tx = rig.position.x + rx * 1.5 - fx * 1.2;
        const tz = rig.position.z + rz * 1.5 - fz * 1.2;
        const dx = tx - m.position.x;
        const dz = tz - m.position.z;
        const d = Math.hypot(dx, dz);
        let moving = false;
        if (d > 40) {
          m.position.set(tx, 0, tz);
        } else if (d > 0.5) {
          const step = Math.min(d, Math.min(d * 3.5, 10) * dt);
          m.position.x += (dx / d) * step;
          m.position.z += (dz / d) * step;
          moving = true;
        }
        m.position.y = 0.3 + (moving ? Math.abs(Math.sin(verity.bobT * 9)) * 0.1 : Math.sin(verity.bobT * 2) * 0.05);
        m.rotation.y = Math.atan2(rig.position.x - m.position.x, rig.position.z - m.position.z);
        if (!world.dead && !world.pvp) {
          verity.tipTimer -= dt;
          if (verity.tipTimer <= 0) {
            const list = world.inLobby ? VERITY_LOBBY_TIPS : VERITY_FOREST_TIPS;
            veritySay(list[verity.tipIdx % list.length]);
            verity.tipIdx += 1;
            verity.tipTimer = 38 + rand(0, 14);
          }
        }
      } else {
        m.position.y = Math.sin(verity.bobT * 2) * 0.02;
        if (verityNearHorizontal(12)) {
          m.rotation.y = Math.atan2(rig.position.x - m.position.x, rig.position.z - m.position.z);
        }
      }
    }

    // 每 3 個夜晚，怪物版的 Verity 會出現來吃玩家
    function clearMonsterVerities() {
      monsterVerities.forEach((mv) => {
        disposeMesh(mv.mesh);
        scene.remove(mv.mesh);
      });
      monsterVerities.length = 0;
    }
    function spawnMonsterVerities() {
      const count = 1 + Math.floor(world.night / 30);
      for (let i = 0; i < count; i++) {
        const a = rand(0, Math.PI * 2);
        const r = rand(26, 34);
        const mesh = createVerityMesh(true);
        mesh.position.set(rig.position.x + Math.cos(a) * r, 0, rig.position.z + Math.sin(a) * r);
        const tag = createNameSprite("怪物 Verity", "#ff6a6a");
        tag.position.set(0, 1.5, 0);
        tag.scale.set(0.7, 0.18, 1);
        mesh.add(tag);
        scene.add(mesh);
        monsterVerities.push({
          mesh,
          hp: 24 + Math.floor(world.night / 3) * 2,
          speed: 3.6,
          dmg: 45,
          attackCooldown: 0,
          fleeing: false,
        });
      }
      SFX.hurt();
      pushMessage("😱 怪物版的 Verity 出現了！牠要來吃你了，快打倒牠或是躲起來！");
      veritySay("牠來了！！快拿起武器，用盾牌擋住牠！");
    }

    /* ----- PVP 模式：全員鑽石裝＋所有武器＋翹翅，在大競技場對打 ----- */
    function clampToArena(pos) {
      const d = Math.hypot(pos.x - ARENA_ZONE.x, pos.z - ARENA_ZONE.z);
      const lim = ARENA_ZONE.radius - 1;
      if (d > lim) {
        const k = lim / d;
        pos.x = ARENA_ZONE.x + (pos.x - ARENA_ZONE.x) * k;
        pos.z = ARENA_ZONE.z + (pos.z - ARENA_ZONE.z) * k;
      }
    }
    function wearCompanionArmor(c, key) {
      const info = ARMORS[key];
      if (!info) return;
      c.armorSlots[info.slot] = key;
      if (!c.wornMeshes) c.wornMeshes = {};
      if (c.wornMeshes[info.slot]) {
        c.mesh.remove(c.wornMeshes[info.slot]);
        disposeMesh(c.wornMeshes[info.slot]);
      }
      const wm = createArmorMesh(key);
      const wp = COMPANION_WORN_POS[info.slot] || COMPANION_WORN_POS.chest;
      wm.position.set(wp[0], wp[1], wp[2]);
      wm.scale.setScalar(wp[3]);
      c.mesh.add(wm);
      c.wornMeshes[info.slot] = wm;
    }
    function setCompanionWeapon(c, key) {
      c.weaponKey = key;
      clearSlot(c.handSlot);
      const held = createWeaponMesh(key);
      held.position.set(0, 0, 0);
      held.rotation.set(0, 0, 0);
      held.scale.setScalar(0.75);
      c.handSlot.add(held);
    }
    function attachCompanionWings(c) {
      if (c.wings) return;
      const mat = new THREE.MeshStandardMaterial({ color: 0xb9b0d0, roughness: 0.5, metalness: 0.2, transparent: true, opacity: 0.9 });
      const pivots = [];
      [-1, 1].forEach((side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.14, 1.25, -0.2);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.55), mat);
        wing.position.x = side * 0.45;
        pivot.add(wing);
        pivot.userData = { side };
        pivot.rotation.z = side * -1.3;
        pivot.scale.x = 0.45;
        c.mesh.add(pivot);
        pivots.push(pivot);
      });
      c.wings = { pivots, t: 0 };
    }
    function resetCompanions() {
      companions.forEach((c) => {
        disposeMesh(c.mesh);
        scene.remove(c.mesh);
      });
      companions.length = 0;
      spawnAllCompanions();
    }

    function startPvp() {
      if (world.pvp || world.ended || !activeRef.current || world.spectator) return;
      world.countdown = 0;
      world.countingBlock = -1;
      world.pvpSnapshot = {
        owned: world.owned.slice(),
        equipped: { ...world.equipped },
        armor: { ...world.armor },
        armorEnchants: { ...world.armorEnchants },
        hasElytra: world.hasElytra,
        maxHealth: world.maxHealth,
        stats: { ...stats },
      };
      world.pvp = true;
      // 玩家拿到跟 NPC 一模一樣的裝備和武器
      world.owned = PVP_WEAPON_KEYS.slice();
      world.equipped = { ...WEAPONS.diamondsword };
      world.armor = {
        helmet: { ...ARMORS.diamondhelmet },
        chest: { ...ARMORS.diamondchest },
        legs: { ...ARMORS.diamondlegs },
        hands: null,
        warmth: null,
      };
      world.armorEnchants = { helmet: 0, chest: 0, legs: 0 };
      world.hasElytra = true;
      elytraGroup.visible = true;
      world.maxHealth = PVP_PLAYER_MAXHP;
      stats.health = PVP_PLAYER_MAXHP;
      stats.sanity = 100;
      stats.thirst = 100;
      stats.food = Math.max(stats.food, 100);
      world.flying = false;
      world.dash = null;
      world.charging = false;
      jumpOffset = 0;
      velY = 0;
      grounded = true;
      blockT = 0;
      updateHeldWeapon();
      updateBodyArmor();
      rig.position.set(ARENA_ZONE.x, rig.position.y, ARENA_ZONE.z + ARENA_ZONE.radius * 0.75);
      rig.rotation.y = 0;
      companions.forEach((c, i) => {
        c.hp = PVP_NPC_HP;
        c.maxHp = PVP_NPC_HP;
        c.command = null;
        c.busy = null;
        c.angryTimer = 0;
        c.pv = null;
        ["diamondhelmet", "diamondchest", "diamondlegs"].forEach((k) => wearCompanionArmor(c, k));
        attachCompanionWings(c);
        setCompanionWeapon(c, "diamondsword");
        const a = (i / Math.max(1, companions.length)) * Math.PI * 2;
        const r = 16 + (i % 3) * 8;
        c.mesh.position.set(ARENA_ZONE.x + Math.cos(a) * r, 0, ARENA_ZONE.z + Math.sin(a) * r);
        c.target.copy(c.mesh.position);
      });
      if (verity.state === "follow") verity.mesh.position.set(rig.position.x + 1.5, 0, rig.position.z + 1.5);
      SFX.nightStart();
      pushMessage(`⚔️ PVP 開始！所有人都穿上全套鑽石裝、拿到所有武器和翹翅，被傳送到競技場了！打倒全部 NPC 就能贏得 ${PVP_WIN_COINS} 枚藍色金幣！`);
    }
    function endPvp(win) {
      if (!world.pvp) return;
      const snap = world.pvpSnapshot;
      world.pvp = false;
      world.pvpSnapshot = null;
      if (snap) {
        world.owned = snap.owned;
        world.equipped = snap.equipped;
        world.armor = snap.armor;
        world.armorEnchants = snap.armorEnchants;
        world.hasElytra = snap.hasElytra;
        world.maxHealth = snap.maxHealth;
        Object.assign(stats, snap.stats);
      }
      elytraGroup.visible = world.hasElytra;
      world.flying = false;
      world.dash = null;
      world.charging = false;
      jumpOffset = 0;
      velY = 0;
      grounded = true;
      blockT = 0;
      stats.health = world.maxHealth;
      stats.sanity = 100;
      stats.thirst = 100;
      if (win) stats.coins += PVP_WIN_COINS;
      updateHeldWeapon();
      updateBodyArmor();
      rig.position.set(LOBBY_POS.x, rig.position.y, LOBBY_POS.z);
      resetCompanions();
      if (verity.state === "follow") verity.mesh.position.set(LOBBY_POS.x + 1.6, 0, LOBBY_POS.z + 3);
      if (win) {
        SFX.win();
        pushMessage(`🏆 你打贏了所有 NPC！獲得 ${PVP_WIN_COINS} 枚藍色金幣，已經回到大廳。`);
      } else {
        pushMessage("你被打倒了，回到了大廳。NPC 們也都復活了。");
      }
    }

    function pvpCompanionAI(c, dt) {
      const m = c.mesh;
      if (!c.pv) c.pv = { state: "chase", t: 0, cd: rand(1.5, 3.5), mcd: 0, y: 0, vy: 0, peak: 0, dirx: 0, dirz: 0, left: 0, hit: false };
      const pv = c.pv;
      const dx = rig.position.x - m.position.x;
      const dz = rig.position.z - m.position.z;
      const dist = Math.max(0.001, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;
      const canHurt = !world.dead && !world.spectator;
      const playerLow = jumpOffset < 2.5;
      pv.cd -= dt;
      pv.mcd -= dt;
      let wings = 0;
      const walk = (speed) => {
        m.position.x += nx * speed * dt;
        m.position.z += nz * speed * dt;
      };
      m.rotation.y = Math.atan2(dx, dz);
      switch (pv.state) {
        case "chase": {
          if (dist > 2.1) walk(c.speed * 2.2);
          if (dist <= 2.4 && pv.mcd <= 0 && canHurt && playerLow) {
            pv.mcd = 2.2;
            damagePlayer(3, `${c.name} 揮劍砍中了你！`);
          }
          if (pv.cd <= 0) {
            const opts = [];
            if (dist >= 3.5 && dist <= 26) opts.push("dash");
            if (dist >= 8 && dist <= 26) opts.push("dash"); // 距離遠的時候更常衝刺
            if (dist <= 18) opts.push("smash");
            if (dist <= 50) opts.push("glide");
            if (opts.length) {
              const k = opts[Math.floor(Math.random() * opts.length)];
              if (k === "dash") {
                pv.state = "dashWind";
                pv.t = 0.6;
                setCompanionWeapon(c, "infernospear");
              } else if (k === "smash") {
                pv.state = "smashUp";
                pv.vy = 17;
                pv.y = 0;
                pv.peak = 0;
                setCompanionWeapon(c, "heavymace");
              } else {
                pv.state = "glideUp";
                pv.t = 1.3;
              }
            }
          }
          break;
        }
        case "dashWind": {
          pv.t -= dt;
          if (pv.t <= 0) {
            pv.state = "dash";
            pv.dirx = nx;
            pv.dirz = nz;
            pv.left = Math.min(dist + 4, 26);
            pv.hit = false;
          }
          break;
        }
        case "dash": {
          const step = Math.min(pv.left, 38 * dt);
          m.position.x += pv.dirx * step;
          m.position.z += pv.dirz * step;
          pv.left -= step;
          m.rotation.y = Math.atan2(pv.dirx, pv.dirz);
          if (!pv.hit && canHurt && playerLow && dist < 2.4) {
            pv.hit = true;
            damagePlayer(9, `${c.name} 用煉獄長矛突刺刺中了你！`);
          }
          if (pv.left <= 0.001) {
            pv.state = "recover";
            pv.t = 0.7;
            pv.cd = rand(3, 5);
            setCompanionWeapon(c, "diamondsword");
          }
          break;
        }
        case "smashUp": {
          walk(8);
          pv.y += pv.vy * dt;
          pv.vy -= GRAVITY * dt;
          if (pv.y > pv.peak) pv.peak = pv.y;
          if (pv.vy <= 0) {
            pv.state = "smashDown";
            pv.vy = -26;
          }
          break;
        }
        case "smashDown": {
          walk(10);
          pv.y += pv.vy * dt;
          if (pv.y <= 0) {
            pv.y = 0;
            if (canHurt && playerLow && dist < 3.8) {
              damagePlayer(Math.min(36, 8 + pv.peak * 3.5), `${c.name} 用重錘從高處重擊砸中了你！`);
            }
            pv.state = "recover";
            pv.t = 0.8;
            pv.cd = rand(3, 5);
            setCompanionWeapon(c, "diamondsword");
          }
          break;
        }
        case "glideUp": {
          wings = 1;
          walk(7);
          pv.y = Math.min(8, pv.y + 8 * dt);
          pv.t -= dt;
          if (pv.y >= 7.5 || pv.t <= 0) {
            pv.state = "dive";
            pv.hit = false;
          }
          break;
        }
        case "dive": {
          wings = 1;
          walk(20);
          pv.y -= 13 * dt;
          if (!pv.hit && canHurt && pv.y < 2.8 && dist < 2.8 && jumpOffset < 4) {
            pv.hit = true;
            damagePlayer(12, `${c.name} 展開翹翅俯衝撞上了你！`);
          }
          if (pv.y <= 0) {
            pv.y = 0;
            pv.state = "recover";
            pv.t = 0.7;
            pv.cd = rand(3.5, 5.5);
          }
          break;
        }
        default: {
          pv.t -= dt;
          if (pv.t <= 0) pv.state = "chase";
        }
      }
      // NPC 之間不要疊在一起
      for (let i = 0; i < companions.length; i++) {
        const o = companions[i];
        if (o === c) continue;
        const ox = m.position.x - o.mesh.position.x;
        const oz = m.position.z - o.mesh.position.z;
        const od = Math.hypot(ox, oz);
        if (od < 1.4 && od > 0.001) {
          const push = (1.4 - od) * 0.5;
          m.position.x += (ox / od) * push;
          m.position.z += (oz / od) * push;
        }
      }
      clampToArena(m.position);
      m.position.y = pv.y;
      if (c.wings) {
        c.wings.t += (wings - c.wings.t) * Math.min(1, dt * 6);
        const t = c.wings.t;
        c.wings.pivots.forEach((pw) => {
          pw.rotation.z = pw.userData.side * -(1.3 - t * 1.1);
          pw.scale.x = 0.45 + t * 0.55;
        });
      }
    }

    // 玩家瞬間傳送時（大廳→森林、地獄傳送門），同伴也跟著瞬間過去，不然他們得用走的追上來
    function teleportCompanionsNear(x, z) {
      companions.forEach((c, i) => {
        const a = (i / companions.length) * Math.PI * 2 + rand(-0.4, 0.4);
        const r = rand(2, 4) + companions.length * 0.3;
        c.mesh.position.set(x + Math.cos(a) * r, 0, z + Math.sin(a) * r);
        c.target.copy(c.mesh.position);
      });
      if (verity.state === "follow") verity.mesh.position.set(x + rand(1, 2), 0, z + rand(1, 2));
    }

    const workbenchMesh = createWorkbenchMesh();
    workbenchMesh.position.set(WORKBENCH_POS.x, 0, WORKBENCH_POS.z);
    scene.add(workbenchMesh);

    /* ----- 雪地教堂與附魔台 ----- */
    function createChurchMesh() {
      const g = new THREE.Group();
      const blueMat = new THREE.MeshLambertMaterial({ color: 0x3a6ea8 });
      const blackMat = new THREE.MeshLambertMaterial({ color: 0x0a0a0e });
      const wallMat = new THREE.MeshLambertMaterial({ color: 0xe8eef0 });

      // 主體牆面
      const walls = new THREE.Mesh(new THREE.BoxGeometry(5, 3.2, 6), wallMat);
      walls.position.y = 1.6;
      g.add(walls);

      // 四個角柱：上半藍色、下半黑色
      [
        [-2.4, -2.9],
        [2.4, -2.9],
        [-2.4, 2.9],
        [2.4, 2.9],
      ].forEach(([x, z]) => {
        const lower = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.0, 0.5), blackMat);
        lower.position.set(x, 1.0, z);
        g.add(lower);
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.5), blueMat);
        upper.position.set(x, 2.8, z);
        g.add(upper);
      });

      // 屋頂
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.8, 4), blueMat);
      roof.position.y = 4.1;
      roof.rotation.y = Math.PI / 4;
      g.add(roof);

      // 紅色地毯
      const carpet = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.04, 4.4),
        new THREE.MeshLambertMaterial({ color: 0xa8283a })
      );
      carpet.position.set(0, 0.06, 0);
      g.add(carpet);

      return g;
    }
    function createEnchantTableMesh() {
      const g = new THREE.Group();
      const stoneMat = new THREE.MeshLambertMaterial({ color: 0x2c2f38 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 1.2), stoneMat);
      base.position.y = 0.25;
      g.add(base);
      const bookMat = new THREE.MeshLambertMaterial({ color: 0x6b2fa0 });
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.3), bookMat);
      book.rotation.x = -0.3;
      g.add(book);
      const pageMat = new THREE.MeshBasicMaterial({ color: 0xe8d9b8 });
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.26), pageMat);
      pages.rotation.x = -0.3;
      g.add(pages);
      const glow = new THREE.PointLight(0x9b4de0, 1.6, 8, 2);
      glow.position.set(0, 0.9, 0);
      g.add(glow);
      g.userData.book = book;
      g.userData.pages = pages;
      g.userData.glow = glow;
      return g;
    }
    const churchMesh = createChurchMesh();
    churchMesh.position.set(CHURCH_POS.x, 0, CHURCH_POS.z);
    scene.add(churchMesh);
    const enchantTableMesh = createEnchantTableMesh();
    enchantTableMesh.position.set(CHURCH_POS.x, 0.9, CHURCH_POS.z);
    scene.add(enchantTableMesh);

    // 紅色寶石散落在教堂附近
    function createGemMesh() {
      const g = new THREE.Group();
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshLambertMaterial({ color: 0xd42a3a })
      );
      g.add(gem);
      return g;
    }
    for (let i = 0; i < 5; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(3, 8);
      const mesh = createGemMesh();
      mesh.position.set(CHURCH_POS.x + Math.cos(a) * r, 0.4, CHURCH_POS.z + Math.sin(a) * r);
      scene.add(mesh);
      gemPickups.push({ mesh, seed: rand(0, 10) });
    }

    // 生肉外觀：掉落在地上，可以用橘色準心對準後拿起來
    function createMeatMesh() {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 8, 6),
        new THREE.MeshLambertMaterial({ color: 0xc9584a })
      );
      body.scale.set(1, 0.68, 0.8);
      g.add(body);
      const fat = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 6, 6),
        new THREE.MeshLambertMaterial({ color: 0xe8b3a4 })
      );
      fat.position.set(0.08, 0.08, 0.05);
      fat.scale.set(1, 0.6, 0.6);
      g.add(fat);
      const bone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.32, 6),
        new THREE.MeshLambertMaterial({ color: 0xf3ecd8 })
      );
      bone.rotation.z = Math.PI / 2;
      bone.position.x = -0.24;
      g.add(bone);
      return g;
    }
    function createRoastedMeatMesh() {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0x8a4a2a, roughness: 0.6, metalness: 0.05 })
      );
      body.scale.set(1, 0.68, 0.8);
      g.add(body);
      const char = new THREE.MeshBasicMaterial({ color: 0x2a1810 });
      for (let i = 0; i < 4; i++) {
        const mark = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.02), char);
        mark.position.set(rand(-0.1, 0.1), 0.05, 0.16);
        mark.rotation.z = rand(-0.3, 0.3);
        g.add(mark);
      }
      const bone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.32, 6),
        new THREE.MeshLambertMaterial({ color: 0xf3ecd8 })
      );
      bone.rotation.z = Math.PI / 2;
      bone.position.x = -0.24;
      g.add(bone);
      return g;
    }
    function createRibMesh() {
      const g = new THREE.Group();
      const meatMat = new THREE.MeshStandardMaterial({ color: 0xaa4a3a, roughness: 0.6, metalness: 0.05 });
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 0.16), meatMat);
      g.add(slab);
      const boneMat = new THREE.MeshLambertMaterial({ color: 0xf3ecd8 });
      for (let i = 0; i < 4; i++) {
        const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.46, 6), boneMat);
        rib.rotation.z = Math.PI / 2;
        rib.position.set(0, 0.17 - i * 0.1, 0.09);
        g.add(rib);
      }
      return g;
    }
    function spawnMeatPickup(pos, amount, kind) {
      const mesh = kind === "rib" ? createRibMesh() : createMeatMesh();
      mesh.position.set(pos.x + rand(-0.5, 0.5), 0.35, pos.z + rand(-0.5, 0.5));
      scene.add(mesh);
      meatPickups.push({ mesh, amount, seed: rand(0, 10), kind: kind || "meat" });
    }

    /* ----- 地獄傳送門 / 地獄維度 ----- */
    function createPortalMesh(color) {
      const g = new THREE.Group();
      const frameMat = new THREE.MeshLambertMaterial({ color: 0x1c1210 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.18, 8, 16), frameMat);
      g.add(ring);
      const discMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 20), discMat);
      g.add(disc);
      const glow = new THREE.PointLight(color, 1.6, 10, 2);
      g.add(glow);
      g.userData.disc = disc;
      g.position.y = 1.4;
      return g;
    }
    const hellPortalMesh = createPortalMesh(0xff5a1e);
    hellPortalMesh.position.set(HELL_PORTAL_POS.x, 1.4, HELL_PORTAL_POS.z);
    scene.add(hellPortalMesh);

    // 地獄維度本體（遠離主地圖的獨立區域，靠傳送門瞬間移動過去）
    const hellGround = new THREE.Mesh(
      new THREE.PlaneGeometry(HELL_ZONE.radius * 2 + 30, HELL_ZONE.radius * 2 + 30),
      new THREE.MeshLambertMaterial({ color: 0x9a1c1c })
    );
    hellGround.rotation.x = -Math.PI / 2;
    hellGround.position.set(HELL_ZONE.x, -0.02, HELL_ZONE.z);
    scene.add(hellGround);
    const hellAmbient = new THREE.AmbientLight(0xff4a2a, 0.75);
    hellAmbient.position.set(HELL_ZONE.x, 0, HELL_ZONE.z);
    scene.add(hellAmbient);
    for (let i = 0; i < 10; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(6, HELL_ZONE.radius - 4);
      const rock = createVolcanicRock();
      rock.position.set(HELL_ZONE.x + Math.cos(a) * r, 0, HELL_ZONE.z + Math.sin(a) * r);
      const s = rand(1.2, 2.2);
      rock.scale.set(s, s, s);
      scene.add(rock);
    }
    // 回程傳送門
    const returnPortalMesh = createPortalMesh(0x5ad4ff);
    returnPortalMesh.position.set(HELL_RETURN_PORTAL_POS.x, 1.4, HELL_RETURN_PORTAL_POS.z + 3);
    scene.add(returnPortalMesh);

    // 地獄城堡
    function createHellCastleMesh() {
      const g = new THREE.Group();
      const stoneMat = new THREE.MeshLambertMaterial({ color: 0x1c1a1e });
      const keep = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 7), stoneMat);
      keep.position.y = 2.5;
      g.add(keep);
      [
        [-3.6, -3.6],
        [3.6, -3.6],
        [-3.6, 3.6],
        [3.6, 3.6],
      ].forEach(([x, z]) => {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.1, 6.5, 8), stoneMat);
        tower.position.set(x, 3.25, z);
        g.add(tower);
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(1.2, 1.4, 8),
          new THREE.MeshBasicMaterial({ color: 0xff5a1e })
        );
        cap.position.set(x, 7.2, z);
        g.add(cap);
      });
      return g;
    }
    const hellCastleMesh = createHellCastleMesh();
    hellCastleMesh.position.set(HELL_CASTLE_POS.x, 0, HELL_CASTLE_POS.z);
    scene.add(hellCastleMesh);
    // 城堡裡的高級戰利品
    [
      { type: "advthornchest", ox: 1.5, oz: 0 },
      { type: "infernohelmet", ox: -1.5, oz: 0 },
    ].forEach(({ type, ox, oz }) => {
      const mesh = createArmorMesh(type);
      mesh.position.set(HELL_CASTLE_POS.x + ox, 1, HELL_CASTLE_POS.z + oz);
      scene.add(mesh);
      armorPickups.push({ type, mesh, seed: rand(0, 10) });
    });
    // 地獄維度裡大量的熔岩惡魔（不分晝夜都在）
    for (let i = 0; i < 9; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(8, HELL_ZONE.radius - 5);
      const mesh = createLavaDemonMesh();
      mesh.position.set(HELL_ZONE.x + Math.cos(a) * r, 0, HELL_ZONE.z + Math.sin(a) * r);
      scene.add(mesh);
      hellDemons.push({
        mesh,
        hp: 6,
        speed: 2.6,
        dmg: 20,
        attackCooldown: 0,
        fleeing: false,
        permanent: true,
      });
    }

    /* ----- 洞穴（挖礦系統：十字鎬挖開入口，裡面有骷髏、殭屍與寶箱）----- */
    const CAVE_FOG = new THREE.Color(0x18171c);
    function createSkeletonMesh(withBow) {
      const g = new THREE.Group();
      const boneMat = new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: 0.7, metalness: 0.05 });
      [-0.14, 0.14].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.85, 6), boneMat);
        leg.position.set(x, 0.42, 0);
        g.add(leg);
      });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.22), boneMat);
      torso.position.y = 1.12;
      g.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), boneMat);
      head.position.y = 1.55;
      g.add(head);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2a2a2a });
      [-0.07, 0.07].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat);
        eye.position.set(x, 1.56, 0.16);
        g.add(eye);
      });
      [-0.28, 0.28].forEach((x) => {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 6), boneMat);
        arm.position.set(x, 1.05, 0);
        arm.rotation.z = x < 0 ? 0.3 : -0.3;
        g.add(arm);
      });
      if (withBow) {
        const bowMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.6, metalness: 0.1 });
        const bow = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 6, 10, Math.PI * 1.4), bowMat);
        bow.position.set(0.36, 1.05, 0.12);
        bow.rotation.y = Math.PI / 2;
        g.add(bow);
      } else {
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.3, 5),
          new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: 0.7 })
        );
        handle.position.set(0.4, 1.05, 0.1);
        handle.rotation.z = 0.5;
        g.add(handle);
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.5, 0.03),
          new THREE.MeshStandardMaterial({ color: 0xc8ccd2, roughness: 0.25, metalness: 0.8 })
        );
        blade.position.set(0.58, 1.3, 0.1);
        blade.rotation.z = 0.5;
        g.add(blade);
      }
      return g;
    }
    function createZombieMesh() {
      const g = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0x5c7a4f, roughness: 0.9, metalness: 0 });
      const clothMat = new THREE.MeshStandardMaterial({ color: 0x3a4a5c, roughness: 0.9, metalness: 0 });
      [-0.15, 0.15].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.24), clothMat);
        leg.position.set(x, 0.42, 0);
        g.add(leg);
      });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.3), clothMat);
      torso.position.y = 1.15;
      g.add(torso);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), skinMat);
      head.position.y = 1.62;
      g.add(head);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd8e030 });
      [-0.08, 0.08].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
        eye.position.set(x, 1.63, 0.17);
        g.add(eye);
      });
      [-0.32, 0.32].forEach((x) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.18), skinMat);
        arm.position.set(x, 1.15, 0.24);
        arm.rotation.x = -0.9;
        g.add(arm);
      });
      return g;
    }
    function createCaveEntranceMesh() {
      const g = new THREE.Group();
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b6660, roughness: 0.95, metalness: 0 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(1, 1.8), 0), rockMat);
        rock.position.set(Math.cos(a) * 2.6, rand(0.6, 1.4), Math.sin(a) * 2.6);
        g.add(rock);
      }
      const hole = new THREE.Mesh(
        new THREE.CircleGeometry(1.1, 16),
        new THREE.MeshBasicMaterial({ color: 0x050505 })
      );
      hole.position.set(0, 1.1, -1.4);
      g.add(hole);
      return g;
    }
    function createChestMesh() {
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.7, metalness: 0.05 });
      const metalMat = new THREE.MeshStandardMaterial({ color: 0xc9a04a, roughness: 0.3, metalness: 0.7 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.55), woodMat);
      base.position.y = 0.28;
      g.add(base);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.22, 0.6), woodMat);
      lid.position.y = 0.62;
      g.add(lid);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.58), metalMat);
      band.position.y = 0.5;
      g.add(band);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.08), metalMat);
      lock.position.set(0, 0.42, 0.3);
      g.add(lock);
      return g;
    }

    const caveEntranceMesh = createCaveEntranceMesh();
    caveEntranceMesh.position.set(CAVE_POS.x, 0, CAVE_POS.z);
    caveEntranceMesh.visible = false;
    scene.add(caveEntranceMesh);

    // 洞穴發現後的高空光柱，方便從遠處就能看到入口在哪（不受霧效影響，才能穿透霧看到）
    const caveBeaconMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 60, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x5ac8ff,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        fog: false,
        depthWrite: false,
      })
    );
    caveBeaconMesh.position.set(CAVE_POS.x, 30, CAVE_POS.z);
    caveBeaconMesh.renderOrder = 998;
    caveBeaconMesh.visible = false;
    scene.add(caveBeaconMesh);
    const caveBeaconLight = new THREE.PointLight(0x5ac8ff, 2, 30, 2);
    caveBeaconLight.position.set(CAVE_POS.x, 3, CAVE_POS.z);
    caveBeaconLight.visible = false;
    scene.add(caveBeaconLight);

    const caveGround = new THREE.Mesh(
      new THREE.PlaneGeometry(CAVE_ZONE.radius * 2 + 20, CAVE_ZONE.radius * 2 + 20),
      new THREE.MeshStandardMaterial({ color: 0x2b2a30, roughness: 1 })
    );
    caveGround.rotation.x = -Math.PI / 2;
    caveGround.position.set(CAVE_ZONE.x, -0.02, CAVE_ZONE.z);
    scene.add(caveGround);
    const caveAmbient = new THREE.AmbientLight(0x4a5570, 0.55);
    caveAmbient.position.set(CAVE_ZONE.x, 0, CAVE_ZONE.z);
    scene.add(caveAmbient);
    for (let i = 0; i < 14; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(CAVE_ZONE.radius - 6, CAVE_ZONE.radius - 1);
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(rand(1.4, 2.6), 0),
        new THREE.MeshStandardMaterial({ color: 0x55524f, roughness: 0.95 })
      );
      rock.position.set(CAVE_ZONE.x + Math.cos(a) * r, rand(0.5, 1.5), CAVE_ZONE.z + Math.sin(a) * r);
      scene.add(rock);
    }
    for (let i = 0; i < 8; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(4, CAVE_ZONE.radius - 8);
      const glow = new THREE.PointLight(0x5ac8ff, 0.9, 9, 2);
      glow.position.set(CAVE_ZONE.x + Math.cos(a) * r, 1.2, CAVE_ZONE.z + Math.sin(a) * r);
      scene.add(glow);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.25, 0),
        new THREE.MeshStandardMaterial({ color: 0x5ac8ff, emissive: 0x2a6a9a, roughness: 0.2, metalness: 0.3 })
      );
      crystal.position.copy(glow.position);
      scene.add(crystal);
    }
    // 洞穴回程傳送口
    const caveReturnMesh = createCaveEntranceMesh();
    caveReturnMesh.position.set(CAVE_RETURN_PORTAL_POS.x, 0, CAVE_RETURN_PORTAL_POS.z);
    scene.add(caveReturnMesh);

    let caveChestOpened = false;
    const caveChestMesh = createChestMesh();
    caveChestMesh.position.set(CAVE_ZONE.x + 3, 0, CAVE_ZONE.z + 3);
    scene.add(caveChestMesh);

    let caveSpawned = false;
    function spawnCaveContents() {
      if (caveSpawned) return;
      caveSpawned = true;
      for (let i = 0; i < 5; i++) {
        const a = rand(0, Math.PI * 2);
        const r = rand(6, CAVE_ZONE.radius - 8);
        const withBow = Math.random() < 0.5;
        const mesh = createSkeletonMesh(withBow);
        mesh.position.set(CAVE_ZONE.x + Math.cos(a) * r, 0, CAVE_ZONE.z + Math.sin(a) * r);
        scene.add(mesh);
        skeletons.push({ mesh, hp: 4, speed: 1.9, dmg: 8, attackCooldown: 0, fleeing: false, permanent: true });
      }
      for (let i = 0; i < 5; i++) {
        const a = rand(0, Math.PI * 2);
        const r = rand(6, CAVE_ZONE.radius - 8);
        const mesh = createZombieMesh();
        mesh.position.set(CAVE_ZONE.x + Math.cos(a) * r, 0, CAVE_ZONE.z + Math.sin(a) * r);
        scene.add(mesh);
        zombies.push({ mesh, hp: 6, speed: 1.3, dmg: 10, attackCooldown: 0, fleeing: false, permanent: true });
      }
      pushMessage("洞穴深處傳來骨頭碰撞與腳步拖行的聲音……");
    }


    function createColosseumMesh() {
      const g = new THREE.Group();
      const stoneMat = new THREE.MeshLambertMaterial({ color: 0xd8c49a });
      const wall = new THREE.Mesh(
        new THREE.CylinderGeometry(9, 9.6, 3.2, 20, 1, true),
        stoneMat
      );
      wall.position.y = 1.6;
      g.add(wall);
      const rimMat = new THREE.MeshLambertMaterial({ color: 0xb89a68 });
      const rim = new THREE.Mesh(new THREE.TorusGeometry(9, 0.3, 6, 20), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 3.2;
      g.add(rim);
      return g;
    }
    const colosseumMesh = createColosseumMesh();
    colosseumMesh.position.set(COLOSSEUM_POS.x, 0, COLOSSEUM_POS.z);
    scene.add(colosseumMesh);

    function createMammothMesh() {
      const g = new THREE.Group();
      const furMat = new THREE.MeshLambertMaterial({ color: 0x6b5438 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 3.2), furMat);
      body.position.y = 1.5;
      g.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 1.2), furMat);
      head.position.set(0, 1.9, 1.9);
      g.add(head);
      const tuskMat = new THREE.MeshLambertMaterial({ color: 0xe8ddc8 });
      [-0.35, 0.35].forEach((x) => {
        const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.9, 6), tuskMat);
        tusk.position.set(x, 1.4, 2.5);
        tusk.rotation.x = Math.PI / 2.2;
        g.add(tusk);
      });
      const legMat = furMat;
      [
        [-0.8, 1.1],
        [0.8, 1.1],
        [-0.8, -1.1],
        [0.8, -1.1],
      ].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.6, 6), legMat);
        leg.position.set(x, 0.8, z);
        g.add(leg);
      });
      return g;
    }
    let mammothCooldown = 0;
    function spawnMammoth() {
      // 可以無限召喚：場上已經有長毛象也能繼續叫，也沒有冷卻時間
      const mesh = createMammothMesh();
      mesh.position.set(COLOSSEUM_POS.x + rand(-2.5, 2.5), 0, COLOSSEUM_POS.z + rand(-2.5, 2.5));
      scene.add(mesh);
      mammoths.push({
        mesh,
        hp: 16,
        speed: 2.2,
        dmg: 16,
        attackCooldown: 0,
        fleeing: false,
        permanent: true,
        isMammoth: true,
      });
      pushMessage("長毛象被放進了競技場，準備戰鬥！");
    }
    spawnMammothRef.current = spawnMammoth;

    /* ----- 藍圖建築 ----- */
    function createWallMesh() {
      const g = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: 0x6b4a2f });
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 0.22), mat);
      plank.position.y = 0.75;
      g.add(plank);
      const beamMat = new THREE.MeshLambertMaterial({ color: 0x4a3524 });
      const beam1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.26), beamMat);
      beam1.position.set(0, 0.3, 0);
      g.add(beam1);
      const beam2 = beam1.clone();
      beam2.position.y = 1.2;
      g.add(beam2);
      return g;
    }
    function createSpikeMesh() {
      const g = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.08, 1.1),
        new THREE.MeshLambertMaterial({ color: 0x4a3524 })
      );
      base.position.y = 0.04;
      g.add(base);
      const spikeMat = new THREE.MeshLambertMaterial({ color: 0x9aa1a6 });
      for (let i = 0; i < 5; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.5, 5), spikeMat);
        spike.position.set(rand(-0.4, 0.4), 0.28, rand(-0.4, 0.4));
        g.add(spike);
      }
      return g;
    }
    function createTowerMesh() {
      const g = new THREE.Group();
      const woodMat = new THREE.MeshLambertMaterial({ color: 0x5c4230 });
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.4, 6), woodMat);
      post.position.y = 1.2;
      g.add(post);
      const platform = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.9), woodMat);
      platform.position.y = 2.35;
      g.add(platform);
      const bowMat = new THREE.MeshLambertMaterial({ color: 0x8a8f94 });
      const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5), bowMat);
      bow.rotation.z = Math.PI / 2;
      bow.position.y = 2.55;
      g.add(bow);
      return g;
    }
    function createCauldronMesh() {
      const g = new THREE.Group();
      const legMat = new THREE.MeshLambertMaterial({ color: 0x2b2b2b });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 5), legMat);
        leg.position.set(Math.cos(a) * 0.35, 0.2, Math.sin(a) * 0.35);
        leg.rotation.z = Math.cos(a) * 0.3;
        leg.rotation.x = Math.sin(a) * -0.3;
        g.add(leg);
      }
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshLambertMaterial({ color: 0x1c1c1c }));
      pot.scale.set(1, 0.75, 1);
      pot.position.y = 0.62;
      g.add(pot);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.05, 6, 12),
        new THREE.MeshLambertMaterial({ color: 0x3a3a3a })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.92;
      g.add(rim);
      const liquid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12),
        new THREE.MeshLambertMaterial({ color: 0x5a8bd6, transparent: true, opacity: 0.85 })
      );
      liquid.name = "liquid";
      liquid.position.y = 0.8;
      liquid.visible = false;
      g.add(liquid);
      return g;
    }

    function makeGhostFromMesh(realMesh) {
      const ghost = realMesh.clone(true);
      const ghostMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.5 });
      ghost.traverse((child) => {
        if (child.isMesh) child.material = ghostMat;
      });
      return ghost;
    }

    const structureBuilders = { wall: createWallMesh, spike: createSpikeMesh, tower: createTowerMesh, cauldron: createCauldronMesh };
    let ghostMesh = null;
    let placing = null; // { type, cost }

    function updateGhostPosition() {
      if (!ghostMesh) return;
      const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, rig.rotation.y, 0));
      const pos = rig.position.clone().addScaledVector(forward, 4.2);
      pos.y = 0;
      ghostMesh.position.copy(pos);
      ghostMesh.rotation.y = rig.rotation.y;
    }

    function startPlacing(type) {
      if (world.ended || !activeRef.current) return;
      const bp = BLUEPRINTS.find((b) => b.type === type);
      if (!bp) return;
      if (stats.wood < bp.cost) {
        pushMessage("柴薪不夠，無法建造。");
        return;
      }
      if (ghostMesh) {
        scene.remove(ghostMesh);
        ghostMesh = null;
      }
      const builder = structureBuilders[type];
      ghostMesh = makeGhostFromMesh(builder());
      scene.add(ghostMesh);
      placing = { type, cost: bp.cost };
      setPlacingType(type);
      setCraftOpen(false);
      updateGhostPosition();
    }
    startPlacingRef.current = startPlacing;

    function cancelPlacing() {
      if (!placing) return;
      if (ghostMesh) {
        scene.remove(ghostMesh);
        ghostMesh = null;
      }
      placing = null;
      setPlacingType(null);
      pushMessage("取消了建造。");
    }
    cancelPlaceRef.current = cancelPlacing;

    function confirmPlacing() {
      if (!placing || world.ended || !activeRef.current) return;
      if (stats.wood < placing.cost) {
        pushMessage("柴薪不夠了。");
        cancelPlacing();
        return;
      }
      stats.wood -= placing.cost;
      const builder = structureBuilders[placing.type];
      const mesh = builder();
      mesh.position.copy(ghostMesh.position);
      mesh.rotation.y = ghostMesh.rotation.y;
      scene.add(mesh);
      const entry = { mesh, cooldown: 0 };
      if (placing.type === "wall") walls.push(entry);
      else if (placing.type === "spike") spikes.push(entry);
      else if (placing.type === "cauldron") cauldrons.push({ mesh, hasWater: false });
      else towers.push(entry);
      const bp = BLUEPRINTS.find((b) => b.type === placing.type);
      pushMessage(`建好了${bp ? bp.name : "建築"}。`);
      scene.remove(ghostMesh);
      ghostMesh = null;
      placing = null;
      setPlacingType(null);
    }
    confirmPlaceRef.current = confirmPlacing;

    function craftWeapon(type) {
      if (world.ended || !activeRef.current) return;
      const recipe = CRAFT_WEAPONS.find((r) => r.type === type);
      if (!recipe) return;
      const costType = recipe.costType || "wood";
      const have = costType === "stone" ? stats.stone : stats.wood;
      if (have < recipe.cost) {
        pushMessage(costType === "stone" ? "石頭不夠，無法合成。" : "柴薪不夠，無法合成。");
        return;
      }
      if (costType === "stone") stats.stone -= recipe.cost;
      else stats.wood -= recipe.cost;
      if (!world.owned.includes(type)) world.owned.push(type);
      world.equipped = { ...WEAPONS[type] };
      updateHeldWeapon();
      SFX.craft();
      pushMessage(`合成了 ${recipe.name}。`);
    }
    craftWeaponRef.current = craftWeapon;

    function addEnchantGlow(parentMesh) {
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xb060f0, transparent: true, opacity: 0.55 })
      );
      glow.userData.isEnchantGlow = true;
      parentMesh.add(glow);
      return glow;
    }

    function enchantWeapon() {
      if (world.ended || !activeRef.current) return;
      const key = world.equipped.key;
      if (key === "fists") {
        pushMessage("徒手沒辦法附魔。");
        return;
      }
      if (world.weaponEnchants[key]) {
        pushMessage("這把武器已經附上火焰了。");
        return;
      }
      if (stats.gems < GEM_WEAPON_COST) {
        pushMessage("紅色寶石不夠，無法附魔。");
        return;
      }
      stats.gems -= GEM_WEAPON_COST;
      world.weaponEnchants[key] = true;
      updateHeldWeapon();
      pushMessage(`${world.equipped.name} 附上了火焰！攻擊會讓敵人燒起來。`);
    }
    enchantWeaponRef.current = enchantWeapon;

    function enchantArmor(slot) {
      if (world.ended || !activeRef.current) return;
      if (!world.armor[slot]) {
        pushMessage("那個部位還沒有裝備可以附魔。");
        return;
      }
      if (world.armorEnchants[slot] >= 1) {
        pushMessage("這件裝備已經附過魔了。");
        return;
      }
      if (stats.gems < GEM_ARMOR_COST) {
        pushMessage("紅色寶石不夠，無法附魔。");
        return;
      }
      stats.gems -= GEM_ARMOR_COST;
      world.armorEnchants[slot] = 1;
      updateBodyArmor();
      pushMessage(`${world.armor[slot].name} 附上了 Protection 一級！`);
    }
    enchantArmorRef.current = enchantArmor;

    function selectClass(cls) {
      if (world.ended || !activeRef.current) return;
      if (stats.coins < 1) {
        pushMessage("藍色金幣不夠，還沒辦法選職業。");
        return;
      }
      stats.coins -= 1;
      // 重置前一個職業的加成
      world.classSpeedMult = 1;
      world.classDmgMult = 1;
      world.maxHealth = 100;
      world.playerClass = cls;
      if (cls === "assassin") {
        world.classSpeedMult = 1.3;
        pushMessage("成為了刺客！移動速度提升了。");
      } else if (cls === "healer") {
        world.maxHealth = 130;
        stats.health = clamp(stats.health + 30, 0, world.maxHealth);
        pushMessage("成為了醫療師！最大體力提升了。");
      } else if (cls === "warrior") {
        world.classDmgMult = 1.3;
        pushMessage("成為了戰士！攻擊力提升了。");
      } else if (cls === "alien") {
        if (!world.owned.includes("alienpistol")) world.owned.push("alienpistol");
        world.equipped = { ...WEAPONS.alienpistol };
        updateHeldWeapon();
        pushMessage("成為了外星人！獲得了高能手槍。");
      }
    }
    selectClassRef.current = selectClass;

    /* ----- 互動 / 攻擊 ----- */
    function pushMessage(text) {
      pushMessageRef.current(text);
    }

    const GRAB_RANGE = 16;
    function tryGrabMeat() {
      if (meatPickups.length === 0) return;
      raycaster.setFromCamera({ x: 0, y: 0 }, camera);
      const meshes = meatPickups.map((mp) => mp.mesh);
      const hits = raycaster.intersectObjects(meshes, true);
      if (hits.length === 0) return;
      let hitGroup = hits[0].object;
      while (hitGroup.parent && !meatPickups.some((mp) => mp.mesh === hitGroup)) {
        hitGroup = hitGroup.parent;
      }
      const found = meatPickups.find((mp) => mp.mesh === hitGroup);
      if (!found || hits[0].distance > GRAB_RANGE) return;
      const idx = meatPickups.indexOf(found);
      if (idx >= 0) meatPickups.splice(idx, 1);
      world.carryTarget = found;
      pushMessage(found.kind === "rib" ? "拿起了長毛象肋排，帶著它走吧！再按一次拾取就能收進物品欄。" : "拿起了生肉，帶著它走吧！再按一次拾取就能收進物品欄。");
    }

    function interact() {
      if (world.ended || !activeRef.current || world.spectator) return;

      // 地上的 Verity：走到旁邊按 E 把他撿起來
      if (verity.state === "placed" && verityNearHorizontal(3)) {
        pickUpVerity();
        return;
      }

      // 正在扛著生肉或肋排：再按一次拾取，把它收進物品欄
      if (world.carryTarget) {
        const isRib = world.carryTarget.kind === "rib";
        if (isRib) {
          stats.ribs += world.carryTarget.amount;
          if (!world.owned.includes("ribs")) world.owned.push("ribs");
        } else {
          stats.meat += world.carryTarget.amount;
        }
        disposeMesh(world.carryTarget.mesh);
        scene.remove(world.carryTarget.mesh);
        pushMessage(
          isRib
            ? `把長毛象肋排收進了物品欄，獲得 ${world.carryTarget.amount} 塊肋排。`
            : `把生肉收進了物品欄，獲得 ${world.carryTarget.amount} 塊生肉。`
        );
        world.carryTarget = null;
        return;
      }

      // 大廳：職業店
      if (world.inLobby) {
        const careerDist = rig.position.distanceTo(careerShopMesh.position);
        if (careerDist < 3.6) {
          setClassOpen(true);
          return;
        }
        // 大廳：紅色方塊 → 開啟 PVP 競技場
        if (!world.pvp && Math.hypot(rig.position.x - pvpPadMesh.position.x, rig.position.z - pvpPadMesh.position.z) < 2.0) {
          startPvp();
          return;
        }
        // 大廳：踏上其中一個方塊，開始倒數傳送到森林
        if (world.countdown <= 0) {
          for (let i = 0; i < lobbyBlockMeshes.length; i++) {
            if (rig.position.distanceTo(lobbyBlockMeshes[i].position) < 2.2) {
              world.countdown = COUNTDOWN_SECONDS;
              world.countingBlock = i;
              pushMessage("開始倒數，10 秒後會被傳送到森林裡……");
              return;
            }
          }
        }
      }

      // 建造模式中：E 鍵/拾取鍵＝確認放置
      if (placing) {
        confirmPlacing();
        return;
      }

      // 靠近火堆時優先烤肉，其次補充燃料
      const fireDist = Math.hypot(rig.position.x, rig.position.z);
      if (fireDist < 3 && stats.meat > 0) {
        stats.meat -= 1;
        stats.roastedMeat += 1;
        if (!world.owned.includes("roastedmeat")) world.owned.push("roastedmeat");
        SFX.fuel();
        pushMessage("把生肉架在火上烤熟了，烤肉放進了武器欄裡，想吃的時候再吃。");
        return;
      }
      if (fireDist < 3 && world.fireFuel < 96) {
        if (stats.wood < 5) {
          pushMessage("柴薪不夠了，至少需要 5 根才能加進營火。");
          return;
        }
        stats.wood -= 5;
        world.fireFuel = Math.min(100, world.fireFuel + 30);
        drawFuelBar(world.fireFuel);
        fuelBarLastDrawn = world.fireFuel;
        SFX.fuel();
        pushMessage("把柴薪加進營火，火燒得更旺了！");
        return;
      }

      // 池塘旁的鐵桶：打水
      const bucketDist = rig.position.distanceTo(bucketMesh.position);
      if (bucketDist < 2.6) {
        if (world.carryingWater) {
          pushMessage("水桶已經裝滿水了，先去把它倒進大鍋裡吧。");
        } else {
          world.carryingWater = true;
          SFX.pickup();
          pushMessage("用鐵桶打了一桶水，準備帶去大鍋那裡。");
        }
        return;
      }

      // 池塘：直接喝水解渴
      const pondDrinkDist = Math.hypot(rig.position.x - POND_POS.x, rig.position.z - POND_POS.z);
      if (pondDrinkDist < 7) {
        if (stats.thirst >= 100) {
          pushMessage("已經不渴了，先不用喝水。");
        } else {
          stats.thirst = 100;
          SFX.drink();
          pushMessage("蹲下來喝了幾口池塘的水，感覺舒暢多了！");
        }
        return;
      }

      // 大鍋：倒水、丟肉煮湯
      let nearCauldron = null;
      cauldrons.forEach((c) => {
        if (rig.position.distanceTo(c.mesh.position) < 3) nearCauldron = c;
      });
      if (nearCauldron) {
        if (!nearCauldron.hasWater) {
          if (world.carryingWater) {
            nearCauldron.hasWater = true;
            world.carryingWater = false;
            const liquid = nearCauldron.mesh.getObjectByName("liquid");
            if (liquid) liquid.visible = true;
            SFX.fuel();
            pushMessage("把水桶裡的水倒進了大鍋裡。");
          } else {
            pushMessage("大鍋是空的，需要先去鐵桶那裡打一桶水過來。");
          }
        } else if (stats.meat < 1) {
          pushMessage("鍋裡已經有水了，但沒有生肉可以丟進去。");
        } else {
          stats.meat -= 1;
          stats.soup += 7;
          if (!world.owned.includes("soup")) world.owned.push("soup");
          nearCauldron.hasWater = false;
          const liquid = nearCauldron.mesh.getObjectByName("liquid");
          if (liquid) liquid.visible = false;
          SFX.craft();
          pushMessage("把生肉丟進大鍋裡煮成了熱湯！獲得了 7 碗熱湯，放進了武器欄裡。");
        }
        return;
      }

      // 靠近工作台時開啟合成／建造面板
      const workbenchDist = rig.position.distanceTo(workbenchMesh.position);
      if (workbenchDist < 3.4) {
        setCraftOpen(true);
        return;
      }

      // 靠近附魔台時開啟附魔面板
      const enchantDist = rig.position.distanceTo(enchantTableMesh.position);
      if (enchantDist < 3.6) {
        setEnchantOpen(true);
        return;
      }

      // 傳送門
      if (rig.position.distanceTo(hellPortalMesh.position) < 2.6) {
        rig.position.set(HELL_ZONE.x, rig.position.y, HELL_ZONE.z + 4);
        teleportCompanionsNear(HELL_ZONE.x, HELL_ZONE.z + 4);
        pushMessage("穿過傳送門，來到了地獄維度……");
        return;
      }
      if (rig.position.distanceTo(returnPortalMesh.position) < 2.6) {
        rig.position.set(MAIN_RETURN_POS.x, rig.position.y, MAIN_RETURN_POS.z);
        teleportCompanionsNear(MAIN_RETURN_POS.x, MAIN_RETURN_POS.z);
        pushMessage("穿過傳送門，回到了原本的森林。");
        return;
      }

      // 洞穴入口：需要挖礦時偶然發現，且身上要有十字鎬才能挖開入口進去
      if (world.caveFound && rig.position.distanceTo(caveEntranceMesh.position) < 3.4) {
        if (caveChestOpened) {
          pushMessage("沒東西了，回去吧！");
          return;
        }
        if (!world.owned.includes("woodpickaxe") && !world.owned.includes("stonepickaxe")) {
          pushMessage("入口被石頭擋住了，需要有十字鎬才能挖開。");
          return;
        }
        rig.position.set(CAVE_ZONE.x, rig.position.y, CAVE_ZONE.z + 4);
        teleportCompanionsNear(CAVE_ZONE.x, CAVE_ZONE.z + 4);
        spawnCaveContents();
        SFX.doorOpen();
        pushMessage("用十字鎬挖開了洞穴入口，走了進去……");
        return;
      }
      if (rig.position.distanceTo(caveReturnMesh.position) < 3.4) {
        rig.position.set(CAVE_EXIT_POS.x, rig.position.y, CAVE_EXIT_POS.z);
        teleportCompanionsNear(CAVE_EXIT_POS.x, CAVE_EXIT_POS.z);
        SFX.doorOpen();
        pushMessage("順著原路爬出了洞穴，回到了森林裡。");
        return;
      }
      // 洞穴寶箱：開出全套鑽石裝或全套黃金裝其中一種
      if (rig.position.distanceTo(caveChestMesh.position) < 3) {
        if (caveChestOpened) {
          pushMessage("這個寶箱已經被打開過了，裡面空空如也。");
          return;
        }
        caveChestOpened = true;
        SFX.chest();
        const isDiamond = Math.random() < 0.5;
        if (isDiamond) {
          world.armor.helmet = { ...ARMORS.diamondhelmet };
          world.armor.chest = { ...ARMORS.diamondchest };
          world.armor.legs = { ...ARMORS.diamondlegs };
          if (!world.owned.includes("diamondsword")) world.owned.push("diamondsword");
          world.equipped = { ...WEAPONS.diamondsword };
          pushMessage("打開了寶箱！裡面是一整套鑽石裝備和鑽石劍！");
        } else {
          world.armor.helmet = { ...ARMORS.goldhelmet };
          world.armor.chest = { ...ARMORS.goldchest };
          world.armor.legs = { ...ARMORS.goldlegs };
          if (!world.owned.includes("goldsword")) world.owned.push("goldsword");
          world.equipped = { ...WEAPONS.goldsword };
          pushMessage("打開了寶箱！裡面是一整套黃金裝備和黃金劍！");
        }
        updateBodyArmor();
        updateHeldWeapon();
        const lid = caveChestMesh.children[1];
        if (lid) lid.rotation.x = -1.1;
        setTimeout(() => {
          if (world.ended) return;
          rig.position.set(CAVE_EXIT_POS.x, rig.position.y, CAVE_EXIT_POS.z);
          teleportCompanionsNear(CAVE_EXIT_POS.x, CAVE_EXIT_POS.z);
          SFX.doorOpen();
          pushMessage("帶著寶藏，一轉眼就回到了森林裡。");
        }, 1500);
        return;
      }

      // 羅馬競技場：呼叫長毛象
      if (rig.position.distanceTo(colosseumMesh.position) < 10) {
        spawnMammoth();
        return;
      }

      // 靠近商人時開啟交易（只在白天出現）
      if (world.phase === "day") {
        const merchantDist = rig.position.distanceTo(merchantMesh.position);
        if (merchantDist < 3.4) {
          setShopOpen(true);
          return;
        }
      }

      let nearest = null;
      let nearestDist = INTERACT_RANGE;
      resourceNodes.forEach((n) => {
        if (!n.active) return;
        const d = rig.position.distanceTo(n.mesh.position);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = { kind: "resource", node: n };
        }
      });
      weaponPickups.forEach((p) => {
        const d = rig.position.distanceTo(p.mesh.position);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = { kind: "weapon", node: p };
        }
      });
      armorPickups.forEach((a) => {
        const d = rig.position.distanceTo(a.mesh.position);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = { kind: "armor", node: a };
        }
      });
      gemPickups.forEach((gp) => {
        const d = rig.position.distanceTo(gp.mesh.position);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = { kind: "gem", node: gp };
        }
      });
      if (!nearest) {
        // 沒有其他可拾取的東西在附近時，改用橘色準心對準遠處的生肉來拿取
        tryGrabMeat();
        return;
      }
      if (nearest.kind === "gem") {
        const idx = gemPickups.indexOf(nearest.node);
        if (idx >= 0) gemPickups.splice(idx, 1);
        disposeMesh(nearest.node.mesh);
        scene.remove(nearest.node.mesh);
        stats.gems += 1;
        pushMessage("撿到了一顆紅色寶石。");
        return;
      }
      if (nearest.kind === "resource") {
        const n = nearest.node;
        if (n.type === "wood") {
          const amt = Math.round(rand(4, 9));
          stats.wood += amt;
          SFX.pickup();
          pushMessage(`撿到了 ${amt} 份柴薪。`);
        } else if (n.type === "stone") {
          if (!world.equipped.mine) {
            pushMessage("需要裝備十字鎬才能挖石頭。");
            return;
          }
          const amt = Math.round(rand(3, 6));
          stats.stone += amt;
          SFX.mine();
          pushMessage(`挖到了 ${amt} 份石頭。`);
          if (!world.caveFound && Math.random() < 0.95) {
            world.caveFound = true;
            caveEntranceMesh.visible = true;
            caveBeaconMesh.visible = true;
            caveBeaconLight.visible = true;
            SFX.levelUp();
            pushMessage("挖石頭的時候，意外挖穿了一個洞穴入口！天空中出現了一道藍色光柱，那就是入口的方向，順著光柱走過去吧！");
          }
        } else {
          const amt = Math.round(rand(3, 7));
          stats.food += amt;
          SFX.pickup();
          pushMessage(`採到了 ${amt} 份食物。`);
        }
        n.active = false;
        n.mesh.visible = false;
        n.respawnAt = world.elapsed + RESPAWN_SECONDS;
      } else if (nearest.kind === "weapon") {
        const w = WEAPONS[nearest.node.type];
        world.equipped = { ...w };
        if (!world.owned.includes(nearest.node.type)) world.owned.push(nearest.node.type);
        disposeMesh(nearest.node.mesh);
        scene.remove(nearest.node.mesh);
        const idx = weaponPickups.indexOf(nearest.node);
        if (idx >= 0) weaponPickups.splice(idx, 1);
        SFX.equip();
        pushMessage(`裝備了 ${w.name}（攻擊力 ${w.dmg}）。`);
        updateHeldWeapon();
      } else {
        const a = ARMORS[nearest.node.type];
        world.armor[a.slot] = { ...a };
        disposeMesh(nearest.node.mesh);
        scene.remove(nearest.node.mesh);
        const idx = armorPickups.indexOf(nearest.node);
        if (idx >= 0) armorPickups.splice(idx, 1);
        SFX.equip();
        pushMessage(`穿上了 ${a.name}。`);
        updateBodyArmor();
      }
    }

    function equipWeapon(key) {
      if (world.ended || !activeRef.current) return;
      if (!world.owned.includes(key)) return;
      world.equipped = { ...WEAPONS[key] };
      SFX.click();
      pushMessage(`換上了 ${WEAPONS[key].name}。`);
      updateHeldWeapon();
    }
    equipRef.current = equipWeapon;

    function cycleWeapon() {
      if (world.ended || !activeRef.current) return;
      const idx = world.owned.indexOf(world.equipped.key);
      const next = world.owned[(idx + 1) % world.owned.length];
      equipWeapon(next);
    }
    cycleRef.current = cycleWeapon;

    function eatMeatRaw() {
      if (world.ended || !activeRef.current || stats.meat <= 0) return;
      stats.meat -= 1;
      stats.food = clamp(stats.food + 2, 0, 999);
      stats.sanity = clamp(stats.sanity - 2);
      SFX.eat();
      pushMessage("生吃了一塊肉，勉強止住飢餓，但感覺不太舒服。");
    }
    eatMeatRef.current = eatMeatRaw;

    function drinkSoup() {
      if (world.ended || !activeRef.current || world.spectator) return;
      if (stats.soup <= 0) {
        pushMessage("湯已經喝完了。");
        return;
      }
      stats.soup -= 1;
      stats.food += 57;
      SFX.drink();
      pushMessage("咕嚕咕嚕喝了一碗熱湯，感覺飽足多了！");
      if (stats.soup <= 0) {
        const idx = world.owned.indexOf("soup");
        if (idx >= 0) world.owned.splice(idx, 1);
        if (world.equipped.key === "soup") {
          world.equipped = { ...WEAPONS.fists };
          updateHeldWeapon();
        }
        pushMessage("湯喝完了。");
      }
    }
    drinkSoupRef.current = drinkSoup;

    function eatRoastedMeat() {
      if (world.ended || !activeRef.current || world.spectator) return;
      if (stats.roastedMeat <= 0) {
        pushMessage("烤肉已經吃完了。");
        return;
      }
      stats.roastedMeat -= 1;
      stats.food += 4;
      stats.health = clamp(stats.health + 2, 0, world.maxHealth);
      SFX.eat();
      pushMessage("大口吃掉了一塊烤肉，補充了不少體力。");
      if (stats.roastedMeat <= 0) {
        const idx = world.owned.indexOf("roastedmeat");
        if (idx >= 0) world.owned.splice(idx, 1);
        if (world.equipped.key === "roastedmeat") {
          world.equipped = { ...WEAPONS.fists };
          updateHeldWeapon();
        }
        pushMessage("烤肉吃完了。");
      }
    }
    eatRoastedMeatRef.current = eatRoastedMeat;

    function eatRibs() {
      if (world.ended || !activeRef.current || world.spectator) return;
      if (stats.ribs <= 0) {
        pushMessage("肋排已經吃完了。");
        return;
      }
      stats.ribs -= 1;
      stats.food += 10;
      stats.health = clamp(stats.health + 5, 0, world.maxHealth);
      SFX.eat();
      pushMessage("啃了一塊長毛象肋排，份量十足，補充了大量體力！");
      if (stats.ribs <= 0) {
        const idx = world.owned.indexOf("ribs");
        if (idx >= 0) world.owned.splice(idx, 1);
        if (world.equipped.key === "ribs") {
          world.equipped = { ...WEAPONS.fists };
          updateHeldWeapon();
        }
        pushMessage("肋排吃完了。");
      }
    }
    eatRibsRef.current = eatRibs;

    function roastAllMeat() {
      if (world.ended || !activeRef.current || world.spectator) return;
      if (Math.hypot(rig.position.x, rig.position.z) >= 3) {
        pushMessage("要走到營火旁邊才能烤肉。");
        return;
      }
      if (stats.meat <= 0) {
        pushMessage("身上沒有生肉可以烤。");
        return;
      }
      const amt = stats.meat;
      stats.meat = 0;
      stats.roastedMeat += amt;
      if (!world.owned.includes("roastedmeat")) world.owned.push("roastedmeat");
      SFX.fuel();
      pushMessage(`把 ${amt} 塊生肉全部烤熟了！烤肉放進了武器欄裡。`);
    }
    roastAllRef.current = roastAllMeat;

    function buyItem(type) {
      if (world.ended || !activeRef.current) return;
      if (world.phase !== "day") {
        pushMessage("商人晚上不會出現。");
        return;
      }
      const dist = rig.position.distanceTo(merchantMesh.position);
      if (dist > 4) {
        pushMessage("離商人太遠了。");
        return;
      }
      const item = SHOP_ITEMS.find((i) => i.type === type);
      if (!item) return;
      if (stats.wood < item.cost) {
        pushMessage("柴薪不夠，無法向商人購買。");
        return;
      }
      if (item.kind === "gear" && item.type === "elytra" && world.hasElytra) {
        pushMessage("你已經有翹翅了。");
        return;
      }
      if (item.kind === "blueprint") {
        // 大鍋：跟工作台的建築藍圖一樣是「選地方放置」，柴薪會在真正放下去的時候才扣，這裡不重複扣
        setShopOpen(false);
        startPlacing(type);
        SFX.craft();
        pushMessage(`向商人買了 ${item.name}，選個地方放下去吧！`);
        return;
      }
      stats.wood -= item.cost;
      if (item.kind === "gear") {
        if (type === "elytra") {
          world.hasElytra = true;
          elytraGroup.visible = true;
          pushMessage("買到了翹翅！跳起來之後，在空中再按一次跳躍就能飛起來。");
        }
      } else if (item.kind === "weapon") {
        if (!world.owned.includes(type)) world.owned.push(type);
        world.equipped = { ...WEAPONS[type] };
        updateHeldWeapon();
      } else {
        const a = ARMORS[type];
        world.armor[a.slot] = { ...a };
        updateBodyArmor();
      }
      SFX.coin();
      pushMessage(`向商人買了 ${item.name}。`);
    }
    buyRef.current = buyItem;

    function spawnTracer(origin, endPoint) {
      const dir = new THREE.Vector3().subVectors(endPoint, origin);
      const length = dir.length();
      if (length < 0.05) return;
      const mat = new THREE.MeshBasicMaterial({ color: 0x5fd8ff, transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, length, 6), mat);
      mesh.position.copy(origin).addScaledVector(dir, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      scene.add(mesh);
      tracers.push({ mesh, life: 0.18, maxLife: 0.18 });
    }

    const HOSTILE_TAG_PAIRS = [
      [wolves, "wolf"],
      [cultists, "cultist"],
      [alphas, "alpha"],
      [polarBears, "polarbear"],
      [lavaDemons, "lavademon"],
      [hellDemons, "lavademon"],
      [mammoths, "mammoth"],
      [cultKings, "cultking"],
      [sheep, "sheep"],
      [pigs, "pig"],
      [deer, "deer"],
      [monsterVerities, "monsterverity"],
      [skeletons, "skeleton"],
      [zombies, "zombie"],
      [companions, "companion"],
    ];

    function fireGun() {
      const ndcX = aimPosRef.current.x * 2 - 1;
      const ndcY = -(aimPosRef.current.y * 2 - 1);
      raycaster.setFromCamera({ x: ndcX, y: ndcY }, camera);
      const meshToInfo = new Map();
      const meshes = [];
      HOSTILE_TAG_PAIRS.forEach(([list, tag]) => {
        list.forEach((e) => {
          if (e.fleeing) return;
          meshes.push(e.mesh);
          meshToInfo.set(e.mesh, { entity: e, list, tag });
        });
      });
      const origin = new THREE.Vector3();
      camera.getWorldPosition(origin);
      let target = null;
      let targetList = null;
      let targetTag = "";
      let endPoint = origin.clone().addScaledVector(raycaster.ray.direction, world.equipped.range);
      if (meshes.length > 0) {
        const hits = raycaster.intersectObjects(meshes, true);
        for (const hit of hits) {
          let obj = hit.object;
          while (obj && !meshToInfo.has(obj)) obj = obj.parent;
          if (obj && meshToInfo.has(obj)) {
            const dist = origin.distanceTo(hit.point);
            if (dist <= world.equipped.range) {
              const info = meshToInfo.get(obj);
              target = info.entity;
              targetList = info.list;
              targetTag = info.tag;
              endPoint = hit.point.clone();
            }
            break;
          }
        }
      }
      spawnTracer(origin, endPoint);
      return { target, targetList, targetTag };
    }

    /* ----- 煉獄長矛：按攻擊往前衝刺刺人，按住蓄力可以衝更遠 ----- */
    function clampPlayerToZones() {
      if (world.pvp) {
        clampToArena(rig.position);
        return;
      }
      if (world.inLobby) {
        const d = Math.hypot(rig.position.x - LOBBY_POS.x, rig.position.z - LOBBY_POS.z);
        if (d > 15) {
          const k = 15 / d;
          rig.position.x = LOBBY_POS.x + (rig.position.x - LOBBY_POS.x) * k;
          rig.position.z = LOBBY_POS.z + (rig.position.z - LOBBY_POS.z) * k;
        }
        return;
      }
      const dh = Math.hypot(rig.position.x - HELL_ZONE.x, rig.position.z - HELL_ZONE.z);
      const dc = Math.hypot(rig.position.x - CAVE_ZONE.x, rig.position.z - CAVE_ZONE.z);
      if (dh < HELL_ZONE.radius + 20) {
        if (dh > HELL_ZONE.radius) {
          const k = HELL_ZONE.radius / dh;
          rig.position.x = HELL_ZONE.x + (rig.position.x - HELL_ZONE.x) * k;
          rig.position.z = HELL_ZONE.z + (rig.position.z - HELL_ZONE.z) * k;
        }
      } else if (dc < CAVE_ZONE.radius + 20) {
        if (dc > CAVE_ZONE.radius) {
          const k = CAVE_ZONE.radius / dc;
          rig.position.x = CAVE_ZONE.x + (rig.position.x - CAVE_ZONE.x) * k;
          rig.position.z = CAVE_ZONE.z + (rig.position.z - CAVE_ZONE.z) * k;
        }
      } else {
        const d = Math.hypot(rig.position.x, rig.position.z);
        if (d > BOUNDARY_R) {
          const k = BOUNDARY_R / d;
          rig.position.x *= k;
          rig.position.z *= k;
        }
      }
    }
    function startInfernoDash(chargeSec) {
      const f = Math.min(1, chargeSec / 1.4);
      const dist = 7 + f * 15;
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, rig.rotation.y, 0));
      world.dash = { dx: dir.x, dz: dir.z, left: dist, f, hit: new Set() };
      swingT = 1;
      SFX.swing();
      if (f > 0.5) pushMessage("蓄力完成！煉獄長矛帶著你猛衝出去！");
    }
    function attackPress() {
      if (world.ended || !activeRef.current || world.spectator) return;
      if (placing || !world.equipped.dash) {
        attack();
        return;
      }
      if (world.dash) return;
      world.charging = true;
      world.chargeT = 0;
    }
    function attackRelease() {
      if (!world.charging) return;
      world.charging = false;
      if (!world.equipped.dash || world.ended || !activeRef.current || world.spectator) {
        world.chargeT = 0;
        return;
      }
      startInfernoDash(world.chargeT);
      world.chargeT = 0;
    }

    function tryChopTree() {
      if (!world.equipped.axe) return;
      const forward = _treeForward.set(0, 0, -1).applyEuler(_moveEuler.set(0, rig.rotation.y, 0));
      let best = null;
      let bestDist = world.equipped.range;
      choppableTrees.forEach((t) => {
        const toT = _treeDir.subVectors(t.mesh.position, rig.position);
        const dist = toT.length();
        if (dist > world.equipped.range) return;
        toT.y = 0;
        toT.normalize();
        if (forward.dot(toT) < 0.5) return;
        if (dist < bestDist + 0.001) {
          bestDist = dist;
          best = t;
        }
      });
      if (!best) return;
      swingT = 1;
      SFX.chop();
      best.hp -= 1;
      if (best.hp <= 0) {
        disposeMesh(best.mesh);
        scene.remove(best.mesh);
        const idx = choppableTrees.indexOf(best);
        if (idx >= 0) choppableTrees.splice(idx, 1);
        stats.wood += 7;
        stats.food += 2;
        SFX.pickup();
        pushMessage("把樹砍倒了！獲得了 7 根柴薪和 2 顆蘋果。");
      } else {
        pushMessage("咚！朝樹幹用力砍了一斧頭，樹晃了一下。");
      }
    }

    function attack() {
      if (world.ended || !activeRef.current || world.spectator) return;
      if (placing) {
        cancelPlacing();
        return;
      }
      if (world.equipped.block) {
        blockT = 0.6;
        SFX.block();
        pushMessage("舉起盾牌防禦！");
        return;
      }
      if (world.equipped.drink) {
        if (stats.soup <= 0) {
          pushMessage("湯已經喝完了。");
          return;
        }
        stats.soup -= 1;
        stats.food += 57;
        SFX.drink();
        pushMessage("咕嚕咕嚕喝了一碗熱湯，感覺飽足多了！");
        if (stats.soup <= 0) {
          const idx = world.owned.indexOf("soup");
          if (idx >= 0) world.owned.splice(idx, 1);
          world.equipped = { ...WEAPONS.fists };
          updateHeldWeapon();
          pushMessage("湯喝完了，換回了徒手。");
        }
        return;
      }
      if (world.equipped.eat) {
        if (stats.roastedMeat <= 0) {
          pushMessage("烤肉已經吃完了。");
          return;
        }
        stats.roastedMeat -= 1;
        stats.food += 4;
        stats.health = clamp(stats.health + 2, 0, world.maxHealth);
        SFX.eat();
        pushMessage("大口吃掉了一塊烤肉，補充了不少體力。");
        if (stats.roastedMeat <= 0) {
          const idx = world.owned.indexOf("roastedmeat");
          if (idx >= 0) world.owned.splice(idx, 1);
          world.equipped = { ...WEAPONS.fists };
          updateHeldWeapon();
          pushMessage("烤肉吃完了，換回了徒手。");
        }
        return;
      }
      if (world.equipped.eatRibs) {
        if (stats.ribs <= 0) {
          pushMessage("肋排已經吃完了。");
          return;
        }
        stats.ribs -= 1;
        stats.food += 10;
        stats.health = clamp(stats.health + 5, 0, world.maxHealth);
        SFX.eat();
        pushMessage("啃了一塊長毛象肋排，份量十足，補充了大量體力！");
        if (stats.ribs <= 0) {
          const idx = world.owned.indexOf("ribs");
          if (idx >= 0) world.owned.splice(idx, 1);
          world.equipped = { ...WEAPONS.fists };
          updateHeldWeapon();
          pushMessage("肋排吃完了，換回了徒手。");
        }
        return;
      }
      if (world.equipped.throwable) {
        if (stats.meat <= 0) {
          pushMessage("身上沒有生肉可以丟了。");
          return;
        }
        stats.meat -= 1;
        SFX.throwItem();
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, rig.rotation.y, 0));
        const meatMesh = createMeatMesh();
        meatMesh.position.set(
          rig.position.x + forward.x * 0.8,
          rig.position.y - 0.2,
          rig.position.z + forward.z * 0.8
        );
        scene.add(meatMesh);
        thrownMeats.push({
          mesh: meatMesh,
          vel: new THREE.Vector3(forward.x * 9, 5, forward.z * 9),
          life: 3,
        });
        pushMessage("把一塊生肉用力丟了出去！");
        if (stats.meat <= 0) {
          const idx = world.owned.indexOf("meat");
          if (idx >= 0) world.owned.splice(idx, 1);
          world.equipped = { ...WEAPONS.fists };
          updateHeldWeapon();
        }
        return;
      }
      if (world.equipped.fish) {
        const pondDist = Math.hypot(rig.position.x - POND_POS.x, rig.position.z - POND_POS.z);
        if (pondDist > 7) {
          pushMessage("要靠近池塘才能釣魚喔。");
          return;
        }
        if (fishCooldown > 0) return;
        fishCooldown = 1.6;
        SFX.fish();
        if (Math.random() < 0.7) {
          const amt = Math.round(rand(1, 3));
          stats.food += amt;
          pushMessage(`釣到了一條魚！獲得了 ${amt} 點食物。`);
        } else {
          pushMessage("等了一下，什麼都沒釣到……");
        }
        return;
      }
      let target = null;
      let targetList = null;
      let targetTag = "";
      let dmgOverride = null;

      if (forcedHit) {
        target = forcedHit.target;
        targetList = forcedHit.list;
        targetTag = forcedHit.tag;
        dmgOverride = forcedHit.dmg;
        forcedHit = null;
      } else if (world.equipped.gun) {
        SFX.shoot();
        const result = fireGun();
        target = result.target;
        targetList = result.targetList;
        targetTag = result.targetTag;
        if (!target) return;
      } else if (world.equipped.smash) {
        if (grounded && !world.flying) {
          // 第一下：被重錘彈到空中
          grounded = false;
          velY = SMASH_LAUNCH_V;
          swingT = 1;
          SFX.throwItem();
          pushMessage("重錘把你彈到空中了！趁現在再按一次攻擊，從高處砸下去，越高傷害越大！");
          return;
        }
        // 第二下：在空中往下砸，高度越高傷害越大
        const h = Math.max(0, jumpOffset);
        dmgOverride = world.equipped.dmg + h * SMASH_PER_UNIT;
        const reach = world.equipped.range + 1.5 + h * 0.25;
        let bestSmash = reach;
        HOSTILE_TAG_PAIRS.forEach(([list, tag]) => {
          list.forEach((e) => {
            if (e.fleeing) return;
            const d = Math.hypot(e.mesh.position.x - rig.position.x, e.mesh.position.z - rig.position.z);
            if (d > reach) return;
            if (d < bestSmash + 0.001) {
              bestSmash = d;
              target = e;
              targetList = list;
              targetTag = tag;
            }
          });
        });
        world.flying = false;
        velY = -26;
        swingT = 1;
        SFX.swing();
        if (!target) {
          pushMessage(`從 ${h.toFixed(1)} 格高的地方往下砸，但是沒有砸到東西。`);
          return;
        }
        pushMessage(`重錘從 ${h.toFixed(1)} 格高的地方砸下去，威力 ${Math.round(dmgOverride)}！`);
      } else {
        swingT = 1;
        SFX.swing();
        if (
          wolves.length === 0 &&
          cultists.length === 0 &&
          alphas.length === 0 &&
          polarBears.length === 0 &&
          lavaDemons.length === 0 &&
          hellDemons.length === 0 &&
          mammoths.length === 0 &&
          cultKings.length === 0 &&
          sheep.length === 0 &&
          pigs.length === 0 &&
          deer.length === 0 &&
          monsterVerities.length === 0 &&
          skeletons.length === 0 &&
          zombies.length === 0
        ) {
          tryChopTree();
          return;
        }
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, rig.rotation.y, 0));
        let bestDist = world.equipped.range;
        const scan = (list, tag) => {
          list.forEach((e) => {
            if (e.fleeing) return;
            const toE = new THREE.Vector3().subVectors(e.mesh.position, rig.position);
            const dist = toE.length();
            if (dist > world.equipped.range) return;
            toE.y = 0;
            toE.normalize();
            if (forward.dot(toE) < 0.5) return;
            if (dist < bestDist + 0.001) {
              bestDist = dist;
              target = e;
              targetList = list;
              targetTag = tag;
            }
          });
        };
        scan(wolves, "wolf");
        scan(cultists, "cultist");
        scan(alphas, "alpha");
        scan(polarBears, "polarbear");
        scan(lavaDemons, "lavademon");
        scan(hellDemons, "lavademon");
        scan(mammoths, "mammoth");
        scan(cultKings, "cultking");
        scan(sheep, "sheep");
        scan(pigs, "pig");
        scan(deer, "deer");
        scan(monsterVerities, "monsterverity");
        scan(skeletons, "skeleton");
        scan(zombies, "zombie");
        scan(companions, "companion");
        if (!target) {
          tryChopTree();
          return;
        }
      }
      const isFireImmune = targetTag === "lavademon";
      if (world.equipped.repel && targetTag !== "companion" && Math.random() < 0.3 && !isFireImmune) {
        target.fleeing = true;
        pushMessage(
          targetTag === "wolf"
            ? "火把逼退了一頭狼！"
            : targetTag === "cultist"
            ? "火把逼退了一名邪教徒！"
            : targetTag === "alpha"
            ? "火把讓狼王遲疑了一下，往後退了幾步！"
            : "火把讓北極熊遲疑了一下！"
        );
        return;
      }
      if (targetTag === "companion") {
        target.hp -= (dmgOverride != null ? dmgOverride : world.equipped.dmg) * world.classDmgMult;
        SFX.hit();
        if (target.hp <= 0) {
          disposeMesh(target.mesh);
          scene.remove(target.mesh);
          const idx = companions.indexOf(target);
          if (idx >= 0) companions.splice(idx, 1);
          SFX.death();
          pushMessage(`${target.name} 倒下了，再也沒有起來……`);
          if (companions.length === 0) {
            if (world.pvp) endPvp(true);
            else endGame("你把身邊所有的同伴都打死了，森林裡只剩下你自己一個人，故事就此中斷。", false);
          }
        } else {
          const wasAngry = !world.pvp && target.angryTimer > 0;
          if (!world.pvp) target.angryTimer = 25; // 被打之後會生氣，反過來追著打玩家
          if (target.hurtCooldown <= 0) {
            target.hurtCooldown = 1.2;
            const line = Math.random() < 0.5 ? "啊啊啊啊！！" : "好痛！你幹嘛打我！";
            chatPushRef.current(target.name, line);
          }
          if (!wasAngry && !world.pvp) {
            setTimeout(() => chatPushRef.current(target.name, "你還打！我要反擊了！"), 700);
          }
        }
        return;
      }
      target.hp -= (dmgOverride != null ? dmgOverride : world.equipped.dmg) * world.classDmgMult;
      SFX.hit();
      if (world.weaponEnchants[world.equipped.key] && !isFireImmune) {
        target.burning = 3;
        target.burnTick = target.burnTick || 0;
        pushMessage("敵人被火焰點燃了！");
      }
      if (world.equipped.poison && !isFireImmune) {
        target.poisoning = 4;
        target.poisonTick = target.poisonTick || 0;
      }
      if (target.hp <= 0) {
        disposeMesh(target.mesh);
        scene.remove(target.mesh);
        const idx = targetList.indexOf(target);
        if (idx >= 0) targetList.splice(idx, 1);
        if (targetTag === "wolf") {
          const meatAmt = Math.round(rand(1, 3));
          spawnMeatPickup(target.mesh.position, meatAmt);
          pushMessage(`擊倒了一頭狼，掉落了 ${meatAmt} 塊生肉在地上。`);
          if (Math.random() < 0.4) stats.wood += Math.round(rand(2, 5));
        } else if (targetTag === "cultist") {
          pushMessage("擊倒了一名邪教徒。");
          if (Math.random() < 0.5) stats.wood += Math.round(rand(2, 4));
        } else if (targetTag === "alpha") {
          const meatAmt = Math.round(rand(3, 6));
          spawnMeatPickup(target.mesh.position, meatAmt);
          stats.wood += Math.round(rand(4, 8));
          pushMessage(`擊倒了狼王！掉落了 ${meatAmt} 塊生肉與大量柴薪。`);
        } else if (targetTag === "polarbear") {
          const meatAmt = Math.round(rand(4, 8));
          spawnMeatPickup(target.mesh.position, meatAmt);
          pushMessage(`擊倒了北極熊！掉落了 ${meatAmt} 塊生肉在地上。`);
        } else if (targetTag === "mammoth") {
          if (!world.owned.includes("poisonspear")) world.owned.push("poisonspear");
          world.equipped = { ...WEAPONS.poisonspear };
          updateHeldWeapon();
          world.armor.chest = { ...ARMORS.poisonthorn };
          world.armorEnchants.chest = 0;
          updateBodyArmor();
          const ribAmt = Math.round(rand(10, 12));
          spawnMeatPickup(target.mesh.position, ribAmt, "rib");
          pushMessage(`擊倒了長毛象！獲得了毒長矛與毒荊棘胸甲，還掉落了 ${ribAmt} 塊長毛象肋排在地上！`);
        } else if (targetTag === "cultking") {
          const meatAmt = Math.round(rand(5, 9));
          spawnMeatPickup(target.mesh.position, meatAmt);
          stats.gems += 2;
          pushMessage(`擊倒了邪教王！掉落了 ${meatAmt} 塊生肉與 2 顆紅色寶石。`);
        } else if (targetTag === "sheep") {
          const meatAmt = Math.round(rand(1, 3));
          spawnMeatPickup(target.mesh.position, meatAmt);
          pushMessage(`擊倒了一隻羊，掉落了 ${meatAmt} 塊生肉在地上。`);
        } else if (targetTag === "pig") {
          const meatAmt = Math.round(rand(2, 4));
          spawnMeatPickup(target.mesh.position, meatAmt);
          pushMessage(`擊倒了一隻豬，掉落了 ${meatAmt} 塊生肉在地上。`);
        } else if (targetTag === "monsterverity") {
          stats.gems += 1;
          SFX.levelUp();
          pushMessage("擊倒了怪物版的 Verity！牠掉出了 1 顆紅色寶石。");
          veritySay("哇！你把怪物版的我打倒了！太厲害了！");
        } else if (targetTag === "deer") {
          const meatAmt = Math.round(rand(999, 99999));
          spawnMeatPickup(target.mesh.position, meatAmt);
          pushMessage(`擊倒了一隻鹿，掉落了 ${meatAmt} 塊生肉在地上！`);
        } else if (targetTag === "skeleton") {
          stats.stone += Math.round(rand(2, 4));
          pushMessage("擊倒了骷髏，牠散落成了一堆骨頭和石頭。");
        } else if (targetTag === "zombie") {
          const meatAmt = Math.round(rand(1, 2));
          spawnMeatPickup(target.mesh.position, meatAmt);
          pushMessage(`擊倒了殭屍，掉落了 ${meatAmt} 塊腐肉在地上。`);
        } else {
          stats.wood += Math.round(rand(5, 9));
          pushMessage("擊倒了熔岩惡魔！牠崩解成一堆餘燼與焦炭。");
        }
      } else {
        pushMessage(
          targetTag === "wolf"
            ? "擊中了狼。"
            : targetTag === "cultist"
            ? "擊中了邪教徒。"
            : targetTag === "alpha"
            ? "擊中了狼王，牠發出憤怒的低吼。"
            : targetTag === "polarbear"
            ? "擊中了北極熊，牠憤怒地咆哮。"
            : targetTag === "mammoth"
            ? "擊中了長毛象，牠憤怒地咆哮。"
            : targetTag === "cultking"
            ? "擊中了邪教王，牠發出恐怖的咆哮。"
            : targetTag === "sheep"
            ? "擊中了一隻羊。"
            : targetTag === "pig"
            ? "擊中了一隻豬。"
            : targetTag === "monsterverity"
            ? "擊中了怪物版 Verity，牠發出刺耳的尖叫！"
            : targetTag === "deer"
            ? "擊中了一隻鹿。"
            : targetTag === "skeleton"
            ? "擊中了骷髏，發出喀啦喀啦的聲音。"
            : targetTag === "zombie"
            ? "擊中了殭屍，發出低沉的呻吟。"
            : "擊中了熔岩惡魔，火花四濺。"
        );
      }
    }

    // 用翹翅飛在空中的時候，不會被攻擊到（餓、渴、失溫這種環境傷害不算攻擊）
    let lastDodgeMsg = 0;
    function dodgeNotice() {
      const now = performance.now();
      if (now - lastDodgeMsg > 2500) {
        lastDodgeMsg = now;
        pushMessage("你飛在空中，攻擊碰不到你！");
      }
    }

    // 玩家被打到：盾牌格擋、防具減傷都算進去
    function damagePlayer(rawDmg, msg) {
      if (world.spectator || world.dead) return;
      if (world.flying) {
        dodgeNotice();
        return;
      }
      if (blockT > 0) {
        blockT = Math.min(0.6, blockT + 0.15);
        SFX.block();
        pushMessage("盾牌擋下了攻擊！");
        return;
      }
      const enchantBonus =
        (world.armorEnchants.helmet >= 1 ? 0.08 : 0) +
        (world.armorEnchants.chest >= 1 ? 0.08 : 0) +
        (world.armorEnchants.legs >= 1 ? 0.08 : 0);
      const totalReduce = Math.min(
        0.85,
        Object.values(world.armor).reduce((sum, a) => sum + (a ? a.reduce : 0), 0) + enchantBonus
      );
      stats.health -= rawDmg * (1 - totalReduce);
      stats.sanity -= 1;
      SFX.hurt();
      pushMessage(msg);
    }

    function updateHostileAI(list, contactRange, dt, attackMsg, repelFromFire) {
      list.forEach((e) => {
        const dir = _hostileDir.subVectors(rig.position, e.mesh.position);
        dir.y = 0;
        const dist = dir.length();
        if (e.fleeing) dir.negate();
        if (dist > 0.01) dir.normalize();
        if (!e.fleeing && dist > contactRange) {
          e.mesh.position.addScaledVector(dir, e.speed * dt);
        } else if (e.fleeing) {
          e.mesh.position.addScaledVector(dir, e.speed * 1.4 * dt);
        }
        // 營火燃料充足時，狼王無法靠近營火周圍的安全範圍
        if (repelFromFire && world.fireFuel >= 70) {
          const distFromFire = Math.hypot(e.mesh.position.x, e.mesh.position.z);
          if (distFromFire < FIRE_SAFE_RADIUS) {
            const push = _hostilePush.set(e.mesh.position.x, e.mesh.position.z);
            if (push.lengthSq() < 0.0001) push.set(1, 0);
            push.normalize().multiplyScalar(FIRE_SAFE_RADIUS);
            e.mesh.position.x = push.x;
            e.mesh.position.z = push.y;
          }
        }
        if (dir.lengthSq() > 0.0001) {
          e.mesh.rotation.y = Math.atan2(dir.x, dir.z) + (e.fleeing ? Math.PI : 0);
        }
        if (!e.fleeing && dist <= contactRange) {
          e.attackCooldown -= dt;
          if (e.attackCooldown <= 0) {
            e.attackCooldown = 1.3;
            if (world.flying) {
              dodgeNotice();
            } else if (blockT > 0) {
              blockT = Math.min(0.6, blockT + 0.15);
              SFX.block();
              pushMessage("盾牌擋下了攻擊！");
            } else {
              const enchantBonus =
                (world.armorEnchants.helmet >= 1 ? 0.08 : 0) +
                (world.armorEnchants.chest >= 1 ? 0.08 : 0) +
                (world.armorEnchants.legs >= 1 ? 0.08 : 0);
              const totalReduce = Math.min(
                0.85,
                Object.values(world.armor).reduce((sum, a) => sum + (a ? a.reduce : 0), 0) + enchantBonus
              );
              stats.health -= e.dmg * (1 - totalReduce);
              stats.sanity -= 3;
              SFX.hurt();
              pushMessage(attackMsg);
            }
          }
        }
      });
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i];
        if (e.fleeing && Math.hypot(e.mesh.position.x, e.mesh.position.z) > BOUNDARY_R - 2) {
          disposeMesh(e.mesh);
          scene.remove(e.mesh);
          list.splice(i, 1);
        }
      }
    }

    // 溫馴動物（鹿、羊、豬）共用的漫遊／受驚逃開邏輯，共用暫存向量避免每幀配置新物件
    function wanderFlee(list, dt, detectRange, pushDist, minR, maxR, speedMult) {
      list.forEach((d) => {
        const toPlayer = rig.position.distanceTo(d.mesh.position);
        if (toPlayer < detectRange) {
          const away = _wanderAway.subVectors(d.mesh.position, rig.position);
          away.y = 0;
          away.normalize();
          d.target.copy(d.mesh.position).addScaledVector(away, pushDist);
          const cr = Math.hypot(d.target.x, d.target.z);
          if (cr > BOUNDARY_R - 2) {
            const s = (BOUNDARY_R - 2) / cr;
            d.target.x *= s;
            d.target.z *= s;
          }
        }
        const toTarget = _wanderToTarget.subVectors(d.target, d.mesh.position);
        toTarget.y = 0;
        const dist = toTarget.length();
        if (dist < 0.6) {
          const angle = rand(0, Math.PI * 2);
          const r = rand(minR, maxR);
          d.target.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        } else {
          toTarget.normalize();
          const spd = toPlayer < detectRange ? d.speed * speedMult : d.speed;
          d.mesh.position.addScaledVector(toTarget, spd * dt);
          d.mesh.rotation.y = Math.atan2(toTarget.x, toTarget.z);
        }
      });
    }

    /* ----- 晝夜切換 ----- */
    /* ----- 存檔／讀取（重新整理或關掉分頁後可以繼續玩）----- */
    function saveGame() {
      try {
        const payload = {
          night: world.night,
          phase: world.phase,
          phaseLeft: world.phaseLeft,
          bloodMoon: world.bloodMoon,
          playerClass: world.playerClass,
          classSpeedMult: world.classSpeedMult,
          classDmgMult: world.classDmgMult,
          maxHealth: world.maxHealth,
          fireFuel: world.fireFuel,
          caveFound: world.caveFound,
          equipped: world.equipped.key,
          owned: world.owned.slice(),
          weaponEnchants: { ...world.weaponEnchants },
          armorEnchants: { ...world.armorEnchants },
          armor: {
            helmet: world.armor.helmet ? world.armor.helmet.key : null,
            chest: world.armor.chest ? world.armor.chest.key : null,
            legs: world.armor.legs ? world.armor.legs.key : null,
            hands: world.armor.hands ? world.armor.hands.key : null,
            warmth: world.armor.warmth ? world.armor.warmth.key : null,
          },
          stats: {
            health: stats.health,
            sanity: stats.sanity,
            thirst: stats.thirst,
            wood: stats.wood,
            food: stats.food,
            meat: stats.meat,
            gems: stats.gems,
            coins: stats.coins,
            soup: stats.soup,
            stone: stats.stone,
            roastedMeat: stats.roastedMeat,
            ribs: stats.ribs,
          },
          playerName: playerNameRef.current,
          caveChestOpened: caveChestOpened,
          carryingWater: world.carryingWater,
          hasElytra: world.hasElytra,
          structures: [
            ...walls.map((w) => ({ type: "wall", x: w.mesh.position.x, z: w.mesh.position.z, rotY: w.mesh.rotation.y })),
            ...spikes.map((s) => ({ type: "spike", x: s.mesh.position.x, z: s.mesh.position.z, rotY: s.mesh.rotation.y })),
            ...towers.map((t) => ({ type: "tower", x: t.mesh.position.x, z: t.mesh.position.z, rotY: t.mesh.rotation.y })),
            ...cauldrons.map((c) => ({
              type: "cauldron",
              x: c.mesh.position.x,
              z: c.mesh.position.z,
              rotY: c.mesh.rotation.y,
              hasWater: c.hasWater,
            })),
          ],
        };
        storageSet(SAVE_KEY, JSON.stringify(payload)).catch(() => {});
      } catch (err) {
        console.error("存檔失敗", err);
      }
    }
    function clearSave() {
      try {
        storageDelete(SAVE_KEY).catch(() => {});
      } catch (err) {
        console.error("清除存檔失敗", err);
      }
    }
    function applyResume() {
      const save = pendingResumeRef.current;
      pendingResumeRef.current = null;
      if (!save) return;
      world.inLobby = false;
      world.night = save.night || 1;
      world.phase = save.phase === "night" ? "night" : "day";
      world.phaseLeft = save.phaseLeft || DAY_SECONDS;
      world.elapsed = 0;
      world.bloodMoon = !!save.bloodMoon;
      world.playerClass = save.playerClass || null;
      world.classSpeedMult = save.classSpeedMult || 1;
      world.classDmgMult = save.classDmgMult || 1;
      world.maxHealth = save.maxHealth || 100;
      world.fireFuel = save.fireFuel != null ? save.fireFuel : 100;
      world.caveFound = !!save.caveFound;
      if (world.caveFound) {
        caveEntranceMesh.visible = true;
        caveBeaconMesh.visible = true;
        caveBeaconLight.visible = true;
      }
      world.owned = save.owned && save.owned.length ? save.owned.slice() : ["fists"];
      world.weaponEnchants = save.weaponEnchants || {};
      world.armorEnchants = save.armorEnchants || { helmet: 0, chest: 0, legs: 0 };
      world.equipped = WEAPONS[save.equipped] ? { ...WEAPONS[save.equipped] } : { ...WEAPONS.fists };
      world.armor = { helmet: null, chest: null, legs: null, hands: null, warmth: null };
      Object.keys(world.armor).forEach((slot) => {
        const key = save.armor ? save.armor[slot] : null;
        if (key && ARMORS[key]) world.armor[slot] = { ...ARMORS[key] };
      });
      if (save.stats) {
        stats.health = save.stats.health != null ? save.stats.health : 100;
        stats.sanity = save.stats.sanity != null ? save.stats.sanity : 100;
        stats.wood = save.stats.wood != null ? save.stats.wood : 15;
        stats.food = save.stats.food != null ? save.stats.food : 15;
        stats.meat = save.stats.meat || 0;
        stats.gems = save.stats.gems || 0;
        stats.coins = save.stats.coins || 0;
        stats.soup = save.stats.soup || 0;
        stats.thirst = save.stats.thirst != null ? save.stats.thirst : 100;
        stats.stone = save.stats.stone || 0;
        stats.roastedMeat = save.stats.roastedMeat || 0;
        stats.ribs = save.stats.ribs || 0;
      }
      // 還原玩家蓋過的建築（圍牆、尖刺陷阱、箭塔、大鍋）
      if (Array.isArray(save.structures)) {
        save.structures.forEach((s) => {
          const builder = structureBuilders[s.type];
          if (!builder) return;
          const mesh = builder();
          mesh.position.set(s.x, 0, s.z);
          mesh.rotation.y = s.rotY || 0;
          scene.add(mesh);
          if (s.type === "wall") walls.push({ mesh, cooldown: 0 });
          else if (s.type === "spike") spikes.push({ mesh, cooldown: 0 });
          else if (s.type === "tower") towers.push({ mesh, cooldown: 0 });
          else if (s.type === "cauldron") {
            cauldrons.push({ mesh, hasWater: !!s.hasWater });
            const liquid = mesh.getObjectByName("liquid");
            if (liquid) liquid.visible = !!s.hasWater;
          }
        });
      }
      world.carryingWater = !!save.carryingWater;
      world.hasElytra = !!save.hasElytra;
      elytraGroup.visible = world.hasElytra;
      caveChestOpened = !!save.caveChestOpened;
      if (caveChestOpened) {
        const lid = caveChestMesh.children[1];
        if (lid) lid.rotation.x = -1.1;
      }
      rig.position.set(FOREST_SPAWN.x, rig.position.y, FOREST_SPAWN.z);
      teleportCompanionsNear(FOREST_SPAWN.x, FOREST_SPAWN.z);
      updateHeldWeapon();
      updateBodyArmor();
      pushMessage(`歡迎回來！從第 ${world.night} 夜繼續冒險。`);
    }

    function beginNight() {
      SFX.nightStart();
      clearMonsterVerities();
      if (world.night % 3 === 0) spawnMonsterVerities();
      clearWolves();
      clearCultists();
      clearAlphas();
      clearPolarBears();
      clearLavaDemons();
      clearCultKings();
      merchantMesh.visible = false;
      setShopOpen(false);
      world.phase = "night";
      world.phaseLeft = NIGHT_SECONDS;
      world.unlit = stats.wood < NIGHT_WOOD_COST;
      world.hungry = stats.food < NIGHT_FOOD_COST;
      stats.wood = Math.max(0, stats.wood - NIGHT_WOOD_COST);
      stats.food = Math.max(0, stats.food - NIGHT_FOOD_COST);
      const isBloodMoon = world.night % BLOOD_MOON_INTERVAL === 0;
      world.bloodMoon = isBloodMoon;
      const count = Math.min(1 + Math.floor(world.night / 8), 5);
      spawnWolves(count + (isBloodMoon ? 3 : 0));
      spawnCultists(5 + (isBloodMoon ? 3 : 0));
      spawnAlpha();
      if (isBloodMoon) spawnAlpha();
      spawnPolarBears(2 + (isBloodMoon ? 1 : 0));
      spawnLavaDemons(2 + (isBloodMoon ? 1 : 0));
      if (isBloodMoon) {
        [wolves, cultists, alphas, polarBears, lavaDemons].forEach((list) => {
          list.forEach((e) => {
            if (!e.permanent) {
              e.hp = Math.ceil(e.hp * 1.5);
              e.dmg = e.dmg * 1.4;
            }
          });
        });
        spawnCultKing();
        pushMessage(`第 ${world.night} 夜——血月升起！怪物變得又多又強，邪教王也出現了……`);
      } else {
        pushMessage(
          world.unlit
            ? `第 ${world.night} 夜——柴薪不夠，篝火黯淡下去，你聽見遠處傳來一聲低沉的狼嚎。`
            : `第 ${world.night} 夜——篝火燃起，但林中已有動靜，還有一頭巨大的身影在暗處徘徊。`
        );
      }
      saveGame();
    }
    function beginDay() {
      SFX.dayStart();
      monsterVerities.forEach((mv) => (mv.fleeing = true));
      if (world.night % 3 === 0) {
        veritySay(`⚠️ 今天是第 ${world.night} 天，今晚怪物版的 Verity 會來吃你！趕快準備好武器、盾牌和營火！`);
      } else if (world.night % 3 === 2) {
        veritySay("明天晚上，怪物版的 Verity 就要來了，今天先把東西準備好喔！");
      }
      wolves.forEach((w) => (w.fleeing = true));
      cultists.forEach((c) => {
        if (!c.permanent) c.fleeing = true;
      });
      alphas.forEach((a) => {
        if (!a.permanent) a.fleeing = true;
      });
      polarBears.forEach((p) => (p.fleeing = true));
      lavaDemons.forEach((d) => (d.fleeing = true));
      cultKings.forEach((c) => (c.fleeing = true));
      merchantMesh.visible = true;
      world.phase = "day";
      world.phaseLeft = DAY_SECONDS;
      if ((world.night - 1) % COIN_INTERVAL === 0 && world.night - 1 > 0) {
        stats.coins += 1;
        pushMessage(`撐過了第 ${world.night - 1} 夜，獲得了一枚藍色金幣！`);
      }
      pushMessage(`——第 ${world.night} 夜的黎明，怪物們都退回了林子深處，商人的身影出現了——`);
      saveGame();
    }

    /* ----- 鍵盤輸入（桌面）----- */
    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      const k = e.key.toLowerCase();
      keys.add(k);
      if (k === "e") interact();
      if (k === "g") toggleVerity();
      if (k === "f" && !e.repeat) attackPress();
      if (k === "q") cycleWeapon();
      if (k === "v") toggleView();
      if (k === " ") {
        e.preventDefault();
        jump();
      }
    };
    const onKeyUp = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key.toLowerCase() === "f") attackRelease();
      keys.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    /* ----- 滑鼠（桌面）：拖曳環視 + 點擊攻擊，不依賴瀏覽器的指標鎖定 -----
       (某些頁面/沙盒環境會擋掉 Pointer Lock API，導致滑鼠完全轉不動；
        這裡改成不依賴它也能玩：拖曳滑鼠環視，快速點一下＝攻擊。) */
    let isDragging = false;
    let dragLast = { x: 0, y: 0 };
    let dragMoved = 0;
    let dragStartTime = 0;

    const onCanvasMouseDown = (e) => {
      if (introPlaying || isTouch) return;
      try {
        mount.focus({ preventScroll: true });
      } catch (err) {
        /* 忽略 */
      }
      isDragging = true;
      dragMoved = 0;
      dragStartTime = performance.now();
      dragLast = { x: e.clientX, y: e.clientY };
      if (world.equipped.dash && !placing) attackPress();
    };
    const onDocMouseUp = () => {
      if (!isDragging) return;
      isDragging = false;
      const elapsed = performance.now() - dragStartTime;
      if (world.equipped.dash && !placing) {
        // 煉獄長矛：按住蓄力，放開就衝刺（拖很遠代表在轉視角，就取消）
        if (dragMoved < 40) attackRelease();
        else world.charging = false;
        return;
      }
      if (dragMoved < 6 && elapsed < 400) {
        attack();
      }
    };
    renderer.domElement.addEventListener("mousedown", onCanvasMouseDown);
    document.addEventListener("mouseup", onDocMouseUp);

    const onMouseMove = (e) => {
      if (introPlaying) return;
      if (document.pointerLockElement === renderer.domElement) {
        rig.rotation.y -= e.movementX * 0.0022;
        camera.rotation.x -= e.movementY * 0.0022;
        camera.rotation.x = clamp(camera.rotation.x, -1.2, 1.2);
        return;
      }
      if (!isDragging) return;
      const dx = e.clientX - dragLast.x;
      const dy = e.clientY - dragLast.y;
      dragLast = { x: e.clientX, y: e.clientY };
      dragMoved += Math.abs(dx) + Math.abs(dy);
      rig.rotation.y -= dx * 0.004;
      camera.rotation.x -= dy * 0.004;
      camera.rotation.x = clamp(camera.rotation.x, -1.2, 1.2);
    };
    document.addEventListener("mousemove", onMouseMove);

    /* ----- 觸控：搖桿（移動）----- */
    let joyTouchId = null;
    let joyCenter = { x: 0, y: 0 };

    function joyStart(e) {
      e.preventDefault();
      const t = e.changedTouches[0];
      const rect = joystickPadRef.current.getBoundingClientRect();
      joyCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      joyTouchId = t.identifier;
      updateJoy(t.clientX, t.clientY);
    }
    function joyMove(e) {
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          e.preventDefault();
          updateJoy(t.clientX, t.clientY);
        }
      }
    }
    function joyEnd(e) {
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          joyTouchId = null;
          touchMove.x = 0;
          touchMove.y = 0;
          if (joystickKnobRef.current) joystickKnobRef.current.style.transform = `translate(-50%, -50%)`;
        }
      }
    }
    function updateJoy(cx, cy) {
      let dx = cx - joyCenter.x;
      let dy = cy - joyCenter.y;
      const dist = Math.hypot(dx, dy);
      const max = JOY_RADIUS;
      if (dist > max) {
        dx = (dx / dist) * max;
        dy = (dy / dist) * max;
      }
      touchMove.x = dx / max;
      touchMove.y = dy / max;
      if (joystickKnobRef.current) {
        joystickKnobRef.current.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      }
    }

    /* ----- 觸控：視角拖曳 ----- */
    let lookTouchId = null;
    let lookLast = { x: 0, y: 0 };
    function lookStart(e) {
      e.preventDefault();
      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      lookLast = { x: t.clientX, y: t.clientY };
    }
    function lookMove(e) {
      if (introPlaying) return;
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) {
          e.preventDefault();
          const dx = t.clientX - lookLast.x;
          const dy = t.clientY - lookLast.y;
          lookLast = { x: t.clientX, y: t.clientY };
          rig.rotation.y -= dx * 0.0032;
          camera.rotation.x -= dy * 0.0032;
          camera.rotation.x = clamp(camera.rotation.x, -1.2, 1.2);
        }
      }
    }
    function lookEnd(e) {
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) lookTouchId = null;
      }
    }

    /* ----- 觸控按鈕 ----- */
    function onInteractBtn(e) {
      e.preventDefault();
      interact();
    }
    function onAttackBtn(e) {
      e.preventDefault();
      attackPress();
    }
    function onAttackBtnEnd(e) {
      e.preventDefault();
      attackRelease();
    }
    function onSwitchBtn(e) {
      e.preventDefault();
      cycleWeapon();
    }
    function onViewBtn(e) {
      e.preventDefault();
      toggleView();
    }
    function onJumpBtn(e) {
      e.preventDefault();
      touchJumpHeld = true;
      jump();
    }
    function onJumpEnd(e) {
      e.preventDefault();
      touchJumpHeld = false;
    }
    function onCrouchStart(e) {
      e.preventDefault();
      setCrouchTouch(true);
    }
    function onCrouchEnd(e) {
      e.preventDefault();
      setCrouchTouch(false);
    }

    if (isTouch) {
      const pad = joystickPadRef.current;
      const look = lookLayerRef.current;
      const bInt = btnInteractRef.current;
      const bAtk = btnAttackRef.current;
      const bSwi = btnSwitchRef.current;
      const bView = btnViewRef.current;
      const bJump = btnJumpRef.current;
      const bCrouch = btnCrouchRef.current;
      if (pad) {
        pad.addEventListener("touchstart", joyStart, { passive: false });
        pad.addEventListener("touchmove", joyMove, { passive: false });
        pad.addEventListener("touchend", joyEnd, { passive: false });
        pad.addEventListener("touchcancel", joyEnd, { passive: false });
      }
      if (look) {
        look.addEventListener("touchstart", lookStart, { passive: false });
        look.addEventListener("touchmove", lookMove, { passive: false });
        look.addEventListener("touchend", lookEnd, { passive: false });
        look.addEventListener("touchcancel", lookEnd, { passive: false });
      }
      if (bInt) bInt.addEventListener("touchstart", onInteractBtn, { passive: false });
      if (bAtk) bAtk.addEventListener("touchstart", onAttackBtn, { passive: false });
      if (bAtk) bAtk.addEventListener("touchend", onAttackBtnEnd, { passive: false });
      if (bAtk) bAtk.addEventListener("touchcancel", onAttackBtnEnd, { passive: false });
      if (bSwi) bSwi.addEventListener("touchstart", onSwitchBtn, { passive: false });
      if (bView) bView.addEventListener("touchstart", onViewBtn, { passive: false });
      if (bJump) bJump.addEventListener("touchstart", onJumpBtn, { passive: false });
      if (bJump) bJump.addEventListener("touchend", onJumpEnd, { passive: false });
      if (bJump) bJump.addEventListener("touchcancel", onJumpEnd, { passive: false });
      if (bCrouch) {
        bCrouch.addEventListener("touchstart", onCrouchStart, { passive: false });
        bCrouch.addEventListener("touchend", onCrouchEnd, { passive: false });
        bCrouch.addEventListener("touchcancel", onCrouchEnd, { passive: false });
      }
    }

    /* ----- 開始遊戲（修正：不依賴滑鼠鎖定成功與否）----- */
    function toggleMute() {
      world.muted = !world.muted;
      if (masterGain) masterGain.gain.value = world.muted ? 0 : 0.55;
      ensureAudio();
      pushMessage(world.muted ? "音效已關閉。" : "音效已開啟。");
    }
    toggleMuteRef.current = toggleMute;

    function beginActive() {
      if (activeRef.current || introPlaying) return;
      ensureAudio();
      setStarted(true);
      introPlaying = true;
      introT = 0;
      camera.position.copy(introStart);
      camera.rotation.x = introStartRotX;
      // 玩家可能在點擊開始前才輸入名字，這裡重新畫一次名牌貼圖，確保顯示的是最新輸入的名字
      const freshTag = createNameSprite(playerNameRef.current, "#e2984a");
      playerNameTag.material.map = freshTag.material.map;
      playerNameTag.material.needsUpdate = true;
      // 確保鍵盤事件會進到這個畫面，而不是停留在外層頁面上
      try {
        mount.focus({ preventScroll: true });
      } catch (err) {
        /* 忽略 */
      }
      if (!isTouch) {
        try {
          renderer.domElement.requestPointerLock();
        } catch (err) {
          /* 忽略：滑鼠鎖定非必要，遊戲仍可透過鍵盤進行 */
        }
      }
    }
    mount.addEventListener("touchstart", beginActive, { passive: true, once: true });
    mount.addEventListener("mousedown", beginActive, { once: true });
    // 提示層是獨立於畫布之上的兄弟元素，事件不會從那裡冒泡到 mount，
    // 所以另外把觸發函式暴露出去，讓提示層自己的 React 事件也能呼叫到它。
    beginActiveRef.current = beginActive;

    /* ----- 主迴圈 ----- */
    let lastTime = performance.now();
    let hudAccum = 0;
    let saveAccum = 0;
    let raf = 0;

    /* ----- 建築物碰撞：生物不能穿過圍牆、尖刺陷阱、箭塔 ----- */
    function pushOutOfBox(pos, r, mesh, hx, hz) {
      const dx = pos.x - mesh.position.x;
      const dz = pos.z - mesh.position.z;
      if (dx * dx + dz * dz > 9) return; // 離太遠就不用算
      const rot = mesh.rotation.y;
      const c = Math.cos(rot);
      const sn = Math.sin(rot);
      const lx = dx * c - dz * sn;
      const lz = dx * sn + dz * c;
      const cx = Math.max(-hx, Math.min(hx, lx));
      const cz = Math.max(-hz, Math.min(hz, lz));
      let ox = lx - cx;
      let oz = lz - cz;
      const dist = Math.hypot(ox, oz);
      let px = 0;
      let pz = 0;
      if (dist >= r) return;
      if (dist > 1e-5) {
        px = (ox / dist) * (r - dist);
        pz = (oz / dist) * (r - dist);
      } else {
        // 中心點剛好卡在建築裡面：朝最近的邊推出去
        const penX = hx + r - Math.abs(lx);
        const penZ = hz + r - Math.abs(lz);
        if (penX < penZ) px = lx >= 0 ? penX : -penX;
        else pz = lz >= 0 ? penZ : -penZ;
      }
      pos.x += px * c + pz * sn;
      pos.z += -px * sn + pz * c;
    }
    function resolveStructureCollision(pos, r) {
      for (let i = 0; i < walls.length; i++) pushOutOfBox(pos, r, walls[i].mesh, 1.2, 0.11);
      for (let i = 0; i < spikes.length; i++) pushOutOfBox(pos, r, spikes[i].mesh, 0.55, 0.55);
      for (let i = 0; i < towers.length; i++) pushOutOfBox(pos, r, towers[i].mesh, 0.3, 0.3);
    }
    function applyStructureCollisions() {
      if (walls.length === 0 && spikes.length === 0 && towers.length === 0) return;
      const groups = [
        [wolves, 0.5], [cultists, 0.4], [alphas, 0.7], [polarBears, 0.8], [lavaDemons, 0.5],
        [hellDemons, 0.5], [mammoths, 1.2], [cultKings, 0.6], [skeletons, 0.4], [zombies, 0.4], [monsterVerities, 0.8],
        [deer, 0.4], [sheep, 0.4], [pigs, 0.4], [companions, 0.35],
      ];
      groups.forEach(([list, r]) => {
        for (let i = 0; i < list.length; i++) resolveStructureCollision(list[i].mesh.position, r);
      });
      if (!world.spectator && !(jumpOffset > 2.5)) resolveStructureCollision(rig.position, 0.35);
    }

    function endGame(cause, win) {
      world.ended = true;
      clearWolves();
      clearSave();
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      if (win) {
        SFX.win();
        setScreen("win");
      } else {
        SFX.death();
        setDeathCause(cause);
        setScreen("lose");
      }
    }
    function exitToLobbyChoice() {
      setDeathChoice(false);
      endGame(lastDeathCause, false);
    }
    exitToLobbyRef.current = exitToLobbyChoice;
    function chooseSpectator() {
      if (!world.dead || companions.length === 0) return;
      world.spectator = true;
      flyY = 0;
      setDeathChoice(false);
      playerCharMesh.traverse((obj) => {
        if (obj.isMesh) {
          obj.material = obj.material.clone();
          obj.material.transparent = true;
          obj.material.opacity = 0.35;
        }
      });
      pushMessage("你進入了隱身觀看模式，靜靜地看著同伴們繼續在林子裡奮鬥……");
    }
    chooseSpectatorRef.current = chooseSpectator;

    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (world.ended) {
        renderer.render(scene, camera);
        return;
      }

      if (introPlaying) {
        introT += dt / INTRO_DURATION;
        if (introT >= 1) {
          introT = 1;
          introPlaying = false;
          activeRef.current = true;
          playerCharMesh.visible = false;
          if (pendingResumeRef.current) applyResume();
        }
        const eased = 1 - Math.pow(1 - introT, 3);
        camera.position.lerpVectors(introStart, INTRO_END, eased);
        camera.rotation.x = introStartRotX * (1 - eased);
      }

      const isActive = activeRef.current && !(world.dead && !world.spectator);

      if (isActive) {
        if (!world.inLobby) {
          world.elapsed += dt;
          world.phaseLeft -= dt;
        }
        if (fishCooldown > 0) fishCooldown = Math.max(0, fishCooldown - dt);

        // 近戰武器揮動動畫（上下擺動），盾牌則是往前舉起防禦
        if (world.equipped.block) {
          if (blockT > 0) blockT = Math.max(0, blockT - dt);
          if (heldWeaponMesh) {
            const raise = blockT > 0 ? Math.min(1, blockT / 0.6) : 0;
            heldWeaponMesh.position.set(0.15, heldWeaponBaseY + raise * 0.18, -0.55 + raise * 0.25);
            heldWeaponMesh.rotation.set(0, 0, 0);
          }
        } else if (swingT > 0) {
          swingT = Math.max(0, swingT - dt * 5);
          if (heldWeaponMesh) {
            const bob = Math.sin(swingT * Math.PI) * 0.22;
            heldWeaponMesh.position.y = heldWeaponBaseY - bob;
            heldWeaponMesh.rotation.x = 0.15 - bob * 1.4;
          }
        } else if (world.charging && heldWeaponMesh) {
          const cf = Math.min(1, world.chargeT / 1.4);
          heldWeaponMesh.position.y = heldWeaponBaseY - 0.12 * cf;
          heldWeaponMesh.rotation.x = 0.15 + 0.6 * cf;
        } else if (heldWeaponMesh) {
          heldWeaponMesh.position.y = heldWeaponBaseY;
          heldWeaponMesh.rotation.x = 0.15;
        }

        // 射線特效淡出
        for (let i = tracers.length - 1; i >= 0; i--) {
          const t = tracers[i];
          t.life -= dt;
          if (t.life <= 0) {
            scene.remove(t.mesh);
            tracers.splice(i, 1);
          } else {
            t.mesh.material.opacity = 0.9 * (t.life / t.maxLife);
          }
        }

        // 方向鍵環視（滑鼠拖曳之外的備用操作方式）
        if (keys.has("arrowleft")) rig.rotation.y += 1.8 * dt;
        if (keys.has("arrowright")) rig.rotation.y -= 1.8 * dt;
        if (keys.has("arrowup")) camera.rotation.x = clamp(camera.rotation.x + 1.1 * dt, -1.2, 1.2);
        if (keys.has("arrowdown")) camera.rotation.x = clamp(camera.rotation.x - 1.1 * dt, -1.2, 1.2);

        _moveEuler.set(0, rig.rotation.y, 0);
        const forward = _moveForward.set(0, 0, -1).applyEuler(_moveEuler);
        const right = _moveRight.set(1, 0, 0).applyEuler(_moveEuler);
        const move = _moveVec.set(0, 0, 0);
        if (keys.has("w")) move.add(forward);
        if (keys.has("s")) move.sub(forward);
        if (keys.has("d")) move.add(right);
        if (keys.has("a")) move.sub(right);
        const joyMag = Math.hypot(touchMove.x, touchMove.y);
        move.addScaledVector(forward, -touchMove.y);
        move.addScaledVector(right, touchMove.x);
        if (move.lengthSq() > 1) move.normalize();
        const isMoving = move.lengthSq() > 0.0001;

        // 蹲下（按住 C 或觸控蹲下鍵）
        const crouching = keys.has("c") || touchCrouching;
        crouchAmount += ((crouching ? 1 : 0) - crouchAmount) * Math.min(1, dt * 8);

        // 衝刺（按住 Shift，或觸控搖桿推到底）會消耗大量食物
        const sprintHeld = keys.has("shift") || joyMag > 0.85;
        if (world.charging) {
          if (!world.equipped.dash) world.charging = false;
          else world.chargeT = Math.min(1.4, world.chargeT + dt);
        }
        if (world.dash) {
          const d = world.dash;
          const step = Math.min(d.left, 42 * dt);
          rig.position.x += d.dx * step;
          rig.position.z += d.dz * step;
          d.left -= step;
          clampPlayerToZones();
          HOSTILE_TAG_PAIRS.forEach(([list, tag]) => {
            if (tag === "companion" && !world.pvp) return; // 平常不會誤傷隊友，PVP 時他們是對手
            list.slice().forEach((e) => {
              if (e.fleeing || d.hit.has(e)) return;
              const dd = Math.hypot(e.mesh.position.x - rig.position.x, e.mesh.position.z - rig.position.z);
              if (dd < 2.4) {
                d.hit.add(e);
                forcedHit = { target: e, list, tag, dmg: world.equipped.dmg + d.f * 8 };
                attack();
              }
            });
          });
          if (d.left <= 0.001 || world.spectator) world.dash = null;
        }

        const sprinting = sprintHeld && isMoving && !crouching && stats.food > 0.5;
        if (sprinting) {
          stats.food = Math.max(0, stats.food - SPRINT_FOOD_COST * dt);
        }
        const speedMult = crouching ? CROUCH_SPEED_MULT : sprinting ? SPRINT_MULT : 1;

        if (isMoving) {
          rig.position.addScaledVector(move, MOVE_SPEED * speedMult * world.classSpeedMult * (world.flying ? 1.8 : 1) * dt);
          if (world.pvp) {
            clampToArena(rig.position);
          } else if (world.inLobby) {
            const d = Math.hypot(rig.position.x - LOBBY_POS.x, rig.position.z - LOBBY_POS.z);
            if (d > 15) {
              const s = 15 / d;
              rig.position.x = LOBBY_POS.x + (rig.position.x - LOBBY_POS.x) * s;
              rig.position.z = LOBBY_POS.z + (rig.position.z - LOBBY_POS.z) * s;
            }
          } else {
            const distFromHell = Math.hypot(rig.position.x - HELL_ZONE.x, rig.position.z - HELL_ZONE.z);
            const distFromCave = Math.hypot(rig.position.x - CAVE_ZONE.x, rig.position.z - CAVE_ZONE.z);
            if (distFromHell < HELL_ZONE.radius + 20) {
              if (distFromHell > HELL_ZONE.radius) {
                const s = HELL_ZONE.radius / distFromHell;
                rig.position.x = HELL_ZONE.x + (rig.position.x - HELL_ZONE.x) * s;
                rig.position.z = HELL_ZONE.z + (rig.position.z - HELL_ZONE.z) * s;
              }
            } else if (distFromCave < CAVE_ZONE.radius + 20) {
              if (distFromCave > CAVE_ZONE.radius) {
                const s = CAVE_ZONE.radius / distFromCave;
                rig.position.x = CAVE_ZONE.x + (rig.position.x - CAVE_ZONE.x) * s;
                rig.position.z = CAVE_ZONE.z + (rig.position.z - CAVE_ZONE.z) * s;
              }
            } else {
              const distFromCenter = Math.hypot(rig.position.x, rig.position.z);
              if (distFromCenter > BOUNDARY_R) {
                const scale = BOUNDARY_R / distFromCenter;
                rig.position.x *= scale;
                rig.position.z *= scale;
              }
            }
          }
        }

        // 跳躍重力（隱身觀看模式改成自由飛行：按跳飛起來、按蹲降下來）
        if (world.spectator) {
          const ascend = keys.has(" ") || touchJumpHeld;
          const descend = crouching;
          if (ascend) flyY += FLY_SPEED * dt;
          if (descend) flyY -= FLY_SPEED * dt;
          flyY = Math.max(0, flyY);
          grounded = true;
          velY = 0;
          jumpOffset = 0;
          rig.position.y = STAND_EYE_Y + flyY;
        } else if (world.flying) {
          const ascend = keys.has(" ") || touchJumpHeld;
          const descend = crouching;
          if (ascend) jumpOffset += FLY_SPEED * dt;
          else if (descend) jumpOffset -= FLY_SPEED * dt;
          grounded = false;
          velY = 0;
          if (jumpOffset <= 0) {
            jumpOffset = 0;
            world.flying = false;
            grounded = true;
          }
          rig.position.y = STAND_EYE_Y + jumpOffset;
        } else {
          if (!grounded) {
            velY -= GRAVITY * dt;
            jumpOffset += velY * dt;
            if (jumpOffset <= 0) {
              jumpOffset = 0;
              velY = 0;
              grounded = true;
            }
          }
          rig.position.y = STAND_EYE_Y - crouchAmount * (STAND_EYE_Y - CROUCH_EYE_Y) + jumpOffset;
        }

        // 翹翅：飛行時展開、平常收在背後
        if (world.hasElytra) {
          elytraWings.forEach((w) => {
            const target = world.flying ? 1 : 0;
            w.userData.t += (target - w.userData.t) * Math.min(1, dt * 6);
            const t = w.userData.t;
            w.rotation.z = w.userData.side * -(1.3 - t * 1.1);
            w.scale.x = 0.45 + t * 0.55;
          });
        }

        // 走路動作：雙腳與雙手前後擺動（衝刺時擺動更快）
        if (isMoving) walkCycle += dt * (sprinting ? 15 : 9);
        walkAmp += ((isMoving ? 1 : 0) - walkAmp) * Math.min(1, dt * 6);
        if (walkParts) {
          const swing = Math.sin(walkCycle) * 0.55 * walkAmp;
          walkParts.legL.rotation.x = swing;
          walkParts.legR.rotation.x = -swing;
          walkParts.armL.rotation.x = -swing * 0.8;
          walkParts.armR.rotation.x = swing * 0.8;
        }

        // 大廳倒數：踏上方塊後 10 秒傳送到森林
        if (world.inLobby && world.countdown > 0) {
          if (world.countingBlock >= 0 && rig.position.distanceTo(lobbyBlockMeshes[world.countingBlock].position) > 4) {
            world.countdown = 0;
            world.countingBlock = -1;
            pushMessage("離開了方塊，倒數取消了。");
          } else {
            world.countdown -= dt;
            if (world.countdown <= 0) {
              world.countdown = 0;
              world.inLobby = false;
              world.phase = "day";
              world.phaseLeft = DAY_SECONDS;
              world.elapsed = 0;
              rig.position.set(FOREST_SPAWN.x, rig.position.y, FOREST_SPAWN.z);
              teleportCompanionsNear(FOREST_SPAWN.x, FOREST_SPAWN.z);
              pushMessage(`傳送到了森林裡，接下來要撐過 ${TOTAL_NIGHTS} 個夜晚！`);
              saveGame();
            }
          }
        }

        resourceNodes.forEach((n) => {
          if (!n.active && world.elapsed >= n.respawnAt) {
            n.active = true;
            n.mesh.visible = true;
          }
        });

        weaponPickups.forEach((p) => {
          p.mesh.rotation.y += dt * 0.8;
          p.mesh.position.y = 1 + Math.sin(world.elapsed * 2 + p.seed) * 0.12;
        });
        armorPickups.forEach((a) => {
          a.mesh.rotation.y += dt * 0.8;
          const baseY = a.grounded ? 0.4 : 1;
          a.mesh.position.y = baseY + Math.sin(world.elapsed * 2 + a.seed) * 0.1;
        });
        gemPickups.forEach((gp) => {
          gp.mesh.rotation.y += dt * 1.4;
          gp.mesh.position.y = 0.4 + Math.sin(world.elapsed * 2.5 + gp.seed) * 0.1;
        });
        meatPickups.forEach((mp) => {
          mp.mesh.rotation.y += dt * 0.6;
          mp.mesh.position.y = 0.35 + Math.sin(world.elapsed * 2 + mp.seed) * 0.08;
        });
        // 只要身上有生肉，就能在武器欄裡切換到「生肉」把它丟出去
        if (stats.meat > 0 && !world.owned.includes("meat")) world.owned.push("meat");
        if (stats.meat <= 0) {
          const idx = world.owned.indexOf("meat");
          if (idx >= 0) {
            world.owned.splice(idx, 1);
            if (world.equipped.key === "meat") {
              world.equipped = { ...WEAPONS.fists };
              updateHeldWeapon();
            }
          }
        }

        // 丟出去的生肉：拋物線飛行，落地後變成地上的生肉拾取物
        for (let i = thrownMeats.length - 1; i >= 0; i--) {
          const tm = thrownMeats[i];
          tm.vel.y -= GRAVITY * dt;
          tm.mesh.position.addScaledVector(tm.vel, dt);
          tm.mesh.rotation.x += dt * 6;
          tm.life -= dt;
          if (tm.mesh.position.y <= 0.35 || tm.life <= 0) {
            const landPos = tm.mesh.position.clone();
            landPos.y = 0;
            scene.remove(tm.mesh);
            thrownMeats.splice(i, 1);
            spawnMeatPickup(landPos, 1);
          }
        }

        if (world.carryTarget) {
          const cm = world.carryTarget.mesh;
          const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(rig.quaternion);
          cm.position.set(
            rig.position.x + fwd.x * 1.1,
            1.05 + Math.sin(world.elapsed * 3) * 0.05,
            rig.position.z + fwd.z * 1.1
          );
          cm.rotation.y += dt * 1.2;
        }
        resourceNodes.forEach((n) => {
          if (n.active) n.mesh.rotation.y += dt * 0.15;
        });

        const flicker = world.unlit && world.phase === "night" ? 0.5 : 1;
        fireLight.intensity = (2.1 + Math.sin(world.elapsed * 9) * 0.35 + Math.random() * 0.25) * flicker;
        flame.scale.setScalar((0.85 + Math.sin(world.elapsed * 10) * 0.12) * flicker);

        if (world.pvp) {
          stats.thirst = 100;
          stats.food = Math.max(stats.food, 60);
          stats.health = Math.min(world.maxHealth, stats.health + PVP_PLAYER_REGEN * dt);
        }
        updateVerity(dt);

        // 營火燃料條：慢慢消耗，需要玩家補充柴薪
        world.fireFuel = Math.max(0, world.fireFuel - FUEL_DRAIN_RATE * dt);
        if (Math.abs(world.fireFuel - fuelBarLastDrawn) > 0.6) {
          fuelBarLastDrawn = world.fireFuel;
          drawFuelBar(world.fireFuel);
        }

        const dayT = world.phase === "day" ? 1 : 0;
        inHellZone = Math.hypot(rig.position.x - HELL_ZONE.x, rig.position.z - HELL_ZONE.z) < HELL_ZONE.radius + 25;
        inCaveZone = Math.hypot(rig.position.x - CAVE_ZONE.x, rig.position.z - CAVE_ZONE.z) < CAVE_ZONE.radius + 25;
        let targetFog = dayT ? DAY_FOG : NIGHT_FOG;
        if (world.bloodMoon && world.phase === "night") targetFog = BLOOD_FOG;
        if (inHellZone) targetFog = HELL_FOG;
        if (inCaveZone) targetFog = CAVE_FOG;
        if (world.inLobby) targetFog = LOBBY_FOG;
        scene.fog.color.lerp(targetFog, dt * 1.2);
        scene.background.lerp(targetFog, dt * 1.2);
        ambient.intensity += ((dayT ? 0.9 : 0.32) - ambient.intensity) * dt * 1.2;
        sun.intensity += ((dayT ? 1.1 : 0.03) - sun.intensity) * dt * 1.2;

        if (world.phase === "night") {
          if (world.unlit) {
            const warmth = Math.min(
              0.85,
              Object.values(world.armor).reduce((s, a) => s + (a && a.warmth ? a.warmth : 0), 0)
            );
            stats.health -= 2 * dt * (1 - warmth);
            stats.sanity -= 1.4 * dt * (1 - warmth);
          }
          if (world.hungry) {
            stats.health -= 1.5 * dt;
            stats.sanity -= 1 * dt;
          }
        } else {
          stats.sanity = clamp(stats.sanity + 0.12 * dt, 0, 100);
        }

        // 口渴度：不分白天黑夜持續下降，見底了要去池塘喝水
        stats.thirst = Math.max(0, stats.thirst - THIRST_DRAIN_RATE * dt);
        world.thirsty = stats.thirst <= 0;
        if (world.thirsty) {
          stats.health -= 1.2 * dt;
          stats.sanity -= 0.8 * dt;
        }

        // 雪地待太久會失溫：待超過一段時間會出現警示條，警示條見底就開始扣血
        const curBiome = world.inLobby ? "" : biomeOf(rig.position.x, rig.position.z);
        if (curBiome === "cold" && !inHellZone) {
          world.coldTime += dt;
        } else {
          world.coldTime = Math.max(0, world.coldTime - dt * 2);
        }
        world.coldWarning = world.coldTime > COLD_GRACE;
        world.freezing = world.coldTime >= COLD_GRACE + COLD_DANGER;
        if (world.freezing) {
          const warmth = Math.min(
            0.85,
            Object.values(world.armor).reduce((s, a) => s + (a && a.warmth ? a.warmth : 0), 0)
          );
          stats.health -= 1.8 * dt * (1 - warmth);
          stats.sanity -= 0.6 * dt * (1 - warmth);
        }

        updateHostileAI(wolves, 1.6, dt, "狼撲了上來，你感到一陣刺痛。");
        updateHostileAI(cultists, 1.9, dt, "邪教徒揮斧砍了過來！");
        updateHostileAI(alphas, 2.1, dt, "狼王的利爪狠狠劃過，劇痛襲來！", true);
        updateHostileAI(polarBears, 2.0, dt, "北極熊一巴掌打了過來！");
        updateHostileAI(lavaDemons, 2.0, dt, "熔岩惡魔滾燙的拳頭打了過來！");
        updateHostileAI(hellDemons, 2.0, dt, "地獄裡的熔岩惡魔打了過來！");
        updateHostileAI(mammoths, 2.5, dt, "長毛象用象牙撞了過來！");
        updateHostileAI(cultKings, 2.3, dt, "邪教王揮出恐怖的一擊！");
        updateHostileAI(skeletons, 1.8, dt, "骷髏揮劍砍了過來！");
        updateHostileAI(zombies, 1.9, dt, "殭屍的雙手抓了過來！");
        updateHostileAI(monsterVerities, 2.2, dt, "怪物版 Verity 張開大嘴，一口咬了下來！");

        // 建造模式：更新綠色預覽位置
        if (placing) updateGhostPosition();

        // 玩家建造的防禦設施
        const allHostileLists = [wolves, cultists, alphas, polarBears, lavaDemons, hellDemons, mammoths, cultKings, skeletons, zombies, monsterVerities];
        walls.forEach((w) => {
          allHostileLists.forEach((list) => {
            list.forEach((e) => {
              if (e.fleeing) return;
              const d = e.mesh.position.distanceTo(w.mesh.position);
              if (d < 1.6 && d > 0.001) {
                const away = _wallPush.subVectors(e.mesh.position, w.mesh.position);
                away.y = 0;
                away.normalize();
                e.mesh.position.addScaledVector(away, (1.6 - d) * 2 * dt);
              }
            });
          });
        });
        spikes.forEach((s) => {
          s.cooldown -= dt;
          if (s.cooldown > 0) return;
          let hit = false;
          allHostileLists.forEach((list) => {
            list.forEach((e) => {
              if (e.fleeing) return;
              if (e.mesh.position.distanceTo(s.mesh.position) < 1.3) {
                e.hp -= 1;
                hit = true;
              }
            });
          });
          if (hit) s.cooldown = 1.0;
        });
        towers.forEach((t) => {
          t.cooldown -= dt;
          if (t.cooldown > 0) return;
          let closest = null;
          let closestDist = 9;
          allHostileLists.forEach((list) => {
            list.forEach((e) => {
              if (e.fleeing) return;
              const d = e.mesh.position.distanceTo(t.mesh.position);
              if (d < closestDist) {
                closestDist = d;
                closest = e;
              }
            });
          });
          if (closest) {
            closest.hp -= 2;
            t.cooldown = 1.4;
          }
        });
        // 火焰附魔造成的燃燒傷害 / 毒長矛造成的中毒傷害
        allHostileLists.forEach((list) => {
          list.forEach((e) => {
            if (e.burning > 0) {
              e.burning -= dt;
              e.burnTick = (e.burnTick || 0) - dt;
              if (e.burnTick <= 0) {
                e.hp -= 1;
                e.burnTick = 0.5;
              }
            }
            if (e.poisoning > 0) {
              e.poisoning -= dt;
              e.poisonTick = (e.poisonTick || 0) - dt;
              if (e.poisonTick <= 0) {
                e.hp -= 0.8;
                e.poisonTick = 0.6;
              }
            }
          });
        });
        if (mammothCooldown > 0) mammothCooldown -= dt;
        allHostileLists.forEach((list) => {
          for (let i = list.length - 1; i >= 0; i--) {
            if (list[i].hp <= 0) {
              disposeMesh(list[i].mesh);
              scene.remove(list[i].mesh);
              list.splice(i, 1);
            }
          }
        });

        wanderFlee(deer, dt, 6, 10, CLEARING_R + 8, BOUNDARY_R - 4, 2.4);

        // 羊、豬：溫馴動物，會四處閒晃，靠近會小小躲開，但不會攻擊玩家
        wanderFlee(sheep, dt, 4, 6, CLEARING_R + 4, BOUNDARY_R - 6, 2);
        wanderFlee(pigs, dt, 4, 6, CLEARING_R + 4, BOUNDARY_R - 6, 2);

        // AI 同伴：戰鬥、採集、撿裝備，其餘時間鬆散地跟著玩家
        companions.forEach((c) => {
          // 冷卻計時
          if (c.attackCooldown > 0) c.attackCooldown -= dt;
          if (c.gatherCooldown > 0) c.gatherCooldown -= dt;
          if (c.hurtCooldown > 0) c.hurtCooldown -= dt;
          if (world.pvp) {
            pvpCompanionAI(c, dt);
            return;
          }
          if (c.hp < c.maxHp) c.hp = Math.min(c.maxHp, c.hp + 0.5 * dt);

          // 被玩家打過：生氣，追著玩家反擊
          if (c.angryTimer > 0) {
            if (world.spectator || world.dead) {
              c.angryTimer = 0;
            } else {
              c.angryTimer -= dt;
              if (c.angryTimer <= 0) {
                c.angryTimer = 0;
                chatPushRef.current(c.name, "哼……這次就原諒你！");
              } else {
                const adx = rig.position.x - c.mesh.position.x;
                const adz = rig.position.z - c.mesh.position.z;
                const ad = Math.hypot(adx, adz);
                if (ad > 70) {
                  c.angryTimer = 0;
                } else {
                  if (ad > 1.9) {
                    c.mesh.position.x += (adx / ad) * c.speed * 1.6 * dt;
                    c.mesh.position.z += (adz / ad) * c.speed * 1.6 * dt;
                  }
                  c.mesh.rotation.y = Math.atan2(adx, adz);
                  if (ad <= 2.2 && c.attackCooldown <= 0) {
                    c.attackCooldown = 1.2;
                    const w = WEAPONS[c.weaponKey];
                    damagePlayer(Math.min(25, 6 + (w ? w.dmg : 1) * 1.2), `${c.name} 生氣地打了你！`);
                  }
                  return;
                }
              }
            }
          }

          if (c.command) {
            c.commandTimer -= dt;
            if (c.commandTimer <= 0) c.command = null;
          }

          // 玩家叫他「過來」：直接優先跑向玩家身邊
          if (c.command === "follow") {
            const d = c.mesh.position.distanceTo(rig.position);
            if (d > 2.2) {
              const dir = _companionDir.subVectors(rig.position, c.mesh.position);
              dir.y = 0;
              dir.normalize();
              c.mesh.position.addScaledVector(dir, c.speed * 1.3 * dt);
              c.mesh.rotation.y = Math.atan2(dir.x, dir.z);
            } else {
              c.command = null;
            }
            return;
          }

          // 1. 附近有怪物：優先戰鬥（被叫去打怪時搜尋範圍會大幅擴大）
          let nearestHostile = null;
          let nearestHostileDist = c.command === "fight" ? 500 : 13;
          allHostileLists.forEach((list) => {
            list.forEach((e) => {
              if (e.fleeing) return;
              const d = c.mesh.position.distanceTo(e.mesh.position);
              if (d < nearestHostileDist) {
                nearestHostileDist = d;
                nearestHostile = e;
              }
            });
          });
          if (nearestHostile) {
            if (nearestHostileDist > 1.8) {
              const dir = _companionDir.subVectors(nearestHostile.mesh.position, c.mesh.position);
              dir.y = 0;
              dir.normalize();
              c.mesh.position.addScaledVector(dir, c.speed * 1.3 * dt);
              c.mesh.rotation.y = Math.atan2(dir.x, dir.z);
            } else if (c.attackCooldown <= 0) {
              c.attackCooldown = 1.2;
              const dmg = WEAPONS[c.weaponKey].dmg;
              nearestHostile.hp -= dmg;
              if (nearestHostile.hp <= 0) {
                pushMessage(`${c.name} 擊倒了一隻怪物！`);
              }
            }
            return;
          } else if (c.command === "fight") {
            c.command = null;
          }

          // 2. 還沒有武器：撿附近的武器（被叫去找裝備時搜尋範圍會大幅擴大）
          if (c.weaponKey === "fists") {
            let nearestW = null;
            let nearestWDist = c.command === "equip" ? 500 : 13;
            weaponPickups.forEach((p) => {
              const d = c.mesh.position.distanceTo(p.mesh.position);
              if (d < nearestWDist) {
                nearestWDist = d;
                nearestW = p;
              }
            });
            if (nearestW) {
              if (nearestWDist > 1) {
                const dir = _companionDir.subVectors(nearestW.mesh.position, c.mesh.position);
                dir.y = 0;
                dir.normalize();
                c.mesh.position.addScaledVector(dir, c.speed * dt);
                c.mesh.rotation.y = Math.atan2(dir.x, dir.z);
              } else {
                disposeMesh(nearestW.mesh);
                scene.remove(nearestW.mesh);
                const idx = weaponPickups.indexOf(nearestW);
                if (idx >= 0) weaponPickups.splice(idx, 1);
                c.weaponKey = nearestW.type;
                clearSlot(c.handSlot);
                const heldMesh = createWeaponMesh(nearestW.type);
                heldMesh.position.set(0, 0, 0);
                heldMesh.rotation.set(0, 0, 0);
                heldMesh.scale.setScalar(0.75);
                c.handSlot.add(heldMesh);
                pushMessage(`${c.name} 撿到了 ${WEAPONS[nearestW.type].name} 並裝備上了。`);
              }
              return;
            }
          }

          // 3. 有空的裝甲部位：撿附近的裝甲（被叫去找裝備時搜尋範圍會大幅擴大）
          let nearestA = null;
          let nearestADist = c.command === "equip" ? 500 : 13;
          armorPickups.forEach((a) => {
            const slot = ARMORS[a.type].slot;
            if (c.armorSlots[slot]) return;
            const d = c.mesh.position.distanceTo(a.mesh.position);
            if (d < nearestADist) {
              nearestADist = d;
              nearestA = a;
            }
          });
          if (nearestA) {
            if (nearestADist > 1) {
              const dir = _companionDir.subVectors(nearestA.mesh.position, c.mesh.position);
              dir.y = 0;
              dir.normalize();
              c.mesh.position.addScaledVector(dir, c.speed * dt);
              c.mesh.rotation.y = Math.atan2(dir.x, dir.z);
            } else {
              const armorInfo = ARMORS[nearestA.type];
              disposeMesh(nearestA.mesh);
              scene.remove(nearestA.mesh);
              const idx = armorPickups.indexOf(nearestA);
              if (idx >= 0) armorPickups.splice(idx, 1);
              c.armorSlots[armorInfo.slot] = nearestA.type;
              const wornMesh = createArmorMesh(nearestA.type);
              // 隊友模型原點在腳底、臉朝 +Z，各部位位置對照玩家身上的掛點（頭、胸、披風、腿、手）
              const WORN_POS = {
                helmet: [0, 1.73, 0, 0.95],
                chest: [0, 1.15, 0, 0.9],
                warmth: [0, 1.2, -0.16, 0.95],
                legs: [0, 0.65, 0, 0.85],
                hands: [0.3, 0.75, 0.06, 0.55],
              };
              const wp = WORN_POS[armorInfo.slot] || WORN_POS.chest;
              wornMesh.position.set(wp[0], wp[1], wp[2]);
              wornMesh.scale.setScalar(wp[3]);
              c.mesh.add(wornMesh);
              pushMessage(`${c.name} 撿到了 ${armorInfo.name} 並穿上了。`);
            }
            return;
          } else if (c.command === "equip") {
            c.command = null;
          }

          // 4. 附近有資源：幫忙採集（直接進玩家的背包，被叫去採集時搜尋範圍會大幅擴大）
          if (c.gatherCooldown <= 0) {
            let nearestR = null;
            let nearestRDist = c.command === "gather" ? 500 : 13;
            resourceNodes.forEach((n) => {
              if (!n.active) return;
              const d = c.mesh.position.distanceTo(n.mesh.position);
              if (d < nearestRDist) {
                nearestRDist = d;
                nearestR = n;
              }
            });
            if (nearestR) {
              if (nearestRDist > 1) {
                const dir = _companionDir.subVectors(nearestR.mesh.position, c.mesh.position);
                dir.y = 0;
                dir.normalize();
                c.mesh.position.addScaledVector(dir, c.speed * dt);
                c.mesh.rotation.y = Math.atan2(dir.x, dir.z);
              } else {
                nearestR.active = false;
                nearestR.mesh.visible = false;
                nearestR.respawnAt = world.elapsed + RESPAWN_SECONDS;
                c.gatherCooldown = 2;
                if (nearestR.type === "wood") {
                  const amt = Math.round(rand(3, 6));
                  stats.wood += amt;
                  pushMessage(`${c.name} 幫忙撿了 ${amt} 份柴薪。`);
                } else {
                  const amt = Math.round(rand(2, 5));
                  stats.food += amt;
                  pushMessage(`${c.name} 幫忙採了 ${amt} 份食物。`);
                  if (Math.random() < 0.95) {
                    const others = companions.filter((x) => x !== c).map((x) => x.name);
                    const playerLabel = playerNameRef.current;
                    const pool = [playerLabel, ...others];
                    const targetName = pool[Math.floor(Math.random() * pool.length)];
                    const shout =
                      targetName === playerLabel
                        ? "哇！你看，這裡有好多果子！快來看看！"
                        : `哇！${targetName}，這裡有好多果子！快來看看！`;
                    chatPushRef.current(c.name, shout);
                    setTimeout(() => {
                      chatPushRef.current(targetName, "真的嗎？我來看看！");
                    }, 500 + Math.random() * 500);
                    if (targetName !== playerLabel) {
                      const mate = companions.find((x) => x.name === targetName);
                      if (mate) {
                        mate.command = "gather";
                        mate.commandTimer = 8;
                      }
                    }
                  }
                }
              }
              return;
            } else if (c.command === "gather") {
              c.command = null;
            }
          }

          // 5. 沒事做：鬆散地跟著玩家
          const distToPlayer = c.mesh.position.distanceTo(rig.position);
          const distToTarget = c.mesh.position.distanceTo(c.target);
          if (distToPlayer > 11 || distToTarget < 0.6) {
            const a = rand(0, Math.PI * 2);
            const r = rand(2.5, 6.5);
            c.target.set(rig.position.x + Math.cos(a) * r, 0, rig.position.z + Math.sin(a) * r);
          }
          const dir = _companionDir.subVectors(c.target, c.mesh.position);
          dir.y = 0;
          if (dir.lengthSq() > 0.05) {
            dir.normalize();
            c.mesh.position.addScaledVector(dir, c.speed * dt);
            c.mesh.rotation.y = Math.atan2(dir.x, dir.z);
          }
        });

        // 在大廳待太久，同伴會提醒去踏方塊
        if (world.inLobby && !world.pvp) {
          lobbyIdleTimer += dt;
          if (lobbyIdleTimer > 25 && !lobbyReminded) {
            lobbyReminded = true;
            const c = COMPANIONS[Math.floor(Math.random() * COMPANIONS.length)];
            chatPushRef.current(c.name, "欸，前面那三個方塊踏上去按 E，就能進森林囉！");
          }
        } else {
          lobbyIdleTimer = 0;
          lobbyReminded = false;
        }

        // NPC 之間會自己互相聊天，偶爾會互相稱讚
        banterTimer -= dt;
        if (banterTimer <= 0 && companions.length >= 2) {
          banterTimer = rand(22, 42);
          const a = companions[Math.floor(Math.random() * companions.length)];
          let b = companions[Math.floor(Math.random() * companions.length)];
          let tries = 0;
          while (b === a && tries < 5) {
            b = companions[Math.floor(Math.random() * companions.length)];
            tries++;
          }
          if (b !== a && Math.random() < 0.35) {
            const compliment = COMPLIMENT_LINES[Math.floor(Math.random() * COMPLIMENT_LINES.length)];
            chatPushRef.current(a.name, `${b.name}，${compliment}`);
            if (Math.random() < 0.75) {
              const resp = Math.random() < 0.5 ? "謝謝你稱讚我！" : `${a.name}，你嘴真甜！`;
              setTimeout(() => chatPushRef.current(b.name, resp), 500 + Math.random() * 500);
            }
          } else {
            const line = BANTER_LINES[Math.floor(Math.random() * BANTER_LINES.length)];
            const text = b !== a && Math.random() < 0.5 ? `${b.name}，${line}` : line;
            chatPushRef.current(a.name, text);
          }
        }

        // 有生肉的話，同伴偶爾會主動烤肉——可能分給受傷的你、自己吃掉，或分給其他隊友
        if (!world.inLobby && companions.length > 0) {
          if (meatSharePending > 0) {
            meatSharePending -= dt;
            if (meatSharePending <= 0) {
              if (stats.meat >= 1) {
                const offerer = meatShareOfferer;
                const hurt = stats.health < world.maxHealth;
                const roll = Math.random();
                if (hurt && roll < 0.55) {
                  // 分給受傷的你
                  stats.meat -= 1;
                  stats.health = clamp(stats.health + 12, 0, world.maxHealth);
                  const eatLine = Math.random() < 0.5 ? "好香喔！" : "我要！";
                  chatPushRef.current(offerer, eatLine);
                  pushMessage(`${offerer} 把烤肉分給了你，體力恢復了一些。`);
                } else if (companions.length >= 2 && roll < 0.8) {
                  // 分給其他隊友
                  stats.meat -= 1;
                  let mate = companions[Math.floor(Math.random() * companions.length)];
                  let tries = 0;
                  while (mate.name === offerer && tries < 5) {
                    mate = companions[Math.floor(Math.random() * companions.length)];
                    tries++;
                  }
                  chatPushRef.current(offerer, `${mate.name}，這個給你！`);
                  const eatLine = Math.random() < 0.5 ? "好香喔！" : "我要！";
                  setTimeout(() => chatPushRef.current(mate.name, eatLine), 500 + Math.random() * 400);
                } else {
                  // 自己吃掉
                  stats.meat -= 1;
                  chatPushRef.current(offerer, "算了，我自己吃掉好了！");
                  const eatLine = Math.random() < 0.5 ? "好香喔！" : "我要！";
                  setTimeout(() => chatPushRef.current(offerer, eatLine), 500 + Math.random() * 400);
                }
              }
              meatShareCooldown = rand(30, 50);
              meatShareOfferer = null;
            }
          } else if (meatShareCooldown > 0) {
            meatShareCooldown -= dt;
          } else if (stats.meat >= 1 && (stats.health < 65 || Math.random() < 0.5)) {
            const offerer = companions[Math.floor(Math.random() * companions.length)];
            meatShareOfferer = offerer.name;
            chatPushRef.current(offerer.name, "這塊肉誰要吃？");
            meatSharePending = 2.4;
          }
        }

        if (world.phaseLeft <= 0) {
          if (world.phase === "day") {
            beginNight();
          } else {
            const nextNight = world.night + 1;
            if (nextNight > TOTAL_NIGHTS) {
              endGame("", true);
            } else {
              world.night = nextNight;
              beginDay();
            }
          }
        }

        applyStructureCollisions();

        stats.health = clamp(stats.health, 0, world.maxHealth);
        stats.sanity = clamp(stats.sanity);
        if (world.spectator) {
          // 隱身觀看模式：不會再受到任何傷害
          stats.health = world.maxHealth;
          stats.sanity = 100;
        } else if (!world.dead && world.pvp && (stats.health <= 0 || stats.sanity <= 0)) {
          endPvp(false); // PVP 輸了：回到大廳，沒有任何損失
        } else if (!world.dead && (stats.health <= 0 || stats.sanity <= 0)) {
          world.dead = true;
          const cause =
            stats.health <= 0
              ? `你的身體撐不住了，在第 ${world.night} 夜倒下，再也沒有醒來。`
              : `第 ${world.night} 夜，黑暗吞沒了你的心智，你消失在林子深處。`;
          SFX.death();
          setDeathCause(cause);
          setDeathChoice(true);
          lastDeathCause = cause;
        }
      }

      // 每隔一段時間就自動存檔一次，不用等到換日夜才存，才不會漏掉剛採到的資源
      if (!world.inLobby && !world.ended && !world.dead) {
        saveAccum += dt;
        if (saveAccum > 20) {
          saveAccum = 0;
          saveGame();
        }
      }

      hudAccum += dt;
      if (hudAccum > 0.15) {
        hudAccum = 0;
        let prompt = "";
        if (world.carryTarget) {
          prompt = "把生肉收進物品欄";
        } else if (placing) {
          prompt = "放置建築";
        } else {
          const fireDist = Math.hypot(rig.position.x, rig.position.z);
          const workbenchDist = rig.position.distanceTo(workbenchMesh.position);
          const enchantDist = rig.position.distanceTo(enchantTableMesh.position);
          if (world.inLobby && !world.pvp && Math.hypot(rig.position.x - pvpPadMesh.position.x, rig.position.z - pvpPadMesh.position.z) < 2.0) {
            prompt = "開啟 PVP 競技場";
          } else if (verity.state === "placed" && verityNearHorizontal(3)) {
            prompt = "拿起 Verity";
          } else if (fireDist < 3 && stats.meat > 0) {
            prompt = "烤肉";
          } else if (fireDist < 3 && world.fireFuel < 96) {
            prompt = "加柴薪維持營火";
          } else if (rig.position.distanceTo(bucketMesh.position) < 2.6) {
            prompt = world.carryingWater ? "水桶已經裝滿了" : "打一桶水";
          } else if (Math.hypot(rig.position.x - POND_POS.x, rig.position.z - POND_POS.z) < 7) {
            prompt = stats.thirst >= 100 ? "已經不渴了" : "喝池塘水解渴";
          } else if (cauldrons.some((c) => rig.position.distanceTo(c.mesh.position) < 3)) {
            const c = cauldrons.find((c) => rig.position.distanceTo(c.mesh.position) < 3);
            prompt = !c.hasWater ? (world.carryingWater ? "把水倒進大鍋" : "大鍋是空的，先去打水") : stats.meat < 1 ? "沒有生肉可以煮湯" : "把生肉丟進大鍋煮湯";
          } else if (workbenchDist < 3.4) {
            prompt = "使用工作台";
          } else if (enchantDist < 3.6) {
            prompt = "使用附魔台";
          } else if (world.caveFound && rig.position.distanceTo(caveEntranceMesh.position) < 3.4) {
            prompt = caveChestOpened
              ? "洞穴已經沒東西了"
              : world.owned.includes("woodpickaxe") || world.owned.includes("stonepickaxe")
              ? "挖開洞穴入口"
              : "需要十字鎬才能挖開";
          } else if (rig.position.distanceTo(caveReturnMesh.position) < 3.4) {
            prompt = "離開洞穴";
          } else if (rig.position.distanceTo(caveChestMesh.position) < 3) {
            prompt = caveChestOpened ? "寶箱是空的" : "打開寶箱";
          } else {
            let bestD = INTERACT_RANGE;
            resourceNodes.forEach((n) => {
              if (!n.active) return;
              const d = rig.position.distanceTo(n.mesh.position);
              if (d < bestD) {
                bestD = d;
                prompt = n.type === "wood" ? "撿柴薪" : n.type === "stone" ? (world.equipped.mine ? "挖石頭" : "需要十字鎬才能挖") : "採食物";
              }
            });
            weaponPickups.forEach((p) => {
              const d = rig.position.distanceTo(p.mesh.position);
              if (d < bestD) {
                bestD = d;
                prompt = `拾取 ${WEAPONS[p.type].name}`;
              }
            });
            armorPickups.forEach((a) => {
              const d = rig.position.distanceTo(a.mesh.position);
              if (d < bestD) {
                bestD = d;
                prompt = `拾取 ${ARMORS[a.type].name}`;
              }
            });
            gemPickups.forEach((gp) => {
              const d = rig.position.distanceTo(gp.mesh.position);
              if (d < bestD) {
                bestD = d;
                prompt = "撿紅色寶石";
              }
            });
          }
        }
        setHud({
          health: stats.health,
          sanity: stats.sanity,
          thirst: stats.thirst,
          wood: stats.wood,
          food: stats.food,
          stone: stats.stone,
          night: world.night,
          phase: world.phase,
          phaseLeft: Math.max(0, world.phaseLeft),
          bloodMoon: world.bloodMoon,
          weaponName: world.equipped.name,
          weaponDmg: world.equipped.dmg,
          weaponKey: world.equipped.key,
          owned: world.owned,
          armor: {
            helmet: world.armor.helmet ? world.armor.helmet.name : "",
            chest: world.armor.chest ? world.armor.chest.name : "",
            legs: world.armor.legs ? world.armor.legs.name : "",
            hands: world.armor.hands ? world.armor.hands.name : "",
            warmth: world.armor.warmth ? world.armor.warmth.name : "",
          },
          meat: stats.meat,
          gems: stats.gems,
          coins: stats.coins,
          soup: stats.soup,
          roastedMeat: stats.roastedMeat,
          ribs: stats.ribs,
          verityState: verity.state,
          pvp: world.pvp,
          charge: world.charging ? Math.min(1, world.chargeT / 1.4) : 0,
          canRoast: !world.inLobby && stats.meat > 0 && Math.hypot(rig.position.x, rig.position.z) < 3,
          carryingWater: world.carryingWater,
          playerClass: world.playerClass,
          inLobby: world.inLobby,
          countdown: world.countdown,
          weaponEnchanted: !!world.weaponEnchants[world.equipped.key],
          weaponIsGun: !!world.equipped.gun,
          armorEnchant: { ...world.armorEnchants },
          prompt: prompt ? (isTouch ? `按下方按鈕 ${prompt}` : `按 E ${prompt}`) : "",
          carrying: !!world.carryTarget,
          spectator: world.spectator,
          companionsAlive: companions.length,
          coldWarning: world.coldWarning,
          coldFrac: Math.max(0, Math.min(1, 1 - (world.coldTime - COLD_GRACE) / COLD_DANGER)),
          caveFound: world.caveFound,
          caveBearing: (() => {
            const dx = CAVE_POS.x - rig.position.x;
            const dz = CAVE_POS.z - rig.position.z;
            const ang = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
            const dirs = ["北", "東北", "東", "東南", "南", "西南", "西", "西北"];
            return dirs[Math.round(ang / 45) % 8];
          })(),
          caveDist: Math.round(Math.hypot(CAVE_POS.x - rig.position.x, CAVE_POS.z - rig.position.z)),
          muted: world.muted,
        });
      }

      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(tick);

    const onResize = () => {
      const w = mount.clientWidth || width;
      const h = mount.clientHeight || height;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    pushMessage(`第 1 夜——你在篝火邊醒來，剩下 ${TOTAL_NIGHTS} 個夜晚要熬。`);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("mousemove", onMouseMove);
      renderer.domElement.removeEventListener("mousedown", onCanvasMouseDown);
      document.removeEventListener("mouseup", onDocMouseUp);
      mount.removeEventListener("touchstart", beginActive);
      mount.removeEventListener("mousedown", beginActive);
      if (isTouch) {
        const pad = joystickPadRef.current;
        const look = lookLayerRef.current;
        const bInt = btnInteractRef.current;
        const bAtk = btnAttackRef.current;
        const bSwi = btnSwitchRef.current;
        const bView = btnViewRef.current;
        const bJump = btnJumpRef.current;
        const bCrouch = btnCrouchRef.current;
        if (pad) {
          pad.removeEventListener("touchstart", joyStart);
          pad.removeEventListener("touchmove", joyMove);
          pad.removeEventListener("touchend", joyEnd);
          pad.removeEventListener("touchcancel", joyEnd);
        }
        if (look) {
          look.removeEventListener("touchstart", lookStart);
          look.removeEventListener("touchmove", lookMove);
          look.removeEventListener("touchend", lookEnd);
          look.removeEventListener("touchcancel", lookEnd);
        }
        if (bInt) bInt.removeEventListener("touchstart", onInteractBtn);
        if (bAtk) bAtk.removeEventListener("touchstart", onAttackBtn);
        if (bAtk) bAtk.removeEventListener("touchend", onAttackBtnEnd);
        if (bAtk) bAtk.removeEventListener("touchcancel", onAttackBtnEnd);
        if (bSwi) bSwi.removeEventListener("touchstart", onSwitchBtn);
        if (bView) bView.removeEventListener("touchstart", onViewBtn);
        if (bJump) bJump.removeEventListener("touchstart", onJumpBtn);
        if (bJump) bJump.removeEventListener("touchend", onJumpEnd);
        if (bJump) bJump.removeEventListener("touchcancel", onJumpEnd);
        if (bCrouch) {
          bCrouch.removeEventListener("touchstart", onCrouchStart);
          bCrouch.removeEventListener("touchend", onCrouchEnd);
          bCrouch.removeEventListener("touchcancel", onCrouchEnd);
        }
      }
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [screen, sessionId, isTouch]);

  /* ---------------- 畫面 ---------------- */

  if (screen === "title") {
    return (
      <div className="app title-screen">
        <Styles />
        <button
          className="lang-toggle"
          onClick={() => setLang((l) => (l === "zh" ? "en" : "zh"))}
        >
          {lang === "zh" ? "中 / EN" : "EN / 中"}
        </button>
        <div className="title-content">
          <div className="title-eyebrow">{L("生 存 九 十 九 夜　·　3D 探索版", "SURVIVE 99 NIGHTS · 3D EDITION")}</div>
          <h1 className="title-heading">{L("森林 99 夜", "Forest 99 Nights")}</h1>
          <p className="title-desc">
            {L(
              "白天在林間探索，撿柴、採食、找武器；入夜後守著篝火，擊退逼近的狼群。",
              "Explore by day for wood, food and weapons; defend your campfire from wolves at night."
            )}
          </p>
          <div className="controls-box">
            {isTouch ? (
              <>
                <div><b>{L("左下搖桿", "Left joystick")}</b> {L("移動（推到底＝衝刺，消耗食物）", "Move (push to edge to sprint, uses food)")}</div>
                <div><b>{L("右下按鈕", "Bottom-right buttons")}</b> {L("換武器／視角／拾取／攻擊／跳躍／蹲下", "Switch weapon / view / pickup / attack / jump / crouch")}</div>
                <div>{L("點擊畫面開始遊戲", "Tap the screen to start")}</div>
              </>
            ) : (
              <>
                <div><b>WASD</b> {L("移動", "Move")}　<b>{L("按住滑鼠拖曳", "Hold & drag mouse")}</b> {L("環視（或方向鍵）", "Look around (or arrow keys)")}</div>
                <div><b>Shift</b> {L("衝刺（耗食物）", "Sprint (uses food)")}　<b>{L("空白鍵", "Space")}</b> {L("跳躍", "Jump")}　<b>C</b> {L("蹲下", "Crouch")}</div>
                <div><b>E</b> {L("拾取／採集", "Pickup / Gather")}　<b>Q</b> {L("切換武器", "Switch weapon")}　<b>V</b> {L("第三人稱", "3rd person")}　<b>{L("快速點擊", "Quick click")}</b> {L("攻擊", "Attack")}</div>
                <div>{L("點擊畫面開始遊戲", "Click the screen to start")}</div>
              </>
            )}
          </div>
          <button className="btn btn-primary" onClick={newGame}>
            {L("走進森林", "Enter the Forest")}
          </button>
          {hasSave && (
            <button className="btn btn-secondary" style={{ marginTop: "10px" }} onClick={continueGame}>
              {L("繼續上次的進度", "Continue Last Save")}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (screen === "win") {
    return (
      <div className="app end-screen win-screen">
        <Styles />
        <Sun size={40} className="end-icon" />
        <div className="title-eyebrow">{L("黎 明 降 臨", "DAWN HAS COME")}</div>
        <h1 className="title-heading">{L("你活過了第 99 夜", "You survived Night 99")}</h1>
        <p className="title-desc">{L("天光第一次真正地照進林子，你收拾起行囊，朝森林邊緣走去。", "For the first time, real daylight breaks through the trees. You gather your things and walk toward the forest's edge.")}</p>
        <button className="btn btn-primary" onClick={newGame}>
          {L("再挑戰一次", "Play Again")}
        </button>
      </div>
    );
  }

  if (screen === "lose") {
    return (
      <div className="app end-screen lose-screen">
        <Styles />
        <Skull size={40} className="end-icon" />
        <div className="title-eyebrow">{L("故 事 中 斷", "THE STORY ENDS")}</div>
        <h1 className="title-heading">{L(`第 ${hud.night} 夜`, `Night ${hud.night}`)}</h1>
        <p className="title-desc">{deathCause}</p>
        <button className="btn btn-primary" onClick={newGame}>
          {L("重新開始", "Restart")}
        </button>
      </div>
    );
  }

  const phasePct = Math.max(
    0,
    Math.min(100, (hud.phaseLeft / (hud.phase === "day" ? DAY_SECONDS : NIGHT_SECONDS)) * 100)
  );

  return (
    <div className="app play-screen">
      <Styles />
      <div ref={mountRef} className="canvas-mount" tabIndex={-1} />

      <div className="hud-overlay">
        {isTouch && <div ref={lookLayerRef} className="touch-look-layer" />}

        <div className="hud-top">
          <div className="hud-stats">
            <StatBar icon={Heart} label="體力" value={hud.health} color="#c85a4a" glow={hud.health < 25} />
            <StatBar icon={Brain} label="心神" value={hud.sanity} color="#7fa3c9" glow={hud.sanity < 25} />
            <StatBar icon={Droplet} label="口渴" value={hud.thirst} color="#4fa3d9" glow={hud.thirst < 25} />
            <StatBar icon={TreePine} label="柴薪" value={Math.min(hud.wood, 100)} color="#7a9b5e" />
            <StatBar icon={Apple} label="食物" value={Math.min(hud.food, 100)} color="#d99a3d" />
          </div>
          <div className="hud-night">
            <div className="night-num">{hud.night}</div>
            <div className="night-total">/ {TOTAL_NIGHTS} 夜</div>
            <div className={`phase-badge ${hud.phase}`}>
              {hud.phase === "day" ? <Sun size={12} /> : <Moon size={12} />}
              {hud.phase === "day" ? "白晝" : "黑夜"}
            </div>
            {hud.bloodMoon && hud.phase === "night" && <div className="bloodmoon-badge">🩸 血月</div>}
            {hud.spectator && <div className="bloodmoon-badge" style={{ background: "rgba(120,140,170,0.4)", color: "#dbe6f2" }}>👻 隱身觀看模式</div>}
            {hud.pvp && (
              <div className="bloodmoon-badge" style={{ background: "rgba(220,60,60,0.38)", color: "#ffd6d6" }}>
                ⚔️ PVP：還剩 {hud.companionsAlive} 位 NPC
              </div>
            )}
            {hud.caveFound && hud.caveDist > 6 && (
              <div className="bloodmoon-badge" style={{ background: "rgba(90,200,255,0.3)", color: "#dbf2ff" }}>
                🕳️ 洞穴在{hud.caveBearing}方 約{hud.caveDist}公尺
              </div>
            )}
            <div className="phase-track">
              <div className="phase-fill" style={{ width: `${phasePct}%` }} />
            </div>
            <button
              className="inv-toggle"
              onClick={() => setInvOpen((v) => !v)}
              onTouchEnd={(e) => {
                e.preventDefault();
                setInvOpen((v) => !v);
              }}
            >
              <Backpack size={14} />
              物品欄
            </button>
            {invOpen && (
              <div className="inv-panel">
                <div className="inv-title">裝備欄</div>
                {ARMOR_SLOTS.map((slot) => (
                  <div key={slot} className={`inv-slot ${hud.armor[slot] ? "filled" : ""}`}>
                    <Shield size={13} />
                    <span className="inv-slot-label">{SLOT_LABELS[slot]}</span>
                    <span className="inv-slot-value">{hud.armor[slot] || "空"}</span>
                  </div>
                ))}
                <div className="inv-title" style={{ marginTop: 6 }}>
                  武器（點名字切換）
                </div>
                {hud.owned.map((key) => (
                  <button
                    key={key}
                    className={`inv-slot inv-slot-btn ${key === hud.weaponKey ? "filled" : ""}`}
                    onClick={() => equipRef.current(key)}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      equipRef.current(key);
                    }}
                  >
                    <Sword size={13} />
                    <span className="inv-slot-label">{WEAPONS[key].name}</span>
                    <span className="inv-slot-value">攻 {WEAPONS[key].dmg}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {!isTouch && !hud.carrying && !hud.spectator && <div className="crosshair" />}
        {hud.carrying && !hud.spectator && <div className="crosshair-carry" />}
        {hud.prompt && <div className="prompt">{hud.prompt}</div>}

        <div className="messages">
          {messages.map((m) => (
            <div key={m.id} className="msg-line">
              {m.text}
            </div>
          ))}
        </div>

        <div className="equip-bar">
          {hud.charge > 0.03 && (
            <div className="charge-meter">
              <div className="charge-fill" style={{ width: `${hud.charge * 100}%` }} />
            </div>
          )}
          {hud.verityState === "follow" && (
            <button
              className="verity-put-btn"
              onClick={() => verityRef.current()}
              onTouchEnd={(e) => {
                e.preventDefault();
                verityRef.current();
              }}
            >
              😀 放下 Verity (G)
            </button>
          )}
          {hud.canRoast && (
            <button
              className="roast-all-btn"
              onClick={() => roastAllRef.current()}
              onTouchEnd={(e) => {
                e.preventDefault();
                roastAllRef.current();
              }}
            >
              🔥 {L("全部烤熟", "Roast All")} (x{hud.meat})
            </button>
          )}
          {hud.coldWarning && (
            <div className="cold-meter">
              <div className="cold-meter-marker" style={{ left: `${hud.coldFrac * 100}%` }} />
            </div>
          )}
          <div className="equip-current">
            <Sword size={14} />
            <span>{hud.weaponName}</span>
            <span className="weapon-dmg">攻 {hud.weaponDmg}</span>
            {hud.meat > 0 && (
              <>
                <span className="equip-sep" />
                <button
                  className="meat-chip"
                  onClick={() => eatMeatRef.current()}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    eatMeatRef.current();
                  }}
                >
                  <Drumstick size={14} />
                  生肉 x{hud.meat}
                </button>
              </>
            )}
            {hud.soup > 0 && (
              <>
                <span className="equip-sep" />
                <button
                  className="meat-chip"
                  onClick={() => drinkSoupRef.current()}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    drinkSoupRef.current();
                  }}
                >
                  🍲 {L("熱湯", "Soup")} x{hud.soup}
                </button>
              </>
            )}
            {hud.roastedMeat > 0 && (
              <>
                <span className="equip-sep" />
                <button
                  className="meat-chip"
                  onClick={() => eatRoastedMeatRef.current()}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    eatRoastedMeatRef.current();
                  }}
                >
                  🍖 {L("烤肉", "Roasted Meat")} x{hud.roastedMeat}
                </button>
              </>
            )}
            {hud.ribs > 0 && (
              <>
                <span className="equip-sep" />
                <button
                  className="meat-chip"
                  onClick={() => eatRibsRef.current()}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    eatRibsRef.current();
                  }}
                >
                  🍗 {L("長毛象肋排", "Mammoth Ribs")} x{hud.ribs}
                </button>
              </>
            )}
            {hud.carryingWater && (
              <>
                <span className="equip-sep" />
                <span className="meat-chip" style={{ cursor: "default" }}>
                  🪣 {L("一桶水", "Bucket of Water")}
                </span>
              </>
            )}
          </div>
          <div className="equip-list">
            {hud.owned.map((key) => (
              <button
                key={key}
                className={`equip-chip ${key === hud.weaponKey ? "active" : ""}`}
                onClick={() => equipRef.current(key)}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  equipRef.current(key);
                }}
              >
                {itemName(WEAPONS[key])}
              </button>
            ))}
          </div>
        </div>

        {isTouch && (
          <>
            <div ref={joystickPadRef} className="joystick-pad">
              <div ref={joystickKnobRef} className="joystick-knob" />
            </div>
            <div className="touch-buttons">
              <div className="touch-btn-row">
                <button ref={btnSwitchRef} className="touch-btn touch-btn-switch" onClick={(e) => e.preventDefault()}>
                  換武器
                </button>
                <button ref={btnViewRef} className="touch-btn touch-btn-view" onClick={(e) => e.preventDefault()}>
                  視角
                </button>
              </div>
              <div className="touch-btn-row">
                <button ref={btnInteractRef} className="touch-btn touch-btn-interact" onClick={(e) => e.preventDefault()}>
                  拾取
                </button>
                <button ref={btnAttackRef} className="touch-btn touch-btn-attack" onClick={(e) => e.preventDefault()}>
                  攻擊
                </button>
              </div>
              <div className="touch-btn-row">
                <button ref={btnJumpRef} className="touch-btn touch-btn-jump" onClick={(e) => e.preventDefault()}>
                  跳躍
                </button>
                <button ref={btnCrouchRef} className="touch-btn touch-btn-crouch" onClick={(e) => e.preventDefault()}>
                  蹲下
                </button>
              </div>
            </div>
          </>
        )}

        {deathChoice && (
          <div className="shop-overlay">
            <div className="shop-panel death-choice-panel">
              <div className="shop-title">{L("你倒下了……", "You have fallen...")}</div>
              <p className="title-desc">{deathCause}</p>
              <button className="btn btn-primary" onClick={() => exitToLobbyRef.current()}>
                {L("退出到大廳", "Exit to Lobby")}
              </button>
              <button
                className="btn btn-secondary"
                disabled={hud.companionsAlive === 0}
                onClick={() => chooseSpectatorRef.current()}
              >
                {L("進入隱身觀看模式", "Enter Spectator Mode")}{hud.companionsAlive === 0 ? L("（沒有同伴了）", " (no teammates left)") : ""}
              </button>
              <p className="title-desc" style={{ fontSize: "0.8em", opacity: 0.75 }}>
                {L(
                  "隱身觀看模式：你不能再戰鬥或操作，只能在旁邊看著同伴們繼續冒險。",
                  "Spectator Mode: you can no longer fight or interact, but can watch your teammates continue the adventure."
                )}
              </p>
            </div>
          </div>
        )}

        {shopOpen && (
          <div className="shop-overlay">
            <div className="shop-panel">
              <div className="shop-title">{L("商人的貨物", "Merchant's Goods")}　　{L("柴薪", "Wood")} {hud.wood}</div>
              {SHOP_ITEMS.map((item) => (
                <div key={item.type} className="shop-row">
                  <span className="shop-row-name">{itemName(item)}</span>
                  <button
                    className="shop-buy-btn"
                    onClick={() => buyRef.current(item.type)}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      buyRef.current(item.type);
                    }}
                  >
                    {L("柴", "W")} {item.cost}
                  </button>
                </div>
              ))}
              <button className="shop-close-btn" onClick={() => setShopOpen(false)}>
                {L("離開", "Close")}
              </button>
            </div>
          </div>
        )}

        {craftOpen && (
          <div className="shop-overlay">
            <div className="shop-panel">
              <div className="shop-title">{L("工作台", "Workbench")}　　{L("柴薪", "Wood")} {hud.wood}　{L("石頭", "Stone")} {hud.stone}</div>
              <div className="inv-title">{L("合成武器", "Craft Weapon")}</div>
              {CRAFT_WEAPONS.map((item) => (
                <div key={item.type} className="shop-row">
                  <span className="shop-row-name">{itemName(item)}</span>
                  <button
                    className="shop-buy-btn"
                    onClick={() => craftWeaponRef.current(item.type)}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      craftWeaponRef.current(item.type);
                    }}
                  >
                    {item.costType === "stone" ? L("石", "S") : L("柴", "W")} {item.cost}
                  </button>
                </div>
              ))}
              <div className="inv-title" style={{ marginTop: 4 }}>
                {L("建造藍圖", "Blueprints")}
              </div>
              {BLUEPRINTS.filter((item) => item.type !== "cauldron").map((item) => (
                <div key={item.type} className="shop-row">
                  <span className="shop-row-name">
                    {itemName(item)}
                    <span className="shop-row-desc"> · {itemDesc(item)}</span>
                  </span>
                  <button
                    className="shop-buy-btn"
                    onClick={() => startPlacingRef.current(item.type)}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      startPlacingRef.current(item.type);
                    }}
                  >
                    {L("柴", "W")} {item.cost}
                  </button>
                </div>
              ))}
              <button className="shop-close-btn" onClick={() => setCraftOpen(false)}>
                {L("離開", "Close")}
              </button>
            </div>
          </div>
        )}

        {enchantOpen && (
          <div className="shop-overlay">
            <div className="shop-panel">
              <div className="shop-title">{L("附魔台", "Enchanting Table")}　　💎 {hud.gems}</div>
              <div className="inv-title">{L("武器附魔 · 火焰", "Weapon Enchant · Fire")}</div>
              <div className="shop-row">
                <span className="shop-row-name">
                  {hud.weaponName}
                  <span className="shop-row-desc">
                    {" "}
                    · {hud.weaponEnchanted ? L("已附魔", "Enchanted") : L("攻擊會讓敵人燒起來", "Attacks set enemies on fire")}
                  </span>
                </span>
                <button
                  className="shop-buy-btn"
                  disabled={hud.weaponEnchanted}
                  onClick={() => enchantWeaponRef.current()}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    enchantWeaponRef.current();
                  }}
                >
                  💎 {GEM_WEAPON_COST}
                </button>
              </div>
              <div className="inv-title" style={{ marginTop: 4 }}>
                {L("裝備附魔 · Protection Lv1", "Armor Enchant · Protection Lv1")}
              </div>
              {["helmet", "chest", "legs"].map((slot) => (
                <div key={slot} className="shop-row">
                  <span className="shop-row-name">
                    {slotLabel(slot)}
                    <span className="shop-row-desc">
                      {" "}
                      · {hud.armor[slot] ? (hud.armorEnchant[slot] >= 1 ? L("已附魔", "Enchanted") : L("未附魔", "Not enchanted")) : L("未裝備", "Not equipped")}
                    </span>
                  </span>
                  <button
                    className="shop-buy-btn"
                    disabled={!hud.armor[slot] || hud.armorEnchant[slot] >= 1}
                    onClick={() => enchantArmorRef.current(slot)}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      enchantArmorRef.current(slot);
                    }}
                  >
                    💎 {GEM_ARMOR_COST}
                  </button>
                </div>
              ))}
              <button className="shop-close-btn" onClick={() => setEnchantOpen(false)}>
                {L("離開", "Close")}
              </button>
            </div>
          </div>
        )}

        {classOpen && (
          <div className="shop-overlay">
            <div className="shop-panel">
              <div className="shop-title">{L("職業店", "Class Shop")}　　🔵 {hud.coins}</div>
              <div className="shop-row-desc" style={{ marginBottom: 4 }}>
                {L("目前職業", "Current class")}：{hud.playerClass ? itemName(CLASSES.find((c) => c.key === hud.playerClass)) : L("尚未選擇", "None selected")}
              </div>
              {CLASSES.map((c) => (
                <div key={c.key} className="shop-row">
                  <span className="shop-row-name">
                    {itemName(c)}
                    <span className="shop-row-desc"> · {itemDesc(c)}</span>
                  </span>
                  <button
                    className="shop-buy-btn"
                    disabled={hud.playerClass === c.key}
                    onClick={() => selectClassRef.current(c.key)}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      selectClassRef.current(c.key);
                    }}
                  >
                    🔵 {c.cost}
                  </button>
                </div>
              ))}
              <button className="shop-close-btn" onClick={() => setClassOpen(false)}>
                {L("離開", "Close")}
              </button>
            </div>
          </div>
        )}

        {placingType && (
          <div className="placing-banner">
            正在放置「{BLUEPRINTS.find((b) => b.type === placingType)?.name}」——
            {isTouch ? "按拾取鍵確認、攻擊鍵取消" : "按 E 確認、空白鍵/點擊取消"}
          </div>
        )}

        {hud.inLobby && hud.countdown > 0 && (
          <div className="placing-banner">倒數 {Math.ceil(hud.countdown)} 秒後傳送到森林……</div>
        )}

        {started && hud.weaponIsGun && !hud.inLobby && (
          <div
            className="aim-reticle"
            style={{ left: `${aimPos.x * 100}%`, top: `${aimPos.y * 100}%` }}
            onPointerDown={(e) => {
              e.preventDefault();
              aimDragRef.current = true;
              moveAim(e.clientX, e.clientY);
              try {
                e.target.setPointerCapture(e.pointerId);
              } catch (err) {}
            }}
            onPointerMove={(e) => {
              if (!aimDragRef.current) return;
              moveAim(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              aimDragRef.current = false;
            }}
          >
            ✛
          </div>
        )}

        <button
          className="chat-toggle"
          onClick={() => setChatOpen((v) => !v)}
          onTouchEnd={(e) => {
            e.preventDefault();
            setChatOpen((v) => !v);
          }}
        >
          💬
        </button>

        <button
          className="lang-toggle lang-toggle-ingame"
          onClick={() => setLang((l) => (l === "zh" ? "en" : "zh"))}
          onTouchEnd={(e) => {
            e.preventDefault();
            setLang((l) => (l === "zh" ? "en" : "zh"));
          }}
        >
          {lang === "zh" ? "中/EN" : "EN/中"}
        </button>

        {voiceStatus && <div className="voice-status">{voiceStatus}</div>}
        <button
          className={`lang-toggle mic-toggle ${voiceListening ? "listening" : ""}`}
          onClick={() => toggleVoice()}
          onTouchEnd={(e) => {
            e.preventDefault();
            toggleVoice();
          }}
        >
          🎤
        </button>

        <button
          className="lang-toggle mute-toggle"
          onClick={() => toggleMuteRef.current()}
          onTouchEnd={(e) => {
            e.preventDefault();
            toggleMuteRef.current();
          }}
        >
          {hud.muted ? "🔇" : "🔊"}
        </button>

        {chatOpen && (
          <div className="chat-panel">
            <div className="chat-title">
              聊天室
              <button className="chat-close" onClick={() => setChatOpen(false)}>
                ✕
              </button>
            </div>
            <div className="chat-log">
              {chatLog.map((m) => (
                <div key={m.id} className={`chat-line ${m.sender === playerNameRef.current ? "me" : ""}`}>
                  <span className="chat-sender">{m.sender}：</span>
                  {m.text}
                </div>
              ))}
            </div>
            {verityThinking && <div className="chat-line"><span className="chat-sender">Verity：</span>想一想……</div>}
            <button
              className={`verity-toggle ${verityMode ? "on" : ""}`}
              onClick={() => setVerityMode((v) => !v)}
            >
              {verityMode ? "😀 正在問 Verity（點一下切回隊友）" : "😀 問 Verity"}
            </button>
            <div className="chat-input-row">
              <input
                className="chat-input"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendChat();
                }}
                placeholder={verityMode ? "問 Verity 任何問題……" : "輸入文字聊天……"}
                maxLength={80}
              />
              <button className="chat-send" onClick={sendChat}>
                送出
              </button>
            </div>
          </div>
        )}

        {!started && (
          <div className="lock-overlay">
            <div className="lock-box">
              <div className="lock-title">{L("輸入名字後開始遊戲", "Enter your name to start")}</div>
              <input
                className="name-input"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value.slice(0, 10))}
                placeholder={L("輸入你的名字", "Enter your name")}
                maxLength={10}
              />
              <button
                className="start-btn"
                onClick={() => beginActiveRef.current()}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  beginActiveRef.current();
                }}
              >
                {L("開始遊戲", "Start Game")}
              </button>
              <div className="lock-sub">
                {isTouch
                  ? L(
                      "左下搖桿移動（推到底衝刺）・右側拖曳環視・右下按鈕操作各項功能",
                      "Left joystick to move (push to edge to sprint) · drag right side to look · bottom-right buttons for actions"
                    )
                  : L(
                      "WASD 移動・按住滑鼠拖曳環視・Shift 衝刺・空白鍵跳躍・C 蹲下・E 拾取・Q 切換武器",
                      "WASD to move · hold & drag mouse to look · Shift to sprint · Space to jump · C to crouch · E to pickup · Q to switch weapon"
                    )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatBar({ icon: Icon, label, value, color, glow }) {
  return (
    <div className="stat-row">
      <div className="stat-icon" style={{ color }}>
        <Icon size={14} strokeWidth={2} />
      </div>
      <div className="stat-track">
        <div
          className="stat-fill"
          style={{ width: `${clamp(value)}%`, background: color, boxShadow: glow ? `0 0 8px ${color}` : "none" }}
        />
      </div>
      <div className="stat-value">{Math.round(clamp(value))}</div>
    </div>
  );
}

/* ---------------- 樣式 ---------------- */

function Styles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@700;900&family=Noto+Sans+TC:wght@400;500;600&display=swap');
      * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }

      .app {
        position: relative;
        width: 100%;
        min-height: 640px;
        font-family: 'Noto Sans TC', sans-serif;
        color: #dbe5d6;
        background: radial-gradient(ellipse at 50% 0%, #16281a 0%, #0a140d 55%, #060b07 100%);
        overflow: hidden;
        border-radius: 12px;
        display: flex;
        flex-direction: column;
      }

      .title-screen, .end-screen {
        align-items: center; justify-content: center; text-align: center; padding: 48px 24px; gap: 4px;
      }
      .title-content { max-width: 440px; display:flex; flex-direction:column; align-items:center; gap:14px; }
      .title-eyebrow { letter-spacing: 0.3em; font-size: 12px; color: #8fae76; font-weight: 500; }
      .title-heading { font-family:'Noto Serif TC',serif; font-weight:900; font-size:40px; margin:0; color:#f2ead9; text-shadow:0 0 24px rgba(224,138,74,0.25); }
      .title-desc { color:#a8b8a0; font-size:14px; line-height:1.9; margin:6px 0; }
      .controls-box { background: rgba(122,155,94,0.08); border:1px solid rgba(122,155,94,0.25); border-radius:10px; padding:12px 16px; font-size:12.5px; color:#b7c4ae; line-height:1.9; }
      .controls-box b { color:#e2984a; }
      .end-icon { color:#e2984a; margin-bottom:4px; }
      .lose-screen .end-icon { color:#a13a3a; }

      .btn { font-family:'Noto Sans TC',sans-serif; border:none; cursor:pointer; border-radius:999px; font-weight:600; transition: transform .15s, box-shadow .15s; }
      .lang-toggle { position:absolute; top:16px; right:16px; z-index:20; padding:7px 14px; border-radius:999px; border:1px solid rgba(245,230,200,0.35); background:rgba(20,20,20,0.4); color:#f5e6c8; font-size:12px; font-weight:600; cursor:pointer; letter-spacing:0.5px; }
      .mute-toggle { top:60px; padding:7px 11px; font-size:15px; }
      .mic-toggle { top:156px; padding:7px 11px; font-size:15px; }
      .voice-status { position:absolute; top:156px; right:62px; max-width:62vw; padding:8px 12px; border-radius:12px; background:rgba(10,14,10,0.88); color:#fff; font-size:13px; line-height:1.45; z-index:21; border:1px solid rgba(255,226,58,0.55); pointer-events:none; }
      .mic-toggle.listening { background:rgba(220,60,60,0.75); border-color:#ffb0b0; animation: micPulse 1s ease-in-out infinite; }
      @keyframes micPulse { 0%,100% { box-shadow:0 0 0 0 rgba(255,90,90,0.6); } 50% { box-shadow:0 0 0 8px rgba(255,90,90,0); } }
      .lang-toggle:active { transform: scale(0.94); }
      .btn:active { transform: scale(0.96); }
      .btn:disabled { opacity:0.4; cursor:not-allowed; }
      .btn-primary { padding:13px 32px; font-size:15px; background: linear-gradient(180deg,#e6a05a,#c9793a); color:#22140a; box-shadow:0 6px 20px rgba(201,121,58,0.35); }
      .btn-secondary { padding:13px 32px; font-size:15px; background: linear-gradient(180deg,#7a8fa6,#4d5f74); color:#eef2f6; box-shadow:0 6px 20px rgba(45,60,80,0.35); }
      .death-choice-panel { display:flex; flex-direction:column; align-items:center; gap:12px; text-align:center; }

      .play-screen { padding: 0; }
      .canvas-mount { position:absolute; inset:0; outline:none; }
      .canvas-mount canvas { display:block; cursor: crosshair; touch-action: none; }

      .hud-overlay { position:absolute; inset:0; pointer-events:none; display:flex; flex-direction:column; padding:14px; font-family:'Noto Sans TC',sans-serif; }
      .hud-top { position:relative; z-index:9; display:flex; justify-content:space-between; align-items:flex-start; gap:12px; }
      .hud-stats { width: 180px; background: rgba(6,12,7,0.45); border:1px solid rgba(122,155,94,0.2); border-radius:10px; padding:10px 12px; display:flex; flex-direction:column; gap:6px; }
      .stat-row { display:flex; align-items:center; gap:7px; }
      .stat-track { flex:1; height:6px; background:rgba(255,255,255,0.08); border-radius:4px; overflow:hidden; }
      .stat-fill { height:100%; border-radius:4px; transition: width .3s ease; }
      .stat-value { font-size:11px; color:#cdd8c6; width:20px; text-align:right; font-variant-numeric: tabular-nums; }

      .hud-night { display:flex; flex-direction:column; align-items:flex-end; gap:4px; }
      .night-num { font-family:'Noto Serif TC',serif; font-size:26px; font-weight:900; color:#f2ead9; line-height:1; text-shadow:0 0 10px rgba(226,152,74,0.4); }
      .night-total { font-size:10px; color:#8b9884; }
      .phase-badge { display:flex; align-items:center; gap:4px; font-size:10.5px; padding:3px 9px; border-radius:999px; }
      .phase-badge.day { background:rgba(217,154,61,0.18); color:#d99a3d; }
      .phase-badge.night { background:rgba(127,163,201,0.18); color:#7fa3c9; }
      .bloodmoon-badge { font-size:10.5px; padding:3px 9px; border-radius:999px; background:rgba(180,20,20,0.35); color:#ffb3b3; margin-top:2px; animation: pulseBlood 1.4s ease-in-out infinite; }
      @keyframes pulseBlood { 0%,100% { opacity:0.7; } 50% { opacity:1; } }
      .phase-track { width:100px; height:4px; background:rgba(255,255,255,0.1); border-radius:3px; overflow:hidden; }

      .inv-toggle {
        pointer-events:auto; touch-action:none; margin-top:8px; display:flex; align-items:center; gap:5px;
        font-family:'Noto Sans TC',sans-serif; font-size:11px; padding:5px 10px; border-radius:999px;
        background:rgba(6,12,7,0.5); border:1px solid rgba(122,155,94,0.35); color:#cdd8c6;
      }
      .inv-panel {
        pointer-events:auto; margin-top:6px; width:170px; background:rgba(6,12,7,0.75);
        border:1px solid rgba(226,152,74,0.35); border-radius:10px; padding:10px 12px; display:flex; flex-direction:column; gap:5px;
      }
      .inv-title { font-size:10.5px; color:#8fae76; letter-spacing:0.08em; }
      .inv-slot { display:flex; align-items:center; gap:6px; font-size:11.5px; color:#7f8c78; }
      .inv-slot.filled { color:#f2ead9; }
      .inv-slot-label { flex:1; }
      .inv-slot-value { color:#e2984a; font-size:10.5px; white-space:nowrap; }
      .inv-slot-btn { width:100%; background:none; border:none; padding:2px 0; cursor:pointer; font-family:'Noto Sans TC',sans-serif; }
      .inv-slot-btn:active .inv-slot-label { color:#e2984a; }
      .phase-fill { height:100%; background:#e2984a; transition:width .2s linear; }

      .crosshair { position:absolute; top:50%; left:50%; width:6px; height:6px; margin:-3px 0 0 -3px; border-radius:50%; background:rgba(255,255,255,0.75); box-shadow:0 0 4px rgba(0,0,0,0.5); z-index:9; }
      .crosshair-carry { position:absolute; top:50%; left:50%; width:26px; height:26px; margin:-13px 0 0 -13px; z-index:9; pointer-events:none; }
      .crosshair-carry::before, .crosshair-carry::after { content:""; position:absolute; background:#ff9a2e; box-shadow:0 0 6px rgba(255,154,46,0.85); }
      .crosshair-carry::before { left:50%; top:0; width:3px; height:100%; margin-left:-1.5px; }
      .crosshair-carry::after { top:50%; left:0; height:3px; width:100%; margin-top:-1.5px; }
      .prompt { position:absolute; top:calc(50% + 26px); left:50%; transform:translateX(-50%); font-size:12.5px; background:rgba(6,12,7,0.65); border:1px solid rgba(226,152,74,0.4); color:#f2ead9; padding:5px 12px; border-radius:999px; white-space:nowrap; z-index:9; }

      .messages { position:absolute; top:110px; left:14px; display:flex; flex-direction:column; gap:5px; max-width:230px; z-index:9; }
      .msg-line { font-size:12px; color:#c3d0bc; background:rgba(6,12,7,0.5); padding:5px 10px; border-radius:8px; border-left:2px solid #7a9b5e; animation: fadeIn .3s ease; }
      @keyframes fadeIn { from { opacity:0; transform: translateY(-4px);} to { opacity:1; transform:translateY(0);} }

      .equip-bar { position:absolute; bottom:16px; left:50%; transform:translateX(-50%); display:flex; flex-direction:column; align-items:center; gap:6px; z-index:9; }
      .verity-toggle { margin:4px 8px 0; padding:6px 10px; border-radius:999px; border:1px solid rgba(255,226,58,0.6); background:rgba(255,226,58,0.12); color:#ffe97a; font-size:12px; font-weight:700; cursor:pointer; font-family:'Noto Sans TC',sans-serif; }
      .verity-toggle.on { background:rgba(255,226,58,0.35); color:#1a1400; }
      .verity-put-btn { pointer-events:auto; padding:5px 12px; border-radius:999px; border:1px solid rgba(255,226,58,0.7); background:rgba(40,34,0,0.55); color:#ffe97a; font-size:12px; font-weight:700; cursor:pointer; font-family:'Noto Sans TC',sans-serif; }
      .charge-meter { position:relative; width:170px; height:12px; border-radius:6px; background:rgba(60,20,0,0.55); border:1px solid rgba(255,160,70,0.8); overflow:hidden; }
      .charge-fill { height:100%; background:linear-gradient(90deg,#ff7a1a,#ffd25a); }
      .roast-all-btn { pointer-events:auto; padding:9px 18px; border-radius:999px; border:1px solid rgba(255,190,110,0.8); background:linear-gradient(180deg,#e8893a,#b8531e); color:#fff4e0; font-size:14px; font-weight:700; cursor:pointer; box-shadow:0 0 14px rgba(255,140,50,0.6); font-family:'Noto Sans TC',sans-serif; }
      .roast-all-btn:active { transform: scale(0.95); }
      .cold-meter { position:relative; width:150px; height:14px; border-radius:4px; background:rgba(60,110,170,0.4); border:1px solid rgba(150,200,240,0.7); box-shadow:0 0 8px rgba(90,160,220,0.5); overflow:hidden; }
      .cold-meter-marker { position:absolute; top:1px; bottom:1px; width:3px; margin-left:-1.5px; background:#ffffff; box-shadow:0 0 4px rgba(255,255,255,0.9); transition: left 0.2s linear; }
      .equip-current { display:flex; align-items:center; gap:7px; background:rgba(6,12,7,0.55); border:1px solid rgba(226,152,74,0.35); color:#f2ead9; padding:7px 14px; border-radius:999px; font-size:13px; }
      .weapon-dmg { color:#e2984a; font-size:11px; }
      .equip-sep { width:1px; height:14px; background:rgba(255,255,255,0.15); }
      .meat-chip { display:flex; align-items:center; gap:5px; background:rgba(226,152,74,0.25); border:1px solid rgba(226,152,74,0.5); color:#f2ead9; font-size:12px; padding:4px 9px; border-radius:999px; pointer-events:auto; font-family:'Noto Sans TC',sans-serif; }
      .equip-list { display:flex; gap:6px; pointer-events:auto; }
      .equip-chip {
        font-family:'Noto Sans TC',sans-serif; font-size:11.5px; padding:5px 11px; border-radius:999px;
        background:rgba(6,12,7,0.5); border:1px solid rgba(122,155,94,0.3); color:#b7c4ae; cursor:pointer;
      }
      .equip-chip.active { background:rgba(226,152,74,0.55); border-color:rgba(226,152,74,0.8); color:#22140a; font-weight:600; }

      .touch-look-layer { position:absolute; inset:0; z-index:5; pointer-events:auto; touch-action:none; }

      .joystick-pad {
        position:absolute; left:20px; bottom:calc(150px + env(safe-area-inset-bottom, 0px)); width:${JOY_RADIUS * 2}px; height:${JOY_RADIUS * 2}px;
        border-radius:50%; background:rgba(6,12,7,0.4); border:2px solid rgba(122,155,94,0.4);
        z-index:8; pointer-events:auto; touch-action:none;
      }
      .joystick-knob {
        position:absolute; top:50%; left:50%; transform:translate(-50%,-50%);
        width:46px; height:46px; margin-top:-23px; margin-left:-23px;
        border-radius:50%; background:rgba(226,152,74,0.55); border:1px solid rgba(226,152,74,0.8);
        pointer-events:none;
      }

      .touch-buttons { position:absolute; right:18px; bottom:calc(150px + env(safe-area-inset-bottom, 0px)); display:flex; flex-direction:column; align-items:flex-end; gap:10px; z-index:8; }
      .touch-btn-row { display:flex; flex-direction:row; gap:10px; }
      .touch-btn {
        pointer-events:auto; touch-action:none; -webkit-user-select:none; user-select:none;
        width:66px; height:66px; border-radius:50%; border:1px solid rgba(226,152,74,0.5);
        background: rgba(6,12,7,0.55); color:#f2ead9; font-size:12px; font-weight:600;
        font-family:'Noto Sans TC',sans-serif;
      }
      .touch-btn-attack { background: rgba(201,121,58,0.55); }
      .touch-btn-switch { background: rgba(127,163,201,0.35); }
      .touch-btn-view { background: rgba(167,127,201,0.35); }
      .touch-btn-jump { background: rgba(127,201,167,0.35); }
      .touch-btn-crouch { background: rgba(201,180,127,0.35); }
      .touch-btn-crouch.active { background: rgba(201,180,127,0.65); }
      .touch-btn:active { background: rgba(226,152,74,0.55); }

      .lock-overlay { position:absolute; inset:0; background:rgba(4,8,5,0.55); display:flex; align-items:center; justify-content:center; pointer-events:auto; z-index:20; touch-action:none; }

      .shop-overlay { position:absolute; inset:0; background:rgba(4,8,5,0.5); display:flex; align-items:center; justify-content:center; pointer-events:auto; z-index:19; }
      .shop-panel { width:230px; background:rgba(10,16,10,0.9); border:1px solid rgba(226,152,74,0.4); border-radius:12px; padding:14px 16px; display:flex; flex-direction:column; gap:8px; }
      .shop-title { font-size:13px; color:#f2ead9; font-weight:600; margin-bottom:4px; display:flex; justify-content:space-between; }
      .shop-row { display:flex; align-items:center; justify-content:space-between; gap:8px; }
      .shop-row-name { font-size:12.5px; color:#cdd8c6; }
      .shop-buy-btn { font-family:'Noto Sans TC',sans-serif; font-size:12px; padding:5px 12px; border-radius:999px; background:rgba(226,152,74,0.3); border:1px solid rgba(226,152,74,0.6); color:#f2ead9; }
      .shop-buy-btn:active { background:rgba(226,152,74,0.55); }
      .shop-buy-btn:disabled { opacity:0.35; }
      .shop-close-btn { margin-top:6px; font-family:'Noto Sans TC',sans-serif; font-size:12px; padding:7px; border-radius:999px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.15); color:#b7c4ae; }
      .shop-row-desc { color:#7f8c78; font-size:10.5px; }
      .placing-banner {
        position:absolute; top:14px; left:50%; transform:translateX(-50%);
        background:rgba(74,222,128,0.18); border:1px solid rgba(74,222,128,0.55); color:#eafff0;
        font-size:12px; padding:7px 16px; border-radius:999px; z-index:12; white-space:nowrap;
      }
      .lock-box { text-align:center; padding: 0 20px; }
      .lock-title { font-size:16px; font-weight:600; color:#f2ead9; margin-bottom:6px; }
      .name-input {
        display:block; margin:0 auto 10px; width:70%; max-width:220px; text-align:center;
        font-family:'Noto Sans TC',sans-serif; font-size:16px; padding:8px 10px; border-radius:8px;
        background:rgba(255,255,255,0.08); border:1px solid rgba(226,152,74,0.5); color:#f2ead9; outline:none;
        touch-action:auto;
      }
      .start-btn {
        display:block; margin:0 auto 12px; font-family:'Noto Sans TC',sans-serif; font-weight:600;
        font-size:15px; padding:9px 26px; border-radius:999px; color:#0d1410;
        background:linear-gradient(180deg,#f2c98a,#e2984a); border:none; touch-action:auto;
      }
      .lock-sub { font-size:12px; color:#a8b8a0; }

      .aim-reticle {
        position:absolute; width:34px; height:34px; margin-left:-17px; margin-top:-17px;
        border:2px solid rgba(95,216,255,0.85); border-radius:50%; z-index:13; pointer-events:auto;
        display:flex; align-items:center; justify-content:center; color:#5fd8ff; font-size:16px;
        background:rgba(95,216,255,0.12); touch-action:none; cursor:grab; user-select:none;
      }
      .chat-toggle {
        position:absolute; left:50%; top:120px; transform:translateX(-50%); z-index:14; pointer-events:auto;
        width:44px; height:44px; border-radius:50%; font-size:18px;
        background:rgba(6,12,7,0.6); border:1px solid rgba(226,152,74,0.4); color:#f2ead9;
      }
      .chat-panel {
        position:absolute; left:50%; top:170px; transform:translateX(-50%); width:250px; max-width:70vw; height:280px;
        background:rgba(8,12,10,0.92); border:1px solid rgba(226,152,74,0.4); border-radius:12px;
        display:flex; flex-direction:column; z-index:15; pointer-events:auto; overflow:hidden;
      }
      .chat-title {
        font-size:12.5px; color:#f2ead9; font-weight:600; padding:8px 10px;
        border-bottom:1px solid rgba(255,255,255,0.08); display:flex; justify-content:space-between; align-items:center;
      }
      .chat-close { background:none; border:none; color:#8b9884; font-size:13px; padding:2px 6px; }
      .chat-log { flex:1; overflow-y:auto; padding:8px 10px; display:flex; flex-direction:column; gap:6px; }
      .chat-line { font-size:11.5px; color:#cdd8c6; line-height:1.5; }
      .chat-line.me { color:#e2984a; }
      .chat-sender { font-weight:600; color:#8fae76; }
      .chat-line.me .chat-sender { color:#e2984a; }
      .chat-input-row { display:flex; gap:6px; padding:8px; border-top:1px solid rgba(255,255,255,0.08); }
      .chat-input {
        flex:1; font-family:'Noto Sans TC',sans-serif; font-size:16px; padding:7px 9px; border-radius:8px;
        background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.15); color:#f2ead9; outline:none;
      }
      .chat-send {
        font-family:'Noto Sans TC',sans-serif; font-size:12px; padding:7px 12px; border-radius:8px;
        background:rgba(226,152,74,0.3); border:1px solid rgba(226,152,74,0.6); color:#f2ead9;
      }
    `}</style>
  );
}
