/**
 * @format
 */

// react-native-gesture-handler must be the very first import.
import 'react-native-gesture-handler';

import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';
import { backgroundMessageHandler } from './src/services/notificationService';

// Register the FCM background/quit message handler outside the React tree.
messaging().setBackgroundMessageHandler(backgroundMessageHandler);

AppRegistry.registerComponent(appName, () => App);
