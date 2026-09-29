/**
 * Deterministic PULSE identity mark when a user has no photo.
 * Same userId → same composition (cream / black / lime + initials).
 * Geometry stays inside a circle — no wild off-canvas shapes.
 */

export type IdentitySeed = {
  /** 0–2 layout variant */
  variant: number;
  /** Accent position 0–3 */
  accent: number;
  /** Hue shift for lime block placement */
  offset: number;
};

function hashString(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function identitySeed(userId: string): IdentitySeed {
  const h = hashString(userId || "pulse");
  return {
    variant: h % 3,
    accent: (h >>> 8) % 4,
    offset: (h >>> 16) % 3,
  };
}

export function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "P";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}
