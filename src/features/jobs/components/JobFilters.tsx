import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { Field, Input } from '@/components/common/Input.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/common/Select.js';
import type { JobFilterValues } from '@/features/jobs/types/jobFilters.js';

interface JobFiltersProps {
  filters: JobFilterValues;
  departments: string[];
  onChange: (filters: JobFilterValues) => void;
}

const TEXT_FILTERS = [
  { key: 'keyword', label: 'Search by keyword', placeholder: 'e.g. Frontend Developer' },
  { key: 'location', label: 'Location', placeholder: 'e.g. Remote' },
  { key: 'experience', label: 'Experience', placeholder: 'e.g. 5+ years' },
] as const;

export function JobFilters({ filters, departments, onChange }: JobFiltersProps) {
  const [isOpen, setIsOpen] = useState(false); // only used on small screens
  return (
    <aside>
      <Button variant="outline" className="w-full justify-between lg:hidden" onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen}>
        Filter jobs {isOpen ? <ChevronUp /> : <ChevronDown />}
      </Button>
      <Card className={`space-y-4 p-5 lg:sticky lg:top-20 lg:block ${isOpen ? 'mt-3' : 'hidden'}`}>
        {TEXT_FILTERS.map(({ key, label, placeholder }) => (
          <Field key={key} label={label} htmlFor={`filter-${key}`}>
            <Input id={`filter-${key}`} placeholder={placeholder} value={filters[key]} onChange={(event) => onChange({ ...filters, [key]: event.target.value })} />
          </Field>
        ))}
        <Field label="Department" htmlFor="filter-department">
          <Select value={filters.department} onValueChange={(department) => onChange({ ...filters, department })}>
            <SelectTrigger id="filter-department"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              {departments.map((department) => <SelectItem key={department} value={department}>{department}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </Card>
    </aside>
  );
}
