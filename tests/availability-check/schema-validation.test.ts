import { describe, test, expect } from '@jest/globals';
import { db } from '../../server/db';
import { sql } from 'drizzle-orm';

describe('Availability Check Schema Validation', () => {
  
  test('availabilityChecks table has all required fields', async () => {
    // Get table schema
    const result = await db.execute(sql`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'availability_checks'
      ORDER BY ordinal_position
    `);
    
    const columns = result.rows.map(row => row.column_name);
    
    // Enhanced fields that should exist
    const requiredFields = [
      'id',
      'project_id',
      'director_id', 
      'creative_id',
      'role',
      'email_sent',
      'email_sent_at',
      'response_token',
      'expires_at',
      'created_at',
      'updated_at',
      
      // Interest & Availability fields
      'interested_status',
      'interested_timestamp',
      'availability_confirmed',
      'availability_notes',
      
      // Location fields
      'work_location',
      'work_country',
      'location_accepted',
      'location_notes',
      'travel_required',
      'travel_covered',
      
      // Rate fields
      'gross_rate',
      'net_rate',
      'talent_day_rate',
      'rate_accepted',
      'rate_notes',
      'rate_below_preference',
      
      // Legal & Work Authorization
      'legal_eligibility_confirmed',
      'legal_entity_type',
      'legal_entity_name',
      'work_authorization_status',
      'requires_visa',
      'visa_support_needed',
      
      // Commission fields
      'commission_percentage',
      'commission_amount',
      'final_client_rate',
      
      // Status tracking
      'response_completed_at',
      'reminder_sent_at',
      'final_status'
    ];
    
    // Check each required field exists
    for (const field of requiredFields) {
      expect(columns).toContain(field);
    }
    
    console.log(`✓ All ${requiredFields.length} required fields present in availabilityChecks table`);
  });

  test('creativeAvailabilityChecks table has all required fields', async () => {
    const result = await db.execute(sql`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'creative_availability_checks'
      ORDER BY ordinal_position
    `);
    
    const columns = result.rows.map(row => row.column_name);
    
    // Should have same fields as availabilityChecks
    const requiredFields = [
      'id',
      'project_id',
      'creative_id',
      'role',
      'email_sent',
      'interested_status',
      'work_location',
      'work_country',
      'gross_rate',
      'net_rate',
      'legal_eligibility_confirmed',
      'commission_percentage',
      'commission_amount'
    ];
    
    for (const field of requiredFields) {
      expect(columns).toContain(field);
    }
    
    console.log(`✓ All required fields present in creativeAvailabilityChecks table`);
  });

  test('availabilityEmailTemplates table exists with required fields', async () => {
    const result = await db.execute(sql`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'availability_email_templates'
      ORDER BY ordinal_position
    `);
    
    const columns = result.rows.map(row => row.column_name);
    
    const requiredFields = [
      'id',
      'name',
      'subject',
      'body_html',
      'body_text',
      'variables',
      'is_active',
      'created_at',
      'updated_at'
    ];
    
    for (const field of requiredFields) {
      expect(columns).toContain(field);
    }
    
    console.log('✓ availabilityEmailTemplates table has all required fields');
  });

  test('availabilityCheckConfig table exists with required fields', async () => {
    const result = await db.execute(sql`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'availability_check_config'
      ORDER BY ordinal_position
    `);
    
    const columns = result.rows.map(row => row.column_name);
    
    const requiredFields = [
      'id',
      'role',
      'commission_percentage',
      'day_rate_minimum',
      'day_rate_maximum',
      'requires_work_authorization',
      'auto_send_enabled',
      'reminder_days',
      'expiry_days'
    ];
    
    for (const field of requiredFields) {
      expect(columns).toContain(field);
    }
    
    console.log('✓ availabilityCheckConfig table has all required fields');
  });

  test('Check data types for critical fields', async () => {
    const result = await db.execute(sql`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'availability_checks'
      AND column_name IN (
        'gross_rate', 'net_rate', 'commission_amount',
        'commission_percentage', 'final_client_rate'
      )
    `);
    
    for (const row of result.rows) {
      if (row.column_name.includes('rate') || row.column_name.includes('amount')) {
        expect(row.data_type).toBe('numeric');
      }
      if (row.column_name === 'commission_percentage') {
        expect(row.data_type).toBe('numeric');
      }
    }
    
    console.log('✓ All financial fields have correct data types');
  });

  test('Check indexes exist for performance', async () => {
    const result = await db.execute(sql`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE tablename = 'availability_checks'
    `);
    
    const indexNames = result.rows.map(row => row.indexname);
    
    // Should have indexes on commonly queried fields
    const expectedIndexPatterns = [
      'project_id',
      'director_id',
      'creative_id',
      'response_token',
      'expires_at'
    ];
    
    for (const pattern of expectedIndexPatterns) {
      const hasIndex = indexNames.some(name => 
        name.toLowerCase().includes(pattern.replace('_', ''))
      );
      expect(hasIndex).toBe(true);
    }
    
    console.log('✓ All expected indexes are present');
  });
});