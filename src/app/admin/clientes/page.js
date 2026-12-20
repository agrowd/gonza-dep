'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import styles from './clientes.module.css';
import agendaStyles from '../agenda/agenda.module.css';
import PhoneInput from '@/components/PhoneInput.js';
import { formatDisplayPhone, parsePhoneCountryAndNumber, buildFullPhone } from '@/lib/countryCodes.js';
import { safeUnlockBodyScroll } from '@/lib/scrollLock.js';

// Timezone-safe date helpers
const formatLocalDate = (dateInput) => {
  if (!dateInput) return '';
  const dateStr = typeof dateInput === 'string' ? dateInput : dateInput.toISOString();
  const datePart = dateStr.split('T')[0];
  const [year, month, day] = datePart.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('es-ES', { dateStyle: 'long' });
};

const formatLocalDateMedium = (dateInput) => {
  if (!dateInput) return '';
  const dateStr = typeof dateInput === 'string' ? dateInput : dateInput.toISOString();
  const datePart = dateStr.split('T')[0];
  const [year, month, day] = datePart.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('es-ES', { dateStyle: 'medium' });
};

// SVG Icons
const getWhatsAppLink = (phone) => {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  return `https://wa.me/${cleaned}`;
};

const SearchIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>;
const TrashIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>;
const EditIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>;

const getStatusLabelClass = (status) => {
  switch (status) {
    case 'SEÑADO': return agendaStyles.badgeSenado;
    case 'REALIZADO': return agendaStyles.badgeRealizado;
    case 'CANCELADO': return agendaStyles.badgeCancelado;
    case 'REPROGRAMADO': return agendaStyles.badgeReprogramado;
    case 'NO_ASISTIO': return agendaStyles.badgeNoAsistio;
    case 'PENDIENTE_AUTORIZACION': return agendaStyles.badgePendienteAut;
    case 'PENDIENTE_PAGO': return agendaStyles.badgePendientePago;
    default: return '';
  }
};

function ClientesPageContent() {
  const searchParams = useSearchParams();
  const initialClientId = searchParams.get('id');

  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Profile modal states
  const [selectedClient, setSelectedClient] = useState(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('history');
  const [currentUserRole, setCurrentUserRole] = useState(null);
  const [indivDiscountPct, setIndivDiscountPct] = useState('');
  const [indivDiscountSesiones, setIndivDiscountSesiones] = useState('1');
  const [savingIndivDiscount, setSavingIndivDiscount] = useState(false);
  const [operadores, setOperadores] = useState([]);
  const [selectedOperadorId, setSelectedOperadorId] = useState('ALL');

  // Create client modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Toast Notification State
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 4000);
  };
  const [newClient, setNewClient] = useState({
    nombre: '',
    apellido: '',
    nombreCompleto: '',
    whatsapp: '',
    whatsappCountry: '54',
    whatsappCustomCode: '',
    email: '',
    dni: '',
    fechaNacimiento: '',
    fechaPrimerTurno: '',
    sesionesPrevias: 0,
    frecuencia: 4,
    observaciones: '',
    notesGonzalo: '',
    canalAdquisicion: 'ORGANICO',
    enviarNotificaciones: true,
    bloqueado: false,
    recibioResena: false,
    permitirReprogramacionCorta: false,
    excepcionSena: false,
    excepcionSenaFecha: null,
    notifWhatsapp: true,
    notifEmail: true,
    notifAltaTurno: true,
    notifCancelacion: true,
    notifReprogramacion: true,
    notifMantenimiento: true
  });

  // Edit notes state
  const [editNotes, setEditNotes] = useState({
    nombre: '',
    apellido: '',
    nombreCompleto: '',
    whatsapp: '',
    whatsappCountry: '54',
    whatsappCustomCode: '',
    email: '',
    dni: '',
    fechaNacimiento: '',
    fechaPrimerTurno: '',
    sesionesPrevias: 0,
    canalAdquisicion: 'ORGANICO',
    frecuencia: 4,
    observaciones: '',
    notasGonzalo: '',
    enviarNotificaciones: true,
    bloqueado: false,
    recibioResena: false,
    permitirReprogramacionCorta: false,
    excepcionSena: false,
    excepcionSenaFecha: null,
    notifWhatsapp: true,
    notifEmail: true,
    notifAltaTurno: true,
    notifCancelacion: true,
    notifReprogramacion: true,
    notifMantenimiento: true
  });

  const [notifFilterCanal, setNotifFilterCanal] = useState('ALL');
  const [expandedNotifIds, setExpandedNotifIds] = useState(new Set());
  const [viewNoticeModal, setViewNoticeModal] = useState(null);
  const initialEditNotesRef = useRef(null);
  const [showProfileUnsavedModal, setShowProfileUnsavedModal] = useState(false);

  const toggleExpandNotif = (id) => {
    setExpandedNotifIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const formatCanalAdquisicion = (canal) => {
    if (!canal) return 'Orgánico';
    switch (String(canal).toUpperCase()) {
      case 'ORGANICO':
        return 'Orgánico';
      case 'WEB':
        return 'Web';
      case 'REDES_SOCIALES':
        return 'Redes Sociales';
      case 'PUBLICIDAD':
        return 'Publicidad';
      case 'MANUAL':
        return 'Manual';
      case 'RECOMENDADO':
        return 'Recomendado';
      default:
        return String(canal).charAt(0).toUpperCase() + String(canal).slice(1).toLowerCase().replace('_', ' ');
    }
  };

  const parseNotificationContent = (n) => {
    const text = (n.mensaje || '').trim();
    let title = '';
    let body = text;

    if (n.canal === 'EMAIL') {
      if (text.startsWith('[') && text.includes(']')) {
        const closingIdx = text.indexOf(']');
        title = text.substring(1, closingIdx).replace(/_/g, ' ');
        body = text.substring(closingIdx + 1).trim();
      } else if (text.toLowerCase().includes('recordatorio automático') || text.toLowerCase().includes('7 días')) {
        title = 'Recordatorio automático (7 días antes)';
      } else if (text.toLowerCase().includes('confirmación') || text.toLowerCase().includes('confirmacion')) {
        title = 'Confirmación de turno agendado';
      } else if (text.toLowerCase().includes('recibo') || text.toLowerCase().includes('comprobante')) {
        title = 'Comprobante y recibo de turno';
      } else if (text.toLowerCase().includes('cancelación') || text.toLowerCase().includes('cancelado')) {
        title = 'Aviso de turno cancelado';
      } else if (text.toLowerCase().includes('reprogramado')) {
        title = 'Aviso de turno reprogramado';
      } else {
        title = 'Aviso por correo electrónico';
      }
    } else {
      // WHATSAPP
      if (text.startsWith('[') && text.includes(']')) {
        const closingIdx = text.indexOf(']');
        title = text.substring(1, closingIdx).replace(/_/g, ' ');
        body = text.substring(closingIdx + 1).trim();
      } else if (text.includes('agendado con éxito') || text.includes('agendado con exito')) {
        title = 'Turno agendado con éxito';
      } else if (text.includes('reprogramado con éxito')) {
        title = 'Turno reprogramado con éxito';
      } else if (text.includes('te recuerdo tu turno') || text.includes('recordatorio')) {
        title = 'Recordatorio de turno (48 hs)';
      } else {
        title = 'Mensaje de WhatsApp';
      }
    }

    return { title, body };
  };

  const getFormattedNoticeView = (n, client) => {
    if (!n) return { isEmail: false, recipient: '', body: '', isReconstructed: false };
    const rawMsg = (n.mensaje || '').trim();
    const isEmail = n.canal === 'EMAIL' ||
      n.tipo?.toLowerCase().includes('email') ||
      rawMsg.toLowerCase().startsWith('confirmación de turno enviada por email') ||
      rawMsg.toLowerCase().includes('enviada por email') ||
      rawMsg.toLowerCase().includes('enviado por email') ||
      rawMsg.toLowerCase().includes('enviado por correo') ||
      rawMsg.toLowerCase().includes('comprobante de turno y pago') ||
      rawMsg.toLowerCase().startsWith('correo ');
    const recipient = isEmail ? (client?.email || 'Sin email') : (client?.whatsapp || 'Sin WhatsApp');

    if (!isEmail) {
      return { isEmail: false, recipient, body: rawMsg, isReconstructed: false };
    }

    // Detectar si el mensaje es un texto resumen interno / placeholder en lugar del cuerpo real del email
    const isPlaceholder = !rawMsg ||
      rawMsg.startsWith('Confirmación de turno enviada por email') ||
      rawMsg.startsWith('Correo enviado por') ||
      rawMsg.startsWith('Notificación de reprogramación') ||
      rawMsg.includes('enviada por email al crearse manualmente') ||
      rawMsg.length < 90;

    if (isPlaceholder) {
      // Reconstruir los detalles del correo oficial a partir del turno asociado
      const linkedTurno = (client?.turnos || []).find(t => t.id === n.turnoId) || (client?.turnos || [])[0];
      const clientName = client?.nombreCompleto || 'Cliente';
      const address = 'Paraná 597, Piso 8, Depto 48 (Tribunales, CABA)';

      let formattedDate = 'Fecha acordada';
      let timeStr = 'Horario acordado';
      let zonesText = 'Zonas seleccionadas';
      let senaStr = '$0';
      let totalStr = '$0';

      if (linkedTurno) {
        try {
          const dObj = new Date(linkedTurno.fecha);
          const rawWeekday = dObj.toLocaleDateString('es-AR', { weekday: 'long', timeZone: 'UTC' });
          const diaCap = rawWeekday ? (rawWeekday.charAt(0).toUpperCase() + rawWeekday.slice(1)) : '';
          const dayNum = dObj.getUTCDate();
          const rawMonth = dObj.toLocaleDateString('es-AR', { month: 'long', timeZone: 'UTC' });
          const monthCap = rawMonth ? (rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1)) : '';
          const yearNum = dObj.getUTCFullYear();
          formattedDate = `${diaCap}, ${dayNum} De ${monthCap} De ${yearNum}`;
        } catch {
          formattedDate = linkedTurno.fecha || 'Fecha acordada';
        }
        timeStr = linkedTurno.horaInicio ? `${linkedTurno.horaInicio} hs` : 'Horario a confirmar';
        try {
          const zArr = typeof linkedTurno.zonas === 'string' ? JSON.parse(linkedTurno.zonas) : linkedTurno.zonas;
          zonesText = Array.isArray(zArr) ? zArr.map(z => z.nombre || z).join(', ') : (linkedTurno.zonas || 'Zonas a depilar');
        } catch {
          zonesText = linkedTurno.zonas || 'Zonas a depilar';
        }
        senaStr = `$${Number(linkedTurno.valorSeña || 0).toLocaleString('es-AR')}`;
        totalStr = `$${Number(linkedTurno.valorTotal || 0).toLocaleString('es-AR')}`;
      }

      const lower = rawMsg.toLowerCase();
      if (lower.includes('reprogram') || lower.includes('reprogramado')) {
        return {
          isEmail: true,
          recipient,
          asunto: 'Reprogramación de turno - Gonzalo Depilación',
          saludo: `Hola ${clientName},`,
          intro: 'Te informamos que tu turno para depilación láser ha sido reprogramado con éxito.',
          detalleIntro: 'A continuación te detallamos los nuevos datos de tu turno:',
          bullets: [
            { label: 'Fecha', value: formattedDate, highlight: true },
            { label: 'Horario', value: timeStr, highlight: true },
            { label: 'Zonas', value: zonesText, highlight: false },
          ],
          direccion: address,
          instrucciones: 'Recordá que tenés que venir afeitado al ras. Si tenés alguna duda, comunicate con nosotros.',
          despedida: '¡Te esperamos!',
          isReconstructed: true
        };
      } else if (lower.includes('inasistencia') || lower.includes('no_asistio') || lower.includes('no asistió')) {
        return {
          isEmail: true,
          recipient,
          asunto: 'Aviso de turno no asistido - Gonzalo Depilación',
          saludo: `Hola ${clientName},`,
          intro: `Lamentamos informarte que, según nuestras políticas de cancelación y de reserva vigentes, la seña abonada de ${senaStr} se retiene para cubrir los costos logísticos y operativos de la sesión reservada que no pudimos utilizar.`,
          detalleIntro: '',
          bullets: [],
          direccion: address,
          instrucciones: 'Si deseas programar una nueva sesión de depilación láser, puedes hacerlo en cualquier momento a través de nuestro portal web ingresando con tu usuario habitual o reservando un nuevo turno.',
          despedida: 'Saludos cordiales, Gonzalo Depilación Láser.',
          isReconstructed: true
        };
      } else if (lower.includes('cancel')) {
        return {
          isEmail: true,
          recipient,
          asunto: 'Cancelación de turno - Gonzalo Depilación',
          saludo: `Hola ${clientName},`,
          intro: 'Te informamos que tu turno para depilación láser ha sido cancelado.',
          detalleIntro: 'Datos de la sesión cancelada:',
          bullets: [
            { label: 'Fecha', value: formattedDate, highlight: true },
            { label: 'Horario', value: timeStr, highlight: true },
            { label: 'Zonas', value: zonesText, highlight: false },
          ],
          direccion: address,
          instrucciones: 'Si deseas agendar una nueva cita en el futuro, podés hacerlo cuando quieras ingresando a nuestro sitio web.',
          despedida: '¡Saludos cordiales!',
          isReconstructed: true
        };
      } else {
        // Default: Confirmación de turno
        return {
          isEmail: true,
          recipient,
          asunto: 'Confirmación de turno - Gonzalo Depilación',
          saludo: `Hola ${clientName},`,
          intro: '¡Tu reserva ha sido confirmada con éxito!',
          detalleIntro: 'A continuación te detallamos los datos de tu turno:',
          bullets: [
            { label: 'Fecha', value: formattedDate, highlight: true },
            { label: 'Horario', value: timeStr, highlight: true },
            { label: 'Zonas', value: zonesText, highlight: false },
            { label: 'Seña abonada', value: senaStr, highlight: true }
          ],
          direccion: address,
          instrucciones: 'Recordá que tenés que venir afeitado al ras. En caso de no poder asistir, te pedimos que avises con un mínimo de 72 hs de anticipación para reprogramar tu seña.',
          despedida: '¡Te esperamos!',
          isReconstructed: true
        };
      }
    }

    return {
      isEmail: true,
      recipient,
      asunto: 'Aviso por Correo Electrónico',
      saludo: `Hola ${client?.nombreCompleto || 'Cliente'},`,
      body: rawMsg,
      isReconstructed: false
    };
  };
  const calculateAge = (dateInput) => {
    if (!dateInput) return null;
    const birthDate = new Date(dateInput);
    if (isNaN(birthDate.getTime())) return null;
    if (birthDate.getFullYear() === 2000) return null;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? age : null;
  };

  const formatBirthDate = (dateInput) => {
    if (!dateInput) return 'Sin registrar';
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return 'Sin registrar';
    const day = String(d.getUTCDate()).padStart(2, '0');
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    if (d.getUTCFullYear() === 2000) {
      return `${day}/${month}`;
    }
    return `${day}/${month}/${d.getUTCFullYear()}`;
  };

  // Helper to insert date stamp into notes
  const insertDateStamp = (field) => {
    const today = new Date();
    const dStr = today.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const prefix = `[${dStr}]: `;
    setEditNotes(prev => {
      const currentVal = prev[field] || '';
      const newVal = currentVal.trim().length > 0
        ? `${currentVal}\n${prefix}`
        : prefix;
      return { ...prev, [field]: newVal };
    });
  };

  // Export filtered clients to Excel/CSV with UTF-8 BOM
  const handleExportClients = () => {
    if (!clients || clients.length === 0) {
      showToast('No hay clientes para exportar con los filtros actuales.', 'error');
      return;
    }

    const headers = [
      'Nombre Completo',
      'WhatsApp',
      'Email',
      'DNI',
      'Fecha Nacimiento',
      'Sesiones Realizadas',
      'Fecha Primer Turno',
      'Canal de Adquisición',
      'Frecuencia (Semanas)',
      'Estado',
      'Notificaciones Activas',
      'Fecha de Alta',
      'Observaciones del Operador',
      'Observaciones Administrativas'
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""').replace(/\r?\n/g, ' ');
      return `"${str}"`;
    };

    const rows = clients.map(c => {
      const sesionesCount = (Number(c.sesionesPrevias) || 0) + (c.turnos ? c.turnos.filter(t => t.estado === 'REALIZADO').length : 0);
      const birthStr = c.fechaNacimiento ? formatBirthDate(c.fechaNacimiento) : '';
      const firstDateStr = c.fechaPrimerTurno ? new Date(c.fechaPrimerTurno).toLocaleDateString('es-AR') : '';
      const altaStr = c.fechaAlta ? new Date(c.fechaAlta).toLocaleDateString('es-AR') : '';

      return [
        escapeCsv(c.nombreCompleto),
        escapeCsv(formatDisplayPhone(c.whatsapp)),
        escapeCsv(c.email),
        escapeCsv(c.dni || ''),
        escapeCsv(birthStr),
        escapeCsv(sesionesCount),
        escapeCsv(firstDateStr),
        escapeCsv(formatCanalAdquisicion(c.canalAdquisicion)),
        escapeCsv(c.frecuencia || 4),
        escapeCsv(c.estado || 'ACTIVO'),
        escapeCsv(c.enviarNotificaciones !== false ? 'SÍ' : 'NO'),
        escapeCsv(altaStr),
        escapeCsv(c.notasGonzalo || ''),
        escapeCsv(c.observaciones || '')
      ].join(';');
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const dateStamp = new Date().toISOString().split('T')[0];
    link.setAttribute('download', `clientes_gonzalo_${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Se exportaron ${clients.length} clientes a Excel/CSV exitosamente.`);
  };

  // Bidirectional navigation: Open appointment in Agenda
  const handleGoToTurnoInAgenda = (turno) => {
    if (!turno) return;
    safeUnlockBodyScroll();
    const dateStr = typeof turno.fecha === 'string' ? turno.fecha.split('T')[0] : new Date(turno.fecha).toISOString().split('T')[0];
    window.location.href = `/admin/agenda?date=${dateStr}&view=day&turnoId=${turno.id}&fromClient=${selectedClient?.id || ''}`;
  };

  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [resendEmailModalTurno, setResendEmailModalTurno] = useState(null);
  const [resendEmailAddress, setResendEmailAddress] = useState('');
  const [resendEmailType, setResendEmailType] = useState('RECORDATORIO');
  const [sendingEmailNotice, setSendingEmailNotice] = useState(false);

  // WhatsApp Resend State
  const [resendWppModalTurno, setResendWppModalTurno] = useState(null);
  const [resendWppPhone, setResendWppPhone] = useState('');
  const [resendWppType, setResendWppType] = useState('RECORDATORIO_48H');
  const [sendingWppNotice, setSendingWppNotice] = useState(false);
  const [wppConnectionStatus, setWppConnectionStatus] = useState('UNKNOWN');

  const handleOpenResendEmail = (turno) => {
    setResendEmailModalTurno(turno);
    setResendEmailAddress(selectedClient?.email || turno?.cliente?.email || editNotes.email || '');
    setResendEmailType('RECORDATORIO');
  };

  const handleOpenResendWpp = (turno) => {
    setResendWppModalTurno(turno);
    setResendWppPhone(selectedClient?.whatsapp || turno?.cliente?.whatsapp || editNotes.whatsapp || '');
    if (turno.estado === 'REPROGRAMADO') {
      setResendWppType('REPROGRAMADO');
    } else {
      setResendWppType('CONFIRMACION');
    }
    // Check WhatsApp service status
    fetch('/api/whatsapp/status', { credentials: 'include' })
      .then(r => r.json())
      .then(d => setWppConnectionStatus(d.status || 'UNKNOWN'))
      .catch(() => setWppConnectionStatus('DISCONNECTED'));
  };

  const getRelevantTurnForNotice = () => {
    if (!stats || !selectedClient) return null;
    return stats.nextTurn || selectedClient.turnos?.find(t => t.estado !== 'CANCELADO') || selectedClient.turnos?.[0] || null;
  };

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
        showToast(data.message || `Mensaje de WhatsApp enviado correctamente a ${resendWppPhone}.`, 'success');
        if (selectedClient) {
          setSelectedClient(prev => ({
            ...prev,
            whatsapp: data.updatedWhatsapp || resendWppPhone.trim()
          }));
          setEditNotes(prev => ({
            ...prev,
            whatsapp: data.updatedWhatsapp || resendWppPhone.trim()
          }));
          loadClientData(selectedClient.id);
        }
        setResendWppModalTurno(null);
        fetchClients();
      } else {
        showToast(data.error || 'Error al enviar el WhatsApp.', 'error');
      }
    } catch (err) {
      console.error('Error sending WhatsApp notice:', err);
      showToast('Error de red al enviar el WhatsApp.', 'error');
    } finally {
      setSendingWppNotice(false);
    }
  };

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
        if (selectedClient) {
          setSelectedClient(prev => ({
            ...prev,
            email: data.updatedEmail || resendEmailAddress.trim()
          }));
          setEditNotes(prev => ({
            ...prev,
            email: data.updatedEmail || resendEmailAddress.trim()
          }));
          loadClientData(selectedClient.id);
        }
        setResendEmailModalTurno(null);
        fetchClients();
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

  // Fetch clients list
  const fetchClients = (customSearch = search, customFilter = filter, customOp = selectedOperadorId) => {
    setLoading(true);
    fetch(`/api/admin/clientes?search=${encodeURIComponent(customSearch)}&filter=${customFilter}&operadorId=${customOp}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setClients(data);
        }
      })
      .catch(err => console.error('Error fetching clients:', err))
      .finally(() => setLoading(false));
  };

  const handleToggleClientNotif = async (client) => {
    const nextVal = client.enviarNotificaciones === false ? true : false;
    setClients(prev => prev.map(c => c.id === client.id ? { ...c, enviarNotificaciones: nextVal } : c));
    try {
      const res = await fetch(`/api/admin/clientes/${client.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ enviarNotificaciones: nextVal })
      });
      if (res.ok) {
        showToast(nextVal ? `Notificaciones activadas para ${client.nombreCompleto}.` : `Notificaciones pausadas para ${client.nombreCompleto}.`);
        if (selectedClient && selectedClient.id === client.id) {
          setSelectedClient(prev => ({ ...prev, enviarNotificaciones: nextVal }));
          setEditNotes(prev => ({ ...prev, enviarNotificaciones: nextVal }));
        }
      } else {
        setClients(prev => prev.map(c => c.id === client.id ? { ...c, enviarNotificaciones: !nextVal } : c));
        showToast('Error al actualizar notificación del cliente.', 'error');
      }
    } catch (err) {
      console.error('Error toggling notif:', err);
      setClients(prev => prev.map(c => c.id === client.id ? { ...c, enviarNotificaciones: !nextVal } : c));
      showToast('Error de red al actualizar notificaciones.', 'error');
    }
  };

  const handleToggleClientResena = async (client) => {
    const nextVal = !client.recibioResena;
    setClients(prev => prev.map(c => c.id === client.id ? { ...c, recibioResena: nextVal } : c));
    try {
      const res = await fetch(`/api/admin/clientes/${client.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ recibioResena: nextVal })
      });
      if (res.ok) {
        showToast(nextVal ? `Marcado: ${client.nombreCompleto} recibió link de reseñas ⭐` : `Marcado: reseña pendiente para ${client.nombreCompleto}.`);
        if (selectedClient && selectedClient.id === client.id) {
          setSelectedClient(prev => ({ ...prev, recibioResena: nextVal }));
          setEditNotes(prev => ({ ...prev, recibioResena: nextVal }));
        }
      } else {
        setClients(prev => prev.map(c => c.id === client.id ? { ...c, recibioResena: !nextVal } : c));
        showToast('Error al actualizar estado de reseña.', 'error');
      }
    } catch (err) {
      console.error('Error toggling resena:', err);
      setClients(prev => prev.map(c => c.id === client.id ? { ...c, recibioResena: !nextVal } : c));
      showToast('Error de red al actualizar reseña.', 'error');
    }
  };

  const handleToggleBloqueado = async () => {
    if (!selectedClient) return;
    const isCurrentlyBlocked = Boolean(selectedClient.bloqueado || selectedClient.estado === 'BLOQUEADO');
    const nextVal = !isCurrentlyBlocked;
    try {
      const res = await fetch(`/api/admin/clientes/${selectedClient.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ 
          bloqueado: nextVal,
          estado: nextVal ? 'BLOQUEADO' : 'ACTIVO'
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSelectedClient(prev => ({ ...prev, bloqueado: nextVal, estado: nextVal ? 'BLOQUEADO' : 'ACTIVO' }));
        setEditNotes(prev => ({ ...prev, bloqueado: nextVal, estado: nextVal ? 'BLOQUEADO' : 'ACTIVO' }));
        setClients(prev => prev.map(c => c.id === selectedClient.id ? { ...c, bloqueado: nextVal, estado: nextVal ? 'BLOQUEADO' : 'ACTIVO' } : c));
        showToast(nextVal ? '🚫 Cliente bloqueado. La IA no le responderá y no podrá reservar por autogestión.' : '🟢 Cliente desbloqueado correctamente.');
      } else {
        showToast(data.error || 'Error al cambiar bloqueo del cliente.', 'error');
      }
    } catch (err) {
      console.error('Error toggling bloqueado:', err);
      showToast('Error de red al cambiar bloqueo.', 'error');
    }
  };

  const [globalNotifEnabled, setGlobalNotifEnabled] = useState(true);
  const [canales, setCanales] = useState(['ORGANICO', 'RECOMENDADO', 'GOOGLE', 'INSTAGRAM', 'CAMPANAS', 'WEB', 'MANUAL']);

  useEffect(() => {
    fetch('/api/admin/configuracion')
      .then(res => res.json())
      .then(data => {
        if (data && data.global_notifications_enabled !== undefined) {
          const isEnabled = data.global_notifications_enabled === 'true';
          setGlobalNotifEnabled(isEnabled);
        }
        if (data?.canales_adquisicion) {
          try {
            const arr = JSON.parse(data.canales_adquisicion);
            if (Array.isArray(arr) && arr.length > 0) setCanales(arr);
          } catch {}
        }
      })
      .catch(err => console.error('Error fetching global notif config:', err));

    fetch('/api/admin/usuarios')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setOperadores(data);
      })
      .catch(err => console.error('Error fetching operators in clientes:', err));
  }, []);

  useEffect(() => {
    fetchClients(search, filter);
  }, [filter]);

  const router = useRouter();
  const fromPage = searchParams.get('from');
  const dateParam = searchParams.get('date');
  const viewParam = searchParams.get('view');
  const turnoIdParam = searchParams.get('turnoId');

  // Helper para mapear respuesta de cliente desde API al formato canónico de editNotes
  const mapClientToEditNotes = useCallback((data) => {
    const fullName = data.nombreCompleto || '';
    const spaceIndex = fullName.indexOf(' ');
    const nombre = spaceIndex !== -1 ? fullName.substring(0, spaceIndex) : fullName;
    const apellido = spaceIndex !== -1 ? fullName.substring(spaceIndex + 1) : '';
    const { countryCode, number, customCode } = parsePhoneCountryAndNumber(data.whatsapp || '');

    let initialFechaPrimer = '';
    if (data.fechaPrimerTurno) {
      try {
        initialFechaPrimer = new Date(data.fechaPrimerTurno).toISOString().split('T')[0];
      } catch {
        initialFechaPrimer = '';
      }
    } else if (data.turnos && data.turnos.length > 0) {
      const sorted = [...data.turnos].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
      if (sorted[0]?.fecha) {
        try {
          initialFechaPrimer = new Date(sorted[0].fecha).toISOString().split('T')[0];
        } catch {
          initialFechaPrimer = '';
        }
      }
    } else if (data.fechaAlta) {
      try {
        initialFechaPrimer = new Date(data.fechaAlta).toISOString().split('T')[0];
      } catch {
        initialFechaPrimer = '';
      }
    }

    return {
      nombre,
      apellido,
      nombreCompleto: fullName,
      whatsapp: number,
      whatsappCountry: countryCode,
      whatsappCustomCode: customCode,
      email: data.email || '',
      dni: data.dni || '',
      canalAdquisicion: data.canalAdquisicion || 'ORGANICO',
      frecuencia: data.frecuencia,
      fechaPrimerTurno: initialFechaPrimer,
      fechaNacimiento: data.fechaNacimiento ? new Date(data.fechaNacimiento).toISOString().split('T')[0] : '',
      sesionesPrevias: data.sesionesPrevias !== undefined && data.sesionesPrevias !== null ? data.sesionesPrevias : 0,
      observaciones: data.observaciones || '',
      notasGonzalo: data.notasGonzalo || '',
      enviarNotificaciones: data.enviarNotificaciones !== false,
      bloqueado: Boolean(data.bloqueado),
      recibioResena: Boolean(data.recibioResena),
      permitirReprogramacionCorta: Boolean(data.permitirReprogramacionCorta),
      excepcionSena: Boolean(data.excepcionSena),
      excepcionSenaFecha: data.excepcionSenaFecha || null,
      notifWhatsapp: data.notifWhatsapp !== false,
      notifEmail: data.notifEmail !== false,
      notifAltaTurno: data.notifAltaTurno !== false,
      notifCancelacion: data.notifCancelacion !== false,
      notifReprogramacion: data.notifReprogramacion !== false,
      notifMantenimiento: data.notifMantenimiento !== false
    };
  }, []);

  // Sync individual discount form when selectedClient changes
  useEffect(() => {
    if (!selectedClient) return;
    const pct = Number(selectedClient.descuentoIndividualPorcentaje || 0);
    const total = Number(selectedClient.descuentoIndividualSesionesTotal || 0);
    const usadas = Number(selectedClient.descuentoIndividualSesionesUsadas || 0);
    if (pct > 0 && total > 0 && usadas < total) {
      setIndivDiscountPct(String(pct));
      setIndivDiscountSesiones(String(total));
    } else {
      setIndivDiscountPct('');
      setIndivDiscountSesiones('1');
    }
  }, [selectedClient?.id, selectedClient?.descuentoIndividualPorcentaje, selectedClient?.descuentoIndividualSesionesTotal, selectedClient?.descuentoIndividualSesionesUsadas]);

  const handleSaveIndividualDiscount = async (anular = false) => {
    if (!selectedClient?.id || currentUserRole !== 'ADMIN') return;
    setSavingIndivDiscount(true);
    try {
      const payload = anular
        ? { descuentoIndividualAnular: true }
        : {
            descuentoIndividualPorcentaje: Number(indivDiscountPct),
            descuentoIndividualSesionesTotal: Number(indivDiscountSesiones)
          };
      const res = await fetch(`/api/admin/clientes/${selectedClient.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'No se pudo actualizar el descuento individual.');
        return;
      }
      loadClientData(selectedClient.id);
      if (typeof showToastMsg === 'function') {
        showToastMsg(anular ? 'Descuento individual anulado' : 'Descuento individual guardado');
      }
    } catch (err) {
      console.error('Error updating individual discount:', err);
      alert('Error de conexión al guardar el descuento individual.');
    } finally {
      setSavingIndivDiscount(false);
    }
  };

  // Fetch individual profile details
  const loadClientData = (clientId) => {
    fetch(`/api/admin/clientes/${clientId}?_t=${Date.now()}`, { cache: 'no-store', credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        if (data && !data.error) {
          setSelectedClient(data);
          const loadedNotes = mapClientToEditNotes(data);
          setEditNotes(loadedNotes);
          initialEditNotesRef.current = JSON.stringify(loadedNotes);
          setActiveTab('history');
          setIsProfileOpen(true);
        }
      })
      .catch(err => console.error('Error fetching client profile:', err));
  };

  // Sincronización en vivo multi-dispositivo (Box <-> Recepción) cuando la ficha del cliente está abierta (D-202)
  useEffect(() => {
    if (!isProfileOpen || !selectedClient?.id || isSavingNotes) return;
    const activeId = selectedClient.id;

    const syncClientProfile = async () => {
      if (typeof document === 'undefined' || document.visibilityState !== 'visible' || isSavingNotes) return;
      try {
        const res = await fetch(`/api/admin/clientes/${activeId}?_t=${Date.now()}`, { cache: 'no-store', credentials: 'include' });
        if (!res.ok) return;
        const fresh = await res.json().catch(() => null);
        if (!fresh || fresh.error || fresh.id !== activeId || isSavingNotes) return;

        setSelectedClient(prev => (prev && prev.id === fresh.id ? fresh : prev));
        const freshNotes = mapClientToEditNotes(fresh);
        let oldBase = {};
        try { oldBase = initialEditNotesRef.current ? JSON.parse(initialEditNotesRef.current) : {}; } catch { oldBase = {}; }

        setEditNotes(curr => {
          const merged = { ...curr };
          const nextBase = { ...oldBase };
          for (const k of Object.keys(freshNotes)) {
            const wasClean = String(curr[k] ?? '') === String(oldBase[k] ?? '');
            nextBase[k] = freshNotes[k];
            if (wasClean) {
              merged[k] = freshNotes[k];
            }
          }
          initialEditNotesRef.current = JSON.stringify(nextBase);
          return merged;
        });
      } catch (_) {}
    };

    const interval = setInterval(syncClientProfile, 10000);
    const handleFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') syncClientProfile();
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [isProfileOpen, selectedClient?.id, isSavingNotes, mapClientToEditNotes]);

  // Trigger search profile when query param 'id' is present
  useEffect(() => {
    if (initialClientId) {
      loadClientData(initialClientId);
    } else {
      setIsProfileOpen(false);
      setSelectedClient(null);
    }
  }, [initialClientId]);

  // Debounced live search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClients(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetch('/api/auth/session')
      .then(r => r.json())
      .then(d => {
        if (d?.user?.rol) {
          setCurrentUserRole(d.user.rol);
          if (d.user.rol === 'OPERADOR' && !initialClientId) {
            router.replace('/admin/agenda');
          }
        }
      })
      .catch(() => {});
  }, [initialClientId, router]);

  const hasUnsavedProfileChanges = () => {
    if (!selectedClient || !initialEditNotesRef.current) return false;
    try {
      return JSON.stringify(editNotes) !== initialEditNotesRef.current;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !isProfileOpen) return;
    const handleBeforeUnload = (e) => {
      if (hasUnsavedProfileChanges()) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  });

  const executeCloseProfile = () => {
    setShowProfileUnsavedModal(false);
    safeUnlockBodyScroll();
    let storedAgendaCtx = null;
    try {
      const raw = sessionStorage.getItem('clientes_return_agenda');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.ts && (Date.now() - Number(parsed.ts)) < 30 * 60 * 1000) {
          storedAgendaCtx = parsed;
        }
        sessionStorage.removeItem('clientes_return_agenda');
      }
    } catch {}

    if (fromPage === 'agenda' || currentUserRole === 'OPERADOR' || storedAgendaCtx) {
      const params = [];
      const rDate = dateParam || storedAgendaCtx?.date;
      const rView = viewParam || storedAgendaCtx?.view;
      const rTurnoId = turnoIdParam || storedAgendaCtx?.turnoId;
      if (rDate) params.push(`date=${encodeURIComponent(rDate)}`);
      if (rView) params.push(`view=${encodeURIComponent(rView)}`);
      if (rTurnoId) params.push(`turnoId=${encodeURIComponent(rTurnoId)}`);
      params.push('fromAgendaReturn=true');
      const queryStr = params.length > 0 ? `?${params.join('&')}` : '';
      window.location.href = `/admin/agenda${queryStr}`;
      return;
    }

    setIsProfileOpen(false);
    router.push('/admin/clientes');
  };

  // Handle modal close (guard against unsaved profile changes - D-199)
  const handleCloseProfile = () => {
    if (hasUnsavedProfileChanges()) {
      setShowProfileUnsavedModal(true);
      return;
    }
    executeCloseProfile();
  };

  // Safe WebKit BFCache and unmount cleanup to prevent iOS freeze
  useEffect(() => {
    const handlePageShow = (e) => {
      safeUnlockBodyScroll();
      if (e.persisted) {
        window.location.reload();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      safeUnlockBodyScroll();
    };
  }, []);

  // Handle client status toggle (ACTIVO <-> FINALIZADO)
  const handleToggleEstado = async (newEstado) => {
    if (!selectedClient) return;
    try {
      const res = await fetch(`/api/admin/clientes/${selectedClient.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ estado: newEstado })
      });
      const data = await res.json();
      if (res.ok) {
        setSelectedClient(prev => ({
          ...prev,
          estado: data.estado
        }));
        showToast(`Estado del cliente cambiado a: ${data.estado}`);
        fetchClients(); // refresh list
      } else {
        showToast(res.status === 401 ? '⚠️ Sesión expirada. Por favor iniciá sesión.' : `Error: ${data.error}`, 'error');
      }
    } catch (err) {
      console.error('Error changing client status:', err);
      showToast('Error de red al actualizar estado.', 'error');
    }
  };

  const handleCreateClient = async (e) => {
    e.preventDefault();
    try {
      const fullPhone = buildFullPhone(newClient.whatsappCountry, newClient.whatsappCustomCode, newClient.whatsapp);
      const cleanDni = newClient.dni ? String(newClient.dni).replace(/\D/g, '').trim() : null;
      const payload = {
        ...newClient,
        dni: cleanDni,
        whatsapp: fullPhone,
        nombreCompleto: `${newClient.nombre.trim()} ${newClient.apellido.trim()}`.trim(),
        fechaNacimiento: newClient.fechaNacimiento || null
      };
      const res = await fetch('/api/admin/clientes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setIsCreateOpen(false);
        setNewClient({
          nombre: '',
          apellido: '',
          nombreCompleto: '',
          whatsapp: '',
          whatsappCountry: '54',
          whatsappCustomCode: '',
          email: '',
          dni: '',
          fechaNacimiento: '',
          fechaPrimerTurno: '',
          sesionesPrevias: 0,
          frecuencia: 4,
          observaciones: '',
          notesGonzalo: '',
          canalAdquisicion: 'ORGANICO',
          enviarNotificaciones: true
        });
        showToast('Cliente creado correctamente.');
        fetchClients();
      } else {
        const errData = await res.json();
        showToast(`Error al crear cliente: ${errData.error || 'error desconocido'}`, 'error');
      }
    } catch (err) {
      console.error('Error creating client:', err);
      showToast('Error de red al crear cliente.', 'error');
    }
  };

  const parseAndFillClientData = (rawText) => {
    if (!rawText) return {};
    const text = rawText.trim();
    const updates = {};

    // 1. Email
    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) {
      updates.email = emailMatch[0].trim();
    }

    // 2. Phone
    const phoneRegex = /(?:\+?54\s*9?\s*)?(?:11|[23][0-9]{2,3})\s*(?:15)?\s*\d{3,4}[-\s]?\d{4}/;
    const phoneMatch = text.match(phoneRegex);
    if (phoneMatch) {
      let digits = phoneMatch[0].replace(/\D/g, '');
      if (digits.startsWith('549') && digits.length > 10) digits = digits.substring(3);
      else if (digits.startsWith('54') && digits.length > 10) digits = digits.substring(2);
      if (digits.startsWith('0') && digits.length > 10) digits = digits.substring(1);
      if (digits.startsWith('15') && digits.length === 10) digits = '11' + digits.substring(2);
      updates.whatsapp = digits;
      updates.whatsappCountry = '54';
    } else {
      const numbers = text.match(/\b\d{8,12}\b/g) || [];
      for (const num of numbers) {
        if (!updates.dni && (num.length === 7 || num.length === 8)) {
          // potential DNI
        } else if (!updates.whatsapp && num.length >= 8) {
          let digits = num;
          if (digits.startsWith('549') && digits.length > 10) digits = digits.substring(3);
          else if (digits.startsWith('54') && digits.length > 10) digits = digits.substring(2);
          updates.whatsapp = digits;
          updates.whatsappCountry = '54';
          break;
        }
      }
    }

    // 3. DNI
    const dniExplicit = text.match(/(?:DNI|Documento|Doc)[:\s]*([0-9.]+)/i);
    if (dniExplicit) {
      const cleanDni = dniExplicit[1].replace(/\D/g, '');
      if (cleanDni.length >= 6 && cleanDni.length <= 9) {
        updates.dni = cleanDni;
      }
    }
    if (!updates.dni) {
      const dniPattern = text.match(/\b\d{1,2}\.?\d{3}\.?\d{3}\b/);
      if (dniPattern) {
        const clean = dniPattern[0].replace(/\D/g, '');
        if (clean !== updates.whatsapp) {
          updates.dni = clean;
        }
      }
    }

    // 4. Name
    const nameExplicit = text.match(/(?:Nombre(?:\s*y\s*Apellido)?|Cliente)[:\s]*([A-Za-zÁÉÍÓÚáéíóúñÑ\s]+)/i);
    if (nameExplicit) {
      const full = nameExplicit[1].trim();
      const parts = full.split(/\s+/);
      if (parts.length === 1) {
        updates.nombre = parts[0];
      } else if (parts.length >= 2) {
        updates.nombre = parts.slice(0, parts.length - 1).join(' ');
        updates.apellido = parts[parts.length - 1];
      }
    } else {
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      for (const line of lines) {
        if (line.includes('@') || line.match(/https?:\/\//) || line.toLowerCase().includes('dni')) continue;
        const letterRatio = (line.match(/[A-Za-zÁÉÍÓÚáéíóúñÑ]/g) || []).length / Math.max(1, line.length);
        if (letterRatio > 0.6 && line.length >= 3 && line.length <= 40) {
          const parts = line.split(/\s+/);
          if (parts.length === 1) {
            updates.nombre = parts[0];
          } else if (parts.length >= 2) {
            updates.nombre = parts.slice(0, parts.length - 1).join(' ');
            updates.apellido = parts[parts.length - 1];
          }
          break;
        }
      }
    }

    setNewClient(prev => ({
      ...prev,
      ...updates
    }));

    return updates;
  };

  const handleSmartPasteClientData = async () => {
    try {
      let text = '';
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
        try {
          text = await navigator.clipboard.readText();
        } catch (e) {
          console.log('Clipboard API access denied, falling back to prompt', e);
        }
      }
      if (!text) {
        text = window.prompt('Pegá acá el texto copiado con los datos del cliente (WhatsApp, nombre, etc.):');
      }
      if (!text || !text.trim()) return;
      const parsed = parseAndFillClientData(text.trim());
      const foundCount = Object.keys(parsed || {}).length;
      if (foundCount > 0) {
        showToast(`Se autocompletaron ${foundCount} datos del cliente.`);
      } else {
        showToast('No se detectaron campos reconocibles en el texto.', 'error');
      }
    } catch (err) {
      console.error('Error in smart paste:', err);
      showToast('Error al pegar datos del portapapeles.', 'error');
    }
  };

  const handlePasteField = async (fieldName, target = 'new') => {
    try {
      let text = '';
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
        try {
          text = await navigator.clipboard.readText();
        } catch (e) {
          console.log('Clipboard API denied, fallback to prompt', e);
        }
      }
      if (!text) {
        text = window.prompt(`Pegar texto para ${fieldName}:`);
      }
      if (!text) return;
      text = text.trim();

      const setter = target === 'new' ? setNewClient : setEditNotes;

      if (fieldName === 'whatsapp') {
        let clean = text.replace(/\D/g, '');
        if (clean.startsWith('549') && clean.length > 10) clean = clean.substring(3);
        else if (clean.startsWith('54') && clean.length > 10) clean = clean.substring(2);
        if (clean.startsWith('0') && clean.length > 10) clean = clean.substring(1);
        if (clean.startsWith('15') && clean.length === 10) clean = '11' + clean.substring(2);
        setter(prev => ({ ...prev, whatsapp: clean }));
        showToast('WhatsApp pegado.');
      } else if (fieldName === 'dni') {
        const clean = text.replace(/\D/g, '');
        setter(prev => ({ ...prev, dni: clean }));
        showToast('DNI pegado.');
      } else if (fieldName === 'email') {
        const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        const emailVal = match ? match[0] : text;
        setter(prev => ({ ...prev, email: emailVal }));
        showToast('Email pegado.');
      } else if (fieldName === 'nombre') {
        const parts = text.split(/\s+/);
        if (parts.length > 1 && (target === 'new' ? !newClient.apellido : !editNotes.apellido)) {
          setter(prev => ({
            ...prev,
            nombre: parts.slice(0, parts.length - 1).join(' '),
            apellido: parts[parts.length - 1]
          }));
          showToast('Nombre y Apellido pegados.');
        } else {
          setter(prev => ({ ...prev, nombre: text }));
          showToast('Nombre pegado.');
        }
      } else if (fieldName === 'apellido') {
        setter(prev => ({ ...prev, apellido: text }));
        showToast('Apellido pegado.');
      }
    } catch (err) {
      console.error('Error pasting field:', err);
      showToast('No se pudo pegar el texto.', 'error');
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchClients(search);
  };

  // Navigate to individual profile via search param
  const handleClientClick = (clientId) => {
    try { sessionStorage.removeItem('clientes_return_agenda'); } catch {}
    router.push(`/admin/clientes?id=${clientId}${fromPage ? `&from=${fromPage}` : ''}`);
  };

  // Save admin profile notes/frequency settings
  const handleSaveNotes = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (!selectedClient) return false;
    setIsSavingNotes(true);
    try {
      const fullPhone = buildFullPhone(editNotes.whatsappCountry, editNotes.whatsappCustomCode, editNotes.whatsapp);
      const cleanDni = editNotes.dni ? String(editNotes.dni).replace(/\D/g, '').trim() : null;
      const fullNombre = `${editNotes.nombre.trim()} ${editNotes.apellido.trim()}`.trim();

      // Diff-only payload (D-202): enviar ÚNICAMENTE los campos realmente modificados en esta sesión,
      // para que Recepción y Box jamás se pisen entre sí al guardar campos distintos del mismo cliente.
      let baseNotes = {};
      try { baseNotes = initialEditNotesRef.current ? JSON.parse(initialEditNotesRef.current) : {}; } catch { baseNotes = {}; }
      const baseFullPhone = buildFullPhone(baseNotes.whatsappCountry || '54', baseNotes.whatsappCustomCode || '', baseNotes.whatsapp || '');
      const baseCleanDni = baseNotes.dni ? String(baseNotes.dni).replace(/\D/g, '').trim() : null;
      const baseFullNombre = `${(baseNotes.nombre || '').trim()} ${(baseNotes.apellido || '').trim()}`.trim();

      const payload = {};
      if (fullNombre && fullNombre !== baseFullNombre) payload.nombreCompleto = fullNombre;
      if (fullPhone !== baseFullPhone) payload.whatsapp = fullPhone;
      if ((editNotes.email || '').trim() !== (baseNotes.email || '').trim()) payload.email = (editNotes.email || '').trim();
      if ((cleanDni || '') !== (baseCleanDni || '')) payload.dni = cleanDni;
      if (editNotes.canalAdquisicion !== baseNotes.canalAdquisicion) payload.canalAdquisicion = editNotes.canalAdquisicion;
      if (Number(editNotes.frecuencia || 4) !== Number(baseNotes.frecuencia || 4)) payload.frecuencia = Number(editNotes.frecuencia || 4);
      if ((editNotes.fechaPrimerTurno || '') !== (baseNotes.fechaPrimerTurno || '')) payload.fechaPrimerTurno = editNotes.fechaPrimerTurno || null;
      if ((editNotes.fechaNacimiento || '') !== (baseNotes.fechaNacimiento || '')) payload.fechaNacimiento = editNotes.fechaNacimiento || null;
      if (Number(editNotes.sesionesPrevias || 0) !== Number(baseNotes.sesionesPrevias || 0)) payload.sesionesPrevias = Number(editNotes.sesionesPrevias) || 0;
      if ((editNotes.observaciones || '') !== (baseNotes.observaciones || '')) payload.observaciones = editNotes.observaciones;
      if ((editNotes.notasGonzalo || '').trim() !== (baseNotes.notasGonzalo || '').trim()) payload.notasGonzalo = editNotes.notasGonzalo;

      const boolKeys = [
        'enviarNotificaciones', 'bloqueado', 'recibioResena', 'permitirReprogramacionCorta',
        'excepcionSena', 'notifWhatsapp', 'notifEmail', 'notifAltaTurno',
        'notifCancelacion', 'notifReprogramacion', 'notifMantenimiento'
      ];
      for (const bk of boolKeys) {
        if (Boolean(editNotes[bk]) !== Boolean(baseNotes[bk])) {
          payload[bk] = Boolean(editNotes[bk]);
        }
      }

      if (Object.keys(payload).length === 0) {
        showToast('No hay cambios pendientes para guardar.');
        setIsSavingNotes(false);
        return true;
      }
      const res = await fetch(`/api/admin/clientes/${selectedClient.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        const parsedSaved = parsePhoneCountryAndNumber(data.whatsapp || '');
        setSelectedClient({
          ...selectedClient,
          nombreCompleto: data.nombreCompleto,
          whatsapp: data.whatsapp,
          email: data.email,
          dni: data.dni,
          canalAdquisicion: data.canalAdquisicion,
          frecuencia: data.frecuencia,
          fechaPrimerTurno: data.fechaPrimerTurno,
          fechaNacimiento: data.fechaNacimiento,
          sesionesPrevias: data.sesionesPrevias,
          observaciones: data.observaciones,
          notasGonzalo: data.notasGonzalo,
          enviarNotificaciones: data.enviarNotificaciones,
          bloqueado: data.bloqueado,
          recibioResena: data.recibioResena,
          permitirReprogramacionCorta: data.permitirReprogramacionCorta,
          excepcionSena: data.excepcionSena,
          excepcionSenaFecha: data.excepcionSenaFecha || null,
          notifWhatsapp: data.notifWhatsapp,
          notifEmail: data.notifEmail,
          notifAltaTurno: data.notifAltaTurno,
          notifCancelacion: data.notifCancelacion,
          notifReprogramacion: data.notifReprogramacion,
          notifMantenimiento: data.notifMantenimiento
        });
        const nextEditNotes = {
          ...editNotes,
          whatsapp: parsedSaved.number,
          whatsappCountry: parsedSaved.countryCode,
          whatsappCustomCode: parsedSaved.customCode,
          canalAdquisicion: data.canalAdquisicion || editNotes.canalAdquisicion,
          notasGonzalo: data.notasGonzalo !== undefined ? (data.notasGonzalo || '') : editNotes.notasGonzalo,
          enviarNotificaciones: data.enviarNotificaciones,
          bloqueado: data.bloqueado,
          recibioResena: data.recibioResena,
          permitirReprogramacionCorta: data.permitirReprogramacionCorta,
          excepcionSena: data.excepcionSena !== undefined ? Boolean(data.excepcionSena) : editNotes.excepcionSena,
          excepcionSenaFecha: data.excepcionSenaFecha !== undefined ? data.excepcionSenaFecha : editNotes.excepcionSenaFecha,
          notifWhatsapp: data.notifWhatsapp,
          notifEmail: data.notifEmail,
          notifAltaTurno: data.notifAltaTurno,
          notifCancelacion: data.notifCancelacion,
          notifReprogramacion: data.notifReprogramacion,
          notifMantenimiento: data.notifMantenimiento
        };
        setEditNotes(nextEditNotes);
        initialEditNotesRef.current = JSON.stringify(nextEditNotes);
        showToast('Ficha del cliente actualizada correctamente.');
        fetchClients(); // refresh list
        return true;
      } else {
        showToast(res.status === 401 ? '⚠️ Sesión expirada. Por favor iniciá sesión.' : (data.error || 'Error al actualizar la ficha.'), 'error');
        return false;
      }
    } catch (err) {
      console.error('Error saving notes:', err);
      showToast('Error al actualizar la ficha del cliente.', 'error');
      return false;
    } finally {
      setIsSavingNotes(false);
    }
  };

  // Delete client
  const handleDeleteClient = async (clientId) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este cliente? Esto borrará también todo su historial de turnos.')) return;
    try {
      const res = await fetch(`/api/admin/clientes/${clientId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        setIsProfileOpen(false);
        showToast('Cliente eliminado correctamente.');
        fetchClients();
      } else {
        showToast('No se pudo eliminar el cliente.', 'error');
      }
    } catch (e) {
      console.error('Error deleting client:', e);
      showToast('Error de red al intentar eliminar el cliente.', 'error');
    }
  };

  // Calculations for profile overview
  const getProfileStats = (client) => {
    if (!client || !client.turnos) return { count: 0, totalCount: 0, previasCount: 0, lastDate: 'Nunca', firstDate: 'Sin turnos', timeSinceLast: 'N/A', nextTurn: null };
    
    const turnosRealizados = client.turnos.filter(t => t.estado === 'REALIZADO');
    const count = turnosRealizados.length;
    const previasCount = Number(client.sesionesPrevias) || 0;
    const totalCount = count + previasCount;
    
    let lastDate = 'Nunca';
    let timeSinceLast = 'N/A';

    if (count > 0) {
      // client.turnos are ordered by date desc
      const last = turnosRealizados[0];
      lastDate = formatLocalDateMedium(last.fecha);

      // time elapsed
      const datePart = new Date(last.fecha).toISOString().split('T')[0];
      const [year, month, day] = datePart.split('-').map(Number);
      const lastD = new Date(year, month - 1, day);
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const diffTime = Math.abs(today - lastD);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays < 30) {
        timeSinceLast = `${diffDays} días`;
      } else {
        const months = Math.floor(diffDays / 30);
        const days = diffDays % 30;
        timeSinceLast = `${months} ${months === 1 ? 'mes' : 'meses'}${days > 0 ? ` y ${days} días` : ''}`;
      }
    }

    // Determine first date
    let firstDate = 'Sin turnos';
    if (client.fechaPrimerTurno) {
      firstDate = formatLocalDateMedium(client.fechaPrimerTurno);
    } else if (client.turnos.length > 0) {
      const sortedAsc = [...client.turnos].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
      firstDate = formatLocalDateMedium(sortedAsc[0].fecha);
    } else if (client.fechaAlta) {
      firstDate = formatLocalDateMedium(client.fechaAlta);
    }

    // Next turn if any (strictly tomorrow or later, ignoring today/past)
    const startOfTomorrow = new Date();
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);
    startOfTomorrow.setHours(0, 0, 0, 0);

    const nextTurn = client.turnos.find(t => {
      const datePart = new Date(t.fecha).toISOString().split('T')[0];
      const [year, month, day] = datePart.split('-').map(Number);
      const tDate = new Date(year, month - 1, day);
      return tDate >= startOfTomorrow && t.estado !== 'CANCELADO';
    });

    return {
      count,
      totalCount,
      previasCount,
      lastDate,
      firstDate,
      timeSinceLast,
      nextTurn,
      lastTurno: count > 0 ? turnosRealizados[0] : null,
      edad: calculateAge(client.fechaNacimiento)
    };
  };

  const stats = selectedClient ? getProfileStats(selectedClient) : null;

  return (
    <div>
      {/* Page Header */}
      <div className={styles.header} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <h2>Directorio de Clientes</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Busca, filtra y revisa las fichas digitales de tus clientes.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleExportClients}
            className="btn"
            style={{
              padding: '0.75rem 1.25rem',
              borderRadius: '8px',
              backgroundColor: '#16a34a',
              color: '#ffffff',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            📥 Exportar Excel / CSV
          </button>
          <button onClick={() => {
            setNewClient({
              nombre: '',
              apellido: '',
              nombreCompleto: '',
              whatsapp: '',
              whatsappCountry: '54',
              whatsappCustomCode: '',
              email: '',
              dni: '',
              fechaNacimiento: '',
              fechaPrimerTurno: '',
              sesionesPrevias: 0,
              frecuencia: 4,
              observaciones: '',
              notesGonzalo: '',
              canalAdquisicion: 'ORGANICO',
              enviarNotificaciones: true
            });
            setIsCreateOpen(true);
          }} className="btn btn-primary" style={{ padding: '0.75rem 1.5rem', borderRadius: '8px' }}>
            + Crear Nuevo Cliente
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <form onSubmit={handleSearchSubmit} className={styles.searchBar}>
        <input
          type="text"
          placeholder="Buscar cliente por nombre, email o WhatsApp..."
          className={styles.searchInput}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" style={{ borderRadius: '8px', padding: '0.75rem 1.25rem' }}>
          <SearchIcon /> Buscar
        </button>
        <select
          className={styles.filterSelect}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          title="Filtro Principal de Clientes"
        >
          <optgroup label="Tipo de Cliente">
            <option value="all">Todos los clientes</option>
            <option value="new">Clientes nuevos (≤ 1 sesión)</option>
            <option value="recurrent">Clientes recurrentes (&gt; 1 sesión)</option>
            <option value="upcoming">Con turno próximo</option>
            <option value="no_upcoming">Sin próximo turno</option>
            <option value="canceled">Que han cancelado</option>
            <option value="no_show">Que no asistieron</option>
          </optgroup>
          <optgroup label="Notificaciones WhatsApp / Email">
            <option value="notif_activas">Notificaciones Activas</option>
            <option value="notif_pausadas">Notificaciones Pausadas</option>
          </optgroup>
          <optgroup label="Reseñas de Google">
            <option value="resena_con">Con Reseña enviada</option>
            <option value="resena_sin">Sin Reseña (Pendiente)</option>
          </optgroup>
        </select>
        {currentUserRole !== 'OPERADOR' && operadores.length > 0 && (
          <select
            className={styles.filterSelect}
            value={selectedOperadorId}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedOperadorId(val);
              fetchClients(search, filter, val);
            }}
            title="Filtrar Clientes por Operador Asignado (D-137)"
            style={{ minWidth: '180px' }}
          >
            <option value="ALL">👤 Todos los Operadores</option>
            {operadores.map(op => (
              <option key={op.id} value={op.id}>
                👤 {op.nombre} {op.rol === 'ADMIN' ? '⭐ (Admin)' : ''}
              </option>
            ))}
          </select>
        )}
      </form>

      {/* List Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--color-gold)' }}>
          Cargando listado de clientes...
        </div>
      ) : clients.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
          No se encontraron clientes con los filtros aplicados.
        </div>
      ) : (
        <div className={styles.cardsList}>
          {clients.map(client => {
            const isNotifActive = client.enviarNotificaciones !== false;
            const isResenaActive = Boolean(client.recibioResena);
            const statusLabel = client.estado === 'ACTIVO' ? '🟢 ACTIVO' : (client.estado === 'FINALIZADO' ? '🏁 FINALIZADO' : '🛠️ MANTENIMIENTO');

            return (
              <div 
                key={client.id} 
                className={styles.clientCard}
                onClick={() => handleClientClick(client.id)}
              >
                <div className={styles.clientCardHeader}>
                  <div className={styles.clientCardName}>
                    <span>{client.nombreCompleto}</span>
                    {client.bloqueado && (
                      <span style={{ fontSize: '0.72rem', color: '#b91c1c', backgroundColor: '#fee2e2', border: '1px solid #f87171', padding: '1px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
                        🚫 Bloqueado
                      </span>
                    )}
                  </div>
                  <button 
                    type="button"
                    className={styles.clientCardMenuBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClientClick(client.id);
                    }}
                    title="Ver ficha del cliente"
                  >
                    ⋮
                  </button>
                </div>

                <div className={styles.clientCardContact}>
                  <div className={styles.clientContactItem}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                    </svg>
                    <span>{formatDisplayPhone(client.whatsapp)}</span>
                  </div>
                  <div className={styles.clientContactItem}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                      <polyline points="22,6 12,13 2,6"></polyline>
                    </svg>
                    <span>{client.email || 'Sin correo registrado'}</span>
                  </div>
                </div>

                <div className={styles.clientCardBadges}>
                  {/* Badge Notificaciones (Interactivo) */}
                  <span
                    className={`${styles.badgePill} ${isNotifActive ? styles.badgeNotifActive : styles.badgeNotifInactive}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleClientNotif(client);
                    }}
                    title={isNotifActive ? 'Notificaciones activadas (Click para pausar)' : 'Notificaciones pausadas (Click para activar)'}
                  >
                    {isNotifActive ? '✓ Notif.' : '✕ Notif.'}
                  </span>

                  {/* Badge Reseña (Interactivo) */}
                  <span
                    className={`${styles.badgePill} ${isResenaActive ? styles.badgeResenaActive : styles.badgeResenaInactive}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleClientResena(client);
                    }}
                    title={isResenaActive ? 'Reseña enviada / recibida' : 'Pendiente de reseña de Google (Click para marcar)'}
                  >
                    {isResenaActive ? '⭐️ Reseña' : '☆ Reseña'}
                  </span>

                  {/* Badge Canal de Adquisición */}
                  <span className={`${styles.badgePill} ${styles.badgeCanal}`}>
                    📊 {formatCanalAdquisicion(client.canalAdquisicion)}
                  </span>

                  {/* Badge Estado */}
                  <span 
                    className={`${agendaStyles.statusPill} ${client.estado === 'ACTIVO' ? agendaStyles.badgeSenado : (client.estado === 'FINALIZADO' ? agendaStyles.badgeRealizado : agendaStyles.badgeNoAsistio)}`}
                    style={{ fontSize: '0.72rem', padding: '0.22rem 0.65rem', borderRadius: '9999px', fontWeight: 600 }}
                  >
                    {statusLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PROFILE MODAL (Ficha completa) */}
      {isProfileOpen && selectedClient && stats && (
        <div className={agendaStyles.modalOverlay}>
          <div className={`glass-card premium-border ${agendaStyles.modalContent} ${styles.profileModalContent}`}>
            <div className={`${agendaStyles.modalHeader} ${styles.profileHeader}`}>
              {/* Row 1: Client Title & Close Button */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%', gap: '0.75rem' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <h3 className={styles.ficheTitle} style={{ margin: 0, fontSize: '1.3rem', wordBreak: 'break-word', color: 'var(--text-primary)' }}>
                      {selectedClient.nombreCompleto}
                    </h3>
                    {(selectedClient.bloqueado || selectedClient.estado === 'BLOQUEADO') && (
                      <span style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#b91c1c', border: '1px solid #f87171', fontWeight: 'bold' }}>
                        🚫 Bloqueado (IA y Autogestión)
                      </span>
                    )}
                    {selectedClient.recibioResena && (
                      <span style={{ fontSize: '0.72rem', padding: '0.2rem 0.45rem', borderRadius: '4px', backgroundColor: '#fef9c3', color: '#854d0e', border: '1px solid #fde047', fontWeight: 'bold' }}>
                        ⭐ Reseña Enviada
                      </span>
                    )}
                    {selectedClient.enviarNotificaciones === false && (
                      <span style={{ fontSize: '0.72rem', padding: '0.2rem 0.45rem', borderRadius: '4px', backgroundColor: '#d4a54d', color: '#000', fontWeight: 'bold' }}>
                        ⚠️ Notificaciones Desactivadas
                      </span>
                    )}
                  </div>
                  <div className={styles.clientMetaList}>
                    <span className={styles.clientMetaItem}>Alta: {new Date(selectedClient.fechaAlta).toLocaleDateString('es-ES')}</span>
                    {currentUserRole !== 'OPERADOR' && (
                      <span className={styles.clientMetaItem}>DNI: {selectedClient.dni || 'Sin registrar'}</span>
                    )}
                    <span className={styles.clientMetaItem}>
                      Nacimiento: {selectedClient.fechaNacimiento ? `${formatBirthDate(selectedClient.fechaNacimiento)}${stats.edad !== null ? ` (${stats.edad} años)` : ''}` : 'Sin registrar'}
                    </span>
                    <span className={styles.clientMetaItem}>Canal: {formatCanalAdquisicion(selectedClient.canalAdquisicion)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseProfile}
                  className={agendaStyles.closeBtn}
                  style={{ fontSize: '1.8rem', lineHeight: 1, flexShrink: 0, marginTop: '-0.25rem', touchAction: 'manipulation' }}
                >
                  &times;
                </button>
              </div>

              {/* Row 2: Action button on its own line */}
              {currentUserRole !== 'OPERADOR' && (
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', width: '100%' }}>
                  <button
                    type="button"
                    onClick={() => window.open(`/admin/clientes/${selectedClient.id}/imprimir`, '_blank')}
                    className="btn"
                    title="Imprimir o Descargar Ficha en PDF"
                    style={{
                      backgroundColor: '#1f2937',
                      color: '#e5e7eb',
                      border: '1px solid #374151',
                      borderRadius: '6px',
                      padding: '0.45rem 0.85rem',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      boxSizing: 'border-box'
                    }}
                  >
                    📄 Descargar PDF / Imprimir
                  </button>
                </div>
              )}
            </div>

            {/* Tabs */}
            <div className={styles.tabs}>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`${styles.tabBtn} ${activeTab === 'history' ? styles.tabBtnActive : ''}`}
              >
                <span className={styles.tabDesktopText}>Ficha Histórica</span>
                <span className={styles.tabMobileText}>📋 Historial</span>
              </button>
              {currentUserRole !== 'OPERADOR' && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className={`${styles.tabBtn} ${activeTab === 'logs' ? styles.tabBtnActive : ''}`}
                  >
                    <span className={styles.tabDesktopText}>Historial Notificaciones</span>
                    <span className={styles.tabMobileText}>🔔 Avisos</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className={`${styles.tabBtn} ${activeTab === 'settings' ? styles.tabBtnActive : ''}`}
                  >
                    <span className={styles.tabDesktopText}>ABM Clientes</span>
                    <span className={styles.tabMobileText}>⚙️ ABM Clientes</span>
                  </button>
                </>
              )}
            </div>

            {/* Scrollable Content Container */}
            <div className={styles.modalBody}>

            {/* TAB CONTENT: History */}
            {activeTab === 'history' && (
              <div className={styles.ficheContainer}>
                {/* Full-width: Paper-card history without clutter */}
                <div className={styles.cardSection}>
                  <h3 className={styles.cardSectionTitle}>Historial de Turnos</h3>
                    
                    {selectedClient.turnos.length === 0 ? (
                      <div className={styles.emptyState}>Sin historial registrado</div>
                    ) : (
                      <div className={styles.paperList}>
                        {(() => {
                          const completedSessions = {};
                          let completedCount = 0;
                          
                          // Sort turnos chronologically to assign session numbers
                          const chronologicalTurnos = [...selectedClient.turnos].sort((a, b) => {
                            const dateA = new Date(a.fecha);
                            const dateB = new Date(b.fecha);
                            if (dateA.getTime() !== dateB.getTime()) {
                              return dateA.getTime() - dateB.getTime();
                            }
                            return a.horaInicio.localeCompare(b.horaInicio);
                          });
                          
                          chronologicalTurnos.forEach(t => {
                            if (t.estado === 'REALIZADO') {
                              completedCount++;
                              completedSessions[t.id] = completedCount;
                            }
                          });

                          // Map weeks since previous turno (D-169)
                          const weeksSincePrevMap = {};
                          for (let i = 0; i < chronologicalTurnos.length; i++) {
                            const cur = chronologicalTurnos[i];
                            let prev = null;
                            for (let j = i - 1; j >= 0; j--) {
                              if (chronologicalTurnos[j].estado !== 'CANCELADO') {
                                prev = chronologicalTurnos[j];
                                break;
                              }
                            }
                            if (prev) {
                              const curTime = new Date(cur.fecha).getTime();
                              const prevTime = new Date(prev.fecha).getTime();
                              const diffDays = Math.round((curTime - prevTime) / (1000 * 60 * 60 * 24));
                              const diffWeeks = Math.max(1, Math.round(diffDays / 7));
                              weeksSincePrevMap[cur.id] = { diffWeeks, diffDays };
                            } else {
                              weeksSincePrevMap[cur.id] = null;
                            }
                          }

                          // Expand turnos list with virtual entries for rescheduled original slots in red (D-182)
                          const historyItems = [];
                          selectedClient.turnos.forEach((t) => {
                            const rescheduleRegex = /\[Turno reprogramado de (\d{1,2}\/\d{1,2}(?:\/\d{2,4})?) a las (\d{1,2}:\d{2})\s*hs([^\]]*)\]/gi;
                            let match;
                            while ((match = rescheduleRegex.exec(t.observaciones || '')) !== null) {
                              historyItems.push({
                                isVirtualRescheduled: true,
                                virtualId: `virtual-${t.id}-${match[1]}-${match[2]}`,
                                originalDateStr: match[1],
                                originalTimeStr: match[2],
                                authorText: match[3] ? match[3].replace(/^ - /, '').trim() : '',
                                parentTurno: t
                              });
                            }
                            historyItems.push({
                              isVirtualRescheduled: false,
                              ...t
                            });
                          });

                          // Sort history items in strict reverse-chronological order (D-187)
                          historyItems.sort((a, b) => {
                            const getTime = (item) => {
                              if (item.isVirtualRescheduled) {
                                const parts = (item.originalDateStr || '').split('/');
                                const day = parseInt(parts[0], 10) || 1;
                                const month = (parseInt(parts[1], 10) || 1) - 1;
                                let year = parts[2] ? parseInt(parts[2], 10) : new Date(item.parentTurno.fecha).getFullYear();
                                if (year < 100) year += 2000;
                                let hours = 0;
                                let minutes = 0;
                                if (item.originalTimeStr) {
                                  const timeParts = item.originalTimeStr.split(':');
                                  hours = parseInt(timeParts[0], 10) || 0;
                                  minutes = parseInt(timeParts[1], 10) || 0;
                                }
                                return new Date(year, month, day, hours, minutes, 0).getTime();
                              } else {
                                const d = new Date(item.fecha);
                                const y = d.getUTCFullYear();
                                const m = d.getUTCMonth();
                                const day = d.getUTCDate();
                                let hours = 0;
                                let minutes = 0;
                                if (item.horaInicio) {
                                  const timeParts = item.horaInicio.split(':');
                                  hours = parseInt(timeParts[0], 10) || 0;
                                  minutes = parseInt(timeParts[1], 10) || 0;
                                }
                                return new Date(y, m, day, hours, minutes, 0).getTime();
                              }
                            };

                            const timeA = getTime(a);
                            const timeB = getTime(b);
                            if (timeB !== timeA) return timeB - timeA;
                            if (a.isVirtualRescheduled && !b.isVirtualRescheduled) return 1;
                            if (!a.isVirtualRescheduled && b.isVirtualRescheduled) return -1;
                            return 0;
                          });

                          return historyItems.map((item, idx) => {
                            if (item.isVirtualRescheduled) {
                              const t = item.parentTurno;
                              let zonas = '';
                              try {
                                zonas = JSON.parse(t.zonas).map(z => z.nombre).join(', ');
                              } catch (e) {
                                zonas = t.zonas;
                              }
                              return (
                                <div
                                  key={item.virtualId}
                                  className={styles.paperItem}
                                  onClick={() => handleGoToTurnoInAgenda(t)}
                                  style={{
                                    cursor: 'pointer',
                                    border: '1.5px dashed #f87171',
                                    backgroundColor: '#fef2f2',
                                    borderRadius: '8px',
                                    padding: '0.85rem 1rem',
                                    marginBottom: '0.85rem',
                                    transition: 'all 0.2s ease'
                                  }}
                                  title="Haz clic para ver este turno en la Agenda"
                                >
                                  <div className={styles.paperItemHeader} style={{ flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.35rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                      <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#dc2626', textDecoration: 'line-through' }}>
                                        📅 {item.originalDateStr} - {item.originalTimeStr} hs
                                      </span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                      <span
                                        style={{
                                          fontSize: '0.72rem',
                                          fontWeight: 800,
                                          padding: '0.2rem 0.6rem',
                                          borderRadius: '9999px',
                                          backgroundColor: '#fee2e2',
                                          color: '#b91c1c',
                                          border: '1px solid #fecaca',
                                          letterSpacing: '0.03em'
                                        }}
                                      >
                                        🔄 REPROGRAMADO
                                      </span>
                                    </div>
                                  </div>
                                  <div style={{ fontSize: '0.8rem', color: '#991b1b', fontWeight: 600, marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                                    <span>⚠️ Horario original reprogramado al</span>
                                    <strong>{formatLocalDate(t.fecha)} a las {t.horaInicio} hs</strong>
                                    {item.authorText && <span style={{ color: '#7f1d1d' }}>({item.authorText})</span>}
                                  </div>
                                  <div className={styles.paperZonas} style={{ color: '#4b5563', fontSize: '0.82rem' }}>
                                    Zonas: {zonas}
                                  </div>
                                </div>
                              );
                            }

                            const t = item;
                            const isCanceled = t.estado === 'CANCELADO';
                            let zonas = '';
                            try {
                              zonas = JSON.parse(t.zonas).map(z => z.nombre).join(', ');
                            } catch (e) {
                              zonas = t.zonas;
                            }

                            const sessionNum = completedSessions[t.id];
                            const prefix = sessionNum ? `${sessionNum}) ` : '';

                            return (
                              <div
                                key={t.id}
                                className={`${styles.paperItem} ${isCanceled ? styles.paperItemCanceled : ''}`}
                                onClick={() => handleGoToTurnoInAgenda(t)}
                                style={{ cursor: 'pointer', transition: 'border-color 0.2s, background-color 0.2s' }}
                                title="Haz clic para ver y editar este turno en la Agenda"
                              >
                                <div className={styles.paperItemHeader} style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                    <span className={styles.paperDate}>
                                      {prefix}{formatLocalDate(t.fecha)} - {t.horaInicio} hs
                                    </span>
                                    {weeksSincePrevMap[t.id] ? (
                                      <span style={{
                                        fontSize: '0.72rem',
                                        fontWeight: 700,
                                        color: '#475569',
                                        backgroundColor: '#f1f5f9',
                                        border: '1px solid #cbd5e1',
                                        padding: '0.12rem 0.45rem',
                                        borderRadius: '6px',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.2rem'
                                      }}>
                                        ⏱️ {weeksSincePrevMap[t.id].diffWeeks} {weeksSincePrevMap[t.id].diffWeeks === 1 ? 'semana' : 'semanas'} desde el anterior turno
                                      </span>
                                    ) : (
                                      <span style={{
                                        fontSize: '0.72rem',
                                        fontWeight: 700,
                                        color: '#15803d',
                                        backgroundColor: '#f0fdf4',
                                        border: '1px solid #bbf7d0',
                                        padding: '0.12rem 0.45rem',
                                        borderRadius: '6px',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.2rem'
                                      }}>
                                        🌱 1er Turno
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                    <span
                                      className={`${agendaStyles.statusPill} ${getStatusLabelClass(t.estado)}`}
                                      style={{
                                        fontSize: '0.68rem',
                                        padding: '0.15rem 0.55rem',
                                        whiteSpace: 'nowrap',
                                        flexShrink: 0
                                      }}
                                    >
                                      {t.estado}
                                    </span>
                                    <span
                                      style={{
                                        fontSize: '0.68rem',
                                        padding: '0.15rem 0.55rem',
                                        whiteSpace: 'nowrap',
                                        flexShrink: 0,
                                        borderRadius: '9999px',
                                        backgroundColor: 'rgba(59, 130, 246, 0.12)',
                                        color: '#2563eb',
                                        border: '1px solid rgba(59, 130, 246, 0.3)',
                                        fontWeight: 600,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.2rem'
                                      }}
                                      title="Operador asignado al turno"
                                    >
                                      👤 {t.operador?.nombre || 'Gonzalo'}
                                    </span>
                                  </div>
                                </div>
                                <div style={{ marginBottom: '0.4rem', marginTop: '-0.15rem' }}>
                                  <span style={{ fontSize: '0.74rem', color: 'var(--color-gold)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                    ↗ Ver en Agenda
                                  </span>
                                </div>
                                <div className={styles.paperZonas}>Zonas: {zonas}</div>
                                {currentUserRole !== 'OPERADOR' && (
                                  <div className={styles.paperMeta}>
                                    <span><strong>Costo:</strong> ${t.valorTotal.toLocaleString('es-AR')}</span>
                                    <span><strong>Seña:</strong> ${t.valorSeña.toLocaleString('es-AR')}</span>
                                    <span><strong>Saldo:</strong> ${t.saldoPendiente.toLocaleString('es-AR')}</span>
                                  </div>
                                )}
                                {Boolean(t.notasGonzalo && t.notasGonzalo.trim()) && (
                                  <div style={{
                                    marginTop: '0.6rem',
                                    backgroundColor: 'rgba(212, 165, 77, 0.08)',
                                    border: '1px solid rgba(212, 165, 77, 0.25)',
                                    borderRadius: '4px',
                                    padding: '0.45rem 0.65rem'
                                  }}>
                                    <div style={{ color: 'var(--color-gold)', fontWeight: 700, fontSize: '0.75rem', marginBottom: '0.15rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                      🛡️ Observaciones del Operador:
                                    </div>
                                    <div style={{ fontSize: '0.82rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', lineHeight: 1.35 }}>
                                      {t.notasGonzalo}
                                    </div>
                                  </div>
                                )}
                                {t.observaciones && (
                                  <div style={{
                                    marginTop: (t.notasGonzalo && t.notasGonzalo.trim()) ? '0.4rem' : '0.6rem',
                                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                    borderRadius: '4px',
                                    padding: '0.45rem 0.65rem'
                                  }}>
                                    <div style={{ color: '#60a5fa', fontWeight: 700, fontSize: '0.75rem', marginBottom: '0.15rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                      📝 Comentarios del Turno:
                                    </div>
                                    <div style={{ fontSize: '0.82rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', lineHeight: 1.35 }}>
                                      {t.observaciones}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          });
                        })()}
                      </div>
                    )}
                  </div>
              </div>
            )}

            {/* TAB CONTENT: Logs */}
            {activeTab === 'logs' && (
              <div className={styles.cardSection}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <h3 className={styles.cardSectionTitle} style={{ margin: 0 }}>Mensajes Enviados</h3>
                  {getRelevantTurnForNotice() && (
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenResendWpp(getRelevantTurnForNotice())}
                        className="btn"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          backgroundColor: '#16a34a',
                          borderColor: '#16a34a',
                          color: '#fff',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          padding: '0.35rem 0.65rem',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        📲 Reenviar WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenResendEmail(getRelevantTurnForNotice())}
                        className="btn"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          backgroundColor: '#4f46e5',
                          borderColor: '#4f46e5',
                          color: '#fff',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          padding: '0.35rem 0.65rem',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        📧 Reenviar Email
                      </button>
                    </div>
                  )}
                </div>

                {/* Filter Pills: Todos | Email | WhatsApp */}
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', margin: '0.75rem 0 1rem 0' }}>
                  <button
                    type="button"
                    onClick={() => setNotifFilterCanal('ALL')}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '20px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: notifFilterCanal === 'ALL' ? '1px solid #7a1f1e' : '1px solid #cbd5e1',
                      backgroundColor: notifFilterCanal === 'ALL' ? '#7a1f1e' : '#ffffff',
                      color: notifFilterCanal === 'ALL' ? '#ffffff' : '#475569'
                    }}
                  >
                    Todos ({selectedClient.notificaciones.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilterCanal('EMAIL')}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '20px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: notifFilterCanal === 'EMAIL' ? '1px solid #2563eb' : '1px solid #cbd5e1',
                      backgroundColor: notifFilterCanal === 'EMAIL' ? '#2563eb' : '#ffffff',
                      color: notifFilterCanal === 'EMAIL' ? '#ffffff' : '#475569'
                    }}
                  >
                    Email ({selectedClient.notificaciones.filter(n => n.canal === 'EMAIL').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilterCanal('WHATSAPP')}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '20px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: notifFilterCanal === 'WHATSAPP' ? '1px solid #16a34a' : '1px solid #cbd5e1',
                      backgroundColor: notifFilterCanal === 'WHATSAPP' ? '#16a34a' : '#ffffff',
                      color: notifFilterCanal === 'WHATSAPP' ? '#ffffff' : '#475569'
                    }}
                  >
                    WhatsApp ({selectedClient.notificaciones.filter(n => n.canal === 'WHATSAPP').length})
                  </button>
                </div>

                {selectedClient.notificaciones.length === 0 ? (
                  <div className={styles.emptyState}>No hay notificaciones enviadas a este cliente.</div>
                ) : (
                  <div style={{ maxHeight: '420px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                    {selectedClient.notificaciones
                      .filter(n => {
                        if (notifFilterCanal === 'ALL') return true;
                        return n.canal === notifFilterCanal;
                      })
                      .map(n => {
                        const isEmail = n.canal === 'EMAIL' || (n.mensaje && (n.mensaje.toLowerCase().includes('email') || n.mensaje.toLowerCase().includes('correo')));
                        const isEnviado = n.estado === 'ENVIADO';
                        const isExpanded = expandedNotifIds.has(n.id);
                        const { title, body } = parseNotificationContent(n);

                        const dateObj = new Date(n.fechaEnvio);
                        const formattedDate = !isNaN(dateObj.getTime())
                          ? `${dateObj.getDate().toString().padStart(2, '0')}/${(dateObj.getMonth() + 1).toString().padStart(2, '0')}/${dateObj.getFullYear()} - ${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}`
                          : '—';

                        return (
                          <div
                            key={n.id}
                            style={{
                              backgroundColor: '#ffffff',
                              border: '1px solid #e2e8f0',
                              borderLeft: isEmail ? '4px solid #2563eb' : '4px solid #16a34a',
                              borderRadius: '10px',
                              padding: '0.85rem 1rem',
                              marginBottom: '0.75rem',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {/* Header: Dot + Channel Badge | Status Badge */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                <span
                                  style={{
                                    width: '8px',
                                    height: '8px',
                                    borderRadius: '50%',
                                    backgroundColor: isEmail ? '#2563eb' : '#16a34a',
                                    display: 'inline-block'
                                  }}
                                />
                                <span
                                  style={{
                                    padding: '0.15rem 0.5rem',
                                    borderRadius: '4px',
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    letterSpacing: '0.04em',
                                    textTransform: 'uppercase',
                                    backgroundColor: isEmail ? '#eff6ff' : '#f0fdf4',
                                    color: isEmail ? '#1d4ed8' : '#15803d',
                                    border: isEmail ? '1px solid #bfdbfe' : '1px solid #bbf7d0'
                                  }}
                                >
                                  {isEmail ? 'EMAIL' : 'WHATSAPP'}
                                </span>
                              </div>

                              <span
                                style={{
                                  padding: '0.15rem 0.55rem',
                                  borderRadius: '4px',
                                  fontSize: '0.72rem',
                                  fontWeight: 800,
                                  textTransform: 'uppercase',
                                  backgroundColor: isEnviado ? '#dcfce7' : '#fee2e2',
                                  color: isEnviado ? '#166534' : '#991b1b',
                                  border: isEnviado ? '1px solid #bbf7d0' : '1px solid #fecaca'
                                }}
                              >
                                {n.estado}
                              </span>
                            </div>

                            {/* Date & Time */}
                            <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600, marginBottom: '0.3rem' }}>
                              {formattedDate}
                            </div>

                            {/* Title */}
                            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.3rem' }}>
                              {title}
                            </div>

                            {/* Body snippet or full */}
                            <div style={{
                              fontSize: '0.84rem',
                              color: '#334155',
                              lineHeight: '1.45',
                              whiteSpace: isExpanded ? 'pre-wrap' : 'normal',
                              overflow: 'hidden',
                              textOverflow: isExpanded ? 'clip' : 'ellipsis',
                              display: isExpanded ? 'block' : '-webkit-box',
                              WebkitLineClamp: isExpanded ? 'unset' : '2',
                              WebkitBoxOrient: isExpanded ? 'unset' : 'vertical'
                            }}>
                              {body}
                            </div>

                            {/* Action: Ver mensaje completo */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.35rem' }}>
                              <button
                                type="button"
                                onClick={() => setViewNoticeModal(n)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  padding: '0.2rem 0',
                                  color: '#7a1f1e',
                                  fontSize: '0.8rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem'
                                }}
                              >
                                👁️ Ver mensaje completo &gt;
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: Settings & Notes */}
            {activeTab === 'settings' && (
              <form onSubmit={handleSaveNotes} className={styles.ficheContainer}>
                {/* Acciones Rápidas del Cliente */}
                <div className={styles.cardSection}>
                  <h3 className={styles.cardSectionTitle}>Acciones Rápidas</h3>
                  <div className={styles.quickActionsGrid}>
                    <a
                      href={getWhatsAppLink(selectedClient.whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', backgroundColor: '#25D366', color: '#fff', border: 'none', fontWeight: 600, padding: '0.75rem 1rem' }}
                    >
                      💬 WhatsApp del Cliente
                    </a>

                    {selectedClient.estado === 'ACTIVO' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleEstado('FINALIZADO')}
                        className="btn btn-primary"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', backgroundColor: '#1565c0', color: '#fff', border: 'none', padding: '0.75rem 1rem', fontWeight: 600 }}
                      >
                        🏁 Finalizar Tratamiento
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleEstado('ACTIVO')}
                        className="btn btn-primary"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', backgroundColor: '#2e7d32', color: '#fff', border: 'none', padding: '0.75rem 1rem', fontWeight: 600 }}
                      >
                        🟢 Reactivar Cliente (Activo)
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleToggleBloqueado}
                      className="btn btn-primary"
                      style={{
                        backgroundColor: (selectedClient.bloqueado || selectedClient.estado === 'BLOQUEADO') ? '#16a34a' : '#b91c1c',
                        color: '#fff',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        fontWeight: 600,
                        padding: '0.75rem 1rem'
                      }}
                    >
                      {(selectedClient.bloqueado || selectedClient.estado === 'BLOQUEADO') ? '🟢 Desbloquear Cliente' : '🚫 Bloquear Cliente (IA y Autogestión)'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteClient(selectedClient.id)}
                      className="btn btn-primary"
                      style={{ backgroundColor: '#d32f2f', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: 600, padding: '0.75rem 1rem' }}
                    >
                      <TrashIcon /> Eliminar Cliente
                    </button>
                  </div>
                </div>

                <div className={styles.cardSection}>
                  <h3 className={styles.cardSectionTitle}>Datos del Cliente</h3>
                  
                  <div className={styles.detailGrid} style={{ gridTemplateColumns: '1fr', marginBottom: '1.5rem' }}>
                    <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                      <div className={styles.inputGroup}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                          <label className={styles.inputLabel} style={{ marginBottom: 0 }}>Nombre *</label>
                          <button
                            type="button"
                            onClick={() => handlePasteField('nombre', 'edit')}
                            style={{
                              background: 'rgba(255, 255, 255, 0.08)',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              borderRadius: '4px',
                              color: 'var(--color-gold)',
                              fontSize: '0.72rem',
                              padding: '0.15rem 0.45rem',
                              cursor: 'pointer',
                              fontWeight: 600
                            }}
                          >
                            📋 Pegar
                          </button>
                        </div>
                        <input
                          type="text"
                          value={editNotes.nombre || ''}
                          onChange={(e) => setEditNotes({ ...editNotes, nombre: e.target.value })}
                          required
                        />
                      </div>

                      <div className={styles.inputGroup}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                          <label className={styles.inputLabel} style={{ marginBottom: 0 }}>Apellido *</label>
                          <button
                            type="button"
                            onClick={() => handlePasteField('apellido', 'edit')}
                            style={{
                              background: 'rgba(255, 255, 255, 0.08)',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              borderRadius: '4px',
                              color: 'var(--color-gold)',
                              fontSize: '0.72rem',
                              padding: '0.15rem 0.45rem',
                              cursor: 'pointer',
                              fontWeight: 600
                            }}
                          >
                            📋 Pegar
                          </button>
                        </div>
                        <input
                          type="text"
                          value={editNotes.apellido || ''}
                          onChange={(e) => setEditNotes({ ...editNotes, apellido: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                      <div className={styles.inputGroup}>
                        <label className={styles.inputLabel}>
                          Fecha de Nacimiento (Opcional)
                          {editNotes.fechaNacimiento && calculateAge(editNotes.fechaNacimiento) !== null && (
                            <span style={{ color: 'var(--color-gold)', marginLeft: '0.5rem', fontWeight: 600 }}>
                              ({calculateAge(editNotes.fechaNacimiento)} años)
                            </span>
                          )}
                        </label>
                        <input
                          type="date"
                          value={editNotes.fechaNacimiento || ''}
                          disabled={currentUserRole === 'OPERADOR'}
                          onChange={(e) => setEditNotes({ ...editNotes, fechaNacimiento: e.target.value })}
                          style={currentUserRole === 'OPERADOR' ? { opacity: 0.75, cursor: 'not-allowed', backgroundColor: 'rgba(255, 255, 255, 0.05)' } : {}}
                          title={currentUserRole === 'OPERADOR' ? 'Solo administradores pueden modificar la fecha de nacimiento' : ''}
                        />
                      </div>

                      <div className={styles.inputGroup}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                          <label className={styles.inputLabel} style={{ marginBottom: 0 }}>DNI (Solo números)</label>
                          <button
                            type="button"
                            onClick={() => handlePasteField('dni', 'edit')}
                            style={{
                              background: 'rgba(255, 255, 255, 0.08)',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              borderRadius: '4px',
                              color: 'var(--color-gold)',
                              fontSize: '0.72rem',
                              padding: '0.15rem 0.45rem',
                              cursor: 'pointer',
                              fontWeight: 600
                            }}
                          >
                            📋 Pegar
                          </button>
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editNotes.dni || ''}
                          onChange={(e) => setEditNotes({ ...editNotes, dni: e.target.value.replace(/\D/g, '') })}
                          placeholder="Ej. 12345678"
                        />
                      </div>
                    </div>

                    <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                        <label className={styles.inputLabel} style={{ marginBottom: 0 }}>WhatsApp *</label>
                        <button
                          type="button"
                          onClick={() => handlePasteField('whatsapp', 'edit')}
                          style={{
                            background: 'rgba(255, 255, 255, 0.08)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: '4px',
                            color: 'var(--color-gold)',
                            fontSize: '0.72rem',
                            padding: '0.15rem 0.45rem',
                            cursor: 'pointer',
                            fontWeight: 600
                          }}
                        >
                          📋 Pegar
                        </button>
                      </div>
                      <PhoneInput
                        countryCode={editNotes.whatsappCountry || '54'}
                        onCountryChange={(code) => setEditNotes({ ...editNotes, whatsappCountry: code })}
                        customCode={editNotes.whatsappCustomCode || ''}
                        onCustomCodeChange={(code) => setEditNotes({ ...editNotes, whatsappCustomCode: code })}
                        phoneNumber={editNotes.whatsapp || ''}
                        onPhoneChange={(num) => setEditNotes({ ...editNotes, whatsapp: num })}
                        required
                      />
                    </div>

                    <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                        <label className={styles.inputLabel} style={{ marginBottom: 0 }}>Email *</label>
                        <button
                          type="button"
                          onClick={() => handlePasteField('email', 'edit')}
                          style={{
                            background: 'rgba(255, 255, 255, 0.08)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: '4px',
                            color: 'var(--color-gold)',
                            fontSize: '0.72rem',
                            padding: '0.15rem 0.45rem',
                            cursor: 'pointer',
                            fontWeight: 600
                          }}
                        >
                          📋 Pegar
                        </button>
                      </div>
                      <input
                        type="email"
                        value={editNotes.email}
                        onChange={(e) => setEditNotes({ ...editNotes, email: e.target.value })}
                        required
                      />
                    </div>

                    {/* Master Switch Notificaciones */}
                    <div className={styles.checkboxRow} style={{ marginTop: '0.5rem' }}>
                      <input
                        type="checkbox"
                        id="enviarNotificaciones"
                        checked={editNotes.enviarNotificaciones}
                        onChange={(e) => setEditNotes({ ...editNotes, enviarNotificaciones: e.target.checked })}
                        style={{ width: '1.2rem', height: '1.2rem', cursor: 'pointer', accentColor: '#16a34a' }}
                      />
                      <label htmlFor="enviarNotificaciones" className={styles.inputLabel} style={{ marginBottom: 0, cursor: 'pointer', fontWeight: '700', color: 'var(--text-primary)' }}>
                        Enviar notificaciones automáticas (Interruptor Maestro)
                      </label>
                    </div>

                    {/* Matriz Granular de Notificaciones */}
                    <div style={{
                      gridColumn: '1 / -1',
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '1rem',
                      marginTop: '0.35rem',
                      opacity: editNotes.enviarNotificaciones ? 1 : 0.5,
                      transition: 'opacity 0.2s ease'
                    }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-gold)', marginBottom: '0.75rem' }}>
                        Matriz Granular de Notificaciones por Canal y Evento:
                      </div>

                      {/* Canales */}
                      <div style={{ marginBottom: '0.75rem' }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                          Canales Habilitados:
                        </div>
                        <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                            <input
                              type="checkbox"
                              checked={editNotes.notifWhatsapp !== false}
                              disabled={!editNotes.enviarNotificaciones}
                              onChange={(e) => setEditNotes({ ...editNotes, notifWhatsapp: e.target.checked })}
                              style={{ accentColor: '#25D366' }}
                            />
                            <span>💬 WhatsApp</span>
                          </label>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                            <input
                              type="checkbox"
                              checked={editNotes.notifEmail !== false}
                              disabled={!editNotes.enviarNotificaciones}
                              onChange={(e) => setEditNotes({ ...editNotes, notifEmail: e.target.checked })}
                              style={{ accentColor: '#4f46e5' }}
                            />
                            <span>📧 Email</span>
                          </label>
                        </div>
                      </div>

                      {/* Tipos de Eventos */}
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                          Tipos de Notificaciones Permitidas:
                        </div>
                        <div className={styles.notifTypesGrid}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={editNotes.notifAltaTurno !== false}
                              disabled={!editNotes.enviarNotificaciones}
                              onChange={(e) => setEditNotes({ ...editNotes, notifAltaTurno: e.target.checked })}
                            />
                            <span>🎉 Alta / Confirmación de Turno</span>
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={editNotes.notifCancelacion !== false}
                              disabled={!editNotes.enviarNotificaciones}
                              onChange={(e) => setEditNotes({ ...editNotes, notifCancelacion: e.target.checked })}
                            />
                            <span>❌ Cancelación de Turno</span>
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={editNotes.notifReprogramacion !== false}
                              disabled={!editNotes.enviarNotificaciones}
                              onChange={(e) => setEditNotes({ ...editNotes, notifReprogramacion: e.target.checked })}
                            />
                            <span>🔄 Reprogramación de Turno</span>
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={editNotes.notifMantenimiento !== false}
                              disabled={!editNotes.enviarNotificaciones}
                              onChange={(e) => setEditNotes({ ...editNotes, notifMantenimiento: e.target.checked })}
                            />
                            <span>⏰ Recordatorio / Mantenimiento</span>
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={editNotes.notifCumpleanos !== false}
                              disabled={!editNotes.enviarNotificaciones}
                              onChange={(e) => setEditNotes({ ...editNotes, notifCumpleanos: e.target.checked })}
                            />
                            <span>🎂 Saludo de Cumpleaños</span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Checkbox Reseña de Google */}
                    <div className={styles.checkboxRow}>
                      <input
                        type="checkbox"
                        id="recibioResena"
                        checked={Boolean(editNotes.recibioResena)}
                        onChange={(e) => setEditNotes({ ...editNotes, recibioResena: e.target.checked })}
                        style={{ width: '1.2rem', height: '1.2rem', cursor: 'pointer', accentColor: '#eab308' }}
                      />
                      <label htmlFor="recibioResena" className={styles.inputLabel} style={{ marginBottom: 0, cursor: 'pointer', fontWeight: '600', color: 'var(--text-primary)' }}>
                        ⭐ El cliente ya recibió / envió reseña de Google
                      </label>
                    </div>

                    {/* Checkbox Permitir reprogramación corta en autogestión */}
                    <div className={styles.checkboxRow} style={{ marginTop: '0.65rem' }}>
                      <input
                        type="checkbox"
                        id="permitirReprogramacionCorta"
                        checked={Boolean(editNotes.permitirReprogramacionCorta)}
                        onChange={(e) => setEditNotes({ ...editNotes, permitirReprogramacionCorta: e.target.checked })}
                        style={{ width: '1.2rem', height: '1.2rem', cursor: 'pointer', accentColor: '#2563eb' }}
                      />
                      <label htmlFor="permitirReprogramacionCorta" className={styles.inputLabel} style={{ marginBottom: 0, cursor: 'pointer', fontWeight: '600', color: 'var(--text-primary)' }}>
                        🔄 Permitir reprogramar por autogestión dentro de las 72hs (Excepción de única vez)
                      </label>
                    </div>

                    {/* Checkbox Excepción de seña aplicada */}
                    <div className={styles.checkboxRow} style={{ marginTop: '0.65rem', flexDirection: 'column', alignItems: 'flex-start', gap: '0.2rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <input
                          type="checkbox"
                          id="excepcionSena"
                          checked={Boolean(editNotes.excepcionSena)}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setEditNotes(prev => ({
                              ...prev,
                              excepcionSena: checked,
                              excepcionSenaFecha: checked ? (prev.excepcionSenaFecha || new Date().toISOString()) : null
                            }));
                          }}
                          style={{ width: '1.2rem', height: '1.2rem', cursor: 'pointer', accentColor: '#16a34a' }}
                        />
                        <label htmlFor="excepcionSena" className={styles.inputLabel} style={{ marginBottom: 0, cursor: 'pointer', fontWeight: '600', color: 'var(--text-primary)' }}>
                          🛡️ Excepción de seña aplicada
                        </label>
                      </div>
                      {Boolean(editNotes.excepcionSena) && (
                        <div style={{ marginLeft: '1.75rem', fontSize: '0.78rem', fontWeight: 600, color: '#15803d' }}>
                          📅 Fecha de excepción: {editNotes.excepcionSenaFecha
                            ? new Date(editNotes.excepcionSenaFecha).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric' })
                            : new Date().toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {currentUserRole === 'ADMIN' && (() => {
                  const activePct = Number(selectedClient?.descuentoIndividualPorcentaje || 0);
                  const activeTotal = Number(selectedClient?.descuentoIndividualSesionesTotal || 0);
                  const activeUsadas = Number(selectedClient?.descuentoIndividualSesionesUsadas || 0);
                  const activeRestantes = Math.max(0, activeTotal - activeUsadas);
                  const hasActiveDisc = activePct > 0 && activeTotal > 0 && activeRestantes > 0;
                  let discHistory = [];
                  try {
                    discHistory = selectedClient?.descuentoIndividualHistorial
                      ? JSON.parse(selectedClient.descuentoIndividualHistorial)
                      : [];
                    if (!Array.isArray(discHistory)) discHistory = [];
                  } catch { discHistory = []; }

                  return (
                    <div className={styles.cardSection} style={{ borderColor: hasActiveDisc ? 'rgba(212, 165, 77, 0.55)' : undefined }}>
                      <h3 className={styles.cardSectionTitle}>🏷️ Descuento Individual por Cliente (Solo Administrador)</h3>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', lineHeight: 1.4 }}>
                        Se aplica en silencio sobre el total de la sesión (luego de la promo por zonas) y descuenta 1 sesión en cada turno Realizado o Ausente. El cliente no ve este descuento.
                      </p>

                      {hasActiveDisc ? (
                        <div style={{ padding: '0.65rem 0.85rem', borderRadius: '8px', backgroundColor: 'rgba(212, 165, 77, 0.14)', border: '1px solid rgba(212, 165, 77, 0.45)', marginBottom: '0.85rem', fontSize: '0.86rem' }}>
                          <div style={{ fontWeight: 800, color: '#92400e' }}>
                            ✅ Descuento activo: {activePct}% OFF
                          </div>
                          <div style={{ color: 'var(--text-primary)', marginTop: '0.2rem', fontWeight: 600 }}>
                            Cupo: {activeRestantes} {activeRestantes === 1 ? 'sesión restante' : 'sesiones restantes'} de {activeTotal} (usadas: {activeUsadas})
                          </div>
                        </div>
                      ) : (
                        <div style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', backgroundColor: 'rgba(148, 163, 184, 0.12)', marginBottom: '0.85rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          Sin descuento individual activo.
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '0.75rem' }}>
                        <div className={styles.inputGroup} style={{ flex: '1 1 120px', marginBottom: 0 }}>
                          <label className={styles.inputLabel}>Porcentaje (1–100%)</label>
                          <input
                            type="number"
                            min="1"
                            max="100"
                            placeholder="Ej: 20"
                            value={indivDiscountPct}
                            onChange={(e) => setIndivDiscountPct(e.target.value)}
                            className={styles.input}
                          />
                        </div>
                        <div className={styles.inputGroup} style={{ flex: '1 1 120px', marginBottom: 0 }}>
                          <label className={styles.inputLabel}>Cantidad de sesiones</label>
                          <input
                            type="number"
                            min="1"
                            max="999"
                            placeholder="Ej: 3"
                            value={indivDiscountSesiones}
                            onChange={(e) => setIndivDiscountSesiones(e.target.value)}
                            className={styles.input}
                          />
                        </div>
                        <button
                          type="button"
                          disabled={savingIndivDiscount || !indivDiscountPct || !indivDiscountSesiones}
                          onClick={() => handleSaveIndividualDiscount(false)}
                          className="btn btn-primary"
                          style={{ padding: '0.55rem 0.9rem', fontSize: '0.84rem' }}
                        >
                          {savingIndivDiscount ? 'Guardando...' : (hasActiveDisc ? 'Actualizar Descuento' : 'Aplicar Descuento')}
                        </button>
                        {hasActiveDisc && (
                          <button
                            type="button"
                            disabled={savingIndivDiscount}
                            onClick={() => handleSaveIndividualDiscount(true)}
                            className="btn"
                            style={{ padding: '0.55rem 0.85rem', fontSize: '0.84rem', backgroundColor: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5' }}
                          >
                            Anular Descuento
                          </button>
                        )}
                      </div>

                      {discHistory.length > 0 && (
                        <div style={{ marginTop: '0.65rem', borderTop: '1px dashed var(--border-color)', paddingTop: '0.6rem' }}>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                            Historial de descuentos individuales:
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: '140px', overflowY: 'auto' }}>
                            {discHistory.map((h, idx) => (
                              <div key={h.id || idx} style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <span>
                                  <strong>{h.accion}</strong>: {h.porcentaje}% ({h.sesionesTotal} ses.) — por <strong>{h.usuarioNombre || 'Admin'}</strong>
                                </span>
                                <span>
                                  {h.fechaIso ? new Date(h.fechaIso).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className={styles.cardSection}>
                  <h3 className={styles.cardSectionTitle}>Anotaciones de Ficha Digital</h3>
                  
                  <div className={styles.detailGrid} style={{ gridTemplateColumns: '1fr' }}>
                    <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                      <div className={styles.inputGroup}>
                        <label className={styles.inputLabel}>Canal de Adquisición *</label>
                        <select
                          value={editNotes.canalAdquisicion || 'ORGANICO'}
                          onChange={(e) => setEditNotes({ ...editNotes, canalAdquisicion: e.target.value })}
                          className={styles.filterSelect}
                          style={{ width: '100%' }}
                        >
                          {canales.map(c => (
                            <option key={c} value={c}>{formatCanalAdquisicion(c)}</option>
                          ))}
                          {Boolean(editNotes.canalAdquisicion && !canales.includes(editNotes.canalAdquisicion)) && (
                            <option value={editNotes.canalAdquisicion}>{formatCanalAdquisicion(editNotes.canalAdquisicion)}</option>
                          )}
                        </select>
                      </div>
                      <div className={styles.inputGroup}>
                        <label className={styles.inputLabel}>Frecuencia (Semanas) *</label>
                        <input
                          type="number"
                          value={editNotes.frecuencia}
                          onChange={(e) => setEditNotes({ ...editNotes, frecuencia: Number(e.target.value) })}
                          required
                          min="1"
                          max="24"
                        />
                      </div>
                    </div>

                    <div className={styles.clinicalSessionsGrid}>
                      <div className={styles.inputGroup}>
                        <label className={styles.inputLabel}>📅 Fecha Primer Turno</label>
                        <input
                          type="date"
                          value={editNotes.fechaPrimerTurno || ''}
                          disabled={currentUserRole === 'OPERADOR'}
                          onChange={(e) => setEditNotes({ ...editNotes, fechaPrimerTurno: e.target.value })}
                          style={currentUserRole === 'OPERADOR' ? { opacity: 0.75, cursor: 'not-allowed', backgroundColor: 'rgba(255, 255, 255, 0.05)' } : {}}
                          title={currentUserRole === 'OPERADOR' ? 'Solo administradores pueden modificar la fecha del primer turno' : ''}
                        />
                      </div>
                      <div className={styles.inputGroup}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                          <label className={styles.inputLabel} style={{ marginBottom: 0 }}>🔢 Sesiones Realizadas (Total)</label>
                          <span style={{ fontSize: '0.72rem', color: 'var(--color-gold)', fontWeight: 600 }}>
                            ({(selectedClient?.turnos || []).filter(t => t.estado === 'REALIZADO').length} sis + {editNotes.sesionesPrevias ?? 0} prev)
                          </span>
                        </div>
                        <input
                          type="number"
                          min="0"
                          max="999"
                          disabled={currentUserRole === 'OPERADOR'}
                          value={((selectedClient?.turnos || []).filter(t => t.estado === 'REALIZADO').length) + (Number(editNotes.sesionesPrevias) || 0)}
                          style={currentUserRole === 'OPERADOR' ? { opacity: 0.75, cursor: 'not-allowed', backgroundColor: 'rgba(255, 255, 255, 0.05)' } : {}}
                          title={currentUserRole === 'OPERADOR' ? 'Solo administradores pueden modificar la cantidad de sesiones' : ''}
                          onChange={(e) => {
                            const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                            const sis = (selectedClient?.turnos || []).filter(t => t.estado === 'REALIZADO').length;
                            const computedPrevias = Math.max(0, val - sis);
                            setEditNotes({ ...editNotes, sesionesPrevias: computedPrevias });
                          }}
                        />
                      </div>
                      <div className={styles.inputGroup}>
                        <label className={styles.inputLabel}>Sesiones Previas (Externas)</label>
                        <input
                          type="number"
                          value={editNotes.sesionesPrevias ?? 0}
                          disabled={currentUserRole === 'OPERADOR'}
                          style={currentUserRole === 'OPERADOR' ? { opacity: 0.75, cursor: 'not-allowed', backgroundColor: 'rgba(255, 255, 255, 0.05)' } : {}}
                          title={currentUserRole === 'OPERADOR' ? 'Solo administradores pueden modificar las sesiones previas' : ''}
                          onChange={(e) => setEditNotes({ ...editNotes, sesionesPrevias: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                          min="0"
                          max="999"
                        />
                      </div>
                    </div>



                    <div className={styles.inputGroup} style={{ borderTop: '1px dashed var(--border-color)', paddingTop: '1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                        <label className={styles.inputLabel} style={{ color: 'var(--color-gold)', marginBottom: 0 }}>
                          🛡️ Observaciones del Operador
                        </label>
                        <button
                          type="button"
                          onClick={() => insertDateStamp('notasGonzalo')}
                          style={{
                            backgroundColor: 'rgba(212, 165, 77, 0.15)',
                            border: '1px solid rgba(212, 165, 77, 0.35)',
                            borderRadius: '4px',
                            color: 'var(--color-gold)',
                            fontSize: '0.72rem',
                            padding: '0.2rem 0.5rem',
                            cursor: 'pointer'
                          }}
                        >
                          📅 Insertar Fecha Hoy
                        </button>
                      </div>
                      <textarea
                        value={editNotes.notasGonzalo}
                        onChange={(e) => setEditNotes({ ...editNotes, notasGonzalo: e.target.value })}
                        placeholder="Comentarios importantes de seguridad clínica o indicaciones específicas del operador..."
                        rows="3"
                        style={{ borderColor: 'rgba(var(--color-gold-rgb), 0.3)' }}
                      />
                    </div>
                  </div>
                </div>

                <div className={agendaStyles.modalFooter}>
                  <button type="button" onClick={handleCloseProfile} className="btn btn-secondary">Cancelar</button>
                  <button type="submit" className="btn btn-primary" disabled={isSavingNotes}>
                    {isSavingNotes ? 'Guardando...' : 'Guardar Ficha'}
                  </button>
                </div>
              </form>
            )}
            </div>
          </div>
        </div>
      )}
      {showProfileUnsavedModal && (
        <div
          className={agendaStyles.modalOverlay}
          style={{ zIndex: 10050 }}
          onClick={() => setShowProfileUnsavedModal(false)}
        >
          <div
            className={`glass-card premium-border ${agendaStyles.modalContent}`}
            style={{ maxWidth: '420px', width: '92%', padding: '1.25rem', boxSizing: 'border-box' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', color: '#d97706', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              ⚠️ Tenés cambios sin guardar
            </h3>
            <p style={{ margin: '0 0 1rem 0', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Modificaste datos de la ficha del cliente pero todavía no presionaste <strong>Guardar Ficha</strong>. ¿Qué querés hacer?
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <button
                type="button"
                disabled={isSavingNotes}
                onClick={async () => {
                  const ok = await handleSaveNotes();
                  if (ok) executeCloseProfile();
                }}
                className="btn"
                style={{ width: '100%', padding: '0.7rem 1rem', borderRadius: '8px', backgroundColor: '#16a34a', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer', touchAction: 'manipulation' }}
              >
                {isSavingNotes ? '⏳ Guardando...' : '💾 Guardar y Salir'}
              </button>
              <button
                type="button"
                disabled={isSavingNotes}
                onClick={executeCloseProfile}
                className="btn"
                style={{ width: '100%', padding: '0.68rem 1rem', borderRadius: '8px', backgroundColor: '#dc2626', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer', touchAction: 'manipulation' }}
              >
                🗑️ Salir sin Guardar
              </button>
              <button
                type="button"
                disabled={isSavingNotes}
                onClick={() => setShowProfileUnsavedModal(false)}
                className="btn"
                style={{ width: '100%', padding: '0.65rem 1rem', borderRadius: '8px', backgroundColor: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color)', fontWeight: 600, cursor: 'pointer', touchAction: 'manipulation' }}
              >
                Volver a la Ficha
              </button>
            </div>
          </div>
        </div>
      )}
      {/* CREATE CLIENT MODAL */}
      {isCreateOpen && (
        <div className={agendaStyles.modalOverlay}>
          <div className={`glass-card premium-border ${agendaStyles.modalContent}`} style={{ maxWidth: '550px' }}>
            <div className={agendaStyles.modalHeader}>
              <h3 style={{ fontSize: '1.2rem', color: 'var(--color-gold)' }}>Crear Nuevo Cliente</h3>
              <button onClick={() => setIsCreateOpen(false)} className={agendaStyles.closeBtn}>&times;</button>
            </div>

            {/* Quick smart paste helper */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.6rem',
              backgroundColor: 'rgba(212, 165, 77, 0.08)',
              border: '1px dashed var(--color-gold)',
              borderRadius: '8px',
              padding: '0.65rem 0.85rem',
              marginBottom: '1.25rem',
              flexWrap: 'wrap'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                <span style={{ fontSize: '1.15rem' }}>📋</span>
                <span style={{ fontWeight: 600 }}>¿Tenés los datos copiados?</span>
              </div>
              <button
                type="button"
                onClick={handleSmartPasteClientData}
                style={{
                  fontSize: '0.8rem',
                  padding: '0.4rem 0.75rem',
                  borderRadius: '6px',
                  border: '1px solid var(--color-gold)',
                  color: 'var(--color-gold)',
                  backgroundColor: 'rgba(0,0,0,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  cursor: 'pointer',
                  fontWeight: 700
                }}
              >
                📋 Pegar y Autocompletar
              </button>
            </div>

            <form onSubmit={handleCreateClient}>
              <div className={agendaStyles.detailGrid} style={{ gridTemplateColumns: '1fr' }}>
                <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                  <div className={styles.inputGroup} style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                      <label className={styles.inputLabel} style={{ marginBottom: 0 }}>Nombre *</label>
                      <button
                        type="button"
                        onClick={() => handlePasteField('nombre')}
                        style={{
                          background: 'rgba(255, 255, 255, 0.08)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: '4px',
                          color: 'var(--color-gold)',
                          fontSize: '0.72rem',
                          padding: '0.15rem 0.45rem',
                          cursor: 'pointer',
                          fontWeight: 600
                        }}
                      >
                        📋 Pegar
                      </button>
                    </div>
                    <input
                      type="text"
                      value={newClient.nombre || ''}
                      onChange={(e) => setNewClient({ ...newClient, nombre: e.target.value })}
                      required
                      placeholder="Ej. Juan"
                    />
                  </div>
                  <div className={styles.inputGroup} style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                      <label className={styles.inputLabel} style={{ marginBottom: 0 }}>Apellido *</label>
                      <button
                        type="button"
                        onClick={() => handlePasteField('apellido')}
                        style={{
                          background: 'rgba(255, 255, 255, 0.08)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: '4px',
                          color: 'var(--color-gold)',
                          fontSize: '0.72rem',
                          padding: '0.15rem 0.45rem',
                          cursor: 'pointer',
                          fontWeight: 600
                        }}
                      >
                        📋 Pegar
                      </button>
                    </div>
                    <input
                      type="text"
                      value={newClient.apellido || ''}
                      onChange={(e) => setNewClient({ ...newClient, apellido: e.target.value })}
                      required
                      placeholder="Ej. Pérez"
                    />
                  </div>
                </div>

                <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                  <div className={styles.inputGroup} style={{ flex: 1 }}>
                    <label className={styles.inputLabel}>
                      Fecha de Nacimiento (Opcional)
                      {newClient.fechaNacimiento && calculateAge(newClient.fechaNacimiento) !== null && (
                        <span style={{ color: 'var(--color-gold)', marginLeft: '0.5rem', fontWeight: 600 }}>
                          ({calculateAge(newClient.fechaNacimiento)} años)
                        </span>
                      )}
                    </label>
                    <input
                      type="date"
                      value={newClient.fechaNacimiento || ''}
                      onChange={(e) => setNewClient({ ...newClient, fechaNacimiento: e.target.value })}
                    />
                  </div>

                  <div className={styles.inputGroup} style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                      <label className={styles.inputLabel} style={{ marginBottom: 0 }}>DNI (Solo números)</label>
                      <button
                        type="button"
                        onClick={() => handlePasteField('dni')}
                        style={{
                          background: 'rgba(255, 255, 255, 0.08)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: '4px',
                          color: 'var(--color-gold)',
                          fontSize: '0.72rem',
                          padding: '0.15rem 0.45rem',
                          cursor: 'pointer',
                          fontWeight: 600
                        }}
                      >
                        📋 Pegar
                      </button>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={newClient.dni || ''}
                      onChange={(e) => setNewClient({ ...newClient, dni: e.target.value.replace(/\D/g, '') })}
                      placeholder="Ej. 12345678"
                    />
                  </div>
                </div>

                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <label className={styles.inputLabel} style={{ marginBottom: 0 }}>WhatsApp *</label>
                    <button
                      type="button"
                      onClick={() => handlePasteField('whatsapp')}
                      style={{
                        background: 'rgba(255, 255, 255, 0.08)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        borderRadius: '4px',
                        color: 'var(--color-gold)',
                        fontSize: '0.72rem',
                        padding: '0.15rem 0.45rem',
                        cursor: 'pointer',
                        fontWeight: 600
                      }}
                    >
                      📋 Pegar
                    </button>
                  </div>
                  <PhoneInput
                    countryCode={newClient.whatsappCountry || '54'}
                    onCountryChange={(code) => setNewClient({ ...newClient, whatsappCountry: code })}
                    customCode={newClient.whatsappCustomCode || ''}
                    onCustomCodeChange={(code) => setNewClient({ ...newClient, whatsappCustomCode: code })}
                    phoneNumber={newClient.whatsapp || ''}
                    onPhoneChange={(num) => setNewClient({ ...newClient, whatsapp: num })}
                    required
                  />
                </div>

                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <label className={styles.inputLabel} style={{ marginBottom: 0 }}>Email *</label>
                    <button
                      type="button"
                      onClick={() => handlePasteField('email')}
                      style={{
                        background: 'rgba(255, 255, 255, 0.08)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        borderRadius: '4px',
                        color: 'var(--color-gold)',
                        fontSize: '0.72rem',
                        padding: '0.15rem 0.45rem',
                        cursor: 'pointer',
                        fontWeight: 600
                      }}
                    >
                      📋 Pegar
                    </button>
                  </div>
                  <input
                    type="email"
                    value={newClient.email}
                    onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
                    required
                    placeholder="Ej. cliente@correo.com"
                  />
                </div>

                <div className={styles.inputRow} style={{ gridColumn: '1 / -1' }}>
                  <div className={styles.inputGroup} style={{ flex: 1 }}>
                    <label className={styles.inputLabel}>Canal de Adquisición *</label>
                    <select
                      value={newClient.canalAdquisicion}
                      onChange={(e) => setNewClient({ ...newClient, canalAdquisicion: e.target.value })}
                      required
                      className={styles.filterSelect}
                      style={{ width: '100%' }}
                    >
                      {canales.map(c => (
                        <option key={c} value={c}>{formatCanalAdquisicion(c)}</option>
                      ))}
                      {Boolean(newClient.canalAdquisicion && !canales.includes(newClient.canalAdquisicion)) && (
                        <option value={newClient.canalAdquisicion}>{formatCanalAdquisicion(newClient.canalAdquisicion)}</option>
                      )}
                    </select>
                  </div>

                  <div className={styles.inputGroup} style={{ flex: 1 }}>
                    <label className={styles.inputLabel}>Frecuencia Estimada (Semanas) *</label>
                    <input
                      type="number"
                      value={newClient.frecuencia}
                      onChange={(e) => setNewClient({ ...newClient, frecuencia: Number(e.target.value) })}
                      required
                      min="1"
                      max="24"
                    />
                  </div>
                </div>

                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.inputLabel}>Observaciones Administrativas</label>
                  <textarea
                    value={newClient.observaciones}
                    onChange={(e) => setNewClient({ ...newClient, observaciones: e.target.value })}
                    placeholder="Detalles sobre el cliente..."
                    rows="3"
                  />
                </div>

                <div className={styles.inputGroup} style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="newClient_enviarNotificaciones"
                    checked={newClient.enviarNotificaciones}
                    onChange={(e) => setNewClient({ ...newClient, enviarNotificaciones: e.target.checked })}
                    style={{ width: '1.2rem', height: '1.2rem', cursor: 'pointer' }}
                  />
                  <label htmlFor="newClient_enviarNotificaciones" className={styles.inputLabel} style={{ marginBottom: 0, cursor: 'pointer', fontWeight: '500', color: 'var(--text-primary)' }}>
                    Enviar notificaciones automáticas (WhatsApp y Email)
                  </label>
                </div>
              </div>

              <div className={agendaStyles.modalFooter} style={{ marginTop: '1.5rem' }}>
                <button type="button" onClick={() => setIsCreateOpen(false)} className="btn btn-secondary">Cancelar</button>
                <button type="submit" className="btn btn-primary">Crear Cliente</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESEND EMAIL NOTICE MODAL */}
      {resendEmailModalTurno && (
        <div className={agendaStyles.modalOverlay} style={{ zIndex: 10000 }}>
          <div className={`glass-card premium-border ${agendaStyles.modalContent}`} style={{ maxWidth: '520px', width: '100%', boxSizing: 'border-box' }}>
            <div className={agendaStyles.modalHeader}>
              <h3 style={{ fontSize: '1.2rem', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <span>📧</span> Reenviar Aviso por Email
              </h3>
              <button type="button" onClick={() => setResendEmailModalTurno(null)} className={agendaStyles.closeBtn}>&times;</button>
            </div>

            <form onSubmit={handleSendEmailNotice} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', padding: '0.5rem 0 1rem 0' }}>
              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {selectedClient?.nombreCompleto || resendEmailModalTurno.cliente?.nombreCompleto || 'Cliente'}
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
                      name="clientEmailType"
                      value="RECORDATORIO"
                      checked={resendEmailType === 'RECORDATORIO'}
                      onChange={(e) => setResendEmailType(e.target.value)}
                    />
                    <span><strong>Recordatorio de Turno</strong> (Plantilla de 7 días con zonas, seña y ubicación)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendEmailType === 'CONFIRMACION' ? 'rgba(212, 165, 77, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendEmailType === 'CONFIRMACION' ? 'var(--color-gold)' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="clientEmailType"
                      value="CONFIRMACION"
                      checked={resendEmailType === 'CONFIRMACION'}
                      onChange={(e) => setResendEmailType(e.target.value)}
                    />
                    <span><strong>Confirmación de Turno</strong> (Aviso inicial de reserva / seña confirmada)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendEmailType === 'RECIBO' ? 'rgba(212, 165, 77, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendEmailType === 'RECIBO' ? 'var(--color-gold)' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="clientEmailType"
                      value="RECIBO"
                      checked={resendEmailType === 'RECIBO'}
                      onChange={(e) => setResendEmailType(e.target.value)}
                    />
                    <span><strong>Comprobante / Recibo de Pago</strong> (Detalle de pago y saldo)</span>
                  </label>
                </div>
              </div>

              <div className={agendaStyles.modalFooter} style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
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
        </div>
      )}

      {/* RESEND WHATSAPP NOTICE MODAL */}
      {resendWppModalTurno && (
        <div className={agendaStyles.modalOverlay} style={{ zIndex: 10000 }}>
          <div className={`glass-card premium-border ${agendaStyles.modalContent}`} style={{ maxWidth: '520px', width: '100%', boxSizing: 'border-box' }}>
            <div className={agendaStyles.modalHeader}>
              <h3 style={{ fontSize: '1.2rem', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <span>📲</span> Reenviar Mensaje por WhatsApp
              </h3>
              <button type="button" onClick={() => setResendWppModalTurno(null)} className={agendaStyles.closeBtn}>&times;</button>
            </div>

            <form onSubmit={handleSendWppNotice} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', padding: '0.5rem 0 1rem 0' }}>
              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {selectedClient?.nombreCompleto || resendWppModalTurno.cliente?.nombreCompleto || 'Cliente'}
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
                      name="clientWppType"
                      value="CONFIRMACION"
                      checked={resendWppType === 'CONFIRMACION'}
                      onChange={(e) => setResendWppType(e.target.value)}
                    />
                    <span><strong>🎉 Alta / Confirmación de Turno</strong> (Mensaje oficial de confirmación de reserva / turno agendado)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendWppType === 'RECORDATORIO_48H' ? 'rgba(34, 197, 94, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendWppType === 'RECORDATORIO_48H' ? '#22c55e' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="clientWppType"
                      value="RECORDATORIO_48H"
                      checked={resendWppType === 'RECORDATORIO_48H'}
                      onChange={(e) => setResendWppType(e.target.value)}
                    />
                    <span><strong>⏰ Recordatorio de Turno (48 hs)</strong> (Plantilla oficial con día, horario, zonas, seña y ubicación)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendWppType === 'REPROGRAMADO' ? 'rgba(34, 197, 94, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendWppType === 'REPROGRAMADO' ? '#22c55e' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="clientWppType"
                      value="REPROGRAMADO"
                      checked={resendWppType === 'REPROGRAMADO'}
                      onChange={(e) => setResendWppType(e.target.value)}
                    />
                    <span><strong>🔄 Turno Reprogramado</strong> (Aviso oficial con nueva fecha y horario)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-primary)', cursor: 'pointer', backgroundColor: resendWppType === 'CANCELADO' ? 'rgba(239, 68, 68, 0.12)' : 'transparent', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid', borderColor: resendWppType === 'CANCELADO' ? '#ef4444' : 'var(--border-color)' }}>
                    <input
                      type="radio"
                      name="clientWppType"
                      value="CANCELADO"
                      checked={resendWppType === 'CANCELADO'}
                      onChange={(e) => setResendWppType(e.target.value)}
                    />
                    <span><strong>❌ Turno Cancelado</strong> (Aviso oficial de cancelación con estado de seña)</span>
                  </label>
                </div>
              </div>

              <div className={agendaStyles.modalFooter} style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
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
        </div>
      )}

      {/* FULL NOTIFICATION READER MODAL (D-151 / D-161) */}
      {viewNoticeModal && (() => {
        const noticeView = getFormattedNoticeView(viewNoticeModal, selectedClient);
        const isEmail = noticeView.isEmail;

        return (
          <div className={agendaStyles.modalOverlay} style={{ zIndex: 10001 }}>
            <div className={`glass-card premium-border ${agendaStyles.modalContent}`} style={{ maxWidth: '600px', width: '100%', boxSizing: 'border-box' }}>
              <div className={agendaStyles.modalHeader}>
                <h3 style={{ fontSize: '1.15rem', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                  <span>{isEmail ? '📧' : '📲'}</span>
                  Detalle del Aviso Enviado
                </h3>
                <button type="button" onClick={() => setViewNoticeModal(null)} className={agendaStyles.closeBtn}>&times;</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '0.5rem 0' }}>
                {/* Meta card */}
                <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <span style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      backgroundColor: isEmail ? '#eff6ff' : '#f0fdf4',
                      color: isEmail ? '#1d4ed8' : '#15803d',
                      border: isEmail ? '1px solid #bfdbfe' : '1px solid #bbf7d0'
                    }}>
                      {isEmail ? '📧 EMAIL' : '📲 WHATSAPP'}
                    </span>
                    <span style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      backgroundColor: viewNoticeModal.estado === 'ENVIADO' ? '#dcfce7' : '#fee2e2',
                      color: viewNoticeModal.estado === 'ENVIADO' ? '#166534' : '#991b1b',
                      border: viewNoticeModal.estado === 'ENVIADO' ? '1px solid #bbf7d0' : '1px solid #fecaca'
                    }}>
                      {viewNoticeModal.estado}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    <strong>Fecha y hora de envío:</strong> {new Date(viewNoticeModal.fechaEnvio).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    <strong>Destinatario:</strong> {selectedClient?.nombreCompleto} ({noticeView.recipient})
                  </div>
                </div>

                {/* Content rendering */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <label className={styles.inputLabel} style={{ marginBottom: 0, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {isEmail ? '📧 Vista Previa del Email Recibido por el Cliente:' : '📲 Contenido del Mensaje de WhatsApp:'}
                    </label>
                  </div>

                  {isEmail ? (
                    /* DARK EMAIL TEMPLATE CARD MATCHING PRODUCTION DESIGN */
                    <div style={{
                      backgroundColor: '#18181b',
                      borderRadius: '10px',
                      padding: '0.85rem',
                      border: '1px solid #27272a',
                      maxHeight: '440px',
                      overflowY: 'auto'
                    }}>
                      <div style={{
                        maxWidth: '520px',
                        margin: '0 auto',
                        backgroundColor: '#1e1e1e',
                        border: '1px solid #d4a54d',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.5)'
                      }}>
                        {/* Gold email header */}
                        <div style={{
                          backgroundColor: '#282a2b',
                          borderBottom: '2px solid #d4a54d',
                          padding: '1.1rem 1.25rem',
                          textAlign: 'center'
                        }}>
                          <h1 style={{
                            color: '#d4a54d',
                            margin: 0,
                            fontSize: '1.05rem',
                            fontWeight: 800,
                            letterSpacing: '1px',
                            textTransform: 'uppercase'
                          }}>
                            GONZALO DEPILACIÓN LÁSER
                          </h1>
                        </div>

                        {/* Email Body Content */}
                        <div style={{
                          padding: '1.5rem 1.35rem',
                          color: '#f0ede6',
                          fontSize: '0.9rem',
                          lineHeight: '1.6'
                        }}>
                          <div style={{
                            fontSize: '1.08rem',
                            fontWeight: 'bold',
                            color: '#ffffff',
                            marginBottom: '1rem'
                          }}>
                            {noticeView.saludo}
                          </div>

                          {noticeView.isReconstructed ? (
                            <>
                              {noticeView.intro && (
                                <p style={{ margin: '0 0 1rem 0', color: '#f0ede6' }}>
                                  {noticeView.intro}
                                </p>
                              )}

                              {noticeView.detalleIntro && (
                                <p style={{ margin: '0 0 0.85rem 0', color: '#f0ede6' }}>
                                  {noticeView.detalleIntro}
                                </p>
                              )}

                              {noticeView.bullets && noticeView.bullets.length > 0 && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '1.25rem' }}>
                                  {noticeView.bullets.map((b, idx) => (
                                    <div key={idx} style={{ color: '#f0ede6' }}>
                                      <span>– {b.label}: </span>
                                      <strong style={{ color: b.highlight ? '#d4a54d' : '#ffffff', fontWeight: 800 }}>
                                        {b.value}
                                      </strong>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {noticeView.direccion && (
                                <p style={{ margin: '0 0 1rem 0', color: '#f0ede6' }}>
                                  Dirección: <strong style={{ color: '#ffffff' }}>{noticeView.direccion}</strong>
                                </p>
                              )}

                              {noticeView.instrucciones && (
                                <p style={{ margin: '0 0 1rem 0', color: '#cbd5e1', fontSize: '0.86rem' }}>
                                  {noticeView.instrucciones}
                                </p>
                              )}

                              {noticeView.despedida && (
                                <p style={{ margin: '0', color: '#d4a54d', fontWeight: 700 }}>
                                  {noticeView.despedida}
                                </p>
                              )}
                            </>
                          ) : (
                            <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: '#f0ede6' }}>
                              {noticeView.body}
                            </div>
                          )}
                        </div>

                        {/* Email Footer */}
                        <div style={{
                          backgroundColor: '#121212',
                          padding: '1rem 1.25rem',
                          textAlign: 'center',
                          fontSize: '0.72rem',
                          color: '#777777',
                          borderTop: '1px solid #282a2b',
                          lineHeight: '1.4'
                        }}>
                          © {new Date().getFullYear()} Gonzalo Depilación. Todos los derechos reservados.<br />
                          Paraná 597, Piso 8, Depto 48 (Tribunales, CABA).
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* WHATSAPP CHAT BUBBLE VIEW */
                    <div style={{
                      backgroundColor: '#0b141a',
                      borderRadius: '10px',
                      padding: '1rem',
                      border: '1px solid #202c33',
                      maxHeight: '360px',
                      overflowY: 'auto'
                    }}>
                      <div style={{
                        maxWidth: '85%',
                        marginLeft: 'auto',
                        backgroundColor: '#005c4b',
                        color: '#e9edef',
                        borderRadius: '8px 8px 0 8px',
                        padding: '0.75rem 0.95rem',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.3)',
                        fontSize: '0.88rem',
                        lineHeight: '1.45',
                        wordBreak: 'break-word'
                      }}>
                        <div style={{ whiteSpace: 'pre-wrap' }}>
                          {noticeView.body}
                        </div>
                        <div style={{
                          textAlign: 'right',
                          fontSize: '0.68rem',
                          color: '#8696a0',
                          marginTop: '0.35rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          gap: '0.25rem'
                        }}>
                          <span>{new Date(viewNoticeModal.fechaEnvio).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</span>
                          <span style={{ color: '#53bdeb' }}>✓✓</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setViewNoticeModal(null)}
                    style={{
                      backgroundColor: '#7a1f1e',
                      color: '#fff',
                      border: 'none',
                      padding: '0.6rem 1.4rem',
                      borderRadius: '6px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Toast Notification */}
      {toast.show && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          backgroundColor: toast.type === 'error' ? '#ef5350' : '#2e7d32',
          color: '#ffffff',
          padding: '0.75rem 1.5rem',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
          zIndex: 9999,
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
        </div>
      )}
    </div>
  );
}

export default function ClientesPage() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--color-gold)' }}>Cargando página...</div>}>
      <ClientesPageContent />
    </Suspense>
  );
}
