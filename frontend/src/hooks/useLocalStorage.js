import { useEffect, useState } from 'react';

/**
 * Safely persist React state to localStorage with JSON serialization
 * and graceful fallback when storage is disabled or corrupted.
 */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = window.localStorage.getItem(key);
      if (saved === null) return initialValue;
      return JSON.parse(saved);
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota / privacy mode storage errors
    }
  }, [key, value]);

  return [value, setValue];
}
