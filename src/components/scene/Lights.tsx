export function Lights() {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[5, 8, 5]}
        intensity={1.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-4, 3, -4]} intensity={0.4} color="#b3c8ff" />
      <pointLight position={[0, -2, 3]} intensity={0.3} color="#ffd580" />
    </>
  );
}
