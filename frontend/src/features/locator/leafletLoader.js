// V4.2: Leaflet is loaded only when a map is shown (about 40 KB); offline it simply fails and the screen keeps its text.
let once = null;
export const loadLeaflet = () => {
  if (!once) once = Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(([m]) => m.default || m);
  return once;
};
export const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const ATTRIBUTION = '&copy; OpenStreetMap contributors';
export const pinIcon = (L, text, cls) => L.divIcon({ className: 'loc-div ' + (cls || ''), html: '<span class="loc-bubble">' + text + '</span>', iconSize: [34, 34], iconAnchor: [17, 34] });
