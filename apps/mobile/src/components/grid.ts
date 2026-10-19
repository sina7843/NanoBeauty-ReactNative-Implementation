import { useState } from 'react';
import type { LayoutChangeEvent, ViewStyle } from 'react-native';

/**
 * CSS `repeat(n, minmax(0, 1fr))` for a wrapping row: measure the grid, give every cell the same exact width so an
 * odd last tile stays one column wide (NG-DS-1, NG-DS-other a/b). `fallback` is the pre-layout width; never flexGrow.
 */
export function useColumns(columns: number, gap: number, fallback: ViewStyle['width']) {
  const [width, setWidth] = useState(0);
  const cell: ViewStyle = { width: width ? Math.floor((width - (columns - 1) * gap) / columns) : fallback };
  return { onLayout: (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width), cell };
}
