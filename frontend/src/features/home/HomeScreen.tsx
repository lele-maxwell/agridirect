import { View } from 'react-native';

import { Page } from '../../components/Page';
import { Wrap } from '../../components/Wrap';
import { Footer } from './Footer';
import { FreshListings } from './FreshListings';
import { HeroSection } from './HeroSection';
import { InstallBanner } from './InstallBanner';
import { SellerBand } from './SellerBand';
import { ShopByProduce } from './ShopByProduce';
import { Testimonials } from './Testimonials';
import { HowItWorks, WhyBuyDirect } from './WhyAndHow';

// The buyer home page: hero, install banner, produce, fresh listings, why buy direct, how it works, sample quotes.
export function HomeScreen() {
  return (
    <Page>
      <HeroSection />
      <Wrap>
        <InstallBanner />
        <ShopByProduce />
      </Wrap>
      <FreshListings />
      <Wrap>
        <WhyBuyDirect />
        <HowItWorks />
        <Testimonials />
        <SellerBand />
      </Wrap>
      <View>
        <Footer />
      </View>
    </Page>
  );
}
