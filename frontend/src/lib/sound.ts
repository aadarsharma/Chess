let context: AudioContext | null = null;

const tone = (frequency: number, delay: number, length: number) => {
    context ??= new AudioContext();
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
};

export type Sound = "move" | "capture" | "check" | "end";

export const play = (sound: Sound) => {
    if(sound === "move") tone(320, 0, 0.08);
    if(sound === "capture") tone(180, 0, 0.14);
    if(sound === "check") { tone(620, 0, 0.1); tone(780, 0.1, 0.12); }
    if(sound === "end") { tone(520, 0, 0.15); tone(390, 0.15, 0.15); tone(260, 0.3, 0.3); }
};
