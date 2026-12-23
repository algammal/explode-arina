import { Platform } from 'react-native';

/** A browser whose main pointer is a mouse or trackpad. Phones and tablets are not. */
export const isComputer: boolean = Platform.OS === 'web'
  && !!(globalThis as any).matchMedia?.('(hover: hover) and (pointer: fine)').matches;
