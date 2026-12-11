import { useState } from 'react';
import { BusinessForm, Card, MaskedInput, type FormField, type FormValues } from '../../components';
import { baseFields, departments, describe, pause, people, regions } from './data';
const supplierOptions = ['星河办公', '云帆科技', '远山数码', '青禾网络', '晨曦设备'].map(label => ({ value: label, label }));
const searchSuppliers = async (query: string, signal: AbortSignal) => { await pause(350, signal); if (query.toLowerCase() === 'error') throw new Error('模拟搜索服务失败，请修改关键词重试'); return supplierOptions.filter(option => option.label.includes(query)); };
export function DataForms({ feature, onResult }: { feature: string; onResult: (value: string) => void }) {
  const [values, setValues] = useState<FormValues>({});
  let fields: FormField[];
  switch (feature) {
    case 'select': fields = [{ name: 'department', label: '部门单选', kind: 'select', options: departments, required: true }, { name: 'people', label: '成员多选', kind: 'multiselect', options: people, span: 6 }, { name: 'supplier', label: '搜索选择', kind: 'autocomplete', options: supplierOptions, span: 12 }]; break;
    case 'autocomplete': fields = [{ name: 'person', label: '本地成员搜索', kind: 'autocomplete', options: people }, { name: 'supplier', label: '异步供应商搜索', kind: 'autocomplete', search: searchSuppliers, help: '输入 error 测试错误提示；支持方向键与 Enter' }]; break;
    case 'cxselect': fields = [{ name: 'location', label: '省市区联动', kind: 'cascader', options: regions, required: true, rules: [{ minLength: 3, message: '请选择完整的省、市、区路径' }], span: 12 }, { name: 'department', label: '部门', kind: 'select', options: departments }, { name: 'position', label: '岗位', kind: 'select', dependsOn: ['department'], disabled: values => !values.department, options: values => [{ value: String(values.department) + '-lead', label: '负责人' }, { value: String(values.department) + '-member', label: '成员' }], help: '部门改变时自动清空岗位' }]; break;
    case 'duallistbox': fields = [{ name: 'members', label: '项目成员', kind: 'transfer', options: people, required: true, span: 12 }]; break;
    case 'upload': fields = [{ name: 'title', label: '附件说明', required: true, span: 12 }, { name: 'files', label: '上传附件', kind: 'file', accept: '.png,.jpg,.jpeg,.webp,.pdf,.xlsx,.txt', maxFiles: 4, maxSizeMB: 5, span: 12, help: '当前演示保留本地文件，不发送到外部服务；模块通过上传适配器提交。' }]; break;
    case 'summernote': fields = [{ name: 'title', label: '文档标题', defaultValue: '组件系统说明', required: true, span: 12 }, { name: 'content', label: '正文内容', kind: 'richtext', defaultValue: '<h2>统一组件，统一规范</h2><p>在这里编辑文字、列表、表格或插入图片。</p>', required: true, span: 12 }]; break;
    case 'datetime': fields = [{ name: 'date', label: '选择日期', kind: 'date' }, { name: 'time', label: '选择时间', kind: 'time' }, { name: 'datetime', label: '日期时间', kind: 'datetime-local' }, { name: 'month', label: '选择月份', kind: 'month' }, { name: 'week', label: '选择周', kind: 'week' }, { name: 'start', label: '开始日期', kind: 'date', required: true }, { name: 'end', label: '结束日期', kind: 'date', required: true, validate: (value, values) => value && values.start && String(value) < String(values.start) ? '结束日期不能早于开始日期' : undefined }]; break;
    case 'jasny': fields = [{ name: 'phone', label: '固定电话掩码', render: props => <MaskedInput aria-label="固定电话掩码" mask="9999-99999999" value={String(props.value)} onChange={props.onChange} disabled={props.disabled} />, help: '只接收数字，自动加入分隔符' }, { name: 'serial', label: '序列号掩码', render: props => <MaskedInput aria-label="序列号掩码" mask="aaa-9999-****" value={String(props.value)} onChange={props.onChange} disabled={props.disabled} /> }, { name: 'file', label: '头像与附件', kind: 'file', accept: 'image/png,image/jpeg', maxFiles: 1, maxSizeMB: 2, span: 12 }]; break;
    default: fields = baseFields;
  }
  return <Card title="字段配置示例"><BusinessForm key={feature} fields={fields} label="字段示例表单" values={Object.keys(values).length ? values : undefined} onChange={setValues} onSubmit={async data => { await pause(); onResult(describe(data)); }} submitLabel="提交并查看数据" /></Card>;
}
