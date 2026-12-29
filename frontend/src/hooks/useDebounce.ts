import { useEffect, useState } from 'react';

/**
 * Custom hook debounce (default 400 ms) untuk menunda pembaruan nilai pencarian
 * agar server tidak dibanjiri request API setiap kali pengguna mengetik satu huruf.
 */
export const useDebounce = <T,>(value: T, delayMs = 400): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    // Bersihkan timer lama jika nilai berubah sebelum jeda selesai
    return () => {
      window.clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
};
