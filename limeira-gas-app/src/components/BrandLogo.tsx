import { Image, StyleSheet, View, type ImageStyle, type StyleProp } from "react-native";
import { brandAssets } from "../brand/brandAssets";
import { colors, radius, spacing } from "../theme";
import { BrandImageFrame } from "./BrandImageFrame";

type Props = {
  variant?: "horizontal" | "icon";
  width?: number;
  height?: number;
  style?: StyleProp<ImageStyle>;
  /** badge = faixa branca na sidebar verde; plain = sem caixa extra (card já branco) */
  frame?: "badge" | "plain" | "none";
};

export function BrandLogo({
  variant = "horizontal",
  width,
  height,
  style,
  frame = "plain",
}: Props) {
  const source = variant === "icon" ? brandAssets.icon : brandAssets.logoHorizontal;
  const defaultWidth = variant === "icon" ? 40 : 200;
  const defaultHeight = variant === "icon" ? 40 : 52;
  const w = width ?? defaultWidth;
  const h = height ?? defaultHeight;

  const image = (
    <Image
      source={source}
      style={[{ width: w, height: h }, style]}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel={variant === "icon" ? "Limeira Gás e Água" : "Logo Limeira Gás e Água"}
    />
  );

  if (frame === "none" || frame === "plain") {
    return <View style={styles.wrap}>{image}</View>;
  }

  return (
    <BrandImageFrame rounded={radius.lg} style={[styles.wrap, styles.badge]}>
      {image}
    </BrandImageFrame>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    alignSelf: "stretch",
    marginBottom: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
});
