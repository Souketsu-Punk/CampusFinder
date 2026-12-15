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
var measureOn=false, mA=null, mB=null, mLine=null, mMarkA=null, mMarkB=null;
function post(o){window.ReactNativeWebView.postMessage(JSON.stringify(o));}
function distM(a,b){
  var R=6371000, r=function(d){return d*Math.PI/180;};
  var dLat=r(b.lat-a.lat), dLng=r(b.lng-a.lng);
  var h=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dLng/2)*Math.sin(dLng/2);
  return 2*R*Math.asin(Math.sqrt(h));
}
function fmtM(m){return m>=1000?(m/1000).toFixed(2)+' km':Math.round(m)+' m';}
function fmtDur(s){
  if(s==null || isNaN(s)) return '';
  var m=Math.round(s/60);
  if(m < 60) return m+' min';
  var h=Math.floor(m/60); m=m%60;
  return h+' h '+m+' min';
}
function clearMeasure(){
  mA=null; mB=null;
  if(mLine){map.removeLayer(mLine); mLine=null;}
  if(mMarkA){map.removeLayer(mMarkA); mMarkA=null;}
  if(mMarkB){map.removeLayer(mMarkB); mMarkB=null;}
}
function setMeasure(on){
  measureOn=!!on;
  if(!measureOn) return;
  // keep existing points until cleared by a fresh first tap
}
function drawRoute(a,b,coords,distanceText,durationText,note){
  if(mLine) map.removeLayer(mLine);
  var latlngs = coords && coords.length ? coords : [[a.lat,a.lng],[b.lat,b.lng]];
  mLine=L.polyline(latlngs,{color:'#16a34a',weight:5,opacity:0.9}).addTo(map);
  var label='<b>Route</b><br>'+distanceText;
  if(durationText) label += '<br>'+durationText;
  if(note) label += '<br><small>'+note+'</small>';
  mLine.bindPopup(label).openPopup();
  try { map.fitBounds(mLine.getBounds(), {padding:[30,30]}); } catch(e) {}
}
function fetchRoute(a,b){
  var url='https://router.project-osrm.org/route/v1/driving/'+a.lng+','+a.lat+';'+b.lng+','+b.lat+'?overview=full&geometries=geojson';
  return fetch(url).then(function(r){return r.json();}).then(function(j){
    if(j && j.routes && j.routes[0]){
      var route=j.routes[0];
      var coords=route.geometry.coordinates.map(function(c){return [c[1],c[0]];});
      return {coords:coords, distanceM:route.distance, durationS:route.duration, note:''};
    }
    throw new Error('no route');
  });
}
map.on('click',function(e){
  if(measureOn){
    var ll={lat:e.latlng.lat,lng:e.latlng.lng};
    if(!mA || (mA && mB)){
      clearMeasure();
      mA=ll;
      mMarkA=L.circleMarker([ll.lat,ll.lng],{radius:7,color:'#16a34a',fillOpacity:0.9}).addTo(map).bindPopup('Point A').openPopup();
      post({type:'measure',stage:'a',lat:ll.lat,lng:ll.lng});
    } else {
      mB=ll;
      mMarkB=L.circleMarker([ll.lat,ll.lng],{radius:7,color:'#ea580c',fillOpacity:0.9}).addTo(map).bindPopup('Point B').openPopup();
      var a=mA, b=mB;
      post({type:'measure',stage:'loading',lat:ll.lat,lng:ll.lng,aLat:a.lat,aLng:a.lng,bLat:b.lat,bLng:b.lng});
      fetchRoute(a,b).then(function(res){
        if(mA!==a || mB!==b) return; // stale result
        var d=res.distanceM;
        var dt=fmtM(d);
        var dur=fmtDur(res.durationS);
        drawRoute(a,b,res.coords,dt,dur,res.note);
        post({type:'measure',stage:'b',lat:b.lat,lng:b.lng,aLat:a.lat,aLng:a.lng,bLat:b.lat,bLng:b.lng,distanceM:d,distanceText:dt,durationS:res.durationS,durationText:dur,route:true});
      }).catch(function(){
        if(mA!==a || mB!==b) return; // stale result
        var d=distM(a,b);
        var dt=fmtM(d);
        drawRoute(a,b,[[a.lat,a.lng],[b.lat,b.lng]],dt,'','Route unavailable, showing straight line.');
        post({type:'measure',stage:'b',lat:b.lat,lng:b.lng,aLat:a.lat,aLng:a.lng,bLat:b.lat,bLng:b.lng,distanceM:d,distanceText:dt,route:false});
      });
    }
    return;
  }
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
