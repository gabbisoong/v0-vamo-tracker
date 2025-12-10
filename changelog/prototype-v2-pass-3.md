# TODOs

## Sidebar Nav [DONE]

- `components/sidebar-nav.tsx`
- DropDownMenu doesn't exist
- Need an actual dropdown solution
- Can reference the dropdowns in hermes, but the new one in sidebar-nav should open upwards
  - `app/(admin)/hermes/components/ui/dropdown/Dropdown.tsx`
  - `app/(admin)/hermes/components/header/NotificationDropdown.tsx`

## Signout

- Ensure user signout works
- Ideally there should be a /logout route and a /signout route

## Find Customers functionality

- Ensure that /find-customers/page.tsx is actually available when user has a 10-day streak
- Ensure that the link is no longer disabled in the sidebar when the user has achieved a 10-day streak
- Note: in supabase the field is `public.user_stats.streak`
- Ensure that user reveals:
  - Are deduplicable (user can't repeatedly spend 🍍 on the same reveal)
  - Are reflected on the on the /find-customers page
  - Ensure no DB errors
  - Subtract the correct # of 🍍

## Fix db.ts and types.ts [In-flight, need to test/verify]

- Fix the comments marked with // @TODO in `lib/supabase/db.ts`
  - the @TODO comment is placed before the line where the error occurs
- Update types.ts to be accurate to all other updates

## Add to /hermes

- Add more functionality to the admin dashboard
- Admin should be able to CRUD potential customers (can reference the CRUD UI for leads in (main))
  - Create a "Lead Management" page at `/hermes/lead-management` with sidebar link

## Avatars [DONE]

- Allow users to upload their avatar during signup
- Allow them to edit it in the profile page

## "Your Progress" [Edit - this is working]

- In app/(main)/page.tsx
- Not correctly displaying record of the days a user added diary entries
- Only seems to display 1 day (the first circle)
- Need to update the logic to actually check the user's entry dates (from the last 30 days) and

## Bug Pass

- Check for bugs in the (main) route
- Document them here

## Supabase Updates

- [x] Add a name field to `profiles` (if not done already in migrations) - Already exists
- [ ] Sync `name` from signup to `profiles.name` - Currently stored as `full_name` in auth metadata but NOT synced to `profiles.name`
- [ ] (Nice-to-have) Capture optional user phone during signup - add `phone` field to profiles

## Signup Flow Fix

- [ ] Auth page stores name as `full_name` in user metadata, but DB field is `profiles.name`
- [ ] Auth callback needs to sync the name from metadata to the profile record

## Signup/Signin

- [x] Remove 'sign in w/ google' and any similar social/oauth logins - Deleted hermes SignUpForm/SignInForm (main auth already uses magic link only)

## Hermes

- [x] Update the hermes profile page @app/(admin)/hermes/profile/. Make it functional and tie it in w/ supabase.
- [x] Can hide the social links for now (comment the code out) - Social links commented out in UserMetaCard
- [x] Move the profile page to the (main) route group as well once done - Created /profile page
- [x] Update the sidebar-nav in main so users can click their avatar, open a menu (drop-up) and go to Edit My Profile

## Avatars

- [x] There is a placeholder avatar used in the (main) sidebar-nav - Now shows actual avatar from Supabase
- [x] Should allow for S3 uploads instead - Implemented via Supabase Storage (avatars bucket)

# Low Prio

## Notifications

Persist notifications to supabase, and display them in the admin panel.

Pseudocode:

```
[Notifications]
(
    [Id] [int] IDENTITY(1,1) NOT NULL,
    [Message] [text] NOT NULL,
    [DateCreated] [datetime] NOT NULL,
    [CreatedById] [string] NOT NULL,
    [Read] bool Default(false) NOT NULL
)
```

Add an extra table to store the notifications for each user like so:

```
[UserNotifications]
(
    UserId NOT NULL, NotificationId NOT NULL
)
```

Idea is to send a notif to every admin when users:

- Sign up
- Hit a 10-day streak
- Perform their first potential customer reveal

---

# Completed Changes (Pass 3)

## Files Deleted

- `app/(admin)/hermes/components/auth/SignInForm.tsx`
- `app/(admin)/hermes/components/auth/SignUpForm.tsx`

## Files Created

- `app/(main)/profile/page.tsx` - User profile edit page for main route group

## Files Modified

### `lib/supabase/storage.ts`

- Added `uploadAvatar(userId, file)` - uploads to public "avatars" bucket
- Added `deleteAvatar(userId, avatarUrl)` - removes avatar from storage

### `lib/supabase/admin.ts`

- Added `updateAdminProfile(userId, updates)` - updates admin profile name/avatar

### `lib/supabase/db.ts`

- Added `getProfile(userId)` - fetches user profile
- Added `updateProfile(userId, updates)` - updates user profile name/avatar

### `app/(admin)/hermes/profile/page.tsx`

- Now loads profile data from Supabase
- Includes sidebar and proper layout
- Passes profile data to child components

### `app/(admin)/hermes/components/user-profile/UserMetaCard.tsx`

- Now receives `profile`, `email`, `onProfileUpdate` props
- Displays actual user avatar or initial placeholder
- Modal for editing name and uploading avatar
- Social links commented out

### `app/(admin)/hermes/components/user-profile/UserInfoCard.tsx`

- Now receives `profile` and `email` props
- Displays actual user data (name split into first/last)
- Removed edit button (editing done via UserMetaCard)
- Phone/Bio show placeholder dashes (fields not yet in DB)

### `components/sidebar-nav.tsx`

- Now loads user profile for avatar display
- Added dropdown menu (drop-up) when clicking avatar area
- Menu includes "Edit Profile" link and "Sign out" option
- Shows actual avatar if available, otherwise gradient with User icon

## Supabase Requirements

The following Supabase Storage bucket must exist:

- **avatars** - Public bucket for user avatar images

Ensure RLS policies allow:

- Users to read/write their own avatar files in `avatars/{user_id}/*`
