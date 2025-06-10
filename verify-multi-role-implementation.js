#!/usr/bin/env node

import { Pool } from 'pg';
import fetch from 'node-fetch';

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function verifyDatabaseSchema() {
  console.log('🔍 Verifying Database Schema...\n');
  
  const requiredTables = [
    'photographer_profiles',
    'photographer_portfolio_items', 
    'photographer_tags',
    'photographer_questionnaire_responses',
    'editor_profiles',
    'editor_portfolio_items',
    'editor_tags', 
    'project_role_requirements',
    'creative_availability_checks'
  ];

  try {
    // Check if all required tables exist
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = ANY($1)
      ORDER BY table_name
    `;
    
    const tablesResult = await pool.query(tablesQuery, [requiredTables]);
    const existingTables = tablesResult.rows.map(row => row.table_name);
    
    console.log('✅ Required Tables Status:');
    requiredTables.forEach(table => {
      const exists = existingTables.includes(table);
      console.log(`   ${exists ? '✅' : '❌'} ${table}`);
    });
    
    // Verify photographer_profiles structure
    console.log('\n🔍 Photographer Profiles Table Structure:');
    const ppColumns = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'photographer_profiles'
      ORDER BY ordinal_position
    `);
    
    const requiredPhotographerFields = [
      'id', 'user_id', 'bio', 'location', 'website', 'available_for_work',
      'experience_level', 'portfolio_urls', 'photo_url', 'specialty',
      'equipment_list', 'studio_access', 'studio_location', 'portfolio_website',
      'publication_credits', 'shooting_style', 'post_production_capable',
      'gender', 'nationality', 'territories', 'day_rate', 'passports',
      'instagram_url', 'snapchat_url', 'phone_number', 'immigration_status',
      'agreement_accepted', 'agreement_accepted_date', 'agreement_accepted_by_admin',
      'agreement_version', 'signature_request_id', 'signature_url', 
      'signature_status', 'signature_completed_at', 'press_content',
      'extended_bio', 'contact_info', 'visa_details', 'work_restrictions',
      'created_at', 'updated_at'
    ];
    
    const photographerColumns = ppColumns.rows.map(row => row.column_name);
    requiredPhotographerFields.forEach(field => {
      const exists = photographerColumns.includes(field);
      console.log(`   ${exists ? '✅' : '❌'} ${field}`);
    });
    
    // Verify editor_profiles structure
    console.log('\n🔍 Editor Profiles Table Structure:');
    const epColumns = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'editor_profiles'
      ORDER BY ordinal_position
    `);
    
    const requiredEditorFields = [
      'id', 'user_id', 'bio', 'location', 'website', 'available_for_work',
      'experience_level', 'portfolio_urls', 'photo_url', 'software_proficiency',
      'editing_style', 'specialties', 'color_grading_capable', 'motion_graphics_capable',
      'sound_design_capable', 'hardware_setup', 'remote_capable', 'gender',
      'nationality', 'territories', 'day_rate', 'passports', 'instagram_url',
      'phone_number', 'immigration_status', 'agreement_accepted', 
      'agreement_accepted_date', 'signature_request_id', 'signature_url',
      'signature_status', 'signature_completed_at', 'press_content',
      'extended_bio', 'contact_info', 'visa_details', 'work_restrictions',
      'created_at', 'updated_at'
    ];
    
    const editorColumns = epColumns.rows.map(row => row.column_name);
    requiredEditorFields.forEach(field => {
      const exists = editorColumns.includes(field);
      console.log(`   ${exists ? '✅' : '❌'} ${field}`);
    });
    
    console.log('\n✅ Database schema verification complete');
    
  } catch (error) {
    console.error('❌ Database verification failed:', error.message);
  }
}

async function verifyAPIEndpoints() {
  console.log('\n🔍 Verifying API Endpoints...\n');
  
  const baseUrl = 'http://localhost:5000';
  const endpoints = [
    { method: 'GET', path: '/api/photographers/search', description: 'Photographer Search' },
    { method: 'GET', path: '/api/editors/search', description: 'Editor Search' },
    { method: 'GET', path: '/api/creatives/search', description: 'Unified Creative Search' }
  ];
  
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(`${baseUrl}${endpoint.path}`);
      const status = response.status;
      console.log(`   ${status === 200 ? '✅' : '❌'} ${endpoint.description}: ${status}`);
      
      if (status === 200) {
        const data = await response.json();
        console.log(`      Response structure: ${JSON.stringify(Object.keys(data))}`);
      } else {
        const error = await response.text();
        console.log(`      Error: ${error.substring(0, 100)}...`);
      }
    } catch (error) {
      console.log(`   ❌ ${endpoint.description}: Connection failed`);
    }
  }
}

async function verifyIndexes() {
  console.log('\n🔍 Verifying Database Indexes...\n');
  
  try {
    const indexQuery = `
      SELECT 
        schemaname,
        tablename,
        indexname,
        indexdef
      FROM pg_indexes 
      WHERE schemaname = 'public'
      AND (tablename LIKE '%photographer%' OR tablename LIKE '%editor%' OR tablename LIKE '%creative%' OR tablename LIKE '%project_role%')
      ORDER BY tablename, indexname
    `;
    
    const indexes = await pool.query(indexQuery);
    
    console.log('✅ Database Indexes:');
    indexes.rows.forEach(index => {
      console.log(`   ✅ ${index.tablename}.${index.indexname}`);
    });
    
    console.log(`\nTotal indexes found: ${indexes.rows.length}`);
    
  } catch (error) {
    console.error('❌ Index verification failed:', error.message);
  }
}

async function testDatabaseOperations() {
  console.log('\n🔍 Testing Database Operations...\n');
  
  try {
    // Test photographer profiles query
    const ppResult = await pool.query('SELECT COUNT(*) as count FROM photographer_profiles');
    console.log(`   ✅ Photographer profiles table: ${ppResult.rows[0].count} records`);
    
    // Test editor profiles query  
    const epResult = await pool.query('SELECT COUNT(*) as count FROM editor_profiles');
    console.log(`   ✅ Editor profiles table: ${epResult.rows[0].count} records`);
    
    // Test portfolio items
    const ppiResult = await pool.query('SELECT COUNT(*) as count FROM photographer_portfolio_items');
    console.log(`   ✅ Photographer portfolio items: ${ppiResult.rows[0].count} records`);
    
    const epiResult = await pool.query('SELECT COUNT(*) as count FROM editor_portfolio_items');
    console.log(`   ✅ Editor portfolio items: ${epiResult.rows[0].count} records`);
    
    // Test join operations
    const joinResult = await pool.query(`
      SELECT COUNT(*) as count 
      FROM photographer_profiles pp
      INNER JOIN users u ON pp.user_id = u.id
    `);
    console.log(`   ✅ Photographer-User join query: ${joinResult.rows[0].count} records`);
    
  } catch (error) {
    console.error('❌ Database operation test failed:', error.message);
  }
}

async function main() {
  console.log('🚀 Multi-Role Platform Implementation Verification\n');
  console.log('='.repeat(60));
  
  await verifyDatabaseSchema();
  await verifyIndexes();
  await testDatabaseOperations();
  await verifyAPIEndpoints();
  
  console.log('\n' + '='.repeat(60));
  console.log('✅ Verification Complete');
  
  await pool.end();
}

// Handle fetch polyfill for Node.js
if (typeof fetch === 'undefined') {
  console.log('Installing fetch for Node.js...');
  global.fetch = require('node-fetch');
}

main().catch(console.error);