import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import CitaDetalleModal from './CitaDetalleModal';
import {
  formatLocalDateStr,
  formatLocalTimeStr,
  formatLocalDateTimeStr,
  localInputToUTCISOString,
  addMinutesToISOString,
  timeStrToMinutes,
  getDayName,
} from '../lib/datetime';

const getTodayLocalStr = () => formatLocalDateStr(new Date());

const getCurrentLocalDateTimeMin = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const h = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${h}:${min}`;
};

export default function Agenda({ session, professionalId, profile: initialProfile }) {
  const [activeTab, setActiveTab] = useState('calendar');
  const [calendarView, setCalendarView] = useState('day');

  const [appointments, setAppointments] = useState([]);
  const [loadingAppts, setLoadingAppts] = useState(true);
  const [selectedDate, setSelectedDate] = useState(getTodayLocalStr());
  const [currentDateObj, setCurrentDateObj] = useState(new Date());

  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [currentProfile, setCurrentProfile] = useState(initialProfile || null);

  const [currentAppt, setCurrentAppt] = useState({
    id: '',
    patient_id: '',
    start_time: '',
    end_time: '',
    status: 'confirmed',
    modalidad: 'presencial',
    comuna: '',
    direccion: '',
    servicio: '',
    notas: '',
  });

  const [patients, setPatients] = useState([]);
  const [patientMode, setPatientMode] = useState('existing');
  const [newPatientData, setNewPatientData] = useState({ full_name: '', phone: '', email: '' });
  const [savingAppt, setSavingAppt] = useState(false);

  const [availability, setAvailability] = useState([]);
  const [availMode, setAvailMode] = useState('range_days');
  const [newAvail, setNewAvail] = useState({
    start_day: 1,
    end_day: 5,
    single_day: 1,
    start_time: '09:00',
    end_time: '18:00',
    slot_duration_minutes: 30,
    interval_minutes: 0,
    valid_from: '',
    valid_until: '',
    is_permanent_schedule: true,
  });

  const user = session?.user || null;
  const activeProfessionalId = professionalId || user?.id;
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  useEffect(() => {
    if (activeProfessionalId) {
      loadAppointments(activeProfessionalId);
      loadAvailability(activeProfessionalId);
      loadPatients(activeProfessionalId);
      fetchProfessionalProfile(activeProfessionalId);
    }
  }, [activeProfessionalId]);

  const fetchProfessionalProfile = async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('servicios, modalidades, comunas_cobertura, clinic_name, full_name, min_booking_hours')
      .eq('id', userId)
      .maybeSingle();

    if (!error && data) {
      setCurrentProfile(data);
    }
  };

  const serviciosDisponibles = Array.isArray(currentProfile?.servicios) ? currentProfile.servicios : [];
  const comunasDisponibles = Array.isArray(currentProfile?.comunas_cobertura) ? currentProfile.comunas_cobertura : [];
  const permitePresencial = currentProfile?.modalidades?.presencial ?? true;
  const permiteDomicilio = currentProfile?.modalidades?.domicilio ?? false;
  const minBookingHours = Number(currentProfile?.min_booking_hours ?? 0);

  const openAppointmentDetail = (appointment) => setSelectedAppointment(appointment);

  const handleEditFromDetail = (appointment) => {
    setCurrentAppt({
      id: appointment.id,
      patient_id: appointment.patient_id,
      start_time: formatLocalDateTimeStr(new Date(appointment.start_time)),
      end_time: appointment.end_time,
      status: appointment.status,
      modalidad: appointment.modalidad || (permitePresencial ? 'presencial' : 'domicilio'),
      comuna: appointment.comuna || '',
      direccion: appointment.direccion || '',
      servicio: appointment.servicio || '',
      notas: appointment.notas || '',
    });
    setPatientMode('existing');
    setModalMode('edit');
    setSelectedAppointment(null);
    setShowModal(true);
  };

  const handleCancelFromDetail = async (appointment) => {
    await handleDeleteAppointment(appointment.id);
    setSelectedAppointment(null);
  };

  const loadAppointments = async (userId) => {
    setLoadingAppts(true);
    const { data, error } = await supabase
      .from('appointments')
      .select('*, patients (full_name, phone, email)')
      .eq('professional_id', userId)
      .order('start_time', { ascending: true });
    if (error) console.error('Error al cargar citas:', error.message);
    setAppointments(data || []);
    setLoadingAppts(false);
  };

  const loadAvailability = async (userId) => {
    const { data } = await supabase.from('availability').select('*').eq('professional_id', userId);
    setAvailability(data || []);
  };

  const loadPatients = async (userId) => {
    const { data, error } = await supabase
      .from('patients')
      .select('id, full_name')
      .eq('professional_id', userId)
      .order('full_name', { ascending: true });
    if (error) console.error('Error al cargar pacientes:', error.message);
    setPatients(data || []);
  };

  const handlePrevPeriod = () => {
    const newDate = new Date(currentDateObj);
    if (calendarView === 'month') newDate.setMonth(newDate.getMonth() - 1);
    else if (calendarView === 'year') newDate.setFullYear(newDate.getFullYear() - 1);
    else if (calendarView === 'week') newDate.setDate(newDate.getDate() - 7);
    else newDate.setDate(newDate.getDate() - 1);
    setCurrentDateObj(newDate);
    setSelectedDate(formatLocalDateStr(newDate));
  };

  const handleNextPeriod = () => {
    const newDate = new Date(currentDateObj);
    if (calendarView === 'month') newDate.setMonth(newDate.getMonth() + 1);
    else if (calendarView === 'year') newDate.setFullYear(newDate.getFullYear() + 1);
    else if (calendarView === 'week') newDate.setDate(newDate.getDate() + 7);
    else newDate.setDate(newDate.getDate() + 1);
    setCurrentDateObj(newDate);
    setSelectedDate(formatLocalDateStr(newDate));
  };

  const handleGoToday = () => {
    const today = new Date();
    setCurrentDateObj(today);
    setSelectedDate(formatLocalDateStr(today));
  };

  const getDurationMinutesFor = (localDateTimeStr) => {
    const [dateStr, timeStr] = localDateTimeStr.split('T');
    const dayOfWeek = new Date(dateStr + 'T00:00:00').getDay();

    const matchingAvail = availability.find((a) => {
      if (a.day_of_week !== dayOfWeek) return false;
      const t = timeStrToMinutes(timeStr);
      if (!(t >= timeStrToMinutes(a.start_time) && t < timeStrToMinutes(a.end_time))) return false;
      if (a.is_permanent_schedule) return true;
      if (a.valid_from && dateStr < a.valid_from) return false;
      if (a.valid_until && dateStr > a.valid_until) return false;
      return true;
    });

    return matchingAvail?.slot_duration_minutes || 30;
  };

  const generateTimeSlotsForSelectedDate = () => {
    if (!selectedDate) return [];
    const dateObj = new Date(selectedDate + 'T00:00:00');
    const dayOfWeek = dateObj.getDay();

    const matchingAvailabilities = availability.filter((a) => {
      if (a.day_of_week !== dayOfWeek) return false;
      if (a.is_permanent_schedule) return true;
      if (a.valid_from && selectedDate < a.valid_from) return false;
      if (a.valid_until && selectedDate > a.valid_until) return false;
      return true;
    });

    let slots = [];
    const nowMs = Date.now();
    const minLeadMs = minBookingHours > 0 ? minBookingHours * 60 * 60 * 1000 : 0;

    matchingAvailabilities.forEach((a) => {
      const [sh, sm] = a.start_time.split(':').map(Number);
      const [eh, em] = a.end_time.split(':').map(Number);

      let currentMinutes = sh * 60 + sm;
      const endMinutes = eh * 60 + em;
      const slotDuration = a.slot_duration_minutes || 30;
      const intervalMinutes = a.interval_minutes || 0;
      const totalStep = slotDuration + intervalMinutes;

      while (currentMinutes + slotDuration <= endMinutes) {
        const h = Math.floor(currentMinutes / 60).toString().padStart(2, '0');
        const m = (currentMinutes % 60).toString().padStart(2, '0');
        const timeStr = `${h}:${m}`;
        const slotDateTime = `${selectedDate}T${timeStr}:00`;

        const slotStart = new Date(`${selectedDate}T${timeStr}:00`);

        const matchedAppt = appointments.find((app) => {
          if (app.status === 'cancelled' || app.status === 'cancelado') return false;
          return formatLocalDateTimeStr(new Date(app.start_time)) === `${selectedDate}T${timeStr}`;
        });

        const isOutsideAvailability = !matchingAvailabilities.some((av) => {
          const t = timeStrToMinutes(timeStr);
          return t >= timeStrToMinutes(av.start_time) && t <= timeStrToMinutes(av.end_time);
        });

        const isPastSlot = slotStart.getTime() < nowMs;
        const isInLeadWindow =
          !matchedAppt &&
          !isPastSlot &&
          minLeadMs > 0 &&
          slotStart.getTime() < nowMs + minLeadMs;

        let isBlocked = false;
        let blockReason = '';
        let blockVariant = 'none'; // 'past' | 'lead' | 'outside' | 'none'

        if (isPastSlot && !matchedAppt) {
          isBlocked = true;
          blockVariant = 'past';
          blockReason = 'Hora pasada';
        } else if (isInLeadWindow) {
          isBlocked = true;
          blockVariant = 'lead';
          blockReason = `Bloqueada por margen (${minBookingHours}h)`;
        } else if (isOutsideAvailability) {
          isBlocked = true;
          blockVariant = 'outside';
          blockReason = 'Fuera de horario';
        }

        if (!slots.some((s) => s.time === timeStr)) {
          slots.push({
            time: timeStr,
            dateTime: slotDateTime,
            appointment: matchedAppt || null,
            isBlocked,
            blockReason,
            blockVariant,
          });
        }

        currentMinutes += totalStep;
      }
    });

    const dayAppointments = appointments.filter((app) => {
      if (app.status === 'cancelled' || app.status === 'cancelado') return false;
      return formatLocalDateStr(new Date(app.start_time)) === selectedDate;
    });

    dayAppointments.forEach((app) => {
      const timeStr = formatLocalTimeStr(new Date(app.start_time));
      const existingSlotIndex = slots.findIndex((s) => s.time === timeStr);

      if (existingSlotIndex >= 0) {
        if (!slots[existingSlotIndex].appointment) {
          slots[existingSlotIndex] = {
            ...slots[existingSlotIndex],
            appointment: app,
            isBlocked: false,
            blockReason: '',
            blockVariant: 'none',
          };
        }
      } else {
        slots.push({
          time: timeStr,
          dateTime: `${selectedDate}T${timeStr}:00`,
          appointment: app,
          isBlocked: false,
          blockReason: '',
          blockVariant: 'none',
        });
      }
    });

    return slots.sort((a, b) => a.time.localeCompare(b.time));
  };

  const timeSlots = generateTimeSlotsForSelectedDate();

  const handleSaveAppointment = async (e) => {
    e.preventDefault();
    if (!user) return;

    if (modalMode === 'create') {
      const selectedDateTime = new Date(currentAppt.start_time);
      const now = new Date();
      if (selectedDateTime < now) {
        alert('No se pueden agendar citas en fechas u horas pasadas.');
        return;
      }
    }

    if (modalMode === 'create' && patientMode === 'new' && !newPatientData.full_name.trim()) {
      alert('Escribe el nombre del nuevo paciente.');
      return;
    }
    if ((modalMode === 'edit' || patientMode === 'existing') && !currentAppt.patient_id) {
      alert('Selecciona un paciente.');
      return;
    }
    if (!currentAppt.start_time) {
      alert('Selecciona fecha y hora.');
      return;
    }
    if (!currentAppt.servicio) {
      alert('Selecciona un servicio.');
      return;
    }
    if (currentAppt.modalidad === 'domicilio') {
      if (!currentAppt.comuna) {
        alert('Selecciona una comuna de cobertura para la atención a domicilio.');
        return;
      }
      if (!currentAppt.direccion.trim()) {
        alert('Ingresa la dirección exacta para la atención a domicilio.');
        return;
      }
    }

    setSavingAppt(true);
    try {
      let patientId = currentAppt.patient_id;

      if (modalMode === 'create' && patientMode === 'new') {
        const newPatientPayload = {
          professional_id: activeProfessionalId,
          full_name: newPatientData.full_name.trim(),
        };
        if (newPatientData.phone.trim()) newPatientPayload.phone = newPatientData.phone.trim();
        if (newPatientData.email.trim()) newPatientPayload.email = newPatientData.email.trim();

        const { data: insertedPatient, error: patientError } = await supabase
          .from('patients')
          .insert([newPatientPayload])
          .select()
          .single();

        if (patientError) {
          alert('Error al registrar el nuevo paciente: ' + patientError.message);
          setSavingAppt(false);
          return;
        }

        patientId = insertedPatient.id;
      }

      const durationMinutes = getDurationMinutesFor(currentAppt.start_time);
      const startTime = localInputToUTCISOString(currentAppt.start_time);
      const endTime = addMinutesToISOString(startTime, durationMinutes);

      const payload = {
        professional_id: activeProfessionalId,
        patient_id: patientId,
        start_time: startTime,
        end_time: endTime,
        status: currentAppt.status,
        modalidad: currentAppt.modalidad,
        comuna: currentAppt.modalidad === 'domicilio' ? currentAppt.comuna : null,
        direccion: currentAppt.modalidad === 'domicilio' ? currentAppt.direccion.trim() : null,
        servicio: currentAppt.servicio,
        notas: currentAppt.notas || '',
      };

      let error;
      if (modalMode === 'create') {
        ({ error } = await supabase.from('appointments').insert([payload]));
      } else {
        ({ error } = await supabase.from('appointments').update(payload).eq('id', currentAppt.id));
      }

      if (error) {
        alert('Error al guardar la cita: ' + error.message);
        return;
      }

      setShowModal(false);
      setPatientMode('existing');
      setNewPatientData({ full_name: '', phone: '', email: '' });
      loadAppointments(activeProfessionalId);
      if (modalMode === 'create' && patientMode === 'new') {
        loadPatients(activeProfessionalId);
      }
    } finally {
      setSavingAppt(false);
    }
  };

  const handleDeleteAppointment = async (id) => {
    if (window.confirm('¿Cancelar esta cita?')) {
      await supabase.from('appointments').delete().eq('id', id);
      loadAppointments(activeProfessionalId);
    }
  };

  const handleAddAvailability = async (e) => {
    e.preventDefault();
    if (!user) return;

    let daysToInsert = [];
    if (availMode === 'single_day') {
      daysToInsert = [Number(newAvail.single_day)];
    } else {
      const start = Number(newAvail.start_day);
      const end = Number(newAvail.end_day);
      if (start <= end) {
        for (let d = start; d <= end; d++) daysToInsert.push(d);
      } else {
        for (let d = start; d <= 6; d++) daysToInsert.push(d);
        for (let d = 0; d <= end; d++) daysToInsert.push(d);
      }
    }

    for (const day of daysToInsert) {
      const hasOverlap = availability.some((av) => {
        if (av.day_of_week !== day) return false;
        return (
          timeStrToMinutes(newAvail.start_time) < timeStrToMinutes(av.end_time) &&
          timeStrToMinutes(newAvail.end_time) > timeStrToMinutes(av.start_time)
        );
      });

      if (hasOverlap) {
        alert('Error: Ya tienes un turno registrado que se cruza o coincide para el día seleccionado.');
        return;
      }
    }

    const payloads = daysToInsert.map((day) => ({
      professional_id: activeProfessionalId,
      day_of_week: day,
      start_time: newAvail.start_time,
      end_time: newAvail.end_time,
      slot_duration_minutes: Number(newAvail.slot_duration_minutes),
      interval_minutes: Number(newAvail.interval_minutes || 0),
      valid_from: newAvail.is_permanent_schedule ? null : newAvail.valid_from,
      valid_until: newAvail.is_permanent_schedule ? null : newAvail.valid_until,
      is_permanent_schedule: newAvail.is_permanent_schedule,
    }));

    const { error } = await supabase.from('availability').insert(payloads);
    if (error) {
      alert('Error al guardar los horarios base.');
      console.error(error);
    } else {
      loadAvailability(activeProfessionalId);
      alert('Turno laboral añadido con éxito.');
    }
  };

  const handleDeleteAvailability = async (id) => {
    await supabase.from('availability').delete().eq('id', id);
    loadAvailability(activeProfessionalId);
  };

  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year, month) => {
    const day = new Date(year, month, 1).getDay();
    return day === 0 ? 6 : day - 1;
  };

  const openCreateModal = (prefillTime) => {
    const targetTime = prefillTime || `${selectedDate}T09:00`;

    let defaultModalidad = 'presencial';
    if (permitePresencial && !permiteDomicilio) defaultModalidad = 'presencial';
    else if (!permitePresencial && permiteDomicilio) defaultModalidad = 'domicilio';

    setCurrentAppt({
      id: '',
      patient_id: '',
      start_time: targetTime,
      end_time: '',
      status: 'confirmed',
      modalidad: defaultModalidad,
      comuna: defaultModalidad === 'domicilio' ? comunasDisponibles[0] || '' : '',
      direccion: '',
      servicio: serviciosDisponibles[0]?.nombre || '',
      notas: '',
    });
    setPatientMode('existing');
    setNewPatientData({ full_name: '', phone: '', email: '' });
    setModalMode('create');
    setShowModal(true);
  };

  return (
    <div className="space-y-4">
      {/* Selector superior: Agenda vs Horarios */}
      <div className="grid grid-cols-2 rounded-2xl bg-slate-200/70 p-1 sm:inline-flex sm:w-auto">
        <button
          onClick={() => setActiveTab('calendar')}
          className={`rounded-xl px-4 py-2.5 text-center text-xs font-extrabold transition cursor-pointer sm:text-sm ${
            activeTab === 'calendar' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Agenda
        </button>
        <button
          onClick={() => setActiveTab('config')}
          className={`rounded-xl px-4 py-2.5 text-center text-xs font-extrabold transition cursor-pointer sm:text-sm ${
            activeTab === 'config' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Horarios de Atención
        </button>
      </div>

      {activeTab === 'calendar' && (
        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-6">
          {/* Controles de fecha y vista */}
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-3.5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={handlePrevPeriod}
                aria-label="Anterior"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-700 hover:bg-slate-100 active:scale-95 cursor-pointer"
              >
                ←
              </button>

              <div className="min-w-0 flex-1 text-center">
                <h2 className="truncate text-sm font-extrabold capitalize text-slate-900 sm:text-base">
                  {calendarView === 'year'
                    ? currentDateObj.getFullYear()
                    : calendarView === 'month'
                    ? currentDateObj.toLocaleString('es-ES', { month: 'long', year: 'numeric' })
                    : `${getDayName(new Date(selectedDate + 'T00:00:00').getDay())} ${selectedDate.split('-').reverse().join('/')}`}
                </h2>
                {selectedDate !== getTodayLocalStr() && (
                  <button
                    onClick={handleGoToday}
                    className="mt-0.5 text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                  >
                    Ir a hoy
                  </button>
                )}
              </div>

              <button
                onClick={handleNextPeriod}
                aria-label="Siguiente"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-700 hover:bg-slate-100 active:scale-95 cursor-pointer"
              >
                →
              </button>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
              <div className="grid grid-cols-4 rounded-xl bg-slate-100 p-1">
                {[
                  { id: 'day', label: 'Día' },
                  { id: 'week', label: 'Semana' },
                  { id: 'month', label: 'Mes' },
                  { id: 'year', label: 'Año' },
                ].map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setCalendarView(v.id)}
                    className={`rounded-lg py-1.5 text-center text-xs font-bold transition cursor-pointer ${
                      calendarView === v.id ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => openCreateModal()}
                className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 active:scale-[0.98] cursor-pointer sm:w-auto sm:text-sm"
              >
                + Nueva Cita
              </button>
            </div>
          </div>

          {calendarView === 'day' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2">
              <div className="flex items-center gap-2">
                <label htmlFor="agenda-date-picker" className="text-xs font-bold text-slate-600">
                  Fecha:
                </label>
                <input
                  id="agenda-date-picker"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setSelectedDate(e.target.value);
                    setCurrentDateObj(new Date(e.target.value + 'T00:00:00'));
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-base font-semibold text-slate-800 sm:text-xs cursor-pointer"
                />
              </div>

              {minBookingHours > 0 && (
                <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-800">
                  Margen mínimo: {minBookingHours}h
                </span>
              )}
            </div>
          )}

          {loadingAppts ? (
            <div className="space-y-2 py-4">
              <div className="h-14 w-full animate-pulse rounded-xl bg-slate-100" />
              <div className="h-14 w-full animate-pulse rounded-xl bg-slate-100" />
              <div className="h-14 w-full animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : (
            <>
              {/* VISTA DÍA */}
              {calendarView === 'day' && (
                <div>
                  {timeSlots.length === 0 ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-6 text-center text-xs font-semibold text-amber-900">
                      No hay horarios laborales configurados para este día.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                      {timeSlots.map((slot, index) => (
                        <div key={index} className="p-2.5 sm:p-3.5">
                          {slot.isBlocked ? (
                            <div className="flex items-center justify-between gap-3 py-1">
                              <span className="w-14 shrink-0 font-mono text-xs font-bold text-slate-400">
                                {slot.time}
                              </span>
                              <span
                                className={`flex-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                  slot.blockVariant === 'past'
                                    ? 'bg-slate-100 text-slate-500'
                                    : slot.blockVariant === 'lead'
                                    ? 'border border-amber-200/80 bg-amber-50 text-amber-800'
                                    : 'bg-red-50 text-red-700'
                                }`}
                              >
                                {slot.blockReason}
                              </span>
                            </div>
                          ) : slot.appointment ? (
                            <div className="flex items-stretch gap-2.5 sm:items-center sm:gap-3.5">
                              <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-sky-600 py-2 font-mono text-xs font-black text-white">
                                {slot.time}
                              </div>

                              <div
                                onClick={() => openAppointmentDetail(slot.appointment)}
                                className="min-w-0 flex-1 rounded-xl border border-sky-200/80 bg-sky-50/50 p-3 transition hover:bg-sky-100/60 cursor-pointer"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="truncate text-xs font-extrabold text-slate-900 capitalize sm:text-sm">
                                    {slot.appointment.patients?.full_name || 'Paciente desconocido'}
                                  </p>
                                  <span
                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      slot.appointment.status === 'confirmed' || slot.appointment.status === 'confirmado'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {slot.appointment.status === 'confirmed' || slot.appointment.status === 'confirmado'
                                      ? 'Confirmada'
                                      : 'Pendiente'}
                                  </span>
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                                  <span className="font-semibold text-sky-800">
                                    {slot.appointment.modalidad === 'domicilio'
                                      ? `Domicilio${slot.appointment.comuna ? ` · ${slot.appointment.comuna}` : ''}`
                                      : 'Consulta'}
                                  </span>
                                  {slot.appointment.servicio && (
                                    <span className="truncate text-slate-500">· {slot.appointment.servicio}</span>
                                  )}
                                </div>

                                {slot.appointment.modalidad === 'domicilio' && slot.appointment.direccion && (
                                  <p className="mt-1 truncate text-[11px] font-medium text-slate-700">
                                    Dir: {slot.appointment.direccion}
                                  </p>
                                )}

                                <div className="mt-2.5 flex items-center gap-2 border-t border-sky-200/60 pt-2">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEditFromDetail(slot.appointment);
                                    }}
                                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-50 cursor-pointer"
                                  >
                                    Editar
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteAppointment(slot.appointment.id);
                                    }}
                                    className="rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                                  >
                                    Cancelar
                                  </button>
                                  <span className="ml-auto text-[11px] font-bold text-sky-700">
                                    Ver ficha →
                                  </span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2 py-0.5">
                              <div className="flex items-center gap-3">
                                <span className="w-14 shrink-0 font-mono text-xs font-bold text-slate-700 sm:text-sm">
                                  {slot.time}
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                  Disponible
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => openCreateModal(`${selectedDate}T${slot.time}`)}
                                className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-sky-600 hover:bg-sky-600 hover:text-white active:scale-95 cursor-pointer"
                              >
                                + Agendar
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* VISTA SEMANA */}
              {calendarView === 'week' && (
                <div>
                  {(() => {
                    const startOfWeek = new Date(currentDateObj);
                    const day = startOfWeek.getDay();
                    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
                    startOfWeek.setDate(diff);

                    const weekDays = Array.from({ length: 7 }).map((_, i) => {
                      const d = new Date(startOfWeek);
                      d.setDate(startOfWeek.getDate() + i);
                      return d;
                    });

                    return (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-7">
                        {weekDays.map((d, index) => {
                          const dateStr = formatLocalDateStr(d);
                          const dayAppts = appointments.filter(
                            (app) =>
                              formatLocalDateStr(new Date(app.start_time)) === dateStr &&
                              app.status !== 'cancelled' &&
                              app.status !== 'cancelado'
                          );
                          const isToday = dateStr === formatLocalDateStr(new Date());
                          return (
                            <div
                              key={index}
                              className={`flex flex-col rounded-xl border p-3 ${
                                isToday ? 'border-sky-300 bg-sky-50/40' : 'border-slate-200 bg-white'
                              }`}
                            >
                              <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2 lg:flex-col lg:text-center">
                                <span className="text-[11px] font-bold uppercase text-slate-400">
                                  {getDayName(d.getDay())}
                                </span>
                                <span className="text-sm font-black text-slate-800">{d.getDate()}</span>
                              </div>
                              <div className="flex-1 space-y-1.5">
                                {dayAppts.map((app) => (
                                  <div
                                    key={app.id}
                                    onClick={() => openAppointmentDetail(app)}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-sky-200/80 bg-sky-50/70 px-2.5 py-1.5 text-xs transition hover:bg-sky-100 cursor-pointer lg:block"
                                  >
                                    <span className="font-mono font-bold text-sky-900">
                                      {formatLocalTimeStr(new Date(app.start_time))}
                                    </span>
                                    <span className="truncate font-semibold text-slate-700 lg:block">
                                      {app.patients?.full_name || 'Paciente'}
                                    </span>
                                  </div>
                                ))}
                                {dayAppts.length === 0 && (
                                  <p className="py-2 text-center text-[11px] text-slate-400">Sin citas</p>
                                )}
                              </div>
                              <button
                                onClick={() => {
                                  setSelectedDate(dateStr);
                                  setCalendarView('day');
                                }}
                                className="mt-2 block w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-center text-xs font-bold text-sky-700 hover:bg-sky-100 cursor-pointer"
                              >
                                Ver día →
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* VISTA MES */}
              {calendarView === 'month' && (
                <div>
                  <div className="mb-2 grid grid-cols-7 gap-1 text-center font-bold">
                    {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, idx) => (
                      <div key={idx} className="text-[11px] uppercase text-slate-400">
                        {d}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1 sm:gap-2">
                    {Array.from({
                      length: getFirstDayOfMonth(currentDateObj.getFullYear(), currentDateObj.getMonth()),
                    }).map((_, i) => (
                      <div key={`empty-${i}`} className="h-14 rounded-xl bg-slate-50/50 sm:h-24" />
                    ))}
                    {Array.from({
                      length: getDaysInMonth(currentDateObj.getFullYear(), currentDateObj.getMonth()),
                    }).map((_, i) => {
                      const dayNum = i + 1;
                      const formattedDate = `${currentDateObj.getFullYear()}-${String(
                        currentDateObj.getMonth() + 1
                      ).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                      const dayAppts = appointments.filter(
                        (app) =>
                          formatLocalDateStr(new Date(app.start_time)) === formattedDate &&
                          app.status !== 'cancelled' &&
                          app.status !== 'cancelado'
                      );

                      return (
                        <div
                          key={dayNum}
                          onClick={() => {
                            setSelectedDate(formattedDate);
                            setCalendarView('day');
                          }}
                          className={`flex h-14 cursor-pointer flex-col justify-between rounded-xl border p-1.5 transition hover:border-sky-400 sm:h-24 sm:p-2 ${
                            selectedDate === formattedDate
                              ? 'border-sky-500 bg-sky-50'
                              : 'border-slate-200/80 bg-white'
                          }`}
                        >
                          <span className="text-xs font-extrabold text-slate-700">{dayNum}</span>
                          {dayAppts.length > 0 && (
                            <>
                              <div className="flex justify-center gap-0.5 sm:hidden">
                                {dayAppts.slice(0, 3).map((a) => (
                                  <span key={a.id} className="h-1.5 w-1.5 rounded-full bg-sky-600" />
                                ))}
                              </div>
                              <div className="hidden space-y-1 sm:block">
                                {dayAppts.slice(0, 2).map((app) => (
                                  <div
                                    key={app.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openAppointmentDetail(app);
                                    }}
                                    className="truncate rounded-md bg-sky-100/80 px-1.5 py-0.5 text-[10px] font-bold text-sky-900 hover:bg-sky-200"
                                  >
                                    {formatLocalTimeStr(new Date(app.start_time))} {app.patients?.full_name}
                                  </div>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* VISTA AÑO */}
              {calendarView === 'year' && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                  {Array.from({ length: 12 }).map((_, monthIndex) => {
                    const year = currentDateObj.getFullYear();
                    const monthName = new Date(year, monthIndex, 1).toLocaleString('es-ES', { month: 'long' });

                    const monthAppts = appointments.filter((app) => {
                      const appDate = new Date(app.start_time);
                      return (
                        appDate.getFullYear() === year &&
                        appDate.getMonth() === monthIndex &&
                        app.status !== 'cancelled' &&
                        app.status !== 'cancelado'
                      );
                    });

                    return (
                      <div
                        key={monthIndex}
                        onClick={() => {
                          const d = new Date(year, monthIndex, 1);
                          setCurrentDateObj(d);
                          setCalendarView('month');
                        }}
                        className="flex cursor-pointer flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-3.5 transition hover:border-sky-500"
                      >
                        <div>
                          <div className="mb-1 flex items-center justify-between">
                            <h3 className="text-sm font-extrabold capitalize text-slate-800">{monthName}</h3>
                            <span className="text-[11px] font-semibold text-slate-400">{year}</span>
                          </div>
                          <p className="text-xs text-slate-500">
                            {monthAppts.length === 0 ? 'Sin citas' : `${monthAppts.length} cita(s)`}
                          </p>
                        </div>
                        <span className="mt-3 text-right text-xs font-bold text-sky-600">Ver mes →</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* CONFIGURACIÓN DE HORARIOS BASE */}
      {activeTab === 'config' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-sky-200/80 bg-sky-50/70 p-4 text-xs text-sky-950">
            <strong className="block font-extrabold text-sky-900">Jornada Laboral</strong>
            <span className="text-sky-800">
              Los bloques que no registres aquí aparecerán cerrados automáticamente en tu formulario público.
            </span>
          </div>

          <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Configurar Turnos</h2>
              <p className="text-xs text-slate-500">Define tus días, bloques horarios y duración por atención.</p>
            </div>

            <form onSubmit={handleAddAvailability} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
                  <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    1. Selección de Días
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1">
                    <button
                      type="button"
                      onClick={() => setAvailMode('range_days')}
                      className={`rounded-md py-2 text-xs font-bold transition cursor-pointer ${
                        availMode === 'range_days' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      Rango de Días
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvailMode('single_day')}
                      className={`rounded-md py-2 text-xs font-bold transition cursor-pointer ${
                        availMode === 'single_day' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      Día Único
                    </button>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
                  <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    2. Vigencia
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1">
                    <button
                      type="button"
                      onClick={() => setNewAvail({ ...newAvail, is_permanent_schedule: true })}
                      className={`rounded-md py-2 text-xs font-bold transition cursor-pointer ${
                        newAvail.is_permanent_schedule ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      Permanente
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewAvail({ ...newAvail, is_permanent_schedule: false })}
                      className={`rounded-md py-2 text-xs font-bold transition cursor-pointer ${
                        !newAvail.is_permanent_schedule ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      Por Fechas
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
                {availMode === 'range_days' ? (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Desde</label>
                      <select
                        value={newAvail.start_day}
                        onChange={(e) => setNewAvail({ ...newAvail, start_day: Number(e.target.value) })}
                        className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold text-slate-800 sm:text-xs"
                      >
                        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                          <option key={d} value={d}>
                            {getDayName(d)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Hasta</label>
                      <select
                        value={newAvail.end_day}
                        onChange={(e) => setNewAvail({ ...newAvail, end_day: Number(e.target.value) })}
                        className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold text-slate-800 sm:text-xs"
                      >
                        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                          <option key={d} value={d}>
                            {getDayName(d)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                ) : (
                  <div className="col-span-2">
                    <label className="mb-1 block text-xs font-bold text-slate-700">Día de la Semana</label>
                    <select
                      value={newAvail.single_day}
                      onChange={(e) => setNewAvail({ ...newAvail, single_day: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold text-slate-800 sm:text-xs"
                    >
                      {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                        <option key={d} value={d}>
                          {getDayName(d)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Inicio</label>
                  <input
                    type="time"
                    value={newAvail.start_time}
                    onChange={(e) => setNewAvail({ ...newAvail, start_time: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold text-slate-800 sm:text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Fin</label>
                  <input
                    type="time"
                    value={newAvail.end_time}
                    onChange={(e) => setNewAvail({ ...newAvail, end_time: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold text-slate-800 sm:text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Cita (min)</label>
                  <input
                    type="number"
                    value={newAvail.slot_duration_minutes}
                    onChange={(e) =>
                      setNewAvail({ ...newAvail, slot_duration_minutes: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold text-slate-800 sm:text-xs"
                    step="5"
                    min="5"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Pausa (min)</label>
                  <input
                    type="number"
                    value={newAvail.interval_minutes}
                    onChange={(e) =>
                      setNewAvail({ ...newAvail, interval_minutes: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold text-slate-800 sm:text-xs"
                    step="5"
                    min="0"
                  />
                </div>
              </div>

              {!newAvail.is_permanent_schedule && (
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Vigente Desde</label>
                    <input
                      type="date"
                      value={newAvail.valid_from}
                      onChange={(e) => setNewAvail({ ...newAvail, valid_from: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold sm:text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Vigente Hasta</label>
                    <input
                      type="date"
                      value={newAvail.valid_until}
                      onChange={(e) => setNewAvail({ ...newAvail, valid_until: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold sm:text-xs"
                      required
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-sky-600 px-4 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 active:scale-[0.99] cursor-pointer"
              >
                + Añadir Horario a la Agenda
              </button>
            </form>
          </div>

          {/* Turnos activos */}
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">Turnos Activos</h3>
                <p className="text-xs text-slate-500">Horarios abiertos actualmente.</p>
              </div>
              <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800">
                {availability.length}
              </span>
            </div>

            {availability.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center text-xs text-slate-500">
                Aún no has configurado horarios laborales.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {[...availability]
                  .sort(
                    (a, b) =>
                      (a.day_of_week === 0 ? 7 : a.day_of_week) -
                      (b.day_of_week === 0 ? 7 : b.day_of_week)
                  )
                  .map((av) => (
                    <div
                      key={av.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-sky-600 px-2 py-0.5 text-[11px] font-extrabold capitalize text-white">
                            {getDayName(av.day_of_week)}
                          </span>
                          <span className="font-mono text-sm font-extrabold text-slate-900">
                            {av.start_time.slice(0, 5)} – {av.end_time.slice(0, 5)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                          Citas de {av.slot_duration_minutes} min
                          {av.interval_minutes > 0 ? ` · Pausa ${av.interval_minutes} min` : ''}
                        </p>
                      </div>

                      <button
                        onClick={() => handleDeleteAvailability(av.id)}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        Quitar
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Bottom-Sheet para Crear / Editar Cita */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                {modalMode === 'create' ? 'Nueva Cita' : 'Editar Cita'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAppointment} className="space-y-3.5">
              {modalMode === 'create' && (
                <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setPatientMode('existing')}
                    className={`rounded-lg py-2 transition cursor-pointer ${
                      patientMode === 'existing' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Paciente existente
                  </button>
                  <button
                    type="button"
                    onClick={() => setPatientMode('new')}
                    className={`rounded-lg py-2 transition cursor-pointer ${
                      patientMode === 'new' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Paciente nuevo
                  </button>
                </div>
              )}

              {patientMode === 'existing' || modalMode === 'edit' ? (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Paciente</label>
                  <select
                    value={currentAppt.patient_id}
                    onChange={(e) => setCurrentAppt({ ...currentAppt, patient_id: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold sm:text-xs"
                    required
                  >
                    <option value="">-- Elige un paciente --</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Nombre completo *</label>
                    <input
                      type="text"
                      value={newPatientData.full_name}
                      onChange={(e) => setNewPatientData({ ...newPatientData, full_name: e.target.value })}
                      placeholder="Ej. Juan Pérez"
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold sm:text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Teléfono</label>
                    <input
                      type="tel"
                      value={newPatientData.phone}
                      onChange={(e) => setNewPatientData({ ...newPatientData, phone: e.target.value })}
                      placeholder="+56912345678"
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold sm:text-xs"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Servicio</label>
                <select
                  value={currentAppt.servicio}
                  onChange={(e) => setCurrentAppt({ ...currentAppt, servicio: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold sm:text-xs"
                  required
                >
                  <option value="">-- Selecciona un servicio --</option>
                  {serviciosDisponibles.map((s, idx) => (
                    <option key={idx} value={s.nombre}>
                      {s.nombre} — ${s.precio?.toLocaleString('es-CL')} CLP
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Modalidad</label>
                <div className="grid grid-cols-2 gap-2">
                  {permitePresencial && (
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentAppt({ ...currentAppt, modalidad: 'presencial', comuna: '', direccion: '' })
                      }
                      className={`rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                        currentAppt.modalidad === 'presencial'
                          ? 'border-sky-600 bg-sky-50 text-sky-700'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      Presencial
                    </button>
                  )}
                  {permiteDomicilio && (
                    <button
                      type="button"
                      onClick={() => setCurrentAppt({ ...currentAppt, modalidad: 'domicilio' })}
                      className={`rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                        currentAppt.modalidad === 'domicilio'
                          ? 'border-sky-600 bg-sky-50 text-sky-700'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      A Domicilio
                    </button>
                  )}
                </div>
              </div>

              {currentAppt.modalidad === 'domicilio' && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Comuna *</label>
                    <select
                      value={currentAppt.comuna}
                      onChange={(e) => setCurrentAppt({ ...currentAppt, comuna: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold sm:text-xs"
                      required
                    >
                      <option value="">-- Elige la comuna --</option>
                      {comunasDisponibles.map((c, idx) => (
                        <option key={idx} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Dirección Exacta *</label>
                    <input
                      type="text"
                      value={currentAppt.direccion}
                      onChange={(e) => setCurrentAppt({ ...currentAppt, direccion: e.target.value })}
                      placeholder="Ej. Av. Irarrázaval 2401, Depto 42"
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold sm:text-xs"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Fecha y Hora</label>
                <input
                  type="datetime-local"
                  min={modalMode === 'create' ? getCurrentLocalDateTimeMin() : undefined}
                  value={currentAppt.start_time || ''}
                  onChange={(e) => setCurrentAppt({ ...currentAppt, start_time: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold sm:text-xs"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Notas adicionales</label>
                <input
                  type="text"
                  value={currentAppt.notas}
                  onChange={(e) => setCurrentAppt({ ...currentAppt, notas: e.target.value })}
                  placeholder="Ej. Asistir sin esmalte..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold sm:text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Estado</label>
                <select
                  value={currentAppt.status}
                  onChange={(e) => setCurrentAppt({ ...currentAppt, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-base font-semibold sm:text-xs"
                >
                  <option value="confirmed">Confirmada</option>
                  <option value="pending">Pendiente</option>
                  <option value="cancelled">Cancelada</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 bg-slate-50 py-3 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingAppt}
                  className="rounded-xl bg-sky-600 py-3 text-xs font-bold text-white shadow-xs hover:bg-sky-700 disabled:opacity-60 cursor-pointer"
                >
                  {savingAppt ? 'Guardando...' : 'Guardar Cita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedAppointment && (
        <CitaDetalleModal
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          onEdit={handleEditFromDetail}
          onCancelAppointment={handleCancelFromDetail}
          profile={currentProfile}
        />
      )}
    </div>
  );
}