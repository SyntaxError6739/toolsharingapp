import React from 'react';
import { Text, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

export default function ScreenHeader({ eyebrow, title, subtitle }) {
  return (
    <View style={styles.header}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.headerTitle}>{title}</Text>
      {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}
