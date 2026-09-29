export function formatRunDateTime(iso: string) {
  const date = new Date(iso);
  const time = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const now = new Date();
  const startOfToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfThat = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const diffDays = Math.round((startOfThat - startOfToday) / 86_400_000);
  if (diffDays === 0) return `Today · ${time}`;
  if (diffDays === 1) return `Tomorrow · ${time}`;
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
  return `${weekday} · ${time}`;
}

export function daypartGreeting(now = new Date()) {
  const hour = now.getHours();
  return hour < 12 ? "Good morning" : hour < 19 ? "Good afternoon" : "Good evening";
}

export function greetingForNow(displayName?: string | null, now = new Date()) {
  const hello = daypartGreeting(now);
  const name = displayName?.trim();
  return name ? `${hello}, ${name}.` : `${hello}.`;
}

export function initialFromName(name: string) {
  const trimmed = name.trim();
  return trimmed ? trimmed[0]!.toLocaleUpperCase("en") : "?";
}

export function formatGoingCount(count: number) {
  return count === 1 ? "1 going" : `${count} going`;
}

export function formatOrganizer(name: string) {
  const trimmed = name.trim();
  return `Organizer · ${trimmed || "Organizer"}`;
}
