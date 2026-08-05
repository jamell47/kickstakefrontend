/**
 * UI — SearchBar
 *
 * A premium search input with animated clear button, icon, and
 * customizable placeholder.
 */

import React, { useState, forwardRef } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  ViewStyle,
  Pressable,
} from 'react-native';
import { radius } from '@/constants/radius';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from './Icon';
import { Text } from './Text';

export interface SearchBarProps {
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  onSearch?: (query: string) => void;
  disabled?: boolean;
  showResultsCount?: boolean;
  resultsCount?: number;
  style?: ViewStyle;
}

export const SearchBar = forwardRef<TextInput, SearchBarProps>(
  (
    {
      placeholder = 'Search...',
      value,
      onChangeText,
      onSearch,
      disabled = false,
      showResultsCount = false,
      resultsCount,
      style,
    },
    ref,
  ) => {
    const [internalValue, setInternalValue] = useState(value ?? '');
    const theme = useTheme();

    const handleChange = (text: string) => {
      setInternalValue(text);
      onChangeText?.(text);
    };

    const handleClear = () => {
      setInternalValue('');
      onChangeText?.('');
    };

    const handleSubmit = () => {
      onSearch?.(internalValue);
    };

    const displayValue = value !== undefined ? value : internalValue;

    return (
      <View style={[styles.container, style]}>
        <View
          style={[
            styles.searchContainer,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              opacity: disabled ? 0.5 : 1,
            },
          ]}
        >
          <Icon name="Search" size={18} color={theme.textSecondary} style={styles.searchIcon} />
          <TextInput
            ref={ref}
            placeholder={placeholder}
            placeholderTextColor={theme.textTertiary}
            value={displayValue}
            onChangeText={handleChange}
            onSubmitEditing={handleSubmit}
            editable={!disabled}
            style={[styles.input, { color: theme.text }]}
          />
          {displayValue.length > 0 && (
            <Pressable onPress={handleClear} style={styles.clearButton}>
              <Icon name="X" size={16} color={theme.textSecondary} />
            </Pressable>
          )}
        </View>
        {showResultsCount && (
          <Text variant="captionMedium" color="secondary" style={styles.resultsCount}>
            {resultsCount ?? 0} results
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    height: 44,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  clearButton: {
    padding: 4,
    marginLeft: 8,
  },
  resultsCount: {
    marginTop: 6,
    textAlign: 'right',
  },
});

export default SearchBar;
