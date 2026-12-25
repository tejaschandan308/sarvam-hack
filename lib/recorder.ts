// Records one spoken reply. The mic is released after each one, because phones
// play sound quietly while a page is holding the microphone.

const MAX_MS = 10_000;
const MIN_MS = 400;

export type Recording = { stop: () => void; done: Promise<Blob | null> };

export async function record(): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    throw new Error("unsupported");
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const type = ["audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
  const recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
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
      const tooShort = performance.now() - startedAt < MIN_MS;
      resolve(tooShort ? null : new Blob(chunks, { type: recorder.mimeType }));
    };
  });
  recorder.start();
  return { stop, done };
}
