import { db } from '../db.js';
import { 
  availabilityEmailTemplates, 
  availabilityCheckSequenceSteps,
  availabilityCheckSequences 
} from '@shared/schema.js';
import { eq, and } from 'drizzle-orm';

/**
 * Seed default availability check email templates and sequences
 * This is idempotent - safe to run multiple times
 */
export async function seedAvailabilityData() {
  console.log('🌱 Seeding availability check templates and sequences...');

  try {
    // 1. Check if templates already exist
    const existingTemplates = await db.select().from(availabilityEmailTemplates).limit(1);
    
    let initialTemplate, reminderTemplate, finalTemplate;
    
    if (existingTemplates.length > 0) {
      console.log('✅ Email templates already exist, checking by type');
      
      // Query templates by templateType to ensure we get the correct ones
      const [initial] = await db.select()
        .from(availabilityEmailTemplates)
        .where(eq(availabilityEmailTemplates.templateType, 'initial'))
        .limit(1);
      
      const [reminder] = await db.select()
        .from(availabilityEmailTemplates)
        .where(eq(availabilityEmailTemplates.templateType, 'reminder'))
        .limit(1);
      
      const [final] = await db.select()
        .from(availabilityEmailTemplates)
        .where(eq(availabilityEmailTemplates.templateType, 'final'))
        .limit(1);
      
      // If any templates are missing, fall through to create them
      if (!initial || !reminder || !final) {
        console.log('⚠️  Some templates missing, recreating all templates');
        // Continue to creation block
      } else {
        initialTemplate = [initial];
        reminderTemplate = [reminder];
        finalTemplate = [final];
        console.log('✅ All templates found and loaded');
      }
    }
    
    if (!initialTemplate || !reminderTemplate || !finalTemplate) {
      // 2. Create email templates
    initialTemplate = await db.insert(availabilityEmailTemplates).values({
      name: 'Initial Availability Check',
      subject: 'New Project Opportunity: {{projectTitle}}',
      templateType: 'initial',
      isActive: true,
      htmlContent: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 20px; text-align: center; border-bottom: 1px solid #eeeeee;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">New Project Opportunity</h1>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 30px 40px;">
              <p style="margin: 0 0 20px; font-size: 16px; line-height: 24px; color: #4a4a4a;">
                Hi {{talentName}},
              </p>
              
              <p style="margin: 0 0 20px; font-size: 16px; line-height: 24px; color: #4a4a4a;">
                We have an exciting new project that matches your creative style and expertise. <strong>{{clientName}}</strong> is looking for talent for their upcoming project.
              </p>

              <div style="background-color: #f8f9fa; border-left: 4px solid #0066cc; padding: 20px; margin: 30px 0; border-radius: 4px;">
                <h2 style="margin: 0 0 15px; font-size: 18px; font-weight: 600; color: #1a1a1a;">Project Details</h2>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding: 6px 0; font-size: 14px; color: #666;">
                      <strong style="color: #1a1a1a;">Project:</strong>
                    </td>
                    <td style="padding: 6px 0; font-size: 14px; color: #4a4a4a;">
                      {{projectTitle}}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; font-size: 14px; color: #666;">
                      <strong style="color: #1a1a1a;">Shoot Date:</strong>
                    </td>
                    <td style="padding: 6px 0; font-size: 14px; color: #4a4a4a;">
                      {{shootDate}}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; font-size: 14px; color: #666;">
                      <strong style="color: #1a1a1a;">Location:</strong>
                    </td>
                    <td style="padding: 6px 0; font-size: 14px; color: #4a4a4a;">
                      {{location}}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; font-size: 14px; color: #666;">
                      <strong style="color: #1a1a1a;">Budget:</strong>
                    </td>
                    <td style="padding: 6px 0; font-size: 14px; color: #4a4a4a;">
                      {{budget}}
                    </td>
                  </tr>
                </table>
              </div>

              <p style="margin: 0 0 30px; font-size: 16px; line-height: 24px; color: #4a4a4a;">
                Are you available and interested in this project? Please let us know your availability by clicking one of the buttons below.
              </p>

              <!-- CTA Buttons -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 10px 0;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding: 0 10px;">
                          <a href="{{responseUrl}}?response=interested" style="display: inline-block; padding: 14px 32px; background-color: #22c55e; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
                            ✓ I'm Available & Interested
                          </a>
                        </td>
                        <td style="padding: 0 10px;">
                          <a href="{{responseUrl}}?response=maybe" style="display: inline-block; padding: 14px 32px; background-color: #f59e0b; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
                            ? Maybe / Need More Info
                          </a>
                        </td>
                      </tr>
                      <tr>
                        <td colspan="2" align="center" style="padding-top: 20px;">
                          <a href="{{responseUrl}}?response=unavailable" style="display: inline-block; padding: 14px 32px; background-color: #6b7280; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
                            ✗ Not Available
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <p style="margin: 30px 0 0; font-size: 14px; line-height: 20px; color: #6b7280; text-align: center;">
                Please respond within <strong>72 hours</strong> to be considered for this opportunity.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 30px 40px; background-color: #f8f9fa; border-top: 1px solid #eeeeee; border-radius: 0 0 8px 8px;">
              <p style="margin: 0 0 10px; font-size: 14px; line-height: 20px; color: #6b7280; text-align: center;">
                Best regards,<br>
                <strong>The Distinkt Team</strong>
              </p>
              <p style="margin: 0; font-size: 12px; line-height: 18px; color: #9ca3af; text-align: center;">
                This is an automated availability check. You received this because you're a registered creative professional on Distinkt.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
      textContent: `Hi {{talentName}},

We have an exciting new project that matches your creative style and expertise. {{clientName}} is looking for talent for their upcoming project.

PROJECT DETAILS:
- Project: {{projectTitle}}
- Shoot Date: {{shootDate}}
- Location: {{location}}
- Budget: {{budget}}

Are you available and interested in this project?

Respond here: {{responseUrl}}

Please respond within 72 hours to be considered for this opportunity.

Best regards,
The Distinkt Team`
    }).returning();

    console.log('✅ Created initial email template');

    reminderTemplate = await db.insert(availabilityEmailTemplates).values({
      name: 'Availability Check Reminder',
      subject: 'Reminder: {{projectTitle}} - Still Interested?',
      templateType: 'reminder',
      isActive: true,
      htmlContent: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 20px; text-align: center; border-bottom: 1px solid #eeeeee;">
              <h1 style="margin: 0; font-size: 22px; font-weight: 600; color: #1a1a1a;">Quick Reminder: Project Opportunity</h1>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 30px 40px;">
              <p style="margin: 0 0 20px; font-size: 16px; line-height: 24px; color: #4a4a4a;">
                Hi {{talentName}},
              </p>
              
              <p style="margin: 0 0 20px; font-size: 16px; line-height: 24px; color: #4a4a4a;">
                We wanted to follow up on the project opportunity we sent you earlier for <strong>{{projectTitle}}</strong>.
              </p>

              <p style="margin: 0 0 30px; font-size: 16px; line-height: 24px; color: #4a4a4a;">
                If you're still interested and available, please let us know by responding below. We'd love to include you in consideration for this project!
              </p>

              <!-- CTA Buttons -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 10px 0;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding: 0 10px;">
                          <a href="{{responseUrl}}?response=interested" style="display: inline-block; padding: 14px 32px; background-color: #22c55e; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
                            ✓ Yes, I'm Interested
                          </a>
                        </td>
                        <td style="padding: 0 10px;">
                          <a href="{{responseUrl}}?response=unavailable" style="display: inline-block; padding: 14px 32px; background-color: #6b7280; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
                            ✗ Not Available
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 30px 0; border-radius: 4px;">
                <p style="margin: 0; font-size: 14px; line-height: 20px; color: #92400e;">
                  ⏰ <strong>Time sensitive:</strong> The client is finalizing their shortlist soon. Please respond at your earliest convenience.
                </p>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 30px 40px; background-color: #f8f9fa; border-top: 1px solid #eeeeee; border-radius: 0 0 8px 8px;">
              <p style="margin: 0 0 10px; font-size: 14px; line-height: 20px; color: #6b7280; text-align: center;">
                Best regards,<br>
                <strong>The Distinkt Team</strong>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
      textContent: `Hi {{talentName}},

We wanted to follow up on the project opportunity we sent you earlier for {{projectTitle}}.

If you're still interested and available, please let us know by responding here: {{responseUrl}}

⏰ TIME SENSITIVE: The client is finalizing their shortlist soon. Please respond at your earliest convenience.

Best regards,
The Distinkt Team`
    }).returning();

    console.log('✅ Created reminder email template');

    finalTemplate = await db.insert(availabilityEmailTemplates).values({
      name: 'Final Availability Check',
      subject: 'Last Chance: {{projectTitle}} Opportunity',
      templateType: 'final',
      isActive: true,
      htmlContent: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 20px; text-align: center; border-bottom: 1px solid #eeeeee;">
              <h1 style="margin: 0; font-size: 22px; font-weight: 600; color: #1a1a1a;">Final Call: {{projectTitle}}</h1>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 30px 40px;">
              <p style="margin: 0 0 20px; font-size: 16px; line-height: 24px; color: #4a4a4a;">
                Hi {{talentName}},
              </p>
              
              <p style="margin: 0 0 20px; font-size: 16px; line-height: 24px; color: #4a4a4a;">
                This is our final attempt to reach you about the <strong>{{projectTitle}}</strong> opportunity with {{clientName}}.
              </p>

              <div style="background-color: #fee2e2; border-left: 4px solid #ef4444; padding: 15px; margin: 30px 0; border-radius: 4px;">
                <p style="margin: 0; font-size: 14px; line-height: 20px; color: #991b1b;">
                  ⚠️ <strong>Deadline approaching:</strong> If we don't hear from you within the next 24 hours, we'll assume you're not available for this project.
                </p>
              </div>

              <p style="margin: 0 0 30px; font-size: 16px; line-height: 24px; color: #4a4a4a;">
                We understand schedules can be busy, but we'd hate for you to miss out on this opportunity if you're interested!
              </p>

              <!-- CTA Buttons -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 10px 0;">
                    <a href="{{responseUrl}}?response=interested" style="display: inline-block; padding: 16px 40px; background-color: #22c55e; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                      ✓ Yes, I'm Still Interested!
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 30px 0 0; font-size: 14px; line-height: 20px; color: #6b7280; text-align: center;">
                Click the button above or reply to this email to confirm your interest.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 30px 40px; background-color: #f8f9fa; border-top: 1px solid #eeeeee; border-radius: 0 0 8px 8px;">
              <p style="margin: 0 0 10px; font-size: 14px; line-height: 20px; color: #6b7280; text-align: center;">
                Best regards,<br>
                <strong>The Distinkt Team</strong>
              </p>
              <p style="margin: 10px 0 0; font-size: 12px; line-height: 18px; color: #9ca3af; text-align: center;">
                No hard feelings if you can't make it this time - we'll keep you in mind for future opportunities!
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
      textContent: `Hi {{talentName}},

This is our final attempt to reach you about the {{projectTitle}} opportunity with {{clientName}}.

⚠️ DEADLINE APPROACHING: If we don't hear from you within the next 24 hours, we'll assume you're not available for this project.

We understand schedules can be busy, but we'd hate for you to miss out on this opportunity if you're interested!

Respond here: {{responseUrl}}

Click the link above or reply to this email to confirm your interest.

Best regards,
The Distinkt Team

No hard feelings if you can't make it this time - we'll keep you in mind for future opportunities!`
    }).returning();

    console.log('✅ Created final email template');
    }

    // 3. Get or create the default sequence
    let [defaultSequence] = await db.select()
      .from(availabilityCheckSequences)
      .where(eq(availabilityCheckSequences.id, 1))
      .limit(1);

    if (!defaultSequence) {
      [defaultSequence] = await db.insert(availabilityCheckSequences).values({
        name: 'default_availability_sequence',
        description: 'Standard 3-step follow-up sequence for availability checks',
        isActive: true,
        initialDelayHours: 0,
      }).returning();
      console.log('✅ Created default availability sequence');
    } else {
      console.log('✅ Using existing default sequence');
    }

    // 4. Check which sequence steps exist
    const existingSteps = await db.select()
      .from(availabilityCheckSequenceSteps)
      .where(eq(availabilityCheckSequenceSteps.sequenceId, defaultSequence.id));

    const existingStepOrders = new Set(existingSteps.map(s => s.stepOrder));
    const hasAllSteps = existingStepOrders.has(1) && existingStepOrders.has(2) && existingStepOrders.has(3);

    if (existingSteps.length > 0) {
      console.log(`✅ Found ${existingSteps.length} existing sequence steps, updating all fields to ensure correct configuration`);
      
      // Update ALL fields (not just template IDs) to fix any incorrect timing or configuration
      // Step 1: Initial
      await db.update(availabilityCheckSequenceSteps)
        .set({ 
          delayHours: 0,
          notificationType: 'email',
          subject: 'New Project Opportunity: {{projectTitle}}',
          emailTemplateId: initialTemplate[0].id,
          conditionType: 'always'
        })
        .where(
          and(
            eq(availabilityCheckSequenceSteps.sequenceId, defaultSequence.id),
            eq(availabilityCheckSequenceSteps.stepOrder, 1)
          )
        );
      
      // Step 2: Reminder at 24h
      await db.update(availabilityCheckSequenceSteps)
        .set({ 
          delayHours: 24,
          notificationType: 'email',
          subject: 'Reminder: {{projectTitle}} - Still Interested?',
          emailTemplateId: reminderTemplate[0].id,
          conditionType: 'no_response'
        })
        .where(
          and(
            eq(availabilityCheckSequenceSteps.sequenceId, defaultSequence.id),
            eq(availabilityCheckSequenceSteps.stepOrder, 2)
          )
        );
      
      // Step 3: Final at 48h
      await db.update(availabilityCheckSequenceSteps)
        .set({ 
          delayHours: 48,
          notificationType: 'email',
          subject: 'Last Chance: {{projectTitle}} Opportunity',
          emailTemplateId: finalTemplate[0].id,
          conditionType: 'no_response'
        })
        .where(
          and(
            eq(availabilityCheckSequenceSteps.sequenceId, defaultSequence.id),
            eq(availabilityCheckSequenceSteps.stepOrder, 3)
          )
        );
      
      console.log('✅ All existing sequence steps updated with correct timing (0h/24h/48h)');
      
      // Check if any steps are missing and insert them
      if (!hasAllSteps) {
        console.log('⚠️  Some steps missing, inserting missing steps');
        
        const stepsToInsert = [];
        
        if (!existingStepOrders.has(1)) {
          stepsToInsert.push({
            sequenceId: defaultSequence.id,
            stepOrder: 1,
            delayHours: 0,
            notificationType: 'email',
            subject: 'New Project Opportunity: {{projectTitle}}',
            emailTemplateId: initialTemplate[0].id,
            conditionType: 'always',
          });
        }
        
        if (!existingStepOrders.has(2)) {
          stepsToInsert.push({
            sequenceId: defaultSequence.id,
            stepOrder: 2,
            delayHours: 24,
            notificationType: 'email',
            subject: 'Reminder: {{projectTitle}} - Still Interested?',
            emailTemplateId: reminderTemplate[0].id,
            conditionType: 'no_response',
          });
        }
        
        if (!existingStepOrders.has(3)) {
          stepsToInsert.push({
            sequenceId: defaultSequence.id,
            stepOrder: 3,
            delayHours: 48,
            notificationType: 'email',
            subject: 'Last Chance: {{projectTitle}} Opportunity',
            emailTemplateId: finalTemplate[0].id,
            conditionType: 'no_response',
          });
        }
        
        if (stepsToInsert.length > 0) {
          await db.insert(availabilityCheckSequenceSteps).values(stepsToInsert);
          console.log(`✅ Inserted ${stepsToInsert.length} missing steps`);
        }
      }
    } else {
      // 5. Create sequence steps
      await db.insert(availabilityCheckSequenceSteps).values([
        {
          sequenceId: defaultSequence.id,
          stepOrder: 1,
          delayHours: 0,
          notificationType: 'email',
          subject: 'New Project Opportunity: {{projectTitle}}',
          emailTemplateId: initialTemplate[0].id,
          conditionType: 'always',
        },
        {
          sequenceId: defaultSequence.id,
          stepOrder: 2,
          delayHours: 24, // 24 hours after initial
          notificationType: 'email',
          subject: 'Reminder: {{projectTitle}} - Still Interested?',
          emailTemplateId: reminderTemplate[0].id,
          conditionType: 'no_response',
        },
        {
          sequenceId: defaultSequence.id,
          stepOrder: 3,
          delayHours: 48, // 48 hours after initial (24 hours after reminder)
          notificationType: 'email',
          subject: 'Last Chance: {{projectTitle}} Opportunity',
          emailTemplateId: finalTemplate[0].id,
          conditionType: 'no_response',
        },
      ]);

      console.log('✅ Created 3 sequence steps (initial, reminder at 24h, final at 48h)');
    }
    console.log('🎉 Availability data seeding complete!');

  } catch (error) {
    console.error('❌ Error seeding availability data:', error);
    throw error;
  }
}

// Allow running directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedAvailabilityData()
    .then(() => {
      console.log('✅ Seed completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seed failed:', error);
      process.exit(1);
    });
}
