import { useDispatch, useSelector, TypedUseSelectorHook } from 'react-redux';
import type { RootState, AppDispatch } from './store';
import { setUser, logout as logoutAction, setIsLoading, restoreUser, setUid, setPhone, setConfirmationResult } from './slices/authSlice';

// Typed hooks
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

// Auth hooks
export const useAuth = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const isLoading = useAppSelector((state) => state.auth.isLoading);
  const uid = useAppSelector((state) => state.auth.uid);
  const phone = useAppSelector((state) => state.auth.phone);
  const confirmationResult = useAppSelector((state) => state.auth.confirmationResult);

  return {
    user,
    isLoading,
    uid,
    phone,
    confirmationResult,
    setUser: (newUser: typeof user) => dispatch(setUser(newUser)),
    logout: () => dispatch(logoutAction()),
    setIsLoading: (loading: boolean) => dispatch(setIsLoading(loading)),
    restoreUser: (newUser: typeof user) => dispatch(restoreUser(newUser)),
    setUid: (newUid: string) => dispatch(setUid(newUid)),
    setPhone: (newPhone: string) => dispatch(setPhone(newPhone)),
    setConfirmationResult: (result: any) => dispatch(setConfirmationResult(result)),
  };
};

// Combined hook (for screens that need auth state)
export const useAppState = () => {
  const auth = useAuth();

  return {
    ...auth,
  };
};
