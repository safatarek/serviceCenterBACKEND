const { db } = require('../db');

// get available slots (optional ?serviceId=1 which means only show slots for that service)
const retrieveAvailableSlots = async (req, res) => {
    const serviceId = req.query.serviceId;

    try {
        let query = `SELECT a.ID, a.SERVICEID, s.NAME AS SERVICENAME, c.NAME AS CENTERNAME, s.PRICE,
            a.SLOTDATE, a.STARTTIME, a.ENDTIME
            FROM APPOINTMENTSLOTS AS a
            INNER JOIN SERVICES AS s ON a.SERVICEID = s.ID
            INNER JOIN SERVICECENTERS AS c ON s.CENTERID = c.ID
            WHERE a.AVAILABLE = TRUE AND s.ACTIVE = TRUE AND c.APPROVED = TRUE`;
        const values = [];

        if (serviceId) {
            query += " AND a.SERVICEID = ?";
            values.push(serviceId);
        }

        const [slots] = await db.query(query, values);

        return res.status(200).json({
            status: "success",
            results: slots.length,
            data: slots
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// a service center sees all of its slots
const retrieveMySlots = async (req, res) => {
    try {
        const query = `SELECT a.ID, a.SERVICEID, s.NAME AS SERVICENAME,
            a.SLOTDATE, a.STARTTIME, a.ENDTIME, a.AVAILABLE
            FROM APPOINTMENTSLOTS AS a
            INNER JOIN SERVICES AS s ON a.SERVICEID = s.ID
            WHERE s.CENTERID = ?`;
        const [slots] = await db.query(query, [req.centerId]);

        return res.status(200).json({
            status: "success",
            results: slots.length,
            data: slots
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// a center adds a slot to one of its services, its date = YYYY-MM-DD, startTime / endTime = HH:MM in SQL TIME format
const createSlot = async (req, res) => {
    const { serviceId, date, startTime, endTime } = req.body;

    if (!serviceId || !date || !startTime || !endTime) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    try {
        // ensuring the service belongs to the center
        const serviceQuery = `SELECT ID FROM SERVICES WHERE ID = ? AND CENTERID = ? AND ACTIVE = TRUE`;
        const [services] = await db.query(serviceQuery, [serviceId, req.centerId]);

        if (services.length === 0) {
            return res.status(404).json({
                message: "Service not found"
            });
        }

        const query = `INSERT INTO APPOINTMENTSLOTS (SERVICEID, SLOTDATE, STARTTIME, ENDTIME)
            VALUES (?, ?, ?, ?)`;
        const [result] = await db.query(query, [serviceId, date, startTime, endTime]);

        return res.status(201).json({
            message: "Slot created successfully",
            data: result
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: "This slot already exists"
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    }
};

// service center deletes one of its slots
const deleteSlot = async (req, res) => {
    const id = Number(req.params.id);

    try {
        // ensuring the slot belongs to the center
        const selectQuery = `SELECT a.ID FROM APPOINTMENTSLOTS AS a
            INNER JOIN SERVICES AS s ON a.SERVICEID = s.ID
            WHERE a.ID = ? AND s.CENTERID = ?`;
        const [slots] = await db.query(selectQuery, [id, req.centerId]);

        if (slots.length === 0) {
            return res.status(404).json({
                message: "Slot not found"
            });
        }

        await db.query(`DELETE FROM APPOINTMENTSLOTS WHERE ID = ?`, [id]);

        return res.status(200).json({
            message: "Slot deleted successfully"
        });
    } catch (error) {
        // The slot has a booking
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                message: "This slot has a booking and cannot be deleted"
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    retrieveAvailableSlots,
    retrieveMySlots,
    createSlot,
    deleteSlot
};
