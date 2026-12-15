'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import styles from './layout.module.css';

// SVG Icons
const CalendarIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
);

const UsersIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
);

const ChartIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
);

const BellIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
);

const SettingsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
);


const LogOutIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
);

export default function SidebarNav({ user }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [wppStatus, setWppStatus] = useState(null);
  const [pendingAutogestionCount, setPendingAutogestionCount] = useState(0);

  useEffect(() => {
    const verifyActiveSession = async () => {
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store', credentials: 'include' });
        if (res.status === 401) {
          window.location.href = '/login';
          return;
        }
        const data = await res.json().catch(() => null);
        if (data && data.authenticated === false) {
          window.location.href = '/login';
        }
      } catch (e) {}
    };

    const checkStatus = async () => {
      try {
        const res = await fetch('/api/whatsapp/status', { cache: 'no-store' });
        if (res.status === 401) {
          window.location.href = '/login';
          return;
        }
        const data = await res.json();
        setWppStatus(data.status);
      } catch (e) {
        console.error('Error fetching WhatsApp status in nav:', e);
      }
    };

    verifyActiveSession();
    checkStatus();

    const sessionInterval = setInterval(verifyActiveSession, 15000);
    const statusInterval = setInterval(checkStatus, 30000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        verifyActiveSession();
      }
    };
    window.addEventListener('focus', verifyActiveSession);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(sessionInterval);
      clearInterval(statusInterval);
      window.removeEventListener('focus', verifyActiveSession);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    const fetchPendingAutogestion = async () => {
      try {
        const res = await fetch('/api/admin/autogestion-solicitudes?estado=PENDIENTE', { cache: 'no-store' });
        if (res.status === 401) {
          window.location.href = '/login';
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setPendingAutogestionCount(data.pendingCount || 0);
        }
      } catch (e) {
        // silent
      }
    };
    fetchPendingAutogestion();
    const interval = setInterval(fetchPendingAutogestion, 25000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch (e) {
      console.error('Logout error:', e);
      window.location.href = '/login';
    }
  };

const FlashIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
);

const InboxIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path></svg>
);

const DollarIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
);

const LockIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
);

const UserCheckIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><polyline points="17 11 19 13 23 9"></polyline></svg>
);

  const allNavItems = [
    { name: 'Alta de Turno', path: '/admin/alta-turno', icon: <FlashIcon />, roles: ['ADMIN', 'RECEPCION'] },
    { name: 'Agenda de Turnos', path: '/admin/agenda', icon: <CalendarIcon />, roles: ['ADMIN', 'OPERADOR', 'RECEPCION'] },
    { name: 'Turnos Autogestión', path: '/admin/turnos-autogestion', icon: <InboxIcon />, roles: ['ADMIN', 'RECEPCION'], hasBadge: true },
    { name: 'Clientes', path: '/admin/clientes', icon: <UsersIcon />, roles: ['ADMIN', 'RECEPCION'] },
    { name: 'Bloqueos y Feriados', path: '/admin/bloqueos', icon: <LockIcon />, roles: ['ADMIN', 'RECEPCION'] },
    { name: 'Usuarios', path: '/admin/usuarios', icon: <UserCheckIcon />, roles: ['ADMIN'] },
    { name: 'Estadísticas', path: '/admin/estadisticas', icon: <ChartIcon />, roles: ['ADMIN'] },
    { name: 'Gastos', path: '/admin/gastos', icon: <DollarIcon />, roles: ['ADMIN'] },
    { name: 'Notificaciones', path: '/admin/notificaciones', icon: <BellIcon />, roles: ['ADMIN', 'RECEPCION'] },
    { name: 'Configuración', path: '/admin/configuracion', icon: <SettingsIcon />, roles: ['ADMIN'] },
  ];

  const currentRole = user?.rol || 'ADMIN';
  const navItems = allNavItems.filter(item => item.roles.includes(currentRole));

  const isPrintPage = pathname === '/admin/agenda/imprimir' || pathname.startsWith('/admin/recibos') || pathname.includes('/imprimir') || pathname.includes('/informe-mensual');

  if (isPrintPage) {
    return (
      <style dangerouslySetInnerHTML={{__html: `
        aside,
        .${styles.mobileToggleBtn},
        .${styles.mobileBackdrop} {
          display: none !important;
        }
        main,
        [class*="contentArea"] {
          padding: 0 !important;
          margin: 0 !important;
          background: #ffffff !important;
          color: #000000 !important;
          width: 100% !important;
          max-width: 100% !important;
          overflow: visible !important;
          height: auto !important;
        }
        body, html {
          background: #ffffff !important;
          color: #000000 !important;
          overflow: visible !important;
          height: auto !important;
        }
      `}} />
    );
  }

  return (
    <>
      {/* Mobile Hamburger Toggle Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className={styles.mobileToggleBtn}
        aria-label="Abrir menú"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {isOpen ? (
            <>
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </>
          ) : (
            <>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </>
          )}
        </svg>
      </button>

      {/* Backdrop overlay for mobile */}
      {isOpen && <div className={styles.mobileBackdrop} onClick={() => setIsOpen(false)}></div>}

      <aside className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.sidebarHeader}>
          <img src="/Logo-Gonzalo-Depilacion-para-hombres-Blanco.png" alt="Gonzalo" className={styles.sidebarLogo} style={{ width: '210px', height: 'auto' }} />

          {/* Close button for mobile inside sidebar */}
          <button onClick={() => setIsOpen(false)} className={styles.mobileCloseBtn} aria-label="Cerrar menú">
            &times;
          </button>
        </div>

        <nav className={styles.nav}>
          {navItems.map((item) => {
            const isActive = pathname ? pathname.startsWith(item.path) : false;
            const isNotifications = item.path === '/admin/notificaciones';
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
                onClick={() => setIsOpen(false)}
              >
                {item.icon}
                <span>{item.name}</span>
                {item.hasBadge && pendingAutogestionCount > 0 && (
                  <span
                    style={{
                      marginLeft: 'auto',
                      backgroundColor: '#ef4444',
                      color: '#ffffff',
                      fontSize: '0.72rem',
                      fontWeight: '800',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '9999px',
                      boxShadow: '0 1px 3px rgba(239, 68, 68, 0.4)',
                      lineHeight: '1.2'
                    }}
                  >
                    {pendingAutogestionCount}
                  </span>
                )}
                {isNotifications && wppStatus && (() => {
                  const isReconnecting = wppStatus === 'INITIALIZING' || wppStatus === 'AUTHENTICATED';
                  const dotColor = wppStatus === 'CONNECTED' ? '#4caf50' : (isReconnecting ? '#f59e0b' : '#f44336');
                  const dotTitle = wppStatus === 'CONNECTED'
                    ? 'WhatsApp Conectado'
                    : (isReconnecting ? 'WhatsApp reconectando automáticamente...' : 'WhatsApp Desconectado (Escanea QR)');
                  return (
                    <span 
                      title={dotTitle} 
                      style={{
                        marginLeft: 'auto',
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: dotColor,
                        boxShadow: `0 0 8px ${dotColor}`,
                        display: 'inline-block'
                      }}
                    />
                  );
                })()}
              </Link>
            );
          })}
        </nav>

        {wppStatus && wppStatus !== 'CONNECTED' && (() => {
          const isReconnecting = wppStatus === 'INITIALIZING' || wppStatus === 'AUTHENTICATED';
          return (
            <Link 
              href="/admin/notificaciones"
              onClick={() => setIsOpen(false)}
              style={{
                margin: '0 0.5rem 1rem 0.5rem',
                padding: '0.6rem 0.8rem',
                borderRadius: '6px',
                backgroundColor: isReconnecting ? 'rgba(245, 158, 11, 0.12)' : 'rgba(244, 67, 54, 0.1)',
                border: isReconnecting ? '1px solid rgba(245, 158, 11, 0.35)' : '1px solid rgba(244, 67, 54, 0.3)',
                color: isReconnecting ? '#d97706' : '#f44336',
                fontSize: '0.75rem',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                textDecoration: 'none',
                cursor: 'pointer',
                lineHeight: '1.3'
              }}
            >
              <span>{isReconnecting ? '⏳' : '⚠️'}</span>
              <span>{isReconnecting ? 'WhatsApp reconectando automáticamente...' : 'WhatsApp desconectado. Hacé clic para vincular.'}</span>
            </Link>
          );
        })()}

        <div className={styles.sidebarFooter}>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user?.nombre || 'Administrador'}</span>
            <span className={styles.userRole}>
              {user?.rol === 'ADMIN' ? 'Administrador' : user?.rol === 'OPERADOR' ? 'Operador' : user?.rol === 'RECEPCION' ? 'Recepción' : (user?.rol || 'Administrador')}
            </span>
          </div>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.logoutBtn}
            style={{
              marginBottom: '0.5rem',
              backgroundColor: 'rgba(212, 165, 77, 0.2)',
              borderColor: 'var(--color-gold)',
              color: '#ffffff',
              textDecoration: 'none'
            }}
          >
            <span>🌐</span>
            <span>Ver Reserva Online</span>
          </a>
          <button onClick={handleLogout} className={styles.logoutBtn}>
            <LogOutIcon />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>
    </>
  );
}
