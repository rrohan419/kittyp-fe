import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  RegistryRecordRow,
  VeterinaryCouncilPublic,
  fetchAdminRegistryRecords,
  fetchPublicVeterinaryCouncils,
  importAdminRegistryFile,
  triggerAdminCouncilSync,
} from '@/services/doctorVerificationService';
import { Loader2, RefreshCw, Upload } from 'lucide-react';

export default function AdminRegistry() {
  const [councils, setCouncils] = useState<VeterinaryCouncilPublic[]>([]);
  const [councilCode, setCouncilCode] = useState('MH_MSVC');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<RegistryRecordRow[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void fetchPublicVeterinaryCouncils()
      .then((list) => setCouncils(list))
      .catch(() => {});
  }, []);

  const loadRecords = async (targetPage = page) => {
    setLoading(true);
    try {
      const data = await fetchAdminRegistryRecords({
        councilCode: councilCode === 'ALL' ? undefined : councilCode,
        search: search.trim() || undefined,
        page: targetPage,
        size: 20,
      });
      setRows(data.content ?? []);
      setTotalPages(data.totalPages ?? 0);
      setTotalElements(data.totalElements ?? 0);
      setPage(data.number ?? targetPage);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to load registry records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRecords(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [councilCode]);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    if (councilCode === 'ALL') {
      toast.error('Select a specific council before uploading');
      return;
    }
    setBusy(true);
    try {
      const run = await importAdminRegistryFile(councilCode, file);
      toast.success(
        `Import ${run.status}: +${run.recordsInserted} inserted, ${run.recordsUpdated} updated, ${run.recordsSkippedJunk} junk skipped`
      );
      await loadRecords(0);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Import failed');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSync = async () => {
    if (councilCode === 'ALL') {
      toast.error('Select a specific council before syncing');
      return;
    }
    setBusy(true);
    try {
      const run = await triggerAdminCouncilSync(councilCode);
      toast.success(
        `Sync ${run.status}: +${run.recordsInserted} inserted, ${run.recordsUpdated} updated, ${run.recordsSkippedJunk} junk skipped`
      );
      await loadRecords(0);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Sync failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Veterinary Registry</h1>
          <p className="text-sm text-muted-foreground">
            {totalElements} record{totalElements === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.pdf"
            className="hidden"
            onChange={(e) => void handleUpload(e.target.files?.[0])}
          />
          <Button
            size="sm"
            variant="outline"
            disabled={busy || councilCode === 'ALL'}
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="h-4 w-4 mr-1.5" />
            Upload CSV/XLSX/PDF
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy || councilCode === 'ALL'}
            onClick={() => void handleSync()}
          >
            <RefreshCw className={`h-4 w-4 mr-1.5 ${busy ? 'animate-spin' : ''}`} />
            Sync
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={councilCode} onValueChange={setCouncilCode}>
          <SelectTrigger className="w-72">
            <SelectValue placeholder="Council" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All councils</SelectItem>
            {councils.map((c) => (
              <SelectItem key={c.councilCode} value={c.councilCode}>
                {c.stateUtName} — {c.councilCode}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="w-64"
          placeholder="Search reg no or name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void loadRecords(0);
          }}
        />
        <Button size="sm" onClick={() => void loadRecords(0)} disabled={loading}>
          Search
        </Button>
      </div>

      <div className="rounded-lg border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="p-3">Council</th>
              <th className="p-3">Reg No</th>
              <th className="p-3">Normalized</th>
              <th className="p-3">Registered Name</th>
              <th className="p-3">Category</th>
              <th className="p-3">Status</th>
              <th className="p-3">Sync State</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  Loading…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground">
                  No registry records found.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="p-3 font-mono text-xs">{r.councilCode}</td>
                  <td className="p-3">{r.registrationNumberRaw}</td>
                  <td className="p-3 font-mono text-xs">{r.registrationNumberNormalized}</td>
                  <td className="p-3 font-medium">{r.registeredNameRaw}</td>
                  <td className="p-3 text-xs">{r.registrationCategory || '—'}</td>
                  <td className="p-3">
                    <Badge variant="outline" className="text-[11px]">
                      {r.officialStatusNormalized}
                    </Badge>
                  </td>
                  <td className="p-3 text-xs">
                    {r.hasSourceConflict ? (
                      <Badge variant="destructive" className="text-[10px]">Conflict</Badge>
                    ) : r.presentInLatestSync ? (
                      'Current'
                    ) : (
                      'Historical'
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 0 || loading}
            onClick={() => void loadRecords(page - 1)}
          >
            Previous
          </Button>
          <span>
            Page {page + 1} of {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page + 1 >= totalPages || loading}
            onClick={() => void loadRecords(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
