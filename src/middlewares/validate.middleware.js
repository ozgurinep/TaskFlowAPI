const { validateTaskBody, validateListQuery } = require('../validators/task.validator');

exports.validateCreate = (req, res, next) => {
  req.validated = { body: validateTaskBody(req.body, { partial: false }) };
  next();
};

exports.validateUpdate = (req, res, next) => {
  req.validated = { body: validateTaskBody(req.body, { partial: true }) };
  next();
};

exports.validateList = (req, res, next) => {
  req.validated = { query: validateListQuery(req.query) };
  next();
};
