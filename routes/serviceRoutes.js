const express = require('express');
const {
    retrieveAllServices,
    retrieveServiceById,
    createService,
    updateService,
    deleteService
} = require('../controllers/serviceController');

const { verifyServiceCentre } = require('../middlewares/authMiddlewares');

const serviceRouter = express.Router();

serviceRouter.get('/', retrieveAllServices); // (shows the services to comprare prices)
serviceRouter.get('/:id', retrieveServiceById); // shows a service by ID (for service center to edit or delete)
serviceRouter.post('/', verifyServiceCentre, createService); // center adds a service
serviceRouter.put('/:id', verifyServiceCentre, updateService); // center edits a service
serviceRouter.delete('/:id', verifyServiceCentre, deleteService); // center deletes a service

module.exports = serviceRouter;
