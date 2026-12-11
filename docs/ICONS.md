# 图标组件与 AGENT 调用规范

业务模块统一从 @/components 导入 AppIcon、IconBrowser、IconPicker 和类型/查询函数。延续原有主题令牌和单行工具栏，不导入 Font Awesome/Bootstrap 全局 CSS 或 JS，不使用 CDN、任意 HTML 或动态图标代码。

## 范围与入口

| 入口 | 内容 |
| --- | --- |
| /#/icons、/#/icons/fontawesome | Font Awesome 4.7.0：675 个图形，786 个名称/别名，若依 16 个分类 |
| /#/icons/glyphicons | Bootstrap 3.4.1 自带 Glyphicons：262 个图形，263 个名称 |

共 937 个不同图形、1,049 个名称。目录按图形合并重复别名，搜索仍识别别名；提供中文常用关键词、原英文名和分类搜索、分页、预览、复制标准调用、表单选择和菜单/按钮示例。每个图标名称单行显示，超长省略，可通过悬停/详情查看全名。

原始若依两页 HTML 和 DemoIconController.java 固定在 references/ruoyi，只作为文本对照。保留完整字体清单，React 版增加搜索、分页和选择器，没有移植若依页面的全局布局/颜色或插件。

## 业务中的图标

~~~tsx
import { AppIcon, Button, type AppIconProps } from '@/components';
<Button icon={<AppIcon name="fa:plus" size={16} />}>新增</Button>
<Button aria-label="保存" icon={<AppIcon name="glyphicon:floppy-disk" />} />
<AppIcon name="fa:refresh" size={24} tone="primary" spin label="正在刷新" />
~~~

| 配置 | 约定 |
| --- | --- |
| name | fa:名称 或 glyphicon:名称；白名单查找，不执行输入 |
| size | 默认 16px；8–256，非有限值回退 16 |
| tone | inherit（默认）、primary、muted、success、warning、danger；使用主题色 |
| rotate / flip | 0/90/180/270；none/horizontal/vertical/both |
| spin / pulse | 连续/步进旋转；尊重 prefers-reduced-motion |
| label | 有独立含义时提供；省略则作为装饰对读屏隐藏 |

未知名称显示安全的 ? 占位。业务加载配置时应 getIcon(value) 校验并提示，而不是静默保存无效 ID。normalizeIconName(value) 将支持的旧类名/别名转换为规范 ID，例如 fa fa-remove → fa:times、glyphicon:eur → glyphicon:euro。也识别单独的 fa-check / glyphicon-ok；裸名称 check 不作猜测。HTML、额外类名、未知库/名称均拒绝。

AppIcon 仅负责图形。交互、焦点、权限和业务动作使用已有 Button、ActionBar、Modal；仅图标按钮必须有自己的 aria-label。图标字体使用 TableLabFontAwesome/TableLabGlyphicons 命名空间，现有 Lucide 应用图标不变。

## 选择器与表单

~~~tsx
import { useState } from 'react';
import { IconPicker, BusinessForm, type FormField } from '@/components';
const [icon, setIcon] = useState('fa:home');
<IconPicker label="菜单图标" value={icon} onChange={setIcon}
  packs={['fa', 'glyphicon']} clearable />

const fields: FormField[] = [
  { name: 'title', label: '模块名称', required: true },
  { name: 'icon', label: '菜单图标', kind: 'icon',
    required: true, iconPacks: ['fa', 'glyphicon'] },
];
<BusinessForm fields={fields} initialValues={{ title: '库存管理', icon: 'fa:cubes' }}
  onSubmit={api.saveConfig} />
~~~

IconPicker 为受控组件，props 包括 value、onChange、packs、label、disabled、readOnly、clearable、id、invalid、describedBy。打开后维护临时选择，确认才写回 canonical ID；取消/Escape 不改变原值，关闭恢复焦点。清除返回空字符串，是否允许空值由表单 required 决定。readonly/disabled 禁止打开或回填；状态变更会关闭已打开的选择器。

表单 kind='icon' 使用相同选择器，统一必填、白名单和 iconPacks 校验，失败保存保留选择。字段初始值默认空字符串；不从显示名称推断 ID。沿用 BusinessForm 的 DraftBoundary、隐藏/禁用不提交、异步错误处理。后端仍须校验字段与允许的图标 ID；图标选择不代表权限。

## 自定义目录与导航

~~~tsx
import { IconBrowser, NavigationMenu, iconUsage } from '@/components';
<IconBrowser packs={['fa']} value={selected} label="选择业务图标"
  size={20} onSelect={(id, definition) => setSelected(id)} />
<NavigationMenu items={[
  { id: 'inventory', label: '库存管理', path: '/inventory', icon: 'fa:cubes' },
  { id: 'orders', label: '订单', path: '/orders', icon: 'glyphicon:th-list' },
]} activePath={path} onNavigate={navigate} />
~~~

IconBrowser 的 packs 默认两套，value 可选；onSelect 返回规范 ID 与 IconDefinition。未传 value 时维护本地高亮。搜索按空格词交集，支持名称、别名、常用中文关键词和分类；分页 48/96/192，条件变化重置页码。所有图标可分页到达，不一次创建千个 DOM。字体加载/失败/重试、空结果、键盘按钮均保留。

NavigationMenu 默认绘制已注册图标，renderIcon 可先提供自定义结果；返回 null/undefined 时对已知 ID 使用 AppIcon。已有应用的 Lucide 映射保持。菜单最多四层，业务模块挂载规范继续见 NAVIGATION.md。

iconCatalog 为只读清单；ICON_PACKS、getIcon、normalizeIconName、filterIcons、iconCategories、iconUsage 为公开查询接口。iconUsage(id,'name'|'react'|'class') 返回规范名称、默认 16px React 调用或兼容旧类名。详情中的预览设置用于演示；复制标准调用后按业务配置 props。不要把旧类名再用于加载全局样式。

## 资产、扩展与验收

字体为本地 WOFF2，原文件未改动；CSS 仅在 .ui-icon-* / .ui-app-icon 命名空间中生效。src/assets/icons/SOURCE.json 记录 npm 固定版本、SRI、文件 SHA-256 和数量。原始 CSS 仅存在 references/icon-libraries 用于生成字符映射，绝不作为运行样式导入。

源码包已经包含字体、映射及许可证，普通开发无需下载或生成。pnpm icons:generate 可离线从已归档 CSS 重新生成 catalog.json。需要恢复来源时运行 node scripts/fetch-icon-sources.mjs（固定 npm 包及 SRI，只提取白名单文件），再运行 pnpm icons:generate。node scripts/archive-icon-licenses.mjs 更新授权归档；许可证文件应与资产一起保留。

Font Awesome 字体为 SIL OFL 1.1、CSS 为 MIT；Glyphicons 为 Bootstrap 3.4.1 随包字体，保留其 MIT 包许可和 [Glyphicons](https://glyphicons.com/) 来源。详细文件见 licenses/font-awesome@4.7.0、licenses/bootstrap-glyphicons@3.4.1 和 THIRD_PARTY_NOTICES.md。品牌图形仍代表各自品牌，不能用来暗示其背书。

扩展新图标库时同步生成器、IconPack 类型、白名单/字体映射、授权、示例及本规范。运行 pnpm icons:generate、pnpm catalog:generate、pnpm check、pnpm test:e2e，核对字体实际加载、全量名称/别名覆盖、中文搜索、复制、取消/确认、表单校验/失败恢复、菜单集成与窄屏不换行。

参考：[若依原始图标目录](https://github.com/yangzongzhuan/RuoYi/tree/d6708994364bfbb472c96380d6129e24303b3228/ruoyi-admin/src/main/resources/templates/demo/icon)、[Font Awesome 4 授权](https://fontawesome.com/v4/license/)、[Bootstrap 3 Glyphicons](https://getbootstrap.com/docs/3.4/components/#glyphicons)。

## Light / Dark

AppIcon 的 tone 使用语义变量，IconBrowser/Picker 的表面、选中、焦点和弹窗跟随全局主题；无需另设主题参数。禁止过滤反色本地图标或引入独立颜色存储。优先 tone，独立图标保持 label，单行名称仍省略/局部滚动。见 THEME.md。
