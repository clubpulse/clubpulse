'use client';

import { useState, useTransition, useRef } from 'react';
import { addFinanceEntry } from '@/lib/actions/finance';
import '@/components/phase09c/p9c.css';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES, type EntryType } from '@/lib/types/finance';

interface Props {
  clubId: string
}

export function AddEntryForm({ clubId }: Props) {
  const [entryType, setEntryType] = useState<EntryType>('income');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const categories = entryType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const today = new Date().toISOString().split('T')[0];

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    const fd = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await addFinanceEntry({
        club_id: clubId,
        entry_type: entryType,
        category: fd.get('category') as string,
        description: fd.get('description') as string,
        amount_pounds: fd.get('amount') as string,
        entry_date: fd.get('entry_date') as string,
      });
      if (result.success) {
        setSuccess(true);
        formRef.current?.reset();
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setError(result.error);
      }
    });
  }

  const kind = entryType === 'income' ? '#4ade80' : '#f87171';

  return (
    <section className="p9c p9c-plate p9c-pad" style={{ gap: 14 }} aria-label="Add entry">
      <h2 className="p9c-h2" style={{ margin: 0 }}>Add entry</h2>

      <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
        <div className="p9c-toggle" role="group" aria-label="Entry type" style={{ ['--k' as string]: kind }}>
          <button type="button" aria-pressed={entryType === 'income'} style={{ ['--k' as string]: '#4ade80' }} onClick={() => setEntryType('income')}>Income</button>
          <button type="button" aria-pressed={entryType === 'expense'} style={{ ['--k' as string]: '#f87171' }} onClick={() => setEntryType('expense')}>Expense</button>
        </div>

        <div className="p9c-fieldgroup">
          <label className="p9c-label" htmlFor="fe-category">Category</label>
          <select id="fe-category" name="category" required className="p9c-field">
            <option value="">Select category…</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="p9c-fieldgroup">
          <label className="p9c-label" htmlFor="fe-description">Description</label>
          <input id="fe-description" name="description" type="text" placeholder="Description" required maxLength={200} className="p9c-field" />
        </div>

        <div className="p9c-fieldgroup">
          <label className="p9c-label" htmlFor="fe-amount">Amount</label>
          <div className="p9c-amount">
            <span aria-hidden="true">£</span>
            <input id="fe-amount" name="amount" type="number" placeholder="0.00" step="0.01" min="0.01" required className="p9c-field" />
          </div>
        </div>

        <div className="p9c-fieldgroup">
          <label className="p9c-label" htmlFor="fe-date">Date</label>
          <input id="fe-date" name="entry_date" type="date" defaultValue={today} required className="p9c-field" />
        </div>

        {error && <p className="p9c-status" data-kind="err" role="alert">{error}</p>}
        {success && <p className="p9c-status" data-kind="ok" role="status">Entry added successfully.</p>}

        <button type="submit" disabled={isPending} className="p9c-btn primary">
          {isPending ? 'Saving…' : `Add ${entryType === 'income' ? 'income' : 'expense'}`}
        </button>
      </form>
    </section>
  );
}
