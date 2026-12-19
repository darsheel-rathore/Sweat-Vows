// want: which direction counts as "good" (colours the change). 'any' = neutral.
export const MEASURES = [
  { key: 'waist', label: 'Waist', want: 'down' },
  { key: 'hips', label: 'Hips', want: 'down' },
  { key: 'thigh', label: 'Thigh', want: 'down' },
  { key: 'chest', label: 'Chest', want: 'any' },
  { key: 'biceps', label: 'Biceps', want: 'any' },
  { key: 'forearm', label: 'Forearm', want: 'any' },
  { key: 'shoulders', label: 'Shoulders', want: 'any' },
  { key: 'neck', label: 'Neck', want: 'any' },
  { key: 'calf', label: 'Calf', want: 'any' },
] as const;

export type MeasureKey = (typeof MEASURES)[number]['key'];
export const MEASURE_KEYS: string[] = MEASURES.map((m) => m.key);
