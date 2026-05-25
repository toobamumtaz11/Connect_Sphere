// services/contactsService.ts
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db, auth } from '../config/firebase';
import { normalizePhoneNumber } from '@/utils/phone';

type AppContact = {
  _id: string;
  user: string;
  phone: string;
};

export const importContactsFromFirebase = async (
  rawNumbers: string[]
): Promise<AppContact[]> => {

  const currentUserPhone = auth.currentUser?.phoneNumber;
  console.log('Current user phone:', currentUserPhone);
  const normalized = rawNumbers
    .map((n) => normalizePhoneNumber(n))
    .filter((n): n is string => n !== null && n !== currentUserPhone);

  const uniqueNumbers = [...new Set(normalized)];
   console.log('Normalized and unique phone numbers:', uniqueNumbers.length);
  if (uniqueNumbers.length === 0) return [];

  const testSnapshot = await getDocs(collection(db, 'users'));
  console.log('=== ALL USERS IN FIRESTORE ===');
  testSnapshot.docs.forEach(doc => {
    console.log('User:', doc.data().name, '| Phone:', doc.data().phone);
    });
  const results: AppContact[] = [];
  const chunkSize = 10;

  for (let i = 0; i < uniqueNumbers.length; i += chunkSize) {
    const chunk = uniqueNumbers.slice(i, i + chunkSize);

    const q = query(
      collection(db, 'users'),
      where('phone', 'in', chunk)          
    );

    const snapshot = await getDocs(q);
    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      results.push({
        _id: doc.id,                      
        user: data.name,
        phone: data.phone,
      });
    });
  }

  return results;
};