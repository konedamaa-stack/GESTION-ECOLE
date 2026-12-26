import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { formatPhoneNumber } from '../utils/formatPhone';
import { schoolUsesAffectation } from '../utils/schoolConfig';
import { formatLocalizedNum, localizeDigits } from '../utils/arabicDigits';

interface ReceiptPreviewProps {
  invoice?: any;
  student?: any;
  schoolInfo?: any;
  studentReste?: number;
  invoicesData?: any[];
  onClose?: () => void;
}

export const ReceiptPreview: React.FC<ReceiptPreviewProps> = ({
  invoice,
  student,
  schoolInfo,
  studentReste = 0,
  invoicesData = []
}) => {
  const { i18n } = useTranslation();
  const isAr = i18n.language.startsWith('ar');
  const getArabicOrdinal = (n: number) => {
    if (n === 1) return 'الدفعة الأولى';
    if (n === 2) return 'الدفعة الثانية';
    if (n === 3) return 'الدفعة الثالثة';
    return `الدفعة ${n}`;
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      window.print();
    }, 500);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  const formatCurrency = (amount: number) => {
    return formatLocalizedNum(amount, isAr) + (isAr ? ' ف' : ' F');
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const formatted = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
    return localizeDigits(formatted, isAr);
  };

  // Helper pour identifier les factures de Frais Annexes
  const isFraisAnnexe = (inv: any) => {
    if (!inv) return false;
    if (inv.invoice_number && String(inv.invoice_number).includes('FAC-ANNEXE')) return true;
    const m = (inv.motif || '').toLowerCase().trim();
    if (m.includes('scolarité') || m.includes('scolarite')) return false;
    return (
      m.includes('bulletin') ||
      m.includes('tricot') ||
      m.includes('polo') ||
      m.includes('macaron') ||
      m.includes('badge') ||
      m.includes('assurance') ||
      m.includes('annexe')
    );
  };

  // Calcul du numéro de versement (scolarité uniquement)
  let installmentNum = 1;
  if (invoicesData.length > 0 && invoice && student) {
    const scolariteInvoices = invoicesData
      .filter((inv: any) => inv.student_id === student.id && (inv.status === 'Payée' || inv.id === invoice.id) && !isFraisAnnexe(inv))
      .sort((a: any, b: any) => new Date(a.issue_date || a.paid_at || 0).getTime() - new Date(b.issue_date || b.paid_at || 0).getTime());

    const index = scolariteInvoices.findIndex((inv: any) => inv.id === invoice.id);
    if (index !== -1) {
      installmentNum = index + 1;
    } else {
      installmentNum = Math.max(1, scolariteInvoices.length + 1);
    }
  }

  const isFirstInstallment = installmentNum === 1;

  // Calcul du montant global des frais annexes pour l'élève
  const fraisAnnexesTotal = invoice?.frais_annexes_amount !== undefined
    ? Number(invoice.frais_annexes_amount)
    : (invoicesData || [])
      .filter((inv: any) => inv.student_id === student?.id && inv.status === 'Payée' && isFraisAnnexe(inv))
      .reduce((sum: number, inv: any) => sum + (Number(inv.paid_amount !== undefined && inv.paid_amount !== null ? inv.paid_amount : inv.amount) || 0), 0);

  const getOrdinal = (n: number) => {
    if (n === 1) return '1er';
    return `${n}ème`;
  };

  const versementText = `${getOrdinal(installmentNum)} Versement`;
  const versementLabel = `${versementText}:`;

  // Extracting data or falling back to mock data similar to the image
  const schoolName = schoolInfo?.school_name || schoolInfo?.name || "ÉTABLISSEMENT SCOLAIRE";
  let schoolPhone = localizeDigits(formatPhoneNumber(schoolInfo?.phone || "00 00 00 00 00"), isAr);
  const academicYear = localizeDigits(schoolInfo?.academic_year || new Date().getFullYear() + " / " + (new Date().getFullYear() + 1), isAr);
  const classNameFr = localizeDigits(student?.class?.name || student?.classes?.name || "-", isAr);
  const receiptNo = localizeDigits(invoice?.id ? invoice.id.split('-')[0].toUpperCase() : "-", isAr);
  const matricule = localizeDigits(student?.matricule || "-", isAr);

  // Mention Affecté / Non affecté / Exonéré
  const rawAffecte = student?.affecte || invoice?.students?.affecte || '';
  const isExonere = Boolean(rawAffecte && (
    rawAffecte === 'Exonéré' ||
    rawAffecte === 'Exonere' ||
    String(rawAffecte).toLowerCase().includes('exonér') ||
    String(rawAffecte).toLowerCase().includes('favori') ||
    String(rawAffecte).toLowerCase().includes('prise en charge')
  ));
  const isAffecte = !isExonere && Boolean(rawAffecte && (
    rawAffecte === 'Affecté' ||
    (String(rawAffecte).toLowerCase().includes('affect') && !String(rawAffecte).toLowerCase().includes('non'))
  ));
  const affecteLabel = isAr
    ? (isExonere ? 'معفى (تكفّل)' : isAffecte ? 'موجّه (AFFECTÉ)' : 'غير موجّه (NON AFFECTÉ)')
    : (isExonere ? 'EXONÉRÉ (PRISE EN CHARGE)' : isAffecte ? 'AFFECTÉ' : 'NON AFFECTÉ');

  // Suppression de la mention "AFFECTÉ / NON AFFECTÉ" pour KADY COLLABORATEUR et les établissements sans affectation
  const usesAffectation = schoolUsesAffectation(schoolInfo);
  const isKadySchool =
    schoolInfo?.school_id === 'a340e59e-7465-4a76-b8f3-43b204e3411d' ||
    student?.school_id === 'a340e59e-7465-4a76-b8f3-43b204e3411d' ||
    invoice?.school_id === 'a340e59e-7465-4a76-b8f3-43b204e3411d' ||
    String(schoolInfo?.director_name || '').toUpperCase().includes('KADY') ||
    String(schoolInfo?.cashier_name || '').toUpperCase().includes('KADY') ||
    String(schoolInfo?.school_name || schoolInfo?.name || '').toUpperCase().includes('ECOLE CONFESSIONNELLE CHERIFLA');
  const showAffecteBadge = isExonere || (usesAffectation && !isKadySchool && schoolInfo?.show_affecte_receipt !== false);

  // Calculs financiers
  const scolarite = isExonere
    ? 0
    : (student?.tuition_fee !== null && student?.tuition_fee !== undefined && student?.tuition_fee !== ''
      ? Number(student.tuition_fee)
      : (isAffecte ? Number(student?.classes?.tuition_fee_affecte || 0) : Number(student?.classes?.tuition_fee || 0)));
  const versementScolarite = isExonere ? 0 : (invoice?.paid_amount !== undefined ? Number(invoice.paid_amount) : (Number(invoice?.amount) || 0));
  const totalDonneAuCaissier = isExonere
    ? 0
    : (isFirstInstallment && fraisAnnexesTotal > 0
      ? (invoice?.total_amount_given !== undefined ? Number(invoice.total_amount_given) : (versementScolarite + fraisAnnexesTotal))
      : versementScolarite);
  const reste = isExonere ? 0 : (studentReste !== undefined ? Number(studentReste) : 0);
  const totalPaid = isExonere ? 0 : Math.max(0, scolarite - reste);

  const paymentDate = formatDate(invoice?.paid_at || new Date().toISOString());
  const studentName = student ? `${student.first_name || ''} ${student.last_name || ''}`.trim().toUpperCase() : "NOM DE L'ÉLÈVE";
  const parentObj = student?.student_parents && student.student_parents.length > 0 ? student.student_parents[0].parents : null;
  const parentName = parentObj ? `${parentObj.first_name || ''} ${parentObj.last_name || ''}`.trim().toUpperCase() : (student?.parent_name ? String(student.parent_name).trim().toUpperCase() : "-");
  const isSoldé = isExonere || reste <= 0;
  // Calcul de la date du prochain rendez-vous / versement selon l'échéancier officiel (2ème versement: 30/11/2026, 3ème versement: 30/01/2027)
  let nextAppt = '';
  if (invoice?.next_appointment) {
    nextAppt = formatDate(invoice.next_appointment);
  } else if (installmentNum === 1) {
    nextAppt = localizeDigits('30/11/2026', isAr);
  } else if (installmentNum === 2) {
    nextAppt = localizeDigits('30/01/2027', isAr);
  } else if (!isSoldé) {
    nextAppt = localizeDigits('30/01/2027', isAr);
  }

  // Détermination intelligente du titre du caissier (Le Caissier / La Caissière / أمين الصندوق / أمينة الصندوق)
  const isMaleCashier = (() => {
    if (schoolInfo?.cashier_title) {
      return schoolInfo.cashier_title.toLowerCase().includes('caissier') && !schoolInfo.cashier_title.toLowerCase().includes('caissière');
    }
    const cashierName = (schoolInfo?.cashier_name || '').toLowerCase();
    if (cashierName.startsWith('mr') || cashierName.includes('monsieur') || cashierName.includes('m.') || cashierName.includes('alassane') || cashierName.includes('camara')) return true;
    const schoolNameStr = (schoolInfo?.school_name || schoolInfo?.name || '').toLowerCase();
    if (schoolNameStr.includes('راية') || schoolNameStr.includes('raya')) return true;
    return false;
  })();

  const cashierLabel = isAr
    ? (isMaleCashier ? 'أمين الصندوق' : 'أمينة الصندوق')
    : (isMaleCashier ? 'Le Caissier' : (schoolInfo?.cashier_title || 'La Caissière'));

  return (
    <div className="receipt-container" style={{
      width: '100%',
      maxWidth: '100%',
      margin: '0 auto',
      padding: '10px',
      backgroundColor: 'white',
      color: 'black',
      fontFamily: isAr ? "'Noto Naskh Arabic', 'Cairo', 'Tajawal', 'Amiri', sans-serif" : "'Inter', 'Noto Naskh Arabic', 'Cairo', 'Segoe UI', Tahoma, sans-serif",
      fontWeight: 'bold',
      fontSize: isAr ? '15px' : '14px',
    }} dir={isAr ? 'rtl' : 'ltr'}>
      <div style={{
        border: '2px solid black',
        padding: '5px',
        position: 'relative'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
          <div style={{ width: '100px', height: '85px', display: 'flex', alignItems: 'center', justifyContent: 'flex-start' }}>
            <img src={schoolInfo?.logo_url || '/logo-coran.jpg'} alt="Logo" style={{ width: '85px', height: '85px', objectFit: 'contain' }} />
          </div>
          <div style={{ textAlign: 'center', flex: 1, padding: '0 5px', lineHeight: '1.2' }}>
            <div style={{ fontSize: isAr ? '20px' : '16px', textTransform: 'uppercase', fontWeight: 'bold' }}>{schoolName}</div>
            <div style={{ fontSize: isAr ? '17px' : '14px', textTransform: 'uppercase', textDecoration: 'underline', margin: '2px 0' }}>
              {isAr ? `وصل تسديد ${getArabicOrdinal(installmentNum)} للمصاريف` : `Reçu de ${versementText} de Scolarité`}
            </div>
            <div style={{ fontSize: '12px' }}>{isAr ? 'الهاتف:' : 'CEL:'} {schoolPhone}</div>
          </div>
          <div style={{ minWidth: '110px', flexShrink: 0, display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-start', height: '85px' }}>
            {showAffecteBadge && (
              <span style={{
                border: '2px solid black',
                padding: '4px 10px',
                borderRadius: '4px',
                fontSize: isAr ? '13px' : '12px',
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.8px',
                backgroundColor: isAffecte ? '#eff6ff' : '#f8fafc',
                color: 'black',
                whiteSpace: 'nowrap',
                textAlign: 'center'
              }}>
                {affecteLabel}
              </span>
            )}
          </div>
        </div>

        {/* Row 1: Année Scolaire etc. */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', fontSize: isAr ? '14px' : '12px', flexDirection: isAr ? 'row-reverse' : 'row' }}>
          <div style={{ display: 'flex', gap: '8px', flexDirection: isAr ? 'row-reverse' : 'row' }}>
            <span>{isAr ? 'السنة الدراسية:' : 'Année Scolaire:'}</span>
            <span>{academicYear}</span>
          </div>
          <div>{isAr ? 'القسم:' : 'Classe:'} {classNameFr}</div>
        </div>

        {/* Rows wrapper for table layout for exact alignment */}
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', lineHeight: '1.2' }} dir={isAr ? 'rtl' : 'ltr'}>
          <tbody>
            <tr>
              <td style={{ textAlign: isAr ? 'left' : 'right', paddingLeft: isAr ? '5px' : '0', paddingRight: isAr ? '0' : '5px', paddingBottom: '2px' }}>{isAr ? 'رقم الوصل:' : 'Recus N°:'}</td>
              <td style={{ textAlign: isAr ? 'right' : 'left', paddingBottom: '2px' }}>{receiptNo}</td>
              <td style={{ textAlign: 'center', paddingBottom: '2px' }}></td>
              <td style={{ textAlign: isAr ? 'left' : 'right', paddingLeft: isAr ? '5px' : '0', paddingRight: isAr ? '0' : '5px', paddingBottom: '2px' }}>{isAr ? 'رقم التسجيل:' : 'Matricule:'}</td>
              <td style={{ textAlign: isAr ? 'right' : 'left', paddingBottom: '2px' }}>{matricule}</td>
            </tr>
            <tr>
              <td style={{ textAlign: isAr ? 'left' : 'right', paddingLeft: isAr ? '5px' : '0', paddingRight: isAr ? '0' : '5px', paddingBottom: '2px' }}>{isAr ? 'المصاريف:' : 'Scolarite:'}</td>
              <td style={{ textAlign: isAr ? 'right' : 'left', paddingBottom: '2px' }}>{formatCurrency(scolarite)}</td>
              <td style={{ textAlign: 'center', paddingBottom: '2px' }}></td>
              <td style={{ textAlign: isAr ? 'left' : 'right', paddingLeft: isAr ? '5px' : '0', paddingRight: isAr ? '0' : '5px', paddingBottom: '2px' }}>{isAr ? 'التلميذ(ة):' : 'Eleve:'}</td>
              <td style={{ textAlign: isAr ? 'right' : 'left', fontSize: '13px', paddingBottom: '2px' }} dir="rtl">{studentName}</td>
            </tr>
            <tr>
              <td style={{ textAlign: isAr ? 'left' : 'right', paddingLeft: isAr ? '5px' : '0', paddingRight: isAr ? '0' : '5px', paddingBottom: '2px' }}>{isAr ? `${getArabicOrdinal(installmentNum)}:` : versementLabel}</td>
              <td style={{ textAlign: isAr ? 'right' : 'left', paddingBottom: '2px' }}>{formatCurrency(versementScolarite)}</td>
              <td style={{ textAlign: 'center', paddingBottom: '2px' }}>{paymentDate}</td>
              <td style={{ textAlign: isAr ? 'left' : 'right', paddingLeft: isAr ? '5px' : '0', paddingRight: isAr ? '0' : '5px', paddingBottom: '2px' }}>{isAr ? 'ولي الأمر:' : 'Parent:'}</td>
              <td style={{ textAlign: isAr ? 'right' : 'left', fontSize: '13px', paddingBottom: '2px' }} dir="rtl">{parentName}</td>
            </tr>

            {/* LIGNE FRAIS ANNEXES & TOTAL REMIS AU CAISSIER : SUR LE 1ER REÇU UNIQUEMENT ! DISPARAÎT SUR LES AUTRES REÇUS */}
            {isFirstInstallment && fraisAnnexesTotal > 0 && (
              <tr style={{ background: '#f8fafc', borderTop: '1px dashed #cbd5e1', borderBottom: '1px dashed #cbd5e1' }}>
                <td style={{ textAlign: isAr ? 'left' : 'right', paddingLeft: isAr ? '5px' : '0', paddingRight: isAr ? '0' : '5px', paddingTop: '3px', paddingBottom: '3px', color: '#047857' }}>
                  {isAr ? 'رسوم الملحقات:' : 'Frais Annexes:'}
                </td>
                <td style={{ textAlign: isAr ? 'right' : 'left', paddingTop: '3px', paddingBottom: '3px', color: '#047857' }}>
                  {formatCurrency(fraisAnnexesTotal)}
                </td>
                <td style={{ textAlign: 'center', fontSize: '10px', color: '#64748b', paddingTop: '3px', paddingBottom: '3px' }}>
                  {isAr ? '(الملحقات)' : '(Inscr./Tenues)'}
                </td>
                <td style={{ textAlign: isAr ? 'left' : 'right', paddingLeft: isAr ? '5px' : '0', paddingRight: isAr ? '0' : '5px', paddingTop: '3px', paddingBottom: '3px', fontWeight: 'bold' }}>
                  {isAr ? 'المبلغ المسلم للصندوق:' : 'Total versé ce jour:'}
                </td>
                <td style={{ textAlign: isAr ? 'right' : 'left', fontWeight: 'bold', fontSize: '14px', color: '#1e40af', paddingTop: '3px', paddingBottom: '3px' }}>
                  {formatCurrency(totalDonneAuCaissier)}
                </td>
              </tr>
            )}

            <tr>
              <td style={{ textAlign: isAr ? 'left' : 'right', paddingLeft: isAr ? '5px' : '0', paddingRight: isAr ? '0' : '5px', paddingBottom: '2px' }}>{isAr ? 'إجمالي المصاريف المسددة:' : 'Total versé scolarité:'}</td>
              <td style={{ textAlign: isAr ? 'right' : 'left', paddingBottom: '2px' }}>{formatCurrency(totalPaid)}</td>
              <td style={{ textAlign: 'center', paddingBottom: '2px' }}></td>
              <td colSpan={2} style={{ textAlign: 'center', paddingTop: '4px', paddingBottom: '2px' }}>
                {isSoldé && <span>{isAr ? 'خالص' : 'Soldé'}</span>}
              </td>
            </tr>
            <tr>
              <td style={{ textAlign: isAr ? 'left' : 'right', paddingLeft: isAr ? '5px' : '0', paddingRight: isAr ? '0' : '5px', paddingBottom: '2px' }}>{isAr ? 'المتبقي من المصاريف:' : 'Reste scolarité:'}</td>
              <td style={{ textAlign: isAr ? 'right' : 'left', paddingBottom: '2px' }}>{formatCurrency(reste)}</td>
              <td style={{ textAlign: 'center', paddingBottom: '2px' }}></td>
              <td colSpan={2} style={{ textAlign: 'center', paddingTop: '8px' }}>
                <div style={{ textDecoration: 'underline' }}>{cashierLabel}</div>
                <div style={{ marginTop: '20px', fontWeight: 'bold' }}>{schoolInfo?.cashier_name || (isAr ? 'الإدارة / الصندوق' : "La Caisse")}</div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Footer */}
        <div style={{ marginTop: '8px', fontSize: '10px', textAlign: 'center' }}>
          {isSoldé
            ? (isAr ? 'شكراً لثقتكم!' : 'Merci de Votre confiance!')
            : (isAr ? `شكراً لثقتكم! موعدنا القادم يوم: ${nextAppt}` : `Merci de Votre confiance! Rendez Vous le: ${nextAppt}`)}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
        @media print {
          /* Hide main app layout entirely */
          .sidebar, .main-content, .sidebar-overlay {
            display: none !important;
          }
          
          /* Reset app container to auto height */
          html, body, #root, .app-container {
            height: auto !important;
            min-height: 0 !important;
            width: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: white !important;
            display: block !important;
          }
          
          /* Reset modal overlay */
          .modal-overlay, .modal-content {
            position: static !important;
            height: auto !important;
            width: auto !important;
            max-width: none !important;
            max-height: none !important;
            margin: 0 !important;
            padding: 0 !important;
            background: none !important;
            box-shadow: none !important;
            border: none !important;
            display: block !important;
            transform: none !important;
          }
          
          /* Hide headers and controls */
          .modal-header, .print-controls, .hide-print {
            display: none !important;
          }
          
          .receipt-preview-container-wrapper, .receipt-preview-printable {
            padding: 0 !important;
            margin: 0 !important;
            background: transparent !important;
            box-shadow: none !important;
            border: none !important;
            height: auto !important;
            overflow: visible !important;
          }
          
          .receipt-container { 
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            box-sizing: border-box !important;
            page-break-inside: avoid !important;
          }
        }
      `}} />
    </div>
  );
};
