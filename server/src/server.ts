import * as dotenv from 'dotenv';
dotenv.config({ override: true });

import app from './app';
import { connectDB } from './config/db';

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`CryptoPilot server is running on port ${PORT}`);
  });
}).catch((error) => {
  console.error('Failed to initialize database connection:', error);
  process.exit(1);
});
