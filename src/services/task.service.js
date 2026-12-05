const { randomUUID } = require('crypto');
const taskRepository = require('../repositories/task.repository');
const AppError = require('../utils/AppError');
const { TASK_STATUS, TASK_PRIORITY, STATUS_VALUES } = require('../constants/task');
const { DEFAULTS } = require('../validators/task.validator');

const notFound = () =>
  new AppError(404, 'TASK_NOT_FOUND', 'Belirtilen ID ile eşleşen bir görev bulunamadı.');

function compareField(a, b, field) {
  const valA = String(a[field] ?? '');
  const valB = String(b[field] ?? '');

  // ISO-8601 UTC zaman damgaları için locale bağımsız leksikografik karşılaştırma
  if (field === 'title') {
    return valA.localeCompare(valB);
  }
  if (valA < valB) return -1;
  if (valA > valB) return 1;
  return 0;
}

async function list(options = {}) {
  const { status, priority, assignee, search, sort, page, limit } = options;
  let tasks = await taskRepository.findAll();

  if (status) tasks = tasks.filter((t) => t.status === status);
  if (priority) tasks = tasks.filter((t) => t.priority === priority);
  if (assignee) {
    const wanted = assignee.toLowerCase();
    tasks = tasks.filter((t) => (t.assignee ?? '').toLowerCase() === wanted);
  }
  if (search) {
    const needle = search.toLowerCase();
    tasks = tasks.filter((t) =>
      `${t.title ?? ''} ${t.description ?? ''}`.toLowerCase().includes(needle)
    );
  }
  if (sort) {
    const desc = sort.startsWith('-');
    const field = desc ? sort.slice(1) : sort;
    tasks = [...tasks].sort((a, b) => {
      const primary = compareField(a, b, field);
      if (primary !== 0) return desc ? -primary : primary;
      return String(a.id).localeCompare(String(b.id));
    });
  }

  const total = tasks.length;

  if (page === undefined && limit === undefined) {
    return { items: tasks, meta: { total } };
  }

  const currentPage = page ?? DEFAULTS.page;
  const pageSize = limit ?? DEFAULTS.limit;
  const start = (currentPage - 1) * pageSize;

  return {
    items: tasks.slice(start, start + pageSize),
    meta: {
      page: currentPage,
      limit: pageSize,
      total,
      totalPages: Math.ceil(total / pageSize)
    }
  };
}

async function getById(id) {
  const task = await taskRepository.findById(id);
  if (!task) throw notFound();
  return task;
}

async function create(data) {
  const now = new Date().toISOString();
  return taskRepository.insert({
    id: randomUUID(),
    title: data.title,
    description: data.description ?? '',
    status: data.status ?? TASK_STATUS.PENDING,
    priority: data.priority ?? TASK_PRIORITY.MEDIUM,
    assignee: data.assignee ?? null,
    project: data.project ?? null,
    createdAt: now,
    updatedAt: now
  });
}

async function update(id, changes) {
  const updated = await taskRepository.updateById(id, {
    ...changes,
    updatedAt: new Date().toISOString()
  });
  if (!updated) throw notFound();
  return updated;
}

async function remove(id) {
  const deleted = await taskRepository.deleteById(id);
  if (!deleted) throw notFound();
  return deleted;
}

async function summary() {
  const tasks = await taskRepository.findAll();
  const byStatus = Object.fromEntries(STATUS_VALUES.map((s) => [s, 0]));
  for (const task of tasks) {
    byStatus[task.status] = (byStatus[task.status] ?? 0) + 1;
  }
  return { total: tasks.length, byStatus };
}

module.exports = { list, getById, create, update, remove, summary };
