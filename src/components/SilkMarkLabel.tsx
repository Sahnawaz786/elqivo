import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

type Props = {
  serialNumber: string;
  verificationUrl: string;
};

const templateSource = require('../../assets/images/silk-mark/silk-mark-label-template-pdf.jpg');

/**
 * On-screen Silk Mark label preview.
 * Matches upright SVG format: QR left, serial right (vertical).
 */
export function SilkMarkLabel({ serialNumber, verificationUrl }: Props) {
  return (
    <View style={styles.label} accessibilityLabel="Silk Mark India certification label">
      <Image source={templateSource} style={styles.art} contentFit="fill" />
      <View style={styles.qrWrap}>
        <QRCode
          key={verificationUrl}
          value={verificationUrl}
          size={210}
          backgroundColor="#e3e8ee"
          color="#111513"
          ecl="M"
        />
      </View>
      <Text style={styles.serial}>{serialNumber}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    width: '100%',
    aspectRatio: 806 / 1766,
    overflow: 'hidden',
    backgroundColor: '#e3e8ee',
  },
  art: {
    ...StyleSheet.absoluteFill,
  },
  qrWrap: {
    position: 'absolute',
    top: '66.5%',
    left: '8%',
    width: '70%',
    aspectRatio: 1,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
  },
  serial: {
    position: 'absolute',
    top: '71%',
    left: '76%',
    width: '22%',
    height: '24%',
    textAlign: 'center',
    textAlignVertical: 'center',
    color: '#090d0c',
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 0.5,
    transform: [{ rotate: '-90deg' }],
  },
});
