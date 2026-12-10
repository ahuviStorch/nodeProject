// שלב 2ה — מקור אמת אחד לכל רשימה.
// טעינה (GET) מתבצעת כאן בלבד, פעם אחת אחרי עליית המסך:
//   • טבלת התלמידים, הרשימה הנפתחת בטופס ההרשמה — אותה רשימת תלמידים;
//   • טבלת הקורסים, הרשימה הנפתחת בטופס ההרשמה — אותה רשימת קורסים;
//   • ההרשמות — רשימה אחת שמשמשת את הטבלה.
// כך הוספה/מחיקה מתעדכנת מיד בכל מקום, ואין עותק שני שיכול להתיישן.
import { coursesApi, enrollmentsApi, studentsApi } from './api/api.js';
import useResource from './hooks/useResource.js';
import StudentsSection from './components/StudentsSection.jsx';
import CoursesSection from './components/CoursesSection.jsx';
import EnrollmentsSection from './components/EnrollmentsSection.jsx';

export default function App() {
  // שלושה useEffects (אחד לכל רשימה) — רצים פעם אחת אחרי הרינדור הראשון.
  // reload() = פקודה מפורשת "תקראי שוב מהשרת":
  //   • תלמיד/קורס חדש צריך להופיע מיד ברשימה הנפתחת של ההרשמה;
  //   • מחיקת תלמיד/קורס מוחקת בשרת גם את הרשמותיו — מרעננים גם אותן.
  const students = useResource(studentsApi.list);
  const courses = useResource(coursesApi.list);
  const enrollments = useResource(enrollmentsApi.list);

  const reloadEnrollments = () => enrollments.reload();

  return (
    <div className="page">
      <h1>שלב 2ה — לקוח מול השרת</h1>
      <p className="hint">
        כל הנתונים מגיעים מהשרת. כדי לערוך או למחוק — לוחצים על שורה ובוחרים פעולה.
        <button
          type="button"
          className="link-button"
          onClick={() => {
            students.reload();
            courses.reload();
            enrollments.reload();
          }}
        >
          רענון מהשרת
        </button>
      </p>

      <StudentsSection resource={students} onTreeChanged={reloadEnrollments} />
      <CoursesSection resource={courses} onTreeChanged={reloadEnrollments} />
      <EnrollmentsSection
        resource={enrollments}
        students={students}
        courses={courses}
      />
    </div>
  );
}
