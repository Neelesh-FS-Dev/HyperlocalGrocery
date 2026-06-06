/**
 * Reusable map wrapper around react-native-maps. Renders markers and an
 * optional polyline, and auto-fits the camera to the provided markers.
 */
import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, StyleProp, ViewStyle, Platform } from 'react-native';
import MapView, {
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
  Region,
} from 'react-native-maps';
import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import { GeoPoint } from '../../types';

export interface MapMarker {
  id: string;
  coordinate: GeoPoint;
  title?: string;
  description?: string;
  color?: string;
  pinType?: 'store' | 'customer' | 'agent';
}

interface MapViewComponentProps {
  markers: MapMarker[];
  initialRegion?: GeoPoint;
  showPolyline?: boolean;
  onMapPress?: (coordinate: GeoPoint) => void;
  draggableMarkerId?: string;
  onMarkerDragEnd?: (coordinate: GeoPoint) => void;
  style?: StyleProp<ViewStyle>;
  scrollEnabled?: boolean;
}

const toRegion = (point: GeoPoint): Region => ({
  latitude: point.lat,
  longitude: point.lng,
  latitudeDelta: config.MAP_LATITUDE_DELTA,
  longitudeDelta: config.MAP_LONGITUDE_DELTA,
});

const pinColor = (marker: MapMarker): string => {
  if (marker.color) return marker.color;
  switch (marker.pinType) {
    case 'store':
      return colors.primary;
    case 'agent':
      return colors.accent;
    case 'customer':
    default:
      return colors.info;
  }
};

export const MapViewComponent: React.FC<MapViewComponentProps> = ({
  markers,
  initialRegion,
  showPolyline = false,
  onMapPress,
  draggableMarkerId,
  onMarkerDragEnd,
  style,
  scrollEnabled = true,
}) => {
  const mapRef = useRef<MapView>(null);

  const region =
    initialRegion ??
    (markers[0] ? markers[0].coordinate : { lat: 19.076, lng: 72.8777 });

  useEffect(() => {
    if (markers.length > 1 && mapRef.current) {
      mapRef.current.fitToCoordinates(
        markers.map(m => ({
          latitude: m.coordinate.lat,
          longitude: m.coordinate.lng,
        })),
        {
          edgePadding: { top: 80, right: 80, bottom: 80, left: 80 },
          animated: true,
        },
      );
    }
  }, [markers]);

  return (
    <View style={[styles.container, style]}>
      <MapView
        ref={mapRef}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        style={StyleSheet.absoluteFill}
        initialRegion={toRegion(region)}
        scrollEnabled={scrollEnabled}
        onPress={
          onMapPress
            ? e =>
                onMapPress({
                  lat: e.nativeEvent.coordinate.latitude,
                  lng: e.nativeEvent.coordinate.longitude,
                })
            : undefined
        }>
        {markers.map(m => (
          <Marker
            key={m.id}
            coordinate={{
              latitude: m.coordinate.lat,
              longitude: m.coordinate.lng,
            }}
            title={m.title}
            description={m.description}
            pinColor={pinColor(m)}
            draggable={m.id === draggableMarkerId}
            onDragEnd={
              m.id === draggableMarkerId && onMarkerDragEnd
                ? e =>
                    onMarkerDragEnd({
                      lat: e.nativeEvent.coordinate.latitude,
                      lng: e.nativeEvent.coordinate.longitude,
                    })
                : undefined
            }
          />
        ))}
        {showPolyline && markers.length >= 2 && (
          <Polyline
            coordinates={markers.map(m => ({
              latitude: m.coordinate.lat,
              longitude: m.coordinate.lng,
            }))}
            strokeColor={colors.primary}
            strokeWidth={4}
          />
        )}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 220,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
});
