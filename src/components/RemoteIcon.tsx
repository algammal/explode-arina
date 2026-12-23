import React from 'react';
import { View } from 'react-native';

/** A small walkie-talkie detonator with a red trigger: the remote-control power-up. */
export const RemoteIcon: React.FC<{ size: number }> = ({ size: s }) => (
  <View style={{ width: s, height: s }}>
    {/* Antenna */}
    <View style={{ position: 'absolute', left: s * 0.26, top: 0, width: s * 0.11, height: s * 0.42, borderRadius: s * 0.05, backgroundColor: '#e5e7eb' }} />
    <View style={{ position: 'absolute', left: s * 0.225, top: 0, width: s * 0.18, height: s * 0.13, borderRadius: s * 0.07, backgroundColor: '#ff4444' }} />
    {/* Body */}
    <View
      style={{
        position: 'absolute', left: s * 0.18, top: s * 0.3, width: s * 0.64, height: s * 0.7, borderRadius: s * 0.13,
        backgroundColor: '#facc15', borderWidth: Math.max(1, s * 0.05), borderColor: '#4a3200',
        alignItems: 'center', justifyContent: 'space-evenly',
      }}
    >
      {/* Trigger */}
      <View style={{ width: s * 0.3, height: s * 0.3, borderRadius: s * 0.15, backgroundColor: '#ef2222', borderWidth: Math.max(1, s * 0.035), borderColor: '#7f1010' }} />
      {/* Speaker */}
      <View style={{ width: s * 0.34, height: Math.max(1, s * 0.05), backgroundColor: '#4a3200' }} />
      {s >= 20 && <View style={{ width: s * 0.34, height: s * 0.05, backgroundColor: '#4a3200' }} />}
    </View>
  </View>
);
