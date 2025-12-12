# App Directory (Next.js App Router)

This directory contains all the pages and routes for the Vamo application using Next.js App Router conventions.

## Route Groups

Next.js uses **route groups** (folders with parentheses) to organize routes without affecting the URL structure. Vamo has three route groups:

### `(public)/` - Unauthenticated Pages

Pages accessible without authentication.

| Route | File | Description |
|-------|------|-------------|
| `/` | `page.tsx` | Landing/auth page (root level) |
| `/signin` | `signin/page.tsx` | Sign in with magic link |
| `/signup` | `signup/page.tsx` | Sign up flow start |
| `/signup/callback` | `signup/callback/page.tsx` | Magic link callback handler |
| `/signup/complete-profile` | `signup/complete-profile/page.tsx` | New user profile setup |
| `/invite/[token]` | `invite/[token]/page.tsx` | Workspace invitation acceptance |

**Layout:** `(public)/layout.tsx` - Minimal layout without navigation

### `(main)/` - Authenticated User Pages

Pages for logged-in users. Protected by `AuthGuard` component.

| Route | File | Description |
|-------|------|-------------|
| `/dashboard` | `dashboard/page.tsx` | Main dashboard with task cards |
| `/diary` | `diary/page.tsx` | Upload daily evidence |
| `/library` | `library/page.tsx` | Gallery of past evidence |
| `/leads` | `leads/page.tsx` | Lead management CRM |
| `/find-customers` | `find-customers/page.tsx` | Discover potential customers (unlock required) |
| `/team` | `team/page.tsx` | View workspace team members |
| `/workspace/settings` | `workspace/settings/page.tsx` | Workspace management (owners) |
| `/profile` | `profile/page.tsx` | Edit user profile |

**Layout:** `(main)/layout.tsx` - Includes sidebar navigation, auth guard, and workspace provider

### `(admin)/` - Admin Dashboard (Hermes)

Admin-only pages for managing the platform. Protected by `AdminGuard` component (checks `is_hermes` flag).

| Route | File | Description |
|-------|------|-------------|
| `/hermes` | `hermes/page.tsx` | Admin dashboard home |
| `/hermes/lead-management` | `hermes/lead-management/page.tsx` | Manage potential customers |
| `/hermes/profile` | `hermes/profile/page.tsx` | Admin profile |

**Layout:** `(admin)/hermes/layout.tsx` - TailAdmin-based admin layout

## Root Files

| File | Description |
|------|-------------|
| `layout.tsx` | Root layout with providers (Auth, Theme, PostHog) |
| `providers.tsx` | Client-side provider wrapper component |
| `globals.css` | Global Tailwind CSS styles |

## Layout Hierarchy

```
app/layout.tsx (root - providers)
├── (public)/layout.tsx (minimal)
│   └── signin/page.tsx
│   └── signup/page.tsx
│   └── invite/[token]/page.tsx
│
├── (main)/layout.tsx (sidebar + auth guard)
│   └── dashboard/page.tsx
│   └── diary/page.tsx
│   └── leads/page.tsx
│   └── ...
│
└── (admin)/hermes/layout.tsx (admin layout)
    └── page.tsx
    └── lead-management/page.tsx
```

## Authentication Flow

1. **Unauthenticated users** land on `(public)` pages
2. **Magic link** sent via `/signin` or `/signup`
3. **Callback** at `/signup/callback` handles the auth token
4. **New users** redirected to `/signup/complete-profile`
5. **Existing users** redirected to `/dashboard`
6. **Main routes** protected by `AuthGuard` in `(main)/layout.tsx`

## Creating a New Page

### Authenticated Page (most common)

```tsx
// app/(main)/my-page/page.tsx
"use client";

import { useAuth } from "@/hooks/useAuth";
import { useAppStore } from "@/lib/store";

export default function MyPage() {
  const { user } = useAuth();
  const { pineapples, streak } = useAppStore();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">My Page</h1>
      {/* Your content */}
    </div>
  );
}
```

### Public Page

```tsx
// app/(public)/my-page/page.tsx
export default function MyPublicPage() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <h1>Public Page</h1>
    </div>
  );
}
```

### Admin Page

```tsx
// app/(admin)/hermes/my-admin-page/page.tsx
"use client";

export default function MyAdminPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Admin Page</h1>
      {/* Admin content */}
    </div>
  );
}
```

## Dynamic Routes

Dynamic segments use brackets:

```
app/(public)/invite/[token]/page.tsx
```

Access the parameter:

```tsx
export default function InvitePage({
  params
}: {
  params: { token: string }
}) {
  const { token } = params;
  // Use token...
}
```

## Server vs Client Components

- **Server Components** (default): Use for static content, data fetching
- **Client Components** (`"use client"`): Use when you need:
  - React hooks (`useState`, `useEffect`, etc.)
  - Browser APIs
  - Event handlers
  - Context providers

Most pages in Vamo are **client components** because they use authentication hooks and the Zustand store.

## Common Patterns

### Loading States

```tsx
"use client";

import { useAuth } from "@/hooks/useAuth";

export default function MyPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  return <div>Content for {user?.email}</div>;
}
```

### Protected Data Fetching

```tsx
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { getLeads } from "@/lib/supabase/db";

export default function LeadsPage() {
  const { user } = useAuth();
  const [leads, setLeads] = useState([]);

  useEffect(() => {
    if (user) {
      getLeads(user.id).then(setLeads);
    }
  }, [user]);

  return <div>{/* Render leads */}</div>;
}
```

## Styling

Pages use Tailwind CSS classes. Common patterns:

```tsx
// Full-page layout
<div className="p-6 space-y-6">
  <h1 className="text-2xl font-bold">Page Title</h1>
  {/* Content */}
</div>

// Card-based layout
<div className="p-6">
  <Card>
    <CardHeader>
      <CardTitle>Section Title</CardTitle>
    </CardHeader>
    <CardContent>
      {/* Content */}
    </CardContent>
  </Card>
</div>
```
