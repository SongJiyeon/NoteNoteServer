import { Router } from 'express';
import { ScrapingService } from '../services/scrapingService';
import { ConferenceService } from '../services/conferenceService';
import { SessionService } from '../services/sessionService';
import { ApiResponse, ConferenceData } from '../types';

const router = Router();

// POST /api/scraper/scrape - Scrape conference data from URL
router.post('/scrape', async (req, res) => {
  try {
    const { url, saveToDatabase = false } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: url'
      } as ApiResponse<null>);
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return res.status(400).json({
        success: false,
        error: 'Invalid URL format'
      } as ApiResponse<null>);
    }

    console.log(`Scraping conference data from: ${url}`);
    const scrapingResult = await ScrapingService.scrapeConferenceData(url);

    if (scrapingResult.errors && scrapingResult.errors.length > 0) {
      console.warn('Scraping warnings:', scrapingResult.errors);
    }

    let responseData: any = scrapingResult;

    // Optionally save to database
    if (saveToDatabase && scrapingResult.conference.name) {
      try {
        // Create conference
        const conferenceData = {
          name: scrapingResult.conference.name,
          location: scrapingResult.conference.location || 'TBD',
          startDate: scrapingResult.conference.startDate || new Date().toISOString(),
          endDate: scrapingResult.conference.endDate || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          website: scrapingResult.conference.website,
          description: scrapingResult.conference.description
        };

        const conference = ConferenceService.createConference(conferenceData);

        // Create sessions
        const sessions = [];
        for (const sessionData of scrapingResult.sessions) {
          if (sessionData.title && sessionData.speaker) {
            try {
              const session = SessionService.createSession({
                conferenceId: conference.id,
                title: sessionData.title,
                speaker: sessionData.speaker,
                track: sessionData.track,
                room: sessionData.room,
                startTime: sessionData.startTime || new Date().toISOString(),
                endTime: sessionData.endTime || new Date(Date.now() + 60 * 60 * 1000).toISOString(),
                description: sessionData.description,
                tags: sessionData.tags
              });
              sessions.push(session);
            } catch (error) {
              console.warn('Failed to create session:', sessionData.title, error);
            }
          }
        }

        responseData = {
          ...scrapingResult,
          saved: true,
          conference,
          sessions
        };

        console.log(`Saved conference "${conference.name}" with ${sessions.length} sessions`);
      } catch (error) {
        console.error('Error saving scraped data:', error);
        responseData = {
          ...scrapingResult,
          saved: false,
          saveError: 'Failed to save data to database'
        };
      }
    }

    res.json({
      success: true,
      data: responseData,
      message: `Successfully scraped ${scrapingResult.sessions.length} sessions from ${scrapingResult.conference.name || 'conference'}`
    } as ApiResponse<any>);

  } catch (error) {
    console.error('Error in scraping endpoint:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to scrape conference data',
      message: error instanceof Error ? error.message : 'Unknown error'
    } as ApiResponse<null>);
  }
});

// POST /api/scraper/preview - Preview scraped data without saving
router.post('/preview', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: url'
      } as ApiResponse<null>);
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return res.status(400).json({
        success: false,
        error: 'Invalid URL format'
      } as ApiResponse<null>);
    }

    console.log(`Previewing conference data from: ${url}`);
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
    } as ApiResponse<any>);

  } catch (error) {
    console.error('Error in preview endpoint:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to preview conference data',
      message: error instanceof Error ? error.message : 'Unknown error'
    } as ApiResponse<null>);
  }
});

// GET /api/scraper/status - Get scraping service status
router.get('/status', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'operational',
      features: [
        'Conference basic info extraction',
        'Session schedule parsing',
        'Speaker and track information',
        'Time and location details',
        'Automatic data saving'
      ],
      supportedFormats: [
        'HTML conference websites',
        'Schedule tables',
        'Session lists',
        'Event pages'
      ],
      limitations: [
        'Requires public URLs',
        'JavaScript-rendered content may not be captured',
        '10 second timeout per request',
        'Maximum 100 sessions per conference'
      ]
    }
  } as ApiResponse<any>);
});

export default router;