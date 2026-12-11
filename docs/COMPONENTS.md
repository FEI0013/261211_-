# 组件系统调用规范

## 2026-11-30 统一受控表单与主题入口

公开出口新增 `FormGrid` 与 `ThemeToggle`。`ControlledField` 不默认跨列，列宽由父容器管理；两列受控表单使用 FormGrid，≤600px 自动单列，需整行的业务字段保留原行宽。FormFields/BusinessForm 的12列schema合同不变。ThemeToggle仅切换ThemeProvider偏好，不重建业务组件或读取草稿。


本规范供系统模块和 AGENT 同事统一接入。表单、表格、弹窗、操作、报表、图标六个组件域均已接入。

HOREY 主色 #2563EB，Light 导航为淡蓝灰磨砂背景，Dark 为深蓝灰磨砂背景；业务统一使用语义令牌。蓝色 Light/Dark 配色与布局规范见 [THEME.md](THEME.md)，对照预览为 /#/theme。顶部 Light/Dark 切换统一作用于整个系统并记住选择；主题定义以 src/theme/blue-theme.json 为准。ThemeProvider 管理全局偏好，useThemeMode 供组件读取；BlueThemeScope 可覆盖局部预览，预览选择不写入全站设置。

## 宿主与工作区布局

系统名称为“组件系统”，品牌为 HOREY，仅显示文字标识与 H 图标，品牌区域底边与顶部导航底边对齐。侧栏不显示工作区卡片或内置分类数字。顶部预留“业务与流程模块”及全局主题切换；组件页面的面包屑和“本地演示”放在下方工作区的一条独立信息行，始终单行显示，长页面名称省略并保留悬停全文。业务模块复用宿主布局，不重复创建顶部路径栏或信息行；移动端仍由统一抽屉进入各菜单。

展开侧栏宽度为 202px（中等桌面 187px），比原来缩窄约 20%。桌面侧栏底部的纯图标收起/展开按钮控制侧栏，使用透明底蓝边，展开时靠右、收起时居中，替代底部说明文字，顶栏不重复放置；收起后保留 72px 图标快捷栏和底部展开按钮。选择保存在 horey:sidebar-collapsed:v1，刷新恢复。目录按钮会请求展开完整侧栏，分类图标保留根页面快捷入口。移动端继续使用完整抽屉，回到桌面后恢复原选择。宿主切换宽度不得重挂载页面、清空草稿、选择或撤销历史。

页面在面包屑后直接进入内容区，不显示重复大标题、功能简介或组件名徽标；保留辅助技术可读取的页面/功能标题，数据数量、业务说明和反馈不受影响。

顶部导航固定在视口顶端，与侧栏共用当前 --ui-nav 的 82% 半透明表面与 18px 背景模糊；不支持背景模糊时使用实色。侧栏、导航左偏移、内容区和顶部占位由 shell.css 的几何变量一起控制，业务页面不额外添加顶部占位或固定导航。弹窗仍使用原生顶层，不受导航层级遮挡。

## 目录和依赖边界

- src/components：公共组件与交互模型，不依赖业务模块、示例数据、若依 HTML 或业务 URL。
- src/components/index.ts：公共接口。业务模块从 @/components 导入，不依赖内部文件路径。
- src/theme：原有配色、字体、圆角和间距的主题令牌。
- src/adapters：加载、保存和服务端协议适配。
- src/modules/模块名：schema.ts 定义字段，api.ts 定义数据适配器，index.tsx 组合页面。
- src/examples：可运行能力示例。src/catalog：组件目录、源码查看和预留路由。
- references/ruoyi：上游指定版本源码与许可证，只用于对照，不作为 React 运行时。

## 快速创建模块

```powershell
pnpm menus:list
pnpm module:new inventory --title 库存管理 --parent purchasing --order 20 --dry-run
pnpm module:new inventory --title 库存管理 --parent purchasing --order 20
pnpm catalog:generate
pnpm check
```

模块自动出现在侧边栏及 /#/modules/inventory。修改 module.json 的 title 更改显示名称。ID 与目录名一致，不允许覆盖现有模块。UI 导入 @/components，数据适配器导入 @/adapters；两者分别适用于浏览器和纯 Node 测试。应用启动处导入一次 @/components/styles.css，并按 ThemeProvider → ModalProvider → App 顺序包裹一次。别名已在 Vite 与 TypeScript 配置。

module.json 的 menu.parentId 指定稳定父菜单 ID，menu.order 控制同级排序；默认挂到 business-root，已有模块位置保持。新目录在 src/catalog/menu-groups.json 定义，最多四层，未知父级或循环会被拒绝。生成器 dry-run 先输出最终层级和完整路径；也可以直接修改已有模块的配置迁移菜单，保留 id、路由与存储键。规范见 docs/NAVIGATION.md，配置 schema 为 docs/module.schema.json。pnpm check:menus 和 pnpm build 都会校验完整菜单。

组件域状态在 src/catalog/registry.ts，示例清单在 docs/component-catalog.json。

## 标准菜单

NavigationMenu 是统一导航组件，MenuItem 定义 id、label、path、icon、badge、children、columns、permission、hidden、disabled。根节点计第一层，最多四层，ID 全局唯一。父级 columns=2 表示子项两列显示。表单/表格/弹窗/操作/报表示例直接归入左侧父菜单，内容区不再重复显示目录。

```tsx
import { NavigationMenu, type MenuItem } from '@/components';
<NavigationMenu items={menus} activePath={pathname} onNavigate={navigate}
  permissions={permissions} renderIcon={name => icons[name]} />
```

当前路径自动展开父级并高亮完整路径；支持受控 expandedIds/onExpandedChange、权限显隐、禁用后代和键盘展开。compact 显示顶级图标快捷入口并保留可访问名称，缺少图标时使用首字占位；宿主通过 onRequestExpand 展开完整目录。移动端抽屉使用同一份菜单，导航经过草稿保护。菜单显隐不替代路由和后端鉴权。完整配置与四层示例见 docs/NAVIGATION.md、docs/menu-definition.json 和 /#/navigation。

## 全站主题接入

~~~tsx
import { ThemeProvider, ModalProvider, useTheme, useThemeMode, getBlueTheme } from '@/components';
<ThemeProvider><ModalProvider><App /></ModalProvider></ThemeProvider>
// 顶部控制：const { mode, toggleMode, setMode } = useTheme();
// 业务 UI：const mode = useThemeMode(); const colors = getBlueTheme(mode);
~~~

普通 DOM 组件直接使用 --ui-* 语义变量。BusinessTable、ReportChart、MiniChart 和 AppIcon 已自动适配，不需要传 theme 属性。自定义 Canvas/图表通过 useThemeMode 与颜色适配器重绘；不要把 mode 放入页面 key，也不要因换色重新请求、保存数据或重建编辑器。持久化、首屏恢复、跨标签页同步由宿主统一处理。打印白底、XLSX 样式和图片内容保持独立；报表 PNG 与屏幕主题一致。完整规则见 THEME.md。

## 标准表格

```tsx
import { BusinessTable } from '@/components';
import type { ColumnSpec } from '@/components';

const columns: ColumnSpec[] = [
  { field: 'id', title: '编号', width: 120 },
  { field: 'name', title: '名称', width: 220, editable: true,
    validate: value => String(value).trim() ? undefined : '名称不能为空' },
  { field: 'quantity', title: '数量', width: 110, type: 'number',
    editable: true, aggregate: 'sum' },
];
<BusinessTable title="业务记录" stateKey="my-module:records:view:v1"
  columns={columns} loadRows={api.loadRows} saveChanges={api.saveChanges} />
```

`updateOnly` 默认为 false；设为 true 时保留现有主记录的单元格、批量修改、撤销/重做和保存，关闭主记录新增、删除及文件导入入口（含实例方法）；子表能力仍由 `childConfig` 管理。适用于仅接通更新 API 的表格，权限和事务仍由服务端校验。PMC 模块目录/协同事项为真实调用示例。

每个表使用独立 stateKey，数据适配器使用独立 storageKey。field 和 id 必须稳定，禁止以排序后的行号保存。value getter 定义派生字段；id、派生字段只读。group 定义组合表头，aggregate 支持 sum / average。

active 指定快捷键归属，隐藏页面必须 active=false。多表格将 active 传给最后交互的表格。display="cards" 共用筛选、分页和草稿；pagination=false 使用 Canvas 虚拟滚动。height 控制高度。onEvent 回调单元格、表头、选择与保存事件；onDirtyChange 用于页面离开保护。

BusinessTableHandle 提供 openImport、openPaste、openCreate、openEdit(id?)、openDetails(id?)、openDelete(scope?)、openChildren、export、print、refresh、getRows、getSelectedIds、clearSelection、setView。openEdit/openDetails 未传 ID 时使用当前单元格所属记录；openDelete 默认 selected，all 包含所有页和筛选隐藏的记录并明确确认范围。增删改复用表格草稿、校验和撤销历史，最后一起批量保存。优先声明式配置，实例方法用于显式业务动作，禁止通过 DOM 选择器模拟内部点击。

onStateChange 接收 TableStateSummary：selectedIds、rowCount、dirty、busy、loading、error。selectedIds 是跨页勾选的稳定 ID，rowCount 为全部草稿行数；将状态绑定到外部操作条以控制按钮可用性，避免使用当前单元格代替勾选记录。回调保持稳定（如直接传 useState 的 setter）。

## 主子表数据协议

DataRow 包含 id:string、version:number 和标量业务字段。ChildRow 另外包含 parentId:string。childConfig 提供子项列、createRow 默认值、previewFields、groupField、labelField 和 imageSrc。

```ts
loadRows(): Promise<{ rows: DataRow[]; children?: ChildRow[]; savedAt: string | null }>
saveChanges(rows: RowPatch[], children?: ChildPatch[]): Promise<{
  rows: DataRow[]; children?: ChildRow[]; savedAt: string
}>
// 更新只传变化字段；新增 version=0；删除 changes={}。
{ id: 'R-001', version: 3, changes: { name: '新名称' } }
{ id: 'R-002', version: 0, kind: 'create', changes: { name: '新增' } }
{ id: 'R-001', version: 3, kind: 'delete', changes: {} }
// 同一次 saveChanges 的第二个参数：
{ id: 'R-001-B01', parentId: 'R-001', parentVersion: 3,
  version: 0, kind: 'create', changes: { name: '子项内容' } }
```

主子表共用最多 100 步撤销重做。全部版本、父子关系、字段白名单、业务校验通过后才能一次提交；任一失败 reject 并保留全部草稿。返回保存后的完整主子表数据和最新版本，启用子项时不能省略或截断 children。

子项变更令所属主记录版本增加，同一批只增加一次。删除主项级联删除子项，保存前可整步撤销。筛选、排序、分页、列布局变化不清除草稿。保存中暂停编辑，成功后才清空历史。

createLocalTableAdapter 是本地演示适配器，可注入 storage、storageKey、columns、childColumns、initialRows、initialChildren、latency。真实后端必须在数据库事务中实现相同的版本、权限和原子提交检查。

createHttpTableAdapter({ url, fetcher?, headers?, credentials? }) 提供标准 HTTP 请求：loadRows(query?, signal?) 发送 GET，saveChanges 一次 POST { rows, children }，非 2xx 或错误数据结构会 reject。业务 api.ts 负责将后端协议转换成标准接口、传入鉴权头或查询条件；客户端没有接通演示之外的真实接口。

当前筛选、排序、分页在客户端执行，loadRows 返回完整数据集；外部查询参数示例不等于服务端分页。尚未实现服务端分页草稿缓存或多人实时协同。

## 标准表单

```tsx
import { BusinessForm } from '@/components';
import type { FormField } from '@/components';
const fields: FormField[] = [
  { name: 'name', label: '姓名', required: true },
  { name: 'email', label: '邮箱', kind: 'email', required: true },
  { name: 'department', label: '部门', kind: 'select', options },
  { name: 'position', label: '岗位', kind: 'select',
    dependsOn: ['department'], options: values => getPositions(values.department) },
];
<BusinessForm fields={fields} initialValues={record} onSubmit={api.saveForm} />
```

支持基础字段、单选多选、开关、日期时间、搜索补全、多级联动、左右互选、文件、富文本与 render 插槽。span 使用 12 列布局；layout 支持 vertical / horizontal / inline。

图标字段配置 kind='icon'、可选 iconPacks=['fa','glyphicon']，统一处理选择确认/取消、清除、只读、禁用、必填与名称白名单校验。值为规范化图标 ID；详见 ICONS.md。

required、rules、validate、validateAsync 统一校验。异步校验接收 AbortSignal。dependsOn 清空依赖项；visible、disabled 可由当前值计算。readonly 禁止编辑。隐藏或禁用字段不参加校验与提交，服务端仍须判断权限。

initialValues 只用于初始化；保留页面草稿使用 values + onChange。切换编辑记录时使用 key=record.id 或重挂载表单。onSubmit 返回 Promise，失败 throw Error 后显示错误并保留输入。

BusinessFormHandle 提供 submit、validate、reset、getValues。文件值为 File[]，用 formData(values) 构造 multipart 请求；演示只做本地选择、预览，没有上传服务器。富文本按需加载并清理 HTML，正式后端仍须再次校验内容。

## 标准弹窗

根节点包裹一次 ModalProvider。Modal 用于受控内容，FormDialog 用于校验和异步保存，RecordPicker 用于单选/多选/跨页回填，PrintPreview 用于打印，ImageViewer 用于图片导航、缩放和旋转。

```tsx
const modal = useModal();
if (await modal.confirm('是否继续？')) await api.save(values);
modal.notify('保存完成', 'success');
const note = await modal.prompt({ title: '填写说明', multiline: true });
<FormDialog open={open} title="编辑记录" fields={fields}
  initialValues={record} onSubmit={api.saveForm}
  onClose={() => setOpen(false)} />
```

Modal 支持 sm / md / lg / full、busy、closeOnEscape、footer、onSaveShortcut。busy 期间阻止关闭与重复提交。嵌套弹窗只关闭当前层并恢复焦点。FormDialog 的 Ctrl/⌘+S 只提交本表单，不保存背景表格。

跨窗口数据通过受控值或 Promise 回调回填，禁止依赖 $.parent、iframe 全局变量或 window 业务缓存。WorkspaceTabs 支持打开、复用、切换、关闭页签。

## 标准业务操作

ActionBar 配置动作 id、label、icon、variant、selection、permission、disabled、hidden、confirm 和 run。selection=single 要求恰好勾选一条，multiple 要求至少一条；none/未配置不限制勾选数量。permissions 由业务提供，指定了 permission 但未授予时隐藏。异步 run 接收选中 ID 快照与 AbortSignal，期间禁用重复提交，失败保留输入与选择并显示错误；确认后重新校验最新权限、禁用状态和勾选范围。

useOperation 统一执行异步动作，返回 run、busy、status、message、abort 和 reset。run 的 refresh 在写入成功后执行；刷新失败返回已保存结果并进入 warning，不当作写入失败。只重试读取，避免重复写入。卸载请求会取消，业务回调也须遵守 signal；取消不能撤销后端已经提交的写入。数据刷新只更新所属表单/表格，其他组件草稿保持。API 和完整示例见 [操作接入规范](OPERATIONS.md)，可运行入口为 /#/operations/table、/#/operations/other。

## 标准报表

ReportChart 接收 title、ReportChartOption、height、data（列名/二维行）、loading、empty、error、onRetry、maps、onPointClick。默认支持折线/柱状/散点/K线/饼图/雷达/仪表盘/漏斗/地图，提供还原、放大、PNG 图片和只读数据视图。ReportChartHandle 提供 exportImage、restore、resize。运行引擎按需加载，ResizeObserver 适配容器，卸载释放实例。

MiniChart 支持 line、bar、pie、donut、tristate、discrete，配置 values、label、width/height、color/negativeColor、area、comparison 和 onValueClick。MetricCard 展示指标、单位、精度、基期涨跌和趋势；ReportDashboard 通过 metrics/panels 配置组合。

useReportData(load, query) 返回 data/error/loading/refresh，取消过时请求，保留上次成功数据；加载或失败期间须明确阻止把旧数据展示/导出为新查询结果。业务负责查询 schema、权限和实际端点。Peity/Sparkline 入口用 React SVG 提供对应行为，不执行 jQuery 插件。完整接口与示例见 [报表接入规范](REPORTS.md)。

## 标准图标

AppIcon 使用白名单 ID（fa:home、glyphicon:ok）绘制本地图标；支持 size、tone、rotate、flip、spin、pulse、label。纯装饰图标默认 aria-hidden，有独立含义时提供 label。仅图标按钮仍须由按钮提供 aria-label。

IconBrowser 提供搜索、分类、图标库限制、分页、选中回调和字体加载/失败重试。IconPicker 提供受控 value/onChange，确认才回填，取消保留旧值。NavigationMenu 默认识别图标 ID；按钮的 icon 插槽直接放 AppIcon。normalizeIconName/getIcon 处理旧类名和别名，保存 canonical ID，不保存 HTML。

完整清单含 675 个 Font Awesome 图形（786 名称）与 262 个 Glyphicons 图形（263 名称），目录合并别名。仅使用独立 WOFF2 和命名空间样式，保留原主题；不会加载 Bootstrap 全局样式或 jQuery。接口与 AGENT 示例见 [图标接入规范](ICONS.md)。

## 草稿与页面生命周期

DraftBoundary 的 onDirtyChange 汇总内层 BusinessForm/BusinessTable。自定义向导或编辑器通过 useDraftStatus(dirty) 加入同一保护。宿主路由确认离开或在 beforeunload 提示，组件本身不假设 React Router。采购工作台切换目录保持挂载与草稿，其他示例离开前确认丢弃；刷新后仅恢复已保存数据。

## 扩展和验收

1. 新业务模块先声明 schema、适配器和页面，优先复用现有组件。
2. 扩展公共能力时同步公开类型、实现、示例、目录清单和文档。
3. 公共 UI 使用主题令牌，标题与说明同行，操作、筛选、分页和内联表单保持单行；超宽时在本区域横向滚动，长说明省略并通过悬停查看。表单内容、正文和错误信息仍保留可读的多行布局。不得加载若依 Bootstrap/jQuery 样式覆盖现有风格。
4. 业务 API 和服务端权限不进入通用组件。保留加载、空数据、失败、取消、只读、失败保留输入和窄屏状态。
5. 运行构建、逻辑测试、浏览器测试和架构检查；验证真实操作，不能只检查控件存在。
6. 新组件域应新增独立组件、示例和测试，再更新注册状态；不要把业务依赖带入公共层。

## 上游来源

若依官方仓库 https://github.com/yangzongzhuan/RuoYi 。对照版本 d6708994364bfbb472c96380d6129e24303b3228，MIT 许可证。源代码与 LICENSE 保留在 references/ruoyi，仅用于对照。映射见 docs/FEATURE_PARITY.md，授权见 THIRD_PARTY_NOTICES.md。

## X6 SOP／ER 编辑器

从公开入口导入 `SopEditor` 或 `ErEditor`，宿主使用已有 `ThemeProvider` 与 `ModalProvider` 并导入公共样式。两个入口内部复用 `DiagramCanvas`，使用 X6 3.1.7 的 Selection、History、Clipboard、Keyboard、Snapline、Transform 和 Export。组件中心提供 `#/diagrams/sop`、`#/diagrams/er`；节点面板支持拖放与点击，画布支持连线、框选、缩放，属性面板编辑对象；工具栏提供复制/粘贴、撤销/重做、PNG/SVG 与 JSON 导出。SOP 节点支持缩放和旋转；ER 表由表头和字段子节点组成，字段端口连接。

`initialDocument` 接收 `DiagramDocument` 初始快照，`onChange(document)` 接收经校验的最新图，`validateLink(kind, nodes, source, target)` 可覆盖示例规则；`storageKey` 可选，只有传入时才提供本机保存／打开按钮。组件不访问业务接口，不判定角色权限。`initialDocument` 仅在挂载时读取；需要切换到另一个文档时，由宿主处理未保存提示并使用不同的 React key。宿主负责实际服务端保存、版本和权限。画布聚焦时可用 Ctrl/Cmd+C、V、X、Z 和 Shift+Z；输入框内快捷键不被画布截获。

```tsx
import { SopEditor, ErEditor, type DiagramDocument } from '@/components';
const onDraftChange = (draft: DiagramDocument) => { /* 宿主处理草稿 */ };
<SopEditor initialDocument={sopDocument} onChange={onDraftChange} />
<ErEditor initialDocument={erDocument} onChange={onDraftChange} />
```

JSON 格式当前为 `schemaVersion: 1`：图类型、节点与关系均有稳定 ID；字段保存表 ID、名称、类型、角色、空值、默认值和说明，关系保存源／目标字段 ID 和可选基数。导入先验证格式、数量、端点及调用方连线规则，无效文件保留原图；兼容此前 rc.3 的版本 1 文件。示例默认允许同类型 FK 指向 PK 或 UNIQUE，包含同表不同字段；这不是数据库的通用规则。数据文件和本机存储不会执行流程或数据库 DDL。

官方参考：[X6 Flow Chart](https://x6.antv.antgroup.com/en/examples/showcase/practices/flowchart/) 和 [X6 ER](https://x6.antv.antgroup.com/en/examples/showcase/practices/er/)。项目组件结合其交互能力实现，并非官方完整应用的逐字嵌入；第三方许可证见 `licenses/antv-x6-MIT.txt`。实际业务迁移和用户 UAT 分开验收。
# X6 官方示例与完整引擎接口

组件中心“X6 图编辑 → X6 官方示例”收录 v3.1.7 官网 113 个示例及官方仓库示例应用。示例在隔离页面中运行，源码与样例数据固定到上游 commit `172e9df9c42591c685434b5fa78dbfb37db901ac`；可按分类或名称查找。示例数据本地提供，部分上游图标和图片仍需网络。

`import { X6 } from './components'` 可访问固定版本的完整 X6 导出；SOP 和 ER 编辑器仍作为宿主可复用组件提供。官方示例与自建编辑器是不同的入口，不把示例本身描述成生产业务系统。官网上游两个无法解析的示例导入由 Vite 构建适配，不修改上游原文件；ELK 的浏览器入口使用 bundled 版本。许可和第三方依赖见 `THIRD_PARTY_NOTICES.md`。
