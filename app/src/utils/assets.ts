// Prefix a public-asset path with Vite's base URL so images resolve correctly
// whether the app is served from the domain root (dev) or from a subfolder
// (GitHub Pages serves this app under /FEStokesRepairApp/).
//
// import.meta.env.BASE_URL is statically inlined by Vite and always ends with a
// trailing slash ('/' in dev, '/FEStokesRepairApp/' in production builds).
export function withBase(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;
}
