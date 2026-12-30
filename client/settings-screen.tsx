import { useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import type { PluginTheme } from "@getpaseo/plugin";
import type { PluginSurfaceProps, SettingsState } from "@getpaseo/plugin/client";
import { useSettings } from "@getpaseo/plugin/client";
import { Icon, ScrollView, SettingsAction, SettingsCard, SettingsRow, SettingsSection } from "@getpaseo/plugin/client/ui";
import { DEFAULT_SNOOZE_PRESETS, prefsSchema, prefsSettings, type SnoozePresetRule } from "../shared/contract";
import { resolveSnoozePresets } from "../shared/inbox";

type ReadyPrefs = Extract<SettingsState<typeof prefsSchema>, { status: "ready" }>;
type AtRule = Extract<SnoozePresetRule, { kind: "at" }>;
type PresetDay = AtRule["day"];
type TimeUnit = "minutes" | "hours" | "days";
type RuleDraft =
  | { kind: "after"; amount: string; unit: TimeUnit }
  | { kind: "at"; day: PresetDay; time: string };
type DropdownOption<T extends string> = { label: string; value: T } | { divider: true };

const MAX_PRESETS = 8;
const MAX_MINUTES = 60 * 24 * 30;
const UNIT_MINUTES: Record<TimeUnit, number> = { minutes: 1, hours: 60, days: 1440 };
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const UNIT_OPTIONS: readonly DropdownOption<TimeUnit>[] = [
  { label: "minutes", value: "minutes" },
  { label: "hours", value: "hours" },
  { label: "days", value: "days" },
];
const DAY_OPTIONS: readonly DropdownOption<PresetDay>[] = [
  { label: "Today", value: "today" },
  { label: "Tomorrow", value: "tomorrow" },
  { divider: true },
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
  if (!TIME_PATTERN.test(draft.time)) return null;
  return { kind: "at", day: draft.day, time: draft.time };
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
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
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
  value,
  options,
  onChange,
  theme,
  compact,
}: {
  label: string;
  value: T;
  options: readonly DropdownOption<T>[];
  onChange: (value: T) => void;
  theme: PluginTheme;
  compact: boolean;
}) {
  const [open, setOpen] = useState(false);
  const c = theme.colors;
  const selected = options.find((option): option is { label: string; value: T } => !("divider" in option) && option.value === value);
  return (
    <View style={{ minWidth: compact ? 74 : 96 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? value}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={{
          height: compact ? 30 : 32,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: compact ? 3 : 6,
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
      {open ? (
        <View
          style={{
            marginTop: 4,
            borderWidth: 1,
            borderColor: c.border,
            borderRadius: 8,
            backgroundColor: c.surface1,
            paddingVertical: 4,
          }}
        >
          {options.map((option, index) =>
            "divider" in option ? (
              <View key={`divider-${index}`} style={{ height: 1, backgroundColor: c.border, marginVertical: 4 }} />
            ) : (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityLabel={option.label}
                onPress={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                style={{
                  minHeight: compact ? 34 : undefined,
                  justifyContent: "center",
                  marginHorizontal: 4,
                  paddingHorizontal: compact ? 9 : 10,
                  paddingVertical: compact ? 6 : 7,
                  borderRadius: 999,
                  backgroundColor: option.value === value ? c.surface2 : "transparent",
                }}
              >
                <Text numberOfLines={1} style={{ color: option.value === value ? c.foreground : c.foregroundMuted, fontSize: compact ? 12 : 13 }}>
                  {option.label}
                </Text>
              </Pressable>
            ),
          )}
        </View>
      ) : null}
    </View>
  );
}

function KindToggle({
  kind,
  onChange,
  theme,
  compact,
}: {
  kind: SnoozePresetRule["kind"];
  onChange: (kind: SnoozePresetRule["kind"]) => void;
  theme: PluginTheme;
  compact: boolean;
}) {
  const c = theme.colors;
  return (
    <View
      style={{
        flexDirection: "row",
        alignSelf: "flex-start",
        height: compact ? 30 : 32,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: c.border,
        overflow: "hidden",
      }}
    >
      {(["after", "at"] as const).map((option) => {
        const selected = option === kind;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={option === "after" ? "After" : "At"}
            accessibilityState={{ selected }}
            onPress={() => onChange(option)}
            style={{
              paddingHorizontal: compact ? 9 : 12,
              justifyContent: "center",
              backgroundColor: selected ? c.accent : "transparent",
            }}
          >
            <Text
              numberOfLines={1}
              style={{ color: selected ? c.accentForeground : c.foregroundMuted, fontSize: compact ? 12 : 13, fontWeight: selected ? "600" : "400" }}
            >
              {option === "after" ? "After" : "At"}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function RuleEditor({
  index,
  rule,
  now,
  theme,
  compact,
  divider,
  onChange,
  onRemove,
}: {
  index: number;
  rule: SnoozePresetRule;
  now: number;
  theme: PluginTheme;
  compact: boolean;
  divider: boolean;
  onChange: (rule: SnoozePresetRule) => void;
  onRemove: () => void;
}) {
  const [draft, setDraft] = useState<RuleDraft>(() => ruleToDraft(rule));
  useEffect(() => {
    setDraft((current) => {
      const derived = draftToRule(current);
      if (derived && sameRule(derived, rule)) return current;
      return ruleToDraft(rule);
    });
  }, [rule]);

  const c = theme.colors;
  const draftRule = draftToRule(draft);
  const preview = previewFor(draftRule ?? rule, now);
  const error = draftRule
    ? null
    : draft.kind === "after"
      ? "Enter 1 minute to 30 days"
      : "Enter a 24-hour time as HH:MM";
  const hint = error ?? preview.text;
  const hintColor = error ? c.statusDanger : preview.warning ? c.statusWarning : c.foregroundMuted;

  const applyDraft = (nextDraft: RuleDraft) => {
    setDraft(nextDraft);
    const next = draftToRule(nextDraft);
    if (next && !sameRule(next, rule)) onChange(next);
  };

  const commitDraft = (nextDraft: RuleDraft) => {
    const next = draftToRule(nextDraft);
    if (!next) {
      setDraft(ruleToDraft(rule));
      return;
    }
    if (!sameRule(next, rule)) onChange(next);
  };

  const changeKind = (kind: SnoozePresetRule["kind"]) => {
    if (kind === draft.kind) return;
    if (kind === "after") applyDraft({ kind: "after", amount: "1", unit: "hours" });
    else applyDraft({ kind: "at", day: "tomorrow", time: "09:00" });
  };

  const inputStyle = {
    height: compact ? 30 : 32,
    paddingHorizontal: compact ? 7 : 10,
    paddingVertical: 0,
    textAlignVertical: Platform.OS === "android" ? ("center" as const) : undefined,
    includeFontPadding: false,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: c.surface1,
    color: c.foreground,
    fontSize: compact ? 12 : 13,
  };
  const controlGap = compact ? 5 : 8;

  let inputs: React.ReactNode;
  if (draft.kind === "after") {
    const { amount, unit } = draft;
    inputs = (
      <>
        <TextInput
          value={amount}
          onChangeText={(text) => setDraft({ kind: "after", amount: text.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1"), unit })}
          onBlur={() => commitDraft({ kind: "after", amount, unit })}
          accessibilityLabel={`Preset ${index + 1} amount`}
          keyboardType="decimal-pad"
          style={[inputStyle, { width: compact ? 54 : 84, borderColor: draftRule ? c.border : c.statusDanger }]}
        />
        <Dropdown
          label={`Preset ${index + 1} unit`}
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
    inputs = (
      <>
        <Dropdown
          label={`Preset ${index + 1} day`}
          value={day}
          options={DAY_OPTIONS}
          onChange={(nextDay) => applyDraft({ ...draft, day: nextDay })}
          theme={theme}
          compact={compact}
        />
        <TextInput
          value={time}
          onChangeText={(text) => setDraft({ ...draft, time: text.replace(/[^\d:]/g, "").slice(0, 5) })}
          onBlur={() => {
            const normalized = normalizeTime(time);
            if (!normalized) {
              setDraft(ruleToDraft(rule));
              return;
            }
            const nextDraft = { ...draft, time: normalized };
            setDraft(nextDraft);
            commitDraft(nextDraft);
          }}
          accessibilityLabel={`Preset ${index + 1} time`}
          placeholder="09:00"
          placeholderTextColor={c.foregroundMuted}
          style={[inputStyle, { width: compact ? 58 : 84, borderColor: draftRule ? c.border : c.statusDanger }]}
        />
      </>
    );
  }

  return (
    <View
      style={{
        paddingHorizontal: compact ? 14 : 16,
        paddingVertical: compact ? 9 : 12,
        gap: compact ? 6 : 8,
        borderBottomWidth: divider ? 1 : 0,
        borderBottomColor: c.border,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={{ color: c.foreground, fontSize: 14, fontWeight: "500" }}>Preset {index + 1}</Text>
          <Text style={{ color: hintColor, fontSize: 12 }}>{hint}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove preset ${index + 1}`}
          onPress={onRemove}
          hitSlop={6}
          style={{ padding: 4 }}
        >
          <Icon name="X" size={16} color={c.foregroundMuted} />
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", gap: controlGap }}>
        <KindToggle kind={draft.kind} onChange={changeKind} theme={theme} compact={compact} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: controlGap }}>{inputs}</View>
      </View>
    </View>
  );
}

function MenuPreview({
  rules,
  now,
  theme,
}: {
  rules: readonly SnoozePresetRule[];
  now: number;
  theme: PluginTheme;
}) {
  const presets = useMemo(() => resolveSnoozePresets(now, rules), [now, rules]);
  const c = theme.colors;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingVertical: 12 }}>
      {presets.map((preset) => (
        <View
          key={preset.id}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            height: 30,
            paddingHorizontal: 10,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface1,
          }}
        >
          <Text style={{ color: c.foreground, fontSize: 12 }}>{preset.label}</Text>
          <Text style={{ color: c.foregroundMuted, fontSize: 12 }}>{preset.when}</Text>
        </View>
      ))}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          height: 30,
          paddingHorizontal: 10,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface1,
        }}
      >
        <Icon name="SlidersHorizontal" size={13} color={c.foregroundMuted} />
        <Text style={{ color: c.foreground, fontSize: 12 }}>Custom</Text>
      </View>
    </View>
  );
}

function ReadySettings({ prefs, theme, compact }: { prefs: ReadyPrefs; theme: PluginTheme; compact: boolean }) {
  const now = useNow(30_000);
  const [localRules, setLocalRules] = useState<SnoozePresetRule[]>(() => [...prefs.values.snoozePresets]);
  const localRulesRef = useRef(localRules);
  localRulesRef.current = localRules;
  const latestPrefsRef = useRef(prefs);
  latestPrefsRef.current = prefs;
  const savingRef = useRef(false);
  const pendingRulesRef = useRef<SnoozePresetRule[] | null>(null);
  const revisionWaitersRef = useRef<Array<() => void>>([]);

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
          pendingRulesRef.current = null;
          break;
        }
        await waitForRevision(revision);
      }
    } finally {
      savingRef.current = false;
    }
  };

  const saveRules = (next: SnoozePresetRule[]) => {
    const trimmed = next.slice(0, MAX_PRESETS);
    localRulesRef.current = trimmed;
    setLocalRules(trimmed);
    pendingRulesRef.current = trimmed;
    void flushSaves();
  };
  const addPreset = () => {
    if (localRules.length >= MAX_PRESETS) return;
    saveRules([...localRules, { kind: "after", minutes: 30 }]);
  };
  const changePreset = (index: number, next: SnoozePresetRule) => {
    saveRules(localRules.map((rule, i) => (i === index ? next : rule)));
  };
  const removePreset = (index: number) => {
    saveRules(localRules.filter((_, i) => i !== index));
  };
  const resetDefaults = () => saveRules([...DEFAULT_SNOOZE_PRESETS]);
  const c = theme.colors;

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: compact ? 12 : 16, gap: compact ? 14 : 20 }}>
      {prefs.saveError ? (
        <SettingsSection title="Save error">
          <SettingsCard>
            <SettingsAction
              label="Could not save settings"
              hint="Your last change was not saved."
              error={prefs.saveError}
              actionLabel="Reload settings"
              onPress={() => void prefs.reload()}
            />
          </SettingsCard>
        </SettingsSection>
      ) : null}
      <SettingsSection
        title="Snooze presets"
        info="Shown in each row's Snooze menu. Changes save to this device."
        trailing={
          compact ? undefined : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reset to defaults"
              onPress={resetDefaults}
              style={{ paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6 }}
            >
              <Text style={{ color: c.accent, fontSize: 13, fontWeight: "500" }}>Reset to defaults</Text>
            </Pressable>
          )
        }
      >
        <SettingsCard>
          {localRules.length === 0 ? (
            <SettingsRow label="No presets yet" hint="Rows show only Custom until you add one." />
          ) : null}
          {localRules.map((rule, index) => (
            <RuleEditor
              key={index}
              index={index}
              rule={rule}
              now={now}
              theme={theme}
              compact={compact}
              divider={index < localRules.length - 1}
              onChange={(next) => changePreset(index, next)}
              onRemove={() => removePreset(index)}
            />
          ))}
          <SettingsAction
            label="Add a preset"
            hint={`${localRules.length} of ${MAX_PRESETS} used`}
            actionLabel="Add preset"
            onPress={addPreset}
            disabled={localRules.length >= MAX_PRESETS}
          />
          {compact ? (
            <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
              <SettingsAction
                label="Reset presets"
                hint="Restore the default rules"
                actionLabel="Reset"
                onPress={resetDefaults}
              />
            </View>
          ) : null}
        </SettingsCard>
      </SettingsSection>
      <SettingsSection title="Menu preview" info="Resolved now, sorted earliest first.">
        <SettingsCard>
          <MenuPreview rules={localRules} now={now} theme={theme} />
        </SettingsCard>
      </SettingsSection>
    </ScrollView>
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
