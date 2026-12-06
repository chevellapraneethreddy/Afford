import React from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@/context/ThemeContext';

interface TealButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'mint' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const TealButton: React.FC<TealButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  fullWidth = false,
  style,
  accessibilityLabel,
}) => {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  const heightStyle =
    size === 'sm' ? { paddingVertical: 7, paddingHorizontal: 14 }
    : size === 'lg' ? { paddingVertical: 15, paddingHorizontal: 24 }
    : { paddingVertical: 11, paddingHorizontal: 18 };

  const textSize = size === 'sm' ? 12.5 : size === 'lg' ? 15 : 13.5;

  if (variant === 'primary') {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || title}
        style={[
          styles.base,
          styles.inner,
          heightStyle,
          { backgroundColor: colors.primaryBtnBg, opacity: isDisabled ? 0.5 : 1 },
          fullWidth && { width: '100%' },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors.primaryBtnText} />
        ) : (
          <>
            {icon}
            <Text style={[styles.primaryText, { color: colors.primaryBtnText, fontSize: textSize }]}>
              {title}
            </Text>
          </>
        )}
      </TouchableOpacity>
    );
  }

  const containerColors: ViewStyle =
    variant === 'mint'
      ? {
          backgroundColor: colors.inputBackground,
          borderColor: colors.border,
          borderWidth: 1,
        }
      : variant === 'outline'
      ? {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
        }
      : {
          backgroundColor: 'transparent',
        };

  const labelColor =
    variant === 'mint'
      ? colors.text
      : variant === 'outline'
      ? colors.text
      : colors.text;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      style={[
        styles.base,
        styles.inner,
        heightStyle,
        containerColors,
        fullWidth && { width: '100%' },
        { opacity: isDisabled ? 0.55 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={labelColor} />
      ) : (
        <View style={styles.rowContent}>
          {icon}
          <Text style={[styles.secondaryText, { color: labelColor, fontSize: textSize }]}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  secondaryText: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
