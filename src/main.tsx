import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import '@glideapps/glide-data-grid/dist/index.css';
import './styles.css';
import './components/styles.css';
import './catalog/catalog.css';
import './catalog/compact.css';
import './catalog/navigation.css';
import './catalog/shell.css';
import { ModalProvider, ThemeProvider } from './components';

const OfficialRunner = lazy(() => import('./x6-official/OfficialRunner'));
const officialFrame = new URLSearchParams(location.search).has('x6-official');
ReactDOM.createRoot(document.getElementById('root')!).render(officialFrame
  ? <Suspense fallback={<p>正在加载官方示例…</p>}><OfficialRunner /></Suspense>
  : <React.StrictMode><ThemeProvider><ModalProvider><App /></ModalProvider></ThemeProvider></React.StrictMode>);
