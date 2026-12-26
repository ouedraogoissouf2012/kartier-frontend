// Build ESM de Leaflet 1.9 : le paquet ne déclare que son build UMD (« main », sans « module » ni « exports »), que le
// bundler devrait traiter en CommonJS (avertissement et optimisations perdues). Le build ESM livré dans le même paquet a
// exactement l'API décrite par @types/leaflet.
declare module 'leaflet/dist/leaflet-src.esm.js' {
  export * from 'leaflet';
}
