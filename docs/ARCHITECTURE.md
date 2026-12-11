# 分层与接入

```text
App / catalog             路由、组件目录、源码展示、预留入口
  ├─ examples             能力示例，不提供业务公共 API
  └─ modules/<id>         schema / api / 页面 / 注册元数据
       ├─ @/components    表单 / 表格 / 弹窗 / 操作 / 报表 / 图标 / 导航公共接口
       └─ @/adapters      本地 / HTTP / multipart 数据边界
             ↓
       components/model   纯交互与数据协议

theme/tokens.css          JSON 生成的默认 Light 令牌
theme/blue-theme.json     蓝色 Light/Dark 语义规范与导出数据
ThemeProvider            首屏恢复 / 全局偏好 / 文档变量 / 跨标签同步
useThemeMode             Canvas / SVG / ECharts 及局部覆盖的当前有效模式
references/ruoyi          固定版本对照文件，不进入执行路径
```

业务模块只组合公共组件，不复制表格编辑和弹窗内部代码。组件只接收字段、值和回调，业务权限、端点、默认数据和持久化键在模块/适配器层。`check:architecture` 通过 TypeScript AST 检查导入边界及模块必需文件。

`module.json` 定义唯一小写模块 ID 与显示标题。`src/modules/registry.ts` 使用 Vite glob 自动发现元数据与页面，新增模块不需要修改 App。`src/catalog/registry.ts` 管理组件域的 ready/reserved 状态。采购工作台保留原路由别名并在首次访问后保持挂载，其余示例离开前检查草稿。

草稿始终在内存：表格通过身份键维护事务历史，表单维护提交基线。`DraftBoundary` 聚合当前路由的脏状态，取消离开会保留输入。主子表成功保存后同时更换基线、版本并清空历史。localStorage 只存已保存数据和独立的视图偏好。

HTTP 适配器只负责请求/响应协议。后端必须执行权限、字段白名单、版本、父子关系和事务检查；数据库写入成功后返回完整数据。不要直接把演示存储替换成多次独立 PATCH 请求。

operations/ActionBar 负责权限显隐、勾选条件、确认和异步锁；operations/useOperation 负责执行/刷新状态与取消。业务 adapter 负责实际读写，工具条通过公开表格句柄修改同一份草稿。保存成功但刷新失败单独标为 warning，只重试读取；组件取消请求不保证撤销后端提交。操作示例使用独立本地存储，不触及采购与客户模块。

菜单使用 NavigationMenu 公共组件，src/catalog/navigation.ts 统一组合组件域、示例和业务模块。主布局仅保留侧栏与内容区，移动抽屉使用同一份菜单数据。MenuItem 的根节点计第一层，最多四层；columns 决定直接子项的列数。详见 NAVIGATION.md。

reports/ReportChart 管理 ECharts 按需引入、容器尺寸、事件和释放；MiniChart 为独立 React SVG，MetricCard/ReportDashboard 组合指标。useReportData 复用请求序号与 AbortSignal 保护，查询/映射/导出数据保留在模块。地图由业务通过 maps 传入，公共组件不绑定地理或业务数据。仅新增独立 reports.css，沿用现有主题令牌。

icons/model 从生成清单提供只读白名单、别名与规范名称。AppIcon 只绘制；IconBrowser 做分类/搜索/分页；IconPicker 管理确认前的临时选择。BusinessForm kind=icon 与 NavigationMenu 默认渲染器复用同一入口。字体与授权固定归档，不导入上游 Bootstrap/Font Awesome 的全局 CSS/JS。

模块菜单注册：module.json 经 modules/metadata.ts 解析；catalog/navigation.ts 将组件目录、menu-groups.json 和模块注册项交给公共 composeMenus 组装。先注册全部 ID，再解析父级并计算真实层级，因此文件顺序不影响挂载。相同规则用于运行时、module:new、check:menus、menus:list 和目录导出。JSON schema 负责编辑器提示，语义校验拒绝未知父级、循环和超四层。

宿主布局的 src/catalog/shell.css 统一固定头部、顶部/侧栏共用的 nav 磨砂表面、响应式侧栏宽度（202 / 187 / 72px）与主区占位；useSidebarPreference 仅维护独立视图偏好，底部按钮控制收缩。NavigationMenu compact/onRequestExpand 共用菜单模型，移动抽屉使用非 compact 模式。收缩不更换业务组件 key，不重载或保存数据；已有 ResizeObserver 更新 Canvas 和图表尺寸。Light 与石墨蓝灰 Dark 的配色均来自 blue-theme.json v6。
