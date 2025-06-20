#!/usr/bin/env node

/**
 * BoldSign Template Validation Test
 * Tests if templates exist and are accessible
 */

import fetch from 'node-fetch';

async function validateBoldSignTemplates() {
  console.log('🔍 Validating BoldSign Templates');
  console.log('============================================================');

  const apiKey = process.env.BOLDSIGN_API_KEY;
  const apiUrl = process.env.BOLDSIGN_API_URL;
  const creatorTemplateId = process.env.BOLDSIGN_CREATOR_TEMPLATE_ID;
  const talentTemplateId = process.env.BOLDSIGN_TALENT_TEMPLATE_ID;

  if (!apiKey || !apiUrl) {
    console.log('❌ BoldSign API credentials not configured');
    return;
  }

  try {
    // Test 1: List all templates to see what's available
    console.log('📋 Fetching available templates...');
    const listResponse = await fetch(`${apiUrl}/v1/template/list?PageSize=50`, {
      method: 'GET',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json'
      }
    });

    if (listResponse.ok) {
      const templates = await listResponse.json();
      console.log(`✅ Found ${templates.result?.length || 0} templates in your account`);
      
      if (templates.result && templates.result.length > 0) {
        console.log('\nAvailable Templates:');
        templates.result.forEach(template => {
          console.log(`   - ${template.templateName} (ID: ${template.templateId})`);
        });
      }

      // Check if our configured templates exist
      const foundCreator = templates.result?.find(t => t.templateId === creatorTemplateId);
      const foundTalent = templates.result?.find(t => t.templateId === talentTemplateId);

      console.log('\nTemplate Validation:');
      console.log(`Creator Template (${creatorTemplateId}): ${foundCreator ? '✅ Found' : '❌ Not Found'}`);
      if (foundCreator) {
        console.log(`   Name: ${foundCreator.templateName}`);
        console.log(`   Status: ${foundCreator.status}`);
      }

      if (talentTemplateId) {
        console.log(`Talent Template (${talentTemplateId}): ${foundTalent ? '✅ Found' : '❌ Not Found'}`);
        if (foundTalent) {
          console.log(`   Name: ${foundTalent.templateName}`);
          console.log(`   Status: ${foundTalent.status}`);
        }
      } else {
        console.log('Talent Template: ❌ Not Configured');
      }

    } else {
      console.log(`❌ Failed to fetch templates: ${listResponse.status}`);
      const error = await listResponse.text();
      console.log(`   Error: ${error}`);
    }

  } catch (error) {
    console.error('❌ Template validation failed:', error.message);
  }

  console.log('\n============================================================');
  console.log('Next Steps:');
  if (!talentTemplateId) {
    console.log('1. Add BOLDSIGN_TALENT_TEMPLATE_ID to Replit Secrets');
  }
  console.log('2. Verify template IDs match those shown above');
  console.log('3. Ensure templates are in "Active" status');
}

// Run the validation
validateBoldSignTemplates().catch(console.error);