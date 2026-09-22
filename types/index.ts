export type Entrance = {
  id: string;
  name: string;
  location: string;
  doorwayWidthCm?: number;
  rampRatio?: string;
  stepHeightCm?: number;
  confirmations: number;
};

/** A point on the map, in the shape react-native-maps expects. */
export type Coordinate = {
  latitude: number;
  longitude: number;
};

export type Venue = {
  id: string;
  name: string;
  category: string;
  address: string;
  distance: string;
  verified: boolean;
  /** Where the venue's pin is dropped. */
  coordinate: Coordinate;
  entrances: Entrance[];
};

/**
 * A place returned by Google Places search, which we do not have data for yet.
 *
 * Deliberately separate from `Venue`: a venue is something someone measured,
 * a place is only a name on a map until someone does.
 */
export type PlaceResult = {
  id: string;
  name: string;
  address: string;
  category?: string;
  coordinate: Coordinate;
  /** Google's own yes/no flags. Coarse on purpose — see the note in lib/places.ts. */
  wheelchair?: {
    entrance?: boolean;
    restroom?: boolean;
    parking?: boolean;
    seating?: boolean;
  };
};
