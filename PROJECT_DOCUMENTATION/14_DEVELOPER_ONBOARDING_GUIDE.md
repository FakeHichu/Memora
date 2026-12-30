# 15_DEVELOPER_ONBOARDING_GUIDE.md

## Developer Onboarding Guide

This section provides a comprehensive onboarding guide for new developers joining the Memora project.

---

### Prerequisites

**Required Software**:
- Node.js (v18 or recommended v20)
- npm or yarn
- Expo CLI: `npm install -g expo-cli`
- Supabase account (free tier sufficient)
- Git

**Optional**:
- PostgreSQL client (DBeaver, Postbird) for database inspection
- ngrok (for local testing with webhooks)
- VS Code with TypeScript and Expo extensions

---

### 1. Repository Setup

```bash
# 1. Clone the repository
git clone <repository-url>
cd Memora

# 2. Install root dependencies
# Frontend
cd frontend
npm install

# Backend
cd ../backend
npm install

# Go back to root
cd ..
```

**Installation Time**: 5-10 minutes depending on connection speed

---

### 2. Environment Configuration

**Critical**: Create `.env` file at project root

```bash
# 1. Copy the example (if exists)
cp .env.example .env  # if .env.example exists

# 2. Or create manually
# .env file at project root level

# Required Supabase credentials
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Optional: customize ports and URLs
PORT=4000
FRONTEND_URL=http://localhost:8081
```

**Where to get Supabase credentials**:
1. Go to [Supabase Dashboard](https://supabase.io/dashboard)
2. Create a new project or select existing
3. Navigate to **Settings → API**
4. Copy:
   - `Project URL` → `EXPO_PUBLIC_SUPABASE_URL`
   - `Project service_role key` → `SUPABASE_SERVICE_ROLE_KEY`

**Important Notes**:
- `EXPO_PUBLIC_` prefix is **required** - it allows Expo to expose the variable to JavaScript
- `SUPABASE_SERVICE_ROLE_KEY` has admin privileges - **keep secret**, don't commit to public repos
- If vars not set, empty strings supplied (app may fail later - see error handling)
- `.env` file should be added to `.gitignore` (contains secrets)

---

### 3. Database Setup

**Option A: Use Supabase Dashboard (easiest)**

1. In Supabase Dashboard, go to **SQL Editor**
2. Run the migration files found in `database/migrations/`:
   - `001_initial_schema.sql`
   - `002_class_creation_rpc.sql`
   - `003_daily_photo_storage_policies.sql`
   - `004_extended_schema.sql`
   - `005_comments_reactions.sql`
3. Go to **Storage** → Create bucket `memora-photos` with **Private** access
4. Go to **Authentication** → Enable Email password provider
5. Go to **Policies** → Set up RLS policies (or let migrations handle it)

**Option B: Run via Supabase CLI**

```bash
supabase login
supabase init    # if not already initialized
supabase migration up   # run all migrations
```

**Database Tables Created**:
- `profiles` (via Supabase Auth)
- `classes`
- `class_members`
- `groups`
- `group_members`
- `daily_posts`
- `reactions` (post reactions)
- `comments`
- `reactions` (comment reactions)
- `daily_prompts`
- `group_invitations`

---

### 4. Backend Development

```bash
# 1. Start the backend server
cd backend
npm run dev   # uses nodemon for hot reload
# Or: npm start   # direct start
```

**Backend Server**:
- Runs on `http://localhost:4000` (default, configurable via PORT env)
- Health check: `GET http://localhost:4000/api/health`
- Readiness check: `GET http://localhost:4000/api/ready`
- API base: `http://localhost:4000/api`

**Backend Architecture**:
```
src/
  index.ts          → Entry point, app config
  config/env.ts     → Environment variables
  middleware/       → Auth + error handlers
  routes/           → Route composition (class, post, prompt)
  controllers/      → HTTP handlers (POST/GET logic)
  services/         → Business logic (daily post, class mgmt)
  repositories/     → Database operations (Supabase queries)
  types/            → TypeScript interfaces (shared)
  validators/       → Zod validation schemas
  lib/supabase.ts   → Supabase client config
```

**Common Development Tasks**:

- **Add new API endpoint**: 
  1. Add route in `routes/*.ts`
  2. Add controller method in `controllers/*.ts`
  3. Add service method in `services/*.ts`
  4. Add repository method in `repositories/*.ts`
  5. Add validator in `validators/*.ts` (if accepting body)
  6. Add type in `types/index.ts` (if needed)

- **Fix bug**: 
  1. Reproduce issue locally
  2. Trace through the critical paths documented in `04_FUNCTION_DOCUMENTATION.md`
  3. Fix at appropriate layer (repo → service → controller → middleware)
  4. Test manually or add test

- **Add new feature**: 
  1. Follow the existing architecture pattern
  2. Update database schema if needed (new migration)
  3. Add repository method
  4. Add service method with business rules
  5. Add controller endpoints
  6. Update frontend screens as needed

---

### 5. Frontend Development

```bash
# 1. Start the Expo frontend
cd frontend
npm start   # or: expo start
```

**Frontend Server**:
- Runs at `http://localhost:19002` (Expo default)
- Expo Go app on phone, or emulator/simulator
- Hot reloading enabled

**Frontend Architecture**:
```
src/
  app/              → Expo Router navigation
    (auth)/          → Login, register screens
    (tabs)/          → Main app (home, today, create, class)
    (onboarding)/    → Welcome, create-class, join-class
  hooks/            → Custom React hooks (useAuth, useClass)
  lib/              → Utility libraries (photo-draft, social-preview)
  components/       → UI components (via shadcn/ui)
  constants/        → Static data (prompts, themes)
  providers/        → Context providers (ThemeProvider)
  constants/prompts.ts → FALLBACK_PROMPTS array
```

**Common Development Tasks**:

- **Navigate between screens**: 
  - `expo-router`: Auto-handled via file system
  - `router.push('/route')` for programmatic navigation
  - Deep linking supported

- **Add new screen**:
  1. Create file in `app/` folder
  2. Expo Router auto-detects via file convention
  3. Add to navigation if needed
  4. Connect to auth state via `useAuth`

- **Handle state**:
  - `useAuth` hook: Auth state (session, user, login/logout)
  - `useClass` hook: Class management (classes, active class, join/leave)
  - AsyncStorage: Local data persistence (`memora.posts.v1`)
  - AsyncStorage: Settings (`memora-settings.v1`)

- **Camera/Gallery**:
  - Permissions requested in `handleTakePhoto()` / `handleChooseFromLibrary()`
  - Expo Image Picker for media selection
  - Photos stored locally via `publishLocalPhoto()` then uploaded to backend

---

### 6. Critical Development Warnings

```mermaid
flowchart TD
    A[New Developer] --> B{[WARNING] Read these first}
    
    B --> C[Timezone issue: "today" date varies]
    B --> D[Auth partially unconnected]
    B --> E[No test suite exists]
    B --> F[Storage RLS foldername() may bug]
    B --> G[AsyncStorage loads all data]
    
    C --> C1["new Date().toISOString().slice(0, 10) everywhere"]
    C --> C2["User in UTC+14 ≠ today of user in UTC-12"]
    C --> C3["Fix: normalize to UTC or server-side date"]
    
    D --> D1["Login/register work but may not flow to posting"]
    D --> D2["requireAuth middleware works, but verify userId flows"]
    D --> D3["Test: login → create post → view feed"]
    
    E --> E1["All manual testing, no automated tests"]
    E --> E2["Add tests before modifying critical business logic"]
    E --> E3["Start with auth → post → feed tests"]
    
    F --> F1["storage.foldername(name) indexing may fail"]
    F --> F2["Signed URLs may fall back to raw paths"]
    F --> F3["Test photo upload and feed rendering"]
    
    G --> G1["getLocalPhotoPosts() loads ALL posts O(n)"]
    G --> G2["hasPostedToday() iterates all posts"]
    G --> G3["computeCurrentStreak() iterates 365 days"]
    G --> G4["Consider MMKV for better performance"]
```

---

### 7. Development Workflow

```mermaid
flowchart TD
    A[Start development session] --> B[Set up .env file]
    B --> C[npm install (frontend + backend)]
    C --> D[Backend: npm run dev]
    D --> E[Frontend: npm start / expo start]
    E --> F[Test: login, create post, view feed]
    F --> G[Make code changes]
    G --> H[Hot reload reflects changes]
    H --> F[Continue testing]
    
    style F fill:#e1f5fe
```

**Typical Day**:

1. **Morning**: Pull latest changes, ensure `.env` is set
2. **Backend**: `npm run dev` starts Express with nodemon
3. **Frontend**: `expo start` starts Metro server with Expo Go
4. **Test**: Manual flow through critical paths
   - Login → Create class → Join class → Daily post → View feed → React
5. **Fix issues**: Trace through documented workflows
6. **End day**: Commit changes, note any bugs found

---

### 8. Key Files to Modify

**When adding features, modify these file types**:

| Feature | Files to Modify (in order) |
|---------|--------------------------|
| **Daily post** | `validators/post.validator.ts` → `services/post.service.ts` → `repositories/post.repository.ts` → `controllers/post.controller.ts` → `routes/post.routes.ts` → `frontend/app/(tabs)/create.tsx` |
| **New class** | `validators/class.validator.ts` → `services/class.service.ts` → `repositories/class.repository.ts` → `controllers/class.controller.ts` → `routes/class.routes.ts` → `frontend/app/(tabs)/class.tsx` |
| **New prompt** | `services/prompt.service.ts` → `repositories/prompt.repository.ts` → `controllers/prompt.controller.ts` → `routes/prompt.routes.ts` |
| **Reaction feature** | `validators/reaction.validator.ts` → `services/post.service.ts` → `repositories/post.repository.ts` → `controllers/post.controller.ts` → `routes/post.routes.ts` → `frontend/app/(tabs)/home.tsx` (handleReact) |
| **Auth flow** | `frontend/hooks/useAuth.ts` → `frontend/app/(auth)/login.tsx` → `frontend/app/(auth)/register.tsx` → `backend/src/middleware/auth.middleware.ts` → `backend/src/lib/supabase.ts` |

---

### 9. Quick Test Checklist

**Verify these after setup**:

- [ ] `npm install` completed for both frontend and backend
- [ ] `.env` file created with Supabase credentials
- [ ] `npm run dev` (backend) starts without errors
- [ ] `expo start` (frontend) opens in browser/expo go
- [ ] Login works with valid credentials
- [ ] Register works with valid name/email/password
- [ ] Can create a new class
- [ ] Can join a class with join code
- [ ] Can post a daily photo (no "already posted" error on first post)
- [ ] Today feed loads with class posts
- [ ] Reactions work on posts
- [ ] Comments can be created on posts

**If any fail**: 
1. Check `.env` credentials are correct
2. Check backend console for errors
3. Check frontend console for warnings
4. Refer to `04_FUNCTION_DOCUMENTATION.md` execution flows
5. Check `12_CODE_QUALITY_AND_RECOMMENDATIONS.md` for known issues

---

### 10. Useful Commands

```bash
# Backend
cd backend
npm run dev     # Start with nodemon (development)
npm start       # Start production
npm run build   # No-op echo (TypeScript compiled on start)

# Frontend
cd frontend
npm start       # Start Expo dev server
npm run android # Start Android emulator (if available)
npm run ios     # Start iOS simulator (macOS only)
npm run web     # Start web version

# Both
# Check Supabase dashboard for:
# - Authentication logs
# - Database query performance
# - Storage bucket usage

# Expo
# Shake phone orCmd+M → Dev Settings → Enable "Hot Reloading"
# Cmd+M → "Reload" to reload app
# Cmd+M → "Dev Menu" → "Clear Metro Cache" if stuck
```

---

### 11. Project Structure Summary

```
Memora/
├── PROJECT_DOCUMENTATION/    ← This docs folder (15 files)
├── backend/
│   ├── src/
│   │   ├── index.ts          ← Entry point
│   │   ├── config/env.ts     ← Env config
│   │   ├── middleware/       ← Auth + error handlers
│   │   ├── routes/           ← API routes
│   │   ├── controllers/      ← HTTP handlers
│   │   ├── services/         ← Business logic
│   │   ├── repositories/     ← DB operations
│   │   ├── types/            ← TypeScript types
│   │   ├── validators/       ← Zod schemas
│   │   └── lib/supabase.ts   ← Supabase client
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/              ← Expo Router navigation
│   │   ├── hooks/            ← Custom hooks
│   │   ├── lib/              ← Utilities
│   │   ├── components/       ← UI
│   │   ├── constants/        ← Static data
│   │   └── providers/        ← Context
│   └── package.json
├── database/
│   └── migrations/           ← Supabase SQL migrations
└── .env                      ← (create) Environment variables
```

---

### 12. Getting Help

**When stuck, check these resources**:

1. **This documentation**: All 15 files in `PROJECT_DOCUMENTATION/`
2. **Code comments**: Most critical functions have inline documentation
3. **Execution flows**: `04_FUNCTION_DOCUMENTATION.md` has detailed step-by-step
4. **Architecture**: `02_SYSTEM_ARCHITECTURE.md` and `13_COMPLETE_PROJECT_WORKFLOW.md`
5. **Known issues**: `12_CODE_QUALITY_AND_RECOMMENDATIONS.md` lists all documented gaps

**Questions to ask when modifying**:

1. Which critical path does this affect? (daily post, feed, auth, class, etc.)
2. Does this change break the daily limit enforcement?
3. Does this change require RLS policy updates?
4. Are there timezone implications?
5. Is the auth userId flowing correctly through the chain?
6. Does the frontend need updates to match backend changes?
7. Should a new test be added?

**Quick answers**:
- Daily limit: Check `PostService.createDailyPost()` → `findUserPostForDate()`
- RLS: Repositories use `supabaseAdmin`, application-layer `isMember()` compensates
- Timezone: `new Date().toISOString().slice(0, 10)` used everywhere → consider fixing
- Auth: `requireAuth` middleware attaches `req.userId`, verify it reaches the service layer
- Frontend: Follow the patterns in existing screens (create.tsx, home.tsx, etc.)

---