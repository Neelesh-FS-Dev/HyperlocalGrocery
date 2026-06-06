module.exports = {
  presets: ['module:@react-native/babel-preset'],
  // react-native-worklets/plugin MUST be listed last.
  // (Reanimated 4 moved the worklets Babel plugin into react-native-worklets.)
  plugins: ['react-native-worklets/plugin'],
};
