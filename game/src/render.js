// DOM rendering for Emberfall Duels: cards, hands, score panels and effects.
import { SUITS, isCourt } from "./cards.js";
import { MAX_LIFE } from "./engine.js";

const $ = (id) => document.getElementById(id);
export function cardElement(card, opts = {}) {
  const el = document.createElement("div");
  const suit = SUITS[card.suit];
  el.className = "card" + (isCourt(card) ? " court" : "") + (opts.cls ? " " + opts.cls : "");
  el.style.setProperty("--c1", suit.deep);
  el.style.setProperty("--c2", suit.color);
  el.title = card.name;
  const pips = suit.glyph.repeat(Math.min(3, Math.ceil(card.value / 3)));
  el.innerHTML =
    `<div class="value">${card.value}</div><div class="glyph">${suit.glyph}</div>` +
    `<div class="suit-name">${suit.name}${isCourt(card) ? " ★" : ""}</div>` +
    `<div class="card-name">${card.name}</div><div class="pips">${pips}</div>` +
    (isCourt(card) ? `<div class="power">${suit.court}</div>`
                   : `<div class="power">Beats ${SUITS[suit.beats].name} (+3)</div>`);
  if (opts.onClick) el.addEventListener("click", () => opts.onClick(card));
  return el;
}
export function backElement() {
  const el = document.createElement("div");
  el.className = "card back";
  el.textContent = "✦";
  return el;
}
export function renderAll(state, ui) {
  $("round-label").textContent = `Round ${Math.min(state.round, 12)} of 12`;
  for (const side of ["you", "warden"]) {
    const who = state[side];
    $(`${side}-life`).style.width = `${Math.max(0, (who.life / MAX_LIFE) * 100)}%`;
    $(`${side}-life-num`).textContent = `❤ ${Math.max(0, who.life)} / ${MAX_LIFE}`;
    $(`${side}-tricks`).textContent = `· ${who.tricks} clash${who.tricks === 1 ? "" : "es"} won`;
    const badges = [];
    if (who.shield > 0) badges.push(`🛡 Shield ${who.shield}`);
    if (who.focus > 0) badges.push(`🔥 Focus +${who.focus}`);
    $(`${side}-badges`).textContent = badges.join("   ");
  }
  const foeHand = $("warden-hand");
  foeHand.replaceChildren(...state.warden.hand.map(() => backElement()));
  const myHand = $("your-hand");
  myHand.replaceChildren(...state.you.hand.map((card, i) => {
    const playable = ui.canPlay;
    return cardElement(card, {
      cls: (playable ? (ui.burnMode ? "playable burnable" : "playable") : "") + (ui.dealt ? " dealt" : ""),
      onClick: playable ? ui.onCard : null,
    });
  }));
  for (const side of ["you", "warden"]) {
    const slot = $(`slot-${side}`);
    const card = state.played[side];
    if (card) {
      const cls = ui.clashCls ? ui.clashCls(side) : "";
      slot.replaceChildren(cardElement(card, { cls }));
    } else {
      const empty = document.createElement("div");
      empty.className = "empty"; empty.textContent = "?";
      slot.replaceChildren(empty);
    }
  }
  $("clash-text").textContent = ui.message;
  $("turn-hint").textContent = ui.hint;
  $("log").replaceChildren(...state.log.slice(-7).reverse().map((line) => {
    const li = document.createElement("li");
    li.textContent = "• " + line;
    return li;
  }));
  $("burn-btn").disabled = !ui.canPlay || state.you.burnedThisRound;
  $("burn-btn").classList.toggle("armed", !!ui.burnMode);
  $("burn-btn").textContent = state.you.burnedThisRound
    ? "🔥 Focus banked this round"
    : ui.burnMode ? "🔥 Click a card to burn it (F to cancel)"
    : "🔥 Burn a card for +2 Focus (F)";
}
export function floatDamage(text, side) {
  const layer = $("fx-layer");
  const el = document.createElement("div");
  el.className = "float-num";
  el.textContent = text;
  el.style.left = side === "you" ? "22%" : "68%";
  el.style.top = side === "you" ? "18%" : "18%";
  layer.append(el);
  setTimeout(() => el.remove(), 1400);
}
export function confetti() {
  const layer = $("fx-layer");
  const colors = ["#ff7a45", "#7ed957", "#c39bff", "#4fc3f7", "#e8b64c"];
  for (let i = 0; i < 90; i++) {
    const s = document.createElement("div");
    s.className = "spark";
    s.style.left = `${Math.random() * 100}%`;
    s.style.top = `${-4 - Math.random() * 18}%`;
    s.style.background = colors[i % colors.length];
    s.style.animationDelay = `${Math.random() * 0.7}s`;
    layer.append(s);
    setTimeout(() => s.remove(), 3400);
  }
}
