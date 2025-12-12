# Supabase

Re-usable Supabase code: client configuration, database queries, types, etc.

## Files

| File | Description |
|------|-------------|
| `client.ts` | Supabase client singleton |
| `db.ts` | Database query functions |
| `types.ts` | TypeScript types (auto-generated + custom) |

## client.ts

Creates a singleton Supabase client for browser-side usage:

```typescript
import { supabase } from "@/lib/supabase/client";

// Use anywhere in client components
const { data, error } = await supabase
  .from("profiles")
  .select("*");
```

## db.ts

High-level database functions organized by feature. **Always use these instead of raw Supabase queries** to maintain consistency.

### Profiles

```typescript
import { getProfile, updateProfile, ensureProfile } from "@/lib/supabase/db";

// Get user profile
const profile = await getProfile(userId);

// Update profile
await updateProfile(userId, {
  name: "John Doe",
  avatar: "https://...",
  phone: "+1234567890",
});

// Ensure profile exists (creates if missing)
await ensureProfile(userId, "John Doe");
```

### User Stats (Gamification)

```typescript
import { getUserStats, updateUserStats } from "@/lib/supabase/db";

// Get stats
const stats = await getUserStats(userId);
// { streak: 5, pineapples: 120, find_customers_unlocked: true, ... }

// Update stats
await updateUserStats(userId, {
  streak: 6,
  pineapples: 130,
  last_commit_date: "2024-01-15",
});
```

### Evidence (Daily Uploads)

```typescript
import { getEvidence, addEvidence, deleteEvidence } from "@/lib/supabase/db";

// Get user's evidence
const evidence = await getEvidence(userId);

// Add new evidence (include workspaceId for sharing)
const newEvidence = await addEvidence(
  userId,
  {
    type: "screenshot",
    content: "https://storage.url/image.png",
    date: "2024-01-15",
  },
  workspaceId // optional - for workspace sharing
);

// Delete evidence
await deleteEvidence(evidenceId);
```

### Leads (CRM)

```typescript
import { getLeads, addLead, updateLead, deleteLead } from "@/lib/supabase/db";

// Get user's leads
const leads = await getLeads(userId);

// Add a lead
const lead = await addLead(
  userId,
  {
    name: "Jane Smith",
    relationship: "know-well",
    reason: "Met at conference",
    stage: "discovery-call",
  },
  workspaceId
);

// Update lead stage
await updateLead(leadId, { stage: "demo" });

// Delete lead
await deleteLead(leadId);
```

### Potential Customers

```typescript
import {
  getPotentialCustomers,
  getUserReveals,
  addReveal,
} from "@/lib/supabase/db";

// Get available customers (unrevealed)
const customers = await getPotentialCustomers();

// Get IDs of revealed customers
const revealedIds = await getUserReveals(userId);

// Reveal a customer (returns true if new reveal, false if already revealed)
const wasNew = await addReveal(userId, customerId);
```

### Workspaces

```typescript
import {
  getUserWorkspace,
  getWorkspaceMembers,
  getWorkspaceProfiles,
  getWorkspaceLeads,
  updateWorkspace,
  removeMemberFromWorkspace,
} from "@/lib/supabase/db";

// Get user's workspace and membership
const { workspace, membership } = await getUserWorkspace(userId);

// Get workspace members with profiles
const members = await getWorkspaceMembers(workspaceId);

// Get workspace leads (for shared view)
const leads = await getWorkspaceLeads(workspaceId);

// Update workspace name (owner only)
await updateWorkspace(workspaceId, { name: "New Name" });

// Remove member
await removeMemberFromWorkspace(workspaceId, userIdToRemove);
```

### Workspace Invitations

```typescript
import {
  createWorkspaceInvitation,
  getInvitationByToken,
  acceptWorkspaceInvitation,
  getWorkspaceInvitations,
  deleteWorkspaceInvitation,
} from "@/lib/supabase/db";

// Create invitation (sends email via edge function)
const invitation = await createWorkspaceInvitation(
  workspaceId,
  "user@example.com",
  invitedByUserId
);

// Get invitation for acceptance page
const invitation = await getInvitationByToken(token);

// Accept invitation (joins workspace)
const { workspace } = await acceptWorkspaceInvitation(token, userId);

// Get pending invitations (owner view)
const invitations = await getWorkspaceInvitations(workspaceId);

// Cancel invitation
await deleteWorkspaceInvitation(invitationId);
```

### Combined Data Fetch

For initializing the app store:

```typescript
import { fetchAllUserData } from "@/lib/supabase/db";

const data = await fetchAllUserData(userId);
// {
//   stats: UserStats,
//   evidence: Evidence[],
//   leads: Lead[],
//   potentialCustomers: PotentialCustomer[],
//   revealedCustomerIds: string[],
// }
```

## types.ts

TypeScript types generated from the database schema plus custom type exports.

### Auto-Generated Types

Run this command to regenerate from database schema:

```bash
yarn supabase gen types typescript --local > lib/supabase/types.ts
```

**WARNING:** This is a destructive operation! Backup first:

```bash
cp lib/supabase/types.ts lib/supabase/types.ts.bak
```

### Custom Types to Re-Add

After regenerating, add these exports at the end of `types.ts`:

```typescript
// =============================================================================
// CUSTOM TYPE EXPORTS
// =============================================================================

// Table row types
export type Evidence = Tables<'evidence'>
export type Lead = Tables<'leads'>
export type PotentialCustomer = Tables<'potential_customers'>
export type Profile = Tables<'profiles'>
export type UserStats = Tables<'user_stats'>
export type Workspace = Tables<'workspaces'>
export type WorkspaceMember = Tables<'workspace_members'>
export type WorkspaceInvitation = Tables<'workspace_invitations'>

// Insert/Update types
export type InsertTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']
export type UpdateTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']

// Workspace types
export type WorkspaceRole = 'owner' | 'member'

export interface WorkspaceMemberWithProfile extends WorkspaceMember {
  profiles: Profile | null;
}

// Add any other custom types used in the app
export type EvidenceType = string;
export type RelationshipType = string;
export type StageType = string;
```

## Database Commands

```bash
# Create a new migration
yarn supabase migration new <migration_name>

# Push migrations to remote database
yarn supabase db push

# Pull schema from remote
yarn supabase db pull

# Generate TypeScript types
yarn supabase gen types typescript --local > lib/supabase/types.ts

# Start local Supabase (Docker required)
yarn supabase start

# Stop local Supabase
yarn supabase stop
```

## Key Tables

| Table | Description | Key Fields |
|-------|-------------|------------|
| `profiles` | User profile data | `user_id`, `name`, `avatar`, `workspace_id` |
| `user_stats` | Gamification data | `user_id`, `streak`, `pineapples`, `workspace_id` |
| `evidence` | Daily progress uploads | `user_id`, `type`, `content`, `date`, `workspace_id` |
| `leads` | Customer leads | `user_id`, `name`, `relationship`, `stage`, `workspace_id` |
| `potential_customers` | Discoverable customers | `name`, `background`, `reason`, `is_template` |
| `user_reveals` | Track revealed customers | `user_id`, `customer_id` |
| `workspaces` | Team workspaces | `name`, `owner_id` |
| `workspace_members` | User-workspace relationships | `workspace_id`, `user_id`, `role` |
| `workspace_invitations` | Pending invitations | `workspace_id`, `email`, `token`, `expires_at` |

## Row Level Security (RLS)

All tables have RLS enabled. Key policies:

- Users can only read/write their own data
- Workspace members can read shared workspace data
- Workspace owners can manage members and invitations
- Admins (`is_hermes = true`) have additional permissions

## Error Handling

Database functions throw descriptive errors:

```typescript
try {
  await addLead(userId, leadData);
} catch (error) {
  // error.message = "Failed to add lead: <Supabase error details>"
}
```

Common error codes:

- `PGRST116` - No rows returned (not always an error)
- `23505` - Duplicate key (unique constraint violation)
- `42501` - RLS policy violation

## Best Practices

1. **Use db.ts functions** - Don't write raw Supabase queries in components

2. **Include workspace_id** - When adding leads/evidence, pass `workspaceId` for sharing

3. **Handle errors** - Wrap database calls in try-catch

4. **Check for null** - Many functions return `null` when no data found

5. **Type safety** - Use the exported types for type checking
