# CampusFinder (Expo + OpenStreetMap)

    npm install
    npx expo start        # press `a` for Android, or scan the QR code with Expo Go

- Map: Leaflet with OpenStreetMap tiles inside react-native-webview (no API key). Attribution is shown on the map.
- Location: expo-location (permission prompt, one-off fix, live updates), distance to the Library.
- Tap the map to reverse-geocode an address. Markers, route polyline and radius circle are included.
- Set your real campus points in `src/places.js` (current values are approximate demo coordinates near DeKUT, Nyeri).
- OSM's public tile server has a usage policy: don't bulk-load tiles, keep the descriptive User-Agent, and use another
  provider if you get HTTP 403 (see Part E of the handout).
