import { CameraView, useCameraPermissions } from 'expo-camera';
import React from 'react';

export interface ScannerProps {
  active: boolean;
  torch: boolean;
  onScan: (data: string) => void;
  /** Browsers only learn whether there is a flashlight once the camera is on. */
  onTorchAvailable?: (yes: boolean) => void;
}

export interface CameraAccess {
  granted: boolean;
  /** The phone won't ask again; only Settings can turn it on. */
  blocked: boolean;
  request: () => void;
}

export function useCameraAccess(): CameraAccess {
  const [perm, request] = useCameraPermissions();
  return { granted: !!perm?.granted, blocked: !!perm && !perm.canAskAgain, request };
}

/** Full-bleed camera that reports QR codes. */
export function Scanner({ active, torch, onScan }: ScannerProps) {
  return (
    <CameraView
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
      facing="back"
      enableTorch={torch}
      active={active}
      barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
      onBarcodeScanned={active ? (r) => onScan(r.data) : undefined}
    />
  );
}
