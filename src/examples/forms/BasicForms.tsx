import { useRef, useState } from 'react';
import { BusinessForm, Button, Card, FormDialog, Notice, Progress, useDraftStatus, validateForm, type BusinessFormHandle, type FormField, type FormValues } from '../../components';
import { baseFields, departments, describe, pause } from './data';

export function BasicForms({ onResult }: { onResult: (value: string) => void }) {
  const [layout, setLayout] = useState<'vertical' | 'horizontal' | 'inline'>('vertical'), [dialogOpen, setDialogOpen] = useState(false), [values, setValues] = useState<FormValues>({ name: '', email: '', department: '', level: 'normal', budget: 1000, enabled: true, memo: '' });
  const fields: FormField[] = [...baseFields, { name: 'code', label: '只读编号', readonly: true, defaultValue: 'FORM-001' }, { name: 'approval', label: '批准额度', kind: 'number', min: 0, visible: values => values.level === 'high', help: '选择优先时显示' }];
  return <Card title="业务表单" description="字段配置驱动布局、联动、校验和提交" actions={<><select aria-label="表单布局" value={layout} onChange={event => setLayout(event.target.value as typeof layout)}><option value="vertical">纵向布局</option><option value="horizontal">横向布局</option><option value="inline">内联布局</option></select><Button size="sm" onClick={() => setDialogOpen(true)}>弹出表单</Button></>}>
    <BusinessForm fields={fields} label="基础示例表单" layout={layout} values={values} onChange={setValues} onSubmit={async values => { await pause(); onResult(describe(values)); }} submitLabel="提交表单" />
    <FormDialog open={dialogOpen} title="弹出业务表单" fields={baseFields} onClose={() => setDialogOpen(false)} onSubmit={async values => { await pause(); onResult(describe(values)); }} />
  </Card>;
}
const validationFields: FormField[] = [
  { name: 'username', label: '账号', required: true, rules: [{ minLength: 3, maxLength: 20 }], validateAsync: async (value, _, signal) => { await pause(240, signal); return value === 'admin' ? '此账号已被占用' : undefined; }, help: '输入 admin 可测试异步重复校验' },
  { name: 'email', label: '电子邮箱', kind: 'email', required: true },
  { name: 'phone', label: '手机号', required: true, rules: [{ pattern: '^1\\d{10}$', message: '请输入 11 位手机号' }] },
  { name: 'age', label: '年龄', kind: 'number', min: 18, max: 100, required: true },
  { name: 'password', label: '演示口令', kind: 'password', required: true, rules: [{ minLength: 6 }] },
  { name: 'confirm', label: '重复口令', kind: 'password', required: true, rules: [{ equalsField: 'password' }] },
  { name: 'confirmed', label: '确认输入', kind: 'checkbox', required: true, placeholder: '确认本次演示输入', span: 12 },
];
export function ValidationForm({ onResult }: { onResult: (value: string) => void }) {
  const [fail, setFail] = useState(false);
  return <Card title="统一校验" actions={<label className="ui-demo-check"><input type="checkbox" checked={fail} onChange={event => setFail(event.target.checked)} />模拟保存失败</label>}><BusinessForm fields={validationFields} label="校验示例表单" onSubmit={async values => { await pause(); if (fail) throw new Error('模拟服务暂时不可用，输入内容仍保留。'); onResult(describe({ ...values, confirm: '••••••' })); }} submitLabel="校验并保存" /></Card>;
}
const wizardSteps: { title: string; fields: FormField[] }[] = [
  { title: '基本资料', fields: [{ name: 'name', label: '申请人', required: true }, { name: 'email', label: '联系邮箱', kind: 'email', required: true }] },
  { title: '申请内容', fields: [{ name: 'department', label: '申请部门', kind: 'select', options: departments, required: true }, { name: 'amount', label: '申请金额', kind: 'number', min: 1, required: true }, { name: 'memo', label: '申请说明', kind: 'textarea', required: true, span: 12 }] },
  { title: '确认提交', fields: [{ name: 'confirmed', label: '核对信息', kind: 'checkbox', required: true, placeholder: '已核对上述资料', span: 12 }] },
];
export function WizardForm({ onResult }: { onResult: (value: string) => void }) {
  const [step, setStep] = useState(0), [values, setValues] = useState<FormValues>({}), [done, setDone] = useState(false), form = useRef<BusinessFormHandle>(null);
  useDraftStatus(!done && Object.keys(values).length > 0);
  return <Card title="表单向导"><div className="ui-wizard-steps">{wizardSteps.map((item, index) => <button key={item.title} type="button" aria-current={step === index ? 'step' : undefined} disabled={index > step || done} onClick={() => setStep(index)}><span>{index + 1}</span>{item.title}</button>)}</div><Progress label="填写进度" value={done ? 100 : step / wizardSteps.length * 100} />
    {done ? <div className="ui-stack"><Notice tone="success">表单已完成统一校验与演示提交。</Notice><Button onClick={() => { setStep(0); setValues({}); setDone(false); }}>重新填写</Button></div> : <>{step === 2 && <pre className="ui-result">{describe(values)}</pre>}<BusinessForm key={step} ref={form} fields={wizardSteps[step].fields} label={wizardSteps[step].title} values={values} onChange={setValues} showActions={false} onSubmit={async current => {
      const next = { ...values, ...current }; setValues(next);
      if (step < 2) { setStep(step + 1); return; }
      const errors = validateForm(wizardSteps.flatMap(step => step.fields), next); if (Object.keys(errors).length) { setStep(wizardSteps.findIndex(step => step.fields.some(field => errors[field.name]))); return; }
      await pause(); onResult(describe(next)); setDone(true);
    }} /><div className="ui-form-actions"><Button disabled={!step} onClick={() => setStep(step - 1)}>上一步</Button><Button variant="primary" onClick={() => void form.current?.submit()}>{step === 2 ? '提交申请' : '下一步'}</Button></div></>}
  </Card>;
}
