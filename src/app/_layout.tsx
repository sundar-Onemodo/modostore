import { DefaultTheme, Slot, ThemeProvider, router, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

import { AppModal } from '@/components/ui/app-modal';
import { Brand } from '@/constants/theme';
import { store, useAppDispatch, useAppSelector } from '@/store';
import { hydrateAuth } from '@/store/slices/authSlice';
import { hydrateEntityFilter } from '@/store/slices/filtersSlice';

SplashScreen.preventAutoHideAsync().catch(() => {});

const LightNavigationTheme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: Brand.indigo,
    background: '#F4F7FC',
    card: '#FFFFFF',
    text: '#0F172A',
    border: '#E2E8F0',
    notification: Brand.indigo,
  },
};

function RootNavigator() {
  const dispatch = useAppDispatch();
  const segments = useSegments();
  const { isHydrated, isAuthenticated, user } = useAppSelector((s) => s.auth);

  useEffect(() => {
    dispatch(hydrateAuth());
  }, [dispatch]);

  useEffect(() => {
    if (isHydrated) {
      if (user?.entity_id) {
        dispatch(hydrateEntityFilter(user.entity_id));
      }
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isHydrated, user?.entity_id, dispatch]);

  useEffect(() => {
    if (!isHydrated) return;
    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(drawer)');
    }
  }, [isHydrated, isAuthenticated, segments]);

  if (!isHydrated) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={Brand.indigo} />
      </View>
    );
  }

  return (
    <>
      <Slot />
      <AppModal />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <Provider store={store}>
          <ThemeProvider value={LightNavigationTheme}>
            <StatusBar style="dark" />
            <RootNavigator />
          </ThemeProvider>
        </Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F4F7FC',
  },
  splash: {
    flex: 1,
    backgroundColor: '#F4F7FC',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
