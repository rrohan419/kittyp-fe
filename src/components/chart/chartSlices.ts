import type { VisitChartModel } from '@/services/clinicService';
import { formatPetWeight } from '@/utils/formatPetWeight';
import { EMPTY_NOTES, type ChartNotesSlice, type ChartVitalsSlice } from './chartTabs';
import { temperatureFromVitals } from './temperature';

type VisitWithChart = {
  chart?: VisitChartModel | null;
};

export function chartSlicesFromVisit(visit: VisitWithChart): {
  vitals: ChartVitalsSlice;
  notes: ChartNotesSlice;
  plan: string;
} {
  const vitals = visit.chart?.vitals;
  return {
    vitals: {
      weightKg: formatPetWeight(vitals?.weightKg),
      ...temperatureFromVitals(vitals),
    },
    notes: {
      examinationNotes: visit.chart?.examinationNotes || EMPTY_NOTES.examinationNotes,
      assessment: visit.chart?.assessment || EMPTY_NOTES.assessment,
      nextVisitNotes: visit.chart?.nextVisitNotes || EMPTY_NOTES.nextVisitNotes,
      internalNotes: visit.chart?.internalNotes || EMPTY_NOTES.internalNotes,
    },
    plan: visit.chart?.plan || '',
  };
}
