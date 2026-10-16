import type { Venue } from '@/types';

export const VENUES: Venue[] = [
  {
    id: 'king-st-thai',
    name: 'King Street Thai',
    category: 'Restaurant',
    address: '182 King Street, Newtown',
    distance: '100 m',
    verified: true,
    // Approximate street-level coordinates; replace once venues come from a backend.
    coordinate: { latitude: -33.8944, longitude: 151.1806 },
    entrances: [
      {
        id: 'main',
        name: 'Main entrance',
        location: 'King Street frontage',
        doorwayWidthCm: 91,
        stepHeightCm: 2,
        confirmations: 3,
      },
      {
        id: 'rear',
        name: 'Rear entrance',
        location: 'Service lane',
        doorwayWidthCm: 100,
        rampRatio: '1:15',
        confirmations: 2,
      },
    ],
  },
  {
    id: 'newtown-library',
    name: 'Newtown Library',
    category: 'Community',
    address: '8-10 Brown Street, Newtown',
    distance: '350 m',
    verified: true,
    coordinate: { latitude: -33.8968, longitude: 151.1786 },
    entrances: [
      {
        id: 'main',
        name: 'Main entrance',
        location: 'Brown Street',
        doorwayWidthCm: 104,
        rampRatio: '1:20',
        confirmations: 5,
      },
    ],
  },
  {
    id: 'camperdown-cafe',
    name: 'Camperdown Corner Cafe',
    category: 'Cafe',
    address: '41 Australia Street, Camperdown',
    distance: '800 m',
    verified: false,
    coordinate: { latitude: -33.8929, longitude: 151.1772 },
    entrances: [
      {
        id: 'front',
        name: 'Front entrance',
        location: 'Australia Street',
        stepHeightCm: 8,
        confirmations: 1,
      },
    ],
  },
  {
    id: 'enmore-bakery',
    name: 'Enmore Road Bakery',
    category: 'Cafe',
    address: '74 Enmore Road, Enmore',
    distance: '450 m',
    verified: false,
    coordinate: { latitude: -33.8975, longitude: 151.1745 },
    // Nothing recorded yet — this is what an unmeasured venue looks like.
    entrances: [],
  },
  {
    id: 'station-st-pharmacy',
    name: 'Station Street Pharmacy',
    category: 'Shop',
    address: '12 Station Street, Newtown',
    distance: '220 m',
    verified: false,
    coordinate: { latitude: -33.8955, longitude: 151.1815 },
    entrances: [
      {
        id: 'front',
        name: 'Front entrance',
        location: 'Station Street',
        stepHeightCm: 14,
        confirmations: 1,
      },
    ],
  },
  {
    id: 'wilson-st-books',
    name: 'Wilson Street Books',
    category: 'Shop',
    address: '3 Wilson Street, Newtown',
    distance: '600 m',
    verified: false,
    coordinate: { latitude: -33.8935, longitude: 151.183 },
    entrances: [],
  },
  {
    id: 'erskineville-grocer',
    name: 'Erskineville Road Grocer',
    category: 'Shop',
    address: '55 Erskineville Road, Erskineville',
    distance: '900 m',
    verified: true,
    coordinate: { latitude: -33.9015, longitude: 151.1785 },
    entrances: [
      {
        id: 'main',
        name: 'Main entrance',
        location: 'Erskineville Road',
        doorwayWidthCm: 96,
        // Steeper than AS 1428.1 allows, at a venue listed as accessible —
        // the case the app exists for, and the one the warning has to catch.
        rampRatio: '1:9',
        confirmations: 4,
      },
    ],
  },
];

export function getVenue(id?: string) {
  return VENUES.find((venue) => venue.id === id) ?? VENUES[0];
}
