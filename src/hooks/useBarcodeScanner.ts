import { useCallback, useEffect, useRef, useState } from 'react';

interface HidDeviceLike {
  productName?: string;
}

interface NavigatorHidLike {
  getDevices: () => Promise<HidDeviceLike[]>;
  requestDevice: (opts: { filters: unknown[] }) => Promise<HidDeviceLike[]>;
  addEventListener: (type: string, listener: (event: unknown) => void) => void;
  removeEventListener: (type: string, listener: (event: unknown) => void) => void;
}

interface UseBarcodeScannerOptions {
  enabled: boolean;
  onScan: (code: string) => void;
}

export function useBarcodeScanner({
  enabled,
  onScan,
}: UseBarcodeScannerOptions) {
  const [pairedDeviceCount, setPairedDeviceCount] = useState(0);
  const [hidScanDetected, setHidScanDetected] = useState(false);
  const [lastDeviceName, setLastDeviceName] = useState<string | null>(null);

  const webHidSupported =
    typeof navigator !== 'undefined' && 'hid' in navigator;

  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!webHidSupported) return;
    const hid = (navigator as unknown as { hid: NavigatorHidLike }).hid;
    let active = true;

    const refresh = async () => {
      try {
        const devices = await hid.getDevices();
        if (!active) return;
        setPairedDeviceCount(devices.length);
        setLastDeviceName(devices[0]?.productName ?? null);
      } catch {
        // Ignore WebHID permission errors
      }
    };

    void refresh();
    const handleChange = () => void refresh();
    hid.addEventListener('connect', handleChange);
    hid.addEventListener('disconnect', handleChange);

    return () => {
      active = false;
      hid.removeEventListener('connect', handleChange);
      hid.removeEventListener('disconnect', handleChange);
    };
  }, [webHidSupported]);

  const connectUsbScanner = useCallback(async (): Promise<boolean> => {
    if (!webHidSupported) return false;
    try {
      const hid = (navigator as unknown as { hid: NavigatorHidLike }).hid;
      const devices = await hid.requestDevice({ filters: [] });
      setPairedDeviceCount(devices.length);
      setLastDeviceName(devices[0]?.productName ?? null);
      return devices.length > 0;
    } catch {
      return false;
    }
  }, [webHidSupported]);

  // Listen for rapid keystroke bursts from plug-and-play USB / Bluetooth HID scanners
  useEffect(() => {
    if (!enabled) return;

    let buffer = '';
    let lastKeyTime = 0;
    let clearTimer: number | undefined;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const now = Date.now();
      const delta = now - lastKeyTime;
      lastKeyTime = now;

      if (e.key === 'Enter') {
        if (buffer.length >= 4) {
          const code = buffer.trim();
          buffer = '';
          setHidScanDetected(true);
          onScanRef.current(code);
          e.preventDefault();
        } else {
          buffer = '';
        }
        return;
      }

      if (e.key.length === 1) {
        if (delta > 65) {
          buffer = e.key;
        } else {
          buffer += e.key;
        }
        window.clearTimeout(clearTimer);
        clearTimer = window.setTimeout(() => {
          buffer = '';
        }, 120);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(clearTimer);
    };
  }, [enabled]);

  return {
    isConnected: pairedDeviceCount > 0 || hidScanDetected,
    pairedDeviceCount,
    lastDeviceName,
    webHidSupported,
    connectUsbScanner,
  };
}
