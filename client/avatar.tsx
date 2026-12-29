// 32 px circle Mesh Foundry avatar with optional status cue and bottom-left pin badge.
import { memo, useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import type { PluginSvgIcon } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import type { AvatarCue } from "../shared/inbox";
import { webTransition } from "./anim";
import { meshAvatarIcon } from "./mesh-avatar";

export const AVATAR_SIZE = 32;

/** Running and settled rows don't need attention, so their avatar fades; settled also desaturates. The badge stays opaque. */
const DIMMED_OPACITY = 0.3;
const DIMMED_FILTER = "saturate(30%)";

const RUNNING_ICON: PluginSvgIcon = {
  svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#38bdf8" stroke-opacity=".25" stroke-width="2.8"/><path d="M12 3A9 9 0 1 1 3 12" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/></svg>',
};

function UnreadBadge({ cutout, color }: { cutout: string; color: string }) {
  return (
    <View
      style={[
        {
          position: "absolute",
          top: -3,
          right: -3,
          width: 14,
          height: 14,
          borderRadius: 7,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: cutout,
        },
        webTransition,
      ]}
    >
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
    </View>
  );
}

function RunningBadge({ cutout }: { cutout: string }) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: false }),
    );
    animation.start();
    return () => animation.stop();
  }, [spin]);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return (
    <View
      style={[
        {
          position: "absolute",
          top: -3.5,
          right: -3.5,
          width: 15,
          height: 15,
          borderRadius: 7.5,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: cutout,
        },
        webTransition,
      ]}
    >
      <Animated.View style={{ transform: [{ rotate }] }}>
        <Icon icon={RUNNING_ICON} size={11} color="transparent" />
      </Animated.View>
    </View>
  );
}

function PinBadge({ cutout, color, foreground }: { cutout: string; color: string; foreground: string }) {
  const icon: PluginSvgIcon = {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0.5 24 24" fill="none" stroke="${foreground}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`,
  };
  return (
    <View
      style={[
        {
          position: "absolute",
          left: -3,
          bottom: -3,
          width: 14,
          height: 14,
          borderRadius: 7,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: cutout,
        },
        webTransition,
      ]}
    >
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: color,
        }}
      >
        <Icon icon={icon} size={8} color="transparent" />
      </View>
    </View>
  );
}

function NeutralBadge({ cutout, dark, icon }: { cutout: string; dark: boolean; icon: "Check" | "Clock" }) {
  return (
    <View
      style={[
        {
          position: "absolute",
          top: -3.5,
          right: -3.5,
          width: 15,
          height: 15,
          borderRadius: 7.5,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: cutout,
        },
        webTransition,
      ]}
    >
      <View
        style={{
          width: 11,
          height: 11,
          borderRadius: 5.5,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: dark ? "#8b8b96" : "#52525b",
        }}
      >
        <Icon name={icon} size={icon === "Clock" ? 7 : 9} color={dark ? "#111114" : "#ffffff"} />
      </View>
    </View>
  );
}

export interface MeshAvatarProps {
  seed: string;
  cue?: AvatarCue | null;
  /** Opaque row background behind the avatar, used for the badge cut-out. */
  cutout?: string;
  dark?: boolean;
  unreadColor?: string;
  /** Pinned rows carry a separate bottom-left badge that stacks with the status cue. */
  pinned?: boolean;
  pinColor?: string;
  pinForeground?: string;
}

export const MeshAvatar = memo(function MeshAvatar({
  seed,
  cue = null,
  cutout = "#111114",
  dark = true,
  unreadColor = "#3fb68b",
  pinned = false,
  pinColor = "#7aa2f7",
  pinForeground = "#0b0c10",
}: MeshAvatarProps) {
  let badge = null;
  if (cue === "unread") badge = <UnreadBadge cutout={cutout} color={unreadColor} />;
  else if (cue === "running") badge = <RunningBadge cutout={cutout} />;
  else if (cue === "settled") badge = <NeutralBadge cutout={cutout} dark={dark} icon="Check" />;
  else if (cue === "snoozed") badge = <NeutralBadge cutout={cutout} dark={dark} icon="Clock" />;
  const receded = cue === "running" || cue === "settled" || cue === "snoozed";
  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={{ width: AVATAR_SIZE, height: AVATAR_SIZE, position: "relative", flexShrink: 0 }}
    >
      <View
        style={{
          width: AVATAR_SIZE,
          height: AVATAR_SIZE,
          borderRadius: AVATAR_SIZE / 2,
          overflow: "hidden",
          opacity: receded ? DIMMED_OPACITY : 1,
          filter: cue === "settled" ? DIMMED_FILTER : undefined,
        }}
      >
        <Icon icon={meshAvatarIcon(seed)} size={AVATAR_SIZE} color="transparent" />
      </View>
      {badge}
      {pinned ? <PinBadge cutout={cutout} color={pinColor} foreground={pinForeground} /> : null}
    </View>
  );
});
