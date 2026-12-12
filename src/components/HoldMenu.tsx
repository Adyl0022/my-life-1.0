import React, { useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { confirmDelete, showAlert } from '../lib/dialog';

/** The box that opens when a saved item (a letter, a CV, an agreement, a pay slip, a document...) is held down: Open, Delete, Cancel.
 *  It is the app's own confirmation box (the same one as Delete account): red card, centred title and note, Open on top, Delete in red, Cancel last.
 *  asks: the delete handler already shows its own question. */
export const holdBuzz = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
export function HoldMenu({ head, sub, what, onOpen, onDelete, onClose, asks }: { head: string; sub: string; what: string; onOpen: () => void; onDelete: () => void; onClose: () => void; asks?: boolean }) {
  useEffect(() => {
    showAlert(head, sub, [
      { text: 'Cancel', style: 'cancel', onPress: onClose },
      { text: 'Delete', style: 'destructive', onPress: () => { onClose(); if (asks) onDelete(); else confirmDelete(what, onDelete); } },
      { text: 'Open', tone: 'violet', onPress: () => { onClose(); onOpen(); } },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
