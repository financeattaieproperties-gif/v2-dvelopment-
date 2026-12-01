import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../packages/customer-design-system/styles.css';
import 'swiper/css';
import './admin.css';
import App from './App';

document.documentElement.dataset.attaieUi = 'architectural';
document.documentElement.dataset.attaieDashboard = 'true';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
