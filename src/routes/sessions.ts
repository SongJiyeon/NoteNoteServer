import { Router } from 'express';
import { SessionService } from '../services/sessionService';
import { ApiResponse, Session } from '../types';

const router = Router();

// GET /api/sessions - Get all sessions with optional filters
router.get('/', (req, res) => {
  try {
    const { conferenceId, startTime, endTime, query, current, upcoming } = req.query;

    let sessions: Session[] = [];

    if (current === 'true') {
      sessions = SessionService.getCurrentSessions();
    } else if (upcoming === 'true') {
      const hours = parseInt(req.query.hours as string) || 2;
      sessions = SessionService.getUpcomingSessions(hours);
    } else if (query) {
      sessions = SessionService.searchSessions(query as string, conferenceId as string);
    } else if (startTime && endTime) {
      sessions = SessionService.getSessionsByTimeRange(
        startTime as string,
        endTime as string,
        conferenceId as string
      );
    } else if (conferenceId) {
      sessions = SessionService.getSessionsByConference(conferenceId as string);
    } else {
      return res.status(400).json({
        success: false,
        error: 'Please provide conferenceId, time range, or search query'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      data: sessions
    } as ApiResponse<Session[]>);
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// GET /api/sessions/:id - Get session by ID
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const session = SessionService.getSessionById(id);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Session not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      data: session
    } as ApiResponse<Session>);
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// POST /api/sessions - Create new session
router.post('/', (req, res) => {
  try {
    const sessionData = req.body;

    // Validate required fields
    const requiredFields = ['conferenceId', 'title', 'speaker', 'startTime', 'endTime'];
    for (const field of requiredFields) {
      if (!sessionData[field]) {
        return res.status(400).json({
          success: false,
          error: `Missing required field: ${field}`
        } as ApiResponse<null>);
      }
    }

    const session = SessionService.createSession(sessionData);

    res.status(201).json({
      success: true,
      data: session,
      message: 'Session created successfully'
    } as ApiResponse<Session>);
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// PUT /api/sessions/:id - Update session
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const session = SessionService.updateSession(id, updates);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Session not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      data: session,
      message: 'Session updated successfully'
    } as ApiResponse<Session>);
  } catch (error) {
    console.error('Error updating session:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// DELETE /api/sessions/:id - Delete session
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const deleted = SessionService.deleteSession(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Session not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      message: 'Session deleted successfully'
    } as ApiResponse<null>);
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

export default router;