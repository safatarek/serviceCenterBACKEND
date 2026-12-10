const express = require('express');
const {
  retrieveAllUsers,
  retrieveUserById,
  updateUserRole,
  retrievePendingServiceCenters,
  approveServiceCenter
} = require('../controllers/userController');

const { verifyAdmin } = require('../middlewares/authMiddlewares');

const userRouter = express.Router();

userRouter.use(verifyAdmin);

// center approval
userRouter.get('/pending-service-centers', retrievePendingServiceCenters); // Centers waiting for approval
userRouter.put('/:id/approve', approveServiceCenter);                       // Approve a center (id = owner user ID)

// get all users
userRouter.get('/', retrieveAllUsers);

// get a user by ID and edit user role
userRouter.get('/:id', retrieveUserById);
userRouter.put('/:id/role', updateUserRole); 

module.exports = userRouter;
