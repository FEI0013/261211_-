import { useRef, useState } from 'react';
import { BusinessTable, Button, FormDialog, Notice, type BusinessTableHandle } from '../../components';
import { columns, fields } from './schema';
import { api } from './api';
export default function ContactsModule({ active = true }: { active?: boolean }) {
  const table = useRef<BusinessTableHandle>(null), [open, setOpen] = useState(false), [dirty, setDirty] = useState(false);
  return <div className="ui-stack"><div className="ui-actions"><Button variant="primary" disabled={dirty} onClick={() => setOpen(true)}>新建客户（表单弹窗）</Button><span className="ui-muted">此模块复用公开组件与独立的数据适配器。</span></div>{dirty && <Notice>先保存或放弃当前表格草稿，再通过外部表单新增客户。</Notice>}<BusinessTable ref={table} title="客户档案" stateKey="component-system:contacts:view:v1" columns={columns} loadRows={api.loadRows} saveChanges={api.saveChanges} onDirtyChange={setDirty} active={active} /><FormDialog open={open} title="新建客户" fields={fields} onClose={() => setOpen(false)} onSubmit={async values => { await api.saveChanges([{ id: 'C-' + crypto.randomUUID().slice(0, 8), version: 0, kind: 'create', changes: { name: String(values.name), email: String(values.email), status: String(values.status) } }]); await table.current?.refresh(); }} /></div>;
}
