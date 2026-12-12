import { useLocalSearchParams } from 'expo-router';

import {
  CollectionNotFound,
  CollectionScreen,
} from '@/components/collections/CollectionScreen';
import { getCollectionSpec } from '@/data/collections';

export default function CollectionRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const spec = getCollectionSpec(key);
  if (!spec) return <CollectionNotFound />;
  return <CollectionScreen key={spec.key} spec={spec} />;
}
