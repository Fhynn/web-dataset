"use client";

import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { Children, ReactNode, isValidElement, useEffect, useMemo, useRef, useState } from "react";

type TableScrollAreaProps = {
  children: ReactNode;
  pageSize?: number;
  pageSizeOptions?: number[];
  pagination?: boolean;
  maxHeightClassName?: string;
  totalRows?: number;
};

function countRowsFromChildren(node: ReactNode): number {
  let count = 0;

  Children.forEach(node, (child) => {
    if (!isValidElement(child)) return;

    const props = child.props as { children?: ReactNode };
    if (child.type === "tbody") {
      count += Children.count(props.children);
      return;
    }

    count += countRowsFromChildren(props.children);
  });

  return count;
}

export function TableScrollArea({
  children,
  pageSize = 4,
  pageSizeOptions = [4, 8, 12, 20, 50],
  pagination = true,
  maxHeightClassName = "max-h-[560px]",
  totalRows,
}: TableScrollAreaProps) {
  const derivedRowCount = useMemo(
    () => totalRows ?? countRowsFromChildren(children),
    [children, totalRows],
  );
  const tableViewportRef = useRef<HTMLDivElement>(null);
  const topScrollbarRef = useRef<HTMLDivElement>(null);
  const isSyncingRef = useRef(false);
  const [scrollbarWidth, setScrollbarWidth] = useState(0);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [activePageSize, setActivePageSize] = useState(pageSize);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [hasVerticalOverflow, setHasVerticalOverflow] = useState(false);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const updateMeasurements = () => {
    const tableViewport = tableViewportRef.current;
    if (!tableViewport) return;

    const nextHasOverflow = tableViewport.scrollWidth > tableViewport.clientWidth + 1;
    const maxScrollLeft = Math.max(0, tableViewport.scrollWidth - tableViewport.clientWidth);
    const nextHasVerticalOverflow = tableViewport.scrollHeight > tableViewport.clientHeight + 1;
    const maxScrollTop = Math.max(0, tableViewport.scrollHeight - tableViewport.clientHeight);

    setScrollbarWidth(tableViewport.scrollWidth);
    setHasOverflow(nextHasOverflow);
    setCanScrollLeft(nextHasOverflow && tableViewport.scrollLeft > 1);
    setCanScrollRight(nextHasOverflow && tableViewport.scrollLeft < maxScrollLeft - 1);
    setHasVerticalOverflow(nextHasVerticalOverflow);
    setCanScrollUp(nextHasVerticalOverflow && tableViewport.scrollTop > 1);
    setCanScrollDown(nextHasVerticalOverflow && tableViewport.scrollTop < maxScrollTop - 1);
  };

  const rowCount = derivedRowCount;
  const totalPages = pagination ? Math.max(1, Math.ceil(rowCount / activePageSize)) : 1;
  const safePage = Math.min(currentPage, totalPages);
  const startRow = rowCount === 0 ? 0 : (safePage - 1) * activePageSize + 1;
  const endRow = Math.min(safePage * activePageSize, rowCount);
  const showPagination = pagination && rowCount > activePageSize;

  const scrollHorizontally = (direction: -1 | 1) => {
    const tableViewport = tableViewportRef.current;
    if (!tableViewport) return;

    tableViewport.scrollBy({
      left: direction * Math.max(280, tableViewport.clientWidth * 0.72),
      behavior: "smooth",
    });
  };

  const scrollVertically = (direction: -1 | 1) => {
    const tableViewport = tableViewportRef.current;
    if (!tableViewport) return;

    tableViewport.scrollBy({
      top: direction * Math.max(160, tableViewport.clientHeight * 0.68),
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const tableViewport = tableViewportRef.current;
    const topScrollbar = topScrollbarRef.current;
    if (!tableViewport || !topScrollbar) return;

    updateMeasurements();
    const timeout = window.setTimeout(updateMeasurements, 100);

    const resizeObserver = new ResizeObserver(updateMeasurements);
    resizeObserver.observe(tableViewport);
    if (tableViewport.firstElementChild) {
      resizeObserver.observe(tableViewport.firstElementChild);
    }

    const mutationObserver = new MutationObserver(() => {
      updateMeasurements();
    });
    mutationObserver.observe(tableViewport, { childList: true, subtree: true });

    const syncFromTable = () => {
      if (isSyncingRef.current) return;
      isSyncingRef.current = true;
      topScrollbar.scrollLeft = tableViewport.scrollLeft;
      isSyncingRef.current = false;
      updateMeasurements();
    };

    const syncFromTopScrollbar = () => {
      if (isSyncingRef.current) return;
      isSyncingRef.current = true;
      tableViewport.scrollLeft = topScrollbar.scrollLeft;
      isSyncingRef.current = false;
      updateMeasurements();
    };

    tableViewport.addEventListener("scroll", syncFromTable, { passive: true });
    topScrollbar.addEventListener("scroll", syncFromTopScrollbar, { passive: true });
    window.addEventListener("resize", updateMeasurements);

    return () => {
      window.clearTimeout(timeout);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      tableViewport.removeEventListener("scroll", syncFromTable);
      topScrollbar.removeEventListener("scroll", syncFromTopScrollbar);
      window.removeEventListener("resize", updateMeasurements);
    };
  }, []);

  useEffect(() => {
    const tableViewport = tableViewportRef.current;
    if (!tableViewport) return;

    const rows = Array.from(tableViewport.querySelectorAll<HTMLTableRowElement>("tbody tr"));
    const firstVisible = pagination ? (safePage - 1) * activePageSize : 0;
    const lastVisible = pagination ? safePage * activePageSize : rows.length;

    rows.forEach((row, index) => {
      row.style.display = index >= firstVisible && index < lastVisible ? "" : "none";
    });

    tableViewport.scrollTop = 0;
    updateMeasurements();
  }, [activePageSize, pagination, rowCount, safePage]);

  const showScrollControls = hasOverflow || hasVerticalOverflow;

  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden">
      <div
        className={
          showScrollControls
            ? "border-b border-gray-200/70 bg-[#F8FAFC] px-4 py-3"
            : "hidden"
        }
      >
        <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
            {hasOverflow ? "Horizontal scroll" : "Table scroll"}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hasOverflow ? (
              <div className="hidden text-[11px] font-semibold text-gray-400 sm:block">
                Swipe, drag, or use arrows
              </div>
            ) : null}
            {hasVerticalOverflow ? (
              <div className="hidden text-[11px] font-semibold text-gray-400 sm:block">
                Scroll down for more rows
              </div>
            ) : null}
            <div className="flex items-center gap-1">
              {hasOverflow ? (
                <>
                  <button
                    type="button"
                    onClick={() => scrollHorizontally(-1)}
                    disabled={!canScrollLeft}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-300 disabled:opacity-50"
                    aria-label="Scroll table left"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollHorizontally(1)}
                    disabled={!canScrollRight}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-300 disabled:opacity-50"
                    aria-label="Scroll table right"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              ) : null}
              {hasVerticalOverflow ? (
                <>
                  <button
                    type="button"
                    onClick={() => scrollVertically(-1)}
                    disabled={!canScrollUp}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-300 disabled:opacity-50"
                    aria-label="Scroll table up"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollVertically(1)}
                    disabled={!canScrollDown}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-300 disabled:opacity-50"
                    aria-label="Scroll table down"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>

        <div
          ref={topScrollbarRef}
          className={
            hasOverflow
              ? "h-3 max-w-full overflow-x-auto overscroll-x-contain rounded-full bg-neutral-100 [scrollbar-color:#111111_#e5e5e5] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-3 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-black [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-neutral-100"
              : "hidden"
          }
          aria-label="Top horizontal table scrollbar"
        >
          <div style={{ width: `${scrollbarWidth}px`, height: "1px" }} />
        </div>
      </div>

      <div
        ref={tableViewportRef}
        className={`${maxHeightClassName} w-full min-w-0 max-w-full overflow-auto overscroll-contain [scrollbar-color:#737373_#f5f5f5] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-3 [&::-webkit-scrollbar]:w-3 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-neutral-500 [&::-webkit-scrollbar-track]:bg-neutral-100 [&_th]:whitespace-nowrap [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10`}
        tabIndex={0}
      >
        {children}
      </div>

      {showPagination ? (
        <div className="flex flex-col gap-3 border-t border-gray-200/70 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-[12px] font-semibold text-gray-500">
            Showing {startRow}-{endRow} of {rowCount} rows
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-[12px] font-semibold text-gray-500">
              Rows
              <select
                value={activePageSize}
                onChange={(event) => {
                  setActivePageSize(Number(event.target.value));
                  setCurrentPage(1);
                }}
                className="h-8 rounded-lg border border-gray-200 bg-white px-2 text-[12px] font-bold text-gray-700 outline-none focus:border-black"
              >
                {pageSizeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
              <button
                type="button"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={safePage === 1}
                className="grid h-8 w-8 place-items-center rounded-md text-gray-700 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:text-gray-300"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-16 px-2 text-center text-[12px] font-bold text-gray-600">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                disabled={safePage === totalPages}
                className="grid h-8 w-8 place-items-center rounded-md text-gray-700 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:text-gray-300"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
