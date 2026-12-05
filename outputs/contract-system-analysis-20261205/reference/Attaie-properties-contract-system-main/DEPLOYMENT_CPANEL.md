# Secure cPanel Deployment Guide

Deployment target:

```text
https://contract.attaieproperties.com
```

The application has two parts:

- React/Vite frontend generated in `dist/`
- PHP/MySQL backend in `backend-php/api/`

Do not upload the source project, `node_modules`, `.git`, or real environment secrets to the public web root.

## 1. Configure DNS and SSL

In your DNS provider, point `contract.attaieproperties.com` to the cPanel server using the hosting provider's required A record or CNAME.

In cPanel:

1. Add `contract.attaieproperties.com` as an addon domain or subdomain.
2. Confirm its document root, for example:
   ```text
   /home/CPANEL_USER/public_html/contract
   ```
3. Run AutoSSL.
4. Confirm that HTTPS works before uploading the application.

The application uses:

```text
https://contract.attaieproperties.com
https://contract.attaieproperties.com/api
```

## 2. Create the MySQL database

In **cPanel → MySQL Databases**:

1. Create a database, such as:
   ```text
   CPANELUSER_attaie
   ```
2. Create a dedicated database user with a strong unique password.
3. Add the user to the database.
4. Grant the required privileges.
5. Record the full prefixed database name, username, and password.

Do not reuse this database user for unrelated applications.

## 3. Import the database schema

Use **phpMyAdmin**:

1. Select the new database.
2. Open **Import**.
3. Import:
   ```text
   backend-php/database_schema.sql
   ```
4. Confirm that these tables exist:
   ```text
   users
   projects
   properties
   contracts
   installments
   payments
   audit_logs
   ```

Do not use the public `setup_database.php` endpoint. It is disabled for production.

For an existing database, run `backend-php/migrations/20261028_add_sales_agent_name.sql` once in phpMyAdmin before uploading the updated `contracts.php` API. It adds the nullable sales-agent field required to preserve agent names on saved contracts.

## 4. Create the first administrator securely

The production schema must not use the old known password `12345678`.

In cPanel Terminal, generate a password hash:

```bash
php -r 'echo password_hash("REPLACE_WITH_A_LONG_UNIQUE_PASSWORD", PASSWORD_DEFAULT), PHP_EOL;'
```

Copy the generated hash and update the administrator account in phpMyAdmin:

```sql
UPDATE users
SET password = 'PASTE_GENERATED_HASH_HERE'
WHERE email = 'admin@attaieproperties.com';
```

If the imported schema has no users, insert the first administrator row with the required fields and the generated hash.

After login, create finance and sales users from the protected **Add User** screen with strong unique passwords.

## 5. Upload the PHP API

In the domain document root, create:

```text
api/
uploads/
```

Upload these files from `backend-php/api/` into `api/`:

```text
auth.php
config.php
contracts.php
health.php
payments.php
projects.php
properties.php
upload.php
users.php
```

Do not upload these setup utilities into the public API directory:

```text
setup_database.php
init_database.php
```

If they were uploaded accidentally, delete them.

## 6. Configure the database connection

Edit:

```text
api/config.php
```

Replace the placeholders:

```php
$host = "localhost";
$db_name = "CPANELUSER_attaie";
$username = "CPANELUSER_attaie_user";
$password = "YOUR_DATABASE_PASSWORD";
```

Never commit this edited file with real credentials to GitHub. Do not put database credentials in a frontend `.env` file.

## 7. Configure upload storage

Upload:

```text
public/uploads/.htaccess
```

to:

```text
uploads/.htaccess
```

Set the `uploads` directory permissions to `755`. If PHP cannot write, use `775` only after confirming the cPanel PHP process owner/group. Avoid `777`.

The upload directory must not execute PHP files or allow directory listing.

## 8. Confirm PHP requirements

In **cPanel → MultiPHP Manager**, use PHP 8.1 or newer when available.

Confirm these extensions are enabled:

```text
PDO
pdo_mysql
mbstring
json
fileinfo
gd
openssl
session
```

## 9. Build the frontend

From the repository root:

```bash
npm install
npm run lint
npm run build
```

The production files are generated in:

```text
dist/
```

Upload the contents of `dist/`, not the source project.

## 10. Upload the frontend

Upload the contents of `dist/` directly into the domain document root:

```text
index.html
.htaccess
assets/
uploads/.htaccess
```

The final public layout should be:

```text
contract-document-root/
├── .htaccess
├── index.html
├── assets/
├── api/
│   ├── auth.php
│   ├── config.php
│   ├── contracts.php
│   ├── health.php
│   ├── payments.php
│   ├── projects.php
│   ├── properties.php
│   ├── upload.php
│   └── users.php
└── uploads/
    └── .htaccess
```

Do not deploy as:

```text
document-root/dist/index.html
```

The app must be served from the domain root.

Enable **Show Hidden Files (dotfiles)** in cPanel File Manager so `.htaccess` files are included.

## 11. Test the backend

Open:

```text
https://contract.attaieproperties.com/api/health.php
```

It should return JSON and must not display PHP source, HTML, credentials, SQL, or filesystem paths.

Before logging in, these protected endpoints should return HTTP `401`:

```text
https://contract.attaieproperties.com/api/contracts.php
https://contract.attaieproperties.com/api/projects.php
https://contract.attaieproperties.com/api/users.php
```

## 12. Test application login

Open:

```text
https://contract.attaieproperties.com/
```

Log in with the administrator account whose password hash was created above.

Confirm:

- Login succeeds over HTTPS.
- The PHP session cookie is created.
- Contracts, projects, properties, and users load after login.
- Refreshing the page preserves the session.
- Logout invalidates the session.
- Protected API URLs return `401` when logged out.

## 13. Test role permissions

Verify:

- Admin can manage users, projects, properties, contracts, and payments.
- Finance can read contracts and manage payments, but cannot manage users, projects, or properties.
- Sales users can access only the operations intended for their role.
- Direct API requests cannot bypass the role restrictions.

## 14. Test uploads

After logging in:

1. Upload a buyer photo or allowed property image.
2. Confirm the URL starts with:
   ```text
   https://contract.attaieproperties.com/uploads/
   ```
3. Confirm the image loads.
4. Confirm PHP files cannot execute from `/uploads/`.
5. Confirm unsupported file types are rejected.

## 15. Test SPA navigation and printing

Navigate through the application and refresh important pages. Confirm `.htaccess` serves `index.html` rather than returning a 404.

Test:

- Contracts list
- New contract wizard
- Contract preview and printing
- Payments and receipts
- Inventory and project management
- QR verification
- Dari/English switching
- Mobile-width layout

## 16. Production safety checklist

Before opening the site to users:

- HTTPS works.
- HTTP redirects to HTTPS.
- `api/config.php` contains real credentials but is not committed to GitHub.
- `setup_database.php` and `init_database.php` are absent from the public API folder.
- No `.env` file or secret token is inside the public web root.
- `uploads/` is `755` or `775`, never `777` unless unavoidable.
- The database has a current backup.
- The administrator password is unique and is not `12345678`.
- The cPanel account has a backup or snapshot.
- PHP error display is disabled in production.
- API responses do not reveal SQL, filesystem paths, or credentials.
- Staging is tested first when existing production data is important.

## 17. Recommended deployment order

1. Create a staging subdomain and SSL certificate.
2. Create the database and dedicated database user.
3. Import `database_schema.sql`.
4. Create the first administrator password hash.
5. Upload and configure the PHP API.
6. Upload the contents of `dist/`.
7. Test health and expected `401` responses.
8. Test login, session persistence, roles, CRUD, uploads, and printing.
9. Back up staging and production data.
10. Repeat the tested deployment on the production document root.
11. Re-test login and one read/write operation.

The production security model requires a hashed password and server-side PHP session. Do not use the old universal password.
