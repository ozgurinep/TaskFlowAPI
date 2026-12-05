const AppError = require('../utils/AppError');
const {
  STATUS_VALUES,
  PRIORITY_VALUES,
  SORTABLE_FIELDS,
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
  MAX_SEARCH_LENGTH
} = require('../constants/task');

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

function fail(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

function failUnknown(names) {
  throw new AppError(400, 'UNKNOWN_FIELDS', `Desteklenmeyen alanlar: ${names.join(', ')}`);
}

function validateText(value, field, { max, required = false, nullable = false }) {
  if (value === null) {
    if (nullable) return null;
    fail(`${field} null olamaz.`);
  }
  if (typeof value !== 'string') fail(`${field} metin olmalıdır.`);

  const trimmed = value.trim();
  if (required && trimmed === '') fail(`${field} boş olamaz.`);
  if (trimmed.length > max) fail(`${field} en fazla ${max} karakter olabilir.`);
  // Nullable alanlarda boş bırakılan metni tutarlılık için null'a normalize et
  if (nullable && trimmed === '') return null;
  return trimmed;
}

function validateEnum(value, field, allowed) {
  if (!allowed.includes(value)) fail(`${field} şunlardan biri olmalıdır: ${allowed.join(', ')}`);
  return value;
}

// İstemcinin gönderebileceği alanlar (whitelist). id/createdAt/updatedAt burada yok.
const BODY_RULES = {
  title: (v) => validateText(v, 'title', { max: 120, required: true }),
  description: (v) => validateText(v, 'description', { max: 1000 }),
  status: (v) => validateEnum(v, 'status', STATUS_VALUES),
  priority: (v) => validateEnum(v, 'priority', PRIORITY_VALUES),
  assignee: (v) => validateText(v, 'assignee', { max: 60, nullable: true }),
  project: (v) => validateText(v, 'project', { max: 60, nullable: true })
};

function validateTaskBody(body, { partial }) {
  if (!isPlainObject(body)) fail('Body bir JSON nesnesi olmalıdır.');

  const unknown = Object.keys(body).filter((key) => !Object.hasOwn(BODY_RULES, key));
  if (unknown.length > 0) failUnknown(unknown);

  if (partial && Object.keys(body).length === 0) {
    fail('Güncellenecek en az bir alan gönderilmelidir.');
  }
  if (!partial && body.title === undefined) fail('title zorunludur.');

  const result = {};
  for (const [field, rule] of Object.entries(BODY_RULES)) {
    if (body[field] !== undefined) result[field] = rule(body[field]);
  }
  return result;
}

function queryString(query, name) {
  const value = query[name];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') fail(`${name} tek bir metin değeri olmalıdır.`);
  return value.trim();
}

function queryPositiveInt(query, name, max) {
  const value = queryString(query, name);
  if (value === undefined) return undefined;
  if (!/^\d+$/.test(value)) fail(`${name} pozitif bir tam sayı olmalıdır.`);

  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) {
    fail(`${name} geçerli ve en az 1 olan bir tam sayı olmalıdır.`);
  }
  if (max !== undefined && number > max) fail(`${name} en fazla ${max} olabilir.`);
  return number;
}

const QUERY_PARAMS = ['status', 'priority', 'assignee', 'search', 'sort', 'page', 'limit'];

function validateListQuery(query) {
  const unknown = Object.keys(query).filter((key) => !QUERY_PARAMS.includes(key));
  if (unknown.length > 0) failUnknown(unknown);

  const options = {};

  const status = queryString(query, 'status');
  if (status !== undefined) options.status = validateEnum(status, 'status', STATUS_VALUES);

  const priority = queryString(query, 'priority');
  if (priority !== undefined) options.priority = validateEnum(priority, 'priority', PRIORITY_VALUES);

  const assignee = queryString(query, 'assignee');
  if (assignee !== undefined) {
    if (assignee === '') fail('assignee boş olamaz.');
    options.assignee = assignee;
  }

  const search = queryString(query, 'search');
  if (search !== undefined) {
    if (search === '') fail('search boş olamaz.');
    if (search.length > MAX_SEARCH_LENGTH) {
      fail(`search en fazla ${MAX_SEARCH_LENGTH} karakter olabilir.`);
    }
    options.search = search;
  }

  const sort = queryString(query, 'sort');
  if (sort !== undefined) {
    const field = sort.startsWith('-') ? sort.slice(1) : sort;
    if (!SORTABLE_FIELDS.includes(field)) {
      fail(`sort şu alanlardan biri olmalıdır (azalan için başa - koy): ${SORTABLE_FIELDS.join(', ')}`);
    }
    options.sort = sort;
  }

  const page = queryPositiveInt(query, 'page');
  if (page !== undefined) options.page = page;

  const limit = queryPositiveInt(query, 'limit', MAX_LIMIT);
  if (limit !== undefined) options.limit = limit;

  return options;
}

module.exports = {
  validateTaskBody,
  validateListQuery,
  DEFAULTS: { page: DEFAULT_PAGE, limit: DEFAULT_LIMIT }
};
