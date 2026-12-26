import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import * as XLSX from 'xlsx';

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
  const isAr = i18n.language.startsWith('ar');

  const [displayMode, setDisplayMode] = useState<CellDisplayMode>('both');
  const [pageOrientation, setPageOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [showMatricule, setShowMatricule] = useState<boolean>(false);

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
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num);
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
    return unique.sort((a, b) => String(a).localeCompare(String(b), 'fr'));
  }, [approvedEvals]);

  const getSubjectCoef = (subject: string): number => {
    const found = (classSubjects || []).find(
      (cs) => cs.class_id === classData?.id && cs.subject === subject
    );
    const val = found ? Number(found.coefficient) : 1;
    return !isNaN(val) && val > 0 ? val : 1;
  };

  const getMention = (avg: number | null) => {
    if (avg === null) return '-';
    if (avg >= 16) return 'Très Bien';
    if (avg >= 14) return 'Bien';
    if (avg >= 12) return 'Assez Bien';
    if (avg >= 10) return 'Passable';
    if (avg >= 8) return 'Insuffisant';
    if (avg >= 5) return 'Faible';
    return 'Très Faible';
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
    const base = rank === 1 ? '1er' : `${rank}ème`;
    return isExAequo ? `${base} ex` : base;
  };

  const handleExportExcel = () => {
    const excelRows = rankedRows.map((row) => {
      const st = row.student;
      const base: Record<string, any> = {
        Rang: row.hasGrades ? formatRank(row.rank, row.isExAequo) : '-',
        Matricule: st.matricule || '',
        'Nom & Prénom(s)': `${(st.first_name || '').toUpperCase()} ${(st.last_name || '').toUpperCase()}`.trim(),
      };

      subjects.forEach((subj) => {
        const d = row.subjectDetails[subj];
        const coef = subjectMeta[subj]?.coef || 1;
        if (displayMode === 'notes') {
          base[`${subj} (/${subjectMeta[subj]?.maxScore || 20})`] = d ? Number(d.avg.toFixed(2)) : '-';
        } else if (displayMode === 'points') {
          base[`${subj} (Pts Coef.${coef})`] = d ? Number(d.points20.toFixed(2)) : '-';
        } else {
          base[`${subj} (Note)`] = d ? Number(d.avg.toFixed(2)) : '-';
          base[`${subj} (Pts x${coef})`] = d ? Number(d.points20.toFixed(2)) : '-';
        }
      });

      base['Total Points'] = row.hasGrades ? Number(row.totalWeightedScore.toFixed(2)) : '-';
      base['Total Coefs'] = row.hasGrades ? row.totalSubjectCoefs : '-';
      base['Moyenne (/20)'] = row.hasGrades && row.generalAverage !== null ? Number(row.generalAverage.toFixed(2)) : '-';
      base['Mention'] = getMention(row.generalAverage);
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
    };
    return map[subj] || subj;
  };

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
        padding: '20px',
        color: '#0f172a',
        fontFamily: '"Inter", "Segoe UI", sans-serif',
      }}
    >
      <style>{`
        @page {
          size: A4 ${pageOrientation};
          margin: 6mm;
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
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
          }
          .ranking-table-wrapper {
            overflow: visible !important;
          }
          .ranking-table {
            width: 100% !important;
            max-width: 100% !important;
            table-layout: auto !important;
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
            padding: 3px 2px !important;
            font-size: ${subjects.length >= 12 ? '8px' : '9px'} !important;
            white-space: normal !important;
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
          gap: '12px',
          background: '#ffffff',
          padding: '14px 20px',
          borderRadius: '12px',
          marginBottom: '20px',
          border: '1px solid #bfdbfe',
          boxShadow: '0 4px 14px rgba(37, 99, 235, 0.08)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '1.5rem' }}>🏆</span>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#1e3a8a' }}>
              Classement des Élèves par Rang & Points par Matière
            </div>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
              {classData?.name || 'Classe'} • {period} • {rankedRows.length} élève(s)
            </div>
          </div>
        </div>

        {/* Selectors */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {classes.length > 0 && onChangeSelection && (
            <select
              value={classData?.id || ''}
              onChange={(e) => onChangeSelection(e.target.value, period)}
              style={{
                padding: '6px 10px',
                borderRadius: '7px',
                border: '1px solid #cbd5e1',
                fontSize: '0.84rem',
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
                padding: '6px 10px',
                borderRadius: '7px',
                border: '1px solid #cbd5e1',
                fontSize: '0.84rem',
                fontWeight: 600,
                background: '#f8fafc',
                color: '#0f172a',
              }}
            >
              <option value="1er Trimestre">1er Trimestre</option>
              <option value="2ème Trimestre">2ème Trimestre</option>
              <option value="3ème Trimestre">3ème Trimestre</option>
              <option value="1er Semestre">1er Semestre</option>
              <option value="2ème Semestre">2ème Semestre</option>
            </select>
          )}

          {/* Display Mode Switch */}
          <div
            style={{
              display: 'flex',
              background: '#f1f5f9',
              padding: '3px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
            }}
          >
            {[
              { id: 'both', label: 'Points + Note' },
              { id: 'points', label: 'Points seuls' },
              { id: 'notes', label: 'Notes (/20)' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setDisplayMode(m.id as CellDisplayMode)}
                style={{
                  padding: '5px 10px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  borderRadius: '6px',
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

          <button
            type="button"
            onClick={() => setShowMatricule((v) => !v)}
            style={{
              padding: '6px 10px',
              fontSize: '0.8rem',
              fontWeight: 600,
              borderRadius: '7px',
              border: '1px solid #cbd5e1',
              background: showMatricule ? '#eff6ff' : '#ffffff',
              color: showMatricule ? '#1d4ed8' : '#475569',
              cursor: 'pointer',
            }}
          >
            {showMatricule ? '✓ Matricule' : 'Matricule'}
          </button>

          <button
            type="button"
            onClick={() => setPageOrientation((o) => (o === 'landscape' ? 'portrait' : 'landscape'))}
            style={{
              padding: '6px 10px',
              fontSize: '0.8rem',
              fontWeight: 600,
              borderRadius: '7px',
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={handleExportExcel}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #10b981',
              background: '#ecfdf5',
              color: '#047857',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            📊 Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(37, 99, 235, 0.3)',
            }}
          >
            🖨️ Imprimer / PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            ✕ Fermer
          </button>
        </div>
      </div>

      {/* Printable Document */}
      <div
        className="ranking-print-document"
        dir={isAr ? 'rtl' : 'ltr'}
        style={{
          maxWidth: pageOrientation === 'landscape' ? '1320px' : '900px',
          margin: '0 auto',
          background: '#ffffff',
          padding: '24px 28px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.06)',
        }}
      >
        {/* School Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2.5px solid #1e3a8a',
            paddingBottom: '12px',
            marginBottom: '14px',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {schoolInfo?.logo_url ? (
              <img
                src={schoolInfo.logo_url}
                alt="Logo"
                style={{ width: '64px', height: '64px', objectFit: 'contain', borderRadius: '8px' }}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/logo-coran.jpg';
                }}
              />
            ) : (
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  background: '#eff6ff',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.6rem',
                }}
              >
                🏫
              </div>
            )}
            <div>
              <h1 style={{ margin: '0 0 3px 0', fontSize: '1.15rem', fontWeight: 900, color: '#0f172a', textTransform: 'uppercase' }}>
                {schoolInfo?.school_name || schoolInfo?.name || 'ÉTABLISSEMENT SCOLAIRE'}
              </h1>
              <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                {schoolInfo?.address ? `${schoolInfo.address}` : ''}
                {schoolInfo?.phone ? ` • Tél : ${schoolInfo.phone}` : ''}
              </div>
            </div>
          </div>

          <div style={{ textAlign: isAr ? 'left' : 'right' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
              Année Scolaire : {schoolInfo?.academic_year || `${new Date().getFullYear()} - ${new Date().getFullYear() + 1}`}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
              Édité le {new Date().toLocaleDateString('fr-FR')}
            </div>
          </div>
        </div>

        {/* Title Banner */}
        <div
          style={{
            background: '#eff6ff',
            border: '1.5px solid #93c5fd',
            borderRadius: '8px',
            padding: '10px 16px',
            marginBottom: '14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div>
            <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#1e3a8a', textTransform: 'uppercase' }}>
              LISTE DES ÉLÈVES PAR ORDRE DE RANG & POINTS PAR MATIÈRE
            </div>
            <div style={{ fontSize: '0.86rem', color: '#1d4ed8', fontWeight: 700, marginTop: '2px' }}>
              Classe : {classData?.name || '-'} • Période : {period}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '0.8rem', color: '#1e293b' }}>
            <span>
              Effectif : <strong>{classSummary.totalStudents}</strong>
            </span>
            <span>
              Moy. Classe : <strong>{classSummary.gradedCount > 0 ? formatNum(classSummary.avgClass) : '-'} / 20</strong>
            </span>
            <span>
              Plus forte : <strong style={{ color: '#047857' }}>{classSummary.gradedCount > 0 ? formatNum(classSummary.maxAvg) : '-'}</strong>
            </span>
            <span>
              Plus faible : <strong style={{ color: '#dc2626' }}>{classSummary.gradedCount > 0 ? formatNum(classSummary.minAvg) : '-'}</strong>
            </span>
            <span>
              Admis (≥ 10) : <strong>{classSummary.passingCount}/{classSummary.gradedCount} ({classSummary.passRate}%)</strong>
            </span>
          </div>
        </div>

        {isLoadingGrades ? (
          <div style={{ textAlign: 'center', padding: '48px 20px', color: '#64748b', fontWeight: 600 }}>
            Chargement des notes et calcul des rangs en cours...
          </div>
        ) : rankedRows.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 20px', color: '#64748b' }}>
            Aucun élève trouvé dans cette classe.
          </div>
        ) : (
          <div className="ranking-table-wrapper" style={{ overflowX: 'auto' }}>
            <table
              className="ranking-table"
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: subjects.length >= 12 ? '0.69rem' : '0.76rem',
                border: '1.5px solid #94a3b8',
              }}
            >
              <thead>
                <tr style={{ background: '#1e3a8a', color: '#ffffff' }}>
                  <th style={{ padding: '6px 4px', border: '1px solid #cbd5e1', textAlign: 'center', width: '40px', whiteSpace: 'nowrap' }}>
                    Rang
                  </th>
                  {showMatricule && (
                    <th style={{ padding: '6px 4px', border: '1px solid #cbd5e1', textAlign: 'center', width: '68px', whiteSpace: 'nowrap' }}>
                      Matricule
                    </th>
                  )}
                  <th style={{ padding: '6px 5px', border: '1px solid #cbd5e1', textAlign: isAr ? 'right' : 'left', minWidth: '125px' }}>
                    Nom &amp; Prénom(s)
                  </th>
                  <th style={{ padding: '6px 4px', border: '1px solid #cbd5e1', textAlign: 'center', width: '56px', background: '#0f172a', whiteSpace: 'nowrap' }}>
                    Moy. /20
                  </th>
                  <th style={{ padding: '6px 4px', border: '1px solid #cbd5e1', textAlign: 'center', width: '54px', background: '#1e40af', whiteSpace: 'nowrap' }}>
                    Total Pts
                  </th>
                  <th style={{ padding: '6px 4px', border: '1px solid #cbd5e1', textAlign: 'center', width: '68px', background: '#172554', whiteSpace: 'nowrap' }}>
                    Mention
                  </th>

                  {subjects.map((subj) => {
                    const coef = subjectMeta[subj]?.coef || 1;
                    return (
                      <th
                        key={subj}
                        title={`${subj} (Coefficient ${coef})`}
                        style={{
                          padding: '5px 2px',
                          border: '1px solid #cbd5e1',
                          textAlign: 'center',
                          lineHeight: 1.15,
                          whiteSpace: 'normal',
                          wordBreak: 'break-word',
                        }}
                      >
                        <div style={{ fontWeight: 800, fontSize: subjects.length >= 12 ? '0.66rem' : '0.72rem' }}>{shortSubjectLabel(subj)}</div>
                        <div style={{ fontSize: '0.62rem', fontWeight: 500, opacity: 0.9 }}>Coef.{coef}</div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                {rankedRows.map((row, idx) => {
                  const st = row.student;
                  const isPassing = (row.generalAverage ?? 0) >= 10;
                  const fullName = `${(st.first_name || '').toUpperCase()} ${(st.last_name || '').toUpperCase()}`.trim();
                  const rowBg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';

                  return (
                    <tr key={st.id} style={{ background: rowBg }}>
                      <td
                        style={{
                          padding: '4px 3px',
                          border: '1px solid #cbd5e1',
                          textAlign: 'center',
                          fontWeight: 800,
                          whiteSpace: 'nowrap',
                          color: row.rank === 1 ? '#b45309' : row.rank === 2 ? '#334155' : row.rank === 3 ? '#9a3412' : '#0f172a',
                          background: row.rank === 1 ? '#fef3c7' : row.rank === 2 ? '#f1f5f9' : row.rank === 3 ? '#ffedd5' : undefined,
                        }}
                      >
                        {row.hasGrades ? formatRank(row.rank, row.isExAequo) : '-'}
                      </td>

                      {showMatricule && (
                        <td style={{ padding: '4px 4px', border: '1px solid #cbd5e1', fontFamily: 'monospace', fontSize: '0.7rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          {st.matricule || '-'}
                        </td>
                      )}

                      <td style={{ padding: '4px 5px', border: '1px solid #cbd5e1', fontWeight: 700, color: '#0f172a' }}>
                        {fullName}
                      </td>

                      <td
                        style={{
                          padding: '4px 3px',
                          border: '1px solid #cbd5e1',
                          textAlign: 'center',
                          fontWeight: 900,
                          whiteSpace: 'nowrap',
                          background: row.hasGrades ? (isPassing ? '#ecfdf5' : '#fef2f2') : '#f8fafc',
                          color: row.hasGrades ? (isPassing ? '#047857' : '#dc2626') : '#94a3b8',
                        }}
                      >
                        {row.hasGrades && row.generalAverage !== null ? formatNum(row.generalAverage, 2) : '-'}
                      </td>

                      <td
                        style={{
                          padding: '4px 3px',
                          border: '1px solid #cbd5e1',
                          textAlign: 'center',
                          fontWeight: 700,
                          background: '#eff6ff',
                          color: '#1e3a8a',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {row.hasGrades ? formatNum(row.totalWeightedScore, 2) : '-'}
                      </td>

                      <td style={{ padding: '4px 3px', border: '1px solid #cbd5e1', textAlign: 'center', fontSize: '0.68rem', fontWeight: 700, whiteSpace: 'nowrap', color: row.hasGrades ? (isPassing ? '#065f46' : '#991b1b') : '#64748b' }}>
                        {getMention(row.generalAverage)}
                      </td>

                      {subjects.map((subj) => {
                        const d = row.subjectDetails[subj];
                        if (!d) {
                          return (
                            <td key={subj} style={{ padding: '4px 2px', border: '1px solid #cbd5e1', textAlign: 'center', color: '#94a3b8' }}>
                              -
                            </td>
                          );
                        }

                        const isSubjLow = d.avg20 < 10;
                        return (
                          <td
                            key={subj}
                            style={{
                              padding: '3px 2px',
                              border: '1px solid #cbd5e1',
                              textAlign: 'center',
                              lineHeight: 1.15,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {displayMode === 'notes' && (
                              <span style={{ fontWeight: 700, color: isSubjLow ? '#b91c1c' : '#0f172a' }}>
                                {formatNum(d.avg, 2)}
                              </span>
                            )}
                            {displayMode === 'points' && (
                              <span style={{ fontWeight: 700, color: isSubjLow ? '#b91c1c' : '#0f172a' }}>
                                {formatNum(d.points20, 2)}
                              </span>
                            )}
                            {displayMode === 'both' && (
                              <div>
                                <div style={{ fontWeight: 800, color: isSubjLow ? '#b91c1c' : '#0f172a' }}>
                                  {formatNum(d.points20, 1)}
                                </div>
                                {d.coef !== 1 && (
                                  <div style={{ fontSize: '0.62rem', color: '#64748b' }}>
                                    ({formatNum(d.avg, 1)})
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>

              <tfoot>
                <tr style={{ background: '#f1f5f9', borderTop: '2px solid #64748b', fontWeight: 800 }}>
                  <td colSpan={showMatricule ? 3 : 2} style={{ padding: '5px 6px', border: '1px solid #cbd5e1', textAlign: 'right', textTransform: 'uppercase' }}>
                    Moyenne de la classe :
                  </td>
                  <td style={{ padding: '5px 3px', border: '1px solid #cbd5e1', textAlign: 'center', background: '#dbeafe', color: '#1e3a8a', fontSize: '0.82rem' }}>
                    {classSummary.gradedCount > 0 ? formatNum(classSummary.avgClass, 2) : '-'}
                  </td>
                  <td style={{ padding: '5px 3px', border: '1px solid #cbd5e1', textAlign: 'center', color: '#1e3a8a' }}>
                    -
                  </td>
                  <td style={{ padding: '5px 3px', border: '1px solid #cbd5e1', textAlign: 'center', fontSize: '0.68rem' }}>
                    {classSummary.passRate}% admis
                  </td>
                  {subjects.map((subj) => {
                    const sa = classSummary.subjectAverages[subj];
                    const val =
                      displayMode === 'notes'
                        ? sa?.avgNote
                        : sa?.avgPoints;
                    return (
                      <td key={subj} style={{ padding: '5px 2px', border: '1px solid #cbd5e1', textAlign: 'center', color: '#1e3a8a' }}>
                        {val !== null && val !== undefined ? formatNum(val, 1) : '-'}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Legend & Signatures */}
        <div
          style={{
            marginTop: '10px',
            fontSize: '0.72rem',
            color: '#64748b',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <span>
            {displayMode === 'both'
              ? 'Note : Dans chaque matière, le chiffre en gras indique les points obtenus (Note × Coefficient) et celui entre parenthèses la note sur 20.'
              : displayMode === 'points'
              ? 'Note : Les valeurs par matière indiquent les points pondérés (Note × Coefficient).'
              : 'Note : Les valeurs par matière indiquent la moyenne sur 20.'}
          </span>
          <span>
            {subjects.length} matière(s) évaluée(s)
          </span>
        </div>

        <div
          style={{
            marginTop: '28px',
            display: 'flex',
            justifyContent: 'space-between',
            paddingTop: '14px',
            borderTop: '1px solid #cbd5e1',
          }}
        >
          <div style={{ textAlign: 'center', width: '220px' }}>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: '44px' }}>
              Le Directeur des Études
            </div>
            <div style={{ borderTop: '1px dashed #64748b', paddingTop: '4px', fontSize: '0.72rem', color: '#64748b' }}>
              {schoolInfo?.studies_director_name || 'Signature'}
            </div>
          </div>

          <div style={{ textAlign: 'center', width: '220px' }}>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: '44px' }}>
              Le Chef d&apos;Établissement
            </div>
            <div style={{ borderTop: '1px dashed #64748b', paddingTop: '4px', fontSize: '0.72rem', color: '#64748b' }}>
              {schoolInfo?.principal_name || schoolInfo?.director_name || 'Signature & Cachet'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

