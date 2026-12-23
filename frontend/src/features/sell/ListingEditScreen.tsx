import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Page } from '../../components/Page';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useAuth } from '../../auth/AuthProvider';
import { ApiError } from '../../api/client';
import { useToast } from '../../components/Toast';
import { useGo } from '../../hooks/useGo';
import { useMyListings, useSaveListing } from '../../hooks/useMyListings';
import { ComingSoon } from '../soon/ComingSoon';
import { ListingForm } from './ListingForm';
import { NewPhotos } from './NewPhotos';
import { PhotoStrip } from './PhotoStrip';
import type { HeldPhoto } from './pickPhotos';
import { ManageListing } from './ManageListing';

// Add produce (no id) or change a draft / rejected listing (id).
export function ListingEditScreen({ id }: { id?: string }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const go = useGo();
  const mine = useMyListings(auth.status === 'signedIn' && id !== undefined);
  const save = useSaveListing();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [held, setHeld] = useState<HeldPhoto[]>([]);

  if (!auth.available) return <ComingSoon />;
  const current = id ? mine.data?.find((l) => l.id === id) : undefined;
  const editable = !id || current?.status === 'draft' || current?.status === 'rejected';

  let body;
  if (auth.status === 'signedOut') {
    body = <Text size={14}>{t('sell.listing.signInFirst')}</Text>;
  } else if (id && mine.isPending) {
    body = <StateNotice kind="loading" />;
  } else if (id && mine.isError) {
    body = <StateNotice kind="error" onRetry={() => void mine.refetch()} />;
  } else if (id && !current) {
    body = <Text size={14}>{t('listing.notFound')}</Text>;
  } else if (!editable && !editing && current) {
    body = <ManageListing listing={current} onEdit={() => setEditing(true)} />;
  } else {
    body = (
      <>
        {current ? <PhotoStrip listing={current} /> : <NewPhotos photos={held} onChange={setHeld} />}
        <ListingForm
          live={!editable}
          key={current?.id ?? 'new'}
          initial={current}
          busy={save.isPending}
          failed={save.isError}
          full={save.error instanceof ApiError && save.error.code === 'listing_limit_reached'}
          onSave={(input, send) =>
            save.mutate(
              { id, input, send, photos: held.map((h) => h.blob) },
              // A new draft opens again so photos can be added; everything else goes back to the list.
              {
                onSuccess: (saved) => {
                  if (!editable && saved) {
                    toast(t(saved.status === 'pending_review' ? 'sell.edit.sentToTeam' : 'sell.edit.saved'));
                  }
                  // Sent for review but still a draft: a photo was refused.
                  const unsent = send && saved?.status === 'draft';
                  if (unsent) toast(t('sell.photos.keptDraft'));
                  go(!saved || id || (send && !unsent) ? '/sell' : `/sell/${saved.id}`);
                },
              },
            )
          }
        />
      </>
    );
  }

  return (
    <Page>
      <Wrap style={styles.wrap}>
        <Text accessibilityRole="header" size={24} weight={800} style={styles.title}>
          {t(
            id
              ? editable || editing
                ? 'sell.listing.editTitle'
                : 'sell.manage.title'
              : 'sell.listing.newTitle',
          )}
        </Text>
        {body}
      </Wrap>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 24, paddingBottom: 40, maxWidth: 720 },
  title: { marginBottom: 16 },
});
