import type { FantaCategory } from './fanta-contracts';

export function giftPoints(categories: Pick<FantaCategory,'points'>[], bonus=0): number {
  return categories.reduce((max,c)=>Math.max(max,c.points),0)
    + categories.reduce((min,c)=>Math.min(min,c.points),0) + bonus;
}
