import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { themeBootstrapScript } from './src/theme/preference';
export default defineConfig({ plugins: [react(), { name: 'x6-official-import-fixes', transform(code, id) {
  const file = id.replaceAll('\\', '/');
  if (file.endsWith('/site/examples/node/tool/demo/editable.ts')) return code.replace('import "../index.less";', '');
  if (file.endsWith('/site/examples/node/custom-node/demo/switch.ts')) return code.replace('../../edge/demo/node_modules/insert-css', 'insert-css');
} }, { name: 'tablelab-theme-bootstrap', transformIndexHtml() { return [{ tag: 'script', children: themeBootstrapScript(), injectTo: 'head-prepend' }]; } }], resolve: { alias: [{ find: /^elkjs$/, replacement: 'elkjs/lib/elk.bundled.js' }, { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) }] } });
