import axios from 'axios';

async function testMultiRoleCreativeStyle() {
  console.log('🧪 Testing Multi-Role Creative Style Persistence...\n');
  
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
        
        // Test Creative Style Save
        const testData = {
          visualStyles: ["cinematic", "documentary"],
          styleDescription: `Test ${account.role} creative style description`,
          influences: `Test ${account.role} influences description`,
          specialties: ["commercial", "narrative"],
          ...(account.role === 'editor' && { softwareProficiency: ["avid", "premiere"] }),
          ...(account.role === 'photographer' && { portfolioHighlights: ["headshots", "fashion"] }),
          ...(account.role === 'creator' && { contentTypes: ["videos", "reels"] })
        };
        
        const saveResponse = await axios.post(
          `${baseURL}/api/${account.endpoint}/${account.id}/questionnaire/creative-style`,
          testData,
          {
            headers: {
              'Content-Type': 'application/json',
              'Cookie': cookieHeader
            }
          }
        );
        
        if (saveResponse.data.success) {
          console.log('✅ Creative Style data saved successfully');
          console.log(`   Data: ${JSON.stringify(saveResponse.data.data).substring(0, 100)}...`);
          
          // Test questionnaire retrieval
          try {
            const retrieveResponse = await axios.get(
              `${baseURL}/api/${account.endpoint}/${account.id}/questionnaire`,
              {
                headers: {
                  'Cookie': cookieHeader
                }
              }
            );
            
            if (retrieveResponse.data.creativeStyle) {
              console.log('✅ Creative Style data retrieved successfully');
              console.log(`   Retrieved: ${JSON.stringify(retrieveResponse.data.creativeStyle).substring(0, 100)}...`);
            } else if (retrieveResponse.data.questionnaire?.creativeStyleData) {
              console.log('✅ Creative Style data found in JSONB field');
              console.log(`   JSONB Data: ${JSON.stringify(retrieveResponse.data.questionnaire.creativeStyleData).substring(0, 100)}...`);
            } else {
              console.log('⚠️  Creative Style data not found in response');
            }
          } catch (retrieveError) {
            console.log(`❌ Failed to retrieve questionnaire: ${retrieveError.response?.data?.error || retrieveError.message}`);
          }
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
  
  console.log('\n🎉 Multi-role Creative Style testing completed!');
}

testMultiRoleCreativeStyle().catch(console.error);