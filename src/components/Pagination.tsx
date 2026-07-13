import { Button } from './ui/button';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}

export function Pagination({ currentPage, totalPages, onPrev, onNext }: PaginationProps) {
  return (
    <div className="mt-6 flex items-center justify-center gap-3">
      <Button variant="outline" size="sm" onClick={onPrev} disabled={currentPage <= 1}>
        Previous
      </Button>
      <span className="text-sm text-slate-600">
        Page {currentPage} of {totalPages}
      </span>
      <Button variant="outline" size="sm" onClick={onNext} disabled={currentPage >= totalPages}>
        Next
      </Button>
    </div>
  );
}
