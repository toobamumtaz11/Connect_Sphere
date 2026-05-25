import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import * as Contacts from "expo-contacts";
import { auth } from "../../config/firebase";
import { getOrCreateDMConversation } from "../../services/conservationService";
import { importContactsFromFirebase } from "@/services/contactService";

type AppContact = {
  _id: string;
  user: string;
  phone: string;
};

export default function NewChatScreen() {
  const router = useRouter();
  const [searchText, setSearchText] = useState("");
  const [recentUsers, setRecentUsers] = useState<AppContact[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAndImportContacts();
  }, []);

  const loadAndImportContacts = async () => {
    setLoading(true);

    const { status } = await Contacts.requestPermissionsAsync();

    if (status !== "granted") {
      Alert.alert(
        "Permission Denied",
        "Please allow access to contacts to proceed.",
      );
      setLoading(false);
      return;
    }

    try {
      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.PhoneNumbers],
      });

      const numbers = data
        .flatMap((c) => c.phoneNumbers || [])
        .map((p) => (p.number || "").replace(/\D/g, ""))
        .filter((n) => n.length > 0);

      if (numbers.length === 0) {
        Alert.alert("No Contacts", "No phone contacts found on your device.");
        setLoading(false);
        return;
      }

      const response = await importContactsFromFirebase(numbers);
      setRecentUsers(response);
    } catch (error) {
      Alert.alert("Error", "Failed to load contacts. Please try again.");
      console.error("Import contacts error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUserSelect = async (user: AppContact) => {
    try {
      setLoading(true);
      const currentUserId = auth.currentUser?.uid;
      if (!currentUserId) {
        throw new Error("Not authenticated");
      }

      const conversationId = await getOrCreateDMConversation(user._id);
      const params = new URLSearchParams({
        conversationId,
        otherUserName: user.user,
        members: JSON.stringify([currentUserId, user._id]),
      });

      router.push(`/chat-detail?${params.toString()}`);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to start chat");
      console.error("NewChatScreen handleUserSelect error:", error);
    } finally {
      setLoading(false);
    }
  };

  const UserListItem = ({ user }: { user: AppContact }) => (
    <TouchableOpacity
      style={styles.userItem}
      onPress={() => handleUserSelect(user)}
      activeOpacity={0.7}
    >
      <View style={styles.userAvatar}>
        <Text style={styles.avatarText}>
          {user.user.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{user.user}</Text>
        <Text style={styles.userEmail}>{user.phone}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={24} color="#999" />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
          <MaterialIcons name="arrow-back" size={24} color="#007bff" />
        </TouchableOpacity>
        <Text style={styles.title}>New Chat</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.searchContainer}>
        <MaterialIcons name="search" size={20} color="#999" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search users by email or username..."
          value={searchText}
          onChangeText={setSearchText}
          placeholderTextColor="#999"
        />
        {searchText ? (
          <TouchableOpacity onPress={() => setSearchText("")}>
            <MaterialIcons name="close" size={20} color="#999" />
          </TouchableOpacity>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007bff" />
        </View>
      ) : recentUsers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialIcons name="people" size={64} color="#ddd" />
          <Text style={styles.emptyText}>No users available</Text>
          <Text style={styles.emptySubtext}>
            Your recent contacts will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={recentUsers}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <UserListItem user={item} />}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    marginTop: Platform.OS === "ios" ? 40 : 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
    flex: 1,
    textAlign: "center",
  },
  placeholder: {
    width: 24,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 20,
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    fontSize: 14,
    color: "#1a1a1a",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#666",
    marginTop: 8,
  },
  listContent: {
    paddingVertical: 8,
  },
  userItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#007bff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 18,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 12,
    color: "#666",
  },
});
