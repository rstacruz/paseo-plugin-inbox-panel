import { useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, Platform, Pressable, Text, TextInput, View } from "react-native";
import type { PluginTheme } from "@getpaseo/plugin";
import type { PluginSurfaceProps, SettingsState } from "@getpaseo/plugin/client";
import { useSettings } from "@getpaseo/plugin/client";
import { Icon, Modal, ScrollView, SettingsAction, SettingsCard, SettingsRow, SettingsSection, useToast } from "@getpaseo/plugin/client/ui";
import { DEFAULT_SNOOZE_PRESETS, prefsSchema, prefsSettings, type SnoozePresetRule } from "../shared/contract";
import { resolveSnoozePresets } from "../shared/inbox";

type ReadyPrefs = Extract<SettingsState<typeof prefsSchema>, { status: "ready" }>;
type AtRule = Extract<SnoozePresetRule, { kind: "at" }>;
type PresetDay = AtRule["day"];
type TimeUnit = "minutes" | "hours" | "days";
type RuleDraft =
  | { kind: "after"; amount: string; unit: TimeUnit }
  | { kind: "at"; day: PresetDay; time: string };
type DropdownOption<T extends string> = { label: string; value: T };

const MAX_PRESETS = 8;
const MAX_MINUTES = 60 * 24 * 30;
const UNIT_MINUTES: Record<TimeUnit, number> = { minutes: 1, hours: 60, days: 1440 };
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const KIND_OPTIONS: readonly DropdownOption<SnoozePresetRule["kind"]>[] = [
  { label: "After", value: "after" },
  { label: "At", value: "at" },
];
const UNIT_OPTIONS: readonly DropdownOption<TimeUnit>[] = [
  { label: "minutes", value: "minutes" },
  { label: "hours", value: "hours" },
  { label: "days", value: "days" },
];
const DAY_OPTIONS: readonly DropdownOption<PresetDay>[] = [
  { label: "Today", value: "today" },
  { label: "Tomorrow", value: "tomorrow" },
  { label: "In 2 days", value: "in-2-days" },
  { label: "In 3 days", value: "in-3-days" },
  { label: "Monday", value: "monday" },
  { label: "Tuesday", value: "tuesday" },
  { label: "Wednesday", value: "wednesday" },
  { label: "Thursday", value: "thursday" },
  { label: "Friday", value: "friday" },
  { label: "Saturday", value: "saturday" },
  { label: "Sunday", value: "sunday" },
];

function friendlyUnit(minutes: number): TimeUnit {
  if (minutes % 1440 === 0) return "days";
  if (minutes % 60 === 0) return "hours";
  return "minutes";
}

function formatAmount(amount: number) {
  if (Number.isInteger(amount)) return String(amount);
  return String(Number(amount.toFixed(4)));
}

function ruleToDraft(rule: SnoozePresetRule): RuleDraft {
  if (rule.kind === "after") {
    const unit = friendlyUnit(rule.minutes);
    return { kind: "after", amount: formatAmount(rule.minutes / UNIT_MINUTES[unit]), unit };
  }
  return { kind: "at", day: rule.day, time: rule.time };
}

function draftToRule(draft: RuleDraft): SnoozePresetRule | null {
  if (draft.kind === "after") {
    const amount = Number(draft.amount);
    if (!Number.isFinite(amount) || amount <= 0) return null;
    const minutes = Math.round(amount * UNIT_MINUTES[draft.unit]);
    if (minutes < 1 || minutes > MAX_MINUTES) return null;
    return { kind: "after", minutes };
  }
  const time = normalizeTime(draft.time);
  if (!time) return null;
  return { kind: "at", day: draft.day, time };
}

function sameRule(a: SnoozePresetRule, b: SnoozePresetRule) {
  if (a.kind !== b.kind) return false;
  if (a.kind === "after" && b.kind === "after") return a.minutes === b.minutes;
  if (a.kind === "at" && b.kind === "at") return a.day === b.day && a.time === b.time;
  return false;
}

function convertUnit(amount: string, from: TimeUnit, to: TimeUnit) {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) return amount;
  return formatAmount((value * UNIT_MINUTES[from]) / UNIT_MINUTES[to]);
}

function normalizeTime(text: string) {
  const match = /^(\d{1,2}):?(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const normalized = `${match[1]!.padStart(2, "0")}:${match[2]}`;
  return TIME_PATTERN.test(normalized) ? normalized : null;
}

function previewFor(rule: SnoozePresetRule, now: number) {
  const [preset] = resolveSnoozePresets(now, [rule]);
  if (preset) return { text: `${preset.label} · ${preset.when}`, warning: false };
  if (rule.kind === "at" && rule.day === "today") return { text: `Hidden today; next tomorrow ${rule.time}`, warning: true };
  return { text: "Hidden", warning: true };
}

function dragTargetIndex(heights: readonly number[], from: number, dy: number) {
  const centers: number[] = [];
  let total = 0;
  for (const height of heights) {
    centers.push(total + height / 2);
    total += height;
  }
  const origin = centers[from] ?? 0;
  const desired = Math.max(centers[0] ?? origin, Math.min(centers[centers.length - 1] ?? origin, origin + dy));
  let target = from;
  for (let i = 0; i < centers.length; i++) {
    if (Math.abs(centers[i]! - desired) < Math.abs(centers[target]! - desired)) target = i;
  }
  return { target, offset: desired - origin };
}

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function Dropdown<T extends string>({
  label,
  title,
  value,
  options,
  onChange,
  theme,
  compact,
}: {
  label: string;
  title: string;
  value: T;
  options: readonly DropdownOption<T>[];
  onChange: (value: T) => void;
  theme: PluginTheme;
  compact: boolean;
}) {
  const [open, setOpen] = useState(false);
  const c = theme.colors;
  const selected = options.find((option) => option.value === value);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? value}`}
        accessibilityState={{ expanded: open }}
        hitSlop={{ top: 7, bottom: 7 }}
        onPress={() => setOpen(true)}
        style={{
          height: compact ? 30 : 32,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: compact ? 4 : 6,
          paddingHorizontal: compact ? 9 : 11,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface1,
        }}
      >
        <Text numberOfLines={1} style={{ color: c.foreground, fontSize: compact ? 12 : 13, flexShrink: 1 }}>
          {selected?.label ?? value}
        </Text>
        <Icon name="ChevronDown" size={compact ? 11 : 14} color={c.foregroundMuted} />
      </Pressable>
      <Modal title={title} open={open} onOpenChange={setOpen}>
        <Modal.Content contentContainerStyle={{ paddingHorizontal: 8, paddingTop: 6, paddingBottom: 12, gap: 4 }}>
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="menuitem"
                accessibilityLabel={option.label}
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                style={{
                  minHeight: 42,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  borderRadius: 10,
                  backgroundColor: isSelected ? c.surface2 : "transparent",
                }}
              >
                <Text numberOfLines={1} style={{ color: c.foreground, fontSize: 14, fontWeight: isSelected ? "600" : "400" }}>
                  {option.label}
                </Text>
                {isSelected ? <Icon name="Check" size={16} color={c.accent} /> : null}
              </Pressable>
            );
          })}
        </Modal.Content>
      </Modal>
    </>
  );
}

function RuleEditor({
  index,
  total,
  rule,
  now,
  theme,
  compact,
  dragging,
  dropTarget,
  dimmed,
  duplicate,
  dragOffset,
  onChange,
  onRemove,
  onHeight,
  onDragStart,
  onDragMove,
  onDragEnd,
  onDragCancel,
  onMoveBy,
}: {
  index: number;
  total: number;
  rule: SnoozePresetRule;
  now: number;
  theme: PluginTheme;
  compact: boolean;
  dragging: boolean;
  dropTarget: boolean;
  dimmed: boolean;
  duplicate: boolean;
  dragOffset: number;
  onChange: (rule: SnoozePresetRule) => void;
  onRemove: () => void;
  onHeight: (height: number) => void;
  onDragStart: () => void;
  onDragMove: (dy: number) => void;
  onDragEnd: (dy: number) => void;
  onDragCancel: () => void;
  onMoveBy: (direction: -1 | 1) => void;
}) {
  const dragCallbacks = useRef({ onDragStart, onDragMove, onDragEnd, onDragCancel });
  dragCallbacks.current = { onDragStart, onDragMove, onDragEnd, onDragCancel };
  const dragResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dy) > 4 && Math.abs(gesture.dy) >= Math.abs(gesture.dx),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => dragCallbacks.current.onDragStart(),
        onPanResponderMove: (_event, gesture) => dragCallbacks.current.onDragMove(gesture.dy),
        onPanResponderRelease: (_event, gesture) => dragCallbacks.current.onDragEnd(gesture.dy),
        onPanResponderTerminate: () => dragCallbacks.current.onDragCancel(),
      }),
    [],
  );
  const [draft, setDraft] = useState<RuleDraft>(() => ruleToDraft(rule));
  const [focusedField, setFocusedField] = useState<"amount" | "time" | null>(null);
  const afterDraftRef = useRef<RuleDraft>(draft.kind === "after" ? draft : { kind: "after", amount: "1", unit: "hours" });
  const atDraftRef = useRef<RuleDraft>(draft.kind === "at" ? draft : { kind: "at", day: "tomorrow", time: "09:00" });
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => {
    setDraft((current) => {
      const derived = draftToRule(current);
      if (derived && sameRule(derived, rule)) return current;
      return ruleToDraft(rule);
    });
  }, [rule]);
  useEffect(() => {
    if (draft.kind === "after") afterDraftRef.current = draft;
    else atDraftRef.current = draft;
  }, [draft]);
  useEffect(() => {
    const next = draftToRule(draft);
    if (!next || sameRule(next, rule)) return;
    const timer = setTimeout(() => onChangeRef.current(next), 350);
    return () => clearTimeout(timer);
  }, [draft, rule]);

  const c = theme.colors;
  const draftRule = draftToRule(draft);
  const preview = previewFor(draftRule ?? rule, now);
  const error = draftRule
    ? null
    : draft.kind === "after"
      ? "Enter 1 minute to 30 days"
      : "Enter a 24-hour time as HH:MM";
  const showError = Boolean(error) && focusedField !== (draft.kind === "after" ? "amount" : "time");
  const duplicateHint = duplicate && !showError && draftRule ? "Duplicate; hidden in the menu" : null;
  const hint = showError ? error : duplicateHint ?? preview.text;
  const hintColor = showError ? c.statusDanger : duplicateHint || preview.warning ? c.statusWarning : c.foregroundMuted;
  const invalidBorder = draftRule || !showError ? c.border : c.statusDanger;

  const applyDraft = (nextDraft: RuleDraft) => {
    setDraft(nextDraft);
    const next = draftToRule(nextDraft);
    if (next && !sameRule(next, rule)) onChangeRef.current(next);
  };

  const commitDraft = (nextDraft: RuleDraft) => {
    const next = draftToRule(nextDraft);
    if (next && !sameRule(next, rule)) onChangeRef.current(next);
  };

  const changeKind = (kind: SnoozePresetRule["kind"]) => {
    if (kind === draft.kind) return;
    applyDraft(kind === "after" ? afterDraftRef.current : atDraftRef.current);
  };

  const inputStyle = {
    height: compact ? 30 : 32,
    paddingHorizontal: compact ? 4 : 8,
    paddingVertical: 0,
    textAlign: "center" as const,
    textAlignVertical: Platform.OS === "android" ? ("center" as const) : undefined,
    includeFontPadding: false,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: c.surface1,
    color: c.foreground,
    fontSize: compact ? 12 : 13,
  };
  const controlGap = compact ? 6 : 8;

  let inputs: React.ReactNode;
  if (draft.kind === "after") {
    const { amount, unit } = draft;
    inputs = (
      <>
        <TextInput
          value={amount}
          onChangeText={(text) => setDraft({ kind: "after", amount: text.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1"), unit })}
          onFocus={() => setFocusedField("amount")}
          onBlur={() => {
            setFocusedField(null);
            commitDraft({ kind: "after", amount, unit });
          }}
          onSubmitEditing={() => commitDraft({ kind: "after", amount, unit })}
          accessibilityLabel={`Preset ${index + 1} amount`}
          keyboardType="decimal-pad"
          returnKeyType="done"
          style={[inputStyle, { width: compact ? 40 : 52, borderColor: invalidBorder }]}
        />
        <Dropdown
          label={`Preset ${index + 1} unit`}
          title="Unit"
          value={unit}
          options={UNIT_OPTIONS}
          onChange={(nextUnit) => applyDraft({ kind: "after", amount: convertUnit(amount, unit, nextUnit), unit: nextUnit })}
          theme={theme}
          compact={compact}
        />
      </>
    );
  } else {
    const { day, time } = draft;
    const commitTime = () => {
      const normalized = normalizeTime(time);
      if (!normalized) return;
      const nextDraft = { ...draft, time: normalized };
      setDraft(nextDraft);
      commitDraft(nextDraft);
    };
    inputs = (
      <>
        <Dropdown
          label={`Preset ${index + 1} day`}
          title="Day"
          value={day}
          options={DAY_OPTIONS}
          onChange={(nextDay) => applyDraft({ ...draft, day: nextDay })}
          theme={theme}
          compact={compact}
        />
        <TextInput
          value={time}
          onChangeText={(text) => setDraft({ ...draft, time: text.replace(/[^\d:]/g, "").slice(0, 5) })}
          onFocus={() => setFocusedField("time")}
          onBlur={() => {
            setFocusedField(null);
            commitTime();
          }}
          onSubmitEditing={commitTime}
          accessibilityLabel={`Preset ${index + 1} time`}
          keyboardType="number-pad"
          placeholder="09:00"
          placeholderTextColor={c.foregroundMuted}
          returnKeyType="done"
          style={[inputStyle, { width: compact ? 54 : 60, borderColor: invalidBorder }]}
        />
      </>
    );
  }

  const keyboardProps =
    Platform.OS === "web"
      ? {
          tabIndex: 0 as const,
          onKeyDown: (event: { key: string; preventDefault: () => void }) => {
            if (event.key === "ArrowUp") {
              event.preventDefault();
              onMoveBy(-1);
            } else if (event.key === "ArrowDown") {
              event.preventDefault();
              onMoveBy(1);
            }
          },
        }
      : {};
  const dragHandle = (
    <View
      {...dragResponder.panHandlers}
      {...keyboardProps}
      accessibilityRole="adjustable"
      accessibilityLabel={`Reorder preset ${index + 1}`}
      accessibilityHint="Drag, or swipe up or down"
      accessibilityValue={{ text: `${index + 1} of ${total}` }}
      accessibilityActions={[
        { name: "decrement", label: "Move up" },
        { name: "increment", label: "Move down" },
      ]}
      onAccessibilityAction={(event) => {
        const action = event.nativeEvent.actionName;
        if (action === "increment") onMoveBy(1);
        else if (action === "decrement") onMoveBy(-1);
      }}
      hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
      style={{
        width: compact ? 26 : 24,
        height: compact ? 30 : 28,
        marginLeft: -4,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 999,
      }}
    >
      <Icon name="GripVertical" size={16} color={dragging ? c.accent : c.foregroundMuted} />
    </View>
  );
  const removeButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Remove preset ${index + 1}`}
      onPress={onRemove}
      hitSlop={9}
      style={{
        width: compact ? 26 : 24,
        height: compact ? 26 : 24,
        marginRight: -2,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 999,
      }}
    >
      <Icon name="X" size={compact ? 15 : 16} color={c.foregroundMuted} />
    </Pressable>
  );
  const controls = (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: controlGap }}>
      <Dropdown
        label={`Preset ${index + 1} type`}
        title="When"
        value={draft.kind}
        options={KIND_OPTIONS}
        onChange={changeKind}
        theme={theme}
        compact={compact}
      />
      <View style={{ flexDirection: "row", alignItems: "center", gap: controlGap }}>{inputs}</View>
      {compact ? <View style={{ flex: 1 }} /> : null}
      {removeButton}
    </View>
  );

  return (
    <View
      onLayout={(event) => onHeight(event.nativeEvent.layout.height)}
      style={{
        paddingHorizontal: compact ? 8 : 16,
        paddingVertical: 10,
        gap: compact ? 7 : 8,
        opacity: dimmed ? 0.45 : 1,
        zIndex: dragging ? 2 : undefined,
        backgroundColor: dragging || dropTarget ? c.surface2 : "transparent",
        borderRadius: dragging || dropTarget ? 10 : 0,
        transform: dragging ? [{ translateY: dragOffset }] : undefined,
        elevation: dragging ? 4 : 0,
        shadowColor: "#000",
        shadowOpacity: dragging ? 0.35 : 0,
        shadowRadius: dragging ? 8 : 0,
        shadowOffset: { width: 0, height: dragging ? 4 : 0 },
      }}
    >
      {dropTarget ? (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: 3,
            backgroundColor: c.accent,
            borderTopLeftRadius: 10,
            borderBottomLeftRadius: 10,
          }}
        />
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: compact ? 6 : 8 }}>
        {dragHandle}
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          {controls}
          <Text style={{ color: hintColor, fontSize: compact ? 12 : 12.5 }}>{hint}</Text>
        </View>
      </View>
    </View>
  );
}

function MenuPreview({
  rules,
  now,
  theme,
  compact,
}: {
  rules: readonly SnoozePresetRule[];
  now: number;
  theme: PluginTheme;
  compact: boolean;
}) {
  const presets = useMemo(() => resolveSnoozePresets(now, rules), [now, rules]);
  const hiddenCount = rules.length - presets.length;
  const c = theme.colors;
  const rows = compact
    ? presets.map((preset) => [preset])
    : Array.from({ length: Math.ceil(presets.length / 2) }, (_, index) => presets.slice(index * 2, index * 2 + 2));
  const fontSize = compact ? 12 : 11;
  const chip = {
    height: 30,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: compact ? 6 : 4,
    paddingHorizontal: compact ? 8 : 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: c.border,
  };
  return (
    <View
      style={{
        width: "100%",
        gap: 8,
        paddingHorizontal: compact ? 8 : 6,
        paddingVertical: 10,
      }}
    >
      <View style={{ gap: compact ? 4 : 6 }}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={{ flexDirection: "row", gap: compact ? 6 : 4 }}>
            {row.map((preset) => (
              <View key={preset.id} style={{ flex: 1, minWidth: 0 }}>
                <View style={[chip, { justifyContent: "space-between" }]}>
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={{ color: c.foreground, fontSize, flexShrink: 1, minWidth: 0 }}
                  >
                    {preset.label}
                  </Text>
                  <Text numberOfLines={1} ellipsizeMode="tail" style={{ color: c.foregroundMuted, fontSize }}>
                    {preset.when}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ))}
        <View>
          <View style={[chip, { justifyContent: "center" }]}>
            <Icon name="SlidersHorizontal" size={13} color={c.foregroundMuted} />
            <Text style={{ color: c.foregroundMuted, fontSize }}>Custom</Text>
          </View>
        </View>
      </View>
      {hiddenCount > 0 ? (
        <Text style={{ color: c.statusWarning, fontSize: 12 }}>
          {hiddenCount === 1 ? "1 preset is" : `${hiddenCount} presets are`} hidden in the menu right now.
        </Text>
      ) : null}
    </View>
  );
}

function ReadySettings({ prefs, theme, compact }: { prefs: ReadyPrefs; theme: PluginTheme; compact: boolean }) {
  const now = useNow(30_000);
  const keyCounterRef = useRef(0);
  const [localRules, setLocalRules] = useState<SnoozePresetRule[]>(() => [...prefs.values.snoozePresets]);
  const [ruleKeys, setRuleKeys] = useState<number[]>(() => prefs.values.snoozePresets.map(() => keyCounterRef.current++));
  const localRulesRef = useRef(localRules);
  localRulesRef.current = localRules;
  const keysRef = useRef(ruleKeys);
  keysRef.current = ruleKeys;
  const latestPrefsRef = useRef(prefs);
  latestPrefsRef.current = prefs;
  const savingRef = useRef(false);
  const pendingRulesRef = useRef<SnoozePresetRule[] | null>(null);
  const revisionWaitersRef = useRef<Array<() => void>>([]);
  const rowHeightsRef = useRef<number[]>([]);
  const dragRef = useRef<{ index: number; heights: number[] } | null>(null);
  const [drag, setDrag] = useState<{ index: number; target: number; offset: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [lastRemoved, setLastRemoved] = useState<{ index: number; rule: SnoozePresetRule; key: number } | null>(null);
  const toast = useToast();
  const lastSaveErrorRef = useRef<string | null>(null);

  useEffect(() => {
    if (!prefs.saveError) {
      lastSaveErrorRef.current = null;
      return;
    }
    if (lastSaveErrorRef.current === prefs.saveError) return;
    lastSaveErrorRef.current = prefs.saveError;
    toast.error("Could not save settings");
  }, [prefs.saveError, toast]);

  useEffect(() => {
    const waiters = revisionWaitersRef.current;
    revisionWaitersRef.current = [];
    for (const resolve of waiters) resolve();
  }, [prefs.revision]);

  useEffect(() => {
    const serverRules = prefs.values.snoozePresets;
    if (savingRef.current || pendingRulesRef.current) return;
    if (localRulesRef.current.length === serverRules.length && localRulesRef.current.every((rule, index) => sameRule(rule, serverRules[index]!))) return;
    localRulesRef.current = serverRules;
    setLocalRules(serverRules);
    if (keysRef.current.length !== serverRules.length) {
      const nextKeys = serverRules.map(() => keyCounterRef.current++);
      keysRef.current = nextKeys;
      setRuleKeys(nextKeys);
    }
    setLastRemoved(null);
  }, [prefs.values.snoozePresets]);

  const waitForRevision = (previous: string) => {
    if (latestPrefsRef.current.revision !== previous) return Promise.resolve();
    const { promise, resolve } = Promise.withResolvers<void>();
    const done = () => {
      clearTimeout(timer);
      revisionWaitersRef.current = revisionWaitersRef.current.filter((wait) => wait !== done);
      resolve();
    };
    const timer = setTimeout(done, 500);
    revisionWaitersRef.current.push(done);
    return promise;
  };

  const flushSaves = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      while (pendingRulesRef.current) {
        const rules = pendingRulesRef.current;
        pendingRulesRef.current = null;
        const current = latestPrefsRef.current;
        if (current.status !== "ready") break;
        const revision = current.revision;
        const saved = await current.save({ ...current.values, snoozePresets: rules }, revision);
        if (!saved) {
          pendingRulesRef.current = pendingRulesRef.current ?? rules;
          break;
        }
        await waitForRevision(revision);
      }
    } finally {
      savingRef.current = false;
    }
  };

  const saveRules = (next: SnoozePresetRule[], nextKeys: number[] = keysRef.current) => {
    setLastRemoved(null);
    const trimmed = next.slice(0, MAX_PRESETS);
    const trimmedKeys = trimmed.map((_, index) => nextKeys[index] ?? keyCounterRef.current++);
    localRulesRef.current = trimmed;
    keysRef.current = trimmedKeys;
    setLocalRules(trimmed);
    setRuleKeys(trimmedKeys);
    pendingRulesRef.current = trimmed;
    void flushSaves();
  };
  const addPreset = () => {
    if (localRules.length >= MAX_PRESETS) return;
    rowHeightsRef.current = [];
    saveRules([...localRules, { kind: "after", minutes: 30 }], [...ruleKeys, keyCounterRef.current++]);
  };
  const changePreset = (index: number, next: SnoozePresetRule) => {
    saveRules(localRules.map((rule, i) => (i === index ? next : rule)));
  };
  const removePreset = (index: number) => {
    const removedRule = localRulesRef.current[index];
    const removedKey = keysRef.current[index];
    rowHeightsRef.current = [];
    saveRules(
      localRules.filter((_, i) => i !== index),
      ruleKeys.filter((_, i) => i !== index),
    );
    if (removedRule && removedKey !== undefined) setLastRemoved({ index, rule: removedRule, key: removedKey });
  };
  const undoRemove = () => {
    const removed = lastRemoved;
    if (!removed) return;
    const next = [...localRulesRef.current];
    const nextKeys = [...keysRef.current];
    const at = Math.min(Math.max(removed.index, 0), next.length);
    next.splice(at, 0, removed.rule);
    nextKeys.splice(at, 0, removed.key);
    rowHeightsRef.current = [];
    saveRules(next, nextKeys);
  };
  const movePreset = (from: number, to: number) => {
    if (from === to || to < 0 || to >= localRulesRef.current.length) return;
    const next = [...localRulesRef.current];
    const nextKeys = [...keysRef.current];
    const [moved] = next.splice(from, 1);
    if (!moved) return;
    next.splice(to, 0, moved);
    const [movedKey] = nextKeys.splice(from, 1);
    if (movedKey !== undefined) nextKeys.splice(to, 0, movedKey);
    rowHeightsRef.current = [];
    saveRules(next, nextKeys);
  };
  const beginDrag = (index: number) => {
    const fallbackHeight = compact ? 88 : 58;
    const heights = localRulesRef.current.map((_, i) => rowHeightsRef.current[i] || fallbackHeight);
    dragRef.current = { index, heights };
    setDrag({ index, target: index, offset: 0 });
  };
  const updateDrag = (dy: number) => {
    const current = dragRef.current;
    if (!current) return;
    const { target, offset } = dragTargetIndex(current.heights, current.index, dy);
    setDrag({ index: current.index, target, offset });
  };
  const finishDrag = (dy: number, cancelled = false) => {
    const current = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!current || cancelled) return;
    const { target } = dragTargetIndex(current.heights, current.index, dy);
    movePreset(current.index, target);
  };
  const retrySave = () => {
    pendingRulesRef.current = localRulesRef.current;
    void flushSaves();
  };
  const resetDefaults = () => {
    rowHeightsRef.current = [];
    saveRules(
      [...DEFAULT_SNOOZE_PRESETS],
      DEFAULT_SNOOZE_PRESETS.map(() => keyCounterRef.current++),
    );
  };
  const isDefault =
    localRules.length === DEFAULT_SNOOZE_PRESETS.length && localRules.every((rule, index) => sameRule(rule, DEFAULT_SNOOZE_PRESETS[index]!));
  const atLimit = localRules.length >= MAX_PRESETS;
  const duplicateIndexes = useMemo(() => {
    const seen = new Set<number>();
    const duplicates = new Set<number>();
    for (const [index, rule] of localRules.entries()) {
      const [preset] = resolveSnoozePresets(now, [rule]);
      if (!preset) continue;
      const minute = Math.floor(preset.until / 60_000);
      if (seen.has(minute)) duplicates.add(index);
      else seen.add(minute);
    }
    return duplicates;
  }, [localRules, now]);
  const c = theme.colors;
  const footerButton = {
    height: compact ? 30 : 32,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    paddingHorizontal: compact ? 10 : 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface1,
  };

  return (
    <>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: compact ? 0 : 16,
          paddingVertical: compact ? 8 : 16,
          gap: compact ? 14 : 20,
          flexDirection: compact ? "column" : "row",
          flexWrap: compact ? "nowrap" : "wrap",
          alignItems: compact ? "stretch" : "flex-start",
        }}
      >
      <View style={compact ? undefined : { flexGrow: 1, flexBasis: 354, minWidth: 320 }}>
      <SettingsSection
        title="Snooze presets"
        trailing={
          !isDefault ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reset presets to defaults"
              hitSlop={{ top: 7, bottom: 7 }}
              onPress={() => setConfirmReset(true)}
              style={footerButton}
            >
              <Icon name="RotateCcw" size={compact ? 13 : 14} color={c.foregroundMuted} />
              <Text style={{ color: c.foregroundMuted, fontSize: compact ? 12 : 13, fontWeight: "500" }}>Reset</Text>
            </Pressable>
          ) : undefined
        }
      >
        <Text style={{ color: c.foregroundMuted, fontSize: 12 }}>
          {localRules.length > 1 ? "Drag to reorder. Saves on this device." : "Saves on this device."}
        </Text>
        <SettingsCard>
          {localRules.length === 0 ? (
            <SettingsRow label="No presets yet" hint="Rows show only Custom until you add one." />
          ) : null}
          {localRules.map((rule, index) => (
            <RuleEditor
              key={ruleKeys[index] ?? index}
              index={index}
              total={localRules.length}
              rule={rule}
              now={now}
              theme={theme}
              compact={compact}
              dragging={drag?.index === index}
              dropTarget={drag !== null && drag.target === index && drag.target !== drag.index}
              dimmed={drag !== null && drag.index !== index && drag.target !== index}
              duplicate={duplicateIndexes.has(index)}
              dragOffset={drag?.index === index ? drag.offset : 0}
              onChange={(next) => changePreset(index, next)}
              onRemove={() => removePreset(index)}
              onHeight={(height) => {
                rowHeightsRef.current[index] = height;
              }}
              onDragStart={() => beginDrag(index)}
              onDragMove={updateDrag}
              onDragEnd={(dy) => finishDrag(dy)}
              onDragCancel={() => finishDrag(0, true)}
              onMoveBy={(direction) => movePreset(index, index + direction)}
            />
          ))}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              paddingHorizontal: compact ? 8 : 16,
              paddingVertical: compact ? 8 : 10,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add preset"
              accessibilityState={{ disabled: atLimit }}
              disabled={atLimit}
              hitSlop={{ top: 7, bottom: 7 }}
              onPress={addPreset}
              style={{ ...footerButton, opacity: atLimit ? 0.45 : 1 }}
            >
              <Icon name="Plus" size={compact ? 14 : 15} color={c.foreground} />
              <Text style={{ color: c.foreground, fontSize: compact ? 12 : 13, fontWeight: "500" }}>Add preset</Text>
            </Pressable>
            <Text style={{ color: c.foregroundMuted, fontSize: 12 }}>
              {localRules.length} / {MAX_PRESETS}
            </Text>
            {lastRemoved ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Undo remove preset"
                hitSlop={{ top: 7, bottom: 7 }}
                onPress={undoRemove}
                style={[footerButton, { marginLeft: "auto" }]}
              >
                <Icon name="RotateCcw" size={compact ? 12 : 13} color={c.foregroundMuted} />
                <Text style={{ color: c.foregroundMuted, fontSize: compact ? 12 : 13, fontWeight: "500" }}>Undo</Text>
              </Pressable>
            ) : null}
          </View>
          {prefs.saveError ? (
            <>
              <SettingsAction
                label="Could not save settings"
                hint="Your latest change was not saved."
                error={prefs.saveError}
                actionLabel="Retry save"
                onPress={retrySave}
              />
              <SettingsAction
                label="Reload settings"
                hint="Discard local edits and load saved values."
                actionLabel="Reload"
                onPress={() => void prefs.reload()}
              />
            </>
          ) : null}
        </SettingsCard>
      </SettingsSection>
      </View>
      <View style={compact ? undefined : { width: 310, maxWidth: "100%" }}>
      <SettingsSection title="Menu preview">
        <SettingsCard>
          <MenuPreview rules={localRules} now={now} theme={theme} compact={compact} />
        </SettingsCard>
      </SettingsSection>
      </View>
      </ScrollView>
      <Modal title="Reset presets?" open={confirmReset} onOpenChange={setConfirmReset}>
      <Modal.Content contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 16, gap: 14 }}>
        <Text style={{ color: c.foregroundMuted, fontSize: 14, lineHeight: 20 }}>
          This replaces your presets with the four defaults.
        </Text>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel reset"
            hitSlop={{ top: 7, bottom: 7 }}
            onPress={() => setConfirmReset(false)}
            style={{ ...footerButton, paddingHorizontal: 14 }}
          >
            <Text style={{ color: c.foreground, fontSize: 13, fontWeight: "500" }}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Confirm reset"
            hitSlop={{ top: 7, bottom: 7 }}
            onPress={() => {
              setConfirmReset(false);
              resetDefaults();
            }}
            style={{ ...footerButton, paddingHorizontal: 14, borderColor: c.accent, backgroundColor: c.accent }}
          >
            <Text style={{ color: c.accentForeground, fontSize: 13, fontWeight: "600" }}>Reset</Text>
          </Pressable>
        </View>
      </Modal.Content>
    </Modal>
    </>
  );
}

export function InboxPanelSettings({ theme, layout }: PluginSurfaceProps) {
  const prefs = useSettings(prefsSettings);
  if (prefs.status === "loading") {
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 20 }}>
        <SettingsSection title="Snooze presets">
          <SettingsCard>
            <SettingsRow label="Loading settings…" />
          </SettingsCard>
        </SettingsSection>
      </ScrollView>
    );
  }
  if (prefs.status === "error" || prefs.status === "invalid") {
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 20 }}>
        <SettingsSection title="Snooze presets">
          <SettingsCard>
            <SettingsAction
              label={prefs.status === "invalid" ? "Saved settings are invalid" : "Could not load settings"}
              hint="Check the plugin settings document, then try again."
              error={prefs.error}
              actionLabel="Reload settings"
              onPress={() => void prefs.reload()}
            />
          </SettingsCard>
        </SettingsSection>
      </ScrollView>
    );
  }
  return <ReadySettings prefs={prefs} theme={theme} compact={layout.compact} />;
}
