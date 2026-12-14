import { beforeEach, expect, it, vi } from 'vitest';
import { fantaId } from './fanta-fixture';
import { parseOfficialAdmin, parseOfficialFanta } from '@/lib/fanta-official-contracts';

const roster = Array.from({ length: 9 }, (_, index) => ({
  id: fantaId(index + 1), firstName: `Persona ${index + 1}`, lastName: 'Prova', avatarId: 'elf',
}));
const members = roster.slice(1, 8).map(person => person.id);
const publicGame = () => ({ id: fantaId(90), ownerId: roster[0].id, revision: 1,
  now: '2026-12-14T20:00:00Z', teamClosesAt: '2026-12-20T20:00:00Z', phase: 'teams',
  participants: roster, team: { members, captainId: members[0] } });
const adminGame = () => ({ revision: 1, now: '2026-12-14T20:00:00Z',
  teamClosesAt: '2026-12-20T20:00:00Z', participants: roster,
  teams: [{ ownerId: roster[0].id, members, captainId: members[0], revision: 1 }] });

it('accepts only the owner team and the official drawn roster', () => {
  expect(parseOfficialFanta(null)).toBeNull();
  expect(parseOfficialFanta(publicGame())?.team?.members).toEqual(members);
  expect(parseOfficialAdmin(adminGame()).teams).toHaveLength(1);
  const invalid = [
    { members: [roster[0].id], captainId: roster[0].id },
    { members: [members[0], members[0]], captainId: members[0] },
    { members: [fantaId(99)], captainId: fantaId(99) },
    { members, captainId: roster[8].id },
  ];
  for (const team of invalid) expect(() => parseOfficialFanta({ ...publicGame(), team })).toThrow();
});

const state = vi.hoisted(() => ({ account: { participating: true }, rpc: vi.fn() }));
vi.mock('@/lib/auth', () => ({ requireAccount: async () => state.account }));
vi.mock('@/lib/fanta-official', () => ({ officialFantaRpc: state.rpc }));
import { GET, PATCH } from '@/app/api/fanta/team/route';

beforeEach(() => { state.account = { participating: true }; state.rpc.mockReset().mockResolvedValue(publicGame()); });

it('rejects a user who is not enrolled before reading the Fanta data', async () => {
  state.account = { participating: false };
  const response = await GET(new Request('http://localhost/api/fanta/team'));
  expect(response.status).toBe(403);
  expect(state.rpc).not.toHaveBeenCalled();
});

it('sends only the authenticated user selection to the save RPC', async () => {
  const request = new Request('http://localhost/api/fanta/team', { method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ revision: 0, members, captainId: members[0] }) });
  const response = await PATCH(request);
  expect(response.status).toBe(200);
  expect(state.rpc).toHaveBeenCalledWith('fanta_official_save_team', {
    p_revision: 0, p_members: members, p_captain_id: members[0],
  });
  expect(JSON.stringify(state.rpc.mock.calls)).not.toContain('ownerId');
});

it('rejects a client supplied owner and malformed selections', async () => {
  for (const body of [
    { revision: 0, members, captainId: members[0], ownerId: roster[0].id },
    { revision: 0, members: [members[0], members[0]], captainId: members[0] },
    { revision: 0, members, captainId: 'invalid' },
  ]) {
    const response = await PATCH(new Request('http://localhost/api/fanta/team', { method: 'PATCH',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));
    expect(response.status).toBe(400);
  }
  expect(state.rpc).not.toHaveBeenCalled();
});
