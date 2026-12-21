import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatDate } from '../../api/mapListing';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useToast } from '../../components/Toast';
import { useLang } from '../../hooks/useFormat';
import { usePostUpdate, useRemoveUpdate, useTeamUpdates } from '../../hooks/useTeamUpdates';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { AdminPage } from './AdminPage';

// More > Post an update: a message for all sellers. It shows in their Alerts for 30 days.
export function PostUpdateScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const toast = useToast();
  const updates = useTeamUpdates(true);
  const post = usePostUpdate();
  const remove = useRemoveUpdate();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [problem, setProblem] = useState(false);

  const send = () => {
    if (title.trim().length < 3 || body.trim().length < 3) return setProblem(true);
    setProblem(false);
    post.mutate(
      { title: title.trim(), body: body.trim() },
      {
        onSuccess: () => {
          setTitle('');
          setBody('');
          toast(t('admin.update.posted'));
        },
        onError: () => setProblem(true),
      },
    );
  };

  return (
    <AdminPage title={t('admin.more.update')} lead={t('admin.update.lead')}>
      <View style={styles.column}>
        <Field label={t('admin.update.title')} value={title} onChangeText={setTitle} maxLength={80} />
        <Field label={t('admin.update.body')} value={body} onChangeText={setBody} maxLength={500} multiline />
        {problem ? (
          <Text size={13} weight={700} color={colors.danger} accessibilityRole="alert">
            {t('admin.update.problem')}
          </Text>
        ) : null}
        <View style={styles.send}>
          <Button label={t('admin.update.post')} variant="primary" disabled={post.isPending} onPress={send} />
        </View>
        <Text size={16} weight={800} style={styles.heading}>
          {t('admin.update.recent')}
        </Text>
        {updates.isPending ? <StateNotice kind="loading" /> : null}
        {updates.isError ? <StateNotice kind="error" onRetry={() => void updates.refetch()} /> : null}
        {updates.data?.length === 0 ? (
          <Text size={14} muted>
            {t('admin.update.none')}
          </Text>
        ) : null}
        {updates.data?.map((u) => (
          <View key={u.id} style={styles.card}>
            <Text size={15} weight={800}>
              {u.title}
            </Text>
            <Text size={14} style={styles.text}>
              {u.body}
            </Text>
            <View style={styles.foot}>
              <Text size={12} muted>
                {formatDate(u.created_at, lang)}
              </Text>
              <Button
                label={t('admin.update.remove')}
                variant="small"
                disabled={remove.isPending}
                onPress={() => remove.mutate(u.id, { onSuccess: () => toast(t('admin.update.removed')) })}
              />
            </View>
          </View>
        ))}
      </View>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: 660, alignSelf: 'center' },
  send: { marginTop: 14 },
  heading: { marginTop: 28, marginBottom: 10 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 10,
  },
  text: { marginTop: 4, lineHeight: 21 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
});
