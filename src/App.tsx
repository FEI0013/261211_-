import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { BookOpen, Check, FileText, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Badge, Button, Card, DraftBoundary, EmptyState, Modal, NavigationMenu, useModal, ThemeToggle } from './components';
import type { ComponentCategory } from './catalog/features';
import { buildApplicationMenus } from './catalog/navigation';
import { componentDomains } from './catalog/registry';
import { useSidebarPreference } from './catalog/useSidebarPreference';
import { businessModules } from './modules/registry';
import ProcurementModule from './modules/procurement';
const FormGallery = lazy(() => import('./examples/forms/FormGallery'));
const TableGallery = lazy(() => import('./examples/table/TableGallery'));
const DialogGallery = lazy(() => import('./examples/dialogs/DialogGallery'));
const OperationGallery = lazy(() => import('./examples/operations/OperationGallery'));
const ReportGallery = lazy(() => import('./examples/reports/ReportGallery'));
const IconGallery = lazy(() => import('./examples/icons/IconGallery'));
const DiagramExamples = lazy(() => import('./examples/diagrams/DiagramExamples'));
const OfficialGallery = lazy(() => import('./x6-official/OfficialGallery'));
const DocsPage = lazy(() => import('./catalog/DocsPage'));
const ComponentManagement = lazy(() => import('./catalog/ComponentManagement'));
const ThemeGuide = lazy(() => import('./catalog/ThemeGuide'));
const NavigationExample = lazy(() => import('./examples/NavigationExample'));
const { components: componentMenus, business: businessNavigation } = buildApplicationMenus(businessModules);
const navigationIcons = Object.fromEntries([...componentDomains.map(item => [item.key, item.icon]), ['docs', BookOpen], ['record', FileText], ['menu', Menu]]);
const renderNavigationIcon = (name: string) => { const Icon = navigationIcons[name]; return Icon ? <Icon size={16} /> : null; };
function WorkspaceNavigation({ path, onNavigate, compact = false, onRequestExpand }: { path: string; onNavigate: (path: string) => Promise<unknown>; compact?: boolean; onRequestExpand?: () => void }) {
  const menuPath = isProcurement(path) ? '/modules/procurement' : path === '/operations' ? '/operations/table' : path === '/reports' ? '/reports/echarts' : path === '/icons' ? '/icons/fontawesome' : path;
  return <div className="catalog-menu-content"><div className="nav-label">组件系统</div><NavigationMenu items={componentMenus} activePath={menuPath} onNavigate={onNavigate} label="组件分类" renderIcon={renderNavigationIcon} compact={compact} onRequestExpand={onRequestExpand} /><div className="nav-label catalog-module-label">业务示例与规范</div><NavigationMenu items={businessNavigation} activePath={menuPath} onNavigate={onNavigate} label="业务与规范" renderIcon={renderNavigationIcon} compact={compact} onRequestExpand={onRequestExpand} /></div>;
}
const currentPath = () => location.hash.slice(1) || '/tables/workbench';
const isProcurement = (path: string) => ['/tables/workbench', '/modules/procurement'].includes(path);
export default function App() {
  const [path, setPath] = useState(currentPath), [visitedProcurement, setVisitedProcurement] = useState(() => isProcurement(currentPath()));
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useSidebarPreference();
  const modal = useModal(), route = useRef(path), navigating = useRef(false), pageDirty = useRef(false);
  const [category, featureId] = path.slice(1).split('/');
  const domain = componentDomains.find(item => item.key === category);
  const componentCategory = (domain?.status === 'ready' ? category : null) as ComponentCategory | null;
  const registeredModule = businessModules.find(item => item.route === path), RegisteredModule = registeredModule?.component;
  const procurement = isProcurement(path), reserved = domain?.status === 'reserved';
  const navigationExample = category === 'navigation';
  const title = category === 'diagrams' ? (featureId === 'official' ? 'X6 官方示例' : featureId === 'er' ? 'ER 图编辑器' : 'SOP 编辑器') : procurement ? '批量编辑工作台' : registeredModule ? registeredModule.title : navigationExample ? '菜单定义' : category === 'theme' ? '蓝色主题规范' : category === 'docs' ? '组件调用规范' : category === 'management' ? '组件管理' : domain ? domain.label + (reserved ? '能力' : '组件') : '页面未找到';
  const navigate = async (next: string, externalHash = false) => {
    if (next === route.current) return true;
    if (navigating.current) return false;
    navigating.current = true;
    try {
      if (pageDirty.current && !await modal.confirm('当前示例有未保存输入。离开将丢弃此示例草稿，是否继续？', { title: '离开当前示例' })) {
        if (externalHash) history.replaceState(null, '', location.pathname + location.search + '#' + route.current);
        return false;
      }
      pageDirty.current = false; route.current = next; setPath(next);
      if (isProcurement(next)) setVisitedProcurement(true);
      if (location.hash !== '#' + next) location.hash = next;
      return true;
    } finally { navigating.current = false; }
  };
  const navigateRef = useRef(navigate); navigateRef.current = navigate;
  useEffect(() => {
    const change = () => void navigateRef.current(currentPath(), true);
    const leave = (event: BeforeUnloadEvent) => { if (pageDirty.current) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('hashchange', change); window.addEventListener('beforeunload', leave);
    return () => { window.removeEventListener('hashchange', change); window.removeEventListener('beforeunload', leave); };
  }, []);
  const link = (event: MouseEvent<HTMLAnchorElement>, next: string) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault(); void navigate(next);
  };
  const onMenuNavigate = async (next: string) => { if (await navigate(next)) setMenuOpen(false); };
  const featureLayout = (content: ReactNode) => <div className="catalog-active-view">{content}</div>;
  return <div className={'app-shell' + (sidebarCollapsed ? ' is-sidebar-collapsed' : '')}><aside className="sidebar" id="workspace-sidebar">
    <a className="brand" aria-label="HOREY" href="#/tables/workbench" onClick={event => link(event, '/tables/workbench')}><span className="brand-mark" aria-hidden="true">H</span><span className="brand-wordmark">HOREY</span></a>
    <div className="catalog-sidebar-scroll"><WorkspaceNavigation path={path} onNavigate={onMenuNavigate} compact={sidebarCollapsed} onRequestExpand={() => setSidebarCollapsed(false)} /></div><div className="sidebar-footer"><Button className="sidebar-collapse-trigger" size="sm" aria-label={sidebarCollapsed ? '展开侧栏' : '收起侧栏'} title={sidebarCollapsed ? '展开侧栏' : '收起侧栏'} aria-expanded={!sidebarCollapsed} aria-controls="workspace-sidebar" onClick={() => setSidebarCollapsed(!sidebarCollapsed)}>{sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</Button></div>
  </aside><div className="main-shell"><header className="topbar" aria-label="顶部导航"><Button className="catalog-menu-trigger" aria-label="打开导航菜单" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={17} /></Button><div className="host-module-label">业务与流程模块</div>
<div className="topbar-actions"><ThemeToggle/></div></header><main className={category === 'diagrams' ? 'diagram-page' : undefined}><div className="workspace-context" aria-label="工作区路径与说明"><nav className="breadcrumb" aria-label="面包屑"><span className="breadcrumb-root">组件系统</span><span aria-hidden="true">/</span><strong aria-current="page" title={title}>{title}</strong></nav><div className="environment"><span aria-hidden="true" />本地演示</div></div><h1 className="catalog-page-title">{title}</h1>
    {visitedProcurement && <div hidden={!procurement} className="catalog-procurement"><ProcurementModule active={procurement} /></div>}
    <Suspense fallback={<Card><div className="ui-loading">正在加载组件示例…</div></Card>}><DraftBoundary key={path} onDirtyChange={dirty => { pageDirty.current = dirty; }}>
      {!procurement && componentCategory === 'forms' && featureLayout(<FormGallery key={featureId} id={featureId ?? 'basic'} />)}
      {!procurement && componentCategory === 'tables' && featureLayout(<TableGallery key={featureId} id={featureId ?? 'search'} />)}
      {componentCategory === 'operations' && featureLayout(<OperationGallery key={featureId} id={featureId ?? 'table'} />)}
      {componentCategory === 'reports' && featureLayout(<ReportGallery key={featureId} id={featureId ?? 'echarts'} />)}
      {componentCategory === 'icons' && featureLayout(<IconGallery key={featureId} id={featureId ?? 'fontawesome'} />)}
      {componentCategory === 'dialogs' && featureLayout(<DialogGallery key={featureId} id={featureId ?? 'dialog'} />)}
      {!procurement && RegisteredModule && <div className="catalog-active-view"><RegisteredModule /></div>}
      {category === 'diagrams' && (featureId === 'official' ? <OfficialGallery /> : <DiagramExamples kind={featureId === 'er' ? 'er' : 'sop'} />)}
      {category === 'docs' && <DocsPage />}
      {category === 'management' && <ComponentManagement />}
      {category === 'theme' && <ThemeGuide />}
      {navigationExample && <NavigationExample activePath={path} />}
      {reserved && <Card><EmptyState title={title + '入口已预留'} description="后续新增独立组件与业务适配器时在注册表接入，当前不加载相关依赖。" actions={<><Badge>预留入口</Badge><div className="ui-form-actions"><Button onClick={() => void navigate('/docs')}>查看接入规范</Button></div></>} /></Card>}
      {!procurement && !componentCategory && !registeredModule && !['docs','theme','management','diagrams'].includes(category) && !reserved && !navigationExample && <Card><EmptyState title="没有找到这个页面" actions={<Button onClick={() => void navigate('/tables/workbench')}>返回工作台</Button>} /></Card>}
    </DraftBoundary></Suspense><footer className="page-footer"><span><Check size={13} />{category === 'diagrams' ? (featureId === 'official' ? 'X6 官方示例 · 固定版本 3.1.7' : '图编辑器 · 可保存到当前浏览器或导出文件') : '本地模拟保存 · 刷新后保留已保存数据'}</span><a href="#/docs" onClick={event => link(event, '/docs')}><BookOpen size={13} />组件调用规范</a></footer>
  </main></div><Modal open={menuOpen} title="导航菜单" onClose={() => setMenuOpen(false)} className="catalog-menu-drawer"><WorkspaceNavigation path={path} onNavigate={onMenuNavigate} /></Modal></div>;
}
