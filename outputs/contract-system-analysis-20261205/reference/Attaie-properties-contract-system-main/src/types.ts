/**
 * Attaie Properties - Pre-Sale Apartment Contract Management System
 * Core Data Models and Types based on Specification v1.0
 */

export type UserRole = 'admin' | 'finance' | 'user';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  titleFa: string;
  titleEn: string;
  avatarUrl?: string;
  permissions: string[];
}

export type ContractStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'rejected'
  | 'approved'
  | 'signed'
  | 'active'
  | 'completed'
  | 'cancelled'
  | 'archived';

export type PaymentMethod = 'cash' | 'bank_transfer' | 'cheque' | 'other';

export type Currency = 'USD' | 'AFN' | 'EUR';

export interface Party {
  id: string;
  fullName: string;
  nationalId: string; // Tazkira
  fatherName: string;
  lineageName: string; // Grandfather / Family Clan / تخلص یا جد
  birthDate: string;
  permanentResidence: string;
  currentResidence: string;
  phone?: string; // Buyer phone only (sellers do not have phone per requirement)
  photoUrl?: string; // 3x4 cm formal portrait photo
  sharePercentage?: number; // Deprecated per requirement
}

export interface Project {
  id: string;
  name: string;
  code: string;
  address: string;
  description?: string;
  logoUrl?: string;
  sellers?: Party[]; // Sellers / Land owners of this project
  constructionResponsible?: Party; // Construction supervisor
}

export interface Property {
  id: string;
  projectId: string;
  serialNumber: string; // Unique serial number for each apartment (e.g. SN-TT3-101)
  apartmentNumber: string;
  rooms: string;
  address: string;
  areaSqm: number;
  floor: string;
  direction: string; // جهت / سمت (e.g. سرک، قبله، شمال)
  eastBoundary: string;
  westBoundary: string;
  northBoundary: string;
  southBoundary: string;
  pricePerSqm?: number; // Base price per sqm ($ USD)
  totalPrice?: number; // areaSqm * pricePerSqm
  sellers?: Party[]; // Sellers associated with this apartment (inherits from project or custom)
  constructionResponsible?: Party;
  status: 'available' | 'reserved' | 'contracted' | 'sold';
}

export interface Installment {
  id: string;
  contractId: string;
  installmentNumber: number;
  description: string;
  percentage: number;
  dueDate: string | null;
  scheduledAmount: number;
  paidAmount: number;
  status: 'pending' | 'partially_paid' | 'paid' | 'overdue';
}

export interface Payment {
  id: string;
  contractId: string;
  installmentId?: string;
  receiptNumber: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  notes?: string;
  recordedBy: string;
  createdAt: string;
}

export interface ContractDocument {
  id: string;
  contractId: string;
  name: string;
  category: 'seller_id' | 'buyer_id' | 'property_deed' | 'signed_contract' | 'payment_receipt' | 'photo';
  fileSize: string;
  uploadDate: string;
  url?: string;
}

export interface AuditLog {
  id: string;
  contractId?: string;
  action: string;
  user: string;
  role: UserRole;
  timestamp: string;
  details: string;
  ip?: string;
}

export interface Contract {
  id: string;
  contractNumber: string; // AP-2026-000031
  serialNumber: string; // AP-TT3-302
  contractDate: string; // Gregorian ISO YYYY-MM-DD
  jalaliDate?: string; // Solar Hijri Afghan date
  project: Project;
  property: Property;
  propertyDescription: string;
  sellers: Party[];
  constructionResponsible: Party;
  buyer: Party;
  buyers?: Party[]; // Support for multiple buyers (one or more buyers)
  buyerPhotoUrl?: string; // 3x4 cm ID photo URL or base64 data for the primary buyer
  areaSqm: number;
  pricePerSqm: number;
  totalPrice: number;
  currency: Currency;
  salesAgentName?: string;
  installments: Installment[];
  payments: Payment[];
  status: ContractStatus;
  rejectionReason?: string;
  clauses: string[];
  clausesNote: string;
  realtorName: string;
  realtorPhone: string;
  realtorOffice: string;
  createdBy: string;
  createdById?: string;
  assignedTo?: string;
  assignedToId?: string;
  approvedBy?: string;
  approvedAt?: string;
  lockedAt?: string;
  lockedBy?: string;
  templateVersion: string;
  documents: ContractDocument[];
  createdAt: string;
  updatedAt: string;
}
