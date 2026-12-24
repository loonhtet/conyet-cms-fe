import { z } from "zod";

export const VPN_SERVER_NAME_LIMIT = 100;

export const vpnServerStatuses = [
  "ACTIVE",
  "FULL",
  "MAINTENANCE",
  "DISABLED",
] as const;
export type VpnServerStatus = (typeof vpnServerStatuses)[number];
export const vpnServerStatusSchema = z.enum(vpnServerStatuses);

export const VPN_STATUS_LABELS: Record<VpnServerStatus, string> = {
  ACTIVE: "Active",
  FULL: "Full",
  MAINTENANCE: "Maintenance",
  DISABLED: "Disabled",
};

export const vpnServerNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(
    VPN_SERVER_NAME_LIMIT,
    `Name must be ${VPN_SERVER_NAME_LIMIT} characters or fewer`,
  );

export const vpnServerApiUrlSchema = z
  .string()
  .trim()
  .min(1, "Management API URL is required")
  .pipe(z.url({ error: "Enter a valid URL" }));

export const vpnServerCertSha256Schema = z
  .string()
  .trim()
  .regex(/^[0-9a-f]{64}$/i, "Fingerprint must be 64 hex characters");

export const VPN_SERVER_NOTE_LIMIT = 2000;
export const vpnServerNoteSchema = z
  .string()
  .trim()
  .max(VPN_SERVER_NOTE_LIMIT, `Note must be ${VPN_SERVER_NOTE_LIMIT} characters or fewer`);

// Create: every connection detail is required.
export const vpnServerCreateSchema = z.object({
  name: vpnServerNameSchema,
  apiUrl: vpnServerApiUrlSchema,
  certSha256: vpnServerCertSha256Schema,
  status: vpnServerStatusSchema,
  note: vpnServerNoteSchema,
});
export type VpnServerCreateInput = z.infer<typeof vpnServerCreateSchema>;

// Route-handler update payload: any subset of fields (blanks already dropped
// client-side), covering both the full edit and the status-only toggle.
export const vpnServerUpdateSchema = z
  .object({
    name: vpnServerNameSchema.optional(),
    apiUrl: vpnServerApiUrlSchema.optional(),
    certSha256: vpnServerCertSha256Schema.optional(),
    status: vpnServerStatusSchema.optional(),
    note: vpnServerNoteSchema.optional(),
  })
  .refine((fields) => Object.keys(fields).length > 0, "Provide at least one field to update");

export const vpnServerRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  host: z.string(),
  status: vpnServerStatusSchema,
  note: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type VpnServerRecord = z.infer<typeof vpnServerRecordSchema>;

// The single-server fetch (admin-only) also returns the stored secrets so the
// edit page can prefill them.
export const vpnServerDetailSchema = vpnServerRecordSchema.extend({
  apiUrl: z.string(),
  certSha256: z.string(),
});
export type VpnServerDetail = z.infer<typeof vpnServerDetailSchema>;

export const vpnServerStatSchema = z.object({
  id: z.string().min(1),
  online: z.boolean(),
  keyCount: z.number().int().nonnegative().nullable(),
  bytesTransferred: z.number().nonnegative().nullable(),
});
export type VpnServerStat = z.infer<typeof vpnServerStatSchema>;
