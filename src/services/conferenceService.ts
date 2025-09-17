import { db } from '../config/database';
import { Conference, Session, ConferenceData } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class ConferenceService {
  // Get all conferences
  static getAllConferences(): Conference[] {
    const stmt = db.prepare(`
      SELECT
        id, name, location, start_date as startDate, end_date as endDate,
        website, description, created_at as createdAt, updated_at as updatedAt
      FROM conferences
      ORDER BY start_date DESC
    `);
    return stmt.all() as Conference[];
  }

  // Get conference by ID
  static getConferenceById(id: string): Conference | null {
    const stmt = db.prepare(`
      SELECT
        id, name, location, start_date as startDate, end_date as endDate,
        website, description, created_at as createdAt, updated_at as updatedAt
      FROM conferences
      WHERE id = ?
    `);
    return stmt.get(id) as Conference | null;
  }

  // Create new conference
  static createConference(conferenceData: Omit<Conference, 'id' | 'createdAt' | 'updatedAt'>): Conference {
    const id = uuidv4();
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO conferences (id, name, location, start_date, end_date, website, description, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      conferenceData.name,
      conferenceData.location,
      conferenceData.startDate,
      conferenceData.endDate,
      conferenceData.website || null,
      conferenceData.description || null,
      now,
      now
    );

    return this.getConferenceById(id)!;
  }

  // Update conference
  static updateConference(id: string, updates: Partial<Conference>): Conference | null {
    const conference = this.getConferenceById(id);
    if (!conference) return null;

    const now = new Date().toISOString();
    const stmt = db.prepare(`
      UPDATE conferences
      SET name = ?, location = ?, start_date = ?, end_date = ?,
          website = ?, description = ?, updated_at = ?
      WHERE id = ?
    `);

    stmt.run(
      updates.name || conference.name,
      updates.location || conference.location,
      updates.startDate || conference.startDate,
      updates.endDate || conference.endDate,
      updates.website !== undefined ? updates.website : conference.website,
      updates.description !== undefined ? updates.description : conference.description,
      now,
      id
    );

    return this.getConferenceById(id);
  }

  // Delete conference
  static deleteConference(id: string): boolean {
    const stmt = db.prepare('DELETE FROM conferences WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // Get conference with sessions
  static getConferenceWithSessions(conferenceId: string): ConferenceData | null {
    const conference = this.getConferenceById(conferenceId);
    if (!conference) return null;

    const sessionsStmt = db.prepare(`
      SELECT
        id, conference_id as conferenceId, title, speaker, track, room,
        start_time as startTime, end_time as endTime, description,
        tags, created_at as createdAt, updated_at as updatedAt
      FROM sessions
      WHERE conference_id = ?
      ORDER BY start_time ASC
    `);

    const sessions = sessionsStmt.all(conferenceId).map((session: { tags: string; }) => ({
      ...session,
      tags: session.tags ? JSON.parse(session.tags) : []
    })) as Session[];

    return { conference, sessions };
  }

  // Search conferences
  static searchConferences(query: string): Conference[] {
    const stmt = db.prepare(`
      SELECT
        id, name, location, start_date as startDate, end_date as endDate,
        website, description, created_at as createdAt, updated_at as updatedAt
      FROM conferences
      WHERE name LIKE ? OR location LIKE ? OR description LIKE ?
      ORDER BY start_date DESC
    `);

    const searchTerm = `%${query}%`;
    return stmt.all(searchTerm, searchTerm, searchTerm) as Conference[];
  }
}