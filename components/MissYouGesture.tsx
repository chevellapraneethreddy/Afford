import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Heart, Sparkles } from 'lucide-react-native';
import { BrandColors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';

export interface MissYouGestureProps {
  recipientId: string;
  recipientName: string;
  currentCount: number;
  dailyCount?: number;
  isMutual?: boolean;
  conversationId?: string;
  onSendMissYou: (
    recipientId: string,
    conversationId?: string
  ) => Promise<{ success: boolean; newCount: number }>;
  compact?: boolean;
}

export const MissYouGesture: React.FC<MissYouGestureProps> = ({
  recipientId,
  recipientName,
  currentCount,
  dailyCount = 0,
  isMutual = false,
  conversationId,
  onSendMissYou,
  compact = false,
}) => {
  const { colors, isDark } = useTheme();

  const [localCount, setLocalCount] = useState<number>(currentCount);
  const [localDailyCount, setLocalDailyCount] = useState<number>(dailyCount);

  const lastTapRef = useRef<number>(0);
  const pendingRequestsRef = useRef<number>(0);

  const heartScale = useSharedValue(1);
  const floatY = useSharedValue(0);
  const floatOpacity = useSharedValue(0);
  const floatScale = useSharedValue(0.5);

  useEffect(() => {
    if (pendingRequestsRef.current === 0) {
      setLocalCount(currentCount);
      setLocalDailyCount(dailyCount);
    }
  }, [currentCount, dailyCount]);

  const handleTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 120) {
      return;
    }
    lastTapRef.current = now;

    setLocalCount((prev) => prev + 1);
    setLocalDailyCount((prev) => prev + 1);
    pendingRequestsRef.current += 1;

    heartScale.value = withSequence(
      withSpring(1.22, { damping: 10, stiffness: 450 }),
      withSpring(1.0, { damping: 12, stiffness: 350 })
    );

    floatY.value = 0;
    floatOpacity.value = 1;
    floatScale.value = 0.7;
    floatScale.value = withSpring(1.1, { damping: 10, stiffness: 400 });
    floatY.value = withTiming(-22, { duration: 320 });
    floatOpacity.value = withSequence(
      withTiming(1, { duration: 180 }),
      withTiming(0, { duration: 140 })
    );

    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {}
    }

    onSendMissYou(recipientId, conversationId)
      .then((res) => {
        pendingRequestsRef.current = Math.max(0, pendingRequestsRef.current - 1);
        if (res.success) {
          if (pendingRequestsRef.current === 0) {
            setLocalCount(res.newCount);
          }
        } else {
          setLocalCount((prev) => Math.max(0, prev - 1));
          setLocalDailyCount((prev) => Math.max(0, prev - 1));
        }
      })
      .catch((err) => {
        console.warn('Miss You error:', err);
        pendingRequestsRef.current = Math.max(0, pendingRequestsRef.current - 1);
        setLocalCount((prev) => Math.max(0, prev - 1));
        setLocalDailyCount((prev) => Math.max(0, prev - 1));
      });
  };

  const animatedHeartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const animatedFloatStyle = useAnimatedStyle(() => ({
    opacity: floatOpacity.value,
    transform: [
      { translateY: floatY.value },
      { scale: floatScale.value },
    ],
  }));

  const buttonSize = compact ? 34 : 50;
  const iconSize = compact ? 16 : 22;

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      <Animated.View
        pointerEvents="none"
        style={[styles.floatingPlusOne, animatedFloatStyle]}
      >
        <Text style={[styles.floatingPlusOneText, { color: colors.tint }]}>+1</Text>
      </Animated.View>

      <TouchableOpacity
        activeOpacity={0.75}
        onPress={handleTap}
        style={[styles.symbolTouch, { width: buttonSize, height: buttonSize }]}
        accessibilityRole="button"
        accessibilityLabel={`Send Miss You to ${recipientName}. Lifetime count ${localCount}, today ${localDailyCount}`}
      >
        <Animated.View style={[styles.symbolWrapper, animatedHeartStyle]}>
          <View
            style={[
              styles.symbolButton,
              {
                width: buttonSize,
                height: buttonSize,
                borderRadius: buttonSize / 2,
                borderColor: colors.tint,
              },
            ]}
          >
            <LinearGradient
              colors={
                isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.symbolGradient}
            >
              <Heart size={iconSize} color="#FFFFFF" fill="#FFFFFF" />
            </LinearGradient>
          </View>
        </Animated.View>
      </TouchableOpacity>

      <View style={styles.countsContainer}>
        <Text
          style={[
            styles.countText,
            { color: colors.tint, fontSize: compact ? 10 : 12 },
          ]}
        >
          {localCount}
        </Text>

        {localDailyCount > 0 && !compact && (
          <Text style={[styles.dailyText, { color: colors.textSecondary }]}>
            +{localDailyCount} today
          </Text>
        )}

        {isMutual && !compact && localDailyCount === 0 && (
          <View style={styles.mutualIndicatorRow}>
            <Sparkles size={8} color={colors.tint} />
            <Text style={[styles.mutualIndicatorText, { color: colors.tint }]}>
              Mutual
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    width: 64,
  },
  containerCompact: {
    width: 40,
  },
  floatingPlusOne: {
    position: 'absolute',
    top: -12,
    zIndex: 99,
    alignSelf: 'center',
  },
  floatingPlusOneText: {
    fontSize: 12,
    fontWeight: '800',
  },
  symbolTouch: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolButton: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  symbolGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countsContainer: {
    marginTop: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 14,
  },
  dailyText: {
    fontSize: 9.5,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 1,
    lineHeight: 12,
  },
  mutualIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 1,
  },
  mutualIndicatorText: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
