import { db } from '../config/database';
import { Session } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class SessionService {
  // Get all sessions for a conference
  static getSessionsByConference(conferenceId: string): Session[] {
    const stmt = db.prepare(`
      SELECT
        id, conference_id as conferenceId, title, speaker, track, room,
        start_time as startTime, end_time as endTime, description,
        tags, created_at as createdAt, updated_at as updatedAt
      FROM sessions
      WHERE conference_id = ?
      ORDER BY start_time ASC
    `);

    return stmt.all(conferenceId).map(session => ({
      ...session,
      tags: session.tags ? JSON.parse(session.tags) : []
    })) as Session[];
  }

  // Get session by ID
  static getSessionById(id: string): Session | null {
    const stmt = db.prepare(`
      SELECT
        id, conference_id as conferenceId, title, speaker, track, room,
        start_time as startTime, end_time as endTime, description,
        tags, created_at as createdAt, updated_at as updatedAt
      FROM sessions
      WHERE id = ?
    `);

    const session = stmt.get(id);
    if (!session) return null;

    return {
      ...session,
      tags: session.tags ? JSON.parse(session.tags) : []
    } as Session;
  }

  // Create new session
  static createSession(sessionData: Omit<Session, 'id' | 'createdAt' | 'updatedAt'>): Session {
    const id = uuidv4();
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO sessions (
        id, conference_id, title, speaker, track, room,
        start_time, end_time, description, tags, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      sessionData.conferenceId,
      sessionData.title,
      sessionData.speaker,
      sessionData.track || null,
      sessionData.room || null,
      sessionData.startTime,
      sessionData.endTime,
      sessionData.description || null,
      sessionData.tags ? JSON.stringify(sessionData.tags) : null,
      now,
      now
    );

    return this.getSessionById(id)!;
  }

  // Update session
  static updateSession(id: string, updates: Partial<Session>): Session | null {
    const session = this.getSessionById(id);
    if (!session) return null;

    const now = new Date().toISOString();
    const stmt = db.prepare(`
      UPDATE sessions
      SET title = ?, speaker = ?, track = ?, room = ?,
          start_time = ?, end_time = ?, description = ?, tags = ?, updated_at = ?
      WHERE id = ?
    `);

    stmt.run(
      updates.title || session.title,
      updates.speaker || session.speaker,
      updates.track !== undefined ? updates.track : session.track,
      updates.room !== undefined ? updates.room : session.room,
      updates.startTime || session.startTime,
      updates.endTime || session.endTime,
      updates.description !== undefined ? updates.description : session.description,
      updates.tags !== undefined ? JSON.stringify(updates.tags) : JSON.stringify(session.tags),
      now,
      id
    );

    return this.getSessionById(id);
  }

  // Delete session
  static deleteSession(id: string): boolean {
    const stmt = db.prepare('DELETE FROM sessions WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // Get sessions by time range
  static getSessionsByTimeRange(startTime: string, endTime: string, conferenceId?: string): Session[] {
    let query = `
      SELECT
        id, conference_id as conferenceId, title, speaker, track, room,
        start_time as startTime, end_time as endTime, description,
        tags, created_at as createdAt, updated_at as updatedAt
      FROM sessions
      WHERE start_time >= ? AND end_time <= ?
    `;

    const params: any[] = [startTime, endTime];

    if (conferenceId) {
      query += ' AND conference_id = ?';
      params.push(conferenceId);
    }

    query += ' ORDER BY start_time ASC';

    const stmt = db.prepare(query);
    return stmt.all(...params).map(session => ({
      ...session,
      tags: session.tags ? JSON.parse(session.tags) : []
    })) as Session[];
  }

  // Get current/active sessions
  static getCurrentSessions(): Session[] {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      SELECT
        id, conference_id as conferenceId, title, speaker, track, room,
        start_time as startTime, end_time as endTime, description,
        tags, created_at as createdAt, updated_at as updatedAt
      FROM sessions
      WHERE start_time <= ? AND end_time >= ?
      ORDER BY start_time ASC
    `);

    return stmt.all(now, now).map(session => ({
      ...session,
      tags: session.tags ? JSON.parse(session.tags) : []
    })) as Session[];
  }

  // Get upcoming sessions
  static getUpcomingSessions(hours: number = 2): Session[] {
    const now = new Date();
    const future = new Date(now.getTime() + hours * 60 * 60 * 1000);

    const stmt = db.prepare(`
      SELECT
        id, conference_id as conferenceId, title, speaker, track, room,
        start_time as startTime, end_time as endTime, description,
        tags, created_at as createdAt, updated_at as updatedAt
      FROM sessions
      WHERE start_time >= ? AND start_time <= ?
      ORDER BY start_time ASC
    `);

    return stmt.all(now.toISOString(), future.toISOString()).map(session => ({
      ...session,
      tags: session.tags ? JSON.parse(session.tags) : []
    })) as Session[];
  }

  // Search sessions
  static searchSessions(query: string, conferenceId?: string): Session[] {
    let sql = `
      SELECT
        id, conference_id as conferenceId, title, speaker, track, room,
        start_time as startTime, end_time as endTime, description,
        tags, created_at as createdAt, updated_at as updatedAt
      FROM sessions
      WHERE (title LIKE ? OR speaker LIKE ? OR description LIKE ? OR track LIKE ?)
    `;

    const params: any[] = [`%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`];

    if (conferenceId) {
      sql += ' AND conference_id = ?';
      params.push(conferenceId);
    }

    sql += ' ORDER BY start_time ASC';

    const stmt = db.prepare(sql);
    return stmt.all(...params).map(session => ({
      ...session,
      tags: session.tags ? JSON.parse(session.tags) : []
    })) as Session[];
  }
}