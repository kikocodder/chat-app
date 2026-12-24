const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface ChatStreak {
  streak: number;
  activeToday: boolean;
}

function toUtcDayIndex(date: Date): number {
  return Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / MS_PER_DAY
  );
}

/**
 * Calculates the current consecutive-day chat streak from message timestamps.
 * A streak remains active if messages exist today or yesterday (UTC).
 */
export function calculateChatStreak(
  dates: Array<Date | string>,
  now: Date = new Date()
): ChatStreak {
  if (dates.length === 0) {
    return { streak: 0, activeToday: false };
  }

  const todayIndex = toUtcDayIndex(now);
  const activeDays = new Set<number>();

  for (const d of dates) {
    const parsed = d instanceof Date ? d : new Date(d);
    if (Number.isNaN(parsed.getTime())) continue;
    const dayIndex = toUtcDayIndex(parsed);
    if (dayIndex <= todayIndex) {
      activeDays.add(dayIndex);
    }
  }

  if (activeDays.size === 0) {
    return { streak: 0, activeToday: false };
  }

  const activeToday = activeDays.has(todayIndex);
  const startDay = activeToday ? todayIndex : todayIndex - 1;

  if (!activeDays.has(startDay)) {
    return { streak: 0, activeToday: false };
  }

  let streak = 0;
  let currentDay = startDay;
  while (activeDays.has(currentDay)) {
    streak += 1;
    currentDay -= 1;
  }

  return { streak, activeToday };
}
