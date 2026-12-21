import { useSegments } from 'expo-router';

import { useAuth } from '../../auth/AuthProvider';
import { useAdminOverview } from '../../hooks/useAdminOverview';
import { unseenCount, useAlerts } from '../../hooks/useAlerts';
import { useMe } from '../../hooks/useMe';
import { activeAdmin, activeNav, adminNav, buyerNav, initials, isSellerRole, sellerNav } from './nav';

// What the bars show: the admin's navigation on the admin pages, a signed-in seller's with their
// initials, or the buyer's.
export function useShellNav() {
  const auth = useAuth();
  const segments = useSegments() as string[];
  const admin = auth.status === 'signedIn' && (auth.user?.roles.includes('admin') ?? false);
  const onAdmin = admin && segments[1] === 'admin';
  const me = useMe();
  const overview = useAdminOverview(onAdmin);
  const profile = me.data?.profile;
  const seller = auth.status === 'signedIn' && isSellerRole(profile?.role);
  const alerts = useAlerts(seller);
  if (onAdmin) {
    const o = overview.data;
    const counts: Record<string, number | undefined> = {
      review: o ? o.sellers_to_review + o.listings_to_review : undefined,
      reports: o?.open_reports,
    };
    return {
      admin: true,
      seller: false,
      items: adminNav.map((i) => ({ ...i, badge: counts[i.key] || undefined })),
      active: activeAdmin(segments),
      initials: '',
      shop: '',
    };
  }
  return {
    admin: false,
    seller,
    items: seller
      ? sellerNav.map((i) =>
          i.key === 'alerts' ? { ...i, badge: unseenCount(alerts.data) || undefined } : i,
        )
      : buyerNav,
    active: activeNav(seller, segments),
    initials: seller ? initials(profile?.display_name ?? profile?.full_name) : '',
    shop: profile?.display_name ?? profile?.full_name ?? '',
  };
}
