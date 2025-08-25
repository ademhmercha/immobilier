const fs = require('fs');
const path = require('path');

// Paths to clean up
const serverFilePath = path.join(__dirname, '..', 'immobilier-backend', 'server.js');
const testLogRoutesPath = path.join(__dirname, '..', 'immobilier-backend', 'routes', 'testLogRoutes.js');

console.log('Starting cleanup of test routes...');

// 1. Remove test routes import and usage from server.js
if (fs.existsSync(serverFilePath)) {
  console.log('Updating server.js...');
  let serverContent = fs.readFileSync(serverFilePath, 'utf8');
  
  // Remove test routes import
  serverContent = serverContent.replace(
    /\/\/ Test routes \(development only\).*?\/api\/test.*?\n/s,
    ''
  );
  
  fs.writeFileSync(serverFilePath, serverContent, 'utf8');
  console.log('✅ Removed test routes from server.js');
}

// 2. Delete the testLogRoutes.js file
if (fs.existsSync(testLogRoutesPath)) {
  fs.unlinkSync(testLogRoutesPath);
  console.log('✅ Deleted testLogRoutes.js');
}

// 3. Remove the test-logging.js file
const testLoggingPath = path.join(__dirname, '..', 'test-logging.js');
if (fs.existsSync(testLoggingPath)) {
  fs.unlinkSync(testLoggingPath);
  console.log('✅ Deleted test-logging.js');
}

console.log('\nCleanup completed successfully!');
console.log('The application is now ready for production.');
