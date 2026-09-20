import type { Venue } from '@/types';

export const VENUES: Venue[] = [
  {
    id: 'king-st-thai',
    name: 'King Street Thai',
    category: 'Restaurant',
    address: '182 King Street, Newtown',
    distance: '100 m',
    verified: true,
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
];

export function getVenue(id?: string) {
  return VENUES.find((venue) => venue.id === id) ?? VENUES[0];
}
