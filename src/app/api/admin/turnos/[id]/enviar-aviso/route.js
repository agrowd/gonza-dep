import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionToken } from '@/lib/auth.js';
import prisma from '@/lib/db.js';
import { sendReminder7DaysEmail, sendConfirmationEmail, sendReceiptEmail, applyEmailTemplatePlaceholdersPlain } from '@/lib/email.js';
import { sendWhatsAppMessage, sendNewClientWelcomeImages, parseTemplate, getWhatsAppStatus, checkRelayStatus, formatCurrencyArs } from '@/lib/whatsapp.js';

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');
    if (!sessionCookie || !verifySessionToken(sessionCookie.value)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { 
      canal = 'EMAIL', 
      email: newEmail, 
      whatsapp: newWhatsapp, 
      tipo = 'RECORDATORIO',
      customMessage
    } = body;

    const turno = await prisma.turno.findUnique({
      where: { id },
      include: {
        cliente: {
          include: {
            turnos: {
              where: { estado: 'REALIZADO' },
              select: { id: true }
            }
          }
        }
      }
    });

    if (!turno) {
      return NextResponse.json({ error: 'Turno no encontrado' }, { status: 404 });
    }

    // ==========================================
    // CANAL: WHATSAPP
    // ==========================================
    if (canal === 'WHATSAPP') {
      let targetWhatsapp = (newWhatsapp || turno.cliente?.whatsapp || '').trim();
      if (!targetWhatsapp) {
        return NextResponse.json({ error: 'El cliente no tiene un número de WhatsApp registrado' }, { status: 400 });
      }

      // Check WhatsApp connection freshly via relay (waiting briefly if auto-reconnecting)
      await checkRelayStatus(true);
      let wppStatus = getWhatsAppStatus();
      if (wppStatus.status === 'INITIALIZING' || wppStatus.status === 'AUTHENTICATED') {
        for (let i = 0; i < 6; i++) {
          await new Promise((r) => setTimeout(r, 2500));
          await checkRelayStatus(true);
          wppStatus = getWhatsAppStatus();
          if (wppStatus.status === 'CONNECTED') break;
        }
      }
      if (wppStatus.status !== 'CONNECTED') {
        const isReconnecting = wppStatus.status === 'INITIALIZING' || wppStatus.status === 'AUTHENTICATED';
        return NextResponse.json({ 
          error: isReconnecting
            ? 'WhatsApp se está reconectando automáticamente en este momento. Aguardá unos segundos y volvé a intentar.'
            : 'El servicio de WhatsApp no está conectado. Por favor, vincula el código QR en Notificaciones antes de reenviar.'
        }, { status: 503 });
      }

      // If whatsapp is updated and differs from DB, update in DB
      if (turno.cliente && targetWhatsapp !== turno.cliente.whatsapp) {
        await prisma.cliente.update({
          where: { id: turno.cliente.id },
          data: { whatsapp: targetWhatsapp }
        });
        turno.cliente.whatsapp = targetWhatsapp;
      }

      const addressConfig = await prisma.configuracion.findUnique({ where: { key: 'address' } });
      const address = addressConfig?.value || 'Paraná 597, Piso 8, Depto 48 (Tribunales, CABA)';

      let rawMessage = '';
      if (customMessage && customMessage.trim()) {
        rawMessage = customMessage.trim();
      } else if (tipo === 'CONFIRMACION' || tipo === 'ALTA_TURNO') {
        let template = null;
        if (turno.creadoPor === 'ADMIN') {
          const manualConfig = await prisma.configuracion.findUnique({ where: { key: 'wtsp_confirmation_manual_template' } });
          template = manualConfig?.value;
        }
        if (!template) {
          const confConfig = await prisma.configuracion.findUnique({ where: { key: 'wtsp_confirmation_template' } });
          template = confConfig?.value;
        }
        if (!template) {
          template = "¡Hola [Nombre]! Tu turno para el día [FechaTurno] a las [Horario] para [Zonas] fue agendado con éxito. Recordá venir afeitado al ras. ¡Te esperamos!";
        }
        rawMessage = parseTemplate(template, turno.cliente, turno, address);
      } else if (tipo === 'REPROGRAMADO') {
        const reschedConfig = await prisma.configuracion.findUnique({ where: { key: 'wtsp_reschedule_template' } });
        const defaultResched = "¡Hola [Nombre]! Tu turno fue reprogramado con éxito para el día [FechaTurno] a las [Horario] para [Zonas]. Recordá venir afeitado al ras. ¡Te esperamos!";
        const template = reschedConfig?.value || defaultResched;
        rawMessage = parseTemplate(template, turno.cliente, turno, address);
      } else if (tipo === 'CANCELADO') {
        const wppCancelConfig = await prisma.configuracion.findUnique({ where: { key: 'wtsp_cancellation_template' } });
        const señaNumWpp = Number(turno.valorSeña || 0);
        const señaFormattedWpp = formatCurrencyArs(señaNumWpp);
        const defaultCancelTpl = "¡Hola [Nombre]! Te informamos que tu turno para el día [Día] [FechaTurno] a las [Horario] fue cancelado.\n\nPara agendar un nuevo turno, podés consultar todos los días y horarios disponibles directamente desde nuestro link de autogestión:\nhttps://agenda.depilacionparahombres.com";
        let templateVal = wppCancelConfig?.value || defaultCancelTpl;
        if (turno.señaEstado === 'CONSERVADA' && señaNumWpp > 0) {
          templateVal = `¡Hola [Nombre]! Te informamos que tu turno para el día [FechaTurno] a las [Horario] fue cancelado. Tu seña de ${señaFormattedWpp} queda registrada A TU FAVOR para tu próxima sesión. Comunicate con nosotros cuando desees coordinar tu nueva cita. ¡Saludos!`;
        } else if (turno.señaEstado === 'PERDIDA' && señaNumWpp > 0 && !/seña|reten|pierd|reembols/i.test(templateVal)) {
          const lossParagraph = `Tené en cuenta que, de acuerdo a nuestras políticas de reserva y cancelación, la seña abonada de ${señaFormattedWpp} se pierde y no es reembolsable.`;
          const ctaMatch = templateVal.match(/\n\s*(Para agendar|Si dese[aá]s|Pod[eé]s|https?:\/\/)/i);
          if (ctaMatch && ctaMatch.index !== undefined) {
            templateVal = `${templateVal.slice(0, ctaMatch.index).trimEnd()}\n\n${lossParagraph}\n\n${templateVal.slice(ctaMatch.index).trimStart()}`;
          } else {
            templateVal = `${templateVal.trimEnd()}\n\n${lossParagraph}`;
          }
        }
        rawMessage = parseTemplate(templateVal, turno.cliente, turno, address);
      } else {
        // Default: RECORDATORIO_48H / RECORDATORIO
        const remConfig = await prisma.configuracion.findUnique({ where: { key: 'wtsp_reminder_template' } });
        const defaultRem = "NO RESPONDER ESTE MENSAJE\nHola [Nombre], te recuerdo tu turno de depilación láser para el [DiaCompleto] a las [Horario] hs.\n\nRecordá que tenés que VENIR AFEITADO AL RAS.\n\nIMPORTANTE: al ser turnos muy cortos, la tolerancia de demora por llegar tarde es de 5 minutos.\n\nDIRECCIÓN:\n[Direccion]";
        const template = remConfig?.value || defaultRem;
        rawMessage = parseTemplate(template, turno.cliente, turno, address);
      }

      await sendWhatsAppMessage(targetWhatsapp, rawMessage);

      // SOLO para clientes nuevos (su PRIMER TURNO jamás agendado), enviar imágenes de bienvenida (D-188)
      if (tipo === 'CONFIRMACION') {
        const priorTurnosCount = await prisma.turno.count({
          where: {
            clienteId: turno.clienteId,
            id: { not: turno.id }
          }
        });
        const isReallyFirstTurno = priorTurnosCount === 0 && (Number(turno.cliente?.sesionesPrevias) || 0) === 0;
        if (isReallyFirstTurno) {
          sendNewClientWelcomeImages(targetWhatsapp).catch(e => console.error('Error sending welcome images to new client on manual reenvio:', e));
        }
      }

      // Log notification in DB
      await prisma.notificacion.create({
        data: {
          clienteId: turno.clienteId,
          turnoId: turno.id,
          canal: 'WHATSAPP',
          mensaje: `[REENVIO_MANUAL] ${rawMessage}`,
          estado: 'ENVIADO'
        }
      });

      return NextResponse.json({
        success: true,
        canal: 'WHATSAPP',
        updatedWhatsapp: targetWhatsapp,
        message: `Mensaje de WhatsApp reenviado con éxito a ${targetWhatsapp}`
      });
    }

    // ==========================================
    // CANAL: EMAIL
    // ==========================================
    let targetEmail = (newEmail || turno.cliente?.email || '').trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      return NextResponse.json({ error: 'Por favor, ingresa un correo electrónico válido' }, { status: 400 });
    }

    // If email is provided and differs from DB, update client's email in DB
    if (turno.cliente && targetEmail !== turno.cliente.email?.toLowerCase()) {
      await prisma.cliente.update({
        where: { id: turno.cliente.id },
        data: { email: targetEmail }
      });
      turno.cliente.email = targetEmail;
    }

    const clientName = turno.cliente?.nombreCompleto || 'Cliente';
    const turnDetails = {
      fecha: turno.fecha,
      horaInicio: turno.horaInicio,
      zonas: turno.zonas,
      valorSeña: turno.valorSeña,
      valorTotal: turno.valorTotal
    };

    let logMessage = '';

    if (tipo === 'CONFIRMACION') {
      await sendConfirmationEmail(targetEmail, clientName, turnDetails);
      logMessage = `[Confirmación de Turno]\n¡Hola ${clientName}! Tu turno para el día ${new Date(turnDetails.fecha).toLocaleDateString('es-AR')} a las ${turnDetails.horaInicio} hs fue confirmado con éxito por correo electrónico.`;
    } else if (tipo === 'RECIBO') {
      await sendReceiptEmail(targetEmail, clientName, turnDetails);
      logMessage = `[Comprobante de Turno y Pago]\n¡Hola ${clientName}! Se ha emitido tu recibo de pago y comprobante de atención para el turno del ${new Date(turnDetails.fecha).toLocaleDateString('es-AR')}.`;
    } else {
      // Default: RECORDATORIO
      const default7Body = "Hola {cliente}!\n\nTe recordamos que tenés un turno reservado para dentro de 7 días, el {día} {fecha} a las {horario}.\n\nZonas: {zonas}\nSeña abonada: {seña}\nSaldo pendiente a pagar en el local: {saldo}\n\nUbicación: {direccion}\n\nSi necesitas reprogramar o cancelar tu turno, recordá hacerlo con al menos 48 horas de anticipación desde el link de autogestión.\n\nTe esperamos,\nGonzalo Depilación";
      
      const email7SubjectConfig = await prisma.configuracion.findUnique({ where: { key: 'email_reminder_7days_subject' } });
      const email7BodyConfig = await prisma.configuracion.findUnique({ where: { key: 'email_reminder_7days_body' } });
      const addressConfig = await prisma.configuracion.findUnique({ where: { key: 'business_address' } });

      const email7SubjectTemplate = email7SubjectConfig?.value || "Recordatorio de tu turno en 7 días - Gonzalo Depilación";
      const email7BodyTemplate = email7BodyConfig?.value || default7Body;
      const businessAddress = addressConfig?.value || "Paraná 597, Piso 8, Depto 48 (Tribunales, CABA)";

      await sendReminder7DaysEmail(
        targetEmail,
        clientName,
        turnDetails,
        businessAddress,
        email7SubjectTemplate,
        email7BodyTemplate
      );

      const emailPlainText = applyEmailTemplatePlaceholdersPlain(
        email7BodyTemplate,
        clientName,
        turnDetails,
        businessAddress
      );
      logMessage = `[Recordatorio automático (7 días antes)]\n${emailPlainText}`;
    }

    // Log the notification in the DB
    await prisma.notificacion.create({
      data: {
        clienteId: turno.clienteId,
        turnoId: turno.id,
        canal: 'EMAIL',
        mensaje: logMessage,
        estado: 'ENVIADO'
      }
    });

    return NextResponse.json({
      success: true,
      canal: 'EMAIL',
      updatedEmail: targetEmail,
      message: `Aviso enviado con éxito a ${targetEmail}`
    });
  } catch (error) {
    console.error('Error in /api/admin/turnos/[id]/enviar-aviso:', error);
    return NextResponse.json({ error: error.message || 'Error al enviar el aviso' }, { status: 500 });
  }
}
