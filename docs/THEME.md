# HOREY Blue · Light / Dark 配色规范

## 当前 ERP 原型全局接入

2026-11-30 修订 `global-components-20261130`：业务协同工作台全部22模块沿用本主题。顶部公共 ThemeToggle 控制导航、表格/卡片/图片视图、字段/关联控件、Modal/抽屉/确认、仪表盘与图表；首屏脚本直接编译 preference.ts。旧 ERP CSS 仅在原型适配层映射到 --ui-*，不复制色板，不用filter反色。SVG/条形图引用 --ui-chart-1…5（来自同一JSON chartSeries），状态使用语义状态色。主题规范局部Light/Dark对照继续隔离。生产18000工程未在本批部署。


版本 6。品牌为 HOREY，主色为 Blue 600 #2563EB。Light 使用淡蓝灰导航，Dark 使用深蓝灰导航与蓝灰内容表面，配合低饱和背景、清晰边框和紧凑单行控件。机器定义在 src/theme/blue-theme.json；预览为 /#/theme。

全站已经接入 Light/Dark。顶部按钮显示当前模式，点击切换；默认 Light，本机 localStorage 的 tablelab:theme:v1 记住选择，刷新和重启浏览器后恢复。同源标签页自动同步；存储不可用时仍可在当前页面切换。不会跟随系统偏好自动改变用户选择。/#/theme 中的预览选择仍只影响对照区域。

Vite 从同一 JSON 注入首屏脚本，在 React 渲染前设置 documentElement 的 data-ui-theme、color-scheme 和变量，避免先显示错误主题。ThemeProvider 后续维护文档、浏览器主题色和偏好，不读取或改写业务草稿。

## 核心配色

| 用途 | Light | Dark |
| --- | --- | --- |
| 页面背景 | #F6F8FC | #11151C |
| 卡片表面 | #FFFFFF | #1B222D |
| 浮层表面 | #FFFFFF | #293343 |
| 表头/次级表面 | #F8FAFC | #232D3B |
| 主按钮 | #2563EB | #2563EB |
| 主按钮文字 | #FFFFFF | #FFFFFF |
| 链接/强调 | #2563EB | #8CB8FF |
| 轻强调背景 | #EFF6FF | #233853 |
| 主要文字 | #25324A | #E6EBF2 |
| 次要文字 | #526887 | #B9C5D6 |
| 辅助文字/占位符 | #5B6B82 | #9CAEC5 |
| 装饰边框 | #DFE5EE | #344255 |
| 控件边框 | #7E8FA8 | #73859D |
| 选中背景 | #E8F0FF | #2A4468 |
| 焦点 | #2563EB | #8CB8FF |
| 导航背景 | #EEF4FF | #1E2D46 |
| 导航文字 | #334155 | #DBE7FA |
| 导航选中背景 | #E8F0FF | #294365 |
| 导航选中文字 | #2563EB | #C4DCFF |

Dark 使用低饱和石墨背景、蓝灰卡片和柔和浅蓝强调区分内容，不做反色或纯黑/纯白互换。链接比按钮更亮，避免深色背景上的低对比蓝字。按钮色与强调色分开使用。

## 状态语义

| 状态 | Light 前景 / 背景 | Dark 前景 / 背景 |
| --- | --- | --- |
| 成功 | #227A56 / #EAF7F0 | #80D2B1 / #1B332D |
| 警告 | #8B5A12 / #FFF6E6 | #EFC780 / #3B3020 |
| 错误/危险 | #B93D43 / #FFF0F0 | #F8A1AA / #3C2630 |
| 信息 | #1D4ED8 / #EFF6FF | #A6C8FF / #223651 |

红色仅用于错误与破坏性操作，不作普通强调。状态同时提供文字/图标；不能只凭红绿区分。禁用状态使用 disabledSurface/textDisabled，不承载必需信息。

品牌仅显示 HOREY 文字标识与 H 字母图标，不附加副标题；蓝色图标背景搭配白色字形。提示条使用 inverseSurface/onInverse，阴影使用 shadowColor，与导航背景解耦。侧栏和移动端抽屉共用 nav/navText/navSelected/navSelectedText/navBadge/navBadgeText 令牌，禁止固定为深色或让徽标继承不合适的正文颜色。品牌显示调整不改变既有存储键、路由和图标字体命名空间。

## 语义变量

业务使用 --ui-bg、--ui-surface、--ui-raised、--ui-subtle、--ui-text、--ui-label、--ui-muted、--ui-border、--ui-border-strong、--ui-selection、--ui-focus。完整映射以 JSON 的 cssVariables 为准。

--ui-primary / --ui-primary-hover 用于链接、焦点和强调图形；--ui-action-bg / --ui-action-hover / --ui-on-action 用于主按钮。不要把深色的亮蓝强调色直接当作白字按钮背景。

Blue 50–950 色阶只用于维护主题与特殊数据图形；业务页面不得根据外观临时硬编码 HEX，也不得把主题值写进业务接口。

## React 接入

~~~tsx
import { ThemeProvider, ModalProvider, BlueThemeScope, Button, Card } from '@/components';
// 宿主入口只包裹一次：
<ThemeProvider><ModalProvider><App /></ModalProvider></ThemeProvider>
// 可选：独立对照区域
<BlueThemeScope mode="dark" label="业务预览">
  <Card title="库存台账">
    <Button variant="primary">新增记录</Button>
  </Card>
</BlueThemeScope>
~~~

应用入口已导入 components/styles.css；独立接入时也要导入一次。宿主使用 ThemeProvider 和 useTheme() 的 mode/setMode/toggleMode 控制全局选择。公共 UI 使用 useThemeMode() 读取当前有效模式：局部 BlueThemeScope 会覆盖该模式，始终优先于全局模式。服务式弹窗与通知使用全局主题，受控 Modal 继承其所在作用域。

BlueThemeScope 支持 mode、label、className、children；输出 data-ui-theme 与局部 CSS 变量，支持嵌套，不修改 document、系统偏好或其他页面。

BLUE_THEME / getBlueTheme(mode) 提供只读定义；blueThemeVariables(mode) 返回变量；blueThemeCss(mode?) 返回 CSS 文本；未传 mode 时输出两套。下载 JSON/CSS 和预览使用同一个源，不能维护多份不同色值。

getBlueGridColors(mode) 返回 Glide Canvas 的基础颜色；脏单元格、错误、选中、冻结区也需映射到相同语义色。getBlueChartColors(mode) 返回背景/文字/网格线/系列色；ECharts 切换颜色后必须 setOption 或重建，不能对 Canvas 用 CSS filter。

页面壳层、所有原生/公共表单控件、富文本、日期时间、自动补全、主子表/树表/卡片、导入预览、表头筛选、弹窗/通知、图标及操作条已统一使用语义变量。BusinessTable 通过 React 模式上下文更新 Canvas 的基础色与脏数据、错误、只读、选中、表头和编辑浮层，不更换实例 key。ReportChart 重绘背景、文本、坐标、图例、提示与工具栏，SVG 系列使用同一配色。主题变化不重新加载报表数据，保留当前图表实例；自定义选项中的业务色由模块按模式生成。

切换主题不得清空输入、校验、勾选、分页、筛选、主子表草稿或撤销重做；不要用 mode 作为 React key，不重建富文本编辑器或数据适配器。打印和 XLSX 文档采用独立白底配色，图片内容及用户显式设置的富文本颜色不做反色；报表 PNG 按当前主题导出，避免白底上出现浅色文字。

修改 JSON 后运行 pnpm theme:generate，更新生成的 tokens.css；不要手改生成文件。纯 Node 数据/图表选项生成器从 @/adapters 获取配色工具，避免 UI barrel 引入 CSS。

## 紧凑布局

- 标准控件高度 34px、紧凑 32px；表格行 40px。
- 控件圆角 6px、卡片 10px；间距 4 / 8 / 12 / 16 / 24px。
- 工具栏、筛选、分页、按钮组使用 flex-wrap:nowrap、white-space:nowrap、局部 overflow-x:auto。
- 长名称用省略号并保留悬停/详情；不靠缩小至难以阅读来容纳全部控件。
- 正文、错误说明、表单内容可按语义换行；“不换行”约束针对控制条和数据单元格。
- 每组一个主要按钮；主操作蓝、次操作描边、破坏性操作红。焦点 outline 2px、offset 2px。

## 对比度与验收

普通文字及占位符目标至少 4.5:1，大字至少 3:1；必要控件状态/图形线索至少 3:1。装饰分隔线不等于控件边界。禁用元素有相应例外，但不可用淡字表达必需内容。依据 W3C [文字对比度](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) 与 [非文字对比度](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)。

JSON 中列出不透明配对，blueThemeContrast 返回原始比值，测试按未四舍五入值判断。透明层、渐变、图片、悬停/焦点以及业务最终组合需要单独验收；令牌配对通过不等于整个站点完成 WCAG 审核。

AGENT 修改主题时同步 JSON、预览、调用文档和测试。验证浅/深色文本、按钮、边框、焦点、错误与禁用状态，确认首屏偏好恢复、跨标签同步、存储异常降级、预览隔离、嵌套、弹窗、Canvas 实际像素与编辑、报表导出、草稿/撤销保留以及 390px 下单行控制条。保持原有业务功能和六个组件域的回归通过。

## 固定磨砂导航

顶部导航与侧栏共用当前 nav 的 82% 半透明颜色、18px backdrop blur 和 140% saturation，边框和阴影使用既有语义色。Light/Dark 共用这一规则；不支持 backdrop-filter 时保留实色表面。展开侧栏从 252px 缩窄约 20% 至 202px，中等桌面为 187px，收起仍为 72px。几何与层级由 src/catalog/shell.css 管理，主内容始终预留导航高度，面包屑与本地演示保持在工作区独立一行。
