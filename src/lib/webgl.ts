let supported: boolean | null = null;

// Whether this browser can draw the 3D scenes. three.js needs WebGL 2, which is missing when
// hardware acceleration is off, on some locked-down work laptops, and in hardened browsers.
// Asked once per page load; the probe context is released straight away, because browsers
// cap how many can be alive at the same time.
export function canUseWebGL(): boolean {
  if (supported !== null) return supported;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    supported = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    supported = false;
  }
  return supported;
}
