/**
 * PULSE voice — short, confident, self-aware.
 * 80% premium product language, 20% attitude.
 * Never shame bodies, pace, or ability.
 */

export function homeHeroLine(now = new Date()): string {
  const hour = now.getHours();
  const day = now.getDay(); // 0 Sun … 6 Sat

  if (day === 0 || day === 6) {
    if (hour < 10) return "Weekend legs. Open calendar.";
    if (hour < 16) return "Someone is lining up a long one.";
    return "Still time. Meet at the corner.";
  }

  if (hour < 7) return "Early light. Easy miles.";
  if (hour < 11) return "Your people are already out.";
  if (hour < 15) return "Lunch break or after work — pick one.";
  if (hour < 19) return "After-work suffering starts soon.";
  return "Night air. Steady pace.";
}

export function homeHeroSupport(): string {
  return "Find your pace. Find your people. Show up.";
}

export function homeSectionLabel(count: number): string {
  if (count <= 0) return "Joinable runs";
  if (count === 1) return "1 run waiting";
  return `${count} runs waiting`;
}

export function emptyHomeTitle(): string {
  return "NOTHING WAITING.";
}

export function emptyHomeBody(): string {
  return "Be the reason someone opens this app.";
}

export function runsLoadTitle(): string {
  return "Well. That didn't run.";
}

export function runsLoadBody(): string {
  return "Try again in a moment — or create one while you wait.";
}

export function demoBannerCopy(): string {
  return "Demo community — live runs appear when the backend is up.";
}

export function joinCtaLabel(): string {
  return "I'M IN";
}

export function createCtaLabel(): string {
  return "LET'S RUN";
}

export function goingLine(count: number | null | undefined): string | null {
  if (typeof count !== "number" || count < 0) return null;
  if (count === 0) return "Nobody in yet";
  if (count === 1) return "1 runner is in";
  return `${count} runners are in`;
}
