import React, { useState } from 'react';
import { Modal, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

export default function AuthModal({ visible, onClose, onSignIn, onCreateAccount }) {
  const [authMode, setAuthMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [county, setCounty] = useState('');
  const [role, setRole] = useState('seeker');
  const [feedback, setFeedback] = useState(null);

  const reset = () => {
    setFullName('');
    setUsername('');
    setPassword('');
    setCounty('');
    setRole('seeker');
    setFeedback(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleModeSwitch = (mode) => {
    setAuthMode(mode);
    setFeedback(null);
  };

  const submitAuth = async () => {
    let result;
    if (authMode === 'login') {
      result = await onSignIn({ username, password });
    } else {
      result = await onCreateAccount({ fullName, username, password, county, role });
    }
    setFeedback(result);
    if (result?.ok) {
      reset();
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType='fade'
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>🌿 SeedShare</Text>
            <TouchableOpacity onPress={handleClose} style={styles.modalCloseBtn}>
              <Text style={styles.modalCloseText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Mode tabs */}
          <View style={styles.authModeRow}>
            {[
              { id: 'login', label: 'Log In' },
              { id: 'create', label: 'Create Account' },
            ].map((mode) => (
              <TouchableOpacity
                key={mode.id}
                style={[styles.authModeButton, styles.authModeButtonFlex, authMode === mode.id ? styles.authModeButtonActive : null]}
                onPress={() => handleModeSwitch(mode.id)}
              >
                <Text style={[styles.authModeText, authMode === mode.id ? styles.authModeTextActive : null]}>
                  {mode.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Full name — only for create */}
          {authMode === 'create' ? (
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
            placeholder='Username (e.g. farmer1)'
            autoCapitalize='none'
            autoCorrect={false}
            placeholderTextColor='#5a7a57'
          />

          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder='Password'
            secureTextEntry
            placeholderTextColor='#5a7a57'
          />

          {authMode === 'create' ? (
            <>
              <TextInput
                style={styles.input}
                value={county}
                onChangeText={setCounty}
                placeholder='County (optional)'
                placeholderTextColor='#5a7a57'
              />

              <View style={styles.authModeRow}>
                {[
                  { id: 'farmer', label: 'Farmer (Owner)' },
                  { id: 'seeker', label: 'Seeker (Renter)' },
                ].map((entry) => (
                  <TouchableOpacity
                    key={entry.id}
                    style={[styles.authModeButton, styles.authModeButtonFlex, role === entry.id ? styles.authModeButtonActive : null]}
                    onPress={() => setRole(entry.id)}
                  >
                    <Text style={[styles.authModeText, role === entry.id ? styles.authModeTextActive : null]}>
                      {entry.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}

          {feedback ? (
            <Text style={[styles.authFeedback, feedback.ok ? styles.authSuccess : styles.authError]}>
              {feedback.message}
            </Text>
          ) : null}

          <TouchableOpacity style={styles.btnPrimary} onPress={submitAuth}>
            <Text style={styles.btnPrimaryText}>
              {authMode === 'login' ? 'Log In' : 'Create Account'}
            </Text>
          </TouchableOpacity>

          <Text style={styles.subText}>Admin login: <Text style={styles.valueText}>admin / admin123</Text></Text>
          <Text style={styles.subText}>Farmer login: <Text style={styles.valueText}>farmer1 / farmer123</Text></Text>
          <Text style={styles.subText}>Seeker login: <Text style={styles.valueText}>seeker1 / seeker123</Text></Text>
        </View>
      </View>
    </Modal>
  );
}
