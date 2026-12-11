# 若依示例与 React 组件映射

以若依官方提交 `d6708994364bfbb472c96380d6129e24303b3228` 的实例演示目录为对照，覆盖 21 个表单、32 个表格、3 个弹窗、2 个操作、4 个报表、2 个图标入口的主要使用流程。每行均有可运行 React 示例、公共组件和上游 HTML。原始 HTML/Java 保留在 references，不在 React 中执行。

这是一套功能迁移与扩展实现，不是 jQuery/Bootstrap 插件、动画、全部参数和 Java 服务端的逐行移植。六个组件域均已接入 React 示例。

## 表单

| 若依入口 | React 路由 | 公共组件 | 已实现流程 |
| --- | --- | --- | --- |
| [按钮](../references/ruoyi/templates/form/button.html) | /#/forms/button | Button、DropdownMenu | 尺寸、状态、加载、分组与下拉操作 |
| [栅格](../references/ruoyi/templates/form/grid.html) | /#/forms/grid | Card | 12 列响应式布局、偏移、嵌套与顺序 |
| [下拉框](../references/ruoyi/templates/form/select.html) | /#/forms/select | BusinessForm、Autocomplete | 单选、多选、搜索、禁用选项与联动 |
| [时间轴](../references/ruoyi/templates/form/timeline.html) | /#/forms/timeline | Timeline | 动态新增事件、时间与状态展示 |
| [进度条](../references/ruoyi/templates/form/progress_bars.html) | /#/forms/progress_bars | Progress | 普通、条纹、动画、分段与进度控制 |
| [基本表单](../references/ruoyi/templates/form/basic.html) | /#/forms/basic | BusinessForm、FormDialog | 基础字段、横向、内联与弹出表单 |
| [卡片列表](../references/ruoyi/templates/form/cards.html) | /#/forms/cards | Card、FormDialog | 搜索、分页、详情与编辑回填 |
| [功能扩展](../references/ruoyi/templates/form/jasny.html) | /#/forms/jasny | MaskedInput、FileUpload | 输入掩码、固定格式与附件预览 |
| [拖动排序](../references/ruoyi/templates/form/sortable.html) | /#/forms/sortable | SortableBoard | 列表内排序、跨分组拖动与键盘替代操作 |
| [单据打印](../references/ruoyi/templates/form/invoice.html) | /#/forms/invoice | PrintPreview | 明细计算、预览、打印与保存 PDF |
| [标签与提示](../references/ruoyi/templates/form/labels_tips.html) | /#/forms/labels_tips | Badge、Notice、Tooltip、Popover | 徽章、通知、关闭、工具提示与点击提示 |
| [选项卡与面板](../references/ruoyi/templates/form/tabs_panels.html) | /#/forms/tabs_panels | Tabs、Accordion、Card | 键盘选项卡、折叠面板与动态内容 |
| [表单校验](../references/ruoyi/templates/form/validate.html) | /#/forms/validate | BusinessForm | 必填、格式、数值、重复输入与异步校验 |
| [表单向导](../references/ruoyi/templates/form/wizard.html) | /#/forms/wizard | BusinessForm | 分步校验、返回修改与最终统一提交 |
| [文件上传](../references/ruoyi/templates/form/upload.html) | /#/forms/upload | FileUpload、BusinessForm | 文件选择、拖入、类型/大小校验、预览与移除 |
| [日期和时间](../references/ruoyi/templates/form/datetime.html) | /#/forms/datetime | BusinessForm | 日期、月份、周、时间、范围与跨字段校验 |
| [富文本编辑器](../references/ruoyi/templates/form/summernote.html) | /#/forms/summernote | BusinessForm | 格式、列表、链接、图片、表格与 HTML 源码 |
| [左右互选](../references/ruoyi/templates/form/duallistbox.html) | /#/forms/duallistbox | Transfer | 两侧搜索、勾选、批量移入移出 |
| [搜索自动补全](../references/ruoyi/templates/form/autocomplete.html) | /#/forms/autocomplete | Autocomplete | 本地/异步候选、键盘选择、取消过时请求 |
| [多级联动下拉](../references/ruoyi/templates/form/cxselect.html) | /#/forms/cxselect | Cascader、BusinessForm | 父级变化清空子级、路径选择与禁用项 |
| [局部刷新](../references/ruoyi/templates/form/localrefresh.html) | /#/forms/localrefresh | AsyncPanel | 独立加载、错误重试与保留其他区域输入 |

## 表格

| 若依入口 | React 路由 | 公共组件 | 已实现流程 |
| --- | --- | --- | --- |
| [查询条件](../references/ruoyi/templates/table/search.html) | /#/tables/search | BusinessTable | 关键词、字段条件与每列表头筛选 |
| [数据汇总](../references/ruoyi/templates/table/footer.html) | /#/tables/footer | BusinessTable | 筛选结果、本页、已选记录的汇总 |
| [组合表头](../references/ruoyi/templates/table/groupHeader.html) | /#/tables/groupHeader | BusinessTable | 通过列配置组合分组表头 |
| [表格导出](../references/ruoyi/templates/table/export.html) | /#/tables/export | BusinessTable | 筛选结果与勾选记录导出 XLSX |
| [全文索引](../references/ruoyi/templates/table/textSearch.html) | /#/tables/textSearch | BusinessTable | 搜索全部字段，包含隐藏与派生列 |
| [导出选择列](../references/ruoyi/templates/table/exportSelected.html) | /#/tables/exportSelected | BusinessTable | 选择导出字段与字段顺序 |
| [翻页记住选择](../references/ruoyi/templates/table/remember.html) | /#/tables/remember | BusinessTable | 稳定 ID 跨分页、排序和筛选保留勾选 |
| [表格保存状态](../references/ruoyi/templates/table/cookie.html) | /#/tables/cookie | BusinessTable | 列布局、筛选、排序、分页与选择记忆 |
| [跳转指定页](../references/ruoyi/templates/table/pageGo.html) | /#/tables/pageGo | BusinessTable | 页码输入、分页大小与越界修正 |
| [自定义查询参数](../references/ruoyi/templates/table/params.html) | /#/tables/params | BusinessTable、BusinessForm | 查询配置在适配器层接入服务 |
| [多个表格](../references/ruoyi/templates/table/multi.html) | /#/tables/multi | BusinessTable | 独立数据、视图存储、活动表格与快捷键 |
| [按钮加载表格](../references/ruoyi/templates/table/button.html) | /#/tables/button | BusinessTable | 按需加载、重新加载与草稿保护 |
| [直接加载数据](../references/ruoyi/templates/table/data.html) | /#/tables/data | BusinessTable | 通过标准加载接口传入本地或远端数据 |
| [冻结列](../references/ruoyi/templates/table/fixedColumns.html) | /#/tables/fixedColumns | BusinessTable | 冻结左侧任意数量列 |
| [自定义事件](../references/ruoyi/templates/table/event.html) | /#/tables/event | BusinessTable | 单元格、表头、勾选和保存事件 |
| [表头格式化](../references/ruoyi/templates/table/headerStyle.html) | /#/tables/headerStyle | BusinessTable | 标题、单位、分组和强调配置 |
| [细节视图](../references/ruoyi/templates/table/detail.html) | /#/tables/detail | BusinessTable | 稳定记录详情与只读字段 |
| [父子视图](../references/ruoyi/templates/table/child.html) | /#/tables/child | BusinessTable | 子项新增、编辑、删除与共同历史 |
| [图片预览](../references/ruoyi/templates/table/image.html) | /#/tables/image | BusinessTable | 缩略图、大图、导航、缩放与旋转 |
| [动态增删改查](../references/ruoyi/templates/table/curd.html) | /#/tables/curd | BusinessTable | 新增、编辑、批量删除与数据回填 |
| [行拖拽](../references/ruoyi/templates/table/reorderRows.html) | /#/tables/reorderRows | BusinessTable | 拖动当前页行标调整显示顺序 |
| [列拖拽](../references/ruoyi/templates/table/reorderColumns.html) | /#/tables/reorderColumns | BusinessTable | 拖动表头调整顺序，按字段定位编辑 |
| [列宽拖动](../references/ruoyi/templates/table/resizable.html) | /#/tables/resizable | BusinessTable | 调整列宽并保留视图 |
| [行内编辑](../references/ruoyi/templates/table/editable.html) | /#/tables/editable | BusinessTable | 双击、粘贴、填充、校验与撤销重做 |
| [主子表提交](../references/ruoyi/templates/table/subdata.html) | /#/tables/subdata | BusinessTable | 主表与子项变更在同一事务中校验和保存 |
| [自动刷新](../references/ruoyi/templates/table/refresh.html) | /#/tables/refresh | BusinessTable | 手动/定时刷新，输入或草稿期间暂停 |
| [表格打印](../references/ruoyi/templates/table/print.html) | /#/tables/print | BusinessTable | 完整结果预览、指定列与打印范围 |
| [动态列](../references/ruoyi/templates/table/dynamicColumns.html) | /#/tables/dynamicColumns | BusinessTable | 运行时增加派生字段与显示配置 |
| [虚拟滚动](../references/ruoyi/templates/table/virtualScroll.html) | /#/tables/virtualScroll | BusinessTable | 一万行 Canvas 虚拟绘制，不创建一万行 DOM |
| [自定义视图分页](../references/ruoyi/templates/table/customView.html) | /#/tables/customView | BusinessTable | 网格与卡片共用筛选、分页、勾选和编辑 |
| [异步表格树](../references/ruoyi/templates/table/asynTree.html) | /#/tables/asynTree | AsyncTreeTable | 按节点请求、缓存、错误重试与节点选择 |
| [其他操作](../references/ruoyi/templates/table/other.html) | /#/tables/other | BusinessTable | 公开实例接口获取记录、选择与控制视图 |

## 弹窗

| 若依入口 | React 路由 | 公共组件 | 已实现流程 |
| --- | --- | --- | --- |
| [模态窗口](../references/ruoyi/templates/modal/dialog.html) | /#/dialogs/dialog | Modal、FormDialog | 尺寸、全屏、嵌套、异步提交与关闭保护 |
| [弹层组件](../references/ruoyi/templates/modal/layer.html) | /#/dialogs/layer | ModalProvider、WorkspaceTabs | 信息、确认、输入、通知、加载与页签 |
| [弹层表格](../references/ruoyi/templates/modal/table.html) | /#/dialogs/table | RecordPicker | 多选、单选、跨页选择与父窗口回填 |

## 操作

| 若依入口 | React 路由 | 公共组件 | 已实现流程 |
| --- | --- | --- | --- |
| [表格操作](../references/ruoyi/templates/operate/table.html) | /#/operations/table | ActionBar、BusinessTable | 新增、修改、删除、详情、导入导出与清空 |
| [其他操作](../references/ruoyi/templates/operate/other.html) | /#/operations/other | BusinessForm、useOperation | 异步保存、保留输入、刷新数据与失败重试 |

## 报表

| 若依入口 | React 路由 | 公共组件 | 已实现流程 |
| --- | --- | --- | --- |
| [ECharts 图表](../references/ruoyi/templates/report/echarts.html) | /#/reports/echarts | ReportChart、ReportDashboard | 九类图表、图例、缩放、地图、数据视图与图片导出 |
| [Peity 迷你图](../references/ruoyi/templates/report/peity.html) | /#/reports/peity | MiniChart | 饼图、环形、折线、柱状与动态更新 |
| [Sparkline 趋势图](../references/ruoyi/templates/report/sparkline.html) | /#/reports/sparkline | MiniChart | 正负柱、三态、离散、面积与尺寸配置 |
| [图表组合](../references/ruoyi/templates/report/metrics.html) | /#/reports/metrics | ReportDashboard、MetricCard、MiniChart | 指标对比、季度销量、访问量、使用率与图表组合 |

## 图标

| 若依入口 | React 路由 | 公共组件 | 已实现流程 |
| --- | --- | --- | --- |
| [Font Awesome](../references/ruoyi/templates/icon/fontawesome.html) | /#/icons/fontawesome | AppIcon、IconBrowser、IconPicker | 完整图标库、分类搜索、别名兼容与代码复制 |
| [Glyphicons](../references/ruoyi/templates/icon/glyphicons.html) | /#/icons/glyphicons | AppIcon、IconBrowser、IconPicker | 本地图标、预览设置、表单选择与菜单接入 |

## 运行边界

- 日期时间使用原生控件，富文本使用 Tiptap，表格使用 Glide Canvas；保持现有主题，没有引入若依样式。
- 上传只保留 File 与本地预览，模块负责 multipart API；不提供现成文件服务器。
- 打印由浏览器处理，保存 PDF 取决于浏览器的打印目标。
- 保存与查询是本地适配器；HTTP 适配器提供协议边界，后端事务、鉴权、服务端分页仍需业务实现。
- 模态框以 React 回调/Promise 回填；不执行 layer/iframe/父窗口 jQuery 全局函数。
- 主子表共用撤销重做与原子保存；异步树是独立按节点加载组件，不包含主子表编辑历史。
- Excel 是 XLSX 导入导出与业务值校验；拖拽填充采用重复模式，不包含公式引擎、宏或数字序列推断。
- 操作条通过勾选记录调用公共表格句柄；增删改/清空进入共同草稿与撤销历史，保存后才持久化。修改与详情使用勾选+工具条，无逐行 jQuery 按钮。
- 保存后刷新改为重载当前资料，不整页 location.reload，其他表单草稿保留。写入成功但刷新失败标为警告，仅重试读取；取消不能回滚已经提交的后端写入。
- 报表覆盖九种现代 ECharts 类型，统一查询/数据视图/PNG/放大；Peity/Sparkline 用 React SVG 实现主要图形与动态行为，不运行原插件。示例通过选择器切换大图，并非原页面布局复刻。
- 报表为确定性演示数据，真实聚合服务通过模块加载函数接入；地图是 Apache ECharts 4.9.0 固定 GeoJSON，来源与授权独立归档。
- 图标保留两套完整字体的全部名称，按字形合并别名；仅使用本地 WOFF2 和白名单字符映射，不加载 Bootstrap/Font Awesome 的全局 CSS 或 JS。选择器、表单字段及菜单统一使用 AppIcon。
