import axiosInstance from '@/config/axionInstance';
import { API_BASE_URL } from '@/config/env';
import { ApiSuccessResponse } from './cartService';
import type { RegistrationVerificationStatus } from '@/utils/msvcRegistration';

export type { RegistrationVerificationStatus };

export type DoctorStatus =
  | 'REGISTERED'
  | 'DOCUMENTS_SUBMITTED'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'PUBLISHED'
  | 'REJECTED';

export interface DoctorVerificationModel {
  uuid: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  specialization?: string;
  registrationNumber?: string;
  status: DoctorStatus;
  degreeCertificateUrl?: string;
  registrationCertificateUrl?: string;
  governmentIdUrl?: string;
  clinicPhotosUrls?: string;
  clinicAddress?: string;
  clinicName?: string;
  hasClinic: boolean;
  clinicPriority: boolean;
  requiresGovernmentIdCheck: boolean;
  requiresClinicChecks: boolean;
  requiresClinicPhotosCheck: boolean;
  emailOtpVerified: boolean;
  phoneOtpVerified: boolean;
  checkMobileOtp: boolean;
  checkEmailOtp: boolean;
  checkGovernmentId: boolean;
  checkDegree: boolean;
  checkRegistrationCertificate: boolean;
  checkClinicAddress: boolean;
  checkRegistrationNumber: boolean;
  checkGoogleMapsMatch: boolean;
  checkClinicPhotos: boolean;
  submittedAt?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  rejectionReason?: string;
  // Additive Central Veterinary Registry verification fields
  registrationCouncilId?: number;
  registrationCouncilCode?: string;
  registrationCouncilName?: string;
  registrationStateUtCode?: string;
  registrationStateUtName?: string;
  registrationRegistryRecordId?: number;
  registrationOfficialStatus?: string;
  registrationFreshnessWarning?: boolean;
  registrationLastSyncedAt?: string;
  registrationNumberNormalized?: string;
  registeredDisplayName?: string;
  registrationVerificationStatus?: RegistrationVerificationStatus;
  registrationVerificationSource?: string;
  registrationVerificationOutcomeCode?: string;
  registrationSourceName?: string;
  registrationSubmittedNameSnapshot?: string;
  registrationCheckedAt?: string;
  registrationVerifiedAt?: string;
  registrationEvidenceReference?: string;
  registrationDecidedByUserId?: number;
  registrationDecidedByEmail?: string;
  registrationDecidedAt?: string;
  registrationDecisionReason?: string;
  registrationAutoVerifyEnabled?: boolean;
}

export interface DoctorRegistrationVerificationResult {
  councilId?: number;
  councilCode?: string;
  councilName?: string;
  stateUtCode?: string;
  stateUtName?: string;
  registryRecordId?: number;
  source?: string;
  submittedRegistrationNumber?: string;
  normalizedRegistrationNumber?: string;
  status: RegistrationVerificationStatus;
  outcomeCode?: string;
  submittedName?: string;
  officialSourceName?: string;
  registeredDisplayName?: string;
  officialStatus?: string;
  nameMatched: boolean;
  exactNumberMatched: boolean;
  freshnessWarning?: boolean;
  lastSyncedAt?: string;
  autoVerifyEnabled: boolean;
  manualReviewRequired: boolean;
  duplicateConflict: boolean;
  checkedAt?: string;
  verifiedAt?: string;
  message?: string;
}

export interface VeterinaryCouncilPublic {
  id: number;
  councilCode: string;
  stateUtCode: string;
  stateUtName: string;
  councilName: string;
  integrationEnabled: boolean;
  regNoPrefix?: string;
  freshnessDays: number;
}

export interface RegistryRecordRow {
  id: number;
  councilCode: string;
  stateUtName: string;
  registrationNumberRaw: string;
  registrationNumberNormalized: string;
  registeredNameRaw: string;
  registrationCategory?: string;
  officialStatusRaw?: string;
  officialStatusNormalized: string;
  presentInLatestSync: boolean;
  hasSourceConflict: boolean;
  lastSeenAt?: string;
}

export interface RegistrySyncRunSummary {
  id: number;
  councilCode: string;
  status: string;
  recordsFetched: number;
  recordsInserted: number;
  recordsUpdated: number;
  recordsMissing: number;
  recordsConflicts: number;
  recordsSkippedJunk: number;
  errorSummary?: string;
}

export interface RegistryPage<T> {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export type AdminRegistrationDecision = 'APPROVE' | 'REJECT' | 'REQUIRE_REVIEW';
export type DoctorNameResolutionAction = 'CONFIRM_OFFICIAL_NAME' | 'REQUEST_ADMIN_REVIEW';

export type ChecklistKey =
  | 'checkGovernmentId'
  | 'checkDegree'
  | 'checkRegistrationCertificate'
  | 'checkClinicAddress'
  | 'checkRegistrationNumber'
  | 'checkGoogleMapsMatch'
  | 'checkClinicPhotos';

function messageFromSignupErrorBody(raw: string, fallback: string): string {
  const text = (raw || '').trim();
  if (!text) return fallback;
  try {
    const parsed = JSON.parse(text) as {
      message?: string;
      detailedMessage?: string;
      detailMessage?: string;
      error?: string;
    };
    return parsed.message || parsed.detailedMessage || parsed.detailMessage || parsed.error || text;
  } catch {
    return text;
  }
}

export async function sendSignupOtp(body: {
  channel: 'EMAIL' | 'PHONE' | 'WHATSAPP';
  email?: string;
  phone?: string;
}) {
  const res = await fetch(`${API_BASE_URL}/auth/signup/otp/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(messageFromSignupErrorBody(await res.text(), 'Failed to send OTP'));
  }
  return res.json();
}

export async function verifySignupOtp(body: {
  channel: 'EMAIL' | 'PHONE' | 'WHATSAPP';
  email?: string;
  phone?: string;
  code?: string;
  accessToken?: string;
}) {
  const res = await fetch(`${API_BASE_URL}/auth/signup/otp/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(messageFromSignupErrorBody(await res.text(), 'Failed to verify OTP'));
  }
  return res.json();
}

export async function validatePetParentSignupInvite(token: string): Promise<{ email: string }> {
  const res = await fetch(
    `${API_BASE_URL}/auth/signup/invite/validate?token=${encodeURIComponent(token)}`
  );
  if (!res.ok) {
    throw new Error(messageFromSignupErrorBody(await res.text(), 'This clinic invitation is invalid or expired'));
  }
  const response = await res.json() as { data?: { email?: string } };
  if (!response.data?.email) {
    throw new Error('This clinic invitation is invalid or expired');
  }
  return { email: response.data.email };
}

export async function fetchMyDoctorProfile() {
  const res = await axiosInstance.get<ApiSuccessResponse<DoctorVerificationModel>>('/doctor/me');
  return res.data.data;
}

export async function fetchAdminDoctors(status?: DoctorStatus) {
  const res = await axiosInstance.get<ApiSuccessResponse<DoctorVerificationModel[]>>('/admin/doctors', {
    params: status ? { status } : undefined,
  });
  return res.data.data ?? [];
}

export async function fetchAdminDoctor(uuid: string) {
  const res = await axiosInstance.get<ApiSuccessResponse<DoctorVerificationModel>>(`/admin/doctors/${uuid}`);
  return res.data.data;
}

export async function updateDoctorChecklist(uuid: string, checklist: Partial<Record<ChecklistKey, boolean>>) {
  const res = await axiosInstance.patch<ApiSuccessResponse<DoctorVerificationModel>>(
    `/admin/doctors/${uuid}/checklist`,
    checklist
  );
  return res.data.data;
}

export async function updateDoctorStatus(
  uuid: string,
  status: DoctorStatus,
  reviewNotes?: string,
  rejectionReason?: string
) {
  const res = await axiosInstance.patch<ApiSuccessResponse<DoctorVerificationModel>>(
    `/admin/doctors/${uuid}/status`,
    { status, reviewNotes, rejectionReason }
  );
  return res.data.data;
}

export async function reapplyDoctorProfile(body: {
  registrationNumber?: string;
  degreeCertificateUrl?: string;
  registrationCertificateUrl?: string;
  governmentIdUrl?: string;
}) {
  const res = await axiosInstance.post<ApiSuccessResponse<DoctorVerificationModel>>(
    '/doctor/reapply',
    body
  );
  return res.data.data;
}

export async function fetchPublicVeterinaryCouncils(): Promise<VeterinaryCouncilPublic[]> {
  const res = await fetch(`${API_BASE_URL}/public/veterinary-councils`);
  if (!res.ok) return [];
  const payload = (await res.json()) as ApiSuccessResponse<VeterinaryCouncilPublic[]>;
  return payload.data ?? [];
}

export async function verifySignupMsvcRegistration(body: {
  councilCode?: string;
  stateUtCode?: string;
  registrationNumber: string;
  firstName: string;
  lastName: string;
}): Promise<DoctorRegistrationVerificationResult> {
  const res = await fetch(`${API_BASE_URL}/auth/signup/doctor/verify-registration`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(
      messageFromSignupErrorBody(await res.text(), 'Failed to check veterinary registration')
    );
  }
  const payload = (await res.json()) as ApiSuccessResponse<DoctorRegistrationVerificationResult>;
  if (!payload.data) {
    throw new Error('Empty registration verification response');
  }
  return payload.data;
}

export async function verifyMyMsvcRegistration(
  registrationNumber?: string,
  councilCode?: string
): Promise<DoctorRegistrationVerificationResult> {
  const res = await axiosInstance.post<ApiSuccessResponse<DoctorRegistrationVerificationResult>>(
    '/doctor/registration/verify',
    {
      ...(registrationNumber ? { registrationNumber } : {}),
      ...(councilCode ? { councilCode } : {}),
    }
  );
  return res.data.data;
}

export async function fetchAdminRegistryRecords(params: {
  councilCode?: string;
  search?: string;
  page?: number;
  size?: number;
}): Promise<RegistryPage<RegistryRecordRow>> {
  const res = await axiosInstance.get<ApiSuccessResponse<RegistryPage<RegistryRecordRow>>>(
    '/admin/registry/records',
    { params }
  );
  return res.data.data;
}

export async function importAdminRegistryFile(
  councilCode: string,
  file: File
): Promise<RegistrySyncRunSummary> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await axiosInstance.post<ApiSuccessResponse<RegistrySyncRunSummary>>(
    `/admin/registry/councils/${encodeURIComponent(councilCode)}/import`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return res.data.data;
}

export async function triggerAdminCouncilSync(
  councilCode: string
): Promise<RegistrySyncRunSummary> {
  const res = await axiosInstance.post<ApiSuccessResponse<RegistrySyncRunSummary>>(
    `/admin/registry/councils/${encodeURIComponent(councilCode)}/sync`
  );
  return res.data.data;
}

export async function resolveMyMsvcNameMismatch(body: {
  action: DoctorNameResolutionAction;
  reason?: string;
}): Promise<DoctorRegistrationVerificationResult> {
  const res = await axiosInstance.post<ApiSuccessResponse<DoctorRegistrationVerificationResult>>(
    '/doctor/registration/name-resolution',
    body
  );
  return res.data.data;
}

export async function adminRecheckDoctorRegistration(
  uuid: string
): Promise<DoctorRegistrationVerificationResult> {
  const res = await axiosInstance.post<ApiSuccessResponse<DoctorRegistrationVerificationResult>>(
    `/admin/doctors/${uuid}/registration/recheck`
  );
  return res.data.data;
}

export async function adminDecideDoctorRegistration(
  uuid: string,
  body: {
    decision: AdminRegistrationDecision;
    reason: string;
    evidenceReference: string;
    registeredDisplayName?: string;
  }
): Promise<DoctorVerificationModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<DoctorVerificationModel>>(
    `/admin/doctors/${uuid}/registration/decision`,
    body
  );
  return res.data.data;
}

export const DOCTOR_STATUS_STEPS: DoctorStatus[] = [
  'REGISTERED',
  'DOCUMENTS_SUBMITTED',
  'UNDER_REVIEW',
  'VERIFIED',
  'PUBLISHED',
];

export function statusLabel(status: DoctorStatus | string | null | undefined): string {
  if (!status) return 'Unknown';
  return String(status)
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function isPracticeReady(status?: DoctorStatus | string | null): boolean {
  return status === 'VERIFIED' || status === 'PUBLISHED';
}

export function isChecklistItemApplicable(doctor: DoctorVerificationModel, key: ChecklistKey): boolean {
  switch (key) {
    case 'checkGovernmentId':
      return doctor.requiresGovernmentIdCheck;
    case 'checkClinicAddress':
    case 'checkGoogleMapsMatch':
    case 'checkClinicPhotos':
      return false;
    default:
      return true;
  }
}

export function allApplicableChecksPassed(doctor: DoctorVerificationModel): boolean {
  const keys: ChecklistKey[] = [
    'checkGovernmentId',
    'checkDegree',
    'checkRegistrationCertificate',
    'checkRegistrationNumber',
  ];
  return keys.every((key) => !isChecklistItemApplicable(doctor, key) || Boolean(doctor[key]));
}
