// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import RulesAnnouncement from '@/components/RulesAnnouncement';

it('announces the rules and links to them', () => {
  render(<RulesAnnouncement />);
  expect(screen.getByText('Le categorie sono disponibili!')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Scopri le categorie' }).getAttribute('href')).toBe('/profilo/regole');
});
