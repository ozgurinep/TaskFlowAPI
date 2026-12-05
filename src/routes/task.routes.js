const router = require('express').Router();
const controller = require('../controllers/task.controller');
const { validateCreate, validateUpdate, validateList } = require('../middlewares/validate.middleware');

router.route('/')
  .get(validateList, controller.list)
  .post(validateCreate, controller.create);

router.route('/:id')
  .get(controller.getById)
  .patch(validateUpdate, controller.update)
  .delete(controller.remove);

module.exports = router;
