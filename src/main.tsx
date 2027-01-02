import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import './components/effets.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
);

// PWA installable : enregistrement du service worker (production seulement).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
      /* hors ligne indisponible : l'app reste utilisable en ligne */
    });
  });
}
