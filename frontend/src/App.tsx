import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactElement } from 'react';
import { MainLayout } from '@/components/ui/MainLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { ChecklistPage } from '@/pages/ChecklistPage';
import { SupplierAssessmentPage } from '@/pages/SupplierAssessmentPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { HolidayManagePage } from '@/pages/HolidayManagePage';
import { TodoPage } from '@/pages/TodoPage';
import { TradeNewsPage } from '@/pages/TradeNewsPage';
import { NotebookPage } from '@/pages/NotebookPage';
import { NotebookGraphPage } from '@/pages/NotebookGraphPage';
import { PromptTemplatePage } from '@/pages/PromptTemplatePage';
import { TableAssistantPage } from '@/pages/TableAssistantPage';

export default function App(): ReactElement {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="checklists" element={<ChecklistPage />} />
          <Route path="prompt-templates" element={<PromptTemplatePage />} />
          <Route path="supplier-assessments" element={<SupplierAssessmentPage />} />
          <Route path="suppliers" element={<Navigate to="/supplier-assessments" replace />} />
          <Route path="assessments" element={<Navigate to="/supplier-assessments" replace />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="calendar/holidays" element={<HolidayManagePage />} />
          <Route path="notebooks" element={<NotebookPage />} />
          <Route path="notebooks/graph" element={<NotebookGraphPage />} />
          <Route path="table-assistant" element={<TableAssistantPage />} />
          <Route path="todos" element={<TodoPage />} />
          <Route path="trade-news" element={<TradeNewsPage />} />
          <Route path="news" element={<Navigate to="/trade-news" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
