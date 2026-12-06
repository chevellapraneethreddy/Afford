import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, ShieldCheck, Users, X } from 'lucide-react-native';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { EmptyState } from './EmptyState';
import { ProfileAvatar } from './ProfileAvatar';
import { TealButton } from './TealButton';

interface CloseCircleModalProps {
  visible: boolean;
  onClose: () => void;
}

export const CloseCircleModal: React.FC<CloseCircleModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();
  const { allUsers, user, followingIds } = useAuth();
  const [closeFriendIds, setCloseFriendIds] = useState<string[]>(followingIds);

  const toggleMember = (id: string) => {
    setCloseFriendIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const realCandidates = (allUsers || []).filter((u) => u.id !== user?.id);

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
                <Users size={20} color={colors.tint} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>Close Circle</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {closeFriendIds.length} members selected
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
              styles.infoBanner,
              { backgroundColor: colors.lightMint, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.infoBannerText, { color: colors.tint }]}>
              Memories and 24h stories marked Close Circle are exclusively visible to your selected trusted friends.
            </Text>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {realCandidates.length === 0 ? (
              <EmptyState
                icon={<Users size={24} color={colors.tint} />}
                title="No friends in directory yet"
                subtitle="Connect with friends on AFFORD to add them to your Close Circle."
              />
            ) : (
              realCandidates.map((friend) => {
                const isSelected = closeFriendIds.includes(friend.id);

                return (
                  <TouchableOpacity
                    key={friend.id}
                    activeOpacity={0.8}
                    onPress={() => toggleMember(friend.id)}
                    style={[
                      styles.friendRow,
                      {
                        backgroundColor: isSelected ? colors.lightMint : colors.card,
                        borderColor: isSelected ? colors.tint : colors.border,
                      },
                    ]}
                  >
                    <ProfileAvatar
                      uri={friend.avatarUrl}
                      name={friend.displayName}
                      size={42}
                    />

                    <View style={styles.friendInfo}>
                      <View style={styles.nameRow}>
                        <Text style={[styles.displayName, { color: colors.text }]}>
                          {friend.displayName}
                        </Text>
                        {friend.isVerified && (
                          <ShieldCheck size={14} color={colors.tint} />
                        )}
                      </View>
                      <Text style={[styles.handle, { color: colors.textSecondary }]}>
                        @{friend.username}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.checkCircle,
                        {
                          backgroundColor: isSelected
                            ? colors.tint
                            : colors.inputBackground,
                          borderColor: isSelected ? colors.tint : colors.border,
                        },
                      ]}
                    >
                      {isSelected && (
                        <Check size={14} color="#FFFFFF" strokeWidth={3} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>

          <TealButton
            title="Save Close Circle"
            onPress={onClose}
            fullWidth
            size="lg"
          />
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
    height: '75%',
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
  infoBanner: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  infoBannerText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
  },
  list: {
    flex: 1,
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  friendInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  displayName: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  handle: {
    fontSize: 12,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
