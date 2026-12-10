# GarageCompass

This is a backend for a marketplace service for cars. Users can search for service centers, compare services and pricing, book slots, and review the service centers. The service centers control their services and slots, and admins have to approve new centers.

Built with:
- **Node.js** and **Express** (the server and routes)
- **MySQL** with **mysql2** (the database)
- **bcrypt** (password hashing)
- **jsonwebtoken** (login tokens)
- **cookie-parser** (reading the login cookie)
- **cors** (allowing the frontend to connect)
- **express-rate-limit** (limiting login attempts)
- **dotenv** (loading settings from `.env`)

## How to run?

After installing everything and MySQL Workbench is running:
1. Create the database in MySQL:
Connect to local server and run:
   ```sql
   CREATE DATABASE garagecompass;
   ```
This creates an empty db and table are generated automatically, this step is done just once.

2. Copy `.env.example` and name it `.env`, then fill in your MySQL username, password, database name and a JWT secret. .env icludes your password so it does not get uploaded it github.

3. Install the packages:
To download what is needed for the project, run:
   ```
   npm.cmd install
   ```

4. Start the server:
   ```
   node server.js
   ```
The server is running at `http://localhost:5000`. Terminal has to stay open in order for the server to keep working,

5. Register an admin account, then make it the admin in MySQL then log in again.
   ```sql
   UPDATE USERS SET ROLE = 'admin' WHERE EMAIL = 'admin_email';
   ```
