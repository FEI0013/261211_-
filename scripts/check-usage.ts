import path from 'node:path';
import ts from 'typescript';
import { categoryFeatures, type ComponentCategory } from '../src/catalog/features';
import { usageFor } from '../src/catalog/usage';
const root = process.cwd(), config = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
const options = ts.parseJsonConfigFileContent(config.config, ts.sys, root).options;
const virtual = new Map(Object.entries(categoryFeatures).flatMap(([category, features]) => features.map(feature => [path.join(root, 'src', '__usage__', `${category}-${feature.id}.tsx`).replaceAll('\\', '/'), usageFor(feature, category as ComponentCategory)])));
const host = ts.createCompilerHost(options), read = host.readFile, exists = host.fileExists, source = host.getSourceFile;
const normalize = (file: string) => file.replaceAll('\\', '/');
host.readFile = file => virtual.get(normalize(file)) ?? read(file);
host.fileExists = file => virtual.has(normalize(file)) || exists(file);
host.getSourceFile = (file, language, error, create) => virtual.has(normalize(file)) ? ts.createSourceFile(file, virtual.get(normalize(file))!, language, true, ts.ScriptKind.TSX) : source(file, language, error, create);
const program = ts.createProgram([...virtual.keys(), ...ts.sys.readDirectory(path.join(root, 'src'), ['.d.ts'])], options, host);
const errors = ts.getPreEmitDiagnostics(program);
if (errors.length) { console.error(ts.formatDiagnosticsWithColorAndContext(errors, { getCanonicalFileName: file => file, getCurrentDirectory: () => root, getNewLine: () => '\n' })); process.exitCode = 1; }
else console.log(`公开调用示例 TypeScript 检查通过：${virtual.size} 个可复制代码示例。`);
