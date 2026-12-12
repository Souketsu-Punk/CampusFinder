// Demo coordinates around Dedan Kimathi University of Technology, Nyeri.
// They are approximate: replace them with your own surveyed campus points.
export const PLACES = [
  { id: "gate", name: "Main Gate", lat: -0.3996, lng: 36.9588 },
  { id: "lib", name: "Library", lat: -0.3975, lng: 36.9595 },
  { id: "admin", name: "Admin Block", lat: -0.3982, lng: 36.9604 },
  { id: "scit", name: "School of Computing", lat: -0.3967, lng: 36.9607 },
  { id: "cafe", name: "Cafeteria", lat: -0.3970, lng: 36.9582 },
  { id: "host", name: "Hostels", lat: -0.3958, lng: 36.9590 },
];
// Handout's "Campus Location" marker: replace with your campus centre.
export const CAMPUS = { lat: -0.3978, lng: 36.9597, title: "Campus Location", snippet: "Welcome to CampusFinder" };
export const LIBRARY = PLACES[1];
export const ROUTE = ["gate", "admin", "lib"];

export function distanceM(a, b) {            // haversine
  const R = 6371000, r = (d) => (d * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const fmt = (m) => (m >= 1000 ? (m / 1000).toFixed(2) + " km" : Math.round(m) + " m");
