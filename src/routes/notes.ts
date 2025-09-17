import { Router, Request, Response } from 'express';
import { NoteService } from '../services/noteService';
import { ApiResponse, Note } from '../types';

const router = Router();

// GET /api/notes - Get notes with optional filters
router.get('/', (req: Request, res: Response) => {
  try {
    const { sessionId, userId, noteType, important, query, startTime, endTime } = req.query;

    if (!sessionId && !query) {
      return res.status(400).json({
        success: false,
        error: 'Please provide sessionId or search query'
      } as ApiResponse<null>);
    }

    let notes: Note[] = [];

    if (query) {
      notes = NoteService.searchNotes(query as string, sessionId as string);
    } else if (sessionId) {
      if (noteType) {
        notes = NoteService.getNotesByType(sessionId as string, noteType as string);
      } else if (important === 'true') {
        notes = NoteService.getImportantNotes(sessionId as string);
      } else if (startTime && endTime) {
        notes = NoteService.getNotesByTimeRange(
          sessionId as string,
          startTime as string,
          endTime as string
        );
      } else {
        notes = NoteService.getNotesBySession(sessionId as string, userId as string);
      }
    }

    res.json({
      success: true,
      data: notes
    } as ApiResponse<Note[]>);
  } catch (error) {
    console.error('Error fetching notes:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// GET /api/notes/:id - Get note by ID
router.get('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const note = NoteService.getNoteById(id);

    if (!note) {
      return res.status(404).json({
        success: false,
        error: 'Note not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      data: note
    } as ApiResponse<Note>);
  } catch (error) {
    console.error('Error fetching note:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// GET /api/notes/stats/:sessionId - Get note statistics for a session
router.get('/stats/:sessionId', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const stats = NoteService.getSessionNoteStats(sessionId);

    res.json({
      success: true,
      data: stats
    } as ApiResponse<any>);
  } catch (error) {
    console.error('Error fetching note stats:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// POST /api/notes - Create new note
router.post('/', (req: Request, res: Response) => {
  try {
    const noteData = req.body;

    // Validate required fields
    const requiredFields = ['sessionId', 'content', 'noteType', 'timestamp'];
    for (const field of requiredFields) {
      if (noteData[field] === undefined || noteData[field] === null) {
        return res.status(400).json({
          success: false,
          error: `Missing required field: ${field}`
        } as ApiResponse<null>);
      }
    }

    // Validate note type
    const validNoteTypes = ['text', 'quote', 'action', 'code', 'question'];
    if (!validNoteTypes.includes(noteData.noteType)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid note type. Must be one of: ' + validNoteTypes.join(', ')
      } as ApiResponse<null>);
    }

    // Set defaults
    if (noteData.isImportant === undefined) {
      noteData.isImportant = false;
    }

    const note = NoteService.createNote(noteData);

    res.status(201).json({
      success: true,
      data: note,
      message: 'Note created successfully'
    } as ApiResponse<Note>);
  } catch (error) {
    console.error('Error creating note:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// PUT /api/notes/:id - Update note
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Validate note type if provided
    if (updates.noteType) {
      const validNoteTypes = ['text', 'quote', 'action', 'code', 'question'];
      if (!validNoteTypes.includes(updates.noteType)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid note type. Must be one of: ' + validNoteTypes.join(', ')
        } as ApiResponse<null>);
      }
    }

    const note = NoteService.updateNote(id, updates);

    if (!note) {
      return res.status(404).json({
        success: false,
        error: 'Note not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      data: note,
      message: 'Note updated successfully'
    } as ApiResponse<Note>);
  } catch (error) {
    console.error('Error updating note:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// DELETE /api/notes/:id - Delete note
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const deleted = NoteService.deleteNote(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Note not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      message: 'Note deleted successfully'
    } as ApiResponse<null>);
  } catch (error) {
    console.error('Error deleting note:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

export default router;