interface StreakBadgeProps {
  streak: number;
  activeToday?: boolean;
  compact?: boolean;
}

export default function StreakBadge({
  streak,
  activeToday = false,
  compact = false,
}: StreakBadgeProps) {
  const isActive = streak > 0;
  const label = compact ? `${streak}` : `${streak} ${streak === 1 ? "day" : "days"}`;
  const title = !isActive
    ? "No active chat streak yet"
    : activeToday
      ? `${streak}-day chat streak`
      : `${streak}-day chat streak — send a message today to keep it going`;

  const colorClasses = !isActive
    ? "bg-gray-100 text-gray-400"
    : activeToday
      ? "bg-orange-50 text-orange-600 ring-1 ring-orange-200"
      : "bg-amber-50 text-amber-600 ring-1 ring-amber-200";

  return (
    <span
      title={title}
      aria-label={title}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full font-semibold ${
        compact ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs"
      } ${colorClasses}`}
    >
      <svg
        width={compact ? 12 : 14}
        height={compact ? 12 : 14}
        viewBox="0 0 24 24"
        fill={isActive ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
      </svg>
      <span>{label}</span>
    </span>
  );
}
