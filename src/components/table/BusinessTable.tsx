import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type SetStateAction } from 'react';
import DataEditor, { CompactSelection, GridCellKind, type DataEditorRef, type GridCell,
  type GridSelection, type Item, type Rectangle } from '@glideapps/glide-data-grid';
import { AlertCircle, Check, ChevronDown, ChevronLeft, ChevronRight, ClipboardPaste, Columns3, Copy, Filter, LoaderCircle,
  LockKeyhole, Redo2, Save, Search, Undo2, X, Download, Upload, ListChecks, MoreHorizontal } from 'lucide-react';
import { columnValueOptions, emptyFilter, hasColumnFilter, paginateRows, projectRows, updatePageSelection, type ColumnFilter, type ColumnFilters, type FilterSpec, type SortSpec } from './view';
import { HeaderFilter } from './HeaderFilter';
import { ImportDialog } from './ImportDialog';
import { ToolMenu } from './ToolMenu';
import { downloadExcel } from './excel';
import { RecordDialog, type RecordAction } from './RecordDialog';
import { PrintDialog } from './PrintDialog';
import { RecordViewsDialog, type RecordViewMode } from './RecordViewsDialog';
import { RecordCards } from './RecordCards';
import { rowActionRenderer, RowActionsMenu } from './RowActions';
import { ImageViewer } from '../modal/ImageViewer';
import './record-views.css';
import { useDraftStatus } from '../primitives/DraftBoundary';
import { useThemeMode } from '../theme/ThemeProvider';
import { getBlueGridColors, getBlueTheme } from '../../theme/blue';
import { browserStorage } from '../../adapters/browser-storage';
import { commitChild, commitChildDelete, diffChildren, validateChildren } from './children';
import { defaultTableState, readTableState, moveItem, orderRows, summarize, type TableState } from './tableTools';
import './view.css';
import './records.css';
import './compact.css';
import './tableTools.css';
import { cellKey, commitDelete, commitEdits, commitImport, createEditor, diffRows, fillEdits, isEditable, parseTsv,
  pasteEdits, readValue, redo, undo, validateRows,
  type ChildPatch, type ChildRow, type ChildTableConfig, type ColumnSpec, type DataRow, type Edit, type EditorState, type LoadResult,
  type RowPatch, type SaveResult } from './model';

export interface BusinessTableRecordContext { navigation?:ReactNode; commands?:ReactNode; filters?:ReactNode; more?:ReactNode; renderRowActions?:(id:string)=>ReactNode; imageSrc?:(id:string)=>string; imageThumbnail?:(id:string)=>string; imageField?:string; imageEmptyText?:string; onOpenRecord?:(id:string)=>void; footer?:ReactNode; empty?:ReactNode }
export interface BusinessTableProps {
  readOnly?:boolean;
  /** Edit existing main rows only; main-row creation, deletion and file import are unavailable. Child capabilities remain controlled by childConfig. */
  updateOnly?:boolean;
  /** Additional searchable text; not a display/export column. */
  searchText?: (row: DataRow) => string;
  searchPlaceholder?: string;
  initialView?: Partial<Pick<TableState, 'query' | 'filter' | 'density' | 'pageSize' | 'hiddenFields'>>;
  initialActiveRowId?:string;
  selectedKeys?:ReadonlySet<string>;
  onSelectionChange?:(keys:ReadonlySet<string>)=>void;
  isRowSelectable?:(id:string)=>boolean;
  recordContext?:BusinessTableRecordContext;
  columns: readonly ColumnSpec[];
  loadRows: () => Promise<LoadResult>;
  saveChanges: (patches: RowPatch[], children?: ChildPatch[]) => Promise<SaveResult>;
  sampleTsv?: string;
  stateKey: string;
  title?: string;
  active?: boolean;
  height?: number;
  pagination?: boolean;
  display?: 'grid' | 'cards' | 'images';
  childConfig?: ChildTableConfig;
  onDirtyChange?: (dirty: boolean) => void;
  onStateChange?: (state: TableStateSummary) => void;
  onEvent?: (event: { type: 'cell-click' | 'header-click' | 'selection' | 'saved'; rowId?: string; field?: string; ids?: string[] }) => void;
}
export interface TableStateSummary { selectedIds: string[]; rowCount: number; dirty: boolean; busy: boolean; loading: boolean; error?: string; query?: string }
export interface BusinessTableHandle {
  openImport: () => void; openPaste: () => void; openCreate: () => void; openDetails: (id?: string) => void;
  openEdit: (id?: string) => void; openDelete: (scope?: 'selected' | 'all') => void;
  openChildren: (mode?: RecordViewMode) => void; export: (scope: 'filtered' | 'selected') => Promise<void>; print: (scope: 'filtered' | 'selected') => void;
  refresh: () => Promise<void>; getRows: () => DataRow[]; getSelectedIds: () => string[]; clearSelection: () => void;
  setView: (view: { grouped?: boolean; freeze?: number; density?: number; summary?: boolean; hiddenFields?: string[]; sort?: SortSpec | null }) => void;
}
const emptyColumns: readonly ColumnSpec[] = [];

const formatNumber = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const initialSelection = (columns: readonly ColumnSpec[]): GridSelection => {
  const x = Math.max(0, columns.findIndex(isEditable));
  return {
  columns: CompactSelection.empty(), rows: CompactSelection.empty(),
  current: { cell: [x, 0], range: { x, y: 0, width: 1, height: 1 }, rangeStack: [] },
  };
};
const toColumnLabel = (n: number): string => n < 26 ? String.fromCharCode(65 + n) : toColumnLabel(Math.floor(n / 26) - 1) + toColumnLabel(n % 26);
interface SelectionState { key: string; value: GridSelection; anchor?: { id: string; field: string } }

export const BusinessTable = forwardRef<BusinessTableHandle, BusinessTableProps>(function BusinessTable({ initialActiveRowId, readOnly=false, updateOnly=false, searchText, searchPlaceholder='搜索…', initialView: viewDefaults, selectedKeys, onSelectionChange, isRowSelectable, recordContext, columns, loadRows, saveChanges, sampleTsv = '', stateKey, title = '业务数据表', active = true, height = 485, pagination = true, display: initialDisplay, childConfig, onDirtyChange, onStateChange, onEvent }, ref) {
  const mode = useThemeMode(), colors = getBlueTheme(mode), gridTheme = useMemo(() => getBlueGridColors(mode), [mode]);
  const childColumns = childConfig?.columns ?? emptyColumns;
  const ownerId = useId(), owner = useRef<HTMLDivElement>(null);
  const [initialView] = useState(() => {
    const restored = readTableState(browserStorage, stateKey, columns);
    const imageField = recordContext?.imageField;
    if (imageField) {
      try {
        const saved = JSON.parse(browserStorage.getItem(stateKey) ?? 'null');
        if (!Array.isArray(saved?.view?.order) || !saved.view.order.includes(imageField)) {
          restored.order = [imageField, ...restored.order.filter(field => field !== imageField)];
        }
      } catch { /* Invalid preferences already use readTableState defaults. */ }
    }
    return { ...restored, ...viewDefaults };
  });
  const [display,setDisplay] = useState<'grid'|'cards'|'images'>(initialDisplay??initialView.display);
  useEffect(()=>{if(initialDisplay)setDisplay(initialDisplay);},[initialDisplay]);
  const [rowMenu,setRowMenu] = useState<{id:string;anchor:Rectangle;trigger?:HTMLElement}|null>(null);
  const [previewId,setPreviewId] = useState<string|null>(null);
  const [loading, setLoading] = useState(true);
  const [editor, setEditor] = useState<EditorState>(() => createEditor([]));
  const current = useRef(editor);
  const [baseline, setBaseline] = useState<DataRow[]>([]);
  const [baselineChildren, setBaselineChildren] = useState<ChildRow[]>([]);
  const [selectionState, setSelectionState] = useState<SelectionState>({ key: '', value: initialSelection(columns) });
  useEffect(()=>{if(initialActiveRowId)setSelectionState({key:'',value:initialSelection(columns),anchor:{id:initialActiveRowId,field:columns[0]?.field||''}});},[initialActiveRowId]);
  const [query, setQuery] = useState(initialView.query);
  const [filter, setFilter] = useState<FilterSpec>(initialView.filter);
  const [columnFilters, setColumnFilters] = useState<ColumnFilters>(initialView.columnFilters);
  const [headerMenu, setHeaderMenu] = useState<{ field: string; anchor: { x: number; y: number; width: number; height: number } } | null>(null);
  const [selectedIds, setSelectedIdsInternal] = useState<Set<string>>(() => new Set(selectedKeys??initialView.selectedIds));
  const selectedLatest=useRef(selectedIds);selectedLatest.current=selectedIds;
  const selectionCallbacks=useRef({onSelectionChange,isRowSelectable});selectionCallbacks.current={onSelectionChange,isRowSelectable};
  const setSelectedIds=useCallback((value:SetStateAction<Set<string>>)=>{const previous=selectedLatest.current;let next=typeof value==='function'?value(previous):value;if(selectionCallbacks.current.isRowSelectable)next=new Set([...next].filter(selectionCallbacks.current.isRowSelectable));if(next.size===previous.size&&[...next].every(k=>previous.has(k)))return;selectedLatest.current=next;setSelectedIdsInternal(next);selectionCallbacks.current.onSelectionChange?.(next);},[]);
  const externalSelection=selectedKeys?[...selectedKeys].sort().join('\u0000'):undefined;
  useEffect(()=>{if(selectedKeys){const next=new Set(selectedKeys);selectedLatest.current=next;setSelectedIdsInternal(next);}},[externalSelection]);
  useEffect(() => {
    if (loading||selectedKeys) return;
    const validIds = new Set(editor.rows.map(row => row.id));
    setSelectedIds(previous => {
      const next = new Set([...previous].filter(id => validIds.has(id)));
      return next.size === previous.size ? previous : next;
    });
  }, [editor.rows, loading]);
  const [bulkField, setBulkField] = useState(() => columns.find(column => column.field === 'status' && isEditable(column))?.field ?? columns.find(isEditable)?.field ?? '');
  const [bulkValue, setBulkValue] = useState(() => columns.find(column => column.field === 'status')?.options?.[0] ?? '');
  const [sort, setSort] = useState<SortSpec | null>(initialView.sort);
  const [page, setPage] = useState(initialView.page);
  const [pageSize, setPageSize] = useState(initialView.pageSize);
  const [hiddenFields, setHiddenFields] = useState<string[]>(initialView.hiddenFields);
  const [widths, setWidths] = useState<Record<string, number>>(initialView.widths);
  const [columnOrder, setColumnOrder] = useState(initialView.order);
  const [rowOrder, setRowOrder] = useState(initialView.rowOrder);
  const [grouped, setGrouped] = useState(initialView.grouped);
  const [freeze, setFreeze] = useState(initialView.freeze);
  const [density, setDensity] = useState(initialView.density);
  const [summary, setSummary] = useState(initialView.summary);
  const [summaryScope, setSummaryScope] = useState('filtered');
  const [exportFields, setExportFields] = useState(initialView.exportFields);
  const [autoRefresh, setAutoRefresh] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const refreshingRef = useRef(false);
  const [recordAction, setRecordAction] = useState<RecordAction | null>(null);
  const [printScope, setPrintScope] = useState<'filtered' | 'selected' | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [jump, setJump] = useState('');
  const [exampleMode, setRecordViewMode] = useState<RecordViewMode | null>(null);
  const exampleEditing = useRef(false);
  const setExampleEditing = useCallback((editing: boolean) => { exampleEditing.current = editing; }, []);
  useEffect(() => {
    if (!expanded) return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !document.querySelector('dialog[open]')) setExpanded(false); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [expanded]);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [notice, setNotice] = useState({ type: 'info', text: '选中单元格，即可开始编辑。' });
  const [pasteOpen, setPasteOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteError, setPasteError] = useState('');
  const [showErrors, setShowErrors] = useState(true);
  const [receipt, setReceipt] = useState<RowPatch[] | null>(null);
  const [childReceipt, setChildReceipt] = useState<ChildPatch[]>([]);
  const [draft, setDraft] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const grid = useRef<DataEditorRef>(null);
  const skipDraftCommit = useRef(false);

  const replaceEditor = useCallback((next: EditorState) => {
    current.current = next;
    setEditor(next);
  }, []);

  useEffect(() => {
    let canceled = false;
    loadRows().then(result => {
      if (canceled) return;
      replaceEditor(createEditor(result.rows, result.children));
      setBaseline(result.rows); setBaselineChildren(result.children ?? []); setSavedAt(result.savedAt); setLoading(false);
    }).catch(error => {
      if (!canceled) { setLoadError(String(error.message ?? error)); setLoading(false); }
    });
    return () => { canceled = true; };
  }, [loadRows, replaceEditor]);

  const patches = useMemo(() => diffRows(editor.rows, baseline, columns), [editor.rows, baseline, columns]);
  const childPatches = useMemo(() => diffChildren(editor.children, baselineChildren, baseline, childColumns), [editor.children, baselineChildren, baseline, childColumns]);
  const childErrors = useMemo(() => validateChildren(editor.children, editor.rows, childColumns), [editor.children, editor.rows, childColumns]);
  const dirtyChildIds = useMemo(() => new Set(childPatches.map(patch => patch.id)), [childPatches]);
  const hasChanges = patches.length > 0 || childPatches.length > 0;
  useDraftStatus(hasChanges);
  useEffect(() => { onDirtyChange?.(hasChanges); }, [hasChanges, onDirtyChange]);
  const deletedCount = patches.filter(patch => patch.kind === 'delete').length;
  const dirty = useMemo(() => new Set(patches.flatMap(patch => Object.keys(patch.changes).map(field => cellKey(patch.id, field)))), [patches]);
  const errors = useMemo(() => validateRows(editor.rows, columns), [editor.rows, columns]);
  const orderedColumns = useMemo(() => [...columnOrder, ...columns.map(column => column.field).filter(field => !columnOrder.includes(field))].flatMap(field => columns.find(column => column.field === field) ?? []), [columns, columnOrder]);
  const visibleColumns = useMemo(() => orderedColumns.filter(column => !hiddenFields.includes(column.field)), [orderedColumns, hiddenFields]);
  const orderedRows = useMemo(() => orderRows(editor.rows, rowOrder), [editor.rows, rowOrder]);
  const filteredRows = useMemo(() => projectRows(orderedRows, columns, query, filter, sort, columnFilters, searchText), [orderedRows, columns, query, filter, sort, columnFilters, searchText]);
  const pageView = useMemo(() => paginateRows(filteredRows, page, pagination ? pageSize : Math.max(1, filteredRows.length)), [filteredRows, page, pageSize, pagination]);
  const pageRows = pageView.rows;
  useEffect(() => { if (!loading && page !== pageView.page) setPage(pageView.page); }, [page, pageView.page, loading]);
  useEffect(() => {
    if (loading) return;
    try { localStorage.setItem(stateKey, JSON.stringify({ schema: 1, view: { query, filter, columnFilters, sort, page: pageView.page, pageSize, hiddenFields, widths, order: columnOrder, rowOrder, selectedIds: [...selectedIds], grouped, freeze, density, summary, exportFields, display } })); }
    catch { /* A full or disabled browser store must not prevent editing. */ }
  }, [loading, stateKey, query, filter, columnFilters, sort, pageView.page, pageSize, hiddenFields, widths, columnOrder, rowOrder, selectedIds, grouped, freeze, density, summary, exportFields, display]);
  const blocked = saving || refreshing;
  useEffect(() => { onStateChange?.({ selectedIds: [...selectedIds], rowCount: editor.rows.length, dirty: hasChanges, busy: blocked, loading, error: loadError, query }); }, [selectedIds, editor.rows.length, hasChanges, blocked, loading, loadError, onStateChange, query]);
  const modalOpen = !!(recordAction || printScope || importOpen || pasteOpen || headerMenu || exampleMode || rowMenu || previewId);
  const changeModalOpen = !!(recordAction || printScope || importOpen || pasteOpen || headerMenu);
  const changesText = [patches.length ? patches.length + ' 行 · ' + dirty.size + ' 处未保存' + (deletedCount ? ' · 删除 ' + deletedCount + ' 条' : '') : '', childPatches.length ? '子项 ' + childPatches.length + ' 处未保存' : ''].filter(Boolean).join(' · ') || '所有更改已保存';
  const aggregateRows = summaryScope === 'page' ? pageRows : summaryScope === 'selected' ? editor.rows.filter(row => selectedIds.has(row.id)) : filteredRows;
  const aggregates = useMemo(() => summarize(aggregateRows, columns), [aggregateRows, columns]);
  const exportColumns = orderedColumns.filter(column => column.field!==recordContext?.imageField && exportFields.includes(column.field));
  const scopedRows = (scope: 'filtered' | 'selected') => scope === 'filtered' ? filteredRows : projectRows(orderedRows, columns, '', emptyFilter(), sort).filter(row => selectedIds.has(row.id));
  const viewKey = JSON.stringify([pageView.page, pageRows.map(row => row.id), visibleColumns.map(column => column.field)]);
  useEffect(()=>{setRowMenu(null);},[viewKey,display]);
  const imageLabelColumn=visibleColumns.find(column=>column.field!==recordContext?.imageField)??columns.find(column=>column.field!==recordContext?.imageField);
  const rowImages=filteredRows.map(row=>({id:row.id,src:recordContext?.imageSrc?.(row.id)||childConfig?.imageSrc?.(row)||'',alt:imageLabelColumn?String(readValue(row,imageLabelColumn)):row.id})).filter(image=>!!image.src);
  const previewIndex=rowImages.findIndex(image=>image.id===previewId);
  // Remap the active cell by identity whenever the view order or column visibility changes.
  const cellSelection = useMemo<GridSelection>(() => {
    if (!pageRows.length) return { columns: CompactSelection.empty(), rows: CompactSelection.empty() };
    if (selectionState.key === viewKey) return selectionState.value;
    const y = pageRows.findIndex(row => row.id === selectionState.anchor?.id);
    const x = visibleColumns.findIndex(column => column.field === selectionState.anchor?.field);
    return y >= 0 && x >= 0 ? { columns: CompactSelection.empty(), rows: CompactSelection.empty(),
      current: { cell: [x, y], range: { x, y, width: 1, height: 1 }, rangeStack: [] } } : initialSelection(visibleColumns);
  }, [viewKey, selectionState, pageRows, visibleColumns]);
  const selectedPageIndices = useMemo(() => {
    let indices = CompactSelection.empty();
    pageRows.forEach((row, index) => { if (selectedIds.has(row.id)) indices = indices.add(index); });
    return indices;
  }, [pageRows, selectedIds]);
  const pageSelectionInput = <input type="checkbox" aria-label="选择当前页记录" disabled={blocked || !pageRows.length} checked={pageRows.length > 0 && selectedPageIndices.length === pageRows.length} ref={element => { if (element) element.indeterminate = selectedPageIndices.length > 0 && selectedPageIndices.length < pageRows.length; }} onChange={event => { const checked = event.target.checked; setSelectedIds(previous => updatePageSelection(previous, pageRows, checked ? pageRows.map((_, index) => index) : [])); }} />;
  const selection = useMemo(() => ({ ...cellSelection, rows: selectedPageIndices }), [cellSelection, selectedPageIndices]);
  const setSelection = (value: GridSelection) => {
    if (savingRef.current || refreshingRef.current) return;
    if (!value.rows.equals(selectedPageIndices)) setSelectedIds(previous => updatePageSelection(previous, pageRows, value.rows));
    if (!value.rows.equals(selectedPageIndices)) onEvent?.({ type: 'selection', ids: [...updatePageSelection(selectedIds, pageRows, value.rows)] });
    const cell = value.current?.cell;
    const row = cell ? pageRows[cell[1]] : undefined, column = cell ? visibleColumns[cell[0]] : undefined;
    setSelectionState({ key: viewKey, value: { ...value, rows: CompactSelection.empty() }, anchor: row && column ? { id: row.id, field: column.field } : undefined });
  };
  const resetFilters = () => { setQuery(''); setFilter(emptyFilter()); setColumnFilters({}); setPage(1); };
  const resetView = () => {
    const defaults = defaultTableState(columns);
    setDisplay(initialDisplay??'grid'); resetFilters(); setSort(null); setPageSize(10); setWidths({}); setHiddenFields([]); setColumnOrder(defaults.order);
    setRowOrder([]); setGrouped(false); setFreeze(1); setDensity(40); setSummary(true); setExportFields(defaults.exportFields); setSelectedIds(new Set()); setAutoRefresh(0);
    setNotice({ type: 'info', text: '已恢复默认表格视图。' });
  };
  const writeColumnFilter = (field: string, next?: ColumnFilter) => {
    setColumnFilters(previous => { const updated = { ...previous }; if (hasColumnFilter(next)) updated[field] = next!; else delete updated[field]; return updated; });
    setPage(1);
  };
  const updateFilter = (next: FilterSpec) => { setFilter(next); setPage(1); };
  const cycleSort = (field: string) => {
    setSort(previous => previous?.field !== field ? { field, direction: 'asc' }
      : previous.direction === 'asc' ? { field, direction: 'desc' } : null);
    setPage(1);
  };
  const filterColumn = columns.find(column => column.field === filter.field);
  const activeColumnFilters = Object.entries(columnFilters).filter(([, value]) => hasColumnFilter(value));
  const headerColumn = columns.find(column => column.field === headerMenu?.field);
  const headerOptions = useMemo(() => {
    if (!headerMenu) return [];
    const column = columns.find(column => column.field === headerMenu.field);
    if (!column) return [];
    const others = { ...columnFilters }; delete others[column.field];
    return columnValueOptions(projectRows(editor.rows, columns, query, filter, null, others, searchText), column, columnFilters[column.field]?.values);
  }, [headerMenu, columnFilters, editor.rows, columns, query, filter, searchText]);
  const selectedFilteredCount = filteredRows.filter(row => selectedIds.has(row.id)).length;
  const selectedOutsideCount = selectedIds.size - selectedFilteredCount;
  const bulkColumn = columns.find(column => column.field === bulkField);
  const activeCell = selection.current?.cell;
  const activeRow = activeCell ? pageRows[activeCell[1]] : undefined;
  const activeColumn = activeCell ? visibleColumns[activeCell[0]] : undefined;
  const activeValue = activeRow && activeColumn ? String(readValue(activeRow, activeColumn)) : '';
  const activeEditable = !!activeColumn && isEditable(activeColumn) && !blocked && !readOnly;
  const activeLabel = activeCell ? `${toColumnLabel(activeCell[0])}${pageView.offset + activeCell[1] + 1}` : '—';
  const activeError = activeRow && activeColumn ? errors.get(cellKey(activeRow.id, activeColumn.field)) : undefined;

  useEffect(() => { setDraft(activeValue); }, [activeValue, activeLabel, activeRow?.id, activeColumn?.field]);
  useEffect(() => {
    const element = dialog.current;
    if (pasteOpen && element && !element.open) element.showModal();
    else if (!pasteOpen && element?.open) element.close();
  }, [pasteOpen]);

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (hasChanges) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [hasChanges]);

  const apply = useCallback((edits: readonly Edit[], label: string) => {
    if (readOnly || savingRef.current || refreshingRef.current) return;
    try {
      const previous = current.current;
      const next = commitEdits(previous, edits, columns, label);
      replaceEditor(next);
      if (next !== previous) setNotice({ type: 'info', text: `${label} · 修改 ${next.past.at(-1)!.changes.length} 个单元格` });
    } catch (error) { setNotice({ type: 'error', text: (error as Error).message }); }
  }, [columns, replaceEditor, readOnly]);

  const doUndo = useCallback(() => {
    if (savingRef.current || refreshingRef.current || !current.current.past.length) return;
    const label = current.current.past.at(-1)!.label;
    replaceEditor(undo(current.current));
    setNotice({ type: 'info', text: `已撤销：${label}` });
  }, [replaceEditor]);
  const doRedo = useCallback(() => {
    if (savingRef.current || refreshingRef.current || !current.current.future.length) return;
    const label = current.current.future.at(-1)!.label;
    replaceEditor(redo(current.current));
    setNotice({ type: 'info', text: `已重做：${label}` });
  }, [replaceEditor]);

  const save = useCallback(async () => {
    if (readOnly || savingRef.current || refreshingRef.current || changeModalOpen || exampleEditing.current) return;
    const changes = diffRows(current.current.rows, baseline, columns);
    const children = diffChildren(current.current.children, baselineChildren, baseline, childColumns);
    if (!changes.length && !children.length) return;
    if (validateRows(current.current.rows, columns).size || validateChildren(current.current.children, current.current.rows, childColumns).size) {
      setShowErrors(true);
      setNotice({ type: 'error', text: '请先修正标红的单元格，再批量保存。' });
      return;
    }
    savingRef.current = true; setSaving(true);
    try {
      const result = await saveChanges(changes, children);
      setBaseline(result.rows); setBaselineChildren(result.children ?? []); replaceEditor(createEditor(result.rows, result.children));
      setSavedAt(result.savedAt); setReceipt(changes); setChildReceipt(children);
      onEvent?.({ type: 'saved' });
      setNotice({ type: 'success', text: changes.length ? `已批量保存 ${changes.length} 条记录${children.length ? ' · ' + children.length + ' 个子项' : ''} · ${changes.reduce((sum, change) => sum + Object.keys(change.changes).length, 0)} 个单元格` : `已批量保存 ${children.length} 个子项，与主表版本同步更新。` });
    } catch (error) { setNotice({ type: 'error', text: `保存失败：${(error as Error).message}` }); }
    finally { savingRef.current = false; setSaving(false); }
  }, [baseline, baselineChildren, columns, childColumns, replaceEditor, saveChanges, changeModalOpen, onEvent, readOnly]);

  const refresh = useCallback(async () => {
    if (savingRef.current || refreshingRef.current || modalOpen || diffRows(current.current.rows, baseline, columns).length || diffChildren(current.current.children, baselineChildren, baseline, childColumns).length) return;
    refreshingRef.current = true; setRefreshing(true);
    try {
      const result = await loadRows();
      setBaseline(result.rows); setBaselineChildren(result.children ?? []); replaceEditor(createEditor(result.rows, result.children)); setSavedAt(result.savedAt);
      setNotice({ type: 'success', text: '已刷新数据，筛选与视图设置已保留。' });
    } catch (error) { setNotice({ type: 'error', text: '刷新失败：' + (error as Error).message }); }
    finally { refreshingRef.current = false; setRefreshing(false); }
  }, [baseline, baselineChildren, columns, childColumns, loadRows, modalOpen, replaceEditor]);
  useEffect(() => {
    if (!autoRefresh || loading || hasChanges || modalOpen || saving) return;
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible' && !document.activeElement?.closest('input, textarea, select, [contenteditable="true"]')) void refresh(); }, autoRefresh * 1000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, loading, hasChanges, modalOpen, saving, refresh]);
  const openNewRecord = () => {
    if(readOnly||updateOnly)return;
    const row: DataRow = { id: '', version: 0 };
    for (const column of columns.filter(isEditable)) row[column.field] = column.options?.[0] ?? (column.type === 'number' ? 0 : '');
    setRecordAction({ mode: 'new', row });
  };

  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target as HTMLElement;
      const otherOwner = target.closest('[data-table-owner]');
      if (otherOwner && otherOwner.getAttribute('data-table-owner') !== ownerId || target.closest('dialog') && !owner.current?.contains(target)) return;
      const inInput = target.closest('input, textarea, select, [contenteditable="true"]');
      const key = event.key.toLowerCase();
      if (key === 's') {
        event.preventDefault();
        if (inInput) { setNotice({ type: 'info', text: '请先按 Enter 结束单元格输入，再保存。' }); return; }
        void save();
      } else if (!inInput && !changeModalOpen && !exampleEditing.current && (key === 'z' || key === 'y')) {
        event.preventDefault(); event.stopPropagation();
        if (key === 'y' || event.shiftKey) doRedo(); else doUndo();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [doRedo, doUndo, changeModalOpen, save, active, ownerId]);

  const commitDraft = () => {
    if (skipDraftCommit.current) { skipDraftCommit.current = false; return; }
    if (activeRow && activeColumn && activeEditable && draft !== activeValue) {
      apply([{ rowId: activeRow.id, field: activeColumn.field, value: draft }], '编辑单元格');
    }
  };

  const paste = (target: Item, values: readonly (readonly string[])[]) => {
    if (savingRef.current || refreshingRef.current) return false;
    try { apply(pasteEdits(pageRows, visibleColumns, target, values), '批量粘贴'); }
    catch (error) { setNotice({ type: 'error', text: (error as Error).message }); }
    return false; // The application owns the batch; never emit one edit per pasted cell.
  };

  const exportScope = async (scope: 'filtered' | 'selected') => {
    if (exporting) return;
    const records = scopedRows(scope);
    if (!records.length || !exportColumns.length) return;
    setExporting(true);
    try { await downloadExcel(records, exportColumns, scope === 'filtered' ? '筛选结果' : '勾选记录', title); setNotice({ type: 'success', text: `已导出 ${records.length} 条${scope === 'filtered' ? '筛选结果' : '勾选记录'}` }); }
    catch (error) { setNotice({ type: 'error', text: `导出失败：${(error as Error).message}` }); }
    finally { setExporting(false); }
  };
  useImperativeHandle(ref, () => ({
    openImport: () => { if (!blocked&&!readOnly&&!updateOnly) setImportOpen(true); }, openPaste: () => { if (!blocked&&!readOnly) { setPasteText(''); setPasteError(''); setPasteOpen(true); } },
    openCreate: () => { if (!blocked) openNewRecord(); },
    openDetails: id => { const row = id ? current.current.rows.find(row => row.id === id) : activeRow; if(row&&!blocked){if(readOnly)recordContext?.onOpenRecord?.(row.id);else setRecordAction({mode:'detail',row});} },
    openEdit: id => { const row = id ? current.current.rows.find(row => row.id === id) : activeRow; if (row && !blocked&&!readOnly) setRecordAction({ mode: 'edit', row }); },
    openDelete: (scope = 'selected') => { if (blocked||readOnly||updateOnly) return; const ids = current.current.rows.filter(row => scope === 'all' || selectedIds.has(row.id)).map(row => row.id); if (ids.length) setRecordAction({ mode: 'delete', ids, scope }); },
    openChildren: (mode = 'child') => { if (childConfig && !blocked) setRecordViewMode(mode); }, export: exportScope, print: scope => { if (exportColumns.length && scopedRows(scope).length) setPrintScope(scope); },
    refresh, getRows: () => current.current.rows, getSelectedIds: () => [...selectedIds], clearSelection: () => setSelectedIds(new Set()),
    setView: view => { if (view.grouped !== undefined) setGrouped(view.grouped); if (view.freeze !== undefined) setFreeze(view.freeze); if (view.density !== undefined) setDensity(view.density); if (view.summary !== undefined) setSummary(view.summary); if (view.hiddenFields) setHiddenFields(view.hiddenFields.length < columns.length ? view.hiddenFields : []); if ('sort' in view) setSort(view.sort ?? null); },
  }));

  const getCellContent = useCallback(([x, y]: Item): GridCell => {
    const row = pageRows[y], column = visibleColumns[x];
    if(row&&x===visibleColumns.length&&recordContext?.renderRowActions)return {kind:GridCellKind.Custom,allowOverlay:false,readonly:true,copyData:'操作',data:{kind:'record-actions'}};
    if (!row || !column) return { kind: GridCellKind.Loading, allowOverlay: false };
    if(column.field===recordContext?.imageField){const src=recordContext.imageThumbnail?.(row.id)||recordContext.imageSrc?.(row.id)||'';return src?{kind:GridCellKind.Image,allowOverlay:false,readonly:true,data:[src]}:{kind:GridCellKind.Text,allowOverlay:false,readonly:true,data:'',displayData:'—'};}
    const value = readValue(row, column), key = cellKey(row.id, column.field);
    const error = errors.has(key), changed = dirty.has(key);
    return {
      kind: GridCellKind.Text, allowOverlay: isEditable(column) && !blocked && !readOnly,
      readonly: readOnly || !isEditable(column) || blocked,
      data: String(value), displayData: column.type === 'number' && typeof value === 'number' ? formatNumber.format(value) : String(value),
      contentAlign: column.type === 'number' ? 'right' : 'left',
      themeOverride: error ? { bgCell: colors.dangerSoft, textDark: colors.danger }
        : changed ? { bgCell: colors.primarySoft, textDark: colors.primary }
        : !isEditable(column) ? { bgCell: colors.subtle, textDark: colors.textMuted } : undefined,
    };
  }, [pageRows, visibleColumns, dirty, errors, blocked, colors, readOnly, !!recordContext?.renderRowActions, recordContext?.imageField, recordContext?.imageThumbnail, recordContext?.imageSrc]);

  const gridColumns = useMemo(() => [...visibleColumns.map(column => ({
    id: column.field, title: column.title + (sort?.field === column.field ? sort.direction === 'asc' ? ' ↑' : ' ↓' : '') + (hasColumnFilter(columnFilters[column.field]) ? ' •' : ''), width: widths[column.field] ?? column.width,
    hasMenu: true,
    group: grouped ? column.group ?? '其他信息' : undefined,
    themeOverride: { ...(column.headerEmphasis ? { textHeader: colors.primary, headerFontStyle: '600 12px' } : {}), ...(hasColumnFilter(columnFilters[column.field]) ? { textHeader: colors.primary, bgHeader: colors.primarySoft } : {}) },
    icon: !isEditable(column) ? 'headerCode' : column.type === 'number' ? 'headerNumber' : 'headerString',
  })), ...(recordContext?.renderRowActions?[{id:'__row_actions',title:'操作',width:100,hasMenu:false,group:grouped?'操作':undefined}]:[])], [visibleColumns, widths, sort, columnFilters, grouped, colors, !!recordContext?.renderRowActions]);

  const errorEntries = [...errors.entries()].map(([key, message]) => {
    const [id, field] = JSON.parse(key) as [string, string];
    return { id, field, message, title: columns.find(column => column.field === field)?.title };
  });
  const focusError = (id: string, field: string) => {
    const unfiltered = projectRows(orderedRows, columns, '', emptyFilter(), sort);
    const index = unfiltered.findIndex(row => row.id === id);
    setQuery(''); setFilter(emptyFilter()); setColumnFilters({}); setHiddenFields(previous => previous.filter(hidden => hidden !== field));
    setPage(Math.floor(index / pageSize) + 1);
    setSelectionState({ key: '', value: initialSelection(columns), anchor: { id, field } });
    setNotice({ type: 'info', text: `已清除筛选并定位 ${id} · ${columns.find(column => column.field === field)?.title}` });
  };

  if (loading) return <div className="loading-state"><LoaderCircle className="spin" /> 正在加载表格…</div>;
  if (loadError) return <div className="load-error" role="alert"><AlertCircle />{loadError}<button onClick={() => location.reload()}>重新加载</button></div>;

  return <div ref={owner} className="business-table-root" data-component-engine="BusinessTable" data-renderer="glide-canvas" data-readonly={readOnly} data-table-owner={ownerId}>
    <section className={'table-card' + (expanded ? ' expanded-table' : '')} aria-label={title.endsWith('表') ? title + '格' : title + '表格'}>
      <div className="table-title-row">
        <div className="table-title">{recordContext?.navigation||<h2>{title}</h2>}<span className="count-badge">{editor.rows.length} 条</span>{display !== 'grid' && <label className="compact-page-select">{pageSelectionInput}本页全选</label>}<span className="compact-selected" data-testid="record-selection-count">已选 {selectedIds.size} 条记录</span></div>
        {!readOnly && <span className={'change-state ' + (hasChanges ? 'has-changes' : '')} data-testid="dirty-status" title={changesText}><span />{changesText}</span>}
      </div>
      <div className="compact-toolbar" data-testid="compact-toolbar">
        <label className="table-view-switch">视图<select aria-label="显示视图" value={display} disabled={blocked} onChange={event=>setDisplay(event.target.value as typeof display)}><option value="grid">表格</option><option value="cards">卡片</option><option value="images">图片</option></select></label>
        <label className="grid-search"><Search size={15} /><input aria-label="搜索表格" value={query} placeholder={searchPlaceholder} disabled={blocked} onChange={event => { setQuery(event.target.value); setPage(1); }} />{query && <button aria-label="清除搜索" onClick={() => { setQuery(''); setPage(1); }}><X size={13} /></button>}</label>
        {!readOnly && <button className="icon-button" aria-label="撤销" title="撤销 Ctrl / ⌘ + Z" disabled={!editor.past.length || blocked} onClick={doUndo}><Undo2 size={16} /></button>}
        {!readOnly && <button className="icon-button" aria-label="重做" title="重做 Ctrl / ⌘ + Shift + Z" disabled={!editor.future.length || blocked} onClick={doRedo}><Redo2 size={16} /></button>}
        {!readOnly && <button className="icon-button" aria-label="粘贴数据" title="批量粘贴" disabled={readOnly || blocked || !pageRows.length || !visibleColumns.some(isEditable)} onClick={() => { setPasteText(''); setPasteError(''); setPasteOpen(true); }}><ClipboardPaste size={16} /></button>}
        <ToolMenu label="筛选" icon={<Filter size={15} />} badge={activeColumnFilters.length + (filter.value.trim() ? 1 : 0)} disabled={blocked}>
          {recordContext?.filters&&<div className="business-record-filters">{recordContext.filters}</div>}<div className="popup-heading">字段筛选</div><fieldset className="filter-panel" disabled={blocked}>
            <label>筛选字段<select aria-label="筛选字段" value={filter.field} onChange={event => { const column = columns.find(column => column.field === event.target.value); updateFilter({ field: event.target.value, operator: column?.options ? 'eq' : column?.type === 'number' ? 'gte' : 'contains', value: '' }); }}>{columns.map(column => <option key={column.field} value={column.field}>{column.title}</option>)}</select></label>
            <label>条件<select aria-label="筛选条件" value={filter.operator} onChange={event => updateFilter({ ...filter, operator: event.target.value as FilterSpec['operator'] })}>{!filterColumn?.options && filterColumn?.type !== 'number' && <option value="contains">包含</option>}<option value="eq">等于</option>{filterColumn?.type === 'number' && <><option value="gte">大于或等于</option><option value="lte">小于或等于</option></>}</select></label>
            <label className="filter-value">筛选值{filterColumn?.options ? <select aria-label="筛选值" value={filter.value} onChange={event => updateFilter({ ...filter, value: event.target.value })}><option value="">全部</option>{filterColumn.options.map(option => <option key={option}>{option}</option>)}</select> : <input aria-label="筛选值" type={filterColumn?.type === 'number' ? 'number' : 'text'} placeholder="输入筛选值" value={filter.value} onChange={event => updateFilter({ ...filter, value: event.target.value })} />}</label>
          </fieldset>
          {activeColumnFilters.length > 0 && <div className="column-filter-chips">{activeColumnFilters.map(([field]) => <button key={field} aria-label={'清除' + columns.find(column => column.field === field)?.title + '筛选'} onClick={() => writeColumnFilter(field)}>{columns.find(column => column.field === field)?.title}<X size={11} /></button>)}</div>}
          <button className="popup-action" disabled={!query && !filter.value && !activeColumnFilters.length} onClick={resetFilters}>清除筛选</button>
        </ToolMenu>
        <label className="sort-control"><select aria-label="排序字段" disabled={blocked} value={sort?.field ?? ''} onChange={event => { setSort(event.target.value ? { field: event.target.value, direction: 'asc' } : null); setPage(1); }}><option value="">原始顺序</option>{columns.map(column => <option key={column.field} value={column.field}>{column.title}</option>)}</select></label>
        {sort && <button className="icon-button" aria-label={sort.direction === 'asc' ? '切换为降序' : '切换为升序'} title={sort.direction === 'asc' ? '当前升序' : '当前降序'} disabled={blocked} onClick={() => { setSort({ ...sort, direction: sort.direction === 'asc' ? 'desc' : 'asc' }); setPage(1); }}>{sort.direction === 'asc' ? '↑' : '↓'}</button>}
        <ToolMenu label="显示列" icon={<Columns3 size={15} />} className="column-settings" disabled={blocked}>
          <div className="popup-heading">显示的列<button onClick={() => setHiddenFields([])}>恢复全部</button></div>
          {columns.map(column => <label className="popup-check" key={column.field}><input type="checkbox" aria-label={'显示' + column.title} checked={!hiddenFields.includes(column.field)} disabled={blocked || (visibleColumns.length === 1 && visibleColumns[0].field === column.field)} onChange={event => setHiddenFields(previous => event.target.checked ? previous.filter(field => field !== column.field) : [...previous, column.field])} /><span>{column.title}</span>{!isEditable(column) && <LockKeyhole size={11} />}</label>)}
          <div className="popup-heading">表头与布局</div>
          <label className="popup-check"><input type="checkbox" aria-label="组合表头" checked={grouped} onChange={event => setGrouped(event.target.checked)} />组合表头</label>
          <label className="popup-select">冻结左侧列<select aria-label="冻结列数" value={freeze} onChange={event => setFreeze(Number(event.target.value))}>{Array.from({ length: visibleColumns.length + 1 }, (_, n) => <option key={n} value={n}>{n === 0 ? '不冻结' : n + ' 列'}</option>)}</select></label>
          <label className="popup-select">行高<select aria-label="行高" value={density} onChange={event => setDensity(Number(event.target.value))}><option value={32}>紧凑</option><option value={40}>标准</option><option value={48}>宽松</option></select></label>
          <p className="popup-note">拖动列标题调整顺序，拖动边缘调整列宽；设置自动记忆。</p>
        </ToolMenu>
        {!readOnly && !updateOnly && <button className="button" aria-label="导入 Excel" title="导入 Excel" disabled={blocked||readOnly} onClick={() => setImportOpen(true)}><Upload size={15} /><span className="tool-label">导入</span></button>}
        <ToolMenu label="导出" icon={exporting ? <LoaderCircle size={15} className="spin" /> : <Download size={15} />} disabled={exporting}>
          {close => <><div className="popup-heading">导出 Excel</div><button className="popup-action" disabled={!filteredRows.length || !exportColumns.length} onClick={() => { close(); void exportScope('filtered'); }}>导出当前筛选结果（{filteredRows.length} 条）</button><button className="popup-action" disabled={!selectedIds.size || !exportColumns.length} onClick={() => { close(); void exportScope('selected'); }}>导出勾选记录（{selectedIds.size} 条）</button>
            <details className="export-field-picker"><summary>选择导出列（{exportColumns.length} / {columns.length}）</summary><div className="export-field-tools"><button onClick={() => setExportFields(columns.map(column => column.field))}>全部字段</button><button onClick={() => setExportFields(visibleColumns.map(column => column.field))}>当前可见列</button></div>{orderedColumns.map(column => <label className="popup-check" key={column.field}><input type="checkbox" aria-label={'导出' + column.title} checked={exportFields.includes(column.field)} onChange={event => setExportFields(previous => event.target.checked ? [...previous, column.field] : previous.filter(field => field !== column.field))} />{column.title}</label>)}</details>
            <button className="popup-action" disabled={!filteredRows.length || !exportColumns.length} onClick={() => { setPrintScope('filtered'); close(); }}>打印当前筛选结果</button><button className="popup-action" disabled={!selectedIds.size || !exportColumns.length} onClick={() => { setPrintScope('selected'); close(); }}>打印勾选记录</button><p className="popup-note">{readOnly?"使用勾选的导出列，覆盖所有页。":"使用勾选的导出列，包含未保存编辑，覆盖所有页。"}</p></>}
        </ToolMenu>
        <ToolMenu label={readOnly?"选择记录":"批量操作"} icon={<ListChecks size={15} />} badge={selectedIds.size} disabled={blocked}>
          {close => <><div className="popup-heading">已选 {selectedIds.size} 条记录</div>{selectedOutsideCount > 0 && <p className="popup-note">其中 {selectedOutsideCount} 条不在当前筛选结果中</p>}<button className="popup-action" disabled={!filteredRows.length} onClick={() => setSelectedIds(new Set(filteredRows.map(row => row.id)))}>选择全部筛选结果（{filteredRows.length} 条）</button><button className="popup-action" disabled={!selectedIds.size} onClick={() => setSelectedIds(new Set())}>清除选择</button>
            {!readOnly && <fieldset className="bulk-record-actions" disabled={readOnly || blocked || !selectedIds.size}><select aria-label="批量修改字段" value={bulkField} onChange={event => { setBulkField(event.target.value); setBulkValue(columns.find(column => column.field === event.target.value)?.options?.[0] ?? ''); }}>{columns.filter(isEditable).map(column => <option key={column.field} value={column.field}>{column.title}</option>)}</select>{bulkColumn?.options ? <select aria-label="批量修改值" value={bulkValue} onChange={event => setBulkValue(event.target.value)}>{bulkColumn.options.map(option => <option key={option}>{option}</option>)}</select> : <input aria-label="批量修改值" type={bulkColumn?.type === 'number' ? 'number' : 'text'} value={bulkValue} placeholder="输入统一值" onChange={event => setBulkValue(event.target.value)} />}<button className="button primary" disabled={!bulkColumn || !isEditable(bulkColumn)} onClick={() => { if (bulkColumn && isEditable(bulkColumn)) { apply(current.current.rows.filter(row => selectedIds.has(row.id)).map(row => ({ rowId: row.id, field: bulkColumn.field, value: bulkValue })), ('批量设置' + bulkColumn.title)); close(); } }}>应用到已选记录</button></fieldset>}</>}
        </ToolMenu>
        <ToolMenu label="更多" icon={<MoreHorizontal size={16} />} disabled={blocked}>{close => <>
          {recordContext?.more}{!recordContext?.renderRowActions&&<>{(!readOnly||recordContext?.onOpenRecord)&&<div className="popup-heading">记录操作</div>}{!readOnly&&!updateOnly&&<button className="popup-action" disabled={readOnly} onClick={() => { openNewRecord(); close(); }}>新增记录</button>}
          {(!readOnly||recordContext?.onOpenRecord)&&<button className="popup-action" disabled={!activeRow} onClick={() => { if(activeRow){if(readOnly)recordContext?.onOpenRecord?.(activeRow.id);else setRecordAction({mode:'detail',row:activeRow});} close(); }}>当前记录详情</button>}
          {!readOnly&&<button className="popup-action" disabled={readOnly||!activeRow} onClick={() => { if (activeRow) setRecordAction({ mode: 'edit', row: activeRow }); close(); }}>编辑当前记录</button>}
          {!readOnly&&!updateOnly&&<button className="popup-action danger-text" disabled={readOnly||!selectedIds.size} onClick={() => { setRecordAction({ mode: 'delete', ids: [...selectedIds] }); close(); }}>删除勾选记录（{selectedIds.size} 条）</button>}
          </>}<div className="popup-heading">表格设置</div><label className="popup-check"><input type="checkbox" aria-label="显示数据汇总" checked={summary} onChange={event => setSummary(event.target.checked)} />显示数据汇总</label>
          <label className="popup-select">自动刷新<select aria-label="自动刷新" value={autoRefresh} onChange={event => setAutoRefresh(Number(event.target.value))}><option value={0}>关闭</option><option value={15}>每 15 秒</option><option value={30}>每 30 秒</option><option value={60}>每 60 秒</option></select></label><p className="popup-note">有未保存编辑、弹窗或输入时暂停刷新。清除排序后可拖动行号调整显示顺序。</p>
          <button className="popup-action" disabled={hasChanges} onClick={() => { void refresh(); close(); }}>刷新数据</button>
          <button className="popup-action" onClick={() => { setExpanded(value => !value); close(); }}>{expanded ? '退出表格全屏' : '表格全屏'}</button>
          {childConfig && <><div className="popup-heading">扩展示例</div><button className="popup-action" onClick={() => { setRecordViewMode('child'); close(); }}>父子表示例</button><button className="popup-action" onClick={() => { setRecordViewMode('tree'); close(); }}>树形表示例</button>{childConfig.imageSrc && <button className="popup-action" onClick={() => { setRecordViewMode('image'); close(); }}>图片预览示例</button>}</>}
          <button className="popup-action" onClick={() => { resetView(); close(); }}>恢复默认视图</button>
          {!readOnly&&<button className="popup-action" disabled={!hasChanges} onClick={() => { replaceEditor(createEditor(baseline, baselineChildren)); setSelectedIds(previous => new Set([...previous].filter(id => baseline.some(row => row.id === id)))); setNotice({ type: 'info', text: '已恢复到上次保存的主表和子项数据。' }); close(); }}>放弃修改</button>}<p className="popup-note">筛选、排序、分页、列布局和勾选记录自动记忆在当前浏览器。</p>
        </>}</ToolMenu>
        {recordContext?.commands}
        {!readOnly && <button className="button primary compact-save" aria-label="批量保存" disabled={readOnly || !hasChanges || blocked || errors.size > 0 || childErrors.size > 0} onClick={() => void save()}>{saving ? <LoaderCircle size={15} className="spin" /> : <Save size={15} />}<span>保存</span>{hasChanges && <span className="button-count">{patches.length + childPatches.length}</span>}</button>}
      </div>
      {display === 'grid' && <div className="formula-bar">
        <span className="cell-address" data-testid="cell-address">{activeLabel}</span>
        <span className="formula-symbol">{activeEditable||recordContext ? 'ƒx' : <LockKeyhole size={14} />}</span>
        {activeColumn?.options && activeEditable ? <select aria-label="单元格值" value={draft} onChange={event => {
          setDraft(event.target.value);
          if (activeRow) apply([{ rowId: activeRow.id, field: activeColumn.field, value: event.target.value }], '选择状态');
        }}>{!activeColumn.options.includes(draft) && <option value={draft}>{draft || '请选择'}</option>}{activeColumn.options.map(option => <option key={option}>{option}</option>)}</select>
          : <input aria-label="单元格值" value={draft} readOnly={readOnly} disabled={!activeEditable&&!readOnly} placeholder="选择单元格以查看或编辑" onChange={event => setDraft(event.target.value)} onBlur={commitDraft} onKeyDown={event => {
            if (event.key === 'Enter') { commitDraft(); grid.current?.focus(); }
            if (event.key === 'Escape') { skipDraftCommit.current = true; setDraft(activeValue); grid.current?.focus(); }
          }} />}
        <span className="cell-context">{activeError || (activeRow && activeColumn ? `${activeRow.id} · ${activeColumn.title}` : '未选择单元格')}</span>
      </div>}
      <div className={"grid-wrap"+(display!=="grid"?" record-card-scroll":"")} style={{ height }} data-testid="grid-wrap" aria-busy={blocked} onPasteCapture={event => {
        // Read the native paste event, avoiding asynchronous Clipboard API permissions.
        if (readOnly || (event.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')) return;
        event.preventDefault(); event.stopPropagation();
        const range = selection.current?.range;
        if (!range) return;
        try { paste([range.x, range.y], parseTsv(event.clipboardData.getData('text/plain'))); }
        catch (error) { setNotice({ type: 'error', text: (error as Error).message }); }
      }}>
        {pageRows.length > 0 ? display !== 'grid' ? <RecordCards rows={pageRows} columns={visibleColumns.filter(column=>column.field!==recordContext?.imageField)} selectedIds={selectedIds} isSelectable={row=>!blocked&&isRowSelectable?.(row.id)!==false} onSelect={(id, selected) => setSelectedIds(previous => { const next = new Set(previous); if (selected) next.add(id); else next.delete(id); return next; })} onDetails={row => {if(readOnly)recordContext?.onOpenRecord?.(row.id);else setRecordAction({mode:'detail',row});}} onEdit={readOnly?undefined:row=>setRecordAction({mode:'edit',row})} imageMode={display==='images'} showImages={!!recordContext?.imageField||!!childConfig?.imageSrc||pageRows.some(row=>!!recordContext?.imageSrc?.(row.id))} imageEmptyText={recordContext?.imageEmptyText} imageSrc={row=>recordContext?.imageThumbnail?.(row.id)||recordContext?.imageSrc?.(row.id)||childConfig?.imageSrc?.(row)||''} onPreview={row=>setPreviewId(row.id)} renderActions={recordContext?.renderRowActions?row=><button className="button record-card-action-trigger" title="操作" aria-label={'操作 '+row.id} onClick={event=>setRowMenu({id:row.id,anchor:event.currentTarget.getBoundingClientRect(),trigger:event.currentTarget})}>⋯</button>:undefined} /> : <DataEditor key={viewKey} ref={grid} width="100%" height={height} rows={pageRows.length} columns={gridColumns}
          getCellContent={getCellContent} getCellsForSelection={true}
          customRenderers={[rowActionRenderer]}
          onCellClicked={([x,y],event)=>{grid.current?.focus();const row=pageRows[y];if(row&&recordContext?.imageField&&visibleColumns[x]?.field===recordContext.imageField&&recordContext.imageSrc?.(row.id)){setPreviewId(row.id);return;}if(row&&x===visibleColumns.length&&recordContext?.renderRowActions){setRowMenu({id:row.id,anchor:event.bounds});return;}onEvent?.({type:'cell-click',rowId:row?.id,field:visibleColumns[x]?.field});}}
          onCellActivated={([x,y])=>{const row=pageRows[y];if(!row)return;if(recordContext?.imageField&&visibleColumns[x]?.field===recordContext.imageField){if(recordContext?.imageSrc?.(row.id))setPreviewId(row.id);return;}if(x===visibleColumns.length&&recordContext?.renderRowActions){const bounds=grid.current?.getBounds(x,y);if(bounds)setRowMenu({id:row.id,anchor:bounds});}else if(readOnly)recordContext?.onOpenRecord?.(row.id);}}
          gridSelection={selection} onGridSelectionChange={setSelection}
          rowMarkers={{ kind: 'checkbox-visible', width: 46, startIndex: pageView.offset + 1 }} headerHeight={42} groupHeaderHeight={28} rowHeight={density}
          freezeColumns={Math.min(freeze, visibleColumns.length)} fillHandle={!blocked&&!readOnly} rangeSelect="rect" columnSelect="none" rowSelect="multi" rowSelectionMode="multi" rowSelectionBlending="mixed" rangeSelectionBlending="mixed" cellActivationBehavior="double-click"
          onColumnMoved={blocked ? undefined : (from, to) => {
            if(from>=visibleColumns.length||to>=visibleColumns.length)return;
            const next = moveItem(visibleColumns.map(column => column.field), from, to); let index = 0;
            setColumnOrder(orderedColumns.map(column => hiddenFields.includes(column.field) ? column.field : next[index++]));
          }}
          onRowMoved={blocked || sort ? undefined : (from, to) => {
            const pageIds = moveItem(pageRows.map(row => row.id), from, to), pageIdSet = new Set(pageIds); let index = 0;
            setRowOrder(orderedRows.map(row => pageIdSet.has(row.id) ? pageIds[index++] : row.id));
            setNotice({ type: 'info', text: '已调整行显示顺序，记录内容与编号保持不变。' });
          }}
          smoothScrollX smoothScrollY onPaste={false} keybindings={{ paste: false }}
          onHeaderClicked={x => { const column=visibleColumns[x];if (!blocked&&column) { cycleSort(column.field); onEvent?.({ type: 'header-click', field: column.field }); } }}
          onHeaderMenuClick={(x, anchor) => { if (!blocked) setHeaderMenu({ field: visibleColumns[x].field, anchor }); }}
          drawHeader={(args, drawContent) => {
            drawContent();
            if (!args.column.hasMenu) return;
            const { ctx, menuBounds, rect, theme } = args;
            ctx.save();
            ctx.fillStyle = args.column.themeOverride?.bgHeader ?? (args.isHovered ? theme.bgHeaderHovered : args.hasSelectedCell ? theme.bgHeaderHasFocus : theme.bgHeader);
            ctx.fillRect(menuBounds.x - 2, rect.y + 1, menuBounds.width + 2, rect.height - 2);
            const x = menuBounds.x + menuBounds.width / 2, y = menuBounds.y + menuBounds.height / 2;
            ctx.fillStyle = args.column.themeOverride?.textHeader ?? theme.textHeader;
            ctx.beginPath(); ctx.moveTo(x - 4, y - 2); ctx.lineTo(x + 4, y - 2); ctx.lineTo(x, y + 3); ctx.closePath(); ctx.fill();
            ctx.restore();
          }}
          onColumnResize={(column, width) => column.id!=='__row_actions'&&setWidths(previous => ({ ...previous, [column.id!]: width }))}
          onCellsEdited={items => {
            if(readOnly)return false;
            apply(items.flatMap(({ location: [x, y], value }) => {
              const row = pageRows[y], column = visibleColumns[x];
              if (!row || !column || !isEditable(column) || value.kind !== GridCellKind.Text) return [];
              return [{ rowId: row.id, field: column.field, value: value.data }];
            }), items.length > 1 ? '批量编辑' : '编辑单元格');
            return true;
          }}
          onFillPattern={event => {
            event.preventDefault();if(readOnly)return;
            apply(fillEdits(pageRows, visibleColumns, event.patternSource, event.fillDestination), '拖拽填充');
          }}
          onDelete={selected => {
            if(readOnly)return false;
            const range = selected.current?.range;
            if (range) {
              const edits: Edit[] = [];
              for (let y = range.y; y < range.y + range.height; y++) for (let x = range.x; x < range.x + range.width; x++) {
                if (visibleColumns[x] && isEditable(visibleColumns[x]) && pageRows[y]) edits.push({ rowId: pageRows[y].id, field: visibleColumns[x].field, value: '' });
              }
              apply(edits, '清空选区');
            }
            return false;
          }}
          theme={{ ...gridTheme,
            headerFontStyle: '500 12px', baseFontStyle: '13px',
            fontFamily: 'Inter, "Segoe UI", "Microsoft YaHei", sans-serif', cellHorizontalPadding: 16,
          }}
        /> : <div className="grid-empty"><Search size={28} /><h3>{recordContext?.empty||"没有匹配的记录"}</h3><p>{recordContext?"调整关键词或筛选条件后重试。":"调整关键词或筛选条件，未保存的修改仍保留。"}</p><button className="button" onClick={resetFilters}>清除筛选</button></div>}
        {/* The transparent native input supplies keyboard/screen-reader access to the checkbox drawn by Canvas. */}
        {display === 'grid' && pageRows.length > 0 && <label className="grid-page-select" style={{ top: grouped ? 28 : 0 }} title="选择当前页记录">{pageSelectionInput}</label>}
        {blocked && <div className="saving-overlay"><LoaderCircle className="spin" size={18} />{saving ? "正在校验并批量保存…" : "正在刷新数据…"}</div>}
      </div>
      <div className="grid-footer">
        <div><span className="legend-dot dirty" />未保存<span className="legend-dot invalid" />校验错误<span className="readonly-label"><LockKeyhole size={12} />编号、小计只读</span></div>
        <span>{selection.current ? `已选 ${selection.current.range.width * selection.current.range.height} 个单元格` : '未选择'}<span className="footer-separator">/</span>修改覆盖所有页</span>
      </div>
      {recordContext?.footer}

      <div className="pagination">
        <div className="pagination-info">
{summary && <div className="table-summary" data-testid="table-summary"><select aria-label="汇总范围" value={summaryScope} onChange={event => setSummaryScope(event.target.value)}><option value="filtered">筛选结果汇总</option><option value="page">本页汇总</option><option value="selected">勾选记录汇总</option></select><span>{aggregateRows.length} 条</span>{aggregates.map(item => <span key={item.field}>{item.title} <strong>{formatNumber.format(item.value)}</strong>{item.invalid && <small title="无效值未参与汇总">*</small>}</span>)}</div>}

        <span className="page-total" data-testid="page-total">{filteredRows.length ? `${pageView.offset + 1}–${pageView.offset + pageRows.length}` : '0'} / 匹配 {filteredRows.length} 条<span> · 全部 {editor.rows.length} 条</span></span>
        </div>
        {pagination && <div className="page-controls"><label>每页<select aria-label="每页条数" value={pageSize} disabled={blocked} onChange={event => { setPageSize(Number(event.target.value)); setPage(1); }}>{[5, 10, 20, 50, 100].map(size => <option key={size} value={size}>{size} 条</option>)}</select></label>
          <button className="icon-button" aria-label="上一页" disabled={blocked || pageView.page === 1} onClick={() => setPage(pageView.page - 1)}><ChevronLeft size={16} /></button>
          <span data-testid="page-number">第 {pageView.page} / {pageView.pageCount} 页</span>
          <button className="icon-button" aria-label="下一页" disabled={blocked || pageView.page === pageView.pageCount} onClick={() => setPage(pageView.page + 1)}><ChevronRight size={16} /></button>
          <form className="page-jump" onSubmit={event => { event.preventDefault(); const target = Number(jump); if (Number.isInteger(target) && target > 0) setPage(Math.min(target, pageView.pageCount)); setJump(''); }}><input aria-label="跳转页码" type="number" min={1} max={pageView.pageCount} value={jump} placeholder="页码" onChange={event => setJump(event.target.value)} /><button className="button" disabled={blocked || !jump}>跳转</button></form>
        </div>}
      </div>
    </section>

    {errors.size > 0 && <section className="validation-panel" role="alert">
      <button className="validation-heading" onClick={() => setShowErrors(value => !value)}><AlertCircle size={17} /><strong>{errors.size} 个单元格需要修正</strong><span>修正后即可保存</span><ChevronDown size={16} className={showErrors ? 'rotated' : ''} /></button>
      {showErrors && <div className="error-list">{errorEntries.map(error => <button key={cellKey(error.id, error.field)} onClick={() => focusError(error.id, error.field)}><span>{error.id} · {error.title}</span>{error.message}</button>)}</div>}
    </section>}

    {headerMenu && headerColumn && <HeaderFilter key={headerMenu.field} column={headerColumn} options={headerOptions} current={columnFilters[headerMenu.field]} anchor={headerMenu.anchor}
      onApply={value => { writeColumnFilter(headerMenu.field, value); setHeaderMenu(null); }}
      onClear={() => { writeColumnFilter(headerMenu.field); if (filter.field === headerMenu.field) setFilter(emptyFilter()); setHeaderMenu(null); }}
      onSort={direction => { setSort({ field: headerMenu.field, direction }); setPage(1); }}
      onClose={() => setHeaderMenu(null)} />}

    {!readOnly&&!updateOnly&&importOpen && <ImportDialog rows={editor.rows} columns={columns} onClose={() => setImportOpen(false)} onApply={records => {
      try { const next = commitImport(current.current, records, columns); replaceEditor(next); setImportOpen(false); resetFilters(); setSort(null); setNotice({ type: 'success', text: '已应用导入 ' + records.length + ' 条记录，可撤销；请点击批量保存。' }); }
      catch (error) { setNotice({ type: 'error', text: (error as Error).message }); }
    }} />}

    {!readOnly&&recordAction && <RecordDialog action={recordAction} columns={columns} existingIds={new Set(editor.rows.map(row => row.id))} onClose={() => setRecordAction(null)} onApply={(row, isNew) => {
      try {
        if (isNew && updateOnly) return;
        if (isNew) { const next = commitImport(current.current, [row], columns); const transaction = next.past.at(-1); if (transaction) transaction.label = '新增记录'; replaceEditor(next); }
        else apply(columns.filter(isEditable).map(column => ({ rowId: row.id, field: column.field, value: row[column.field] })), '编辑记录');
        setRecordAction(null); resetFilters(); setSort(null); setPage(Math.ceil((orderRows(current.current.rows, rowOrder).findIndex(item => item.id === row.id) + 1) / pageSize));
        setSelectionState({ key: '', value: initialSelection(columns), anchor: { id: row.id, field: columns.find(isEditable)?.field ?? columns[0]?.field ?? '' } });
        setNotice({ type: 'success', text: '记录已应用到草稿，可撤销；点击批量保存后生效。' });
      } catch (error) { setNotice({ type: 'error', text: (error as Error).message }); }
    }} onDelete={ids => { if(updateOnly)return; replaceEditor(commitDelete(current.current, new Set(ids))); setRecordAction(null); setNotice({ type: 'info', text: `已删除 ${ids.length} 条草稿记录，可撤销；请点击批量保存。` }); }} />}
    {rowMenu&&recordContext?.renderRowActions&&<RowActionsMenu id={rowMenu.id} anchor={rowMenu.anchor} onClose={restore=>{setRowMenu(null);if(restore){if(rowMenu.trigger?.isConnected)rowMenu.trigger.focus();else grid.current?.focus();}}}>{recordContext.renderRowActions(rowMenu.id)}</RowActionsMenu>}
    {previewIndex>=0&&<ImageViewer images={rowImages} initialIndex={previewIndex} onClose={()=>setPreviewId(null)}/>}
    {printScope && <PrintDialog title={title} rows={scopedRows(printScope)} columns={exportColumns} onClose={() => setPrintScope(null)} />}
    {exampleMode && childConfig && <RecordViewsDialog mode={exampleMode} parentColumns={columns} childConfig={childConfig} rows={filteredRows} selectedIds={selectedIds} onSelection={setSelectedIds} onClose={() => setRecordViewMode(null)}
      childRows={editor.children} baselineChildren={baselineChildren} dirtyChildIds={dirtyChildIds} onEditingChange={setExampleEditing}
      canUndo={!readOnly&&!!editor.past.length} canRedo={!readOnly&&!!editor.future.length} canSave={!readOnly&&hasChanges && !errors.size && !childErrors.size}
      saving={blocked} changesText={changesText} notice={notice} onUndo={doUndo} onRedo={doRedo} onSave={() => void save()}
      onUpsertChild={(row, mode) => { if(readOnly)throw new Error('当前表格只读'); if (savingRef.current || refreshingRef.current) throw new Error('正在保存或加载，请稍后操作。'); const next = commitChild(current.current, row, mode, childColumns); replaceEditor(next); setNotice({ type: 'info', text: mode === 'create' ? '子项已新增到草稿，可撤销；请与主表一起批量保存。' : '子项已应用到草稿，可撤销；请与主表一起批量保存。' }); }}
      onDeleteChild={(parentId, id) => { if(readOnly)throw new Error('当前表格只读'); if (savingRef.current || refreshingRef.current) throw new Error('正在保存或加载，请稍后操作。'); replaceEditor(commitChildDelete(current.current, parentId, id)); setNotice({ type: 'info', text: '子项已从草稿删除，可撤销；请与主表一起批量保存。' }); }} />}

    <div className={`notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'} aria-live="polite">
      {notice.type === 'success' ? <Check size={16} /> : notice.type === 'error' ? <AlertCircle size={16} /> : <span className="status-dot" />}
      <span>{readOnly&&notice.text==="选中单元格，即可开始编辑。"?(recordContext?.onOpenRecord?"双击单元格或使用记录操作查看详情。":"只读数据，可搜索、筛选和导出。"):notice.text}</span>
      {savedAt && <time dateTime={savedAt}>上次保存 {new Date(savedAt).toLocaleTimeString('zh-CN', { hour12: false })}</time>}
    </div>

    <div className="help-row">
      <div><span className="help-number">01</span><p><strong>整块粘贴</strong><span>选中起点，按 Ctrl / ⌘ + V 粘贴 Excel 区域。</span></p></div>
      <div><span className="help-number">02</span><p><strong>拖拽填充</strong><span>拖动选区右下角，重复填充选区内容。</span></p></div>
      <div><span className="help-number">03</span><p><strong>整批撤销</strong><span>一次粘贴或填充，对应一步撤销。</span></p></div>
    </div>

    {receipt && <details className="receipt"><summary><Check size={14} />最近一次批量提交 <span>{receipt.length} 条记录{childReceipt.length > 0 ? ' · ' + childReceipt.length + ' 个子项' : ''}</span></summary><pre>{JSON.stringify(childReceipt.length ? { rows: receipt, children: childReceipt } : receipt, null, 2)}</pre></details>}

    <dialog ref={dialog} className="paste-dialog" aria-labelledby="paste-title" onCancel={() => setPasteOpen(false)} onClose={() => setPasteOpen(false)}>
      <div className="dialog-header"><div><span className="eyebrow">PASTE DATA</span><h2 id="paste-title">粘贴一块数据</h2></div><button className="icon-button" aria-label="关闭粘贴窗口" onClick={() => setPasteOpen(false)}><X size={20} /></button></div>
      <p className="dialog-description">从 Excel 复制多行多列，粘贴到下方。将从 <strong>{activeLabel} · {activeRow?.id}</strong> 开始写入当前页可见单元格；整批操作可一次撤销，超出当前页会整批拒绝。</p>
      <textarea aria-label="批量粘贴内容" value={pasteText} onChange={event => setPasteText(event.target.value)} placeholder={sampleTsv || '从电子表格复制数据后粘贴到这里'} spellCheck={false} />
      <div className="paste-columns">当前可编辑列：{visibleColumns.filter(isEditable).map(column => column.title).join(' → ')}。填入示例会恢复默认视图。</div>
      {pasteError && <p className="paste-error" role="alert">{pasteError}</p>}
      <div className="dialog-actions"><button className="button" onClick={() => {
        setPasteText(sampleTsv);
        setPasteError(''); resetFilters(); setSort(null); setHiddenFields([]); setColumnOrder(columns.map(column => column.field)); setRowOrder([]); setGrouped(false); setDensity(40); setPageSize(10);
        setSelectionState({ key: '', value: initialSelection(columns), anchor: { id: editor.rows[0]?.id ?? "", field: columns.find(isEditable)?.field ?? columns[0]?.field ?? '' } });
      }}><Copy size={15} />填入示例</button><button className="button primary" disabled={!pasteText.trim() || blocked} onClick={() => {
        try {
          const matrix = parseTsv(pasteText);
          const range = selection.current?.range;
          if (!range) throw new Error('请先选择当前页的单元格。');
          const edits = pasteEdits(pageRows, visibleColumns, [range.x, range.y], matrix);
          apply(edits, '批量粘贴'); setPasteOpen(false);
          requestAnimationFrame(() => grid.current?.focus());
        } catch (error) { setPasteError((error as Error).message); }
      }}><ClipboardPaste size={16} />应用粘贴</button></div>
    </dialog>
  </div>;
});
