# 报表组件与 AGENT 接入规范

从 @/components 导入公共 UI 和类型。查询字段、接口、权限、地理数据、默认值和数据映射放在模块 schema.ts/api.ts/index.tsx；新模块继续使用 module.json 的 menu.parentId 挂载，最多四层。沿用蓝白主题和单行控件；超宽工具栏只在自身横向滚动。

## 对照范围

| 入口 | React 实现 |
| --- | --- |
| /#/reports 或 /#/reports/echarts | 折线、柱状、散点、K线、饼图、雷达、仪表盘、漏斗、中国地图；图例、缩放、平移、类型切换、还原、放大、图片与数据视图 |
| /#/reports/peity | 饼图、环形、折线、柱状；输入校验、尺寸、手动/自动更新、点击或键盘回调 |
| /#/reports/sparkline | 面积/双序列趋势、正负柱、饼图、三态、离散、尺寸配置 |
| /#/reports/metrics | 季度销量、访问量、平均停留时间、指标涨跌、使用率/占比、收入与成本组合、消息类入口回调 |

若依固定版本的 4 个 HTML 和 DemoReportController.java 保留在 references/ruoyi，不执行 Java/jQuery。Peity/Sparkline 行为以 React SVG 实现，不包含原插件的所有参数。ECharts 使用现代 candlestick 替代旧版 k 类型；图表通过选择器切换，避免同时堆叠九个大图。

## 图表组件

~~~tsx
import { ReportChart, type ReportChartOption } from '@/components';
const option: ReportChartOption = {
  tooltip: { trigger: 'axis', renderMode: 'richText', confine: true },
  legend: { data: ['订单'] },
  xAxis: { type: 'category', data: ['周一', '周二'] },
  yAxis: { type: 'value' },
  series: [{ name: '订单', type: 'bar', data: [20, 35] }],
};
<ReportChart title="订单统计" option={option} height={360}
  data={{ columns: ['日期', '订单'], rows: [['周一', 20], ['周二', 35]] }}
  loading={loading} error={error} empty={!loading && !error && !rows.length}
  onRetry={refresh} onPointClick={point => openDetails(point)} />
~~~

| 属性 | 约定 |
| --- | --- |
| title / option | 必填；option 为 ReportChartOption，与已注册的九种图表一致 |
| height | 默认 360；父容器决定宽度，ResizeObserver 自动适配，包括弹窗和窄屏 |
| data | 可选 ReportTableData：columns:string[]、rows:(string/number/null)[][]；只读表格，空值显示 — |
| loading / empty / error / onRetry | 加载/空数据/失败状态；图片、还原、放大仅在图表可用时启用 |
| maps | 可选 { name, geoJSON }[]；series.map 使用相同稳定名称，加入模块/版本前缀避免全局冲突 |
| onPointClick | 返回 name、seriesName、dataIndex、value；业务映射到稳定业务 ID，禁止把 dataIndex 当数据库 ID |
| expandable | 默认 true；放大使用公共 Modal，退出恢复焦点 |

ref:ReportChartHandle 提供 exportImage()、restore()、resize()。图片为白底 PNG，当前视图按 2 倍像素导出；数据视图为完整传入数据，缩放或图例隐藏不删除数据。还原恢复初始 option 的图例/缩放等状态；业务切换图表类型重新应用完整 option。

引擎通过 dynamic import 按需加载，公共入口不立即加载 ECharts；初始化前检查容器尺寸。组件负责监听解绑、ResizeObserver 和 dispose。option/data 使用 useMemo 保持稳定；回调读取最新 props。扩展其他图表时，必须同时修改 reports/engine.ts 的注册与公开类型，再增加运行示例和测试。不要在业务页面手动 echarts.init 或监听 window.resize。

option 是受信任的程序配置。不要直接执行接口返回的 formatter/HTML/JS，建议保持 richText tooltip。接口仅返回数据，模块负责生成 option。

## 查询与数据边界

~~~tsx
import { useState } from 'react';
import { useReportData, ReportChart } from '@/components';
// 模块级稳定函数；API 请求遵守取消信号。
const load = (query: ReportQuery, signal: AbortSignal) => api.loadReport(query, signal);
function ReportsPage() {
  const [draft, setDraft] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const { data, loading, error, refresh } = useReportData(load, query);
  // 查询按钮提交 setQuery({...draft})；输入草稿不立即改变结果。
  // 图表、指标、数据视图及 XLSX 都从 data 派生。
}
~~~

useReportData 自动请求，query/load 引用变化会重载；refresh 重试当前已应用的查询。新请求和卸载取消前一个 AbortSignal，序号检查阻止过时响应覆盖新结果。失败保留上次成功 data，宿主应展示错误或明确标识旧数据，并禁止导出旧数据冒充当前查询。错误以 Error reject，不要静默返回空数组掩盖故障。

示例提供周期/区域、查询/刷新、导出完整查询明细、模拟下次失败和空数据。模拟失败只触发一次，重试恢复。数据为确定性的演示数据，指标、明细与图表从同一结果派生。中国地图为 Apache ECharts 4.9.0 的本地固定 GeoJSON（34 个省级要素）；来源/哈希/授权在 src/assets/maps/SOURCE.json，不会在线更新。真实数据、鉴权、服务端聚合和大数据量导出由模块适配器接入；没有接通外部分析平台或后台报表服务。

查询导出使用现有 downloadExcel / ColumnSpec / DataRow，导出成功查询的全部明细；图表 PNG 和明细 XLSX 是两种独立操作。导出行从相同 data 派生，不读取 Canvas 或当前屏幕点数。

## 迷你图与指标

~~~tsx
import { MiniChart, MetricCard, ReportDashboard, parseMiniValues } from '@/components';
<MiniChart type="line" values={[5, -3, 0, 8]} label="订单趋势"
  width={140} height={48} area comparison={[3, 2, 0, 5]}
  onValueClick={(index, value) => selectPoint(index, value)} />
<MetricCard label="收入" value={1200} previous={1000} unit="元"
  precision={2} trend={[100, 120, 180]} />
<ReportDashboard metrics={metrics} panels={panels} />
~~~

MiniChart 接收 1–2,000 个有限数字，支持 line/bar/pie/donut/tristate/discrete。bar 保留正负基线，tristate 按正/零/负绘制，discrete 绘制离散短线；comparison 用于折线对比。饼图/环形拒绝负数，全零显示空环；不会把 NaN 当零。parseMiniValues 校验逗号/中文逗号/空格输入。可配置 color、negativeColor、area、宽高，默认使用主题色。每个点有原生提示，回调点支持 Enter/空格，图表提供可读名称。

MetricDefinition 包含 id、label、value、previous、unit、precision、lowerIsBetter、trend。previous 缺失或从零变为非零时不伪造百分比；负基期使用绝对基期计算。lowerIsBetter 用于成本等指标的好坏色彩。ReportDashboard 的 metrics 按指标网格呈现，panels 为带 id 的 ReportChartProps 数组，业务自己提供空数据/错误状态。

动态演示每秒更新，标签页隐藏时暂停，卸载清除定时器；输入时停止自动更新避免覆盖编辑。业务自动刷新也须遵守可见性、取消和草稿保护，不创建永久的模块级定时器。

## 验收与来源

新增能力同步更新公开类型、示例、docs/component-catalog.json 与 COMPONENT_CONTRACT.md。运行 pnpm catalog:generate、pnpm check、pnpm test:e2e，验证九种图表、请求失败重试、空结果、查询导出、PNG、放大焦点、迷你图校验/动态更新、窄屏和旧模块回归。

官方参考：[若依报表源码](https://github.com/yangzongzhuan/RuoYi/tree/d6708994364bfbb472c96380d6129e24303b3228/ruoyi-admin/src/main/resources/templates/demo/report)、[ECharts 按需引入](https://echarts.apache.org/handbook/en/basics/import/)、[尺寸与释放](https://echarts.apache.org/handbook/en/concepts/chart-size/)。许可保留在 references/ruoyi/LICENSE、licenses/echarts@6.1.0、licenses/zrender@6.1.0、licenses/echarts-map@4.9.0。

## 全站 Light / Dark

ReportChart 与 MiniChart 自动读取 useThemeMode()，主题切换只更新外观，不重新加载查询数据。自定义 option 中的颜色通过 getBlueTheme(mode)/getBlueChartColors(mode) 生成，随模式重新计算；不要硬编码固定浅色轴线、标签或提示框颜色。公共层负责坐标、图例、工具栏、缩放条、富文本提示、背景与导出 PNG 配色，并保留图表实例。打印/XLSX 为独立文档配色。纯选项生成器和 Node 测试从 @/adapters 导入颜色工具。完整规范见 THEME.md。
