import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { verifyOtpApi, checkUserExistsApi } from '../../api/auth';
import { setUid } from '../../store/slices/authSlice';
import { useDispatch, useSelector } from 'react-redux';
import OtpInput from '../../components/OtpInput';
import Button from '../../components/Button';

export default function OtpVerificationScreen() {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ otp?: string }>({});
  const [resendTimer, setResendTimer] = useState(0);
  const router = useRouter();
  const dispatch = useDispatch();
  
  const { confirmationResult, phone } = useSelector((state: any) => state.auth);

  useEffect(() => {
    let interval: any;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const validateOtp = () => {
    const newErrors: { otp?: string } = {};
    if (!otp.trim()) newErrors.otp = 'OTP is required';
    if (!/^\d{6}$/.test(otp)) newErrors.otp = 'OTP must be 6 digits';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleVerifyOtp = async () => {
    if (!validateOtp() || !confirmationResult) return;
    
    setLoading(true);
    try {
      const uid = await verifyOtpApi(confirmationResult, otp);
      console.log('OTP verified, UID:', uid);
      
      dispatch(setUid(uid));
      
      const userData = await checkUserExistsApi(uid);
      
      if (userData) {
        console.log('Existing user, redirecting to home');
        Alert.alert('Success', 'Logged in successfully');
        router.replace('/import-contacts');
      } else {
        console.log('New user, redirecting to profile setup');
        router.push('/signup');
      }
    } catch (err: any) {
      const errorMessage = err?.message?.includes('too-many-requests')
        ? 'Too many attempts. Please try again later.'
        : err?.message?.includes('invalid-verification-code')
        ? 'Invalid OTP. Please try again.'
        : err?.message || 'OTP verification failed';
      
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!confirmationResult || resendTimer > 0) return;
    
    setOtp('');
    setResendTimer(30);
    Alert.alert('OTP Resent', `A new OTP has been sent to ${phone}`);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
          disabled={loading}
        >
          <MaterialIcons name="arrow-back" size={24} color="#16a34a" />
        </TouchableOpacity>

        <View style={styles.headerContainer}>
          <Text style={styles.title}>Verify number</Text>
          <Text style={styles.subtitle}>6-digit code sent to</Text>
          <Text style={styles.phoneNumber}>{phone}</Text>
        </View>

        <View style={styles.formContainer}>
          <OtpInput
            length={6}
            value={otp}
            onChange={(value) => {
              setOtp(value);
              if (errors.otp) setErrors({ ...errors, otp: undefined });
            }}
            editable={!loading}
            error={!!errors.otp}
          />
          {errors.otp && <Text style={styles.errorText}>{errors.otp}</Text>}
        </View>

        <Button
          title="Verify"
          onPress={handleVerifyOtp}
          loading={loading}
          disabled={loading || otp.length !== 6}
          style={styles.button}
        />
        <TouchableOpacity
          onPress={handleResendOtp}
          disabled={resendTimer > 0 || loading}
          activeOpacity={0.7}
        >
          <Text style={styles.resendText}>
            {resendTimer > 0 
              ? `Didn't receive? Resend in ${resendTimer}s` 
              : "Didn't receive? "}
            {resendTimer === 0 && (
              <Text style={styles.resendTextBold}>Resend</Text>
            )}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 24,
    padding: 8,
  },
  headerContainer: {
    marginBottom: 48,
    marginVertical: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 4,
  },
  phoneNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#16a34a',
    textAlign: 'center',
  },
  formContainer: {
    marginBottom: 32,
    marginVertical: 40,
    alignItems: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    letterSpacing: 8,
    textAlign: 'center',
  },
  inputError: {
    borderColor: '#ff3b30',
    backgroundColor: '#fff5f5',
  },
  errorText: {
    color: '#ff3b30',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  button: {
    marginBottom: 24,
  },
  resendText: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 14,
  },
  resendTextBold: {
    color: '#16a34a',
    fontWeight: '600',
  },
  resendTextDisabled: {
    color: '#64748b',
  },
  backText: {
    textAlign: 'center',
    color: '#16a34a',
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 8,
  },
});
