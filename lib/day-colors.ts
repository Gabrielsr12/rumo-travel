export const DAY_COLORS = ["#EC542D", "#2563D6", "#128C5E", "#8B5CF6", "#C98A00", "#0E8FA8", "#D9467A", "#4A4FD9"];

export function dayColor(index: number) {
  if (index < 0) return "#686C74";
  return DAY_COLORS[index % DAY_COLORS.length];
}
