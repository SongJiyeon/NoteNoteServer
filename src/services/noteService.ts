import { getDb, dbHelpers } from '../config/database';
import { Note } from '../types';

export class NoteService {
  // Get all notes for a session
  static getNotesBySession(sessionId: string, userId?: string): Note[] {
    const db = getDb();
    let notes = db.data.notes.filter((note: any) => note.sessionId === sessionId);

    if (userId) {
      notes = notes.filter((note: any) => note.userId === userId || note.userId === null);
    }

    return notes.sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  // Get note by ID
  static getNoteById(id: string): Note | null {
    const note = db.data.notes.find((note: any) => note.id === id);
    return note || null;
  }

  // Create new note
  static createNote(noteData: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>): Note {
    const now = dbHelpers.getTimestamp();
    const note: Note = {
      id: dbHelpers.generateId(),
      ...noteData,
      createdAt: now,
      updatedAt: now
    };

    db.data.notes.push(note);
    dbHelpers.save();

    return note;
  }

  // Update note
  static updateNote(id: string, updates: Partial<Note>): Note | null {
    const noteIndex = db.data.notes.findIndex((note: any) => note.id === id);
    if (noteIndex === -1) return null;

    const now = dbHelpers.getTimestamp();
    const updatedNote = {
      ...db.data.notes[noteIndex],
      ...updates,
      updatedAt: now
    };

    db.data.notes[noteIndex] = updatedNote;
    dbHelpers.save();

    return updatedNote;
  }

  // Delete note
  static deleteNote(id: string): boolean {
    const noteIndex = db.data.notes.findIndex((note: any) => note.id === id);
    if (noteIndex === -1) return false;

    db.data.notes.splice(noteIndex, 1);
    dbHelpers.save();

    return true;
  }

  // Get notes by type
  static getNotesByType(sessionId: string, noteType: string): Note[] {
    return db.data.notes
      .filter((note: any) => note.sessionId === sessionId && note.noteType === noteType)
      .sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  // Get important notes
  static getImportantNotes(sessionId: string): Note[] {
    return db.data.notes
      .filter((note: any) => note.sessionId === sessionId && note.isImportant)
      .sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  // Search notes
  static searchNotes(query: string, sessionId?: string): Note[] {
    let notes = db.data.notes.filter((note: any) =>
      note.content.toLowerCase().includes(query.toLowerCase())
    );

    if (sessionId) {
      notes = notes.filter((note: any) => note.sessionId === sessionId);
    }

    return notes.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  // Get notes by time range
  static getNotesByTimeRange(sessionId: string, startTime: string, endTime: string): Note[] {
    return db.data.notes
      .filter((note: any) => {
        const noteTime = new Date(note.timestamp).getTime();
        const start = new Date(startTime).getTime();
        const end = new Date(endTime).getTime();
        return note.sessionId === sessionId && noteTime >= start && noteTime <= end;
      })
      .sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  // Get note statistics for a session
  static getSessionNoteStats(sessionId: string): {
    total: number;
    byType: Record<string, number>;
    important: number;
    totalKeywords: number;
  } {
    const sessionNotes = db.data.notes.filter((note: any) => note.sessionId === sessionId);

    const total = sessionNotes.length;
    const important = sessionNotes.filter((note: any) => note.isImportant).length;

    const byType: Record<string, number> = {};
    let totalKeywords = 0;

    sessionNotes.forEach((note: any) => {
      // Count by type
      byType[note.noteType] = (byType[note.noteType] || 0) + 1;

      // Count keywords
      if (note.keywords && Array.isArray(note.keywords)) {
        totalKeywords += note.keywords.length;
      }
    });

    return { total, byType, important, totalKeywords };
  }
}