import { Tabs } from 'expo-router';
import React from 'react';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/contexts/AuthContext';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { user } = useAuth();

  // If user is not logged in, show login screens
  if (!user) {
    return (
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
          headerShown: false,
          tabBarButton: HapticTab,
        }}>
        <Tabs.Screen
          name="LoginScreen"
          options={{
            title: 'Welcome',
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="person.circle" color={color} />,
          }}
        />
        <Tabs.Screen
          name="SignInScreen"
          options={{
            title: 'Sign In',
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="arrow.right.circle" color={color} />,
            href: null, // Hide from tab bar initially
          }}
        />
        <Tabs.Screen
          name="SignUpScreen"
          options={{
            title: 'Sign Up',
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="plus.circle" color={color} />,
            href: null, // Hide from tab bar initially
          }}
        />
      </Tabs>
    );
  }

  // If user is logged in, show main app screens
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        tabBarButton: HapticTab,
      }}>
      <Tabs.Screen
        name="Dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="chart.bar" color={color} />,
        }}
      />
      <Tabs.Screen
        name="ReportIssue"
        options={{
          title: 'Report',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="plus.circle.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="MyIssues"
        options={{
          title: 'My Issues',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="list.bullet" color={color} />,
        }}
      />
      <Tabs.Screen
        name="VerifyIssues"
        options={{
          title: 'Verify',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="checkmark.shield" color={color} />,
        }}
      />
      <Tabs.Screen
        name="Profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="person.fill" color={color} />,
        }}
      />
      {/* Hide auth screens when logged in */}
      <Tabs.Screen
        name="LoginScreen"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="SignInScreen"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="SignUpScreen"
        options={{
          href: null,
        }}
      />
      {/* Hide original screens */}
      <Tabs.Screen
        name="index"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
