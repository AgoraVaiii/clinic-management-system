import { useState } from 'react';

/**
 * Lets a component be "controlled" by its parent (value + onChange props) or manage its
 * own state when used on its own. Passing `undefined` as value means uncontrolled.
 */
export default function useControllableState(value, onChange, defaultValue) {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const setValue = (next) => {
    if (!controlled) setInner(next);
    onChange?.(next);
  };
  return [current, setValue];
}
