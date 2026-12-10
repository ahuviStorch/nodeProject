// טופס ההוספה של תלמיד (POST /api/students).
// רכיב נפרד מפני שהוא מחזיק State משלו (ערכי השדות) — וכך הקלדה
// בטופס לא גוררת רינדור של כל האפליקציה.
import { useState } from 'react';

const EMPTY = { name: '', age: '' };

export default function StudentForm({ onCreate }) {
  const [draft, setDraft] = useState(EMPTY);

  async function handleSubmit(e) {
    e.preventDefault();
    const name = draft.name.trim();
    // ולידציה מקומית — אותה בדיקה שהשרת עושה, אבל מיידית
    if (name === '') return;
    const age = draft.age === '' ? undefined : Number(draft.age);
    const saved = await onCreate({ name, age });
    if (saved) setDraft(EMPTY);
  }

  return (
    <form className="add-form" onSubmit={handleSubmit}>
      <input
        value={draft.name}
        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        placeholder="שם מלא"
        aria-label="שם מלא"
      />
      <input
        type="number"
        min="0"
        value={draft.age}
        onChange={(e) => setDraft({ ...draft, age: e.target.value })}
        placeholder="גיל"
        aria-label="גיל"
      />
      <button type="submit">הוסף תלמיד</button>
    </form>
  );
}
