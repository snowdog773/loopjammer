export function float32ToRms(values) {
  if (!values || values.length === 0) return 0;

  const sum = values.reduce((acc, v) => acc + v * v, 0);
  const rms = Math.sqrt(sum / values.length);

  return rms;
}
