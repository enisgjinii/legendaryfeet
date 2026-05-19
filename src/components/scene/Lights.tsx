export function Lights() {
  return (
    <>
      {/* Soft fill */}
      <ambientLight intensity={0.5} />

      {/* Key light — warm directional */}
      <directionalLight
        position={[5, 10, 6]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0001}
        color="#fff5e6"
      />

      {/* Cool rim / back light */}
      <directionalLight
        position={[-5, 4, -5]}
        intensity={0.5}
        color="#b3c8ff"
      />

      {/* Bottom warm bounce */}
      <pointLight position={[0, -3, 4]} intensity={0.35} color="#ffd580" />

      {/* Top fill for lid interior */}
      <pointLight position={[0, 4, 0]} intensity={0.25} color="#e0e8ff" />
    </>
  );
}
