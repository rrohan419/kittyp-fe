import { useEffect, useState } from 'react';
import { displayPhone } from '@/utils/validation';
import { Link } from 'react-router-dom';
import { format, parseISO, isValid } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Loader2,
  Mail,
  Phone,
  Award,
  Building2,
  BadgeCheck,
  FileText,
  ExternalLink,
  CheckCircle2,
  XCircle,
  PawPrint,
} from 'lucide-react';
import { useAppSelector } from '@/module/store/hooks';
import { specializationLabel } from '@/utils/specialization';
import {
  DoctorVerificationModel,
  fetchMyDoctorProfile,
  reapplyDoctorProfile,
  resolveMyMsvcNameMismatch,
  statusLabel,
  verifyMyMsvcRegistration,
} from '@/services/doctorVerificationService';
import { RegistrationVerificationPanel } from '@/components/doctor/RegistrationVerificationPanel';
import { canResolveNameMismatch } from '@/utils/msvcRegistration';
import { toast } from 'sonner';
import { useActiveClinic } from '@/hooks/useActiveClinic';
import { CopyableId } from '@/components/ui/CopyableId';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AttendedPatientModel, fetchMyAttendedPatients } from '@/services/visitService';
import { uploadFiles } from '@/services/fileUploadService';
import { DoctorSmartPhrasesManager } from '@/components/doctor/DoctorSmartPhrasesManager';
import { useDoctorSmartPhrases } from '@/components/chart/useDoctorSmartPhrases';

function DocLink({ href, label }: { href?: string | null; label: string }) {
  if (!href) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <Badge variant="secondary" className="text-[10px]">
          Not uploaded
        </Badge>
      </div>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/50 transition-colors"
    >
      <span className="inline-flex items-center gap-2 font-medium text-primary">
        <FileText className="h-4 w-4" />
        {label}
      </span>
      <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
    </a>
  );
}

function CheckRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm">
      <span>{label}</span>
      {ok ? (
        <Badge className="bg-emerald-100 text-emerald-800 border-0 gap-1">
          <CheckCircle2 className="h-3 w-3" /> Verified
        </Badge>
      ) : (
        <Badge variant="secondary" className="gap-1 text-amber-800 bg-amber-100 border-0">
          <XCircle className="h-3 w-3" /> Pending
        </Badge>
      )}
    </div>
  );
}

function formatWhen(raw?: string) {
  if (!raw) return null;
  const d = parseISO(raw);
  return isValid(d) ? format(d, 'MMM d, yyyy') : null;
}

export default function DoctorSettings() {
  const user = useAppSelector((s) => s.authReducer.user);
  const { isPersonalPractice } = useActiveClinic();
  const [profile, setProfile] = useState<DoctorVerificationModel | null>(null);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [degreeFile, setDegreeFile] = useState<File | null>(null);
  const [registrationFile, setRegistrationFile] = useState<File | null>(null);
  const [governmentIdFile, setGovernmentIdFile] = useState<File | null>(null);
  const [resubmitting, setResubmitting] = useState(false);
  const [msvcVerifying, setMsvcVerifying] = useState(false);
  const [msvcResolving, setMsvcResolving] = useState(false);
  const [msvcRegInput, setMsvcRegInput] = useState('');
  const [attended, setAttended] = useState<AttendedPatientModel[]>([]);
  const [attendedTotal, setAttendedTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [waConfigured, setWaConfigured] = useState(false);
  const [waTemplatesReady, setWaTemplatesReady] = useState(false);
  const [waTemplatesStatus, setWaTemplatesStatus] = useState<string | undefined>();
  const smartPhrases = useDoctorSmartPhrases(true);

  useEffect(() => {
    void Promise.all([
      fetchMyDoctorProfile().catch(() => null),
      fetchMyAttendedPatients(undefined, { pageNumber: 1, pageSize: 20 }).catch(() => ({
        models: [] as AttendedPatientModel[],
        totalElements: 0,
      })),
    ])
      .then(([p, a]) => {
        setProfile(p);
        setRegistrationNumber(p?.registrationNumber ?? '');
        setMsvcRegInput(p?.registrationNumber ?? '');
        setAttended(a.models ?? []);
        setAttendedTotal(a.totalElements ?? 0);
      })
      .finally(() => setLoading(false));
  }, []);

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Doctor';
  const isVerified = profile?.status === 'VERIFIED' || profile?.status === 'PUBLISHED';

  const verifyMsvcRegistration = async () => {
    if (!profile) return;
    setMsvcVerifying(true);
    try {
      const value = msvcRegInput.trim() || profile.registrationNumber || '';
      if (!value) {
        toast.error('Enter your Maharashtra (MSVC) registration number first');
        return;
      }
      await verifyMyMsvcRegistration(isVerified ? undefined : value);
      const refreshed = await fetchMyDoctorProfile();
      setProfile(refreshed);
      setMsvcRegInput(refreshed.registrationNumber ?? value);
      setRegistrationNumber(refreshed.registrationNumber ?? value);
      toast.success('MSVC registration check completed');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to verify MSVC registration');
    } finally {
      setMsvcVerifying(false);
    }
  };

  const resolveNameMismatch = async (action: 'CONFIRM_OFFICIAL_NAME' | 'REQUEST_ADMIN_REVIEW') => {
    setMsvcResolving(true);
    try {
      await resolveMyMsvcNameMismatch({ action });
      const refreshed = await fetchMyDoctorProfile();
      setProfile(refreshed);
      toast.success(
        action === 'CONFIRM_OFFICIAL_NAME'
          ? 'Official registered display name saved (account name unchanged)'
          : 'Admin review requested for name mismatch'
      );
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to update registration review status');
    } finally {
      setMsvcResolving(false);
    }
  };

  const reapplyForVerification = async () => {
    if (!profile) return;
    setResubmitting(true);
    try {
      const payload: {
        registrationNumber?: string;
        degreeCertificateUrl?: string;
        registrationCertificateUrl?: string;
        governmentIdUrl?: string;
      } = { registrationNumber: registrationNumber.trim() };
      if (degreeFile) {
        [payload.degreeCertificateUrl] = await uploadFiles([degreeFile], {
          maxFileSize: 10 * 1024 * 1024,
          maxFiles: 1,
          allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
        });
      }
      if (registrationFile) {
        [payload.registrationCertificateUrl] = await uploadFiles([registrationFile], {
          maxFileSize: 10 * 1024 * 1024,
          maxFiles: 1,
          allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
        });
      }
      if (governmentIdFile) {
        [payload.governmentIdUrl] = await uploadFiles([governmentIdFile], {
          maxFileSize: 10 * 1024 * 1024,
          maxFiles: 1,
          allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
        });
      }
      const updated = await reapplyDoctorProfile(payload);
      setProfile(updated);
      setDegreeFile(null);
      setRegistrationFile(null);
      setGovernmentIdFile(null);
      toast.success('Profile resubmitted for verification');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to resubmit profile');
    } finally {
      setResubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 lg:p-8 flex items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading profile…
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {isPersonalPractice
            ? 'Your account, WhatsApp, verification, documents, and patients'
            : 'Your account, verification, documents, and patients — WhatsApp for this practice is in Practice Settings'}
        </p>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg flex flex-wrap items-center gap-2">
            Dr. {fullName}
            {isVerified ? (
              <Badge className="bg-emerald-600 hover:bg-emerald-600 gap-1">
                <BadgeCheck className="h-3.5 w-3.5" />
                Verified
              </Badge>
            ) : profile ? (
              <Badge variant="secondary">{statusLabel(profile.status)}</Badge>
            ) : null}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Mail className="h-4 w-4 shrink-0" />
            <span className="text-foreground">{user?.email || profile?.email || '—'}</span>
          </div>
          <CopyableId
            label="Doctor ID"
            value={profile?.uuid}
          />
          <div className="flex items-center gap-2 text-muted-foreground">
            <Phone className="h-4 w-4 shrink-0" />
            <span className="text-foreground">
              {user?.phoneNumber || profile?.phoneNumber || '—'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Award className="h-4 w-4 shrink-0" />
            <span className="text-foreground">
              {specializationLabel(profile?.specialization) || 'Specialization not set'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Award className="h-4 w-4 shrink-0" />
            <span className="text-foreground">
              Reg. no. {profile?.registrationNumber || '—'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Building2 className="h-4 w-4 shrink-0" />
            <span className="text-foreground">
              {profile?.clinicName
                ? `Affiliated: ${profile.clinicName}`
                : 'Personal account · online consultations'}
            </span>
          </div>
        </CardContent>
      </Card>

      <DoctorSmartPhrasesManager
        phrases={smartPhrases.phrases}
        loading={smartPhrases.loading}
        saving={smartPhrases.saving}
        error={smartPhrases.error}
        onClearError={smartPhrases.clearError}
        onCreate={smartPhrases.create}
        onUpdate={smartPhrases.update}
        onDelete={smartPhrases.remove}
      />

      {isPersonalPractice ? (
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">WhatsApp messaging</CardTitle>
            <CardDescription>
              Outgoing personal-practice messages and invoice PDFs use Kittyp&apos;s WhatsApp account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              You do not need to connect a separate WhatsApp Business account to send messages.
            </p>
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <PawPrint className="h-4 w-4" /> Pets attended
            </CardTitle>
            <p className="text-sm text-muted-foreground font-normal mt-1">
              Pets and owners from visits you treated across practices.
            </p>
          </div>
          <Badge variant="secondary">{attendedTotal}</Badge>
        </CardHeader>
        <CardContent className="space-y-2">
          {attended.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              Finish treatment on a visit and the pet + owner will appear here.
            </p>
          ) : (
            attended.slice(0, 20).map((row) => (
              <div
                key={`${row.petUuid}-${row.clinicUuid || 'x'}`}
                className="rounded-xl border border-border px-3 py-2.5 space-y-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {row.petName}
                      {row.ownerName ? ` · ${row.ownerName}` : ''}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {[row.species, row.breed].filter(Boolean).join(' · ') || 'Pet'}
                      {displayPhone(row.ownerPhone) ? ` · ${displayPhone(row.ownerPhone)}` : ''}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {row.clinicName || 'Practice'}
                      {row.lastAssessment ? ` · ${row.lastAssessment}` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge variant="secondary" className="text-[10px]">
                      {row.visitCount} visit{row.visitCount === 1 ? '' : 's'}
                    </Badge>
                    {formatWhen(row.lastVisitAt) && (
                      <p className="text-[10px] text-muted-foreground mt-1">{formatWhen(row.lastVisitAt)}</p>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          {attended.length > 0 && (
            <Link to="/doctor/appointments" className="text-xs text-primary font-medium inline-block pt-1">
              Open My visits →
            </Link>
          )}
        </CardContent>
      </Card>

      {profile?.status === 'REJECTED' && (
        <Card className="border border-red-200 bg-red-50/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-red-900">Verification rejected</CardTitle>
            <CardDescription className="text-red-800">
              Correct the issue below, replace any documents that need changes, then reapply.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-red-900 whitespace-pre-wrap">
              {profile.rejectionReason || 'No rejection reason was provided. Contact support for details.'}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="reapply-registration-number">Veterinary registration number</Label>
                <Input
                  id="reapply-registration-number"
                  value={registrationNumber}
                  onChange={(event) => setRegistrationNumber(event.target.value)}
                  maxLength={100}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reapply-degree">Replace degree certificate (optional)</Label>
                <Input
                  id="reapply-degree"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(event) => setDegreeFile(event.target.files?.[0] ?? null)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reapply-registration">Replace registration certificate (optional)</Label>
                <Input
                  id="reapply-registration"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(event) => setRegistrationFile(event.target.files?.[0] ?? null)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reapply-government-id">Replace government ID (optional)</Label>
                <Input
                  id="reapply-government-id"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(event) => setGovernmentIdFile(event.target.files?.[0] ?? null)}
                />
              </div>
            </div>
            <Button onClick={() => void reapplyForVerification()} disabled={resubmitting}>
              {resubmitting ? 'Resubmitting…' : 'Reapply for verification'}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Veterinary Registration Verification</CardTitle>
          <CardDescription>
            Checked against KittyP&apos;s central veterinary registry. Separate from overall doctor
            approval and never changes your account name.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              {(profile?.registrationVerificationStatus === 'MATCH' ||
                profile?.registrationVerificationStatus === 'VERIFIED') && (
                <CheckCircle2 className="absolute left-3 top-3 h-4 w-4 text-emerald-600" />
              )}
              <Input
                aria-label="Veterinary registration number"
                placeholder="Registration number"
                className={
                  profile?.registrationVerificationStatus === 'MATCH' ||
                  profile?.registrationVerificationStatus === 'VERIFIED'
                    ? 'pl-10'
                    : undefined
                }
                value={msvcRegInput}
                disabled={isVerified || msvcVerifying}
                onChange={(event) => setMsvcRegInput(event.target.value)}
                maxLength={100}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              className="shrink-0"
              disabled={msvcVerifying || (!msvcRegInput.trim() && !profile?.registrationNumber)}
              onClick={() => void verifyMsvcRegistration()}
            >
              {msvcVerifying ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Checking…
                </>
              ) : (
                'Re-check'
              )}
            </Button>
          </div>
          {isVerified && (
            <p className="text-xs text-muted-foreground">
              Your profile is already approved. Changing your registration number requires admin
              assistance.
            </p>
          )}
          <RegistrationVerificationPanel
            status={profile?.registrationVerificationStatus}
            outcomeCode={profile?.registrationVerificationOutcomeCode}
            submittedName={profile?.registrationSubmittedNameSnapshot || fullName}
            officialSourceName={profile?.registrationSourceName}
            registeredDisplayName={profile?.registeredDisplayName}
            autoVerifyEnabled={profile?.registrationAutoVerifyEnabled}
          />
          {canResolveNameMismatch(
            profile?.registrationVerificationStatus,
            profile?.registrationSourceName
          ) && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                disabled={msvcResolving}
                onClick={() => void resolveNameMismatch('CONFIRM_OFFICIAL_NAME')}
              >
                {msvcResolving ? 'Saving…' : 'Confirm official name'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={msvcResolving}
                onClick={() => void resolveNameMismatch('REQUEST_ADMIN_REVIEW')}
              >
                Request admin review
              </Button>
              <p className="w-full text-xs text-muted-foreground">
                Confirming saves <span className="font-medium">{profile?.registrationSourceName}</span>{' '}
                only as your doctor registered display name. Your account name ({fullName}) stays
                unchanged.
              </p>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            {profile?.registrationCouncilName ? `Council: ${profile.registrationCouncilName}` : 'Council: Not assigned'}
            {profile?.registrationFreshnessWarning ? ' · Registry data stale' : ''}
            {profile?.registrationCheckedAt
              ? ` · Last checked: ${formatWhen(profile.registrationCheckedAt) ?? profile.registrationCheckedAt}`
              : ''}
          </p>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Verification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <CheckRow label="Email OTP" ok={!!profile?.checkEmailOtp || !!profile?.emailOtpVerified} />
          <CheckRow label="Mobile OTP" ok={!!profile?.checkMobileOtp || !!profile?.phoneOtpVerified} />
          <CheckRow label="Degree certificate" ok={!!profile?.checkDegree} />
          <CheckRow label="Registration certificate" ok={!!profile?.checkRegistrationCertificate} />
          <CheckRow label="Government ID" ok={!!profile?.checkGovernmentId} />
          <CheckRow label="Registration number" ok={!!profile?.checkRegistrationNumber} />
          <p className="text-xs text-muted-foreground pt-1">
            Clinic address and clinic photos are verified on the clinic account, not here.
          </p>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Documents</CardTitle>
          <p className="text-sm text-muted-foreground font-normal">
            Files submitted for verification. Open a link to review what admin and clinics see.
          </p>
        </CardHeader>
        <CardContent className="space-y-2">
          <DocLink href={profile?.degreeCertificateUrl} label="Degree certificate" />
          <DocLink href={profile?.registrationCertificateUrl} label="Registration / license certificate" />
          <DocLink href={profile?.governmentIdUrl} label="Government ID" />
        </CardContent>
      </Card>
    </div>
  );
}
