import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';

import type { ApiProfile } from '../../api/types';
import { Button } from '../../components/Button';
import { Text } from '../../components/Text';
import { useRemovePhoto, useSendMedia } from '../../hooks/useSellerMedia';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

// The shop's profile photo, and (for a cooperative being checked) the certificate photo.
export function SellerMedia({ profile }: { profile: ApiProfile }) {
  const { t } = useTranslation();
  const photo = useSendMedia('photo');
  const certificate = useSendMedia('certificate');
  const remove = useRemovePhoto();
  const waiting = profile.account_status === 'pending' || profile.account_status === 'rejected';
  const showCertificate = profile.role === 'cooperative' && waiting;
  return (
    <>
      <View style={styles.box}>
        <Text size={13} weight={700} style={styles.label}>
          {t('sell.media.photoTitle')}
        </Text>
        <View style={styles.row}>
          {profile.photo_url ? (
            <Image
              source={{ uri: profile.photo_url }}
              style={styles.image}
              accessibilityIgnoresInvertColors
            />
          ) : null}
          <View style={styles.buttons}>
            <Button
              label={t(
                photo.isPending
                  ? 'sell.photos.sending'
                  : profile.photo_url
                    ? 'sell.media.change'
                    : 'sell.media.add',
              )}
              variant="secondary"
              height={48}
              disabled={photo.isPending}
              onPress={() => photo.mutate()}
            />
            {profile.photo_url ? (
              <Button
                label={t('sell.media.remove')}
                variant="small"
                height={40}
                disabled={remove.isPending}
                style={styles.gap}
                onPress={() => remove.mutate()}
              />
            ) : null}
          </View>
        </View>
        <Text size={12} muted style={styles.hint}>
          {t('sell.media.photoHint')}
        </Text>
        {photo.isError || remove.isError ? (
          <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
            {t('sell.photos.failed')}
          </Text>
        ) : null}
      </View>
      {showCertificate ? (
        <View style={styles.box}>
          <Text size={13} weight={700} style={styles.label}>
            {t('sell.media.certTitle')}
          </Text>
          {profile.has_certificate ? (
            <Text size={14} weight={700} style={styles.sent}>
              {t('sell.media.certSent')}
            </Text>
          ) : null}
          <Button
            label={t(
              certificate.isPending
                ? 'sell.photos.sending'
                : profile.has_certificate
                  ? 'sell.media.certChange'
                  : 'sell.media.certAdd',
            )}
            variant="secondary"
            height={48}
            disabled={certificate.isPending}
            onPress={() => certificate.mutate()}
          />
          <Text size={12} muted style={styles.hint}>
            {t('sell.media.certHint')}
          </Text>
          {certificate.isError ? (
            <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
              {t('sell.photos.failed')}
            </Text>
          ) : null}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  box: { marginBottom: 18 },
  label: { marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  image: { width: 72, height: 72, borderRadius: radii.pill, backgroundColor: colors.placeholder },
  buttons: { flex: 1 },
  gap: { marginTop: 8 },
  hint: { marginTop: 8, lineHeight: 18 },
  sent: { color: colors.verified, marginBottom: 8 },
  error: { color: colors.danger, marginTop: 8 },
});
