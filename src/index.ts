/**
 * Glaze — OKHST color theme generator.
 *
 * Generates robust light, dark, and high-contrast color schemes from a
 * hue/saturation seed on a contrast-uniform tone axis, with WCAG + APCA
 * contrast solving.
 */

export { glaze } from './glaze';
export { GlazeError } from './errors';

export { GLAZE_EXPORT_VERSION } from './types';
export {
  isThemeExport,
  isColorTokenExport,
  isPaletteExport,
} from './serialize';

// Re-export types for consumers
export type {
  HCPair,
  MinContrast,
  ContrastSpec,
  RelativeValue,
  ExtremeValue,
  ToneValue,
  AdaptationMode,
  GlazeColorFormat,
  GlazeHdrFormat,
  GlazeOutputModes,
  HexColor,
  OkhslColor,
  OkhstColor,
  RgbColor,
  OklchColor,
  ToneWindow,
  ToneWindowInput,
  RegularColorDef,
  ShadowColorDef,
  GlowColorDef,
  LightingTuning,
  ShadowTuning,
  GlowTuning,
  MixColorDef,
  ColorDef,
  ColorMap,
  ResolvedColor,
  ResolvedColorVariant,
  ResolvedHdr,
  GlazeConfig,
  GlazeConfigOverride,
  GlazeConfigSnapshot,
  GlazeConfigResolved,
  GlazeTheme,
  GlazeThemeExport,
  GlazeThemeSeed,
  GlazeExtendOptions,
  GlazeTokenOptions,
  GlazeTastyOptions,
  GlazeJsonOptions,
  GlazeCssOptions,
  GlazeCssResult,
  GlazeCssSchemeBlocks,
  GlazeColorInput,
  GlazeColorInputExport,
  GlazeColorToken,
  GlazeColorTokenExport,
  GlazeColorValue,
  GlazeContrastResult,
  GlazeColorOverrides,
  GlazeColorOverridesExport,
  GlazeColorCssOptions,
  GlazeDtcgOptions,
  GlazeDtcgResult,
  GlazeColorDtcgResult,
  GlazeTailwindOptions,
  GlazeColorTailwindOptions,
  DtcgColorSpace,
  DtcgSrgbColorValue,
  DtcgOklchColorValue,
  DtcgColorValue,
  DtcgColorToken,
  GlazeDtcgHdr,
  GlazeDtcgExtensions,
  DtcgDocument,
  DtcgTokenTree,
  DtcgResolverSet,
  DtcgResolverModifier,
  DtcgResolverRef,
  GlazeDtcgResolverDocument,
  GlazeDtcgResolverOptions,
  GlazeDtcgResolverContextNames,
  GlazeColorDtcgResolverOptions,
  GlazeFromInput,
  GlazeLightingInput,
  GlazeShadowInput,
  GlazeGlowInput,
  GlazePalette,
  GlazePaletteExport,
  GlazePaletteOptions,
  GlazePaletteExportOptions,
  GlazePaletteTastyOptions,
  GlazePaletteCssOptions,
  GlazeExportKind,
  GlazeExportVersion,
  Role,
  RoleInput,
} from './types';

export type { ChannelCtx, HuePlan, HueDeclaration } from './channels';
export { assertNativeFormat, assertAllPastel } from './format-guard';

// Re-export contrast solver utilities for advanced use
export {
  findToneForContrast,
  findValueForMixContrast,
  resolveMinContrast,
  resolveContrastForMode,
  resolveContrastForLevel,
  resolveApcaTarget,
  apcaContrast,
  APCA_PRESETS,
  APCA_HC_ENHANCEMENT,
  APCA_MAX_LC,
} from './contrast-solver';
export type {
  ContrastPreset,
  ApcaPreset,
  ResolvedContrast,
  FindToneForContrastOptions,
  FindToneForContrastResult,
  FindValueForMixContrastOptions,
  FindValueForMixContrastResult,
} from './contrast-solver';

// Re-export role helpers for advanced use
export {
  normalizeRole,
  inferRoleFromName,
  roleToPolarity,
  oppositeRole,
} from './roles';
export type { Polarity } from './roles';

// Re-export OKHST tone utilities for advanced use
export {
  toTone,
  fromTone,
  toneFromY,
  yFromTone,
  okhstToOkhsl,
  okhslToOkhst,
  variantToOkhsl,
  REF_EPS,
  LIGHTING_EPS,
} from './okhst';

// Re-export color math for advanced use
export {
  okhslToLinearSrgb,
  okhslToSrgb,
  okhslToOklab,
  oklabToOkhsl,
  srgbToOkhsl,
  hslToSrgb,
  cuspLightness,
  parseHex,
  parseHexAlpha,
  relativeLuminanceFromLinearRgb,
  contrastRatioFromLuminance,
  gamutClampedLuminance,
  apcaLuminanceFromLinearRgb,
  formatOkhsl,
  formatRgb,
  formatHsl,
  formatOkhst,
  formatOklch,
  formatSrgb,
  formatSrgbLinear,
  srgbToHex,
  okhslToOklch,
} from './okhsl-color-math';

// HDR glow values as channels (linear, or extended sRGB past 1)
export { hdrToLinearSrgb, hdrToSrgb } from './lighting';
