import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './styles.css';
import { installHalo } from './ui/qHalo';

// Opus 9: hover / tap on a bottle lights its binder and the places it binds
installHalo();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
