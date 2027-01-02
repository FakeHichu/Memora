# Memora

A private photo app for one class. Everyone adds a photo a day, and only people in the circle can see them.

Expo and React Native on the front, Express behind it, Supabase for sign-in, database and photo storage.

## Set up

You need Node.js 22.6 or newer and a Supabase project.

1. Install everything from the repository root:

   ```bash
   npm install
   npm run setup
   ```

2. Run every file in `database/migrations` in the Supabase SQL editor, in order from 001 to 010. Do not skip 009, which turns on row level security.

3. Copy the example settings and fill them in:

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

   | File | Value | What it is |
   | --- | --- | --- |
   | `backend/.env` | `SUPABASE_URL` | Your project address |
   | `backend/.env` | `SUPABASE_SERVICE_ROLE_KEY` | Secret. Only the backend may hold it |
   | `frontend/.env` | `EXPO_PUBLIC_SUPABASE_URL` | Your project address |
   | `frontend/.env` | `EXPO_PUBLIC_SUPABASE_ANON_KEY` | The public key |
   | `frontend/.env` | `EXPO_PUBLIC_BACKEND_URL` | `http://localhost:4000`, or your computer's network address when testing on a phone |

   Never commit `.env` files. The Android emulator cannot see `localhost`, so the app swaps in `10.0.2.2` for you.

4. Start the API and the app together:

   ```bash
   npm run dev
   ```

   The API runs on port 4000. The app opens in the browser. For a phone or emulator, run `npm run android` or `npm run ios` in `frontend`.

## Commands

Run these from the root.

| Command | Does |
| --- | --- |
| `npm run dev` | Starts the API and the web app |
| `npm run check` | Types, lint and tests. Run before every commit |
| `npm run build:backend` | Builds the API |

## What it does

- **Home** shows the active circle's photos. Tap to open, double tap to heart.
- **Today's idea** suggests something to photograph. It is the same for everyone and can be ignored.
- **Throwback** on Home brings back photos from this day a week, month or year ago.
- **Calendar** shows the circle's photos day by day.
- **Monthly recap** plays a month's totals and its 12 most hearted photos.
- **Who took this?** is a guessing game with recent photos. Scores are not saved.
- **Daily reminder** is off until someone turns it on in settings. Phones only.
- **Circle** holds the invite code, all photos, members, and switching, joining or leaving.
- **Add photo** shares one photo a day. A second one the same day replaces the first.
- **Memories** shows your own photos by month, with search.
- **Profile** has your name, picture, theme and sign out.

People who are not signed in can keep photos on their device. Those are never uploaded.

### Home screen widgets (Android)

- **Memora today**: the latest photo, who has added one today, and the cat.
- **Memora cat**: asleep once your photo for the day is in.

They need a new app build, because widgets do not work in Expo Go. They are listed in `frontend/app.json` and drawn in `frontend/components/widgets`.

## Structure

```
backend/src/
  routes → controllers → services → repositories
  middleware/         sign-in check and error handler
  validators/         request checks (tests are in backend/tests)
frontend/
  app/                screens, one file per address
  components/ui/      shared controls: Screen, Button, TextField, List, TabBar
  components/memory/  photos: Photo, PhotoGrid, FeedPost, HeartButton
  constants/theme.ts  every color, size, text style and spring
  contexts/           the circles you belong to and the active one
  hooks/              session, profile, feed, your own photos
  lib/                API calls, uploads, device storage, dates, dialogs
database/migrations/  SQL, applied by hand
docs/                 product spec and longer notes
```

To change the look, edit `constants/theme.ts`. Screens hold no colors of their own. For movement, use `Touchable` for anything pressed and `SlidingPill` to mark a choice. Animations stop when the device asks for reduced motion.

## API

Every route needs `Authorization: Bearer <access_token>`, except `/api/health` and `/api/ready`.

| Method | Path | Does |
| --- | --- | --- |
| `GET` `POST` | `/api/classes` | List your circles, create one |
| `POST` | `/api/classes/join` | Join with an invite code |
| `GET` | `/api/classes/:id` | Circle details |
| `GET` | `/api/classes/:id/members` | Members |
| `GET` | `/api/classes/:id/feed` | The latest 50 photos, with links that last one hour. Add `from` and `to` (ISO times) for a period, or `mine=1` for your own. Both return up to 1,000 |
| `GET` | `/api/prompts/today` | Today's idea |
| `DELETE` | `/api/classes/:id/leave` | Leave. Owners cannot |
| `POST` | `/api/posts/upload` | Upload a photo |
| `POST` | `/api/posts` | Create a post |
| `PATCH` `DELETE` | `/api/posts/:id` | Edit the caption or delete. Author only |
| `POST` | `/api/posts/:id/reactions` | Add a reaction, or remove it if it is already there |
| `GET` `POST` | `/api/posts/:id/comments` | Read or add comments |
| `PATCH` `DELETE` | `/api/posts/:id/comments/:commentId` | Edit or delete your own comment |

The code calls a circle a "class" in the database and API. `/api/circles` is a separate, older feature for groups inside a class, and the app does not use it.

## Privacy

- The photo bucket is private. Photos open only through links that expire.
- Row level security covers every table once migration 009 has run.
- The backend uses the service-role key, which skips those rules, so each service checks membership itself.
