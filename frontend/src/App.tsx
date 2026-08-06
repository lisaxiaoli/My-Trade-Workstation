import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactElement } from 'react';
import { MainLayout } from '@/components/ui/MainLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { ChecklistPage } from '@/pages/ChecklistPage';
import { SupplierPage } from '@/pages/SupplierPage';
import { AssessmentPage } from '@/pages/AssessmentPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { TodoPage } from '@/pages/TodoPage';
import { NewsPage } from '@/pages/NewsPage';

export default function App(): ReactElement {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="checklists" element={<ChecklistPage />} />
          <Route path="suppliers" element={<SupplierPage />} />
          <Route path="assessments" element={<AssessmentPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="todos" element={<TodoPage />} />
          <Route path="news" element={<NewsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
