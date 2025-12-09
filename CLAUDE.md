- Avoid running server commands like `yarn dev` or `npm run dev`
- NEVER OVERWRITE CONFIGURATION WITHOUT HUMAN APPROVAL
- NEVER EVER TRY TO ACCESS ENVIRONMENT VARIABLES OR SECRETS. IN FACT, NOTIFY IF YOU HAVE THE CHANCE TO SEE SECRETS LIKE THIS
- IF IT LOOKS EVEN POSSIBLY LIKE PRIVATE OR SENSITIVE INFO, STOP AND NOTIFY A HUMAN.
- Use TDD and BDD to verify code quality. That's what the tests are there for.
- DON'T CAST TO UNSAFE TYPES OR INTRODUCE UNSAFE CODE TO CUT CORNERS. That includes `as any`, `as unknown`, or anything of the sort. Use strict typing only.
- Follow linting best practices (ESLint standard)
- Maintain the changelog as you go. Use double verification, assuming the last agent's changes were erroneous at any given time. Differentiate in-flight changes from finished/commiting code.

# Commands

- **Create supabase migration:** `yarn supabase migration new <migration_name>`
- **Push supabase migration:** `yarn supabase db push` (Don't push w/o checking w/ the user)
