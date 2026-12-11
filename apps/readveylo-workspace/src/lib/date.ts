const SHORT_DATE_TIME_FORMAT = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const FULL_DATE_TIME_FORMAT = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function formatWorkspaceTimestamp(
  iso: string | null,
  options: { emptyLabel?: string; includeYear?: boolean } = {}
): string {
  const { emptyLabel = 'Not opened yet', includeYear = false } = options;
  if (!iso) return emptyLabel;

  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return emptyLabel;
  }

  return includeYear
    ? FULL_DATE_TIME_FORMAT.format(parsed)
    : SHORT_DATE_TIME_FORMAT.format(parsed);
}
