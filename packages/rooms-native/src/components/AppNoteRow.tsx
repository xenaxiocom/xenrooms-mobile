// Platform step 164: a message of an app that only this person sees, as in the web client:
// on a muted background, "Only visible to you", "Dismiss".
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRoomsI18n } from '../i18n/context';
import type { AppNote } from '../matrix/notes';
import { useRoomsTheme } from '../theme-context';

export function AppNoteRow({ note, author, time, onDismiss }: { note: AppNote; author: string; time: string; onDismiss: () => void }) {
  const theme = useRoomsTheme();
  const { t } = useRoomsI18n();
  return (
    <View style={[styles.note, { backgroundColor: theme.muted }]}>
      <View style={styles.head}>
        <Text style={[styles.sender, { color: theme.foreground }]} numberOfLines={1}>
          {author}
        </Text>
        <Text style={[styles.small, { color: theme.mutedForeground }]}>{note.threadRoot ? `${time} · ${t('chat.thread')}` : time}</Text>
      </View>
      <Text style={[styles.body, { color: theme.foreground }]} selectable>
        {note.body}
      </Text>
      {note.links.length > 0 && (
        <View style={styles.links}>
          {note.links.map((link, i) => (
            <Pressable
              key={`${i}-${link.url}`}
              onPress={() => void Linking.openURL(link.url).catch(() => undefined)}
              accessibilityRole="link"
              style={[styles.link, { borderColor: theme.border, backgroundColor: theme.card }]}
            >
              <Text style={{ color: theme.primary, fontWeight: '600' }}>{link.text}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.foot}>
        <Text style={[styles.small, styles.only, { color: theme.mutedForeground }]}>{t('chat.note_only_you')}</Text>
        <Pressable onPress={onDismiss} accessibilityRole="button" hitSlop={12}>
          <Text style={[styles.small, { color: theme.primary, fontWeight: '600' }]}>{t('chat.note_dismiss')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { marginHorizontal: 8, marginVertical: 6, paddingHorizontal: 8, paddingVertical: 8, borderRadius: 8 },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 2 },
  sender: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  body: { fontSize: 16, lineHeight: 22 },
  small: { fontSize: 12 },
  only: { flexShrink: 1 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  link: { minHeight: 40, justifyContent: 'center', borderWidth: 1, borderRadius: 8, paddingHorizontal: 12 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
});
