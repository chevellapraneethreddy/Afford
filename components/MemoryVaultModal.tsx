import React, { useMemo } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bookmark, Calendar, Heart, Lock, X } from 'lucide-react-native';
import { useAuth, isValidSocialPost } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { EmptyState } from './EmptyState';

interface MemoryVaultModalProps {
  visible: boolean;
  onClose: () => void;
}

export const MemoryVaultModal: React.FC<MemoryVaultModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();
  const { posts, user } = useAuth();

  const vaultPosts = useMemo(() => {
    return (posts || []).filter(
      (p) =>
        isValidSocialPost(p) &&
        (p.isCloseFriendsOnly || p.isLikedByMe || p.userId === user?.id)
    );
  }, [posts, user?.id]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.titleGroup}>
              <View style={[styles.iconCircle, { backgroundColor: colors.mint }]}>
                <Bookmark size={20} color={colors.tint} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>
                  Shared Memory Vault
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  Your personal & close circle sanctuary
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.inputBackground }]}
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.securityBanner,
              { backgroundColor: colors.lightMint, borderColor: colors.border },
            ]}
          >
            <Lock size={14} color={colors.tint} />
            <Text style={[styles.securityBannerText, { color: colors.tint }]}>
              Protected · Close Circle & Liked Memories
            </Text>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {vaultPosts.length === 0 ? (
              <EmptyState
                icon={<Bookmark size={26} color={colors.tint} />}
                title="Your Vault is Ready"
                subtitle="Like memories or post to your Close Circle to curate your private vault."
              />
            ) : (
              vaultPosts.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.vaultCard,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                >
                  {item.mediaType === 'image' && (
                    <Image source={{ uri: item.mediaUrl }} style={styles.vaultImage} />
                  )}
                  <View style={styles.vaultDetails}>
                    <View style={styles.metaRow}>
                      <View style={styles.dateRow}>
                        <Calendar size={12} color={colors.textMuted} />
                        <Text style={[styles.dateText, { color: colors.textMuted }]}>
                          {new Date(item.createdAt).toLocaleDateString()}
                        </Text>
                      </View>
                      <View style={[styles.partnerBadge, { backgroundColor: colors.mint }]}>
                        <Heart size={10} color={colors.tint} fill={colors.tint} />
                        <Text style={[styles.partnerText, { color: colors.tint }]}>
                          {item.user.displayName}
                        </Text>
                      </View>
                    </View>

                    <Text style={[styles.vaultNote, { color: colors.text }]}>
                      {item.caption || 'Captured Moment'}
                    </Text>

                    <View style={styles.footerRow}>
                      <Text style={[styles.typeText, { color: colors.tint }]}>
                        {item.isCloseFriendsOnly ? 'Close Circle' : 'Saved Memory'}
                      </Text>
                      <Text style={[styles.statText, { color: colors.textMuted }]}>
                        {item.likesCount} likes
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 26, 27, 0.65)',
    justifyContent: 'flex-end',
  },
  card: {
    height: '80%',
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    padding: 20,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  securityBannerText: {
    fontSize: 12,
    fontWeight: '700',
  },
  list: {
    flex: 1,
  },
  vaultCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 12,
  },
  vaultImage: {
    width: '100%',
    height: 160,
    resizeMode: 'cover',
  },
  vaultDetails: {
    padding: 14,
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateText: {
    fontSize: 11.5,
  },
  partnerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  partnerText: {
    fontSize: 11,
    fontWeight: '700',
  },
  vaultNote: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  typeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  statText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
