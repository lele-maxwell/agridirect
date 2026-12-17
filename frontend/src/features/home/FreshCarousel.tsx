import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewStyle,
} from 'react-native';

import { Icon } from '../../components/Icon';
import { ProductCard } from '../../components/ProductCard';
import { shadows } from '../../theme/tokens';
import { colors } from '../../theme/colors';
import { useBreakpoint } from '../../theme/useBreakpoint';
import type { Listing } from '../listings/types';

interface Props {
  listings: Listing[];
  onOpen: (listing: Listing) => void;
}

const GAP_WEB = 16;
const GAP_PHONE = 12;

// Phone: a swipe row, cards at 72% of the width, fading out on the right.
// Web: an endless loop, three full cards centred with half a card fading out at each side,
// round arrows over the edges and a thin position bar under the row.
export function FreshCarousel({ listings, onOpen }: Props) {
  const { t } = useTranslation();
  const { isPhone } = useBreakpoint();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View onLayout={onLayout} style={styles.frame}>
      {width === 0 ? null : isPhone ? (
        <PhoneRow listings={listings} onOpen={onOpen} width={width} />
      ) : (
        <WebLoop
          listings={listings}
          onOpen={onOpen}
          width={width}
          prev={t('fresh.prev')}
          next={t('fresh.next')}
        />
      )}
    </View>
  );
}

function PhoneRow({ listings, onOpen, width }: Props & { width: number }) {
  const card = Math.round((width - 16) * 0.72);
  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={card + GAP_PHONE}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: 16, gap: GAP_PHONE, paddingBottom: 4 }}
      >
        {listings.map((l) => (
          <View key={l.id} style={{ width: card }}>
            <ProductCard listing={l} layout="carousel" onPress={() => onOpen(l)} />
          </View>
        ))}
      </ScrollView>
      <View
        pointerEvents="none"
        style={[
          styles.fadeRight,
          { backgroundImage: `linear-gradient(90deg, rgba(20,83,45,0), ${colors.primary})` } as object,
        ]}
      />
    </View>
  );
}

function WebLoop({
  listings,
  onOpen,
  width,
  prev,
  next,
}: Props & { width: number; prev: string; next: string }) {
  const n = listings.length;
  const card = width / 4 - GAP_WEB; // three full cards plus half a card at each side
  const step = card + GAP_WEB;
  const cycle = n * step;
  const offset = card / 2 + GAP_WEB; // where the first full card starts
  const start = cycle - offset;
  const ref = useRef<ScrollViewInstance>(null);
  const x = useRef(start);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    ref.current?.scrollTo({ x: start, animated: false });
    x.current = start;
  }, [start]);

  const settle = useCallback(
    (current: number) => {
      // Jump to the same card in the middle copy so the loop never ends.
      let target = current;
      if (current < cycle * 0.5) target = current + cycle;
      else if (current > cycle * 1.5) target = current - cycle;
      if (target !== current) ref.current?.scrollTo({ x: target, animated: false });
      x.current = target;
    },
    [cycle],
  );

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const current = e.nativeEvent.contentOffset.x;
    x.current = current;
    const into = (((current - start) % cycle) + cycle) % cycle;
    setProgress(into / cycle);
  };

  const move = (dir: 1 | -1) => {
    ref.current?.scrollTo({ x: x.current + dir * step, animated: true });
    setTimeout(() => settle(x.current), 450);
  };

  const mask = `linear-gradient(90deg, transparent 0, #000 ${offset}px, #000 calc(100% - ${offset}px), transparent 100%)`;
  const track = { WebkitMaskImage: mask, maskImage: mask } as unknown as ViewStyle;
  const all = [...listings, ...listings, ...listings];

  return (
    <View>
      <View style={track}>
        <ScrollView
          ref={ref}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.x)}
          onScrollEndDrag={(e) => settle(e.nativeEvent.contentOffset.x)}
          contentContainerStyle={{ gap: GAP_WEB, paddingBottom: 4 }}
        >
          {all.map((l, i) => (
            <View key={`${l.id}-${i}`} style={{ width: card }}>
              <ProductCard listing={l} layout="carousel" onPress={() => onOpen(l)} />
            </View>
          ))}
        </ScrollView>
      </View>
      <Arrow side="left" offset={offset} label={prev} onPress={() => move(-1)} />
      <Arrow side="right" offset={offset} label={next} onPress={() => move(1)} />
      <View aria-hidden style={styles.progressTrack}>
        <View style={[styles.thumb, { left: `${progress * 70}%` }]} />
      </View>
    </View>
  );
}

function Arrow({
  side,
  offset,
  label,
  onPress,
}: {
  side: 'left' | 'right';
  offset: number;
  label: string;
  onPress: () => void;
}) {
  const edge = Math.max(20, offset - 23);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.arrow, side === 'left' ? { left: edge } : { right: edge }]}
    >
      <Icon
        name={side === 'left' ? 'chevronLeft' : 'chevronRight'}
        size={18}
        strokeWidth={2.4}
        color={colors.primary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%' },
  fadeRight: { position: 'absolute', top: 0, bottom: 0, right: 0, width: 72 },
  arrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -87,
    width: 46,
    height: 46,
    borderRadius: 999,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadows.arrow,
    cursor: 'pointer',
  } as object,
  progressTrack: {
    alignSelf: 'center',
    width: 180,
    height: 3,
    borderRadius: 3,
    marginTop: 20,
    backgroundColor: 'rgba(255,255,255,.22)',
    overflow: 'hidden',
  },
  thumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '30%',
    borderRadius: 3,
    backgroundColor: colors.white,
  },
});
