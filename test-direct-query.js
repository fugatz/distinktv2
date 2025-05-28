// Direct database test
const { storage } = require('./server/storage.ts');

async function testDirectQuery() {
  try {
    console.log('Testing direct database query...');
    const projects = await storage.getClientProjects(7);
    console.log('Projects found:', projects.length);
    if (projects.length > 0) {
      console.log('First project:', {
        id: projects[0].id,
        title: projects[0].title,
        status: projects[0].status
      });
    }
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testDirectQuery();