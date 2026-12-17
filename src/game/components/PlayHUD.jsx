import React from "react";
import { Heart, Brain, TreePine, Apple, Moon, Sun, Sword, Drumstick, Shield, Backpack, Droplet } from "../icons.jsx";
import {
  TOTAL_NIGHTS,
  DAY_SECONDS,
  NIGHT_SECONDS,
  WEAPONS,
  ARMOR_SLOTS,
  SHOP_ITEMS,
  CRAFT_WEAPONS,
  BLUEPRINTS,
  CLASSES,
  GEM_WEAPON_COST,
  GEM_ARMOR_COST,
  BIOME_LABELS,
} from "../constants.js";
import { saveVerityConfig } from "../storage.js";
import Styles from "../styles.jsx";
import StatBar from "./StatBar.jsx";
import VeritySettingsModal from "./VeritySettingsModal.jsx";

export default function PlayHUD({
  mountRef,
  isTouch,
  lookLayerRef,
  joystickPadRef,
  joystickKnobRef,
  btnSwitchRef,
  btnViewRef,
  btnInteractRef,
  btnAttackRef,
  btnJumpRef,
  btnCrouchRef,
  hud,
  lang,
  setLang,
  L,
  itemName,
  itemDesc,
  slotLabel,
  messages,
  invOpen,
  setInvOpen,
  shopOpen,
  setShopOpen,
  craftOpen,
  setCraftOpen,
  enchantOpen,
  setEnchantOpen,
  classOpen,
  setClassOpen,
  chatOpen,
  setChatOpen,
  aiSettingsOpen,
  setAiSettingsOpen,
  verityConfig,
  setVerityConfig,
  graphicsQuality,
  toggleGraphicsQuality,
  placingType,
  deathChoice,
  deathCause,
  started,
  aimPos,
  aimDragRef,
  moveAim,
  voiceStatus,
  voiceListening,
  toggleVoice,
  chatLog,
  verityThinking,
  verityMode,
  setVerityMode,
  chatInput,
  setChatInput,
  sendChat,
  playerName,
  setPlayerName,
  playerNameRef,
  equipRef,
  verityRef,
  roastAllRef,
  eatMeatRef,
  drinkSoupRef,
  eatRoastedMeatRef,
  eatRibsRef,
  exitToLobbyRef,
  chooseSpectatorRef,
  buyRef,
  craftWeaponRef,
  startPlacingRef,
  enchantWeaponRef,
  enchantArmorRef,
  selectClassRef,
  toggleMuteRef,
  beginActiveRef,
}) {
  const phasePct = Math.max(
    0,
    Math.min(100, (hud.phaseLeft / (hud.phase === "day" ? DAY_SECONDS : NIGHT_SECONDS)) * 100)
  );
  const biomeEntry = BIOME_LABELS[hud.biomeKey] || BIOME_LABELS.clearing;
  const biomeDisplay = lang === "en" ? biomeEntry.en : biomeEntry.zh;
  const isEngineer = hud.playerClass === "engineer";
  const bpCost = (bp) => (isEngineer ? Math.max(1, Math.ceil(bp.cost * 0.5)) : bp.cost);

  return (
    <div className="app play-screen">
      <Styles />
      <div ref={mountRef} className="canvas-mount" tabIndex={-1} />

      <div className="hud-overlay">
        {isTouch && <div ref={lookLayerRef} className="touch-look-layer" />}

        {hud.bossName && (
          <div className="boss-bar-wrap">
            <div className="boss-bar-title">
              <span>{hud.bossName}</span>
              <span>
                {Math.ceil(hud.bossHp)} / {Math.ceil(hud.bossMaxHp)}
              </span>
            </div>
            <div className="boss-bar-track">
              <div
                className="boss-bar-fill"
                style={{ width: `${Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%` }}
              />
            </div>
          </div>
        )}

        <div className="hud-top">
          <div className="hud-left-col">
            <div className="hud-stats">
              <StatBar
                icon={Heart}
                label={L("體力", "HP")}
                value={hud.health}
                max={hud.maxHealth || 100}
                color="#c85a4a"
                glow={hud.health < (hud.maxHealth || 100) * 0.25}
              />
              <StatBar icon={Brain} label={L("心神", "Sanity")} value={hud.sanity} color="#7fa3c9" glow={hud.sanity < 25} />
              <StatBar icon={Droplet} label={L("口渴", "Thirst")} value={hud.thirst} color="#4fa3d9" glow={hud.thirst < 25} />
              <StatBar icon={TreePine} label={L("柴薪", "Wood")} value={Math.min(hud.wood, 100)} color="#7a9b5e" />
              <StatBar icon={Apple} label={L("食物", "Food")} value={Math.min(hud.food, 100)} color="#d99a3d" />
            </div>
            <div className="biome-pill">
              <span>{biomeDisplay}</span>
              <span className="biome-compass">
                {!hud.inLobby && !hud.pvp && hud.campfireDist > 6
                  ? `🔥${hud.campfireBearing}${hud.campfireDist}m`
                  : `${hud.fps || 60} FPS`}
              </span>
            </div>
          </div>

          <div className="hud-night">
            <div className="night-num">{hud.night}</div>
            <div className="night-total">/ {TOTAL_NIGHTS} {L("夜", "N")}</div>
            <div className={`phase-badge ${hud.phase}`}>
              {hud.phase === "day" ? <Sun size={12} /> : <Moon size={12} />}
              {hud.phase === "day" ? L("白晝", "Day") : L("黑夜", "Night")}
            </div>
            {hud.bloodMoon && hud.phase === "night" && (
              <div className="bloodmoon-badge">🩸 {L("血月", "Blood Moon")}</div>
            )}
            {hud.spectator && (
              <div className="bloodmoon-badge" style={{ background: "rgba(120,140,170,0.4)", color: "#dbe6f2" }}>
                👻 {L("隱身觀看模式", "Spectator")}
              </div>
            )}
            {hud.pvp && (
              <div className="bloodmoon-badge" style={{ background: "rgba(220,60,60,0.38)", color: "#ffd6d6" }}>
                ⚔️ {L(`PVP：還剩 ${hud.companionsAlive} 位 NPC`, `PVP: ${hud.companionsAlive} NPCs left`)}
              </div>
            )}
            {hud.caveFound && hud.caveDist > 6 && (
              <div className="bloodmoon-badge" style={{ background: "rgba(90,200,255,0.3)", color: "#dbf2ff" }}>
                🕳️ {L(`洞穴在${hud.caveBearing}方 約${hud.caveDist}公尺`, `Cave ${hud.caveDist}m`)}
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
              {L("物品欄", "Bag")}
            </button>
            {invOpen && (
              <div className="inv-panel">
                <div className="inv-title">{L("裝備欄", "Armor")}</div>
                {ARMOR_SLOTS.map((slot) => (
                  <div key={slot} className={`inv-slot ${hud.armor[slot] ? "filled" : ""}`}>
                    <Shield size={13} />
                    <span className="inv-slot-label">{slotLabel(slot)}</span>
                    <span className="inv-slot-value">{hud.armor[slot] || L("空", "Empty")}</span>
                  </div>
                ))}
                <div className="inv-title" style={{ marginTop: 6 }}>
                  {L("武器（點名字切換）", "Weapons (tap to equip)")}
                </div>
                {hud.owned.map((key) =>
                  WEAPONS[key] ? (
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
                      <span className="inv-slot-label">{itemName(WEAPONS[key])}</span>
                      <span className="inv-slot-value">
                        {L("攻", "DMG")} {WEAPONS[key].dmg}
                      </span>
                    </button>
                  ) : null
                )}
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
              😀 {L("放下 Verity (G)", "Drop Verity (G)")}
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
            <span>{WEAPONS[hud.weaponKey] ? itemName(WEAPONS[hud.weaponKey]) : hud.weaponName}</span>
            <span className="weapon-dmg">
              {L("攻", "DMG")} {hud.weaponDmg}
            </span>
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
                  {L("生肉", "Meat")} x{hud.meat}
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
                  🍖 {L("烤肉", "Roasted")} x{hud.roastedMeat}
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
                  🍗 {L("長毛象肋排", "Ribs")} x{hud.ribs}
                </button>
              </>
            )}
            {hud.carryingWater && (
              <>
                <span className="equip-sep" />
                <span className="meat-chip" style={{ cursor: "default" }}>
                  🪣 {L("一桶水", "Water")}
                </span>
              </>
            )}
          </div>
          <div className="equip-list">
            {hud.owned.map((key, idx) =>
              WEAPONS[key] ? (
                <button
                  key={key}
                  className={`equip-chip ${key === hud.weaponKey ? "active" : ""}`}
                  onClick={() => equipRef.current(key)}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    equipRef.current(key);
                  }}
                >
                  {!isTouch && idx < 9 && <span className="equip-hotkey">{idx + 1}</span>}
                  {itemName(WEAPONS[key])}
                </button>
              ) : null
            )}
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
                  {L("換武器", "Swap")}
                </button>
                <button ref={btnViewRef} className="touch-btn touch-btn-view" onClick={(e) => e.preventDefault()}>
                  {L("視角", "View")}
                </button>
              </div>
              <div className="touch-btn-row">
                <button ref={btnInteractRef} className="touch-btn touch-btn-interact" onClick={(e) => e.preventDefault()}>
                  {L("拾取", "Use")}
                </button>
                <button ref={btnAttackRef} className="touch-btn touch-btn-attack" onClick={(e) => e.preventDefault()}>
                  {L("攻擊", "Hit")}
                </button>
              </div>
              <div className="touch-btn-row">
                <button ref={btnJumpRef} className="touch-btn touch-btn-jump" onClick={(e) => e.preventDefault()}>
                  {L("跳躍", "Jump")}
                </button>
                <button ref={btnCrouchRef} className="touch-btn touch-btn-crouch" onClick={(e) => e.preventDefault()}>
                  {L("蹲下", "Duck")}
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
                {L("進入隱身觀看模式", "Enter Spectator Mode")}
                {hud.companionsAlive === 0 ? L("（沒有同伴了）", " (no teammates left)") : ""}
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
          <div className="shop-overlay" onClick={() => setShopOpen(false)}>
            <div className="shop-panel" onClick={(e) => e.stopPropagation()}>
              <div className="shop-title">
                <span>{L("商人的貨物", "Merchant's Goods")}</span>
                <span>
                  {L("柴薪", "Wood")} {hud.wood}
                </span>
              </div>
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
          <div className="shop-overlay" onClick={() => setCraftOpen(false)}>
            <div className="shop-panel" onClick={(e) => e.stopPropagation()}>
              <div className="shop-title">
                <span>{L("工作台", "Workbench")}</span>
                <span>
                  {L("柴", "W")} {hud.wood} · {L("石", "S")} {hud.stone}
                </span>
              </div>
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
                {isEngineer ? L("（工程師半價！）", " (50% off!)") : ""}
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
                    {L("柴", "W")} {bpCost(item)}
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
          <div className="shop-overlay" onClick={() => setEnchantOpen(false)}>
            <div className="shop-panel" onClick={(e) => e.stopPropagation()}>
              <div className="shop-title">
                <span>{L("附魔台", "Enchanting Table")}</span>
                <span>💎 {hud.gems}</span>
              </div>
              <div className="inv-title">{L("武器附魔 · 火焰", "Weapon Enchant · Fire")}</div>
              <div className="shop-row">
                <span className="shop-row-name">
                  {WEAPONS[hud.weaponKey] ? itemName(WEAPONS[hud.weaponKey]) : hud.weaponName}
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
          <div className="shop-overlay" onClick={() => setClassOpen(false)}>
            <div className="shop-panel" onClick={(e) => e.stopPropagation()}>
              <div className="shop-title">
                <span>{L("職業店", "Class Shop")}</span>
                <span>🔵 {hud.coins}</span>
              </div>
              <div className="shop-row-desc" style={{ marginBottom: 4 }}>
                {L("目前職業", "Current class")}：
                {hud.playerClass ? itemName(CLASSES.find((c) => c.key === hud.playerClass)) : L("尚未選擇", "None selected")}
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

        {aiSettingsOpen && (
          <VeritySettingsModal
            config={verityConfig}
            onSave={setVerityConfig}
            onClose={() => setAiSettingsOpen(false)}
            L={L}
          />
        )}

        {placingType && (
          <div className="placing-banner">
            {L("正在放置", "Placing")}「{itemName(BLUEPRINTS.find((b) => b.type === placingType))}」——
            {isTouch ? L("按拾取鍵確認、攻擊鍵取消", "Tap Use to place, Hit to cancel") : L("按 E 確認、Esc/點擊取消", "Press E to place, Esc/Click to cancel")}
          </div>
        )}

        {hud.inLobby && hud.countdown > 0 && (
          <div className="placing-banner">
            {L(`倒數 ${Math.ceil(hud.countdown)} 秒後傳送到森林……`, `Teleporting to forest in ${Math.ceil(hud.countdown)}s...`)}
          </div>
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
              } catch {}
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
          className="lang-toggle lang-toggle-ingame"
          onClick={() => setLang((l) => (l === "zh" ? "en" : "zh"))}
          onTouchEnd={(e) => {
            e.preventDefault();
            setLang((l) => (l === "zh" ? "en" : "zh"));
          }}
        >
          {lang === "zh" ? "中/EN" : "EN/中"}
        </button>

        <button
          className="lang-toggle mute-toggle"
          title={L("音效開關", "Toggle Sound")}
          onClick={() => toggleMuteRef.current()}
          onTouchEnd={(e) => {
            e.preventDefault();
            toggleMuteRef.current();
          }}
        >
          {hud.muted ? "🔇" : "🔊"}
        </button>

        <button
          className="lang-toggle quality-toggle"
          title={L("切換畫質／效能模式", "Toggle Graphics Quality")}
          onClick={toggleGraphicsQuality}
          onTouchEnd={(e) => {
            e.preventDefault();
            toggleGraphicsQuality();
          }}
        >
          {graphicsQuality === "high" ? "HD" : L("流暢", "ECO")}
        </button>

        {voiceStatus && <div className="voice-status">{voiceStatus}</div>}
        <button
          className={`lang-toggle mic-toggle ${voiceListening ? "listening" : ""}`}
          title={L("語音聊天", "Voice Chat")}
          onClick={() => toggleVoice()}
          onTouchEnd={(e) => {
            e.preventDefault();
            toggleVoice();
          }}
        >
          🎤
        </button>

        <button
          className="chat-toggle"
          title={L("聊天室／問 Verity", "Chat / Ask Verity")}
          onClick={() => setChatOpen((v) => !v)}
          onTouchEnd={(e) => {
            e.preventDefault();
            setChatOpen((v) => !v);
          }}
        >
          💬
        </button>

        {chatOpen && (
          <div className="chat-panel">
            <div className="chat-title">
              <span>{L("聊天室", "Chat")}</span>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <button
                  className={`chat-ai-btn ${verityConfig.provider === "gemini" ? "active" : ""}`}
                  title={L("不用輸入任何東西，點一下直接切換 Google Gemini API", "One-click switch to Google Gemini API")}
                  onClick={() => {
                    const nextProvider = verityConfig.provider === "gemini" ? "local" : "gemini";
                    const nextModel =
                      nextProvider === "gemini" && (!verityConfig.model || verityConfig.model.startsWith("gpt"))
                        ? "gemini-2.5-flash"
                        : verityConfig.model || "gemini-2.5-flash";
                    const nextCfg = { ...verityConfig, provider: nextProvider, model: nextModel };
                    saveVerityConfig(nextCfg);
                    setVerityConfig(nextCfg);
                  }}
                >
                  {verityConfig.provider === "gemini"
                    ? L("✨ Gemini API (ON)", "✨ Gemini API (ON)")
                    : L("✨ Google Gemini API", "✨ Google Gemini API")}
                </button>
                <button
                  className="chat-gear-btn"
                  title={L("Verity AI 模式與進階設定", "Verity AI Mode & Settings")}
                  onClick={() => setAiSettingsOpen(true)}
                >
                  ⚙️
                </button>
                <button className="chat-close" onClick={() => setChatOpen(false)}>
                  ✕
                </button>
              </div>
            </div>
            <div className="chat-log">
              {chatLog.map((m) => (
                <div key={m.id} className={`chat-line ${m.sender === playerNameRef.current ? "me" : ""}`}>
                  <span className="chat-sender">{m.sender}：</span>
                  {m.text}
                </div>
              ))}
            </div>
            {verityThinking && (
              <div className="chat-line" style={{ padding: "0 10px 4px" }}>
                <span className="chat-sender">Verity：</span>
                {L("想一想……", "Thinking...")}
              </div>
            )}
            <button className={`verity-toggle ${verityMode ? "on" : ""}`} onClick={() => setVerityMode((v) => !v)}>
              {verityMode
                ? L("😀 正在問 Verity（點一下切回隊友）", "😀 Asking Verity (tap for team)")
                : L("😀 問 Verity", "😀 Ask Verity")}
            </button>
            <div className="chat-input-row">
              <input
                className="chat-input"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendChat();
                }}
                placeholder={verityMode ? L("問 Verity 任何問題……", "Ask Verity anything...") : L("輸入文字聊天……", "Type message...")}
                maxLength={120}
              />
              <button className="chat-send" onClick={sendChat}>
                {L("送出", "Send")}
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
                      "WASD 移動・按住滑鼠拖曳環視・Shift 衝刺・空白鍵跳躍・C 蹲下・E 拾取・Q / 1-9 換武器・Esc 關閉視窗",
                      "WASD to move · hold & drag mouse to look · Shift sprint · Space jump · C crouch · E use · Q/1-9 weapon · Esc close"
                    )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
