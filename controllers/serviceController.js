const { db } = require('../db');

// retrieve all services from approved centers (optional ?centerId=1)
const retrieveAllServices = async (req, res) => {
    const centerId = req.query.centerId;

    try {
        let query = `SELECT s.ID, s.CENTERID, c.NAME AS CENTERNAME, s.NAME, s.DESCRIPTION, s.PRICE
            FROM SERVICES AS s
            INNER JOIN SERVICECENTERS AS c ON s.CENTERID = c.ID
            WHERE s.ACTIVE = TRUE AND c.APPROVED = TRUE`;
        const values = [];

        if (centerId) {
            query += " AND s.CENTERID = ?";
            values.push(centerId);
        }

        const [services] = await db.query(query, values);

        return res.status(200).json({
            status: "success",
            results: services.length,
            data: services
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const retrieveServiceById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid service ID"
        });
    }

    try {
        const query = `SELECT s.ID, s.CENTERID, c.NAME AS CENTERNAME, s.NAME, s.DESCRIPTION, s.PRICE
            FROM SERVICES AS s
            INNER JOIN SERVICECENTERS AS c ON s.CENTERID = c.ID
            WHERE s.ID = ? AND s.ACTIVE = TRUE AND c.APPROVED = TRUE`;
        const [services] = await db.query(query, [id]);

        if (services.length === 0) {
            return res.status(404).json({
                message: "Service not found"
            });
        }

        return res.status(200).json({
            data: services[0]
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// a service center adds a service to its center
const createService = async (req, res) => {
    const { name, description, price } = req.body;

    if (!name || !description || !price) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    try {
        const query = `INSERT INTO SERVICES (CENTERID, NAME, DESCRIPTION, PRICE) VALUES (?, ?, ?, ?)`;
        const [result] = await db.query(query, [req.centerId, name, description, price]);

        return res.status(201).json({
            message: "Service created successfully",
            data: result
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// service center edits one of its services
const updateService = async (req, res) => {
    const id = Number(req.params.id);
    const { name, description, price } = req.body;

    if (!name || !description || !price) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    try {
        const query = `UPDATE SERVICES SET NAME = ?, DESCRIPTION = ?, PRICE = ?
            WHERE ID = ? AND CENTERID = ? AND ACTIVE = TRUE`;
        const [result] = await db.query(query, [name, description, price, id, req.centerId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Service not found"
            });
        }

        return res.status(200).json({
            message: "Service updated successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// service center deletes one of its services (hidden instead of removed so old bookings still show)
const deleteService = async (req, res) => {
    const id = Number(req.params.id);

    try {
        const query = `UPDATE SERVICES SET ACTIVE = FALSE WHERE ID = ? AND CENTERID = ? AND ACTIVE = TRUE`;
        const [result] = await db.query(query, [id, req.centerId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Service not found"
            });
        }

        return res.status(200).json({
            message: "Service deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    retrieveAllServices,
    retrieveServiceById,
    createService,
    updateService,
    deleteService
};
