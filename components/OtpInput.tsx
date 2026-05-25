import React, { useRef, useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Dimensions,
  ViewStyle,
  TextStyle,
} from 'react-native';

interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  editable?: boolean;
  error?: boolean;
}

const { width } = Dimensions.get('window');

const OtpInput: React.FC<OtpInputProps> = ({
  length = 6,
  value,
  onChange,
  editable = true,
  error = false,
}) => {
  const inputRefs = useRef<Array<TextInput | null>>([]);
  const [focused, setFocused] = useState<number | null>(null);

  const handleChangeText = (text: string, index: number) => {
    const sanitized = text.replace(/[^0-9]/g, '');
    
    if (sanitized.length <= 1) {
      const newValue = value.substring(0, index) + sanitized + value.substring(index + 1);
      onChange(newValue);

      // Auto focus next input if a digit is entered
      if (sanitized && index < length - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace') {
      if (!value[index] && index > 0) {
        // Move to previous input if current is empty
        const newValue = value.substring(0, index - 1) + value.substring(index);
        onChange(newValue);
        inputRefs.current[index - 1]?.focus();
      } else if (value[index]) {
        // Clear current input
        const newValue = value.substring(0, index) + value.substring(index + 1);
        onChange(newValue);
      }
    }
  };

  return (
    <View style={styles.container}>
      {Array.from({ length }).map((_, index) => (
        <TextInput
          key={index}
          ref={(ref) => {
            inputRefs.current[index] = ref;
          }}
          style={[
            styles.input,
            error && styles.inputError,
            focused === index && styles.inputFocused,
          ]}
          value={value[index] || ''}
          onChangeText={(text) => handleChangeText(text, index)}
          onKeyPress={(e) => handleKeyPress(e, index)}
          onFocus={() => setFocused(index)}
          onBlur={() => setFocused(null)}
          keyboardType="number-pad"
          maxLength={1}
          editable={editable}
          placeholder="•"
          placeholderTextColor="#ccc"
          selectTextOnFocus
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  input: {
    width:50,
    height: 80,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '600',
    color: '#1a1a1a',
    backgroundColor: '#fff',
  },
  inputError: {
    borderColor: '#ff3b30',
    backgroundColor: '#fff5f5',
  },
  inputFocused: {
    borderColor: '#16a34a',
  },
});

export default OtpInput;
