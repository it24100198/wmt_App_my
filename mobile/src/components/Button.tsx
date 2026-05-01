import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, TouchableOpacityProps } from 'react-native';
import { theme } from '../theme/theme';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export default function Button({ title, variant = 'primary', size = 'md', loading = false, style, ...props }: ButtonProps) {
  const isOutline = variant === 'outline';

  const getBgColor = () => {
    if (isOutline) return 'transparent';
    if (variant === 'danger') return theme.colors.danger;
    if (variant === 'secondary') return theme.colors.secondary;
    return theme.colors.primary;
  };

  const getTextColor = () => {
    if (isOutline) return theme.colors.primary;
    return theme.colors.text.inverse;
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={loading || props.disabled}
      style={[
        styles.button,
        styles[size],
        { backgroundColor: getBgColor() },
        isOutline && styles.outline,
        (loading || props.disabled) && styles.disabled,
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={getTextColor()} />
      ) : (
        <Text style={[styles.text, styles[`text_${size}`], { color: getTextColor() }]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: theme.borderRadius.md,
    flexDirection: 'row',
  },
  sm: { paddingVertical: theme.spacing.sm, paddingHorizontal: theme.spacing.md },
  md: { paddingVertical: 12, paddingHorizontal: theme.spacing.lg },
  lg: { paddingVertical: theme.spacing.md, paddingHorizontal: theme.spacing.xl },
  outline: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  disabled: {
    opacity: 0.6,
  },
  text: {
    fontWeight: theme.typography.weights.semibold as any,
  },
  text_sm: { fontSize: theme.typography.sizes.sm },
  text_md: { fontSize: theme.typography.sizes.base },
  text_lg: { fontSize: theme.typography.sizes.lg },
});
