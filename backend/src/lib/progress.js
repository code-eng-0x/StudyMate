export function calculatePercent(completed, total) {
  return total ? Math.round((completed / total) * 100) : 0;
}

export function summarizeUnits(units) {
  const totalUnits = units.length;
  const completedUnits = units.filter((unit) => unit.completed).length;
  return { totalUnits, completedUnits, progress: calculatePercent(completedUnits, totalUnits) };
}

export function hasTimeOverlap(entries, { day, startTime, endTime }, excludedId) {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  return entries.some((entry) =>
    entry.day === day &&
    String(entry._id) !== String(excludedId || "") &&
    start < toMinutes(entry.endTime) &&
    end > toMinutes(entry.startTime)
  );
}

function toMinutes(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}
