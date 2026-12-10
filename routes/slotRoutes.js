const express = require('express');
const {
    retrieveAvailableSlots,
    retrieveMySlots,
    createSlot,
    deleteSlot
} = require('../controllers/slotController');

const { verifyServiceCenter } = require('../middlewares/authMiddlewares');

const slotRouter = express.Router();

slotRouter.get('/', retrieveAvailableSlots); // shows available slots
slotRouter.get('/mine', verifyServiceCenter, retrieveMySlots); // get a service center's own slots
slotRouter.post('/', verifyServiceCenter, createSlot); // a service center adds slot
slotRouter.delete('/:id', verifyServiceCenter, deleteSlot); // a service center deletes a slot

module.exports = slotRouter;
