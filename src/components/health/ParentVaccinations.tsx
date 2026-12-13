import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { Syringe } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  fetchParentVaccinations, fetchVaccinationCertificate, type ParentVaccinationModel,
} from '@/services/petDashboardService';

const UNKNOWN_CLINIC = '__unknown__';

export function ParentVaccinations({ petUuid, viewerUuid }: { petUuid: string; viewerUuid: string }) {
  return <VaccinationsForPet key={`${viewerUuid}:${petUuid}`} petUuid={petUuid} viewerUuid={viewerUuid} />;
}

function VaccinationsForPet({ petUuid, viewerUuid }: { petUuid: string; viewerUuid: string }) {
  const [clinic, setClinic] = useState('all');
  const [duePage, setDuePage] = useState(1);
  const [completedPage, setCompletedPage] = useState(1);
  const [openingId, setOpeningId] = useState<number | null>(null);

  const due = useQuery({
    queryKey: ['parent-vaccinations', viewerUuid, petUuid, false, clinic, duePage],
    queryFn: () => fetchParentVaccinations(petUuid, false, clinic, duePage),
  });
  const completed = useQuery({
    queryKey: ['parent-vaccinations', viewerUuid, petUuid, true, clinic, completedPage],
    queryFn: () => fetchParentVaccinations(petUuid, true, clinic, completedPage),
  });
  const clinics = (due.data?.clinics ?? completed.data?.clinics ?? [])
    .map((item) => [item.uuid || UNKNOWN_CLINIC, item.name || 'Clinic unknown'] as const)
    .sort((a, b) => a[1].localeCompare(b[1]));
  const today = format(new Date(), 'yyyy-MM-dd');

  const openCertificate = async (record: ParentVaccinationModel) => {
    const tab = window.open('', '_blank');
    if (!tab) {
      toast.error('Allow pop-ups to open the certificate');
      return;
    }
    tab.opener = null;
    setOpeningId(record.id);
    try {
      const url = await fetchVaccinationCertificate(petUuid, record.id);
      tab.location.replace(url);
    } catch {
      tab.close();
      toast.error('Could not open this certificate. Please contact the clinic.');
    } finally {
      setOpeningId(null);
    }
  };

  const renderRecord = (record: ParentVaccinationModel) => {
    const date = record.completed ? record.completedDate : record.dueDate;
    return (
      <div key={record.id} className="rounded-lg bg-muted/50 p-3 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium">{record.vaccineName || 'Unknown vaccine'}</p>
          <Badge variant={record.completed ? 'secondary' : 'outline'}>
            {record.completed ? 'Completed' : !record.dueDate ? 'Scheduled'
              : record.dueDate < today ? 'Overdue' : record.dueDate === today ? 'Due today' : 'Scheduled'}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">{record.clinicName || 'Clinic unknown'}</p>
        <p className="text-sm text-muted-foreground">
          {record.completed ? 'Given' : 'Due'}{' '}
          {date ? format(parseISO(date), 'MMM d, yyyy') : 'date not recorded'}
        </p>
        {record.hasOverlap && (
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Another clinic has a schedule for this vaccine. Check with your vet whether both are needed.
          </p>
        )}
        {record.completed && record.hasCertificate && (
          <Button type="button" variant="link" size="sm" className="h-auto p-0"
            disabled={openingId !== null} onClick={() => void openCertificate(record)}>
            {openingId === record.id ? 'Opening certificate...' : 'View certificate'}
          </Button>
        )}
      </div>
    );
  };

  const renderSection = (
    title: string,
    emptyMessage: string,
    query: typeof due,
    page: number,
    setPage: (page: number) => void,
  ) => (
    <section className="space-y-2" aria-label={title}>
      <h3 className="text-sm font-semibold">{title}</h3>
      {query.isLoading ? <p className="text-sm text-muted-foreground">Loading vaccinations...</p>
        : query.isError ? (
          <div className="text-sm">
            <p>Could not load vaccinations.</p>
            <Button type="button" variant="link" className="px-0" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </div>
        ) : query.data && (
          <>
            {query.data.records.length ? query.data.records.map(renderRecord)
              : <p className="text-sm text-muted-foreground">{emptyMessage}</p>}
            {(query.data.totalPages > 1 || page > 1) && (
              <div className="flex items-center justify-between gap-2">
                <Button type="button" variant="outline" size="sm" disabled={page <= 1 || query.isFetching}
                  onClick={() => setPage(page - 1)}>Previous</Button>
                <span className="text-xs text-muted-foreground">
                  Page {page} of {Math.max(query.data.totalPages, 1)}
                </span>
                <Button type="button" variant="outline" size="sm"
                  disabled={page >= query.data.totalPages || query.isFetching}
                  onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            )}
          </>
        )}
    </section>
  );

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Syringe className="h-4 w-4" /> Vaccinations
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {clinics.length > 0 && (
          <div className="max-w-xs">
            <Select value={clinic} onValueChange={(value) => {
              setClinic(value);
              setDuePage(1);
              setCompletedPage(1);
            }}>
              <SelectTrigger aria-label="Filter vaccinations by clinic"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All clinics</SelectItem>
                {clinics.map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
        {renderSection('Upcoming and overdue', 'No scheduled vaccinations.', due, duePage, setDuePage)}
        {renderSection('Completed', 'No completed vaccinations recorded.', completed, completedPage, setCompletedPage)}
      </CardContent>
    </Card>
  );
}
