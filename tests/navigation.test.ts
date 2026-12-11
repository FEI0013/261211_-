import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterMenu, findMenuTrail, validateMenu, type MenuItem } from '../src/components/navigation/model';
import { componentMenus, fourLevelMenu } from '../src/catalog/navigation';
test('four-level definitions resolve full ancestry and prefer the deepest matching route', () => {
  validateMenu(componentMenus);
  assert.deepEqual(findMenuTrail([fourLevelMenu], '/navigation/orders').map(item => item.label), ['四层菜单', '业务管理', '采购管理', '采购订单']);
  assert.deepEqual(findMenuTrail(componentMenus, '/tables/search').map(item => item.id), ['tables', 'tables-search']);
  assert.deepEqual(findMenuTrail(componentMenus, '/missing'), []);
});
test('menus reject a fifth level and duplicate IDs before rendering', () => {
  const fifth: MenuItem = { id: '1', label: '1', children: [{ id: '2', label: '2', children: [{ id: '3', label: '3', children: [{ id: '4', label: '4', children: [{ id: '5', label: '5', path: '/five' }] }] }] }] };
  assert.throws(() => validateMenu([fifth]), /四层/);
  assert.throws(() => validateMenu([{ id: 'a', label: 'A', path: '/a' }, { id: 'a', label: 'B', path: '/b' }]), /重复/);
});
test('menu paths remain internal and terminal items require a usable destination', () => {
  for (const path of ['javascript:alert(1)', '//other.test', '/bad path', '/path#fragment', '/path?query=1']) assert.throws(() => validateMenu([{ id: 'bad', label: 'Bad', path }]), /路径/);
  assert.throws(() => validateMenu([{ id: 'empty', label: 'Empty' }]), /path/);
  assert.throws(() => validateMenu([{ id: 'empty', label: '', path: '/empty' }]), /名称/);
});
test('permission and hidden filters prune empty branches without mutating the definition', () => {
  const items: MenuItem[] = [{ id: 'root', label: 'Root', children: [{ id: 'a', label: 'A', path: '/a', permission: 'a:view' }, { id: 'b', label: 'B', path: '/b', hidden: true }] }];
  const snapshot = JSON.stringify(items);
  assert.deepEqual(filterMenu(items), []);
  const visible = filterMenu(items, new Set(['a:view']));
  assert.deepEqual(visible[0].children?.map(item => item.id), ['a']);
  assert.equal(JSON.stringify(items), snapshot);
});
test('all table examples are registered as two-column children of the table parent', () => {
  const tables = componentMenus.find(item => item.id === 'tables')!;
  assert.equal(tables.columns, 2); assert.equal(tables.children?.length, 32);
  assert.equal(new Set(tables.children?.map(item => item.path)).size, 32);
  assert.equal(componentMenus.find(item => item.id === 'reports')?.badge, undefined);
  assert.equal(componentMenus.find(item => item.id === 'reports')?.children?.length, 4);
  assert.equal(componentMenus.find(item => item.id === 'icons')?.badge, undefined);
  assert.equal(componentMenus.find(item => item.id === 'icons')?.children?.length, 2);
});
