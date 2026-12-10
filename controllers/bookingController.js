const { db } = require('../db');

// same SELECT is used by both "get bookings" functions
const bookingSelect = `SELECT b.ID, b.USERID, u.USERNAME, b.SLOTID,
    s.NAME AS SERVICENAME, c.NAME AS CENTERNAME,
    a.SLOTDATE, a.STARTTIME, a.ENDTIME,
    b.VEHICLEBRAND, b.VEHICLEMODEL, b.CONTACTNAME, b.CONTACTPHONE, b.STATUS
    FROM BOOKINGS AS b
    INNER JOIN USERS AS u ON b.USERID = u.ID
    INNER JOIN APPOINTMENTSLOTS AS a ON b.SLOTID = a.ID
    INNER JOIN SERVICES AS s ON a.SERVICEID = s.ID
    INNER JOIN SERVICECENTERS AS c ON s.CENTERID = c.ID`;

// customers see their bookings, service centers see bookings for their center, admin sees all bookings
const retrieveBookings = async (req, res) => {
    try {
        let query = bookingSelect;
        const values = [];

        if (req.user.role === 'user') {
            query += ' WHERE b.USERID = ?';
            values.push(req.user.id);
        } else if (req.user.role === 'serviceCenter') {
            query += ' WHERE c.OWNERID = ?';
            values.push(req.user.id);
        } else if (req.user.role !== 'admin') {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const [bookings] = await db.query(query, values);

        return res.status(200).json({
            status: "success",
            results: bookings.length,
            data: bookings
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const retrieveBookingById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid booking ID"
        });
    }

    try {
        let query = bookingSelect + ' WHERE b.ID = ?';
        const values = [id];

        if (req.user.role === 'user') {
            query += ' AND b.USERID = ?';
            values.push(req.user.id);
        } else if (req.user.role === 'serviceCenter') {
            query += ' AND c.OWNERID = ?';
            values.push(req.user.id);
        } else if (req.user.role !== 'admin') {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const [bookings] = await db.query(query, values);

        if (bookings.length === 0) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        return res.status(200).json({
            data: bookings[0]
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// customer books an available slot and the booking starts as Pending
const createBooking = async (req, res) => {
    if (req.user.role !== 'user') {
        return res.status(403).json({
            message: "Only customers can make bookings"
        });
    }

    const { slotId, vehicleBrand, vehicleModel, contactName, contactPhone } = req.body;

    if (!slotId || !vehicleBrand || !vehicleModel || !contactName || !contactPhone) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    try {
        // check that the slot exists and is free
        const slotQuery = `SELECT a.ID FROM APPOINTMENTSLOTS AS a
            INNER JOIN SERVICES AS s ON a.SERVICEID = s.ID
            INNER JOIN SERVICECENTERS AS c ON s.CENTERID = c.ID
            WHERE a.ID = ? AND a.AVAILABLE = TRUE AND s.ACTIVE = TRUE AND c.APPROVED = TRUE`;
        const [slots] = await db.query(slotQuery, [slotId]);

        if (slots.length === 0) {
            return res.status(409).json({
                message: "This slot is not available"
            });
        }

        // mark the slot as booked (if someone booked it a millisecond before it will fail and return 409)
        const updateQuery = `UPDATE APPOINTMENTSLOTS SET AVAILABLE = FALSE WHERE ID = ? AND AVAILABLE = TRUE`;
        const [slotResult] = await db.query(updateQuery, [slotId]);

        if (slotResult.affectedRows === 0) {
            return res.status(409).json({
                message: "This slot is not available"
            });
        }

        const query = `INSERT INTO BOOKINGS
            (USERID, SLOTID, VEHICLEBRAND, VEHICLEMODEL, CONTACTNAME, CONTACTPHONE)
            VALUES (?, ?, ?, ?, ?, ?)`;
        const [result] = await db.query(query, [
            req.user.id,
            slotId,
            vehicleBrand,
            vehicleModel,
            contactName,
            contactPhone
        ]);

        return res.status(201).json({
            message: "Booking created successfully",
            data: { id: result.insertId, status: 'Pending' }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// service center updates the status of a booking for its center
const updateBookingStatus = async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (status !== 'Accepted' && status !== 'Rejected' && status !== 'Completed') {
        return res.status(400).json({
            message: "Status must be Accepted, Rejected or Completed"
        });
    }

    try {
        const selectQuery = `SELECT b.STATUS, b.SLOTID FROM BOOKINGS AS b
            INNER JOIN APPOINTMENTSLOTS AS a ON b.SLOTID = a.ID
            INNER JOIN SERVICES AS s ON a.SERVICEID = s.ID
            WHERE b.ID = ? AND s.CENTERID = ?`;
        const [bookings] = await db.query(selectQuery, [id, req.centerId]);

        if (bookings.length === 0) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        const currentStatus = bookings[0].STATUS;
        let allowed = false;

        if (currentStatus === 'Pending' && (status === 'Accepted' || status === 'Rejected')) {
            allowed = true;
        }

        if (currentStatus === 'Accepted' && status === 'Completed') {
            allowed = true;
        }

        if (!allowed) {
            return res.status(400).json({
                message: "This booking cannot be changed to " + status
            });
        }

        await db.query(`UPDATE BOOKINGS SET STATUS = ? WHERE ID = ?`, [status, id]);

        // if a booking is rejected the slot is freed again
        if (status === 'Rejected') {
            await db.query(`UPDATE APPOINTMENTSLOTS SET AVAILABLE = TRUE WHERE ID = ?`, [bookings[0].SLOTID]);
        }

        return res.status(200).json({
            message: "Booking status updated successfully",
            data: { id: id, status: status }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    retrieveBookings,
    retrieveBookingById,
    createBooking,
    updateBookingStatus
};
