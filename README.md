# Touch Gloves

A location-based social platform for MMA, Muay Thai, Kickboxing, Boxing, Wrestling, and BJJ fighters to find open mats, sparring partners, verified coaches, and seminars.

[Live Demo](https://touch-gloves-azure.vercel.app)

## Key features

- **Explore local sessions** with an interactive Leaflet map and filters for discipline and session type.
- **Build an Athletic Fighter Profile** with BJJ belt and stripes, amateur and pro records by discipline, and a competition history timeline. Upload a profile picture that appears across the app.
- **Log workouts** in a Strava-style training feed where fighters share workout photos, give kudos, and leave comments.
- **Find training partners** and browse searchable Followers, Following, and mutual Friends lists. A friendship is a follow in both directions.
- **Review a session** for attendance, punctuality, and sparring pace control.
- **Contact fighters and hosts** through Instagram DM, SMS, phone, or Facebook links.
- **Browse coaches and seminars** in the directory.

## Tech stack

Next.js (App Router), TypeScript, Tailwind CSS v4, shadcn/ui, Leaflet, OpenStreetMap, and Supabase (Auth, PostgreSQL, Row Level Security, and Storage). The app is deployed on Vercel and uses two public Storage buckets, `avatars` for profile pictures and `training-photos` for workout photos.

## Architecture and database

The mobile-first Next.js app uses the Supabase JavaScript client for email and password auth and persisted activity. Public data can be browsed without an account. The app provides sample content when Supabase is unconfigured or supported lists are empty.

| Tables and storage | Purpose |
| --- | --- |
| `profiles`, `competition_history` | Fighter details, credentials, and competition results. An Auth signup trigger creates a profile linked to the account. |
| `sessions`, `reviews` | Hosted training sessions, map coordinates, and post-session reliability and pace ratings. |
| `follows` | Directed follow relationships. Reciprocal rows form a friendship. |
| `training_logs`, `log_kudos`, `log_comments` | Workout posts, reactions, and discussions. |
| `avatars`, `training-photos` | Public Supabase Storage buckets for profile pictures and workout photos. The database stores their URLs in `profiles.avatar_url` and `training_logs.photo_url`. |

Row Level Security allows public reads and limits writes to the authenticated user who owns the row. Storage policies restrict file changes to the signed-in user’s own folder. A separate database function lets users remove incoming follows directed at their own profile. [View the schema](supabase/schema.sql).

## Run locally

### 1. Clone and install

Use Node.js 22 or newer and npm.

```bash
git clone https://github.com/yoandhiandilikeanime/touch-gloves.git
cd touch-gloves
npm ci
```

### 2. Configure Supabase

1. Create a Supabase project. In **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. This creates the two required public Storage buckets, `avatars` and `training-photos`, along with their access policies. Check that both appear under **Storage**.
2. Confirm the **Email** provider is enabled in Authentication. Set **Site URL** to `http://127.0.0.1:3000` and allow it as a redirect URL in **URL Configuration**.
3. Copy the environment template into the project root.

   ```bash
   cp .env.example .env.local
   ```

4. Open `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` to your project URL. Set `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the project’s publishable or legacy anon key. Use a browser-safe key and keep `.env.local` out of Git.

### 3. Start the app

```bash
npm run dev -- --webpack --hostname 127.0.0.1 --port 3000
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Sign up or log in to save activity. If email confirmation is enabled, confirm your email before signing in.

## Screenshots

![Explore sessions and discipline filters](docs/screenshots/explore_page.png)

![Map of gyms and sessions](docs/screenshots/session%3Agym_map.png)

![Training partners directory](docs/screenshots/training_partners.png)

![Coaches and seminars directory](docs/screenshots/coaches%3Aseminars.png)

![Training feed session log](docs/screenshots/session_log.png)

![Fighter profile and social stats](docs/screenshots/profile.png)

![Athletic Fighter Card and credentials](docs/screenshots/fighter_card.png)
