"use client";

import { useCallback, useEffect, useState } from "react";

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<"granted" | "denied">;
}

interface OrientationEventWithCompass extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

function compassHeading(event: OrientationEventWithCompass): number | null {
  if (typeof event.webkitCompassHeading === "number") {
    return event.webkitCompassHeading;
  }
  if (typeof event.alpha === "number") {
    return (360 - event.alpha) % 360;
  }
  return null;
}

export function useDeviceOrientation() {
  const [heading, setHeading] = useState<number | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const handler = (event: DeviceOrientationEvent) => {
      const value = compassHeading(event as OrientationEventWithCompass);
      if (value !== null) {
        setHeading(value);
      }
    };

    window.addEventListener("deviceorientation", handler);
    return () => window.removeEventListener("deviceorientation", handler);
  }, [enabled]);

  const request = useCallback(async () => {
    setError(null);
    if (typeof window === "undefined" || typeof window.DeviceOrientationEvent === "undefined") {
      setError("Датчик ориентации не поддерживается");
      return;
    }

    const orientation = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    if (typeof orientation.requestPermission === "function") {
      try {
        const permission = await orientation.requestPermission();
        if (permission !== "granted") {
          setError("Доступ к датчику ориентации запрещён");
          return;
        }
      } catch {
        setError("Не удалось запросить доступ к датчику ориентации");
        return;
      }
    }

    setEnabled(true);
  }, []);

  return { heading, enabled, error, request };
}
