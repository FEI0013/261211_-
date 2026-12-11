export type ComponentCategory = 'forms' | 'tables' | 'dialogs' | 'operations' | 'reports' | 'icons';
export interface Feature { id: string; title: string; description: string; components: string[]; source: string }
const features = (category: string, rows: [string, string, string, string[]][]): Feature[] => rows.map(([id, title, description, components]) => ({ id, title, description, components, source: `references/ruoyi/templates/${category}/${id}.html` }));
export const formFeatures = features('form', [
  ['button', '按钮', '尺寸、状态、加载、分组与下拉操作', ['Button', 'DropdownMenu']],
  ['grid', '栅格', '12 列响应式布局、偏移、嵌套与顺序', ['Card']],
  ['select', '下拉框', '单选、多选、搜索、禁用选项与联动', ['BusinessForm', 'Autocomplete']],
  ['timeline', '时间轴', '动态新增事件、时间与状态展示', ['Timeline']],
  ['progress_bars', '进度条', '普通、条纹、动画、分段与进度控制', ['Progress']],
  ['basic', '基本表单', '基础字段、横向、内联与弹出表单', ['BusinessForm', 'FormDialog']],
  ['cards', '卡片列表', '搜索、分页、详情与编辑回填', ['Card', 'FormDialog']],
  ['jasny', '功能扩展', '输入掩码、固定格式与附件预览', ['MaskedInput', 'FileUpload']],
  ['sortable', '拖动排序', '列表内排序、跨分组拖动与键盘替代操作', ['SortableBoard']],
  ['invoice', '单据打印', '明细计算、预览、打印与保存 PDF', ['PrintPreview']],
  ['labels_tips', '标签与提示', '徽章、通知、关闭、工具提示与点击提示', ['Badge', 'Notice', 'Tooltip', 'Popover']],
  ['tabs_panels', '选项卡与面板', '键盘选项卡、折叠面板与动态内容', ['Tabs', 'Accordion', 'Card']],
  ['validate', '表单校验', '必填、格式、数值、重复输入与异步校验', ['BusinessForm']],
  ['wizard', '表单向导', '分步校验、返回修改与最终统一提交', ['BusinessForm']],
  ['upload', '文件上传', '文件选择、拖入、类型/大小校验、预览与移除', ['FileUpload', 'BusinessForm']],
  ['datetime', '日期和时间', '日期、月份、周、时间、范围与跨字段校验', ['BusinessForm']],
  ['summernote', '富文本编辑器', '格式、列表、链接、图片、表格与 HTML 源码', ['BusinessForm']],
  ['duallistbox', '左右互选', '两侧搜索、勾选、批量移入移出', ['Transfer']],
  ['autocomplete', '搜索自动补全', '本地/异步候选、键盘选择、取消过时请求', ['Autocomplete']],
  ['cxselect', '多级联动下拉', '父级变化清空子级、路径选择与禁用项', ['Cascader', 'BusinessForm']],
  ['localrefresh', '局部刷新', '独立加载、错误重试与保留其他区域输入', ['AsyncPanel']],
]);
export const tableFeatures = features('table', [
  ['search', '查询条件', '关键词、字段条件与每列表头筛选', ['BusinessTable']], ['footer', '数据汇总', '筛选结果、本页、已选记录的汇总', ['BusinessTable']], ['groupHeader', '组合表头', '通过列配置组合分组表头', ['BusinessTable']],
  ['export', '表格导出', '筛选结果与勾选记录导出 XLSX', ['BusinessTable']], ['textSearch', '全文索引', '搜索全部字段，包含隐藏与派生列', ['BusinessTable']], ['exportSelected', '导出选择列', '选择导出字段与字段顺序', ['BusinessTable']],
  ['remember', '翻页记住选择', '稳定 ID 跨分页、排序和筛选保留勾选', ['BusinessTable']], ['cookie', '表格保存状态', '列布局、筛选、排序、分页与选择记忆', ['BusinessTable']], ['pageGo', '跳转指定页', '页码输入、分页大小与越界修正', ['BusinessTable']],
  ['params', '自定义查询参数', '查询配置在适配器层接入服务', ['BusinessTable', 'BusinessForm']], ['multi', '多个表格', '独立数据、视图存储、活动表格与快捷键', ['BusinessTable']], ['button', '按钮加载表格', '按需加载、重新加载与草稿保护', ['BusinessTable']],
  ['data', '直接加载数据', '通过标准加载接口传入本地或远端数据', ['BusinessTable']], ['fixedColumns', '冻结列', '冻结左侧任意数量列', ['BusinessTable']], ['event', '自定义事件', '单元格、表头、勾选和保存事件', ['BusinessTable']],
  ['headerStyle', '表头格式化', '标题、单位、分组和强调配置', ['BusinessTable']], ['detail', '细节视图', '稳定记录详情与只读字段', ['BusinessTable']], ['child', '父子视图', '子项新增、编辑、删除与共同历史', ['BusinessTable']],
  ['image', '图片预览', '缩略图、大图、导航、缩放与旋转', ['BusinessTable']], ['curd', '动态增删改查', '新增、编辑、批量删除与数据回填', ['BusinessTable']], ['reorderRows', '行拖拽', '拖动当前页行标调整显示顺序', ['BusinessTable']],
  ['reorderColumns', '列拖拽', '拖动表头调整顺序，按字段定位编辑', ['BusinessTable']], ['resizable', '列宽拖动', '调整列宽并保留视图', ['BusinessTable']], ['editable', '行内编辑', '双击、粘贴、填充、校验与撤销重做', ['BusinessTable']],
  ['subdata', '主子表提交', '主表与子项变更在同一事务中校验和保存', ['BusinessTable']], ['refresh', '自动刷新', '手动/定时刷新，输入或草稿期间暂停', ['BusinessTable']], ['print', '表格打印', '完整结果预览、指定列与打印范围', ['BusinessTable']],
  ['dynamicColumns', '动态列', '运行时增加派生字段与显示配置', ['BusinessTable']], ['virtualScroll', '虚拟滚动', '一万行 Canvas 虚拟绘制，不创建一万行 DOM', ['BusinessTable']], ['customView', '自定义视图分页', '网格与卡片共用筛选、分页、勾选和编辑', ['BusinessTable']],
  ['asynTree', '异步表格树', '按节点请求、缓存、错误重试与节点选择', ['AsyncTreeTable']], ['other', '其他操作', '公开实例接口获取记录、选择与控制视图', ['BusinessTable']],
]);
export const dialogFeatures = features('modal', [
  ['dialog', '模态窗口', '尺寸、全屏、嵌套、异步提交与关闭保护', ['Modal', 'FormDialog']],
  ['layer', '弹层组件', '信息、确认、输入、通知、加载与页签', ['ModalProvider', 'WorkspaceTabs']],
  ['table', '弹层表格', '多选、单选、跨页选择与父窗口回填', ['RecordPicker']],
]);
export const operationFeatures = features('operate', [
  ['table', '表格操作', '新增、修改、删除、详情、导入导出与清空', ['ActionBar', 'BusinessTable']],
  ['other', '其他操作', '异步保存、保留输入、刷新数据与失败重试', ['BusinessForm', 'useOperation']],
]);
export const reportFeatures = features('report', [
  ['echarts', 'ECharts 图表', '九类图表、图例、缩放、地图、数据视图与图片导出', ['ReportChart', 'ReportDashboard']],
  ['peity', 'Peity 迷你图', '饼图、环形、折线、柱状与动态更新', ['MiniChart']],
  ['sparkline', 'Sparkline 趋势图', '正负柱、三态、离散、面积与尺寸配置', ['MiniChart']],
  ['metrics', '图表组合', '指标对比、季度销量、访问量、使用率与图表组合', ['ReportDashboard', 'MetricCard', 'MiniChart']],
]);
export const iconFeatures = features('icon', [
  ['fontawesome','Font Awesome','完整图标库、分类搜索、别名兼容与代码复制',['AppIcon','IconBrowser','IconPicker']],
  ['glyphicons','Glyphicons','本地图标、预览设置、表单选择与菜单接入',['AppIcon','IconBrowser','IconPicker']],
]);
export const categoryFeatures = { forms: formFeatures, tables: tableFeatures, dialogs: dialogFeatures, operations: operationFeatures, reports: reportFeatures, icons: iconFeatures };
export const categoryLabels = { forms: '表单', tables: '表格', dialogs: '弹窗', operations: '操作', reports: '报表', icons:'图标' };
export const componentSources: Record<string, string> = {
  AppIcon:'icons/AppIcon.tsx',IconBrowser:'icons/IconBrowser.tsx',IconPicker:'icons/IconPicker.tsx',
  ReportChart: 'reports/ReportChart.tsx', ReportDashboard: 'reports/ReportDashboard.tsx', MiniChart: 'reports/MiniChart.tsx', MetricCard: 'reports/MetricCard.tsx',
  ActionBar: 'operations/ActionBar.tsx', useOperation: 'operations/useOperation.ts',
  Button: 'primitives/index.tsx', Card: 'primitives/index.tsx', Badge: 'primitives/index.tsx', Notice: 'primitives/index.tsx', Progress: 'primitives/index.tsx', Timeline: 'primitives/index.tsx', Tabs: 'primitives/index.tsx', Accordion: 'primitives/index.tsx', Tooltip: 'primitives/index.tsx', Popover: 'primitives/index.tsx',
  DropdownMenu: 'table/ToolMenu.tsx', BusinessForm: 'form/BusinessForm.tsx', Autocomplete: 'form/ChoiceControls.tsx', Cascader: 'form/ChoiceControls.tsx', Transfer: 'form/ChoiceControls.tsx', FileUpload: 'form/FileUpload.tsx', MaskedInput: 'form/MaskedInput.tsx', SortableBoard: 'primitives/Sortable.tsx', AsyncPanel: 'primitives/AsyncPanel.tsx',
  Modal: 'modal/Modal.tsx', FormDialog: 'modal/FormDialog.tsx', ModalProvider: 'modal/ModalProvider.tsx', WorkspaceTabs: 'modal/WorkspaceTabs.tsx', RecordPicker: 'modal/RecordPicker.tsx', PrintPreview: 'modal/PrintPreview.tsx', BusinessTable: 'table/BusinessTable.tsx', AsyncTreeTable: 'table/AsyncTreeTable.tsx',
};
