'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import styles from './alta-turno.module.css';
import { calculateTurnDetails } from '@/lib/calculations.js';
import { formatMilesInput, cleanMilesInput } from '@/lib/formatNumber.js';
import { DEFAULT_ZONAS_OTROS, OTROS_COMENTARIO_SENTINEL, parseZonasOtrosLista, cleanOtrosTextoForSave } from '@/lib/zonasOtros.js';

const DAYS_OF_WEEK = [
  { id: 1, label: 'Lunes', short: 'Lun' },
  { id: 2, label: 'Martes', short: 'Mar' },
  { id: 3, label: 'Miércoles', short: 'Mié' },
  { id: 4, label: 'Jueves', short: 'Jue' },
  { id: 5, label: 'Viernes', short: 'Vie' },
  { id: 6, label: 'Sábado', short: 'Sáb' },
  { id: 0, label: 'Domingo', short: 'Dom' },
];

function AltaTurnoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Mode and contextual parameters
  const modo = searchParams.get('modo') || 'nuevo'; // 'nuevo' | 'reprogramar' | 'siguienteTurno'
  const turnoIdParam = searchParams.get('turnoId');
  const clienteIdParam = searchParams.get('clienteId');
  const clienteNombreParam = searchParams.get('clienteNombre') || '';
  const clienteWhatsappParam = searchParams.get('clienteWhatsapp') || '';
  const clienteEmailParam = searchParams.get('clienteEmail') || '';
  const clienteDniParam = searchParams.get('clienteDni') || '';
  const fechaOriginalParam = searchParams.get('fechaOriginal') || '';
  const horaOriginalParam = searchParams.get('horaOriginal') || '';
  const fechaAnteriorParam = searchParams.get('fechaAnterior') || '';
  const frecuenciaParam = searchParams.get('frecuencia') || '4';
  const descuentoTipoParam = searchParams.get('descuentoTipo') || 'NINGUNO';
  const descuentoValorParam = searchParams.get('descuentoValor') || '';
  const prevTurnoIdParam = searchParams.get('prevTurnoId');
  const señaParam = searchParams.get('seña') ?? searchParams.get('valorSeña');
  const metodoPagoParam = searchParams.get('metodoPago') || '';

  // 0. Optional Client Selection (for 'nuevo' mode)
  const [allClients, setAllClients] = useState([]);
  const [clientSearchQuery, setClientSearchQuery] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [selectedClientMetodoPago, setSelectedClientMetodoPago] = useState('');
  const [isClientDropdownOpen, setIsClientDropdownOpen] = useState(false);
  const [clientAutoInfo, setClientAutoInfo] = useState(null);

  // 1. Zones Catalog & Selection
  const [zones, setZones] = useState([]);
  const [selectedZoneIds, setSelectedZoneIds] = useState([]);
  const [expandedServices, setExpandedServices] = useState({});
  const [isNuevoCliente, setIsNuevoCliente] = useState(false);
  const [hasOtros, setHasOtros] = useState(false);
  const [otrosTexto, setOtrosTexto] = useState('');
  const [otrosList, setOtrosList] = useState([]);
  const [otrosPrecio, setOtrosPrecio] = useState(0);
  const [zonasOtrosList, setZonasOtrosList] = useState(DEFAULT_ZONAS_OTROS);

  const toggleServiceAccordion = (serviceId) => {
    setExpandedServices(prev => ({
      ...prev,
      [serviceId]: !prev[serviceId]
    }));
  };

  // Agrupamiento de zonas por servicio (mismo patrón y exclusividad que Agenda - D-174 / D-200)
  const groupedZonesByService = useMemo(() => {
    const groups = new Map();
    for (const z of zones) {
      const sId = z.servicio?.id || 'depilacion-laser';
      const sName = z.servicio?.nombre || 'Depilación Láser';
      const sOrder = z.servicio?.orden !== undefined ? z.servicio.orden : 0;

      if (!groups.has(sId)) {
        groups.set(sId, {
          id: sId,
          nombre: sName,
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

  // Duration State: automatically calculated, but operator can edit it
  const [customDuration, setCustomDuration] = useState(null);
  const [duracionFormula, setDuracionFormula] = useState('ZONA_MAX_MAS_10MIN');

  // 2. Search Filters (default loaded from alta_turno_work_start / alta_turno_work_end, fallback 15:00 - 22:00)
  const [horaDesde, setHoraDesde] = useState('15:00');
  const [horaHasta, setHoraHasta] = useState('22:00');
  const [selectedDays, setSelectedDays] = useState([1, 2, 3, 4, 5]); // Default: Lun-Vie
  const [stepInterval, setStepInterval] = useState(30); // 30 min (predeterminado) o 10 min

  // 3. Calendar Navigation
  const now = new Date();
  const [currentYear, setCurrentYear] = useState(now.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(now.getMonth() + 1); // 1-12

  // 4. Availability Data
  const [availability, setAvailability] = useState({});
  const [loadingAvailability, setLoadingAvailability] = useState(false);

  // 5. User Selection
  const [selectedDateStr, setSelectedDateStr] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [isSlotsModalOpen, setIsSlotsModalOpen] = useState(false);

  // Compute recommended week for siguienteTurno
  const recommendedWeekRange = useMemo(() => {
    if (modo !== 'siguienteTurno' || !fechaAnteriorParam) return null;
    try {
      const [y, m, d] = fechaAnteriorParam.split('-').map(Number);
      const prevDate = new Date(y, m - 1, d, 12, 0, 0);
      const weeks = parseInt(frecuenciaParam || '4', 10) || 4;
      const targetDate = new Date(prevDate);
      targetDate.setDate(targetDate.getDate() + weeks * 7);

      const targetDay = targetDate.getDay(); // 0 is Sun, 1 is Mon...
      const diffToMonday = targetDate.getDate() - targetDay + (targetDay === 0 ? -6 : 1);
      const monday = new Date(targetDate);
      monday.setDate(diffToMonday);
      monday.setHours(12, 0, 0, 0);

      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      sunday.setHours(12, 0, 0, 0);

      const toStr = (dt) => {
        const yr = dt.getFullYear();
        const mo = String(dt.getMonth() + 1).padStart(2, '0');
        const da = String(dt.getDate()).padStart(2, '0');
        return `${yr}-${mo}-${da}`;
      };

      return {
        startDate: monday,
        endDate: sunday,
        startStr: toStr(monday),
        endStr: toStr(sunday),
        targetMonth: monday.getMonth() + 1,
        targetYear: monday.getFullYear()
      };
    } catch (e) {
      return null;
    }
  }, [modo, fechaAnteriorParam, frecuenciaParam]);

  // Initial preloading from query parameters
  useEffect(() => {
    const zonesParam = searchParams.get('zones');
    if (zonesParam) {
      const ids = zonesParam.split(',').filter(Boolean);
      setSelectedZoneIds(ids);
    }
    const hasOtrosParam = searchParams.get('hasOtros') === 'true';
    if (hasOtrosParam) {
      setHasOtros(true);
      const rawOtros = searchParams.get('otrosTexto') || '';
      setOtrosTexto(rawOtros);
      const list = rawOtros ? rawOtros.split(/,\s*/).map(s => s.trim()).filter(Boolean) : [];
      setOtrosList(list.length > 0 ? list : ['']);
      setOtrosPrecio(parseInt(searchParams.get('otrosPrecio') || '0', 10) || 0);
    }
    const durParam = parseInt(searchParams.get('duracion') || '0', 10);
    if (durParam > 0) {
      setCustomDuration(durParam);
    }

    if (recommendedWeekRange) {
      setCurrentYear(recommendedWeekRange.targetYear);
      setCurrentMonth(recommendedWeekRange.targetMonth);
    } else if (modo === 'reprogramar' && fechaOriginalParam) {
      const parts = fechaOriginalParam.split('-');
      if (parts.length === 3) {
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10);
        if (!isNaN(y) && !isNaN(m)) {
          setCurrentYear(y);
          setCurrentMonth(m);
          setSelectedDateStr(fechaOriginalParam);
        }
      }
    }
  }, [searchParams, recommendedWeekRange, modo, fechaOriginalParam]);

  // Restrict access: Operador can only access Agenda
  useEffect(() => {
    fetch('/api/auth/session')
      .then(res => res.json())
      .then(data => {
        if (data?.user?.rol === 'OPERADOR') {
          router.replace('/admin/agenda');
        }
      })
      .catch(() => {});
  }, [router]);

  // Fetch zones catalog
  useEffect(() => {
    fetch('/api/zonas?admin=true', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setZones(data);
        }
      })
      .catch(err => console.error('Error fetching zones:', err));

    fetch('/api/admin/configuracion')
      .then(res => res.json())
      .then(cfg => {
        if (cfg?.duracion_formula) {
          setDuracionFormula(cfg.duracion_formula);
        }
        if (cfg?.alta_turno_work_start) {
          setHoraDesde(cfg.alta_turno_work_start);
        }
        if (cfg?.alta_turno_work_end) {
          setHoraHasta(cfg.alta_turno_work_end);
        }
        if (cfg?.alta_turno_work_days) {
          const days = cfg.alta_turno_work_days
            .split(',')
            .map(d => parseInt(d.trim(), 10))
            .filter(d => !isNaN(d))
            .map(d => d === 7 ? 0 : d);
          if (days.length > 0) {
            setSelectedDays(days);
          }
        }
        if (cfg?.zonas_otros_lista) {
          setZonasOtrosList(parseZonasOtrosLista(cfg.zonas_otros_lista));
        }
      })
      .catch(err => console.error('Error fetching config:', err));
  }, []);

  // Fetch clients for optional autocomplete in 'nuevo' mode
  useEffect(() => {
    if (modo === 'nuevo') {
      fetch('/api/admin/clientes')
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) setAllClients(data);
        })
        .catch(err => console.error('Error fetching clients for alta-turno:', err));
    }
  }, [modo]);

  // Filter clients by search query (accent/diacritic-resilient)
  const filteredClients = useMemo(() => {
    if (!clientSearchQuery.trim()) return [];
    const q = clientSearchQuery.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    return allClients.filter(c => {
      const normName = (c.nombreCompleto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const normEmail = (c.email || '').toLowerCase();
      return (
        normName.includes(q) ||
        (c.whatsapp && c.whatsapp.includes(q)) ||
        (c.dni && c.dni.includes(q)) ||
        normEmail.includes(q)
      );
    }).slice(0, 8);
  }, [allClients, clientSearchQuery]);

  // Select client & autocomplete habitual zones, duration and notes
  const handleSelectClient = (client) => {
    setSelectedClient(client);
    setClientSearchQuery('');
    setIsClientDropdownOpen(false);

    // Find latest appointment
    const sortedTurnos = (client.turnos || []).slice().sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    const lastTurno = sortedTurnos.find(t => t.estado === 'REALIZADO' || t.estado === 'SEÑADO' || t.estado === 'REPROGRAMADO') || sortedTurnos[0];
    setSelectedClientMetodoPago(lastTurno?.metodoPago || '');

    let zoneCount = 0;
    if (lastTurno && lastTurno.zonas) {
      let parsedZones = [];
      try {
        parsedZones = typeof lastTurno.zonas === 'string' ? JSON.parse(lastTurno.zonas) : (lastTurno.zonas || []);
      } catch {
        parsedZones = [];
      }

      const matchedIds = [];
      let detectedOtros = false;
      let detectedOtrosTexto = '';
      let detectedOtrosPrecio = 0;

      parsedZones.forEach(pz => {
        const pzName = (pz.nombre || pz.name || '').toLowerCase().trim();
        if (pzName.includes('otro')) {
          detectedOtros = true;
          detectedOtrosTexto = (pz.nombre || '').replace(/^Otros:\s*/i, '');
          detectedOtrosPrecio = Number(pz.precio || 0);
          return;
        }
        const match = zones.find(z => 
          (pz.id && z.id === pz.id) || 
          z.nombre.toLowerCase().trim() === pzName
        );
        if (match && !matchedIds.includes(match.id)) {
          matchedIds.push(match.id);
        }
      });

      if (matchedIds.length > 0) {
        setSelectedZoneIds(matchedIds);
        zoneCount = matchedIds.length;
      }
      if (detectedOtros) {
        setHasOtros(true);
        setOtrosTexto(detectedOtrosTexto);
        const list = detectedOtrosTexto ? detectedOtrosTexto.split(/,\s*/).map(s => s.trim()).filter(Boolean) : [];
        setOtrosList(list.length > 0 ? list : ['']);
        setOtrosPrecio(detectedOtrosPrecio);
      }
      if (lastTurno.duracionMinutos || lastTurno.duracion) {
        setCustomDuration(lastTurno.duracionMinutos || lastTurno.duracion);
      }
    }

    setClientAutoInfo(`✓ Datos autocompletados: ${zoneCount > 0 ? `${zoneCount} zonas habituales, ` : ''}duración y datos de contacto.`);
  };

  const handleClearClient = () => {
    setSelectedClient(null);
    setSelectedClientMetodoPago('');
    setClientAutoInfo(null);
    setClientSearchQuery('');
  };

  // Compute calculated duration and values
  const activeZoneObjs = useMemo(() => {
    return zones.filter(z => selectedZoneIds.includes(z.id));
  }, [zones, selectedZoneIds]);

  const calculations = useMemo(() => {
    let baseCalcs = calculateTurnDetails(activeZoneObjs, isNuevoCliente, duracionFormula);
    if (hasOtros) {
      const extraP = Number(otrosPrecio) || 0;
      baseCalcs = {
        ...baseCalcs,
        valorTotal: baseCalcs.valorTotal + extraP,
        valorSeña: baseCalcs.valorSeña + Math.round(extraP * 0.5),
        duracionMinutos: baseCalcs.duracionMinutos > 0 ? baseCalcs.duracionMinutos : 30
      };
    }
    return baseCalcs;
  }, [activeZoneObjs, isNuevoCliente, hasOtros, otrosPrecio, duracionFormula]);

  // Dynamic displayed Total considering inherited discount
  const displayTotal = useMemo(() => {
    const base = calculations.valorTotal;
    if (descuentoTipoParam === 'PORCENTAJE' && Number(descuentoValorParam) > 0) {
      const raw = base * (1 - Number(descuentoValorParam) / 100);
      return Math.max(0, Math.round(raw / 1000) * 1000);
    } else if (descuentoTipoParam === 'PESOS' && Number(descuentoValorParam) > 0) {
      return Math.max(0, base - Number(descuentoValorParam));
    }
    return base;
  }, [calculations.valorTotal, descuentoTipoParam, descuentoValorParam]);

  // Dynamic displayed Seña: if seña was explicitly passed from previous appointment/client, preserve it ("traer el valor cargado"); otherwise use auto 50% of displayTotal
  const displaySeña = useMemo(() => {
    if (señaParam !== null && señaParam !== undefined && señaParam !== '') {
      return Number(señaParam);
    }
    return Math.round(displayTotal * 0.5);
  }, [señaParam, displayTotal]);

  const hasExplicitSeña = señaParam !== null && señaParam !== undefined && señaParam !== '';

  // Active duration for scheduling: either user override or calculated
  const activeDuration = useMemo(() => {
    if (customDuration !== null && customDuration > 0) {
      return customDuration;
    }
    return calculations.duracionMinutos > 0 ? calculations.duracionMinutos : 30;
  }, [customDuration, calculations.duracionMinutos]);

  // Handle Zone Toggle (Exclusividad de Servicio D-169)
  const toggleZone = (id) => {
    const clickedZone = zones.find(z => z.id === id);
    const clickedServiceId = clickedZone?.servicioId || 'default';

    setSelectedZoneIds(prev => {
      const sameServiceZones = prev.filter(x => {
        const z = zones.find(item => item.id === x);
        const sId = z?.servicioId || 'default';
        return sId === clickedServiceId;
      });

      const next = sameServiceZones.includes(id) ? sameServiceZones.filter(x => x !== id) : [...sameServiceZones, id];
      setCustomDuration(null);
      return next;
    });
  };

  // Handle Day of Week Toggle
  const toggleDayOfWeek = (dayId) => {
    setSelectedDays(prev => {
      if (prev.includes(dayId)) {
        return prev.filter(d => d !== dayId);
      } else {
        return [...prev, dayId];
      }
    });
  };

  // Fetch availability whenever month, duration, hours, or days change
  useEffect(() => {
    let isMounted = true;
    setLoadingAvailability(true);

    const query = new URLSearchParams({
      year: currentYear.toString(),
      month: currentMonth.toString(),
      duracion: activeDuration.toString(),
      horaDesde: horaDesde || '',
      horaHasta: horaHasta || '',
      diasSemana: selectedDays.join(','),
      intervalo: stepInterval.toString()
    });

    if (modo === 'reprogramar' && turnoIdParam) {
      query.set('excludeTurnoId', turnoIdParam);
    }

    fetch(`/api/admin/alta-turno/disponibilidad?${query.toString()}`)
      .then(res => res.json())
      .then(data => {
        if (!isMounted) return;
        if (data.success && data.days) {
          setAvailability(data.days);
          if (selectedDateStr && data.days[selectedDateStr]?.disponible) {
            // Keep selected date
          } else {
            let chosenDay = null;
            if (recommendedWeekRange) {
              const recDays = Object.keys(data.days).filter(d => 
                d >= recommendedWeekRange.startStr && 
                d <= recommendedWeekRange.endStr && 
                data.days[d].disponible
              );
              if (recDays.length > 0) chosenDay = recDays[0];
            }
            if (!chosenDay) {
              chosenDay = Object.keys(data.days).find(d => data.days[d].disponible);
            }
            setSelectedDateStr(chosenDay || null);
            setSelectedSlot(null);
          }
        }
        setLoadingAvailability(false);
      })
      .catch(err => {
        if (!isMounted) return;
        console.error('Error fetching availability:', err);
        setLoadingAvailability(false);
      });

    return () => {
      isMounted = false;
    };
  }, [currentYear, currentMonth, activeDuration, horaDesde, horaHasta, selectedDays, recommendedWeekRange, stepInterval, modo, turnoIdParam]);

  // Month navigation
  const prevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
    setSelectedDateStr(null);
    setSelectedSlot(null);
  };

  const nextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
    setSelectedDateStr(null);
    setSelectedSlot(null);
  };

  const monthName = useMemo(() => {
    const d = new Date(currentYear, currentMonth - 1, 1);
    const m = d.toLocaleDateString('es-ES', { month: 'long' });
    const y = d.getFullYear();
    return `${m.charAt(0).toUpperCase() + m.slice(1)} ${y}`;
  }, [currentYear, currentMonth]);

  // Calendar cells generation (Monday to Sunday)
  const calendarCells = useMemo(() => {
    const cells = [];
    const firstDayOfMonth = new Date(currentYear, currentMonth - 1, 1);
    const lastDayOfMonth = new Date(currentYear, currentMonth, 0);
    const totalDays = lastDayOfMonth.getDate();

    let startingDayOfWeek = firstDayOfMonth.getDay();
    startingDayOfWeek = startingDayOfWeek === 0 ? 6 : startingDayOfWeek - 1;

    for (let i = 0; i < startingDayOfWeek; i++) {
      cells.push({ type: 'empty', key: `empty-${i}` });
    }

    for (let day = 1; day <= totalDays; day++) {
      const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayData = availability[dateStr];
      cells.push({
        type: 'day',
        day,
        dateStr,
        dayData,
        key: dateStr
      });
    }
    return cells;
  }, [currentYear, currentMonth, availability]);

  // Available slots for the currently selected day
  const currentSlots = useMemo(() => {
    if (!selectedDateStr || !availability[selectedDateStr]) return [];
    return availability[selectedDateStr].slots || [];
  }, [selectedDateStr, availability]);

  // Formatted date label for header
  const formattedSelectedDateLabel = useMemo(() => {
    if (!selectedDateStr) return '';
    try {
      const dt = new Date(selectedDateStr + 'T12:00:00');
      const weekday = dt.toLocaleDateString('es-ES', { weekday: 'short' });
      const day = dt.getDate();
      const month = dt.toLocaleDateString('es-ES', { month: 'short' });
      return `${weekday}, ${day} ${month}`;
    } catch (e) {
      return selectedDateStr;
    }
  }, [selectedDateStr]);

  // Proceed depending on active mode
  const handleProceed = () => {
    if (!selectedDateStr || !selectedSlot) return;

    if (modo === 'reprogramar') {
      const params = new URLSearchParams({
        modo: 'reprogramar',
        reprogramarTurnoId: turnoIdParam || '',
        clienteId: clienteIdParam || '',
        date: selectedDateStr,
        newDate: selectedDateStr,
        newTime: selectedSlot.horaInicio,
        newHoraFin: selectedSlot.horaFin,
        duracion: activeDuration.toString(),
        zones: selectedZoneIds.join(','),
        hasOtros: hasOtros ? 'true' : 'false',
        otrosTexto: cleanOtrosTextoForSave(otrosTexto),
        otrosPrecio: otrosPrecio.toString(),
        fechaOriginal: fechaOriginalParam || '',
        horaOriginal: horaOriginalParam || '',
        isReprogramacion: 'true'
      });
      window.location.href = `/admin/agenda?${params.toString()}`;
      return;
    }

    if (modo === 'siguienteTurno') {
      const params = new URLSearchParams({
        newTurno: 'true',
        modo: 'siguienteTurno',
        prevTurnoId: prevTurnoIdParam || '',
        clienteId: clienteIdParam || '',
        nombre: clienteNombreParam || '',
        whatsapp: clienteWhatsappParam || '',
        email: clienteEmailParam || '',
        dni: clienteDniParam || '',
        date: selectedDateStr,
        time: selectedSlot.horaInicio,
        horaFin: selectedSlot.horaFin,
        duracion: activeDuration.toString(),
        zones: selectedZoneIds.join(','),
        hasOtros: hasOtros ? 'true' : 'false',
        otrosTexto: cleanOtrosTextoForSave(otrosTexto),
        otrosPrecio: otrosPrecio.toString(),
        descuentoTipo: descuentoTipoParam,
        descuentoValor: descuentoValorParam,
        seña: displaySeña.toString(),
        ...(metodoPagoParam ? { metodoPago: metodoPagoParam } : {})
      });
      window.location.href = `/admin/agenda?${params.toString()}`;
      return;
    }

    // Default: nuevo turno
    const params = new URLSearchParams({
      newTurno: 'true',
      date: selectedDateStr,
      time: selectedSlot.horaInicio,
      horaFin: selectedSlot.horaFin,
      duracion: activeDuration.toString(),
      zones: selectedZoneIds.join(','),
      hasOtros: hasOtros ? 'true' : 'false',
      otrosTexto: cleanOtrosTextoForSave(otrosTexto),
      otrosPrecio: otrosPrecio.toString(),
      ...(selectedClient ? {
        clienteId: selectedClient.id,
        nombre: selectedClient.nombreCompleto || '',
        whatsapp: selectedClient.whatsapp || '',
        email: selectedClient.email || '',
        dni: selectedClient.dni || '',
        frecuencia: (selectedClient.frecuencia || 4).toString(),
        ...(selectedClient.descuentoTipo ? { descuentoTipo: selectedClient.descuentoTipo, descuentoValor: (selectedClient.descuentoValor || 0).toString() } : {})
      } : {}),
      ...(selectedClientMetodoPago ? { metodoPago: selectedClientMetodoPago } : {}),
      ...(hasExplicitSeña ? { seña: displaySeña.toString() } : {})
    });
    window.location.href = `/admin/agenda?${params.toString()}`;
  };

  return (
    <div className={styles.container}>
      {/* Contextual Mode Banners */}
      {modo === 'reprogramar' && (
        <div className={`${styles.modoBanner} ${styles.modoBannerReprogramar}`}>
          <div>
            <strong>🔄 Reprogramando Turno:</strong> {clienteNombreParam || 'Cliente'}
            <div style={{ fontSize: '0.82rem', marginTop: '3px', opacity: 0.9 }}>
              Turno original: <strong>{fechaOriginalParam} a las {horaOriginalParam} hs</strong>. Seleccioná el nuevo día y horario libre.
            </div>
          </div>
          <button type="button" onClick={() => router.push('/admin/agenda')} className={styles.modoBannerLink}>
            ✕ Cancelar y Volver
          </button>
        </div>
      )}

      {modo === 'siguienteTurno' && (
        <div className={`${styles.modoBanner} ${styles.modoBannerSiguiente}`}>
          <div>
            <strong>📅 Programando Siguiente Sesión:</strong> {clienteNombreParam || 'Cliente'} ({frecuenciaParam} semanas entre sesiones).
            {recommendedWeekRange && (
              <div style={{ fontSize: '0.82rem', marginTop: '3px', opacity: 0.95 }}>
                ✨ Semana sugerida en el calendario: del <strong>{recommendedWeekRange.startStr}</strong> al <strong>{recommendedWeekRange.endStr}</strong> (resaltada en amarillo).
              </div>
            )}
          </div>
          <button type="button" onClick={() => router.push('/admin/agenda')} className={styles.modoBannerLink}>
            ✕ Cancelar y Volver
          </button>
        </div>
      )}

      <div className={styles.header}>
        <h1 className={styles.title}>
          <span>⚡</span> {modo === 'reprogramar' ? 'Reprogramar Turno' : (modo === 'siguienteTurno' ? 'Programar Siguiente Turno' : 'Alta Rápida de Turno')}
        </h1>
        <p className={styles.subtitle}>
          Encontrá horarios libres al instante filtrando por zonas requeridas, franjas horarias y días específicos.
        </p>
      </div>

      {/* Optional Client Search Card (Mode: nuevo) */}
      {modo === 'nuevo' && (
        <div className={styles.clientSearchCard}>
          <div className={styles.clientSearchHeader}>
            <span className={styles.clientSearchTitle}>👤 Cliente (Opcional)</span>
            {selectedClient ? (
              <span className={styles.clientTagBadge}>✓ Cliente seleccionado</span>
            ) : (
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Buscá para autocompletar zonas y datos</span>
            )}
          </div>

          {!selectedClient ? (
            <div className={styles.clientSearchWrapper}>
              <div className={styles.clientSearchInputBox}>
                <span className={styles.clientSearchIcon}>🔍</span>
                <input
                  type="text"
                  className={styles.clientSearchInput}
                  placeholder="Buscar cliente por nombre, WhatsApp o DNI (opcional)..."
                  value={clientSearchQuery}
                  onChange={(e) => {
                    setClientSearchQuery(e.target.value);
                    setIsClientDropdownOpen(true);
                  }}
                  onFocus={() => {
                    if (clientSearchQuery.trim()) setIsClientDropdownOpen(true);
                  }}
                />
                {clientSearchQuery && (
                  <button
                    type="button"
                    className={styles.clientSearchClearBtn}
                    onClick={() => {
                      setClientSearchQuery('');
                      setIsClientDropdownOpen(false);
                    }}
                    title="Limpiar búsqueda"
                  >
                    ✕
                  </button>
                )}
              </div>

              {isClientDropdownOpen && filteredClients.length > 0 && (
                <div className={styles.clientDropdown}>
                  {filteredClients.map(c => {
                    const lastT = (c.turnos || [])[0];
                    return (
                      <div
                        key={c.id}
                        className={styles.clientOption}
                        onClick={() => handleSelectClient(c)}
                      >
                        <div>
                          <div className={styles.clientOptionName}>{c.nombreCompleto}</div>
                          <div className={styles.clientOptionMeta}>
                            <span>📱 {c.whatsapp}</span>
                            {c.dni && <span> • DNI {c.dni}</span>}
                          </div>
                        </div>
                        {lastT && (
                          <div className={styles.clientOptionLast}>
                            <span>Último: {new Date(lastT.fecha).toLocaleDateString('es-AR')}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className={styles.clientSelectedBox}>
              <div className={styles.clientSelectedInfo}>
                <span className={styles.clientSelectedAvatar}>👤</span>
                <div>
                  <div className={styles.clientSelectedName}>{selectedClient.nombreCompleto}</div>
                  <div className={styles.clientSelectedMeta}>
                    <span>📱 {selectedClient.whatsapp}</span>
                    {selectedClient.email && <span> • ✉️ {selectedClient.email}</span>}
                    {selectedClient.dni && <span> • DNI {selectedClient.dni}</span>}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className={styles.clientRemoveBtn}
                onClick={handleClearClient}
                title="Quitar cliente seleccionado"
              >
                ✕ Quitar
              </button>
            </div>
          )}

          {clientAutoInfo && (
            <div className={styles.clientSuccessNotice}>
              {clientAutoInfo}
            </div>
          )}
        </div>
      )}

      {/* Top Filter Cards */}
      <div className={styles.filtersGrid}>
        {/* Card 1: Zones & Duration */}
        <div className={styles.card}>
          <div className={styles.cardTitle}>
            <span>1. Zonas & Duración</span>
            <div 
              className={`${styles.clientTogglePill} ${isNuevoCliente ? styles.clientTogglePillActive : ''}`}
              onClick={() => setIsNuevoCliente(prev => !prev)}
            >
              <span>{isNuevoCliente ? '✓' : '+'}</span>
              <span>¿Cliente nuevo? (+10 min)</span>
            </div>
          </div>

          {/* Selector de Servicios y Zonas con exclusividad igual que en Agenda (D-174 / D-200) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '16px' }}>
            {(() => {
              const depilacionGroup = groupedZonesByService.find(g => g.nombre?.toLowerCase().includes('depilaci')) || groupedZonesByService[0];
              const activeServiceGroup = (hasOtros && depilacionGroup)
                ? depilacionGroup
                : groupedZonesByService.find(g =>
                    selectedZoneIds.some(id => g.zonas.some(gz => String(gz.id) === String(id)))
                  );
              const visibleGroups = activeServiceGroup
                ? [activeServiceGroup]
                : groupedZonesByService;
              const showOtrosOption = !activeServiceGroup || (depilacionGroup && activeServiceGroup.id === depilacionGroup.id);

              return (
                <>
                  {visibleGroups.map(group => {
                    const selectedInGroup = selectedZoneIds.filter(id => group.zonas.some(gz => String(gz.id) === String(id))).length;
                    const isDepilacionGroup = depilacionGroup && group.id === depilacionGroup.id;
                    const countBadge = selectedInGroup + (isDepilacionGroup && hasOtros ? 1 : 0);
                    const isExpanded = expandedServices[group.id] !== undefined
                      ? expandedServices[group.id]
                      : (countBadge > 0 || visibleGroups.length === 1);

                    return (
                      <div
                        key={group.id}
                        style={{
                          border: countBadge > 0 ? '1.5px solid #7a1f1e' : '1px solid #cbd5e1',
                          borderRadius: '10px',
                          overflow: 'hidden',
                          backgroundColor: '#ffffff',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div
                          onClick={() => toggleServiceAccordion(group.id)}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '0.7rem 0.9rem',
                            cursor: 'pointer',
                            backgroundColor: countBadge > 0 ? 'rgba(122, 31, 30, 0.06)' : '#f8fafc',
                            userSelect: 'none',
                            touchAction: 'manipulation'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.92rem', color: '#0f172a' }}>{group.nombre}</span>
                            {countBadge > 0 && (
                              <span style={{ backgroundColor: '#7a1f1e', color: '#ffffff', fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '12px' }}>
                                {countBadge} {countBadge === 1 ? 'zona' : 'zonas'}
                              </span>
                            )}
                          </div>
                          <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {isExpanded ? '▲ Cerrar' : '▼ Abrir'}
                          </span>
                        </div>

                        {isExpanded && (
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))',
                            gap: '8px',
                            padding: '10px',
                            maxHeight: '260px',
                            overflowY: 'auto',
                            borderTop: '1px solid #e2e8f0',
                            backgroundColor: '#ffffff'
                          }}>
                            {group.zonas.map(z => {
                              const active = selectedZoneIds.includes(z.id);
                              return (
                                <div
                                  key={z.id}
                                  className={`${styles.zoneItem} ${active ? styles.zoneItemActive : ''}`}
                                  onClick={() => toggleZone(z.id)}
                                >
                                  <input
                                    type="checkbox"
                                    checked={active}
                                    readOnly
                                    className={styles.zoneCheckbox}
                                  />
                                  <div className={styles.zoneInfo}>
                                    <span className={styles.zoneName}>{z.nombre}</span>
                                    <span className={styles.zoneDuration}>{z.duracionMinutos} min</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* OTROS Checkbox (solo visible para Depilación Láser o cuando no hay otro servicio elegido) */}
                  {showOtrosOption && (
                    <div
                      className={`${styles.zoneItem} ${styles.zoneItemCustom} ${hasOtros ? styles.zoneItemActive : ''}`}
                      onClick={() => {
                        setHasOtros(prev => !prev);
                      }}
                      style={{ width: '100%', boxSizing: 'border-box' }}
                    >
                      <input
                        type="checkbox"
                        checked={hasOtros}
                        readOnly
                        className={styles.zoneCheckbox}
                      />
                      <div className={styles.zoneInfo}>
                        <span className={styles.zoneName}>+ Agregar Zona Extra no listada (Otros)</span>
                        <span className={styles.zoneDuration}>Zonas combinadas</span>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Fields for OTROS (D-169 / D-177: Renglones dinámicos con selector desplegable) */}
          {hasOtros && (
            <div className={styles.otrosBox} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', padding: '0.85rem 0.95rem', borderRadius: '10px', border: '1px solid #e6ded4', backgroundColor: '#fcfaf7' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#1e293b' }}>
                  Zonas Extra (Otros)
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  Seleccioná una subzona cargada en configuración.
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <label className={styles.label} style={{ margin: 0, fontSize: '0.82rem', fontWeight: 700, color: '#1e293b' }}>Valor Zonas Extras ($):</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Ej. 15.000"
                    value={otrosPrecio ? formatMilesInput(otrosPrecio) : ''}
                    onChange={(e) => {
                      const clean = cleanMilesInput(e.target.value);
                      setOtrosPrecio(clean ? parseInt(clean, 10) : 0);
                    }}
                    className={styles.textInput}
                    style={{ width: '160px', padding: '0.35rem 0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: '0.88rem', fontWeight: 600 }}
                  />
                </div>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  Este precio se ingresa manualmente y no está vinculado a las subzonas.
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.15rem' }}>
                {(otrosList && otrosList.length > 0 ? otrosList : (otrosTexto ? otrosTexto.split(/,\s*/) : [''])).map((item, idx) => {
                  const cleanItemName = String(item || '').replace(/\s*\(bonificado\)/i, '').trim();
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155', minWidth: '95px', flexShrink: 0 }}>
                          Zona Extra {idx + 1}
                        </span>
                        <select
                          value={isCommentMode ? OTROS_COMENTARIO_SENTINEL : cleanItemName}
                          onChange={(e) => {
                            const chosen = e.target.value;
                            const baseList = otrosList && otrosList.length > 0 ? [...otrosList] : (otrosTexto ? otrosTexto.split(/,\s*/) : ['']);
                            baseList[idx] = chosen;
                            const joined = cleanOtrosTextoForSave(baseList.join(', '));
                            setOtrosList(baseList);
                            setOtrosTexto(joined);
                          }}
                          className={styles.textInput}
                          style={{ flex: 1, padding: '0.42rem 0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#1e293b', fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}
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
                            const baseList = otrosList && otrosList.length > 0 ? [...otrosList] : (otrosTexto ? otrosTexto.split(/,\s*/) : ['']);
                            baseList.splice(idx, 1);
                            const joined = cleanOtrosTextoForSave(baseList.join(', '));
                            if (baseList.length === 0) {
                              setHasOtros(false);
                              setOtrosList([]);
                              setOtrosTexto('');
                              setOtrosPrecio(0);
                            } else {
                              setOtrosList(baseList);
                              setOtrosTexto(joined);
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
                            const baseList = otrosList && otrosList.length > 0 ? [...otrosList] : (otrosTexto ? otrosTexto.split(/,\s*/) : ['']);
                            baseList[idx] = typed.trim()
                              ? `${OTROS_COMENTARIO_SENTINEL}:${typed}`
                              : OTROS_COMENTARIO_SENTINEL;
                            const joined = cleanOtrosTextoForSave(baseList.join(', '));
                            setOtrosList(baseList);
                            setOtrosTexto(joined);
                          }}
                          placeholder="Escribí una aclaración (ej: Sin zona del ombligo, solo borde...)"
                          className={styles.textInput}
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
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  const currentList = otrosList && otrosList.length > 0 ? [...otrosList] : (otrosTexto ? otrosTexto.split(/,\s*/) : ['']);
                  currentList.push('');
                  setOtrosList(currentList);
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

          <div className={styles.durationSummary}>
            <div className={styles.durationInputWrap}>
              <span>⏱️ Duración:</span>
              <div className={styles.durationStepper}>
                <button
                  type="button"
                  className={styles.stepBtn}
                  onClick={() => {
                    const cur = customDuration !== null ? customDuration : activeDuration;
                    if (cur > 10) setCustomDuration(cur - 10);
                  }}
                  title="Restar 10 min"
                >
                  −
                </button>
                <input
                  type="number"
                  min="10"
                  step="10"
                  value={customDuration !== null ? customDuration : activeDuration}
                  onChange={(e) => setCustomDuration(parseInt(e.target.value, 10) || 10)}
                  className={styles.durationInput}
                />
                <button
                  type="button"
                  className={styles.stepBtn}
                  onClick={() => {
                    const cur = customDuration !== null ? customDuration : activeDuration;
                    setCustomDuration(cur + 10);
                  }}
                  title="Sumar 10 min"
                >
                  +
                </button>
              </div>
              <span style={{ fontSize: '0.85rem', color: '#64748b' }}>min</span>
            </div>

            <div className={styles.summaryBadgesWrap}>
              {displayTotal > 0 && (
                <span className={styles.badgeSummary}>
                  💰 Total: ${displayTotal.toLocaleString()}
                </span>
              )}
              {(hasExplicitSeña || displaySeña > 0) && (
                <span className={`${styles.badgeSummary} ${styles.badgeSummarySeña}`}>
                  💳 Seña: ${displaySeña.toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Card 2: Hours & Weekday Filters */}
        <div className={styles.card}>
          <div className={styles.cardTitle}>
            <span>2. Franja Horaria & Días Permitidos</span>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Desde las:</label>
              <input
                type="time"
                value={horaDesde}
                onChange={(e) => setHoraDesde(e.target.value)}
                className={styles.timeInput}
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Hasta las:</label>
              <input
                type="time"
                value={horaHasta}
                onChange={(e) => setHoraHasta(e.target.value)}
                className={styles.timeInput}
              />
            </div>
          </div>

          <label className={styles.label}>Días en los que puede asistir:</label>
          <div className={styles.daysToggleGroup}>
            {DAYS_OF_WEEK.map(d => {
              const active = selectedDays.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDayOfWeek(d.id)}
                  className={`${styles.dayChip} ${active ? styles.dayChipActive : ''}`}
                >
                  {d.short}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Calendario Mensual + Desplegable Integrado de Horarios Abajo */}
      <div className={styles.card}>
        <div className={styles.calendarHeader}>
          <button type="button" onClick={prevMonth} className={styles.navMonthBtn} title="Mes anterior">‹</button>
          <div className={styles.monthTitle}>
            {monthName} {loadingAvailability && <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>⏳ Buscando...</span>}
          </div>
          <button type="button" onClick={nextMonth} className={styles.navMonthBtn} title="Mes siguiente">›</button>
        </div>

        <div className={styles.calendarGrid}>
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(col => (
            <div key={col} className={styles.weekdayHeader}>
              {col}
            </div>
          ))}

          {calendarCells.map(cell => {
            if (cell.type === 'empty') {
              return <div key={cell.key} style={{ visibility: 'hidden' }} />;
            }

            const { day, dateStr, dayData } = cell;
            const isAvailable = dayData?.disponible;
            const isLleno = dayData?.lleno;
            const isSelected = selectedDateStr === dateStr;
            const isRecommended = recommendedWeekRange && (dateStr >= recommendedWeekRange.startStr && dateStr <= recommendedWeekRange.endStr);

            let cellClass = styles.dayDisabled;
            if (isAvailable) cellClass = styles.dayAvailable;
            else if (isLleno) cellClass = styles.dayFull;

            return (
              <div
                key={cell.key}
                className={`${styles.dayCell} ${cellClass} ${isSelected ? styles.daySelected : ''} ${isRecommended ? styles.dayCellRecommended : ''}`}
                onClick={() => {
                  if (isAvailable) {
                    if (selectedDateStr === dateStr) {
                      // Toggle off if clicking the already selected day
                      setSelectedDateStr(null);
                      setSelectedSlot(null);
                    } else {
                      setSelectedDateStr(dateStr);
                      setSelectedSlot(null);
                      setTimeout(() => {
                        const el = document.getElementById('desplegable-horarios');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      }, 60);
                    }
                  }
                }}
                title={
                  isAvailable
                    ? `${dayData.slots.length} horarios disponibles`
                    : isLleno
                    ? 'Día completo sin espacio'
                    : 'No disponible'
                }
              >
                {isRecommended && (
                  <span className={styles.recommendedStar} title="Semana sugerida según frecuencia">⭐</span>
                )}
                <span className={styles.dayNumber}>{day}</span>
                {isAvailable && (
                  <span className={`${styles.daySlotBadge} ${isRecommended ? styles.daySlotBadgeRecommended : ''}`}>
                    {dayData.slots.length} <span className={styles.badgeWord}>libre{dayData.slots.length > 1 ? 's' : ''}</span>
                  </span>
                )}
                {isLleno && (
                  <span className={styles.daySlotBadge} style={{ color: '#dc2626' }}>
                    Lleno
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className={styles.calendarLegend}>
          <div className={styles.legendItem}>
            <div className={styles.legendDot} style={{ background: '#22c55e' }}></div>
            <span>Disponible (Cumple filtros)</span>
          </div>
          <div className={styles.legendItem}>
            <div className={styles.legendDot} style={{ background: '#fee2e2', border: '1px solid #fca5a5' }}></div>
            <span>Día Lleno</span>
          </div>
          <div className={styles.legendItem}>
            <div className={styles.legendDot} style={{ background: '#e5e7eb' }}></div>
            <span>No disponible / Desactivado</span>
          </div>
          {recommendedWeekRange && (
            <div className={styles.legendItem}>
              <span style={{ fontSize: '0.85rem' }}>⭐</span>
              <span>Semana Sugerida ({frecuenciaParam || 4} sem)</span>
            </div>
          )}
        </div>

        {/* Desplegable de Horarios Vertical (Aparece abajo de la selección de día como pidió Gonzalo en Captura 3) */}
        {selectedDateStr && (
          <div id="desplegable-horarios" className={styles.desplegableCard}>
            <div className={styles.desplegableHeader}>
              <div className={styles.desplegableTitleWrap}>
                <div className={styles.desplegableTitle}>
                  <span>🕒</span> HORARIOS DISPONIBLES
                </div>
                <div className={styles.dateBadge}>
                  {formattedSelectedDateLabel}
                </div>
              </div>
              <button
                type="button"
                className={styles.desplegableCloseBtn}
                onClick={() => {
                  setSelectedDateStr(null);
                  setSelectedSlot(null);
                }}
                title="Cerrar horarios"
              >
                ✕
              </button>
            </div>

            <div className={styles.intervalFilterBar}>
              <span className={styles.intervalFilterLabel}>Mostrar turnos:</span>
              <div className={styles.intervalToggleGroup}>
                <button
                  type="button"
                  className={`${styles.intervalPill} ${stepInterval === 30 ? styles.intervalPillActive : ''}`}
                  onClick={() => {
                    setStepInterval(30);
                    setSelectedSlot(null);
                  }}
                  title="Turnos espaciados cada 30 min (sin huecos muertos)"
                >
                  ⏱️ Cada 30 min
                </button>
                <button
                  type="button"
                  className={`${styles.intervalPill} ${stepInterval === 10 ? styles.intervalPillActive : ''}`}
                  onClick={() => {
                    setStepInterval(10);
                    setSelectedSlot(null);
                  }}
                  title="Turnos granulares cada 10 min"
                >
                  ⏱️ Cada 10 min
                </button>
              </div>
            </div>

            <div className={styles.desplegableBody}>
              {currentSlots.length > 0 ? (
                <>
                  <div className={styles.desplegableSubtitle}>
                    🟢 {currentSlots.length} turnos disponibles para el {formattedSelectedDateLabel}:
                  </div>

                  <div className={styles.slotsListVertical}>
                    {currentSlots.map(slot => {
                      const isSelected = selectedSlot?.horaInicio === slot.horaInicio;
                      return (
                        <div
                          key={slot.horaInicio}
                          className={`${styles.slotCardVertical} ${isSelected ? styles.slotCardVerticalActive : ''}`}
                          onClick={() => {
                            setSelectedSlot(slot);
                            setTimeout(() => {
                              const el = document.getElementById('action-card-cta');
                              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            }, 50);
                          }}
                        >
                          <div className={styles.slotCardTime}>
                            <span className={styles.slotTimeText}>{slot.horaInicio}&nbsp;hs</span>
                            <span className={styles.slotTimeSeparator}>➔</span>
                            <span className={styles.slotEndTimeText}>{slot.horaFin}&nbsp;hs</span>
                          </div>
                          <div className={styles.slotDurationBadge}>
                            ⏱️ {activeDuration} min
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className={styles.emptyState}>
                  No se encontraron horarios libres que cumplan con la duración de {activeDuration} min en esta fecha.
                </div>
              )}
            </div>

            {/* Fuera del bloque de horarios: Confirmación accesible de inmediato sin scroll */}
            {selectedSlot && (
              <div id="action-card-cta" className={styles.desplegableFooter}>
                <div className={styles.actionCard}>
                  <div className={styles.actionInfo}>
                    <span className={styles.actionCheckIcon}>✅</span>
                    <div className={styles.actionTextWrap}>
                      <span className={styles.actionTitle}>Turno seleccionado:</span>
                      <span className={styles.actionSelectedSlot}>
                        <strong>{selectedSlot.horaInicio} hs a {selectedSlot.horaFin} hs</strong> ({activeDuration} min)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleProceed}
                    className={styles.primaryCtaBtn}
                  >
                    {modo === 'reprogramar' 
                      ? 'Continuar a Confirmar Reprogramación ➔' 
                      : (modo === 'siguienteTurno' ? 'Continuar a Siguiente Turno ➔' : 'Continuar a Agendar Turno ➔')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AltaTurnoPage() {
  return (
    <Suspense fallback={<div style={{ padding: '40px', textAlign: 'center' }}>Cargando Alta de Turno...</div>}>
      <AltaTurnoContent />
    </Suspense>
  );
}

