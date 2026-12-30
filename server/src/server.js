import mongoose from 'mongoose';
import { createApp } from './app.js';
import { config } from './config.js';

if (!config.mongoUri || !config.jwtSecret) {
  console.error('MONGODB_URI and JWT_SECRET must be set. See .env.example.');
  process.exit(1);
}

await mongoose.connect(config.mongoUri);
createApp().listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});
