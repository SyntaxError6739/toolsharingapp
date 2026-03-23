import React, { useState } from 'react';
import { ImageBackground, ScrollView, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

const PASTURE_IMAGE_URL =
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=80';

const roleOptions = [
  { id: 'admin', label: 'Admin' },
  { id: 'farmer', label: 'Farmer' },
  { id: 'seeker', label: 'Seeker' },
];

export default function RegisterScreen({ onRegister, onAuthSuccess, onGoToLogin }) {
  const { width } = useWindowDimensions();
  const isWide = width >= 920;

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('seeker');
  const [feedback, setFeedback] = useState(null);

  const submitRegistration = async () => {
    const result = await onRegister({ fullName, phone, username, password, role });
    setFeedback(result);

    if (result?.ok && typeof onAuthSuccess === 'function') {
      onAuthSuccess(result?.user);
    }
  };

  return (
    <View style={styles.authSplitContainer}>
      <View style={[styles.authSplitCard, isWide ? styles.authSplitRow : styles.authSplitStack]}>
        <View style={styles.authFormPane}>
          <ScrollView contentContainerStyle={styles.authFormWrap} scrollEnabled keyboardShouldPersistTaps='handled'>
            <View style={styles.authFormStack}>
              <Text style={styles.authGateTitle}>Create Account</Text>
              <Text style={styles.authGateSubtitle}>Register to join FarmLink and access your dashboard.</Text>

              <Text style={styles.authFieldLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder='Enter full name'
                placeholderTextColor='#5a7a57'
              />

              <Text style={styles.authFieldLabel}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                keyboardType='phone-pad'
                placeholder='Enter phone number'
                placeholderTextColor='#5a7a57'
              />

              <Text style={styles.authFieldLabel}>Username</Text>
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                autoCapitalize='none'
                placeholder='Choose username'
                placeholderTextColor='#5a7a57'
              />

              <Text style={styles.authFieldLabel}>Password</Text>
              <View style={styles.passwordInputWrap}>
                <TextInput
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  placeholder='Create password'
                  placeholderTextColor='#5a7a57'
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity style={styles.passwordToggle} onPress={() => setShowPassword((prev) => !prev)}>
                  <Text style={styles.passwordToggleText}>{showPassword ? '🙈 Hide' : '👁 Show'}</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.authFieldLabel}>Register As</Text>
              <View style={styles.authRoleRow}>
                {roleOptions.map((option) => {
                  const active = role === option.id;
                  return (
                    <TouchableOpacity
                      key={option.id}
                      style={[styles.authRoleButton, active ? styles.authRoleButtonActive : null]}
                      onPress={() => setRole(option.id)}
                    >
                      <Text style={[styles.authRoleButtonText, active ? styles.authRoleButtonTextActive : null]}>{option.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity style={styles.btnPrimary} onPress={submitRegistration}>
                <Text style={styles.btnPrimaryText}>Register</Text>
              </TouchableOpacity>

              {feedback ? (
                <Text style={[styles.authFeedback, feedback.ok ? styles.authSuccess : styles.authError]}>{feedback.message}</Text>
              ) : null}

              <TouchableOpacity onPress={onGoToLogin} style={styles.authLinkButton}>
                <Text style={styles.authLinkText}>Already have account? Login</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>

        <ImageBackground source={{ uri: PASTURE_IMAGE_URL }} style={styles.authRightPane} imageStyle={styles.authImageStyle} resizeMode='cover'>
          <View style={styles.authImageOverlay}>
            <Text style={styles.authVisualBadge}>FarmLink</Text>
            <Text style={styles.authImageTitle}>Create, Connect, Cultivate</Text>
            <Text style={styles.authImageText}>Build your account and access tools, bookings, and trusted farm opportunities.</Text>
          </View>
        </ImageBackground>
      </View>
    </View>
  );
}
