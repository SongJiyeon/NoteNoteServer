import { db } from '../config/database';
import { Report, Note, Session } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { NoteService } from './noteService';
import { SessionService } from './sessionService';

export class ReportService {
  // Get all reports for a session
  static getReportsBySession(sessionId: string, userId?: string): Report[] {
    let sql = `
      SELECT
        id, session_id as sessionId, user_id as userId, title, content,
        format, summary, action_items as actionItems, key_insights as keyInsights,
        created_at as createdAt, updated_at as updatedAt
      FROM reports
      WHERE session_id = ?
    `;

    const params: any[] = [sessionId];

    if (userId) {
      sql += ' AND (user_id = ? OR user_id IS NULL)';
      params.push(userId);
    }

    sql += ' ORDER BY created_at DESC';

    const stmt = db.prepare(sql);
    return stmt.all(...params).map(report => ({
      ...report,
      actionItems: report.actionItems ? JSON.parse(report.actionItems) : [],
      keyInsights: report.keyInsights ? JSON.parse(report.keyInsights) : []
    })) as Report[];
  }

  // Get report by ID
  static getReportById(id: string): Report | null {
    const stmt = db.prepare(`
      SELECT
        id, session_id as sessionId, user_id as userId, title, content,
        format, summary, action_items as actionItems, key_insights as keyInsights,
        created_at as createdAt, updated_at as updatedAt
      FROM reports
      WHERE id = ?
    `);

    const report = stmt.get(id);
    if (!report) return null;

    return {
      ...report,
      actionItems: report.actionItems ? JSON.parse(report.actionItems) : [],
      keyInsights: report.keyInsights ? JSON.parse(report.keyInsights) : []
    } as Report;
  }

  // Create new report
  static createReport(reportData: Omit<Report, 'id' | 'createdAt' | 'updatedAt'>): Report {
    const id = uuidv4();
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO reports (
        id, session_id, user_id, title, content, format,
        summary, action_items, key_insights, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      reportData.sessionId,
      reportData.userId || null,
      reportData.title,
      reportData.content,
      reportData.format,
      reportData.summary || null,
      reportData.actionItems ? JSON.stringify(reportData.actionItems) : null,
      reportData.keyInsights ? JSON.stringify(reportData.keyInsights) : null,
      now,
      now
    );

    return this.getReportById(id)!;
  }

  // Update report
  static updateReport(id: string, updates: Partial<Report>): Report | null {
    const report = this.getReportById(id);
    if (!report) return null;

    const now = new Date().toISOString();
    const stmt = db.prepare(`
      UPDATE reports
      SET title = ?, content = ?, format = ?, summary = ?,
          action_items = ?, key_insights = ?, updated_at = ?
      WHERE id = ?
    `);

    stmt.run(
      updates.title !== undefined ? updates.title : report.title,
      updates.content !== undefined ? updates.content : report.content,
      updates.format !== undefined ? updates.format : report.format,
      updates.summary !== undefined ? updates.summary : report.summary,
      updates.actionItems !== undefined ? JSON.stringify(updates.actionItems) : JSON.stringify(report.actionItems),
      updates.keyInsights !== undefined ? JSON.stringify(updates.keyInsights) : JSON.stringify(report.keyInsights),
      now,
      id
    );

    return this.getReportById(id);
  }

  // Delete report
  static deleteReport(id: string): boolean {
    const stmt = db.prepare('DELETE FROM reports WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // Generate automatic report from session notes
  static generateAutoReport(sessionId: string, userId?: string): Report {
    // Get session information
    const session = SessionService.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    // Get all notes for the session
    const notes = NoteService.getNotesBySession(sessionId, userId);

    // Generate report content
    const reportContent = this.generateReportContent(session, notes);

    // Extract action items and key insights
    const actionItems = this.extractActionItems(notes);
    const keyInsights = this.extractKeyInsights(notes);

    // Generate summary
    const summary = this.generateSummary(session, notes);

    const reportData: Omit<Report, 'id' | 'createdAt' | 'updatedAt'> = {
      sessionId,
      userId,
      title: `Report: ${session.title}`,
      content: reportContent,
      format: 'markdown',
      summary,
      actionItems,
      keyInsights
    };

    return this.createReport(reportData);
  }

  // Generate report content in markdown format
  private static generateReportContent(session: Session, notes: Note[]): string {
    const content = [
      `# ${session.title}`,
      '',
      `**Speaker:** ${session.speaker}`,
      session.track ? `**Track:** ${session.track}` : '',
      session.room ? `**Room:** ${session.room}` : '',
      `**Time:** ${new Date(session.startTime).toLocaleString()} - ${new Date(session.endTime).toLocaleString()}`,
      '',
      session.description ? `## Description\n\n${session.description}\n` : '',
      '## Notes',
      ''
    ].filter(line => line !== '').join('\n');

    // Group notes by type
    const notesByType = notes.reduce((acc, note) => {
      if (!acc[note.noteType]) {
        acc[note.noteType] = [];
      }
      acc[note.noteType].push(note);
      return acc;
    }, {} as Record<string, Note[]>);

    let notesContent = '';

    // Add different types of notes
    const typeOrder = ['text', 'quote', 'action', 'code', 'question'];
    const typeLabels = {
      text: 'General Notes',
      quote: 'Key Quotes',
      action: 'Action Items',
      code: 'Code Examples',
      question: 'Questions'
    };

    for (const type of typeOrder) {
      if (notesByType[type] && notesByType[type].length > 0) {
        notesContent += `### ${typeLabels[type as keyof typeof typeLabels]}\n\n`;

        for (const note of notesByType[type]) {
          const timestamp = new Date(note.timestamp).toLocaleTimeString();
          const importance = note.isImportant ? ' ⭐' : '';

          switch (note.noteType) {
            case 'quote':
              notesContent += `> ${note.content}${importance}\n>\n> *${timestamp}*\n\n`;
              break;
            case 'action':
              notesContent += `- [ ] ${note.content}${importance} *(${timestamp})*\n`;
              break;
            case 'code':
              notesContent += `\`\`\`\n${note.content}\n\`\`\`\n*${timestamp}*${importance}\n\n`;
              break;
            case 'question':
              notesContent += `**Q:** ${note.content}${importance} *(${timestamp})*\n\n`;
              break;
            default:
              notesContent += `- ${note.content}${importance} *(${timestamp})*\n`;
          }
        }
        notesContent += '\n';
      }
    }

    return content + '\n' + notesContent;
  }

  // Extract action items from notes
  private static extractActionItems(notes: Note[]): string[] {
    const actionItems: string[] = [];

    // Get all action type notes
    const actionNotes = notes.filter(note => note.noteType === 'action');
    actionItems.push(...actionNotes.map(note => note.content));

    // Look for action-like content in other notes
    const actionPatterns = [
      /(?:TODO|To do|Action|Task):\s*(.+)/gi,
      /(?:Need to|Should|Must|Will):\s*(.+)/gi,
      /(?:Follow up|Next steps?):\s*(.+)/gi
    ];

    for (const note of notes) {
      if (note.noteType === 'action') continue;

      for (const pattern of actionPatterns) {
        const matches = note.content.matchAll(pattern);
        for (const match of matches) {
          if (match[1] && match[1].trim()) {
            actionItems.push(match[1].trim());
          }
        }
      }
    }

    return Array.from(new Set(actionItems)); // Remove duplicates
  }

  // Extract key insights from notes
  private static extractKeyInsights(notes: Note[]): string[] {
    const insights: string[] = [];

    // Get important notes first
    const importantNotes = notes.filter(note => note.isImportant);
    insights.push(...importantNotes.map(note => note.content));

    // Get quotes as insights
    const quotes = notes.filter(note => note.noteType === 'quote');
    insights.push(...quotes.map(note => note.content));

    // Look for insight-like content
    const insightPatterns = [
      /(?:Key point|Important|Insight|Takeaway):\s*(.+)/gi,
      /(?:Main|Primary|Core) (?:idea|concept|point):\s*(.+)/gi,
      /(?:Remember|Note|Keep in mind):\s*(.+)/gi
    ];

    for (const note of notes) {
      for (const pattern of insightPatterns) {
        const matches = note.content.matchAll(pattern);
        for (const match of matches) {
          if (match[1] && match[1].trim()) {
            insights.push(match[1].trim());
          }
        }
      }
    }

    return Array.from(new Set(insights.slice(0, 10))); // Limit and remove duplicates
  }

  // Generate summary
  private static generateSummary(session: Session, notes: Note[]): string {
    const totalNotes = notes.length;
    const importantNotes = notes.filter(note => note.isImportant).length;
    const noteTypes = notes.reduce((acc, note) => {
      acc[note.noteType] = (acc[note.noteType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const duration = Math.round((new Date(session.endTime).getTime() - new Date(session.startTime).getTime()) / (1000 * 60));

    let summary = `Session "${session.title}" by ${session.speaker}`;
    if (session.track) summary += ` (${session.track})`;
    summary += `. Duration: ${duration} minutes.`;

    if (totalNotes > 0) {
      summary += ` Captured ${totalNotes} notes`;
      if (importantNotes > 0) {
        summary += ` (${importantNotes} marked as important)`;
      }
      summary += '.';

      const typeDescriptions = Object.entries(noteTypes)
        .filter(([_, count]) => count > 0)
        .map(([type, count]) => `${count} ${type}${count > 1 ? 's' : ''}`)
        .join(', ');

      if (typeDescriptions) {
        summary += ` Breakdown: ${typeDescriptions}.`;
      }
    } else {
      summary += ' No notes were captured for this session.';
    }

    return summary;
  }

  // Convert markdown to HTML
  static convertMarkdownToHtml(markdown: string): string {
    // Simple markdown to HTML conversion
    // In a real app, you'd use a proper markdown parser like marked or markdown-it
    return markdown
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/^```\n([\s\S]*?)\n```$/gm, '<pre><code>$1</code></pre>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }
}