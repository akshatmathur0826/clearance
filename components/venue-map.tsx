import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps';

import { DEFAULT_REGION, regionAround } from '@/constants/map';
import { categoryIcon } from '@/constants/venues';
import { useThemeColor } from '@/hooks/use-theme-color';
import type { Coordinate, Venue } from '@/types';

/**
 * Google Maps on Android, Apple Maps on iOS.
 *
 * Google's iOS SDK is a native dependency Expo Go does not bundle, so iOS uses
 * the platform's own map. Both work in Expo Go with no key of ours.
 */
const provider = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

export type VenueMapProps = {
  venues: Venue[];
  /** The venue drawn as the large pin; the map pans to it when it changes. */
  selectedId?: string;
  onSelect: (venue: Venue) => void;
  /** Where the map opens. Defaults to the selected venue, then the user, else Newtown. */
  initialRegion?: Region;
  showsUserLocation?: boolean;
  /** The user's position. The map centres on the first fix unless the view is already in use. */
  userCoordinate?: Coordinate;
  style?: StyleProp<ViewStyle>;
};

export function VenueMap({
  venues,
  selectedId,
  onSelect,
  initialRegion,
  showsUserLocation = false,
  userCoordinate,
  style,
}: VenueMapProps) {
  const map = useRef<MapView>(null);
  const primary = useThemeColor({}, 'primary');
  const muted = useThemeColor({}, 'muted');
  const border = useThemeColor({}, 'border');

  /**
   * A marker drawn from React children only repaints while `tracksViewChanges`
   * is on, and leaving it on re-renders every frame. Turn it on for a moment
   * whenever the selection changes so the pins resize, then turn it back off.
   */
  const [tracksViewChanges, setTracksViewChanges] = useState(true);
  const [trackedId, setTrackedId] = useState(selectedId);
  if (trackedId !== selectedId) {
    setTrackedId(selectedId);
    setTracksViewChanges(true);
  }
  useEffect(() => {
    if (!tracksViewChanges) return;
    const timer = setTimeout(() => setTracksViewChanges(false), 600);
    return () => clearTimeout(timer);
  }, [tracksViewChanges]);

  const selected = venues.find((venue) => venue.id === selectedId);

  // MapView reads this once, so freeze it: later selections are handled by the
  // pan below, which animates instead of jumping.
  const [openingRegion] = useState<Region>(
    () =>
      initialRegion ??
      (selected
        ? regionAround(selected.coordinate)
        : userCoordinate
          ? aroundUser(userCoordinate)
          : DEFAULT_REGION),
  );

  // The first fix usually arrives after the map has drawn, so pan to it once.
  // Not if the user has touched the map or picked a venue by then: that would
  // pull the view away from what they are looking at.
  const centredOnUser = useRef(Boolean(userCoordinate));
  const touched = useRef(false);
  useEffect(() => {
    if (!userCoordinate || centredOnUser.current) return;
    centredOnUser.current = true;
    if (touched.current || selected || initialRegion) return;
    map.current?.animateToRegion(aroundUser(userCoordinate), 350);
  }, [userCoordinate, selected, initialRegion]);

  // Pan to whichever venue is selected, including selections made off the map.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (selected) {
      map.current?.animateToRegion(regionAround(selected.coordinate), 350);
    }
  }, [selected]);

  return (
    <View
      style={[styles.wrap, { borderColor: border }, style]}
      onTouchStart={() => {
        touched.current = true;
      }}>
      <MapView
        ref={map}
        provider={provider}
        style={StyleSheet.absoluteFill}
        initialRegion={openingRegion}
        showsUserLocation={showsUserLocation}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        accessibilityLabel="Map of nearby venues">
        {venues.map((venue) => {
          const isSelected = venue.id === selectedId;
          return (
            <Marker
              key={venue.id}
              coordinate={venue.coordinate}
              title={venue.name}
              description={venue.address}
              tracksViewChanges={tracksViewChanges}
              onPress={() => onSelect(venue)}
              accessibilityLabel={`${venue.name}, ${venue.category}`}>
              <View
                style={[
                  styles.pin,
                  isSelected && styles.pinSelected,
                  { backgroundColor: isSelected ? primary : muted },
                ]}>
                <Ionicons
                  name={categoryIcon(venue.category)}
                  size={isSelected ? 20 : 17}
                  color="white"
                />
              </View>
            </Marker>
          );
        })}
      </MapView>
    </View>
  );
}

/** Centred on the user at the default zoom, so the nearby venues stay in view. */
const aroundUser = (coordinate: Coordinate): Region => ({
  ...coordinate,
  latitudeDelta: DEFAULT_REGION.latitudeDelta,
  longitudeDelta: DEFAULT_REGION.longitudeDelta,
});

const styles = StyleSheet.create({
  wrap: { flex: 1, minHeight: 260, borderWidth: 1, borderRadius: 20, overflow: 'hidden' },
  pin: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  pinSelected: { width: 46, height: 46, borderRadius: 23 },
});
