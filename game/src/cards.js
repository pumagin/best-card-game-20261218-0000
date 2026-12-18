// Emberfall Duels — card definitions: four elemental suits in a beating cycle.
export const SUITS = {
  ember: { name: "Ember", glyph: "▲", beats: "grove", color: "#ff7a45", deep: "#7a2410",
           court: "★ Burn: +2 damage on win" },
  grove: { name: "Grove", glyph: "◆", beats: "gale", color: "#7ed957", deep: "#1e4d1a",
           court: "★ Ward: +4 shield on win" },
  gale:  { name: "Gale", glyph: "≋", beats: "tide", color: "#c39bff", deep: "#3d2366",
           court: "★ Swift: draw 2 on win" },
  tide:  { name: "Tide", glyph: "●", beats: "ember", color: "#4fc3f7", deep: "#0d3a56",
           court: "★ Mend: heal 3 on win" },
};
export const SUIT_KEYS = Object.keys(SUITS);
const RANKS = ["Spark", "Page", "Scout", "Squire", "Knight", "Ranger", "Champion", "Warden", "Sovereign"];
const EPITHETS = {
  ember: ["of Cinders", "of the Forge", "of Ashes"],
  grove: ["of Roots", "of Thorns", "of the Canopy"],
  gale: ["of Currents", "of Feathers", "of Storms"],
  tide: ["of Pools", "of Rivers", "of the Deep"],
};
export function cardName(suit, value) {
  return `${SUITS[suit].name} ${RANKS[value - 1]} ${EPITHETS[suit][Math.floor((value - 1) / 3)]}`;
}
export function isCourt(card) { return card.value >= 7; }
export function buildDeck() {
  const deck = [];
  for (const suit of SUIT_KEYS)
    for (let value = 1; value <= 9; value++)
      deck.push({ id: `${suit}-${value}`, suit, value, name: cardName(suit, value) });
  return deck;
}
export function suitBonus(card, foeCard) {
  return SUITS[card.suit].beats === foeCard.suit ? 3 : 0;
}
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(cards, rng) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
