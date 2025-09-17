import { Router } from 'express';
import { ConferenceService } from '../services/conferenceService';
import { ApiResponse, Conference, ConferenceData } from '../types';

const router = Router();

// GET /api/conferences - Get all conferences
router.get('/', (req, res) => {
  try {
    const { query } = req.query;

    let conferences: Conference[] = [];

    if (query) {
      conferences = ConferenceService.searchConferences(query as string);
    } else {
      conferences = ConferenceService.getAllConferences();
    }

    res.json({
      success: true,
      data: conferences
    } as ApiResponse<Conference[]>);
  } catch (error) {
    console.error('Error fetching conferences:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// GET /api/conferences/:id - Get conference by ID
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { includeSessions } = req.query;

    if (includeSessions === 'true') {
      const conferenceData = ConferenceService.getConferenceWithSessions(id);

      if (!conferenceData) {
        return res.status(404).json({
          success: false,
          error: 'Conference not found'
        } as ApiResponse<null>);
      }

      res.json({
        success: true,
        data: conferenceData
      } as ApiResponse<ConferenceData>);
    } else {
      const conference = ConferenceService.getConferenceById(id);

      if (!conference) {
        return res.status(404).json({
          success: false,
          error: 'Conference not found'
        } as ApiResponse<null>);
      }

      res.json({
        success: true,
        data: conference
      } as ApiResponse<Conference>);
    }
  } catch (error) {
    console.error('Error fetching conference:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// POST /api/conferences - Create new conference
router.post('/', (req, res) => {
  try {
    const conferenceData = req.body;

    // Validate required fields
    const requiredFields = ['name', 'location', 'startDate', 'endDate'];
    for (const field of requiredFields) {
      if (!conferenceData[field]) {
        return res.status(400).json({
          success: false,
          error: `Missing required field: ${field}`
        } as ApiResponse<null>);
      }
    }

    // Validate dates
    const startDate = new Date(conferenceData.startDate);
    const endDate = new Date(conferenceData.endDate);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format. Use ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)'
      } as ApiResponse<null>);
    }

    if (endDate <= startDate) {
      return res.status(400).json({
        success: false,
        error: 'End date must be after start date'
      } as ApiResponse<null>);
    }

    const conference = ConferenceService.createConference(conferenceData);

    res.status(201).json({
      success: true,
      data: conference,
      message: 'Conference created successfully'
    } as ApiResponse<Conference>);
  } catch (error) {
    console.error('Error creating conference:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// PUT /api/conferences/:id - Update conference
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Validate dates if provided
    if (updates.startDate || updates.endDate) {
      const conference = ConferenceService.getConferenceById(id);
      if (!conference) {
        return res.status(404).json({
          success: false,
          error: 'Conference not found'
        } as ApiResponse<null>);
      }

      const startDate = new Date(updates.startDate || conference.startDate);
      const endDate = new Date(updates.endDate || conference.endDate);

      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return res.status(400).json({
          success: false,
          error: 'Invalid date format. Use ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)'
        } as ApiResponse<null>);
      }

      if (endDate <= startDate) {
        return res.status(400).json({
          success: false,
          error: 'End date must be after start date'
        } as ApiResponse<null>);
      }
    }

    const conference = ConferenceService.updateConference(id, updates);

    if (!conference) {
      return res.status(404).json({
        success: false,
        error: 'Conference not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      data: conference,
      message: 'Conference updated successfully'
    } as ApiResponse<Conference>);
  } catch (error) {
    console.error('Error updating conference:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// DELETE /api/conferences/:id - Delete conference
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const deleted = ConferenceService.deleteConference(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Conference not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      message: 'Conference deleted successfully'
    } as ApiResponse<null>);
  } catch (error) {
    console.error('Error deleting conference:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

export default router;