import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../packages/customer-design-system/styles.css';
import 'swiper/css';
import './admin.css';
import App from './App';

document.documentElement.dataset.attaieUi = 'architectural';
document.documentElement.dataset.attaieDashboard = 'true';

if (
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get('annotate') === '1'
) {
  void import('../../apps/staff/src/devAnnotate').then((m) => m.mountDevAnnotator());
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
