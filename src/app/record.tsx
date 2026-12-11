import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { RecordPage, HalfCard, VehicleCard, FilesCard } from '../components/RecordHubUi';
import { RecordBg } from '../components/RecordBg';
import { RecordCarousel } from '../components/RecordCarousel';

// My Record is the door. Each kind of record has its own screen.
export default function RecordHub() {
  const router = useRouter(); // Documents stays here even when its Dashboard module is switched off in Settings.
  // While the person looks at this page, the three screens behind it are loaded quietly, so opening one is quick.
  useEffect(() => {
    const a = setTimeout(() => { try { require('./documents'); } catch (e) {} }, 1200);
    const b = setTimeout(() => { try { require('./collection'); } catch (e) {} }, 1800);
    const c = setTimeout(() => { try { require('./vehicle'); } catch (e) {} }, 2400);
    const d = setTimeout(() => { try { require('./files'); } catch (e) {} }, 3000);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c); clearTimeout(d); };
  }, []);
  return (
    <RecordPage cascade title="My Record" sub="Everything you keep, in one place" bg={<RecordBg />}>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 26 }}>
        <HalfCard e="📄" title="Documents" sub="Passport and cards" colors={['rgba(142,168,255,.62)', 'rgba(90,100,220,.4)']} pat="dots" sheen={0} live="scan" onPress={() => router.push('/documents' as any)} />
        <HalfCard e="🗂️" title="Personal Collection" sub="Gadgets, lifestyle and more" colors={['rgba(183,148,255,.6)', 'rgba(94,231,223,.32)']} pat="grid" sheen={2400} live="stars" onPress={() => router.push('/collection' as any)} />
      </View>
      <FilesCard sheen={1800} onPress={() => router.push('/files' as any)} />
      <VehicleCard sheen={1200} onPress={() => router.push('/vehicle' as any)} />
      <View style={{ marginTop: 14 }}><RecordCarousel /></View>
    </RecordPage>
  );
}
