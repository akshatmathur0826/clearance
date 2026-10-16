import type { Ionicons } from '@expo/vector-icons';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** The icon a venue category is drawn with, on pins and on the detail screen. */
const CATEGORY_ICONS: Record<string, IconName> = {
  Restaurant: 'restaurant',
  Cafe: 'cafe',
  Community: 'library',
  Shop: 'storefront',
  Fitness: 'barbell',
  Entertainment: 'film',
  Health: 'medkit',
  Bar: 'beer',
};

export function categoryIcon(category: string): IconName {
  return CATEGORY_ICONS[category] ?? 'location';
}
