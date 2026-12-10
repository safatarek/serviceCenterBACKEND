const { db } = require('../db');

// average rating for each service center in JS
const addRatings = async (centers) => {
    const query = "SELECT CENTERID, RATING FROM SERVICEREVIEWS";
    const [reviews] = await db.query(query);

    for (const center of centers) {
        const centerReviews = reviews.filter(review => review.CENTERID === center.ID);
        let total = 0;

        for (const review of centerReviews) {
            total += review.RATING;
        }

        center.REVIEWCOUNT = centerReviews.length;
        if (centerReviews.length === 0) {
            center.RATING = 0;
        } else {
            center.RATING = Number((total / centerReviews.length).toFixed(1));
        }
    }

    return centers;
};

// approved centers and their ratings
const retrieveAllServiceCenters = async (req, res) => {
    try {
        const query = "SELECT ID, NAME, ADDRESS, PHONE FROM SERVICECENTERS WHERE APPROVED = TRUE";
        const [centers] = await db.query(query);
        await addRatings(centers);

        return res.status(200).json({
            status: "success",
            results: centers.length,
            data: centers
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const retrieveServiceCenterById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid service center ID"
        });
    }

    try {
        const query = "SELECT ID, NAME, ADDRESS, PHONE FROM SERVICECENTERS WHERE ID = ? AND APPROVED = TRUE";
        const [centers] = await db.query(query, [id]);

        if (centers.length === 0) {
            return res.status(404).json({
                message: "Service center not found"
            });
        }

        await addRatings(centers);

        return res.status(200).json({
            data: centers[0]
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// logged-in service center's details
const retrieveMyServiceCenter = async (req, res) => {
    try {
        const query = "SELECT ID, NAME, ADDRESS, PHONE FROM SERVICECENTERS WHERE ID = ?";
        const [centers] = await db.query(query, [req.centerId]);
        await addRatings(centers);

        return res.status(200).json({
            data: centers[0]
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const updateMyServiceCenter = async (req, res) => {
    const { name, address, phone } = req.body;

    if (!name || !address || !phone) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    try {
        const query = "UPDATE SERVICECENTERS SET NAME = ?, ADDRESS = ?, PHONE = ? WHERE ID = ?";
        await db.query(query, [name, address, phone, req.centerId]);

        return res.status(200).json({
            message: "Service center updated successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    retrieveAllServiceCenters,
    retrieveServiceCenterById,
    retrieveMyServiceCenter,
    updateMyServiceCenter
};
