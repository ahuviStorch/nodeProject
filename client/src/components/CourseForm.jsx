// טופס ההוספה של קורס (POST /api/courses/create).
import { useState } from 'react';

const EMPTY = { name: '', description: '' };

export default function CourseForm({ onCreate }) {
  const [draft, setDraft] = useState(EMPTY);

  async function handleSubmit(e) {
    e.preventDefault();
    const name = draft.name.trim();
    if (name === '') return; // name חובה — אותו כלל כמו בשרת
    const saved = await onCreate({ name, description: draft.description.trim() });
    if (saved) setDraft(EMPTY);
  }

  return (
    <form className="add-form" onSubmit={handleSubmit}>
      <input
        value={draft.name}
        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        placeholder="שם קורס"
        aria-label="שם קורס"
      />
      <input
        value={draft.description}
        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        placeholder="תיאור"
        aria-label="תיאור"
      />
      <button type="submit">הוסף קורס</button>
    </form>
  );
}
