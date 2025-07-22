# OneSignal Implementation Rules and Guidelines

## 🚨 MANDATORY FILE CHECKS 🚨

**BEFORE STARTING ANY WORK:**
1. **MUST** read the relevant .md file for the current step
2. **MUST** identify all requirements from that file
3. **MUST** create a checklist from the file's content

**AFTER COMPLETING ANY WORK:**
1. **MUST** re-read the relevant .md file
2. **MUST** verify nothing was missed
3. **MUST** document any deviations with justification

**File Reference Order:**
1. Review existing schema in `shared/schema.ts` and `server/schema.ts`
2. Start with `onesignal-communication-flow.md` for overview
3. Check `schema-comparison-prd.md` before ANY database work
4. Use `onesignal-database-schema-sql.sql` as the source of truth for new schema
5. Follow `onesignal-content-implementation.md` for code patterns
6. Verify against `onesignal-edge-cases.md` for completeness
7. Implement admin features from `onesignal-admin-notifications.md`
8. Test using `onesignal-test-scripts.js`

## Core Principles

### 1. Schema-First Development
**ALWAYS** check the current database schema before making any changes:

**📁 EXISTING SCHEMA FILES:**
- **`shared/schema.ts`** - Main platform database schema (ALL MESSAGING FEATURES GO HERE)
- **`server/schema.ts`** - Curation workflow extension schema (INTERNAL ADMIN ONLY - DO NOT USE FOR MESSAGING)

**⚠️ CRITICAL: ALL OneSignal and messaging features MUST be implemented in `shared/schema.ts`**
- The availability_checks table (106+ fields) is already in shared/schema.ts
- Email templates belong in the main platform
- OneSignal integration is platform-wide, not curation-specific
- Multi-channel messaging spans all workflow phases

**Required checks:**
- Review `shared/schema.ts` for existing tables: users, availability_checks, messages, projects
- DO NOT modify `server/schema.ts` for messaging features
- Query existing tables and columns before adding new ones
- Verify data types and constraints match requirements
- Check for existing indexes before creating new ones
- Validate foreign key relationships

### 2. Discrete Step Execution
**NEVER** proceed to the next step until the current step is:
- Fully implemented
- Tested and verified
- Documented with results
- Approved for progression

### 3. Verification at Each Stage
After completing each step, **MUST**:
- Run verification queries
- Check for errors in logs
- Validate data integrity
- Confirm expected behavior

## Implementation Steps and Rules

### Step 1: Pre-Implementation Analysis
**Before any code changes:**

**📄 REFERENCE FILES:**
- **BEFORE STARTING:** Review `onesignal-communication-flow.md` for complete workflow overview
- **AFTER COMPLETION:** Cross-check against `onesignal-communication-flow.md` sections 1-3

1. **Schema Audit**
   ```sql
   -- Check existing tables from shared/schema.ts (WHERE ALL WORK HAPPENS)
   SELECT table_name, column_name, data_type 
   FROM information_schema.columns 
   WHERE table_schema = 'public' 
   AND table_name IN ('users', 'availability_checks', 'messages', 'projects');
   
   -- Specifically check availability_checks table (106+ fields)
   SELECT column_name, data_type 
   FROM information_schema.columns 
   WHERE table_schema = 'public' 
   AND table_name = 'availability_checks'
   ORDER BY ordinal_position;
   
   -- DO NOT MODIFY: server/schema.ts tables (for reference only)
   -- These are internal admin tables, NOT for messaging features
   SELECT table_name FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name IN ('curationNotes', 'directorCurationStatus', 'projectCurationTeamNotes', 'curationMetrics');
   ```
   
   **IMPORTANT:** 
   - ALL messaging work happens in tables from `shared/schema.ts`
   - The availability_checks table already has email tracking fields
   - DO NOT add messaging features to `server/schema.ts` tables

2. **Dependency Check**
   - Verify OneSignal SDK is installed
   - Check environment variables are configured
   - Validate API keys are present
   - Confirm webhook endpoints are accessible

3. **Create Implementation Checklist**
   - [ ] Schema analysis complete
   - [ ] Dependencies verified
   - [ ] Backup created
   - [ ] Rollback plan documented

### Step 2: Database Schema Updates
**Execute in strict order:**

**📄 REFERENCE FILES:**
- **BEFORE STARTING:** Review `shared/schema.ts` to understand existing table structure
- **BEFORE STARTING:** Review `onesignal-database-schema-sql.sql` for complete schema requirements
- **BEFORE STARTING:** Review `schema-comparison-prd.md` for integration points with existing schema
- **DURING EXECUTION:** Follow the exact order in `onesignal-database-schema-sql.sql`
- **AFTER COMPLETION:** Verify all tables from `onesignal-database-schema-sql.sql` are created
- **AFTER COMPLETION:** Confirm no conflicts with `shared/schema.ts` or `server/schema.ts`

1. **Add OneSignal fields to existing tables**
   ```sql
   -- First, check if columns already exist
   SELECT column_name FROM information_schema.columns 
   WHERE table_name = 'users' AND column_name LIKE 'onesignal%';
   
   -- Only add if not exists
   ALTER TABLE users ADD COLUMN IF NOT EXISTS...
   ```

2. **Verification after each ALTER**
   ```sql
   -- Verify column was added
   SELECT column_name, data_type, is_nullable 
   FROM information_schema.columns 
   WHERE table_name = 'users' 
   AND column_name = 'onesignal_external_id';
   ```

3. **Create new tables in dependency order**
   - user_notification_preferences (depends on users)
   - notification_logs (depends on users)
   - notification_templates (standalone)
   - notification_queue (depends on notification_logs)
   - onesignal_webhook_events (depends on users)

### Step 3: Data Migration
**Migrate existing data carefully:**

**📄 REFERENCE FILES:**
- **BEFORE STARTING:** Review migration section in `schema-comparison-prd.md` (Section 4)
- **DURING EXECUTION:** Follow migration queries from `onesignal-database-schema-sql.sql` (Step 7)
- **AFTER COMPLETION:** Run verification queries from `onesignal-database-schema-sql.sql`

1. **Generate OneSignal IDs**
   ```sql
   -- First, check how many users need IDs
   SELECT COUNT(*) FROM users WHERE onesignal_external_id IS NULL;
   
   -- Update in batches of 1000
   UPDATE users 
   SET onesignal_external_id = 'user_' || id::text 
   WHERE onesignal_external_id IS NULL 
   AND id IN (SELECT id FROM users WHERE onesignal_external_id IS NULL LIMIT 1000);
   ```

2. **Create default preferences**
   ```sql
   -- Check for users without preferences
   SELECT u.id FROM users u 
   LEFT JOIN user_notification_preferences p ON u.id = p.user_id 
   WHERE p.id IS NULL;
   
   -- Insert only for users without preferences
   INSERT INTO user_notification_preferences (user_id)...
   ```

### Step 4: Service Layer Implementation
**Build services incrementally:**

**📄 REFERENCE FILES:**
- **BEFORE STARTING:** Review `onesignal-content-implementation.md` for service architecture
- **BEFORE STARTING:** Review `onesignal-edge-cases.md` for error handling patterns
- **DURING EXECUTION:** Implement services from `onesignal-content-implementation.md` Section 6
- **AFTER COMPLETION:** Verify all edge cases from `onesignal-edge-cases.md` are handled

1. **Core OneSignal Service**
   - Implement basic send functionality
   - Test with single notification
   - Add error handling
   - Verify logging works

2. **Availability Check Integration**
   - Update existing service
   - Maintain backward compatibility
   - Add feature flag for gradual rollout
   - Test both old and new paths

3. **Admin Notification Service**
   - Start with basic alerts
   - Add summaries after alerts work
   - Implement escalation last
   
   **📄 REFERENCE:** Follow patterns in `onesignal-admin-notifications.md`

### Step 5: Testing Protocol
**Test each component before integration:**

**📄 REFERENCE FILES:**
- **BEFORE STARTING:** Review complete test suite in `onesignal-test-scripts.js`
- **DURING EXECUTION:** Run tests in order from `onesignal-test-scripts.js`
- **AFTER COMPLETION:** Ensure all 10 test categories pass

1. **Unit Tests**
   ```javascript
   // Test individual functions
   describe('OneSignalService', () => {
     test('Should initialize with valid config', () => {
       // Test code
     });
     
     test('Should handle API errors gracefully', () => {
       // Test code
     });
   });
   ```

2. **Integration Tests**
   - Test database transactions
   - Verify API calls
   - Check webhook processing
   - Validate email/push delivery

3. **Performance Tests**
   - Bulk notification handling
   - Database query optimization
   - API rate limit compliance

### Step 6: Rollout Strategy
**Deploy in phases:**

1. **Phase 1: Shadow Mode**
   - Log what would be sent
   - Don't actually send notifications
   - Compare with existing system
   - Verify data accuracy

2. **Phase 2: Internal Testing**
   - Enable for admin users only
   - Monitor all notifications
   - Gather feedback
   - Fix issues

3. **Phase 3: Limited Release**
   - 10% of users
   - Monitor metrics closely
   - A/B test performance
   - Gradual increase

4. **Phase 4: Full Release**
   - All users
   - Deprecate old system
   - Archive old data
   - Document lessons learned

## Critical Checkpoints

### Before Each Major Step
- [ ] Current schema documented
- [ ] Rollback script prepared
- [ ] Test environment verified
- [ ] Monitoring in place
- [ ] **Relevant .md file reviewed completely**

### After Each Major Step
- [ ] All tests passing
- [ ] No errors in logs
- [ ] Performance metrics acceptable
- [ ] Documentation updated
- [ ] **Cross-checked against relevant .md file sections**

## File Reference Guide

### Quick Reference for Each Implementation Phase

| Phase | Primary Reference Files | Key Sections |
|-------|------------------------|--------------|
| **0. Existing Schema Review** | `shared/schema.ts`, `server/schema.ts` | Current table structure |
| **1. Planning** | `onesignal-communication-flow.md` | Overview, Touchpoints |
| **2. Schema Setup** | `onesignal-database-schema-sql.sql`, `schema-comparison-prd.md` | All sections |
| **3. Service Implementation** | `onesignal-content-implementation.md` | Templates, Service Layer |
| **4. Error Handling** | `onesignal-edge-cases.md` | All edge cases |
| **5. Admin Features** | `onesignal-admin-notifications.md` | All notification types |
| **6. Testing** | `onesignal-test-scripts.js` | All test suites |

### Understanding the Two Schema Files

**🗂️ shared/schema.ts - Main Platform Schema (PRIMARY IMPLEMENTATION TARGET)**
- **Purpose:** Core platform database tables - WHERE ALL ONESIGNAL INTEGRATION HAPPENS
- **Contains:** users, projects, availability_checks (106+ fields), messages, etc.
- **When to check:** ALWAYS - this is where ALL availability check messaging features go
- **Key tables for OneSignal integration:**
  - `users` - Add OneSignal player IDs and preferences
  - `availability_checks` - Already has email tracking fields, add OneSignal tracking
  - `messages` - Already has notification fields
  - `projects` - Add notification settings
- **NEW TABLES TO ADD HERE:**
  - `availability_email_templates` - Email template management
  - `notification_preferences` - User notification settings
  - `notification_history` - Multi-channel tracking
  - `onesignal_webhook_events` - Webhook processing

**🗂️ server/schema.ts - Curation Workflow Schema (DO NOT MODIFY FOR MESSAGING)**
- **Purpose:** Admin internal workflow tracking ONLY (Phase 3 of 8-phase workflow)
- **Contains:** curationNotes, directorCurationStatus, projectCurationTeamNotes, curationMetrics
- **When to check:** Only for understanding admin workflow, NOT for messaging implementation
- **Integration notes:** This is for internal admin tracking only, NOT for talent-facing features

### Verification Checklist by File

**☑️ onesignal-communication-flow.md**
- [ ] All 8 phases understood
- [ ] Notification touchpoints mapped
- [ ] User preferences defined
- [ ] Analytics requirements clear

**☑️ onesignal-content-implementation.md**
- [ ] All templates created
- [ ] Service architecture implemented
- [ ] Integration points connected
- [ ] Reminder logic working

**☑️ onesignal-edge-cases.md**
- [ ] Delivery failures handled
- [ ] User state edge cases covered
- [ ] Technical failures managed
- [ ] Special scenarios implemented

**☑️ onesignal-admin-notifications.md**
- [ ] Real-time alerts working
- [ ] Summaries configured
- [ ] Escalation chains defined
- [ ] Dashboard integrated

**☑️ schema-comparison-prd.md**
- [ ] Existing schema analyzed (verified against `shared/schema.ts`)
- [ ] New fields identified
- [ ] Migration strategy clear
- [ ] Integration points mapped

**☑️ shared/schema.ts**
- [ ] All relevant tables identified
- [ ] Current field structure documented
- [ ] Relationships understood
- [ ] No naming conflicts with new fields

**☑️ server/schema.ts** 
- [ ] Curation tables reviewed (if applicable)
- [ ] Admin notification touchpoints identified
- [ ] Integration with main schema understood

**☑️ onesignal-database-schema-sql.sql**
- [ ] All ALTER statements run
- [ ] New tables created
- [ ] Indexes added
- [ ] Permissions granted

**☑️ onesignal-test-scripts.js**
- [ ] All test categories passing
- [ ] Edge cases tested
- [ ] Performance validated
- [ ] Integration verified

### Database Change Protocol
1. **ALWAYS** run in transaction when possible
2. **ALWAYS** test on dev first
3. **ALWAYS** have rollback ready
4. **NEVER** drop columns immediately (deprecate first)
5. **NEVER** modify without backup

### Code Implementation Rules
1. **Use feature flags** for new functionality
2. **Maintain backward compatibility** during transition
3. **Log extensively** during rollout
4. **Monitor performance** continuously
5. **Document all decisions** and changes

## Error Handling Requirements

### At Every Step
```javascript
try {
  // Implementation code
  
  // Verify success
  if (!verifyStep()) {
    throw new Error('Verification failed');
  }
  
  // Log success
  logger.info(`Step completed: ${stepName}`);
  
} catch (error) {
  // Log detailed error
  logger.error(`Step failed: ${stepName}`, error);
  
  // Attempt rollback
  await rollbackStep(stepName);
  
  // Alert team
  await notifyTeam(error);
  
  // Stop execution
  throw error;
}
```

## Monitoring and Validation

### Key Metrics to Track
1. **Delivery Rates**
   - Email delivery rate > 95%
   - Push delivery rate > 80%
   - Bounce rate < 5%

2. **Performance Metrics**
   - Notification send time < 2s
   - Database query time < 100ms
   - API response time < 500ms

3. **User Engagement**
   - Click-through rate
   - Response time improvement
   - Opt-out rates

### Daily Validation Queries
```sql
-- Check notification health
SELECT 
  DATE(created_at) as date,
  COUNT(*) as total,
  SUM(CASE WHEN push_status = 'delivered' THEN 1 ELSE 0 END) as delivered,
  SUM(CASE WHEN error_message IS NOT NULL THEN 1 ELSE 0 END) as errors
FROM notification_logs
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY DATE(created_at);

-- Check user preference integrity
SELECT COUNT(*) as users_without_prefs
FROM users u
LEFT JOIN user_notification_preferences p ON u.id = p.user_id
WHERE p.id IS NULL;
```

## Documentation Requirements

### For Each Step Completed
1. **What was changed**
   - Specific files/tables modified
   - New functionality added
   - Dependencies introduced

2. **How it was tested**
   - Test cases executed
   - Results obtained
   - Issues found and fixed

3. **Verification performed**
   - Queries run
   - Metrics checked
   - User impact assessed

4. **Next steps**
   - Prerequisites for next phase
   - Risks identified
   - Timeline estimates

## Emergency Procedures

### If Something Goes Wrong
1. **STOP** all new deployments
2. **ASSESS** impact and scope
3. **ROLLBACK** if necessary
4. **COMMUNICATE** to stakeholders
5. **INVESTIGATE** root cause
6. **DOCUMENT** lessons learned

### Rollback Procedures
```sql
-- Example rollback for schema changes
-- Save this BEFORE making changes
CREATE TABLE backup_availability_checks AS SELECT * FROM availability_checks;

-- If rollback needed
ALTER TABLE availability_checks DROP COLUMN IF EXISTS onesignal_notification_id CASCADE;
-- Restore from backup if needed
```

## Step Completion Verification Template

**USE THIS FOR EVERY STEP:**

```markdown
### Step X Completion Report

**Step Name:** [Name of the step]
**Date Started:** [Date]
**Date Completed:** [Date]

**Files Referenced Before Starting:**
- [ ] `filename.md` - Sections reviewed: [list sections]
- [ ] `filename.sql` - Queries reviewed: [list queries]

**Implementation Summary:**
- What was done: [Brief description]
- Deviations from plan: [Any changes and why]
- Issues encountered: [Problems and solutions]

**Verification Performed:**
- [ ] Schema checked before changes
- [ ] All queries from reference files executed
- [ ] Tests from `onesignal-test-scripts.js` passed
- [ ] No steps skipped from reference documentation

**Files Cross-Referenced After Completion:**
- [ ] `filename.md` - All requirements met: YES/NO
- [ ] If NO, list missing items: [items]

**Ready for Next Step:** YES/NO
**Blocker for Next Step:** [If any]
```

## Final Checklist

Before considering implementation complete:
- [ ] All 9 steps fully implemented
- [ ] All tests passing
- [ ] Documentation complete
- [ ] Team trained on new system
- [ ] Monitoring dashboards active
- [ ] Runbook created for operations
- [ ] Old system deprecated safely
- [ ] Post-mortem conducted
- [ ] Success metrics achieved

Remember: **Move slowly and deliberately. It's better to take longer and do it right than to rush and cause issues.**