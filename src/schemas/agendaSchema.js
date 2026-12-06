import { z } from "zod";

// Pilihan hari (urutan = urutan tampil di list).
const DAYS = ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu", "minggu"];

const daySchema = z.enum(DAYS);

// Waktu: SATU jam saja, format 24 jam HH:MM (bukan rentang).
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format waktu harus HH:MM (24 jam)");

const titleSchema = z.string().trim().min(3).max(200);
const locationSchema = z.string().trim().min(2).max(200);
const statusSchema = z.enum(["draft", "published"]);

// ---- :id pada /api/v1/agendas/:id ----
const agendaIdParamSchema = z.object({
    id: z.string().uuid(),
});

// ---- GET /api/v1/agendas ----
const listAgendasQuerySchema = z.object({
    status: z.enum(["published", "draft", "all"]).optional().default("published"),
});

// ---- POST /api/v1/agendas ----
const createAgendaSchema = z.object({
    title: titleSchema,
    day: daySchema,
    time: timeSchema,
    location: locationSchema,
    status: statusSchema.optional().default("draft"),
});

// ---- PATCH /api/v1/agendas/:id ----
const updateAgendaSchema = z
    .object({
        title: titleSchema,
        day: daySchema,
        time: timeSchema,
        location: locationSchema,
        status: statusSchema,
    })
    .partial()
    .refine((data) => Object.keys(data).length > 0, { message: "At least one field must be provided" });

export { DAYS, agendaIdParamSchema, listAgendasQuerySchema, createAgendaSchema, updateAgendaSchema };