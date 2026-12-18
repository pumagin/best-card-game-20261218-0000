// Emberfall Duels — pure match engine (no DOM), so it can be unit-tested in Node.
import { buildDeck, isCourt, shuffle, suitBonus } from "./cards.js";

export const MAX_LIFE = 30;
export const MAX_ROUNDS = 12;
export const HAND_SIZE = 5;
export const HAND_LIMIT = 7;

function duelist(name) {
  return { name, life: MAX_LIFE, shield: 0, focus: 0, hand: [], tricks: 0, burnedThisRound: false };
}
export function newMatch(rng) {
  const state = {
    rng, deck: shuffle(buildDeck(), rng), discard: [],
    you: duelist("You"), warden: duelist("The Warden"),
    round: 1, leader: "you", phase: "play", // play | clash | over
    played: { you: null, warden: null }, log: [], winner: null, lastClash: null,
  };
  draw(state, state.you, HAND_SIZE);
  draw(state, state.warden, HAND_SIZE);
  return state;
}
export function draw(state, who, count) {
  for (let i = 0; i < count && who.hand.length < HAND_LIMIT; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) return;
      state.deck = shuffle(state.discard, state.rng);
      state.discard = [];
    }
    who.hand.push(state.deck.pop());
  }
}
export function effectiveValue(state, side, card, foeCard) {
  return card.value + suitBonus(card, foeCard) + state[side].focus;
}
// Burn a card for +2 focus (once per round, before playing). Returns true if done.
export function burnForFocus(state, side, cardId) {
  const who = state[side];
  if (state.phase !== "play" || who.burnedThisRound || state.played[side]) return false;
  const idx = who.hand.findIndex((c) => c.id === cardId);
  if (idx < 0 || who.hand.length <= 1) return false;
  const [card] = who.hand.splice(idx, 1);
  state.discard.push(card);
  who.focus = Math.min(4, who.focus + 2);
  who.burnedThisRound = true;
  draw(state, who, 1);
  state.log.push(`${who.name} burned ${card.name} for focus.`);
  return true;
}
export function playCard(state, side, cardId) {
  const who = state[side];
  if (state.phase !== "play" || state.played[side]) return false;
  const idx = who.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return false;
  state.played[side] = who.hand.splice(idx, 1)[0];
  return true;
}
function hurt(who, amount) {
  const blocked = Math.min(who.shield, amount);
  who.shield -= blocked;
  who.life -= amount - blocked;
  return { blocked, dealt: amount - blocked };
}
// Resolve once both cards are down. Returns a clash report for the UI.
export function resolveClash(state) {
  const mine = state.played.you, theirs = state.played.warden;
  if (!mine || !theirs) return null;
  const myEff = effectiveValue(state, "you", mine, theirs);
  const foeEff = effectiveValue(state, "warden", theirs, mine);
  const report = { mine, theirs, myEff, foeEff, winner: null, damage: 0, blocked: 0, notes: [] };
  state.you.focus = 0; state.warden.focus = 0;
  if (myEff !== foeEff) {
    const winSide = myEff > foeEff ? "you" : "warden";
    const loseSide = winSide === "you" ? "warden" : "you";
    const winCard = winSide === "you" ? mine : theirs;
    const winner = state[winSide], loser = state[loseSide];
    report.winner = winSide;
    winner.tricks += 1;
    let damage = Math.min(8, Math.abs(myEff - foeEff));
    if (isCourt(winCard) && winCard.suit === "ember") { damage += 2; report.notes.push("Burn +2"); }
    const hit = hurt(loser, damage);
    report.damage = hit.dealt; report.blocked = hit.blocked;
    if (isCourt(winCard) && winCard.suit === "tide") {
      winner.life = Math.min(MAX_LIFE, winner.life + 3); report.notes.push("Mend +3 life");
    }
    if (isCourt(winCard) && winCard.suit === "grove") {
      winner.shield += 4; report.notes.push("Ward +4 shield");
    }
    const bonusDraw = isCourt(winCard) && winCard.suit === "gale" ? 2 : 1;
    if (bonusDraw === 2) report.notes.push("Swift: drew 2");
    draw(state, winner, bonusDraw);
    draw(state, loser, 1);
    state.log.push(`${winner.name} won round ${state.round} (${myEff} vs ${foeEff}), ${hit.dealt} damage.`);
  } else {
    report.notes.push("Dead heat — both draw");
    draw(state, state.you, 1); draw(state, state.warden, 1);
    state.log.push(`Round ${state.round} was a dead heat at ${myEff}.`);
  }
  state.discard.push(mine, theirs);
  state.lastClash = report;
  state.phase = "clash";
  return report;
}
export function nextRound(state) {
  state.played = { you: null, warden: null };
  state.you.burnedThisRound = false; state.warden.burnedThisRound = false;
  if (state.you.life <= 0 || state.warden.life <= 0 || state.round >= MAX_ROUNDS) {
    state.phase = "over";
    state.winner = state.you.life === state.warden.life ? "draw"
      : state.you.life > state.warden.life ? "you" : "warden";
    return state.winner;
  }
  state.round += 1;
  state.leader = state.leader === "you" ? "warden" : "you";
  state.phase = "play";
  return null;
}
