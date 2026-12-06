import React, { useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { useTheme } from '@/context/ThemeContext';

export type EffortLevelKey = 'low' | 'moderate' | 'high' | 'balanced';

export interface EffortAssessment {
  level: EffortLevelKey;
  label: string;
  totalScore: number;
  balancePct: number;
  strength: number; // 0.15 .. 1.0
}

export function computeConversationEffortAssessment(params: {
  yourEfforts: number;
  theirEfforts: number;
  streakDays?: number;
  isMutualMissYou?: boolean;
}): EffortAssessment {
  const yourEfforts = Math.max(0, params.yourEfforts || 0);
  const theirEfforts = Math.max(0, params.theirEfforts || 0);
  const streakBonus = Math.min(12, Math.max(0, params.streakDays || 0));
  const totalScore = yourEfforts + theirEfforts + streakBonus;

  const high = Math.max(yourEfforts, theirEfforts);
  const low = Math.min(yourEfforts, theirEfforts);
  const balancePct = high === 0 ? 0 : Math.round((low / high) * 100);

  if (
    (totalScore >= 32 && balancePct >= 60) ||
    (params.isMutualMissYou && totalScore >= 20 && balancePct >= 65)
  ) {
    return {
      level: 'balanced',
      label: 'Balanced Connection',
      totalScore,
      balancePct,
      strength: 1.0,
    };
  }
  if (totalScore >= 18) {
    return {
      level: 'high',
      label: 'High Effort',
      totalScore,
      balancePct,
      strength: 0.72,
    };
  }
  if (totalScore >= 6) {
    return {
      level: 'moderate',
      label: 'Moderate Effort',
      totalScore,
      balancePct,
      strength: 0.42,
    };
  }
  return {
    level: 'low',
    label: 'Low Effort',
    totalScore,
    balancePct,
    strength: 0.15,
  };
}

interface DynamicEffortBackgroundProps {
  enabled: boolean;
  yourEfforts: number;
  theirEfforts: number;
  streakDays?: number;
  isMutualMissYou?: boolean;
  children: React.ReactNode;
}

const SPARK_SPECS = [
  { id: 'sp1', xPct: 0.08, startY: 0.78, size: 5, delay: 0, duration: 7600, minTier: 0 },
  { id: 'sp2', xPct: 0.91, startY: 0.72, size: 4, delay: 1400, duration: 8200, minTier: 0 },
  { id: 'sp3', xPct: 0.14, startY: 0.56, size: 6, delay: 700, duration: 9000, minTier: 1 },
  { id: 'sp4', xPct: 0.85, startY: 0.48, size: 5, delay: 2200, duration: 8400, minTier: 1 },
  { id: 'sp5', xPct: 0.21, startY: 0.84, size: 4, delay: 3100, duration: 7800, minTier: 2 },
  { id: 'sp6', xPct: 0.78, startY: 0.66, size: 6, delay: 1800, duration: 8800, minTier: 3 },
] as const;

const FLOATING_HEART_SPECS = [
  { id: 'fh1', xPct: 0.11, startY: 0.68, size: 11, delay: 400, duration: 9400, minTier: 1 },
  { id: 'fh2', xPct: 0.88, startY: 0.60, size: 10, delay: 2500, duration: 10200, minTier: 1 },
  { id: 'fh3', xPct: 0.17, startY: 0.36, size: 12, delay: 1600, duration: 9800, minTier: 2 },
  { id: 'fh4', xPct: 0.82, startY: 0.32, size: 11, delay: 3400, duration: 10600, minTier: 3 },
] as const;

const LEVEL_INDEX: Record<EffortLevelKey, number> = {
  low: 0,
  moderate: 1,
  high: 2,
  balanced: 3,
};

interface ParticleProps {
  xPct: number;
  startY: number;
  size: number;
  delay: number;
  duration: number;
  canvasWidth: number;
  canvasHeight: number;
  reduceMotion: boolean;
  strengthValue: SharedValue<number>;
  isDark: boolean;
}

const ChampagneSpark: React.FC<ParticleProps> = ({
  xPct,
  startY,
  size,
  delay,
  duration,
  canvasWidth,
  canvasHeight,
  reduceMotion,
  strengthValue,
  isDark,
}) => {
  const drift = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      drift.value = 0.4;
      return;
    }
    drift.value = 0;
    drift.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, {
          duration,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        false
      )
    );
  }, [delay, duration, reduceMotion, drift]);

  const animatedStyle = useAnimatedStyle(() => {
    const translateY = interpolate(drift.value, [0, 1], [0, -78]);
    const translateX = interpolate(drift.value, [0, 0.5, 1], [0, 7, -4]);
    const waveAlpha = interpolate(drift.value, [0, 0.2, 0.75, 1], [0.1, 0.7, 0.6, 0.08]);
    const intensityScale = interpolate(strengthValue.value, [0.15, 1], [0.45, 1]);
    return {
      opacity: waveAlpha * intensityScale,
      transform: [{ translateY }, { translateX }],
    };
  });

  const left = canvasWidth * xPct;
  const top = canvasHeight * startY;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left,
          top,
          width: size * 2.4,
          height: size * 2.4,
          borderRadius: size * 1.2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isDark
            ? 'rgba(245, 206, 152, 0.14)'
            : 'rgba(244, 198, 138, 0.24)',
        },
        animatedStyle,
      ]}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: isDark ? '#F5D5A7' : '#F3C78E',
        }}
      />
    </Animated.View>
  );
};

const SubtleFloatingHeart: React.FC<ParticleProps> = ({
  xPct,
  startY,
  size,
  delay,
  duration,
  canvasWidth,
  canvasHeight,
  reduceMotion,
  strengthValue,
  isDark,
}) => {
  const drift = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      drift.value = 0.35;
      return;
    }
    drift.value = 0;
    drift.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, {
          duration,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        false
      )
    );
  }, [delay, duration, reduceMotion, drift]);

  const animatedStyle = useAnimatedStyle(() => {
    const translateY = interpolate(drift.value, [0, 1], [0, -90]);
    const translateX = interpolate(drift.value, [0, 0.5, 1], [0, -8, 5]);
    const waveAlpha = interpolate(drift.value, [0, 0.25, 0.78, 1], [0.05, 0.42, 0.34, 0.04]);
    const intensityScale = interpolate(strengthValue.value, [0.15, 1], [0.4, 0.95]);
    return {
      opacity: waveAlpha * intensityScale,
      transform: [{ translateY }, { translateX }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: canvasWidth * xPct,
          top: canvasHeight * startY,
        },
        animatedStyle,
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          fill={isDark ? 'rgba(244, 169, 189, 0.65)' : 'rgba(235, 147, 170, 0.62)'}
        />
      </Svg>
    </Animated.View>
  );
};

export const DynamicEffortBackground: React.FC<DynamicEffortBackgroundProps> = ({
  enabled,
  yourEfforts,
  theirEfforts,
  streakDays = 0,
  isMutualMissYou = false,
  children,
}) => {
  const { colors, isDark } = useTheme();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [reduceMotion, setReduceMotion] = useState(false);

  const [layoutSize, setLayoutSize] = useState({
    width: windowWidth,
    height: Math.max(480, windowHeight - 140),
  });

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((res) => {
        if (mounted) setReduceMotion(Boolean(res));
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (res) => {
      if (mounted) setReduceMotion(Boolean(res));
    });

    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);

  const assessment = useMemo(
    () =>
      computeConversationEffortAssessment({
        yourEfforts,
        theirEfforts,
        streakDays,
        isMutualMissYou,
      }),
    [yourEfforts, theirEfforts, streakDays, isMutualMissYou]
  );

  const tierIndex = LEVEL_INDEX[assessment.level];
  const strengthValue = useSharedValue(enabled ? assessment.strength : 0);
  const pulseValue = useSharedValue(0);
  const swayValue = useSharedValue(0);

  // Gradual transition whenever effort level or toggle changes
  useEffect(() => {
    const target = enabled ? assessment.strength : 0;
    if (reduceMotion) {
      strengthValue.value = target;
      return;
    }
    strengthValue.value = withTiming(target, {
      duration: 1100,
      easing: Easing.inOut(Easing.ease),
    });
  }, [enabled, assessment.strength, reduceMotion, strengthValue]);

  // Slow ambient breathing + soft curve drift
  useEffect(() => {
    if (!enabled || reduceMotion) {
      pulseValue.value = 0.5;
      swayValue.value = 0;
      return;
    }
    pulseValue.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 4200, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    swayValue.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 6400, easing: Easing.inOut(Easing.sin) }),
        withTiming(-1, { duration: 6400, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
  }, [enabled, reduceMotion, pulseValue, swayValue]);

  const edgeCurvesAnimStyle = useAnimatedStyle(() => {
    const baseOpacity = interpolate(strengthValue.value, [0, 0.15, 0.42, 0.72, 1], [0, 0.34, 0.56, 0.78, 0.96]);
    const breathe = interpolate(pulseValue.value, [0, 1], [0.92, 1.0]);
    const translateY = interpolate(swayValue.value, [-1, 1], [-6, 6]);
    return {
      opacity: baseOpacity * breathe,
      transform: [{ translateY }],
    };
  });

  const centerHeartAnimStyle = useAnimatedStyle(() => {
    const baseOpacity = interpolate(strengthValue.value, [0, 0.15, 0.42, 0.72, 1], [0, 0.22, 0.45, 0.72, 0.95]);
    const scale = interpolate(pulseValue.value, [0, 1], [0.97, 1.035]);
    return {
      opacity: baseOpacity,
      transform: [{ scale }],
    };
  });

  // Palette per effort tier (pure white / ultra-light peach / soft blush / champagne gold)
  const gradientColors = useMemo((): readonly [string, string, string] => {
    if (isDark) {
      switch (assessment.level) {
        case 'balanced':
          return ['#131015', '#1C1419', '#191412'];
        case 'high':
          return ['#110F13', '#191317', '#161311'];
        case 'moderate':
          return ['#0F1013', '#151215', '#131214'];
        default:
          return [colors.background, '#121316', colors.background];
      }
    }
    switch (assessment.level) {
      case 'balanced':
        return ['#FFFBF8', '#FFEFE8', '#FCE9EF'];
      case 'high':
        return ['#FFFCFA', '#FFF2EB', '#FDEEF3'];
      case 'moderate':
        return ['#FFFFFF', '#FFF7F2', '#FEF3F6'];
      default:
        return ['#FFFFFF', '#FFFCFA', '#FFF9F6'];
    }
  }, [assessment.level, isDark, colors.background]);

  // OFF state: crisp white clean background (or user dark canvas), zero animations
  if (!enabled) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: isDark ? colors.background : '#FFFFFF' },
        ]}
      >
        {children}
      </View>
    );
  }

  const w = layoutSize.width;
  const h = layoutSize.height;

  // Flowing organic S-curves hugging left (0..22% w) and right (78..100% w) edges
  const leftRibbonOuter = `M 0 ${h * 0.04} C ${w * 0.18} ${h * 0.24}, ${w * 0.03} ${h * 0.56}, ${w * 0.20} ${h * 0.80} C ${w * 0.24} ${h * 0.90}, ${w * 0.12} ${h * 0.98}, 0 ${h} L 0 ${h * 0.04} Z`;
  const leftRibbonInner = `M 0 ${h * 0.18} C ${w * 0.11} ${h * 0.38}, ${w * 0.01} ${h * 0.64}, ${w * 0.12} ${h * 0.86} L 0 ${h} Z`;

  const rightRibbonOuter = `M ${w} ${h * 0.06} C ${w * 0.82} ${h * 0.28}, ${w * 0.97} ${h * 0.58}, ${w * 0.80} ${h * 0.82} C ${w * 0.76} ${h * 0.91}, ${w * 0.89} ${h * 0.98}, ${w} ${h} L ${w} ${h * 0.06} Z`;
  const rightRibbonInner = `M ${w} ${h * 0.20} C ${w * 0.89} ${h * 0.40}, ${w * 0.98} ${h * 0.66}, ${w * 0.88} ${h * 0.88} L ${w} ${h} Z`;

  return (
    <View
      style={styles.container}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0) {
          setLayoutSize((prev) =>
            Math.abs(prev.width - width) > 4 || Math.abs(prev.height - height) > 4
              ? { width, height }
              : prev
          );
        }
      }}
    >
      {/* Layer 1: Smooth light peach / blush-pink base gradient */}
      <LinearGradient
        pointerEvents="none"
        colors={gradientColors}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Layer 2: Soft edge flame-inspired ambient light ribbons */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, edgeCurvesAnimStyle]}
      >
        <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <Defs>
            <SvgLinearGradient id="leftGlowGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#FCE2D2" stopOpacity={isDark ? 0.16 : 0.45} />
              <Stop offset="55%" stopColor="#F9CFD9" stopOpacity={isDark ? 0.14 : 0.36} />
              <Stop offset="100%" stopColor="#F7DCAC" stopOpacity={isDark ? 0.12 : 0.34} />
            </SvgLinearGradient>
            <SvgLinearGradient id="rightGlowGrad" x1="1" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#F8D8B2" stopOpacity={isDark ? 0.15 : 0.42} />
              <Stop offset="52%" stopColor="#F8C8D7" stopOpacity={isDark ? 0.14 : 0.36} />
              <Stop offset="100%" stopColor="#FAD9C6" stopOpacity={isDark ? 0.12 : 0.34} />
            </SvgLinearGradient>
            <SvgLinearGradient id="innerRibbonGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#F4C796" stopOpacity={isDark ? 0.12 : 0.30} />
              <Stop offset="100%" stopColor="#F2B4C6" stopOpacity={isDark ? 0.10 : 0.25} />
            </SvgLinearGradient>
          </Defs>

          <Path d={leftRibbonOuter} fill="url(#leftGlowGrad)" />
          <Path d={leftRibbonInner} fill="url(#innerRibbonGrad)" />
          <Path d={rightRibbonOuter} fill="url(#rightGlowGrad)" />
          <Path d={rightRibbonInner} fill="url(#innerRibbonGrad)" />
        </Svg>
      </Animated.View>

      {/* Layer 3: Subtle light veil down the center to guarantee message readability */}
      {!isDark && (
        <LinearGradient
          pointerEvents="none"
          colors={[
            'rgba(255,255,255,0.0)',
            'rgba(255,253,251,0.58)',
            'rgba(255,255,255,0.68)',
            'rgba(255,253,251,0.58)',
            'rgba(255,255,255,0.0)',
          ]}
          locations={[0, 0.22, 0.5, 0.78, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* Layer 4: One softly glowing romantic heart around the center */}
      <Animated.View
        pointerEvents="none"
        style={[styles.centerHeartWrap, centerHeartAnimStyle]}
      >
        <Svg width={210} height={210} viewBox="0 0 210 210">
          <Defs>
            <RadialGradient id="centerHeartAura" cx="50%" cy="50%" r="50%">
              <Stop
                offset="0%"
                stopColor={tierIndex >= 2 ? '#F7D2A2' : '#FADBD3'}
                stopOpacity={isDark ? 0.22 : 0.42}
              />
              <Stop
                offset="55%"
                stopColor="#F9CFD9"
                stopOpacity={isDark ? 0.10 : 0.20}
              />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
            <SvgLinearGradient id="heartFillGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#F7D5B3" stopOpacity={isDark ? 0.22 : 0.36} />
              <Stop offset="50%" stopColor="#F5B8C8" stopOpacity={isDark ? 0.20 : 0.34} />
              <Stop offset="100%" stopColor="#F4CA96" stopOpacity={isDark ? 0.18 : 0.32} />
            </SvgLinearGradient>
          </Defs>

          <Circle cx={105} cy={105} r={95} fill="url(#centerHeartAura)" />
          <Path
            d="M105 147.5l-5.6-5.1C79.6 124.4 66.5 112.5 66.5 97.9 66.5 86 75.8 76.7 87.7 76.7c6.7 0 13.1 3.1 17.3 8.1 4.2-5 10.6-8.1 17.3-8.1 11.9 0 21.2 9.3 21.2 21.2 0 14.6-13.1 26.5-32.9 44.5L105 147.5z"
            fill="url(#heartFillGrad)"
            stroke={isDark ? 'rgba(247, 213, 179, 0.28)' : 'rgba(235, 165, 175, 0.38)'}
            strokeWidth={1.2}
          />
        </Svg>
      </Animated.View>

      {/* Layer 5: Subtle champagne-gold bokeh sparks */}
      {SPARK_SPECS.filter((s) => tierIndex >= s.minTier).map((spark) => (
        <ChampagneSpark
          key={spark.id}
          xPct={spark.xPct}
          startY={spark.startY}
          size={spark.size}
          delay={spark.delay}
          duration={spark.duration}
          canvasWidth={w}
          canvasHeight={h}
          reduceMotion={reduceMotion}
          strengthValue={strengthValue}
          isDark={isDark}
        />
      ))}

      {/* Layer 6: A few delicate small floating hearts */}
      {FLOATING_HEART_SPECS.filter((fh) => tierIndex >= fh.minTier).map((fh) => (
        <SubtleFloatingHeart
          key={fh.id}
          xPct={fh.xPct}
          startY={fh.startY}
          size={fh.size}
          delay={fh.delay}
          duration={fh.duration}
          canvasWidth={w}
          canvasHeight={h}
          reduceMotion={reduceMotion}
          strengthValue={strengthValue}
          isDark={isDark}
        />
      ))}

      {/* Chat Content Foreground */}
      <View style={styles.contentLayer}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  centerHeartWrap: {
    position: 'absolute',
    top: '36%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentLayer: {
    flex: 1,
    zIndex: 2,
  },
});
