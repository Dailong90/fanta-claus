import { isObject } from '@/lib/contracts';
import { isAvatar } from '@/lib/identity-contracts';
import { isUuid } from '@/lib/simulation-contracts';

export type RegistryPerson = { id: string; firstName: string; lastName: string; avatarId: string };
export type RuleKind = 'category' | 'malus' | 'special';
export type RuleContent = { key: string; kind: RuleKind; label: string; description: string; active: boolean; order: number };
export type GiftRule = RuleContent;
export type OfficialRule = RuleContent & { points: number | null; threshold: number | null };
export type GiftRecord = { recipientId: string; delivery: 'delivered' | 'not_delivered'; categoryKey: string | null; notes: string; malusKeys: string[]; manualSpecialKeys: string[]; revision: number };
export type GiftRegistry = { revision: number; published: boolean; exchangeStarted: boolean; participants: RegistryPerson[]; gifts: GiftRecord[]; rules: GiftRule[] };
export type RulesRegistry = { revision: number; published: boolean; exchangeStarted: boolean; rules: OfficialRule[] };

function bad(): never { throw new Error('Dati della registrazione non validi.'); }
function obj(v: unknown): Record<string, unknown> { return isObject(v) ? v : bad(); }
function text(v: unknown, max = 100): string { return typeof v === 'string' && v.trim().length > 0 && v.length <= max ? v : bad(); }
function integer(v: unknown, min = 0): number { return typeof v === 'number' && Number.isInteger(v) && v >= min ? v : bad(); }
function list<T>(v: unknown, fn: (x: unknown) => T): T[] { return Array.isArray(v) ? v.map(fn) : bad(); }
function person(v: unknown): RegistryPerson {
  const r = obj(v);
  if (!isUuid(r.id) || !isAvatar(r.avatarId)) bad();
  return { id: r.id, firstName: text(r.firstName, 80), lastName: text(r.lastName, 80), avatarId: r.avatarId };
}
function safeCopy(value: string) { return value.replace(/[+\-−]\s*\d+(?:[.,]\d+)?\s*(?:punti?|pts?|pt\b)?/gi, '').replace(/[×x]\s*\d+(?:[.,]\d+)?/gi, '').replace(/\s{2,}/g, ' ').trim(); }
function content(v: unknown, hideEffects = false): RuleContent {
  const r = obj(v);
  if (!['category','malus','special'].includes(String(r.kind)) || typeof r.active !== 'boolean') bad();
  const label=text(r.label), description=text(r.description, 400);
  return { key: text(r.key, 40), kind: r.kind as RuleKind, label: hideEffects?safeCopy(label):label, description: hideEffects?safeCopy(description):description, active: r.active, order: integer(r.order) };
}
function gift(v: unknown): GiftRecord {
  const r = obj(v);
  if (!isUuid(r.recipientId) || !['delivered','not_delivered'].includes(String(r.delivery)) || (r.categoryKey !== null && typeof r.categoryKey !== 'string')) bad();
  return { recipientId: r.recipientId, delivery: r.delivery as GiftRecord['delivery'], categoryKey: r.categoryKey as string | null,
    notes: typeof r.notes === 'string' ? r.notes : bad(), malusKeys: list(r.malusKeys, x => text(x,40)),
    manualSpecialKeys: list(r.manualSpecialKeys, x => text(x,40)), revision: integer(r.revision,1) };
}
function registryBase(v: unknown, hideEffects = false) {
  const r = obj(v);
  if (typeof r.published !== 'boolean' || typeof r.exchangeStarted !== 'boolean') bad();
  const participants = list(r.participants, person), ids = new Set(participants.map(x => x.id));
  if (ids.size !== participants.length) bad();
  const rules = list(r.rules, x => content(x,hideEffects));
  if (new Set(rules.map(x => x.key)).size !== rules.length) bad();
  return { revision: integer(r.revision), published: r.published, exchangeStarted:r.exchangeStarted, participants, rules };
}
export function parseGiftRegistry(v: unknown): GiftRegistry {
  const r = obj(v), base = registryBase(v,true);
  if (typeof r.exchangeStarted !== 'boolean') bad();
  const gifts = list(r.gifts, gift);
  if (new Set(gifts.map(x => x.recipientId)).size !== gifts.length || gifts.some(x => !base.participants.some(p => p.id === x.recipientId))) bad();
  return { ...base, exchangeStarted: r.exchangeStarted, gifts, rules: base.rules };
}
export function parseRulesRegistry(v: unknown): RulesRegistry {
  const row=obj(v);
  if(typeof row.published!=='boolean'||typeof row.exchangeStarted!=='boolean')bad();
  const rules = list(row.rules, x => {
    const r = obj(x), c = content(x);
    return { ...c, points: r.points === null ? null : typeof r.points === 'number' && Number.isFinite(r.points) ? r.points : bad(),
      threshold: r.threshold === null ? null : integer(r.threshold,1) };
  });
  if (new Set(rules.map(x => x.key)).size !== rules.length) bad();
  return { revision:integer(row.revision), published:row.published, exchangeStarted:row.exchangeStarted, rules };
}
