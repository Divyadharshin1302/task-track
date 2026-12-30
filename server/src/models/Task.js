import mongoose from 'mongoose';

export const STATUSES = ['todo', 'in-progress', 'done'];
export const PRIORITIES = ['low', 'medium', 'high'];

const taskSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '', trim: true, maxlength: 1000 },
    status: { type: String, enum: STATUSES, default: 'todo' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    dueDate: { type: Date, required: true },
  },
  { timestamps: true }
);

// Every query is scoped to one owner, so owner comes first in both indexes.
taskSchema.index({ owner: 1, dueDate: 1 }); // default list, sorted by due date
taskSchema.index({ owner: 1, status: 1, priority: 1 }); // filters and status counts

export default mongoose.model('Task', taskSchema);
