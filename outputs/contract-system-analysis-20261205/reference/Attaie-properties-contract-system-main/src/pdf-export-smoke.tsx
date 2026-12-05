import React from 'react';
import { createRoot } from 'react-dom/client';
import { ContractPrintView } from './components/ContractPrintView';
import { Contract } from './types';
import './index.css';

const party = {
  id: 'party-1',
  fullName: 'Sample Person',
  nationalId: '123456789',
  fatherName: 'Sample Father',
  lineageName: 'Sample Lineage',
  birthDate: '1980-01-01',
  permanentResidence: 'Kabul',
  currentResidence: 'Kabul',
};

const contract: Contract = {
  id: 'pdf-export-smoke-test',
  contractNumber: 'AP-2026-TEST001',
  serialNumber: 'AP-TEST-001',
  contractDate: '2026-01-01',
  project: { id: 'project-1', name: 'PDF Test Project', code: 'TEST', address: 'Kabul' },
  property: {
    id: 'property-1',
    projectId: 'project-1',
    serialNumber: 'AP-TEST-001',
    apartmentNumber: '101',
    rooms: '3',
    address: 'Kabul',
    areaSqm: 100,
    floor: '1',
    direction: 'South',
    eastBoundary: 'Road',
    westBoundary: 'Unit 102',
    northBoundary: 'Garden',
    southBoundary: 'Street',
    status: 'contracted',
  },
  propertyDescription: 'Representative property details for contract PDF export.',
  sellers: [{ ...party, id: 'seller-1' }],
  constructionResponsible: { ...party, id: 'construction-1' },
  buyer: { ...party, id: 'buyer-1' },
  buyers: [{ ...party, id: 'buyer-1' }],
  areaSqm: 100,
  pricePerSqm: 1000,
  totalPrice: 100000,
  currency: 'USD',
  installments: [],
  payments: [],
  status: 'active',
  clauses: ['Representative clause for export validation.'],
  clausesNote: '',
  realtorName: 'Agent',
  realtorPhone: '0700000000',
  realtorOffice: 'Kabul Office',
  createdBy: 'Smoke Test',
  templateVersion: '1',
  documents: [],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

createRoot(document.getElementById('root')!).render(
  <ContractPrintView
    contract={contract}
    onBack={() => undefined}
    lang="en"
    onUpdateContract={() => undefined}
  />
);
