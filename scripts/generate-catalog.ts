import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { categoryFeatures, categoryLabels } from '../src/catalog/features';
import { BLUE_THEME } from '../src/theme/blue';
import { loadNavigationProject } from './lib/navigation-project';
const commit = 'd6708994364bfbb472c96380d6129e24303b3228';
const entries = Object.entries(categoryFeatures).flatMap(([category, features]) => features.map(feature => ({ ...feature, category, route: '/#/' + category + '/' + feature.id, status: 'react-equivalent', entry: category === 'forms' ? 'src/examples/forms/FormGallery.tsx' : category === 'tables' ? 'src/examples/table/TableGallery.tsx' : category === 'operations' ? 'src/examples/operations/OperationGallery.tsx' : category === 'reports' ? 'src/examples/reports/ReportGallery.tsx' : category === 'icons' ? 'src/examples/icons/IconGallery.tsx' : 'src/examples/dialogs/DialogGallery.tsx' })));
const catalog = { version: 1, publicEntry: 'src/components/index.ts', adapterEntry: 'src/adapters/index.ts', theme: 'src/theme/tokens.css', guide: 'docs/COMPONENTS.md', upstream: { repository: 'https://github.com/yangzongzhuan/RuoYi', commit }, domains: [{ id: 'forms', status: 'ready', examples: 21 }, { id: 'tables', status: 'ready', examples: 32 }, { id: 'dialogs', status: 'ready', examples: 3 }, { id: 'operations', status: 'ready', examples: 2 }, { id: 'reports', status: 'ready', examples: 4 }, { id: 'icons', status: 'ready', examples: 2 }], examples: entries };
const { menus: composedMenus, modules, groups } = loadNavigationProject(process.cwd());
Object.assign(catalog, { theming: { name:BLUE_THEME.name, version:BLUE_THEME.version, definition:'src/theme/blue-theme.json', guide:'docs/THEME.md', preview:'/#/theme', component:'ThemeProvider', scopeComponent:'BlueThemeScope', hooks:['useTheme','useThemeMode'], storageKey:'tablelab:theme:v1', bootstrap:'src/theme/preference.ts', modes:['light','dark'], defaultMode:'light', scope:'application-with-scoped-overrides', colorHelpers:['getBlueGridColors','getBlueChartColors'] } });
Object.assign(catalog, { shell: { entry:'src/App.tsx', styles:'src/catalog/shell.css', preference:'src/catalog/useSidebarPreference.ts', sidebarStorageKey:'horey:sidebar-collapsed:v1', collapseControl:'sidebar-footer', collapseStyle:'transparent-blue-outline', collapseAlignment:{expanded:'right',compact:'center'}, widths:{desktop:202,mediumDesktop:187,compact:72}, brandBlock:'header-height', workspaceCard:false, builtInMenuCounts:false, pageHeadings:'screen-reader-only', compactNavigation:'NavigationMenu.compact', requestExpand:'onRequestExpand', mobile:'full-drawer', fixedHeader:true, glassHeader:true, glassSidebar:true, glassSurface:'nav' } });
const navigation = { maxDepth: 4, component: 'NavigationMenu', type: 'MenuItem', publicEntry: 'src/components/index.ts', definition: 'src/catalog/navigation.ts', guide: 'docs/NAVIGATION.md', example: '/#/navigation', mountingExample: '/#/navigation/mounting', menus: composedMenus.components, businessMenus: composedMenus.business, roots: { components: 'component-root', business: 'business-root' }, moduleSchema: 'docs/module.schema.json', groups, modules, locations: composedMenus.locations };
Object.assign(catalog, { navigation: { maxDepth: 4, component: navigation.component, definition: navigation.definition, guide: navigation.guide, example: navigation.example, manifest: 'docs/menu-definition.json' } });
fs.writeFileSync('docs/component-catalog.json', JSON.stringify(catalog, null, 2) + '\n');
fs.writeFileSync('docs/menu-definition.json', JSON.stringify(navigation, null, 2) + '\n');
let parity = '# 若依示例与 React 组件映射\n\n以若依官方提交 `' + commit + '` 的实例演示目录为对照，覆盖 21 个表单、32 个表格、3 个弹窗、2 个操作、4 个报表、2 个图标入口的主要使用流程。每行均有可运行 React 示例、公共组件和上游 HTML。原始 HTML/Java 保留在 references，不在 React 中执行。\n\n这是一套功能迁移与扩展实现，不是 jQuery/Bootstrap 插件、动画、全部参数和 Java 服务端的逐行移植。六个组件域均已接入 React 示例。\n';
for (const [category, features] of Object.entries(categoryFeatures)) {
  parity += '\n## ' + categoryLabels[category as keyof typeof categoryLabels] + '\n\n| 若依入口 | React 路由 | 公共组件 | 已实现流程 |\n| --- | --- | --- | --- |\n';
  for (const feature of features) parity += `| [${feature.title}](../${feature.source}) | /#/${category}/${feature.id} | ${feature.components.join('、')} | ${feature.description} |\n`;
}
parity += '\n## 运行边界\n\n- 日期时间使用原生控件，富文本使用 Tiptap，表格使用 Glide Canvas；保持现有主题，没有引入若依样式。\n- 上传只保留 File 与本地预览，模块负责 multipart API；不提供现成文件服务器。\n- 打印由浏览器处理，保存 PDF 取决于浏览器的打印目标。\n- 保存与查询是本地适配器；HTTP 适配器提供协议边界，后端事务、鉴权、服务端分页仍需业务实现。\n- 模态框以 React 回调/Promise 回填；不执行 layer/iframe/父窗口 jQuery 全局函数。\n- 主子表共用撤销重做与原子保存；异步树是独立按节点加载组件，不包含主子表编辑历史。\n- Excel 是 XLSX 导入导出与业务值校验；拖拽填充采用重复模式，不包含公式引擎、宏或数字序列推断。\n';
parity += '- 操作条通过勾选记录调用公共表格句柄；增删改/清空进入共同草稿与撤销历史，保存后才持久化。修改与详情使用勾选+工具条，无逐行 jQuery 按钮。\n- 保存后刷新改为重载当前资料，不整页 location.reload，其他表单草稿保留。写入成功但刷新失败标为警告，仅重试读取；取消不能回滚已经提交的后端写入。\n';
parity += '- 报表覆盖九种现代 ECharts 类型，统一查询/数据视图/PNG/放大；Peity/Sparkline 用 React SVG 实现主要图形与动态行为，不运行原插件。示例通过选择器切换大图，并非原页面布局复刻。\n- 报表为确定性演示数据，真实聚合服务通过模块加载函数接入；地图是 Apache ECharts 4.9.0 固定 GeoJSON，来源与授权独立归档。\n';
parity += '- 图标保留两套完整字体的全部名称，按字形合并别名；仅使用本地 WOFF2 和白名单字符映射，不加载 Bootstrap/Font Awesome 的全局 CSS 或 JS。选择器、表单字段及菜单统一使用 AppIcon。\n';
fs.writeFileSync('docs/FEATURE_PARITY.md', parity);
function walk(dir: string): string[] { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(item => item.isDirectory() ? walk(path.join(dir, item.name)) : [path.join(dir, item.name)]); }
const sourceFiles = walk('references/ruoyi').filter(file => /\.(html|java)$/.test(file)).map(file => {
  const relative = file.replaceAll('\\', '/').replace('references/ruoyi/', '');
  const upstreamPath = relative.startsWith('templates/') ? 'ruoyi-admin/src/main/resources/templates/demo/' + relative.slice('templates/'.length) : 'ruoyi-admin/src/main/java/com/ruoyi/web/controller/demo/controller/' + path.basename(relative);
  return { file: file.replaceAll('\\', '/'), upstreamPath, url: `https://github.com/yangzongzhuan/RuoYi/blob/${commit}/${upstreamPath}`, sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') };
});
fs.writeFileSync('references/ruoyi/SOURCE_MANIFEST.json', JSON.stringify({ repository: catalog.upstream.repository, commit, license: 'MIT', normalization: 'UTF-8; local file hashes, line endings may differ from Git blobs', files: sourceFiles }, null, 2) + '\n');
console.log(`已生成 ${entries.length} 个示例目录、功能映射和 ${sourceFiles.length} 个参考文件校验值。`);
