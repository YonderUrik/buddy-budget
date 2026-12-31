import { z } from "zod";
import { GET as getAssumptions, PUT as updateAssumptions } from "@/app/api/analytics/assumptions/route";
import { GET as getCategorization, PATCH as updateCategorization } from "@/app/api/user/ai-categorization/route";
import { GET as getNotifications, PATCH as updateNotifications } from "@/app/api/user/notifications/route";
import { PATCH as updateSettings } from "@/app/api/user/settings/route";
import { updateAssumptionsSchema } from "@/lib/analitiche/assumptions";
import { updateNotificationPreferencesSchema } from "@/lib/validation/notifications";
import { updateUserSettingsSchema } from "@/lib/validation/user-settings";
import { readTool, writeTool, type AppTool } from "./define";

/** Preferences. Sign-in, sessions, consents, connections and wiping data stay in the app on purpose. */
export const settingsTools: AppTool[] = [
  readTool({
    name: "get_settings",
    title: "Preferences",
    description: "Preferences: profile, notification emails, automatic categories and the assumptions of Analitiche (retirement planning).",
    input: z.object({}),
    run: async (_args, { user, call }) => {
      const [notifications, categorization, assumptions] = await Promise.all([
        call({ handler: getNotifications, method: "GET", path: "/api/user/notifications" }),
        call({ handler: getCategorization, method: "GET", path: "/api/user/ai-categorization" }),
        call({ handler: getAssumptions, method: "GET", path: "/api/analytics/assumptions" }),
      ]);
      const { name, productCountry, language, currency, hideAmounts, homePage } = user;
      const dataOf = (result: typeof notifications) => (result.ok ? result.data : null);
      return { ok: true, data: { profile: { name, productCountry, language, currency, hideAmounts, homePage }, notifications: dataOf(notifications), categorization: dataOf(categorization), analytics: dataOf(assumptions) } };
    },
  }),
  writeTool({
    name: "update_settings",
    title: "Change preferences",
    description: "Changes name, country, language, currency, start page, hidden amounts or the sections of the overview page. Changing the currency does not convert the amounts already saved.",
    input: z.object(updateUserSettingsSchema.shape),
    run: (body, { call }) => call({ handler: updateSettings, method: "PATCH", path: "/api/user/settings", body }),
  }),
  writeTool({
    name: "update_notifications",
    title: "Change notification emails",
    description: "Turns the summary email and the budget, deadline and goal alerts on or off.",
    input: z.object(updateNotificationPreferencesSchema.shape),
    run: (body, { call }) => call({ handler: updateNotifications, method: "PATCH", path: "/api/user/notifications", body }),
  }),
  writeTool({
    name: "update_categorization_settings",
    title: "Change automatic categories",
    description: "autoApply lets the app apply the suggestions it is almost certain of; instructions tell its assistant how the user wants things categorized. The assistant itself is turned on only in the app.",
    input: z.object({ autoApply: z.boolean().optional(), instructions: z.string().trim().max(2000).optional() }),
    run: (body, { call }) => call({ handler: updateCategorization, method: "PATCH", path: "/api/user/ai-categorization", body }),
  }),
  writeTool({
    name: "update_analytics_assumptions",
    title: "Change the assumptions of Analitiche",
    description: "Changes the assumptions behind the financial independence figures. Rates are fractions (0.04 = 4%); null means «from the user's data».",
    input: z.object(updateAssumptionsSchema.shape),
    run: (body, { call }) => call({ handler: updateAssumptions, method: "PUT", path: "/api/analytics/assumptions", body }),
  }),
];
