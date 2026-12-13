import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Clipboard,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { radius, spacing, type ThemeColors } from '@/constants/theme';
import { useAppTheme } from '@/providers/ThemeProvider';
import { Icon } from '@/components/ui/Icons';
import { Avatar } from '@/components/ui/Avatar';
import { DoubleTapPhoto } from '@/components/ui/DoubleTapPhoto';
import { useToast } from '@/components/ui/Toast';
import { useUnifiedCircle } from '@/contexts/CircleContext';
import { useClass } from '@/hooks/useClass';
import { supabase } from '@/lib/supabase/client';
import { getBackendUrl, postMemoryToCircle, fetchWithTimeout } from '@/lib/photo-upload';
import type { LocalPhotoPost } from '@/lib/photo-draft';

type CircleViewMode = 'list' | 'details';
type CircleTab = 'Memories' | 'Members' | 'Events';

const DEFAULT_MEMBERS = [
  { id: 'm1', name: 'Sarah', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop', role: 'Admin' },
  { id: 'm2', name: 'Alex', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop', role: 'Member' },
  { id: 'm3', name: 'Marcus', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop', role: 'Member' },
  { id: 'm4', name: 'Priya', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop', role: 'Member' },
  { id: 'm5', name: 'Elena', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop', role: 'Member' },
];

const DEFAULT_CIRCLE_POSTS: LocalPhotoPost[] = [
  {
    id: 'sarah-circle-memory',
    uri: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop',
    caption: 'Classroom vibes 💜',
    authorName: 'Sarah',
    authorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop',
    category: 'General',
    createdAt: new Date().toISOString(),
    reactions: { heart: 124 },
    commentCount: 12,
  },
];

export default function CircleScreen() {
  const { colors, mode } = useAppTheme();
  const isDark = mode === 'dark';
  const styles = createStyles(colors, isDark);
  const { showToast } = useToast();

  const { activeCircle, circles, selectCircle, refreshCircles } = useUnifiedCircle();
  const { classes, activeClass, refreshClasses } = useClass();

  const [viewMode, setViewMode] = useState<CircleViewMode>('details');
  const [activeTab, setActiveTab] = useState<CircleTab>('Memories');
  const [searchQuery, setSearchQuery] = useState('');
  const [sharedPosts, setSharedPosts] = useState<LocalPhotoPost[]>([]);
  const [circleMembers, setCircleMembers] = useState<Array<{ id: string; name: string; avatar: string | null; role: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);

  // In-Circle Upload
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [selectedPhotoUri, setSelectedPhotoUri] = useState<string | null>(null);
  const [uploadCaption, setUploadCaption] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>({});

  const handleToggleLike = (postId: string) => {
    setLikedPosts((prev) => ({
      ...prev,
      [postId]: !prev[postId],
    }));
  };

  const currentCircle = activeCircle || (activeClass ? {
    id: activeClass.id,
    name: activeClass.name,
    memberCount: activeClass.member_count || 0,
    description: 'Class circle for ' + activeClass.name,
  } : null);

  if (!currentCircle) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.emptyState}>
          <Icon name="users" size={48} color={colors.textMuted} />
          <Text style={styles.emptyStateTitle}>No Active Circle</Text>
          <Text style={styles.emptyStateText}>
            Create or join a circle to start sharing memories.
          </Text>
          <Pressable
            style={styles.createCircleBtn}
            onPress={() => router.push('/(onboarding)/create-class')}
            accessibilityRole="button"
          >
            <Text style={styles.createCircleBtnText}>Create Circle</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const loadFeed = useCallback(async () => {
    setIsLoading(true);
    try {
      if (currentCircle?.id && supabase) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData?.session) {
          const backendUrl = getBackendUrl();
          const response = await fetchWithTimeout(
            `${backendUrl}/api/classes/${currentCircle.id}/feed`,
            {
              headers: {
                Authorization: `Bearer ${sessionData.session.access_token}`,
              },
            },
            5000, // Increased timeout to 5s
          );
          if (response.ok) {
            const feedData = await response.json();
            const serverPosts = (feedData.posts || []).map((p: any) => ({
              id: p.id,
              uri: p.photoUrl || p.photo_path,
              caption: p.caption || '',
              authorName: p.authorName || 'Classmate',
              authorAvatar: p.authorAvatar || null,
              category: 'General' as const,
              createdAt: p.created_at || new Date().toISOString(),
              reactions: p.reactionsMap || {},
              userReaction: p.userReaction || null,
              commentCount: Array.isArray(p.comments) ? p.comments.length : (p.comment_count ?? 0),
            }));
            setSharedPosts(serverPosts);
            setIsLoading(false);
            return;
          } else {
            console.warn('Circle feed load failed with status:', response.status);
          }
        }
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      if (errorMsg.includes('abort') || errorMsg.includes('cancel')) {
        console.warn('Circle feed request timed out - backend may be slow or unreachable');
      } else {
        console.error('Failed to load feed:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [currentCircle?.id]);

  const loadMembers = useCallback(async () => {
    if (!currentCircle?.id || !supabase) return;
    
    setIsLoadingMembers(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData?.session) return;

      const backendUrl = getBackendUrl();
      const response = await fetchWithTimeout(
        `${backendUrl}/api/classes/${currentCircle.id}/members`,
        {
          headers: {
            Authorization: `Bearer ${sessionData.session.access_token}`,
          },
        },
        5000, // Increased timeout to 5s
      );

      if (response.ok) {
        const data = await response.json();
        setCircleMembers(data.members || []);
      } else {
        console.warn('Members load failed with status:', response.status);
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      if (errorMsg.includes('abort') || errorMsg.includes('cancel')) {
        console.warn('Members request timed out - backend may be slow or unreachable');
      } else {
        console.error('Failed to load members:', err);
      }
    } finally {
      setIsLoadingMembers(false);
    }
  }, [currentCircle?.id]);

  useFocusEffect(
    useCallback(() => {
      refreshCircles();
      refreshClasses();
      loadFeed();
      loadMembers();
    }, [refreshCircles, refreshClasses, loadFeed, loadMembers])
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshCircles();
    await refreshClasses();
    await loadFeed();
    await loadMembers();
    setIsRefreshing(false);
  };

  const handlePickPhoto = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        setSelectedPhotoUri(res.assets[0].uri);
        setUploadModalVisible(true);
      }
    } catch {}
  };

  const handleUploadSubmit = async () => {
    if (!selectedPhotoUri) return;
    setIsUploading(true);
    try {
      await postMemoryToCircle(currentCircle.id, selectedPhotoUri, uploadCaption.trim());
      showToast({ message: 'Memory shared with circle!', variant: 'success' });
      setUploadModalVisible(false);
      setSelectedPhotoUri(null);
      setUploadCaption('');
      await loadFeed();
    } catch {
      showToast({ message: 'Upload failed. Try again.', variant: 'error' });
    } finally {
      setIsUploading(false);
    }
  };

  // Use only real circles - no demo data
  const filteredCircles = circles.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  // ==========================================
  // VIEW 1: CIRCLES LIST SCREEN (Screen 7)
  // ==========================================
  if (viewMode === 'list') {
    return (
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => setViewMode('details')}
            style={styles.backButton}
            hitSlop={12}
          >
            <Icon name="arrow-left" size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>Circles</Text>
          <Pressable
            style={styles.rightIconBtn}
            onPress={() => router.push('/(onboarding)/join-class')}
            hitSlop={8}
          >
            <Icon name="users" size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colors.accent}
            />
          }
        >
          {/* Search Input */}
          <View style={styles.searchBar}>
            <Icon name="search" size={18} color={colors.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search circles..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
            />
          </View>

          {/* Circles List */}
          <View style={styles.circlesList}>
            {filteredCircles.length > 0 ? (
              filteredCircles.map((circle) => {
                const isSelected = circle.id === currentCircle.id;
                return (
                  <Pressable
                    key={circle.id}
                    style={styles.circleItemCard}
                    onPress={() => {
                      selectCircle(circle.id);
                      setViewMode('details');
                    }}
                    accessibilityRole="button"
                  >
                    <View style={styles.circleItemAvatar}>
                      <Avatar name={circle.name} size={44} ring={isSelected} />
                    </View>

                    <View style={styles.circleItemDetails}>
                      <Text style={styles.circleItemName}>{circle.name}</Text>
                      <Text style={styles.circleItemMembers}>
                        {circle.memberCount} members
                      </Text>
                    </View>

                    {/* Active / Checked indicator */}
                    {isSelected && (
                      <View style={styles.checkBadge}>
                        <Icon name="heart" size={14} color={colors.crust} />
                      </View>
                    )}
                  </Pressable>
                );
              })
            ) : (
              <View style={styles.emptyState}>
                <Icon name="users" size={48} color={colors.textMuted} />
                <Text style={styles.emptyStateTitle}>No Circles Yet</Text>
                <Text style={styles.emptyStateText}>
                  Create a circle or join one to start sharing memories with your classmates.
                </Text>
              </View>
            )}
          </View>

          {/* Bottom Create Circle Button */}
          <Pressable
            style={styles.createCircleBtn}
            onPress={() => router.push('/(onboarding)/create-class')}
            accessibilityRole="button"
          >
            <Text style={styles.createCircleBtnText}>Create Circle</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ==========================================
  // VIEW 2: CIRCLE DETAILS SCREEN (Screen 8)
  // ==========================================
  const displayPosts = sharedPosts.length > 0 ? sharedPosts : DEFAULT_CIRCLE_POSTS;
  const displayMembers = circleMembers.length > 0 ? circleMembers : DEFAULT_MEMBERS;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.detailsContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
          />
        }
      >
        {/* Cover Photo Header with < and ... actions */}
        <View style={styles.coverContainer}>
          <Image
            source={{
              uri:
                sharedPosts[0]?.uri ||
                'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1200&auto=format&fit=crop',
            }}
            style={styles.coverImage}
            resizeMode="cover"
          />
          <View style={styles.coverOverlay} />

          {/* Header navigation over cover photo matching Screen 8 */}
          <View style={styles.coverHeaderRow}>
            <Pressable
              onPress={() => setViewMode('list')}
              style={styles.coverNavBtn}
              hitSlop={12}
            >
              <Icon name="arrow-left" size={20} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.coverHeaderTitle} numberOfLines={1}>
              {currentCircle.name}
            </Text>
            <Pressable
              onPress={() => {
                if (activeClass?.join_code) {
                  Clipboard.setString(activeClass.join_code);
                  showToast({ message: `Invite code "${activeClass.join_code}" copied!`, variant: 'success' });
                } else {
                  showToast({ message: `${currentCircle.name} active`, variant: 'default' });
                }
              }}
              style={styles.coverNavBtn}
              hitSlop={12}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700' }}>⋯</Text>
            </Pressable>
          </View>
        </View>

        {/* Circle Meta Section (Elevated Card Overlapping Cover Photo) */}
        <View style={styles.circleInfoSection}>
          <Text style={styles.detailsTitle}>{currentCircle.name}</Text>

          {/* Member Avatars Stack + Member count */}
          <View style={styles.membersMetaRow}>
            <View style={styles.avatarStackRow}>
              {displayMembers.slice(0, 5).map((member, i) => (
                <View
                  key={member.id}
                  style={[
                    styles.stackedAvatarWrap,
                    { marginLeft: i === 0 ? 0 : -10, zIndex: 10 - i },
                  ]}
                >
                  <Avatar name={member.name} size={32} ring photoUri={member.avatar || undefined} />
                </View>
              ))}
              <View
                style={[
                  styles.stackedAvatarWrap,
                  styles.overflowAvatarWrap,
                  { marginLeft: -10, zIndex: 4 },
                ]}
              >
                <Text style={styles.overflowText}>
                  +{displayMembers.length > 5 ? displayMembers.length - 5 : 18}
                </Text>
              </View>
            </View>
            <Text style={styles.detailsMembersCount}>
              {currentCircle.memberCount || 24} members
            </Text>
          </View>

          {/* Description */}
          <Text style={styles.descriptionText}>
            {currentCircle.description || `Our class circle for ${currentCircle.name}. Share, connect and make memories!`}
          </Text>

          {/* Upload Memory Button matching exact reference */}
          <Pressable
            style={styles.uploadMemoryBtn}
            onPress={handlePickPhoto}
            accessibilityRole="button"
          >
            <Icon name="camera" size={18} color={colors.crust} />
            <Text style={styles.uploadMemoryBtnText}>Upload Memory</Text>
          </Pressable>
        </View>

        {/* Segmented Tabs: Memories | Members | Events */}
        <View style={styles.segmentedTabs}>
          {(['Memories', 'Members', 'Events'] as const).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.segmentedTab, isActive && styles.segmentedTabActive]}
              >
                <Text
                  style={[
                    styles.segmentedTabText,
                    isActive && styles.segmentedTabTextActive,
                  ]}
                >
                  {tab}
                </Text>
                {isActive && <View style={styles.activeTabLine} />}
              </Pressable>
            );
          })}
        </View>

        {/* Tab Content */}
        {activeTab === 'Memories' && (
          <View style={styles.memoriesFeedSection}>
            {isLoading ? (
              <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
            ) : (
              displayPosts.map((post) => (
                <View key={post.id} style={styles.feedCard}>
                  {/* Author Row */}
                  <View style={styles.feedAuthorRow}>
                    <Avatar name={post.authorName || 'Sarah'} size={38} ring photoUri={post.authorAvatar || undefined} />
                    <View style={styles.feedAuthorInfo}>
                      <Text style={styles.feedAuthorName}>{post.authorName || 'Sarah'}</Text>
                      <Text style={styles.feedTimestamp}>2h ago</Text>
                    </View>
                    <Text style={styles.optionsDot}>⋯</Text>
                  </View>

                  {/* Caption */}
                  {post.caption ? (
                    <Text style={styles.feedCaption}>{post.caption}</Text>
                  ) : null}

                  {/* Large Photo */}
                  <DoubleTapPhoto
                    uri={post.uri}
                    style={styles.feedImage}
                    borderRadius={radius.lg}
                    onSingleTap={() => router.push(`/post/${post.id}`)}
                    onDoubleTap={() => handleToggleLike(post.id)}
                  />

                  {/* Actions Row */}
                  <View style={styles.feedActionsRow}>
                    <Pressable
                      style={styles.feedActionItem}
                      onPress={() => handleToggleLike(post.id)}
                      hitSlop={8}
                    >
                      <Icon
                        name="heart"
                        size={18}
                        color={likedPosts[post.id] ? colors.accent : colors.error}
                      />
                      <Text
                        style={[
                          styles.feedActionCount,
                          likedPosts[post.id] && { color: colors.accent, fontWeight: '700' },
                        ]}
                      >
                        {likedPosts[post.id] ? 125 : 124}
                      </Text>
                    </Pressable>
                    <Pressable
                      style={styles.feedActionItem}
                      onPress={() => router.push(`/post/${post.id}`)}
                      hitSlop={8}
                    >
                      <Icon name="comment" size={18} color={colors.textSecondary} />
                      <Text style={styles.feedActionCount}>{post.commentCount || 12}</Text>
                    </Pressable>
                    <View style={{ flex: 1 }} />
                    <Icon name="bookmark" size={18} color={colors.textSecondary} />
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {activeTab === 'Members' && (
          <View style={styles.membersSection}>
            {isLoadingMembers ? (
              <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
            ) : circleMembers.length === 0 ? (
              <View style={styles.emptyFeed}>
                <Text style={styles.emptyFeedText}>No members found.</Text>
              </View>
            ) : (
              circleMembers.map((member) => (
                <View key={member.id} style={styles.memberListItem}>
                  <Avatar name={member.name} size={40} photoUri={member.avatar || undefined} />
                  <View style={styles.memberListInfo}>
                    <Text style={styles.memberListName}>{member.name}</Text>
                    <Text style={styles.memberListRole}>{member.role || 'Member'}</Text>
                  </View>
                  <Icon name="chevron-right" size={16} color={colors.textMuted} />
                </View>
              ))
            )}
          </View>
        )}

        {activeTab === 'Events' && (
          <View style={styles.eventsSection}>
            <View style={styles.eventCard}>
              <View style={styles.eventDateBadge}>
                <Text style={styles.eventDateMonth}>DEC</Text>
                <Text style={styles.eventDateDay}>15</Text>
              </View>
              <View style={styles.eventInfo}>
                <Text style={styles.eventTitle}>Class Graduation Photoshoot</Text>
                <Text style={styles.eventSubtitle}>Main Quad • 2:00 PM</Text>
              </View>
            </View>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Upload Modal */}
      <Modal
        visible={uploadModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setUploadModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Upload to {currentCircle.name}</Text>
              <Pressable onPress={() => setUploadModalVisible(false)} hitSlop={12}>
                <Icon name="close" size={20} color={colors.textPrimary} />
              </Pressable>
            </View>

            {selectedPhotoUri && (
              <Image
                source={{ uri: selectedPhotoUri }}
                style={styles.modalImagePreview}
                resizeMode="cover"
              />
            )}

            <TextInput
              value={uploadCaption}
              onChangeText={setUploadCaption}
              placeholder="Add a caption..."
              placeholderTextColor={colors.textMuted}
              style={styles.modalTextInput}
              multiline
            />

            <Pressable
              style={styles.modalSubmitBtn}
              onPress={handleUploadSubmit}
              disabled={isUploading}
            >
              {isUploading ? (
                <ActivityIndicator color={colors.crust} size="small" />
              ) : (
                <Text style={styles.modalSubmitBtnText}>Share to Circle</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors, isDark: boolean) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 14,
    },
    backButton: {
      padding: 6,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    rightIconBtn: {
      padding: 6,
    },
    listContent: {
      paddingHorizontal: 20,
      paddingBottom: 100,
      gap: 16,
    },
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      minHeight: 46,
      gap: 10,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      color: colors.textPrimary,
    },
    circlesList: {
      gap: 12,
    },
    emptyState: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 60,
      paddingHorizontal: 40,
      gap: 12,
    },
    emptyStateTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.textPrimary,
      marginTop: 8,
    },
    emptyStateText: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      lineHeight: 20,
    },
    circleItemCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 14,
    },
    circleItemAvatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    circleItemDetails: {
      flex: 1,
      gap: 3,
    },
    circleItemName: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    circleItemMembers: {
      fontSize: 13,
      color: colors.textMuted,
    },
    checkBadge: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    createCircleBtn: {
      width: '100%',
      height: 52,
      borderRadius: 14,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 12,
      ...(Platform.OS === 'web'
        ? ({
            boxShadow: isDark
              ? '0 6px 20px rgba(180, 190, 254, 0.3)'
              : '0 6px 20px rgba(114, 135, 253, 0.25)',
          } as any)
        : {
            shadowColor: colors.accent,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 4,
          }),
    },
    createCircleBtnText: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.crust,
    },

    // Details View Styles
    detailsContent: {
      paddingBottom: 100,
    },
    coverContainer: {
      width: '100%',
      height: 215,
      position: 'relative',
    },
    coverImage: {
      width: '100%',
      height: '100%',
    },
    coverOverlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0, 0, 0, 0.35)',
    },
    coverHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 10,
    },
    coverNavBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: 'rgba(0, 0, 0, 0.45)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    coverHeaderTitle: {
      flex: 1,
      textAlign: 'center',
      fontSize: 17,
      fontWeight: '700',
      color: '#FFFFFF',
      letterSpacing: -0.2,
      paddingHorizontal: 8,
    },
    circleInfoSection: {
      marginHorizontal: 16,
      marginTop: -24,
      backgroundColor: isDark ? colors.surface0 : colors.card,
      borderRadius: 20,
      padding: 18,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
      gap: 12,
      ...(Platform.OS === 'web'
        ? ({
            boxShadow: isDark
              ? '0 10px 28px rgba(0, 0, 0, 0.5)'
              : '0 8px 24px rgba(76, 79, 105, 0.1)',
          } as any)
        : {
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: isDark ? 0.4 : 0.08,
            shadowRadius: 14,
            elevation: 6,
          }),
    },
    detailsTitle: {
      fontSize: 22,
      fontWeight: '800',
      color: colors.textPrimary,
      letterSpacing: -0.4,
    },
    membersMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    detailsMembersCount: {
      fontSize: 14,
      color: colors.textSecondary,
      fontWeight: '600',
    },
    avatarStackRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    stackedAvatarWrap: {
      borderWidth: 2,
      borderColor: isDark ? colors.surface0 : colors.card,
      borderRadius: 999,
    },
    overflowAvatarWrap: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: isDark ? colors.surface1 : colors.backgroundSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    overflowText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    descriptionText: {
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 20,
    },
    uploadMemoryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: 13,
      marginTop: 6,
      ...(Platform.OS === 'web'
        ? ({
            boxShadow: isDark
              ? '0 6px 18px rgba(180, 190, 254, 0.4)'
              : '0 6px 18px rgba(114, 135, 253, 0.3)',
          } as any)
        : {
            shadowColor: colors.accent,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.35,
            shadowRadius: 8,
            elevation: 5,
          }),
    },
    uploadMemoryBtnText: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.crust,
    },
    segmentedTabs: {
      flexDirection: 'row',
      marginHorizontal: 16,
      marginTop: 18,
      marginBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)',
    },
    segmentedTab: {
      flex: 1,
      paddingVertical: 12,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    segmentedTabActive: {},
    activeTabLine: {
      position: 'absolute',
      bottom: -1,
      left: 14,
      right: 14,
      height: 2.5,
      backgroundColor: colors.accent,
      borderRadius: 2,
    },
    segmentedTabText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    segmentedTabTextActive: {
      color: colors.textPrimary,
      fontWeight: '700',
    },
    memoriesFeedSection: {
      paddingHorizontal: 20,
      gap: 20,
    },
    emptyFeed: {
      paddingVertical: 40,
      alignItems: 'center',
      gap: 12,
    },
    emptyFeedText: {
      fontSize: 14,
      color: colors.textMuted,
    },
    firstPhotoBtn: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.accent,
    },
    firstPhotoBtnText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.crust,
    },
    feedCard: {
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 12,
    },
    feedAuthorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    feedAuthorInfo: {
      flex: 1,
    },
    feedAuthorName: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    feedTimestamp: {
      fontSize: 11,
      color: colors.textMuted,
    },
    optionsDot: {
      fontSize: 18,
      color: colors.textMuted,
    },
    feedCaption: {
      fontSize: 14,
      color: colors.textPrimary,
      lineHeight: 20,
    },
    feedImage: {
      width: '100%',
      height: 220,
      borderRadius: 14,
    },
    feedActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      paddingTop: 4,
    },
    feedActionItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    feedActionCount: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    membersSection: {
      paddingHorizontal: 20,
      gap: 10,
    },
    memberListItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      padding: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    memberListInfo: {
      flex: 1,
    },
    memberListName: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    memberListRole: {
      fontSize: 12,
      color: colors.textMuted,
    },
    eventsSection: {
      paddingHorizontal: 20,
      gap: 12,
    },
    eventCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 14,
    },
    eventDateBadge: {
      width: 48,
      height: 48,
      borderRadius: 12,
      backgroundColor: isDark ? colors.surface1 : colors.backgroundSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    eventDateMonth: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.accent,
    },
    eventDateDay: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.textPrimary,
    },
    eventInfo: {
      flex: 1,
    },
    eventTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    eventSubtitle: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      gap: 16,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    modalImagePreview: {
      width: '100%',
      height: 200,
      borderRadius: 14,
    },
    modalTextInput: {
      backgroundColor: isDark ? colors.surface1 : colors.background,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      fontSize: 15,
      color: colors.textPrimary,
      minHeight: 80,
      textAlignVertical: 'top',
    },
    modalSubmitBtn: {
      height: 50,
      borderRadius: 14,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalSubmitBtnText: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.crust,
    },
  });
}
