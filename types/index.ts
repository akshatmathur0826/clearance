export type Entrance = {
  id: string;
  name: string;
  location: string;
  doorwayWidthCm?: number;
  rampRatio?: string;
  stepHeightCm?: number;
  confirmations: number;
};

export type Venue = {
  id: string;
  name: string;
  category: string;
  address: string;
  distance: string;
  verified: boolean;
  entrances: Entrance[];
};
