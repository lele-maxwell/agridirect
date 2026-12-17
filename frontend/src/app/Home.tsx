// Starter screen. It only proves that the build, the checks and the Docker image work.
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';

export default function Home() {
  return (
    <View style={styles.page}>
      <Text accessibilityRole="header" style={styles.title}>
        AgriDirect
      </Text>
      <Text style={styles.sub}>Farm produce, direct from farmers</Text>
      <StatusBar style="dark" />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  title: { fontSize: 32, fontWeight: '800', color: colors.primary },
  sub: { fontSize: 15, color: colors.muted, marginTop: 4 },
});
