
#!/usr/bin/env node

// Load environment variables
require('dotenv').config();

const { runDatabaseDiagnostics } = require('./server/utils/db-checker');

// Run diagnostics
runDatabaseDiagnostics()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('💥 Unexpected error:', error);
    process.exit(1);
  });
