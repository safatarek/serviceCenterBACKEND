const express = require('express');
const {
  retrieveAllUsers,
  retrieveUserById,
  updateUserRole,
  retrievePendingServiceCentres,
  approveServiceCentre
} = require('../controllers/userController');

const { verifyAdmin } = require('../middlewares/authMiddlewares');

const userRouter = express.Router();

userRouter.use(verifyAdmin);

// centre approval
userRouter.get('/pending-service-centres', retrievePendingServiceCentres); // Centres waiting for approval
userRouter.put('/:id/approve', approveServiceCentre);                       // Approve a centre (id = owner user ID)

// get all users
userRouter.get('/', retrieveAllUsers);

// get a user by ID and edit user role
userRouter.get('/:id', retrieveUserById);
userRouter.put('/:id/role', updateUserRole); 

module.exports = userRouter;
