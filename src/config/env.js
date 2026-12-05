const path = require('path');

const port = Number(process.env.PORT || 3000);

if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  throw new Error('PORT geçerli bir port numarası olmalıdır.');
}

module.exports = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  dataFile: process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'tasks.json')
});
