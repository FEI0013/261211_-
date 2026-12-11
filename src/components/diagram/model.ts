export type DiagramKind = 'sop' | 'er';
export type ItemKind = 'step' | 'table' | 'field';
export type SopShape = 'start' | 'end' | 'step' | 'decision' | 'document';
export type FieldRole = 'field' | 'pk' | 'fk' | 'unique';
export interface DiagramItem { id: string; kind: ItemKind; label: string; x: number; y: number; tableId?: string; role?: FieldRole; dataType?: string; sopShape?: SopShape; width?: number; height?: number; angle?: number; nullable?: boolean; defaultValue?: string; comment?: string }
export type Relationship = 'N:1' | '1:1' | '1:N' | 'N:N';
export interface DiagramLink { id: string; source: string; target: string; relationship?: Relationship }
export interface DiagramDocument { schemaVersion: 1; kind: DiagramKind; nodes: DiagramItem[]; edges: DiagramLink[] }
const string = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= 120;
export function canConnect(kind: DiagramKind, nodes: DiagramItem[], source: string, target: string): boolean {
  const a = nodes.find(n => n.id === source), b = nodes.find(n => n.id === target);
  if (!a || !b || a.id === b.id) return false;
  return kind === 'sop' ? a.kind === 'step' && b.kind === 'step' : a.kind === 'field' && b.kind === 'field' && a.role === 'fk' && (b.role === 'pk' || b.role === 'unique') && a.dataType === b.dataType;
}
export type LinkValidator = (kind: DiagramKind, nodes: DiagramItem[], source: string, target: string) => boolean;
export function parseDiagram(input: unknown, expectedKind: DiagramKind, validateLink: LinkValidator = canConnect): DiagramDocument {
  if (!input || typeof input !== 'object') throw new Error('文件格式无效');
  const v = input as Record<string, unknown>;
  if (v.schemaVersion !== 1 || v.kind !== expectedKind || !Array.isArray(v.nodes) || !Array.isArray(v.edges) || v.nodes.length > 500 || v.edges.length > 1000) throw new Error('版本、图类型或数量不符合要求');
  const ids = new Set<string>();
  const nodes: DiagramItem[] = v.nodes.map(raw => {
    if (!raw || typeof raw !== 'object') throw new Error('节点无效');
    const n = raw as Record<string, unknown>;
    if (!string(n.id) || !string(n.label) || ids.has(n.id) || typeof n.x !== 'number' || !Number.isFinite(n.x) || Math.abs(n.x)>100000 || typeof n.y !== 'number' || !Number.isFinite(n.y) || Math.abs(n.y)>100000) throw new Error('节点 ID、名称或位置无效');
    if (expectedKind === 'sop' && n.kind !== 'step' || expectedKind === 'er' && n.kind !== 'table' && n.kind !== 'field') throw new Error('节点类型无效');
    if (n.width != null && (typeof n.width !== 'number' || !Number.isFinite(n.width) || n.width < 40 || n.width > 1000) || n.height != null && (typeof n.height !== 'number' || !Number.isFinite(n.height) || n.height < 30 || n.height > 1000) || n.angle != null && (typeof n.angle !== 'number' || !Number.isFinite(n.angle) || Math.abs(n.angle)>360)) throw new Error('节点尺寸或角度无效');
    if (n.kind === 'step' && n.sopShape != null && !['start','end','step','decision','document'].includes(String(n.sopShape))) throw new Error('流程节点类型无效');
    if (n.kind === 'field' && (!string(n.tableId) || !['field','pk','fk','unique'].includes(String(n.role)) || !string(n.dataType))) throw new Error('字段属性无效');
    if (n.kind === 'field' && (n.nullable != null && typeof n.nullable !== 'boolean' || n.defaultValue != null && (typeof n.defaultValue !== 'string' || n.defaultValue.length>500) || n.comment != null && (typeof n.comment !== 'string' || n.comment.length>500))) throw new Error('字段元数据无效');
    ids.add(n.id); return { id:n.id, kind:n.kind as ItemKind, label:n.label, x:n.x, y:n.y, ...(n.kind === 'step' && n.sopShape ? {sopShape:n.sopShape as SopShape} : {}), ...(n.width != null ? {width:n.width as number} : {}), ...(n.height != null ? {height:n.height as number} : {}), ...(n.angle != null ? {angle:n.angle as number} : {}), ...(n.kind === 'field' ? {tableId:n.tableId as string, role:n.role as FieldRole, dataType:n.dataType as string,...(n.nullable != null?{nullable:n.nullable as boolean}:{}),...(n.defaultValue != null?{defaultValue:n.defaultValue as string}:{}),...(n.comment != null?{comment:n.comment as string}:{})} : {}) };
  });
  if (nodes.some(n => n.kind === 'field' && !nodes.some(t => t.kind === 'table' && t.id === n.tableId))) throw new Error('字段所属表不存在');
  const pairs = new Set<string>();
  const edges: DiagramLink[] = v.edges.map(raw => {
    if (!raw || typeof raw !== 'object') throw new Error('连线无效');
    const e = raw as Record<string, unknown>;
    if (!string(e.id) || ids.has(e.id) || !string(e.source) || !string(e.target) || !nodes.some(n=>n.id===e.source && n.kind===(expectedKind==='er'?'field':'step')) || !nodes.some(n=>n.id===e.target && n.kind===(expectedKind==='er'?'field':'step')) || e.source===e.target || !validateLink(expectedKind,nodes,e.source,e.target) || pairs.has(JSON.stringify([e.source,e.target]))) throw new Error('连线无效或重复');
    if (e.relationship != null && (expectedKind !== 'er' || !['N:1','1:1','1:N','N:N'].includes(String(e.relationship)))) throw new Error('关系类型无效');
    ids.add(e.id); pairs.add(JSON.stringify([e.source,e.target])); return {id:e.id, source:e.source, target:e.target,...(e.relationship ? {relationship:e.relationship as Relationship} : {})};
  });
  return {schemaVersion:1,kind:expectedKind,nodes,edges};
}
