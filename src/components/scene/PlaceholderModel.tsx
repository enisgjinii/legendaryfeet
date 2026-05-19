import { useRef, useEffect, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';
import { buildOpenTimeline, buildCloseTimeline } from '../../animation/timeline';
import { useObjectClick } from '../../hooks/useObjectClick';
import { useSound } from '../../hooks/useSound';
import { useVibration } from '../../hooks/useVibration';

interface PlaceholderModelProps {
  soundSrc?: string;
  onOpen?: () => void;
  onClose?: () => void;
}

export function PlaceholderModel({ soundSrc, onOpen, onClose }: PlaceholderModelProps) {
  const meshRef = useRef<Mesh>(null!);
  const idleRotationActive = useRef(true);
  const openTlRef = useRef<ReturnType<typeof buildOpenTimeline> | null>(null);
  const closeTlRef = useRef<ReturnType<typeof buildCloseTimeline> | null>(null);

  const { play: playSound } = useSound(soundSrc);
  const { vibrate } = useVibration([50, 30, 80]);

  const handleOpen = useCallback(() => {
    idleRotationActive.current = false;
    playSound();
    vibrate();
    onOpen?.();

    closeTlRef.current?.kill();
    openTlRef.current = buildOpenTimeline(meshRef.current, {
      onComplete: () => {
        idleRotationActive.current = false;
      },
    });
    openTlRef.current.play(0);
  }, [playSound, vibrate, onOpen]);

  const handleClose = useCallback(() => {
    playSound();
    vibrate();
    onClose?.();

    openTlRef.current?.kill();
    closeTlRef.current = buildCloseTimeline(meshRef.current, {
      onComplete: () => {
        idleRotationActive.current = true;
      },
    });
    closeTlRef.current.play(0);
  }, [playSound, vibrate, onClose]);

  const { handleClick } = useObjectClick(handleOpen, handleClose);

  // idle rotation
  useFrame((_state, delta) => {
    if (idleRotationActive.current && meshRef.current) {
      meshRef.current.rotation.y += delta * 0.4;
      meshRef.current.rotation.x = Math.sin(_state.clock.elapsedTime * 0.3) * 0.08;
    }
  });

  useEffect(() => {
    return () => {
      openTlRef.current?.kill();
      closeTlRef.current?.kill();
    };
  }, []);

  return (
    <mesh
      ref={meshRef}
      onClick={handleClick}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[1.2, 1.2, 1.2]} />
      <meshStandardMaterial
        color="#1976d2"
        metalness={0.35}
        roughness={0.3}
        envMapIntensity={1}
      />
    </mesh>
  );
}
