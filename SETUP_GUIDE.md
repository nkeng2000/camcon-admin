# CAMCON Studio — Admin App

This is the **content moderation** half of CAMCON. It has one job: let
administrators review content submitted through the CAMCON user app and
approve or reject it. There is no public browsing, no sign-up, and no
content upload here — those live in the separate `camcon-user` project.

Both apps connect to the **same Supabase project**, so approving/rejecting
here is immediately reflected in the user app.

## 1. Set up Supabase (skip if you already ran this for the user app)

1. Create a project at https://supabase.com (or use your existing one).
2. Open **SQL Editor -> New query**, paste the entire contents of
   `supabase/setup.sql`, and run it. It is safe to run more than once.
3. In **Project Settings -> API**, copy the **Project URL**, the
   **anon / public key**, and the **service_role secret key**.

## 2. Configure environment variables

Copy `.env.local.example` to `.env.local` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...      # admin-only secret, never share with the user app's repo
NEXT_PUBLIC_USER_APP_URL=...       # optional, adds a "View public site" link
```

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` must be the
**exact same values** you used (or will use) in `camcon-user`.
`SUPABASE_SERVICE_ROLE_KEY` is a powerful secret that bypasses Row Level
Security — it belongs **only** in this app's server environment, never in
the user app, never in a browser bundle, never committed to git.

## 3. Create your first admin account

1. Register a normal account through the **user app** (or via
   Authentication -> Users in the Supabase dashboard).
2. Promote it to admin by running this once in the Supabase SQL editor:

   ```sql
   update public.profiles set is_admin = true where email = 'you@example.com';
   ```
3. Sign in at `/login` in this app with that account.

## 4. Install & run

```bash
npm install
npm run dev
```

Visit http://localhost:3000 — you'll land on `/login` if signed out, and
the moderation queue if signed in as an admin.

## 5. Deploy

Deploy this folder to Vercel, Netlify, or any Node host that supports
Next.js — as its own, independent site. Set the same environment variables
(including the service role key, marked **secret** in your hosting
provider's dashboard). You can scale, redeploy, or take this app down
without touching the public user app at all.
