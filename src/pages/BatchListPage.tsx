import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Pagination } from '@/components/Pagination';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { apiFetch } from '@/lib/api';

const PAGE_SIZE = 5;
const MAX_FILES = 10;
const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/tiff', 'image/webp'];

interface BatchItem {
  batch_id: string;
  status: string;
  total_count: number;
  completed_count: number;
  created_at: string;
}

interface BatchListResponse {
  total: number;
  page: number;
  page_size: number;
  pages: number;
  items: BatchItem[];
}

interface UploadModalProps {
  open: boolean;
  uploading: boolean;
  uploadError: string | null;
  selectedFiles: File[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onFilesSelected: (files: FileList | File[]) => void;
  onRemoveFile: (index: number) => void;
  onClearSelection: () => void;
}

function UploadModal({
  open,
  uploading,
  uploadError,
  selectedFiles,
  onOpenChange,
  onSubmit,
  onFilesSelected,
  onRemoveFile,
  onClearSelection,
}: UploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const handleFiles = (incomingFiles: FileList | File[] | null) => {
    if (!incomingFiles) return;

    const nextFiles = Array.from(incomingFiles);
    const invalidFiles = nextFiles.filter((file) => !ACCEPTED_TYPES.includes(file.type));

    if (invalidFiles.length > 0) {
      setFileError('Only PDF and image files are supported.');
      return;
    }

    if (selectedFiles.length + nextFiles.length > MAX_FILES) {
      setFileError(`You can upload up to ${MAX_FILES} files.`);
      return;
    }

    setFileError(null);
    onFilesSelected(nextFiles);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    handleFiles(event.dataTransfer.files);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFiles(event.target.files);
    event.target.value = '';
  };

  const handleClose = () => {
    setDragActive(false);
    setFileError(null);
    onOpenChange(false);
    onClearSelection();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="space-y-4">
        <DialogHeader>
          <DialogTitle>Create a new batch</DialogTitle>
        </DialogHeader>

        <form className="space-y-4" onSubmit={onSubmit}>
          <div
            className={`rounded-xl border-2 border-dashed p-6 text-center transition ${dragActive ? 'border-slate-400 bg-slate-50' : 'border-slate-300 bg-white'}`}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              setDragActive(false);
            }}
            onDrop={handleDrop}
          >
            <Upload className="mx-auto mb-3 h-8 w-8 text-slate-500" />
            <p className="text-sm font-medium text-slate-700">Drag and drop files here</p>
            <p className="mt-1 text-sm text-slate-500">PDFs and images only</p>
            <button
              type="button"
              className="mt-4 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => fileInputRef.current?.click()}
            >
              Browse files
            </button>
            <input
              ref={fileInputRef}
              type="file"
              className="sr-only"
              accept={ACCEPTED_TYPES.join(',')}
              multiple
              onChange={handleChange}
            />
          </div>

          {(fileError || uploadError) && (
            <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {fileError ?? uploadError}
            </div>
          )}

          {selectedFiles.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Selected files</p>
              <ul className="space-y-2">
                {selectedFiles.map((file, index) => (
                  <li key={`${file.name}-${index}`} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
                    <span className="truncate pr-2">{file.name}</span>
                    <button type="button" aria-label={`Remove ${file.name}`} onClick={() => onRemoveFile(index)}>
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={selectedFiles.length === 0 || uploading}>
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                'Upload'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function BatchListPage() {
  const navigate = useNavigate();
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadBatches = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await apiFetch<BatchListResponse>(`/invoices/batches?page=${page}&page_size=${PAGE_SIZE}`);
        setBatches(data.items);
        setPages(data.pages);
        setTotal(data.total);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load batches.');
      } finally {
        setLoading(false);
      }
    };

    void loadBatches();
  }, [page]);

  useEffect(() => {
    if (!toastMessage) return;

    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleFilesSelected = (files: FileList | File[]) => {
    const nextFiles = Array.from(files);
    setSelectedFiles((current) => [...current, ...nextFiles]);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const clearSelection = () => {
    setSelectedFiles([]);
    setUploadError(null);
  };

  const handleUploadSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (selectedFiles.length === 0 || uploading) return;

    setUploading(true);
    setUploadError(null);

    const formData = new FormData();
    selectedFiles.forEach((file) => formData.append('files', file));

    try {
      const response = await apiFetch<{ batch_id: string; status: string; count: number }>('/invoices/batch', {
        method: 'POST',
        body: formData,
        multipart: true,
      });

      const newBatch: BatchItem = {
        batch_id: response.batch_id,
        status: 'processing',
        total_count: response.count,
        completed_count: 0,
        created_at: new Date().toISOString(),
      };

      setBatches((current) => [newBatch, ...current]);
      setTotal((current) => current + 1);
      setModalOpen(false);
      setSelectedFiles([]);
      setToastMessage(`Batch uploaded — processing ${response.count} invoice(s)`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const goPrev = () => setPage((current) => Math.max(1, current - 1));
  const goNext = () => setPage((current) => Math.min(pages, current + 1));

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Invoice Batches</h1>
            <p className="mt-1 text-sm text-slate-600">Showing {total} batches across {pages} pages.</p>
          </div>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Upload className="mr-2 h-4 w-4" />
            New Batch
          </Button>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <span className="mr-3 inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
            Loading batches...
          </div>
        )}

        {!loading && error && <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        {!loading && !error && (
          <>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Batch ID</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Total</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Completed</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Created At</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {batches.map((batch) => (
                    <tr key={batch.batch_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-sm text-slate-700">{batch.batch_id.slice(0, 8)}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">
                        <StatusBadge status={batch.status} />
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-700">{batch.total_count}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{batch.completed_count}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{new Date(batch.created_at).toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">
                        <Button size="sm" variant="outline" onClick={() => navigate(`/batches/${batch.batch_id}`)}>
                          Review
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination currentPage={page} totalPages={pages} onPrev={goPrev} onNext={goNext} />
          </>
        )}
      </div>

      {toastMessage && (
        <div className="fixed right-4 top-4 z-50 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 shadow-lg">
          {toastMessage}
        </div>
      )}

      <UploadModal
        open={modalOpen}
        uploading={uploading}
        uploadError={uploadError}
        selectedFiles={selectedFiles}
        onOpenChange={setModalOpen}
        onSubmit={handleUploadSubmit}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={handleRemoveFile}
        onClearSelection={clearSelection}
      />
    </div>
  );
}
