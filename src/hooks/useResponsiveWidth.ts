import { useWindowDimensions } from 'react-native';
/** Native layouts continue to respond immediately to window changes. */
export function useResponsiveWidth(): number { return useWindowDimensions().width; }
