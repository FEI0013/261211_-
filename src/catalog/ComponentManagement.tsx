import { useEffect, useState } from 'react';
import { Badge, Card, RecordTable } from '../components';
import registry from './component-adoption.json';
import packageInfo from '../../package.json';

type Release = { builtAt: string; sourceCommit: string; componentTree: string; runId: string; status: string };
type ReleaseEvent = { runId: string; action: string; at: string; version?: string; sourceCommit?: string; componentTree?: string };
export default function ComponentManagement() {
  const [release, setRelease] = useState<Release | null>(null);
  const [history, setHistory] = useState<ReleaseEvent[]>([]);
  const currentBuild = import.meta.env.VITE_COMPONENT_BUILD_ID || 'development';
  useEffect(() => {
    let active = true;
    fetch('./release-manifest.json', { cache: 'no-store' }).then(response => {
      if (!response.ok) throw new Error('没有发布清单');
      return response.json() as Promise<Release>;
    }).then(value => { if (active) setRelease(value); }).catch(() => { if (active) setRelease(null); });
    fetch('./release-history.json', { cache: 'no-store' }).then(response => response.ok ? response.json() : []).then(value => { if (active && Array.isArray(value)) setHistory(value); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const columns = [
    { key: 'name', label: '项目 / 交付物', width: 200, render: (row: typeof registry[number]) => row.name },
    { key: 'status', label: '接入状态', width: 170, render: (row: typeof registry[number]) => row.status },
    { key: 'integration', label: '接入范围', width: 240, render: (row: typeof registry[number]) => row.integration },
    { key: 'version', label: '版本依据', width: 180, render: (row: typeof registry[number]) => row.version },
    { key: 'owner', label: '负责人', width: 170, render: (row: typeof registry[number]) => row.owner },
  ];
  return <div className="ui-stack">
    <Card title="组件版本"><div className="ui-demo-gap"><Badge>工程版本 {packageInfo.version}</Badge></div>
      {release ? <p className="ui-muted">{release.runId !== currentBuild ? '页面版本与当前服务不一致，请保存工作后刷新页面。' : '当前站点：'+release.status+' · 源码 '+release.sourceCommit.slice(0, 12)+' · 组件树 '+release.componentTree.slice(0, 12)+' · '+release.builtAt}</p> :
        <p className="ui-muted">当前站点没有发布清单；运行版本尚未核验。</p>}
    </Card>
    <Card title="项目接入"><p className="ui-muted">接入台账为受控清单；运行服务与业务页面仍需分别核验。</p>
      <RecordTable label="组件项目接入" columns={columns} rows={registry} rowKey={row => row.id} />
    </Card>
    <Card title="本地发布记录">
      {history.length ? <RecordTable label="组件发布记录" rows={[...history].reverse()} rowKey={row => row.runId + row.action + row.at} columns={[
        {key:'action',label:'动作',render:(row:ReleaseEvent)=>row.action},
        {key:'at',label:'时间',render:(row:ReleaseEvent)=>row.at},
        {key:'version',label:'组件版本',render:(row:ReleaseEvent)=>row.version||'—'},
        {key:'sourceCommit',label:'源码提交',render:(row:ReleaseEvent)=>row.sourceCommit?.slice(0,12)||'—'},
        {key:'runId',label:'构建编号',render:(row:ReleaseEvent)=>row.runId}
      ]}/> : <p className="ui-muted">暂无本地发布记录。</p>}
    </Card>
    <Card title="统一更新"><p>修改组件 → 确定源码版本 → 检查受影响项目 → 构建与验证 → 分别发布。</p>
      <p className="ui-muted">在组件工程运行 <code>pnpm release:candidate</code> 生成并校验候选；PMC 和独立 HTML 需要分别发布，已运行项目不会自动更新。</p>
      <a className="button" href="#/docs">查看组件调用规范</a>
    </Card>
  </div>;
}
