const taskService = require('../services/task.service');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  const { items, meta } = await taskService.list(req.validated.query);
  res.json({ success: true, data: items, meta });
});

exports.getById = asyncHandler(async (req, res) => {
  const task = await taskService.getById(req.params.id);
  res.json({ success: true, data: task });
});

exports.create = asyncHandler(async (req, res) => {
  const task = await taskService.create(req.validated.body);
  res.status(201).json({ success: true, message: 'Görev başarıyla oluşturuldu.', data: task });
});

exports.update = asyncHandler(async (req, res) => {
  const task = await taskService.update(req.params.id, req.validated.body);
  res.json({ success: true, message: 'Görev başarıyla güncellendi.', data: task });
});

exports.remove = asyncHandler(async (req, res) => {
  const task = await taskService.remove(req.params.id);
  res.json({ success: true, message: 'Görev başarıyla silindi.', data: task });
});
