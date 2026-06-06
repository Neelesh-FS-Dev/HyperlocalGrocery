/**
 * KiranaGo — Hyperlocal Grocery Delivery App.
 *
 * Provider stack (outermost first):
 *   GestureHandlerRootView → SafeAreaProvider → PaperProvider →
 *   BottomSheetModalProvider → NavigationContainer(RootNavigator) + Toast
 */
import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { NavigationContainer } from '@react-navigation/native';
import Toast from 'react-native-toast-message';

import { RootNavigator } from './src/navigation/RootNavigator';
import { paperTheme } from './src/constants/theme';
import { colors } from './src/constants/colors';
import { initLanguage } from './src/i18n';
import { useLocationStore } from './src/store/locationStore';
import { registerMessageHandlers } from './src/services/notificationService';

function App(): React.JSX.Element {
  const hydrateLocation = useLocationStore(s => s.hydrate);

  useEffect(() => {
    initLanguage();
    hydrateLocation();
    const unsubscribe = registerMessageHandlers();
    return unsubscribe;
  }, [hydrateLocation]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PaperProvider theme={paperTheme}>
          <BottomSheetModalProvider>
            <StatusBar
              barStyle="dark-content"
              backgroundColor={colors.background}
            />
            <NavigationContainer>
              <RootNavigator />
            </NavigationContainer>
            <Toast />
          </BottomSheetModalProvider>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
