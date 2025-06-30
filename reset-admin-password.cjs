const bcrypt = require('bcrypt');
const { drizzle } = require('drizzle-orm/postgres-js');
const postgres = require('postgres');
const { users } = require('./shared/schema');
const { eq } = require('drizzle-orm');

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL environment variable is required');
  process.exit(1);
}

const sql = postgres(connectionString);
const db = drizzle(sql);

async function resetAdminPassword() {
  try {
    const newPassword = 'Admin1234!';
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    console.log('Resetting admin password...');
    
    // Update the admin user password
    const result = await db
      .update(users)
      .set({ password: hashedPassword })
      .where(eq(users.email, 'admin@distinkt.co'))
      .returning();
    
    if (result.length > 0) {
      console.log('✅ Admin password successfully reset to: Admin1234!');
      console.log('You can now login with admin@distinkt.co / Admin1234!');
    } else {
      console.log('❌ Admin user not found. Creating admin user...');
      
      // Create admin user if it doesn't exist
      const newAdmin = await db
        .insert(users)
        .values({
          email: 'admin@distinkt.co',
          password: hashedPassword,
          name: 'Admin User',
          role: 'admin',
          verified: true,
          status: 'active'
        })
        .returning();
      
      console.log('✅ Admin user created successfully');
      console.log('Login with admin@distinkt.co / Admin1234!');
    }
    
  } catch (error) {
    console.error('Error resetting admin password:', error);
  } finally {
    await sql.end();
  }
}

resetAdminPassword();