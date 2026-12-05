import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ProjectForm from '../../admin-panel/src/pages/ProjectForm';
import '../../packages/customer-design-system/styles.css';
import '../../admin-panel/src/admin.css';

const language = new URLSearchParams(location.search).get('lang') || 'en';
localStorage.setItem('lang', language);
document.documentElement.lang = language;
document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
document.documentElement.dataset.attaieUi = 'architectural';
createRoot(document.getElementById('root')!).render(<main className="admin-shell"><BrowserRouter><Routes>
  <Route path="/projects/new" element={<ProjectForm />} />
  <Route path="/projects/:id/edit" element={<ProjectForm />} />
</Routes></BrowserRouter></main>);
