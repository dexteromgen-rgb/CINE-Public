import { useLocalSearchParams } from 'expo-router';

import { TvDetailsScreen } from '@/components/details/TvDetailsScreen';

export default function TvRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TvDetailsScreen id={id ?? ''} />;
}
