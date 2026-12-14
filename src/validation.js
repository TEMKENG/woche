import * as z from 'zod/mini';

// Validate without replacing records with parsed projections: unknown fields,
// sync revisions and tombstones must survive the v1 normalization path.
z.config({ jitless: true });
const list = z.custom(Array.isArray);
const title = z.string().check(z.regex(/\S/));
export const ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;
export const stateSchema = z.object({ tasks: list });
export const taskSchema = z.object({ title });
export const ideaSchema = z.object({ id: z.string().check(z.regex(ID_PATTERN)), title });
export const sessionSchema = z.object({
  taskId: z.string(),
  seconds: z.union([z.number(), z.string()]).check(z.refine(value => Number.isFinite(Number(value)) && Number(value) > 0)),
});

const envelope = z.object({ app: z.optional(z.literal('woche')) });
const version = z.optional(z.union([z.literal(1), z.literal('1')]));
const importSchema = z.object({
  tasks: list,
  sessions: z.optional(list),
  ideas: z.optional(list),
  categoryDefinitions: z.optional(list),
});
const listNames = {
  tasks: 'Aufgabenliste', sessions: 'Zeiterfassungsliste', ideas: 'Ideenliste', categoryDefinitions: 'Kategorienliste',
};

export function importSource(payload) {
  const header = envelope.safeParse(payload);
  if (!header.success) {
    throw new Error(header.error.issues[0].path.length
      ? 'Diese Datei stammt nicht aus woche.' : 'Die Datei enthält kein woche.-Datenobjekt.');
  }
  const source = payload.state ?? payload;
  if (!version.safeParse(payload.version).success || !version.safeParse(source.version).success) {
    throw new Error('Diese Exportversion wird nicht unterstützt.');
  }
  const result = importSchema.safeParse(source);
  if (!result.success) {
    const field = result.error.issues[0].path[0];
    throw new Error(`Der Export enthält keine gültige ${listNames[field] || listNames.tasks}.`);
  }
  return source;
}
