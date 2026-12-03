// IDs follow the existing PNG numbering. Paths are explicit so renames cannot go unnoticed.
export const CHRISTMAS_AVATARS = [
  ['001', '001-grandmother.png'], ['002', '002-reindeer.png'],
  ['003', '003-angel.png'], ['004', '004-fox.png'],
  ['005', '005-girl.png'], ['006', '006-girl-1.png'],
  ['007', '007-boy.png'], ['008', '008-gnome.png'],
  ['009', '009-santa-claus.png'], ['010', '010-penguin.png'],
  ['011', '011-cat.png'], ['012', '012-tree.png'],
  ['013', '013-snowman.png'], ['014', '014-nutcracker.png'],
  ['015', '015-bear.png'], ['016', '016-elf.png'],
  ['017', '017-angel-1.png'], ['018', '018-boy-1.png'],
  ['019', '019-bear-1.png'], ['020', '020-elf-1.png'],
  ['021', '021-gingerbread-man.png'], ['022', '022-star.png'],
  ['023', '023-boy-2.png'], ['024', '024-rabbit.png'],
  ['025', '025-grandfather.png'], ['026', '026-woman.png'],
  ['027', '027-girl-2.png'], ['028', '028-man.png'],
  ['029', '029-girl-3.png'], ['030', '030-boy-3.png'],
  ['031', '031-gift.png'], ['032', '032-reindeer-1.png'],
  ['033', '033-woman-1.png'], ['034', '034-woman-2.png'],
  ['035', '035-boy-4.png'], ['036', '036-elf-2.png'],
  ['037', '037-acorn.png'], ['038', '038-clown.png'],
  ['039', '039-clown-1.png'], ['040', '040-girl-4.png'],
  ['041', '041-girl-5.png'], ['042', '042-woman-3.png'],
  ['043', '043-man-1.png'], ['044', '044-santa-claus-1.png'],
  ['045', '045-boy-5.png'], ['046', '046-bauble.png'],
  ['047', '047-owl.png'], ['048', '048-woman-4.png'],
  ['049', '049-man-2.png'], ['050', '050-man-3.png'],
] as const;
export type ChristmasAvatarId = typeof CHRISTMAS_AVATARS[number][0];
export function isChristmasAvatar(value: unknown): value is ChristmasAvatarId {
  return CHRISTMAS_AVATARS.some(([id]) => id === value);
}
// Existing real profiles keep their saved value. Fictional simulation profiles keep their four choices.
const legacyAvatars = { santa: '009', reindeer: '002', elf: '016', snowman: '013' } as const;
export function avatarKey(value: string): ChristmasAvatarId | null {
  if (isChristmasAvatar(value)) return value;
  return Object.hasOwn(legacyAvatars, value) ? legacyAvatars[value as keyof typeof legacyAvatars] : null;
}
export function avatarImage(value: string): string | undefined {
  const key = avatarKey(value);
  const avatar = CHRISTMAS_AVATARS.find(([id]) => id === key);
  return avatar ? `/assets/avatars/${avatar[1]}` : undefined;
}
export function parseAvailableAvatars(value: unknown): ChristmasAvatarId[] {
  if (!Array.isArray(value) || !value.every(isChristmasAvatar) || new Set(value).size !== value.length) throw new Error('Disponibilità avatar non valida.');
  return value;
}
