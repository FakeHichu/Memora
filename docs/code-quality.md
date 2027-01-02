# Code quality

> Written before the January 2027 rebuild. Backend parts mostly still apply, but the frontend files named here are gone. The [README](../README.md) describes the current app.

## Code Quality Analysis and Improvement Recommendations

This section provides a comprehensive code quality assessment for the Memora project and recommendations for improvement.

---

### Overall Code Grade: D+

**Per audit**: "Solid database schema but incomplete frontend-backend integration, critical gaps in data persistence and integration"

---

### 1. Strengths

```mermaid
flowchart TD
    A[Code Strengths] --> B[Database Schema]
    A --> C[Clean Architecture (service layer)]
    A --> D[Type Safety (TypeScript)]
    A --> E[Validation (Zod schemas)]
    A --> F[Error Handling (consistent)]
    
    B --> B1["Well-structured Supabase schema"]
    B --> B2["Proper table relationships"]
    B --> B3["RLS policies defined"]
    
    C --> C1["Service layer separates concerns"]
    C --> C2["Repositories abstract DB operations"]
    C --> C3["Controllers thin (HTTP only)"]
    
    D --> D1["30+ type interfaces in types/index.ts"]
    D --> D2["AuthenticatedRequest type for middleware"]
    D --> D3["Entity types for all domains"]
    
    E --> E1["Zod validation on all POST/PUT bodies"]
    E --> E2["Structured error messages"]
    E --> E3["Transform joins (join code uppercasing)"]
    
    F --> F1["Global errorHandler middleware"]
    F --> F2["Consistent {ok: false, message} format"]
    F --> F3["Specific error codes (401, 403, 404, 409)"]
```

**What Works Well**:
1. **Database schema**: 12 well-defined tables with proper relationships, types, and RLS policies
2. **Clean architecture**: Service → Repository pattern properly implemented
3. **Type safety**: TypeScript throughout backend with 30+ shared types
4. **Input validation**: Zod schemas on all API endpoints
5. **Error handling**: Consistent JSON format across all responses
6. **Authentication middleware**: Bearer token verification with specific error messages
7. **Class membership enforcement**: Every operation checks `isMember()` before proceeding

---

### 2. Weaknesses and Gaps

```mermaid
flowchart TD
    A[Code Weaknesses] --> B[Timezone issues]
    A --> C[Integration gaps]
    A --> D[Security concerns]
    A --> E[Performance issues]
    A --> F[Missing features]
    
    B --> B1["new Date().toISOString().slice(0, 10) everywhere"]
    B --> B2["Timezone-dependent 'today' date"]
    B --> B3["User in UTC+14 vs UTC-12 different 'today'"]
    
    C --> C1["Auth flows partially unconnected to daily posting"]
    C --> C2["Frontend-backend type mismatch"]
    C --> C3["No automated test suite (0% coverage)"]
    
    D --> D1["Service role key checks in repo bypass RLS"]
    D --> D2["Application-layer must compensate"]
    D --> D3["Risk of inconsistent security"]
    
    E --> E1["AsyncStorage loads ALL posts (no pagination)"]
    E --> E2["O(n) hasPostedToday() iteration"]
    E --> E3["computeCurrentStreak() O(365) constant"]
    E --> E4["No image caching"]
    
    F --> F1["Reactions/comments implemented backend but not fully frontend"]
    F --> F2["No E2E test coverage"]
    F --> F3["Partial feature integration"]
```

**Critical Weaknesses**:

1. **Timezone-dependent date calculation** (B1, B2, B3):
   - `new Date().toISOString().slice(0, 10)` used in:
     - `backend/src/services/post.service.ts` (createDailyPost, getTodayFeed)
     - `backend/src/services/prompt.service.ts` (getTodayPrompt)
     - `frontend/app/(tabs)/home.tsx` (hasPostedToday, getTodayPost)
     - `frontend/app/(tabs)/create.tsx` (daily posting)
   - **Impact**: User in UTC+14 sees different "today" than UTC-12
   - **Fix**: Normalize to UTC or use server-side date

2. **Auth-backend disconnection** (C1):
   - Login/register flows exist but "partially unconnected to daily posting functionality"
   - `requireAuth` middleware works, but user context may not flow correctly
   - No E2E test confirming auth → post flow

3. **No test suite** (C2, C3):
   - 0% test coverage
   - No Jest/Vitest configuration
   - No integration or E2E tests
   - Manual testing only

4. **Service role bypassing RLS** (D1, D2, D3):
   - Repositories use `supabaseAdmin` (service role key)
   - Bypasses Row Level Security entirely
   - Application-layer `isMember()` checks must compensate
   - Risk if checks are incomplete or omitted

5. **Performance issues** (E1-E4):
   - `getLocalPhotoPosts()` loads ALL posts from AsyncStorage (no pagination)
   - `hasPostedToday()` iterates all posts O(n)
   - `computeCurrentStreak()` iterates 365 days O(365) constant
   - No image caching - images re-fetched each visit
   - Frontend feed loads all data without pagination

6. **Incomplete frontend-backend integration** (F1):
   - Reactions implemented backend but "not fully connected to frontend"
   - Comments implemented but local-only likes in today.tsx
   - Storage signed URLs work but may have RLS `foldername()` bugs
   - Mock data (previewPosts, previewStories) clearly marked as SAMPLE

7. **Storage RLS bugs** (partial D1):
   - `storage.foldername(name)` indexing may have bugs
   - Path matching not reliable in all cases
   - Signed URL generation may fail silently

---

### 3. Specific Recommendations

#### 3.1 Critical Fixes (Priority: High)

**1. Fix Timezone Handling** (`HIGH`)

**Locations affected**:
- `backend/src/services/post.service.ts` lines calculating `todayDate`
- `backend/src/services/prompt.service.ts` line calculating `todayDate`
- `frontend/app/(tabs)/home.tsx` `hasPostedToday()` and `getTodayPost()`
- `frontend/app/(tabs)/create.tsx` date comparisons

**Current code pattern**:
```typescript
const todayDate = new Date().toISOString().slice(0, 10).split('T')[0];
```

**Recommended fix**: Use server-side date normalization
```typescript
// Option A: Use UTC to normalize
const todayDate = new Date().toISOString().slice(0, 10).split('T')[0]; // keeps client behavior
// Option B: Normalize to UTC midnight
const today = new Date();
today.setUTCHours(0, 0, 0, 0);
const todayDate = today.toISOString().split('T')[0];
// Option C: Use Supabase timezone-aware storage
// Store dates as UTC and compare in UTC
```

**Rationale**: Current approach gives different "today" depending on user's timezone.
User in UTC+14 can post at a different "calendar day" than UTC-12, violating the "one photo per day" fairness.

---

**2. Add Automated Test Suite** (`HIGH`)

**Immediate actions**:
```json
// package.json add:
{
  "scripts": {
    "test": "vitest run",
    "test:coverage": "vitest run --coverage"
  }
}
```

**Test files to create**:
```
tests/
  ├── auth/
  │   ├── login.test.ts
  │   └── register.test.ts
  ├── services/
  │   ├── post.service.test.ts
  │   └── class.service.test.ts
  └── repositories/
      ├── post.repository.test.ts
      └── class.repository.test.ts
```

**Minimum test coverage**:
- Auth middleware requireAuth
- Daily post enforcement (409 conflict)
- Class membership checks
- Repository CRUD operations
- Service business rules

**Rationale**: 0% test coverage is critical gap. Easy wins for improving code quality grade.

---

**3. Fix Service Role RLS Consistency** (`HIGH`)

**Issue**: Repositories use `supabaseAdmin` which bypasses RLS

**Current pattern** in `class.repository.ts`:
```typescript
const supabaseAdmin = createClient(url, serviceRoleKey, { bypassAuth: true });
```

**Recommendation**: 
- Either duplicate membership checks in repository layer (defeats RLS purpose)
- Or use regular `supabase` client and rely on RLS (may break some operations)
- Or add explicit comment documenting why service role bypass is safe

**Add documentation** in each repository file explaining the RLS bypass and how application-layer checks compensate.

---

**4. Fix AsyncStorage Performance** (`MEDIUM`)

**Issue**: `getLocalPhotoPosts()` loads ALL posts

**Locations**: `frontend/lib/photo-draft.ts`

**Current**: 
```typescript
// Loads all posts from AsyncStorage with no pagination
const posts = await MultiAsyncStorage.getItemAsync('memora.posts.v1');
```

**Recommendations**:
```typescript
// Add pagination limit
const LIMIT = 50;
const posts = await MultiAsyncStorage.getItemAsync('memora.posts.v1');
const limitedPosts = posts.slice(0, LIMIT);

// Or implement cursor-based pagination
// Or use MMKV instead of AsyncStorage for better performance
```

**Also**:
- `hasPostedToday()` iterates all posts O(n) - consider indexing or caching
- `computeCurrentStreak()` iterates 365 days - optimize with date math

**Alternative**: Switch to MMKV (React Native key-value store) for faster reads

---

**5. Fix Storage RLS foldername() Bug** (`MEDIUM`)

**Issue**: `storage.foldername(name)` indexing may not match correctly

**Locations**: `backend/src/storage/storage.service.js` (if exists) or wherever storage operations occur

**Current**: Using Supabase storage with private bucket and signed URLs

**Recommendations**:
1. Test `storage.foldername('memora-photos')` path matching thoroughly
2. Add fallback logic if foldername matching fails
3. Consider using explicit path prefixes instead of `foldername()` indexing
4. Add unit tests for signed URL generation

**Alternative approach**: Store path as full string and match with `eq()` instead of `foldername()`

---

**6. Complete Frontend-Backend Integration** (`MEDIUM`)

**Issue**: Reactions and comments implemented backend but not fully connected frontend

**Locations**:
- `backend/src/services/post.service.ts` has reaction/comment logic
- `frontend/app/(tabs)/today.tsx` likes are local only
- `frontend/app/(tabs)/home.tsx` handleReact() calls backend but may fail silently

**Recommendations**:
1. Ensure reaction toggles work end-to-end (backend + frontend)
2. Ensure comments create/persist to backend
3. Remove or properly mark mock data (previewPosts, previewStories)
4. Add loading states for reaction/comment operations
5. Show user reaction state consistently across screens

---

**7. Add Rate Limiting** (`LOW`)

**Current**: No rate limiting at Express app level

**Recommendation**: Add `express-rate-limit` or `rate-limit-middleware`

```typescript
const rateLimit = require('express-rate-limit');
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per window
}));
```

**Rationale**: Prevent API abuse, protect against brute force attacks

---

**8. Add Environment Validation** (`LOW`)

**Current**: No validation that required env vars exist at startup

**Recommendation**: Add validation in `index.ts` or `env.ts`

```typescript
const requiredEnv = ['EXPO_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'];
const missing = requiredEnv.filter(k => !process.env[k]);
if (missing.length) {
  console.error(`Missing required env vars: ${missing.join(', ')}`);
  process.exit(1);
}
```

**Rationale**: Fail fast instead of mysterious runtime errors later

---

### 4. Code Quality Metrics

| Metric | Current | Target | Grade Impact |
|--------|---------|--------|--------------|
| Test coverage | 0% | ≥80% | Critical |
| Type coverage | ~80% | 100% | Moderate |
| Lint issues | Unknown | 0 | Moderate |
| Documentation files | 14/14 | 14/14 | Complete |
| TypeScript errors | Unknown | 0 | Moderate |
| DB schema consistency | Good | Maintain | Minor |
| Auth integration | Partial | Complete | Critical |
| Performance (AsyncStorage) | Poor | Improved | Moderate |
| CORS/configuration | Good | Maintain | Minor |

**Overall Assessment**: D+ → B- with critical fixes (tests, timezone, auth integration)

---

### 5. Migration Plan

```mermaid
gantt
    title Memora Code Quality Improvement Plan
    dateFormat  :YYYY-MM-DD
    axisFormat  :%b %d
    
    phase1 :2026-01-01
    T1: Fix timezone date calculation         :a1, 2026-01-01, 2026-01-07
    T2: Add Vitest test suite                :a2, 2026-01-01, 2026-01-14
    T3: Fix service role RLS documentation   :a3, 2026-01-01, 2026-01-07
    T4: Fix AsyncStorage performance         :a4, 2026-01-08, 2026-01-14
    
    phase2 :2026-01-15
    T5: Complete frontend-backend integration: :b1, 2026-01-15, 2026-01-21
    T6: Add rate limiting                    :b2, 2026-01-15, 2026-01-21
    T7: Add env validation                   :b3, 2026-01-15, 2026-01-21
    
    phase3 :2026-01-22
    T8: Fix storage RLS foldername bugs      :c1, 2026-01-22, 2026-01-28
    T9: Add E2E test suite                   :c2, 2026-01-22, 2026-01-28
    T10: Project grade review                :c3, 2026-01-28, 2026-02-04
```

---

### 6. Conclusion

The Memora project has a **solid foundation** with:
- Well-designed database schema
- Clean service architecture
- TypeScript type safety
- Consistent error handling
- Proper authentication middleware

But suffers from **critical gaps** that prevent a higher grade:
- **0% test coverage** (most critical)
- **Timezone-dependent date calculation** affecting business rules
- **Partially unconnected auth flows**
- **Performance issues** with local data loading
- **Incomplete feature integration** (reactions/comments)

**Recommended next steps** (in order):
1. Add automated test suite (Vitest/Jest)
2. Fix timezone handling for "today" date
3. Complete auth→post→feed integration
4. Optimize AsyncStorage loading
5. Fix storage RLS issues
6. Add rate limiting and env validation

With these fixes, the project grade could improve from D+ to B- or even A- range.