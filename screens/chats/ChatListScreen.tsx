import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Avatar from "../../components/Avatar";
import { auth } from "../../config/firebase";
import {
  subscribeToConversations,
  type Conversation,
} from "../../services/conservationService";

export default function ChatsScreen() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const currentUserId = auth.currentUser?.uid;

  useEffect(() => {
    if (!currentUserId) {
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeToConversations((data) => {
      setConversations(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [currentUserId]);

  const formatTime = (timestamp: any): string => {
    if (!timestamp) return "";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    if (isToday) {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    }
    return date.toLocaleDateString([], { day: "2-digit", month: "short" });
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push("/import-contacts");
    }
  };

  const renderItem = ({ item }: { item: Conversation }) => {
    const name =
      item.type === 'group'
        ? item.name || item.group?.name || 'Group'
        : item.otherUser?.name || item.otherUser?.phone || 'Unknown';
    const isLastMine = item.lastMessageSenderId === currentUserId;

    return (
      <TouchableOpacity
        style={styles.chatCard}
        activeOpacity={0.8}
        onPress={() =>
          router.push({
            pathname: "/chat-detail",
            params: {
              conversationId: item.id,
              otherUserId: item.otherUser?.uid || "",
              otherUserName: name,
              members: JSON.stringify(item.members),
            },
          })
        }
      >
        <Avatar name={name} size="md" />

        <View style={styles.info}>
          <View style={styles.topRow}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.time}>{formatTime(item.lastMessageTime)}</Text>
          </View>
          <View style={styles.bottomRow}>
            <Text style={styles.lastMessage} numberOfLines={1}>
              {isLastMine ? "✓ " : ""}
              {item.lastMessage || "Start the conversation"}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007bff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={handleBack} style={styles.headerButton}>
            <MaterialIcons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Chats</Text>
            <Text style={styles.headerSubtitle}>Recent conversations</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => router.push("/new-group")}
            style={styles.headerButton}
          >
            <MaterialIcons name="group-add" size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/import-contacts")}
            style={styles.headerButton}
          >
            <MaterialIcons name="add" size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/import-contacts")}
            style={styles.headerButton}
          >
            <MaterialIcons name="search" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>💬</Text>
            <Text style={styles.emptyTitle}>No Chats</Text>
            <Text style={styles.emptyText}>Start a conversation now!</Text>
            <TouchableOpacity
              style={styles.startBtn}
              onPress={() => router.push("/new-group")}
            >
              <Text style={styles.startBtnText}>Create Group</Text>
            </TouchableOpacity>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        scrollEventThrottle={16}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#071d15",
  },
  center: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center" 
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 60 : 24,
    paddingBottom: 16,
    backgroundColor: "#10714a",
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#fff",
  },
  headerSubtitle: {
    fontSize: 13,
    color: "rgba(255,255,255,0.8)",
  },
  chatCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 18,
    backgroundColor: "#0f2f23",
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 3,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#16a34a",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { 
    color: "#fff", 
    fontSize: 20, 
    fontWeight: "700" 
  },
  info: { 
    flex: 1, 
    marginLeft: 12 
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  name: { 
    fontSize: 16, 
    fontWeight: "600", 
    color: "#fff", 
    flex: 1 
  },
  time: { 
    fontSize: 12, 
    color: "#64748b", 
    marginLeft: 8 
  },
  bottomRow: { 
    flexDirection: "row", 
    alignItems: "center" 
  },
  lastMessage: { 
    fontSize: 13, 
    color: "#94a3b8", 
    flex: 1 
  },
  separator: { 
    height: 1, 
    backgroundColor: "#1a2332", 
    marginLeft: 78 
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: "#94a3b8",
    textAlign: "center",
    marginBottom: 24,
  },
  startBtn: {
    backgroundColor: "#16a34a",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  startBtnText: { 
    color: "#fff", 
    fontWeight: "600", 
    fontSize: 15 
  },
});
