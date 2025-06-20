#!/usr/bin/env node

/**
 * Check BoldSign Template ID Configuration
 */

console.log('🔍 Checking BoldSign Template ID Configuration');
console.log('============================================================');

const creatorTemplateId = process.env.BOLDSIGN_CREATOR_TEMPLATE_ID;
const talentTemplateId = process.env.BOLDSIGN_TALENT_TEMPLATE_ID;
const apiKey = process.env.BOLDSIGN_API_KEY;
const apiUrl = process.env.BOLDSIGN_API_URL;

console.log('Environment Variables:');
console.log(`BOLDSIGN_API_KEY: ${apiKey ? 'SET (' + apiKey.substring(0, 8) + '...)' : 'NOT SET'}`);
console.log(`BOLDSIGN_API_URL: ${apiUrl || 'NOT SET'}`);
console.log(`BOLDSIGN_CREATOR_TEMPLATE_ID: ${creatorTemplateId || 'NOT SET'}`);
console.log(`BOLDSIGN_TALENT_TEMPLATE_ID: ${talentTemplateId || 'NOT SET'}`);

console.log('\nTemplate ID Analysis:');
if (creatorTemplateId) {
  console.log(`✅ Creator Template ID: "${creatorTemplateId}"`);
  console.log(`   Length: ${creatorTemplateId.length} characters`);
  console.log(`   Format: ${creatorTemplateId.includes('-') ? 'UUID-like' : 'Other'}`);
} else {
  console.log('❌ Creator Template ID: NOT CONFIGURED');
}

if (talentTemplateId) {
  console.log(`✅ Talent Template ID: "${talentTemplateId}"`);
  console.log(`   Length: ${talentTemplateId.length} characters`);
  console.log(`   Format: ${talentTemplateId.includes('-') ? 'UUID-like' : 'Other'}`);
} else {
  console.log('❌ Talent Template ID: NOT CONFIGURED');
}

console.log('\n============================================================');
if (!creatorTemplateId || !talentTemplateId) {
  console.log('⚠️ Missing template IDs - add them in Replit Secrets tab');
} else {
  console.log('✅ Both template IDs are configured - ready for testing');
}