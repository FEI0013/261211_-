import { useMemo, useState } from 'react';
import { Badge, Button, Card, NavigationMenu, findMenuTrail } from '../components';
import { buildApplicationMenus } from '../catalog/navigation';
import { businessModules } from '../modules/registry';
import type { ModuleMetadata } from '../modules/metadata';
const modules = businessModules.map(({ id, title, menu }) => ({ id, title, menu }));
const base = buildApplicationMenus(modules), demoRoute = '/modules/menu-mount-demo';
export default function ModuleMenuExample() {
  const [parentId, setParentId] = useState('purchasing'), [label, setLabel] = useState('库存管理'), [previewPath, setPreviewPath] = useState(demoRoute), [copied, setCopied] = useState(false);
  const metadata = useMemo<ModuleMetadata>(() => ({ $schema: '../../../docs/module.schema.json', id: 'menu-mount-demo', title: '库存管理', menu: { parentId, label: label.trim() || '库存管理', order: 20 } }), [parentId, label]);
  const menus = useMemo(() => buildApplicationMenus([...modules, metadata]), [metadata]);
  const location = menus.locations.find(item => item.id === 'module-menu-mount-demo')!, visible = menus[location.section];
  const selected = findMenuTrail(visible, previewPath);
  return <div className="ui-stack">
    <div className="catalog-feature-heading"><h2>模块菜单挂载</h2></div>
    <Card title="配置预览" description="修改预览不会写入业务模块文件" actions={<Badge>第 {location.depth} 层</Badge>}>
      <div className="ui-form-fields"><label className="ui-field ui-span-6">挂载到父菜单<select aria-label="挂载到父菜单" value={parentId} onChange={event => { setParentId(event.target.value); setPreviewPath(demoRoute); setCopied(false); }}>
        <option value="business-root">业务示例与规范（根目录）</option><option value="component-root">组件系统（根目录）</option>
        {(['business', 'components'] as const).map(section => <optgroup key={section} label={section === 'business' ? '业务菜单' : '组件菜单'}>{base.locations.filter(item => item.section === section).map(item => <option key={item.id} value={item.id} disabled={item.depth >= 4}>{item.trail.join(' / ')} · {item.id}{item.depth >= 4 ? '（已达四层）' : ''}</option>)}</optgroup>)}
      </select></label><label className="ui-field ui-span-6">菜单名称<input aria-label="模块菜单名称" value={label} onChange={event => { setLabel(event.target.value); setCopied(false); }} /></label></div>
      <p className="ui-muted navigation-trail" data-testid="module-mount-path">{location.trail.join(' / ')}</p>
    </Card>
    <Card title="挂载效果" description="使用和实际侧栏相同的组装与校验规则"><div className="navigation-example-layout"><div className="navigation-example-menu"><NavigationMenu items={visible} activePath={previewPath} onNavigate={setPreviewPath} label="模块挂载预览" /></div><div className="navigation-example-result"><Badge>挂载到第 {location.depth} 层</Badge><h3>{selected.at(-1)?.label ?? metadata.title}</h3><p className="ui-muted">{selected.map(item => item.label).join(' / ')}</p><code>{previewPath}</code></div></div></Card>
    <Card title="module.json" actions={<Button size="sm" onClick={() => { navigator.clipboard.writeText(JSON.stringify(metadata, null, 2)).then(() => setCopied(true)).catch(() => setCopied(false)); }}>{copied ? '已复制' : '复制配置'}</Button>}><pre className="ui-result" data-testid="module-mount-config">{JSON.stringify(metadata, null, 2)}</pre></Card>
    <Card title="生成模块"><pre className="ui-result">{`pnpm menus:list\npnpm module:new inventory --title 库存管理 --parent ${parentId} --order 20 --dry-run\npnpm module:new inventory --title 库存管理 --parent ${parentId} --order 20\npnpm check:menus\npnpm catalog:generate`}</pre><p className="ui-muted">修改已有模块的 module.json 即可迁移菜单位置，页面地址和数据存储键保持稳定。完整规则见 docs/NAVIGATION.md。</p></Card>
  </div>;
}
