import React, { useState } from 'react';
import { ImageBackground, ScrollView, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

const PASTURE_IMAGE_URL =
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=80';

export default function AuthScreen({ onSignIn, authUser, onAuthSuccess, onLogout, onGoToRegister }) {
  const { width } = useWindowDimensions();
  const isWide = width >= 920;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const submitAuth = async () => {
    const result = await onSignIn({ username, password });
    setFeedback(result);
    if (result?.ok) {
      setPassword('');
      if (typeof onAuthSuccess === 'function') {
        onAuthSuccess(result?.user);
      }
    }
  };

  if (authUser) {
    return (
      <View style={styles.authSplitContainer}>
        <View style={styles.authSplitCard}>
          <View style={styles.authFormPane}>
            <Text style={styles.authGateTitle}>You are already logged in</Text>
            <Text style={styles.authGateSubtitle}>Signed in as {authUser.fullName} ({authUser.role}).</Text>

            <TouchableOpacity style={styles.btnPrimary} onPress={onAuthSuccess}>
              <Text style={styles.btnPrimaryText}>Go to Dashboard</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnOutline} onPress={onLogout}>
              <Text style={styles.btnOutlineText}>Log Out</Text>
            </TouchableOpacity>
          </View>

          <ImageBackground source={{ uri: PASTURE_IMAGE_URL }} style={styles.authRightPane} imageStyle={styles.authImageStyle} resizeMode='cover'>
            <View style={styles.authImageOverlay}>
              <Text style={styles.authVisualBadge}>FarmLink</Text>
              <Text style={styles.authImageTitle}>Greener Pastures, Better Harvests</Text>
              <Text style={styles.authImageText}>Find trusted tools, quality seeds, and farm services near you.</Text>
            </View>
          </ImageBackground>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.authSplitContainer}>
      <View style={[styles.authSplitCard, isWide ? styles.authSplitRow : styles.authSplitStack]}>
        <View style={styles.authFormPane}>
          <ScrollView contentContainerStyle={styles.authFormWrap} scrollEnabled keyboardShouldPersistTaps='handled'>
            <View style={styles.authFormStack}>
              <Text style={styles.authGateTitle}>FarmLink Login</Text>
              <Text style={styles.authGateSubtitle}>Authenticate with username and password to continue.</Text>

              <Text style={styles.authFieldLabel}>Username</Text>
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder='Enter username'
                autoCapitalize='none'
                placeholderTextColor='#5a7a57'
              />

              <Text style={styles.authFieldLabel}>Password</Text>
              <View style={styles.passwordInputWrap}>
                <TextInput
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  placeholder='Enter password'
                  placeholderTextColor='#5a7a57'
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity style={styles.passwordToggle} onPress={() => setShowPassword((prev) => !prev)}>
                  <Text style={styles.passwordToggleText}>{showPassword ? '🙈 Hide' : '👁 Show'}</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.btnPrimary} onPress={submitAuth}>
                <Text style={styles.btnPrimaryText}>Sign In</Text>
              </TouchableOpacity>

              {feedback ? (
                <Text style={[styles.authFeedback, feedback.ok ? styles.authSuccess : styles.authError]}>{feedback.message}</Text>
              ) : null}

              <View style={styles.authInlineLinkRow}>
                <Text style={styles.authInlineText}>Do not have account? </Text>
                <TouchableOpacity onPress={onGoToRegister}>
                  <Text style={styles.authLinkText}>Register</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>

        <ImageBackground source={{ uri: PASTURE_IMAGE_URL }} style={styles.authRightPane} imageStyle={styles.authImageStyle} resizeMode='cover'>
          <View style={styles.authImageOverlay}>
            <Text style={styles.authVisualBadge}>FarmLink</Text>
            <Text style={styles.authImageTitle}>Grow Smarter Together</Text>
            <Text style={styles.authImageText}>Access farm tools, trusted services, and community-powered opportunities from one place.</Text>
          </View>
        </ImageBackground>
      </View>
    </View>
  );
}
