const fs = require('fs/promises');
const path = require('path');
const config = require('../config/env');

const FILE = config.dataFile;
const TEMP_FILE = `${FILE}.tmp`;

let queue = Promise.resolve();

function enqueue(operation) {
  const result = queue.then(operation);
  // Hata durumunda sonraki işlemlerin kilitlenmemesi için kuyruğu kurtar
  queue = result.catch(() => {});
  return result;
}

async function readTasks() {
  try {
    const raw = await fs.readFile(FILE, 'utf8');
    if (raw.trim() === '') return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('tasks.json kök değeri bir dizi olmalıdır.');
    }
    return parsed;
  } catch (error) {
    if (error.code === 'ENOENT') {
      await writeTasks([]);
      return [];
    }
    throw error;
  }
}

async function writeTasks(tasks) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(TEMP_FILE, JSON.stringify(tasks, null, 2), 'utf8');
  await fs.rename(TEMP_FILE, FILE);
}

const findAll = () => enqueue(() => readTasks());

const findById = (id) =>
  enqueue(async () => (await readTasks()).find((task) => task.id === id) ?? null);

const insert = (task) =>
  enqueue(async () => {
    const tasks = await readTasks();
    tasks.push(task);
    await writeTasks(tasks);
    return task;
  });

const updateById = (id, changes) =>
  enqueue(async () => {
    const tasks = await readTasks();
    const index = tasks.findIndex((task) => task.id === id);
    if (index === -1) return null;

    tasks[index] = { ...tasks[index], ...changes };
    await writeTasks(tasks);
    return tasks[index];
  });

const deleteById = (id) =>
  enqueue(async () => {
    const tasks = await readTasks();
    const index = tasks.findIndex((task) => task.id === id);
    if (index === -1) return null;

    const [deleted] = tasks.splice(index, 1);
    await writeTasks(tasks);
    return deleted;
  });

module.exports = { findAll, findById, insert, updateById, deleteById };
