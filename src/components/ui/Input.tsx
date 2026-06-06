/**
 * Labelled text input wrapping react-native-paper's TextInput with inline
 * error + helper text.
 */
import React from 'react';
import { StyleProp, ViewStyle, View, StyleSheet } from 'react-native';
import { TextInput, HelperText } from 'react-native-paper';
import { KeyboardTypeOptions } from 'react-native';
import { colors } from '../../constants/colors';

interface InputProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string;
  helper?: string;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
  multiline?: boolean;
  secureTextEntry?: boolean;
  left?: React.ReactNode;
  right?: React.ReactNode;
  disabled?: boolean;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const Input: React.FC<InputProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  helper,
  keyboardType,
  maxLength,
  multiline,
  secureTextEntry,
  left,
  right,
  disabled,
  autoFocus,
  style,
}) => (
  <View style={[styles.container, style]}>
    <TextInput
      mode="outlined"
      label={label}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      keyboardType={keyboardType}
      maxLength={maxLength}
      multiline={multiline}
      secureTextEntry={secureTextEntry}
      disabled={disabled}
      autoFocus={autoFocus}
      error={!!error}
      outlineColor={colors.border}
      activeOutlineColor={colors.primary}
      left={left as never}
      right={right as never}
      style={styles.input}
    />
    {(error || helper) && (
      <HelperText type={error ? 'error' : 'info'} visible>
        {error ?? helper}
      </HelperText>
    )}
  </View>
);

const styles = StyleSheet.create({
  container: { width: '100%' },
  input: { backgroundColor: colors.surface },
});
