import { useCallback, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';

export type ClickCallback = (event: ThreeEvent<MouseEvent>) => void;

export function useObjectClick(onClickOpen: ClickCallback, onClickClose?: ClickCallback) {
  const isOpenRef = useRef(false);

  const handleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      if (!isOpenRef.current) {
        isOpenRef.current = true;
        onClickOpen(event);
      } else {
        isOpenRef.current = false;
        onClickClose?.(event);
      }
    },
    [onClickOpen, onClickClose],
  );

  const reset = useCallback(() => {
    isOpenRef.current = false;
  }, []);

  return { handleClick, isOpenRef, reset };
}
