export type TemperatureUnit = 'C' | 'F';

export function temperatureUnit(value: unknown): TemperatureUnit {
  return value === 'F' ? 'F' : 'C';
}

function rounded(value: number): string {
  return String(Number(value.toFixed(8)));
}

export function convertTemperature(value: string, from: TemperatureUnit, to: TemperatureUnit): string {
  if (from === to || !value.trim() || !isValidTemperature(value, from)) return value;
  const numeric = Number(value);
  const converted = to === 'C' ? (numeric - 32) * 5 / 9 : numeric * 9 / 5 + 32;
  return Number.isFinite(converted) ? rounded(converted) : value;
}

export function isValidTemperature(value: string, unit: TemperatureUnit): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed)) return false;
  const numeric = Number(trimmed);
  const celsius = unit === 'F' ? (numeric - 32) * 5 / 9 : numeric;
  return Number.isFinite(numeric) && Number.isFinite(celsius);
}

export function temperatureToCelsius(value: string, unit: TemperatureUnit): number {
  const numeric = Number(value);
  return unit === 'F' ? Number(((numeric - 32) * 5 / 9).toFixed(8)) : numeric;
}

export function temperatureFromVitals(vitals: Record<string, unknown> | null | undefined): {
  temperatureValue: string;
  temperatureUnit: TemperatureUnit;
} {
  const unit = temperatureUnit(vitals?.temperatureUnit);
  const celsius = vitals?.temperatureC;
  const value = celsius == null || celsius === '' ? '' : String(celsius);
  return { temperatureValue: convertTemperature(value, 'C', unit), temperatureUnit: unit };
}

export function formatTemperature(vitals: Record<string, unknown> | null | undefined): string | null {
  const { temperatureValue, temperatureUnit: unit } = temperatureFromVitals(vitals);
  return temperatureValue ? `${temperatureValue} °${unit}` : null;
}
