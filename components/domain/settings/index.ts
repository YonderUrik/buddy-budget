/**
 * components/domain/settings — barrel file
 *
 * Sezioni della pagina Impostazioni (profilo, preferenze, sessioni, dati, zona pericolosa) e pannelli riusabili
 * per la verifica d'identità e lo stato "account disattivato".
 */

export { ProfileSection } from "./profile-section";
export { InstanceSection } from "./instance-section";
export type { InstanceSectionProps } from "./instance-section";
export type { ProfileSectionProps } from "./profile-section";
export { PreferencesSection } from "./preferences-section";
export type { PreferencesSectionProps } from "./preferences-section";
export { SidebarSection } from "./sidebar-section";
export { AiCategorizationSection } from "./ai-categorization-section";
export { AiBadge } from "./ai-badge";
export { AiUsageSummary, AI_USAGES } from "./ai-usage-summary";
export type { AiUsageItem } from "./ai-usage-summary";
export { NotificationsSection } from "./notifications-section";
export { SessionsSection } from "./sessions-section";
export { ConnectedAppsSection } from "./connected-apps-section";
export { PasswordSection } from "./password-section";
export type { PasswordSectionProps } from "./password-section";
export { DataSection } from "./data-section";
export type { DataSectionProps } from "./data-section";
export { PrivacySection } from "./privacy-section";
export type { PrivacySectionProps } from "./privacy-section";
export { DangerZoneSection } from "./danger-zone-section";
export type { DangerZoneSectionProps } from "./danger-zone-section";
export { ReauthPanel } from "./reauth-panel";
export type { ReauthPanelProps } from "./reauth-panel";
export { DeactivatedAccountPanel } from "./deactivated-account-panel";
export type { DeactivatedAccountPanelProps } from "./deactivated-account-panel";
export { SettingsSection, SettingsRow } from "./settings-section";
export type { SettingsSectionProps } from "./settings-section";
export { useRecentLogin } from "./use-recent-login";
export { SettingsHub } from "./settings-hub";
export type { SettingsHubProps } from "./settings-hub";
export { SETTINGS_GROUPS, SETTINGS_GROUP_IDS, parseSettingsGroup } from "./settings-groups";
export type { SettingsGroupId, SettingsGroupInfo } from "./settings-groups";
export { SettingsPreview } from "./settings-preview";
export type { SettingsPreviewProps } from "./settings-preview";
