import { useWindowDimensions } from 'react-native';

export function useLayout() {
  const { width } = useWindowDimensions();

  const isMobile = width < 640;
  const isTablet = width >= 640 && width < 1024;
  const isDesktop = width >= 1024;

  // Legacy compat
  const isWide = isDesktop;
  const maxWidth = isDesktop ? 1200 : isTablet ? 768 : 480;

  return { isMobile, isTablet, isDesktop, isWide, maxWidth, width };
}
