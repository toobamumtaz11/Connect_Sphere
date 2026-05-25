import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../../api/chat';

export interface AuthUser extends User {
  token?: string;
  uid?: string; // Firebase User ID
}

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  uid: string | null; // Firebase UID
  phone: string | null; // Phone number for current auth flow
  confirmationResult: any; // For OTP confirmation
}

const initialState: AuthState = {
  user: null,
  isLoading: false,
  uid: null,
  phone: null,
  confirmationResult: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<AuthUser | null>) => {
      state.user = action.payload;
    },
    setIsLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    logout: (state) => {
      state.user = null;
      state.uid = null;
      state.phone = null;
      state.confirmationResult = null;
      AsyncStorage.removeItem('token');
      AsyncStorage.removeItem('uid');
    },
    restoreUser: (state, action: PayloadAction<AuthUser | null>) => {
      state.user = action.payload;
    },
    setUid: (state, action: PayloadAction<string>) => {
      state.uid = action.payload;
      AsyncStorage.setItem('uid', action.payload);
    },
    setPhone: (state, action: PayloadAction<string>) => {
      state.phone = action.payload;
    },
    setConfirmationResult: (state, action: PayloadAction<any>) => {
      state.confirmationResult = action.payload;
    },
  },
});

export const { setUser, setIsLoading, logout, restoreUser, setUid, setPhone, setConfirmationResult } = authSlice.actions;
export default authSlice.reducer;
