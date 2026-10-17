export type Entrance = {
  id: string;
  name: string;
  location: string;
  doorwayWidthCm?: number;
  rampRatio?: string;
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
  /** Where the venue's pin is dropped. */
  coordinate: Coordinate;
  entrances: Entrance[];
};

/** A place found through OpenStreetMap search. It becomes a `Venue` once measured. */
export type PlaceResult = {
  id: string;
  name: string;
  address: string;
  category?: string;
  coordinate: Coordinate;
};
