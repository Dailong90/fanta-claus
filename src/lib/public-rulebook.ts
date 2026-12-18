import { isObject } from '@/lib/contracts';
import { parseRulesRegistry, type OfficialRule } from '@/lib/gift-registry-contracts';
import { parseVotingAdmin, type VotingAdmin } from '@/lib/official-voting-contracts';

export type PublicRulebook = { rules: OfficialRule[]; awards: VotingAdmin['awards'] };

export function parsePublicRulebook(value: unknown): PublicRulebook {
  if (!isObject(value)) throw new Error('Regolamento non disponibile.');
  const { rules } = parseRulesRegistry({ revision: 0, published: false, exchangeStarted: false, rules: value.rules });
  const voting = parseVotingAdmin({ revision: 0, closesAt: null, openedAt: null, awards: value.awards });
  if (!voting) throw new Error('Regolamento non disponibile.');
  return { rules, awards: voting.awards };
}
