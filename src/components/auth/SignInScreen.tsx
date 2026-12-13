import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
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

import { loadServerOrigin } from '@/api/starnet';
import { EyeIcon, EyeOffIcon } from '@/components/icons';
import { FocusPressable } from '@/components/FocusPressable';
import { GlassSurface } from '@/components/navigation/GlassSurface';
import { useCatalogue } from '@/data/catalogue';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

/**
 * CINE sign-in gate: Dark Black Monochrome, Liquid Glass, keyboard-safe.
 *
 * Keyboard handling: the whole form lives in a ScrollView with
 * `keyboardShouldPersistTaps="handled"` and a centered `flexGrow` content
 * container, wrapped in a platform-correct KeyboardAvoidingView (padding
 * on iOS, height on Android — combined with `softwareKeyboardLayoutMode:
 * resize` in app.json) so the focused field, the eye toggle and the Sign
 * in button stay above the keyboard on every platform. Tapping the area
 * around the card dismisses the keyboard; on Android the hardware back
 * key dismisses it first (and the handler is removed on unmount so
 * leaving the screen is never blocked). Username submits to the password
 * field ("next") and password submits the form ("done").
 *
 * Password visibility: the eye button sits INSIDE the password field at
 * the trailing end (reading-end: right in LTR, left in RTL — Flexbox
 * row mirrors automatically with the layout direction), vertically
 * centered, with a 44×44 touch target. The input reserves paddingEnd 48
 * so dots and text never run under the icon. Toggling only flips local
 * state — focus, cursor and typed text are untouched (the TextInput is
 * not re-created; `secureTextEntry` alone changes, which RN preserves
 * cursor position for).
 */
const EYE_HIDDEN_COLOR = '#A3A3A3';

export function SignInScreen() {
  const { t, isRTL } = useLanguage();
  const { signIn, signingIn, authError } = useCatalogue();
  const insets = useSafeAreaInsets();
  const [serverUrl, setServerUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  // Hidden by default every time the screen mounts (also after sign-out).
  const [showPassword, setShowPassword] = useState(false);
  const usernameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  // Public build: prefill the previously used server URL, if any.
  useEffect(() => {
    let alive = true;
    void loadServerOrigin().then((value) => {
      if (alive && value) setServerUrl(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Android back dismisses the keyboard first; when no keyboard is open
  // the default back behavior (leave the screen) proceeds untouched.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (Keyboard.isVisible()) {
        Keyboard.dismiss();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, []);

  const serverMissing = showErrors && serverUrl.trim().length === 0;
  const usernameMissing = showErrors && username.trim().length === 0;
  const passwordMissing = showErrors && password.length === 0;
  const canSubmit =
    username.trim().length > 0 && password.length > 0 && !signingIn;

  const submit = () => {
    if (signingIn) return;
    if (
      serverUrl.trim().length === 0 ||
      username.trim().length === 0 ||
      password.length === 0
    ) {
      setShowErrors(true);
      return;
    }
    void signIn(username, password, serverUrl);
  };

  const align = isRTL ? 'right' : 'left';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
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
        <Pressable
          onPress={Keyboard.dismiss}
          accessible={false}
          style={styles.backdrop}>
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
              {t('serverUrlLabel')}
            </Text>
            <GlassSurface variant="control" style={styles.inputWrap}>
              <TextInput
                value={serverUrl}
                onChangeText={(value) => {
                  setServerUrl(value);
                  if (value.trim().length > 0) setShowErrors(false);
                }}
                placeholder={t('serverUrlPlaceholder')}
                placeholderTextColor={colors.textTertiary}
                accessibilityLabel={t('serverUrlLabel')}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                textContentType="URL"
                returnKeyType="next"
                onSubmitEditing={() => usernameRef.current?.focus()}
                blurOnSubmit={false}
                style={[styles.input, { textAlign: isRTL ? 'right' : 'left' }]}
              />
            </GlassSurface>
            {serverMissing ? (
              <Text style={styles.fieldError}>{t('serverUrlRequired')}</Text>
            ) : null}

            <Text
              style={[
                styles.fieldLabel,
                { textAlign: align },
                styles.fieldLabelSpacing,
              ]}>
              {t('usernamePlaceholder')}
            </Text>
            <GlassSurface variant="control" style={styles.inputWrap}>
              <TextInput
                ref={usernameRef}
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
                style={[
                  styles.input,
                  styles.inputFlexible,
                  styles.inputWithToggle,
                  { textAlign: isRTL ? 'right' : 'left' },
                ]}
              />
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? t('hidePassword') : t('showPassword')}
                accessibilityState={{ selected: showPassword }}
                onPress={() => setShowPassword((value) => !value)}
                style={({ pressed }) => [styles.visibilityToggle, pressed && styles.pressed]}>
                {showPassword ? (
                  <EyeIcon color={colors.textPrimary} size={22} />
                ) : (
                  <EyeOffIcon color={EYE_HIDDEN_COLOR} size={22} />
                )}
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
        </Pressable>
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
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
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
  inputWithToggle: {
    paddingEnd: 48,
  },
  visibilityToggle: {
    width: 44,
    height: 44,
    marginHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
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
