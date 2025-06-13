import { Request, Response } from 'express';
import { EmailService } from '../services/email';
import { storage } from '../storage';

// Test email endpoint
export const sendTestEmail = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const success = await EmailService.sendTestEmail(req.user.email || req.user.username);
    
    if (success) {
      res.json({ 
        message: 'Test email sent successfully',
        recipient: req.user.email || req.user.username 
      });
    } else {
      res.status(500).json({ error: 'Failed to send test email' });
    }
  } catch (error) {
    console.error('Test email error:', error);
    res.status(500).json({ error: 'Failed to send test email' });
  }
};

// Send director match notification
export const notifyDirectorMatch = async (req: Request, res: Response) => {
  try {
    const { directorId, projectId } = req.body;
    
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Get director and project details from storage
    const director = await storage.getDirectorProfile(directorId);
    const project = await storage.getProject(projectId);
    
    if (!director || !project) {
      return res.status(404).json({ error: 'Director or project not found' });
    }

    const client = await storage.getClientProfile(project.clientId);
    const projectUrl = `${process.env.FRONTEND_URL || 'https://distinkt.co'}/projects/${projectId}`;
    
    const success = await EmailService.notifyDirectorOfMatch(
      director.email,
      director.name,
      project.title,
      client?.companyName || 'Client',
      85, // Default match score
      projectUrl
    );

    if (success) {
      res.json({ message: 'Director notification sent' });
    } else {
      res.status(500).json({ error: 'Failed to send notification' });
    }
  } catch (error) {
    console.error('Director notification error:', error);
    res.status(500).json({ error: 'Failed to send notification' });
  }
};

// Send availability check
export const sendAvailabilityCheck = async (req: Request, res: Response) => {
  try {
    const { directorId, projectId, shootDates } = req.body;
    
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'client')) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const director = await storage.getDirectorProfile(directorId);
    const project = await storage.getProject(projectId);
    
    if (!director || !project) {
      return res.status(404).json({ error: 'Director or project not found' });
    }

    const client = await storage.getClientProfile(project.clientId);
    const responseUrl = `${process.env.FRONTEND_URL || 'https://distinkt.co'}/availability/${projectId}`;
    
    const success = await EmailService.requestDirectorAvailability(
      director.email,
      director.name,
      project.title,
      client?.companyName || 'Client',
      shootDates,
      responseUrl
    );

    if (success) {
      res.json({ message: 'Availability check sent' });
    } else {
      res.status(500).json({ error: 'Failed to send availability check' });
    }
  } catch (error) {
    console.error('Availability check error:', error);
    res.status(500).json({ error: 'Failed to send availability check' });
  }
};

// Send welcome email to new directors
export const sendDirectorWelcome = async (req: Request, res: Response) => {
  try {
    const { recipientEmail } = req.body;
    
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    if (!recipientEmail) {
      return res.status(400).json({ error: 'Recipient email required' });
    }

    // Extract name from email for personalization (you can enhance this)
    const recipientName = recipientEmail.split('@')[0].replace(/[._]/g, ' ');
    const profileUrl = `${process.env.FRONTEND_URL || 'https://distinkt.co'}/profile/director`;

    const success = await EmailService.sendDirectorWelcomeEmail(
      recipientEmail,
      recipientName,
      profileUrl
    );

    if (success) {
      res.json({ 
        message: 'Director welcome email sent successfully',
        recipient: recipientEmail 
      });
    } else {
      res.status(500).json({ error: 'Failed to send welcome email' });
    }
  } catch (error) {
    console.error('Director welcome email error:', error);
    res.status(500).json({ error: 'Failed to send welcome email' });
  }
};

// Send welcome email to new clients
export const sendClientWelcome = async (req: Request, res: Response) => {
  try {
    const { recipientEmail } = req.body;
    
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    if (!recipientEmail) {
      return res.status(400).json({ error: 'Recipient email required' });
    }

    // Extract name from email for personalization
    const recipientName = recipientEmail.split('@')[0].replace(/[._]/g, ' ');
    const dashboardUrl = `${process.env.FRONTEND_URL || 'https://distinkt.co'}/dashboard`;

    const success = await EmailService.sendClientWelcomeEmail(
      recipientEmail,
      recipientName,
      dashboardUrl
    );

    if (success) {
      res.json({ 
        message: 'Client welcome email sent successfully',
        recipient: recipientEmail 
      });
    } else {
      res.status(500).json({ error: 'Failed to send welcome email' });
    }
  } catch (error) {
    console.error('Client welcome email error:', error);
    res.status(500).json({ error: 'Failed to send welcome email' });
  }
};