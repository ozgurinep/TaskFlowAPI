const TASK_STATUS = Object.freeze({
  PENDING: 'pending',
  IN_PROGRESS: 'in-progress',
  COMPLETED: 'completed'
});

const TASK_PRIORITY = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high'
});

module.exports = Object.freeze({
  TASK_STATUS,
  TASK_PRIORITY,
  STATUS_VALUES: Object.freeze(Object.values(TASK_STATUS)),
  PRIORITY_VALUES: Object.freeze(Object.values(TASK_PRIORITY)),
  SORTABLE_FIELDS: Object.freeze(['createdAt', 'updatedAt', 'title']),
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LENGTH: 100
});
