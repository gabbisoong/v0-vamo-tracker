# Hooks Directory

Custom React hooks.

## Hooks Overview

| Hook | File | Description |
|------|------|-------------|
| `useAuth` | `useAuth.tsx` | Authentication state and actions |
| `useWorkspace` | `useWorkspace.tsx` | Workspace state and team management |
| `useMobile` | `use-mobile.tsx` | Responsive breakpoint detection |
| `useToast` | `use-toast.ts` | Toast notification system |

## useAuth

Manages authentication state via Supabase. Provides a React Context for global access.

### Setup

The `AuthProvider` must wrap your app (already done in `app/layout.tsx`):

```tsx
// app/layout.tsx
import { AuthProvider } from "@/hooks/useAuth";

export default function RootLayout({ children }) {
  return (
    <AuthProvider>
      {children}
    </AuthProvider>
  );
}
```

### Usage

```tsx
"use client";

import { useAuth } from "@/hooks/useAuth";

function MyComponent() {
  const { user, loading, isNewUser, sendMagicLink, signOut } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <div>Please sign in</div>;
  }

  return (
    <div>
      <p>Welcome, {user.email}</p>
      <button onClick={signOut}>Sign Out</button>
    </div>
  );
}
```

### API

| Property/Method | Type | Description |
|-----------------|------|-------------|
| `user` | `User \| null` | Current Supabase user object |
| `loading` | `boolean` | True while checking auth state |
| `isNewUser` | `boolean` | True if user was created < 24 hours ago |
| `sendMagicLink(email, name?)` | `Promise<{success, error?}>` | Send magic link email |
| `signOut()` | `Promise<void>` | Sign out the current user |

### Magic Link Flow

```tsx
const { sendMagicLink } = useAuth();

async function handleSignIn(email: string) {
  const result = await sendMagicLink(email);

  if (result.success) {
    // Show "check your email" message
  } else {
    // Show error: result.error
  }
}
```

## useWorkspace

Manages workspace state including members and invitations. Used for team features.

### Setup

The `WorkspaceProvider` wraps authenticated routes (in `app/(main)/layout.tsx`):

```tsx
import { WorkspaceProvider } from "@/hooks/useWorkspace";

export default function MainLayout({ children }) {
  return (
    <WorkspaceProvider>
      {children}
    </WorkspaceProvider>
  );
}
```

### Usage

```tsx
"use client";

import { useWorkspace } from "@/hooks/useWorkspace";

function TeamPage() {
  const {
    workspace,
    members,
    invitations,
    isOwner,
    loading,
    inviteMember,
    removeMember,
    cancelInvitation,
  } = useWorkspace();

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h1>{workspace?.name}</h1>
      <ul>
        {members.map((member) => (
          <li key={member.id}>
            {member.profiles?.name} ({member.role})
            {isOwner && member.role !== "owner" && (
              <button onClick={() => removeMember(member.user_id)}>
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### API

| Property/Method | Type | Description |
|-----------------|------|-------------|
| `workspace` | `Workspace \| null` | Current workspace |
| `membership` | `WorkspaceMember \| null` | Current user's membership |
| `members` | `WorkspaceMemberWithProfile[]` | All workspace members with profiles |
| `invitations` | `WorkspaceInvitation[]` | Pending invitations (owners only) |
| `isOwner` | `boolean` | True if current user is workspace owner |
| `loading` | `boolean` | True while loading workspace data |
| `error` | `string \| null` | Error message if loading failed |
| `refreshWorkspace()` | `Promise<void>` | Reload workspace data |
| `updateWorkspaceName(name)` | `Promise<void>` | Update workspace name (owners) |
| `inviteMember(email)` | `Promise<{success, error?, invitation?}>` | Send email invitation |
| `removeMember(userId)` | `Promise<void>` | Remove member from workspace |
| `cancelInvitation(invitationId)` | `Promise<void>` | Cancel pending invitation |

### Inviting Members

```tsx
const { inviteMember } = useWorkspace();

async function handleInvite(email: string) {
  const result = await inviteMember(email);

  if (result.success) {
    // Invitation created and email sent
    console.log("Invite link:", `/invite/${result.invitation?.token}`);
  } else {
    // Show error: result.error
  }
}
```

## useMobile

Detects mobile breakpoints for responsive UI.

### Usage

```tsx
"use client";

import { useMobile } from "@/hooks/use-mobile";

function ResponsiveComponent() {
  const isMobile = useMobile();

  return (
    <div>
      {isMobile ? (
        <MobileLayout />
      ) : (
        <DesktopLayout />
      )}
    </div>
  );
}
```

### Implementation

Uses `window.matchMedia` to detect screens < 768px width. Returns `false` during SSR.

## useToast

Toast notification system based on shadcn/ui's toast component.

### Usage

```tsx
"use client";

import { useToast } from "@/hooks/use-toast";

function MyComponent() {
  const { toast } = useToast();

  function handleSuccess() {
    toast({
      title: "Success!",
      description: "Your changes have been saved.",
    });
  }

  function handleError() {
    toast({
      title: "Error",
      description: "Something went wrong.",
      variant: "destructive",
    });
  }

  return (
    <div>
      <button onClick={handleSuccess}>Save</button>
      <button onClick={handleError}>Trigger Error</button>
    </div>
  );
}
```

### API

```tsx
const { toast, dismiss, toasts } = useToast();

// Show a toast
toast({
  title: "Title",
  description: "Description text",
  variant: "default" | "destructive",
  duration: 5000, // milliseconds
});

// Dismiss a specific toast
dismiss(toastId);

// Dismiss all toasts
dismiss();
```

## Creating a New Hook

### Simple Hook

```tsx
// hooks/use-my-hook.ts
"use client";

import { useState, useEffect } from "react";

export function useMyHook() {
  const [value, setValue] = useState(null);

  useEffect(() => {
    // Setup logic
    return () => {
      // Cleanup logic
    };
  }, []);

  return { value, setValue };
}
```

### Context-Based Hook (for global state)

```tsx
// hooks/useMyContext.tsx
"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface MyContextType {
  value: string;
  setValue: (v: string) => void;
}

const MyContext = createContext<MyContextType | undefined>(undefined);

export function MyProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState("");

  return (
    <MyContext.Provider value={{ value, setValue }}>
      {children}
    </MyContext.Provider>
  );
}

export function useMyContext() {
  const context = useContext(MyContext);
  if (context === undefined) {
    throw new Error("useMyContext must be used within MyProvider");
  }
  return context;
}
```

## Best Practices

1. **Always use `"use client"`** - Hooks use React features that require client-side rendering

2. **Handle loading states** - Always check `loading` before accessing data

3. **Type your hooks** - Use TypeScript interfaces for return types

4. **Error boundaries** - Hooks that throw should be used within error boundaries

5. **Cleanup effects** - Return cleanup functions from `useEffect` to prevent memory leaks
