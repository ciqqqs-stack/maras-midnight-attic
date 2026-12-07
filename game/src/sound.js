// Sound, synthesized in code with WebAudio: no audio files, nothing over
// the network. A soft blip for a click, a bright ding for a pickup, a low
// knock for a locked door, and a small chime when the clock wakes. The
// context is created on the first user gesture; until then calls are silent.

export function createSound() {
  let context = null;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return null;
        context = new AudioContext();
      } catch {
        return null;
      }
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(frequency, seconds, type, gain, when) {
    const ctx = ensure();
    if (ctx === null) return;
    const start = ctx.currentTime + (when || 0);
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain || 0.12, start + 0.02);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(envelope).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  return {
    /** The context exists (a gesture has happened) and sound is on. */
    unlock() {
      ensure();
    },
    click() {
      tone(660, 0.08, 'triangle', 0.08);
    },
    pickup() {
      tone(880, 0.12, 'sine', 0.12);
      tone(1318, 0.18, 'sine', 0.1, 0.08);
    },
    denied() {
      tone(180, 0.16, 'square', 0.05);
      tone(140, 0.2, 'square', 0.05, 0.1);
    },
    chime() {
      [523, 659, 784, 1046].forEach((frequency, index) => {
        tone(frequency, 0.5, 'sine', 0.12, index * 0.16);
      });
    },
  };
}
