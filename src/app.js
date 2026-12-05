const express = require('express');
const logger = require('./middlewares/logger.middleware');
const taskRoutes = require('./routes/task.routes');
const reportRoutes = require('./routes/report.routes');
const notFound = require('./middlewares/notFound.middleware');
const errorHandler = require('./middlewares/error.middleware');

const app = express();

app.disable('x-powered-by');
app.use(logger);
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));
app.use('/api/tasks', taskRoutes);
app.use('/api/reports', reportRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
