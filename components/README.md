# Components Directory

## Directory Structure

```
components/
├── ui/                 # shadcn/ui primitives (Button, Card, Dialog, etc.)
├── sidebar-nav.tsx     # Main sidebar navigation
├── auth-guard.tsx      # Route protection for authenticated users
├── admin-guard.tsx     # Route protection for admin users
├── app-initializer.tsx # Initializes store on app load
├── onboarding-modal.tsx# First-time user tutorial
├── invite-member-modal.tsx # Workspace invitation modal
└── ... (feature components)
```

## Component Categories

### UI Primitives (`ui/`)

shadcn/ui components - low-level building blocks. **Do not modify directly** unless necessary.

| Component | Usage |
|-----------|-------|
| `Button` | Clickable buttons with variants |
| `Card` | Content containers |
| `Dialog` | Modal dialogs |
| `Input` | Text input fields |
| `Select` | Dropdown selects |
| `Toast` | Notification toasts |
| `Avatar` | User avatars |
| `Badge` | Status badges |
| `Progress` | Progress bars |

Import from `@/components/ui/`:

```tsx
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
```

### Layout Components

| Component | File | Description |
|-----------|------|-------------|
| `SidebarNav` | `sidebar-nav.tsx` | Main app navigation sidebar |
| `AuthGuard` | `auth-guard.tsx` | Protects routes, redirects unauthenticated users |
| `AdminGuard` | `admin-guard.tsx` | Protects admin routes, checks `is_hermes` flag |
| `AppInitializer` | `app-initializer.tsx` | Initializes Zustand store with user data |

### Feature Components

| Component | File | Description |
|-----------|------|-------------|
| `OnboardingModal` | `onboarding-modal.tsx` | Multi-step onboarding tutorial |
| `InviteMemberModal` | `invite-member-modal.tsx` | Modal for inviting workspace members |
| `ChatAgent` | `chat-agent.tsx` | AI chat interface |
| `DailyTaskCard` | `daily-task-card.tsx` | Dashboard task card |
| `CountdownTimer` | `countdown-timer.tsx` | 100-day countdown display |
| `StreakCounter` | `streak-counter.tsx` | Daily streak display |
| `PineappleCounter` | `pineapple-counter.tsx` | Pineapple balance display |
| `EvidenceGrid` | `evidence-grid.tsx` | Grid of evidence cards |
| `RevealCustomerTile` | `reveal-customer-tile.tsx` | Customer reveal card |
| `UnlockCustomersCard` | `unlock-customers-card.tsx` | Unlock progress card |
| `HelpButton` | `help-button.tsx` | Floating help button |

## Usage Examples

### AuthGuard

Automatically wraps `(main)` routes via layout. Manual usage:

```tsx
import { AuthGuard } from "@/components/auth-guard";

export default function ProtectedPage() {
  return (
    <AuthGuard>
      <div>Protected content</div>
    </AuthGuard>
  );
}
```

### InviteMemberModal

```tsx
import { InviteMemberModal } from "@/components/invite-member-modal";

function TeamPage() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        Invite Member
      </Button>
      <InviteMemberModal open={open} onOpenChange={setOpen} />
    </>
  );
}
```

### OnboardingModal

Controlled by the store's `hasSeenOnboarding` flag:

```tsx
import { OnboardingModal } from "@/components/onboarding-modal";
import { useAppStore } from "@/lib/store";

function Dashboard() {
  const hasSeenOnboarding = useAppStore((s) => s.hasSeenOnboarding);

  return (
    <>
      {!hasSeenOnboarding && <OnboardingModal />}
      {/* Dashboard content */}
    </>
  );
}
```

### Cards with shadcn/ui

```tsx
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function FeatureCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Card Title</CardTitle>
        <CardDescription>Brief description</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Main content goes here</p>
      </CardContent>
      <CardFooter>
        <Button>Action</Button>
      </CardFooter>
    </Card>
  );
}
```

### Forms with Input and Button

```tsx
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

function MyForm() {
  return (
    <form className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="you@example.com"
        />
      </div>
      <Button type="submit">Submit</Button>
    </form>
  );
}
```

### Dialogs (Modals)

```tsx
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

function ConfirmDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive">Delete</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Are you sure?</DialogTitle>
          <DialogDescription>
            This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline">Cancel</Button>
          <Button variant="destructive">Delete</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

## Creating New Components

### Basic Component

```tsx
// components/my-component.tsx
"use client";

interface MyComponentProps {
  title: string;
  children: React.ReactNode;
}

export function MyComponent({ title, children }: MyComponentProps) {
  return (
    <div className="p-4 border rounded-lg">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </div>
  );
}
```

### Component with State

```tsx
// components/counter.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div className="flex items-center gap-4">
      <Button onClick={() => setCount(c => c - 1)}>-</Button>
      <span className="text-xl font-mono">{count}</span>
      <Button onClick={() => setCount(c => c + 1)}>+</Button>
    </div>
  );
}
```

### Component with Store

```tsx
// components/pineapple-display.tsx
"use client";

import { useAppStore } from "@/lib/store";

export function PineappleDisplay() {
  const pineapples = useAppStore((state) => state.pineapples);

  return (
    <div className="flex items-center gap-2">
      <span>Pineapples:</span>
      <span className="font-bold">{pineapples}</span>
    </div>
  );
}
```

## Styling Guidelines

1. **Use Tailwind CSS** - No custom CSS files unless absolutely necessary

2. **Follow shadcn/ui patterns** - Consistent with existing components

3. **Use `cn()` for conditional classes**:

```tsx
import { cn } from "@/lib/utils";

function MyComponent({ isActive, className }) {
  return (
    <div
      className={cn(
        "p-4 rounded-lg",
        isActive && "bg-green-100 border-green-500",
        className
      )}
    >
      Content
    </div>
  );
}
```

4. **Common class patterns**:

```tsx
// Spacing
"p-4"           // padding
"m-4"           // margin
"space-y-4"     // vertical gap between children
"gap-4"         // flex/grid gap

// Layout
"flex items-center justify-between"
"grid grid-cols-2 gap-4"

// Typography
"text-lg font-semibold"
"text-sm text-muted-foreground"

// Colors
"bg-primary text-primary-foreground"
"bg-destructive text-destructive-foreground"
"border border-input"
```

## Best Practices

1. **Use `"use client"` when needed** - Only for components with hooks, event handlers, or browser APIs

2. **Prop types** - Always define TypeScript interfaces for props

3. **Composition over props** - Use `children` for flexible content

4. **Keep components focused** - One responsibility per component

5. **Extract repeated patterns** - If you copy-paste UI, make a component

6. **Import from index** - When possible, use barrel exports

7. **Accessibility** - Include proper ARIA labels, semantic HTML
