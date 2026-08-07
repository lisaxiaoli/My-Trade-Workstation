import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactElement } from 'react';
import { MainLayout } from '@/components/ui/MainLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { ChecklistPage } from '@/pages/ChecklistPage';
import { SupplierAssessmentPage } from '@/pages/SupplierAssessmentPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { HolidayManagePage } from '@/pages/HolidayManagePage';
import { TodoPage } from '@/pages/TodoPage';
import { NewsPage } from '@/pages/NewsPage';

export default function App(): ReactElement {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="checklists" element={<ChecklistPage />} />
          <Route path="supplier-assessments" element={<SupplierAssessmentPage />} />
          <Route path="suppliers" element={<Navigate to="/supplier-assessments" replace />} />
          <Route path="assessments" element={<Navigate to="/supplier-assessments" replace />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="calendar/holidays" element={<HolidayManagePage />} />
          <Route path="todos" element={<TodoPage />} />
          <Route path="news" element={<NewsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
