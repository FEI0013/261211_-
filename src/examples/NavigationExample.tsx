import { useState } from 'react';
import { Badge, Card, NavigationMenu, findMenuTrail } from '../components';
import { fourLevelMenu } from '../catalog/navigation';
import ModuleMenuExample from './ModuleMenuExample';
const items = [fourLevelMenu];
export default function NavigationExample({ activePath }: { activePath: string }) {
  const [previewPath, setPreviewPath] = useState('/navigation/orders');
  const trail = findMenuTrail(items, activePath), previewTrail = findMenuTrail(items, previewPath);
  if (activePath === '/navigation/mounting') return <ModuleMenuExample />;
  return <div className="ui-stack">
    <div className="catalog-feature-heading"><h2>四层菜单</h2></div>
    <Card title="当前路由" actions={<Badge>{trail.length} 层</Badge>}><p className="ui-muted navigation-trail">{trail.map(item => item.label).join(' / ') || '四层菜单'}<span>{activePath}</span></p></Card>
    <Card title="菜单交互示例" description="可展开、折叠并切换末级菜单"><div className="navigation-example-layout"><div className="navigation-example-menu"><NavigationMenu items={items} activePath={previewPath} onNavigate={setPreviewPath} label="四层菜单演示" /></div><div className="navigation-example-result"><Badge>已选第 {previewTrail.length} 层</Badge><h3>{previewTrail.at(-1)?.label}</h3><p className="ui-muted">{previewTrail.map(item => item.label).join(' / ')}</p><code>{previewPath}</code></div></div></Card>
    <Card title="标准菜单定义" description="末级定义 path；父级用 children 嵌套"><pre className="ui-result">{JSON.stringify(fourLevelMenu, null, 2)}</pre></Card>
    <Card title="组件调用"><pre className="ui-result">{`import { NavigationMenu, type MenuItem } from '@/components';

<NavigationMenu items={menus} activePath={pathname}
  onNavigate={navigate} permissions={permissions}
  renderIcon={name => icons[name]} />

// 菜单最多四层；id 全局唯一；columns: 2 设置子项两列。
// 完整规则见 docs/NAVIGATION.md。`}</pre></Card>
  </div>;
}
