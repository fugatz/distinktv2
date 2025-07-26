#!/usr/bin/env node

// Quick utility to update completion percentages for all existing directors
// Run with: node update-completion-percentages.js

import { Pool } from 'pg';

async function updateAllCompletionPercentages() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/distinkt'
  });

  try {
    console.log('🔍 Updating completion percentages for all directors...');
    
    // Get all director questionnaires that need updating
    const result = await pool.query(`
      SELECT 
        dq.id as questionnaire_id,
        dq.director_id,
        dq.completion_percentage,
        dq.completed_at,
        -- Check which sections are complete
        CASE WHEN dbi.id IS NOT NULL THEN 1 ELSE 0 END as has_basic_info,
        CASE WHEN dcs.id IS NOT NULL THEN 1 ELSE 0 END as has_creative_style,
        CASE WHEN dq.project_preferences_data IS NOT NULL THEN 1 ELSE 0 END as has_project_prefs,
        CASE WHEN dq.working_style_data IS NOT NULL THEN 1 ELSE 0 END as has_working_style,
        CASE WHEN dq.career_focus_data IS NOT NULL THEN 1 ELSE 0 END as has_career_focus,
        CASE WHEN dq.availability_data IS NOT NULL THEN 1 ELSE 0 END as has_availability,
        CASE WHEN dq.open_ended_data IS NOT NULL THEN 1 ELSE 0 END as has_open_ended
      FROM director_questionnaires dq
      LEFT JOIN director_basic_info dbi ON dq.basic_info_id = dbi.id
      LEFT JOIN director_creative_styles dcs ON dq.creative_style_id = dcs.id
      ORDER BY dq.director_id
    `);

    console.log(`Found ${result.rows.length} director questionnaires to update`);

    for (const row of result.rows) {
      const completedSections = row.has_basic_info + row.has_creative_style + row.has_project_prefs + 
                              row.has_working_style + row.has_career_focus + row.has_availability + row.has_open_ended;
      const totalSections = 7;
      const completionPercentage = Math.round((completedSections / totalSections) * 100);
      const isComplete = completionPercentage === 100;

      // Only update if the percentage has changed
      if (row.completion_percentage !== completionPercentage || 
          (isComplete && !row.completed_at) || 
          (!isComplete && row.completed_at)) {
        
        await pool.query(`
          UPDATE director_questionnaires 
          SET 
            completion_percentage = $1,
            completed_at = $2,
            updated_at = NOW()
          WHERE id = $3
        `, [
          completionPercentage, 
          isComplete ? new Date() : null, 
          row.questionnaire_id
        ]);

        console.log(`✅ Updated director ${row.director_id}: ${row.completion_percentage}% → ${completionPercentage}%${isComplete ? ' (COMPLETE)' : ''}`);
      } else {
        console.log(`⏸️  Director ${row.director_id}: Already correct (${completionPercentage}%)`);
      }
    }

    console.log('🎉 All completion percentages updated!');
    
  } catch (error) {
    console.error('❌ Error updating completion percentages:', error);
  } finally {
    await pool.end();
  }
}

// Run the update
updateAllCompletionPercentages();