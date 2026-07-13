export const InvoiceStatus = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  NEEDS_REVIEW: 'needs_review',
  FAILED: 'failed',
  COMPLETED: 'completed',
  APPROVED: 'approved',
} as const;

export type InvoiceStatusValue = (typeof InvoiceStatus)[keyof typeof InvoiceStatus];
