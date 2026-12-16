export interface DateContext {
  readonly isoNow: string;
  readonly timezone: string;
  readonly utcOffset: string;
  readonly localDate: string;
  readonly localTime: string;
  readonly weekday: string;
}

function resolveUtcOffset(timezone: string, now: Date): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName: "longOffset",
    }).formatToParts(now);
    const tzName = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT";
    const match = tzName.match(/^GMT([+-]\d{2}:\d{2})$/);
    if (match?.[1]) return match[1];
    if (tzName === "GMT" || tzName === "UTC") return "+00:00";
  } catch {
    // Fallback to UTC
  }
  return "+00:00";
}

/**
 * Formats the current instant in the configured IANA timezone so the model can
 * resolve relative expressions like "tomorrow" or "Friday" deterministically.
 */
export function buildDateContext(timezone: string, now: Date = new Date()): DateContext {
  const dateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const timeFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const weekdayFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "long",
  });

  return {
    isoNow: now.toISOString(),
    timezone,
    utcOffset: resolveUtcOffset(timezone, now),
    localDate: dateFormatter.format(now),
    localTime: timeFormatter.format(now),
    weekday: weekdayFormatter.format(now),
  };
}
