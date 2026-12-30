import { useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button/index.js';
import { Input } from '@/components/ui/Input/index.js';
import { Label } from '@/components/ui/Label/index.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select/index.js';
import {
  formatInterviewSlotLabel,
  getLocalDateInputValue,
  INTERVIEW_TIME_SLOTS,
  isFutureInterviewSlot,
} from '@/modules/interviews/interview-time.js';

export interface AvailabilitySlot {
  date: string;
  timeSlot: string;
}

interface AvailabilityFormProps {
  /** Keeps field ids unique when several forms are on one page. */
  id: string;
  isSubmitting: boolean;
  /** Resolves to true when the slots were saved. */
  onSubmit: (slots: AvailabilitySlot[]) => Promise<boolean>;
}

const EMPTY_SLOT: AvailabilitySlot = { date: '', timeSlot: '' };
const MAX_SLOTS = 5;

export function AvailabilityForm({ id, isSubmitting, onSubmit }: AvailabilityFormProps) {
  const [slots, setSlots] = useState<AvailabilitySlot[]>([EMPTY_SLOT]);
  const [error, setError] = useState('');

  const updateSlot = (index: number, change: Partial<AvailabilitySlot>) => {
    setError('');
    setSlots((current) => current.map((slot, i) => (i === index ? { ...slot, ...change } : slot)));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (slots.some((slot) => !slot.date || !slot.timeSlot)) {
      setError('Choose a date and a time for each row.');
      return;
    }
    if (slots.some((slot) => !isFutureInterviewSlot(slot.date, slot.timeSlot))) {
      setError('Past times are not available. Choose a future time for each date.');
      return;
    }
    if (new Set(slots.map((slot) => `${slot.date} ${slot.timeSlot}`)).size !== slots.length) {
      setError('Each date and time can only be added once.');
      return;
    }
    if (await onSubmit(slots)) setSlots([EMPTY_SLOT]);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {slots.map((slot, index) => (
        <div key={index} className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1 w-full space-y-2">
            <Label htmlFor={`${id}-date-${index}`}>Date</Label>
            <Input
              id={`${id}-date-${index}`}
              type="date"
              value={slot.date}
              min={getLocalDateInputValue()}
              onChange={(e) => updateSlot(index, { date: e.target.value, timeSlot: '' })}
            />
          </div>
          <div className="flex-1 w-full space-y-2">
            <Label htmlFor={`${id}-time-${index}`}>Time slot</Label>
            <Select value={slot.timeSlot} onValueChange={(timeSlot) => updateSlot(index, { timeSlot })}>
              <SelectTrigger id={`${id}-time-${index}`} className="h-10">
                <SelectValue placeholder="Select a slot" />
              </SelectTrigger>
              <SelectContent>
                {INTERVIEW_TIME_SLOTS.map((timeSlot) => (
                  <SelectItem
                    key={timeSlot}
                    value={timeSlot}
                    disabled={Boolean(slot.date) && !isFutureInterviewSlot(slot.date, timeSlot)}
                  >
                    {formatInterviewSlotLabel(timeSlot)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {slots.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-10 w-10 shrink-0 text-muted-foreground hover:text-destructive"
              aria-label={`Remove time ${index + 1}`}
              onClick={() => setSlots((current) => current.filter((_, i) => i !== index))}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      ))}

      <p className="text-xs text-muted-foreground">Submitting again replaces the available times you sent before.</p>

      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}

      <div className="flex flex-col sm:flex-row gap-2">
        <Button type="submit" disabled={isSubmitting} className="h-10">
          {isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</> : 'Submit availability to HR'}
        </Button>
        {slots.length < MAX_SLOTS && (
          <Button type="button" variant="outline" className="h-10" onClick={() => setSlots((current) => [...current, EMPTY_SLOT])}>
            <Plus className="w-4 h-4" /> Add another time
          </Button>
        )}
      </div>
    </form>
  );
}
