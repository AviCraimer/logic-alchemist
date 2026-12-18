import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './styles.css';
import './ui/workbench2.css';
import { installHalo } from './ui/qHalo';
import { useStore } from './state/store';
import { levelById, parseC } from './levels';

// Opus 9: hover / tap on a bottle lights its binder and the places it binds
installHalo();

// the dev server only: the store and the curriculum parser, for scripted screenshots (never in a build)
if (import.meta.env.DEV) Object.assign(window as unknown as Record<string, unknown>, { __store: useStore, __parse: parseC, __level: levelById });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
