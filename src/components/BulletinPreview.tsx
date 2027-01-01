import React from 'react';
import { useTranslation } from 'react-i18next';
import { schoolUsesAffectation, isDarTawhidSchool, isTaalimQuranSchool, isRayatExamSchool } from '../utils/schoolConfig';
import { toArDigits, localizeDigits } from '../utils/arabicDigits';

interface BulletinPreviewProps {
  classData: any;
  students: any[];
  evaluations: any[];
  grades: any[];
  period: string;
  schoolInfo: any;
  classSubjects: any[];
  schedules?: any[];
  teachers?: any[];
  targetStudentId?: string | null;
}

export const BulletinPreview: React.FC<BulletinPreviewProps> = ({
  classData,
  students,
  evaluations,
  grades,
  period,
  schoolInfo,
  classSubjects,
  schedules,
  teachers,
  targetStudentId
}) => {
  const { i18n } = useTranslation();
  const isAr = i18n.language.startsWith('ar');

  // School configuration & preferences
  const template = schoolInfo?.bulletin_template || 'classic'; // 'classic' | 'modern' | 'compact' | 'primary'
  const brandColor = schoolInfo?.bulletin_color || schoolInfo?.primary_color || '#1e3a8a';
  const showPhoto = schoolInfo?.show_student_photo !== false;
  const showRank = schoolInfo?.show_rank !== false;
  const showClassStats = schoolInfo?.show_class_stats !== false;
  const showTeacherNames = schoolInfo?.show_teacher_names !== false;
  const showHonorRoll = schoolInfo?.show_honor_roll !== false;
  const showSignatures = schoolInfo?.show_signatures !== false;
  const customTitle = schoolInfo?.bulletin_title || "BULLETIN TRIMESTRIEL DE NOTES";
  const ministryText = schoolInfo?.ministry_header || "MINISTERE DE L'EDUCATION NATIONALE ET DE L'ALPHABETISATION";
  const drenText = schoolInfo?.dren_name || schoolInfo?.address || 'DIVO';
  const schoolStatut = schoolInfo?.school_statut || 'Privé';
  const stampUrl = schoolInfo?.stamp_url || null;
  const usesAffectation = schoolUsesAffectation(schoolInfo);

  const getStudentAffecteStatus = (st: any, isArabic: boolean) => {
    const raw = String(st?.affecte || '').trim();
    if (raw) {
      const lower = raw.toLowerCase();
      if (lower.includes('exonér') || lower.includes('exoner') || lower.includes('favori') || lower.includes('prise en charge')) {
        return isArabic ? 'معفى' : 'Exonéré';
      }
      if (lower.includes('affect') && !lower.includes('non')) {
        return isArabic ? 'موجّه' : 'Oui';
      }
      return isArabic ? 'غير موجّه' : 'Non';
    }
    if (st?.is_assigned !== undefined) {
      return isArabic ? (st.is_assigned ? 'موجّه' : 'غير موجّه') : (st.is_assigned ? 'Oui' : 'Non');
    }
    return isArabic ? 'غير موجّه' : 'Non';
  };

  const translateBulletinWord = (word: string) => {
    if (!i18n.language.startsWith('ar')) return word;
    const map: Record<string, string> = {
      "Mathématiques": "الرياضيات",
      "Français": "الفرنسية",
      "Anglais": "الإنجليزية",
      "Histoire-Géographie": "التاريخ والجغرافيا",
      "Physique-Chimie": "الفيزياء والكيمياء",
      "SVT": "علوم الحياة والأرض",
      "EPS": "التربية البدنية",
      "Philosophie": "الفلسفة",
      "Informatique": "الإعلاميات",
      "Espagnol": "الإسبانية",
      "Allemand": "الألمانية",
      "Arts Plastiques": "الفنون التشكيلية",
      "Éducation Musicale": "التربية الموسيقية",
      "DISCIPLINES": "المواد",
      "Disciplines": "المواد",
      "Matière": "المادة",
      "MOY": "المعدل",
      "Moyenne": "المعدل",
      "COEF": "المعامل",
      "Coef": "المعامل",
      "Total": "المجموع",
      "RANG": "الرتبة",
      "Rang": "الرتبة",
      "Appréciations": "ملاحظات الأستاذ",
      "Appréciation": "ملاحظات",
      "PROFESSEUR": "الأستاذ",
      "Professeur": "الأستاذ",
      "SIGNATURE": "التوقيع",
      "BILANS LETTRES": "حصيلة الآداب",
      "BILANS SCIENCES": "حصيلة العلوم",
      "BILANS AUTRES": "حصيلة أخرى",
      "LETTRES": "الآداب",
      "SCIENCES": "العلوم",
      "AUTRES": "أخرى",
      "Moyenne Générale": "المعدل العام",
      "Résultat de la Classe": "نتائج القسم",
      "Statut": "الوضعية",
      "Matricule": "رقم التسجيل",
      "Né(e) le": "تاريخ الازدياد",
      "Lieu de Naissance": "مكان الازدياد",
      "Classe": "القسم",
      "Effectif": "عدد التلاميذ",
      "Nationalité": "الجنسية",
      "Etablissement": "المؤسسة",
      "Année Scolaire": "السنة الدراسية",
      "Chef d'établissement": "مدير المؤسسة",
      "Le Directeur des Etudes": "مدير الدروس",
      "Professeur principal": "الأستاذ الرئيسي"
    };
    return map[word] || map[word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()] || word;
  };

  const formatNum = (num: number | null | undefined, decimals: number = 2) => {
    if (num === null || num === undefined || isNaN(num)) return "-";
    const formatted = new Intl.NumberFormat(isAr ? "ar-EG" : "fr-FR", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(num);
    return isAr ? toArDigits(formatted) : formatted;
  };

  const classEvals = evaluations.filter(e => e.class_id === classData?.id && e.period === period);
  const classEvalIds = classEvals.map(e => e.id);
  const classGrades = grades.filter(g => classEvalIds.includes(g.evaluation_id));

  const getSubjectCoef = (subject: string) => {
    if (!classSubjects) return 1;
    const subj = classSubjects.find(cs => cs.class_id === classData?.id && cs.subject === subject);
    return subj ? subj.coefficient : 1;
  };

  const studentStats: Record<string, any> = {};

  students.forEach(st => {
    studentStats[st.id] = {
      student: st,
      subjects: {},
      totalWeightedScore: 0,
      totalSubjectCoefs: 0,
      generalAverage: 0,
      rank: 1
    };
  });

  const subjects = Array.from(new Set(classEvals.map(e => e.subject)));
  const subjectMaxScores: Record<string, number> = {};

  subjects.forEach(subject => {
    const subjectEvals = classEvals.filter(e => e.subject === subject);
    const subjectEvalIds = subjectEvals.map(e => e.id);
    const coef = getSubjectCoef(subject);
    const subjectMaxScore = subjectEvals[0]?.max_score || 20;
    subjectMaxScores[subject] = subjectMaxScore;

    students.forEach(st => {
      const studentSubjectGrades = classGrades.filter(g => g.student_id === st.id && subjectEvalIds.includes(g.evaluation_id) && g.score !== null);
      if (studentSubjectGrades.length > 0) {
        const sumNormalized = studentSubjectGrades.reduce((acc, curr) => {
          const ev = subjectEvals.find(e => e.id === curr.evaluation_id);
          const max = ev?.max_score || 20;
          return acc + (curr.score / max * subjectMaxScore);
        }, 0);

        const avg = sumNormalized / studentSubjectGrades.length;

        studentStats[st.id].subjects[subject] = avg;
        const avg20 = (avg / subjectMaxScore) * 20;
        studentStats[st.id].totalWeightedScore += (avg20 * coef);
        studentStats[st.id].totalSubjectCoefs += coef;
      }
    });
  });

  const subjectRanks: Record<string, Record<string, number>> = {};
  subjects.forEach(subject => {
    subjectRanks[subject] = {};
    const rankingsForSubj: { id: string; avg: number }[] = [];
    students.forEach(st => {
      const avg = studentStats[st.id]?.subjects[subject];
      if (avg !== undefined) {
        rankingsForSubj.push({ id: st.id, avg });
      }
    });
    rankingsForSubj.sort((a, b) => b.avg - a.avg);
    rankingsForSubj.forEach((r, index) => {
      if (index > 0 && r.avg === rankingsForSubj[index - 1].avg) {
        subjectRanks[subject][r.id] = subjectRanks[subject][rankingsForSubj[index - 1].id];
      } else {
        subjectRanks[subject][r.id] = index + 1;
      }
    });
  });

  const rankings: { id: string; avg: number }[] = [];
  students.forEach(st => {
    const stats = studentStats[st.id];
    if (stats.totalSubjectCoefs > 0) {
      stats.generalAverage = stats.totalWeightedScore / stats.totalSubjectCoefs;
    }
    rankings.push({ id: st.id, avg: stats.generalAverage });
  });

  rankings.sort((a, b) => b.avg - a.avg);
  rankings.forEach((r, index) => {
    studentStats[r.id].rank = index + 1;
  });

  const classAvg = rankings.reduce((acc, r) => acc + r.avg, 0) / (rankings.length || 1);
  const classMax = rankings.length > 0 ? rankings[0].avg : 0;
  const classMin = rankings.length > 0 ? rankings[rankings.length - 1].avg : 0;

  const getAppreciation = (note: number, subjectMaxScore = 20) => {
    const note20 = (note / subjectMaxScore) * 20;
    if (note20 >= 16) return isAr ? "ممتاز" : "Très Bien";
    if (note20 >= 14) return isAr ? "جيد جداً" : "Bien";
    if (note20 >= 12) return isAr ? "جيد" : "Assez Bien";
    if (note20 >= 10) return isAr ? "مقبول" : "Passable";
    if (note20 >= 8) return isAr ? "غير كاف" : "Insuffisant";
    if (note20 >= 5) return isAr ? "ضعيف" : "Faible";
    return isAr ? "ضعيف جداً" : "Très Faible";
  };

  const getRankStr = (rank: number) => {
    if (isAr) return toArDigits(rank);
    return rank === 1 ? "1er" : rank + "e";
  };

  const normalizeSubjectKey = (val: string) =>
    String(val || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const getCanonicalSubjectGroup = (val: string) => {
    const k = normalizeSubjectKey(val);
    if (!k) return '';
    if (k.includes('francais') || k === 'fr' || k.includes('orthographe') || k.includes('expression') || k.includes('dictee') || k.includes('lecture')) return 'francais';
    if (k.includes('math')) return 'maths';
    if (k === 'hg' || k.includes('histoire') || k.includes('geographie')) return 'hg';
    if (k === 'pc' || k.includes('physique') || k.includes('chimie')) return 'physique';
    if (k === 'svt' || k.includes('sciences de la vie') || k === 'sciences naturelles' || k === 'biologie') return 'svt';
    if (k.includes('anglais')) return 'anglais';
    if (k === 'lv2' || k.includes('espagnol') || k.includes('allemand')) return 'lv2';
    if (k === 'eps' || k.includes('sport') || k.includes('education physique')) return 'eps';
    if (k.includes('edhc') || k.includes('civique')) return 'edhc';
    if (k.includes('philosophie') || k === 'philo') return 'philo';
    if (k.includes('conduite')) return 'conduite';
    if (k.includes('informatique') || k === 'tic' || k === 'tice') return 'informatique';
    if (k.includes('coran')) return 'coran';
    if (k.includes('hadith')) return 'hadith';
    if (k.includes('fiqh') || k.includes('jurisprudence')) return 'fiqh';
    if (k.includes('tawhid') || k.includes('unicite')) return 'tawhid';
    if (k.includes('arabe')) return 'arabe';
    return k;
  };

  const resolveScheduleTeacherName = (sched: any) => {
    if (!sched) return '';
    if (sched.teachers) {
      const n = `${sched.teachers.first_name || ''} ${sched.teachers.last_name || ''}`.trim();
      if (n) return n;
    }
    if (sched.teacher_id && teachers && teachers.length > 0) {
      const found = teachers.find(t => t.id === sched.teacher_id);
      if (found) return `${found.first_name || ''} ${found.last_name || ''}`.trim();
    }
    return '';
  };

  const getTeacherName = (subject: string) => {
    const normSubj = normalizeSubjectKey(subject);
    const canonSubj = getCanonicalSubjectGroup(subject);
    if (!normSubj) return '';

    const classScheds = (schedules || []).filter(s => s.class_id === classData?.id);

    // 1a. Correspondance exacte dans l'emploi du temps de la classe
    const exactSched = classScheds.find(s => normalizeSubjectKey(s.subject) === normSubj);
    const exactName = resolveScheduleTeacherName(exactSched);
    if (exactName) return exactName;

    // 1b. Correspondance par alias/matière dans l'emploi du temps de la classe (ex: Français <-> COMPO_FRANCAIS)
    const aliasSched = classScheds.find(s => {
      const sc = getCanonicalSubjectGroup(s.subject);
      return sc && canonSubj && sc === canonSubj;
    });
    const aliasName = resolveScheduleTeacherName(aliasSched);
    if (aliasName) return aliasName;

    // 2. Fallback sur la liste des professeurs de l'établissement (champ subject)
    if (teachers && teachers.length > 0) {
      const classTeacherIds = new Set(classScheds.map(s => s.teacher_id).filter(Boolean));
      const rankCandidate = (t: any) => {
        if (t.id === classData?.principal_teacher_id) return 2;
        if (classTeacherIds.has(t.id)) return 1;
        return 0;
      };

      const splitSubjects = (raw: string) =>
        String(raw || '').split(/[,;/|]+/).map(part => part.trim()).filter(Boolean);

      const exactMatches = teachers.filter(t =>
        splitSubjects(t.subject).some(ts => normalizeSubjectKey(ts) === normSubj)
      );
      if (exactMatches.length > 0) {
        exactMatches.sort((a, b) => rankCandidate(b) - rankCandidate(a));
        return `${exactMatches[0].first_name || ''} ${exactMatches[0].last_name || ''}`.trim();
      }

      const aliasMatches = teachers.filter(t =>
        splitSubjects(t.subject).some(ts => {
          const tc = getCanonicalSubjectGroup(ts);
          return tc && canonSubj && tc === canonSubj;
        })
      );
      if (aliasMatches.length > 0) {
        aliasMatches.sort((a, b) => rankCandidate(b) - rankCandidate(a));
        return `${aliasMatches[0].first_name || ''} ${aliasMatches[0].last_name || ''}`.trim();
      }
    }

    return '';
  };

  const getPrincipalTeacherName = () => {
    const ptId = classData?.principal_teacher_id;
    if (!ptId) return '';
    const foundTeacher = teachers?.find(t => t.id === ptId);
    if (foundTeacher) {
      return `${foundTeacher.first_name || ''} ${foundTeacher.last_name || ''}`.trim();
    }
    const foundSched = schedules?.find(s => s.teacher_id === ptId && s.teachers);
    if (foundSched?.teachers) {
      return `${foundSched.teachers.first_name || ''} ${foundSched.teachers.last_name || ''}`.trim();
    }
    return '';
  };

  const computePeriodStats = (targetPeriod: string) => {
    if (targetPeriod === period) {
      const avgs: Record<string, number> = {};
      const rks: Record<string, number> = {};
      const totals: Record<string, number> = {};
      const subjScores: Record<string, Record<string, number>> = {};
      let hasAny = false;
      subjects.forEach(s => {
        subjScores[s] = {};
      });
      students.forEach(st => {
        const stStats = studentStats[st.id];
        if (stStats && stStats.totalSubjectCoefs > 0) {
          hasAny = true;
          avgs[st.id] = stStats.generalAverage;
          rks[st.id] = stStats.rank;
          totals[st.id] = stStats.totalWeightedScore;
          subjects.forEach(s => {
            if (stStats.subjects[s] !== undefined) {
              subjScores[s][st.id] = stStats.subjects[s];
            }
          });
        }
      });
      return hasAny ? { averages: avgs, ranks: rks, totals, subjScores, subjRanks: subjectRanks, subjects } : null;
    }

    const pEvals = evaluations.filter(e => e.class_id === classData?.id && e.period === targetPeriod);
    if (pEvals.length === 0) return null;
    const pEvalIds = pEvals.map(e => e.id);
    const pGrades = grades.filter(g => pEvalIds.includes(g.evaluation_id) && g.score !== null);
    if (pGrades.length === 0) return null;

    const pSubjects = Array.from(new Set(pEvals.map(e => e.subject)));
    const subjScores: Record<string, Record<string, number>> = {};
    const subjRanks: Record<string, Record<string, number>> = {};
    const totals: Record<string, number> = {};
    pSubjects.forEach(s => {
      subjScores[s] = {};
      subjRanks[s] = {};
    });

    const pRanking: { id: string; avg: number; hasData: boolean }[] = [];

    students.forEach(st => {
      let totalW = 0;
      let totalC = 0;
      pSubjects.forEach(subj => {
        const sEvals = pEvals.filter(e => e.subject === subj);
        const sEvalIds = sEvals.map(e => e.id);
        const coef = getSubjectCoef(subj);
        const sMax = sEvals[0]?.max_score || 20;
        const sGrades = pGrades.filter(g => g.student_id === st.id && sEvalIds.includes(g.evaluation_id));
        if (sGrades.length > 0) {
          const sumNorm = sGrades.reduce((acc, curr) => {
            const ev = sEvals.find(e => e.id === curr.evaluation_id);
            const max = ev?.max_score || 20;
            return acc + (curr.score / max * sMax);
          }, 0);
          const avgScore = sumNorm / sGrades.length;
          subjScores[subj][st.id] = avgScore;
          totalW += ((avgScore / sMax) * 20) * coef;
          totalC += coef;
        }
      });
      totals[st.id] = totalW;
      pRanking.push({ id: st.id, avg: totalC > 0 ? totalW / totalC : 0, hasData: totalC > 0 });
    });

    if (!pRanking.some(r => r.hasData)) return null;

    pSubjects.forEach(subj => {
      const list: { id: string; val: number }[] = [];
      students.forEach(st => {
        if (subjScores[subj][st.id] !== undefined) {
          list.push({ id: st.id, val: subjScores[subj][st.id] });
        }
      });
      list.sort((a, b) => b.val - a.val);
      list.forEach((item, idx) => {
        if (idx > 0 && item.val === list[idx - 1].val) {
          subjRanks[subj][item.id] = subjRanks[subj][list[idx - 1].id];
        } else {
          subjRanks[subj][item.id] = idx + 1;
        }
      });
    });

    pRanking.sort((a, b) => b.avg - a.avg);
    const avgs: Record<string, number> = {};
    const rks: Record<string, number> = {};
    pRanking.forEach((r, idx) => {
      if (r.hasData) {
        avgs[r.id] = r.avg;
        rks[r.id] = idx + 1;
      }
    });
    return { averages: avgs, ranks: rks, totals, subjScores, subjRanks, subjects: pSubjects };
  };

  const filteredStudents = students.filter(st => !targetStudentId || st.id === targetStudentId);

  const lettresSubjects = ["Français", "COMPO_FRANCAIS", "FRANCAIS", "Expression", "Orthographe", "Anglais", "ANGLAIS", "Philosophie", "PHILOSOPHIE", "Histoire-Géographie", "Histoire", "Géographie", "HG", "HISTOIRE-GEOGRAPHIE", "Espagnol", "Allemand", "LV2", "Arabe"];
  const sciencesSubjects = ["Mathématiques", "Maths", "MATHS", "MATHEMATIQUES", "Physique-Chimie", "Physique", "Chimie", "PHYSIQUE", "PHYSIQUE-CHIMIE", "SVT", "Sciences", "Informatique", "INFORMATIQUE"];

  const categorizeSubject = (subj: string) => {
    const upper = (subj || '').toUpperCase();
    if (lettresSubjects.some(l => upper.includes(l.toUpperCase()))) return 'LETTRES';
    if (sciencesSubjects.some(s => upper.includes(s.toUpperCase()))) return 'SCIENCES';
    return 'AUTRES';
  };

  // ----------------------------------------------------
  // TEMPLATE 1B: MODÈLE OFFICIEL DAR-TAWHID DIVO
  // ----------------------------------------------------
  const t1Summary = computePeriodStats('1er Trimestre');
  const t2Summary = computePeriodStats('2ème Trimestre');
  const t3Summary = computePeriodStats('3ème Trimestre');
  const isThirdTrimester = String(period || '').includes('3ème') || String(period || '').includes('3e');

  const annualSummary = (() => {
    if (!isThirdTrimester) return null;
    const rows = students.map(st => {
      const vals = [
        t1Summary?.averages[st.id],
        t2Summary?.averages[st.id],
        t3Summary?.averages[st.id]
      ].filter((v): v is number => v !== undefined && v !== null && !isNaN(v));
      const avg = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : (studentStats[st.id]?.generalAverage || 0);
      return { id: st.id, avg };
    });
    rows.sort((a, b) => b.avg - a.avg);
    const avgs: Record<string, number> = {};
    const rks: Record<string, number> = {};
    rows.forEach((r, idx) => {
      avgs[r.id] = r.avg;
      rks[r.id] = idx + 1;
    });
    return { averages: avgs, ranks: rks };
  })();

  const renderDarTawhid = (st: any) => {
    const stats = studentStats[st.id];
    const studentSubjs = subjects.filter(s => stats.subjects[s] !== undefined);
    const lettres = studentSubjs.filter(s => categorizeSubject(s) === 'LETTRES');
    const sciences = studentSubjs.filter(s => categorizeSubject(s) === 'SCIENCES');
    const autres = studentSubjs.filter(s => categorizeSubject(s) === 'AUTRES');

    const fmtDtNum = (num: number | null | undefined, maxDec: number = 2, fixed2: boolean = false) => {
      if (num === null || num === undefined || isNaN(num)) return '';
      const rounded = Number(num.toFixed(fixed2 ? 2 : maxDec));
      const formatted = new Intl.NumberFormat('fr-FR', {
        minimumFractionDigits: fixed2 ? 2 : 0,
        maximumFractionDigits: fixed2 ? 2 : maxDec
      }).format(rounded);
      return isAr ? toArDigits(formatted) : formatted;
    };

    const fmtDtRank = (rank: number | null | undefined) => {
      if (rank === null || rank === undefined || isNaN(rank)) return '';
      if (isAr) return toArDigits(rank);
      return rank === 1 ? '1 er' : `${rank} e`;
    };

    const calculateGroupTotal = (group: string[]) => {
      let tMoy = 0;
      group.forEach(s => {
        const val = stats.subjects[s];
        const coef = getSubjectCoef(s);
        if (val !== undefined && val !== null) {
          const maxScore = subjectMaxScores[s] || 20;
          const val20 = (val / maxScore) * 20;
          tMoy += val20 * coef;
        }
      });
      return tMoy;
    };

    const renderDtSubjectRow = (s: string) => {
      const val = stats.subjects[s];
      const coef = getSubjectCoef(s);
      const total = val * coef;
      const sRank = subjectRanks[s]?.[st.id];
      const teacherName = getTeacherName(s);
      const maxScore = subjectMaxScores[s] || 20;
      const showSubjRank = showRank && val > 0 && sRank;

      return (
        <tr key={s}>
          <td style={{ textAlign: 'left', fontWeight: 500, paddingLeft: '5px', textTransform: 'uppercase' }}>
            {s}
          </td>
          <td style={{ textAlign: 'center', fontWeight: 700 }}>
            {fmtDtNum(val, 2)}{maxScore !== 20 ? ` /${fmtDtNum(maxScore, 0)}` : ''}
          </td>
          <td style={{ textAlign: 'center', fontWeight: 700 }}>
            {fmtDtNum(coef, 0)}
          </td>
          <td style={{ textAlign: 'center', fontWeight: 700 }}>
            {fmtDtNum(total, 2)}
          </td>
          <td style={{ textAlign: 'center', fontWeight: 700 }}>
            {showSubjRank ? fmtDtRank(sRank) : ''}
          </td>
          <td style={{ textAlign: 'left', paddingLeft: '5px', fontWeight: 500 }}>
            {getAppreciation(val, maxScore)}
          </td>
          <td style={{ textAlign: 'left', paddingLeft: '5px', fontSize: '9.5px', textTransform: 'uppercase' }}>
            {teacherName}
          </td>
          <td></td>
        </tr>
      );
    };

    const renderDtGroup = (bilanLabel: string, group: string[]) => {
      if (group.length === 0) return null;
      const groupTotal = calculateGroupTotal(group);
      return (
        <React.Fragment key={bilanLabel}>
          {group.map(renderDtSubjectRow)}
          {bilanLabel !== 'AUTRES' && (
            <tr className="dt-bilan-row">
              <td colSpan={3} style={{ textAlign: 'center', letterSpacing: '1.2px' }}>
                {bilanLabel}
              </td>
              <td style={{ textAlign: 'center', fontWeight: 700 }}>
                {fmtDtNum(groupTotal, 2)}
              </td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
            </tr>
          )}
        </React.Fragment>
      );
    };

    const formattedDren = drenText.toUpperCase().startsWith('DREN')
      ? drenText.toUpperCase()
      : `DREN ${drenText.toUpperCase()}`;

    const rawPhone = (!schoolInfo?.phone || schoolInfo.phone === '00 00 00 00 00')
      ? (isDarTawhidSchool(schoolInfo) ? '01 03 41 17 43\n05 44 09 47 37' : '-')
      : String(schoolInfo.phone);
    const phoneLines = rawPhone.split(/[\n/|]+/).map(p => p.trim()).filter(Boolean);

    const schoolDisplayName = (() => {
      const raw = (schoolInfo?.school_name || schoolInfo?.name || 'COLLEGE PRIVE DAR-TAWHID DIVO').trim();
      return raw.toUpperCase() === 'DAR-TAWHID' ? 'COLLEGE PRIVE DAR-TAWHID DIVO' : raw.toUpperCase();
    })();

    const dtCode = schoolInfo?.code || '198192';
    const dtStatut = schoolInfo?.school_statut || 'Prive';
    const academicYearStr = schoolInfo?.academic_year || `${new Date().getFullYear() - 1} - ${new Date().getFullYear()}`;
    const cityStr = schoolInfo?.city || (drenText ? drenText.replace(/^DREN\s+/i, '') : 'Divo');
    const directorName = schoolInfo?.studies_director_name || schoolInfo?.principal_name || (isDarTawhidSchool(schoolInfo) ? 'SANOGO GAOUSSOU' : (schoolInfo?.director_name || 'LA DIRECTION'));
    const principalTeacher = getPrincipalTeacherName();

    const displayedMainAvg = isThirdTrimester && annualSummary
      ? (annualSummary.averages[st.id] ?? stats.generalAverage)
      : stats.generalAverage;
    const displayedMainRank = isThirdTrimester && annualSummary
      ? (annualSummary.ranks[st.id] ?? stats.rank)
      : stats.rank;

    const todayStr = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const birthDateStr = st.birth_date ? new Date(st.birth_date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';

    return (
      <div key={st.id} className="bulletin-dartawhid-page">
        {/* 1. Top Official Ministry Header */}
        <div className="dt-top-header">
          <div className="dt-top-left">
            {ministryText.toUpperCase() === "MINISTERE DE L'EDUCATION NATIONALE ET DE L'ALPHABETISATION" ? (
              <>
                MINISTERE DE L'EDUCATION NATIONALE ET DE<br />
                <span style={{ textDecoration: 'underline' }}>L'ALPHABETISATION</span><br />
                {formattedDren}
              </>
            ) : (
              <>
                {ministryText}<br />
                {formattedDren}
              </>
            )}
          </div>
          <div className="dt-top-center">
            <div className="dt-top-center-title">{customTitle}</div>
            <div className="dt-top-center-period">{period || '3ème Trimestre'}</div>
          </div>
          <div className="dt-top-right">
            Année Scolaire<br />
            <strong style={{ fontSize: '11.5px' }}>{localizeDigits(academicYearStr, isAr)}</strong>
          </div>
        </div>

        {/* 2. School Identity Box */}
        <div className="dt-school-box">
          <div className="dt-school-left">
            <div className="dt-school-logo">
              <img
                src={schoolInfo?.logo_url || '/logo-coran.jpg'}
                alt="Logo"
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo-coran.jpg'; }}
              />
            </div>
            <div className="dt-school-info">
              <div className="dt-school-name-row">
                Etablissement: <strong>{schoolDisplayName}</strong>
              </div>
              <div className="dt-school-meta-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ lineHeight: 1.15, textAlign: 'center' }}>
                    Adresse<br />Postale:
                  </span>
                  <strong style={{ fontSize: '11px' }}>{(schoolInfo?.address || drenText || 'DIVO').toUpperCase()}</strong>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <span>Telephone:</span>
                  <div style={{ fontWeight: 700, lineHeight: 1.25 }}>
                    {phoneLines.map((ph, i) => (
                      <div key={i}>{localizeDigits(ph, isAr)}</div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="dt-school-right">
            <div>Code: <strong>{localizeDigits(dtCode, isAr)}</strong></div>
            <div>Statut: <strong>{dtStatut}</strong></div>
          </div>
        </div>

        {/* 3. Student Identity Box */}
        <div className="dt-student-box">
          {/* Row 1 */}
          <div className="dt-student-name">
            {st.first_name?.toUpperCase()} {st.last_name?.toUpperCase()}
          </div>
          <div className="dt-field">
            <span className="dt-field-lbl">Sexe:</span>
            <span className="dt-field-val">{st.gender || ''}</span>
          </div>
          <div className="dt-field-right">
            <span className="dt-field-lbl">Redoublant(e):</span>
            <span className="dt-field-val">{st.is_repeater === true ? 'Oui' : st.is_repeater === false ? 'Non' : ''}</span>
          </div>

          {/* Row 2 */}
          <div className="dt-field-narrow">
            <span className="dt-field-lbl">Matricule:</span>
            <span className="dt-field-val">{localizeDigits(st.matricule || '', isAr)}</span>
          </div>
          <div className="dt-field">
            <span className="dt-field-lbl">Né(e) le:</span>
            <span className="dt-field-val">{localizeDigits(birthDateStr, isAr)}</span>
          </div>
          <div className="dt-field-right">
            <span className="dt-field-lbl">Affecté(e):</span>
            <span className="dt-field-val">{usesAffectation ? (st.affecte || (st.is_assigned !== undefined ? (st.is_assigned ? 'Oui' : 'Non') : '')) : ''}</span>
          </div>

          {/* Row 3 */}
          <div className="dt-field-narrow">
            <span className="dt-field-lbl">Classe:</span>
            <span className="dt-field-val">{classData?.name || ''}</span>
          </div>
          <div className="dt-field">
            <span className="dt-field-lbl">Lieu de Naissance:</span>
            <span className="dt-field-val">{st.birth_place || ''}</span>
          </div>
          <div></div>

          {/* Row 4 */}
          <div className="dt-field-narrow">
            <span className="dt-field-lbl">Effectif:</span>
            <span className="dt-field-val">{localizeDigits(students.length, isAr)}</span>
          </div>
          <div className="dt-field">
            <span className="dt-field-lbl">Nationalité:</span>
            <span className="dt-field-val">{st.nationality || ''}</span>
          </div>
          <div></div>
        </div>

        {/* 4. Subjects & Grades Table */}
        <table className="dt-grades-table">
          <thead>
            <tr>
              <th style={{ width: '28%' }}>DISCIPLINES</th>
              <th style={{ width: '6.5%' }}>MOY</th>
              <th style={{ width: '5.5%' }}>COEF</th>
              <th style={{ width: '7.5%' }}>Total</th>
              <th style={{ width: '5.5%' }}>RANG</th>
              <th style={{ width: '14%', textAlign: 'left', paddingLeft: '5px' }}>Appréciations</th>
              <th style={{ width: '19%' }}>PROFESSEUR</th>
              <th style={{ width: '14%' }}>SIGNATURE</th>
            </tr>
          </thead>
          <tbody>
            {renderDtGroup('BILANS LETTRES', lettres)}
            {renderDtGroup('BILAN SCIENCES', sciences)}
            {renderDtGroup('AUTRES', autres)}

            <tr className="dt-totaux-row">
              <td colSpan={2} style={{ textAlign: 'center', letterSpacing: '1px' }}>
                TOTAUX
              </td>
              <td style={{ textAlign: 'center' }}>{fmtDtNum(stats.totalSubjectCoefs, 0)}</td>
              <td style={{ textAlign: 'center' }}>{fmtDtNum(stats.totalWeightedScore, 2)}</td>
              <td colSpan={2}></td>
              <td colSpan={2} style={{ textAlign: 'center', fontWeight: 500, fontSize: '10.5px' }}>
                Resultat de la Classe
              </td>
            </tr>
          </tbody>
        </table>

        {/* 5. Trimesters + Main Average + Class Result */}
        <table className="dt-summary-table">
          <tbody>
            <tr>
              {/* Trimestre 1 / 2 / 3 */}
              <td style={{ width: '34.5%', padding: 0, verticalAlign: 'top', borderRight: '1px solid #000' }}>
                <table className="dt-inner-table" style={{ fontSize: '10px' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '33.3%', borderTop: 'none', borderLeft: 'none', textAlign: 'center', fontWeight: 700 }}>Trimestre 1</th>
                      <th style={{ width: '33.3%', borderTop: 'none', textAlign: 'center', fontWeight: 700 }}>Trimestre 2</th>
                      <th style={{ width: '33.4%', borderTop: 'none', borderRight: 'none', textAlign: 'center', fontWeight: 700 }}>Trimestre 3</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ borderLeft: 'none', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        Moy: <strong>{t1Summary && t1Summary.averages[st.id] !== undefined ? fmtDtNum(t1Summary.averages[st.id], 2) : '-'}</strong>
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        Moy: <strong>{t2Summary && t2Summary.averages[st.id] !== undefined ? fmtDtNum(t2Summary.averages[st.id], 2) : '-'}</strong>
                      </td>
                      <td style={{ borderRight: 'none', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        Moy: <strong>{t3Summary && t3Summary.averages[st.id] !== undefined ? fmtDtNum(t3Summary.averages[st.id], 2) : '-'}</strong>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ borderLeft: 'none', borderBottom: 'none', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        Rang: <strong>{t1Summary && t1Summary.ranks[st.id] !== undefined ? fmtDtRank(t1Summary.ranks[st.id]) : '-'}</strong>
                      </td>
                      <td style={{ borderBottom: 'none', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        Rang: <strong>{t2Summary && t2Summary.ranks[st.id] !== undefined ? fmtDtRank(t2Summary.ranks[st.id]) : '-'}</strong>
                      </td>
                      <td style={{ borderRight: 'none', borderBottom: 'none', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        Rang: <strong>{t3Summary && t3Summary.ranks[st.id] !== undefined ? fmtDtRank(t3Summary.ranks[st.id]) : '-'}</strong>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>

              {/* Moyenne Annuelle / Trimestrielle */}
              <td style={{ width: '32.5%', padding: 0, verticalAlign: 'top', borderRight: '1px solid #000' }}>
                <table className="dt-inner-table" style={{ textAlign: 'center' }}>
                  <tbody>
                    <tr>
                      <td style={{ borderTop: 'none', borderLeft: 'none', borderRight: 'none', fontSize: '11.5px', padding: '3px 4px' }}>
                        {isThirdTrimester ? 'Moyenne annuelle' : 'Moyenne trimestrielle'}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ borderLeft: 'none', borderRight: 'none', fontSize: '13px', fontWeight: 700, padding: '4px' }}>
                        {fmtDtNum(displayedMainAvg, 2, true)} <span style={{ marginLeft: '6px' }}>/20</span>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ borderBottom: 'none', borderLeft: 'none', borderRight: 'none', padding: '3px 14px', fontSize: '11px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
                          <span>Rang:</span>
                          <strong>{showRank ? fmtDtRank(displayedMainRank) : '-'}</strong>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>

              {/* Résultat de la Classe */}
              <td style={{ width: '33%', padding: 0, verticalAlign: 'top' }}>
                {showClassStats ? (
                  <table className="dt-inner-table" style={{ fontSize: '10px' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: '42%', borderTop: 'none', borderLeft: 'none', paddingLeft: '6px' }}>Moyenne</td>
                        <td style={{ width: '58%', borderTop: 'none', borderRight: 'none', textAlign: 'center', fontWeight: 600 }}>{fmtDtNum(classAvg, 2, true)}</td>
                      </tr>
                      <tr>
                        <td style={{ borderLeft: 'none', paddingLeft: '6px' }}>Min:</td>
                        <td style={{ borderRight: 'none', textAlign: 'center', fontWeight: 600 }}>{fmtDtNum(classMin, 2, true)}</td>
                      </tr>
                      <tr>
                        <td style={{ borderLeft: 'none', borderBottom: 'none', paddingLeft: '6px' }}>Max:</td>
                        <td style={{ borderRight: 'none', borderBottom: 'none', textAlign: 'center', fontWeight: 600 }}>{fmtDtNum(classMax, 2, true)}</td>
                      </tr>
                    </tbody>
                  </table>
                ) : (
                  <div style={{ padding: '12px', textAlign: 'center', color: '#64748b' }}>Statistiques masquées</div>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        {/* 6. Mentions & Distinctions | Décision de fin d'année | Chef d'établissement */}
        {showSignatures && (
          <table className="dt-bottom-table">
            <tbody>
              <tr>
                {/* Left: Mentions du conseil de classe */}
                <td style={{ width: '34.5%', verticalAlign: 'top', padding: 0, borderRight: '1px solid #000' }}>
                  <div style={{ textAlign: 'center', padding: '3px 4px', borderBottom: '1px solid #000', fontSize: '10.5px', lineHeight: 1.25 }}>
                    <div>Mentions du conseil de classe</div>
                    <div>Distinctions</div>
                  </div>
                  <table className="dt-mentions-table">
                    <tbody>
                      <tr>
                        <td style={{ width: '15%', borderLeft: 'none', textAlign: 'center' }}></td>
                        <td style={{ width: '85%', borderRight: 'none' }}>Tableau d'honneur + félicitations</td>
                      </tr>
                      <tr>
                        <td style={{ borderLeft: 'none', textAlign: 'center' }}></td>
                        <td style={{ borderRight: 'none' }}>Tableau d'honneur + Encouragement</td>
                      </tr>
                      <tr>
                        <td style={{ borderLeft: 'none', textAlign: 'center' }}></td>
                        <td style={{ borderRight: 'none' }}>Tableau d'honneur</td>
                      </tr>
                      <tr>
                        <td style={{ borderLeft: 'none', textAlign: 'center' }}></td>
                        <td style={{ borderRight: 'none' }}>SANCTION</td>
                      </tr>
                      <tr>
                        <td style={{ borderLeft: 'none', textAlign: 'center' }}></td>
                        <td style={{ borderRight: 'none' }}>Avertissement travail</td>
                      </tr>
                      <tr>
                        <td style={{ borderLeft: 'none', textAlign: 'center' }}></td>
                        <td style={{ borderRight: 'none' }}>Avertissement conduite</td>
                      </tr>
                      <tr>
                        <td style={{ borderLeft: 'none', textAlign: 'center' }}></td>
                        <td style={{ borderRight: 'none' }}>Blame travail</td>
                      </tr>
                      <tr>
                        <td style={{ borderLeft: 'none', borderBottom: 'none', textAlign: 'center' }}></td>
                        <td style={{ borderRight: 'none', borderBottom: 'none' }}>Blame conduite</td>
                      </tr>
                    </tbody>
                  </table>
                </td>

                {/* Center: Décision de fin d'année */}
                <td style={{ width: '32.5%', verticalAlign: 'top', textAlign: 'center', padding: '8px 8px', borderRight: '1px solid #000' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '168px' }}>
                    <div>
                      <div style={{ fontSize: '12px', textDecoration: 'underline', marginBottom: '12px' }}>
                        {isThirdTrimester ? "Decision de fin d'année" : "Décision du conseil"}
                      </div>
                      <div style={{ fontSize: '11px', marginBottom: '6px' }}>
                        {isThirdTrimester
                          ? (displayedMainAvg >= 10 ? 'Admis(e) en classe superieure' : 'Redoublement conseillé')
                          : getAppreciation(displayedMainAvg, 20)}
                      </div>
                      <div style={{ fontSize: '11px' }}>
                        {isThirdTrimester ? 'Voir CNO' : ''}
                      </div>
                    </div>

                    <div style={{ fontSize: '11px' }}>Professeur principal</div>

                    <div style={{ fontSize: '11px', textDecoration: principalTeacher ? 'underline' : 'none', fontWeight: 600 }}>
                      {principalTeacher ? principalTeacher.toUpperCase() : ''}
                    </div>
                  </div>
                </td>

                {/* Right: Chef d'établissement */}
                <td style={{ width: '33%', verticalAlign: 'top', textAlign: 'center', padding: '8px 8px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '168px' }}>
                    <div style={{ fontSize: '11px' }}>Chef d'etablissement</div>

                    <div>
                      <div style={{ fontSize: '10.5px', marginBottom: '2px' }}>
                        Fait a {cityStr} le:
                      </div>
                      <div style={{ fontSize: '11px', fontWeight: 700, marginBottom: '6px' }}>
                        {localizeDigits(todayStr, isAr)}
                      </div>
                      <div style={{ fontSize: '11px', fontWeight: 700 }}>
                        Le Directeur des Etudes
                      </div>
                    </div>

                    {stampUrl && (
                      <div style={{ margin: '2px 0' }}>
                        <img src={stampUrl} alt="Cachet" style={{ maxHeight: '38px', maxWidth: '90px', objectFit: 'contain', opacity: 0.85 }} />
                      </div>
                    )}

                    <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>
                      {directorName}
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    );
  };

  // ----------------------------------------------------
  // TEMPLATE 1: MODÈLE CLASSIQUE / OFFICIEL
  // ----------------------------------------------------
  const renderClassic = (st: any) => {
    const stats = studentStats[st.id];
    const studentSubjs = subjects.filter(s => stats.subjects[s] !== undefined);
    const lettres = studentSubjs.filter(s => categorizeSubject(s) === 'LETTRES');
    const sciences = studentSubjs.filter(s => categorizeSubject(s) === 'SCIENCES');
    const autres = studentSubjs.filter(s => categorizeSubject(s) === 'AUTRES');

    const calculateGroupTotal = (group: string[]) => {
      let tMoy = 0;
      let tCoef = 0;
      group.forEach(s => {
        const val = stats.subjects[s];
        const coef = getSubjectCoef(s);
        if (val !== undefined && val !== null) {
          const maxScore = subjectMaxScores[s] || 20;
          const val20 = (val / maxScore) * 20;
          tMoy += val20 * coef;
          tCoef += coef;
        }
      });
      return { tMoy, tCoef };
    };

    const renderSubjectRow = (s: string) => {
      const val = stats.subjects[s];
      const coef = getSubjectCoef(s);
      const total = val * coef;
      const sRank = subjectRanks[s]?.[st.id];
      const teacherName = getTeacherName(s);
      const maxScore = subjectMaxScores[s] || 20;

      return (
        <tr key={s}>
          <td style={{ textAlign: isAr ? 'right' : 'left', paddingLeft: isAr ? '0' : '8px', paddingRight: isAr ? '8px' : '0', fontWeight: 'bold' }}>{translateBulletinWord(s)}</td>
          <td>{formatNum(val, 1)}{maxScore !== 20 ? ' /' + maxScore : ''}</td>
          <td>{formatNum(coef, 0)}</td>
          <td>{formatNum(total, 1)}{maxScore !== 20 ? ' /' + (maxScore * coef) : ''}</td>
          {showRank && <td>{sRank ? getRankStr(sRank) : '-'}</td>}
          <td>{getAppreciation(val, maxScore)}</td>
          {showTeacherNames && <td style={{ fontSize: '0.75rem', color: '#334155' }}>{teacherName}</td>}
          <td></td>
        </tr>
      );
    };

    const renderGroup = (title: string, group: string[]) => {
      if (group.length === 0) return null;
      const { tMoy } = calculateGroupTotal(group);
      const colSpanLeft = 3;
      const colSpanRight = (showRank ? 1 : 0) + 1 + (showTeacherNames ? 1 : 0) + 1;

      return (
        <React.Fragment key={title}>
          {group.map(renderSubjectRow)}
          {title !== 'AUTRES' && (
            <tr className="bulletin-group-header">
              <td colSpan={colSpanLeft} style={{ fontWeight: 'bold', textAlign: 'center', backgroundColor: '#dcfce7' }}>
                {isAr ? 'حصيلة ' + translateBulletinWord(title) : 'BILANS ' + title.toUpperCase()}
              </td>
              <td style={{ fontWeight: 'bold', textAlign: 'center', backgroundColor: '#dcfce7' }}>
                {formatNum(tMoy, 1)}
              </td>
              <td colSpan={colSpanRight} style={{ backgroundColor: '#dcfce7' }}></td>
            </tr>
          )}
        </React.Fragment>
      );
    };

    return (
      <div key={st.id} className="bulletin-classic-page" dir={isAr ? "rtl" : "ltr"}>
        {/* 1. Header Row */}
        <div className="bulletin-classic-header">
          <div className="header-left">
            {ministryText}<br />
            <strong>{drenText ? `DREN ${drenText.toUpperCase()}` : ''}</strong>
          </div>
          <div className="header-center">
            <h2 style={{ color: brandColor }}>{customTitle.toUpperCase()}</h2>
            <h3>{period || '3ème Trimestre'}</h3>
          </div>
          <div className="header-right">
            {translateBulletinWord("Année Scolaire")}<br />
            <strong>{localizeDigits(schoolInfo?.academic_year || `${new Date().getFullYear() - 1} - ${new Date().getFullYear()}`, isAr)}</strong>
          </div>
        </div>

        {/* 2. School Info */}
        <div className="bulletin-classic-school" style={{ borderColor: brandColor }}>
          <div className="school-logo">
            <img
              src={schoolInfo?.logo_url || '/logo-coran.jpg'}
              alt="Logo"
              style={{ width: '75px', height: '75px', borderRadius: '50%', objectFit: 'contain' }}
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo-coran.jpg'; }}
            />
          </div>
          <div className="school-details">
            <p>{translateBulletinWord("Etablissement")}: <strong>{(schoolInfo?.school_name || schoolInfo?.name || "ÉTABLISSEMENT SCOLAIRE").toUpperCase()}</strong></p>
            <div style={{ display: 'flex', gap: '30px', marginTop: '6px', fontSize: '0.8rem' }}>
              <p>{translateBulletinWord("Adresse Postale")}: <strong>{schoolInfo?.address || drenText}</strong></p>
              <p>{translateBulletinWord("Telephone")}: <strong>{localizeDigits(schoolInfo?.phone || '-', isAr)}</strong></p>
            </div>
          </div>
          <div className="school-statut">
            {showPhoto && st.photo_url ? (
              <img src={st.photo_url} alt="Élève" style={{ width: '55px', height: '65px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #ccc' }} />
            ) : null}
            <div>
              <p>Code: <strong>{localizeDigits(schoolInfo?.code || (schoolInfo?.id ? String(schoolInfo.id).substring(0, 6).toUpperCase() : '198192'), isAr)}</strong></p>
              <p>Statut: <strong>{schoolStatut}</strong></p>
            </div>
          </div>
        </div>

        {/* 3. Student Info */}
        <div className="bulletin-classic-student" style={{ borderColor: brandColor }}>
          <div className="student-profile-header">
            <span className="student-fullname">{st.first_name?.toUpperCase()} {st.last_name?.toUpperCase()}</span>
            <span>Sexe: <strong>{st.gender || 'F'}</strong></span>
            <span>Redoublant(e): <strong>{st.is_repeater ? 'Oui' : 'Non'}</strong></span>
            {usesAffectation && (
              <span>Affecté(e): <strong>{getStudentAffecteStatus(st, false)}</strong></span>
            )}
          </div>
          <div className="student-profile-grid">
            <div>{translateBulletinWord("Matricule")}: <strong>{localizeDigits(st.matricule || st.id.substring(0, 8).toUpperCase(), isAr)}</strong></div>
            <div>{translateBulletinWord("Né(e) le")}: <strong>{st.birth_date ? localizeDigits(new Date(st.birth_date).toLocaleDateString(isAr ? 'ar-EG' : 'fr-FR'), isAr) : '-'}</strong></div>
            <div>{translateBulletinWord("Lieu de Naissance")}: <strong>{st.birth_place || '-'}</strong></div>
            <div>{translateBulletinWord("Classe")}: <strong>{classData?.name || '-'}</strong></div>
            <div>{translateBulletinWord("Effectif")}: <strong>{formatNum(students.length, 0)}</strong></div>
            <div>{translateBulletinWord("Nationalité")}: <strong>{st.nationality || 'Ivoirienne'}</strong></div>
          </div>
        </div>

        {/* 4. Grades Table */}
        <table className="bulletin-classic-table">
          <thead>
            <tr style={{ backgroundColor: '#f8fafc' }}>
              <th style={{ width: '24%' }}>{translateBulletinWord("DISCIPLINES")}</th>
              <th style={{ width: '8%' }}>{translateBulletinWord("MOY")}</th>
              <th style={{ width: '7%' }}>{translateBulletinWord("COEF")}</th>
              <th style={{ width: '9%' }}>{translateBulletinWord("Total")}</th>
              {showRank && <th style={{ width: '7%' }}>{translateBulletinWord("RANG")}</th>}
              <th style={{ width: '18%' }}>{translateBulletinWord("Appréciations")}</th>
              {showTeacherNames && <th style={{ width: '17%' }}>{translateBulletinWord("PROFESSEUR")}</th>}
              <th style={{ width: '10%' }}>{translateBulletinWord("SIGNATURE")}</th>
            </tr>
          </thead>
          <tbody>
            {renderGroup('LETTRES', lettres)}
            {renderGroup('SCIENCES', sciences)}
            {renderGroup('AUTRES', autres)}

            <tr className="bulletin-classic-totaux">
              <td colSpan={2} style={{ fontWeight: 'bold', textTransform: 'uppercase' }}>TOTAUX</td>
              <td style={{ fontWeight: 'bold' }}>{formatNum(stats.totalSubjectCoefs, 0)}</td>
              <td style={{ fontWeight: 'bold' }}>{formatNum(stats.totalWeightedScore, 1)}</td>
              <td colSpan={(showRank ? 1 : 0) + 1 + (showTeacherNames ? 1 : 0) + 1}></td>
            </tr>
          </tbody>
        </table>

        {/* 5. Averages & Ranks Box */}
        <table className="bulletin-classic-table bulletin-classic-bottom-table">
          <tbody>
            <tr>
              <td style={{ width: '38%', verticalAlign: 'top', padding: 0 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', border: 'none', fontSize: '0.78rem' }}>
                  <thead>
                    <tr>
                      <th style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', width: '33%' }}>Trimestre 1</th>
                      <th style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', width: '33%' }}>Trimestre 2</th>
                      <th style={{ border: 'none', borderBottom: '1px solid black', width: '34%' }}>Trimestre 3</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', textAlign: 'center' }}>Moy: <strong>{period === '1er Trimestre' ? formatNum(stats.generalAverage, 2) : '-'}</strong></td>
                      <td style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', textAlign: 'center' }}>Moy: <strong>{period === '2ème Trimestre' ? formatNum(stats.generalAverage, 2) : '-'}</strong></td>
                      <td style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center' }}>Moy: <strong>{period === '3ème Trimestre' ? formatNum(stats.generalAverage, 2) : '-'}</strong></td>
                    </tr>
                    {showRank && (
                      <tr>
                        <td style={{ border: 'none', borderRight: '1px solid black', textAlign: 'center' }}>Rang: <strong>{period === '1er Trimestre' ? getRankStr(stats.rank) : '-'}</strong></td>
                        <td style={{ border: 'none', borderRight: '1px solid black', textAlign: 'center' }}>Rang: <strong>{period === '2ème Trimestre' ? getRankStr(stats.rank) : '-'}</strong></td>
                        <td style={{ border: 'none', textAlign: 'center' }}>Rang: <strong>{period === '3ème Trimestre' ? getRankStr(stats.rank) : '-'}</strong></td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </td>
              <td style={{ width: '32%', textAlign: 'center', verticalAlign: 'middle', borderLeft: '2px solid black', borderRight: '2px solid black', padding: '6px', backgroundColor: '#f8fafc' }}>
                <p style={{ fontWeight: 'bold', marginBottom: '4px', fontSize: '0.85rem' }}>Moyenne {period.includes('3ème') ? 'annuelle' : 'trimestrielle'}</p>
                <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '4px 0', color: brandColor }}>{formatNum(stats.generalAverage, 2)} /20</p>
                {showRank && <p style={{ margin: 0 }}>Rang: <strong style={{ fontSize: '1.1rem' }}>{getRankStr(stats.rank)}</strong></p>}
              </td>
              <td style={{ width: '30%', verticalAlign: 'top', padding: 0 }}>
                {showClassStats ? (
                  <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse', border: 'none', fontSize: '0.78rem' }}>
                    <thead>
                      <tr><th colSpan={2} style={{ border: 'none', borderBottom: '1px solid black' }}>Résultat de la Classe</th></tr>
                    </thead>
                    <tbody>
                      <tr><td style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', padding: '2px 4px' }}>Moyenne</td><td style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center', fontWeight: 'bold' }}>{formatNum(classAvg, 2)}</td></tr>
                      <tr><td style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', padding: '2px 4px' }}>Min</td><td style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center' }}>{formatNum(classMin, 2)}</td></tr>
                      <tr><td style={{ border: 'none', borderRight: '1px solid black', padding: '2px 4px' }}>Max</td><td style={{ border: 'none', textAlign: 'center' }}>{formatNum(classMax, 2)}</td></tr>
                    </tbody>
                  </table>
                ) : (
                  <div style={{ padding: '10px', textAlign: 'center', fontSize: '0.8rem', color: '#64748b' }}>Statistiques masquées</div>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        {/* 6. Signatures & Honor Roll Box */}
        {showSignatures && (
          <table className="bulletin-classic-table bulletin-classic-bottom-table" style={{ borderTop: 'none' }}>
            <tbody>
              <tr>
                <td style={{ width: '38%', verticalAlign: 'top', padding: 0 }}>
                  {showHonorRoll ? (
                    <table style={{ width: '100%', borderCollapse: 'collapse', border: 'none', fontSize: '0.72rem' }}>
                      <thead>
                        <tr>
                          <th style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center', padding: '2px' }}>Distinctions & Mentions</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ backgroundColor: stats.generalAverage >= 14 ? '#dcfce7' : 'transparent' }}>
                          <td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px' }}>Tableau d'honneur + félicitations {stats.generalAverage >= 16 ? '⭐' : ''}</td>
                        </tr>
                        <tr style={{ backgroundColor: stats.generalAverage >= 12 && stats.generalAverage < 14 ? '#dcfce7' : 'transparent' }}>
                          <td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px' }}>Tableau d'honneur + Encouragement</td>
                        </tr>
                        <tr style={{ backgroundColor: stats.generalAverage >= 10 && stats.generalAverage < 12 ? '#f1f5f9' : 'transparent' }}>
                          <td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px' }}>Tableau d'honneur</td>
                        </tr>
                        <tr><td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px', fontWeight: 'bold', backgroundColor: '#f8fafc' }}>SANCTION</td></tr>
                        <tr><td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px' }}>Avertissement travail</td></tr>
                        <tr><td style={{ border: 'none', padding: '2px 6px' }}>Blâme conduite</td></tr>
                      </tbody>
                    </table>
                  ) : (
                    <div style={{ padding: '12px', fontSize: '0.75rem', color: '#64748b' }}>Appréciation globale : <strong>{getAppreciation(stats.generalAverage, 20)}</strong></div>
                  )}
                </td>
                <td style={{ width: '32%', textAlign: 'center', verticalAlign: 'top', padding: '6px', borderLeft: '2px solid black', borderRight: '2px solid black' }}>
                  <p style={{ fontWeight: 'bold', textDecoration: 'underline', marginBottom: '8px', fontSize: '0.85rem' }}>Décision de fin d'année</p>
                  <p style={{ marginBottom: '6px', fontSize: '0.8rem' }}>Admis(e) en classe supérieure</p>
                  <p style={{ fontSize: '0.75rem', fontStyle: 'italic', color: '#64748b', marginBottom: '24px' }}>Observations</p>
                  <p style={{ fontWeight: 'bold', fontSize: '0.8rem', margin: 0 }}>Professeur principal</p>
                </td>
                <td style={{ width: '30%', textAlign: 'center', verticalAlign: 'top', padding: '6px', position: 'relative' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                    <div>
                      <p style={{ fontWeight: 'bold', fontSize: '0.82rem', margin: '0 0 2px 0' }}>Chef d'établissement</p>
                    </div>

                    <div style={{ margin: '10px 0' }}>
                      <p style={{ fontSize: '0.75rem', margin: 0 }}>Fait à {schoolInfo?.city || drenText}, le :</p>
                      <p style={{ fontWeight: 'bold', fontSize: '0.8rem', marginTop: '2px' }}>{localizeDigits(new Date().toLocaleDateString(isAr ? 'ar-EG' : 'fr-FR'), isAr)}</p>
                    </div>

                    {stampUrl && (
                      <div style={{ margin: '4px 0' }}>
                        <img src={stampUrl} alt="Cachet" style={{ maxHeight: '45px', maxWidth: '100px', objectFit: 'contain', opacity: 0.85 }} />
                      </div>
                    )}

                    <div>
                      <p style={{ fontWeight: 'bold', fontSize: '0.8rem', margin: '0 0 2px 0' }}>Le Directeur des Etudes</p>
                      <p style={{ fontSize: '0.82rem', fontWeight: 'bold', textTransform: 'uppercase', marginTop: '10px' }}>{schoolInfo?.principal_name || schoolInfo?.studies_director_name || 'LA DIRECTION'}</p>
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    );
  };

  // ----------------------------------------------------
  // TEMPLATE 2: MODÈLE FRANCO-ARABE / BILINGUE
  // ----------------------------------------------------
  // ----------------------------------------------------
  // TEMPLATE 2: MODÈLE FRANCO-ARABE / BILINGUE (INSPIRÉ DU MODÈLE CLASSIQUE)
  // ----------------------------------------------------
  const getSubjectArabicName = (subject: string) => {
    const s = (subject || '').trim();
    const map: Record<string, string> = {
      "Coran": "التجويد",
      "Le Coran": "القرآن",
      "CORAN": "القرآن",
      "Mémorisation": "الحفظ",
      "Memorisation": "الحفظ",
      "Exégèse": "التفسير",
      "L'Exégèse": "التفسير",
      "Règles récitation Coran": "المجودة",
      "Hadith": "الحديث",
      "Le Hadith": "الحديث",
      "HADITH": "الحديث",
      "Tawhid": "التوحيد",
      "Unicité de Dieu": "التوحيد",
      "unicité de Dieu": "التوحيد",
      "L'Unicité": "التوحيد",
      "L'Unicité - Tawhid": "التوحيد",
      "TAWHID": "التوحيد",
      "Biographie du Prophète": "السيرة",
      "Fiqh": "الفقه",
      "La Jurisprudence": "الفقه",
      "La Jurisprudence - Fiqh": "الفقه",
      "FIQH": "الفقه",
      "Calcul": "الحساب",
      "Le Calcul": "الحساب",
      "CALCUL": "الحساب",
      "Enseignant pour enfants": "معلم الأطفال",
      "Enseignant de lecture": "معلم القراءة",
      "La Calligraphie": "الخط",
      "Calligraphie": "الخط",
      "L'Orthographe/Dictée": "الإملاء",
      "Orthographe/Dictée": "الإملاء",
      "Orthographe": "الإملاء",
      "Mathématiques": "الرياضيات",
      "Maths": "الرياضيات",
      "Français": "الفرنسية",
      "Lecture": "القراءة",
      "Arabe": "اللغة العربية",
      "Langue Arabe": "اللغة العربية",
      "Langue Mandingue": "انكو",
      "Langue Mading": "انكو",
      "N'ko": "انكو",
      "Histoire-Géographie": "التاريخ والجغرافيا",
      "Histoire": "التاريخ",
      "Géographie": "الجغرافيا",
      "Physique-Chimie": "الفيزياء والكيمياء",
      "SVT": "علوم الحياة والأرض",
      "Sciences": "العلوم الطبيعية",
      "EPS": "التربية البدنية",
      "Sport": "الرياضة",
      "Morale": "التربية الإسلامية والأخلاق",
      "Conduite": "السلوك والمواظبة",
      "Sirah": "السيرة",
      "Tajwid": "التجويد",
      "Dictée": "الإملاء",
      "Dicte": "الإملاء",
      "Ecriture": "الكتابة",
      "Écriture": "الكتابة",
      "Grammaire": "النحو والصرف",
      "Conjugaison": "الصرف",
      "Poésie": "المحفوظات والأناشيد",
      "Informatique": "الإعلام الآلي",
      "Anglais": "اللغة الإنجليزية",
      "Philosophie": "الفلسفة"
    };
    return map[s] || translateBulletinWord(s);
  };

  // ----------------------------------------------------
  // TEMPLATE 1D: MODÈLE RAYAT AL-ISLAM (RAYAT2EXAM)
  // ----------------------------------------------------
  const renderRayatExam = (st: any) => {
    const stats = studentStats[st.id];
    const rT1 = t1Summary || computePeriodStats('1er Semestre');
    const rT2 = t2Summary || computePeriodStats('2ème Semestre');
    const rT3 = t3Summary;
    const hasT3 = Boolean(rT3 && Object.keys(rT3.averages || {}).length > 0);

    const allSubjSet = new Set<string>([
      ...(rT1?.subjects || []),
      ...(rT2?.subjects || []),
      ...(rT3?.subjects || []),
      ...subjects
    ]);
    const studentSubjs = Array.from(allSubjSet).filter(
      s =>
        rT1?.subjScores?.[s]?.[st.id] !== undefined ||
        rT2?.subjScores?.[s]?.[st.id] !== undefined ||
        rT3?.subjScores?.[s]?.[st.id] !== undefined ||
        stats.subjects[s] !== undefined
    );

    const getFrRayatName = (subj: string) => {
      const raw = String(subj || '').normalize('NFC').trim();
      const k = normalizeSubjectKey(subj);
      if (raw === 'حفظ القرآن الكريم' || raw === 'حفظ القرآن' || k.includes('memorisation')) return 'Mémorisation du Coran';
      if (raw === 'ترتيل القرآن' || raw === 'التجويد' || k.includes('tajwid')) return 'Récitation / Tajwid';
      if (raw === 'تفسير القرآن' || raw === 'التفسير' || k.includes('exegese')) return 'Exégèse du Coran';
      if (raw === 'أصول التفسير') return "Principes d'Exégèse";
      if (raw === 'القرآن' || raw === 'القران' || k.includes('coran') || raw.includes('قرآن')) return 'Le Coran';
      if (raw === 'مصطلح الحديث') return 'Terminologie du Hadith';
      if (raw === 'الحديث' || k.includes('hadith')) return 'Le Hadith';
      if (raw === 'التوحيد' || k.includes('tawhid') || k.includes('unicite')) return "L'Unicité - Tawhid";
      if (raw === 'أصول الفقه') return 'Fondements du Fiqh';
      if (raw === 'الفقه' || k.includes('fiqh') || k.includes('jurisprudence')) return 'La Jurisprudence - Fiqh';
      if (raw === 'الفرائض') return 'Successions (Faraïd)';
      if (raw === 'الأديان الفرق' || raw === 'الأديان والفرق') return 'Religions et Sectes';
      if (raw === 'السيرة النبوية' || raw === 'السيرة' || k.includes('sirah')) return 'Biographie du Prophète';
      if (raw === 'النحو') return 'Grammaire Arabe';
      if (raw === 'الصرف') return 'Morphologie (Sarf)';
      if (raw === 'البلاغة') return 'Rhétorique (Balagha)';
      if (raw === 'النصوص والأدب') return 'Textes et Littérature';
      if (raw === 'الإنشاء والمطالعة') return 'Rédaction et Lecture';
      if (raw === 'المطالعة' || raw === 'القراءة') return 'Lecture';
      if (raw === 'المحادثة') return 'Expression Orale';
      if (raw === 'طرق التدريس') return 'Pédagogie / Didactique';
      if (raw === 'الخطابة') return 'Art Oratoire';
      if (raw === 'التاريخ' || k === 'histoire') return 'Histoire';
      if (raw === 'التربية') return 'Éducation';
      if (raw === 'العلوم' || k === 'sciences') return 'Sciences';
      if (raw === 'الجغرافية' || k === 'geographie') return 'Géographie';
      if (raw === 'الحساب' || raw === 'الرياضيات' || k === 'calcul' || k === 'le calcul') return raw === 'الرياضيات' ? 'Mathématiques' : 'Le Calcul';
      if (raw === 'الفرنسية') return 'Français';
      if (raw === 'الإنجليزية' || k === 'anglais') return 'Anglais';
      if (raw === 'الرسم') return 'Dessin';
      if (raw.includes('أنكو') || raw.includes('انكو')) return "Langue N'ko";
      if (raw === 'التكوين') return 'Formation';
      if (raw === 'السلوك') return 'Conduite';
      if (raw.includes('معلم الأطفال') || raw.includes('معلم الاطفال') || k.includes('enseignant pour enfants')) return 'Enseignant pour enfants';
      if (raw.includes('معلم القراءة') || k.includes('enseignant de lecture')) return 'Enseignant de lecture';
      if (raw === 'الخط' || k.includes('calligraphie')) return 'La Calligraphie';
      if (raw === 'الإملاء' || raw === 'الاملاء' || k.includes('orthographe') || k.includes('dictee')) return "L'Orthographe/Dictée";
      return subj;
    };

    const getArRayatName = (subj: string) => {
      const k = normalizeSubjectKey(subj);
      if (/[\u0600-\u06FF]/.test(subj)) return subj;
      if (k.includes('coran')) return 'القرآن';
      if (k.includes('hadith')) return 'الحديث';
      if (k.includes('tawhid') || k.includes('unicite')) return 'التوحيد';
      if (k.includes('fiqh') || k.includes('jurisprudence')) return 'الفقه';
      if (k.includes('calcul')) return 'الحساب';
      if (k.includes('enseignant pour enfants')) return 'معلم الأطفال';
      if (k.includes('enseignant de lecture')) return 'معلم القراءة';
      if (k.includes('calligraphie')) return 'الخط';
      if (k.includes('orthographe') || k.includes('dictee')) return 'الإملاء';
      return getSubjectArabicName(subj);
    };

    const fmtScore = (val: number | undefined, useArabic: boolean) => {
      if (val === undefined || val === null || isNaN(val)) return '';
      const rounded = Number(val.toFixed(1));
      const formatted = new Intl.NumberFormat('fr-FR', {
        minimumFractionDigits: rounded % 1 === 0 ? 0 : 1,
        maximumFractionDigits: 1
      }).format(rounded);
      return useArabic ? toArDigits(formatted) : formatted;
    };

    const fmtMoy = (val: number | undefined, useArabic: boolean) => {
      if (val === undefined || val === null || isNaN(val)) return '-';
      const formatted = new Intl.NumberFormat('fr-FR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(val);
      return useArabic ? toArDigits(formatted) : formatted;
    };

    const fmtRank = (rk: number | undefined, useArabic: boolean) => {
      if (rk === undefined || rk === null || isNaN(rk)) return '-';
      return useArabic ? toArDigits(rk) : String(rk);
    };

    const t1Total = rT1?.totals?.[st.id];
    const t2Total = rT2?.totals?.[st.id];
    const t3Total = rT3?.totals?.[st.id];
    const t1Avg = rT1?.averages?.[st.id];
    const t2Avg = rT2?.averages?.[st.id];
    const t3Avg = rT3?.averages?.[st.id];
    const t1Rk = rT1?.ranks?.[st.id];
    const t2Rk = rT2?.ranks?.[st.id];
    const t3Rk = rT3?.ranks?.[st.id];

    const availableAvgs = [t1Avg, t2Avg, t3Avg].filter((v): v is number => v !== undefined && v !== null && !isNaN(v));
    const annualAvg = availableAvgs.length > 0
      ? availableAvgs.reduce((a, b) => a + b, 0) / availableAvgs.length
      : stats.generalAverage;

    const annualTotalsSum = [t1Total, t2Total, t3Total]
      .filter((v): v is number => v !== undefined && v !== null && !isNaN(v))
      .reduce((a, b) => a + b, 0);

    const annualRank = (() => {
      const rows = students.map(sItem => {
        const vals = [rT1?.averages?.[sItem.id], rT2?.averages?.[sItem.id], rT3?.averages?.[sItem.id]]
          .filter((v): v is number => v !== undefined && v !== null && !isNaN(v));
        const a = vals.length > 0 ? vals.reduce((x, y) => x + y, 0) / vals.length : (studentStats[sItem.id]?.generalAverage || 0);
        return { id: sItem.id, avg: a };
      });
      rows.sort((a, b) => b.avg - a.avg);
      const foundIdx = rows.findIndex(r => r.id === st.id);
      return foundIdx >= 0 ? foundIdx + 1 : stats.rank;
    })();

    const getRyFrMention = (avg: number | undefined) => {
      if (avg === undefined || avg === null || isNaN(avg)) return '-';
      if (avg >= 16) return 'Excellent';
      if (avg >= 14) return 'Très Bien';
      if (avg >= 12) return 'Assez Bien';
      if (avg >= 10) return 'Passable';
      if (avg >= 8) return 'Insuffisant';
      return 'Faible';
    };

    const getRyArMention = (avg: number | undefined) => {
      if (avg === undefined || avg === null || isNaN(avg)) return '-';
      if (avg >= 16) return 'ممتاز';
      if (avg >= 14) return 'جيد جدا';
      if (avg >= 12) return 'جيد';
      if (avg >= 10) return 'مقبول';
      if (avg >= 8) return 'غير كاف';
      return 'ضعيف';
    };

    const periodAr =
      period === '1er Trimestre' ? 'الفترة الأولى'
        : period === '2ème Trimestre' ? 'الفترة الثانية'
          : period === '3ème Trimestre' ? 'الفترة الثالثة'
            : period === '1er Semestre' ? 'الفصل الأول'
              : period === '2ème Semestre' ? 'الفصل الثاني'
                : (period || 'الفترة الثانية');

    const schoolNameAr = schoolInfo?.school_name_ar || 'مدرسة راية الإسلام';
    const schoolNameFr = (() => {
      const raw = (schoolInfo?.school_name || schoolInfo?.name || '').trim();
      if (!raw || raw.toUpperCase() === 'RAYAT2 EXAMAIN') return 'MADRADDAT RAYATIL ISLAM';
      return raw.toUpperCase();
    })();

    const academicYearStr = schoolInfo?.academic_year || `${new Date().getFullYear()} - ${new Date().getFullYear() + 1}`;
    const todayFr = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const cityFr = schoolInfo?.city || 'Divo';
    const cityAr = schoolInfo?.city_ar || 'ديفو';
    const isAdmitted = annualAvg >= 10;

    return (
      <div key={st.id} className="bulletin-rayat-page">
        {/* 1. Official Ministry Bilingual Header */}
        <div className="ry-top-grid">
          <div style={{ width: '37%' }}>
            <div>REPUBLIQUE DE CÔTE D'IVOIRE</div>
            <div>Union--Discipline--Travail</div>
            <div>MINISTERE DE L'EDUCATION NATIONALE</div>
          </div>
          <div style={{ width: '26%', fontSize: '15px', fontWeight: 700, paddingTop: '2px' }}>
            ! الله أكبر
          </div>
          <div style={{ width: '37%' }} dir="rtl">
            <div>جمهورية كوت ديفوار</div>
            <div>اتحاد - نظام - عمل</div>
            <div>وزارة التربية الوطنية</div>
          </div>
        </div>

        {/* 2. School Name & Title */}
        <div style={{ textAlign: 'center', margin: '2px 0 4px 0' }}>
          <div style={{ fontSize: '21px', fontWeight: 700, fontStyle: 'italic' }} dir="rtl">
            {schoolNameAr}
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700, fontStyle: 'italic', marginTop: '2px' }}>
            {schoolNameFr}
          </div>
          <div style={{ fontSize: '16px', fontWeight: 700, marginTop: '4px' }} dir="rtl">
            كشف الدرجات
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700 }} dir="rtl">
            {periodAr}
          </div>
        </div>

        {/* 3. Student Identity Rows */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: '13.5px', fontWeight: 700, fontStyle: 'italic', marginBottom: '2px' }}>
          <div style={{ width: '28%' }}></div>
          <div style={{ width: '32%', textAlign: 'center' }} dir="rtl">
            متريكيل: &nbsp;&nbsp;&nbsp; {st.matricule || '-'}
          </div>
          <div style={{ width: '40%', textAlign: 'right', paddingRight: '10px' }} dir="rtl">
            الاسم: &nbsp;&nbsp;&nbsp; {st.first_name || ''} {st.last_name || ''}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: '13px', fontWeight: 700, fontStyle: 'italic', marginBottom: '2px' }}>
          <div style={{ width: '28%', textAlign: 'center' }}>{academicYearStr}</div>
          <div style={{ width: '32%', textAlign: 'center', fontSize: '14px' }} dir="rtl">العام الدراسي</div>
          <div style={{ width: '40%', textAlign: 'center', fontSize: '14px' }} dir="rtl">{classData?.name || ''}</div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
          <div style={{ display: 'flex', gap: '48px', paddingLeft: '55px' }}>
            <span>Effectif</span>
            <span>{students.length}</span>
          </div>
          <div style={{ display: 'flex', gap: '36px', paddingRight: '55px' }} dir="rtl">
            <span>عدد الطلاب</span>
            <span>{toArDigits(students.length)}</span>
          </div>
        </div>

        {/* 4. Side-by-Side Bilingual Tables */}
        <div className="ry-tables-wrap">
          {/* LEFT: FRENCH TABLE */}
          <div className="ry-side-fr">
            <table className="ry-table">
              <thead>
                <tr>
                  <th style={{ width: hasT3 ? '36%' : '48%' }}>Matieres</th>
                  <th style={{ width: hasT3 ? '11%' : '12%' }}>Trim 1</th>
                  <th style={{ width: hasT3 ? '10%' : '12%' }}>Rang</th>
                  <th style={{ width: hasT3 ? '11%' : '12%' }}>Trim 2</th>
                  <th style={{ width: hasT3 ? '10%' : '16%' }}>Rang</th>
                  {hasT3 && (
                    <>
                      <th style={{ width: '11%' }}>Trim 3</th>
                      <th style={{ width: '11%' }}>Rang</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {studentSubjs.map(s => {
                  const v1 = rT1?.subjScores?.[s]?.[st.id];
                  const k1 = rT1?.subjRanks?.[s]?.[st.id];
                  const v2 = rT2?.subjScores?.[s]?.[st.id];
                  const k2 = rT2?.subjRanks?.[s]?.[st.id];
                  const v3 = rT3?.subjScores?.[s]?.[st.id];
                  const k3 = rT3?.subjRanks?.[s]?.[st.id];
                  return (
                    <tr key={s}>
                      <td style={{ textAlign: 'left', fontWeight: 700, paddingLeft: '5px' }}>{getFrRayatName(s)}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtScore(v1, false)}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{v1 !== undefined ? fmtRank(k1, false) : ''}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtScore(v2, false)}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{v2 !== undefined ? fmtRank(k2, false) : ''}</td>
                      {hasT3 && (
                        <>
                          <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtScore(v3, false)}</td>
                          <td style={{ textAlign: 'center', fontWeight: 700 }}>{v3 !== undefined ? fmtRank(k3, false) : ''}</td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Left Summary Block (Trimestre 1 | Trimestre 2 | Total) */}
            <table className="ry-summary-table">
              <tbody>
                <tr>
                  <th style={{ width: '33.3%', textAlign: 'center' }}>Trimestre 1</th>
                  <th style={{ width: '33.4%', textAlign: 'center' }}>Trimestre 2</th>
                  <th style={{ width: '33.3%', textAlign: 'center' }}>Total</th>
                </tr>
                <tr>
                  <td><strong>Total:</strong> &nbsp; {t1Total !== undefined ? fmtScore(t1Total, false) : '-'}</td>
                  <td><strong>Total:</strong> &nbsp; {t2Total !== undefined ? fmtScore(t2Total, false) : '-'}</td>
                  <td><strong>Total:</strong> &nbsp; {annualTotalsSum > 0 ? fmtScore(annualTotalsSum, false) : '-'}</td>
                </tr>
                <tr>
                  <td><strong>Moy:</strong> &nbsp; {fmtMoy(t1Avg, false)}</td>
                  <td><strong>Moy:</strong> &nbsp; {fmtMoy(t2Avg, false)}</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtMoy(annualAvg, false)}</td>
                </tr>
                <tr>
                  <td><strong>Rang:</strong> &nbsp; {fmtRank(t1Rk, false)}</td>
                  <td><strong>Rang:</strong> &nbsp; {fmtRank(t2Rk, false)}</td>
                  <td><strong>Rang:</strong> &nbsp; {fmtRank(annualRank, false)}</td>
                </tr>
                <tr>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{getRyFrMention(t1Avg)}</td>
                  <td className="ry-beige" style={{ textAlign: 'center', fontWeight: 700 }}>{getRyFrMention(t2Avg)}</td>
                  <td className="ry-beige" style={{ textAlign: 'center', fontWeight: 700 }}>{getRyFrMention(annualAvg)}</td>
                </tr>
                <tr className="ry-annual-row">
                  <td colSpan={2} style={{ textAlign: 'center', fontWeight: 700 }}>
                    Moyenne Annuel :
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>
                    {fmtMoy(annualAvg, false)} /20
                  </td>
                </tr>
                <tr className="ry-annual-row">
                  <td colSpan={2} style={{ textAlign: 'center', fontWeight: 700 }}>
                    Rang Annuel :
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>
                    {fmtRank(annualRank, false)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* RIGHT: ARABIC TABLE (RTL) */}
          <div className="ry-side-ar" dir="rtl">
            <table className="ry-table">
              <thead>
                <tr>
                  <th style={{ width: hasT3 ? '34%' : '46%' }}>المواد</th>
                  <th style={{ width: hasT3 ? '12%' : '14%' }}>الفترة<br />الأولى</th>
                  <th style={{ width: hasT3 ? '10%' : '13%' }}>الترتيب</th>
                  <th style={{ width: hasT3 ? '12%' : '14%' }}>الفترة<br />الثانية</th>
                  <th style={{ width: hasT3 ? '10%' : '13%' }}>الترتيب</th>
                  {hasT3 && (
                    <>
                      <th style={{ width: '12%' }}>الفترة<br />الثالثة</th>
                      <th style={{ width: '10%' }}>الترتيب</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {studentSubjs.map(s => {
                  const v1 = rT1?.subjScores?.[s]?.[st.id];
                  const k1 = rT1?.subjRanks?.[s]?.[st.id];
                  const v2 = rT2?.subjScores?.[s]?.[st.id];
                  const k2 = rT2?.subjRanks?.[s]?.[st.id];
                  const v3 = rT3?.subjScores?.[s]?.[st.id];
                  const k3 = rT3?.subjRanks?.[s]?.[st.id];
                  return (
                    <tr key={s}>
                      <td style={{ textAlign: 'right', fontWeight: 700, paddingRight: '5px' }}>{getArRayatName(s)}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtScore(v1, true)}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{v1 !== undefined ? fmtRank(k1, true) : ''}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtScore(v2, true)}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{v2 !== undefined ? fmtRank(k2, true) : ''}</td>
                      {hasT3 && (
                        <>
                          <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtScore(v3, true)}</td>
                          <td style={{ textAlign: 'center', fontWeight: 700 }}>{v3 !== undefined ? fmtRank(k3, true) : ''}</td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Right Summary Block (الفترة الأولى | الفترة الثانية | الفترة الثالثة) */}
            <table className="ry-summary-table">
              <tbody>
                <tr>
                  <th colSpan={2} style={{ width: '33.3%', textAlign: 'center' }}>الفترة الأولى</th>
                  <th colSpan={2} style={{ width: '33.4%', textAlign: 'center' }}>الفترة الثانية</th>
                  <th colSpan={2} style={{ width: '33.3%', textAlign: 'center' }}>الفترة الثالثة</th>
                </tr>
                <tr>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>المجموع</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{t1Total !== undefined ? fmtScore(t1Total, true) : '-'}</td>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>المجموع</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{t2Total !== undefined ? fmtScore(t2Total, true) : '-'}</td>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>المجموع</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>
                    {hasT3 ? (t3Total !== undefined ? fmtScore(t3Total, true) : '-') : (annualTotalsSum > 0 ? fmtScore(annualTotalsSum, true) : '-')}
                  </td>
                </tr>
                <tr>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>المعدل</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtMoy(t1Avg, true)}</td>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>المعدل</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtMoy(t2Avg, true)}</td>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>المعدل</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtMoy(hasT3 ? t3Avg : annualAvg, true)}</td>
                </tr>
                <tr>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>الترتيب</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtRank(t1Rk, true)}</td>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>الترتيب</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtRank(t2Rk, true)}</td>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>الترتيب</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{fmtRank(hasT3 ? t3Rk : annualRank, true)}</td>
                </tr>
                <tr>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>التقدير</td>
                  <td className="ry-beige" style={{ textAlign: 'center', fontWeight: 700 }}>{getRyArMention(t1Avg)}</td>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>التقدير</td>
                  <td className="ry-beige" style={{ textAlign: 'center', fontWeight: 700 }}>{getRyArMention(t2Avg)}</td>
                  <td style={{ textAlign: 'center', fontSize: '9px' }}>التقدير</td>
                  <td className="ry-beige" style={{ textAlign: 'center', fontWeight: 700 }}>{getRyArMention(hasT3 ? t3Avg : annualAvg)}</td>
                </tr>
                <tr className="ry-annual-row">
                  <td colSpan={3} style={{ textAlign: 'center', fontWeight: 700 }}>
                    المعدل السنوي :
                  </td>
                  <td colSpan={3} style={{ textAlign: 'center', fontWeight: 700 }}>
                    {toArDigits(fmtMoy(annualAvg, false))} / {toArDigits(20)}
                  </td>
                </tr>
                <tr className="ry-annual-row">
                  <td colSpan={3} style={{ textAlign: 'center', fontWeight: 700 }}>
                    الترتيب السنوي :
                  </td>
                  <td colSpan={3} style={{ textAlign: 'center', fontWeight: 700 }}>
                    {fmtRank(annualRank, true)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 5. Result & Visas */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '18px', padding: '0 24px', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 700 }}>تقدير المدرسين</div>
            <div style={{ fontSize: '12px', fontWeight: 700, textDecoration: 'underline', marginTop: '2px' }}>Appréciation des Maîtres</div>
          </div>

          <div>
            <div style={{ fontSize: '16px', fontWeight: 800 }}>النتيجة</div>
            <div style={{ fontSize: '16px', fontWeight: 800, marginTop: '4px' }}>{isAdmitted ? 'ناجح' : 'يعيد'}</div>
          </div>

          <div>
            <div style={{ fontSize: '13px', fontWeight: 700 }}>تأشير المدير</div>
            <div style={{ fontSize: '12px', fontWeight: 700, textDecoration: 'underline', marginTop: '2px' }}>Visa du Directeur</div>
            {stampUrl && (
              <div style={{ marginTop: '4px' }}>
                <img src={stampUrl} alt="Cachet" style={{ maxHeight: '45px', maxWidth: '100px', objectFit: 'contain' }} />
              </div>
            )}
          </div>
        </div>

        {/* 6. Visa du Parent */}
        <div style={{ textAlign: 'center', marginTop: '14px' }}>
          <div style={{ fontSize: '13px', fontWeight: 700, textDecoration: 'underline' }}>تأشير الولي</div>
          <div style={{ fontSize: '12px', fontWeight: 700, textDecoration: 'underline', marginTop: '2px' }}>VISA DU PARENT</div>
        </div>

        {/* 7. Bottom Date Line */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '28px', padding: '0 20px', fontWeight: 700, fontSize: '11.5px' }}>
          <div>Fait a {cityFr}-le: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {todayFr}</div>
          <div dir="rtl">حرر في {cityAr} : &nbsp;&nbsp;&nbsp;&nbsp; {toArDigits(getHijriDate())}</div>
        </div>
      </div>
    );
  };

  // ----------------------------------------------------
  // TEMPLATE 1C: MODÈLE CENTRE D'ENSEIGNEMENT CORANIQUE (TAALIM QURAN)
  // ----------------------------------------------------
  const renderTaalimQuran = (st: any) => {
    const stats = studentStats[st.id];
    const studentSubjs = subjects.filter(s => stats.subjects[s] !== undefined);

    const resolveTaalimSubject = (subj: string): { fr: string; ar: string; poleKey: string; poleLabel: string } => {
      const k = normalizeSubjectKey(subj);
      // Pole 1: القرآن
      if (k.includes('memorisation') || k.includes('حفظ')) {
        return { fr: 'Mémorisation', ar: 'الحفظ', poleKey: 'coran', poleLabel: 'القرآن' };
      }
      if (k.includes('exegese') || k.includes('تفسير')) {
        return { fr: "L'Exégèse", ar: 'التفسير', poleKey: 'coran', poleLabel: 'القرآن' };
      }
      if (k.includes('recitation') || k.includes('مجودة')) {
        return { fr: 'Règles récitation Coran', ar: 'المجودة', poleKey: 'coran', poleLabel: 'القرآن' };
      }
      if (k.includes('coran') || k.includes('tajwid') || k.includes('تجويد') || k.includes('قرآن')) {
        return { fr: 'Coran', ar: k.includes('قرآن') ? 'القرآن' : 'التجويد', poleKey: 'coran', poleLabel: 'القرآن' };
      }
      // Pole 2: دروس الدينية
      if (k.includes('tawhid') || k.includes('unicite') || k.includes('توحيد')) {
        return { fr: 'Unicité de Dieu', ar: 'التوحيد', poleKey: 'religion', poleLabel: 'الدينية' };
      }
      if (k.includes('hadith') || k.includes('حديث')) {
        return { fr: 'Hadith', ar: 'الحديث', poleKey: 'religion', poleLabel: 'الدينية' };
      }
      if (k.includes('fiqh') || k.includes('jurisprudence') || k.includes('فقه')) {
        return { fr: 'Jurisprudence', ar: 'الفقه', poleKey: 'religion', poleLabel: 'الدينية' };
      }
      if (k.includes('morale') || k.includes('اخلاق')) {
        return { fr: 'Morale', ar: 'الأخلاق', poleKey: 'religion', poleLabel: 'الدينية' };
      }
      // Pole 3: التاريخ / السيرة
      if (k.includes('sirah') || k.includes('biographie') || k.includes('سيرة')) {
        return { fr: 'Biographie du Prophète', ar: 'السيرة', poleKey: 'history', poleLabel: 'التاريخ' };
      }
      if (k.includes('histoire') || k.includes('تاريخ')) {
        return { fr: 'Histoire', ar: 'التاريخ', poleKey: 'history', poleLabel: 'التاريخ' };
      }
      // Pole 4: الفرنسية / المواد العامة
      if (k.includes('ecriture') || k.includes('كتابة')) {
        return { fr: 'Ecriture', ar: 'الكتابة', poleKey: 'french', poleLabel: 'الفرنسية' };
      }
      if (k.includes('calcul') || k.includes('math') || k.includes('حساب') || k.includes('رياضيات')) {
        return { fr: 'Calcul', ar: 'الحساب', poleKey: 'french', poleLabel: 'الفرنسية' };
      }
      if (k.includes('dicte') || k.includes('املاء') || k.includes('إملاء')) {
        return { fr: 'Dictée', ar: 'الإملاء', poleKey: 'french', poleLabel: 'الفرنسية' };
      }
      if (k.includes('francais') || k.includes('فرنسية')) {
        return { fr: 'Français', ar: 'الفرنسية', poleKey: 'french', poleLabel: 'الفرنسية' };
      }
      if (k.includes('anglais') || k.includes('انجليزية')) {
        return { fr: 'Anglais', ar: 'الإنجليزية', poleKey: 'french', poleLabel: 'الفرنسية' };
      }
      // Pole 5: الخط / اللغات والباقي
      if (k.includes('lecture') || k.includes('قراءة')) {
        return { fr: 'Lecture', ar: 'القراءة', poleKey: 'lang', poleLabel: 'الخط' };
      }
      if (k.includes('mading') || k.includes('manding') || k.includes('nko') || k.includes("n'ko") || k.includes('انكو')) {
        return { fr: 'Langue Mandingue', ar: 'انكو', poleKey: 'lang', poleLabel: 'الخط' };
      }
      if (k.includes('arabe') || k.includes('عربية')) {
        return { fr: 'Arabe', ar: 'اللغة العربية', poleKey: 'lang', poleLabel: 'الخط' };
      }
      return {
        fr: subj,
        ar: getSubjectArabicName(subj),
        poleKey: 'lang',
        poleLabel: 'أخرى'
      };
    };

    const poleDefs = [
      { key: 'coran', label: 'القرآن' },
      { key: 'religion', label: 'الدينية' },
      { key: 'history', label: 'التاريخ' },
      { key: 'french', label: 'الفرنسية' },
      { key: 'lang', label: 'الخط' },
    ];

    const groupedPoles = poleDefs
      .map(p => ({
        ...p,
        items: studentSubjs
          .map(subj => ({ subj, meta: resolveTaalimSubject(subj) }))
          .filter(x => x.meta.poleKey === p.key)
      }))
      .filter(p => p.items.length > 0);

    const fmtTqVal = (val: number | null | undefined, useArabic: boolean, decimals: number = 0) => {
      if (val === null || val === undefined || isNaN(val)) return useArabic ? '٠' : '0';
      const rounded = Number(val.toFixed(decimals));
      const formatted = new Intl.NumberFormat('fr-FR', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals > 0 ? decimals : 1
      }).format(rounded);
      return useArabic ? toArDigits(formatted) : formatted;
    };

    const grandTotalPoints = studentSubjs.reduce((sum, s) => sum + (Number(stats.subjects[s]) || 0), 0);
    const isAdmitted = stats.generalAverage >= 10;
    const todayFr = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const periodAr =
      period === '1er Trimestre' ? 'الثلاثي الأول'
        : period === '2ème Trimestre' ? 'الثلاثي الثاني'
          : period === '3ème Trimestre' ? 'الثلاثي الثالث'
            : period === '1er Semestre' ? 'السداسي الأول'
              : period === '2ème Semestre' ? 'السداسي الثاني'
                : (period || '');
    const academicYearStr = schoolInfo?.academic_year || `${new Date().getFullYear() - 1} - ${new Date().getFullYear()}`;
    const cityFr = schoolInfo?.city || 'Divo';
    const cityAr = schoolInfo?.city_ar || 'ديفو';
    const addressArLine = schoolInfo?.address_ar || schoolInfo?.address || 'ديالوك – ديفو ص ب ................... ديفو';
    const frMention =
      stats.generalAverage >= 16 ? 'Très Bien'
        : stats.generalAverage >= 14 ? 'Bien'
          : stats.generalAverage >= 12 ? 'Assez Bien'
            : stats.generalAverage >= 10 ? 'Passable'
              : stats.generalAverage >= 8 ? 'Insuffisant'
                : 'Faible';
    const arMention =
      stats.generalAverage >= 16 ? 'ممتاز'
        : stats.generalAverage >= 14 ? 'جيد جداً'
          : stats.generalAverage >= 12 ? 'جيد'
            : stats.generalAverage >= 10 ? 'مقبول'
              : stats.generalAverage >= 8 ? 'غير كاف'
                : 'ضعيف';

    return (
      <div key={st.id} className="bulletin-taalim-page">
        {/* 1. Bilingual Top Header */}
        <div className="tq-header">
          <div className="tq-header-left">
            <div>REPUBLIQUE DE CÔTE D'IVOIRE</div>
            <div>Union - Discipline - Travail</div>
            <div className="tq-red-title">Centre d'Enseignement Coranique</div>
            <div>ARABE - FRANCAIS</div>
          </div>

          <div className="tq-header-center">
            بسم الله الرحمن الرحيم
          </div>

          <div className="tq-header-right" dir="rtl">
            <div>جمهورية كوت ديفوار</div>
            <div>اتحاد - نظام - عمل</div>
            <div className="tq-red-title">{schoolInfo?.school_name_ar || 'مركز تعليم القرآن'}</div>
            <div>العربية – الفرنسية</div>
          </div>
        </div>

        {/* 2. Address & Exam/Bulletin Title */}
        <div style={{ textAlign: 'center', fontSize: '10.5px', marginBottom: '2px', fontWeight: 600 }} dir="rtl">
          {addressArLine}
        </div>
        <div style={{ textAlign: 'right', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px', paddingRight: '14px' }} dir="rtl">
          {schoolInfo?.bulletin_title_ar || (periodAr ? `كشف درجات ${periodAr}` : 'كشف درجات امتحان الشهادة الابتدائية')}
        </div>

        {/* 3. Class, Year, Student Name, Matricule & Effectif */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '4px' }}>
          <div style={{ fontWeight: 700, fontSize: '12px' }}>
            {academicYearStr}
          </div>
          <div style={{ fontWeight: 800, fontSize: '15px' }} dir="rtl">
            {classData?.name || ''}
          </div>
          <div style={{ width: '90px' }}></div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '24px' }}>
            <span style={{ fontWeight: 700, fontSize: '13px' }}>{st.matricule || '-'}</span>
            <span style={{ fontWeight: 700, fontSize: '12.5px' }} dir="rtl">متريكيل:</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '16px' }} dir="rtl">
            <span style={{ fontWeight: 700, fontSize: '12.5px' }}>الاسم:</span>
            <span style={{ fontWeight: 800, fontSize: '15px' }}>
              {st.first_name || ''} {st.last_name || ''}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: '36px', marginBottom: '5px', fontWeight: 700, fontSize: '12px' }}>
          <span>Effectif</span>
          <span>{students.length}</span>
          <span dir="rtl">عدد الطلاب</span>
        </div>

        {/* 4. Bilingual Grades Matrix Table (Left: Note & Totals | Middle: Scores & Max/Min | Right: FR/AR Subjects & Vertical Pole) */}
        <table className="tq-table">
          <thead>
            <tr>
              <th style={{ width: '7.5%' }}>Note</th>
              <th style={{ width: '8.5%' }}>مجموع<br />الدرجة</th>
              <th style={{ width: '8%' }}>الدرجة</th>
              <th style={{ width: '8.5%' }}>الدرجة<br />الصغرى</th>
              <th style={{ width: '8.5%' }}>الدرجة<br />الكبرى</th>
              <th style={{ width: '23%' }}>Les matières</th>
              <th style={{ width: '29%' }}>المواد</th>
              <th style={{ width: '7%' }}></th>
            </tr>
          </thead>
          <tbody>
            {groupedPoles.map(pole => {
              const groupSum = pole.items.reduce((acc, item) => acc + (Number(stats.subjects[item.subj]) || 0), 0);
              return pole.items.map((item, idx) => {
                const val = Number(stats.subjects[item.subj]) || 0;
                const maxScore = subjectMaxScores[item.subj] || 20;
                const minPass = maxScore / 2;
                return (
                  <tr key={item.subj} className={idx === 0 ? 'tq-pole-start' : ''}>
                    {idx === 0 && (
                      <>
                        <td
                          rowSpan={pole.items.length}
                          style={{ textAlign: 'center', fontWeight: 800, fontSize: '13px', verticalAlign: 'middle' }}
                        >
                          {fmtTqVal(groupSum, false, groupSum % 1 === 0 ? 0 : 1)}
                        </td>
                        <td
                          rowSpan={pole.items.length}
                          style={{ textAlign: 'center', fontWeight: 800, fontSize: '13px', verticalAlign: 'middle' }}
                        >
                          {fmtTqVal(groupSum, true, groupSum % 1 === 0 ? 0 : 1)}
                        </td>
                      </>
                    )}
                    <td style={{ textAlign: 'center', fontWeight: 700, fontSize: '12.5px' }}>
                      {fmtTqVal(val, true, val % 1 === 0 ? 0 : 1)}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 700, fontSize: '12.5px' }}>
                      {fmtTqVal(minPass, true, minPass % 1 === 0 ? 0 : 1)}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 700, fontSize: '12.5px' }}>
                      {fmtTqVal(maxScore, true, 0)}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 700, fontSize: '11.5px' }}>
                      {item.meta.fr}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, fontSize: '12.5px', paddingRight: '8px' }} dir="rtl">
                      {item.meta.ar}
                    </td>
                    {idx === 0 && (
                      <td rowSpan={pole.items.length} className="tq-pole-label">
                        {pole.items[0].meta.poleLabel}
                      </td>
                    )}
                  </tr>
                );
              });
            })}

            {groupedPoles.length === 0 && (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '16px', color: '#64748b' }}>
                  Aucune note enregistrée pour cette période.
                </td>
              </tr>
            )}

            {/* Total Row */}
            <tr className="tq-total-row">
              <td style={{ textAlign: 'center', fontSize: '13px' }}>
                {fmtTqVal(grandTotalPoints, false, grandTotalPoints % 1 === 0 ? 0 : 1)}
              </td>
              <td style={{ textAlign: 'center', fontSize: '13px' }}>
                {fmtTqVal(grandTotalPoints, true, grandTotalPoints % 1 === 0 ? 0 : 1)}
              </td>
              <td colSpan={6} style={{ textAlign: 'center', fontSize: '13px' }}>
                المجموع الكلي
              </td>
            </tr>
          </tbody>
        </table>

        {/* 5. Footer: Résultat / Moyenne / Rang */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '6px', gap: '8px' }}>
          {/* Left: Resultat & Mention */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ fontWeight: 700, fontSize: '12px', lineHeight: 1.7 }}>
              <div>Resultat</div>
              <div>Mention</div>
            </div>

            <table className="tq-mini-table">
              <tbody>
                <tr>
                  <td style={{ minWidth: '72px', backgroundColor: isAdmitted ? '#f0fdf4' : '#fef2f2' }}>
                    {isAdmitted ? 'Admis' : 'Redoub'}
                  </td>
                  <td style={{ minWidth: '58px', backgroundColor: isAdmitted ? '#f0fdf4' : '#fef2f2' }}>
                    {isAdmitted ? 'ناجح' : 'يعيد'}
                  </td>
                </tr>
                <tr>
                  <td>{frMention}</td>
                  <td>{arMention}</td>
                </tr>
              </tbody>
            </table>

            <div style={{ fontWeight: 700, fontSize: '12px', lineHeight: 1.7, textAlign: 'right' }} dir="rtl">
              <div>النتيجة</div>
              <div>التقدير</div>
            </div>
          </div>

          {/* Right: Moyenne & Rang */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ fontWeight: 700, fontSize: '12px', lineHeight: 1.7 }}>
              <div>Moyenne</div>
              <div>Rang</div>
            </div>

            <table className="tq-mini-table">
              <tbody>
                <tr>
                  <td style={{ minWidth: '52px' }}>{fmtTqVal(stats.generalAverage, false, 2)}</td>
                  <td style={{ minWidth: '52px' }}>{fmtTqVal(stats.generalAverage, true, 2)}</td>
                </tr>
                <tr>
                  <td>{stats.rank}</td>
                  <td>{toArDigits(stats.rank)}</td>
                </tr>
              </tbody>
            </table>

            <div style={{ fontWeight: 700, fontSize: '12px', lineHeight: 1.7, textAlign: 'right', paddingRight: '4px' }} dir="rtl">
              <div>المعدل</div>
              <div>الترتيب</div>
            </div>
          </div>
        </div>

        {/* 6. Stamp & Director Signature */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', padding: '0 24px', minHeight: '62px' }}>
          <div style={{ fontWeight: 700, fontSize: '12.5px' }}>
            خاتم المدرسة
          </div>

          <div style={{ textAlign: 'center' }}>
            {stampUrl && (
              <img src={stampUrl} alt="Cachet" style={{ maxHeight: '64px', maxWidth: '145px', objectFit: 'contain' }} />
            )}
          </div>

          <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '12.5px' }}>
            <div>مدير المدرسة</div>
            {(schoolInfo?.studies_director_name || schoolInfo?.principal_name) && (
              <div style={{ fontSize: '10.5px', marginTop: '14px', fontWeight: 700 }}>
                {schoolInfo.studies_director_name || schoolInfo.principal_name}
              </div>
            )}
          </div>
        </div>

        {/* 7. Bottom Date Line */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '18px', fontWeight: 700, fontSize: '12px' }}>
          <div>Fait a {cityFr} &nbsp;&nbsp; {todayFr}</div>
          <div dir="rtl">{cityAr} : &nbsp;&nbsp; {toArDigits(getHijriDate())}</div>
        </div>
      </div>
    );
  };

  const getArabicAppreciation = (note20: number) => {
    if (note20 >= 16) return "ممتاز (Très Bien)";
    if (note20 >= 14) return "جيد جداً (Bien)";
    if (note20 >= 12) return "جيد (Assez Bien)";
    if (note20 >= 10) return "مقبول (Passable)";
    if (note20 >= 8) return "غير كاف (Insuffisant)";
    return "ضعيف (Médiocre)";
  };

  const getHijriDate = () => {
    try {
      return toArDigits(new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date()));
    } catch (e) {
      return toArDigits(new Date().toLocaleDateString('ar-EG'));
    }
  };

  const categorizeBilingualSubject = (name: string): 'ARABE_ISLAMIQUE' | 'GENERAL' | 'AUTRES' => {
    const s = name.toLowerCase();
    if (
      s.includes('coran') ||
      s.includes('hadith') ||
      s.includes('fiqh') ||
      s.includes('tawhid') ||
      s.includes('unicité') ||
      s.includes('jurisprudence') ||
      s.includes('arabe') ||
      s.includes('sirah') ||
      s.includes('tajwid') ||
      s.includes('islam') ||
      s.includes('قرآن') ||
      s.includes('حديث') ||
      s.includes('فقه') ||
      s.includes('توحيد') ||
      s.includes('سيرة') ||
      s.includes('ترتيل') ||
      s.includes('حفظ') ||
      s.includes('تفسير') ||
      s.includes('فرائض') ||
      s.includes('نحو') ||
      s.includes('صرف') ||
      s.includes('بلاغة') ||
      s.includes('أديان') ||
      s.includes('نصوص')
    ) {
      return 'ARABE_ISLAMIQUE';
    }
    if (
      s.includes('conduite') ||
      s.includes('eps') ||
      s.includes('sport') ||
      s.includes('morale') ||
      s.includes('art') ||
      s.includes('musique') ||
      s.includes('سلوك') ||
      s.includes('رسم') ||
      s.includes('تكوين')
    ) {
      return 'AUTRES';
    }
    return 'GENERAL';
  };

  const renderModern = (st: any) => {
    const stats = studentStats[st.id];
    const studentSubjs = subjects.filter(s => stats.subjects[s] !== undefined);
    const groupeArabe = studentSubjs.filter(s => categorizeBilingualSubject(s) === 'ARABE_ISLAMIQUE');
    const groupeGeneral = studentSubjs.filter(s => categorizeBilingualSubject(s) === 'GENERAL');
    const groupeAutres = studentSubjs.filter(s => categorizeBilingualSubject(s) === 'AUTRES');

    const calculateBilingualGroupTotal = (group: string[]) => {
      let tMoy = 0;
      let tCoef = 0;
      group.forEach(s => {
        const val = stats.subjects[s];
        const coef = getSubjectCoef(s);
        if (val !== undefined && val !== null) {
          const maxScore = subjectMaxScores[s] || 20;
          const val20 = (val / maxScore) * 20;
          tMoy += val20 * coef;
          tCoef += coef;
        }
      });
      return { tMoy, tCoef };
    };

    const renderBilingualSubjectRow = (s: string) => {
      const val = stats.subjects[s];
      const coef = getSubjectCoef(s);
      const total = val * coef;
      const sRank = subjectRanks[s]?.[st.id];
      const teacherName = getTeacherName(s);
      const maxScore = subjectMaxScores[s] || 20;
      const arName = getSubjectArabicName(s);

      return (
        <tr key={s}>
          <td style={{ padding: '5px 8px', textAlign: 'left', fontWeight: 'bold' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.82rem' }}>{s}</span>
              <span style={{ fontSize: '0.85rem', fontFamily: '"Noto Naskh Arabic", "Cairo", "Tajawal", sans-serif', direction: 'rtl', color: '#0f172a' }}>
                {arName}
              </span>
            </div>
          </td>
          <td style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '0.85rem' }}>
            {formatNum(val, 1)}{maxScore !== 20 ? ' /' + maxScore : ''}
          </td>
          <td style={{ textAlign: 'center', fontSize: '0.82rem' }}>{formatNum(coef, 0)}</td>
          <td style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '0.85rem' }}>
            {formatNum(total, 1)}{maxScore !== 20 ? ' /' + (maxScore * coef) : ''}
          </td>
          {showRank && (
            <td style={{ textAlign: 'center', fontSize: '0.82rem' }}>
              {sRank ? (
                <span style={{ unicodeBidi: 'isolate', direction: 'ltr', display: 'inline-block' }}>
                  {sRank}<sup>{sRank === 1 ? 'er' : 'e'}</sup>
                </span>
              ) : '-'}
            </td>
          )}
          <td style={{ padding: '4px 6px', fontSize: '0.78rem' }}>
            <div style={{ fontWeight: 600 }}>{getAppreciation(val, maxScore)}</div>
          </td>
          {showTeacherNames && <td style={{ fontSize: '0.75rem', color: '#334155' }}>{teacherName}</td>}
          <td style={{ textAlign: 'center' }}></td>
        </tr>
      );
    };

    const renderBilingualGroup = (titleFr: string, titleAr: string, group: string[], bgColor = '#f0fdf4') => {
      if (group.length === 0) return null;
      const { tMoy } = calculateBilingualGroupTotal(group);
      const colSpanLeft = 3;
      const colSpanRight = (showRank ? 1 : 0) + 1 + (showTeacherNames ? 1 : 0) + 1;

      return (
        <React.Fragment key={titleFr}>
          {group.map(renderBilingualSubjectRow)}
          {titleFr !== 'AUTRES DISCIPLINES' && (
            <tr className="bulletin-group-header">
              <td colSpan={colSpanLeft} style={{ fontWeight: 'bold', padding: '4px 8px', backgroundColor: bgColor }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', textTransform: 'uppercase' }}>{titleFr}</span>
                  <span style={{ fontSize: '0.82rem', fontFamily: '"Cairo", serif', direction: 'rtl' }}>{titleAr}</span>
                </div>
              </td>
              <td style={{ fontWeight: 'bold', textAlign: 'center', backgroundColor: bgColor, fontSize: '0.85rem' }}>
                {formatNum(tMoy, 1)}
              </td>
              <td colSpan={colSpanRight} style={{ backgroundColor: bgColor }}></td>
            </tr>
          )}
        </React.Fragment>
      );
    };

    const studentFullNameAr = (st.first_name_ar || st.last_name_ar)
      ? `${st.first_name_ar || ''} ${st.last_name_ar || ''}`.trim()
      : `${st.first_name || ''} ${st.last_name || ''}`.trim();

    return (
      <div key={st.id} className="bulletin-classic-page">
        {/* 1. Header Row (Bilingual Header) */}
        <div className="bulletin-classic-header">
          <div className="header-left" style={{ lineHeight: 1.2 }}>
            <div style={{ fontWeight: 'bold', fontSize: '0.78rem' }}>{ministryText || "MINISTERE DE L'EDUCATION NATIONALE"}</div>
            <div style={{ fontSize: '0.72rem', fontStyle: 'italic', margin: '2px 0' }}>REPUBLIQUE DE COTE D'IVOIRE</div>
            <div style={{ fontSize: '0.72rem', color: '#475569' }}>{drenText ? `DREN ${drenText.toUpperCase()}` : ''}</div>
          </div>

          <div className="header-center">
            <div style={{ fontSize: '1rem', fontWeight: 900, fontFamily: '"Cairo", serif', direction: 'rtl', color: brandColor, marginBottom: '1px' }}>
              ! الله أكبر
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, fontFamily: '"Noto Naskh Arabic", "Cairo", "Tajawal", sans-serif', direction: 'rtl', color: brandColor, margin: '1px 0' }}>
              كشف الدرجات
            </div>
            <h2 style={{ color: brandColor, margin: '1px 0 2px 0', fontSize: '1.05rem', fontWeight: 800, letterSpacing: '0.5px' }}>
              {customTitle ? customTitle.toUpperCase() : 'BULLETIN TRIMESTRIEL DE NOTES'}
            </h2>
            <h3 style={{ margin: '2px 0', fontSize: '0.9rem' }}>
              {period || '1er Trimestre - الفترة الأولى'}
            </h3>
          </div>

          <div className="header-right" style={{ lineHeight: 1.2, direction: 'rtl' }}>
            <div style={{ fontWeight: 'bold', fontSize: '0.82rem', fontFamily: '"Cairo", serif' }}>جمهورية كوت ديفوار</div>
            <div style={{ fontSize: '0.72rem', margin: '2px 0' }}>وزارة التربية الوطنية</div>
            <div style={{ fontSize: '0.75rem', fontWeight: 'bold' }}>
              العام الدراسي : {toArDigits(schoolInfo?.academic_year || `${new Date().getFullYear()} - ${new Date().getFullYear() + 1}`)}
            </div>
          </div>
        </div>

        {/* 2. School Info Box */}
        <div className="bulletin-classic-school" style={{ borderColor: brandColor }}>
          <div className="school-logo">
            <img
              src={schoolInfo?.logo_url || '/logo-coran.jpg'}
              alt="Logo"
              style={{ width: '75px', height: '75px', borderRadius: '50%', objectFit: 'contain' }}
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo-coran.jpg'; }}
            />
          </div>
          <div className="school-details">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', gap: '10px', flexWrap: 'wrap' }}>
              <p style={{ margin: 0, fontSize: '0.98rem' }}>
                Établissement : <strong style={{ color: '#0f172a' }}>{(schoolInfo?.school_name || schoolInfo?.name || "ÉTABLISSEMENT SCOLAIRE").toUpperCase()}</strong>
              </p>
              {schoolInfo?.school_name_ar ? (
                <span style={{ fontSize: '1.15rem', fontWeight: 900, fontFamily: '"Noto Naskh Arabic", "Cairo", "Tajawal", sans-serif', direction: 'rtl', color: brandColor }}>
                  {schoolInfo.school_name_ar}
                </span>
              ) : null}
            </div>
            <div style={{ display: 'flex', gap: '30px', marginTop: '6px', fontSize: '0.8rem' }}>
              <p style={{ margin: 0 }}>Adresse / العنوان : <strong>{schoolInfo?.address || drenText}</strong></p>
              <p style={{ margin: 0 }}>Téléphone / الهاتف : <strong>{toArDigits(schoolInfo?.phone || '-')}</strong></p>
            </div>
          </div>
          <div className="school-statut">
            {showPhoto && st.photo_url ? (
              <img src={st.photo_url} alt="Élève" style={{ width: '55px', height: '65px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #ccc' }} />
            ) : null}
            <div>
              <p>Code: <strong>{localizeDigits(schoolInfo?.code || (schoolInfo?.id ? String(schoolInfo.id).substring(0, 6).toUpperCase() : '198192'), isAr)}</strong></p>
              <p>Statut: <strong>{schoolStatut}</strong></p>
            </div>
          </div>
        </div>

        {/* 3. Student Profile Box */}
        <div className="bulletin-classic-student" style={{ borderColor: brandColor }}>
          <div className="student-profile-header">
            <span className="student-fullname" style={{ fontSize: '1rem', fontWeight: 800 }}>
              {st.first_name?.toUpperCase()} {st.last_name?.toUpperCase()}
              {studentFullNameAr && <span style={{ marginLeft: '10px', fontFamily: '"Cairo", serif', fontWeight: 700 }}>({studentFullNameAr})</span>}
            </span>
            <span>Sexe / الجنس : <strong>{st.gender || 'M'}</strong></span>
            <span>Redoublant(e) / معيد : <strong>{st.is_repeater ? 'Oui' : 'Non'}</strong></span>
            {usesAffectation && (
              <span>Affecté(e) : <strong>{getStudentAffecteStatus(st, false)}</strong></span>
            )}
          </div>
          <div className="student-profile-grid">
            <div>
              Matricule : <strong>{st.matricule || st.id.substring(0, 8).toUpperCase()}</strong> <span style={{ fontFamily: '"Cairo", serif', fontSize: '0.78rem' }}>({toArDigits(st.matricule || '')})</span>
            </div>
            <div>
              Né(e) le : <strong>{st.birth_date ? new Date(st.birth_date).toLocaleDateString('fr-FR') : '-'}</strong> <span style={{ fontFamily: '"Cairo", serif', fontSize: '0.78rem' }}>({st.birth_date ? toArDigits(new Date(st.birth_date).toLocaleDateString('fr-FR')) : '-'})</span>
            </div>
            <div>Lieu / مكان الميلاد : <strong>{st.birth_place || '-'}</strong></div>
            <div>Classe / القسم : <strong>{classData?.name || '-'}</strong></div>
            <div>
              Effectif : <strong>{formatNum(students.length, 0)}</strong> <span style={{ fontFamily: '"Cairo", serif', fontSize: '0.78rem' }}>(عدد الطلاب : {toArDigits(students.length)})</span>
            </div>
            <div>Nationalité / الجنسية : <strong>{st.nationality || 'Ivoirienne'}</strong></div>
          </div>
        </div>

        {/* 4. Grades Table */}
        <table className="bulletin-classic-table">
          <thead>
            <tr style={{ backgroundColor: '#f8fafc' }}>
              <th style={{ width: '28%', textAlign: 'left', padding: '6px 8px' }}>DISCIPLINES / المواد</th>
              <th style={{ width: '8%', textAlign: 'center' }}>MOY</th>
              <th style={{ width: '6%', textAlign: 'center' }}>COEF</th>
              <th style={{ width: '9%', textAlign: 'center' }}>TOTAL</th>
              {showRank && <th style={{ width: '7%', textAlign: 'center' }}>RANG</th>}
              <th style={{ width: '18%', textAlign: 'center' }}>APPRÉCIATIONS / التقدير</th>
              {showTeacherNames && <th style={{ width: '14%', textAlign: 'center' }}>PROFESSEUR</th>}
              <th style={{ width: '10%', textAlign: 'center' }}>SIGNATURE</th>
            </tr>
          </thead>
          <tbody>
            {renderBilingualGroup('ENSEIGNEMENT ISLAMIQUE & ARABE', 'التعليم العربي والإسلامي', groupeArabe, '#dcfce7')}
            {renderBilingualGroup('ENSEIGNEMENT GÉNÉRAL', 'التعليم العام', groupeGeneral, '#e0f2fe')}
            {renderBilingualGroup('AUTRES DISCIPLINES', 'مواد أخرى', groupeAutres, '#f1f5f9')}

            <tr className="bulletin-classic-totaux">
              <td colSpan={2} style={{ fontWeight: 'bold', textTransform: 'uppercase', padding: '6px 8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>TOTAUX GÉNÉRAUX</span>
                  <span style={{ fontFamily: '"Cairo", serif' }}>المجموع العام : {toArDigits(formatNum(stats.totalWeightedScore, 1))}</span>
                </div>
              </td>
              <td style={{ fontWeight: 'bold', textAlign: 'center' }}>{formatNum(stats.totalSubjectCoefs, 0)}</td>
              <td style={{ fontWeight: 'bold', textAlign: 'center' }}>{formatNum(stats.totalWeightedScore, 1)}</td>
              <td colSpan={(showRank ? 1 : 0) + 1 + (showTeacherNames ? 1 : 0) + 1}></td>
            </tr>
          </tbody>
        </table>

        {/* 5. Averages & Ranks Box */}
        <table className="bulletin-classic-table bulletin-classic-bottom-table">
          <tbody>
            <tr>
              {/* Left Column: Trimestres */}
              <td style={{ width: '38%', verticalAlign: 'top', padding: 0 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', border: 'none', fontSize: '0.78rem' }}>
                  <thead>
                    <tr>
                      <th style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', width: '33%', textAlign: 'center', padding: '3px' }}>Trim 1 / ف ١</th>
                      <th style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', width: '33%', textAlign: 'center', padding: '3px' }}>Trim 2 / ف ٢</th>
                      <th style={{ border: 'none', borderBottom: '1px solid black', width: '34%', textAlign: 'center', padding: '3px' }}>Trim 3 / ف ٣</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', textAlign: 'center', padding: '4px' }}>
                        Moy: <strong>{period === '1er Trimestre' ? formatNum(stats.generalAverage, 2) : '-'}</strong>
                      </td>
                      <td style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', textAlign: 'center', padding: '4px' }}>
                        Moy: <strong>{period === '2ème Trimestre' ? formatNum(stats.generalAverage, 2) : '-'}</strong>
                      </td>
                      <td style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center', padding: '4px' }}>
                        Moy: <strong>{period === '3ème Trimestre' ? formatNum(stats.generalAverage, 2) : '-'}</strong>
                      </td>
                    </tr>
                    {showRank && (
                      <tr>
                        <td style={{ border: 'none', borderRight: '1px solid black', textAlign: 'center', padding: '4px' }}>
                          Rang: <strong style={{ unicodeBidi: 'isolate', direction: 'ltr', display: 'inline-block' }}>{period === '1er Trimestre' ? `${stats.rank}${stats.rank === 1 ? 'er' : 'e'}` : '-'}</strong>
                        </td>
                        <td style={{ border: 'none', borderRight: '1px solid black', textAlign: 'center', padding: '4px' }}>
                          Rang: <strong style={{ unicodeBidi: 'isolate', direction: 'ltr', display: 'inline-block' }}>{period === '2ème Trimestre' ? `${stats.rank}${stats.rank === 1 ? 'er' : 'e'}` : '-'}</strong>
                        </td>
                        <td style={{ border: 'none', textAlign: 'center', padding: '4px' }}>
                          Rang: <strong style={{ unicodeBidi: 'isolate', direction: 'ltr', display: 'inline-block' }}>{period === '3ème Trimestre' ? `${stats.rank}${stats.rank === 1 ? 'er' : 'e'}` : '-'}</strong>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </td>

              {/* Center Column: General Average */}
              <td style={{ width: '32%', textAlign: 'center', verticalAlign: 'middle', borderLeft: '2px solid black', borderRight: '2px solid black', padding: '6px', backgroundColor: '#f8fafc' }}>
                <p style={{ fontWeight: 'bold', marginBottom: '2px', fontSize: '0.85rem' }}>
                  Moyenne {period.includes('3ème') ? 'annuelle' : 'trimestrielle'} / المعدل
                </p>
                <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '3px 0', color: brandColor }}>
                  {formatNum(stats.generalAverage, 2)} /20
                </p>
                {showRank && (
                  <p style={{ margin: 0, fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <span>Rang :</span>
                    <strong style={{ fontSize: '1.15rem', display: 'inline-block', unicodeBidi: 'isolate', direction: 'ltr' }}>
                      {stats.rank}<sup>{stats.rank === 1 ? 'er' : 'e'}</sup>
                    </strong>
                    <span style={{ fontFamily: '"Cairo", serif', direction: 'rtl', marginRight: '4px' }}>
                      (الترتيب : {toArDigits(stats.rank)})
                    </span>
                  </p>
                )}
                <div style={{ marginTop: '4px', fontSize: '0.8rem', fontWeight: 'bold', color: '#15803d' }}>
                  {getArabicAppreciation(stats.generalAverage)}
                </div>
              </td>

              {/* Right Column: Class Stats */}
              <td style={{ width: '30%', verticalAlign: 'top', padding: 0 }}>
                {showClassStats ? (
                  <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse', border: 'none', fontSize: '0.78rem' }}>
                    <thead>
                      <tr>
                        <th colSpan={3} style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center', padding: '3px' }}>
                          Résultat Classe / نتائج القسم
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', padding: '3px 6px', width: '32%', fontWeight: 500 }}>
                          Moyenne
                        </td>
                        <td style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', textAlign: 'center', fontWeight: 'bold', width: '34%', fontSize: '0.85rem' }}>
                          {formatNum(classAvg, 2)}
                        </td>
                        <td style={{ border: 'none', borderBottom: '1px solid black', padding: '3px 6px', textAlign: 'right', fontFamily: '"Cairo", serif', direction: 'rtl', width: '34%' }}>
                          معدل القسم
                        </td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', padding: '3px 6px', fontWeight: 500 }}>
                          Min
                        </td>
                        <td style={{ border: 'none', borderBottom: '1px solid black', borderRight: '1px solid black', textAlign: 'center', fontWeight: 'bold', fontSize: '0.85rem' }}>
                          {formatNum(classMin, 2)}
                        </td>
                        <td style={{ border: 'none', borderBottom: '1px solid black', padding: '3px 6px', textAlign: 'right', fontFamily: '"Cairo", serif', direction: 'rtl' }}>
                          أدنى درجة
                        </td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', borderRight: '1px solid black', padding: '3px 6px', fontWeight: 500 }}>
                          Max
                        </td>
                        <td style={{ border: 'none', borderRight: '1px solid black', textAlign: 'center', fontWeight: 'bold', fontSize: '0.85rem' }}>
                          {formatNum(classMax, 2)}
                        </td>
                        <td style={{ border: 'none', padding: '3px 6px', textAlign: 'right', fontFamily: '"Cairo", serif', direction: 'rtl' }}>
                          أعلى درجة
                        </td>
                      </tr>
                    </tbody>
                  </table>
                ) : (
                  <div style={{ padding: '10px', textAlign: 'center', fontSize: '0.8rem', color: '#64748b' }}>Statistiques masquées</div>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        {/* 6. Signatures & Honors Box */}
        {showSignatures && (
          <table className="bulletin-classic-table bulletin-classic-bottom-table" style={{ borderTop: 'none' }}>
            <tbody>
              <tr>
                {/* Honors */}
                <td style={{ width: '34%', verticalAlign: 'top', padding: 0 }}>
                  {showHonorRoll ? (
                    <table style={{ width: '100%', borderCollapse: 'collapse', border: 'none', fontSize: '0.72rem' }}>
                      <thead>
                        <tr>
                          <th style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center', padding: '2px' }}>
                            Distinctions / لوحة الشرف
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ backgroundColor: stats.generalAverage >= 14 ? '#dcfce7' : 'transparent' }}>
                          <td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px' }}>
                            Tableau d'honneur + félicitations {stats.generalAverage >= 16 ? '⭐' : ''}
                          </td>
                        </tr>
                        <tr style={{ backgroundColor: stats.generalAverage >= 12 && stats.generalAverage < 14 ? '#dcfce7' : 'transparent' }}>
                          <td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px' }}>
                            Tableau d'honneur + Encouragement
                          </td>
                        </tr>
                        <tr style={{ backgroundColor: stats.generalAverage >= 10 && stats.generalAverage < 12 ? '#f1f5f9' : 'transparent' }}>
                          <td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px' }}>
                            Tableau d'honneur
                          </td>
                        </tr>
                        <tr><td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px', fontWeight: 'bold', backgroundColor: '#f8fafc' }}>VISA PARENT / تأشير الولي</td></tr>
                        <tr><td style={{ border: 'none', height: '24px', padding: '2px 6px' }}></td></tr>
                      </tbody>
                    </table>
                  ) : (
                    <div style={{ padding: '12px', fontSize: '0.75rem', color: '#64748b' }}>Appréciation globale : <strong>{getAppreciation(stats.generalAverage, 20)}</strong></div>
                  )}
                </td>

                {/* Teachers Appreciations */}
                <td style={{ width: '33%', textAlign: 'center', verticalAlign: 'top', padding: '6px', borderLeft: '2px solid black', borderRight: '2px solid black' }}>
                  <p style={{ fontWeight: 'bold', textDecoration: 'underline', marginBottom: '6px', fontSize: '0.82rem' }}>
                    Appréciation des Maîtres / تقدير المدرسين
                  </p>
                  <p style={{ marginBottom: '6px', fontSize: '0.8rem' }}>Admis(e) en classe supérieure</p>
                  <p style={{ fontSize: '0.75rem', fontStyle: 'italic', color: '#64748b', marginBottom: '20px' }}>Observations</p>
                  <p style={{ fontWeight: 'bold', fontSize: '0.8rem', margin: 0 }}>Le Professeur Principal</p>
                </td>

                {/* Direction & Stamp */}
                <td style={{ width: '33%', textAlign: 'center', verticalAlign: 'top', padding: '6px', position: 'relative' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                    <div>
                      <p style={{ fontWeight: 'bold', fontSize: '0.82rem', margin: '0 0 2px 0' }}>
                        Visa du Directeur / تأشير المدير
                      </p>
                    </div>

                    <div style={{ margin: '6px 0', fontSize: '0.75rem' }}>
                      <p style={{ margin: 0 }}>Fait à {schoolInfo?.city || drenText || 'Divo'}, le : <strong>{localizeDigits(new Date().toLocaleDateString(isAr ? 'ar-EG' : 'fr-FR'), isAr)}</strong></p>
                      <p style={{ margin: '2px 0 0 0', direction: 'rtl', fontFamily: '"Cairo", serif', fontWeight: 'bold' }}>
                        حرر في {schoolInfo?.city || 'ديفو'} : {toArDigits(getHijriDate())}
                      </p>
                    </div>

                    {stampUrl && (
                      <div style={{ margin: '4px 0' }}>
                        <img src={stampUrl} alt="Cachet" style={{ maxHeight: '45px', maxWidth: '100px', objectFit: 'contain', opacity: 0.85 }} />
                      </div>
                    )}

                    <div>
                      <p style={{ fontSize: '0.82rem', fontWeight: 'bold', textTransform: 'uppercase', marginTop: stampUrl ? '2px' : '15px' }}>
                        {schoolInfo?.principal_name || schoolInfo?.studies_director_name || 'LA DIRECTION'}
                      </p>
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    );
  };

  const getArabicPeriodName = (p: string) => {
    if (!p) return "الفترة الأولى";
    if (p.includes("1er Trimestre") || p.includes("1")) return "الفترة الأولى (الفصل الأول)";
    if (p.includes("2ème Trimestre") || p.includes("2")) return "الفترة الثانية (الفصل الثاني)";
    if (p.includes("3ème Trimestre") || p.includes("3")) return "الفترة الثالثة (الفصل الثالث)";
    if (p.includes("1er Semestre")) return "السداسي الأول";
    if (p.includes("2ème Semestre")) return "السداسي الثاني";
    return p;
  };

  // ----------------------------------------------------
  // TEMPLATE 3: MODÈLE ARABE OFFICIEL (INSPIRÉ DU MODÈLE CLASSIQUE)
  // ----------------------------------------------------
  const renderCompact = (st: any, _index: number) => {
    const stats = studentStats[st.id];
    const studentSubjs = subjects.filter(s => stats.subjects[s] !== undefined);

    // Group subjects into Arabic categories
    const groupeIslamique = studentSubjs.filter(s => categorizeBilingualSubject(s) === 'ARABE_ISLAMIQUE');
    const groupeGeneral = studentSubjs.filter(s => categorizeBilingualSubject(s) === 'GENERAL');
    const groupeAutres = studentSubjs.filter(s => categorizeBilingualSubject(s) === 'AUTRES');

    const calculateArabicGroupTotal = (group: string[]) => {
      let tMoy = 0;
      let tCoef = 0;
      group.forEach(s => {
        const val = stats.subjects[s];
        const coef = getSubjectCoef(s);
        if (val !== undefined && val !== null) {
          const maxScore = subjectMaxScores[s] || 20;
          const val20 = (val / maxScore) * 20;
          tMoy += val20 * coef;
          tCoef += coef;
        }
      });
      return { tMoy, tCoef };
    };

    const renderArabicSubjectRow = (s: string) => {
      const val = stats.subjects[s];
      const coef = getSubjectCoef(s);
      const total = val * coef;
      const sRank = subjectRanks[s]?.[st.id];
      const teacherName = getTeacherName(s);
      const maxScore = subjectMaxScores[s] || 20;
      const arName = getSubjectArabicName(s);

      const val20 = (val / maxScore) * 20;

      return (
        <tr key={s}>
          <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 'bold', fontSize: '0.85rem' }}>
            {arName}
          </td>
          <td style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '0.85rem' }}>
            {toArDigits(formatNum(val, 1))}{maxScore !== 20 ? ' /' + toArDigits(maxScore) : ''}
          </td>
          <td style={{ textAlign: 'center', fontSize: '0.82rem' }}>{toArDigits(coef)}</td>
          <td style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '0.85rem' }}>
            {toArDigits(formatNum(total, 1))}{maxScore !== 20 ? ' /' + toArDigits(maxScore * coef) : ''}
          </td>
          {showRank && (
            <td style={{ textAlign: 'center', fontSize: '0.82rem' }}>
              {sRank ? toArDigits(sRank) : '-'}
            </td>
          )}
          <td style={{ padding: '4px 6px', fontSize: '0.8rem', textAlign: 'right' }}>
            <div style={{ fontWeight: 600 }}>{getArabicAppreciation(val20).split(' ')[0]}</div>
          </td>
          {showTeacherNames && <td style={{ fontSize: '0.78rem', color: '#334155', textAlign: 'center' }}>{teacherName}</td>}
          <td style={{ textAlign: 'center' }}></td>
        </tr>
      );
    };

    const renderArabicGroup = (titleAr: string, group: string[], bgColor = '#f0fdf4') => {
      if (group.length === 0) return null;
      const { tMoy } = calculateArabicGroupTotal(group);
      const colSpanLeft = 3;
      const colSpanRight = (showRank ? 1 : 0) + 1 + (showTeacherNames ? 1 : 0) + 1;

      return (
        <React.Fragment key={titleAr}>
          {group.map(renderArabicSubjectRow)}
          {titleAr !== 'مواد أخرى والأنشطة' && (
            <tr className="bulletin-group-header">
              <td colSpan={colSpanLeft} style={{ fontWeight: 'bold', padding: '4px 8px', backgroundColor: bgColor, textAlign: 'right' }}>
                <span style={{ fontSize: '0.82rem', fontFamily: '"Cairo", serif' }}>{titleAr}</span>
              </td>
              <td style={{ fontWeight: 'bold', textAlign: 'center', backgroundColor: bgColor, fontSize: '0.85rem' }}>
                {toArDigits(formatNum(tMoy, 1))}
              </td>
              <td colSpan={colSpanRight} style={{ backgroundColor: bgColor }}></td>
            </tr>
          )}
        </React.Fragment>
      );
    };

    const studentFullNameAr = (st.first_name_ar || st.last_name_ar)
      ? `${st.first_name_ar || ''} ${st.last_name_ar || ''}`.trim()
      : `${st.first_name || ''} ${st.last_name || ''}`.trim();

    return (
      <div key={st.id} className="bulletin-classic-page" dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", "Cairo", "Tajawal", sans-serif', textAlign: 'right' }}>
        {/* 1. Header Row (100% Arabic) */}
        <div className="bulletin-classic-header">
          <div className="header-right" style={{ lineHeight: 1.3, textAlign: 'right' }}>
            <div style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>جمهورية كوت ديفوار</div>
            <div style={{ fontSize: '0.75rem', margin: '2px 0' }}>وزارة التربية الوطنية والتعليم الأولي</div>
            <div style={{ fontSize: '0.75rem', color: '#475569' }}>المديرية الإقليمية : {schoolInfo?.address || drenText || 'ديفو'}</div>
          </div>

          <div className="header-center">
            <div style={{ fontSize: '1rem', fontWeight: 900, color: brandColor, marginBottom: '2px' }}>
              ! الله أكبر
            </div>
            <h2 style={{ color: brandColor, margin: '2px 0', fontSize: '1.25rem', fontWeight: 900 }}>
              {customTitle ? customTitle : 'كشف درجات الطلاب'}
            </h2>
            <h3 style={{ margin: '2px 0', fontSize: '0.92rem', color: '#334155' }}>
              {getArabicPeriodName(period)}
            </h3>
          </div>

          <div className="header-left" style={{ lineHeight: 1.3, textAlign: 'left' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>
              العام الدراسي : {toArDigits(schoolInfo?.academic_year || `${new Date().getFullYear()} - ${new Date().getFullYear() + 1}`)}
            </div>
            <div style={{ fontSize: '0.75rem', margin: '2px 0', color: '#64748b' }}>
              تاريخ الإصدار : {toArDigits(getHijriDate())}
            </div>
          </div>
        </div>

        {/* 2. School Info Box (Arabic) */}
        <div className="bulletin-classic-school" style={{ borderColor: brandColor }}>
          <div className="school-logo">
            <img
              src={schoolInfo?.logo_url || '/logo-coran.jpg'}
              alt="Logo"
              style={{ width: '75px', height: '75px', borderRadius: '50%', objectFit: 'contain' }}
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo-coran.jpg'; }}
            />
          </div>
          <div className="school-details">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <p style={{ margin: 0, fontSize: '1rem', fontWeight: 900, color: '#0f172a' }}>
                المؤسسة التعليمية : <strong>{schoolInfo?.school_name_ar || schoolInfo?.school_name || "مدرسة دار الأرقم"}</strong>
              </p>
            </div>
            <div style={{ display: 'flex', gap: '30px', marginTop: '6px', fontSize: '0.82rem' }}>
              <p style={{ margin: 0 }}>العنوان : <strong>{schoolInfo?.address || drenText}</strong></p>
              <p style={{ margin: 0 }}>الهاتف : <strong>{toArDigits(schoolInfo?.phone || '-')}</strong></p>
            </div>
          </div>
          <div className="school-statut">
            {showPhoto && st.photo_url ? (
              <img src={st.photo_url} alt="Élève" style={{ width: '55px', height: '65px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #ccc' }} />
            ) : null}
            <div>
              <p>رمز المؤسسة : <strong>{toArDigits(schoolInfo?.code || (schoolInfo?.id ? String(schoolInfo.id).substring(0, 6) : '198192'))}</strong></p>
              <p>الصفة : <strong>{schoolStatut === 'Public' ? 'عمومي' : 'خاص'}</strong></p>
            </div>
          </div>
        </div>

        {/* 3. Student Profile Box (Arabic) */}
        <div className="bulletin-classic-student" style={{ borderColor: brandColor }}>
          <div className="student-profile-header">
            <span className="student-fullname" style={{ fontSize: '1.05rem', fontWeight: 900 }}>
              اسم الطالب(ة) : {studentFullNameAr}
            </span>
            <span>الجنس : <strong>{st.gender === 'F' ? 'أنثى' : 'ذكر'}</strong></span>
            <span>معيد(ة) : <strong>{st.is_repeater ? 'نعم' : 'لا'}</strong></span>
            {usesAffectation && (
              <span>الصفة : <strong>{getStudentAffecteStatus(st, true)}</strong></span>
            )}
          </div>
          <div className="student-profile-grid">
            <div>الرقم المدرسي : <strong>{toArDigits(st.matricule || st.id.substring(0, 8))}</strong></div>
            <div>تاريخ الميلاد : <strong>{st.birth_date ? toArDigits(new Date(st.birth_date).toLocaleDateString('fr-FR')) : '-'}</strong></div>
            <div>مكان الميلاد : <strong>{st.birth_place || '-'}</strong></div>
            <div>القسم / الصف : <strong>{classData?.name || '-'}</strong></div>
            <div>عدد طلاب القسم : <strong>{toArDigits(students.length)}</strong></div>
            <div>الجنسية : <strong>{st.nationality ? translateBulletinWord(st.nationality) : 'إيفوارية'}</strong></div>
          </div>
        </div>

        {/* 4. Grades Table (100% Arabic) */}
        <table className="bulletin-classic-table">
          <thead>
            <tr style={{ backgroundColor: '#f8fafc' }}>
              <th style={{ width: '28%', textAlign: 'right', padding: '6px 8px' }}>المواد الدراسية</th>
              <th style={{ width: '8%', textAlign: 'center' }}>المعدل</th>
              <th style={{ width: '6%', textAlign: 'center' }}>المعامل</th>
              <th style={{ width: '9%', textAlign: 'center' }}>المجموع</th>
              {showRank && <th style={{ width: '7%', textAlign: 'center' }}>الترتيب</th>}
              <th style={{ width: '18%', textAlign: 'right', paddingRight: '8px' }}>التقدير والملاحظات</th>
              {showTeacherNames && <th style={{ width: '14%', textAlign: 'center' }}>اسم الأستاذ</th>}
              <th style={{ width: '10%', textAlign: 'center' }}>التوقيع</th>
            </tr>
          </thead>
          <tbody>
            {renderArabicGroup('التعليم العربي والإسلامي', groupeIslamique, '#dcfce7')}
            {renderArabicGroup('التعليم العام والمواد الأساسية', groupeGeneral, '#e0f2fe')}
            {renderArabicGroup('مواد أخرى والأنشطة', groupeAutres, '#f1f5f9')}

            <tr className="bulletin-classic-totaux">
              <td colSpan={2} style={{ fontWeight: 'bold', padding: '6px 8px', textAlign: 'right' }}>
                <span>المجموع العام</span>
              </td>
              <td style={{ fontWeight: 'bold', textAlign: 'center' }}>{toArDigits(stats.totalSubjectCoefs)}</td>
              <td style={{ fontWeight: 'bold', textAlign: 'center' }}>{toArDigits(formatNum(stats.totalWeightedScore, 1))}</td>
              <td colSpan={(showRank ? 1 : 0) + 1 + (showTeacherNames ? 1 : 0) + 1}></td>
            </tr>
          </tbody>
        </table>

        {/* 5. Averages & Ranks Box (Arabic 3-Column) */}
        <table className="bulletin-classic-table bulletin-classic-bottom-table">
          <tbody>
            <tr>
              {/* Right Column: Trimestres */}
              <td style={{ width: '38%', verticalAlign: 'top', padding: 0 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', border: 'none', fontSize: '0.78rem' }}>
                  <thead>
                    <tr>
                      <th style={{ border: 'none', borderBottom: '1px solid black', borderLeft: '1px solid black', width: '33%', textAlign: 'center', padding: '3px' }}>الفترة ١ (ف ١)</th>
                      <th style={{ border: 'none', borderBottom: '1px solid black', borderLeft: '1px solid black', width: '33%', textAlign: 'center', padding: '3px' }}>الفترة ٢ (ف ٢)</th>
                      <th style={{ border: 'none', borderBottom: '1px solid black', width: '34%', textAlign: 'center', padding: '3px' }}>الفترة ٣ (ف ٣)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ border: 'none', borderBottom: '1px solid black', borderLeft: '1px solid black', textAlign: 'center', padding: '4px' }}>
                        المعدل : <strong>{period === '1er Trimestre' ? toArDigits(formatNum(stats.generalAverage, 2)) : '-'}</strong>
                      </td>
                      <td style={{ border: 'none', borderBottom: '1px solid black', borderLeft: '1px solid black', textAlign: 'center', padding: '4px' }}>
                        المعدل : <strong>{period === '2ème Trimestre' ? toArDigits(formatNum(stats.generalAverage, 2)) : '-'}</strong>
                      </td>
                      <td style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center', padding: '4px' }}>
                        المعدل : <strong>{period === '3ème Trimestre' ? toArDigits(formatNum(stats.generalAverage, 2)) : '-'}</strong>
                      </td>
                    </tr>
                    {showRank && (
                      <tr>
                        <td style={{ border: 'none', borderLeft: '1px solid black', textAlign: 'center', padding: '4px' }}>
                          الترتيب : <strong>{period === '1er Trimestre' ? toArDigits(stats.rank) : '-'}</strong>
                        </td>
                        <td style={{ border: 'none', borderLeft: '1px solid black', textAlign: 'center', padding: '4px' }}>
                          الترتيب : <strong>{period === '2ème Trimestre' ? toArDigits(stats.rank) : '-'}</strong>
                        </td>
                        <td style={{ border: 'none', textAlign: 'center', padding: '4px' }}>
                          الترتيب : <strong>{period === '3ème Trimestre' ? toArDigits(stats.rank) : '-'}</strong>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </td>

              {/* Center Column: General Average */}
              <td style={{ width: '32%', textAlign: 'center', verticalAlign: 'middle', borderRight: '2px solid black', borderLeft: '2px solid black', padding: '6px', backgroundColor: '#f8fafc' }}>
                <p style={{ fontWeight: 'bold', marginBottom: '2px', fontSize: '0.85rem' }}>
                  المعدل الدوري العام
                </p>
                <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '3px 0', color: brandColor }}>
                  {toArDigits(formatNum(stats.generalAverage, 2))} / ٢٠
                </p>
                {showRank && (
                  <p style={{ margin: 0, fontSize: '0.85rem' }}>
                    الترتيب : <strong style={{ fontSize: '1.15rem' }}>{toArDigits(stats.rank)}</strong>
                  </p>
                )}
                <div style={{ marginTop: '4px', fontSize: '0.82rem', fontWeight: 'bold', color: '#15803d' }}>
                  {getArabicAppreciation(stats.generalAverage)}
                </div>
              </td>

              {/* Left Column: Class Stats */}
              <td style={{ width: '30%', verticalAlign: 'top', padding: 0 }}>
                {showClassStats ? (
                  <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse', border: 'none', fontSize: '0.78rem' }}>
                    <thead>
                      <tr>
                        <th colSpan={2} style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center', padding: '3px' }}>
                          نتائج القسم
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ border: 'none', borderBottom: '1px solid black', borderLeft: '1px solid black', padding: '3px 6px', textAlign: 'right' }}>معدل القسم</td>
                        <td style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center', fontWeight: 'bold' }}>{toArDigits(formatNum(classAvg, 2))}</td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', borderBottom: '1px solid black', borderLeft: '1px solid black', padding: '3px 6px', textAlign: 'right' }}>أدنى درجة</td>
                        <td style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center' }}>{toArDigits(formatNum(classMin, 2))}</td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', borderLeft: '1px solid black', padding: '3px 6px', textAlign: 'right' }}>أعلى درجة</td>
                        <td style={{ border: 'none', textAlign: 'center' }}>{toArDigits(formatNum(classMax, 2))}</td>
                      </tr>
                    </tbody>
                  </table>
                ) : (
                  <div style={{ padding: '10px', textAlign: 'center', fontSize: '0.8rem', color: '#64748b' }}>الإحصائيات محجوبة</div>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        {/* 6. Signatures & Honors Box (Arabic) */}
        {showSignatures && (
          <table className="bulletin-classic-table bulletin-classic-bottom-table" style={{ borderTop: 'none' }}>
            <tbody>
              <tr>
                {/* Honors */}
                <td style={{ width: '34%', verticalAlign: 'top', padding: 0 }}>
                  {showHonorRoll ? (
                    <table style={{ width: '100%', borderCollapse: 'collapse', border: 'none', fontSize: '0.72rem' }}>
                      <thead>
                        <tr>
                          <th style={{ border: 'none', borderBottom: '1px solid black', textAlign: 'center', padding: '2px' }}>
                            لوحة الشرف والتشريفات
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ backgroundColor: stats.generalAverage >= 14 ? '#dcfce7' : 'transparent' }}>
                          <td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px', textAlign: 'right' }}>
                            لوحة الشرف + تهنئة {stats.generalAverage >= 16 ? '⭐' : ''}
                          </td>
                        </tr>
                        <tr style={{ backgroundColor: stats.generalAverage >= 12 && stats.generalAverage < 14 ? '#dcfce7' : 'transparent' }}>
                          <td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px', textAlign: 'right' }}>
                            لوحة الشرف + تشجيع
                          </td>
                        </tr>
                        <tr style={{ backgroundColor: stats.generalAverage >= 10 && stats.generalAverage < 12 ? '#f1f5f9' : 'transparent' }}>
                          <td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px', textAlign: 'right' }}>
                            لوحة الشرف
                          </td>
                        </tr>
                        <tr><td style={{ border: 'none', borderBottom: '1px solid black', padding: '2px 6px', fontWeight: 'bold', backgroundColor: '#f8fafc', textAlign: 'right' }}>تأشير وتوقيع الولي</td></tr>
                        <tr><td style={{ border: 'none', height: '24px', padding: '2px 6px' }}></td></tr>
                      </tbody>
                    </table>
                  ) : (
                    <div style={{ padding: '12px', fontSize: '0.75rem', color: '#64748b', textAlign: 'center' }}>التقدير العام : <strong>{getArabicAppreciation(stats.generalAverage)}</strong></div>
                  )}
                </td>

                {/* Teachers Appreciations */}
                <td style={{ width: '33%', textAlign: 'center', verticalAlign: 'top', padding: '6px', borderRight: '2px solid black', borderLeft: '2px solid black' }}>
                  <p style={{ fontWeight: 'bold', textDecoration: 'underline', marginBottom: '6px', fontSize: '0.82rem' }}>
                    تقدير المدرسين وقرار المجلس
                  </p>
                  <p style={{ marginBottom: '6px', fontSize: '0.8rem' }}>ناجح(ة) إلى المستوى الأعلى</p>
                  <p style={{ fontSize: '0.75rem', fontStyle: 'italic', color: '#64748b', marginBottom: '20px' }}>ملاحظات وتوجيهات الأستاذ</p>
                  <p style={{ fontWeight: 'bold', fontSize: '0.8rem', margin: 0 }}>الأستاذ الرئيسي</p>
                </td>

                {/* Direction & Stamp */}
                <td style={{ width: '33%', textAlign: 'center', verticalAlign: 'top', padding: '6px', position: 'relative' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                    <div>
                      <p style={{ fontWeight: 'bold', fontSize: '0.82rem', margin: '0 0 2px 0' }}>
                        تأشير وختم مدير المؤسسة
                      </p>
                    </div>

                    <div style={{ margin: '6px 0', fontSize: '0.75rem' }}>
                      <p style={{ margin: 0 }}>حرر في {schoolInfo?.city || drenText || 'ديفو'} بتاريخ :</p>
                      <p style={{ margin: '2px 0 0 0', fontWeight: 'bold' }}>{toArDigits(getHijriDate())}</p>
                    </div>

                    {stampUrl && (
                      <div style={{ margin: '4px 0' }}>
                        <img src={stampUrl} alt="Cachet" style={{ maxHeight: '45px', maxWidth: '100px', objectFit: 'contain', opacity: 0.85 }} />
                      </div>
                    )}

                    <div>
                      <p style={{ fontSize: '0.82rem', fontWeight: 'bold', marginTop: stampUrl ? '2px' : '15px' }}>
                        {schoolInfo?.principal_name || schoolInfo?.studies_director_name || 'إدارة المؤسسة'}
                      </p>
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    );
  };

  // ----------------------------------------------------
  // TEMPLATE 4: MODÈLE PRIMAIRE & COMPÉTENCES
  // ----------------------------------------------------
  const renderPrimary = (st: any) => {
    const stats = studentStats[st.id];

    return (
      <div key={st.id} className="bulletin-primary-page" dir={isAr ? "rtl" : "ltr"}>
        {/* Playful Header */}
        <div style={{ backgroundColor: `${brandColor}12`, border: `2px dashed ${brandColor}`, borderRadius: '16px', padding: '12px 18px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <img
              src={schoolInfo?.logo_url || '/logo-coran.jpg'}
              alt="Logo"
              style={{ width: '60px', height: '60px', borderRadius: '50%', objectFit: 'contain', border: `2px solid ${brandColor}` }}
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo-coran.jpg'; }}
            />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.2rem', color: brandColor, fontWeight: 800 }}>
                {schoolInfo?.school_name || "ÉCOLE PRIMAIRE"}
              </h2>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: '#475569' }}>
                🎒 Carnet d'Évaluation & de Réussite • <strong>{period}</strong>
              </p>
            </div>
          </div>
          <div style={{ textAlign: 'center', backgroundColor: 'white', padding: '6px 14px', borderRadius: '12px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Année Scolaire</div>
            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: brandColor }}>{schoolInfo?.academic_year || '2025-2026'}</div>
          </div>
        </div>

        {/* Student Banner */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {showPhoto && st.photo_url ? (
              <img src={st.photo_url} alt="Photo" style={{ width: '45px', height: '45px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #cbd5e1' }} />
            ) : (
              <span style={{ fontSize: '2rem' }}>🎓</span>
            )}
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#1e293b' }}>
                {st.first_name?.toUpperCase()} {st.last_name?.toUpperCase()}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Classe de : <strong>{classData?.name || 'CP/CE1/CM2'}</strong></div>
            </div>
          </div>
          <div style={{ textAlign: 'center', backgroundColor: '#f0fdf4', padding: '6px 16px', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
            <div style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700 }}>BILAN GÉNÉRAL</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#15803d' }}>{formatNum(stats.generalAverage, 2)} /20</div>
          </div>
        </div>

        {/* Primary Competencies Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', marginBottom: '12px' }}>
          {subjects.filter(s => stats.subjects[s] !== undefined).map(s => {
            const val = stats.subjects[s];
            const maxScore = subjectMaxScores[s] || 20;
            const note20 = (val / maxScore) * 20;

            const isAcquired = note20 >= 12;
            const isInProgress = note20 >= 8 && note20 < 12;

            return (
              <div key={s} style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1e293b' }}>{translateBulletinWord(s)}</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{getAppreciation(val, maxScore)}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 800, fontSize: '1rem', color: isAcquired ? '#15803d' : isInProgress ? '#d97706' : '#dc2626' }}>
                    {formatNum(val, 1)} <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>/ {maxScore}</span>
                  </div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: isAcquired ? '#16a34a' : isInProgress ? '#ca8a04' : '#dc2626' }}>
                    {isAcquired ? '✅ Acquis' : isInProgress ? '🔄 En cours' : '⚠️ À renforcer'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Teacher Note & Encouragements */}
        <div style={{ backgroundColor: '#fefce8', border: '1px solid #fef08a', borderRadius: '12px', padding: '12px 16px', marginBottom: '12px' }}>
          <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#854d0e', marginBottom: '4px' }}>
            🌟 Mot et Conseils de l'Enseignant(e) :
          </div>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#713f12', fontStyle: 'italic' }}>
            {stats.generalAverage >= 14
              ? "Excellent trimestre ! Félicitations pour tes efforts réguliers, ton sérieux et ta participation active."
              : stats.generalAverage >= 10
                ? "Des résultats satisfaisants. Poursuis tes efforts avec confiance et régularité au prochain trimestre !"
                : "Des difficultés constatées ce trimestre. Un travail plus régulier à la maison et plus d'attention en classe permettront de bien progresser."}
          </p>
        </div>

        {/* Primary Signatures */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', textAlign: 'center', fontSize: '0.78rem' }}>
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px', backgroundColor: 'white' }}>
            <div style={{ fontWeight: 700, color: '#475569' }}>Signature de l'Enseignant(e)</div>
            <div style={{ marginTop: '20px', fontStyle: 'italic', color: '#64748b' }}>Vu et approuvé</div>
          </div>
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px', backgroundColor: 'white', position: 'relative' }}>
            <div style={{ fontWeight: 700, color: '#475569' }}>Le Directeur / La Directrice</div>
            {stampUrl && (
              <img src={stampUrl} alt="Cachet" style={{ maxHeight: '30px', maxWidth: '70px', objectFit: 'contain', margin: '2px 0' }} />
            )}
            <div style={{ marginTop: stampUrl ? '0' : '20px', fontWeight: 600 }}>
              {schoolInfo?.principal_name || 'La Direction'}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bulletins-container">
      {filteredStudents.map((st, idx) => {
        if (template === 'rayat_exam' || (isRayatExamSchool(schoolInfo) && template !== 'dar_tawhid' && template !== 'taalim_quran')) {
          return renderRayatExam(st);
        }
        if (template === 'taalim_quran' || (isTaalimQuranSchool(schoolInfo) && template !== 'dar_tawhid')) {
          return renderTaalimQuran(st);
        }
        if (template === 'dar_tawhid' || (isDarTawhidSchool(schoolInfo) && template !== 'compact')) {
          return renderDarTawhid(st);
        }
        if (template === 'modern') return renderModern(st);
        if (template === 'compact') return renderCompact(st, idx);
        if (template === 'primary') return renderPrimary(st);
        return renderClassic(st);
      })}
    </div>
  );
};
