// Leaves two Android-only libraries out of the iOS build (the Hafazan Check microphone and Whisper model). Android is not affected.
module.exports = {
  dependencies: {
    'whisper.rn': { platforms: { ios: null } },
    '@fugood/react-native-audio-pcm-stream': { platforms: { ios: null } },
  },
};
