export function getInitials(name: string, maxLength = 2): string {
  const cleaned = name.trim();
  if (!cleaned) return "P";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  return parts
    .slice(0, maxLength)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
