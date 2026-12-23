// How things move, as plain functions of game time. No state here: the same moment always
// gives the same picture, and everything stands still while the game is paused.

export interface ActorTimes {
  now: number;
  walking: boolean;
  /** When these last happened, or null. */
  hitAt: number | null;
  bombAt: number | null;
  diedAt: number | null;
  wonAt: number | null;
}

/** Moves are in tiles, turns in degrees. The body bends around its feet. */
export interface Pose {
  x: number; y: number; scaleX: number; scaleY: number; turn: number; opacity: number;
  /** 0 to 1: how red the character is after a hit. */
  red: number;
  /** 0 to 1: how far the shadow has shrunk because the feet are off the floor. */
  lift: number;
}

export const HIT_MS = 450;
export const PLACE_MS = 240;
export const DEATH_MS = 900;
const HOP_MS = 420;
const STEP_MS = 190;
const BREATH_MS = 1700;

/** 0 to 1 through an event that began at `at`, or null when it is not going on. */
const progress = (now: number, at: number | null, length: number) =>
  at !== null && now >= at && now < at + length ? (now - at) / length : null;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

export function actorPose({ now, walking, hitAt, bombAt, diedAt, wonAt }: ActorTimes): Pose {
  const pose: Pose = { x: 0, y: 0, scaleX: 1, scaleY: 1, turn: 0, opacity: 1, red: 0, lift: 0 };

  if (diedAt !== null) {
    // Thrown up, a full spin, then flat on the back.
    const t = Math.min(1, Math.max(0, (now - diedAt) / DEATH_MS));
    const air = Math.min(1, t / 0.7);
    pose.y = -Math.sin(air * Math.PI) * 0.7;
    pose.lift = Math.sin(air * Math.PI);
    pose.turn = easeOut(air) * 450;
    pose.x = -0.35 * easeOut(air); // lying down, the body reaches to one side of the feet
    pose.y -= 0.12 * air;
    pose.red = 1 - air;
    if (t > 0.7) pose.scaleX = 1 + 0.12 * Math.sin(((t - 0.7) / 0.3) * Math.PI); // lands with a bump
    pose.opacity = 1 - 0.25 * t;
    return pose;
  }

  if (wonAt !== null) {
    const t = ((now - wonAt) % HOP_MS) / HOP_MS;
    pose.lift = Math.sin(t * Math.PI);
    pose.y = -0.32 * pose.lift;
    pose.scaleY = 1 + 0.08 * pose.lift;
    pose.scaleX = 1 - 0.05 * pose.lift;
    return pose;
  }

  if (walking) {
    const step = (now / STEP_MS) * Math.PI;
    pose.y = -0.07 * Math.abs(Math.sin(step));
    pose.lift = 0.3 * Math.abs(Math.sin(step));
    pose.turn = 3 * Math.sin(step);
  } else {
    const breath = Math.sin((now / BREATH_MS) * 2 * Math.PI);
    pose.scaleY = 1 + 0.03 * breath;
    pose.scaleX = 1 - 0.018 * breath;
  }

  const place = progress(now, bombAt, PLACE_MS);
  if (place !== null) {
    const bend = Math.sin(place * Math.PI);
    pose.scaleY *= 1 - 0.2 * bend;
    pose.scaleX *= 1 + 0.13 * bend;
  }

  const hit = progress(now, hitAt, HIT_MS);
  if (hit !== null) {
    pose.x += 0.13 * Math.sin(hit * Math.PI * 6) * (1 - hit);
    pose.y -= 0.18 * Math.sin(Math.min(1, hit * 2) * Math.PI);
    pose.turn += 14 * Math.sin(hit * Math.PI * 4) * (1 - hit);
    pose.red = 1 - hit;
  }
  return pose;
}

/** A bomb drops in with a bounce, then beats faster and harder until it blows. */
export function bombScale(age: number, timeLeft: number, fuse: number, remote: boolean): number {
  if (age < 200) return 0.55 + 0.45 * easeOut(age / 200) + 0.14 * Math.sin((age / 200) * Math.PI);
  if (remote) return 1 + 0.05 * Math.sin((age / 900) * 2 * Math.PI);
  const burned = Math.min(1, Math.max(0, 1 - timeLeft / fuse));
  // Beats counted so far: from about 1 a second at the start to about 6 at the end.
  const beats = (fuse / 1000) * (burned + 2.5 * burned * burned);
  return 1 + (0.05 + 0.11 * burned) * Math.sin(beats * 2 * Math.PI);
}

export const SHAKE_MS = 340;
/** The board's jolt after a blast, in tiles. */
export function shake(age: number): { x: number; y: number } {
  if (age < 0 || age >= SHAKE_MS) return { x: 0, y: 0 };
  const force = 0.15 * (1 - age / SHAKE_MS) ** 2;
  return { x: force * Math.sin(age / 12), y: force * 0.7 * Math.cos(age / 15) };
}

/** Blast: hidden end when it is over, clear for as long as it hurts. */
export const blastOpacity = (age: number, length: number) =>
  age >= length ? 0 : age < length * 0.7 ? 1 : 1 - 0.75 * ((age / length - 0.7) / 0.3);

export const FLOAT_MS = 1500;
/** A power-up's place in its float, from -1 (low) to 1 (high); `offset` keeps them out of step. */
export const floatAt = (now: number, offset: number) => Math.sin((now / FLOAT_MS) * 2 * Math.PI + offset);
