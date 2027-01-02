# How Memora works

> Written before the January 2027 rebuild. Backend parts mostly still apply, but the frontend files named here are gone. The [README](../README.md) describes the current app.

## Consolidated Workflow Explanation

This section provides a consolidated explanation of the complete project workflow, integrating all the documentation from previous files into a cohesive narrative.

---

### Overview

The Memora application is a daily memory-sharing platform where users can:
1. Authenticate via Supabase Auth
2. Join or create classes
3. Post one photo per day per class
4. View today's feed with classmates' posts
5. React on posts and comments
6. Manage class membership via invite codes

The system combines a **React Native/Expo frontend** with an **Express/TypeScript backend**, connected via **Supabase PostgreSQL** with Row Level Security.

---

### End-to-End Workflow: User Journey

```mermaid
flowchart TD
    subgraph Day 1: Onboarding
        A[User installs app] --> B[Expo start]
        B --> C{hasSupabaseConfig()}
        C -- No --> D[Continue locally prompt]
        C -- Yes --> E[Login/Register screens]
        E --> F[signInWithEmail or signUpWithEmail]
        F -->|Success| G[Session stored AsyncStorage]
        G --> H[Onboarding welcome screen]
        H --> I[Navigate to home (tabs)]
    end
    
    subgraph Day 1+: Daily Usage
        I --> J[useFocusEffect triggers loadPosts()]
        J --> K[Render: today's prompt + class posts + user status]
        K --> L[User interactions]
    end
    
    subgraph Feature: Daily Posting
        L -->|Tap "Capture Photo"| M[Navigate to create.tsx]
        M -->|Take photo/Choose gallery| N[Photo selected, photoUri set]
        N -->|Tap "Save"| O[handleSave() critical function]
        O -->|Validate fields| P[All fields present?]
        P -- No --> Q[Show error message]
        P -- Yes --> R[POST /api/daily-posts]
        R -->|requireAuth middleware| S[Verify Bearer token]
        S -- Valid --> T[PostService.createDailyPost()]
        T -->|isMember check| U[ClassRepository.isMember()]
        T -- Not member --> V[403 Forbidden]
        T -- Member --> W[todayDate = new Date().toISOString().slice(0, 10)]
        W --> X[findUserPostForDate(classId, userId, todayDate)?]
        X -- Already posted --> Y[409 "One photo per day rule"]
        X -- Not posted --> Z[INSERT daily_posts]
        Z --> AA[publishLocalPhoto(): resize, compress, store]
        AA --> AB[Show "Memory saved!"]
        AB --> AC[Navigate home]
        Y --> AD[Show "You have already posted a photo today"]
    end
    
    subgraph Feature: Viewing Feed
        AC --> AE[(tabs)/today screen]
        AE --> AF[useFocusEffect()]
        AF --> AG[getLocalPhotoPosts()]
        AG --> AH[local posts + previewPosts mock data]
        AH --> AI[Render: story rail + "For you" feed + yearbook]
        AI --> AJ[Like toggle: local only, no backend call]
        AJ --> AK[Update likedPosts state]
        AK --> AI
    end
    
    subgraph Feature: Class Management
        AI -->|Navigate to class| AL[Class screen]
        AL -->|View created classes| AM[List with create button]
        AL -->|Join class| AN[Enter join code]
        AN -->|POST /api/classes/join| AO[requireAuth middleware]
        AO -- Valid --> AP[ClassService.joinClassByCode()]
        AP -- Find class --> AQ[ClassRepository.findByJoinCode()]
        AQ -- Validate code --> AR[Check isMember()]
        AR -- Already member --> AS[Return + alreadyJoined: true]
        AR -- New member --> AT[addMember via class_members]
        AT --> AU[Return + alreadyJoined: false]
    end
    
    subgraph Feature: Reactions & Comments
        AK -->|On post react| AL[View post reactions]
        AL -->|Tap emoji| AM[handleReact(postId, emoji)]
        AM -->|POST /api/reactions| AN[requireAuth middleware]
        AN -- Valid --> AO[PostService.toggleReaction()]
        AO -- isMember check --> AP[ClassRepository.isMember()]
        AP -- Member --> AQ[PostRepository.toggleReaction()]
        AQ -- Toggle --> AR[Insert/Delete reaction]
        AR --> AS[Update local reactionsMap]
        AS --> AL
        
        AL -->|On comment react| AT[toggleCommentReaction]
        AT -->|POST /api/comments/{commentId}/reaction| AU[requireAuth middleware]
        AU -- Valid --> AV[PostService.toggleCommentReaction()]
        AV -- isMember check --> AW[ClassRepository.isMember()]
        AW -- Member --> AX[PostRepository.toggleCommentReaction()]
        AX -- Toggle --> AY[Insert/Delete comment reaction]
        AY --> AZ[Update UI]
    end
```

---

### Technical Workflow Breakdown

#### 1. Authentication Lifecycle

```
User signs in
  │
  ▼
supabase.auth.signInWithEmail()
  │
  ▼
JWT token returned
  │
  ▼
Stored in AsyncStorage via useAuth hook
  │
  ▼
Attach Bearer token to API requests
  │
  ▼
Backend requireAuth middleware
  │
  ├─ Valid token → req.userId = data.user.id → proceed
  │
  └─ Invalid → 401 Unauthorized response
```

**Session Persistence**:
- Token stored in AsyncStorage
- Survives app restarts
- `signOut()` clears session
- `hasSupabaseConfig()` determines auth path availability

---

#### 2. Daily Post Creation (Detailed)

```
User taps "Save" in create.tsx
  │
  ▼
handleSave() function
  │
  ├─ Validate: photoUri, supabase, classId, userId
  │
  ├─ If missing → show error, stop
  │
  └─ If all present → POST /api/daily-posts
       │
       ├─ requireAuth middleware verifies token
       │
       ├─ PostService.createDailyPost(classId, userId, photoPath, caption, promptId)
       │
       ├─ ClassRepository.isMember(classId, userId)?
       │   ├─ No → 403 "You must be enrolled member"
       │   └─ Yes → continue
       │
       ├─ todayDate = new Date().toISOString().slice(0, 10).split('T')[0]
       │
       ├─ findUserPostForDate(classId, userId, todayDate)?
       │   ├─ Already posted → 409 "One photo per day rule"
       │   └─ Not posted → continue
       │
       └─ PostRepository.createDailyPost(...)
            │
            └─ INSERT into daily_posts table
                 │
                 └─ Return created post
                 
  │
  └─ Response handling:
       ├─ 201 Success → publishLocalPhoto(), navigate home
       ├─ 409 Daily limit → show error, stop
       ├─ !ok (network) → publishLocalPhoto() as offline fallback
       └─ Show appropriate message
```

**Three-Part Save Flow**:
```
POST /api/daily-posts
    │
    ├───> 409 Daily limit reached
    │       └─> Show error, do NOT upload
    │
    ├───> !response.ok (network error)
    │       └─> publishLocalPhoto() as offline fallback
    │           └─> "Memory saved locally!", navigate home
    │
    └───> 201 Success
            └─> publishLocalPhoto() as local cache
                └─> "Memory saved!", navigate home
```

**Local Photo Processing** (`publishLocalPhoto()`):
1. Resize to 1280px width
2. Compress at 0.8 quality (JPEG)
3. Store in `memora-photos/` directory (expo-file-system)
4. Create LocalPhotoPost object
5. Prepend to AsyncStorage `memora.posts.v1`
6. Clear photo draft
7. Return updated posts list

---

#### 3. Feed Generation (Detailed)

```
GET /api/today-feed?classId={uuid}
  │
  ▼
requireAuth middleware
  │
  └─ Valid token → continue
  
PostService.getTodayFeed(classId, userId)
  │
  ├─ ClassRepository.isMember(classId, userId)?
  │   ├─ No → 403 "Access denied to private class feed"
  │   └─ Yes → continue
  │
 ─ todayDate = new Date().toISOString().slice(0, 10)
  │
  └─ PostRepository.getClassPostsForDate(classId, todayDate)
       │
       └─ SELECT with joins:
            ├─ daily_posts data
            ├─ reactions (*) - reaction counts
            ├─ profiles:user_id (display_name, username, avatar_path)
            ├─ comments (*) - comment data
            └─ ORDER BY created_at DESC
```

**Feed Formatting** (per post):
1. Generate signed download URL: `StorageService.createSignedDownloadUrl(post.photo_path, 3600)`
   - 3600s (1 hour) expiry
   - Fallback to `post.photo_path` if signed URL fails
2. Build reactionsMap: count per reaction type (heart, laugh, cry, fire, dead, respect)
3. Determine userReaction: if current user already reacted
4. Get author name from profiles table
5. Fetch comments for post (with membership check)
6. Format: `{id, photo_path, prompt_id, post_date, caption, author, reactions, userReaction, comments}`

**Return**: `{userPostedToday: boolean, posts: formatted[]}`

---

#### 4. Class Join Workflow (Detailed)

```
POST /api/classes/join {joinCode}
  │
  ▼
requireAuth middleware
  │
  └─ Valid token → continue

ClassService.joinClassByCode(joinCode, userId)
  │
  ├─ Clean code: trim + uppercase (from joinClassSchema transform)
  │
  ├─ findClassByJoinCode(upperCode)
  │   ├─ Not found → "Class not found"
  │   └─ Found → continue
  │
  ├─ Check if archived → "This class has been archived" (if true)
  │
  ├─ isMember(userId)?
  │   ├─ Already member → return class + member + alreadyJoined: true
  │   └─ Not member → continue
  │
  └─ addClassMember() via class_members table
       │
       └─ INSERT INTO class_members (class_id, user_id, role)
            │
            └─ Return class + member + alreadyJoined: false
```

**Join Code Format**:
- Generated as: `GRP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
- Example: "GRP-AB1C2D3"
- User enters code, system automatically uppercases and trims (Zod `.transform()`)
- Min 4 chars, max 16 chars

---

#### 5. Reaction Toggle (Detailed)

```
POST /api/reactions {postId, reactionType}
  │
  ▼
requireAuth middleware
  │
  └─ Valid token → continue

PostService.toggleReaction(postId, userId, reactionType)
  │
  ├─ findPostById(postId)?
  │   ├─ Not found → 404 "Post not found"
  │   └─ Found → continue
  │
  ├─ ClassRepository.isMember(post.class_id, userId)?
  │   ├─ No → 403 "You must be a member of the class to react"
  │   └─ Yes → continue
  │
  └─ PostRepository.toggleReaction(postId, userId, reactionType)
       │
       └─ reactions table:
            ├─ Check: SELECT WHERE post_id + user_id + reaction_type
            ├─ If exists → DELETE, return {action: "removed", reaction: null}
            └─ If not exists → INSERT, return {action: "added", reaction: created}
```

**Reaction Types**: "heart", "laugh", "cry", "fire", "dead", "respect" (6 types, Zod enum validation)

**Frontend Reaction Flow**:
1. User taps emoji on post
2. `handleReact(postId, emoji)` in home.tsx
3. POST /api/reactions with {postId, reactionType: emoji}
4. On success: update local posts state with new reactions
5. On error: show error message
6. If no Supabase: no-op (local only)

---

#### 6. Comment Workflow (Detailed)

```
POST /api/posts/{postId}/comments {content}
  │
  ▼
requireAuth middleware
  │
  └─ Valid token → continue

PostService.createComment(postId, userId, content)
  │
  ├─ findPostById(postId)?
  │   ├─ Not found → return []
  │   └─ Found → continue
  │
  ├─ ClassRepository.isMember(post.class_id, userId)?
  │   ├─ No → return [] (no comments accessible)
  │   └─ Yes → continue
  │
  └─ PostRepository.createComment(postId, userId, content, parentId?)
       │
       └─ INSERT INTO comments
            ├─ post_id, user_id, parent_id (nullable), content
            ├─ is_edited: false
            └─ Return created comment
```

**Comment Reaction**:
```
POST /api/comments/{commentId}/reaction {reactionType}
  │
  ▼
requireAuth middleware
  │
  └─ Valid → continue

PostService.toggleCommentReaction(commentId, userId, reactionType)
  │
  ├─ findCommentById(commentId)?
  │   ├─ Not found → 404 "Comment not found"
  │   └─ Found → continue
  │
  ├─ findPostById(comment.post_id)?
  │   ├─ Not found → return {action: "added", reaction: null}
  │   └─ Found → continue
  │
  ├─ ClassRepository.isMember(post.class_id, userId)?
  │   ├─ No → 403 "You must be a member to react"
  │   └─ Yes → continue
  │
  └─ PostRepository.toggleCommentReaction(...)
       │
       └─ comment_reactions table: toggle like post reactions
```

---

### Navigation Flow (Expo Router)

```mermaid
flowchart TD
    subgraph Auth Routes
        A[(auth)/login] --> B[(auth)/register]
        B --> C[(onboarding)/welcome]
        C --> D[(tabs)/home]
    end
    
    subgraph Tab Routes
        D --> E[(tabs)/home]
        D --> F[(tabs)/today]
        D --> G[(tabs)/create]
        D --> H[(tabs)/class]
    end
    
    subgraph Detail Routes
        H --> I[class/[classId].tsx]
        E --> J[post/[postId].tsx]
        E --> K[edit/[postId].tsx]
    end
    
    expo-router auto-handles deep linking and back navigation
```

**Key Navigation**:
- `expo-router` for file-based routing
- `(auth)` folder for auth screens (doesn't appear in tab bar)
- `(tabs)` folder for main navigation (bottom tab bar)
- `(onboarding)` for onboarding flow after auth
- Deep linking supported via `router.push('/route')`

---

### Summary of Critical Paths

| Flow | Entry Point | Key Dependencies | Critical Success Factors |
|------|-------------|------------------|-------------------------|
| **Daily Post** | create.tsx → handleSave() | auth, class membership, photo URI | Daily limit enforcement, photo processing |
| **View Feed** | home.tsx / today.tsx | class membership, Supabase, local data | Signed URL generation, membership checks |
| **Join Class** | class.tsx → join code input | join code validation, membership check | Code format, not archived status |
| **React on Post** | home.tsx → handleReact() | auth, class membership, reaction type | Membership verification, reaction toggle |
| **Create Class** | class.tsx → create class form | name validation, academic year, creator auth | Input validation, owner membership |
| **Login** | login.tsx → handleLogin() | email/password, Supabase config | Credential verification, session storage |
| **Register** | register.tsx → handleRegister() | name/email/password, password strength | Password requirements, email uniqueness |

---

### Integration Gaps (Per Audit)

1. **Auth → Post flow**: Partially connected - need end-to-end testing
2. **Reactions/Comments**: Implemented backend but not fully frontend-connected
3. **Timezone handling**: "today" date varies by user timezone
4. **Storage RLS**: `foldername()` indexing may have bugs
5. **No test suite**: 0% coverage, all manual testing
6. **AsyncStorage performance**: Loads all data without pagination

**These gaps represent the difference between current D+ grade and potential A- grade** with proper fixes.