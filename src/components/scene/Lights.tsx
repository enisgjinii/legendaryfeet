export function Lights() {
  return (
    <>
      <ambientLight intensity={0.42} color="#f4f0ea" />

      <directionalLight
        position={[4.5, 9, 5]}
        intensity={1.85}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00012}
        shadow-normalBias={0.02}
        shadow-camera-near={0.1}
        shadow-camera-far={18}
        shadow-camera-left={-2.2}
        shadow-camera-right={2.2}
        shadow-camera-top={2.2}
        shadow-camera-bottom={-2.2}
        color="#fff8ee"
      />

      <directionalLight
        position={[-4, 5.5, -3]}
        intensity={0.62}
        color="#dce8ff"
      />

      <directionalLight
        position={[0, 2.5, -6]}
        intensity={0.28}
        color="#ffffff"
      />

      <pointLight position={[0, -2.5, 3.5]} intensity={0.28} color="#ffd9a0" distance={12} decay={2} />

      <pointLight position={[0, 3.5, 0]} intensity={0.22} color="#eef2ff" distance={10} decay={2} />
    </>
  );
}
