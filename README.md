# travellearning

# Komorebi • Phase 3

Desktop first-person Japanese practice in an original procedural konbini. Built with Vite, React, TypeScript, Three.js, React Three Fiber, drei and Tailwind.

Use Node 24. Run `npm ci`, then `npm run dev`. Run `node tests/check.mjs` for store interaction and collision tests, `node tests/shift.test.mjs` for shift tests, and `npm run build` to produce dist. Deploy dist as static files or import this folder as a Vite project on Vercel.

## Play a shift

1. Click the scene, use WASD and mouse look. Esc releases the pointer and pauses walking. L cycles N5 through N1 outside checkout.
2. Approach the door down the middle aisle. Aim at CLOSED and click or press E. Walk to the checkout on the left facing the street. Closing the sign stops arrivals.
3. When a customer is ready, aim at the counter within 2.65 m and click or press E. Click both products, then choose a reply. R replays the Japanese voice, V toggles speech. Install a Japanese system voice if needed. F toggles readings and H cycles English, Burmese and no hints for N5 and N4. N1 gives 20 seconds per attempt.
4. Click money in the tray to make change. Backspace undoes one selection. Space submits. Click the scene to resume walking.
5. Enter ends the shift early. At 22:00 the shift ends automatically, discarding unfinished transactions. Accuracy counts all attempts including timeouts. Each sale earns 25 XP and 10 coins. Serve at least one customer to stamp the day.

The first shift starts at 15:00 and subsequent shifts at 09:00. Progress is stored in this browser. Two scripted situations per level alternate with customer number. Shelves replenish automatically. No accounts or remote ML service.

## Komorebi OS

Face the rear desk and interact with the monitor at close range. Click the OS title for the desktop or Exit to return. The shop clock freezes at the terminal and during excursions. After travel, click to walk, approach the counter and use E. T returns to the desk. Each zone has one short scenario. Each vocabulary pack adds three interactive labels beside the desk. These are practice products, separate from customer inventory.

Browser local storage keeps balances, daily totals, level, purchases and up to 600 attempts. Reload clears customers and reopens the game with the sign closed. Run npm test for engine, navigation target and shift checks.

### Interpreting the lab

- The placement classifier uses Gini splits on all 64 synthetic six-question profiles, with a foundational-item constraint. Its output selects the next customer difficulty. This is an illustrative diagnostic without JLPT validation.
- Each attempt stores difficulty, tagged skill, active response time, retry index and correctness. Listening uses the lab's audio-only checkout mode. Displaying the text reverts to the ordinary skill tag.
- K-means compares observed skills on first-attempt errors, normalized mean time and retry fraction. Cosine similarity compares these needs against three authored practice vectors.
- Markov frequencies count observed difficulty transitions across missions, including L key selections. They measure play behavior, not exam readiness.
- The two-state HMM filters first replies with fixed illustrative parameters (initial mastery .25, slip .10, guess 1/3, learning .08, forgetting .03). It updates belief rather than fitting these parameters.
- A single hidden tanh layer and sigmoid output train by backpropagation on consecutive missions. The next first-attempt outcome is the label. Predictions are exploratory and have no external calibration.

## Supabase and Vercel setup

The app works offline out of the box. To enable cloud accounts, progress sync and remote content:

1. Run `supabase/migrations/*.sql` in your Supabase project (in order), or `supabase db push`.
2. Copy `.env.example` to `.env.local` and fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. For cross-user CSV export, assign the admin role in trusted app metadata or add the confirmed account email to the protected `public.admin_emails` table. Apply the secure admin migration before enabling exports.
4. Import `LAPyae23/travellearning` in Vercel as a Vite project (build `npm run build`, output `dist`) and add the same `VITE_*` variables in Project Settings → Environment Variables. Never commit real keys; `.env*` is ignored except `.env.example`.

Tables created by the migration: `profiles`, `telemetry`, `learning_items`, `workplace_dialogues`, `admin_emails`. RLS restricts profiles and telemetry to their owner (admins can read all telemetry for CSV export); content tables are read-only for browsers.

## Reading credits

See [public/languages/NOTICE-readings.txt](public/languages/NOTICE-readings.txt) for Japanese reading sources, licenses, and adaptations.

## Demo cloud setup

Enable Anonymous Sign-Ins in Supabase Auth and run the workplace dialogue seed migration. Keep authenticated owner policies in place. Each Demo level on a browser has its own persistent guest session. Leave Demo preserves it for next time. Local progress determines the Demo level and day, including after a reset. The guest UUID is used for database writes. Resetting progress does not erase previously submitted telemetry.

The toolbar shows Cloud (Guest), Cloud (Account), Local or Sync Error. Local means the app is using local storage without an active cloud connection. For a profile read error, resolve the permission or connection issue and sign in again before writing cloud progress. The console reports operation names and sanitized codes only.
