# 12_TESTING_AND_DEPLOYMENT.md

## Testing and Deployment Configuration

This section documents the testing setup, deployment configuration, and CI/CD patterns for the Memora project.

---

### Testing Status

```mermaid
flowchart TD
    A[Testing Setup] --> B{Test Suite Exists?}
    B -- No --> C[No automated test suite]
    B -- Yes --> D[Test runner and configs]
    
    C --> E[Critical Gap: No test coverage]
    C --> F[Manual testing only]
    
    D --> G[Unit tests?]
    D --> H[Integration tests?]
    D --> I[E2E tests?]
    
    style E fill:#ffebee,stroke:#b71c1c,stroke-width:2px
    style F fill:#ffebee,stroke:#b71c1c,stroke-width:2px
```

**Grade**: D+ (per audit) - "No automated test suite exists"

---

### 1. Test Coverage Status

| Test Type | Status | Location | Notes |
|-----------|--------|----------|-------|
| Unit tests | ❌ None | N/A | No test files found in project |
| Integration tests | ❌ None | N/A | No test infrastructure |
| E2E tests | ❌ None | N/A | No Cypress/Detox configuration |
| Model tests | ❌ None | N/A | Database operations untested |
| Service tests | ❌ None | N/A | Business logic untested |
| Controller tests | ❌ None | N/A | HTTP handler untested |

**Overall**: 0% test coverage across codebase

---

### 2. Package.json Scripts

```json
{
  "scripts": {
    "start": "node backend/src/index.ts",
    "dev": "nodemon backend/src/index.ts",
    "build": "echo 'No build step - TypeScript compiled on start'",
    "expo": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "web": "expo start --web"
  }
}
```

**Available Scripts Analysis**:
- `start`: Runs backend directly (requires TypeScript execution or pre-compilation)
- `dev`: Uses nodemon for hot reload during development
- `build`: No-op echo statement - no actual TypeScript compilation configured
- `expo`: Expo CLI for frontend development
- Platform-specific: android, ios, web

**Critical Issue**: No `test` script configured. No test runner (Jest, Vitest, etc.) installed or configured.

---

### 3. Dependencies Related to Testing

```mermaid
graph TD
    A[Package Dependencies] --> B[Testing-related]
    A --> C[Production-related]
    
    B --> D[jest or vitest?]
    B --> E[supertest for API tests?]
    B --> F[detox or cypress for E2E?]
    B --> G[msw for mocking?]
    
    C --> H[supabase js client]
    C --> I[express web framework]
    C --> J[zod validation]
    C --> K[expo router navigation]
    
    D --> I[Not found in dependencies]
    E --> I[Not found in dependencies]
    F --> I[Not found in dependencies]
    G --> I[Not found in dependencies]
    
    style I fill:#e3f2fd
```

**Testing Packages**: None installed or configured in the project.

**Production Packages**: 
- `express` - web framework
- `@supabase/supabase-js` - database/auth
- `zod` - validation
- `expo-router` - navigation
- And other Expo/backend dependencies

---

### 4. Deployment Configuration

#### 4.1 Backend Deployment

**Startup Command**:
```
node backend/src/index.ts
```
or
```
nodemon backend/src/index.ts (development)
```

**Port**: `env.port` (default 4000, configurable via `.env` PORT variable)

**Environment Variables Required** (from `.env`):
```
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
PORT=4000 (optional, default)
FRONTEND_URL=http://localhost:8081 (optional, default)
```

**Process Model**:
- Single Express process
- No PM2 configuration found
- No systemd service file
- No Docker configuration found
- No process manager configuration

**Scalability Limitations**:
- Single process only
- No clustering
- No load balancing
- Memory leaks possible (AsyncStorage not cleared on shutdown)

#### 4.2 Frontend Deployment

**Command**: `expo start` or `expo run:android` / `expo run:ios`

**Configuration**:
- `app.json` / `app.config.ts` exists (implied by expo start working)
- Scheme, name, and icon configured there
- Supabase config via `EXPO_PUBLIC_SUPABASE_URL` env var
- API base URL constructed from expoConfig in create.tsx

**Build Targets**:
- iOS: `expo run:ios`
- Android: `expo run:android`
- Web: `expo start --web`

#### 4.3 Environment Configuration

```env
# .env file at project root
EXPO_PUBLIC_SUPABASE_URL=https://xyz.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
PORT=4000
FRONTEND_URL=http://localhost:8081
```

**Critical Notes**:
- `EXPO_PUBLIC_` prefix required for frontend access to env vars
- `SUPABASE_SERVICE_ROLE_KEY` has admin privileges - must be kept secret
- Empty strings supplied if vars not set (could cause later failures)
- No `.env.example` found to document required variables

---

### 5. Development Workflow

```mermaid
flowchart TD
    A[Developer clones repo] --> B[Set up .env file]
    B --> C[Run: npm run dev (backend)]
    C --> D[Run: expo start (frontend)]
    D --> E[Development: test manually]
    E --> F[Deploy: expo run:android/ios or node start]
```

**Onboarding Steps** (implied, not documented):
1. Clone repository
2. Copy `.env.example` → `.env` (if exists)
3. Set Supabase credentials
4. Run `npm install` for both frontend and backend
5. Run `expo start` to development server
6. Test manually (no automated tests)

**No Formal Onboarding Guide**: (will be created in file 14)

---

### 6. Deployment Checklist (Implicit)

Based on code review, a proper deployment should verify:

- [ ] `.env` file present with all required variables
- [ ] `EXPO_PUBLIC_SUPABASE_URL` set correctly
- [ ] `SUPABASE_SERVICE_ROLE_KEY` set correctly (keep secret!)
- [ ] Frontend URL matches deployed frontend location
- [ ] Backend port not conflicting with other services
- [ ] Supabase database migrations run (if using supabase CLI)
- [ ] Storage bucket `memora-photos` created in Supabase dashboard
- [ ] RLS policies enabled on all tables
- [ ] CORS configured with deployed frontend URL
- [ ] No TypeScript compilation errors (`npm run build` or `tsc`)
- [ ] Expo Go/dev client configured for frontend

---

### 7. Known Issues Affecting Deployment

1. **No test suite**: Cannot verify deployment correctness
2. **Build step missing**: `npm run build` is a no-op echo
   - TypeScript compiled on startup via `node` with TS support
   - Or `nodemon` with ts-node
3. **Service role key in repo**: `SUPABASE_SERVICE_ROLE_KEY` checked into code
   - **Security risk**: Should be kept in environment, not source control
4. **No process manager**: No PM2, systemd, or Docker config
   - Backend runs as single node process
   - Will not survive crashes without restart
5. **No environment validation**: No check that required env vars exist at startup
   - Empty strings supplied if missing (leads to runtime errors later)
6. **CORS origin hardcoded pattern**: `env.frontendUrl` used but must be updated for production
7. **Storage bucket must be created manually**: No migration creates Supabase storage bucket
8. **Database migrations**: 5 migrations exist but may need to be run via `supabase migration apply`

---

### 8. Recommendations

**Immediate (Critical)**:
1. Add Jest or Vitest test configuration
2. Write unit tests for:
   - Auth middleware (requireAuth)
   - Service layer (daily post enforcement)
   - Repository queries
3. Add `test` script to package.json
4. Add `.env.example` without actual secrets

**Short-term**:
1. Add PM2 or Docker configuration for backend process management
2. Add environment variable validation at startup
3. Remove `SUPABASE_SERVICE_ROLE_KEY` from version control (add to .gitignore)
4. Add proper `npm run build` step (TypeScript compilation)

**Long-term**:
1. Add E2E tests with Detox or Cypress for critical flows (auth → post → feed)
2. Add CI/CD pipeline (GitHub Actions, GitLab CI)
3. Add monitoring and error tracking (Sentry, etc.)
4. Implement proper process management (PM2 with restart policy)
5. Add rate limiting at Express app level
6. Fix timezone handling for "today" date calculation
7. Fix storage RLS `foldername()` bugs

**Project Grade Impact**: 
- Current grade: D+
- With testing added: Could improve to B-
- With full CI/CD and type safety: A range