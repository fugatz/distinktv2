import { db, pool } from "../server/db";
import { projects } from "../shared/schema";
import { sql, eq } from "drizzle-orm";

async function convertProjectTypes() {
  console.log("Starting project type conversion...");

  try {
    // Get all projects
    const allProjects = await db.query.projects.findMany();
    console.log(`Found ${allProjects.length} projects to convert`);

    // Convert each project's projectType from string to array
    for (const project of allProjects) {
      if (project.projectType && typeof project.projectType === 'string') {
        console.log(`Converting project ${project.id}: "${project.projectType}" to array`);
        
        // Update the project with a single-item array containing the original project type
        await db.update(projects)
          .set({ 
            projectType: sql`ARRAY[${project.projectType}]::text[]` 
          })
          .where(eq(projects.id, project.id));
          
        console.log(`Converted project ${project.id} successfully`);
      } else {
        console.log(`Project ${project.id} has no project type or is already an array, skipping`);
      }
    }

    console.log("Project type conversion completed successfully");
  } catch (error) {
    console.error("Error converting project types:", error);
  } finally {
    // Close the database connection
    await pool.end();
  }
}

// Run the conversion
convertProjectTypes();