import express from 'express';
import cors from 'cors';
import apiRouter from './routes/api';

const app = express();

// Middleware
app.use(cors({
  origin: '*', // Allow connections from Vite frontend development port
  credentials: true
}));
app.use(express.json());

// Routes
app.use('/api', apiRouter);

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ message: 'CryptoPilot API is live and operational.' });
});

export default app;
