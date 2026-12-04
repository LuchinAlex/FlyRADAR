"use client";

import { useCallback, useState } from "react";

export interface Position {
  lat: number;
  lon: number;
}

interface GeolocationState {
  position: Position | null;
  loading: boolean;
  error: string | null;
}

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    position: null,
    loading: false,
    error: null,
  });

  const request = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setState({ position: null, loading: false, error: "Геолокация не поддерживается" });
      return;
    }

    setState((current) => ({ ...current, loading: true, error: null }));
    navigator.geolocation.getCurrentPosition(
      (result) => {
        setState({
          position: { lat: result.coords.latitude, lon: result.coords.longitude },
          loading: false,
          error: null,
        });
      },
      (error) => {
        setState({
          position: null,
          loading: false,
          error: error.message || "Не удалось определить местоположение",
        });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);

  return { ...state, request };
}
