import type { Measurement } from '@/lib/measurements';
import type { Venue } from '@/types';

/**
 * Seed venues, written to Firestore by `npm run seed`. Names are invented,
 * streets are real. Covers doorways either side of 850 mm, ramps either side
 * of 1:14, mixed entrances and unmeasured venues. `confirmations` counts
 * readings from before the seed; the app's readings are added on top.
 */
export const VENUES: Venue[] = [
  {
    // The proposal's scenario: 91 cm and 1:15, confirmed by two others. The
    // second entrance is left for the demo to add.
    id: 'king-st-thai',
    name: 'King Street Thai',
    category: 'Restaurant',
    address: '182 King Street, Newtown',
    coordinate: { latitude: -33.8944, longitude: 151.1806 },
    entrances: [
      {
        id: 'main',
        name: 'Main entrance',
        location: 'King Street frontage',
        doorwayWidthCm: 91,
        rampRatio: '1:15',
        confirmations: 3,
      },
    ],
  },
  {
    id: 'newtown-library',
    name: 'Newtown Library',
    category: 'Community',
    address: '8-10 Brown Street, Newtown',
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
      {
        id: 'side',
        name: 'Side entrance',
        location: 'Beside the car park, level with the footpath',
        doorwayWidthCm: 120,
        confirmations: 2,
      },
    ],
  },
  {
    id: 'camperdown-cafe',
    name: 'Camperdown Corner Cafe',
    category: 'Cafe',
    address: '41 Australia Street, Camperdown',
    coordinate: { latitude: -33.8929, longitude: 151.1772 },
    entrances: [
      {
        id: 'front',
        name: 'Front entrance',
        location: 'Australia Street',
        // Narrower than the 850 mm AS 1428.1 asks for.
        doorwayWidthCm: 78,
        confirmations: 1,
      },
    ],
  },
  {
    id: 'enmore-bakery',
    name: 'Enmore Road Bakery',
    category: 'Cafe',
    address: '74 Enmore Road, Enmore',
    coordinate: { latitude: -33.8975, longitude: 151.1745 },
    // Nothing recorded yet — this is what an unmeasured venue looks like.
    entrances: [],
  },
  {
    id: 'station-st-pharmacy',
    name: 'Station Street Pharmacy',
    category: 'Shop',
    address: '12 Station Street, Newtown',
    coordinate: { latitude: -33.8955, longitude: 151.1815 },
    entrances: [
      {
        id: 'front',
        name: 'Front entrance',
        location: 'Station Street',
        doorwayWidthCm: 88,
        confirmations: 1,
      },
      {
        id: 'rear',
        name: 'Rear lane',
        location: 'Service lane behind the shop',
        doorwayWidthCm: 92,
        rampRatio: '1:12',
        confirmations: 1,
      },
    ],
  },
  {
    id: 'wilson-st-books',
    name: 'Wilson Street Books',
    category: 'Shop',
    address: '3 Wilson Street, Newtown',
    coordinate: { latitude: -33.8935, longitude: 151.183 },
    entrances: [],
  },
  {
    id: 'erskineville-grocer',
    name: 'Erskineville Road Grocer',
    category: 'Shop',
    address: '55 Erskineville Road, Erskineville',
    coordinate: { latitude: -33.9015, longitude: 151.1785 },
    entrances: [
      {
        id: 'main',
        name: 'Main entrance',
        location: 'Erskineville Road',
        doorwayWidthCm: 96,
        // Steeper than AS 1428.1 allows, at a venue listed as accessible.
        rampRatio: '1:9',
        confirmations: 4,
      },
    ],
  },
  {
    // Front door fails, side door passes.
    id: 'city-rd-dumplings',
    name: 'City Road Dumpling House',
    category: 'Restaurant',
    address: '96 City Road, Darlington',
    coordinate: { latitude: -33.8907, longitude: 151.1918 },
    entrances: [
      {
        id: 'front',
        name: 'Front entrance',
        location: 'City Road',
        doorwayWidthCm: 82,
        confirmations: 1,
      },
      {
        id: 'side',
        name: 'Side door',
        location: 'Butlin Avenue, around the corner',
        doorwayWidthCm: 95,
        rampRatio: '1:16',
        confirmations: 2,
      },
    ],
  },
  {
    id: 'darlington-fitness',
    name: 'Darlington Fitness Studio',
    category: 'Fitness',
    address: '21 Golden Grove Street, Darlington',
    coordinate: { latitude: -33.8926, longitude: 151.191 },
    entrances: [
      {
        id: 'main',
        name: 'Main entrance',
        location: 'Golden Grove Street',
        doorwayWidthCm: 90,
        rampRatio: '1:8',
        confirmations: 1,
      },
    ],
  },
  {
    id: 'glebe-picture-house',
    name: 'Glebe Point Picture House',
    category: 'Entertainment',
    address: '140 Glebe Point Road, Glebe',
    coordinate: { latitude: -33.8812, longitude: 151.1878 },
    entrances: [
      {
        id: 'main',
        name: 'Main entrance',
        location: 'Glebe Point Road',
        doorwayWidthCm: 110,
        rampRatio: '1:18',
        confirmations: 3,
      },
    ],
  },
  {
    id: 'missenden-medical',
    name: 'Missenden Road Medical Centre',
    category: 'Health',
    address: '55 Missenden Road, Camperdown',
    coordinate: { latitude: -33.8893, longitude: 151.1806 },
    entrances: [
      {
        id: 'main',
        name: 'Main entrance',
        location: 'Missenden Road',
        doorwayWidthCm: 100,
        // Exactly the limit, which passes: AS 1428.1 allows up to 1:14.
        rampRatio: '1:14',
        confirmations: 1,
      },
    ],
  },
  {
    // Just inside on the doorway, just outside on the ramp.
    id: 'abercrombie-arms',
    name: 'The Abercrombie Arms',
    category: 'Bar',
    address: '250 Abercrombie Street, Darlington',
    coordinate: { latitude: -33.8893, longitude: 151.1958 },
    entrances: [
      {
        id: 'front',
        name: 'Front entrance',
        location: 'Abercrombie Street',
        doorwayWidthCm: 86,
        rampRatio: '1:13',
        confirmations: 1,
      },
      {
        id: 'side',
        name: 'Side door',
        location: 'Laneway off Shepherd Street',
        doorwayWidthCm: 66,
        confirmations: 1,
      },
    ],
  },
  {
    id: 'parramatta-rd-news',
    name: 'Parramatta Road Newsagency',
    category: 'Shop',
    address: '180 Parramatta Road, Camperdown',
    coordinate: { latitude: -33.8846, longitude: 151.1851 },
    entrances: [],
  },
];

const at = (iso: string) => Date.parse(iso);

/** Seed readings. Fixed ids and times, so re-seeding rewrites them unchanged. */
export const READINGS: Omit<Measurement, 'pending' | 'place'>[] = [
  {
    // A second visitor confirms the narrow door.
    id: 'seed-camperdown-front',
    venueKey: 'camperdown-cafe',
    venueName: 'Camperdown Corner Cafe',
    entranceName: 'Front entrance',
    kind: 'doorway',
    doorwayWidthCm: 79,
    createdAt: at('2026-10-12T10:05:00+11:00'),
    coordinate: { latitude: -33.89292, longitude: 151.17722 },
    accuracyM: 6,
  },
  {
    id: 'seed-station-rear',
    venueKey: 'station-st-pharmacy',
    venueName: 'Station Street Pharmacy',
    entranceName: 'Rear lane',
    notes: 'Gate is usually unlocked during opening hours.',
    kind: 'ramp',
    rampRatio: '1:12',
    degrees: 4.8,
    createdAt: at('2026-10-10T16:40:00+11:00'),
    coordinate: { latitude: -33.89556, longitude: 151.18162 },
    accuracyM: 9,
  },
  {
    id: 'seed-glebe-main',
    venueKey: 'glebe-picture-house',
    venueName: 'Glebe Point Picture House',
    entranceName: 'Main entrance',
    kind: 'ramp',
    rampRatio: '1:18',
    degrees: 3.2,
    createdAt: at('2026-10-09T19:15:00+11:00'),
    coordinate: { latitude: -33.88118, longitude: 151.18776 },
    accuracyM: 5,
  },
  {
    id: 'seed-city-rd-front',
    venueKey: 'city-rd-dumplings',
    venueName: 'City Road Dumpling House',
    entranceName: 'Front entrance',
    kind: 'doorway',
    doorwayWidthCm: 81,
    createdAt: at('2026-10-14T12:30:00+11:00'),
    coordinate: { latitude: -33.89072, longitude: 151.19183 },
    accuracyM: 7,
  },
  // Lift reports covering every state of the venue screen's lift section:
  // fits a wheelchair, no lift, disputed, single level and size unknown.
  {
    id: 'seed-library-lift',
    venueKey: 'newtown-library',
    venueName: 'Newtown Library',
    entranceName: 'Lift',
    notes: 'Beside the returns desk. Reaches the upstairs study rooms.',
    kind: 'lift',
    liftStatus: 'available',
    liftSize: 'wheelchair',
    createdAt: at('2026-10-11T11:20:00+11:00'),
    coordinate: { latitude: -33.89681, longitude: 151.17858 },
    accuracyM: 8,
  },
  {
    id: 'seed-books-lift',
    venueKey: 'wilson-st-books',
    venueName: 'Wilson Street Books',
    entranceName: 'Lift',
    notes: 'Second-hand section is up a narrow staircase.',
    kind: 'lift',
    liftStatus: 'none',
    createdAt: at('2026-10-13T15:10:00+11:00'),
    coordinate: { latitude: -33.89352, longitude: 151.18297 },
    accuracyM: 6,
  },
  {
    id: 'seed-thai-lift',
    venueKey: 'king-st-thai',
    venueName: 'King Street Thai',
    entranceName: 'Lift',
    notes: 'One dining room at street level.',
    kind: 'lift',
    liftStatus: 'single-level',
    createdAt: at('2026-10-14T19:05:00+11:00'),
    coordinate: { latitude: -33.89441, longitude: 151.18062 },
    accuracyM: 9,
  },
  {
    id: 'seed-glebe-lift',
    venueKey: 'glebe-picture-house',
    venueName: 'Glebe Point Picture House',
    entranceName: 'Lift',
    notes: 'Lift to the upstairs cinemas; staff were using it, so I did not see inside.',
    kind: 'lift',
    liftStatus: 'available',
    liftSize: 'unsure',
    createdAt: at('2026-10-16T20:30:00+11:00'),
    coordinate: { latitude: -33.88118, longitude: 151.18781 },
    accuracyM: 8,
  },
  {
    id: 'seed-medical-lift-old',
    venueKey: 'missenden-medical',
    venueName: 'Missenden Road Medical Centre',
    entranceName: 'Lift',
    kind: 'lift',
    liftStatus: 'available',
    liftSize: 'wheelchair',
    createdAt: at('2026-10-02T09:30:00+10:00'),
    coordinate: { latitude: -33.88931, longitude: 151.18063 },
    accuracyM: 10,
  },
  {
    id: 'seed-medical-lift',
    venueKey: 'missenden-medical',
    venueName: 'Missenden Road Medical Centre',
    entranceName: 'Lift',
    notes: 'Fits two people standing. My chair would not turn inside.',
    kind: 'lift',
    liftStatus: 'available',
    liftSize: 'small',
    createdAt: at('2026-10-15T14:45:00+11:00'),
    coordinate: { latitude: -33.88928, longitude: 151.18059 },
    accuracyM: 7,
  },
];
