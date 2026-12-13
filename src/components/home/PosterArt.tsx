import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { getApiBase, getAuthHeaders } from '@/api/starnet';

type Props = {
  id: string;
  title: string;
  palette: [string, string];
  motif: 0 | 1 | 2 | 3;
  landscape?: boolean;
  imageUrl?: string;
  fallbackImageUrl?: string;
};

const fill = { position: 'absolute' as const, top: 0, left: 0, right: 0, bottom: 0 };

/**
 * Poster, backdrop and episode artwork. The monochrome motif is painted
 * immediately underneath, then the real image fades over it straight from
 * its remote URL — no local copy is ever made. The platform image pipeline
 * (native image cache / browser HTTP cache) is the only caching layer. A
 * failed URL degrades to the fallback URL and finally to the motif — never
 * to another title's artwork.
 */
export function PosterArt({
  id,
  title,
  palette,
  motif,
  landscape = false,
  imageUrl,
  fallbackImageUrl,
}: Props) {
  const uriKey = `${imageUrl ?? ''}|${fallbackImageUrl ?? ''}|${landscape ? 'l' : 'p'}`;
  const [stageState, setStageState] = useState<{
    key: string;
    stage: 'primary' | 'fallback' | 'motif';
  } | null>(null);
  const stage = stageState?.key === uriKey ? stageState.stage : 'primary';

  const primaryUri = imageUrl || fallbackImageUrl;
  const alternateUri =
    fallbackImageUrl && fallbackImageUrl !== imageUrl ? fallbackImageUrl : undefined;
  const activeRemote =
    stage === 'primary' ? primaryUri : stage === 'fallback' ? alternateUri : undefined;

  const [failedFor, setFailedFor] = useState<string | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  const loaded = Boolean(activeRemote) && loadedFor === activeRemote;

  const handleError = () => {
    if (failedFor === activeRemote) return;
    setFailedFor(activeRemote ?? null);
    setStageState((prev) => {
      const current = prev?.key === uriKey ? prev.stage : 'primary';
      if (current === 'primary' && alternateUri) return { key: uriKey, stage: 'fallback' };
      return { key: uriKey, stage: 'motif' };
    });
  };

  return (
    <View style={styles.container}>
      <Motif id={id} title={title} palette={palette} motif={motif} landscape={landscape} />
      {activeRemote ? (
        <Image
          key={activeRemote}
          source={
            activeRemote.startsWith(getApiBase())
              ? { uri: activeRemote, headers: getAuthHeaders() }
              : { uri: activeRemote }
          }
          style={[fill, loaded ? styles.visible : styles.hidden]}
          resizeMode="cover"
          fadeDuration={160}
          onLoad={() => {
            if (activeRemote) setLoadedFor(activeRemote);
          }}
          onError={handleError}
        />
      ) : null}
    </View>
  );
}

function Motif({
  id,
  title,
  palette,
  motif,
  landscape,
}: Omit<Props, 'imageUrl' | 'fallbackImageUrl'>) {
  const width = landscape ? 400 : 200;
  const height = landscape ? 225 : 300;
  const gradientId = `g-${id}-${landscape ? 'l' : 'p'}`;
  const initial = title.replace(/^The /, '').trim().charAt(0);

  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={palette[0]} />
          <Stop offset="1" stopColor={palette[1]} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width={width} height={height} fill={`url(#${gradientId})`} />
      {motif === 0 && (
        <>
          <Circle cx={width * 0.78} cy={height * 0.24} r={height * 0.34} fill="#FFFFFF" opacity="0.16" />
          <Circle cx={width * 0.78} cy={height * 0.24} r={height * 0.2} fill="#FFFFFF" opacity="0.14" />
        </>
      )}
      {motif === 1 && (
        <Path
          d={`M0 ${height} L${width * 0.55} ${height * 0.3} L${width} ${height} Z`}
          fill="#000000"
          opacity="0.22"
        />
      )}
      {motif === 2 && (
        <>
          <Rect x={width * 0.12} y="0" width={width * 0.1} height={height} fill="#FFFFFF" opacity="0.13" />
          <Rect x={width * 0.3} y="0" width={width * 0.05} height={height} fill="#FFFFFF" opacity="0.1" />
          <Rect x={width * 0.72} y="0" width={width * 0.16} height={height} fill="#000000" opacity="0.14" />
        </>
      )}
      {motif === 3 && (
        <>
          <Circle cx={width * 0.5} cy={height * 0.42} r={height * 0.17} fill="#FFFFFF" opacity="0.85" />
          <Rect x="0" y={height * 0.62} width={width} height={height * 0.38} fill="#000000" opacity="0.28" />
        </>
      )}
      <SvgText
        x={width * 0.09}
        y={height * 0.92}
        fontSize={landscape ? 44 : 54}
        fontWeight="700"
        fill="#FFFFFF"
        opacity="0.92">
        {initial}
      </SvgText>
    </Svg>
  );
}

const styles = StyleSheet.create({
  container: {
    ...fill,
    overflow: 'hidden',
  },
  visible: {
    opacity: 1,
  },
  hidden: {
    opacity: 0,
  },
});
