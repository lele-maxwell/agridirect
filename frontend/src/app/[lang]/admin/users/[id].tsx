import { useLocalSearchParams } from 'expo-router';

import { UserDetailScreen } from '../../../../features/admin/UserDetailScreen';

export default function UserDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <UserDetailScreen id={String(id)} />;
}
