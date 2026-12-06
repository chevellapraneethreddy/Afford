import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import {
  ArrowLeft,
  Camera,
  Database,
  Flame,
  Heart,
  Image as ImageIcon,
  Lock,
  LogOut,
  Monitor,
  Moon,
  ShieldAlert,
  Sun,
  Trash2,
  UserX,
} from 'lucide-react-native';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

export default function SettingsScreen() {
  const { colors, isDark, themeMode, setThemeMode } = useTheme();
  const { user, isConfigured, signOut, updateProfile, updateAvatar } = useAuth();

  const [isPrivate, setIsPrivate] = useState(user?.isPrivate || false);
  const [missYouNotifs, setMissYouNotifs] = useState(
    user?.missYouNotificationsEnabled ?? true
  );
  const [streakNotifs, setStreakNotifs] = useState(
    user?.streakNotificationsEnabled ?? true
  );

  const handlePickPhoto = async () => {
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
        Alert.alert('Success', 'Profile picture updated successfully!');
      }
    } catch (e) {
      console.warn('Image picker error', e);
    }
  };

  const handleTakeNewPhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Needed',
          'Camera permission is required to take a new profile photo.'
        );
        return;
      }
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
        Alert.alert('Success', 'Profile picture updated successfully!');
      }
    } catch (e) {
      console.warn('Camera error', e);
    }
  };

  const handleRemoveProfilePhoto = () => {
    Alert.alert(
      'Remove Photo',
      'Are you sure you want to remove your profile picture?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await updateAvatar(null);
            Alert.alert('Updated', 'Profile picture reset to default avatar.');
          },
        },
      ]
    );
  };

  const handleTogglePrivate = (val: boolean) => {
    setIsPrivate(val);
    updateProfile({ isPrivate: val });
  };

  const handleToggleMissYouNotifs = (val: boolean) => {
    setMissYouNotifs(val);
    updateProfile({ missYouNotificationsEnabled: val });
  };

  const handleToggleStreakNotifs = (val: boolean) => {
    setStreakNotifs(val);
    updateProfile({ streakNotificationsEnabled: val });
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of AFFORD?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <ArrowLeft size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Settings & Privacy
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Backend Status */}
        <View
          style={[
            styles.statusCard,
            { backgroundColor: colors.card, borderColor: colors.border },
            isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
          ]}
        >
          <View style={styles.statusRow}>
            <View style={[styles.statusIconWrap, { backgroundColor: colors.mint }]}>
              <Database size={16} color={colors.tint} />
            </View>
            <Text style={[styles.statusTitle, { color: colors.text }]}>
              {isConfigured
                ? 'Connected to Supabase PostgreSQL'
                : 'Local Persistence Mode'}
            </Text>
          </View>
          <Text style={[styles.statusDesc, { color: colors.textSecondary }]}>
            {isConfigured
              ? 'Your profile, memories, and messages sync live with your Supabase backend.'
              : 'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to connect.'}
          </Text>
        </View>

        {/* Profile Settings */}
        <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
          PROFILE SETTINGS
        </Text>
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.card, borderColor: colors.border },
            isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
          ]}
        >
          <View style={styles.profileSummaryRow}>
            <ProfileAvatar
              uri={user?.avatarUrl}
              name={user?.displayName || user?.username || 'A'}
              size={56}
              showRing
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.profileDisplayName, { color: colors.text }]}>
                {user?.displayName || 'Your Profile'}
              </Text>
              <Text style={[styles.profileHandle, { color: colors.textSecondary }]}>
                @{user?.username || 'member'}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { marginLeft: 0, backgroundColor: colors.border }]} />

          <View style={styles.photoActionsRow}>
            <TouchableOpacity
              style={[
                styles.photoActionBtn,
                { backgroundColor: colors.lightMint, borderColor: colors.border },
              ]}
              onPress={handlePickPhoto}
            >
              <ImageIcon size={15} color={colors.tint} />
              <Text style={[styles.photoActionText, { color: colors.text }]}>
                Gallery
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.photoActionBtn,
                { backgroundColor: colors.lightMint, borderColor: colors.border },
              ]}
              onPress={handleTakeNewPhoto}
            >
              <Camera size={15} color={colors.tint} />
              <Text style={[styles.photoActionText, { color: colors.text }]}>
                Camera
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.photoActionBtn,
                {
                  backgroundColor: 'rgba(239, 68, 68, 0.08)',
                  borderColor: 'rgba(239, 68, 68, 0.25)',
                },
              ]}
              onPress={handleRemoveProfilePhoto}
            >
              <Trash2 size={15} color="#EF4444" />
              <Text style={[styles.photoActionText, { color: '#EF4444' }]}>
                Remove
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Appearance: Light, Dark & System */}
        <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
          APPEARANCE
        </Text>
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.card, borderColor: colors.border },
            isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
          ]}
        >
          <View style={styles.themeSelectorRow}>
            {(
              [
                { key: 'light', label: 'Light', Icon: Sun },
                { key: 'dark', label: 'Dark', Icon: Moon },
                { key: 'system', label: 'System', Icon: Monitor },
              ] as const
            ).map(({ key, label, Icon }) => {
              const active = themeMode === key;
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => setThemeMode(key)}
                  style={[
                    styles.themeBtn,
                    {
                      backgroundColor: active ? colors.primaryBtnBg : colors.inputBackground,
                      borderColor: active ? colors.primaryBtnBg : colors.border,
                    },
                  ]}
                >
                  <Icon
                    size={17}
                    color={active ? colors.primaryBtnText : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.themeBtnText,
                      {
                        color: active ? colors.primaryBtnText : colors.text,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Privacy Controls */}
        <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
          PRIVACY & SECURITY
        </Text>
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.card, borderColor: colors.border },
            isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
          ]}
        >
          <View style={styles.settingRow}>
            <View style={[styles.settingIcon, { backgroundColor: colors.lightMint }]}>
              <Lock size={17} color={colors.tint} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                Private Account
              </Text>
              <Text style={[styles.settingSubtitle, { color: colors.textSecondary }]}>
                Only approved friends can view your memories and stories.
              </Text>
            </View>
            <Switch
              value={isPrivate}
              onValueChange={handleTogglePrivate}
              trackColor={{ false: colors.border, true: colors.tint }}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <TouchableOpacity
            onPress={() =>
              Alert.alert('Blocked Users', 'You currently have no blocked users.')
            }
            style={styles.settingRow}
          >
            <View style={[styles.settingIcon, { backgroundColor: colors.lightMint }]}>
              <UserX size={17} color={colors.tint} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                Blocked Users
              </Text>
              <Text style={[styles.settingSubtitle, { color: colors.textSecondary }]}>
                Manage users you have restricted.
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Notifications */}
        <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
          NOTIFICATIONS & GESTURES
        </Text>
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.card, borderColor: colors.border },
            isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
          ]}
        >
          <View style={styles.settingRow}>
            <View style={[styles.settingIcon, { backgroundColor: colors.lightMint }]}>
              <Heart size={17} color={colors.tint} fill={colors.tint} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                Miss You Notifications
              </Text>
              <Text style={[styles.settingSubtitle, { color: colors.textSecondary }]}>
                Get notified when friends send you a Miss You signal.
              </Text>
            </View>
            <Switch
              value={missYouNotifs}
              onValueChange={handleToggleMissYouNotifs}
              trackColor={{ false: colors.border, true: colors.tint }}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.settingRow}>
            <View style={[styles.settingIcon, { backgroundColor: colors.lightMint }]}>
              <Flame size={17} color="#F59E0B" />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                Streak Expiry Alerts
              </Text>
              <Text style={[styles.settingSubtitle, { color: colors.textSecondary }]}>
                Alerts before a friendship streak is about to expire.
              </Text>
            </View>
            <Switch
              value={streakNotifs}
              onValueChange={handleToggleStreakNotifs}
              trackColor={{ false: colors.border, true: colors.tint }}
            />
          </View>
        </View>

        {/* Safety & Reporting */}
        <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
          SAFETY & SUPPORT
        </Text>
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.card, borderColor: colors.border },
            isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
          ]}
        >
          <TouchableOpacity
            onPress={() =>
              Alert.alert(
                'Report a Concern',
                'Your safety is our priority. If you encounter harmful content or behavior, contact safety@afford.app.'
              )
            }
            style={styles.settingRow}
          >
            <View style={[styles.settingIcon, { backgroundColor: colors.lightMint }]}>
              <ShieldAlert size={17} color={colors.tint} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                Report a Concern
              </Text>
              <Text style={[styles.settingSubtitle, { color: colors.textSecondary }]}>
                Confidential report to the AFFORD trust & safety team.
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Sign Out */}
        <TouchableOpacity
          onPress={handleSignOut}
          style={[
            styles.signOutBtn,
            {
              borderColor: 'rgba(239, 68, 68, 0.35)',
              backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#FEF2F2',
            },
          ]}
        >
          <LogOut size={18} color="#EF4444" />
          <Text style={styles.signOutText}>Sign Out of AFFORD</Text>
        </TouchableOpacity>

        <Text style={[styles.versionText, { color: colors.textMuted }]}>
          AFFORD v1.0.0 • Keep the Spark Alive
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  container: {
    padding: 16,
    gap: 12,
    paddingBottom: 40,
  },
  statusCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  statusDesc: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  profileSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  profileDisplayName: {
    fontSize: 16,
    fontWeight: '800',
  },
  profileHandle: {
    fontSize: 13,
    marginTop: 2,
  },
  photoActionsRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
  },
  photoActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  photoActionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 8,
    marginLeft: 4,
  },
  sectionCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  themeSelectorRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
  },
  themeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  themeBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTextCol: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  settingSubtitle: {
    fontSize: 11.5,
    marginTop: 2,
    lineHeight: 16,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 62,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 10,
  },
  signOutText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '800',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11.5,
    marginTop: 8,
    fontWeight: '500',
  },
});
