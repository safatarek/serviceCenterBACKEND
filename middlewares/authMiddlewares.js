const jwt = require('jsonwebtoken');
const { db } = require('../db');

const verifyToken = (req, res, next) => {
    const token = req.cookies.jwt;

    if (!token){
        return res.status(401).json({
            message: "Authentication required. No token provided"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = {
            id: decoded.id,
            role: decoded.role
        }

        next();

    } catch (error){
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }

}

const verifyAdmin = (req, res, next) =>{
    verifyToken(req, res, ()=>{
        if (req.user.role != 'admin'){
            return res.status(403).json({
                message: "Access denied. Admin only"
            });
        }

        next();
    });
}

const verifyServiceCentre = (req, res, next) =>{
    verifyToken(req, res, async ()=>{
        if (req.user.role != 'serviceCenter'){
            return res.status(403).json({
                message: "Access denied. Approved service centre only"
            });
        }

        try {
            const query = `SELECT ID FROM SERVICECENTRES WHERE OWNERID = ? AND APPROVED = TRUE`;
            const [centres] = await db.query(query, [req.user.id]);

            if (centres.length === 0) {
                return res.status(403).json({
                    message: "Access denied. Approved service centre only"
                });
            }

            req.centreId = centres[0].ID;
            next();
        } catch (error) {
            return res.status(500).json({
                message: "Database error"
            });
        }
    });
}

module.exports = {
    verifyToken,
    verifyAdmin,
    verifyServiceCentre
}
