const express = require('express');
const {
    retrieveAllServiceCenters,
    retrieveServiceCenterById,
    retrieveMyServiceCenter,
    updateMyServiceCenter
} = require('../controllers/serviceCenterController');

const { verifyServiceCenter } = require('../middlewares/authMiddlewares');

const serviceCenterRouter = express.Router();

serviceCenterRouter.get('/', retrieveAllServiceCenters);                          // All approved centers with ratings
serviceCenterRouter.get('/mine', verifyServiceCenter, retrieveMyServiceCenter);   // Own center details
serviceCenterRouter.put('/mine', verifyServiceCenter, updateMyServiceCenter);     // Edit own center details
serviceCenterRouter.get('/:id', retrieveServiceCenterById);                       // One center with rating

module.exports = serviceCenterRouter;
