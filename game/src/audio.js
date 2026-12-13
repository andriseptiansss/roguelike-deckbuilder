// Tiny synthesized sound effects: no audio files, everything is an oscillator.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
export function blip(freq, dur = 0.09, type = "triangle", gain = 0.06) {
  const ac = ensure(); if (!ac) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(); osc.stop(ac.currentTime + dur);
}
export const sfx = {
  play: () => blip(520, 0.08),
  hit:  () => blip(140, 0.14, "sawtooth", 0.08),
  block:() => blip(300, 0.1, "square", 0.04),
  draw: () => blip(700, 0.05, "sine", 0.03),
  win:  () => [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.16), i * 110)),
  lose: () => [392, 311, 233].forEach((f, i) => setTimeout(() => blip(f, 0.2, "sawtooth", 0.05), i * 150)),
  coin: () => blip(990, 0.07, "sine", 0.05),
};
