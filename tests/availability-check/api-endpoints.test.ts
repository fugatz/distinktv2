import { describe, it, test, expect, beforeAll, afterAll } from '@jest/globals';
import { sql } from 'drizzle-orm';
import { db } from '../../server/db';
import request from 'supertest';
import express from 'express';
import { createApp } from '../../server/app';

let app: express.Application;
let adminToken: string;
let clientToken: string;
let directorId: number;
let projectId: number;
let availabilityCheckId: number;

describe('Availability Check API Endpoints', () => {
  beforeAll(async () => {
    app = createApp();
    
    // Create test users and get auth tokens
    // This would normally be done through your auth system
    // For now, we'll create test data directly
    const adminUser = await db.execute(sql`
      INSERT INTO users (email, password, role)
      VALUES ('admin-test@test.com', 'hashed-password', 'admin')
      RETURNING id
    `);
    
    const clientUser = await db.execute(sql`
      INSERT INTO users (email, password, role)
      VALUES ('client-test@test.com', 'hashed-password', 'client')
      RETURNING id
    `);
    
    const directorUser = await db.execute(sql`
      INSERT INTO users (email, password, role)
      VALUES ('director-test@test.com', 'hashed-password', 'director')
      RETURNING id
    `);
    
    // Create director profile
    const directorProfile = await db.execute(sql`
      INSERT INTO director_profiles (user_id, first_name, last_name)
      VALUES (${directorUser.rows[0].id}, 'Test', 'Director')
      RETURNING id
    `);
    directorId = directorProfile.rows[0].id;
    
    // Create test project
    const project = await db.execute(sql`
      INSERT INTO projects (
        client_id, title, description, status, 
        shoot_date_start, shoot_date_end
      )
      VALUES (
        ${clientUser.rows[0].id}, 
        'Test Project', 
        'Test Description', 
        'active',
        CURRENT_DATE + INTERVAL '30 days',
        CURRENT_DATE + INTERVAL '32 days'
      )
      RETURNING id
    `);
    projectId = project.rows[0].id;
    
    // TODO: Setup authentication tokens
    // For now, we'll skip auth in tests
  });
  
  afterAll(async () => {
    // Cleanup test data
    await db.execute(sql`
      DELETE FROM availability_checks WHERE project_id = ${projectId}
    `);
    await db.execute(sql`
      DELETE FROM projects WHERE id = ${projectId}
    `);
    await db.execute(sql`
      DELETE FROM director_profiles WHERE id = ${directorId}
    `);
    await db.execute(sql`
      DELETE FROM users WHERE email LIKE '%-test@test.com'
    `);
  });
  
  describe('POST /api/availability-checks', () => {
    test('Create availability check with all fields', async () => {
      const payload = {
        projectId,
        directorId,
        creativeId: null,
        type: 'initial_check',
        gross_rate: 5000,
        net_rate: 4500,
        commission_amount: 500,
        commission_percentage: 10,
        final_client_rate: 5500,
        rate_type: 'day_rate',
        currency: 'USD',
        crew_members: ['DP', 'Gaffer'],
        equipment_needs: ['Camera', 'Lights'],
        location_requirements: 'Studio in LA',
        additional_notes: 'Test notes',
        auto_send: true,
        custom_message: 'Please confirm your availability',
        custom_subject: 'Availability Request',
        expires_days: 7
      };
      
      const response = await request(app)
        .post('/api/availability-checks')
        .send(payload)
        .expect(201);
      
      expect(response.body).toHaveProperty('id');
      expect(response.body.project_id).toBe(projectId);
      expect(response.body.director_id).toBe(directorId);
      expect(response.body.gross_rate).toBe('5000.00');
      expect(response.body.status).toBe('pending');
      expect(response.body).toHaveProperty('response_token');
      
      availabilityCheckId = response.body.id;
      
      console.log('✓ Created availability check with all fields');
    });
    
    test('Validate required fields', async () => {
      const response = await request(app)
        .post('/api/availability-checks')
        .send({})
        .expect(400);
      
      expect(response.body).toHaveProperty('error');
      console.log('✓ Validates required fields');
    });
    
    test('Validate rate calculations', async () => {
      const payload = {
        projectId,
        directorId,
        gross_rate: 5000,
        commission_percentage: 10
      };
      
      const response = await request(app)
        .post('/api/availability-checks')
        .send(payload)
        .expect(201);
      
      expect(response.body.net_rate).toBe('4500.00');
      expect(response.body.commission_amount).toBe('500.00');
      
      console.log('✓ Automatically calculates rates correctly');
    });
  });
  
  describe('GET /api/availability-checks/:id', () => {
    test('Get availability check details', async () => {
      const response = await request(app)
        .get(`/api/availability-checks/${availabilityCheckId}`)
        .expect(200);
      
      expect(response.body.id).toBe(availabilityCheckId);
      expect(response.body).toHaveProperty('project');
      expect(response.body).toHaveProperty('director');
      expect(response.body).toHaveProperty('gross_rate');
      
      console.log('✓ Returns availability check with related data');
    });
    
    test('Return 404 for non-existent check', async () => {
      await request(app)
        .get('/api/availability-checks/99999')
        .expect(404);
      
      console.log('✓ Returns 404 for non-existent check');
    });
  });
  
  describe('PATCH /api/availability-checks/:id', () => {
    test('Update availability check status', async () => {
      const response = await request(app)
        .patch(`/api/availability-checks/${availabilityCheckId}`)
        .send({
          status: 'confirmed',
          talent_notes: 'Available and excited!'
        })
        .expect(200);
      
      expect(response.body.status).toBe('confirmed');
      expect(response.body.talent_notes).toBe('Available and excited!');
      
      console.log('✓ Updates availability check status');
    });
    
    test('Update rate information', async () => {
      const response = await request(app)
        .patch(`/api/availability-checks/${availabilityCheckId}`)
        .send({
          negotiated_gross_rate: 4800,
          negotiated_net_rate: 4320,
          rate_notes: 'Negotiated 4% discount'
        })
        .expect(200);
      
      expect(response.body.negotiated_gross_rate).toBe('4800.00');
      expect(response.body.rate_notes).toBe('Negotiated 4% discount');
      
      console.log('✓ Updates negotiated rates');
    });
  });
  
  describe('POST /api/availability-checks/:id/respond', () => {
    test('Submit talent response with token', async () => {
      // Get the response token
      const check = await request(app)
        .get(`/api/availability-checks/${availabilityCheckId}`)
        .expect(200);
      
      const responseToken = check.body.response_token;
      
      const response = await request(app)
        .post(`/api/availability-checks/${availabilityCheckId}/respond`)
        .send({
          token: responseToken,
          response: 'confirmed',
          talent_notes: 'Available for these dates',
          rate_acceptable: true,
          counter_rate: null,
          conflicts: [],
          crew_confirmations: {
            DP: 'confirmed',
            Gaffer: 'checking'
          }
        })
        .expect(200);
      
      expect(response.body.status).toBe('confirmed');
      expect(response.body.talent_response).toBe('confirmed');
      expect(response.body.talent_responded_at).not.toBeNull();
      
      console.log('✓ Processes talent response correctly');
    });
    
    test('Reject invalid response token', async () => {
      await request(app)
        .post(`/api/availability-checks/${availabilityCheckId}/respond`)
        .send({
          token: 'invalid-token',
          response: 'confirmed'
        })
        .expect(403);
      
      console.log('✓ Rejects invalid response token');
    });
  });
  
  describe('GET /api/projects/:projectId/availability-checks', () => {
    test('List all availability checks for project', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}/availability-checks`)
        .expect(200);
      
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0].project_id).toBe(projectId);
      
      console.log('✓ Lists all availability checks for project');
    });
    
    test('Filter by status', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}/availability-checks?status=confirmed`)
        .expect(200);
      
      response.body.forEach(check => {
        expect(check.status).toBe('confirmed');
      });
      
      console.log('✓ Filters availability checks by status');
    });
  });
  
  describe('POST /api/availability-checks/:id/send-reminder', () => {
    test('Send reminder email', async () => {
      const response = await request(app)
        .post(`/api/availability-checks/${availabilityCheckId}/send-reminder`)
        .send({
          custom_message: 'Just following up on availability'
        })
        .expect(200);
      
      expect(response.body.reminder_count).toBeGreaterThan(0);
      expect(response.body.last_reminder_at).not.toBeNull();
      
      console.log('✓ Sends reminder and updates count');
    });
    
    test('Respect reminder limits', async () => {
      // Send multiple reminders to hit limit
      for (let i = 0; i < 3; i++) {
        await request(app)
          .post(`/api/availability-checks/${availabilityCheckId}/send-reminder`)
          .send({})
          .expect(200);
      }
      
      // This should fail due to limit
      await request(app)
        .post(`/api/availability-checks/${availabilityCheckId}/send-reminder`)
        .send({})
        .expect(429);
      
      console.log('✓ Enforces reminder limits');
    });
  });
  
  describe('DELETE /api/availability-checks/:id', () => {
    test('Soft delete availability check', async () => {
      const response = await request(app)
        .delete(`/api/availability-checks/${availabilityCheckId}`)
        .expect(200);
      
      expect(response.body.deleted_at).not.toBeNull();
      
      // Verify it's not returned in normal queries
      await request(app)
        .get(`/api/availability-checks/${availabilityCheckId}`)
        .expect(404);
      
      console.log('✓ Soft deletes availability check');
    });
  });
  
  describe('GET /api/availability-checks/analytics', () => {
    test('Get availability check analytics', async () => {
      const response = await request(app)
        .get('/api/availability-checks/analytics')
        .query({
          start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          end_date: new Date().toISOString()
        })
        .expect(200);
      
      expect(response.body).toHaveProperty('total_checks');
      expect(response.body).toHaveProperty('response_rate');
      expect(response.body).toHaveProperty('average_response_time');
      expect(response.body).toHaveProperty('confirmation_rate');
      expect(response.body).toHaveProperty('status_breakdown');
      
      console.log('✓ Returns analytics data');
    });
  });
  
  describe('POST /api/availability-checks/batch', () => {
    test('Create multiple availability checks', async () => {
      const payload = {
        projectId,
        talentIds: [directorId], // In real scenario, would have multiple
        type: 'initial_check',
        gross_rate: 5000,
        commission_percentage: 10,
        expires_days: 7,
        custom_message: 'Batch availability check'
      };
      
      const response = await request(app)
        .post('/api/availability-checks/batch')
        .send(payload)
        .expect(201);
      
      expect(response.body.created).toBe(1);
      expect(response.body.failed).toBe(0);
      expect(Array.isArray(response.body.checks)).toBe(true);
      
      console.log('✓ Creates batch availability checks');
    });
  });
});