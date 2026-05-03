import React from 'react';
import { View, Text, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { colors } from './src/theme';

// Main tab screens
import DashboardScreen from './src/screens/DashboardScreen';
import RecipesScreen from './src/screens/RecipesScreen';
import MealPlanScreen from './src/screens/MealPlanScreen';
import ShoppingScreen from './src/screens/ShoppingScreen';
import PantryScreen from './src/screens/PantryScreen';

// More tab screens (stack)
import MoreScreen from './src/screens/MoreScreen';
import FirstFoodsScreen from './src/screens/FirstFoodsScreen';
import AllergenScreen from './src/screens/AllergenScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import LLMSettingsScreen from './src/screens/LLMSettingsScreen';
import NtfySettingsScreen from './src/screens/NtfySettingsScreen';

const Tab = createBottomTabNavigator();
const MoreStack = createNativeStackNavigator();

function MoreNavigator() {
  return (
    <MoreStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        headerBackTitle: 'Back',
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <MoreStack.Screen name="MoreHome" component={MoreScreen} options={{ title: 'More', headerShown: false }} />
      <MoreStack.Screen name="FirstFoods"   component={FirstFoodsScreen}   options={{ title: 'First Foods' }} />
      <MoreStack.Screen name="Allergens"    component={AllergenScreen}      options={{ title: 'Allergen Tracker' }} />
      <MoreStack.Screen name="History"      component={HistoryScreen}       options={{ title: 'Cook History' }} />
      <MoreStack.Screen name="LLMSettings"  component={LLMSettingsScreen}   options={{ title: 'AI Model Settings' }} />
      <MoreStack.Screen name="NtfySettings" component={NtfySettingsScreen}  options={{ title: 'Notifications' }} />
    </MoreStack.Navigator>
  );
}

function TabIcon({ label, emoji, focused }) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor={colors.bg} />
      <NavigationContainer
        theme={{
          dark: true,
          colors: {
            primary: colors.accent,
            background: colors.bg,
            card: 'rgba(6,4,18,0.92)',
            text: colors.text,
            border: colors.border,
            notification: colors.accent,
          },
        }}
      >
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerStyle: { backgroundColor: colors.bg, borderBottomColor: colors.border, borderBottomWidth: 1 },
            headerTintColor: colors.text,
            headerTitleStyle: { fontWeight: '800', fontSize: 18 },
            tabBarStyle: {
              backgroundColor: 'rgba(6,4,18,0.96)',
              borderTopColor: colors.border,
              borderTopWidth: 1,
              paddingBottom: Platform.OS === 'ios' ? 20 : 8,
              paddingTop: 8,
              height: Platform.OS === 'ios' ? 82 : 62,
            },
            tabBarActiveTintColor: colors.accent,
            tabBarInactiveTintColor: colors.textDim,
            tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
            headerShown: true,
          })}
        >
          <Tab.Screen
            name="Dashboard"
            component={DashboardScreen}
            options={{
              title: 'Dashboard',
              tabBarLabel: 'Dashboard',
              tabBarIcon: ({ focused }) => <TabIcon emoji="📊" focused={focused} />,
            }}
          />
          <Tab.Screen
            name="Recipes"
            component={RecipesScreen}
            options={{
              title: 'Recipes',
              tabBarLabel: 'Recipes',
              tabBarIcon: ({ focused }) => <TabIcon emoji="🍽️" focused={focused} />,
              headerShown: false,
            }}
          />
          <Tab.Screen
            name="Plan"
            component={MealPlanScreen}
            options={{
              title: 'Meal Plan',
              tabBarLabel: 'Plan',
              tabBarIcon: ({ focused }) => <TabIcon emoji="📅" focused={focused} />,
              headerShown: false,
            }}
          />
          <Tab.Screen
            name="Shopping"
            component={ShoppingScreen}
            options={{
              title: 'Shopping',
              tabBarLabel: 'Shopping',
              tabBarIcon: ({ focused }) => <TabIcon emoji="🛒" focused={focused} />,
              headerShown: false,
            }}
          />
          <Tab.Screen
            name="Pantry"
            component={PantryScreen}
            options={{
              title: 'Pantry',
              tabBarLabel: 'Pantry',
              tabBarIcon: ({ focused }) => <TabIcon emoji="🫙" focused={focused} />,
              headerShown: false,
            }}
          />
          <Tab.Screen
            name="More"
            component={MoreNavigator}
            options={{
              title: 'More',
              tabBarLabel: 'More',
              tabBarIcon: ({ focused }) => <TabIcon emoji="⋯" focused={focused} />,
              headerShown: false,
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
