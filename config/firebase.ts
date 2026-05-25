import { initializeApp } from 'firebase/app';
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { enableNetwork, getFirestore } from 'firebase/firestore';

// Firebase configuration
 export const firebaseConfig = {
  apiKey: "AIzaSyDyIp2wQIj8BUHxjVob_bo7ll78QgxfqTQ",
  authDomain: "connect-sphere-7f93d.firebaseapp.com",
  projectId: "connect-sphere-7f93d",
  storageBucket: "connect-sphere-7f93d.firebasestorage.app",
  messagingSenderId: "509589713304",
  appId: "1:509589713304:web:a3b719e782a7d0c009fbed",
  measurementId: "G-TJ7ZSGGX1K"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
auth.useDeviceLanguage();

export const db = getFirestore(app);
enableNetwork(db).catch(console.error);
export default app;
