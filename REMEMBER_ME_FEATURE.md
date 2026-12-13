# Remember Me Feature Implementation

## Overview
Added a "Remember Me" checkbox on the login page that controls whether the user's session persists when they close and reopen the app.

## Changes Made

### 1. UI Addition - Login Screen
**File**: `frontend/app/(auth)/login.tsx`

- Added "Remember Me" checkbox below the password field
- Checkbox uses a heart icon when checked (consistent with app branding)
- State managed through `useAuth` hook's `rememberMe` and `setRememberMe`
- Styled to match the design system

**Visual Design**:
- Unchecked: Gray border box with text "Remember me"
- Checked: Purple accent background with white heart icon
- Disabled during form submission or Google sign-in

### 2. Auth Hook Enhancement
**File**: `frontend/hooks/useAuth.ts`

**On App Launch**:
- Checks AsyncStorage for remember me preference
- If preference is `false`, immediately signs out and clears session
- If preference is `true` or not set (default), loads session normally

**On Login**:
- Stores remember me preference after successful login
- Preference persists in AsyncStorage

**On Logout**:
- Clears remember me preference if it was false

### 3. Storage Key
- Key: `memora.remember_me.v1`
- Values: `'true'` or `'false'`
- Default: `true` (session persists)

## How It Works

### Remember Me Checked (Default)
1. User logs in with checkbox checked
2. Session is stored in AsyncStorage
3. App closes/reopens → User still logged in
4. Session persists until explicit logout

### Remember Me Unchecked
1. User logs in with checkbox unchecked
2. Preference stored as `'false'`
3. App closes
4. App reopens → Preference is checked
5. If preference is `false`, session is cleared
6. User sees login screen

## User Experience

### First Time Login
- Checkbox defaults to checked (remember me enabled)
- Most users expect to stay logged in

### Subsequent Logins
- Checkbox remembers previous preference
- Can toggle on/off for each login

### Privacy/Shared Device Use Case
- Users on shared devices can uncheck "Remember Me"
- Ensures session doesn't persist after app close
- Useful for:
  - School computers
  - Borrowed devices
  - Public devices

## Technical Details

### Session Management
- Supabase always stores session in AsyncStorage by default
- Our implementation checks the preference on app startup
- If remember me is false, we actively clear the session

### Storage Locations
1. **Supabase Session**: Stored in AsyncStorage by Supabase SDK
2. **Remember Me Pref**: `AsyncStorage.getItem('memora.remember_me.v1')`
3. **Circle Cache**: Separate storage, cleared on logout

### Timing
- Preference check happens before any other auth logic
- Session cleared synchronously if preference is false
- Prevents flash of logged-in content

## Testing

### Test Remember Me = True
1. Login with checkbox checked
2. Close app completely (swipe away)
3. Reopen app
4. **Expected**: User still logged in, sees home screen

### Test Remember Me = False
1. Login with checkbox unchecked
2. Navigate around app (verify working)
3. Close app completely
4. Reopen app
5. **Expected**: User sees login screen, must login again

### Test Preference Persistence
1. Login with checkbox unchecked
2. Logout
3. Return to login page
4. **Expected**: Checkbox remembers unchecked state

### Test Mid-Session
1. Login with checkbox checked
2. Use app normally
3. **During same session**: Remember me setting doesn't affect anything
4. Session remains active until logout or app restart

## Security Considerations

### What Remember Me Does
✅ Controls whether session persists across app restarts
✅ Clears session on app close if disabled
✅ Useful for shared/public devices

### What Remember Me Does NOT Do
❌ Does not affect session timeout
❌ Does not change token expiration
❌ Does not affect security of stored credentials
❌ Tokens still expire based on Supabase settings (default 1 hour access, 30 days refresh)

### Best Practices
- Remember me OFF: Good for shared devices
- Remember me ON: Good for personal devices
- Session security still relies on Supabase's token management
- Always logout explicitly on shared devices for best security

## Code Example

```tsx
// In login screen
const { rememberMe, setRememberMe } = useAuth();

<Pressable
  onPress={() => setRememberMe(!rememberMe)}
  style={styles.rememberMeRow}
>
  <View style={[styles.rememberMeBox, rememberMe && styles.rememberMeBoxChecked]}>
    {rememberMe && <Icon name="heart" size={12} color={colors.crust} />}
  </View>
  <Text style={styles.rememberMeText}>Remember me</Text>
</Pressable>
```

## Future Enhancements

1. **Session Timeout Options**
   - Add "Keep me logged in for X days"
   - Configurable timeout periods

2. **Device Management**
   - Show list of logged-in devices
   - Ability to logout from other devices

3. **Biometric Auth**
   - Face ID / Fingerprint
   - Quick login without password
   - Only if remember me is enabled

4. **Security Notifications**
   - Alert on new device login
   - Email notifications for security events

## Troubleshooting

### Checkbox doesn't persist state
- Check AsyncStorage permissions
- Verify `memora.remember_me.v1` key is being written
- Check console for errors

### Session still persists with remember me off
- Ensure app is completely closed (not just backgrounded)
- Check if `signOut` is being called in useAuth initialization
- Verify Supabase AsyncStorage keys are cleared

### Can't login after unchecking remember me
- This is expected behavior - user must login each time
- If truly stuck, clear app data/storage
- Reinstall app if needed
