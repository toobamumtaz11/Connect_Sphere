import { auth, db } from '../config/firebase';
import { signInWithPhoneNumber, PhoneAuthProvider, signInWithCredential, ConfirmationResult } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { BASE_URL } from '../constants/api';
import axiosInstance from '../constants/axiosInstance';

// DEPRECATED: Old email/password authentication (replaced with Firebase OTP)
// export async function loginApi(email: string, password: string) {
//     try {
//         const response  = await axiosInstance.post(`${BASE_URL}auth/login`, { email, password })
//         console.log('Login response:', response.data);
//         return response.data;
//         
//     } catch (error) {
//         console.log('Login error:', error);
//         throw error;
//     }   
// }

// DEPRECATED: Old email/password authentication (replaced with Firebase OTP)
// export async function signupApi(username: string, email: string, password: string , phone: string) {
//     try {
//         const response  = await axiosInstance.post(`${BASE_URL}auth/signup`, { username, email, password, phone })
//         console.log('Signup response:', response.data);
//         return response.data;
//         
//     } catch (error) {
//         console.log('Signup error:', error);
//         throw error;
//     }
// }

// FIREBASE OTP AUTHENTICATION FUNCTIONS


export async function sendOtpApi(
    phoneNumber: string,
    recaptchaVerifier: any
): Promise<string> {
    try {
        console.log('Sending OTP to:', phoneNumber);
        const provider = new PhoneAuthProvider(auth as any);
        const verificationId = await provider.verifyPhoneNumber(phoneNumber, recaptchaVerifier);
        console.log('OTP sent successfully, verificationId:', verificationId);
        return verificationId;
    } catch (error: any) {
        console.log('Send OTP error:', error);
        throw error;
    }
}

export async function verifyOtpApi(verificationId: string, otp: string): Promise<string> {
    try {
        console.log('Verifying OTP...');
        const credential = PhoneAuthProvider.credential(verificationId, otp);
        const result = await signInWithCredential(auth, credential as any);
        const uid = result.user.uid;
        console.log('OTP verified successfully. UID:', uid);
        return uid;
    } catch (error: any) {
        console.log('Verify OTP error:', error);
        throw error;
    }
}

/**
 * Check if user exists in Firestore
 * @param uid - Firebase user ID
 * @returns User data if exists, null otherwise
 */
export async function checkUserExistsApi(uid: string): Promise<any | null> {
    try {
        console.log('Checking if user exists...');
        const userRef = doc(db, 'users', uid);
        console.log('Fetching user document for UID:', uid);
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
            console.log('User exists:', userSnap.data());
            return userSnap.data();
        } else {
            console.log('User is new');
            return null;
        }
    } catch (error: any) {
        console.log('Check user error:', error);
        throw error;
    }
}

export async function saveUserProfileApi(uid: string, userData: {
    name: string;
    phone: string;
    createdAt?: Date;
    updatedAt?: Date;
}): Promise<void> {
    try {
        console.log('Saving user profile...');
        const userRef = doc(db, 'users', uid);
        await setDoc(userRef, {
            ...userData,
            createdAt: new Date(),
            updatedAt: new Date(),
            uid: uid,
        });
        console.log('User profile saved successfully');
    } catch (error: any) {
        console.log('Save profile error:', error);
        throw error;
    }
}

/**
 * Get current user data from Firebase
 * @returns Current user data
 */
export async function getCurrentUserApi(): Promise<any | null> {
    try {
        if (auth.currentUser) {
            const uid = auth.currentUser.uid;
            const userData = await checkUserExistsApi(uid);
            return userData;
        }
        return null;
    } catch (error: any) {
        console.log('Get current user error:', error);
        throw error;
    }
}

export async function importContactsApi(contacts: string[]) {
    console.log('Import Contacts API called with contacts:', contacts);
    try {
        const response  = await axiosInstance.post(`${BASE_URL}auth/import-contacts`, { contacts })
        console.log('Import Contacts response:', response);
        return response.data;
        
    } catch (error) {
        console.log('Import Contacts error:', error);
        throw error;
    }
}
