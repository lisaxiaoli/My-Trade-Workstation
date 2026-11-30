import { useState, type ReactElement } from 'react';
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

const FILTER_SIDEBAR_COLLAPSED_KEY = 'calendar-priority-sidebar-collapsed';

function readFilterSidebarCollapsed(): boolean {
  return window.localStorage.getItem(FILTER_SIDEBAR_COLLAPSED_KEY) === 'true';
}

/** 日程页目前只有月视图。日 / 周只占分段样式，不切换数据。 */
function MonthViewSwitch(): ReactElement {
  return (
    <div className="calendar-segment" role="tablist" aria-label="日历视图">
      <span className="calendar-segment-thumb" aria-hidden="true" />
      <button type="button" className="calendar-segment-item" disabled>
        日
      </button>
      <button type="button" className="calendar-segment-item" disabled>
        周
      </button>
      <button type="button" className="calendar-segment-item is-active" aria-selected="true">
        月
      </button>
    </div>
  );
}

export function CalendarPage(): ReactElement {
  const navigate = useNavigate();
  const [filterCollapsed, setFilterCollapsed] = useState(readFilterSidebarCollapsed);

  const toggleFilterCollapsed = (): void => {
    setFilterCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem(FILTER_SIDEBAR_COLLAPSED_KEY, String(next));
      return next;
    });
  };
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
    <div className="calendar-apple">
      {favoriteCountries.length === 0 ? (
        <div className="calendar-apple-banner">
          <Alert
            className="calendar-apple-alert"
            type="info"
            showIcon
            message="尚未设置节日国家"
            description="在节日管理中最多收藏 3 个跟进国家后，月历将显示该国公休短名，悬停可看详情。"
            action={
              <Button
                size="small"
                className="calendar-apple-btn"
                onClick={() => void navigate('/calendar/holidays')}
              >
                去设置
              </Button>
            }
          />
        </div>
      ) : null}

      <div className="calendar-apple-toolbar">
        <MonthViewSwitch />
        <div className="flex flex-wrap items-center justify-end gap-2">
          {favoriteCountries.length > 0 ? (
            <Select
              size="middle"
              className="calendar-apple-select min-w-[180px]"
              placeholder="查看节日国家"
              value={activeCountry ?? undefined}
              options={countryOptions}
              loading={switchingCountry}
              classNames={{ popup: { root: 'calendar-apple-popup' } }}
              onChange={(code: string) => {
                void setActiveCountry(code);
              }}
            />
          ) : null}
          <Button
            className="calendar-apple-btn"
            icon={<SettingOutlined />}
            onClick={() => void navigate('/calendar/holidays')}
          >
            节日管理
          </Button>
        </div>
      </div>

      <Spin
        spinning={loading || holidayLoading || switchingCountry}
        wrapperClassName="calendar-apple-spin"
      >
        <div className={`calendar-apple-shell${filterCollapsed ? ' is-filter-collapsed' : ''}`}>
          <aside className="calendar-apple-sidebar">
            <CalendarPriorityFilterPanel
              value={priorityFilter}
              counts={priorityCounts}
              collapsed={filterCollapsed}
              onToggleCollapsed={toggleFilterCollapsed}
              onChange={setPriorityFilter}
            />
          </aside>

          <div className="calendar-apple-main">
            <div className="calendar-month-view">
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
          </div>

          <div className="calendar-apple-detail">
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
