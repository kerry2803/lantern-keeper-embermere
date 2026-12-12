// Procedural WebAudio: soft footsteps, a brass key chime, hedge rustle when
// the hammer lands, a cold wraith hum, and a small dawn chord at the door.

export function createSoundBank() {
  let context = null;
  let enabled = true;
  let unlockedByGesture = false;
  function ensureContext() {
    if (!context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      context = new AudioCtor();
    }
    if (context.state === "suspended") context.resume();
    return context;
  }
  function tone(frequency, seconds, type, volume, slideTo) {
    if (!enabled || !unlockedByGesture) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds);
  }
  return {
    get enabled() { return enabled; },
    toggle() { enabled = !enabled; return enabled; },
    unlock() { unlockedByGesture = true; ensureContext(); },
    footstep() { tone(180 + Math.random() * 40, 0.07, "triangle", 0.05); },
    bumpHedge() { tone(95, 0.12, "sine", 0.12, 70); },
    pickUpKey() { tone(880, 0.16, "sine", 0.14); setTimeout(() => tone(1318, 0.22, "sine", 0.12), 90); },
    pickUpGem() { tone(1568, 0.14, "sine", 0.1); },
    unlockGate() { tone(392, 0.2, "square", 0.06); setTimeout(() => tone(587, 0.3, "sine", 0.12), 130); },
    hammerBreak() { tone(140, 0.25, "sawtooth", 0.14, 55); },
    snareSprung() { tone(660, 0.3, "sawtooth", 0.07, 220); },
    wraithTouch() { tone(523, 0.5, "sine", 0.16, 130); },
    wrongTurn() { tone(330, 0.18, "triangle", 0.08, 262); },
    levelComplete() {
      [523, 659, 784, 1046].forEach((note, index) =>
        setTimeout(() => tone(note, 0.45, "sine", 0.13), index * 130));
    },
    gameOver() { [392, 330, 262].forEach((note, index) =>
      setTimeout(() => tone(note, 0.5, "triangle", 0.12), index * 190)); },
  };
}
