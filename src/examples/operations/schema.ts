import type { ColumnSpec, DataRow, FormField } from '../../components';
export const userColumns: ColumnSpec[] = [
  { field: 'id', title: '用户ID', width: 130 },
  { field: 'userCode', title: '用户编号', width: 120, editable: true, validate: value => String(value).trim() ? undefined : '用户编号不能为空' },
  { field: 'userName', title: '用户姓名', width: 145, editable: true, validate: value => String(value).trim() ? undefined : '用户姓名不能为空' },
  { field: 'userPhone', title: '用户手机', width: 150, editable: true, validate: value => /^1\d{10}$/.test(String(value)) ? undefined : '请输入 11 位手机号' },
  { field: 'userEmail', title: '用户邮箱', width: 210, editable: true, validate: value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value)) ? undefined : '邮箱格式不正确' },
  { field: 'userBalance', title: '用户余额', width: 125, type: 'number', editable: true, aggregate: 'sum', validate: value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? undefined : '余额不能小于 0' },
  { field: 'status', title: '用户状态', width: 110, editable: true, options: ['正常', '停用'] },
];
export const profileColumns: ColumnSpec[] = userColumns.filter(column => ['id', 'userName', 'userPhone'].includes(column.field));
export const profileFields: FormField[] = [{ name: 'userName', label: '用户名称', required: true, span: 12 }, { name: 'userPhone', label: '手机号码', kind: 'tel', required: true, rules: [{ pattern: '^1\\d{10}$', message: '请输入 11 位手机号' }], span: 12 }];
export function seedUsers(): DataRow[] { return ['林安', '陈雨', '许知', '周宁', '王可', '赵林', '李明', '张晨', '孙悦', '吴言', '郑青', '刘夏'].map((name, index) => ({ id: 'USER-' + String(index + 1).padStart(3, '0'), version: 1, userCode: 'U' + String(index + 1).padStart(4, '0'), userName: name, userPhone: '1380000' + String(index + 1).padStart(4, '0'), userEmail: 'user' + (index + 1) + '@example.com', userBalance: (index + 1) * 100, status: index % 3 === 0 ? '停用' : '正常' })); }
