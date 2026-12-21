import React, { useEffect, useState } from 'react';
import { Modal as RNModal, Platform, type ModalProps } from 'react-native';
import { DialogHost } from './DialogHost';
import { pushModal, popModal } from '../lib/modalStack';

// The same as the system Modal. On iPhone it also carries the confirmation box, so the box shows on top of the page that is open
// instead of waiting under it. Android and web get the plain Modal, unchanged.
function IosModal(props: ModalProps) {
  const visible = props.visible !== false; const [id, setId] = useState(0);
  useEffect(() => { if (!visible) { setId(0); return; } const i = pushModal(); setId(i); return () => { popModal(i); }; }, [visible]);
  return <RNModal {...props}>{props.children}{visible && id ? <DialogHost mode={id} /> : null}</RNModal>;
}
export function Modal(props: ModalProps) {
  return Platform.OS === 'ios' ? <IosModal {...props} /> : <RNModal {...props} />;
}
