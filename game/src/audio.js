// Tiny synthesized sound effects — no audio files, everything is WebAudio.
let ctx = null;
let muted = false;
export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }
function tone(freq, dur, type = "sine", gain = 0.12, when = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator(), amp = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}
export const sfx = {
  deal: () => tone(520, 0.08, "triangle", 0.06),
  play: () => { tone(340, 0.1, "triangle", 0.1); tone(510, 0.12, "triangle", 0.08, 0.05); },
  burn: () => tone(180, 0.25, "sawtooth", 0.05),
  winClash: () => [523, 659, 784].forEach((f, i) => tone(f, 0.16, "triangle", 0.1, i * 0.07)),
  loseClash: () => [392, 330, 262].forEach((f, i) => tone(f, 0.18, "triangle", 0.09, i * 0.08)),
  draw: () => tone(440, 0.15, "sine", 0.08),
  victory: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.28, "triangle", 0.11, i * 0.13)),
  defeat: () => [440, 415, 392, 330].forEach((f, i) => tone(f, 0.32, "sine", 0.1, i * 0.16)),
};
