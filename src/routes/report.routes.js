const router = require('express').Router();
const controller = require('../controllers/report.controller');

router.get('/summary', controller.summary);

module.exports = router;
