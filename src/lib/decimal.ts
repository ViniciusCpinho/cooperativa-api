export function decimalToNumber(
  value: { toString(): string } | number | string | null | undefined,
): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  return Number(value);
}

export function decimalToNumberRequired(
  value: { toString(): string } | number | string,
): number {
  return Number(value);
}
