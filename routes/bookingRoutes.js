const express = require('express');
const {
    retrieveBookings,
    retrieveBookingById,
    createBooking,
    updateBookingStatus
} = require('../controllers/bookingController');

const { verifyToken, verifyCustomer ,verifyServiceCenter } = require('../middlewares/authMiddlewares');

const bookingRouter = express.Router();

bookingRouter.get('/', verifyToken, retrieveBookings); // customers see their own bookings, service centers see bookings for their center, admin sees all bookings
bookingRouter.get('/:id', verifyToken, retrieveBookingById); // booking by ID
bookingRouter.post('/', verifyCustomer, createBooking); // customer books a slot
bookingRouter.put('/:id/status', verifyServiceCenter, updateBookingStatus); // center updates booking status

module.exports = bookingRouter;
