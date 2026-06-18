import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, radius } from "../theme";

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  rounded?: number;
};

/** Fundo branco igual ao das artes — só em superfícies escuras/cinzas. */
export function BrandImageFrame({ children, style, rounded = radius.md }: Props) {
  return (
    <View style={[styles.frame, { borderRadius: rounded }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: colors.brandArtWhite,
    overflow: "hidden",
    alignSelf: "flex-start",
  },
});
