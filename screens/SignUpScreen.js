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
import { DateField } from "../DatePicker";
import { formatStudentId, isStudentId, formatPhone, isPhone } from "../formats";


export default function SignUpScreen({ onNavigate, onAuth }) {
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [phone, setPhone] = useState("");
  const [birthday, setBirthday] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [errors, setErrors] = useState({});

    const submit = async () => {
    const e = {};
    if (!name.trim()) e.name = "Enter your name";
    if (!isStudentId(studentId)) e.studentId = "Use this format: 24-A-123045";
    if (!isPhone(phone)) e.phone = "Contact number must be 11 digits";
    if (!birthday) e.birthday = "Select your birthday";
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Enter a valid email";
    if (password.length < 6) e.password = "At least 6 characters";
    if (confirm !== password) e.confirm = "Passwords don't match";
    if (Object.keys(e).length) return setErrors(e);

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim(), studentId, phone, birthday } },
    });
    if (error) return setErrors({ email: error.message });
    onAuth(name.trim(), email.trim(), true, { studentId, phone, birthday });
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
            label="Student ID"
            placeholder="e.g. 24-A-123045"
            autoCapitalize="characters"
            autoCorrect={false}
            value={studentId}
            onChangeText={(v) => setStudentId(formatStudentId(v))}
            hint="Dashes are added for you"
            error={errors.studentId}
          />
          <Field
            label="Contact number"
            placeholder="e.g. 09123456789"
            keyboardType="number-pad"
            value={phone}
            onChangeText={(v) => setPhone(formatPhone(v))}
            hint={`${phone.length}/11 digits`}
            error={errors.phone}
          />
          <DateField label="Birthday" value={birthday} onChange={setBirthday} placeholder="Select your birthday" />
          {!!errors.birthday && <Text style={styles.error}>{errors.birthday}</Text>}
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
  error: { color: colors.error, fontSize: 12, marginTop: 4 },
  link: { color: colors.text, fontWeight: "700", fontSize: 14, textDecorationLine: "underline" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: spacing.lg },
  footerText: { color: colors.subtext, fontSize: 14 },
});
