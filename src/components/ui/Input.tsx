/**
 * UI — Input
 *
 * A premium text input with floating label, icon support, validation
 * states, and error messaging.
 */

import React, { useState, forwardRef } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  ViewStyle,
  TextStyle,
  TextInputProps,
  Pressable,
} from 'react-native';
import { radius } from '@/constants/radius';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from './Icon';
import { Text } from './Text';
import type { IconName } from './Icon';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  placeholder?: string;
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  error?: string;
  helperText?: string;
  hint?: string;
  secureTextEntry?: boolean;
  showPasswordToggle?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  inputStyle?: TextStyle;
}

export const Input = forwardRef<TextInput, InputProps>(
  (
    {
      label,
      placeholder,
      icon,
      iconPosition = 'left',
      leftIcon,
      rightIcon,
      error,
      helperText,
      hint,
      secureTextEntry,
      showPasswordToggle = false,
      disabled = false,
      style,
      inputStyle,
      ...props
    },
    ref,
  ) => {
    const [isFocused, setIsFocused] = useState(false);
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    const theme = useTheme();

    const hasError = Boolean(error);
    const borderColor = hasError ? theme.red : isFocused ? theme.accent : theme.border;
    const textColor = disabled ? theme.textTertiary : theme.text;

    const togglePassword = () => setIsPasswordVisible((v) => !v);

    return (
      <View style={[styles.container, style]}>
        {label && (
          <Text variant="labelMedium" color="secondary" style={styles.label}>
            {label}
          </Text>
        )}
        <View
          style={[
            styles.inputContainer,
            {
              borderColor,
              backgroundColor: theme.surface,
              opacity: disabled ? 0.5 : 1,
            },
          ]}
        >
          {icon && iconPosition === 'left' && (
            <Icon name={icon} size={18} color={theme.textSecondary} style={styles.leftIcon} />
          )}
          {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
          <TextInput
            ref={ref}
            placeholder={placeholder}
            placeholderTextColor={theme.textTertiary}
            secureTextEntry={secureTextEntry && !isPasswordVisible}
            editable={!disabled}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            style={[
              styles.input,
              { color: textColor },
              ...((icon && iconPosition === 'left') || leftIcon ? [styles.inputWithLeftIcon] : []),
              ...((icon && iconPosition === 'right') || rightIcon ? [styles.inputWithRightIcon] : []),
              ...(showPasswordToggle ? [styles.inputWithRightIcon] : []),
              inputStyle,
            ]}
            {...props}
          />
          {icon && iconPosition === 'right' && (
            <Icon name={icon} size={18} color={theme.textSecondary} style={styles.rightIcon} />
          )}
          {rightIcon && <View style={styles.rightIcon}>{rightIcon}</View>}
          {showPasswordToggle && (
            <Pressable onPress={togglePassword}>
              <Icon
                name={isPasswordVisible ? 'Eye' : 'EyeOff'}
                size={18}
                color={theme.textSecondary}
                style={styles.rightIcon}
              />
            </Pressable>
          )}
        </View>
        {hasError && (
          <Text variant="captionMedium" color="red" style={styles.helper}>
            {error}
          </Text>
        )}
        {!hasError && helperText && (
          <Text variant="captionMedium" color="secondary" style={styles.helper}>
            {helperText}
          </Text>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    height: 48,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingHorizontal: 12,
  },
  inputWithLeftIcon: {
    paddingLeft: 8,
  },
  inputWithRightIcon: {
    paddingRight: 8,
  },
  leftIcon: {
    marginLeft: 12,
  },
  rightIcon: {
    marginRight: 12,
  },
  helper: {
    marginTop: 4,
  },
});

export default Input;
