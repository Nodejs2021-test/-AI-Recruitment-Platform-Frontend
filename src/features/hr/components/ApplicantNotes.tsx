import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { Input } from '@/components/common/Input.js';
import { useAddNoteMutation } from '@/features/candidates/services/candidatesApi.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

export function ApplicantNotes({ applicationId, notes }: { applicationId: number; notes: any[] }) {
  const [text, setText] = useState('');
  const [addNote, { isLoading }] = useAddNoteMutation();

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    try {
      await addNote({ id: applicationId, note: text.trim() }).unwrap();
      setText('');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to add note'));
    }
  };

  return (
    <Card className="space-y-4 p-5 sm:p-6">
      <div>
        <h3 className="text-base font-semibold">Internal notes</h3>
        <p className="text-sm text-muted-foreground">Only visible to HR.</p>
      </div>
      {notes.length > 0 && (
        <ul className="max-h-60 divide-y overflow-y-auto">
          {notes.map((note) => (
            <li key={note.id} className="py-3 text-sm first:pt-0">
              <p className="flex justify-between gap-3"><span className="font-medium">{note.author?.fullName || 'HR Member'}</span><span className="text-xs text-muted-foreground">{new Date(note.createdAt).toLocaleDateString()}</span></p>
              <p className="mt-0.5 break-words text-muted-foreground">{note.note}</p>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={save} className="flex gap-2">
        <Input aria-label="New note" placeholder="Add a note" value={text} onChange={(event) => setText(event.target.value)} />
        <Button type="submit" className="shrink-0" disabled={!text.trim()} isLoading={isLoading}>Add Note</Button>
      </form>
    </Card>
  );
}
