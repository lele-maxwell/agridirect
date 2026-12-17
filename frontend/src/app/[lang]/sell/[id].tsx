import { useLocalSearchParams } from 'expo-router';

import { ListingEditScreen } from '../../../features/sell/ListingEditScreen';

export default function EditListing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ListingEditScreen id={id} />;
}
