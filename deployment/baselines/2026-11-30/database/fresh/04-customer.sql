-- SAVED REPOSITORY BASELINE: 2026-11-30. V2 TESTING ONLY. CUSTOMER database.
-- NEW EMPTY database only. NOT an upgrade, live backup, or hosted schema export.
-- Verify SELECT DATABASE(), VERSION(), @@version_comment before any import.

-- SOURCE customer-service/database/001-customer.sql
-- Additive customer schema. Import into the dedicated V2 customer database.
-- No fixture or production data is inserted. Use a UTC database session.
CREATE TABLE IF NOT EXISTS customer_accounts (
    uid VARBINARY(128) PRIMARY KEY,
    account_type ENUM('individual','company') NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(16) NOT NULL DEFAULT '',
    language ENUM('en','fa') NOT NULL DEFAULT 'en',
    notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_listings (
    id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    owner_uid VARBINARY(128) NOT NULL,
    status ENUM('draft','pending_review','changes_requested','published','rejected','withdrawn','sold','rented') NOT NULL,
    version INT UNSIGNED NOT NULL DEFAULT 1,
    branch_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
    fields_json JSON NOT NULL,
    search_text VARCHAR(810) NOT NULL DEFAULT '',
    deal_type ENUM('sale','rent') NULL,
    category ENUM('villa','apartment','house','commercial','land') NULL,
    review_note VARCHAR(2000) NOT NULL DEFAULT '',
    published_at TIMESTAMP(6) NULL DEFAULT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_customer_listing_account FOREIGN KEY (owner_uid) REFERENCES customer_accounts(uid),
    INDEX ix_customer_listing_owner_status (owner_uid,status,updated_at,id),
    INDEX ix_customer_catalog (status,published_at,id),
    INDEX ix_customer_listing_branch (branch_id,status,updated_at,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_agencies (
    id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    owner_uid VARBINARY(128) NOT NULL,
    status ENUM('draft','submitted','changes_requested','approved','rejected') NOT NULL,
    version INT UNSIGNED NOT NULL,
    branch_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
    fields_json JSON NOT NULL,
    review_note VARCHAR(2000) NOT NULL DEFAULT '',
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    UNIQUE KEY uq_customer_agency_owner (owner_uid),
    CONSTRAINT fk_customer_agency_account FOREIGN KEY (owner_uid) REFERENCES customer_accounts(uid),
    INDEX ix_customer_agency_branch (branch_id,status,updated_at,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_media (
    id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    owner_uid VARBINARY(128) NOT NULL,
    purpose ENUM('listing_photo','agency_tazkira','agency_portrait','agency_licence','agency_registration') NOT NULL,
    mime VARCHAR(60) CHARACTER SET ascii NOT NULL,
    original_name VARCHAR(180) NOT NULL,
    byte_size INT UNSIGNED NOT NULL,
    bytes MEDIUMBLOB NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_customer_media_account FOREIGN KEY (owner_uid) REFERENCES customer_accounts(uid),
    INDEX ix_customer_media_owner (owner_uid,purpose)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_listing_media (
    listing_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    media_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    position TINYINT UNSIGNED NOT NULL,
    PRIMARY KEY (listing_id,media_id),
    INDEX ix_customer_media_listing (media_id,listing_id),
    CONSTRAINT fk_customer_listing_media_listing FOREIGN KEY (listing_id) REFERENCES customer_listings(id),
    CONSTRAINT fk_customer_listing_media_upload FOREIGN KEY (media_id) REFERENCES customer_media(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_agency_media (
    agency_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    media_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    PRIMARY KEY (agency_id,media_id),
    INDEX ix_customer_media_agency (media_id,agency_id),
    CONSTRAINT fk_customer_agency_media_agency FOREIGN KEY (agency_id) REFERENCES customer_agencies(id),
    CONSTRAINT fk_customer_agency_media_upload FOREIGN KEY (media_id) REFERENCES customer_media(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_review_history (
    kind ENUM('listing','agency') NOT NULL,
    record_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    version INT UNSIGNED NOT NULL,
    branch_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    actor_kind ENUM('customer','staff') NOT NULL,
    actor_uid VARBINARY(128) NOT NULL,
    status VARCHAR(32) CHARACTER SET ascii NOT NULL,
    note VARCHAR(2000) NOT NULL DEFAULT '',
    revision_json JSON NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (kind,record_id,version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_favorites (
    owner_uid VARBINARY(128) NOT NULL,
    listing_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (owner_uid,listing_id),
    CONSTRAINT fk_customer_favorite_account FOREIGN KEY (owner_uid) REFERENCES customer_accounts(uid),
    CONSTRAINT fk_customer_favorite_listing FOREIGN KEY (listing_id) REFERENCES customer_listings(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_inquiries (
    id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    listing_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    buyer_uid VARBINARY(128) NOT NULL,
    owner_uid VARBINARY(128) NOT NULL,
    listing_title VARCHAR(180) NOT NULL,
    sender_name VARCHAR(150) NOT NULL,
    sender_phone VARCHAR(16) NOT NULL,
    message VARCHAR(3000) NOT NULL,
    status ENUM('open','replied') NOT NULL DEFAULT 'open',
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_customer_inquiry_listing FOREIGN KEY (listing_id) REFERENCES customer_listings(id),
    CONSTRAINT fk_customer_inquiry_buyer FOREIGN KEY (buyer_uid) REFERENCES customer_accounts(uid),
    CONSTRAINT fk_customer_inquiry_owner FOREIGN KEY (owner_uid) REFERENCES customer_accounts(uid),
    INDEX ix_customer_inquiry_buyer (buyer_uid,updated_at,id),
    INDEX ix_customer_inquiry_owner (owner_uid,updated_at,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_messages (
    id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    inquiry_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    direction ENUM('buyer','owner') NOT NULL,
    message VARCHAR(3000) NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_customer_message_inquiry FOREIGN KEY (inquiry_id) REFERENCES customer_inquiries(id),
    INDEX ix_customer_message_page (inquiry_id,created_at,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_notifications (
    id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    owner_uid VARBINARY(128) NOT NULL,
    kind ENUM('listing_review','agency_review','inquiry_received','inquiry_reply') NOT NULL,
    target_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    read_at TIMESTAMP(6) NULL DEFAULT NULL,
    CONSTRAINT fk_customer_notification_account FOREIGN KEY (owner_uid) REFERENCES customer_accounts(uid),
    INDEX ix_customer_notification_page (owner_uid,created_at,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_idempotency (
    owner_uid VARBINARY(128) NOT NULL,
    operation VARCHAR(150) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    request_key VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    request_hash BINARY(32) NOT NULL,
    result_json JSON NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (owner_uid,operation,request_key),
    CONSTRAINT fk_customer_idempotency_account FOREIGN KEY (owner_uid) REFERENCES customer_accounts(uid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_rate_limits (
    owner_uid VARBINARY(128) NOT NULL,
    operation VARCHAR(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    window_start BIGINT UNSIGNED NOT NULL,
    attempt_count SMALLINT UNSIGNED NOT NULL,
    PRIMARY KEY (owner_uid,operation),
    CONSTRAINT fk_customer_rate_account FOREIGN KEY (owner_uid) REFERENCES customer_accounts(uid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
