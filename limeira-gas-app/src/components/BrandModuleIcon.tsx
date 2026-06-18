import { Image, StyleSheet, View } from "react-native";
import { brandAssets, brandModuleSprite, type BrandModule } from "../brand/brandAssets";

const COLS = 4;
const ROWS = 2;

type Props = {
  module: BrandModule;
  size?: number;
};

export function BrandModuleIcon({ module, size = 24 }: Props) {
  const [col, row] = brandModuleSprite[module];

  return (
    <View style={[styles.cell, { width: size, height: size, borderRadius: size * 0.2 }]}>
      <Image
        source={brandAssets.iconsSprite}
        style={{
          width: size * COLS,
          height: size * ROWS,
          transform: [{ translateX: -col * size }, { translateY: -row * size }],
        }}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
  },
});
