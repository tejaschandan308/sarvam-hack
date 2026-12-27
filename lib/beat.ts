// One step of a scene: what the character says, and the replies we expect.

export type Reply = {
  id: string;
  intent: string;
  latin: string;
  kn: string;
  en: string;
  /** How far this reply moves the fare. Negative brings it down. */
  fareDelta?: number;
};

export type Beat = {
  character: { kn: string; latin: string; en: string };
  replies: Reply[];
  /** Notes on how the character should react to replies we didn't write. */
  reactionHints: string[];
  /** Whoever set this checks the amount afterwards, so "2 coffee kodi" isn't taken for an offer of ₹2. */
  ignoresAmounts?: boolean;
};
