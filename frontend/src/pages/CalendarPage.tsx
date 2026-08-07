import type { ReactElement } from 'react';
import { Alert, Button, Select, Spin } from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useCalendarTask } from '@/hooks/use-calendar-task';
import { useCalendarHoliday } from '@/hooks/use-calendar-holiday';
import { CalendarMonthView } from '@/components/business/CalendarMonthView';
import { CalendarDayPanel } from '@/components/business/CalendarDayPanel';
import { CalendarTaskFormModal } from '@/components/business/CalendarTaskFormModal';
import { CalendarPriorityFilterPanel } from '@/components/business/CalendarPriorityFilter';
import { CountryFlag } from '@/components/business/CountryFlag';
import { getCountryName } from '@/lib/holiday-countries';

export function CalendarPage(): ReactElement {
  const navigate = useNavigate();
  const {
    loading,
    saving,
    panelMonth,
    setPanelMonth,
    selectedDate,
    setSelectedDate,
    priorityFilter,
    setPriorityFilter,
    priorityCounts,
    tasksByDate,
    selectedTasks,
    formOpen,
    editingTask,
    openCreateForm,
    openEditForm,
    closeForm,
    createTask,
    updateTask,
    toggleTaskStatus,
    deleteTask,
  } = useCalendarTask();

  const {
    holidayLoading,
    switchingCountry,
    favoriteCountries,
    activeCountry,
    getHolidayLabel,
    selectedDayHolidays,
    setActiveCountry,
  } = useCalendarHoliday(panelMonth, selectedDate);

  const countryOptions = favoriteCountries.map((code) => ({
    value: code,
    label: (
      <span className="inline-flex items-center gap-2">
        <CountryFlag code={code} />
        <span>
          {code} {getCountryName(code)}
        </span>
      </span>
    ),
  }));

  return (
    <div className="flex flex-col gap-4">
      {favoriteCountries.length === 0 ? (
        <Alert
          type="info"
          showIcon
          message="尚未设置节日国家"
          description="在节日管理中最多收藏 3 个跟进国家后，月历将显示该国公休短名，悬停可看详情。"
          action={
            <Button
              size="small"
              type="primary"
              onClick={() => void navigate('/calendar/holidays')}
            >
              去设置
            </Button>
          }
        />
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {favoriteCountries.length > 0 ? (
          <Select
            size="middle"
            className="min-w-[160px]"
            placeholder="查看节日国家"
            value={activeCountry ?? undefined}
            options={countryOptions}
            loading={switchingCountry}
            onChange={(code: string) => {
              void setActiveCountry(code);
            }}
          />
        ) : null}
        <Button
          icon={<SettingOutlined />}
          onClick={() => void navigate('/calendar/holidays')}
        >
          节日管理
        </Button>
      </div>

      <Spin spinning={loading || holidayLoading || switchingCountry}>
        <div className="flex flex-col gap-4">
          <div className="calendar-month-view overflow-hidden rounded-2xl bg-white/80 p-4">
            <CalendarMonthView
              value={selectedDate}
              panelMonth={panelMonth}
              tasksByDate={tasksByDate}
              getHolidayLabel={getHolidayLabel}
              activeCountry={activeCountry}
              onSelect={(date) => {
                setSelectedDate(date);
                if (!date.isSame(panelMonth, 'month')) {
                  setPanelMonth(date);
                }
              }}
              onPanelChange={(date) => {
                setPanelMonth(date);
                setSelectedDate(date);
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
            <CalendarPriorityFilterPanel
              value={priorityFilter}
              counts={priorityCounts}
              onChange={setPriorityFilter}
            />
            <CalendarDayPanel
              selectedDate={selectedDate}
              tasks={selectedTasks}
              holidays={selectedDayHolidays}
              activeCountryName={activeCountry ? getCountryName(activeCountry) : null}
              loading={loading}
              onAdd={openCreateForm}
              onEdit={openEditForm}
              onToggleStatus={(task) => {
                void toggleTaskStatus(task);
              }}
              onDelete={(id) => {
                void deleteTask(id);
              }}
            />
          </div>
        </div>
      </Spin>

      <CalendarTaskFormModal
        open={formOpen}
        saving={saving}
        selectedDate={selectedDate}
        editingTask={editingTask}
        onCancel={closeForm}
        onCreate={createTask}
        onUpdate={updateTask}
      />
    </div>
  );
}
