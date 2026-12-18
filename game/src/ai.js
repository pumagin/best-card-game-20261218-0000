// The Warden's brain: readable, counterable choices rather than perfect play.
import { isCourt, suitBonus } from "./cards.js";

// Score a candidate card for the Warden. When the player has already led,
// the Warden can see that card and answers it; when leading, it probes.
export function scoreCard(state, card) {
  const led = state.played.you;
  let score = card.value * 0.55;
  if (isCourt(card)) score += 1.2;                 // court powers are precious
  if (state.warden.life <= 8 && card.suit === "tide" && isCourt(card)) score += 3; // mend when hurt
  if (state.you.life <= 6 && card.suit === "ember" && isCourt(card)) score += 3;   // finish the duel
  if (!led) {
    // Leading: prefer a mid card with a court threat behind it; save the 9s early.
    score -= Math.abs(card.value - 5) * 0.9;
    if (state.round >= 10) score += card.value * 0.5; // spend big cards late
    return score;
  }
  const myEff = card.value + suitBonus(card, led) + state.warden.focus;
  const foeEff = led.value + suitBonus(led, card) + state.you.focus;
  const margin = myEff - foeEff;
  if (margin > 0) score += 6 + Math.min(6, margin) * 1.1 - Math.max(0, margin - 4) * 0.8;
  else if (margin === 0) score += 1.5;
  else score -= 4 + Math.abs(margin) * 0.4;        // losing: throw the cheapest card
  if (margin > 0 && isCourt(card)) score += 2;     // trigger the court power
  score -= card.value * 0.35;                      // efficiency: win as cheaply as possible
  return score;
}
export function chooseCard(state) {
  const hand = state.warden.hand;
  let best = hand[0], bestScore = -Infinity;
  for (const card of hand) {
    const s = scoreCard(state, card) + state.rng() * 0.7; // a little unpredictability
    if (s > bestScore) { bestScore = s; best = card; }
  }
  return best;
}
// The Warden burns a dead low card for focus when it cannot win this clash.
export function maybeBurn(state) {
  const led = state.played.you;
  if (!led || state.warden.burnedThisRound || state.warden.hand.length <= 2) return null;
  const canWin = state.warden.hand.some(
    (c) => c.value + suitBonus(c, led) + state.warden.focus > led.value + suitBonus(led, c) + state.you.focus);
  const low = state.warden.hand.filter((c) => c.value <= 2)
    .sort((a, b) => a.value - b.value)[0];
  return !canWin && low && state.rng() < 0.75 ? low : null;
}
