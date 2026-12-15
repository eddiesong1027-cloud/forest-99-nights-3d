import React from "react";
import { Sun, Skull } from "../icons.jsx";
import { GAME_VERSION } from "../constants.js";
import Styles from "../styles.jsx";

export function TitleScreen({ lang, setLang, isTouch, hasSave, newGame, continueGame, L }) {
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
        <div className="title-eyebrow">
          {L(`生 存 九 十 九 夜　·　3D 探 索 版 ${GAME_VERSION}`, `SURVIVE 99 NIGHTS · 3D ${GAME_VERSION}`)}
        </div>
        <h1 className="title-heading">{L("森林 99 夜", "Forest 99 Nights")}</h1>
        <p className="title-desc">
          {L(
            "白天探索五大群系、收集柴薪與寶物；入夜守著篝火，擊退狼群、邪教王與冰霜巨像！",
            "Explore 5 biomes by day for wood, food and weapons; defend your campfire from wolves, the Cult King, and the Frost Titan!"
          )}
        </p>
        <div className="v98-whatsnew">
          {L(
            "✨ v98 全新升級：神秘水晶林 · 冰霜巨像 Boss · 冰霜法杖／雷電戰斧／吸血鐮刀 · 治療圖騰／營火燈塔 · 法師＆工程師職業 · Verity Gemini AI",
            "✨ v98 Update: Mystic Grove · Frost Titan Boss · Frost Staff / Thunder Axe / Vampire Scythe · Healing Totem & Fire Beacon · Mage & Engineer · Verity Gemini AI"
          )}
        </div>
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
              <div><b>E</b> {L("拾取／採集", "Pickup / Gather")}　<b>Q / 1-9</b> {L("切換武器", "Switch weapon")}　<b>V</b> {L("第三人稱", "3rd person")}　<b>{L("點擊 / F", "Click / F")}</b> {L("攻擊", "Attack")}</div>
              <div><b>Esc</b> {L("關閉視窗", "Close panel")}　<b>G</b> {L("放下 Verity", "Drop Verity")}</div>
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

export function WinScreen({ newGame, L }) {
  return (
    <div className="app end-screen win-screen">
      <Styles />
      <Sun size={40} className="end-icon" />
      <div className="title-eyebrow">{L("黎 明 降 臨", "DAWN HAS COME")}</div>
      <h1 className="title-heading">{L("你活過了第 99 夜", "You survived Night 99")}</h1>
      <p className="title-desc">
        {L(
          "天光第一次真正地照進林子，你收拾起行囊，朝森林邊緣走去。",
          "For the first time, real daylight breaks through the trees. You gather your things and walk toward the forest's edge."
        )}
      </p>
      <button className="btn btn-primary" onClick={newGame}>
        {L("再挑戰一次", "Play Again")}
      </button>
    </div>
  );
}

export function LoseScreen({ night, deathCause, newGame, L }) {
  return (
    <div className="app end-screen lose-screen">
      <Styles />
      <Skull size={40} className="end-icon" />
      <div className="title-eyebrow">{L("故 事 中 斷", "THE STORY ENDS")}</div>
      <h1 className="title-heading">{L(`第 ${night} 夜`, `Night ${night}`)}</h1>
      <p className="title-desc">{deathCause}</p>
      <button className="btn btn-primary" onClick={newGame}>
        {L("重新開始", "Restart")}
      </button>
    </div>
  );
}
