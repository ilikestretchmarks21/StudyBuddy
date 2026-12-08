// LoginScreen.js - logo/title, email, password, Login button, links
import React, { useState } from "react";
import {
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";
import { Field, Button, Logo, Reveal } from "../components";
import { colors, spacing, radius, shadow } from "../theme";
import { supabase } from "../supabase";

export default function LoginScreen({ onNavigate, onAuth }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});

    const submit = async () => {
    const e = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Enter a valid email";
    if (password.length < 6) e.password = "At least 6 characters";
    if (Object.keys(e).length) return setErrors(e);

    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return setErrors({ password: error.message });
    onAuth(email.split("@")[0], email.trim(), false);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior="padding"
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Reveal index={0} from={-24}>
          <Logo />
        </Reveal>
        <Reveal index={1}>
          <Text style={styles.description}>
            Log in to pick up where you left off.
          </Text>
        </Reveal>

        <Reveal index={2}>
        <View style={styles.card}>
          <Field
            label="Email"
            placeholder="you@school.edu"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            error={errors.email}
          />
          <Field
            label="Password"
            placeholder="Enter your password"
            secure
            value={password}
            onChangeText={setPassword}
            error={errors.password}
          />

          <Pressable style={styles.forgot} hitSlop={8}>
            <Text style={styles.link}>Forgot password?</Text>
          </Pressable>

          <Button title="Log in" onPress={submit} />
        </View>
        </Reveal>

        <Reveal index={4}>
        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <Pressable onPress={() => onNavigate("SignUp")} hitSlop={8}>
            <Text style={styles.link}>Sign up</Text>
          </Pressable>
        </View>
        </Reveal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center", padding: spacing.lg },
  description: {
    textAlign: "center",
    fontStyle: "italic",
    color: colors.subtext,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow,
  },
  forgot: { alignSelf: "flex-end", marginTop: spacing.sm },
  link: { color: colors.text, fontWeight: "700", fontSize: 14, textDecorationLine: "underline" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: spacing.lg },
  footerText: { color: colors.subtext, fontSize: 14 },
});
