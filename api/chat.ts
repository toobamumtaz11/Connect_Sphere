import axiosInstance from '../constants/axiosInstance';

export interface Chat {
  _id: string;
  chatName: string;
  isGroupChat: boolean;
  users: User[];
  latestMessage?: Message;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  _id: string;
  username: string;
  email: string;
  phone: string;
}

export interface Message {
  _id: string;
  sender: User;
  content: string;
  chat: string;
  createdAt: string;
  updatedAt: string;
}


export const accessOrChatApi = async (userId: string): Promise<Chat> => {
  try {
    const response = await axiosInstance.post('chat/access-or-chat', {
      userId,
    });
    return response.data;
  } catch (error) {
    console.error('Access or chat error:', error);
    throw error;
  }
};

export const fetchChatsApi = async (): Promise<Chat[]> => {
  try {
    const response = await axiosInstance.get('chat/fetch-chats');
    return response.data;
  } catch (error) {
    console.error('Fetch chats error:', error);
    throw error;
  }
};

export const createGroupChatApi = async (
  name: string,
  users: string[]
): Promise<Chat> => {
  try {
    const response = await axiosInstance.post('chat/create-group-chat', {
      name,
      users,
    });
    return response.data;
  } catch (error) {
    console.error('Create group chat error:', error);
    throw error;
  }
};

