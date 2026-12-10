const { db } = require('../db');

const retrieveReviews = async (req, res) => {
    const centerId = req.query.centerId;

    try {
        let query = `SELECT r.ID, r.CENTERID, c.NAME AS CENTERNAME, u.USERNAME,
            r.RATING, r.REVIEWTEXT
            FROM SERVICEREVIEWS AS r
            INNER JOIN SERVICECENTERS AS c ON r.CENTERID = c.ID
            INNER JOIN USERS AS u ON r.USERID = u.ID
            WHERE c.APPROVED = TRUE`;
        const values = [];

        if (centerId) {
            query += " AND r.CENTERID = ?";
            values.push(centerId);
        }

        const [reviews] = await db.query(query, values);

        return res.status(200).json({
            status: "success",
            results: reviews.length,
            data: reviews
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// customers rate 1-5 and review a center after booking is done
const createReview = async (req, res) => {
    if (req.user.role !== 'user') {
        return res.status(403).json({
            message: "Only an approved customer can write reviews"
        });
    }

    const { centerId, rating, reviewText } = req.body;

    if (!centerId || !rating || !reviewText) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    if (rating < 1 || rating > 5) {
        return res.status(400).json({
            message: "Rating is between 1 and 5"
        });
    }

    try {
        // check if the customer has a completed booking at this center
        const bookingQuery = `SELECT b.ID FROM BOOKINGS AS b
            INNER JOIN APPOINTMENTSLOTS AS a ON b.SLOTID = a.ID
            INNER JOIN SERVICES AS s ON a.SERVICEID = s.ID
            WHERE b.USERID = ? AND s.CENTERID = ? AND b.STATUS = 'Completed'`;
        const [bookings] = await db.query(bookingQuery, [req.user.id, centerId]);

        if (bookings.length === 0) {
            return res.status(403).json({
                message: "You can only review a center after a completed booking there"
            });
        }

        const query = `INSERT INTO SERVICEREVIEWS (USERID, CENTERID, RATING, REVIEWTEXT)
            VALUES (?, ?, ?, ?)`;
        const [result] = await db.query(query, [req.user.id, centerId, rating, reviewText]);

        return res.status(201).json({
            message: "Review created successfully",
            data: { id: result.insertId }
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: "You have already reviewed this service center"
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    retrieveReviews,
    createReview
};
