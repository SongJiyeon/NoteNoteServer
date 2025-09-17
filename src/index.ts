import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import { initializeDatabase } from './config/database';

// Routes
import conferenceRoutes from './routes/conferences';
import sessionRoutes from './routes/sessions';
import noteRoutes from './routes/notes';
import reportRoutes from './routes/reports';
import scraperRoutes from './routes/scraper';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const API_VERSION = process.env.API_VERSION || 'v1';

// Security middleware
app.use(helmet());
app.use(compression());

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Initialize database
initializeDatabase();

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: API_VERSION
  });
});

// API routes
app.use(`/api/${API_VERSION}/conferences`, conferenceRoutes);
app.use(`/api/${API_VERSION}/sessions`, sessionRoutes);
app.use(`/api/${API_VERSION}/notes`, noteRoutes);
app.use(`/api/${API_VERSION}/reports`, reportRoutes);
app.use(`/api/${API_VERSION}/scraper`, scraperRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'NoteNote API Server',
    version: API_VERSION,
    endpoints: {
      health: '/health',
      conferences: `/api/${API_VERSION}/conferences`,
      sessions: `/api/${API_VERSION}/sessions`,
      notes: `/api/${API_VERSION}/notes`,
      reports: `/api/${API_VERSION}/reports`,
      scraper: `/api/${API_VERSION}/scraper`
    },
    documentation: 'https://github.com/your-repo/notenote-server'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Global error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);

  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 NoteNote API Server running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 API Base URL: http://localhost:${PORT}/api/${API_VERSION}`);
  console.log(`❤️  Health Check: http://localhost:${PORT}/health`);
});

export default app;