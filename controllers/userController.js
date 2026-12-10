const { db } = require('../db'); 

// retrieve all users
const retrieveAllUsers = async (req, res) => {
    try {
        const query = "SELECT ID, USERNAME, EMAIL, ROLE FROM USERS";
        const [users] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: users.length,
            data: users
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

// retrieve user by ID
const retrieveUserById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    try {
        const query = `SELECT ID, USERNAME, EMAIL, ROLE FROM USERS WHERE ID = ?`;
        const [users] = await db.query(query, [id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            status: "success",
            data: users[0]
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

// approval from admin is required for service center accounts, so they cant be changed here
const updateUserRole = async (req, res) => {
    const id = Number(req.params.id);
    const { role } = req.body;

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    if (role !== 'user' && role !== 'admin') {
        return res.status(400).json({
            message: "Role must be user or admin"
        });
    }

    if (id === req.user.id) {
        return res.status(400).json({
            message: "You cannot change your own role"
        });
    }

    try {
        const selectQuery = `SELECT ROLE FROM USERS WHERE ID = ?`;
        const [users] = await db.query(selectQuery, [id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (users[0].ROLE !== 'user' && users[0].ROLE !== 'admin') {
            return res.status(400).json({
                message: "Service center accounts cannot be changed here"
            });
        }

        const query = `UPDATE USERS SET ROLE = ? WHERE ID = ?`;
        await db.query(query, [role, id]);

        return res.status(200).json({
            message: "User role updated successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

// service center accounts waiting for approval list
const retrievePendingServiceCenters = async (req, res) => {
    try {
        const query = `SELECT
            u.ID AS userId, u.USERNAME AS username, u.EMAIL AS email,
            c.ID AS centerId, c.NAME AS centerName, c.ADDRESS AS address, c.PHONE AS phone
            FROM USERS AS u
            INNER JOIN SERVICECENTERS AS c ON u.ID = c.OWNERID
            WHERE u.ROLE = 'pendingServiceCenter'`;
        const [centers] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: centers.length,
            data: centers
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

// approve a pending service center account
const approveServiceCenter = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    try {
        const selectQuery = `SELECT u.ID FROM USERS AS u
            INNER JOIN SERVICECENTERS AS c ON u.ID = c.OWNERID
            WHERE u.ID = ? AND u.ROLE = 'pendingServiceCenter'`;
        const [users] = await db.query(selectQuery, [id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: "Pending service center not found"
            });
        }

        await db.query(`UPDATE SERVICECENTERS SET APPROVED = TRUE WHERE OWNERID = ?`, [id]);
        await db.query(`UPDATE USERS SET ROLE = 'serviceCenter' WHERE ID = ?`, [id]);

        return res.status(200).json({
            message: "Service center approved successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

module.exports = {
    retrieveAllUsers,
    retrieveUserById,
    updateUserRole,
    retrievePendingServiceCenters,
    approveServiceCenter
};
