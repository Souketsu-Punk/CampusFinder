import React, { useRef, useState, useEffect } from "react";
import { SafeAreaView, View, Text, Pressable, StyleSheet, ScrollView, ActivityIndicator, StatusBar, Platform } from "react-native";
import { WebView } from "react-native-webview";
import * as Location from "expo-location";
import { mapHtml } from "./src/mapHtml";
import { PLACES, LIBRARY, CAMPUS, distanceM, fmt } from "./src/places";

const UA = "CampusFinder/1.0 (com.example.campusfinder)"; // descriptive User-Agent (lab Part E)

export default function App() {
  const web = useRef(null);
  const sub = useRef(null);
  const [info, setInfo] = useState("CampusFinder - Map Loading...");
  const [me, setMe] = useState(null);
  const [live, setLive] = useState(false);
  const [radius, setRadius] = useState(100);
  const [measuring, setMeasuring] = useState(false);

  const run = (js) => web.current?.injectJavaScript(js + ";true;");
  useEffect(() => () => sub.current?.remove(), []);

  const onFix = (loc) => {
    const p = { lat: loc.coords.latitude, lng: loc.coords.longitude };
    setMe(p);
    run(`setMe(${p.lat},${p.lng})`);
    setInfo(`You: ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}\nDistance to Library: ${fmt(distanceM(p, LIBRARY))}`);
  };

  // Request approximate + precise location at run time, then read one fix (Fused provider on Android)
  const myLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return setInfo("Location permission denied. The map still works.");
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    onFix(loc);
    run(`goTo(${loc.coords.latitude},${loc.coords.longitude})`);
  };

  // Live location updates, like requestLocationUpdates()
  const toggleLive = async () => {
    if (live) { sub.current?.remove(); sub.current = null; setLive(false); return; }
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return setInfo("Location permission denied.");
    sub.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 3000, distanceInterval: 2 }, onFix);
    setLive(true);
  };

  // Tapped coordinate -> address (Geocoder) / measurement between two points
  const onMessage = async (e) => {
    const m = JSON.parse(e.nativeEvent.data);
    if (m.type === "ready") {
      setInfo((cur) => (cur.startsWith("CampusFinder - Map Loading") ? `${CAMPUS.title}: ${CAMPUS.snippet}` : cur));
    } else if (m.type === "place") {
      if (measuring) return; // avoid overriding measurement info when tapping markers in measure mode
      const p = PLACES.find((x) => x.id === m.id);
      setInfo(p.name + (me ? `\n${fmt(distanceM(me, p))} from you` : ""));
    } else if (m.type === "measure") {
      if (m.stage === "a") {
        setInfo(`Measure: Point A set (${m.lat.toFixed(5)}, ${m.lng.toFixed(5)})\nTap another point to get route distance.`);
      } else if (m.stage === "loading") {
        setInfo(`Measure: Point B set (${m.bLat.toFixed(5)}, ${m.bLng.toFixed(5)})\nCalculating route...`);
      } else if (m.stage === "b") {
        const extra = [];
        if (m.durationText) extra.push(`ETA: ${m.durationText}`);
        if (m.route === false) extra.push("Route unavailable (straight-line fallback)");
        setInfo(`Route between points:\nA: ${m.aLat.toFixed(5)}, ${m.aLng.toFixed(5)}\nB: ${m.bLat.toFixed(5)}, ${m.bLng.toFixed(5)}\nDistance: ${m.distanceText}${extra.length ? `\n${extra.join(" · ")}` : ""}`);
      }
    } else if (m.type === "tap") {
      let addr = "Address unavailable";
      try {
        const [a] = await Location.reverseGeocodeAsync({ latitude: m.lat, longitude: m.lng });
        if (a) addr = [a.name, a.street, a.city, a.region, a.country].filter(Boolean).join(", ");
      } catch (_) {}
      setInfo(`Tapped ${m.lat.toFixed(5)}, ${m.lng.toFixed(5)}\n${addr}`);
    }
  };

  const changeRadius = (d) => { const r = Math.max(50, Math.min(500, radius + d)); setRadius(r); run(`setRadius(${r})`); };
  const toggleMeasure = () => {
    const next = !measuring;
    setMeasuring(next);
    if (next) {
      run("setMeasure(true)");
      setInfo("Measure mode: tap Point A, then tap Point B to get the route distance.");
    } else {
      run("setMeasure(false);clearMeasure()");
      setInfo(`${CAMPUS.title}: ${CAMPUS.snippet}`);
    }
  };
  const inside = me && distanceM(me, LIBRARY) <= radius;

  return (
    <SafeAreaView style={[st.screen, { paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 }]}>
      <View style={st.bar}>
        <Pressable style={st.btn} onPress={myLocation}><Text style={st.t}>My Location</Text></Pressable>
        <Pressable style={st.btn} onPress={toggleLive}><Text style={st.t}>{live ? "Stop updates" : "Live updates"}</Text></Pressable>
        <Pressable style={st.btn} onPress={() => changeRadius(-50)}><Text style={st.t}>− radius</Text></Pressable>
        <Pressable style={st.btn} onPress={() => changeRadius(50)}><Text style={st.t}>+ radius</Text></Pressable>
        <Pressable style={[st.btn, measuring && st.btnActive]} onPress={toggleMeasure}><Text style={st.t}>{measuring ? "Stop measure" : "Measure"}</Text></Pressable>
      </View>
      <WebView ref={web} style={{ flex: 1 }} originWhitelist={["*"]} source={{ html: mapHtml, baseUrl: "https://campusfinder.example" }}
        userAgent={UA} javaScriptEnabled domStorageEnabled onMessage={onMessage} />
      <ScrollView style={st.panel}>
        <Text style={st.info}>{info}</Text>
        {info.startsWith("CampusFinder - Map Loading") && <ActivityIndicator style={{ alignSelf: "flex-start", marginBottom: 6 }} />}
        <Text style={st.small}>Radius around Library: {radius} m{me ? (inside ? " · you are inside" : " · you are outside") : ""}{measuring ? " · measure mode on" : ""}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {PLACES.map((p) => (
            <Pressable key={p.id} style={st.chip} onPress={() => { run(`goTo(${p.lat},${p.lng},'${p.id}')`); setInfo(p.name + (me ? `\n${fmt(distanceM(me, p))} from you` : "")); }}>
              <Text>{p.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  bar: { flexDirection: "row", flexWrap: "wrap", padding: 6, gap: 6, backgroundColor: "#0f172a" },
  btn: { backgroundColor: "#2563eb", paddingHorizontal: 10, paddingVertical: 8, borderRadius: 6 },
  btnActive: { backgroundColor: "#16a34a" },
  t: { color: "#fff", fontWeight: "600", fontSize: 13 },
  panel: { maxHeight: 150, backgroundColor: "#E3F2FD", padding: 12 },
  info: { fontSize: 16, marginBottom: 4 },
  small: { fontSize: 12, color: "#334155", marginBottom: 8 },
  chip: { borderWidth: 1, borderColor: "#64748b", borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5, marginRight: 6, backgroundColor: "#fff" },
});
