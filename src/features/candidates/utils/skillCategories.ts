const OTHER = 'Others';

const KEYWORDS: Record<string, string[]> = {
  'Frontend': ['html', 'css', 'javascript', 'js', 'typescript', 'ts', 'react', 'angular', 'vue', 'svelte', 'bootstrap', 'tailwind', 'tailwindcss', 'jquery', 'next.js', 'nextjs', 'gatsby', 'webpack', 'sass', 'less', 'redux', 'frontend', 'front-end'],
  'Backend': ['node', 'nodejs', 'express', 'python', 'django', 'flask', 'fastapi', 'ruby', 'rails', 'php', 'laravel', 'codeigniter', 'symfony', 'java', 'spring', 'kotlin', 'go', 'golang', 'rust', 'c++', 'c#', '.net', 'asp.net', 'rest', 'graphql', 'backend', 'back-end', 'nest.js', 'nestjs'],
  'Database': ['sql', 'mysql', 'postgresql', 'postgres', 'sqlite', 'mongodb', 'mongoose', 'redis', 'supabase', 'firebase', 'oracle', 'mariadb', 'elasticsearch', 'cassandra', 'dynamodb', 'database', 'db'],
  'DevOps & Tools': ['docker', 'kubernetes', 'git', 'github', 'gitlab', 'aws', 'azure', 'gcp', 'ci/cd', 'jenkins', 'ansible', 'terraform', 'linux', 'nginx', 'apache', 'heroku', 'vercel', 'netlify', 'devops', 'tools'],
};

// Whole words only, so that JavaScript is not Java and Django is not Go. "CSS3" still counts as CSS.
const PATTERNS = Object.entries(KEYWORDS).map(([category, words]) => {
  const escaped = words.map((word) => word.replace(/[.+#/]/g, '\\$&')).join('|');
  return [category, new RegExp(`(^|[^a-z0-9.+#])(${escaped})\\d*(?![a-z0-9+#])`)] as const;
});

export const categorizeSkills = (skillRatings?: any[]): Record<string, any[]> => {
  const categories: Record<string, any[]> = Object.fromEntries([...Object.keys(KEYWORDS), OTHER].map((name) => [name, []]));
  for (const rating of skillRatings ?? []) {
    const name = rating.skill?.name?.toLowerCase() || '';
    categories[PATTERNS.find(([, pattern]) => pattern.test(name))?.[0] ?? OTHER].push(rating);
  }
  return Object.fromEntries(Object.entries(categories).filter(([, list]) => list.length > 0));
};
