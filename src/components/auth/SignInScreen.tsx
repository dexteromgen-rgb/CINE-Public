import { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocusPressable } from '@/components/FocusPressable';
import { GlassSurface } from '@/components/navigation/GlassSurface';
import { useCatalogue } from '@/data/catalogue';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

/**
 * Pure CINE Dark Black Monochrome sign-in gate. No third-party branding,
 * no ISP panels — strictly CINE typography, Liquid Glass surface, and
 * full keyboard / Android TV D-pad support.
 */
export function SignInScreen() {
  const { t, isRTL } = useLanguage();
  const { signIn, signingIn, authError } = useCatalogue();
  const insets = useSafeAreaInsets();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const canSubmit = username.trim().length > 0 && password.length > 0 && !signingIn;

  const submit = () => {
    if (!canSubmit) return;
    void signIn(username, password);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[
        styles.screen,
        {
          paddingTop: insets.top + spacing.xl,
          paddingBottom: insets.bottom + spacing.xl,
        },
      ]}>
      <GlassSurface variant="premium" style={styles.card}>
        <Text style={styles.brand}>CINE</Text>
        <Text style={[styles.title, { textAlign: isRTL ? 'right' : 'left' }]}>
          {t('signInTitle')}
        </Text>
        <Text style={[styles.subtitle, { textAlign: isRTL ? 'right' : 'left' }]}>
          {t('signInSubtitle')}
        </Text>

        <View style={styles.fields}>
          <GlassSurface variant="control" style={styles.inputWrap}>
            <TextInput
              value={username}
              onChangeText={setUsername}
              placeholder={t('usernamePlaceholder')}
              placeholderTextColor={colors.textTertiary}
              accessibilityLabel={t('usernamePlaceholder')}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              style={[styles.input, { textAlign: isRTL ? 'right' : 'left' }]}
            />
          </GlassSurface>

          <GlassSurface variant="control" style={styles.inputWrap}>
            <TextInput
              ref={passwordRef}
              value={password}
              onChangeText={setPassword}
              placeholder={t('passwordPlaceholder')}
              placeholderTextColor={colors.textTertiary}
              accessibilityLabel={t('passwordPlaceholder')}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={submit}
              style={[styles.input, { textAlign: isRTL ? 'right' : 'left' }]}
            />
          </GlassSurface>
        </View>

        {authError ? (
          <Text accessibilityLiveRegion="polite" style={styles.errorText}>
            {authError}
          </Text>
        ) : null}

        <FocusPressable
          tvPreferredFocus
          accessibilityRole="button"
          accessibilityLabel={signingIn ? t('signingIn') : t('signInButton')}
          accessibilityState={{ disabled: !canSubmit }}
          disabled={!canSubmit}
          onPress={submit}
          style={({ pressed }) => [
            styles.submitButton,
            !canSubmit && styles.submitDisabled,
            pressed && canSubmit && styles.pressed,
          ]}>
          {signingIn ? (
            <ActivityIndicator size="small" color={colors.onAccent} />
          ) : (
            <Text style={styles.submitText}>{t('signInButton')}</Text>
          )}
        </FocusPressable>
      </GlassSurface>
    </KeyboardAvoidingView>
  );
}

export function BootLoadingScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.brand}>CINE</Text>
      <ActivityIndicator size="small" color={colors.accentText} style={styles.bootSpinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  brand: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 4,
    color: colors.textPrimary,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  bootSpinner: {
    marginTop: spacing.lg,
  },
  title: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.body,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  fields: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  inputWrap: {
    height: 52,
    borderRadius: radii.capsule,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  input: {
    fontSize: typography.body,
    color: colors.textPrimary,
    outlineStyle: 'none',
  } as never,
  errorText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  submitButton: {
    minHeight: 52,
    borderRadius: radii.capsule,
    backgroundColor: colors.accentText,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  submitDisabled: {
    opacity: 0.45,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.onAccent,
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
