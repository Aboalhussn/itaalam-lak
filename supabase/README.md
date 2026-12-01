# Supabase setup (free tier)

The app works fully without Supabase. With it you get the friends leaderboard (XP + days-in-a-row) and optional accounts with cloud progress sync.

1. In the SQL editor run, in order: `001_schema.sql`, `002_streaks.sql`, `003_accounts.sql`.
2. Authentication → Providers → Email: keep **Email** enabled (password sign-in).
   - "Confirm email" on: new users get a confirmation link first (recommended).
3. Authentication → URL Configuration:
   - Site URL: `https://aboalhussn.github.io/itaalam-lak/`
   - Redirect URLs: add the same URL (confirmation and password-reset links come back to the web app).
4. Project Settings → API: copy the **Project URL** and the **anon public** key (never the `service_role` key).
5. GitHub → Settings → Secrets and variables → Actions → **Variables**: add `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
   The Pages build (`web.yml`) and the APK build (`android.yml`) read them. Locally, copy `.env.example` to `.env`.
