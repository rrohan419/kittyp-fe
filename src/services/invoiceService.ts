import axiosInstance from '@/config/axionInstance';
import { ApiSuccessResponse } from './cartService';
import { PaginationModel, emptyPage } from './adminService';

export type TreatmentItemType =
  | 'CONSULTATION'
  | 'SERVICE'
  | 'MEDICINE'
  | 'LAB_TEST'
  | 'SURGERY'
  | 'HOSPITALIZATION'
  | 'CONSUMABLE'
  | 'VACCINATION'
  | 'FOOD'
  | 'EQUIPMENT'
  | 'OTHER';

export interface TreatmentLineItem {
  itemType: TreatmentItemType;
  description: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  discount?: number;
  tax?: number;
  total?: number;
  inventoryItemUuid?: string;
}

export interface ConsultationInvoice {
  uuid: string;
  invoiceNumber?: string;
  petUuid?: string;
  amount: number;
  subtotal?: number;
  discount?: number;
  tax?: number;
  currency?: string;
  status: string;
  notes?: string;
  lineItems?: string;
  pdfUrl?: string;
  paymentStatus?: string;
  paymentMode?: string;
  transactionId?: string;
  paidAmount?: number;
  balance?: number;
  ownerSnapshot?: string;
  razorpayOrderId?: string;
  diagnosis?: string;
  reason?: string;
  doctorNotes?: string;
  nextVisitNotes?: string;
  cgst?: number;
  sgst?: number;
  visitUuid?: string;
  petSnapshot?: string;
  createdAt?: string;
}

/** Create response: invoice always saved; WhatsApp is best-effort. */
export interface CreateInvoiceResult {
  invoice: ConsultationInvoice;
  whatsappSent: boolean;
  whatsappError?: string | null;
}

export interface CreateTreatmentInvoicePayload {
  items: TreatmentLineItem[];
  amount?: number;
  subtotal?: number;
  discount?: number;
  tax?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  paidAmount?: number;
  currency?: string;
  notes?: string;
  doctorNotes?: string;
  nextVisitNotes?: string;
  reason?: string;
  diagnosis?: string;
  consultationDate?: string;
  paymentStatus?: string;
  paymentMode?: string;
  transactionId?: string;
  clinicUuid?: string;
  petUuid?: string;
  visitUuid?: string;
  ownerUserUuid?: string;
  petName?: string;
  petSpecies?: string;
  petBreed?: string;
  petGender?: string;
  petAge?: string;
  petWeight?: string;
  patientId?: string;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  ownerAddress?: string;
  generatePdf?: boolean;
  sendWhatsApp?: boolean;
}

/** Prefill payload when navigating from Finish treatment → invoices. */
export type InvoiceFromVisitState = {
  visitUuid: string;
  clinicUuid?: string;
  petUuid?: string;
  petName?: string;
  petBreed?: string;
  petSpecies?: string;
  petWeight?: string;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  reason?: string;
  diagnosis?: string;
  doctorNotes?: string;
  nextVisitNotes?: string;
};

const PAYMENT_MODES = ['UPI', 'Cash', 'Card', 'NEFT', 'Other'];

function parseRecord(raw?: string | null): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function textField(value: unknown): string {
  return value == null ? '' : String(value);
}

/** Fields the create form needs from a draft row already returned by the list. */
export function draftFormFromInvoice(inv: ConsultationInvoice) {
  const pet = parseRecord(inv.petSnapshot);
  const owner = parseRecord(inv.ownerSnapshot);
  let items: TreatmentLineItem[] = [];
  if (inv.lineItems) {
    try {
      const parsed = JSON.parse(inv.lineItems) as TreatmentLineItem[];
      if (Array.isArray(parsed)) items = parsed;
    } catch {
      items = [];
    }
  }
  const mode = inv.paymentMode && PAYMENT_MODES.includes(inv.paymentMode) ? inv.paymentMode : 'UPI';
  return {
    items,
    petName: textField(pet.petName),
    petBreed: textField(pet.petBreed),
    petSpecies: textField(pet.petSpecies),
    petWeight: textField(pet.petWeight),
    ownerName: textField(owner.ownerName),
    ownerPhone: textField(owner.ownerPhone),
    ownerEmail: textField(owner.ownerEmail),
    reason: inv.reason || '',
    diagnosis: inv.diagnosis || '',
    doctorNotes: inv.doctorNotes || '',
    nextVisitNotes: inv.nextVisitNotes || '',
    discount: String(inv.discount ?? 0),
    cgst: String(inv.cgst ?? 0),
    sgst: String(inv.sgst ?? 0),
    paidAmount: String(inv.paidAmount ?? 0),
    paymentMode: mode,
    petUuid: inv.petUuid,
    visitUuid: inv.visitUuid,
  };
}

export async function updateConsultationInvoice(
  uuid: string,
  body: CreateTreatmentInvoicePayload
): Promise<ConsultationInvoice> {
  const res = await axiosInstance.put<ApiSuccessResponse<ConsultationInvoice>>(`/invoice/${uuid}`, body);
  return res.data.data;
}

export async function updateClinicInvoice(
  clinicUuid: string,
  invoiceUuid: string,
  body: CreateTreatmentInvoicePayload
): Promise<ConsultationInvoice> {
  const res = await axiosInstance.put<ApiSuccessResponse<ConsultationInvoice>>(
    `/clinic/${clinicUuid}/invoices/${invoiceUuid}`,
    { ...body, clinicUuid }
  );
  return res.data.data;
}

export async function createConsultationInvoice(
  body: CreateTreatmentInvoicePayload
): Promise<CreateInvoiceResult> {
  const res = await axiosInstance.post<ApiSuccessResponse<CreateInvoiceResult | ConsultationInvoice>>(
    '/invoice',
    body
  );
  return normalizeCreateResult(res.data.data);
}

export async function fetchMyInvoices(
  clinicUuid?: string,
  pageNumber = 1,
  pageSize = 10,
  invoiceNumber?: string
): Promise<PaginationModel<ConsultationInvoice>> {
  const res = await axiosInstance.get<ApiSuccessResponse<PaginationModel<ConsultationInvoice>>>(
    '/invoice/mine',
    {
      params: {
        pageNumber,
        pageSize,
        ...(clinicUuid ? { clinicUuid } : {}),
        ...(invoiceNumber?.trim() ? { invoiceNumber: invoiceNumber.trim() } : {}),
      },
    }
  );
  return res.data.data ?? emptyPage<ConsultationInvoice>(pageSize);
}

export async function generateInvoicePdf(uuid: string): Promise<ConsultationInvoice> {
  const res = await axiosInstance.post<ApiSuccessResponse<ConsultationInvoice>>(
    `/invoice/${uuid}/generate-pdf`
  );
  return res.data.data;
}

export async function markInvoicePaid(
  uuid: string,
  body: { paymentMode: string; transactionId?: string }
): Promise<ConsultationInvoice> {
  const res = await axiosInstance.post<ApiSuccessResponse<ConsultationInvoice>>(
    `/invoice/${uuid}/mark-paid`,
    body
  );
  return res.data.data;
}

/** Resend an existing invoice PDF via the approved WhatsApp document template. */
export async function sendInvoiceWhatsApp(
  uuid: string,
  resendConfirmed = false
): Promise<ConsultationInvoice> {
  const res = await axiosInstance.post<ApiSuccessResponse<ConsultationInvoice>>(
    `/invoice/${uuid}/send-whatsapp?resendConfirmed=${resendConfirmed}`
  );
  return res.data.data;
}

export async function fetchInvoicePdfUrl(uuid: string): Promise<string> {
  const res = await axiosInstance.get<ApiSuccessResponse<{ url: string }>>(`/invoice/${uuid}/pdf`);
  return res.data.data.url;
}

export async function createClinicInvoice(
  clinicUuid: string,
  body: CreateTreatmentInvoicePayload
): Promise<CreateInvoiceResult> {
  const res = await axiosInstance.post<ApiSuccessResponse<CreateInvoiceResult | ConsultationInvoice>>(
    `/clinic/${clinicUuid}/invoices`,
    { ...body, clinicUuid }
  );
  return normalizeCreateResult(res.data.data);
}

function normalizeCreateResult(data: CreateInvoiceResult | ConsultationInvoice): CreateInvoiceResult {
  if (data && typeof data === 'object' && 'invoice' in data && (data as CreateInvoiceResult).invoice) {
    const r = data as CreateInvoiceResult;
    return {
      invoice: r.invoice,
      whatsappSent: Boolean(r.whatsappSent),
      whatsappError: r.whatsappError ?? null,
    };
  }
  return {
    invoice: data as ConsultationInvoice,
    whatsappSent: false,
    whatsappError: null,
  };
}

export async function fetchClinicInvoices(
  clinicUuid: string,
  pageNumber = 1,
  pageSize = 10,
  invoiceNumber?: string
): Promise<PaginationModel<ConsultationInvoice>> {
  const res = await axiosInstance.get<ApiSuccessResponse<PaginationModel<ConsultationInvoice>>>(
    `/clinic/${clinicUuid}/invoices`,
    {
      params: {
        pageNumber,
        pageSize,
        ...(invoiceNumber?.trim() ? { invoiceNumber: invoiceNumber.trim() } : {}),
      },
    }
  );
  return res.data.data ?? emptyPage<ConsultationInvoice>(pageSize);
}

export async function generateClinicInvoicePdf(
  clinicUuid: string,
  invoiceUuid: string
): Promise<ConsultationInvoice> {
  const res = await axiosInstance.post<ApiSuccessResponse<ConsultationInvoice>>(
    `/clinic/${clinicUuid}/invoices/${invoiceUuid}/generate-pdf`
  );
  return res.data.data;
}

export async function markClinicInvoicePaid(
  clinicUuid: string,
  invoiceUuid: string,
  body: { paymentMode: string; transactionId?: string }
): Promise<ConsultationInvoice> {
  const res = await axiosInstance.post<ApiSuccessResponse<ConsultationInvoice>>(
    `/clinic/${clinicUuid}/invoices/${invoiceUuid}/mark-paid`,
    body
  );
  return res.data.data;
}

export async function sendClinicInvoiceWhatsApp(
  clinicUuid: string,
  invoiceUuid: string,
  resendConfirmed = false
): Promise<ConsultationInvoice> {
  const res = await axiosInstance.post<ApiSuccessResponse<ConsultationInvoice>>(
    `/clinic/${clinicUuid}/invoices/${invoiceUuid}/send-whatsapp?resendConfirmed=${resendConfirmed}`
  );
  return res.data.data;
}

export async function fetchClinicInvoicePdfUrl(
  clinicUuid: string,
  invoiceUuid: string
): Promise<string> {
  const res = await axiosInstance.get<ApiSuccessResponse<{ url: string }>>(
    `/clinic/${clinicUuid}/invoices/${invoiceUuid}/pdf`
  );
  return res.data.data.url;
}

/** Pet-owner view of a consultation invoice (no Razorpay ids). */
export interface OwnerInvoice {
  uuid: string;
  invoiceNumber?: string | null;
  visitUuid?: string | null;
  petUuid?: string | null;
  clinicName?: string | null;
  doctorName?: string | null;
  status?: string | null;
  paymentStatus?: string | null;
  amount?: number | null;
  paidAmount?: number | null;
  currency?: string | null;
  diagnosis?: string | null;
  reason?: string | null;
  doctorNotes?: string | null;
  nextVisitNotes?: string | null;
  pdfAvailable?: boolean;
  consultationDate?: string | null;
  createdAt?: string | null;
}

export async function fetchOwnerPetInvoices(
  petUuid: string,
  pageNumber = 1,
  pageSize = 10
): Promise<PaginationModel<OwnerInvoice>> {
  const res = await axiosInstance.get<ApiSuccessResponse<PaginationModel<OwnerInvoice>>>(
    `/pet/${petUuid}/invoices`,
    { params: { pageNumber, pageSize } }
  );
  return res.data.data ?? emptyPage<OwnerInvoice>(pageSize);
}

export async function fetchOwnerInvoicePdfUrl(petUuid: string, invoiceUuid: string): Promise<string> {
  const res = await axiosInstance.get<ApiSuccessResponse<{ url: string }>>(
    `/pet/${petUuid}/invoices/${invoiceUuid}/pdf`
  );
  return res.data.data.url;
}

export type WhatsAppTemplateRow = {
  name: string;
  status: string;
  detail?: string;
};

export type WhatsAppSettingsResponse = {
  whatsappConfigured: boolean;
  phoneNumberId: string;
  businessAccountId: string;
  connectionStatus?: string;
  invoiceTemplateStatus?: string;
  whatsappReadyToSend?: boolean;
  templatesStatus?: string;
  templatesReady?: boolean;
  templatesMessage?: string;
  templates?: WhatsAppTemplateRow[];
};

export type WhatsAppEmbeddedSignupConfig = {
  enabled: boolean;
  appId: string;
  configId: string;
  apiVersion: string;
};

export async function fetchWhatsAppEmbeddedSignupConfig(): Promise<WhatsAppEmbeddedSignupConfig> {
  const res = await axiosInstance.get<ApiSuccessResponse<WhatsAppEmbeddedSignupConfig>>(
    '/public/whatsapp/embedded-signup-config'
  );
  return res.data.data;
}

export async function connectClinicWhatsAppEmbedded(
  clinicUuid: string,
  body: { code: string; wabaId?: string; phoneNumberId?: string }
): Promise<WhatsAppSettingsResponse> {
  const res = await axiosInstance.post<ApiSuccessResponse<WhatsAppSettingsResponse>>(
    `/clinic/${clinicUuid}/whatsapp/connect/embedded`,
    body
  );
  return res.data.data;
}

export async function connectDoctorWhatsAppEmbedded(body: {
  code: string;
  wabaId?: string;
  phoneNumberId?: string;
}): Promise<WhatsAppSettingsResponse> {
  const res = await axiosInstance.post<ApiSuccessResponse<WhatsAppSettingsResponse>>(
    '/doctor/whatsapp/connect/embedded',
    body
  );
  return res.data.data;
}

export async function fetchDoctorWhatsAppSettings(): Promise<WhatsAppSettingsResponse> {
  const res = await axiosInstance.get<ApiSuccessResponse<WhatsAppSettingsResponse>>(
    '/doctor/whatsapp-settings'
  );
  return res.data.data;
}

export async function updateDoctorWhatsAppSettings(body: {
  phoneNumberId: string;
  businessAccountId: string;
  token?: string;
}): Promise<WhatsAppSettingsResponse> {
  const res = await axiosInstance.put<ApiSuccessResponse<WhatsAppSettingsResponse>>(
    '/doctor/whatsapp-settings',
    body
  );
  return res.data.data;
}

export async function setupDoctorWhatsAppTemplates(): Promise<WhatsAppSettingsResponse> {
  const res = await axiosInstance.post<ApiSuccessResponse<WhatsAppSettingsResponse>>(
    '/doctor/whatsapp-settings/setup-templates'
  );
  return res.data.data;
}

export async function fetchClinicWhatsAppSettings(clinicUuid: string): Promise<WhatsAppSettingsResponse> {
  const res = await axiosInstance.get<ApiSuccessResponse<WhatsAppSettingsResponse>>(
    `/clinic/${clinicUuid}/whatsapp-settings`
  );
  return res.data.data;
}

export async function updateClinicWhatsAppSettings(
  clinicUuid: string,
  body: { phoneNumberId: string; businessAccountId: string; token?: string }
): Promise<WhatsAppSettingsResponse> {
  const res = await axiosInstance.put<ApiSuccessResponse<WhatsAppSettingsResponse>>(
    `/clinic/${clinicUuid}/whatsapp-settings`,
    body
  );
  return res.data.data;
}

export async function setupClinicWhatsAppTemplates(clinicUuid: string): Promise<WhatsAppSettingsResponse> {
  const res = await axiosInstance.post<ApiSuccessResponse<WhatsAppSettingsResponse>>(
    `/clinic/${clinicUuid}/whatsapp-settings/setup-templates`
  );
  return res.data.data;
}

export const ITEM_TYPE_OPTIONS: { value: TreatmentItemType; label: string }[] = [
  { value: 'CONSULTATION', label: 'Consultation' },
  { value: 'SERVICE', label: 'Service' },
  { value: 'MEDICINE', label: 'Medicine' },
  { value: 'LAB_TEST', label: 'Lab test' },
  { value: 'SURGERY', label: 'Surgery' },
  { value: 'HOSPITALIZATION', label: 'Hospitalization' },
  { value: 'CONSUMABLE', label: 'Consumable' },
  { value: 'VACCINATION', label: 'Vaccination' },
  { value: 'FOOD', label: 'Food' },
  { value: 'EQUIPMENT', label: 'Equipment' },
  { value: 'OTHER', label: 'Other' },
];
