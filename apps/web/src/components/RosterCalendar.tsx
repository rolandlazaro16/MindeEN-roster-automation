'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import FullCalendar from '@fullcalendar/react';
import resourceTimelinePlugin from '@fullcalendar/resource-timeline';
import interactionPlugin from '@fullcalendar/interaction';
import { EventDropArg, EventClickArg } from '@fullcalendar/core';
import { apiClient, Assignment, Site, Guard, Shift, ApiError } from '@/lib/api';
import { statusColor } from '@/lib/roster-colors';
import { useToast } from '@/components/Toast';

const ASSIGNMENT_STATUSES = [
  'OPEN',
  'SCHEDULED',
  'CLOCKED_IN',
  'COMPLETED',
  'LATE',
  'NO_SHOW',
] as const;

function assignmentDateStr(a: Assignment): string {
  return typeof a.date === 'string' ? a.date.split('T')[0] : String(a.date).split('T')[0];
}

export function RosterCalendar() {
  const t = useTranslations('roster');
  const tCommon = useTranslations('common');
  const { show } = useToast();
  const calRef = useRef<FullCalendar>(null);
  const [sites, setSites] = useState<Site[]>([]);
  const [allGuards, setAllGuards] = useState<Guard[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selectedGuard, setSelectedGuard] = useState('');
  const [assignSiteId, setAssignSiteId] = useState('');
  const [assignShiftId, setAssignShiftId] = useState('');
  const [assignDate, setAssignDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [editGuardId, setEditGuardId] = useState('');
  const [editSiteId, setEditSiteId] = useState('');
  const [editShiftId, setEditShiftId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editStatus, setEditStatus] = useState('OPEN');

  const activeGuards = allGuards.filter((x) => x.status === 'ACTIVE');

  const load = useCallback(async () => {
    const start = new Date();
    start.setDate(start.getDate() - 7);
    const end = new Date();
    end.setDate(end.getDate() + 30);
    const [s, g, sh, a] = await Promise.all([
      apiClient.sites(),
      apiClient.guards(),
      apiClient.shifts(),
      apiClient.assignments({
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0],
      }),
    ]);
    setSites(s);
    setAllGuards(g);
    setShifts(sh);
    setAssignments(a);
    return { sites: s, shifts: sh, assignments: a };
  }, []);

  const selectAssignment = (a: Assignment) => {
    setSelectedAssignment(a);
    setEditGuardId(a.guardId || '');
    setEditSiteId(a.siteId);
    setEditShiftId(a.shiftId);
    setEditDate(assignmentDateStr(a));
    setEditStatus(a.status);
  };

  useEffect(() => {
    load()
      .then((data) => {
        if (data && !assignSiteId && data.sites[0]) setAssignSiteId(data.sites[0].id);
        if (data && !assignShiftId && data.shifts[0]) setAssignShiftId(data.shifts[0].id);
      })
      .catch((e) => show(e instanceof Error ? e.message : t('loadFailed'), 'error'));
  }, [load, show, t, assignSiteId, assignShiftId]);

  const resources = sites.map((site) => ({
    id: site.id,
    title: site.clientName,
  }));

  const events = assignments
    .map((a) => {
      const title = a.guard?.name ?? t('openShift');
      const dateStr = assignmentDateStr(a);
      const shift = a.shift || shifts.find((s) => s.id === a.shiftId);
      if (!shift?.startTime || !shift?.endTime) return null;
      return {
        id: a.id,
        resourceId: a.siteId,
        title: `${title} — ${shift.name}`,
        start: `${dateStr}T${shift.startTime}:00`,
        end: `${dateStr}T${shift.endTime}:00`,
        backgroundColor: statusColor(a.status, !!a.attendance?.clockIn),
        borderColor: statusColor(a.status, !!a.attendance?.clockIn),
        extendedProps: { assignment: a },
      };
    })
    .filter(Boolean);

  const handleDrop = async (info: EventDropArg) => {
    const assignment = info.event.extendedProps.assignment as Assignment;
    const newSiteId = info.event.getResources()[0]?.id;
    if (!newSiteId) {
      info.revert();
      return;
    }
    try {
      await apiClient.updateAssignment(assignment.id, {
        siteId: newSiteId,
        guardId: selectedGuard || assignment.guardId,
      });
      const data = await load();
      const updated = data?.assignments.find((x) => x.id === assignment.id);
      if (updated) selectAssignment(updated);
      show(t('assignmentMoved'), 'success');
    } catch (e) {
      info.revert();
      show(e instanceof ApiError ? e.message : t('moveFailed'), 'error');
    }
  };

  const handleEventClick = async (info: EventClickArg) => {
    const a = info.event.extendedProps.assignment as Assignment;
    selectAssignment(a);
    if (!a.guardId && selectedGuard) {
      try {
        await apiClient.updateAssignment(a.id, { guardId: selectedGuard });
        const data = await load();
        const updated = data?.assignments.find((x) => x.id === a.id);
        if (updated) selectAssignment(updated);
        show(t('guardAssigned'), 'success');
      } catch (e) {
        show(e instanceof ApiError ? e.message : t('assignFailed'), 'error');
      }
    }
  };

  const createAssignment = async () => {
    if (!selectedGuard || !assignSiteId || !assignShiftId || !assignDate) {
      show(t('selectAllFields'), 'error');
      return;
    }
    try {
      await apiClient.createAssignment({
        guardId: selectedGuard,
        siteId: assignSiteId,
        shiftId: assignShiftId,
        date: assignDate,
      });
      await load();
      setSelectedAssignment(null);
      show(t('assignmentCreated'), 'success');
    } catch (e) {
      show(e instanceof ApiError ? e.message : t('createFailed'), 'error');
    }
  };

  const saveSelectedAssignment = async () => {
    if (!selectedAssignment || !editSiteId || !editShiftId || !editDate) return;
    try {
      await apiClient.updateAssignment(selectedAssignment.id, {
        guardId: editGuardId || null,
        siteId: editSiteId,
        shiftId: editShiftId,
        date: editDate,
        status: editStatus,
      });
      const data = await load();
      const updated = data?.assignments.find((x) => x.id === selectedAssignment.id);
      if (updated) selectAssignment(updated);
      show(t('assignmentUpdated'), 'success');
    } catch (e) {
      show(e instanceof ApiError ? e.message : t('updateFailed'), 'error');
    }
  };

  const deleteSelectedAssignment = async () => {
    if (!selectedAssignment) return;
    const hasClockIn = !!selectedAssignment.attendance?.clockIn;
    const msg = hasClockIn ? t('confirmDeleteAssignmentClockedIn') : t('confirmDeleteAssignment');
    if (!window.confirm(msg)) return;
    try {
      await apiClient.deleteAssignment(selectedAssignment.id);
      setSelectedAssignment(null);
      await load();
      show(t('assignmentDeleted'), 'success');
    } catch (e) {
      show(e instanceof ApiError ? e.message : t('deleteFailed'), 'error');
    }
  };

  if (sites.length === 0) {
    return (
      <p className="text-slate-600 bg-white p-6 rounded-xl shadow">{t('noSites')}</p>
    );
  }

  if (shifts.length === 0) {
    return (
      <p className="text-slate-600 bg-white p-6 rounded-xl shadow">{t('noShifts')}</p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 items-end bg-white p-4 rounded-xl shadow">
        <div>
          <label className="text-xs text-slate-500 block mb-1">{t('selectGuard')}</label>
          <select
            value={selectedGuard}
            onChange={(e) => setSelectedGuard(e.target.value)}
            className="border rounded px-3 py-2 text-sm min-w-[200px]"
          >
            <option value="">{t('selectOption')}</option>
            {activeGuards.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-slate-500 block mb-1">{t('site')}</label>
          <select
            value={assignSiteId}
            onChange={(e) => setAssignSiteId(e.target.value)}
            className="border rounded px-3 py-2 text-sm"
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.clientName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-slate-500 block mb-1">{t('shift')}</label>
          <select
            value={assignShiftId}
            onChange={(e) => setAssignShiftId(e.target.value)}
            className="border rounded px-3 py-2 text-sm"
          >
            {shifts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.startTime}-{s.endTime})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-slate-500 block mb-1">{t('date')}</label>
          <input
            type="date"
            value={assignDate}
            onChange={(e) => setAssignDate(e.target.value)}
            className="border rounded px-3 py-2 text-sm"
          />
        </div>
        <button
          onClick={createAssignment}
          disabled={!selectedGuard}
          className="bg-mra-primary text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50"
        >
          {t('createAssignment')}
        </button>
        <div className="flex gap-3 text-xs ml-auto">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-roster-success" /> {t('legendGreen')}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-roster-warn" /> {t('legendYellow')}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-roster-danger" /> {t('legendRed')}
          </span>
        </div>
      </div>

      {selectedAssignment && (
        <div className="bg-white p-4 rounded-xl shadow border border-mra-primary/30">
          <h3 className="text-sm font-semibold mb-3">{t('editAssignment')}</h3>
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="text-xs text-slate-500 block mb-1">{t('selectGuard')}</label>
              <select
                value={editGuardId}
                onChange={(e) => setEditGuardId(e.target.value)}
                className="border rounded px-3 py-2 text-sm min-w-[200px]"
              >
                <option value="">{t('openShiftOption')}</option>
                {allGuards.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">{t('site')}</label>
              <select
                value={editSiteId}
                onChange={(e) => setEditSiteId(e.target.value)}
                className="border rounded px-3 py-2 text-sm"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.clientName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">{t('shift')}</label>
              <select
                value={editShiftId}
                onChange={(e) => setEditShiftId(e.target.value)}
                className="border rounded px-3 py-2 text-sm"
              >
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">{t('date')}</label>
              <input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="border rounded px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">{t('status')}</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="border rounded px-3 py-2 text-sm"
              >
                {ASSIGNMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={saveSelectedAssignment}
              className="bg-mra-primary text-white px-4 py-2 rounded-lg text-sm"
            >
              {tCommon('save')}
            </button>
            <button
              type="button"
              onClick={deleteSelectedAssignment}
              className="text-red-600 border border-red-200 px-4 py-2 rounded-lg text-sm"
            >
              {tCommon('delete')}
            </button>
            <button
              type="button"
              onClick={() => setSelectedAssignment(null)}
              className="border border-slate-300 px-4 py-2 rounded-lg text-sm"
            >
              {tCommon('cancel')}
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow p-4">
        <FullCalendar
          ref={calRef}
          plugins={[resourceTimelinePlugin, interactionPlugin]}
          initialView="resourceTimelineWeek"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'resourceTimelineDay,resourceTimelineWeek,resourceTimelineMonth',
          }}
          resources={resources}
          events={events as object[]}
          editable
          droppable
          eventDrop={handleDrop}
          eventClick={handleEventClick}
          height="auto"
          slotMinTime="00:00:00"
          slotMaxTime="24:00:00"
          resourceAreaHeaderContent={t('sitesHeader')}
        />
      </div>
    </div>
  );
}
