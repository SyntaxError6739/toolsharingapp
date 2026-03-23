import React, { useState } from 'react';
import { ImageBackground, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

const PASTURE_IMAGE_URL =
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=80';

export default function ClaimAccountScreen({ onClaim, onGoToLogin }) {
  const { width } = useWindowDimensions();
  const isWide = width >= 920;

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const submitClaim = async () => {
    const result = await onClaim({ fullName, phone, username, password });
    setFeedback(result);
  };

  return (
    <View style={styles.authSplitContainer}>
      <View style={[styles.authSplitCard, isWide ? styles.authSplitRow : styles.authSplitStack]}>
        <View style={styles.authLeftPane}>
          <View style={styles.authFormWrap}>
            <Text style={styles.authGateTitle}>Set Your Own Credentials</Text>
            <Text style={styles.authGateSubtitle}>Use your existing phone to claim account and create your own username/password.</Text>

            <Text style={styles.authFieldLabel}>Phone Number</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              keyboardType='phone-pad'
              placeholder='Enter your registered phone number'
              placeholderTextColor='#5a7a57'
            />

            <Text style={styles.authFieldLabel}>Full Name (optional)</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder='Enter your full name'
              placeholderTextColor='#5a7a57'
            />

            <Text style={styles.authFieldLabel}>New Username</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              autoCapitalize='none'
              placeholder='Choose your username'
              placeholderTextColor='#5a7a57'
            />

            <Text style={styles.authFieldLabel}>New Password</Text>
            <View style={styles.passwordInputWrap}>
              <TextInput
                style={styles.passwordInput}
                value={password}
                onChangeText={setPassword}
                placeholder='Create your password'
                placeholderTextColor='#5a7a57'
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity style={styles.passwordToggle} onPress={() => setShowPassword((prev) => !prev)}>
                <Text style={styles.passwordToggleText}>{showPassword ? '🙈 Hide' : '👁 Show'}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.btnPrimary} onPress={submitClaim}>
              <Text style={styles.btnPrimaryText}>Save My Credentials</Text>
            </TouchableOpacity>

            {feedback ? (
              <Text style={[styles.authFeedback, feedback.ok ? styles.authSuccess : styles.authError]}>{feedback.message}</Text>
            ) : null}

            <View style={styles.authInlineLinkRow}>
              <Text style={styles.authInlineText}>Remembered your login? </Text>
              <TouchableOpacity onPress={onGoToLogin}>
                <Text style={styles.authLinkText}>Back to Login</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <ImageBackground source={{ uri: PASTURE_IMAGE_URL }} style={styles.authRightPane} imageStyle={styles.authImageStyle} resizeMode='cover'>
          <View style={styles.authImageOverlay}>
            <Text style={styles.authImageTitle}>Own Your Account Access</Text>
            <Text style={styles.authImageText}>Replace temporary defaults with your personal credentials in one step.</Text>
          </View>
        </ImageBackground>
      </View>
    </View>
  );
}
