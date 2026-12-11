import React from 'react';
import { View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { CardPop } from './FilesUi';
import { Pressable } from './Press';
import { Text } from './Txt';
import { confirmDelete } from '../lib/dialog';

/** The popup that opens when a saved item (a letter, a CV, an agreement, a pay slip, a document...) is held down: Open, and Delete after a question.
 *  It is the app's centred popup card (glow, title with an icon, round close button). asks: the delete handler already shows its own question. */
export const holdBuzz = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
export function HoldMenu({ head, sub, what, onOpen, onDelete, onClose, asks }: { head: string; sub: string; what: string; onOpen: () => void; onDelete: () => void; onClose: () => void; asks?: boolean }) {
  return (
    <CardPop title={head} g="text" tone="danger" onClose={onClose}>
      <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,.62)', fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>{sub}</Text>
      <View style={{ gap: 10, marginTop: 16 }}>
        <Pressable onPress={() => { onClose(); onOpen(); }} accessibilityLabel="Open">
          <LinearGradient colors={['#7c6cf0', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 13, borderRadius: 999, alignItems: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>Open</Text>
          </LinearGradient>
        </Pressable>
        <Pressable onPress={() => { onClose(); if (asks) onDelete(); else confirmDelete(what, onDelete); }} accessibilityLabel="Delete">
          <View style={{ paddingVertical: 13, borderRadius: 999, alignItems: 'center', backgroundColor: 'rgba(255,107,129,.2)', borderWidth: 1, borderColor: 'rgba(255,120,140,.5)' }}>
            <Text style={{ color: '#ffb3bf', fontSize: 14, fontWeight: '800' }}>Delete</Text>
          </View>
        </Pressable>
      </View>
    </CardPop>
  );
}
