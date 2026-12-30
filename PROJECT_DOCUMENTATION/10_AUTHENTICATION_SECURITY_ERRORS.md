# 11_AUTHENTICATION_SECURITY_ERRORS.md

## Auth and Security Workflows

This section documents the authentication flows, security mechanisms, and error handling patterns in the Memora project.

---

### Authentication Flow Overview

```mermaid
flowchart TD
    subgraph Frontend Auth Flows
        A[Login Screen] --> B[signInWithEmail(email, password)]
        B --> C{Supabase configured?}
        C -- Yes --> D[Supabase Auth API call]
        C -- No --> E["'continue locally' path"]
        
        F[Register Screen] --> G[signUpWithEmail(name, email, password)]
        G --> H{Validations pass?}
        H -- Yes --> I[Supabase Auth sign up]
        H -- No --> J[Show validation errors]
    end
    
    subgraph Backend Auth
        D --> K[requireAuth middleware]
        K --> L{Valid Bearer token?}
        L -- No --> M[401 Unauthorized]
        L -- Yes --> N[supabase.auth.getUser(accessToken)]
        N -- Invalid/expired --> O[401 Unauthorized]
        N -- Valid --> P[Attach req.userId = data.user.id]
        P --> Q[Proceed to route handler]
    end
    
    subgraph Post-Auth Flows
        Q --> R[Route-specific operations]
        R -->|create post| S[ClassRepository.isMember() check]
        R -->|view feed| T[ClassRepository.isMember() check]
        R -->|react/reply| U[ClassRepository.isMember() check]
    end
```

---

### 1. Login Workflow

```mermaid
flowchart TD
    A[User enters email/password on login.tsx] --> B[handleLogin()]
    B --> C[signInWithEmail(email, password)]
    C --> D[Supabase: signInWithEmail()]
    D -->|Success with session| E[store session in AsyncStorage]
    E --> F[navigate to onboarding welcome]
    D -->|Invalid credentials| G[show "Invalid email or password"]
    D -->|Unconfirmed email| H[show "Please verify your email before signing in"]
    D -->|Network error| I[show generic error]
    D -->|Generic failure| J[show generic error message]
```

**Error Types**:
- `"Invalid email or password"` - credentials don't match
- `"Please verify your email before signing in"` - user must confirm email first
- Network errors - connectivity issues
- Generic error - other Supabase auth failures

**Session Management**:
- Successful sign in stores JWT session in AsyncStorage via `useAuth` hook
- Session persists across app restarts (Remember Me functionality)
- `signOut()` clears session and navigates away

---

### 2. Registration Workflow

```mermaid
flowchart TD
    A[User fills registration form on register.tsx] --> B[handleRegister()]
    B --> C[Validations: name, email, password, confirmPassword]
    C -->|Fail| D[Show validation error messages]
    C -->|Pass| E[signUpWithEmail(name, email, password)]
    E --> F[Supabase: sign up new user]
    F -->|Success with session| G[navigate to onboarding after 1s delay]
    F -->|Success without session| H[show "Check your email for verification instructions" ]
    F -->|Email already registered| I[show "This email is already registered - please sign in instead"]
    F -->|Password too weak| J[show "Password must be at least 8 chars, with uppercase, lowercase, and digit"]
    F -->|Generic error| K[show generic error message]
```

**Password Requirements**:
- Minimum 8 characters
- Must contain at least one uppercase letter
- Must contain at least one lowercase letter
- Must contain at least one digit
- Confirmed (confirmPassword field must match)

**Email Validation**:
- Format validation (implied by Supabase)
- Already registered check

---

### 3. Authentication Middleware (requireAuth)

```mermaid
flowchart TD
    A[HTTP Request with Authorization header] --> B[extract authorization header]
    B --> C{Match Bearer pattern?}
    C -- No --> D[return 401 "Authorization bearer token is required"]
    C -- Yes --> E[extract accessToken]
    E --> F{Supabase configured?}
    F -- No --> G[return 503 "Backend Supabase is not configured"]
    F -- Yes --> H[supabase.auth.getUser(accessToken)]
    H -- Success --> I[attach req.userId = data.user.id; next()]
    H -- Failure --> J[return 401 "Access token is invalid or expired"]
```

**Header Format**: `Authorization: Bearer <access_token>`
- Regex: `/^Bearer\s+(.+)$/i`
- Case-insensitive matching
- Multiple spaces between "Bearer" and token handled via regex capture group

**Error Distinction**:
- 401 No token / Invalid token
- 503 Supabase not configured (different from invalid token)

**User Attachment**:
- On success: `req.userId = data.user.id` (string UUID)
- Makes user available to all downstream controllers/services
- Type: `AuthenticatedRequest extends Request { userId: string }`

---

### 4. Error Handling Patterns

```mermaid
flowchart TD
    A[Any endpoint execution] --> B{Error occurs?}
    B -- No --> C[Normal success response]
    B -- Yes --> D{Error type?}
    D -- Validation --> E[400 Bad Request]
    D -- Auth/Authorization --> F{Token?}
    F -- No token --> G[401 Unauthorized]
    F -- Invalid/expired --> H[401 Unauthorized]
    D -- Membership/ownership --> I[403 Forbidden]
    D -- Not found --> J[404 Not Found]
    D -- Conflict (daily limit) --> K[409 Conflict]
    D -- Server error --> L[500 Internal]
    
    E --> M[Zod error.format() or custom message]
    G --> N[errorHandler middleware]
    H --> N
    I --> N
    J --> N
    K --> N
    L --> N
    
    N --> O[errorHandler: console.error + JSON response]
    O --> P[{ ok: false, message, details? }]
    P --> Q[Send to client]
```

**Global Error Handler** (`backend/src/middleware/error.middleware.ts`):

```typescript
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error("[API Error]:", err);
  const statusCode = err.status || 500;
  res.status(statusCode).json({
    ok: false,
    message: err.message || "An unexpected internal error occurred",
  });
};
```

**Error Format** (consistent across all endpoints):
```json
{
  "ok": false,
  "message": "Error description",
  "details": "optional context"
}
```

**Status Code Determination**:
- From `err.status` if present
- Default to 500 for unclassified errors
- Specific codes set by each middleware/controller:
  - 401: Auth middleware, prompt controller
  - 403: Service layer (membership/ownership)
  - 404: Repository layer (not found)
  - 409: Service layer (daily limit)
  - 500: Fallback in error handler

---

### 5. Security Mechanisms

#### 5.1 Bearer Token Authentication

- **Token source**: Supabase Auth JWT
- **Transmission**: HTTP `Authorization: Bearer <token>` header
- **Verification**: `supabase.auth.getUser(accessToken)` on backend
- **Session persistence**: AsyncStorage on frontend, Supabase session management on backend
- **Token expiry**: Handled by Supabase Auth; invalid/expired tokens return 401

#### 5.2 Row Level Security (RLS)

**Policies Enforced**:
1. **daily_posts**: Members of class can read posts; only members can create
2. **classes**: Members can view; creator can modify
3. **class_members**: Users can view members of classes they belong to
4. **groups**: Members can view group info
5. **group_members**: Members can view group members
6. **storage**: Private bucket with `storage.foldername(name)` for path matching

**RLS Bypass**: 
- Repositories use `supabaseAdmin` client (service role key)
- Service role bypasses RLS entirely
- **Critical**: Application-layer checks (`ClassRepository.isMember()`) must compensate
- Inconsistency risk if service role operations don't duplicate RLS checks

#### 5.3 Class Membership Enforcement

**Every operation checks**:
```
ClassRepository.isMember(classId, userId)
```
Before allowing:
- Post creation
- Feed viewing
- Reaction toggling
- Comment operations
- Post deletion/editing

**Membership Roles**:
- `owner`: Class creator, full permissions
- `member`: Enrolled participant, limited permissions

**Join Code Security**:
- Generated as `GRP-${random}(36){2,8}.toUpperCase()` for groups
- Generated as `INV-${random}(36){2,10}.toUpper_CASE()` for invitations
- Zod `joinClassSchema` transforms: `.toUpperCase().trim()`
- Codes are case-insensitive (automatically uppercased)

#### 5.4 Input Validation (Zod)

**Validation Layers**:
1. **Controller level**: All POST/PUT bodies validated via Zod schemas
2. **Schema types**:
   - `createPostSchema`: classId (UUID), photoPath (min 1 char), promptId (optional UUID), caption (max 280)
   - `updateCaptionSchema`: caption (optional, max 280)
   - `createClassSchema`: name (min 2, max 80), schoolName (optional, max 120), academicYear (2000-2100)
   - `joinClassSchema`: joinCode (min 4, max 16, auto-uppercase+trim)
   - `reactionSchema`: reactionType (enum: heart, laugh, cry, fire, dead, respect)

**Error Output**: Zod's `parsed.error.flatten()` returns structured field errors

---

### 6. Known Security Issues and Gaps

```mermaid
flowchart TD
    A[Security Audit] --> B[Critical: RLS bypass via service role]
    A --> C[Medium: Timezone-dependent date calculation]
    A --> D[Medium: Storage RLS foldername() bugs]
    A --> E[Low: No rate limiting]
    A --> F[Low: Comment parentId not validated]
    A --> G[Low: Frontend-backend type mismatch]
    
    B --> B1[Repositories use supabaseAdmin which bypasses RLS]
    B --> B2[Application-layer isMember() checks must compensate]
    B --> B3[Risk if checks are omitted or incomplete]
    
    C --> C1[new Date().toISOString().slice(0, 10) used everywhere]
    C --> C2[Different timezones = different "today" dates]
    C --> C3[User in UTC+14 vs UTC-12 edge case]
    
    D --> D1[storage.foldername(name) indexing may fail]
    D --> D2[Path matching not reliable in all cases]
    D --> D3[Signed URL generation may fail silently]
    
    E --> E1[No rate limiting at app level]
    E --> E2[Potential for API abuse]
    
    F --> F1[parent_id always null in comments]
    F --> F2[No DB constraint on comment hierarchy]
    
    G --> G1[types/index.ts backend-only]
    G --> G2[Frontend has separate type definitions]
    G --> G3[No shared TS config between client and server]
```

---

### 7. Auth-Backend Connection Gaps

**Per audit findings**:
- Auth flows exist (login, register) but are **partially unconnected** to daily posting functionality
- Login/register complete auth flow, but daily post operations may not properly use authenticated user context
- `req.userId` attached by `requireAuth` may not always flow correctly to service layer
- No end-to-end test confirming auth → post flow works correctly

**Critical Path Issues**:
1. User logs in → session stored → navigate to home
2. Home loads posts → requires valid session
3. User creates post → `requireAuth` middleware verifies token
4. Service checks `ClassRepository.isMember(classId, req.userId)`
5. **Gap**: If `req.userId` is undefined or wrong, operations silently fail or allow unauthorized access

**Recommendation**: Add unit tests verifying auth middleware → service → repository chain works end-to-end.