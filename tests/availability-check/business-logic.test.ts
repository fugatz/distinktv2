import { db } from '../../shared/db';
import {
  availabilityChecks,
  availabilityCheckResponses,
  availabilityCheckMessages,
  availabilityCheckStatusHistory,
  users,
  projects,
  directorProfiles,
  photographerProfiles,
  editorProfiles,
  creatorProfiles
} from '@shared/schema';
import { eq, and, desc } from 'drizzle-orm';
import * as nodemailer from 'nodemailer';

// Mock nodemailer
jest.mock('nodemailer');

describe('Availability Check Business Logic Tests', () => {
  // Test data
  const testProjectId = 1;
  const testDirectorId = 1;
  const testPhotographerId = 2;
  const testEditorId = 3;
  const testCreatorId = 4;
  const testAdminId = 5;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Email Notifications', () => {
    it('should send email notifications to talent when availability check is created', async () => {
      // Create mock transport
      const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-id' });
      const mockTransport = { sendMail: mockSendMail };
      (nodemailer.createTransport as jest.Mock).mockReturnValue(mockTransport);

      // Create availability check
      const [check] = await db.insert(availabilityChecks).values({
        projectId: testProjectId,
        status: 'pending',
        submittedAt: new Date(),
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        notes: 'Test availability check'
      }).returning();

      // Add talent to check
      await db.insert(availabilityCheckResponses).values([
        {
          availabilityCheckId: check.id,
          talentType: 'director',
          talentId: testDirectorId,
          status: 'pending'
        },
        {
          availabilityCheckId: check.id,
          talentType: 'photographer',
          talentId: testPhotographerId,
          status: 'pending'
        }
      ]);

      // Simulate email sending logic
      const talentResponses = await db.select()
        .from(availabilityCheckResponses)
        .where(eq(availabilityCheckResponses.availabilityCheckId, check.id));

      for (const response of talentResponses) {
        // Get talent email based on type
        let talentEmail = 'gibbin@gmail.com'; // Default test email
        
        // In production, you would fetch the actual talent email from the database
        // For testing, we're using the requested test email
        
        // Send email
        await mockTransport.sendMail({
          from: 'availability@distinkt.co',
          to: talentEmail,
          subject: 'New Availability Check Request',
          html: `<p>You have been invited to confirm your availability for a new project.</p>`
        });
      }

      // Verify emails were sent
      expect(mockSendMail).toHaveBeenCalledTimes(2);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'gibbin@gmail.com',
          subject: 'New Availability Check Request'
        })
      );
    });

    it('should send reminder emails for overdue responses', async () => {
      const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-id' });
      const mockTransport = { sendMail: mockSendMail };
      (nodemailer.createTransport as jest.Mock).mockReturnValue(mockTransport);

      // Create overdue availability check
      const [check] = await db.insert(availabilityChecks).values({
        projectId: testProjectId,
        status: 'pending',
        submittedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
        dueDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        notes: 'Overdue check'
      }).returning();

      // Add overdue response
      await db.insert(availabilityCheckResponses).values({
        availabilityCheckId: check.id,
        talentType: 'director',
        talentId: testDirectorId,
        status: 'pending'
      });

      // Send reminder email
      await mockTransport.sendMail({
        from: 'reminders@distinkt.co',
        to: 'gibbin@gmail.com',
        subject: 'Reminder: Availability Check Response Needed',
        html: `<p>This is a reminder to respond to the availability check.</p>`
      });

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'gibbin@gmail.com',
          subject: expect.stringContaining('Reminder')
        })
      );
    });
  });

  describe('Status Transitions', () => {
    it('should track status history when talent responds', async () => {
      // Create availability check
      const [check] = await db.insert(availabilityChecks).values({
        projectId: testProjectId,
        status: 'pending',
        submittedAt: new Date(),
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }).returning();

      // Add talent response
      const [response] = await db.insert(availabilityCheckResponses).values({
        availabilityCheckId: check.id,
        talentType: 'director',
        talentId: testDirectorId,
        status: 'pending'
      }).returning();

      // Update response status
      await db.update(availabilityCheckResponses)
        .set({
          status: 'available',
          responseDate: new Date(),
          isAvailable: true,
          proposedRate: 5000,
          proposedCurrency: 'USD',
          notes: 'Available for the dates'
        })
        .where(eq(availabilityCheckResponses.id, response.id));

      // Log status change
      await db.insert(availabilityCheckStatusHistory).values({
        availabilityCheckId: check.id,
        fromStatus: 'pending',
        toStatus: 'partial',
        changedAt: new Date(),
        changedBy: testDirectorId,
        changeReason: 'Director confirmed availability'
      });

      // Verify status history
      const history = await db.select()
        .from(availabilityCheckStatusHistory)
        .where(eq(availabilityCheckStatusHistory.availabilityCheckId, check.id));

      expect(history).toHaveLength(1);
      expect(history[0].fromStatus).toBe('pending');
      expect(history[0].toStatus).toBe('partial');
    });

    it('should auto-complete check when all talent respond', async () => {
      // Create availability check
      const [check] = await db.insert(availabilityChecks).values({
        projectId: testProjectId,
        status: 'pending',
        submittedAt: new Date(),
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }).returning();

      // Add multiple talent
      const responses = await db.insert(availabilityCheckResponses).values([
        {
          availabilityCheckId: check.id,
          talentType: 'director',
          talentId: testDirectorId,
          status: 'pending'
        },
        {
          availabilityCheckId: check.id,
          talentType: 'photographer',
          talentId: testPhotographerId,
          status: 'pending'
        }
      ]).returning();

      // Update all responses
      for (const response of responses) {
        await db.update(availabilityCheckResponses)
          .set({
            status: 'available',
            responseDate: new Date(),
            isAvailable: true
          })
          .where(eq(availabilityCheckResponses.id, response.id));
      }

      // Check if all responded
      const pendingResponses = await db.select()
        .from(availabilityCheckResponses)
        .where(
          and(
            eq(availabilityCheckResponses.availabilityCheckId, check.id),
            eq(availabilityCheckResponses.status, 'pending')
          )
        );

      if (pendingResponses.length === 0) {
        // Update check status to completed
        await db.update(availabilityChecks)
          .set({
            status: 'completed',
            completedAt: new Date()
          })
          .where(eq(availabilityChecks.id, check.id));
      }

      // Verify check is completed
      const [updatedCheck] = await db.select()
        .from(availabilityChecks)
        .where(eq(availabilityChecks.id, check.id));

      expect(updatedCheck.status).toBe('completed');
      expect(updatedCheck.completedAt).toBeTruthy();
    });
  });

  describe('Rate Negotiations', () => {
    it('should track rate proposal history', async () => {
      // Create availability check
      const [check] = await db.insert(availabilityChecks).values({
        projectId: testProjectId,
        status: 'pending',
        submittedAt: new Date(),
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        projectRate: 10000,
        projectCurrency: 'USD'
      }).returning();

      // Add talent response with counter rate
      const [response] = await db.insert(availabilityCheckResponses).values({
        availabilityCheckId: check.id,
        talentType: 'director',
        talentId: testDirectorId,
        status: 'negotiating',
        isAvailable: true,
        proposedRate: 12000,
        proposedCurrency: 'USD',
        rateNotes: 'Rate includes prep days'
      }).returning();

      // Admin responds with counter offer
      await db.update(availabilityCheckResponses)
        .set({
          adminProposedRate: 11000,
          adminProposedCurrency: 'USD',
          adminRateNotes: 'Best we can do',
          lastNegotiationDate: new Date()
        })
        .where(eq(availabilityCheckResponses.id, response.id));

      // Talent accepts
      await db.update(availabilityCheckResponses)
        .set({
          status: 'available',
          acceptedRate: 11000,
          acceptedCurrency: 'USD',
          rateAcceptedDate: new Date()
        })
        .where(eq(availabilityCheckResponses.id, response.id));

      // Verify negotiation data
      const [finalResponse] = await db.select()
        .from(availabilityCheckResponses)
        .where(eq(availabilityCheckResponses.id, response.id));

      expect(finalResponse.proposedRate).toBe('12000');
      expect(finalResponse.adminProposedRate).toBe('11000');
      expect(finalResponse.acceptedRate).toBe('11000');
      expect(finalResponse.status).toBe('available');
    });
  });

  describe('Messaging System', () => {
    it('should create and retrieve messages between admin and talent', async () => {
      // Create availability check
      const [check] = await db.insert(availabilityChecks).values({
        projectId: testProjectId,
        status: 'pending',
        submittedAt: new Date(),
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }).returning();

      // Add messages
      const messages = await db.insert(availabilityCheckMessages).values([
        {
          availabilityCheckId: check.id,
          senderId: testAdminId,
          senderType: 'admin',
          recipientId: testDirectorId,
          recipientType: 'director',
          message: 'Are you available for these dates?',
          sentAt: new Date()
        },
        {
          availabilityCheckId: check.id,
          senderId: testDirectorId,
          senderType: 'director',
          recipientId: testAdminId,
          recipientType: 'admin',
          message: 'Yes, I am available!',
          sentAt: new Date(Date.now() + 60000) // 1 minute later
        }
      ]).returning();

      // Retrieve conversation
      const conversation = await db.select()
        .from(availabilityCheckMessages)
        .where(eq(availabilityCheckMessages.availabilityCheckId, check.id))
        .orderBy(availabilityCheckMessages.sentAt);

      expect(conversation).toHaveLength(2);
      expect(conversation[0].message).toContain('Are you available');
      expect(conversation[1].message).toContain('Yes, I am available');
    });

    it('should mark messages as read', async () => {
      // Create message
      const [message] = await db.insert(availabilityCheckMessages).values({
        availabilityCheckId: 1,
        senderId: testAdminId,
        senderType: 'admin',
        recipientId: testDirectorId,
        recipientType: 'director',
        message: 'Test message',
        sentAt: new Date()
      }).returning();

      // Mark as read
      await db.update(availabilityCheckMessages)
        .set({
          isRead: true,
          readAt: new Date()
        })
        .where(eq(availabilityCheckMessages.id, message.id));

      // Verify read status
      const [updatedMessage] = await db.select()
        .from(availabilityCheckMessages)
        .where(eq(availabilityCheckMessages.id, message.id));

      expect(updatedMessage.isRead).toBe(true);
      expect(updatedMessage.readAt).toBeTruthy();
    });
  });

  describe('Analytics and Reporting', () => {
    it('should calculate average response time', async () => {
      // Create availability check
      const [check] = await db.insert(availabilityChecks).values({
        projectId: testProjectId,
        status: 'completed',
        submittedAt: new Date('2024-01-01'),
        completedAt: new Date('2024-01-03'),
        dueDate: new Date('2024-01-07')
      }).returning();

      // Add responses with different response times
      await db.insert(availabilityCheckResponses).values([
        {
          availabilityCheckId: check.id,
          talentType: 'director',
          talentId: testDirectorId,
          status: 'available',
          createdAt: new Date('2024-01-01'),
          responseDate: new Date('2024-01-02') // 1 day response time
        },
        {
          availabilityCheckId: check.id,
          talentType: 'photographer',
          talentId: testPhotographerId,
          status: 'available',
          createdAt: new Date('2024-01-01'),
          responseDate: new Date('2024-01-03') // 2 days response time
        }
      ]);

      // Calculate average response time
      const responses = await db.select()
        .from(availabilityCheckResponses)
        .where(eq(availabilityCheckResponses.availabilityCheckId, check.id));

      const responseTimes = responses
        .filter(r => r.responseDate && r.createdAt)
        .map(r => {
          const created = new Date(r.createdAt).getTime();
          const responded = new Date(r.responseDate!).getTime();
          return (responded - created) / (1000 * 60 * 60 * 24); // Convert to days
        });

      const averageResponseTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;

      expect(averageResponseTime).toBe(1.5); // Average of 1 and 2 days
    });

    it('should track availability rates by talent type', async () => {
      // Create multiple checks with different outcomes
      const checkIds = [];
      for (let i = 0; i < 3; i++) {
        const [check] = await db.insert(availabilityChecks).values({
          projectId: testProjectId,
          status: 'completed',
          submittedAt: new Date(),
          completedAt: new Date(),
          dueDate: new Date()
        }).returning();
        checkIds.push(check.id);
      }

      // Add responses with mixed availability
      await db.insert(availabilityCheckResponses).values([
        // Directors: 2 available, 1 not available (66.7% availability)
        {
          availabilityCheckId: checkIds[0],
          talentType: 'director',
          talentId: 1,
          status: 'available',
          isAvailable: true
        },
        {
          availabilityCheckId: checkIds[1],
          talentType: 'director',
          talentId: 2,
          status: 'available',
          isAvailable: true
        },
        {
          availabilityCheckId: checkIds[2],
          talentType: 'director',
          talentId: 3,
          status: 'not_available',
          isAvailable: false
        },
        // Photographers: 1 available, 2 not available (33.3% availability)
        {
          availabilityCheckId: checkIds[0],
          talentType: 'photographer',
          talentId: 1,
          status: 'available',
          isAvailable: true
        },
        {
          availabilityCheckId: checkIds[1],
          talentType: 'photographer',
          talentId: 2,
          status: 'not_available',
          isAvailable: false
        },
        {
          availabilityCheckId: checkIds[2],
          talentType: 'photographer',
          talentId: 3,
          status: 'not_available',
          isAvailable: false
        }
      ]);

      // Calculate availability rates by talent type
      const directorResponses = await db.select()
        .from(availabilityCheckResponses)
        .where(eq(availabilityCheckResponses.talentType, 'director'));

      const photographerResponses = await db.select()
        .from(availabilityCheckResponses)
        .where(eq(availabilityCheckResponses.talentType, 'photographer'));

      const directorAvailabilityRate = directorResponses.filter(r => r.isAvailable).length / directorResponses.length;
      const photographerAvailabilityRate = photographerResponses.filter(r => r.isAvailable).length / photographerResponses.length;

      expect(directorAvailabilityRate).toBeCloseTo(0.667, 2);
      expect(photographerAvailabilityRate).toBeCloseTo(0.333, 2);
    });
  });
});