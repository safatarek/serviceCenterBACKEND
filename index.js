const express = require('express');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const authRouter = require('./routes/authRoutes');
const userRouter = require('./routes/userRoutes');
const serviceCenterRouter = require('./routes/serviceCenterRoutes');
const serviceRouter = require('./routes/serviceRoutes');
const slotRouter = require('./routes/slotRoutes');
const bookingRouter = require('./routes/bookingRoutes');
const reviewRouter = require('./routes/reviewRoutes');

// Create an instance of the Express application
const app = express();
app.set('trust proxy', 1); // railway's requests by proxy for rate limiter

// Rate limiting middleware to prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs.
  message: 'Too many requests from this IP, please try again later.'
});

// Use middleware to parse JSON data from request bodies
app.use(express.json());
app.use(cors({
  origin: ['http://127.0.0.1:5500', process.env.FRONTEND_URL],
  credentials: true
}));
app.use(cookieParser());
app.use('/auth/login', limiter); // limit login attempts
app.use('/auth/register', limiter); // limit signup attempts
app.use('/auth', authRouter);
app.use('/users', userRouter);
app.use('/service-centers', serviceCenterRouter);
app.use('/services', serviceRouter);
app.use('/slots', slotRouter);
app.use('/bookings', bookingRouter);
app.use('/reviews', reviewRouter);

module.exports = {
  app,
};
