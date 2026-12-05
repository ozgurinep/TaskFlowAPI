const taskService = require('../services/task.service');
const asyncHandler = require('../utils/asyncHandler');

exports.summary = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await taskService.summary() });
});
