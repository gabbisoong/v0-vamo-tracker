# Lib Directory

Globally applicable files that will be called from many other files/folders.

## Files Overview

| File | Description |
|------|-------------|
| `store.ts` | Zustand global state management |
| `utils.ts` | General utility functions |
| `validation.ts` | Form validation and sanitization |
| `supabase/` | Supabase client and database functions |

## store.ts - Global State Management

The app uses [Zustand](https://github.com/pmndrs/zustand) for state management. The store is initialized with user data from the database and provides actions for modifying state.

### Accessing State

```typescript
"use client";

import { useAppStore } from "@/lib/store";

function MyComponent() {
  // Select specific state (recommended - prevents unnecessary re-renders)
  const pineapples = useAppStore((state) => state.pineapples);
  const streak = useAppStore((state) => state.streak);

  // Or select multiple values
  const { pineapples, streak, leads } = useAppStore();

  return <div>Streak: {streak}</div>;
}
```

### State Properties

| Property | Type | Description |
|----------|------|-------------|
| `userId` | `string \| null` | Current user ID |
| `workspaceId` | `string \| null` | Current workspace ID |
| `isLoading` | `boolean` | True during initialization |
| `isInitialized` | `boolean` | True after store is loaded |
| `startDate` | `number \| null` | Challenge start timestamp |
| `streak` | `number` | Current streak count |
| `lastCommitDate` | `string \| null` | Last activity date (YYYY-MM-DD) |
| `pineapples` | `number` | Pineapple balance |
| `evidence` | `Evidence[]` | User's evidence uploads |
| `leads` | `Lead[]` | User's leads |
| `potentialCustomers` | `PotentialCustomer[]` | Discoverable customers |
| `redditPageUnlocked` | `boolean` | Reddit page unlock status |
| `findCustomersUnlocked` | `boolean` | Find customers unlock status |
| `dailyTaskCompleted` | `boolean` | Today's task completion |
| `hasSeenOnboarding` | `boolean` | Onboarding completion |

### Actions

```typescript
const addEvidence = useAppStore((state) => state.addEvidence);
const addLead = useAppStore((state) => state.addLead);
const updateLead = useAppStore((state) => state.updateLead);
const revealCustomer = useAppStore((state) => state.revealCustomer);

// Initialize store (called by AppInitializer component)
await initialize(userId, workspaceId);

// Add evidence (updates streak, pineapples, etc.)
await addEvidence({
  type: "screenshot",
  content: "https://...",
  date: "2024-01-15",
});

// Add a lead
await addLead({
  name: "John Doe",
  relationship: "know-well",
  reason: "Met at conference",
  stage: "setup-call",
});

// Update lead stage
await updateLead(leadId, { stage: "demo" });

// Reveal a customer (costs pineapples)
const success = await revealCustomer(customerId);

// Reset store (on sign out)
reset();
```

### Types

```typescript
interface Evidence {
  id: string;
  type: EvidenceType;
  content: string;
  date: string;
  timestamp: number;
}

interface Lead {
  id: string;
  name: string;
  relationship: RelationshipType;
  reason: string;
  stage: StageType;
}

interface PotentialCustomer {
  id: string;
  name: string;
  background: string;
  reason: string;
  revealed: boolean;
}
```

## utils.ts - Utility Functions

General-purpose utility functions.

### cn() - Class Name Merger

Combines Tailwind classes with proper conflict resolution:

```typescript
import { cn } from "@/lib/utils";

// Basic usage
<div className={cn("p-4 text-red-500", "text-blue-500")} />
// Result: "p-4 text-blue-500" (blue wins)

// Conditional classes
<div className={cn(
  "p-4 rounded",
  isActive && "bg-green-500",
  isDisabled && "opacity-50 cursor-not-allowed",
  className
)} />
```

## validation.ts - Form Validation

Input validation and sanitization utilities.

### Validators

Each validator returns `{ isValid: boolean, errors: string[] }`:

```typescript
import {
  validateEmail,
  validatePassword,
  validateName,
  validateMessage,
  validateUrl,
  validateFile,
} from "@/lib/validation";

// Email validation
const result = validateEmail("user@example.com");
if (!result.isValid) {
  console.log(result.errors); // ["Please enter a valid email address"]
}

// Name validation
const nameResult = validateName("John", "First name");

// Password validation
const passResult = validatePassword("MyPass123");
// Requires: 8+ chars, uppercase, lowercase, number

// URL validation
const urlResult = validateUrl("https://example.com");

// File validation
const fileResult = validateFile(file);
// Checks: size (<5MB), type (PDF, DOCX, etc.), name
```

### Sanitizers

```typescript
import { sanitizeInput, sanitizeHtml } from "@/lib/validation";

// Remove control characters, normalize whitespace
const clean = sanitizeInput(userInput);

// Escape HTML entities (for display)
const safeHtml = sanitizeHtml(untrustedHtml);
```

### Validation Rules Summary

| Validator | Requirements |
|-----------|--------------|
| `validateEmail` | Valid format, max 320 chars |
| `validatePassword` | 8-128 chars, uppercase, lowercase, number |
| `validateName` | 1-50 chars, letters/spaces/hyphens/apostrophes |
| `validateMessage` | 10-2000 chars |
| `validateUrl` | Valid URL, http/https only |
| `validateFile` | <5MB, PDF/DOCX/DOC/TXT/CSV |

## supabase/ - Database Layer

See [supabase/README.md](./supabase/README.md) for detailed documentation.

### Quick Reference

```typescript
// Client
import { supabase } from "@/lib/supabase/client";

// Database functions
import {
  getProfile,
  updateProfile,
  getUserStats,
  updateUserStats,
  getLeads,
  addLead,
  updateLead,
  getUserWorkspace,
  getWorkspaceMembers,
} from "@/lib/supabase/db";

// Types
import type {
  Profile,
  Lead,
  Evidence,
  Workspace,
  WorkspaceMember,
} from "@/lib/supabase/types";
```

## Best Practices

### 1. Use Selective State Access

```typescript
// Good - only re-renders when streak changes
const streak = useAppStore((state) => state.streak);

// Avoid - re-renders on any state change
const { streak } = useAppStore();
```

### 2. Validate User Input

```typescript
const handleSubmit = (email: string) => {
  const result = validateEmail(email);
  if (!result.isValid) {
    setErrors(result.errors);
    return;
  }
  // Proceed with validated email
};
```

### 3. Sanitize Before Display

```typescript
// When displaying user-generated content
<p>{sanitizeHtml(userComment)}</p>
```

### 4. Use Type Imports

```typescript
// Import types separately
import type { Lead, Evidence } from "@/lib/supabase/types";
```

### 5. Handle Loading States

```typescript
function MyComponent() {
  const isLoading = useAppStore((state) => state.isLoading);
  const isInitialized = useAppStore((state) => state.isInitialized);

  if (!isInitialized || isLoading) {
    return <LoadingSpinner />;
  }

  return <Content />;
}
```
