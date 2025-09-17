import { JSONFilePreset } from 'lowdb/node';
import path from 'path';
import fs from 'fs';

// Database schema
interface Database {
  conferences: any[];
  sessions: any[];
  notes: any[];
  reports: any[];
}

const dbPath = process.env.DATABASE_URL || './data/notenote.json';
const dbDir = path.dirname(dbPath);

// Ensure database directory exists
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Default data
const defaultData: Database = {
  conferences: [],
  sessions: [],
  notes: [],
  reports: []
};

// Database instance (will be initialized asynchronously)
let db: any;

export async function initializeDatabase() {
  console.log('Initializing database with JSON file storage...');
  console.log(`Database path: ${dbPath}`);

  // Initialize database
  db = await JSONFilePreset(dbPath, defaultData);

  // Log current data counts
  console.log(`Database initialized: ${db.data.conferences.length} conferences, ${db.data.sessions.length} sessions, ${db.data.notes.length} notes, ${db.data.reports.length} reports`);

  return db;
}

export function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

// Helper functions for common operations
export const dbHelpers = {
  // Generate unique ID
  generateId: () => Date.now().toString() + Math.random().toString(36).substr(2, 9),

  // Get timestamp
  getTimestamp: () => new Date().toISOString(),

  // Save changes
  save: async () => {
    const database = getDb();
    await database.write();
  }
};