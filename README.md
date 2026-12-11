# HOREY · 组件系统

本仓库独立维护组件系统，初始源码取自系统构建仓库候选版本 `1.1.0-rc.5`，来源提交 `5c5e23990ebfd8536f805d3afb795f2bca0bd251`。仓库只包含组件系统及其本地示例，不包含原业务仓库的 Git 历史。该版本为候选版本，尚需人工验收。

统一使用 HOREY 蓝色操作色、Light/Dark 语义表面、同色磨砂导航和紧凑单行工具栏。表单、表格、弹窗、操作、报表、图标六个域均可复用；业务字段、数据适配器、示例、导航与公共组件分层。

| 组件域 | 当前状态 |
| --- | --- |
| 表单 | 21 个入口：基础字段、布局、校验、联动、向导、上传、富文本、拖动排序、局部刷新等 |
| 表格 | 32 个入口：筛选、排序、分页、显隐、Excel、主子表、虚拟滚动、事件、自定义视图等 |
| 弹窗 | 3 个入口：模态窗口、消息/确认/输入/相册/页签、单选/多选表格回填 |
| 操作 | 2 个入口：记录增删改查、导入导出/模板/清空、异步保存与刷新、失败重试 |
| 报表 | 4 个入口：九类 ECharts、Peity/Sparkline 迷你图、指标与图表组合；查询、PNG/XLSX、数据视图 |
| 图标 | 2 个入口：Font Awesome/Glyphicons 完整清单、中文/别名搜索、预览复制、表单选择及菜单/按钮接入 |
| 图编辑 | AntV X6 3.1.7 核心接口、官方 113 个示例及示例应用、SOP 和 ER 编辑器 |

原采购工作台完整保留批量粘贴、拖拽重复填充、最多 100 步撤销重做、子项增删改、主子表原子批量保存，以及 Excel 导入预览校验和筛选/勾选导出。另有独立客户档案模块展示不同业务 schema 的复用。

## 启动与访问

需要 Node.js 22.12+（或 20.19+）及 pnpm；本工程固定 pnpm 11.25.0。pnpm-workspace.yaml 仅允许锁文件中的 esbuild 执行必需的安装脚本。

```powershell
pnpm install --frozen-lockfile
pnpm start       # Windows 隐藏独立后台进程；重复执行复用健康服务
# 或 pnpm dev    # 常规 Vite 前台开发，需要保持终端运行
```

打开 http://127.0.0.1:5173/ 。`start-demo.cmd` 可双击启动，`pnpm start 5174` 可换端口。后台进程信息和日志位于 `.demo-runtime/`；重启电脑后重新启动。

| 地址 | 内容 |
| --- | --- |
| / 或 /#/tables/workbench | 原采购批量编辑工作台 |
| /#/forms/basic | 表单组件目录 |
| /#/tables/search | 表格组件目录 |
| /#/dialogs/dialog | 弹窗组件目录 |
| /#/modules/contacts | 独立客户档案模块 |
| /#/docs | 组件调用规范 |
| /#/theme | 蓝色 Light/Dark 配色规范、局部对照预览和 JSON/CSS 下载 |
| /#/operations 或 /#/operations/table | 用户表格操作示例 |
| /#/operations/other | 保存、局部刷新与失败重试 |
| /#/reports 或 /#/reports/echarts | 九类 ECharts 图表 |
| /#/reports/peity、/#/reports/sparkline | 迷你图与动态趋势 |
| /#/reports/metrics | 指标与图表组合 |
| /#/icons 或 /#/icons/fontawesome | Font Awesome 图标目录 |
| /#/icons/glyphicons | Glyphicons 图标目录 |
| /#/diagrams/official | X6 官方示例集和示例应用 |
| /#/diagrams/sop | SOP 图编辑器 |
| /#/diagrams/er | ER 图编辑器 |

各示例底部可展开「调用示例与源码」，查看可复用调用代码、React 组件源码及固定版本的若依原始 HTML。

## 导航菜单

示例目录已合并到左侧表单/表格/弹窗/操作/报表/图标父菜单下，子项两列显示，右侧内容使用完整宽度。手机端顶部菜单按钮打开统一导航抽屉。

“四层菜单”入口提供可交互示例；公共 NavigationMenu 接收可序列化 MenuItem，支持路由高亮、展开折叠、权限显隐和禁用状态。定义在 src/catalog/navigation.ts，规范见 [菜单调用规范](docs/NAVIGATION.md)，机器配置为 [menu-definition.json](docs/menu-definition.json)。

## 接入新模块

先阅读 [组件调用规范](docs/COMPONENTS.md) 和 [COMPONENT_CONTRACT.md](COMPONENT_CONTRACT.md)；集成到宿主系统时还须遵循宿主仓库的治理规则。

```powershell
pnpm menus:list
pnpm module:new inventory --title 库存管理 --parent purchasing --order 20 --dry-run
pnpm module:new inventory --title 库存管理 --parent purchasing --order 20
```

生成 `src/modules/inventory/{schema.ts,api.ts,index.tsx,module.json}`。编辑标题和字段后自动出现在侧边栏及 `/#/modules/inventory`；不必修改 App。页面从 `@/components` 调用公共 UI，API 从 `@/adapters` 调用数据适配器。

`module.json` 中设置 `"menu": { "parentId": "purchasing", "order": 20 }`，即可挂到「业务中心 / 供应链 / 采购管理」下面，成为第四层。默认 `business-root`，可选现有目录或模块的稳定 ID。目录在 `src/catalog/menu-groups.json` 定义，空目录自动隐藏；新增/修改会统一检查未知父级、循环、重复 ID 和四层上限。[挂载预览](http://127.0.0.1:5173/#/navigation/mounting) 使用相同的规则。移动菜单保留模块路由和数据。

```tsx
import { BusinessTable } from '@/components';
import { columns } from './schema';
import { api } from './api';

<BusinessTable title="业务记录" stateKey="inventory:view:v1"
  columns={columns} loadRows={api.loadRows} saveChanges={api.saveChanges} />
```

应用入口导入一次 `@/components/styles.css` 并包裹 `ModalProvider`。字段与接口完整约定、父子表协议、快捷键归属、草稿保护及错误处理见规范。

## 目录

```text
src/components/       公共 UI、表单/表格/弹窗/操作/报表/图标与纯交互模型
  index.ts            UI 公开接口
  styles.css          组件样式入口
src/theme/            蓝色 Light/Dark 令牌与首屏恢复
src/adapters/         本地存储、HTTP 协议、multipart 数据入口
src/modules/          业务 schema、API、页面与自动注册元数据
src/examples/         可运行能力示例
src/catalog/          示例目录、路由元数据、源码查看与规范页面
references/ruoyi/     原始 HTML / Java、MIT 与来源校验清单
licenses/             依赖许可证和清单
scripts/              启动、模块生成、目录生成、架构检查、源码打包
```

[架构说明](docs/ARCHITECTURE.md) · [64 项功能映射及差异](docs/FEATURE_PARITY.md) · [机器可读目录](docs/component-catalog.json) · [采购工作台操作说明](docs/TABLE_WORKBENCH.md) · [操作规范](docs/OPERATIONS.md) · [报表规范](docs/REPORTS.md) · [图标规范](docs/ICONS.md) · [蓝色主题规范](docs/THEME.md)

## 验证与构建

```powershell
pnpm catalog:generate       # 更新示例目录、功能映射和参考文件哈希
pnpm check:menus             # 校验模块元数据和完整菜单挂载
pnpm check                  # 架构检查、逻辑测试、TypeScript、生产构建
pnpm exec playwright install chromium
pnpm test:e2e               # 真实浏览器交互回归
pnpm preview                # 预览生产构建
pnpm source:zip             # 输出上级目录 component-system.zip
```

当前逻辑测试共 97 项；X6 官网 113 项示例和官方应用 55 个路由曾逐项完成基础渲染检查。ExcelJS、富文本、ECharts 及 X6 官方示例按需加载；构建仍会提示部分依赖分包超过 500 KB。

`scripts/unified-component-build.cjs` 保留为原系统构建仓库的集成脚本，依赖该仓库的 PMC、原型和锁文件，不能在本独立仓库单独运行。本仓库使用上面的 `pnpm check` 完成自身校验，不能以此冒充原系统统一发布验证。

## 数据和实现边界

当前页面使用 localStorage 演示保存，不接外部业务服务器。HTTP 适配器提供统一 GET / POST 协议，正式后端须实现鉴权、字段白名单、版本检查和主子表事务。筛选、排序、分页目前在客户端完成，未实现服务端分页草稿缓存或多人实时协同。

文件上传示例执行本地选择、类型/大小校验、预览与移除，模块通过 `formData` 和上传 API 接入服务器。富文本 HTML 会清理，后端仍需校验。Excel 功能是 XLSX 数据导入导出，不包含 Excel 公式引擎、宏或数字序列填充。

采购工作台切换目录时保留内存草稿；其他示例离开前提示。刷新只恢复已保存数据。每个模块使用独立 storageKey / stateKey；权限必须由后端最终验证。

## 上游来源

参考若依官方开源项目 [yangzongzhuan/RuoYi](https://github.com/yangzongzhuan/RuoYi)，提交 `d6708994364bfbb472c96380d6129e24303b3228`，MIT。源码包包含当前六个域的 79 个 HTML/Java 参考文件及完整许可证；它们只用于对照和文本展示，实际页面运行 React 实现。未带入完整若依 Java 后端或 Bootstrap/jQuery/layer 插件。报表引擎和地图的 Apache/BSD 授权另外归档。详情见 [第三方声明](THIRD_PARTY_NOTICES.md)。

顶部浅色/深色按钮可切换全站 Light/Dark，自动记住选择并同步同源标签页。表单、Canvas 表格、主子表、弹窗/通知、报表和图标共用语义主题，切换保留未保存草稿与撤销历史。主题定义为 src/theme/blue-theme.json，运行 pnpm theme:generate 更新生成令牌，详见 docs/THEME.md。对照预览 /#/theme 仍可独立覆盖。

桌面侧栏宽 202px（中等屏幕 187px），支持收起为 72px 图标栏并记忆选择，底部提供收起/展开按钮；移动端保持完整导航抽屉。HOREY 品牌不显示副标题，侧栏不含工作区卡片与分类数字，内容区移除重复标题说明，顶部与侧栏共用 nav 磨砂玻璃表面，工作区预留固定导航高度。HOREY Blue v6 使用淡蓝灰/深蓝灰导航与蓝灰 Dark 内容配色，六个组件域共用同一份语义令牌。
