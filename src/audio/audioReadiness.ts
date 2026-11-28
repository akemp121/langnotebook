export type PlatformVerification = Readonly<Record<'ios' | 'android' | 'web', boolean>>;

type ReadinessEntry = { readonly approved: boolean; readonly source: unknown };

/** Fail closed unless every requested model is approved, bundled and verified everywhere. */
export function hasReadyPronunciationAudio<Id extends string>(
  requiredIds: readonly Id[],
  catalog: Readonly<Partial<Record<Id, ReadinessEntry>>>,
  platforms: PlatformVerification,
  requiredPlatforms: readonly (keyof PlatformVerification)[] = ['ios', 'android', 'web'],
): boolean {
  if (requiredIds.length === 0 || requiredPlatforms.length === 0 || !requiredPlatforms.every((platform) => platforms[platform])) return false;
  return requiredIds.every((id) => {
    const entry = catalog[id];
    return !!entry && entry.approved && entry.source !== null && entry.source !== undefined;
  });
}

// Set true only after real device/browser checks are recorded in AUDIO_PLAN.md.
export const pronunciationPlatformVerification: PlatformVerification = {
  ios: false,
  android: false,
  web: true,
};
