// Records one spoken reply. The mic is released after each one, because phones
// play sound quietly while a page is holding the microphone.

// Sarvam takes up to 30 seconds in one request.
const MAX_MS = 25_000;
const MIN_MS = 400;
// Go ahead anyway after this long, in case the browser never reports any sound.
const MAX_WAIT_MS = 1_500;

export type Recording = {
  stop: () => void;
  /** Null if there's nothing worth sending. */
  done: Promise<Blob | null>;
  /** Something other than you ended it, such as a phone call or another app. */
  wasCut: () => boolean;
  /** How loud the mic is right now, from 0 to 1. */
  level: () => number;
  /** How long the mic took to come on. */
  readyMs: number;
};

/** Resolves once the mic is really picking up sound, so it's safe to say "speak now". */
export async function record(): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    throw new Error("unsupported");
  }
  const askedAt = performance.now();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  try {
    return await recordFrom(stream, askedAt);
  } catch (error) {
    // Otherwise the phone goes on showing that it's listening.
    stream.getTracks().forEach((track) => track.stop());
    throw error;
  }
}

async function recordFrom(stream: MediaStream, askedAt: number): Promise<Recording> {
  const type = ["audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
  const recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const meter = listenIn(stream);
  const chunks: Blob[] = [];
  let startedAt = performance.now();
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };

  // Half a sentence would only be misheard, so it's thrown away.
  let isCut = false;
  const cut = () => {
    isCut = true;
    stop();
  };
  const onHidden = () => document.hidden && cut();
  document.addEventListener("visibilitychange", onHidden);
  for (const track of stream.getTracks()) track.onended = cut;
  recorder.onerror = cut;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const done = new Promise<Blob | null>((resolve) => {
    recorder.ondataavailable = (event) => chunks.push(event.data);
    recorder.onstop = () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onHidden);
      stream.getTracks().forEach((track) => track.stop());
      meter.close();
      const tooShort = performance.now() - startedAt < MIN_MS;
      resolve(isCut || tooShort ? null : new Blob(chunks, { type: recorder.mimeType }));
    };
  });

  recorder.start();
  // A mic can be handed over before it works, and speaking then loses the first word.
  // "Meter haaki" without its first 0.2 seconds comes back as "Peter Haki".
  await meter.firstSound;
  startedAt = performance.now();
  timer = setTimeout(stop, MAX_MS);
  return { stop, done, wasCut: () => isCut, level: meter.level, readyMs: Math.round(startedAt - askedAt) };
}

function listenIn(stream: MediaStream) {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  // A mic that isn't on yet gives exact zeros. Even a silent room gives a little noise.
  const firstSound = new Promise<void>((resolve) => {
    const giveUpAt = performance.now() + MAX_WAIT_MS;
    const poll = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      if (samples.some((x) => x !== 0) || performance.now() > giveUpAt) {
        clearInterval(poll);
        resolve();
      }
    }, 20);
  });
  return {
    firstSound,
    level: () => {
      analyser.getFloatTimeDomainData(samples);
      const loudness = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
      return Math.min(1, loudness * 6);
    },
    close: () => void context.close(),
  };
}
