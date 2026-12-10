// טופס ההוספה של הרשמה (POST /api/enrollments).
// שתי הרשימות מגיעות מהשרת — אותה רשימה שהטבלאות מציגות, ולכן תמיד עדכנית.
// אם רשימה עדיין נטענת או ריקה — אי אפשר לשלוח, כדי לא "לנחש" מזהה.
import { useState } from 'react';

const EMPTY = { studentId: '', courseId: '' };

export default function EnrollmentForm({ onCreate, students, courses }) {
  const [draft, setDraft] = useState(EMPTY);

  const canSubmit = draft.studentId !== '' && draft.courseId !== '';

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    const saved = await onCreate({
      studentId: Number(draft.studentId),
      courseId: Number(draft.courseId),
    });
    if (saved) setDraft(EMPTY);
  }

  return (
    <form className="add-form" onSubmit={handleSubmit}>
      <select
        value={draft.studentId}
        onChange={(e) => setDraft({ ...draft, studentId: e.target.value })}
        aria-label="תלמיד"
        disabled={students.length === 0}
      >
        <option value="">
          {students.length === 0 ? 'אין תלמידים — הוסיפי קודם תלמיד' : 'בחרי תלמיד…'}
        </option>
        {students.map((student) => (
          <option key={student.id} value={student.id}>
            {student.id} — {student.name}
          </option>
        ))}
      </select>
      <select
        value={draft.courseId}
        onChange={(e) => setDraft({ ...draft, courseId: e.target.value })}
        aria-label="קורס"
        disabled={courses.length === 0}
      >
        <option value="">
          {courses.length === 0 ? 'אין קורסים — הוסיפי קודם קורס' : 'בחרי קורס…'}
        </option>
        {courses.map((course) => (
          <option key={course.id} value={course.id}>
            {course.id} — {course.name}
          </option>
        ))}
      </select>
      <button type="submit" disabled={!canSubmit}>
        הוסף הרשמה
      </button>
    </form>
  );
}
