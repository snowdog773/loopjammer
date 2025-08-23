/**
 * Map a slider value (0–1) to a logarithmic range.
 * @param sliderValue - The normalized slider position (0 → 1).
 * @param min - Minimum output value.
 * @param max - Maximum output value.
 */
export function sliderToLogRange(
  sliderValue: number,
  min: number,
  max: number
): number {
  return min * Math.pow(max / min, sliderValue);
}

/**
 * Map a logarithmic value back to a slider (0–1).
 * @param value - The actual parameter value (e.g., frequency, volume).
 * @param min - Minimum output value.
 * @param max - Maximum output value.
 */
export function logRangeToSlider(
  value: number,
  min: number,
  max: number
): number {
  return Math.log(value / min) / Math.log(max / min);
}
