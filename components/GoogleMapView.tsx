import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

interface GoogleMapViewProps {
  stops?: any[];
  students?: any[];
  routeCoordinates?: [number, number][];
  userLocation?: { latitude: number; longitude: number } | null;
  onMarkerPress?: (index: number) => void;
}

export interface GoogleMapViewRef {
  centerMap: (lat: number, lng: number) => void;
}

const GoogleMapView = forwardRef<GoogleMapViewRef, GoogleMapViewProps>(({
  stops = [],
  students = [],
  routeCoordinates = [],
  userLocation = null,
  onMarkerPress
}, ref) => {
  const webViewRef = useRef<WebView>(null);

  useImperativeHandle(ref, () => ({
    centerMap: (lat: number, lng: number) => {
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript(`window.centerMap(${lat}, ${lng});`);
      }
    }
  }));

  // Send user location updates to the webview
  useEffect(() => {
    if (userLocation && webViewRef.current) {
      const script = `if(window.updateUserLocation) window.updateUserLocation(${userLocation.latitude}, ${userLocation.longitude});`;
      webViewRef.current.injectJavaScript(script);
    }
  }, [userLocation]);

  // Dynamically update stops, students, and route coordinates without reloading the WebView
  useEffect(() => {
    if (webViewRef.current) {
      const script = `if(window.updateRouteData) window.updateRouteData(${JSON.stringify(stops)}, ${JSON.stringify(students)}, ${JSON.stringify(routeCoordinates)});`;
      webViewRef.current.injectJavaScript(script);
    }
  }, [stops, students, routeCoordinates]);

  const handleLoadEnd = React.useCallback(() => {
    const script = `if(window.updateRouteData) window.updateRouteData(${JSON.stringify(stops)}, ${JSON.stringify(students)}, ${JSON.stringify(routeCoordinates)});`;
    webViewRef.current?.injectJavaScript(script);
  }, [stops, students, routeCoordinates]);

  const leafletHtml = useMemo(() => `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          body, html, #map { margin: 0; padding: 0; height: 100%; width: 100%; background: #f8fafc; }
          .student-marker { border: 2px solid white; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 10px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); }
          .driver-marker { background: #10b981; border: 3px solid white; border-radius: 50%; width: 32px; height: 32px; box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.2); position: relative; }
          .driver-marker::after { content: ''; position: absolute; top: -4px; left: -4px; right: -4px; bottom: -4px; border: 2px solid #10b981; border-radius: 50%; animation: pulse 2s infinite; }
          @keyframes pulse { 0% { transform: scale(1); opacity: 1; } 100% { transform: scale(1.5); opacity: 0; } }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([20.5937, 78.9629], 13);
          
          L.tileLayer('http://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
            maxZoom: 20,
            subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
          }).addTo(map);

          let studentMarkers = [];
          let stopMarkers = [];
          let driverMarker = null;
          let routeLine = null;
          let lastRouteCoordsStr = '';

          window.updateRouteData = (stops, students, routeCoords) => {
            // 1. Clear existing student markers
            studentMarkers.forEach(m => map.removeLayer(m));
            studentMarkers = [];

            // 2. Clear existing stop markers
            stopMarkers.forEach(m => map.removeLayer(m));
            stopMarkers = [];

            // 3. Draw route line if changed
            const routeCoordsStr = JSON.stringify(routeCoords);
            const routeChanged = routeCoordsStr !== lastRouteCoordsStr;
            lastRouteCoordsStr = routeCoordsStr;

            if (routeChanged) {
              if (routeLine) {
                map.removeLayer(routeLine);
                routeLine = null;
              }
              if (routeCoords && routeCoords.length > 0) {
                routeLine = L.polyline(routeCoords, { color: '#6366f1', weight: 6, opacity: 0.6, lineJoin: 'round' }).addTo(map);
                map.fitBounds(routeLine.getBounds(), { padding: [50, 50] });
              }
            }

            // 4. Draw Student Markers with color-coding
            if (students) {
              students.forEach((student, index) => {
                if (student.lat && student.lng) {
                  let color = '#6366f1'; // Default: Indigo
                  if (student.attendance === 'present') {
                    color = '#10b981'; // Green
                  } else if (student.attendance === 'absent') {
                    color = '#f43f5e'; // Red
                  }

                  const icon = L.divIcon({
                    className: '',
                    html: '<div class="student-marker" style="background: ' + color + ';">' + (student.name ? student.name[0] : 'S') + '</div>',
                    iconSize: [24, 24],
                    iconAnchor: [12, 12]
                  });
                  const marker = L.marker([student.lat, student.lng], { icon }).addTo(map);
                  marker.on('click', () => {
                    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MARKER_PRESS', index }));
                  });
                  studentMarkers.push(marker);
                }
              });
            }

            // 5. Draw Stop Markers
            if (stops) {
              stops.forEach(stop => {
                if (stop.latitude && stop.longitude) {
                  const marker = L.circleMarker([stop.latitude, stop.longitude], {
                    radius: 8,
                    fillColor: '#ffffff',
                    color: '#6366f1',
                    weight: 3,
                    opacity: 1,
                    fillOpacity: 1
                  }).addTo(map).bindPopup(stop.stopName);
                  stopMarkers.push(marker);
                }
              });
            }
          };

          window.updateUserLocation = (lat, lng) => {
            const pos = [lat, lng];
            if (!driverMarker) {
              const icon = L.divIcon({
                className: '',
                html: '<div class="driver-marker"></div>',
                iconSize: [32, 32],
                iconAnchor: [16, 16]
              });
              driverMarker = L.marker(pos, { icon }).addTo(map);
            } else {
              driverMarker.setLatLng(pos);
            }
          };

          window.centerMap = (lat, lng) => {
            map.flyTo([lat, lng], 16);
          };
        </script>
      </body>
    </html>
  `, []);

  const webViewSource = useMemo(() => ({ html: leafletHtml }), [leafletHtml]);

  const onMessage = React.useCallback((event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MARKER_PRESS' && onMarkerPress) {
        onMarkerPress(data.index);
      }
    } catch (e) { }
  }, [onMarkerPress]);

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={webViewSource}
        style={styles.webview}
        onMessage={onMessage}
        onLoadEnd={handleLoadEnd}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#4f46e5" />
          </View>
        )}
      />
    </View>
  );
});

export default GoogleMapView;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  webview: {
    flex: 1,
  },
  loading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  }
});
