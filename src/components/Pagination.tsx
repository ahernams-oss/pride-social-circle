import { useCallback, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const PAGE_SIZE = 20;

type PaginationState<T> = {
  pageItems: T[];
  currentPage: number;
  totalPages: number;
  shownFrom: number;
  shownTo: number;
  total: number;
  showPager: boolean;
  setPage: (page: number) => void;
  resetPage: () => void;
};

export function usePagination<T>(items: T[], pageSize: number = PAGE_SIZE): PaginationState<T> {
  const [page, setPageState] = useState(0);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages - 1);
  const firstIndex = currentPage * pageSize;

  const pageItems = useMemo(
    () => items.slice(firstIndex, firstIndex + pageSize),
    [items, firstIndex, pageSize],
  );

  const setPage = useCallback((next: number) => {
    setPageState(Math.max(0, next));
  }, []);

  const resetPage = useCallback(() => setPageState(0), []);

  return {
    pageItems,
    currentPage,
    totalPages,
    shownFrom: total === 0 ? 0 : firstIndex + 1,
    shownTo: Math.min(firstIndex + pageSize, total),
    total,
    showPager: total > pageSize,
    setPage,
    resetPage,
  };
}

export function PaginationControls({
  currentPage,
  totalPages,
  shownFrom,
  shownTo,
  total,
  onPage,
  className,
}: {
  currentPage: number;
  totalPages: number;
  shownFrom: number;
  shownTo: number;
  total: number;
  onPage: (page: number) => void;
  className?: string;
}) {
  if (totalPages <= 1) return null;

  const pages: (number | "gap")[] = [];
  for (let i = 0; i < totalPages; i++) {
    if (i === 0 || i === totalPages - 1 || Math.abs(i - currentPage) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== "gap") pages.push("gap");
  }

  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3 border-t p-4", className)}>
      <p className="text-xs text-muted-foreground">
        Mostrando {shownFrom}–{shownTo} de {total}
      </p>
      <div className="flex flex-wrap items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === 0}
          onClick={() => onPage(currentPage - 1)}
        >
          <ChevronLeft className="mr-1 h-4 w-4" /> Anterior
        </Button>
        {pages.map((p, i) =>
          p === "gap" ? (
            <span key={`gap-${i}`} className="px-1 text-xs text-muted-foreground">…</span>
          ) : (
            <Button
              key={p}
              variant={p === currentPage ? "default" : "ghost"}
              size="sm"
              className="h-8 w-8 p-0"
              aria-current={p === currentPage ? "page" : undefined}
              onClick={() => onPage(p)}
            >
              {p + 1}
            </Button>
          ),
        )}
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages - 1}
          onClick={() => onPage(currentPage + 1)}
        >
          Próxima <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
