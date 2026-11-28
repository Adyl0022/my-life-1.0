// Test entry: if the app hits a JavaScript error while starting, show the error on screen instead of closing.
const React = require('react');
const { AppRegistry, View, Text, ScrollView } = require('react-native');

let fatal = null;
const subs = new Set();
const show = (e) => {
  try { fatal = String((e && (e.stack || e.message)) || e).slice(0, 4000); } catch (x) { fatal = 'Unknown error'; }
  subs.forEach((f) => { try { f(); } catch (x) {} });
};

if (global.ErrorUtils && global.ErrorUtils.setGlobalHandler) {
  global.ErrorUtils.setGlobalHandler((e) => show(e));
}

const screen = (msg) =>
  React.createElement(
    View, { style: { flex: 1, backgroundColor: '#000', paddingTop: 60, paddingHorizontal: 16 } },
    React.createElement(Text, { style: { color: '#ffd24a', fontSize: 18, fontWeight: '700', marginBottom: 8 } }, 'My Life 1.0 test build: error found'),
    React.createElement(Text, { style: { color: '#fff', fontSize: 13, marginBottom: 12 } }, 'Please take a screenshot of this screen and send it.'),
    React.createElement(ScrollView, null, React.createElement(Text, { selectable: true, style: { color: '#ff9b9b', fontSize: 12 } }, msg)),
  );

class Boundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(e) { return { err: e }; }
  componentDidMount() { this.f = () => this.forceUpdate(); subs.add(this.f); }
  componentWillUnmount() { subs.delete(this.f); }
  render() {
    const m = this.state.err ? String(this.state.err.stack || this.state.err) : fatal;
    return m ? screen(m) : this.props.children;
  }
}

const orig = AppRegistry.registerComponent.bind(AppRegistry);
AppRegistry.registerComponent = (name, getC) =>
  orig(name, () => {
    const C = getC();
    return (p) => React.createElement(Boundary, null, React.createElement(C, p));
  });

try {
  require('expo-router/entry');
} catch (e) {
  show(e);
  orig('main', () => () => screen(fatal));
}
