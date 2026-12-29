/** Pure ES2022 deep clone for JSON-compatible plan graphs and interactions. */
export function cloneData<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => cloneData(item)) as unknown as T;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value as Record<string, unknown>)) {
    out[key] = cloneData((value as Record<string, unknown>)[key]);
  }
  return out as T;
}
