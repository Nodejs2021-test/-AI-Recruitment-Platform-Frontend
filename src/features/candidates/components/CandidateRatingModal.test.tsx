import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { CandidateRatingModal } from '@/features/candidates/components/CandidateRatingModal.js';
import { categorizeSkills } from '@/features/candidates/utils/skillCategories.js';

const analysed = { status: 'COMPLETED' as const, message: null, skills: [{ name: 'React', rating: 8 }, { name: 'Docker', rating: 4 }] };
const setup = (cvAnalysis: any, application = {}) => {
  const onSave = vi.fn();
  const onAnalyse = vi.fn();
  render(
    <CandidateRatingModal
      ratingApp={{ id: 5, job: { requiredSkills: ['SQL'] }, ...application }}
      cvAnalysis={cvAnalysis}
      onClose={() => {}} onSave={onSave} isPending={false} onAnalyse={onAnalyse} isAnalysing={false}
    />
  );
  return { onSave, onAnalyse };
};
const add = (name: string) => {
  fireEvent.change(screen.getByRole('textbox', { name: 'Add a skill' }), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: 'Add' }));
};
const rate = (skill: string, stars: number) =>
  fireEvent.click(within(screen.getByRole('group', { name: `Rate ${skill}` })).getByRole('button', { name: `${stars} of 5 stars` }));
const start = () => screen.getByRole('button', { name: 'Start Assessment' }) as HTMLButtonElement;

afterEach(cleanup);

test('each skill is rated on its own and unrated skills are left out', () => {
  const { onSave } = setup(analysed);
  expect(screen.getByText('Estimate from your CV: 4 of 5')).toBeTruthy();
  expect(start().disabled).toBe(true);
  add('react'); // already listed
  add('Rust');
  rate('Rust', 3);
  rate('React', 5);
  rate('Docker', 2);
  rate('Docker', 2); // choosing the same star again clears it
  expect(screen.getByText('2 of 3 skills rated')).toBeTruthy();
  fireEvent.click(start());
  expect(onSave).toHaveBeenCalledWith([{ skillName: 'Rust', rating: 6 }, { skillName: 'React', rating: 10 }]);
});

test('a removed skill can be added again and rated', () => {
  const { onSave } = setup(analysed);
  fireEvent.click(screen.getByRole('button', { name: 'Remove Docker' }));
  add('docker');
  rate('Docker', 1);
  fireEvent.click(start());
  expect(onSave).toHaveBeenCalledWith([{ skillName: 'Docker', rating: 2 }]);
});

test('saved ratings are shown again and can be changed', () => {
  const saved = [{ rating: 4, skill: { name: 'React' } }, { rating: 6, skill: { name: 'Rust' } }];
  const { onSave } = setup(analysed, { status: 'SKILL_RATED', skill_ratings: saved });
  const pressed = (skill: string) => within(screen.getByRole('group', { name: `Rate ${skill}` })).getByRole('button', { pressed: true }).getAttribute('aria-label');
  expect([pressed('React'), pressed('Rust')]).toEqual(['2 of 5 stars', '3 of 5 stars']);
  rate('React', 4);
  fireEvent.click(start());
  expect(onSave).toHaveBeenCalledWith([{ skillName: 'Rust', rating: 6 }, { skillName: 'React', rating: 8 }]);
});

test('after a failed analysis the candidate can repeat it or add skills by hand', () => {
  const { onAnalyse } = setup({ status: 'FAILED', message: 'The AI service is currently unavailable.', skills: [] });
  expect(screen.getByText(/currently unavailable/)).toBeTruthy();
  expect(start().disabled).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Analyse again' }));
  expect(onAnalyse).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'SQL' }));
  fireEvent.click(screen.getByRole('button', { name: '4 of 5 stars' }));
  expect(start().disabled).toBe(false);
});

test('skills are grouped by whole words', () => {
  const groups = categorizeSkills(
    ['JavaScript', 'Java', 'Django', 'CSS3', 'Node.js', 'C#', 'ASP.NET Core', 'PostgreSQL', 'Google Analytics', 'CI/CD', 'REST APIs'].map((name) => ({ skill: { name } }))
  );
  const names = Object.fromEntries(Object.entries(groups).map(([group, list]) => [group, list.map((r) => r.skill.name)]));
  expect(names).toEqual({
    Frontend: ['JavaScript', 'CSS3'],
    Backend: ['Java', 'Django', 'Node.js', 'C#', 'ASP.NET Core', 'REST APIs'],
    Database: ['PostgreSQL'],
    'DevOps & Tools': ['CI/CD'],
    Others: ['Google Analytics'],
  });
});
