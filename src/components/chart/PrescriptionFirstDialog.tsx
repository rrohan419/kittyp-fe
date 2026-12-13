import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PetPhotoField } from '@/components/clinic/PetPhotoField';
import { PatientSearch } from '@/components/clinic/PatientSearch';
import { PetDobField } from '@/components/ui/PetDobField';
import { BreedInput } from '@/components/ui/BreedInput';
import { SmartPhraseTextarea } from './SmartPhraseTextarea';
import { useDoctorSmartPhrases } from './useDoctorSmartPhrases';
import {
  admitClinicPet,
  ensureClinicOwnerFromUser,
  sendClientAttachOtp,
  sendPetConsentOtp,
  verifyClientAttachOtp,
  verifyPetConsentOtp,
  type ClinicOwnerPetModel,
  type ClinicOwnerModel,
  type ClinicPetListModel,
  type ClinicVisitModel,
  type PlatformUserSearchModel,
  type VisitUrgency,
} from '@/services/clinicService';
import { PetNameType } from '@/components/ui/PetNameType';
import {
  createPrescriptionFirst,
  uploadVisitPrescriptionPhotos,
  type PrescriptionFirstPayload,
} from '@/services/visitService';
import { preparePrescriptionPhoto } from '@/utils/prescriptionPhoto';
import { TemperatureField } from './TemperatureField';
import { isValidTemperature, temperatureToCelsius, type TemperatureUnit } from './temperature';
import {
  digitsOnlyPhone,
  parseApiErrorMessage,
  validateEmail,
  validatePhone,
} from '@/utils/validation';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clinicUuid: string;
  onCreated: (visit: ClinicVisitModel) => void;
};

const EMPTY_FORM = {
  ownerFirstName: '',
  ownerLastName: '',
  ownerEmail: '',
  ownerPhone: '',
  newPetName: '',
  newPetSpecies: 'CAT',
  newPetBreed: '',
  dateOfBirth: '',
  petPhotoUrl: '',
  reason: '',
  urgency: 'ROUTINE' as VisitUrgency,
  temperatureValue: '',
  temperatureUnit: 'F' as TemperatureUnit,
  weightKg: '',
  examinationNotes: '',
  assessment: '',
  plan: '',
  nextVisitNotes: '',
};

function PrescriptionPhotoPreview({ file }: { file: File }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    const next = URL.createObjectURL(file);
    setSrc(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return <img src={src} alt="Prescription page" className="h-24 w-full object-cover" />;
}

export function PrescriptionFirstDialog({ open, onOpenChange, clinicUuid, onCreated }: Props) {
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [searchScope, setSearchScope] = useState<'local' | 'global'>('local');
  const [search, setSearch] = useState('');
  const [selectionBusy, setSelectionBusy] = useState(false);
  const [petUuid, setPetUuid] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [preparingPhotos, setPreparingPhotos] = useState(false);
  const [prescriptionPhotos, setPrescriptionPhotos] = useState<File[]>([]);
  const [createdVisit, setCreatedVisit] = useState<ClinicVisitModel | null>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [conflict, setConflict] = useState(false);
  const [attachUser, setAttachUser] = useState<PlatformUserSearchModel | null>(null);
  const [attachCode, setAttachCode] = useState('');
  const [pendingPet, setPendingPet] = useState<ClinicOwnerPetModel | null>(null);
  const [ownerPets, setOwnerPets] = useState<ClinicOwnerPetModel[]>([]);
  const [attachedOwnerUuid, setAttachedOwnerUuid] = useState('');
  const [consentPet, setConsentPet] = useState<ClinicPetListModel | null>(null);
  const [consentCode, setConsentCode] = useState('');
  const smartPhrases = useDoctorSmartPhrases(open);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  // Dialog stays mounted between uses — start blank on every open.
  useEffect(() => {
    if (!open) return;
    setMode('existing');
    setSearchScope('local');
    setSearch('');
    setPetUuid('');
    setSelectedLabel('');
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setConflict(false);
    setAttachUser(null);
    setAttachCode('');
    setPendingPet(null);
    setOwnerPets([]);
    setAttachedOwnerUuid('');
    setConsentPet(null);
    setConsentCode('');
    setPrescriptionPhotos([]);
    setCreatedVisit(null);
  }, [open]);

  const addPhotos = async (files: File[]) => {
    if (!files.length) return;
    if (prescriptionPhotos.length + files.length > 5) {
      toast.error('A prescription can have at most 5 photos');
      return;
    }
    setPreparingPhotos(true);
    try {
      const prepared: File[] = [];
      for (const file of files) prepared.push(await preparePrescriptionPhoto(file));
      setPrescriptionPhotos((current) => [...current, ...prepared]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Could not prepare prescription photo');
    } finally {
      setPreparingPhotos(false);
      if (cameraInput.current) cameraInput.current.value = '';
      if (galleryInput.current) galleryInput.current.value = '';
    }
  };

  const uploadPendingPhotos = async (visit: ClinicVisitModel) => {
    if (!prescriptionPhotos.length) return visit;
    const photos = await uploadVisitPrescriptionPhotos(visit.uuid, prescriptionPhotos);
    return { ...visit, prescriptionPhotos: photos };
  };

  const selectPet = async (pet: ClinicPetListModel) => {
    try {
      setSelectionBusy(true);
      const admitted = await admitClinicPet(clinicUuid, pet.petUuid);
      setPetUuid(admitted.petUuid);
      setSearch(admitted.name);
      setSelectedLabel(`${admitted.name} · ${admitted.ownerName}`);
      setOwnerPets([]);
      setConsentPet(null);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message || '';
      if (message.toLowerCase().includes('consent') && pet.ownerUuid) {
        setConsentPet(pet);
        toast.error('Owner consent required — send and verify the email OTP for this pet');
      } else {
        toast.error(message || 'Could not admit pet to this clinic');
      }
    } finally {
      setSelectionBusy(false);
    }
  };

  const verifyConsent = async () => {
    if (!consentPet || !consentCode.trim()) return;
    try {
      setSelectionBusy(true);
      await verifyPetConsentOtp(clinicUuid, consentPet.ownerUuid, consentPet.name, consentCode.trim());
      setConsentCode('');
      await selectPet(consentPet);
    } catch (err: unknown) {
      toast.error(parseApiErrorMessage(err, 'Invalid consent code'));
    } finally {
      setSelectionBusy(false);
    }
  };

  const sendConsent = async () => {
    if (!consentPet) return;
    try {
      setSelectionBusy(true);
      await sendPetConsentOtp(clinicUuid, consentPet.ownerUuid, consentPet.name);
      toast.success('Consent code sent to owner email');
    } catch (err: unknown) {
      toast.error(parseApiErrorMessage(err, 'Could not send consent code'));
    } finally {
      setSelectionBusy(false);
    }
  };

  const changeMode = (next: 'existing' | 'new') => {
    if (next === mode) return;
    setMode(next);
    setPetUuid('');
    setSelectedLabel('');
    setAttachUser(null);
    setAttachCode('');
    setPendingPet(null);
    setOwnerPets([]);
    setAttachedOwnerUuid('');
    setConsentPet(null);
    setConsentCode('');
  };

  const selectClient = (owner: ClinicOwnerModel) => {
    const [first = '', ...last] = (owner.name || '').trim().split(/\s+/);
    setForm((current) => ({
      ...current,
      ownerFirstName: owner.firstName || first,
      ownerLastName: owner.lastName || last.join(' '),
      ownerEmail: owner.email || '',
      ownerPhone: digitsOnlyPhone(owner.phone || ''),
    }));
    setMode('new');
    toast.message('Client selected — add a pet for this prescription');
  };

  const selectAttachedOwner = async (owner: ClinicOwnerModel, pet?: ClinicOwnerPetModel | null) => {
    if (pet) {
      await selectPet({
        ...pet,
        ownerUuid: owner.ownerUuid,
        ownerName: owner.name,
        ownerEmail: owner.email,
        ownerPhone: owner.phone,
        linked: owner.linked,
      });
    } else if (owner.pets?.length) {
      setOwnerPets(owner.pets);
      setAttachedOwnerUuid(owner.ownerUuid);
    } else {
      selectClient(owner);
    }
  };

  const selectPlatformUser = async (user: PlatformUserSearchModel, pet?: ClinicOwnerPetModel) => {
    try {
      setSelectionBusy(true);
      if (user.alreadyClient) {
        const owner = await ensureClinicOwnerFromUser(clinicUuid, user.userUuid);
        await selectAttachedOwner(owner, pet);
      } else {
        await sendClientAttachOtp(clinicUuid, user.userUuid);
        setAttachUser(user);
        setPendingPet(pet ?? null);
        setAttachCode('');
        toast.success('Confirmation code sent to their email — enter it to attach this account');
      }
    } catch (err: unknown) {
      toast.error(parseApiErrorMessage(err, 'Could not select KittyP user'));
    } finally {
      setSelectionBusy(false);
    }
  };

  const verifyAttach = async () => {
    if (!attachUser || !attachCode.trim()) return;
    try {
      setSelectionBusy(true);
      await verifyClientAttachOtp(clinicUuid, attachUser.userUuid, attachCode.trim());
      const owner = await ensureClinicOwnerFromUser(clinicUuid, attachUser.userUuid);
      setAttachUser(null);
      setAttachCode('');
      setPendingPet(null);
      toast.success('Account attached');
      await selectAttachedOwner(owner, pendingPet);
    } catch (err: unknown) {
      toast.error(parseApiErrorMessage(err, 'Could not attach account'));
    } finally {
      setSelectionBusy(false);
    }
  };

  const save = async (confirmNewConsultation: boolean) => {
    if (!form.plan.trim() && !prescriptionPhotos.length) {
      return toast.error('Add prescription text or at least one photo');
    }
    if (mode === 'existing' && !petUuid) return toast.error('Select a pet');
    if (form.weightKg.trim() && (!Number.isFinite(Number(form.weightKg)) || Number(form.weightKg) <= 0)) {
      return toast.error('Enter a valid weight greater than zero');
    }
    if (!isValidTemperature(form.temperatureValue, form.temperatureUnit)) {
      return toast.error('Enter a valid temperature');
    }
    if (mode === 'new') {
      const errors: Record<string, string> = {};
      if (!form.ownerFirstName.trim()) errors.ownerFirstName = 'First name is required';
      const emailError = validateEmail(form.ownerEmail);
      if (emailError) errors.ownerEmail = emailError;
      const phoneError = validatePhone(form.ownerPhone, false);
      if (phoneError) errors.ownerPhone = phoneError;
      if (!form.newPetName.trim()) errors.newPetName = 'Pet name is required';
      setFieldErrors(errors);
      if (Object.keys(errors).length) return toast.error('Fix the highlighted fields');
    }

    const vitals: Record<string, unknown> = {};
    if (form.temperatureValue.trim()) {
      vitals.temperatureC = temperatureToCelsius(form.temperatureValue, form.temperatureUnit);
      vitals.temperatureUnit = form.temperatureUnit;
    }
    if (form.weightKg.trim()) vitals.weightKg = Number(form.weightKg);

    const payload: PrescriptionFirstPayload = {
      clinicUuid,
      confirmNewConsultation,
      prescriptionPhotoPending: prescriptionPhotos.length > 0,
      reasonForVisit: form.reason.trim() || undefined,
      urgency: form.urgency,
      chart: {
        examinationNotes: form.examinationNotes || undefined,
        assessment: form.assessment || undefined,
        plan: form.plan.trim() || undefined,
        nextVisitNotes: form.nextVisitNotes || undefined,
        vitals: Object.keys(vitals).length ? vitals : undefined,
      },
      ...(mode === 'existing'
        ? { petUuid }
        : {
            owner: {
              firstName: form.ownerFirstName.trim(),
              lastName: form.ownerLastName.trim() || undefined,
              email: form.ownerEmail.trim(),
              phone: digitsOnlyPhone(form.ownerPhone) || undefined,
            },
            newPet: {
              name: form.newPetName.trim(),
              species: form.newPetSpecies || undefined,
              breed: form.newPetBreed.trim() || undefined,
              dateOfBirth: form.dateOfBirth || undefined,
              photoUrl: form.petPhotoUrl || undefined,
            },
          }),
    };

    setSaving(true);
    try {
      const visit = createdVisit ?? await createPrescriptionFirst(payload);
      setCreatedVisit(visit);
      const completedVisit = await uploadPendingPhotos(visit);
      setConflict(false);
      onOpenChange(false);
      onCreated(completedVisit);
    } catch (err: unknown) {
      const ax = err as { response?: { status?: number; data?: unknown }; message?: string };
      if (ax.response?.status === 409) {
        // Not attached anywhere. Doctor decides: open that visit from Appointments, or create separate.
        setConflict(true);
      } else {
        const raw =
          typeof ax.response?.data === 'string'
            ? ax.response.data
            : ax.response?.data
              ? JSON.stringify(ax.response.data)
              : ax.message || '';
        toast.error(parseApiErrorMessage(
          raw,
          createdVisit
            ? 'Prescription saved, but photo upload failed. Retry the upload.'
            : 'Failed to save prescription'
        ));
      }
    } finally {
      setSaving(false);
    }
  };

  const field = (id: string, label: string, key: keyof typeof form, area?: boolean) => (
    <div>
      <Label htmlFor={id}>{label}</Label>
      {area ? (
        <SmartPhraseTextarea
          id={id}
          value={form[key]}
          onValueChange={(value) => {
            setForm((current) => ({ ...current, [key]: value }));
            setFieldErrors((current) => {
              if (!current[key]) return current;
              const next = { ...current };
              delete next[key];
              return next;
            });
          }}
          phrases={smartPhrases.phrases}
        />
      ) : (
        <Input id={id} value={form[key]} onChange={set(key)} />
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New prescription</DialogTitle>
        </DialogHeader>

        {smartPhrases.error ? (
          <p role="alert" className="text-sm text-destructive">{smartPhrases.error}</p>
        ) : null}

        <div className="space-y-4">
          <div className="flex gap-2">
            <Button size="sm" disabled={selectionBusy} variant={mode === 'existing' ? 'default' : 'outline'} onClick={() => changeMode('existing')}>
              Existing patient
            </Button>
            <Button size="sm" disabled={selectionBusy} variant={mode === 'new' ? 'default' : 'outline'} onClick={() => changeMode('new')}>
              New patient
            </Button>
          </div>

          {mode === 'existing' ? (
            <div className="space-y-2">
              <PatientSearch
                clinicUuid={clinicUuid}
                scope={searchScope}
                query={search}
                inputId="rx-pet-search"
                disabled={selectionBusy}
                paused={Boolean(petUuid || attachUser || consentPet || ownerPets.length)}
                onQueryChange={(value) => { setSearch(value); setPetUuid(''); setSelectedLabel(''); }}
                onScopeChange={(scope) => {
                  setSearchScope(scope);
                  setPetUuid('');
                  setSelectedLabel('');
                  setAttachUser(null);
                  setAttachCode('');
                  setPendingPet(null);
                  setOwnerPets([]);
                  setAttachedOwnerUuid('');
                  setConsentPet(null);
                  setConsentCode('');
                }}
                onSelect={(hit) => {
                  if (hit.kind === 'pet') void selectPet(hit.pet);
                  else if (hit.kind === 'client') selectClient(hit.owner);
                  else if (hit.kind === 'user') void selectPlatformUser(hit.user);
                  else if (hit.pet.clinicPatient) void selectPet({
                    ...hit.pet, ownerUuid: hit.user.clinicOwnerUuid ?? '', ownerName: hit.user.name,
                    ownerEmail: hit.user.email, ownerPhone: hit.user.phone, linked: hit.user.alreadyClient,
                  });
                  else void selectPlatformUser(hit.user, hit.pet);
                }}
              />
              {attachUser ? (
                <div className="flex gap-2">
                  <Input
                    value={attachCode}
                    onChange={(e) => setAttachCode(e.target.value)}
                    placeholder="Email OTP from pet parent"
                  />
                  <Button size="sm" onClick={() => void verifyAttach()} disabled={selectionBusy || !attachCode.trim()}>
                    Verify OTP
                  </Button>
                  <Button type="button" variant="ghost" size="sm" disabled={selectionBusy}
                    onClick={() => { setAttachUser(null); setAttachCode(''); setPendingPet(null); }}>
                    Cancel
                  </Button>
                </div>
              ) : null}
              {!petUuid && ownerPets.length > 0 ? (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">Select a pet on this client&apos;s account.</p>
                  <Button type="button" variant="ghost" size="sm" disabled={selectionBusy}
                    onClick={() => { setOwnerPets([]); setAttachedOwnerUuid(''); }}>
                    Cancel
                  </Button>
                </div>
              ) : null}
              {!petUuid && ownerPets.map((p) => (
                <button
                  key={p.petUuid}
                  type="button"
                  disabled={selectionBusy}
                  className="block w-full text-left text-sm border rounded-md px-3 py-2"
                  onClick={() =>
                    void selectPet({
                      petUuid: p.petUuid,
                      name: p.name,
                      species: p.species,
                      ownerUuid: attachedOwnerUuid,
                      ownerName: '',
                      linked: true,
                    })
                  }
                >
                  {p.name}
                  {p.species ? ` (${p.species})` : ''}
                </button>
              ))}
              {consentPet ? (
                <div className="space-y-2 border rounded-md p-3">
                  <p className="text-sm">
                    Owner consent (email OTP) required to admit {consentPet.name}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={selectionBusy}
                      onClick={() => void sendConsent()}
                    >
                      Send code
                    </Button>
                    <Input
                      value={consentCode}
                      onChange={(e) => setConsentCode(e.target.value)}
                      placeholder="OTP code"
                    />
                    <Button size="sm" onClick={() => void verifyConsent()} disabled={selectionBusy || !consentCode.trim()}>
                      Verify &amp; select
                    </Button>
                    <Button type="button" size="sm" variant="ghost" disabled={selectionBusy}
                      onClick={() => { setConsentPet(null); setConsentCode(''); }}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : null}
              {petUuid ? (
                <div className="flex items-center justify-between gap-2 text-sm border rounded-md px-3 py-2">
                  <span>Selected: {selectedLabel} ✓</span>
                  <Button type="button" variant="ghost" size="sm" disabled={selectionBusy}
                    onClick={() => { setPetUuid(''); setSelectedLabel(''); setSearch(''); }}>
                    Change
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="rx-owner-name">Owner first name *</Label>
                <Input
                  id="rx-owner-name"
                  value={form.ownerFirstName}
                  onChange={set('ownerFirstName')}
                  required
                />
                {fieldErrors.ownerFirstName ? (
                  <p className="mt-1 text-xs text-destructive">{fieldErrors.ownerFirstName}</p>
                ) : null}
              </div>
              {field('rx-owner-last-name', 'Owner last name', 'ownerLastName')}
              <div>
                <Label htmlFor="rx-owner-phone">Owner phone (optional)</Label>
                <Input
                  id="rx-owner-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="9876543210"
                  value={form.ownerPhone}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, ownerPhone: digitsOnlyPhone(e.target.value) }));
                    setFieldErrors((current) => {
                      if (!current.ownerPhone) return current;
                      const next = { ...current };
                      delete next.ownerPhone;
                      return next;
                    });
                  }}
                />
                {fieldErrors.ownerPhone ? (
                  <p className="mt-1 text-xs text-destructive">{fieldErrors.ownerPhone}</p>
                ) : null}
              </div>
              <div>
                <Label htmlFor="rx-owner-email">Owner email *</Label>
                <Input
                  id="rx-owner-email"
                  type="email"
                  value={form.ownerEmail}
                  onChange={set('ownerEmail')}
                  required
                />
                {fieldErrors.ownerEmail ? (
                  <p className="mt-1 text-xs text-destructive">{fieldErrors.ownerEmail}</p>
                ) : null}
              </div>
              <div>
                <Label htmlFor="rx-pet-name">Pet name *</Label>
                <Input
                  id="rx-pet-name"
                  value={form.newPetName}
                  onChange={set('newPetName')}
                  required
                />
                {fieldErrors.newPetName ? (
                  <p className="mt-1 text-xs text-destructive">{fieldErrors.newPetName}</p>
                ) : null}
              </div>
              <div>
                <Label htmlFor="rx-pet-species">Species</Label>
                <Select
                  value={form.newPetSpecies || undefined}
                  onValueChange={(v) => setForm((f) => ({ ...f, newPetSpecies: v, newPetBreed: f.newPetSpecies === v ? f.newPetBreed : '' }))}
                >
                  <SelectTrigger id="rx-pet-species">
                    <SelectValue placeholder="Select species" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CAT">Cat</SelectItem>
                    <SelectItem value="DOG">Dog</SelectItem>
                    <SelectItem value="BIRD">Bird</SelectItem>
                    <SelectItem value="RABBIT">Rabbit</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label htmlFor="rx-pet-breed">Breed</Label>
                <BreedInput id="rx-pet-breed" species={form.newPetSpecies} value={form.newPetBreed} onChange={(v) => setForm((f) => ({ ...f, newPetBreed: v }))} />
              </div>
              <div className="col-span-2">
                <PetDobField
                  id="rx-pet-dob"
                  value={form.dateOfBirth}
                  onChange={(dateOfBirth) => setForm((f) => ({ ...f, dateOfBirth }))}
                  defaultMode="months"
                />
              </div>
              <PetPhotoField
                className="col-span-2"
                value={form.petPhotoUrl || null}
                onChange={(petPhotoUrl) => setForm((f) => ({ ...f, petPhotoUrl: petPhotoUrl || '' }))}
                disabled={saving}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="rx-reason">Reason for visit</Label>
              <Input
                id="rx-reason"
                value={form.reason}
                onChange={set('reason')}
                placeholder="e.g. Leg injury"
              />
            </div>
            <div>
              <Label htmlFor="rx-urgency">Urgency</Label>
              <Select
                value={form.urgency}
                onValueChange={(urgency) => {
                  if (urgency === 'ROUTINE' || urgency === 'URGENT') {
                    setForm((f) => ({ ...f, urgency }));
                  }
                }}
              >
                <SelectTrigger id="rx-urgency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ROUTINE">Routine</SelectItem>
                  <SelectItem value="URGENT">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <TemperatureField
              id="rx-temp"
              value={form.temperatureValue}
              unit={form.temperatureUnit}
              onChange={(temperatureValue, temperatureUnit) =>
                setForm((current) => ({ ...current, temperatureValue, temperatureUnit }))
              }
            />
            {field('rx-weight', 'Weight (kg)', 'weightKg')}
          </div>
          {field('rx-exam', 'Examination / symptoms', 'examinationNotes', true)}
          {field('rx-assessment', 'Diagnosis', 'assessment', true)}
          {field('rx-plan', 'Prescription (medicines, dose, duration)', 'plan', true)}
          <div className="space-y-3 rounded-lg border border-dashed p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Prescription photos</p>
                <p className="text-xs text-muted-foreground">Camera or gallery · JPEG · up to 5 pages</p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={saving || preparingPhotos || prescriptionPhotos.length >= 5}
                  onClick={() => cameraInput.current?.click()}
                >
                  <Camera className="h-4 w-4 mr-1.5" />
                  Take photo
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={saving || preparingPhotos || prescriptionPhotos.length >= 5}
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
              onChange={(event) => void addPhotos(Array.from(event.target.files ?? []))}
            />
            <input
              ref={galleryInput}
              type="file"
              accept="image/*,.heic,.heif"
              multiple
              className="hidden"
              onChange={(event) => void addPhotos(Array.from(event.target.files ?? []))}
            />
            {preparingPhotos ? (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Converting and compressing photos…
              </p>
            ) : null}
            {prescriptionPhotos.length ? (
              <div className="grid grid-cols-3 gap-2">
                {prescriptionPhotos.map((photo, index) => (
                  <div key={`${photo.name}-${photo.lastModified}-${index}`} className="relative overflow-hidden rounded-md border bg-muted">
                    <PrescriptionPhotoPreview file={photo} />
                    <span className="absolute bottom-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] text-white">
                      Page {index + 1}
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      className="absolute right-1 top-1 h-7 w-7"
                      disabled={saving || preparingPhotos}
                      aria-label={`Remove prescription page ${index + 1}`}
                      onClick={() => setPrescriptionPhotos((current) =>
                        current.filter((_, photoIndex) => photoIndex !== index)
                      )}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}
            {createdVisit ? (
              <p className="text-xs text-amber-700">
                The visit was saved, but its photos still need to be uploaded. Retry below.
              </p>
            ) : null}
          </div>
          {field('rx-followup', 'Follow-up', 'nextVisitNotes', true)}

          {conflict ? (
            <div className="space-y-2 border rounded-md p-3 text-sm">
              <p>
                An open visit for this pet already exists today. Prescription was <b>not</b> attached to it.
                Open that visit from Appointments, or:
              </p>
              <Button size="sm" disabled={saving} onClick={() => void save(true)}>
                Create separate consultation
              </Button>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button disabled={saving || preparingPhotos} onClick={() => void save(false)}>
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
            {createdVisit ? 'Retry photo upload' : 'Save prescription'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
