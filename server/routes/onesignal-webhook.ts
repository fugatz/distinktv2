import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db';
import { availabilityChecks, availabilityNotificationLogs } from '../../shared/schema';
import { eq } from 'drizzle-orm';

const router = Router();

// OneSignal webhook events we care about
const HANDLED_EVENTS = [
  'notification.opened',
  'notification.clicked', 
  'email.delivered',
  'email.bounced',
  'email.opened',
  'email.clicked'
];

// POST /api/webhooks/onesignal - Handle OneSignal webhooks
router.post('/onesignal', async (req, res) => {
  try {
    const signature = req.headers['x-onesignal-signature'] as string;
    const rawBody = JSON.stringify(req.body);
    
    // Verify webhook signature
    if (!verifyWebhookSignature(rawBody, signature)) {
      console.log('Invalid OneSignal webhook signature');
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const event = req.body;
    
    // Only handle specific events
    if (!HANDLED_EVENTS.includes(event.event)) {
      console.log(`OneSignal webhook event not handled: ${event.event}`);
      return res.status(200).json({ message: 'Event not handled' });
    }

    // Process the webhook event
    await handleOneSignalWebhook(event.event, event);

    // Log the event for debugging
    console.log(`OneSignal webhook processed: ${event.event}`, {
      notificationId: event.notification_id,
      userId: event.user_id,
      customData: event.custom_data
    });

    res.status(200).json({ success: true, message: 'Webhook processed' });

  } catch (error) {
    console.error('OneSignal webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Handle OneSignal webhook events
async function handleOneSignalWebhook(eventType: string, eventData: any) {
  try {
    const notificationId = eventData.notification_id;
    const customData = eventData.custom_data || {};
    
    // Find the availability check associated with this notification
    const availabilityCheck = await db.select()
      .from(availabilityChecks)
      .where(eq(availabilityChecks.onesignalNotificationId, notificationId))
      .limit(1);

    if (!availabilityCheck.length) {
      console.log(`No availability check found for notification ID: ${notificationId}`);
      return;
    }

    const check = availabilityCheck[0];

    // Update availability check based on event type
    const updates: any = {};
    
    switch (eventType) {
      case 'email.delivered':
        updates.emailSent = true;
        break;
        
      case 'email.opened':
        updates.emailOpenedAt = new Date();
        updates.notificationOpens = (check.notificationOpens || 0) + 1;
        break;
        
      case 'email.clicked':
        updates.emailClickedAt = new Date();
        updates.notificationClicks = (check.notificationClicks || 0) + 1;
        break;
        
      case 'email.bounced':
        updates.status = 'email_bounced';
        updates.notificationSequenceStatus = 'failed';
        break;
        
      case 'notification.opened':
        updates.notificationOpens = (check.notificationOpens || 0) + 1;
        break;
        
      case 'notification.clicked':
        updates.notificationClicks = (check.notificationClicks || 0) + 1;
        break;
    }

    // Update the availability check if we have updates
    if (Object.keys(updates).length > 0) {
      await db.update(availabilityChecks)
        .set(updates)
        .where(eq(availabilityChecks.id, check.id));
    }

    // Log the webhook event
    await db.insert(availabilityNotificationLogs).values({
      availabilityCheckId: check.id,
      onesignalId: notificationId,
      notificationType: eventType.includes('email') ? 'email' : 'push',
      status: 'received',
      webhookData: eventData,
      receivedAt: new Date()
    });

    console.log(`Processed ${eventType} for availability check ${check.id}`);

  } catch (error) {
    console.error(`Error handling OneSignal webhook ${eventType}:`, error);
    throw error;
  }
}

// Verify OneSignal webhook signature
function verifyWebhookSignature(payload: string, signature: string | null): boolean {
  if (!signature || !process.env.ONESIGNAL_WEBHOOK_SECRET) {
    console.warn('OneSignal webhook signature verification disabled - no secret configured');
    return true; // Allow webhook in development if no secret is set
  }

  try {
    const expectedSignature = crypto
      .createHmac('sha256', process.env.ONESIGNAL_WEBHOOK_SECRET)
      .update(payload)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature.replace('sha256=', '')),
      Buffer.from(expectedSignature)
    );
  } catch (error) {
    console.error('Error verifying OneSignal webhook signature:', error);
    return false;
  }
}

export default router;