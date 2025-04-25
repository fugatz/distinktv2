import fetch from 'node-fetch';
import { User } from '@shared/schema';

async function testAdminApi() {
  console.log('Testing admin API...');
  
  // Step 1: Login as admin
  const loginResponse = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: 'admin@distinkt.co',
      password: 'admin123'
    }),
    redirect: 'manual',
    credentials: 'include'
  });
  
  if (!loginResponse.ok) {
    console.error('Login failed:', await loginResponse.text());
    return;
  }
  
  console.log('Login successful');
  
  const cookies = loginResponse.headers.get('set-cookie');
  if (!cookies) {
    console.error('No cookies returned from login');
    return;
  }
  
  console.log('Got cookies:', cookies);
  
  // Step 2: Access admin users API
  const usersResponse = await fetch('http://localhost:5000/api/admin/users', {
    headers: {
      Cookie: cookies
    }
  });
  
  if (!usersResponse.ok) {
    console.error('Failed to get users:', await usersResponse.text());
    return;
  }
  
  const users = await usersResponse.json() as User[];
  console.log('Got users:', JSON.stringify(users, null, 2));
}

testAdminApi().catch(err => {
  console.error('Error:', err);
});