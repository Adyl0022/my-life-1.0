import React, { useState } from 'react';
import { Platform, Text, View } from 'react-native';

// iPhone only: shows a paper (the same page the PDF is made from) inside the preview box. The page is drawn at its own size and shrunk to fit the box,
// the same way the web preview does it. Nothing is loaded from the internet, and touching it does nothing (the page cannot be clicked or scrolled).
// If the web view is missing, the box says so instead of staying empty.
export function HtmlPreview({ html, w = 794, h = 1123 }: { html: string; w?: number; h?: number }) {
  const [cw, setCw] = useState(0);
  let WV: any = null;
  if (Platform.OS === 'ios') { try { WV = require('react-native-webview').WebView; } catch (e) { WV = null; } }
  // Without this line the iPhone lays the page out about 980 wide and the page would look too small.
  const page = html ? (/<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + '<meta name="viewport" content="width=' + w + ', initial-scale=1">') : '<meta name="viewport" content="width=' + w + ', initial-scale=1">' + html) : '';
  if (!WV || !page) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#667', fontSize: 12.5 }}>No preview on iPhone. You can still make the PDF and share it.</Text></View>;
  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: '#fff' }} onLayout={(e) => { const v = e.nativeEvent.layout.width; if (v && Math.abs(v - cw) > 0.5) setCw(v); }}>
      {cw > 0 ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transform: [{ scale: cw / w }], transformOrigin: 'top left' }}>
          <WV originWhitelist={['about:*']} source={{ html: page }} style={{ width: w, height: h, backgroundColor: '#fff' }} scrollEnabled={false} bounces={false} javaScriptEnabled={false}
            injectedJavaScriptBeforeContentLoaded="" setSupportMultipleWindows={false} onShouldStartLoadWithRequest={(r: any) => r.url === 'about:blank' || r.url.startsWith('about:')} />
        </View>
      ) : null}
    </View>
  );
}
