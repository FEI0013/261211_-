import { useMemo, useState } from 'react';
import catalog from './catalog.json';
import './gallery.css';

const categories = [...new Set(catalog.map(item => item.category))];
export default function OfficialGallery() {
  const [category, setCategory] = useState('all'), [query, setQuery] = useState(''), [selected, setSelected] = useState('application'), [reset, setReset] = useState(0);
  const items = useMemo(() => catalog.filter(item => (category === 'all' || item.category === category) && (item.title + item.id).toLowerCase().includes(query.toLowerCase())), [category, query]);
  const frame = new URL(location.href); frame.search = ''; frame.searchParams.set('x6-official', selected); frame.hash = '';
  return <section className="official-gallery" aria-label="X6 官方示例">
    <div className="official-gallery-heading"><div><strong>AntV X6 官方示例</strong><p>固定版本 3.1.7 · 官网 {catalog.length} 个示例及官方示例应用</p></div></div>
    <div className="official-gallery-body"><aside className="official-gallery-list"><label>搜索示例<input className="ui-native-control" value={query} onChange={e => setQuery(e.target.value)} placeholder="输入名称或路径" /></label><label>分类<select className="ui-native-control" value={category} onChange={e => setCategory(e.target.value)}><option value="all">全部分类</option>{categories.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
      <button className={selected === 'application' ? 'active' : ''} onClick={() => setSelected('application')}>官方示例应用</button><div className="official-gallery-count">官网示例 {items.length} 项</div>{items.map(item => <button key={item.id} className={selected === item.id ? 'active' : ''} onClick={() => setSelected(item.id)}>{item.title}<small>{item.category}</small></button>)}</aside>
      <div className="official-gallery-stage"><div className="official-gallery-caption">{selected === 'application' ? <><span>官方示例应用</span><button onClick={() => setReset(value => value + 1)}>返回示例目录</button></> : catalog.find(item => item.id === selected)?.title}</div><iframe key={selected + ':' + reset} title="X6 官方示例运行区" src={frame.href} sandbox="allow-scripts allow-same-origin allow-downloads" /></div></div>
  </section>;
}
