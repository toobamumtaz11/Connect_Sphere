import { getOrCreateDMConversation } from '@/services/conservationService';
import { importContactsFromFirebase } from '@/services/contactService';
import { MaterialIcons } from '@expo/vector-icons';
import * as Contacts from 'expo-contacts';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Avatar from '../../components/Avatar';
import Button from '../../components/Button';
import { auth } from '../../config/firebase';

type AppContact = {
  _id: string;
  user: string;
  phone: string;
};

const ImportContact = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState<AppContact[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAndImportContacts();
  }, []);

  const loadAndImportContacts = async () => {
    setLoading(true);

    const { status } = await Contacts.requestPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Please allow access to contacts to proceed.');
      setLoading(false);
      return;
    }

    try {
      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.PhoneNumbers],
      });

      const numbers = data
        .flatMap((c) => c.phoneNumbers || [])
        .map((p) => (p.number || '').replace(/\D/g, ''))
        .filter((n) => n.length > 0);
        console.log('Extracted phone numbers from contacts:', numbers.length);
      if (numbers.length === 0) {
        Alert.alert('No Contacts', 'No phone contacts found on your device.');
        setLoading(false);
        return;
      }

      const response = await importContactsFromFirebase(numbers);
      console.log('Imported contacts from Firebase:', response);
      setContacts(response);
    } catch (error) {
      Alert.alert('Error', 'Failed to load contacts. Please try again.');
      console.error('Import contacts error:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAndImportContacts();
    setRefreshing(false);
  };

  const handleContactSelect = async (user: AppContact) => {
    try {
      setLoading(true);
      const currentUserId = auth.currentUser?.uid;
      if (!currentUserId) {
        Alert.alert('Error', 'You must be logged in to start a chat.');
        return;
      }

      const conversationId = await getOrCreateDMConversation(user._id);
      const params = new URLSearchParams({
        conversationId,
        otherUserName: user.user,
        members: JSON.stringify([currentUserId, user._id]),
      });

      router.push(`/chat-detail?${params.toString()}`);
    } catch (error: any) {
      console.error('handleContactSelect error:', error);
      Alert.alert('Error', error.message || 'Unable to open chat');
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    router.replace('/chats');
  };

  const handleSkip = () => {
    router.replace('/chats');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#16a34a" />
        <Text style={styles.loadingText}>Syncing your contacts...</Text>
      </View>
    );
  }

  const renderContact = ({ item }: { item: AppContact }) => (
    <TouchableOpacity
      style={styles.contactCard}
      activeOpacity={0.7}
      onPress={() => handleContactSelect(item)}
    >
      <Avatar name={item.user} size="md" />
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{item.user}</Text>
        <Text style={styles.contactPhone}>{item.phone}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={24} color="#cbd5e1" />
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📇</Text>
      <Text style={styles.emptyTitle}>No Registered Contacts</Text>
      <Text style={styles.emptyDescription}>
        None of your phone contacts are registered in the app yet.
      </Text>
      <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
        <Text style={styles.refreshButtonText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );

  const handleProfilePress = () => {
    if (!auth.currentUser) {
      router.replace('/login');
      return;
    }

    router.push('/profile');
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerCard}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Import Contacts</Text>

        <TouchableOpacity onPress={handleProfilePress} activeOpacity={0.7} style={styles.profileButton}>
          <MaterialIcons name="account-circle" size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <MaterialIcons name="search" size={20} color="#cbd5e1" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search contacts..."
          placeholderTextColor="#64748b"
        />
      </View>

      <FlatList
        data={contacts}
        keyExtractor={(item) => item._id}
        renderItem={renderContact}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={contacts.length === 0 ? styles.listEmptyContent : undefined}
        scrollEnabled={true}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#16a34a']} />
        }
        scrollEventThrottle={16}
      />

      <View style={styles.actionButtons}>
        <Button
          title="Skip"
          onPress={handleSkip}
          variant="secondary"
          style={styles.skipButton}
        />
        <Button
          title="Continue"
          onPress={handleContinue}
          style={styles.continueButton}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  headerCard: {
    backgroundColor: '#16a34a',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
    textAlign: 'center',
  },
  profileButton: {
    padding: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#dcfce7',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#1a2332',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#333',
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    marginLeft: 8,
    fontSize: 14,
    color: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f172a',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#94a3b8',
  },
  listEmptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  refreshButton: {
    backgroundColor: '#16a34a',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  refreshButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  contactCard: {
    backgroundColor: '#1a2332',
    marginHorizontal: 12,
    marginVertical: 6,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#2d3e52',
  },
  contactInfo: {
    flex: 1,
    marginLeft: 12,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  contactPhone: {
    fontSize: 12,
    color: '#94a3b8',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 20,
    borderTopWidth: 1,
    borderTopColor: '#2d3e52',
  },
  skipButton: {
    flex: 1,
  },
  continueButton: {
    flex: 1,
  },
  skipButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  continueButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
});

export default ImportContact;
  