# Backend Setup (PHP & MySQL on cPanel)

This document explains how to set up the PHP API and MySQL database for the Attaie Properties system on your cPanel.

## 1. Set Up the Database in cPanel
1. Log into your cPanel.
2. Go to **MySQL® Databases**.
3. Create a new Database (e.g., `yourprefix_attaie`).
4. Create a new User (e.g., `yourprefix_admin`) with a strong password.
5. Add the user to the database and grant **ALL PRIVILEGES**.
6. Go back to the cPanel main page and click **phpMyAdmin**.
7. Select your new database on the left.
8. Go to the **Import** tab.
9. Upload the `backend-php/schema.sql` file provided in this project to create all your tables.

## 2. Upload the PHP API Files
1. In cPanel, go to **File Manager**.
2. Navigate to your `public_html` directory (or the root of your domain).
3. Create a folder named `api`.
4. Upload all the `.php` files from `backend-php/api/` (like `config.php`, `contracts.php`, `upload.php`, etc.) into this new `api` folder.
5. Create a folder named `uploads` at the same level as `api` (e.g., inside `public_html/uploads`). Make sure its permissions are set to `0755` so the server can save images into it.
6. Edit `config.php` in the File Manager to update your database credentials:
   ```php
   $host = "localhost"; // Usually localhost on cPanel
   $db_name = "your_cpanel_database_name";
   $username = "your_cpanel_db_user";
   $password = "your_cpanel_db_password";
   ```

## 3. Test the Endpoints
You can verify your endpoints are working by visiting them directly in your browser:
- `https://contract.attaieproperties.com/api/contracts.php` (Should return an empty array `[]` initially).

## 4. Connecting the React Frontend
Right now, the React app uses local state. To make it use your new PHP API:
1. Open the source code of the React app.
2. Replace the local state functions (like `setContracts(...)`) with standard Javascript `fetch()` calls pointing to your domain. 

For example, to fetch contracts:
```javascript
useEffect(() => {
  fetch('https://contract.attaieproperties.com/api/contracts.php')
    .then(res => res.json())
    .then(data => setContracts(data));
}, []);
```
