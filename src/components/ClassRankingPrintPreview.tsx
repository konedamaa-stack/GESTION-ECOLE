import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import * as XLSX from 'xlsx';
import { toArDigits } from '../utils/arabicDigits';

interface ClassRankingPrintPreviewProps {
  classData: any;
  classes?: any[];
  students: any[];
  evaluations: any[];
  grades: any[];
  period: string;
  schoolInfo: any;
  classSubjects: any[];
  isLoadingGrades?: boolean;
  onChangeSelection?: (classId: string, period: string) => void;
  onClose: () => void;
}

type CellDisplayMode = 'both' | 'points' | 'notes';
type ScaleMode = 'auto' | '1' | '0.9' | '0.8' | '0.7';

export const ClassRankingPrintPreview: React.FC<ClassRankingPrintPreviewProps> = ({
  classData,
  classes = [],
  students = [],
  evaluations = [],
  grades = [],
  period,
  schoolInfo,
  classSubjects = [],
  isLoadingGrades = false,
  onChangeSelection,
  onClose,
}) => {
  const { i18n } = useTranslation();
  const isAppArabic = i18n.language.startsWith('ar');

  const [useArabic, setUseArabic] = useState<boolean>(isAppArabic);
  const [displayMode, setDisplayMode] = useState<CellDisplayMode>('both');
  const [pageOrientation, setPageOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [showMatricule, setShowMatricule] = useState<boolean>(false);
  const [scaleMode, setScaleMode] = useState<ScaleMode>('auto');

  useEffect(() => {
    setUseArabic(i18n.language.startsWith('ar'));
  }, [i18n.language]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const formatNum = (num: number | null | undefined, decimals: number = 2) => {
    if (num === null || num === undefined || isNaN(num)) return '-';
    const formatted = new Intl.NumberFormat(useArabic ? 'ar-EG' : 'fr-FR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num);
    return useArabic ? toArDigits(formatted) : formatted;
  };

  const formatPlainNum = (val: string | number | null | undefined) => {
    if (val === null || val === undefined || val === '') return '-';
    return useArabic ? toArDigits(String(val)) : String(val);
  };

  const approvedEvals = useMemo(() => {
    if (!classData?.id) return [];
    return (evaluations || []).filter(
      (e) =>
        e.class_id === classData.id &&
        e.period === period &&
        (!e.validation_status || e.validation_status === 'approved')
    );
  }, [evaluations, classData?.id, period]);

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(approvedEvals.map((e) => e.subject).filter(Boolean)));
    return unique.sort((a, b) => String(a).localeCompare(String(b), useArabic ? 'ar' : 'fr'));
  }, [approvedEvals, useArabic]);

  const getSubjectCoef = (subject: string): number => {
    const found = (classSubjects || []).find(
      (cs) => cs.class_id === classData?.id && cs.subject === subject
    );
    const val = found ? Number(found.coefficient) : 1;
    return !isNaN(val) && val > 0 ? val : 1;
  };

  const getMention = (avg: number | null) => {
    if (avg === null) return '-';
    if (useArabic) {
      if (avg >= 16) return 'ممتاز';
      if (avg >= 14) return 'جيد جداً';
      if (avg >= 12) return 'جيد';
      if (avg >= 10) return 'مقبول';
      if (avg >= 8) return 'غير كاف';
      if (avg >= 5) return 'ضعيف';
      return 'ضعيف جداً';
    }
    if (avg >= 16) return 'Très Bien';
    if (avg >= 14) return 'Bien';
    if (avg >= 12) return 'Assez Bien';
    if (avg >= 10) return 'Passable';
    if (avg >= 8) return 'Insuffisant';
    if (avg >= 5) return 'Faible';
    return 'Très Faible';
  };

  const getArabicPeriodName = (p: string) => {
    if (!p) return 'الفترة الأولى';
    if (p.includes('1er Trimestre')) return 'الفصل الأول';
    if (p.includes('2ème Trimestre')) return 'الفصل الثاني';
    if (p.includes('3ème Trimestre')) return 'الفصل الثالث';
    if (p.includes('1er Semestre')) return 'السداسي الأول';
    if (p.includes('2ème Semestre')) return 'السداسي الثاني';
    return p;
  };

  const { rankedRows, subjectMeta, classSummary } = useMemo(() => {
    const evalIds = new Set(approvedEvals.map((e) => e.id));
    const classGrades = (grades || []).filter((g) => evalIds.has(g.evaluation_id));

    const meta: Record<string, { coef: number; maxScore: number }> = {};
    subjects.forEach((subj) => {
      const subjEvals = approvedEvals.filter((e) => e.subject === subj);
      meta[subj] = {
        coef: getSubjectCoef(subj),
        maxScore: Number(subjEvals[0]?.max_score) || 20,
      };
    });

    const rawRows = (students || []).map((st) => {
      const subjectDetails: Record<
        string,
        { avg: number; avg20: number; points: number; points20: number; coef: number; maxScore: number }
      > = {};

      let totalWeightedScore = 0;
      let totalSubjectCoefs = 0;
      let totalRawPoints = 0;
      let totalPossiblePoints = 0;

      subjects.forEach((subj) => {
        const subjEvals = approvedEvals.filter((e) => e.subject === subj);
        const subjEvalIds = new Set(subjEvals.map((e) => e.id));
        const { coef, maxScore } = meta[subj];

        const stuGrades = classGrades.filter(
          (g) => g.student_id === st.id && subjEvalIds.has(g.evaluation_id) && g.score !== null && g.score !== undefined
        );

        if (stuGrades.length > 0) {
          const sumNorm = stuGrades.reduce((acc, curr) => {
            const ev = subjEvals.find((e) => e.id === curr.evaluation_id);
            const evMax = Number(ev?.max_score) || 20;
            return acc + (Number(curr.score) / evMax) * maxScore;
          }, 0);

          const avg = sumNorm / stuGrades.length;
          const avg20 = (avg / maxScore) * 20;
          const points = avg * coef;
          const points20 = avg20 * coef;

          subjectDetails[subj] = {
            avg,
            avg20,
            points,
            points20,
            coef,
            maxScore,
          };

          totalWeightedScore += points20;
          totalSubjectCoefs += coef;
          totalRawPoints += points;
          totalPossiblePoints += maxScore * coef;
        }
      });

      const hasGrades = totalSubjectCoefs > 0;
      const generalAverage = hasGrades ? totalWeightedScore / totalSubjectCoefs : null;

      return {
        student: st,
        subjectDetails,
        totalWeightedScore,
        totalSubjectCoefs,
        totalRawPoints,
        totalPossiblePoints,
        hasGrades,
        generalAverage,
        rank: 0,
        isExAequo: false,
      };
    });

    rawRows.sort((a, b) => {
      if (a.hasGrades && !b.hasGrades) return -1;
      if (!a.hasGrades && b.hasGrades) return 1;
      if (a.hasGrades && b.hasGrades) {
        const diff = (b.generalAverage ?? 0) - (a.generalAverage ?? 0);
        if (Math.abs(diff) > 0.0001) return diff;
      }
      const nameA = `${a.student.first_name || ''} ${a.student.last_name || ''}`.trim();
      const nameB = `${b.student.first_name || ''} ${b.student.last_name || ''}`.trim();
      return nameA.localeCompare(nameB, 'fr');
    });

    let gradedCount = 0;
    rawRows.forEach((row, idx) => {
      if (!row.hasGrades) {
        row.rank = 0;
        return;
      }
      gradedCount++;
      if (
        idx > 0 &&
        rawRows[idx - 1].hasGrades &&
        Math.abs((row.generalAverage ?? 0) - (rawRows[idx - 1].generalAverage ?? 0)) < 0.005
      ) {
        row.rank = rawRows[idx - 1].rank;
        row.isExAequo = true;
        rawRows[idx - 1].isExAequo = true;
      } else {
        row.rank = idx + 1;
      }
    });

    const gradedRows = rawRows.filter((r) => r.hasGrades && r.generalAverage !== null);
    const avgClass =
      gradedRows.length > 0
        ? gradedRows.reduce((s, r) => s + (r.generalAverage || 0), 0) / gradedRows.length
        : 0;
    const maxAvg = gradedRows.length > 0 ? gradedRows[0].generalAverage || 0 : 0;
    const minAvg = gradedRows.length > 0 ? gradedRows[gradedRows.length - 1].generalAverage || 0 : 0;
    const passingCount = gradedRows.filter((r) => (r.generalAverage || 0) >= 10).length;
    const passRate = gradedRows.length > 0 ? Math.round((passingCount / gradedRows.length) * 100) : 0;

    const subjectAverages: Record<string, { avgNote: number | null; avgPoints: number | null }> = {};
    subjects.forEach((subj) => {
      const vals = rawRows.map((r) => r.subjectDetails[subj]).filter(Boolean);
      if (vals.length > 0) {
        subjectAverages[subj] = {
          avgNote: vals.reduce((s, v) => s + v.avg, 0) / vals.length,
          avgPoints: vals.reduce((s, v) => s + v.points20, 0) / vals.length,
        };
      } else {
        subjectAverages[subj] = { avgNote: null, avgPoints: null };
      }
    });

    return {
      rankedRows: rawRows,
      subjectMeta: meta,
      classSummary: {
        totalStudents: rawRows.length,
        gradedCount,
        avgClass,
        maxAvg,
        minAvg,
        passingCount,
        passRate,
        subjectAverages,
      },
    };
  }, [approvedEvals, grades, students, subjects, classSubjects, classData?.id]);

  const formatRank = (rank: number, isExAequo: boolean) => {
    if (!rank || rank <= 0) return '-';
    if (useArabic) {
      const arRank = toArDigits(rank);
      return isExAequo ? `${arRank} م` : arRank;
    }
    const base = rank === 1 ? '1er' : `${rank}e`;
    return isExAequo ? `${base} ex` : base;
  };

  const handleExportExcel = () => {
    const excelRows = rankedRows.map((row) => {
      const st = row.student;
      const studentName = useArabic && (st.first_name_ar || st.last_name_ar)
        ? `${st.first_name_ar || ''} ${st.last_name_ar || ''}`.trim()
        : `${(st.first_name || '').toUpperCase()} ${(st.last_name || '').toUpperCase()}`.trim();

      const base: Record<string, any> = {
        [useArabic ? 'الرتبة' : 'Rang']: row.hasGrades ? formatRank(row.rank, row.isExAequo) : '-',
        [useArabic ? 'رقم التسجيل' : 'Matricule']: formatPlainNum(st.matricule || ''),
        [useArabic ? 'الاسم واللقب' : 'Nom & Prénom(s)']: studentName,
      };

      subjects.forEach((subj) => {
        const d = row.subjectDetails[subj];
        const coef = subjectMeta[subj]?.coef || 1;
        if (displayMode === 'notes') {
          base[`${subj} (/${subjectMeta[subj]?.maxScore || 20})`] = d ? Number(d.avg.toFixed(2)) : '-';
        } else if (displayMode === 'points') {
          base[`${subj} (Pts x${coef})`] = d ? Number(d.points20.toFixed(2)) : '-';
        } else {
          base[`${subj} (Note)`] = d ? Number(d.avg.toFixed(2)) : '-';
          base[`${subj} (Pts x${coef})`] = d ? Number(d.points20.toFixed(2)) : '-';
        }
      });

      base[useArabic ? 'مجموع النقاط' : 'Total Points'] = row.hasGrades ? Number(row.totalWeightedScore.toFixed(2)) : '-';
      base[useArabic ? 'مجموع المعاملات' : 'Total Coefs'] = row.hasGrades ? row.totalSubjectCoefs : '-';
      base[useArabic ? 'المعدل (/20)' : 'Moyenne (/20)'] = row.hasGrades && row.generalAverage !== null ? Number(row.generalAverage.toFixed(2)) : '-';
      base[useArabic ? 'التقدير' : 'Mention'] = getMention(row.generalAverage);
      return base;
    });

    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Classement');
    const safeClass = (classData?.name || 'Classe').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safePeriod = (period || 'Periode').replace(/[^a-zA-Z0-9_-]/g, '_');
    XLSX.writeFile(workbook, `Classement_${safeClass}_${safePeriod}.xlsx`);
  };

  const shortSubjectLabel = (subj: string) => {
    const map: Record<string, string> = {
      Mathématiques: 'Maths',
      'Histoire-Géographie': 'Hist-Géo',
      'Physique-Chimie': 'Phys-Chim',
      Philosophie: 'Philo',
      Informatique: 'Info',
      'Éducation Musicale': 'Éd. Mus.',
      'Arts Plastiques': 'Arts Pl.',
      'Éducation Civique': 'EDHC',
      'قواعد الإملاء': 'الإملاء',
      'حفظ القرآن': 'الحفظ',
      'حفظ القرآن الكريم': 'الحفظ',
      'ترتيل القرآن': 'الترتيل',
      'تفسير القرآن': 'التفسير',
      'أصول التفسير': 'أصول التفسير',
      'مصطلح الحديث': 'المصطلح',
      'أصول الفقه': 'أصول الفقه',
      'الأديان الفرق': 'الأديان',
      'النصوص والأدب': 'النصوص',
      'الإنشاء والمطالعة': 'الإنشاء',
      'طرق التدريس': 'التدريس',
      'السيرة النبوية': 'السيرة',
    };
    return map[subj] || subj;
  };

  // Automatic compactness calculation based on number of subjects so ALL columns fit without overflow
  const subCount = subjects.length;
  const computedZoom = useMemo(() => {
    if (scaleMode !== 'auto') return Number(scaleMode);
    if (subCount >= 16) return 0.78;
    if (subCount >= 12) return 0.85;
    if (subCount >= 9) return 0.92;
    return 1;
  }, [scaleMode, subCount]);

  const screenFontSize = subCount >= 15 ? '9.5px' : subCount >= 11 ? '10.5px' : subCount >= 7 ? '11.5px' : '12.5px';
  const printFontSize = subCount >= 15 ? '6.8px' : subCount >= 11 ? '7.8px' : subCount >= 7 ? '8.5px' : '9.5px';

  // Fixed column widths in percentage/px so total fits 100% cleanly on A4 Landscape & Laptop
  const fixedRankPct = subCount >= 12 ? 3.5 : 4.5;
  const fixedMatPct = showMatricule ? (subCount >= 12 ? 5.5 : 7) : 0;
  const fixedNamePct = subCount >= 14 ? 12 : subCount >= 10 ? 14 : 17;
  const fixedTotalPct = subCount >= 12 ? 4.8 : 6;
  const fixedAvgPct = subCount >= 12 ? 4.8 : 6;
  const fixedMentionPct = subCount >= 12 ? 6.2 : 8;
  const usedPct = fixedRankPct + fixedMatPct + fixedNamePct + fixedTotalPct + fixedAvgPct + fixedMentionPct;
  const perSubjectPct = subCount > 0 ? (100 - usedPct) / subCount : 0;

  const modalContent = (
    <div
      id="class-ranking-print-modal"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: '#f8fafc',
        zIndex: 99999,
        overflowY: 'auto',
        padding: '12px',
        color: '#0f172a',
        fontFamily: useArabic ? '"Noto Naskh Arabic", "Cairo", "Tajawal", sans-serif' : '"Inter", "Segoe UI", sans-serif',
      }}
    >
      <style>{`
        @page {
          size: A4 ${pageOrientation};
          margin: 4mm;
        }
        .ranking-table {
          width: 100%;
          table-layout: fixed;
          border-collapse: collapse;
        }
        .ranking-table th, .ranking-table td {
          box-sizing: border-box;
          overflow-wrap: break-word;
        }
        @media print {
          html, body {
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
          body * {
            visibility: hidden !important;
          }
          #class-ranking-print-modal, #class-ranking-print-modal * {
            visibility: visible !important;
          }
          #class-ranking-print-modal {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            height: auto !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
            overflow: visible !important;
            box-shadow: none !important;
          }
          .ranking-print-document {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 2mm !important;
            box-shadow: none !important;
            border: none !important;
          }
          .ranking-table-wrapper {
            overflow: visible !important;
            zoom: 1 !important;
          }
          .ranking-table {
            width: 100% !important;
            max-width: 100% !important;
            table-layout: fixed !important;
            page-break-inside: auto;
          }
          .ranking-table tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }
          .ranking-table thead {
            display: table-header-group;
          }
          .ranking-table tfoot {
            display: table-footer-group;
          }
          .ranking-table th, .ranking-table td {
            padding: 2px 1.5px !important;
            font-size: ${printFontSize} !important;
            white-space: normal !important;
            word-break: break-word !important;
          }
        }
      `}</style>

      {/* Toolbar */}
      <div
        className="no-print"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 1000,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
          background: '#ffffff',
          padding: '10px 14px',
          borderRadius: '10px',
          marginBottom: '12px',
          border: '1px solid #bfdbfe',
          boxShadow: '0 4px 14px rgba(37, 99, 235, 0.08)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '1.3rem' }}>🏆</span>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#1e3a8a' }}>
              {useArabic ? 'ترتيب التلاميذ حسب المعدل ونقاط المواد' : 'Classement des Élèves par Rang & Points'}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
              {classData?.name || '-'} • {useArabic ? getArabicPeriodName(period) : period} • {formatPlainNum(rankedRows.length)} {useArabic ? 'تلميذ' : 'élève(s)'}
            </div>
          </div>
        </div>

        {/* Selectors */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {classes.length > 0 && onChangeSelection && (
            <select
              value={classData?.id || ''}
              onChange={(e) => onChangeSelection(e.target.value, period)}
              style={{
                padding: '5px 8px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '0.8rem',
                fontWeight: 600,
                background: '#f8fafc',
                color: '#0f172a',
              }}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          {onChangeSelection && (
            <select
              value={period}
              onChange={(e) => onChangeSelection(classData?.id, e.target.value)}
              style={{
                padding: '5px 8px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '0.8rem',
                fontWeight: 600,
                background: '#f8fafc',
                color: '#0f172a',
              }}
            >
              <option value="1er Trimestre">{useArabic ? 'الفصل الأول' : '1er Trimestre'}</option>
              <option value="2ème Trimestre">{useArabic ? 'الفصل الثاني' : '2ème Trimestre'}</option>
              <option value="3ème Trimestre">{useArabic ? 'الفصل الثالث' : '3ème Trimestre'}</option>
              <option value="1er Semestre">{useArabic ? 'السداسي الأول' : '1er Semestre'}</option>
              <option value="2ème Semestre">{useArabic ? 'السداسي الثاني' : '2ème Semestre'}</option>
            </select>
          )}

          {/* Display Mode Switch */}
          <div
            style={{
              display: 'flex',
              background: '#f1f5f9',
              padding: '2px',
              borderRadius: '7px',
              border: '1px solid #cbd5e1',
            }}
          >
            {[
              { id: 'both', label: useArabic ? 'النقاط + المعدل' : 'Points + Note' },
              { id: 'points', label: useArabic ? 'النقاط فقط' : 'Points seuls' },
              { id: 'notes', label: useArabic ? 'المعدلات' : 'Notes (/20)' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setDisplayMode(m.id as CellDisplayMode)}
                style={{
                  padding: '4px 8px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  borderRadius: '5px',
                  border: 'none',
                  cursor: 'pointer',
                  background: displayMode === m.id ? '#2563eb' : 'transparent',
                  color: displayMode === m.id ? '#ffffff' : '#475569',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Scale / Zoom selector */}
          <select
            value={scaleMode}
            onChange={(e) => setScaleMode(e.target.value as ScaleMode)}
            title="Taille d'affichage"
            style={{
              padding: '5px 7px',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              fontSize: '0.76rem',
              fontWeight: 600,
              background: '#ffffff',
              color: '#334155',
            }}
          >
            <option value="auto">Taille: Auto</option>
            <option value="1">100%</option>
            <option value="0.9">90%</option>
            <option value="0.8">80%</option>
            <option value="0.7">70%</option>
          </select>

          {/* Arabic / French + Arabic digits toggle */}
          <button
            type="button"
            onClick={() => setUseArabic((v) => !v)}
            style={{
              padding: '5px 9px',
              fontSize: '0.76rem',
              fontWeight: 700,
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              background: useArabic ? '#ecfdf5' : '#ffffff',
              color: useArabic ? '#047857' : '#334155',
              cursor: 'pointer',
            }}
          >
            {useArabic ? '🇸🇦 عربي (١٢٣)' : '🇫🇷 Français (123)'}
          </button>

          <button
            type="button"
            onClick={() => setShowMatricule((v) => !v)}
            style={{
              padding: '5px 8px',
              fontSize: '0.76rem',
              fontWeight: 600,
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              background: showMatricule ? '#eff6ff' : '#ffffff',
              color: showMatricule ? '#1d4ed8' : '#475569',
              cursor: 'pointer',
            }}
          >
            {showMatricule ? '✓ Mat.' : 'Mat.'}
          </button>

          <button
            type="button"
            onClick={() => setPageOrientation((o) => (o === 'landscape' ? 'portrait' : 'landscape'))}
            style={{
              padding: '5px 8px',
              fontSize: '0.76rem',
              fontWeight: 600,
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            📄 {pageOrientation === 'landscape' ? 'Paysage' : 'Portrait'}
          </button>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            onClick={handleExportExcel}
            style={{
              padding: '6px 11px',
              borderRadius: '7px',
              border: '1px solid #10b981',
              background: '#ecfdf5',
              color: '#047857',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            📊 Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              padding: '6px 13px',
              borderRadius: '7px',
              border: 'none',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(37, 99, 235, 0.3)',
            }}
          >
            🖨️ {useArabic ? 'طباعة' : 'Imprimer'}
          </button>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '6px 10px',
              borderRadius: '7px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              fontWeight: 600,
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            ✕ {useArabic ? 'إغلاق' : 'Fermer'}
          </button>
        </div>
      </div>

      {/* Printable Document */}
      <div
        className="ranking-print-document"
        dir={useArabic ? 'rtl' : 'ltr'}
        style={{
          width: '100%',
          maxWidth: pageOrientation === 'landscape' ? '100%' : '900px',
          margin: '0 auto',
          background: '#ffffff',
          padding: '14px 16px',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.06)',
          boxSizing: 'border-box',
        }}
      >
        {/* School Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid #1e3a8a',
            paddingBottom: '8px',
            marginBottom: '10px',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {schoolInfo?.logo_url ? (
              <img
                src={schoolInfo.logo_url}
                alt="Logo"
                style={{ width: '48px', height: '48px', objectFit: 'contain', borderRadius: '6px' }}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/logo-coran.jpg';
                }}
              />
            ) : (
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  background: '#eff6ff',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.3rem',
                }}
              >
                🏫
              </div>
            )}
            <div>
              <h1 style={{ margin: '0 0 2px 0', fontSize: '1rem', fontWeight: 900, color: '#0f172a', textTransform: 'uppercase' }}>
                {useArabic
                  ? (schoolInfo?.school_name_ar || schoolInfo?.school_name || schoolInfo?.name || 'المؤسسة التعليمية')
                  : (schoolInfo?.school_name || schoolInfo?.name || 'ÉTABLISSEMENT SCOLAIRE')}
              </h1>
              <div style={{ fontSize: '0.74rem', color: '#475569' }}>
                {schoolInfo?.address ? `${schoolInfo.address}` : ''}
                {schoolInfo?.phone ? ` • ${useArabic ? 'الهاتف' : 'Tél'} : ${formatPlainNum(schoolInfo.phone)}` : ''}
              </div>
            </div>
          </div>

          <div style={{ textAlign: useArabic ? 'left' : 'right' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>
              {useArabic ? 'السنة الدراسية :' : 'Année Scolaire :'}{' '}
              {formatPlainNum(schoolInfo?.academic_year || `${new Date().getFullYear()} - ${new Date().getFullYear() + 1}`)}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
              {useArabic ? 'بتاريخ :' : 'Édité le'} {formatPlainNum(new Date().toLocaleDateString('fr-FR'))}
            </div>
          </div>
        </div>

        {/* Title Banner */}
        <div
          style={{
            background: '#eff6ff',
            border: '1px solid #93c5fd',
            borderRadius: '6px',
            padding: '7px 12px',
            marginBottom: '10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div>
            <div style={{ fontSize: '0.92rem', fontWeight: 900, color: '#1e3a8a', textTransform: 'uppercase' }}>
              {useArabic
                ? 'كشف ترتيب التلاميذ حسب المعدل والنقاط في كل مادة'
                : 'LISTE DES ÉLÈVES PAR ORDRE DE RANG & POINTS PAR MATIÈRE'}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#1d4ed8', fontWeight: 700, marginTop: '1px' }}>
              {useArabic ? 'القسم :' : 'Classe :'} {classData?.name || '-'} • {useArabic ? 'الفترة :' : 'Période :'} {useArabic ? getArabicPeriodName(period) : period}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', fontSize: '0.74rem', color: '#1e293b' }}>
            <span>
              {useArabic ? 'العدد :' : 'Effectif :'} <strong>{formatPlainNum(classSummary.totalStudents)}</strong>
            </span>
            <span>
              {useArabic ? 'معدل القسم :' : 'Moy. Classe :'}{' '}
              <strong>{classSummary.gradedCount > 0 ? formatNum(classSummary.avgClass) : '-'} / {formatPlainNum(20)}</strong>
            </span>
            <span>
              {useArabic ? 'أعلى معدل :' : 'Max :'}{' '}
              <strong style={{ color: '#047857' }}>{classSummary.gradedCount > 0 ? formatNum(classSummary.maxAvg) : '-'}</strong>
            </span>
            <span>
              {useArabic ? 'أدنى معدل :' : 'Min :'}{' '}
              <strong style={{ color: '#dc2626' }}>{classSummary.gradedCount > 0 ? formatNum(classSummary.minAvg) : '-'}</strong>
            </span>
            <span>
              {useArabic ? 'الناجحون :' : 'Admis :'}{' '}
              <strong>
                {formatPlainNum(classSummary.passingCount)}/{formatPlainNum(classSummary.gradedCount)} ({formatPlainNum(classSummary.passRate)}%)
              </strong>
            </span>
          </div>
        </div>

        {isLoadingGrades ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b', fontWeight: 600 }}>
            {useArabic ? 'جاري تحميل النقاط وحساب الترتيب...' : 'Chargement des notes et calcul des rangs en cours...'}
          </div>
        ) : rankedRows.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
            {useArabic ? 'لا يوجد تلاميذ في هذا القسم.' : 'Aucun élève trouvé dans cette classe.'}
          </div>
        ) : (
          <div
            className="ranking-table-wrapper"
            style={{
              width: '100%',
              overflow: 'hidden',
              zoom: computedZoom,
            }}
          >
            <table
              className="ranking-table"
              style={{
                width: '100%',
                tableLayout: 'fixed',
                borderCollapse: 'collapse',
                fontSize: screenFontSize,
                border: '1.5px solid #94a3b8',
              }}
            >
              <colgroup>
                <col style={{ width: `${fixedRankPct}%` }} />
                {showMatricule && <col style={{ width: `${fixedMatPct}%` }} />}
                <col style={{ width: `${fixedNamePct}%` }} />
                {subjects.map((subj) => (
                  <col key={subj} style={{ width: `${perSubjectPct}%` }} />
                ))}
                <col style={{ width: `${fixedTotalPct}%` }} />
                <col style={{ width: `${fixedAvgPct}%` }} />
                <col style={{ width: `${fixedMentionPct}%` }} />
              </colgroup>

              <thead>
                <tr style={{ background: '#1e3a8a', color: '#ffffff' }}>
                  <th style={{ padding: '4px 2px', border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 800 }}>
                    {useArabic ? 'الرتبة' : 'Rang'}
                  </th>
                  {showMatricule && (
                    <th style={{ padding: '4px 2px', border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 800 }}>
                      {useArabic ? 'الرقم' : 'Mat.'}
                    </th>
                  )}
                  <th style={{ padding: '4px 4px', border: '1px solid #cbd5e1', textAlign: useArabic ? 'right' : 'left', fontWeight: 800 }}>
                    {useArabic ? 'الاسم واللقب' : 'Nom & Prénom(s)'}
                  </th>

                  {subjects.map((subj) => {
                    const coef = subjectMeta[subj]?.coef || 1;
                    return (
                      <th
                        key={subj}
                        title={`${subj} (Coef. ${coef})`}
                        style={{
                          padding: '3px 1px',
                          border: '1px solid #cbd5e1',
                          textAlign: 'center',
                          lineHeight: 1.1,
                          whiteSpace: 'normal',
                          wordBreak: 'break-word',
                        }}
                      >
                        <div style={{ fontWeight: 800, fontSize: subCount >= 14 ? '0.88em' : '0.95em' }}>
                          {shortSubjectLabel(subj)}
                        </div>
                        <div style={{ fontSize: '0.78em', fontWeight: 500, opacity: 0.9 }}>
                          {useArabic ? `م.${formatPlainNum(coef)}` : `x${coef}`}
                        </div>
                      </th>
                    );
                  })}

                  <th style={{ padding: '4px 2px', border: '1px solid #cbd5e1', textAlign: 'center', background: '#1e40af', fontWeight: 800 }}>
                    {useArabic ? 'المجموع' : 'Total'}
                  </th>
                  <th style={{ padding: '4px 2px', border: '1px solid #cbd5e1', textAlign: 'center', background: '#0f172a', fontWeight: 800 }}>
                    {useArabic ? 'المعدل' : 'Moy.'}
                  </th>
                  <th style={{ padding: '4px 2px', border: '1px solid #cbd5e1', textAlign: 'center', background: '#172554', fontWeight: 800 }}>
                    {useArabic ? 'التقدير' : 'Mention'}
                  </th>
                </tr>
              </thead>

              <tbody>
                {rankedRows.map((row, idx) => {
                  const st = row.student;
                  const isPassing = (row.generalAverage ?? 0) >= 10;
                  const fullName = useArabic && (st.first_name_ar || st.last_name_ar)
                    ? `${st.first_name_ar || ''} ${st.last_name_ar || ''}`.trim()
                    : `${(st.first_name || '').toUpperCase()} ${(st.last_name || '').toUpperCase()}`.trim();
                  const rowBg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';

                  return (
                    <tr key={st.id} style={{ background: rowBg }}>
                      <td
                        style={{
                          padding: '3px 1px',
                          border: '1px solid #cbd5e1',
                          textAlign: 'center',
                          fontWeight: 800,
                          color: row.rank === 1 ? '#b45309' : row.rank === 2 ? '#334155' : row.rank === 3 ? '#9a3412' : '#0f172a',
                          background: row.rank === 1 ? '#fef3c7' : row.rank === 2 ? '#f1f5f9' : row.rank === 3 ? '#ffedd5' : undefined,
                        }}
                      >
                        {row.hasGrades ? formatRank(row.rank, row.isExAequo) : '-'}
                      </td>

                      {showMatricule && (
                        <td style={{ padding: '3px 2px', border: '1px solid #cbd5e1', fontFamily: 'monospace', fontSize: '0.88em', textAlign: 'center' }}>
                          {formatPlainNum(st.matricule || '-')}
                        </td>
                      )}

                      <td
                        style={{
                          padding: '3px 4px',
                          border: '1px solid #cbd5e1',
                          fontWeight: 700,
                          color: '#0f172a',
                          whiteSpace: 'normal',
                          wordBreak: 'break-word',
                          lineHeight: 1.15,
                        }}
                      >
                        {fullName}
                      </td>

                      {subjects.map((subj) => {
                        const d = row.subjectDetails[subj];
                        if (!d) {
                          return (
                            <td key={subj} style={{ padding: '3px 1px', border: '1px solid #cbd5e1', textAlign: 'center', color: '#94a3b8' }}>
                              -
                            </td>
                          );
                        }

                        const isSubjLow = d.avg20 < 10;
                        return (
                          <td
                            key={subj}
                            style={{
                              padding: '2px 1px',
                              border: '1px solid #cbd5e1',
                              textAlign: 'center',
                              lineHeight: 1.1,
                            }}
                          >
                            {displayMode === 'notes' && (
                              <span style={{ fontWeight: 700, color: isSubjLow ? '#b91c1c' : '#0f172a' }}>
                                {formatNum(d.avg, 1)}
                              </span>
                            )}
                            {displayMode === 'points' && (
                              <span style={{ fontWeight: 700, color: isSubjLow ? '#b91c1c' : '#0f172a' }}>
                                {formatNum(d.points20, 1)}
                              </span>
                            )}
                            {displayMode === 'both' && (
                              <div>
                                <div style={{ fontWeight: 800, color: isSubjLow ? '#b91c1c' : '#0f172a' }}>
                                  {formatNum(d.points20, 1)}
                                </div>
                                {d.coef !== 1 && (
                                  <div style={{ fontSize: '0.8em', color: '#64748b' }}>
                                    ({formatNum(d.avg, 1)})
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}

                      <td
                        style={{
                          padding: '3px 2px',
                          border: '1px solid #cbd5e1',
                          textAlign: 'center',
                          fontWeight: 800,
                          background: '#eff6ff',
                          color: '#1e3a8a',
                        }}
                      >
                        {row.hasGrades ? formatNum(row.totalWeightedScore, 1) : '-'}
                      </td>

                      <td
                        style={{
                          padding: '3px 2px',
                          border: '1px solid #cbd5e1',
                          textAlign: 'center',
                          fontWeight: 900,
                          background: row.hasGrades ? (isPassing ? '#ecfdf5' : '#fef2f2') : '#f8fafc',
                          color: row.hasGrades ? (isPassing ? '#047857' : '#dc2626') : '#94a3b8',
                        }}
                      >
                        {row.hasGrades && row.generalAverage !== null ? formatNum(row.generalAverage, 2) : '-'}
                      </td>

                      <td
                        style={{
                          padding: '3px 2px',
                          border: '1px solid #cbd5e1',
                          textAlign: 'center',
                          fontSize: '0.88em',
                          fontWeight: 700,
                          color: row.hasGrades ? (isPassing ? '#065f46' : '#991b1b') : '#64748b',
                        }}
                      >
                        {getMention(row.generalAverage)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              <tfoot>
                <tr style={{ background: '#f1f5f9', borderTop: '2px solid #64748b', fontWeight: 800 }}>
                  <td colSpan={showMatricule ? 3 : 2} style={{ padding: '4px 5px', border: '1px solid #cbd5e1', textAlign: useArabic ? 'left' : 'right' }}>
                    {useArabic ? 'معدل القسم :' : 'Moy. Classe :'}
                  </td>
                  {subjects.map((subj) => {
                    const sa = classSummary.subjectAverages[subj];
                    const val = displayMode === 'notes' ? sa?.avgNote : sa?.avgPoints;
                    return (
                      <td key={subj} style={{ padding: '4px 1px', border: '1px solid #cbd5e1', textAlign: 'center', color: '#1e3a8a' }}>
                        {val !== null && val !== undefined ? formatNum(val, 1) : '-'}
                      </td>
                    );
                  })}
                  <td style={{ padding: '4px 2px', border: '1px solid #cbd5e1', textAlign: 'center', color: '#1e3a8a' }}>
                    -
                  </td>
                  <td style={{ padding: '4px 2px', border: '1px solid #cbd5e1', textAlign: 'center', background: '#dbeafe', color: '#1e3a8a' }}>
                    {classSummary.gradedCount > 0 ? formatNum(classSummary.avgClass, 2) : '-'}
                  </td>
                  <td style={{ padding: '4px 2px', border: '1px solid #cbd5e1', textAlign: 'center', fontSize: '0.85em' }}>
                    {formatPlainNum(classSummary.passRate)}%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Legend & Signatures */}
        <div
          style={{
            marginTop: '8px',
            fontSize: '0.7rem',
            color: '#64748b',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <span>
            {useArabic
              ? (displayMode === 'both'
                  ? 'ملاحظة : الرقم البارز في كل مادة يمثل النقاط المحصل عليها (المعدل × المعامل) والرقم بين قوسين يمثل المعدل من ٢٠.'
                  : displayMode === 'points'
                  ? 'ملاحظة : الأرقام في المواد تمثل النقاط المرجحة (المعدل × المعامل).'
                  : 'ملاحظة : الأرقام في المواد تمثل المعدل من ٢٠.')
              : (displayMode === 'both'
                  ? 'Note : Dans chaque matière, le chiffre en gras indique les points (Note × Coef.) et celui entre parenthèses la note sur 20.'
                  : displayMode === 'points'
                  ? 'Note : Les valeurs par matière indiquent les points pondérés (Note × Coefficient).'
                  : 'Note : Les valeurs par matière indiquent la moyenne sur 20.')}
          </span>
          <span>
            {formatPlainNum(subjects.length)} {useArabic ? 'مادة مقيمة' : 'matière(s)'}
          </span>
        </div>

        <div
          style={{
            marginTop: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            paddingTop: '10px',
            borderTop: '1px solid #cbd5e1',
          }}
        >
          <div style={{ textAlign: 'center', width: '200px' }}>
            <div style={{ fontWeight: 700, fontSize: '0.82rem', marginBottom: '36px' }}>
              {useArabic ? 'مدير الدراسات' : 'Le Directeur des Études'}
            </div>
            <div style={{ borderTop: '1px dashed #64748b', paddingTop: '4px', fontSize: '0.7rem', color: '#64748b' }}>
              {schoolInfo?.studies_director_name || (useArabic ? 'التوقيع' : 'Signature')}
            </div>
          </div>

          <div style={{ textAlign: 'center', width: '200px' }}>
            <div style={{ fontWeight: 700, fontSize: '0.82rem', marginBottom: '36px' }}>
              {useArabic ? 'مدير المؤسسة' : "Le Chef d'Établissement"}
            </div>
            <div style={{ borderTop: '1px dashed #64748b', paddingTop: '4px', fontSize: '0.7rem', color: '#64748b' }}>
              {schoolInfo?.principal_name || schoolInfo?.director_name || (useArabic ? 'التوقيع والختم' : 'Signature & Cachet')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
