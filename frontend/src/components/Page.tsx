import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

interface PageProps {
  children: ReactNode;
  footer?: ReactNode; // a bar fixed under the page, e.g. Call and WhatsApp on a phone
}

// One scrolling page, with an optional fixed bar under it.
export function Page({ children, footer }: PageProps) {
  return (
    <View style={styles.page}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: 0 },
  scroll: { flex: 1 },
  content: { flexGrow: 1 },
});
