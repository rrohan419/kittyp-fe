import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { convertTemperature, isValidTemperature, type TemperatureUnit } from './temperature';

type Props = {
  id: string;
  value: string;
  unit: TemperatureUnit;
  onChange: (value: string, unit: TemperatureUnit) => void;
};

export function TemperatureField({ id, value, unit, onChange }: Props) {
  return (
    <div>
      <Label htmlFor={id}>Temperature</Label>
      <div className="relative flex items-center gap-1">
        <Input
          id={id}
          inputMode="decimal"
          placeholder="Enter temperature"
          className="flex-1 pr-16"
          value={value}
          onChange={(event) => onChange(event.target.value, unit)}
        />
        <Select
          value={unit}
          onValueChange={(next) => {
            if (next !== 'C' && next !== 'F') return;
            if (!isValidTemperature(value, unit)) {
              toast.error('Enter a valid temperature before changing units');
              return;
            }
            onChange(convertTemperature(value, unit, next), next);
          }}
        >
          <SelectTrigger 
            aria-label="Temperature unit" 
            className="absolute right-1 w-14 border-0 bg-transparent shadow-none focus:ring-0"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="C">°C</SelectItem>
            <SelectItem value="F">°F</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
