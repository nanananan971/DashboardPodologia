import React from 'react';

function parseNotasReserva(notasRaw = '') {
  if (!notasRaw || typeof notasRaw !== 'string') {
    return { parsedName: '', parsedPhone: '', parsedEmail: '', cleanNotas: '' };
  }

  let parsedName = '';
  let parsedPhone = '';
  let parsedEmail = '';
  const partesLimpias = [];

  const segmentos = notasRaw.split('|').map((s) => s.trim()).filter(Boolean);

  for (const seg of segmentos) {
    const matchPaciente = seg.match(/^paciente\s*:\s*(.+)$/i);
    const matchTel = seg.match(/^(?:tel(?:[eé]fono)?|cel|wsp|whatsapp)\s*:\s*(.+)$/i);
    const matchEmail = seg.match(/^(?:email|correo|mail)\s*:\s*(.+)$/i);

    if (matchPaciente) {
      parsedName = matchPaciente[1].trim();
    } else if (matchTel) {
      parsedPhone = matchTel[1].trim();
    } else if (matchEmail) {
      parsedEmail = matchEmail[1].trim();
    } else {
      partesLimpias.push(seg);
    }
  }

  return {
    parsedName,
    parsedPhone,
    parsedEmail,
    cleanNotas: partesLimpias.join(' | '),
  };
}

export default function CitaDetalleModal({ appointment, onClose, onEdit, onCancelAppointment }) {
  if (!appointment) return null;

  const { parsedName, parsedPhone, parsedEmail, cleanNotas } = parseNotasReserva(appointment.notas);

  const patientName = (appointment.patients?.full_name || parsedName || '').trim();
  const patientPhone = (appointment.patients?.phone || parsedPhone || '').trim();
  const patientEmail = (appointment.patients?.email || parsedEmail || '').trim();

  const esDomicilio = appointment.modalidad === 'domicilio';
  const comunaNombre = appointment.comuna || '';
  const direccionExacta = appointment.direccion || '';
  const modalidadLabel = esDomicilio ? 'A Domicilio' : 'Presencial en Consulta';

  const formatFechaLong = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const formatHora = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch {
      return '';
    }
  };

  const handleWspClick = () => {
    if (!patientPhone) {
      alert('El paciente no tiene un número de teléfono registrado.');
      return;
    }

    let cleanPhone = patientPhone.replace(/\D/g, '');
    // Si en Chile ingresan un número móvil de 9 dígitos (ej. 912345678), anteponer código 56
    if (cleanPhone.length === 9 && cleanPhone.startsWith('9')) {
      cleanPhone = `56${cleanPhone}`;
    }

    const nombreSaludo = patientName || 'Paciente';
    const fecha = formatFechaLong(appointment.start_time);
    const hora = formatHora(appointment.start_time);

    const mensaje = encodeURIComponent(
      `Hola ${nombreSaludo}, te recordamos tu cita podológica agendada para el ${fecha} a las ${hora} hrs. ¡Te esperamos!`
    );

    window.open(`https://wa.me/${cleanPhone}?text=${mensaje}`, '_blank');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">Detalle de la Cita</h3>
            <p className="text-xs text-slate-400">Resumen de la reserva</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 divide-y divide-slate-100 text-xs text-slate-700">
          <div className="flex items-center justify-between py-2.5">
            <span className="font-semibold text-slate-500">Estado</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                appointment.status === 'confirmed' || appointment.status === 'confirmado'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {appointment.status === 'confirmed' || appointment.status === 'confirmado'
                ? 'Confirmada'
                : 'Pendiente'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-2.5">
            <span className="shrink-0 font-semibold text-slate-500">Paciente</span>
            <span className="truncate font-extrabold text-slate-900 capitalize">
              {patientName || 'N/A'}
            </span>
          </div>

          {patientPhone && (
            <div className="flex items-center justify-between py-2.5">
              <span className="font-semibold text-slate-500">Teléfono</span>
              <a
                href={`tel:${patientPhone}`}
                className="font-mono font-bold text-sky-700 underline underline-offset-2"
              >
                {patientPhone}
              </a>
            </div>
          )}

          {patientEmail && (
            <div className="flex items-center justify-between gap-4 py-2.5">
              <span className="shrink-0 font-semibold text-slate-500">Correo</span>
              <span className="truncate font-semibold text-slate-800">{patientEmail}</span>
            </div>
          )}

          {appointment.servicio && (
            <div className="flex items-center justify-between gap-4 py-2.5">
              <span className="shrink-0 font-semibold text-slate-500">Servicio</span>
              <span className="truncate font-bold text-slate-800">{appointment.servicio}</span>
            </div>
          )}

          <div className="flex items-center justify-between py-2.5">
            <span className="font-semibold text-slate-500">Modalidad</span>
            <span className="font-bold text-slate-800">{modalidadLabel}</span>
          </div>

          {esDomicilio && comunaNombre && (
            <div className="flex items-center justify-between py-2.5">
              <span className="font-semibold text-slate-500">Comuna</span>
              <span className="font-bold text-sky-800">{comunaNombre}</span>
            </div>
          )}

          {esDomicilio && direccionExacta && (
            <div className="flex items-start justify-between gap-4 py-2.5">
              <span className="shrink-0 font-semibold text-slate-500">Dirección</span>
              <span className="text-right font-bold text-slate-900">{direccionExacta}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 py-2.5">
            <span className="shrink-0 font-semibold text-slate-500">Fecha</span>
            <span className="text-right capitalize text-slate-800">{formatFechaLong(appointment.start_time)}</span>
          </div>

          <div className="flex items-center justify-between py-2.5">
            <span className="font-semibold text-slate-500">Horario</span>
            <span className="font-mono font-extrabold text-slate-900">
              {formatHora(appointment.start_time)} — {formatHora(appointment.end_time)}
            </span>
          </div>
        </div>

        {cleanNotas && (
          <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs">
            <span className="mb-1 block text-[10px] font-extrabold uppercase text-slate-400">Notas</span>
            <p className="text-slate-700">{cleanNotas}</p>
          </div>
        )}

        <div className="mt-4 space-y-2">
          <button
            onClick={handleWspClick}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.99] cursor-pointer"
          >
            Enviar recordatorio por WhatsApp
          </button>
          <p className="text-center text-[11px] text-slate-400">
            En computador requiere WhatsApp Web abierto.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
          <button
            onClick={() => onCancelAppointment(appointment)}
            className="rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-bold text-red-600 hover:bg-red-100 cursor-pointer"
          >
            Cancelar Cita
          </button>
          <button
            onClick={() => onEdit(appointment)}
            className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Editar Cita
          </button>
        </div>
      </div>
    </div>
  );
}