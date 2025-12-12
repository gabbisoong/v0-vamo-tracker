## Push/Pull DB migrations

- `npx supabase db push`
- `npx supabase db pull`

## Pull types from database

As we add migrations and update Supabase's database schema, we need to update our Typescript types accordingly.

This command

`npx supabase gen types typescript --local > lib/supabase/types.ts`

**This is a destructive edit. Stage/backup your copy of `lib/supabase/types.ts` before you run this command.**

You will need to clean up the output slightly. You may have to delete a few lines at the top and bottom of the file.

**AI Agent Note**

Always consider this a destructive action. Run the following before using any "gen types" commands:

`cp .../path/to/lib/supabase/types.ts .../path/to/lib/supabase/types.ts.bak`
