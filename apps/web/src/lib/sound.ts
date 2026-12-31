import type { GameEvent } from "@wegzoll/contracts";
import { usePreferences } from "./preferences.ts";

interface Note {
  readonly pitch: number;
  readonly at: number;
  readonly length: number;
  readonly volume?: number;
  readonly shape?: OscillatorType;
}

let context: AudioContext | undefined;

const speaker = (): AudioContext | undefined => {
  if (usePreferences.getState().isMuted) return undefined;
  if (!navigator.userActivation?.hasBeenActive) return undefined;
  context ??= new AudioContext();
  return context;
};

const playNotes = (notes: ReadonlyArray<Note>): void => {
  const audio = speaker();
  if (!audio) return;
  for (const { pitch, at, length, volume = 0.08, shape = "sine" } of notes) {
    const start = audio.currentTime + at;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = shape;
    oscillator.frequency.value = pitch;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
  }
};

const rattle = (times: ReadonlyArray<number>): void => {
  const audio = speaker();
  if (!audio) return;
  const samples = Math.floor(audio.sampleRate * 0.05);
  const buffer = audio.createBuffer(1, samples, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < samples; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / samples) ** 4;
  }
  for (const [index, time] of times.entries()) {
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = 1500 + (index % 3) * 500;
    gain.gain.value = 0.5 / (1 + index * 0.35);
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start(audio.currentTime + time);
  }
};

const hum = (seconds: number): void => {
  const audio = speaker();
  if (!audio) return;
  const oscillator = audio.createOscillator();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  const { currentTime } = audio;
  oscillator.type = "sawtooth";
  oscillator.frequency.setValueAtTime(48, currentTime);
  oscillator.frequency.linearRampToValueAtTime(92, currentTime + seconds * 0.45);
  oscillator.frequency.linearRampToValueAtTime(44, currentTime + seconds);
  filter.type = "lowpass";
  filter.frequency.value = 260;
  gain.gain.setValueAtTime(0, currentTime);
  gain.gain.linearRampToValueAtTime(0.09, currentTime + 0.12);
  gain.gain.setValueAtTime(0.09, currentTime + seconds * 0.8);
  gain.gain.linearRampToValueAtTime(0, currentTime + seconds);
  oscillator.connect(filter).connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(currentTime + seconds);
};

const chord = (pitches: ReadonlyArray<number>, gap: number, length: number): void =>
  playNotes(pitches.map((pitch, index) => ({ pitch, at: index * gap, length })));

export const playTurnChime = (): void => {
  chord([659, 880], 0.12, 0.35);
  if ("vibrate" in navigator) navigator.vibrate([60, 60, 60]);
};

export const playEventSound = (event: GameEvent, duration: number): void => {
  switch (event._tag) {
    case "Rolled":
      rattle([0.28, 0.33, 0.52, 0.7, 0.83, 0.95, 1.05].map((time) => (time * duration) / 2100));
      return;
    case "Drove":
      hum(duration / 1000);
      return;
    case "Paid":
      playNotes([
        { pitch: 1568, at: 0, length: 0.12, shape: "triangle" },
        { pitch: 2093, at: 0.07, length: 0.3, shape: "triangle" },
      ]);
      return;
    case "Bought":
    case "TradeAccepted":
      chord([523, 659, 784], 0.07, 0.4);
      return;
    case "Built":
      rattle([0, 0.13, 0.26]);
      return;
    case "IncidentHappened":
      chord([659, 554, 740], 0.08, 0.3);
      return;
    case "CardDrawn":
    case "TrickPlayed":
    case "HeadlineChanged":
      chord([587, 740], 0.09, 0.3);
      return;
    case "AuctionEnded":
    case "CardAnswered":
      rattle([0, 0.18]);
      return;
    case "BidPlaced":
      playNotes([{ pitch: 740, at: 0, length: 0.1, shape: "triangle" }]);
      return;
    case "Towed":
      hum(duration / 1000);
      chord([440, 349, 262], 0.16, 0.35);
      return;
    case "WentBankrupt":
      chord([392, 330, 262, 196], 0.18, 0.5);
      return;
    case "TollsRaised":
    case "FinalRound":
      chord([392, 494, 587, 784], 0.13, 0.6);
      return;
    case "GameEnded":
      chord([523, 659, 784, 1047, 1319], 0.14, 0.9);
      return;
    default:
  }
};
