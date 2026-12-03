-- V2 application schema. Verify the separate database before import. NEW EMPTY database only.

-- SOURCE 001-core.sql
-- V2 ONLY: select a NEW EMPTY testing database in phpMyAdmin before import.
-- Core owns identity, permissions and shared tasks. Import once; no password storage.
SET NAMES utf8mb4;
CREATE TABLE core_modules (
 code VARCHAR(60) PRIMARY KEY, name VARCHAR(120) NOT NULL, installed_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_module_versions (
 module_code VARCHAR(60) NOT NULL, version INT UNSIGNED NOT NULL, applied_at DATETIME NOT NULL,
 PRIMARY KEY(module_code,version), FOREIGN KEY(module_code) REFERENCES core_modules(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_departments (
 code VARCHAR(60) PRIMARY KEY, name VARCHAR(120) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_roles (
 code VARCHAR(60) PRIMARY KEY, department_code VARCHAR(60) NOT NULL, name VARCHAR(120) NOT NULL,
 FOREIGN KEY(department_code) REFERENCES core_departments(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_permissions (
 code VARCHAR(100) PRIMARY KEY, module_code VARCHAR(60) NOT NULL, description VARCHAR(255) NOT NULL,
 FOREIGN KEY(module_code) REFERENCES core_modules(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_role_permissions (
 role_code VARCHAR(60) NOT NULL, permission_code VARCHAR(100) NOT NULL,
 PRIMARY KEY(role_code,permission_code), FOREIGN KEY(role_code) REFERENCES core_roles(code),
 FOREIGN KEY(permission_code) REFERENCES core_permissions(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_branches (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, code VARCHAR(40) NOT NULL UNIQUE, name VARCHAR(160) NOT NULL,
 address VARCHAR(255) NOT NULL DEFAULT '', phone VARCHAR(40) NOT NULL DEFAULT '', email VARCHAR(254) NOT NULL DEFAULT '',
 active TINYINT NOT NULL DEFAULT 1, version INT NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_users (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 firebase_uid VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
 name VARCHAR(120) NOT NULL, username VARCHAR(254) NOT NULL UNIQUE,
 role VARCHAR(60) NOT NULL, branch_id INT UNSIGNED NULL, photo_url MEDIUMTEXT NULL, active TINYINT NOT NULL DEFAULT 1,
 auth_version INT NOT NULL DEFAULT 1, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(role) REFERENCES core_roles(code), FOREIGN KEY(branch_id) REFERENCES core_branches(id), INDEX(role,active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_branch_managers (
 branch_id INT UNSIGNED PRIMARY KEY, manager_user_id INT UNSIGNED NOT NULL UNIQUE,
 assigned_by INT UNSIGNED NOT NULL, assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(branch_id) REFERENCES core_branches(id), FOREIGN KEY(manager_user_id) REFERENCES core_users(id),
 FOREIGN KEY(assigned_by) REFERENCES core_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_login_limits (
 bucket CHAR(64) PRIMARY KEY, attempts INT NOT NULL, window_start DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_management_tasks (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, branch_id INT UNSIGNED NOT NULL, title VARCHAR(200) NOT NULL, instructions TEXT NOT NULL,
 priority ENUM('low','normal','high','urgent') NOT NULL, assignee_id INT UNSIGNED NOT NULL, assigned_by INT UNSIGNED NOT NULL,
 deadline_at DATETIME NOT NULL, status ENUM('todo','in_progress','completed','cancelled') NOT NULL DEFAULT 'todo',
 completed_at DATETIME NULL, version INT NOT NULL DEFAULT 1,
 FOREIGN KEY(branch_id) REFERENCES core_branches(id), FOREIGN KEY(assignee_id) REFERENCES core_users(id), FOREIGN KEY(assigned_by) REFERENCES core_users(id),
 INDEX(branch_id,status,deadline_at,id), INDEX(assignee_id,status,deadline_at,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_audit_events (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, actor_id INT UNSIGNED NOT NULL, action VARCHAR(80) NOT NULL,
 target_id INT UNSIGNED NOT NULL, details TEXT NOT NULL, created_at DATETIME NOT NULL,
 FOREIGN KEY(actor_id) REFERENCES core_users(id), INDEX(actor_id,created_at), INDEX(action,target_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE core_idempotency_keys (
 actor_id INT UNSIGNED NOT NULL, request_key VARCHAR(80) NOT NULL, body_hash CHAR(64) NOT NULL, result_json MEDIUMTEXT NULL,
 created_at DATETIME NOT NULL, PRIMARY KEY(actor_id,request_key), FOREIGN KEY(actor_id) REFERENCES core_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO core_modules VALUES ('core','Shared application core',UTC_TIMESTAMP());
INSERT INTO core_module_versions VALUES ('core',3,UTC_TIMESTAMP());
INSERT INTO core_departments VALUES
 ('management','Management'),
 ('callcenter','Call Center'),('sales','Sales Department'),
 ('production','Marketing and Production'),('finance','Finance'),
 ('engineering','Engineering and Graphic Department');
INSERT INTO core_roles VALUES
 ('ceo','management','CEO'),('manager','management','Manager'),
 ('callcenter','callcenter','Call Center Agent'),('sales_leader','sales','Sales Team Leader'),('sales','sales','Sales Agent'),
 ('marketing_manager','production','Marketing Manager'),
 ('editor','production','Editor'),('videographer','production','Videographer'),
 ('finance_manager','finance','Finance Manager'),
 ('architect','engineering','Architect'),('graphic_designer','engineering','Graphic Designer'),('visual_designer_3d','engineering','3D Visual Designer');
INSERT INTO core_permissions VALUES
 ('core.tasks.read_own','core','Read and complete assigned management tasks'),
 ('core.tasks.assign','core','Assign management tasks'),
 ('core.staff.manage','core','Provision and deactivate operational staff'),
 ('core.departments.manage','core','Create and manage internal departments and staff roles'),
 ('core.submissions.read','core','Read website publishing submission status');
INSERT INTO core_role_permissions SELECT code,'core.tasks.read_own' FROM core_roles;
INSERT INTO core_role_permissions VALUES
 ('manager','core.tasks.assign'),('ceo','core.tasks.assign'),
 ('sales_leader','core.tasks.assign'),('marketing_manager','core.tasks.assign'),('finance_manager','core.tasks.assign'),
 ('ceo','core.staff.manage'),
 ('ceo','core.departments.manage'),
 ('ceo','core.submissions.read'),('editor','core.submissions.read');
INSERT IGNORE INTO core_branches(id,code,name,active) VALUES (1,'HQ','Main Branch (Kabul)',1);


-- SOURCE 010-callcenter.sql
-- V2 ONLY. Import ONCE after 001-core.sql. This module adds tables and registry rows only.
SET NAMES utf8mb4;
CREATE TABLE cc_serial_counters (
 agent_id INT UNSIGNED PRIMARY KEY, next_number INT UNSIGNED NOT NULL, FOREIGN KEY(agent_id) REFERENCES core_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE cc_customers (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, branch_id INT UNSIGNED NOT NULL, name VARCHAR(160) NOT NULL, phone VARCHAR(20) NOT NULL,
 created_at DATETIME NOT NULL, FOREIGN KEY(branch_id) REFERENCES core_branches(id), INDEX(branch_id,name), INDEX(branch_id,phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE cc_leads (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, branch_id INT UNSIGNED NOT NULL, serial VARCHAR(80) NOT NULL UNIQUE,
 customer_id INT UNSIGNED NULL, customer_name VARCHAR(160) NOT NULL DEFAULT '', phone VARCHAR(20) NOT NULL,
 requirements TEXT NOT NULL, origin_agent_id INT UNSIGNED NOT NULL, assignee_id INT UNSIGNED NOT NULL,
 status ENUM('draft','active','closed','lost') NOT NULL DEFAULT 'draft', call_at DATETIME NOT NULL,
 source ENUM('manual','provider') NOT NULL, provider_call_id VARCHAR(180) NULL UNIQUE,
 version INT NOT NULL DEFAULT 1, current_task_id INT UNSIGNED NULL,
 FOREIGN KEY(branch_id) REFERENCES core_branches(id), FOREIGN KEY(customer_id) REFERENCES cc_customers(id), FOREIGN KEY(origin_agent_id) REFERENCES core_users(id),
 FOREIGN KEY(assignee_id) REFERENCES core_users(id), INDEX(branch_id,status,id), INDEX(origin_agent_id,status,id), INDEX(assignee_id,status,id), INDEX(customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- current_task_id is maintained transactionally by the service, avoiding a cyclic table dependency.
CREATE TABLE cc_followup_tasks (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, lead_id INT UNSIGNED NOT NULL, assignee_id INT UNSIGNED NOT NULL,
 scheduled_at DATETIME NOT NULL, deadline_at DATETIME NOT NULL, completed_at DATETIME NULL, late_seconds INT UNSIGNED NOT NULL DEFAULT 0,
 notes TEXT NOT NULL, outcome VARCHAR(20) NULL, version INT NOT NULL DEFAULT 1,
 FOREIGN KEY(lead_id) REFERENCES cc_leads(id), FOREIGN KEY(assignee_id) REFERENCES core_users(id),
 INDEX(assignee_id,completed_at,scheduled_at,id), INDEX(assignee_id,completed_at,deadline_at,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE cc_lead_activities (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, lead_id INT UNSIGNED NOT NULL, actor_id INT UNSIGNED NOT NULL,
 type VARCHAR(40) NOT NULL, notes TEXT NOT NULL, created_at DATETIME NOT NULL,
 FOREIGN KEY(lead_id) REFERENCES cc_leads(id), FOREIGN KEY(actor_id) REFERENCES core_users(id), INDEX(lead_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE cc_deal_closures (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, lead_id INT UNSIGNED NOT NULL UNIQUE, sales_agent_id INT UNSIGNED NOT NULL,
 amount DECIMAL(14,2) NOT NULL, currency CHAR(3) NOT NULL, closed_at DATETIME NOT NULL,
 FOREIGN KEY(lead_id) REFERENCES cc_leads(id), FOREIGN KEY(sales_agent_id) REFERENCES core_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE cc_calls (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, lead_id INT UNSIGNED NOT NULL UNIQUE,
 agent_id INT UNSIGNED NOT NULL, customer_phone VARCHAR(20) NOT NULL, call_at DATETIME NOT NULL,
 source ENUM('manual','provider') NOT NULL, provider_call_id VARCHAR(180) NULL UNIQUE, created_at DATETIME NOT NULL,
 FOREIGN KEY(lead_id) REFERENCES cc_leads(id), FOREIGN KEY(agent_id) REFERENCES core_users(id), INDEX(agent_id,call_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Reserved inbox for future verified provider integration; no public ingestion route is enabled.
CREATE TABLE cc_provider_events (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, provider VARCHAR(60) NOT NULL, external_event_id VARCHAR(180) NOT NULL,
 received_at DATETIME NOT NULL, processed_at DATETIME NULL, status ENUM('pending','processed','failed') NOT NULL DEFAULT 'pending',
 payload MEDIUMTEXT NOT NULL, UNIQUE(provider,external_event_id), INDEX(status,received_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO core_modules VALUES ('callcenter','Call Center',UTC_TIMESTAMP());
INSERT INTO core_module_versions VALUES ('callcenter',1,UTC_TIMESTAMP());
INSERT INTO core_permissions VALUES
 ('callcenter.access','callcenter','Access scoped call-center workspace'),
 ('callcenter.manage','callcenter','Read call-center records for management');
INSERT INTO core_role_permissions VALUES
 ('callcenter','callcenter.access'),('sales','callcenter.access'),('sales_leader','callcenter.access'),
 ('manager','callcenter.access'),('manager','callcenter.manage'),
 ('ceo','callcenter.access'),('ceo','callcenter.manage');


-- SOURCE 020-inventory.sql
-- V2 ONLY. Import ONCE after 010-callcenter.sql in the Internal Office CRM Database.
-- Phase 2: Manager Pre-Sale Project & Apartment Inventory (text/numeric only, no website image dependencies).
SET NAMES utf8mb4;

CREATE TABLE inv_projects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  branch_id INT UNSIGNED NOT NULL,
  code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  location VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  floors INT UNSIGNED NOT NULL DEFAULT 1,
  assigned_team_leader_id INT UNSIGNED NULL,
  created_by INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  version INT NOT NULL DEFAULT 1,
  FOREIGN KEY (assigned_team_leader_id) REFERENCES core_users(id),
  FOREIGN KEY (created_by) REFERENCES core_users(id),
  FOREIGN KEY (branch_id) REFERENCES core_branches(id),
  INDEX (branch_id, id),
  INDEX (code),
  INDEX (assigned_team_leader_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE inv_project_sellers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  name VARCHAR(160) NOT NULL,
  father_name VARCHAR(160) NOT NULL DEFAULT '',
  grandfather_name VARCHAR(160) NOT NULL DEFAULT '',
  tazkira_number VARCHAR(80) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  address VARCHAR(255) NOT NULL DEFAULT '',
  share_percentage DECIMAL(5,2) NOT NULL DEFAULT 100.00,
  FOREIGN KEY (project_id) REFERENCES inv_projects(id),
  INDEX (project_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE inv_construction_companies (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL UNIQUE,
  company_name VARCHAR(180) NOT NULL,
  license_number VARCHAR(80) NOT NULL DEFAULT '',
  representative_name VARCHAR(160) NOT NULL,
  representative_father_name VARCHAR(160) NOT NULL DEFAULT '',
  representative_tazkira VARCHAR(80) NOT NULL DEFAULT '',
  phone VARCHAR(40) NOT NULL DEFAULT '',
  address VARCHAR(255) NOT NULL DEFAULT '',
  FOREIGN KEY (project_id) REFERENCES inv_projects(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE inv_apartments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  unit_number VARCHAR(40) NOT NULL,
  serial_number VARCHAR(80) NOT NULL UNIQUE,
  floor INT NOT NULL,
  rooms INT UNSIGNED NOT NULL DEFAULT 3,
  area_sqm DECIMAL(10,2) NOT NULL,
  direction VARCHAR(80) NOT NULL,
  boundary_north VARCHAR(180) NOT NULL,
  boundary_south VARCHAR(180) NOT NULL,
  boundary_east VARCHAR(180) NOT NULL,
  boundary_west VARCHAR(180) NOT NULL,
  price_per_sqm DECIMAL(14,2) NOT NULL,
  total_price DECIMAL(14,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  status ENUM('available','reserved','deal_closed','sold') NOT NULL DEFAULT 'available',
  version INT NOT NULL DEFAULT 1,
  UNIQUE KEY uq_project_unit (project_id, unit_number),
  FOREIGN KEY (project_id) REFERENCES inv_projects(id),
  INDEX (project_id, status, floor)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE inv_project_sales_agents (
  project_id INT UNSIGNED NOT NULL,
  sales_agent_id INT UNSIGNED NOT NULL,
  assigned_by INT UNSIGNED NOT NULL,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (project_id, sales_agent_id),
  FOREIGN KEY (project_id) REFERENCES inv_projects(id),
  FOREIGN KEY (sales_agent_id) REFERENCES core_users(id),
  FOREIGN KEY (assigned_by) REFERENCES core_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO core_modules VALUES ('inventory','Pre-Sale Project and Apartment Inventory',UTC_TIMESTAMP());
INSERT INTO core_module_versions VALUES ('inventory',1,UTC_TIMESTAMP());
INSERT INTO core_permissions VALUES
  ('inventory.read','inventory','Read pre-sale project and apartment inventory'),
  ('inventory.manage','inventory','Create and update pre-sale projects, sellers, and apartments');
INSERT INTO core_role_permissions VALUES
  ('manager','inventory.read'),
  ('ceo','inventory.read'),('ceo','inventory.manage'),
  ('sales_leader','inventory.read'),('sales','inventory.read'),('callcenter','inventory.read'),
  ('finance_manager','inventory.read'),
  ('architect','inventory.read'),('graphic_designer','inventory.read'),('visual_designer_3d','inventory.read');


-- SOURCE 030-sales-crm.sql
-- V2 ONLY. Import ONCE after 020-inventory.sql in the Internal Office CRM Database.
-- Phase 3: Master Customer Deduplication, Review Requests, Sales Leads, Stage History & Deal Closures.
SET NAMES utf8mb4;

CREATE TABLE crm_customer_owners (
  customer_id INT UNSIGNED PRIMARY KEY,
  serial VARCHAR(80) NOT NULL UNIQUE,
  owner_agent_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES cc_customers(id),
  FOREIGN KEY (owner_agent_id) REFERENCES core_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE crm_customer_shared_access (
  customer_id INT UNSIGNED NOT NULL,
  agent_id INT UNSIGNED NOT NULL,
  granted_by INT UNSIGNED NOT NULL,
  reason VARCHAR(120) NOT NULL DEFAULT 'referral',
  granted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (customer_id, agent_id),
  FOREIGN KEY (customer_id) REFERENCES cc_customers(id),
  FOREIGN KEY (agent_id) REFERENCES core_users(id),
  FOREIGN KEY (granted_by) REFERENCES core_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE crm_customer_review_requests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NOT NULL,
  phone VARCHAR(20) NOT NULL,
  requesting_agent_id INT UNSIGNED NOT NULL,
  submitted_name VARCHAR(160) NOT NULL,
  submitted_requirements TEXT NOT NULL,
  status ENUM('pending_review','approved_shared','rejected') NOT NULL DEFAULT 'pending_review',
  reviewed_by INT UNSIGNED NULL,
  manager_note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  version INT NOT NULL DEFAULT 1,
  FOREIGN KEY (customer_id) REFERENCES cc_customers(id),
  FOREIGN KEY (requesting_agent_id) REFERENCES core_users(id),
  FOREIGN KEY (reviewed_by) REFERENCES core_users(id),
  INDEX (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE crm_lead_referrals (
  lead_id INT UNSIGNED NOT NULL,
  shared_agent_id INT UNSIGNED NOT NULL,
  referred_by_id INT UNSIGNED NOT NULL,
  project_id INT UNSIGNED NULL,
  apartment_id INT UNSIGNED NULL,
  referred_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (lead_id, shared_agent_id),
  FOREIGN KEY (lead_id) REFERENCES cc_leads(id),
  FOREIGN KEY (shared_agent_id) REFERENCES core_users(id),
  FOREIGN KEY (referred_by_id) REFERENCES core_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE crm_deal_handoffs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lead_id INT UNSIGNED NOT NULL UNIQUE,
  deal_serial VARCHAR(100) NOT NULL UNIQUE,
  sales_agent_id INT UNSIGNED NOT NULL,
  project_id INT UNSIGNED NOT NULL,
  apartment_id INT UNSIGNED NOT NULL,
  agreed_amount DECIMAL(14,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  buyer_photo_url VARCHAR(500) NOT NULL,
  tazkira_photo_url VARCHAR(500) NOT NULL,
  hr_status ENUM('pending_contract','contract_issued') NOT NULL DEFAULT 'pending_contract',
  closed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES cc_leads(id),
  FOREIGN KEY (sales_agent_id) REFERENCES core_users(id),
  FOREIGN KEY (project_id) REFERENCES inv_projects(id),
  FOREIGN KEY (apartment_id) REFERENCES inv_apartments(id),
  INDEX (hr_status, closed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO core_modules VALUES ('sales_crm','Sales Pipeline and Customer Deduplication',UTC_TIMESTAMP());
INSERT INTO core_module_versions VALUES ('sales_crm',1,UTC_TIMESTAMP());
INSERT INTO core_permissions VALUES
  ('sales.access','sales_crm','Access Sales CRM leads, follow-ups, visits, and deals'),
  ('sales.team_manage','sales_crm','Supervise assigned Sales Agents as Sales Team Leader'),
  ('customers.review_duplicates','sales_crm','Review and resolve duplicate customer access requests');
INSERT INTO core_role_permissions VALUES
  ('sales','sales.access'),('sales_leader','sales.access'),('sales_leader','sales.team_manage'),
  ('manager','sales.access'),('manager','sales.team_manage'),('manager','customers.review_duplicates'),
  ('ceo','sales.access'),('ceo','sales.team_manage'),('ceo','customers.review_duplicates');


-- SOURCE 040-hr-finance.sql
-- V2 ONLY. Import ONCE after 030-sales-crm.sql in the Internal Office CRM Database.
-- Phase 4: HR Contracts, Buyers, Installment Schedules & Finance Deposits.
SET NAMES utf8mb4;

CREATE TABLE hr_contracts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  contract_serial VARCHAR(100) NOT NULL UNIQUE,
  deal_handoff_id INT UNSIGNED NULL,
  project_id INT UNSIGNED NOT NULL,
  apartment_id INT UNSIGNED NOT NULL,
  sellers_snapshot_json MEDIUMTEXT NOT NULL,
  construction_snapshot_json MEDIUMTEXT NOT NULL,
  apartment_snapshot_json MEDIUMTEXT NOT NULL,
  price_per_sqm DECIMAL(14,2) NOT NULL,
  total_price DECIMAL(14,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  sales_agent_name VARCHAR(160) NOT NULL DEFAULT '',
  gregorian_date DATE NOT NULL,
  jalali_date VARCHAR(40) NOT NULL,
  clauses_json MEDIUMTEXT NOT NULL,
  notes TEXT NOT NULL,
  status ENUM('draft','issued','amended','cancelled') NOT NULL DEFAULT 'issued',
  amendment_version INT UNSIGNED NOT NULL DEFAULT 1,
  issued_by INT UNSIGNED NOT NULL,
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  version INT NOT NULL DEFAULT 1,
  FOREIGN KEY (deal_handoff_id) REFERENCES crm_deal_handoffs(id),
  FOREIGN KEY (project_id) REFERENCES inv_projects(id),
  FOREIGN KEY (apartment_id) REFERENCES inv_apartments(id),
  FOREIGN KEY (issued_by) REFERENCES core_users(id),
  INDEX (project_id, apartment_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE hr_contract_buyers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  contract_id INT UNSIGNED NOT NULL,
  name VARCHAR(160) NOT NULL,
  father_name VARCHAR(160) NOT NULL,
  grandfather_name VARCHAR(160) NOT NULL DEFAULT '',
  tazkira_number VARCHAR(80) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  address VARCHAR(255) NOT NULL,
  photo_3x4_url VARCHAR(500) NOT NULL,
  tazkira_photo_url VARCHAR(500) NULL,
  FOREIGN KEY (contract_id) REFERENCES hr_contracts(id),
  INDEX (contract_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE hr_contract_installments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  contract_id INT UNSIGNED NOT NULL,
  installment_number INT UNSIGNED NOT NULL,
  description VARCHAR(180) NOT NULL,
  percentage DECIMAL(5,2) NOT NULL,
  due_date DATE NULL,
  scheduled_amount DECIMAL(14,2) NOT NULL,
  paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  status ENUM('pending','partially_paid','paid','overdue') NOT NULL DEFAULT 'pending',
  UNIQUE KEY uq_contract_inst (contract_id, installment_number),
  FOREIGN KEY (contract_id) REFERENCES hr_contracts(id),
  INDEX (contract_id, status, due_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE fin_deposits (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  contract_id INT UNSIGNED NOT NULL,
  installment_id INT UNSIGNED NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  payment_method ENUM('Cash','Bank Transfer','Cheque') NOT NULL DEFAULT 'Cash',
  receipt_number VARCHAR(80) NOT NULL,
  notes TEXT NOT NULL,
  status ENUM('draft','posted','returned','reversed') NOT NULL DEFAULT 'draft',
  reversal_reason TEXT NULL,
  entered_by INT UNSIGNED NOT NULL,
  approved_by INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  posted_at DATETIME NULL,
  version INT NOT NULL DEFAULT 1,
  FOREIGN KEY (contract_id) REFERENCES hr_contracts(id),
  FOREIGN KEY (installment_id) REFERENCES hr_contract_installments(id),
  FOREIGN KEY (entered_by) REFERENCES core_users(id),
  FOREIGN KEY (approved_by) REFERENCES core_users(id),
  INDEX (contract_id, status),
  INDEX (installment_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO core_modules VALUES ('hr_finance','HR Contracts and Finance Installment Ledger',UTC_TIMESTAMP());
INSERT INTO core_module_versions VALUES ('hr_finance',1,UTC_TIMESTAMP());
INSERT INTO core_permissions VALUES
  ('hr.contracts.manage','hr_finance','Create, issue, print, and amend bilingual apartment sale contracts'),
  ('finance.read','hr_finance','Read contract installment schedules and deposit ledgers'),
  ('finance.deposit.draft','hr_finance','Prepare draft customer installment deposits'),
  ('finance.deposit.approve','hr_finance','Approve, post, return, and reverse customer deposits');
INSERT INTO core_role_permissions VALUES
  ('manager','hr.contracts.manage'),
  ('finance_manager','finance.read'),('finance_manager','finance.deposit.draft'),('finance_manager','finance.deposit.approve'),
  ('ceo','finance.read');


-- SOURCE 050-marketing-production.sql
-- V2 ONLY. Import ONCE after 040-hr-finance.sql in the Internal Office CRM Database.
-- Phase 5: Marketing and Production Workflow (Internal CRM side).
SET NAMES utf8mb4;

CREATE TABLE mkt_production_entries (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  branch_id INT UNSIGNED NOT NULL,
  customer_name VARCHAR(160) NOT NULL,
  address VARCHAR(255) NOT NULL,
  property_type ENUM('Villa','Block','Building','Apartment') NOT NULL,
  submitted_by_id INT UNSIGNED NOT NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  filming_date DATE NULL,
  videographer_id INT UNSIGNED NULL,
  filming_completed_at DATETIME NULL,
  editing_deadline_at DATE NULL,
  editor_id INT UNSIGNED NULL,
  content_type VARCHAR(120) NULL,
  serial_number VARCHAR(80) NULL UNIQUE,
  property_info_note TEXT NULL,
  photos_json MEDIUMTEXT NULL,
  platform ENUM('Facebook','YouTube','Instagram') NULL,
  stage ENUM('submitted','filming_scheduled','filming_completed','editing_scheduled','ready_for_post','posted') NOT NULL DEFAULT 'submitted',
  submission_post_id INT UNSIGNED NULL,
  version INT NOT NULL DEFAULT 1,
  FOREIGN KEY (submitted_by_id) REFERENCES core_users(id),
  FOREIGN KEY (branch_id) REFERENCES core_branches(id),
  FOREIGN KEY (videographer_id) REFERENCES core_users(id),
  FOREIGN KEY (editor_id) REFERENCES core_users(id),
  INDEX (branch_id, stage, submitted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO core_modules VALUES ('marketing','Marketing and Media Production Workflow',UTC_TIMESTAMP());
INSERT INTO core_module_versions VALUES ('marketing',1,UTC_TIMESTAMP());
INSERT INTO core_permissions VALUES
  ('marketing.submit_property','marketing','Submit property entries for Marketing filming and production'),
  ('marketing.schedule_filming','marketing','Schedule filming dates and assign Videographers'),
  ('marketing.complete_filming','marketing','Mark property filming completed'),
  ('marketing.edit_and_post','marketing','Schedule editing, set content type, and mark Posted with 5 photos');
INSERT INTO core_role_permissions VALUES
  ('sales','marketing.submit_property'),('sales_leader','marketing.submit_property'),('callcenter','marketing.submit_property'),
  ('manager','marketing.submit_property'),('manager','marketing.schedule_filming'),('ceo','marketing.submit_property'),
  ('marketing_manager','marketing.submit_property'),('marketing_manager','marketing.schedule_filming'),('marketing_manager','marketing.complete_filming'),
  ('videographer','marketing.complete_filming'),
  ('editor','marketing.edit_and_post');


-- SOURCE 060-engineering.sql
-- V2 ONLY. Import ONCE after 050-marketing-production.sql in the Internal Office CRM Database.
-- Phase 6: Engineering & Graphic Department Project Tasks, Versioned Deliverables & Manager Review.
SET NAMES utf8mb4;

CREATE TABLE eng_deliverables (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  apartment_id INT UNSIGNED NULL,
  title VARCHAR(200) NOT NULL,
  assigned_role ENUM('architect','graphic_designer','visual_designer_3d') NOT NULL,
  assignee_id INT UNSIGNED NOT NULL,
  assigned_by_id INT UNSIGNED NOT NULL,
  deadline_at DATETIME NOT NULL,
  version INT NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES inv_projects(id),
  FOREIGN KEY (apartment_id) REFERENCES inv_apartments(id),
  FOREIGN KEY (assignee_id) REFERENCES core_users(id),
  FOREIGN KEY (assigned_by_id) REFERENCES core_users(id),
  INDEX (assignee_id, deadline_at),
  INDEX (project_id, assigned_role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE eng_deliverable_versions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  deliverable_id INT UNSIGNED NOT NULL,
  version_number INT UNSIGNED NOT NULL,
  file_url VARCHAR(500) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  format VARCHAR(100) NOT NULL,
  notes TEXT NOT NULL,
  submitted_by_id INT UNSIGNED NOT NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('submitted','approved','revision_requested') NOT NULL DEFAULT 'submitted',
  reviewer_comment TEXT NULL,
  reviewed_by_id INT UNSIGNED NULL,
  reviewed_at DATETIME NULL,
  UNIQUE KEY uq_deliv_version (deliverable_id, version_number),
  FOREIGN KEY (deliverable_id) REFERENCES eng_deliverables(id),
  FOREIGN KEY (submitted_by_id) REFERENCES core_users(id),
  FOREIGN KEY (reviewed_by_id) REFERENCES core_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO core_modules VALUES ('engineering','Engineering and Graphic Deliverables',UTC_TIMESTAMP());
INSERT INTO core_module_versions VALUES ('engineering',1,UTC_TIMESTAMP());
INSERT INTO core_permissions VALUES
  ('engineering.deliverables.submit','engineering','Upload versioned architectural, graphic, and 3D deliverables'),
  ('engineering.deliverables.review','engineering','Review, approve, or request revisions on Engineering deliverables');
INSERT INTO core_role_permissions VALUES
  ('architect','engineering.deliverables.submit'),
  ('graphic_designer','engineering.deliverables.submit'),
  ('visual_designer_3d','engineering.deliverables.submit'),
  ('ceo','engineering.deliverables.review');


-- SOURCE 090-role-migration.sql
-- V2 ONLY: Non-destructive Role & Permission Upgrade Script for Existing V2 Testing Databases.
-- Run this ONLY if upgrading an earlier 001-core.sql installation.
-- Legacy additive registration only. Canonical role conversion is guarded by 110-ceo-manager-branch-model.sql.
SET NAMES utf8mb4;

INSERT IGNORE INTO core_departments (code, name) VALUES
  ('management', 'Management');

INSERT IGNORE INTO core_roles (code, department_code, name) VALUES
  ('ceo', 'management', 'CEO'),
  ('manager', 'management', 'Manager'),
  ('marketing_manager', 'production', 'Marketing Manager'),
  ('videographer', 'production', 'Videographer');

INSERT IGNORE INTO core_permissions (code, module_code, description) VALUES
  ('core.departments.manage', 'core', 'Create and manage internal departments and staff roles'),
  ('core.submissions.read', 'core', 'Read website publishing submission status');

-- Remove internal CRM task/staff authority from Admin (UDR-001: Admin is website-only + Submissions review)
DELETE FROM core_role_permissions
WHERE role_code = 'admin'
  AND permission_code IN ('core.tasks.assign', 'core.staff.manage', 'callcenter.access', 'callcenter.manage');

-- Canonical baseline grants. Script 110 removes every retired-role grant.
INSERT IGNORE INTO core_role_permissions (role_code, permission_code) VALUES
  ('ceo', 'core.tasks.read_own'),
  ('ceo', 'core.tasks.assign'),
  ('ceo', 'core.staff.manage'),
  ('ceo', 'core.departments.manage'),
  ('ceo', 'core.submissions.read'),
  ('editor', 'core.submissions.read'),
  ('manager', 'core.tasks.read_own'),
  ('manager', 'core.tasks.assign'),
  ('marketing_manager', 'core.tasks.read_own'),
  ('marketing_manager', 'core.tasks.assign'),
  ('videographer', 'core.tasks.read_own');


-- SOURCE 095-retire-finance-assistant.sql
-- V2 INTERNAL OFFICE CRM ONLY. Manual upgrade for an existing V2 installation.
-- Back up the separate V2 internal CRM database and verify the selected database
-- in phpMyAdmin before importing. Never run against V1 or the website database.
-- Do not import this upgrade instead of the normal new-install schema.
-- No users, contracts, deposits, or audit records are deleted or reassigned.
SET NAMES utf8mb4;
START TRANSACTION;

-- Disable retired accounts and invalidate existing staff sessions on next request.
-- Existing user IDs remain valid for historical payment/task/audit references.
UPDATE core_users
SET active = 0, auth_version = auth_version + 1
WHERE role = 'finance_assistant' AND active <> 0;

DELETE FROM core_role_permissions WHERE role_code = 'finance_assistant';

-- Keep a role row only when historical users still reference it (foreign key).
-- The app no longer offers this role; never auto-promote these users.
DELETE FROM core_roles
WHERE code = 'finance_assistant'
  AND NOT EXISTS (SELECT 1 FROM core_users WHERE role = 'finance_assistant');

COMMIT;

-- Expected: zero active Assistant accounts and zero Assistant permission grants.
SELECT COUNT(*) AS active_retired_accounts
FROM core_users WHERE role = 'finance_assistant' AND active <> 0;
SELECT COUNT(*) AS retired_permission_grants
FROM core_role_permissions WHERE role_code = 'finance_assistant';


-- SOURCE 100-dashboard-completion.sql
-- V2 internal office database ONLY. Back up first. Apply once after 095.
-- Additive upgrade: retains all existing rows and account mappings.
ALTER TABLE inv_projects ADD total_area_sqm DECIMAL(12,2) NOT NULL DEFAULT 0, ADD commercial_floors_json TEXT NULL, ADD residential_floors_json TEXT NULL, ADD corridor_count INT NOT NULL DEFAULT 1, ADD cover_photo_url VARCHAR(500) NOT NULL DEFAULT '', ADD status VARCHAR(20) NOT NULL DEFAULT 'presale';
ALTER TABLE inv_apartments ADD kind VARCHAR(20) NOT NULL DEFAULT 'apartment', ADD corridor VARCHAR(20) NOT NULL DEFAULT 'A', ADD roof_area_sqm DECIMAL(10,2) NOT NULL DEFAULT 0, ADD is_vip TINYINT NOT NULL DEFAULT 0;
ALTER TABLE inv_project_sellers ADD photo_3x4_url VARCHAR(500) NOT NULL DEFAULT '', ADD details_json TEXT NULL;
ALTER TABLE inv_construction_companies ADD representative_photo_url VARCHAR(500) NOT NULL DEFAULT '', ADD details_json TEXT NULL;
ALTER TABLE hr_contracts ADD verification_token CHAR(64) NULL UNIQUE;
ALTER TABLE hr_contract_buyers ADD details_json TEXT NULL;
CREATE TABLE hr_contract_revisions (contract_id INT UNSIGNED NOT NULL, amendment_version INT UNSIGNED NOT NULL, snapshot_json MEDIUMTEXT NOT NULL, reason TEXT NOT NULL, actor_id INT UNSIGNED NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(contract_id,amendment_version), FOREIGN KEY(contract_id) REFERENCES hr_contracts(id), FOREIGN KEY(actor_id) REFERENCES core_users(id)) ENGINE=InnoDB;
ALTER TABLE fin_deposits ADD payment_date DATE NULL, ADD receipt_paid_to_date DECIMAL(14,2) NULL, ADD receipt_remaining_balance DECIMAL(14,2) NULL;
ALTER TABLE core_users ADD department_code VARCHAR(60) NULL, ADD team_leader_id INT UNSIGNED NULL;
CREATE TABLE core_private_files (id CHAR(32) PRIMARY KEY, owner_id INT UNSIGNED NOT NULL, purpose VARCHAR(40) NOT NULL, file_name VARCHAR(255) NOT NULL, mime VARCHAR(100) NOT NULL, byte_size INT NOT NULL, content LONGBLOB NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(owner_id) REFERENCES core_users(id)) ENGINE=InnoDB;
CREATE TABLE mkt_submission_outbox (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, entry_id INT UNSIGNED NOT NULL UNIQUE, payload_json MEDIUMTEXT NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'pending', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(entry_id) REFERENCES mkt_production_entries(id)) ENGINE=InnoDB;
CREATE TABLE crm_phone_registry (phone VARCHAR(20) PRIMARY KEY, customer_id INT UNSIGNED NULL, FOREIGN KEY(customer_id) REFERENCES cc_customers(id)) ENGINE=InnoDB;
INSERT INTO crm_phone_registry(phone,customer_id) SELECT phone,MIN(id) FROM cc_customers GROUP BY phone;
ALTER TABLE cc_leads ADD project_id INT UNSIGNED NULL, ADD apartment_id INT UNSIGNED NULL, ADD stage_code VARCHAR(2) NOT NULL DEFAULT 'L';
DELETE FROM core_role_permissions WHERE permission_code='inventory.manage' AND role_code<>'ceo';
DELETE FROM core_role_permissions WHERE permission_code IN ('core.staff.manage','core.departments.manage') AND role_code<>'ceo';
INSERT IGNORE INTO core_permissions VALUES ('hr.preparation.manage','hr_finance','Prepare sellers and apartment boundaries');
INSERT IGNORE INTO core_role_permissions VALUES ('manager','hr.preparation.manage');
INSERT IGNORE INTO core_module_versions VALUES ('core',2,UTC_TIMESTAMP());


-- SOURCE 103-customer-property-leads.sql
-- V2 INTERNAL CRM only. Back up and verify SELECT DATABASE() before applying once after 100.
-- Additive: legacy leads remain unchanged; read-only preflight and reviewed backfill are required.
ALTER TABLE cc_leads
  ADD COLUMN property_kind ENUM('project','unit') NULL,
  ADD COLUMN property_id INT UNSIGNED NULL,
  ADD INDEX idx_lead_property (customer_id,property_kind,property_id);

CREATE TABLE crm_customer_property_leads (
  customer_id INT UNSIGNED NOT NULL,
  property_kind ENUM('project','unit') NOT NULL,
  property_id INT UNSIGNED NOT NULL,
  lead_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (customer_id,property_kind,property_id),
  UNIQUE KEY uq_property_lead (lead_id),
  FOREIGN KEY (customer_id) REFERENCES cc_customers(id),
  FOREIGN KEY (lead_id) REFERENCES cc_leads(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE crm_lead_property_readiness (
  id TINYINT PRIMARY KEY,
  enabled TINYINT NOT NULL DEFAULT 0,
  checked_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Only a completely empty CRM may activate immediately. Existing records require explicit review.
INSERT INTO crm_lead_property_readiness(id,enabled,checked_at)
SELECT 1, IF((SELECT COUNT(*) FROM cc_leads)=0 AND (SELECT COUNT(*) FROM cc_customers)=0,1,0),UTC_TIMESTAMP();


-- SOURCE 110-ceo-manager-branch-model.sql
-- V2 INTERNAL CRM ONLY. Back up first. Safe to import repeatedly.
-- Canonicalizes CEO/Manager roles and adds branch ownership without guessing assignments.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS core_migration_ledger (
  migration_key VARCHAR(100) PRIMARY KEY,
  applied_at DATETIME NOT NULL,
  notes VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS core_branch_assignment_issues (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  record_type VARCHAR(60) NOT NULL,
  record_id BIGINT UNSIGNED NOT NULL,
  issue_code VARCHAR(80) NOT NULL,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  UNIQUE KEY uq_branch_issue (record_type, record_id, issue_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE core_branches
  ADD COLUMN IF NOT EXISTS code VARCHAR(40) NULL,
  ADD COLUMN IF NOT EXISTS address VARCHAR(255) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS phone VARCHAR(40) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS email VARCHAR(254) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;

ALTER TABLE core_users
  ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255) NULL AFTER firebase_uid,
  ADD COLUMN IF NOT EXISTS photo_url MEDIUMTEXT NULL AFTER branch_id;

ALTER TABLE core_management_tasks ADD COLUMN IF NOT EXISTS branch_id INT UNSIGNED NULL AFTER id;
ALTER TABLE cc_customers ADD COLUMN IF NOT EXISTS branch_id INT UNSIGNED NULL AFTER id;
ALTER TABLE cc_leads ADD COLUMN IF NOT EXISTS branch_id INT UNSIGNED NULL AFTER id;
ALTER TABLE inv_projects ADD COLUMN IF NOT EXISTS branch_id INT UNSIGNED NULL AFTER id;
ALTER TABLE mkt_production_entries ADD COLUMN IF NOT EXISTS branch_id INT UNSIGNED NULL AFTER id;

CREATE TABLE IF NOT EXISTS core_branch_managers (
  branch_id INT UNSIGNED PRIMARY KEY,
  manager_user_id INT UNSIGNED NOT NULL UNIQUE,
  assigned_by INT UNSIGNED NOT NULL,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (branch_id) REFERENCES core_branches(id),
  FOREIGN KEY (manager_user_id) REFERENCES core_users(id),
  FOREIGN KEY (assigned_by) REFERENCES core_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

START TRANSACTION;
SELECT migration_key FROM core_migration_ledger
WHERE migration_key = 'ceo_manager_branch_model_v1' FOR UPDATE;
SET @phase7_apply = NOT EXISTS (
  SELECT 1 FROM core_migration_ledger WHERE migration_key = 'ceo_manager_branch_model_v1'
);

INSERT IGNORE INTO core_departments (code, name) VALUES ('management', 'Management');
INSERT IGNORE INTO core_roles (code, department_code, name) VALUES
  ('ceo', 'management', 'CEO'),
  ('manager', 'management', 'Manager');

-- Ordering is deliberate: the old top-level manager becomes CEO before HR Manager becomes Manager.
UPDATE core_users
SET role = 'ceo', branch_id = NULL, auth_version = auth_version + 1
WHERE @phase7_apply = 1 AND role = 'manager';

UPDATE core_users
SET role = 'manager', auth_version = auth_version + 1
WHERE @phase7_apply = 1 AND role = 'hr_manager';

UPDATE core_users
SET active = 0, auth_version = auth_version + 1
WHERE @phase7_apply = 1
  AND role IN ('admin','branch_manager','assistant_manager');

UPDATE core_roles SET department_code = 'management', name = 'CEO' WHERE code = 'ceo';
UPDATE core_roles SET department_code = 'management', name = 'Manager' WHERE code = 'manager';
UPDATE core_roles SET name = CONCAT('Retired: ', name)
WHERE @phase7_apply = 1
  AND code IN ('admin','hr_manager','branch_manager','assistant_manager')
  AND name NOT LIKE 'Retired:%';

DELETE FROM core_role_permissions
WHERE @phase7_apply = 1
  AND role_code IN ('ceo','manager','admin','hr_manager','branch_manager','assistant_manager');

INSERT IGNORE INTO core_role_permissions (role_code, permission_code)
SELECT 'ceo', code FROM core_permissions
WHERE @phase7_apply = 1 AND code IN (
  'core.tasks.read_own','core.tasks.assign','core.staff.manage','core.departments.manage','core.submissions.read',
  'callcenter.access','callcenter.manage','inventory.read','inventory.manage','sales.access','sales.team_manage',
  'customers.review_duplicates','finance.read','marketing.submit_property','engineering.deliverables.review'
);

INSERT IGNORE INTO core_role_permissions (role_code, permission_code)
SELECT 'manager', code FROM core_permissions
WHERE @phase7_apply = 1 AND code IN (
  'core.tasks.read_own','core.tasks.assign','callcenter.access','callcenter.manage',
  'inventory.read','sales.access','sales.team_manage','customers.review_duplicates','hr.contracts.manage','hr.preparation.manage',
  'marketing.submit_property','marketing.schedule_filming'
);

DELETE FROM core_role_permissions
WHERE @phase7_apply = 1
  AND permission_code = 'core.submissions.read'
  AND role_code NOT IN ('ceo', 'editor', 'admin');

INSERT IGNORE INTO core_branch_assignment_issues (record_type, record_id, issue_code)
SELECT 'core_users', id, 'active_user_missing_active_branch'
FROM core_users
WHERE @phase7_apply = 1 AND active = 1 AND role <> 'ceo'
  AND (branch_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM core_branches b WHERE b.id = core_users.branch_id AND b.active = 1
  ));

UPDATE core_users
SET active = 0, auth_version = auth_version + 1
WHERE @phase7_apply = 1 AND active = 1 AND role <> 'ceo'
  AND (branch_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM core_branches b WHERE b.id = core_users.branch_id AND b.active = 1
  ));

INSERT IGNORE INTO core_branch_assignment_issues (record_type, record_id, issue_code)
SELECT 'inv_projects', id, 'record_missing_branch' FROM inv_projects WHERE @phase7_apply = 1 AND branch_id IS NULL;
INSERT IGNORE INTO core_branch_assignment_issues (record_type, record_id, issue_code)
SELECT 'cc_customers', id, 'record_missing_branch' FROM cc_customers WHERE @phase7_apply = 1 AND branch_id IS NULL;
INSERT IGNORE INTO core_branch_assignment_issues (record_type, record_id, issue_code)
SELECT 'cc_leads', id, 'record_missing_branch' FROM cc_leads WHERE @phase7_apply = 1 AND branch_id IS NULL;
INSERT IGNORE INTO core_branch_assignment_issues (record_type, record_id, issue_code)
SELECT 'core_management_tasks', id, 'record_missing_branch' FROM core_management_tasks WHERE @phase7_apply = 1 AND branch_id IS NULL;
INSERT IGNORE INTO core_branch_assignment_issues (record_type, record_id, issue_code)
SELECT 'mkt_production_entries', id, 'record_missing_branch' FROM mkt_production_entries WHERE @phase7_apply = 1 AND branch_id IS NULL;

INSERT INTO core_module_versions (module_code, version, applied_at)
SELECT 'core', 3, UTC_TIMESTAMP() WHERE @phase7_apply = 1
ON DUPLICATE KEY UPDATE
  version = VALUES(version),
  applied_at = VALUES(applied_at);

INSERT INTO core_migration_ledger (migration_key, applied_at, notes)
SELECT 'ceo_manager_branch_model_v1', UTC_TIMESTAMP(), 'Canonical CEO/Manager roles and branch boundaries'
WHERE @phase7_apply = 1;
COMMIT;


-- SOURCE 120-task-exchange-duplex.sql
-- V2 INTERNAL CRM only. Back up and inspect schema before applying once after 110.
-- Additive upgrade: preserves tasks, accounts, inventory identifiers and business records.
ALTER TABLE core_management_tasks
 ADD progress_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
 ADD progress_updated_at DATETIME NULL,
 ADD progress_updated_by VARCHAR(120) NULL;
CREATE TABLE core_task_attachments (
 id CHAR(32) PRIMARY KEY,
 task_id INT UNSIGNED NOT NULL,
 file_id CHAR(32) NOT NULL UNIQUE,
 direction ENUM('assignment','submission','review') NOT NULL,
 uploaded_by INT UNSIGNED NOT NULL,
 note VARCHAR(240) NOT NULL DEFAULT '',
 created_at DATETIME NOT NULL,
 FOREIGN KEY(task_id) REFERENCES core_management_tasks(id),
 FOREIGN KEY(file_id) REFERENCES core_private_files(id),
 FOREIGN KEY(uploaded_by) REFERENCES core_users(id),
 INDEX(task_id,created_at)
) ENGINE=InnoDB;
ALTER TABLE inv_apartments ADD secondary_floor INT NULL;
INSERT IGNORE INTO core_module_versions VALUES ('core',4,UTC_TIMESTAMP());

