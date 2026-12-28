import { useEffect, useState } from 'react';
import { readJSON, writeJSON } from '../lib/storage';

export function usePersistentState(key, initialValue, sanitize = (value) => value) {
  const [state, setState] = useState(() => {
    const fallback = typeof initialValue === 'function' ? initialValue() : initialValue;
    return sanitize(readJSON(key, fallback));
  });

  useEffect(() => {
    writeJSON(key, state);
  }, [key, state]);

  return [state, setState];
}
