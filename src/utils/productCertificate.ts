import type { DemoProduct } from '@/data/demo-products';
import { TEXTILE_COLORS } from '@/constants/textile-colors';
import type { SilkMarkCertificate } from '@/utils/generateSilkMarkPDF';

export function productToCertificate(product: DemoProduct): SilkMarkCertificate {
  const serialNumber = product.qrCode?.trim() ?? '';
  const verificationUrl = product.publicUrl?.trim() ?? '';
  if (!serialNumber) {
    throw new Error('This product is missing a certificate serial number');
  }
  if (!verificationUrl) {
    throw new Error('This product is missing a QR verification URL');
  }

  const colorName = product.categoryLabel?.trim() || '';
  const matched = TEXTILE_COLORS.find(
    (c) => c.name.toLowerCase() === colorName.toLowerCase(),
  );

  return {
    serialNumber,
    verificationUrl,
    productName: product.name?.trim() || '',
    colorName: matched?.name || colorName,
    colorSwatch: matched?.swatch || '#DCC1B9',
  };
}
