# ERP 原型受控接入（2026-11-30）

## 紧凑图片与卡片视图（dense-cards-20261130）

RecordCards统一缩小网格间距、卡片内边距与78px图框；勾选及唯一操作菜单独占24px行，避免遮挡图片或标题。两行标题可打开原详情，技术UUID保留在原记录/选择ID与提示中。图片视图优先看图，卡片模式也展示原图；前两项字段作摘要，其余全部字段在“更多信息”展开，未删字段/记录。缺图和加载失败语义、原菜单/预览/筛选/勾选/分页与存储键保留，不强制更改用户每页条数。

## 头像主题与页面上下文（account-header-20261130）

原型通过SharedAppShell的可选 `avatarMenuContent` 展示公共 `ThemeToggle placement="menu"`，在账号信息与原退出动作之间；不传slot的原调用方保持原输出。菜单项使用menuitemcheckbox语义，共用ThemeProvider，不复制主题状态。当前角色控件28px高，与面包屑垂直居中；正文顶部4px留白。HOREY字标使用模式不变的 `--blue-600`，不使用随模式变化的链接色。此为源码可选UI扩展，未部署生产系统。

## 2026-11-30 全局组件主题采用

采用修订 `global-components-20261130`。Field/Grid/Modal 引用组件公开入口；FormGrid修复隐式列造成的控件挤压；单个ControlledField不固定跨6列。公共ThemeToggle与组件站一致，全局偏好切换不触发业务重挂载；原业务store、字段、原单和版本历史保持。执行 `pnpm check:adoption` 静态检查业务色板/列规则，结合双主题浏览器验证。


当前采用修订：`pim-images-20261130`。原型DataTable直接调用BusinessTable / Glide DataEditor。全局readOnly守卫通用写入，办理继续原表单/原回调；视图设置不产生业务记录。

BusinessRecordGrid保留原rows/column.render/actions引用。操作不再序列化成数据列或搜索/导出内容，底部操作条已删除。源码组件通过`recordContext.renderRowActions(id)`只渲染一处原动作菜单：Canvas虚拟操作列支持点击/Enter，卡片和图片各一处操作按钮；先执行原回调，再关闭菜单。Escape/关闭恢复焦点，菜单获得焦点不滚动页面。

工具栏`显示视图`切换`grid`（表格）、`cards`（卡片）、`images`（图片）；三者共享查询、列筛选、排序、分页、勾选和数据。显示模式随原stateKey持久化，旧UI偏好安全回退，100条分页可恢复。原业务store不增加视图字段。

`recordContext.imageSrc(id)`传大图，`imageThumbnail(id)`传卡片/Canvas缩略图，`imageField`指定只读图片列（排除标量导出），`imageEmptyText`区分未同步与缺图。Canvas图片列支持点击/Enter预览。图片列不参与大图标题推断，预览仍显示商品名称。

PIM生产快照不改写；图片以独立`pim-product-media.js`按产品ID附加。已核实19/51个商品图片（授权PIM原图、精确SKU来源工作簿/NAS和资产SHA核对），32个原文件未取得，显示“图片待同步”，不据此断言源PIM无图。只生成192px/1200px展示副本，原单、历史及生产快照字节保持。

卡片标题/UUID与操作按钮分行，图框104px；汇总放入分页同一行，窄屏只允许页脚内部横向滚动。

`recordContext.imageSrc(id)`只传已有图片引用，源组件也沿用`childConfig.imageSrc(row)`。原型适配优先取原列React内容的`img[src]`，其次原行已有的imageUrl/image_url/thumbnail/image/picture/coverImage字段；不按SKU猜图，不补伪造图片。缺失显示暂无图片，加载失败单独提示与重试。图片点击使用共享ImageViewer，保留放大、旋转、前后切换及Escape；卡片仍可查看所有授权列。

`recordContext.onOpenRecord(id)`双击字段打开原始富React内容。字段值、原ID、存储键、单据、版本和历史不迁移。没有原详情动作时仍可双击查看；有原详情时操作菜单直接调用原详情回调。

组件中心当前预览从canonical源码重建为`component-station-current.html`，不再只展示旧冻结包。原固定1.0.0站`component-station.html`逐字保留，公开上游链接仍用于追溯基线，并不声称本地扩展已发布到上游。

以下为此前r2的历史接入说明，已由上面的Canvas采用方案替代：

当前采用修订：`visual-20261130-r2`。业务列表已使用公开RecordPanel、RecordToolbar、RecordTable、RecordPagination与RecordColumnSettings，表单使用ControlledField/FormFields和原生受控入口，弹窗使用Modal。原型不再加载ProductDepartmentPlanning.css或共享旧ColumnSettings，实际表格DOM不再包含department-table/panel/pagination。RecordLayout与组件站共用table-card、compact-toolbar、grid-search、pagination、ui-field、ui-modal等组件样式和Blue v6 Tokens；旧部门几何覆盖已撤掉。兼容的只是受控数据/回调API，不再兼容旧视觉。

RecordTable使用DOM承载富React单元格，Canvas BusinessTable继续用于可批量编辑的标量网格。这是同一组件工程的两个明确入口，不能将前者标为Canvas渲染，也不能借样式统一添加原业务未授权的批量保存。

基于组件工程1.0.0 / Blue v6，扩展当前原型所需的公开受控入口。仅改变组件展示与容器，不推断业务权限，不复制业务状态机；原Canvas BusinessTable及其批量草稿/主子表模型继续保留。

| 公开入口 | 场景 | 保留合同 |
|---|---|---|
| RecordTable / RecordPagination | 富React单元格、原单链接、评分、原业务操作；服务端或调用方分页 | 列key/render、rowKey、选择、可选行、排序回调、展开行、可见行通知、旧字段与CSV规则 |
| NativeForm / NativeInput / NativeSelect / NativeTextarea | 原业务受控字段逐步接入 | refs、原生事件、required/readOnly/disabled/min/max/step、文件/多选/未知值及原onSubmit；不增删字段、不重写校验 |
| Modal placement=center/right | 居中编辑/办理、右侧只读详情 | 原关闭/dirty回调、busy、footer、嵌套Esc只处理最上层、焦点恢复；不自动保存或提交 |
| AnchoredPanel | 查询、筛选及更多操作 | 受控anchor、滚动定位、外部点击、Escape和焦点回归 |

从`@/components`公开入口导入，业务组件继续负责数据和动作。RecordTable源于既有通用表格受控实现，已迁入组件工程，内部不依赖product-panel或任何业务模块。NativeForm是受控slot入口；新schema业务可以继续使用BusinessForm。两者使用同一主题，不强迫将已有关联控件转换成标量数据。

原型构建适配仅作用于原型JSX和列设置控件：原生控件转公开受控入口，表格/弹层导入转新组件。React/ReactDOM固定单实例，图标字体内联；组件源码与原型业务代码在同一构建中运行，没有iframe业务回填、DOM搬迁或真实后端写入。`prototypeTag`只供原型现有工具条识别槽位，不执行组件函数。

浏览器confirm改为ModalProvider确认，原判断条件和取消/确认分支保持；异步确认期间相同请求复用，取消保留草稿。真实ERP工程、DB、权限、接口及生产迁移不属于本批。

组件中心记录“当前原型采用版 1.0.0 + 20261130”。原固定版本独立站继续保留用于回看；本扩展没有宣称已发布新的上游版本。
