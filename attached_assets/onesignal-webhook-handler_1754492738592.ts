// app/api/webhooks/onesignal/route.ts
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { OneSignalAvailabilityService } from '@/lib/services/onesignal-availability.service';

// OneSignal webhook events we care about
const HANDLED_EVENTS = [
  'notification.opened',
  'notification.clicked',
  'email.delivered',
  'email.bounced',
  'email.opened',
  'email.clicked'
];

// POST /api/webhooks/onesignal
export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get('x-onesignal-signature');
    const rawBody = await req.text();
    
    // Verify webhook signature
    if (!verifyWebhookSignature(rawBody, signature)) {
      return new NextResponse('Invalid signature', { status: 401 });
    }

    const event = JSON.parse(rawBody);
    
    // Only handle specific events
    if (!HANDLED_EVENTS.includes(event.event)) {
      return new NextResponse('Event not handled', { status: 200 });
    }

    // Initialize service and handle the webhook
    const oneSignalService = new OneSignalAvailabilityService();
    await oneSignalService.handleWebhook(event.event, event);

    // Log the event for debugging
    console.log(`OneSignal webhook processed: ${event.event}`, {
      notificationId: event.notification_id,
      userId: event.user_id,
      customData: event.custom_data
    });

    return new NextResponse('Webhook processed', { status: 200 });

  } catch (error) {
    console.error('OneSignal webhook error:', error);
    return new NextResponse('Webhook processing failed', { status: 500 });
  }
}

// Verify OneSignal webhook signature
function verifyWebhookSignature(payload: string, signature: string | null): boolean {
  if (!signature || !process.env.ONESIGNAL_WEBHOOK_SECRET) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', process.env.ONESIGNAL_WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}