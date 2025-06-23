import { Router, Request, Response } from 'express';
import { emailService } from '../services/email-services';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Test email endpoint
router.post('/test', async (req: Request, res: Response) => {
  try {
    const testEmail = process.env.GOOGLE_EMAIL_ADDRESS || 'test@distinkt.co';
    
    const success = await emailService.sendTemplateEmail(
      'welcome',
      testEmail,
      {
        name: 'Test User',
        dashboardUrl: `${req.protocol}://${req.get('host')}/dashboard`
      }
    );

    if (success) {
      res.json({
        success: true,
        message: 'Test email sent successfully',
        recipient: testEmail
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send test email'
      });
    }
  } catch (error) {
    console.error('Email test error:', error);
    res.status(500).json({
      success: false,
      message: 'Email system error',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Health check endpoint
router.get('/health', async (req: Request, res: Response) => {
  try {
    const health = await emailService.checkHealth();
    res.json(health);
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Send project invitation (admin only)
router.post('/project-invitation', requireAuth, async (req: Request, res: Response) => {
  try {
    const { creative, project } = req.body;

    if (!creative?.email || !creative?.name || !project?.title) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: creative.email, creative.name, project.title'
      });
    }

    const success = await emailService.sendProjectInvitation(creative, project);

    res.json({
      success,
      message: success ? 'Project invitation sent successfully' : 'Failed to send invitation'
    });
  } catch (error) {
    console.error('Project invitation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send project invitation',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Send welcome email (admin only)
router.post('/welcome', requireAuth, async (req: Request, res: Response) => {
  try {
    const { user } = req.body;

    if (!user?.email || !user?.name) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: user.email, user.name'
      });
    }

    const success = await emailService.sendWelcomeEmail(user);

    res.json({
      success,
      message: success ? 'Welcome email sent successfully' : 'Failed to send welcome email'
    });
  } catch (error) {
    console.error('Welcome email error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send welcome email',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Send bulk emails (admin only)
router.post('/bulk', requireAuth, async (req: Request, res: Response) => {
  try {
    const { recipients, templateName, commonVariables } = req.body;

    if (!recipients || !Array.isArray(recipients) || !templateName) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: recipients (array), templateName'
      });
    }

    const result = await emailService.sendBulkEmails(recipients, templateName, commonVariables);

    res.json({
      success: true,
      message: `Bulk email completed: ${result.sent} sent, ${result.failed} failed`,
      result
    });
  } catch (error) {
    console.error('Bulk email error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send bulk emails',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Preview email template
router.get('/preview/:templateName', async (req: Request, res: Response) => {
  try {
    const { templateName } = req.params;
    const variables = req.query;

    // Convert query parameters to variables object
    const templateVariables: Record<string, any> = {};
    Object.entries(variables).forEach(([key, value]) => {
      templateVariables[key] = value;
    });

    const preview = emailService.previewTemplate(templateName, templateVariables);

    if (!preview) {
      return res.status(404).json({
        success: false,
        message: `Template "${templateName}" not found`
      });
    }

    res.json({
      success: true,
      preview
    });
  } catch (error) {
    console.error('Template preview error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to preview template',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get email logs (admin only)
router.get('/logs', requireAuth, async (req: Request, res: Response) => {
  try {
    const { status, to, from, limit = '100' } = req.query;

    const filter: any = {};
    if (status) filter.status = status;
    if (to) filter.to = to;
    if (from) filter.from = new Date(from as string);

    const logs = emailService.getEmailLogs(filter);
    const limitedLogs = logs.slice(0, parseInt(limit as string));

    res.json({
      success: true,
      logs: limitedLogs,
      total: logs.length
    });
  } catch (error) {
    console.error('Email logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve email logs',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;