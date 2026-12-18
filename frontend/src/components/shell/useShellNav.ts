import { useSegments } from 'expo-router';

import { useAuth } from '../../auth/AuthProvider';
import { useMe } from '../../hooks/useMe';
import { activeNav, buyerNav, initials, isSellerRole, sellerNav } from './nav';

// What the bars show: the buyer's navigation, or a signed-in seller's with their initials.
export function useShellNav() {
  const auth = useAuth();
  const me = useMe();
  const segments = useSegments() as string[];
  const profile = me.data?.profile;
  const seller = auth.status === 'signedIn' && isSellerRole(profile?.role);
  return {
    seller,
    items: seller ? sellerNav : buyerNav,
    active: activeNav(seller, segments),
    initials: seller ? initials(profile?.display_name ?? profile?.full_name) : '',
    shop: profile?.display_name ?? profile?.full_name ?? '',
  };
}
