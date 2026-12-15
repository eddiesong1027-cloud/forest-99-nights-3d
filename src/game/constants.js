export const GAME_VERSION = "v98";
export const TOTAL_NIGHTS = 99;
export const DAY_SECONDS = 55;
export const NIGHT_SECONDS = 35;
export const BOUNDARY_R = 85;
export const CLEARING_R = 6;
export const CLEARING_BIOME_R = 55; // 中間草地生物群系的半徑，佔地圖大部分面積，其他群系只在外圍一圈
export const MOVE_SPEED = 6.5;
export const SPRINT_MULT = 1.7;
export const SPRINT_FOOD_COST = 6; // 每秒消耗的食物
export const CROUCH_SPEED_MULT = 0.5;
export const STAND_EYE_Y = 1.65;
export const CROUCH_EYE_Y = 1.15;
export const JUMP_VELOCITY = 6.5;
export const GRAVITY = 18;
export const INTERACT_RANGE = 3.3;
export const NIGHT_WOOD_COST = 6;
export const FUEL_DRAIN_RATE = 100 / 80; // 約 80 秒燒完一整條燃料
export const FIRE_SAFE_RADIUS = 9; // 燃料足夠時，狼王無法靠近的安全範圍
export const SMASH_LAUNCH_V = 17; // 重錘把玩家彈上天的初速（約彈到 8 格高）
export const SMASH_PER_UNIT = 4; // 重錘：每高 1 格，砸下去多 4 點傷害
export const FLY_SPEED = 6; // 隱身觀看模式：按跳飛起來、按蹲降下來的速度
export const THIRST_DRAIN_RATE = 100 / 150; // 約 150 秒口渴度會見底，需要去池塘喝水
export const COLD_GRACE = 12; // 在雪地待超過這麼多秒，警示條才會出現
export const COLD_DANGER = 15; // 警示條出現後，再撐這麼多秒沒離開雪地就會開始失溫扣血
export const NIGHT_FOOD_COST = 3;
export const TREE_COUNT = 160;
export const NODE_COUNT_EACH = 11;
export const RESPAWN_SECONDS = 24;
export const JOY_RADIUS = 46;

export const WEAPONS = {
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
  // v98 新武器
  froststaff: { key: "froststaff", name: "冰霜法杖", nameEn: "Frost Staff", dmg: 5.5, range: 18, gun: true, frost: true },
  thunderaxe: { key: "thunderaxe", name: "雷電戰斧", nameEn: "Thunder Axe", dmg: 7.5, range: 4.0, axe: true, thunder: true },
  vampirescythe: { key: "vampirescythe", name: "吸血鐮刀", nameEn: "Vampire Scythe", dmg: 6.8, range: 4.3, lifesteal: 4 },
};

export const ARMOR_SLOTS = ["helmet", "chest", "legs", "hands", "warmth"];
export const SLOT_LABELS = { helmet: "頭盔", chest: "胸甲", legs: "護腿", hands: "手套", warmth: "保暖" };
export const SLOT_LABELS_EN = { helmet: "Helmet", chest: "Chest", legs: "Legs", hands: "Hands", warmth: "Warmth" };

export const ARMORS = {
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
  // v98 新防具
  crystalcrown: { key: "crystalcrown", slot: "helmet", name: "水晶皇冠", nameEn: "Crystal Crown", reduce: 0.18, sanityRegen: 1.5 },
  frostarmor: { key: "frostarmor", slot: "chest", name: "冰霜戰甲", nameEn: "Frost Plate", reduce: 0.26, warmth: 0.35, frostThorns: true },
};

export const SHOP_ITEMS = [
  { kind: "weapon", type: "goodaxe", name: "優質斧頭", nameEn: "Fine Axe", cost: 35 },
  { kind: "armor", type: "polarhat", name: "北極熊頭套", nameEn: "Polar Bear Hat", cost: 28 },
  { kind: "armor", type: "polargloves", name: "北極熊手套", nameEn: "Polar Bear Gloves", cost: 24 },
  { kind: "weapon", type: "fishingrod", name: "釣魚竿", nameEn: "Fishing Rod", cost: 5 },
  { kind: "blueprint", type: "cauldron", name: "大鍋", nameEn: "Cauldron", cost: 7 },
  { kind: "weapon", type: "heavymace", name: "重錘", nameEn: "Heavy Mace", cost: 9 },
  { kind: "gear", type: "elytra", name: "翹翅", nameEn: "Elytra", cost: 9 },
  // v98 商店新品
  { kind: "weapon", type: "vampirescythe", name: "吸血鐮刀", nameEn: "Vampire Scythe", cost: 32 },
  { kind: "armor", type: "crystalcrown", name: "水晶皇冠", nameEn: "Crystal Crown", cost: 30 },
];

export const CRAFT_WEAPONS = [
  { type: "stick", name: "木棍", nameEn: "Stick", cost: 5 },
  { type: "spear", name: "長矛", nameEn: "Spear", cost: 12 },
  { type: "shield", name: "盾牌", nameEn: "Shield", cost: 14 },
  { type: "woodpickaxe", name: "木製十字鎬", nameEn: "Wooden Pickaxe", cost: 7 },
  { type: "stonepickaxe", name: "石製十字鎬", nameEn: "Stone Pickaxe", cost: 10, costType: "stone" },
  // v98 新合成武器
  { type: "froststaff", name: "冰霜法杖", nameEn: "Frost Staff", cost: 18, costType: "stone" },
  { type: "thunderaxe", name: "雷電戰斧", nameEn: "Thunder Axe", cost: 24, costType: "stone" },
];

export const BLUEPRINTS = [
  { type: "wall", name: "圍牆", nameEn: "Wall", cost: 7, desc: "擋開靠近的怪物", descEn: "Blocks monsters from getting close" },
  { type: "spike", name: "尖刺陷阱", nameEn: "Spike Trap", cost: 8, desc: "怪物靠近會持續受傷", descEn: "Damages monsters that walk over it" },
  { type: "tower", name: "箭塔", nameEn: "Arrow Tower", cost: 25, desc: "自動攻擊附近的怪物", descEn: "Auto-attacks nearby monsters" },
  { type: "cauldron", name: "大鍋", nameEn: "Cauldron", cost: 7, desc: "倒水加肉可以煮出熱湯", descEn: "Pour in water and meat to cook soup" },
  // v98 新建築藍圖
  { type: "totem", name: "治療圖騰", nameEn: "Healing Totem", cost: 12, desc: "靠近回復體力與心神並驅寒", descEn: "Heals nearby allies and warms against frost" },
  { type: "beacon", name: "營火燈塔", nameEn: "Fire Beacon", cost: 15, desc: "照亮黑夜並減緩附近怪物速度", descEn: "Lights up the night and slows nearby enemies" },
];

export const HUT_POS = { x: 70, z: -15 };
export const MERCHANT_POS = { x: -8, z: 60 };
export const WORKBENCH_POS = { x: 6, z: 12 };
export const CHURCH_POS = { x: 0, z: -68 };
export const POND_POS = { x: -30, z: 20 };
export const MYSTIC_ALTAR_POS = { x: -52, z: 44 }; // v98 神秘水晶林祭壇（西南角）
export const GEM_WEAPON_COST = 3;
export const GEM_ARMOR_COST = 2;

export const HELL_PORTAL_POS = { x: 75, z: 0 };
export const HELL_ZONE = { x: 400, z: 400, radius: 55 };
export const HELL_CASTLE_POS = { x: HELL_ZONE.x + 20, z: HELL_ZONE.z - 15 };
export const HELL_RETURN_PORTAL_POS = { x: HELL_ZONE.x, z: HELL_ZONE.z };
export const MAIN_RETURN_POS = { x: 0, z: 16 };

export const COLOSSEUM_POS = { x: 24, z: 66 };
export const CAVE_POS = { x: -70, z: -50 };
export const CAVE_ZONE = { x: 500, z: -500, radius: 26 };
export const CAVE_RETURN_PORTAL_POS = { x: CAVE_ZONE.x, z: CAVE_ZONE.z };
export const CAVE_EXIT_POS = { x: CAVE_POS.x, z: CAVE_POS.z + 4 };
export const ARENA_ZONE = { x: -520, z: 520, radius: 68 }; // PVP 大競技場
export const PVP_NPC_HP = 600;
export const PVP_PLAYER_MAXHP = 400;
export const PVP_PLAYER_REGEN = 2;
export const PVP_WIN_COINS = 10;
export const PVP_WEAPON_KEYS = Object.keys(WEAPONS).filter(
  (k) => !["soup", "meat", "roastedmeat", "ribs", "fishingrod"].includes(k)
);

export const COMPANION_WORN_POS = {
  helmet: [0, 1.73, 0, 0.95],
  chest: [0, 1.15, 0, 0.9],
  warmth: [0, 1.2, -0.16, 0.95],
  legs: [0, 0.65, 0, 0.85],
  hands: [0.3, 0.75, 0.06, 0.55],
};

export const BLOOD_MOON_INTERVAL = 3;
export const FROST_TITAN_INTERVAL = 5; // 每 5 夜登場一次冰霜巨像 Boss
export const COIN_INTERVAL = 3;

export const LOBBY_POS = { x: -600, z: -600 };
export const LOBBY_BLOCKS = [
  { x: LOBBY_POS.x - 2.4, z: LOBBY_POS.z - 6 },
  { x: LOBBY_POS.x, z: LOBBY_POS.z - 6 },
  { x: LOBBY_POS.x + 2.4, z: LOBBY_POS.z - 6 },
];
export const CAREER_SHOP_POS = { x: LOBBY_POS.x + 6, z: LOBBY_POS.z };
export const FOREST_SPAWN = { x: 0, z: 20 };
export const COUNTDOWN_SECONDS = 10;

export const CLASSES = [
  { key: "assassin", name: "刺客", nameEn: "Assassin", desc: "移動速度提升 30%", descEn: "Movement speed +30%", cost: 1 },
  { key: "healer", name: "醫療師", nameEn: "Healer", desc: "最大體力提升至 130", descEn: "Max health raised to 130", cost: 1 },
  { key: "warrior", name: "戰士", nameEn: "Warrior", desc: "攻擊力提升 30%", descEn: "Attack power +30%", cost: 1 },
  { key: "alien", name: "外星人", nameEn: "Alien", desc: "獲得高能手槍（攻擊力 4.5）", descEn: "Get an Alien Blaster (4.5 dmg)", cost: 1 },
  // v98 新職業
  { key: "mage", name: "法師", nameEn: "Mage", desc: "獲得冰霜法杖＋心神緩慢回復＋法術強化", descEn: "Get Frost Staff + sanity regen + magic boost", cost: 1 },
  { key: "engineer", name: "工程師", nameEn: "Engineer", desc: "建築柴薪減半＋箭塔與陷阱傷害 +50%", descEn: "50% cheaper buildings + 50% stronger defenses", cost: 1 },
];

export const COMPANIONS = [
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

export const BIOME_LABELS = {
  clearing: { zh: "🌿 中央草地", en: "🌿 Clearing" },
  cold: { zh: "❄️ 北方雪地", en: "❄️ Snowlands" },
  volcanic: { zh: "🌋 東方火山", en: "🌋 Volcanic" },
  cult: { zh: "🕯️ 西方邪教林", en: "🕯️ Cult Woods" },
  desert: { zh: "🏜️ 南方沙漠", en: "🏜️ Desert" },
  mystic: { zh: "🔮 神秘水晶林", en: "🔮 Mystic Grove" },
  hell: { zh: "🔥 地獄維度", en: "🔥 Hell Realm" },
  cave: { zh: "⛏️ 地下洞穴", en: "⛏️ Underground Cave" },
  lobby: { zh: "🏕️ 冒險大廳", en: "🏕️ Lobby" },
  pvp: { zh: "⚔️ PVP 競技場", en: "⚔️ PVP Arena" },
};
