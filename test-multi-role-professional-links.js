import axios from 'axios';

async function testMultiRoleProfessionalLinks() {
  console.log('🧪 Testing Multi-Role Professional Links Persistence...\n');
  
  const baseURL = 'http://localhost:5000';
  
  // Test accounts
  const testAccounts = [
    {
      email: 'cedit@somethingmassive.com',
      role: 'editor',
      id: 5,
      endpoint: 'editors'
    },
    {
      email: 'robherman@icloud.com', 
      role: 'photographer',
      id: 7,
      endpoint: 'photographers'
    },
    {
      email: 'david.thompson@creator.test',
      role: 'creator', 
      id: 6,
      endpoint: 'creators'
    }
  ];

  for (const account of testAccounts) {
    console.log(`\n🔍 Testing ${account.role.toUpperCase()} (${account.email}):`);
    
    try {
      // Login
      const loginResponse = await axios.post(`${baseURL}/api/login`, {
        email: account.email,
        password: 'password'
      });
      
      if (loginResponse.data.message === 'Login successful') {
        console.log('✅ Login successful');
        
        const cookies = loginResponse.headers['set-cookie'];
        const cookieHeader = cookies ? cookies.join('; ') : '';
        
        // Test Professional Links Save
        const testData = {
          website: `https://${account.role}-portfolio.com`,
          instagram: `@${account.role}_test`,
          linkedin: `linkedin.com/in/${account.role}`,
          notableBrands: `Nike, Adidas, ${account.role} Brand`,
          awardsRecognition: `${account.role} Award 2024`,
          ...(account.role === 'creator' && { 
            tiktok: '@creator_tiktok',
            youtube: 'CreatorChannel'
          })
        };
        
        const saveResponse = await axios.post(
          `${baseURL}/api/${account.endpoint}/${account.id}/questionnaire/professional-links`,
          testData,
          {
            headers: {
              'Content-Type': 'application/json',
              'Cookie': cookieHeader
            }
          }
        );
        
        if (saveResponse.data.success) {
          console.log('✅ Professional Links data saved successfully');
          console.log(`   Data: ${JSON.stringify(saveResponse.data.data).substring(0, 100)}...`);
        } else {
          console.log(`❌ Failed to save: ${saveResponse.data.message || 'Unknown error'}`);
        }
      } else {
        console.log(`❌ Login failed: ${loginResponse.data.message}`);
      }
      
    } catch (error) {
      console.log(`❌ Error: ${error.response?.data?.message || error.message}`);
    }
  }
  
  console.log('\n🎉 Multi-role Professional Links testing completed!');
}

testMultiRoleProfessionalLinks().catch(console.error);