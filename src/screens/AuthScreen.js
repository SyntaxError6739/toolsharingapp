import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

export default function AuthScreen({ onSignIn, onSignUp, onCreateAccount }) {
  const [authMode, setAuthMode] = useState('signin');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState(null);

  const showRegistrationFields = authMode === 'signup' || authMode === 'create';

  const submitAuth = () => {
    let result;
    if (authMode === 'signin') {
      result = onSignIn({ username, password });
    } else if (authMode === 'signup') {
      result = onSignUp({ fullName, username, password });
    } else {
      result = onCreateAccount({ fullName, username, password });
    }
    setFeedback(result);
    if (result?.ok) {
      setPassword('');
    }
  };

  return (
    <View style={styles.authGateContainer}>
      <View style={styles.authGateCard}>
        <Text style={styles.authGateTitle}>SeedShare Login</Text>
        <Text style={styles.authGateSubtitle}>Authenticate with username and password to continue.</Text>

        <View style={styles.authModeRow}>
          {[
            { id: 'signin', label: 'Sign In' },
            { id: 'signup', label: 'Sign Up' },
            { id: 'create', label: 'Create Account' },
          ].map((mode) => (
            <TouchableOpacity
              key={mode.id}
              style={[styles.authModeButton, authMode === mode.id ? styles.authModeButtonActive : null]}
              onPress={() => setAuthMode(mode.id)}
            >
              <Text style={[styles.authModeText, authMode === mode.id ? styles.authModeTextActive : null]}>{mode.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {showRegistrationFields ? (
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder='Full name'
            placeholderTextColor='#5a7a57'
          />
        ) : null}

        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder='Username'
          autoCapitalize='none'
          placeholderTextColor='#5a7a57'
        />
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder='Password'
          placeholderTextColor='#5a7a57'
          secureTextEntry
        />

        <TouchableOpacity style={styles.btnPrimary} onPress={submitAuth}>
          <Text style={styles.btnPrimaryText}>
            {authMode === 'signin' ? 'Sign In' : authMode === 'signup' ? 'Sign Up' : 'Create Account'}
          </Text>
        </TouchableOpacity>

        {feedback ? (
          <Text style={[styles.authFeedback, feedback.ok ? styles.authSuccess : styles.authError]}>{feedback.message}</Text>
        ) : null}

        <Text style={styles.subText}>Demo login: username `grace`, password `seed123`</Text>
      </View>
    </View>
  );
}
