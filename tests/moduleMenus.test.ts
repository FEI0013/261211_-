import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { test, type TestContext } from 'node:test';
import { composeMenus } from '../src/components/navigation/compose';
import { filterMenu, findMenuTrail } from '../src/components/navigation/model';
import { buildApplicationMenus } from '../src/catalog/navigation';
import { parseModuleMetadata } from '../src/modules/metadata';
import { createModule, parseModuleArgs } from '../scripts/new-module';
const meta = (id: string, parentId?: string, order?: number) => ({ id, title: id, menu: { parentId, order } });
test('module mounting defaults preserve existing flat menus and hide unpopulated directories', () => {
  const menus = buildApplicationMenus([meta('procurement'), meta('contacts')]);
  assert.deepEqual(filterMenu(menus.business).map(item => item.id), ['module-procurement', 'module-contacts', 'component-management', 'theme-guide', 'docs']);
  assert.equal(findMenuTrail(menus.business, '/management').at(-1)?.id, 'component-management');
  assert.equal(menus.locations.find(item => item.id === 'purchasing')?.depth, 3);
});
test('module.json places the same stable route at levels one through four', () => {
  for (const [parentId, depth] of [['business-root', 1], ['business-center', 2], ['supply-chain', 3], ['purchasing', 4]] as const) {
    const menus = buildApplicationMenus([meta('inventory', parentId)]);
    assert.equal(menus.locations.find(item => item.id === 'module-inventory')?.depth, depth);
    const trail = findMenuTrail(menus.business, '/modules/inventory');
    assert.equal(trail.length, depth); assert.equal(trail.at(-1)?.path, '/modules/inventory');
  }
});
test('modules can attach to component menus or other modules regardless of registration order', () => {
  const menus = buildApplicationMenus([meta('child', 'module-parent'), meta('parent', 'tables')]);
  assert.deepEqual(findMenuTrail(menus.components, '/modules/child').map(item => item.id), ['tables', 'module-parent', 'module-child']);
  assert.equal(findMenuTrail(menus.components, '/modules/parent').at(-1)?.path, '/modules/parent');
});
test('unknown parents, self/cross-module cycles and fifth levels reject the complete menu registration', () => {
  assert.throws(() => buildApplicationMenus([meta('inventory', 'typo-parent')]), /找不到父菜单.*typo-parent/);
  assert.throws(() => buildApplicationMenus([meta('a', 'module-a')]), /循环/);
  assert.throws(() => buildApplicationMenus([meta('a', 'module-b'), meta('b', 'module-a')]), /循环/);
  assert.throws(() => buildApplicationMenus([meta('parent', 'purchasing'), meta('child', 'module-parent')]), /第 5 层.*四层/);
});
test('directory cycles and excessive depth are rejected even when hidden or empty', () => {
  assert.throws(() => buildApplicationMenus([], [{ id: 'a', label: 'A', parentId: 'b' }, { id: 'b', label: 'B', parentId: 'a' }]), /循环/);
  assert.throws(() => buildApplicationMenus([], ['a', 'b', 'c', 'd', 'e'].map((id, index) => ({ id, label: id, parentId: index ? ['a', 'b', 'c', 'd'][index - 1] : 'business-root', hidden: true }))), /第 5 层/);
});
test('sibling order is explicit, stable on ties and does not mutate base definitions', () => {
  const base = { components: [], business: [{ id: 'root', label: 'Root', children: [] }] }, before = JSON.stringify(base);
  const menus = composeMenus(base, [
    { item: { id: 'late', label: 'Late', path: '/late' }, parentId: 'root', order: 20 },
    { item: { id: 'early', label: 'Early', path: '/early' }, parentId: 'root', order: -1 },
    { item: { id: 'tie', label: 'Tie', path: '/tie' }, parentId: 'root', order: 20 },
  ]);
  assert.deepEqual(menus.business[0].children?.map(item => item.id), ['early', 'late', 'tie']);
  assert.equal(JSON.stringify(base), before);
  assert.throws(() => composeMenus(base, [{ item: { id: 'root', label: 'Duplicate', path: '/x' } }]), /重复/);
});
test('metadata validates exact fields and preserves label, permission, visibility and disabled options', () => {
  const input = { id: 'inventory', title: '库存', menu: { parentId: 'purchasing', label: '库存台账', order: 3, hidden: false, disabled: true, permission: 'stock:view', columns: 2 as const } };
  assert.deepEqual(parseModuleMetadata(input, 'inventory'), input);
  for (const menu of [{ parentID: 'purchasing' }, { parentId: '' }, { parentId: 1 }, { order: '2' }, { hidden: 'false' }, { columns: 3 }]) assert.throws(() => parseModuleMetadata({ id: 'inventory', title: '库存', menu }), /menu/);
  assert.throws(() => parseModuleMetadata(input, 'wrong-directory'), /目录/);
  const menus = buildApplicationMenus([input]);
  assert.deepEqual(findMenuTrail(filterMenu(menus.business), '/modules/inventory'), []);
  assert.equal(findMenuTrail(filterMenu(menus.business, new Set(['stock:view'])), '/modules/inventory').at(-1)?.disabled, true);
});
function fixture(t: TestContext) {
  const tempRoot = path.resolve(os.tmpdir()), root = fs.mkdtempSync(path.join(tempRoot, 'table-lab-module-menu-'));
  fs.mkdirSync(path.join(root, 'src/modules'), { recursive: true }); fs.mkdirSync(path.join(root, 'src/catalog'), { recursive: true });
  fs.copyFileSync(path.resolve('src/catalog/menu-groups.json'), path.join(root, 'src/catalog/menu-groups.json'));
  t.after(() => { assert.equal(path.dirname(path.resolve(root)), tempRoot); assert.ok(path.basename(root).startsWith('table-lab-module-menu-')); fs.rmSync(root, { recursive: true, force: true }); });
  return root;
}
test('scaffolding validates before writing, supports dry-run and never overwrites an existing module', t => {
  const root = fixture(t);
  const plan = createModule(['inventory', '--title', '库存管理', '--parent', 'purchasing', '--order', '20', '--dry-run'], root);
  assert.equal(plan.menuDepth, 4); assert.deepEqual(plan.menuPath, ['业务中心', '供应链', '采购管理', '库存管理']);
  assert.equal(fs.existsSync(plan.directory), false);
  assert.throws(() => createModule(['missing', '--parent', 'not-found'], root), /父菜单/);
  assert.equal(fs.existsSync(path.join(root, 'src/modules/missing')), false);
  const created = createModule(['inventory', '--title=库存管理', '--parent=purchasing', '--order=20'], root);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(created.directory, 'module.json'), 'utf8')).menu, { parentId: 'purchasing', order: 20 });
  assert.equal(fs.readdirSync(created.directory).length, 4);
  assert.throws(() => createModule(['inventory'], root), /已存在/);
  assert.throws(() => createModule(['too-deep', '--parent', 'module-inventory'], root), /第 5 层/);
  assert.equal(fs.existsSync(path.join(root, 'src/modules/too-deep')), false);
});
test('CLI rejects malformed options and unsafe module IDs before file generation', t => {
  const root = fixture(t);
  for (const args of [['x', '--parent'], ['x', '--order', 'Infinity'], ['x', '--unknown'], ['x', 'y']]) assert.throws(() => parseModuleArgs(args));
  for (const id of ['../escape', 'BadName', 'x/y', 'x--y']) assert.throws(() => createModule([id], root), /id/);
  assert.deepEqual(fs.readdirSync(path.join(root, 'src/modules')), []);
});
test('the project menu checker fails with a useful error for invalid manual module.json placement', t => {
  const root = fixture(t), folder = path.join(root, 'src/modules/manual'); fs.mkdirSync(folder);
  fs.writeFileSync(path.join(folder, 'module.json'), JSON.stringify(meta('manual', 'not-registered')));
  const result = spawnSync(process.execPath, [createRequire(import.meta.url).resolve('tsx/cli'), path.resolve('scripts/validate-navigation.ts')], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 1); assert.match(result.stderr, /菜单配置错误.*找不到父菜单.*not-registered/);
  assert.equal(fs.readdirSync(path.join(root, 'src/modules')).length, 1);
});
