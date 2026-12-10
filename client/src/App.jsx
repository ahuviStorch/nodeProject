// שלב 1 — סטטי בלבד.
// מסך אחד שמציג את שלוש הישויות זה לצד זה, מ"נתוני דמה" שנמצאים בקוד.
// אין fetch, אין axios, אין useEffect — רק רינדור של מערכים.
import { mockStudents, mockCourses, mockEnrollments } from './mockData.js';

export default function App() {
  return (
    <div className="page">
      <h1>שלב 1 — מסך סטטי</h1>
      <p className="hint">
        הנתונים כאן קבועים בקוד (<code>src/mockData.js</code>). בשלב הבא נחליף אותם בקריאה מהשרת.
      </p>

      <section>
        <h2>תלמידים</h2>
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>name</th>
              <th>age</th>
            </tr>
          </thead>
          <tbody>
            {mockStudents.map((student) => (
              <tr key={student.id}>
                <td>{student.id}</td>
                <td>{student.name}</td>
                <td>{student.age ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>קורסים</h2>
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>name</th>
              <th>description</th>
            </tr>
          </thead>
          <tbody>
            {mockCourses.map((course) => (
              <tr key={course.id}>
                <td>{course.id}</td>
                <td>{course.name}</td>
                <td>{course.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>הרשמות</h2>
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>studentId</th>
              <th>courseId</th>
            </tr>
          </thead>
          <tbody>
            {mockEnrollments.map((enrollment) => (
              <tr key={enrollment.id}>
                <td>{enrollment.id}</td>
                <td>{enrollment.studentId}</td>
                <td>{enrollment.courseId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
