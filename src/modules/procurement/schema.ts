import { imageUrl } from './images';
import type { ChildRow, ColumnSpec, DataRow } from '../../components';

export const columns: ColumnSpec[] = [
  { field: 'id', title: '物料编号', width: 122 },
  { field: 'name', title: '物料名称', width: 220, editable: true,
    validate: value => String(value).trim() ? undefined : '物料名称不能为空' },
  { field: 'category', title: '类别', width: 125, editable: true },
  { field: 'quantity', title: '数量', width: 104, type: 'number', editable: true,
    validate: value => Number.isInteger(value) && Number(value) >= 0 ? undefined : '数量必须是非负整数' },
  { field: 'price', title: '单价 / ¥', width: 118, type: 'number', editable: true,
    validate: value => Number(value) >= 0 ? undefined : '单价不能小于 0' },
  { field: 'status', title: '状态', width: 126, editable: true,
    options: ['待采购', '已下单', '已到货'] },
  { field: 'subtotal', title: '小计 / ¥', width: 130, type: 'number', value: row =>
    typeof row.quantity === 'number' && typeof row.price === 'number' ? row.quantity * row.price : '' },
];

for (const column of columns) {
  column.group = ['id', 'name', 'category'].includes(column.field) ? '物料信息' : ['quantity', 'price', 'subtotal'].includes(column.field) ? '采购金额' : '采购状态';
  if (column.field === 'quantity' || column.field === 'subtotal') column.aggregate = 'sum';
}

const items: [string, string, number, number][] = [
  ['无线键盘', '办公设备', 24, 289], ['人体工学鼠标', '办公设备', 36, 159],
  ['27 英寸显示器', '显示设备', 12, 1699], ['USB-C 扩展坞', '数码配件', 40, 219],
  ['桌面支架', '办公配件', 20, 129], ['降噪耳机', '办公设备', 18, 599],
  ['网线 CAT6 · 3m', '网络设备', 80, 18], ['便携固态硬盘 1TB', '存储设备', 16, 499],
  ['A4 打印纸 · 5 包', '办公耗材', 45, 115], ['理线收纳盒', '办公配件', 28, 45],
  ['高清会议摄像头', '会议设备', 8, 899], ['桌面麦克风', '会议设备', 10, 329],
  ['笔记本支架', '办公配件', 32, 89], ['无线投屏器', '会议设备', 6, 399],
  ['多口充电器 100W', '数码配件', 25, 199], ['可擦写白板', '办公设备', 5, 459],
  ['标签打印机', '办公设备', 4, 269], ['便签纸套装', '办公耗材', 60, 15],
  ['文件收纳架', '办公配件', 30, 58], ['移动电源 20000mAh', '数码配件', 22, 149],
  ['HDMI 线 · 2m', '数码配件', 35, 39], ['千兆交换机', '网络设备', 8, 259],
  ['桌面插座', '办公配件', 40, 79], ['清洁工具套装', '办公耗材', 18, 35],
];

export const seedRows = (): DataRow[] => items.map(([name, category, quantity, price], index) => ({
  id: `MAT-${String(index + 1).padStart(4, '0')}`, version: 1, name, category, quantity, price,
  status: ['待采购', '已下单', '已到货'][index % 3],
}));

export const sampleTsv = '机械键盘\t办公设备\t30\t299\t待采购\n静音鼠标\t办公设备\t50\t139\t已下单\n便携显示器\t显示设备\t15\t1299\t已到货';

/** One-time seed for documents created before child records were persisted. */
export function seedChildren(rows: DataRow[]): ChildRow[] {
  return rows.flatMap(row => {
    const quantity = typeof row.quantity === 'number' ? row.quantity : 0;
    return [Math.ceil(quantity / 2), Math.floor(quantity / 2)].map((count, index) => ({
      id: row.id + '-B0' + (index + 1), parentId: row.id, version: 1,
      quantity: count, price: row.price, warehouse: ['主仓库', '备用仓库'][index], status: row.status,
    }));
  });
}

export const childColumns: ColumnSpec[] = [
  { field: 'id', title: '采购批次', width: 180 },
  { field: 'warehouse', title: '仓库', width: 140, editable: true, validate: value => String(value).trim() ? undefined : '仓库不能为空' },
  { field: 'quantity', title: '数量', width: 90, type: 'number', editable: true, validate: value => Number.isInteger(value) && Number(value) >= 0 ? undefined : '数量必须是非负整数' },
  { field: 'price', title: '单价 / ¥', width: 100, type: 'number', editable: true, validate: value => Number(value) >= 0 ? undefined : '单价不能小于 0' },
  { field: 'subtotal', title: '小计 / ¥', width: 110, type: 'number', value: row => typeof row.quantity === 'number' && typeof row.price === 'number' ? row.quantity * row.price : '' },
  { field: 'status', title: '状态', width: 100, editable: true, options: ['待采购', '已下单', '已到货'] },
];

export const childConfig: import('../../components').ChildTableConfig = {
  columns: childColumns, previewFields: ['id', 'name', 'category', 'quantity', 'status'], groupField: 'category', labelField: 'name', imageSrc: imageUrl, imageTitle: "物料图片预览",
  createRow: (parent, id) => ({id, parentId: parent.id, version: 0, warehouse: '主仓库', quantity: 0, price: typeof parent.price === 'number' ? parent.price : 0, status: '待采购'}),
};
