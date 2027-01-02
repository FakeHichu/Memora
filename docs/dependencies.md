# Dependencies

> Written before the January 2027 rebuild. Backend parts mostly still apply, but the frontend files named here are gone. The [README](../README.md) describes the current app.

## File and Function Dependency Maps

This section documents the dependency relationships between files and functions across the Memora project.

---

### Overall Dependency Structure

```mermaid
graph TD
    subgraph Backend Layering
        A[backend/src/index.ts] --> B[backend/src/config/env.ts]
        A --> C[backend/src/lib/supabase.ts]
        A --> D[backend/src/middleware/error.middleware.ts]
        A --> E[backend/src/middleware/auth.middleware.ts]
        
        B --> C
        B --> F[backend/src/types/index.ts]
        
        C --> G[backend/src/repositories/post.repository.ts]
        C --> H[backend/src/repositories/class.repository.ts]
        C --> I[backend/src/repositories/prompt.repository.ts]
        
        D --> A
        E --> A
        
        G --> J[backend/src/services/post.service.ts]
        H --> K[backend/src/services/class.service.ts]
        I --> L[backend/src/services/prompt.service.ts]
        
        J --> M[backend/src/repositories/post.repository.ts]
        J --> N[backend/src/repositories/class.repository.ts]
        J --> O[backend/src/storage/storage.service.js]
        
        K --> H
        K --> G
        
        M --> backend/src/repositories/post.repository.ts
        N --> backend/src/repositories/class.repository.ts
        
        style A fill:#e1f5fe,stroke:#01579b
        style B fill:#fff3e0,rgba:#e65100
    end
    
    subgraph Frontend Layering
        P[frontend/app/(auth)/login.tsx] --> Q[frontend/hooks/useAuth.ts]
        P --> R[frontend/lib/supabase/client.ts]
        
        S[frontend/app/(auth)/register.tsx] --> Q
        S --> R
        
        T[frontend/app/(tabs)/home.tsx] --> Q
        T --> U[frontend/lib/photo-draft.ts]
        T --> V[frontend/constants/prompts.ts]
        T --> W[frontend/components/ui/]
        
        X[frontend/app/(tabs)/create.tsx] --> Q
        X --> U
        X --> useClass from '@/hooks/useClass'
        X --> Y[frontend/components/ui/]
        
        Z[frontend/app/(tabs)/today.tsx] --> Q
        Z --> U
        Z --> S[frontend/lib/social-preview.ts]
        Z --> W
    end
```

---

### Backend Import Dependency Chain

```mermaid
flowchart LR
    subgraph Level 0: Entry Points
        IE[index.ts] -->|imports| ENV[config/env.ts]
        IE -->|imports| SUPABASE[lib/supabase.ts]
        IE -->|imports| ERROR_MW[middleware/error.middleware.ts]
        IE -->|imports| AUTH_MW[middleware/auth.middleware.ts]
        IE -->|imports| ROUTES[routes/index.js]
    end
    
    subgraph Level 1: Routes
        ROUTES -->|imports| CLASS_ROUTES[routes/class.routes.ts]
        ROUTES -->|imports| POST_ROUTES[routes/post.routes.ts]
        ROUTES -->|imports| PROMPT_ROUTES[routes/prompt.routes.ts]
    end
    
    subgraph Level 2: Controllers
        CLASS_ROUTES -->|uses| CLASS_CTRL[controllers/class.controller.ts]
        POST_ROUTES -->|uses| POST_CTRL[controllers/post.controller.ts]
        PROMPT_ROUTES -->|uses| PROMPT_CTRL[controllers/prompt.controller.ts]
    end
    
    subgraph Level 3: Services
        CLASS_CTRL -->|calls| CLASS_SERV[services/class.service.ts]
        POST_CTRL -->|calls| POST_SERV[services/post.service.ts]
        PROMPT_CTRL -->|calls| PROMPT_SERV[services/prompt.service.ts]
    end
    
    subgraph Level 4: Repositories
        CLASS_SERV -->|uses| CLASS_REPO[repositories/class.repository.ts]
        POST_SERV -->|uses| POST_REPO[repositories/post.repository.ts]
        POST_SERV -->|uses| CLASS_REPO2[repositories/class.repository.ts]
        PROMPT_SERV -->|uses| PROMPT_REPO[repositories/prompt.repository.ts]
    end
    
    subgraph Level 5: Types & Validators
        CLASS_REPO -->|uses| TYPES[types/index.ts]
        CLASS_REPO -->|uses| CLASS_VALID[validators/class.validator.ts]
        POST_REPO -->|uses| TYPES
        POST_REPO -->|uses| VALIDATOR[validators/post.validator.ts]
        POST_REPO -->|uses| REACT_VALID[validators/reaction.validator.ts]
        CLASS_SERV -->|uses| TYPES
        PROMPT_SERV -->|uses| TYPES
        PROMPT_SERV -->|uses| VALIDATOR[validators/post.validator.ts indirectly]
    end
    
    subgraph Level 6: Storage
        POST_SERV -->|uses| STORAGE[storage/service.service.js]
    end
    
    style IE fill:#e1f5fe
    style ENV fill:#fff3e0
    style SUPABASE fill:#e8f5e9
    style ERROR_MW fill:#fff8e1
    style AUTH_MW fill:#fff8e1
    style ROUTES fill:#e8f5e9
    style CLASS_CTRL fill:#e3f2fd
    style POST_CTRL fill:#e3f2fd
    style PROMPT_CTRL fill:#e3f2fd
    style CLASS_SERV fill:#e8f442
    style POST_SERV fill:#e8f442
    style PROMPT_SERV fill:#e8f442
    style CLASS_REPO fill:#f3e5f5
    style POST_REPO fill:#f3e5f5
    style PROMPT_REPO fill:#f3e5f5
    style TYPES fill:#fffde7
    style CLASS_VALID fill:#fffde7
    style VALIDATOR fill:#fffde7
    style REACT_VALID fill:#fffde7
    style STORAGE fill:#e0f7fa
```

---

### Critical Dependency Paths

#### 1. Daily Post Creation Path

```
frontend/app/(tabs)/create.tsx
  → POST /api/daily-posts
    → backend/src/index.ts (app entry)
      → backend/src/middleware/auth.middleware.ts (requireAuth)
        → backend/src/lib/supabase.ts (getSupabaseClient())
          → backend/src/config/env.ts (env vars check)
        → backend/src/controllers/post.controller.ts
          → backend/src/services/post.service.ts
            → backend/src/repositories/post.repository.ts
              → backend/src/lib/supabase.js (client query)
            → backend/src/repositories/class.repository.ts
              → backend/src/types/index.ts (type checks)
            → backend/src/validators/post.validator.ts (input validation)
```

#### 2. Today Feed Path

```
GET /api/today-feed?classId=...
  → backend/src/middleware/auth.middleware.ts
    → backend/src/lib/supabase.ts
      → backend/src/config/env.ts
    → backend/src/services/post.service.ts
      → backend/src/repositories/post.repository.ts (getClassPostsForDate)
      → backend/src/repositories/class.repository.ts (isMember check)
      → backend/src/storage/storage.service.js (signed URL generation)
```

#### 3. Class Join Path

```
POST /api/classes/join
  → backend/src/middleware/auth.middleware.ts
    → backend/src/lib/supabase.ts
      → backend/src/config/env.ts
    → backend/src/services/class.service.ts
      → backend/src/repositories/class.repository.ts
        → findByJoinCode (uppercase+trim from joinClassSchema transform)
      → isMember check
      → addMember (upsert group_members/class_members)
```

#### 4. React Path (Post)

```
POST /api/reactions
  → backend/src/middleware/auth.middleware.ts
    → backend/src/lib/supabase.ts
    → backend/src/services/post.service.ts
      → backend/src/repositories/post.repository.ts (toggleReaction)
        → reactions table INSERT/DELETE
      → ClassRepository.isMember() (membership check)
```

#### 5. Comment Creation Path

```
POST /api/posts/{postId}/comments
  → backend/src/middleware/auth.middleware.ts
    → backend/src/lib/supabase.ts
    → backend/src/services/post.service.ts
      → backend/src/repositories/post.repository.ts (createComment)
        → comments table INSERT
```

#### 6. Frontend Hook Dependencies

```
useAuth.ts (frontend/hooks/)
  → Supabase auth state (signIn, signOut, session)
  → AsyncStorage persistence
  → hasSupabaseConfig() check (from lib/supabase/client)

useClass.ts (frontend/hooks/)
  → backend/src/repositories/class.repository.ts (via API calls)
  → State: classes, activeClass, isLoading, error
  → refreshClasses(), selectClass(), joinClass()

photo-draft.ts (frontend/lib/)
  → publishLocalPhoto() (image resize, compress, AsyncStorage)
  → hasPostedToday() (date comparison)
  → computeCurrentStreak() (365-day iteration)
  → LocalPhotoPost type definitions
```

---

### Cross-Cutting Dependencies

#### Environment Variables (env.ts) Used By:

| Consumer | Vars Read | Purpose |
|----------|-----------|---------|
| `index.ts` | PORT, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, FRONTEND_URL | App config, CORS, server port |
| `auth.middleware.ts` | SUPABASE_URL (via supabase client) | Token verification |
| `class.repository.ts` | SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY | DB operations with service role |
| `post.repository.ts` | SUPABASE_URL (via getSupabaseClient()) | DB operations |
| `prompt.service.ts` | SUPABASE_URL | Prompt queries |
| `supabase.ts` | SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY | Client creation |

#### Type Definitions (types/index.ts) Used By:

| Consumer | Types Defined | Purpose |
|----------|--------------|---------|
| All backend files | 30+ interfaces | Type safety across layers |
| `post.repository.ts` | DailyPostEntity, ReactionEntity | DB query return types |
| `class.repository.ts` | ClassEntity, GroupEntity | Class/model types |
| `post.service.ts` | DailyPostEntity, ReactionEntity | Service return types |
| Controller return types | ApiResponse, PaginatedApiResponse | API response formatting |

---

### Dependency Issues and Gaps

1. **Circular dependency risk**: 
   - `env.ts` is imported by `index.ts` and `class.repository.ts`
   - `class.repository.ts` imports from `env.ts` and `types/index.ts`
   - No circularity currently, but adding new imports could create loops

2. **Supabase client dual usage**:
   - `lib/supabase.ts` creates `supabase` (for frontend/auth operations)
   - Same file exports `getSupabaseClient()` 
   - `class.repository.ts` uses `supabaseAdmin` client (service role key) directly
   - Inconsistency: same library, different client instances for different purposes

3. **Validator → Service gap**:
   - Validators (`post.validator.ts`, `class.validator.ts`) are only used in controllers
   - Services don't re-validate input - rely on controller validation
   - If services are called directly (bypassing controllers), validation is skipped

4. **Storage service dependency**:
   - `post.service.ts` imports `{ StorageService } from "../storage/storage.service.js"`
   - But storage.service.js may not exist or be fully implemented (per audit: "storage service layer incomplete")
   - Fallback: signed URL generation may fail gracefully

5. **No shared validation state**:
   - Zod schemas defined independently in validators/
   - No shared schema registry or validation pipeline
   - Duplicate validation logic possible across layers

6. **Frontend-backend type mismatch**:
   - `types/index.ts` is backend-only
   - Frontend has its own type definitions (useAuth.ts, useClass.ts, etc.)
   - No shared TypeScript configuration between frontend and backend
   - Runtime type safety depends on JSON serialization/deserialization