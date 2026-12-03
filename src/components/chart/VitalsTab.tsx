import { format, isValid, parseISO } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ChartVitalsSlice } from './chartTabs';
import type { VitalHistoryItem } from './prescriptionsFromVisits';
import { formatPetWeight } from '@/utils/formatPetWeight';
import { TemperatureField } from './TemperatureField';
import { formatTemperature } from './temperature';

function formatVisitDate(value: string | null): string {
  if (!value) return '—';
  const parsed = parseISO(value);
  return isValid(parsed) ? format(parsed, 'MMM d, yyyy · h:mm a') : value;
}

export interface VitalsTabProps {
  editable: boolean;
  vitals: ChartVitalsSlice;
  onVitalsChange?: (next: ChartVitalsSlice) => void;
  history?: VitalHistoryItem[];
}

export function VitalsTab({ editable, vitals, onVitalsChange, history = [] }: VitalsTabProps) {
  if (editable) {
    return (
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label htmlFor="chart-weight">Weight (kg)</Label>
          <Input
            id="chart-weight"
            value={vitals.weightKg}
            onChange={(e) => onVitalsChange?.({ ...vitals, weightKg: e.target.value })}
          />
        </div>
        <TemperatureField
          id="chart-temp"
          value={vitals.temperatureValue}
          unit={vitals.temperatureUnit}
          onChange={(temperatureValue, temperatureUnit) =>
            onVitalsChange?.({ ...vitals, temperatureValue, temperatureUnit })
          }
        />
      </div>
    );
  }

  if (!history.length) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">No vitals recorded yet.</p>
    );
  }

  return (
    <ul className="space-y-3">
      {history.map((row) => (
        <li key={row.visitUuid} className="rounded-lg border border-border p-4">
          <p className="text-xs text-muted-foreground">
            {formatVisitDate(row.date)}
            {row.doctorName ? ` · ${row.doctorName}` : ''}
          </p>
          <p className="text-sm font-medium mt-1">
            {[
              formatPetWeight(row.weightKg) ? `${formatPetWeight(row.weightKg)} kg` : null,
              formatTemperature({ temperatureC: row.temperatureC, temperatureUnit: row.temperatureUnit }),
            ]
              .filter(Boolean)
              .join(' · ') || '—'}
          </p>
        </li>
      ))}
    </ul>
  );
}
