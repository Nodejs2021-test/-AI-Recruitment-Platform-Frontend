import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/globals.css';
import App from './App.js';

// Older versions stored a colour theme choice.
localStorage.removeItem('theme_mode');

// After a release, a tab opened earlier may ask for a page file that no longer exists: load the new version.
const RELOADED_AT = 'reloaded_for_update_at';
window.addEventListener('vite:preloadError', (event) => {
  if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < 60_000) return;
  sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
