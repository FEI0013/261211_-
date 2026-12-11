import { useEffect, useState, type ComponentType } from 'react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import './runner.css';

const examples = import.meta.glob('../vendor/antv-x6-v3.1.7/site/examples/**/*.{ts,tsx}');
const applications = import.meta.glob<{ default: ComponentType }>('../vendor/antv-x6-v3.1.7/examples/src/App.tsx');

function AppNavigation({ App }: { App: ComponentType }) {
  const navigate = useNavigate();
  useEffect(() => {
    const navigateInside = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[target="_blank"]') : null;
      const href = link?.getAttribute('href');
      if (href?.startsWith('/') && !href.startsWith('//')) { event.preventDefault(); event.stopPropagation(); navigate(href); }
    };
    document.addEventListener('click', navigateInside, true);
    return () => document.removeEventListener('click', navigateInside, true);
  }, [navigate]);
  return <App />;
}

export default function OfficialRunner() {
  const [error, setError] = useState('');
  const [ExampleApp, setExampleApp] = useState<ComponentType | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(location.search), id = params.get('x6-official');
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input, init) => originalFetch(typeof input === 'string' && input.startsWith('/data/') ? new URL('./x6-official-data/' + input.slice(6), location.href).href : input, init);
    const onError = (event: ErrorEvent) => setError(event.message || '官方示例运行失败');
    const onRejection = (event: PromiseRejectionEvent) => setError(String(event.reason));
    window.addEventListener('error', onError); window.addEventListener('unhandledrejection', onRejection);
    if (id === 'application') {
      applications['../vendor/antv-x6-v3.1.7/examples/src/App.tsx']().then(module => setExampleApp(() => module.default)).catch(reason => setError(String(reason)));
    } else {
      const load = examples['../vendor/antv-x6-v3.1.7/site/examples/' + id];
      if (load) void load().catch(reason => setError(String(reason)));
      else setError('找不到此官方示例');
    }
    return () => { window.fetch = originalFetch; window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onRejection); };
  }, []);
  return <>{error && <div role="alert" className="official-runner-error">示例运行失败：{error}</div>}{ExampleApp ? <MemoryRouter initialEntries={[new URLSearchParams(location.search).get('x6-path') || '/']}><AppNavigation App={ExampleApp} /></MemoryRouter> : <div id="container" />}</>;
}
