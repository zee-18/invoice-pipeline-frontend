import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { InvoiceCard, type ExtractedData, type Invoice } from '@/components/InvoiceCard';
import { Pagination } from '@/components/Pagination';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';
import { InvoiceStatus } from '@/lib/status';

const PAGE_SIZE = 10;
const API_BASE = import.meta.env.VITE_API_BASE_URL;

interface BatchDetailResponse {
  batch_id: string;
  status: string;
  total_count: number;
  completed_count: number;
  total_invoices: number;
  page: number;
  page_size: number;
  pages: number;
  invoices: Invoice[];
}

export default function BatchDetailPage() {
  const navigate = useNavigate();
  const { batchId } = useParams();
  const [batch, setBatch] = useState<BatchDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [savedInvoiceIds, setSavedInvoiceIds] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadBatch = async (nextPage: number) => {
    if (!batchId) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch<BatchDetailResponse>(`/invoices/batch/${batchId}?page=${nextPage}&page_size=${PAGE_SIZE}`);
      setBatch(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load batch details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBatch(page);
  }, [batchId, page]);

  useEffect(() => {
    if (!toastMessage) return;

    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleExport = async () => {
    if (!batchId || exporting) return;

    setExporting(true);
    try {
      const response = await fetch(`${API_BASE}/invoices/batch/${batchId}/export`);

      if (response.status === 400) {
        const data = (await response.json()) as { detail?: string };
        setToastMessage(data.detail ?? 'Export failed.');
        return;
      }

      if (!response.ok) {
        setToastMessage('Export failed.');
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `batch_${batchId.slice(0, 8)}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      setToastMessage('Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleSave = async (invoiceId: string, editedFields: ExtractedData) => {
    try {
      await apiFetch(`/invoices/${invoiceId}`, {
        method: 'PATCH',
        body: JSON.stringify({ extracted_data: { ...editedFields } }),
      });
      setSavedInvoiceIds((current) => (current.includes(invoiceId) ? current : [...current, invoiceId]));
      if (batch) {
        setBatch({
          ...batch,
          invoices: batch.invoices.map((invoice) =>
            invoice.invoice_id === invoiceId ? { ...invoice, human_edited: true, extracted_data: editedFields } : invoice,
          ),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    }
  };

  const handleApprove = async (invoiceId: string) => {
    try {
      await apiFetch(`/invoices/${invoiceId}/approve`, {
        method: 'POST',
      });
      if (batch) {
        setBatch({
          ...batch,
          invoices: batch.invoices.map((invoice) =>
            invoice.invoice_id === invoiceId ? { ...invoice, status: InvoiceStatus.APPROVED } : invoice,
          ),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve invoice.');
    }
  };

  const approvedCount = batch?.invoices.filter(
    inv => inv.status === InvoiceStatus.APPROVED
  ).length ?? 0;

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Button variant="outline" size="sm" onClick={() => navigate('/batches')}>
              Back to batches
            </Button>
            {/* <h1 className="mt-3 text-2xl font-semibold text-slate-900">Batch {batch?.batch_id ?? batchId}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-600">
              {batch && <StatusBadge status={batch.status} />}
              {summary && <span>{summary}</span>}
            </div> */}
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <span className="mr-3 inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
            Loading batch details...
          </div>
        )}

        {!loading && error && <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        {!loading && !error && batch && (
          <>
            <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Batch ID</p>
                    <p className="text-lg font-semibold text-slate-900">{batch.batch_id.slice(0, 8)}</p>
                  </div>
                  {/* <div>
                    <p className="text-sm font-medium text-slate-700">Processing Status</p>
                    <div className="mt-1"><StatusBadge status={batch.status} /></div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700">Progress</p>
                    <p className="text-lg font-semibold text-slate-900">{batch.completed_count} of {batch.total_count} completed</p>
                  </div> */}
                  <div>
                    <p className="text-lg font-semibold text-slate-900">
                      {approvedCount} of {batch.total_count} approved
                    </p>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {batch.completed_count} of {batch.total_count} processed
                    </p>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => void handleExport()} disabled={exporting}>
                  {exporting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Exporting...
                    </>
                  ) : (
                    'Export CSV'
                  )}
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              {batch.invoices.map((invoice) => (
                <InvoiceCard
                  key={invoice.invoice_id}
                  invoice={invoice}
                  onSave={handleSave}
                  onApprove={handleApprove}
                  saved={savedInvoiceIds.includes(invoice.invoice_id)}
                />
              ))}
            </div>

            <Pagination
              currentPage={batch.page}
              totalPages={batch.pages}
              onPrev={() => setPage((current) => Math.max(1, current - 1))}
              onNext={() => setPage((current) => Math.min(batch.pages, current + 1))}
            />
          </>
        )}
      </div>

      {toastMessage && (
        <div className="fixed right-4 top-4 z-50 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 shadow-lg">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
