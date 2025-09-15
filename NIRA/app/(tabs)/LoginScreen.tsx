import React from "react";
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";

export default function LoginScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.contentContainer}>
        <Text style={styles.title}>Welcome to NIRA!</Text>
        <Text style={styles.subtitle}>
          Your National Information Resource Assistant
        </Text>
        <Text style={styles.description}>
          Get started by signing in to your account or creating a new one.
        </Text>

        <TouchableOpacity
          style={styles.signInButton}
          onPress={() => router.push("/(tabs)/SignInScreen")}
        >
          <Text style={styles.signInButtonText}>Sign In</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.signUpButton}
          onPress={() => router.push("/(tabs)/SignUpScreen")}
        >
          <Text style={styles.signUpButtonText}>Create Account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#E6F4FE",
  },
  contentContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#1E3A8A",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 18,
    marginBottom: 10,
    color: "#1E3A8A",
    textAlign: "center",
    fontWeight: "500",
  },
  description: {
    fontSize: 16,
    marginBottom: 40,
    color: "#4B5563",
    textAlign: "center",
    lineHeight: 22,
  },
  signInButton: {
    width: "100%",
    height: 50,
    backgroundColor: "#1E3A8A",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  signInButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  signUpButton: {
    width: "100%",
    height: 50,
    backgroundColor: "transparent",
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#1E3A8A",
    justifyContent: "center",
    alignItems: "center",
  },
  signUpButtonText: {
    color: "#1E3A8A",
    fontSize: 16,
    fontWeight: "600",
  },
});