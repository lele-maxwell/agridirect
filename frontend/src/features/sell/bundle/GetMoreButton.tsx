import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import { Button } from '../../../components/Button';
import { Icon } from '../../../components/Icon';
import { colors } from '../../../theme/colors';
import { radii } from '../../../theme/tokens';

// "Get more space": a dark green pill with a plus and a soft ripple that breathes around it, so it
// invites a tap without shouting. Quicker when the seller is full. Still when the phone asks for less motion.
export function GetMoreButton({
  label,
  urgent,
  onPress,
}: {
  label: string;
  urgent: boolean;
  onPress: () => void;
}) {
  const [wave] = useState(() => new Animated.Value(0));
  const [still, setStill] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setStill)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(wave, {
          toValue: 1,
          duration: urgent ? 1000 : 1500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.timing(wave, { toValue: 0, duration: 0, useNativeDriver: false }),
        Animated.delay(urgent ? 200 : 1400),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [still, urgent, wave]);

  const ripple = {
    opacity: wave.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] }),
    transform: [{ scale: wave.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) }],
  };

  return (
    <View style={styles.wrap}>
      {still ? null : <Animated.View pointerEvents="none" style={[styles.ripple, ripple]} />}
      <Button
        label={label}
        variant="smallPrimary"
        height={40}
        size={14}
        icon={<Icon name="add" size={15} color={colors.white} />}
        onPress={onPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexShrink: 0, justifyContent: 'center' },
  ripple: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
});
