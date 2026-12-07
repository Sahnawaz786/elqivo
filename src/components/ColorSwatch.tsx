import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Brand } from '@/constants/brand';
import { MULTI_COLOR_STOPS, isGradientSwatch } from '@/constants/textile-colors';

type Props = {
  swatch: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export function ColorSwatch({ swatch, size = 28, style }: Props) {
  const shape = {
    width: size,
    height: size,
    borderRadius: size / 2,
  };

  if (isGradientSwatch(swatch)) {
    return (
      <LinearGradient
        colors={[...MULTI_COLOR_STOPS]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.base, shape, style]}
      />
    );
  }

  return (
    <View style={[styles.base, shape, { backgroundColor: swatch }, style]} />
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
  },
});
