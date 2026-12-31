import type { ReactNode } from 'react';
import { toast } from 'react-toastify';
import { Download, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/common/Button.js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card.js';
import { Field, Input, Textarea } from '@/components/common/Input.js';
import { downloadResume } from '@/features/candidates/utils/resumeMarkdown.js';

interface FieldSpec {
  key: string;
  label: string;
  /** Long text. 'lines' stores one list entry per line. */
  type?: 'text' | 'lines';
}

const PERSONAL_FIELDS: FieldSpec[] = [
  { key: 'fullName', label: 'Full Name' }, { key: 'location', label: 'Location' },
  { key: 'email', label: 'Email' }, { key: 'phoneNumber', label: 'Phone Number' },
];

const LISTS: { key: string; title: string; item: string; empty: object; fields: FieldSpec[] }[] = [
  {
    key: 'experience', title: 'Work Experience', item: 'Experience',
    empty: { company: '', role: '', duration: '', responsibilities: [] },
    fields: [
      { key: 'role', label: 'Role' }, { key: 'company', label: 'Company' }, { key: 'duration', label: 'Duration' },
      { key: 'responsibilities', label: 'Responsibilities (one per line)', type: 'lines' },
    ],
  },
  {
    key: 'projects', title: 'Projects', item: 'Project', empty: { title: '', description: '' },
    fields: [{ key: 'title', label: 'Project Title' }, { key: 'description', label: 'Project Description', type: 'text' }],
  },
  {
    key: 'education', title: 'Education', item: 'Education', empty: { degree: '', school: '', duration: '' },
    fields: [{ key: 'degree', label: 'Degree / Major' }, { key: 'school', label: 'School' }, { key: 'duration', label: 'Duration' }],
  },
];

function EditorField({ id, spec, value, onChange }: { id: string; spec: FieldSpec; value: any; onChange: (value: any) => void }) {
  if (!spec.type) {
    return <Field label={spec.label} htmlFor={id}><Input id={id} value={value || ''} onChange={(e) => onChange(e.target.value)} /></Field>;
  }
  const isLines = spec.type === 'lines';
  return (
    <Field label={spec.label} htmlFor={id} className="md:col-span-full">
      <Textarea
        id={id}
        rows={5}
        value={isLines ? (Array.isArray(value) ? value.join('\n') : '') : value || ''}
        onChange={(e) => onChange(isLines ? e.target.value.split('\n') : e.target.value)}
      />
    </Field>
  );
}

const Section = ({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) => (
  <section className="space-y-4">
    <div className="flex min-h-9 items-center justify-between border-b pb-2">
      <h4 className="text-sm font-semibold">{title}</h4>
      {action}
    </div>
    {children}
  </section>
);

interface OptimizedResumeEditorProps {
  resume: any;
  onChange: (resume: any) => void;
  onBack: () => void;
}

export function OptimizedResumeEditor({ resume, onChange, onBack }: OptimizedResumeEditorProps) {
  const set = (key: string, value: unknown) => onChange({ ...resume, [key]: value });

  const download = () => {
    downloadResume(resume);
    toast.success('Your resume was downloaded.');
  };

  return (
    <Card>
      <CardHeader className="flex-col justify-between gap-4 space-y-0 border-b sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <CardTitle>Tailored resume</CardTitle>
          <CardDescription>This draft was written by AI. Check and edit it, then download it as a Markdown file.</CardDescription>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" onClick={onBack}>Back to Report</Button>
          <Button onClick={download}><Download /> Download</Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-8 pt-6">
        <Section title="Personal Information">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {PERSONAL_FIELDS.map((spec) => (
              <EditorField
                key={spec.key}
                id={`resume-${spec.key}`}
                spec={spec}
                value={resume.personalInfo?.[spec.key]}
                onChange={(value) => set('personalInfo', { ...resume.personalInfo, [spec.key]: value })}
              />
            ))}
          </div>
        </Section>

        <Section title="Professional Summary">
          <Textarea aria-label="Professional summary" rows={5} value={resume.summary || ''} onChange={(e) => set('summary', e.target.value)} />
        </Section>

        <Section title="Core Skills">
          <Field label="Skills" htmlFor="resume-skills" hint="Separate multiple skills with commas.">
            <Input
              id="resume-skills"
              value={Array.isArray(resume.skills) ? resume.skills.join(', ') : ''}
              onChange={(e) => set('skills', e.target.value.split(',').map((skill) => skill.replace(/^\s+/, '')))}
              placeholder="React, TypeScript, Node.js..."
            />
          </Field>
        </Section>

        {LISTS.map((list) => {
          const items: any[] = resume[list.key] || [];
          return (
            <Section
              key={list.key}
              title={list.title}
              action={<Button variant="outline" size="sm" onClick={() => set(list.key, [...items, list.empty])}><Plus /> Add {list.item}</Button>}
            >
              {items.map((item, index) => (
                <div key={index} className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-muted-foreground">{list.item} {index + 1}</p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      aria-label={`Remove ${list.item.toLowerCase()} ${index + 1}`}
                      onClick={() => set(list.key, items.filter((_, i) => i !== index))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <div className={`grid grid-cols-1 gap-4 ${list.fields.length > 2 ? 'md:grid-cols-3' : ''}`}>
                    {list.fields.map((spec) => (
                      <EditorField
                        key={spec.key}
                        id={`resume-${list.key}-${index}-${spec.key}`}
                        spec={spec}
                        value={item[spec.key]}
                        onChange={(value) => set(list.key, items.map((entry, i) => (i === index ? { ...entry, [spec.key]: value } : entry)))}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </Section>
          );
        })}
      </CardContent>
    </Card>
  );
}
