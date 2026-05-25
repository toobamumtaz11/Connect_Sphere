import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';

export type Message = {
  id: string;
  text: string;
  type: 'text'| 'system';
  senderId: string;
  createdAt: Timestamp | null;
  readBy: string[];
  name?: string;
};

export type Conversation = {
  id: string;
  type: 'dm' | 'group';
  members: string[];
  lastMessage: string;
  lastMessageTime: Timestamp | null;
  lastMessageSenderId: string;
  name?: string;
  otherUser?: {
    uid: string;
    name: string;
    phone: string;
    photoURL: string;
  };
  group?: {
    name: string;
    iconUrl: string;
    admins: string[];
    createdBy: string;
  };
};

export const getOrCreateDMConversation = async (
  otherUserId: string
): Promise<string> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) throw new Error('Not authenticated');

  const q = query(
    collection(db, 'conversations'),
    where('type', '==', 'dm'),
    where('members', 'array-contains', currentUserId)
  );

  const snapshot = await getDocs(q);
  const existing = snapshot.docs.find((d) =>
    (d.data().members as string[]).includes(otherUserId)
  );

  if (existing) return existing.id;

  const ref = await addDoc(collection(db, 'conversations'), {
    type: 'dm',
    members: [currentUserId, otherUserId],
    lastMessage: '',
    lastMessageTime: serverTimestamp(),
    lastMessageSenderId: '',
    createdAt: serverTimestamp(),
  });

  return ref.id;
};

export const sendMessage = async (
  conversationId: string,
  text: string
): Promise<void> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) throw new Error('Not authenticated');
  if (!text.trim()) return;

  await addDoc(
    collection(db, 'conversations', conversationId, 'messages'),
    {
      text: text.trim(),
      senderId: currentUserId,
      createdAt: serverTimestamp(),
      readBy: [currentUserId],
    }
  );

  await updateDoc(doc(db, 'conversations', conversationId), {
    lastMessage: text.trim(),
    lastMessageTime: serverTimestamp(),
    lastMessageSenderId: currentUserId,
  });
};

export const subscribeToMessages = (
  conversationId: string,
  callback: (messages: Message[]) => void
): (() => void) => {
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'asc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const messages: Message[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Message, 'id'>),
      }));
      callback(messages);
    },
    (error) => {
      console.warn('subscribeToMessages Firestore error:', error);
    }
  );
};

export const subscribeToConversations = (
  callback: (conversations: Conversation[]) => void
): (() => void) => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) return () => {};

  const q = query(
    collection(db, 'conversations'),
    where('members', 'array-contains', currentUserId),
    orderBy('lastMessageTime', 'desc')
  );

  return onSnapshot(
    q,
    async (snapshot) => {
      const conversations: Conversation[] = await Promise.all(
        snapshot.docs.map(async (d) => {
          const data = d.data();

          if (data.type === 'dm') {
            const otherUserId = data.members.find(
              (m: string) => m !== currentUserId
            );
            let otherUser;
            if (otherUserId) {
              const userDoc = await getDoc(doc(db, 'users', otherUserId));
              if (userDoc.exists()) {
                otherUser = { uid: userDoc.id, ...userDoc.data() };
              }
            }
            return { id: d.id, ...data, otherUser } as Conversation;
          }

          return { id: d.id, ...data } as Conversation;
        })
      );

      callback(conversations);
    },
    (error) => {
      console.warn('subscribeToConversations error:', error);
    }
  );
};

export const markMessagesAsRead = async (
  conversationId: string
): Promise<void> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) return;

  const q = query(
    collection(db, 'conversations', conversationId, 'messages')
  );

  const snapshot = await getDocs(q);

  const updates = snapshot.docs
    .filter((d) => !(d.data().readBy as string[]).includes(currentUserId))
    .map((d) =>
      updateDoc(
        doc(db, 'conversations', conversationId, 'messages', d.id),
        { readBy: arrayUnion(currentUserId) }
      )
    );

  await Promise.all(updates);
};

export const getUnreadCount = (
  messages: Message[],
  currentUserId: string
): number => {
  return messages.filter(
    (m) => m.senderId !== currentUserId && !m.readBy.includes(currentUserId)
  ).length;
};

export type ReadStatus = 'sent' | 'delivered' | 'read';

export const getReadStatus = (
  message: Message,
  members: string[],
  currentUserId: string
): ReadStatus => {
  if (message.senderId !== currentUserId) return 'read';
  const others = members.filter((m) => m !== currentUserId);
  const allRead = others.every((uid) => message.readBy.includes(uid));
  if (allRead) return 'read';
  if (message.readBy.length > 1) return 'delivered';
  return 'sent';
};