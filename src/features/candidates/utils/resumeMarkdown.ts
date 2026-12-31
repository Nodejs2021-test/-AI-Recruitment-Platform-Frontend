/** The tailored resume as a Markdown document. */
export function toResumeMarkdown({ personalInfo, summary, skills, experience, projects, education }: any): string {
  const section = (title: string, items: any[] | undefined, render: (item: any) => string) =>
    items?.length ? `## ${title}\n${items.map(render).join('')}` : '';
  const contact = [personalInfo?.location, personalInfo?.email, personalInfo?.phoneNumber].map((value) => value || '').join(' | ');
  const skillNames = (skills ?? []).map((skill: string) => skill.trim()).filter(Boolean);

  return [
    `# ${personalInfo?.fullName || 'Candidate Name'}\n${contact}\n\n`,
    `## Professional Summary\n${summary || ''}\n\n`,
    skillNames.length ? `## Core Skills\n${skillNames.join(', ')}\n\n` : '',
    section('Work Experience', experience, (job) => {
      const duties = (job.responsibilities ?? []).filter((duty: string) => duty.trim()).map((duty: string) => `- ${duty}\n`).join('');
      return `### ${job.role} - ${job.company}\n*${job.duration || ''}*\n${duties}\n`;
    }),
    section('Projects', projects, (project) => `### ${project.title}\n${project.description}\n\n`),
    section('Education', education, (entry) => `### ${entry.degree} - ${entry.school}\n*${entry.duration || ''}*\n\n`),
  ].join('');
}

export function downloadResume(resume: any): void {
  const url = URL.createObjectURL(new Blob([toResumeMarkdown(resume)], { type: 'text/markdown;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(resume.personalInfo?.fullName || 'Tailored').replace(/\s+/g, '_')}_Optimized_Resume.md`;
  link.click();
  URL.revokeObjectURL(url);
}
