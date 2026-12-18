// Emberfall Duels — controller: turns, AI replies, screens, keyboard, shot modes.
import { makeRng } from "./cards.js";
import { burnForFocus, newMatch, nextRound, playCard, resolveClash } from "./engine.js";
import { chooseCard, maybeBurn } from "./ai.js";
import { confetti, floatDamage, renderAll } from "./render.js";
import { isMuted, setMuted, sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
let state = newMatch(makeRng(seed));
let burnMode = false;
let busy = false;
let message = "Play a card to begin the duel.";
let hint = "";
let clashWinner = null;

const $ = (id) => document.getElementById(id);
function ui() {
  return {
    canPlay: !busy && state.phase === "play" && !state.played.you &&
      $("title-screen").classList.contains("hidden"),
    burnMode, message, hint,
    clashCls: (side) => clashWinner === null ? ""
      : clashWinner === side ? "clash-win" : clashWinner === "draw" ? "" : "clash-lose",
    onCard: onCardClicked,
  };
}
function render() { renderAll(state, ui()); }
function leadHint() {
  hint = state.leader === "you"
    ? "You lead — the Warden must answer your card."
    : "The Warden leads — answer its card, or burn for Focus first.";
}
function startDuel() {
  state = newMatch(makeRng(Math.floor(Math.random() * 1e9)));
  burnMode = false; busy = false; clashWinner = null;
  message = "Round 1 — you lead. Pick a card!";
  leadHint();
  $("title-screen").classList.add("hidden");
  $("end-screen").classList.add("hidden");
  sfx.deal();
  render();
}
function onCardClicked(card) {
  if (busy || state.phase !== "play" || state.played.you) return;
  if (burnMode) {
    burnMode = false;
    if (burnForFocus(state, "you", card.id)) {
      message = `Burned ${card.name}: +2 Focus. Now play a card.`;
      sfx.burn();
    }
    render();
    return;
  }
  playCard(state, "you", card.id);
  sfx.play();
  message = `You play ${card.name} (${card.value}).`;
  render();
  busy = true;
  setTimeout(wardenAnswers, 650);
}
function wardenAnswers() {
  if (!state.played.warden) {
    const burn = maybeBurn(state);
    if (burn) burnForFocus(state, "warden", burn.id);
    const card = chooseCard(state);
    playCard(state, "warden", card.id);
    sfx.play();
  }
  render();
  setTimeout(showClash, 750);
}
function showClash() {
  const report = resolveClash(state);
  clashWinner = report.winner || "draw";
  const score = `${report.myEff} vs ${report.foeEff}`;
  if (report.winner === "you") {
    message = `⚔ You win the clash ${score}! Warden takes ${report.damage} damage` +
      (report.blocked ? ` (${report.blocked} blocked)` : "") + ".";
    sfx.winClash(); floatDamage(`-${report.damage} ❤`, "warden");
  } else if (report.winner === "warden") {
    message = `🛡 Warden wins the clash ${score}. You take ${report.damage} damage` +
      (report.blocked ? ` (${report.blocked} blocked)` : "") + ".";
    sfx.loseClash(); floatDamage(`-${report.damage} ❤`, "you");
  } else {
    message = `Dead heat at ${report.myEff} — nobody bleeds.`;
    sfx.draw();
  }
  if (report.notes.length) message += " " + report.notes.join(" · ") + ".";
  hint = "";
  render();
  setTimeout(advance, 1900);
}
function advance() {
  clashWinner = null;
  const winner = nextRound(state);
  busy = false;
  if (winner) return showEnd(winner);
  if (state.leader === "warden") {
    busy = true;
    message = `Round ${state.round} — the Warden leads…`;
    leadHint(); render();
    setTimeout(() => {
      const card = chooseCard(state);
      playCard(state, "warden", card.id);
      sfx.play();
      message = `Warden leads ${card.name} (${card.value}). Your answer?`;
      busy = false;
      render();
    }, 800);
  } else {
    message = `Round ${state.round} — you lead. Pick a card!`;
    leadHint(); render();
  }
}
function showEnd(winner) {
  const titles = { you: "🏆 Victory!", warden: "💀 Defeat", draw: "🤝 A Drawn Duel" };
  const texts = {
    you: "The Warden's banner falls. The four elements bow to you, duellist.",
    warden: "The Warden keeps the gate this time. Shuffle up and take revenge.",
    draw: "Twelve rounds and neither banner falls. Honours are shared.",
  };
  $("end-crest").textContent = winner === "you" ? "🏆" : winner === "warden" ? "💀" : "🤝";
  $("end-title").textContent = titles[winner];
  $("end-text").textContent = texts[winner];
  $("end-stats").innerHTML =
    `<div>❤ Your life<br><b>${Math.max(0, state.you.life)}</b></div>` +
    `<div>🛡 Warden life<br><b>${Math.max(0, state.warden.life)}</b></div>` +
    `<div>⚔ Clashes won<br><b>${state.you.tricks} – ${state.warden.tricks}</b></div>` +
    `<div>🃏 Rounds<br><b>${state.round}</b></div>`;
  $("end-screen").classList.remove("hidden");
  if (winner === "you") { sfx.victory(); confetti(); }
  else if (winner === "warden") sfx.defeat();
  message = titles[winner];
  render();
}
// Deterministic staged states so screenshots show the real game at its best.
function stageShot(kind) {
  state = newMatch(makeRng(seed));
  $("title-screen").classList.add("hidden");
  if (kind === "title") { $("title-screen").classList.remove("hidden"); }
  if (kind === "table" || kind === "win" || kind === "loss") {
    state.round = 7; state.leader = "warden";
    state.you.life = 21; state.warden.life = 14;
    state.you.shield = 4; state.you.focus = 2; state.warden.focus = 0;
    state.you.tricks = 4; state.warden.tricks = 2;
    state.log = ["You won round 6 (11 vs 6), 5 damage.", "The Warden burned Gale Page of Currents for focus."];
    const lead = state.warden.hand.reduce((a, b) => (b.value > a.value ? b : a));
    playCard(state, "warden", lead.id);
    message = `Warden leads ${lead.name} (${lead.value}). Your answer?`;
    leadHint();
  }
  if (kind === "win") { state.round = 11; state.you.tricks = 7; state.warden.tricks = 4;
    state.warden.life = 0; state.you.life = 13; state.phase = "over"; showEnd("you"); }
  if (kind === "loss") { state.round = 10; state.you.tricks = 3; state.warden.tricks = 7;
    state.you.life = 0; state.warden.life = 11; state.phase = "over"; showEnd("warden"); }
  render();
}
$("start-btn").addEventListener("click", startDuel);
$("again-btn").addEventListener("click", startDuel);
$("restart-btn").addEventListener("click", startDuel);
$("burn-btn").addEventListener("click", () => { burnMode = !burnMode; render(); });
$("mute-btn").addEventListener("click", () => {
  setMuted(!isMuted());
  $("mute-btn").textContent = isMuted() ? "🔇 Muted" : "🔊 Sound";
});
document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "enter" && (!$("title-screen").classList.contains("hidden") ||
      !$("end-screen").classList.contains("hidden"))) return startDuel();
  if (key === "m") return $("mute-btn").click();
  if (key === "f") { burnMode = !burnMode; return render(); }
  const n = Number(key);
  if (n >= 1 && n <= state.you.hand.length) onCardClicked(state.you.hand[n - 1]);
});
const shot = params.get("shot");
if (shot) stageShot(shot); else { leadHint(); render(); }
