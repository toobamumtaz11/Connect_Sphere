import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { auth } from "../../config/firebase";
import {
  sendMessage,
  subscribeToMessages,
  markMessagesAsRead,
  getReadStatus,
  type Message,
} from "../../services/conservationService";

export default function DMChatScreen() {
  const router = useRouter();
  const {
    conversationId: routeConversationId,
    chatId,
    otherUserName,
    members,
  } = useLocalSearchParams<{
    conversationId?: string;
    chatId?: string;
    otherUserName?: string;
    members?: string;
  }>();

  const conversationId = routeConversationId || chatId || "";
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const flatListRef = useRef<FlatList>(null);
  const currentUserId = auth.currentUser?.uid || "";
  const membersList: string[] = members ? JSON.parse(members) : [];

  useEffect(() => {
    if (!conversationId) return;

    const unsubscribe = subscribeToMessages(conversationId, (msgs) => {
      setMessages(msgs);
      setLoading(false);
      markMessagesAsRead(conversationId).catch((error) => {
        console.warn("markMessagesAsRead error:", error);
      });
    });

    return () => unsubscribe();
  }, [conversationId]);

  const handleSend = async () => {
    if (!inputText.trim() || sending) return;
    const text = inputText.trim();
    setInputText("");
    setSending(true);
    try {
      await sendMessage(conversationId, text);
    } catch (err) {
      console.error("Send error:", err);
    } finally {
      setSending(false);
    }
  };

  const getTickSymbol = (msg: Message): string => {
    if (msg.senderId !== currentUserId) return "";
    const status = getReadStatus(msg, membersList, currentUserId);
    if (status === "read") return "✓✓";
    if (status === "delivered") return "✓✓";
    return "✓";
  };

  const getTickColor = (msg: Message): string => {
    if (msg.senderId !== currentUserId) return "transparent";
    const status = getReadStatus(msg, membersList, currentUserId);
    return status === "read" ? "#4fc3f7" : "rgba(255,255,255,0.6)";
  };

  const formatTime = (timestamp: any): string => {
    if (!timestamp?.toDate) return "";
    return timestamp.toDate().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderMessage = ({ item, index }: { item: Message; index: number }) => {
    const isMe = item.senderId === currentUserId;

    const showDate =
      index === 0 ||
      (() => {
        const prev = messages[index - 1];
        if (!item.createdAt?.toDate || !prev?.createdAt?.toDate) return false;
        return (
          item.createdAt.toDate().toDateString() !==
          prev.createdAt.toDate().toDateString()
        );
      })();

    return (
      <>
        {showDate && item.createdAt?.toDate && (
          <View style={styles.dateSeparator}>
            <Text style={styles.dateText}>
              {item.createdAt.toDate().toLocaleDateString([], {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </Text>
          </View>
        )}

        <View
          style={[
            styles.bubbleWrapper,
            isMe ? styles.myWrapper : styles.theirWrapper,
          ]}
        >
          <View
            style={[styles.bubble, isMe ? styles.myBubble : styles.theirBubble]}
          >
            <Text
              style={[
                styles.messageText,
                isMe ? styles.myText : styles.theirText,
              ]}
            >
              {item.text}
            </Text>
            <View style={styles.metaRow}>
              <Text
                style={[
                  styles.timeText,
                  isMe ? styles.myTime : styles.theirTime,
                ]}
              >
                {formatTime(item.createdAt)}
              </Text>
              {isMe && (
                <Text style={[styles.tick, { color: getTickColor(item) }]}>
                  {getTickSymbol(item)}
                </Text>
              )}
            </View>
          </View>
        </View>
      </>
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
      <StatusBar barStyle="light-content" backgroundColor="#10714a" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerAction}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>
              {(otherUserName || "U").charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.headerName}>{otherUserName || "Chat"}</Text>
            <Text style={styles.headerSubtitle}>online</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerAction}>
            <MaterialIcons name="location-on" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() =>
              router.push(
                `/group-detail?conversationId=${conversationId}&otherUserName=${encodeURIComponent(otherUserName || "Group")}`,
              )
            }
            style={styles.headerAction}
          >
            <MaterialIcons name="info" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: false })
          }
          onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={styles.emptyChat}>
              <Text style={styles.emptyChatText}>No messages yet</Text>
            </View>
          }
        />

        <View style={styles.inputBar}>
          <TouchableOpacity style={styles.iconButton}>
            <MaterialIcons name="sentiment-satisfied" size={22} color="#64748b" />
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Message..."
            placeholderTextColor="#94a3b8"
            multiline
            maxLength={1000}
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!inputText.trim() || sending) && styles.sendBtnDisabled,
            ]}
            onPress={handleSend}
            disabled={!inputText.trim() || sending}
            activeOpacity={0.8}
          >
            <MaterialIcons name="send" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#eef2f7" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "ios" ? 56 : 32,
    paddingBottom: 16,
    backgroundColor: "#10714a",
  },
  headerCenter: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginLeft: 4,
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  headerAvatarText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#10714a",
  },
  headerInfo: {
    marginLeft: 12,
    flex: 1,
  },
  headerName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
  },
  headerSubtitle: {
    color: "#d9faf0",
    fontSize: 12,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerAction: {
    padding: 8,
    marginLeft: 4,
  },

  messagesList: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  emptyChat: { flex: 1, justifyContent: "center", alignItems: "center", marginTop: 80 },
  emptyChatText: { color: "#64748b", fontSize: 15 },

  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderColor: "#d4d7de",
  },
  iconButton: {
    padding: 10,
    marginRight: 8,
    borderRadius: 16,
    backgroundColor: "#f8fafc",
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 999,
    backgroundColor: "#f8fafc",
    color: "#0f172a",
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    borderWidth: 1,
    borderColor: "#d4d7de",
  },
  sendBtn: {
    marginLeft: 10,
    backgroundColor: "#10714a",
    padding: 14,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  sendBtnDisabled: { backgroundColor: "#94a3b8" },

  bubbleWrapper: { marginVertical: 6, flexDirection: "row" },
  myWrapper: { justifyContent: "flex-end" },
  theirWrapper: { justifyContent: "flex-start" },
  bubble: {
    maxWidth: "82%",
    borderRadius: 18,
    padding: 14,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  myBubble: { backgroundColor: "#10714a", borderBottomRightRadius: 4 },
  theirBubble: {
    backgroundColor: "#fff",
    borderBottomLeftRadius: 4,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  messageText: { fontSize: 15, lineHeight: 22 },
  myText: { color: "#fff" },
  theirText: { color: "#0f172a" },
  metaRow: { marginTop: 8, flexDirection: "row", justifyContent: "flex-end", alignItems: "center" },
  timeText: { fontSize: 11, color: "rgba(255,255,255,0.8)" },
  myTime: { color: "rgba(255,255,255,0.8)" },
  theirTime: { color: "#64748b" },
  tick: { fontSize: 12, marginLeft: 6 },

  dateSeparator: {
    alignSelf: "center",
    marginVertical: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: "#d9e6f4",
    borderRadius: 20,
  },
  dateText: { color: "#334155", fontSize: 12 },
});
