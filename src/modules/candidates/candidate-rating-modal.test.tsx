import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { CandidateRatingModal } from './candidate-rating-modal.component.js';
import { categorizeSkills } from './skill-categories.js';

const analysed = { status: 'COMPLETED' as const, message: null, skills: [{ name: 'React', rating: 8 }, { name: 'Docker', rating: 4 }] };
const setup = (cvAnalysis: any) => {
  const onSave = vi.fn();
  const onAnalyse = vi.fn();
  render(
    <CandidateRatingModal
      ratingApp={{ id: 5, job: { requiredSkills: ['SQL'] } }}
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
const start = () => screen.getByRole('button', { name: 'Start Assessment' }) as HTMLButtonElement;

afterEach(cleanup);

test('CV ratings are fixed, while own skills are added with a rating and wrong ones removed', () => {
  const { onSave } = setup(analysed);
  expect(screen.getByText('CV rating 8/10')).toBeTruthy();
  expect(screen.queryByRole('group')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Remove Docker' }));
  add('react'); // already listed
  add('Rust');
  expect(start().disabled).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: '3 of 5 stars' }));
  fireEvent.click(start());
  expect(onSave).toHaveBeenCalledWith([{ skillName: 'React', rating: 8 }, { skillName: 'Rust', rating: 6 }]);
});

test('a removed CV skill comes back with its CV rating', () => {
  const { onSave } = setup(analysed);
  fireEvent.click(screen.getByRole('button', { name: 'Remove Docker' }));
  add('docker');
  fireEvent.click(start());
  expect(onSave).toHaveBeenCalledWith([{ skillName: 'React', rating: 8 }, { skillName: 'Docker', rating: 4 }]);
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
