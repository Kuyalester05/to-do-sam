# Taskline Todo

A vanilla HTML, CSS, and JavaScript to-do application that can deploy to Netlify and store tasks in Supabase Postgres.

## Files

- `index.html` - app markup
- `styles.css` - responsive interface styling
- `app.js` - Supabase CRUD logic with localStorage fallback
- `supabase-schema.sql` - Postgres table, indexes, and demo row-level security policies
- `netlify.toml` - Netlify build and publish settings
- `scripts/write-env.js` - writes Supabase environment variables into `env.js` during deploy

## Supabase Setup

1. Create a Supabase project.
2. Open the SQL Editor.
3. Run the SQL from `supabase-schema.sql`.
4. Go to Project Settings > API and copy:
   - Project URL
   - anon public key

The included policies make this a shared public demo app. For a private production app, add Supabase Auth and replace the policies with user-scoped access rules.

## Netlify Setup

1. Push this folder to a Git repository.
2. Create a new Netlify site from that repository.
3. In Netlify, add environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
4. Use these build settings:
   - Build command: `node scripts/write-env.js`
   - Publish directory: `.`
5. Deploy.

## Local Preview

Open `index.html` in a browser for local demo mode, or run a static server from this folder.

```bash
npx serve .
```

If `env.js` contains Supabase credentials, the app syncs with Supabase. Otherwise it stores tasks in localStorage.
