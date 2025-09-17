# NoteNote Server

Backend API for the NoteNote conference note-taking application.

## Features

- 📅 **Conference Management** - Create, read, update, delete conferences
- 🎯 **Session Management** - Manage conference sessions with detailed metadata
- 📝 **Note Taking** - Store and retrieve notes with different types (text, quote, action, code, question)
- 📊 **Report Generation** - Automatically generate reports from session notes
- 🕷️ **Web Scraping** - Extract conference and session data from websites
- 💾 **SQLite Database** - Local database with full ACID compliance
- 🚀 **TypeScript** - Full type safety and modern development

## API Endpoints

### Conferences
- `GET /api/v1/conferences` - Get all conferences
- `GET /api/v1/conferences/:id` - Get conference by ID
- `POST /api/v1/conferences` - Create new conference
- `PUT /api/v1/conferences/:id` - Update conference
- `DELETE /api/v1/conferences/:id` - Delete conference

### Sessions
- `GET /api/v1/sessions` - Get sessions (with filters)
- `GET /api/v1/sessions/:id` - Get session by ID
- `POST /api/v1/sessions` - Create new session
- `PUT /api/v1/sessions/:id` - Update session
- `DELETE /api/v1/sessions/:id` - Delete session

### Notes
- `GET /api/v1/notes` - Get notes (with filters)
- `GET /api/v1/notes/:id` - Get note by ID
- `GET /api/v1/notes/stats/:sessionId` - Get note statistics
- `POST /api/v1/notes` - Create new note
- `PUT /api/v1/notes/:id` - Update note
- `DELETE /api/v1/notes/:id` - Delete note

### Reports
- `GET /api/v1/reports` - Get reports for a session
- `GET /api/v1/reports/:id` - Get report by ID
- `POST /api/v1/reports` - Create new report
- `POST /api/v1/reports/generate` - Auto-generate report from notes
- `PUT /api/v1/reports/:id` - Update report
- `DELETE /api/v1/reports/:id` - Delete report

### Web Scraper
- `POST /api/v1/scraper/scrape` - Scrape conference data from URL
- `POST /api/v1/scraper/preview` - Preview scraped data
- `GET /api/v1/scraper/status` - Get scraper status

## Quick Start

### Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **The server will be running at:**
   - API: http://localhost:3001/api/v1
   - Health check: http://localhost:3001/health

### Production Build

1. **Build the project:**
   ```bash
   npm run build
   ```

2. **Start production server:**
   ```bash
   npm start
   ```

### Deploy to Vercel

1. **Build for Vercel:**
   ```bash
   npm run vercel-build
   ```

2. **Deploy:**
   ```bash
   vercel deploy
   ```

## Environment Variables

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Database
DATABASE_URL=./data/notenote.db

# API Configuration
API_VERSION=v1
CORS_ORIGIN=http://localhost:3000

# External Services
CONFERENCE_SCRAPER_TIMEOUT=10000
MAX_SESSIONS_PER_CONFERENCE=100

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Database Schema

The application uses SQLite with the following main tables:

- **conferences** - Conference information
- **sessions** - Session details linked to conferences
- **notes** - Individual notes linked to sessions
- **reports** - Generated reports for sessions

## Example Usage

### Creating a Conference

```bash
curl -X POST http://localhost:3001/api/v1/conferences \
  -H "Content-Type: application/json" \
  -d '{
    "name": "WWDC 2024",
    "location": "Cupertino, CA",
    "startDate": "2024-06-10T09:00:00.000Z",
    "endDate": "2024-06-14T18:00:00.000Z",
    "website": "https://developer.apple.com/wwdc24/"
  }'
```

### Scraping Conference Data

```bash
curl -X POST http://localhost:3001/api/v1/scraper/scrape \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example-conference.com/schedule",
    "saveToDatabase": true
  }'
```

### Creating a Note

```bash
curl -X POST http://localhost:3001/api/v1/notes \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "session-id-here",
    "content": "This is an important insight",
    "noteType": "text",
    "timestamp": "2024-06-10T10:30:00.000Z",
    "isImportant": true,
    "keywords": ["insight", "important"]
  }'
```

### Generating a Report

```bash
curl -X POST http://localhost:3001/api/v1/reports/generate \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "session-id-here"
  }'
```

## Development

### Project Structure

```
src/
├── config/           # Configuration files
│   └── database.ts   # Database setup and schema
├── routes/           # Express route handlers
│   ├── conferences.ts
│   ├── sessions.ts
│   ├── notes.ts
│   ├── reports.ts
│   └── scraper.ts
├── services/         # Business logic
│   ├── conferenceService.ts
│   ├── sessionService.ts
│   ├── noteService.ts
│   ├── reportService.ts
│   └── scrapingService.ts
├── types/            # TypeScript type definitions
│   └── index.ts
└── index.ts          # Main server file
```

### Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm test` - Run tests
- `npm run vercel-build` - Build for Vercel deployment

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.