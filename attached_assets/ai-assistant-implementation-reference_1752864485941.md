# AI Assistant Implementation Reference Document
## Preventing UI/API/Storage Mismatches

**Purpose**: This document provides exact mappings between UI components, API endpoints, and database operations to prevent implementation errors and reduce back-and-forth debugging.

---

## 1. CRITICAL IMPLEMENTATION RULES

### Always Check These Before Writing Code:
```typescript
// 1. Schema is source of truth - check EXACT field names
// 2. Never assume field types - check schema.ts
// 3. UI state names MUST match API payload keys
// 4. API payload keys MUST match database column names
// 5. Always use transactions for multi-table operations
```

---

## 2. SCHEMA VALIDATION CHECKLIST

### Before ANY Implementation:
```typescript
// STEP 1: Verify table exists
const tableExists = db.schema.hasTable('availability_checks'); // Example

// STEP 2: Verify exact column names and types
const schemaValidation = {
  availabilityChecks: {
    tableName: 'availability_checks',
    columns: {
      id: 'serial',
      projectId: 'integer' /* NOT project_id */,
      directorId: 'integer' /* NOT director_id or talentId */,
      status: 'text', /* VALUES: 'pending' | 'responded' | 'expired' */
      interestLevel: 'integer', /* 1-5, NOT interest_level */
      quotedRate: 'integer', /* In CENTS, not dollars */
      responseReceivedAt: 'timestamp', /* NOT response_date */
      treatmentSubmitted: 'boolean', /* NOT treatment_submitted */
      treatmentUrl: 'text' /* NOT treatment_link */
    }
  }
};

// STEP 3: Import types from schema
import type { AvailabilityCheck, InsertAvailabilityCheck } from '@db/schema';
// NEVER create your own types - always use schema types
```

---

## 3. UI → API → STORAGE MAPPING

### Pattern 1: Availability Response Flow

#### UI Component State:
```typescript
// AvailabilityResponse.tsx
const [formData, setFormData] = useState({
  interestLevel: 3, // 1-5 scale
  quotedRate: '', // User enters dollars, convert to cents
  availabilityNotes: '', // Optional text
});

// CRITICAL: Convert data before sending
const handleSubmit = async () => {
  const payload = {
    interestLevel: formData.interestLevel,
    quotedRate: formData.quotedRate ? Math.round(parseFloat(formData.quotedRate) * 100) : undefined,
    availabilityNotes: formData.availabilityNotes || undefined
  };
  
  await fetch(`/api/availability-checks/${checkId}/respond`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
};
```

#### API Endpoint:
```typescript
// api/availability-checks.ts
router.put('/availability-checks/:id/respond', async (req, res) => {
  const { id } = req.params;
  const { interestLevel, quotedRate, availabilityNotes } = req.body;
  
  // VALIDATION: Check required fields and types
  if (!interestLevel || interestLevel < 1 || interestLevel > 5) {
    return res.status(400).json({ error: 'interestLevel must be 1-5' });
  }
  
  // Storage operation - EXACT column names from schema
  await storage.updateAvailabilityResponse(parseInt(id), {
    interestLevel, // Maps to column: interest_level
    quotedRate, // Maps to column: quoted_rate (already in cents)
    availabilityNotes, // Maps to column: availability_notes
    responseReceivedAt: new Date(), // Maps to column: response_received_at
    status: 'responded' // Maps to column: status
  });
  
  res.json({ success: true });
});
```

#### Storage Layer:
```typescript
// storage.ts
async updateAvailabilityResponse(
  checkId: number, 
  data: {
    interestLevel: number;
    quotedRate?: number;
    availabilityNotes?: string;
    responseReceivedAt: Date;
    status: 'responded';
  }
) {
  // CRITICAL: Use exact schema column names
  const [updated] = await db
    .update(availabilityChecks)
    .set({
      interest_level: data.interestLevel, // Schema uses snake_case
      quoted_rate: data.quotedRate,
      availability_notes: data.availabilityNotes,
      response_received_at: data.responseReceivedAt,
      status: data.status
    })
    .where(eq(availabilityChecks.id, checkId))
    .returning();
    
  return updated;
}
```

---

### Pattern 2: Create Project Match Flow

#### UI Component:
```typescript
// AdminMatchCuration.tsx
const [selectedMatches, setSelectedMatches] = useState([
  {
    talentId: 123,
    talentType: 'director', // or 'photographer', 'editor', 'creator'
    matchScore: 85.5,
    matchReason: 'Strong portfolio alignment'
  }
]);

const approveMatches = async () => {
  await fetch(`/api/projects/${projectId}/matches/approve`, {
    method: 'POST',
    body: JSON.stringify({ 
      matches: selectedMatches.map(m => ({
        creatorId: m.talentId, // MUST use creatorId for all talent types
        matchScore: m.matchScore.toString(), // Convert to string per schema
        matchReason: m.matchReason
      }))
    })
  });
};
```

#### API Endpoint:
```typescript
// api/project-matches.ts
router.post('/projects/:projectId/matches/approve', async (req, res) => {
  const { projectId } = req.params;
  const { matches } = req.body;
  
  // TRANSACTION: Multiple related operations
  await db.transaction(async (tx) => {
    // 1. Insert matches
    const matchRecords = matches.map(match => ({
      projectId: parseInt(projectId),
      creatorId: match.creatorId, // Schema uses creatorId for ALL talent
      matchScore: match.matchScore, // Already string from UI
      matchReason: match.matchReason,
      matchStatus: 'presented' as const,
      aiAnalysis: {} // Required by schema, populate as needed
    }));
    
    await tx.insert(creatorProjectMatches).values(matchRecords);
    
    // 2. Update project status
    await tx.update(projects)
      .set({ status: 'admin_review' })
      .where(eq(projects.id, parseInt(projectId)));
  });
  
  res.json({ success: true });
});
```

---

## 4. COMMON PITFALLS AND FIXES

### Pitfall 1: Wrong Field Names
```typescript
// ❌ WRONG - Making assumptions
const data = {
  project_id: 123, // Schema might use projectId
  talent_id: 456, // Schema might use directorId or creatorId
  is_interested: true // Schema might use interestLevel
};

// ✅ CORRECT - Check schema first
import { availabilityChecks } from '@db/schema';
// Look at actual column definitions
const data = {
  projectId: 123, // Matches schema
  directorId: 456, // Matches schema
  interestLevel: 4 // Matches schema type
};
```

### Pitfall 2: Type Mismatches
```typescript
// ❌ WRONG - Assuming types
const quotedRate = "5000"; // String dollars

// ✅ CORRECT - Match schema expectations
const quotedRate = 500000; // Integer cents (check schema)
```

### Pitfall 3: Missing Required Fields
```typescript
// ❌ WRONG - Partial update without checking schema
await db.update(treatments).set({
  status: 'submitted'
}); // Missing required: submittedAt

// ✅ CORRECT - Include all required fields
await db.update(treatments).set({
  status: 'submitted',
  submittedAt: new Date() // Required by business logic
});
```

### Pitfall 4: Incorrect Enum Values
```typescript
// ❌ WRONG - Guessing enum values
matchStatus: 'approved' // Not a valid enum value

// ✅ CORRECT - Use exact enum values from schema
matchStatus: 'presented' // Valid: "pending" | "presented" | "interested" | "declined" | "shortlisted" | "selected" | "contracted"
```

---

## 5. API ENDPOINT PATTERNS

### Standard CRUD Operations:
```typescript
// CREATE
POST   /api/[resource]
Body:  Exact schema fields (check Insert[TableName] type)

// READ
GET    /api/[resource]/:id
GET    /api/[resource]?filter=value

// UPDATE  
PUT    /api/[resource]/:id
Body:  Partial schema fields (only changed values)

// DELETE
DELETE /api/[resource]/:id

// BULK OPERATIONS
POST   /api/[resource]/batch
PUT    /api/[resource]/batch-update
```

### Workflow-Specific Endpoints:
```typescript
// Initiate process
POST   /api/projects/:id/[workflow]/initiate

// Update status
PUT    /api/[resource]/:id/status
Body:  { status: 'new_status' }

// Submit response
PUT    /api/[resource]/:id/respond
Body:  Response-specific fields

// Approve/Reject
POST   /api/[resource]/:id/approve
POST   /api/[resource]/:id/reject
```

---

## 6. STORAGE LAYER PATTERNS

### Pattern 1: Single Table Update
```typescript
async updateSingleRecord(table: Table, id: number, data: Partial<TableType>) {
  const [updated] = await db
    .update(table)
    .set(data)
    .where(eq(table.id, id))
    .returning();
  
  if (!updated) {
    throw new Error(`Record ${id} not found in ${table}`);
  }
  
  return updated;
}
```

### Pattern 2: Multi-Table Transaction
```typescript
async complexOperation(data: ComplexData) {
  return await db.transaction(async (tx) => {
    // 1. Primary operation
    const [primary] = await tx.insert(primaryTable)
      .values(primaryData)
      .returning();
    
    // 2. Related operations using primary.id
    await tx.insert(relatedTable).values({
      primaryId: primary.id,
      ...relatedData
    });
    
    // 3. Update status
    await tx.update(statusTable)
      .set({ status: 'completed' })
      .where(eq(statusTable.id, primary.id));
    
    return primary;
  });
}
```

### Pattern 3: Batch Operations
```typescript
async batchCreate(records: InsertType[]) {
  // Validate all records first
  records.forEach(record => {
    if (!record.requiredField) {
      throw new Error('Missing required field');
    }
  });
  
  // Insert in batches of 100
  const results = [];
  for (let i = 0; i < records.length; i += 100) {
    const batch = records.slice(i, i + 100);
    const inserted = await db.insert(table)
      .values(batch)
      .returning();
    results.push(...inserted);
  }
  
  return results;
}
```

---

## 7. TESTING CHECKLIST

Before marking any feature complete:

```typescript
// 1. Schema Alignment Test
- [ ] All UI field names match API payload keys
- [ ] All API payload keys match storage column names  
- [ ] All enum values match schema definitions
- [ ] All required fields are populated

// 2. Type Safety Test
- [ ] Import all types from @db/schema (not custom)
- [ ] No type assertions (as any) in code
- [ ] All numeric values use correct units (cents vs dollars)
- [ ] Date fields use proper Date objects

// 3. Error Handling Test
- [ ] API returns 400 for invalid input
- [ ] Storage throws meaningful errors
- [ ] UI shows user-friendly error messages
- [ ] All errors are logged properly

// 4. Integration Test
- [ ] Full flow works end-to-end
- [ ] Database constraints are respected
- [ ] Transactions rollback on error
- [ ] Status updates cascade properly
```

---

## 8. DEBUGGING GUIDE

### When Things Don't Work:

1. **Check Exact Error Message**
   ```sql
   -- Database error example:
   -- ERROR: column "interest_level" of relation "availability_checks" does not exist
   -- This means: You used interest_level but schema has interestLevel
   ```

2. **Verify Schema Names**
   ```typescript
   console.log(Object.keys(availabilityChecks)); // See actual column names
   ```

3. **Check Data Types**
   ```typescript
   console.log(typeof quotedRate); // Should be 'number' not 'string'
   console.log(quotedRate); // Should be cents (500000) not dollars (5000)
   ```

4. **Trace Full Path**
   ```typescript
   // UI: console.log('Sending:', payload);
   // API: console.log('Received:', req.body);
   // Storage: console.log('Saving:', data);
   // DB: Check what actually got saved
   ```

---

## 9. COPY-PASTE TEMPLATES

### New API Endpoint Template:
```typescript
router.post('/api/[resource]/:id/[action]', async (req, res) => {
  try {
    // 1. Parse and validate input
    const { id } = req.params;
    const { field1, field2 } = req.body;
    
    if (!field1) {
      return res.status(400).json({ error: 'field1 is required' });
    }
    
    // 2. Call storage layer with EXACT schema fields
    const result = await storage.methodName(parseInt(id), {
      schemaField1: field1,
      schemaField2: field2
    });
    
    // 3. Return consistent response
    res.json({ success: true, data: result });
    
  } catch (error) {
    console.error(`Error in [action]:`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
```

### Storage Method Template:
```typescript
async methodName(id: number, data: Partial<SchemaType>) {
  // Always use schema imports
  const [result] = await db
    .update(schemaTable)
    .set(data)
    .where(eq(schemaTable.id, id))
    .returning();
    
  if (!result) {
    throw new Error(`Record ${id} not found`);
  }
  
  return result;
}
```

---

**Remember**: When in doubt, CHECK THE SCHEMA FIRST!