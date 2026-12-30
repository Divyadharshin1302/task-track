// Adds a demo user with sample tasks. Safe to run again: it replaces them.
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { config } from '../src/config.js';
import User from '../src/models/User.js';
import Task from '../src/models/Task.js';

export async function seed() {
  const email = 'demo@example.com';
  // No password is committed: set SEED_PASSWORD, or one is generated and printed.
  const password = process.env.SEED_PASSWORD || randomBytes(8).toString('hex');
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await User.findOneAndUpdate(
    { email },
    { name: 'Demo User', passwordHash },
    { upsert: true, returnDocument: 'after' }
  );

  const titles = [
    'Write project plan', 'Design database schema', 'Set up repository', 'Build login page',
    'Add task filters', 'Test on mobile', 'Write README', 'Fix pagination bug',
    'Review pull request', 'Prepare demo', 'Update dependencies', 'Plan next sprint',
  ];
  const statuses = ['todo', 'in-progress', 'done'];
  const priorities = ['low', 'medium', 'high'];

  await Task.deleteMany({ owner: user._id });
  await Task.insertMany(
    titles.map((title, i) => ({
      owner: user._id,
      title,
      description: `Sample task: ${title.toLowerCase()}.`,
      status: statuses[i % 3],
      priority: priorities[(i + 1) % 3],
      dueDate: new Date(Date.UTC(2027, 0, 4 + i * 2)),
    }))
  );

  console.log(`Demo login: ${email} / ${password}`);
}

// Runs only when called directly (npm run seed), not when imported
if (process.argv[1]?.endsWith('seed.js')) {
  await mongoose.connect(config.mongoUri);
  await seed();
  await mongoose.disconnect();
}
