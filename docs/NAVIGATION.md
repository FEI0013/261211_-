# 统一菜单定义（最多四层）

页面采用“左侧导航＋右侧内容”两栏。表单、表格、弹窗示例直接归入对应父菜单，子项两列排列。窄屏通过顶部菜单按钮打开同一份导航抽屉。

公共入口：@/components 的 NavigationMenu、MenuItem、MAX_MENU_DEPTH、validateMenu、filterMenu、findMenuTrail。应用配置在 src/catalog/navigation.ts，可运行示例为 /#/navigation。直接打开 /#/navigation/orders 可以查看四层路径自动展开。

## 定义

```ts
import type { MenuItem } from '@/components';
const menus: MenuItem[] = [{
  id: 'business', label: '业务中心', icon: 'business', columns: 2, // 第一层
  children: [{
    id: 'purchase', label: '采购管理', columns: 2,                // 第二层
    children: [{
      id: 'orders', label: '订单管理', columns: 2,               // 第三层
      children: [
        { id: 'order-list', label: '订单列表', path: '/orders' }, // 第四层
        { id: 'order-new', label: '新增订单', path: '/orders/new', permission: 'orders:create' },
      ],
    }],
  }],
}];
```

| 字段 | 约定 |
| --- | --- |
| id | 必填，整棵菜单中唯一且稳定，不能用显示下标 |
| label | 必填，单行显示，超长悬停查看 |
| path | 站内绝对路径，末级必填；父级可选，用于概览页 |
| icon | 图标标识字符串，由宿主 renderIcon 映射 |
| badge | 可选字符串或数字，例如数量、预留状态 |
| children | 子菜单；根节点计第一层，最多四层，超出时在渲染前报错 |
| columns | 子项排列 1 或 2 列，默认 1；仍有子菜单的分支占整行 |
| permission | 权限码；只有 permissions 集合包含它才显示，默认不授予 |
| hidden | 隐藏节点及后代，过滤后无子项且没有 path 的目录一并移除 |
| disabled | 禁用节点及全部后代，保留显示 |

定义可 JSON 序列化。path 不允许外站、脚本、查询串或 hash；业务参数由路由/页面处理。菜单显隐不替代路由和后端鉴权。

## 调用和状态

```tsx
import { NavigationMenu } from '@/components';
<NavigationMenu items={menus} activePath={pathname}
  onNavigate={navigate} permissions={permissions}
  renderIcon={name => icons[name]} label="业务导航" />
```

默认输出站内 hash 链接。传入 onNavigate 后，普通点击交给宿主路由，Ctrl/⌘ 点击保留浏览器行为。宿主负责草稿检查和路由鉴权。移动菜单确认导航后才关闭；取消离开时保留抽屉和输入。

activePath 精确匹配末级，高亮全部父级，并在路径变化时展开当前分支。手动折叠保持到下一次路径变化。链接和按钮支持 Tab/Enter/Space，展开按钮支持左右方向键。抽屉由 Modal 管理焦点和 Escape。

展开状态默认由组件管理，也可通过 expandedIds:ReadonlySet<string> 与 onExpandedChange(ids) 受控；持久化由宿主按用户/模块隔离存储。findMenuTrail(items,path) 返回父子链，validateMenu(items) 校验结构，filterMenu(items,permissions) 返回过滤副本，不修改配置。

## 项目接入

### 通过 module.json 挂载业务模块

```json
{
  "$schema": "../../../docs/module.schema.json",
  "id": "inventory",
  "title": "库存管理",
  "menu": {
    "parentId": "purchasing",
    "order": 20
  }
}
```

生成路径为「业务中心 / 供应链 / 采购管理 / 库存管理」，库存管理位于第四层。只编辑模块配置即可挂载或移动菜单，不需要修改 App、模块路由或组件源码。

| menu 配置 | 行为 |
| --- | --- |
| parentId | 稳定父菜单 ID，默认 business-root；不能填写显示名称或页面 URL |
| order | 同级按有限数值升序，默认 0；相同值保留注册顺序 |
| label | 菜单显示名称，默认模块 title；页面标题仍使用 title |
| icon / badge | 图标标识与徽章，沿用现有渲染规则 |
| columns | 当其他模块挂在本模块下时，子项显示 1 或 2 列，默认 2 |
| hidden / disabled / permission | 复用统一菜单显隐、禁用和权限规则，包含所有后代 |

未配置 menu 的已有模块继续作为“业务示例与规范”下的一级菜单。`business-root` 与 `component-root` 是两个虚拟挂载根，不计层级；导航分区文字也不计层级。可挂在已有组件菜单、目录或业务模块节点下，模块节点的稳定 ID 是 `module-模块名`。原本有页面的节点接入子菜单后，仍保留原页面链接和展开按钮。

模块页面始终位于 /modules/id。移动父菜单或修改显示名称不会改变页面地址、记录 ID、localStorage 的数据或视图键。模块 id 不用于菜单显示，应保持稳定并与目录名一致。

### 查找父菜单和生成

```powershell
pnpm menus:list
pnpm module:new inventory --title 库存管理 --parent purchasing --order 20 --dry-run
pnpm module:new inventory --title 库存管理 --parent purchasing --order 20
pnpm check:menus
pnpm catalog:generate
pnpm check
```

menus:list 输出全部稳定 ID、父 ID、层级、完整路径和 canMount。已在第四层的节点不能再接子菜单。dry-run 显示将创建的文件、最终菜单路径和层级，不写文件；生成器在写入前完成完整菜单校验，不覆盖现有目录。

### 增加业务目录

编辑 src/catalog/menu-groups.json；目录也使用 parentId，声明顺序不影响挂载。项目预置以下空目录，可直接作为新模块的挂载位置：

```json
[
  { "id": "business-center", "label": "业务中心", "parentId": "business-root", "columns": 2, "order": 10 },
  { "id": "supply-chain", "label": "供应链", "parentId": "business-center", "columns": 2 },
  { "id": "purchasing", "label": "采购管理", "parentId": "supply-chain", "columns": 2 }
]
```

未挂模块的空目录不显示。若需另建目录，声明唯一 id、label、parentId，可选 order/icon/columns/permission/hidden/disabled。也可为目录设置 badge。不要创建另一套导航 UI。

### 校验和 AGENT 接入

运行时、生成器、菜单检查和目录导出共用 composeMenus / buildApplicationMenus 规则。父菜单不存在、自挂载、间接循环、重复 ID、第五层、未知字段或错误类型都会报出原因。隐藏节点、禁用节点和空目录也参与结构校验，不会因暂时不显示而绕过限制。pnpm build 会先执行菜单检查。

其他 AGENT 按“查父 ID → 编辑目录/模块配置 → dry-run → 创建/修改 → check:menus → 更新目录 → 回归验证”的顺序接入。组件接入由本工程 COMPONENT_CONTRACT.md 约束；接入宿主仓库时还须遵循宿主治理规则。JSON schema 提供编辑器提示，命令执行跨文件的层级与引用校验。

可运行配置预览位于 /#/navigation/mounting，只预览配置，不修改项目文件。完整组装结果、模块元数据、目录定义和节点位置会导出到 docs/menu-definition.json。

- 组件域来自 src/catalog/registry.ts，示例来自 src/catalog/features.ts，在 src/catalog/navigation.ts 组合；内容区不再复制示例目录。
- 业务模块通过 module.json 自动注册，使用 menu.parentId 选择挂载位置；新增目录在 menu-groups.json 定义。
- 操作包含两个示例；报表包含 ECharts、Peity、Sparkline、图表组合；图标包含 Font Awesome/Glyphicons，六个组件域均已接入。

MenuItem.icon 可使用 fa:home / glyphicon:th-list 等已注册名称，NavigationMenu 默认绘制；自定义 renderIcon 返回 null/undefined 时使用注册图标回退。业务模块仍按 module.json 规范挂载，不复制菜单实现。图标规范见 ICONS.md。
- 完整机器配置：docs/menu-definition.json；pnpm catalog:generate 更新。
- 公共样式在 src/components/navigation/navigation.css，应用深色侧栏和抽屉在 src/catalog/navigation.css，保留现有主题。

## 侧栏收缩与宿主导航

NavigationMenu 的 compact 为顶级图标模式，onRequestExpand 请求宿主展开侧栏；目录节点先保留为展开状态再恢复完整树。导航实例和原有展开状态保持，模块仍只配置同一份菜单元数据。图标快捷入口提供可访问名称和悬停标题，无图标时显示首字。桌面默认 202px 完整侧栏（中等桌面 187px），侧栏底部的纯图标按钮可切换并在本机记忆，收起后底部仍保留展开入口；不显示工作区卡片、内置分类数量或底部说明文字；底部按钮透明底蓝边，展开时靠右、收起时居中，顶栏不重复放置。移动端抽屉始终完整，独立于桌面偏好。

品牌区域与 topbar 底边对齐。宿主 topbar 固定，与侧栏共用随主题变化的 nav 磨砂表面，shell.css 统一计算侧栏宽度、导航左偏移及顶部占位，防止压住工作区。业务模块不得重复实现收缩、局部偏好存储、固定头部或额外补偿空白。布局变化保留表格/表单/图表实例及当前草稿。示例和回归见 tests/shell.spec.ts。
