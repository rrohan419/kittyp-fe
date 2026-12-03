import { useEffect, useMemo, useRef, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import { Camera, Eye, FileText, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { fetchClinicPetMedicalProfile, fetchClinicPetVisits } from '@/services/clinicService';
import type { DoctorSmartPhrase } from '@/services/doctorSmartPhraseService';
import type { VisitPrescriptionPhotoModel } from '@/services/clinicService';
import {
  deleteVisitPrescriptionPhoto,
  uploadVisitPrescriptionPhotos,
} from '@/services/visitService';
import { preparePrescriptionPhoto } from '@/utils/prescriptionPhoto';
import { parseApiErrorMessage } from '@/utils/validation';
import { toast } from 'sonner';
import { PrescriptionDocument } from './PrescriptionDocument';
import { SmartPhraseTextarea } from './SmartPhraseTextarea';
import type { PrescriptionPetDetails } from './prescriptionPet';
import {
  prescriptionsFromVisits,
  type PrescriptionHistoryItem,
} from './prescriptionsFromVisits';

function formatVisitDate(value: string | null): string {
  if (!value) return '—';
  const parsed = parseISO(value);
  return isValid(parsed) ? format(parsed, 'MMM d, yyyy · h:mm a') : value;
}

export type ThisVisitRef = {
  uuid: string;
  doctorName?: string | null;
  date?: string | null;
  prescriptionPhotos?: VisitPrescriptionPhotoModel[];
};

export interface PrescriptionsTabProps {
  editable: boolean;
  plan: string;
  onPlanChange?: (plan: string) => void;
  onSavePrescription?: () => void | Promise<void>;
  saving?: boolean;
  pet: PrescriptionPetDetails;
  thisVisit?: ThisVisitRef | null;
  /** Preloaded history. When defined, this tab does not fetch. */
  history?: PrescriptionHistoryItem[];
  clinicUuid?: string | null;
  petUuid?: string | null;
  excludeVisitUuid?: string | null;
  phrases?: DoctorSmartPhrase[];
}

function mergePet(base: PrescriptionPetDetails, extra: PrescriptionPetDetails | null): PrescriptionPetDetails {
  return {
    name: extra?.name || base.name,
    sex: extra?.sex || base.sex,
    dateOfBirth: extra?.dateOfBirth || base.dateOfBirth,
    species: extra?.species || base.species,
    breed: extra?.breed || base.breed,
    weight: extra?.weight || base.weight,
    ownerName: extra?.ownerName || base.ownerName,
  };
}

export function PrescriptionsTab({
  editable,
  plan,
  onPlanChange,
  onSavePrescription,
  saving = false,
  pet,
  thisVisit,
  history,
  clinicUuid,
  petUuid,
  excludeVisitUuid,
  phrases = [],
}: PrescriptionsTabProps) {
  const [fetched, setFetched] = useState<PrescriptionHistoryItem[]>([]);
  const [profilePet, setProfilePet] = useState<PrescriptionPetDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openRecord, setOpenRecord] = useState<PrescriptionHistoryItem | null>(null);
  const [photos, setPhotos] = useState<VisitPrescriptionPhotoModel[]>(
    thisVisit?.prescriptionPhotos ?? []
  );
  const [photoBusy, setPhotoBusy] = useState(false);
  const galleryInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  const preloaded = history !== undefined;
  const resolvedPet = useMemo(() => mergePet(pet, profilePet), [pet, profilePet]);

  useEffect(() => {
    setPhotos(thisVisit?.prescriptionPhotos ?? []);
  }, [thisVisit?.uuid, thisVisit?.prescriptionPhotos]);

  useEffect(() => {
    if (!clinicUuid || !petUuid) {
      setProfilePet(null);
      return;
    }
    let cancelled = false;
    fetchClinicPetMedicalProfile(clinicUuid, petUuid)
      .then((data) => {
        if (cancelled) return;
        const p = data.pet;
        setProfilePet({
          name: p.name,
          sex: p.gender,
          dateOfBirth: p.dateOfBirth,
          species: p.species,
          breed: p.breed,
          weight: p.weight,
          ownerName: p.ownerName,
        });
      })
      .catch(() => {
        if (!cancelled) setProfilePet(null);
      });
    return () => {
      cancelled = true;
    };
  }, [clinicUuid, petUuid]);

  useEffect(() => {
    if (preloaded) return;
    if (!clinicUuid || !petUuid) {
      setFetched([]);
      setLoading(false);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchClinicPetVisits(clinicUuid, petUuid)
      .then((visits) => {
        if (cancelled) return;
        setFetched(prescriptionsFromVisits(visits, excludeVisitUuid));
      })
      .catch(() => {
        if (!cancelled) {
          setFetched([]);
          setError('Failed to load prescription history');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [preloaded, clinicUuid, petUuid, excludeVisitUuid]);

  const rows = preloaded ? history : fetched;

  const openThisVisit = () => {
    if (!thisVisit) return;
    setOpenRecord({
      visitUuid: thisVisit.uuid,
      bookingId: thisVisit.uuid,
      date: thisVisit.date || new Date().toISOString(),
      doctorName: thisVisit.doctorName ?? null,
      plan: plan.trim(),
      photos,
    });
  };

  const uploadPhotos = async (files: File[]) => {
    if (!thisVisit) {
      toast.error('Save or open a visit before uploading prescription photos');
      return;
    }
    if (!files.length) return;
    if (photos.length + files.length > 5) {
      toast.error('A visit can have at most 5 prescription photos');
      return;
    }
    setPhotoBusy(true);
    try {
      const prepared = [];
      for (const file of files) prepared.push(await preparePrescriptionPhoto(file));
      setPhotos(await uploadVisitPrescriptionPhotos(thisVisit.uuid, prepared));
      toast.success(`${prepared.length === 1 ? 'Photo' : 'Photos'} uploaded`);
    } catch (err) {
      const axiosError = err as { response?: { data?: unknown }; message?: string };
      toast.error(parseApiErrorMessage(
        JSON.stringify(axiosError.response?.data ?? ''),
        axiosError.message || 'Could not upload prescription photos'
      ));
    } finally {
      setPhotoBusy(false);
      if (galleryInput.current) galleryInput.current.value = '';
      if (cameraInput.current) cameraInput.current.value = '';
    }
  };

  const removePhoto = async (photo: VisitPrescriptionPhotoModel) => {
    if (!thisVisit || photoBusy) return;
    setPhotoBusy(true);
    try {
      await deleteVisitPrescriptionPhoto(thisVisit.uuid, photo.uuid);
      setPhotos((current) => current.filter((item) => item.uuid !== photo.uuid));
      toast.success('Prescription photo removed');
    } catch (err) {
      const axiosError = err as { response?: { data?: unknown }; message?: string };
      toast.error(parseApiErrorMessage(
        JSON.stringify(axiosError.response?.data ?? ''),
        axiosError.message || 'Could not remove prescription photo'
      ));
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {editable ? (
        <div>
          <Label htmlFor="chart-prescription">Add Prescription</Label>
          <SmartPhraseTextarea
            id="chart-prescription"
            value={plan}
            onValueChange={(value) => onPlanChange?.(value)}
            phrases={phrases}
            rows={4}
            placeholder="Medications, dose, duration, and home care"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {onSavePrescription ? (
              <Button
                size="sm"
                onClick={() => void onSavePrescription()}
                disabled={saving || !plan.trim()}
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Save prescription
              </Button>
            ) : null}
            {thisVisit ? (
              <Button type="button" size="sm" variant="outline" onClick={openThisVisit}>
                <Eye className="h-4 w-4 mr-1.5" />
                Preview
              </Button>
            ) : null}
          </div>
          <div className="mt-4 rounded-xl border border-dashed border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Prescription photos</p>
                <p className="text-xs text-muted-foreground">
                  JPEG output · compressed before upload · up to 5 pages
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={photoBusy || photos.length >= 5 || !thisVisit}
                  onClick={() => cameraInput.current?.click()}
                >
                  <Camera className="h-4 w-4 mr-1.5" />
                  Take photo
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={photoBusy || photos.length >= 5 || !thisVisit}
                  onClick={() => galleryInput.current?.click()}
                >
                  <ImagePlus className="h-4 w-4 mr-1.5" />
                  Choose
                </Button>
              </div>
            </div>
            <input
              ref={cameraInput}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(event) => void uploadPhotos(Array.from(event.target.files ?? []))}
            />
            <input
              ref={galleryInput}
              type="file"
              accept="image/*,.heic,.heif"
              multiple
              className="hidden"
              onChange={(event) => void uploadPhotos(Array.from(event.target.files ?? []))}
            />
            {photoBusy ? (
              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Converting and uploading…
              </div>
            ) : null}
            {photos.length ? (
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {photos.map((photo) => (
                  <div key={photo.uuid} className="relative rounded-lg border bg-muted overflow-hidden">
                    <button
                      type="button"
                      className="block w-full"
                      onClick={() => setOpenRecord({
                        visitUuid: thisVisit?.uuid ?? '',
                        bookingId: thisVisit?.uuid ?? '',
                        date: thisVisit?.date ?? null,
                        doctorName: thisVisit?.doctorName ?? null,
                        plan,
                        photos,
                      })}
                    >
                      <img src={photo.url} alt={`Prescription page ${photo.pageNumber}`} className="h-28 w-full object-cover" />
                    </button>
                    <div className="absolute bottom-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] text-white">
                      Page {photo.pageNumber}
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      className="absolute right-1 top-1 h-7 w-7"
                      disabled={photoBusy}
                      aria-label={`Remove prescription page ${photo.pageNumber}`}
                      onClick={() => void removePhoto(photo)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
          {!onSavePrescription ? (
            <p className="text-xs text-muted-foreground mt-2">
              Last clinical step before billing. Finish treatment opens the invoice for this visit.
            </p>
          ) : null}
        </div>
      ) : null}

      <div>
        <p className="text-sm font-medium mb-2">Prescriptions</p>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading prescriptions…
          </div>
        ) : error ? (
          <p className="text-sm text-muted-foreground py-8 text-center">{error}</p>
        ) : rows.length ? (
          <ul className="space-y-2">
            {rows.map((row) => (
              <li key={row.visitUuid}>
                <button
                  type="button"
                  onClick={() => setOpenRecord(row)}
                  className="w-full text-left rounded-xl border border-border bg-card p-4 hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{resolvedPet.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatVisitDate(row.date)}
                        {row.doctorName ? ` · ${row.doctorName}` : ''}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {row.plan || `${row.photos.length} prescription photo${row.photos.length === 1 ? '' : 's'}`}
                      </p>
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground py-8 text-center">
            {editable ? 'No earlier prescriptions. Use Preview to open this visit as a document.' : 'No prescriptions recorded yet.'}
          </p>
        )}
      </div>

      <PrescriptionDocument
        open={!!openRecord}
        onOpenChange={(open) => {
          if (!open) setOpenRecord(null);
        }}
        pet={resolvedPet}
        record={openRecord}
      />
    </div>
  );
}
