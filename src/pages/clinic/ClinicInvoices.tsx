import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { addDays, format, startOfDay } from 'date-fns';
import { FileSpreadsheet, FileDown, ExternalLink, Send, Banknote, CheckCircle, Pencil, Search, X, ReceiptText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  ConsultationInvoice,
  InvoiceFromVisitState,
  TreatmentLineItem,
  createClinicInvoice,
  draftFormFromInvoice,
  fetchClinicInvoicePdfUrl,
  fetchClinicInvoices,
  generateClinicInvoicePdf,
  markClinicInvoicePaid,
  sendClinicInvoiceWhatsApp,
  updateClinicInvoice,
} from '@/services/invoiceService';
import { fetchClinicPetMedicalProfile, fetchClinicVisits } from '@/services/clinicService';
import { formatInr } from '@/services/availabilityService';
import { useActiveClinic } from '@/hooks/useActiveClinic';
import { collectInvoicePayment, isInvoiceUnpaid, SHOW_COLLECT_PAYMENT, toastInvoicePaymentError } from '@/utils/collectInvoicePayment';
import { formatPetWeight } from '@/utils/formatPetWeight';
import { InvoiceLineEditor, apiErrorMessage, prepareInventoryLines, useInventoryCatalog } from '@/components/invoice/InvoiceLineEditor';
import { MarkInvoicePaidDialog } from '@/components/invoice/MarkInvoicePaidDialog';
import { InvoicePdfDialog } from '@/components/invoice/InvoicePdfDialog';
import { ListPager } from '@/components/ui/ListPager';

const emptyItem = (): TreatmentLineItem => ({
  itemType: 'CONSULTATION',
  description: 'Consultation',
  quantity: 1,
  unitPrice: 500,
});

const INVOICE_PAGE_SIZE = 10;

type LocationState = { fromVisit?: InvoiceFromVisitState } | null;

export default function ClinicInvoices() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const hydratedRef = useRef<string | null>(null);
  const { clinicUuid, clinic } = useActiveClinic();
  const catalog = useInventoryCatalog(clinicUuid);

  const [items, setItems] = useState<TreatmentLineItem[]>([emptyItem()]);
  const [petName, setPetName] = useState('');
  const [petBreed, setPetBreed] = useState('');
  const [petSpecies, setPetSpecies] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [reason, setReason] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [nextVisitNotes, setNextVisitNotes] = useState('');
  const [discount, setDiscount] = useState('0');
  const [cgst, setCgst] = useState('0');
  const [sgst, setSgst] = useState('0');
  const [paidAmount, setPaidAmount] = useState('0');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [invoices, setInvoices] = useState<ConsultationInvoice[]>([]);
  const [invoicePage, setInvoicePage] = useState(1);
  const [invoiceTotal, setInvoiceTotal] = useState(0);
  const [invoicePages, setInvoicePages] = useState(0);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceListLoading, setInvoiceListLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);
  const [busyUuid, setBusyUuid] = useState<string | null>(null);
  const [previewInvoiceUuid, setPreviewInvoiceUuid] = useState<string | null>(null);

  const fetchPreviewUrl = useCallback(
    (uuid: string) => {
      if (!clinicUuid) return Promise.reject(new Error('No clinic'));
      return fetchClinicInvoicePdfUrl(clinicUuid, uuid);
    },
    [clinicUuid]
  );
  const [markPaidInvoice, setMarkPaidInvoice] = useState<ConsultationInvoice | null>(null);
  const [hydrating, setHydrating] = useState(false);
  const [linkClinicUuid, setLinkClinicUuid] = useState<string | undefined>();
  const [linkPetUuid, setLinkPetUuid] = useState<string | undefined>();
  const [linkVisitUuid, setLinkVisitUuid] = useState<string | undefined>();
  const [petWeight, setPetWeight] = useState('');
  const [fromVisitBanner, setFromVisitBanner] = useState(false);
  const [editingInvoiceUuid, setEditingInvoiceUuid] = useState<string | null>(null);
  const [editingInvoiceNumber, setEditingInvoiceNumber] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const applyFromVisit = (from: InvoiceFromVisitState) => {
    if (from.petName) setPetName(from.petName);
    if (from.petBreed) setPetBreed(from.petBreed);
    if (from.petSpecies) setPetSpecies(from.petSpecies);
    if (from.ownerName) setOwnerName(from.ownerName);
    if (from.ownerPhone) setOwnerPhone(from.ownerPhone);
    if (from.ownerEmail) setOwnerEmail(from.ownerEmail);
    if (from.reason) setReason(from.reason);
    if (from.diagnosis) setDiagnosis(from.diagnosis);
    if (from.doctorNotes) setDoctorNotes(from.doctorNotes);
    if (from.nextVisitNotes) setNextVisitNotes(from.nextVisitNotes);
    if (from.petWeight) setPetWeight(formatPetWeight(from.petWeight));
    if (from.clinicUuid) setLinkClinicUuid(from.clinicUuid);
    if (from.petUuid) setLinkPetUuid(from.petUuid);
    if (from.visitUuid) setLinkVisitUuid(from.visitUuid);
    setFromVisitBanner(true);
  };

  const enrichFromPetProfile = async (clinicUuid: string, petUuid: string) => {
    try {
      const profile = await fetchClinicPetMedicalProfile(clinicUuid, petUuid);
      const pet = profile?.pet;
      const owner = profile?.owner;
      if (pet?.name) setPetName((prev) => prev || pet.name);
      if (pet?.breed) setPetBreed((prev) => prev || pet.breed || '');
      if (pet?.species) setPetSpecies((prev) => prev || pet.species || '');
      if (pet?.weight) setPetWeight((prev) => prev || formatPetWeight(pet.weight));
      if (owner?.name) setOwnerName((prev) => prev || owner.name);
      if (owner?.whatsappNumber) setOwnerPhone(owner.whatsappNumber);
      if (owner?.phone) setOwnerPhone((prev) => prev || owner.phone || '');
      if (owner?.email) setOwnerEmail((prev) => prev || owner.email || '');
      if (pet?.ownerName) setOwnerName((prev) => prev || pet.ownerName);
      if (pet?.ownerPhone) setOwnerPhone((prev) => prev || pet.ownerPhone || '');
      if (pet?.ownerEmail) setOwnerEmail((prev) => prev || pet.ownerEmail || '');
    } catch {
      /* keep visit-provided fields */
    }
  };

  useEffect(() => {
    const state = location.state as LocationState;
    const invoiceQ = searchParams.get('invoice');
    const visitQ = searchParams.get('visit') || undefined;
    if (invoiceQ) return;
    const key = state?.fromVisit?.visitUuid || visitQ;
    if (!key || hydratedRef.current === key) return;
    hydratedRef.current = key;

    void (async () => {
      setHydrating(true);
      try {
        let from = state?.fromVisit;
        if (!from && visitQ && clinicUuid) {
          const today = startOfDay(new Date());
          const days = await Promise.all(
            [0, 1, 2, 3, 4, 5, 6].map((offset) =>
              fetchClinicVisits(clinicUuid, {
                date: format(addDays(today, -offset), 'yyyy-MM-dd'),
              }).catch(() => [])
            )
          );
          const visit = days.flat().find((v) => v.uuid === visitQ);
          if (visit) {
            from = {
              visitUuid: visit.uuid,
              clinicUuid: visit.clinicUuid || clinicUuid,
              petUuid: visit.petUuid,
              petName: visit.petName,
              ownerName: visit.ownerName || undefined,
              ownerPhone: visit.ownerPhone || undefined,
              ownerEmail: visit.ownerEmail || undefined,
              reason: visit.reasonForVisit || undefined,
              diagnosis: visit.chart?.assessment || undefined,
              doctorNotes: visit.chart?.plan || undefined,
              nextVisitNotes: visit.chart?.nextVisitNotes || undefined,
              petWeight: formatPetWeight(
                (visit.chart?.vitals as { weightKg?: number } | undefined)?.weightKg
              ) || undefined,
            };
          } else {
            setLinkVisitUuid(visitQ);
            setLinkClinicUuid(clinicUuid);
          }
        }
        if (from) {
          applyFromVisit(from);
          if (from.clinicUuid && from.petUuid) {
            await enrichFromPetProfile(from.clinicUuid, from.petUuid);
          }
        }
        if (state?.fromVisit) {
          navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: {} });
        }
      } finally {
        setHydrating(false);
      }
    })();
  }, [location.state, location.pathname, location.search, navigate, searchParams, clinicUuid]);

  const load = useCallback(async (page = 1, search = invoiceSearch) => {
    if (!clinicUuid) {
      setInvoices([]);
      setInvoiceTotal(0);
      setInvoicePages(0);
      return;
    }
    setInvoiceListLoading(true);
    try {
      const result = await fetchClinicInvoices(clinicUuid, page, INVOICE_PAGE_SIZE, search);
      setInvoices(result.models ?? []);
      setInvoiceTotal(result.totalElements ?? 0);
      setInvoicePages(result.totalPages ?? 0);
      setInvoicePage(result.pageNumber ?? page);
    } catch {
      setInvoices([]);
      setInvoiceTotal(0);
      setInvoicePages(0);
    } finally {
      setInvoiceListLoading(false);
    }
  }, [clinicUuid, invoiceSearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1, invoiceSearch), 250);
    return () => window.clearTimeout(timer);
  }, [load, invoiceSearch]);

  useEffect(() => {
    const invoiceQ = searchParams.get('invoice');
    if (!invoiceQ || hydratedRef.current === `invoice:${invoiceQ}`) return;
    if (!clinicUuid) return;
    hydratedRef.current = `invoice:${invoiceQ}`;
    setPreviewInvoiceUuid(invoiceQ);
  }, [searchParams, clinicUuid]);

  const orderedInvoices = invoices;

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0),
    [items]
  );
  const discountNum = Number(discount) || 0;
  const cgstNum = Number(cgst) || 0;
  const sgstNum = Number(sgst) || 0;
  const tax = cgstNum + sgstNum;
  const grandTotal = Math.max(0, subtotal - discountNum + tax);
  const paidNum = Number(paidAmount) || 0;
  const balance = Math.max(0, grandTotal - paidNum);

  const resetForm = () => {
    setItems([emptyItem()]);
    setPetName('');
    setPetBreed('');
    setPetSpecies('');
    setOwnerName('');
    setOwnerPhone('');
    setOwnerEmail('');
    setReason('');
    setDiagnosis('');
    setDoctorNotes('');
    setNextVisitNotes('');
    setDiscount('0');
    setCgst('0');
    setSgst('0');
    setPaidAmount('0');
    setPetWeight('');
    setLinkClinicUuid(undefined);
    setLinkPetUuid(undefined);
    setLinkVisitUuid(undefined);
    setFromVisitBanner(false);
    setEditingInvoiceUuid(null);
    setEditingInvoiceNumber(null);
    hydratedRef.current = null;
  };

  const beginEdit = (inv: ConsultationInvoice) => {
    const draft = draftFormFromInvoice(inv);
    setItems(draft.items.length ? draft.items : [emptyItem()]);
    setPetName(draft.petName);
    setPetBreed(draft.petBreed);
    setPetSpecies(draft.petSpecies);
    setPetWeight(draft.petWeight);
    setOwnerName(draft.ownerName);
    setOwnerPhone(draft.ownerPhone);
    setOwnerEmail(draft.ownerEmail);
    setReason(draft.reason);
    setDiagnosis(draft.diagnosis);
    setDoctorNotes(draft.doctorNotes);
    setNextVisitNotes(draft.nextVisitNotes);
    setDiscount(draft.discount);
    setCgst(draft.cgst);
    setSgst(draft.sgst);
    setPaidAmount(draft.paidAmount);
    setPaymentMode(draft.paymentMode);
    setLinkPetUuid(draft.petUuid);
    setLinkVisitUuid(draft.visitUuid);
    setLinkClinicUuid(clinicUuid || undefined);
    setFromVisitBanner(false);
    setEditingInvoiceUuid(inv.uuid);
    setEditingInvoiceNumber(inv.invoiceNumber || null);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const createDraft = async (e: React.FormEvent, withWhatsApp: boolean) => {
    e.preventDefault();
    if (loading || submittingRef.current) return;
    if (!petName.trim()) {
      toast.error('Pet name is required');
      return;
    }
    if (withWhatsApp && !ownerPhone.trim()) {
      toast.error('Owner phone is required to send on WhatsApp');
      return;
    }
    if (!clinicUuid) {
      toast.error('Select a clinic first');
      return;
    }
    const prepared = prepareInventoryLines(items, catalog.items, clinicUuid);
    if (!prepared) return;
    await submitDraft(prepared, withWhatsApp);
  };

  const submitDraft = async (billedItems: TreatmentLineItem[], withWhatsApp: boolean) => {
    if (!clinicUuid) {
      toast.error('Select a clinic first');
      return;
    }
    submittingRef.current = true;
    setLoading(true);
    try {
      const payload = {
        items: billedItems.map((item) => ({
          ...item,
          total: Number(item.quantity) * Number(item.unitPrice),
        })),
        amount: grandTotal,
        subtotal,
        discount: discountNum,
        tax,
        cgst: cgstNum,
        sgst: sgstNum,
        paidAmount: paidNum,
        currency: 'INR',
        clinicUuid,
        petUuid: linkPetUuid,
        visitUuid: linkVisitUuid,
        petName: petName.trim(),
        petBreed: petBreed.trim() || undefined,
        petSpecies: petSpecies.trim() || undefined,
        petWeight: petWeight.trim() || undefined,
        ownerName: ownerName.trim() || undefined,
        ownerPhone: ownerPhone.trim() || undefined,
        ownerEmail: ownerEmail.trim() || undefined,
        reason: reason.trim() || undefined,
        diagnosis: diagnosis.trim() || undefined,
        doctorNotes: doctorNotes.trim() || undefined,
        nextVisitNotes: nextVisitNotes.trim() || undefined,
        paymentMode,
        paymentStatus: paidNum <= 0 ? 'UNPAID' : balance <= 0 ? 'PAID' : 'PARTIAL',
        generatePdf: withWhatsApp,
        sendWhatsApp: withWhatsApp,
      };
      if (editingInvoiceUuid) {
        const updated = await updateClinicInvoice(clinicUuid, editingInvoiceUuid, payload);
        if (withWhatsApp) {
          try {
            await sendClinicInvoiceWhatsApp(clinicUuid, updated.uuid);
            toast.success(`Invoice ${updated.invoiceNumber || ''} sent on WhatsApp`);
          } catch (sendErr: unknown) {
            toast.warning(
              `Invoice ${updated.invoiceNumber || ''} updated. ${apiErrorMessage(sendErr, 'WhatsApp could not be sent.')}`
            );
          }
        } else {
          toast.success('Draft invoice updated');
        }
      } else {
        const result = await createClinicInvoice(clinicUuid, payload);
        const created = result.invoice;
        if (withWhatsApp && result.whatsappSent) {
          toast.success(`Invoice ${created.invoiceNumber || ''} sent on WhatsApp`);
        } else if (withWhatsApp) {
          toast.warning(
            `Invoice ${created.invoiceNumber || ''} saved. ${
              result.whatsappError || 'WhatsApp is not configured — use the WhatsApp button on the invoice row when ready.'
            }`
          );
        } else {
          toast.success('Draft invoice created');
        }
      }
      resetForm();
      catalog.reload();
      await load();
    } catch (err: unknown) {
      const ax = err as {
        response?: { data?: { message?: string; detailMessage?: string; detailedMessage?: string } };
        message?: string;
      };
      const msg =
        ax.response?.data?.message ||
        ax.response?.data?.detailedMessage ||
        ax.response?.data?.detailMessage ||
        ax.message ||
        'Failed to create invoice';
      toast.error(msg);
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const onGeneratePdf = async (uuid: string) => {
    if (!clinicUuid) return;
    setBusyUuid(uuid);
    try {
      await generateClinicInvoicePdf(clinicUuid, uuid);
      toast.success('PDF ready');
      catalog.reload();
      await load();
      setPreviewInvoiceUuid(uuid);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Could not generate PDF'));
    } finally {
      setBusyUuid(null);
    }
  };

  const onViewPdf = (uuid: string) => {
    setPreviewInvoiceUuid(uuid);
  };

  const onSendWhatsApp = async (uuid: string) => {
    if (!clinicUuid) return;
    const resendConfirmed = window.confirm(
      'Send this invoice on WhatsApp now? Click Cancel if it may already have been sent.'
    );
    if (!resendConfirmed) return;
    setBusyUuid(uuid);
    try {
      const sent = await sendClinicInvoiceWhatsApp(clinicUuid, uuid, resendConfirmed);
      toast.success(`Invoice ${sent.invoiceNumber || ''} sent on WhatsApp`);
      await load();
    } catch (err: unknown) {
      const ax = err as {
        response?: { data?: { message?: string; detailedMessage?: string } };
        message?: string;
      };
      toast.error(
        ax.response?.data?.message ||
          ax.response?.data?.detailedMessage ||
          ax.message ||
          'Failed to send on WhatsApp'
      );
    } finally {
      setBusyUuid(null);
    }
  };

  const onCollectPayment = async (inv: ConsultationInvoice) => {
    setBusyUuid(inv.uuid);
    try {
      await collectInvoicePayment(inv);
      toast.success('Payment collected');
      await load();
    } catch (error) {
      toastInvoicePaymentError(error);
    } finally {
      setBusyUuid(null);
    }
  };

  const onMarkPaid = async (paymentMode: string, transactionId?: string) => {
    if (!markPaidInvoice || !clinicUuid) {
      return;
    }
    setBusyUuid(markPaidInvoice.uuid);
    try {
      await markClinicInvoicePaid(clinicUuid, markPaidInvoice.uuid, { paymentMode, transactionId });
      toast.success('Marked as paid. PDF updated.');
      setMarkPaidInvoice(null);
      catalog.reload();
      await load();
    } catch (error) {
      toastInvoicePaymentError(error);
    } finally {
      setBusyUuid(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Clinic invoices</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {clinic?.name ? `${clinic.name} · ` : ''}
          Create invoices for clinic visits. Kittyp sends the PDF from its WhatsApp account. The invoice email goes out when it is paid.
        </p>
      </div>

      {(fromVisitBanner || hydrating) && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
          {hydrating
            ? 'Loading patient details from the visit…'
            : 'Patient details prefilled from the visit. Add line items, then Save and send WhatsApp. The invoice email goes out when it is paid.'}
        </div>
      )}

      <Card ref={formRef} className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4" />{' '}
            {editingInvoiceUuid
              ? `Edit draft ${editingInvoiceNumber || ''}`.trim()
              : 'Create treatment invoice'}
          </CardTitle>
          <CardDescription>
            {editingInvoiceUuid
              ? 'Update this draft. The invoice number stays the same.'
              : 'Capture services, medicines, and visit details. Billing staff can generate the PDF after.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={(e) => void createDraft(e, false)}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Pet name *</Label>
                <Input value={petName} onChange={(e) => setPetName(e.target.value)} placeholder="Bruno" />
              </div>
              <div className="space-y-2">
                <Label>Breed</Label>
                <Input value={petBreed} onChange={(e) => setPetBreed(e.target.value)} placeholder="Golden Retriever" />
              </div>
              <div className="space-y-2">
                <Label>Species</Label>
                <Input value={petSpecies} onChange={(e) => setPetSpecies(e.target.value)} placeholder="Dog" />
              </div>
              <div className="space-y-2">
                <Label>Weight (kg)</Label>
                <Input value={petWeight} onChange={(e) => setPetWeight(e.target.value)} placeholder="12" />
              </div>
              <div className="space-y-2">
                <Label>Owner name</Label>
                <Input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Owner phone</Label>
                <Input value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Owner email</Label>
                <Input
                  type="email"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Reason</Label>
                <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Vomiting" />
              </div>
              <div className="space-y-2">
                <Label>Diagnosis</Label>
                <Input value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="Acute Gastritis" />
              </div>
            </div>

            <InvoiceLineEditor
              items={items}
              clinicUuid={clinicUuid}
              catalog={catalog.items}
              catalogLoading={catalog.loading}
              catalogError={catalog.error}
              onRetryCatalog={() => void catalog.reload()}
              onChange={setItems}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-2">
                <Label>Discount (₹)</Label>
                <Input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>CGST (₹)</Label>
                <Input type="number" value={cgst} onChange={(e) => setCgst(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>SGST (₹)</Label>
                <Input type="number" value={sgst} onChange={(e) => setSgst(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Paid (₹)</Label>
                <Input type="number" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Payment mode</Label>
                <Select value={paymentMode} onValueChange={setPaymentMode}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['UPI', 'Cash', 'Card', 'NEFT', 'Other'].map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatInr(subtotal)}</span></div>
                <div className="flex justify-between"><span>Tax</span><span>{formatInr(tax)}</span></div>
                <div className="flex justify-between font-semibold"><span>Grand total</span><span>{formatInr(grandTotal)}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>Balance</span><span>{formatInr(balance)}</span></div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Doctor notes</Label>
              <Textarea
                rows={2}
                value={doctorNotes}
                onChange={(e) => setDoctorNotes(e.target.value)}
                placeholder="Feed soft food. Review after 5 days…"
              />
            </div>
            <div className="space-y-2">
              <Label>Next visit</Label>
              <Textarea
                rows={2}
                value={nextVisitNotes}
                onChange={(e) => setNextVisitNotes(e.target.value)}
                placeholder="Review — 11 Aug&#10;Vaccination — 12 Sept"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={loading || hydrating} variant="outline">
                {loading ? 'Saving…' : editingInvoiceUuid ? 'Update draft' : 'Save draft'}
              </Button>
              <Button
                type="button"
                disabled={loading || hydrating}
                onClick={(e) => void createDraft(e, true)}
              >
                <Send className="h-4 w-4 mr-1.5" />
                {loading ? 'Sending…' : editingInvoiceUuid ? 'Update and send WhatsApp' : 'Save and send WhatsApp'}
              </Button>
              {editingInvoiceUuid ? (
                <Button type="button" variant="ghost" disabled={loading} onClick={resetForm}>
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader className="space-y-4 border-b border-border/60 pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ReceiptText className="h-4 w-4 text-primary" />
                Previous invoices
              </CardTitle>
              <CardDescription className="mt-1">
                Find clinic invoices by number. {invoiceSearch.trim() ? `${invoiceTotal} matching` : `${invoiceTotal} total`}.
              </CardDescription>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={invoiceSearch}
                onChange={(event) => setInvoiceSearch(event.target.value)}
                placeholder="Search invoice number"
                aria-label="Search by invoice number"
                className="h-10 border-primary/20 bg-background pl-9 pr-9 shadow-sm focus-visible:ring-primary/30"
              />
              {invoiceSearch ? (
                <button
                  type="button"
                  onClick={() => setInvoiceSearch('')}
                  aria-label="Clear invoice search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-5">
          {invoiceListLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Searching invoices…
            </div>
          ) : !orderedInvoices.length ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/20 px-5 py-10 text-center">
              <ReceiptText className="mx-auto mb-3 h-8 w-8 text-primary/50" />
              <p className="font-medium">{invoiceSearch.trim() ? 'No matching invoice' : 'No invoices yet'}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {invoiceSearch.trim()
                  ? `We could not find an invoice containing “${invoiceSearch.trim()}”.`
                  : 'Invoices created for this clinic will appear here.'}
              </p>
            </div>
          ) : (
            <>
            {orderedInvoices.map((inv) => (
              <div
                key={inv.uuid}
                className="group flex flex-col gap-4 rounded-xl border border-border/70 bg-card p-4 text-sm shadow-sm transition-colors hover:border-primary/30 hover:bg-primary/[0.025] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <ReceiptText className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                  <p className="flex min-w-0 items-center gap-2 font-semibold">
                    <span className="truncate">
                      {inv.invoiceNumber || inv.uuid.slice(0, 8)}
                      {inv.notes ? ` · ${inv.notes}` : ''}
                    </span>
                    {inv.status !== 'ISSUED' ? (
                      <Badge variant="secondary" className="shrink-0">
                        {inv.status}
                      </Badge>
                    ) : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatInr(Number(inv.amount))} ·{' '}
                    {inv.paymentStatus || (inv.status === 'ISSUED' ? 'UNPAID' : inv.status)}
                    {inv.createdAt ? ` · ${format(new Date(inv.createdAt), 'dd MMM yyyy')}` : ''}
                  </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {inv.status === 'DRAFT' ? (
                    <Button size="sm" variant="outline" onClick={() => beginEdit(inv)} aria-label="Edit draft">
                      <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                    </Button>
                  ) : null}
                  {isInvoiceUnpaid(inv) && (
                    <>
                      {SHOW_COLLECT_PAYMENT ? (
                        <Button
                          size="sm"
                          disabled={busyUuid === inv.uuid}
                          onClick={() => void onCollectPayment(inv)}
                        >
                          <Banknote className="h-3.5 w-3.5 mr-1" /> Collect payment
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyUuid === inv.uuid}
                        onClick={() => setMarkPaidInvoice(inv)}
                      >
                        <CheckCircle className="h-3.5 w-3.5 mr-1" /> PAID
                      </Button>
                    </>
                  )}
                  {inv.pdfUrl ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyUuid === inv.uuid}
                        onClick={() => onViewPdf(inv.uuid)}
                      >
                        <ExternalLink className="h-3.5 w-3.5 mr-1" /> PDF
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        aria-label="Send invoice on WhatsApp"
                        disabled={busyUuid === inv.uuid}
                        onClick={() => void onSendWhatsApp(inv.uuid)}
                      >
                        <Send className="h-3.5 w-3.5 mr-1" />
                        WhatsApp
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      disabled={busyUuid === inv.uuid}
                      onClick={() => void onGeneratePdf(inv.uuid)}
                    >
                      <FileDown className="h-3.5 w-3.5 mr-1" /> Generate PDF
                    </Button>
                  )}
                </div>
              </div>
            ))}
            <ListPager
              page={invoicePage}
              totalPages={invoicePages}
              totalElements={invoiceTotal}
              noun={invoiceTotal === 1 ? 'invoice' : 'invoices'}
              onPageChange={(p) => void load(p, invoiceSearch)}
            />
            </>
          )}
        </CardContent>
      </Card>
      <MarkInvoicePaidDialog
        invoice={markPaidInvoice}
        open={Boolean(markPaidInvoice)}
        busy={Boolean(markPaidInvoice && busyUuid === markPaidInvoice.uuid)}
        onOpenChange={(open) => {
          if (!open) {
            setMarkPaidInvoice(null);
          }
        }}
        onConfirm={(mode, txn) => void onMarkPaid(mode, txn)}
      />
      <InvoicePdfDialog
        open={Boolean(previewInvoiceUuid)}
        invoiceUuid={previewInvoiceUuid}
        onOpenChange={(open) => {
          if (!open) setPreviewInvoiceUuid(null);
        }}
        fetchUrl={fetchPreviewUrl}
      />
    </div>
  );
}
