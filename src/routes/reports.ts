import { Router } from 'express';
import { ReportService } from '../services/reportService';
import { ApiResponse, Report } from '../types';

const router = Router();

// GET /api/reports - Get reports with optional filters
router.get('/', (req, res) => {
  try {
    const { sessionId, userId } = req.query;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Please provide sessionId'
      } as ApiResponse<null>);
    }

    const reports = ReportService.getReportsBySession(sessionId as string, userId as string);

    res.json({
      success: true,
      data: reports
    } as ApiResponse<Report[]>);
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// GET /api/reports/:id - Get report by ID
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { format } = req.query;

    const report = ReportService.getReportById(id);

    if (!report) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      } as ApiResponse<null>);
    }

    // Convert format if requested
    if (format === 'html' && report.format === 'markdown') {
      const htmlContent = ReportService.convertMarkdownToHtml(report.content);
      res.json({
        success: true,
        data: {
          ...report,
          content: htmlContent,
          format: 'html'
        }
      } as ApiResponse<Report>);
    } else {
      res.json({
        success: true,
        data: report
      } as ApiResponse<Report>);
    }
  } catch (error) {
    console.error('Error fetching report:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// POST /api/reports - Create new report
router.post('/', (req, res) => {
  try {
    const reportData = req.body;

    // Validate required fields
    const requiredFields = ['sessionId', 'title', 'content', 'format'];
    for (const field of requiredFields) {
      if (!reportData[field]) {
        return res.status(400).json({
          success: false,
          error: `Missing required field: ${field}`
        } as ApiResponse<null>);
      }
    }

    // Validate format
    const validFormats = ['markdown', 'html', 'pdf'];
    if (!validFormats.includes(reportData.format)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid format. Must be one of: ' + validFormats.join(', ')
      } as ApiResponse<null>);
    }

    const report = ReportService.createReport(reportData);

    res.status(201).json({
      success: true,
      data: report,
      message: 'Report created successfully'
    } as ApiResponse<Report>);
  } catch (error) {
    console.error('Error creating report:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// POST /api/reports/generate - Generate automatic report from session notes
router.post('/generate', (req, res) => {
  try {
    const { sessionId, userId } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: sessionId'
      } as ApiResponse<null>);
    }

    const report = ReportService.generateAutoReport(sessionId, userId);

    res.status(201).json({
      success: true,
      data: report,
      message: 'Report generated successfully'
    } as ApiResponse<Report>);
  } catch (error) {
    console.error('Error generating report:', error);

    if (error instanceof Error && error.message === 'Session not found') {
      res.status(404).json({
        success: false,
        error: 'Session not found'
      } as ApiResponse<null>);
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      } as ApiResponse<null>);
    }
  }
});

// PUT /api/reports/:id - Update report
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Validate format if provided
    if (updates.format) {
      const validFormats = ['markdown', 'html', 'pdf'];
      if (!validFormats.includes(updates.format)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid format. Must be one of: ' + validFormats.join(', ')
        } as ApiResponse<null>);
      }
    }

    const report = ReportService.updateReport(id, updates);

    if (!report) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      data: report,
      message: 'Report updated successfully'
    } as ApiResponse<Report>);
  } catch (error) {
    console.error('Error updating report:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

// DELETE /api/reports/:id - Delete report
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const deleted = ReportService.deleteReport(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      message: 'Report deleted successfully'
    } as ApiResponse<null>);
  } catch (error) {
    console.error('Error deleting report:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse<null>);
  }
});

export default router;