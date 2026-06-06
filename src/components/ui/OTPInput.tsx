/**
 * OTP entry wrapping react-native-otp-textinput. Calls `onChange` on every
 * keystroke and `onComplete` when all digits are filled (drives auto-submit).
 */
import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import OTPTextInput from 'react-native-otp-textinput';
import { colors } from '../../constants/colors';

interface OTPInputProps {
  length?: number;
  onChange: (code: string) => void;
  onComplete?: (code: string) => void;
  autoFocus?: boolean;
}

export const OTPInput: React.FC<OTPInputProps> = ({
  length = 6,
  onChange,
  onComplete,
  autoFocus = true,
}) => {
  const ref = useRef<OTPTextInput>(null);

  const handleChange = (code: string) => {
    onChange(code);
    if (code.length === length) {
      onComplete?.(code);
    }
  };

  return (
    <View style={styles.container}>
      <OTPTextInput
        ref={ref}
        inputCount={length}
        autoFocus={autoFocus}
        handleTextChange={handleChange}
        tintColor={colors.primary}
        offTintColor={colors.border}
        textInputStyle={styles.cell}
        keyboardType="number-pad"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { width: '100%', alignItems: 'center' },
  cell: {
    borderWidth: 1.5,
    borderRadius: 10,
    width: 44,
    height: 52,
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
});
