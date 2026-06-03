export function Lights() {
  return (
    <>
      <ambientLight intensity={0.36} color="#f4f0ea" />

      <directionalLight
        position={[4.2, 8.5, 4.8]}
        intensity={2.05}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.00008}
        shadow-normalBias={0.018}
        shadow-camera-near={0.1}
        shadow-camera-far={18}
        shadow-camera-left={-2.05}
        shadow-camera-right={2.05}
        shadow-camera-top={2.05}
        shadow-camera-bottom={-2.05}
        color="#fff8ee"
      />

      <directionalLight
        position={[-4, 5.5, -3]}
        intensity={0.52}
        color="#dce8ff"
      />

      <directionalLight
        position={[0, 2.5, -6]}
        intensity={0.34}
        color="#ffffff"
      />

      <pointLight position={[0, -2.5, 3.5]} intensity={0.34} color="#ffd9a0" distance={12} decay={2} />

      <pointLight position={[0, 3.5, 0]} intensity={0.26} color="#eef2ff" distance={10} decay={2} />
    </>
  );
}
