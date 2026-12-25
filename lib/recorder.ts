// Records one spoken reply. The mic is released after each one, because phones
// play sound quietly while a page is holding the microphone.

const MAX_MS = 10_000;
const MIN_MS = 400;

export type Recording = {
  stop: () => void;
  done: Promise<Blob | null>;
  /** How loud the mic is right now, from 0 to 1. */
  level: () => number;
};

export async function record(): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    throw new Error("unsupported");
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const type = ["audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
  const recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const meter = listenIn(stream);
  const chunks: Blob[] = [];
  const startedAt = performance.now();
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  const timer = setTimeout(stop, MAX_MS);

  const done = new Promise<Blob | null>((resolve) => {
    recorder.ondataavailable = (event) => chunks.push(event.data);
    recorder.onstop = () => {
      clearTimeout(timer);
      stream.getTracks().forEach((track) => track.stop());
      meter.close();
      const tooShort = performance.now() - startedAt < MIN_MS;
      resolve(tooShort ? null : new Blob(chunks, { type: recorder.mimeType }));
    };
  });
  recorder.start();
  return { stop, done, level: meter.level };
}

function listenIn(stream: MediaStream) {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  return {
    level: () => {
      analyser.getFloatTimeDomainData(samples);
      const loudness = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
      return Math.min(1, loudness * 6);
    },
    close: () => void context.close(),
  };
}
