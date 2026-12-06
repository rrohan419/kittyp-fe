import axiosInstance from '@/config/axionInstance';
import { ApiSuccessResponse } from './cartService';
import { PaginationModel, emptyPage } from './adminService';

export interface ClinicModel {
  uuid: string;
  name: string;
  licenseNumber?: string;
  address?: string;
  phone?: string;
  email?: string;
  timezone?: string;
  operatingHours?: string;
  status?: string;
  /** True when this row is the doctor's personal (online) practice. */
  personal?: boolean;
  /** Phase 0 tenancy: parent Organization uuid */
  organizationUuid?: string | null;
  /** Explicit workflow classification, independent of doctor/staff affiliations. */
  practiceModel?: 'PERSONAL_PRACTICE' | 'ORGANIZATION' | null;
  /** Messaging dashboard entitlement for this practice model. */
  messagingAvailable?: boolean;
  /** Facility type: CLINIC | HOSPITAL | MOBILE_UNIT | HOME_VISIT | SATELLITE | INDEPENDENT */
  practiceType?: string | null;
  kittypPracticeId?: string | null;
  /** Clinic Meta WhatsApp credentials are set (token never returned). */
  whatsappConfigured?: boolean;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  profileImageUrl?: string | null;
  rejectionReason?: string | null;
}

export interface ClinicDoctorModel {
  doctorUuid: string;
  userUuid: string;
  name: string;
  email?: string;
  specialization?: string;
  role?: string;
  isActive?: boolean;
  status?: string;
  photoUrl?: string;
  rating?: number | null;
  reviewsCount?: number | null;
  ratingLabel?: string | null;
  joinedAt?: string | null;
  experienceYears?: number | null;
  registrationNumber?: string | null;
  clinicUuid?: string | null;
  canEditInventory?: boolean;
  clinicOwner?: boolean;
  canUseMessaging?: boolean;
}

export interface ClinicDoctorPatientModel {
  pet: ClinicPetListModel;
  owner: OwnerSummaryModel;
  appointmentCount: number;
  lastAppointment?: string;
}

export interface ClinicDoctorDetailModel {
  doctorUuid: string;
  userUuid: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  specialization?: string;
  registrationNumber?: string;
  licenseNumber?: string;
  bio?: string;
  photoUrl?: string;
  experienceYears?: number;
  role?: string;
  isActive?: boolean;
  joinedAt?: string;
  status?: string;
  degreeCertificateUrl?: string;
  registrationCertificateUrl?: string;
  governmentIdUrl?: string;
  licenseDocumentUrl?: string;
  clinicPhotosUrls?: string;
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
  rating?: number | null;
  reviewsCount?: number | null;
  ratingLabel?: string | null;
  patients: ClinicDoctorPatientModel[];
}

export interface ClinicPatientModel {
  petUuid: string;
  petName: string;
  ownerName: string;
  ownerEmail?: string;
  lastVisit?: string;
  ownerUuid?: string;
  ownerPhone?: string;
  ownerAddress?: string;
  species?: string;
  breed?: string;
}

export interface OwnerSummaryModel {
  ownerUuid: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  linked?: boolean;
  linkedUserUuid?: string;
  /** Invoice-specific destination; preferred over the display phone when present. */
  whatsappNumber?: string;
}

export interface PatientPetModel {
  petUuid: string;
  petName: string;
  species?: string;
  breed?: string;
  lastVisit?: string;
  atThisClinic?: boolean;
  globalPetId?: string;
  microchipNumber?: string;
}

export interface ClinicOwnerPetModel {
  petUuid: string;
  globalPetId?: string;
  name: string;
  species?: string;
  breed?: string;
  gender?: string;
  dateOfBirth?: string;
  weight?: string;
  microchipNumber?: string;
  photoUrl?: string;
  patientNumber?: string;
  lastVisit?: string;
  /** False when the pet is on the KittyP account but not enrolled at this clinic yet. */
  clinicPatient?: boolean;
}

export interface ClinicOwnerModel {
  ownerUuid: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  alternatePhone?: string;
  phoneCountryCode?: string;
  whatsappCountryCode?: string;
  whatsappNumber?: string;
  address?: string;
  notes?: string;
  linked: boolean;
  linkedUserUuid?: string;
  petCount: number;
  lastVisit?: string;
  pets: ClinicOwnerPetModel[];
}

export interface PlatformUserSearchModel {
  userUuid: string;
  name: string;
  email?: string;
  phone?: string;
  clinicOwnerUuid?: string;
  alreadyClient: boolean;
  pets?: ClinicOwnerPetModel[];
}

export interface OwnerEmailLookupModel {
  found: boolean;
  source?: 'CLINIC' | 'PLATFORM' | 'BOTH' | string;
  owner?: ClinicOwnerModel | null;
  platformUser?: PlatformUserSearchModel | null;
}

export interface ClinicOwnerProfileModel {
  owner: ClinicOwnerModel;
  billingStatus: string;
  invoiceCount: number;
}

export interface ClinicPetListModel {
  petUuid: string;
  globalPetId?: string;
  name: string;
  species?: string;
  breed?: string;
  gender?: string;
  dateOfBirth?: string;
  weight?: string;
  microchipNumber?: string;
  photoUrl?: string;
  patientNumber?: string;
  ownerUuid: string;
  ownerName: string;
  ownerPhone?: string;
  ownerEmail?: string;
  linked: boolean;
  lastVisit?: string;
}

export interface InvoiceSummaryModel {
  uuid: string;
  status?: string;
  amount?: string;
  currency?: string;
  petUuid?: string;
  createdAt?: string;
  invoiceNumber?: string;
  paymentStatus?: string;
  paymentMode?: string;
  paidAmount?: string;
  balance?: string;
  reason?: string;
  diagnosis?: string;
  doctorName?: string;
  consultationDate?: string;
  visitUuid?: string;
}

export interface ClinicalRecordModel {
  uuid: string;
  title?: string;
  description?: string;
  date?: string;
  visitUuid?: string;
  attachments?: string[];
}

export interface ClinicPetMedicalProfileModel {
  pet: ClinicPetListModel;
  owner: OwnerSummaryModel;
  timeline: HealthEventModel[];
  appointments: ClinicBookingModel[];
  vaccinations: VaccineScheduleModel[];
  prescriptions: string[];
  labReports: ClinicalRecordModel[];
  surgeries: ClinicalRecordModel[];
  invoices: InvoiceSummaryModel[];
}

export interface ClinicBookingModel {
  uuid: string;
  petUuid: string;
  petName: string;
  species?: string;
  ownerName: string;
  doctorUuid?: string;
  doctorName?: string | null;
  doctorSpecialization?: string | null;
  doctorPhotoUrl?: string | null;
  slotStart: string;
  slotEnd?: string;
  timezone?: string;
  status: string;
  urgency?: VisitUrgency;
  mode?: string;
  notes?: string;
  clinicUuid?: string;
  clinicName?: string;
  videoJoinUrl?: string | null;
}

export interface RetentionAlertModel {
  id: string;
  petUuid: string;
  petName: string;
  ownerName: string;
  type: string;
  message: string;
  dueInDays: number;
  status: string;
}

export interface HealthEventModel {
  uuid: string;
  type: string;
  title: string;
  description?: string;
  date: string;
  isPast?: boolean;
  status?: string;
  attachments?: string[];
  visitUuid?: string;
}

export interface VaccineScheduleModel {
  id: number;
  vaccineMasterId: number;
  vaccineName: string;
  dueDate: string;
  completed?: boolean;
  completedDate?: string;
  certificateUrl?: string;
  clinicUuid?: string | null;
  clinicName?: string | null;
}

export interface VaccineCatalogModel {
  id: number;
  name: string;
  species?: string;
  description?: string;
}

export interface PatientDetailModel {
  patient: ClinicPatientModel;
  owner?: OwnerSummaryModel;
  pets?: PatientPetModel[];
  healthEvents: HealthEventModel[];
  vaccineSchedule: VaccineScheduleModel[];
}

export interface ClinicStatsModel {
  diagnosedPetCount: number;
  patientCount: number;
  clinicRating?: number | null;
  clinicReviewsCount?: number | null;
  clinicRatingLabel?: string | null;
}

export interface ClinicReportSeriesPoint {
  label: string;
  value: number;
}

export interface ClinicReportServiceBreakdown {
  name: string;
  count: number;
  percentage: number;
}

export interface ClinicReportDoctorPerformance {
  doctorUuid: string;
  name: string;
  specialization?: string;
  visits: number;
  rating?: number | null;
}

export interface ClinicReportsModel {
  periodLabel: string;
  totalRevenue: number;
  totalVisits: number;
  newPatients: number;
  growthPercentage?: number | null;
  revenueSeries: ClinicReportSeriesPoint[];
  serviceBreakdown: ClinicReportServiceBreakdown[];
  doctorPerformance: ClinicReportDoctorPerformance[];
}

export type ClinicInventoryCategory = 'MEDICATION' | 'SUPPLY' | 'EQUIPMENT' | 'FOOD' | string;

export interface ClinicInventoryItem {
  uuid: string;
  name: string;
  category: ClinicInventoryCategory;
  quantity: number;
  availableQuantity?: number;
  unit: string;
  reorderLevel: number;
  unitPrice: number;
  active: boolean;
  reserved?: number;
  eligibleQuantity?: number;
  expiredQuantity?: number;
  unreviewedQuantity?: number;
  expiringSoonQuantity?: number;
  nextExpiryDate?: string | null;
  expiringSoon?: boolean;
  expiryWarningDays?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClinicInventoryBatch {
  uuid: string;
  batchNumber?: string | null;
  expiryDate?: string | null;
  nonExpiring: boolean;
  quantityReceived: number;
  quantityOnHand: number;
  availableQuantity: number;
  reserved: number;
  unitCost: number;
  receivedAt?: string;
  status?: 'EXPIRED' | 'EXPIRING_SOON' | 'ELIGIBLE' | 'UNREVIEWED' | string;
  reviewRequired?: boolean;
  daysToExpiry?: number | null;
}

export interface ClinicInventoryBatchRequest {
  batchNumber?: string;
  expiryDate?: string;
  nonExpiring: boolean;
  quantity: number;
  unitCost?: number;
  note?: string;
}

export interface ClinicInventoryBatchReviewRequest {
  batchNumber?: string;
  expiryDate?: string;
  nonExpiring: boolean;
  unitCost?: number;
  note?: string;
}

export interface ClinicInventoryRequest {
  name: string;
  category: ClinicInventoryCategory;
  quantity: number;
  unit: string;
  reorderLevel: number;
  unitPrice: number;
  active?: boolean;
}

export interface ClinicEmailActivity {
  id: number;
  recipientEmail: string;
  emailType: string;
  status: 'RESERVED' | 'ACCEPTED' | 'FAILED' | 'BLOCKED';
  failureCode?: string | null;
  createdAt: string;
}

export interface ClinicEmailUsage {
  monthlyAllowance: number;
  sentThisMonth: number;
  reservedThisMonth: number;
  availableCredits: number;
  periodStart: string;
  nextResetDate: string;
  activities: ClinicEmailActivity[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
}

export async function fetchClinicEmailUsage(
  clinicUuid: string,
  pageNumber = 0,
  pageSize = 20
): Promise<ClinicEmailUsage> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicEmailUsage>>(
    `/clinic/${clinicUuid}/email-usage`,
    { params: { pageNumber, pageSize } }
  );
  return res.data.data;
}

export async function fetchClinicReports(
  clinicUuid: string,
  months = 6
): Promise<ClinicReportsModel> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicReportsModel>>(
    `/clinic/${clinicUuid}/reports`,
    { params: { months } }
  );
  return res.data.data;
}

export async function fetchClinicInventory(
  clinicUuid: string,
  params: { pageNumber?: number; pageSize?: number; category?: string; search?: string } = {}
): Promise<PaginationModel<ClinicInventoryItem>> {
  const res = await axiosInstance.get<ApiSuccessResponse<PaginationModel<ClinicInventoryItem>>>(
    `/clinic/${clinicUuid}/inventory`,
    { params }
  );
  return res.data.data ?? emptyPage(params.pageSize ?? 10);
}

export async function fetchClinicInventoryOptions(
  clinicUuid: string,
  category: string
): Promise<ClinicInventoryItem[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicInventoryItem[]>>(
    `/clinic/${clinicUuid}/inventory/options`,
    { params: { category } }
  );
  return res.data.data ?? [];
}

export async function fetchClinicInventoryBatches(
  clinicUuid: string,
  itemUuid: string
): Promise<ClinicInventoryBatch[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicInventoryBatch[]>>(
    `/clinic/${clinicUuid}/inventory/${itemUuid}/batches`
  );
  return res.data.data ?? [];
}

export async function receiveClinicInventoryBatch(
  clinicUuid: string,
  itemUuid: string,
  payload: ClinicInventoryBatchRequest
): Promise<ClinicInventoryBatch> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicInventoryBatch>>(
    `/clinic/${clinicUuid}/inventory/${itemUuid}/batches`,
    payload
  );
  return res.data.data;
}

export async function reviewClinicInventoryBatch(
  clinicUuid: string,
  itemUuid: string,
  batchUuid: string,
  payload: ClinicInventoryBatchReviewRequest
): Promise<ClinicInventoryBatch> {
  const res = await axiosInstance.patch<ApiSuccessResponse<ClinicInventoryBatch>>(
    `/clinic/${clinicUuid}/inventory/${itemUuid}/batches/${batchUuid}`,
    payload
  );
  return res.data.data;
}

export type InventoryMovementAction = 'OPENING' | 'ADJUST' | 'CONSUME' | 'RESERVE' | 'RELEASE' | 'RECEIVE' | 'REVIEW';

export interface ClinicInventoryMovement {
  uuid: string;
  itemUuid: string;
  itemName: string;
  action: InventoryMovementAction;
  quantityDelta: number;
  quantityAfter: number;
  note?: string | null;
  source: 'MANUAL' | 'INVOICE';
  invoiceUuid?: string | null;
  invoiceNumber?: string | null;
  actorName?: string | null;
  createdAt?: string;
  batchUuid?: string | null;
  batchNumber?: string | null;
}

export async function fetchClinicInventoryMovements(
  clinicUuid: string,
  params: { pageNumber?: number; pageSize?: number } = {}
): Promise<PaginationModel<ClinicInventoryMovement>> {
  const res = await axiosInstance.get<ApiSuccessResponse<PaginationModel<ClinicInventoryMovement>>>(
    `/clinic/${clinicUuid}/inventory/movements`,
    { params }
  );
  return res.data.data ?? emptyPage(params.pageSize ?? 10);
}

export async function createClinicInventoryItem(
  clinicUuid: string,
  payload: ClinicInventoryRequest
): Promise<ClinicInventoryItem> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicInventoryItem>>(
    `/clinic/${clinicUuid}/inventory`,
    payload
  );
  return res.data.data;
}

export async function updateClinicInventoryItem(
  clinicUuid: string,
  itemUuid: string,
  payload: ClinicInventoryRequest
): Promise<ClinicInventoryItem> {
  const res = await axiosInstance.patch<ApiSuccessResponse<ClinicInventoryItem>>(
    `/clinic/${clinicUuid}/inventory/${itemUuid}`,
    payload
  );
  return res.data.data;
}

export async function adjustClinicInventoryStock(
  clinicUuid: string,
  itemUuid: string,
  payload: { direction: 'ADD' | 'REMOVE'; quantity: number; note?: string; batchUuid?: string }
): Promise<ClinicInventoryItem> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicInventoryItem>>(
    `/clinic/${clinicUuid}/inventory/${itemUuid}/stock`,
    payload
  );
  return res.data.data;
}

export async function deleteClinicInventoryItem(clinicUuid: string, itemUuid: string): Promise<void> {
  await axiosInstance.delete(`/clinic/${clinicUuid}/inventory/${itemUuid}`);
}

export interface ClinicCreateRequest {
  name: string;
  licenseNumber?: string;
  address?: string;
  phone?: string;
  email?: string;
  timezone?: string;
  operatingHours?: string;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  googlePlaceId?: string | null;
  updateLocation?: boolean;
  profileImageUrl?: string;
}

export async function updateClinic(clinicUuid: string, body: ClinicCreateRequest): Promise<ClinicModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<ClinicModel>>(`/clinic/${clinicUuid}`, body);
  return res.data.data;
}

export async function sendClinicContactOtp(
  clinicUuid: string,
  body: { channel: 'EMAIL' | 'WHATSAPP'; email?: string; phone?: string }
): Promise<void> {
  await axiosInstance.post(`/clinic/${clinicUuid}/contact/otp/send`, body);
}

export async function verifyClinicContactOtp(
  clinicUuid: string,
  body: {
    channel: 'EMAIL' | 'WHATSAPP' | 'PHONE';
    email?: string;
    phone?: string;
    code?: string;
    accessToken?: string;
  }
): Promise<void> {
  await axiosInstance.post(`/clinic/${clinicUuid}/contact/otp/verify`, body);
}

export async function fetchMyClinics(): Promise<ClinicModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicModel[]>>('/clinic/mine');
  return res.data.data ?? [];
}

export async function fetchAdminClinics(): Promise<ClinicModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicModel[]>>('/admin/clinics');
  return res.data.data ?? [];
}

export async function fetchAdminClinic(uuid: string): Promise<ClinicModel> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicModel>>(`/admin/clinics/${uuid}`);
  return res.data.data;
}

export async function updateAdminClinicStatus(
  uuid: string,
  status: 'VERIFIED' | 'REJECTED',
  rejectionReason?: string
): Promise<ClinicModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<ClinicModel>>(`/admin/clinics/${uuid}/status`, {
    status,
    rejectionReason,
  });
  return res.data.data;
}

export async function reapplyClinicForVerification(clinicUuid: string): Promise<ClinicModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicModel>>(`/clinic/${clinicUuid}/reapply`);
  return res.data.data;
}

export const CLINIC_NOT_ACTIVATED_MESSAGE =
  'This clinic must be verified by admin before appointments, bookings, or adding doctors.';

export function isClinicActivated(status?: string | null, personal?: boolean): boolean {
  if (status === 'SHUTDOWN' || status === 'REJECTED') return false;
  if (status === 'NOT_REQUIRED') return true;
  if (personal) return true;
  return status === 'VERIFIED';
}

export async function fetchUserClinics(): Promise<ClinicModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicModel[]>>('/user/clinics');
  return res.data.data ?? [];
}

export async function switchClinic(clinicUuid: string): Promise<ClinicModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicModel>>('/user/switch-clinic', {
    clinicUuid,
  });
  return res.data.data;
}

export async function createClinic(payload: ClinicCreateRequest): Promise<ClinicModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicModel>>('/clinic', payload);
  return res.data.data;
}

export async function shutdownClinic(clinicUuid: string): Promise<ClinicModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicModel>>(`/clinic/${clinicUuid}/shutdown`);
  return res.data.data;
}

export async function reopenClinic(clinicUuid: string): Promise<ClinicModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicModel>>(`/clinic/${clinicUuid}/reopen`);
  return res.data.data;
}

export async function fetchClinicStats(clinicUuid: string): Promise<ClinicStatsModel> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicStatsModel>>(`/clinic/${clinicUuid}/stats`);
  return res.data.data;
}

export async function fetchClinic(uuid: string): Promise<ClinicModel> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicModel>>(`/clinic/${uuid}`);
  return res.data.data;
}

export async function fetchClinicDoctors(clinicUuid: string): Promise<ClinicDoctorModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicDoctorModel[]>>(`/clinic/${clinicUuid}/doctors`);
  return res.data.data ?? [];
}

export async function fetchClinicDoctorDetail(
  clinicUuid: string,
  doctorUuid: string
): Promise<ClinicDoctorDetailModel> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicDoctorDetailModel>>(
    `/clinic/${clinicUuid}/doctors/${doctorUuid}`
  );
  return res.data.data;
}

export interface DoctorInviteModel {
  uuid: string;
  email: string;
  doctorName: string;
  status: string;
  expiresAt: string;
  clinicUuid: string;
  clinicName: string;
  /** Present only on GET /clinic/my-doctor-invites (doctor inbox). */
  token?: string | null;
  createdAt?: string | null;
  lastRemindedAt?: string | null;
  canRemind?: boolean | null;
}

export interface DoctorInvitePreview {
  clinicName: string;
  doctorName: string;
  email: string;
  expired: boolean;
  accepted: boolean;
  status: string;
  clinicUuid?: string;
}

export async function inviteDoctor(
  clinicUuid: string,
  payload: { name?: string; email?: string; doctorUuid?: string }
): Promise<DoctorInviteModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<DoctorInviteModel>>(
    `/clinic/${clinicUuid}/doctors/invite`,
    payload
  );
  return res.data.data;
}

export async function lookupDoctorByUuid(doctorUuid: string): Promise<{
  doctorUuid: string;
  name: string;
  email: string;
}> {
  const res = await axiosInstance.get<
    ApiSuccessResponse<{ doctorUuid: string; name: string; email: string }>
  >(`/clinic/doctors/lookup`, { params: { uuid: doctorUuid } });
  return res.data.data;
}

export async function fetchDoctorInvites(clinicUuid: string): Promise<DoctorInviteModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<DoctorInviteModel[]>>(
    `/clinic/${clinicUuid}/doctors/invites`
  );
  return res.data.data ?? [];
}

/** Pending clinic invites for the signed-in doctor (includes accept token). */
export async function fetchMyPendingInvites(): Promise<DoctorInviteModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<DoctorInviteModel[]>>('/clinic/my-doctor-invites');
  return res.data.data ?? [];
}

export async function revokeDoctorInvite(clinicUuid: string, inviteUuid: string): Promise<void> {
  await axiosInstance.post(`/clinic/${clinicUuid}/doctors/invites/${inviteUuid}/revoke`);
}

export async function remindDoctorInvite(
  clinicUuid: string,
  inviteUuid: string
): Promise<DoctorInviteModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<DoctorInviteModel>>(
    `/clinic/${clinicUuid}/doctors/invites/${inviteUuid}/remind`
  );
  return res.data.data;
}

export async function fetchInviteByToken(token: string): Promise<DoctorInvitePreview> {
  const res = await axiosInstance.get<ApiSuccessResponse<DoctorInvitePreview>>(`/clinic/invites/${token}`);
  return res.data.data;
}

export async function acceptInvite(token: string): Promise<ClinicDoctorModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicDoctorModel>>(`/clinic/invites/${token}/accept`);
  return res.data.data;
}

export async function rejectInvite(token: string): Promise<void> {
  await axiosInstance.post(`/clinic/invites/${token}/reject`);
}

export interface StaffInviteModel {
  uuid: string;
  email: string;
  staffName: string;
  status: string;
  expiresAt: string;
  clinicUuid: string;
  clinicName: string;
  token?: string | null;
  createdAt?: string | null;
}

export interface StaffInvitePreview {
  clinicName: string;
  staffName: string;
  email: string;
  expired: boolean;
  accepted: boolean;
  status: string;
}

export interface StaffMemberModel {
  userUuid: string;
  email: string;
  name: string;
  role?: string;
  joinedAt?: string | null;
  enabled: boolean;
  canEditInventory?: boolean;
  canUseMessaging?: boolean;
}

export async function inviteStaff(
  clinicUuid: string,
  payload: { name: string; email: string }
): Promise<StaffInviteModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<StaffInviteModel>>(
    `/clinic/${clinicUuid}/staff/invite`,
    payload
  );
  return res.data.data;
}

export async function updateStaffInventoryAccess(
  clinicUuid: string,
  userUuid: string,
  canEditInventory: boolean
): Promise<StaffMemberModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<StaffMemberModel>>(
    `/clinic/${clinicUuid}/staff/${userUuid}/inventory`,
    { canEditInventory }
  );
  return res.data.data;
}

export async function updateDoctorInventoryAccess(
  clinicUuid: string,
  doctorUuid: string,
  canEditInventory: boolean
): Promise<ClinicDoctorModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<ClinicDoctorModel>>(
    `/clinic/${clinicUuid}/doctors/${doctorUuid}/inventory`,
    { canEditInventory }
  );
  return res.data.data;
}

export async function updateStaffMessagingAccess(
  clinicUuid: string,
  userUuid: string,
  canUseMessaging: boolean
): Promise<StaffMemberModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<StaffMemberModel>>(
    `/clinic/${clinicUuid}/staff/${userUuid}/messaging`,
    { canUseMessaging }
  );
  return res.data.data;
}

export async function updateDoctorMessagingAccess(
  clinicUuid: string,
  doctorUuid: string,
  canUseMessaging: boolean
): Promise<ClinicDoctorModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<ClinicDoctorModel>>(
    `/clinic/${clinicUuid}/doctors/${doctorUuid}/messaging`,
    { canUseMessaging }
  );
  return res.data.data;
}

export async function fetchClinicInventoryEditAccess(
  clinicUuid: string
): Promise<{ canEditInventory: boolean }> {
  const res = await axiosInstance.get<ApiSuccessResponse<{ canEditInventory: boolean }>>(
    `/clinic/${clinicUuid}/inventory/edit-access`
  );
  return res.data.data;
}

export async function fetchClinicStaff(clinicUuid: string): Promise<StaffMemberModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<StaffMemberModel[]>>(
    `/clinic/${clinicUuid}/staff`
  );
  return res.data.data ?? [];
}

export async function fetchStaffInvites(clinicUuid: string): Promise<StaffInviteModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<StaffInviteModel[]>>(
    `/clinic/${clinicUuid}/staff/invites`
  );
  return res.data.data ?? [];
}

export async function revokeStaffInvite(clinicUuid: string, inviteUuid: string): Promise<void> {
  await axiosInstance.post(`/clinic/${clinicUuid}/staff/invites/${inviteUuid}/revoke`);
}

export async function disableClinicStaff(clinicUuid: string, userUuid: string): Promise<void> {
  await axiosInstance.post(`/clinic/${clinicUuid}/staff/${userUuid}/disable`);
}

export async function fetchStaffInviteByToken(token: string): Promise<StaffInvitePreview> {
  const res = await axiosInstance.get<ApiSuccessResponse<StaffInvitePreview>>(
    `/clinic/staff-invite/${token}`
  );
  return res.data.data;
}

export async function completeStaffInvite(
  token: string,
  payload: { firstName: string; lastName?: string; password: string }
): Promise<StaffMemberModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<StaffMemberModel>>(
    `/clinic/staff-invite/${token}/complete`,
    payload
  );
  return res.data.data;
}

export async function fetchClinicPatients(clinicUuid: string): Promise<ClinicPatientModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicPatientModel[]>>(`/clinic/${clinicUuid}/patients`);
  return res.data.data ?? [];
}

export interface AddPatientRequest {
  ownerFirstName: string;
  ownerLastName?: string;
  ownerEmail: string;
  ownerPhone?: string;
  ownerAddress?: string;
  petName: string;
  petType?: string;
  petBreed?: string;
  petGender?: string;
  petDateOfBirth?: string;
  petPhotoUrl?: string;
}

export async function addClinicPatient(
  clinicUuid: string,
  payload: AddPatientRequest
): Promise<PatientDetailModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<PatientDetailModel>>(
    `/clinic/${clinicUuid}/patients`,
    payload
  );
  return res.data.data;
}

export async function fetchClinicPatientDetail(
  clinicUuid: string,
  petUuid: string
): Promise<PatientDetailModel> {
  const res = await axiosInstance.get<ApiSuccessResponse<PatientDetailModel>>(
    `/clinic/${clinicUuid}/patients/${petUuid}`
  );
  return res.data.data;
}

export async function fetchClinicOwners(
  clinicUuid: string,
  q?: string,
  opts?: { by?: 'emailOrId' | 'appointment' | 'appointmentLocal'; pageNumber?: number; pageSize?: number }
): Promise<PaginationModel<ClinicOwnerModel>> {
  const res = await axiosInstance.get<ApiSuccessResponse<PaginationModel<ClinicOwnerModel>>>(
    `/clinic/${clinicUuid}/owners`,
    {
      params: {
        ...(q ? { q } : {}),
        ...(opts?.by ? { by: opts.by } : {}),
        pageNumber: opts?.pageNumber ?? 1,
        pageSize: opts?.pageSize ?? 20,
      },
    }
  );
  return res.data.data ?? emptyPage<ClinicOwnerModel>(opts?.pageSize ?? 20);
}

export async function searchPlatformUsers(
  clinicUuid: string,
  q: string,
  opts?: { by?: 'emailOrId' | 'appointment' }
): Promise<PlatformUserSearchModel[]> {
  const query = q.trim();
  if (query.length < 3) return [];
  const res = await axiosInstance.get<ApiSuccessResponse<PlatformUserSearchModel[]>>(
    `/clinic/${clinicUuid}/users/search`,
    {
      params: { q: query, ...(opts?.by ? { by: opts.by } : {}) },
      headers: { 'Cache-Control': 'no-cache' },
    }
  );
  return res.data.data ?? [];
}

export async function ensureClinicOwnerFromUser(
  clinicUuid: string,
  userUuid: string
): Promise<ClinicOwnerModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicOwnerModel>>(
    `/clinic/${clinicUuid}/owners/from-user`,
    { userUuid }
  );
  return res.data.data;
}

export async function sendClientAttachOtp(clinicUuid: string, userUuid: string): Promise<void> {
  await axiosInstance.post(`/clinic/${clinicUuid}/owners/attach-consent/send`, { userUuid });
}

export async function verifyClientAttachOtp(
  clinicUuid: string,
  userUuid: string,
  code: string
): Promise<void> {
  await axiosInstance.post(`/clinic/${clinicUuid}/owners/attach-consent/verify`, { userUuid, code });
}

export async function lookupOwnerByEmail(
  clinicUuid: string,
  ownerEmail: string
): Promise<OwnerEmailLookupModel> {
  const res = await axiosInstance.get<ApiSuccessResponse<OwnerEmailLookupModel>>(
    `/clinic/${clinicUuid}/owners/lookup`,
    { params: { q: ownerEmail.trim() } }
  );
  return res.data.data;
}

export async function admitOwnerPets(
  clinicUuid: string,
  ownerUuid: string,
  petUuids: string[]
): Promise<ClinicOwnerModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicOwnerModel>>(
    `/clinic/${clinicUuid}/owners/${ownerUuid}/pets/admit`,
    { petUuids }
  );
  return res.data.data;
}

export async function admitClinicPet(
  clinicUuid: string,
  petUuid: string
): Promise<ClinicPetListModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicPetListModel>>(
    `/clinic/${clinicUuid}/pets/${encodeURIComponent(petUuid)}/admit`
  );
  return res.data.data;
}

export async function sendPetConsentOtp(
  clinicUuid: string,
  ownerUuid: string,
  petName: string
): Promise<void> {
  await axiosInstance.post(`/clinic/${clinicUuid}/owners/${ownerUuid}/pets/consent/send`, {
    petName,
  });
}

export async function verifyPetConsentOtp(
  clinicUuid: string,
  ownerUuid: string,
  petName: string,
  code: string
): Promise<void> {
  await axiosInstance.post(`/clinic/${clinicUuid}/owners/${ownerUuid}/pets/consent/verify`, {
    petName,
    code,
  });
}

export async function createClinicOwner(
  clinicUuid: string,
  payload: {
    firstName: string;
    lastName?: string;
    email: string;
    phone: string;
    whatsappCountryCode?: string;
    whatsappNumber?: string;
    alternatePhone?: string;
    address?: string;
    notes?: string;
  }
): Promise<ClinicOwnerModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicOwnerModel>>(
    `/clinic/${clinicUuid}/owners`,
    payload
  );
  return res.data.data;
}

export async function fetchClinicOwnerProfile(
  clinicUuid: string,
  ownerUuid: string
): Promise<ClinicOwnerProfileModel> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicOwnerProfileModel>>(
    `/clinic/${clinicUuid}/owners/${ownerUuid}`
  );
  return res.data.data;
}

export async function updateClinicOwner(
  clinicUuid: string,
  ownerUuid: string,
  payload: {
    firstName: string;
    lastName?: string;
    email: string;
    phone?: string;
    whatsappCountryCode?: string;
    whatsappNumber?: string;
    alternatePhone?: string;
    address?: string;
    notes?: string;
  }
): Promise<ClinicOwnerModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<ClinicOwnerModel>>(
    `/clinic/${clinicUuid}/owners/${ownerUuid}`,
    payload
  );
  return res.data.data;
}

export async function addPetToClinicOwner(
  clinicUuid: string,
  ownerUuid: string,
  payload: {
    name: string;
    species?: string;
    breed?: string;
    gender?: string;
    dateOfBirth?: string;
    weight?: string;
    microchipNumber?: string;
    photoUrl?: string;
    patientNumber?: string;
  }
): Promise<ClinicPetListModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicPetListModel>>(
    `/clinic/${clinicUuid}/owners/${ownerUuid}/pets`,
    payload
  );
  return res.data.data;
}

export async function fetchClinicPets(
  clinicUuid: string,
  q?: string,
  opts?: { by?: 'emailOrId' | 'appointment' | 'appointmentLocal'; pageNumber?: number; pageSize?: number }
): Promise<PaginationModel<ClinicPetListModel>> {
  const res = await axiosInstance.get<ApiSuccessResponse<PaginationModel<ClinicPetListModel>>>(
    `/clinic/${clinicUuid}/pets`,
    {
      params: {
        ...(q ? { q } : {}),
        ...(opts?.by ? { by: opts.by } : {}),
        pageNumber: opts?.pageNumber ?? 1,
        pageSize: opts?.pageSize ?? 20,
      },
    }
  );
  return res.data.data ?? emptyPage<ClinicPetListModel>(opts?.pageSize ?? 20);
}

export async function fetchClinicPetMedicalProfile(
  clinicUuid: string,
  petUuid: string
): Promise<ClinicPetMedicalProfileModel> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicPetMedicalProfileModel>>(
    `/clinic/${clinicUuid}/pets/${petUuid}`
  );
  return res.data.data;
}

export async function updateClinicPet(
  clinicUuid: string,
  petUuid: string,
  payload: {
    name: string;
    species?: string;
    breed?: string;
    gender?: string;
    dateOfBirth?: string;
    weight?: string;
    microchipNumber?: string;
    photoUrl?: string;
  }
): Promise<ClinicPetListModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<ClinicPetListModel>>(
    `/clinic/${clinicUuid}/pets/${petUuid}`,
    payload
  );
  return res.data.data;
}

export async function fetchClinicBookings(clinicUuid: string, page = 0, size = 20) {
  const res = await axiosInstance.get<ApiSuccessResponse<{ models: ClinicBookingModel[]; totalElements: number }>>(
    `/clinic/${clinicUuid}/bookings`,
    { params: { page, size } }
  );
  return res.data.data;
}

export type VisitStatus =
  | 'WAITLIST'
  | 'CHECKED_IN'
  | 'IN_PROGRESS'
  | 'CHECKING_OUT'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type VisitUrgency = 'ROUTINE' | 'URGENT';

export interface VisitChartModel {
  examinationNotes?: string;
  assessment?: string;
  plan?: string;
  nextVisitNotes?: string;
  vitals?: Record<string, unknown> | null;
  internalNotes?: string | null;
}

export interface VisitPrescriptionPhotoModel {
  uuid: string;
  pageNumber: number;
  originalFileName?: string;
  contentType: string;
  storedSizeBytes: number;
  width?: number;
  height?: number;
  url: string;
  createdAt?: string;
}

export interface ClinicVisitModel {
  uuid: string;
  clinicUuid: string;
  clinicName?: string;
  petUuid: string;
  petName: string;
  species?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  doctorUuid?: string | null;
  doctorName?: string | null;
  doctorSpecialization?: string | null;
  doctorExperienceYears?: number | null;
  source: string;
  channel: string;
  status: VisitStatus;
  urgency: VisitUrgency;
  reasonForVisit?: string;
  checkedInAt?: string;
  startedAt?: string;
  completedAt?: string;
  checkingOutAt?: string;
  createdAt?: string;
  chart?: VisitChartModel;
  invoiceUuid?: string;
  healthEventUuid?: string;
  parentRating?: number | null;
  bookingUuid?: string | null;
  prescriptionPhotos?: VisitPrescriptionPhotoModel[];
}

export async function fetchClinicVisits(
  clinicUuid: string,
  params?: { date?: string; from?: string; to?: string; status?: VisitStatus; doctorUuid?: string }
): Promise<ClinicVisitModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicVisitModel[]>>(
    `/clinic/${clinicUuid}/visits`,
    { params }
  );
  return res.data.data ?? [];
}

export async function fetchDoctorBusySlots(
  clinicUuid: string,
  doctorUuid: string,
  range: { from: string; to: string }
): Promise<ClinicBookingModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicBookingModel[]>>(
    `/clinic/${clinicUuid}/doctors/${doctorUuid}/busy`,
    { params: { from: range.from, to: range.to } }
  );
  return res.data.data ?? [];
}

export async function createWalkInVisit(
  clinicUuid: string,
  payload: {
    petUuid?: string;
    owner?: {
      firstName: string;
      lastName?: string;
      email: string;
      phone: string;
      address?: string;
    };
    newPet?: { name: string; species?: string; breed?: string; gender?: string; dateOfBirth?: string };
    reasonForVisit?: string;
    urgency?: VisitUrgency;
    doctorUuid?: string;
  }
): Promise<ClinicVisitModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicVisitModel>>(
    `/clinic/${clinicUuid}/visits/walk-in`,
    payload
  );
  return res.data.data;
}

export async function createClinicBooking(
  clinicUuid: string,
  payload: {
    petUuid?: string;
    owner?: {
      firstName: string;
      lastName?: string;
      email: string;
      phone: string;
      address?: string;
    };
    newPet?: { name: string; species?: string; breed?: string; gender?: string };
    doctorUuid?: string;
    slotStart: string;
    slotEnd?: string;
    durationMinutes?: number;
    notes?: string;
    mode?: 'IN_PERSON' | 'VIDEO';
    urgency?: VisitUrgency;
  }
): Promise<ClinicBookingModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<ClinicBookingModel>>(
    `/clinic/${clinicUuid}/bookings`,
    payload
  );
  return res.data.data;
}

export async function patchClinicBooking(
  clinicUuid: string,
  bookingUuid: string,
  payload: {
    doctorUuid?: string;
    slotStart?: string;
    notes?: string;
    status?: 'CANCELLED' | 'NO_SHOW';
    mode?: 'IN_PERSON' | 'VIDEO';
  }
): Promise<ClinicBookingModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<ClinicBookingModel>>(
    `/clinic/${clinicUuid}/bookings/${bookingUuid}`,
    payload
  );
  return res.data.data;
}

export async function patchClinicVisit(
  clinicUuid: string,
  visitUuid: string,
  payload: {
    status?: VisitStatus;
    doctorUuid?: string | null;
    urgency?: VisitUrgency;
    reasonForVisit?: string;
  }
): Promise<ClinicVisitModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<ClinicVisitModel>>(
    `/clinic/${clinicUuid}/visits/${visitUuid}`,
    payload
  );
  return res.data.data;
}

export async function fetchClinicPetVisits(
  clinicUuid: string,
  petUuid: string
): Promise<ClinicVisitModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<ClinicVisitModel[]>>(
    `/clinic/${clinicUuid}/patients/${petUuid}/visits`
  );
  return res.data.data ?? [];
}

export async function fetchRetentionAlerts(
  clinicUuid: string,
  params: { pageNumber?: number; pageSize?: number; status?: string; type?: string } = {}
): Promise<PaginationModel<RetentionAlertModel>> {
  const res = await axiosInstance.get<ApiSuccessResponse<PaginationModel<RetentionAlertModel>>>(
    `/clinic/${clinicUuid}/retention-alerts`,
    { params }
  );
  return res.data.data ?? emptyPage(params.pageSize ?? 10);
}

export async function notifyRetentionAlert(clinicUuid: string, alertId: string): Promise<void> {
  await axiosInstance.post(`/clinic/${clinicUuid}/retention-alerts/${alertId}/notify`);
}

export async function createClinicClinicalRecord(
  clinicUuid: string,
  petUuid: string,
  payload: {
    type: 'LAB_REPORT' | 'SURGERY';
    title?: string;
    description?: string;
    date: string;
    visitUuid?: string;
    attachments?: string[];
  }
): Promise<HealthEventModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<HealthEventModel>>(
    `/clinic/${clinicUuid}/pets/${petUuid}/records`,
    payload
  );
  return res.data.data;
}

export async function fetchVaccineCatalog(
  clinicUuid: string,
  species?: string
): Promise<VaccineCatalogModel[]> {
  const res = await axiosInstance.get<ApiSuccessResponse<VaccineCatalogModel[]>>(
    `/clinic/${clinicUuid}/vaccine-catalog`,
    { params: species ? { species } : undefined }
  );
  return res.data.data ?? [];
}

export async function addClinicVaccineDue(
  clinicUuid: string,
  petUuid: string,
  payload: { vaccineMasterId: number; dueDate: string }
): Promise<VaccineScheduleModel> {
  const res = await axiosInstance.post<ApiSuccessResponse<VaccineScheduleModel>>(
    `/clinic/${clinicUuid}/pets/${petUuid}/vaccines`,
    payload
  );
  return res.data.data;
}

export async function markClinicVaccineGiven(
  clinicUuid: string,
  petUuid: string,
  scheduleId: number,
  payload?: { completedDate?: string; certificateUrl?: string }
): Promise<VaccineScheduleModel> {
  const res = await axiosInstance.patch<ApiSuccessResponse<VaccineScheduleModel>>(
    `/clinic/${clinicUuid}/pets/${petUuid}/vaccines/${scheduleId}`,
    payload ?? {}
  );
  return res.data.data;
}

export async function updateClinicVaccine(
  clinicUuid: string,
  petUuid: string,
  scheduleId: number,
  payload: {
    vaccineMasterId: number;
    dueDate: string;
    completed?: boolean;
    completedDate?: string;
    certificateUrl?: string;
    removeCertificate?: boolean;
  }
): Promise<VaccineScheduleModel> {
  const res = await axiosInstance.put<ApiSuccessResponse<VaccineScheduleModel>>(
    `/clinic/${clinicUuid}/pets/${petUuid}/vaccines/${scheduleId}`,
    payload
  );
  return res.data.data;
}

export async function deleteClinicVaccine(
  clinicUuid: string,
  petUuid: string,
  scheduleId: number
): Promise<void> {
  await axiosInstance.delete(
    `/clinic/${clinicUuid}/pets/${petUuid}/vaccines/${scheduleId}`
  );
}
