import { useState, useEffect } from 'react';

/**
 * Device Type Detection Hook
 * 
 * Breakpoints:
 * - Mobile: < 768px (smartphones)
 * - Tablet: 768px - 1023px (tablets portrait/landscape)
 * - Notebook: 1024px - 1439px (laptops 13"-15")
 * - Desktop: 1440px - 2559px (monitors 24"-27")
 * - Ultrawide: >= 2560px (ultrawide monitors 32"+)
 */

export type DeviceType = 'mobile' | 'tablet' | 'notebook' | 'desktop' | 'ultrawide';

interface DeviceInfo {
  type: DeviceType;
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isNotebook: boolean;
  isDesktop: boolean;
  isUltrawide: boolean;
  // Helpers para agrupamentos
  isTouchDevice: boolean; // mobile ou tablet
  isLargeScreen: boolean; // desktop ou ultrawide
}

const BREAKPOINTS = {
  mobile: 768,
  tablet: 1024,
  notebook: 1440,
  desktop: 2560,
} as const;

function getDeviceType(width: number): DeviceType {
  if (width < BREAKPOINTS.mobile) return 'mobile';
  if (width < BREAKPOINTS.tablet) return 'tablet';
  if (width < BREAKPOINTS.notebook) return 'notebook';
  if (width < BREAKPOINTS.desktop) return 'desktop';
  return 'ultrawide';
}

export function useDeviceType(): DeviceInfo {
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>(() => {
    if (typeof window === 'undefined') {
      return {
        type: 'desktop',
        width: 1920,
        height: 1080,
        isMobile: false,
        isTablet: false,
        isNotebook: false,
        isDesktop: true,
        isUltrawide: false,
        isTouchDevice: false,
        isLargeScreen: true,
      };
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    const type = getDeviceType(width);

    return {
      type,
      width,
      height,
      isMobile: type === 'mobile',
      isTablet: type === 'tablet',
      isNotebook: type === 'notebook',
      isDesktop: type === 'desktop',
      isUltrawide: type === 'ultrawide',
      isTouchDevice: type === 'mobile' || type === 'tablet',
      isLargeScreen: type === 'desktop' || type === 'ultrawide',
    };
  });

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const type = getDeviceType(width);

      setDeviceInfo({
        type,
        width,
        height,
        isMobile: type === 'mobile',
        isTablet: type === 'tablet',
        isNotebook: type === 'notebook',
        isDesktop: type === 'desktop',
        isUltrawide: type === 'ultrawide',
        isTouchDevice: type === 'mobile' || type === 'tablet',
        isLargeScreen: type === 'desktop' || type === 'ultrawide',
      });
    };

    // Debounce para performance
    let timeoutId: NodeJS.Timeout;
    const debouncedResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(handleResize, 150);
    };

    window.addEventListener('resize', debouncedResize);
    
    // Trigger inicial para garantir valores corretos
    handleResize();

    return () => {
      window.removeEventListener('resize', debouncedResize);
      clearTimeout(timeoutId);
    };
  }, []);

  return deviceInfo;
}

/**
 * Hook simplificado para compatibilidade com código existente
 */
export function useIsMobile(): boolean {
  const { isMobile } = useDeviceType();
  return isMobile;
}

/**
 * Hook para verificar se é dispositivo touch (mobile ou tablet)
 */
export function useIsTouchDevice(): boolean {
  const { isTouchDevice } = useDeviceType();
  return isTouchDevice;
}
