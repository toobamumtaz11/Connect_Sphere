import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Chat, User } from '../api/chat';
import { MaterialIcons } from '@expo/vector-icons';

interface ChatItemProps {
  chat: Chat;
  onPress: () => void;
  isActive?: boolean;
}

export const ChatItem: React.FC<ChatItemProps> = ({
  chat,
  onPress,
  isActive = false,
}) => {
  const getDisplayName = () => {
    if (chat.isGroupChat) {
      return chat.chatName;
    }
    // For DM, show the other user's name
    return chat.users[0]?.name || 'Unknown';
  };

  const getLastMessage = () => {
    if (chat.latestMessage) {
      return chat.latestMessage.content.substring(0, 50);
    }
    return 'No messages yet';
  };

  return (
    <TouchableOpacity
      style={[styles.container, isActive && styles.activeContainer]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {getDisplayName().charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {getDisplayName()}
        </Text>
        <Text style={styles.lastMessage} numberOfLines={1}>
          {getLastMessage()}
        </Text>
      </View>
      {chat.isGroupChat && (
        <MaterialIcons name="group" size={20} color="#666" />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    backgroundColor: '#fff',
  },
  activeContainer: {
    backgroundColor: '#f5f5f5',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#007bff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 20,
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  lastMessage: {
    fontSize: 14,
    color: '#666',
  },
});
