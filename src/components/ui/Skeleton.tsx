/**
 * Animated skeleton placeholder using a looping opacity pulse. Compose several
 * `Skeleton` blocks to build loading states.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, ViewStyle, DimensionValue } from 'react-native';
import { colors } from '../../constants/colors';

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 16,
  borderRadius = 8,
  style,
}) => {
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.5,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        { width, height, borderRadius, backgroundColor: colors.skeleton, opacity },
        style,
      ]}
    />
  );
};

/** A few stacked skeleton rows for list loading states. */
export const SkeletonList: React.FC<{ count?: number; itemHeight?: number }> = ({
  count = 5,
  itemHeight = 80,
}) => (
  <>
    {Array.from({ length: count }).map((_, i) => (
      <Skeleton
        key={i}
        height={itemHeight}
        borderRadius={14}
        style={{ marginHorizontal: 16, marginVertical: 6 }}
      />
    ))}
  </>
);
