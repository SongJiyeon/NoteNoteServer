import fetch from 'node-fetch';
import * as cheerio from 'cheerio';
import { Conference, Session, ScrapingResult } from '../types';

export class ScrapingService {
  private static readonly DEFAULT_TIMEOUT = 10000;

  // Main scraping function
  static async scrapeConferenceData(url: string): Promise<ScrapingResult> {
    try {
      const response = await fetch(url, {
        timeout: this.DEFAULT_TIMEOUT,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NoteNote/1.0; +https://notenote.app/bot)'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
      }

      const html = await response.text();
      const $ = cheerio.load(html);

      // Extract conference information
      const conference = this.extractConferenceInfo($, url);

      // Extract sessions
      const sessions = this.extractSessions($);

      return {
        conference,
        sessions,
        errors: []
      };
    } catch (error) {
      console.error('Scraping error:', error);
      return {
        conference: {},
        sessions: [],
        errors: [error instanceof Error ? error.message : 'Unknown scraping error']
      };
    }
  }

  // Extract conference basic information
  private static extractConferenceInfo($: cheerio.CheerioAPI, url: string): Partial<Conference> {
    const conference: Partial<Conference> = {
      website: url
    };

    // Try multiple selectors for conference name
    const nameSelectors = [
      'h1',
      '.conference-title',
      '.event-title',
      '[data-testid="conference-name"]',
      'title'
    ];

    for (const selector of nameSelectors) {
      const name = $(selector).first().text().trim();
      if (name && name.length > 0 && name.length < 200) {
        conference.name = name;
        break;
      }
    }

    // Try to extract location
    const locationSelectors = [
      '.location',
      '.venue',
      '.conference-location',
      '[data-testid="location"]',
      '.event-location'
    ];

    for (const selector of locationSelectors) {
      const location = $(selector).first().text().trim();
      if (location && location.length > 0) {
        conference.location = location;
        break;
      }
    }

    // Try to extract dates
    const dateSelectors = [
      '.date',
      '.dates',
      '.conference-dates',
      '.event-dates',
      '[data-testid="dates"]'
    ];

    for (const selector of dateSelectors) {
      const dateText = $(selector).first().text().trim();
      if (dateText) {
        const dates = this.parseDates(dateText);
        if (dates.startDate) conference.startDate = dates.startDate;
        if (dates.endDate) conference.endDate = dates.endDate;
        break;
      }
    }

    // Extract description
    const descSelectors = [
      '.description',
      '.conference-description',
      '.about',
      '.summary'
    ];

    for (const selector of descSelectors) {
      const description = $(selector).first().text().trim();
      if (description && description.length > 0) {
        conference.description = description.substring(0, 1000); // Limit length
        break;
      }
    }

    return conference;
  }

  // Extract session information
  private static extractSessions($: cheerio.CheerioAPI): Partial<Session>[] {
    const sessions: Partial<Session>[] = [];

    // Common session container selectors
    const sessionSelectors = [
      '.session',
      '.talk',
      '.presentation',
      '.schedule-item',
      '.agenda-item',
      '[data-testid="session"]'
    ];

    for (const selector of sessionSelectors) {
      $(selector).each((_, element) => {
        const session = this.extractSessionFromElement($, $(element));
        if (session.title) { // Only add if we found a title
          sessions.push(session);
        }
      });

      // If we found sessions, break out of the loop
      if (sessions.length > 0) break;
    }

    // Try alternative: look for schedule tables
    if (sessions.length === 0) {
      $('table').each((_, table) => {
        const tableSessions = this.extractSessionsFromTable($, $(table));
        sessions.push(...tableSessions);
      });
    }

    return sessions.slice(0, 100); // Limit to prevent abuse
  }

  // Extract session from individual element
  private static extractSessionFromElement($: cheerio.CheerioAPI, $element: cheerio.Cheerio): Partial<Session> {
    const session: Partial<Session> = {};

    // Title
    const titleSelectors = ['h2', 'h3', '.title', '.session-title', '.talk-title'];
    for (const selector of titleSelectors) {
      const title = $element.find(selector).first().text().trim();
      if (title) {
        session.title = title;
        break;
      }
    }

    // Speaker
    const speakerSelectors = ['.speaker', '.presenter', '.author', '.speaker-name'];
    for (const selector of speakerSelectors) {
      const speaker = $element.find(selector).first().text().trim();
      if (speaker) {
        session.speaker = speaker;
        break;
      }
    }

    // Time
    const timeSelectors = ['.time', '.session-time', '.schedule-time'];
    for (const selector of timeSelectors) {
      const timeText = $element.find(selector).first().text().trim();
      if (timeText) {
        const times = this.parseTime(timeText);
        if (times.startTime) session.startTime = times.startTime;
        if (times.endTime) session.endTime = times.endTime;
        break;
      }
    }

    // Track/Room
    const trackSelectors = ['.track', '.room', '.location'];
    for (const selector of trackSelectors) {
      const track = $element.find(selector).first().text().trim();
      if (track) {
        if (track.toLowerCase().includes('room') || track.toLowerCase().includes('hall')) {
          session.room = track;
        } else {
          session.track = track;
        }
        break;
      }
    }

    // Description
    const descSelectors = ['.description', '.abstract', '.summary'];
    for (const selector of descSelectors) {
      const description = $element.find(selector).first().text().trim();
      if (description) {
        session.description = description.substring(0, 500);
        break;
      }
    }

    return session;
  }

  // Extract sessions from table format
  private static extractSessionsFromTable($: cheerio.CheerioAPI, $table: cheerio.Cheerio): Partial<Session>[] {
    const sessions: Partial<Session>[] = [];

    $table.find('tr').each((_, row) => {
      const $row = $(row);
      const cells = $row.find('td, th');

      if (cells.length >= 2) {
        const session: Partial<Session> = {};

        // Assume first cell is time, second is title/speaker
        const timeText = cells.eq(0).text().trim();
        const contentText = cells.eq(1).text().trim();

        if (timeText && contentText) {
          const times = this.parseTime(timeText);
          if (times.startTime) session.startTime = times.startTime;
          if (times.endTime) session.endTime = times.endTime;

          // Try to split content into title and speaker
          const lines = contentText.split('\n').map(l => l.trim()).filter(l => l);
          if (lines.length > 0) {
            session.title = lines[0];
            if (lines.length > 1) {
              session.speaker = lines[1];
            }
          }

          // Additional columns might be room/track
          if (cells.length > 2) {
            const additionalInfo = cells.eq(2).text().trim();
            if (additionalInfo) {
              session.room = additionalInfo;
            }
          }

          if (session.title) {
            sessions.push(session);
          }
        }
      }
    });

    return sessions;
  }

  // Parse date strings into ISO format
  private static parseDates(dateText: string): { startDate?: string; endDate?: string } {
    const result: { startDate?: string; endDate?: string } = {};

    // Common date patterns
    const patterns = [
      /(\w+ \d{1,2}-\d{1,2}, \d{4})/g, // "June 10-12, 2024"
      /(\w+ \d{1,2}, \d{4})/g,         // "June 10, 2024"
      /(\d{4}-\d{2}-\d{2})/g,          // "2024-06-10"
      /(\d{1,2}\/\d{1,2}\/\d{4})/g     // "06/10/2024"
    ];

    for (const pattern of patterns) {
      const matches = dateText.match(pattern);
      if (matches && matches.length > 0) {
        try {
          const firstDate = new Date(matches[0]);
          if (!isNaN(firstDate.getTime())) {
            result.startDate = firstDate.toISOString();

            if (matches.length > 1) {
              const secondDate = new Date(matches[1]);
              if (!isNaN(secondDate.getTime())) {
                result.endDate = secondDate.toISOString();
              }
            } else {
              // If only one date, assume it's a single day event
              const endDate = new Date(firstDate);
              endDate.setHours(23, 59, 59, 999);
              result.endDate = endDate.toISOString();
            }
            break;
          }
        } catch (error) {
          // Continue to next pattern
        }
      }
    }

    return result;
  }

  // Parse time strings
  private static parseTime(timeText: string): { startTime?: string; endTime?: string } {
    const result: { startTime?: string; endTime?: string } = {};

    // Time patterns
    const timePattern = /(\d{1,2}):(\d{2})\s*(AM|PM)?/gi;
    const matches = Array.from(timeText.matchAll(timePattern));

    if (matches.length > 0) {
      try {
        const today = new Date().toISOString().split('T')[0]; // Use today's date as base

        const startMatch = matches[0];
        let startHour = parseInt(startMatch[1]);
        const startMinute = parseInt(startMatch[2]);
        const startPeriod = startMatch[3]?.toUpperCase();

        if (startPeriod === 'PM' && startHour !== 12) {
          startHour += 12;
        } else if (startPeriod === 'AM' && startHour === 12) {
          startHour = 0;
        }

        const startTime = new Date(`${today}T${startHour.toString().padStart(2, '0')}:${startMinute.toString().padStart(2, '0')}:00.000Z`);
        result.startTime = startTime.toISOString();

        if (matches.length > 1) {
          const endMatch = matches[1];
          let endHour = parseInt(endMatch[1]);
          const endMinute = parseInt(endMatch[2]);
          const endPeriod = endMatch[3]?.toUpperCase();

          if (endPeriod === 'PM' && endHour !== 12) {
            endHour += 12;
          } else if (endPeriod === 'AM' && endHour === 12) {
            endHour = 0;
          }

          const endTime = new Date(`${today}T${endHour.toString().padStart(2, '0')}:${endMinute.toString().padStart(2, '0')}:00.000Z`);
          result.endTime = endTime.toISOString();
        }
      } catch (error) {
        // Ignore parsing errors
      }
    }

    return result;
  }
}