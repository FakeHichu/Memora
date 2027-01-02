import { router } from 'expo-router';
import React from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/hooks/useAuth';

/** Shown where a circle's photos would be when there is no circle to show. */
export function NoCircle() {
  const { session, isLoading } = useAuth();
  if (isLoading) return null;
  if (!session) {
    return (
      <EmptyState
        title="Sign in to see your class"
        mood="wave"
        message="Without an account you can still keep photos on this device."
        action={{ label: 'Sign in', onPress: () => router.replace('/login') }}
        secondary={{ label: 'Add a photo', onPress: () => router.push('/create') }}
      />
    );
  }
  return (
    <EmptyState
      title="You are not in a circle yet"
      mood="wave"
      message="A circle is a private group for one class. Join yours with its invite code, or start it."
      action={{ label: 'Join with a code', onPress: () => router.push('/join-class') }}
      secondary={{ label: 'Create a circle', onPress: () => router.push('/create-class') }}
    />
  );
}
