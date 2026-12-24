import { useMemo } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

export interface Insets { top: number; right: number; bottom: number; left: number }
const NONE: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** Room a browser needs around the notch and the home bar. In the app SafeAreaView does it alone. */
function measure(): Insets {
  if (Platform.OS !== 'web') return NONE;
  const page = (globalThis as any).document;
  const probe = page.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  page.body.appendChild(probe);
  const css = (globalThis as any).getComputedStyle(probe);
  const px = (value: string) => parseFloat(value) || 0;
  const insets = { top: px(css.paddingTop), right: px(css.paddingRight), bottom: px(css.paddingBottom), left: px(css.paddingLeft) };
  probe.remove();
  return insets;
}

export function useSafeInsets(): Insets {
  const { width, height } = useWindowDimensions();
  return useMemo(measure, [width, height]); // turning the phone moves the notch
}
