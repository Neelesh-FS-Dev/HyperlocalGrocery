/**
 * App button wrapping react-native-paper's Button with our palette and a few
 * convenience variants.
 */
import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { Button as PaperButton } from 'react-native-paper';
import { colors } from '../../constants/colors';

type Variant = 'primary' | 'secondary' | 'outline' | 'text';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

const modeForVariant = (
  variant: Variant,
): 'contained' | 'outlined' | 'text' => {
  switch (variant) {
    case 'outline':
      return 'outlined';
    case 'text':
      return 'text';
    default:
      return 'contained';
  }
};

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  fullWidth = true,
  style,
}) => {
  const buttonColor =
    variant === 'secondary' ? colors.accent : colors.primary;

  return (
    <PaperButton
      mode={modeForVariant(variant)}
      onPress={onPress}
      loading={loading}
      disabled={disabled || loading}
      icon={icon}
      buttonColor={
        variant === 'primary' || variant === 'secondary'
          ? buttonColor
          : undefined
      }
      textColor={
        variant === 'outline' || variant === 'text'
          ? colors.primary
          : colors.white
      }
      contentStyle={{ height: 48 }}
      style={[fullWidth && { alignSelf: 'stretch' }, { borderRadius: 12 }, style]}
      labelStyle={{ fontSize: 16, fontWeight: '600' }}>
      {label}
    </PaperButton>
  );
};
