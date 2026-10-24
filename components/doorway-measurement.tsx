import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ViroAmbientLight,
  ViroARScene,
  ViroARSceneNavigator,
  ViroMaterials,
  ViroPolyline,
  ViroSphere,
  ViroTrackingStateConstants,
  isARSupportedOnDevice,
  requestRequiredPermissions,
  type ViroARHitTestResult,
  type ViroCameraARHitTest,
  type ViroTrackingState,
} from '@reactvision/react-viro';
import { Ionicons } from '@expo/vector-icons';

import { AppButton } from '@/components/ui';
import { ThemedText } from '@/components/themed-text';
import { Space } from '@/constants/theme';
import {
  averagePoint,
  distanceCm,
  dotsBetween,
  filterPointOutliers,
  horizontalDistanceCm,
  isSensibleDoorwayWidth,
  type WorldPoint,
} from '@/lib/doorway-measurement';

/**
 * ARCore on our test phone (Galaxy S25 Ultra) reads about 6.5% short, and Samsung's own
 * Quick Measure app is short by the same amount, so the error comes from ARCore's scale
 * estimate rather than from this screen. On an iPhone, ARKit readings scattered a few
 * centimetres either side of the tape with no steady bias, so they are left as measured.
 */
const AR_SCALE_CORRECTION = Platform.OS === 'android' ? 1.065 : 1;
/** Only the latest samples show where the reticle is now; older ones lag behind a moving aim. */
const SAMPLE_WINDOW_MS = 350;
const TARGET_GRACE_MS = 900;
const OUTLIER_RADIUS_METRES = 0.05;
/** The overlay re-renders at most this often, not on every camera frame. */
const UI_UPDATE_MS = 80;
const DOT_SPACING_METRES = 0.025;
const MAX_DOTS = 80;

ViroMaterials.createMaterials({
  measurePoint: { diffuseColor: '#FFFFFF', lightingModel: 'Constant' },
  measureLive: { diffuseColor: '#FFE14D', lightingModel: 'Constant' },
  measureLine: { diffuseColor: '#FFFFFF', lightingModel: 'Constant' },
});

type SetupState = 'checking' | 'ready' | 'unsupported' | 'permission-denied' | 'dev-build';

type SceneProps = {
  points: WorldPoint[];
  liveTarget: WorldPoint | null;
  onHit: (hit: ViroARHitTestResult | null, camera: WorldPoint) => void;
  onTracking: (ready: boolean) => void;
};

type DoorwaySceneProps = {
  sceneNavigator: { viroAppProps: SceneProps };
};

/** Depth hits land on the surface itself; estimated planes are the last resort. */
const HIT_PRIORITY: Record<ViroARHitTestResult['type'], number> = {
  DepthPoint: 0,
  ExistingPlaneUsingExtent: 1,
  ExistingPlane: 2,
  FeaturePoint: 3,
  EstimatedHorizontalPlane: 4,
};

/** The most trustworthy hit under the reticle, or undefined if there is none. */
function bestHit(results: ViroARHitTestResult[]) {
  const candidates = results.filter((hit) => hit.transform?.position?.length === 3);
  const reliable = candidates.filter(
    (hit) =>
      hit.type !== 'DepthPoint' || hit.depthConfidence === undefined || hit.depthConfidence >= 0.5,
  );

  return [...(reliable.length ? reliable : candidates)].sort((first, second) => {
    const priority = HIT_PRIORITY[first.type] - HIT_PRIORITY[second.type];
    if (priority !== 0) return priority;
    return (second.depthConfidence ?? 0) - (first.depthConfidence ?? 0);
  })[0];
}

function DoorwayARScene(props?: DoorwaySceneProps) {
  const { onHit, onTracking, points, liveTarget } = props!.sceneNavigator.viroAppProps;

  function handleHitTest(event: ViroCameraARHitTest) {
    onHit(bestHit(event.hitTestResults) ?? null, event.cameraOrientation.position as WorldPoint);
  }

  function handleTracking(state: ViroTrackingState) {
    onTracking(state === ViroTrackingStateConstants.TRACKING_NORMAL);
  }

  const measuring = points.length === 1 && liveTarget;

  return (
    <ViroARScene onCameraARHitTest={handleHitTest} onTrackingUpdated={handleTracking}>
      <ViroAmbientLight color="#FFFFFF" intensity={400} />
      {points.map((point, index) => (
        <ViroSphere
          key={`point-${index}`}
          position={point}
          radius={0.008}
          materials={points.length === 2 ? 'measurePoint' : 'measureLive'}
        />
      ))}
      {measuring
        ? dotsBetween(points[0], liveTarget, DOT_SPACING_METRES, MAX_DOTS).map((dot, index) => (
            <ViroSphere
              key={`dot-${index}`}
              position={dot}
              radius={0.003}
              materials="measureLive"
            />
          ))
        : null}
      {points.length === 2 ? (
        <ViroPolyline points={points} thickness={0.005} materials="measureLine" />
      ) : null}
    </ViroARScene>
  );
}

type HitSample = {
  at: number;
  point: WorldPoint;
  type: ViroARHitTestResult['type'];
};

/** A phone sweeping over a floor, shown until AR tracking has started. */
function StartGuide() {
  const [sweep] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sweep, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [sweep]);

  const translateX = sweep.interpolate({ inputRange: [0, 1], outputRange: [-70, 70] });

  return (
    <View style={styles.startGuide}>
      <View style={styles.startPlane} />
      <Animated.View style={[styles.startPhone, { transform: [{ translateX }] }]} />
    </View>
  );
}

const ORBIT_STEPS = 24;
const ORBIT_INPUT = Array.from({ length: ORBIT_STEPS + 1 }, (_, step) => step / ORBIT_STEPS);

/** A dot circling an ellipse, shown while AR is tracking but cannot find a surface. */
function SearchGuide() {
  const [turn] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(turn, {
        toValue: 1,
        duration: 1800,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [turn]);

  const angles = ORBIT_INPUT.map((step) => step * Math.PI * 2);
  const translateX = turn.interpolate({
    inputRange: ORBIT_INPUT,
    outputRange: angles.map((angle) => Math.cos(angle) * 125),
  });
  const translateY = turn.interpolate({
    inputRange: ORBIT_INPUT,
    outputRange: angles.map((angle) => Math.sin(angle) * 52),
  });

  return (
    <View style={styles.searchGuide}>
      <View style={styles.searchEllipse} />
      <View style={styles.searchCentre} />
      <Animated.View style={[styles.searchDot, { transform: [{ translateX }, { translateY }] }]} />
    </View>
  );
}

export default function DoorwayMeasurement() {
  const { venue, venueId, newVenue } = useLocalSearchParams<{
    venue?: string;
    venueId?: string;
    newVenue?: string;
  }>();
  const [setup, setSetup] = useState<SetupState>('checking');
  const [trackingReady, setTrackingReady] = useState(false);
  const [liveTarget, setLiveTarget] = useState<WorldPoint | null>(null);
  const [targetDistanceCm, setTargetDistanceCm] = useState<number | null>(null);
  const [points, setPoints] = useState<WorldPoint[]>([]);
  const [widthCm, setWidthCm] = useState<number | null>(null);
  const samples = useRef<HitSample[]>([]);
  const lastTarget = useRef<WorldPoint | null>(null);
  const lastTargetAt = useRef(0);
  const lastUiUpdate = useRef(0);

  useEffect(() => {
    let active = true;

    async function prepareAR() {
      if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
        setSetup('dev-build');
        return;
      }

      try {
        const support = await isARSupportedOnDevice();
        if (!active) return;
        if (!support.isARSupported) {
          setSetup('unsupported');
          return;
        }

        const permission = await requestRequiredPermissions(['camera']);
        if (!active) return;
        setSetup(permission.camera ? 'ready' : 'permission-denied');
      } catch {
        if (active) setSetup('unsupported');
      }
    }

    void prepareAR();
    return () => {
      active = false;
    };
  }, []);

  const clearTarget = useCallback(() => {
    lastTarget.current = null;
    setLiveTarget(null);
    setTargetDistanceCm(null);
  }, []);

  const handleHit = useCallback(
    (hit: ViroARHitTestResult | null, camera: WorldPoint) => {
      const now = Date.now();
      const recent = samples.current.filter((sample) => now - sample.at <= SAMPLE_WINDOW_MS);

      if (!hit) {
        samples.current = recent;
        if (now - lastTargetAt.current > TARGET_GRACE_MS) clearTarget();
        return;
      }

      const next = [
        ...recent,
        { at: now, point: hit.transform.position as WorldPoint, type: hit.type },
      ];
      samples.current = next;

      // Depth, plane and feature hits can land on slightly different surfaces around a door
      // frame, so only the latest kind is averaged.
      const inliers = filterPointOutliers(
        next.filter((sample) => sample.type === hit.type).map((sample) => sample.point),
        OUTLIER_RADIUS_METRES,
      );
      const target = averagePoint(inliers);
      if (!target) return;

      lastTarget.current = target;
      lastTargetAt.current = now;

      if (now - lastUiUpdate.current >= UI_UPDATE_MS) {
        lastUiUpdate.current = now;
        setLiveTarget(target);
        setTargetDistanceCm(Math.round(distanceCm(camera, target) * AR_SCALE_CORRECTION));
      }
    },
    [clearTarget],
  );

  const handleTracking = useCallback(
    (ready: boolean) => {
      setTrackingReady(ready);
      if (!ready) clearTarget();
    },
    [clearTarget],
  );

  const sceneProps = useMemo<SceneProps>(
    () => ({ points, liveTarget, onHit: handleHit, onTracking: handleTracking }),
    [handleHit, handleTracking, liveTarget, points],
  );

  const targetReady = trackingReady && liveTarget !== null;

  function addPoint() {
    const captured = lastTarget.current;
    if (!targetReady || !captured || Date.now() - lastTargetAt.current > TARGET_GRACE_MS) return;

    if (points.length === 0) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPoints([captured]);
      return;
    }

    const measuredWidth = horizontalDistanceCm(points[0], captured, AR_SCALE_CORRECTION);
    if (!isSensibleDoorwayWidth(measuredWidth)) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert(
        'Check both points',
        `${measuredWidth} cm is outside a normal doorway range. Reset and place both points on the inside edges of the frame.`,
      );
      return;
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setPoints([points[0], captured]);
    setWidthCm(measuredWidth);
  }

  function reset() {
    samples.current = [];
    setPoints([]);
    setWidthCm(null);
  }

  function continueToReview() {
    if (widthCm === null) return;
    router.push({
      pathname: '/review',
      params: { venue, venueId, newVenue, kind: 'Doorway width', value: `${widthCm} cm` },
    });
  }

  if (setup !== 'ready') {
    const message =
      setup === 'dev-build'
        ? 'AR measurement needs the Clearance development build. It cannot run inside Expo Go.'
        : setup === 'permission-denied'
          ? 'Camera permission is required to measure a doorway.'
          : setup === 'unsupported'
            ? 'This device does not support ARKit or ARCore doorway measurement.'
            : 'Checking AR support…';

    return (
      <SafeAreaView style={styles.fallbackSafe}>
        <View style={styles.fallback}>
          {setup === 'checking' ? (
            <ActivityIndicator size="large" color="#FFFFFF" />
          ) : (
            <Ionicons name="camera-outline" size={48} color="#FFFFFF" />
          )}
          <ThemedText accessibilityRole="header" type="title" style={styles.lightText}>
            Doorway measurement
          </ThemedText>
          <ThemedText style={styles.fallbackMessage}>{message}</ThemedText>
          <AppButton label="Go back" variant="secondary" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const measured = widthCm !== null;
  const liveWidthCm =
    points.length === 1 && liveTarget
      ? horizontalDistanceCm(points[0], liveTarget, AR_SCALE_CORRECTION)
      : null;

  const message = !trackingReady
    ? 'Move the camera around a bit to start'
    : !targetReady && !measured
      ? "Couldn't detect distance. Move your camera around a bit, then try again."
      : measured
        ? 'Doorway measured. Tap the tick to continue.'
        : points.length === 0
          ? 'Aim at the inside edge of the left door frame'
          : 'Now aim at the inside edge of the right door frame';

  return (
    <View style={styles.container}>
      <ViroARSceneNavigator
        autofocus
        depthEnabled
        initialScene={{ scene: DoorwayARScene }}
        viroAppProps={sceneProps}
        style={StyleSheet.absoluteFill}
      />

      {/* The hit test runs through the centre of the AR view, so the aiming UI is centred too. */}
      <View pointerEvents="none" style={styles.centre}>
        {!trackingReady ? (
          <StartGuide />
        ) : !targetReady && !measured ? (
          <SearchGuide />
        ) : (
          <>
            {liveWidthCm !== null ? (
              <View style={styles.aboveReticle}>
                <View style={styles.liveLabel}>
                  <ThemedText style={styles.liveLabelText}>{liveWidthCm} cm</ThemedText>
                </View>
              </View>
            ) : null}
            <View style={styles.reticle}>
              <View style={styles.reticleDot} />
            </View>
            {targetDistanceCm !== null && !measured ? (
              <View style={styles.belowReticle}>
                <View style={styles.distancePill}>
                  <ThemedText style={styles.distanceText}>
                    {targetDistanceCm} cm to the target
                  </ThemedText>
                </View>
              </View>
            ) : null}
          </>
        )}
      </View>

      {measured ? (
        <View pointerEvents="box-none" style={styles.resultWrap}>
          <View style={styles.resultLabel}>
            <ThemedText style={styles.resultText}>{widthCm} cm</ThemedText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete measurement"
            onPress={reset}
            hitSlop={4}
            style={styles.trashButton}>
            <Ionicons name="trash" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : null}

      <SafeAreaView pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        <View pointerEvents="box-none" style={styles.top}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={12}
            onPress={() => router.back()}
            style={styles.backButton}>
            <Ionicons name="chevron-back" size={30} color="#FFFFFF" />
          </Pressable>
          <ThemedText style={styles.message}>{message}</ThemedText>
        </View>

        <View pointerEvents="box-none" style={styles.bottom}>
          {targetReady && points.length === 0 ? (
            <View pointerEvents="none" style={styles.tooltip}>
              <ThemedText style={styles.tooltipText}>
                Tap here to add a measurement point.
              </ThemedText>
              <View style={styles.tooltipArrow} />
            </View>
          ) : null}
          <View style={styles.controls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reset measurement"
              disabled={points.length === 0}
              onPress={reset}
              style={[styles.sideButton, points.length === 0 && styles.dimmed]}>
              <Ionicons name="refresh" size={26} color="#FFFFFF" />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                points.length === 0 ? 'Add left edge point' : 'Add right edge point'
              }
              disabled={!targetReady || measured}
              onPress={addPoint}
              style={[styles.addButton, (!targetReady || measured) && styles.dimmed]}>
              <Ionicons name="add" size={44} color="#1F2421" />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Use this measurement"
              disabled={!measured}
              onPress={continueToReview}
              style={[styles.doneButton, measured && styles.doneButtonReady]}>
              {measured ? <Ionicons name="checkmark" size={30} color="#FFFFFF" /> : null}
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const shadow = {
  textShadowColor: '#000000AA',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 4,
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  lightText: { color: '#FFFFFF' },
  centre: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticleDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#FFFFFF' },
  aboveReticle: {
    position: 'absolute',
    bottom: '50%',
    marginBottom: 34,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  belowReticle: {
    position: 'absolute',
    top: '50%',
    marginTop: 44,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  liveLabel: {
    backgroundColor: '#FFE14D',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  liveLabelText: { color: '#1F2421', fontWeight: '700', fontSize: 18 },
  distancePill: {
    backgroundColor: '#3A3A3ACC',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  distanceText: { color: '#FFFFFF', fontSize: 16 },
  resultWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '50%',
    marginBottom: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  resultLabel: {
    backgroundColor: '#ECECEC',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 7,
  },
  resultText: { color: '#111111', fontWeight: '700', fontSize: 22 },
  trashButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  top: { paddingHorizontal: Space.md, paddingTop: Space.sm, gap: Space.lg },
  backButton: { alignSelf: 'flex-start', padding: Space.xs },
  message: {
    color: '#FFFFFF',
    fontSize: 17,
    textAlign: 'center',
    paddingHorizontal: Space.md,
    ...shadow,
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: Space.lg,
    alignItems: 'center',
    gap: Space.md,
  },
  tooltip: { alignItems: 'center' },
  tooltipText: {
    color: '#FFFFFF',
    backgroundColor: '#111111E6',
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 22,
    paddingVertical: 12,
    fontSize: 15,
  },
  tooltipArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#111111E6',
  },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 36 },
  sideButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF33',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonReady: { backgroundColor: '#2E9E84', borderColor: '#2E9E84' },
  dimmed: { opacity: 0.4 },
  startGuide: { width: 260, height: 160, alignItems: 'center', justifyContent: 'flex-end' },
  startPlane: {
    width: 240,
    height: 110,
    backgroundColor: '#FFFFFF55',
    transform: [{ perspective: 400 }, { rotateX: '55deg' }],
  },
  startPhone: {
    position: 'absolute',
    bottom: 22,
    width: 44,
    height: 84,
    borderRadius: 8,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  searchGuide: { width: 260, height: 120, alignItems: 'center', justifyContent: 'center' },
  searchEllipse: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 2,
    borderColor: '#FFFFFFB3',
    // A squashed circle, since a View cannot draw an ellipse directly.
    transform: [{ scaleY: 104 / 250 }],
  },
  searchCentre: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' },
  searchDot: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  fallbackSafe: { flex: 1, backgroundColor: '#101713' },
  fallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.lg,
  },
  fallbackMessage: { color: '#DCE5E1', textAlign: 'center' },
});
