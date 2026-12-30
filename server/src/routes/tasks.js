import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Task, { STATUSES, PRIORITIES } from '../models/Task.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';

const router = Router();
router.use(requireAuth);

const fields = {
  title: z.string().trim().min(1, 'Title is required').max(100),
  description: z.string().trim().max(1000),
  status: z.enum(STATUSES),
  priority: z.enum(PRIORITIES),
  dueDate: z.iso.date('Due date must be YYYY-MM-DD'),
};

const createSchema = z.object({
  ...fields,
  description: fields.description.optional(),
  status: fields.status.optional(),
  priority: fields.priority.optional(),
});

// Every field is optional on update, but at least one must be sent.
// z.object drops unknown keys, so a client cannot change "owner".
const updateSchema = z
  .object(fields)
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'No fields to update');

const listSchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  sort: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Looking up by id AND owner means another user's task is simply "not found".
function ownTask(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Task not found');
  return { _id: req.params.id, owner: req.userId };
}

router.get('/', async (req, res) => {
  const { search, status, priority, sort, page, limit } = listSchema.parse(req.query);

  const filter = { owner: req.userId };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };

  const direction = sort === 'asc' ? 1 : -1;
  const [tasks, total] = await Promise.all([
    Task.find(filter)
      // _id breaks ties so tasks do not move between pages
      .sort({ dueDate: direction, _id: direction })
      .skip((page - 1) * limit)
      .limit(limit),
    Task.countDocuments(filter),
  ]);

  res.json({ tasks, page, limit, total, totalPages: Math.ceil(total / limit) });
});

// Declared before "/:id" so "stats" is not read as a task id.
router.get('/stats', async (req, res) => {
  const rows = await Task.aggregate([
    // aggregate() does not cast types, so convert the id ourselves
    { $match: { owner: new mongoose.Types.ObjectId(req.userId) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const row of rows) byStatus[row._id] = row.count;

  res.json({ byStatus, total: rows.reduce((sum, row) => sum + row.count, 0) });
});

router.post('/', async (req, res) => {
  const data = createSchema.parse(req.body ?? {});
  const task = await Task.create({ ...data, owner: req.userId });
  res.status(201).json({ task });
});

router.get('/:id', async (req, res) => {
  const task = await Task.findOne(ownTask(req));
  if (!task) throw new HttpError(404, 'Task not found');
  res.json({ task });
});

router.patch('/:id', async (req, res) => {
  const data = updateSchema.parse(req.body ?? {});
  const task = await Task.findOneAndUpdate(ownTask(req), data, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!task) throw new HttpError(404, 'Task not found');
  res.json({ task });
});

router.delete('/:id', async (req, res) => {
  const task = await Task.findOneAndDelete(ownTask(req));
  if (!task) throw new HttpError(404, 'Task not found');
  res.status(204).end();
});

export default router;
