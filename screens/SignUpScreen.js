// SignUpScreen.js - name, email, password, confirm password, Sign Up button, link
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
import { Field, Button, Logo } from "../components";
import { colors, spacing, radius, shadow } from "../theme";
import { supabase } from "../supabase";


export default function SignUpScreen({ onNavigate, onAuth }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [errors, setErrors] = useState({});

    const submit = async () => {
    const e = {};
    if (!name.trim()) e.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Enter a valid email";
    if (password.length < 6) e.password = "At least 6 characters";
    if (confirm !== password) e.confirm = "Passwords don't match";
    if (Object.keys(e).length) return setErrors(e);

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim() } },
    });
    if (error) return setErrors({ email: error.message });
    onAuth(name.trim(), email.trim(), true);
  };

  const mismatch = confirm.length > 0 && confirm !== password;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior="padding"
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Logo />
        <Text style={styles.description}>
          Create an account to start studying smarter.
        </Text>

        <View style={styles.card}>
          <Field
            label="Full name"
            placeholder="Your name"
            value={name}
            onChangeText={setName}
            error={errors.name}
          />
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
            placeholder="Create a password"
            secure
            value={password}
            onChangeText={setPassword}
            error={errors.password}
          />
          <Field
            label="Confirm password"
            placeholder="Re-enter your password"
            secure
            value={confirm}
            onChangeText={setConfirm}
            error={mismatch ? "Passwords don't match" : errors.confirm}
          />

          <Button title="Sign up" onPress={submit} />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Pressable onPress={() => onNavigate("Login")} hitSlop={8}>
            <Text style={styles.link}>Log in</Text>
          </Pressable>
        </View>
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
  link: { color: colors.text, fontWeight: "700", fontSize: 14, textDecorationLine: "underline" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: spacing.lg },
  footerText: { color: colors.subtext, fontSize: 14 },
});
