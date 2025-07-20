I'll search for the updated schema in project knowledge to understand the current database structure and determine what needs to be added for role selection functionality.Let me search for more specific information about the existing schema structure, particularly focusing on projects and roles.Let me search for more information about the projects table structure, particularly focusing on any existing role-related fields.Based on my search through the project knowledge, I can see the existing schema structure. Here's what needs to be added or modified to support role selection during brief creation:

## Schema Updates Needed for Role Selection in Brief Creation

### 1. **Existing Structure We Can Use:**
- The `userRoles` constant already includes all the roles: `["director", "photographer", "editor", "creator", "client", "admin", "team_member"]`
- There's already a `projectRoleRequirements` table that can store which roles are needed for each project

### 2. **Tables/Fields to Add to the Projects Table:**

Add these fields to the existing `projects` table:

```typescript
// Add to projects table
rolesNeeded: text("roles_needed").array().default([]), // Array of roles: ['director', 'photographer', 'editor', 'creator']
roleSelectionCompleted: boolean("role_selection_completed").default(false),
```

### 3. **Update the `insertProjectSchema`:**

Add these fields to the pick object in `insertProjectSchema`:

```typescript
rolesNeeded: true,
roleSelectionCompleted: true,
```

### 4. **Enhance the Existing `projectRoleRequirements` Table:**

The existing `projectRoleRequirements` table is already well-structured for this purpose. It has:
- `role` field to specify which role (director, photographer, editor, creator)
- `quantityNeeded` for how many of each role
- `specificRequirements` for role-specific notes
- `budgetMin/budgetMax` for role-specific budgets
- `requiredSkills` and `niceToHaveSkills` arrays

### 5. **Migration Steps:**

1. Add the `rolesNeeded` array field to the projects table to quickly identify which roles a project needs
2. When a client selects roles during brief creation:
   - Update the `rolesNeeded` array in the projects table
   - Create entries in `projectRoleRequirements` for each selected role with default values
   - Set `roleSelectionCompleted` to true

### 6. **Usage Pattern:**

When creating a new project brief:
1. Client uploads/enters their brief information
2. Client sees checkboxes for: Director, Photographer, Editor, Creator
3. When they select roles, the system:
   - Updates `projects.rolesNeeded` with selected roles
   - Creates rows in `projectRoleRequirements` for each selected role
   - Later, clients can add specific requirements per role if needed

This approach leverages the existing infrastructure while adding minimal new fields. The `rolesNeeded` array provides a quick way to query which projects need which roles, while the `projectRoleRequirements` table handles the detailed requirements per role.