// Auth System Diagnostic Tests
// Run these tests to understand what's happening at each step

// Test 1: Check auth state immediately after login
console.log("=== AUTH DIAGNOSTIC TESTS ===");

// Test 1: Session validation
async function testSessionAfterLogin() {
  console.log("\n🔍 TEST 1: Session State After Login");
  
  try {
    const response = await fetch('/api/me', {
      credentials: 'include'
    });
    const data = await response.json();
    
    console.log("Status:", response.status);
    console.log("User data:", data);
    console.log("User role:", data.user?.role);
    console.log("User ID:", data.user?.id);
    
    if (data.user?.role !== 'editor') {
      console.error("❌ PROBLEM: Expected role 'editor', got:", data.user?.role);
    } else {
      console.log("✅ Role correctly identified as editor");
    }
  } catch (error) {
    console.error("❌ Session check failed:", error);
  }
}

// Test 2: Check what happens with role-based redirect
async function testRoleBasedRedirect() {
  console.log("\n🔍 TEST 2: Role-Based Redirect Behavior");
  
  // Try accessing generic dashboard
  try {
    const response = await fetch('/dashboard', {
      method: 'GET',
      credentials: 'include',
      redirect: 'manual' // Don't follow redirects automatically
    });
    
    console.log("Dashboard access status:", response.status);
    console.log("Redirect location:", response.headers.get('location'));
    
    if (response.status === 302 || response.status === 301) {
      const redirectTo = response.headers.get('location');
      console.log("Redirect destination:", redirectTo);
      
      if (redirectTo && !redirectTo.includes('/editor/')) {
        console.error("❌ PROBLEM: Editor being redirected to non-editor route:", redirectTo);
      }
    }
  } catch (error) {
    console.error("❌ Dashboard redirect test failed:", error);
  }
}

// Test 3: Check access to different dashboard endpoints
async function testDashboardAccess() {
  console.log("\n🔍 TEST 3: Dashboard Access Control");
  
  const endpoints = [
    '/api/dashboard', // Generic dashboard API
    '/api/editor/dashboard', // Editor-specific API
    '/api/client/dashboard', // Client-specific API (should be blocked)
  ];
  
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        credentials: 'include'
      });
      const data = await response.json();
      
      console.log(`${endpoint}:`, {
        status: response.status,
        hasData: !!data,
        dataType: typeof data,
        isArray: Array.isArray(data)
      });
      
      // Check if we're getting client data when we shouldn't
      if (endpoint.includes('client') && response.status === 200) {
        console.error("❌ MAJOR PROBLEM: Editor has access to client dashboard!");
        console.log("Client data received:", data);
      }
      
    } catch (error) {
      console.log(`${endpoint}: Error -`, error.message);
    }
  }
}

// Test 4: Check authorization headers and session
async function testAuthHeaders() {
  console.log("\n🔍 TEST 4: Auth Headers and Session Details");
  
  // Check what cookies are being sent
  console.log("Document cookies:", document.cookie);
  
  // Check localStorage/sessionStorage for any auth tokens
  console.log("LocalStorage auth items:", {
    token: localStorage.getItem('token'),
    sessionToken: localStorage.getItem('sessionToken'),
    user: localStorage.getItem('user')
  });
  
  console.log("SessionStorage auth items:", {
    token: sessionStorage.getItem('token'),
    sessionToken: sessionStorage.getItem('sessionToken'),
    user: sessionStorage.getItem('user')
  });
}

// Test 5: Check what happens when accessing client-specific routes
async function testClientRouteAccess() {
  console.log("\n🔍 TEST 5: Client Route Access (Should Be Blocked)");
  
  const clientRoutes = [
    '/client/dashboard',
    '/api/client/projects',
    '/api/client/billing'
  ];
  
  for (const route of clientRoutes) {
    try {
      const response = await fetch(route, {
        credentials: 'include',
        redirect: 'manual'
      });
      
      console.log(`${route}:`, {
        status: response.status,
        redirected: response.type === 'opaqueredirect'
      });
      
      if (response.status === 200) {
        console.error(`❌ SECURITY ISSUE: Editor has access to client route: ${route}`);
      }
      
    } catch (error) {
      console.log(`${route}: Blocked -`, error.message);
    }
  }
}

// Test 6: Simulate the exact click path that leads to client dashboard
async function testNavigationPath() {
  console.log("\n🔍 TEST 6: Navigation Path Analysis");
  
  // This simulates: login icon → messages → dashboard
  console.log("Simulating navigation path:");
  console.log("1. Current page URL:", window.location.href);
  
  // Check what the navigation elements are actually pointing to
  const loginIcon = document.querySelector('[data-testid="login-icon"], .login-icon, a[href*="login"]');
  const messagesLink = document.querySelector('[data-testid="messages"], .messages, a[href*="messages"]');
  const dashboardLink = document.querySelector('[data-testid="dashboard"], .dashboard, a[href*="dashboard"]');
  
  console.log("Navigation elements found:", {
    loginIcon: loginIcon?.href || loginIcon?.onclick?.toString() || "Not found",
    messagesLink: messagesLink?.href || "Not found", 
    dashboardLink: dashboardLink?.href || "Not found"
  });
  
  // Check if dashboard link is generic or role-specific
  if (dashboardLink?.href) {
    if (dashboardLink.href.includes('/dashboard') && !dashboardLink.href.includes('/editor/')) {
      console.error("❌ NAVIGATION PROBLEM: Dashboard link is generic, not role-specific");
      console.log("Dashboard link points to:", dashboardLink.href);
    }
  }
}

// Run all tests
async function runAllAuthTests() {
  console.log("Starting comprehensive auth system diagnostics...");
  
  await testSessionAfterLogin();
  await testRoleBasedRedirect();
  await testDashboardAccess();
  await testAuthHeaders();
  await testClientRouteAccess();
  await testNavigationPath();
  
  console.log("\n=== DIAGNOSTICS COMPLETE ===");
  console.log("Check the console above for any ❌ PROBLEM or ❌ SECURITY ISSUE messages");
}

// Export for manual testing
window.authDiagnostics = {
  runAll: runAllAuthTests,
  session: testSessionAfterLogin,
  redirect: testRoleBasedRedirect,
  dashboard: testDashboardAccess,
  headers: testAuthHeaders,
  clientAccess: testClientRouteAccess,
  navigation: testNavigationPath
};

console.log("Auth diagnostics loaded. Run: authDiagnostics.runAll()");