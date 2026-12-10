import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// הגדרה מינימלית — אין proxy בשלב 1 (הדפים סטטיים, בלי קריאות לשרת).
// בשלב 2 נוסיף כאן server.proxy כדי לחבר את הריאקט לשרת האקספרס.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
