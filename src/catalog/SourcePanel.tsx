import { useRef, useState } from 'react';
import { Button, Notice, Tabs } from '../components';
import { componentSources, type Feature } from './features';
const sources = import.meta.glob('/src/components/**/*.{ts,tsx}', { query: '?raw', import: 'default' });
const references = import.meta.glob('/references/ruoyi/templates/**/*.html', { query: '?raw', import: 'default' });
export function SourcePanel({ feature, usage }: { feature: Feature; usage: string }) {
  const request = useRef(0);
  const [tab, setTab] = useState('usage'), [source, setSource] = useState(''), [error, setError] = useState(''), [file, setFile] = useState(feature.components[0]);
  const load = async (key: string, reference = false) => { const requestKey = ++request.current; setError(''); setSource('正在读取源码…'); try { const fn = reference ? references['/' + feature.source] : sources['/src/components/' + componentSources[key]]; if (!fn) throw new Error('源码不在当前构建中，请查看源码包。'); const text = String(await fn()); if (request.current === requestKey) setSource(text); } catch (error) { if (request.current === requestKey) setError((error as Error).message); } };
  return <details className="catalog-source"><summary>调用示例与源码<span>{feature.components.join(' · ')}</span></summary><div><Tabs value={tab} onChange={value => { setTab(value); if (value !== 'usage') void load(file, value === 'reference'); }} label="源码类型" items={[
    { id: 'usage', label: '组件调用', content: <pre>{usage}</pre> },
    { id: 'react', label: 'React 源码', content: <><select aria-label="组件源码文件" value={file} onChange={event => { setFile(event.target.value); void load(event.target.value); }}>{feature.components.map(name => <option key={name}>{name}</option>)}</select><p className="ui-muted">src/components/{componentSources[file]}</p><pre>{source}</pre></> },
    { id: 'reference', label: '若依参考源码', content: <><p className="ui-muted">{feature.source} · MIT · d670899</p><pre>{source}</pre></> },
  ]} />{error && <Notice tone="error">{error}</Notice>}<Button size="sm" onClick={() => { const text = tab === 'usage' ? usage : source; navigator.clipboard.writeText(text).catch(() => setError('复制未完成，可在上方代码区手动选择复制。')); }}>复制当前代码</Button></div></details>;
}
