import {NativeInput,NativeSelect,NativeButton} from "./NativeControls";
import {Search} from "lucide-react";
import "../table/record-layout.css";
import { Fragment, useEffect, useId, useRef, type ReactNode } from "react";
import { HorizontalDragScrollbar } from "./HorizontalDragScrollbar";
import { PageJump } from "./PageJump";

export interface RecordColumn<T> {
  key: string;
  label: string;
  width?: number;
  headerGroup?: string;
  childLabel?: string;
  headerFilter?: ReactNode;
  render: (row: T) => ReactNode;
  exportValue?: (row: T) => string;
  onSort?: () => void;
  sortDirection?: "asc" | "desc";
}

/** One native table owns both axes; frozen actions never escape its scrollport. */
export function RecordTable<T>({ label, columns, rows, rowKey, loading = false, empty = "没有符合条件的记录",
  actions, actionWidth, selected, onSelectedChange, onVisibleRowsChange, isSelectable, rowClassName, renderExpandedRow, rangeSelection = false, dragScrollbar = false }: {
  label: string; columns: readonly RecordColumn<T>[]; rows: readonly T[]; rowKey: (row: T) => string;
  loading?: boolean; empty?: ReactNode; actions?: (row: T) => ReactNode;
  actionWidth?: number;
  isSelectable?: (row: T) => boolean;
  rangeSelection?: boolean;
  dragScrollbar?: boolean;
  rowClassName?: (row: T) => string;
  renderExpandedRow?: (row: T) => ReactNode;
  selected?: ReadonlySet<string>; onSelectedChange?: (next: ReadonlySet<string>) => void;
  onVisibleRowsChange?: (keys: string[]) => void;
}) {
  const selectPage = useRef<HTMLInputElement>(null);
  const scrollRoot = useRef<HTMLDivElement>(null);
  const scrollId = useId();
  const visibilityHandler = useRef(onVisibleRowsChange); visibilityHandler.current = onVisibleRowsChange;
  const keys = rows.map(rowKey).join("|");
  useEffect(() => {
    const root = scrollRoot.current;
    if (!root || !visibilityHandler.current) return;
    const elements = [...root.querySelectorAll<HTMLTableRowElement>("tbody tr[data-row-key]")];
    if (typeof IntersectionObserver === "undefined") { visibilityHandler.current(elements.slice(0, 8).map(row => row.dataset.rowKey!)); return; }
    const visible = new Set<string>(); visibilityHandler.current([]);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) { const key = (entry.target as HTMLElement).dataset.rowKey!; if (entry.isIntersecting) visible.add(key); else visible.delete(key); }
      visibilityHandler.current?.([...visible]);
    }, { root, rootMargin: "120px 0px", threshold: 0 });
    elements.forEach(row => observer.observe(row));
    return () => observer.disconnect();
  }, [keys, Boolean(onVisibleRowsChange)]);
  const selectableRows = rows.filter(row => !isSelectable || isSelectable(row));
  const selectionAnchor = useRef<string | null>(null);
  const selectableKeys = selectableRows.map(rowKey);
  const selectionOrder = JSON.stringify(selectableKeys);
  useEffect(() => { selectionAnchor.current = null; }, [selectionOrder]);
  useEffect(() => { if (!selected?.size) selectionAnchor.current = null; }, [selected]);
  const checked = selectableRows.length > 0 && selectableRows.every(row => selected?.has(rowKey(row)));
  const some = selectableRows.some(row => selected?.has(rowKey(row)));
  const headerGroups: { label: string; span: number }[] = [];
  if (columns.some(c => c.headerGroup)) for (const column of columns) {
    const label = column.headerGroup ?? "";
    const previous = headerGroups[headerGroups.length - 1];
    if (previous?.label === label) previous.span += 1; else headerGroups.push({ label, span: 1 });
  }
  useEffect(() => { if (selectPage.current) selectPage.current.indeterminate = some && !checked; }, [some, checked]);
  return <><div ref={scrollRoot} id={scrollId} data-drag-scrollbar={dragScrollbar || undefined} className="ui-record-scroll" role="region" aria-label={`${label}滚动区域`} tabIndex={0} aria-busy={loading}
    data-sticky-key={columns.find(column => ["horey", "display-sku", "id"].includes(column.key))?.key} data-has-selection={Boolean(onSelectedChange)}>
    <table data-component-engine="RecordTable" className="ui-record-table" aria-label={label}>
      <thead data-grouped={headerGroups.length > 0 || undefined}>{headerGroups.length ? <tr className="ui-record-header-groups">
        {onSelectedChange ? <th aria-hidden="true" /> : null}
        {headerGroups.map((group, index) => <th key={index} scope="colgroup" colSpan={group.span}>{group.label}</th>)}
        {actions ? <th aria-hidden="true" /> : null}
      </tr> : null}<tr>
        {onSelectedChange ? <th className="ui-record-check"><NativeInput ref={selectPage} type="checkbox" aria-label="选择当前页" checked={checked}
          disabled={loading || !selectableRows.length} onChange={() => { selectionAnchor.current = null; const next = new Set(selected); selectableRows.forEach(row => { const key = rowKey(row); if (checked) next.delete(key); else next.add(key); }); onSelectedChange(next); }} /></th> : null}
        {columns.map((column,index) => <th className={index===0?"ui-record-cell-key":undefined} key={column.key} data-column={column.key} style={{ minWidth: column.width }} aria-sort={column.sortDirection === "asc" ? "ascending" : column.sortDirection === "desc" ? "descending" : undefined}>
          {column.onSort ? <NativeButton className="ui-record-sort" type="button" onClick={column.onSort} disabled={loading}>
            {column.label}<span aria-hidden="true">{column.sortDirection === "asc" ? "↑" : column.sortDirection === "desc" ? "↓" : "↕"}</span>
          </NativeButton> : column.label}{column.childLabel ? <small className="ui-record-child-label">{column.childLabel}</small> : null}
          {column.headerFilter ? <div className="ui-record-header-filter">{column.headerFilter}</div> : null}
        </th>)}
        {actions ? <th className="ui-record-actions" style={{ width: actionWidth, minWidth: actionWidth }}>操作</th> : null}
      </tr></thead>
      <tbody>{rows.map(row => { const key = rowKey(row); const expanded = renderExpandedRow?.(row); return <Fragment key={key}><tr data-row-key={key} className={[selected?.has(key) ? "is-selected" : "", rowClassName?.(row)].filter(Boolean).join(" ") || undefined}>
        {onSelectedChange ? <td className="ui-record-check">{!isSelectable || isSelectable(row) ? <NativeInput type="checkbox" aria-label={`选择 ${key}`} checked={selected?.has(key) ?? false} disabled={loading}
          onChange={event => {
            const next = new Set(selected);
            const anchor = selectionAnchor.current;
            const start = anchor == null ? -1 : selectableKeys.indexOf(anchor);
            const end = selectableKeys.indexOf(key);
            const affected = rangeSelection && (event.nativeEvent as MouseEvent).shiftKey && start >= 0
              ? selectableKeys.slice(Math.min(start, end), Math.max(start, end) + 1) : [key];
            affected.forEach(id => { if (event.target.checked) next.add(id); else next.delete(id); });
            selectionAnchor.current = key;
            onSelectedChange(next);
          }} /> : null}</td> : null}
        {columns.map((column,index) => <td className={index===0?"ui-record-cell-key":undefined} key={column.key} data-column={column.key}>{column.render(row)}</td>)}
        {actions ? <td className="ui-record-actions" style={{ width: actionWidth, minWidth: actionWidth }}><div className="ui-record-row-actions">{actions(row)}</div></td> : null}
      </tr>{expanded != null ? <tr className="ui-record-expanded"><td colSpan={columns.length + (actions ? 1 : 0) + (onSelectedChange ? 1 : 0)}>{expanded}</td></tr> : null}</Fragment>; })}
      {!rows.length ? <tr><td className="ui-record-empty" colSpan={columns.length + (actions ? 1 : 0) + (onSelectedChange ? 1 : 0)}>
        <div><Search size={28}/>{loading ? <span role="status">正在读取…</span> : empty}</div>
      </td></tr> : null}</tbody>
    </table>
  </div>{dragScrollbar ? <HorizontalDragScrollbar targetRef={scrollRoot} controls={scrollId} label={`${label}横向滚动`} /> : null}</>;
}

export function RecordPagination({ total, page, pageSize, disabled, onPageChange, onPageSizeChange }: {
  total: number | null; page: number; pageSize: number; disabled: boolean; onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}) {
  const count = total == null ? 1 : Math.max(1, Math.ceil(total / pageSize));
  const pages = [...new Set([1, page - 1, page, page + 1, count].filter(value => value > 0 && value <= count))].sort((a, b) => a - b);
  return <footer className="pagination ui-record-pagination">
    <span className="page-total" aria-label="结果总数">{total == null ? "总数待读取" : `第 ${total ? (page - 1) * pageSize + 1 : 0}–${Math.min(page * pageSize, total)} 条，共 ${total} 条`}</span>
    <nav className="page-controls" aria-label="列表分页">{onPageSizeChange ? <NativeSelect aria-label="每页条数" value={pageSize} disabled={disabled}
      onChange={event => onPageSizeChange(Number(event.target.value))}>
      {[5, 10, 20, 50, 100].map(size => <option key={size} value={size}>{size} 条 / 页</option>)}
    </NativeSelect> : <span>{pageSize} 条 / 页</span>}
      <NativeButton type="button" aria-label="上一页" disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)}>‹</NativeButton>
      {pages.map((value, index) => <span key={value}>{index > 0 && value - pages[index - 1] > 1 ? <span className="ui-record-ellipsis">…</span> : null}
        <NativeButton type="button" aria-label={`第 ${value} 页`} aria-current={value === page ? "page" : undefined} disabled={disabled} onClick={() => onPageChange(value)}>{value}</NativeButton>
      </span>)}
      <NativeButton type="button" aria-label="下一页" disabled={disabled || total == null || page >= count} onClick={() => onPageChange(page + 1)}>›</NativeButton>
      <span>共 {total == null ? "" : count} 页</span>
      <PageJump page={page} pageCount={count} disabled={disabled || total == null} onPageChange={onPageChange} label="列表跳转页码" />
    </nav>
  </footer>;
}

export function departmentCsv<T>(columns: readonly RecordColumn<T>[], rows: readonly T[]) {
  // Only strings already authorized for display enter an export. Neutralize spreadsheet formulas.
  const quote = (value: string) => `"${(/^[\s]*[=+@\-]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;
  return "\uFEFF" + [columns.map(column => quote(column.label)).join(","),
    ...rows.map(row => columns.map(column => quote(column.exportValue?.(row) ?? "")).join(","))].join("\r\n");
}

export function downloadDepartmentCsv(content: string, name: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8;" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = name; anchor.click(); URL.revokeObjectURL(url);
}
