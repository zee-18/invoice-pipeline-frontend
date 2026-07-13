import { CheckCircle2, Loader2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/StatusBadge';
import { InvoiceStatus } from '@/lib/status';

export interface LineItem {
  item_code: string | null;
  description: string;
  quantity: number;
  unit_price: number | null;
  amount: number;
  tax_status: string | null;
}

export interface ExtractedData {
  invoice_number: string | null;
  invoice_date: string | null;
  due_date: string | null;
  payment_terms: string | null;
  purchase_order: string | null;
  currency: string | null;
  vendor_name: string | null;
  vendor_address: string | null;
  vendor_vat_reg: string | null;
  vendor_ntn: string | null;
  vendor_strn: string | null;
  vendor_account_ref: string | null;
  customer_name: string | null;
  customer_address: string | null;
  buyer_ntn: string | null;
  buyer_strn: string | null;
  subtotal: number | null;
  tax_label: string | null;
  tax_rate: number | null;
  tax_amount: number | null;
  total: number | null;
  amount_due: string | null;
  line_items: LineItem[];
}

export interface ValidationFlag {
  field: string;
  issue: string;
  severity: string;
}

export interface Invoice {
  invoice_id: string;
  file_name: string;
  status: string;
  human_edited: boolean;
  needs_review: boolean;
  error: string | null;
  extracted_data: ExtractedData | null;
  validation_flags: ValidationFlag[];
}

export interface InvoiceCardProps {
  invoice: Invoice;
  onSave: (invoiceId: string, editedFields: ExtractedData) => Promise<void>;
  onApprove: (invoiceId: string) => Promise<void>;
  saved?: boolean;
}

function createEmptyExtractedData(): ExtractedData {
  return {
    invoice_number: null,
    invoice_date: null,
    due_date: null,
    payment_terms: null,
    purchase_order: null,
    currency: null,
    vendor_name: null,
    vendor_address: null,
    vendor_vat_reg: null,
    vendor_ntn: null,
    vendor_strn: null,
    vendor_account_ref: null,
    customer_name: null,
    customer_address: null,
    buyer_ntn: null,
    buyer_strn: null,
    subtotal: null,
    tax_label: null,
    tax_rate: null,
    tax_amount: null,
    total: null,
    amount_due: null,
    line_items: [],
  };
}

export function InvoiceCard({ invoice, onSave, onApprove, saved = false }: InvoiceCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [editedFields, setEditedFields] = useState<ExtractedData>(() => invoice.extracted_data ?? createEmptyExtractedData());
  const [isSaving, setIsSaving] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [showSaved, setShowSaved] = useState(false);

  useEffect(() => {
    setEditedFields(invoice.extracted_data ?? createEmptyExtractedData());
    // setIsExpanded(invoice.needs_review && invoice.status === InvoiceStatus.NEEDS_REVIEW);
  }, [invoice.extracted_data, invoice.needs_review, invoice.status]);

  useEffect(() => {
    if (!showSaved) return;

    const timer = window.setTimeout(() => setShowSaved(false), 3000);
    return () => window.clearTimeout(timer);
  }, [showSaved]);

  const isApproved = invoice.status === InvoiceStatus.APPROVED;
  const isFlagged = invoice.needs_review && invoice.status === InvoiceStatus.NEEDS_REVIEW;
  const isClean = !isFlagged && !isApproved;
  const inProcessing = invoice.status === InvoiceStatus.PROCESSING || invoice.status === InvoiceStatus.PENDING;

  const borderClass = isFlagged
    ? 'border-amber-400'
    : isApproved || invoice.status === InvoiceStatus.COMPLETED
      ? 'border-emerald-500'
      : 'border-slate-200';

  const handleFieldChange = (field: keyof ExtractedData, value: string | number | null) => {
    setEditedFields((current) => ({ ...current, [field]: value }));
  };

  const handleLineItemChange = (index: number, field: keyof LineItem, value: string | number | null) => {
    setEditedFields((current) => ({
      ...current,
      line_items: current.line_items.map((item, itemIndex) =>
        itemIndex === index ? ({ ...item, [field]: value } as LineItem) : item,
      ),
    }));
  };

  const handleAddLineItem = () => {
    setEditedFields((current) => ({
      ...current,
      line_items: [
        ...current.line_items,
        {
          item_code: null,
          description: '',
          quantity: 0,
          unit_price: null,
          amount: 0,
          tax_status: null,
        },
      ],
    }));
  };

  const handleRemoveLineItem = (index: number) => {
    setEditedFields((current) => ({
      ...current,
      line_items: current.line_items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(invoice.invoice_id, editedFields);
      setShowSaved(true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleApprove = async () => {
    setIsApproving(true);
    try {
      await onApprove(invoice.invoice_id);
    } finally {
      setIsApproving(false);
    }
  };

  const data = invoice.extracted_data;
  const summaryEntries = useMemo(
    () => [
      ['Vendor', data?.vendor_name ?? '—'],
      ['Total', data?.total != null ? String(data.total) : '—'],
      ['Date', data?.invoice_date ?? '—'],
    ],
    [data?.vendor_name, data?.total, data?.invoice_date],
  );

  return (
    <div className={`rounded-xl border-l-4 bg-white p-4 shadow-lg ${borderClass}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-900">{invoice.file_name}</h3>
            <StatusBadge status={invoice.status} />
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-600">
            {summaryEntries.map(([label, value]) => (
              <div key={label}>
                <span className="font-medium text-slate-700">{label}:</span> {value}
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isApproved && !isFlagged && (
            <Button variant="outline" size="sm" onClick={() => setIsExpanded((value) => !value)}>
              {isExpanded ? 'Hide details' : 'Show details'}
            </Button>
          )}
          {isFlagged && (
            <Button variant="outline" size="sm" onClick={() => setIsExpanded((value) => !value)}>
              {isExpanded ? 'Collapse' : 'Expand'}
            </Button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="mt-4 space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          {inProcessing ? (
            <div className="text-sm text-slate-600">
              This invoice is currently being processed.
            </div>
          ) : (
            <>
              <section className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Invoice Details</div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Invoice Number</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.invoice_number ?? ''}
                  onChange={(event) => handleFieldChange('invoice_number', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Invoice Date</span>
                <input
                  type="date"
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.invoice_date ?? ''}
                  onChange={(event) => handleFieldChange('invoice_date', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Due Date</span>
                <input
                  type="date"
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.due_date ?? ''}
                  onChange={(event) => handleFieldChange('due_date', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Payment Terms</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.payment_terms ?? ''}
                  onChange={(event) => handleFieldChange('payment_terms', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Purchase Order</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.purchase_order ?? ''}
                  onChange={(event) => handleFieldChange('purchase_order', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Currency</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.currency ?? ''}
                  onChange={(event) => handleFieldChange('currency', event.target.value)}
                  disabled={isApproved}
                />
              </label>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Vendor</div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm md:col-span-2">
                <span className="font-medium text-slate-700">Vendor Name</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.vendor_name ?? ''}
                  onChange={(event) => handleFieldChange('vendor_name', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm md:col-span-2">
                <span className="font-medium text-slate-700">Vendor Address</span>
                <textarea
                  rows={2}
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.vendor_address ?? ''}
                  onChange={(event) => handleFieldChange('vendor_address', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Vendor VAT Registration</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.vendor_vat_reg ?? ''}
                  onChange={(event) => handleFieldChange('vendor_vat_reg', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Vendor NTN</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.vendor_ntn ?? ''}
                  onChange={(event) => handleFieldChange('vendor_ntn', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Vendor STRN</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.vendor_strn ?? ''}
                  onChange={(event) => handleFieldChange('vendor_strn', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Vendor Account Reference</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.vendor_account_ref ?? ''}
                  onChange={(event) => handleFieldChange('vendor_account_ref', event.target.value)}
                  disabled={isApproved}
                />
              </label>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Buyer</div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Customer Name</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.customer_name ?? ''}
                  onChange={(event) => handleFieldChange('customer_name', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm md:col-span-2">
                <span className="font-medium text-slate-700">Customer Address</span>
                <textarea
                  rows={2}
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.customer_address ?? ''}
                  onChange={(event) => handleFieldChange('customer_address', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Buyer NTN</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.buyer_ntn ?? ''}
                  onChange={(event) => handleFieldChange('buyer_ntn', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Buyer STRN</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.buyer_strn ?? ''}
                  onChange={(event) => handleFieldChange('buyer_strn', event.target.value)}
                  disabled={isApproved}
                />
              </label>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Amounts
              <span className="text-slate-400">(computed)</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Subtotal</span>
                <input
                  readOnly
                  className="rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-500 outline-none"
                  value={editedFields.subtotal ?? ''}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Tax Label</span>
                <input
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.tax_label ?? ''}
                  onChange={(event) => handleFieldChange('tax_label', event.target.value)}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Tax Rate</span>
                <input
                  type="number"
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.tax_rate ?? ''}
                  onChange={(event) => handleFieldChange('tax_rate', event.target.value === '' ? null : Number(event.target.value))}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Tax Amount</span>
                <input
                  type="number"
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.tax_amount ?? ''}
                  onChange={(event) => handleFieldChange('tax_amount', event.target.value === '' ? null : Number(event.target.value))}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Total</span>
                <input
                  type="number"
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.total ?? ''}
                  onChange={(event) => handleFieldChange('total', event.target.value === '' ? null : Number(event.target.value))}
                  disabled={isApproved}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">Amount Due</span>
                <input
                  type="number"
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                  value={editedFields.amount_due ?? ''}
                  onChange={(event) => handleFieldChange('amount_due', event.target.value)}
                  disabled={isApproved}
                />
              </label>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Line Items</div>
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={handleAddLineItem}
                disabled={isApproved}
              >
                + Add Row
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-y-2 text-sm">
                <thead>
                  <tr className="text-left text-slate-600">
                    <th className="px-2 py-1">Item Code</th>
                    <th className="px-2 py-1">Description</th>
                    <th className="px-2 py-1">Qty</th>
                    <th className="px-2 py-1">Unit Price</th>
                    <th className="px-2 py-1">Amount</th>
                    <th className="px-2 py-1">Tax Status</th>
                    <th className="px-2 py-1" />
                  </tr>
                </thead>
                <tbody>
                  {editedFields.line_items.map((item, index) => (
                    <tr key={`${item.item_code ?? 'item'}-${index}`}>
                      <td className="px-2 py-1">
                        <input
                          className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-slate-500"
                          value={item.item_code ?? ''}
                          onChange={(event) => handleLineItemChange(index, 'item_code', event.target.value)}
                          disabled={isApproved}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-slate-500"
                          value={item.description}
                          onChange={(event) => handleLineItemChange(index, 'description', event.target.value)}
                          disabled={isApproved}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-slate-500"
                          value={item.quantity}
                          onChange={(event) => {
                            // Convert number text from the input back into a numeric LineItem value.
                            const nextValue = event.target.value === '' ? 0 : Number(event.target.value);
                            handleLineItemChange(index, 'quantity', nextValue);
                          }}
                          disabled={isApproved}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-slate-500"
                          value={item.unit_price ?? ''}
                          onChange={(event) => {
                            // Convert number text from the input back into a numeric LineItem value.
                            const nextValue = event.target.value === '' ? null : Number(event.target.value);
                            handleLineItemChange(index, 'unit_price', nextValue);
                          }}
                          disabled={isApproved}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-slate-500"
                          value={item.amount}
                          onChange={(event) => {
                            // Convert number text from the input back into a numeric LineItem value.
                            const nextValue = event.target.value === '' ? 0 : Number(event.target.value);
                            handleLineItemChange(index, 'amount', nextValue);
                          }}
                          disabled={isApproved}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-slate-500"
                          value={item.tax_status ?? ''}
                          onChange={(event) => handleLineItemChange(index, 'tax_status', event.target.value)}
                          disabled={isApproved}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                          onClick={() => handleRemoveLineItem(index)}
                          disabled={isApproved}
                          aria-label="Remove line item"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {isFlagged && invoice?.validation_flags?.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-slate-700">Validation flags</h4>
              <ul className="space-y-2">
                {invoice.validation_flags.map((flag, index) => (
                  <li key={`${flag.field}-${index}`} className="rounded-md border border-slate-200 bg-white p-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-700">{flag.field}</span>
                      <span className="text-slate-500">{flag.issue}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${flag.severity === 'error' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>
                        {flag.severity}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isFlagged && !isApproved && (
            <div className="mt-4 border-t border-slate-200 pt-4">
              <div className="flex flex-wrap items-center justify-end gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSave}
                  disabled={isSaving || isApproving}
                  className="border-slate-300 text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </span>
                  ) : (
                    'Save Edits'
                  )}
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleApprove}
                  disabled={isSaving || isApproving || Boolean(saved)}
                  className="bg-slate-800 text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
                >
                  {isApproving ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Approving…
                    </span>
                  ) : (
                    'Approve'
                  )}
                </Button>
                <div className={`flex items-center gap-1 text-sm text-emerald-600 transition-opacity duration-300 ${showSaved ? 'opacity-100' : 'opacity-0'}`}>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Saved</span>
                </div>
              </div>
            </div>
          )}

          {isClean && (
            <div className="text-sm text-slate-500">
              {invoice.error ? `Error: ${invoice.error}` : 'No further action required.'}
            </div>
          )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
