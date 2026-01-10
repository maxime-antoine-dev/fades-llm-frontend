import { useEffect, useState } from "react";

type SetStateAction<T> = T | ((prev: T) => T);

export default function usePersistedState<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return initialValue;
      return JSON.parse(raw) as T;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore quota/JSON errors
    }
  }, [key, value]);

  const setPersistedValue = (action: SetStateAction<T>) => {
    setValue((prev) => (typeof action === "function" ? (action as any)(prev) : action));
  };

  return [value, setPersistedValue] as const;
}
