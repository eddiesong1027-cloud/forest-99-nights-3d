import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  TOTAL_NIGHTS,
  DAY_SECONDS,
  NIGHT_SECONDS,
  BOUNDARY_R,
  CLEARING_R,
  CLEARING_BIOME_R,
  MOVE_SPEED,
  SPRINT_MULT,
  SPRINT_FOOD_COST,
  CROUCH_SPEED_MULT,
  STAND_EYE_Y,
  CROUCH_EYE_Y,
  JUMP_VELOCITY,
  GRAVITY,
  INTERACT_RANGE,
  NIGHT_WOOD_COST,
  FUEL_DRAIN_RATE,
  FIRE_SAFE_RADIUS,
  SMASH_LAUNCH_V,
  SMASH_PER_UNIT,
  FLY_SPEED,
  THIRST_DRAIN_RATE,
  COLD_GRACE,
  COLD_DANGER,
  NIGHT_FOOD_COST,
  TREE_COUNT,
  NODE_COUNT_EACH,
  RESPAWN_SECONDS,
  JOY_RADIUS,
  WEAPONS,
  ARMOR_SLOTS,
  SLOT_LABELS,
  SLOT_LABELS_EN,
  ARMORS,
  SHOP_ITEMS,
  CRAFT_WEAPONS,
  BLUEPRINTS,
  HUT_POS,
  MERCHANT_POS,
  WORKBENCH_POS,
  CHURCH_POS,
  POND_POS,
  MYSTIC_ALTAR_POS,
  GEM_WEAPON_COST,
  GEM_ARMOR_COST,
  HELL_PORTAL_POS,
  HELL_ZONE,
  HELL_CASTLE_POS,
  HELL_RETURN_PORTAL_POS,
  MAIN_RETURN_POS,
  COLOSSEUM_POS,
  CAVE_POS,
  CAVE_ZONE,
  CAVE_RETURN_PORTAL_POS,
  CAVE_EXIT_POS,
  ARENA_ZONE,
  PVP_NPC_HP,
  PVP_PLAYER_MAXHP,
  PVP_PLAYER_REGEN,
  PVP_WIN_COINS,
  PVP_WEAPON_KEYS,
  COMPANION_WORN_POS,
  BLOOD_MOON_INTERVAL,
  FROST_TITAN_INTERVAL,
  COIN_INTERVAL,
  LOBBY_POS,
  LOBBY_BLOCKS,
  CAREER_SHOP_POS,
  FOREST_SPAWN,
  COUNTDOWN_SECONDS,
  CLASSES,
  COMPANIONS,
  BIOME_LABELS,
} from "./game/constants.js";
import {
  SAVE_KEY,
  storageGet,
  storageSet,
  storageDelete,
  loadVerityConfig,
  loadGraphicsQuality,
  saveGraphicsQuality,
} from "./game/storage.js";
import { createAudioSystem } from "./game/audio.js";
import {
  clamp,
  rand,
  pickOne,
  biomeOf,
  detectTouch,
  disposeMesh,
  createSharedAssets,
  createNameSprite,
} from "./game/worldUtils.js";
import {
  BANTER_LINES,
  COMPLIMENT_LINES,
  VERITY_NAME_RE,
  COMMAND_ACK,
  VERITY_LOBBY_TIPS,
  VERITY_FOREST_TIPS,
  getCompanionReply,
  findCompanionByText,
  detectCompanionCommand,
  getVerityLocalReply,
  askVerityAI,
} from "./game/verityAI.js";
import {
  createMysticTree,
  createGlowMushroom,
  createMysticAltarMesh,
  createFrostTitanMesh,
  createV98WeaponMesh,
  createV98ArmorMesh,
  createTotemMesh,
  createBeaconMesh,
} from "./game/v98Meshes.js";
import PlayHUD from "./game/components/PlayHUD.jsx";
import { TitleScreen, WinScreen, LoseScreen } from "./game/components/EndScreens.jsx";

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
    maxHealth: 100,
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
    biomeKey: "lobby",
    biomeLabel: "🏕️ 冒險大廳",
    campfireDist: 0,
    campfireBearing: "北",
    bossName: "",
    bossHp: 0,
    bossMaxHp: 1,
    fps: 60,
    muted: false,
  });
  const [invOpen, setInvOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [craftOpen, setCraftOpen] = useState(false);
  const [placingType, setPlacingType] = useState(null);
  const [enchantOpen, setEnchantOpen] = useState(false);
  const [classOpen, setClassOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [verityConfig, setVerityConfig] = useState(() => loadVerityConfig());
  const [graphicsQuality, setGraphicsQuality] = useState(() => loadGraphicsQuality());
  const applyQualityRef = useRef(() => {});
  const modalOpenRef = useRef(false);
  modalOpenRef.current = invOpen || shopOpen || craftOpen || enchantOpen || classOpen || chatOpen || aiSettingsOpen;
  const closeAllModalsRef = useRef(() => {});
  closeAllModalsRef.current = () => {
    setInvOpen(false);
    setShopOpen(false);
    setCraftOpen(false);
    setEnchantOpen(false);
    setClassOpen(false);
    setChatOpen(false);
    setAiSettingsOpen(false);
  };
  const toggleGraphicsQuality = () => {
    setGraphicsQuality((prev) => {
      const next = prev === "high" ? "low" : "high";
      saveGraphicsQuality(next);
      applyQualityRef.current(next);
      return next;
    });
  };
  const [chatLog, setChatLog] = useState([
    { sender: "Bob", text: "嗨！準備好要去森林了嗎？", id: Math.random() },
    { sender: "Verity", text: "嗨！我是 Verity！按下面的「問 Verity」就能問我攻略，點上方「🤖 AI 設定」還能幫我接上 Gemini AI 喔！", id: Math.random() },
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
    let reply = await askVerityAI(text, hud, history, verityConfig);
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
    const totems = []; // v98 治療圖騰
    const beacons = []; // v98 營火燈塔
    const skeletons = [];
    const zombies = [];
    const monsterVerities = [];
    const hellDemons = [];
    const mammoths = [];
    const cultKings = [];
    const frostTitans = []; // v98 冰霜巨像 Boss
    let inHellZone = false;
    let inCaveZone = false;
    let mysticBlessingCooldown = 0;
    let mysticGiftClaimed = false;
    const deer = [];
    const sheep = [];
    const pigs = [];
    const companions = [];

    /* ----- 場景建立 ----- */
    const width = mount.clientWidth || 800;
    const height = mount.clientHeight || 520;

    const scene = new THREE.Scene();
    const shared = createSharedAssets();
    const DAY_FOG = new THREE.Color(0x8fae86);
    const NIGHT_FOG = new THREE.Color(0x050a07);
    const BLOOD_FOG = new THREE.Color(0x3a0505);
    const HELL_FOG = new THREE.Color(0x8a1414);
    const MYSTIC_FOG = new THREE.Color(0x1e2c44);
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

    /* ----- 模組化音效系統（含清理機制，避免重開累積 AudioContext） ----- */
    const audioSys = createAudioSystem(world);
    const { ensureAudio, SFX } = audioSys;

    const raycaster = new THREE.Raycaster();
    // 效能優化：共用暫存向量，避免每幀配置新 Vector3/Euler 造成 GC 頓卡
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
    const _ghostForward = new THREE.Vector3();
    const _ghostEuler = new THREE.Euler();
    const _tracerDir = new THREE.Vector3();
    const _tracerUp = new THREE.Vector3(0, 1, 0);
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

    function clearSlot(slot) {
      while (slot.children.length) {
        const ch = slot.children[0];
        slot.remove(ch);
        disposeMesh(ch);
      }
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

    const renderer = new THREE.WebGLRenderer({ antialias: graphicsQuality !== "low", powerPreference: "high-performance" });
    function applyQuality(q) {
      const cap = q === "low" ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
      renderer.setPixelRatio(cap);
      camera.far = q === "low" ? 185 : 300;
      camera.updateProjectionMatrix();
      scene.fog.far = q === "low" ? 88 : 105;
    }
    applyQualityRef.current = applyQuality;
    applyQuality(graphicsQuality);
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
    addBiomePatch(0x241c28, -110, -45); // 西：邪教
    addBiomePatch(0x1e3848, -155, -110); // 西南：神秘水晶林 (v98)
    addBiomePatch(0xcdb37a, 135, 180); // 南：沙漠
    addBiomePatch(0xcdb37a, -180, -155); // 南：沙漠

    // v98 神秘水晶林祭壇（靠近按 E 回復心神與口渴並領取神祕水晶裝備）
    const mysticAltarMesh = createMysticAltarMesh();
    mysticAltarMesh.position.set(MYSTIC_ALTAR_POS.x, 0, MYSTIC_ALTAR_POS.z);
    scene.add(mysticAltarMesh);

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

    /* ----- 樹木與各群系裝飾（效能優化：全面共用幾何與材質池） ----- */
    function createTree(frost) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(shared.geo.treeTrunk, frost ? shared.mat.trunkFrost : shared.mat.trunkWood);
      trunk.position.y = 1.1;
      g.add(trunk);
      const leafMat = frost
        ? shared.mat.leafFrost
        : shared.mat.leaves[Math.floor(Math.random() * shared.mat.leaves.length)];
      for (let i = 0; i < 3; i++) {
        const cone = new THREE.Mesh(shared.geo.treeCones[i], leafMat);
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
      for (let i = 0; i < 3; i++) {
        const rock = new THREE.Mesh(shared.geo.rockIco, shared.mat.iceRock);
        rock.scale.setScalar(rand(0.55, 1.25));
        rock.position.set(rand(-0.4, 0.4), rand(0.2, 0.6), rand(-0.4, 0.4));
        rock.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
        g.add(rock);
      }
      return g;
    }
    function createVolcanicRock() {
      const g = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const rock = new THREE.Mesh(shared.geo.rockIco, shared.mat.volcanicRock);
        rock.scale.setScalar(rand(0.65, 1.4));
        rock.position.set(rand(-0.4, 0.4), rand(0.25, 0.7), rand(-0.4, 0.4));
        rock.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
        g.add(rock);
      }
      if (Math.random() < 0.5) {
        const ember = new THREE.Mesh(shared.geo.emberSphere, shared.mat.ember);
        ember.position.set(0, 0.75, 0);
        g.add(ember);
      }
      return g;
    }
    function createDeadTree() {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(shared.geo.deadTrunk, shared.mat.deadWood);
      trunk.position.y = 1.2;
      g.add(trunk);
      for (let i = 0; i < 3; i++) {
        const branch = new THREE.Mesh(shared.geo.deadBranch, shared.mat.deadWood);
        branch.scale.y = rand(0.7, 1.3);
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
      const main = new THREE.Mesh(new THREE.BoxGeometry(rand(2, 3.4), rand(0.8, 1.6), 0.4), shared.mat.brokenWall);
      main.position.y = main.geometry.parameters.height / 2;
      main.rotation.y = rand(-0.2, 0.2);
      g.add(main);
      const chunk = new THREE.Mesh(new THREE.BoxGeometry(rand(0.5, 1), rand(0.4, 0.8), 0.4), shared.mat.brokenWall);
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
      if (Math.hypot(x - MYSTIC_ALTAR_POS.x, z - MYSTIC_ALTAR_POS.z) < 8) continue;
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
      } else if (biome === "mystic") {
        if (Math.random() < 0.55) {
          deco = createMysticTree(shared);
          isChoppable = true;
        } else {
          deco = createGlowMushroom(shared);
        }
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
      const v98 = createV98WeaponMesh(type);
      if (v98) return v98;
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
      const v98 = createV98ArmorMesh(type);
      if (v98) return v98;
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
      const ckHp = 22 + Math.floor(world.night / 10);
      cultKings.push({
        mesh,
        hp: ckHp,
        maxHp: ckHp,
        speed: 2.6,
        dmg: 38,
        attackCooldown: 0,
        fleeing: false,
      });
    }
    function clearCultKings() {
      cultKings.forEach((c) => {
        disposeMesh(c.mesh);
        scene.remove(c.mesh);
      });
      cultKings.length = 0;
    }

    /* ----- v98 新 Boss：冰霜巨像（每第 5 夜登場） ----- */
    function spawnFrostTitan() {
      const pos = posAtBiomeAngle(rand(-35, 35), rand(CLEARING_BIOME_R - 8, CLEARING_BIOME_R + 10));
      const mesh = createFrostTitanMesh();
      mesh.position.set(pos.x, 0, pos.z);
      scene.add(mesh);
      const maxHp = 48 + Math.floor(world.night * 1.4);
      frostTitans.push({
        mesh,
        hp: maxHp,
        maxHp,
        speed: 2.55,
        dmg: 42,
        attackCooldown: 0,
        fleeing: false,
      });
      SFX.bossSpawn();
    }
    function clearFrostTitans() {
      frostTitans.forEach((ft) => {
        disposeMesh(ft.mesh);
        scene.remove(ft.mesh);
      });
      frostTitans.length = 0;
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
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(shared.geo.grassBlade, shared.mat.grassTuft);
        blade.scale.y = rand(1.0, 1.7);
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

    const structureBuilders = {
      wall: createWallMesh,
      spike: createSpikeMesh,
      tower: createTowerMesh,
      cauldron: createCauldronMesh,
      totem: createTotemMesh,
      beacon: createBeaconMesh,
    };
    let ghostMesh = null;
    let placing = null; // { type, cost }

    function updateGhostPosition() {
      if (!ghostMesh) return;
      _ghostEuler.set(0, rig.rotation.y, 0);
      _ghostForward.set(0, 0, -1).applyEuler(_ghostEuler);
      ghostMesh.position.set(
        rig.position.x + _ghostForward.x * 4.2,
        0,
        rig.position.z + _ghostForward.z * 4.2
      );
      ghostMesh.rotation.y = rig.rotation.y;
    }

    function getBlueprintCost(bp) {
      return world.playerClass === "engineer" ? Math.max(1, Math.ceil(bp.cost * 0.5)) : bp.cost;
    }

    function startPlacing(type) {
      if (world.ended || !activeRef.current) return;
      const bp = BLUEPRINTS.find((b) => b.type === type);
      if (!bp) return;
      const actualCost = getBlueprintCost(bp);
      if (stats.wood < actualCost) {
        pushMessage("柴薪不夠，無法建造。");
        return;
      }
      if (ghostMesh) {
        disposeMesh(ghostMesh);
        scene.remove(ghostMesh);
        ghostMesh = null;
      }
      const builder = structureBuilders[type];
      ghostMesh = makeGhostFromMesh(builder());
      scene.add(ghostMesh);
      placing = { type, cost: actualCost };
      setPlacingType(type);
      setCraftOpen(false);
      updateGhostPosition();
    }
    startPlacingRef.current = startPlacing;

    function cancelPlacing() {
      if (!placing) return;
      if (ghostMesh) {
        disposeMesh(ghostMesh);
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
      else if (placing.type === "totem") totems.push(entry);
      else if (placing.type === "beacon") beacons.push(entry);
      else towers.push(entry);
      const bp = BLUEPRINTS.find((b) => b.type === placing.type);
      SFX.craft();
      pushMessage(`建好了${bp ? bp.name : "建築"}。`);
      disposeMesh(ghostMesh);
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
      const clsObj = CLASSES.find((c) => c.key === cls);
      const cost = clsObj ? clsObj.cost : 1;
      if (stats.coins < cost) {
        pushMessage("藍色金幣不夠，還沒辦法選職業。");
        return;
      }
      stats.coins -= cost;
      // 重置前一個職業的加成並同步修正體力上限
      world.classSpeedMult = 1;
      world.classDmgMult = 1;
      world.maxHealth = 100;
      world.playerClass = cls;
      if (cls === "assassin") {
        world.classSpeedMult = 1.3;
        pushMessage("成為了刺客！移動速度提升了 30%。");
      } else if (cls === "healer") {
        world.maxHealth = 130;
        stats.health = clamp(stats.health + 30, 0, world.maxHealth);
        pushMessage("成為了醫療師！最大體力提升至 130。");
      } else if (cls === "warrior") {
        world.classDmgMult = 1.3;
        pushMessage("成為了戰士！攻擊力提升了 30%。");
      } else if (cls === "alien") {
        if (!world.owned.includes("alienpistol")) world.owned.push("alienpistol");
        world.equipped = { ...WEAPONS.alienpistol };
        updateHeldWeapon();
        pushMessage("成為了外星人！獲得了高能手槍。");
      } else if (cls === "mage") {
        if (!world.owned.includes("froststaff")) world.owned.push("froststaff");
        world.equipped = { ...WEAPONS.froststaff };
        updateHeldWeapon();
        pushMessage("成為了法師！獲得了冰霜法杖，並擁有心神回復與法術增傷。");
      } else if (cls === "engineer") {
        world.classSpeedMult = 1.1;
        pushMessage("成為了工程師！建築柴薪減半，箭塔與尖刺陷阱傷害提升 50%！");
      }
      stats.health = Math.min(stats.health, world.maxHealth);
      SFX.levelUp();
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

      // v98 神秘水晶林祭壇：補滿心神與口渴，首次觸碰贈送水晶皇冠＋紅寶石
      if (rig.position.distanceTo(mysticAltarMesh.position) < 4.8) {
        if (!mysticGiftClaimed) {
          mysticGiftClaimed = true;
          world.armor.helmet = { ...ARMORS.crystalcrown };
          world.armorEnchants.helmet = 0;
          updateBodyArmor();
          stats.gems += 2;
          stats.sanity = 100;
          stats.thirst = 100;
          stats.health = Math.min(world.maxHealth, stats.health + 35);
          SFX.chest();
          pushMessage("🔮 水晶祭壇祝福了你！獲得「水晶皇冠」、2 顆紅寶石，並恢復大量狀態！");
          return;
        }
        if (mysticBlessingCooldown <= 0) {
          mysticBlessingCooldown = 25;
          stats.sanity = 100;
          stats.thirst = 100;
          stats.health = Math.min(world.maxHealth, stats.health + 20);
          SFX.heal();
          pushMessage("🔮 水晶清泉恢復了你的心神、口渴與 20 點體力！");
        } else {
          pushMessage(`水晶祭壇正在蓄能中（還需約 ${Math.ceil(mysticBlessingCooldown)} 秒）。`);
        }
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

    function spawnTracer(origin, endPoint, color = 0x5fd8ff, duration = 0.18) {
      _tracerDir.subVectors(endPoint, origin);
      const length = _tracerDir.length();
      if (length < 0.05) return;
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(shared.geo.tracerUnit, mat);
      mesh.scale.set(1, length, 1);
      mesh.position.copy(origin).addScaledVector(_tracerDir, 0.5);
      _tracerDir.divideScalar(length);
      mesh.quaternion.setFromUnitVectors(_tracerUp, _tracerDir);
      scene.add(mesh);
      tracers.push({ mesh, life: duration, maxLife: duration });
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
      [frostTitans, "frosttitan"],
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
      spawnTracer(origin, endPoint, world.equipped.frost ? 0x9ef0ff : 0x5fd8ff);
      if (world.equipped.frost) SFX.frost();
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
        scan(frostTitans, "frosttitan");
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
      const mageMult =
        world.playerClass === "mage" && (world.equipped.frost || world.weaponEnchants[world.equipped.key]) ? 1.25 : 1;
      const finalDmg = (dmgOverride != null ? dmgOverride : world.equipped.dmg) * world.classDmgMult * mageMult;

      if (targetTag === "companion") {
        target.hp -= finalDmg;
        if (world.equipped.lifesteal) {
          stats.health = Math.min(world.maxHealth, stats.health + world.equipped.lifesteal);
        }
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
      target.hp -= finalDmg;
      SFX.hit();
      // v98 吸血鐮刀：每次命中回血
      if (world.equipped.lifesteal) {
        stats.health = Math.min(world.maxHealth, stats.health + world.equipped.lifesteal);
      }
      // v98 冰霜法杖：減速冰凍敵人 3 秒
      if (world.equipped.frost) {
        target.slowTimer = Math.max(target.slowTimer || 0, 3.0);
      }
      // v98 雷電戰斧：連鎖閃電攻擊周圍敵人
      if (world.equipped.thunder) {
        SFX.thunder();
        const originPos = target.mesh.position.clone();
        originPos.y += 1.0;
        let chains = 0;
        const thunderLists = [wolves, cultists, alphas, polarBears, lavaDemons, hellDemons, mammoths, cultKings, frostTitans, skeletons, zombies, monsterVerities];
        thunderLists.forEach((lst) => {
          lst.forEach((other) => {
            if (other === target || other.fleeing || chains >= 4) return;
            const dx = other.mesh.position.x - target.mesh.position.x;
            const dz = other.mesh.position.z - target.mesh.position.z;
            if (dx * dx + dz * dz <= 30.25) {
              other.hp -= 4.5 * world.classDmgMult;
              const endP = other.mesh.position.clone();
              endP.y += 1.0;
              spawnTracer(originPos, endP, 0xffe45e, 0.26);
              chains += 1;
            }
          });
        });
        if (chains > 0) pushMessage(`⚡ 連鎖閃電劈中了周圍 ${chains} 隻敵人！`);
      }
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
        } else if (targetTag === "frosttitan") {
          stats.gems += 3;
          stats.coins += 1;
          world.armor.chest = { ...ARMORS.frostarmor };
          world.armorEnchants.chest = 0;
          if (!world.owned.includes("froststaff")) world.owned.push("froststaff");
          updateBodyArmor();
          SFX.win();
          pushMessage("❄️ 擊敗了冰霜巨像 Boss！獲得 3 顆紅寶石、1 枚藍金幣、冰霜戰甲與冰霜法杖！");
          veritySay("天啊！！你真的打倒冰霜巨像了！超級無敵強！");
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
            : targetTag === "frosttitan"
            ? "❄️ 擊中了冰霜巨像，冰晶四散！"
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

    function updateHostileAI(list, contactRange, dt, attackMsg, repelFromFire, chillHit) {
      list.forEach((e) => {
        if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
        const slowMult = e.slowTimer > 0 ? 0.45 : 1;
        const dir = _hostileDir.subVectors(rig.position, e.mesh.position);
        dir.y = 0;
        const dist = dir.length();
        if (e.fleeing) dir.negate();
        if (dist > 0.01) dir.normalize();
        if (!e.fleeing && dist > contactRange) {
          e.mesh.position.addScaledVector(dir, e.speed * slowMult * dt);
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
              if (chillHit) world.coldTime += 3;
              // v98 冰霜戰甲反傷減速
              if (world.armor.chest && world.armor.chest.frostThorns) {
                e.hp -= 2.5;
                e.slowTimer = Math.max(e.slowTimer || 0, 2.5);
              }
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
          mysticGiftClaimed: mysticGiftClaimed,
          carryingWater: world.carryingWater,
          hasElytra: world.hasElytra,
          structures: [
            ...walls.map((w) => ({ type: "wall", x: w.mesh.position.x, z: w.mesh.position.z, rotY: w.mesh.rotation.y })),
            ...spikes.map((s) => ({ type: "spike", x: s.mesh.position.x, z: s.mesh.position.z, rotY: s.mesh.rotation.y })),
            ...towers.map((t) => ({ type: "tower", x: t.mesh.position.x, z: t.mesh.position.z, rotY: t.mesh.rotation.y })),
            ...totems.map((t) => ({ type: "totem", x: t.mesh.position.x, z: t.mesh.position.z, rotY: t.mesh.rotation.y })),
            ...beacons.map((b) => ({ type: "beacon", x: b.mesh.position.x, z: b.mesh.position.z, rotY: b.mesh.rotation.y })),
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
      // 還原玩家蓋過的建築（含 v98 治療圖騰、營火燈塔）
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
          else if (s.type === "totem") totems.push({ mesh, cooldown: 0 });
          else if (s.type === "beacon") beacons.push({ mesh, cooldown: 0 });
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
      mysticGiftClaimed = !!save.mysticGiftClaimed;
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
      clearFrostTitans();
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
      if (world.night % FROST_TITAN_INTERVAL === 0) {
        spawnFrostTitan();
        veritySay(`❄️ 警報！第 ${world.night} 夜的新 Boss「冰霜巨像」從北方現身了！打倒牠有超棒的獎勵！`);
      }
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
      } else if (world.night % FROST_TITAN_INTERVAL === 0) {
        pushMessage(`第 ${world.night} 夜——暴風雪席捲森林，巨大的「冰霜巨像 Boss」登場了！`);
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
      if (world.night % FROST_TITAN_INTERVAL === 0) {
        veritySay(`❄️ 今天是第 ${world.night} 天，今晚會有「冰霜巨像 Boss」登場！快準備冰霜法杖、雷電戰斧或治療圖騰！`);
      } else if (world.night % 3 === 0) {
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
      frostTitans.forEach((ft) => (ft.fleeing = true));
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
      if (e.key === "Escape") {
        if (placing) {
          cancelPlacing();
          return;
        }
        if (modalOpenRef.current) {
          closeAllModalsRef.current();
          SFX.close();
          return;
        }
      }
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT")) return;
      if (modalOpenRef.current) return;
      const k = e.key.toLowerCase();
      keys.add(k);
      if (k === "e") interact();
      if (k === "g") toggleVerity();
      if (k === "f" && !e.repeat) attackPress();
      if (k === "q") cycleWeapon();
      if (k === "v") toggleView();
      // v98 數字鍵 1~9 秒換武器
      if (k >= "1" && k <= "9") {
        const idx = Number(k) - 1;
        if (world.owned[idx]) equipRef.current(world.owned[idx]);
      }
      if (k === " ") {
        e.preventDefault();
        jump();
      }
    };
    const onKeyUp = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT")) return;
      if (e.key.toLowerCase() === "f") attackRelease();
      keys.delete(e.key.toLowerCase());
    };
    const onWindowBlur = () => {
      keys.clear();
      isDragging = false;
      world.charging = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onWindowBlur);

    /* ----- 滑鼠（桌面）：拖曳環視 + 點擊攻擊，不依賴瀏覽器的指標鎖定 -----
       (某些頁面/沙盒環境會擋掉 Pointer Lock API，導致滑鼠完全轉不動；
        這裡改成不依賴它也能玩：拖曳滑鼠環視，快速點一下＝攻擊。) */
    let isDragging = false;
    let dragLast = { x: 0, y: 0 };
    let dragMoved = 0;
    let dragStartTime = 0;

    const onCanvasMouseDown = (e) => {
      if (introPlaying || isTouch || modalOpenRef.current) return;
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
      if (introPlaying || modalOpenRef.current) return;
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
      audioSys.setMuted(!world.muted);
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
      // 玩家可能在點擊開始前才輸入名字，這裡安全釋放舊貼圖並重新畫一次名牌
      const oldMap = playerNameTag.material.map;
      const freshTag = createNameSprite(playerNameRef.current, "#e2984a");
      playerNameTag.material.map = freshTag.material.map;
      playerNameTag.material.needsUpdate = true;
      if (oldMap) oldMap.dispose();
      freshTag.material.dispose();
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
      for (let i = 0; i < totems.length; i++) pushOutOfBox(pos, r, totems[i].mesh, 0.4, 0.4);
      for (let i = 0; i < beacons.length; i++) pushOutOfBox(pos, r, beacons[i].mesh, 0.45, 0.45);
    }
    // 效能優化：預先配置碰撞群組與敵對列表，避免每幀重新建立陣列
    const STRUCTURE_COLLISION_GROUPS = [
      [wolves, 0.5], [cultists, 0.4], [alphas, 0.7], [polarBears, 0.8], [lavaDemons, 0.5],
      [hellDemons, 0.5], [mammoths, 1.2], [cultKings, 0.6], [frostTitans, 1.0], [skeletons, 0.4], [zombies, 0.4], [monsterVerities, 0.8],
      [deer, 0.4], [sheep, 0.4], [pigs, 0.4], [companions, 0.35],
    ];
    const ALL_HOSTILE_LISTS = [
      wolves, cultists, alphas, polarBears, lavaDemons, hellDemons, mammoths, cultKings, frostTitans, skeletons, zombies, monsterVerities,
    ];
    function applyStructureCollisions() {
      if (walls.length === 0 && spikes.length === 0 && towers.length === 0 && totems.length === 0 && beacons.length === 0) return;
      for (let g = 0; g < STRUCTURE_COLLISION_GROUPS.length; g++) {
        const list = STRUCTURE_COLLISION_GROUPS[g][0];
        const r = STRUCTURE_COLLISION_GROUPS[g][1];
        for (let i = 0; i < list.length; i++) resolveStructureCollision(list[i].mesh.position, r);
      }
      if (!world.spectator && !(jumpOffset > 2.5)) resolveStructureCollision(rig.position, 0.35);
    }

    function endGame(cause, win) {
      world.ended = true;
      clearWolves();
      clearFrostTitans();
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

    let fpsFrames = 0;
    let fpsAccum = 0;
    let currentFps = 60;

    function tick(now) {
      raf = requestAnimationFrame(tick);
      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      lastTime = now;
      fpsFrames += 1;
      fpsAccum += Math.min(rawDt, 0.25);
      if (fpsAccum >= 0.5) {
        currentFps = Math.round(fpsFrames / fpsAccum);
        fpsFrames = 0;
        fpsAccum = 0;
      }
      if (world.ended) {
        renderer.render(scene, camera);
        return;
      }

      if (introPlaying) {
        introT += dt / INTRO_DURATION;
        const clampedT = Math.min(introT, 1);
        const eased = 1 - Math.pow(1 - clampedT, 3);
        if (!thirdPerson && eased > 0.78) {
          playerCharMesh.visible = false;
        }
        if (introT >= 1) {
          introT = 1;
          introPlaying = false;
          activeRef.current = true;
          playerCharMesh.visible = thirdPerson;
          if (pendingResumeRef.current) applyResume();
        }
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
        if (mysticBlessingCooldown > 0) mysticBlessingCooldown = Math.max(0, mysticBlessingCooldown - dt);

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

        // 射線特效淡出（修正 GPU 材質洩漏）
        for (let i = tracers.length - 1; i >= 0; i--) {
          const t = tracers[i];
          t.life -= dt;
          if (t.life <= 0) {
            disposeMesh(t.mesh);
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
        const curBiome = world.inLobby ? "" : biomeOf(rig.position.x, rig.position.z);
        let targetFog = dayT ? DAY_FOG : NIGHT_FOG;
        if (curBiome === "mystic" && !inHellZone && !inCaveZone) targetFog = MYSTIC_FOG;
        if (world.bloodMoon && world.phase === "night") targetFog = BLOOD_FOG;
        if (inHellZone) targetFog = HELL_FOG;
        if (inCaveZone) targetFog = CAVE_FOG;
        if (world.inLobby) targetFog = LOBBY_FOG;
        scene.fog.color.lerp(targetFog, dt * 1.2);
        scene.background.lerp(targetFog, dt * 1.2);
        ambient.intensity += ((dayT ? 0.9 : 0.32) - ambient.intensity) * dt * 1.2;
        sun.intensity += ((dayT ? 1.1 : 0.03) - sun.intensity) * dt * 1.2;

        // v98 水晶祭壇懸浮動畫
        const mysticCore = mysticAltarMesh.getObjectByName("mysticCore");
        if (mysticCore) {
          mysticCore.rotation.y += dt * 1.4;
          mysticCore.position.y = 2.05 + Math.sin(world.elapsed * 2.5) * 0.14;
        }
        const mysticRing = mysticAltarMesh.getObjectByName("mysticRing");
        if (mysticRing) mysticRing.rotation.z -= dt * 1.1;

        // v98 水晶皇冠與法師心神緩慢回復
        if (world.armor.helmet && world.armor.helmet.sanityRegen) {
          stats.sanity = clamp(stats.sanity + world.armor.helmet.sanityRegen * dt, 0, 100);
        }
        if (world.playerClass === "mage") {
          stats.sanity = clamp(stats.sanity + 0.8 * dt, 0, 100);
        }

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
        updateHostileAI(frostTitans, 2.7, dt, "❄️ 冰霜巨像的寒冰重拳砸了下來！", false, true);
        updateHostileAI(skeletons, 1.8, dt, "骷髏揮劍砍了過來！");
        updateHostileAI(zombies, 1.9, dt, "殭屍的雙手抓了過來！");
        updateHostileAI(monsterVerities, 2.2, dt, "怪物版 Verity 張開大嘴，一口咬了下來！");

        frostTitans.forEach((ft) => {
          const halo = ft.mesh.getObjectByName("frostHalo");
          if (halo) halo.rotation.z += dt * 1.8;
        });

        // 建造模式：更新綠色預覽位置
        if (placing) updateGhostPosition();

        // 玩家建造的防禦設施（效能優化：使用預配置陣列＋平方距離快篩，並支援工程師 +50% 傷害）
        const allHostileLists = ALL_HOSTILE_LISTS;
        const engMult = world.playerClass === "engineer" ? 1.5 : 1;
        for (let wi = 0; wi < walls.length; wi++) {
          const wp = walls[wi].mesh.position;
          for (let li = 0; li < allHostileLists.length; li++) {
            const list = allHostileLists[li];
            for (let ei = 0; ei < list.length; ei++) {
              const e = list[ei];
              if (e.fleeing) continue;
              const dx = e.mesh.position.x - wp.x;
              const dz = e.mesh.position.z - wp.z;
              const dSq = dx * dx + dz * dz;
              if (dSq < 2.56 && dSq > 1e-6) {
                const d = Math.sqrt(dSq);
                const push = ((1.6 - d) * 2 * dt) / d;
                e.mesh.position.x += dx * push;
                e.mesh.position.z += dz * push;
              }
            }
          }
        }
        for (let si = 0; si < spikes.length; si++) {
          const s = spikes[si];
          s.cooldown -= dt;
          if (s.cooldown > 0) continue;
          let hit = false;
          const sp = s.mesh.position;
          for (let li = 0; li < allHostileLists.length; li++) {
            const list = allHostileLists[li];
            for (let ei = 0; ei < list.length; ei++) {
              const e = list[ei];
              if (e.fleeing) continue;
              const dx = e.mesh.position.x - sp.x;
              const dz = e.mesh.position.z - sp.z;
              if (dx * dx + dz * dz < 1.69) {
                e.hp -= 1 * engMult;
                hit = true;
              }
            }
          }
          if (hit) s.cooldown = 1.0;
        }
        for (let ti = 0; ti < towers.length; ti++) {
          const t = towers[ti];
          t.cooldown -= dt;
          if (t.cooldown > 0) continue;
          let closest = null;
          let closestDistSq = 81; // 9^2
          const tp = t.mesh.position;
          for (let li = 0; li < allHostileLists.length; li++) {
            const list = allHostileLists[li];
            for (let ei = 0; ei < list.length; ei++) {
              const e = list[ei];
              if (e.fleeing) continue;
              const dx = e.mesh.position.x - tp.x;
              const dz = e.mesh.position.z - tp.z;
              const dSq = dx * dx + dz * dz;
              if (dSq < closestDistSq) {
                closestDistSq = dSq;
                closest = e;
              }
            }
          }
          if (closest) {
            closest.hp -= 2 * engMult;
            t.cooldown = 1.4;
            // v98 箭塔視覺光箭與音效
            const fromP = _wanderAway.set(tp.x, 2.55, tp.z);
            const toP = _wanderToTarget.set(closest.mesh.position.x, 1.1, closest.mesh.position.z);
            spawnTracer(fromP, toP, 0xffd166, 0.16);
            SFX.bowFire();
          }
        }
        // v98 治療圖騰：範圍 6m 內回血、回心神、驅寒，並幫同伴回血
        for (let i = 0; i < totems.length; i++) {
          const t = totems[i];
          const orb = t.mesh.getObjectByName("totemOrb");
          if (orb) orb.rotation.y += dt * 2.2;
          const dx = rig.position.x - t.mesh.position.x;
          const dz = rig.position.z - t.mesh.position.z;
          if (dx * dx + dz * dz <= 36) {
            stats.health = Math.min(world.maxHealth, stats.health + 2.8 * dt);
            stats.sanity = clamp(stats.sanity + 2.2 * dt, 0, 100);
            world.coldTime = Math.max(0, world.coldTime - dt * 4);
          }
          for (let ci = 0; ci < companions.length; ci++) {
            const c = companions[ci];
            const cdx = c.mesh.position.x - t.mesh.position.x;
            const cdz = c.mesh.position.z - t.mesh.position.z;
            if (cdx * cdx + cdz * cdz <= 36) {
              c.hp = Math.min(c.maxHp, c.hp + 2.5 * dt);
            }
          }
        }
        // v98 營火燈塔：範圍 9m 內保護心神並減緩靠近的怪物
        for (let i = 0; i < beacons.length; i++) {
          const b = beacons[i];
          const core = b.mesh.getObjectByName("beaconCore");
          if (core) core.rotation.y += dt * 1.8;
          const bp = b.mesh.position;
          const pdx = rig.position.x - bp.x;
          const pdz = rig.position.z - bp.z;
          if (pdx * pdx + pdz * pdz <= 81) {
            stats.sanity = clamp(stats.sanity + 1.5 * dt, 0, 100);
          }
          for (let li = 0; li < allHostileLists.length; li++) {
            const list = allHostileLists[li];
            for (let ei = 0; ei < list.length; ei++) {
              const e = list[ei];
              if (e.fleeing) continue;
              const edx = e.mesh.position.x - bp.x;
              const edz = e.mesh.position.z - bp.z;
              if (edx * edx + edz * edz <= 64) {
                e.slowTimer = Math.max(e.slowTimer || 0, 0.4);
              }
            }
          }
        }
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
          } else if (rig.position.distanceTo(mysticAltarMesh.position) < 4.8) {
            prompt = !mysticGiftClaimed ? "領取水晶祭壇祝福與裝備" : mysticBlessingCooldown <= 0 ? "使用水晶清泉恢復狀態" : "水晶祭壇蓄能中";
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
        const biomeKey = world.pvp
          ? "pvp"
          : world.inLobby
          ? "lobby"
          : inHellZone
          ? "hell"
          : inCaveZone
          ? "cave"
          : biomeOf(rig.position.x, rig.position.z);
        const dirs = ["北", "東北", "東", "東南", "南", "西南", "西", "西北"];
        const cfAng = ((Math.atan2(-rig.position.x, rig.position.z) * 180) / Math.PI + 360) % 360;
        const activeBoss =
          frostTitans.find((b) => !b.fleeing) ||
          cultKings.find((b) => !b.fleeing) ||
          monsterVerities.find((b) => !b.fleeing) ||
          null;
        const bossName = activeBoss
          ? frostTitans.includes(activeBoss)
            ? "❄️ 冰霜巨像 Boss"
            : cultKings.includes(activeBoss)
            ? "🩸 邪教王 Boss"
            : "😈 怪物版 Verity"
          : "";
        setHud({
          health: stats.health,
          maxHealth: world.maxHealth,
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
          owned: world.owned.slice(),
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
            return dirs[Math.round(ang / 45) % 8];
          })(),
          caveDist: Math.round(Math.hypot(CAVE_POS.x - rig.position.x, CAVE_POS.z - rig.position.z)),
          biomeKey,
          biomeLabel: (BIOME_LABELS[biomeKey] || BIOME_LABELS.clearing).zh,
          campfireDist: Math.round(Math.hypot(rig.position.x, rig.position.z)),
          campfireBearing: dirs[Math.round(cfAng / 45) % 8],
          bossName,
          bossHp: activeBoss ? Math.max(0, activeBoss.hp) : 0,
          bossMaxHp: activeBoss ? activeBoss.maxHp || Math.max(activeBoss.hp, 20) : 1,
          fps: currentFps,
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
      window.removeEventListener("blur", onWindowBlur);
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
      audioSys.dispose();
      disposeMesh(scene);
      shared.disposeAll();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [screen, sessionId, isTouch]);

  /* ---------------- 畫面 ---------------- */

  if (screen === "title") {
    return (
      <TitleScreen
        lang={lang}
        setLang={setLang}
        isTouch={isTouch}
        hasSave={hasSave}
        newGame={newGame}
        continueGame={continueGame}
        L={L}
      />
    );
  }

  if (screen === "win") {
    return <WinScreen newGame={newGame} L={L} />;
  }

  if (screen === "lose") {
    return <LoseScreen night={hud.night} deathCause={deathCause} newGame={newGame} L={L} />;
  }

  return (
    <PlayHUD
      mountRef={mountRef}
      isTouch={isTouch}
      lookLayerRef={lookLayerRef}
      joystickPadRef={joystickPadRef}
      joystickKnobRef={joystickKnobRef}
      btnSwitchRef={btnSwitchRef}
      btnViewRef={btnViewRef}
      btnInteractRef={btnInteractRef}
      btnAttackRef={btnAttackRef}
      btnJumpRef={btnJumpRef}
      btnCrouchRef={btnCrouchRef}
      hud={hud}
      lang={lang}
      setLang={setLang}
      L={L}
      itemName={itemName}
      itemDesc={itemDesc}
      slotLabel={slotLabel}
      messages={messages}
      invOpen={invOpen}
      setInvOpen={setInvOpen}
      shopOpen={shopOpen}
      setShopOpen={setShopOpen}
      craftOpen={craftOpen}
      setCraftOpen={setCraftOpen}
      enchantOpen={enchantOpen}
      setEnchantOpen={setEnchantOpen}
      classOpen={classOpen}
      setClassOpen={setClassOpen}
      chatOpen={chatOpen}
      setChatOpen={setChatOpen}
      aiSettingsOpen={aiSettingsOpen}
      setAiSettingsOpen={setAiSettingsOpen}
      verityConfig={verityConfig}
      setVerityConfig={setVerityConfig}
      graphicsQuality={graphicsQuality}
      toggleGraphicsQuality={toggleGraphicsQuality}
      placingType={placingType}
      deathChoice={deathChoice}
      deathCause={deathCause}
      started={started}
      aimPos={aimPos}
      aimDragRef={aimDragRef}
      moveAim={moveAim}
      voiceStatus={voiceStatus}
      voiceListening={voiceListening}
      toggleVoice={toggleVoice}
      chatLog={chatLog}
      verityThinking={verityThinking}
      verityMode={verityMode}
      setVerityMode={setVerityMode}
      chatInput={chatInput}
      setChatInput={setChatInput}
      sendChat={sendChat}
      playerName={playerName}
      setPlayerName={setPlayerName}
      playerNameRef={playerNameRef}
      equipRef={equipRef}
      verityRef={verityRef}
      roastAllRef={roastAllRef}
      eatMeatRef={eatMeatRef}
      drinkSoupRef={drinkSoupRef}
      eatRoastedMeatRef={eatRoastedMeatRef}
      eatRibsRef={eatRibsRef}
      exitToLobbyRef={exitToLobbyRef}
      chooseSpectatorRef={chooseSpectatorRef}
      buyRef={buyRef}
      craftWeaponRef={craftWeaponRef}
      startPlacingRef={startPlacingRef}
      enchantWeaponRef={enchantWeaponRef}
      enchantArmorRef={enchantArmorRef}
      selectClassRef={selectClassRef}
      toggleMuteRef={toggleMuteRef}
      beginActiveRef={beginActiveRef}
    />
  );
}
