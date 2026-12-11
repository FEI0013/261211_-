/** Pure data entry: safe in Node tests and services; does not import UI or CSS. */
export { createLocalTableAdapter } from './local-table';
export type { LocalTableOptions, StorageLike } from './local-table';
export type { ColumnSpec, DataRow, ChildRow, ChildTableConfig, RowPatch, ChildPatch, LoadResult, SaveResult } from '../components/table/model';
export { formData } from '../components/form/data';
export { createHttpTableAdapter } from './http-table';
export type { HttpTableOptions } from './http-table';
export { BLUE_THEME, getBlueTheme, getBlueGridColors, getBlueChartColors, blueThemeVariables, blueThemeCss, blueThemeContrast, contrastRatio } from '../theme/blue';
export type { BlueThemeMode, BlueThemeRole } from '../theme/blue';
export { browserStorage } from './browser-storage';
