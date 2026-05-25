import axiosInstance from '../constants/axiosInstance';
import { Message, User } from './chat';

export const sendMessageApi = async (
  content: string,
  chatId: string
): Promise<Message> => {
  try {
    const response = await axiosInstance.post('message/send', {
      content,
      chatId,
    });
    return response.data;
  } catch (error) {
    console.error('Send message error:', error);
    throw error;
  }
};

export const getMessagesApi = async (chatId: string): Promise<Message[]> => {
  try {
    const response = await axiosInstance.get(`message/fetch-messages/${chatId}`);
    return response.data;
  } catch (error) {
    console.error('Get messages error:', error);
    throw error;
  }
};
