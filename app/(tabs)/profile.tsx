import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import {
  Bookmark,
  Camera,
  Edit3,
  Gift,
  Heart,
  Image as ImageIcon,
  Lock,
  MapPin,
  MoreHorizontal,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Type,
  Users,
  X,
} from 'lucide-react-native';
import { CloseCircleModal } from '@/components/CloseCircleModal';
import { EffortCard } from '@/components/EffortCard';
import { EmptyState } from '@/components/EmptyState';
import { MemoryCard } from '@/components/MemoryCard';
import { MemoryVaultModal } from '@/components/MemoryVaultModal';
import { OnThisDayCard } from '@/components/OnThisDayCard';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { TealButton } from '@/components/TealButton';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth, isValidSocialPost } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

type ProfileTab = 'moments' | 'captured' | 'effort';

export default function ProfileScreen() {
  const { colors, isDark } = useTheme();
  const {
    user,
    posts,
    updateProfile,
    updateAvatar,
    updateBanner,
    refreshProfile,
    refreshPosts,
    todayMissYouSentCount,
    todayMissYouReceivedCount,
    onThisDayMemories,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<ProfileTab>('moments');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTab, setEditTab] = useState<'profile' | 'banner' | 'region'>('profile');
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  const [showCloseCircleModal, setShowCloseCircleModal] = useState(false);
  const [showVaultModal, setShowVaultModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [usernameInput, setUsernameInput] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [isPrivate, setIsPrivate] = useState(user?.isPrivate || false);

  const [draftBannerUri, setDraftBannerUri] = useState<string>(user?.bannerUrl || '');
  const [draftBannerText, setDraftBannerText] = useState<string>(user?.bannerText || '');
  const [draftBannerPosY, setDraftBannerPosY] = useState<number>(user?.bannerPositionY ?? 0.5);

  const [regionCountry, setRegionCountry] = useState<string>(user?.regionCountry || '');
  const [regionState, setRegionState] = useState<string>(user?.regionState || '');
  const [regionCity, setRegionCity] = useState<string>(user?.regionCity || '');
  const [regionArea, setRegionArea] = useState<string>(user?.regionArea || '');
  const [locationSharing, setLocationSharing] = useState<boolean>(Boolean(user?.locationSharingEnabled));

  useEffect(() => {
    refreshProfile?.();
    refreshPosts?.();
  }, [refreshProfile, refreshPosts]);

  const handleOpenEditModal = (initialTab: 'profile' | 'banner' | 'region' = 'profile') => {
    if (user) {
      setDisplayName(user.displayName || '');
      setUsernameInput(user.username || '');
      setBio(user.bio || '');
      setIsPrivate(user.isPrivate || false);
      setDraftBannerUri(user.bannerUrl || '');
      setDraftBannerText(user.bannerText || '');
      setDraftBannerPosY(typeof user.bannerPositionY === 'number' ? user.bannerPositionY : 0.5);
      setRegionCountry(user.regionCountry || '');
      setRegionState(user.regionState || '');
      setRegionCity(user.regionCity || '');
      setRegionArea(user.regionArea || '');
      setLocationSharing(Boolean(user.locationSharingEnabled));
    }
    setEditTab(initialTab);
    setShowEditModal(true);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refreshProfile?.(), refreshPosts?.()]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const myPosts = posts.filter(
    (p) => isValidSocialPost(p) && (p.userId === user?.id || p.user.id === user?.id)
  );

  const handlePickImage = async () => {
    setShowPhotoOptions(false);
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.25,
        base64: true,
      });
      if (!res.canceled && res.assets && res.assets[0]) {
        const asset = res.assets[0];
        const avatarUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        await updateAvatar(avatarUri);
      }
    } catch (e) {
      console.warn('Image picker error', e);
    }
  };

  const handleTakePhoto = async () => {
    setShowPhotoOptions(false);
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') return;
      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.25,
        base64: true,
      });
      if (!res.canceled && res.assets && res.assets[0]) {
        const asset = res.assets[0];
        const avatarUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        await updateAvatar(avatarUri);
      }
    } catch (e) {
      console.warn('Camera error', e);
    }
  };

  const handleRemovePhoto = async () => {
    setShowPhotoOptions(false);
    await updateAvatar(null);
  };

  const handlePickBannerImage = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 7],
        quality: 0.65,
        base64: true,
      });
      if (!res.canceled && res.assets && res.assets[0]) {
        const asset = res.assets[0];
        const uri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        setDraftBannerUri(uri);
      }
    } catch {
      Alert.alert('Banner Picker', 'Could not open photo library.');
    }
  };

  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    try {
      const cleanHandle = usernameInput
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 24);

      await updateProfile({
        displayName: displayName.trim() || user?.displayName || 'Afford Member',
        username: cleanHandle || user?.username,
        bio: bio.trim(),
        isPrivate,
        regionCountry: regionCountry.trim(),
        regionState: regionState.trim(),
        regionCity: regionCity.trim(),
        regionArea: regionArea.trim(),
        locationSharingEnabled: locationSharing,
      });

      await updateBanner(
        draftBannerUri ? draftBannerUri : null,
        draftBannerText.trim(),
        draftBannerPosY
      );

      setShowEditModal(false);
    } catch {
      Alert.alert('Save Error', 'Could not save profile updates. Please try again.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const latestCoverUri =
    user?.bannerUrl ||
    myPosts.find(
      (p) =>
        p.mediaType === 'image' &&
        Boolean(p.mediaUrl) &&
        !(Platform.OS === 'web' && p.mediaUrl.startsWith('file://'))
    )?.mediaUrl;
  const activeBannerPosY = typeof user?.bannerPositionY === 'number' ? user.bannerPositionY : 0.5;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      {/* Reference Screen 4 Profile Header: Left icon | Centered Name | ••• */}
      <View style={styles.topNavBar}>
        <TouchableOpacity
          onPress={() => router.push('/settings')}
          style={styles.topNavBtn}
          accessibilityRole="button"
          accessibilityLabel="Settings"
        >
          <Settings size={21} color={colors.text} />
        </TouchableOpacity>

        <Text style={[styles.topNavTitle, { color: colors.text }]} numberOfLines={1}>
          {user?.displayName || 'Profile'}
        </Text>

        <TouchableOpacity
          onPress={() => router.push('/business')}
          style={styles.topNavBtn}
          accessibilityRole="button"
          accessibilityLabel="Afford Business & Tools"
        >
          <MoreHorizontal size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.tint}
            colors={[colors.tint]}
          />
        }
      >
        {/* Minimal Open Profile Hero Section with Customizable Banner */}
        <View style={styles.profileHeroWrap}>
          {/* Rounded Cover Banner */}
          <TouchableOpacity
            activeOpacity={0.92}
            onPress={() => handleOpenEditModal('banner')}
            style={[styles.coverBannerWrap, { borderColor: colors.border }]}
            accessibilityRole="button"
            accessibilityLabel="Customize profile banner"
          >
            {latestCoverUri ? (
              <Image
                source={{ uri: latestCoverUri }}
                style={[
                  styles.coverBannerPositioned,
                  { top: -(activeBannerPosY * 72) },
                ]}
                resizeMode="cover"
              />
            ) : (
              <LinearGradient
                colors={isDark ? ['#181B20', '#232830'] : ['#F3F4F6', '#E5E7EB']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.coverBanner}
              />
            )}
            <LinearGradient
              colors={
                latestCoverUri
                  ? ['rgba(0,0,0,0.08)', 'rgba(0,0,0,0.48)']
                  : ['transparent', 'transparent']
              }
              style={styles.coverOverlay}
            />

            {user?.bannerText ? (
              <View style={styles.bannerMessageWrap}>
                <Text
                  style={[
                    styles.bannerMessageText,
                    { color: latestCoverUri ? '#FFFFFF' : colors.text },
                  ]}
                  numberOfLines={2}
                >
                  {user.bannerText}
                </Text>
              </View>
            ) : null}

            <View
              style={[
                styles.editBannerChip,
                {
                  backgroundColor: latestCoverUri
                    ? 'rgba(17, 24, 39, 0.72)'
                    : colors.card,
                  borderColor: latestCoverUri ? 'rgba(255,255,255,0.22)' : colors.border,
                },
              ]}
            >
              <Edit3 size={11} color={latestCoverUri ? '#FFFFFF' : colors.text} />
              <Text
                style={[
                  styles.editBannerChipText,
                  { color: latestCoverUri ? '#FFFFFF' : colors.text },
                ]}
              >
                Edit Banner
              </Text>
            </View>
          </TouchableOpacity>

          {/* Overlapping Avatar + Right Action Pills */}
          <View style={styles.avatarAndActionsRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setShowPhotoOptions(true)}
              style={styles.avatarOverlapWrap}
              accessibilityRole="button"
              accessibilityLabel="Change profile picture"
            >
              <ProfileAvatar
                uri={user?.avatarUrl}
                name={user?.displayName || user?.username || 'Member'}
                size={86}
                borderColor={colors.background}
              />
              <View
                style={[
                  styles.cameraBadge,
                  { backgroundColor: colors.tint, borderColor: colors.background },
                ]}
              >
                <Camera size={12} color="#FFFFFF" />
              </View>
              {user?.isPrivate && (
                <View
                  style={[
                    styles.privateBadge,
                    { backgroundColor: colors.tint, borderColor: colors.background },
                  ]}
                >
                  <Lock size={10} color="#FFFFFF" />
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.headerActionPills}>
              <TouchableOpacity
                onPress={() => handleOpenEditModal('profile')}
                style={[
                  styles.editPillBtn,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderWidth: 1,
                  },
                ]}
              >
                <Edit3
                  size={13}
                  color={colors.text}
                />
                <Text
                  style={[
                    styles.editPillText,
                    { color: colors.text },
                  ]}
                >
                  Edit Profile
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.push('/business')}
                style={[
                  styles.effortQuickBtn,
                  { backgroundColor: colors.mint, borderColor: colors.border },
                ]}
                accessibilityLabel="Afford Business & Rewards"
              >
                <Gift size={16} color={colors.tint} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Identity & Bio */}
          <View style={styles.identitySection}>
            <View style={styles.nameRow}>
              <Text style={[styles.displayName, { color: colors.text }]}>
                {user?.displayName || 'Afford Member'}
              </Text>
              {user?.isVerified && <ShieldCheck size={16} color={colors.tint} />}
            </View>
            <Text style={[styles.handleText, { color: colors.textSecondary }]}>
              @{user?.username || 'member'}
            </Text>
            {user?.bio ? (
              <Text style={[styles.bioText, { color: colors.text }]}>{user.bio}</Text>
            ) : (
              <Text
                style={[
                  styles.bioText,
                  { color: colors.textSecondary, fontStyle: 'italic' },
                ]}
              >
                No bio yet. Tap Edit Profile to share a note about yourself.
              </Text>
            )}
            {user?.locationSharingEnabled && (user?.regionCity || user?.regionState || user?.regionCountry) ? (
              <View style={styles.profileRegionRow}>
                <MapPin size={12} color={colors.textSecondary} />
                <Text style={[styles.profileRegionText, { color: colors.textSecondary }]}>
                  {[user.regionArea, user.regionCity, user.regionState, user.regionCountry]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            ) : null}
          </View>

          {/* 3-Column Stats (Posts / Followers / Following) */}
          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {myPosts.length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Posts
              </Text>
            </View>

            <View style={styles.statCol}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {user?.followersCount ?? 0}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Followers
              </Text>
            </View>

            <View style={styles.statCol}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {user?.followingCount ?? 0}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Following
              </Text>
            </View>
          </View>

          {/* Miss You Signals Mint Summary */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push('/miss-you-history')}
            style={[
              styles.missYouSummaryRow,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.counterItem}>
              <View style={[styles.counterIconWrap, { backgroundColor: colors.tint }]}>
                <Heart size={13} color="#FFFFFF" fill="#FFFFFF" />
              </View>
              <View>
                <View style={styles.counterNumberRow}>
                  <Text style={[styles.counterNumber, { color: colors.text }]}>
                    {user?.missYouSentCount ?? 0}
                  </Text>
                  {todayMissYouSentCount > 0 && (
                    <View style={[styles.counterTodayChip, { backgroundColor: colors.mint }]}>
                      <Text style={[styles.counterTodayChipText, { color: colors.tint }]}>
                        +{todayMissYouSentCount}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.counterLabel, { color: colors.textSecondary }]}>
                  Miss Yous Sent
                </Text>
              </View>
            </View>

            <View style={[styles.counterDivider, { backgroundColor: colors.border }]} />

            <View style={styles.counterItem}>
              <View style={[styles.counterIconWrap, { backgroundColor: colors.mint }]}>
                <Heart size={13} color={colors.tint} fill={colors.tint} />
              </View>
              <View>
                <View style={styles.counterNumberRow}>
                  <Text style={[styles.counterNumber, { color: colors.text }]}>
                    {user?.missYouReceivedCount ?? 0}
                  </Text>
                  {todayMissYouReceivedCount > 0 && (
                    <View style={[styles.counterTodayChip, { backgroundColor: colors.mint }]}>
                      <Text style={[styles.counterTodayChipText, { color: colors.tint }]}>
                        +{todayMissYouReceivedCount}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.counterLabel, { color: colors.textSecondary }]}>
                  Received
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Reference Underline Tabs: Moments | Captured | Effort */}
        <View style={[styles.tabsBar, { borderBottomColor: colors.border }]}>
          {(
            [
              { key: 'moments', label: 'Moments' },
              { key: 'captured', label: 'Captured' },
              { key: 'effort', label: 'Effort' },
            ] as { key: ProfileTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[
                  styles.tabHeaderItem,
                  active && [styles.activeTabHeader, { borderBottomColor: colors.tint }],
                ]}
              >
                <Text
                  style={[
                    styles.tabHeaderText,
                    { color: active ? colors.tint : colors.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tab Content */}
        {activeTab === 'moments' ? (
          <View style={styles.tabContentWrap}>
            {onThisDayMemories &&
              onThisDayMemories.length > 0 &&
              user?.id &&
              onThisDayMemories.some((m) => m.user?.id === user.id) && (
                <View style={{ marginBottom: 14 }}>
                  <OnThisDayCard
                    memory={onThisDayMemories.find((m) => m.user?.id === user.id)!}
                  />
                </View>
              )}

            {myPosts.length > 0 ? (
              <View style={styles.gridContainer}>
                {myPosts.map((item) => (
                  <MemoryCard
                    key={item.id}
                    post={item}
                    onPress={() => router.push('/(tabs)')}
                    style={styles.gridItem}
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                icon={<Sparkles size={24} color={colors.tint} />}
                title="No memories shared yet"
                subtitle="Capture photos & videos to build your personal memory collection."
                actionLabel="Create Memory"
                onAction={() => router.push('/(tabs)/create')}
              />
            )}
          </View>
        ) : activeTab === 'captured' ? (
          <View style={styles.vaultContainer}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setShowVaultModal(true)}
              style={[
                styles.featureCard,
                { backgroundColor: colors.card, borderColor: colors.border },
                isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
              ]}
            >
              <View style={[styles.featureIconCircle, { backgroundColor: colors.mint }]}>
                <Bookmark size={22} color={colors.tint} />
              </View>
              <Text style={[styles.featureTitle, { color: colors.text }]}>
                Shared Memory Vault
              </Text>
              <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>
                Browse your saved close-circle & shared memories in one sanctuary.
              </Text>
              <View style={[styles.actionPill, { backgroundColor: colors.tint }]}>
                <Text style={styles.actionPillText}>Open Vault →</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setShowCloseCircleModal(true)}
              style={[
                styles.featureCard,
                { backgroundColor: colors.card, borderColor: colors.border },
                isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
              ]}
            >
              <View style={[styles.featureIconCircle, { backgroundColor: colors.mint }]}>
                <Users size={22} color={colors.tint} />
              </View>
              <Text style={[styles.featureTitle, { color: colors.text }]}>
                Close Circle
              </Text>
              <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>
                Choose who gets access to your private Close Circle posts and stories.
              </Text>
              <View style={[styles.actionPill, { backgroundColor: colors.mint }]}>
                <Text
                  style={[
                    styles.actionPillText,
                    { color: isDark ? BrandColors.darkMintAccent : BrandColors.deepTeal },
                  ]}
                >
                  Manage Circle →
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.effortTabWrap}>
            <EffortCard initialTab="effort" showSubTabs />
          </View>
        )}
      </ScrollView>

      {/* Upgraded Edit Profile / Banner / Region Modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Customize Profile
              </Text>
              <TouchableOpacity
                onPress={() => setShowEditModal(false)}
                style={[styles.closeCircleBtn, { backgroundColor: colors.inputBackground }]}
              >
                <X size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Clean Sub-Tabs inside Editor: Profile | Banner | Region */}
            <View
              style={[
                styles.editSubTabs,
                { backgroundColor: colors.inputBackground, borderColor: colors.border },
              ]}
            >
              {(
                [
                  { key: 'profile', label: 'Profile' },
                  { key: 'banner', label: 'Banner' },
                  { key: 'region', label: 'Region' },
                ] as { key: 'profile' | 'banner' | 'region'; label: string }[]
              ).map((tab) => {
                const active = editTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    onPress={() => setEditTab(tab.key)}
                    style={[
                      styles.editSubTabBtn,
                      active && { backgroundColor: colors.primaryBtnBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.editSubTabText,
                        { color: active ? colors.primaryBtnText : colors.textSecondary },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
              {editTab === 'profile' ? (
                <>
                  <View style={styles.editAvatarSection}>
                    <TouchableOpacity
                      onPress={() => setShowPhotoOptions(true)}
                      style={styles.editAvatarWrapper}
                    >
                      <ProfileAvatar
                        uri={user?.avatarUrl}
                        name={user?.displayName || user?.username || 'U'}
                        size={84}
                        showRing
                      />
                      <View
                        style={[
                          styles.editAvatarCameraBtn,
                          { backgroundColor: colors.primaryBtnBg, borderColor: colors.card },
                        ]}
                      >
                        <Camera size={14} color={colors.primaryBtnText} />
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setShowPhotoOptions(true)}
                      style={styles.changePhotoBtn}
                    >
                      <Text style={[styles.changePhotoText, { color: colors.text }]}>
                        Change Profile Photo
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={[styles.formLabel, { color: colors.textSecondary }]}>
                    Display Name
                  </Text>
                  <TextInput
                    value={displayName}
                    onChangeText={setDisplayName}
                    style={[
                      styles.formInput,
                      {
                        backgroundColor: colors.inputBackground,
                        color: colors.text,
                        borderColor: colors.border,
                      },
                    ]}
                  />

                  <Text style={[styles.formLabel, { color: colors.textSecondary }]}>
                    Username (@handle)
                  </Text>
                  <TextInput
                    value={usernameInput}
                    onChangeText={setUsernameInput}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[
                      styles.formInput,
                      {
                        backgroundColor: colors.inputBackground,
                        color: colors.text,
                        borderColor: colors.border,
                      },
                    ]}
                  />

                  <Text style={[styles.formLabel, { color: colors.textSecondary }]}>
                    Bio
                  </Text>
                  <TextInput
                    value={bio}
                    onChangeText={setBio}
                    multiline
                    style={[
                      styles.formInput,
                      {
                        backgroundColor: colors.inputBackground,
                        color: colors.text,
                        borderColor: colors.border,
                        minHeight: 74,
                      },
                    ]}
                  />

                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.switchTitle, { color: colors.text }]}>
                        Private Account
                      </Text>
                      <Text style={[styles.switchDesc, { color: colors.textSecondary }]}>
                        Only approved friends can see your memories and gestures.
                      </Text>
                    </View>
                    <Switch
                      value={isPrivate}
                      onValueChange={setIsPrivate}
                      trackColor={{ false: colors.border, true: colors.primaryBtnBg }}
                    />
                  </View>
                </>
              ) : editTab === 'banner' ? (
                <>
                  <Text style={[styles.formLabel, { color: colors.textSecondary }]}>
                    Live Banner Preview
                  </Text>
                  <View
                    style={[
                      styles.coverBannerWrap,
                      { marginHorizontal: 0, borderColor: colors.border, marginBottom: 12 },
                    ]}
                  >
                    {draftBannerUri ? (
                      <Image
                        source={{ uri: draftBannerUri }}
                        style={[
                          styles.coverBannerPositioned,
                          { top: -(draftBannerPosY * 72) },
                        ]}
                        resizeMode="cover"
                      />
                    ) : (
                      <LinearGradient
                        colors={isDark ? ['#181B20', '#232830'] : ['#F3F4F6', '#E5E7EB']}
                        style={styles.coverBanner}
                      />
                    )}
                    <LinearGradient
                      colors={
                        draftBannerUri
                          ? ['rgba(0,0,0,0.08)', 'rgba(0,0,0,0.48)']
                          : ['transparent', 'transparent']
                      }
                      style={styles.coverOverlay}
                    />
                    {draftBannerText ? (
                      <View style={styles.bannerMessageWrap}>
                        <Text
                          style={[
                            styles.bannerMessageText,
                            { color: draftBannerUri ? '#FFFFFF' : colors.text },
                          ]}
                          numberOfLines={2}
                        >
                          {draftBannerText}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.bannerControlsRow}>
                    <TouchableOpacity
                      onPress={handlePickBannerImage}
                      style={[
                        styles.bannerCtrlBtn,
                        { backgroundColor: colors.inputBackground, borderColor: colors.border },
                      ]}
                    >
                      <ImageIcon size={15} color={colors.text} />
                      <Text style={[styles.bannerCtrlText, { color: colors.text }]}>
                        {draftBannerUri ? 'Change Image' : 'Upload Banner Image'}
                      </Text>
                    </TouchableOpacity>

                    {draftBannerUri ? (
                      <TouchableOpacity
                        onPress={() => setDraftBannerUri('')}
                        style={[
                          styles.bannerCtrlBtn,
                          { backgroundColor: colors.inputBackground, borderColor: colors.border },
                        ]}
                      >
                        <Trash2 size={15} color="#EF4444" />
                        <Text style={[styles.bannerCtrlText, { color: '#EF4444' }]}>Remove</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  <Text style={[styles.formLabel, { color: colors.textSecondary }]}>
                    Banner Message / Personal Note
                  </Text>
                  <View
                    style={[
                      styles.bannerTextInputWrap,
                      { backgroundColor: colors.inputBackground, borderColor: colors.border },
                    ]}
                  >
                    <Type size={16} color={colors.textSecondary} />
                    <TextInput
                      value={draftBannerText}
                      onChangeText={setDraftBannerText}
                      placeholder="Write a personal quote or note on your banner..."
                      placeholderTextColor={colors.textMuted}
                      maxLength={80}
                      style={{ flex: 1, color: colors.text, fontSize: 14 }}
                    />
                  </View>

                  <Text style={[styles.formLabel, { color: colors.textSecondary }]}>
                    Banner Focal Position
                  </Text>
                  <View style={styles.posButtonsRow}>
                    {(
                      [
                        { label: 'Top', val: 0 },
                        { label: 'Center', val: 0.5 },
                        { label: 'Bottom', val: 1 },
                      ] as { label: string; val: number }[]
                    ).map((pos) => {
                      const active = Math.abs(draftBannerPosY - pos.val) < 0.1;
                      return (
                        <TouchableOpacity
                          key={pos.label}
                          onPress={() => setDraftBannerPosY(pos.val)}
                          style={[
                            styles.posBtn,
                            {
                              backgroundColor: active ? colors.primaryBtnBg : colors.inputBackground,
                              borderColor: active ? colors.primaryBtnBg : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.posBtnText,
                              { color: active ? colors.primaryBtnText : colors.text },
                            ]}
                          >
                            {pos.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.switchTitle, { color: colors.text }]}>
                        Share General Region
                      </Text>
                      <Text style={[styles.switchDesc, { color: colors.textSecondary }]}>
                        Optional city/area discovery. Never exposes GPS coordinates.
                      </Text>
                    </View>
                    <Switch
                      value={locationSharing}
                      onValueChange={setLocationSharing}
                      trackColor={{ false: colors.border, true: colors.primaryBtnBg }}
                    />
                  </View>

                  <Text style={[styles.formLabel, { color: colors.textSecondary }]}>Country</Text>
                  <TextInput
                    value={regionCountry}
                    onChangeText={setRegionCountry}
                    placeholder="e.g. India"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.formInput,
                      {
                        backgroundColor: colors.inputBackground,
                        color: colors.text,
                        borderColor: colors.border,
                      },
                    ]}
                  />

                  <Text style={[styles.formLabel, { color: colors.textSecondary }]}>State</Text>
                  <TextInput
                    value={regionState}
                    onChangeText={setRegionState}
                    placeholder="e.g. Telangana"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.formInput,
                      {
                        backgroundColor: colors.inputBackground,
                        color: colors.text,
                        borderColor: colors.border,
                      },
                    ]}
                  />

                  <Text style={[styles.formLabel, { color: colors.textSecondary }]}>City</Text>
                  <TextInput
                    value={regionCity}
                    onChangeText={setRegionCity}
                    placeholder="e.g. Hyderabad"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.formInput,
                      {
                        backgroundColor: colors.inputBackground,
                        color: colors.text,
                        borderColor: colors.border,
                      },
                    ]}
                  />

                  <Text style={[styles.formLabel, { color: colors.textSecondary }]}>Local Area</Text>
                  <TextInput
                    value={regionArea}
                    onChangeText={setRegionArea}
                    placeholder="e.g. Kukatpally"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.formInput,
                      {
                        backgroundColor: colors.inputBackground,
                        color: colors.text,
                        borderColor: colors.border,
                      },
                    ]}
                  />
                </>
              )}

              <TealButton
                title={isSavingProfile ? 'Saving...' : 'Save Changes'}
                onPress={handleSaveProfile}
                loading={isSavingProfile}
                fullWidth
                size="lg"
                style={{ marginTop: 22, marginBottom: 28 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <CloseCircleModal
        visible={showCloseCircleModal}
        onClose={() => setShowCloseCircleModal(false)}
      />

      <MemoryVaultModal
        visible={showVaultModal}
        onClose={() => setShowVaultModal(false)}
      />

      {/* Profile Photo Actions Sheet */}
      <Modal
        visible={showPhotoOptions}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPhotoOptions(false)}
      >
        <TouchableOpacity
          style={styles.photoModalOverlay}
          activeOpacity={1}
          onPress={() => setShowPhotoOptions(false)}
        >
          <View
            style={[
              styles.photoOptionsSheet,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.photoOptionsIndicator} />
            <Text style={[styles.photoOptionsTitle, { color: colors.text }]}>
              Profile Picture
            </Text>
            <Text style={[styles.photoOptionsSubtitle, { color: colors.textSecondary }]}>
              Update your photo across your profile, discover, and messages
            </Text>

            <TouchableOpacity
              style={[styles.photoOptionItem, { borderBottomColor: colors.border }]}
              onPress={handlePickImage}
            >
              <View style={[styles.photoOptionIconCircle, { backgroundColor: colors.mint }]}>
                <ImageIcon size={20} color={colors.tint} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.photoOptionText, { color: colors.text }]}>
                  Choose from Gallery
                </Text>
                <Text style={[styles.photoOptionSubtext, { color: colors.textSecondary }]}>
                  Select a photo from your camera roll
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.photoOptionItem, { borderBottomColor: colors.border }]}
              onPress={handleTakePhoto}
            >
              <View style={[styles.photoOptionIconCircle, { backgroundColor: colors.mint }]}>
                <Camera size={20} color={colors.tint} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.photoOptionText, { color: colors.text }]}>
                  Take Photo
                </Text>
                <Text style={[styles.photoOptionSubtext, { color: colors.textSecondary }]}>
                  Use your camera for a new picture
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.photoOptionItem, { borderBottomColor: colors.border }]}
              onPress={handleRemovePhoto}
            >
              <View
                style={[
                  styles.photoOptionIconCircle,
                  { backgroundColor: 'rgba(239, 68, 68, 0.1)' },
                ]}
              >
                <Trash2 size={20} color="#EF4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.photoOptionText, { color: '#EF4444' }]}>
                  Remove Current Photo
                </Text>
                <Text style={[styles.photoOptionSubtext, { color: colors.textSecondary }]}>
                  Reset to default initial avatar
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.photoOptionCancelBtn,
                { backgroundColor: colors.inputBackground, borderColor: colors.border },
              ]}
              onPress={() => setShowPhotoOptions(false)}
            >
              <Text style={[styles.photoOptionCancelText, { color: colors.text }]}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topNavBar: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  topNavBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topNavTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    flex: 1,
    textAlign: 'center',
  },
  container: {
    paddingBottom: 96,
  },
  profileHeroWrap: {
    paddingBottom: 12,
  },
  coverBannerWrap: {
    marginHorizontal: 16,
    height: 136,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  coverBanner: {
    height: '100%',
    width: '100%',
  },
  coverBannerPositioned: {
    position: 'absolute',
    left: 0,
    right: 0,
    width: '100%',
    height: 208,
  },
  bannerMessageWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
  },
  bannerMessageText: {
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  editBannerChip: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  editBannerChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  profileRegionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  profileRegionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  editSubTabs: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 3,
    marginBottom: 14,
  },
  editSubTabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  editSubTabText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  bannerControlsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  bannerCtrlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerCtrlText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  bannerTextInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  posButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  posBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  posBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  coverOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  avatarAndActionsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginTop: -44,
  },
  avatarOverlapWrap: {
    position: 'relative',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privateBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActionPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  editPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  editPillText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  effortQuickBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identitySection: {
    paddingHorizontal: 16,
    marginTop: 10,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  displayName: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  handleText: {
    fontSize: 13,
    fontWeight: '500',
  },
  bioText: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 6,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 14,
    paddingTop: 10,
    marginHorizontal: 16,
  },
  statCol: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 11.5,
    marginTop: 2,
    fontWeight: '600',
  },
  missYouSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginHorizontal: 16,
    marginTop: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  counterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  counterIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  counterNumber: {
    fontSize: 15,
    fontWeight: '900',
  },
  counterTodayChip: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  counterTodayChipText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  counterLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  counterDivider: {
    width: 1,
    height: 24,
  },
  tabsBar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
  },
  tabHeaderItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  activeTabHeader: {
    borderBottomWidth: 2.5,
  },
  tabHeaderText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  tabContentWrap: {
    paddingTop: 14,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 8,
  },
  gridItem: {
    width: '48.8%',
    aspectRatio: 1.18,
  },
  vaultContainer: {
    padding: 16,
    gap: 12,
  },
  featureCard: {
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  featureIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  featureDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  actionPill: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    marginTop: 4,
  },
  actionPillText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  effortTabWrap: {
    padding: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 26, 27, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    height: '78%',
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
  },
  closeCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalForm: {
    flex: 1,
  },
  editAvatarSection: {
    alignItems: 'center',
    marginBottom: 18,
    gap: 8,
  },
  editAvatarWrapper: {
    position: 'relative',
  },
  editAvatarCameraBtn: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhotoBtn: {
    paddingVertical: 4,
  },
  changePhotoText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: 10,
  },
  formInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 18,
  },
  switchTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  switchDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  photoModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 26, 27, 0.65)',
    justifyContent: 'flex-end',
  },
  photoOptionsSheet: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    padding: 20,
    paddingBottom: 28,
  },
  photoOptionsIndicator: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(113, 133, 130, 0.35)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  photoOptionsTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  photoOptionsSubtitle: {
    fontSize: 12.5,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  photoOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  photoOptionIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoOptionText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  photoOptionSubtext: {
    fontSize: 12,
    marginTop: 1,
  },
  photoOptionCancelBtn: {
    marginTop: 14,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  photoOptionCancelText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
