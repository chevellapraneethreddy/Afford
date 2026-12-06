import React, { useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Check,
  Copy,
  Heart,
  MessageCircle,
  Share2,
  Shield,
  UserPlus,
  X,
} from 'lucide-react-native';
import { BrandColors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { analytics } from '@/lib/analytics';
import { ProfileAvatar } from './ProfileAvatar';

interface InviteFriendsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const InviteFriendsModal: React.FC<InviteFriendsModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const { user, allUsers, startConversation } = useAuth();
  const [copied, setCopied] = useState(false);

  const referralCode = user?.username || 'member';
  const inviteUrl = `https://afford.app/join?ref=${referralCode}`;
  const inviteMessage = `Hey! Join me on AFFORD to stay close with meaningful memories and daily Effort: ${inviteUrl}`;

  const handleCopyLink = async () => {
    try {
      if (Platform.OS === 'web') {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
          await navigator.clipboard.writeText(inviteUrl);
        }
      } else {
        await Share.share({
          title: 'AFFORD Invitation Link',
          message: inviteUrl,
        });
      }
      setCopied(true);
      analytics.track('friend_invited', { method: 'copy_link', code: referralCode });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleWhatsAppInvite = async () => {
    analytics.track('friend_invited', { method: 'whatsapp', code: referralCode });
    const encoded = encodeURIComponent(inviteMessage);
    const whatsappUrl = `whatsapp://send?text=${encoded}`;
    const webWhatsappUrl = `https://api.whatsapp.com/send?text=${encoded}`;

    try {
      const supported = await Linking.canOpenURL(whatsappUrl);
      if (supported) {
        await Linking.openURL(whatsappUrl);
      } else {
        await Linking.openURL(webWhatsappUrl);
      }
    } catch {
      handleNativeShare();
    }
  };

  const handleNativeShare = async () => {
    analytics.track('friend_invited', { method: 'share_sheet', code: referralCode });
    try {
      await Share.share({
        message: inviteMessage,
        url: inviteUrl,
        title: 'Join my Circle on AFFORD',
      });
    } catch (err) {
      console.warn('Share sheet error:', err);
    }
  };

  const realSuggestedPeople = (allUsers || [])
    .filter((u) => u.id !== user?.id)
    .slice(0, 2);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <LinearGradient
            colors={[
              isDark ? 'rgba(22, 184, 173, 0.14)' : 'rgba(221, 248, 241, 0.7)',
              'transparent',
            ]}
            style={StyleSheet.absoluteFill}
          />

          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.inputBackground }]}
            accessibilityRole="button"
            accessibilityLabel="Close invitation modal"
          >
            <X size={16} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.iconHaloWrap}>
            <LinearGradient
              colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
              style={styles.iconGradient}
            >
              <Heart size={24} color="#FFFFFF" fill="#FFFFFF" />
            </LinearGradient>
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            Invite Friends to Afford
          </Text>
          <Text style={[styles.slogan, { color: colors.tint }]}>
            &ldquo;Keep the Spark Alive.&rdquo;
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            AFFORD is built for people who truly matter to you. Invite friends into your circle.
          </Text>

          {/* Referral Link Box */}
          <View
            style={[
              styles.linkBox,
              { backgroundColor: colors.inputBackground, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.linkText, { color: colors.text }]} numberOfLines={1}>
              {inviteUrl}
            </Text>
            <TouchableOpacity
              onPress={handleCopyLink}
              style={[
                styles.copyBtn,
                { backgroundColor: copied ? '#10B981' : colors.tint },
              ]}
            >
              {copied ? (
                <>
                  <Check size={12} color="#FFFFFF" strokeWidth={3} />
                  <Text style={styles.copyBtnText}>Copied</Text>
                </>
              ) : (
                <>
                  <Copy size={12} color="#FFFFFF" />
                  <Text style={styles.copyBtnText}>Copy</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Share Actions */}
          <View style={styles.actionGrid}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleWhatsAppInvite}
              style={[styles.shareActionBtn, { backgroundColor: '#128C7E' }]}
            >
              <MessageCircle size={18} color="#FFFFFF" />
              <Text style={styles.shareActionText}>Invite on WhatsApp</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleNativeShare}
              style={[styles.shareActionBtn, { backgroundColor: colors.tint }]}
            >
              <Share2 size={16} color="#FFFFFF" />
              <Text style={styles.shareActionText}>Share Invite Link</Text>
            </TouchableOpacity>
          </View>

          {realSuggestedPeople.length > 0 && (
            <View
              style={[styles.suggestedContainer, { borderTopColor: colors.border }]}
            >
              <Text style={[styles.suggestedTitle, { color: colors.textSecondary }]}>
                Already on AFFORD:
              </Text>
              <View style={styles.suggestedRow}>
                {realSuggestedPeople.map((friend) => (
                  <View
                    key={friend.id}
                    style={[
                      styles.suggestedChip,
                      {
                        backgroundColor: colors.inputBackground,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <ProfileAvatar
                      uri={friend.avatarUrl}
                      name={friend.displayName}
                      size={32}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.suggestedName, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {friend.displayName}
                      </Text>
                      <Text style={[styles.suggestedHandle, { color: colors.textSecondary }]}>
                        @{friend.username}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        startConversation(friend);
                        onClose();
                      }}
                      style={[styles.suggestedAddBtn, { backgroundColor: colors.tint }]}
                    >
                      <UserPlus size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={styles.privacyNoteRow}>
            <Shield size={12} color={colors.textMuted} />
            <Text style={[styles.privacyNoteText, { color: colors.textMuted }]}>
              Privacy first: AFFORD never uploads your contacts without permission.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 26, 27, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 28,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  iconHaloWrap: {
    marginTop: 6,
    marginBottom: 12,
  },
  iconGradient: {
    width: 54,
    height: 54,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  slogan: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
  },
  linkBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    marginBottom: 14,
    gap: 8,
  },
  linkText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  copyBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  actionGrid: {
    width: '100%',
    gap: 8,
    marginBottom: 14,
  },
  shareActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 16,
  },
  shareActionText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  suggestedContainer: {
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    marginBottom: 12,
    gap: 8,
  },
  suggestedTitle: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  suggestedRow: {
    gap: 8,
  },
  suggestedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  suggestedName: {
    fontSize: 13,
    fontWeight: '700',
  },
  suggestedHandle: {
    fontSize: 11,
  },
  suggestedAddBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  privacyNoteText: {
    fontSize: 11,
    textAlign: 'center',
    flex: 1,
  },
});
