import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  backgroundColor?: string;
  style?: ViewStyle;
}

const Avatar: React.FC<AvatarProps> = ({
  name,
  size = 'md',
  backgroundColor = '#16a34a',
  style,
}) => {
  const initial = name.charAt(0).toUpperCase();

  const sizeConfig = {
    sm: { width: 36, height: 36, fontSize: 14 },
    md: { width: 48, height: 48, fontSize: 18 },
    lg: { width: 64, height: 64, fontSize: 24 },
  };

  const config = sizeConfig[size];
  const radius = config.width / 2;

  return (
    <View
      style={[
        styles.avatar,
        {
          width: config.width,
          height: config.height,
          borderRadius: radius,
          backgroundColor,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            fontSize: config.fontSize,
          },
        ]}
      >
        {initial}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  avatar: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    color: '#fff',
    fontWeight: '700',
  },
});

export default Avatar;
