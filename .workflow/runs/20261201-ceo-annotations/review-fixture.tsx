// Local QA harness only. No credentials, real records or network requests.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CustomerReviewWorkspace } from '../../../apps/staff/src/components/CustomerReviewWorkspace';
import { customerReviewApi } from '../../../apps/staff/src/api';
import '../../../shared/alabaster-dashboard.css';
import '../../../apps/staff/src/styles.css';
import '../../../apps/staff/src/callcenter-theme.css';
import '../../../packages/customer-design-system/styles.css';
import '../../../apps/staff/src/architectural.css';

let fail = false;
let lastDecision = '';
const listing = { id: 'fictional-listing', version: 1, status: 'pending_review', titleEn: 'Fictional apartment listing', titleDa: 'اعلان آزمایشی آپارتمان', descriptionEn: 'Fictional listing for local UI checks.', cityEn: 'Kabul', price: '100', currency: 'USD', photoIds: ['fictional-photo'] };
const agency = { id: 'fictional-company', version: 1, status: 'pending_review', businessName: 'Fictional Company', businessAddress: 'Fictional address', representativeName: 'Fictional representative', businessDetails: 'Local UI checks only.', tazkiraId: 'fictional-document' };
customerReviewApi.queue = async (kind, offset = 0) => {
  if (fail) throw new Error('Local fixture: request failed. Try again.');
  return { items: offset ? [] : [kind === 'listing' ? listing : agency], nextOffset: offset ? null : 25 };
};
customerReviewApi.decide = async (_kind, item, decision, note) => {
  if (fail) throw new Error('Local fixture: decision failed. Try again.');
  lastDecision = `${decision}: ${note}`;
  return { ...item, status: decision };
};
customerReviewApi.evidence = async () => { if (fail) throw new Error('Local fixture: evidence failed.'); };

function Fixture() {
  const [language, setLanguage] = useState('en');
  const [status, setStatus] = useState('');
  return <main style={{ maxWidth: 1120, margin: 'auto', padding: 20 }}>
    <h1>Local review interaction checks</h1>
    <p>Fictional data. All API methods are replaced locally.</p>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBlock: 20 }}>
      <button className="button secondary" onClick={() => { const value = language === 'en' ? 'fa' : 'en'; setLanguage(value); document.documentElement.dir = value === 'fa' ? 'rtl' : 'ltr'; document.documentElement.lang = value; }}>Change language</button>
      <button className="button secondary" onClick={() => { fail = !fail; setStatus(fail ? 'Requests will fail' : 'Requests will succeed'); }}>Toggle failure</button>
      <button className="button secondary" onClick={() => setStatus(lastDecision || 'No decision sent')}>Check last decision</button>
    </div>
    <output>{status}</output>
    <CustomerReviewWorkspace language={language} preview={false} />
  </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
