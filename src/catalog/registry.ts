import { FormInput, Layers3, LayoutDashboard, Shapes, Table2, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ComponentCategory } from './features';
import { formFeatures, tableFeatures, dialogFeatures, operationFeatures, reportFeatures, iconFeatures } from './features';
interface ComponentDomain { key: ComponentCategory; label: string; icon: LucideIcon; count?: number; status: 'ready' | 'reserved'; route: string }
export const componentDomains: readonly ComponentDomain[] = [
  { key: 'forms', label: '表单', icon: FormInput, count: formFeatures.length, status: 'ready', route: '/forms/basic' },
  { key: 'tables', label: '表格', icon: Table2, count: tableFeatures.length, status: 'ready', route: '/tables/search' },
  { key: 'dialogs', label: '弹窗', icon: Layers3, count: dialogFeatures.length, status: 'ready', route: '/dialogs/dialog' },
  { key: 'operations', label: '操作', icon: Wrench, count: operationFeatures.length, status: 'ready', route: '/operations/table' },
  { key: 'reports', label: '报表', icon: LayoutDashboard, count: reportFeatures.length, status: 'ready', route: '/reports/echarts' },
  { key: 'icons', label: '图标', icon: Shapes, count: iconFeatures.length, status: 'ready', route: '/icons/fontawesome' },
] as const;
