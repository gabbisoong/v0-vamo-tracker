# TODOs

## Fix supabase schema issue

Highest priority - fix any schema issues/inconsistencies

```
Failed to initialize store: Error: Failed to fetch evidence: Could not find the table 'public.evidence' in the schema cache
```

## Capture user name during signup

- And display it in `components/sidebar-nav.tsx`

## Make the countdown timer work

- Should be a countdown to 100 days since user signup
- Currently uses `useState`, should pull user signup time from Supabase
- DB schema: `public.profiles.created_at`
- `components/countdown-timer.tsx`

## Attachments

- Ensure the "file" and "screenshot" Evidence types (also see type `EvidenceType`) actually uploaded files permanently
- Supabase Storage
- bucket name: "evidence"
- Allowed MIME types: "image/*"
- Can use same bucket for files and screenshots
- two folders created: "files" and "screenshots"
- bucket not public. should it be? (doubtful)

```
bucket: evidence

No policies created yet

Schema

Policies under storage.objects? -> No policies created yet

Policies under storage.buckets? -> No policies created yet

Global file size limit -> 50MB
```

# Low Prio

## Dialog Aria

Warning: Missing `Description` or `aria-describedby={undefined}` for {DialogContent}.

## Add hidden DialogTitle

```
`DialogContent` requires a `DialogTitle` for the component to be accessible for screen reader users.

If you want to hide the `DialogTitle`, you can wrap it with our VisuallyHidden component.
```

## SEO

- Can worry about this later

##
