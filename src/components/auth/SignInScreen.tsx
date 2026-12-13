import { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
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
 * CINE sign-in gate: Dark Black Monochrome, Liquid Glass, keyboard-safe.
 *
 * Keyboard handling (the fix): the whole form lives in a ScrollView with
 * `keyboardShouldPersistTaps="handled"` and a centered `flexGrow` content
 * container, so every platform can scroll the focused field above the
 * keyboard instead of leaving it underneath. iOS adds a padding
 * KeyboardAvoidingView (offset 0 — the safe area already accounts for the
 * notch); Android and desktop web rely on `softwareKeyboardLayoutMode:
 * resize` (set explicitly in app.json) plus the scroll, which keeps the
 * desktop web layout stable with no mobile-only keyboard behavior. Taps
 * inside inputs never dismiss the keyboard.
 *
 * Validation is local and honest: each empty field reports under itself
 * while the keyboard is open, the provider (StarNet credentials) and its
 * error surface are unchanged.
 */
export function SignInScreen() {
  const { t, isRTL } = useLanguage();
  const { signIn, signingIn, authError } = useCatalogue();
  const insets = useSafeAreaInsets();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const usernameMissing = showErrors && username.trim().length === 0;
  const passwordMissing = showErrors && password.length === 0;
  const canSubmit =
    username.trim().length > 0 && password.length > 0 && !signingIn;

  const submit = () => {
    if (signingIn) return;
    if (username.trim().length === 0 || password.length === 0) {
      setShowErrors(true);
      return;
    }
    void signIn(username, password);
  };

  const align = isRTL ? 'right' : 'left';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
      style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + spacing.lg,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        bounces={false}
        showsVerticalScrollIndicator={false}>
        <GlassSurface variant="premium" style={styles.card}>
          <Text style={styles.brand}>CINE</Text>
          <Text style={[styles.title, { textAlign: 'center' }]}>
            {t('signInTitle')}
          </Text>
          <Text style={[styles.subtitle, { textAlign: 'center' }]}>
            {t('signInSubtitle')}
          </Text>

          <View style={styles.fields}>
            <Text style={[styles.fieldLabel, { textAlign: align }]}>
              {t('usernamePlaceholder')}
            </Text>
            <GlassSurface variant="control" style={styles.inputWrap}>
              <TextInput
                value={username}
                onChangeText={(value) => {
                  setUsername(value);
                  if (value.trim().length > 0) setShowErrors(false);
                }}
                placeholder={t('usernamePlaceholder')}
                placeholderTextColor={colors.textTertiary}
                accessibilityLabel={t('usernamePlaceholder')}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="username"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                blurOnSubmit={false}
                style={[styles.input, { textAlign: isRTL ? 'right' : 'left' }]}
              />
            </GlassSurface>
            {usernameMissing ? (
              <Text style={styles.fieldError}>{t('fieldRequired')}</Text>
            ) : null}

            <Text
              style={[
                styles.fieldLabel,
                { textAlign: align },
                styles.fieldLabelSpacing,
              ]}>
              {t('passwordPlaceholder')}
            </Text>
            <GlassSurface variant="control" style={styles.inputWrap}>
              <TextInput
                ref={passwordRef}
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  if (value.length > 0) setShowErrors(false);
                }}
                placeholder={t('passwordPlaceholder')}
                placeholderTextColor={colors.textTertiary}
                accessibilityLabel={t('passwordPlaceholder')}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={submit}
                style={[styles.input, styles.inputFlexible, { textAlign: isRTL ? 'right' : 'left' }]}
              />
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? t('hidePassword') : t('showPassword')}
                accessibilityState={{ selected: showPassword }}
                onPress={() => setShowPassword((value) => !value)}
                hitSlop={8}
                style={({ pressed }) => [styles.visibilityToggle, pressed && styles.pressed]}>
                <Text style={styles.visibilityText}>
                  {showPassword ? t('hidePassword') : t('showPassword')}
                </Text>
              </FocusPressable>
            </GlassSurface>
            {passwordMissing ? (
              <Text style={styles.fieldError}>{t('fieldRequired')}</Text>
            ) : null}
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
            disabled={signingIn}
            onPress={submit}
            style={({ pressed }) => [
              styles.submitButton,
              !canSubmit && styles.submitDisabled,
              pressed && canSubmit && styles.pressed,
            ]}>
            {signingIn ? (
              <View style={styles.submitRow}>
                <ActivityIndicator size="small" color={colors.onAccent} />
                <Text style={styles.submitText}>{t('signingIn')}</Text>
              </View>
            ) : (
              <Text style={styles.submitText}>{t('signInButton')}</Text>
            )}
          </FocusPressable>
        </GlassSurface>
      </ScrollView>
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
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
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
    textAlign: 'center',
  },
  fields: {
    gap: 6,
    marginTop: spacing.sm,
  },
  fieldLabelSpacing: {
    marginTop: spacing.sm,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: colors.textTertiary,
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
  inputFlexible: {
    flex: 1,
    minWidth: 0,
  },
  visibilityToggle: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visibilityText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  fieldError: {
    fontSize: 13,
    color: colors.error,
    marginStart: spacing.md,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.error,
    textAlign: 'center',
  },
  submitButton: {
    minHeight: 52,
    borderRadius: radii.capsule,
    backgroundColor: colors.accentText,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  submitDisabled: {
    opacity: 0.45,
  },
  submitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
