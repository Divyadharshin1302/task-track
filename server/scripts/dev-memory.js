// Runs the API with a temporary in-memory MongoDB, for trying the app
// without installing a database. Data is lost when the process stops.
import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongo = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongo.getUri('task-tracker');
process.env.JWT_SECRET ||= randomBytes(32).toString('hex');

await import('../src/server.js');
const { seed } = await import('./seed.js');
await seed();
