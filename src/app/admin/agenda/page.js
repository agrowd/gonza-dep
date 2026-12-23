'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import styles from './agenda.module.css';
import { calculateTurnDetails } from '@/lib/calculations.js';
import PhoneInput from '@/components/PhoneInput.js';
import { formatDisplayPhone, parsePhoneCountryAndNumber, buildFullPhone } from '@/lib/countryCodes.js';
import { formatMilesInput, cleanMilesInput } from '@/lib/formatNumber.js';
import { DEFAULT_ZONAS_OTROS, OTROS_COMENTARIO_SENTINEL, parseZonasOtrosLista, cleanOtrosTextoForSave, findCanonicalOtrosSubzona } from '@/lib/zonasOtros.js';
import { safeUnlockBodyScroll, safeLockBodyScroll } from '@/lib/scrollLock.js';
import { getEligibleComisionGestiones } from '@/lib/comisionGestion.js';

// Timezone-safe YYYY-MM-DD formatter (avoids UTC offset shifts)
const toYYYYMMDD = (dateInput) => {
  if (!dateInput) return '';
  if (typeof dateInput === 'string') {
    return dateInput.split('T')[0];
  }
  const year = dateInput.getFullYear();
  const month = String(dateInput.getMonth() + 1).padStart(2, '0');
  const day = String(dateInput.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Timezone-safe YYYY-MM-DD and DD/MM/YYYY parser (avoids UTC offset shifts)
const parseYYYYMMDD = (dateStr) => {
  if (!dateStr) return new Date();
  if (dateStr instanceof Date) return dateStr;
  const cleanStr = typeof dateStr === 'string' ? dateStr.split('T')[0].trim() : '';
  if (!cleanStr) return new Date(dateStr);
  if (cleanStr.includes('/')) {
    const [day, month, year] = cleanStr.split('/').map(Number);
    if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
      return new Date(year, month - 1, day);
    }
  }
  const [year, month, day] = cleanStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const formatAlertDate = (dateVal) => {
  if (!dateVal) return '';
  if (typeof dateVal === 'string' && dateVal.includes('/')) return dateVal;
  if (typeof dateVal === 'string' && dateVal.includes('-')) {
    const parts = dateVal.split('T')[0].split('-');
    if (parts.length === 3) {
      const [y, m, d] = parts;
      return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
    }
  }
  return dateVal;
};

const getAppDateStr = (fechaInput) => {
  if (!fechaInput) return '';
  if (typeof fechaInput === 'string') {
    return fechaInput.split('T')[0];
  }
  return toYYYYMMDD(fechaInput);
};

const formatLocalDate = (dateInput) => {
  if (!dateInput) return '';
  const d = parseYYYYMMDD(dateInput);
  return d.toLocaleDateString('es-ES', { dateStyle: 'long' });
};

// Valida si una promoción está vigente para la fecha del turno (D-182)
const isPromoValidForDate = (promo, dateStr) => {
  if (!promo || !promo.activo) return false;
  if (!dateStr) return true;
  const cleanDate = typeof dateStr === 'string' ? dateStr.split('T')[0].trim() : toYYYYMMDD(dateStr);
  if (promo.fechaInicio) {
    const start = typeof promo.fechaInicio === 'string' ? promo.fechaInicio.split('T')[0] : toYYYYMMDD(promo.fechaInicio);
    if (cleanDate < start) return false;
  }
  if (promo.fechaFin) {
    const end = typeof promo.fechaFin === 'string' ? promo.fechaFin.split('T')[0] : toYYYYMMDD(promo.fechaFin);
    if (cleanDate > end) return false;
  }
  return true;
};

const stripPhonePrefix = (phone) => {
  if (!phone) return '';
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('549') && cleaned.length > 3) {
    return cleaned.slice(3);
  }
  if (cleaned.startsWith('54') && cleaned.length > 2) {
    return cleaned.slice(2);
  }
  return cleaned;
};

const getWhatsAppLink = (phone) => {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  return `https://wa.me/${cleaned}`;
};

// SVG Icons
const PrevIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"></polyline></svg>;
const NextIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"></polyline></svg>;

// Helper: Get starting date (Monday) of the week containing the given date
function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  // day: 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is Sunday
  const start = new Date(d.setDate(diff));
  start.setHours(0, 0, 0, 0);
  return start;
}

// Helper: Generate dates for month calendar based on allowed working days
function getMonthGridDates(selectedDate, allowedDayNums = [1, 2, 3, 4, 5, 6]) {
  if (!selectedDate) return [];
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth();
  
  // Start with the 1st of the month
  const firstDay = new Date(year, month, 1);
  
  // Find Monday of that week
  const start = getStartOfWeek(firstDay);
  
  const dates = [];
  const temp = new Date(start);
  
  const activeDays = (Array.isArray(allowedDayNums) && allowedDayNums.length > 0) ? allowedDayNums : [1, 2, 3, 4, 5, 6];
  const totalDays = 6 * activeDays.length;

  while (dates.length < totalDays) {
    const jsDay = temp.getDay(); // 0 = Dom, 1 = Lun ... 6 = Sab
    const mappedDay = jsDay === 0 ? 7 : jsDay;
    if (activeDays.includes(mappedDay)) {
      dates.push(new Date(temp));
    }
    temp.setDate(temp.getDate() + 1);
  }
  return dates;
}

// Helper: Convert HH:MM to minutes from midnight
function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

// Helper: Add minutes to time string HH:MM
function addMinutesToTime(timeStr, minsToAdd) {
  if (!timeStr) return '';
  const [hours, minutes] = timeStr.split(':').map(Number);
  const total = hours * 60 + minutes + minsToAdd;
  const newH = Math.floor(total / 60) % 24;
  const newM = total % 60;
  return `${newH.toString().padStart(2, '0')}:${newM.toString().padStart(2, '0')}`;
}

// Helper: Compute visual layout offsets (left and width percentages) for overlapping appointments
function computeOverlaps(apps) {
  if (!apps || apps.length === 0) return {};
  
  // Sort by start time
  const sorted = [...apps].sort((a, b) => timeToMinutes(a.horaInicio) - timeToMinutes(b.horaInicio));
  
  // 1. Group into overlapping clusters
  const groups = [];
  for (const app of sorted) {
    let added = false;
    for (const group of groups) {
      const overlaps = group.some(item => {
        const aStart = timeToMinutes(item.horaInicio);
        const aEnd = timeToMinutes(item.horaFin);
        const bStart = timeToMinutes(app.horaInicio);
        const bEnd = timeToMinutes(app.horaFin);
        return (bStart < aEnd && bEnd > aStart);
      });
      if (overlaps) {
        group.push(app);
        added = true;
        break;
      }
    }
    if (!added) {
      groups.push([app]);
    }
  }
  
  // 2. Assign column index and total column count for each cluster
  const layout = {};
  for (const group of groups) {
    const columns = []; // array of columns, each column is an array of apps
    for (const app of group) {
      let placed = false;
      for (let colIdx = 0; colIdx < columns.length; colIdx++) {
        const overlapsInCol = columns[colIdx].some(item => {
          const aStart = timeToMinutes(item.horaInicio);
          const aEnd = timeToMinutes(item.horaFin);
          const bStart = timeToMinutes(app.horaInicio);
          const bEnd = timeToMinutes(app.horaFin);
          return (bStart < aEnd && bEnd > aStart);
        });
        if (!overlapsInCol) {
          columns[colIdx].push(app);
          layout[app.id] = { colIdx, totalCols: 0 };
          placed = true;
          break;
        }
      }
      if (!placed) {
        columns.push([app]);
        layout[app.id] = { colIdx: columns.length - 1, totalCols: 0 };
      }
    }
    for (const app of group) {
      layout[app.id].totalCols = columns.length;
    }
  }
  return layout;
}

export default function AgendaPage() {
  const router = useRouter();
  const calendarRef = useRef(null);
  const [currentWeekStart, setCurrentWeekStart] = useState(null);
  const [weekDates, setWeekDates] = useState([]);
  const [viewMode, setViewMode] = useState('week'); // 'week', 'day', 'month'
  const [selectedDate, setSelectedDate] = useState(null);
  const [fromClientId, setFromClientId] = useState(null);
  const [fromStats, setFromStats] = useState(false);
  const [isNextScheduling, setIsNextScheduling] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [daySenas, setDaySenas] = useState({ totalSenas: 0, count: 0, turnos: [] });
  const [zones, setZones] = useState([]);
  const [expandedServices, setExpandedServices] = useState({});
  const toggleServiceAccordion = (serviceId) => {
    setExpandedServices(prev => ({
      ...prev,
      [serviceId]: !prev[serviceId]
    }));
  };

  const groupedZonesByService = useMemo(() => {
    const groups = new Map();
    for (const z of zones) {
      const sId = z.servicio?.id || 'depilacion-laser';
      const sName = z.servicio?.nombre || 'Depilación Láser';
      const sIcon = z.servicio?.icono || '⚡';
      const sOrder = z.servicio?.orden !== undefined ? z.servicio.orden : 0;

      if (!groups.has(sId)) {
        groups.set(sId, {
          id: sId,
          nombre: sName,
          icono: sIcon,
          orden: sOrder,
          zonas: []
        });
      }
      groups.get(sId).zonas.push(z);
    }
    return Array.from(groups.values()).sort((a, b) => {
      if (a.orden !== b.orden) return a.orden - b.orden;
      return a.nombre.localeCompare(b.nombre);
    });
  }, [zones]);

  const [loading, setLoading] = useState(true);
  const [showCancelled, setShowCancelled] = useState(false);
  const [bloqueos, setBloqueos] = useState([]);
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [blockForm, setBlockForm] = useState({
    id: null,
    fechaStr: '',
    fechaHastaStr: '',
    isRangoFechas: false,
    horaInicio: '10:00',
    horaFin: '11:00',
    motivo: '',
    esDiaCompleto: false
  });
  const [lastClientTurnoInfo, setLastClientTurnoInfo] = useState(null);
  const [activePromos, setActivePromos] = useState([]);
  const [cuponCodeInput, setCuponCodeInput] = useState('');
  const [editCuponCodeInput, setEditCuponCodeInput] = useState('');
  const [currentUserRole, setCurrentUserRole] = useState(null);
  const [singleTurnDiscountPct, setSingleTurnDiscountPct] = useState('');
  const [savingSingleTurnDiscount, setSavingSingleTurnDiscount] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [operadores, setOperadores] = useState([]);
  const [boxes, setBoxes] = useState([]);
  const [selectedBoxId, setSelectedBoxId] = useState('ALL');
  const [selectedOperadorId, setSelectedOperadorId] = useState('ALL');
  const lastTurnoAssignment = useRef({ boxId: '', operadorId: '' });

  const visibleAppointments = useMemo(() => {
    let list = appointments;
    if (selectedBoxId && selectedBoxId !== 'ALL') {
      list = list.filter(app => app.boxId === selectedBoxId || app.box?.id === selectedBoxId);
    }
    if (selectedOperadorId && selectedOperadorId !== 'ALL') {
      list = list.filter(app => app.operadorId === selectedOperadorId || app.operador?.id === selectedOperadorId);
    }
    return list;
  }, [appointments, selectedBoxId, selectedOperadorId]);

  // Toast Notification State
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 4000);
  };

  const handleSaveBloqueo = async () => {
    if (blockForm.isRangoFechas && blockForm.fechaHastaStr && blockForm.fechaHastaStr < blockForm.fechaStr) {
      showToast('La Fecha Hasta no puede ser anterior a la Fecha Desde', 'error');
      return;
    }
    try {
      const url = blockForm.id ? `/api/admin/bloqueos/${blockForm.id}` : '/api/admin/bloqueos';
      const method = blockForm.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(blockForm)
      });
      if (res.ok) {
        setIsBlockModalOpen(false);
        fetchAppointments();
        showToast(blockForm.id ? 'Bloqueo actualizado' : (blockForm.isRangoFechas ? 'Rango de días bloqueado con éxito' : 'Horario bloqueado con éxito'));
      } else if (res.status === 409) {
        const warnData = await res.json();
        const conf = window.confirm(`⚠️ ${warnData.message || 'Existen turnos en esa fecha/rango. ¿Deseas aplicar el bloqueo de todas formas?'}`);
        if (conf) {
          const forceRes = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...blockForm, forzar: true })
          });
          if (forceRes.ok) {
            setIsBlockModalOpen(false);
            fetchAppointments();
            showToast('Bloqueo forzado y registrado con éxito');
            return;
          }
        }
      } else {
        const err = await res.json();
        showToast(err.error || 'Error al guardar bloqueo', 'error');
      }
    } catch (e) {
      console.error(e);
      showToast('Error de red al guardar bloqueo', 'error');
    }
  };

  const handleDeleteBloqueo = async (id) => {
    if (!confirm('¿Desbloquear y eliminar este bloqueo de horario?')) return;
    try {
      const res = await fetch(`/api/admin/bloqueos/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setIsBlockModalOpen(false);
        fetchAppointments();
        showToast('Bloqueo eliminado con éxito');
      } else {
        showToast('Error al eliminar bloqueo', 'error');
      }
    } catch (e) {
      console.error(e);
      showToast('Error de red al eliminar bloqueo', 'error');
    }
  };

  // Autocomplete and config states
  const [allClients, setAllClients] = useState([]);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [config, setConfig] = useState({
    work_start: '12:30',
    work_end: '22:00',
    work_days: '1,2,3,4,5,6',
    alta_turno_work_start: '15:00',
    alta_turno_work_end: '22:00'
  });
  const [zonasOtrosList, setZonasOtrosList] = useState(DEFAULT_ZONAS_OTROS);

  // Modals state
  const [selectedTurno, setSelectedTurno] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  // Helper para evaluar disponibilidad de operador según horario propio, días, vacaciones y servicios (Fase 4)
  const isOperatorAvailableForTurno = (op, fechaStr, horaInicio, horaFin, selectedZonas = []) => {
    if (!op || op.rol === 'ADMIN' || op.nombre?.toLowerCase().includes('gonzalo') || op.usuario?.toLowerCase() === 'gonzalo') {
      return { available: true };
    }
    if (op.activo === false) {
      return { available: false, reason: 'Bloqueado' };
    }
    // Sanitizar fecha para evitar Invalid Date cuando viene en formato ISO (ej. 2026-11-02T00:00:00.000Z)
    const cleanFechaStr = typeof fechaStr === 'string' 
      ? fechaStr.slice(0, 10) 
      : (fechaStr instanceof Date ? fechaStr.toISOString().slice(0, 10) : '');

    // 1. Vacaciones
    if (op.vacacionesInicio && op.vacacionesFin && cleanFechaStr) {
      const tDate = new Date(cleanFechaStr + 'T12:00:00');
      const vStart = new Date(typeof op.vacacionesInicio === 'string' ? op.vacacionesInicio.slice(0, 10) + 'T00:00:00' : op.vacacionesInicio);
      const vEnd = new Date(typeof op.vacacionesFin === 'string' ? op.vacacionesFin.slice(0, 10) + 'T23:59:59' : op.vacacionesFin);
      if (tDate >= vStart && tDate <= vEnd) {
        return { available: false, reason: 'En vacaciones' };
      }
    }
    // 2. Días laborales
    if (cleanFechaStr && op.diasLaborales) {
      const dayOfWeek = new Date(cleanFechaStr + 'T12:00:00').getDay().toString();
      const allowedDays = op.diasLaborales.split(',').map(s => s.trim());
      if (!allowedDays.includes(dayOfWeek)) {
        return { available: false, reason: 'No atiende este día' };
      }
    }
    // 3. Rango horario laboral propio
    if (horaInicio && op.horaInicio && op.horaFin) {
      const toMins = (h) => {
        const [hh, mm] = h.split(':').map(Number);
        return hh * 60 + (mm || 0);
      };
      const opStart = toMins(op.horaInicio);
      const opEnd = toMins(op.horaFin);
      const tStart = toMins(horaInicio);
      const tEnd = horaFin ? toMins(horaFin) : tStart + 30;
      if (tStart < opStart || tEnd > opEnd) {
        return { available: false, reason: `Horario: ${op.horaInicio}-${op.horaFin}` };
      }
    }
    // 4. Servicios asignados
    if (selectedZonas && selectedZonas.length > 0 && op.serviciosIds) {
      try {
        const allowedIds = Array.isArray(op.serviciosIds) ? op.serviciosIds : JSON.parse(op.serviciosIds);
        if (allowedIds.length > 0) {
          const hasUnallowed = selectedZonas.some(z => z.servicioId && !allowedIds.includes(z.servicioId));
          if (hasUnallowed) {
            return { available: false, reason: 'Servicio no asignado' };
          }
        }
      } catch (e) {}
    }
    return { available: true };
  };

  const [isNewOpen, setIsNewOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [nowPosition, setNowPosition] = useState(null);
  const [newTurnoWarning, setNewTurnoWarning] = useState('');
  const [editTurnoWarning, setEditTurnoWarning] = useState('');
  const [editTurno, setEditTurno] = useState({
    fechaStr: '',
    horaInicio: '',
    horaFin: '',
    estado: '',
    metodoPago: 'TRANSFERENCIA',
    operadorId: '',
    boxId: '',
    valorTotal: '',
    valorSeña: '',
    descuentoTipo: 'NINGUNO',
    descuentoValor: '',
    bonificacion: 0,
    autoTotal: 0,
    autoTotalZonas: 0,
    observaciones: '',
    hasOtros: false,
    otrosTexto: '',
    otrosPrecio: '',
    comisionUsuarioId: '',
    comisionPorcentaje: 0,
    comisionGestion: ''
  });


  // Form states for manual scheduling
  const [newTurno, setNewTurno] = useState({
    nombreCompleto: '',
    whatsapp: '',
    whatsappCountry: '54',
    whatsappCustomCode: '',
    email: '',
    dni: '',
    fechaStr: '',
    horaInicio: '10:00',
    horaFin: '10:30',
    autoHoraFin: '10:30',
    selectedZoneIds: [],
    valorTotal: '',
    valorSeña: '',
    descuentoTipo: 'NINGUNO',
    descuentoValor: '',
    bonificacion: 0,
    autoTotal: 0,
    autoTotalZonas: 0,
    estado: 'SEÑADO', // Manual creations default to SEÑADO
    observaciones: '',
    clienteId: null,
    operadorId: '',
    boxId: '',
    hasOtros: false,
    otrosTexto: '',
    otrosPrecio: '',
    comisionUsuarioId: '',
    comisionPorcentaje: 0,
    comisionGestion: '',
    prevTurnoId: null,
    enviarNotificaciones: true,
    metodoPago: 'TRANSFERENCIA'
  });
  const [tempClientObservaciones, setTempClientObservaciones] = useState('');
  const [tempClientNotasGonzalo, setTempClientNotasGonzalo] = useState('');
  const [tempClientFechaPrimerTurno, setTempClientFechaPrimerTurno] = useState('');
  const [initialClientFechaPrimerTurno, setInitialClientFechaPrimerTurno] = useState('');
  const [tempClientFechaNacimiento, setTempClientFechaNacimiento] = useState('');
  const [initialClientFechaNacimiento, setInitialClientFechaNacimiento] = useState('');
  const [tempClientBdayDay, setTempClientBdayDay] = useState('');
  const [tempClientBdayMonth, setTempClientBdayMonth] = useState('');
  const [initialClientBdayDay, setInitialClientBdayDay] = useState('');
  const [initialClientBdayMonth, setInitialClientBdayMonth] = useState('');
  const [tempBoxId, setTempBoxId] = useState('');
  const [tempOperadorId, setTempOperadorId] = useState('');
  const [tempMetodoPago, setTempMetodoPago] = useState('TRANSFERENCIA');
  const [savingBox, setSavingBox] = useState(false);
  const [savingOperador, setSavingOperador] = useState(false);
  const [savingMetodoPago, setSavingMetodoPago] = useState(false);
  const [tempClientSesionesTotal, setTempClientSesionesTotal] = useState(0);
  const [tempClientSesionesPrevias, setTempClientSesionesPrevias] = useState(0);
  const tempClientFechaPrimerTurnoRef = useRef('');
  const tempClientSesionesPreviasRef = useRef(0);
  const initializedTurnoIdRef = useRef(null);
  const selectedTurnoRef = useRef(null);
  const isAnySaveInFlightRef = useRef(false);
  const [tempTurnoObservaciones, setTempTurnoObservaciones] = useState('');
  const [tempMontoEfectivo, setTempMontoEfectivo] = useState('');
  const [tempMontoTransferencia, setTempMontoTransferencia] = useState('');
  const [tempDineroAFavor, setTempDineroAFavor] = useState('');
  const [initialDineroAFavor, setInitialDineroAFavor] = useState('');
  const [recoveredDraftNotas, setRecoveredDraftNotas] = useState(false);
  const [savingNotasOperador, setSavingNotasOperador] = useState(false);
  const [savingObsGenerales, setSavingObsGenerales] = useState(false);
  const [savingTurnoObs, setSavingTurnoObs] = useState(false);
  const [savingFechaSesiones, setSavingFechaSesiones] = useState(false);
  const [savingFrecuencia, setSavingFrecuencia] = useState(false);
  const [savingSplitPago, setSavingSplitPago] = useState(false);
  const [savingDineroAFavor, setSavingDineroAFavor] = useState(false);
  const [unsavedConfirmModal, setUnsavedConfirmModal] = useState(null);
  const [isSavingBeforeExit, setIsSavingBeforeExit] = useState(false);
  const [expandedObsGeneral, setExpandedObsGeneral] = useState(false);
  const [expandedNotasGonzalo, setExpandedNotasGonzalo] = useState(false);
  const [expandedTurnoObs, setExpandedTurnoObs] = useState(false);
  const [sendingReceipt, setSendingReceipt] = useState({});
  const [tempClientFrecuencia, setTempClientFrecuencia] = useState(4);
  const [tempComisionUsuarioId, setTempComisionUsuarioId] = useState('');
  const [tempComisionPorcentaje, setTempComisionPorcentaje] = useState(0);
  const [tempComisionGestion, setTempComisionGestion] = useState('');
  const [savingComision, setSavingComision] = useState(false);
  const [usuariosList, setUsuariosList] = useState([]);
  // Siguientes Turnos Agendados & Resumen de Zonas (D-162)
  const [isFutureSenasOpen, setIsFutureSenasOpen] = useState(true);
  const [selectedFutureSenas, setSelectedFutureSenas] = useState({});
  const [isZonasRealizadasOpen, setIsZonasRealizadasOpen] = useState(false);
  const [cancelModalTurno, setCancelModalTurno] = useState(null);
  const [isCanceling, setIsCanceling] = useState(false);
  const [resendEmailModalTurno, setResendEmailModalTurno] = useState(null);
  const [resendEmailAddress, setResendEmailAddress] = useState('');
  const [resendEmailType, setResendEmailType] = useState('RECORDATORIO');
  const [sendingEmailNotice, setSendingEmailNotice] = useState(false);

  // WhatsApp Resend Modal State
  const [resendWppModalTurno, setResendWppModalTurno] = useState(null);
  const [resendWppPhone, setResendWppPhone] = useState('');
  const [resendWppType, setResendWppType] = useState('RECORDATORIO_48H');
  const [wppConnectionStatus, setWppConnectionStatus] = useState('UNKNOWN');
  const [sendingWppNotice, setSendingWppNotice] = useState(false);

  // Emergency Re-Authentication & Draft Rescue States
  const [showReauthModal, setShowReauthModal] = useState(false);
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthLoading, setReauthLoading] = useState(false);
  const [reauthError, setReauthError] = useState('');
  const pendingSaveActionRef = useRef(null);

  // Heartbeat / Rolling Session on Visibility Change (Phone unlocked or browser tab focused)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        fetch('/api/auth/session', { credentials: 'include' }).catch(() => {});
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
      return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  }, []);

  // Fetch current user session role & active operators
  useEffect(() => {
    fetch('/api/auth/session', { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        if (data?.user?.rol) {
          setCurrentUserRole(data.user.rol);
        }
        if (data?.user?.id) {
          setCurrentUserId(data.user.id);
        }
      })
      .catch(err => console.error('Error fetching session role:', err));

    fetch('/api/admin/usuarios', { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        if (data?.usuarios) {
          setUsuariosList(data.usuarios.filter(u => u.activo !== false));
          const ops = data.usuarios.filter(u => (u.rol === 'OPERADOR' || u.rol === 'ADMIN') && u.activo !== false);
          setOperadores(ops);
          const defaultAdmin = ops.find(u => u.nombre?.toLowerCase().includes('gonzalo') || u.usuario?.toLowerCase() === 'gonzalo')
            || ops.find(u => u.rol === 'ADMIN');
          if (defaultAdmin) {
            setNewTurno(prev => ({
              ...prev,
              operadorId: prev.operadorId || defaultAdmin.id
            }));
          }
        }
      })
      .catch(err => console.error('Error fetching usuarios:', err));

    fetch('/api/admin/boxes', { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setBoxes(data);
          const activeList = data.filter(b => b.activo !== false);
          const defaultBox = activeList.find(b => b.esPrincipal) || activeList[0] || data[0];
          if (defaultBox) {
            setNewTurno(prev => ({
              ...prev,
              boxId: prev.boxId || defaultBox.id
            }));
          }
          setSelectedBoxId(prev => {
            if (prev === 'ALL') return 'ALL';
            return activeList.some(b => b.id === prev) ? prev : 'ALL';
          });
        }
      })
      .catch(err => console.error('Error fetching boxes:', err));
  }, []);

  const handleExecuteReauth = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!reauthPassword) return;
    setReauthLoading(true);
    setReauthError('');
    try {
      const res = await fetch('/api/auth/quick-reauth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ password: reauthPassword, usuario: 'admin' })
      });
      if (res.ok) {
        setShowReauthModal(false);
        setReauthPassword('');
        setReauthError('');
        showToast('✅ Sesión restaurada con éxito.');
        if (pendingSaveActionRef.current) {
          const action = pendingSaveActionRef.current;
          pendingSaveActionRef.current = null;
          await action();
        }
      } else {
        const err = await res.json().catch(() => ({}));
        setReauthError(err.error || 'Contraseña incorrecta');
      }
    } catch (err) {
      setReauthError('Error de red al re-autenticar.');
    } finally {
      setReauthLoading(false);
    }
  };

  // Autogestión Real-time Notifications Popup State (persisted in localStorage)
  const [autogestionAlert, setAutogestionAlert] = useState(null);
  const [dismissedAlerts, setDismissedAlerts] = useState(() => {
    if (typeof window === 'undefined') return new Set();
    try {
      const stored = localStorage.getItem('dismissed_autogestion_alerts');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return new Set(parsed);
        }
      }
    } catch (e) {
      console.warn('Error reading dismissed_autogestion_alerts from localStorage:', e);
    }
    return new Set();
  });

  const handleDismissAutogestion = (alert) => {
    if (!alert || !alert.id) return;
    setDismissedAlerts(prev => {
      const next = new Set([...prev, alert.id]);
      try {
        const arr = Array.from(next).slice(-200);
        localStorage.setItem('dismissed_autogestion_alerts', JSON.stringify(arr));
        localStorage.setItem('last_autogestion_dismissed_time', Date.now().toString());
      } catch (e) {
        console.warn('Error saving dismissed_autogestion_alerts to localStorage:', e);
      }
      return next;
    });
    setAutogestionAlert(null);
  };

  const handleVerTurnoAutogestion = async (alert) => {
    if (!alert || !alert.id) return;
    handleDismissAutogestion(alert);
    const dateToJump = alert.fechaRaw || alert.fecha;
    if (dateToJump) {
      const targetDate = parseYYYYMMDD(dateToJump);
      setSelectedDate(targetDate);
      setViewMode('day');
    }
    try {
      const res = await fetch(`/api/admin/turnos/${alert.turnoId}`);
      if (res.ok) {
        const app = await res.json();
        setSelectedTurno(app);
        setIsDetailsOpen(true);
      }
    } catch (e) {
      console.error('Error fetching autogestion turno details:', e);
    }
  };

  // Poll for autogestión bookings, reschedules, and cancellations
  useEffect(() => {
    let isMounted = true;
    const fetchAutogestionAlerts = async () => {
      try {
        const res = await fetch('/api/admin/autogestion-alertas?limit=10&sinceHours=4');
        if (!res.ok) return;
        const data = await res.json();
        if (data.alertas && data.alertas.length > 0 && isMounted) {
          // Double-check against localStorage to ensure dismissed alerts never pop up again
          let currentDismissed = dismissedAlerts;
          let lastDismissedTime = 0;
          try {
            const stored = localStorage.getItem('dismissed_autogestion_alerts');
            if (stored) {
              const parsed = JSON.parse(stored);
              if (Array.isArray(parsed)) {
                currentDismissed = new Set([...currentDismissed, ...parsed]);
              }
            }
            const storedTime = localStorage.getItem('last_autogestion_dismissed_time');
            if (storedTime) {
              lastDismissedTime = parseInt(storedTime, 10) || 0;
            }
          } catch (e) {}

          const unread = data.alertas.find(a => {
            if (currentDismissed.has(a.id)) return false;
            const alertTime = new Date(a.updatedAt || a.createdAt).getTime();
            if (lastDismissedTime > 0 && alertTime <= lastDismissedTime) return false;
            return true;
          });

          if (unread) {
            setAutogestionAlert(unread);
          } else {
            setAutogestionAlert(null);
          }
        } else if (isMounted) {
          setAutogestionAlert(null);
        }
      } catch (e) {
        // silent catch
      }
    };

    fetchAutogestionAlerts();
    const interval = setInterval(fetchAutogestionAlerts, 20000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [dismissedAlerts]);

  const savedScrollRef = useRef(null);
  const gridBodyRef = useRef(null);

  const clearSavedAgendaScroll = () => {
    savedScrollRef.current = null;
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem('agenda_scroll_state');
        sessionStorage.removeItem('agenda_scroll_pos');
      } catch (e) {}
    }
  };

  // Helper to reset scroll position to top when navigating weeks/months, switching views, or refreshing
  const resetAgendaScroll = () => {
    if (typeof window === 'undefined') return;
    clearSavedAgendaScroll();
    const mainEl = document.querySelector('main');
    const calEl = calendarRef.current;
    const gridEl = gridBodyRef.current;
    if (mainEl) mainEl.scrollTop = 0;
    if (calEl) {
      calEl.scrollTop = 0;
      calEl.scrollLeft = 0;
    }
    if (gridEl) gridEl.scrollTop = 0;
    window.scrollTo(0, 0);
  };

  // Helper to capture scroll position across all possible scroll containers (ONLY FOR DAILY VIEW)
  const captureAgendaScroll = (turnoId = null) => {
    if (typeof window === 'undefined') return;
    if (viewMode !== 'day') return;
    const mainEl = document.querySelector('main');
    const calEl = calendarRef.current;
    const gridEl = gridBodyRef.current;

    const scrollData = {
      main: mainEl ? mainEl.scrollTop : 0,
      calendar: calEl ? calEl.scrollTop : 0,
      calendarLeft: calEl ? calEl.scrollLeft : 0,
      grid: gridEl ? gridEl.scrollTop : 0,
      win: window.scrollY || document.documentElement.scrollTop || 0,
      turnoId: turnoId || selectedTurno?.id || null,
      date: selectedDate ? toYYYYMMDD(selectedDate) : null,
      view: viewMode,
      timestamp: Date.now()
    };
    savedScrollRef.current = scrollData;
    try {
      sessionStorage.setItem('agenda_scroll_state', JSON.stringify(scrollData));
      sessionStorage.setItem('agenda_scroll_pos', String(scrollData.grid || scrollData.calendar || scrollData.main || 0));
    } catch (e) {}
  };

  // Helper to restore scroll position across all possible scroll containers (ONLY FOR DAILY VIEW)
  const restoreAgendaScroll = () => {
    if (typeof window === 'undefined') return;
    if (viewMode !== 'day') return;
    let data = savedScrollRef.current;
    if (!data || typeof data !== 'object') {
      try {
        const stored = sessionStorage.getItem('agenda_scroll_state');
        if (stored) data = JSON.parse(stored);
      } catch (e) {}
    }
    if (!data || data.view !== 'day') return;

    const mainEl = document.querySelector('main');
    const calEl = calendarRef.current;
    const gridEl = gridBodyRef.current;

    if (data.main !== undefined && mainEl && data.main > 0) {
      mainEl.scrollTop = data.main;
    }
    if (data.calendar !== undefined && calEl && data.calendar > 0) {
      calEl.scrollTop = data.calendar;
    }
    if (data.calendarLeft !== undefined && calEl && data.calendarLeft > 0) {
      calEl.scrollLeft = data.calendarLeft;
    }
    if (data.grid !== undefined && gridEl && data.grid > 0) {
      gridEl.scrollTop = data.grid;
    }
    if (data.win !== undefined && data.win > 0) {
      window.scrollTo(0, data.win);
    }
    if (data.turnoId) {
      const cardEl = document.getElementById(`agenda-turno-${data.turnoId}`);
      if (cardEl && (!data.main || data.main === 0) && (!data.calendar || data.calendar === 0)) {
        cardEl.scrollIntoView({ block: 'nearest', behavior: 'auto' });
      }
    }
  };

  // On explicit browser reload (F5 / pull-to-refresh) without modal/return params, stay at top (D-192)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const sp = new URLSearchParams(window.location.search);
      const isReturningContext = Boolean(sp.get('turnoId') || sp.get('fromClient') || sp.get('reprogramarTurnoId') || sp.get('newTurno'));
      const navEntry = performance.getEntriesByType?.('navigation')?.[0];
      if (!isReturningContext && navEntry?.type === 'reload') {
        resetAgendaScroll();
      }
    } catch (e) {}
  }, []);

  // Restore scroll position when closing details modal
  useEffect(() => {
    if (viewMode === 'day' && !isDetailsOpen && savedScrollRef.current) {
      restoreAgendaScroll();
      const t1 = setTimeout(restoreAgendaScroll, 50);
      const t2 = setTimeout(restoreAgendaScroll, 150);
      const t3 = setTimeout(() => {
        clearSavedAgendaScroll();
      }, 350);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
      };
    }
  }, [isDetailsOpen, viewMode]);

  // Restore scroll when appointments finish loading (e.g. returning from client profile)
  useEffect(() => {
    if (viewMode === 'day' && !loading && appointments && appointments.length > 0) {
      const stored = typeof window !== 'undefined' ? sessionStorage.getItem('agenda_scroll_state') : null;
      if (stored || savedScrollRef.current) {
        const runRestore = () => restoreAgendaScroll();
        runRestore();
        const t1 = setTimeout(runRestore, 60);
        const t2 = setTimeout(runRestore, 200);
        const t3 = setTimeout(() => {
          runRestore();
          clearSavedAgendaScroll();
        }, 450);
        return () => {
          clearTimeout(t1);
          clearTimeout(t2);
          clearTimeout(t3);
        };
      }
    }
  }, [loading, appointments, viewMode]);

  // Helper to compute session number for a turno: (sesionesPrevias + prior completed turnos + 1)
  const getTurnoSessionNumber = (app) => {
    if (!app || !app.cliente) return null;
    const clientTurnos = app.cliente.turnos || [];
    const previas = Number(app.cliente.sesionesPrevias) || 0;
    const appDateStr = getAppDateStr(app.fecha);
    const appStartMin = timeToMinutes(app.horaInicio);

    const completedPrior = clientTurnos.filter(t => {
      if (t.id === app.id) return false;
      if (t.estado !== 'REALIZADO') return false;
      const tDateStr = getAppDateStr(t.fecha);
      if (tDateStr < appDateStr) return true;
      if (tDateStr === appDateStr) {
        return timeToMinutes(t.horaInicio) < appStartMin;
      }
      return false;
    }).length;

    return previas + completedPrior + 1;
  };

  // Helper to normalize zone names (handling plurals, accents, and symbols like '+' vs 'y') (D-170)
  const normalizeZoneName = (n) => {
    return String(n || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\+/g, 'y')
      .replace(/\s+/g, ' ')
      .trim();
  };

  // Helper to robustly extract selected zone IDs and custom "otros" info from any format of turno.zonas
  const extractZoneSelection = (zonasInput, zonesCatalog = []) => {
    let preselectedZoneIds = [];
    let hasOtros = false;
    let otrosTexto = '';
    let otrosPrecio = 0;

    if (!zonasInput) {
      return { preselectedZoneIds: [], hasOtros: false, otrosTexto: '', otrosPrecio: 0 };
    }

    let parsedZones = [];
    try {
      if (typeof zonasInput === 'string') {
        const trimmed = zonasInput.trim();
        if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
          const raw = JSON.parse(trimmed);
          parsedZones = Array.isArray(raw) ? raw : [raw];
        } else {
          const otrosIdx = trimmed.search(/Otros:\s*/i);
          if (otrosIdx !== -1) {
            const beforeOtros = trimmed.slice(0, otrosIdx).replace(/,\s*$/, '');
            const afterOtros = trimmed.slice(otrosIdx).replace(/^Otros:\s*/i, '');
            const normalZones = beforeOtros ? beforeOtros.split(',').map(s => ({ nombre: s.trim() })) : [];
            normalZones.push({ id: 'otros', isOtros: true, nombre: `Otros: ${afterOtros}` });
            parsedZones = normalZones;
          } else {
            parsedZones = trimmed.split(',').map(s => ({ nombre: s.trim() }));
          }
        }
      } else if (Array.isArray(zonasInput)) {
        parsedZones = zonasInput;
      }
    } catch (e) {
      if (typeof zonasInput === 'string') {
        parsedZones = zonasInput.split(',').map(s => ({ nombre: s.trim() }));
      } else {
        parsedZones = [];
      }
    }

    const matchedZoneIds = new Set();

    for (const pz of parsedZones) {
      if (!pz) continue;
      const zId = pz.id;
      const zName = typeof pz === 'string' ? pz : (pz.nombre || pz.name || '');

      if (zId === 'otros' || pz.isOtros || (zName && zName.toLowerCase().startsWith('otros:'))) {
        hasOtros = true;
        otrosTexto = zName ? zName.replace(/^Otros:\s*/i, '') : '';
        otrosPrecio = Number(pz.precio || 0);
        continue;
      }

      // Try matching by ID first, then by normalized name (D-170)
      const normZName = normalizeZoneName(zName);
      const matched = (zonesCatalog || []).find(z => {
        if (zId && String(z.id) === String(zId)) return true;
        const normDbName = normalizeZoneName(z.nombre);
        if (normZName && normDbName === normZName) return true;
        if (normZName && normDbName && (normDbName.startsWith(normZName) || normZName.startsWith(normDbName))) return true;
        return false;
      });

      if (matched && !matchedZoneIds.has(matched.id)) {
        matchedZoneIds.add(matched.id);
      } else if (zId && zId !== 'otros') {
        matchedZoneIds.add(zId);
      }
    }

    // Fallback: match by substring across full text if no objects matched yet
    if (matchedZoneIds.size === 0 && zonesCatalog && zonesCatalog.length > 0) {
      const fullText = (typeof zonasInput === 'string' ? zonasInput : JSON.stringify(zonasInput || ''));
      const normFullText = normalizeZoneName(fullText);
      for (const z of zonesCatalog) {
        const normZ = normalizeZoneName(z.nombre);
        if (normZ && normFullText.includes(normZ)) {
          matchedZoneIds.add(z.id);
        }
      }
    }

    preselectedZoneIds = Array.from(matchedZoneIds);
    return { preselectedZoneIds, hasOtros, otrosTexto, otrosPrecio };
  };

  // Helper to recalculate updated prices based on current zone list
  const getUpdatedTurnoPrices = (turno) => {
    if (!turno) return { valorOriginal: 0, valorTotal: 0, bonificacion: 0, hasPriceUpdate: false, oldValorTotal: 0 };
    
    const storedBase = Number(turno.valorTotal || 0) + Number(turno.bonificacion || 0);

    // If historical (REALIZADO, CANCELADO, NO_ASISTIO) or has an explicit individual discount, preserve exact stored price
    const isHistorical = turno.estado === 'REALIZADO' || turno.estado === 'CANCELADO' || turno.estado === 'NO_ASISTIO';
    const hasIndividualDiscount = Number(turno.descuentoIndividualPorcentaje || 0) > 0 || Number(turno.descuentoIndividualMonto || 0) > 0;
    if (isHistorical || hasIndividualDiscount) {
      return {
        valorOriginal: hasIndividualDiscount && Number(turno.precioLista || 0) > 0 ? Number(turno.precioLista) : storedBase,
        valorTotal: Number(turno.valorTotal || 0),
        bonificacion: Number(turno.bonificacion || 0),
        hasPriceUpdate: false,
        oldValorTotal: Number(turno.valorTotal || 0)
      };
    }

    if (!zones || zones.length === 0) {
      return {
        valorOriginal: storedBase,
        valorTotal: Number(turno.valorTotal || 0),
        bonificacion: Number(turno.bonificacion || 0),
        hasPriceUpdate: false,
        oldValorTotal: Number(turno.valorTotal || 0)
      };
    }

    let parsedZones = [];
    try {
      if (typeof turno.zonas === 'string') {
        const trimmed = turno.zonas.trim();
        if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
          const raw = JSON.parse(trimmed);
          parsedZones = Array.isArray(raw) ? raw : [raw];
        } else {
          const otrosIdx = trimmed.search(/Otros:\s*/i);
          if (otrosIdx !== -1) {
            const beforeOtros = trimmed.slice(0, otrosIdx).replace(/,\s*$/, '');
            const afterOtros = trimmed.slice(otrosIdx).replace(/^Otros:\s*/i, '');
            const normalZones = beforeOtros ? beforeOtros.split(',').map(s => ({ nombre: s.trim() })) : [];
            normalZones.push({ id: 'otros', isOtros: true, nombre: `Otros: ${afterOtros}` });
            parsedZones = normalZones;
          } else {
            parsedZones = trimmed.split(',').map(s => ({ nombre: s.trim() }));
          }
        }
      } else if (Array.isArray(turno.zonas)) {
        parsedZones = turno.zonas;
      }
    } catch {
      if (typeof turno.zonas === 'string') {
        parsedZones = turno.zonas.split(',').map(s => ({ nombre: s.trim() }));
      } else {
        parsedZones = [];
      }
    }

    const matchedZoneObjs = [];
    const matchedZoneIds = new Set();

    for (const pz of parsedZones) {
      if (!pz) continue;
      const zId = pz.id;
      const zName = typeof pz === 'string' ? pz : (pz.nombre || pz.name || '');

      if (zId === 'otros' || (zName && zName.toLowerCase().startsWith('otros:'))) {
        continue;
      }

      const normZName = normalizeZoneName(zName);
      const matched = zones.find(z => {
        if (zId && String(z.id) === String(zId)) return true;
        const normDbName = normalizeZoneName(z.nombre);
        if (normZName && normDbName === normZName) return true;
        if (normZName && normDbName && (normDbName.startsWith(normZName) || normZName.startsWith(normDbName))) return true;
        return false;
      });

      if (matched && !matchedZoneIds.has(matched.id)) {
        matchedZoneIds.add(matched.id);
        matchedZoneObjs.push(matched);
      }
    }

    // Fallback: match by substring across full text if no objects matched
    if (matchedZoneObjs.length === 0) {
      const fullText = (typeof turno.zonas === 'string' ? turno.zonas : JSON.stringify(turno.zonas || ''));
      const normFullText = normalizeZoneName(fullText);
      for (const z of zones) {
        const normZ = normalizeZoneName(z.nombre);
        if (normZ && normFullText.includes(normZ)) {
          if (!matchedZoneIds.has(z.id)) {
            matchedZoneIds.add(z.id);
            matchedZoneObjs.push(z);
          }
        }
      }
    }

    let otrosPrice = 0;
    try {
      const parsed = typeof turno.zonas === 'string' ? JSON.parse(turno.zonas) : turno.zonas;
      if (Array.isArray(parsed)) {
        const o = parsed.find(z => z.id === 'otros' || (z.nombre && z.nombre.startsWith('Otros:')));
        if (o) {
          otrosPrice = Number(o.precio || 0);
        }
      }
    } catch (e) {}

    let currentBaseTotal = 0;
    if (matchedZoneObjs.length > 0) {
      const calcs = calculateTurnDetails(matchedZoneObjs, false);
      currentBaseTotal = calcs.valorTotal + otrosPrice;
    } else {
      currentBaseTotal = storedBase;
    }

    let valorTotal = currentBaseTotal;
    let bonificacion = 0;

    const hasDiscount = turno.descuentoTipo && turno.descuentoTipo !== 'NINGUNO' && turno.descuentoTipo !== 'SIN_DESCUENTO';

    if (hasDiscount) {
      if (turno.descuentoTipo === 'PORCENTAJE' && Number(turno.descuentoValor) > 0) {
        const rawDiscounted = currentBaseTotal * (1 - Number(turno.descuentoValor) / 100);
        valorTotal = Math.max(0, Math.round(rawDiscounted / 1000) * 1000);
        bonificacion = Math.max(0, currentBaseTotal - valorTotal);
      } else if (turno.descuentoTipo === 'PESOS' && Number(turno.descuentoValor) > 0) {
        bonificacion = Math.min(currentBaseTotal, Number(turno.descuentoValor));
        valorTotal = Math.max(0, currentBaseTotal - bonificacion);
      } else if (turno.bonificacion > 0) {
        if (storedBase > 0) {
          const impliedPct = Math.round((Number(turno.bonificacion) / storedBase) * 100);
          if (impliedPct > 0 && impliedPct < 100) {
            const rawDiscounted = currentBaseTotal * (1 - impliedPct / 100);
            valorTotal = Math.max(0, Math.round(rawDiscounted / 1000) * 1000);
            bonificacion = Math.max(0, currentBaseTotal - valorTotal);
          } else {
            bonificacion = Math.min(currentBaseTotal, Number(turno.bonificacion));
            valorTotal = Math.max(0, currentBaseTotal - bonificacion);
          }
        }
      }
    } else {
      // Without discount: use updated current catalog price
      valorTotal = currentBaseTotal;
      bonificacion = 0;
    }

    const hasPriceUpdate = currentBaseTotal !== storedBase || valorTotal !== Number(turno.valorTotal || 0);

    return {
      valorOriginal: currentBaseTotal,
      valorTotal,
      bonificacion,
      hasPriceUpdate,
      oldValorTotal: Number(turno.valorTotal || 0)
    };
  };

  // Helper canónico: devuelve la nota de operador guardada en BD para el turno (fallback al cliente solo si turno.notasGonzalo es null/undefined)
  const getBaselineNotasGonzalo = (turno) => {
    if (!turno) return '';
    if (turno.notasGonzalo !== null && turno.notasGonzalo !== undefined) {
      return String(turno.notasGonzalo);
    }
    return String(turno.cliente?.notasGonzalo || '');
  };

  // Helper canónico: devuelve el valor mostrado por defecto de Dinero a Favor para un turno
  const getBaselineDineroAFavor = (turno) => {
    if (!turno) return '';
    const clientSaldo = Number(turno.cliente?.saldoAFavor || 0);
    const dyn = getUpdatedTurnoPrices(turno);
    const effValorTotal = Number(dyn?.valorTotal ?? turno.valorTotal ?? 0);
    const effValorSena = Number(turno.valorSeña || 0);
    const señaExcedente = Math.max(0, effValorSena - effValorTotal);
    const autoVal = señaExcedente > 0 ? señaExcedente : (clientSaldo > 0 ? clientSaldo : '');
    if (Number(turno.dineroAFavor) > 0) return turno.dineroAFavor;
    return autoVal;
  };

  // Abrir detalle de turno cargando siempre los datos más recientes desde PostgreSQL (evita pisar potencias nuevas desde otro dispositivo - D-199)
  const openTurnoDetails = (app) => {
    if (!app) return;
    setSelectedTurno(app);
    setIsDetailsOpen(true);
    if (!app.id) return;
    fetch(`/api/admin/turnos/${app.id}?_t=${Date.now()}`, {
      credentials: 'include',
      cache: 'no-store'
    })
      .then(res => (res.ok ? res.json() : null))
      .then(fresh => {
        if (!fresh || fresh.error || initializedTurnoIdRef.current !== fresh.id) return;
        const freshNotas = getBaselineNotasGonzalo(fresh);
        const oldNotas = getBaselineNotasGonzalo(app);
        const freshClientObs = fresh.cliente?.observaciones || '';
        const oldClientObs = app.cliente?.observaciones || '';
        const freshTurnoObs = fresh.observaciones || '';
        const oldTurnoObs = app.observaciones || '';
        const freshFreq = fresh.cliente?.frecuencia || 4;
        const oldFreq = app.cliente?.frecuencia || 4;

        setSelectedTurno(prev => (prev && prev.id === fresh.id ? fresh : prev));
        // Actualizar campos temporales SOLO si el usuario aún no los tocó respecto al snapshot inicial
        setTempClientNotasGonzalo(curr => (curr === oldNotas ? freshNotas : curr));
        setTempClientObservaciones(curr => (curr === oldClientObs ? freshClientObs : curr));
        setTempTurnoObservaciones(curr => (curr === oldTurnoObs ? freshTurnoObs : curr));
        setTempClientFrecuencia(curr => (curr === oldFreq ? freshFreq : curr));
        setTempComisionUsuarioId(curr => (curr === (app.comisionUsuarioId || '') ? (fresh.comisionUsuarioId || '') : curr));
        setTempComisionGestion(curr => (curr === (app.comisionGestion || '') ? (fresh.comisionGestion || '') : curr));
        setTempBoxId(curr => (curr === (app.boxId || app.box?.id || '') ? (fresh.boxId || fresh.box?.id || '') : curr));
        setTempOperadorId(curr => (curr === (app.operadorId || '') ? (fresh.operadorId || '') : curr));
        setTempMetodoPago(curr => (curr === (app.metodoPago || 'TRANSFERENCIA') ? (fresh.metodoPago || 'TRANSFERENCIA') : curr));
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (selectedTurno) {
      // Solo inicializar todos los campos temporales al abrir un turno NUEVO (distinto id).
      // Evita que cambios inline (Box, Operador, Método Pago, Checkboxes, etc.) borren notas sin guardar (D-199).
      if (initializedTurnoIdRef.current === selectedTurno.id) {
        return;
      }
      initializedTurnoIdRef.current = selectedTurno.id;

      setTempTurnoObservaciones(selectedTurno.observaciones || '');
      setTempBoxId(selectedTurno.boxId || selectedTurno.box?.id || '');
      setTempOperadorId(selectedTurno.operadorId || '');
      setTempMetodoPago(selectedTurno.metodoPago || 'TRANSFERENCIA');
      setTempComisionUsuarioId(selectedTurno.comisionUsuarioId || '');
      setTempComisionPorcentaje(
        selectedTurno.comisionPorcentaje !== undefined && selectedTurno.comisionPorcentaje !== null
          ? selectedTurno.comisionPorcentaje
          : (selectedTurno.comisionUsuario?.comisionTurnoPct || 0)
      );
      setTempComisionGestion(selectedTurno.comisionGestion || '');
      setTempMontoEfectivo(selectedTurno.montoEfectivo ?? '');
      setTempMontoTransferencia(selectedTurno.montoTransferencia ?? '');
      const baseDinero = getBaselineDineroAFavor(selectedTurno);
      setTempDineroAFavor(baseDinero);
      setInitialDineroAFavor(baseDinero);
      setRecoveredDraftNotas(false);

      if (selectedTurno.cliente) {
        setTempClientObservaciones(selectedTurno.cliente.observaciones || '');
        setTempClientFrecuencia(selectedTurno.cliente.frecuencia || 4);

        const dbNotas = getBaselineNotasGonzalo(selectedTurno);
        let initialNotas = dbNotas;
        try {
          const rawDraft = typeof window !== 'undefined' ? localStorage.getItem(`draft_notas_${selectedTurno.id}`) : null;
          if (rawDraft) {
            let parsedDraft = null;
            try { parsedDraft = JSON.parse(rawDraft); } catch { parsedDraft = null; }
            // Solo restaurar borradores estructurados v2 cuyo baseValue coincide con BD actual (evita resucitar potencias viejas - D-199)
            if (
              parsedDraft &&
              typeof parsedDraft === 'object' &&
              typeof parsedDraft.value === 'string' &&
              typeof parsedDraft.baseValue === 'string' &&
              parsedDraft.baseValue.trim() === dbNotas.trim() &&
              parsedDraft.value.trim() !== dbNotas.trim()
            ) {
              initialNotas = parsedDraft.value;
              setRecoveredDraftNotas(true);
            } else {
              localStorage.removeItem(`draft_notas_${selectedTurno.id}`);
            }
          }
        } catch (_) {}
        setTempClientNotasGonzalo(initialNotas);

        const clientTurnos = selectedTurno.cliente.turnos || [];
        const completedInSystem = clientTurnos.filter(t => t.estado === 'REALIZADO').length;
        const previas = selectedTurno.cliente.sesionesPrevias || 0;
        setTempClientSesionesPrevias(previas);
        tempClientSesionesPreviasRef.current = previas;
        setTempClientSesionesTotal(completedInSystem + previas);

        let initialDate = '';
        if (selectedTurno.cliente.fechaPrimerTurno) {
          try {
            initialDate = new Date(selectedTurno.cliente.fechaPrimerTurno).toISOString().split('T')[0];
          } catch {
            initialDate = '';
          }
        } else {
          let earliestDate = null;
          if (clientTurnos.length > 0) {
            const sorted = [...clientTurnos].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
            earliestDate = sorted[0]?.fecha;
          }
          if (!earliestDate && selectedTurno.cliente.fechaAlta) {
            earliestDate = selectedTurno.cliente.fechaAlta;
          }
          if (!earliestDate) {
            earliestDate = selectedTurno.fecha;
          }
          try {
            initialDate = new Date(earliestDate).toISOString().split('T')[0];
          } catch {
            initialDate = '';
          }
        }
        setTempClientFechaPrimerTurno(initialDate);
        setInitialClientFechaPrimerTurno(initialDate);
        tempClientFechaPrimerTurnoRef.current = initialDate;

        let initialBday = '';
        let initialDay = '';
        let initialMonth = '';
        if (selectedTurno.cliente.fechaNacimiento) {
          try {
            const bDate = new Date(selectedTurno.cliente.fechaNacimiento);
            const iso = bDate.toISOString().split('T')[0];
            initialBday = iso;
            const parts = iso.split('-');
            if (parts.length === 3) {
              initialMonth = String(parseInt(parts[1], 10));
              initialDay = String(parseInt(parts[2], 10));
            }
          } catch {
            initialBday = '';
            initialDay = '';
            initialMonth = '';
          }
        }
        setTempClientFechaNacimiento(initialBday);
        setInitialClientFechaNacimiento(initialBday);
        setTempClientBdayDay(initialDay);
        setTempClientBdayMonth(initialMonth);
        setInitialClientBdayDay(initialDay);
        setInitialClientBdayMonth(initialMonth);
      } else {
        setTempClientObservaciones('');
        setTempClientFrecuencia(4);
        setTempClientNotasGonzalo('');
        setTempClientFechaPrimerTurno('');
        setInitialClientFechaPrimerTurno('');
        setTempClientFechaNacimiento('');
        setInitialClientFechaNacimiento('');
        setTempClientBdayDay('');
        setTempClientBdayMonth('');
        setInitialClientBdayDay('');
        setInitialClientBdayMonth('');
        tempClientFechaPrimerTurnoRef.current = '';
        setTempClientSesionesTotal(0);
        setTempClientSesionesPrevias(0);
        tempClientSesionesPreviasRef.current = 0;
      }

      // Initialize selected future senas from selectedTurno.senasCobradasIds (D-162)
      let initialChecked = {};
      if (selectedTurno.senasCobradasIds) {
        try {
          const ids = JSON.parse(selectedTurno.senasCobradasIds);
          if (Array.isArray(ids)) {
            ids.forEach(id => { initialChecked[id] = true; });
          }
        } catch {
          selectedTurno.senasCobradasIds.split(',').forEach(id => {
            const trimmed = id.trim();
            if (trimmed) initialChecked[trimmed] = true;
          });
        }
      }
      setSelectedFutureSenas(initialChecked);
    } else {
      initializedTurnoIdRef.current = null;
      setTempTurnoObservaciones('');
      setTempComisionUsuarioId('');
      setTempComisionPorcentaje(0);
      setTempComisionGestion('');
      setTempClientObservaciones('');
      setTempClientFrecuencia(4);
      setTempClientNotasGonzalo('');
      setTempClientFechaPrimerTurno('');
      setInitialClientFechaPrimerTurno('');
      setTempClientFechaNacimiento('');
      setInitialClientFechaNacimiento('');
      setTempClientBdayDay('');
      setTempClientBdayMonth('');
      setInitialClientBdayDay('');
      setInitialClientBdayMonth('');
      setTempBoxId('');
      setTempOperadorId('');
      setTempMetodoPago('TRANSFERENCIA');
      tempClientFechaPrimerTurnoRef.current = '';
      setTempClientSesionesTotal(0);
      setTempClientSesionesPrevias(0);
      tempClientSesionesPreviasRef.current = 0;
      setTempMontoEfectivo('');
      setTempMontoTransferencia('');
      setTempDineroAFavor('');
      setInitialDineroAFavor('');
      setRecoveredDraftNotas(false);
      setSelectedFutureSenas({});
      setIsZonasRealizadasOpen(false);
      setExpandedObsGeneral(false);
      setExpandedNotasGonzalo(false);
      setExpandedTurnoObs(false);
    }
  }, [selectedTurno]);

  // Siguientes turnos agendados y resumen de zonas (D-162)
  const getClientFutureTurnos = useCallback((turno) => {
    if (!turno || !turno.cliente?.turnos) return [];
    const currentFechaStr = turno.fecha ? new Date(turno.fecha).toISOString().split('T')[0] : '';
    const currentStartMin = timeToMinutes(turno.horaInicio || '00:00');

    return (turno.cliente.turnos || []).filter(t => {
      if (t.id === turno.id) return false;
      if (!['SEÑADO', 'REPROGRAMADO', 'PENDIENTE_AUTORIZACION', 'PENDIENTE_PAGO'].includes(t.estado)) return false;

      const tFechaStr = t.fecha ? new Date(t.fecha).toISOString().split('T')[0] : '';
      if (tFechaStr > currentFechaStr) return true;
      if (tFechaStr === currentFechaStr) {
        return timeToMinutes(t.horaInicio || '00:00') > currentStartMin;
      }
      return false;
    }).sort((a, b) => {
      const aDate = a.fecha ? new Date(a.fecha).toISOString().split('T')[0] : '';
      const bDate = b.fecha ? new Date(b.fecha).toISOString().split('T')[0] : '';
      if (aDate !== bDate) return aDate.localeCompare(bDate);
      return timeToMinutes(a.horaInicio || '00:00') - timeToMinutes(b.horaInicio || '00:00');
    });
  }, []);

  const formatTurnoZonasList = (zonasRaw) => {
    if (!zonasRaw) return '—';
    let parsed = [];
    if (Array.isArray(zonasRaw)) {
      parsed = zonasRaw;
    } else if (typeof zonasRaw === 'string') {
      try {
        parsed = JSON.parse(zonasRaw);
      } catch {
        return zonasRaw;
      }
    }
    if (!Array.isArray(parsed) || parsed.length === 0) return '—';
    return parsed.map(z => z.nombre || z.id || z).filter(Boolean).join(', ');
  };

  const getZonasRealizadasSummary = (turnos) => {
    if (!Array.isArray(turnos)) return [];
    const countsMap = new Map(); // normKey -> { nombre, count }
    const addZoneCount = (displayName) => {
      const clean = String(displayName || '').replace(/\s+/g, ' ').trim();
      if (!clean || !/[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]/.test(clean)) return;
      const normKey = clean
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      if (countsMap.has(normKey)) {
        countsMap.get(normKey).count += 1;
      } else {
        const formatted = clean.charAt(0).toUpperCase() + clean.slice(1);
        countsMap.set(normKey, { nombre: formatted, count: 1 });
      }
    };

    turnos.forEach(t => {
      if (t.estado !== 'REALIZADO') return;
      let list = [];
      if (Array.isArray(t.zonas)) {
        list = t.zonas;
      } else if (typeof t.zonas === 'string') {
        try {
          list = JSON.parse(t.zonas);
        } catch {
          list = [];
        }
      }
      if (Array.isArray(list)) {
        list.forEach(z => {
          let name = z?.nombre || (typeof z === 'string' ? z : null);
          if (name) {
            name = name.trim();
            // Separar subzonas de "Otros: Zona1, Zona2" en filas individuales (D-191 / D-198 / D-203)
            // En la tabla visual "Zonas realizadas" de la ficha incluimos tanto subzonas oficiales de Otros
            // como comentarios/zonas libres (ej. "Cicatriz"), sin afectar Estadísticas.
            if (/^Otros\s*:/i.test(name)) {
              const rawSubs = name.replace(/^Otros\s*:\s*/i, '').trim();
              const parts = rawSubs
                .split(',')
                .map(s => s.replace(/\s*\(Bonificado\)\s*/gi, '').trim())
                .filter(Boolean);
              parts.forEach(subName => {
                if (subName === OTROS_COMENTARIO_SENTINEL || /^comentarios$/i.test(subName)) return;
                const canonical = findCanonicalOtrosSubzona(subName, zonasOtrosList);
                addZoneCount(canonical || subName);
              });
            } else {
              addZoneCount(name);
            }
          }
        });
      }
    });
    return Array.from(countsMap.values())
      .filter(item => item.count > 0)
      .sort((a, b) => b.count - a.count);
  };

  const getPreviousTurnoWeeksInfo = (currentTurno) => {
    if (!currentTurno || !currentTurno.cliente?.turnos) return null;
    const currentFechaStr = currentTurno.fecha ? new Date(currentTurno.fecha).toISOString().split('T')[0] : '';
    const currentStartMin = timeToMinutes(currentTurno.horaInicio || '00:00');

    const prevTurnos = (currentTurno.cliente.turnos || []).filter(t => {
      if (t.id === currentTurno.id) return false;
      if (t.estado !== 'REALIZADO') return false;
      const tFechaStr = t.fecha ? new Date(t.fecha).toISOString().split('T')[0] : '';
      if (tFechaStr < currentFechaStr) return true;
      if (tFechaStr === currentFechaStr) {
        return timeToMinutes(t.horaInicio || '00:00') < currentStartMin;
      }
      return false;
    }).sort((a, b) => {
      const aDate = a.fecha ? new Date(a.fecha).toISOString().split('T')[0] : '';
      const bDate = b.fecha ? new Date(b.fecha).toISOString().split('T')[0] : '';
      if (aDate !== bDate) return bDate.localeCompare(aDate);
      return timeToMinutes(b.horaInicio || '00:00') - timeToMinutes(a.horaInicio || '00:00');
    });

    if (prevTurnos.length === 0) return null;
    const lastCompleted = prevTurnos[0];
    const lastDate = new Date(lastCompleted.fecha);
    const curDate = new Date(currentTurno.fecha);
    const diffDays = Math.max(0, Math.round((curDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)));
    const weeks = Math.round(diffDays / 7);
    const dateFormatted = lastCompleted.fecha ? new Date(lastCompleted.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }) : '';
    return { weeks, dateFormatted, days: diffDays };
  };

  const handleToggleFutureSena = async (futureTurnoId) => {
    if (!selectedTurno) return;
    const nextChecked = {
      ...selectedFutureSenas,
      [futureTurnoId]: !selectedFutureSenas[futureTurnoId]
    };
    if (!nextChecked[futureTurnoId]) {
      delete nextChecked[futureTurnoId];
    }
    setSelectedFutureSenas(nextChecked);

    const checkedIds = Object.keys(nextChecked);
    const serialized = JSON.stringify(checkedIds);

    setSelectedTurno(prev => ({
      ...prev,
      senasCobradasIds: serialized
    }));

    try {
      await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ senasCobradasIds: serialized })
      });
      fetchAppointments();
    } catch (err) {
      console.error('Error saving senasCobradasIds:', err);
    }
  };

  // Persist draft notas ONLY when user actually has unsaved local edits (structured JSON v2 - D-199)
  useEffect(() => {
    if (!selectedTurno?.id || initializedTurnoIdRef.current !== selectedTurno.id) return;
    try {
      const dbNotas = getBaselineNotasGonzalo(selectedTurno);
      const isDirty = (tempClientNotasGonzalo || '').trim() !== dbNotas.trim();
      if (isDirty) {
        localStorage.setItem(
          `draft_notas_${selectedTurno.id}`,
          JSON.stringify({ value: tempClientNotasGonzalo, baseValue: dbNotas, savedAt: Date.now() })
        );
      } else {
        localStorage.removeItem(`draft_notas_${selectedTurno.id}`);
      }
    } catch (_) {}
  }, [selectedTurno, tempClientNotasGonzalo]);

  const handleTotalSesionesChange = (newTotalVal) => {
    const val = Math.max(0, parseInt(newTotalVal, 10) || 0);
    setTempClientSesionesTotal(val);
    const clientTurnos = selectedTurno?.cliente?.turnos || [];
    const completedInSystem = clientTurnos.filter(t => t.estado === 'REALIZADO').length;
    const computedPrevias = Math.max(0, val - completedInSystem);
    tempClientSesionesPreviasRef.current = computedPrevias;
    setTempClientSesionesPrevias(computedPrevias);
  };

  // Guardado dedicado, atómico y explícito de Observaciones del Operador (notasGonzalo) - D-199
  // Envía ÚNICAMENTE notasGonzalo a PUT /api/admin/turnos/[id] (el backend propaga a turnos posteriores y Cliente).
  const handleSaveNotasOperador = async (silent = false) => {
    if (!selectedTurno?.id) return false;
    setSavingNotasOperador(true);
    try {
      const targetNotas = typeof tempClientNotasGonzalo === 'string' ? tempClientNotasGonzalo.trim() : '';
      const res = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ notasGonzalo: targetNotas })
      });

      if (res.ok) {
        const saved = await res.json().catch(() => null);
        const confirmedNotas = saved?.notasGonzalo !== undefined && saved?.notasGonzalo !== null
          ? String(saved.notasGonzalo)
          : targetNotas;
        try { localStorage.removeItem(`draft_notas_${selectedTurno.id}`); } catch (_) {}
        setRecoveredDraftNotas(false);
        setTempClientNotasGonzalo(confirmedNotas);
        setSelectedTurno(prev => {
          if (!prev || prev.id !== selectedTurno.id) return prev;
          return {
            ...prev,
            notasGonzalo: confirmedNotas,
            cliente: prev.cliente ? { ...prev.cliente, notasGonzalo: confirmedNotas } : prev.cliente
          };
        });
        setAppointments(prevList => prevList.map(t => {
          if (t.id === selectedTurno.id) {
            return {
              ...t,
              notasGonzalo: confirmedNotas,
              cliente: t.cliente ? { ...t.cliente, notasGonzalo: confirmedNotas } : t.cliente
            };
          }
          return t;
        }));
        if (!silent) showToast('✅ Notas del operador guardadas correctamente.');
        fetchAppointments(true);
        return true;
      } else if (res.status === 401) {
        console.warn('Session expired (401) during save notas operador. Opening emergency re-auth modal.');
        pendingSaveActionRef.current = async () => {
          await handleSaveNotasOperador(false);
        };
        setShowReauthModal(true);
        showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar tus notas del operador.', 'info');
        return false;
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Error al guardar las notas del operador. Reintentá.', 'error');
        return false;
      }
    } catch (e) {
      console.error('Error saving notas operador:', e);
      showToast('Error de red al guardar las notas del operador. Tus cambios siguen en pantalla.', 'error');
      return false;
    } finally {
      setSavingNotasOperador(false);
    }
  };

  // Guardado explícito de campos de ficha del cliente (Observaciones generales, Frecuencia, Fecha 1° turno, Sesiones, Cumpleaños).
  // NUNCA envía notasGonzalo para impedir pisar potencias nuevas de otro dispositivo o de turnos posteriores (D-199).
  const handleSaveClientObservaciones = async (silent = false, overrides = {}) => {
    if (!selectedTurno || !selectedTurno.cliente) return false;
    // Blindaje contra SyntheticEvent si algún caller pasa onClick={handleSaveClientObservaciones}
    const isSilent = silent === true;
    const safeOverrides = (overrides && typeof overrides === 'object' && !overrides.nativeEvent) ? overrides : {};
    const section = safeOverrides.section || 'all';

    if (section === 'obsGenerales') setSavingObsGenerales(true);
    else if (section === 'frecuencia') setSavingFrecuencia(true);
    else if (section === 'fechaSesiones') setSavingFechaSesiones(true);

    try {
      const targetObs = safeOverrides.observaciones !== undefined ? safeOverrides.observaciones : tempClientObservaciones;
      const targetFreq = safeOverrides.frecuencia !== undefined ? safeOverrides.frecuencia : tempClientFrecuencia;
      const targetFechaPrimer = safeOverrides.fechaPrimerTurno !== undefined
        ? safeOverrides.fechaPrimerTurno
        : (tempClientFechaPrimerTurnoRef.current || tempClientFechaPrimerTurno || null);
      const targetSesionesPrevias = safeOverrides.sesionesPrevias !== undefined
        ? safeOverrides.sesionesPrevias
        : (tempClientSesionesPreviasRef.current !== undefined ? tempClientSesionesPreviasRef.current : tempClientSesionesPrevias);
      const targetFechaNacimiento = safeOverrides.fechaNacimiento !== undefined
        ? safeOverrides.fechaNacimiento
        : (tempClientFechaNacimiento || null);

      const bdayIncomplete = (Boolean(tempClientBdayDay) !== Boolean(tempClientBdayMonth)) && safeOverrides.fechaNacimiento === undefined;
      if ((section === 'fechaSesiones' || section === 'all') && bdayIncomplete) {
        showToast('Para guardar el cumpleaños seleccioná tanto el Día como el Mes (o borrá ambos).', 'error');
        return false;
      }

      const obsChanged = (targetObs || '') !== (selectedTurno.cliente?.observaciones || '');
      const freqChanged = Number(targetFreq || 4) !== Number(selectedTurno.cliente?.frecuencia || 4);
      const fechaPrimerChanged = (targetFechaPrimer || '') !== (initialClientFechaPrimerTurno || '');
      const sesionesChanged = Number(targetSesionesPrevias || 0) !== Number(selectedTurno.cliente?.sesionesPrevias || 0);
      const bdayChanged = (targetFechaNacimiento || '') !== (initialClientFechaNacimiento || '');

      const shouldSendObs = section === 'obsGenerales' || (section === 'all' && (obsChanged || safeOverrides.observaciones !== undefined));
      const shouldSendFreq = section === 'frecuencia' || (section === 'all' && (freqChanged || safeOverrides.frecuencia !== undefined));
      const shouldSendFechaPrimer = (section === 'fechaSesiones' || section === 'all') && (fechaPrimerChanged || safeOverrides.fechaPrimerTurno !== undefined);
      const shouldSendSesiones = (section === 'fechaSesiones' || section === 'all') && (sesionesChanged || safeOverrides.sesionesPrevias !== undefined);
      const shouldSendBday = (section === 'fechaSesiones' || section === 'all') && (bdayChanged || safeOverrides.fechaNacimiento !== undefined);

      const clientBody = {};
      if (shouldSendObs) clientBody.observaciones = targetObs;
      if (shouldSendFreq) clientBody.frecuencia = targetFreq;
      if (shouldSendFechaPrimer) clientBody.fechaPrimerTurno = targetFechaPrimer;
      if (shouldSendSesiones) clientBody.sesionesPrevias = targetSesionesPrevias;
      if (shouldSendBday) clientBody.fechaNacimiento = targetFechaNacimiento;

      if (Object.keys(clientBody).length === 0) {
        return true;
      }

      // Si cambió frecuencia, también notificamos a PUT /api/admin/turnos/[id] para registrar el tag [Frecuencia cambiada...]
      let turnoRes = null;
      if (selectedTurno.id && shouldSendFreq && freqChanged) {
        turnoRes = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ frecuencia: targetFreq })
        });
        if (turnoRes.status === 401) {
          pendingSaveActionRef.current = async () => {
            await handleSaveClientObservaciones(false, safeOverrides);
          };
          setShowReauthModal(true);
          showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar.', 'info');
          return false;
        }
      }

      const clientRes = await fetch(`/api/admin/clientes/${selectedTurno.cliente.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(clientBody)
      });

      if (clientRes.ok) {
        const updatedClient = await clientRes.json().catch(() => null);
        const updatedTurnoFromFreq = (turnoRes && turnoRes.ok) ? await turnoRes.json().catch(() => null) : null;

        if (shouldSendFechaPrimer) {
          const nextFp = targetFechaPrimer || '';
          setTempClientFechaPrimerTurno(nextFp);
          setInitialClientFechaPrimerTurno(nextFp);
          tempClientFechaPrimerTurnoRef.current = nextFp;
        }
        if (shouldSendSesiones) {
          setTempClientSesionesPrevias(targetSesionesPrevias);
          tempClientSesionesPreviasRef.current = targetSesionesPrevias;
        }
        if (shouldSendBday) {
          setTempClientFechaNacimiento(targetFechaNacimiento || '');
          setInitialClientFechaNacimiento(targetFechaNacimiento || '');
          setInitialClientBdayDay(tempClientBdayDay || '');
          setInitialClientBdayMonth(tempClientBdayMonth || '');
        }

        setSelectedTurno(prev => {
          if (!prev || prev.id !== selectedTurno.id) return prev;
          const mergedClient = {
            ...(prev.cliente || {}),
            ...(shouldSendObs ? { observaciones: targetObs } : {}),
            ...(shouldSendFreq ? { frecuencia: targetFreq } : {}),
            ...(shouldSendFechaPrimer ? { fechaPrimerTurno: updatedClient?.fechaPrimerTurno ?? targetFechaPrimer } : {}),
            ...(shouldSendBday ? { fechaNacimiento: updatedClient?.fechaNacimiento ?? targetFechaNacimiento } : {}),
            ...(shouldSendSesiones ? { sesionesPrevias: targetSesionesPrevias } : {})
          };
          return {
            ...prev,
            ...(updatedTurnoFromFreq?.observaciones !== undefined ? { observaciones: updatedTurnoFromFreq.observaciones } : {}),
            cliente: mergedClient
          };
        });
        if (updatedTurnoFromFreq?.observaciones !== undefined && tempTurnoObservaciones === (selectedTurno.observaciones || '')) {
          setTempTurnoObservaciones(updatedTurnoFromFreq.observaciones || '');
        }
        if (!isSilent) {
          const msg = section === 'obsGenerales'
            ? 'Observaciones generales guardadas.'
            : section === 'frecuencia'
              ? 'Frecuencia guardada.'
              : section === 'fechaSesiones'
                ? 'Fecha, sesiones y cumpleaños guardados.'
                : 'Datos del cliente guardados.';
          showToast(msg);
        }
        fetchAppointments(true);
        return true;
      } else if (clientRes.status === 401) {
        console.warn('Session expired (401) during save client data. Opening emergency re-auth modal.');
        pendingSaveActionRef.current = async () => {
          await handleSaveClientObservaciones(false, safeOverrides);
        };
        setShowReauthModal(true);
        showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar.', 'info');
        return false;
      } else {
        const err = await clientRes.json().catch(() => ({}));
        showToast(err.error || 'Error al guardar datos del cliente.', 'error');
        return false;
      }
    } catch (e) {
      console.error('Error saving client observations/frecuencia:', e);
      showToast('Error de red al guardar datos del cliente.', 'error');
      return false;
    } finally {
      if (section === 'obsGenerales') setSavingObsGenerales(false);
      else if (section === 'frecuencia') setSavingFrecuencia(false);
      else if (section === 'fechaSesiones') setSavingFechaSesiones(false);
    }
  };

  const handleSaveTurnoObservaciones = async (silent = false) => {
    if (!selectedTurno) return false;
    const isSilent = silent === true;
    setSavingTurnoObs(true);
    try {
      const res = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          observaciones: tempTurnoObservaciones
        })
      });
      if (res.ok) {
        if (!isSilent) showToast('Comentarios de este turno guardados.');
        setSelectedTurno(prev => prev ? { ...prev, observaciones: tempTurnoObservaciones } : null);
        setAppointments(prevList => prevList.map(t => (t.id === selectedTurno.id ? { ...t, observaciones: tempTurnoObservaciones } : t)));
        fetchAppointments(true);
        return true;
      } else if (res.status === 401) {
        console.warn('Session expired (401) during save turno obs. Opening emergency re-auth modal.');
        pendingSaveActionRef.current = async () => {
          await handleSaveTurnoObservaciones(false);
        };
        setShowReauthModal(true);
        showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar.', 'info');
        return false;
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Error al guardar comentarios del turno.', 'error');
        return false;
      }
    } catch (e) {
      console.error('Error saving turno observaciones:', e);
      showToast('Error de conexión al guardar comentarios.', 'error');
      return false;
    } finally {
      setSavingTurnoObs(false);
    }
  };

  const handleSaveBoxTurno = async (silent = false) => {
    if (!selectedTurno?.id) return false;
    const isSilent = silent === true;
    setSavingBox(true);
    try {
      const newBoxId = tempBoxId || null;
      const res = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ boxId: newBoxId })
      });
      if (res.ok) {
        const updated = await res.json().catch(() => null);
        const resolvedBox = updated?.box || boxes.find(b => b.id === newBoxId) || null;
        setSelectedTurno(prev => (prev && prev.id === selectedTurno.id ? { ...prev, boxId: newBoxId, box: resolvedBox } : prev));
        setTempBoxId(newBoxId || '');
        if (!isSilent) showToast(`Box guardado: ${resolvedBox?.nombre || 'Box Principal'}`);
        fetchAppointments(true);
        return true;
      } else if (res.status === 401) {
        pendingSaveActionRef.current = async () => { await handleSaveBoxTurno(false); };
        setShowReauthModal(true);
        showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar.', 'info');
        return false;
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Error al guardar el Box.', 'error');
        return false;
      }
    } catch (err) {
      console.error('Error saving box:', err);
      showToast('Error de red al guardar el Box.', 'error');
      return false;
    } finally {
      setSavingBox(false);
    }
  };

  const handleSaveOperadorTurno = async (silent = false) => {
    if (!selectedTurno?.id) return false;
    const isSilent = silent === true;
    setSavingOperador(true);
    try {
      const newOpId = tempOperadorId || null;
      const chosenOp = operadores.find(op => op.id === newOpId);
      const payload = { operadorId: newOpId };
      if (chosenOp?.boxPredeterminadoId) {
        payload.boxId = chosenOp.boxPredeterminadoId;
      }
      const res = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const updated = await res.json().catch(() => null);
        const resolvedOp = updated?.operador || chosenOp || null;
        setSelectedTurno(prev => (prev && prev.id === selectedTurno.id ? {
          ...prev,
          operadorId: newOpId,
          operador: resolvedOp,
          ...(chosenOp?.boxPredeterminadoId ? {
            boxId: chosenOp.boxPredeterminadoId,
            box: boxes.find(b => b.id === chosenOp.boxPredeterminadoId) || prev.box
          } : {})
        } : prev));
        setTempOperadorId(newOpId || '');
        if (chosenOp?.boxPredeterminadoId) setTempBoxId(chosenOp.boxPredeterminadoId);
        if (!isSilent) showToast(`Operador guardado: ${resolvedOp?.nombre || 'Gonzalo'}${chosenOp?.boxPredeterminadoId ? ' (Box actualizado)' : ''}`);
        fetchAppointments(true);
        return true;
      } else if (res.status === 401) {
        pendingSaveActionRef.current = async () => { await handleSaveOperadorTurno(false); };
        setShowReauthModal(true);
        showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar.', 'info');
        return false;
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Error al guardar el operador.', 'error');
        return false;
      }
    } catch (err) {
      console.error('Error saving operador:', err);
      showToast('Error de red al guardar el operador.', 'error');
      return false;
    } finally {
      setSavingOperador(false);
    }
  };

  const handleSaveMetodoPago = async (silent = false) => {
    if (!selectedTurno?.id) return false;
    const isSilent = silent === true;
    setSavingMetodoPago(true);
    try {
      const val = tempMetodoPago || 'TRANSFERENCIA';
      const payload = { metodoPago: val };
      if (val === 'AMBOS') {
        payload.montoEfectivo = tempMontoEfectivo === '' || tempMontoEfectivo === null ? 0 : Number(tempMontoEfectivo);
        payload.montoTransferencia = tempMontoTransferencia === '' || tempMontoTransferencia === null ? 0 : Number(tempMontoTransferencia);
      }
      const res = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const savedData = await res.json().catch(() => ({}));
        setSelectedTurno(prev => (prev && prev.id === selectedTurno.id ? {
          ...prev,
          metodoPago: val,
          ...(val === 'AMBOS' ? { montoEfectivo: payload.montoEfectivo, montoTransferencia: payload.montoTransferencia } : {}),
          ...(savedData?.cliente ? { cliente: savedData.cliente } : {})
        } : prev));
        setTempMetodoPago(val);
        if (val === 'AMBOS') {
          setTempMontoEfectivo(payload.montoEfectivo);
          setTempMontoTransferencia(payload.montoTransferencia);
        }
        const metodoLabel = val === 'TRANSFERENCIA' ? '🏦 Transferencia' : val === 'EFECTIVO' ? '💵 Efectivo' : '🔀 Ambos';
        const syncedDates = Array.isArray(savedData?.syncedNextTurnosDates) && savedData.syncedNextTurnosDates.length > 0
          ? ` (${savedData.syncedNextTurnosDates.join(', ')})`
          : '';
        const syncSuffix = savedData?.syncedNextTurnosCount > 0
          ? ` — También actualizado en ${savedData.syncedNextTurnosCount > 1 ? 'los siguientes turnos' : 'el siguiente turno'}${syncedDates}`
          : '';
        if (!isSilent) showToast(`Método de pago guardado: ${metodoLabel}${syncSuffix}`);
        fetchAppointments(true);
        return true;
      } else if (res.status === 401) {
        pendingSaveActionRef.current = async () => { await handleSaveMetodoPago(false); };
        setShowReauthModal(true);
        showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar.', 'info');
        return false;
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Error al guardar el método de pago.', 'error');
        return false;
      }
    } catch (err) {
      console.error('Error saving metodoPago:', err);
      showToast('Error de red al guardar el método de pago.', 'error');
      return false;
    } finally {
      setSavingMetodoPago(false);
    }
  };

  const handleSaveSplitPago = async (silent = false) => {
    if (!selectedTurno) return false;
    const isSilent = silent === true;
    setSavingSplitPago(true);
    try {
      const ef = tempMontoEfectivo === '' || tempMontoEfectivo === null ? 0 : Number(tempMontoEfectivo);
      const tr = tempMontoTransferencia === '' || tempMontoTransferencia === null ? 0 : Number(tempMontoTransferencia);
      const res = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          metodoPago: 'AMBOS',
          montoEfectivo: ef,
          montoTransferencia: tr
        })
      });
      if (res.ok) {
        const savedData = await res.json().catch(() => ({}));
        setSelectedTurno(prev => prev ? {
          ...prev,
          metodoPago: 'AMBOS',
          montoEfectivo: ef,
          montoTransferencia: tr,
          ...(savedData?.cliente ? { cliente: savedData.cliente } : {})
        } : null);
        setTempMetodoPago('AMBOS');
        setTempMontoEfectivo(ef);
        setTempMontoTransferencia(tr);
        const syncedDates = Array.isArray(savedData?.syncedNextTurnosDates) && savedData.syncedNextTurnosDates.length > 0
          ? ` (${savedData.syncedNextTurnosDates.join(', ')})`
          : '';
        const syncSuffix = savedData?.syncedNextTurnosCount > 0
          ? ` — También actualizado en ${savedData.syncedNextTurnosCount > 1 ? 'los siguientes turnos' : 'el siguiente turno'}${syncedDates}`
          : '';
        if (!isSilent) showToast(`Desglose Efectivo / Transferencia guardado.${syncSuffix}`);
        fetchAppointments(true);
        return true;
      } else if (res.status === 401) {
        pendingSaveActionRef.current = async () => { await handleSaveSplitPago(false); };
        setShowReauthModal(true);
        showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar.', 'info');
        return false;
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Error al guardar el desglose de pago.', 'error');
        return false;
      }
    } catch (e) {
      console.error('Error saving split pago:', e);
      showToast('Error de red al guardar desglose de pago.', 'error');
      return false;
    } finally {
      setSavingSplitPago(false);
    }
  };

  const handleSaveDineroAFavor = async (silent = false) => {
    if (!selectedTurno) return false;
    const isSilent = silent === true;
    setSavingDineroAFavor(true);
    try {
      const valToSave = Number(tempDineroAFavor === '' || tempDineroAFavor === null ? 0 : tempDineroAFavor);
      const res = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ dineroAFavor: valToSave })
      });
      if (res.ok) {
        setSelectedTurno(prev => prev ? {
          ...prev,
          dineroAFavor: valToSave,
          cliente: prev.cliente ? { ...prev.cliente, saldoAFavor: valToSave } : prev.cliente
        } : null);
        setTempDineroAFavor(valToSave > 0 ? valToSave : '');
        setInitialDineroAFavor(valToSave > 0 ? valToSave : '');
        if (!isSilent) showToast('Monto a favor guardado.');
        fetchAppointments(true);
        return true;
      } else if (res.status === 401) {
        pendingSaveActionRef.current = async () => { await handleSaveDineroAFavor(false); };
        setShowReauthModal(true);
        showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar.', 'info');
        return false;
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Error al guardar monto a favor.', 'error');
        return false;
      }
    } catch (e) {
      console.error('Error saving dineroAFavor:', e);
      showToast('Error de red al guardar monto a favor.', 'error');
      return false;
    } finally {
      setSavingDineroAFavor(false);
    }
  };

  const handleSaveComisionTurno = async (silent = false) => {
    if (!selectedTurno) return false;
    const isSilent = silent === true;
    setSavingComision(true);
    try {
      const res = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          comisionUsuarioId: tempComisionUsuarioId || null,
          comisionPorcentaje: Number(tempComisionPorcentaje || 0),
          comisionGestion: tempComisionUsuarioId ? (tempComisionGestion || null) : null
        })
      });
      if (res.ok) {
        const updated = await res.json().catch(() => null);
        if (!isSilent) showToast('Comisión del turno guardada correctamente.');
        if (updated) {
          setSelectedTurno(prev => prev ? {
            ...prev,
            comisionUsuarioId: updated.comisionUsuarioId,
            comisionPorcentaje: updated.comisionPorcentaje,
            comisionMonto: updated.comisionMonto,
            comisionGestion: updated.comisionGestion,
            comisionUsuario: updated.comisionUsuario
          } : null);
        } else {
          setSelectedTurno(prev => prev ? {
            ...prev,
            comisionUsuarioId: tempComisionUsuarioId || null,
            comisionPorcentaje: Number(tempComisionPorcentaje || 0),
            comisionGestion: tempComisionUsuarioId ? (tempComisionGestion || null) : null,
            comisionUsuario: usuariosList.find(u => String(u.id) === String(tempComisionUsuarioId)) || null
          } : null);
        }
        fetchAppointments(true);
        return true;
      } else if (res.status === 401) {
        pendingSaveActionRef.current = async () => { await handleSaveComisionTurno(false); };
        setShowReauthModal(true);
        showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar.', 'info');
        return false;
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Error al guardar la comisión.', 'error');
        return false;
      }
    } catch (e) {
      console.error('Error saving comision turno:', e);
      showToast('Error de conexión al guardar comisión.', 'error');
      return false;
    } finally {
      setSavingComision(false);
    }
  };
  // Generate hourly labels for time column dynamically
  let minAppStartHour = parseInt((config.work_start || '10:00').split(':')[0]) || 10;
  let maxAppEndHour = parseInt((config.work_end || '20:00').split(':')[0]) || 20;

  if (appointments && appointments.length > 0) {
    appointments.forEach(app => {
      if (app.horaInicio) {
        const [h] = app.horaInicio.trim().split(':').map(Number);
        if (!isNaN(h) && h < minAppStartHour) minAppStartHour = h;
      }
      if (app.horaFin) {
        const [h, m] = app.horaFin.trim().split(':').map(Number);
        const endH = m > 0 ? h + 1 : h;
        if (!isNaN(endH) && endH > maxAppEndHour) maxAppEndHour = endH;
      }
    });
  }

  if (bloqueos && bloqueos.length > 0) {
    bloqueos.forEach(b => {
      if (b.esDiaCompleto) return;
      if (b.horaInicio) {
        const [h] = b.horaInicio.trim().split(':').map(Number);
        if (!isNaN(h) && h < minAppStartHour) minAppStartHour = h;
      }
      if (b.horaFin) {
        const [h, m] = b.horaFin.trim().split(':').map(Number);
        const endH = m > 0 ? h + 1 : h;
        if (!isNaN(endH) && endH > maxAppEndHour) maxAppEndHour = endH;
      }
    });
  }

  const startHour = minAppStartHour;
  const endHour = maxAppEndHour;
  const WORK_START = startHour * 60;
  const totalHalfHours = (endHour - startHour) * 2;
  const dayColumnHeight = (endHour - startHour) * 100;

  const timeLabels = [];
  for (let i = startHour; i <= endHour; i++) {
    timeLabels.push(`${i.toString().padStart(2, '0')}:00`);
  }

  // 1. Initialize dates and configurations on mount
  useEffect(() => {
    let initialDate = new Date();
    let initialView = 'week';

    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const dateParam = searchParams.get('date');
      const viewParam = searchParams.get('view');
      const fromClientParam = searchParams.get('fromClient');
      const fromStatsParam = searchParams.get('fromStats') === 'true';
      const turnoIdParam = searchParams.get('turnoId');
      
      if (fromClientParam) {
        setFromClientId(fromClientParam);
      }
      if (fromStatsParam) {
        setFromStats(true);
      }
      
      const isNewTurnoReq = searchParams.get('newTurno') === 'true';
      const reprogramarTurnoId = searchParams.get('reprogramarTurnoId');
      const fromAgendaReturnParam = searchParams.get('fromAgendaReturn') === 'true';
      const hasExplicitTurnoContext = Boolean(turnoIdParam || reprogramarTurnoId || isNewTurnoReq || fromClientParam || fromStatsParam || fromAgendaReturnParam);
      
      const today = new Date();
      const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

      let isStalePastDate = false;
      if (dateParam) {
        const parsedDate = parseYYYYMMDD(dateParam);
        if (!isNaN(parsedDate.getTime())) {
          const parsedStart = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate());
          // If the date in query params is strictly in the past and there is no active turno/client context:
          // It is a stale shortcut / old saved link (e.g. from months ago like 23 de julio).
          // Discard it so opening the agenda always lands on TODAY!
          if (parsedStart < startOfToday && !hasExplicitTurnoContext) {
            isStalePastDate = true;
            initialDate = today;
          } else {
            initialDate = parsedDate;
          }
        }
      }
      const timeParam = searchParams.get('time');
      const horaFinParam = searchParams.get('horaFin');
      const duracionParam = parseInt(searchParams.get('duracion') || '30', 10);
      const zonesParam = searchParams.get('zones');
      const hasOtrosParam = searchParams.get('hasOtros') === 'true';
      const otrosTextoParam = searchParams.get('otrosTexto') || '';
      const otrosPrecioParam = searchParams.get('otrosPrecio') || 0;
      const clienteIdParam = searchParams.get('clienteId');
      const nombreParam = searchParams.get('nombre') || '';
      const whatsappParam = searchParams.get('whatsapp') || '';
      const emailParam = searchParams.get('email') || '';
      const dniParam = searchParams.get('dni') || '';
      const descuentoTipoParam = searchParams.get('descuentoTipo');
      const descuentoValorParam = searchParams.get('descuentoValor');
      const prevTurnoIdParam = searchParams.get('prevTurnoId');
      const señaParam = searchParams.get('seña') ?? searchParams.get('valorSeña');
      const operadorIdParam = searchParams.get('operadorId');
      const boxIdParam = searchParams.get('boxId');
      const solicitudIdParam = searchParams.get('solicitudId');
      const valorTotalParam = searchParams.get('valorTotal');
      const cuponCodigoParam = searchParams.get('cuponCodigo') || searchParams.get('cupon');
      const manualTotalParam = searchParams.get('manualTotalOverride') || (solicitudIdParam && valorTotalParam ? valorTotalParam : null);
      const manualSeñaParam = searchParams.get('manualSeñaOverride') || (solicitudIdParam && señaParam ? señaParam : null);
      const observacionesParam = searchParams.get('observaciones');
      const initialSeña = (señaParam !== null && señaParam !== undefined && señaParam !== '')
        ? Number(señaParam)
        : undefined;

      if (isNewTurnoReq) {
        let calcHoraFin = horaFinParam;
        if (!calcHoraFin && timeParam) {
          const [h, m] = timeParam.split(':').map(Number);
          const dur = isNaN(duracionParam) ? 30 : duracionParam;
          const totalMin = (h || 0) * 60 + (m || 0) + dur;
          const endH = Math.floor(totalMin / 60);
          const endM = totalMin % 60;
          calcHoraFin = `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;
        }
        if (!calcHoraFin) calcHoraFin = '10:30';

        const effectiveDateStr = dateParam || new Date().toISOString().split('T')[0];

        let nombreVal = '';
        let apellidoVal = '';
        if (nombreParam) {
          const lastSpaceIdx = nombreParam.lastIndexOf(' ');
          nombreVal = lastSpaceIdx !== -1 ? nombreParam.substring(0, lastSpaceIdx) : nombreParam;
          apellidoVal = lastSpaceIdx !== -1 ? nombreParam.substring(lastSpaceIdx + 1) : '';
        }

        const { countryCode, number, customCode } = parsePhoneCountryAndNumber(whatsappParam);

        setNewTurno(prev => ({
          ...prev,
          fechaStr: effectiveDateStr,
          horaInicio: timeParam || prev.horaInicio,
          horaFin: calcHoraFin,
          autoHoraFin: calcHoraFin,
          manualHoraFinOverride: Boolean(horaFinParam || (timeParam && searchParams.has('duracion'))),
          selectedZoneIds: zonesParam ? zonesParam.split(',').filter(Boolean) : [],
          hasOtros: hasOtrosParam,
          otrosTexto: otrosTextoParam,
          otrosPrecio: otrosPrecioParam,
          clienteId: clienteIdParam ? String(clienteIdParam) : null,
          nombreCompleto: nombreParam || prev.nombreCompleto,
          nombre: nombreVal || prev.nombre,
          apellido: apellidoVal || prev.apellido,
          whatsapp: number || whatsappParam || prev.whatsapp,
          whatsappCountry: countryCode || prev.whatsappCountry,
          whatsappCustomCode: customCode || prev.whatsappCustomCode,
          email: emailParam || prev.email,
          dni: dniParam || prev.dni,
          observaciones: observacionesParam || prev.observaciones,
          estado: 'SEÑADO',
          descuentoTipo: descuentoTipoParam || prev.descuentoTipo || 'NINGUNO',
          descuentoValor: descuentoValorParam !== null && descuentoValorParam !== undefined && descuentoValorParam !== '' ? descuentoValorParam : prev.descuentoValor,
          valorSeña: initialSeña !== undefined ? initialSeña : prev.valorSeña,
          manualSeñaOverride: manualSeñaParam !== null && manualSeñaParam !== undefined ? Number(manualSeñaParam) : (initialSeña !== undefined ? initialSeña : prev.manualSeñaOverride),
          manualTotalOverride: manualTotalParam !== null && manualTotalParam !== undefined ? Number(manualTotalParam) : undefined,
          prevTurnoId: prevTurnoIdParam || null,
          operadorId: operadorIdParam || prev.operadorId,
          boxId: boxIdParam || prev.boxId,
          solicitudId: solicitudIdParam || null,
          comisionUsuarioId: '',
          comisionPorcentaje: 0,
          comisionGestion: '',
          ...(valorTotalParam ? { valorTotal: Number(valorTotalParam) } : {}),
          metodoPago: searchParams.get('metodoPago') || prev.metodoPago || 'TRANSFERENCIA'
        }));
        setIsNewOpen(true);

        if (cuponCodigoParam) {
          const cleanCuponCode = String(cuponCodigoParam).trim().toUpperCase();
          setCuponCodeInput(cleanCuponCode);
          fetch('/api/admin/cupones', { cache: 'no-store' })
            .then(res => (res.ok ? res.json() : null))
            .then(data => {
              const list = Array.isArray(data?.cupones) ? data.cupones : (Array.isArray(data) ? data : []);
              const matched = list.find(c => String(c.codigo || '').trim().toUpperCase() === cleanCuponCode);
              if (matched) {
                const mappedType = matched.descuentoTipo === 'PORCENTAJE' ? 'PORCENTAJE' : 'PESOS';
                setNewTurno(curr => ({
                  ...curr,
                  descuentoTipo: mappedType,
                  descuentoValor: matched.descuentoValor,
                  manualTotalOverride: manualTotalParam !== null && manualTotalParam !== undefined ? Number(manualTotalParam) : curr.manualTotalOverride,
                  manualSeñaOverride: manualSeñaParam !== null && manualSeñaParam !== undefined ? Number(manualSeñaParam) : curr.manualSeñaOverride
                }));
              }
            })
            .catch(() => {});
        }
      }

      if (reprogramarTurnoId) {
        const newDate = searchParams.get('newDate');
        const newTime = searchParams.get('newTime');
        const newHoraFin = searchParams.get('newHoraFin');
        const fechaOriginalParam = searchParams.get('fechaOriginal');
        const horaOriginalParam = searchParams.get('horaOriginal');

        if (newDate) {
          const parsedDate = parseYYYYMMDD(newDate);
          if (!isNaN(parsedDate.getTime())) {
            initialDate = parsedDate;
          }
        }

        fetch(`/api/admin/turnos/${reprogramarTurnoId}`)
          .then(res => res.json())
          .then(turno => {
            if (turno && !turno.error) {
              setSelectedTurno(turno);
              const hasDiscount = (turno.bonificacion || 0) > 0;
              const { preselectedZoneIds, hasOtros, otrosTexto, otrosPrecio } = extractZoneSelection(turno.zonas, zones);
              const dynPrices = getUpdatedTurnoPrices(turno);
              const initialObs = (turno.cliente?.observaciones || '').trim();
              const initialNotas = (turno.notasGonzalo !== null && turno.notasGonzalo !== undefined ? turno.notasGonzalo : (turno.cliente?.notasGonzalo || '')).trim();
              const initialTurnoObs = (turno.observaciones || '').trim();
              const initialFreq = turno.cliente?.frecuencia || 4;

              const zonesFromUrl = zonesParam ? zonesParam.split(',').filter(Boolean) : null;
              const finalZoneIds = (zonesFromUrl && zonesFromUrl.length > 0) ? zonesFromUrl : preselectedZoneIds;
              const finalHasOtros = searchParams.has('hasOtros') ? hasOtrosParam : Boolean(hasOtros);
              const finalOtrosTexto = searchParams.has('otrosTexto') ? otrosTextoParam : otrosTexto;
              const finalOtrosPrecio = searchParams.has('otrosPrecio') ? otrosPrecioParam : otrosPrecio;

              setEditTurno({
                isInitialEdit: true,
                isReprogramacion: true,
                fechaOriginal: fechaOriginalParam || (typeof turno.fecha === 'string' ? turno.fecha.split('T')[0] : toYYYYMMDD(turno.fecha)),
                horaOriginal: horaOriginalParam || turno.horaInicio,
                initialValorTotal: Number(dynPrices.valorTotal || turno.valorTotal || 0),
                initialValorSeña: Number(turno.valorSeña || 0),
                initialZoneIds: [...finalZoneIds],
                initialHasOtros: Boolean(finalHasOtros),
                initialOtrosTexto: (finalOtrosTexto || '').trim(),
                initialOtrosPrecio: String(finalOtrosPrecio || ''),
                initialObservaciones: initialObs,
                initialNotasGonzalo: initialNotas,
                initialTurnoObservaciones: initialTurnoObs,
                initialFrecuencia: initialFreq,
                fechaStr: newDate || (typeof turno.fecha === 'string' ? turno.fecha.split('T')[0] : toYYYYMMDD(turno.fecha)),
                horaInicio: newTime || turno.horaInicio,
                horaFin: newHoraFin || turno.horaFin,
                estado: 'REPROGRAMADO',
                metodoPago: turno.metodoPago || 'TRANSFERENCIA',
                valorTotal: dynPrices.valorTotal,
                valorSeña: turno.valorSeña,
                manualTotalOverride: undefined,
                manualSeñaOverride: turno.valorSeña !== undefined ? Number(turno.valorSeña) : undefined,
                descuentoTipo: turno.descuentoTipo || (hasDiscount ? 'PESOS' : 'NINGUNO'),
                descuentoValor: turno.descuentoValor !== undefined && turno.descuentoValor !== null && turno.descuentoValor !== '' ? turno.descuentoValor : (hasDiscount ? dynPrices.bonificacion : ''),
                bonificacion: dynPrices.bonificacion,
                autoTotal: dynPrices.valorTotal,
                autoTotalZonas: dynPrices.valorOriginal,
                autoSeña: turno.valorSeña,
                selectedZoneIds: finalZoneIds,
                observaciones: initialObs,
                notasGonzalo: initialNotas,
                turnoObservaciones: initialTurnoObs,
                frecuencia: initialFreq,
                hasOtros: Boolean(finalHasOtros),
                otrosTexto: finalOtrosTexto || '',
                otrosPrecio: finalOtrosPrecio || '',
                comisionUsuarioId: turno.comisionUsuarioId || '',
                comisionPorcentaje: turno.comisionPorcentaje !== undefined && turno.comisionPorcentaje !== null ? turno.comisionPorcentaje : 0,
                comisionGestion: turno.comisionGestion || ''
              });
              setIsEditing(true);
              setIsDetailsOpen(true);
              if (newDate) {
                const pDate = parseYYYYMMDD(newDate);
                setSelectedDate(pDate);
                setCurrentWeekStart(getStartOfWeek(pDate));
              }
            } else {
              console.error('Error fetching turno to reprogram:', turno);
              showToast(turno?.error || 'Error al cargar el turno para reprogramar.', 'error');
            }
          })
          .catch(err => {
            console.error('Error fetching turno to reprogram:', err);
            showToast('Error al cargar el turno para reprogramar.', 'error');
          });
      }

      if (turnoIdParam && !reprogramarTurnoId && !isNewTurnoReq) {
        fetch(`/api/admin/turnos/${turnoIdParam}`)
          .then(res => res.json())
          .then(turno => {
            if (turno && !turno.error) {
              setSelectedTurno(turno);
              setIsDetailsOpen(true);
              if (turno.fecha) {
                const pDate = parseYYYYMMDD(turno.fecha);
                setSelectedDate(pDate);
                setCurrentWeekStart(getStartOfWeek(pDate));
              }
              try {
                window.history.replaceState({}, '', window.location.pathname);
              } catch (e) {}
            } else {
              console.error('Error fetching turno from URL param:', turno);
            }
          })
          .catch(err => console.error('Error loading turno:', err));
      }

      if (isStalePastDate) {
        initialView = window.innerWidth < 768 ? 'day' : 'week';
      } else if (viewParam && ['week', 'day', 'month'].includes(viewParam)) {
        initialView = viewParam;
      } else if (window.innerWidth < 768) {
        initialView = 'day';
      }

      // Limpiar query params de la URL una vez consumidos (si no hay turno pendiente de carga)
      if (!turnoIdParam && (dateParam || viewParam || fromClientParam)) {
        try {
          window.history.replaceState({}, '', window.location.pathname);
        } catch (e) {}
      }
    }

    const monday = getStartOfWeek(initialDate);
    setCurrentWeekStart(monday);
    setSelectedDate(initialDate);
    setViewMode(initialView);

    fetch('/api/admin/configuracion')
      .then(res => res.json())
      .then(data => {
        if (data && !data.error) {
          setConfig({
            work_start: data.work_start || '12:30',
            work_end: data.work_end || '22:00',
            work_days: data.work_days || '1,2,3,4,5,6',
            alta_turno_work_start: data.alta_turno_work_start || '15:00',
            alta_turno_work_end: data.alta_turno_work_end || '22:00'
          });
          setZonasOtrosList(parseZonasOtrosLista(data.zonas_otros_lista));
        }
      })
      .catch(err => console.error('Error fetching config:', err));
  }, []);

  // Sync week start when selectedDate changes
  useEffect(() => {
    if (!selectedDate) return;
    const monday = getStartOfWeek(selectedDate);
    if (!currentWeekStart || currentWeekStart.toDateString() !== monday.toDateString()) {
      setCurrentWeekStart(monday);
    }
  }, [selectedDate]);

  // Auto-scroll to today's column in weekly view on mobile
  useEffect(() => {
    if (viewMode === 'week' && calendarRef.current && weekDates.length > 0) {
      const today = new Date();
      const todayIdx = weekDates.findIndex(date => date.toDateString() === today.toDateString());
      if (todayIdx !== -1) {
        const scrollAmount = 80 + todayIdx * 120 - 60;
        setTimeout(() => {
          if (calendarRef.current) {
            calendarRef.current.scrollLeft = Math.max(0, scrollAmount);
          }
        }, 100);
      }
    }
  }, [viewMode, weekDates]);

  // Real-time timeline position calculation
  useEffect(() => {
    const updatePosition = () => {
      const today = new Date();
      const currentMinutes = today.getHours() * 60 + today.getMinutes();
      const gridStartMins = startHour * 60;
      const gridEndMins = endHour * 60;

      if (currentMinutes >= gridStartMins && currentMinutes <= gridEndMins) {
        const top = (currentMinutes - gridStartMins) * (100 / 60);
        setNowPosition(top);
      } else {
        setNowPosition(null);
      }
    };

    updatePosition();
    const interval = setInterval(updatePosition, 60000);
    return () => clearInterval(interval);
  }, [startHour, endHour]);

  const isToday = (date) => {
    if (!date) return false;
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  };

  // Fetch all clients when modal is opened for autocomplete
  useEffect(() => {
    if (isNewOpen) {
      fetch('/api/admin/clientes')
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setAllClients(data);
          }
        })
        .catch(err => console.error('Error fetching clients for autocomplete:', err));
    }
  }, [isNewOpen]);

  // 2. Generate the dates of the week based on configured work_days when currentWeekStart changes
  useEffect(() => {
    if (!currentWeekStart) return;
    const allowedDays = (config.work_days || '1,2,3,4,5,6')
      .split(',')
      .map(s => parseInt(s.trim(), 10))
      .filter(n => !isNaN(n) && n >= 1 && n <= 7);

    const effectiveDays = allowedDays.length > 0 ? allowedDays : [1, 2, 3, 4, 5, 6];
    effectiveDays.sort((a, b) => a - b);

    const dates = [];
    for (const dayNum of effectiveDays) {
      const offset = dayNum - 1; // 0 for Lun, 1 for Mar, ..., 6 for Dom
      const d = new Date(currentWeekStart);
      d.setDate(currentWeekStart.getDate() + offset);
      dates.push(d);
    }
    setWeekDates(dates);
  }, [currentWeekStart, config.work_days]);

  // 3. Fetch appointments robustly (calculates date boundaries directly to avoid initial render race conditions)
  const fetchAppointments = useCallback((silent = false) => {
    const baseDate = selectedDate || new Date();
    if (!silent) setLoading(true);
    let startStr, endStr;
    
    if (viewMode === 'month') {
      const monthDates = getMonthGridDates(baseDate);
      if (monthDates.length > 0) {
        startStr = toYYYYMMDD(monthDates[0]);
        endStr = toYYYYMMDD(monthDates[monthDates.length - 1]);
      } else {
        const year = baseDate.getFullYear();
        const month = baseDate.getMonth();
        startStr = toYYYYMMDD(new Date(year, month, 1));
        endStr = toYYYYMMDD(new Date(year, month + 1, 0));
      }
    } else if (viewMode === 'day') {
      startStr = toYYYYMMDD(baseDate);
      endStr = toYYYYMMDD(baseDate);
    } else {
      // 'week' view
      const monday = currentWeekStart || getStartOfWeek(baseDate);
      const saturday = new Date(monday);
      saturday.setDate(monday.getDate() + 5);
      startStr = toYYYYMMDD(monday);
      endStr = toYYYYMMDD(saturday);
    }

    if (!startStr || !endStr) {
      if (!silent) setLoading(false);
      return Promise.resolve();
    }

    const promises = [
      fetch(`/api/admin/turnos?start=${startStr}&end=${endStr}`).then(res => res.json()),
      fetch(`/api/admin/bloqueos?start=${startStr}&end=${endStr}`).then(res => res.json())
    ];

    if (viewMode === 'day' && currentUserRole !== 'OPERADOR') {
      promises.push(
        fetch(`/api/admin/turnos/senas-dia?fecha=${startStr}`).then(res => res.json())
      );
    }

    return Promise.all(promises)
      .then(([turnosData, bloqueosData, senasData]) => {
        if (Array.isArray(turnosData)) {
          const finalTurnos = currentUserRole === 'OPERADOR' && currentUserId
            ? turnosData.filter(t => t.operadorId === currentUserId)
            : turnosData;
          setAppointments(finalTurnos);
        }
        if (Array.isArray(bloqueosData)) {
          setBloqueos(currentUserRole === 'OPERADOR' ? [] : bloqueosData);
        }
        if (senasData && !senasData.error) {
          setDaySenas(senasData);
        } else {
          setDaySenas({ totalSenas: 0, count: 0, turnos: [] });
        }
      })
      .catch(err => console.error('Error fetching appointments or bloqueos:', err))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, [viewMode, selectedDate, currentWeekStart, currentUserRole, currentUserId]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  // Recarga manual rápida solicitada por Gonzalo/Luciano (siempre vuelve arriba del todo - D-192)
  const handleManualRefresh = async () => {
    if (isRefreshing) return;
    resetAgendaScroll();
    setIsRefreshing(true);
    try {
      await fetchAppointments(true);
      resetAgendaScroll();
      setTimeout(resetAgendaScroll, 80);
      showToast('🔄 Agenda actualizada con los últimos cambios');
    } catch (err) {
      console.error('Error refreshing agenda:', err);
      showToast('Error al actualizar agenda', 'error');
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  // Mantener refs sincronizados para live-sync seguro entre múltiples dispositivos (Box + Recepción - D-202)
  useEffect(() => {
    selectedTurnoRef.current = selectedTurno;
  }, [selectedTurno]);

  useEffect(() => {
    isAnySaveInFlightRef.current = Boolean(
      savingNotasOperador ||
      savingObsGenerales ||
      savingTurnoObs ||
      savingFechaSesiones ||
      savingFrecuencia ||
      savingBox ||
      savingOperador ||
      savingMetodoPago ||
      savingSplitPago ||
      savingDineroAFavor ||
      savingComision ||
      isSavingBeforeExit
    );
  }, [
    savingNotasOperador,
    savingObsGenerales,
    savingTurnoObs,
    savingFechaSesiones,
    savingFrecuencia,
    savingBox,
    savingOperador,
    savingMetodoPago,
    savingSplitPago,
    savingDineroAFavor,
    savingComision,
    isSavingBeforeExit
  ]);

  // Sincroniza en vivo el turno actualmente abierto desde PostgreSQL sin pisar campos que el usuario esté editando (D-202)
  const syncOpenTurnoFromServer = useCallback(async () => {
    const prevSnap = selectedTurnoRef.current;
    if (!prevSnap?.id || isAnySaveInFlightRef.current) return;
    try {
      const res = await fetch(`/api/admin/turnos/${prevSnap.id}?_t=${Date.now()}`, {
        credentials: 'include',
        cache: 'no-store'
      });
      if (!res.ok) return;
      const fresh = await res.json().catch(() => null);
      if (!fresh || fresh.error) return;
      // Si cambió el turno abierto o empezó un guardado mientras viajaba el GET, abortar para no pisar nada
      if (
        !selectedTurnoRef.current ||
        selectedTurnoRef.current.id !== fresh.id ||
        initializedTurnoIdRef.current !== fresh.id ||
        isAnySaveInFlightRef.current
      ) {
        return;
      }

      const oldSnap = selectedTurnoRef.current;
      const oldNotas = getBaselineNotasGonzalo(oldSnap);
      const freshNotas = getBaselineNotasGonzalo(fresh);
      const oldClientObs = oldSnap.cliente?.observaciones || '';
      const freshClientObs = fresh.cliente?.observaciones || '';
      const oldTurnoObs = oldSnap.observaciones || '';
      const freshTurnoObs = fresh.observaciones || '';
      const oldFreq = Number(oldSnap.cliente?.frecuencia || 4);
      const freshFreq = Number(fresh.cliente?.frecuencia || 4);
      const oldBox = oldSnap.boxId || oldSnap.box?.id || '';
      const freshBox = fresh.boxId || fresh.box?.id || '';
      const oldOp = oldSnap.operadorId || '';
      const freshOp = fresh.operadorId || '';
      const oldMetodo = oldSnap.metodoPago || 'TRANSFERENCIA';
      const freshMetodo = fresh.metodoPago || 'TRANSFERENCIA';
      const oldEf = oldSnap.montoEfectivo ?? '';
      const freshEf = fresh.montoEfectivo ?? '';
      const oldTr = oldSnap.montoTransferencia ?? '';
      const freshTr = fresh.montoTransferencia ?? '';
      const oldComUser = oldSnap.comisionUsuarioId || '';
      const freshComUser = fresh.comisionUsuarioId || '';
      const oldComPct = Number(oldSnap.comisionPorcentaje ?? oldSnap.comisionUsuario?.comisionTurnoPct ?? 0);
      const freshComPct = Number(fresh.comisionPorcentaje ?? fresh.comisionUsuario?.comisionTurnoPct ?? 0);
      const oldComGest = oldSnap.comisionGestion || '';
      const freshComGest = fresh.comisionGestion || '';
      const oldDinero = getBaselineDineroAFavor(oldSnap);
      const freshDinero = getBaselineDineroAFavor(fresh);

      selectedTurnoRef.current = fresh;
      setSelectedTurno(curr => (curr && curr.id === fresh.id ? fresh : curr));
      setAppointments(prevList => prevList.map(t => (t.id === fresh.id ? { ...t, ...fresh } : t)));

      // Solo actualizar cada input temporal si el operador/recepción NO tiene cambios sin guardar en ESE campo
      setTempClientNotasGonzalo(curr => ((curr || '').trim() === (oldNotas || '').trim() ? freshNotas : curr));
      setTempClientObservaciones(curr => ((curr || '') === oldClientObs ? freshClientObs : curr));
      setTempTurnoObservaciones(curr => ((curr || '') === oldTurnoObs ? freshTurnoObs : curr));
      setTempClientFrecuencia(curr => (Number(curr || 4) === oldFreq ? freshFreq : curr));
      setTempBoxId(curr => ((curr || '') === oldBox ? freshBox : curr));
      setTempOperadorId(curr => ((curr || '') === oldOp ? freshOp : curr));
      setTempMetodoPago(curr => ((curr || 'TRANSFERENCIA') === oldMetodo ? freshMetodo : curr));
      setTempMontoEfectivo(curr => (String(curr ?? '') === String(oldEf ?? '') ? freshEf : curr));
      setTempMontoTransferencia(curr => (String(curr ?? '') === String(oldTr ?? '') ? freshTr : curr));
      setTempComisionUsuarioId(curr => ((curr || '') === oldComUser ? freshComUser : curr));
      setTempComisionPorcentaje(curr => (Number(curr || 0) === oldComPct ? freshComPct : curr));
      setTempComisionGestion(curr => ((curr || '') === oldComGest ? freshComGest : curr));
      setTempDineroAFavor(curr => {
        if (String(curr ?? '') === String(oldDinero ?? '')) {
          setInitialDineroAFavor(freshDinero);
          return freshDinero;
        }
        return curr;
      });
    } catch (_) {}
  }, [zones]);

  // Sincronización automática multi-dispositivo (Box <-> Recepción - D-202):
  // - Con ficha abierta (sin modo edición): refresca cada 6s y al volver a enfocar la pantalla, actualizando solo campos limpios.
  // - Con calendario abierto (sin modales): refresca cada 12s y al volver a enfocar la pantalla.
  useEffect(() => {
    const canSyncCalendar =
      !isDetailsOpen &&
      !isEditing &&
      !isNewOpen &&
      !isBlockModalOpen &&
      !cancelModalTurno &&
      !resendEmailModalTurno &&
      !resendWppModalTurno;

    const canSyncOpenDetails =
      isDetailsOpen &&
      !isEditing &&
      !unsavedConfirmModal &&
      !cancelModalTurno &&
      !resendEmailModalTurno &&
      !resendWppModalTurno;

    const runSync = () => {
      if (typeof document === 'undefined' || document.visibilityState !== 'visible') return;
      if (canSyncOpenDetails) {
        syncOpenTurnoFromServer();
      } else if (canSyncCalendar) {
        fetchAppointments(true);
      }
    };

    const intervalMs = canSyncOpenDetails ? 6000 : 12000;
    const syncInterval = setInterval(runSync, intervalMs);

    const handleFocusOrVisible = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        runSync();
      }
    };
    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    return () => {
      clearInterval(syncInterval);
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
    };
  }, [isDetailsOpen, isEditing, isNewOpen, isBlockModalOpen, cancelModalTurno, resendEmailModalTurno, resendWppModalTurno, unsavedConfirmModal, fetchAppointments, syncOpenTurnoFromServer]);

  // Congelamiento seguro del scroll en iPhone/WebKit al abrir cualquier modal
  // Previene el congelamiento de touch events y evita el ciclo destructivo de position:fixed entre sub-modales
  const isScrollLockedRef = useRef(false);

  useEffect(() => {
    const isAnyModalOpen = Boolean(
      isDetailsOpen ||
      isEditing ||
      isNewOpen ||
      isBlockModalOpen ||
      cancelModalTurno ||
      resendEmailModalTurno ||
      resendWppModalTurno ||
      unsavedConfirmModal
    );
    if (typeof window === 'undefined') return;

    if (isAnyModalOpen) {
      if (!isScrollLockedRef.current) {
        safeLockBodyScroll();
        isScrollLockedRef.current = true;
      }
    } else {
      if (isScrollLockedRef.current) {
        safeUnlockBodyScroll();
        isScrollLockedRef.current = false;
      }
    }
  }, [isDetailsOpen, isEditing, isNewOpen, isBlockModalOpen, cancelModalTurno, resendEmailModalTurno, resendWppModalTurno, unsavedConfirmModal]);

  // Limpieza incondicional ante restauración por BFCache de Safari (pageshow) y al desmontar componente
  useEffect(() => {
    const handlePageShow = (e) => {
      safeUnlockBodyScroll();
      isScrollLockedRef.current = false;
      if (e?.persisted) {
        window.location.reload();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      safeUnlockBodyScroll();
      isScrollLockedRef.current = false;
    };
  }, []);

  // 4. Fetch zones and promotions for the appointment modals
  useEffect(() => {
    fetch('/api/zonas?admin=true', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setZones(data);
        }
      })
      .catch(err => console.error('Error fetching zones:', err));

    fetch('/api/admin/promociones')
      .then(res => res.json())
      .then(data => {
        if (data.promociones) {
          setActivePromos(data.promociones.filter(p => p.activo));
        }
      })
      .catch(err => console.error('Error fetching promociones:', err));
  }, []);

  const handleApplyCoupon = async (isEdit = false) => {
    const rawCode = isEdit ? editCuponCodeInput : cuponCodeInput;
    const code = (rawCode || '').trim();
    if (!code) {
      showToast('Ingresa un código de cupón.', 'error');
      return;
    }
    try {
      const res = await fetch('/api/cupones/validar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo: code })
      });
      const data = await res.json();
      if (res.ok && data.cupon) {
        const c = data.cupon;
        const discountType = c.descuentoTipo === 'PORCENTAJE' ? 'PORCENTAJE' : 'PESOS';
        if (isEdit) {
          setEditTurno(prev => ({
            ...prev,
            manualTotalOverride: undefined,
            descuentoTipo: discountType,
            descuentoValor: c.descuentoValor
          }));
        } else {
          setNewTurno(prev => ({
            ...prev,
            manualTotalOverride: undefined,
            descuentoTipo: discountType,
            descuentoValor: c.descuentoValor
          }));
        }
        showToast(`¡Cupón "${c.codigo}" aplicado con éxito!`);
      } else {
        showToast(data.error || 'Cupón inválido o vencido.', 'error');
      }
    } catch (err) {
      console.error('Error validating coupon:', err);
      showToast('Error de conexión al validar cupón.', 'error');
    }
  };

  // 5. Navigate weeks/days
  const handlePrev = () => {
    if (viewMode === 'day' && selectedDate) {
      const prev = new Date(selectedDate);
      prev.setDate(selectedDate.getDate() - 1);
      setSelectedDate(prev);
    } else if (viewMode === 'month' && selectedDate) {
      resetAgendaScroll();
      const prev = new Date(selectedDate);
      prev.setMonth(selectedDate.getMonth() - 1);
      setSelectedDate(prev);
    } else if (currentWeekStart) {
      resetAgendaScroll();
      const prev = new Date(currentWeekStart);
      prev.setDate(currentWeekStart.getDate() - 7);
      setCurrentWeekStart(prev);
      setSelectedDate(prev);
    }
  };

  const handleNext = () => {
    if (viewMode === 'day' && selectedDate) {
      const next = new Date(selectedDate);
      next.setDate(selectedDate.getDate() + 1);
      setSelectedDate(next);
    } else if (viewMode === 'month' && selectedDate) {
      resetAgendaScroll();
      const next = new Date(selectedDate);
      next.setMonth(selectedDate.getMonth() + 1);
      setSelectedDate(next);
    } else if (currentWeekStart) {
      resetAgendaScroll();
      const next = new Date(currentWeekStart);
      next.setDate(currentWeekStart.getDate() + 7);
      setCurrentWeekStart(next);
      setSelectedDate(next);
    }
  };

  const handleDateChange = (e) => {
    const val = e.target.value;
    if (!val) return;
    const newD = new Date(val + 'T00:00:00');
    setSelectedDate(newD);
  };

  const getSelectedDayName = () => {
    if (!selectedDate) return '';
    return selectedDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  // Helper: Get layout styling for appointment block
  const getBlockStyle = (horaInicio, horaFin, layout = { colIdx: 0, totalCols: 1 }) => {
    const startMin = timeToMinutes(horaInicio);
    const endMin = timeToMinutes(horaFin);

    const gridStartMin = startHour * 60;
    const gridEndMin = endHour * 60;
    
    // Clamp to visible grid range so out-of-bounds start/end doesn't shift or stretch into wrong hours
    const visibleStartMin = Math.max(gridStartMin, startMin);
    const visibleEndMin = Math.min(gridEndMin, endMin);
    const visibleDuration = Math.max(0, visibleEndMin - visibleStartMin);

    const top = (visibleStartMin - gridStartMin) * (100 / 60);
    const height = Math.max(20, visibleDuration * (100 / 60)); // minimum 20px

    const widthPercent = 100 / layout.totalCols;
    const leftPercent = layout.colIdx * widthPercent;

    return {
      top: `${top}px`,
      height: `${height}px`,
      width: `calc(${widthPercent}% - 6px)`,
      left: `calc(${leftPercent}% + 4px)`
    };
  };

  // Dedicated cancellation execution
  const executeCancelTurno = async (turnoId, preserveDeposit) => {
    try {
      setIsCanceling(true);
      const res = await fetch(`/api/admin/turnos/${turnoId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          estado: 'CANCELADO', 
          subEstado: null,
          preserveDeposit 
        })
      });
      if (res.ok) {
        setCancelModalTurno(null);
        setIsDetailsOpen(false);
        fetchAppointments();
        if (preserveDeposit) {
          showToast('Turno cancelado. Seña conservada a favor del cliente.');
        } else {
          showToast('Turno cancelado. Seña retenida según políticas.');
        }
      } else {
        const err = await res.json();
        showToast(err.error || 'Error al cancelar turno.', 'error');
      }
    } catch (e) {
      console.error('Error canceling turno:', e);
      showToast('Error de red al cancelar turno.', 'error');
    } finally {
      setIsCanceling(false);
    }
  };

  // Execute status update cleanly WITHOUT silently auto-saving unrelated textareas (D-199)
  const executeUpdateStatus = async (turnoId, newStatus, actionType = null) => {
    try {
      let preserveDeposit = false;
      let markClientFinalizado = false;
      let markClientVaAAvisar = false;

      if (actionType === 'FINALIZADO' || actionType === 'MANTENIMIENTO') {
        markClientFinalizado = true;
      }

      if (actionType === 'VA_A_AVISAR') {
        markClientVaAAvisar = true;
      }

      const updateBody = {
        estado: newStatus,
        subEstado: actionType ? actionType : (newStatus === 'REALIZADO' ? null : undefined),
        preserveDeposit,
        markClientFinalizado,
        markClientVaAAvisar
      };

      if (selectedTurno && (newStatus === 'REALIZADO' || actionType === 'FINALIZADO' || actionType === 'MANTENIMIENTO' || actionType === 'VA_A_AVISAR')) {
        const dynPrices = getUpdatedTurnoPrices(selectedTurno);
        if (dynPrices && dynPrices.hasPriceUpdate) {
          updateBody.valorTotal = dynPrices.valorTotal;
          updateBody.bonificacion = dynPrices.bonificacion;
        }
        // Auto-asignar remanente de seña excedente como dinero a favor para el siguiente turno (Regla Agustín Di Nubila)
        const vTot = Number(dynPrices?.valorTotal ?? selectedTurno.valorTotal ?? 0);
        const vSen = Number(selectedTurno.valorSeña || 0);
        if (vSen > vTot) {
          const excedente = vSen - vTot;
          const currDinero = Number(selectedTurno.dineroAFavor || 0);
          updateBody.dineroAFavor = currDinero > 0 ? currDinero : excedente;
        }
      }

      const res = await fetch(`/api/admin/turnos/${turnoId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(updateBody)
      });
      if (res.ok) {
        safeUnlockBodyScroll();
        setIsDetailsOpen(false);
        setIsEditing(false);
        initializedTurnoIdRef.current = null;
        setSelectedTurno(null);
        fetchAppointments();
        if (actionType === 'FINALIZADO') {
          showToast('Tratamiento del cliente marcado como Finalizado.');
        } else if (actionType === 'MANTENIMIENTO') {
          showToast('Cliente marcado en Mantenimiento.');
        } else if (actionType === 'VA_A_AVISAR') {
          showToast('Registrado: El cliente va a avisar para el próximo turno.');
        } else {
          showToast(`Turno actualizado a ${newStatus}.`);
        }
      } else if (res.status === 401) {
        console.warn('Session expired (401) during status update. Opening emergency re-auth modal.');
        pendingSaveActionRef.current = async () => {
          await executeUpdateStatus(turnoId, newStatus, actionType);
        };
        setShowReauthModal(true);
        showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar.', 'info');
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || 'Error al actualizar estado del turno.', 'error');
      }
    } catch (e) {
      console.error('Error updating status:', e);
      showToast('Error de conexión al actualizar estado.', 'error');
    }
  };

  // Handle Turno quick action: CANCEL, REALIZADO, APPROVE, MANTENIMIENTO, VA_A_AVISAR, NO_ASISTIO
  const handleUpdateStatus = async (turnoId, newStatus, actionType = null) => {
    if (newStatus === 'CANCELADO') {
      if (selectedTurno) {
        requestWithUnsavedGuard({
          actionVerb: 'cancelar el turno',
          onProceed: () => setCancelModalTurno(selectedTurno)
        });
      }
      return;
    }

    const labelAction = actionType === 'FINALIZADO'
      ? 'marcar como Finalizado'
      : actionType === 'MANTENIMIENTO'
        ? 'marcar en Mantenimiento'
        : actionType === 'VA_A_AVISAR'
          ? 'marcar como Va a Avisar'
          : `marcar como ${newStatus}`;

    requestWithUnsavedGuard({
      actionVerb: labelAction,
      onProceed: () => executeUpdateStatus(turnoId, newStatus, actionType)
    });
  };

  // Delete Turno
  const handleDeleteTurno = async (turnoId) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este turno permanentemente?')) return;
    try {
      const res = await fetch(`/api/admin/turnos/${turnoId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setIsDetailsOpen(false);
        fetchAppointments();
      }
    } catch (e) {
      console.error('Error deleting turno:', e);
    }
  };

  // Send digital receipt via Email
  const handleSendReceipt = async (turnoId) => {
    setSendingReceipt(prev => ({ ...prev, [turnoId]: true }));
    try {
      const res = await fetch(`/api/admin/turnos/${turnoId}/enviar-recibo`, {
        method: 'POST'
      });
      if (res.ok) {
        showToast('Comprobante enviado por correo correctamente.');
      } else {
        const err = await res.json();
        showToast(err.error || 'Error al enviar el comprobante.', 'error');
      }
    } catch (e) {
      console.error(e);
      showToast('Error de red al enviar el comprobante.', 'error');
    } finally {
      setSendingReceipt(prev => ({ ...prev, [turnoId]: false }));
    }
  };

  // Open modal to edit email and resend appointment notice
  const handleOpenResendEmail = (turno) => {
    setResendEmailModalTurno(turno);
    setResendEmailAddress(turno.cliente?.email || '');
    setResendEmailType('RECORDATORIO');
  };

  // Open modal to resend WhatsApp appointment notice
  const handleOpenResendWpp = (turno) => {
    setResendWppModalTurno(turno);
    setResendWppPhone(turno.cliente?.whatsapp || '');
    if (turno.estado === 'CANCELADO') {
      setResendWppType('CANCELADO');
    } else if (turno.estado === 'REPROGRAMADO') {
      setResendWppType('REPROGRAMADO');
    } else {
      setResendWppType('CONFIRMACION');
    }
    setWppConnectionStatus('INITIALIZING');
    fetch('/api/whatsapp/status', { credentials: 'include', cache: 'no-store' })
      .then(r => r.json())
      .then(d => setWppConnectionStatus(d.status || 'UNKNOWN'))
      .catch(() => setWppConnectionStatus('DISCONNECTED'));
  };

  // Auto-poll status every 3s while Reenviar WhatsApp modal is open and reconnecting
  useEffect(() => {
    if (!resendWppModalTurno) return;
    if (wppConnectionStatus === 'CONNECTED') return;
    const timer = setInterval(() => {
      fetch('/api/whatsapp/status', { credentials: 'include', cache: 'no-store' })
        .then(r => r.json())
        .then(d => {
          if (d?.status) setWppConnectionStatus(d.status);
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
  }, [resendWppModalTurno, wppConnectionStatus]);

  // Enviar Recibo Oficial directamente por WhatsApp (D-151)
  const handleSendReceiptWhatsApp = (turno) => {
    if (!turno || !turno.cliente?.whatsapp) {
      showToast('El cliente no tiene número de WhatsApp cargado', 'error');
      return;
    }
    const cleanPhone = turno.cliente.whatsapp.replace(/\D/g, '');
    const receiptUrl = `${window.location.origin}/admin/recibos/${turno.id}`;
    const nombre = turno.cliente.nombreCompleto || 'Estimado/a';
    const fechaStr = turno.fecha ? new Date(turno.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }) : '';
    const total = Number(turno.valorTotal || 0).toLocaleString('es-AR');
    const msg = `Hola *${nombre}*, te compartimos el comprobante oficial de tu sesión de depilación láser del día *${fechaStr}* por un total de *$${total}*.\n\nPuedes visualizar y descargar tu recibo digital oficial aquí:\n👉 ${receiptUrl}\n\n¡Muchas gracias por elegirnos!`;
    const wppUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(msg)}`;
    window.open(wppUrl, '_blank');
  };

  // Send selected WhatsApp notice
  const handleSendWppNotice = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!resendWppModalTurno) return;
    if (!resendWppPhone.trim()) {
      showToast('Por favor, ingresa un número de WhatsApp válido.', 'error');
      return;
    }

    setSendingWppNotice(true);
    try {
      const res = await fetch(`/api/admin/turnos/${resendWppModalTurno.id}/enviar-aviso`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          canal: 'WHATSAPP',
          whatsapp: resendWppPhone.trim(),
          tipo: resendWppType
        })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || `Mensaje de WhatsApp reenviado correctamente.`);
        if (selectedTurno && selectedTurno.id === resendWppModalTurno.id) {
          setSelectedTurno(prev => ({
            ...prev,
            cliente: {
              ...(prev.cliente || {}),
              whatsapp: data.updatedWhatsapp || resendWppPhone.trim()
            }
          }));
        }
        setResendWppModalTurno(null);
        fetchAppointments();
      } else {
        showToast(data.error || 'Error al enviar el WhatsApp.', 'error');
      }
    } catch (err) {
      console.error('Error sending WhatsApp notice:', err);
      showToast('Error de red al enviar el mensaje de WhatsApp.', 'error');
    } finally {
      setSendingWppNotice(false);
    }
  };

  // Send selected email notice (and update client email in DB if changed)
  const handleSendEmailNotice = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!resendEmailModalTurno) return;
    if (!resendEmailAddress.trim() || !resendEmailAddress.includes('@')) {
      showToast('Por favor, ingresa una casilla de correo válida.', 'error');
      return;
    }

    setSendingEmailNotice(true);
    try {
      const res = await fetch(`/api/admin/turnos/${resendEmailModalTurno.id}/enviar-aviso`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          canal: 'EMAIL',
          email: resendEmailAddress.trim(),
          tipo: resendEmailType
        })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || `Aviso enviado correctamente a ${resendEmailAddress}.`);
        if (selectedTurno && selectedTurno.id === resendEmailModalTurno.id) {
          setSelectedTurno(prev => ({
            ...prev,
            cliente: {
              ...(prev.cliente || {}),
              email: data.updatedEmail || resendEmailAddress.trim()
            }
          }));
        }
        setResendEmailModalTurno(null);
        fetchAppointments();
      } else {
        showToast(data.error || 'Error al enviar el aviso por correo.', 'error');
      }
    } catch (err) {
      console.error('Error sending email notice:', err);
      showToast('Error de red al enviar el aviso.', 'error');
    } finally {
      setSendingEmailNotice(false);
    }
  };

  const [pendingNextScheduleData, setPendingNextScheduleData] = useState(null);

  // Schedule next turno: redirect to Alta de Turno highlighting recommended week based on frequency (guarded against unsaved changes - D-199)
  const executeScheduleNextTurn = (turno, useSavedFreq = null, useSavedMetodoPago = null) => {
    if (!turno || !turno.cliente) return;

    const fechaStr = typeof turno.fecha === 'string' ? turno.fecha.split('T')[0] : toYYYYMMDD(turno.fecha);
    const freqWeeks = useSavedFreq || turno.cliente.frecuencia || 4;
    const { preselectedZoneIds, hasOtros, otrosTexto, otrosPrecio } = extractZoneSelection(turno.zonas, zones);

    let previousDuration = 30;
    if (turno.horaInicio && turno.horaFin) {
      const s = timeToMinutes(turno.horaInicio);
      const e = timeToMinutes(turno.horaFin);
      if (e > s) previousDuration = e - s;
    } else if (preselectedZoneIds.length > 0) {
      const selectedZ = zones.filter(z => preselectedZoneIds.some(id => String(id) === String(z.id)));
      const calcsZ = calculateTurnDetails(selectedZ, false);
      if (calcsZ.duracionMinutos > 0) previousDuration = calcsZ.duracionMinutos;
    }

    const prevDescuentoTipo = turno.descuentoTipo || ((turno.bonificacion || 0) > 0 ? 'PESOS' : 'NINGUNO');
    const prevDescuentoValor = turno.descuentoValor !== undefined && turno.descuentoValor !== null && turno.descuentoValor !== '' 
      ? String(turno.descuentoValor) 
      : ((turno.bonificacion || 0) > 0 ? String(turno.bonificacion) : '0');
    const prevSeña = turno.valorSeña !== undefined && turno.valorSeña !== null ? String(turno.valorSeña) : '0';

    const params = new URLSearchParams({
      modo: 'siguienteTurno',
      prevTurnoId: turno.id || '',
      clienteId: turno.cliente?.id || turno.clienteId || '',
      clienteNombre: turno.cliente?.nombreCompleto || turno.nombreCompleto || '',
      clienteWhatsapp: turno.cliente?.whatsapp || turno.whatsapp || '',
      clienteEmail: turno.cliente?.email || turno.email || '',
      clienteDni: turno.cliente?.dni || turno.dni || '',
      fechaAnterior: fechaStr,
      frecuencia: freqWeeks.toString(),
      zones: preselectedZoneIds.join(','),
      duracion: previousDuration.toString(),
      hasOtros: hasOtros ? 'true' : 'false',
      otrosTexto: otrosTexto || '',
      otrosPrecio: (otrosPrecio || 0).toString(),
      descuentoTipo: prevDescuentoTipo,
      descuentoValor: prevDescuentoValor,
      seña: prevSeña,
      metodoPago: useSavedMetodoPago || turno.metodoPago || 'TRANSFERENCIA'
    });

    safeUnlockBodyScroll();
    window.location.href = `/admin/alta-turno?${params.toString()}`;
  };

  const handleScheduleNextTurn = (turno) => {
    if (!turno || !turno.cliente) return;
    requestWithUnsavedGuard({
      actionVerb: 'agendar el siguiente turno',
      onProceed: ({ didSave }) => executeScheduleNextTurn(
        turno,
        didSave ? tempClientFrecuencia : turno.cliente?.frecuencia,
        didSave ? (tempMetodoPago || turno.metodoPago) : turno.metodoPago
      )
    });
  };

  // Reprogramar turno: redirect to Alta de Turno with current appointment details (guarded against unsaved changes - D-199)
  const executeReprogramarTurno = (turno) => {
    if (!turno) return;

    const fechaStr = typeof turno.fecha === 'string' ? turno.fecha.split('T')[0] : toYYYYMMDD(turno.fecha);
    const { preselectedZoneIds, hasOtros, otrosTexto, otrosPrecio } = extractZoneSelection(turno.zonas, zones);

    let duration = 30;
    if (turno.horaInicio && turno.horaFin) {
      const s = timeToMinutes(turno.horaInicio);
      const e = timeToMinutes(turno.horaFin);
      if (e > s) duration = e - s;
    } else if (preselectedZoneIds.length > 0) {
      const selectedZ = zones.filter(z => preselectedZoneIds.some(id => String(id) === String(z.id)));
      const calcsZ = calculateTurnDetails(selectedZ, false);
      if (calcsZ.duracionMinutos > 0) duration = calcsZ.duracionMinutos;
    }

    const params = new URLSearchParams({
      modo: 'reprogramar',
      turnoId: turno.id,
      clienteId: turno.cliente?.id || turno.clienteId || '',
      clienteNombre: turno.cliente?.nombreCompleto || turno.nombreCompleto || '',
      clienteWhatsapp: turno.cliente?.whatsapp || turno.whatsapp || '',
      clienteEmail: turno.cliente?.email || turno.email || '',
      clienteDni: turno.cliente?.dni || turno.dni || '',
      fechaOriginal: fechaStr,
      horaOriginal: turno.horaInicio || '',
      zones: preselectedZoneIds.join(','),
      duracion: duration.toString(),
      hasOtros: hasOtros ? 'true' : 'false',
      otrosTexto: otrosTexto || '',
      otrosPrecio: (otrosPrecio || 0).toString()
    });

    safeUnlockBodyScroll();
    window.location.href = `/admin/alta-turno?${params.toString()}`;
  };

  const handleReprogramarTurno = (turno) => {
    if (!turno) return;
    requestWithUnsavedGuard({
      actionVerb: 'reprogramar el turno',
      onProceed: () => executeReprogramarTurno(turno)
    });
  };

  // Save edited Turno (ONLY sends notasGonzalo/clientObservaciones/frecuencia if explicitly changed in edit form - D-199)
  const handleSaveEditTurno = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    try {
      const notasEditChanged = editTurno.notasGonzalo !== undefined &&
        (editTurno.notasGonzalo || '').trim() !== (editTurno.initialNotasGonzalo || '').trim();
      const obsEditChanged = editTurno.observaciones !== undefined &&
        (editTurno.observaciones || '').trim() !== (editTurno.initialObservaciones || '').trim();
      const turnoObsEditChanged = editTurno.turnoObservaciones !== undefined &&
        (editTurno.turnoObservaciones || '').trim() !== (editTurno.initialTurnoObservaciones || '').trim();
      const freqEditChanged = editTurno.frecuencia !== undefined &&
        Number(editTurno.frecuencia) !== Number(editTurno.initialFrecuencia || 4);

      const res = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          fechaStr: editTurno.fechaStr,
          horaInicio: editTurno.horaInicio,
          horaFin: editTurno.horaFin,
          estado: editTurno.estado,
          metodoPago: editTurno.metodoPago || 'TRANSFERENCIA',
          fechaOriginal: editTurno.fechaOriginal,
          horaOriginal: editTurno.horaOriginal,
          isReprogramacion: Boolean(editTurno.isReprogramacion),
          valorTotal: Number(editTurno.valorTotal),
          valorSeña: Number(editTurno.valorSeña),
          bonificacion: Number(editTurno.bonificacion || 0),
          descuentoTipo: editTurno.descuentoTipo,
          descuentoValor: Number(editTurno.descuentoValor || 0),
          ...(turnoObsEditChanged ? { observaciones: editTurno.turnoObservaciones } : {}),
          ...(obsEditChanged ? { clientObservaciones: editTurno.observaciones, forceClearObservaciones: editTurno.observaciones === '' } : {}),
          ...(notasEditChanged ? { notasGonzalo: editTurno.notasGonzalo } : {}),
          ...(freqEditChanged ? { frecuencia: editTurno.frecuencia } : {}),
          selectedZoneIds: editTurno.selectedZoneIds,
          operadorId: editTurno.operadorId !== undefined ? (editTurno.operadorId || null) : undefined,
          comisionUsuarioId: editTurno.comisionUsuarioId || null,
          comisionPorcentaje: Number(editTurno.comisionPorcentaje || 0),
          comisionGestion: editTurno.comisionUsuarioId ? (editTurno.comisionGestion || null) : null,
          hasOtros: editTurno.hasOtros,
          otrosTexto: cleanOtrosTextoForSave(editTurno.otrosTexto),
          otrosPrecio: Number(editTurno.otrosPrecio || 0)
        })
      });
      if (res.ok) {
        const updatedData = await res.json().catch(() => null);
        if (notasEditChanged) {
          try { localStorage.removeItem(`draft_notas_${selectedTurno.id}`); } catch (_) {}
          setRecoveredDraftNotas(false);
          const nextNotas = updatedData?.notasGonzalo !== undefined ? (updatedData.notasGonzalo ?? '') : (editTurno.notasGonzalo || '');
          setTempClientNotasGonzalo(nextNotas);
        }
        if (obsEditChanged) {
          setTempClientObservaciones(editTurno.observaciones || '');
        }
        if (freqEditChanged) {
          setTempClientFrecuencia(editTurno.frecuencia);
        }
        if (turnoObsEditChanged) {
          setTempTurnoObservaciones(updatedData?.observaciones ?? editTurno.turnoObservaciones);
        } else if (updatedData?.observaciones !== undefined) {
          setTempTurnoObservaciones(updatedData.observaciones || '');
        }
        setTempComisionUsuarioId(editTurno.comisionUsuarioId || '');
        setTempComisionPorcentaje(Number(editTurno.comisionPorcentaje || 0));
        setTempComisionGestion(editTurno.comisionUsuarioId ? (editTurno.comisionGestion || '') : '');
        setTempMetodoPago(editTurno.metodoPago || 'TRANSFERENCIA');
        if (editTurno.operadorId !== undefined) setTempOperadorId(editTurno.operadorId || '');

        setIsEditing(false);
        setIsDetailsOpen(true);
        const editSyncDates = Array.isArray(updatedData?.syncedNextTurnosDates) && updatedData.syncedNextTurnosDates.length > 0
          ? ` (${updatedData.syncedNextTurnosDates.join(', ')})`
          : '';
        showToast(
          updatedData?.syncedNextTurnosCount > 0
            ? `Turno guardado con éxito. Método de pago sincronizado en el siguiente turno${editSyncDates}.`
            : 'Turno guardado con éxito.'
        );
        setSelectedTurno(prev => {
          if (!prev) return null;
          if (updatedData && updatedData.id) {
            return {
              ...prev,
              ...updatedData,
              cliente: updatedData.cliente || prev.cliente
            };
          }
          return {
            ...prev,
            valorTotal: Number(editTurno.valorTotal),
            valorSeña: Number(editTurno.valorSeña),
            bonificacion: Number(editTurno.bonificacion || 0),
            descuentoTipo: editTurno.descuentoTipo,
            descuentoValor: Number(editTurno.descuentoValor || 0),
            saldoPendiente: Math.max(0, Number(editTurno.valorTotal) - Number(editTurno.valorSeña)),
            notasGonzalo: notasEditChanged ? editTurno.notasGonzalo : prev.notasGonzalo,
            observaciones: editTurno.turnoObservaciones !== undefined ? editTurno.turnoObservaciones : prev.observaciones,
            cliente: prev.cliente ? {
              ...prev.cliente,
              observaciones: obsEditChanged ? editTurno.observaciones : prev.cliente.observaciones,
              notasGonzalo: notasEditChanged ? editTurno.notasGonzalo : prev.cliente.notasGonzalo,
              frecuencia: freqEditChanged ? editTurno.frecuencia : prev.cliente.frecuencia
            } : prev.cliente
          };
        });
        fetchAppointments(true);
        return true;
      } else if (res.status === 401) {
        pendingSaveActionRef.current = async () => {
          await handleSaveEditTurno(e);
        };
        setShowReauthModal(true);
        showToast('⚠️ Sesión pausada por inactividad. Ingresá tu clave para guardar.', 'info');
        return false;
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || 'Error al reprogramar el turno.', 'error');
        return false;
      }
    } catch (err) {
      console.error('Error saving edited appointment:', err);
      showToast('Error de red al guardar los cambios.', 'error');
      return false;
    }
  };


  // Open creation modal for a specific day and start hour
  const handleEmptySlotClick = (date, startMin) => {
    if (currentUserRole === 'OPERADOR') return;
    setSelectedDate(date);
    setIsNextScheduling(false);
    const startHour = Math.floor(startMin / 60);
    const startMins = startMin % 60;
    const timeStr = `${startHour.toString().padStart(2, '0')}:${startMins.toString().padStart(2, '0')}`;
    const dateStr = typeof date === 'string' ? date.split('T')[0] : toYYYYMMDD(date);

    if (pendingNextScheduleData) {
      let durationMins = pendingNextScheduleData.inheritedDuration;
      if (!durationMins || durationMins <= 0) {
        if (pendingNextScheduleData.selectedZoneIds && pendingNextScheduleData.selectedZoneIds.length > 0) {
          const selectedZ = zones.filter(z => (pendingNextScheduleData.selectedZoneIds || []).some(id => String(id) === String(z.id)));
          const calcsZ = calculateTurnDetails(selectedZ, false);
          if (calcsZ.duracionMinutos > 0) durationMins = calcsZ.duracionMinutos;
        }
      }
      if (!durationMins || durationMins <= 0) durationMins = 30;

      const endMinutes = startMin + durationMins;
      const endHour = Math.floor(endMinutes / 60);
      const endMins = endMinutes % 60;
      const endTimeStr = `${endHour.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;

      setNewTurno({
        ...pendingNextScheduleData,
        fechaStr: dateStr,
        horaInicio: timeStr,
        horaFin: endTimeStr,
        autoHoraFin: endTimeStr,
        manualHoraFinOverride: Boolean(pendingNextScheduleData.inheritedDuration),
        estado: 'SEÑADO',
        comisionUsuarioId: '',
        comisionPorcentaje: 0,
        comisionGestion: ''
      });
      setPendingNextScheduleData(null);
    } else {
      const endMinutes = startMin + 30;
      const endHour = Math.floor(endMinutes / 60);
      const endMins = endMinutes % 60;
      const endTimeStr = `${endHour.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;

      setNewTurno({
        nombreCompleto: '',
        nombre: '',
        apellido: '',
        whatsapp: '',
        whatsappCountry: '54',
        whatsappCustomCode: '',
        email: '',
        dni: '',
        fechaStr: dateStr,
        horaInicio: timeStr,
        horaFin: endTimeStr,
        autoHoraFin: endTimeStr,
        selectedZoneIds: [],
        valorTotal: '',
        valorSeña: '',
        descuentoTipo: 'NINGUNO',
        descuentoValor: '',
        bonificacion: 0,
        estado: 'SEÑADO',
        observaciones: '',
        clienteId: null,
        hasOtros: false,
        otrosTexto: '',
        otrosPrecio: '',
        comisionUsuarioId: '',
        comisionPorcentaje: 0,
        comisionGestion: '',
        prevTurnoId: null,
        metodoPago: 'TRANSFERENCIA'
      });
    }
    setIsNewOpen(true);
  };

  // Re-calculate pricing/durations when newTurno inputs change
  useEffect(() => {
    const selected = zones.filter(z => (newTurno.selectedZoneIds || []).some(id => String(id) === String(z.id)));
    const calcs = calculateTurnDetails(selected, false);

    // Duration: if zones selected, use calculated duration. If no zones selected, fallback to 30 min
    const durMins = (calcs.duracionMinutos > 0)
      ? calcs.duracionMinutos
      : 30;
    const horaFinStr = addMinutesToTime(newTurno.horaInicio || '10:00', durMins);

    if (newTurno.selectedZoneIds.length === 0 && !newTurno.hasOtros) {
      const excessCreditEmpty = (newTurno.señaEstado !== 'NUEVA' && lastClientTurnoInfo?.estado !== 'CANCELADO' && Number(lastClientTurnoInfo?.saldoAFavor || 0) > 0)
        ? Number(lastClientTurnoInfo.saldoAFavor)
        : 0;
      setNewTurno(prev => ({
        ...prev,
        horaFin: prev.manualHoraFinOverride ? prev.horaFin : horaFinStr,
        autoHoraFin: prev.manualHoraFinOverride ? prev.horaFin : horaFinStr,
        valorTotal: (prev.manualTotalOverride !== undefined && prev.manualTotalOverride !== null) ? prev.manualTotalOverride : 0,
        valorSeña: (prev.manualSeñaOverride !== undefined && prev.manualSeñaOverride !== null) ? prev.manualSeñaOverride : excessCreditEmpty,
        autoTotal: 0,
        autoTotalZonas: 0,
        autoSeña: (prev.manualSeñaOverride !== undefined && prev.manualSeñaOverride !== null) ? prev.manualSeñaOverride : excessCreditEmpty,
        bonificacion: 0
      }));
      return;
    }

    const baseZonasTotal = calcs.valorTotal;
    const otrosExtra = newTurno.hasOtros ? Number(newTurno.otrosPrecio || 0) : 0;
    const totalBaseCombinado = baseZonasTotal + otrosExtra;

    let finalTotal = 0;
    let bonificacion = 0;

    if (newTurno.manualTotalOverride !== undefined && newTurno.manualTotalOverride !== null && newTurno.manualTotalOverride !== '') {
      finalTotal = Number(newTurno.manualTotalOverride);
      bonificacion = Math.max(0, totalBaseCombinado - finalTotal);
    } else {
      if (newTurno.descuentoTipo === 'PORCENTAJE') {
        const rawDiscounted = totalBaseCombinado * (1 - Number(newTurno.descuentoValor || 0) / 100);
        finalTotal = Math.max(0, Math.round(rawDiscounted / 1000) * 1000);
        bonificacion = Math.max(0, totalBaseCombinado - finalTotal);
      } else if (newTurno.descuentoTipo === 'PESOS') {
        bonificacion = Math.min(totalBaseCombinado, Number(newTurno.descuentoValor || 0));
        finalTotal = Math.max(0, totalBaseCombinado - bonificacion);
      } else {
        finalTotal = totalBaseCombinado;
        bonificacion = 0;
      }
    }

    const calculatedAutoSeña = Math.round(finalTotal * 0.5);
    const excessCreditToAdd = (newTurno.señaEstado !== 'NUEVA' && lastClientTurnoInfo?.estado !== 'CANCELADO' && Number(lastClientTurnoInfo?.saldoAFavor || 0) > 0)
      ? Number(lastClientTurnoInfo.saldoAFavor)
      : 0;
    const autoSeñaWithCredit = calculatedAutoSeña + excessCreditToAdd;

    setNewTurno(prev => {
      const hasDiscount = (newTurno.descuentoTipo === 'PORCENTAJE' || newTurno.descuentoTipo === 'PESOS') && Number(newTurno.descuentoValor || 0) > 0;
      const unDiscountedSeña = calcs.valorSeña + Math.round(otrosExtra * 0.5);
      
      let effectiveSeña = autoSeñaWithCredit;
      if (prev.manualSeñaOverride !== undefined && prev.manualSeñaOverride !== null) {
        // If manualSeñaOverride was set to the 50% of the un-discounted price (the old bug) but a discount is active, recalculate to 50% of the new discounted total!
        if (hasDiscount && Number(prev.manualSeñaOverride) === unDiscountedSeña && unDiscountedSeña !== calculatedAutoSeña) {
          effectiveSeña = autoSeñaWithCredit;
        } else {
          effectiveSeña = prev.manualSeñaOverride;
        }
      }

      return {
        ...prev,
        horaFin: prev.manualHoraFinOverride ? prev.horaFin : horaFinStr,
        autoHoraFin: prev.manualHoraFinOverride ? prev.horaFin : horaFinStr,
        valorTotal: finalTotal,
        valorSeña: effectiveSeña,
        autoTotal: totalBaseCombinado,
        autoTotalZonas: baseZonasTotal,
        autoSeña: autoSeñaWithCredit,
        bonificacion: bonificacion
      };
    });
  }, [
    newTurno.selectedZoneIds,
    newTurno.horaInicio,
    newTurno.descuentoTipo,
    newTurno.descuentoValor,
    newTurno.hasOtros,
    newTurno.otrosPrecio,
    newTurno.manualTotalOverride,
    newTurno.manualSeñaOverride,
    newTurno.estado,
    newTurno.señaEstado,
    lastClientTurnoInfo,
    zones
  ]);

  // Re-calculate pricing/discount and duration for editTurno
  useEffect(() => {
    if (!isEditing || !selectedTurno) return;

    if (editTurno.isInitialEdit) {
      setEditTurno(prev => ({
        ...prev,
        isInitialEdit: false
      }));
      return;
    }
    
    if ((!editTurno.selectedZoneIds || editTurno.selectedZoneIds.length === 0) && !editTurno.hasOtros) {
      setEditTurno(prev => ({
        ...prev,
        valorTotal: 0,
        valorSeña: prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : (prev.initialValorSeña !== undefined ? prev.initialValorSeña : 0),
        autoTotal: 0,
        autoTotalZonas: 0,
        autoSeña: 0,
        bonificacion: 0
      }));
      return;
    }

    const currentSelectedZones = zones.filter(z => (editTurno.selectedZoneIds || []).some(id => String(id) === String(z.id)));
    const calcs = calculateTurnDetails(currentSelectedZones, false);

    const baseZonasTotal = calcs.valorTotal;
    const otrosExtra = editTurno.hasOtros ? Number(editTurno.otrosPrecio || 0) : 0;
    const totalBaseCombinado = baseZonasTotal + otrosExtra;

    let finalTotal = 0;
    let bonificacion = 0;

    if (editTurno.manualTotalOverride !== undefined && editTurno.manualTotalOverride !== null && editTurno.manualTotalOverride !== '') {
      finalTotal = Number(editTurno.manualTotalOverride);
      bonificacion = Math.max(0, totalBaseCombinado - finalTotal);
    } else {
      if (editTurno.descuentoTipo === 'PORCENTAJE') {
        const rawDiscounted = totalBaseCombinado * (1 - Number(editTurno.descuentoValor || 0) / 100);
        finalTotal = Math.max(0, Math.round(rawDiscounted / 1000) * 1000);
        bonificacion = Math.max(0, totalBaseCombinado - finalTotal);
      } else if (editTurno.descuentoTipo === 'PESOS') {
        bonificacion = Math.min(totalBaseCombinado, Number(editTurno.descuentoValor || 0));
        finalTotal = Math.max(0, totalBaseCombinado - bonificacion);
      } else {
        finalTotal = totalBaseCombinado;
        bonificacion = 0;
      }
    }

    const calculatedAutoSeña = Math.round(finalTotal * 0.5);

    // Seña: preserve initial deposit or manual override, UNLESS it matched un-discounted 50% and there is a discount
    const hasDiscount = (editTurno.descuentoTipo === 'PORCENTAJE' || editTurno.descuentoTipo === 'PESOS') && Number(editTurno.descuentoValor || 0) > 0;
    const unDiscountedSeña = calcs.valorSeña + Math.round(otrosExtra * 0.5);

    let fixedSeña = (editTurno.manualSeñaOverride !== undefined && editTurno.manualSeñaOverride !== null)
      ? editTurno.manualSeñaOverride 
      : (editTurno.initialValorSeña !== undefined ? editTurno.initialValorSeña : editTurno.valorSeña);

    if (hasDiscount && Number(fixedSeña) === unDiscountedSeña && unDiscountedSeña !== calculatedAutoSeña) {
      fixedSeña = calculatedAutoSeña;
    }

    setEditTurno(prev => ({
      ...prev,
      valorTotal: finalTotal,
      valorSeña: fixedSeña,
      autoTotal: totalBaseCombinado,
      autoTotalZonas: baseZonasTotal,
      autoSeña: calculatedAutoSeña,
      bonificacion: bonificacion
    }));
  }, [editTurno.selectedZoneIds, editTurno.descuentoTipo, editTurno.descuentoValor, editTurno.hasOtros, editTurno.otrosPrecio, editTurno.manualTotalOverride, editTurno.manualSeñaOverride, isEditing]);

  // Check overlap/availability for newTurno in real-time
  useEffect(() => {
    if (!isNewOpen || !newTurno.fechaStr || !newTurno.horaInicio || !newTurno.horaFin || newTurno.estado === 'BLOQUEADO') {
      setNewTurnoWarning('');
      return;
    }

    const checkNewTurnoOverlap = async () => {
      try {
        const res = await fetch(`/api/admin/turnos?start=${newTurno.fechaStr}&end=${newTurno.fechaStr}`);
        if (!res.ok) return;
        const dayTurnos = await res.json();
        
        const newStart = timeToMinutes(newTurno.horaInicio);
        const newEnd = timeToMinutes(newTurno.horaFin);
        
        // Find if there is any overlapping turno
        const overlap = dayTurnos.find(t => {
          if (t.estado === 'CANCELADO') return false;
          const start = timeToMinutes(t.horaInicio);
          const end = timeToMinutes(t.horaFin);
          const timeOverlaps = start < newEnd && end > newStart;
          if (!timeOverlaps) return false;

          // Multi-agenda: si el box y el operador son ambos distintos, permitir citas en paralelo
          const defaultBoxId = boxes[0]?.id;
          const defaultOpId = operadores.find(o => o.rol === 'ADMIN')?.id || operadores[0]?.id;

          const curBoxId = newTurno.boxId || defaultBoxId;
          const curOpId = newTurno.operadorId || defaultOpId;

          const tBoxId = t.boxId || defaultBoxId;
          const tOpId = t.operadorId || defaultOpId;

          if (curBoxId && curOpId && tBoxId && tOpId) {
            if (tBoxId !== curBoxId && tOpId !== curOpId) {
              return false; // Boxes distintos Y operadores distintos -> No solapa!
            }
          }
          return true;
        });

        if (overlap) {
          const isBlock = overlap.estado === 'BLOQUEADO';
          setNewTurnoWarning(isBlock 
            ? '⚠️ El horario seleccionado se encuentra bloqueado administrativamente.' 
            : `⚠️ Se solapa con otro turno de ${overlap.cliente?.nombreCompleto || 'otro cliente'} (${overlap.horaInicio} - ${overlap.horaFin}).`
          );
        } else {
          // Check if outside business hours
          const workStartMinutes = timeToMinutes(config.work_start || '10:00');
          const workEndMinutes = timeToMinutes(config.work_end || '20:00');
          if (newStart < workStartMinutes || newEnd > workEndMinutes) {
            setNewTurnoWarning(`⚠️ Fuera del horario de atención configurado (${config.work_start || '10:00'} a ${config.work_end || '20:00'} hs).`);
          } else {
            setNewTurnoWarning('');
          }
        }
      } catch (err) {
        console.error(err);
      }
    };

    const delayDebounce = setTimeout(checkNewTurnoOverlap, 300);
    return () => clearTimeout(delayDebounce);
  }, [newTurno.fechaStr, newTurno.horaInicio, newTurno.horaFin, newTurno.estado, newTurno.boxId, newTurno.operadorId, isNewOpen, config.work_start, config.work_end]);

  // Load last client turno info if client is selected or arrives via URL
  useEffect(() => {
    if (newTurno.clienteId && isNewOpen) {
      fetch(`/api/admin/turnos/ultimo-cliente?clienteId=${newTurno.clienteId}`)
        .then(res => res.json())
        .then(data => {
          if (data && data.found) {
            setLastClientTurnoInfo(data);
            if (Number(data.saldoAFavor || 0) > 0 && data.estado !== 'CANCELADO') {
              // Excedente previo a favor: se suma a la seña calculada sin pisar manualSeñaOverride (D-211)
              setNewTurno(prev => ({
                ...prev,
                señaEstado: prev.señaEstado === 'NUEVA' ? 'NUEVA' : 'SALDO_A_FAVOR'
              }));
            } else if (data.señaEstado === 'CONSERVADA' || Number(data.saldoAFavor || 0) > 0) {
              const val = Number(data.saldoAFavor || data.valorSeña || 0);
              setNewTurno(prev => ({
                ...prev,
                valorSeña: val,
                manualSeñaOverride: val,
                señaEstado: 'SALDO_A_FAVOR'
              }));
            }
          } else if (data && data.clienteId) {
            setLastClientTurnoInfo(data);
          } else {
            setLastClientTurnoInfo(null);
          }
        })
        .catch(err => console.error('Error fetching last client info:', err));
    } else if (!isNewOpen) {
      setLastClientTurnoInfo(null);
    }
  }, [newTurno.clienteId, isNewOpen]);

  // Check overlap/availability for editTurno in real-time
  useEffect(() => {
    if (!isEditing || !selectedTurno || !editTurno.fechaStr || !editTurno.horaInicio || !editTurno.horaFin || editTurno.estado === 'BLOQUEADO') {
      setEditTurnoWarning('');
      return;
    }

    const checkEditTurnoOverlap = async () => {
      try {
        const res = await fetch(`/api/admin/turnos?start=${editTurno.fechaStr}&end=${editTurno.fechaStr}`);
        if (!res.ok) return;
        const dayTurnos = await res.json();
        
        const newStart = timeToMinutes(editTurno.horaInicio);
        const newEnd = timeToMinutes(editTurno.horaFin);
        
        // Find if there is any overlapping turno (excluding current edited turno)
        const overlap = dayTurnos.find(t => {
          if (t.id === selectedTurno.id) return false;
          if (t.estado === 'CANCELADO') return false;
          const start = timeToMinutes(t.horaInicio);
          const end = timeToMinutes(t.horaFin);
          const timeOverlaps = start < newEnd && end > newStart;
          if (!timeOverlaps) return false;

          // Multi-agenda: si el box y el operador son ambos distintos, permitir citas en paralelo
          const defaultBoxId = boxes[0]?.id;
          const defaultOpId = operadores.find(o => o.rol === 'ADMIN')?.id || operadores[0]?.id;

          const curBoxId = editTurno.boxId || defaultBoxId;
          const curOpId = editTurno.operadorId || defaultOpId;

          const tBoxId = t.boxId || defaultBoxId;
          const tOpId = t.operadorId || defaultOpId;

          if (curBoxId && curOpId && tBoxId && tOpId) {
            if (tBoxId !== curBoxId && tOpId !== curOpId) {
              return false; // Boxes distintos Y operadores distintos -> No solapa!
            }
          }
          return true;
        });

        if (overlap) {
          const isBlock = overlap.estado === 'BLOQUEADO';
          setEditTurnoWarning(isBlock 
            ? '⚠️ El horario seleccionado se encuentra bloqueado administrativamente.' 
            : `⚠️ Se solapa con otro turno de ${overlap.cliente?.nombreCompleto || 'otro cliente'} (${overlap.horaInicio} - ${overlap.horaFin}).`
          );
        } else {
          // Check if outside business hours
          const workStartMinutes = timeToMinutes(config.work_start || '10:00');
          const workEndMinutes = timeToMinutes(config.work_end || '20:00');
          if (newStart < workStartMinutes || newEnd > workEndMinutes) {
            setEditTurnoWarning(`⚠️ Fuera del horario de atención configurado (${config.work_start || '10:00'} a ${config.work_end || '20:00'} hs).`);
          } else {
            setEditTurnoWarning('');
          }
        }
      } catch (err) {
        console.error(err);
      }
    };

    const delayDebounce = setTimeout(checkEditTurnoOverlap, 300);
    return () => clearTimeout(delayDebounce);
  }, [editTurno.fechaStr, editTurno.horaInicio, editTurno.horaFin, editTurno.estado, editTurno.boxId, editTurno.operadorId, isEditing, selectedTurno, config.work_start, config.work_end]);

  // Submit manual creation
  const handleCreateTurno = async (e) => {
    e.preventDefault();
    try {
      const fullPhone = buildFullPhone(newTurno.whatsappCountry, newTurno.whatsappCustomCode, newTurno.whatsapp);
      const res = await fetch('/api/admin/turnos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newTurno,
          otrosTexto: cleanOtrosTextoForSave(newTurno.otrosTexto),
          operadorId: newTurno.operadorId || null,
          whatsapp: fullPhone,
          valorTotal: Number(newTurno.valorTotal),
          valorSeña: Number(newTurno.valorSeña),
          ...(newTurno.señaEstado ? { señaEstado: newTurno.señaEstado } : (Number(lastClientTurnoInfo?.saldoAFavor || 0) > 0 || lastClientTurnoInfo?.señaEstado === 'CONSERVADA' ? { señaEstado: 'SALDO_A_FAVOR' } : {})),
          ...(newTurno.señaEstado === 'NUEVA' ? { ignoreSaldoAFavor: true } : {})
        })
      });
      if (res.ok) {
        setIsNewOpen(false);
        lastTurnoAssignment.current = {
          boxId: newTurno.boxId,
          operadorId: newTurno.operadorId
        };
        showToast('Turno agendado con éxito.');
        fetchAppointments();
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Error al agendar el turno.', 'error');
      }
    } catch (err) {
      console.error('Error creating manually:', err);
      showToast('Error de red al crear el turno.', 'error');
    }
  };

  const renderNewTurnoSenaNotices = () => {
    if (!lastClientTurnoInfo) return null;
    const hasSaldo = Number(lastClientTurnoInfo.saldoAFavor || 0) > 0;
    const isConservada = lastClientTurnoInfo.señaEstado === 'CONSERVADA' || (lastClientTurnoInfo.observaciones || '').includes('Guardada');
    const isPerdida = lastClientTurnoInfo.señaEstado === 'PERDIDA' || (lastClientTurnoInfo.observaciones || '').includes('Pierde seña') || lastClientTurnoInfo.estado === 'NO_ASISTIO';
    const isApplyingSaldo = newTurno.señaEstado !== 'NUEVA' && (newTurno.señaEstado === 'SALDO_A_FAVOR' || hasSaldo || isConservada);

    return (
      <>
        {hasSaldo && (
          <div style={{
            fontSize: '0.8rem',
            fontWeight: 700,
            color: isApplyingSaldo ? '#1d4ed8' : '#15803d',
            backgroundColor: isApplyingSaldo ? '#eff6ff' : '#f0fdf4',
            border: `1px solid ${isApplyingSaldo ? '#bfdbfe' : '#bbf7d0'}`,
            padding: '0.4rem 0.6rem',
            borderRadius: '6px',
            marginTop: '0.35rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.4rem'
          }}>
            <span>
              {isApplyingSaldo
                ? (lastClientTurnoInfo.estado !== 'CANCELADO'
                    ? `🎁 Saldo a favor ($${Number(lastClientTurnoInfo.saldoAFavor).toLocaleString('es-AR')}) sumado a la seña (el saldo previo no cuenta como ingreso nuevo)`
                    : `🎁 Aplicando saldo a favor ($${Number(lastClientTurnoInfo.saldoAFavor).toLocaleString('es-AR')}) — No suma como ingreso nuevo`)
                : '💵 Se registrará como seña nueva cobrada hoy (suma al neto)'}
            </span>
            <button
              type="button"
              onClick={() => setNewTurno(prev => ({
                ...prev,
                señaEstado: isApplyingSaldo ? 'NUEVA' : 'SALDO_A_FAVOR'
              }))}
              style={{
                background: '#ffffff',
                border: `1px solid ${isApplyingSaldo ? '#93c5fd' : '#86efac'}`,
                color: isApplyingSaldo ? '#1e40af' : '#166534',
                borderRadius: '4px',
                padding: '0.18rem 0.45rem',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {isApplyingSaldo ? 'Cobró seña nueva hoy' : 'Usar saldo a favor'}
            </button>
          </div>
        )}
        {(lastClientTurnoInfo.estado === 'CANCELADO' || lastClientTurnoInfo.estado === 'NO_ASISTIO' || lastClientTurnoInfo.señaEstado) && (
          isConservada ? (
            <div style={{
              fontSize: '0.8rem',
              fontWeight: 700,
              color: isApplyingSaldo ? '#16a34a' : '#15803d',
              marginTop: '0.35rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.35rem'
            }}>
              <span>
                {isApplyingSaldo
                  ? `✅ Seña guardada de $${Number(lastClientTurnoInfo.valorSeña || 0).toLocaleString('es-AR')} aplicada (no suma como ingreso nuevo)`
                  : '💵 Se registrará como seña nueva cobrada hoy'}
              </span>
              {!hasSaldo && (
                <button
                  type="button"
                  onClick={() => setNewTurno(prev => ({
                    ...prev,
                    señaEstado: isApplyingSaldo ? 'NUEVA' : 'SALDO_A_FAVOR'
                  }))}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #86efac',
                    color: '#166534',
                    borderRadius: '4px',
                    padding: '0.15rem 0.4rem',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {isApplyingSaldo ? 'Cobró seña nueva hoy' : 'Usar seña guardada'}
                </button>
              )}
            </div>
          ) : isPerdida ? (
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#dc2626', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span>⚠️</span>
              <span>
                {lastClientTurnoInfo.estado === 'NO_ASISTIO'
                  ? `Perdió la seña de $${Number(lastClientTurnoInfo.valorSeña || 0).toLocaleString('es-AR')} por inasistencia en su turno anterior`
                  : `Seña perdida de $${Number(lastClientTurnoInfo.valorSeña || 0).toLocaleString('es-AR')} en cancelación anterior`}
              </span>
            </div>
          ) : null
        )}
      </>
    );
  };

  const toggleNewTurnoZone = (zoneId) => {
    const exists = (newTurno.selectedZoneIds || []).some(id => String(id) === String(zoneId));
    const targetZone = zones.find(z => String(z.id) === String(zoneId));

    setNewTurno(prev => {
      let newZoneIds;
      if (exists) {
        newZoneIds = (prev.selectedZoneIds || []).filter(id => String(id) !== String(zoneId));
      } else {
        // Exclusividad de servicio: si se selecciona una zona de otro servicio, desmarcar las anteriores
        const filteredPrev = (prev.selectedZoneIds || []).filter(id => {
          const z = zones.find(x => String(x.id) === String(id));
          return z && z.servicioId === targetZone?.servicioId;
        });
        newZoneIds = [...filteredPrev, zoneId];
      }

      const newZones = zones.filter(z => newZoneIds.some(id => String(id) === String(z.id)));
      const calcs = calculateTurnDetails(newZones, false);
      let newHoraFin = prev.horaFin;
      if (prev.horaInicio && calcs.duracionMinutos > 0) {
        newHoraFin = addMinutesToTime(prev.horaInicio, calcs.duracionMinutos);
      }

      return {
        ...prev,
        manualTotalOverride: undefined,
        manualSeñaOverride: prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : prev.valorSeña,
        manualHoraFinOverride: false,
        selectedZoneIds: newZoneIds,
        horaFin: newHoraFin,
        autoHoraFin: newHoraFin
      };
    });
  };

  // Lista detallada de secciones con cambios sin guardar en la ficha o edición del turno (D-199)
  const getUnsavedChangesList = () => {
    if (!selectedTurno) return [];

    if (isEditing) {
      if (!editTurno) return [];
      const changed = [];
      const originalFechaStr = typeof selectedTurno.fecha === 'string'
        ? selectedTurno.fecha.split('T')[0]
        : toYYYYMMDD(selectedTurno.fecha);

      if (
        editTurno.fechaStr !== originalFechaStr ||
        editTurno.horaInicio !== selectedTurno.horaInicio ||
        editTurno.horaFin !== selectedTurno.horaFin
      ) {
        changed.push('Fecha u horario del turno');
      }
      if (editTurno.estado !== selectedTurno.estado) changed.push('Estado del turno');
      if (editTurno.manualTotalOverride !== undefined && Number(editTurno.manualTotalOverride) !== Number(editTurno.initialValorTotal)) {
        changed.push('Valor total');
      }
      if (editTurno.manualSeñaOverride !== undefined && Number(editTurno.manualSeñaOverride) !== Number(editTurno.initialValorSeña)) {
        changed.push('Seña');
      }
      const initialZonesStr = JSON.stringify([...(editTurno.initialZoneIds || [])].sort());
      const currentZonesStr = JSON.stringify([...(editTurno.selectedZoneIds || [])].sort());
      const isOtrosChanged = Boolean(editTurno.hasOtros) !== Boolean(editTurno.initialHasOtros) ||
        (editTurno.otrosTexto || '').trim() !== (editTurno.initialOtrosTexto || '') ||
        String(editTurno.otrosPrecio || '') !== String(editTurno.initialOtrosPrecio || '');
      if (initialZonesStr !== currentZonesStr || isOtrosChanged) changed.push('Zonas del turno');
      if ((editTurno.observaciones || '').trim() !== (editTurno.initialObservaciones || '').trim()) {
        changed.push('Observaciones Generales del Cliente');
      }
      if ((editTurno.notasGonzalo || '').trim() !== (editTurno.initialNotasGonzalo || '').trim()) {
        changed.push('Observaciones del Operador');
      }
      if ((editTurno.turnoObservaciones || '').trim() !== (editTurno.initialTurnoObservaciones || '').trim()) {
        changed.push('Comentarios de este Turno');
      }
      if (Number(editTurno.frecuencia || 4) !== Number(editTurno.initialFrecuencia || 4)) {
        changed.push('Frecuencia del tratamiento');
      }
      return changed;
    }

    const changed = [];
    if (currentUserRole === 'ADMIN') {
      const baseBoxId = selectedTurno.boxId || selectedTurno.box?.id || '';
      if ((tempBoxId || '') !== baseBoxId) changed.push('Box / Cabina');
      const baseOpId = selectedTurno.operadorId || '';
      if ((tempOperadorId || '') !== baseOpId) changed.push('Operador Asignado');
    }
    if ((tempClientNotasGonzalo || '').trim() !== getBaselineNotasGonzalo(selectedTurno).trim()) {
      changed.push('Observaciones del Operador (Potencia)');
    }
    if (selectedTurno.cliente && (tempClientObservaciones || '') !== (selectedTurno.cliente?.observaciones || '')) {
      changed.push('Observaciones Generales del Cliente');
    }
    if ((tempTurnoObservaciones || '') !== (selectedTurno.observaciones || '')) {
      changed.push('Comentarios de este Turno');
    }
    if (selectedTurno.cliente && Number(tempClientFrecuencia || 4) !== Number(selectedTurno.cliente?.frecuencia || 4)) {
      changed.push('Frecuencia del tratamiento');
    }
    if (selectedTurno.cliente && currentUserRole !== 'OPERADOR') {
      const isFechaPrimerChanged = (tempClientFechaPrimerTurno || '') !== (initialClientFechaPrimerTurno || '');
      const isSesionesPreviasChanged = Number(tempClientSesionesPrevias || 0) !== Number(selectedTurno.cliente?.sesionesPrevias || 0);
      const isBdayChanged = (tempClientFechaNacimiento || '') !== (initialClientFechaNacimiento || '') ||
        (tempClientBdayDay || '') !== (initialClientBdayDay || '') ||
        (tempClientBdayMonth || '') !== (initialClientBdayMonth || '');
      if (isFechaPrimerChanged || isSesionesPreviasChanged || isBdayChanged) {
        changed.push('Fecha 1° Turno / Sesiones / Cumpleaños');
      }
    }
    if (
      (tempComisionUsuarioId || '') !== (selectedTurno.comisionUsuarioId || '') ||
      Number(tempComisionPorcentaje || 0) !== Number(selectedTurno.comisionPorcentaje || 0) ||
      (tempComisionGestion || '') !== (selectedTurno.comisionGestion || '')
    ) {
      changed.push('Turno Comisionable');
    }
    if (currentUserRole !== 'OPERADOR') {
      const baseMetodo = selectedTurno.metodoPago || 'TRANSFERENCIA';
      if ((tempMetodoPago || 'TRANSFERENCIA') !== baseMetodo) {
        changed.push('Método de Pago');
      }
      if ((tempMetodoPago || baseMetodo) === 'AMBOS') {
        const efDirty = String(tempMontoEfectivo ?? '') !== String(selectedTurno.montoEfectivo ?? '');
        const trDirty = String(tempMontoTransferencia ?? '') !== String(selectedTurno.montoTransferencia ?? '');
        if (efDirty || trDirty) changed.push('Desglose Efectivo / Transferencia');
      }
      const dineroDirty = String(tempDineroAFavor ?? '') !== String(initialDineroAFavor ?? '');
      if (dineroDirty) changed.push('Dinero a Favor');
    }
    return changed;
  };

  const checkHasUnsavedChanges = () => getUnsavedChangesList().length > 0;

  // Protección nativa del navegador al recargar/cerrar pestaña con cambios sin guardar (D-201)
  useEffect(() => {
    if (typeof window === 'undefined' || !isDetailsOpen) return;
    const handleBeforeUnload = (e) => {
      if (getUnsavedChangesList().length > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  });

  // Guarda explícitamente SOLO las secciones que tienen cambios pendientes cuando el usuario elige "Guardar y salir/continuar" (D-199 / D-201)
  const saveAllUnsavedDetails = async () => {
    if (!selectedTurno) return true;
    if (isEditing) {
      return await handleSaveEditTurno();
    }

    let allOk = true;
    if (currentUserRole === 'ADMIN') {
      const baseBoxId = selectedTurno.boxId || selectedTurno.box?.id || '';
      if ((tempBoxId || '') !== baseBoxId) {
        const ok = await handleSaveBoxTurno(false);
        if (!ok) allOk = false;
      }
      const baseOpId = selectedTurno.operadorId || '';
      if ((tempOperadorId || '') !== baseOpId) {
        const ok = await handleSaveOperadorTurno(false);
        if (!ok) allOk = false;
      }
    }
    if ((tempClientNotasGonzalo || '').trim() !== getBaselineNotasGonzalo(selectedTurno).trim()) {
      const ok = await handleSaveNotasOperador(false);
      if (!ok) allOk = false;
    }
    if ((tempTurnoObservaciones || '') !== (selectedTurno.observaciones || '')) {
      const ok = await handleSaveTurnoObservaciones(false);
      if (!ok) allOk = false;
    }
    if (selectedTurno.cliente) {
      const clientFieldsDirty =
        (tempClientObservaciones || '') !== (selectedTurno.cliente?.observaciones || '') ||
        Number(tempClientFrecuencia || 4) !== Number(selectedTurno.cliente?.frecuencia || 4) ||
        (tempClientFechaPrimerTurno || '') !== (initialClientFechaPrimerTurno || '') ||
        Number(tempClientSesionesPrevias || 0) !== Number(selectedTurno.cliente?.sesionesPrevias || 0) ||
        (tempClientFechaNacimiento || '') !== (initialClientFechaNacimiento || '') ||
        (tempClientBdayDay || '') !== (initialClientBdayDay || '') ||
        (tempClientBdayMonth || '') !== (initialClientBdayMonth || '');
      if (clientFieldsDirty) {
        const ok = await handleSaveClientObservaciones(false, { section: 'all' });
        if (!ok) allOk = false;
      }
    }
    if (
      (tempComisionUsuarioId || '') !== (selectedTurno.comisionUsuarioId || '') ||
      Number(tempComisionPorcentaje || 0) !== Number(selectedTurno.comisionPorcentaje || 0) ||
      (tempComisionGestion || '') !== (selectedTurno.comisionGestion || '')
    ) {
      const ok = await handleSaveComisionTurno(false);
      if (!ok) allOk = false;
    }
    if (currentUserRole !== 'OPERADOR') {
      const baseMetodo = selectedTurno.metodoPago || 'TRANSFERENCIA';
      const metodoDirty = (tempMetodoPago || 'TRANSFERENCIA') !== baseMetodo;
      const splitDirty = (tempMetodoPago || baseMetodo) === 'AMBOS' && (
        String(tempMontoEfectivo ?? '') !== String(selectedTurno.montoEfectivo ?? '') ||
        String(tempMontoTransferencia ?? '') !== String(selectedTurno.montoTransferencia ?? '')
      );
      if (metodoDirty) {
        const ok = await handleSaveMetodoPago(false);
        if (!ok) allOk = false;
      } else if (splitDirty) {
        const ok = await handleSaveSplitPago(false);
        if (!ok) allOk = false;
      }
      if (String(tempDineroAFavor ?? '') !== String(initialDineroAFavor ?? '')) {
        const ok = await handleSaveDineroAFavor(false);
        if (!ok) allOk = false;
      }
    }
    return allOk;
  };

  // Limpia borradores locales cuando el usuario elige explícitamente "Descartar y salir"
  const clearUnsavedLocalDrafts = () => {
    if (selectedTurno?.id) {
      try { localStorage.removeItem(`draft_notas_${selectedTurno.id}`); } catch (_) {}
    }
    setRecoveredDraftNotas(false);
  };

  // Guardia central de cambios sin guardar: NUNCA auto-guarda, siempre avisa y da control explícito al usuario (D-199)
  const requestWithUnsavedGuard = ({ actionVerb = 'salir', onProceed }) => {
    try {
      if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    } catch {}

    const dirtyList = getUnsavedChangesList();
    if (dirtyList.length === 0) {
      onProceed({ didSave: false });
      return;
    }

    setUnsavedConfirmModal({
      actionVerb,
      changedLabels: dirtyList,
      onSaveAndProceed: async () => {
        setIsSavingBeforeExit(true);
        try {
          const ok = await saveAllUnsavedDetails();
          if (ok) {
            setUnsavedConfirmModal(null);
            onProceed({ didSave: true });
          } else {
            // Si hubo error o 401, cerramos el aviso de salida para que vea el error / modal de re-login y NO pierda sus cambios
            setUnsavedConfirmModal(null);
          }
        } finally {
          setIsSavingBeforeExit(false);
        }
      },
      onDiscardAndProceed: () => {
        clearUnsavedLocalDrafts();
        setUnsavedConfirmModal(null);
        onProceed({ didSave: false });
      }
    });
  };

  const closeTouchStartRef = useRef(null);
  const lastCloseTriggerRef = useRef(0);

  const executeCloseDetailsModal = () => {
    safeUnlockBodyScroll();
    initializedTurnoIdRef.current = null;
    setIsDetailsOpen(false);
    setIsEditing(false);
    setSelectedTurno(null);
    setTempClientNotasGonzalo('');
    setTempClientObservaciones('');
    setTempTurnoObservaciones('');
    setRecoveredDraftNotas(false);
    if (fromStats) {
      setFromStats(false);
      router.push('/admin/estadisticas');
    } else if (fromClientId) {
      const targetClientId = fromClientId;
      setFromClientId(null);
      window.location.href = `/admin/clientes?id=${targetClientId}`;
    }
  };

  const handleCloseDetailsModal = () => {
    requestWithUnsavedGuard({
      actionVerb: 'salir de la ficha',
      onProceed: () => executeCloseDetailsModal()
    });
  };

  const handleRequestExitEditMode = () => {
    requestWithUnsavedGuard({
      actionVerb: 'salir de la edición',
      onProceed: () => setIsEditing(false)
    });
  };

  // Disparo inmediato a prueba de iOS WebKit (evita que Safari trague onClick tras scroll/teclado/select - D-196)
  const triggerSafeCloseDetails = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const now = Date.now();
    if (now - lastCloseTriggerRef.current < 350) return;
    lastCloseTriggerRef.current = now;
    handleCloseDetailsModal();
  };

  const handleCloseBtnTouchStart = (e) => {
    const t = e.touches && e.touches[0];
    if (t) {
      closeTouchStartRef.current = { x: t.clientX, y: t.clientY };
    }
  };

  const handleCloseBtnTouchEnd = (e) => {
    const t = e.changedTouches && e.changedTouches[0];
    const start = closeTouchStartRef.current;
    closeTouchStartRef.current = null;
    if (t && start) {
      const dx = Math.abs(t.clientX - start.x);
      const dy = Math.abs(t.clientY - start.y);
      if (dx < 18 && dy < 18) {
        triggerSafeCloseDetails(e);
      }
    }
  };

  const checkHasUnsavedNewTurnoChanges = () => {
    if (!newTurno) return false;
    return (
      (newTurno.nombreCompleto || '').trim() !== '' ||
      (newTurno.whatsapp || '').trim() !== '' ||
      ((newTurno.selectedZoneIds || []).length > 0 && !pendingNextScheduleData) ||
      (newTurno.observaciones || '').trim() !== ''
    );
  };

  const handleCloseNewModal = () => {
    if (checkHasUnsavedNewTurnoChanges()) {
      const confirmClose = window.confirm('Tenés cambios sin guardar. ¿Estás seguro de cerrar sin guardar los cambios?');
      if (!confirmClose) return;
    }
    setIsNewOpen(false);
  };

  const toggleEditTurnoZone = (zoneId) => {
    const exists = (editTurno.selectedZoneIds || []).some(id => String(id) === String(zoneId));
    const targetZone = zones.find(z => String(z.id) === String(zoneId));

    setEditTurno(prev => {
      let newZoneIds;
      if (exists) {
        newZoneIds = (prev.selectedZoneIds || []).filter(id => String(id) !== String(zoneId));
      } else {
        // Exclusividad de servicio: si se selecciona una zona de otro servicio, desmarcar las anteriores
        const filteredPrev = (prev.selectedZoneIds || []).filter(id => {
          const z = zones.find(x => String(x.id) === String(id));
          return z && z.servicioId === targetZone?.servicioId;
        });
        newZoneIds = [...filteredPrev, zoneId];
      }

      const newZones = zones.filter(z => newZoneIds.some(id => String(id) === String(z.id)));
      const calcs = calculateTurnDetails(newZones, false);
      let newHoraFin = prev.horaFin;
      if (prev.horaInicio && calcs.duracionMinutos > 0) {
        newHoraFin = addMinutesToTime(prev.horaInicio, calcs.duracionMinutos);
      }

      return {
        ...prev,
        manualTotalOverride: undefined,
        manualSeñaOverride: prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : prev.valorSeña,
        selectedZoneIds: newZoneIds,
        horaFin: newHoraFin,
        autoHoraFin: newHoraFin
      };
    });
  };

  const getStatusLabelClass = (status) => {
    switch (status) {
      case 'SEÑADO': return styles.badgeSenado;
      case 'REALIZADO': return styles.badgeRealizado;
      case 'CANCELADO': return styles.badgeCancelado;
      case 'REPROGRAMADO': return styles.badgeReprogramado;
      case 'NO_ASISTIO': return styles.badgeNoAsistio;
      case 'PENDIENTE_AUTORIZACION': return styles.badgePendienteAut;
      case 'PENDIENTE_PAGO': return styles.badgePendientePago;
      case 'BLOQUEADO': return styles.badgeBloqueado;
      default: return '';
    }
  };

  const getStatusBlockClass = (status) => {
    switch (status) {
      case 'SEÑADO': return styles.stateSenado;
      case 'REALIZADO': return styles.stateRealizado;
      case 'CANCELADO': return styles.stateCancelado;
      case 'REPROGRAMADO': return styles.stateReprogramado;
      case 'NO_ASISTIO': return styles.stateNoAsistio;
      case 'PENDIENTE_AUTORIZACION': return styles.statePendienteAut;
      case 'PENDIENTE_PAGO': return styles.statePendientePago;
      case 'BLOQUEADO': return styles.stateBloqueado;
      default: return '';
    }
  };



  // Formatting helper for week name range
  const getWeekRangeName = () => {
    if (weekDates.length === 0) return '';
    const first = weekDates[0];
    const last = weekDates[5];
    return `${first.getDate()} de ${first.toLocaleDateString('es-ES', { month: 'short' })} - ${last.getDate()} de ${last.toLocaleDateString('es-ES', { month: 'short' })} ${last.getFullYear()}`;
  };

  const getMonthName = () => {
    if (!selectedDate) return '';
    return selectedDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  };

  return (
    <div>
      {/* Page Header Reorganizado (Diseño estético según mockup de Luciano) */}
      <div className={styles.agendaTopContainer}>
        {/* Fila 1: Título */}
        <div className={styles.headerTitleRow}>
          <h2>Agenda de turnos</h2>
        </div>

        {/* Fila 2: Selector de Vista (Día / Semana / Mes) + Botón Hoy */}
        <div className={styles.viewModeRow}>
          <div className={styles.viewModeGroup}>
            <button 
              onClick={() => { setViewMode('day'); }} 
              className={`${styles.viewModeBtn} ${viewMode === 'day' ? styles.viewModeBtnActive : ''}`}
            >
              Día
            </button>
            <button 
              onClick={() => {
                resetAgendaScroll();
                const target = selectedDate || new Date();
                const day = target.getDay();
                const diffToMonday = target.getDate() - day + (day === 0 ? -6 : 1);
                const monday = new Date(target);
                monday.setDate(diffToMonday);
                setCurrentWeekStart(monday);
                setViewMode('week');
              }} 
              className={`${styles.viewModeBtn} ${viewMode === 'week' ? styles.viewModeBtnActive : ''}`}
            >
              Semana
            </button>
            <button 
              onClick={() => {
                resetAgendaScroll();
                setViewMode('month');
              }} 
              className={`${styles.viewModeBtn} ${viewMode === 'month' ? styles.viewModeBtnActive : ''}`}
            >
              Mes
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <button 
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className={styles.btnRefreshPill}
              title="Recargar turnos y novedades de la agenda en tiempo real"
            >
              <span style={{ 
                display: 'inline-block', 
                animation: isRefreshing ? 'spin 0.8s linear infinite' : 'none',
                lineHeight: 1
              }}>
                🔄
              </span>
              <span>{isRefreshing ? 'Actualizando...' : 'Actualizar'}</span>
            </button>

            {/* Quick Return to Today */}
            <button 
              onClick={() => {
                const today = new Date();
                setSelectedDate(today);
                const monday = getStartOfWeek(today);
                setCurrentWeekStart(monday);
                try {
                  window.history.replaceState({}, '', window.location.pathname);
                } catch (e) {}
              }}
              className={styles.btnTodayPill}
            >
              📅 Hoy
            </button>
          </div>
        </div>

        {/* Fila 3: Navegador de Fecha Amplio (< Miércoles, 21 de octubre de 2026 >) */}
        <div className={styles.dateNavigatorPill}>
          <button onClick={handlePrev} className={styles.navArrowBtn} title="Anterior">
            ‹
          </button>
          <div 
            className={styles.dateNavigatorCenter}
            onClick={() => {
              const input = document.getElementById('hiddenDatePickerInput');
              if (input) {
                if (input.showPicker) input.showPicker();
                else input.click();
              }
            }}
            title="Tocar para elegir fecha en el calendario"
          >
            <span className={styles.dateNavigatorText}>
              {viewMode === 'day' ? getSelectedDayName() : viewMode === 'month' ? getMonthName() : getWeekRangeName()}
            </span>
          </div>
          <button onClick={handleNext} className={styles.navArrowBtn} title="Siguiente">
            ›
          </button>

          <input 
            id="hiddenDatePickerInput"
            type="date"
            value={selectedDate ? toYYYYMMDD(selectedDate) : ''}
            onChange={handleDateChange}
            style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }}
          />
        </div>

        {/* Selector de Box / Doble Agenda Paralela (Fase 3) */}
        {boxes.filter(b => b.activo !== false).length > 0 && currentUserRole !== 'OPERADOR' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '4px', maxWidth: '100%' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
              📦 Box:
            </span>
            <button
              type="button"
              onClick={() => setSelectedBoxId('ALL')}
              style={{
                padding: '6px 14px',
                borderRadius: '20px',
                border: selectedBoxId === 'ALL' ? '2px solid #7a1f1e' : '1px solid #cbd5e1',
                backgroundColor: selectedBoxId === 'ALL' ? '#7a1f1e' : '#ffffff',
                color: selectedBoxId === 'ALL' ? '#ffffff' : '#334155',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: selectedBoxId === 'ALL' ? '0 2px 6px rgba(122, 31, 30, 0.2)' : 'none'
              }}
            >
              <span>🌐</span>
              <span>Todos</span>
            </button>

            {boxes.filter(b => b.activo !== false).map(b => {
              const isSelected = selectedBoxId === b.id;
              const boxColor = b.color || '#7a1f1e';
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBoxId(b.id)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    border: isSelected ? `2px solid ${boxColor}` : '1px solid #cbd5e1',
                    backgroundColor: isSelected ? boxColor : '#ffffff',
                    color: isSelected ? '#ffffff' : '#334155',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: isSelected ? `0 2px 6px ${boxColor}33` : 'none'
                  }}
                >
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: isSelected ? '#ffffff' : boxColor }} />
                  <span>{b.nombre}</span>
                  {b.esPrincipal && <span style={{ opacity: 0.85, fontSize: '0.72rem' }}>⭐</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* Selector de Operador / Multioperador (D-137) */}
        {operadores.length > 0 && currentUserRole !== 'OPERADOR' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '4px', maxWidth: '100%', marginTop: '6px' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
              👤 Operador:
            </span>
            <button
              type="button"
              onClick={() => setSelectedOperadorId('ALL')}
              style={{
                padding: '6px 14px',
                borderRadius: '20px',
                border: selectedOperadorId === 'ALL' ? '2px solid #b45309' : '1px solid #cbd5e1',
                backgroundColor: selectedOperadorId === 'ALL' ? '#b45309' : '#ffffff',
                color: selectedOperadorId === 'ALL' ? '#ffffff' : '#334155',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: selectedOperadorId === 'ALL' ? '0 2px 6px rgba(180, 83, 9, 0.2)' : 'none'
              }}
            >
              <span>👥</span>
              <span>Todos</span>
            </button>

            {operadores.filter(op => op.activo !== false).map(op => {
              const isSelected = selectedOperadorId === op.id;
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setSelectedOperadorId(op.id)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    border: isSelected ? '2px solid #d97706' : '1px solid #cbd5e1',
                    backgroundColor: isSelected ? '#d97706' : '#ffffff',
                    color: isSelected ? '#ffffff' : '#334155',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: isSelected ? '0 2px 6px rgba(217, 119, 6, 0.25)' : 'none'
                  }}
                >
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: isSelected ? '#ffffff' : '#d97706' }} />
                  <span>{op.nombre}</span>
                  {op.rol === 'ADMIN' && <span style={{ opacity: 0.9, fontSize: '0.72rem' }}>⭐</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* Fila 4: Botones de Acción (+ Nuevo Turno, Bloquear | Cancelados, Imprimir) */}
        <div className={styles.agendaActionsRow}>
          {currentUserRole !== 'OPERADOR' && (
            <>
              <button 
                onClick={() => {
                  setIsNextScheduling(false);
                  const defaultOpId = (selectedOperadorId && selectedOperadorId !== 'ALL')
                    ? selectedOperadorId
                    : (lastTurnoAssignment.current.operadorId || (operadores[0]?.id || ''));
                  const chosenOpObj = operadores.find(op => op.id === defaultOpId);
                  const activeBoxesList = boxes.filter(b => b.activo !== false);
                  const opDefaultBoxActive = chosenOpObj?.boxPredeterminadoId && activeBoxesList.some(b => b.id === chosenOpObj.boxPredeterminadoId)
                    ? chosenOpObj.boxPredeterminadoId
                    : null;
                  const lastBoxActive = lastTurnoAssignment.current.boxId && activeBoxesList.some(b => b.id === lastTurnoAssignment.current.boxId)
                    ? lastTurnoAssignment.current.boxId
                    : null;
                  const defaultBoxId = opDefaultBoxActive
                    || ((selectedBoxId && selectedBoxId !== 'ALL' && activeBoxesList.some(b => b.id === selectedBoxId)) ? selectedBoxId : null)
                    || lastBoxActive
                    || activeBoxesList.find(b => b.esPrincipal)?.id
                    || (activeBoxesList[0]?.id || '');
                  setNewTurno({
                    nombreCompleto: '',
                    nombre: '',
                    apellido: '',
                    whatsapp: '',
                    email: '',
                    dni: '',
                    fechaStr: selectedDate ? toYYYYMMDD(selectedDate) : toYYYYMMDD(new Date()),
                    horaInicio: config.alta_turno_work_start || config.work_start,
                    horaFin: addMinutesToTime(config.alta_turno_work_start || config.work_start, 30),
                    selectedZoneIds: [],
                    valorTotal: '',
                    valorSeña: '',
                    descuentoTipo: 'NINGUNO',
                    descuentoValor: '',
                    bonificacion: 0,
                    estado: 'SEÑADO',
                    observaciones: '',
                    clienteId: null,
                    operadorId: defaultOpId,
                    boxId: defaultBoxId,
                    comisionUsuarioId: '',
                    comisionPorcentaje: 0,
                    comisionGestion: '',
                    metodoPago: 'TRANSFERENCIA'
                  });
                  setIsNewOpen(true);
                }} 
                className={styles.btnActionNuevoTurno}
              >
                + Nuevo turno
              </button>

              <button 
                onClick={() => {
                  setBlockForm({
                    id: null,
                    fechaStr: selectedDate ? toYYYYMMDD(selectedDate) : toYYYYMMDD(new Date()),
                    horaInicio: '10:00',
                    horaFin: '11:00',
                    motivo: '',
                    esDiaCompleto: false,
                    boxId: selectedBoxId !== 'ALL' ? selectedBoxId : ''
                  });
                  setIsBlockModalOpen(true);
                }} 
                className={styles.btnActionBloquear}
              >
                ⊘ Bloquear
              </button>
            </>
          )}

          <div className={styles.actionsDivider} />

          {/* Toggle Ver / Ocultar Cancelados (Lógica invertida a pedido de Luciano) */}
          <button 
            onClick={() => setShowCancelled(!showCancelled)}
            className={`${styles.btnActionCancelados} ${showCancelled ? styles.btnActionCanceladosActive : ''}`}
            title={showCancelled ? "Ocultar turnos cancelados" : "Ver turnos cancelados"}
          >
            {showCancelled ? '🙈 Ocultar cancelados' : '👁️ Ver cancelados'}
          </button>

          {/* Botón Imprimir Icono */}
          <button 
            onClick={() => {
              if (selectedDate) {
                const dateStr = toYYYYMMDD(selectedDate);
                window.open(`/admin/agenda/imprimir?fecha=${dateStr}`, '_blank');
              }
            }} 
            className={styles.btnActionImprimir}
            title="Imprimir hoja de turnos del día"
          >
            🖨️
          </button>
        </div>
      </div>

      {/* Week/Day Calendar Grid */}
      {/* Week/Day/Month Calendar Grid */}
      <div 
        ref={calendarRef} 
        className={`${styles.calendarContainer} ${viewMode === 'day' ? styles.calendarContainerDayView : ''}`} 
        style={viewMode === 'month' ? { height: 'auto', minHeight: 'auto', overflowX: 'visible' } : {}}
      >
        {viewMode === 'month' ? (() => {
          const activeMonthDayNums = (config.work_days || '1,2,3,4,5,6')
            .split(',')
            .map(s => parseInt(s.trim(), 10))
            .filter(n => !isNaN(n) && n >= 1 && n <= 7);
          const effectiveMonthDays = activeMonthDayNums.length > 0 ? activeMonthDayNums : [1, 2, 3, 4, 5, 6];
          effectiveMonthDays.sort((a, b) => a - b);
          const dayLabelsMap = { 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie', 6: 'Sáb', 7: 'Dom' };

          return (
            <>
              {/* Month Header */}
              <div className={styles.monthGridHeader} style={{ gridTemplateColumns: `repeat(${effectiveMonthDays.length}, 1fr)` }}>
                {effectiveMonthDays.map(num => (
                  <div key={num} className={styles.monthHeaderCell}>{dayLabelsMap[num]}</div>
                ))}
              </div>
              
              {/* Month Body Grid */}
              <div className={styles.monthGrid} style={{ gridTemplateColumns: `repeat(${effectiveMonthDays.length}, 1fr)` }}>
                {getMonthGridDates(selectedDate, effectiveMonthDays).map((date, idx) => {
                const dateStr = toYYYYMMDD(date);
                const isToday = new Date().toDateString() === date.toDateString();
                const isOutsideMonth = date.getMonth() !== selectedDate.getMonth();
                
                const today = new Date();
                today.setHours(0,0,0,0);
                const cellDate = new Date(date);
                cellDate.setHours(0,0,0,0);
                const isPast = cellDate < today;

                const dayAppointments = visibleAppointments.filter(app => {
                  const appDateStr = getAppDateStr(app.fecha);
                  if (appDateStr !== dateStr) return false;
                  if (!showCancelled && app.estado === 'CANCELADO') return false;
                  return true;
                });
                const dayBloqueos = bloqueos.filter(b => getAppDateStr(b.fecha) === dateStr);

                return (
                  <div 
                    key={idx} 
                    className={`${styles.monthDayCell} ${isOutsideMonth ? styles.monthDayOutside : ''} ${isPast ? styles.monthDayPast : ''}`}
                    onClick={() => {
                      setSelectedDate(date);
                      setViewMode('day');
                    }}
                  >
                    <span className={`${styles.monthDayNumber} ${isToday ? styles.monthDayNumberToday : ''}`}>
                      {date.getDate()}
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px', width: '100%', overflow: 'hidden' }}>
                      {dayBloqueos.map(b => {
                        const blockColor = b.color || (b.tipo === 'FIJO' ? '#dc2626' : (b.tipo === 'MOVIL' ? '#d97706' : '#2563eb'));
                        return (
                          <div
                            key={`mb-${b.id}`}
                            className={`${styles.monthAppBlock} ${styles.stateBloqueado}`}
                            title={`🔒 ${b.motivo || 'Bloqueo'}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setBlockForm({
                                id: b.id,
                                fechaStr: getAppDateStr(b.fecha),
                                horaInicio: b.horaInicio,
                                horaFin: b.horaFin,
                                motivo: b.motivo || '',
                                esDiaCompleto: b.esDiaCompleto,
                                tipo: b.tipo || 'UNICO',
                                color: blockColor
                              });
                              setIsBlockModalOpen(true);
                            }}
                            style={{
                              fontSize: '0.68rem',
                              padding: '2px 4px',
                              borderRadius: '4px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              cursor: 'pointer',
                              fontWeight: 700,
                              lineHeight: '1.2',
                              color: blockColor,
                              border: `1px dashed ${blockColor}`,
                              backgroundColor: '#262626'
                            }}
                          >
                            🔒 {b.esDiaCompleto ? 'DÍA BLOQUEADO' : `${b.horaInicio} ${b.motivo || 'Bloqueo'}`}
                          </div>
                        );
                      })}
                      {dayAppointments.slice(0, 4).map(app => {
                        let zonasText = '';
                        try {
                          const zonesArray = JSON.parse(app.zonas);
                          zonasText = zonesArray.map(z => z.nombre).join(', ');
                        } catch (e) {
                          zonasText = app.zonas;
                        }
                        
                        return (
                          <div
                            key={app.id}
                            id={`agenda-turno-${app.id}`}
                            className={`${styles.monthAppBlock} ${getStatusBlockClass(app.estado)}`}
                            title={`${app.horaInicio} - ${app.cliente?.nombreCompleto || 'Bloqueo'}: ${zonasText}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              captureAgendaScroll(app.id);
                              openTurnoDetails(app);
                            }}
                            style={{
                              fontSize: '0.7rem',
                              padding: '2px 4px',
                              borderRadius: '4px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              cursor: 'pointer',
                              fontWeight: 600,
                              lineHeight: '1.2'
                            }}
                          >
                            {app.horaInicio} {app.cliente?.nombreCompleto || 'Bloqueo'}
                          </div>
                        );
                      })}
                      {dayAppointments.length > 4 && (
                        <div style={{ fontSize: '0.65rem', color: 'var(--color-gold)', textAlign: 'center', fontWeight: 'bold' }}>
                          + {dayAppointments.length - 4} más
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ); })() : viewMode === 'day' ? (
          /* VISTA DIARIA ESTILO NEOCITA */
          <div className={styles.neocitaDayContainer}>
            {(() => {
              const dateStr = selectedDate ? toYYYYMMDD(selectedDate) : '';
              const dayApps = visibleAppointments.filter(app => {
                if (getAppDateStr(app.fecha) !== dateStr) return false;
                if (!showCancelled && app.estado === 'CANCELADO') return false;
                return true;
              });
              const dayBloqueos = bloqueos.filter(b => {
                if (getAppDateStr(b.fecha) !== dateStr) return false;
                if (selectedBoxId && selectedBoxId !== 'ALL') {
                  if (b.boxId && b.boxId !== selectedBoxId) return false;
                }
                return true;
              });

              const isFilteredView = (selectedBoxId && selectedBoxId !== 'ALL') || (selectedOperadorId && selectedOperadorId !== 'ALL');

              const totalRevenue = !isFilteredView && daySenas?.totalRevenue !== undefined
                ? Number(daySenas.totalRevenue)
                : dayApps.filter(a => a.estado !== 'CANCELADO' && a.estado !== 'NO_ASISTIO').reduce((sum, a) => sum + Number(getUpdatedTurnoPrices(a).valorTotal || a.valorTotal || 0), 0);

              const totalSenas = dayApps.filter(a => a.estado !== 'CANCELADO' && a.estado !== 'NO_ASISTIO').reduce((sum, a) => sum + Number(a.valorSeña || 0), 0);
              const totalSaldos = Math.max(0, totalRevenue - totalSenas);
              const dayNameLong = selectedDate ? selectedDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';

              // Cálculo de ingreso neto: dinero real de caja de la jornada (Gonzalo Rule of Cashflow, alineado 100% con Ganancia Neta de Estadísticas)
              // 1) Saldos cobrados de turnos REALIZADOS en el día (valorTotal - seña previa; sincronizado con servidor y estadísticas)
              const turnosRealizados = dayApps.filter(app => app.estado === 'REALIZADO');
              const totalSaldosRealizados = !isFilteredView && daySenas?.totalSaldosRealizados !== undefined
                ? Number(daySenas.totalSaldosRealizados)
                : turnosRealizados.reduce((sum, a) => {
                    const saldo = Math.max(0, Number(a.valorTotal || 0) - Number(a.valorSeña || 0));
                    return sum + saldo;
                  }, 0);

              // 2) Dinero a favor cobrado en turnos realizados hoy (D-157, D-186)
              // Excluye remanente de seña excedente anterior porque no es dinero fresco cobrado hoy (Regla Agustín Di Nubila)
              const totalDineroAFavorHoy = !isFilteredView && daySenas?.totalDineroAFavor !== undefined
                ? Number(daySenas.totalDineroAFavor)
                : turnosRealizados.reduce((sum, a) => {
                    const senaExcedente = Math.max(0, Number(a.valorSeña || 0) - Number(a.valorTotal || 0));
                    return sum + Math.max(0, Number(a.dineroAFavor || 0) - senaExcedente);
                  }, 0);

              // 3) Señas cobradas en este día (respetando filtros de Box y Operador - D-192)
              const filteredSenasTurnos = isFilteredView
                ? (daySenas?.turnos || []).filter(t => {
                    if (selectedBoxId && selectedBoxId !== 'ALL' && t.boxId !== selectedBoxId) return false;
                    if (selectedOperadorId && selectedOperadorId !== 'ALL' && t.operadorId !== selectedOperadorId) return false;
                    return true;
                  })
                : (daySenas?.turnos || []);

              const totalSenasCobradasHoy = !isFilteredView && daySenas?.totalSenas !== undefined
                ? Number(daySenas.totalSenas)
                : filteredSenasTurnos.reduce((sum, t) => sum + Number(t.valorSeña || 0), 0);

              // 4) Ingreso neto total de caja = Saldos + Dinero a favor + Señas
              const ingresoNeto = !isFilteredView && daySenas?.ingresoNeto !== undefined
                ? Number(daySenas.ingresoNeto)
                : (totalSaldosRealizados + totalDineroAFavorHoy + totalSenasCobradasHoy);

              // 5) Desglose Efectivo vs Transferencia (siempre calculado incluso con filtro de Box u Operador - D-192)
              let totalEfectivoDia = 0;
              let totalTransferenciaDia = 0;
              if (!isFilteredView && daySenas?.totalEfectivo !== undefined && daySenas?.totalTransferencia !== undefined) {
                totalEfectivoDia = Number(daySenas.totalEfectivo);
                totalTransferenciaDia = Number(daySenas.totalTransferencia);
              } else {
                // a) Saldos y dinero a favor fresco de turnos realizados filtrados
                turnosRealizados.forEach(a => {
                  const vTotal = Number(a.valorTotal || 0);
                  const vSena = Number(a.valorSeña || 0);
                  const senaExcedente = Math.max(0, vSena - vTotal);
                  const dineroAFavorFresco = Math.max(0, Number(a.dineroAFavor || 0) - senaExcedente);
                  const saldoCobrado = Math.max(0, vTotal - vSena) + dineroAFavorFresco;
                  const metodo = String(a.metodoPago || '').toUpperCase();
                  if (metodo === 'AMBOS') {
                    const ef = Math.max(0, Number(a.montoEfectivo || 0));
                    const tr = Math.max(0, Number(a.montoTransferencia || 0));
                    if (ef + tr > 0) {
                      const efCobrado = Math.min(saldoCobrado, ef > 0 ? ef : Math.max(0, saldoCobrado - tr));
                      const trCobrado = Math.max(0, saldoCobrado - efCobrado);
                      totalEfectivoDia += efCobrado;
                      totalTransferenciaDia += trCobrado;
                    } else {
                      const mitad = Math.round(saldoCobrado / 2);
                      totalEfectivoDia += mitad;
                      totalTransferenciaDia += (saldoCobrado - mitad);
                    }
                  } else if (metodo === 'EFECTIVO') {
                    totalEfectivoDia += saldoCobrado;
                  } else {
                    totalTransferenciaDia += saldoCobrado;
                  }
                });
                // b) Señas cobradas hoy correspondientes a los turnos filtrados
                filteredSenasTurnos.forEach(t => {
                  const seña = Math.max(0, Number(t.valorSeña || 0));
                  const metodo = String(t.metodoPago || '').toUpperCase();
                  if (metodo === 'AMBOS') {
                    const ef = Math.max(0, Number(t.montoEfectivo || 0));
                    const tr = Math.max(0, Number(t.montoTransferencia || 0));
                    if (ef + tr > 0) {
                      const efSena = Math.min(seña, ef > 0 ? ef : Math.max(0, seña - tr));
                      const trSena = Math.max(0, seña - efSena);
                      totalEfectivoDia += efSena;
                      totalTransferenciaDia += trSena;
                    } else {
                      totalTransferenciaDia += seña;
                    }
                  } else if (metodo === 'EFECTIVO') {
                    totalEfectivoDia += seña;
                  } else {
                    totalTransferenciaDia += seña;
                  }
                });
              }

              // Liquidación de Operadores (Desde primer turno hasta último turno con su etiqueta)
              const activeDayApps = dayApps.filter(a => a.estado !== 'CANCELADO');
              const opMap = {};

              activeDayApps.forEach(app => {
                const opId = app.operadorId;
                if (!opId) return;
                if (!opMap[opId]) {
                  const opInfo = operadores.find(o => o.id === opId) || app.operador || { id: opId, nombre: 'Operador' };
                  opMap[opId] = {
                    id: opId,
                    nombre: opInfo.nombre || 'Operador',
                    rol: opInfo.rol || 'OPERADOR',
                    comisionTipo: opInfo.comisionTipo === 'POR_DIA' ? 'POR_HORA' : (opInfo.comisionTipo || 'POR_HORA'),
                    comisionValor: Number(opInfo.comisionValor || 0),
                    turnos: []
                  };
                }
                opMap[opId].turnos.push(app);
              });

              const opPayouts = Object.values(opMap).map(op => {
                const sortedTurnos = [...op.turnos].sort((a, b) => timeToMinutes(a.horaInicio) - timeToMinutes(b.horaInicio));
                const firstTurno = sortedTurnos[0];
                const lastTurno = sortedTurnos[sortedTurnos.length - 1];

                const startMin = Math.min(...sortedTurnos.map(t => timeToMinutes(t.horaInicio)));
                const endMin = Math.max(...sortedTurnos.map(t => timeToMinutes(t.horaFin)));
                const totalMin = Math.max(0, endMin - startMin);
                const hoursInt = Math.floor(totalMin / 60);
                const minsInt = totalMin % 60;
                // Regla de redondeo: si el sobrante es >= 20 min suma 1 hora, si es < 20 min redondea hacia abajo
                const horasRedondeadas = minsInt >= 20 ? hoursInt + 1 : hoursInt;

                let montoPagar = 0;
                if (op.comisionTipo === 'POR_HORA' || op.comisionTipo === 'POR_DIA') {
                  montoPagar = Math.round(horasRedondeadas * op.comisionValor);
                } else if (op.comisionTipo === 'POR_TURNO') {
                  montoPagar = sortedTurnos.length * op.comisionValor;
                } else if (op.comisionTipo === 'PORCENTAJE') {
                  const facturado = sortedTurnos.reduce((s, t) => s + Number(t.valorTotal || 0), 0);
                  montoPagar = Math.round(facturado * (op.comisionValor / 100));
                }

                let durationFormatted = '';
                if (hoursInt > 0 && minsInt > 0) {
                  durationFormatted = `${hoursInt}h ${minsInt}m ➔ ${horasRedondeadas} hs`;
                } else if (hoursInt > 0) {
                  durationFormatted = `${hoursInt} hs`;
                } else {
                  durationFormatted = `${minsInt}m ➔ ${horasRedondeadas} hs`;
                }

                return {
                  ...op,
                  startStr: firstTurno.horaInicio,
                  endStr: lastTurno.horaFin,
                  totalMin,
                  totalHours: horasRedondeadas,
                  durationFormatted,
                  montoPagar,
                  turnosCount: sortedTurnos.length
                };
              });

              const payableOperators = opPayouts.filter(p => p.rol === 'OPERADOR' || p.comisionValor > 0);
              const totalPagarOperadores = payableOperators.reduce((sum, p) => sum + p.montoPagar, 0);

              return (
                <>
                  <div className={styles.neocitaDayHeaderCard}>
                    <div className={styles.dayCardTitleRow}>
                      <span className={styles.dayCardTitleText}>📅 {dayNameLong}</span>
                    </div>
                    <div className={styles.dayCardBodyRow}>
                      <div className={styles.dayCardLeftCol}>
                        <span className={styles.dayCardTurnosCount}>
                          {dayApps.length} turnos agendados
                        </span>
                        {dayBloqueos.length > 0 && (
                          <span className={styles.dayCardBloqueosCount}>
                            • {dayBloqueos.length} bloqueos
                          </span>
                        )}
                      </div>

                      {currentUserRole !== 'OPERADOR' && (
                        <>
                          <div className={styles.dayCardDivider} />
                          <div className={styles.dayCardRightCol}>
                            <div className={styles.dayCardStatItem}>
                              <span className={styles.dayCardStatLabel}>Ingreso del día</span>
                              <span className={styles.dayCardStatValGold}>${totalRevenue.toLocaleString('es-AR')}</span>
                            </div>
                            <div className={styles.dayCardStatItem}>
                              <span className={styles.dayCardStatLabel}>Ingreso neto</span>
                              <span className={styles.dayCardStatValGreen}>${ingresoNeto.toLocaleString('es-AR')}</span>
                              {(ingresoNeto > 0 || totalEfectivoDia > 0 || totalTransferenciaDia > 0) && (
                                <span style={{
                                  fontSize: '0.82rem',
                                  color: '#15803d',
                                  fontWeight: 700,
                                  whiteSpace: 'nowrap',
                                  marginTop: '2px'
                                }}>
                                  (${totalEfectivoDia.toLocaleString('es-AR')} efectivo + ${totalTransferenciaDia.toLocaleString('es-AR')} transferencia)
                                </span>
                              )}
                            </div>
                            {totalPagarOperadores > 0 && (
                              <div className={styles.dayCardStatItem} style={{ marginTop: '0.2rem' }}>
                                <span className={styles.dayCardStatLabel} style={{ color: '#2563eb' }}>A Pagar Operadores</span>
                                <span style={{ fontWeight: 800, color: '#2563eb', fontSize: '1rem' }}>-${totalPagarOperadores.toLocaleString('es-AR')}</span>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Bloque Informativo de Señas Cobradas en la Fecha: Solo Nuevos Turnos (D-138) */}
                  {currentUserRole !== 'OPERADOR' && (() => {
                    const nuevosTurnos = daySenas?.turnosNuevos || (daySenas?.turnos || []).filter(s => !s.esTurnoSiguiente);
                    const totalNuevos = daySenas?.totalSenasNuevos ?? nuevosTurnos.reduce((a, b) => a + Number(b.valorSeña || 0), 0);

                    // Si no hay nuevos turnos (todos fueron turno siguiente de clientes ya presentes hoy), no ocupa espacio
                    if (nuevosTurnos.length === 0) return null;

                    return (
                      <div style={{
                        marginBottom: '1rem',
                        padding: '0.65rem 0.9rem',
                        backgroundColor: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        borderRadius: '12px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                      }}>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          color: '#166534',
                          marginBottom: '0.4rem'
                        }}>
                          <span>
                            💵 Señas de Nuevos Turnos ({nuevosTurnos.length}):
                          </span>
                          <span style={{ fontSize: '0.92rem', color: '#15803d', fontWeight: 800 }}>
                            +${totalNuevos.toLocaleString('es-AR')}
                          </span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                          {nuevosTurnos.map(s => {
                            const fechaTurnoStr = s.fecha
                              ? new Date(s.fecha).toLocaleDateString('es-AR', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  timeZone: 'UTC'
                                })
                              : '';
                            return (
                              <div
                                key={s.id}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  padding: '0.35rem 0.6rem',
                                  backgroundColor: 'rgba(255, 255, 255, 0.85)',
                                  borderRadius: '8px',
                                  border: '1px solid rgba(187, 247, 208, 0.7)',
                                  fontSize: '0.78rem'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                  <span style={{ fontWeight: 700, color: '#14532d' }}>
                                    {s.cliente?.nombreCompleto || 'Cliente'}
                                  </span>
                                  <span style={{
                                    fontSize: '0.72rem',
                                    color: '#374151',
                                    backgroundColor: '#e5e7eb',
                                    padding: '1px 6px',
                                    borderRadius: '4px'
                                  }}>
                                    📅 Turno: {fechaTurnoStr} {s.horaInicio} hs
                                  </span>
                                </div>
                                <span style={{ fontWeight: 800, color: '#15803d', whiteSpace: 'nowrap', marginLeft: '0.5rem' }}>
                                  +${Number(s.valorSeña || 0).toLocaleString('es-AR')}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Bloque Informativo de Liquidación de Operadores para Administrador */}
                  {currentUserRole !== 'OPERADOR' && payableOperators.length > 0 && (
                    <div style={{
                      marginBottom: '1rem',
                      padding: '0.65rem 0.9rem',
                      backgroundColor: 'rgba(96, 165, 250, 0.08)',
                      border: '1px solid rgba(96, 165, 250, 0.25)',
                      borderRadius: '10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                      boxSizing: 'border-box',
                      width: '100%'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#60a5fa', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          ✂️ Liquidación de Operadores (Permanencia del Día):
                        </span>
                        {totalPagarOperadores > 0 && (
                          <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#22c55e' }}>
                            Total a pagar: ${totalPagarOperadores.toLocaleString('es-AR')}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {payableOperators.map(p => (
                          <div 
                            key={p.id}
                            style={{
                              backgroundColor: 'rgba(255, 255, 255, 0.05)',
                              border: '1px solid rgba(255, 255, 255, 0.12)',
                              borderRadius: '6px',
                              padding: '0.35rem 0.65rem',
                              fontSize: '0.78rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.45rem',
                              flexWrap: 'wrap'
                            }}
                          >
                            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>👤 {p.nombre}:</span>
                            <span style={{ color: 'var(--text-secondary)' }}>
                              {p.startStr} a {p.endStr} ({p.durationFormatted}) • {p.turnosCount} turno{p.turnosCount === 1 ? '' : 's'}
                            </span>
                            <span style={{ fontWeight: 800, color: '#22c55e' }}>
                              ➔ ${p.montoPagar.toLocaleString('es-AR')}
                            </span>
                            {p.comisionValor > 0 && (
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                                ({p.comisionTipo === 'POR_HORA' || p.comisionTipo === 'POR_DIA' ? `$${p.comisionValor.toLocaleString('es-AR')}/h` : p.comisionTipo === 'PORCENTAJE' ? `${p.comisionValor}%` : `$${p.comisionValor.toLocaleString('es-AR')}/turno`})
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {dayApps.length === 0 && dayBloqueos.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem 1.5rem', backgroundColor: 'var(--bg-card)', border: '1px dashed var(--border-color)', borderRadius: '12px' }}>
                      <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                        No hay turnos ni bloqueos agendados para este día.
                      </p>
                      {currentUserRole !== 'OPERADOR' && (
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => {
                              setIsNextScheduling(false);
                              setNewTurno({
                                nombreCompleto: '', nombre: '', apellido: '', whatsapp: '', email: '', dni: '',
                                fechaStr: dateStr, horaInicio: config.alta_turno_work_start || config.work_start, horaFin: addMinutesToTime(config.alta_turno_work_start || config.work_start, 30),
                                selectedZoneIds: [], valorTotal: '', valorSeña: '', descuentoTipo: 'NINGUNO', descuentoValor: '',
                                bonificacion: 0, estado: 'SEÑADO', observaciones: '', clienteId: null, operadorId: '', comisionUsuarioId: '', comisionPorcentaje: 0, comisionGestion: '', metodoPago: 'TRANSFERENCIA'
                              });
                              setIsNewOpen(true);
                            }}
                            className="btn btn-primary"
                          >
                            + Agendar Turno
                          </button>
                          <button
                            onClick={() => {
                              setBlockForm({ id: null, fechaStr: dateStr, horaInicio: '10:00', horaFin: '11:00', motivo: '', esDiaCompleto: false });
                              setIsBlockModalOpen(true);
                            }}
                            className="btn btn-secondary"
                            style={{ border: '1px solid #f59e0b', color: '#f59e0b' }}
                          >
                            🚫 Bloquear Horario
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      {(() => {
                        const sortedEvents = [
                          ...dayApps.map(app => ({
                            type: 'turno',
                            item: app,
                            startMin: timeToMinutes(app.horaInicio),
                            endMin: timeToMinutes(app.horaFin)
                          })),
                          ...dayBloqueos.map(b => ({
                            type: 'bloqueo',
                            item: b,
                            startMin: timeToMinutes(b.horaInicio),
                            endMin: timeToMinutes(b.horaFin)
                          }))
                        ].sort((a, b) => a.startMin - b.startMin);

                        // Build combined list inserting free gap slots between consecutive appointments/blockades
                        const combined = [];
                        for (let i = 0; i < sortedEvents.length; i++) {
                          const current = sortedEvents[i];
                          combined.push(current);

                          if (i < sortedEvents.length - 1) {
                            const next = sortedEvents[i + 1];
                            const gapMin = next.startMin - current.endMin;
                            if (gapMin >= 10) {
                              combined.push({
                                type: 'free_slot',
                                startMin: current.endMin,
                                endMin: next.startMin,
                                duration: gapMin
                              });
                            }
                          }
                        }

                        return combined.map((entry, idx) => {
                          if (entry.type === 'free_slot') {
                            const gap = entry;
                            const startH = Math.floor(gap.startMin / 60).toString().padStart(2, '0');
                            const startM = (gap.startMin % 60).toString().padStart(2, '0');
                            const endH = Math.floor(gap.endMin / 60).toString().padStart(2, '0');
                            const endM = (gap.endMin % 60).toString().padStart(2, '0');
                            const startTimeStr = `${startH}:${startM}`;
                            const endTimeStr = `${endH}:${endM}`;
                            const durationText = gap.duration >= 60
                              ? `${Math.floor(gap.duration / 60)}h${gap.duration % 60 > 0 ? ` ${gap.duration % 60}m` : ''}`
                              : `${gap.duration} min`;

                            return (
                              <div
                                key={`gap-${gap.startMin}-${gap.endMin}-${idx}`}
                                onClick={currentUserRole === 'OPERADOR' ? undefined : () => {
                                  setIsNextScheduling(false);
                                  setNewTurno({
                                    nombreCompleto: '',
                                    nombre: '',
                                    apellido: '',
                                    whatsapp: '',
                                    email: '',
                                    dni: '',
                                    fechaStr: dateStr,
                                    horaInicio: startTimeStr,
                                    horaFin: endTimeStr,
                                    autoHoraFin: endTimeStr,
                                    selectedZoneIds: [],
                                    valorTotal: '',
                                    valorSeña: '',
                                    descuentoTipo: 'NINGUNO',
                                    descuentoValor: '',
                                    bonificacion: 0,
                                    estado: 'SEÑADO',
                                    observaciones: '',
                                    clienteId: null,
                                    operadorId: '',
                                    comisionUsuarioId: '',
                                    comisionPorcentaje: 0,
                                    comisionGestion: '',
                                    metodoPago: 'TRANSFERENCIA'
                                  });
                                  setIsNewOpen(true);
                                }}
                                className={styles.neocitaFreeSlot}
                                style={{
                                  cursor: currentUserRole === 'OPERADOR' ? 'default' : 'pointer',
                                  backgroundColor: '#ffffff'
                                }}
                                title={currentUserRole === 'OPERADOR' ? 'Espacio libre' : 'Espacio libre: haz clic para agendar un turno en este horario'}
                              >
                                {/* Renglón 1: Horario libre destacado y duración */}
                                <div className={styles.neocitaFreeSlotRowTop}>
                                  <div className={styles.neocitaFreeSlotTime}>
                                    <span style={{ fontSize: '0.85rem' }}>🟢</span>
                                    <span>Libre: {startTimeStr} a {endTimeStr} hs</span>
                                  </div>
                                  <span className={styles.neocitaFreeSlotDuration}>
                                    ⏱️ {durationText}
                                  </span>
                                </div>

                                {/* Renglón 2: Estado secundario y botón de acción */}
                                <div className={styles.neocitaFreeSlotRowBottom}>
                                  <span className={styles.neocitaFreeSlotLabel}>
                                    Disponible para agendar
                                  </span>
                                  {currentUserRole !== 'OPERADOR' && (
                                    <span className={styles.neocitaFreeSlotAction}>
                                      + Agendar
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          }

                          if (entry.type === 'bloqueo') {
                            const b = entry.item;
                            const blockColor = b.color || (b.tipo === 'FIJO' ? '#dc2626' : (b.tipo === 'MOVIL' ? '#d97706' : '#2563eb'));
                            const tipoLabel = b.tipo === 'FIJO' ? '🔴 FERIADO FIJO' : (b.tipo === 'MOVIL' ? '🟠 FERIADO MÓVIL' : '🔒 BLOQUEO');
                            return (
                              <div
                                key={`b-${b.id}`}
                                className={`${styles.neocitaCard} ${styles.neocitaBlockCard}`}
                                style={{ borderLeft: `5px solid ${blockColor}` }}
                                onClick={() => {
                                  setBlockForm({
                                    id: b.id,
                                    fechaStr: getAppDateStr(b.fecha),
                                    horaInicio: b.horaInicio,
                                    horaFin: b.horaFin,
                                    motivo: b.motivo || '',
                                    esDiaCompleto: b.esDiaCompleto,
                                    tipo: b.tipo || 'UNICO',
                                    color: blockColor
                                  });
                                  setIsBlockModalOpen(true);
                                }}
                              >
                                <div className={styles.neocitaTimeCol} style={{ backgroundColor: `${blockColor}15`, borderColor: `${blockColor}40` }}>
                                  <span className={styles.neocitaTimeRange} style={{ color: blockColor }}>
                                    {b.esDiaCompleto ? 'DÍA COMPLETO' : `${b.horaInicio} a ${b.horaFin}`}
                                  </span>
                                  <span className={styles.neocitaDurationBadge} style={{ color: blockColor, borderColor: `${blockColor}60` }}>
                                    {tipoLabel}
                                  </span>
                                </div>
                                <div className={styles.neocitaBody}>
                                  <div className={styles.neocitaTopRow}>
                                    <span className={styles.neocitaClientName} style={{ color: blockColor, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                      🚫 {b.motivo || 'Bloqueo Administrativo'}
                                    </span>
                                    <span style={{ fontSize: '0.78rem', color: blockColor, fontWeight: 600 }}>
                                      Haz clic para editar / desbloquear
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          const app = entry.item;
                          let zonasText = '';
                          try {
                            const zonesArray = JSON.parse(app.zonas);
                            zonasText = zonesArray.map(z => z.nombre).join(', ');
                          } catch (e) {
                            zonasText = app.zonas;
                          }

                          const appStartM = timeToMinutes(app.horaInicio);
                          const appEndM = timeToMinutes(app.horaFin);
                          const realDurationMin = (appEndM > appStartM) ? (appEndM - appStartM) : (app.duracionMinutos || 30);
                          const sessionNumber = getTurnoSessionNumber(app);

                          return (
                            <div
                              key={`t-${app.id}`}
                              id={`agenda-turno-${app.id}`}
                              className={`${styles.neocitaCard} ${getStatusBlockClass(app.estado)}`}
                              onClick={() => {
                                captureAgendaScroll(app.id);
                                openTurnoDetails(app);
                              }}
                            >
                              <div className={styles.neocitaTimeCol}>
                                <span className={styles.neocitaTimeRange}>
                                  {app.horaInicio} - {app.horaFin}
                                </span>
                                <span className={styles.neocitaDurationBadge}>
                                  ⏱️ {realDurationMin} min
                                </span>
                                {sessionNumber !== null && (
                                  <span className={styles.neocitaSessionBadge}>
                                    Sesión {sessionNumber}
                                  </span>
                                )}
                              </div>
                              <div className={styles.neocitaBody}>
                                <div className={styles.neocitaTopRow}>
                                  <span className={styles.neocitaClientName}>
                                    {app.cliente?.nombreCompleto || 'Cliente'}
                                  </span>
                                  <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                    {(() => {
                                      const neocitaBox = app.box || boxes.find(b => b.id === app.boxId);
                                      const neocitaBoxNombre = neocitaBox?.nombre || (app.boxId ? 'Box 1' : null);
                                      const neocitaBoxColor = neocitaBox?.color || '#7a1f1e';
                                      if (!neocitaBoxNombre) return null;
                                      return (
                                        <span
                                          style={{
                                            fontSize: '0.72rem',
                                            padding: '2px 8px',
                                            borderRadius: '10px',
                                            backgroundColor: `${neocitaBoxColor}20`,
                                            color: neocitaBoxColor,
                                            border: `1px solid ${neocitaBoxColor}50`,
                                            fontWeight: 700,
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '4px'
                                          }}
                                        >
                                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: neocitaBoxColor }} />
                                          {neocitaBoxNombre}
                                        </span>
                                      );
                                    })()}
                                    <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '10px', backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', fontWeight: 600 }}>
                                      👤 {app.operador?.nombre || 'Gonzalo'}
                                    </span>
                                    {app.subEstado && (
                                      <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.1)', color: 'var(--color-gold)', fontWeight: 700 }}>
                                        {app.subEstado === 'VA_A_AVISAR' ? '⏳ Va a avisar' : app.subEstado === 'MANTENIMIENTO' ? '🛠️ Mantenimiento' : app.subEstado === 'FINALIZADO' ? '🏁 Finalizó' : app.subEstado}
                                      </span>
                                    )}
                                    <span className={`${styles.monthAppBlock} ${getStatusBlockClass(app.estado)}`} style={{ position: 'static', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
                                      {app.estado}
                                    </span>
                                  </div>
                                </div>

                                <div className={styles.neocitaZones}>
                                  <strong>Zonas:</strong> {zonasText || 'Sin zonas'}
                                </div>

                                {currentUserRole !== 'OPERADOR' && (() => {
                                  const dynAppPrices = getUpdatedTurnoPrices(app);
                                  const cardTotal = dynAppPrices.valorTotal || app.valorTotal || 0;
                                  return (
                                    <div className={styles.neocitaFinancialRow}>
                                      <div className={styles.neocitaFinItem}>
                                        <span style={{ color: 'var(--text-secondary)' }}>Total:</span>
                                        <span style={{ fontWeight: 700, color: 'var(--color-gold)' }}>${Number(cardTotal).toLocaleString('es-AR')}</span>
                                      </div>
                                      {app.descuentoTipo && app.descuentoTipo !== 'NINGUNO' && (
                                        <span style={{ fontSize: '0.72rem', backgroundColor: 'rgba(239, 83, 80, 0.15)', color: '#ef5350', padding: '1px 6px', borderRadius: '4px', fontWeight: 700, marginLeft: 'auto' }}>
                                          🏷️ {app.descuentoTipo === 'PORCENTAJE' ? `${app.descuentoValor}% OFF` : `$${app.descuentoValor} OFF`}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })()}
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        ) : (
          /* VISTA SEMANAL */
          <>
            {/* Days Header */}
            <div
              className={styles.gridHeader}
              style={{
                minWidth: `${Math.max(800, 80 + weekDates.length * 120)}px`,
                gridTemplateColumns: `80px repeat(${weekDates.length || 6}, 1fr)`
              }}
            >
              <div className={`${styles.headerCell} ${styles.timeColHeader}`}>Hora</div>
              {weekDates.map((date, index) => {
                const isToday = new Date().toDateString() === date.toDateString();
                const dayName = date.toLocaleDateString('es-ES', { weekday: 'short' });
                return (
                  <div key={index} className={styles.headerCell}>
                    <span className={styles.dayName}>{dayName}</span>
                    <span className={`${styles.dayNumber} ${isToday ? styles.dayNumberToday : ''}`}>{date.getDate()}</span>
                  </div>
                );
              })}
            </div>

            {/* Scrollable Timeline body */}
            <div
              ref={gridBodyRef}
              className={styles.gridBody}
              style={{
                minWidth: `${Math.max(800, 80 + weekDates.length * 120)}px`,
                gridTemplateColumns: `80px repeat(${weekDates.length || 6}, 1fr)`
              }}
            >
              {/* Time Column */}
              <div className={styles.timeColumn}>
                {timeLabels.map((time, idx) => (
                  <div key={idx} className={styles.timeLabel}>
                    <span className={styles.timeLabelText}>{time}</span>
                  </div>
                ))}
              </div>

              {/* Days Columns */}
              {weekDates.map((date, dayIdx) => {
                const dateStr = toYYYYMMDD(date);
                const dayAppointments = visibleAppointments.filter(app => {
                  const appDateStr = getAppDateStr(app.fecha);
                  if (appDateStr !== dateStr) return false;
                  if (!showCancelled && app.estado === 'CANCELADO') return false;
                  return true;
                });
                const dayBloqueos = bloqueos.filter(b => getAppDateStr(b.fecha) === dateStr);

                return (
                  <div key={dayIdx} className={styles.dayColumn} style={{ height: `${dayColumnHeight}px` }}>
                    {/* Background grid lines for hours */}
                    <div className={styles.gridLines}>
                      {Array.from({ length: endHour - startHour }).map((_, idx) => (
                        <div key={idx} className={styles.gridLineRow}></div>
                      ))}
                    </div>

                    {/* Current Time Indicator Line */}
                    {isToday(date) && nowPosition !== null && (
                      <div className={styles.currentTimeLine} style={{ top: `${nowPosition}px` }}>
                        <div className={styles.currentTimeLineDot}></div>
                      </div>
                    )}

                    {/* Empty slot clicks handlers */}
                    {Array.from({ length: totalHalfHours }).map((_, idx) => {
                      const startMin = WORK_START + idx * 30;
                      const top = idx * 50;
                      return (
                        <div
                          key={idx}
                          className={styles.emptySlotTrigger}
                          style={{ top: `${top}px`, height: '50px' }}
                          onClick={() => handleEmptySlotClick(date, startMin)}
                        ></div>
                      );
                    })}

                    {/* Bloqueos absolute positioning */}
                    {dayBloqueos.map(b => {
                      const blockStyle = b.esDiaCompleto
                        ? {
                            top: '0px',
                            height: `${dayColumnHeight}px`,
                            width: 'calc(100% - 6px)',
                            left: '4px'
                          }
                        : getBlockStyle(b.horaInicio, b.horaFin, { colIdx: 0, totalCols: 1 });
                      const blockColor = b.color || (b.tipo === 'FIJO' ? '#dc2626' : (b.tipo === 'MOVIL' ? '#d97706' : '#2563eb'));
                      return (
                        <div
                          key={`wb-${b.id}`}
                          className={`${styles.appointmentBlock} ${styles.stateBloqueado}`}
                          style={{
                            ...blockStyle,
                            zIndex: 8,
                            borderLeft: `4px solid ${blockColor}`,
                            backgroundColor: '#262626',
                            color: blockColor
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setBlockForm({
                              id: b.id,
                              fechaStr: getAppDateStr(b.fecha),
                              horaInicio: b.horaInicio,
                              horaFin: b.horaFin,
                              motivo: b.motivo || '',
                              esDiaCompleto: b.esDiaCompleto,
                              tipo: b.tipo || 'UNICO',
                              color: blockColor
                            });
                            setIsBlockModalOpen(true);
                          }}
                          title={`🔒 Bloqueo: ${b.motivo || 'Administrativo'}`}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', padding: '3px 4px', height: '100%', overflow: 'hidden' }}>
                            <span style={{ fontWeight: 800, fontSize: '0.78rem', color: '#f59e0b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              🔒 {b.motivo || 'BLOQUEADO'}
                            </span>
                            <span style={{ fontSize: '0.7rem', opacity: 0.9 }}>
                              {b.esDiaCompleto ? 'DÍA COMPLETO' : `${b.horaInicio} - ${b.horaFin}`}
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {/* Appointments blocks absolute positioning */}
                    {(() => {
                      const layoutMap = computeOverlaps(dayAppointments);
                      return dayAppointments.map((app) => {
                        const blockLayout = layoutMap[app.id] || { colIdx: 0, totalCols: 1 };
                        const blockStyle = getBlockStyle(app.horaInicio, app.horaFin, blockLayout);
                        let zonasText = '';
                        try {
                          const zonesArray = JSON.parse(app.zonas);
                          zonasText = zonesArray.map(z => z.nombre).join(', ');
                        } catch (e) {
                          zonasText = app.zonas;
                        }

                        const currentBox = app.box || boxes.find(b => b.id === app.boxId);
                        const boxNombre = currentBox?.nombre || (app.boxId ? 'Box 1' : null);
                        const boxColor = currentBox?.color || '#7a1f1e';

                        return (
                          <div
                            key={app.id}
                            id={`agenda-turno-${app.id}`}
                            className={`${styles.appointmentBlock} ${getStatusBlockClass(app.estado)}`}
                            style={blockStyle}
                            onClick={() => {
                              captureAgendaScroll(app.id);
                              openTurnoDetails(app);
                            }}
                          >
                            {app.duracionMinutos <= 25 ? (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '3px', height: '100%', padding: '0 4px', boxSizing: 'border-box', overflow: 'hidden' }}>
                                <span className={styles.appTitle} style={{ fontSize: '0.72rem', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: '1.1' }}>
                                  {app.cliente?.nombreCompleto || 'Cliente'} <span style={{ opacity: 0.9, fontWeight: '500', fontSize: '0.67rem' }}>({app.horaInicio})</span>
                                </span>
                                {boxNombre && (
                                  <span style={{ fontSize: '0.58rem', fontWeight: 800, padding: '1px 3px', borderRadius: '3px', backgroundColor: `${boxColor}25`, color: boxColor || '#f59e0b', border: `1px solid ${boxColor}50`, flexShrink: 0 }}>
                                    {boxNombre}
                                  </span>
                                )}
                              </div>
                            ) : app.duracionMinutos <= 45 ? (
                              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', padding: '2px 4px', boxSizing: 'border-box', overflow: 'hidden' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                                  <span className={styles.appTitle} style={{ fontSize: '0.78rem', fontWeight: '700', lineHeight: '1.15', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {app.cliente?.nombreCompleto || 'Cliente'}
                                  </span>
                                  {boxNombre && (
                                    <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '1px 4px', borderRadius: '3px', backgroundColor: `${boxColor}25`, color: boxColor || '#f59e0b', border: `1px solid ${boxColor}50` }}>
                                      {boxNombre}
                                    </span>
                                  )}
                                </div>
                                <span className={styles.appTime} style={{ fontSize: '0.7rem', opacity: 0.95, lineHeight: '1.15', marginTop: '1px', fontWeight: '500' }}>
                                  {app.horaInicio} - {app.horaFin}
                                </span>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '3px 4px', boxSizing: 'border-box', overflow: 'hidden' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                                  <span className={styles.appTitle} style={{ fontSize: '0.82rem', fontWeight: '700', lineHeight: '1.2', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {app.cliente?.nombreCompleto || 'Cliente Desconocido'}
                                  </span>
                                  {boxNombre && (
                                    <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '1px 4px', borderRadius: '3px', backgroundColor: `${boxColor}25`, color: boxColor || '#f59e0b', border: `1px solid ${boxColor}50` }}>
                                      {boxNombre}
                                    </span>
                                  )}
                                </div>
                                <span style={{ fontSize: '0.7rem', opacity: 0.85, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', margin: '2px 0' }}>{zonasText}</span>
                                <span className={styles.appTime} style={{ fontSize: '0.72rem', opacity: 0.9, marginTop: 'auto', fontWeight: '500' }}>{app.horaInicio} - {app.horaFin}</span>
                              </div>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* MODAL 1: Appointment Details (Portaled to document.body + flex shell sin sticky ni backdrop-filter - D-196) */}
      {isDetailsOpen && selectedTurno && typeof document !== 'undefined' && createPortal(
        <div
          className={styles.modalOverlay}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              if (isEditing) {
                handleRequestExitEditMode();
              } else {
                triggerSafeCloseDetails(e);
              }
            }
          }}
        >
          <div
            className={`premium-border ${styles.modalContent} ${!isEditing ? styles.modalContentFlexShell : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            {isEditing ? (
              <form onSubmit={handleSaveEditTurno}>
                <div className={styles.modalHeader}>
                  <h3 style={{ fontSize: '1.2rem', color: 'var(--color-gold)' }}>
                    Editar / Reprogramar Turno
                  </h3>
                  <button
                    type="button"
                    onTouchEnd={(e) => { e.preventDefault(); e.stopPropagation(); handleRequestExitEditMode(); }}
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRequestExitEditMode(); }}
                    className={styles.closeBtn}
                    aria-label="Volver a la ficha del turno"
                  >
                    &times;
                  </button>
                </div>
                <div className={styles.detailGrid}>
                  <div className={styles.detailItem} style={{ gridColumn: '1 / -1' }}>
                    <span className={styles.detailLabel}>Cliente</span>
                    <span className={styles.detailValue} style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                      {selectedTurno.cliente?.nombreCompleto || 'Cliente Desconocido'}
                    </span>
                  </div>
                  
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Fecha del Turno</label>
                    <input
                      type="date"
                      value={editTurno.fechaStr}
                      onChange={(e) => setEditTurno({ ...editTurno, fechaStr: e.target.value })}
                      required
                    />
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Estado</label>
                    <select
                      value={editTurno.estado}
                      onChange={(e) => setEditTurno({ ...editTurno, estado: e.target.value })}
                    >
                      <option value="SEÑADO">Señado / Confirmado</option>
                      <option value="CONSULTA">💡 Consulta / Evaluatorio</option>
                      {editTurno.estado === 'PENDIENTE_PAGO' && (
                        <option value="PENDIENTE_PAGO">Pendiente de Pago</option>
                      )}
                      <option value="PENDIENTE_AUTORIZACION">Pendiente de Autorización</option>
                      <option value="REALIZADO">Realizado</option>
                      <option value="CANCELADO">Cancelado</option>
                      <option value="REPROGRAMADO">Reprogramado</option>
                      <option value="NO_ASISTIO">No asistió</option>
                      <option value="BLOQUEADO">🔒 BLOQUEADO (Bloqueo)</option>
                    </select>
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>💳 Método de Pago</label>
                    <select
                      value={editTurno.metodoPago || 'TRANSFERENCIA'}
                      onChange={(e) => setEditTurno(prev => ({ ...prev, metodoPago: e.target.value }))}
                    >
                      <option value="TRANSFERENCIA">🏦 Transferencia</option>
                      <option value="EFECTIVO">💵 Efectivo</option>
                    </select>
                  </div>

                  <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.inputLabel}>📦 Box / Cabina</label>
                    <select
                      value={editTurno.boxId || ''}
                      onChange={(e) => setEditTurno(prev => ({ ...prev, boxId: e.target.value }))}
                    >
                      {boxes.filter(b => b.activo !== false || b.id === editTurno.boxId).map(b => (
                        <option key={b.id} value={b.id}>
                          {b.nombre} {b.esPrincipal ? '(Principal)' : ''}{b.activo === false ? ' (Inactivo)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {currentUserRole === 'ADMIN' && (
                    <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                      <label className={styles.inputLabel}>👤 Operador Asignado</label>
                      <select
                        value={editTurno.operadorId || ''}
                        onChange={(e) => {
                          const chosenOpId = e.target.value;
                          const chosenOp = operadores.find(op => op.id === chosenOpId);
                          setEditTurno(prev => ({
                            ...prev,
                            operadorId: chosenOpId,
                            ...(chosenOp?.boxPredeterminadoId ? { boxId: chosenOp.boxPredeterminadoId } : {})
                          }));
                        }}
                      >
                        <option value="">Gonzalo (Por defecto)</option>
                        {operadores.filter(op => op.activo !== false || op.id === editTurno.operadorId).map(op => {
                          const check = isOperatorAvailableForTurno(op, editTurno.fechaStr, editTurno.horaInicio, editTurno.horaFin, editTurno.selectedZonas);
                          const isCurrent = op.id === editTurno.operadorId;
                          return (
                            <option 
                              key={op.id} 
                              value={op.id}
                              disabled={!check.available && !isCurrent}
                              style={{ color: (!check.available && !isCurrent) ? '#94a3b8' : 'inherit' }}
                            >
                              {op.nombre} ({op.usuario}){op.activo === false ? ' [Bloqueado]' : (!check.available ? ` [${check.reason}]` : '')}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}

                  <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                    <div className={styles.inputGroup} style={{ flex: 1 }}>
                      <label className={styles.inputLabel}>Hora Inicio</label>
                      <input
                        type="time"
                        value={editTurno.horaInicio}
                        onChange={(e) => {
                          const newStart = e.target.value;
                          const oldStart = editTurno.horaInicio;
                          const oldEnd = editTurno.horaFin;
                          let duration = timeToMinutes(oldEnd) - timeToMinutes(oldStart);
                          if (isNaN(duration) || duration <= 0) {
                            duration = 30; // fallback
                          }
                          const newEnd = addMinutesToTime(newStart, duration);
                          setEditTurno({
                            ...editTurno,
                            horaInicio: newStart,
                            horaFin: newEnd
                          });
                        }}
                        required
                      />
                    </div>
                    <div className={styles.inputGroup} style={{ flex: 1 }}>
                      <label className={styles.inputLabel}>Hora Fin</label>
                      <input
                        type="time"
                        value={editTurno.horaFin}
                        onChange={(e) => setEditTurno({ ...editTurno, horaFin: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  {/* Zones Checkboxes Grouped by Services (Fase 2) */}
                  <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                      <label className={styles.inputLabel} style={{ margin: 0 }}>Seleccionar Servicios y Zonas *</label>
                      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        {(editTurno.selectedZoneIds?.length || 0) + (editTurno.hasOtros ? 1 : 0)} seleccionadas
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', opacity: editTurno.estado === 'BLOQUEADO' ? 0.5 : 1, pointerEvents: editTurno.estado === 'BLOQUEADO' ? 'none' : 'auto' }}>
                      {(() => {
                        const depilacionGroup = groupedZonesByService.find(g => g.nombre?.toLowerCase().includes('depilaci')) || groupedZonesByService[0];
                        const activeEditServiceGroup = (editTurno.hasOtros && depilacionGroup)
                          ? depilacionGroup
                          : groupedZonesByService.find(g =>
                              (editTurno.selectedZoneIds || []).some(id => g.zonas.some(gz => String(gz.id) === String(id)))
                            );
                        const visibleEditGroups = activeEditServiceGroup
                          ? [activeEditServiceGroup]
                          : groupedZonesByService;
                        return visibleEditGroups.map(group => {
                        const selectedInGroup = (editTurno.selectedZoneIds || []).filter(id => group.zonas.some(gz => String(gz.id) === String(id))).length;
                        const isExpanded = expandedServices[`edit-${group.id}`] !== undefined ? expandedServices[`edit-${group.id}`] : (selectedInGroup > 0 || visibleEditGroups.length === 1);

                        return (
                          <div 
                            key={group.id} 
                            style={{ 
                              border: selectedInGroup > 0 ? '1.5px solid #7a1f1e' : '1px solid var(--border-color)', 
                              borderRadius: '8px', 
                              overflow: 'hidden',
                              backgroundColor: 'var(--bg-secondary)',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div 
                              onClick={() => toggleServiceAccordion(`edit-${group.id}`)}
                              style={{ 
                                display: 'flex', 
                                justifyContent: 'space-between', 
                                alignItems: 'center', 
                                padding: '0.65rem 0.85rem', 
                                cursor: 'pointer',
                                backgroundColor: selectedInGroup > 0 ? 'rgba(122, 31, 30, 0.06)' : 'rgba(255, 255, 255, 0.03)',
                                userSelect: 'none'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{group.nombre}</span>
                                {selectedInGroup > 0 && (
                                  <span style={{ backgroundColor: '#7a1f1e', color: '#ffffff', fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '12px' }}>
                                    {selectedInGroup} {selectedInGroup === 1 ? 'zona' : 'zonas'}
                                  </span>
                                )}
                              </div>
                              <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                                {isExpanded ? '▲ Cerrar' : '▼ Abrir'}
                              </span>
                            </div>

                            {isExpanded && (
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.5rem', padding: '0.75rem', maxHeight: '180px', overflowY: 'auto', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
                                {group.zonas.map(z => {
                                  const isChecked = (editTurno.selectedZoneIds || []).some(id => String(id) === String(z.id));
                                  return (
                                    <div key={z.id} onClick={() => toggleEditTurnoZone(z.id)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', padding: '0.2rem 0' }}>
                                      <input type="checkbox" checked={isChecked} readOnly style={{ width: 'auto', cursor: 'pointer' }} />
                                      <span style={{ fontWeight: isChecked ? 700 : 400 }}>{z.nombre}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                        });
                      })()}

                      {/* OTROS Checkbox */}
                      <div 
                        onClick={() => setEditTurno(prev => ({ ...prev, manualTotalOverride: undefined, manualSeñaOverride: prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : prev.valorSeña, hasOtros: !prev.hasOtros }))}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px dashed var(--border-color)', backgroundColor: editTurno.hasOtros ? 'rgba(122, 31, 30, 0.05)' : 'transparent' }}
                      >
                        <input type="checkbox" checked={editTurno.hasOtros || false} readOnly style={{ width: 'auto', cursor: 'pointer' }} />
                        <span style={{ fontWeight: 'bold' }}>+ Agregar Zona Extra no listada (Otros)</span>
                      </div>
                    </div>
                  </div>

                  {editTurno.hasOtros && (
                    <div style={{ gridColumn: '1 / -1', marginTop: '-0.25rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', padding: '0.85rem 0.95rem', borderRadius: '10px', border: '1px solid #e6ded4', backgroundColor: '#fcfaf7' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#1e293b' }}>
                          Zonas Extra (Otros)
                        </span>
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          Seleccioná una subzona cargada en configuración.
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1e293b' }}>Valor Zonas Extras ($):</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="Ej. 15.000"
                            value={formatMilesInput(editTurno.otrosPrecio ?? '')}
                            onChange={(e) => {
                              const val = cleanMilesInput(e.target.value);
                              setEditTurno(prev => ({
                                ...prev,
                                otrosPrecio: val,
                                manualTotalOverride: undefined,
                                manualSeñaOverride: prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : prev.valorSeña
                              }));
                            }}
                            style={{ width: '160px', padding: '0.35rem 0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: '0.88rem', fontWeight: 600 }}
                          />
                        </div>
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          Este precio se ingresa manualmente y no está vinculado a las subzonas.
                        </span>
                      </div>

                      {/* Lista dinámica de zonas extras con selector desplegable */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.15rem' }}>
                        {(() => {
                          const currentItems = (editTurno.otrosTexto !== '' && editTurno.otrosTexto !== undefined && editTurno.otrosTexto !== null)
                            ? editTurno.otrosTexto.split(/,\s*/)
                            : [''];
                          return (currentItems.length > 0 ? currentItems : ['']).map((item, idx) => {
                            const isBonificado = item.toLowerCase().includes('(bonificado)');
                            const cleanItemName = item.replace(/\s*\(bonificado\)/i, '').trim();
                            const isCommentMode = cleanItemName === OTROS_COMENTARIO_SENTINEL
                              || cleanItemName.startsWith(`${OTROS_COMENTARIO_SENTINEL}:`)
                              || Boolean(cleanItemName && !zonasOtrosList.includes(cleanItemName));
                            const commentValue = cleanItemName === OTROS_COMENTARIO_SENTINEL
                              ? ''
                              : cleanItemName.startsWith(`${OTROS_COMENTARIO_SENTINEL}:`)
                                ? cleanItemName.slice(OTROS_COMENTARIO_SENTINEL.length + 1)
                                : (isCommentMode ? cleanItemName : '');
                            return (
                              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155', minWidth: '90px', flexShrink: 0 }}>
                                    Zona Extra {idx + 1}
                                  </span>
                                  <label style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.3rem',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    color: isBonificado ? '#15803d' : '#64748b',
                                    backgroundColor: isBonificado ? '#dcfce7' : '#f1f5f9',
                                    border: `1.5px solid ${isBonificado ? '#86efac' : '#cbd5e1'}`,
                                    padding: '0.28rem 0.5rem',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    userSelect: 'none',
                                    flexShrink: 0
                                  }}
                                  title="Si está marcado como Bonificado, no se cobra y se indica en el turno y mensajes"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isBonificado}
                                      onChange={(e) => {
                                        const isChecked = e.target.checked;
                                        const updatedItem = isChecked
                                          ? (cleanItemName ? `${cleanItemName} (Bonificado)` : '')
                                          : cleanItemName;
                                        const list = [...currentItems];
                                        list[idx] = updatedItem;
                                        setEditTurno({ ...editTurno, otrosTexto: list.join(', ') });
                                      }}
                                      style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: '#16a34a' }}
                                    />
                                    <span>{isBonificado ? '🎁 Bonificado' : 'Bonificado'}</span>
                                  </label>
                                  <select
                                    value={isCommentMode ? OTROS_COMENTARIO_SENTINEL : cleanItemName}
                                    onChange={(e) => {
                                      const chosen = e.target.value;
                                      const list = (editTurno.otrosTexto !== '' && editTurno.otrosTexto !== undefined && editTurno.otrosTexto !== null)
                                        ? editTurno.otrosTexto.split(/,\s*/)
                                        : [''];
                                      if (chosen === OTROS_COMENTARIO_SENTINEL) {
                                        list[idx] = OTROS_COMENTARIO_SENTINEL;
                                      } else {
                                        list[idx] = chosen ? (isBonificado ? `${chosen} (Bonificado)` : chosen) : '';
                                      }
                                      setEditTurno({ ...editTurno, otrosTexto: list.join(', ') });
                                    }}
                                    style={{ flex: '1 1 140px', minWidth: '120px', padding: '0.42rem 0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#1e293b', fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}
                                  >
                                    <option value="">Seleccionar subzona...</option>
                                    <option value={OTROS_COMENTARIO_SENTINEL}>Comentarios</option>
                                    {zonasOtrosList.map((sz, sIdx) => (
                                      <option key={`${sz}-${sIdx}`} value={sz}>{sz}</option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const list = (editTurno.otrosTexto !== '' && editTurno.otrosTexto !== undefined && editTurno.otrosTexto !== null)
                                        ? editTurno.otrosTexto.split(/,\s*/)
                                        : [''];
                                      list.splice(idx, 1);
                                      if (list.length === 0) {
                                        setEditTurno(prev => ({ ...prev, hasOtros: false, otrosTexto: '', otrosPrecio: 0 }));
                                      } else {
                                        setEditTurno(prev => ({ ...prev, otrosTexto: list.join(', ') }));
                                      }
                                    }}
                                    style={{
                                      width: '32px',
                                      height: '32px',
                                      borderRadius: '16px',
                                      border: '1px solid #fecaca',
                                      backgroundColor: '#fff5f5',
                                      color: '#dc2626',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      cursor: 'pointer',
                                      fontSize: '0.9rem',
                                      flexShrink: 0
                                    }}
                                    title="Eliminar esta zona extra"
                                  >
                                    🗑️
                                  </button>
                                </div>
                                {isCommentMode && (
                                  <input
                                    type="text"
                                    value={commentValue}
                                    onChange={(e) => {
                                      const typed = e.target.value.replace(/,/g, ' -');
                                      const baseVal = typed.trim()
                                        ? `${OTROS_COMENTARIO_SENTINEL}:${typed}`
                                        : OTROS_COMENTARIO_SENTINEL;
                                      const list = [...currentItems];
                                      list[idx] = isBonificado && typed.trim() ? `${baseVal} (Bonificado)` : baseVal;
                                      setEditTurno({ ...editTurno, otrosTexto: list.join(', ') });
                                    }}
                                    placeholder="Escribí una aclaración (ej: Sin zona del ombligo, solo borde...)"
                                    style={{
                                      width: '100%',
                                      padding: '0.45rem 0.65rem',
                                      borderRadius: '8px',
                                      border: '1.5px solid #d97706',
                                      backgroundColor: '#fffbeb',
                                      color: '#1e293b',
                                      fontSize: '0.88rem',
                                      fontWeight: 500,
                                      boxSizing: 'border-box'
                                    }}
                                  />
                                )}
                              </div>
                            );
                          });
                        })()}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const list = (editTurno.otrosTexto !== '' && editTurno.otrosTexto !== undefined && editTurno.otrosTexto !== null)
                            ? editTurno.otrosTexto.split(/,\s*/)
                            : [''];
                          list.push('');
                          setEditTurno({ ...editTurno, otrosTexto: list.join(', ') });
                        }}
                        style={{
                          width: '100%',
                          marginTop: '0.25rem',
                          padding: '0.45rem',
                          borderRadius: '8px',
                          border: '1.5px solid #7a1f1e',
                          backgroundColor: '#ffffff',
                          color: '#7a1f1e',
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.35rem'
                        }}
                      >
                        + Agregar otra zona
                      </button>
                    </div>
                  )}

                  {editTurno.hasOtros ? (
                    <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                      <div className={styles.inputGroup} style={{ flex: 1 }}>
                        <label className={styles.inputLabel}>Zonas Normales ($)</label>
                        <input
                          type="text"
                          value={`$${Number(editTurno.autoTotalZonas || 0).toLocaleString('es-AR')}`}
                          disabled
                          style={{ backgroundColor: 'rgba(255,255,255,0.05)', fontWeight: 600 }}
                        />
                      </div>
                      <div className={styles.inputGroup} style={{ flex: 1 }}>
                        <label className={styles.inputLabel}>Valor Total ($)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatMilesInput(editTurno.valorTotal ?? '')}
                          onChange={(e) => {
                            const val = cleanMilesInput(e.target.value);
                            setEditTurno(prev => ({
                              ...prev,
                              valorTotal: val,
                              manualTotalOverride: val
                            }));
                          }}
                          required
                        />
                      </div>
                      <div className={styles.inputGroup} style={{ flex: 1 }}>
                        <label className={styles.inputLabel}>Seña Recibida ($)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatMilesInput(editTurno.valorSeña ?? '')}
                          onChange={(e) => {
                            const val = cleanMilesInput(e.target.value);
                            setEditTurno(prev => ({
                              ...prev,
                              valorSeña: val,
                              manualSeñaOverride: val
                            }));
                          }}
                          required
                          placeholder="Auto-calculado al elegir zona"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                      <div className={styles.inputGroup} style={{ flex: 1 }}>
                        <label className={styles.inputLabel}>Valor Total ($)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatMilesInput(editTurno.valorTotal ?? '')}
                          onChange={(e) => {
                            const val = cleanMilesInput(e.target.value);
                            setEditTurno(prev => ({
                              ...prev,
                              valorTotal: val,
                              manualTotalOverride: val
                            }));
                          }}
                          required
                          placeholder="Auto-calculado al elegir zona"
                        />
                      </div>
                      <div className={styles.inputGroup} style={{ flex: 1 }}>
                        <label className={styles.inputLabel}>Seña Recibida ($)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatMilesInput(editTurno.valorSeña ?? '')}
                          onChange={(e) => {
                            const val = cleanMilesInput(e.target.value);
                            setEditTurno(prev => ({
                              ...prev,
                              valorSeña: val,
                              manualSeñaOverride: val
                            }));
                          }}
                          required
                          placeholder="Auto-calculado al elegir zona"
                        />
                      </div>
                    </div>
                  )}

                  {/* Matching Promotion Suggestion */}
                  {(() => {
                    const selectedNames = zones.filter(z => (editTurno.selectedZoneIds || []).some(id => String(id) === String(z.id))).map(z => z.nombre);
                    const matchingList = activePromos.filter(p => {
                      if (!isPromoValidForDate(p, editTurno.fechaStr)) return false;
                      if (p.tipo === 'POR_CANTIDAD') {
                        const minQty = Number(p.cantidadZonas) || 2;
                        return selectedNames.length >= minQty;
                      } else {
                        let pZonas = [];
                        try { pZonas = typeof p.zonas === 'string' ? JSON.parse(p.zonas) : (p.zonas || []); } catch { return false; }
                        if (pZonas.length === 0) return false;
                        return pZonas.every(pz => selectedNames.includes(pz));
                      }
                    });
                    if (matchingList.length === 0) return null;
                    const matching = matchingList.sort((a, b) => (Number(b.descuentoValor) || 0) - (Number(a.descuentoValor) || 0))[0];
                    if (!matching) return null;
                    return (
                      <div style={{
                        gridColumn: '1 / -1',
                        backgroundColor: 'rgba(212, 165, 77, 0.12)',
                        border: '1px dashed var(--color-gold)',
                        borderRadius: '8px',
                        padding: '0.65rem 0.85rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}>
                        <div style={{ fontSize: '0.85rem', color: 'var(--color-gold)', fontWeight: 600 }}>
                          🎁 Promo disponible: {matching.nombre} ({matching.descuentoTipo === 'PORCENTAJE' ? `${matching.descuentoValor}% OFF` : `$${matching.descuentoValor} OFF`})
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '0.25rem 0.65rem', fontSize: '0.78rem', height: 'auto', whiteSpace: 'nowrap' }}
                          onClick={() => {
                            setEditTurno(prev => ({
                              ...prev,
                              manualTotalOverride: undefined,
                              descuentoTipo: matching.descuentoTipo === 'PORCENTAJE' ? 'PORCENTAJE' : 'PESOS',
                              descuentoValor: matching.descuentoValor
                            }));
                            showToast(`¡Promoción "${matching.nombre}" aplicada!`);
                          }}
                        >
                          Aplicar Promo
                        </button>
                      </div>
                    );
                  })()}

                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Tipo de Descuento</label>
                    <select
                      value={editTurno.descuentoTipo}
                      onChange={(e) => setEditTurno(prev => ({ ...prev, manualTotalOverride: undefined, manualSeñaOverride: prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : prev.valorSeña, descuentoTipo: e.target.value }))}
                    >
                      <option value="NINGUNO">Sin Descuento</option>
                      <option value="PORCENTAJE">Porcentaje (%)</option>
                      <option value="PESOS">Monto Fijo ($)</option>
                    </select>
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Valor Descuento</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatMilesInput(editTurno.descuentoValor ?? '')}
                      onChange={(e) => setEditTurno(prev => ({ ...prev, manualTotalOverride: undefined, manualSeñaOverride: prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : prev.valorSeña, descuentoValor: cleanMilesInput(e.target.value) }))}
                      placeholder="Ej. 10 o 5.000"
                      disabled={editTurno.descuentoTipo === 'NINGUNO'}
                    />
                  </div>

                  <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.inputLabel}>🎟️ Cupón de Descuento</label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="text"
                        placeholder="Código de cupón (ej: VERANO2026)"
                        value={editCuponCodeInput}
                        onChange={(e) => setEditCuponCodeInput(e.target.value.toUpperCase())}
                        style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}
                      />
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
                        onClick={() => handleApplyCoupon(true)}
                      >
                        Validar Cupón
                      </button>
                    </div>
                  </div>

                  {/* Resumen de Descuento y Saldo a Pagar */}
                  {editTurno.estado !== 'BLOQUEADO' && (
                    <div className={styles.inputGroup} style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', backgroundColor: 'rgba(var(--color-primary-rgb), 0.05)', padding: '0.75rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', marginTop: '0.5rem', gap: '0.25rem', width: '100%', boxSizing: 'border-box' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>Total Base (Zonas):</span>
                        <span style={{ fontWeight: '600' }}>
                          ${(editTurno.manualTotalOverride !== undefined && editTurno.manualTotalOverride !== null && editTurno.manualTotalOverride !== '' ? Number(editTurno.manualTotalOverride) : (editTurno.autoTotal || 0)).toLocaleString('es-AR')}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>Descuento Aplicado:</span>
                        <span style={{ color: '#d32f2f', fontWeight: '600' }}>-${(editTurno.bonificacion || 0).toLocaleString('es-AR')}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem', marginTop: '0.25rem' }}>
                        <span style={{ fontWeight: '700' }}>Monto Final de Venta:</span>
                        <span style={{ fontWeight: '800', color: 'var(--color-gold)' }}>${Number(editTurno.valorTotal || 0).toLocaleString('es-AR')}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                        <span style={{ fontWeight: '700' }}>Saldo a Pagar en Local:</span>
                        <span style={{ fontWeight: '800', color: '#2e7d32' }}>${Math.max(0, Number(editTurno.valorTotal || 0) - Number(editTurno.valorSeña || 0)).toLocaleString('es-AR')}</span>
                      </div>
                    </div>
                  )}

                  <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.inputLabel}>Observaciones Generales del Cliente</label>
                    <textarea
                      value={editTurno.observaciones || ''}
                      onChange={(e) => setEditTurno({ ...editTurno, observaciones: e.target.value })}
                      placeholder="Observaciones generales del cliente que se guardarán para todos sus turnos..."
                      rows="2"
                    />
                  </div>

                  <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.inputLabel} style={{ color: 'var(--color-gold)' }}>
                      🛡️ Observaciones del Operador (Potencia, Clínica, Indicaciones)
                    </label>
                    <textarea
                      value={editTurno.notasGonzalo || ''}
                      onChange={(e) => setEditTurno({ ...editTurno, notasGonzalo: e.target.value })}
                      placeholder="Potencia utilizada (J), tolerancia al dolor, zonas sensibles o notas clínicas..."
                      rows="2"
                    />
                  </div>

                  <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.inputLabel} style={{ color: '#1d4ed8', fontWeight: 700 }}>
                      📝 Comentarios de este Turno (Exclusivo de esta sesión)
                    </label>
                    <textarea
                      value={editTurno.turnoObservaciones || ''}
                      onChange={(e) => setEditTurno({ ...editTurno, turnoObservaciones: e.target.value })}
                      placeholder="Comentarios exclusivos de este turno en particular..."
                      rows="2"
                    />
                  </div>

                  {/* Turno comisionable (Captador / Promotor) */}
                  <div className={styles.inputGroup} style={{ gridColumn: '1 / -1', backgroundColor: 'rgba(212, 165, 77, 0.08)', padding: '0.75rem 0.85rem', borderRadius: '8px', border: '1px solid rgba(212, 165, 77, 0.35)', marginTop: '0.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                      <label className={styles.inputLabel} style={{ color: '#1e293b', fontWeight: 700, margin: 0 }}>
                        🎯 Turno comisionable (Promotor / Captador)
                      </label>
                      {editTurno.comisionUsuarioId && (
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#16a34a' }}>
                          Comisión estimada: ${Math.round((Number(editTurno.valorTotal || 0) * Number(editTurno.comisionPorcentaje || 0)) / 100).toLocaleString('es-AR')}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: '0.65rem', alignItems: 'center' }}>
                      <select
                        value={editTurno.comisionUsuarioId || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          const picked = usuariosList.find(u => String(u.id) === String(val));
                          setEditTurno(prev => ({
                            ...prev,
                            comisionUsuarioId: val,
                            comisionPorcentaje: val && picked ? (picked.comisionTurnoPct || 0) : (val ? prev.comisionPorcentaje : 0),
                            comisionGestion: val ? prev.comisionGestion : ''
                          }));
                        }}
                        className={styles.input}
                        style={{ fontWeight: 600 }}
                      >
                        <option value="">-- Sin comisión --</option>
                        {usuariosList.map(u => (
                          <option key={`edit-comision-u-${u.id}`} value={u.id}>
                            {u.nombre} ({u.comisionTurnoPct || 0}%)
                          </option>
                        ))}
                      </select>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          disabled={!editTurno.comisionUsuarioId}
                          value={editTurno.comisionPorcentaje ?? 0}
                          onChange={(e) => {
                            const pct = e.target.value === '' ? '' : Math.max(0, Math.min(100, Number(e.target.value)));
                            setEditTurno(prev => ({ ...prev, comisionPorcentaje: pct }));
                          }}
                          placeholder="0"
                          className={styles.input}
                          style={{ paddingRight: '1.6rem', textAlign: 'right', fontWeight: 700, backgroundColor: editTurno.comisionUsuarioId ? '#ffffff' : '#f1f5f9' }}
                        />
                        <span style={{ position: 'absolute', right: '0.55rem', fontWeight: 800, color: 'var(--color-gold)', pointerEvents: 'none' }}>%</span>
                      </div>
                    </div>
                    {(() => {
                      const editElig = getEligibleComisionGestiones({
                        currentTurno: selectedTurno ? {
                          ...selectedTurno,
                          fechaStr: editTurno.fechaStr || selectedTurno.fecha,
                          horaInicio: editTurno.horaInicio || selectedTurno.horaInicio
                        } : null,
                        cliente: selectedTurno?.cliente
                      });
                      if (editElig.options.length === 0) return null;
                      const safeEditGestion = editElig.options.some(o => o.value === editTurno.comisionGestion)
                        ? editTurno.comisionGestion
                        : '';
                      return (
                        <div style={{ marginTop: '0.55rem' }}>
                          <label className={styles.inputLabel} style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 700, marginBottom: '0.25rem', display: 'block' }}>
                            🏷️ Gestión
                          </label>
                          <select
                            disabled={!editTurno.comisionUsuarioId}
                            value={safeEditGestion}
                            onChange={(e) => setEditTurno(prev => ({ ...prev, comisionGestion: e.target.value }))}
                            className={styles.input}
                            style={{ fontWeight: 600, backgroundColor: editTurno.comisionUsuarioId ? '#ffffff' : '#f1f5f9' }}
                          >
                            <option value="">-- Seleccionar gestión --</option>
                            {editElig.options.map(opt => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {editTurnoWarning && (
                  <div style={{ color: '#b45309', backgroundColor: 'rgba(180, 83, 9, 0.08)', border: '1px solid #d97706', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem', marginTop: '1rem', textAlign: 'center', width: '100%' }}>
                    {editTurnoWarning}
                  </div>
                )}

                <div className={styles.modalFooter}>
                  <button type="button" onClick={handleRequestExitEditMode} className="btn btn-secondary">Cancelar</button>
                  <button type="submit" className="btn btn-primary">Guardar Cambios</button>
                </div>
              </form>
            ) : (
              <>
                {/* CABECERA FIJA FLEX (NO sticky, FUERA del scroll — inmune a bugs de hit-test en iOS WebKit - D-196) */}
                <div className={styles.fixedModalHeader}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div>
                        <span className={styles.detailLabel} style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          CLIENTE
                        </span>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2, wordBreak: 'break-word' }}>
                          {selectedTurno.cliente?.nombreCompleto || 'Cliente Desconocido'}
                        </div>
                      </div>

                      <div style={{ marginTop: '0.35rem' }}>
                        <span className={styles.detailLabel} style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          ZONAS A DEPILAR
                        </span>
                        <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-gold)', lineHeight: 1.25, marginTop: '0.1rem', wordBreak: 'break-word' }}>
                          {(() => {
                            try {
                              return JSON.parse(selectedTurno.zonas).map(z => z.nombre || z.name).filter(Boolean).join(', ') || 'Ninguna (Bloqueo)';
                            } catch(e) {
                              return selectedTurno.zonas || 'Ninguna (Bloqueo)';
                            }
                          })()}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onTouchStart={handleCloseBtnTouchStart}
                      onTouchEnd={handleCloseBtnTouchEnd}
                      onClick={triggerSafeCloseDetails}
                      className={styles.closeBtn}
                      title="Cerrar detalle"
                      aria-label="Cerrar detalle"
                    >
                      &times;
                    </button>
                  </div>
                </div>

                {/* CUERPO SCROLLEABLE INDEPENDIENTE (único contenedor con scroll vertical) */}
                <div className={styles.modalScrollBody}>
                <div className={styles.detailGrid}>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Día</span>
                    <span className={styles.detailValue} style={{ fontSize: '1.05rem', fontWeight: 600 }}>{formatLocalDate(selectedTurno.fecha)}</span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Horario</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.15rem' }}>
                      <span className={styles.detailValue} style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                        {selectedTurno.horaInicio} a {selectedTurno.horaFin} ({(() => {
                          const startM = timeToMinutes(selectedTurno.horaInicio);
                          const endM = timeToMinutes(selectedTurno.horaFin);
                          const diff = endM - startM;
                          return diff > 0 ? diff : selectedTurno.duracionMinutos;
                        })()} min)
                      </span>
                      <span className={`${styles.statusPill} ${getStatusLabelClass(selectedTurno.estado)}`}>
                        {selectedTurno.estado}
                      </span>
                      {selectedTurno.subEstado && (
                        <span style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.5rem',
                          borderRadius: '6px',
                          backgroundColor: selectedTurno.subEstado === 'FINALIZADO' ? '#1e3a8a' : selectedTurno.subEstado === 'MANTENIMIENTO' ? '#1e40af' : selectedTurno.subEstado === 'VA_A_AVISAR' ? '#b45309' : '#047857',
                          color: '#ffffff'
                        }}>
                          {selectedTurno.subEstado === 'VA_A_AVISAR' ? '⏳ Va a avisar' : selectedTurno.subEstado === 'MANTENIMIENTO' ? '🛠️ Mantenimiento' : selectedTurno.subEstado === 'FINALIZADO' ? '🏁 Finalizó' : selectedTurno.subEstado === 'SIGUIENTE_TURNO' ? '📅 Siguiente Turno' : selectedTurno.subEstado}
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{
                    gridColumn: '1 / -1',
                    marginTop: '0.25rem',
                    padding: '0.55rem 0',
                    borderTop: '1px solid var(--border-color)',
                    borderBottom: '1px solid var(--border-color)',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '0.6rem',
                    width: '100%',
                    boxSizing: 'border-box'
                  }}>
                    {/* Box / Cabina */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{
                        margin: 0,
                        textAlign: 'left',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: 'var(--text-secondary)',
                        whiteSpace: 'nowrap',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}>
                        📦 Box / Cabina:
                      </label>
                      {currentUserRole === 'ADMIN' ? (
                        <>
                          <select
                            value={tempBoxId}
                            onChange={(e) => setTempBoxId(e.target.value)}
                            style={{
                              padding: '0.4rem 0.5rem',
                              borderRadius: '6px',
                              border: (tempBoxId || '') !== (selectedTurno.boxId || selectedTurno.box?.id || '') ? '2px solid #2e7d32' : '1px solid var(--border-color)',
                              backgroundColor: 'var(--bg-secondary)',
                              color: 'var(--text-primary)',
                              fontSize: '13px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              width: '100%',
                              boxSizing: 'border-box'
                            }}
                          >
                            {boxes.filter(b => b.activo !== false || b.id === selectedTurno.boxId || b.id === tempBoxId).map(b => (
                              <option key={b.id} value={b.id}>
                                {b.nombre} {b.esPrincipal ? '(Principal)' : ''}{b.activo === false ? ' (Inactivo)' : ''}
                              </option>
                            ))}
                          </select>
                          {(tempBoxId || '') !== (selectedTurno.boxId || selectedTurno.box?.id || '') && (
                            <button
                              type="button"
                              disabled={savingBox}
                              onClick={() => handleSaveBoxTurno(false)}
                              className="btn btn-primary"
                              style={{ alignSelf: 'flex-end', fontSize: '0.72rem', padding: '0.28rem 0.65rem', backgroundColor: '#2e7d32', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 700, touchAction: 'manipulation' }}
                            >
                              {savingBox ? '⏳ Guardando...' : '💾 Guardar Box'}
                            </button>
                          )}
                        </>
                      ) : (
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                          {selectedTurno.box?.nombre || 'Box Principal'}
                        </span>
                      )}
                    </div>

                    {/* Operador Asignado */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{
                        margin: 0,
                        textAlign: 'left',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: 'var(--text-secondary)',
                        whiteSpace: 'nowrap',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}>
                        👤 Operador Asignado:
                      </label>
                      {currentUserRole === 'ADMIN' ? (
                        <>
                          <select
                            value={tempOperadorId}
                            onChange={(e) => setTempOperadorId(e.target.value)}
                            style={{
                              padding: '0.4rem 0.5rem',
                              borderRadius: '6px',
                              border: (tempOperadorId || '') !== (selectedTurno.operadorId || '') ? '2px solid #2e7d32' : '1px solid var(--border-color)',
                              backgroundColor: 'var(--bg-secondary)',
                              color: 'var(--text-primary)',
                              fontSize: '13px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              width: '100%',
                              boxSizing: 'border-box'
                            }}
                          >
                            <option value="">Gonzalo (Por defecto)</option>
                            {operadores.filter(op => op.activo !== false || op.id === selectedTurno.operadorId || op.id === tempOperadorId).map(op => {
                              const check = isOperatorAvailableForTurno(op, selectedTurno.fecha, selectedTurno.horaInicio, selectedTurno.horaFin, selectedTurno.zonas);
                              const isCurrent = op.id === selectedTurno.operadorId;
                              return (
                                <option
                                  key={op.id}
                                  value={op.id}
                                  disabled={!check.available && !isCurrent}
                                  style={{ color: (!check.available && !isCurrent) ? '#94a3b8' : 'inherit' }}
                                >
                                  {op.nombre} ({op.usuario}){op.activo === false ? ' [Bloqueado]' : (!check.available ? ` [${check.reason}]` : '')}
                                </option>
                              );
                            })}
                          </select>
                          {(tempOperadorId || '') !== (selectedTurno.operadorId || '') && (
                            <button
                              type="button"
                              disabled={savingOperador}
                              onClick={() => handleSaveOperadorTurno(false)}
                              className="btn btn-primary"
                              style={{ alignSelf: 'flex-end', fontSize: '0.72rem', padding: '0.28rem 0.65rem', backgroundColor: '#2e7d32', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 700, touchAction: 'manipulation' }}
                            >
                              {savingOperador ? '⏳ Guardando...' : '💾 Guardar Operador'}
                            </button>
                          )}
                        </>
                      ) : (
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-gold)' }}>
                          {selectedTurno.operador?.nombre || 'Gonzalo'}
                        </span>
                      )}
                    </div>
                  </div>

                  {currentUserRole !== 'OPERADOR' && (
                    <>
                      {(() => {
                        const dynPrices = getUpdatedTurnoPrices(selectedTurno);
                        const clientFutureTurnos = getClientFutureTurnos(selectedTurno);
                        const sumSelectedFutureSenas = clientFutureTurnos
                          .filter(ft => selectedFutureSenas[ft.id])
                          .reduce((sum, ft) => sum + Number(ft.valorSeña || 0), 0);
                        const saldoPendiente = Math.max(0, Number(dynPrices.valorTotal || 0) - Number(selectedTurno.valorSeña || 0));
                        const totalACobrarSesion = saldoPendiente + sumSelectedFutureSenas;

                        const zoneExtraction = extractZoneSelection(selectedTurno.zonas, zones);
                        const hasOtrosDetalle = zoneExtraction.hasOtros;
                        let otrosMontoDetalle = Number(zoneExtraction.otrosPrecio || 0);

                        if (hasOtrosDetalle && otrosMontoDetalle === 0 && selectedTurno) {
                          const matchedCatalogZones = (zones || []).filter(z => zoneExtraction.preselectedZoneIds.includes(z.id));
                          if (matchedCatalogZones.length > 0) {
                            const calcs = calculateTurnDetails(matchedCatalogZones, false);
                            const catalogBase = Number(calcs.valorTotal || 0);
                            const currentTotal = Number(selectedTurno.valorTotal || dynPrices.valorTotal || 0);
                            if (currentTotal > catalogBase) {
                              otrosMontoDetalle = currentTotal - catalogBase;
                            }
                          }
                        }

                        return (
                          <>
                            {/* Swapped order per Gonzalo's request: VALOR TOTAL in big gold box on top */}
                            <div className={styles.detailItem} style={{ gridColumn: '1 / -1', backgroundColor: 'rgba(212, 165, 77, 0.14)', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid rgba(212, 165, 77, 0.4)', marginBottom: '0.25rem' }}>
                              <span className={styles.detailLabel} style={{ color: 'var(--color-gold)', fontWeight: 700, fontSize: '0.85rem' }}>VALOR TOTAL (A COBRAR)</span>
                              <span className={styles.detailValue} style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.1rem', display: 'inline-flex', alignItems: 'baseline', gap: '0.45rem', flexWrap: 'wrap' }}>
                                <span>${Number(dynPrices.valorTotal).toLocaleString('es-AR')}</span>
                                {hasOtrosDetalle && otrosMontoDetalle > 0 && (
                                  <span style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                                    (Otros: ${Number(otrosMontoDetalle).toLocaleString('es-AR')})
                                  </span>
                                )}
                              </span>
                            </div>

                            {(Number(selectedTurno.descuentoIndividualMonto || 0) > 0 || Number(selectedTurno.promoDescuentoMonto || 0) > 0) && (
                              <div style={{ gridColumn: '1 / -1', backgroundColor: 'rgba(148, 163, 184, 0.1)', borderRadius: '8px', padding: '0.5rem 0.75rem', marginBottom: '0.25rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem' }}>
                                {Number(selectedTurno.precioLista || 0) > 0 && (
                                  <div className={styles.detailRowBetween}>
                                    <span style={{ color: 'var(--text-secondary)' }}>Precio de lista</span>
                                    <span style={{ fontWeight: 600 }}>${Number(selectedTurno.precioLista).toLocaleString('es-AR')}</span>
                                  </div>
                                )}
                                {Number(selectedTurno.promoDescuentoMonto || 0) > 0 && (
                                  <div className={styles.detailRowBetween}>
                                    <span style={{ color: '#0369a1' }}>Promo por zonas</span>
                                    <span style={{ fontWeight: 600, color: '#0369a1' }}>-${Number(selectedTurno.promoDescuentoMonto).toLocaleString('es-AR')}</span>
                                  </div>
                                )}
                                {Number(selectedTurno.descuentoIndividualMonto || 0) > 0 && (
                                  <div className={styles.detailRowBetween}>
                                    <span style={{ color: '#92400e', fontWeight: 600 }}>
                                      Descuento individual ({Number(selectedTurno.descuentoIndividualPorcentaje || 0)}%)
                                    </span>
                                    <span style={{ fontWeight: 700, color: '#92400e' }}>-${Number(selectedTurno.descuentoIndividualMonto).toLocaleString('es-AR')}</span>
                                  </div>
                                )}
                                <div className={styles.detailRowBetween} style={{ borderTop: '1px dashed rgba(148, 163, 184, 0.45)', paddingTop: '0.2rem', marginTop: '0.1rem' }}>
                                  <span style={{ fontWeight: 700 }}>Total final</span>
                                  <span style={{ fontWeight: 800 }}>${Number(dynPrices.valorTotal).toLocaleString('es-AR')}</span>
                                </div>
                              </div>
                            )}

                            {Boolean(selectedTurno.descuentoTipo && selectedTurno.descuentoTipo !== 'NINGUNO' && selectedTurno.descuentoTipo !== 'SIN_DESCUENTO' && (dynPrices.bonificacion > 0 || (selectedTurno.bonificacion && selectedTurno.bonificacion > 0))) && (
                              <div className={styles.detailRowBetween} style={{ gridColumn: '1 / -1' }}>
                                <span className={styles.detailLabel} style={{ margin: 0, textAlign: 'left', flex: '1 1 auto', minWidth: 0, fontSize: '0.78rem', wordBreak: 'break-word' }}>
                                  Valor Original (Sin Descuento)
                                </span>
                                <span className={styles.detailValue} style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)', margin: 0, textDecoration: 'line-through', textAlign: 'right', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                  ${Number(dynPrices.valorOriginal).toLocaleString('es-AR')}
                                </span>
                              </div>
                            )}
                            <div className={styles.detailRowBetween} style={{ gridColumn: '1 / -1' }}>
                              <span className={styles.detailLabel} style={{ margin: 0, textAlign: 'left', flex: '1 1 auto', minWidth: 0, fontSize: '0.78rem', wordBreak: 'break-word' }}>
                                Seña Cobrada
                              </span>
                              <span className={styles.detailValue} style={{ fontSize: '1rem', fontWeight: 700, color: '#2e7d32', margin: 0, textAlign: 'right', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                ${Number(selectedTurno.valorSeña || 0).toLocaleString('es-AR')}
                              </span>
                            </div>
                            <div className={styles.detailRowBetween} style={{ gridColumn: '1 / -1' }}>
                              <span className={styles.detailLabel} style={{ margin: 0, textAlign: 'left', flex: '1 1 auto', minWidth: 0, fontSize: '0.78rem', wordBreak: 'break-word' }}>
                                Saldo Pendiente en Local
                              </span>
                              <span className={styles.detailValue} style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--color-gold)', margin: 0, textAlign: 'right', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                ${saldoPendiente.toLocaleString('es-AR')}
                              </span>
                            </div>
                            {sumSelectedFutureSenas > 0 && (
                              <>
                                <div className={styles.detailRowBetween} style={{ gridColumn: '1 / -1' }}>
                                  <span className={styles.detailLabel} style={{ margin: 0, textAlign: 'left', flex: '1 1 auto', minWidth: 0, fontSize: '0.78rem', wordBreak: 'break-word', color: '#16a34a' }}>
                                    + Señas seleccionadas de turnos siguientes
                                  </span>
                                  <span className={styles.detailValue} style={{ fontSize: '1rem', fontWeight: 700, color: '#16a34a', margin: 0, textAlign: 'right', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                    +${sumSelectedFutureSenas.toLocaleString('es-AR')}
                                  </span>
                                </div>
                                <div className={styles.detailRowBetween} style={{ gridColumn: '1 / -1', borderTop: '1px dashed #cbd5e1', paddingTop: '0.35rem', marginTop: '0.2rem' }}>
                                  <span className={styles.detailLabel} style={{ margin: 0, textAlign: 'left', flex: '1 1 auto', minWidth: 0, fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                                    Total a cobrar en sesión
                                  </span>
                                  <span className={styles.detailValue} style={{ fontSize: '1.2rem', fontWeight: 800, color: '#2563eb', margin: 0, textAlign: 'right', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                    ${totalACobrarSesion.toLocaleString('es-AR')}
                                  </span>
                                </div>
                              </>
                            )}
                            {currentUserRole === 'ADMIN' && (
                              <div style={{ gridColumn: '1 / -1', backgroundColor: 'rgba(212, 165, 77, 0.08)', border: '1px solid rgba(212, 165, 77, 0.35)', borderRadius: '8px', padding: '0.55rem 0.7rem', marginTop: '0.15rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#92400e', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                                  <span>🏷️ Descuento puntual en este turno (Solo Admin)</span>
                                  {Number(selectedTurno.descuentoIndividualPorcentaje || 0) > 0 && (
                                    <span style={{ fontWeight: 800 }}>{Number(selectedTurno.descuentoIndividualPorcentaje)}% OFF</span>
                                  )}
                                </div>
                                <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                  <input
                                    type="number"
                                    min="1"
                                    max="100"
                                    placeholder="% (1-100)"
                                    value={singleTurnDiscountPct !== '' ? singleTurnDiscountPct : (Number(selectedTurno.descuentoIndividualPorcentaje || 0) > 0 ? String(selectedTurno.descuentoIndividualPorcentaje) : '')}
                                    onChange={(e) => setSingleTurnDiscountPct(e.target.value)}
                                    style={{ width: '88px', padding: '0.32rem 0.45rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.82rem', fontWeight: 600 }}
                                  />
                                  <button
                                    type="button"
                                    disabled={savingSingleTurnDiscount}
                                    onClick={async () => {
                                      const pctVal = Number(singleTurnDiscountPct !== '' ? singleTurnDiscountPct : selectedTurno.descuentoIndividualPorcentaje);
                                      if (!pctVal || pctVal < 1 || pctVal > 100) {
                                        showToast('Ingresá un porcentaje entre 1% y 100%', 'error');
                                        return;
                                      }
                                      setSavingSingleTurnDiscount(true);
                                      try {
                                        const res = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
                                          method: 'PUT',
                                          headers: { 'Content-Type': 'application/json' },
                                          credentials: 'include',
                                          body: JSON.stringify({ applySingleTurnDiscountPct: pctVal })
                                        });
                                        const data = await res.json();
                                        if (!res.ok) {
                                          showToast(data.error || 'Error aplicando descuento', 'error');
                                        } else {
                                          setSelectedTurno(prev => ({ ...prev, ...data }));
                                          setSingleTurnDiscountPct('');
                                          fetchAppointments();
                                          showToast(`Descuento del ${pctVal}% aplicado solo a este turno`);
                                        }
                                      } catch {
                                        showToast('Error de conexión', 'error');
                                      } finally {
                                        setSavingSingleTurnDiscount(false);
                                      }
                                    }}
                                    style={{ padding: '0.34rem 0.65rem', borderRadius: '6px', border: 'none', backgroundColor: '#92400e', color: '#fff', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                                  >
                                    {savingSingleTurnDiscount ? '...' : 'Aplicar'}
                                  </button>
                                  {Number(selectedTurno.descuentoIndividualPorcentaje || 0) > 0 && (
                                    <button
                                      type="button"
                                      disabled={savingSingleTurnDiscount}
                                      onClick={async () => {
                                        setSavingSingleTurnDiscount(true);
                                        try {
                                          const res = await fetch(`/api/admin/turnos/${selectedTurno.id}`, {
                                            method: 'PUT',
                                            headers: { 'Content-Type': 'application/json' },
                                            credentials: 'include',
                                            body: JSON.stringify({ removeSingleTurnDiscount: true })
                                          });
                                          const data = await res.json();
                                          if (!res.ok) {
                                            showToast(data.error || 'Error quitando descuento', 'error');
                                          } else {
                                            setSelectedTurno(prev => ({ ...prev, ...data }));
                                            setSingleTurnDiscountPct('');
                                            fetchAppointments();
                                            showToast('Descuento quitado de este turno');
                                          }
                                        } catch {
                                          showToast('Error de conexión', 'error');
                                        } finally {
                                          setSavingSingleTurnDiscount(false);
                                        }
                                      }}
                                      style={{ padding: '0.34rem 0.6rem', borderRadius: '6px', border: '1px solid #fca5a5', backgroundColor: '#fee2e2', color: '#b91c1c', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                                    >
                                      Quitar
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}

                            <div style={{ gridColumn: '1 / -1', marginTop: '0.2rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                              <div className={styles.detailRowBetween}>
                                <span className={styles.detailLabel} style={{ margin: 0, textAlign: 'left', flex: '1 1 auto', minWidth: 0, wordBreak: 'break-word', fontSize: '0.8rem', fontWeight: 600 }}>
                                  💳 Método de Pago
                                </span>
                                <select
                                  value={tempMetodoPago || 'TRANSFERENCIA'}
                                  onChange={(e) => setTempMetodoPago(e.target.value)}
                                  style={{
                                    padding: '0.35rem 0.5rem',
                                    borderRadius: '6px',
                                    border: (tempMetodoPago || 'TRANSFERENCIA') !== (selectedTurno.metodoPago || 'TRANSFERENCIA') ? '2px solid #2e7d32' : '1px solid var(--border-color)',
                                    backgroundColor: 'var(--bg-secondary)',
                                    color: 'var(--text-primary)',
                                    fontSize: '13px',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    width: 'auto',
                                    minWidth: '115px',
                                    maxWidth: '140px',
                                    flexShrink: 0,
                                    boxSizing: 'border-box'
                                  }}
                                >
                                  <option value="TRANSFERENCIA">🏦 Transferencia</option>
                                  <option value="EFECTIVO">💵 Efectivo</option>
                                  <option value="AMBOS">🔀 Ambos</option>
                                </select>
                              </div>
                              {(tempMetodoPago || 'TRANSFERENCIA') !== (selectedTurno.metodoPago || 'TRANSFERENCIA') && (tempMetodoPago !== 'AMBOS') && (() => {
                                const todayArgIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
                                const selFechaIso = selectedTurno?.fecha ? new Date(selectedTurno.fecha).toISOString().split('T')[0] : '';
                                const willSyncNext = Boolean(selFechaIso && selFechaIso === todayArgIso && clientFutureTurnos.length > 0);
                                return (
                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
                                    <button
                                      type="button"
                                      disabled={savingMetodoPago}
                                      onClick={() => handleSaveMetodoPago(false)}
                                      className="btn btn-primary"
                                      style={{ fontSize: '0.75rem', padding: '0.32rem 0.8rem', backgroundColor: '#2e7d32', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 700, touchAction: 'manipulation' }}
                                    >
                                      {savingMetodoPago ? '⏳ Guardando...' : '💾 Guardar Método de Pago'}
                                    </button>
                                    {willSyncNext && (
                                      <span style={{ fontSize: '0.68rem', color: '#166534', fontWeight: 600, textAlign: 'right' }}>
                                        ↪️ Turno de hoy: también actualizará el siguiente turno agendado
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>

                            {/* Desglose de Pago Dividido "Ambos" (Efectivo + Transferencia) - D-151 / D-201 */}
                            {(tempMetodoPago || selectedTurno.metodoPago) === 'AMBOS' && (
                              <div style={{
                                gridColumn: '1 / -1',
                                backgroundColor: '#f8fafc',
                                border: '1px solid #cbd5e1',
                                borderRadius: '8px',
                                padding: '0.65rem 0.85rem',
                                marginTop: '0.35rem',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.45rem'
                              }}>
                                <div style={{ fontSize: '0.73rem', color: '#64748b', fontWeight: 600 }}>
                                  La suma debe coincidir con el total en la sesión
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                  <div>
                                    <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#166534', display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.2rem' }}>
                                      💵 Efectivo
                                    </label>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      value={formatMilesInput(tempMontoEfectivo ?? '')}
                                      onChange={(e) => {
                                        const clean = cleanMilesInput(e.target.value);
                                        const val = clean === '' ? '' : Number(clean);
                                        setTempMontoEfectivo(val);
                                      }}
                                      placeholder="$0"
                                      style={{ width: '100%', padding: '0.4rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem', fontWeight: 700 }}
                                    />
                                  </div>
                                  <div>
                                    <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1e40af', display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.2rem' }}>
                                      🏛️ Transferencia
                                    </label>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      value={formatMilesInput(tempMontoTransferencia ?? '')}
                                      onChange={(e) => {
                                        const clean = cleanMilesInput(e.target.value);
                                        const val = clean === '' ? '' : Number(clean);
                                        setTempMontoTransferencia(val);
                                      }}
                                      placeholder="$0"
                                      style={{ width: '100%', padding: '0.4rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem', fontWeight: 700 }}
                                    />
                                  </div>
                                </div>
                                {(() => {
                                  const sumSplit = Number(tempMontoEfectivo || 0) + Number(tempMontoTransferencia || 0);
                                  const matches = sumSplit === totalACobrarSesion;
                                  const isSplitDirty =
                                    (tempMetodoPago || 'TRANSFERENCIA') !== (selectedTurno.metodoPago || 'TRANSFERENCIA') ||
                                    String(tempMontoEfectivo ?? '') !== String(selectedTurno.montoEfectivo ?? '') ||
                                    String(tempMontoTransferencia ?? '') !== String(selectedTurno.montoTransferencia ?? '');
                                  return (
                                    <>
                                      <div style={{
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        color: matches ? '#16a34a' : '#dc2626',
                                        backgroundColor: matches ? '#f0fdf4' : '#fef2f2',
                                        padding: '0.3rem 0.55rem',
                                        borderRadius: '5px',
                                        marginTop: '0.15rem'
                                      }}>
                                        <span>Total ingresado: ${sumSplit.toLocaleString('es-AR')}</span>
                                        <span>{matches ? '✓ Coincide con el total' : `Faltan/Sobran $${Math.abs(totalACobrarSesion - sumSplit).toLocaleString('es-AR')}`}</span>
                                      </div>
                                      {isSplitDirty && (() => {
                                        const todayArgIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
                                        const selFechaIso = selectedTurno?.fecha ? new Date(selectedTurno.fecha).toISOString().split('T')[0] : '';
                                        const willSyncNext = Boolean(selFechaIso && selFechaIso === todayArgIso && clientFutureTurnos.length > 0);
                                        return (
                                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem', marginTop: '0.25rem' }}>
                                            <button
                                              type="button"
                                              disabled={savingSplitPago}
                                              onClick={() => handleSaveSplitPago(false)}
                                              className="btn btn-primary"
                                              style={{ fontSize: '0.76rem', padding: '0.35rem 0.85rem', backgroundColor: '#2e7d32', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 700, touchAction: 'manipulation' }}
                                            >
                                              {savingSplitPago ? '⏳ Guardando...' : '💾 Guardar Desglose'}
                                            </button>
                                            {willSyncNext && (
                                              <span style={{ fontSize: '0.68rem', color: '#166534', fontWeight: 600, textAlign: 'right' }}>
                                                ↪️ Turno de hoy: también actualizará el siguiente turno agendado
                                              </span>
                                            )}
                                          </div>
                                        );
                                      })()}
                                    </>
                                  );
                                })()}
                              </div>
                            )}

                            {(Number(selectedTurno.descuentoIndividualMonto || 0) > 0 || Number(selectedTurno.promoDescuentoMonto || 0) > 0) && (
                              <div style={{ gridColumn: '1 / -1', backgroundColor: 'rgba(148, 163, 184, 0.1)', borderRadius: '8px', padding: '0.5rem 0.75rem', marginBottom: '0.25rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem' }}>
                                {Number(selectedTurno.precioLista || 0) > 0 && (
                                  <div className={styles.detailRowBetween}>
                                    <span style={{ color: 'var(--text-secondary)' }}>Precio de lista</span>
                                    <span style={{ fontWeight: 600 }}>${Number(selectedTurno.precioLista).toLocaleString('es-AR')}</span>
                                  </div>
                                )}
                                {Number(selectedTurno.promoDescuentoMonto || 0) > 0 && (
                                  <div className={styles.detailRowBetween}>
                                    <span style={{ color: '#0369a1' }}>Promo por zonas</span>
                                    <span style={{ fontWeight: 600, color: '#0369a1' }}>-${Number(selectedTurno.promoDescuentoMonto).toLocaleString('es-AR')}</span>
                                  </div>
                                )}
                                {Number(selectedTurno.descuentoIndividualMonto || 0) > 0 && (
                                  <div className={styles.detailRowBetween}>
                                    <span style={{ color: '#92400e', fontWeight: 600 }}>
                                      Descuento individual ({Number(selectedTurno.descuentoIndividualPorcentaje || 0)}%)
                                    </span>
                                    <span style={{ fontWeight: 700, color: '#92400e' }}>-${Number(selectedTurno.descuentoIndividualMonto).toLocaleString('es-AR')}</span>
                                  </div>
                                )}
                                <div className={styles.detailRowBetween} style={{ borderTop: '1px dashed rgba(148, 163, 184, 0.45)', paddingTop: '0.2rem', marginTop: '0.1rem' }}>
                                  <span style={{ fontWeight: 700 }}>Total final</span>
                                  <span style={{ fontWeight: 800 }}>${Number(dynPrices.valorTotal).toLocaleString('es-AR')}</span>
                                </div>
                              </div>
                            )}

                            {Boolean(selectedTurno.descuentoTipo && selectedTurno.descuentoTipo !== 'NINGUNO' && selectedTurno.descuentoTipo !== 'SIN_DESCUENTO' && (dynPrices.bonificacion > 0 || (selectedTurno.bonificacion && selectedTurno.bonificacion > 0))) && (
                              <div className={styles.detailRowBetween} style={{ gridColumn: '1 / -1' }}>
                                <span className={styles.detailLabel} style={{ margin: 0, textAlign: 'left', flex: '1 1 auto', minWidth: 0, fontSize: '0.78rem', wordBreak: 'break-word' }}>
                                  Descuento Aplicado
                                </span>
                                <span className={styles.detailValue} style={{ color: '#ff5252', fontWeight: 700, margin: 0, textAlign: 'right', whiteSpace: 'nowrap', fontSize: '0.9rem', flexShrink: 0 }}>
                                  -${Number(dynPrices.bonificacion || selectedTurno.bonificacion).toLocaleString('es-AR')} ({selectedTurno.descuentoTipo === 'PORCENTAJE' ? `${selectedTurno.descuentoValor || Math.round((dynPrices.bonificacion / dynPrices.valorOriginal) * 100)}%` : `$${Number(selectedTurno.descuentoValor || dynPrices.bonificacion).toLocaleString('es-AR')}`})
                                </span>
                              </div>
                            )}

                            {/* Monto / Dinero a Favor del Cliente (D-151 / D-169 / D-170 / D-186 / D-199 sin auto-guardado en onBlur) */}
                            {(() => {
                              const clientSaldo = Number(selectedTurno.cliente?.saldoAFavor || 0);
                              const effValorTotal = Number(dynPrices?.valorTotal ?? selectedTurno.valorTotal ?? 0);
                              const effValorSena = Number(selectedTurno.valorSeña || 0);
                              const señaExcedente = Math.max(0, effValorSena - effValorTotal);
                              const isDineroDirty = String(tempDineroAFavor ?? '') !== String(initialDineroAFavor ?? '');
                              return (
                                <div style={{ gridColumn: '1 / -1', marginTop: '0.35rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                  <div className={styles.detailRowBetween} style={{ alignItems: 'center' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                      <span className={styles.detailLabel} style={{ fontSize: '0.8rem', fontWeight: 700, color: '#b45309', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                        🎁 DINERO A FAVOR
                                      </span>
                                      <span style={{ fontSize: '0.68rem', color: señaExcedente > 0 ? '#15803d' : (clientSaldo > 0 ? '#166534' : '#64748b'), fontWeight: (señaExcedente > 0 || clientSaldo > 0) ? 700 : 400 }}>
                                        {señaExcedente > 0
                                          ? `🎁 Seña excedente del turno anterior: $${señaExcedente.toLocaleString('es-AR')} (Pasa a la próxima sesión)`
                                          : (clientSaldo > 0 ? `Saldo disponible del cliente: $${clientSaldo.toLocaleString('es-AR')}` : 'Se aplicará en el próximo turno')}
                                      </span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                      <span style={{ fontWeight: 700, color: '#b45309' }}>$</span>
                                      <input
                                        type="text"
                                        inputMode="numeric"
                                        value={formatMilesInput(tempDineroAFavor)}
                                        onChange={(e) => {
                                          const clean = cleanMilesInput(e.target.value);
                                          const val = clean === '' ? '' : Number(clean);
                                          setTempDineroAFavor(val);
                                        }}
                                        placeholder="0"
                                        style={{
                                          width: '95px',
                                          padding: '0.3rem 0.45rem',
                                          borderRadius: '6px',
                                          border: '1px solid #f59e0b',
                                          backgroundColor: '#fffbeb',
                                          fontWeight: 700,
                                          textAlign: 'right',
                                          fontSize: '0.88rem',
                                          color: '#b45309'
                                        }}
                                      />
                                    </div>
                                  </div>
                                  {isDineroDirty && (
                                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                      <button
                                        type="button"
                                        disabled={savingDineroAFavor}
                                        onClick={() => handleSaveDineroAFavor(false)}
                                        className="btn btn-primary"
                                        style={{ fontSize: '0.76rem', padding: '0.32rem 0.8rem', backgroundColor: '#b45309', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 700, touchAction: 'manipulation' }}
                                      >
                                        {savingDineroAFavor ? '⏳ Guardando...' : '💾 Guardar Monto a Favor'}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                            {/* Accordion: Siguientes Turnos Agendados (D-162 / D-182) */}
                            {clientFutureTurnos.length > 0 && (
                              <div style={{
                                gridColumn: '1 / -1',
                                marginTop: '0.65rem',
                                marginBottom: '0.45rem',
                                border: '1px solid #e2e8f0',
                                borderRadius: '8px',
                                overflow: 'hidden',
                                backgroundColor: '#ffffff',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                              }}>
                                <button
                                  type="button"
                                  onClick={() => setIsFutureSenasOpen(!isFutureSenasOpen)}
                                  style={{
                                    width: '100%',
                                    padding: '0.55rem 0.75rem',
                                    backgroundColor: '#f8fafc',
                                    border: 'none',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    cursor: 'pointer',
                                    fontSize: '0.82rem',
                                    fontWeight: 700,
                                    color: '#1e293b'
                                  }}
                                >
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                    📅 Siguiente{clientFutureTurnos.length > 1 ? 's turnos agendados' : ' turno agendado'} ({clientFutureTurnos.length})
                                  </span>
                                  <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                                    {isFutureSenasOpen ? '▲ Ocultar' : '▼ Ver'}
                                  </span>
                                </button>
                                {isFutureSenasOpen && (
                                  <div style={{ padding: '0.5rem 0.6rem', width: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                                    {clientFutureTurnos.map((ft, idx) => {
                                      const isChecked = Boolean(selectedFutureSenas[ft.id]);
                                      const isFarthest = idx === clientFutureTurnos.length - 1;
                                      const ftDateFormatted = ft.fecha ? new Date(ft.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }) : '—';
                                      return (
                                        <div
                                          key={ft.id}
                                          style={{
                                            width: '100%',
                                            boxSizing: 'border-box',
                                            padding: '0.55rem 0.65rem',
                                            borderRadius: '8px',
                                            border: isChecked ? '1.5px solid #86efac' : '1px solid #e2e8f0',
                                            backgroundColor: isChecked ? '#f0fdf4' : '#f8fafc',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '0.35rem'
                                          }}
                                        >
                                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem', flexWrap: 'wrap' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                              <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#1e293b', whiteSpace: 'nowrap' }}>
                                                📅 {ftDateFormatted}
                                              </span>
                                              {isFarthest && (
                                                <span style={{ fontSize: '0.66rem', backgroundColor: '#e0e7ff', color: '#3730a3', padding: '2px 6px', borderRadius: '4px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                                  Más lejano
                                                </span>
                                              )}
                                              {ft.metodoPago && (
                                                <span style={{ fontSize: '0.66rem', backgroundColor: '#f1f5f9', color: '#334155', padding: '2px 6px', borderRadius: '4px', fontWeight: 700, whiteSpace: 'nowrap', border: '1px solid #e2e8f0' }}>
                                                  {ft.metodoPago === 'EFECTIVO' ? '💵 Efectivo' : ft.metodoPago === 'AMBOS' ? '🔀 Ambos' : '🏦 Transf.'}
                                                </span>
                                              )}
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginLeft: 'auto', flexShrink: 0 }}>
                                              <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#16a34a', whiteSpace: 'nowrap' }}>
                                                Seña: ${Number(ft.valorSeña || 0).toLocaleString('es-AR')}
                                              </span>
                                              <label
                                                style={{
                                                  display: 'inline-flex',
                                                  alignItems: 'center',
                                                  gap: '0.3rem',
                                                  cursor: 'pointer',
                                                  padding: '0.2rem 0.45rem',
                                                  borderRadius: '6px',
                                                  backgroundColor: isChecked ? '#dcfce7' : '#ffffff',
                                                  border: isChecked ? '1px solid #16a34a' : '1px solid #cbd5e1',
                                                  fontSize: '0.74rem',
                                                  fontWeight: 700,
                                                  color: isChecked ? '#166534' : '#334155',
                                                  whiteSpace: 'nowrap',
                                                  userSelect: 'none',
                                                  touchAction: 'manipulation'
                                                }}
                                              >
                                                <input
                                                  type="checkbox"
                                                  checked={isChecked}
                                                  onChange={() => handleToggleFutureSena(ft.id)}
                                                  style={{
                                                    width: '18px',
                                                    height: '18px',
                                                    margin: 0,
                                                    cursor: 'pointer',
                                                    accentColor: '#16a34a'
                                                  }}
                                                />
                                                <span>Cobrar</span>
                                              </label>
                                            </div>
                                          </div>
                                          <div style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.35, wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                                            <strong style={{ color: '#334155' }}>Zonas:</strong> {formatTurnoZonasList(ft.zonas)}
                                          </div>
                                        </div>
                                      );
                                    })}
                                    {sumSelectedFutureSenas > 0 && (
                                      <div style={{
                                        marginTop: '0.15rem',
                                        padding: '0.45rem 0.65rem',
                                        backgroundColor: '#f0fdf4',
                                        border: '1px solid #bbf7d0',
                                        borderRadius: '6px',
                                        fontSize: '0.8rem',
                                        fontWeight: 700,
                                        color: '#166534',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: '0.5rem'
                                      }}>
                                        <span>Señas seleccionadas a cobrar:</span>
                                        <span style={{ whiteSpace: 'nowrap' }}>+${sumSelectedFutureSenas.toLocaleString('es-AR')}</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        );
                      })()}
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>WhatsApp</span>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', marginTop: '0.2rem', flexWrap: 'wrap', width: '100%', boxSizing: 'border-box' }}>
                          <span className={styles.detailValue} style={{ minWidth: 0, wordBreak: 'break-word', flex: '1 1 auto' }}>
                            {selectedTurno.cliente?.whatsapp ? formatDisplayPhone(selectedTurno.cliente.whatsapp) : 'N/A'}
                          </span>
                          {selectedTurno.cliente?.whatsapp && (
                            <button
                              type="button"
                              onClick={() => handleOpenResendWpp(selectedTurno)}
                              title="Reenviar recordatorio o aviso por WhatsApp"
                              style={{
                                backgroundColor: '#16a34a',
                                border: '1px solid #15803d',
                                color: '#ffffff',
                                borderRadius: '6px',
                                padding: '0.25rem 0.55rem',
                                fontSize: '0.75rem',
                                cursor: 'pointer',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                whiteSpace: 'nowrap',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                                flexShrink: 0,
                                marginLeft: 'auto'
                              }}
                            >
                              📲 Reenviar
                            </button>
                          )}
                        </div>
                      </div>

                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Email</span>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', marginTop: '0.2rem', flexWrap: 'wrap', width: '100%', boxSizing: 'border-box' }}>
                          <span className={styles.detailValue} style={{ fontSize: '0.85rem', wordBreak: 'break-all', minWidth: 0, flex: '1 1 auto' }}>
                            {selectedTurno.cliente?.email || 'Sin email'}
                          </span>
                          {selectedTurno.cliente && (
                            <button
                              type="button"
                              onClick={() => handleOpenResendEmail(selectedTurno)}
                              title="Editar correo y reenviar aviso"
                              style={{
                                backgroundColor: '#4f46e5',
                                border: '1px solid #4338ca',
                                color: '#ffffff',
                                borderRadius: '6px',
                                padding: '0.25rem 0.55rem',
                                fontSize: '0.75rem',
                                cursor: 'pointer',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                whiteSpace: 'nowrap',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                                flexShrink: 0,
                                marginLeft: 'auto'
                              }}
                            >
                              ✏️ Reenviar
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {selectedTurno.clienteId && (
                    <div style={{
                      gridColumn: '1 / -1',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem',
                      marginTop: '0.25rem',
                      backgroundColor: 'rgba(255, 255, 255, 0.02)',
                      padding: '0.6rem 0.7rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      width: '100%',
                      boxSizing: 'border-box',
                      overflow: 'hidden'
                    }}>
                      {/* Fila 1: Fecha Primer Turno (Título a la izquierda, input fecha a la derecha) */}
                      <div style={{
                        display: 'flex',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.4rem',
                        paddingBottom: '0.4rem',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                        width: '100%',
                        boxSizing: 'border-box'
                      }}>
                        <span className={styles.detailLabel} style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.78rem', flex: '1 1 auto', minWidth: 0, wordBreak: 'break-word' }}>
                          📅 Fecha 1° Turno
                        </span>
                        <input
                          type="date"
                          value={tempClientFechaPrimerTurno}
                          disabled={currentUserRole === 'OPERADOR'}
                          onChange={(e) => {
                            setTempClientFechaPrimerTurno(e.target.value);
                            tempClientFechaPrimerTurnoRef.current = e.target.value;
                          }}
                          style={{
                            width: '135px',
                            maxWidth: '140px',
                            minWidth: '110px',
                            height: '42px',
                            flexShrink: 0,
                            padding: '0.35rem 0.45rem',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-secondary)',
                            color: 'var(--text-primary)',
                            fontSize: '16px',
                            fontWeight: 600,
                            textAlign: 'center',
                            boxSizing: 'border-box',
                            margin: 0,
                            touchAction: 'manipulation',
                            ...(currentUserRole === 'OPERADOR' ? { opacity: 0.75, cursor: 'not-allowed' } : {})
                          }}
                          title={currentUserRole === 'OPERADOR' ? 'Solo administradores pueden modificar la fecha del primer turno' : ''}
                        />
                      </div>

                      {/* Fila 2: Sesiones Realizadas (Título a la izquierda, input número a la derecha) */}
                      <div style={{
                        display: 'flex',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.4rem',
                        paddingTop: '0.2rem',
                        paddingBottom: '0.4rem',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                        width: '100%',
                        boxSizing: 'border-box'
                      }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem', flex: '1 1 auto', minWidth: 0 }}>
                          <span className={styles.detailLabel} style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.78rem', wordBreak: 'break-word' }}>
                            🔢 Sesiones Realizadas
                          </span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--color-gold)', fontWeight: 600 }}>
                            ({(selectedTurno.cliente?.turnos || []).filter(t => t.estado === 'REALIZADO').length} sis + {tempClientSesionesPrevias} prev)
                          </span>
                        </div>
                        <input
                          type="number"
                          min="0"
                          value={tempClientSesionesTotal}
                          disabled={currentUserRole === 'OPERADOR'}
                          onChange={(e) => handleTotalSesionesChange(e.target.value)}
                          style={{
                            width: '65px',
                            maxWidth: '75px',
                            minWidth: '55px',
                            height: '42px',
                            flexShrink: 0,
                            padding: '0.35rem 0.4rem',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-secondary)',
                            color: 'var(--text-primary)',
                            fontSize: '16px',
                            fontWeight: 700,
                            textAlign: 'center',
                            boxSizing: 'border-box',
                            margin: 0,
                            touchAction: 'manipulation',
                            ...(currentUserRole === 'OPERADOR' ? { opacity: 0.75, cursor: 'not-allowed' } : {})
                          }}
                          title={currentUserRole === 'OPERADOR' ? 'Solo administradores pueden modificar la cantidad de sesiones' : ''}
                        />
                      </div>

                      {/* Resumen de Zonas Realizadas (D-162) */}
                      {(() => {
                        const zonasSummary = getZonasRealizadasSummary(selectedTurno.cliente?.turnos);
                        return (
                          <div style={{
                            width: '100%',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            backgroundColor: 'rgba(255, 255, 255, 0.04)',
                            marginTop: '0.2rem',
                            marginBottom: '0.2rem',
                            boxSizing: 'border-box'
                          }}>
                            <button
                              type="button"
                              onClick={() => setIsZonasRealizadasOpen(!isZonasRealizadasOpen)}
                              style={{
                                width: '100%',
                                padding: '0.5rem 0.65rem',
                                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                                border: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                cursor: 'pointer',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                color: 'var(--text-primary)'
                              }}
                            >
                              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                📊 Zonas realizadas ({zonasSummary.length})
                              </span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                {isZonasRealizadasOpen ? '▲ Ocultar' : '▼ Ver'}
                              </span>
                            </button>
                            {isZonasRealizadasOpen && (
                              <div style={{ padding: '0.5rem 0.65rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                {zonasSummary.length === 0 ? (
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                                    Sin sesiones realizadas registradas
                                  </span>
                                ) : (
                                  zonasSummary.map((item, idx) => (
                                    <div key={idx} style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      fontSize: '0.78rem',
                                      padding: '0.2rem 0',
                                      borderBottom: idx < zonasSummary.length - 1 ? '1px solid rgba(255, 255, 255, 0.06)' : 'none'
                                    }}>
                                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.nombre}</span>
                                      <span style={{ fontWeight: 700, color: 'var(--color-gold)' }}>
                                        {item.count} {item.count === 1 ? 'vez' : 'veces'}
                                      </span>
                                    </div>
                                  ))
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Fila 3: Fecha de Cumpleaños (Día y Mes) */}
                      <div style={{
                        display: 'flex',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem',
                        paddingTop: '0.5rem',
                        paddingBottom: '0.5rem',
                        paddingLeft: '0.5rem',
                        paddingRight: '0.5rem',
                        backgroundColor: 'rgba(217, 119, 6, 0.08)',
                        borderRadius: '8px',
                        border: '1px solid rgba(217, 119, 6, 0.3)',
                        minHeight: '48px',
                        width: '100%',
                        boxSizing: 'border-box'
                      }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem', flex: '1 1 auto', minWidth: 0 }}>
                          <span style={{
                            color: '#d97706',
                            margin: 0,
                            fontSize: '0.85rem',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.35rem'
                          }}>
                            🎂 Cumpleaños
                          </span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                            Para saludo automático
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                          <select
                            id="clientBdayDaySelect"
                            value={tempClientBdayDay}
                            disabled={currentUserRole === 'OPERADOR'}
                            onChange={(e) => {
                              const dVal = e.target.value;
                              setTempClientBdayDay(dVal);
                              if (dVal && tempClientBdayMonth) {
                                const newIso = `2000-${tempClientBdayMonth.padStart(2, '0')}-${dVal.padStart(2, '0')}`;
                                setTempClientFechaNacimiento(newIso);
                              } else if (!dVal && !tempClientBdayMonth) {
                                setTempClientFechaNacimiento('');
                              }
                            }}
                            style={{
                              padding: '0.45rem 0.4rem',
                              borderRadius: '8px',
                              border: '1px solid var(--border-color)',
                              backgroundColor: 'var(--bg-secondary)',
                              color: 'var(--text-primary)',
                              fontSize: '16px',
                              fontWeight: 600,
                              textAlign: 'center',
                              minWidth: '68px',
                              height: '42px',
                              cursor: currentUserRole === 'OPERADOR' ? 'not-allowed' : 'pointer',
                              opacity: currentUserRole === 'OPERADOR' ? 0.75 : 1,
                              boxSizing: 'border-box',
                              touchAction: 'manipulation'
                            }}
                            title={currentUserRole === 'OPERADOR' ? 'Solo administradores pueden modificar el cumpleaños' : ''}
                          >
                            <option value="">Día</option>
                            {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                              <option key={day} value={String(day)}>{day}</option>
                            ))}
                          </select>

                          <select
                            id="clientBdayMonthSelect"
                            value={tempClientBdayMonth}
                            disabled={currentUserRole === 'OPERADOR'}
                            onChange={(e) => {
                              const mVal = e.target.value;
                              setTempClientBdayMonth(mVal);
                              if (tempClientBdayDay && mVal) {
                                const newIso = `2000-${mVal.padStart(2, '0')}-${tempClientBdayDay.padStart(2, '0')}`;
                                setTempClientFechaNacimiento(newIso);
                              } else if (!tempClientBdayDay && !mVal) {
                                setTempClientFechaNacimiento('');
                              }
                            }}
                            style={{
                              padding: '0.45rem 0.4rem',
                              borderRadius: '8px',
                              border: '1px solid var(--border-color)',
                              backgroundColor: 'var(--bg-secondary)',
                              color: 'var(--text-primary)',
                              fontSize: '16px',
                              fontWeight: 600,
                              textAlign: 'center',
                              minWidth: '78px',
                              height: '42px',
                              cursor: currentUserRole === 'OPERADOR' ? 'not-allowed' : 'pointer',
                              opacity: currentUserRole === 'OPERADOR' ? 0.75 : 1,
                              boxSizing: 'border-box',
                              touchAction: 'manipulation'
                            }}
                            title={currentUserRole === 'OPERADOR' ? 'Solo administradores pueden modificar el cumpleaños' : ''}
                          >
                            <option value="">Mes</option>
                            {['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'].map((name, i) => (
                              <option key={i + 1} value={String(i + 1)}>{name}</option>
                            ))}
                          </select>

                          {(tempClientBdayDay || tempClientBdayMonth) && currentUserRole !== 'OPERADOR' && (
                            <button
                              type="button"
                              title="Borrar cumpleaños"
                              onClick={() => {
                                setTempClientBdayDay('');
                                setTempClientBdayMonth('');
                                setTempClientFechaNacimiento('');
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#ff5252',
                                cursor: 'pointer',
                                fontSize: '16px',
                                padding: '0 6px',
                                minWidth: '32px',
                                minHeight: '42px',
                                lineHeight: 1
                              }}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>

                      {((tempClientFechaPrimerTurno || '') !== (initialClientFechaPrimerTurno || '') ||
                        Number(tempClientSesionesPrevias || 0) !== Number(selectedTurno.cliente?.sesionesPrevias || 0) ||
                        (tempClientFechaNacimiento || '') !== (initialClientFechaNacimiento || '') ||
                        (tempClientBdayDay || '') !== (initialClientBdayDay || '') ||
                        (tempClientBdayMonth || '') !== (initialClientBdayMonth || '')) && (
                        <button
                          type="button"
                          disabled={savingFechaSesiones}
                          onClick={() => handleSaveClientObservaciones(false, { section: 'fechaSesiones' })}
                          className="btn btn-primary"
                          style={{
                            alignSelf: 'flex-end',
                            marginTop: '0.4rem',
                            fontSize: '0.8rem',
                            padding: '0.4rem 0.9rem',
                            backgroundColor: '#2e7d32',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: 600,
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                            touchAction: 'manipulation'
                          }}
                        >
                          {savingFechaSesiones ? '⏳ Guardando...' : '💾 Guardar Fecha y Sesiones'}
                        </button>
                      )}
                    </div>
                  )}

                  {selectedTurno.clienteId && (
                    <div className={styles.detailItem} style={{ gridColumn: '1 / -1', marginTop: '1.25rem', paddingTop: '0.5rem', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
                      <label htmlFor="clientFrecuenciaSelect" className={styles.detailLabel} style={{ wordBreak: 'break-word', whiteSpace: 'normal', lineHeight: 1.25, cursor: 'pointer', marginBottom: '0.35rem' }}>
                        Frecuencia Estimada del Tratamiento (Semanas)
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem', flexWrap: 'wrap', width: '100%', boxSizing: 'border-box' }}>
                        <select
                          id="clientFrecuenciaSelect"
                          value={tempClientFrecuencia}
                          onChange={(e) => setTempClientFrecuencia(Number(e.target.value))}
                          style={{
                            padding: '0.55rem 0.65rem',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-secondary)',
                            color: 'var(--text-primary)',
                            fontSize: '16px',
                            fontWeight: 600,
                            minHeight: '44px',
                            flex: '1 1 140px',
                            minWidth: 0,
                            boxSizing: 'border-box',
                            touchAction: 'manipulation'
                          }}
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12].map(w => (
                            <option key={w} value={w}>Cada {w} semana{w > 1 ? 's' : ''}</option>
                          ))}
                        </select>
                        {Number(tempClientFrecuencia || 4) !== Number(selectedTurno.cliente?.frecuencia || 4) && (
                          <button
                            type="button"
                            disabled={savingFrecuencia}
                            onClick={() => handleSaveClientObservaciones(false, { section: 'frecuencia' })}
                            className="btn btn-primary"
                            style={{ fontSize: '0.75rem', padding: '0.4rem 0.75rem', backgroundColor: '#2e7d32', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0, touchAction: 'manipulation' }}
                          >
                            {savingFrecuencia ? '⏳ Guardando...' : '💾 Guardar Frecuencia'}
                          </button>
                        )}
                      </div>

                      {/* Último turno hace X semanas (D-162) */}
                      {(() => {
                        const prevInfo = getPreviousTurnoWeeksInfo(selectedTurno);
                        if (!prevInfo) return null;
                        return (
                          <div style={{
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: 'var(--text-secondary)',
                            marginTop: '0.45rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.35rem'
                          }}>
                            <span>📅</span>
                            <span>
                              Último turno hace: <strong style={{ color: 'var(--color-gold)' }}>{prevInfo.weeks} {prevInfo.weeks === 1 ? 'semana' : 'semanas'}</strong> ({prevInfo.dateFormatted})
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {selectedTurno.cliente && (
                    <div className={styles.detailItem} style={{ gridColumn: '1 / -1', marginTop: '0.25rem' }}>
                      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', background: 'rgba(255,255,255,0.03)', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600 }}>
                          <input
                            type="checkbox"
                            checked={selectedTurno.cliente.enviarNotificaciones !== false}
                            onChange={async (e) => {
                              const nextVal = e.target.checked;
                              setSelectedTurno(prev => ({
                                ...prev,
                                cliente: { ...prev.cliente, enviarNotificaciones: nextVal }
                              }));
                              try {
                                await fetch(`/api/admin/clientes/${selectedTurno.cliente.id}`, {
                                  method: 'PUT',
                                  headers: { 'Content-Type': 'application/json' },
                                  credentials: 'include',
                                  body: JSON.stringify({ enviarNotificaciones: nextVal })
                                });
                                showToast(nextVal ? 'Notificaciones activadas para el cliente.' : 'Notificaciones pausadas.');
                              } catch (err) {
                                console.error('Error toggling notif in agenda modal:', err);
                              }
                            }}
                            style={{ width: '1.1rem', height: '1.1rem', cursor: 'pointer', accentColor: '#16a34a' }}
                          />
                          <span>🔔 Notificaciones Automáticas</span>
                        </label>

                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600 }}>
                          <input
                            type="checkbox"
                            checked={Boolean(selectedTurno.cliente.recibioResena)}
                            onChange={async (e) => {
                              const nextVal = e.target.checked;
                              setSelectedTurno(prev => ({
                                ...prev,
                                cliente: { ...prev.cliente, recibioResena: nextVal }
                              }));
                              setAppointments(prevList => prevList.map(t => {
                                if (t.cliente?.id === selectedTurno.cliente?.id) {
                                  return { ...t, cliente: { ...t.cliente, recibioResena: nextVal } };
                                }
                                return t;
                              }));
                              try {
                                await fetch(`/api/admin/clientes/${selectedTurno.cliente.id}`, {
                                  method: 'PUT',
                                  headers: { 'Content-Type': 'application/json' },
                                  credentials: 'include',
                                  body: JSON.stringify({ recibioResena: nextVal })
                                });
                                showToast(nextVal ? 'Marcado: ya recibió / envió reseña de Google ⭐' : 'Marcado: pendiente de reseña.');
                              } catch (err) {
                                console.error('Error toggling recibioResena in agenda modal:', err);
                              }
                            }}
                            style={{ width: '1.1rem', height: '1.1rem', cursor: 'pointer', accentColor: '#eab308' }}
                          />
                          <span>⭐ Reseña de Google Solicitada</span>
                        </label>

                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600 }}>
                          <input
                            type="checkbox"
                            checked={Boolean(selectedTurno.cliente.permitirReprogramacionCorta)}
                            onChange={async (e) => {
                              const nextVal = e.target.checked;
                              setSelectedTurno(prev => ({
                                ...prev,
                                cliente: { ...prev.cliente, permitirReprogramacionCorta: nextVal }
                              }));
                              setAppointments(prevList => prevList.map(t => {
                                if (t.cliente?.id === selectedTurno.cliente?.id) {
                                  return { ...t, cliente: { ...t.cliente, permitirReprogramacionCorta: nextVal } };
                                }
                                return t;
                              }));
                              try {
                                await fetch(`/api/admin/clientes/${selectedTurno.cliente.id}`, {
                                  method: 'PUT',
                                  headers: { 'Content-Type': 'application/json' },
                                  credentials: 'include',
                                  body: JSON.stringify({ permitirReprogramacionCorta: nextVal })
                                });
                                showToast(nextVal ? 'Habilitada reprogramación < 72hs por autogestión (1 sola vez).' : 'Reprogramación < 72hs bloqueada.');
                              } catch (err) {
                                console.error('Error toggling permitirReprogramacionCorta in agenda modal:', err);
                              }
                            }}
                            style={{ width: '1.1rem', height: '1.1rem', cursor: 'pointer', accentColor: '#2563eb' }}
                          />
                          <span>🔄 Reprogramar &lt; 72hs Autogestión</span>
                        </label>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600 }}>
                            <input
                              type="checkbox"
                              checked={Boolean(selectedTurno.cliente?.excepcionSena)}
                              onChange={async (e) => {
                                const nextVal = e.target.checked;
                                const optimisticDate = nextVal
                                  ? (selectedTurno.cliente?.excepcionSenaFecha || new Date().toISOString())
                                  : null;
                                setSelectedTurno(prev => ({
                                  ...prev,
                                  cliente: { ...prev.cliente, excepcionSena: nextVal, excepcionSenaFecha: optimisticDate }
                                }));
                                setAppointments(prevList => prevList.map(t => {
                                  if (t.cliente?.id === selectedTurno.cliente?.id) {
                                    return { ...t, cliente: { ...t.cliente, excepcionSena: nextVal, excepcionSenaFecha: optimisticDate } };
                                  }
                                  return t;
                                }));
                                try {
                                  const res = await fetch(`/api/admin/clientes/${selectedTurno.cliente.id}`, {
                                    method: 'PUT',
                                    headers: { 'Content-Type': 'application/json' },
                                    credentials: 'include',
                                    body: JSON.stringify({ excepcionSena: nextVal })
                                  });
                                  const updatedCl = res.ok ? await res.json().catch(() => null) : null;
                                  if (updatedCl && updatedCl.excepcionSenaFecha !== undefined) {
                                    setSelectedTurno(prev => prev ? ({
                                      ...prev,
                                      cliente: { ...prev.cliente, excepcionSena: Boolean(updatedCl.excepcionSena), excepcionSenaFecha: updatedCl.excepcionSenaFecha }
                                    }) : null);
                                    setAppointments(prevList => prevList.map(t => {
                                      if (t.cliente?.id === selectedTurno.cliente?.id) {
                                        return { ...t, cliente: { ...t.cliente, excepcionSena: Boolean(updatedCl.excepcionSena), excepcionSenaFecha: updatedCl.excepcionSenaFecha } };
                                      }
                                      return t;
                                    }));
                                  }
                                  showToast(nextVal ? 'Marcado: Excepción de seña aplicada activada para este cliente.' : 'Marcado: Excepción de seña desactivada.');
                                } catch (err) {
                                  console.error('Error toggling excepcionSena in agenda modal:', err);
                                }
                              }}
                              style={{ width: '1.1rem', height: '1.1rem', cursor: 'pointer', accentColor: '#16a34a' }}
                            />
                            <span>🛡️ Excepción de seña aplicada</span>
                          </label>
                          {Boolean(selectedTurno.cliente?.excepcionSena) && (
                            <div style={{ marginLeft: '1.55rem', fontSize: '0.76rem', fontWeight: 600, color: '#15803d' }}>
                              📅 Fecha de excepción: {selectedTurno.cliente?.excepcionSenaFecha
                                ? new Date(selectedTurno.cliente.excepcionSenaFecha).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric' })
                                : new Date().toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric' })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {currentUserRole !== 'OPERADOR' && (
                    <div className={styles.detailItem} style={{ gridColumn: '1 / -1' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem', gap: '0.4rem', width: '100%' }}>
                        <span className={styles.detailLabel} style={{ flex: '1 1 auto', minWidth: 0, wordBreak: 'break-word', color: '#15803d', fontWeight: 800 }}>
                          📝 Observaciones Generales del Cliente
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpandedObsGeneral(prev => !prev)}
                          style={{
                            flexShrink: 0,
                            background: 'rgba(255,255,255,0.06)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-secondary)',
                            borderRadius: '6px',
                            padding: '0.2rem 0.55rem',
                            fontSize: '0.72rem',
                            cursor: 'pointer',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {expandedObsGeneral ? '⤡ Reducir' : '⤢ Ampliar'}
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem' }}>
                        <textarea
                          value={tempClientObservaciones}
                          onChange={(e) => setTempClientObservaciones(e.target.value)}
                          placeholder="Escribe observaciones generales del cliente que se guardarán para todos sus turnos..."
                          rows={expandedObsGeneral ? 8 : 2}
                          style={{
                            width: '100%',
                            height: expandedObsGeneral ? '180px' : '65px',
                            padding: '0.55rem',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-secondary)',
                            color: 'var(--text-primary)',
                            fontSize: '16px',
                            resize: 'vertical',
                            boxSizing: 'border-box',
                            transition: 'height 0.2s ease',
                            touchAction: 'auto',
                            WebkitUserSelect: 'text',
                            userSelect: 'text'
                          }}
                        />
                        {(tempClientObservaciones || '') !== (selectedTurno.cliente?.observaciones || '') ? (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#b45309' }}>⚠️ Cambios sin guardar</span>
                            <button
                              type="button"
                              disabled={savingObsGenerales}
                              onClick={() => handleSaveClientObservaciones(false, { section: 'obsGenerales' })}
                              className="btn btn-primary"
                              style={{
                                fontSize: '0.8rem',
                                padding: '0.4rem 0.9rem',
                                backgroundColor: '#2e7d32',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                                touchAction: 'manipulation'
                              }}
                            >
                              {savingObsGenerales ? '⏳ Guardando...' : '💾 Guardar Observaciones'}
                            </button>
                          </div>
                        ) : (
                          <span style={{ alignSelf: 'flex-end', fontSize: '0.72rem', fontWeight: 600, color: '#15803d' }}>✓ Guardado</span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className={styles.detailItem} style={{ gridColumn: '1 / -1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem', gap: '0.4rem', width: '100%' }}>
                      <span className={styles.detailLabel} style={{ color: 'var(--color-gold)', flex: '1 1 auto', minWidth: 0, wordBreak: 'break-word' }}>
                        🛡️ Observaciones del Operador (Potencia, Clínica, Indicaciones)
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedNotasGonzalo(prev => !prev)}
                        style={{
                          flexShrink: 0,
                          background: 'rgba(212, 165, 77, 0.1)',
                          border: '1px solid #d4a54d60',
                          color: 'var(--color-gold)',
                          borderRadius: '6px',
                          padding: '0.2rem 0.55rem',
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {expandedNotasGonzalo ? '⤡ Reducir' : '⤢ Ampliar'}
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem' }}>
                      {recoveredDraftNotas && (
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#b45309', backgroundColor: '#fffbeb', border: '1px solid #f59e0b', borderRadius: '6px', padding: '0.35rem 0.55rem' }}>
                          📝 Borrador local sin guardar recuperado. Presioná <strong>Guardar Notas Operador</strong> para confirmarlo.
                        </div>
                      )}
                      <textarea
                        value={tempClientNotasGonzalo}
                        onChange={(e) => setTempClientNotasGonzalo(e.target.value)}
                        placeholder="Potencia utilizada (J), tolerancia al dolor, zonas sensibles o notas clínicas..."
                        rows={expandedNotasGonzalo ? 8 : 3}
                        style={{
                          width: '100%',
                          height: expandedNotasGonzalo ? '200px' : '75px',
                          padding: '0.55rem',
                          borderRadius: '8px',
                          border: (tempClientNotasGonzalo || '').trim() !== getBaselineNotasGonzalo(selectedTurno).trim()
                            ? '2px solid #2e7d32'
                            : '1px solid #d4a54d50',
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--text-primary)',
                          fontSize: '16px',
                          resize: 'vertical',
                          boxSizing: 'border-box',
                          transition: 'height 0.2s ease',
                          touchAction: 'auto',
                          WebkitUserSelect: 'text',
                          userSelect: 'text'
                        }}
                      />
                      {(tempClientNotasGonzalo || '').trim() !== getBaselineNotasGonzalo(selectedTurno).trim() ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#b45309' }}>⚠️ Cambios sin guardar</span>
                          <button
                            type="button"
                            disabled={savingNotasOperador}
                            onClick={() => handleSaveNotasOperador(false)}
                            className="btn btn-primary"
                            style={{
                              fontSize: '0.82rem',
                              padding: '0.45rem 0.95rem',
                              backgroundColor: '#2e7d32',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                              touchAction: 'manipulation'
                            }}
                          >
                            {savingNotasOperador ? '⏳ Guardando...' : '💾 Guardar Notas Operador'}
                          </button>
                        </div>
                      ) : (
                        <span style={{ alignSelf: 'flex-end', fontSize: '0.72rem', fontWeight: 600, color: '#15803d' }}>✓ Guardado</span>
                      )}
                    </div>
                  </div>

                  <div className={styles.detailItem} style={{ gridColumn: '1 / -1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem', gap: '0.4rem', width: '100%' }}>
                      <span className={styles.detailLabel} style={{ color: '#1d4ed8', fontWeight: 700, flex: '1 1 auto', minWidth: 0, wordBreak: 'break-word' }}>
                        📝 Comentarios de este Turno (Exclusivos de esta cita)
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedTurnoObs(prev => !prev)}
                        style={{
                          flexShrink: 0,
                          background: 'rgba(29, 78, 216, 0.1)',
                          border: '1px solid rgba(29, 78, 216, 0.4)',
                          color: '#1d4ed8',
                          borderRadius: '6px',
                          padding: '0.2rem 0.55rem',
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {expandedTurnoObs ? '⤡ Reducir' : '⤢ Ampliar'}
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem' }}>
                      <textarea
                        value={tempTurnoObservaciones}
                        onChange={(e) => setTempTurnoObservaciones(e.target.value)}
                        placeholder="Comentarios exclusivos de este turno (no se repiten en turnos futuros)..."
                        rows={expandedTurnoObs ? 8 : 3}
                        style={{
                          width: '100%',
                          height: expandedTurnoObs ? '180px' : '70px',
                          padding: '0.55rem',
                          borderRadius: '8px',
                          border: '1px solid rgba(29, 78, 216, 0.45)',
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--text-primary)',
                          fontSize: '16px',
                          resize: 'vertical',
                          boxSizing: 'border-box',
                          transition: 'height 0.2s ease',
                          touchAction: 'auto',
                          WebkitUserSelect: 'text',
                          userSelect: 'text'
                        }}
                      />
                      {tempTurnoObservaciones !== (selectedTurno.observaciones || '') ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#b45309' }}>⚠️ Cambios sin guardar</span>
                          <button
                            type="button"
                            disabled={savingTurnoObs}
                            onClick={() => handleSaveTurnoObservaciones(false)}
                            className="btn btn-primary"
                            style={{ fontSize: '0.78rem', padding: '0.4rem 0.9rem', backgroundColor: '#1d4ed8', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, touchAction: 'manipulation' }}
                          >
                            {savingTurnoObs ? '⏳ Guardando...' : '💾 Guardar Comentarios del Turno'}
                          </button>
                        </div>
                      ) : (
                        <span style={{ alignSelf: 'flex-end', fontSize: '0.72rem', fontWeight: 600, color: '#15803d' }}>✓ Guardado</span>
                      )}
                    </div>
                  </div>

                  {/* Turno comisionable (Captador / Promotor) */}
                  <div style={{
                    marginTop: '0.85rem',
                    padding: '0.75rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(212, 165, 77, 0.08)',
                    border: '1px solid rgba(212, 165, 77, 0.35)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        🎯 Turno comisionable
                      </span>
                      {tempComisionUsuarioId && (
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#16a34a' }}>
                          Comisión estimada: ${Math.round((Number(selectedTurno.valorTotal || 0) * Number(tempComisionPorcentaje || 0)) / 100).toLocaleString('es-AR')}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: '0.65rem', alignItems: 'center' }}>
                      <div>
                        <select
                          value={tempComisionUsuarioId}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTempComisionUsuarioId(val);
                            if (val) {
                              const picked = usuariosList.find(u => String(u.id) === String(val));
                              setTempComisionPorcentaje(picked ? (picked.comisionTurnoPct || 0) : 0);
                            } else {
                              setTempComisionPorcentaje(0);
                              setTempComisionGestion('');
                            }
                          }}
                          style={{
                            width: '100%',
                            padding: '0.45rem 0.6rem',
                            borderRadius: '7px',
                            border: '1.5px solid #cbd5e1',
                            fontSize: '0.86rem',
                            fontWeight: 600,
                            backgroundColor: '#ffffff',
                            color: '#1e293b'
                          }}
                        >
                          <option value="">-- Sin comisión --</option>
                          {usuariosList.map(u => (
                            <option key={`comision-u-${u.id}`} value={u.id}>
                              {u.nombre} ({u.comisionTurnoPct || 0}%)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          disabled={!tempComisionUsuarioId}
                          value={tempComisionPorcentaje}
                          onChange={(e) => setTempComisionPorcentaje(e.target.value === '' ? '' : Math.max(0, Math.min(100, Number(e.target.value))))}
                          placeholder="0"
                          style={{
                            width: '100%',
                            padding: '0.45rem 1.6rem 0.45rem 0.6rem',
                            borderRadius: '7px',
                            border: '1.5px solid #cbd5e1',
                            fontSize: '0.86rem',
                            fontWeight: 700,
                            textAlign: 'right',
                            backgroundColor: tempComisionUsuarioId ? '#ffffff' : '#f1f5f9',
                            color: '#1e293b'
                          }}
                        />
                        <span style={{ position: 'absolute', right: '0.55rem', fontWeight: 800, color: 'var(--color-gold)', pointerEvents: 'none' }}>%</span>
                      </div>
                    </div>

                    {(() => {
                      const detElig = getEligibleComisionGestiones({
                        currentTurno: selectedTurno,
                        cliente: selectedTurno?.cliente
                      });
                      if (detElig.options.length === 0) return null;
                      const safeDetGestion = detElig.options.some(o => o.value === tempComisionGestion)
                        ? tempComisionGestion
                        : '';
                      return (
                        <div>
                          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '0.25rem' }}>
                            🏷️ Gestión
                          </label>
                          <select
                            disabled={!tempComisionUsuarioId}
                            value={safeDetGestion}
                            onChange={(e) => setTempComisionGestion(e.target.value)}
                            style={{
                              width: '100%',
                              padding: '0.45rem 0.6rem',
                              borderRadius: '7px',
                              border: '1.5px solid #cbd5e1',
                              fontSize: '0.86rem',
                              fontWeight: 600,
                              backgroundColor: tempComisionUsuarioId ? '#ffffff' : '#f1f5f9',
                              color: '#1e293b'
                            }}
                          >
                            <option value="">-- Seleccionar gestión --</option>
                            {detElig.options.map(opt => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </div>
                      );
                    })()}

                    {(tempComisionUsuarioId !== (selectedTurno.comisionUsuarioId || '') || Number(tempComisionPorcentaje || 0) !== Number(selectedTurno.comisionPorcentaje || 0) || (tempComisionGestion || '') !== (selectedTurno.comisionGestion || '')) && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.2rem' }}>
                        <button
                          type="button"
                          disabled={savingComision}
                          onClick={() => handleSaveComisionTurno(false)}
                          className="btn btn-primary"
                          style={{ fontSize: '0.78rem', padding: '0.35rem 0.85rem', backgroundColor: '#d4a54d', color: '#000', fontWeight: 700, border: 'none', borderRadius: '6px' }}
                        >
                          {savingComision ? 'Guardando...' : '💾 Guardar Comisión'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions Panel */}
                <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem', paddingBottom: '2rem', width: '100%', boxSizing: 'border-box' }}>
                  <span className={styles.detailLabel} style={{ display: 'block', marginBottom: '0.75rem' }}>Acciones Rápidas</span>
                  <div className={styles.quickActionsGrid}>
                    {selectedTurno.clienteId && (
                      <button
                        type="button"
                        onClick={() => {
                          requestWithUnsavedGuard({
                            actionVerb: 'abrir la ficha del cliente',
                            onProceed: () => {
                              captureAgendaScroll(selectedTurno.id);
                              safeUnlockBodyScroll();
                              const dateStr = selectedDate ? toYYYYMMDD(selectedDate) : '';
                              try {
                                sessionStorage.setItem('clientes_return_agenda', JSON.stringify({
                                  date: dateStr,
                                  view: viewMode,
                                  turnoId: selectedTurno.id,
                                  ts: Date.now()
                                }));
                              } catch {}
                              window.location.href = `/admin/clientes?id=${selectedTurno.clienteId}&from=agenda&date=${dateStr}&view=${viewMode}&turnoId=${selectedTurno.id}`;
                            }
                          });
                        }}
                        className="btn"
                        style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#7a1e1e', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}
                      >
                        📁 Ficha Cliente
                      </button>
                    )}
                    {selectedTurno.clienteId && selectedTurno.estado !== 'REALIZADO' && currentUserRole !== 'OPERADOR' && (
                      <button
                        type="button"
                        onClick={() => handleScheduleNextTurn(selectedTurno)}
                        className="btn"
                        style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#2e7d32', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}
                      >
                        📅 Siguiente Turno
                      </button>
                    )}
                    {selectedTurno.estado !== 'REALIZADO' && selectedTurno.estado !== 'CANCELADO' && selectedTurno.estado !== 'BLOQUEADO' && currentUserRole !== 'OPERADOR' && (
                      <button
                        type="button"
                        onClick={() => handleReprogramarTurno(selectedTurno)}
                        className="btn"
                        style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#0284c7', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}
                      >
                        🔄 Reprogramar
                      </button>
                    )}
                    {currentUserRole !== 'OPERADOR' && (
                      <button
                        type="button"
                        onClick={() => {
                          requestWithUnsavedGuard({
                            actionVerb: 'editar el turno',
                            onProceed: async ({ didSave }) => {
                              let baseTurno = selectedTurno;
                              try {
                                const freshRes = await fetch(`/api/admin/turnos/${selectedTurno.id}?_t=${Date.now()}`, {
                                  credentials: 'include',
                                  cache: 'no-store'
                                });
                                if (freshRes.ok) {
                                  const freshData = await freshRes.json().catch(() => null);
                                  if (freshData && !freshData.error) {
                                    baseTurno = freshData;
                                    selectedTurnoRef.current = freshData;
                                    setSelectedTurno(freshData);
                                  }
                                }
                              } catch (_) {}

                              const hasDiscount = (baseTurno.bonificacion || 0) > 0;
                              const { preselectedZoneIds, hasOtros, otrosTexto, otrosPrecio } = extractZoneSelection(baseTurno.zonas, zones);
                              const dynPrices = getUpdatedTurnoPrices(baseTurno);
                              const dbInitialObs = (baseTurno.cliente?.observaciones ?? (didSave ? (tempClientObservaciones || '') : '')).trim();
                              const dbInitialNotas = getBaselineNotasGonzalo(baseTurno).trim();
                              const dbInitialTurnoObs = (baseTurno.observaciones || '').trim();
                              const dbInitialFreq = baseTurno.cliente?.frecuencia || (didSave ? (tempClientFrecuencia || 4) : 4);
                              const resolvedMetodo = baseTurno.metodoPago || (didSave ? (tempMetodoPago || 'TRANSFERENCIA') : 'TRANSFERENCIA');
                              const resolvedOperador = baseTurno.operadorId || (didSave ? (tempOperadorId || '') : '');
                              const resolvedComUser = baseTurno.comisionUsuarioId || (didSave ? (tempComisionUsuarioId || '') : '');
                              const resolvedComPct = baseTurno.comisionPorcentaje !== undefined && baseTurno.comisionPorcentaje !== null
                                ? baseTurno.comisionPorcentaje
                                : (didSave ? Number(tempComisionPorcentaje || 0) : 0);
                              const resolvedComGest = baseTurno.comisionGestion || (didSave ? (tempComisionGestion || '') : '');

                              setEditTurno({
                                isInitialEdit: true,
                                initialValorTotal: Number(dynPrices.valorTotal || baseTurno.valorTotal || 0),
                                initialValorSeña: Number(baseTurno.valorSeña || 0),
                                initialZoneIds: [...preselectedZoneIds],
                                initialHasOtros: Boolean(hasOtros),
                                initialOtrosTexto: (otrosTexto || '').trim(),
                                initialOtrosPrecio: String(otrosPrecio || ''),
                                initialObservaciones: dbInitialObs,
                                initialNotasGonzalo: dbInitialNotas,
                                initialTurnoObservaciones: dbInitialTurnoObs,
                                initialFrecuencia: dbInitialFreq,
                                fechaStr: typeof baseTurno.fecha === 'string' ? baseTurno.fecha.split('T')[0] : toYYYYMMDD(baseTurno.fecha),
                                horaInicio: baseTurno.horaInicio,
                                horaFin: baseTurno.horaFin,
                                estado: baseTurno.estado,
                                metodoPago: resolvedMetodo,
                                valorTotal: dynPrices.valorTotal,
                                valorSeña: baseTurno.valorSeña,
                                manualTotalOverride: undefined,
                                manualSeñaOverride: baseTurno.valorSeña !== undefined ? Number(baseTurno.valorSeña) : undefined,
                                descuentoTipo: baseTurno.descuentoTipo || (hasDiscount ? 'PESOS' : 'NINGUNO'),
                                descuentoValor: baseTurno.descuentoValor !== undefined && baseTurno.descuentoValor !== null && baseTurno.descuentoValor !== '' ? baseTurno.descuentoValor : (hasDiscount ? dynPrices.bonificacion : ''),
                                bonificacion: dynPrices.bonificacion,
                                autoTotal: dynPrices.valorTotal,
                                autoTotalZonas: dynPrices.valorOriginal,
                                autoSeña: baseTurno.valorSeña,
                                selectedZoneIds: preselectedZoneIds,
                                observaciones: dbInitialObs,
                                notasGonzalo: dbInitialNotas,
                                turnoObservaciones: dbInitialTurnoObs,
                                frecuencia: dbInitialFreq,
                                operadorId: resolvedOperador,
                                hasOtros: Boolean(hasOtros),
                                otrosTexto: otrosTexto || '',
                                otrosPrecio: otrosPrecio || '',
                                comisionUsuarioId: resolvedComUser,
                                comisionPorcentaje: resolvedComPct,
                                comisionGestion: resolvedComGest
                              });
                              setIsEditing(true);
                            }
                          });
                        }}
                        className="btn"
                        style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#d4a54d', color: '#000', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}
                      >
                        ✏️ Editar Turno
                      </button>
                    )}
                    {selectedTurno.estado === 'PENDIENTE_AUTORIZACION' && currentUserRole !== 'OPERADOR' && (
                      <button type="button" onClick={() => handleUpdateStatus(selectedTurno.id, 'SEÑADO')} className="btn" style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#2e7d32', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}>
                        ✓ Aprobar
                      </button>
                    )}
                    {selectedTurno.estado !== 'REALIZADO' && selectedTurno.estado !== 'CANCELADO' && selectedTurno.estado !== 'BLOQUEADO' && (
                      <button type="button" onClick={() => handleUpdateStatus(selectedTurno.id, 'REALIZADO')} className="btn" style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#16a34a', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}>
                        ✓ Realizado
                      </button>
                    )}
                    {selectedTurno.estado !== 'REALIZADO' && selectedTurno.estado !== 'CANCELADO' && selectedTurno.estado !== 'BLOQUEADO' && (
                      <button type="button" onClick={() => handleUpdateStatus(selectedTurno.id, 'REALIZADO', 'FINALIZADO')} className="btn" style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#1e40af', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}>
                        🏁 Finalizar
                      </button>
                    )}
                    {selectedTurno.estado !== 'REALIZADO' && selectedTurno.estado !== 'CANCELADO' && selectedTurno.estado !== 'BLOQUEADO' && (
                      <button type="button" onClick={() => handleUpdateStatus(selectedTurno.id, 'REALIZADO', 'MANTENIMIENTO')} className="btn" style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#1565c0', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}>
                        🛠️ Mantenimiento
                      </button>
                    )}
                    {selectedTurno.estado !== 'REALIZADO' && selectedTurno.estado !== 'CANCELADO' && selectedTurno.estado !== 'BLOQUEADO' && (
                      <button type="button" onClick={() => handleUpdateStatus(selectedTurno.id, 'REALIZADO', 'VA_A_AVISAR')} className="btn" style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#d97706', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}>
                        ⏳ Va a Avisar
                      </button>
                    )}
                    {selectedTurno.estado !== 'REALIZADO' && selectedTurno.estado !== 'NO_ASISTIO' && selectedTurno.estado !== 'CANCELADO' && selectedTurno.estado !== 'BLOQUEADO' && (
                      <button type="button" onClick={() => handleUpdateStatus(selectedTurno.id, 'NO_ASISTIO')} className="btn" style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#ef6c00', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}>
                        ❌ No Asistió
                      </button>
                    )}
                    {selectedTurno.estado !== 'REALIZADO' && selectedTurno.estado !== 'CANCELADO' && selectedTurno.estado !== 'BLOQUEADO' && currentUserRole !== 'OPERADOR' && (
                      <button type="button" onClick={() => handleUpdateStatus(selectedTurno.id, 'CANCELADO')} className="btn" style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#c62828', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}>
                        ✕ Cancelar
                      </button>
                    )}
                    {(selectedTurno.estado === 'CANCELADO' || selectedTurno.estado === 'NO_ASISTIO') && currentUserRole !== 'OPERADOR' && (
                      <button type="button" onClick={() => handleUpdateStatus(selectedTurno.id, 'SEÑADO')} className="btn" style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#2e7d32', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}>
                        🔄 Reactivar
                      </button>
                    )}
                    {selectedTurno.estado !== 'BLOQUEADO' && currentUserRole !== 'OPERADOR' && (
                      <a href={getWhatsAppLink(selectedTurno.cliente?.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn" style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#25D366', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box', textDecoration: 'none' }}>
                        💬 WhatsApp
                      </a>
                    )}
                    {selectedTurno.cliente?.whatsapp && !selectedTurno.cliente?.recibioResena && currentUserRole !== 'OPERADOR' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const reviewMsg = `Hola, si podes me dejas tu calificación o comentario en nuestro perfil de Google 🙏 para que otros usuarios puedan tener una referencia de mi trabajo y atención 📖, ya que con esto me ayudas un montón 😄\nEl link es el siguiente: https://g.page/r/CZHRtLKRQ2dPEBE/review`;
                          const cleanPhone = selectedTurno.cliente?.whatsapp?.replace(/\D/g, '');
                          const link = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(reviewMsg)}`;
                          window.open(link, '_blank');
                          showToast('Abriendo WhatsApp para pedir reseña en Google ⭐');

                          if (selectedTurno.cliente?.id) {
                            try {
                              await fetch(`/api/admin/clientes/${selectedTurno.cliente.id}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                credentials: 'include',
                                body: JSON.stringify({ recibioResena: true })
                              });
                              setSelectedTurno(prev => ({
                                ...prev,
                                cliente: { ...prev.cliente, recibioResena: true }
                              }));
                              setAppointments(prevList => prevList.map(t => {
                                if (t.cliente?.id === selectedTurno.cliente?.id) {
                                  return { ...t, cliente: { ...t.cliente, recibioResena: true } };
                                }
                                return t;
                              }));
                            } catch (err) {
                              console.error('Error al actualizar recibioResena:', err);
                            }
                          }
                        }}
                        className="btn"
                        style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#eab308', color: '#000', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}
                      >
                        ⭐ Mandar Reseña
                      </button>
                    )}
                    {currentUserRole !== 'OPERADOR' && (
                      <button
                        type="button"
                        onClick={() => window.open(`/admin/recibos/${selectedTurno.id}`, '_blank')}
                        className="btn"
                        style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#0284c7', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}
                      >
                        📄 Ver Recibo Oficial
                      </button>
                    )}
                    {selectedTurno.cliente?.whatsapp && currentUserRole !== 'OPERADOR' && (
                      <button
                        type="button"
                        onClick={() => handleSendReceiptWhatsApp(selectedTurno)}
                        className="btn"
                        style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#16a34a', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box' }}
                      >
                        📲 Recibo WhatsApp
                      </button>
                    )}
                    {selectedTurno.cliente?.email && currentUserRole !== 'OPERADOR' && (
                      <button
                        type="button"
                        onClick={() => handleSendReceipt(selectedTurno.id)}
                        disabled={sendingReceipt[selectedTurno.id]}
                        className="btn"
                        style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#5c6bc0', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box', opacity: sendingReceipt[selectedTurno.id] ? 0.7 : 1 }}
                      >
                        {sendingReceipt[selectedTurno.id] ? 'Enviando...' : '🧾 Recibo Email'}
                      </button>
                    )}
                    {currentUserRole !== 'OPERADOR' && (
                      <button type="button" onClick={() => handleDeleteTurno(selectedTurno.id)} className="btn" style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', backgroundColor: '#c62828', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.35rem', width: '100%', minHeight: '46px', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', cursor: 'pointer', boxSizing: 'border-box', gridColumn: '1 / -1' }}>
                        🗑️ Eliminar
                      </button>
                    )}
                  </div>

                  {/* Botón ergonómico inferior para cerrar la ficha con el pulgar */}
                  <div style={{ marginTop: '1.25rem', width: '100%', boxSizing: 'border-box' }}>
                    <button
                      type="button"
                      onTouchStart={handleCloseBtnTouchStart}
                      onTouchEnd={handleCloseBtnTouchEnd}
                      onClick={triggerSafeCloseDetails}
                      className="btn"
                      style={{
                        width: '100%',
                        minHeight: '46px',
                        padding: '0.65rem 1rem',
                        fontSize: '0.9rem',
                        fontWeight: 700,
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        color: 'var(--text-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        touchAction: 'manipulation',
                        WebkitTapHighlightColor: 'transparent',
                        cursor: 'pointer',
                        boxSizing: 'border-box'
                      }}
                    >
                      ✕ Cerrar Ficha
                    </button>
                  </div>
                </div>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* UNSAVED CHANGES CONFIRMATION MODAL (iOS WebKit safe, portaled above Details modal - D-199) */}
      {unsavedConfirmModal && typeof document !== 'undefined' && createPortal(
        <div
          className={styles.modalOverlay}
          style={{ zIndex: 10050 }}
          onClick={() => {
            if (!isSavingBeforeExit) setUnsavedConfirmModal(null);
          }}
        >
          <div
            className={`premium-border ${styles.modalContent}`}
            style={{ maxWidth: '430px', width: '92%', padding: '1.25rem', boxSizing: 'border-box' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.12rem', color: '#d97706', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              ⚠️ Tenés cambios sin guardar
            </h3>
            <p style={{ margin: '0 0 0.65rem 0', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Realizaste modificaciones que todavía no guardaste antes de <strong>{unsavedConfirmModal.actionVerb}</strong>:
            </p>
            {Array.isArray(unsavedConfirmModal.changedLabels) && unsavedConfirmModal.changedLabels.length > 0 && (
              <ul style={{ margin: '0 0 1rem 0', paddingLeft: '1.2rem', fontSize: '0.84rem', color: 'var(--text-primary)', fontWeight: 600, display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                {unsavedConfirmModal.changedLabels.map((lbl, idx) => (
                  <li key={idx}>{lbl}</li>
                ))}
              </ul>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <button
                type="button"
                disabled={isSavingBeforeExit}
                onClick={unsavedConfirmModal.onSaveAndProceed}
                className="btn"
                style={{
                  width: '100%',
                  minHeight: '46px',
                  padding: '0.7rem 1rem',
                  borderRadius: '8px',
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  border: 'none',
                  cursor: 'pointer',
                  touchAction: 'manipulation'
                }}
              >
                {isSavingBeforeExit ? '⏳ Guardando cambios...' : '💾 Guardar y continuar'}
              </button>
              <button
                type="button"
                disabled={isSavingBeforeExit}
                onClick={unsavedConfirmModal.onDiscardAndProceed}
                className="btn"
                style={{
                  width: '100%',
                  minHeight: '46px',
                  padding: '0.68rem 1rem',
                  borderRadius: '8px',
                  backgroundColor: '#dc2626',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  border: 'none',
                  cursor: 'pointer',
                  touchAction: 'manipulation'
                }}
              >
                🗑️ Descartar cambios y salir
              </button>
              <button
                type="button"
                disabled={isSavingBeforeExit}
                onClick={() => setUnsavedConfirmModal(null)}
                className="btn"
                style={{
                  width: '100%',
                  minHeight: '44px',
                  padding: '0.62rem 1rem',
                  borderRadius: '8px',
                  backgroundColor: 'transparent',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  touchAction: 'manipulation'
                }}
              >
                Volver a la ficha
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* CANCELLATION MODAL */}
      {cancelModalTurno && typeof document !== 'undefined' && createPortal(
        <div
          className={styles.modalOverlay}
          style={{ zIndex: 10000 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !isCanceling) {
              setCancelModalTurno(null);
            }
          }}
        >
          <div className={`glass-card premium-border ${styles.modalContent}`} style={{ maxWidth: '480px', width: '100%', boxSizing: 'border-box' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 style={{ fontSize: '1.2rem', color: '#e53935', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <span>✕</span> Cancelar Turno
              </h3>
              <button type="button" onClick={() => setCancelModalTurno(null)} className={styles.closeBtn}>&times;</button>
            </div>

            <div style={{ padding: '0.5rem 0 1rem 0', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)', padding: '0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                  {cancelModalTurno.cliente?.nombreCompleto || cancelModalTurno.nombre || 'Cliente'}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  📅 {formatLocalDate(cancelModalTurno.fecha)} — ⏰ {cancelModalTurno.horaInicio} a {cancelModalTurno.horaFin} hs
                </div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#2e7d32', marginTop: '0.5rem' }}>
                  Seña Abonada: ${Number(cancelModalTurno.valorSeña || 0).toLocaleString('es-AR')}
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                ¿Cómo deseas proceder con la seña abonada por el cliente?
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button
                  type="button"
                  disabled={isCanceling}
                  onClick={() => executeCancelTurno(cancelModalTurno.id, true)}
                  className="btn"
                  style={{
                    backgroundColor: '#1b5e20',
                    color: '#ffffff',
                    border: '1px solid #2e7d32',
                    padding: '0.85rem 1rem',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.92rem',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: '0.25rem',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.95rem' }}>
                    🟢 Conservar Seña a Favor del Cliente
                  </span>
                  <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.85)', fontWeight: 400 }}>
                    Excepción: la seña de ${Number(cancelModalTurno.valorSeña || 0).toLocaleString('es-AR')} queda guardada en su ficha para su próxima sesión.
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isCanceling}
                  onClick={() => executeCancelTurno(cancelModalTurno.id, false)}
                  className="btn"
                  style={{
                    backgroundColor: '#b71c1c',
                    color: '#ffffff',
                    border: '1px solid #c62828',
                    padding: '0.85rem 1rem',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.92rem',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: '0.25rem',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.95rem' }}>
                    🔴 Retener Seña (Sin Reembolso)
                  </span>
                  <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.85)', fontWeight: 400 }}>
                    Cancelación habitual: la seña se retiene para cubrir el costo de reserva según las políticas.
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isCanceling}
                  onClick={() => setCancelModalTurno(null)}
                  className="btn"
                  style={{
                    backgroundColor: 'transparent',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-color)',
                    padding: '0.65rem 1rem',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    marginTop: '0.25rem'
                  }}
                >
                  Volver sin Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 2: New Manual Turno */}
      {isNewOpen && typeof document !== 'undefined' && createPortal(
        <div
          className={styles.modalOverlay}
          style={{ zIndex: 10000 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              handleCloseNewModal();
            }
          }}
        >
          <div className={`glass-card premium-border ${styles.modalContent}`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: '550px', width: '100%', boxSizing: 'border-box' }}>
            <div className={styles.modalHeader}>
              <h3 style={{ fontSize: '1.2rem', color: 'var(--color-gold)' }}>Agendar Nuevo Turno</h3>
              <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleCloseNewModal(); }} className={styles.closeBtn}>&times;</button>
            </div>

            <form onSubmit={handleCreateTurno}>
              <div className={styles.detailGrid}>
                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1', position: 'relative' }}>
                  <label className={styles.inputLabel}>Nombre del Cliente *</label>
                  <input
                    type="text"
                    value={newTurno.nombre || ''}
                    onChange={(e) => {
                      const n = e.target.value;
                      setNewTurno(prev => ({
                        ...prev,
                        nombre: n,
                        nombreCompleto: `${n} ${prev.apellido || ''}`.trim(),
                        clienteId: null
                      }));
                      setShowAutocomplete(true);
                    }}
                    onFocus={() => setShowAutocomplete(true)}
                    onBlur={() => {
                      setTimeout(() => setShowAutocomplete(false), 250);
                    }}
                    required
                    placeholder="Ej. Juan"
                    autoComplete="off"
                  />
                  {showAutocomplete && newTurno.nombre && allClients.filter(c => {
                    const normQ = (newTurno.nombre || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
                    const normName = (c.nombreCompleto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                    return normName.includes(normQ);
                  }).length > 0 && (
                    <ul style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      backgroundColor: '#1d1d1d',
                      border: '1px solid #7a1e1e',
                      borderRadius: '4px',
                      zIndex: 1000,
                      maxHeight: '150px',
                      overflowY: 'auto',
                      listStyle: 'none',
                      margin: 0,
                      padding: 0,
                      boxShadow: '0 4px 6px rgba(0,0,0,0.3)'
                    }}>
                      {allClients
                        .filter(c => {
                          const normQ = (newTurno.nombre || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
                          const normName = (c.nombreCompleto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                          return normName.includes(normQ);
                        })
                        .map(client => (
                          <li
                            key={client.id}
                            style={{
                              padding: '8px 12px',
                              cursor: 'pointer',
                              borderBottom: '1px solid #282a2b',
                              fontSize: '0.9rem',
                              color: '#fff',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center'
                            }}
                            onMouseDown={() => {
                              let targetDateStr = newTurno.fechaStr;
                              if (isNextScheduling && client.turnos && client.turnos.length > 0) {
                                const lastTurno = client.turnos[0];
                                const lastDate = new Date(lastTurno.fecha);
                                const freqWeeks = client.frecuencia || 4;
                                lastDate.setDate(lastDate.getDate() + (freqWeeks * 7));
                                targetDateStr = toYYYYMMDD(lastDate);
                              }

                              const fullName = client.nombreCompleto || '';
                              let nombreVal = fullName;
                              let apellidoVal = '';
                              const lastSpaceIdx = fullName.lastIndexOf(' ');
                              if (lastSpaceIdx !== -1) {
                                nombreVal = fullName.substring(0, lastSpaceIdx);
                                apellidoVal = fullName.substring(lastSpaceIdx + 1);
                              }

                              const lastTurno = client.turnos && client.turnos.length > 0 ? client.turnos[0] : null;
                              const clientLastSeña = lastTurno && lastTurno.valorSeña !== undefined ? Number(lastTurno.valorSeña) : undefined;
                              const { countryCode, number, customCode } = parsePhoneCountryAndNumber(client.whatsapp);

                              setNewTurno(prev => ({
                                ...prev,
                                nombreCompleto: fullName,
                                nombre: nombreVal,
                                apellido: apellidoVal,
                                whatsapp: number,
                                whatsappCountry: countryCode,
                                whatsappCustomCode: customCode,
                                email: client.email,
                                dni: client.dni || '',
                                clienteId: client.id,
                                fechaStr: targetDateStr,
                                enviarNotificaciones: client.enviarNotificaciones !== false,
                                ...(clientLastSeña !== undefined ? { valorSeña: clientLastSeña, manualSeñaOverride: clientLastSeña } : {}),
                                ...(lastTurno?.metodoPago ? { metodoPago: lastTurno.metodoPago } : {})
                              }));

                              // Fetch detailed last turno info
                              fetch(`/api/admin/turnos/ultimo-cliente?clienteId=${client.id}`)
                                .then(res => res.json())
                                .then(data => {
                                  if (data.found) {
                                    setLastClientTurnoInfo(data);
                                    if (data.zonas && Array.isArray(data.zonas) && data.zonas.length > 0) {
                                      const zoneIds = data.zonas.filter(z => z.id !== 'otros').map(z => String(z.id));
                                      const hasOtros = data.zonas.some(z => z.id === 'otros');
                                      const otrosZone = data.zonas.find(z => z.id === 'otros');
                                      setNewTurno(prev => ({
                                        ...prev,
                                        selectedZoneIds: zoneIds.length > 0 ? zoneIds : prev.selectedZoneIds,
                                        hasOtros: hasOtros,
                                        otrosTexto: otrosZone ? (otrosZone.nombre?.replace(/^Otros:\s*/, '') || '') : prev.otrosTexto,
                                        otrosPrecio: otrosZone ? otrosZone.precio : prev.otrosPrecio,
                                        ...(data.metodoPago ? { metodoPago: data.metodoPago } : {}),
                                        ...(Number(data.saldoAFavor || 0) > 0 && data.estado !== 'CANCELADO'
                                          ? { señaEstado: 'SALDO_A_FAVOR' }
                                          : (data.señaEstado === 'CONSERVADA' || Number(data.saldoAFavor || 0) > 0
                                              ? { valorSeña: Number(data.saldoAFavor || data.valorSeña || 0), manualSeñaOverride: Number(data.saldoAFavor || data.valorSeña || 0), señaEstado: 'SALDO_A_FAVOR' }
                                              : {}))
                                      }));
                                    } else if (data.metodoPago) {
                                      setNewTurno(prev => ({ ...prev, metodoPago: data.metodoPago }));
                                    }
                                  } else if (data && data.clienteId) {
                                    setLastClientTurnoInfo(data);
                                  } else {
                                    setLastClientTurnoInfo(null);
                                  }
                                })
                                .catch(err => console.error('Error fetching last client info:', err));

                              if (isNextScheduling && targetDateStr) {
                                setSelectedDate(new Date(targetDateStr + 'T00:00:00'));
                              }
                              
                              setShowAutocomplete(false);
                            }}
                          >
                            <span>{client.nombreCompleto}</span>
                             <span style={{ fontSize: '0.75rem', color: '#d4a54d' }}>{formatDisplayPhone(client.whatsapp)}</span>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>

                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.inputLabel}>Apellido del Cliente *</label>
                  <input
                    type="text"
                    value={newTurno.apellido || ''}
                    onChange={(e) => {
                      const a = e.target.value;
                      setNewTurno(prev => ({
                        ...prev,
                        apellido: a,
                        nombreCompleto: `${prev.nombre || ''} ${a}`.trim(),
                        clienteId: null
                      }));
                    }}
                    required
                    placeholder="Ej. Pérez"
                    autoComplete="off"
                  />
                </div>

                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.inputLabel}>DNI del Cliente (Opcional)</label>
                  <input
                    type="text"
                    value={newTurno.dni}
                    onChange={(e) => setNewTurno({ ...newTurno, dni: e.target.value })}
                    placeholder="Ej. 12345678"
                  />
                </div>

                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.inputLabel}>WhatsApp *</label>
                  <PhoneInput
                    countryCode={newTurno.whatsappCountry || '54'}
                    onCountryChange={(code) => setNewTurno({ ...newTurno, whatsappCountry: code })}
                    customCode={newTurno.whatsappCustomCode || ''}
                    onCustomCodeChange={(code) => setNewTurno({ ...newTurno, whatsappCustomCode: code })}
                    phoneNumber={newTurno.whatsapp || ''}
                    onPhoneChange={(num) => setNewTurno({ ...newTurno, whatsapp: num })}
                    required
                  />
                </div>

                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.inputLabel}>Email *</label>
                  <input
                    type="email"
                    value={newTurno.email}
                    onChange={(e) => setNewTurno({ ...newTurno, email: e.target.value })}
                    required
                    placeholder="Ej. cliente@correo.com"
                  />
                </div>

                {/* Date on full row */}
                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.inputLabel}>Fecha *</label>
                  <input
                    type="date"
                    value={newTurno.fechaStr}
                    onChange={(e) => setNewTurno({ ...newTurno, fechaStr: e.target.value })}
                    required
                  />
                </div>

                {/* Hora Inicio and Hora Fin side-by-side */}
                <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                  <div className={styles.inputGroup} style={{ flex: 1 }}>
                    <label className={styles.inputLabel}>Hora Inicio *</label>
                    <input
                      type="time"
                      value={newTurno.horaInicio}
                      onChange={(e) => {
                        const newStart = e.target.value;
                        const oldStart = newTurno.horaInicio;
                        const oldEnd = newTurno.horaFin;
                        let duration = timeToMinutes(oldEnd) - timeToMinutes(oldStart);
                        if (isNaN(duration) || duration <= 0) {
                          duration = 30; // fallback
                        }
                        const newEnd = addMinutesToTime(newStart, duration);
                        setNewTurno(prev => ({
                          ...prev,
                          horaInicio: newStart,
                          horaFin: newEnd,
                          autoHoraFin: newEnd
                        }));
                      }}
                      required
                    />
                  </div>
                  <div className={styles.inputGroup} style={{ flex: 1 }}>
                    <label className={styles.inputLabel}>Hora Fin (Calculado)</label>
                    <input
                      type="time"
                      value={newTurno.horaFin}
                      onChange={(e) => setNewTurno(prev => ({ ...prev, horaFin: e.target.value, manualHoraFinOverride: true }))}
                      required
                    />
                  </div>
                </div>

                {/* Zones Checkboxes Grouped by Services (Fase 2) */}
                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <label className={styles.inputLabel} style={{ margin: 0 }}>Seleccionar Servicios y Zonas *</label>
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      {(newTurno.selectedZoneIds?.length || 0) + (newTurno.hasOtros ? 1 : 0)} seleccionadas
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', opacity: newTurno.estado === 'BLOQUEADO' ? 0.5 : 1, pointerEvents: newTurno.estado === 'BLOQUEADO' ? 'none' : 'auto' }}>
                    {(() => {
                      const depilacionGroup = groupedZonesByService.find(g => g.nombre?.toLowerCase().includes('depilaci')) || groupedZonesByService[0];
                      const activeNewServiceGroup = (newTurno.hasOtros && depilacionGroup)
                        ? depilacionGroup
                        : groupedZonesByService.find(g =>
                            (newTurno.selectedZoneIds || []).some(id => g.zonas.some(gz => String(gz.id) === String(id)))
                          );
                      const visibleNewGroups = activeNewServiceGroup
                        ? [activeNewServiceGroup]
                        : groupedZonesByService;
                      return visibleNewGroups.map(group => {
                      const selectedInGroup = (newTurno.selectedZoneIds || []).filter(id => group.zonas.some(gz => String(gz.id) === String(id))).length;
                      const isExpanded = expandedServices[`new-${group.id}`] !== undefined ? expandedServices[`new-${group.id}`] : (selectedInGroup > 0 || visibleNewGroups.length === 1);

                      return (
                        <div 
                          key={group.id} 
                          style={{ 
                            border: selectedInGroup > 0 ? '1.5px solid #7a1f1e' : '1px solid var(--border-color)', 
                            borderRadius: '8px', 
                            overflow: 'hidden',
                            backgroundColor: 'var(--bg-secondary)',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <div 
                            onClick={() => toggleServiceAccordion(`new-${group.id}`)}
                            style={{ 
                              display: 'flex', 
                              justifyContent: 'space-between', 
                              alignItems: 'center', 
                              padding: '0.65rem 0.85rem', 
                              cursor: 'pointer',
                              backgroundColor: selectedInGroup > 0 ? 'rgba(122, 31, 30, 0.06)' : 'rgba(255, 255, 255, 0.03)',
                              userSelect: 'none'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{group.nombre}</span>
                              {selectedInGroup > 0 && (
                                <span style={{ backgroundColor: '#7a1f1e', color: '#ffffff', fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '12px' }}>
                                  {selectedInGroup} {selectedInGroup === 1 ? 'zona' : 'zonas'}
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                              {isExpanded ? '▲ Cerrar' : '▼ Abrir'}
                            </span>
                          </div>

                          {isExpanded && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.5rem', padding: '0.75rem', maxHeight: '180px', overflowY: 'auto', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
                              {group.zonas.map(z => {
                                const isChecked = (newTurno.selectedZoneIds || []).some(id => String(id) === String(z.id));
                                return (
                                  <div key={z.id} onClick={() => toggleNewTurnoZone(z.id)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', padding: '0.2rem 0' }}>
                                    <input type="checkbox" checked={isChecked} readOnly style={{ width: 'auto', cursor: 'pointer' }} />
                                    <span style={{ fontWeight: isChecked ? 700 : 400 }}>{z.nombre}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                      });
                    })()}

                    {/* OTROS Checkbox */}
                    <div 
                      onClick={() => setNewTurno(prev => ({ ...prev, manualTotalOverride: undefined, manualSeñaOverride: prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : prev.valorSeña, hasOtros: !prev.hasOtros }))}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px dashed var(--border-color)', backgroundColor: newTurno.hasOtros ? 'rgba(122, 31, 30, 0.05)' : 'transparent' }}
                    >
                      <input type="checkbox" checked={newTurno.hasOtros || false} readOnly style={{ width: 'auto', cursor: 'pointer' }} />
                      <span style={{ fontWeight: 'bold' }}>+ Agregar Zona Extra no listada (Otros)</span>
                    </div>
                  </div>
                </div>

                {newTurno.hasOtros && (
                  <div style={{ gridColumn: '1 / -1', marginTop: '-0.25rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', padding: '0.85rem 0.95rem', borderRadius: '10px', border: '1px solid #e6ded4', backgroundColor: '#fcfaf7' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                      <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#1e293b' }}>
                        Zonas Extra (Otros)
                      </span>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        Seleccioná una subzona cargada en configuración.
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1e293b' }}>Valor Zonas Extras ($):</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="Ej. 15.000"
                          value={formatMilesInput(newTurno.otrosPrecio ?? '')}
                          onChange={(e) => {
                            const val = cleanMilesInput(e.target.value);
                            setNewTurno(prev => ({
                              ...prev,
                              otrosPrecio: val,
                              manualTotalOverride: undefined,
                              manualSeñaOverride: prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : prev.valorSeña
                            }));
                          }}
                          style={{ width: '160px', padding: '0.35rem 0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: '0.88rem', fontWeight: 600 }}
                        />
                      </div>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Este precio se ingresa manualmente y no está vinculado a las subzonas.
                      </span>
                    </div>

                    {/* Lista dinámica de zonas extras con selector desplegable */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.15rem' }}>
                      {(() => {
                        const currentItems = (newTurno.otrosTexto !== '' && newTurno.otrosTexto !== undefined && newTurno.otrosTexto !== null)
                          ? newTurno.otrosTexto.split(/,\s*/)
                          : [''];
                        return (currentItems.length > 0 ? currentItems : ['']).map((item, idx) => {
                          const isBonificado = item.toLowerCase().includes('(bonificado)');
                          const cleanItemName = item.replace(/\s*\(bonificado\)/i, '').trim();
                          const isCommentMode = cleanItemName === OTROS_COMENTARIO_SENTINEL
                            || cleanItemName.startsWith(`${OTROS_COMENTARIO_SENTINEL}:`)
                            || Boolean(cleanItemName && !zonasOtrosList.includes(cleanItemName));
                          const commentValue = cleanItemName === OTROS_COMENTARIO_SENTINEL
                            ? ''
                            : cleanItemName.startsWith(`${OTROS_COMENTARIO_SENTINEL}:`)
                              ? cleanItemName.slice(OTROS_COMENTARIO_SENTINEL.length + 1)
                              : (isCommentMode ? cleanItemName : '');
                          return (
                            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155', minWidth: '90px', flexShrink: 0 }}>
                                  Zona Extra {idx + 1}
                                </span>
                                <label style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  color: isBonificado ? '#15803d' : '#64748b',
                                  backgroundColor: isBonificado ? '#dcfce7' : '#f1f5f9',
                                  border: `1.5px solid ${isBonificado ? '#86efac' : '#cbd5e1'}`,
                                  padding: '0.28rem 0.5rem',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  userSelect: 'none',
                                  flexShrink: 0
                                }}
                                title="Si está marcado como Bonificado, no se cobra y se indica en el turno y mensajes"
                                >
                                  <input
                                    type="checkbox"
                                    checked={isBonificado}
                                    onChange={(e) => {
                                      const isChecked = e.target.checked;
                                      const updatedItem = isChecked
                                        ? (cleanItemName ? `${cleanItemName} (Bonificado)` : '')
                                        : cleanItemName;
                                      const list = [...currentItems];
                                      list[idx] = updatedItem;
                                      setNewTurno({ ...newTurno, otrosTexto: list.join(', ') });
                                    }}
                                    style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: '#16a34a' }}
                                  />
                                  <span>{isBonificado ? '🎁 Bonificado' : 'Bonificado'}</span>
                                </label>
                                <select
                                  value={isCommentMode ? OTROS_COMENTARIO_SENTINEL : cleanItemName}
                                  onChange={(e) => {
                                    const chosen = e.target.value;
                                    const list = (newTurno.otrosTexto !== '' && newTurno.otrosTexto !== undefined && newTurno.otrosTexto !== null)
                                      ? newTurno.otrosTexto.split(/,\s*/)
                                      : [''];
                                    if (chosen === OTROS_COMENTARIO_SENTINEL) {
                                      list[idx] = OTROS_COMENTARIO_SENTINEL;
                                    } else {
                                      list[idx] = chosen ? (isBonificado ? `${chosen} (Bonificado)` : chosen) : '';
                                    }
                                    setNewTurno({ ...newTurno, otrosTexto: list.join(', ') });
                                  }}
                                  style={{ flex: '1 1 140px', minWidth: '120px', padding: '0.42rem 0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#1e293b', fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}
                                >
                                  <option value="">Seleccionar subzona...</option>
                                  <option value={OTROS_COMENTARIO_SENTINEL}>Comentarios</option>
                                  {zonasOtrosList.map((sz, sIdx) => (
                                    <option key={`${sz}-${sIdx}`} value={sz}>{sz}</option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const list = (newTurno.otrosTexto !== '' && newTurno.otrosTexto !== undefined && newTurno.otrosTexto !== null)
                                      ? newTurno.otrosTexto.split(/,\s*/)
                                      : [''];
                                    list.splice(idx, 1);
                                    if (list.length === 0) {
                                      setNewTurno(prev => ({ ...prev, hasOtros: false, otrosTexto: '', otrosPrecio: 0 }));
                                    } else {
                                      setNewTurno(prev => ({ ...prev, otrosTexto: list.join(', ') }));
                                    }
                                  }}
                                  style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '16px',
                                    border: '1px solid #fecaca',
                                    backgroundColor: '#fff5f5',
                                    color: '#dc2626',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    fontSize: '0.9rem',
                                    flexShrink: 0
                                  }}
                                  title="Eliminar esta zona extra"
                                >
                                  🗑️
                                </button>
                              </div>
                              {isCommentMode && (
                                <input
                                  type="text"
                                  value={commentValue}
                                  onChange={(e) => {
                                    const typed = e.target.value.replace(/,/g, ' -');
                                    const baseVal = typed.trim()
                                      ? `${OTROS_COMENTARIO_SENTINEL}:${typed}`
                                      : OTROS_COMENTARIO_SENTINEL;
                                    const list = [...currentItems];
                                    list[idx] = isBonificado && typed.trim() ? `${baseVal} (Bonificado)` : baseVal;
                                    setNewTurno({ ...newTurno, otrosTexto: list.join(', ') });
                                  }}
                                  placeholder="Escribí una aclaración (ej: Sin zona del ombligo, solo borde...)"
                                  style={{
                                    width: '100%',
                                    padding: '0.45rem 0.65rem',
                                    borderRadius: '8px',
                                    border: '1.5px solid #d97706',
                                    backgroundColor: '#fffbeb',
                                    color: '#1e293b',
                                    fontSize: '0.88rem',
                                    fontWeight: 500,
                                    boxSizing: 'border-box'
                                  }}
                                />
                              )}
                            </div>
                          );
                        });
                      })()}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const list = (newTurno.otrosTexto !== '' && newTurno.otrosTexto !== undefined && newTurno.otrosTexto !== null)
                          ? newTurno.otrosTexto.split(/,\s*/)
                          : [''];
                        list.push('');
                        setNewTurno({ ...newTurno, otrosTexto: list.join(', ') });
                      }}
                      style={{
                        width: '100%',
                        marginTop: '0.25rem',
                        padding: '0.45rem',
                        borderRadius: '8px',
                        border: '1.5px solid #7a1f1e',
                        backgroundColor: '#ffffff',
                        color: '#7a1f1e',
                        fontWeight: 700,
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.35rem'
                      }}
                    >
                      + Agregar otra zona
                    </button>
                  </div>
                )}

                {/* Total de Venta and Seña Recibida */}
                {newTurno.hasOtros ? (
                  <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                    <div className={styles.inputGroup} style={{ flex: 1 }}>
                      <label className={styles.inputLabel}>Zonas Normales ($)</label>
                      <input
                        type="text"
                        value={`$${Number(newTurno.autoTotalZonas || 0).toLocaleString('es-AR')}`}
                        disabled
                        style={{ backgroundColor: 'rgba(255,255,255,0.05)', fontWeight: 600 }}
                      />
                    </div>
                    <div className={styles.inputGroup} style={{ flex: 1 }}>
                      <label className={styles.inputLabel}>Total Turno Base ($)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatMilesInput(newTurno.valorTotal ?? '')}
                        onChange={(e) => {
                          const val = cleanMilesInput(e.target.value);
                          setNewTurno(prev => ({
                            ...prev,
                            valorTotal: val,
                            manualTotalOverride: val
                          }));
                        }}
                        required
                      />
                    </div>
                    <div className={styles.inputGroup} style={{ flex: 1 }}>
                      <label className={styles.inputLabel}>Seña Recibida ($)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatMilesInput(newTurno.valorSeña ?? '')}
                        onChange={(e) => {
                          const val = cleanMilesInput(e.target.value);
                          setNewTurno(prev => ({
                            ...prev,
                            valorSeña: val,
                            manualSeñaOverride: val
                          }));
                        }}
                        required
                        placeholder="Auto-calculado al elegir zona"
                      />
                      {renderNewTurnoSenaNotices()}
                    </div>
                  </div>
                ) : (
                  <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                    <div className={styles.inputGroup} style={{ flex: 1 }}>
                      <label className={styles.inputLabel}>Total de Venta ($)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatMilesInput(newTurno.valorTotal ?? '')}
                        onChange={(e) => {
                          const val = cleanMilesInput(e.target.value);
                          setNewTurno(prev => ({
                            ...prev,
                            valorTotal: val,
                            manualTotalOverride: val
                          }));
                        }}
                        required
                        placeholder="Auto-calculado al elegir zona"
                      />
                    </div>
                    <div className={styles.inputGroup} style={{ flex: 1 }}>
                      <label className={styles.inputLabel}>Seña Recibida ($)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatMilesInput(newTurno.valorSeña ?? '')}
                        onChange={(e) => {
                          const val = cleanMilesInput(e.target.value);
                          setNewTurno(prev => ({
                            ...prev,
                            valorSeña: val,
                            manualSeñaOverride: val
                          }));
                        }}
                        required
                        placeholder="Auto-calculado al elegir zona"
                      />
                      {renderNewTurnoSenaNotices()}
                    </div>
                  </div>
                )}

                {/* Matching Promotion Suggestion */}
                {(() => {
                  const selectedNames = zones.filter(z => (newTurno.selectedZoneIds || []).some(id => String(id) === String(z.id))).map(z => z.nombre);
                  const matchingList = activePromos.filter(p => {
                    if (!isPromoValidForDate(p, newTurno.fechaStr)) return false;
                    if (p.tipo === 'POR_CANTIDAD') {
                      const minQty = Number(p.cantidadZonas) || 2;
                      return selectedNames.length >= minQty;
                    } else {
                      let pZonas = [];
                      try { pZonas = typeof p.zonas === 'string' ? JSON.parse(p.zonas) : (p.zonas || []); } catch { return false; }
                      if (pZonas.length === 0) return false;
                      return pZonas.every(pz => selectedNames.includes(pz));
                    }
                  });
                  if (matchingList.length === 0) return null;
                  const matching = matchingList.sort((a, b) => (Number(b.descuentoValor) || 0) - (Number(a.descuentoValor) || 0))[0];
                  if (!matching) return null;
                  return (
                    <div style={{
                      gridColumn: '1 / -1',
                      backgroundColor: 'rgba(212, 165, 77, 0.12)',
                      border: '1px dashed var(--color-gold)',
                      borderRadius: '8px',
                      padding: '0.65rem 0.85rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '0.25rem'
                    }}>
                      <div style={{ fontSize: '0.85rem', color: 'var(--color-gold)', fontWeight: 600 }}>
                        🎁 Promo disponible: {matching.nombre} ({matching.descuentoTipo === 'PORCENTAJE' ? `${matching.descuentoValor}% OFF` : `$${matching.descuentoValor} OFF`})
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '0.25rem 0.65rem', fontSize: '0.78rem', height: 'auto', whiteSpace: 'nowrap' }}
                        onClick={() => {
                          setNewTurno(prev => ({
                            ...prev,
                            manualTotalOverride: undefined,
                            descuentoTipo: matching.descuentoTipo === 'PORCENTAJE' ? 'PORCENTAJE' : 'PESOS',
                            descuentoValor: matching.descuentoValor
                          }));
                          showToast(`¡Promoción "${matching.nombre}" aplicada!`);
                        }}
                      >
                        Aplicar Promo
                      </button>
                    </div>
                  );
                })()}

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Tipo de Descuento</label>
                  <select
                    value={newTurno.descuentoTipo}
                    onChange={(e) => setNewTurno(prev => ({ ...prev, manualTotalOverride: undefined, manualSeñaOverride: prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : prev.valorSeña, descuentoTipo: e.target.value }))}
                  >
                    <option value="NINGUNO">Sin Descuento</option>
                    <option value="PORCENTAJE">Porcentaje (%)</option>
                    <option value="PESOS">Monto Fijo ($)</option>
                  </select>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Valor Descuento</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatMilesInput(newTurno.descuentoValor ?? '')}
                    onChange={(e) => setNewTurno(prev => ({ ...prev, manualTotalOverride: undefined, manualSeñaOverride: prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : prev.valorSeña, descuentoValor: cleanMilesInput(e.target.value) }))}
                    placeholder="Ej. 10 o 5.000"
                    disabled={newTurno.descuentoTipo === 'NINGUNO'}
                  />
                </div>

                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.inputLabel}>🎟️ Cupón de Descuento</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="text"
                      placeholder="Código de cupón (ej: VERANO2026)"
                      value={cuponCodeInput}
                      onChange={(e) => setCuponCodeInput(e.target.value.toUpperCase())}
                      style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
                      onClick={() => handleApplyCoupon(false)}
                    >
                      Validar Cupón
                    </button>
                  </div>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Método de Pago</label>
                  <select
                    value={newTurno.metodoPago || 'TRANSFERENCIA'}
                    onChange={(e) => setNewTurno(prev => ({ ...prev, metodoPago: e.target.value }))}
                  >
                    <option value="TRANSFERENCIA">🏦 Transferencia</option>
                    <option value="EFECTIVO">💵 Efectivo</option>
                  </select>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Estado Inicial</label>
                  <select
                    value={newTurno.estado}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'BLOQUEADO') {
                        setNewTurno(prev => ({
                          ...prev,
                          estado: val,
                          nombreCompleto: '🔒 BLOQUEO (Horario bloqueado)',
                          whatsapp: '0000000000',
                          email: 'bloqueo@depilacionparahombres.com',
                          valorTotal: '0',
                          valorSeña: '0',
                          selectedZoneIds: []
                        }));
                      } else {
                        setNewTurno(prev => ({
                          ...prev,
                          estado: val,
                          nombreCompleto: prev.nombreCompleto === '🔒 BLOQUEO (Horario bloqueado)' ? '' : prev.nombreCompleto,
                          whatsapp: prev.whatsapp === '0000000000' ? '' : prev.whatsapp,
                          email: prev.email === 'bloqueo@depilacionparahombres.com' ? '' : prev.email,
                          valorTotal: prev.valorTotal === '0' ? '' : prev.valorTotal,
                          valorSeña: prev.valorSeña === '0' ? '' : prev.valorSeña
                        }));
                      }
                    }}
                  >
                    <option value="SEÑADO">Señado / Confirmado</option>
                    <option value="CONSULTA">💡 Consulta / Evaluatorio</option>
                    <option value="PENDIENTE_AUTORIZACION">Pendiente de Autorización</option>
                    <option value="BLOQUEADO">🔒 BLOQUEADO (Bloqueo)</option>
                  </select>
                </div>

                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.inputLabel}>📦 Box / Cabina</label>
                  <select
                    value={newTurno.boxId || ''}
                    onChange={(e) => setNewTurno(prev => ({ ...prev, boxId: e.target.value }))}
                  >
                    {boxes.filter(b => b.activo !== false).map(b => (
                      <option key={b.id} value={b.id}>
                        {b.nombre} {b.esPrincipal ? '(Principal)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {currentUserRole === 'ADMIN' && (
                  <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.inputLabel}>👤 Operador Asignado</label>
                    <select
                      value={newTurno.operadorId || ''}
                      onChange={(e) => {
                        const chosenOpId = e.target.value;
                        const chosenOp = operadores.find(op => op.id === chosenOpId);
                        setNewTurno(prev => ({
                          ...prev,
                          operadorId: chosenOpId,
                          ...(chosenOp?.boxPredeterminadoId ? { boxId: chosenOp.boxPredeterminadoId } : {})
                        }));
                      }}
                    >
                      <option value="">Gonzalo (Por defecto)</option>
                      {operadores.filter(op => op.activo !== false).map(op => {
                        const check = isOperatorAvailableForTurno(op, newTurno.fecha, newTurno.horaInicio, newTurno.horaFin, newTurno.selectedZonas);
                        return (
                          <option 
                            key={op.id} 
                            value={op.id}
                            disabled={!check.available}
                            style={{ color: check.available ? 'inherit' : '#94a3b8' }}
                          >
                            {op.nombre} ({op.usuario}){!check.available ? ` [${check.reason}]` : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                {/* Resumen de Descuento y Saldo a Pagar */}
                {newTurno.estado !== 'BLOQUEADO' && (
                  <div className={styles.inputGroup} style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', backgroundColor: 'rgba(var(--color-primary-rgb), 0.05)', padding: '0.75rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', marginTop: '0.5rem', gap: '0.25rem', width: '100%', boxSizing: 'border-box' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                      <span style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>Total Base (Zonas):</span>
                      <span style={{ fontWeight: '600' }}>${((newTurno.bonificacion > 0 && newTurno.autoTotal > 0) ? Number(newTurno.autoTotal) : (newTurno.manualTotalOverride !== undefined && newTurno.manualTotalOverride !== null && newTurno.manualTotalOverride !== '' ? Number(newTurno.manualTotalOverride) : (newTurno.autoTotal || 0))).toLocaleString('es-AR')}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                      <span style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>Descuento Aplicado:</span>
                      <span style={{ color: '#d32f2f', fontWeight: '600' }}>-${(newTurno.bonificacion || 0).toLocaleString('es-AR')}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem', marginTop: '0.25rem' }}>
                      <span style={{ fontWeight: '700' }}>Monto Final de Venta:</span>
                      <span style={{ fontWeight: '800', color: 'var(--color-gold)' }}>${Number(newTurno.valorTotal || 0).toLocaleString('es-AR')}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                      <span style={{ fontWeight: '700' }}>Saldo a Pagar en Local:</span>
                      <span style={{ fontWeight: '800', color: '#2e7d32' }}>${Math.max(0, Number(newTurno.valorTotal || 0) - Number(newTurno.valorSeña || 0)).toLocaleString('es-AR')}</span>
                    </div>
                  </div>
                )}

                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.inputLabel}>Observaciones</label>
                  <textarea
                    value={newTurno.observaciones}
                    onChange={(e) => setNewTurno({ ...newTurno, observaciones: e.target.value })}
                    placeholder="Ej. Campaña Facebook Ads, Tolerancia extra, etc."
                    rows="2"
                  />
                </div>

                {/* Turno comisionable (Captador / Promotor) */}
                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1', backgroundColor: 'rgba(212, 165, 77, 0.08)', padding: '0.75rem 0.85rem', borderRadius: '8px', border: '1px solid rgba(212, 165, 77, 0.35)', marginTop: '0.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                    <label className={styles.inputLabel} style={{ color: '#1e293b', fontWeight: 700, margin: 0 }}>
                      🎯 Turno comisionable (Promotor / Captador)
                    </label>
                    {newTurno.comisionUsuarioId && (
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#16a34a' }}>
                        Comisión estimada: ${Math.round((Number(newTurno.valorTotal || 0) * Number(newTurno.comisionPorcentaje || 0)) / 100).toLocaleString('es-AR')}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: '0.65rem', alignItems: 'center' }}>
                    <select
                      value={newTurno.comisionUsuarioId || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        const picked = usuariosList.find(u => String(u.id) === String(val));
                        setNewTurno(prev => ({
                          ...prev,
                          comisionUsuarioId: val,
                          comisionPorcentaje: val && picked ? (picked.comisionTurnoPct || 0) : (val ? prev.comisionPorcentaje : 0),
                          comisionGestion: val ? prev.comisionGestion : ''
                        }));
                      }}
                      className={styles.input}
                      style={{ fontWeight: 600 }}
                    >
                      <option value="">-- Sin comisión --</option>
                      {usuariosList.map(u => (
                        <option key={`new-comision-u-${u.id}`} value={u.id}>
                          {u.nombre} ({u.comisionTurnoPct || 0}%)
                        </option>
                      ))}
                    </select>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        disabled={!newTurno.comisionUsuarioId}
                        value={newTurno.comisionPorcentaje ?? 0}
                        onChange={(e) => {
                          const pct = e.target.value === '' ? '' : Math.max(0, Math.min(100, Number(e.target.value)));
                          setNewTurno(prev => ({ ...prev, comisionPorcentaje: pct }));
                        }}
                        placeholder="0"
                        className={styles.input}
                        style={{ paddingRight: '1.6rem', textAlign: 'right', fontWeight: 700, backgroundColor: newTurno.comisionUsuarioId ? '#ffffff' : '#f1f5f9' }}
                      />
                      <span style={{ position: 'absolute', right: '0.55rem', fontWeight: 800, color: 'var(--color-gold)', pointerEvents: 'none' }}>%</span>
                    </div>
                  </div>
                  {(() => {
                    const matchedClient = newTurno.clienteId
                      ? allClients.find(c => String(c.id) === String(newTurno.clienteId))
                      : null;
                    const newElig = getEligibleComisionGestiones({
                      currentTurno: {
                        fechaStr: newTurno.fechaStr,
                        horaInicio: newTurno.horaInicio
                      },
                      cliente: matchedClient,
                      clientTurnos: matchedClient?.turnos,
                      fallbackPrevTurno: lastClientTurnoInfo,
                      isSiguienteTurno: Boolean(newTurno.prevTurnoId) || isNextScheduling
                    });
                    if (newElig.options.length === 0) return null;
                    const safeNewGestion = newElig.options.some(o => o.value === newTurno.comisionGestion)
                      ? newTurno.comisionGestion
                      : '';
                    return (
                      <div style={{ marginTop: '0.55rem' }}>
                        <label className={styles.inputLabel} style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 700, marginBottom: '0.25rem', display: 'block' }}>
                          🏷️ Gestión
                        </label>
                        <select
                          disabled={!newTurno.comisionUsuarioId}
                          value={safeNewGestion}
                          onChange={(e) => setNewTurno(prev => ({ ...prev, comisionGestion: e.target.value }))}
                          className={styles.input}
                          style={{ fontWeight: 600, backgroundColor: newTurno.comisionUsuarioId ? '#ffffff' : '#f1f5f9' }}
                        >
                          <option value="">-- Seleccionar gestión --</option>
                          {newElig.options.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </div>
                    );
                  })()}
                </div>

                {newTurno.estado !== 'BLOQUEADO' && (
                  <div className={styles.inputGroup} style={{ gridColumn: '1 / -1', marginTop: '0.25rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={newTurno.enviarNotificaciones !== false}
                        onChange={(e) => setNewTurno(prev => ({ ...prev, enviarNotificaciones: e.target.checked }))}
                        style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#16a34a' }}
                      />
                      <span>🔔 Enviar notificaciones automáticas al cliente</span>
                    </label>
                  </div>
                )}
              </div>

              {newTurnoWarning && (
                <div style={{ color: '#b45309', backgroundColor: 'rgba(180, 83, 9, 0.08)', border: '1px solid #d97706', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem', textAlign: 'center', width: '100%' }}>
                  {newTurnoWarning}
                </div>
              )}

              <div className={styles.modalFooter}>
                <button type="button" onClick={handleCloseNewModal} className="btn btn-secondary">Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={newTurno.estado !== 'BLOQUEADO' && newTurno.selectedZoneIds.length === 0 && !newTurno.hasOtros}>Guardar Turno</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* RESEND EMAIL NOTICE MODAL */}
      {resendEmailModalTurno && typeof document !== 'undefined' && createPortal(
        <div
          className={styles.modalOverlay}
          style={{ zIndex: 10000 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !sendingEmailNotice) {
              setResendEmailModalTurno(null);
            }
          }}
        >
          <div className={`glass-card premium-border ${styles.modalContent}`} style={{ maxWidth: '520px', width: '100%', boxSizing: 'border-box' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 style={{ fontSize: '1.2rem', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <span>📧</span> Reenviar Aviso por Email
              </h3>
              <button type="button" onClick={() => setResendEmailModalTurno(null)} className={styles.closeBtn}>&times;</button>
            </div>

            <form onSubmit={handleSendEmailNotice} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', padding: '0.5rem 0 1rem 0' }}>
              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {resendEmailModalTurno.cliente?.nombreCompleto || 'Cliente'}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  📅 {formatLocalDate(resendEmailModalTurno.fecha)} — ⏰ {resendEmailModalTurno.horaInicio} a {resendEmailModalTurno.horaFin} hs
                </div>
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel} style={{ fontWeight: 600 }}>
                  Casilla de Correo Electrónico *
                </label>
                <input
                  type="email"
                  value={resendEmailAddress}
                  onChange={(e) => setResendEmailAddress(e.target.value)}
                  placeholder="ejemplo@correo.com"
                  required
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    fontSize: '0.95rem',
                    boxSizing: 'border-box'
                  }}
                />
                <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '0.3rem', display: 'block' }}>
                  ℹ️ Si corriges el email aquí, se actualizará automáticamente en la ficha del cliente.
                </small>
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel} style={{ fontWeight: 600 }}>
                  Tipo de Aviso a Reenviar
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.25rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendEmailType === 'RECORDATORIO' ? 'rgba(212, 165, 77, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendEmailType === 'RECORDATORIO' ? 'var(--color-gold)' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="emailType"
                      value="RECORDATORIO"
                      checked={resendEmailType === 'RECORDATORIO'}
                      onChange={(e) => setResendEmailType(e.target.value)}
                    />
                    <span><strong>Recordatorio de Turno</strong> (Plantilla de 7 días con zonas, seña y ubicación)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendEmailType === 'CONFIRMACION' ? 'rgba(212, 165, 77, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendEmailType === 'CONFIRMACION' ? 'var(--color-gold)' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="emailType"
                      value="CONFIRMACION"
                      checked={resendEmailType === 'CONFIRMACION'}
                      onChange={(e) => setResendEmailType(e.target.value)}
                    />
                    <span><strong>Confirmación de Turno</strong> (Aviso inicial de reserva / seña confirmada)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendEmailType === 'RECIBO' ? 'rgba(212, 165, 77, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendEmailType === 'RECIBO' ? 'var(--color-gold)' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="emailType"
                      value="RECIBO"
                      checked={resendEmailType === 'RECIBO'}
                      onChange={(e) => setResendEmailType(e.target.value)}
                    />
                    <span><strong>Comprobante / Recibo de Pago</strong> (Detalle de pago y saldo)</span>
                  </label>
                </div>
              </div>

              <div className={styles.modalFooter} style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setResendEmailModalTurno(null)}
                  className="btn btn-secondary"
                  disabled={sendingEmailNotice}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={sendingEmailNotice}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#4f46e5', borderColor: '#4f46e5', color: '#fff' }}
                >
                  {sendingEmailNotice ? 'Enviando...' : '🚀 Enviar Correo Ahora'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* RESEND WHATSAPP NOTICE MODAL */}
      {resendWppModalTurno && typeof document !== 'undefined' && createPortal(
        <div
          className={styles.modalOverlay}
          style={{ zIndex: 10000 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !sendingWppNotice) {
              setResendWppModalTurno(null);
            }
          }}
        >
          <div className={`glass-card premium-border ${styles.modalContent}`} style={{ maxWidth: '520px', width: '100%', boxSizing: 'border-box' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 style={{ fontSize: '1.2rem', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <span>📲</span> Reenviar Mensaje por WhatsApp
              </h3>
              <button type="button" onClick={() => setResendWppModalTurno(null)} className={styles.closeBtn}>&times;</button>
            </div>

            <form onSubmit={handleSendWppNotice} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', padding: '0.5rem 0 1rem 0' }}>
              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {resendWppModalTurno.cliente?.nombreCompleto || 'Cliente'}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  📅 {formatLocalDate(resendWppModalTurno.fecha)} — ⏰ {resendWppModalTurno.horaInicio} a {resendWppModalTurno.horaFin} hs
                </div>
              </div>

              {/* Status Badge */}
              {(() => {
                const isConnected = wppConnectionStatus === 'CONNECTED';
                const isReconnecting = wppConnectionStatus === 'INITIALIZING' || wppConnectionStatus === 'AUTHENTICATED';
                return (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    backgroundColor: isConnected ? 'rgba(34, 197, 94, 0.15)' : (isReconnecting ? 'rgba(245, 158, 11, 0.15)' : 'rgba(239, 68, 68, 0.15)'),
                    border: `1px solid ${isConnected ? '#22c55e' : (isReconnecting ? '#f59e0b' : '#ef4444')}`,
                    fontSize: '0.82rem'
                  }}>
                    <span>{isConnected ? '🟢' : (isReconnecting ? '🟡' : '🔴')}</span>
                    <span style={{ color: isConnected ? '#15803d' : (isReconnecting ? '#b45309' : '#dc2626'), fontWeight: 600 }}>
                      {isConnected
                        ? 'Servicio de WhatsApp Conectado y Listo'
                        : (isReconnecting
                            ? 'WhatsApp reconectando automáticamente... aguardá unos segundos'
                            : 'Servicio de WhatsApp Desconectado (Vincula el QR en Notificaciones)')}
                    </span>
                  </div>
                );
              })()}

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel} style={{ fontWeight: 600 }}>
                  Número de WhatsApp *
                </label>
                <input
                  type="tel"
                  value={resendWppPhone}
                  onChange={(e) => setResendWppPhone(e.target.value)}
                  placeholder="+54 9 11 1234-5678"
                  required
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    fontSize: '0.95rem',
                    boxSizing: 'border-box'
                  }}
                />
                <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '0.3rem', display: 'block' }}>
                  ℹ️ Si modificas el número aquí, se actualizará en la ficha del cliente.
                </small>
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel} style={{ fontWeight: 600 }}>
                  Tipo de Mensaje a Reenviar
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.25rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendWppType === 'CONFIRMACION' ? 'rgba(34, 197, 94, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendWppType === 'CONFIRMACION' ? '#22c55e' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="agendaWppType"
                      value="CONFIRMACION"
                      checked={resendWppType === 'CONFIRMACION'}
                      onChange={(e) => setResendWppType(e.target.value)}
                    />
                    <span><strong>🎉 Alta / Confirmación de Turno</strong> (Mensaje oficial de confirmación de reserva / turno agendado)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendWppType === 'RECORDATORIO_48H' ? 'rgba(34, 197, 94, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendWppType === 'RECORDATORIO_48H' ? '#22c55e' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="agendaWppType"
                      value="RECORDATORIO_48H"
                      checked={resendWppType === 'RECORDATORIO_48H'}
                      onChange={(e) => setResendWppType(e.target.value)}
                    />
                    <span><strong>⏰ Recordatorio de Turno (48 hs)</strong> (Plantilla oficial con día, horario, zonas, seña y ubicación)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendWppType === 'REPROGRAMADO' ? 'rgba(34, 197, 94, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendWppType === 'REPROGRAMADO' ? '#22c55e' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="agendaWppType"
                      value="REPROGRAMADO"
                      checked={resendWppType === 'REPROGRAMADO'}
                      onChange={(e) => setResendWppType(e.target.value)}
                    />
                    <span><strong>🔄 Turno Reprogramado</strong> (Aviso oficial con nueva fecha y horario)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendWppType === 'CANCELADO' ? 'rgba(239, 68, 68, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendWppType === 'CANCELADO' ? '#ef4444' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="agendaWppType"
                      value="CANCELADO"
                      checked={resendWppType === 'CANCELADO'}
                      onChange={(e) => setResendWppType(e.target.value)}
                    />
                    <span><strong>❌ Turno Cancelado</strong> (Aviso oficial de cancelación con estado de seña)</span>
                  </label>
                </div>
              </div>

              <div className={styles.modalFooter} style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setResendWppModalTurno(null)}
                  className="btn btn-secondary"
                  disabled={sendingWppNotice}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn"
                  disabled={sendingWppNotice || wppConnectionStatus === 'DISCONNECTED'}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    backgroundColor: '#16a34a',
                    borderColor: '#16a34a',
                    color: '#fff',
                    fontWeight: 600,
                    cursor: (sendingWppNotice || wppConnectionStatus === 'DISCONNECTED') ? 'not-allowed' : 'pointer',
                    opacity: (sendingWppNotice || wppConnectionStatus === 'DISCONNECTED') ? 0.65 : 1
                  }}
                >
                  {sendingWppNotice ? 'Enviando...' : '📲 Enviar WhatsApp Ahora'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
      {/* BLOQUEO MODAL */}
      {isBlockModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className={styles.modalOverlay}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsBlockModalOpen(false);
            }
          }}
          style={{ zIndex: 10000 }}
        >
          <div className={`glass-card premium-border ${styles.modalContent}`} style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 style={{ fontSize: '1.2rem', color: '#f59e0b', margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                🚫 {blockForm.id ? 'Editar Bloqueo' : 'Bloquear Horario o Día'}
              </h3>
              <button type="button" onClick={() => setIsBlockModalOpen(false)} className={styles.closeBtn}>&times;</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '0.5rem 0' }}>
              {boxes.filter(b => b.activo !== false).length > 0 && (
                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>📦 Agenda / Box a Bloquear</label>
                  <select
                    value={blockForm.boxId || ''}
                    onChange={(e) => setBlockForm({ ...blockForm, boxId: e.target.value })}
                  >
                    <option value="">🌐 Bloquear en Todas las Agendas / Boxes</option>
                    {boxes.filter(b => b.activo !== false).map(b => (
                      <option key={b.id} value={b.id}>
                        {b.nombre} {b.esPrincipal ? '(Principal)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {!blockForm.id && (
                <div className={styles.inputGroup} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '-0.25rem' }}>
                  <input
                    type="checkbox"
                    id="blockIsRango"
                    checked={!!blockForm.isRangoFechas}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setBlockForm({
                        ...blockForm,
                        isRangoFechas: checked,
                        fechaHastaStr: checked ? (blockForm.fechaHastaStr || blockForm.fechaStr) : ''
                      });
                    }}
                    style={{ width: 'auto', cursor: 'pointer' }}
                  />
                  <label htmlFor="blockIsRango" style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                    📅 Bloquear rango de días continuos (Desde / Hasta)
                  </label>
                </div>
              )}

              <div className={styles.inputRow}>
                <div className={styles.inputGroup} style={{ flex: 1 }}>
                  <label className={styles.inputLabel}>Tipo de Bloqueo</label>
                  <select
                    value={blockForm.tipo || 'UNICO'}
                    onChange={(e) => {
                      const t = e.target.value;
                      let c = '#2563eb';
                      if (t === 'FIJO') c = '#dc2626';
                      if (t === 'MOVIL') c = '#d97706';
                      setBlockForm({ ...blockForm, tipo: t, color: c });
                    }}
                  >
                    <option value="UNICO">🔵 Único (Día específico)</option>
                    <option value="FIJO">🔴 Fijo Anual (Se repite)</option>
                    <option value="MOVIL">🟠 Móvil (Reubicable)</option>
                  </select>
                </div>
                <div className={styles.inputGroup} style={{ flex: 1 }}>
                  <label className={styles.inputLabel}>{blockForm.isRangoFechas ? 'Fecha Desde *' : 'Fecha del Bloqueo *'}</label>
                  <input
                    type="date"
                    value={blockForm.fechaStr}
                    onChange={(e) => setBlockForm({ ...blockForm, fechaStr: e.target.value })}
                    required
                  />
                </div>
                {blockForm.isRangoFechas && (
                  <div className={styles.inputGroup} style={{ flex: 1 }}>
                    <label className={styles.inputLabel}>Fecha Hasta *</label>
                    <input
                      type="date"
                      min={blockForm.fechaStr}
                      value={blockForm.fechaHastaStr || ''}
                      onChange={(e) => setBlockForm({ ...blockForm, fechaHastaStr: e.target.value })}
                      required
                    />
                  </div>
                )}
              </div>

              <div className={styles.inputGroup} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  id="esDiaCompleto"
                  checked={blockForm.esDiaCompleto}
                  onChange={(e) => setBlockForm({ ...blockForm, esDiaCompleto: e.target.checked })}
                  style={{ width: 'auto', cursor: 'pointer' }}
                />
                <label htmlFor="esDiaCompleto" style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                  Bloquear Día Completo (Jornada entera)
                </label>
              </div>

              {!blockForm.esDiaCompleto && (
                <div className={styles.inputRow}>
                  <div className={styles.inputGroup} style={{ flex: 1 }}>
                    <label className={styles.inputLabel}>Hora Inicio *</label>
                    <input
                      type="time"
                      value={blockForm.horaInicio}
                      onChange={(e) => setBlockForm({ ...blockForm, horaInicio: e.target.value })}
                      required
                    />
                  </div>
                  <div className={styles.inputGroup} style={{ flex: 1 }}>
                    <label className={styles.inputLabel}>Hora Fin *</label>
                    <input
                      type="time"
                      value={blockForm.horaFin}
                      onChange={(e) => setBlockForm({ ...blockForm, horaFin: e.target.value })}
                      required
                    />
                  </div>
                </div>
              )}

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Motivo del Bloqueo (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ej: Médico, Feriado, Mantenimiento, Vacaciones..."
                  value={blockForm.motivo}
                  onChange={(e) => setBlockForm({ ...blockForm, motivo: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', marginTop: '1rem' }}>
                {blockForm.id ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteBloqueo(blockForm.id)}
                    className="btn"
                    style={{ backgroundColor: '#c62828', color: '#fff' }}
                  >
                    🗑️ Desbloquear
                  </button>
                ) : <div />}

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" onClick={() => setIsBlockModalOpen(false)} className="btn btn-secondary">
                    Cancelar
                  </button>
                  <button type="button" onClick={handleSaveBloqueo} className="btn btn-primary">
                    💾 {blockForm.id ? 'Guardar Cambios' : 'Crear Bloqueo'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Toast Notification */}
      {toast.show && typeof document !== 'undefined' && createPortal(
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          backgroundColor: toast.type === 'error' ? '#ef5350' : '#2e7d32',
          color: '#ffffff',
          padding: '0.75rem 1.5rem',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
          zIndex: 10200,
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          animation: 'slideIn 0.3s ease forwards',
          fontWeight: '600',
          fontSize: '0.9rem'
        }}>
          <span>{toast.type === 'error' ? '⚠️' : '✅'}</span>
          <span>{toast.message}</span>
          <button 
            onClick={() => setToast(prev => ({ ...prev, show: false }))} 
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              marginLeft: '0.5rem',
              cursor: 'pointer',
              fontSize: '1.1rem',
              fontWeight: 'bold',
              lineHeight: 1,
              padding: 0
            }}
          >
            &times;
          </button>
        </div>,
        document.body
      )}
      {/* Autogestión Notification Popup Modal */}
      {autogestionAlert && typeof document !== 'undefined' && createPortal(
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          maxWidth: '420px',
          width: 'calc(100% - 48px)',
          backgroundColor: '#ffffff',
          border: '2px solid #7a1e1e',
          borderRadius: '16px',
          padding: '18px 20px',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.2)',
          zIndex: 10100,
          animation: 'slideIn 0.25s ease forwards'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.25rem' }}>🔔</span>
              <strong style={{ color: '#7a1e1e', fontSize: '0.98rem' }}>
                {autogestionAlert.tipo === 'RESERVA' ? 'Nueva Reserva Online' : (autogestionAlert.tipo === 'REPROGRAMACION' ? 'Turno Reprogramado' : 'Turno Cancelado')}
              </strong>
            </div>
            <button
              type="button"
              onClick={() => handleDismissAutogestion(autogestionAlert)}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: '#64748b', lineHeight: 1 }}
              title="Cerrar notificación"
            >
              &times;
            </button>
          </div>
          <div style={{ fontSize: '0.92rem', color: '#1e293b', marginBottom: '14px', lineHeight: 1.45 }}>
            <strong>{autogestionAlert.clienteNombre}</strong> {autogestionAlert.tipo === 'RESERVA' ? 'hizo una reserva online' : (autogestionAlert.tipo === 'REPROGRAMACION' ? 'reprogramó su turno' : 'canceló su turno')} para el <strong>{formatAlertDate(autogestionAlert.fecha)}</strong> a las <strong>{autogestionAlert.horaInicio} hs</strong>.
            {autogestionAlert.zonasTexto && (
              <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '4px' }}>
                Zonas: {autogestionAlert.zonasTexto}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={() => handleVerTurnoAutogestion(autogestionAlert)}
              style={{
                flex: 1,
                background: '#7a1e1e',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '9px 14px',
                fontWeight: '700',
                fontSize: '0.88rem',
                cursor: 'pointer'
              }}
            >
              Ver Turno ↗
            </button>
            <button
              type="button"
              onClick={() => handleDismissAutogestion(autogestionAlert)}
              style={{
                background: '#f1f5f9',
                color: '#475569',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '9px 14px',
                fontWeight: '600',
                fontSize: '0.88rem',
                cursor: 'pointer'
              }}
            >
              Entendido
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* Emergency Re-Authentication Modal for Session Recovery */}
      {showReauthModal && typeof document !== 'undefined' && createPortal(
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          zIndex: 999999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          backdropFilter: 'blur(5px)'
        }}>
          <div style={{
            backgroundColor: '#1e293b',
            color: '#ffffff',
            padding: '1.5rem',
            borderRadius: '16px',
            maxWidth: '380px',
            width: '100%',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            border: '1px solid #334155',
            textAlign: 'center',
            boxSizing: 'border-box'
          }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.4rem' }}>🔐</div>
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.15rem', color: '#f8fafc', fontWeight: 800 }}>
              Sesión en Pausa
            </h3>
            <p style={{ margin: '0 0 1rem 0', fontSize: '0.84rem', color: '#94a3b8', lineHeight: 1.45 }}>
              Tu sesión se cerró por inactividad, pero <strong>tus notas están a salvo</strong> en pantalla. Ingresá tu clave de operador para guardar ahora:
            </p>

            {reauthError && (
              <div style={{
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                color: '#f87171',
                padding: '0.55rem',
                borderRadius: '8px',
                fontSize: '0.82rem',
                marginBottom: '0.85rem',
                fontWeight: 600,
                border: '1px solid rgba(239, 68, 68, 0.3)'
              }}>
                {reauthError}
              </div>
            )}

            <form onSubmit={handleExecuteReauth}>
              <input
                type="password"
                autoFocus
                value={reauthPassword}
                onChange={(e) => setReauthPassword(e.target.value)}
                placeholder="Contraseña de operador..."
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #475569',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  fontSize: '0.95rem',
                  marginBottom: '1rem',
                  boxSizing: 'border-box',
                  outline: 'none',
                  textAlign: 'center'
                }}
              />

              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button
                  type="button"
                  onClick={() => setShowReauthModal(false)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #475569',
                    backgroundColor: 'transparent',
                    color: '#94a3b8',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={reauthLoading || !reauthPassword}
                  style={{
                    flex: 2,
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: reauthLoading ? '#64748b' : '#16a34a',
                    color: '#ffffff',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: reauthLoading ? 'wait' : 'pointer',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
                  }}
                >
                  {reauthLoading ? 'Guardando...' : '🔓 Desbloquear y Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
