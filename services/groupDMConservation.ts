import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc, getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';

export type GroupMember = {
  uid: string;
  name: string;
  phone: string;
  photoURL: string;
  isAdmin: boolean;
  isCreator: boolean;
};

// Naya group banao — name, icon, members
export const createGroup = async (
  name: string,
  memberUids: string[],       
  iconURL: string = ''
): Promise<string> => {
  const currentUserId = auth.currentUser?.uid;
  const currentUserName = auth.currentUser?.displayName || 'Unknown';
  if (!currentUserId) throw new Error('Not authenticated');

  // Creator ko bhi members mein add karo
  const allMembers = [...new Set([currentUserId, ...memberUids])];

  // Group document banao
  const groupRef = await addDoc(collection(db, 'conversations'), {
    type: 'group',
    name: name.trim(),
    iconURL,
    createdBy: currentUserId,
    admins: [currentUserId],     // creator automatically admin
    members: allMembers,
    lastMessage: `${currentUserName} ne group banaya`,
    lastMessageTime: serverTimestamp(),
    lastMessageSenderId: currentUserId,
    createdAt: serverTimestamp(),
  });

  // System message bhejo
  await addDoc(
    collection(db, 'conversations', groupRef.id, 'messages'),
    {
      text: `${currentUserName} ne group banaya`,
      senderId: currentUserId,
      senderName: currentUserName,
      type: 'system',
      createdAt: serverTimestamp(),
      readBy: [currentUserId],
    }
  );

  return groupRef.id;
};


export const sendGroupMessage = async (
  groupId: string,
  text: string
): Promise<void> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) throw new Error('Not authenticated');
  if (!text.trim()) return;

  const userDoc = await getDoc(doc(db, 'users', currentUserId));
  const senderName = userDoc.exists()
    ? userDoc.data().name || 'Unknown'
    : 'Unknown';

  await addDoc(
    collection(db, 'conversations', groupId, 'messages'),
    {
      text: text.trim(),
      senderId: currentUserId,
      senderName,              
      type: 'text',
      createdAt: serverTimestamp(),
      readBy: [currentUserId],
    }
  );

  await updateDoc(doc(db, 'conversations', groupId), {
    lastMessage: text.trim(),
    lastMessageTime: serverTimestamp(),
    lastMessageSenderId: currentUserId,
  });
};


export const getGroupMembers = async (
  groupId: string
): Promise<GroupMember[]> => {
  const groupDoc = await getDoc(doc(db, 'conversations', groupId));
  if (!groupDoc.exists()) throw new Error('Group not found');

  const data = groupDoc.data();
  const memberUids: string[] = data.members || [];
  const adminUids: string[] = data.admins || [];
  const creatorUid: string = data.createdBy || '';

  const members = await Promise.all(
    memberUids.map(async (uid) => {
      const userDoc = await getDoc(doc(db, 'users', uid));
      const userData = userDoc.exists() ? userDoc.data() : {};
      return {
        uid,
        name: userData.name || 'Unknown',
        phone: userData.phone || '',
        photoURL: userData.photoURL || '',
        isAdmin: adminUids.includes(uid),    
        isCreator: uid === creatorUid,       
      } as GroupMember;
    })
  );

  return members.sort((a, b) => {
    if (a.isCreator) return -1;
    if (b.isCreator) return 1;
    if (a.isAdmin && !b.isAdmin) return -1;
    if (!a.isAdmin && b.isAdmin) return 1;
    return 0;
  });
};


export const addMemberToGroup = async (
  groupId: string,
  newMemberUid: string
): Promise<void> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) throw new Error('Not authenticated');

  const groupDoc = await getDoc(doc(db, 'conversations', groupId));
  const admins: string[] = groupDoc.data()?.admins || [];
  if (!admins.includes(currentUserId)) throw new Error('Sirf admin add kar sakta hai');

  const newUserDoc = await getDoc(doc(db, 'users', newMemberUid));
  const newUserName = newUserDoc.data()?.name || 'Someone';
  const myName = (await getDoc(doc(db, 'users', currentUserId))).data()?.name  || 'Admin';

  await updateDoc(doc(db, 'conversations', groupId), {
    members: arrayUnion(newMemberUid),
  });

  await addDoc(
    collection(db, 'conversations', groupId, 'messages'),
    {
      text: `${myName} ne ${newUserName} ko add kiya`,
      senderId: currentUserId,
      senderName: myName,
      type: 'system',
      createdAt: serverTimestamp(),
      readBy: [currentUserId],
    }
  );
};


export const removeMemberFromGroup = async (
  groupId: string,
  memberUid: string
): Promise<void> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) throw new Error('Not authenticated');

  const groupDoc = await getDoc(doc(db, 'conversations', groupId));
  const admins: string[] = groupDoc.data()?.admins || [];
  if (!admins.includes(currentUserId)) throw new Error('Sirf admin remove kar sakta hai');

  const removedName = (await getDoc(doc(db, 'users', memberUid))).data()?.name || 'Member';
  const myName = (await getDoc(doc(db, 'users', currentUserId))).data()?.name || 'Admin';

  await updateDoc(doc(db, 'conversations', groupId), {
    members: arrayRemove(memberUid),
    admins: arrayRemove(memberUid),
  });

  await addDoc(
    collection(db, 'conversations', groupId, 'messages'),
    {
      text: `${myName} ne ${removedName} ko hataya`,
      senderId: currentUserId,
      senderName: myName,
      type: 'system',
      createdAt: serverTimestamp(),
      readBy: [currentUserId],
    }
  );
};

export const makeAdmin = async (
  groupId: string,
  memberUid: string
): Promise<void> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) throw new Error('Not authenticated');

  const groupDoc = await getDoc(doc(db, 'conversations', groupId));
  const admins: string[] = groupDoc.data()?.admins || [];
  if (!admins.includes(currentUserId)) throw new Error('Sirf admin promote kar sakta hai');

  const memberName = (await getDoc(doc(db, 'users', memberUid))).data()?.name || 'Member';
  const myName = (await getDoc(doc(db, 'users', currentUserId))).data()?.name || 'Admin';

  await updateDoc(doc(db, 'conversations', groupId), {
    admins: arrayUnion(memberUid),
  });

  await addDoc(
    collection(db, 'conversations', groupId, 'messages'),
    {
      text: `${memberName} ab admin hai`,
      senderId: currentUserId,
      senderName: myName,
      type: 'system',
      createdAt: serverTimestamp(),
      readBy: [currentUserId],
    }
  );
};


export const removeAdmin = async (
  groupId: string,
  memberUid: string
): Promise<void> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) throw new Error('Not authenticated');

  const groupDoc = await getDoc(doc(db, 'conversations', groupId));
  const data = groupDoc.data();
  const admins: string[] = data?.admins || [];

  if (!admins.includes(currentUserId)) throw new Error('Permission nahi hai');
  if (memberUid === data?.createdBy) throw new Error('Creator ka admin nahi hata sakte');

  await updateDoc(doc(db, 'conversations', groupId), {
    admins: arrayRemove(memberUid),
  });
};

export const leaveGroup = async (groupId: string): Promise<void> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) throw new Error('Not authenticated');

  const groupDoc = await getDoc(doc(db, 'conversations', groupId));
  const data = groupDoc.data();
  const admins: string[] = data?.admins || [];
  const members: string[] = data?.members || [];
  const myName = (await getDoc(doc(db, 'users', currentUserId))).data()?.name || 'Someone';

  const otherAdmins = admins.filter((uid) => uid !== currentUserId);
  const otherMembers = members.filter((uid) => uid !== currentUserId);

  if (admins.includes(currentUserId) && otherAdmins.length === 0 && otherMembers.length > 0) {
    const newAdmin = otherMembers[0];
    await updateDoc(doc(db, 'conversations', groupId), {
      admins: arrayUnion(newAdmin),
    });
  }

  await updateDoc(doc(db, 'conversations', groupId), {
    members: arrayRemove(currentUserId),
    admins: arrayRemove(currentUserId),
  });

  await addDoc(
    collection(db, 'conversations', groupId, 'messages'),
    {
      text: `${myName} ne group chhoda`,
      senderId: currentUserId,
      senderName: myName,
      type: 'system',
      createdAt: serverTimestamp(),
      readBy: [],
    }
  );
};


export const updateGroupInfo = async (
  groupId: string,
  updates: { name?: string; iconURL?: string }
): Promise<void> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) throw new Error('Not authenticated');

  const groupDoc = await getDoc(doc(db, 'conversations', groupId));
  const admins: string[] = groupDoc.data()?.admins || [];
  if (!admins.includes(currentUserId)) throw new Error('Sirf admin update kar sakta hai');

  await updateDoc(doc(db, 'conversations', groupId), {
    ...(updates.name && { name: updates.name.trim() }),
    ...(updates.iconURL !== undefined && { iconURL: updates.iconURL }),
  });
};


export const deleteGroup = async (groupId: string): Promise<void> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) throw new Error('Not authenticated');

  const groupDoc = await getDoc(doc(db, 'conversations', groupId));
  const admins: string[] = groupDoc.data()?.admins || [];
  if (!admins.includes(currentUserId)) throw new Error('Sirf admin delete kar sakta hai');

  const messagesSnap = await getDocs(
    query(
      collection(db, 'conversations', groupId, 'messages'),
      orderBy('createdAt', 'asc')
    )
  );

  const batch = writeBatch(db);
  messagesSnap.docs.forEach((d) => batch.delete(d.ref));
  batch.delete(doc(db, 'conversations', groupId)); 
  await batch.commit();
};


export const isCurrentUserAdmin = async (groupId: string): Promise<boolean> => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) return false;

  const groupDoc = await getDoc(doc(db, 'conversations', groupId));
  const admins: string[] = groupDoc.data()?.admins || [];
  return admins.includes(currentUserId);
};