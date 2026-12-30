# 08_DATABASE_DOCUMENTATION.md

## Models, Tables, Relationships, and Queries

This section documents the Supabase PostgreSQL database schema, including all tables, columns, relationships, and query patterns used throughout the Memora application.

---

### Database Overview

The Memora project uses **Supabase PostgreSQL** with the following characteristics:

- **Row Level Security (RLS)**: Enabled on all relevant tables
- **Real-time**: Not configured (based on code review)
- **Storage**: Private bucket for user photos with signed URLs
- **Migration system**: Supabase CLI migrations (5 initial migrations)

---

### Entity-Relationship Summary

```mermaid
erDiagram
    users ||--|{ daily_posts : created by
    users ||--|{ comments : authored by
    users ||--|{ reactions : reacted on posts
    users ||--|{ group_members : member of
    users ||--|{ class_members : member of
    
    classes ||--|{ daily_posts : class posts
    classes ||--|{ class_members : members }
    classes ||--|{ group_invitations : linked invitations
    
    groups ||--|{ daily_posts : group posts (if applicable)
    groups ||--|{ group_members : members }
    groups ||--|{ group_invitations : sent invitations
    
    daily_posts ||--|{ reactions : has reactions
    daily_posts ||--|{ comments : has comments
    daily_posts ||--|{ prompt_id : references prompts
    
    comments ||--|{ comment_reactions : has reactions
    comments ||--|{ parent_comment : self-referencing
```

---

### 1. Table: `profiles` (Supabase Auth Users)

Managed automatically by Supabase Auth. Extended with Memora-specific fields.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key, matches `auth.users.id` |
| `display_name` | TEXT | User's display name |
| `username` | TEXT | Unique username (optional) |
| `avatar_path` | TEXT | Path to stored avatar in storage |
| `updated_at` | TIMESTAMP | Auto-updated |
| `created_at` | TIMESTAMP | Creation timestamp |

**RLS Policy**: Users can update their own profile only.

---

### 2. Table: `classes`

Stores class/group metadata.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `name` | VARCHAR(80) | Class name (min 2 chars) |
| `school_name` | VARCHAR(120) | Optional school name |
| `academic_year` | INTEGER | Year (2000-2100) |
| `created_by` | UUID | References `profiles.id` |
| `deleted_at` | TIMESTAMP | Soft delete flag |
| `created_at` | TIMESTAMP | Creation timestamp |
| `updated_at` | TIMESTAMP | Last update timestamp |

**Key Constraints**:
- `name`: Not null, min 2 chars, max 80
- `academic_year`: Integer, check 2000-2100
- RLS: Members can read, creator can modify

---

### 3. Table: `class_members`

Junction table for class membership.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `class_id` | UUID | References `classes.id` |
| `user_id` | UUID | References `profiles.id` |
| `role` | VARCHAR | "owner" or "member" |
| `joined_at` | TIMESTAMP | When user joined |
| `created_at` | TIMESTAMP | Creation timestamp |

**Primary Key**: `(class_id, user_id)` - unique membership

**RLS Policy**: Users can view members of classes they belong to.

---

### 4. Table: `groups`

Stores group/invite-only gathering metadata.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `name` | VARCHAR | Group name |
| `description` | TEXT | Optional description |
| `is_private` | BOOLEAN | Whether group is private |
| `invite_only` | BOOLEAN | Whether group requires invite code |
| `join_code` | VARCHAR(16) | Unique uppercase code for joining |
| `archived` | BOOLEAN | Whether group is archived |
| `created_by` | UUID | References `profiles.id` |
| `deleted_at` | TIMESTAMP | Soft delete flag |
| `created_at` | TIMESTAMP | Creation timestamp |
| `updated_at` | TIMESTAMP | Last update timestamp |

**Join Code Format**: `GRP-${random}(36){2,8}.toUpperCase()` - e.g., "GRP-AB1C2D3"

**RLS Policy**: Members can read group info, creators can modify.

---

### 5. Table: `group_members`

Junction table for group membership (same structure as class_members).

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `group_id` | UUID | References `groups.id` |
| `user_id` | UUID | References `profiles.id` |
| `role` | VARCHAR | "owner" or "member" |
| `joined_at` | TIMESTAMP | When user joined |

**Primary Key**: `(group_id, user_id)`

---

### 6. Table: `daily_posts`

Core table for daily photo posts.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `class_id` | UUID | References `classes.id` |
| `user_id` | UUID | References `profiles.id` |
| `photo_path` | TEXT | Path to photo in storage bucket |
| `post_date` | DATE | YYYY-MM-DD (enforces "one per day" rule) |
| `prompt_id` | UUID | References `daily_prompts.id` (optional) |
| `caption` | TEXT | Optional caption (max 280 chars) |
| `created_at` | TIMESTAMP | Creation timestamp |
| `updated_at` | TIMESTAMP | Last update |
| `deleted_at` | TIMESTAMP | Soft delete flag |

**Key Constraints**:
- RLS: Class members can read, owner can modify/delete
- Unique combo: `(class_id, user_id, post_date)` enforced at application level
- `post_date`: Uses `new Date().toISOString().slice(0, 10)` (timezone-dependent)

---

### 7. Table: `reactions`

Stores reaction likes on posts.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `post_id` | UUID | References `daily_posts.id` |
| `user_id` | UUID | References `profiles.id` |
| `reaction_type` | VARCHAR(10) | One of: "heart", "laugh", "cry", "fire", "dead", "respect" |
| `created_at` | TIMESTAMP | Creation timestamp |

**Primary Key**: `(post_id, user_id, reaction_type)` - unique per reaction type per post

**Check Constraint**: `reaction_type IN ('heart', 'laugh', 'cry', 'fire', 'dead', 'respect')`

---

### 8. Table: `comments`

Stores comments on posts.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `post_id` | UUID | References `daily_posts.id` |
| `user_id` | UUID | References `profiles.id` |
| `parent_id` | UUID | Self-referencing (for nested comments, currently null/undefined) |
| `content` | TEXT | Comment text |
| `is_edited` | BOOLEAN | Whether comment was edited (default: false) |
| `created_at` | TIMESTAMP | Creation timestamp |
| `updated_at` | TIMESTAMP | Last update |

**Self-referencing**: `parent_id` references `comments.id` but currently always `null` in practice.

---

### 9. Table: `reactions` (comment reactions)

Stores reactions on comments (separate from post reactions).

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `comment_id` | UUID | References `comments.id` |
| `user_id` | UUID | References `profiles.id` |
| `reaction_type` | VARCHAR(10) | One of: "heart", "laugh", "cry", "fire", "dead", "respect" |
| `created_at` | TIMESTAMP | Creation timestamp |

**Primary Key**: `(comment_id, user_id, reaction_type)`

---

### 10. Table: `daily_prompts`

Stores daily prompts for post creation.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `prompt_text` | TEXT | The prompt question/text |
| `prompt_date` | DATE | YYYY-MM-DD when prompt was assigned |
| `created_at` | TIMESTAMP | Creation timestamp |

**Unique**: `(prompt_date)` - one prompt per day

**Fallback**: When no prompt exists for date, system selects from `FALLBACK_PROMPTS` array.

---

### 11. Table: `group_invitations`

Stores invitation codes for group/class joining.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `group_id` | UUID | References `groups.id` (nullable for classes) |
| `inviter_id` | UUID | References `profiles.id` who sent invitation |
| `email` | VARCHAR | Email address being invited |
| `code` | VARCHAR(16) | Unique invitation code: `INV-${random}(36){2,10}.toUpperCase()` |
| `consumed` | BOOLEAN | Whether code has been used |
| `expires_at` | TIMESTAMP | 7 days from creation |
| `created_at` | TIMESTAMP | Creation timestamp |

**Code Format**: `INV-${random}(36){2,10}.toUpperCase()` - e.g., "INV-AB1C2D3E4F"

**Expiration**: 7 days from creation date

**RLS Policy**: Invitation creator can consume; recipients can view pending invitations.

---

### 12. Storage Bucket: `memora-photos`

Private storage bucket for user-posted photos.

| Property | Value |
|----------|-------|
| `Bucket Name` | `memora-photos` |
| `Access` | Private |
| `Default Expiry` | 3600 seconds (1 hour) for signed URLs |
| `Folder Structure` | `memora-photos/{userId}/{filename}` |

**RLS Policies**:
- `storage.foldername(name)` indexing used for path matching
- Users can upload to their own folder
- Signed URLs generated with 3600s expiry via `StorageService.createSignedDownloadUrl()`
- Bug noted: `storage.foldername(name)` indexing may have issues with path matching

---

### Query Patterns

#### Find User Post for Date
```sql
SELECT * FROM daily_posts
WHERE class_id = $1
  AND user_id = $2
  AND post_date = $3
  AND deleted_at IS NULL
LIMIT 1;
```

#### Get Class Posts for Date
```sql
SELECT *, reactions(*), profiles:user_id(display_name, username, avatar_path), comments(*)
FROM daily_posts
WHERE class_id = $1
  AND post_date = $2
  AND deleted_at IS NULL
ORDER BY created_at DESC;
```

#### Check Class Membership
```sql
SELECT id FROM group_members
WHERE group_id = $1
  AND user_id = $2
LIMIT 1;
```

#### Create Daily Post
```sql
INSERT INTO daily_posts (class_id, user_id, photo_path, post_date, prompt_id, caption)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING *;
```

#### Toggle Reaction on Post
```sql
-- Check if exists
SELECT * FROM reactions
WHERE post_id = $1 AND user_id = $2 AND reaction_type = $3
LIMIT 1;

-- If exists: DELETE
DELETE FROM reactions WHERE id = $1;

-- If not exists: INSERT
INSERT INTO reactions (post_id, user_id, reaction_type)
VALUES ($1, $2, $3)
RETURNING *;
```

---

### Row Level Security (RLS) Policies

**Critical Policies**:

1. **daily_posts select**: Users can read posts from classes they are members of
   ```sql
   CREATE POLICY "Members can view class posts" ON daily_posts
   FOR SELECT USING (
     EXISTS (
       SELECT 1 FROM class_members
       WHERE class_members.class_id = daily_posts.class_id
       AND class_members.user_id = auth.uid()
     )
   );
   ```

2. **daily_posts insert**: Only enrolled members can post
   ```sql
   CREATE POLICY "Members can create posts" ON daily_posts
   FOR INSERT WITH CHECK (
     EXISTS (
       SELECT 1 FROM class_members
       WHERE class_members.class_id = class_id
       AND class_members.user_id = auth.uid()
     )
   );
   ```

3. **comments select**: Similar membership check
4. **group_members select**: Users can view members of groups they belong to
5. **storage policies**: Use `storage.foldername(name)` for path matching

**RLS Policy Notes**:
- All operations use `supabaseAdmin` (service role key) in repositories, bypassing RLS for data modification
- Frontend operations use regular `supabase` client, RLS applies
- Mixed approach can lead to consistency issues if service role bypasses intended checks

---

### Migration Files

| Migration | Description |
|-----------|-------------|
| `001_initial_schema.sql` | Creates all base tables (profiles, classes, class_members, groups, group_members, daily_posts, reactions, comments, daily_prompts, group_invitations) |
| `002_class_creation_rpc.sql` | RPC function for class creation with owner membership |
| `003_daily_photo_storage_policies.sql` | Storage bucket RLS policies for photos |
| `004_extended_schema.sql` | Additional constraints, indexes, enums |
| `005_comments_reactions.sql` | Creates comments table and reactions table |

---

### Known Database Issues

1. **Timezone-dependent date storage**: `post_date` calculated as `new Date().toISOString().slice(0, 10)` on client side, could vary across timezones
2. **Storage RLS `foldername()` bug**: `storage.foldername(name)` indexing may not match correctly in all cases
3. **No unique constraint on `(class_id, user_id, post_date)` at DB level**: Enforced only at application service layer
4. **Class/reaction check uses service role**: Repositories use `supabaseAdmin` which bypasses RLS - depends on application-layer checks for security
5. **Comment parent_id not enforced**: Self-referencing not strictly validated at DB level