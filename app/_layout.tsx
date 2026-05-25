
import { Stack } from "expo-router";
import { Provider } from "react-redux";
import { store } from "../store/store";
import { useEffect, useState } from 'react';
import { useAppDispatch } from '../store/hooks';
import { restoreUser } from '../store/slices/authSlice';
import { auth } from '../config/firebase';
import { onAuthStateChanged } from 'firebase/auth';

export default function RootLayout() {
  return (
    <Provider store={store}>
      <RootLayoutContent />
    </Provider>
  );
}

function RootLayoutContent() {
  const [isReady, setIsReady] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const dispatch = useAppDispatch();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setIsLoggedIn(!!user);
      setIsReady(true);

      if (user) {
        dispatch(
          restoreUser({ uid: user.uid, token: '', phone: user.phoneNumber } as any)
        );
      }
    });

    return unsubscribe;
  }, [dispatch]);

  if (!isReady) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {!isLoggedIn ? (
        <Stack.Screen name="(auth)" />
      ) : (
        <>
          <Stack.Screen name="chats" />
          <Stack.Screen
            name="chat-detail"
            options={{
              presentation: 'modal',
            }}
          />
          <Stack.Screen
            name="new-chat"
            options={{
              presentation: 'modal',
            }}
          />
          <Stack.Screen
            name="profile"
            options={{
              presentation: 'modal',
            }}
          />
        </>
      )}
    </Stack>
  );
}
