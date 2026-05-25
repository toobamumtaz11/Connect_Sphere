import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { FirebaseRecaptchaVerifierModal } from 'expo-firebase-recaptcha';
import { firebaseConfig } from '../../config/firebase';
import { useRouter } from 'expo-router';
import { useDispatch } from 'react-redux';

import { normalizePhoneNumber } from '@/utils/phone';
import { sendOtpApi } from '../../api/auth';
import { setPhone, setConfirmationResult, setIsLoading } from '../../store/slices/authSlice';
import Button from '../../components/Button';

export default function LoginScreen() {
  const [phone, setPhoneState] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string }>({});

  const recaptchaVerifierRef = useRef<FirebaseRecaptchaVerifierModal>(null);

  const router = useRouter();
  const dispatch = useDispatch();

  const validatePhone = () => {
    const newErrors: { phone?: string } = {};
    const formattedPhone = normalizePhoneNumber(phone);

    if (!formattedPhone) {
      newErrors.phone = 'Enter phone number in a valid format, e.g. +923001234567';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendOtp = async () => {
    if (!validatePhone()) return;

    if (!recaptchaVerifierRef.current) {
      Alert.alert('Error', 'reCAPTCHA not ready. Please try again.');
      return;
    }

    const formattedPhone = normalizePhoneNumber(phone);
    if (!formattedPhone) {
      Alert.alert('Error', 'Invalid phone number format. use +92XXXXXXXXXX or country code format.');
      return;
    }

    setLoading(true);
    dispatch(setIsLoading(true));

    try {
      console.log('Sending OTP to:', formattedPhone);

      const verificationId = await sendOtpApi(formattedPhone, recaptchaVerifierRef.current);

      dispatch(setPhone(formattedPhone));
      dispatch(setConfirmationResult(verificationId));

      Alert.alert('Success', `OTP sent to ${formattedPhone}`);
      router.push('/otp-verification');

    } catch (err: any) {
      console.log('OTP ERROR:', err);

      let message = 'Failed to send OTP';

      if (err?.code === 'auth/invalid-phone-number') {
        message = 'Invalid phone number format';
      } else if (err?.code === 'auth/too-many-requests') {
        message = 'Too many requests. Try again later.';
      } else if (err?.code === 'auth/argument-error') {
        message = 'reCAPTCHA verification failed. Please try again.'; 
      } else if (err?.message) {
        message = err.message;
      }

      Alert.alert('Error', message);

    } finally {
      setLoading(false);
      dispatch(setIsLoading(false));
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <FirebaseRecaptchaVerifierModal
        ref={recaptchaVerifierRef}
        firebaseConfig={firebaseConfig}
        attemptInvisibleVerification={true} 
      />

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerContainer}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>C</Text>
          </View>
          <Text style={styles.appName}>ConnectSph</Text>
          <Text style={styles.tagline}>STAY CONNECTED</Text>
        </View>

        <View style={styles.formContainer}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone Number</Text>

            <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
              <Text style={styles.countryCode}>+92</Text>
              <TextInput
                style={styles.input}
                placeholder="3001234567"
                value={phone.replace(/^\+92/, '')}
                onChangeText={(text) => {
                  setPhoneState(text ? '+92' + text : '');
                  if (errors.phone) setErrors({});
                }}
                keyboardType="number-pad"
                editable={!loading}
                placeholderTextColor="#999"
              />
            </View>

            {errors.phone && (
              <Text style={styles.errorText}>{errors.phone}</Text>
            )}
          </View>
        </View>

        <Button
          title={loading ? 'Sending...' : 'Send OTP'}
          onPress={handleSendOtp}
          loading={loading}
          disabled={loading}
          style={styles.button}
        />

        <View style={styles.footerContainer}>
          <TouchableOpacity onPress={() => router.push('/signup')}>
            <Text style={styles.switchText}>
              Don't have an account?{' '}
              <Text style={styles.switchTextBold}>Create one</Text>
            </Text>
          </TouchableOpacity>

          <View style={styles.termsContainer}>
            <TouchableOpacity>
              <Text style={styles.termsText}>Terms</Text>
            </TouchableOpacity>
            <Text style={styles.termsSeparator}>•</Text>
            <TouchableOpacity>
              <Text style={styles.termsText}>Privacy</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#0f172a' 
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  logoContainer: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: '#16a34a',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
  },
  appName: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  tagline: {
    fontSize: 12,
    color: '#16a34a',
    fontWeight: '600',
    letterSpacing: 2,
  },
  formContainer: {
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 10,
    backgroundColor: '#1a2332',
    overflow: 'hidden',
  },
  inputWrapperError: {
    borderColor: '#ff3b30',
  },
  countryCode: {
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    paddingRight: 14,
    fontSize: 16,
    color: '#fff',
  },
  errorText: {
    color: '#ff3b30',
    fontSize: 12,
    marginTop: 8,
  },
  button: {
    marginBottom: 24,
  },
  footerContainer: {
    alignItems: 'center',
    gap: 20,
  },
  switchText: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 14,
  },
  switchTextBold: {
    color: '#16a34a',
    fontWeight: '600',
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  termsText: {
    color: '#16a34a',
    fontSize: 12,
    fontWeight: '500',
  },
  termsSeparator: {
    color: '#16a34a',
  },
});