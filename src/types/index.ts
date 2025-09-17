export interface Conference {
  id: string;
  name: string;
  location: string;
  startDate: string;
  endDate: string;
  website?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  id: string;
  conferenceId: string;
  title: string;
  speaker: string;
  track?: string;
  room?: string;
  startTime: string;
  endTime: string;
  description?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  sessionId: string;
  userId?: string;
  content: string;
  noteType: 'text' | 'quote' | 'action' | 'code' | 'question';
  timestamp: string;
  isImportant: boolean;
  keywords?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Report {
  id: string;
  sessionId: string;
  userId?: string;
  title: string;
  content: string;
  format: 'markdown' | 'html' | 'pdf';
  summary?: string;
  actionItems?: string[];
  keyInsights?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ConferenceData {
  conference: Conference;
  sessions: Session[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ScrapingResult {
  conference: Partial<Conference>;
  sessions: Partial<Session>[];
  errors?: string[];
}