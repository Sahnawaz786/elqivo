import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, BrandFonts } from '@/constants/brand';
import { apiBaseUrl, apiFetch } from '@/lib/api';
import { setToken } from '@/lib/session';

/**
 * Stitch: Owner Login
 * Entry screen — Sign in only (no create-account).
 */
export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  // Freeze bg size on mount so keyboard open/close doesn't rescale the hero image.
  const bgSize = useMemo(() => Dimensions.get('screen'), []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [apiReachable, setApiReachable] = useState<boolean | null>(null);
  const [status, setStatus] = useState<{ type: 'ok' | 'error' | 'info'; text: string } | null>(
    null
  );
  const apiUrl = apiBaseUrl();

  useEffect(() => {
    let alive = true;
    fetch(`${apiUrl}/health`)
      .then(async (res) => {
        if (!alive) return;
        setApiReachable(res.ok);
      })
      .catch(() => {
        if (alive) setApiReachable(false);
      });
    return () => {
      alive = false;
    };
  }, [apiUrl]);

  const onForgotPassword = () => {
    setStatus({
      type: 'info',
      text: 'Password reset link will be sent to your owner email.',
    });
  };

  const onSignIn = async () => {
    if (busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const data = await apiFetch<{ token: string }>('/auth/login', {
        method: 'POST',
        auth: false,
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      await setToken(data.token);
      setStatus({ type: 'ok', text: 'Signed in successfully.' });
      router.replace('/opening');
    } catch (error) {
      setStatus({
        type: 'error',
        text: error instanceof Error ? error.message : 'Invalid email or password.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <Image
        source={require('@/assets/images/login-atelier-bg.jpg')}
        style={[styles.bgLayer, { width: bgSize.width, height: bgSize.height }]}
        contentFit="cover"
        accessibilityLabel="Deep mahogany-terracotta and antique gold woven silk fabric"
      />
      <LinearGradient
        colors={[
          'rgba(20, 19, 16, 0.7)',
          'rgba(20, 19, 16, 0.45)',
          'rgba(20, 19, 16, 0.8)',
        ]}
        locations={[0, 0.5, 1]}
        style={[styles.bgLayer, { width: bgSize.width, height: bgSize.height }]}
        pointerEvents="none"
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: Math.max(insets.top, 24),
              paddingBottom: Math.max(insets.bottom, 24),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}>
          <View style={[styles.header, { paddingTop: 8 }]}>
            <View style={styles.brandPill}>
              <View style={styles.brandIcon}>
                <MaterialIcons name="storefront" size={14} color={Brand.onPrimary} />
              </View>
              <Text style={styles.brandLabel}>ELQIVO</Text>
            </View>
            <View style={styles.headerCopy}>
              <Text style={styles.title}>Shop owner sign in</Text>
              <Text style={styles.subtitle}>
                Sign in to manage your products, photos, and store inventory.
              </Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <View style={styles.inputWrap}>
                <MaterialIcons
                  name="mail"
                  size={20}
                  color={Brand.onSurfaceVariant}
                  style={styles.inputIcon}
                />
                <TextInput
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    setStatus(null);
                  }}
                  placeholder="owner@yourstore.com"
                  placeholderTextColor={Brand.onSurfaceVariant}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.field}>
              <View style={styles.passwordLabelRow}>
                <Text style={styles.label}>Password</Text>
                <Pressable onPress={onForgotPassword} hitSlop={8}>
                  <Text style={styles.forgot}>Forgot password?</Text>
                </Pressable>
              </View>
              <View style={styles.inputWrap}>
                <MaterialIcons
                  name="lock"
                  size={20}
                  color={Brand.onSurfaceVariant}
                  style={styles.inputIcon}
                />
                <TextInput
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    setStatus(null);
                  }}
                  placeholder="Enter your password"
                  placeholderTextColor={Brand.onSurfaceVariant}
                  secureTextEntry={!showPassword}
                  autoComplete="password"
                  textContentType="password"
                  style={[styles.input, styles.passwordInput]}
                />
                <Pressable
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.eyeBtn}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
                  <MaterialIcons
                    name={showPassword ? 'visibility-off' : 'visibility'}
                    size={20}
                    color={Brand.onSurfaceVariant}
                  />
                </Pressable>
              </View>
            </View>

            {status ? (
              <View
                style={[styles.statusBox, status.type === 'error' && styles.statusBoxError]}
                accessibilityLiveRegion="polite">
                <MaterialIcons
                  name={status.type === 'error' ? 'error' : 'info'}
                  size={18}
                  color={status.type === 'error' ? Brand.error : Brand.primary}
                />
                <Text
                  style={[
                    styles.statusText,
                    status.type === 'error' && styles.statusTextError,
                  ]}>
                  {status.text}
                </Text>
              </View>
            ) : null}

            <Pressable
              style={({ pressed }) => [
                styles.button,
                (pressed || busy) && styles.buttonPressed,
              ]}
              onPress={onSignIn}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Sign in">
              <Text style={styles.buttonLabel}>{busy ? 'Signing in…' : 'Sign in'}</Text>
            </Pressable>
          </View>

          <Text style={styles.footer}>
            Shop owner portal{'\n'}
            API: {apiUrl}
            {apiReachable == null ? '' : apiReachable ? ' · online' : ' · offline'}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Brand.darkSurface,
    overflow: 'hidden',
  },
  bgLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 16,
    justifyContent: 'space-between',
  },
  header: {
    gap: 12,
    zIndex: 10,
  },
  brandPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
    backgroundColor: 'rgba(20, 19, 16, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 204, 127, 0.4)',
  },
  brandIcon: {
    width: 24,
    height: 24,
    borderRadius: 9999,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.15,
    fontWeight: '700',
    color: Brand.onPrimary,
  },
  headerCopy: {
    gap: 4,
  },
  title: {
    fontFamily: BrandFonts.display,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.25,
    fontWeight: '700',
    color: Brand.onPrimary,
  },
  subtitle: {
    fontFamily: BrandFonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(244, 240, 234, 0.9)',
  },
  card: {
    marginTop: 48,
    marginBottom: 'auto',
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    gap: 16,
    zIndex: 10,
  },
  field: {
    gap: 8,
  },
  label: {
    fontFamily: BrandFonts.label,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.15,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  forgot: {
    fontFamily: BrandFonts.label,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.15,
    fontWeight: '700',
    color: Brand.primary,
  },
  inputWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    zIndex: 1,
  },
  input: {
    minHeight: 48,
    paddingLeft: 40,
    paddingRight: 16,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: Brand.surface,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    fontFamily: BrandFonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: Brand.onSurface,
  },
  passwordInput: {
    paddingRight: 48,
  },
  eyeBtn: {
    position: 'absolute',
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Brand.surfaceContainer,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
  },
  statusBoxError: {
    backgroundColor: Brand.errorContainer,
    borderColor: Brand.errorContainer,
  },
  statusText: {
    flex: 1,
    fontFamily: BrandFonts.body,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.1,
    color: Brand.onSurface,
  },
  statusTextError: {
    color: Brand.error,
  },
  button: {
    width: '100%',
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    backgroundColor: Brand.primaryContainer,
    transform: [{ scale: 0.99 }],
  },
  buttonLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.2,
    fontWeight: '700',
    color: Brand.onPrimary,
  },
  footer: {
    marginTop: 24,
    textAlign: 'center',
    fontFamily: BrandFonts.body,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.1,
    color: Brand.inverseOnSurface,
    zIndex: 10,
  },
});
