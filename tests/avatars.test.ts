import { expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { CHRISTMAS_AVATARS, avatarImage, avatarKey, isChristmasAvatar, parseAvailableAvatars } from '@/lib/avatars';
it('catalog matches all 50 original PNG files and consecutive numbers exactly',()=>{
  const directory=new URL('../public/assets/avatars/',import.meta.url);
  expect(readdirSync(directory).sort()).toEqual(CHRISTMAS_AVATARS.map(a=>a[1]));
  expect(CHRISTMAS_AVATARS.map(a=>a[0])).toEqual(Array.from({length:50},(_,i)=>String(i+1).padStart(3,'0')));
  const hashes=CHRISTMAS_AVATARS.map(([,file])=>{
    const png=readFileSync(new URL(file,directory));expect(png.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(png.readUInt32BE(16)).toBeGreaterThan(0);expect(png.readUInt32BE(20)).toBeGreaterThan(0);
    return createHash('sha256').update(png).digest('hex');
  });
  expect(new Set(hashes).size).toBe(50);
});
it('maps saved emoji profiles without allowing them as new choices',()=>{
  expect(avatarKey('santa')).toBe('009');expect(avatarImage('santa')).toBe('/assets/avatars/009-santa-claus.png');
  expect(avatarKey('reindeer')).toBe('002');expect(avatarKey('elf')).toBe('016');expect(avatarKey('snowman')).toBe('013');
  expect(isChristmasAvatar('santa')).toBe(false);expect(avatarImage('../../bad')).toBeUndefined();
});
it('validates availability including exhaustion, duplicates and foreign IDs',()=>{
  expect(parseAvailableAvatars([])).toEqual([]);expect(parseAvailableAvatars(['050','001'])).toEqual(['050','001']);
  for(const payload of [['001','001'],['051'],['santa'],{},null])expect(()=>parseAvailableAvatars(payload)).toThrow();
});
