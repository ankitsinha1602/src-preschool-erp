import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useMobile } from '../store';

export function LoginScreen() {
  const { signIn } = useMobile();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [schoolId] = useState('school_src_preschool');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your Email / Mobile and Password.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn(identifier.trim(), password, schoolId.trim());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Invalid credentials');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <View style={styles.card}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>SHRI RAM CENTENNIAL PRE SCHOOL</Text>
        </View>
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>
          Sign in for Parents, Teachers, Staff &amp; Gatekeeper.
        </Text>

        <Text style={styles.label}>Email ID or 10-Digit Mobile Number</Text>
        <TextInput
          style={styles.input}
          autoCapitalize="none"
          placeholder="parent@email.com or 9876543210"
          placeholderTextColor="#94a3b8"
          value={identifier}
          onChangeText={setIdentifier}
        />

        <Text style={styles.label}>Password (Parents: Child DOB DDMMYYYY)</Text>
        <TextInput
          style={styles.input}
          secureTextEntry
          placeholder="e.g. 15082022"
          placeholderTextColor="#94a3b8"
          value={password}
          onChangeText={setPassword}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={styles.button}
          onPress={handleLogin}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>Sign In</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f6ff',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: '#fde6bd',
    shadowColor: '#0f172a',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff3dc',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#d97706',
    letterSpacing: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 14,
  },
  error: {
    color: '#e11d48',
    fontSize: 12,
    marginBottom: 10,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#ff9b24',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
