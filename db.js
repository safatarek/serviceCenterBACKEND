const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
dotenv.config();

const db = mysql.createPool({
    host: "localhost",
    port: 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    allowPublicKeyRetrieval: true //because of a newer sql version
});

const createUserTable = `CREATE TABLE IF NOT EXISTS USERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USERNAME VARCHAR(255) NOT NULL,
        EMAIL VARCHAR(255) UNIQUE NOT NULL,
        PASSWORD VARCHAR(255) NOT NULL,
        ROLE ENUM('admin', 'user', 'serviceCenter', 'pendingServiceCenter') NOT NULL DEFAULT 'user'
    );
`;

const createServiceCenterTable = `CREATE TABLE IF NOT EXISTS SERVICECENTERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        OWNERID INT NOT NULL UNIQUE,
        NAME VARCHAR(150) NOT NULL,
        ADDRESS VARCHAR(255) NOT NULL,
        PHONE VARCHAR(30) NOT NULL,
        APPROVED BOOLEAN NOT NULL DEFAULT FALSE,
        FOREIGN KEY (OWNERID) REFERENCES USERS(ID)
)`;

const createServiceTable = `CREATE TABLE IF NOT EXISTS SERVICES (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        CENTERID INT NOT NULL,
        NAME VARCHAR(150) NOT NULL,
        DESCRIPTION VARCHAR(500) NOT NULL,
        PRICE DECIMAL(10,2) NOT NULL,
        ACTIVE BOOLEAN NOT NULL DEFAULT TRUE,
        FOREIGN KEY (CENTERID) REFERENCES SERVICECENTERS(ID)
)`;

const createSlotTable = `CREATE TABLE IF NOT EXISTS APPOINTMENTSLOTS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        SERVICEID INT NOT NULL,
        SLOTDATE DATE NOT NULL,
        STARTTIME TIME NOT NULL,
        ENDTIME TIME NOT NULL,
        AVAILABLE BOOLEAN NOT NULL DEFAULT TRUE,
        FOREIGN KEY (SERVICEID) REFERENCES SERVICES(ID),
        UNIQUE (SERVICEID, SLOTDATE, STARTTIME)
)`;

const createBookingTable = `CREATE TABLE IF NOT EXISTS BOOKINGS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USERID INT NOT NULL,
        SLOTID INT NOT NULL,
        VEHICLEBRAND VARCHAR(100) NOT NULL,
        VEHICLEMODEL VARCHAR(100) NOT NULL,
        CONTACTNAME VARCHAR(150) NOT NULL,
        CONTACTPHONE VARCHAR(30) NOT NULL,
        STATUS ENUM('Pending', 'Accepted', 'Rejected', 'Completed') NOT NULL DEFAULT 'Pending',
        FOREIGN KEY (USERID) REFERENCES USERS(ID),
        FOREIGN KEY (SLOTID) REFERENCES APPOINTMENTSLOTS(ID)
)`;

const createReviewTable = `CREATE TABLE IF NOT EXISTS SERVICEREVIEWS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USERID INT NOT NULL,
        CENTERID INT NOT NULL,
        RATING INT NOT NULL CHECK (RATING BETWEEN 1 AND 5),
        REVIEWTEXT VARCHAR(500) NOT NULL,
        FOREIGN KEY (USERID) REFERENCES USERS(ID),
        FOREIGN KEY (CENTERID) REFERENCES SERVICECENTERS(ID),
        UNIQUE (USERID, CENTERID)
)`;

module.exports = {
    db,
    createUserTable,
    createServiceCenterTable,
    createServiceTable,
    createSlotTable,
    createBookingTable,
    createReviewTable
}
