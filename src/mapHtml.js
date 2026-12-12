import { PLACES, LIBRARY, ROUTE, CAMPUS } from "./places";

// Leaflet + OpenStreetMap tiles inside a WebView (works in Expo Go, no API key).
export const mapHtml = `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"/>
<style>html,body,#map{height:100%;margin:0}</style></head><body><div id="map"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<script>
var PLACES=${JSON.stringify(PLACES)}, LIB=${JSON.stringify(LIBRARY)}, ROUTE=${JSON.stringify(ROUTE)}, CAMPUS=${JSON.stringify(CAMPUS)};
var map=L.map('map').setView([CAMPUS.lat,CAMPUS.lng],17);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,
  attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'})
  .on('load',function(){post({type:'ready'});}).addTo(map);
// Campus Location marker with title + snippet (as in the handout)
L.marker([CAMPUS.lat,CAMPUS.lng],{title:CAMPUS.title}).addTo(map)
  .bindPopup('<b>'+CAMPUS.title+'</b><br>'+CAMPUS.snippet).openPopup();
var markers={};
PLACES.forEach(function(p){
  markers[p.id]=L.marker([p.lat,p.lng]).addTo(map).bindPopup('<b>'+p.name+'</b>');
  markers[p.id].on('click',function(){post({type:'place',id:p.id});});
});
// campus route polyline
var byId={};PLACES.forEach(function(p){byId[p.id]=p;});
L.polyline(ROUTE.map(function(id){return [byId[id].lat,byId[id].lng];}),{color:'#dc2626',weight:5}).addTo(map);
// radius circle around the library
var circle=L.circle([LIB.lat,LIB.lng],{radius:100,color:'#2563eb',fillOpacity:0.15}).addTo(map);
var me=null, meLine=null, tapMarker=null;
function post(o){window.ReactNativeWebView.postMessage(JSON.stringify(o));}
map.on('click',function(e){
  if(tapMarker)map.removeLayer(tapMarker);
  tapMarker=L.circleMarker(e.latlng,{radius:7,color:'#7c3aed'}).addTo(map);
  post({type:'tap',lat:e.latlng.lat,lng:e.latlng.lng});
});
function setRadius(r){circle.setRadius(r);}
function setMe(lat,lng){
  if(!me){me=L.circleMarker([lat,lng],{radius:8,color:'#0284c7',fillOpacity:1}).addTo(map);
    meLine=L.polyline([[lat,lng],[LIB.lat,LIB.lng]],{color:'#0284c7',dashArray:'6 6'}).addTo(map);}
  me.setLatLng([lat,lng]);meLine.setLatLngs([[lat,lng],[LIB.lat,LIB.lng]]);
}
function goTo(lat,lng,id){map.setView([lat,lng],18);if(id&&markers[id])markers[id].openPopup();}
true;
</script></body></html>`;
