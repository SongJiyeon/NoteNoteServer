import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';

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

// In-memory data store for testing
const mockData = {
  conferences: [
    {
      id: '1',
      name: 'WWDC 2024',
      location: 'Cupertino, CA',
      startDate: '2024-06-10T09:00:00.000Z',
      endDate: '2024-06-14T18:00:00.000Z',
      website: 'https://developer.apple.com/wwdc24/',
      createdAt: '2024-06-01T00:00:00.000Z',
      updatedAt: '2024-06-01T00:00:00.000Z'
    }
  ],
  sessions: [
    {
      id: '1',
      conferenceId: '1',
      title: 'What\'s New in SwiftUI',
      speaker: 'Apple Engineering',
      track: 'SwiftUI',
      room: 'Hall A',
      startTime: '2024-06-10T10:00:00.000Z',
      endTime: '2024-06-10T11:00:00.000Z',
      description: 'Latest updates and features in SwiftUI',
      createdAt: '2024-06-01T00:00:00.000Z',
      updatedAt: '2024-06-01T00:00:00.000Z'
    }
  ],
  notes: [
    {
      id: '1',
      sessionId: '1',
      content: 'SwiftUI now supports better animations',
      noteType: 'text',
      timestamp: '2024-06-10T10:15:00.000Z',
      isImportant: true,
      keywords: ['SwiftUI', 'animations'],
      createdAt: '2024-06-10T10:15:00.000Z',
      updatedAt: '2024-06-10T10:15:00.000Z'
    }
  ],
  reports: []
};

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: API_VERSION
  });
});

// Root endpoint
app.get('/', (req: Request, res: Response) => {
  res.json({
    message: 'NoteNote API Server',
    version: API_VERSION,
    endpoints: {
      health: '/health',
      conferences: `/api/${API_VERSION}/conferences`,
      sessions: `/api/${API_VERSION}/sessions`,
      notes: `/api/${API_VERSION}/notes`,
      reports: `/api/${API_VERSION}/reports`
    },
    documentation: 'https://github.com/your-repo/notenote-server'
  });
});

// API Routes

// Conferences
app.get(`/api/${API_VERSION}/conferences`, (req: Request, res: Response) => {
  res.json({
    success: true,
    data: mockData.conferences
  });
});

app.get(`/api/${API_VERSION}/conferences/:id`, (req: Request, res: Response) => {
  const { id } = req.params;
  const conference = mockData.conferences.find(c => c.id === id);

  if (!conference) {
    return res.status(404).json({
      success: false,
      error: 'Conference not found'
    });
  }

  res.json({
    success: true,
    data: conference
  });
});

// Sessions
app.get(`/api/${API_VERSION}/sessions`, (req: Request, res: Response) => {
  const { conferenceId } = req.query;

  let sessions = mockData.sessions;

  if (conferenceId) {
    sessions = sessions.filter(s => s.conferenceId === conferenceId);
  }

  res.json({
    success: true,
    data: sessions
  });
});

app.get(`/api/${API_VERSION}/sessions/:id`, (req: Request, res: Response) => {
  const { id } = req.params;
  const session = mockData.sessions.find(s => s.id === id);

  if (!session) {
    return res.status(404).json({
      success: false,
      error: 'Session not found'
    });
  }

  res.json({
    success: true,
    data: session
  });
});

// Notes
app.get(`/api/${API_VERSION}/notes`, (req: Request, res: Response) => {
  const { sessionId } = req.query;

  if (!sessionId) {
    return res.status(400).json({
      success: false,
      error: 'Please provide sessionId'
    });
  }

  const notes = mockData.notes.filter(n => n.sessionId === sessionId);

  res.json({
    success: true,
    data: notes
  });
});

app.post(`/api/${API_VERSION}/notes`, (req: Request, res: Response) => {
  const { sessionId, content, noteType = 'text', isImportant = false } = req.body;

  if (!sessionId || !content) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: sessionId, content'
    });
  }

  const note = {
    id: (mockData.notes.length + 1).toString(),
    sessionId,
    content,
    noteType,
    timestamp: new Date().toISOString(),
    isImportant,
    keywords: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  mockData.notes.push(note);

  res.status(201).json({
    success: true,
    data: note,
    message: 'Note created successfully'
  });
});

// Real scraper endpoint
app.post(`/api/${API_VERSION}/scraper/preview`, async (req: Request, res: Response) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({
      success: false,
      error: 'Missing required field: url'
    });
  }

  try {
    // Validate URL format
    new URL(url);

    console.log(`Scraping conference data from: ${url}`);

    // Import scraping service
    const { ScrapingService } = await import('./services/scrapingService');
    const scrapingResult = await ScrapingService.scrapeConferenceData(url);

    res.json({
      success: true,
      data: {
        conference: scrapingResult.conference,
        sessions: scrapingResult.sessions.slice(0, 10), // Limit preview to 10 sessions
        totalSessions: scrapingResult.sessions.length,
        errors: scrapingResult.errors
      },
      message: `Found ${scrapingResult.sessions.length} sessions`
    });

  } catch (error) {
    console.error('Error in scraping endpoint:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to scrape conference data',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// 404 handler
app.use('*', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Global error handler
app.use((err: Error, req: Request, res: Response, next: any) => {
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