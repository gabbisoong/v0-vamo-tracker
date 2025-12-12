# Supabase Edge Functions

## Introduction

Supabase edge functions run in the [Deno](https://deno.com/) runtime. [View the Deno documentation here.](https://docs.deno.com/runtime/)

For local development, you can run Supabase in Docker to spin up a full SB environment to test functions in. Use the .env file if running Supabase locally.

For production, you must add secrets via the Supabase dashboard.

## Documentation

- [Quick Start](https://supabase.com/docs/guides/functions/quickstart-dashboard)
- [Environment Variables](https://supabase.com/docs/guides/functions/secrets)
- [Local Dev Environment Setup](https://supabase.com/docs/guides/functions/development-environment)
- [Error Handling](https://supabase.com/docs/guides/functions/error-handling)
- [Deploying Functions](https://supabase.com/docs/guides/functions/deploy)
- [Logging](https://supabase.com/docs/guides/functions/logging)
- [Status Codes](https://supabase.com/docs/guides/functions/status-codes)
- [Sending Emails](https://supabase.com/docs/guides/functions/examples/send-emails)

## Installation

### Via NPM

First install all local dependencies:
`yarn # or npm install if using NPM`

You can run supabase commands from your package manager of choice:
`yarn supabase login`

You can also run commands using `npx`:
`npx supabase login`

You **do not** need to run `supabase init`.

## Directory Structure

```
functions/
├── .env              # Local environment variables (git-ignored)
├── .env.example      # Template for environment variables
├── README.md         # This file
└── send-email/       # Email sending function
    ├── index.ts      # Function handler
    └── deno.json     # Deno configuration
```

## Backing Up the Database

**DO THIS OFTEN**

```shell
yarn supabase db dump -f backup.sql # or any filename ending in .sql
```

## Local Development

### Push/Pull DB migrations

- `yarn supabase db push`
- `yarn supabase db pull`

### Pull types from database

`yarn supabase gen types typescript --local > lib/supabase/types.ts`

### CLI commands

`supabase start`
This command spins up your entire Supabase stack locally: database, auth, storage, and Edge Functions runtime. You're developing against the exact same environment you'll deploy to.

`supabase functions serve [function-name]`
Develop a specific function with hot reloading. Your functions run at <http://localhost:54321/functions/v1/[function-name>. When you save your file, you'll see the changes instantly without having to wait.

Alternatively, use supabase functions serve to serve all functions at once:
`supabase functions serve hello-world --no-verify-jwt`

Use --no-verify-jwt if you want to serve an Edge Function without the default JWT verification. This is important for webhooks from Stripe, GitHub, etc. These services don't have your JWT tokens, so you need to skip auth verification.

**Be careful when disabling JWT verification, as it allows anyone to call your function, so only use it for functions that are meant to be publicly accessible.**

Deploy the function when you're ready:
`supabase functions deploy hello-world`

## Deployment

The following examples shows how to deploy the `send-email` function to production:

```bash
$ yarn supabase functions deploy send-email --no-verify-jwt
yarn run v1.22.22

WARNING: Docker is not running

Uploading asset (send-email): supabase/functions/send-email/deno.json
Uploading asset (send-email): supabase/functions/send-email/index.ts
Deployed Functions on project ignmsfjlikwdzbjogkqm: send-email

You can inspect your deployment in the Dashboard: https://supabase.com/dashboard/project/ignmsfjlikwdzbjogkqm/functions

✨  Done in 1.80s.
```

## Functions

### Send Email

Sends an email through the Resend API.

**Endpoint:** `POST /functions/v1/send-email`

**Request Body:**

```json
{
  "to": "recipient@example.com",
  "subject": "Email Subject",
  "html": "<p>HTML content</p>",
  "from": "sender@yourdomain.com"  // Optional, defaults to onboarding@resend.dev
}
```

**Usage from the app:**

```typescript
// From hooks/useWorkspace.tsx
const { error } = await supabase.functions.invoke('send-email', {
  body: {
    to: email,
    subject: `You've been invited to join ${workspace.name} on Vamo`,
    html: `<div>...</div>`,
  }
});
```

**Notes:**

- The sending domain must be verified, or we will get 403 errors. See example output from local testing:

```json
Response Body
{
  "name": "validation_error",
  "message": "You can only send testing emails to your own email address (isaacbell388@gmail.com). To send emails to other recipients, please verify a domain at resend.com/domains, and change the `from` address to an email using this domain."
}

Request Body
{
  "from": "onboarding@resend.dev",
  "to": ["spud334@gmail.com"],
  "subject": "You've been invited to join Ike Bell Test's Workspace on Vamo",
  "html": "\n              <div style=\"font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto;\">\n                <h1 style=\"color: #059669;\">You're invited!</h1>\n                <p>You've been invited to join <strong>Ike Bell Test's Workspace</strong> on Vamo.</p>\n                <p>Click the button below to accept the invitation and join the team:</p>\n                <a href=\"http://localhost:3000/invite/0c9ae038-03e9-4fbb-82d9-c72df331c929\" style=\"display: inline-block; background: #059669; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin: 16px 0;\">\n                  Accept Invitation\n                </a>\n                <p style=\"color: #666; font-size: 14px;\">Or copy this link: http://localhost:3000/invite/0c9ae038-03e9-4fbb-82d9-c72df331c929</p>\n                <p style=\"color: #999; font-size: 12px;\">This invitation expires in 7 days.</p>\n              </div>\n            "
}
```

## Environment Variables

### Local Development

Create `.env` in this directory (copy from `.env.example`):

| Variable | Description |
|----------|-------------|
| `RESEND_API_KEY` | API key from resend.com |

### Production

Add secrets via Supabase Dashboard or CLI:

```bash
supabase secrets set RESEND_API_KEY=re_xxxxx
```

## Creating a New Function

```bash
npx supabase functions new hello-world
# OR, if using Docker
supabase functions new hello-world
```

## Common Errors

- **validation_error (code 403):** The sending domain must be verified.
- **invalid_api_key (code 403):** Make sure the API key is correct or generate a new API key in the dashboard.
- **missing_required_field(code 422):** Check the error message to see the list of missing fields.
- **method_not_allowed (code 405):** You probably need to be using the POST method.
