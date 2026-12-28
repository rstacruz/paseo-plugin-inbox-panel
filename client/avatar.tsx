// 32 px circle Mesh Foundry avatar: a cached inline SVG icon rendered through Paseo's Icon.
import { memo } from "react";
import { View } from "react-native";
import { Icon } from "@getpaseo/plugin/client/ui";
import { meshAvatarIcon } from "./mesh-avatar";

export const AVATAR_SIZE = 32;

export const MeshAvatar = memo(function MeshAvatar({ seed }: { seed: string }) {
  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={{ width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2, overflow: "hidden", flexShrink: 0 }}
    >
      <Icon icon={meshAvatarIcon(seed)} size={AVATAR_SIZE} color="transparent" />
    </View>
  );
});
