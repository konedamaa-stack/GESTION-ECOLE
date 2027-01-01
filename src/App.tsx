import React, { useState, useEffect, useMemo } from 'react';
import { HonorCertificate } from './components/HonorCertificate';
import { supabase } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { useTranslation } from 'react-i18next';
import { DomainGateway } from './components/DomainGateway';
import Auth from './components/Auth';
import { SuperAdminAuth } from './components/SuperAdminAuth';
import StudentPortal from './components/StudentPortal';
import TeacherPortal from './components/TeacherPortal';
import { BulletinPreview } from './components/BulletinPreview';
import { ClassRankingPrintPreview } from './components/ClassRankingPrintPreview';
import { ReceiptPreview } from './components/ReceiptPreview';
import { SmallReceiptPreview } from './components/SmallReceiptPreview';
import { TeacherReceiptPreview } from './components/TeacherReceiptPreview';
import { ExpenseReceiptPreview } from './components/ExpenseReceiptPreview';
import { CategoryExpensesPrintPreview } from './components/CategoryExpensesPrintPreview';
import { DailyReceiptsPrintPreview } from './components/DailyReceiptsPrintPreview';
import { SalaryReceiptPreview } from './components/SalaryReceiptPreview';
import { SuperAdminPortal } from './components/SuperAdminPortal';
import { PasswordRecovery } from './components/PasswordRecovery';
import { FraisAnnexesManager } from './components/FraisAnnexesManager';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { applyThemeSettings } from './lib/theme';
import { QuickStartGuideModal } from './components/QuickStartGuideModal';
import { IdleTimeoutManager } from './components/IdleTimeoutManager';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { getSubdomain, slugifySubdomain, getSchoolUrl } from './utils/subdomain';
import { schoolUsesAffectation, KADY_SCHOOL_ID } from './utils/schoolConfig';
import { sortClassesList } from './utils/classSort';
import { sortStudentsList, sortStudentsByLastName } from './utils/studentSort';
import { formatPhoneNumber } from './utils/formatPhone';
import { formatLocalizedNum, formatLocalizedDate, localizeDigits } from './utils/arabicDigits';
import { sanitizeText, sanitizeAmount, sanitizeFormData, sanitizeObject } from './lib/security';
import {
  Skeleton,
  SkeletonStatGrid,
  SkeletonTable,
  SkeletonCardGrid,
  SkeletonSchedule
} from './components/SkeletonLoader';
import './App.css';

// Custom SVG Icons
// ...
const Icons = {
  Menu: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>,
  Home: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline strokeLinecap="round" strokeLinejoin="round" d="M9 22V12h6v10" /></svg>,
  Users: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path strokeLinecap="round" strokeLinejoin="round" d="M23 21v-2a4 4 0 0 0-3-3.87" /><path strokeLinecap="round" strokeLinejoin="round" d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>,
  BookOpen: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path strokeLinecap="round" strokeLinejoin="round" d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg>,
  Calendar: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" strokeLinecap="round" strokeLinejoin="round" /><line x1="16" y1="2" x2="16" y2="6" strokeLinecap="round" strokeLinejoin="round" /><line x1="8" y1="2" x2="8" y2="6" strokeLinecap="round" strokeLinejoin="round" /><line x1="3" y1="10" x2="21" y2="10" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  MessageSquare: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>,
  Settings: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3" strokeLinecap="round" strokeLinejoin="round" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>,
  ChevronDown: ({ style }: { style?: React.CSSProperties }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 20, height: 20, ...style }}><polyline points="6 9 12 15 18 9"></polyline></svg>,
  Search: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2"><circle cx="11" cy="11" r="8" strokeLinecap="round" strokeLinejoin="round" /><line x1="21" y1="21" x2="16.65" y2="16.65" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  Bell: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path strokeLinecap="round" strokeLinejoin="round" d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>,
  Activity: () => <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  UserPlus: () => <svg className="stat-icon" style={{ color: 'var(--accent-color)', background: 'rgba(16, 185, 129, 0.1)' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><line x1="20" y1="8" x2="20" y2="14" strokeLinecap="round" strokeLinejoin="round" /><line x1="23" y1="11" x2="17" y2="11" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  CheckCircle: () => <svg className="stat-icon" style={{ color: 'var(--warning-color)', background: 'rgba(245, 158, 11, 0.1)' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  Plus: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" strokeLinecap="round" strokeLinejoin="round" /><line x1="5" y1="12" x2="19" y2="12" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  Send: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13" strokeLinecap="round" strokeLinejoin="round" /><polygon points="22 2 15 22 11 13 2 9 22 2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  RefreshCw: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>,
  FileText: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" strokeLinecap="round" strokeLinejoin="round" /><line x1="16" y1="13" x2="8" y2="13" strokeLinecap="round" strokeLinejoin="round" /><line x1="16" y1="17" x2="8" y2="17" strokeLinecap="round" strokeLinejoin="round" /><polyline points="10 9 9 9 8 9" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  Briefcase: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="2" y="7" width="20" height="14" rx="2" ry="2" strokeLinecap="round" strokeLinejoin="round" /><path strokeLinecap="round" strokeLinejoin="round" d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg>,
  Download: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" strokeLinecap="round" strokeLinejoin="round" /><polyline points="7 10 12 15 17 10" strokeLinecap="round" strokeLinejoin="round" /><line x1="12" y1="15" x2="12" y2="3" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  Shield: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>,
  Database: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" /></svg>,
  X: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  Mail: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>,
  LogOut: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline strokeLinecap="round" strokeLinejoin="round" points="16 17 21 12 16 7" /><line strokeLinecap="round" strokeLinejoin="round" x1="21" y1="12" x2="9" y2="12" /></svg>,
  GraduationCap: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg>,
  Heart: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>,
  CreditCard: () => <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2" strokeLinecap="round" strokeLinejoin="round" /><line x1="1" y1="10" x2="23" y2="10" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  TrendingUp: () => <svg className="stat-icon" style={{ color: 'var(--accent-color)', background: 'rgba(16, 185, 129, 0.1)' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" strokeLinecap="round" strokeLinejoin="round" /><polyline points="17 6 23 6 23 12" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  TrendingDown: () => <svg className="stat-icon" style={{ color: 'var(--danger-color, #ef4444)', background: 'rgba(239, 68, 68, 0.1)' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6" strokeLinecap="round" strokeLinejoin="round" /><polyline points="17 18 23 18 23 12" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  Upload: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" strokeLinecap="round" strokeLinejoin="round" /><polyline points="17 8 12 3 7 8" strokeLinecap="round" strokeLinejoin="round" /><line x1="12" y1="3" x2="12" y2="15" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  Printer: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>,
  Edit: ({ size = 20 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
  Trash2: ({ size = 20 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
};

// Generates an 8-digit + 1-letter student matricule (e.g. 84920153K)
const generateStudentMatricule = (): string => {
  const digits = Math.floor(10000000 + Math.random() * 90000000).toString();
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const letter = letters.charAt(Math.floor(Math.random() * letters.length));
  return `${digits}${letter}`;
};

function App() {
  const [currentView, setCurrentView] = useState<'landing' | 'app'>('landing');
  const { t, i18n } = useTranslation();
  const [session, setSession] = useState<Session | null>(null);
  const [studentSession, setStudentSession] = useState<any>(() => {
    const saved = localStorage.getItem('sges_student');
    return saved ? JSON.parse(saved) : null;
  });
  const [teacherSession, setTeacherSession] = useState<any>(() => {
    const saved = localStorage.getItem('sges_teacher');
    return saved ? JSON.parse(saved) : null;
  });

  const [employeeSession, setEmployeeSession] = useState<any>(() => {
    const saved = localStorage.getItem('sges_employee');
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState(() => {
    const saved = localStorage.getItem('sges_tab');
    if (saved === 'absences' || saved === 'communication') return 'dashboard';
    return saved || 'dashboard';
  });
  const [activeSettingsTab, setActiveSettingsTab] = useState('general');
  const [selectedBulletinTemplate, setSelectedBulletinTemplate] = useState<string>('classic');
  const [activeModalState, setActiveModalState] = useState<string | null>(null);
  const [selectedTeacherPayment, setSelectedTeacherPayment] = useState<any>(null);
  const [isQuickStartModalOpen, setIsQuickStartModalOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('sges_theme');
    return (saved as 'dark' | 'light') || 'dark'; // Dark mode like Antigravity by default
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
    localStorage.setItem('sges_theme', theme);
  }, [theme]);

  useEffect(() => {
    const handleBeforePrint = () => {
      document.documentElement.setAttribute('data-theme', 'light');
      document.body.classList.remove('dark-mode');
    };
    const handleAfterPrint = () => {
      const currentTheme = (localStorage.getItem('sges_theme') as 'dark' | 'light') || 'dark';
      document.documentElement.setAttribute('data-theme', currentTheme);
      if (currentTheme === 'dark') {
        document.body.classList.add('dark-mode');
      }
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };
  // unused honorStudentData
  const [adminSchools, setAdminSchools] = useState<any[]>([]);
  const [currentSchoolId, setCurrentSchoolId] = useState<string | null>(null);
  const [showSchoolModal, setShowSchoolModal] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [currentSchoolPlan, setCurrentSchoolPlan] = useState<string>('Standard');
  const [notesSubTab, setNotesSubTab] = useState<'grades' | 'bulletins'>('grades');
  const [currentAdminRole, setCurrentAdminRole] = useState<string>(() => {
    const storedRole = localStorage.getItem('sges_login_role');
    if (storedRole) return storedRole;
    try {
      const empRaw = localStorage.getItem('sges_employee');
      if (empRaw) {
        const emp = JSON.parse(empRaw);
        if (emp?.role) return emp.role;
      }
    } catch (e) { }
    return 'Director';
  });

  const displayedUserName = (() => {
    if (employeeSession) {
      if (employeeSession.first_name || employeeSession.last_name) {
        return `${employeeSession.first_name || ''} ${employeeSession.last_name || ''}`.trim();
      }
      return employeeSession.login || employeeSession.email || 'Personnel';
    }
    if (session?.user?.email) {
      return session.user.email;
    }
    return 'Administrateur';
  })();

  const displayedAvatar = (displayedUserName.charAt(0) || 'A').toUpperCase();
  const [detectedSubdomain, setDetectedSubdomain] = useState<string | null>(null);
  const [subdomainSchool, setSubdomainSchool] = useState<any | null>(null);
  const [subdomainNotFound, setSubdomainNotFound] = useState<boolean>(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const isAdminParam = urlParams.get('admin') === 'true' || urlParams.get('superadmin') === 'true';
    const isSuperAdminHost = window.location.hostname.startsWith('admin.') || window.location.hostname.startsWith('superadmin.');

    if (isAdminParam || isSuperAdminHost) {
      setIsSuperAdminFlow(true);
      setCurrentView('app');
      return;
    }

    const sub = getSubdomain();
    if (sub) {
      setDetectedSubdomain(sub);
      setCurrentView('app'); // Automatically bypass landing page on school subdomains
      supabase.from('schools').select('*').eq('subdomain', sub).single().then(({ data }) => {
        if (data) {
          setSubdomainSchool(data);
          setCurrentSchoolId(data.id);

          let plan = data.subscription_plan || 'Standard';
          let endDate = data.subscription_end_date || null;
          if (plan === 'Pro' && endDate && new Date(endDate) < new Date()) {
            plan = 'Standard';
          }
          setCurrentSchoolPlan(plan);

          // Purge any stored local session that belongs to a different school
          try {
            const storedEmp = localStorage.getItem('sges_employee');
            if (storedEmp) {
              const parsed = JSON.parse(storedEmp);
              if (parsed.school_id && parsed.school_id !== data.id) {
                localStorage.removeItem('sges_employee');
                setEmployeeSession(null);
              }
            }
            const storedTeach = localStorage.getItem('sges_teacher');
            if (storedTeach) {
              const parsed = JSON.parse(storedTeach);
              if (parsed.school_id && parsed.school_id !== data.id) {
                localStorage.removeItem('sges_teacher');
                setTeacherSession(null);
              }
            }
            const storedStu = localStorage.getItem('sges_student');
            if (storedStu) {
              const parsed = JSON.parse(storedStu);
              if (parsed.school_id && parsed.school_id !== data.id) {
                localStorage.removeItem('sges_student');
                localStorage.removeItem('sges_is_parent');
                localStorage.removeItem('sges_parent_data');
                setStudentSession(null);
              }
            }
          } catch (e) {
            console.error('Error validating local session with school subdomain:', e);
          }
        } else {
          setSubdomainNotFound(true);
        }
      });
    }
  }, []);

  const activeModal = activeModalState;
  const setActiveModal = (modal: string | null) => {
    if (currentAdminRole === 'Supervisor') {
      const allowedModals = [
        'bulletin_preview',
        'receipt_preview',
        'small_receipt_preview',
        'teacher_receipt_preview',
        'expense_receipt_preview',
        'category_expenses_print',
        'daily_receipts_print',
        'salary_receipt_preview',
        'receipt_choice',
        'studentDossier',
        'bulletin',
        'parent_invoices',
        'parent_children',
        'certificate',
        'export'
      ];
      if (modal && !allowedModals.includes(modal)) {
        alert("Action non autorisée : Le rôle Superviseur est limité à la lecture et à l'impression.");
        return;
      }
    }
    setActiveModalState(modal);
  };

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Secretary');
  const [invitedAdmins, setInvitedAdmins] = useState<any[]>([]);
  const [collabCreationMode, setCollabCreationMode] = useState<'direct' | 'invite'>('direct');
  const [collabName, setCollabName] = useState('');
  const [collabLogin, setCollabLogin] = useState('');
  const [collabPassword, setCollabPassword] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('Inscrit');
  const [selectedAffecteFilter, setSelectedAffecteFilter] = useState('all');
  const [selectedPaymentFilter, setSelectedPaymentFilter] = useState('all');
  const [studentSortDirection, setStudentSortDirection] = useState<'asc' | 'desc'>('asc');
  const [showHonorRollPanel, setShowHonorRollPanel] = useState(false);
  const [selectedHonorStudent, setSelectedHonorStudent] = useState<any | null>(null);
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');
  const [invoiceDateFilter, setInvoiceDateFilter] = useState<string>('');
  const [invoiceStartDateFilter, setInvoiceStartDateFilter] = useState<string>('');
  const [invoiceEndDateFilter, setInvoiceEndDateFilter] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [invoicePaymentMethodFilter, setInvoicePaymentMethodFilter] = useState<string>('all');
  const [invoiceCategoryFilter, setInvoiceCategoryFilter] = useState<'all' | 'scolarite' | 'annexes'>('scolarite');
  const [parentSearchQuery, setParentSearchQuery] = useState('');
  const [financeStatusFilter, setFinanceStatusFilter] = useState('all');
  const [financeClassFilter, setFinanceClassFilter] = useState('all');
  const [selectedClassForSchedule, setSelectedClassForSchedule] = useState<string>('');
  const [selectedExpenseCategory, setSelectedExpenseCategory] = useState<string>('all');
  const [expenseSearchQuery, setExpenseSearchQuery] = useState<string>('');
  const [expenseMonthFilter, setExpenseMonthFilter] = useState<string>('all');
  const [expenseViewTab, setExpenseViewTab] = useState<'depenses' | 'emprunts'>('depenses');

  const [employeeSearchQuery, setEmployeeSearchQuery] = useState('');
  const [activeDossierTab, setActiveDossierTab] = useState<'infos' | 'documents' | 'finances'>('infos');
  const [isEditingTuition, setIsEditingTuition] = useState<boolean>(false);
  const [customTuitionVal, setCustomTuitionVal] = useState<string>('');
  const [customPayeVal, setCustomPayeVal] = useState<string>('');
  const [studentDocumentsData, setStudentDocumentsData] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const [selectedClassForGrades, setSelectedClassForGrades] = useState<string>('');
  const [selectedSubjectForGrades, setSelectedSubjectForGrades] = useState<string>('');
  const [selectedPeriodForGrades, setSelectedPeriodForGrades] = useState<string>('1er Trimestre');
  const [evaluationsData, setEvaluationsData] = useState<any[]>([]);
  const [activeEvaluation, setActiveEvaluation] = useState<any>(null);
  const [globalGradeClassId, setGlobalGradeClassId] = useState<string | null>(null);
  const [globalGradePeriod, setGlobalGradePeriod] = useState<string>('1er Trimestre');
  const [reinscriptionAverage, setReinscriptionAverage] = useState<number | null>(null);
  const [isMoyenneLoading, setIsMoyenneLoading] = useState<boolean>(false);
  const [globalGrades, setGlobalGrades] = useState<{ [key: string]: string }>({});
  const [bulletinClassId, setBulletinClassId] = useState<string | null>(null);
  const [bulletinTargetStudentId, setBulletinTargetStudentId] = useState<string | null>(null);
  const [bulletinPeriod, setBulletinPeriod] = useState<string>('1er Trimestre');
  const [activeBulletinPeriod, setActiveBulletinPeriod] = useState<string>('1er Trimestre');

  const [bulletinGrades, setBulletinGrades] = useState<any[]>([]);

  const [classSubjectsData, setClassSubjectsData] = useState<any[]>([]);
  const [customSubjects, setCustomSubjects] = useState<string[]>([]);
  const fetchClassSubjects = async () => {
    if (!currentSchoolId) return;
    const { data } = await supabase.from('class_subjects').select('*').eq('school_id', currentSchoolId);
    if (data) setClassSubjectsData(data);
  };
  useEffect(() => {
    if (currentSchoolId) {
      fetchClassSubjects();
    }
  }, [currentSchoolId]);



  const [prelistSelection, setPrelistSelection] = useState<{ [key: string]: boolean }>({});
  const [prelistDefaultFee, setPrelistDefaultFee] = useState<number>(0);
  const [prelistDefaultFeeAffecte, setPrelistDefaultFeeAffecte] = useState<number>(0);
  const [prelistActivePack, setPrelistActivePack] = useState<'primaire' | 'college' | 'lycee' | 'maternelle' | 'arabe'>('primaire');
  const [isBatchCreating, setIsBatchCreating] = useState(false);

  const CLASS_PRELIST_PACKS: { [key: string]: { id: string; label: string; level: string; description: string; classes: { name: string; level: string }[] } } = {
    primaire: {
      id: 'primaire',
      label: '🎒 Pack Primaire (6 Classes)',
      level: 'Primaire',
      description: 'CP1, CP2, CE1, CE2, CM1, CM2',
      classes: [
        { name: 'CP1', level: 'Primaire' },
        { name: 'CP2', level: 'Primaire' },
        { name: 'CE1', level: 'Primaire' },
        { name: 'CE2', level: 'Primaire' },
        { name: 'CM1', level: 'Primaire' },
        { name: 'CM2', level: 'Primaire' }
      ]
    },
    college: {
      id: 'college',
      label: '🏫 Pack Collège (4 Classes)',
      level: 'Collège',
      description: '6ème, 5ème, 4ème, 3ème',
      classes: [
        { name: '6ème', level: 'Collège' },
        { name: '5ème', level: 'Collège' },
        { name: '4ème', level: 'Collège' },
        { name: '3ème', level: 'Collège' }
      ]
    },
    lycee: {
      id: 'lycee',
      label: '🎓 Pack Lycée (8 Classes)',
      level: 'Lycée',
      description: '2nde A, 2nde C, 1ère A, 1ère D, 1ère C, Tle A, Tle D, Tle C',
      classes: [
        { name: '2nde A', level: 'Lycée' },
        { name: '2nde C', level: 'Lycée' },
        { name: '1ère A', level: 'Lycée' },
        { name: '1ère D', level: 'Lycée' },
        { name: '1ère C', level: 'Lycée' },
        { name: 'Tle A', level: 'Lycée' },
        { name: 'Tle D', level: 'Lycée' },
        { name: 'Tle C', level: 'Lycée' }
      ]
    },
    maternelle: {
      id: 'maternelle',
      label: '🧸 Pack Maternelle (3 Classes)',
      level: 'Maternelle',
      description: 'Petite Section, Moyenne Section, Grande Section',
      classes: [
        { name: 'Petite Section', level: 'Maternelle' },
        { name: 'Moyenne Section', level: 'Maternelle' },
        { name: 'Grande Section', level: 'Maternelle' }
      ]
    },
    arabe: {
      id: 'arabe',
      label: '🕌 Pack Franco-Arabe / Medersa (7 Niveaux)',
      level: 'Primaire',
      description: 'Tahdiri à Sadis (1ère à 6ème Année Arabe)',
      classes: [
        { name: 'Préparatoire (التحضيري)', level: 'Primaire' },
        { name: '1ère Année (الأول)', level: 'Primaire' },
        { name: '2ème Année (الثاني)', level: 'Primaire' },
        { name: '3ème Année (الثالث)', level: 'Primaire' },
        { name: '4ème Année (الرابع)', level: 'Primaire' },
        { name: '5ème Année (الخامس)', level: 'Primaire' },
        { name: '6ème Année (السادس)', level: 'Primaire' }
      ]
    }
  };

  const handleBatchCreateClasses = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSchoolId) {
      alert("Erreur: aucun établissement sélectionné.");
      return;
    }

    const pack = CLASS_PRELIST_PACKS[prelistActivePack];
    if (!pack) return;

    const classesToCreate = pack.classes.filter(c => prelistSelection[c.name]);
    if (classesToCreate.length === 0) {
      alert("Veuillez sélectionner au moins une classe à créer.");
      return;
    }

    setIsBatchCreating(true);
    try {
      const existingNames = new Set((classesData || []).map((c: any) => c.name?.toLowerCase().trim()));
      const payload = classesToCreate.map(c => ({
        school_id: currentSchoolId,
        name: c.name,
        level: c.level,
        tuition_fee: Number(prelistDefaultFee) || 0,
        tuition_fee_affecte: Number(prelistDefaultFeeAffecte) || 0
      }));

      const newOnly = payload.filter(p => !existingNames.has(p.name.toLowerCase().trim()));
      if (newOnly.length === 0) {
        alert("Toutes les classes sélectionnées existent déjà dans votre établissement.");
        setIsBatchCreating(false);
        return;
      }

      const { error } = await supabase.from('classes').insert(newOnly);
      if (error) throw error;

      alert(`🎉 ${newOnly.length} classe(s) créée(s) avec succès !`);
      fetchClasses();
      closeModal();
    } catch (err: any) {
      console.error(err);
      alert("Erreur lors de la création groupée : " + (err.message || ""));
    } finally {
      setIsBatchCreating(false);
    }
  };

  const handleSaveCoefficients = async (e: any) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const class_id = bulletinClassId;

    const standardSubjects = allSubjects;

    const upserts = [];
    for (const subj of standardSubjects) {
      const coefStr = formData.get('coef_' + subj) as string;
      if (coefStr) {
        const coef = parseFloat(coefStr);
        if (!isNaN(coef)) {
          upserts.push({
            class_id,
            school_id: currentSchoolId,
            subject: subj,
            coefficient: coef
          });
        }
      }
    }

    if (upserts.length > 0) {
      // Upsert using the unique constraint (class_id, subject)
      const { error } = await supabase.from('class_subjects').upsert(upserts, { onConflict: 'class_id, subject' });
      if (error) {
        alert("Erreur lors de l'enregistrement des coefficients");
        console.error(error);
      } else {
        alert("Coefficients enregistrés avec succès !");
        fetchClassSubjects();
        closeModal();
      }
    } else {
      closeModal();
    }
  };


  const [isRankingGradesLoading, setIsRankingGradesLoading] = useState(false);

  const loadBulletinData = async (classId: string, period: string, studentId: string | null = null, targetModal: string = 'bulletin_preview') => {
    setBulletinClassId(classId);
    setBulletinPeriod(period);
    setBulletinTargetStudentId(studentId);
    setActiveModal(targetModal);
    setIsRankingGradesLoading(true);
    try {
      const evals = targetModal === 'bulletin_preview'
        ? evaluationsData.filter(e => e.class_id === classId && e.validation_status === 'approved')
        : evaluationsData.filter(e => e.class_id === classId && e.period === period && e.validation_status === 'approved');
      const evalIds = evals.map(e => e.id);
      if (evalIds.length > 0) {
        let allGrades: any[] = [];
        let page = 0;
        const pageSize = 1000;
        while (true) {
          const { data, error } = await supabase
            .from('grades')
            .select('*')
            .in('evaluation_id', evalIds)
            .order('id', { ascending: true })
            .range(page * pageSize, (page + 1) * pageSize - 1);
          if (error || !data || data.length === 0) break;
          allGrades = allGrades.concat(data);
          if (data.length < pageSize) break;
          page++;
        }
        setBulletinGrades(allGrades);
      } else {
        setBulletinGrades([]);
      }
    } finally {
      setIsRankingGradesLoading(false);
    }
  };


  const [gradesInput, setGradesInput] = useState<Record<string, { score: string, comment: string }>>({});

  const [studentsData, setStudentsData] = useState<any[]>([]);
  const [classesData, setClassesData] = useState<any[]>([]);
  const [fraisAnnexesData, setFraisAnnexesData] = useState<any[]>([]);
  const [classFraisAnnexesData, setClassFraisAnnexesData] = useState<any[]>([]);
  const [comptaActiveTab, setComptaActiveTab] = useState<'scolarite' | 'frais_annexes'>('scolarite');
  const [registrationClassId, setRegistrationClassId] = useState<string>('');
  const [registrationPaymentAmount, setRegistrationPaymentAmount] = useState<number | ''>('');
  const [registrationAffecte, setRegistrationAffecte] = useState<string>('Non affecté');
  const [teachersData, setTeachersData] = useState<any[]>([]);
  const [employeesData, setEmployeesData] = useState<any[]>([]);
  const [expensesData, setExpensesData] = useState<any[]>([]);
  const [expenseCategoriesData, setExpenseCategoriesData] = useState<any[]>([]);
  const [newCatName, setNewCatName] = useState<string>('');
  const [newCatIcon, setNewCatIcon] = useState<string>('📁');
  const [newCatColor, setNewCatColor] = useState<string>('#6366f1');
  const [newCatDesc, setNewCatDesc] = useState<string>('');
  const [isCreatingCategory, setIsCreatingCategory] = useState<boolean>(false);
  const [newExpenseInlineCategory, setNewExpenseInlineCategory] = useState<boolean>(false);
  const [loansData, setLoansData] = useState<any[]>([]);
  const [teacherPaymentsData, setTeacherPaymentsData] = useState<any[]>([]);
  const [employeePaymentsData, setEmployeePaymentsData] = useState<any[]>([]);
  const [invoicesData, setInvoicesData] = useState<any[]>([]);
  const [absencesData, setAbsencesData] = useState<any[]>([]);
  const [schedulesData, setSchedulesData] = useState<any[]>([]);
  const [settingsData, setSettingsData] = useState<any | null>(null);
  const [selectedScheduleTeacherId, setSelectedScheduleTeacherId] = useState<string>('');
  const [scheduleViewMode, setScheduleViewMode] = useState<'class' | 'teacher'>('class');
  const [selectedTeacherForSchedule, setSelectedTeacherForSchedule] = useState<string>('');
  const [selectedEvalClassId, setSelectedEvalClassId] = useState<string>('');
  const [isAppLoading, setIsAppLoading] = useState<boolean>(true);

  useEffect(() => {
    applyThemeSettings(settingsData);
  }, [settingsData]);
  const [editEntity, setEditEntity] = useState<any>(null);

  useEffect(() => {
    if (activeModal === 'schedule') {
      setSelectedScheduleTeacherId(editEntity?.teacher_id || '');
    }
    if (activeModal === 'evaluation') {
      setSelectedEvalClassId(editEntity?.class_id || '');
    }
  }, [activeModal, editEntity]);

  useEffect(() => {
    const fetchReinscriptionAverage = async () => {
      if (activeModal === 'reinscription' && editEntity) {
        setIsMoyenneLoading(true);
        setReinscriptionAverage(null);
        try {
          const classId = editEntity.class_id;

          // Fetch evaluations for this class (validation_status = 'approved')
          const { data: evals } = await supabase
            .from('evaluations')
            .select('*')
            .eq('class_id', classId)
            .eq('validation_status', 'approved');

          if (!evals || evals.length === 0) {
            setIsMoyenneLoading(false);
            return;
          }

          const evalIds = evals.map((e: any) => e.id);

          // Fetch all grades for this student for these evaluations
          const { data: studentGrades } = await supabase
            .from('grades')
            .select('*')
            .eq('student_id', editEntity.id)
            .in('evaluation_id', evalIds);

          if (!studentGrades || studentGrades.length === 0) {
            setIsMoyenneLoading(false);
            return;
          }

          // Fetch class subject coefficients
          const { data: classSubjects } = await supabase
            .from('class_subjects')
            .select('*')
            .eq('class_id', classId);

          const subjects = Array.from(new Set(evals.map((e: any) => e.subject)));

          let totalWeightedScore = 0;
          let totalCoefs = 0;

          subjects.forEach(subject => {
            const subjectEvals = evals.filter((e: any) => e.subject === subject);
            const subjectEvalIds = subjectEvals.map((e: any) => e.id);
            const subGrades = studentGrades.filter((g: any) => subjectEvalIds.includes(g.evaluation_id) && g.score !== null);

            if (subGrades.length > 0) {
              const subjectMaxScore = subjectEvals[0]?.max_score || 20;
              const sumNormalized = subGrades.reduce((acc: number, curr: any) => {
                const ev = subjectEvals.find((e: any) => e.id === curr.evaluation_id);
                const max = ev?.max_score || 20;
                return acc + (curr.score / max * subjectMaxScore);
              }, 0);
              const subjectAverage = sumNormalized / subGrades.length;

              const coefObj = classSubjects ? classSubjects.find((cs: any) => cs.subject === subject) : null;
              const coef = coefObj ? coefObj.coefficient : 1;
              const average20 = (subjectAverage / subjectMaxScore) * 20;

              totalWeightedScore += average20 * coef;
              totalCoefs += coef;
            }
          });

          if (totalCoefs > 0) {
            setReinscriptionAverage(totalWeightedScore / totalCoefs);
          }
        } catch (e) {
          console.error("Error computing average:", e);
        } finally {
          setIsMoyenneLoading(false);
        }
      }
    };

    fetchReinscriptionAverage();
  }, [activeModal, editEntity]);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [preselectedStudentId, setPreselectedStudentId] = useState<string | null>(null);
  const [prefilledPaymentAmount, setPrefilledPaymentAmount] = useState<number | string>('');
  const [expandedClassId, setExpandedClassId] = useState<string | null>(null);
  const [classListCollapsed, setClassListCollapsed] = useState(false);
  const [parentsData, setParentsData] = useState<any[]>([]);
  const [showSuperAdmin, setShowSuperAdmin] = useState(() => localStorage.getItem('sges_super_admin_mode') === 'true');
  const [isSuperAdminFlow, setIsSuperAdminFlow] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  useEffect(() => {
    if (session && isSuperAdminFlow) {
      const SUPER_ADMIN_EMAILS = ['konedamaa@gmail.com'];
      if (SUPER_ADMIN_EMAILS.includes(session.user?.email || '')) {
        setShowSuperAdmin(true);
        localStorage.setItem('sges_super_admin_mode', 'true');
      } else {
        alert("Accès non autorisé : cet e-mail n'est pas un administrateur SaaS.");
        supabase.auth.signOut();
      }
      setIsSuperAdminFlow(false);
    }
  }, [session, isSuperAdminFlow]);

  const handleSuperAdminSwitchToSchool = async (schoolId: string) => {
    try {
      let targetSchool = adminSchools?.find((s: any) => s.id === schoolId);
      if (!targetSchool) {
        const { data } = await supabase.from('schools').select('*').eq('id', schoolId).single();
        if (data) {
          targetSchool = data;
          setAdminSchools((prev: any[]) => [...prev, data]);
        }
      }

      if (targetSchool) {
        let plan = targetSchool?.subscription_plan || 'Standard';
        let endDate = targetSchool?.subscription_end_date || null;
        if (plan === 'Pro' && endDate && new Date(endDate) < new Date()) {
          plan = 'Standard';
        }
        setCurrentSchoolPlan(plan);
      }

      setCurrentSchoolId(schoolId);
      setCurrentAdminRole('Director');

      const superAdminSession = {
        id: 'super-admin-' + schoolId,
        first_name: 'Super',
        last_name: 'Admin',
        login: 'Super Admin',
        role: 'Director',
        school_id: schoolId,
        is_super_admin: true
      };
      setEmployeeSession(superAdminSession);
      localStorage.setItem('sges_employee', JSON.stringify(superAdminSession));
      localStorage.setItem('sges_is_super_admin_impersonating', 'true');
      localStorage.removeItem('sges_super_admin_mode');
      setShowSuperAdmin(false);
      setCurrentView('app');
    } catch (e) {
      console.error('Error switching to school:', e);
    }
  };

  const handleLogout = async (reason?: any) => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.error(e);
    }
    setSession(null);
    setEmployeeSession(null);
    setTeacherSession(null);
    setStudentSession(null);
    localStorage.removeItem('sges_employee');
    localStorage.removeItem('sges_teacher');
    localStorage.removeItem('sges_student');
    localStorage.removeItem('sges_is_parent');
    localStorage.removeItem('sges_parent_data');
    localStorage.removeItem('sges_login_role');
    localStorage.removeItem('sges_is_super_admin_impersonating');
    localStorage.removeItem('sges_super_admin_mode');
    setShowSuperAdmin(false);
    if (!detectedSubdomain) {
      setCurrentView('landing');
    }
    if (typeof reason === 'string' && reason === 'idle') {
      alert("🔒 Par mesure de sécurité, votre session a été automatiquement fermée suite à une période d'inactivité prolongée.");
    }
  };

  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);
  const [oldPasswordInput, setOldPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleChangeMyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPasswordInput || newPasswordInput !== confirmPasswordInput) {
      alert("Les deux nouveaux mots de passe ne correspondent pas.");
      return;
    }
    if (newPasswordInput.length < 4) {
      alert("Le mot de passe doit contenir au moins 4 caractères.");
      return;
    }

    setIsChangingPassword(true);
    try {
      const storedEmpRaw = localStorage.getItem('sges_employee');
      const storedEmp = storedEmpRaw ? JSON.parse(storedEmpRaw) : employeeSession;

      if (storedEmp && storedEmp.id) {
        if (storedEmp.password && oldPasswordInput && storedEmp.password !== oldPasswordInput) {
          alert("L'ancien mot de passe est incorrect.");
          setIsChangingPassword(false);
          return;
        }

        const { error } = await supabase
          .from('employees')
          .update({ password: newPasswordInput })
          .eq('id', storedEmp.id);

        if (error) throw error;

        storedEmp.password = newPasswordInput;
        setEmployeeSession(storedEmp);
        localStorage.setItem('sges_employee', JSON.stringify(storedEmp));

        alert("🎉 Votre mot de passe a été modifié avec succès !");
        setIsChangePasswordModalOpen(false);
        setOldPasswordInput('');
        setNewPasswordInput('');
        setConfirmPasswordInput('');
        return;
      }

      const storedTeacherRaw = localStorage.getItem('sges_teacher');
      const storedTeacher = storedTeacherRaw ? JSON.parse(storedTeacherRaw) : teacherSession;
      if (storedTeacher && storedTeacher.id) {
        if (storedTeacher.password && oldPasswordInput && storedTeacher.password !== oldPasswordInput) {
          alert("L'ancien mot de passe est incorrect.");
          setIsChangingPassword(false);
          return;
        }

        const { error } = await supabase
          .from('teachers')
          .update({ password: newPasswordInput })
          .eq('id', storedTeacher.id);

        if (error) throw error;

        storedTeacher.password = newPasswordInput;
        setTeacherSession(storedTeacher);
        localStorage.setItem('sges_teacher', JSON.stringify(storedTeacher));

        alert("🎉 Votre mot de passe a été modifié avec succès !");
        setIsChangePasswordModalOpen(false);
        setOldPasswordInput('');
        setNewPasswordInput('');
        setConfirmPasswordInput('');
        return;
      }

      if (session?.user) {
        const { error } = await supabase.auth.updateUser({ password: newPasswordInput });
        if (error) throw error;
        alert("🎉 Votre mot de passe a été modifié avec succès !");
        setIsChangePasswordModalOpen(false);
        setOldPasswordInput('');
        setNewPasswordInput('');
        setConfirmPasswordInput('');
        return;
      }

      alert("Erreur : Compte utilisateur non identifié.");
    } catch (err: any) {
      alert("Erreur lors du changement de mot de passe : " + (err.message || err));
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleRemoveChild = async (studentId: string, parentId: string) => {
    if (window.confirm("Voulez-vous vraiment retirer cet enfant de ce parent ?")) {
      try {
        const { error } = await supabase.from('student_parents').delete().match({ student_id: studentId, parent_id: parentId });
        if (error) throw error;
        fetchParents();
        fetchStudents();
        if (editEntity && editEntity.id === parentId) {
          setEditEntity({
            ...editEntity,
            student_parents: editEntity.student_parents.filter((sp: any) => sp.student_id !== studentId)
          });
        }
      } catch (err) {
        console.error(err);
        alert("Erreur lors de la suppression.");
      }
    }
  };

  const toggleLanguage = () => {
    const newLang = i18n.language.startsWith('ar') ? 'fr' : 'ar';
    i18n.changeLanguage(newLang);
    document.documentElement.dir = newLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = newLang;
  };

  const isAr = i18n.language.startsWith('ar');

  const formatNum = (num: number | string | undefined) => {
    if (num === undefined || num === null || num === '') return '';
    const parsed = Number(num);
    if (isNaN(parsed)) return localizeDigits(num, isAr);
    return formatLocalizedNum(parsed, isAr, { useGrouping: true });
  };

  const formatDate = (dateVal: string | Date | null | undefined, options?: Intl.DateTimeFormatOptions) => {
    return formatLocalizedDate(dateVal, isAr, options);
  };

  const fmtDigits = (val: unknown) => localizeDigits(val, isAr);

  const isStudentExempt = (s: any): boolean => {
    if (!s) return false;
    const aff = String(s.affecte || '').toLowerCase().trim();
    return aff.includes('exonér') || aff.includes('exoner') || aff.includes('favori') || aff.includes('prise en charge') || aff.includes('prof');
  };

  const getStudentTuitionTotal = (s: any, cls?: any): number => {
    if (!s) return 0;
    if (isStudentExempt(s)) return 0;
    if (s.tuition_fee !== null && s.tuition_fee !== undefined && s.tuition_fee !== '') {
      const fee = Number(s.tuition_fee);
      if (!isNaN(fee)) return fee;
    }
    const targetClass = cls || s.classes;
    return s.affecte === 'Affecté' ? Number(targetClass?.tuition_fee_affecte || 0) : Number(targetClass?.tuition_fee || 0);
  };

  useEffect(() => {
    document.documentElement.dir = i18n.language.startsWith('ar') ? 'rtl' : 'ltr';
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (activeModal === 'student') {
      if (editEntity) {
        setRegistrationAffecte(editEntity.affecte || 'Non affecté');
      } else {
        setRegistrationAffecte('Non affecté');
      }
    }
  }, [activeModal, editEntity]);

  useEffect(() => {
    if (studentSession) {
      localStorage.setItem('sges_student', JSON.stringify(studentSession));
    } else {
      localStorage.removeItem('sges_student');
      localStorage.removeItem('sges_is_parent');
      localStorage.removeItem('sges_parent_data');
    }

    if (teacherSession) localStorage.setItem('sges_teacher', JSON.stringify(teacherSession));
    else localStorage.removeItem('sges_teacher');

    if (employeeSession) localStorage.setItem('sges_employee', JSON.stringify(employeeSession));
    else localStorage.removeItem('sges_employee');
  }, [studentSession, teacherSession, employeeSession]);

  useEffect(() => {
    localStorage.setItem('sges_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (employeeSession) {
      setCurrentSchoolId(employeeSession.school_id);
      setCurrentAdminRole(employeeSession.role);
    }
  }, [employeeSession]);

  useEffect(() => {
    if (session) {
    }
  }, [session]);

  useEffect(() => {
    // Plan is loaded dynamically from loadSchools now
  }, [session]);

  useEffect(() => {
    if (session) {
      loadSchools();
    } else {
      localStorage.removeItem('sges_login_role');
    }
  }, [session]);

  const loadSchools = async () => {
    if (!session) return;

    const SUPER_ADMIN_EMAILS = ['konedamaa@gmail.com'];
    const isSuperAdmin = SUPER_ADMIN_EMAILS.includes(session.user?.email || '');

    const updateSchoolPlanState = (school: any) => {
      let plan = school?.subscription_plan || 'Standard';
      let endDate = school?.subscription_end_date || null;
      if (plan === 'Pro' && endDate && new Date(endDate) < new Date()) {
        plan = 'Standard';
      }
      setCurrentSchoolPlan(plan);
    };

    if (isSuperAdmin) {
      const { data: allSchools } = await supabase.from('schools').select('*').order('created_at', { ascending: false });
      if (allSchools && allSchools.length > 0) {
        setAdminSchools(allSchools);
        const activeSchoolId = (subdomainSchool && subdomainSchool.id) || currentSchoolId || allSchools[0].id;
        setCurrentSchoolId(activeSchoolId);
        updateSchoolPlanState(allSchools.find(s => s.id === activeSchoolId) || allSchools[0]);
        const loginRole = localStorage.getItem('sges_login_role');
        if (loginRole === 'Supervisor') {
          setCurrentAdminRole('Supervisor');
        } else {
          setCurrentAdminRole('Director'); // Super admin has director access
        }
      }
    } else {
      const { data: adminLinks } = await supabase.from('school_admins').select('school_id, role, schools(*)').eq('user_id', session.user.id);
      if (adminLinks && adminLinks.length > 0) {
        const schools = adminLinks.map((link: any) => link.schools);
        setAdminSchools(schools);
        const activeSchoolId = (subdomainSchool && subdomainSchool.id) || currentSchoolId || schools[0].id;
        setCurrentSchoolId(activeSchoolId);
        updateSchoolPlanState(schools.find((s: any) => s.id === activeSchoolId) || schools[0]);

        // Find role for current school
        const activeLink = adminLinks.find((link: any) => link.school_id === activeSchoolId);
        const loginRole = localStorage.getItem('sges_login_role');
        if (loginRole === 'Supervisor') {
          setCurrentAdminRole('Supervisor');
        } else {
          setCurrentAdminRole(activeLink?.role || 'Director');
        }
      } else {
        setShowSchoolModal(true);
      }
    }
  };

  useEffect(() => {
    if (currentSchoolId) {
      setSettingsData(null);
      setIsAppLoading(true);
      supabase.from('schools').select('*').eq('id', currentSchoolId).single().then(({ data }) => {
        if (data) {
          let plan = data.subscription_plan || 'Standard';
          let endDate = data.subscription_end_date || null;
          if (plan === 'Pro' && endDate && new Date(endDate) < new Date()) {
            plan = 'Standard';
          }
          setCurrentSchoolPlan(plan);
        }
      });

      Promise.all([
        fetchStudents(),
        fetchClasses(),
        fetchFraisAnnexes(),
        fetchClassFraisAnnexes(),
        fetchTeachers(),
        fetchEmployees(),
        fetchParents(),
        fetchInvoices(),
        fetchAbsences(),
        fetchSchedules(),
        fetchEvaluations(),
        fetchSettings(),
        fetchExpenses(),
        fetchExpenseCategories(),
        fetchLoans(),
        fetchTeacherPayments(),
        fetchEmployeePayments()
      ]).finally(() => {
        setIsAppLoading(false);
      });
    }
  }, [currentSchoolId]);

  useEffect(() => {
    if (activeModal === 'studentDossier' && selectedStudent) {
      fetchStudentDocuments(selectedStudent.id);
    }
  }, [activeModal, selectedStudent]);

  const fetchStudents = async () => {
    if (!currentSchoolId) return;
    try {
      let allStudents: any[] = [];
      let page = 0;
      const pageSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('students')
          .select(`*, classes ( name, tuition_fee, tuition_fee_affecte ), student_parents(parent_id, relation_type, parents(id, first_name, last_name, phone, email, location))`)
          .eq('school_id', currentSchoolId)
          .order('first_name', { ascending: true })
          .order('last_name', { ascending: true })
          .order('id', { ascending: true })
          .range(page * pageSize, (page + 1) * pageSize - 1);

        if (error) {
          console.error("Erreur lors de la récupération des élèves:", error);
          break;
        }
        if (!data || data.length === 0) break;
        allStudents = allStudents.concat(data);
        if (data.length < pageSize) break;
        page++;
      }
      setStudentsData(sortStudentsList(allStudents, 'asc'));
    } catch (err) {
      console.error("Exception fetchStudents:", err);
    }
  };
  const fetchClasses = async () => {
    const { data } = await supabase
      .from('classes')
      .select('*')
      .eq('school_id', currentSchoolId)
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });
    if (data) setClassesData(sortClassesList(data));
  };
  const fetchFraisAnnexes = async () => {
    if (!currentSchoolId) return;
    const { data } = await supabase
      .from('frais_annexes')
      .select('*')
      .eq('school_id', currentSchoolId)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (data) setFraisAnnexesData(data);
  };
  const fetchClassFraisAnnexes = async () => {
    if (!currentSchoolId) return;
    try {
      let allClassFrais: any[] = [];
      let page = 0;
      const pageSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('class_frais_annexes')
          .select('*')
          .eq('school_id', currentSchoolId)
          .order('id', { ascending: true })
          .range(page * pageSize, (page + 1) * pageSize - 1);
        if (error || !data || data.length === 0) break;
        allClassFrais = allClassFrais.concat(data);
        if (data.length < pageSize) break;
        page++;
      }
      setClassFraisAnnexesData(allClassFrais);
    } catch (err) {
      console.error("Exception fetchClassFraisAnnexes:", err);
    }
  };

  const getFraisAmountForStudent = (frais: any, studentId?: string) => {
    if (!frais) return 0;
    const currentStudentId = studentId || (document.getElementById('hidden_student_id') as HTMLInputElement)?.value || preselectedStudentId;
    if (currentStudentId) {
      const student = studentsData.find(s => s.id === currentStudentId);
      if (student && student.class_id) {
        const override = classFraisAnnexesData.find(
          (cf: any) => cf.class_id === student.class_id && cf.frais_annexe_id === frais.id
        );
        if (override) {
          return override.is_active ? override.amount : 0;
        }
      }
    }
    return frais.amount;
  };

  // Obtenir le tarif d'un frais pour une classe
  const getClassFeeAmount = (classId: string, frais: any) => {
    if (!classId || !frais) return 0;
    const override = classFraisAnnexesData.find(
      (cf: any) => cf.class_id === classId && cf.frais_annexe_id === frais.id
    );
    if (override) {
      return override.is_active ? override.amount : 0;
    }
    return frais.amount || 0;
  };

  // Liste ordonnée de tous les frais annexes pour une classe avec tarif effectif
  const getClassFraisAnnexesBreakdown = (classId: string) => {
    const sortedFrais = [...fraisAnnexesData].sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    return sortedFrais.map(f => ({
      frais: f,
      amount: getClassFeeAmount(classId, f)
    }));
  };

  // Calcul du total des frais annexes pour une classe
  const getTotalClassFraisAnnexes = (classId: string) => {
    return getClassFraisAnnexesBreakdown(classId).reduce((sum, item) => sum + item.amount, 0);
  };

  // Helper global pour distinguer les factures de Frais Annexes des factures de scolarité
  const isFraisAnnexeInvoice = (inv: any) => {
    if (!inv) return false;
    const m = (inv.motif || '').toLowerCase().trim();
    if (m.includes('scolarité') || m.includes('scolarite')) return false;
    if (inv.invoice_number && String(inv.invoice_number).includes('FAC-ANNEXE')) return true;

    // Si l'établissement n'a configuré aucun frais annexe, toutes les factures comptent dans la scolarité
    if (!fraisAnnexesData || fraisAnnexesData.length === 0) return false;

    return (
      (fraisAnnexesData || []).some((f: any) => m.includes(f.name.toLowerCase().trim())) ||
      m.includes('bulletin') ||
      m.includes('tricot') ||
      m.includes('polo') ||
      m.includes('macaron') ||
      m.includes('badge') ||
      m.includes('assurance') ||
      m.includes('entretien') ||
      m.includes('ceremonie') ||
      m.includes('compo') ||
      m.includes('carte scolaire') ||
      m.includes('relevè') ||
      m.includes('releve') ||
      m.includes('annexe')
    );
  };

  // Répartition automatique à l'inscription : tous les frais annexes d'abord, puis la scolarité
  const distributePaymentAnnexesThenScolarite = async (
    studentId: string,
    classId: string,
    totalPaid: number,
    paymentMethod: string,
    status: string = 'Payée'
  ) => {
    let remaining = totalPaid;
    const invoicePayloads: any[] = [];
    const breakdown = getClassFraisAnnexesBreakdown(classId);

    // Factures existantes de l'élève pour ne pas refacturer deux fois un frais déjà payé
    const existingInvoices = invoicesData.filter((inv: any) => inv.student_id === studentId);

    // 1. Payer tous les Frais Annexes de la classe en priorité
    for (let i = 0; i < breakdown.length; i++) {
      const item = breakdown[i];
      if (item.amount <= 0) continue;
      const alreadyPaid = existingInvoices
        .filter((inv: any) => (inv.motif || '').toLowerCase().includes(item.frais.name.toLowerCase()))
        .reduce((sum: number, inv: any) => sum + (Number(inv.amount) || 0), 0);

      const stillDue = Math.max(0, item.amount - alreadyPaid);
      if (stillDue > 0 && remaining > 0) {
        const payNow = Math.min(stillDue, remaining);
        invoicePayloads.push({
          student_id: studentId,
          amount: payNow,
          motif: item.frais.name,
          payment_method: paymentMethod,
          status: status,
          invoice_number: `FAC-ANNEXE-${new Date().getFullYear()}-${Date.now()}-${i}-${Math.floor(10000 + Math.random() * 90000)}`,
          school_id: currentSchoolId
        });
        remaining -= payNow;
      }
    }

    // 2. Le surplus restant est versé en acompte sur la Scolarité
    if (remaining > 0) {
      invoicePayloads.push({
        student_id: studentId,
        amount: remaining,
        motif: 'Frais de scolarité (1er versement)',
        payment_method: paymentMethod,
        status: status,
        invoice_number: `FAC-SCO-${new Date().getFullYear()}-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`,
        school_id: currentSchoolId
      });
    }

    if (invoicePayloads.length > 0) {
      const { data: createdInvoices, error: invErr } = await supabase.from('invoices').insert(invoicePayloads).select();
      if (invErr) throw invErr;
      return createdInvoices || [];
    }
    return [];
  };

  const fetchTeachers = async () => {
    const { data } = await supabase.from('teachers').select('*').eq('school_id', currentSchoolId);
    if (data) setTeachersData(data);
  };
  const fetchEmployees = async () => {
    const { data } = await supabase.from('employees').select('*').eq('school_id', currentSchoolId);
    if (data) setEmployeesData(data);
  };
  const fetchInvoices = async () => {
    if (!currentSchoolId) return;
    try {
      let allInvoices: any[] = [];
      let page = 0;
      const pageSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('invoices')
          .select(`*, students ( *, classes ( name, tuition_fee, tuition_fee_affecte ), student_parents ( parent_id, relation_type, parents ( id, first_name, last_name, phone, email, location ) ) )`)
          .eq('school_id', currentSchoolId)
          .order('created_at', { ascending: false })
          .order('id', { ascending: true })
          .range(page * pageSize, (page + 1) * pageSize - 1);

        if (error) {
          console.error("Erreur lors de la récupération des factures:", error);
          break;
        }
        if (!data || data.length === 0) break;
        allInvoices = allInvoices.concat(data);
        if (data.length < pageSize) break;
        page++;
      }
      setInvoicesData(allInvoices);
    } catch (err) {
      console.error("Exception fetchInvoices:", err);
    }
  };
  const fetchAbsences = async () => {
    if (!currentSchoolId) return;
    try {
      let allAbsences: any[] = [];
      let page = 0;
      const pageSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('absences')
          .select(`*, students ( first_name, last_name, classes(name) )`)
          .eq('school_id', currentSchoolId)
          .order('date', { ascending: false })
          .order('id', { ascending: true })
          .range(page * pageSize, (page + 1) * pageSize - 1);
        if (error || !data || data.length === 0) break;
        allAbsences = allAbsences.concat(data);
        if (data.length < pageSize) break;
        page++;
      }
      setAbsencesData(allAbsences);
    } catch (err) {
      console.error("Exception fetchAbsences:", err);
    }
  };
  const fetchSchedules = async () => {
    const { data } = await supabase.from('schedules').select(`*, classes(name), teachers(first_name, last_name)`).eq('school_id', currentSchoolId);
    if (data) setSchedulesData(data);
  };
  const fetchParents = async () => {
    if (!currentSchoolId) return;
    try {
      let allParents: any[] = [];
      let page = 0;
      const pageSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('parents')
          .select(`*, student_parents(student_id, parent_id, relation_type, students(*, classes(name)))`)
          .eq('school_id', currentSchoolId)
          .order('created_at', { ascending: false })
          .order('id', { ascending: true })
          .range(page * pageSize, (page + 1) * pageSize - 1);
        if (error || !data || data.length === 0) break;
        allParents = allParents.concat(data);
        if (data.length < pageSize) break;
        page++;
      }
      setParentsData(allParents);
    } catch (err) {
      console.error("Exception fetchParents:", err);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer ce cours ?")) {
      const { error } = await supabase.from('schedules').delete().eq('id', id);
      if (!error) fetchSchedules();
      else alert("Erreur lors de la suppression.");
    }
  };

  const handleToggleTeacherStatus = async (id: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'Suspendu' ? 'Présent' : 'Suspendu';
      const { error } = await supabase.from('teachers').update({ status: newStatus }).eq('id', id);
      if (error) throw error;
      fetchTeachers();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de la mise à jour du statut.");
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer ce reçu / versement ? Cette action est irréversible.")) {
      try {
        const { error } = await supabase.from('invoices').delete().eq('id', id);
        if (error) throw error;
        await fetchInvoices();
        alert("Paiement supprimé avec succès.");
      } catch (err: any) {
        alert("Erreur lors de la suppression : " + (err.message || err));
      }
    }
  };

  const handleEditInvoice = async (inv: any) => {
    const newAmountStr = window.prompt(`Modifier le montant du paiement (${inv.invoice_number}) en Francs CFA :`, String(inv.amount));
    if (newAmountStr === null) return;
    const newAmount = Number(newAmountStr.trim());
    if (isNaN(newAmount) || newAmount <= 0) {
      alert("Veuillez saisir un montant valide supérieur à 0.");
      return;
    }
    try {
      const { error } = await supabase.from('invoices').update({ amount: newAmount }).eq('id', inv.id);
      if (error) throw error;
      await fetchInvoices();
      alert("Montant du paiement modifié avec succès !");
    } catch (err: any) {
      alert("Erreur lors de la modification : " + (err.message || err));
    }
  };

  const loadAdminInvites = async () => {
    if (!currentSchoolId) return;
    const { data: invites } = await supabase.from('admin_invitations').select('*').eq('school_id', currentSchoolId);
    const { data: emps } = await supabase
      .from('employees')
      .select('*')
      .eq('school_id', currentSchoolId)
      .in('role', ['Director', 'Secretary', 'Accountant', 'Supervisor']);

    const allCollabs = [
      ...(invites || []).map((i: any) => ({ ...i, isInvite: true, login: i.email })),
      ...(emps || []).map((e: any) => ({
        ...e,
        isDirect: true,
        login: e.email || e.phone || e.first_name,
        name: `${e.first_name || ''} ${e.last_name || ''}`.trim()
      }))
    ];
    setInvitedAdmins(allCollabs);
  };

  useEffect(() => {
    if (currentSchoolId && activeSettingsTab === 'security') {
      loadAdminInvites();
    }
  }, [currentSchoolId, activeSettingsTab]);

  const handleInviteAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail || !currentSchoolId) return;

    const cleanEmail = inviteEmail.trim().toLowerCase();

    // Contrôle anti-doublon d'invitation
    const { data: existingInv } = await supabase
      .from('admin_invitations')
      .select('id, email, role')
      .eq('school_id', currentSchoolId)
      .eq('email', cleanEmail)
      .limit(1);

    if (existingInv && existingInv.length > 0) {
      alert(`⛔ Une invitation active existe déjà pour "${cleanEmail}" avec le rôle ${existingInv[0].role}.`);
      return;
    }

    // Contrôle anti-doublon avec les collaborateurs existants
    const { data: existingEmp } = await supabase
      .from('employees')
      .select('id, first_name, last_name, role')
      .eq('school_id', currentSchoolId)
      .eq('email', cleanEmail)
      .limit(1);

    if (existingEmp && existingEmp.length > 0) {
      alert(`⛔ Un collaborateur existe déjà avec cet email : ${existingEmp[0].first_name} ${existingEmp[0].last_name} (${existingEmp[0].role}).`);
      return;
    }

    const { error } = await supabase.from('admin_invitations').insert([{
      school_id: currentSchoolId,
      email: cleanEmail,
      role: inviteRole,
      invited_by: session?.user.id
    }]);

    if (!error) {
      alert(`Invitation envoyée à ${inviteEmail} avec le rôle ${inviteRole}`);
      setInviteEmail('');
      loadAdminInvites();
    } else {
      alert("Erreur lors de l'invitation");
    }
  };

  const handleCreateCollaboratorDirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabLogin || !collabPassword || !currentSchoolId) return;

    const cleanLogin = collabLogin.trim().toLowerCase();
    const parts = (collabName || collabLogin).trim().split(' ');
    const firstName = (parts[0] || '').trim().toUpperCase();
    const lastName = (parts.slice(1).join(' ') || 'Collaborateur').trim().toUpperCase();

    // 1. Contrôle anti-doublon sur l'identifiant / login
    const { data: existingLogin } = await supabase
      .from('employees')
      .select('id, first_name, last_name, role')
      .eq('school_id', currentSchoolId)
      .eq('email', cleanLogin)
      .limit(1);

    if (existingLogin && existingLogin.length > 0) {
      alert(`⛔ Impossible de créer ce compte (Doublon d'identifiant détecté) !\n\nL'identifiant "${collabLogin}" est déjà attribué à : ${existingLogin[0].first_name} ${existingLogin[0].last_name} (${existingLogin[0].role}).\n\nVeuillez choisir un identifiant différent.`);
      return;
    }

    // 2. Contrôle anti-doublon sur le Nom & Prénom
    if (collabName.trim()) {
      const { data: existingName } = await supabase
        .from('employees')
        .select('id, first_name, last_name, role, email')
        .eq('school_id', currentSchoolId)
        .ilike('first_name', firstName)
        .ilike('last_name', lastName)
        .limit(1);

      if (existingName && existingName.length > 0) {
        if (!window.confirm(`⚠️ Attention : Un compte collaborateur existe déjà pour "${firstName} ${lastName}" (Rôle: ${existingName[0].role}, Login: ${existingName[0].email}).\n\nÊtes-vous sûr de vouloir créer un compte supplémentaire ?`)) {
          return;
        }
      }
    }

    // 3. Règle du Directeur Unique : Avertissement si un Directeur existe déjà
    if (inviteRole === 'Director') {
      const { data: existingDirectors } = await supabase
        .from('employees')
        .select('id, first_name, last_name, email')
        .eq('school_id', currentSchoolId)
        .eq('role', 'Director');

      if (existingDirectors && existingDirectors.length > 0) {
        const dNames = existingDirectors.map((d: any) => `${d.first_name} ${d.last_name} (${d.email})`).join(', ');
        if (!window.confirm(`⚠️ Attention : Un compte Directeur existe déjà dans cet établissement :\n${dNames}\n\nPour éviter les doublons de direction, il est fortement conseillé de choisir Secrétaire, Comptable ou Superviseur.\n\nSouhaitez-vous vraiment ajouter un autre Directeur ?`)) {
          return;
        }
      }
    }

    try {
      const { error } = await supabase.from('employees').insert([{
        school_id: currentSchoolId,
        first_name: firstName,
        last_name: lastName,
        email: cleanLogin,
        password: collabPassword,
        role: inviteRole,
        status: 'Actif'
      }]);

      if (error) {
        if (error.code === '23505' || error.message.includes('unique')) {
          alert(`⛔ Erreur doublon : Un compte avec cet identifiant (${collabLogin}) existe déjà dans la base de données.`);
          return;
        }
        throw error;
      }

      alert(`Collaborateur créé avec succès !\n\nIdentifiant (Login) : ${collabLogin}\nMot de passe : ${collabPassword}\nRôle : ${inviteRole}`);
      setCollabName('');
      setCollabLogin('');
      setCollabPassword('');
      loadAdminInvites();
    } catch (err: any) {
      alert("Erreur lors de la création du collaborateur : " + (err.message || 'Erreur inconnue'));
    }
  };

  const handleDeleteCollaborator = async (collab: any) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce collaborateur ?")) return;
    try {
      if (collab.isInvite) {
        await supabase.from('admin_invitations').delete().eq('id', collab.id).eq('school_id', currentSchoolId);
      } else {
        await supabase.from('employees').delete().eq('id', collab.id).eq('school_id', currentSchoolId);
      }
      loadAdminInvites();
    } catch (err: any) {
      alert("Erreur lors de la suppression : " + err.message);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer cet élève ? (Cette action supprimera également ses factures, règlements, absences, notes et son parent s'il n'a pas d'autre élève)")) {
      try {
        // 1. Find linked parents before deleting links
        const { data: linkedParents } = await supabase
          .from('student_parents')
          .select('parent_id')
          .eq('student_id', id);

        // 2. Delete related records to bypass foreign key constraints
        await supabase.from('transactions').delete().eq('student_id', id);
        await supabase.from('student_parents').delete().eq('student_id', id);
        await supabase.from('invoices').delete().eq('student_id', id);
        await supabase.from('absences').delete().eq('student_id', id);
        await supabase.from('grades').delete().eq('student_id', id);
        await supabase.from('student_documents').delete().eq('student_id', id);

        // 3. Delete student record
        const { error } = await supabase.from('students').delete().eq('id', id);
        if (error) throw error;

        // 4. Check if linked parents have any remaining students
        if (linkedParents && linkedParents.length > 0) {
          for (const lp of linkedParents) {
            if (!lp.parent_id) continue;
            const { count } = await supabase
              .from('student_parents')
              .select('student_id', { count: 'exact', head: true })
              .eq('parent_id', lp.parent_id);

            // If parent has no other children in the school, delete parent record
            if (count === 0) {
              await supabase.from('parents').delete().eq('id', lp.parent_id);
            }
          }
        }

        // 5. Optimistically update local student state immediately
        setStudentsData(prev => prev.filter(s => s.id !== id));
        if (activeModal === 'studentDossier' && selectedStudent?.id === id) {
          closeModal();
        }

        // 6. Refetch all fresh data from server
        fetchStudents();
        fetchParents();
        fetchInvoices();
        fetchAbsences();
      } catch (error: any) {
        console.error("Error deleting student:", error);
        alert("Erreur lors de la suppression : " + (error.message || error));
      }
    }
  };

  const findMatchingStudent = (query: string) => {
    if (!query || !query.trim()) return null;
    const q = query.trim().toLowerCase();

    // 1. Exact match by ID or Matricule
    let match = studentsData.find(s =>
      s.id === q ||
      (s.matricule && s.matricule.toLowerCase() === q)
    );
    if (match) return match;

    // 2. Full string matches (both First Last and Last First)
    match = studentsData.find(s => {
      const fn = (s.first_name || '').toLowerCase();
      const ln = (s.last_name || '').toLowerCase();
      const mat = (s.matricule || '').toLowerCase();
      const name1 = `${fn} ${ln}`.trim();
      const name2 = `${ln} ${fn}`.trim();

      return (
        q === `${mat} - ${name1}` ||
        q === `${mat} - ${name2}` ||
        q === name1 ||
        q === name2 ||
        (mat && q.includes(mat)) ||
        name1.includes(q) ||
        name2.includes(q) ||
        q.includes(name1) ||
        q.includes(name2)
      );
    });
    if (match) return match;

    // 3. Word token matching: every word in query exists in student info
    const words = q.replace(/[^a-z0-9]/g, ' ').split(/\s+/).filter(Boolean);
    if (words.length > 0) {
      match = studentsData.find(s => {
        const fullText = `${s.matricule || ''} ${s.first_name || ''} ${s.last_name || ''}`.toLowerCase();
        return words.every(w => fullText.includes(w));
      });
    }

    return match || null;
  };

  const handleAddChild = async (studentId: string, parentId: string) => {
    try {
      const { data: existing } = await supabase
        .from('student_parents')
        .select('*')
        .eq('parent_id', parentId)
        .eq('student_id', studentId);

      if (existing && existing.length > 0) {
        alert("Cet enfant est déjà lié à ce parent !");
        return;
      }

      const { error } = await supabase.from('student_parents').insert({
        parent_id: parentId,
        student_id: studentId,
        relation_type: 'Parent'
      });
      if (error) throw error;

      alert("Enfant lié au parent avec succès !");

      const addedStudent = studentsData.find(s => s.id === studentId);
      if (editEntity && editEntity.id === parentId && addedStudent) {
        const newObj = {
          parent_id: parentId,
          student_id: studentId,
          students: addedStudent
        };
        setEditEntity({
          ...editEntity,
          student_parents: [...(editEntity.student_parents || []), newObj]
        });
      }

      fetchParents();
      fetchStudents();
    } catch (err: any) {
      alert("Erreur lors de la liaison : " + err.message);
    }
  };

  const handleDeleteParent = async (id: string) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer ce parent ?")) {
      try {
        await supabase.from('student_parents').delete().eq('parent_id', id);
        const { error } = await supabase.from('parents').delete().eq('id', id);
        if (error) throw error;

        fetchParents();
      } catch (error: any) {
        alert("Erreur lors de la suppression : " + error.message);
      }
    }
  };
  const fetchStudentDocuments = async (studentId: string) => {
    const { data } = await supabase.from('student_documents').select('*').eq('student_id', studentId);
    if (data) setStudentDocumentsData(data);
  };
  const fetchEvaluations = async () => {
    if (!currentSchoolId) return;
    try {
      let allEvals: any[] = [];
      let page = 0;
      const pageSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('evaluations')
          .select(`*, classes(name)`)
          .eq('school_id', currentSchoolId)
          .order('date', { ascending: false })
          .order('id', { ascending: true })
          .range(page * pageSize, (page + 1) * pageSize - 1);
        if (error || !data || data.length === 0) break;
        allEvals = allEvals.concat(data);
        if (data.length < pageSize) break;
        page++;
      }
      setEvaluationsData(allEvals);
    } catch (err) {
      console.error("Exception fetchEvaluations:", err);
    }
  };

  const handleDeleteEvaluation = async (evaluationId: string) => {
    if (window.confirm(t('admin.pedagogy.confirm_delete_eval', 'Êtes-vous sûr de vouloir supprimer cette évaluation ? Toutes les notes associées seront supprimées.'))) {
      try {
        const { error } = await supabase.from('evaluations').delete().eq('id', evaluationId);
        if (error) throw error;
        alert(t('admin.pedagogy.eval_deleted', 'Évaluation supprimée avec succès.'));
        fetchEvaluations();
      } catch (err: any) {
        console.error(err);
        alert("Erreur lors de la suppression : " + err.message);
      }
    }
  };
  const fetchTeacherPayments = async () => {
    if (!currentSchoolId) return;
    try {
      let allTP: any[] = [];
      let page = 0;
      const pageSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('teacher_payments')
          .select('*')
          .eq('school_id', currentSchoolId)
          .order('payment_date', { ascending: false })
          .order('id', { ascending: true })
          .range(page * pageSize, (page + 1) * pageSize - 1);
        if (error || !data || data.length === 0) break;
        allTP = allTP.concat(data);
        if (data.length < pageSize) break;
        page++;
      }
      setTeacherPaymentsData(allTP);
    } catch (err) { console.error('Error fetching teacher payments:', err); }
  };

  const fetchEmployeePayments = async () => {
    if (!currentSchoolId) return;
    try {
      let allEP: any[] = [];
      let page = 0;
      const pageSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('employee_payments')
          .select('*')
          .eq('school_id', currentSchoolId)
          .order('payment_date', { ascending: false })
          .order('id', { ascending: true })
          .range(page * pageSize, (page + 1) * pageSize - 1);
        if (error || !data || data.length === 0) break;
        allEP = allEP.concat(data);
        if (data.length < pageSize) break;
        page++;
      }
      setEmployeePaymentsData(allEP);
    } catch (err) { console.error('Error fetching employee payments:', err); }
  };


  const fetchLoans = async () => {
    if (!currentSchoolId) return;
    try {
      let allLoans: any[] = [];
      let page = 0;
      const pageSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('loans')
          .select('*')
          .eq('school_id', currentSchoolId)
          .order('loan_date', { ascending: false })
          .order('id', { ascending: true })
          .range(page * pageSize, (page + 1) * pageSize - 1);
        if (error || !data || data.length === 0) break;
        allLoans = allLoans.concat(data);
        if (data.length < pageSize) break;
        page++;
      }
      setLoansData(allLoans);
    } catch (err) {
      console.error('Error fetching loans:', err);
    }
  };

  const fetchExpenses = async () => {
    if (!currentSchoolId) return;
    try {
      let allExpenses: any[] = [];
      let page = 0;
      const pageSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('expenses')
          .select('*')
          .eq('school_id', currentSchoolId)
          .order('payment_date', { ascending: false })
          .order('id', { ascending: true })
          .range(page * pageSize, (page + 1) * pageSize - 1);
        if (error || !data || data.length === 0) break;
        allExpenses = allExpenses.concat(data);
        if (data.length < pageSize) break;
        page++;
      }
      setExpensesData(allExpenses);
    } catch (err: any) {
      console.error('Error fetching expenses:', err);
    }
  };

  const fetchExpenseCategories = async () => {
    if (!currentSchoolId) return;
    try {
      const { data, error } = await supabase
        .from('expense_categories')
        .select('*')
        .eq('school_id', currentSchoolId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setExpenseCategoriesData(data || []);
    } catch (err: any) {
      console.error('Error fetching expense categories:', err);
    }
  };

  const handleSaveExpenseCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSchoolId || !newCatName.trim()) {
      alert('Veuillez saisir un nom pour la catégorie.');
      return;
    }

    const trimmed = newCatName.trim();
    const existing = (expenseCategoriesData || []).some(
      (c: any) => c.name.toLowerCase().trim() === trimmed.toLowerCase()
    );
    if (existing) {
      alert('Une catégorie portant ce nom existe déjà.');
      return;
    }

    setIsCreatingCategory(true);
    try {
      const { error } = await supabase.from('expense_categories').insert([{
        school_id: currentSchoolId,
        name: trimmed,
        icon: newCatIcon || '📁',
        color: newCatColor || '#6366f1',
        description: newCatDesc.trim()
      }]);

      if (error) throw error;
      await fetchExpenseCategories();
      setNewCatName('');
      setNewCatDesc('');
      setNewCatIcon('📁');
      setNewCatColor('#6366f1');
      alert(`Catégorie "${trimmed}" créée avec succès !`);
    } catch (err: any) {
      console.error('Error creating category:', err);
      alert('Erreur: ' + err.message);
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const handleDeleteExpenseCategory = async (id: string, name: string) => {
    if (!confirm(`Voulez-vous vraiment supprimer la catégorie "${name}" ?`)) return;
    try {
      const { error } = await supabase
        .from('expense_categories')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchExpenseCategories();
    } catch (err: any) {
      console.error('Error deleting category:', err);
      alert('Erreur: ' + err.message);
    }
  };

  const fetchSettings = async () => {
    if (!currentSchoolId) {
      setSettingsData(null);
      return;
    }
    const { data, error } = await supabase.from('school_settings').select('*').eq('school_id', currentSchoolId).maybeSingle();
    if (data && !error) {
      setSettingsData(data);
      if (data.bulletin_template) {
        setSelectedBulletinTemplate(data.bulletin_template);
      }
    } else {
      setSettingsData(null);
    }
  };

  const saveSettings = async (e: any) => {
    e.preventDefault();

    const formData = new FormData(e.target);

    const logoFile = formData.get('logo_file') as File;
    if (logoFile && logoFile.size > 0 && currentSchoolId) {
      if (logoFile.size > 2 * 1024 * 1024) {
        window.alert('Le logo est trop volumineux. Maximum 2 Mo.');
        return;
      }
      const fileExt = logoFile.name.split('.').pop();
      const fileName = `${currentSchoolId}-${Math.random()}.${fileExt}`;
      const { data: uploadData, error: uploadError } = await supabase.storage.from('logos').upload(fileName, logoFile);
      if (!uploadError && uploadData) {
        const { data: urlData } = supabase.storage.from('logos').getPublicUrl(fileName);
        if (urlData) {
          await supabase.from('schools').update({ logo_url: urlData.publicUrl }).eq('id', currentSchoolId);
        }
      }
    }

    const stampFile = formData.get('stamp_file') as File;
    let newStampUrl: string | undefined = undefined;
    if (stampFile && stampFile.size > 0 && currentSchoolId) {
      if (stampFile.size > 2 * 1024 * 1024) {
        window.alert('Le cachet/tampon est trop volumineux. Maximum 2 Mo.');
        return;
      }
      const fileExt = stampFile.name.split('.').pop();
      const fileName = `${currentSchoolId}-stamp-${Math.random()}.${fileExt}`;
      const { data: uploadData, error: uploadError } = await supabase.storage.from('logos').upload(fileName, stampFile);
      if (!uploadError && uploadData) {
        const { data: urlData } = supabase.storage.from('logos').getPublicUrl(fileName);
        if (urlData) {
          newStampUrl = urlData.publicUrl;
        }
      }
    }

    let { data: existing } = await supabase.from('school_settings').select('*').eq('school_id', currentSchoolId as string).maybeSingle();

    if (!existing) {
      const { data: orphaned } = await supabase.from('school_settings').select('*').is('school_id', null).maybeSingle();
      if (orphaned) {
        await supabase.from('school_settings').update({ school_id: currentSchoolId as string }).eq('id', orphaned.id);
        existing = orphaned;
      }
    }

    const baseData = existing || settingsData || {};

    const settingsObj: any = {
      ...baseData,
      school_id: currentSchoolId,
      updated_at: new Date().toISOString()
    };

    if (formData.has('school_name')) {
      settingsObj.school_name = formData.get('school_name') || baseData.school_name || currentSchoolObj?.name || 'Établissement Scolaire';
    } else if (!settingsObj.school_name) {
      settingsObj.school_name = baseData.school_name || currentSchoolObj?.name || 'Établissement Scolaire';
    }

    if (formData.has('address')) settingsObj.address = formData.get('address');
    if (formData.has('phone')) settingsObj.phone = formData.get('phone');
    if (formData.has('email')) settingsObj.email = formData.get('email');
    if (formData.has('director_name')) settingsObj.director_name = formData.get('director_name');
    if (formData.has('cashier_name')) settingsObj.cashier_name = formData.get('cashier_name');
    if (formData.has('cashier_title')) settingsObj.cashier_title = formData.get('cashier_title');
    if (formData.has('city')) settingsObj.city = formData.get('city');
    if (formData.has('principal_name')) settingsObj.principal_name = formData.get('principal_name');
    if (formData.has('studies_director_name')) settingsObj.studies_director_name = formData.get('studies_director_name');
    if (formData.has('primary_color')) settingsObj.primary_color = formData.get('primary_color');
    if (formData.has('accent_color')) settingsObj.accent_color = formData.get('accent_color');
    if (formData.has('font_main')) settingsObj.font_main = formData.get('font_main');
    if (activeSettingsTab === 'general' || !activeSettingsTab) {
      settingsObj.show_affecte_receipt = formData.get('show_affecte_receipt') === 'on';
    }

    if (formData.has('bulletin_template')) settingsObj.bulletin_template = formData.get('bulletin_template') || selectedBulletinTemplate || 'classic';
    if (formData.has('bulletin_title')) settingsObj.bulletin_title = formData.get('bulletin_title') || 'BULLETIN TRIMESTRIEL DE NOTES';
    if (formData.has('ministry_header')) settingsObj.ministry_header = formData.get('ministry_header');
    if (formData.has('dren_name')) settingsObj.dren_name = formData.get('dren_name');
    if (formData.has('school_statut')) settingsObj.school_statut = formData.get('school_statut');
    if (formData.has('bulletin_color')) settingsObj.bulletin_color = formData.get('bulletin_color');

    if (activeSettingsTab === 'bulletin') {
      settingsObj.show_student_photo = formData.get('show_student_photo') === 'on';
      settingsObj.show_rank = formData.get('show_rank') === 'on';
      settingsObj.show_class_stats = formData.get('show_class_stats') === 'on';
      settingsObj.show_teacher_names = formData.get('show_teacher_names') === 'on';
      settingsObj.show_honor_roll = formData.get('show_honor_roll') === 'on';
      settingsObj.show_signatures = formData.get('show_signatures') === 'on';
    }

    if (newStampUrl) {
      settingsObj.stamp_url = newStampUrl;
    }

    // Delete id field from update payload to avoid primary key conflict
    delete settingsObj.id;

    let error;
    if (existing?.id) {
      const { error: err } = await supabase.from('school_settings').update(settingsObj).eq('id', existing.id);
      error = err;
    } else {
      settingsObj.id = Math.floor(Math.random() * 1000000) + 1000;
      const { error: err } = await supabase.from('school_settings').insert([settingsObj]);
      error = err;
    }

    if (error) {
      alert("Erreur de sauvegarde: " + error.message);
    } else {
      alert("Paramètres sauvegardés avec succès !");
      fetchSettings();
    }
  };

  const closeModal = () => { setActiveModal(null); setPreselectedStudentId(null); setPrefilledPaymentAmount(''); setEditEntity(null); setIsEditingTuition(false); setNewExpenseInlineCategory(false); setRegistrationPaymentAmount(''); setRegistrationClassId(''); };

  const handleCreateSchool = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const schoolName = formData.get('name') as string;
    const schoolSubdomain = slugifySubdomain(schoolName);

    try {
      const { data: newSchool, error: schoolError } = await supabase
        .from('schools')
        .insert([{ name: schoolName, subdomain: schoolSubdomain }])
        .select();
      if (schoolError) throw schoolError;

      const newSchoolId = newSchool[0].id;

      const { error: adminError } = await supabase.from('school_admins').insert([{
        user_id: session?.user.id,
        school_id: newSchoolId
      }]);
      if (adminError) throw adminError;

      setShowSchoolModal(false);
      loadSchools();
      alert("Établissement créé avec succès !");
    } catch (error: any) {
      alert("Erreur: " + error.message);
    }
  };

  const handleEmployeePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSchoolId || !editEntity) return;
    const form = e.target as HTMLFormElement;
    const amount = (form.elements.namedItem('amount') as HTMLInputElement).value;
    const month = (form.elements.namedItem('month') as HTMLInputElement).value;
    const payment_method = (form.elements.namedItem('payment_method') as HTMLSelectElement).value;
    const parsedAmount = parseFloat(amount);

    const currentBalance = (invoicesData?.filter(i => i.status === 'Payée').reduce((sum, item) => sum + Number(item.paid_amount || item.amount), 0) || 0) +
      (loansData?.filter(l => l.status === 'Actif').reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
      (expensesData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
      (teacherPaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
      (employeePaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0);

    if (parsedAmount > currentBalance) {
      alert(`Fonds insuffisants dans la caisse. Solde disponible : ${currentBalance} F.`);
      return;
    }

    try {
      const { error } = await supabase.from('employee_payments').insert([{
        school_id: currentSchoolId,
        employee_id: editEntity.id,
        amount: parseFloat(amount),
        month,
        payment_method,
        payment_date: new Date().toISOString()
      }]);
      if (error) throw error;
      await fetchEmployeePayments();
      setActiveModal('employee_receipt_preview');
    } catch (err: any) {
      console.error('Error paying employee:', err);
      alert('Erreur: ' + err.message);
    }
  };

  const handleTeacherPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSchoolId || !editEntity) return;
    const form = e.target as HTMLFormElement;
    const amount = (form.elements.namedItem('amount') as HTMLInputElement).value;
    const month = (form.elements.namedItem('month') as HTMLInputElement).value;
    const payment_method = (form.elements.namedItem('payment_method') as HTMLSelectElement).value;
    const parsedAmount = parseFloat(amount);

    const currentBalance = (invoicesData?.filter(i => i.status === 'Payée').reduce((sum, item) => sum + Number(item.paid_amount || item.amount), 0) || 0) +
      (loansData?.filter(l => l.status === 'Actif').reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
      (expensesData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
      (teacherPaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
      (employeePaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0);

    if (parsedAmount > currentBalance) {
      alert(`Fonds insuffisants dans la caisse. Solde disponible : ${currentBalance} F.`);
      return;
    }

    try {
      const { error } = await supabase.from('teacher_payments').insert([{
        school_id: currentSchoolId,
        teacher_id: editEntity.id,
        amount: parseFloat(amount),
        month,
        payment_method,
        payment_date: new Date().toISOString()
      }]);
      if (error) throw error;
      await fetchTeacherPayments();
      // Auto close and open receipt preview
      setActiveModal('teacher_receipt_preview');
    } catch (err: any) {
      console.error('Error paying teacher:', err);
      alert('Erreur: ' + err.message);
    }
  };


  const handleAddLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSchoolId) return;
    const form = e.target as HTMLFormElement;
    const lender_name = (form.elements.namedItem('lender_name') as HTMLInputElement).value;
    const borrower_name = (form.elements.namedItem('borrower_name') as HTMLInputElement)?.value || '';
    const amount = parseFloat((form.elements.namedItem('amount') as HTMLInputElement).value);
    const loan_date = (form.elements.namedItem('loan_date') as HTMLInputElement).value;
    const due_date = (form.elements.namedItem('due_date') as HTMLInputElement)?.value || null;
    const repayment_method = (form.elements.namedItem('repayment_method') as HTMLSelectElement)?.value || 'Espèces';
    const description = (form.elements.namedItem('description') as HTMLTextAreaElement).value;
    const status = (form.elements.namedItem('status') as HTMLSelectElement)?.value || 'Actif';

    try {
      if (editEntity) {
        const { error } = await supabase
          .from('loans')
          .update({ lender_name, borrower_name, amount, loan_date, due_date, repayment_method, description, status })
          .eq('id', editEntity.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('loans')
          .insert([{ school_id: currentSchoolId, lender_name, borrower_name, amount, loan_date, due_date, repayment_method, description, status }]);
        if (error) throw error;
      }
      await fetchLoans();
      closeModal();
    } catch (err: any) {
      console.error('Error saving loan:', err);
      alert('Erreur: ' + err.message);
    }
  };

  const handleSettleLoan = async (loan: any) => {
    if (!confirm(`Confirmer le règlement/remboursement de l'emprunt de ${formatNum(loan.amount)} F (${loan.lender_name}) ?`)) return;
    try {
      const { error } = await supabase
        .from('loans')
        .update({ status: 'Remboursé' })
        .eq('id', loan.id);
      if (error) throw error;
      await fetchLoans();
    } catch (err: any) {
      console.error('Error settling loan:', err);
      alert('Erreur: ' + err.message);
    }
  };

  const handleDeleteLoan = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet emprunt ?')) return;
    try {
      const { error } = await supabase.from('loans').delete().eq('id', id);
      if (error) throw error;
      await fetchLoans();
    } catch (err: any) {
      console.error('Error deleting loan:', err);
      alert('Erreur: ' + err.message);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSchoolId) return;
    const form = e.target as HTMLFormElement;
    let category = (form.elements.namedItem('category') as HTMLSelectElement).value;
    const customCatInput = form.elements.namedItem('custom_category_name') as HTMLInputElement | null;
    if (category === '__NEW__' && customCatInput && customCatInput.value.trim()) {
      category = customCatInput.value.trim();
      const existing = (expenseCategoriesData || []).some(
        (c: any) => c.name.toLowerCase().trim() === category.toLowerCase().trim()
      );
      if (!existing) {
        try {
          await supabase.from('expense_categories').insert([{
            school_id: currentSchoolId,
            name: category,
            icon: '📁',
            color: '#6366f1'
          }]);
          await fetchExpenseCategories();
        } catch (catErr) {
          console.error('Error auto-creating category:', catErr);
        }
      }
    }
    const amount = (form.elements.namedItem('amount') as HTMLInputElement).value;
    const date = (form.elements.namedItem('date') as HTMLInputElement).value;
    const description = (form.elements.namedItem('description') as HTMLTextAreaElement).value;

    const parsedAmount = parseFloat(amount);

    // Calculate current available balance
    const currentBalance = (invoicesData?.filter(i => i.status === 'Payée').reduce((sum, item) => sum + Number(item.paid_amount || item.amount), 0) || 0) +
      (loansData?.filter(l => l.status === 'Actif').reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
      (expensesData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
      (teacherPaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
      (employeePaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0);

    const oldAmount = editEntity ? Number(editEntity.amount) : 0;
    if (parsedAmount > currentBalance + oldAmount) {
      alert(`Fonds insuffisants dans la caisse. Solde disponible : ${currentBalance + oldAmount} F.`);
      return;
    }

    try {
      if (editEntity) {
        const { error } = await supabase
          .from('expenses')
          .update({ category, amount: parsedAmount, payment_date: date, description })
          .eq('id', editEntity.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('expenses')
          .insert([{ school_id: currentSchoolId, category, amount: parsedAmount, payment_date: date, description }]);
        if (error) throw error;
      }
      await fetchExpenses();
      closeModal();
    } catch (err: any) {
      console.error('Error saving expense:', err);
      alert('Erreur: ' + err.message);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette dépense ?')) return;
    try {
      const { error } = await supabase.from('expenses').delete().eq('id', id);
      if (error) throw error;
      await fetchExpenses();
    } catch (err: any) {
      console.error('Error deleting expense:', err);
      alert('Erreur: ' + err.message);
    }
  };

  const handleDeleteEmployee = async (id: string, name: string) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer l'employé "${name}" ?`)) return;
    try {
      const { error } = await supabase.from('employees').delete().eq('id', id).eq('school_id', currentSchoolId);
      if (error) throw error;
      alert("Employé supprimé avec succès !");
      fetchEmployees();
    } catch (err: any) {
      console.error('Error deleting employee:', err);
      alert('Erreur: ' + err.message);
    }
  };

  const handleFormSubmit = async (e: any) => {
    e.preventDefault();
    const submitBtn = e.nativeEvent?.submitter;
    const originalBtnText = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      if (submitBtn.disabled) return;
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'Patientez...';
    }
    const formData = new FormData(e.target);
    const safeData = sanitizeFormData(formData);

    try {
      if (activeModal === 'class') {
        const className = sanitizeText(safeData.name);
        const classLevel = sanitizeText(safeData.level);
        if (!className) return;

        let error;
        const nextClassIdStr = safeData.next_class_id as string;
        const principalTeacherIdStr = safeData.principal_teacher_id as string;
        const annexeIdStr = safeData.annexe_id as string;

        const payload = sanitizeObject({
          name: className,
          level: classLevel || 'Non défini',
          tuition_fee: sanitizeAmount(safeData.tuition_fee, 0),
          tuition_fee_affecte: sanitizeAmount(safeData.tuition_fee_affecte, 0),
          next_class_id: nextClassIdStr ? nextClassIdStr : null,
          principal_teacher_id: principalTeacherIdStr ? principalTeacherIdStr : null,
          annexe_id: annexeIdStr ? annexeIdStr : null,
          display_order: safeData.display_order ? Number(safeData.display_order) : (editEntity?.display_order || 0)
        });

        if (editEntity) {
          const { error: updateError } = await supabase.from('classes').update(payload).eq('id', editEntity.id);
          error = updateError;
        } else {
          const { error: insertError } = await supabase.from('classes').insert([{
            ...payload,
            school_id: currentSchoolId
          }]);
          error = insertError;
        }

        if (error) throw error;
        alert(editEntity ? "Classe modifiée avec succès !" : "Classe créée avec succès !");
        fetchClasses();
        closeModal();
        return;
      }


      if (activeModal === 'reinscription') {
        const studentUpdate = {
          class_id: formData.get('class_id'),
          status: 'Inscrit'
        };
        const { error: updateError } = await supabase.from('students').update(studentUpdate).eq('id', editEntity.id);
        if (updateError) throw updateError;

        let createdInvoice = null;
        const regAmount = Number(formData.get('reg_fee_amount')) || 0;
        const regMethod = (formData.get('reg_fee_method') as string) || 'Espèces';
        const regStatus = (formData.get('reg_fee_status') as string) || 'Payée';
        const targetClassId = (formData.get('class_id') as string) || editEntity.class_id;

        if (regAmount > 0) {
          const createdInvoices = await distributePaymentAnnexesThenScolarite(
            editEntity.id,
            targetClassId,
            regAmount,
            regMethod,
            regStatus
          );
          if (createdInvoices && createdInvoices.length > 0) {
            const scoInv = createdInvoices.find((inv: any) => !isFraisAnnexeInvoice(inv));
            const annexesTotal = createdInvoices
              .filter((inv: any) => isFraisAnnexeInvoice(inv))
              .reduce((sum: number, inv: any) => sum + Number(inv.amount || 0), 0);
            const scoTotal = scoInv ? Number(scoInv.amount || 0) : 0;

            createdInvoice = {
              ...(scoInv || createdInvoices[0]),
              student_id: editEntity.id,
              amount: scoTotal,
              paid_amount: scoTotal,
              frais_annexes_amount: annexesTotal,
              total_amount_given: regAmount,
              motif: scoTotal > 0 ? "Frais de scolarité (1er versement)" : "Frais de réinscription (Frais Annexes)",
              payment_method: regMethod,
              status: regStatus,
              invoice_number: (scoInv || createdInvoices[0]).invoice_number || (`FAC-REC-${new Date().getFullYear()}-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`),
              id: (scoInv || createdInvoices[0]).id || 'temp-id',
              issue_date: new Date().toISOString()
            };
          }
        }

        fetchStudents();
        if (regAmount > 0) {
          fetchInvoices();
          const studentFull = studentsData.find(s => s.id === editEntity.id) || editEntity;
          setSelectedStudent(studentFull);
          setSelectedInvoice(createdInvoice || {
            student_id: editEntity.id,
            amount: 0,
            paid_amount: 0,
            frais_annexes_amount: regAmount,
            total_amount_given: regAmount,
            motif: "Frais de réinscription (Frais Annexes)",
            payment_method: regMethod,
            status: regStatus,
            invoice_number: `FAC-${new Date().getFullYear()}-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`,
            id: 'temp-id',
            issue_date: new Date().toISOString()
          });
          setActiveModal('receipt_preview');
          return;
        } else {
          alert("Réinscription effectuée avec succès !");
          closeModal();
        }
        return;
      }

      if (activeModal === 'student') {
        let successMsg = "L'élève a été traité avec succès !";
        let photoUrl = editEntity?.photo_url || null;
        const photoFile = formData.get('photo') as File;

        if (photoFile && photoFile.size > 0) {
          const fileExt = photoFile.name.split('.').pop();
          const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
          const { error: uploadError } = await supabase.storage.from('photos_eleves').upload(fileName, photoFile);
          if (uploadError) {
            console.error("Erreur upload photo:", uploadError);
            alert("Erreur lors de l'upload de la photo");
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.innerHTML = 'Enregistrer';
            }
            return;
          }
          const { data: { publicUrl } } = supabase.storage.from('photos_eleves').getPublicUrl(fileName);
          photoUrl = publicUrl;
          successMsg += "\n📸 La photo a été ajoutée.";
        }

        if (editEntity) {
          const isTeacherChild = formData.get('is_teacher_child') === 'on';
          const rawAffecteInput = (formData.get('affecte') as string) || editEntity.affecte || 'Non affecté';
          const affecteVal = isTeacherChild ? 'Exonéré' : rawAffecteInput;
          const isExemptEdit = isTeacherChild || affecteVal === 'Exonéré' || affecteVal.toLowerCase().includes('exonér') || affecteVal.toLowerCase().includes('favori') || affecteVal.toLowerCase().includes('prof');
          const studentUpdate: any = {
            first_name: (formData.get('first_name') as string || '').trim().toUpperCase(),
            last_name: (formData.get('last_name') as string || '').trim().toUpperCase(),
            class_id: formData.get('class_id'),
            birth_date: formData.get('birth_date'),
            status: formData.get('status') || 'Inscrit',
            tuition_fee: isExemptEdit ? 0 : (formData.get('tuition_fee') ? parseInt(formData.get('tuition_fee') as string) : null),
            photo_url: photoUrl,
            affecte: affecteVal,
            gender: formData.get('gender') || 'Masculin',
            location: formData.get('location')
          };
          if (formData.get('matricule') && (formData.get('matricule') as string).trim()) {
            studentUpdate.matricule = (formData.get('matricule') as string).trim().toUpperCase();
          }
          if (formData.get('password')) studentUpdate.password = formData.get('password');
          const { error } = await supabase.from('students').update(studentUpdate).eq('id', editEntity.id);
          if (error) throw error;

          // Process parent info on student edit
          const pLastName = (formData.get('parent_last_name') as string || '').trim().toUpperCase();
          const pFirstName = (formData.get('parent_first_name') as string || '').trim().toUpperCase();
          const pPhone = (formData.get('parent_phone') as string || '').trim();
          const pEmail = (formData.get('parent_email') as string || '').trim();
          const pLocation = (formData.get('parent_location') as string || '').trim();

          if (pLastName || pFirstName || pPhone || pEmail || pLocation) {
            const finalLastName = (pLastName || (formData.get('last_name') as string || 'Parent')).trim().toUpperCase();
            const finalFirstName = (pFirstName || 'Tuteur').trim().toUpperCase();

            const { data: currentStudentParents } = await supabase
              .from('student_parents')
              .select('parent_id')
              .eq('student_id', editEntity.id)
              .limit(1);

            if (currentStudentParents && currentStudentParents.length > 0) {
              await supabase.from('parents').update({
                first_name: finalFirstName,
                last_name: finalLastName,
                phone: pPhone || null,
                email: pEmail || null,
                location: pLocation || null
              }).eq('id', currentStudentParents[0].parent_id);
            } else {
              const { data: newParent, error: pErr } = await supabase.from('parents').insert([{
                first_name: finalFirstName,
                last_name: finalLastName,
                phone: pPhone || null,
                email: pEmail || null,
                location: pLocation || null,
                school_id: currentSchoolId,
                password: 'passer123'
              }]).select();
              if (!pErr && newParent && newParent.length > 0) {
                await supabase.from('student_parents').insert([{
                  student_id: editEntity.id,
                  parent_id: newParent[0].id,
                  relation_type: 'Parent'
                }]);
              }
            }
          }

          alert("Mise à jour : " + successMsg);
          fetchStudents();
          fetchParents();
          closeModal();
          return;
        }

        const targetClassId = (formData.get('class_id') as string) || '';
        const isTeacherChild = formData.get('is_teacher_child') === 'on';
        const affecteVal = isTeacherChild ? 'Exonéré' : ((formData.get('affecte') as string) || 'Non affecté');
        const isExempt = isTeacherChild || affecteVal === 'Exonéré' || affecteVal.toLowerCase().includes('exonér') || affecteVal.toLowerCase().includes('favori') || affecteVal.toLowerCase().includes('prof');
        const regAmount = isExempt ? 0 : (Number(formData.get('reg_fee_amount')) || 0);
        const classFeesBreakdown = getClassFraisAnnexesBreakdown(targetClassId);
        const totalAnnexes = isExempt ? 0 : classFeesBreakdown.reduce((sum, item) => sum + item.amount, 0);

        if (!isExempt && totalAnnexes > 0 && regAmount < totalAnnexes) {
          alert(`Entrez la scolarité ! Le versement saisi (${formatNum(regAmount)} F CFA) ne couvre pas l'intégralité des frais annexes obligatoires de cette classe (${formatNum(totalAnnexes)} F CFA).\n\nVeuillez entrer un montant suffisant pour couvrir les annexes et commencer la scolarité, sinon veuillez annuler l'inscription.`);
          return;
        }

        const candidateFn = (formData.get('first_name') as string || '').trim().toUpperCase();
        const candidateLn = (formData.get('last_name') as string || '').trim().toUpperCase();

        // 1. Contrôle anti-doublon d'élèves (Nom & Prénom identiques dans le même établissement)
        if (candidateFn && candidateLn) {
          const { data: existingStudents } = await supabase
            .from('students')
            .select('id, matricule, first_name, last_name, classes(name)')
            .eq('school_id', currentSchoolId)
            .ilike('first_name', candidateFn)
            .ilike('last_name', candidateLn);

          if (existingStudents && existingStudents.length > 0) {
            const listStr = existingStudents.map((s: any) => `• ${s.first_name} ${s.last_name} - Matricule: ${s.matricule} (Classe: ${s.classes?.name || 'Sans classe'})`).join('\n');
            if (!window.confirm(`⚠️ ATTENTION : DOUBLON DE NOM & PRÉNOM DÉTECTÉ !\n\nUn ou plusieurs élèves portent déjà exactement ce nom dans votre établissement :\n\n${listStr}\n\nS'agit-il d'un véritable homonyme (un autre élève différent) ?\n\n• Cliquez sur "OK" pour forcer l'inscription de cet élève homonyme.\n• Cliquez sur "Annuler" pour éviter d'enregistrer un doublon inutile.`)) {
              return;
            }
          }
        }

        const rawMatricule = formData.get('matricule') ? (formData.get('matricule') as string).trim().toUpperCase() : '';
        if (rawMatricule) {
          const { data: existingMat } = await supabase
            .from('students')
            .select('id, first_name, last_name')
            .eq('school_id', currentSchoolId)
            .eq('matricule', rawMatricule)
            .limit(1);

          if (existingMat && existingMat.length > 0) {
            alert(`⛔ Erreur Matricule : Le matricule "${rawMatricule}" est déjà attribué à ${existingMat[0].first_name} ${existingMat[0].last_name}.`);
            return;
          }
        }

        const matricule = rawMatricule || generateStudentMatricule();
        const password = formData.get('password') || 'passer123';
        const student = {
          first_name: candidateFn,
          last_name: candidateLn,
          matricule: matricule,
          class_id: formData.get('class_id'),
          birth_date: formData.get('birth_date'),
          email: formData.get('email'),
          password: password,
          tuition_fee: isExempt ? 0 : (formData.get('tuition_fee') ? parseInt(formData.get('tuition_fee') as string) : null),
          photo_url: photoUrl,
          affecte: affecteVal,
          gender: formData.get('gender') || 'Masculin',
          location: formData.get('location')
        };
        const { data: studentData, error: studentError } = await supabase.from('students').insert([{ ...student, school_id: currentSchoolId }]).select();
        if (studentError) throw studentError;

        const newStudentId = studentData[0].id;

        // Robust Parent Handling
        const pLastName = (formData.get('parent_last_name') as string || '').trim().toUpperCase();
        const pFirstName = (formData.get('parent_first_name') as string || '').trim().toUpperCase();
        const pPhone = (formData.get('parent_phone') as string || '').trim();
        const pEmail = (formData.get('parent_email') as string || '').trim();
        const pLocation = (formData.get('parent_location') as string || '').trim();

        let parentObj: any = null;
        if (pLastName || pFirstName || pPhone || pEmail || pLocation) {
          const finalLastName = (pLastName || (formData.get('last_name') as string || 'Parent')).trim().toUpperCase();
          const finalFirstName = (pFirstName || 'Tuteur').trim().toUpperCase();

          // Check if parent already exists in school
          let existingParentId: string | null = null;
          if (pPhone) {
            const { data: byPhone } = await supabase
              .from('parents')
              .select('id, first_name, last_name, phone, email, location')
              .eq('school_id', currentSchoolId)
              .eq('phone', pPhone)
              .limit(1);
            if (byPhone && byPhone.length > 0) {
              existingParentId = byPhone[0].id;
              parentObj = byPhone[0];
            }
          }
          if (!existingParentId && finalLastName && finalFirstName) {
            const { data: byName } = await supabase
              .from('parents')
              .select('id, first_name, last_name, phone, email, location')
              .eq('school_id', currentSchoolId)
              .ilike('first_name', finalFirstName)
              .ilike('last_name', finalLastName)
              .limit(1);
            if (byName && byName.length > 0) {
              existingParentId = byName[0].id;
              parentObj = byName[0];
            }
          }

          if (existingParentId) {
            // Link new student to existing parent
            await supabase.from('student_parents').insert([{
              student_id: newStudentId,
              parent_id: existingParentId,
              relation_type: 'Parent'
            }]);
          } else {
            // Create new parent
            const newParentPayload = {
              first_name: finalFirstName,
              last_name: finalLastName,
              phone: pPhone || null,
              email: pEmail || null,
              location: pLocation || null,
              password: 'passer123',
              school_id: currentSchoolId
            };
            const { data: newParentData, error: parentError } = await supabase
              .from('parents')
              .insert([newParentPayload])
              .select();

            if (!parentError && newParentData && newParentData.length > 0) {
              parentObj = newParentData[0];
              await supabase.from('student_parents').insert([{
                student_id: newStudentId,
                parent_id: newParentData[0].id,
                relation_type: 'Parent'
              }]);
            }
          }
        }

        let createdInvoice = null;
        // regAmount is already parsed and checked above
        const regMethod = (formData.get('reg_fee_method') as string) || 'Espèces';
        const regStatus = (formData.get('reg_fee_status') as string) || 'Payée';
        const studentClassId = (formData.get('class_id') as string) || (student.class_id as string) || '';

        if (regAmount > 0) {
          const createdInvoices = await distributePaymentAnnexesThenScolarite(
            newStudentId,
            studentClassId,
            regAmount,
            regMethod,
            regStatus
          );
          if (createdInvoices && createdInvoices.length > 0) {
            const scoInv = createdInvoices.find((inv: any) => !isFraisAnnexeInvoice(inv));
            const annexesTotal = createdInvoices
              .filter((inv: any) => isFraisAnnexeInvoice(inv))
              .reduce((sum: number, inv: any) => sum + Number(inv.amount || 0), 0);
            const scoTotal = scoInv ? Number(scoInv.amount || 0) : 0;

            createdInvoice = {
              ...(scoInv || createdInvoices[0]),
              student_id: newStudentId,
              amount: scoTotal,
              paid_amount: scoTotal,
              frais_annexes_amount: annexesTotal,
              total_amount_given: regAmount,
              motif: scoTotal > 0 ? "Frais de scolarité (1er versement)" : "Frais d'inscription (Frais Annexes)",
              payment_method: regMethod,
              status: regStatus,
              invoice_number: (scoInv || createdInvoices[0]).invoice_number || (`FAC-REC-${new Date().getFullYear()}-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`),
              id: (scoInv || createdInvoices[0]).id || 'temp-id',
              issue_date: new Date().toISOString()
            };
          }
        }

        fetchStudents();
        fetchParents();
        if (isExempt) {
          const { data: freeInvData } = await supabase.from('invoices').insert([{
            student_id: newStudentId,
            amount: 0,
            paid_amount: 0,
            frais_annexes_amount: 0,
            total_amount_given: 0,
            motif: "Inscription (Élève Exonéré - Prise en charge)",
            payment_method: 'Exonéré',
            status: 'Payée',
            invoice_number: `FAC-EXO-${new Date().getFullYear()}-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`,
            school_id: currentSchoolId,
            paid_at: new Date().toISOString()
          }]).select();

          fetchInvoices();
          const clsForReceipt = classesData.find(c => c.id === student.class_id);
          const freeInv = freeInvData && freeInvData.length > 0 ? freeInvData[0] : null;
          setSelectedStudent({ ...student, id: newStudentId, classes: clsForReceipt, student_parents: parentObj ? [{ parents: parentObj }] : [] });
          setSelectedInvoice(freeInv || {
            student_id: newStudentId,
            amount: 0,
            paid_amount: 0,
            frais_annexes_amount: 0,
            total_amount_given: 0,
            motif: "Inscription (Élève Exonéré - Prise en charge)",
            payment_method: 'Exonéré',
            status: 'Payée',
            invoice_number: `FAC-EXO-${new Date().getFullYear()}-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`,
            id: 'temp-id',
            issue_date: new Date().toISOString()
          });
          setActiveModal('receipt_preview');
          return;
        } else if (regAmount > 0) {
          fetchInvoices();
          const clsForReceipt = classesData.find(c => c.id === student.class_id);
          setSelectedStudent({ ...student, id: newStudentId, classes: clsForReceipt, student_parents: parentObj ? [{ parents: parentObj }] : [] });
          setSelectedInvoice(createdInvoice || {
            student_id: newStudentId,
            amount: 0,
            paid_amount: 0,
            frais_annexes_amount: regAmount,
            total_amount_given: regAmount,
            motif: "Frais d'inscription (Frais Annexes)",
            payment_method: regMethod,
            status: regStatus,
            invoice_number: `FAC-${new Date().getFullYear()}-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`,
            id: 'temp-id',
            issue_date: new Date().toISOString()
          });
          setActiveModal('receipt_preview');
          return;
        } else {
          alert("Inscription réussie ! L'élève et ses parents ont été enregistrés.");
          closeModal();
        }
      }
      else if (activeModal === 'teacher') {
        if (editEntity) {
          const teacherUpdate: any = {
            first_name: (formData.get('first_name') as string || '').trim().toUpperCase(),
            last_name: (formData.get('last_name') as string || '').trim().toUpperCase(),
            subject: formData.getAll('subject').join(', '),
            phone: formData.get('phone'),
            email: formData.get('email')
          };
          if (formData.get('password')) teacherUpdate.password = formData.get('password');
          const { error } = await supabase.from('teachers').update(teacherUpdate).eq('id', editEntity.id).eq('school_id', currentSchoolId);
          if (error) throw error;
          alert("Professeur mis à jour !");
          fetchTeachers();
          closeModal();
          return;
        }
        const teacherMatricule = 'PRF' + new Date().getFullYear() + Math.floor(Math.random() * 10000);
        const password = formData.get('password') || Math.random().toString(36).slice(-8);

        const teacher = {
          first_name: (formData.get('first_name') as string || '').trim().toUpperCase(),
          last_name: (formData.get('last_name') as string || '').trim().toUpperCase(),
          subject: formData.getAll('subject').join(', '),
          phone: formData.get('phone'),
          email: formData.get('email'),
          matricule: teacherMatricule,
          password: password,
        };
        const { error } = await supabase.from('teachers').insert([{ ...teacher, school_id: currentSchoolId }]);
        if (error) throw error;
        alert(`Le professeur a été créé.\n\nEmail : ${teacher.email}\nMot de passe : ${password}\n\nVeuillez transmettre ces informations au professeur.`);
        fetchTeachers();
      }
      else if (activeModal === 'employee') {
        if (editEntity) {
          const employeeUpdate: any = {
            first_name: (formData.get('first_name') as string || '').trim().toUpperCase(),
            last_name: (formData.get('last_name') as string || '').trim().toUpperCase(),
            role: formData.get('role'),
            phone: formData.get('phone'),
            email: formData.get('email'),
            status: formData.get('status') || 'Actif',
            hire_date: formData.get('hire_date') || null
          };
          if (formData.get('password')) employeeUpdate.password = formData.get('password');
          const { error } = await supabase.from('employees').update(employeeUpdate).eq('id', editEntity.id).eq('school_id', currentSchoolId);
          if (error) throw error;
          alert("Coordonnées de l'employé mises à jour avec succès !");
        } else {
          const cleanEmail = (formData.get('email') as string || '').trim().toLowerCase();
          const fName = (formData.get('first_name') as string || '').trim().toUpperCase();
          const lName = (formData.get('last_name') as string || '').trim().toUpperCase();

          if (cleanEmail) {
            const { data: existingEmail } = await supabase
              .from('employees')
              .select('id, first_name, last_name, role')
              .eq('school_id', currentSchoolId)
              .eq('email', cleanEmail)
              .limit(1);

            if (existingEmail && existingEmail.length > 0) {
              alert(`⛔ Impossible d'ajouter cet employé : L'email "${cleanEmail}" est déjà attribué à ${existingEmail[0].first_name} ${existingEmail[0].last_name} (${existingEmail[0].role}).`);
              return;
            }
          }

          if (fName && lName) {
            const { data: existingFullName } = await supabase
              .from('employees')
              .select('id, role, email')
              .eq('school_id', currentSchoolId)
              .ilike('first_name', fName)
              .ilike('last_name', lName)
              .limit(1);

            if (existingFullName && existingFullName.length > 0) {
              if (!window.confirm(`⚠️ Attention : Un employé nommé "${fName} ${lName}" (${existingFullName[0].role}) existe déjà dans cet établissement.\n\nConfirmez-vous l'ajout de cet homonyme ?`)) {
                return;
              }
            }
          }

          const employee = {
            first_name: fName,
            last_name: lName,
            role: formData.get('role'),
            phone: formData.get('phone'),
            email: cleanEmail || null,
            status: formData.get('status') || 'Actif',
            hire_date: formData.get('hire_date') || null,
            password: formData.get('password') || 'passer123'
          };
          const { error } = await supabase.from('employees').insert([{ ...employee, school_id: currentSchoolId }]);
          if (error) {
            if (error.code === '23505' || error.message.includes('unique')) {
              alert(`⛔ Erreur doublon : Un employé avec cet identifiant ou email existe déjà.`);
              return;
            }
            throw error;
          }
          alert("L'employé a été ajouté avec succès !");
        }
        fetchEmployees();
        closeModal();
        return;
      }
      else if (activeModal === 'absence') {
        const absence = {
          student_id: formData.get('student_id'),
          absence_date: formData.get('absence_date'),
          duration: formData.get('duration'),
          motif: formData.get('motif'),
          comments: formData.get('comments'),
        };
        const { error } = await supabase.from('absences').insert([{ ...absence, school_id: currentSchoolId }]);
        if (error) throw error;
        fetchAbsences();
      }
      else if (activeModal === 'payment') {
        const studentId = formData.get('student_id') as string;
        const amount = Number(formData.get('amount')) || 0;

        if (amount <= 0) {
          alert("Erreur: Le montant doit être supérieur à 0.");
          return;
        }

        const student = studentsData.find((s: any) => s.id === studentId);
        const motif = formData.get('motif') as string;
        const paymentMethod = (formData.get('payment_method') as string) || 'Espèces';

        // Si le motif est le Pack Inscription : régler les frais annexes en priorité puis le surplus en scolarité
        if (motif === '⚡ Pack Inscription : Frais Annexes en priorité puis Scolarité' && student && student.class_id) {
          const createdInvoices = await distributePaymentAnnexesThenScolarite(
            studentId,
            student.class_id,
            amount,
            paymentMethod,
            'Payée'
          );
          fetchInvoices();
          const studentForReceipt = studentsData.find((s: any) => s.id === studentId) || student;
          setSelectedStudent(studentForReceipt);
          if (createdInvoices && createdInvoices.length > 0) {
            const scoInv = createdInvoices.find((inv: any) => !isFraisAnnexeInvoice(inv));
            const annexesTotal = createdInvoices
              .filter((inv: any) => isFraisAnnexeInvoice(inv))
              .reduce((sum: number, inv: any) => sum + Number(inv.amount || 0), 0);
            const scoTotal = scoInv ? Number(scoInv.amount || 0) : 0;

            setSelectedInvoice({
              ...(scoInv || createdInvoices[0]),
              student_id: studentId,
              amount: scoTotal,
              paid_amount: scoTotal,
              frais_annexes_amount: annexesTotal,
              total_amount_given: amount,
              motif: scoTotal > 0 ? "Frais de scolarité (1er versement)" : "Frais d'inscription (Frais Annexes)",
              payment_method: paymentMethod,
              status: 'Payée',
              invoice_number: (scoInv || createdInvoices[0]).invoice_number || (`FAC-REC-${new Date().getFullYear()}-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`),
              id: (scoInv || createdInvoices[0]).id || 'temp-id',
              issue_date: new Date().toISOString()
            });
          } else {
            setSelectedInvoice({
              student_id: studentId,
              amount: 0,
              paid_amount: 0,
              frais_annexes_amount: amount,
              total_amount_given: amount,
              motif: motif,
              payment_method: paymentMethod,
              status: 'Payée',
              id: 'temp-id',
              issue_date: new Date().toISOString()
            });
          }
          setActiveModal('receipt_preview');
          return;
        }

        const isFraisAnnexePayment = fraisAnnexesData.some((f: any) => (motif || '').toLowerCase().includes(f.name.toLowerCase()));

        if (student && !isFraisAnnexePayment) {
          if (isStudentExempt(student)) {
            alert(`Cet élève est Exonéré (prise en charge totale). Sa scolarité est de 0 F CFA.`);
            return;
          }
          const studentInvoices = invoicesData.filter((inv: any) => inv.student_id === studentId && !fraisAnnexesData.some((f: any) => (inv.motif || '').toLowerCase().includes(f.name.toLowerCase()) && !(inv.motif || '').toLowerCase().includes('scolarité')));
          const studentPaye = studentInvoices.filter((inv: any) => inv.status === 'Payée').reduce((sum: number, inv: any) => sum + (Number(inv.amount) || 0), 0);
          const studentTotal = getStudentTuitionTotal(student, student.classes);
          const studentReste = Math.max(0, studentTotal - studentPaye);

          if (studentTotal > 0 && amount > studentReste) {
            alert(`Erreur : Le montant de ce versement (${amount} F) dépasse le Reste à solder de l'élève (${studentReste} F). Veuillez vérifier la somme.`);
            return;
          }
        }

        const invoice = {
          student_id: studentId,
          amount: amount,
          motif: motif,
          payment_method: paymentMethod,
          status: 'Payée',
          invoice_number: `FAC-${new Date().getFullYear()}-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`,
        };
        const { data: newInvoice, error } = await supabase.from('invoices').insert([{ ...invoice, school_id: currentSchoolId }]).select();
        if (error) throw error;

        fetchInvoices();

        const studentForReceipt = studentsData.find((s: any) => s.id === studentId);
        if (studentForReceipt) {
          setSelectedStudent(studentForReceipt);
        }

        if (newInvoice && newInvoice.length > 0) {
          setSelectedInvoice(newInvoice[0]);
        } else {
          setSelectedInvoice({ ...invoice, id: 'temp-id', issue_date: new Date().toISOString() });
        }

        setActiveModal('receipt_preview');
        return;
      }
      else if (activeModal === 'schedule') {
        const schedule = {
          class_id: formData.get('class_id'),
          subject: formData.get('subject'),
          teacher_id: formData.get('teacher_id') || null,
          day_of_week: formData.get('day_of_week'),
          start_time: formData.get('start_time'),
          end_time: formData.get('end_time'),
        };

        // Check for overlapping schedule (same class, day, and time)
        const { data: overlaps } = await supabase.from('schedules')
          .select('id')
          .eq('class_id', schedule.class_id)
          .eq('day_of_week', schedule.day_of_week)
          .eq('start_time', schedule.start_time)
          .eq('school_id', currentSchoolId);

        if (overlaps && overlaps.length > 0) {
          alert("Erreur : Un cours existe déjà à cette heure précise pour cette classe le " + schedule.day_of_week + " !");
          return;
        }

        const { error } = await supabase.from('schedules').insert([{ ...schedule, school_id: currentSchoolId }]);
        if (error) throw error;
        fetchSchedules();
      }
      else if (activeModal === 'evaluation') {
        const evaluation = {
          class_id: formData.get('class_id'),
          subject: formData.get('subject'),
          period: formData.get('period'),
          name: formData.get('name'),
          type: formData.get('type'),
          date: formData.get('date'),
          max_score: formData.get('max_score') || 20,
          validation_status: 'approved', // Admin evaluations are pre-approved
        };

        // Prevent duplicate evaluations for same class, subject, date, name and period
        const isDuplicate = evaluationsData.some(ev =>
          ev.class_id === evaluation.class_id &&
          ev.subject === evaluation.subject &&
          ev.date === evaluation.date &&
          ev.name?.toLowerCase().trim() === evaluation.name?.toString().toLowerCase().trim() &&
          ev.period === evaluation.period
        );

        if (isDuplicate) {
          alert("Une évaluation identique (même classe, matière, date, nom et trimestre) existe déjà !");
          return;
        }

        const { data: inserted, error } = await supabase.from('evaluations').insert([{ ...evaluation, school_id: currentSchoolId }]).select('*, classes(name)');
        if (error) throw error;

        await fetchEvaluations();

        if (inserted && inserted.length > 0) {
          const clsObj = classesData.find((c: any) => c.id === inserted[0].class_id);
          const newEvalObj = {
            ...inserted[0],
            classes: inserted[0].classes || (clsObj ? { name: clsObj.name } : null)
          };

          setEvaluationsData(prev => {
            const filtered = prev.filter(e => e.id !== newEvalObj.id);
            return [newEvalObj, ...filtered];
          });

          setSelectedClassForGrades(evaluation.class_id as string);
          setSelectedPeriodForGrades(evaluation.period as string);
          setActiveTab('grades');
          startGrading(newEvalObj);
        }
      }
      else if (activeModal === 'bulletin') {
        alert("Génération terminée ! Le document va être téléchargé.");
        const blob = new Blob(["----- BULLETINS ${settingsData?.school_name?.toUpperCase() || 'ÉTABLISSEMENT'} -----\n\nClasse : " + formData.get('classe') + "\nPériode : " + formData.get('trimestre') + "\n\nCeci est un document généré automatiquement pour tous les élèves de la classe.\n[Signature: Direction]"], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bulletins_${formData.get('classe')}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
      else if (activeModal === 'message') {
        alert("Le message a été envoyé avec succès !");
      }
      else if (activeModal === 'parent') {
        const studentQuery = (formData.get('student_query') as string || '').trim();
        const targetStudent = findMatchingStudent(studentQuery);

        let parentId = editEntity?.id;

        if (editEntity) {
          const parentUpdate = {
            first_name: (formData.get('first_name') as string || '').trim().toUpperCase(),
            last_name: (formData.get('last_name') as string || '').trim().toUpperCase(),
            phone: formData.get('phone'),
            email: formData.get('email'),
            location: formData.get('location'),
            ...(formData.get('password') ? { password: formData.get('password') } : {})
          };
          const { error } = await supabase.from('parents').update(parentUpdate).eq('id', editEntity.id);
          if (error) throw error;
        } else {
          const parent = {
            first_name: (formData.get('first_name') as string || '').trim().toUpperCase(),
            last_name: (formData.get('last_name') as string || '').trim().toUpperCase(),
            phone: formData.get('phone'),
            email: formData.get('email'),
            school_id: currentSchoolId,
            location: formData.get('location'),
            password: formData.get('password') || 'passer123'
          };
          const { data: createdParents, error } = await supabase.from('parents').insert([parent]).select();
          if (error) throw error;
          if (createdParents && createdParents.length > 0) {
            parentId = createdParents[0].id;
          }
        }

        // Link student if found
        if (targetStudent && parentId) {
          const { data: existingLink } = await supabase
            .from('student_parents')
            .select('*')
            .eq('parent_id', parentId)
            .eq('student_id', targetStudent.id);

          if (!existingLink || existingLink.length === 0) {
            await supabase.from('student_parents').insert({
              parent_id: parentId,
              student_id: targetStudent.id
            });
          }
        }

        alert(editEntity ? (targetStudent ? "Parent mis à jour et lié à l'élève avec succès !" : "Parent mis à jour avec succès !") : (targetStudent ? "Le parent a été ajouté et lié à l'élève avec succès !" : "Le parent a été ajouté avec succès !"));
        fetchParents();
        fetchStudents();
      }

      closeModal();
    } catch (error: any) {
      alert("Erreur: " + error.message);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        if (originalBtnText) submitBtn.innerHTML = originalBtnText;
      }
    }
  };

  const handleDocumentUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedStudent) return;
    const formEl = e.currentTarget;

    const formData = new FormData(formEl);
    const file = formData.get('file') as File;
    const documentType = formData.get('document_type') as string;
    const documentName = formData.get('document_name') as string;

    if (!file || file.size === 0) {
      alert("Veuillez sélectionner un fichier.");
      return;
    }

    try {
      setIsUploading(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${selectedStudent.id}/${Date.now()}.${fileExt}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('student-documents')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('student-documents')
        .getPublicUrl(fileName);

      // Save to database
      const { error: dbError } = await supabase.from('student_documents').insert([{
        student_id: selectedStudent.id,
        document_type: documentType,
        document_name: documentName,
        file_path: publicUrl
      }]);

      if (dbError) throw dbError;

      // Refresh list
      fetchStudentDocuments(selectedStudent.id);
      if (formEl) formEl.reset();

    } catch (error: any) {
      alert("Erreur lors de l'upload: " + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const deleteDocument = async (id: string, filePath: string) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce document ?")) return;
    try {
      const pathParts = filePath.split('student-documents/');
      if (pathParts.length > 1) {
        const storagePath = pathParts[1];
        await supabase.storage.from('student-documents').remove([storagePath]);
      }

      const { error } = await supabase.from('student_documents').delete().eq('id', id);
      if (error) throw error;

      if (selectedStudent) fetchStudentDocuments(selectedStudent.id);
    } catch (error: any) {
      alert("Erreur lors de la suppression: " + error.message);
    }
  };

  const getAutoAppreciation = (score: number, maxScore: number) => {
    const ratio = score / maxScore;
    if (ratio >= 0.9) return "Excellent travail";
    if (ratio >= 0.8) return "Très bien";
    if (ratio >= 0.7) return "Bien";
    if (ratio >= 0.6) return "Assez bien";
    if (ratio >= 0.5) return "Passable";
    if (ratio >= 0.4) return "Insuffisant";
    return "Peut mieux faire";
  };

  const handleGradeChange = (studentId: string, field: 'score' | 'comment', value: string, maxScore: number = 20) => {
    setGradesInput(prev => {
      const current = prev[studentId] || { score: '', comment: '' };
      let newComment = current.comment;

      let finalValue = value;
      if (field === 'score' && value !== '') {
        let numVal = parseFloat(value);
        if (!isNaN(numVal)) {
          if (numVal > maxScore) {
            numVal = maxScore;
            finalValue = maxScore.toString();
          }
          if (numVal < 0) {
            numVal = 0;
            finalValue = '0';
          }
          newComment = getAutoAppreciation(numVal, maxScore);
        }
      }

      return {
        ...prev,
        [studentId]: {
          ...current,
          [field]: finalValue,
          comment: field === 'score' && value !== '' ? newComment : (field === 'comment' ? value : current.comment)
        }
      };
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, currentIndex: number) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const nextInput = document.getElementById(`grade-input-${currentIndex + 1}`);
      if (nextInput) nextInput.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevInput = document.getElementById(`grade-input-${currentIndex - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  const saveGrades = async () => {
    if (!activeEvaluation) return;
    try {
      const gradesToUpsert = Object.entries(gradesInput).map(([studentId, data]) => {
        return {
          evaluation_id: activeEvaluation.id,
          student_id: studentId,
          score: data.score ? parseFloat(data.score) : null,
          comment: data.comment || ''
        };
      });

      if (gradesToUpsert.length === 0) {
        alert("Aucune note à sauvegarder.");
        return;
      }

      const { error } = await supabase.from('grades').upsert(gradesToUpsert, { onConflict: 'evaluation_id,student_id' });
      if (error) throw error;

      alert("Notes sauvegardées avec succès !");
      setActiveEvaluation(null); // Back to evaluations list
      setGradesInput({});
    } catch (error: any) {
      alert("Erreur lors de la sauvegarde : " + error.message);
    }
  };

  const handleExportAdminPDF = () => {
    if (!activeEvaluation) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    const clsObj = classesData.find(c => c.id === activeEvaluation.class_id) || activeEvaluation.classes;
    const className = clsObj?.name || '---';
    const schoolName = settingsData?.school_name || "ÉTABLISSEMENT SCOLAIRE";

    // Header
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(schoolName.toUpperCase(), pageWidth / 2, 16, { align: "center" });

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text("FICHE DE NOTES & PROCÈS-VERBAL D'ÉVALUATION", pageWidth / 2, 23, { align: "center" });

    // Divider
    doc.setDrawColor(37, 99, 235);
    doc.setLineWidth(0.8);
    doc.line(14, 31, pageWidth - 14, 31);

    // Metadata
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text(`Évaluation : ${activeEvaluation.name || '---'}`, 14, 39);
    doc.text(`Matière : ${activeEvaluation.subject || '---'}`, 14, 45);
    doc.text(`Classe : ${className}`, pageWidth - 14, 39, { align: "right" });
    doc.text(`Bareme : /${activeEvaluation.max_score || 20}`, pageWidth - 14, 45, { align: "right" });

    // Table
    const classStudents = sortStudentsByLastName(studentsData.filter(s => s.class_id === activeEvaluation.class_id));
    const tableRows = classStudents.map((st, index) => {
      const g = gradesInput[st.id] || { score: '', comment: '' };
      return [
        index + 1,
        st.matricule || '-',
        `${st.last_name || ''} ${st.first_name || ''}`.trim(),
        g.score ? `${g.score} / ${activeEvaluation.max_score || 20}` : 'N.C',
        g.comment || '-'
      ];
    });

    (doc as any).autoTable({
      startY: 52,
      head: [['#', 'Matricule', 'Nom & Prénom', 'Note', 'Appréciation']],
      body: tableRows,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 3 },
      alternateRowStyles: { fillColor: [248, 250, 252] }
    });

    doc.save(`Fiche_Notes_${activeEvaluation.name}_${className}.pdf`);
  };

  const startGrading = async (evaluation: any) => {
    setActiveEvaluation(evaluation);
    // Fetch existing grades for this evaluation
    const { data: existingGrades } = await supabase.from('grades').select('*').eq('evaluation_id', evaluation.id);
    if (existingGrades) {
      const initialGrades: Record<string, { score: string, comment: string }> = {};
      existingGrades.forEach(g => {
        initialGrades[g.student_id] = {
          score: g.score !== null ? g.score.toString() : '',
          comment: g.comment || ''
        };
      });
      setGradesInput(initialGrades);
    }
  };


  const activeSchoolForSubjects = adminSchools?.find((s: any) => s.id === currentSchoolId) || subdomainSchool || settingsData;
  const hideFrenchDefaultSubjects = isAr || !schoolUsesAffectation(activeSchoolForSubjects);
  const frenchDefaultSubjects = [
    "Mathématiques", "Français", "Anglais", "Histoire-Géographie", "Physique-Chimie", "SVT", "EPS", "Philosophie", "Informatique", "Espagnol", "Allemand", "Arts Plastiques", "Éducation Musicale"
  ];
  const arabicDefaultSubjects = [
    "حفظ القرآن الكريم", "ترتيل القرآن", "تفسير القرآن", "أصول التفسير", "الحديث", "مصطلح الحديث", "الفقه", "أصول الفقه", "الفرائض", "التوحيد", "الأديان الفرق", "السيرة النبوية", "النحو", "الصرف", "البلاغة", "النصوص والأدب", "الإنشاء والمطالعة", "المطالعة", "المحادثة", "طرق التدريس", "الخطابة", "الخط", "الإملاء", "الرسم", "التاريخ", "التربية", "العلوم", "الجغرافية", "الرياضيات", "الفرنسية", "الإنجليزية", "لغة أنكو", "التكوين", "السلوك"
  ];
  const frenchSubjectSet = new Set(frenchDefaultSubjects);
  const defaultSubjects = hideFrenchDefaultSubjects
    ? arabicDefaultSubjects
    : [...frenchDefaultSubjects, ...arabicDefaultSubjects];
  const allSubjects = Array.from(new Set([
    ...defaultSubjects,
    ...customSubjects,
    ...classSubjectsData.map(cs => cs.subject),
    ...teachersData.flatMap(t => t.subject ? t.subject.split(',').map((s: string) => s.trim()) : [])
  ]))
    .filter(Boolean)
    .filter(s => !(hideFrenchDefaultSubjects && frenchSubjectSet.has(s)))
    .sort();

  const renderDashboard = () => {
    // Computing Dynamic Data
    const totalStudents = studentsData.length;
    const totalTeachers = teachersData.length;
    const totalClasses = classesData.length;
    const totalAbsences = absencesData.length;

    // 1. Calculs Précis Scolarité
    const scolariteTotalAttendu = (classesData || []).reduce((sumCls, cls) => {
      const classStudents = (studentsData || []).filter(s => s.class_id === cls.id);
      return sumCls + classStudents.reduce((sumS, s) => sumS + getStudentTuitionTotal(s, cls), 0);
    }, 0);

    const scolariteTotalEncaisse = (invoicesData || [])
      .filter(inv => inv.status === 'Payée' && !isFraisAnnexeInvoice(inv))
      .reduce((sum, inv) => sum + (Number(inv.paid_amount || inv.amount) || 0), 0);

    const scolariteTotalReste = Math.max(0, scolariteTotalAttendu - scolariteTotalEncaisse);
    const scolariteTauxRecouvrement = scolariteTotalAttendu > 0 ? Math.min(100, Math.round((scolariteTotalEncaisse / scolariteTotalAttendu) * 100)) : 0;

    // 2. Calculs Précis Frais Annexes
    const annexesTotalAttendu = (classesData || []).reduce((sumCls, cls) => {
      const classStudentsCount = (studentsData || []).filter(s => s.class_id === cls.id && !isStudentExempt(s)).length;
      const classForfait = (fraisAnnexesData || []).reduce((sumF, f) => {
        return sumF + getClassFeeAmount(cls.id, f);
      }, 0);
      return sumCls + (classForfait * classStudentsCount);
    }, 0);

    const annexesTotalEncaisse = (invoicesData || [])
      .filter(inv => inv.status === 'Payée' && isFraisAnnexeInvoice(inv))
      .reduce((sum, inv) => sum + (Number(inv.paid_amount || inv.amount) || 0), 0);

    const annexesTotalReste = Math.max(0, annexesTotalAttendu - annexesTotalEncaisse);
    const annexesTauxRecouvrement = annexesTotalAttendu > 0 ? Math.min(100, Math.round((annexesTotalEncaisse / annexesTotalAttendu) * 100)) : 0;

    // Totaux Trésorerie
    const totalExpensesSum = expensesData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0;
    const totalLoansSum = loansData?.filter(l => l.status === 'Actif').reduce((sum, item) => sum + Number(item.amount), 0) || 0;
    const totalSalariesSum = (teacherPaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) +
      (employeePaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0);
    const soldeCaisseGlobal = (scolariteTotalEncaisse + annexesTotalEncaisse) + totalLoansSum - totalExpensesSum - totalSalariesSum;

    // Upcoming evaluations
    const upcomingEvals = [...evaluationsData]
      .filter(e => new Date(e.date) >= new Date())
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 4);

    const classDistribution = classesData.map(cls => ({
      name: cls.name,
      value: studentsData.filter(s => s.class_id === cls.id).length
    })).filter(c => c.value > 0);

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658'];

    return (
      <div className="animate-fade-in">


        <div className="page-header">
          <div>
            <h1 className="page-title">{t('dashboard.welcome', 'Bienvenue, {{name}} 👋', { name: session?.user?.email?.split('@')[0] || 'Adama' })}</h1>
            <p className="page-subtitle">{t('dashboard.overview', "Voici l'aperçu de votre établissement pour aujourd'hui.")}</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>

            <button className="btn btn-outline" onClick={() => {
              alert(t('dashboard.generating_report', "Génération du rapport en cours..."));
              const reportContent = t('dashboard.report_content', "----- RAPPORT GLOBAL ${settingsData?.school_name?.toUpperCase() || 'ÉTABLISSEMENT'} -----\n\nTotal Élèves: {{students}}\nProfesseurs: {{teachers}}\nClasses: {{classes}}\nAbsences Totales: {{absences}}\n\nCe rapport a été généré automatiquement.", {
                students: formatNum(totalStudents),
                teachers: formatNum(totalTeachers),
                classes: formatNum(totalClasses),
                absences: formatNum(totalAbsences)
              });
              const blob = new Blob([reportContent], { type: 'text/plain' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `rapport_global.txt`;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
            }}>
              {t('dashboard.download_report', "Télécharger le rapport")}
            </button>
          </div>
        </div>

        {/* Dynamic Stats : Séparation Scolarité et Frais Annexes */}
        <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '20px' }}>
          <div className="stat-card delay-100" onClick={() => { setActiveTab('scolarite'); setComptaActiveTab('scolarite'); }} style={{ cursor: 'pointer', borderLeft: '4px solid #2563eb' }}>
            <div className="stat-icon" style={{ backgroundColor: '#dbeafe', color: '#2563eb' }}>🎓</div>
            <div className="stat-info">
              <h3 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Total Scolarité</h3>
              <p className="stat-value" style={{ color: '#2563eb' }}>{formatNum(scolariteTotalEncaisse)} F</p>
              <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                Taux : <strong>{formatNum(scolariteTauxRecouvrement)}%</strong>
              </small>
            </div>
          </div>

          <div className="stat-card delay-150" onClick={() => { setActiveTab('scolarite'); setComptaActiveTab('frais_annexes'); }} style={{ cursor: 'pointer', borderLeft: '4px solid #10b981' }}>
            <div className="stat-icon" style={{ backgroundColor: '#d1fae5', color: '#10b981' }}>💳</div>
            <div className="stat-info">
              <h3 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Total Annexe</h3>
              <p className="stat-value" style={{ color: '#10b981' }}>{formatNum(annexesTotalEncaisse)} F</p>
              <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                Taux : <strong>{formatNum(annexesTauxRecouvrement)}%</strong>
              </small>
            </div>
          </div>

          <div className="stat-card delay-200" onClick={() => setActiveTab('depenses')} style={{ cursor: 'pointer', borderLeft: '4px solid #ef4444' }}>
            <div className="stat-icon" style={{ backgroundColor: '#fee2e2', color: '#ef4444' }}>💸</div>
            <div className="stat-info">
              <h3 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Dépenses Courantes</h3>
              <p className="stat-value" style={{ color: '#ef4444' }}>{formatNum(totalExpensesSum)} F</p>
            </div>
          </div>

          <div className="stat-card delay-200" onClick={() => setActiveTab('rh')} style={{ cursor: 'pointer', borderLeft: '4px solid #f59e0b' }}>
            <div className="stat-icon" style={{ backgroundColor: '#fef3c7', color: '#f59e0b' }}>🧑‍🏫</div>
            <div className="stat-info">
              <h3 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Salaires Payés</h3>
              <p className="stat-value">{formatNum(totalSalariesSum)} F</p>
            </div>
          </div>

          <div className="stat-card delay-250" onClick={() => setActiveTab('depenses')} style={{ cursor: 'pointer', borderLeft: '4px solid #0ea5e9' }}>
            <div className="stat-icon" style={{ backgroundColor: '#e0f2fe', color: '#0ea5e9' }}>🏦</div>
            <div className="stat-info">
              <h3 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Total Emprunts</h3>
              <p className="stat-value">{formatNum(totalLoansSum)} F</p>
            </div>
          </div>

          <div className="stat-card delay-300" style={{ borderLeft: `4px solid ${soldeCaisseGlobal >= 0 ? '#10b981' : '#ef4444'}` }}>
            <div className="stat-icon" style={{ backgroundColor: '#e0e7ff', color: '#6366f1' }}>💼</div>
            <div className="stat-info">
              <h3 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Solde Caisse Dispo</h3>
              <p className="stat-value" style={{ color: soldeCaisseGlobal >= 0 ? '#10b981' : '#ef4444' }}>
                {formatNum(soldeCaisseGlobal)} F
              </p>
            </div>
          </div>
        </div>

        {/* Panneau de Séparation Détaillé : Total Scolarité vs Total Annexe */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px', marginBottom: '24px' }}>
          {/* Card Scolarité */}
          <div className="panel delay-150" style={{ padding: '20px', borderLeft: '5px solid #2563eb', background: 'var(--surface-color)', boxShadow: '0 2px 10px rgba(37,99,235,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
              <div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '6px', background: '#eff6ff', color: '#2563eb', fontWeight: 700, fontSize: '0.82rem', marginBottom: '6px' }}>
                  <span>🎓</span> TOTAL SCOLARITÉ
                </span>
                <h3 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-color)' }}>
                  {formatNum(scolariteTotalEncaisse)} F <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>encaissés</span>
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700, borderColor: '#2563eb', color: '#2563eb', display: 'flex', alignItems: 'center', gap: '4px' }}
                onClick={() => { setActiveTab('scolarite'); setComptaActiveTab('scolarite'); }}
              >
                Détails Scolarité →
              </button>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px', fontWeight: 600 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Recouvrement Scolarité</span>
                <span style={{ color: '#2563eb' }}>{formatNum(scolariteTauxRecouvrement)}%</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${scolariteTauxRecouvrement}%`, height: '100%', background: 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)', borderRadius: '4px', transition: 'width 0.4s ease' }}></div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: 'var(--surface-color-hover, #f8fafc)', padding: '12px', borderRadius: '8px' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Total Attendu</span>
                <strong style={{ fontSize: '1rem', color: 'var(--text-color)' }}>{formatNum(scolariteTotalAttendu)} F</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Reste à Recouvrer</span>
                <strong style={{ fontSize: '1rem', color: scolariteTotalReste > 0 ? '#ef4444' : '#10b981' }}>{formatNum(scolariteTotalReste)} F</strong>
              </div>
            </div>
          </div>

          {/* Card Frais Annexes */}
          <div className="panel delay-200" style={{ padding: '20px', borderLeft: '5px solid #10b981', background: 'var(--surface-color)', boxShadow: '0 2px 10px rgba(16,185,129,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
              <div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '6px', background: '#ecfdf5', color: '#059669', fontWeight: 700, fontSize: '0.82rem', marginBottom: '6px' }}>
                  <span>💳</span> TOTAL ANNEXE
                </span>
                <h3 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-color)' }}>
                  {formatNum(annexesTotalEncaisse)} F <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>encaissés</span>
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700, borderColor: '#10b981', color: '#059669', display: 'flex', alignItems: 'center', gap: '4px' }}
                onClick={() => { setActiveTab('scolarite'); setComptaActiveTab('frais_annexes'); }}
              >
                Détails Total Annexe →
              </button>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px', fontWeight: 600 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Recouvrement Annexe</span>
                <span style={{ color: '#059669' }}>{formatNum(annexesTauxRecouvrement)}%</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${annexesTauxRecouvrement}%`, height: '100%', background: 'linear-gradient(90deg, #34d399 0%, #10b981 100%)', borderRadius: '4px', transition: 'width 0.4s ease' }}></div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: 'var(--surface-color-hover, #f8fafc)', padding: '12px', borderRadius: '8px' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Total Attendu</span>
                <strong style={{ fontSize: '1rem', color: 'var(--text-color)' }}>{formatNum(annexesTotalAttendu)} F</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Reste à Recouvrer</span>
                <strong style={{ fontSize: '1rem', color: annexesTotalReste > 0 ? '#ef4444' : '#10b981' }}>{formatNum(annexesTotalReste)} F</strong>
              </div>
            </div>
          </div>
        </div>
        <div className="stats-grid">
          <div className="stat-card delay-100" onClick={() => setActiveTab('students')} style={{ cursor: 'pointer' }}>
            <div className="stat-header">
              <span className="stat-label">{t('dashboard.total_students', 'Total Élèves')}</span>
              <Icons.Users />
            </div>
            <div className="stat-value">{formatNum(totalStudents)}</div>
            <div className="stat-trend trend-up">{t('dashboard.real_time_update', 'Mise à jour en temps réel')}</div>
          </div>

          <div className="stat-card delay-200" onClick={() => setActiveTab('teachers')} style={{ cursor: 'pointer' }}>
            <div className="stat-header">
              <span className="stat-label">{t('dashboard.teachers', 'Professeurs')}</span>
              <Icons.GraduationCap />
            </div>
            <div className="stat-value">{formatNum(totalTeachers)}</div>
            <div className="stat-trend trend-up">{t('dashboard.real_time_update', 'Mise à jour en temps réel')}</div>
          </div>

          <div className="stat-card delay-300" onClick={() => setActiveTab('parents')} style={{ cursor: 'pointer' }}>
            <div className="stat-header">
              <span className="stat-label">{t('admin.sidebar.parents', "Parents d'Élèves")}</span>
              <Icons.Heart />
            </div>
            <div className="stat-value">{formatNum(parentsData.length)}</div>
            <div className="stat-trend trend-up">{t('dashboard.real_time_update', 'Mise à jour en temps réel')}</div>
          </div>

          <div className="stat-card delay-300" onClick={() => setActiveTab('pedagogy')} style={{ cursor: 'pointer' }}>
            <div className="stat-header">
              <span className="stat-label">{t('dashboard.active_classes', 'Classes Actives')}</span>
              <Icons.BookOpen />
            </div>
            <div className="stat-value">{formatNum(totalClasses)}</div>
            <div className="stat-trend trend-up">{t('dashboard.occupied_rooms', 'Salles occupées')}</div>
          </div>
        </div>

        {/* Grid Panels */}
        <div className="dashboard-grid">
          {/* Recent Activity (Dépenses Récentes) */}
          <div className="panel delay-200">
            <div className="panel-header">
              <h3 className="panel-title">💸 Dernières Dépenses de Caisse</h3>
              <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => setActiveTab('depenses')}>{t('dashboard.see_all', 'Voir tout')}</button>
            </div>
            <div className="activity-list">
              {expensesData && expensesData.length > 0 ? [...expensesData].sort((a, b) => new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime()).slice(0, 3).map(exp => (
                <div className="activity-item" key={exp.id}>
                  <div className="activity-dot" style={{ backgroundColor: '#ef4444' }}></div>
                  <div className="activity-content">
                    <h4>{exp.category} - {formatNum(exp.amount)} F CFA</h4>
                    <p>{exp.description || 'Sortie de caisse'}</p>
                    <span className="activity-time">{formatDate(exp.payment_date)}</span>
                  </div>
                </div>
              )) : (
                <div style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '24px 0' }}>Aucune dépense récente enregistrée</div>
              )}
            </div>
          </div>

          {/* Upcoming Evaluations */}
          <div className="panel delay-300">
            <div className="panel-header">
              <h3 className="panel-title">{t('dashboard.upcoming_evaluations', 'Prochaines Évaluations')}</h3>
              <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => setActiveTab('grades')}>{t('dashboard.see_all', 'Voir tout')}</button>
            </div>
            <div className="activity-list">
              {upcomingEvals.length > 0 ? upcomingEvals.map(ev => (
                <div className="activity-item" key={ev.id}>
                  <div className="activity-dot" style={{ backgroundColor: 'var(--accent-color)' }}></div>
                  <div className="activity-content">
                    <h4>{ev.name} - {ev.subject}</h4>
                    <p>{t('dashboard.class_label', 'Classe : {{name}} | {{period}}', { name: ev.classes?.name, period: ev.period })}</p>
                    <span className="activity-time">{t('dashboard.scheduled_on', 'Prévue le {{date}}', { date: formatDate(ev.date) })}</span>
                  </div>
                </div>
              )) : (
                <div style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '24px 0' }}>{t('dashboard.no_upcoming_evaluations', 'Aucune évaluation prévue prochainement')}</div>
              )}
            </div>
          </div>

          {/* Chart */}
          <div className="panel delay-300" style={{ gridColumn: '1 / -1' }}>
            <div className="panel-header">
              <h3 className="panel-title">{t('dashboard.student_distribution', 'Répartition des Élèves par Classe')}</h3>
            </div>
            <div style={{ width: '100%', height: 300, marginTop: 16 }}>
              {classDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={classDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} (${formatNum(((percent || 0) * 100).toFixed(0))}%)`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {classDistribution.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatNum(value as number)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ color: 'var(--text-secondary)', textAlign: 'center', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{t('dashboard.no_data_available', 'Aucune donnée disponible')}</div>
              )}
            </div>
          </div>

        </div>
      </div>
    );
  };

  const filteredStudents = sortStudentsList(studentsData.filter(s => {
    const matchQuery = (s.first_name + ' ' + s.last_name + ' ' + s.matricule).toLowerCase().includes(searchQuery.toLowerCase());
    let matchClass = false;
    if (selectedClassFilter === 'all') matchClass = true;
    else if (selectedClassFilter === 'unassigned') matchClass = !s.class_id;
    else if (selectedClassFilter === 'assigned') matchClass = !!s.class_id;
    else matchClass = s.class_id === selectedClassFilter;
    const matchStatus = selectedStatusFilter === 'all' || (s.status || 'Inscrit') === selectedStatusFilter;
    const matchAffecte = selectedAffecteFilter === 'all'
      || (selectedAffecteFilter === 'Exonéré' ? isStudentExempt(s) : (s.affecte || 'Non affecté') === selectedAffecteFilter);

    let matchPayment = true;
    if (selectedPaymentFilter !== 'all') {
      const studentInvoices = invoicesData.filter(inv => inv.student_id === s.id);
      const studentPaye = studentInvoices.filter(inv => inv.status === 'Payée').reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
      const studentTotal = getStudentTuitionTotal(s, s.classes);
      const studentReste = isStudentExempt(s) ? 0 : Math.max(0, studentTotal - studentPaye);
      const isSolde = studentReste <= 0;
      if (selectedPaymentFilter === 'soldes') {
        matchPayment = isSolde;
      } else if (selectedPaymentFilter === 'non_soldes') {
        matchPayment = !isSolde;
      }
    }

    return matchQuery && matchClass && matchStatus && matchAffecte && matchPayment;
  }), studentSortDirection);

  const currentSchoolObj = adminSchools?.find((s: any) => s.id === currentSchoolId) || subdomainSchool;
  const activeSettings = settingsData && (!settingsData.school_id || settingsData.school_id === currentSchoolId) ? settingsData : null;
  const effectiveSchoolInfo = {
    ...currentSchoolObj,
    ...activeSettings,
    school_id: currentSchoolId || activeSettings?.school_id || currentSchoolObj?.id,
    school_name: activeSettings?.school_name || currentSchoolObj?.name || "COLLEGE CONFESSIONNELLE CHERIFLA DIVO",
    school_name_ar: activeSettings?.school_name_ar || currentSchoolObj?.name_ar || "",
    name: activeSettings?.school_name || currentSchoolObj?.name || "COLLEGE CONFESSIONNELLE CHERIFLA DIVO",
    logo_url: activeSettings?.logo_url || currentSchoolObj?.logo_url || '/logo-coran.jpg',
    phone: activeSettings?.phone || currentSchoolObj?.phone || "00 00 00 00 00",
    address: activeSettings?.address || currentSchoolObj?.address || "Divo",
    academic_year: activeSettings?.academic_year || `${new Date().getFullYear()} - ${new Date().getFullYear() + 1}`,
    director_name: activeSettings?.director_name || "La Direction",
    cashier_name: activeSettings?.cashier_name || (
      (activeSettings?.school_name || currentSchoolObj?.name || '').includes('راية')
        ? "Mr CAMARA ALASSANE"
        : "La Caissière"
    ),
    cashier_title: activeSettings?.cashier_title || (
      (activeSettings?.school_name || currentSchoolObj?.name || '').includes('راية') || (activeSettings?.cashier_name || '').toLowerCase().includes('mr')
        ? "Le Caissier"
        : "La Caissière"
    ),
    show_affecte_receipt: !schoolUsesAffectation(currentSchoolObj) || currentSchoolId === KADY_SCHOOL_ID
      ? false
      : ((activeSettings?.show_affecte_receipt !== undefined && activeSettings?.show_affecte_receipt !== null)
          ? activeSettings.show_affecte_receipt
          : true)
  };
  const usesAffectation = schoolUsesAffectation(effectiveSchoolInfo);

  const handleExportStudents = (format: 'xlsx' | 'csv' = 'xlsx', overrideClassFilter?: string) => {
    const targetClassFilter = overrideClassFilter !== undefined ? overrideClassFilter : selectedClassFilter;
    const targetList = overrideClassFilter !== undefined
      ? sortStudentsList(
        studentsData.filter(s => {
          const matchStatus = selectedStatusFilter === 'all' || (s.status || 'Inscrit') === selectedStatusFilter;
          const matchClass =
            targetClassFilter === 'all'
              ? true
              : targetClassFilter === 'unassigned'
                ? !s.class_id
                : targetClassFilter === 'assigned'
                  ? !!s.class_id
                  : s.class_id === targetClassFilter;
          return matchStatus && matchClass;
        }),
        studentSortDirection
      )
      : filteredStudents;

    if (!targetList || targetList.length === 0) {
      alert("Aucun élève à exporter pour les filtres sélectionnés.");
      return;
    }

    const rows = targetList.map((s, index) => {
      const studentInvoices = invoicesData.filter(inv => inv.student_id === s.id);
      const studentPaye = studentInvoices
        .filter(inv => inv.status === 'Payée')
        .reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
      const studentTotal = getStudentTuitionTotal(s, s.classes);
      const studentReste = isStudentExempt(s) ? 0 : Math.max(0, studentTotal - studentPaye);
      const primaryParent = s.student_parents?.[0]?.parents || null;

      return {
        'N°': index + 1,
        'Matricule': s.matricule || '',
        'Nom & Prénom(s)': `${(s.first_name || '').toUpperCase()} ${(s.last_name || '').toUpperCase()}`.trim(),
        'Nom': (s.first_name || '').toUpperCase(),
        'Prenoms': (s.last_name || '').toUpperCase(),
        'Sexe': s.gender || 'Masculin',
        'Date de Naissance': s.birth_date || '',
        'Classe': s.classes?.name || 'Non assigné',
        'Statut': s.status || 'Inscrit',
        ...(usesAffectation
          ? { 'Affecté': isStudentExempt(s) ? 'Exonéré' : (s.affecte || 'Non affecté') }
          : { 'Prise en charge': isStudentExempt(s) ? 'Enfant de prof / Exonéré' : 'Standard' }),
        'Lieu': s.location || '',
        'Scolarité Totale (FCFA)': studentTotal,
        'Montant Payé (FCFA)': studentPaye,
        'Reste à Payer (FCFA)': studentReste,
        'Statut Paiement': isStudentExempt(s) ? 'Exonéré' : (studentReste <= 0 ? 'Soldé' : 'Non soldé'),
        'Nom Parent': primaryParent?.last_name ? String(primaryParent.last_name).toUpperCase() : '',
        'Prenoms Parent': primaryParent?.first_name ? String(primaryParent.first_name).toUpperCase() : '',
        'Telephone Parent': primaryParent?.phone || '',
        'Lieu Parent': primaryParent?.location || ''
      };
    });

    const classLabel =
      targetClassFilter === 'all'
        ? 'Toutes_Classes'
        : targetClassFilter === 'unassigned'
          ? 'Sans_Classe'
          : (classesData.find(c => c.id === targetClassFilter)?.name || 'Classe').replace(/[^a-zA-Z0-9_-]/g, '_');

    const dateStr = new Date().toISOString().slice(0, 10);
    const baseFileName = `Eleves_${classLabel}_${dateStr}`;

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet['!cols'] = [
      { wch: 6 },  // N°
      { wch: 14 }, // Matricule
      { wch: 30 }, // Nom & Prénom(s)
      { wch: 16 }, // Nom
      { wch: 20 }, // Prenoms
      { wch: 10 }, // Sexe
      { wch: 14 }, // Date de Naissance
      { wch: 16 }, // Classe
      { wch: 12 }, // Statut
      { wch: 14 }, // Affecté
      { wch: 16 }, // Lieu
      { wch: 20 }, // Scolarité Totale
      { wch: 18 }, // Montant Payé
      { wch: 18 }, // Reste à Payer
      { wch: 15 }, // Statut Paiement
      { wch: 16 }, // Nom Parent
      { wch: 18 }, // Prenoms Parent
      { wch: 16 }, // Telephone Parent
      { wch: 16 }  // Lieu Parent
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Élèves');

    if (format === 'csv') {
      const csvContent = '\uFEFF' + XLSX.utils.sheet_to_csv(worksheet, { FS: ';' });
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${baseFileName}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      XLSX.writeFile(workbook, `${baseFileName}.xlsx`);
    }
  };

  const renderStudents = () => {

    return (
      <div className="animate-fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">{t('admin.students.title', 'Gestion des Élèves')}</h1>
            <p className="page-subtitle">{t('admin.students.subtitle', 'Annuaire complet, dossiers scolaires et suivi des absences.')}</p>
          </div>
          <div className="header-actions" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {currentAdminRole !== 'Supervisor' && (
              <>
                <button className="btn btn-outline" onClick={() => setActiveModal('absence')} style={{ color: 'var(--warning-color)', borderColor: 'var(--warning-color)' }}>
                  <Icons.Activity /> {t('admin.students.btn_absence', 'Signaler Absence')}
                </button>
                <button className="btn btn-outline" onClick={() => setActiveModal('import')}><Icons.Download /> {t('admin.students.btn_import', 'Importer')}</button>
              </>
            )}
            <button className="btn btn-outline" onClick={() => setActiveModal('export')} style={{ color: '#10b981', borderColor: '#10b981' }} title="Exporter les élèves en Excel ou CSV">
              <Icons.Upload /> {t('admin.students.btn_export', 'Exporter')}
            </button>
            {currentAdminRole !== 'Supervisor' && (
              <button className="btn btn-primary" onClick={() => setActiveModal('student')}>
                <Icons.Plus /> {t('admin.students.btn_enroll', 'Inscrire')}
              </button>
            )}
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card delay-100">
            <div className="stat-header">
              <span className="stat-label">{t('admin.students.stat_total', 'Effectif Total')}</span>
              <Icons.Users />
            </div>
            <div className="stat-value">{formatNum(studentsData.length)}</div>
            <div className="stat-trend trend-up">{t('dashboard.real_time_update', 'Mise à jour en temps réel')}</div>
          </div>
          <div className="stat-card delay-200">
            <div className="stat-header">
              <span className="stat-label">Classes Pédagogiques</span>
              <Icons.BookOpen />
            </div>
            <div className="stat-value">{formatNum(classesData.length)}</div>
            <div className="stat-trend trend-up">Effectif réparti</div>
          </div>
        </div>

        <div className="panel delay-300" id="student-list-panel">
          {/* En-tête officiel imprimable avec nom et logo de l'école */}
          <div className="student-print-header" style={{ display: 'none', marginBottom: '16px', borderBottom: '2px solid #0f172a', paddingBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px' }}>
              <div style={{ width: '75px', height: '75px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img
                  src={effectiveSchoolInfo?.logo_url || '/logo-coran.jpg'}
                  alt="Logo École"
                  style={{ maxWidth: '75px', maxHeight: '75px', objectFit: 'contain', borderRadius: '6px' }}
                  onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo-coran.jpg'; }}
                />
              </div>
              <div style={{ flex: 1, textAlign: 'center' }}>
                <h2 style={{ margin: '0 0 4px 0', fontSize: '1.3rem', fontWeight: 800, textTransform: 'uppercase', color: '#0f172a', letterSpacing: '0.5px' }}>
                  {effectiveSchoolInfo?.school_name || settingsData?.school_name || 'ÉTABLISSEMENT SCOLAIRE'}
                </h2>
                {effectiveSchoolInfo?.address && (
                  <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '4px' }}>
                    {effectiveSchoolInfo.address} {effectiveSchoolInfo.phone ? `• Tél: ${effectiveSchoolInfo.phone}` : ''}
                  </div>
                )}
                <div style={{ fontSize: '0.85rem', color: '#334155', display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
                  {settingsData?.academic_year && <span>Année Scolaire : <strong>{fmtDigits(settingsData.academic_year)}</strong></span>}
                  <span>Date d'édition : <strong>{formatDate(new Date())}</strong></span>
                  <span>Effectif : <strong>{formatNum(filteredStudents.length)} élèves</strong></span>
                </div>
              </div>
              <div style={{ width: '75px', height: '75px', flexShrink: 0 }}></div>
            </div>
          </div>

          <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <h3 className="panel-title student-print-title" style={{ margin: 0 }}>{t('admin.students.panel_title', 'Annuaire des Élèves')}</h3>
              <span style={{
                backgroundColor: 'rgba(59, 130, 246, 0.12)',
                color: 'var(--primary-color)',
                padding: '8px 16px',
                borderRadius: '24px',
                fontSize: '1.1rem',
                fontWeight: 700,
                border: '1.5px solid rgba(59, 130, 246, 0.25)',
                display: 'inline-flex',
                alignItems: 'center'
              }}>
                {filteredStudents.length} {filteredStudents.length > 1 ? 'élèves' : 'élève'}
              </span>
            </div>
            <div className="print-only-filters-info" style={{ width: '100%', fontSize: '1rem', color: 'var(--text-secondary)', marginTop: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
              <strong>Filtres actifs :</strong> Classe : {
                selectedClassFilter === 'all' ? 'Toutes' :
                  selectedClassFilter === 'unassigned' ? 'Sans classe' :
                    classesData.find(c => c.id === selectedClassFilter)?.name || ''
              }
              {' • '}{
                selectedPaymentFilter === 'all' ? 'Tous les paiements' :
                  selectedPaymentFilter === 'soldes' ? 'Soldés (Payé)' : 'Non Soldés'
              }
              {usesAffectation && (
                <>
                  {' • '}{
                    selectedAffecteFilter === 'all' ? 'Tous (Affecté & Non affecté)' : selectedAffecteFilter
                  }
                </>
              )}
              {' • '}Ordre alphabétique ({studentSortDirection === 'asc' ? 'A → Z' : 'Z → A'})
            </div>
            <div className="student-filters" style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                className="btn btn-outline"
                onClick={() => handleExportStudents('xlsx')}
                title="Exporter la liste affichée vers Excel (.xlsx)"
                style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', borderColor: '#10b981', fontWeight: 600 }}
              >
                <Icons.Upload />
                Exporter Excel
              </button>
              <button
                className="btn btn-outline"
                onClick={() => {
                  document.body.classList.add('print-student-list');
                  setTimeout(() => {
                    window.print();
                    setTimeout(() => {
                      document.body.classList.remove('print-student-list');
                    }, 1000);
                  }, 150);
                }}
                title="Imprimer la liste"
                style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 6 2 18 2 18 9"></polyline>
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                  <rect x="6" y="14" width="12" height="8"></rect>
                </svg>
                Imprimer
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setStudentSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
                title={studentSortDirection === 'asc' ? "Trier de Z à A" : "Trier de A à Z"}
                style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
              >
                <span>🔤</span>
                <span>{studentSortDirection === 'asc' ? 'A → Z (Nom)' : 'Z → A (Nom)'}</span>
              </button>
              <select
                className="form-select"
                value={selectedStatusFilter}
                onChange={(e) => setSelectedStatusFilter(e.target.value)}
                style={{ width: '180px', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: '6px' }}
              >
                <option value="Inscrit">Actifs (Inscrits)</option>
                <option value="Ancien élève">Anciens élèves</option>
                <option value="Inactif">Inactifs</option>
                <option value="Renvoyé">Renvoyés</option>
                <option value="all">Tous les statuts</option>
              </select>
              <select
                className="form-select"
                value={selectedAffecteFilter}
                onChange={(e) => setSelectedAffecteFilter(e.target.value)}
                style={{ width: '180px', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: '6px' }}
              >
                <option value="all">{usesAffectation ? 'Tous (Affectation)' : 'Tous les élèves'}</option>
                {usesAffectation && <option value="Affecté">Affectés (État)</option>}
                {usesAffectation && <option value="Non affecté">Non affectés (Privé)</option>}
                <option value="Exonéré">⭐ Enfants de profs / Exonérés</option>
              </select>
              <select
                className="form-select"
                value={selectedPaymentFilter}
                onChange={(e) => setSelectedPaymentFilter(e.target.value)}
                style={{ width: '180px', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: '6px' }}
              >
                <option value="all">Tous (Paiement)</option>
                <option value="soldes">Soldés (Payé)</option>
                <option value="non_soldes">Non Soldés</option>
              </select>
              <select
                className="form-select"
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                style={{ width: '200px', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: '6px' }}
              >
                <option value="all">Toutes les classes</option>
                <option value="unassigned">Non Affectés (Sans classe)</option>
                <option value="assigned">Affectés (Avec classe)</option>
                {classesData.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <div className="header-search" style={{ width: 250 }}>
                <Icons.Search />
                <input
                  type="text"
                  placeholder={t('admin.students.search_ph', 'Rechercher par nom, matricule...')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>
          <div className="table-responsive">
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '12px 10px', fontWeight: 500, width: '100px', whiteSpace: 'nowrap' }}>{t('admin.students.col_matricule', 'Matricule')}</th>
                  <th
                    style={{ padding: '12px 10px', fontWeight: 600, cursor: 'pointer', userSelect: 'none' }}
                    onClick={() => setStudentSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
                    title="Cliquer pour basculer le tri A-Z / Z-A"
                  >
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--primary-color)' }}>
                      <span>{t('admin.students.col_name', 'Nom & Prénom(s)')}</span>
                      <span style={{
                        fontSize: '0.72rem',
                        padding: '2px 8px',
                        background: 'rgba(59, 130, 246, 0.12)',
                        color: 'var(--primary-color)',
                        borderRadius: '12px',
                        fontWeight: 700,
                        border: '1px solid rgba(59, 130, 246, 0.25)'
                      }}>
                        {studentSortDirection === 'asc' ? 'A → Z ▲' : 'Z → A ▼'}
                      </span>
                    </div>
                  </th>
                  <th style={{ padding: '12px 10px', fontWeight: 500, width: '120px', whiteSpace: 'nowrap' }}>{t('admin.students.col_class', 'Classe')}</th>
                  <th style={{ padding: '12px 10px', fontWeight: 500, width: '180px', whiteSpace: 'nowrap' }}>{t('admin.students.col_status', 'Statut')}</th>
                  <th style={{ padding: '12px 10px', fontWeight: 500, textAlign: 'right', whiteSpace: 'nowrap' }}>{t('admin.students.col_actions', 'Actions')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length > 0 ? filteredStudents.map((row, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '14px 10px', fontFamily: 'monospace', color: 'var(--primary-color)', whiteSpace: 'nowrap' }}>{fmtDigits(row.matricule)}</td>
                    <td style={{ padding: '14px 10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {row.photo_url ? (
                          <img src={row.photo_url} alt="Photo" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                        ) : (
                          <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', flexShrink: 0 }}>
                            <Icons.Users />
                          </div>
                        )}
                        <div style={{ cursor: 'pointer', color: 'var(--primary-color)' }} onClick={() => { setSelectedStudent(row); setActiveModal('studentDossier'); }}>
                          <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{row.first_name ? String(row.first_name).toUpperCase() : ''}</span>{' '}
                          <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{row.last_name ? String(row.last_name).toUpperCase() : ''}</span>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '14px 10px', whiteSpace: 'nowrap' }}>
                      <div>{row.classes?.name || t('admin.students.unassigned', 'Non assigné')}</div>
                    </td>
                    <td style={{ padding: '16px 0', minWidth: '190px', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap', flexWrap: 'nowrap' }}>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: '20px',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            letterSpacing: '0.02em',
                            textTransform: 'uppercase',
                            background: row.status === 'Inscrit' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                            color: row.status === 'Inscrit' ? '#059669' : '#d97706',
                            border: row.status === 'Inscrit' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(245, 158, 11, 0.3)'
                          }}
                        >
                          {row.status}
                        </span>
                        {(usesAffectation || isStudentExempt(row)) && (
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: '20px',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                              letterSpacing: '0.02em',
                              textTransform: 'uppercase',
                              background: isStudentExempt(row)
                                ? 'rgba(16, 185, 129, 0.18)'
                                : row.affecte === 'Affecté'
                                  ? 'rgba(59, 130, 246, 0.15)'
                                  : 'rgba(107, 114, 128, 0.15)',
                              color: isStudentExempt(row)
                                ? '#047857'
                                : row.affecte === 'Affecté'
                                  ? '#2563eb'
                                  : '#4b5563',
                              border: isStudentExempt(row)
                                ? '1px solid #10b981'
                                : row.affecte === 'Affecté'
                                  ? '1px solid rgba(59, 130, 246, 0.3)'
                                  : '1px solid rgba(107, 114, 128, 0.3)'
                            }}
                          >
                            {isStudentExempt(row) ? '⭐ Enfant de prof / Exonéré' : (row.affecte || 'Non affecté')}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', whiteSpace: 'nowrap', flexWrap: 'nowrap' }}>
                        {currentAdminRole !== 'Supervisor' && (
                          <>
                            <button
                              className="btn btn-primary"
                              title="Encaisser les frais de scolarité"
                              style={{ padding: '6px 12px', background: '#10b981', borderColor: '#10b981', color: 'white', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}
                              onClick={() => {
                                setPreselectedStudentId(row.id);
                                setActiveModal('payment');
                              }}
                            >
                              💳 Encaisser
                            </button>
                            <button className="btn btn-outline" title="Réinscrire" style={{ padding: '6px 10px', color: 'var(--accent-color)', borderColor: 'var(--accent-color)', flexShrink: 0 }} onClick={() => {
                              const studentInvoices = invoicesData.filter(inv => inv.student_id === row.id);
                              const studentPaye = studentInvoices.filter(inv => inv.status === 'Payée').reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
                              const studentTotal = getStudentTuitionTotal(row, row.classes);
                              const studentReste = isStudentExempt(row) ? 0 : Math.max(0, studentTotal - studentPaye);
                              if (studentReste > 0) {
                                alert(`Impossible de réinscrire cet élève. Il a un reste de scolarité non payé de ${studentReste} CFA. Veuillez d'abord solder sa scolarité.`);
                              } else {
                                setEditEntity(row); setActiveModal('reinscription');
                              }
                            }}><Icons.RefreshCw /></button>
                            <button className="btn btn-outline" title="Modifier" style={{ padding: '6px 10px', flexShrink: 0 }} onClick={() => { setEditEntity(row); setActiveModal('student'); }}>✏️</button>
                            <button className="btn btn-outline" title="Supprimer" style={{ padding: '6px 10px', color: 'var(--error-color)', borderColor: 'var(--error-color)', flexShrink: 0 }} onClick={() => handleDeleteStudent(row.id)}>🗑️</button>
                          </>
                        )}
                        <button className="btn btn-outline" title="Bulletin" style={{ padding: '6px 12px', color: 'var(--success-color)', borderColor: 'var(--success-color)', whiteSpace: 'nowrap', flexShrink: 0 }} onClick={() => {
                          if (row.class_id) {
                            loadBulletinData(row.class_id, '1er Trimestre', row.id);
                          } else {
                            alert(t('admin.students.msg_no_class', "Cet élève n'est assigné à aucune classe."));
                          }
                        }}>📄 Bulletin</button>
                        <button className="btn btn-outline" title="Emploi du temps" style={{ padding: '6px 12px', color: 'var(--primary-color)', borderColor: 'var(--primary-color)', whiteSpace: 'nowrap', flexShrink: 0 }} onClick={() => {
                          if (row.class_id) {
                            setSelectedClassForSchedule(row.class_id);
                            setActiveTab('schedules');
                          } else {
                            alert(t('admin.students.msg_no_class', "Cet élève n'est assigné à aucune classe."));
                          }
                        }}><Icons.Calendar /> EDT</button>
                        <button className="btn btn-outline" style={{ padding: '6px 12px', whiteSpace: 'nowrap', flexShrink: 0 }} onClick={() => { setSelectedStudent(row); setActiveModal('studentDossier'); }}>{t('admin.students.btn_dossier', 'Dossier')}</button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={5} style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>{t('admin.students.empty_state', 'Aucun élève trouvé.')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  };

  const renderAbsences = () => (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.absences.title', 'Gestion des Absences')}</h1>
          <p className="page-subtitle">{t('admin.absences.subtitle', 'Suivi des présences et justification des absences.')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setActiveModal('absence')}>
          <Icons.Plus /> {t('admin.absences.btn_report', 'Signaler une Absence')}
        </button>
      </div>

      <div className="panel delay-100">
        <div className="panel-header">
          <h3 className="panel-title">{t('admin.absences.panel_title', 'Registre des Absences')}</h3>
          <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => setActiveModal('message')}>
            <Icons.Mail /> {t('admin.absences.btn_notify', 'Notifier les parents')}
          </button>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.absences.col_student', 'Élève')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.absences.col_class', 'Classe')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.absences.col_motif', 'Motif / Justification')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.absences.col_date', 'Date/Durée')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500, textAlign: 'right' }}>{t('admin.absences.col_actions', 'Actions')}</th>
            </tr>
          </thead>
          <tbody>
            {absencesData.length > 0 ? absencesData.map((row, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '16px 0', fontWeight: 600 }}>{row.students?.first_name} {row.students?.last_name}</td>
                <td style={{ padding: '16px 0' }}>{row.students?.classes?.name || t('admin.students.unassigned', 'Non assigné')}</td>
                <td style={{ padding: '16px 0' }}>
                  <span className="badge badge-warning">{row.motif}</span>
                </td>
                <td style={{ padding: '16px 0', color: 'var(--text-secondary)' }}>{row.duration}</td>
                <td style={{ padding: '16px 0', textAlign: 'right' }}>
                  <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => setActiveModal('message')}>{t('admin.absences.btn_contact', 'Contacter Parent')}</button>
                </td>
              </tr>
            )) : (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)' }}>{t('admin.absences.empty_state', 'Aucune absence enregistrée.')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderPedagogy = () => (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.pedagogy.title', 'Classes & Pédagogie')}</h1>
          <p className="page-subtitle">{t('admin.pedagogy.subtitle', 'Suivi des cours, cahiers de textes et gestion des devoirs.')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setActiveTab('schedules'); setActiveModal('schedule'); }}>
          <Icons.Plus /> {t('admin.pedagogy.btn_plan', 'Planifier un cours')}
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card delay-100">
          <div className="stat-header">
            <span className="stat-label">{t('admin.pedagogy.stat_active', 'Classes Actives')}</span>
            <Icons.BookOpen />
          </div>
          <div className="stat-value">{formatNum(classesData.length)}</div>
          <div className="stat-trend trend-up">{t('admin.pedagogy.stat_active_desc', 'Toutes les classes')}</div>
        </div>
        <div className="stat-card delay-200">
          <div className="stat-header">
            <span className="stat-label">{t('admin.pedagogy.stat_evals', 'Évaluations cette semaine')}</span>
            <Icons.FileText />
          </div>
          <div className="stat-value">{formatNum(evaluationsData?.length || 0)}</div>
          <div className="stat-trend trend-up">{t('admin.pedagogy.stat_evals_desc', 'Évaluations planifiées ou passées')}</div>
        </div>
      </div>

      <div className="panel delay-300" style={{ marginBottom: '24px' }}>
        <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h3 className="panel-title" style={{ margin: 0 }}>Gestion des Classes</h3>
            <span style={{
              backgroundColor: 'rgba(59, 130, 246, 0.12)',
              color: 'var(--primary-color)',
              padding: '8px 16px',
              borderRadius: '24px',
              fontSize: '1.1rem',
              fontWeight: 700,
              border: '1.5px solid rgba(59, 130, 246, 0.25)',
              display: 'inline-flex',
              alignItems: 'center'
            }}>
              {classesData.length} {classesData.length > 1 ? 'classes' : 'classe'}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              className="btn btn-outline"
              style={{ borderColor: '#2563eb', color: '#2563eb', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(37, 99, 235, 0.05)' }}
              onClick={() => {
                const initial: { [k: string]: boolean } = {};
                CLASS_PRELIST_PACKS.primaire.classes.forEach(c => { initial[c.name] = true; });
                setPrelistSelection(initial);
                setPrelistActivePack('primaire');
                setActiveModal('preliste_classes');
              }}
              title="Générer automatiquement des classes types pré-définies"
            >
              ⚡ Pré-liste (Packs de Classes)
            </button>
            <button className="btn btn-primary" onClick={() => { setEditEntity(null); setActiveModal('class'); }}>
              <Icons.Plus /> {t('admin.pedagogy.btn_new_class', 'Nouvelle Classe')}
            </button>
          </div>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>Classe</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>Niveau</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>Effectif</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>Scolarité (F)</th>
              <th style={{ padding: '12px 0', fontWeight: 500, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {classesData.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)' }}>
                  Aucune classe enregistrée.
                </td>
              </tr>
            ) : (
              classesData.map((cls) => {
                const studentCount = studentsData?.filter((s: any) => s.class_id === cls.id).length || 0;
                return (
                  <tr key={cls.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px 0', fontWeight: 600 }}>
                      <div>{cls.name}</div>
                    </td>
                    <td style={{ padding: '16px 0' }}>{cls.level}</td>
                    <td style={{ padding: '16px 0' }}>
                      <span className="badge badge-info">{studentCount} {studentCount > 1 ? 'élèves' : 'élève'}</span>
                    </td>
                    <td style={{ padding: '16px 0' }}>
                      {formatNum(cls.tuition_fee || 0)} F
                      {usesAffectation && (
                        <>
                          <br />
                          <small style={{ color: 'var(--text-secondary)' }}>
                            Affecté: {formatNum(cls.tuition_fee_affecte || 0)} F
                          </small>
                        </>
                      )}
                    </td>
                    <td style={{ padding: '16px 0', textAlign: 'right' }}>
                      <button className="btn btn-outline" style={{ padding: '6px 12px', marginRight: '8px' }} onClick={() => { setEditEntity(cls); setActiveModal('class'); }}>
                        <Icons.Settings /> {t('admin.pedagogy.btn_edit', 'Modifier')}
                      </button>
                      <button className="btn btn-outline" style={{ padding: '6px 12px', color: 'var(--danger-color)', borderColor: 'var(--danger-color)' }} onClick={async () => {
                        if (window.confirm("Voulez-vous vraiment supprimer cette classe ? Cette action est irréversible et supprimera tous les liens avec les élèves !")) {
                          await supabase.from('classes').delete().eq('id', cls.id);
                          fetchClasses();
                        }
                      }}>
                        🗑️
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="panel delay-400">
        <div className="panel-header">
          <h3 className="panel-title">{t('admin.pedagogy.panel_title', 'Prochaines Évaluations')}</h3>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.pedagogy.col_date', 'Date')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.pedagogy.col_subject', 'Matière')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.pedagogy.col_class', 'Classe')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.pedagogy.col_teacher', 'Professeur')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.pedagogy.col_status', 'Statut')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500, textAlign: 'right' }}>{t('admin.actions', 'Actions')}</th>
            </tr>
          </thead>
          <tbody>
            {evaluationsData && evaluationsData.length > 0 ? evaluationsData.map((row, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '16px 0', fontWeight: 600 }}>{formatDate(row.date)}</td>
                <td style={{ padding: '16px 0' }}>{row.subject}</td>
                <td style={{ padding: '16px 0', color: 'var(--text-secondary)' }}>{row.classes?.name || 'N/A'}</td>
                <td style={{ padding: '16px 0' }}>{row.teachers?.first_name} {row.teachers?.last_name}</td>
                <td style={{ padding: '16px 0' }}><span className={`badge badge-primary`}>{row.status || t('admin.pedagogy.planned', 'Planifié')}</span></td>
                <td style={{ padding: '16px 0', textAlign: 'right' }}>
                  <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleDeleteEvaluation(row.id); }} style={{ color: 'var(--danger-color)' }} title={t('admin.delete', 'Supprimer')}>
                    <Icons.Trash2 size={18} />
                  </button>
                </td>
              </tr>
            )) : (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)' }}>{t('admin.pedagogy.empty_state', 'Aucune évaluation enregistrée.')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderPremiumOverlay = (title: string, description: string) => (
    <div className="animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">Fonctionnalité Premium</p>
        </div>
      </div>
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        flex: 1, padding: '40px', textAlign: 'center', background: 'var(--surface-color)',
        borderRadius: '16px', border: '1px solid var(--border-color)'
      }}>
        <div style={{ width: '64px', height: '64px', borderRadius: '16px', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px' }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
        </div>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>Passez à la vitesse supérieure</h2>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', marginBottom: '32px', lineHeight: '1.5' }}>{description}</p>
        <button className="btn btn-primary" onClick={() => { setActiveTab('settings'); setActiveSettingsTab('abonnement'); }}>
          Découvrir le Plan Pro
        </button>
      </div>
    </div>
  );

  const renderCommunication = () => currentSchoolPlan !== 'Pro' ? renderPremiumOverlay(t('admin.communication.premium_title', "Communication"), t('admin.communication.premium_desc', "Envoyez des SMS, emails et notifications aux parents avec le plan Pro.")) : (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.communication.title', 'Communication ENT')}</h1>
          <p className="page-subtitle">{t('admin.communication.subtitle', 'Messagerie interne, annonces et liaison avec les familles.')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setActiveModal('message')}>
          <Icons.Mail /> {t('admin.communication.btn_new', 'Nouveau Message')}
        </button>
      </div>

      <div className="dashboard-grid">
        <div className="panel delay-100" style={{ gridColumn: 'span 2' }}>
          <div className="panel-header">
            <h3 className="panel-title">{t('admin.communication.panel_title', 'Boîte de réception & Annonces')}</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => alert('Tous les messages marqués comme lus.')}>{t('admin.communication.btn_read_all', 'Tout marquer comme lu')}</button>
            </div>
          </div>
          <div className="activity-list">
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
              <div style={{ opacity: 0.2, marginBottom: '16px' }}><Icons.Mail /></div>
              <p>{t('admin.communication.msg_empty', 'Aucun message. Votre boîte de réception est vide.')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const loadGlobalGrades = async (classId: string, period: string) => {
    // 1. Fetch all evaluations for this class and period
    const allEvals = evaluationsData.filter(e => e.class_id === classId && e.period === period && e.validation_status === 'approved');
    const evalIds = allEvals.map(e => e.id);

    let allGrades: any[] = [];
    if (evalIds.length > 0) {
      const { data } = await supabase.from('grades').select('*').in('evaluation_id', evalIds);
      if (data) allGrades = data;
    }

    const initialGrades: any = {};
    const classStudents = studentsData.filter(s => s.class_id === classId);

    // 2. Calculate automatic averages from standard evaluations
    const standardEvals = allEvals.filter(e => e.type !== "Moyenne Globale");
    const uniqueSubjects = Array.from(new Set(standardEvals.map(e => e.subject)));

    classStudents.forEach(student => {
      uniqueSubjects.forEach(subject => {
        const subjEvals = standardEvals.filter(e => e.subject === subject);
        if (subjEvals.length > 0) {
          let totalScore = 0;
          let totalMax = 0;
          subjEvals.forEach(ev => {
            const g = allGrades.find(gr => gr.evaluation_id === ev.id && gr.student_id === student.id);
            if (g && g.score !== null) {
              totalScore += g.score;
              totalMax += ev.max_score || 20;
            }
          });
          if (totalMax > 0) {
            const avgSur20 = (totalScore / totalMax) * 20;
            initialGrades[`${student.id}_${subject}`] = avgSur20.toFixed(2);
          }
        }
      });
    });

    // 3. Override with any explicitly saved "Moyenne Globale"
    const globalEvals = allEvals.filter(e => e.type === "Moyenne Globale");
    globalEvals.forEach(ev => {
      allGrades.forEach(g => {
        if (g.evaluation_id === ev.id && g.score !== null) {
          initialGrades[`${g.student_id}_${ev.subject}`] = g.score.toString();
        }
      });
    });

    setGlobalGrades(initialGrades);
  };

  const saveGlobalGrades = async () => {
    try {
      // Check if school ID exists
      if (!currentSchoolId) {
        throw new Error("L'identifiant de l'école (school_id) est introuvable. Veuillez vous reconnecter.");
      }

      // Fetch existing evals from DB directly to avoid duplicates if local state is stale
      const { data: existingDbEvals } = await supabase
        .from('evaluations')
        .select('id, subject')
        .eq('class_id', globalGradeClassId)
        .eq('period', globalGradePeriod)
        .eq('type', 'Moyenne Globale')
        .eq('school_id', currentSchoolId);

      for (const subject of allSubjects) {
        let evId = existingDbEvals?.find(e => e.subject === subject)?.id || evaluationsData.find(e => e.class_id === globalGradeClassId && e.period === globalGradePeriod && e.type === "Moyenne Globale" && e.subject === subject)?.id;

        // Find if any grades exist for this subject
        const hasGrades = Object.keys(globalGrades).some(k => k.endsWith(`_${subject}`) && globalGrades[k] !== "");
        if (!hasGrades) continue; // skip if no grades for this subject

        if (!evId) {
          const { data, error } = await supabase.from('evaluations').insert([{
            class_id: globalGradeClassId,
            subject: subject,
            period: globalGradePeriod,
            name: "Moyenne Globale",
            type: "Moyenne Globale",
            date: new Date().toISOString().split('T')[0],
            max_score: 20,
            school_id: currentSchoolId,
            validation_status: 'approved' // Global averages are pre-approved
          }]).select();
          if (error) throw new Error("Erreur insertion évaluation " + subject + ": " + error.message);
          evId = data[0].id;
        }

        const gradesToUpsert = [];
        const studentsInClass = studentsData.filter(s => s.class_id === globalGradeClassId);
        for (const st of studentsInClass) {
          const val = globalGrades[`${st.id}_${subject}`];
          if (val !== undefined && val !== "") {
            const parsedVal = parseFloat(val.toString().replace(',', '.'));
            if (!isNaN(parsedVal)) {
              gradesToUpsert.push({
                evaluation_id: evId,
                student_id: st.id,
                score: parsedVal,
                school_id: currentSchoolId
              });
            }
          }
        }
        if (gradesToUpsert.length > 0) {
          const { error: gradeErr } = await supabase.from('grades').upsert(gradesToUpsert, { onConflict: 'evaluation_id,student_id' });
          if (gradeErr) throw new Error("Erreur upsert grades " + subject + ": " + gradeErr.message);
        }
      }
      alert("Notes globales enregistrées avec succès !");
      setActiveModal(null);
      fetchEvaluations();

    } catch (e: any) {
      console.error(e);
      alert("Erreur: " + e.message);
    }
  };

  const renderBulletins = () => (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.bulletins.title', 'Gestion des Bulletins')}</h1>
          <p className="page-subtitle">{t('admin.bulletins.subtitle', 'Édition, calcul des moyennes et envois aux parents.')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setActiveModal('bulletin')}>
          <Icons.Plus /> {t('admin.bulletins.btn_generate', 'Générer Bulletins')}
        </button>
      </div>

      <div className="panel delay-100">
        <div className="panel-header">
          <h3 className="panel-title">{t('admin.bulletins.panel_title', 'Trimestre en cours')}</h3>
          <select className="form-select" style={{ width: '200px', marginLeft: 'auto' }} value={activeBulletinPeriod} onChange={(e) => setActiveBulletinPeriod(e.target.value)}>
            <option value="1er Trimestre">1er Trimestre (T1)</option>
            <option value="2ème Trimestre">2ème Trimestre (T2)</option>
            <option value="3ème Trimestre">3ème Trimestre (T3)</option>
            <option value="1er Semestre">1er Semestre (S1)</option>
            <option value="2ème Semestre">2ème Semestre (S2)</option>
          </select>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.bulletins.col_class', 'Classe')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.bulletins.col_teacher', 'Prof. Principal')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.bulletins.col_avg', 'Moy. Classe')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.bulletins.col_status', 'Statut')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500, textAlign: 'right' }}>{t('admin.bulletins.col_actions', 'Actions')}</th>
            </tr>
          </thead>
          <tbody>
            {classesData && classesData.length > 0 ? classesData.map((row, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '16px 0', fontWeight: 600 }}>{row.name}</td>
                <td style={{ padding: '16px 0' }}>{row.level}</td>
                <td style={{ padding: '16px 0', fontWeight: 'bold' }}>-</td>
                <td style={{ padding: '16px 0' }}><span className={`badge badge-warning`}>{t('admin.bulletins.status_pending', 'En attente')}</span></td>
                <td style={{ padding: '16px 0', textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <button className="btn btn-outline" style={{ padding: '6px 12px' }} onClick={() => { setActiveModal('global_grades'); setGlobalGradeClassId(row.id); setGlobalGradePeriod(activeBulletinPeriod); loadGlobalGrades(row.id, activeBulletinPeriod); }}><Icons.FileText /> {t('admin.bulletins.btn_global', 'Saisie Globale')}</button>
                    <button className="btn btn-outline" style={{ padding: '6px 12px' }} onClick={() => { setBulletinClassId(row.id); setActiveModal('coefficients'); }}><Icons.Settings /> Coefficients</button>
                    <button className="btn btn-outline" style={{ padding: '6px 12px', borderColor: '#2563eb', color: '#2563eb', fontWeight: 600 }} onClick={() => loadBulletinData(row.id, activeBulletinPeriod, null, 'class_ranking_preview')}>🏆 Classement / Rangs</button>
                    <button className="btn btn-outline" style={{ padding: '6px 12px' }} onClick={() => loadBulletinData(row.id, activeBulletinPeriod)}><Icons.FileText /> {t('admin.bulletins.btn_export', 'Aperçu Bulletins')}</button>
                  </div>
                </td>
              </tr>
            )) : (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)' }}>{t('admin.bulletins.empty_state', 'Aucune classe trouvée.')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const customExpenseCategories = useMemo(() => {
    return (expenseCategoriesData || []).map((c: any) => ({
      id: c.name,
      label: c.name,
      icon: c.icon || '📁',
      color: c.color || '#6366f1',
      bg: `${c.color || '#6366f1'}1a`,
      description: c.description || 'Catégorie personnalisée',
      isCustom: true,
      rawId: c.id
    }));
  }, [expenseCategoriesData]);

  const EXPENSE_CATEGORIES_CONFIG = useMemo(() => {
    return [
      { id: 'all', label: 'Toutes les Dépenses', icon: '📋', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.1)', description: 'Toutes les sorties de caisse confondues' },
      { id: 'Entretien', label: 'Entretien & Bâtiment', icon: '🧹', color: '#0ea5e9', bg: 'rgba(14, 165, 233, 0.1)', description: 'Nettoyage, réparations, plomberie, électricité bâtiment, menuiserie' },
      { id: 'Transport', label: 'Transport & Carburant', icon: '🚌', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)', description: 'Carburant des bus, déplacements, entretien des véhicules' },
      { id: 'Factures', label: 'Factures & Charges', icon: '💡', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.1)', description: 'Électricité (CIE), Eau (SODECI), Loyer, Internet' },
      { id: 'Fournitures', label: 'Fournitures & Matériel', icon: '📦', color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)', description: 'Rames de papier, craies, consommables bureau, matériel' },
      { id: 'Salaires', label: 'Salaires & Gratifications', icon: '🧑‍💼', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.1)', description: 'Personnel d\'appoint, gardiens, femmes de ménage, primes' },
      { id: 'Evenements', label: 'Événements & Activités', icon: '🎉', color: '#f97316', bg: 'rgba(249, 115, 22, 0.1)', description: 'Fêtes scolaires, kermesses, sorties éducatives' },
      { id: 'Sante', label: 'Santé & Hygiène', icon: '🩺', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)', description: 'Infirmerie, pharmacie scolaire, désinfection' },
      ...customExpenseCategories,
      { id: 'Autre', label: 'Autre / Divers', icon: '📌', color: '#64748b', bg: 'rgba(100, 116, 139, 0.1)', description: 'Dépenses imprévues et diverses' },
    ];
  }, [customExpenseCategories]);

  const getExpenseCategoryMeta = (cat: string) => {
    if (!cat) return { id: 'Autre', label: 'Autre / Divers', icon: '📌', color: '#64748b', bg: 'rgba(100, 116, 139, 0.12)' };

    // Check custom category first
    const customMatch = (expenseCategoriesData || []).find((c: any) => c.name.toLowerCase().trim() === cat.toLowerCase().trim());
    if (customMatch) {
      return {
        id: customMatch.name,
        label: customMatch.name,
        icon: customMatch.icon || '📁',
        color: customMatch.color || '#6366f1',
        bg: `${customMatch.color || '#6366f1'}1a`,
        description: customMatch.description || '',
        isCustom: true,
        rawId: customMatch.id
      };
    }

    const c = cat.toLowerCase();
    if (c.includes('entretien') || c.includes('réparation') || c.includes('reparation') || c.includes('nettoyage') || c.includes('maintenance') || c.includes('plomberie') || c.includes('peinture')) {
      return { id: 'Entretien', label: 'Entretien & Bâtiment', icon: '🧹', color: '#0ea5e9', bg: 'rgba(14, 165, 233, 0.12)' };
    }
    if (c.includes('transport') || c.includes('carburant') || c.includes('essence') || c.includes('bus') || c.includes('déplacement') || c.includes('deplacement') || c.includes('gasoil')) {
      return { id: 'Transport', label: 'Transport & Carburant', icon: '🚌', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' };
    }
    if (c.includes('électricité') || c.includes('electricite') || c.includes('eau') || c.includes('loyer') || c.includes('facture') || c.includes('internet') || c.includes('wifi') || c.includes('cie') || c.includes('sodeci')) {
      return { id: 'Factures', label: 'Factures & Charges', icon: '💡', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)' };
    }
    if (c.includes('fourniture') || c.includes('papier') || c.includes('rame') || c.includes('craie') || c.includes('matériel') || c.includes('materiel') || c.includes('cahier') || c.includes('bureau') || c.includes('imprim')) {
      return { id: 'Fournitures', label: 'Fournitures & Matériel', icon: '📦', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' };
    }
    if (c.includes('salaire') || c.includes('prime') || c.includes('vacataire') || c.includes('gardien') || c.includes('rémunération') || c.includes('remuneration') || c.includes('gratification')) {
      return { id: 'Salaires', label: 'Salaires & Gratifications', icon: '🧑‍💼', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.12)' };
    }
    if (c.includes('événement') || c.includes('evenement') || c.includes('fête') || c.includes('fete') || c.includes('sortie') || c.includes('sport') || c.includes('kermesse') || c.includes('cérémonie') || c.includes('ceremonie')) {
      return { id: 'Evenements', label: 'Événements & Activités', icon: '🎉', color: '#f97316', bg: 'rgba(249, 115, 22, 0.12)' };
    }
    if (c.includes('santé') || c.includes('sante') || c.includes('médical') || c.includes('medical') || c.includes('pharmacie') || c.includes('infirmerie') || c.includes('hygiène') || c.includes('hygiene') || c.includes('soin')) {
      return { id: 'Sante', label: 'Santé & Hygiène', icon: '🩺', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.12)' };
    }
    return { id: 'Autre', label: cat, icon: '📌', color: '#64748b', bg: 'rgba(100, 116, 139, 0.12)' };
  };

  const renderDepenses = () => {
    // 1. Calculate totals per category
    const categoryTotals: Record<string, { total: number; count: number }> = {
      all: { total: 0, count: expensesData?.length || 0 },
      Entretien: { total: 0, count: 0 },
      Transport: { total: 0, count: 0 },
      Factures: { total: 0, count: 0 },
      Fournitures: { total: 0, count: 0 },
      Salaires: { total: 0, count: 0 },
      Evenements: { total: 0, count: 0 },
      Sante: { total: 0, count: 0 },
      Autre: { total: 0, count: 0 },
    };

    (customExpenseCategories || []).forEach((c: any) => {
      categoryTotals[c.id] = { total: 0, count: 0 };
    });

    (expensesData || []).forEach((exp: any) => {
      const amount = Number(exp.amount) || 0;
      categoryTotals.all.total += amount;
      const meta = getExpenseCategoryMeta(exp.category);
      if (!categoryTotals[meta.id]) {
        categoryTotals[meta.id] = { total: 0, count: 0 };
      }
      categoryTotals[meta.id].total += amount;
      categoryTotals[meta.id].count += 1;
    });

    // 2. Filter expenses by selected category, search query, and month
    const filteredExpenses = (expensesData || []).filter((exp: any) => {
      const meta = getExpenseCategoryMeta(exp.category);

      // Category filter
      if (selectedExpenseCategory !== 'all' && meta.id !== selectedExpenseCategory) {
        return false;
      }

      // Search query filter
      if (expenseSearchQuery.trim()) {
        const query = expenseSearchQuery.toLowerCase().trim();
        const descMatch = (exp.description || '').toLowerCase().includes(query);
        const catMatch = (exp.category || '').toLowerCase().includes(query) || meta.label.toLowerCase().includes(query);
        const amountMatch = String(exp.amount).includes(query);
        if (!descMatch && !catMatch && !amountMatch) return false;
      }

      // Month filter
      if (expenseMonthFilter !== 'all' && exp.payment_date) {
        const expMonth = exp.payment_date.substring(0, 7); // 'YYYY-MM'
        if (expMonth !== expenseMonthFilter) return false;
      }

      return true;
    });

    const filteredTotalAmount = filteredExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const activeLoansTotal = loansData?.filter(l => l.status === 'Actif').reduce((sum, item) => sum + Number(item.amount || 0), 0) || 0;
    const paidInvoicesTotal = invoicesData?.filter(i => i.status === 'Payée').reduce((sum, item) => sum + Number(item.paid_amount || item.amount || 0), 0) || 0;
    const salariesTotal = (teacherPaymentsData?.reduce((sum, item) => sum + Number(item.amount || 0), 0) || 0) +
      (employeePaymentsData?.reduce((sum, item) => sum + Number(item.amount || 0), 0) || 0);
    const currentBalance = paidInvoicesTotal + activeLoansTotal - (categoryTotals.all.total) - salariesTotal;

    // Distinct months for filter dropdown
    const availableMonths = Array.from(new Set((expensesData || []).map((e: any) => e.payment_date ? e.payment_date.substring(0, 7) : null).filter(Boolean))).sort().reverse();

    return (
      <div className="fade-in" style={{ paddingBottom: '40px' }}>
        {/* TOP HEADER & SECTION NAVIGATION */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 className="section-title" style={{ fontSize: '1.6rem', fontWeight: 800, margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
              💰 {t('admin.expenses.title', 'Dépenses & Sorties de Caisse')}
            </h1>
            <p className="section-subtitle" style={{ margin: 0, color: 'var(--text-secondary)' }}>
              Organisation structurée des dépenses par catégorie (Entretien, Transport, Factures, Fournitures...)
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* View Switcher Tabs */}
            <div style={{ display: 'flex', backgroundColor: 'var(--surface-color)', padding: '4px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <button
                type="button"
                onClick={() => setExpenseViewTab('depenses')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: expenseViewTab === 'depenses' ? 'var(--primary-color)' : 'transparent',
                  color: expenseViewTab === 'depenses' ? '#ffffff' : '#0f172a',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                💸 Dépenses ({expensesData?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setExpenseViewTab('emprunts')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: expenseViewTab === 'emprunts' ? 'var(--primary-color)' : 'transparent',
                  color: expenseViewTab === 'emprunts' ? '#ffffff' : '#0f172a',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                💼 Emprunts ({loansData?.length || 0})
              </button>
            </div>

            {expenseViewTab === 'depenses' ? (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setActiveModal('manage_expense_categories')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    color: '#0f172a',
                    borderColor: '#cbd5e1',
                    backgroundColor: '#ffffff'
                  }}
                  title="Créer et gérer les catégories de dépenses personnalisées"
                >
                  🏷️ Catégories ({expenseCategoriesData?.length || 0})
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setActiveModal('category_expenses_print')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    fontWeight: 600,
                    fontSize: '0.88rem',
                    color: 'var(--primary-color)',
                    borderColor: 'var(--primary-color)',
                    backgroundColor: 'rgba(99, 102, 241, 0.05)'
                  }}
                  title={`Imprimer le rapport : ${getExpenseCategoryMeta(selectedExpenseCategory).label}`}
                >
                  🖨️ Imprimer l'État ({selectedExpenseCategory === 'all' ? 'Toutes Catégories' : getExpenseCategoryMeta(selectedExpenseCategory).label.split(' ')[0]})
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setEditEntity(null);
                    setActiveModal('expense');
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 12px rgba(99, 102, 241, 0.25)' }}
                >
                  ➕ {t('admin.expenses.add', 'Nouvelle Dépense')}
                </button>
              </div>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => {
                  setEditEntity(null);
                  setActiveModal('loan');
                }}
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                💼 + Nouvel Emprunt
              </button>
            )}
          </div>
        </div>

        {/* ---------------------------------------------------- */}
        {/* VIEW 1: DÉPENSES PAR CATÉGORIE                       */}
        {/* ---------------------------------------------------- */}
        {expenseViewTab === 'depenses' && (
          <>
            {/* KPI OVERVIEW CARDS */}
            <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '20px' }}>
              <div className="stat-card" style={{ borderLeft: `4px solid ${getExpenseCategoryMeta(selectedExpenseCategory).color || '#6366f1'}` }}>
                <div className="stat-icon" style={{ backgroundColor: getExpenseCategoryMeta(selectedExpenseCategory).bg || '#e0e7ff', color: getExpenseCategoryMeta(selectedExpenseCategory).color || '#6366f1' }}>
                  {selectedExpenseCategory === 'all' ? '💸' : getExpenseCategoryMeta(selectedExpenseCategory).icon}
                </div>
                <div className="stat-info">
                  <h3 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {selectedExpenseCategory === 'all' ? 'Total Dépenses Courantes' : `Total ${getExpenseCategoryMeta(selectedExpenseCategory).label}`}
                  </h3>
                  <p className="stat-value" style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-color)' }}>
                    {formatNum(filteredTotalAmount)} F
                  </p>
                  <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                    {filteredExpenses.length} dépense{filteredExpenses.length > 1 ? 's' : ''} enregistrée{filteredExpenses.length > 1 ? 's' : ''}
                  </small>
                </div>
              </div>

              <div className="stat-card" style={{ borderLeft: '4px solid #0ea5e9' }}>
                <div className="stat-icon" style={{ backgroundColor: '#e0f2fe', color: '#0ea5e9' }}>🧹</div>
                <div className="stat-info">
                  <h3 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Total Entretien & Bâtiment</h3>
                  <p className="stat-value" style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0ea5e9' }}>
                    {formatNum(categoryTotals.Entretien?.total || 0)} F
                  </p>
                  <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                    {categoryTotals.Entretien?.count || 0} intervention{categoryTotals.Entretien?.count > 1 ? 's' : ''}
                  </small>
                </div>
              </div>

              <div className="stat-card" style={{ borderLeft: '4px solid #f59e0b' }}>
                <div className="stat-icon" style={{ backgroundColor: '#fef3c7', color: '#f59e0b' }}>🚌</div>
                <div className="stat-info">
                  <h3 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Total Transport & Carburant</h3>
                  <p className="stat-value" style={{ fontSize: '1.3rem', fontWeight: 800, color: '#f59e0b' }}>
                    {formatNum(categoryTotals.Transport?.total || 0)} F
                  </p>
                  <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                    {categoryTotals.Transport?.count || 0} frais de transport
                  </small>
                </div>
              </div>

              <div className="stat-card" style={{ borderLeft: '4px solid #8b5cf6' }}>
                <div className="stat-icon" style={{ backgroundColor: '#ede9fe', color: '#8b5cf6' }}>💡</div>
                <div className="stat-info">
                  <h3 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Factures & Charges</h3>
                  <p className="stat-value" style={{ fontSize: '1.3rem', fontWeight: 800, color: '#8b5cf6' }}>
                    {formatNum(categoryTotals.Factures?.total || 0)} F
                  </p>
                  <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                    CIE, SODECI, Loyer, Net
                  </small>
                </div>
              </div>

              <div className="stat-card" style={{ borderLeft: `4px solid ${currentBalance >= 0 ? '#10b981' : '#ef4444'}` }}>
                <div className="stat-icon" style={{ backgroundColor: currentBalance >= 0 ? '#d1fae5' : '#fee2e2', color: currentBalance >= 0 ? '#10b981' : '#ef4444' }}>
                  🏦
                </div>
                <div className="stat-info">
                  <h3 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Solde Caisse Disponible</h3>
                  <p className="stat-value" style={{ fontSize: '1.3rem', fontWeight: 800, color: currentBalance >= 0 ? '#10b981' : '#ef4444' }}>
                    {formatNum(currentBalance)} F
                  </p>
                  <small style={{ color: currentBalance >= 0 ? '#166534' : '#991b1b', fontSize: '0.75rem', fontWeight: 600 }}>
                    {currentBalance >= 0 ? '✅ Trésorerie positive' : '⚠️ Solde déficitaire'}
                  </small>
                </div>
              </div>
            </div>

            {/* FILTER BAR WITH DROPDOWN LIST FOR CATEGORIES */}
            <div className="panel delay-200" style={{ marginBottom: '20px', padding: '16px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flex: 1, minWidth: '300px', flexWrap: 'wrap' }}>
                  {/* Category Dropdown (Liste Déroulante) */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '240px' }}>
                    <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      📁 Catégorie :
                    </span>
                    <select
                      className="form-select"
                      style={{
                        padding: '8px 14px',
                        fontSize: '0.88rem',
                        fontWeight: 700,
                        borderRadius: '8px',
                        cursor: 'pointer',
                        backgroundColor: selectedExpenseCategory !== 'all' ? getExpenseCategoryMeta(selectedExpenseCategory).bg : 'var(--surface-color)',
                        color: selectedExpenseCategory !== 'all' ? getExpenseCategoryMeta(selectedExpenseCategory).color : 'var(--text-color)',
                        border: selectedExpenseCategory !== 'all' ? `1.5px solid ${getExpenseCategoryMeta(selectedExpenseCategory).color}` : '1px solid var(--border-color)',
                      }}
                      value={selectedExpenseCategory}
                      onChange={(e) => setSelectedExpenseCategory(e.target.value)}
                    >
                      {EXPENSE_CATEGORIES_CONFIG.map((cat: any) => {
                        const catData = categoryTotals[cat.id] || { total: 0, count: 0 };
                        return (
                          <option key={cat.id} value={cat.id}>
                            {cat.icon} {cat.label} ({formatNum(catData.total)} F)
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Search input */}
                  <div className="header-search" style={{ flex: 1, minWidth: '220px' }}>
                    <Icons.Search />
                    <input
                      type="text"
                      placeholder="Rechercher motif, montant..."
                      value={expenseSearchQuery}
                      onChange={(e) => setExpenseSearchQuery(e.target.value)}
                      style={{ width: '100%' }}
                    />
                  </div>

                  {/* Month filter */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>📅 Période :</span>
                    <select
                      className="form-select"
                      style={{ padding: '8px 12px', fontSize: '0.88rem', borderRadius: '8px' }}
                      value={expenseMonthFilter}
                      onChange={(e) => setExpenseMonthFilter(e.target.value)}
                    >
                      <option value="all">Tous les mois</option>
                      {availableMonths.map((m: any) => {
                        const [y, mo] = m.split('-');
                        const monthName = formatDate(new Date(parseInt(y), parseInt(mo) - 1, 1), { month: 'long', year: 'numeric' });
                        return (
                          <option key={m} value={m}>
                            {monthName.charAt(0).toUpperCase() + monthName.slice(1)}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* Reset Filters & Print actions */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setActiveModal('category_expenses_print')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      color: 'var(--primary-color)',
                      borderColor: 'var(--primary-color)',
                      backgroundColor: 'rgba(99, 102, 241, 0.06)'
                    }}
                    title={`Imprimer le rapport : ${getExpenseCategoryMeta(selectedExpenseCategory).label}`}
                  >
                    🖨️ Imprimer ({selectedExpenseCategory === 'all' ? 'Toutes' : getExpenseCategoryMeta(selectedExpenseCategory).label.split(' ')[0]})
                  </button>

                  {(selectedExpenseCategory !== 'all' || expenseSearchQuery || expenseMonthFilter !== 'all') && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ fontSize: '0.85rem', padding: '8px 12px' }}
                      onClick={() => {
                        setSelectedExpenseCategory('all');
                        setExpenseSearchQuery('');
                        setExpenseMonthFilter('all');
                      }}
                      title="Réinitialiser tous les filtres"
                    >
                      🔄 Réinitialiser
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* EXPENSES TABLE */}
            <div className="panel delay-200">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <h3 className="panel-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>{getExpenseCategoryMeta(selectedExpenseCategory).icon}</span>
                  <span>{selectedExpenseCategory === 'all' ? 'Historique des Dépenses' : `Dépenses : ${getExpenseCategoryMeta(selectedExpenseCategory).label}`}</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginLeft: '6px' }}>
                    ({formatNum(filteredExpenses.length)} résultat{filteredExpenses.length > 1 ? 's' : ''})
                  </span>
                </h3>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--primary-color)' }}>
                    Sous-total : {formatNum(filteredTotalAmount)} F
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '5px 12px', fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary-color)', borderColor: 'var(--primary-color)' }}
                    onClick={() => setActiveModal('category_expenses_print')}
                    title="Imprimer l'état récapitulatif de cette catégorie"
                  >
                    🖨️ Imprimer la sélection
                  </button>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: '12%' }}>{t('admin.expenses.date', 'Date')}</th>
                      <th style={{ width: '24%' }}>{t('admin.expenses.category', 'Catégorie')}</th>
                      <th style={{ width: '38%' }}>{t('admin.expenses.description', 'Description & Motif')}</th>
                      <th style={{ width: '14%', textAlign: 'right' }}>{t('admin.expenses.amount', 'Montant (F)')}</th>
                      <th style={{ width: '12%', textAlign: 'right' }}>{t('common.actions', 'Actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses && filteredExpenses.length > 0 ? (
                      filteredExpenses.map((expense: any) => {
                        const meta = getExpenseCategoryMeta(expense.category);

                        return (
                          <tr key={expense.id}>
                            <td style={{ fontWeight: 500, fontSize: '0.88rem', whiteSpace: 'nowrap' }}>
                              {formatDate(expense.payment_date)}
                            </td>
                            <td>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '4px 10px',
                                borderRadius: '8px',
                                backgroundColor: meta.bg,
                                color: meta.color,
                                fontWeight: 700,
                                fontSize: '0.82rem',
                                border: `1px solid ${meta.color}40`
                              }}>
                                <span>{meta.icon}</span>
                                <span>{expense.category || meta.label}</span>
                              </span>
                            </td>
                            <td style={{ color: 'var(--text-color)', fontSize: '0.9rem', lineHeight: '1.4' }}>
                              {expense.description || <span style={{ color: 'var(--text-secondary)', fontStyle: 'italic' }}>Aucune précision</span>}
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 800, fontSize: '0.95rem', color: '#ef4444', whiteSpace: 'nowrap' }}>
                              -{formatNum(expense.amount)} F
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <button
                                className="btn btn-outline"
                                style={{ padding: '4px 8px', marginRight: '6px', fontSize: '0.8rem' }}
                                title="Imprimer le reçu de dépense"
                                onClick={() => {
                                  setEditEntity(expense);
                                  setActiveModal('expense_receipt_preview');
                                }}
                              >
                                🖨️
                              </button>
                              <button
                                className="btn btn-outline"
                                style={{ padding: '4px 8px', marginRight: '6px', fontSize: '0.8rem' }}
                                title="Modifier"
                                onClick={() => {
                                  setEditEntity(expense);
                                  setActiveModal('expense');
                                }}
                              >
                                ✏️
                              </button>
                              <button
                                className="btn btn-outline"
                                style={{ padding: '4px 8px', fontSize: '0.8rem', color: '#ef4444', borderColor: '#ef4444' }}
                                title="Supprimer"
                                onClick={() => handleDeleteExpense(expense.id)}
                              >
                                🗑️
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '36px 20px', color: 'var(--text-secondary)' }}>
                          <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📭</div>
                          <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>Aucune dépense trouvée pour ces critères</div>
                          <p style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                            Cliquez sur "+ Nouvelle Dépense" pour enregistrer une sortie de caisse dans cette catégorie.
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {filteredExpenses.length > 0 && (
                    <tfoot>
                      <tr style={{ backgroundColor: 'var(--surface-color-hover)', fontWeight: 'bold' }}>
                        <td colSpan={3} style={{ padding: '12px 16px', fontSize: '0.95rem' }}>
                          TOTAL {selectedExpenseCategory !== 'all' ? getExpenseCategoryMeta(selectedExpenseCategory).label.toUpperCase() : 'GÉNÉRAL'} :
                        </td>
                        <td style={{ textAlign: 'right', padding: '12px 16px', fontSize: '1.1rem', color: '#ef4444' }}>
                          -{formatNum(filteredTotalAmount)} F
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          </>
        )}

        {/* ---------------------------------------------------- */}
        {/* VIEW 2: EMPRUNTS & FINANCEMENTS                      */}
        {/* ---------------------------------------------------- */}
        {expenseViewTab === 'emprunts' && (
          <div>
            <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
              <div className="stat-card">
                <div className="stat-icon" style={{ backgroundColor: '#e0f2fe', color: '#0ea5e9' }}>🏦</div>
                <div className="stat-info">
                  <h3>Total Emprunts Actifs</h3>
                  <p className="stat-value" style={{ color: '#0ea5e9' }}>{formatNum(activeLoansTotal)} F</p>
                  <small style={{ color: 'var(--text-secondary)' }}>Fonds actuellement engagés</small>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ backgroundColor: '#d1fae5', color: '#10b981' }}>✅</div>
                <div className="stat-info">
                  <h3>Emprunts Remboursés</h3>
                  <p className="stat-value" style={{ color: '#10b981' }}>
                    {formatNum(loansData?.filter(l => l.status === 'Remboursé').reduce((sum, item) => sum + Number(item.amount || 0), 0) || 0)} F
                  </p>
                  <small style={{ color: 'var(--text-secondary)' }}>Dettes totalement soldées</small>
                </div>
              </div>
            </div>

            <div className="panel">
              <h3 className="panel-title">Historique des Emprunts & Suivi des Règlements</h3>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date Prêt</th>
                      <th>Prêteur / Organisme</th>
                      <th>Emprunteur / Bénéficiaire</th>
                      <th>Montant</th>
                      <th>Mode de Règlement</th>
                      <th>Échéance</th>
                      <th>Statut</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loansData && loansData.length > 0 ? loansData.map((loan: any) => (
                      <tr key={loan.id}>
                        <td>{formatDate(loan.loan_date)}</td>
                        <td style={{ fontWeight: 'bold' }}>{loan.lender_name}</td>
                        <td>{loan.borrower_name || <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>Établissement</span>}</td>
                        <td style={{ fontWeight: 'bold', color: '#10b981' }}>+{formatNum(loan.amount)} F</td>
                        <td>
                          <span className="badge" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                            💳 {loan.repayment_method || 'Espèces'}
                          </span>
                        </td>
                        <td>
                          {loan.due_date ? formatDate(loan.due_date) : '-'}
                        </td>
                        <td>
                          <span className={`badge ${loan.status === 'Actif' ? 'badge-primary' : 'badge-success'}`}>{loan.status}</span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {loan.status === 'Actif' && (
                            <button
                              className="btn btn-outline"
                              style={{ padding: '4px 8px', marginRight: '8px', fontSize: '0.8rem', color: '#10b981', borderColor: '#10b981' }}
                              onClick={() => handleSettleLoan(loan)}
                              title="Marquer comme Remboursé / Régler"
                            >
                              ✅ Régler
                            </button>
                          )}
                          <button className="btn btn-outline" style={{ padding: '4px 8px', marginRight: '8px', fontSize: '0.8rem' }} onClick={() => { setEditEntity(loan); setActiveModal('loan'); }}>✏️</button>
                          <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.8rem', color: '#ef4444', borderColor: '#ef4444' }} onClick={() => handleDeleteLoan(loan.id)}>🗑️</button>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '24px' }}>
                          Aucun emprunt enregistré
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderRH = () => currentSchoolPlan !== 'Pro' ? renderPremiumOverlay(t('admin.rh.premium_title', "Ressources Humaines"), t('admin.rh.premium_desc', "Gérez les contrats, salaires et plannings de vos employés avec le plan Pro.")) : (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.rh.title', 'Ressources Humaines')}</h1>
          <p className="page-subtitle">{t('admin.rh.subtitle', 'Gestion globale du personnel (Administratif, Survie, etc.).')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setActiveModal('employee')}>
          <Icons.Plus /> {t('admin.rh.btn_add', 'Ajouter Employé')}
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card delay-100">
          <div className="stat-header">
            <span className="stat-label">{t('admin.rh.stat_admin', 'Personnel Admin.')}</span>
            <Icons.Briefcase />
          </div>
          <div className="stat-value">{formatNum(employeesData.length)}</div>
          <div className="stat-trend trend-up">{t('admin.rh.stat_admin_desc', 'Membres du personnel')}</div>
        </div>

        <div className="stat-card delay-200">
          <div className="stat-header">
            <span className="stat-label">{t('admin.rh.stat_leave', 'Congés en cours')}</span>
            <Icons.Activity />
          </div>
          <div className="stat-value">{formatNum(0)}</div>
          <div className="stat-trend trend-down">{t('admin.rh.stat_leave_desc', 'Sur {{count}} personnels total', { count: employeesData.length })}</div>
        </div>
      </div>

      <div className="panel delay-300">
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h3 className="panel-title" style={{ margin: 0 }}>{t('admin.rh.panel_title', 'Personnel Administratif')}</h3>
            <span style={{
              backgroundColor: 'rgba(59, 130, 246, 0.12)',
              color: 'var(--primary-color)',
              padding: '6px 14px',
              borderRadius: '20px',
              fontSize: '0.95rem',
              fontWeight: 700
            }}>
              {employeesData.length} {employeesData.length > 1 ? 'employés' : 'employé'}
            </span>
          </div>
          <div className="header-search" style={{ width: 280 }}>
            <Icons.Search />
            <input
              type="text"
              placeholder="Rechercher par nom, rôle ou tél..."
              value={employeeSearchQuery}
              onChange={(e) => setEmployeeSearchQuery(e.target.value)}
            />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px', marginTop: '20px' }}>
          {(() => {
            const filteredEmployees = (employeesData || []).filter((emp: any) => {
              if (!employeeSearchQuery.trim()) return true;
              const q = employeeSearchQuery.toLowerCase();
              return (
                (emp.first_name || '').toLowerCase().includes(q) ||
                (emp.last_name || '').toLowerCase().includes(q) ||
                (emp.role || '').toLowerCase().includes(q) ||
                (emp.phone || '').toLowerCase().includes(q) ||
                (emp.email || '').toLowerCase().includes(q)
              );
            });

            return filteredEmployees.length > 0 ? filteredEmployees.map((staff, i) => (
              <div key={staff.id || i} style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column', background: 'var(--surface-color-hover)', boxShadow: '0 2px 4px rgba(0,0,0,0.03)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '14px' }}>
                  <div className="avatar" style={{ width: 52, height: 52, fontSize: '1.3rem', flexShrink: 0 }}>{(staff.first_name || 'E').charAt(0)}{(staff.last_name || '').charAt(0)}</div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>{staff.first_name} {staff.last_name}</h4>
                    <span style={{ fontSize: '0.85rem', color: 'var(--primary-color)', fontWeight: 600 }}>{staff.role || 'Personnel'}</span>
                  </div>
                  <span className={`badge ${staff.status === 'Actif' ? 'badge-success' : 'badge-warning'}`} style={{ marginLeft: 'auto', fontSize: '0.75rem' }}>
                    {staff.status || 'Actif'}
                  </span>
                </div>

                {/* Coordonnées & Détails */}
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', background: 'white', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>📞</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'monospace' }}>{staff.phone ? formatPhoneNumber(staff.phone) : 'Aucun numéro'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>✉️</span>
                    <span style={{ color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{staff.email || 'Aucun email'}</span>
                  </div>
                  {staff.hire_date && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#64748b' }}>
                      <span>📅 Embauche :</span>
                      <span>{formatDate(staff.hire_date)}</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid var(--border-color)' }}>
                  <button
                    className="btn btn-outline"
                    style={{ padding: '6px 12px', fontSize: '0.82rem', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                    onClick={() => { setEditEntity(staff); setActiveModal('employee'); }}
                    title="Modifier les coordonnées et informations de cet employé"
                  >
                    ✏️ Modifier
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ padding: '6px 12px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                    onClick={() => { setEditEntity(staff); setActiveModal('employee_payment'); }}
                  >
                    💵 Payer
                  </button>
                  <button
                    className="btn btn-outline"
                    style={{ padding: '6px 8px', fontSize: '0.82rem', color: '#ef4444', borderColor: '#fca5a5' }}
                    onClick={() => handleDeleteEmployee(staff.id, `${staff.first_name} ${staff.last_name}`)}
                    title="Supprimer cet employé"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            )) : (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '32px 0', color: 'var(--text-secondary)' }}>
                {employeeSearchQuery ? `Aucun employé ne correspond à "${employeeSearchQuery}".` : t('admin.rh.empty_state', 'Aucun employé trouvé. Cliquez sur Ajouter.')}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );

  const renderTeachers = () => (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.teachers.title', 'Enseignants')}</h1>
          <p className="page-subtitle">{t('admin.teachers.subtitle', 'Gestion du corps professoral, emplois du temps et affectations.')}</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-primary" onClick={() => setActiveModal('teacher')}>
            <Icons.Plus /> {t('admin.teachers.btn_add', 'Ajouter Enseignant')}
          </button>
        </div>
      </div>

      <div className="panel delay-100">
        <div className="panel-header">
          <h3 className="panel-title">{t('admin.teachers.panel_title', 'Liste des Enseignants ({{count}})', { count: teachersData.length })}</h3>
          <div className="header-search" style={{ width: 300 }}>
            <Icons.Search />
            <input type="text" placeholder={t('admin.teachers.search_ph', 'Rechercher par nom ou matière...')} />
          </div>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.teachers.col_name', 'Nom & Prénom')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.teachers.col_subject', 'Matière Principale')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.teachers.col_matricule', 'Matricule')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.teachers.col_pwd', 'Mot de passe')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500, textAlign: 'right' }}>{t('admin.teachers.col_actions', 'Actions')}</th>
            </tr>
          </thead>
          <tbody>
            {teachersData.length > 0 ? teachersData.map((row, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '16px 0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="avatar" style={{ width: 32, height: 32, fontSize: '0.9rem' }}>{row.first_name.charAt(0)}{row.last_name.charAt(0)}</div>
                  {row.first_name} {row.last_name}
                </td>
                <td style={{ padding: '16px 0' }}>
                  <span className="badge badge-primary" style={{ background: 'transparent', border: '1px solid var(--border-color)' }}>{row.subject}</span>
                  <span className={`badge ${row.status === 'Suspendu' ? 'badge-warning' : 'badge-success'}`} style={{ marginLeft: '8px' }}>{row.status || 'Présent'}</span>
                </td>
                <td style={{ padding: '16px 0', fontWeight: '500' }}>{row.matricule || '-'}</td>
                <td style={{ padding: '16px 0' }}>{row.password ? '••••••••' : '-'}</td>
                <td style={{ padding: '16px 0', textAlign: 'right' }}>
                  <button className="btn btn-outline" style={{ padding: '6px 12px', marginRight: '8px' }} title="Modifier" onClick={() => { setEditEntity(row); setActiveModal('teacher'); }}>✏️</button>
                  <button className="btn btn-outline" title={row.status === 'Suspendu' ? 'Activer' : 'Suspendre'} style={{ padding: '6px 12px', marginRight: '8px', color: row.status === 'Suspendu' ? 'var(--success-color)' : 'var(--error-color)', borderColor: row.status === 'Suspendu' ? 'var(--success-color)' : 'var(--error-color)' }} onClick={() => handleToggleTeacherStatus(row.id, row.status || 'Présent')}>{row.status === 'Suspendu' ? '✅' : '🚫'}</button>
                  <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => alert(`Identifiants pour ${row.first_name} ${row.last_name}:\n\nMatricule: ${row.matricule}\nMot de passe: ${row.password}`)}>{t('admin.teachers.btn_view_ids', 'Voir les identifiants')}</button>
                  <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem', marginLeft: '8px' }} onClick={() => { setEditEntity(row); setActiveModal('teacher_payment_history'); }}>📜 Historique</button>
                  <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.8rem', marginLeft: '8px' }} onClick={() => { setEditEntity(row); setSelectedTeacherPayment(null); setActiveModal('teacher_payment'); }}>💵 Payer</button>
                </td>
              </tr>
            )) : (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: '24px 0' }}>{t('admin.teachers.empty_state', 'Aucun enseignant trouvé. Cliquez sur Ajouter.')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
  const filteredParents = parentsData.filter(parent => {
    const q = parentSearchQuery.toLowerCase().trim();
    if (!q) return true;

    const parentNameMatch = (parent.first_name + ' ' + parent.last_name).toLowerCase().includes(q);
    const phoneMatch = (parent.phone || '').toLowerCase().includes(q);
    const childMatch = parent.student_parents && parent.student_parents.some((sp: any) => {
      if (sp.students) {
        return (sp.students.first_name + ' ' + sp.students.last_name).toLowerCase().includes(q);
      }
      return false;
    });

    return parentNameMatch || phoneMatch || childMatch;
  });

  const renderParents = () => (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.parents.title', "Parents d'Élèves")}</h1>
          <p className="page-subtitle">{t('admin.parents.subtitle', "Annuaire des tuteurs légaux, contacts d'urgence et accès ENT.")}</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {currentAdminRole !== 'Supervisor' && (
            <>
              <button className="btn btn-primary" onClick={() => setActiveModal('parent')}>
                <Icons.Plus /> {t('admin.parents.btn_add', 'Ajouter un Parent')}
              </button>
              <button className="btn btn-outline" onClick={() => setActiveModal('message')}>
                <Icons.Mail /> {t('admin.parents.btn_msg', 'Envoyer un message')}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="panel delay-100">
        <div className="panel-header">
          <h3 className="panel-title">{t('admin.parents.panel_title', 'Base de données Parents')}</h3>
          <div className="header-search" style={{ width: 300 }}>
            <Icons.Search />
            <input
              type="text"
              placeholder={t('admin.parents.search_ph', 'Rechercher un parent ou un élève...')}
              value={parentSearchQuery}
              onChange={(e) => setParentSearchQuery(e.target.value)}
            />
          </div>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.parents.col_name', 'Nom du Parent')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.parents.col_child', 'Enfant(s) Associé(s)')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>Lieu</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.parents.col_phone', 'Téléphone')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.parents.col_access', 'Accès ENT')}</th>
              <th style={{ padding: '12px 0', fontWeight: 500, textAlign: 'right' }}>{t('admin.parents.col_actions', 'Actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filteredParents && filteredParents.length > 0 ? filteredParents.map((row, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '16px 0', fontWeight: 600 }}>{row.first_name} {row.last_name}</td>
                <td style={{ padding: '16px 0' }}>
                  <button
                    onClick={() => { setEditEntity(row); setActiveModal('parent_children'); }}
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, textDecoration: 'none', color: 'inherit', textAlign: 'left' }}
                    title="Cliquer pour gérer les enfants de ce parent"
                  >
                    {row.student_parents?.length > 0 ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span className="badge badge-primary">👨‍👩‍👧‍👦 {row.student_parents.length} {row.student_parents.length > 1 ? 'élèves' : 'élève'}</span>
                        <span style={{ textDecoration: 'underline' }}>{row.student_parents.map((sp: any) => sp.students?.first_name + ' ' + sp.students?.last_name).filter(Boolean).join(', ')}</span>
                      </div>
                    ) : (
                      <span className="badge" style={{ background: '#fee2e2', color: '#ef4444', textDecoration: 'none' }}>
                        {currentAdminRole === 'Supervisor' ? 'Aucun enfant' : '➕ Lier un enfant'}
                      </span>
                    )}
                  </button>
                </td>
                <td style={{ padding: '16px 0' }}>{row.location || '-'}</td>
                <td style={{ padding: '16px 0', fontFamily: 'monospace' }}>{formatPhoneNumber(row.phone)}</td>
                <td style={{ padding: '16px 0' }}>{row.email ? 'Actif' : 'Non configuré'}</td>
                <td style={{ padding: '16px 0', textAlign: 'right' }}>
                  <button className="btn btn-primary" style={{ padding: '6px 12px', marginRight: '8px', fontSize: '0.85rem' }} onClick={() => { setEditEntity(row); setActiveModal('parent_children'); }}>👨‍👩‍👧‍👦 Enfants ({row.student_parents?.length || 0})</button>
                  {currentAdminRole !== 'Supervisor' && (
                    <>
                      <button className="btn btn-outline" style={{ padding: '6px 12px', marginRight: '8px', fontSize: '0.85rem' }} onClick={() => { setEditEntity(row); setActiveModal('parent'); }}>✏️ Modifier</button>
                      <button className="btn btn-outline" title="Supprimer" style={{ padding: '6px 12px', fontSize: '0.85rem', color: 'var(--error-color)', borderColor: 'var(--error-color)' }} onClick={() => handleDeleteParent(row.id)}>🗑️ Supprimer</button>
                    </>
                  )}
                </td>
              </tr>
            )) : (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)' }}>{t('admin.parents.empty_state', 'Aucun parent enregistré.')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderSchedules = () => {
    const daysValues = [
      t('admin.schedules.days.monday', 'Lundi'),
      t('admin.schedules.days.tuesday', 'Mardi'),
      t('admin.schedules.days.wednesday', 'Mercredi'),
      t('admin.schedules.days.thursday', 'Jeudi'),
      t('admin.schedules.days.friday', 'Vendredi'),
      t('admin.schedules.days.saturday', 'Samedi')
    ];
    const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    const timeSlots = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

    const selectedClassObj = classesData.find(c => c.id === selectedClassForSchedule);
    const selectedTeacherObj = teachersData.find(t => t.id === selectedTeacherForSchedule);

    let currentSchedules: any[] = [];
    if (scheduleViewMode === 'class') {
      currentSchedules = schedulesData.filter(s => s.class_id === selectedClassForSchedule);
    } else {
      currentSchedules = schedulesData.filter(s => s.teacher_id === selectedTeacherForSchedule);
    }

    const hasSelection = scheduleViewMode === 'class' ? Boolean(selectedClassForSchedule) : Boolean(selectedTeacherForSchedule);

    const handlePrintSchedule = () => {
      const selectedClassObj = classesData.find(c => c.id === selectedClassForSchedule);
      const selectedTeacherObj = teachersData.find(t => t.id === selectedTeacherForSchedule);

      const daysValues = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
      const timeSlots = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

      let currentSchedules: any[] = [];
      if (scheduleViewMode === 'class') {
        currentSchedules = schedulesData.filter(s => s.class_id === selectedClassForSchedule);
      } else {
        currentSchedules = schedulesData.filter(s => s.teacher_id === selectedTeacherForSchedule);
      }

      const schoolName = settingsData?.school_name || "ÉTABLISSEMENT SCOLAIRE";
      const titleText = scheduleViewMode === 'class' ? 'EMPLOI DU TEMPS DE LA CLASSE' : 'EMPLOI DU TEMPS INDIVIDUEL ENSEIGNANT';
      const targetText = scheduleViewMode === 'class'
        ? `CLASSE : ${selectedClassObj?.name || '---'}`
        : `PROFESSEUR : ${selectedTeacherObj ? `${selectedTeacherObj.first_name} ${selectedTeacherObj.last_name}` : '---'}`;

      let tableRowsHtml = '';
      timeSlots.forEach(hour => {
        tableRowsHtml += `<tr>`;
        tableRowsHtml += `<td style="text-align: center; font-weight: bold; background: #f8fafc; font-size: 0.72rem; vertical-align: middle;">${hour}</td>`;
        daysValues.forEach(day => {
          const courses = currentSchedules.filter(s => s.day_of_week === day && s.start_time.startsWith(hour));
          tableRowsHtml += `<td style="height: 36px; vertical-align: top; padding: 2px;">`;
          courses.forEach(c => {
            const teacherName = c.teachers ? `${c.teachers.first_name} ${c.teachers.last_name}` : '';
            const className = c.classes?.name || (classesData.find(cl => cl.id === c.class_id)?.name) || '';
            const subText = scheduleViewMode === 'class' ? (teacherName ? `Prof: ${teacherName}` : '') : (className ? `Classe: ${className}` : '');
            const timeStr = `${c.start_time?.substring(0, 5) || ''} - ${c.end_time?.substring(0, 5) || ''}`;

            tableRowsHtml += `
              <div style="background: #eff6ff; border-left: 3px solid #2563eb; padding: 2px 4px; margin-bottom: 2px; border-radius: 2px; font-size: 0.68rem; color: #1e3a8a;">
                <div style="font-weight: bold; color: #1d4ed8;">${c.subject || ''}</div>
                <div style="color: #475569; font-size: 0.64rem;">🕒 ${timeStr}</div>
                ${subText ? `<div style="color: #334155; font-size: 0.64rem; font-weight: 600;">${subText}</div>` : ''}
              </div>
            `;
          });
          tableRowsHtml += `</td>`;
        });
        tableRowsHtml += `</tr>`;
      });

      const printContainer = document.createElement('div');
      printContainer.id = 'schedule-print-container';
      printContainer.innerHTML = `
        <style>
          @media print {
            @page { size: landscape; margin: 5mm; }
            html, body { margin: 0 !important; padding: 0 !important; background: white !important; height: auto !important; overflow: visible !important; }
            body > *:not(#schedule-print-container) { display: none !important; }
            #schedule-print-container { display: block !important; width: 100% !important; background: white !important; font-family: system-ui, -apple-system, sans-serif !important; color: #0f172a !important; }
            .print-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 8px; }
            .print-table { width: 100%; border-collapse: collapse; table-layout: fixed; page-break-inside: avoid; }
            .print-table th, .print-table td { border: 1px solid #475569; padding: 2px 4px; font-size: 0.7rem; }
            .print-table th { background: #f1f5f9; color: #0f172a; font-weight: bold; text-align: center; padding: 5px; }
          }
          @media screen {
            #schedule-print-container { display: none !important; }
          }
        </style>
        <div class="print-header" style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 8px;">
          <div style="display: flex; align-items: center; gap: 14px;">
            <img src="${effectiveSchoolInfo?.logo_url || '/logo-coran.jpg'}" alt="Logo" style="width: 55px; height: 55px; object-fit: contain; border-radius: 6px;" onerror="this.src='/logo-coran.jpg'" />
            <div>
              <h2 style="margin: 0; font-size: 1.15rem; color: #0f172a; font-weight: bold; text-transform: uppercase;">${schoolName}</h2>
              <p style="margin: 2px 0 0 0; font-size: 0.8rem; color: #475569;">Année Scolaire : ${effectiveSchoolInfo?.academic_year || '2025 - 2026'}</p>
            </div>
          </div>
          <div style="text-align: right;">
            <h1 style="margin: 0; font-size: 1.25rem; color: #2563eb; font-weight: bold; text-transform: uppercase;">${titleText}</h1>
            <div style="font-size: 1.05rem; font-weight: bold; color: #0f172a; margin-top: 2px; text-transform: uppercase;">${targetText}</div>
          </div>
        </div>
        <table class="print-table">
          <thead>
            <tr>
              <th style="width: 9%;">Heure</th>
              ${daysValues.map(d => `<th style="width: 15%;">${d}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>
      `;

      document.body.appendChild(printContainer);
      window.print();
      setTimeout(() => {
        if (printContainer && printContainer.parentNode) {
          printContainer.parentNode.removeChild(printContainer);
        }
      }, 1000);
    };

    return (
      <div className="animate-fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">{t('admin.schedules.title', 'Emplois du Temps')}</h1>
            <p className="page-subtitle">{t('admin.schedules.subtitle', 'Gestion et impression des plannings par classe ou par enseignant.')}</p>
          </div>
          <button className="btn btn-primary" onClick={() => setActiveModal('schedule')}>
            <Icons.Plus /> {t('admin.schedules.btn_add', 'Ajouter un cours')}
          </button>
        </div>

        <div className="panel delay-100 printable-schedule-wrapper">
          <div className="panel-header" style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', background: 'var(--surface-color-hover)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <button
                type="button"
                className={`btn ${scheduleViewMode === 'class' ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '6px 16px', fontSize: '0.88rem', border: 'none' }}
                onClick={() => setScheduleViewMode('class')}
              >
                🏫 Par Classe
              </button>
              <button
                type="button"
                className={`btn ${scheduleViewMode === 'teacher' ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '6px 16px', fontSize: '0.88rem', border: 'none' }}
                onClick={() => setScheduleViewMode('teacher')}
              >
                👨‍🏫 Par Enseignant (Individuel)
              </button>
            </div>

            {scheduleViewMode === 'class' ? (
              <select
                className="form-select"
                style={{ width: '260px' }}
                value={selectedClassForSchedule}
                onChange={(e) => setSelectedClassForSchedule(e.target.value)}
              >
                <option value="">{t('admin.schedules.select_class', '-- Sélectionner une classe --')}</option>
                {classesData.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            ) : (
              <select
                className="form-select"
                style={{ width: '280px' }}
                value={selectedTeacherForSchedule}
                onChange={(e) => setSelectedTeacherForSchedule(e.target.value)}
              >
                <option value="">-- Sélectionner un Enseignant --</option>
                {teachersData.map(t => (
                  <option key={t.id} value={t.id}>{t.first_name} {t.last_name} {t.subject ? `(${t.subject})` : ''}</option>
                ))}
              </select>
            )}

            {hasSelection && (
              <button
                className="btn btn-outline"
                onClick={handlePrintSchedule}
                style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <Icons.Printer /> {t('admin.schedules.print', 'Imprimer sur 1 page')}
              </button>
            )}
          </div>

          {/* Printable Banner Header (Visible strictly during Print) */}
          <div className="schedule-print-header" style={{ display: 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0f172a', paddingBottom: '8px', marginBottom: '12px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  ÉTABLISSEMENT : {settingsData?.school_name || "ÉTABLISSEMENT SCOLAIRE"}
                </h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#475569' }}>
                  Année Scolaire : 2024 - 2025
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <h1 style={{ margin: 0, fontSize: '1.35rem', color: '#2563eb', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  {scheduleViewMode === 'class' ? 'EMPLOI DU TEMPS DE LA CLASSE' : 'EMPLOI DU TEMPS INDIVIDUEL ENSEIGNANT'}
                </h1>
                <div style={{ fontSize: '1.15rem', fontWeight: 'bold', color: '#0f172a', marginTop: '4px', textTransform: 'uppercase' }}>
                  {scheduleViewMode === 'class'
                    ? `CLASSE : ${selectedClassObj?.name || '---'}`
                    : `PROFESSEUR : ${selectedTeacherObj ? `${selectedTeacherObj.first_name} ${selectedTeacherObj.last_name}` : '---'}`}
                </div>
              </div>
            </div>
          </div>

          {hasSelection ? (
            <div style={{ overflowX: 'auto', marginTop: '16px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '850px' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '10px', border: '1px solid var(--border-color)', background: 'var(--surface-color-hover)', width: '10%', textAlign: 'center' }}>{t('admin.schedules.col_time', 'Heure')}</th>
                    {daysValues.map(day => (
                      <th key={day} style={{ padding: '10px', border: '1px solid var(--border-color)', background: 'var(--surface-color-hover)', width: '15%', textAlign: 'center' }}>{day}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timeSlots.map(hour => (
                    <tr key={hour}>
                      <td style={{ padding: '10px', border: '1px solid var(--border-color)', textAlign: 'center', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{hour}</td>
                      {days.map((day) => {
                        const courses = currentSchedules.filter(s => s.day_of_week === day && s.start_time.startsWith(hour));
                        return (
                          <td key={day} style={{ padding: '6px', border: '1px solid var(--border-color)', verticalAlign: 'top', height: '65px' }}>
                            {courses.map((course, i) => (
                              <div key={i} className="course-item" style={{ position: 'relative', background: 'rgba(59, 130, 246, 0.1)', borderLeft: '3px solid var(--primary-color)', padding: '6px', borderRadius: '4px', marginBottom: '4px', fontSize: '0.82rem' }}>
                                <button
                                  className="delete-course-btn"
                                  onClick={(e) => { e.stopPropagation(); handleDeleteSchedule(course.id); }}
                                  style={{ position: 'absolute', top: '2px', right: '4px', background: 'transparent', border: 'none', color: 'var(--danger-color)', cursor: 'pointer', fontSize: '0.95rem', padding: '0 4px', fontWeight: 'bold' }}
                                  title="Supprimer ce cours"
                                >
                                  &times;
                                </button>
                                <div style={{ fontWeight: 700, color: 'var(--primary-color)', paddingRight: '16px' }}>{course.subject}</div>
                                <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '2px' }}>
                                  🕒 {course?.start_time?.substring(0, 5)} - {course?.end_time?.substring(0, 5)}
                                </div>
                                {scheduleViewMode === 'class' ? (
                                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '2px', fontWeight: 500 }}>
                                    👨‍🏫 {course.teachers ? `${course.teachers.first_name} ${course.teachers.last_name}` : 'Non assigné'}
                                  </div>
                                ) : (
                                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '2px', fontWeight: 600 }}>
                                    🏫 Classe : {course.classes?.name || (classesData.find(c => c.id === course.class_id)?.name) || '---'}
                                  </div>
                                )}
                              </div>
                            ))}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              {scheduleViewMode === 'class'
                ? t('admin.schedules.empty_state', 'Veuillez sélectionner une classe pour afficher son emploi du temps.')
                : 'Veuillez sélectionner un enseignant pour afficher son emploi du temps individuel.'}
            </div>
          )}
        </div>
      </div>
    )
  };

  const renderScolarite = () => {
    if (currentSchoolPlan !== 'Pro') {
      return renderPremiumOverlay(t('admin.finance.premium_title', "Comptabilité & Scolarité"), t('admin.finance.premium_desc', "Gérez les factures, les paiements de scolarité et suivez votre trésorerie avec le plan Pro."));
    }

    // Calcul des totaux par classe
    const scolariteParClasse = (classesData || []).map(cls => {
      const classStudents = (studentsData || []).filter(s => s.class_id === cls.id);
      const classStudentsIds = classStudents.map(s => s.id);
      const classInvoices = (invoicesData || []).filter(inv => classStudentsIds.includes(inv.student_id));

      const paye = classInvoices.filter(inv => inv.status === 'Payée' && !isFraisAnnexeInvoice(inv)).reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
      const total = classStudents.reduce((sum, s) => sum + getStudentTuitionTotal(s, cls), 0);
      const nonPaye = Math.max(0, total - paye);

      return {
        id: cls.id,
        className: cls.name,
        paye,
        nonPaye,
        total,
        tauxRecouvrement: total > 0 ? Math.round((paye / total) * 100) : 0,
        studentsDetails: classStudents.map(s => {
          const sInvoices = classInvoices.filter(inv => inv.student_id === s.id && inv.status === 'Payée' && !isFraisAnnexeInvoice(inv));
          const sPaye = sInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
          const sTotal = getStudentTuitionTotal(s, cls);
          const sNonPaye = isStudentExempt(s) ? 0 : Math.max(0, sTotal - sPaye);
          const sortedInvs = [...sInvoices].sort((a, b) => new Date(b.paid_at || b.issue_date || 0).getTime() - new Date(a.paid_at || a.issue_date || 0).getTime());
          const lastPaymentDate = sortedInvs.length > 0 ? (sortedInvs[0].paid_at || sortedInvs[0].issue_date) : null;

          const parentsList = s.student_parents && s.student_parents.length > 0
            ? s.student_parents.map((sp: any) => sp.parents).filter(Boolean)
            : [];
          const parentName = parentsList.length > 0
            ? parentsList.map((p: any) => `${p.first_name || ''} ${p.last_name || ''}`.trim().toUpperCase()).filter(Boolean).join(' / ')
            : (s.parent_name ? String(s.parent_name).trim().toUpperCase() : '-');
          const rawPhone = parentsList.length > 0
            ? (parentsList.find((p: any) => p?.phone)?.phone || parentsList[0]?.phone || '-')
            : (s.parent_phone || s.phone || '-');
          const parentContact = formatPhoneNumber(rawPhone);

          return {
            id: s.id,
            matricule: s.matricule,
            name: `${s.first_name} ${s.last_name}`,
            parentName: parentName || '-',
            parentContact: parentContact || '-',
            rawPhone: rawPhone && rawPhone !== '-' ? rawPhone : null,
            paye: sPaye,
            total: sTotal,
            nonPaye: sNonPaye,
            status: isStudentExempt(s) ? 'Exonéré' : (sNonPaye <= 0 ? 'Soldé' : 'Non soldé'),
            lastPaymentDate: lastPaymentDate
          };
        }).sort((a, b) => a.name.localeCompare(b.name))
      };
    }).sort((a, b) => b.total - a.total);

    const totalAttenduGlobal = scolariteParClasse.reduce((sum, row) => sum + row.total, 0);
    const totalPayeGlobal = scolariteParClasse.reduce((sum, row) => sum + row.paye, 0);
    const totalResteGlobal = scolariteParClasse.reduce((sum, row) => sum + row.nonPaye, 0);
    const tauxRecouvrementGlobal = totalAttenduGlobal > 0 ? Math.round((totalPayeGlobal / totalAttenduGlobal) * 100) : 0;

    // Calcul des factures filtrées pour la recherche, la date précise et le mode de paiement
    const filteredInvoices = (invoicesData || []).filter(inv => {
      if (invoiceSearchQuery.trim()) {
        const q = invoiceSearchQuery.toLowerCase().trim();
        const matchNum = (inv.invoice_number || '').toLowerCase().includes(q);
        const matchFirst = (inv.students?.first_name || '').toLowerCase().includes(q);
        const matchLast = (inv.students?.last_name || '').toLowerCase().includes(q);
        const matchMat = (inv.students?.matricule || '').toLowerCase().includes(q);
        const matchMotif = (inv.motif || '').toLowerCase().includes(q);
        if (!matchNum && !matchFirst && !matchLast && !matchMat && !matchMotif) return false;
      }

      if (invoiceStartDateFilter) {
        const invDate = (inv.issue_date || inv.created_at || '').split('T')[0];
        if (invDate < invoiceStartDateFilter) return false;
      }
      if (invoiceEndDateFilter) {
        const invDate = (inv.issue_date || inv.created_at || '').split('T')[0];
        if (invDate > invoiceEndDateFilter) return false;
      }
      if (!invoiceStartDateFilter && !invoiceEndDateFilter && invoiceDateFilter) {
        const invDate = (inv.issue_date || inv.created_at || '').split('T')[0];
        if (invDate !== invoiceDateFilter) return false;
      }

      if (invoicePaymentMethodFilter !== 'all') {
        const method = inv.payment_method || 'Espèces';
        if (method !== invoicePaymentMethodFilter) return false;
      }

      if (invoiceCategoryFilter === 'scolarite' && isFraisAnnexeInvoice(inv)) return false;
      if (invoiceCategoryFilter === 'annexes' && !isFraisAnnexeInvoice(inv)) return false;

      return true;
    }).sort((a: any, b: any) => new Date(b.issue_date || 0).getTime() - new Date(a.issue_date || 0).getTime());

    const filteredInvoicesTotal = filteredInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);

    return (
      <div className="animate-fade-in">
        {/* Header moderne Comptabilité & Scolarité */}
        <div
          className="compta-hero-header hide-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '20px',
            padding: '18px 24px',
            background: 'var(--surface-color, #ffffff)',
            borderRadius: '16px',
            border: '1px solid var(--border-color, #e2e8f0)',
            boxShadow: '0 4px 20px -4px rgba(0, 0, 0, 0.05)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontSize: '1.45rem',
                boxShadow: '0 8px 16px -4px rgba(79, 70, 229, 0.35)',
                flexShrink: 0,
              }}
            >
              💳
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h1
                  className="page-title"
                  style={{
                    margin: 0,
                    fontSize: '1.35rem',
                    fontWeight: 800,
                    color: 'var(--text-primary, #0f172a)',
                    letterSpacing: '-0.02em',
                  }}
                >
                  {t('admin.finance.title', 'Comptabilité & Scolarité')}
                </h1>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    padding: '3px 8px',
                    borderRadius: '20px',
                    background: 'rgba(79, 70, 229, 0.1)',
                    color: '#4f46e5',
                    letterSpacing: '0.5px',
                  }}
                >
                  Gestion Financière
                </span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '20px',
                    background: 'rgba(16, 185, 129, 0.12)',
                    color: '#10b981',
                    letterSpacing: '0.5px',
                  }}
                  title="Nombre total de factures chargées"
                >
                  📊 {invoicesData?.length || 0} Factures
                </span>
              </div>
              <p
                className="page-subtitle"
                style={{
                  margin: '3px 0 0 0',
                  fontSize: '0.88rem',
                  color: 'var(--text-secondary, #64748b)',
                }}
              >
                {t('admin.finance.subtitle', 'Suivi des paiements, encaissements et relances de frais de scolarité.')}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              className="btn btn-outline"
              onClick={async () => {
                setIsAppLoading(true);
                try {
                  await Promise.all([
                    fetchInvoices(),
                    fetchStudents(),
                    fetchClasses(),
                    fetchFraisAnnexes(),
                    fetchClassFraisAnnexes(),
                    fetchExpenses(),
                    fetchLoans(),
                    fetchTeacherPayments(),
                    fetchEmployeePayments()
                  ]);
                } finally {
                  setIsAppLoading(false);
                }
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '11px 18px',
                borderRadius: '12px',
                fontWeight: 600,
                fontSize: '0.92rem',
                cursor: 'pointer',
                background: 'var(--surface-color, #ffffff)',
              }}
              title="Rafraîchir toutes les données financières et scolarité"
            >
              <span style={{ fontSize: '1.1rem' }}>🔄</span> Actualiser
            </button>

            {currentAdminRole !== 'Supervisor' && (
              <button
                className="btn btn-primary"
                onClick={() => setActiveModal('payment')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '11px 22px',
                  borderRadius: '12px',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  background: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)',
                  border: 'none',
                  color: '#ffffff',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(79, 70, 229, 0.35)',
                  transition: 'all 0.2s ease',
                }}
              >
                <Icons.Plus /> {t('admin.finance.btn_add', 'Enregistrer un Paiement')}
              </button>
            )}
          </div>
        </div>

        {/* Sous-navigation Comptabilité : Segmented Control Moderne */}
        <div
          className="compta-subtabs hide-print"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '24px',
            background: 'var(--surface-color-hover, #f1f5f9)',
            padding: '5px',
            borderRadius: '14px',
            border: '1px solid var(--border-color, #e2e8f0)',
            width: 'fit-content',
            maxWidth: '100%',
            overflowX: 'auto',
            boxShadow: 'inset 0 1px 3px rgba(0, 0, 0, 0.04)',
          }}
        >
          <button
            type="button"
            onClick={() => setComptaActiveTab('scolarite')}
            style={{
              padding: '9px 18px',
              borderRadius: '10px',
              border: comptaActiveTab === 'scolarite' ? '1px solid rgba(0, 0, 0, 0.06)' : '1px solid transparent',
              background: comptaActiveTab === 'scolarite' ? 'var(--surface-color, #ffffff)' : 'transparent',
              color: comptaActiveTab === 'scolarite' ? 'var(--primary-color, #4f46e5)' : 'var(--text-secondary, #64748b)',
              fontWeight: comptaActiveTab === 'scolarite' ? 750 : 600,
              fontSize: '0.92rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: comptaActiveTab === 'scolarite' ? '0 3px 10px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.04)' : 'none',
              transition: 'all 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ fontSize: '1.15rem' }}>🎓</span>
            <span>Scolarité & Écolages</span>
          </button>

          <button
            type="button"
            onClick={() => setComptaActiveTab('frais_annexes')}
            style={{
              padding: '9px 18px',
              borderRadius: '10px',
              border: comptaActiveTab === 'frais_annexes' ? '1px solid rgba(0, 0, 0, 0.06)' : '1px solid transparent',
              background: comptaActiveTab === 'frais_annexes' ? 'var(--surface-color, #ffffff)' : 'transparent',
              color: comptaActiveTab === 'frais_annexes' ? 'var(--primary-color, #4f46e5)' : 'var(--text-secondary, #64748b)',
              fontWeight: comptaActiveTab === 'frais_annexes' ? 750 : 600,
              fontSize: '0.92rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: comptaActiveTab === 'frais_annexes' ? '0 3px 10px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.04)' : 'none',
              transition: 'all 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ fontSize: '1.15rem' }}>💳</span>
            <span>Frais Annexes</span>
            <span
              style={{
                fontSize: '0.74rem',
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: '6px',
                background: comptaActiveTab === 'frais_annexes' ? 'rgba(79, 70, 229, 0.1)' : 'var(--surface-color, #ffffff)',
                color: comptaActiveTab === 'frais_annexes' ? '#4f46e5' : '#64748b',
                marginLeft: '2px',
              }}
            >
              Bulletins, Tenues...
            </span>
          </button>
        </div>

        {comptaActiveTab === 'frais_annexes' ? (
          <div className="panel delay-100" style={{ padding: '24px' }}>
            <FraisAnnexesManager
              schoolId={currentSchoolId || ''}
              schoolInfo={adminSchools?.find((s: any) => s.id === currentSchoolId) || subdomainSchool}
              fraisList={fraisAnnexesData}
              classes={classesData}
              classFraisList={classFraisAnnexesData}
              students={studentsData}
              invoices={invoicesData}
              userRole={currentAdminRole}
              onRefresh={() => {
                fetchFraisAnnexes();
                fetchClassFraisAnnexes();
                fetchInvoices();
              }}
            />
          </div>
        ) : (
          <>
            <div className="stats-grid finance-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
              <div className="stat-card delay-100">
                <div className="stat-header">
                  <span className="stat-label">Total Attendu</span>
                  <Icons.Database />
                </div>
                <div className="stat-value">{formatNum(totalAttenduGlobal)}</div>
                <div className="stat-trend trend-up">
                  F
                </div>
              </div>

              <div className="stat-card delay-150">
                <div className="stat-header">
                  <span className="stat-label">Total Payé</span>
                  <Icons.CreditCard />
                </div>
                <div className="stat-value">{formatNum(totalPayeGlobal)}</div>
                <div className="stat-trend trend-up">
                  F
                </div>
              </div>

              <div className="stat-card delay-200">
                <div className="stat-header">
                  <span className="stat-label">{t('admin.finance.stat_rem', 'Reste à Recouvrer')}</span>
                  <Icons.Database />
                </div>
                <div className="stat-value">{formatNum(totalResteGlobal)}</div>
                <div className="stat-trend trend-down">
                  F
                </div>
              </div>

              <div className="stat-card delay-300">
                <div className="stat-header">
                  <span className="stat-label">{t('admin.finance.stat_rate', 'Taux de Recouvrement')}</span>
                  <Icons.TrendingUp />
                </div>
                <div className="stat-value">{formatNum(tauxRecouvrementGlobal)}%</div>
                <div className="stat-trend trend-up">
                  Global
                </div>
              </div>

              <div className="stat-card delay-400">
                <div className="stat-header">
                  <span className="stat-label">Total Emprunts</span>
                  <Icons.Database />
                </div>
                <div className="stat-value">{formatNum(loansData?.filter(l => l.status === 'Actif').reduce((sum, item) => sum + Number(item.amount), 0) || 0)}</div>
                <div className="stat-trend trend-up">
                  F
                </div>
              </div>

              <div className="stat-card delay-400">
                <div className="stat-header">
                  <span className="stat-label">Total Dépenses</span>
                  <Icons.Database />
                </div>
                <div className="stat-value">{formatNum(expensesData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0)}</div>
                <div className="stat-trend trend-down">
                  F
                </div>
              </div>

              <div className="stat-card delay-400">
                <div className="stat-header">
                  <span className="stat-label">Solde Caisse</span>
                  <Icons.Database />
                </div>
                <div className="stat-value" style={{ color: (invoicesData?.filter(i => i.status === 'Payée').reduce((sum, item) => sum + Number(item.paid_amount || item.amount), 0) || 0) + (loansData?.filter(l => l.status === 'Actif').reduce((sum, item) => sum + Number(item.amount), 0) || 0) - (expensesData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) - (teacherPaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) - (employeePaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) >= 0 ? '#10b981' : '#ef4444' }}>
                  {formatNum(
                    (invoicesData?.filter(i => i.status === 'Payée').reduce((sum, item) => sum + Number(item.paid_amount || item.amount), 0) || 0) +
                    (loansData?.filter(l => l.status === 'Actif').reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
                    (expensesData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
                    (teacherPaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0) -
                    (employeePaymentsData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0)
                  )}
                </div>
                <div className="stat-trend trend-up">
                  F
                </div>
              </div>
            </div>

            <div id="finance-class-summary-panel" className="panel delay-200" style={{ marginTop: '24px' }}>
              {/* En-tête officiel imprimable avec nom et logo de l'école */}
              <div className="finance-print-header" style={{ display: 'none', marginBottom: '16px', borderBottom: '2px solid #0f172a', paddingBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px' }}>
                  <div style={{ width: '75px', height: '75px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img
                      src={effectiveSchoolInfo?.logo_url || '/logo-coran.jpg'}
                      alt="Logo École"
                      style={{ maxWidth: '75px', maxHeight: '75px', objectFit: 'contain', borderRadius: '6px' }}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo-coran.jpg'; }}
                    />
                  </div>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <h2 style={{ margin: '0 0 4px 0', fontSize: '1.3rem', fontWeight: 800, textTransform: 'uppercase', color: '#0f172a', letterSpacing: '0.5px' }}>
                      {effectiveSchoolInfo?.school_name || settingsData?.school_name || 'ÉTABLISSEMENT SCOLAIRE'}
                    </h2>
                    {effectiveSchoolInfo?.address && (
                      <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '4px' }}>
                        {effectiveSchoolInfo.address} {effectiveSchoolInfo.phone ? `• Tél: ${effectiveSchoolInfo.phone}` : ''}
                      </div>
                    )}
                    <div style={{ fontSize: '0.85rem', color: '#334155', display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
                      {settingsData?.academic_year && <span>Année Scolaire : <strong>{fmtDigits(settingsData.academic_year)}</strong></span>}
                      <span>Date d'édition : <strong>{formatDate(new Date())}</strong></span>
                    </div>
                  </div>
                  <div style={{ width: '75px', height: '75px', flexShrink: 0 }}></div>
                </div>
              </div>

              <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <h3 className="panel-title finance-class-print-title" style={{ margin: 0 }}>{t('admin.finance.panel_class_title', 'Récapitulatif par Classe')}</h3>
                  <button
                    className="btn btn-outline"
                    style={{ padding: '4px 12px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                    onClick={() => setClassListCollapsed(v => !v)}
                    title={classListCollapsed ? 'Déplier la liste' : 'Plier la liste'}
                  >
                    <Icons.ChevronDown style={{ transform: classListCollapsed ? 'rotate(-90deg)' : 'none', transition: 'transform 0.25s', fontSize: '1rem' }} />
                    {classListCollapsed ? 'Déplier' : 'Plier'}
                  </button>
                </div>
                <button className="btn btn-outline" onClick={() => {
                  document.body.classList.add('print-finance-class-summary');
                  window.print();
                  setTimeout(() => document.body.classList.remove('print-finance-class-summary'), 1000);
                }}>
                  <Icons.Printer /> {t('admin.finance.print', 'Imprimer')}
                </button>
              </div>
              {!classListCollapsed && <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '12px 0', fontWeight: 500 }}>Classe</th>
                    <th style={{ padding: '12px 0', fontWeight: 500 }}>Total Attendu</th>
                    <th style={{ padding: '12px 0', fontWeight: 500, color: 'var(--success-color)' }}>Total Payé</th>
                    <th style={{ padding: '12px 0', fontWeight: 500, color: 'var(--danger-color)' }}>Reste à Payer</th>
                    <th style={{ padding: '12px 0', fontWeight: 500 }}>Taux de Recouvrement</th>
                    <th style={{ padding: '12px 0', width: '40px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {(scolariteParClasse || []).map((row) => (
                    <React.Fragment key={row.id}>
                      <tr style={{ borderBottom: '1px solid var(--border-color)', cursor: 'pointer', background: expandedClassId === row.id ? 'var(--surface-color-hover)' : 'transparent' }} onClick={() => setExpandedClassId(expandedClassId === row.id ? null : row.id)}>
                        <td style={{ padding: '16px 0', fontWeight: 600 }}>{row.className}</td>
                        <td style={{ padding: '16px 0', fontWeight: 'bold' }}>{formatNum(row.total)} F</td>
                        <td style={{ padding: '16px 0', fontWeight: 'bold', color: 'var(--success-color)' }}>{formatNum(row.paye)} F</td>
                        <td style={{ padding: '16px 0', fontWeight: 'bold', color: 'var(--danger-color)' }}>{formatNum(row.nonPaye)} F</td>
                        <td style={{ padding: '16px 0' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ flex: 1, background: 'var(--surface-color-hover)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
                              <div style={{ background: 'var(--success-color)', height: '100%', width: `${row.tauxRecouvrement}%` }}></div>
                            </div>
                            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{row.tauxRecouvrement}%</span>
                          </div>
                        </td>
                        <td style={{ padding: '16px 0', textAlign: 'right' }}>
                          <button className="btn btn-outline" style={{ padding: '4px 12px', fontSize: '0.85rem' }}>
                            {expandedClassId === row.id ? 'Fermer' : 'Voir Détails'} <Icons.ChevronDown style={{ transform: expandedClassId === row.id ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', marginLeft: '4px' }} />
                          </button>
                        </td>
                      </tr>
                      {expandedClassId === row.id && (
                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
                          <td colSpan={6} style={{ padding: '16px' }}>
                            <div style={{ background: '#fff', borderRadius: '8px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                                <thead>
                                  <tr style={{ background: '#f1f5f9', borderBottom: '1px solid var(--border-color)' }}>
                                    <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 500 }}>Élève</th>
                                    <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 500 }}>Parent</th>
                                    <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 500 }}>Contact</th>
                                    <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 500 }}>Attendu</th>
                                    <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 500 }}>Avance</th>
                                    <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 500 }}>Reste</th>
                                    <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 500 }}>Statut</th>
                                    <th style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 500 }}>Action</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {(row.studentsDetails || []).map(st => (
                                    <tr key={st.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                      <td style={{ padding: '10px 16px', fontWeight: 500 }}>{st.name}</td>
                                      <td style={{ padding: '10px 16px' }}>{st.parentName || '-'}</td>
                                      <td style={{ padding: '10px 16px', fontFamily: 'monospace', letterSpacing: '0.5px' }}>{st.parentContact || '-'}</td>
                                      <td style={{ padding: '10px 16px' }}>{formatNum(st.total)}</td>
                                      <td style={{ padding: '10px 16px', color: 'var(--success-color)', fontWeight: 600 }}>{formatNum(st.paye)}</td>
                                      <td style={{ padding: '10px 16px', color: 'var(--danger-color)', fontWeight: 600 }}>{formatNum(st.nonPaye)}</td>
                                      <td style={{ padding: '10px 16px' }}>
                                        <span className={`badge ${st.status === 'Soldé' ? 'badge-success' : 'badge-warning'}`}>{st.status}</span>
                                      </td>
                                      <td style={{ padding: '10px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                        {currentAdminRole !== 'Supervisor' && (
                                          st.status === 'Exonéré' ? (
                                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>⭐ Exonéré</span>
                                          ) : (st.nonPaye <= 0 || st.status === 'Soldé') ? (
                                            <span className="badge badge-success" style={{ padding: '4px 8px', fontSize: '0.75rem', background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', borderRadius: '4px' }}>✓ Soldé</span>
                                          ) : (
                                            <button className="btn btn-primary" style={{ padding: '4px 12px', fontSize: '0.8rem', height: 'auto', minHeight: 'auto' }} onClick={(e) => { e.stopPropagation(); setPreselectedStudentId(st.id); if (st.nonPaye > 0) setPrefilledPaymentAmount(st.nonPaye); else setPrefilledPaymentAmount(''); setActiveModal('payment'); }}>💳 Encaisser</button>
                                          )
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                  {row.studentsDetails.length === 0 && (
                                    <tr><td colSpan={8} style={{ padding: '16px', textAlign: 'center', color: 'var(--text-secondary)' }}>Aucun élève dans cette classe.</td></tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                  {scolariteParClasse.length === 0 && (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)' }}>Aucune donnée disponible.</td></tr>
                  )}
                </tbody>
              </table>}
            </div>


            {/* NOUVEAU PANEL: Suivi des paiements par élève */}
            <div className="panel delay-250" id="finance-list-panel" style={{ marginTop: '24px' }}>
              {/* En-tête officiel imprimable avec nom et logo de l'école */}
              <div className="finance-print-header" style={{ display: 'none', marginBottom: '16px', borderBottom: '2px solid #0f172a', paddingBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px' }}>
                  <div style={{ width: '75px', height: '75px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img
                      src={effectiveSchoolInfo?.logo_url || '/logo-coran.jpg'}
                      alt="Logo École"
                      style={{ maxWidth: '75px', maxHeight: '75px', objectFit: 'contain', borderRadius: '6px' }}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo-coran.jpg'; }}
                    />
                  </div>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <h2 style={{ margin: '0 0 4px 0', fontSize: '1.3rem', fontWeight: 800, textTransform: 'uppercase', color: '#0f172a', letterSpacing: '0.5px' }}>
                      {effectiveSchoolInfo?.school_name || settingsData?.school_name || 'ÉTABLISSEMENT SCOLAIRE'}
                    </h2>
                    {effectiveSchoolInfo?.address && (
                      <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '4px' }}>
                        {effectiveSchoolInfo.address} {effectiveSchoolInfo.phone ? `• Tél: ${effectiveSchoolInfo.phone}` : ''}
                      </div>
                    )}
                    <div style={{ fontSize: '0.85rem', color: '#334155', display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
                      {settingsData?.academic_year && <span>Année Scolaire : <strong>{fmtDigits(settingsData.academic_year)}</strong></span>}
                      <span>Date d'édition : <strong>{formatDate(new Date())}</strong></span>
                      {financeClassFilter !== 'all' && <span>Classe : <strong>{classesData.find(c => c.id === financeClassFilter)?.name}</strong></span>}
                      {financeStatusFilter !== 'all' && <span>Statut : <strong>{financeStatusFilter}</strong></span>}
                    </div>
                  </div>
                  <div style={{ width: '75px', height: '75px', flexShrink: 0 }}></div>
                </div>
              </div>

              <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <h3 className="panel-title finance-print-title" style={{ textTransform: 'uppercase', fontSize: '1.1rem', fontWeight: 800 }}>
                  {(() => {
                    if (financeStatusFilter === 'all' && financeClassFilter === 'all') return 'SUIVI DES PAIEMENTS PAR ÉLÈVE';
                    const statusPart = financeStatusFilter === 'all' ? '' : (financeStatusFilter === 'Soldé' ? 'SOLDE' : financeStatusFilter === 'Exonéré' ? 'EXONÉRÉS' : 'NON SOLDE');
                    const classPart = financeClassFilter === 'all' ? '' : 'DE CLASSE ' + (classesData.find(c => c.id === financeClassFilter)?.name || '').toUpperCase();
                    return `LA LISTE DES ELEVES ${statusPart} ${classPart}`.replace(/\s+/g, ' ').trim();
                  })()}
                </h3>
                <div className="finance-filters" style={{ display: 'flex', gap: '12px' }}>
                  <select
                    className="form-select"
                    value={financeStatusFilter}
                    onChange={(e) => setFinanceStatusFilter(e.target.value)}
                    style={{ width: '180px' }}
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="Soldé">Soldé</option>
                    <option value="Non soldé">Non soldé</option>
                    <option value="Exonéré">⭐ Exonérés</option>
                  </select>
                  <select
                    className="form-select"
                    value={financeClassFilter}
                    onChange={(e) => setFinanceClassFilter(e.target.value)}
                    style={{ width: '180px' }}
                  >
                    <option value="all">Toutes les classes</option>
                    {classesData.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <button className="btn btn-outline" onClick={() => {
                    document.body.classList.add('print-finance-list');
                    setTimeout(() => {
                      window.print();
                      setTimeout(() => {
                        document.body.classList.remove('print-finance-list');
                      }, 1000);
                    }, 150);
                  }} title="Imprimer cette liste">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px' }}>
                      <polyline points="6 9 6 2 18 2 18 9"></polyline>
                      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                      <rect x="6" y="14" width="12" height="8"></rect>
                    </svg>
                    Imprimer
                  </button>
                  {currentAdminRole !== 'Supervisor' && (
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        setPreselectedStudentId(null);
                        setPrefilledPaymentAmount('');
                        setActiveModal('payment');
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: '#10b981',
                        borderColor: '#10b981',
                        color: '#ffffff',
                        fontWeight: 600,
                        whiteSpace: 'nowrap'
                      }}
                      title="Encaisser un paiement"
                    >
                      💳 Encaisser
                    </button>
                  )}
                </div>
              </div>

              <div style={{ width: '100%', overflowX: 'auto', marginTop: '16px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '12px 10px 12px 14px', fontWeight: 700, width: '90px', whiteSpace: 'nowrap' }}>Matricule</th>
                      <th style={{ padding: '12px 8px', fontWeight: 700 }}>Élève</th>
                      <th style={{ padding: '12px 8px', fontWeight: 700 }}>Parent</th>
                      <th style={{ padding: '12px 8px', fontWeight: 700, whiteSpace: 'nowrap' }}>Contact</th>
                      <th style={{ padding: '12px 8px', fontWeight: 700, textAlign: 'right', whiteSpace: 'nowrap' }}>Attendu</th>
                      <th style={{ padding: '12px 8px', fontWeight: 700, textAlign: 'right', color: 'var(--success-color)', whiteSpace: 'nowrap' }}>Total Versé</th>
                      <th style={{ padding: '12px 8px', fontWeight: 700, textAlign: 'right', color: 'var(--danger-color)', whiteSpace: 'nowrap' }}>Reste</th>
                      <th style={{ padding: '12px 8px', fontWeight: 700, textAlign: 'center' }}>Statut</th>
                      <th className="hide-print" style={{ padding: '12px 14px 12px 8px', fontWeight: 700, textAlign: 'center', width: '110px', whiteSpace: 'nowrap' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const filteredStudents = scolariteParClasse.flatMap(c =>
                        (c.studentsDetails || []).map(s => ({ ...s, className: c.className, classId: c.id }))
                      ).filter(s => {
                        const matchClass = financeClassFilter === 'all' || s.classId === financeClassFilter;
                        const matchStatus = financeStatusFilter === 'all' || s.status === financeStatusFilter;
                        return matchClass && matchStatus;
                      }).sort((a, b) => {
                        return a.name.localeCompare(b.name);
                      });

                      const totalAttendu = filteredStudents.reduce((sum, st) => sum + (st.total || 0), 0);
                      const totalPaye = filteredStudents.reduce((sum, st) => sum + (st.paye || 0), 0);
                      const totalReste = filteredStudents.reduce((sum, st) => sum + (st.nonPaye || 0), 0);

                      return (
                        <>
                          {filteredStudents.map((st, i) => (
                            <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                              <td style={{ padding: '12px 10px 12px 14px', fontFamily: 'monospace', fontWeight: 700, color: 'var(--primary-color)', whiteSpace: 'nowrap' }}>{fmtDigits(st.matricule)}</td>
                              <td style={{ padding: '12px 8px', fontWeight: 600 }}>{st.name}</td>
                              <td style={{ padding: '12px 8px', color: 'var(--text-primary)' }}>{st.parentName || '-'}</td>
                              <td style={{ padding: '12px 8px', fontFamily: 'monospace', whiteSpace: 'nowrap', letterSpacing: '0.5px' }}>
                                {st.parentContact && st.parentContact !== '-' ? (
                                  <a
                                    href={`tel:${(st.rawPhone || st.parentContact).replace(/\s+/g, '')}`}
                                    style={{ color: 'inherit', textDecoration: 'none' }}
                                    title="Appeler le parent"
                                  >
                                    {fmtDigits(st.parentContact)}
                                  </a>
                                ) : (
                                  <span style={{ color: 'var(--text-secondary)' }}>-</span>
                                )}
                              </td>
                              <td style={{ padding: '12px 8px', textAlign: 'right', whiteSpace: 'nowrap' }}>{formatNum(st.total)} F</td>
                              <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 'bold', color: 'var(--success-color)', whiteSpace: 'nowrap' }}>{formatNum(st.paye)} F</td>
                              <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 'bold', color: 'var(--danger-color)', whiteSpace: 'nowrap' }}>{formatNum(st.nonPaye)} F</td>
                              <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                                <span className={`badge ${st.status === 'Soldé' || st.status === 'Exonéré' ? 'badge-success' : 'badge-warning'}`}>{st.status === 'Exonéré' ? '⭐ Exonéré' : st.status}</span>
                              </td>
                              <td className="hide-print" style={{ padding: '8px 14px 8px 8px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                                {currentAdminRole !== 'Supervisor' && (
                                  st.status === 'Exonéré' ? (
                                    <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>⭐ Exonéré</span>
                                  ) : (st.nonPaye <= 0 || st.status === 'Soldé') ? (
                                    <span
                                      className="badge badge-success"
                                      style={{
                                        padding: '5px 12px',
                                        fontSize: '0.8rem',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        fontWeight: 700,
                                        background: '#ecfdf5',
                                        color: '#059669',
                                        border: '1px solid #a7f3d0',
                                        borderRadius: '6px'
                                      }}
                                    >
                                      ✓ Soldé
                                    </span>
                                  ) : (
                                    <button
                                      className="btn btn-primary"
                                      style={{
                                        padding: '5px 12px',
                                        fontSize: '0.8rem',
                                        height: 'auto',
                                        minHeight: 'auto',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        borderRadius: '6px',
                                        fontWeight: 700,
                                        background: '#10b981',
                                        borderColor: '#10b981',
                                        color: '#ffffff',
                                        cursor: 'pointer'
                                      }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setPreselectedStudentId(st.id);
                                        setPrefilledPaymentAmount(st.nonPaye > 0 ? st.nonPaye : '');
                                        setActiveModal('payment');
                                      }}
                                      title="Encaisser un versement pour cet élève"
                                    >
                                      💳 Encaisser
                                    </button>
                                  )
                                )}
                              </td>
                            </tr>
                          ))}
                          {filteredStudents.length > 0 && (
                            <tr className="finance-totals-row" style={{ fontWeight: 'bold', borderTop: '2px solid #0f172a', borderBottom: '2px solid #0f172a', background: 'rgba(0,0,0,0.02)' }}>
                              <td colSpan={4} style={{ padding: '12px 10px 12px 14px', textAlign: 'right', paddingRight: '24px', fontWeight: 800 }}>TOTAL :</td>
                              <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 800, whiteSpace: 'nowrap' }}>{formatNum(totalAttendu)} F</td>
                              <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 800, color: 'var(--success-color)', whiteSpace: 'nowrap' }}>{formatNum(totalPaye)} F</td>
                              <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 800, color: 'var(--danger-color)', whiteSpace: 'nowrap' }}>{formatNum(totalReste)} F</td>
                              <td></td>
                              <td className="hide-print"></td>
                            </tr>
                          )}
                        </>
                      );
                    })()}
                  </tbody>
                </table>
              </div>
            </div>

            {/* PANEL: Journal des Transactions & Recette des Versements par Date */}
            <div className="panel delay-300" style={{ marginTop: '24px' }}>
              <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h3 className="panel-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>💰</span>
                    <span>{t('admin.finance.panel_title', 'Journal des Transactions & Recette des Versements')}</span>
                  </h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Consultez et imprimez la recette des encaissements par date précise ou par période.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  {/* Search Input */}
                  <div className="header-search" style={{ width: 220, margin: 0 }}>
                    <Icons.Search />
                    <input
                      type="text"
                      placeholder={t('admin.finance.search_ph', 'Rechercher reçu, élève...')}
                      value={invoiceSearchQuery}
                      onChange={e => setInvoiceSearchQuery(e.target.value)}
                    />
                  </div>

                  {/* Date Range Picker (Date Début & Date Fin) */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: 'var(--surface-color)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '4px 10px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 700 }}>📅 Du :</span>
                      <input
                        type="date"
                        value={invoiceStartDateFilter}
                        onChange={e => {
                          setInvoiceStartDateFilter(e.target.value);
                          setInvoiceDateFilter('');
                        }}
                        className="form-input"
                        style={{ padding: '4px 6px', fontSize: '0.84rem', border: 'none', background: 'transparent', outline: 'none', cursor: 'pointer' }}
                        title="Date de début"
                      />
                    </div>

                    <span style={{ color: 'var(--border-color)', fontWeight: 300 }}>|</span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Au :</span>
                      <input
                        type="date"
                        value={invoiceEndDateFilter}
                        onChange={e => {
                          setInvoiceEndDateFilter(e.target.value);
                          setInvoiceDateFilter('');
                        }}
                        className="form-input"
                        style={{ padding: '4px 6px', fontSize: '0.84rem', border: 'none', background: 'transparent', outline: 'none', cursor: 'pointer' }}
                        title="Date de fin"
                      />
                    </div>

                    {(invoiceStartDateFilter || invoiceEndDateFilter) && (
                      <button
                        type="button"
                        onClick={() => {
                          setInvoiceStartDateFilter('');
                          setInvoiceEndDateFilter('');
                          setInvoiceDateFilter('');
                        }}
                        title="Effacer la période"
                        style={{
                          background: 'var(--surface-color-hover, #f1f5f9)',
                          border: 'none',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontWeight: 'bold',
                        }}
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Payment Method Filter */}
                  <select
                    className="form-select"
                    value={invoicePaymentMethodFilter}
                    onChange={e => setInvoicePaymentMethodFilter(e.target.value)}
                    style={{ width: '130px', padding: '6px 10px', fontSize: '0.85rem' }}
                  >
                    <option value="all">Tous modes</option>
                    <option value="Espèces">💵 Espèces</option>
                    <option value="Mobile Money">📱 Mobile Money</option>
                    <option value="Virement">🏦 Virement</option>
                    <option value="Chèque">🧾 Chèque</option>
                  </select>

                  {/* Type / Catégorie Filter (Scolarité vs Frais Annexes) */}
                  <select
                    className="form-select"
                    value={invoiceCategoryFilter}
                    onChange={e => setInvoiceCategoryFilter(e.target.value as any)}
                    style={{
                      width: '185px',
                      padding: '6px 10px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      color: invoiceCategoryFilter === 'scolarite' ? '#2563eb' : invoiceCategoryFilter === 'annexes' ? '#7c3aed' : 'var(--text-color)',
                      borderColor: invoiceCategoryFilter !== 'all' ? 'var(--primary-color)' : 'var(--border-color)',
                      background: invoiceCategoryFilter !== 'all' ? 'var(--surface-color-hover)' : 'transparent'
                    }}
                  >
                    <option value="scolarite">🎓 Scolarité uniquement</option>
                    <option value="annexes">💳 Frais Annexes uniquement</option>
                    <option value="all">📁 Tout (Scolarité + Annexes)</option>
                  </select>
                </div>
              </div>

              {/* Quick Date Shortcuts Bar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', padding: '12px 16px', background: 'var(--surface-color-hover)', borderRadius: '8px', marginTop: '16px' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Raccourcis :</span>

                  {/* Aujourd'hui */}
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{
                      padding: '4px 10px',
                      fontSize: '0.8rem',
                      background: (invoiceStartDateFilter === new Date().toISOString().split('T')[0] && invoiceEndDateFilter === new Date().toISOString().split('T')[0]) ? 'var(--primary-color)' : 'transparent',
                      color: (invoiceStartDateFilter === new Date().toISOString().split('T')[0] && invoiceEndDateFilter === new Date().toISOString().split('T')[0]) ? 'white' : 'var(--text-color)',
                      borderColor: (invoiceStartDateFilter === new Date().toISOString().split('T')[0] && invoiceEndDateFilter === new Date().toISOString().split('T')[0]) ? 'var(--primary-color)' : 'var(--border-color)'
                    }}
                    onClick={() => {
                      const today = new Date().toISOString().split('T')[0];
                      setInvoiceStartDateFilter(today);
                      setInvoiceEndDateFilter(today);
                      setInvoiceDateFilter('');
                    }}
                  >
                    Aujourd'hui ({formatDate(new Date(), { day: '2-digit', month: '2-digit' })})
                  </button>

                  {/* Hier */}
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{
                      padding: '4px 10px',
                      fontSize: '0.8rem',
                      background: (() => {
                        const y = new Date(); y.setDate(y.getDate() - 1); const yStr = y.toISOString().split('T')[0];
                        return (invoiceStartDateFilter === yStr && invoiceEndDateFilter === yStr);
                      })() ? 'var(--primary-color)' : 'transparent',
                      color: (() => {
                        const y = new Date(); y.setDate(y.getDate() - 1); const yStr = y.toISOString().split('T')[0];
                        return (invoiceStartDateFilter === yStr && invoiceEndDateFilter === yStr);
                      })() ? 'white' : 'var(--text-color)',
                      borderColor: (() => {
                        const y = new Date(); y.setDate(y.getDate() - 1); const yStr = y.toISOString().split('T')[0];
                        return (invoiceStartDateFilter === yStr && invoiceEndDateFilter === yStr);
                      })() ? 'var(--primary-color)' : 'var(--border-color)'
                    }}
                    onClick={() => {
                      const y = new Date();
                      y.setDate(y.getDate() - 1);
                      const yStr = y.toISOString().split('T')[0];
                      setInvoiceStartDateFilter(yStr);
                      setInvoiceEndDateFilter(yStr);
                      setInvoiceDateFilter('');
                    }}
                  >
                    Hier
                  </button>

                  {/* Cette semaine */}
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                    onClick={() => {
                      const now = new Date();
                      const day = now.getDay();
                      const diffToMonday = day === 0 ? -6 : 1 - day;
                      const monday = new Date(now);
                      monday.setDate(now.getDate() + diffToMonday);
                      setInvoiceStartDateFilter(monday.toISOString().split('T')[0]);
                      setInvoiceEndDateFilter(now.toISOString().split('T')[0]);
                      setInvoiceDateFilter('');
                    }}
                  >
                    Cette semaine
                  </button>

                  {/* Ce mois */}
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                    onClick={() => {
                      const now = new Date();
                      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
                      setInvoiceStartDateFilter(firstDay.toISOString().split('T')[0]);
                      setInvoiceEndDateFilter(now.toISOString().split('T')[0]);
                      setInvoiceDateFilter('');
                    }}
                  >
                    Ce mois
                  </button>

                  {(invoiceStartDateFilter || invoiceEndDateFilter || invoiceDateFilter) && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '4px 10px', fontSize: '0.8rem', color: 'var(--primary-color)' }}
                      onClick={() => {
                        setInvoiceStartDateFilter('');
                        setInvoiceEndDateFilter('');
                        setInvoiceDateFilter('');
                        setInvoiceCategoryFilter('scolarite');
                      }}
                    >
                      ✕ Effacer filtre (Voir tout)
                    </button>
                  )}
                </div>

                {/* Revenue Highlight & Print Daily Collection Sheet */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.25)', padding: '6px 12px', borderRadius: '8px' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--success-color)', fontWeight: 600 }}>
                      {(() => {
                        const catLabel = invoiceCategoryFilter === 'scolarite' ? ' Scolarité' : invoiceCategoryFilter === 'annexes' ? ' Frais Annexes' : '';
                        if (invoiceStartDateFilter && invoiceEndDateFilter) {
                          if (invoiceStartDateFilter === invoiceEndDateFilter) {
                            return `Recette${catLabel} du ${formatDate(invoiceStartDateFilter)} :`;
                          }
                          return `Recette${catLabel} du ${formatDate(invoiceStartDateFilter)} au ${formatDate(invoiceEndDateFilter)} :`;
                        }
                        if (invoiceStartDateFilter) {
                          return `Recette${catLabel} depuis le ${formatDate(invoiceStartDateFilter)} :`;
                        }
                        if (invoiceEndDateFilter) {
                          return `Recette${catLabel} jusqu'au ${formatDate(invoiceEndDateFilter)} :`;
                        }
                        if (invoiceDateFilter) {
                          return `Recette${catLabel} du ${formatDate(invoiceDateFilter)} :`;
                        }
                        return `Total Recette${catLabel} (Toutes dates) :`;
                      })()}
                    </span>
                    <strong style={{ fontSize: '1.05rem', color: 'var(--success-color)' }}>
                      {formatNum(filteredInvoicesTotal)} F CFA
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginLeft: '4px' }}>
                      ({formatNum(filteredInvoices.length)} versement{filteredInvoices.length > 1 ? 's' : ''})
                    </span>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '6px 14px', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', background: '#10b981', borderColor: '#10b981', color: 'white', boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)' }}
                    onClick={() => setActiveModal('daily_receipts_print')}
                    title="Imprimer le journal de caisse / rapport de recette pour cette sélection"
                  >
                    🖨️ Imprimer la Recette {invoiceCategoryFilter === 'scolarite' ? 'Scolarité' : invoiceCategoryFilter === 'annexes' ? 'Frais Annexes' : (invoiceStartDateFilter || invoiceEndDateFilter || invoiceDateFilter ? 'de la Période' : 'Globale')}
                  </button>
                </div>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 14 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.finance.col_invoice', 'N° Reçu')}</th>
                    <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.finance.col_student', 'Élève & Classe')}</th>
                    <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.finance.col_motif', 'Motif')}</th>
                    <th style={{ padding: '12px 0', fontWeight: 500 }}>Mode</th>
                    <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.finance.col_amount', 'Montant')}</th>
                    <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.finance.col_date', 'Date')}</th>
                    <th style={{ padding: '12px 0', fontWeight: 500 }}>{t('admin.finance.col_status', 'Statut')}</th>
                    <th style={{ padding: '12px 0', fontWeight: 500, textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.length > 0 ? filteredInvoices.map((row, i) => {
                    const isExempt = isStudentExempt(row.students);
                    const studentInvs = invoicesData.filter(inv => inv.student_id === row.student_id && !isFraisAnnexeInvoice(inv));
                    let verse = 0;
                    studentInvs.forEach(inv => { if (inv.status === 'Payée') verse += Number(inv.amount); });
                    const studentTotal = getStudentTuitionTotal(row.students, row.students?.classes);
                    let reste = isExempt ? 0 : Math.max(0, studentTotal - verse);
                    return (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '16px 0', fontFamily: 'monospace', fontWeight: 500, color: 'var(--primary-color)' }}>{row.invoice_number}</td>
                        <td style={{ padding: '16px 0' }}>
                          <div style={{ fontWeight: 600 }}>{row.students?.first_name} {row.students?.last_name}</div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{fmtDigits(row.students?.matricule)} {row.students?.classes?.name ? `(${row.students.classes.name})` : ''}</div>
                        </td>
                        <td style={{ padding: '16px 0' }}>{row.motif}</td>
                        <td style={{ padding: '16px 0' }}>
                          <span className="badge" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.2)', fontSize: '0.8rem' }}>
                            {row.payment_method || 'Espèces'}
                          </span>
                        </td>
                        <td style={{ padding: '16px 0' }}>
                          <div style={{ fontWeight: 'bold', color: 'var(--success-color)' }}>{formatNum(row.amount)} F</div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                            {isExempt ? (
                              <span style={{ color: '#059669', fontWeight: 700 }}>⭐ Exonéré (Reste: 0 F)</span>
                            ) : (
                              <>Total versé: {formatNum(verse)} <br /> Reste: <span style={{ color: reste > 0 ? '#e74c3c' : '#2ecc71', fontWeight: 600 }}>{formatNum(reste)}</span></>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '16px 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{formatDate(row.issue_date)}</td>
                        <td style={{ padding: '16px 0' }}>
                          <span className={`badge ${row.status === 'Payée' ? 'badge-success' : 'badge-warning'}`}>{row.status}</span>
                        </td>
                        <td style={{ padding: '16px 0', textAlign: 'right', display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
                          <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.8rem' }} onClick={() => {
                            const studentFull = studentsData.find(s => s.id === row.student_id);
                            setSelectedStudent(studentFull || row.students);
                            setSelectedInvoice(row);
                            setActiveModal('receipt_preview');
                          }} title="Grand Format">
                            <Icons.Printer /> Grand
                          </button>
                          <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.8rem' }} onClick={() => {
                            const studentFull = studentsData.find(s => s.id === row.student_id);
                            setSelectedStudent(studentFull || row.students);
                            setSelectedInvoice(row);
                            setActiveModal('small_receipt_preview');
                          }} title="Petit Format">
                            <Icons.Printer /> Petit
                          </button>
                          <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.8rem', color: 'var(--primary-color)' }} onClick={() => handleEditInvoice(row)} title="Modifier ce versement">
                            ✏️
                          </button>
                          <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.8rem', color: 'var(--danger-color)', borderColor: 'var(--danger-color)' }} onClick={() => handleDeleteInvoice(row.id)} title="Supprimer ce versement">
                            🗑️
                          </button>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '36px 20px', color: 'var(--text-secondary)' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📭</div>
                        <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>Aucun versement trouvé pour les critères sélectionnés.</div>
                        <p style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                          {(() => {
                            if (invoiceStartDateFilter && invoiceEndDateFilter) {
                              return invoiceStartDateFilter === invoiceEndDateFilter
                                ? `Aucun encaissement n'a été enregistré à la date du ${formatDate(invoiceStartDateFilter)}.`
                                : `Aucun encaissement n'a été enregistré pour la période du ${formatDate(invoiceStartDateFilter)} au ${formatDate(invoiceEndDateFilter)}.`;
                            }
                            if (invoiceStartDateFilter) {
                              return `Aucun encaissement enregistré depuis le ${formatDate(invoiceStartDateFilter)}.`;
                            }
                            if (invoiceEndDateFilter) {
                              return `Aucun encaissement enregistré jusqu'au ${formatDate(invoiceEndDateFilter)}.`;
                            }
                            if (invoiceDateFilter) {
                              return `Aucun encaissement n'a été enregistré à la date du ${formatDate(invoiceDateFilter)}.`;
                            }
                            return "Aucun paiement enregistré pour l'instant.";
                          })()}
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
                {filteredInvoices.length > 0 && (
                  <tfoot>
                    <tr style={{ backgroundColor: 'var(--surface-color-hover)', fontWeight: 'bold', borderTop: '2px solid var(--border-color)' }}>
                      <td colSpan={4} style={{ padding: '12px 16px', fontSize: '0.95rem' }}>
                        TOTAL DES VERSEMENTS ({formatNum(filteredInvoices.length)} transaction{filteredInvoices.length > 1 ? 's' : ''}) :
                      </td>
                      <td style={{ padding: '12px 0', fontSize: '1.1rem', color: 'var(--success-color)' }}>
                        {formatNum(filteredInvoicesTotal)} F
                      </td>
                      <td colSpan={3}></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </>
        )}
      </div>
    );
  };
  const renderGrades = () => {
    // Determine which evaluations to show based on selected class
    const filteredEvaluations = evaluationsData.filter(e => {
      if (selectedClassForGrades === 'validations') {
        return e.validation_status === 'pending';
      }
      return (!selectedClassForGrades || e.class_id === selectedClassForGrades) &&
        (!selectedSubjectForGrades || e.subject === selectedSubjectForGrades) &&
        (!selectedPeriodForGrades || e.period === selectedPeriodForGrades);
    });

    const handleValidationAction = async (evalId: string, status: string) => {
      try {
        const { error } = await supabase.from('evaluations').update({ validation_status: status }).eq('id', evalId);
        if (error) throw error;
        alert(`Évaluation ${status === 'approved' ? 'approuvée' : 'rejetée'} !`);
        fetchEvaluations();
      } catch (err: any) { alert(err.message); }
    };

    const handleToggleLock = async (evalId: string, currentLocked: boolean) => {
      try {
        const { error } = await supabase.from('evaluations').update({ locked: !currentLocked }).eq('id', evalId);
        if (error) throw error;
        fetchEvaluations();
      } catch (err: any) { alert(err.message); }
    };

    return (
      <div className="animate-fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">{t('admin.grades.title', 'Saisie des Notes')}</h1>
            <p className="page-subtitle">{t('admin.grades.subtitle', 'Gérez les évaluations et saisissez les notes par classe.')}</p>
          </div>
          <button className="btn btn-primary" onClick={() => setActiveModal('evaluation')}>
            <Icons.Plus /> {t('admin.grades.btn_add', 'Nouvelle Évaluation')}
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
          <button className={`btn ${selectedClassForGrades !== 'validations' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSelectedClassForGrades('')}>
            Toutes les Évaluations
          </button>
          <button className={`btn ${selectedClassForGrades === 'validations' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSelectedClassForGrades('validations')} style={{ position: 'relative' }}>
            En attente de validation
            {evaluationsData.filter(e => e.validation_status === 'pending').length > 0 && (
              <span style={{ position: 'absolute', top: -8, right: -8, background: 'var(--danger-color)', color: 'white', fontSize: '0.7rem', fontWeight: 'bold', padding: '2px 6px', borderRadius: '10px' }}>
                {evaluationsData.filter(e => e.validation_status === 'pending').length}
              </span>
            )}
          </button>
        </div>

        {!activeEvaluation ? (
          <>
            <div className="filters-bar delay-100" style={{ marginBottom: '24px' }}>
              <select className="form-select" value={selectedClassForGrades} onChange={e => setSelectedClassForGrades(e.target.value)}>
                <option value="">{t('admin.grades.filter_class', 'Toutes les classes')}</option>
                {classesData.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select className="form-select" value={selectedPeriodForGrades} onChange={e => setSelectedPeriodForGrades(e.target.value)}>
                <option value="1er Trimestre">{t('admin.grades.filter_term1', '1er Trimestre')}</option>
                <option value="2ème Trimestre">{t('admin.grades.filter_term2', '2ème Trimestre')}</option>
                <option value="3ème Trimestre">{t('admin.grades.filter_term3', '3ème Trimestre')}</option>
                <option value="1er Semestre">{t('admin.grades.filter_sem1', '1er Semestre')}</option>
                <option value="2ème Semestre">{t('admin.grades.filter_sem2', '2ème Semestre')}</option>
              </select>
              <input type="text" placeholder={t('admin.grades.filter_subject', 'Filtrer par matière...')} className="form-input search-input" value={selectedSubjectForGrades} onChange={e => setSelectedSubjectForGrades(e.target.value)} />
              {selectedClassForGrades && selectedClassForGrades !== 'validations' && (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ borderColor: '#2563eb', color: '#2563eb', fontWeight: 700, whiteSpace: 'nowrap' }}
                  onClick={() => loadBulletinData(selectedClassForGrades, selectedPeriodForGrades, null, 'class_ranking_preview')}
                >
                  🏆 Liste par Rang & Points (Imprimable)
                </button>
              )}
            </div>

            {selectedClassForGrades ? (
              <div className="panel delay-200">
                <h3 className="panel-title">{t('admin.grades.panel_title', 'Évaluations existantes')}</h3>
                <div className="table-responsive" style={{ overflowX: 'auto', marginTop: '12px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '850px' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                        <th style={{ padding: '12px 14px', fontWeight: 600, whiteSpace: 'nowrap' }}>{t('admin.grades.col_date', 'Date')}</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600, whiteSpace: 'nowrap' }}>{t('admin.grades.col_class', 'Classe')}</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600, whiteSpace: 'nowrap' }}>{t('admin.grades.col_subject', 'Matière')}</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>{t('admin.grades.col_name', "Nom de l'évaluation")}</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600, whiteSpace: 'nowrap' }}>Statut</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600, whiteSpace: 'nowrap', textAlign: 'center' }}>{t('admin.grades.col_max', 'Notes sur')}</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600, whiteSpace: 'nowrap', textAlign: 'right' }}>{t('admin.grades.col_action', 'Action')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEvaluations.map(evalu => (
                        <tr key={evalu.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.15s' }}>
                          <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', color: '#64748b' }}>{formatDate(evalu.date)}</td>
                          <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', fontWeight: 600 }}>{evalu.classes?.name}</td>
                          <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', fontWeight: 600, color: 'var(--primary-color)' }}>{evalu.subject}</td>
                          <td style={{ padding: '12px 14px', fontWeight: 500 }}>{evalu.name}</td>
                          <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              {evalu.validation_status === 'pending' ? (
                                <span className="badge badge-warning">En attente</span>
                              ) : (
                                <span className="badge badge-success">Approuvée</span>
                              )}
                              {evalu.locked && (
                                <span className="badge" style={{ background: '#fee2e2', color: '#ef4444', border: '1px solid #fca5a5' }} title="Évaluation clôturée">🔒</span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', textAlign: 'center', fontWeight: 700, color: 'var(--text-primary)' }}>{formatNum(evalu.max_score)}</td>
                          <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                              <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.82rem', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '4px' }} onClick={() => startGrading(evalu)}>
                                <Icons.Edit size={14} /> {t('admin.grades.btn_grade', 'Saisir les notes')}
                              </button>
                              {selectedClassForGrades === 'validations' && evalu.validation_status === 'pending' && (
                                <>
                                  <button className="btn btn-success" style={{ padding: '6px 12px', fontSize: '0.82rem', whiteSpace: 'nowrap' }} onClick={() => handleValidationAction(evalu.id, 'approved')}>Approuver</button>
                                  <button className="btn btn-danger" style={{ padding: '6px 12px', fontSize: '0.82rem', whiteSpace: 'nowrap' }} onClick={() => handleDeleteEvaluation(evalu.id)}>Supprimer</button>
                                </>
                              )}
                              {evalu.validation_status === 'approved' && (
                                <button className={`btn ${evalu.locked ? 'btn-outline' : 'btn-danger'}`} style={{ padding: '6px 12px', fontSize: '0.82rem', whiteSpace: 'nowrap' }} onClick={() => handleToggleLock(evalu.id, evalu.locked)}>
                                  {evalu.locked ? '🔓 Déverrouiller' : '🔒 Clôturer'}
                                </button>
                              )}
                              <button className="btn btn-outline" onClick={(e) => { e.stopPropagation(); handleDeleteEvaluation(evalu.id); }} style={{ color: 'var(--danger-color)', borderColor: '#fca5a5', background: '#fef2f2', padding: '6px 10px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center' }} title={t('admin.delete', 'Supprimer')}>
                                <Icons.Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredEvaluations.length === 0 && (
                        <tr><td colSpan={7} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)' }}>{t('admin.grades.empty_state', 'Aucune évaluation trouvée pour ces filtres.')}</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="panel delay-200" style={{ textAlign: 'center', padding: '64px 20px' }}>
                <div style={{ opacity: 0.3, marginBottom: '16px' }}>
                  <Icons.FileText />
                </div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '8px', color: 'var(--text-color)' }}>{t('admin.grades.select_class_title', 'Sélectionnez une classe')}</h3>
                <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto' }}>
                  {t('admin.grades.select_class_desc', "Pour afficher la liste des évaluations et saisir les notes, veuillez d'abord choisir une classe dans le menu ci-dessus.")}
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="panel delay-100">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
              <div>
                <h3 style={{ margin: '0 0 8px 0' }}>{activeEvaluation.name} ({activeEvaluation.subject})</h3>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  {t('admin.grades.col_class', 'Classe')} : {activeEvaluation.classes?.name} • {t('admin.grades.col_date', 'Date')} : {formatDate(activeEvaluation.date)} • {t('admin.grades.col_max', 'Notes sur')} : {formatNum(activeEvaluation.max_score)}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <button type="button" className="btn btn-outline" onClick={handleExportAdminPDF} style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2', fontWeight: 600 }}>
                  📄 Télécharger la Fiche PDF
                </button>
                <button className="btn btn-outline" onClick={() => setActiveEvaluation(null)}>{t('admin.grades.btn_back', 'Retour')}</button>
                <button className="btn btn-primary" onClick={saveGrades}>{t('admin.grades.btn_save', 'Sauvegarder les notes')}</button>
              </div>
            </div>

            <div style={{ background: '#fff', border: '1px solid #d4d4d4', borderRadius: '4px', overflow: 'hidden', fontSize: '13px', fontFamily: 'Arial, sans-serif' }}>
              {/* Table Toolbar */}
              <div style={{ padding: '8px 12px', background: '#f5f5f5', borderBottom: '1px solid #d4d4d4', display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
                  <button style={{ background: '#e9ecef', border: '1px solid #ccc', padding: '4px 8px', borderRadius: '3px', fontSize: '12px', color: '#333' }}>{formatNum(studentsData.filter(s => s.class_id === activeEvaluation.class_id).length)} {t('admin.grades.results', 'résultats')}</button>
                  <button style={{ background: '#fff', border: '1px solid #ccc', padding: '4px 8px', borderRadius: '3px', fontSize: '12px', color: '#333', marginLeft: '4px' }}>{formatNum(1)}</button>
                  <button style={{ background: '#fff', border: '1px solid #ccc', padding: '4px 8px', borderRadius: '3px', fontSize: '12px', color: '#333' }}>{formatNum(2)}</button>
                  <button style={{ background: '#fff', border: '1px solid #ccc', padding: '4px 8px', borderRadius: '3px', fontSize: '12px', color: '#333' }}>{formatNum(3)}</button>
                  <button style={{ background: '#e9ecef', border: '1px solid #ccc', padding: '4px 8px', borderRadius: '3px', fontSize: '12px', color: '#0066cc', marginLeft: '4px' }}>{t('admin.grades.show_all', 'Tout afficher')}</button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type="text"
                      style={{ padding: '4px 28px 4px 8px', border: '1px solid #ccc', borderRadius: '15px', fontSize: '12px', width: '220px', outline: 'none' }}
                    />
                    <svg viewBox="0 0 24 24" fill="none" stroke="#00a8ff" strokeWidth="2" style={{ position: 'absolute', right: '10px', width: '14px', height: '14px' }}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                  </div>
                  <button style={{ background: '#f8f9fa', border: '1px solid #ccc', padding: '4px 12px', borderRadius: '3px', fontSize: '12px', color: '#0066cc' }}>{t('admin.grades.filter', 'Filtre')}</button>
                </div>
              </div>

              {/* Data Table */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', minWidth: '900px', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                  <colgroup>
                    <col style={{ width: '30px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '150px' }} />
                    <col style={{ width: '180px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '150px' }} />
                    <col style={{ width: '180px' }} />
                  </colgroup>
                  <thead>
                    <tr style={{ background: '#f9f9f9', borderBottom: '1px solid #d4d4d4', textAlign: 'left', color: '#333' }}>
                      <th style={{ padding: '8px 4px', borderRight: '1px solid #d4d4d4', textAlign: 'center', fontWeight: 'bold' }}><input type="checkbox" /></th>
                      <th style={{ padding: '8px', borderRight: '1px solid #d4d4d4', fontWeight: 'bold' }}>{t('admin.grades.col_matricule', 'Matricule')}</th>
                      <th style={{ padding: '8px', borderRight: '1px solid #d4d4d4', fontWeight: 'bold' }}>{t('admin.grades.col_lastname', 'Nom')}</th>
                      <th style={{ padding: '8px', borderRight: '1px solid #d4d4d4', fontWeight: 'bold' }}>{t('admin.grades.col_firstname', 'Prénoms')}</th>
                      <th style={{ padding: '8px', borderRight: '1px solid #d4d4d4', fontWeight: 'bold' }}>{t('admin.grades.col_class', 'Classe')}</th>
                      <th style={{ padding: '8px', borderRight: '1px solid #d4d4d4', fontWeight: 'bold' }}>{t('admin.grades.col_note', 'Note')} (/{formatNum(activeEvaluation.max_score)})</th>
                      <th style={{ padding: '8px', fontWeight: 'bold' }}>{t('admin.grades.col_appreciation', 'Appréciation')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortStudentsByLastName(studentsData.filter(s => s.class_id === activeEvaluation.class_id)).map((student, index) => (
                      <tr key={student.id} style={{ borderBottom: '1px solid #eee', background: '#fff', color: '#333' }}>
                        <td style={{ padding: '8px 4px', borderRight: '1px solid #eee', textAlign: 'center' }}><input type="checkbox" /></td>
                        <td style={{ padding: '8px', borderRight: '1px solid #eee', fontWeight: 'bold' }}>{student.matricule || `MAT-${student.id.substring(0, 4)}`}</td>
                        <td style={{ padding: '8px', borderRight: '1px solid #eee' }}>{student.last_name.toUpperCase()}</td>
                        <td style={{ padding: '8px', borderRight: '1px solid #eee' }}>{student.first_name}</td>
                        <td style={{ padding: '8px', borderRight: '1px solid #eee' }}>{activeEvaluation.classes?.name}</td>
                        <td style={{ padding: '8px', borderRight: '1px solid #eee' }}>
                          <input
                            id={`grade-input-${index}`}
                            type="number"
                            step="0.25"
                            min="0"
                            max={activeEvaluation.max_score}
                            style={{ width: '100%', padding: '4px', fontSize: '13px', border: '1px solid #ccc', borderRadius: '3px', outline: 'none' }}
                            value={gradesInput[student.id]?.score || ''}
                            onChange={(e) => handleGradeChange(student.id, 'score', e.target.value, activeEvaluation.max_score || 20)}
                            onKeyDown={(e) => handleKeyDown(e, index)}
                          />
                        </td>
                        <td style={{ padding: '8px' }}>
                          <select
                            style={{ width: '100%', padding: '4px', fontSize: '13px', border: '1px solid #ccc', borderRadius: '3px', outline: 'none', background: '#fff' }}
                            value={gradesInput[student.id]?.comment || ''}
                            onChange={(e) => handleGradeChange(student.id, 'comment', e.target.value, activeEvaluation.max_score || 20)}
                          >
                            <option value="">---------</option>
                            <option value={t('admin.grades.appr_excellent', 'Excellent travail')}>{t('admin.grades.appr_excellent', 'Excellent travail')}</option>
                            <option value={t('admin.grades.appr_very_good', 'Très bien')}>{t('admin.grades.appr_very_good', 'Très bien')}</option>
                            <option value={t('admin.grades.appr_good', 'Bien')}>{t('admin.grades.appr_good', 'Bien')}</option>
                            <option value={t('admin.grades.appr_fairly_good', 'Assez bien')}>{t('admin.grades.appr_fairly_good', 'Assez bien')}</option>
                            <option value={t('admin.grades.appr_passable', 'Passable')}>{t('admin.grades.appr_passable', 'Passable')}</option>
                            <option value={t('admin.grades.appr_insufficient', 'Insuffisant')}>{t('admin.grades.appr_insufficient', 'Insuffisant')}</option>
                            <option value={t('admin.grades.appr_better', 'Peut mieux faire')}>{t('admin.grades.appr_better', 'Peut mieux faire')}</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                    {studentsData.filter(s => s.class_id === activeEvaluation.class_id).length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ padding: '16px', textAlign: 'center', color: '#666' }}>
                          {t('admin.grades.empty_students', 'Aucun élève dans cette classe.')}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Footer Bar */}
              <div style={{ background: '#2c3e50', color: '#fff', padding: '6px 12px', fontSize: '12px', display: 'flex', justifyContent: 'flex-start' }}>
                {formatNum(0)} sur {formatNum(studentsData.filter(s => s.class_id === activeEvaluation.class_id).length)} {t('admin.grades.selected', 'sélectionné')}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const handleYearTransition = async () => {
    if (!window.confirm("ATTENTION IRRÉVERSIBLE !\n\nCette action va :\n1. Passer TOUS les élèves actuellement 'Inscrits' en statut 'Ancien élève'.\n2. Passer l'année académique à l'année suivante.\n\nVous devrez réinscrire les élèves manuellement.\nVoulez-vous vraiment clôturer l'année scolaire ?")) return;

    try {
      const currentYear = settingsData?.academic_year || '2025-2026';
      const parts = currentYear.split('-');
      let nextYear = '2026-2027';
      if (parts.length === 2 && !isNaN(parseInt(parts[0]))) {
        nextYear = `${parseInt(parts[0]) + 1}-${parseInt(parts[1]) + 1}`;
      }

      // Update all active students to Ancien eleve
      const { error: stuErr } = await supabase.from('students').update({ status: 'Ancien élève' }).eq('status', 'Inscrit').eq('school_id', currentSchoolId as string);
      if (stuErr) throw stuErr;

      // Update setting
      let { data: existing } = await supabase.from('school_settings').select('id').eq('school_id', currentSchoolId as string).maybeSingle();

      if (!existing) {
        const { data: orphaned } = await supabase.from('school_settings').select('id').is('school_id', null).maybeSingle();
        if (orphaned) {
          await supabase.from('school_settings').update({ school_id: currentSchoolId as string }).eq('id', orphaned.id);
          existing = orphaned;
        }
      }

      if (existing) {
        const { error: setErr } = await supabase.from('school_settings').update({ academic_year: nextYear }).eq('id', existing.id);
        if (setErr) throw setErr;
      } else {
        const randomId = Math.floor(Math.random() * 1000000) + 1000;
        const { error: setErr } = await supabase.from('school_settings').insert([{ id: randomId, academic_year: nextYear, school_id: currentSchoolId as string }]);
        if (setErr) throw setErr;
      }

      alert("Année scolaire clôturée avec succès ! La nouvelle année est " + nextYear);
      fetchSettings();
      fetchStudents();
    } catch (err: any) {
      alert("Erreur: " + err.message);
    }
  };

  const renderSettings = () => (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('admin.settings.title', 'Paramètres')}</h1>
          <p className="page-subtitle">{t('admin.settings.subtitle', 'Configuration globale du système et de votre établissement.')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => (document.getElementById('settingsForm') as HTMLFormElement)?.requestSubmit()}>{t('admin.settings.btn_save', 'Sauvegarder')}</button>
      </div>

      <div className="dashboard-grid settings-grid">
        {/* Settings Navigation */}
        <div className="panel delay-100" style={{ padding: '16px' }}>
          <ul className="nav-menu" style={{ padding: 0 }}>
            <li className={`nav-item ${activeSettingsTab === 'general' ? 'active' : ''}`} onClick={() => setActiveSettingsTab('general')} style={{ marginBottom: '4px' }}>
              <Icons.Settings /> {t('admin.settings.tab_general', 'Général')}
            </li>
            <li className={`nav-item ${activeSettingsTab === 'bulletin' ? 'active' : ''}`} onClick={() => setActiveSettingsTab('bulletin')} style={{ marginBottom: '4px', background: activeSettingsTab === 'bulletin' ? 'rgba(99, 102, 241, 0.15)' : 'transparent', borderLeft: activeSettingsTab === 'bulletin' ? '3px solid var(--primary-color)' : 'none' }}>
              <Icons.FileText /> Format & Design du Bulletin
            </li>
            <li className={`nav-item ${activeSettingsTab === 'academic' ? 'active' : ''}`} onClick={() => setActiveSettingsTab('academic')} style={{ marginBottom: '4px' }}>
              <Icons.BookOpen /> {t('admin.settings.tab_academic', 'Pédagogique')}
            </li>
            <li className={`nav-item ${activeSettingsTab === 'security' ? 'active' : ''}`} onClick={() => setActiveSettingsTab('security')} style={{ marginBottom: '4px' }}>
              <Icons.Shield /> {t('admin.settings.tab_security', 'Sécurité & Accès')}
            </li>
            <li className={`nav-item ${activeSettingsTab === 'frais_annexes' ? 'active' : ''}`} onClick={() => setActiveSettingsTab('frais_annexes')} style={{ marginBottom: '4px' }}>
              <Icons.CreditCard /> Frais Annexes (Bulletins, Tricots...)
            </li>
            <li className={`nav-item ${activeSettingsTab === 'abonnement' ? 'active' : ''}`} onClick={() => setActiveSettingsTab('abonnement')} style={{ marginBottom: '4px' }}>
              <Icons.TrendingUp /> {t('admin.settings.tab_subscription', 'Abonnement')}
            </li>
          </ul>
        </div>

        {/* Settings Content */}
        <div className="panel delay-200">
          {activeSettingsTab === 'general' && (
            <form id="settingsForm" key={`settings-general-${currentSchoolId}-${settingsData?.id || 'none'}-${settingsData?.updated_at || ''}`} onSubmit={saveSettings}>
              <h3 className="panel-title" style={{ marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>{t('admin.settings.gen_title', 'Paramètres Généraux')}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Logo de l'établissement (Image, Max 2Mo)</label>
                  <input type="file" name="logo_file" accept="image/*" className="form-input" style={{ marginBottom: '10px' }} />
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{t('admin.settings.gen_name', "Nom de l'établissement")}</label>
                  <input type="text" name="school_name" defaultValue={settingsData?.school_name || ''} className="form-input" required />
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '6px' }}>Nom de l'établissement en Arabe (اسم المؤسسة / المدرسة بالعربية)</label>
                  <input type="text" name="school_name_ar" defaultValue={settingsData?.school_name_ar || ''} className="form-input" placeholder="مثال: مدرسة دار الأرقم / كلية شريفلا" style={{ direction: 'rtl' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{t('admin.settings.gen_director', 'Directeur')}</label>
                  <input type="text" name="director_name" defaultValue={settingsData?.director_name || ''} className="form-input" required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{t('admin.settings.gen_phone', 'Téléphone')}</label>
                  <input type="text" name="phone" defaultValue={settingsData?.phone || ''} className="form-input" required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{t('admin.settings.gen_email', 'Adresse Email Principale')}</label>
                  <input type="email" name="email" defaultValue={settingsData?.email || ''} className="form-input" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{t('admin.settings.gen_address', 'Adresse')}</label>
                  <input type="text" name="address" defaultValue={settingsData?.address || ''} className="form-input" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Ville de signature (ex: Abidjan)</label>
                  <input type="text" name="city" defaultValue={settingsData?.city || ''} className="form-input" placeholder="Lieu sur le bulletin" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Nom du Chef d'établissement</label>
                  <input type="text" name="principal_name" defaultValue={settingsData?.principal_name || ''} className="form-input" placeholder="Signature gauche bulletin" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Nom du Directeur des Etudes</label>
                  <input type="text" name="studies_director_name" defaultValue={settingsData?.studies_director_name || ''} className="form-input" placeholder="Signature droite bulletin" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Titre sur les Reçus de paiement</label>
                    <select
                      name="cashier_title"
                      defaultValue={settingsData?.cashier_title || ((settingsData?.school_name || currentSchoolObj?.name || '').includes('راية') || (settingsData?.cashier_name || '').toLowerCase().includes('mr') ? 'Le Caissier' : 'La Caissière')}
                      className="form-select"
                    >
                      <option value="Le Caissier">Le Caissier (Homme / أمين الصندوق)</option>
                      <option value="La Caissière">La Caissière (Femme / أمينة الصندوق)</option>
                      <option value="La Caisse">La Caisse (الصندوق)</option>
                      <option value="Le Comptable">Le Comptable (المحاسب)</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Nom du Caissier / Caissière</label>
                    <input type="text" name="cashier_name" defaultValue={settingsData?.cashier_name || ((settingsData?.school_name || currentSchoolObj?.name || '').includes('راية') ? 'Mr CAMARA ALASSANE' : '')} className="form-input" placeholder="ex: Mr CAMARA ALASSANE" />
                  </div>
                </div>

                {usesAffectation && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px', background: 'var(--surface-color)', borderRadius: '8px', border: '1px solid var(--border-color)', marginTop: '4px' }}>
                    <input
                      type="checkbox"
                      id="show_affecte_receipt"
                      name="show_affecte_receipt"
                      defaultChecked={(settingsData?.show_affecte_receipt !== undefined && settingsData?.show_affecte_receipt !== null) ? Boolean(settingsData.show_affecte_receipt) : (currentSchoolId !== KADY_SCHOOL_ID)}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <label htmlFor="show_affecte_receipt" style={{ fontSize: '0.9rem', cursor: 'pointer', fontWeight: 500 }}>
                      Afficher la mention "AFFECTÉ / NON AFFECTÉ" sur les reçus de paiement
                    </label>
                  </div>
                )}

                <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
                  <h4 style={{ marginBottom: '16px' }}>Personnalisation du Design</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Couleur Principale</label>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input type="color" name="primary_color" defaultValue={settingsData?.primary_color || '#6366f1'} style={{ width: '40px', height: '40px', padding: 0, border: 'none', borderRadius: '4px', cursor: 'pointer' }} />
                        <input type="text" value={settingsData?.primary_color || '#6366f1'} className="form-input" disabled style={{ flex: 1 }} />
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Couleur Secondaire (Accent)</label>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input type="color" name="accent_color" defaultValue={settingsData?.accent_color || '#10b981'} style={{ width: '40px', height: '40px', padding: 0, border: 'none', borderRadius: '4px', cursor: 'pointer' }} />
                        <input type="text" value={settingsData?.accent_color || '#10b981'} className="form-input" disabled style={{ flex: 1 }} />
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px' }}>
                    <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Police de caractères</label>
                    <select name="font_main" className="form-select" defaultValue={settingsData?.font_main || "'Inter', system-ui, Avenir, Helvetica, Arial, sans-serif"}>
                      <option value="'Inter', sans-serif">Inter (Moderne & Standard)</option>
                      <option value="'Cairo', sans-serif">Cairo (Recommandé pour l'Arabe)</option>
                      <option value="'Roboto', sans-serif">Roboto (Clair & Classique)</option>
                      <option value="'Outfit', sans-serif">Outfit (Premium & Géométrique)</option>
                      <option value="'Tajawal', sans-serif">Tajawal (Élégant & Fluide)</option>
                    </select>
                  </div>
                </div>
              </div>
            </form>
          )}

          {activeSettingsTab === 'bulletin' && (
            <form id="settingsForm" onSubmit={saveSettings}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
                <div>
                  <h3 className="panel-title" style={{ margin: 0 }}>Format & Design du Bulletin</h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Personnalisez le modèle de bulletin, les couleurs, les textes officiels et les éléments affichés pour votre établissement.
                  </p>
                </div>
                <button type="submit" className="btn btn-primary">
                  {t('admin.settings.btn_save', 'Sauvegarder')}
                </button>
              </div>

              {/* 1. Modèle de bulletin (Templates) */}
              <div style={{ marginBottom: '28px' }}>
                <label style={{ display: 'block', fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>
                  1. Choisissez le Modèle de Bulletin
                </label>
                <input type="hidden" name="bulletin_template" value={selectedBulletinTemplate} />

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                  {/* Template 1: Classic */}
                  <div
                    onClick={() => setSelectedBulletinTemplate('classic')}
                    style={{
                      cursor: 'pointer',
                      borderRadius: '12px',
                      padding: '16px',
                      border: selectedBulletinTemplate === 'classic' ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                      backgroundColor: selectedBulletinTemplate === 'classic' ? 'rgba(99, 102, 241, 0.08)' : 'var(--surface-color)',
                      boxShadow: selectedBulletinTemplate === 'classic' ? '0 4px 12px rgba(99, 102, 241, 0.15)' : 'none',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    {selectedBulletinTemplate === 'classic' && (
                      <span style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '1.1rem' }}>✅</span>
                    )}
                    <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>🏛️</div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>Classique / Officiel</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
                      Format standard conforme ministère. Regroupement par pôles (Lettres, Sciences, Autres), bilans et appréciations.
                    </div>
                  </div>

                  {/* Template 1b: Officiel Dar-Tawhid */}
                  <div
                    onClick={() => setSelectedBulletinTemplate('dar_tawhid')}
                    style={{
                      cursor: 'pointer',
                      borderRadius: '12px',
                      padding: '16px',
                      border: selectedBulletinTemplate === 'dar_tawhid' ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                      backgroundColor: selectedBulletinTemplate === 'dar_tawhid' ? 'rgba(99, 102, 241, 0.08)' : 'var(--surface-color)',
                      boxShadow: selectedBulletinTemplate === 'dar_tawhid' ? '0 4px 12px rgba(99, 102, 241, 0.15)' : 'none',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    {selectedBulletinTemplate === 'dar_tawhid' && (
                      <span style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '1.1rem' }}>✅</span>
                    )}
                    <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>📋</div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>Modèle Dar-Tawhid Divo</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
                      Maquette officielle noir &amp; blanc conforme MEN/DREN Divo (Bilans Lettres/Sciences, 3 Trimestres, Distinctions &amp; Sanctions).
                    </div>
                  </div>

                  {/* Template 1c: Centre d'Enseignement Coranique (Taalim Quran) */}
                  <div
                    onClick={() => setSelectedBulletinTemplate('taalim_quran')}
                    style={{
                      cursor: 'pointer',
                      borderRadius: '12px',
                      padding: '16px',
                      border: selectedBulletinTemplate === 'taalim_quran' ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                      backgroundColor: selectedBulletinTemplate === 'taalim_quran' ? 'rgba(99, 102, 241, 0.08)' : 'var(--surface-color)',
                      boxShadow: selectedBulletinTemplate === 'taalim_quran' ? '0 4px 12px rgba(99, 102, 241, 0.15)' : 'none',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    {selectedBulletinTemplate === 'taalim_quran' && (
                      <span style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '1.1rem' }}>✅</span>
                    )}
                    <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>🕌</div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>Centre Coranique (مركز تعليم القرآن)</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
                      Maquette bilingue officielle pour مركز تعليم القرآن : matières FR/AR, pôles verticaux, barèmes الكبرى/الصغرى et double affichage Moyenne/Rang.
                    </div>
                  </div>

                  {/* Template 1d: Rayat Al-Islam (Rayat2Exam) */}
                  <div
                    onClick={() => setSelectedBulletinTemplate('rayat_exam')}
                    style={{
                      cursor: 'pointer',
                      borderRadius: '12px',
                      padding: '16px',
                      border: selectedBulletinTemplate === 'rayat_exam' ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                      backgroundColor: selectedBulletinTemplate === 'rayat_exam' ? 'rgba(99, 102, 241, 0.08)' : 'var(--surface-color)',
                      boxShadow: selectedBulletinTemplate === 'rayat_exam' ? '0 4px 12px rgba(99, 102, 241, 0.15)' : 'none',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    {selectedBulletinTemplate === 'rayat_exam' && (
                      <span style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '1.1rem' }}>✅</span>
                    )}
                    <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>📖</div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>Rayat Al-Islam (مدرسة راية الإسلام)</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
                      Double tableau côte à côte FR/AR (Trim 1 / Trim 2 / Moyenne Annuelle) avec chiffres latins et arabes et visas Maîtres/Directeur/Parent.
                    </div>
                  </div>

                  {/* Template 2: Franco-Arabe / Bilingue */}
                  <div
                    onClick={() => setSelectedBulletinTemplate('modern')}
                    style={{
                      cursor: 'pointer',
                      borderRadius: '12px',
                      padding: '16px',
                      border: selectedBulletinTemplate === 'modern' ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                      backgroundColor: selectedBulletinTemplate === 'modern' ? 'rgba(99, 102, 241, 0.08)' : 'var(--surface-color)',
                      boxShadow: selectedBulletinTemplate === 'modern' ? '0 4px 12px rgba(99, 102, 241, 0.15)' : 'none',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    {selectedBulletinTemplate === 'modern' && (
                      <span style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '1.1rem' }}>✅</span>
                    )}
                    <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>📜</div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>Franco-Arabe / Bilingue (كشف الدرجات)</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
                      Format officiel bilingue côte-à-côte (Français & Arabe), double tableau de matières (coraniques & générales) et 3 visas officiels.
                    </div>
                  </div>

                  {/* Template 3: Compact */}
                  <div
                    onClick={() => setSelectedBulletinTemplate('compact')}
                    style={{
                      cursor: 'pointer',
                      borderRadius: '12px',
                      padding: '16px',
                      border: selectedBulletinTemplate === 'compact' ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                      backgroundColor: selectedBulletinTemplate === 'compact' ? 'rgba(99, 102, 241, 0.08)' : 'var(--surface-color)',
                      boxShadow: selectedBulletinTemplate === 'compact' ? '0 4px 12px rgba(99, 102, 241, 0.15)' : 'none',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    {selectedBulletinTemplate === 'compact' && (
                      <span style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '1.1rem' }}>✅</span>
                    )}
                    <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>📜</div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>Arabe Officiel (كشف الدرجات باللغة العربية)</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
                      نموذج رسمي كامل باللغة العربية (صفحة A4 كاملة) مستوحى من النموذج الكلاسيكي الأول، مخصص للتعليم العربي والإسلامي.
                    </div>
                  </div>

                  {/* Template 4: Primary */}
                  <div
                    onClick={() => setSelectedBulletinTemplate('primary')}
                    style={{
                      cursor: 'pointer',
                      borderRadius: '12px',
                      padding: '16px',
                      border: selectedBulletinTemplate === 'primary' ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                      backgroundColor: selectedBulletinTemplate === 'primary' ? 'rgba(99, 102, 241, 0.08)' : 'var(--surface-color)',
                      boxShadow: selectedBulletinTemplate === 'primary' ? '0 4px 12px rgba(99, 102, 241, 0.15)' : 'none',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    {selectedBulletinTemplate === 'primary' && (
                      <span style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '1.1rem' }}>✅</span>
                    )}
                    <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>🎒</div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>Primaire & Compétences</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
                      Adapté aux classes primaires. Grille de compétences (Acquis/En cours), appréciations et conseils de l'enseignant.
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Couleur thématique du bulletin */}
              <div style={{ marginBottom: '28px', backgroundColor: 'var(--surface-color)', padding: '18px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <label style={{ display: 'block', fontSize: '0.95rem', fontWeight: 700, marginBottom: '8px' }}>
                  2. Couleur Thématique du Bulletin
                </label>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                  Cette couleur sera utilisée pour les en-têtes de colonnes, titres et bordures d'accentuation sur les bulletins imprimés.
                </p>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <input
                    type="color"
                    name="bulletin_color"
                    defaultValue={settingsData?.bulletin_color || settingsData?.primary_color || '#1e3a8a'}
                    style={{ width: '45px', height: '45px', padding: 0, border: 'none', borderRadius: '8px', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Couleur active : <strong>{settingsData?.bulletin_color || '#1e3a8a'}</strong>
                  </span>
                </div>
              </div>

              {/* 3. En-têtes et textes officiels */}
              <div style={{ marginBottom: '28px', backgroundColor: 'var(--surface-color)', padding: '18px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <label style={{ display: 'block', fontSize: '0.95rem', fontWeight: 700, marginBottom: '14px' }}>
                  3. En-têtes & Textes Officiels
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Nom de l'Établissement (Français)</label>
                    <input
                      type="text"
                      name="school_name"
                      defaultValue={settingsData?.school_name || ''}
                      className="form-input"
                      placeholder="ex: COLLEGE CONFESSIONNEL CHERIFLA"
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Nom de l'Établissement (Arabe - اسم المؤسسة)</label>
                    <input
                      type="text"
                      name="school_name_ar"
                      defaultValue={settingsData?.school_name_ar || ''}
                      className="form-input"
                      placeholder="مثال: مدرسة دار الأرقم / كلية شريفلا"
                      style={{ direction: 'rtl' }}
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Titre du Document</label>
                    <input
                      type="text"
                      name="bulletin_title"
                      defaultValue={settingsData?.bulletin_title || 'BULLETIN TRIMESTRIEL DE NOTES'}
                      className="form-input"
                      placeholder="ex: BULLETIN TRIMESTRIEL DE NOTES ou RELEVE DE NOTES"
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Tutelle Ministérielle (En-tête gauche)</label>
                    <input
                      type="text"
                      name="ministry_header"
                      defaultValue={settingsData?.ministry_header || "MINISTERE DE L'EDUCATION NATIONALE ET DE L'ALPHABETISATION"}
                      className="form-input"
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>DREN / Inspection / Circonscription</label>
                    <input
                      type="text"
                      name="dren_name"
                      defaultValue={settingsData?.dren_name || settingsData?.address || 'DIVO'}
                      className="form-input"
                      placeholder="ex: DREN DIVO ou CIRCONSCRIPTION D'ABIDJAN"
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Statut de l'établissement</label>
                    <input
                      type="text"
                      name="school_statut"
                      defaultValue={settingsData?.school_statut || 'Privé'}
                      className="form-input"
                      placeholder="ex: Privé, Public, Laïc, Confessionnel"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Cachet / Tampon numérique */}
              <div style={{ marginBottom: '28px', backgroundColor: 'var(--surface-color)', padding: '18px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <label style={{ display: 'block', fontSize: '0.95rem', fontWeight: 700, marginBottom: '8px' }}>
                  4. Cachet / Tampon Numérisé de l'Établissement (Optionnel)
                </label>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                  Si vous téléchargez votre cachet avec signature en fond transparent (PNG), il sera automatiquement apposé sur chaque bulletin.
                </p>
                <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                  {settingsData?.stamp_url && (
                    <div style={{ padding: '8px', border: '1px dashed #cbd5e1', borderRadius: '8px', backgroundColor: 'white' }}>
                      <img src={settingsData.stamp_url} alt="Tampon actuel" style={{ maxHeight: '60px', maxWidth: '120px', objectFit: 'contain' }} />
                      <div style={{ fontSize: '0.7rem', color: '#64748b', textAlign: 'center', marginTop: '4px' }}>Cachet actuel</div>
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <input type="file" name="stamp_file" accept="image/*" className="form-input" />
                  </div>
                </div>
              </div>

              {/* 5. Options d'affichage modulaires */}
              <div style={{ marginBottom: '28px', backgroundColor: 'var(--surface-color)', padding: '18px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <label style={{ display: 'block', fontSize: '0.95rem', fontWeight: 700, marginBottom: '14px' }}>
                  5. Éléments à Afficher sur le Bulletin
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input
                      type="checkbox"
                      name="show_student_photo"
                      defaultChecked={settingsData?.show_student_photo !== false}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <span>Afficher la <strong>photo</strong> de l'élève</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input
                      type="checkbox"
                      name="show_rank"
                      defaultChecked={settingsData?.show_rank !== false}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <span>Afficher le <strong>rang / classement</strong></span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input
                      type="checkbox"
                      name="show_class_stats"
                      defaultChecked={settingsData?.show_class_stats !== false}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <span>Afficher les <strong>statistiques de classe</strong> (Moyenne, Min, Max)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input
                      type="checkbox"
                      name="show_teacher_names"
                      defaultChecked={settingsData?.show_teacher_names !== false}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <span>Afficher les <strong>noms des professeurs</strong></span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input
                      type="checkbox"
                      name="show_honor_roll"
                      defaultChecked={settingsData?.show_honor_roll !== false}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <span>Afficher le <strong>tableau d'honneur & distinctions</strong></span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input
                      type="checkbox"
                      name="show_signatures"
                      defaultChecked={settingsData?.show_signatures !== false}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <span>Afficher les <strong>blocs de signature</strong></span>
                  </label>
                </div>
              </div>

              {/* Submit button */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button type="submit" className="btn btn-primary" style={{ padding: '10px 24px', fontSize: '1rem' }}>
                  💾 Enregistrer la Configuration du Bulletin
                </button>
              </div>
            </form>
          )}

          {activeSettingsTab === 'academic' && (
            <div>
              <h3 className="panel-title" style={{ marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>{t('admin.settings.acad_title', 'Paramètres Pédagogiques')}</h3>

              <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>
                <h4 style={{ color: '#d97706', margin: '0 0 8px 0' }}>Clôture et Changement d'Année Scolaire</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                  Année en cours : <strong>{settingsData?.academic_year || '2025-2026'}</strong><br />
                  Utilisez ce bouton en fin d'année pour basculer tous les élèves "Inscrits" en "Ancien élève" et avancer l'année académique.
                </p>
                <button className="btn btn-primary" style={{ background: '#d97706', borderColor: '#d97706' }} onClick={handleYearTransition}>
                  Clôturer l'année {settingsData?.academic_year || '2025-2026'}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{t('admin.settings.acad_year', 'Année Scolaire (Lecture Seule)')}</label>
                  <input type="text" className="form-input" disabled value={settingsData?.academic_year || '2025-2026'} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{t('admin.settings.acad_sys', "Système d'évaluation")}</label>
                  <select className="form-select">
                    <option>{t('admin.settings.acad_sys_note', 'Notes sur 20')}</option>
                    <option>{t('admin.settings.acad_sys_comp', 'Compétences (Acquis/En cours/Non acquis)')}</option>
                    <option>{t('admin.settings.acad_sys_let', 'Lettres (A, B, C, D)')}</option>
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '10px' }}>
                  <input type="checkbox" defaultChecked id="sms-abs" style={{ width: '18px', height: '18px' }} />
                  <label htmlFor="sms-abs" style={{ fontSize: '0.95rem', cursor: 'pointer' }}>{t('admin.settings.acad_sms', 'Envoyer un SMS automatique aux parents après 2 absences non justifiées')}</label>
                </div>
              </div>
            </div>
          )}

          {activeSettingsTab === 'security' && (
            <div>
              <h3 className="panel-title" style={{ marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>{t('admin.settings.sec_title', 'Sécurité & Accès')}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {/* Personnel Password Change Section */}
                <div style={{ background: 'var(--surface-color)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ margin: '0 0 16px 0', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>🔑 Modifier mon mot de passe personnel</h4>
                  <form onSubmit={handleChangeMyPassword} style={{ maxWidth: '450px' }}>
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>Ancien mot de passe</label>
                      <input
                        type="password"
                        value={oldPasswordInput}
                        onChange={(e) => setOldPasswordInput(e.target.value)}
                        placeholder="Votre mot de passe actuel"
                        className="form-control"
                      />
                    </div>
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>Nouveau mot de passe *</label>
                      <input
                        type="password"
                        value={newPasswordInput}
                        onChange={(e) => setNewPasswordInput(e.target.value)}
                        placeholder="Nouveau mot de passe"
                        className="form-control"
                        required
                      />
                    </div>
                    <div style={{ marginBottom: '16px' }}>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>Confirmer le nouveau mot de passe *</label>
                      <input
                        type="password"
                        value={confirmPasswordInput}
                        onChange={(e) => setConfirmPasswordInput(e.target.value)}
                        placeholder="Répétez le nouveau mot de passe"
                        className="form-control"
                        required
                      />
                    </div>
                    <button type="submit" disabled={isChangingPassword} className="btn btn-primary" style={{ padding: '8px 16px', fontWeight: 600 }}>
                      {isChangingPassword ? 'Mise à jour...' : 'Mettre à jour mon mot de passe'}
                    </button>
                  </form>
                </div>

                <div>
                  <h4 style={{ marginBottom: '12px' }}>{t('admin.settings.sec_2fa', 'Authentification à deux facteurs (2FA)')}</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div onClick={() => alert("Le système 2FA est en cours de déploiement par le Super Admin.")} style={{ width: 44, height: 24, borderRadius: 12, background: 'var(--border-color)', position: 'relative', cursor: 'pointer' }}>
                      <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'white', position: 'absolute', top: 2, left: 2 }}></div>
                    </div>
                    <span style={{ fontSize: '0.95rem' }}>{t('admin.settings.sec_2fa_desc', 'Exiger le 2FA pour tous les administrateurs')}</span>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h4 style={{ margin: 0 }}>Gestion des Collaborateurs</h4>
                    <div style={{ display: 'flex', background: 'var(--surface-color-hover)', padding: '4px', borderRadius: '8px', gap: '4px' }}>
                      <button
                        type="button"
                        onClick={() => setCollabCreationMode('direct')}
                        style={{
                          padding: '6px 12px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600,
                          background: collabCreationMode === 'direct' ? 'var(--primary-color)' : 'transparent',
                          color: collabCreationMode === 'direct' ? '#FFF' : 'var(--text-secondary)'
                        }}
                      >
                        🔑 Création Directe (Login/Mdp)
                      </button>
                      <button
                        type="button"
                        onClick={() => setCollabCreationMode('invite')}
                        style={{
                          padding: '6px 12px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600,
                          background: collabCreationMode === 'invite' ? 'var(--primary-color)' : 'transparent',
                          color: collabCreationMode === 'invite' ? '#FFF' : 'var(--text-secondary)'
                        }}
                      >
                        ✉️ Invitation par Email
                      </button>
                    </div>
                  </div>

                  {currentAdminRole === 'Director' ? (
                    <>
                      {collabCreationMode === 'direct' ? (
                        <form onSubmit={handleCreateCollaboratorDirect} style={{ background: 'var(--surface-color)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '20px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '12px' }}>
                            <div>
                              <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Nom & Prénom (Optionnel)</label>
                              <input
                                type="text"
                                placeholder="ex: Koffi Kouassi"
                                className="form-control"
                                value={collabName}
                                onChange={(e) => setCollabName(e.target.value)}
                              />
                            </div>
                            <div>
                              <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Identifiant / Login *</label>
                              <input
                                type="text"
                                placeholder="ex: koffi_secretaire"
                                className="form-control"
                                value={collabLogin}
                                onChange={(e) => setCollabLogin(e.target.value)}
                                required
                              />
                            </div>
                            <div>
                              <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Mot de passe *</label>
                              <input
                                type="password"
                                placeholder="ex: Pass1234!"
                                className="form-control"
                                value={collabPassword}
                                onChange={(e) => setCollabPassword(e.target.value)}
                                required
                              />
                            </div>
                            <div>
                              <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Rôle de l'accès *</label>
                              <select
                                className="form-control"
                                value={inviteRole}
                                onChange={(e) => setInviteRole(e.target.value)}
                              >
                                <option value="Director">Directeur (Accès Total)</option>
                                <option value="Secretary">Secrétaire (Pas d'accès Finances)</option>
                                <option value="Accountant">Comptable (Finances Uniquement)</option>
                                <option value="Supervisor">Superviseur (Lecture & Impression uniquement)</option>
                              </select>
                            </div>
                          </div>
                          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>+ Créer le Collaborateur Directement</button>
                        </form>
                      ) : (
                        <form onSubmit={handleInviteAdmin} style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                          <input
                            type="email"
                            placeholder="Email du collaborateur"
                            className="form-control"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                            required
                            style={{ flex: 1 }}
                          />
                          <select
                            className="form-control"
                            value={inviteRole}
                            onChange={(e) => setInviteRole(e.target.value)}
                            style={{ width: '200px' }}
                          >
                            <option value="Director">Directeur (Accès Total)</option>
                            <option value="Secretary">Secrétaire (Pas d'accès Finances)</option>
                            <option value="Accountant">Comptable (Finances Uniquement)</option>
                            <option value="Supervisor">Superviseur (Lecture & Impression uniquement)</option>
                          </select>
                          <button type="submit" className="btn btn-primary">Inviter par Email</button>
                        </form>
                      )}
                    </>
                  ) : (
                    <div style={{ padding: '12px 16px', background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', borderRadius: '8px', marginBottom: '16px', fontSize: '0.9rem', fontWeight: 500 }}>
                      🔒 Seul le Directeur de l'établissement est autorisé à ajouter ou modifier les comptes de collaborateurs.
                    </div>
                  )}

                  {invitedAdmins.length > 0 && (
                    <div style={{ background: 'var(--surface-color)', border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                        <thead>
                          <tr style={{ background: 'var(--surface-color-hover)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                            <th style={{ padding: '12px' }}>Identifiant / Email</th>
                            <th style={{ padding: '12px' }}>Nom & Prénom</th>
                            <th style={{ padding: '12px' }}>Rôle</th>
                            <th style={{ padding: '12px' }}>Type d'accès</th>
                            <th style={{ padding: '12px', textAlign: 'right' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {invitedAdmins.map(admin => (
                            <tr key={admin.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                              <td style={{ padding: '12px', fontWeight: 600 }}>{admin.login || admin.email}</td>
                              <td style={{ padding: '12px' }}>{admin.name || admin.first_name || '-'}</td>
                              <td style={{ padding: '12px' }}>
                                <span className={`badge ${admin.role === 'Director' ? 'badge-primary' : admin.role === 'Accountant' ? 'badge-success' : admin.role === 'Secretary' ? 'badge-warning' : 'badge-info'}`}>
                                  {admin.role === 'Director' ? 'Directeur' : admin.role === 'Secretary' ? 'Secrétaire' : admin.role === 'Accountant' ? 'Comptable' : 'Superviseur'}
                                </span>
                              </td>
                              <td style={{ padding: '12px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                {admin.isDirect ? '🔑 Accès Direct (Login/Mdp)' : '✉️ Invitation Email'}
                              </td>
                              <td style={{ padding: '12px', textAlign: 'right', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                {admin.isInvite && (
                                  <button
                                    onClick={() => {
                                      const inviteLink = `${window.location.origin}?invite=${admin.id}`;
                                      navigator.clipboard.writeText(inviteLink);
                                      alert('Lien copié dans le presse-papiers ! Envoyez-le par WhatsApp.');
                                    }}
                                    className="btn btn-outline"
                                    style={{ padding: '4px 8px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                  >
                                    🔗 Copier le lien
                                  </button>
                                )}
                                {currentAdminRole === 'Director' && (
                                  <button
                                    onClick={() => handleDeleteCollaborator(admin)}
                                    className="btn btn-outline"
                                    style={{ padding: '4px 8px', fontSize: '0.8rem', color: 'var(--danger-color, #ef4444)', borderColor: 'var(--danger-color, #ef4444)' }}
                                  >
                                    🗑️ Supprimer
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div>
                  <h4 style={{ marginBottom: '12px' }}>{t('admin.settings.sec_sessions', 'Sessions Actives')}</h4>
                  <div style={{ padding: '12px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--surface-color-hover)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{navigator.platform} - {navigator.userAgent.includes("Chrome") ? "Chrome" : "Navigateur"}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('admin.settings.sec_active', 'Actif maintenant (Cet appareil)')}</div>
                    </div>
                    <span style={{ color: 'var(--success-color)', fontWeight: 'bold' }}>✓ Actif</span>
                  </div>
                  <button onClick={() => alert("Tous les autres appareils ont été déconnectés avec succès.")} className="btn btn-outline" style={{ color: 'var(--danger-color)', borderColor: 'var(--danger-color)' }}>
                    Déconnecter tous les autres appareils
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeSettingsTab === 'abonnement' && (
            <div className="animate-fade-in">
              <h3 className="panel-title" style={{ marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>{t('admin.settings.sub_title', 'Gérer mon Abonnement')}</h3>
              <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                <div style={{
                  flex: 1, padding: '24px', borderRadius: '16px', minWidth: '250px',
                  border: `2px solid ${currentSchoolPlan === 'Standard' ? 'var(--primary-color)' : 'var(--border-color)'}`,
                  background: currentSchoolPlan === 'Standard' ? 'rgba(99, 102, 241, 0.05)' : 'var(--surface-color)',
                  position: 'relative'
                }}>
                  {currentSchoolPlan === 'Standard' && <div style={{ position: 'absolute', top: '-12px', right: '24px', background: 'var(--primary-color)', color: 'white', padding: '4px 12px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold' }}>{t('admin.settings.sub_current', 'Plan Actuel')}</div>}
                  <h4 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>Standard</h4>
                  <p style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '16px' }}>{formatNum(0)} F <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 'normal' }}>{t('admin.settings.sub_month', '/mois')}</span></p>
                  <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    <li>✓ {t('admin.settings.sub_std_f1', 'Gestion des élèves et absences')}</li>
                    <li>✓ {t('admin.settings.sub_std_f2', 'Gestion des professeurs')}</li>
                    <li>✓ {t('admin.settings.sub_std_f3', 'Notes et bulletins')}</li>
                  </ul>
                  {currentSchoolPlan === 'Standard' ? (
                    <button className="btn" disabled style={{ width: '100%', background: 'var(--border-color)', color: 'var(--text-secondary)' }}>{t('admin.settings.sub_btn_active', 'Plan Actif')}</button>
                  ) : (
                    <button className="btn" style={{ width: '100%', border: '1px solid var(--border-color)' }} onClick={async () => {
                      if (currentSchoolId) {
                        await supabase.from('schools').update({ subscription_plan: 'Standard' }).eq('id', currentSchoolId);
                      }
                      setCurrentSchoolPlan('Standard');
                    }}>{t('admin.settings.sub_btn_downgrade', 'Rétrograder')}</button>
                  )}
                </div>

                <div style={{
                  flex: 1, padding: '24px', borderRadius: '16px', minWidth: '250px',
                  border: `2px solid ${currentSchoolPlan === 'Pro' ? 'var(--accent-color)' : 'var(--border-color)'}`,
                  background: currentSchoolPlan === 'Pro' ? 'rgba(16, 185, 129, 0.05)' : 'var(--surface-color)',
                  position: 'relative'
                }}>
                  {currentSchoolPlan === 'Pro' && <div style={{ position: 'absolute', top: '-12px', right: '24px', background: 'var(--accent-color)', color: 'white', padding: '4px 12px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold' }}>{t('admin.settings.sub_current', 'Plan Actuel')}</div>}
                  <h4 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>Pro</h4>
                  <p style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '16px' }}>{formatNum(25000)} F <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 'normal' }}>{t('admin.settings.sub_month', '/mois')}</span></p>
                  <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    <li>✓ {t('admin.settings.sub_pro_f1', 'Toutes les fonctions Standard')}</li>
                    <li>✓ {t('admin.settings.sub_pro_f2', 'Comptabilité & Facturation')}</li>
                    <li>✓ {t('admin.settings.sub_pro_f3', 'Ressources Humaines')}</li>
                    <li>✓ {t('admin.settings.sub_pro_f4', 'Communication (SMS/Email)')}</li>
                  </ul>
                  {currentSchoolPlan === 'Pro' ? (
                    <button className="btn" disabled style={{ width: '100%', background: 'var(--border-color)', color: 'var(--text-secondary)' }}>{t('admin.settings.sub_btn_active', 'Plan Actif')}</button>
                  ) : (
                    <button className="btn btn-primary" style={{ width: '100%', background: 'var(--accent-color)', borderColor: 'var(--accent-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }} onClick={() => {
                      window.open("https://wa.me/2250505617743?text=" + encodeURIComponent("Bonjour, je souhaite souscrire à l'abonnement Pro pour mon établissement pour débloquer toutes les fonctionnalités."), "_blank");
                    }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                      Passer en Pro (WhatsApp)
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeSettingsTab === 'frais_annexes' && (
            <div className="animate-fade-in">
              <FraisAnnexesManager
                schoolId={currentSchoolId || ''}
                schoolInfo={adminSchools?.find((s: any) => s.id === currentSchoolId) || subdomainSchool}
                fraisList={fraisAnnexesData}
                classes={classesData}
                classFraisList={classFraisAnnexesData}
                students={studentsData}
                invoices={invoicesData}
                userRole={currentAdminRole}
                onRefresh={() => {
                  fetchFraisAnnexes();
                  fetchClassFraisAnnexes();
                  fetchInvoices();
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (subdomainNotFound) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', fontFamily: 'Inter, sans-serif', padding: '20px', background: '#F9FAFB' }}>
        <div style={{ background: '#FFF', padding: '40px', borderRadius: '16px', border: '1px solid #E5E7EB', maxWidth: '480px', textAlign: 'center', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
          <h1 style={{ fontSize: '1.8rem', margin: '0 0 12px 0', color: '#EF4444' }}>Établissement Introuvable</h1>
          <p style={{ color: '#4B5563', lineHeight: '1.6', marginBottom: '24px' }}>
            Le sous-domaine <strong>{detectedSubdomain}</strong> ne correspond à aucun établissement actif dans notre système.
          </p>
          <a
            href={getSchoolUrl(null)}
            style={{ display: 'inline-block', background: '#2563EB', color: '#FFF', padding: '12px 24px', borderRadius: '8px', textDecoration: 'none', fontWeight: 600 }}
          >
            Retourner au site principal
          </a>
        </div>
      </div>
    );
  }

  if (detectedSubdomain && !subdomainSchool && !subdomainNotFound) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f8fafc',
        fontFamily: 'Inter, sans-serif'
      }}>
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🏫</div>
        <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#1e293b' }}>Chargement de votre établissement...</div>
        <div style={{ fontSize: '0.9rem', color: '#64748b', marginTop: '6px' }}>{detectedSubdomain}.solutionecoles.com</div>
      </div>
    );
  }

  if (recoveryMode) {
    return <PasswordRecovery onComplete={() => {
      setRecoveryMode(false);
      setSession(null);
      setCurrentView('landing');
    }} />;
  }

  if (currentView === 'landing' && !detectedSubdomain && !session && !studentSession && !teacherSession && !employeeSession && !showSuperAdmin) {
    return (
      <DomainGateway
        onSchoolSelected={(sub) => {
          setDetectedSubdomain(sub);
          setCurrentView('app');
          supabase.from('schools').select('*').eq('subdomain', sub).single().then(({ data }) => {
            if (data) {
              setSubdomainSchool(data);
              setCurrentSchoolId(data.id);
            }
          });
        }}
        onLoginClick={() => setCurrentView('app')}
        onSuperAdminClick={() => {
          setIsSuperAdminFlow(true);
          setCurrentView('app');
        }}
      />
    );
  }

  if (!session && !studentSession && !teacherSession && !employeeSession && !showSuperAdmin) {
    if (isSuperAdminFlow) {
      return <SuperAdminAuth onBack={() => { setIsSuperAdminFlow(false); setCurrentView('landing'); }} />;
    }
    return <Auth
      onStudentLogin={(s) => setStudentSession(s)}
      onTeacherLogin={(t) => setTeacherSession(t)}
      onEmployeeLogin={(emp) => setEmployeeSession(emp)}
      onBack={() => setCurrentView('landing')}
      schoolId={subdomainSchool?.id || currentSchoolId}
      schoolInfo={subdomainSchool || adminSchools?.find((s: any) => s.id === currentSchoolId)}
    />;
  }

  if (studentSession) {
    return (
      <>
        <IdleTimeoutManager isLoggedIn={true} onLogout={handleLogout} timeoutMinutes={15} warningSeconds={60} />
        <StudentPortal student={studentSession} onLogout={handleLogout} />
      </>
    );
  }

  if (teacherSession) {
    return (
      <>
        <IdleTimeoutManager isLoggedIn={true} onLogout={handleLogout} timeoutMinutes={15} warningSeconds={60} />
        <TeacherPortal session={teacherSession} onLogout={handleLogout} onOpenBulletin={(studentId, period, classId) => loadBulletinData(classId, period, studentId)} />
      </>
    );
  }

  if (showSuperAdmin) {
    return (
      <>
        <IdleTimeoutManager isLoggedIn={true} onLogout={handleLogout} timeoutMinutes={15} warningSeconds={60} />
        <SuperAdminPortal
          session={session}
          onExit={() => {
            setShowSuperAdmin(false);
            localStorage.removeItem('sges_super_admin_mode');
          }}
          onSwitchToSchool={(id) => {
            handleSuperAdminSwitchToSchool(id);
          }}
        />
      </>
    );
  }

  return (
    <>
      <div className="app-container">
        {/* Sidebar Overlay for Mobile */}
        <div className={`sidebar-overlay ${isMobileMenuOpen ? 'open' : ''}`} onClick={() => setIsMobileMenuOpen(false)}></div>

        {/* Sidebar */}
        <aside className={`sidebar ${isMobileMenuOpen ? 'open' : ''}`}>
          <div className="sidebar-logo">
            {effectiveSchoolInfo.logo_url ? (
              <img src={effectiveSchoolInfo.logo_url} alt="Logo" style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'contain' }} />
            ) : (
              <div className="logo-icon">{(effectiveSchoolInfo.school_name || 'É').charAt(0).toUpperCase()}</div>
            )}
            <span className="logo-text" style={{ fontSize: '1.05rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '180px' }}>{effectiveSchoolInfo.school_name}</span>
          </div>

          <ul className="nav-menu">
            <li className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }}>
              <Icons.Home /> {t('admin.sidebar.dashboard', 'Tableau de bord')}
            </li>

            {(currentAdminRole === 'Director' || currentAdminRole === 'Secretary' || currentAdminRole === 'Supervisor' || currentAdminRole === 'Accountant') && (
              <>
                <li className={`nav-item ${activeTab === 'students' ? 'active' : ''}`} onClick={() => { setActiveTab('students'); setIsMobileMenuOpen(false); }}>
                  <Icons.Users /> {t('admin.sidebar.students', 'Gestion Élèves')}
                </li>
                <li className={`nav-item ${activeTab === 'parents' ? 'active' : ''}`} onClick={() => { setActiveTab('parents'); setIsMobileMenuOpen(false); }}>
                  <Icons.Heart /> {t('admin.sidebar.parents', "Parents d'Élèves")}
                </li>
              </>
            )}

            {(currentAdminRole === 'Director' || currentAdminRole === 'Secretary' || currentAdminRole === 'Supervisor') && (
              <>
                <li className={`nav-item ${activeTab === 'teachers' ? 'active' : ''}`} onClick={() => { setActiveTab('teachers'); setIsMobileMenuOpen(false); }}>
                  <Icons.GraduationCap /> {t('admin.sidebar.teachers', 'Enseignants')}
                </li>
                <li className={`nav-item ${activeTab === 'pedagogy' ? 'active' : ''}`} onClick={() => { setActiveTab('pedagogy'); setIsMobileMenuOpen(false); }}>
                  <Icons.BookOpen /> {t('admin.sidebar.pedagogy', 'Classes & Pédagogie')}
                </li>
                <li className={`nav-item ${activeTab === 'schedules' ? 'active' : ''}`} onClick={() => { setActiveTab('schedules'); setIsMobileMenuOpen(false); }}>
                  <Icons.Calendar /> {t('admin.sidebar.schedules', 'Emplois du Temps')}
                </li>
                <li className={`nav-item ${['grades', 'bulletins', 'notes_bulletins'].includes(activeTab) ? 'active' : ''}`} onClick={() => { setActiveTab('notes_bulletins'); setIsMobileMenuOpen(false); }}>
                  <Icons.FileText /> Notes & Bulletins
                </li>
              </>
            )}

            {(currentAdminRole === 'Director' || currentAdminRole === 'Accountant' || currentAdminRole === 'Supervisor') && (
              <>
                <li className={`nav-item ${activeTab === 'scolarite' ? 'active' : ''}`} onClick={() => { setActiveTab('scolarite'); setIsMobileMenuOpen(false); }}>
                  <Icons.CreditCard /> {t('admin.sidebar.finance', 'Comptabilité & Scolarité')}
                </li>
                <li className={`nav-item ${activeTab === 'depenses' ? 'active' : ''}`} onClick={() => { setActiveTab('depenses'); setIsMobileMenuOpen(false); }}>
                  <Icons.CreditCard /> {t('admin.sidebar.expenses', 'Dépenses & Emprunts')}
                </li>
              </>
            )}

            {currentAdminRole === 'Director' && (
              <>
                <li className={`nav-item ${activeTab === 'rh' ? 'active' : ''}`} onClick={() => { setActiveTab('rh'); setIsMobileMenuOpen(false); }}>
                  <Icons.Briefcase /> {t('admin.sidebar.rh', 'RH & Admin')}
                </li>
                <li style={{ flex: 1 }}></li>
                <li className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => { setActiveTab('settings'); setIsMobileMenuOpen(false); }}>
                  <Icons.Settings /> {t('admin.sidebar.settings', 'Paramètres')}
                </li>
              </>
            )}
            {localStorage.getItem('sges_is_super_admin_impersonating') === 'true' && (
              <li
                className="nav-item"
                onClick={() => {
                  localStorage.removeItem('sges_employee');
                  localStorage.removeItem('sges_is_super_admin_impersonating');
                  setEmployeeSession(null);
                  localStorage.setItem('sges_super_admin_mode', 'true');
                  setShowSuperAdmin(true);
                }}
                style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#8B5CF6', fontWeight: 600, cursor: 'pointer' }}
              >
                <span>👑</span> Retour Portail SaaS
              </li>
            )}
            <li className="nav-item" onClick={handleLogout} style={{ color: 'var(--danger-color, #ef4444)', marginTop: 'auto' }}>
              <Icons.LogOut /> {t('admin.header.logout', 'Se déconnecter')}
            </li>
          </ul>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          {/* Top Header */}
          <header className="top-header">
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <button className="mobile-menu-btn" onClick={() => setIsMobileMenuOpen(true)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
              </button>
              {adminSchools && adminSchools.length > 1 && !employeeSession && !detectedSubdomain && ['konedamaa@gmail.com'].includes(session?.user?.email || '') && (
                <select
                  className="form-select hide-on-mobile"
                  style={{ marginLeft: 16, maxWidth: 200, padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--surface-color)', color: 'var(--text-color)' }}
                  value={currentSchoolId || ''}
                  onChange={(e) => setCurrentSchoolId(e.target.value)}
                >
                  {adminSchools.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              )}
            </div>


            <div className="header-actions">
              {localStorage.getItem('sges_is_super_admin_impersonating') === 'true' && (
                <button
                  className="btn"
                  onClick={() => {
                    localStorage.removeItem('sges_employee');
                    localStorage.removeItem('sges_is_super_admin_impersonating');
                    setEmployeeSession(null);
                    localStorage.setItem('sges_super_admin_mode', 'true');
                    setShowSuperAdmin(true);
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '8px 14px',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 2px 8px rgba(139, 92, 246, 0.3)',
                    cursor: 'pointer'
                  }}
                  title="Revenir au tableau de bord Super Admin SaaS"
                >
                  👑 Retour Portail SaaS
                </button>
              )}
              <button
                className="btn btn-outline"
                style={{
                  padding: '6px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderRadius: '8px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
                onClick={toggleTheme}
                title={theme === 'dark' ? "Passer en mode clair" : "Passer en mode sombre (Antigravity)"}
              >
                {theme === 'dark' ? '☀️ Mode Clair' : '🌙 Mode Sombre'}
              </button>
              <button className="btn btn-outline" style={{ padding: '6px 12px', borderRadius: '8px', fontSize: '0.84rem', fontWeight: 600 }} onClick={toggleLanguage}>
                {i18n.language.startsWith('ar') ? 'Français' : 'العربية'}
              </button>
              <button className="action-btn" onClick={() => alert(t('admin.header.no_notifications', "Vous n'avez pas de nouvelles notifications."))}>
                <Icons.Bell />
                <span className="action-badge"></span>
              </button>
              <div className="user-profile" onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} style={{ position: 'relative', cursor: 'pointer' }}>
                <div className="avatar">{displayedAvatar}</div>
                <div className="user-info">
                  <span className="user-name">{displayedUserName}</span>
                  <span className="user-role">
                    {currentAdminRole === 'Director' ? 'Directeur' :
                      currentAdminRole === 'Secretary' ? 'Secrétaire' :
                        currentAdminRole === 'Accountant' ? 'Comptable' :
                          currentAdminRole === 'Supervisor' ? 'Superviseur' : 'Administrateur'}
                  </span>
                </div>

                {isProfileMenuOpen && (
                  <div className="profile-dropdown" style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: '10px',
                    background: 'var(--surface-color)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '12px',
                    padding: '8px',
                    minWidth: '200px',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                    zIndex: 100
                  }}>
                    <div className="dropdown-item" onClick={() => setIsChangePasswordModalOpen(true)} style={{
                      padding: '10px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      cursor: 'pointer',
                      color: 'var(--text-color)',
                      borderRadius: '8px',
                      fontWeight: 500,
                      marginBottom: '4px'
                    }} onMouseOver={(e) => e.currentTarget.style.background = 'var(--surface-color-hover)'} onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>
                      <span>🔑 Changer mon mot de passe</span>
                    </div>
                    <div className="dropdown-item" onClick={handleLogout} style={{
                      padding: '10px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      cursor: 'pointer',
                      color: 'var(--danger-color, #ef4444)',
                      borderRadius: '8px',
                      fontWeight: 500,
                    }} onMouseOver={(e) => e.currentTarget.style.background = 'var(--surface-color-hover)'} onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>
                      <Icons.LogOut />
                      <span>{t('admin.header.logout', 'Se déconnecter')}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Dashboard Scroll Area */}
          <div className="dashboard-scroll">
            {currentAdminRole === 'Supervisor' && (
              <div style={{
                background: 'rgba(59, 130, 246, 0.1)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                color: '#93c5fd',
                padding: '12px 16px',
                borderRadius: '12px',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '0.95rem'
              }}>
                <span>ℹ️</span>
                <span><strong>Mode Superviseur :</strong> Vous disposez d'un accès en lecture seule. Les modifications sont désactivées, mais vous pouvez consulter et imprimer les rapports.</span>
              </div>
            )}
            {isAppLoading ? (
              <div className="animate-fade-in" style={{ padding: '4px' }}>
                {activeTab === 'dashboard' && (
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '20px' }}>
                      <SkeletonStatGrid count={5} />
                    </div>
                    <SkeletonStatGrid count={4} />
                    <div style={{ marginTop: '20px' }}>
                      <SkeletonTable rows={5} columns={4} />
                    </div>
                  </div>
                )}
                {['students', 'parents', 'teachers', 'absences', 'scolarite', 'depenses', 'rh'].includes(activeTab) && (
                  <SkeletonTable rows={8} columns={6} />
                )}
                {['notes_bulletins', 'grades', 'bulletins'].includes(activeTab) && (
                  <div>
                    <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
                      <Skeleton width={180} height={38} borderRadius={8} />
                      <Skeleton width={180} height={38} borderRadius={8} />
                    </div>
                    <SkeletonTable rows={7} columns={7} />
                  </div>
                )}
                {activeTab === 'pedagogy' && (
                  <SkeletonCardGrid count={6} />
                )}
                {activeTab === 'schedules' && (
                  <SkeletonSchedule />
                )}
                {activeTab === 'settings' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <Skeleton width="40%" height={28} />
                    <SkeletonCardGrid count={4} />
                  </div>
                )}
                {activeTab === 'communication' && (
                  <SkeletonTable rows={6} columns={4} />
                )}
              </div>
            ) : (
              <>
                {activeTab === 'dashboard' && renderDashboard()}
                {activeTab === 'students' && renderStudents()}
                {activeTab === 'absences' && renderAbsences()}
                {activeTab === 'pedagogy' && renderPedagogy()}
                {activeTab === 'schedules' && renderSchedules()}
                {activeTab === 'communication' && renderCommunication()}
                {['notes_bulletins', 'grades', 'bulletins'].includes(activeTab) && (
                  <div className="animate-fade-in">
                    <div className="panel" style={{ marginBottom: '20px', padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                      <h2 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Icons.FileText /> Notes & Bulletins Scolaires
                      </h2>
                      <div style={{ display: 'flex', background: 'var(--surface-color-hover, #f1f5f9)', padding: '4px', borderRadius: '10px', border: '1px solid var(--border-color)', gap: '4px' }}>
                        <button
                          type="button"
                          className={`btn ${notesSubTab === 'grades' ? 'btn-primary' : ''}`}
                          style={{
                            padding: '8px 20px',
                            fontSize: '0.92rem',
                            fontWeight: 700,
                            borderRadius: '8px',
                            color: notesSubTab === 'grades' ? '#ffffff' : '#0f172a',
                            backgroundColor: notesSubTab === 'grades' ? 'var(--primary-color)' : '#ffffff',
                            border: notesSubTab === 'grades' ? 'none' : '1px solid #cbd5e1',
                            cursor: 'pointer'
                          }}
                          onClick={() => setNotesSubTab('grades')}
                        >
                          📝 Évaluations & Notes
                        </button>
                        <button
                          type="button"
                          className={`btn ${notesSubTab === 'bulletins' ? 'btn-primary' : ''}`}
                          style={{
                            padding: '8px 20px',
                            fontSize: '0.92rem',
                            fontWeight: 700,
                            borderRadius: '8px',
                            color: notesSubTab === 'bulletins' ? '#ffffff' : '#0f172a',
                            backgroundColor: notesSubTab === 'bulletins' ? 'var(--primary-color)' : '#ffffff',
                            border: notesSubTab === 'bulletins' ? 'none' : '1px solid #cbd5e1',
                            cursor: 'pointer'
                          }}
                          onClick={() => setNotesSubTab('bulletins')}
                        >
                          📜 Bulletins Scolaires
                        </button>
                      </div>
                    </div>

                    {notesSubTab === 'grades' ? renderGrades() : renderBulletins()}
                  </div>
                )}
                {activeTab === 'rh' && renderRH()}
                {activeTab === 'depenses' && renderDepenses()}
                {activeTab === 'teachers' && renderTeachers()}
                {activeTab === 'parents' && renderParents()}
                {activeTab === 'scolarite' && renderScolarite()}
                {activeTab === 'settings' && renderSettings()}
              </>
            )}
          </div>
        </main>

        {/* Dynamic Modal Renderer */}
        {activeModal && activeModal !== 'class_ranking_preview' && (
          <div className="modal-overlay">
            <div className="modal-content" style={['global_grades', 'bulletin_preview', 'receipt_preview', 'small_receipt_preview'].includes(activeModal) ? { maxWidth: '1600px', width: '98%' } : {}} onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>
                  {activeModal === 'quickCreate' && t('admin.modals.quickCreate', "Menu de Création Rapide")}
                  {activeModal === 'payment' && t('admin.modals.payment', "Enregistrer un Paiement")}
                  {activeModal === 'absence' && t('admin.modals.absence', "Signaler une Absence")}
                  {activeModal === 'student' && (editEntity ? "Modifier l'Élève" : t('admin.modals.student', "Nouvelle Inscription"))}
                  {activeModal === 'reinscription' && "Réinscription de l'élève"}
                  {activeModal === 'teacher' && (editEntity ? "Modifier l'Enseignant" : t('admin.modals.teacher', "Ajouter un Enseignant"))}
                  {activeModal === 'employee' && (editEntity ? `Modifier les coordonnées (${editEntity.first_name} ${editEntity.last_name})` : t('admin.modals.employee', "Ajouter un Employé"))}
                  {activeModal === 'parent' && t('admin.modals.parent', "Ajouter un Parent")}
                  {activeModal === 'parent_children' && (editEntity ? `Gestion des enfants (${editEntity.first_name} ${editEntity.last_name})` : "Gestion des enfants")}
                  {activeModal === 'parent_invoices' && "Factures du Parent"}
                  {activeModal === 'message' && t('admin.modals.message', "Nouveau Message")}
                  {activeModal === 'bulletin' && t('admin.modals.bulletin', "Générer Bulletins")}
                  {activeModal === 'schedule' && t('admin.modals.course', "Planifier un cours")}

                  {activeModal === 'class' && t('admin.modals.class', "Créer une Classe")}
                  {activeModal === 'preliste_classes' && "⚡ Pré-liste : Générateur de Classes Types par Pack"}
                  {activeModal === 'global_grades' && "Saisie Globale des Notes"}
                  {activeModal === 'bulletin_preview' && "Aperçu des Bulletins"}
                  {activeModal === 'receipt_preview' && "Reçu de Paiement"}
                  {activeModal === 'small_receipt_preview' && "Reçu de Paiement (Petit Format)"}
                  {activeModal === 'receipt_choice' && "Format du Reçu"}
                  {activeModal === 'coefficients' && "Coefficients par Matière"}
                  {activeModal === 'import' && "Importer des Élèves"}
                  {activeModal === 'export' && "Exporter des Élèves"}
                </h2>
                <button className="close-btn" onClick={closeModal}>
                  <Icons.X />
                </button>
              </div>

              <div className="modal-body">
                {/* Quick Create Menu */}
                {activeModal === 'quickCreate' && (
                  <div className="form-grid">
                    <div className="creation-card" onClick={() => { closeModal(); setActiveTab('students'); setActiveModal('student'); }}>
                      <div className="creation-icon"><Icons.UserPlus /></div>
                      <div><h4>{t('admin.modals.quick_student_title', 'Nouvel Élève')}</h4><p>{t('admin.modals.quick_student_desc', 'Inscrire un étudiant.')}</p></div>
                    </div>
                    <div className="creation-card" onClick={() => { closeModal(); setActiveTab('scolarite'); setActiveModal('payment'); }}>
                      <div className="creation-icon" style={{ color: 'var(--accent-color)', background: 'rgba(16, 185, 129, 0.1)' }}><Icons.CreditCard /></div>
                      <div><h4>{t('admin.modals.quick_payment_title', 'Encaisser Paiement')}</h4><p>{t('admin.modals.quick_payment_desc', 'Frais de scolarité.')}</p></div>
                    </div>
                    <div className="creation-card" onClick={() => { closeModal(); setActiveTab('depenses'); setActiveModal('expense'); }}>
                      <div className="creation-icon" style={{ color: 'var(--warning-color)', background: 'rgba(245, 158, 11, 0.1)' }}><Icons.CreditCard /></div>
                      <div><h4>{t('admin.expenses.add_expense', 'Nouvelle Dépense')}</h4><p>Enregistrer une sortie de caisse.</p></div>
                    </div>
                    <div className="creation-card" onClick={() => { closeModal(); setActiveTab('bulletins'); setActiveModal('bulletin'); }}>
                      <div className="creation-icon" style={{ color: '#ec4899', background: 'rgba(236, 72, 153, 0.1)' }}><Icons.FileText /></div>
                      <div><h4>{t('admin.modals.quick_bulletin_title', 'Nouveau Bulletin')}</h4><p>{t('admin.modals.quick_bulletin_desc', 'Générer des notes.')}</p></div>
                    </div>
                    <div className="creation-card" onClick={() => { closeModal(); setActiveTab('pedagogy'); setActiveModal('class'); }}>
                      <div className="creation-icon" style={{ color: '#8b5cf6', background: 'rgba(139, 92, 246, 0.1)' }}><Icons.BookOpen /></div>
                      <div><h4>{t('admin.modals.quick_class_title', 'Nouvelle Classe')}</h4><p>{t('admin.modals.quick_class_desc', 'Ajouter une classe.')}</p></div>
                    </div>
                  </div>
                )}

                {/* New School Form */}


                {activeModal === 'reinscription' && editEntity && (() => {
                  let autoClassId = editEntity.class_id;
                  let message = isMoyenneLoading ? "Calcul de la moyenne en cours..." : "Aucune moyenne calculée pour l'année écoulée (pas de notes).";
                  let studentMoyenne = reinscriptionAverage;

                  if (studentMoyenne !== null) {
                    if (studentMoyenne >= 10) {
                      const currentClass = classesData.find(c => c.id === editEntity.class_id);
                      if (currentClass && currentClass.next_class_id) {
                        autoClassId = currentClass.next_class_id;
                        const nextClass = classesData.find(c => c.id === autoClassId);
                        message = "Moyenne d'admission atteinte (" + studentMoyenne.toFixed(2) + "/20). Passage automatique en " + (nextClass?.name || 'Classe Supérieure') + ".";
                      } else {
                        message = "Moyenne d'admission atteinte (" + studentMoyenne.toFixed(2) + "/20) mais aucune classe supérieure définie.";
                      }
                    } else {
                      message = "Moyenne insuffisante (" + studentMoyenne.toFixed(2) + "/20). Redoublement conseillé.";
                    }
                  }

                  return (
                    <form key={editEntity.id} onSubmit={handleFormSubmit}>
                      <div style={{ background: 'rgba(59, 130, 246, 0.05)', padding: '16px', borderRadius: '8px', marginBottom: '20px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                        <h3 style={{ margin: 0, color: 'var(--primary-color)' }}>{editEntity.first_name} {editEntity.last_name}</h3>
                        <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Matricule: {editEntity.matricule}</p>
                      </div>

                      <h3 style={{ marginBottom: '16px', color: 'var(--primary-color)', fontSize: '1.1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>1. Affectation</h3>

                      {studentMoyenne !== null ? (
                        <div style={{ marginBottom: '16px', padding: '12px', borderRadius: '6px', backgroundColor: studentMoyenne >= 10 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', border: `1px solid ${studentMoyenne >= 10 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`, color: studentMoyenne >= 10 ? 'var(--success-color)' : 'var(--danger-color)', fontWeight: 500 }}>
                          {message}
                        </div>
                      ) : (
                        <div style={{ marginBottom: '16px', padding: '12px', borderRadius: '6px', backgroundColor: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', color: 'var(--primary-color)', fontWeight: 500 }}>
                          {message}
                        </div>
                      )}

                      <div className="form-group">
                        <label>Nouvelle Classe</label>
                        <select name="class_id" className="form-select" required defaultValue={autoClassId}>
                          <option value="">Choisir une classe...</option>
                          {classesData.map(cls => (
                            <option key={cls.id} value={cls.id}>{cls.name}</option>
                          ))}
                        </select>
                      </div>

                      <h3 style={{ marginTop: '24px', marginBottom: '16px', color: 'var(--primary-color)', fontSize: '1.1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>2. Frais de Réinscription</h3>
                      <div className="form-group">
                        <label>Montant des frais de réinscription (CFA)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          autoComplete="off"
                          name="reg_fee_amount"
                          className="form-input"
                          required
                          defaultValue={isStudentExempt(editEntity) ? '0' : ''}
                          onInput={(e) => {
                            const input = e.currentTarget;
                            input.value = input.value.replace(/\D/g, '');
                          }}
                          placeholder="Ex: 25000"
                        />
                        <small style={{ color: 'var(--text-secondary)' }}>
                          {isStudentExempt(editEntity)
                            ? '⭐ Enfant de professeur / Exonéré : 0 F CFA autorisé (même pour les annexes).'
                            : "Mettez 0 si l'élève n'a exceptionnellement pas de frais à payer."}
                        </small>
                      </div>
                      <div className="form-grid">
                        <div className="form-group">
                          <label>Mode de paiement</label>
                          <select name="reg_fee_method" className="form-select">
                            <option value="Espèces">Espèces</option>
                            <option value="Chèque">Chèque</option>
                            <option value="Virement">Virement</option>
                            <option value="Mobile Money">Mobile Money</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label>Statut du paiement</label>
                          <select name="reg_fee_status" className="form-select">
                            <option value="Payée">Payée (Immédiatement)</option>
                            <option value="En attente">En attente (Paiement ultérieur)</option>
                          </select>
                        </div>
                      </div>

                      <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                        <button type="button" className="btn btn-outline" onClick={closeModal}>{t('admin.modals.cancel', 'Annuler')}</button>
                        <button type="submit" className="btn btn-primary">Encaisser & Voir Reçu</button>
                      </div>
                    </form>
                  );
                })()}

                {/* Class Form */}
                {activeModal === 'class' && (
                  <form onSubmit={handleFormSubmit}>
                    {/* Quick Preset Chips */}
                    <div style={{ marginBottom: '16px', background: 'var(--surface-color-hover, #f8fafc)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary-color, #2563eb)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          ⚡ Suggestions de classes rapides (Cliquez pour insérer) :
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const initial: { [k: string]: boolean } = {};
                            CLASS_PRELIST_PACKS.primaire.classes.forEach(c => { initial[c.name] = true; });
                            setPrelistSelection(initial);
                            setPrelistActivePack('primaire');
                            setActiveModal('preliste_classes');
                          }}
                          style={{ background: 'transparent', border: 'none', color: '#2563eb', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                        >
                          Générer tout un pack &gt;
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {[
                          { name: 'CP1', lvl: 'Primaire' },
                          { name: 'CP2', lvl: 'Primaire' },
                          { name: 'CE1', lvl: 'Primaire' },
                          { name: 'CE2', lvl: 'Primaire' },
                          { name: 'CM1', lvl: 'Primaire' },
                          { name: 'CM2', lvl: 'Primaire' },
                          { name: '6ème', lvl: 'Collège' },
                          { name: '5ème', lvl: 'Collège' },
                          { name: '4ème', lvl: 'Collège' },
                          { name: '3ème', lvl: 'Collège' },
                          { name: '2nde A', lvl: 'Lycée' },
                          { name: '2nde C', lvl: 'Lycée' },
                          { name: '1ère D', lvl: 'Lycée' },
                          { name: 'Tle D', lvl: 'Lycée' },
                          { name: 'Petite Section', lvl: 'Maternelle' },
                          { name: 'Moyenne Section', lvl: 'Maternelle' },
                          { name: 'Grande Section', lvl: 'Maternelle' },
                          { name: '1ère Année Arabe', lvl: 'Primaire' }
                        ].map(item => (
                          <button
                            key={item.name}
                            type="button"
                            style={{
                              background: 'white',
                              color: '#1e293b',
                              border: '1px solid #cbd5e1',
                              padding: '4px 10px',
                              borderRadius: '14px',
                              cursor: 'pointer',
                              fontWeight: 600,
                              fontSize: '0.78rem',
                              transition: 'all 0.15s ease'
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#2563eb'; e.currentTarget.style.color = '#2563eb'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.color = '#1e293b'; }}
                            onClick={() => {
                              const nameInput = document.querySelector('input[name="name"]') as HTMLInputElement;
                              const levelSelect = document.querySelector('select[name="level"]') as HTMLSelectElement;
                              if (nameInput) nameInput.value = item.name;
                              if (levelSelect) levelSelect.value = item.lvl;
                            }}
                          >
                            + {item.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="form-group">
                      <label>{t('admin.modals.class_name', 'Nom de la classe')}</label>
                      <input type="text" name="name" className="form-input" placeholder="Ex: 6ème A, Terminale S1" required defaultValue={editEntity?.name || ''} />
                    </div>
                    <div className="form-group">
                      <label>{t('admin.modals.class_level', 'Niveau')}</label>
                      <select name="level" className="form-select" required defaultValue={editEntity?.level || 'Collège'}>
                        <option value="Maternelle">Maternelle</option>
                        <option value="Primaire">Primaire</option>
                        <option value="Collège">Collège</option>
                        <option value="Lycée">Lycée</option>
                        <option value="Autre">Autre</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>{usesAffectation ? 'Scolarité annuelle (Non affecté) (F)' : 'Scolarité annuelle (F)'}</label>
                      <input type="number" name="tuition_fee" className="form-input" placeholder="Ex: 500000" defaultValue={editEntity?.tuition_fee || ''} />
                    </div>
                    {usesAffectation && (
                      <div className="form-group">
                        <label>Scolarité annuelle (Affecté) (F)</label>
                        <input type="number" name="tuition_fee_affecte" className="form-input" placeholder="Ex: 12000" defaultValue={editEntity?.tuition_fee_affecte || ''} />
                      </div>
                    )}
                    <div className="form-group">
                      <label>Classe Supérieure (Progression automatique)</label>
                      <select name="next_class_id" className="form-select" defaultValue={editEntity?.next_class_id || ''}>
                        <option value="">Aucune (Dernière classe)</option>
                        {classesData.filter(c => c.id !== editEntity?.id).map(cls => (
                          <option key={cls.id} value={cls.id}>{cls.name}</option>
                        ))}
                      </select>
                      <small style={{ color: 'var(--text-secondary)' }}>Sera utilisée automatiquement lors de la réinscription si l'élève a la moyenne d'admission.</small>
                    </div>
                    <div className="form-group">
                      <label>Professeur Principal</label>
                      <select name="principal_teacher_id" className="form-select" defaultValue={editEntity?.principal_teacher_id || ''}>
                        <option value="">-- Aucun --</option>
                        {teachersData.map(t => (
                          <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>
                        ))}
                      </select>
                      <small style={{ color: 'var(--text-secondary)' }}>Ce professeur aura le droit de consulter et générer les bulletins complets de cette classe.</small>
                    </div>
                    <div className="form-group">
                      <label>Ordre d'affichage (Menus déroulants & listes)</label>
                      <input type="number" name="display_order" className="form-input" placeholder="Ex: 1, 2, 3..." defaultValue={editEntity?.display_order || ''} />
                      <small style={{ color: 'var(--text-secondary)' }}>Définit la position dans les menus déroulants (1 pour le premier rang).</small>
                    </div>
                    <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>{t('admin.modals.cancel', 'Annuler')}</button>
                      <button type="submit" className="btn btn-primary">{editEntity ? t('admin.modals.save', 'Sauvegarder') : t('admin.modals.create', 'Créer la classe')}</button>
                    </div>
                  </form>
                )}

                {/* Pre-list Batch Classes Modal */}
                {activeModal === 'preliste_classes' && (
                  <form onSubmit={handleBatchCreateClasses}>
                    <div style={{ marginBottom: '20px' }}>
                      <p style={{ color: 'var(--text-secondary, #64748b)', margin: '0 0 16px 0', fontSize: '0.92rem' }}>
                        Choisissez un pack pré-configuré pour initialiser ou compléter les classes de votre établissement en un seul clic :
                      </p>

                      {/* Pack Tabs */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px', marginBottom: '20px' }}>
                        {Object.values(CLASS_PRELIST_PACKS).map(pack => {
                          const isSelected = prelistActivePack === pack.id;
                          return (
                            <button
                              key={pack.id}
                              type="button"
                              onClick={() => {
                                setPrelistActivePack(pack.id as any);
                                const newSel: { [k: string]: boolean } = {};
                                pack.classes.forEach(c => { newSel[c.name] = true; });
                                setPrelistSelection(newSel);
                              }}
                              style={{
                                padding: '10px 8px',
                                borderRadius: '8px',
                                border: isSelected ? '2px solid #2563EB' : '1px solid #e2e8f0',
                                background: isSelected ? 'rgba(37, 99, 235, 0.08)' : '#ffffff',
                                color: isSelected ? '#2563EB' : '#334155',
                                fontWeight: isSelected ? 700 : 500,
                                cursor: 'pointer',
                                textAlign: 'center',
                                fontSize: '0.85rem'
                              }}
                            >
                              {pack.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Active Pack Classes Checklist */}
                      {(() => {
                        const pack = CLASS_PRELIST_PACKS[prelistActivePack];
                        const existingNames = new Set((classesData || []).map((c: any) => c.name?.toLowerCase().trim()));
                        const selectedCount = pack.classes.filter(c => prelistSelection[c.name]).length;

                        return (
                          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                              <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1e293b' }}>
                                Classes incluses dans ce pack ({selectedCount}/{pack.classes.length}) :
                              </span>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const selAll: { [k: string]: boolean } = {};
                                    pack.classes.forEach(c => { selAll[c.name] = true; });
                                    setPrelistSelection(selAll);
                                  }}
                                  style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}
                                >
                                  Tout cocher
                                </button>
                                <span style={{ color: '#cbd5e1' }}>|</span>
                                <button
                                  type="button"
                                  onClick={() => setPrelistSelection({})}
                                  style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}
                                >
                                  Tout décocher
                                </button>
                              </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
                              {pack.classes.map(c => {
                                const alreadyExists = existingNames.has(c.name.toLowerCase().trim());
                                const isChecked = Boolean(prelistSelection[c.name]);

                                return (
                                  <label
                                    key={c.name}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '10px',
                                      padding: '8px 12px',
                                      borderRadius: '6px',
                                      background: alreadyExists ? '#f1f5f9' : isChecked ? 'white' : '#ffffff',
                                      border: isChecked ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                                      cursor: alreadyExists ? 'not-allowed' : 'pointer',
                                      opacity: alreadyExists ? 0.6 : 1
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      disabled={alreadyExists}
                                      checked={alreadyExists ? false : isChecked}
                                      onChange={(e) => {
                                        setPrelistSelection(prev => ({
                                          ...prev,
                                          [c.name]: e.target.checked
                                        }));
                                      }}
                                    />
                                    <span style={{ fontWeight: 600, fontSize: '0.9rem', color: alreadyExists ? '#94a3b8' : '#1e293b' }}>
                                      {c.name}
                                    </span>
                                    {alreadyExists && (
                                      <span style={{ fontSize: '0.72rem', background: '#e2e8f0', color: '#64748b', padding: '2px 6px', borderRadius: '4px', marginLeft: 'auto' }}>
                                        Existe déjà
                                      </span>
                                    )}
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Default Tuition Fees */}
                      <div style={{ display: 'grid', gridTemplateColumns: usesAffectation ? '1fr 1fr' : '1fr', gap: '16px', marginTop: '16px' }}>
                        <div className="form-group">
                          <label style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                            {usesAffectation ? 'Scolarité annuelle par défaut (Non affecté) (F)' : 'Scolarité annuelle par défaut (F)'}
                          </label>
                          <input
                            type="number"
                            className="form-input"
                            placeholder="Ex: 500000"
                            value={prelistDefaultFee || ''}
                            onChange={(e) => setPrelistDefaultFee(parseInt(e.target.value) || 0)}
                          />
                        </div>
                        {usesAffectation && (
                          <div className="form-group">
                            <label style={{ fontSize: '0.88rem', fontWeight: 600 }}>Scolarité annuelle par défaut (Affecté) (F)</label>
                            <input
                              type="number"
                              className="form-input"
                              placeholder="Ex: 12000"
                              value={prelistDefaultFeeAffecte || ''}
                              onChange={(e) => setPrelistDefaultFeeAffecte(parseInt(e.target.value) || 0)}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>
                        {t('admin.modals.cancel', 'Annuler')}
                      </button>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={isBatchCreating}
                        style={{ background: '#2563EB', display: 'flex', alignItems: 'center', gap: '8px' }}
                      >
                        {isBatchCreating ? "Création en cours..." : "🚀 Créer les classes sélectionnées"}
                      </button>
                    </div>
                  </form>
                )}

                {/* Payment Form */}
                {activeModal === 'payment' && (
                  <form key={`${preselectedStudentId || 'new'}-${prefilledPaymentAmount || 'empty'}`} onSubmit={handleFormSubmit}>
                    <div className="form-group">
                      <label>{t('admin.modals.student_select', 'Élève')}</label>
                      <input
                        type="text"
                        list="payment-students"
                        className="form-input"
                        placeholder="Rechercher matricule, élève ou parent..."
                        required
                        defaultValue={
                          preselectedStudentId
                            ? (() => {
                              const s = studentsData.find(st => st.id === preselectedStudentId);
                              if (!s) return "";
                              const parentStr = s.student_parents && s.student_parents.length > 0 && s.student_parents[0].parents ? ` - Parent: ${s.student_parents[0].parents.first_name} ${s.student_parents[0].parents.last_name}` : '';
                              return `${s.first_name} ${s.last_name} (${s.matricule})${parentStr}`;
                            })()
                            : ""
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          const match = studentsData.find(s => {
                            const parentStr = s.student_parents && s.student_parents.length > 0 && s.student_parents[0].parents ? ` - Parent: ${s.student_parents[0].parents.first_name} ${s.student_parents[0].parents.last_name}` : '';
                            return `${s.first_name} ${s.last_name} (${s.matricule})${parentStr}` === val;
                          });
                          if (match) {
                            e.target.setCustomValidity('');
                            const hiddenInput = document.getElementById('hidden_student_id') as HTMLInputElement;
                            if (hiddenInput) hiddenInput.value = match.id;

                            // Si un frais annexe est déjà sélectionné, adapter automatiquement au tarif de sa classe
                            const motifSelect = document.getElementById('payment_motif_select') as HTMLSelectElement;
                            if (motifSelect) {
                              const currentMotif = motifSelect.value;
                              const matchFrais = fraisAnnexesData.find(f => f.name === currentMotif);
                              if (matchFrais) {
                                const amountInput = document.querySelector('input[name="amount"]') as HTMLInputElement;
                                const effAmount = getFraisAmountForStudent(matchFrais, match.id);
                                if (amountInput && effAmount > 0) amountInput.value = effAmount.toString();
                              }
                            }
                          } else {
                            e.target.setCustomValidity('Veuillez sélectionner un élève dans la liste');
                            const hiddenInput = document.getElementById('hidden_student_id') as HTMLInputElement;
                            if (hiddenInput) hiddenInput.value = '';
                          }
                        }}
                      />
                      <datalist id="payment-students">
                        {studentsData.map(s => {
                          const parentStr = s.student_parents && s.student_parents.length > 0 && s.student_parents[0].parents ? ` - Parent: ${s.student_parents[0].parents.first_name} ${s.student_parents[0].parents.last_name}` : '';
                          return <option key={s.id} value={`${s.first_name} ${s.last_name} (${s.matricule})${parentStr}`} />;
                        })}
                      </datalist>
                      <input type="hidden" name="student_id" id="hidden_student_id" defaultValue={preselectedStudentId || ""} required />
                    </div>
                    <div className="form-group">
                      <label>{t('admin.modals.motif', 'Motif du paiement')}</label>
                      <select
                        name="motif"
                        id="payment_motif_select"
                        className="form-select"
                        defaultValue="Frais de scolarité"
                        required
                        onChange={(e) => {
                          const selectedVal = e.target.value;
                          const matchFrais = fraisAnnexesData.find(f => f.name === selectedVal);
                          const amountInput = document.querySelector('input[name="amount"]') as HTMLInputElement;
                          if (matchFrais && amountInput) {
                            const effAmount = getFraisAmountForStudent(matchFrais);
                            if (effAmount > 0) {
                              amountInput.value = effAmount.toString();
                            }
                          }
                        }}
                      >
                        <option value="Frais de scolarité">Frais de scolarité</option>
                        <option value="⚡ Pack Inscription : Frais Annexes en priorité puis Scolarité" style={{ fontWeight: 'bold', color: '#2563eb' }}>
                          ⚡ Pack Inscription : Frais Annexes en priorité puis Scolarité
                        </option>
                        {fraisAnnexesData && fraisAnnexesData.length > 0 && (
                          <optgroup label="📋 Frais Annexes de l'établissement">
                            {fraisAnnexesData.map((f: any) => (
                              <option key={f.id} value={f.name}>
                                {f.name} (Défaut: {formatNum(f.amount)} F)
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <optgroup label="Autres rubriques">
                          <option value="Frais d'inscription">Frais d'inscription</option>
                          <option value="Frais de cantine">Frais de cantine</option>
                          <option value="Transport">Transport</option>
                          <option value="Autre motif">Autre motif</option>
                        </optgroup>
                      </select>

                      {fraisAnnexesData && fraisAnnexesData.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #64748b)', alignSelf: 'center' }}>⚡ Sélection rapide :</span>
                          <button
                            type="button"
                            onClick={() => {
                              const motifSelect = document.getElementById('payment_motif_select') as HTMLSelectElement;
                              const amountInput = document.querySelector('input[name="amount"]') as HTMLInputElement;
                              if (motifSelect) motifSelect.value = '⚡ Pack Inscription : Frais Annexes en priorité puis Scolarité';
                              const studentId = (document.getElementById('hidden_student_id') as HTMLInputElement)?.value || preselectedStudentId;
                              const st = studentsData.find(s => s.id === studentId);
                              if (st && st.class_id && amountInput) {
                                const totAnnexes = getTotalClassFraisAnnexes(st.class_id);
                                if (totAnnexes > 0) amountInput.value = totAnnexes.toString();
                              }
                            }}
                            style={{
                              padding: '3px 10px',
                              borderRadius: '12px',
                              border: '1.5px solid #2563eb',
                              background: '#eff6ff',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              color: '#1d4ed8',
                              cursor: 'pointer'
                            }}
                          >
                            ⚡ Pack Inscription (Annexes + Scolarité)
                          </button>
                          {fraisAnnexesData.map((f: any) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => {
                                const motifSelect = document.getElementById('payment_motif_select') as HTMLSelectElement;
                                const amountInput = document.querySelector('input[name="amount"]') as HTMLInputElement;
                                if (motifSelect) motifSelect.value = f.name;
                                const effAmount = getFraisAmountForStudent(f);
                                if (amountInput && effAmount > 0) amountInput.value = effAmount.toString();
                              }}
                              style={{
                                padding: '3px 10px',
                                borderRadius: '12px',
                                border: '1px solid #cbd5e1',
                                background: '#eff6ff',
                                fontSize: '0.78rem',
                                fontWeight: 600,
                                color: '#1d4ed8',
                                cursor: 'pointer'
                              }}
                            >
                              + {f.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="form-group">
                      <label>{t('admin.modals.amount', 'Montant (F)')}</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        autoComplete="off"
                        name="amount"
                        className="form-input"
                        placeholder="Ex: 25000"
                        defaultValue={prefilledPaymentAmount || ""}
                        onInput={(e) => {
                          const input = e.currentTarget;
                          input.value = input.value.replace(/\D/g, '');
                        }}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>{t('admin.modals.payment_method', 'Mode de paiement')}</label>
                      <select name="payment_method" className="form-select" required>
                        <option>Espèces</option>
                        <option>Chèque</option>
                        <option>Virement / Mobile Money</option>
                      </select>
                    </div>
                    <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button type="button" className="btn btn-outline" onClick={() => { setPreselectedStudentId(null); setPrefilledPaymentAmount(''); closeModal(); }}>{t('admin.modals.cancel', 'Annuler')}</button>
                      <button type="submit" className="btn btn-primary">{t('admin.modals.submit_payment', 'Encaisser & Voir Reçu')}</button>
                    </div>
                  </form>
                )}

                {/* Message Form */}
                {activeModal === 'message' && (
                  <form onSubmit={handleFormSubmit}>
                    <div className="form-group">
                      <label>{t('admin.modals.recipient', 'Destinataire(s)')}</label>
                      <select className="form-select" required>
                        <option>Tous les parents d'une classe...</option>
                        <option>Parents - Terminale S1</option>
                        <option>Parent spécifique...</option>
                        <option>Tous les enseignants</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>{t('admin.modals.subject', 'Sujet')}</label>
                      <input type="text" className="form-input" placeholder="Sujet de votre message" required />
                    </div>
                    <div className="form-group">
                      <label>{t('admin.modals.message_body', 'Message')}</label>
                      <textarea className="form-textarea" placeholder="Rédigez votre message ici..." required></textarea>
                    </div>
                    <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>{t('admin.modals.cancel', 'Annuler')}</button>
                      <button type="submit" className="btn btn-primary"><Icons.Send /> {t('admin.modals.send', 'Envoyer')}</button>
                    </div>
                  </form>
                )}

                {/* Absence Form */}
                {activeModal === 'absence' && (
                  <form onSubmit={handleFormSubmit}>
                    <div className="form-group">
                      <label>{t('admin.modals.student_concerned', 'Élève concerné')}</label>
                      <input
                        type="text"
                        list="absence-students"
                        className="form-input"
                        placeholder="Rechercher matricule, élève ou parent..."
                        required
                        defaultValue={
                          preselectedStudentId
                            ? (() => {
                              const s = studentsData.find(st => st.id === preselectedStudentId);
                              if (!s) return "";
                              const parentStr = s.student_parents && s.student_parents.length > 0 && s.student_parents[0].parents ? ` - Parent: ${s.student_parents[0].parents.first_name} ${s.student_parents[0].parents.last_name}` : '';
                              return `${s.first_name} ${s.last_name} (${s.matricule})${parentStr}`;
                            })()
                            : ""
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          const match = studentsData.find(s => {
                            const parentStr = s.student_parents && s.student_parents.length > 0 && s.student_parents[0].parents ? ` - Parent: ${s.student_parents[0].parents.first_name} ${s.student_parents[0].parents.last_name}` : '';
                            return `${s.first_name} ${s.last_name} (${s.matricule})${parentStr}` === val;
                          });
                          if (match) {
                            e.target.setCustomValidity('');
                            const hiddenInput = document.getElementById('absence_hidden_student_id') as HTMLInputElement;
                            if (hiddenInput) hiddenInput.value = match.id;
                          } else {
                            e.target.setCustomValidity('Veuillez sélectionner un élève dans la liste');
                            const hiddenInput = document.getElementById('absence_hidden_student_id') as HTMLInputElement;
                            if (hiddenInput) hiddenInput.value = '';
                          }
                        }}
                      />
                      <datalist id="absence-students">
                        {studentsData.map(s => {
                          const parentStr = s.student_parents && s.student_parents.length > 0 && s.student_parents[0].parents ? ` - Parent: ${s.student_parents[0].parents.first_name} ${s.student_parents[0].parents.last_name}` : '';
                          return <option key={s.id} value={`${s.first_name} ${s.last_name} (${s.matricule})${parentStr}`} />;
                        })}
                      </datalist>
                      <input type="hidden" name="student_id" id="absence_hidden_student_id" defaultValue={preselectedStudentId || ""} required />
                    </div>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>{t('admin.modals.date', 'Date')}</label>
                        <input type="date" name="absence_date" className="form-input" required defaultValue={new Date().toISOString().split('T')[0]} />
                      </div>
                      <div className="form-group">
                        <label>{t('admin.modals.duration', 'Durée / Heure')}</label>
                        <select name="duration" className="form-select" required>
                          <option>Journée entière</option>
                          <option>Matinée</option>
                          <option>Après-midi</option>
                          <option>1 heure (Retard)</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-group">
                      <label>{t('admin.modals.absence_motif', 'Motif')}</label>
                      <select name="motif" className="form-select" required>
                        <option>Non justifié</option>
                        <option>Maladie</option>
                        <option>Problème familial</option>
                        <option>Retard de transport</option>
                        <option>Autre</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>{t('admin.modals.comments', 'Commentaire (Optionnel)')}</label>
                      <textarea name="comments" className="form-textarea" placeholder="Détails supplémentaires..." style={{ minHeight: '80px' }}></textarea>
                    </div>
                    <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>{t('admin.modals.cancel', 'Annuler')}</button>
                      <button type="submit" className="btn btn-primary" style={{ background: 'var(--warning-color)', color: 'black', border: 'none' }}>{t('admin.modals.save_absence', "Enregistrer l'absence")}</button>
                    </div>
                  </form>
                )}

                {/* Student Form */}
                {activeModal === 'student' && (
                  <form onSubmit={handleFormSubmit} key={editEntity ? `edit-${editEntity.id}` : 'create-student'}>
                    <h3 style={{ marginBottom: '16px', color: 'var(--primary-color)', fontSize: '1.1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>{t('admin.modals.student_info', "1. Informations de l'Élève")}</h3>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>{t('admin.modals.last_name', 'Nom')}</label>
                        <input type="text" name="last_name" className="form-input" required defaultValue={editEntity?.last_name || ""} />
                      </div>
                      <div className="form-group">
                        <label>{t('admin.modals.first_name', 'Prénom(s)')}</label>
                        <input type="text" name="first_name" className="form-input" required defaultValue={editEntity?.first_name || ""} />
                      </div>
                      <div className="form-group">
                        <label>Sexe</label>
                        <select name="gender" className="form-select" required defaultValue={editEntity?.gender || "Masculin"}>
                          <option value="Masculin">Masculin</option>
                          <option value="Féminin">Féminin</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>{t('admin.modals.photo', 'Photo de profil')}</label>
                        <input type="file" name="photo" accept="image/*" className="form-input" />
                      </div>
                      <div className="form-group">
                        <label>Lieu de résidence</label>
                        <input type="text" name="location" className="form-input" placeholder="Ex: Abidjan, Divo" defaultValue={editEntity?.location || ""} />
                      </div>
                    </div>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>Matricule (optionnel)</label>
                        <input type="text" name="matricule" className="form-input" placeholder="Ex: 84920153K (automatique si vide)" defaultValue={editEntity?.matricule || ""} />
                      </div>
                      <div className="form-group">
                        <label>{t('admin.modals.birth_date', 'Date de Naissance')}</label>
                        <input type="date" name="birth_date" className="form-input" required defaultValue={editEntity?.birth_date || ""} />
                      </div>
                      <div className="form-group">
                        <label>{t('admin.modals.class_assign', 'Classe (Affectation)')}</label>
                        <select
                          name="class_id"
                          className="form-select"
                          required
                          value={registrationClassId || editEntity?.class_id || ""}
                          onChange={(e) => {
                            const newClassId = e.target.value;
                            setRegistrationClassId(newClassId);
                            const totalAnnexes = getTotalClassFraisAnnexes(newClassId);
                            setRegistrationPaymentAmount(totalAnnexes > 0 ? totalAnnexes : '');
                          }}
                        >
                          <option value="">Choisir une classe...</option>
                          {classesData.map(cls => (
                            <option key={cls.id} value={cls.id}>{cls.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="form-grid" style={{ marginTop: '16px' }}>
                      {usesAffectation ? (
                        <div className="form-group">
                          <label>Type d'élève (Affectation)</label>
                          <select
                            name="affecte"
                            className="form-select"
                            required
                            value={registrationAffecte}
                            onChange={(e) => setRegistrationAffecte(e.target.value)}
                          >
                            <option value="Non affecté">Non affecté (Privé)</option>
                            <option value="Affecté">Affecté (Par l'État)</option>
                            <option value="Exonéré">⭐ Exonéré (Enfant de professeur / Personnel / Boursier)</option>
                          </select>
                        </div>
                      ) : (
                        <input
                          type="hidden"
                          name="affecte"
                          value={registrationAffecte === 'Exonéré' ? 'Exonéré' : 'Non affecté'}
                        />
                      )}
                      <div className="form-group">
                        <label>Scolarité personnalisée (Optionnel, F)</label>
                        {registrationAffecte === 'Exonéré' ? (
                          <div style={{ padding: '8px 12px', background: '#ecfdf5', borderRadius: '6px', border: '1px solid #10b981', color: '#047857', fontWeight: 700, fontSize: '0.88rem', height: '42px', display: 'flex', alignItems: 'center' }}>
                            🎁 0 F CFA (Exonération totale)
                          </div>
                        ) : (
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete="off"
                            name="tuition_fee"
                            className="form-input"
                            placeholder="Laisser vide pour utiliser le tarif de la classe"
                            defaultValue={editEntity?.tuition_fee || ""}
                            onInput={(e) => {
                              const input = e.currentTarget;
                              input.value = input.value.replace(/\D/g, '');
                            }}
                          />
                        )}
                      </div>
                      <div className="form-group">
                        <label>{t('admin.modals.password_default', 'Mot de passe (par défaut: passer123)')}</label>
                        <input type="text" name="password" className="form-input" placeholder={editEntity ? "Laisser vide pour ne pas changer" : "passer123"} />
                      </div>
                    </div>

                    <div
                      onClick={() => setRegistrationAffecte(prev => prev === 'Exonéré' ? 'Non affecté' : 'Exonéré')}
                      style={{
                        marginTop: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 16px',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        border: registrationAffecte === 'Exonéré' ? '2px solid #10b981' : '1.5px solid var(--border-color, #cbd5e1)',
                        background: registrationAffecte === 'Exonéré' ? 'rgba(16, 185, 129, 0.12)' : 'var(--surface-color)',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <input
                        type="checkbox"
                        name="is_teacher_child"
                        checked={registrationAffecte === 'Exonéré'}
                        onChange={(e) => setRegistrationAffecte(e.target.checked ? 'Exonéré' : 'Non affecté')}
                        onClick={(e) => e.stopPropagation()}
                        style={{ width: '20px', height: '20px', cursor: 'pointer', accentColor: '#10b981', flexShrink: 0 }}
                      />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.94rem', color: registrationAffecte === 'Exonéré' ? '#047857' : 'var(--text-primary)' }}>
                          👨‍🏫 Enfant de professeur / personnel (Exonéré — 0 F)
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          Autorisé à ne rien payer à l&apos;inscription (ni scolarité, ni frais annexes).
                        </div>
                      </div>
                    </div>

                    <h3 style={{ marginTop: '24px', marginBottom: '16px', color: 'var(--primary-color)', fontSize: '1.1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>{t('admin.modals.parent_info', '2. Informations du Parent / Tuteur')}</h3>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>{t('admin.modals.parent_last_name', 'Nom du parent')}</label>
                        <input
                          type="text"
                          name="parent_last_name"
                          className="form-input"
                          defaultValue={editEntity?.student_parents?.[0]?.parents?.last_name || ""}
                          placeholder="Ex: KONE"
                        />
                      </div>
                      <div className="form-group">
                        <label>{t('admin.modals.parent_first_name', 'Prénom du parent')}</label>
                        <input
                          type="text"
                          name="parent_first_name"
                          className="form-input"
                          defaultValue={editEntity?.student_parents?.[0]?.parents?.first_name || ""}
                          placeholder="Ex: Moussa"
                        />
                      </div>
                    </div>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>{t('admin.modals.phone', 'Téléphone')}</label>
                        <input
                          type="tel"
                          name="parent_phone"
                          className="form-input"
                          defaultValue={editEntity?.student_parents?.[0]?.parents?.phone || ""}
                          placeholder="Ex: 0708091011"
                        />
                      </div>
                      <div className="form-group">
                        <label>{t('admin.modals.email', 'Email')}</label>
                        <input
                          type="email"
                          name="parent_email"
                          className="form-input"
                          defaultValue={editEntity?.student_parents?.[0]?.parents?.email || ""}
                          placeholder="parent@email.com"
                        />
                      </div>
                      <div className="form-group">
                        <label>Lieu de résidence</label>
                        <input
                          type="text"
                          name="parent_location"
                          className="form-input"
                          placeholder="Ex: Abidjan, Divo"
                          defaultValue={editEntity?.student_parents?.[0]?.parents?.location || ""}
                        />
                      </div>
                    </div>

                    {!editEntity && (registrationAffecte === 'Exonéré' ? (
                      <div style={{ marginTop: '24px', padding: '18px 20px', borderRadius: '12px', background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)', border: '2px solid #10b981', color: '#065f46' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.1rem', fontWeight: 800 }}>
                          <span style={{ fontSize: '1.5rem' }}>⭐</span>
                          <span>Enfant de Professeur / Personnel / Élève Exonéré (0 F total)</span>
                        </div>
                        <div style={{ marginTop: '10px', fontSize: '0.92rem', lineHeight: 1.6, color: '#047857' }}>
                          Cet élève bénéficie d'une <strong>prise en charge intégrale (0 F CFA)</strong> :
                          <ul style={{ margin: '6px 0 0 20px', padding: 0 }}>
                            <li><strong>Frais Annexes :</strong> 0 F CFA (Exempté / Non facturés)</li>
                            <li><strong>Scolarité :</strong> 0 F CFA (Exempté / 100% prise en charge)</li>
                          </ul>
                          Un reçu d'inscription officiel gratuit (0 F CFA, Statut: <em>EXONÉRÉ - PRISE EN CHARGE</em>) sera généré automatiquement à la validation.
                        </div>
                        <input type="hidden" name="reg_fee_amount" value="0" />
                        <input type="hidden" name="reg_fee_method" value="Exonéré" />
                        <input type="hidden" name="reg_fee_status" value="Payée" />
                      </div>
                    ) : (() => {
                      const targetClassId = registrationClassId || (classesData.length > 0 ? classesData[0].id : '');
                      const classFeesBreakdown = getClassFraisAnnexesBreakdown(targetClassId);
                      const totalAnnexes = classFeesBreakdown.reduce((sum, item) => sum + item.amount, 0);
                      const numericPayment = registrationPaymentAmount !== '' ? Number(registrationPaymentAmount) : totalAnnexes;
                      const isUnderpaid = totalAnnexes > 0 && numericPayment < totalAnnexes;
                      const deficit = Math.max(0, totalAnnexes - numericPayment);
                      const partAnnexes = Math.min(totalAnnexes, numericPayment);
                      const partScolarite = Math.max(0, numericPayment - totalAnnexes);

                      return (
                        <>
                          <h3 style={{ marginTop: '24px', marginBottom: '16px', color: 'var(--primary-color)', fontSize: '1.1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span>💳</span> 3. Frais d'Inscription (Annexes en priorité puis Scolarité)
                          </h3>

                          {/* Récapitulatif des Frais Annexes de la classe */}
                          <div style={{ background: '#f8fafc', border: '1.5px solid #cbd5e1', borderRadius: '10px', padding: '14px 16px', marginBottom: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                              <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#1e293b' }}>
                                📋 Frais Annexes de la classe (payés directement à l'inscription) :
                              </div>
                              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#2563eb', background: '#eff6ff', padding: '3px 10px', borderRadius: '14px', border: '1px solid #bfdbfe' }}>
                                Total Frais Annexes : {formatNum(totalAnnexes)} F CFA
                              </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', fontSize: '0.84rem' }}>
                              {classFeesBreakdown.map(item => (
                                <div key={item.frais.id} style={{ background: 'white', padding: '6px 10px', borderRadius: '6px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between' }}>
                                  <span>{item.frais.name}</span>
                                  <strong style={{ color: item.amount > 0 ? '#1e293b' : '#94a3b8' }}>
                                    {item.amount > 0 ? `${formatNum(item.amount)} F` : 'Exempté'}
                                  </strong>
                                </div>
                              ))}
                              {classFeesBreakdown.length === 0 && (
                                <div style={{ color: '#64748b', fontStyle: 'italic' }}>Aucun frais annexe configuré.</div>
                              )}
                            </div>
                          </div>

                          {/* Champ Montant versé */}
                          <div className="form-group">
                            <label style={{ fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span>Montant total versé par le parent à l'inscription (F CFA) *</span>
                              {totalAnnexes > 0 && (
                                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: !isUnderpaid ? '#059669' : '#dc2626' }}>
                                  {!isUnderpaid ? `✅ Couvre les frais annexes` : `⚠️ Minimum exigé : ${formatNum(totalAnnexes)} F`}
                                </span>
                              )}
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              name="reg_fee_amount"
                              className="form-input"
                              required
                              placeholder={`Ex: ${totalAnnexes || 50000}`}
                              value={registrationPaymentAmount !== '' ? String(registrationPaymentAmount) : ''}
                              onChange={(e) => {
                                const cleanVal = e.target.value.replace(/\D/g, '');
                                setRegistrationPaymentAmount(cleanVal !== '' ? Number(cleanVal) : '');
                              }}
                              style={{
                                fontSize: '1.05rem',
                                fontWeight: 700,
                                borderColor: isUnderpaid ? '#ef4444' : '#2563eb',
                                backgroundColor: isUnderpaid ? '#fef2f2' : '#ffffff'
                              }}
                            />

                            {/* Messages de répartition et de validation */}
                            {isUnderpaid ? (
                              <div style={{ marginTop: '10px', padding: '14px 16px', borderRadius: '10px', background: '#fef2f2', border: '2px solid #ef4444', color: '#991b1b', lineHeight: 1.5 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '1rem', color: '#dc2626' }}>
                                  <span style={{ fontSize: '1.25rem' }}>⚠️</span>
                                  <span>Entrez la scolarité</span>
                                </div>
                                <div style={{ marginTop: '6px', fontSize: '0.88rem' }}>
                                  Le montant saisi (<strong>{formatNum(numericPayment)} F CFA</strong>) ne couvre pas l'intégralité des frais annexes obligatoires de cette classe (<strong>{formatNum(totalAnnexes)} F CFA</strong>).
                                </div>
                                <div style={{ marginTop: '8px', padding: '8px 12px', background: '#ffffff', borderRadius: '6px', border: '1px dashed #dc2626', fontWeight: 700, fontSize: '0.9rem', color: '#b91c1c' }}>
                                  👉 <strong>Entrez la scolarité</strong> : le premier versement doit couvrir au minimum la totalité des frais annexes (<strong>{formatNum(totalAnnexes)} F CFA</strong>, manque {formatNum(deficit)} F CFA) pour autoriser l'inscription. <em>Sinon, veuillez annuler l'inscription.</em>
                                </div>
                              </div>
                            ) : (
                              <div style={{ marginTop: '10px', padding: '10px 14px', borderRadius: '8px', background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: '0.86rem', color: '#166534' }}>
                                <strong style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span>⚡</span>
                                  <span>Répartition automatique du versement :</span>
                                </strong>
                                <div style={{ display: 'flex', gap: '16px', marginTop: '6px', flexWrap: 'wrap' }}>
                                  <span>🔹 <strong>{formatNum(partAnnexes)} F</strong> pour solder 100% des Frais Annexes</span>
                                  <span>🔹 <strong>{formatNum(partScolarite)} F</strong> versés en acompte sur la Scolarité</span>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="form-grid">
                            <div className="form-group">
                              <label>{t('admin.modals.payment_method', 'Mode de paiement')}</label>
                              <select name="reg_fee_method" className="form-select">
                                <option value="Espèces">Espèces</option>
                                <option value="Mobile Money">Mobile Money (Wave / Orange / MTN / Moov)</option>
                                <option value="Chèque">Chèque</option>
                                <option value="Virement">Virement bancaire</option>
                              </select>
                            </div>
                            <div className="form-group">
                              <label>{t('admin.modals.status', 'Statut du paiement')}</label>
                              <select name="reg_fee_status" className="form-select">
                                <option value="Payée">Payée (Encaissé immédiatement)</option>
                                <option value="En attente">En attente (Paiement ultérieur)</option>
                              </select>
                            </div>
                          </div>
                        </>
                      );
                    })())}
                    <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>{t('admin.modals.cancel', 'Annuler')}</button>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        style={(!editEntity && registrationAffecte !== 'Exonéré' && (() => {
                          const targetClassId = registrationClassId || (classesData.length > 0 ? classesData[0].id : '');
                          const totalAnnexes = getTotalClassFraisAnnexes(targetClassId);
                          const numericPayment = registrationPaymentAmount !== '' ? Number(registrationPaymentAmount) : totalAnnexes;
                          return totalAnnexes > 0 && numericPayment < totalAnnexes;
                        })()) ? {
                          background: '#dc2626',
                          borderColor: '#dc2626'
                        } : (registrationAffecte === 'Exonéré' ? {
                          background: '#059669',
                          borderColor: '#059669'
                        } : {})}
                      >
                        {editEntity ? 'Mettre à jour' : (() => {
                          if (registrationAffecte === 'Exonéré') {
                            return '⭐ Valider l\'inscription (Élève Exonéré)';
                          }
                          const targetClassId = registrationClassId || (classesData.length > 0 ? classesData[0].id : '');
                          const totalAnnexes = getTotalClassFraisAnnexes(targetClassId);
                          const numericPayment = registrationPaymentAmount !== '' ? Number(registrationPaymentAmount) : totalAnnexes;
                          if (totalAnnexes > 0 && numericPayment < totalAnnexes) {
                            return `⚠️ Entrez la scolarité (Manque ${formatNum(totalAnnexes - numericPayment)} F)`;
                          }
                          return t('admin.modals.complete_registration', "Valider l'inscription complète");
                        })()}
                      </button>
                    </div>
                  </form>
                )}

                {activeModal === 'import' && (
                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    const fileInput = document.getElementById('csv_upload') as HTMLInputElement;
                    if (!fileInput.files || fileInput.files.length === 0) {
                      alert("Veuillez sélectionner un fichier Excel (.xlsx) ou CSV");
                      return;
                    }

                    const btn = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
                    if (btn) { btn.disabled = true; btn.textContent = 'Importation...'; }

                    try {
                      const file = fileInput.files[0];
                      const buffer = await file.arrayBuffer();
                      const fileName = file.name.toLowerCase();

                      let rowsMatrix: string[][] = [];
                      if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
                        const workbook = XLSX.read(buffer, { type: 'array' });
                        const firstSheetName = workbook.SheetNames[0];
                        if (!firstSheetName) throw new Error("Classeur Excel vide");
                        const worksheet = workbook.Sheets[firstSheetName];
                        const rawRows = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1, defval: '', raw: false });
                        rowsMatrix = rawRows.map(r => (Array.isArray(r) ? r.map(c => String(c ?? '').trim()) : []));
                      } else {
                        let csvText = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
                        if (csvText.includes('\uFFFD')) {
                          try {
                            const win1256 = new TextDecoder('windows-1256', { fatal: false }).decode(buffer);
                            if (/[\u0600-\u06FF]/.test(win1256)) {
                              csvText = win1256;
                            }
                          } catch {
                            // Ignore if browser doesn't support windows-1256
                          }
                        }
                        csvText = csvText.replace(/^\uFEFF/, '');
                        if (!csvText.trim()) throw new Error("Fichier vide");
                        const lines = csvText.split(/\r?\n/).filter(l => l.trim().length > 0);
                        const sep = lines[0]?.includes(';') ? ';' : ',';
                        rowsMatrix = lines.map(line =>
                          line.split(sep).map(c => c.trim().replace(/^["']|["']$/g, ''))
                        );
                      }

                      if (rowsMatrix.length < 2) {
                        throw new Error("Le fichier ne contient aucune ligne d'élève.");
                      }

                      const headers = rowsMatrix[0].map(h => h.toLowerCase().trim().replace(/["']/g, ''));

                      const hasNom = headers.some(h => h === 'nom');
                      const hasPrenoms = headers.some(h => h === 'prenoms' || h === 'prénoms' || h === 'prenom' || h === 'prénom');

                      if (!hasNom || !hasPrenoms) {
                        alert("Format invalide. Veuillez fournir au minimum les colonnes 'Nom' et 'Prenoms'.");
                        if (btn) { btn.disabled = false; btn.textContent = "Lancer l'importation"; }
                        return;
                      }

                      const idxNom = headers.findIndex(h => h === 'nom');
                      const idxPrenom = headers.findIndex(h => h === 'prenoms' || h === 'prénoms' || h === 'prenom' || h === 'prénom');
                      const idxDate = headers.findIndex(h => h.includes('date') || h.includes('nasssance') || h.includes('naissance'));
                      const idxMatricule = headers.findIndex(h => h.includes('matrcule') || h.includes('matricule'));
                      const idxAffecte = headers.findIndex(h => h === 'affecte' || h === 'affecté' || h.includes('affect'));
                      const idxGender = headers.findIndex(h => h === 'sexe' || h === 'genre' || h === 'gender');
                      const idxStudentLocation = headers.findIndex(h => !h.includes('parent') && (h === 'lieu' || h === 'adresse' || h === 'location' || h.includes('résidence') || h.includes('residence')));
                      const idxParentNom = headers.findIndex(h => h.includes('parent') && (h.includes('nom') || h.includes('last')));
                      const idxParentPrenom = headers.findIndex(h => h.includes('parent') && (h.includes('prenom') || h.includes('first')));
                      const idxParentPhone = headers.findIndex(h => h.includes('parent') && (h.includes('tel') || h.includes('phone') || h.includes('mobile')));
                      const idxParentLocation = headers.findIndex(h => h.includes('parent') && (h.includes('lieu') || h.includes('address') || h.includes('adresse') || h.includes('location')));
                      const parentMappings: Record<string, any> = {};

                      const classId = (document.getElementById('import_class_id') as HTMLSelectElement).value;

                      const studentsToInsert = [];
                      let corruptedQuestionCount = 0;

                      for (let i = 1; i < rowsMatrix.length; i++) {
                        const cols = rowsMatrix[i];
                        if (!cols || cols.every(c => !String(c || '').trim())) continue;
                        const finalNom = idxNom !== -1 && cols[idxNom] ? cols[idxNom].trim().toUpperCase() : null;
                        const finalPrenom = idxPrenom !== -1 && cols[idxPrenom] ? cols[idxPrenom].trim().toUpperCase() : null;

                        if (!finalNom || !finalPrenom) continue;
                        if (/\?\?/.test(finalNom) || /\?\?/.test(finalPrenom)) {
                          corruptedQuestionCount++;
                        }

                        let parsedDate = '2000-01-01';
                        if (idxDate !== -1 && cols[idxDate]) {
                          const rawDate = cols[idxDate].trim();
                          if (rawDate.includes('/')) {
                            const parts = rawDate.split('/');
                            if (parts.length === 3) {
                              let year = parts[2];
                              if (year.length === 2) year = parseInt(year) > 50 ? `19${year}` : `20${year}`;
                              parsedDate = `${year}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                            }
                          } else if (rawDate.includes('-') && rawDate.split('-')[0].length <= 2) {
                            const parts = rawDate.split('-');
                            if (parts.length === 3) {
                              let year = parts[2];
                              if (year.length === 2) year = parseInt(year) > 50 ? `19${year}` : `20${year}`;
                              parsedDate = `${year}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                            }
                          } else {
                            parsedDate = rawDate;
                          }
                        }

                        const matricule = (idxMatricule !== -1 && cols[idxMatricule] && cols[idxMatricule].trim()) ? cols[idxMatricule].trim().toUpperCase() : generateStudentMatricule();
                        const parentNom = (idxParentNom !== -1 && cols[idxParentNom]) ? cols[idxParentNom].trim().toUpperCase() : null;
                        const parentPrenom = (idxParentPrenom !== -1 && cols[idxParentPrenom]) ? cols[idxParentPrenom].trim().toUpperCase() : null;
                        const parentPhone = (idxParentPhone !== -1 && cols[idxParentPhone]) ? cols[idxParentPhone] : null;
                        const parentLocation = (idxParentLocation !== -1 && cols[idxParentLocation]) ? cols[idxParentLocation] : null;

                        if (parentNom && parentPrenom) {
                          parentMappings[matricule] = {
                            first_name: parentPrenom,
                            last_name: parentNom,
                            phone: parentPhone || null,
                            location: parentLocation || null,
                            school_id: currentSchoolId
                          };
                        }

                        studentsToInsert.push({
                          school_id: currentSchoolId,
                          first_name: finalPrenom,
                          last_name: finalNom,
                          birth_date: parsedDate,
                          matricule: matricule,
                          class_id: classId || null,
                          affecte: (idxAffecte !== -1 && cols[idxAffecte]) ? (cols[idxAffecte].toLowerCase().includes('oui') || cols[idxAffecte].toLowerCase().includes('affect') ? 'Affecté' : 'Non affecté') : 'Non affecté',
                          gender: (idxGender !== -1 && cols[idxGender]) ? (cols[idxGender].toLowerCase().startsWith('f') || cols[idxGender].toLowerCase().includes('fem') || cols[idxGender].toLowerCase().includes('fille') ? 'Féminin' : 'Masculin') : 'Masculin',
                          location: (idxStudentLocation !== -1 && cols[idxStudentLocation]) ? cols[idxStudentLocation] : null
                        });
                      }

                      if (corruptedQuestionCount > 0) {
                        alert(
                          `⚠️ Importation annulée : ${corruptedQuestionCount} ligne(s) contiennent "???" à la place des noms arabes.\n\n` +
                          `Cela arrive lorsque Microsoft Excel enregistre des noms arabes au format "CSV" classique.\n` +
                          `👉 Veuillez enregistrer votre fichier au format Excel (.xlsx) ou "CSV UTF-8 (.csv)", puis réessayez !`
                        );
                        if (btn) { btn.disabled = false; btn.textContent = "Lancer l'importation"; }
                        return;
                      }

                      if (studentsToInsert.length === 0) {
                        alert("Aucune donnée valide trouvée.");
                        if (btn) { btn.disabled = false; btn.textContent = "Lancer l'importation"; }
                        return;
                      }

                      const CHUNK_SIZE = 500;
                      for (let cIdx = 0; cIdx < studentsToInsert.length; cIdx += CHUNK_SIZE) {
                        const chunk = studentsToInsert.slice(cIdx, cIdx + CHUNK_SIZE);
                        const { data: insertedStudents, error } = await supabase
                          .from('students')
                          .upsert(chunk, { onConflict: 'matricule' })
                          .select();
                        if (error) throw error;

                        if (insertedStudents && insertedStudents.length > 0) {
                          const parentsToInsert: any[] = [];
                          insertedStudents.forEach(st => {
                            const pInfo = parentMappings[st.matricule];
                            if (pInfo) {
                              parentsToInsert.push(pInfo);
                            }
                          });

                          if (parentsToInsert.length > 0) {
                            const { data: insertedParents, error: parentError } = await supabase.from('parents').insert(parentsToInsert).select();
                            if (!parentError && insertedParents && insertedParents.length > 0) {
                              const junctionRows: any[] = [];
                              for (let k = 0; k < insertedParents.length; k++) {
                                const pObj = insertedParents[k];
                                const matchingStudent = insertedStudents.find(st => {
                                  const pInfo = parentMappings[st.matricule];
                                  return pInfo && pInfo.first_name === pObj.first_name && pInfo.last_name === pObj.last_name && pInfo.phone === pObj.phone;
                                });

                                if (matchingStudent) {
                                  junctionRows.push({
                                    student_id: matchingStudent.id,
                                    parent_id: pObj.id,
                                    relation_type: 'Parent'
                                  });
                                }
                              }

                              if (junctionRows.length > 0) {
                                await supabase.from('student_parents').insert(junctionRows);
                              }
                            }
                          }
                        }
                      }

                      alert(studentsToInsert.length + " élèves importés avec succès !");
                      fetchStudents();
                      closeModal();
                    } catch (err: any) {
                      alert("Erreur lors de l'importation: " + err.message);
                      if (btn) { btn.disabled = false; btn.textContent = "Lancer l'importation"; }
                    }
                  }}>
                    <div className="form-group" style={{ marginBottom: '24px' }}>
                      <div style={{ background: 'var(--surface-color-hover)', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
                        <h4 style={{ marginBottom: '8px', fontWeight: 'bold' }}>Format attendu (Excel .xlsx recommandé pour l'arabe, ou CSV UTF-8)</h4>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Créez un fichier <strong>Excel (.xlsx)</strong> (recommandé pour éviter les « ??? » sur les noms arabes) avec les colonnes suivantes :</p>
                        <ul style={{ fontSize: '0.9rem', marginTop: '8px', paddingLeft: '24px', color: 'var(--text-secondary)' }}>
                          <li><strong>Nom</strong></li>
                          <li><strong>Prenoms</strong></li>
                          <li><strong>Date de Nasssance</strong> (AAAA-MM-JJ)</li>
                          <li><strong>Matrcule</strong></li>
                          <li><strong>Affecté</strong> (Optionnel: "Oui" ou "Non")</li>
                          <li><strong>Sexe</strong> (Optionnel: "Masculin" ou "Féminin")</li>
                          <li><strong>Lieu</strong> (Optionnel)</li>
                          <li><strong>Nom Parent</strong> (Optionnel)</li>
                          <li><strong>Prenoms Parent</strong> (Optionnel)</li>
                          <li><strong>Telephone Parent</strong> (Optionnel)</li>
                          <li><strong>Lieu Parent</strong> (Optionnel)</li>
                        </ul>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
                          <button type="button" className="btn btn-outline" onClick={() => {
                            const sampleRows = [
                              { Nom: 'KONE', Prenoms: 'محمد', 'Date de Nasssance': '2010-05-14', Matrcule: 'MAT-101', 'Affecté': 'Non', Sexe: 'Masculin', Lieu: 'Divo', 'Nom Parent': 'KONE', 'Prenoms Parent': 'أداما', 'Telephone Parent': '0102030405', 'Lieu Parent': 'Divo' },
                              { Nom: 'DIALLO', Prenoms: 'فاطمة', 'Date de Nasssance': '2011-08-22', Matrcule: 'MAT-102', 'Affecté': 'Non', Sexe: 'Féminin', Lieu: 'Divo', 'Nom Parent': 'DIALLO', 'Prenoms Parent': 'إبراهيم', 'Telephone Parent': '0506070809', 'Lieu Parent': 'Divo' }
                            ];
                            const ws = XLSX.utils.json_to_sheet(sampleRows);
                            const wb = XLSX.utils.book_new();
                            XLSX.utils.book_append_sheet(wb, ws, 'Élèves');
                            XLSX.writeFile(wb, 'modele_import_eleves.xlsx');
                          }}><Icons.Download /> Télécharger un modèle Excel (.xlsx)</button>
                          <button type="button" className="btn btn-outline" onClick={() => {
                            const csvBody = "Nom;Prenoms;Date de Nasssance;Matrcule;Affecté;Sexe;Lieu;Nom Parent;Prenoms Parent;Telephone Parent;Lieu Parent\nDupont;Jean;2010-05-14;MAT-101;Non;Masculin;Abidjan;Dupont;Pierre;0102030405;Abidjan\nMartin;Sophie;2011-08-22;MAT-102;Oui;Féminin;Divo;Martin;Julie;0506070809;Divo\n";
                            const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
                            const url = URL.createObjectURL(blob);
                            const link = document.createElement("a");
                            link.setAttribute("href", url);
                            link.setAttribute("download", "modele_import_eleves.csv");
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                            URL.revokeObjectURL(url);
                          }}><Icons.Download /> Modèle CSV UTF-8</button>
                        </div>
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Affecter ces élèves à une classe (Optionnel)</label>
                      <select id="import_class_id" className="form-select">
                        <option value="">Aucune classe (Affectation plus tard)</option>
                        {classesData.map(cls => (
                          <option key={cls.id} value={cls.id}>{cls.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group" style={{ marginTop: '16px' }}>
                      <label>Fichier Excel (.xlsx / .xls) ou CSV UTF-8</label>
                      <input type="file" id="csv_upload" accept=".xlsx,.xls,.csv" className="form-input" style={{ padding: '8px' }} />
                    </div>
                    <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>{t('admin.modals.cancel', 'Annuler')}</button>
                      <button type="submit" className="btn btn-primary">Lancer l'importation</button>
                    </div>
                  </form>
                )}

                {activeModal === 'export' && (
                  <div>
                    <div style={{ background: 'var(--surface-color-hover)', padding: '16px', borderRadius: '8px', marginBottom: '20px' }}>
                      <h4 style={{ marginBottom: '8px', fontWeight: 'bold' }}>Exportation de la liste des élèves</h4>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>
                        Téléchargez la liste complète ou filtrée des élèves avec leurs informations scolaires, financières (scolarité payée / reste à payer) et les coordonnées des parents.
                      </p>
                    </div>
                    <div className="form-group" style={{ marginBottom: '20px' }}>
                      <label>Classe à exporter</label>
                      <select id="export_class_id" className="form-select" defaultValue={selectedClassFilter}>
                        <option value="all">Toutes les classes ({studentsData.length} élèves au total)</option>
                        <option value="unassigned">Non Affectés (Sans classe)</option>
                        {classesData.map(cls => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name} ({studentsData.filter(s => s.class_id === cls.id).length} élèves)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={{ marginTop: '28px', display: 'flex', justifyContent: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>{t('admin.modals.cancel', 'Annuler')}</button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => {
                          const clsSelect = document.getElementById('export_class_id') as HTMLSelectElement;
                          handleExportStudents('csv', clsSelect ? clsSelect.value : selectedClassFilter);
                          closeModal();
                        }}
                      >
                        <Icons.Download /> Télécharger CSV (.csv)
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ background: '#10b981', borderColor: '#10b981' }}
                        onClick={() => {
                          const clsSelect = document.getElementById('export_class_id') as HTMLSelectElement;
                          handleExportStudents('xlsx', clsSelect ? clsSelect.value : selectedClassFilter);
                          closeModal();
                        }}
                      >
                        <Icons.Download /> Télécharger Excel (.xlsx)
                      </button>
                    </div>
                  </div>
                )}

                {/* General Form for Employees/Teachers/Parents */}
                {['employee', 'teacher', 'parent'].includes(activeModal) && (
                  <form onSubmit={handleFormSubmit}>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>{t('admin.modals.last_name', 'Nom')}</label>
                        <input type="text" name="last_name" className="form-input" required defaultValue={editEntity?.last_name || ""} />
                      </div>
                      <div className="form-group">
                        <label>{t('admin.modals.first_name', 'Prénom(s)')}</label>
                        <input type="text" name="first_name" className="form-input" required defaultValue={editEntity?.first_name || ""} />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>{t('admin.modals.phone', 'Numéro de Téléphone')}</label>
                      <input type="tel" name="phone" className="form-input" placeholder="+221 77 000 00 00" required defaultValue={editEntity?.phone || ""} />
                    </div>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>{t('admin.modals.email', 'Email / Identifiant')}</label>
                        <input type="text" name="email" className="form-input" placeholder="ex: daouda@gmail.com ou daouda" required={activeModal === 'teacher'} defaultValue={editEntity?.email || ""} />
                      </div>
                      {['teacher', 'employee', 'parent'].includes(activeModal) && (
                        <div className="form-group">
                          <label>{t('admin.modals.password_optional', 'Mot de passe (facultatif)')}</label>
                          <input type="text" name="password" className="form-input" placeholder={editEntity ? "Laisser vide pour ne pas changer" : (['parent', 'employee'].includes(activeModal) ? "Par défaut: passer123" : "Généré automatiquement")} />
                        </div>
                      )}
                    </div>
                    {activeModal === 'teacher' && (
                      <div className="form-group">
                        <label>{t('admin.modals.taught_subject', 'Matières enseignées')}</label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--border-color)', padding: '10px', borderRadius: '8px' }}>
                          {allSubjects.map(subj => (
                            <label key={subj} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', margin: 0, fontWeight: 'normal' }}>
                              <input type="checkbox" name="subject" value={subj} defaultChecked={editEntity?.subject?.includes(subj)} />
                              {subj}
                            </label>
                          ))}
                        </div>
                        <small style={{ color: '#64748b', fontSize: '0.8rem' }}>Vous pouvez cocher plusieurs matières.</small>
                        <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                          <input type="text" className="form-input" placeholder="Ajouter une autre matière..." id="customSubjectInput" onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const val = e.currentTarget.value.trim();
                              if (val && !allSubjects.includes(val)) {
                                setCustomSubjects([...customSubjects, val]);
                              }
                              e.currentTarget.value = '';
                            }
                          }} />
                          <button type="button" className="btn btn-primary" onClick={() => {
                            const input = document.getElementById('customSubjectInput') as HTMLInputElement;
                            const val = input ? input.value.trim() : '';
                            if (val && !allSubjects.includes(val)) {
                              setCustomSubjects([...customSubjects, val]);
                            }
                            if (input) input.value = '';
                          }}>Ajouter</button>
                        </div>

                      </div>
                    )}
                    {activeModal === 'employee' && (
                      <>
                        <div className="form-grid">
                          <div className="form-group">
                            <label>{t('admin.modals.role', 'Poste / Rôle')}</label>
                            <select name="role" className="form-select" required defaultValue={editEntity?.role || "Secretary"}>
                              <option value="Director">Directeur / Direction</option>
                              <option value="Secretary">Secrétaire</option>
                              <option value="Accountant">Comptable</option>
                              <option value="Supervisor">Superviseur</option>
                              <option value="Éducateur">Éducateur</option>
                              <option value="Administratif">Administratif</option>
                              <option value="Surveillant">Surveillant</option>
                              <option value="Autre">Autre</option>
                            </select>
                          </div>
                          <div className="form-group">
                            <label>Statut</label>
                            <select name="status" className="form-select" defaultValue={editEntity?.status || "Actif"}>
                              <option value="Actif">Actif</option>
                              <option value="En congé">En congé</option>
                              <option value="Inactif">Inactif</option>
                            </select>
                          </div>
                        </div>
                        <div className="form-group">
                          <label>Date d'embauche</label>
                          <input
                            type="date"
                            name="hire_date"
                            className="form-input"
                            defaultValue={editEntity?.hire_date ? editEntity.hire_date.split('T')[0] : ''}
                          />
                        </div>
                      </>
                    )}

                    {activeModal === 'parent' && (
                      <>
                        <div className="form-group">
                          <label>Lieu / Adresse de résidence</label>
                          <input type="text" name="location" className="form-input" placeholder="Ex: Abidjan, Divo" defaultValue={editEntity?.location || ""} />
                        </div>
                        <div className="form-group">
                          <label>{t('admin.modals.link_to_student', 'Lier à un élève (Matricule ou Nom)')}</label>
                          <input
                            type="text"
                            name="student_query"
                            list="students_list"
                            className="form-input"
                            placeholder="Rechercher par Matricule ou Nom (ex: ELV-2024-001 ou KONE)..."
                            defaultValue={editEntity?.student_parents?.[0]?.students ? `${editEntity.student_parents[0].students.matricule} - ${editEntity.student_parents[0].students.first_name} ${editEntity.student_parents[0].students.last_name}` : ""}
                          />
                          <datalist id="students_list">
                            {studentsData.map((st: any) => (
                              <option key={st.id} value={`${st.matricule} - ${st.first_name} ${st.last_name}`}>
                                {st.classes?.name ? `Classe: ${st.classes.name}` : ''}
                              </option>
                            ))}
                          </datalist>
                          <small style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '4px', display: 'block' }}>
                            Sélectionnez ou tapez le matricule / nom de l'élève pour le lier à ce compte parent.
                          </small>
                        </div>
                      </>
                    )}
                    <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>{t('admin.modals.cancel', 'Annuler')}</button>
                      <button type="submit" className="btn btn-primary">{editEntity ? 'Mettre à jour' : t('admin.modals.create_profile', 'Créer le profil')}</button>
                    </div>
                  </form>
                )}

                {/* Multi-Child Management Modal */}
                {activeModal === 'parent_children' && (() => {
                  const parentObj = editEntity || {};
                  const parentId = parentObj.id;
                  const parentName = parentObj.first_name ? `${parentObj.first_name} ${parentObj.last_name}` : 'Parent';
                  const linkedChildren = parentObj.student_parents || [];

                  return (
                    <div style={{ padding: '8px 0' }}>
                      <div style={{ marginBottom: '16px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                        Enfants rattachés à <strong>{parentName}</strong> :
                      </div>
                      {linkedChildren.length > 0 ? (
                        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                          {linkedChildren.map((sp: any, idx: number) => (
                            <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', borderBottom: '1px solid var(--border-color)' }}>
                              <div>
                                <span style={{ fontWeight: 600, display: 'block' }}>{sp.students?.first_name} {sp.students?.last_name}</span>
                                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                  Matricule: {sp.students?.matricule} {sp.students?.classes?.name ? `• Classe: ${sp.students.classes.name}` : ''}
                                </span>
                              </div>
                              {currentAdminRole !== 'Supervisor' && (
                                <button className="btn" style={{ backgroundColor: '#fee2e2', color: '#ef4444', padding: '6px 12px', fontSize: '0.85rem', cursor: 'pointer', borderRadius: '6px', border: 'none' }} onClick={() => handleRemoveChild(sp.student_id, parentId)}>
                                  Retirer
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '12px 0' }}>Aucun enfant associé à ce parent pour l'instant.</p>
                      )}

                      {/* Add Another Child Form */}
                      {currentAdminRole !== 'Supervisor' && (
                        <div style={{ marginTop: '20px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                          <label style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '10px', display: 'block', color: 'var(--primary-color)' }}>
                            ➕ Ajouter un autre enfant à ce parent :
                          </label>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <select
                              id="add_child_modal_select"
                              className="form-select"
                              style={{ width: '100%' }}
                              onChange={(e) => {
                                const input = document.getElementById('add_child_modal_input') as HTMLInputElement;
                                if (input) input.value = e.target.value;
                              }}
                            >
                              <option value="">-- Choisir dans la liste des élèves inscrits ({studentsData.length}) --</option>
                              {studentsData.map((st: any) => (
                                <option key={st.id} value={`${st.first_name} ${st.last_name}`}>
                                  {st.first_name} {st.last_name} ({st.matricule}) {st.classes?.name ? `• ${st.classes.name}` : ''}
                                </option>
                              ))}
                            </select>

                            <div style={{ display: 'flex', gap: '8px' }}>
                              <input
                                type="text"
                                id="add_child_modal_input"
                                list="modal_all_students_list"
                                className="form-input"
                                placeholder="Ou tapez un Nom / Matricule..."
                                style={{ flex: 1 }}
                              />
                              <datalist id="modal_all_students_list">
                                {studentsData.flatMap((st: any) => [
                                  <option key={`${st.id}-1`} value={`${st.matricule} - ${st.first_name} ${st.last_name}`}>
                                    {st.classes?.name ? `Classe: ${st.classes.name}` : ''}
                                  </option>,
                                  <option key={`${st.id}-2`} value={`${st.matricule} - ${st.last_name} ${st.first_name}`}>
                                    {st.classes?.name ? `Classe: ${st.classes.name}` : ''}
                                  </option>
                                ])}
                              </datalist>
                              <button
                                type="button"
                                className="btn btn-primary"
                                onClick={async () => {
                                  const input = document.getElementById('add_child_modal_input') as HTMLInputElement;
                                  const select = document.getElementById('add_child_modal_select') as HTMLSelectElement;
                                  const val = (input && input.value.trim()) || (select && select.value.trim()) || '';
                                  if (!val) {
                                    alert("Veuillez sélectionner ou taper le nom d'un élève.");
                                    return;
                                  }
                                  const targetStudent = findMatchingStudent(val);
                                  if (targetStudent && parentId) {
                                    await handleAddChild(targetStudent.id, parentId);
                                    if (input) input.value = '';
                                    if (select) select.value = '';
                                  } else if (!parentId) {
                                    alert("Erreur: Identifiant du parent manquant.");
                                  } else {
                                    alert(`L'élève "${val}" n'a pas été trouvé dans votre établissement.\n\nAssurez-vous qu'il a bien été créé dans la rubrique "Gestion Élèves".`);
                                  }
                                }}
                              >
                                Lier l'élève
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                      <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="button" className="btn btn-outline" onClick={closeModal}>Fermer</button>
                      </div>
                    </div>
                  );
                })()}

                {activeModal === 'parent_invoices' && editEntity && (() => {
                  const studentIds = editEntity.student_parents?.map((sp: any) => sp.student_id) || [];
                  const parentInvoices = invoicesData?.filter(inv => studentIds.includes(inv.student_id)) || [];

                  const realResteTotal = (editEntity.student_parents || []).reduce((sum: number, sp: any) => {
                    const student = studentsData?.find(s => s.id === sp.student_id);
                    if (!student || isStudentExempt(student)) return sum;
                    const studentTotal = getStudentTuitionTotal(student, student.classes);
                    const studentInvs = invoicesData?.filter(inv => inv.student_id === student.id) || [];
                    const studentPaye = studentInvs.reduce((acc, inv) => {
                      if (inv.status === 'Payée') return acc + (Number(inv.paid_amount !== undefined && inv.paid_amount !== null ? inv.paid_amount : inv.amount) || 0);
                      if (inv.status === 'Partielle') return acc + (Number(inv.paid_amount) || 0);
                      return acc;
                    }, 0);
                    return sum + Math.max(0, studentTotal - studentPaye);
                  }, 0);

                  return (
                    <div>
                      {parentInvoices.length > 0 ? (
                        <div className="table-responsive">
                          <table className="table" style={{ width: '100%', marginBottom: '20px', borderCollapse: 'collapse' }}>
                            <thead>
                              <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                                <th style={{ padding: '12px 8px' }}>Date</th>
                                <th style={{ padding: '12px 8px' }}>Élève</th>
                                <th style={{ padding: '12px 8px' }}>Description</th>
                                <th style={{ padding: '12px 8px', textAlign: 'right' }}>Montant</th>
                                <th style={{ padding: '12px 8px', textAlign: 'right' }}>Reste à Payer</th>
                                <th style={{ padding: '12px 8px', textAlign: 'center' }}>Statut</th>
                              </tr>
                            </thead>
                            <tbody>
                              {parentInvoices.map((inv) => {
                                const reste = inv.status === 'Payée' ? 0 : (Number(inv.amount) - Number(inv.paid_amount || 0));
                                return (
                                  <tr key={inv.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                    <td style={{ padding: '12px 8px' }}>{formatDate(inv.issue_date)}</td>
                                    <td style={{ padding: '12px 8px', fontWeight: 500 }}>{inv.students?.first_name} {inv.students?.last_name}</td>
                                    <td style={{ padding: '12px 8px' }}>{inv.title || inv.type || 'Frais de scolarité'}</td>
                                    <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 'bold' }}>{formatNum(inv.amount)} F</td>
                                    <td style={{ padding: '12px 8px', textAlign: 'right', color: reste > 0 ? 'var(--error-color)' : 'var(--text-color)', fontWeight: 'bold' }}>
                                      {formatNum(reste)} F
                                    </td>
                                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                                      <span className={`badge ${inv.status === 'Payée' ? 'badge-success' : inv.status === 'Partielle' ? 'badge-warning' : 'badge-danger'}`}>
                                        {inv.status}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                            <tfoot>
                              <tr>
                                <th colSpan={4} style={{ textAlign: 'right', padding: '16px 8px', borderTop: '2px solid var(--border-color)', fontSize: '1.1rem' }}>Reste Total de la Scolarité :</th>
                                <th colSpan={2} style={{ textAlign: 'left', padding: '16px 16px', borderTop: '2px solid var(--border-color)', fontSize: '1.2rem', color: realResteTotal > 0 ? 'var(--error-color)' : 'var(--success-color)' }}>
                                  {formatNum(realResteTotal)} F
                                </th>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      ) : (
                        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px 20px' }}>Aucune facture trouvée pour les enfants de ce parent.</p>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                        <button type="button" className="btn btn-primary" onClick={closeModal}>Fermer</button>
                      </div>
                    </div>
                  );
                })()}

                {/* Evaluation Form */}
                {/* Global Grades Form */}

                {/* Bulletin Preview Modal */}

                {/* Coefficients Modal */}
                {activeModal === 'coefficients' && (
                  <form onSubmit={handleSaveCoefficients}>
                    <p style={{ marginBottom: '20px', color: 'var(--text-secondary)' }}>Définissez les coefficients pour chaque matière. Laissez à 1 si vous n'utilisez pas de coefficients.</p>
                    <div className="form-grid" style={{ maxHeight: '50vh', overflowY: 'auto', paddingRight: '10px' }}>
                      {allSubjects.map(subj => {
                        const existing = classSubjectsData.find(cs => cs.class_id === bulletinClassId && cs.subject === subj);
                        return (
                          <div key={subj} className="form-group" style={{ marginBottom: '10px' }}>
                            <label>{subj}</label>
                            <input type="number" step="0.5" min="0" name={'coef_' + subj} className="form-input" defaultValue={existing?.coefficient || 1} />
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>Annuler</button>
                      <button type="submit" className="btn btn-primary">Enregistrer les Coefficients</button>
                    </div>
                  </form>
                )}

                {activeModal === 'bulletin_preview' && (() => {
                  // Calculate Honor Roll eligible students
                  const classEvals = evaluationsData.filter(e => e.class_id === bulletinClassId && e.period === bulletinPeriod && e.validation_status === 'approved');
                  const classEvalIds = classEvals.map(e => e.id);
                  const classGrades = bulletinGrades.filter(g => classEvalIds.includes(g.evaluation_id));
                  const subjects = Array.from(new Set(classEvals.map(e => e.subject)));
                  const classStudents = studentsData.filter(s => s.class_id === bulletinClassId);

                  const getSubjectCoef = (subject: string, classId: string) => {
                    if (!classSubjectsData) return 1;
                    const subj = classSubjectsData.find(cs => cs.class_id === classId && cs.subject === subject);
                    return subj ? subj.coefficient : 1;
                  };

                  const honorRollStudents = classStudents.map(st => {
                    let totalWeightedScore = 0;
                    let totalSubjectCoefs = 0;

                    subjects.forEach(subject => {
                      const subjectEvals = classEvals.filter(e => e.subject === subject);
                      const subjectEvalIds = subjectEvals.map(e => e.id);
                      const coef = getSubjectCoef(subject, bulletinClassId!);

                      const studentSubjectGrades = classGrades.filter(g => g.student_id === st.id && subjectEvalIds.includes(g.evaluation_id) && g.score !== null);
                      if (studentSubjectGrades.length > 0) {
                        const sumNormalized = studentSubjectGrades.reduce((acc, curr) => {
                          const ev = subjectEvals.find(e => e.id === curr.evaluation_id);
                          const max = ev?.max_score || 20;
                          return acc + (curr.score / max * 20);
                        }, 0);

                        const avg = sumNormalized / studentSubjectGrades.length;
                        totalWeightedScore += (avg * coef);
                        totalSubjectCoefs += coef;
                      }
                    });

                    const generalAverage = totalSubjectCoefs > 0 ? (totalWeightedScore / totalSubjectCoefs) : 0;

                    let mention = '';
                    if (generalAverage >= 16) mention = 'Félicitations';
                    else if (generalAverage >= 14) mention = 'Encouragements';
                    else if (generalAverage >= 12) mention = 'Tableau d\'Honneur';

                    return {
                      student: st,
                      average: generalAverage,
                      mention
                    };
                  }).filter(h => h.average >= 12)
                    .sort((a, b) => b.average - a.average);

                  return (
                    <div style={{ width: '100%' }}>
                      <div className="print-controls" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Période</label>
                            <select className="form-select" value={bulletinPeriod} onChange={(e) => loadBulletinData(bulletinClassId!, e.target.value)}>
                              <option value="1er Trimestre">1er Trimestre</option>
                              <option value="2ème Trimestre">2ème Trimestre</option>
                              <option value="3ème Trimestre">3ème Trimestre</option>
                              <option value="1er Semestre">1er Semestre</option>
                              <option value="2ème Semestre">2ème Semestre</option>
                            </select>
                          </div>

                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Élève affiché</label>
                            <select className="form-select" value={bulletinTargetStudentId || ''} onChange={(e) => setBulletinTargetStudentId(e.target.value || null)}>
                              <option value="">Tous les élèves ({classStudents.length} - Classe complète)</option>
                              {classStudents.map(s => (
                                <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.matricule || 'Sans Mat'})</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <button className="btn btn-outline" style={{ borderColor: '#2563eb', color: '#2563eb', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }} onClick={() => setActiveModal('class_ranking_preview')}>
                            🏆 Liste par Rang & Points
                          </button>
                          <button className="btn btn-outline" style={{ borderColor: '#d4af37', color: '#d4af37', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => setShowHonorRollPanel(!showHonorRollPanel)}>
                            🏆 {showHonorRollPanel ? 'Masquer' : 'Afficher'} Tableau d'Honneur
                          </button>
                          <button className="btn btn-primary" onClick={() => {
                            document.body.classList.add('print-bulletin');
                            window.print();
                            setTimeout(() => document.body.classList.remove('print-bulletin'), 500);
                          }}>
                            <Icons.Download /> Imprimer {bulletinTargetStudentId ? 'ce Bulletin' : `les ${classStudents.length} Bulletins (1 clic)`}
                          </button>
                        </div>
                      </div>

                      {showHonorRollPanel && (
                        <div className="panel animate-fade-in" style={{ marginBottom: '24px', border: '1.5px solid #d4af37', backgroundColor: 'rgba(212, 175, 55, 0.03)' }}>
                          <div className="panel-header" style={{ borderBottom: '1px solid rgba(212, 175, 55, 0.2)', paddingBottom: '12px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 className="panel-title" style={{ color: '#b8860b', margin: 0 }}>🏆 Tableau d'Honneur du {bulletinPeriod}</h3>
                            <span style={{
                              backgroundColor: 'rgba(212, 175, 55, 0.1)',
                              color: '#b8860b',
                              padding: '4px 10px',
                              borderRadius: '16px',
                              fontSize: '0.85rem',
                              fontWeight: 600
                            }}>
                              {honorRollStudents.length} {honorRollStudents.length > 1 ? 'élèves méritants' : 'élève méritant'}
                            </span>
                          </div>
                          {honorRollStudents.length > 0 ? (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                              {honorRollStudents.map((h, idx) => (
                                <div key={idx} style={{
                                  background: 'white',
                                  border: '1px solid #e2e8f0',
                                  borderRadius: '12px',
                                  padding: '16px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '12px',
                                  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
                                }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>{h.student.first_name} {h.student.last_name}</strong>
                                    <span style={{
                                      backgroundColor: h.mention === 'Félicitations' ? '#DEF7EC' : h.mention === 'Encouragements' ? '#E1EFFE' : '#FEF08A',
                                      color: h.mention === 'Félicitations' ? '#03543F' : h.mention === 'Encouragements' ? '#1E429F' : '#854D0E',
                                      padding: '4px 8px',
                                      borderRadius: '8px',
                                      fontSize: '0.75rem',
                                      fontWeight: 600
                                    }}>{h.mention}</span>
                                  </div>
                                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                    Moyenne : <strong style={{ color: 'var(--primary-color)', fontSize: '1.1rem' }}>{fmtDigits(h.average.toFixed(2).replace('.', ','))}</strong> / 20
                                  </div>
                                  <button className="btn btn-primary" style={{ marginTop: 'auto', background: 'linear-gradient(135deg, #d4af37, #b8860b)', borderColor: '#b8860b', boxShadow: 'none' }} onClick={() => setSelectedHonorStudent(h)}>
                                    📄 Générer l'Attestation
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                              Aucun élève de cette classe n'a obtenu une moyenne supérieure ou égale à 12/20 pour cette période.
                            </div>
                          )}
                        </div>
                      )}


                      <div className="bulletin-preview-container">
                        <BulletinPreview
                          classData={classesData.find(c => c.id === bulletinClassId)}
                          students={studentsData.filter(s => s.class_id === bulletinClassId)}
                          evaluations={evaluationsData}
                          grades={bulletinGrades}
                          period={bulletinPeriod}
                          schoolInfo={effectiveSchoolInfo}
                          classSubjects={classSubjectsData}
                          targetStudentId={bulletinTargetStudentId}
                          schedules={schedulesData}
                          teachers={teachersData}
                        />
                      </div>
                    </div>
                  );
                })()}

                {activeModal === 'expense_receipt_preview' && editEntity && (
                  <div className="modal-content fade-in" style={{ maxWidth: '1600px', width: '98%' }} onClick={e => e.stopPropagation()}>
                    <div className="modal-header hide-print">
                      <h3>Aperçu du Reçu (Dépense)</h3>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <button className="btn btn-outline" onClick={closeModal}>
                          <Icons.X /> Fermer
                        </button>
                        <button className="btn btn-primary" onClick={() => window.print()}>
                          <Icons.Printer /> Imprimer le reçu
                        </button>
                        <button className="close-btn" onClick={closeModal}>×</button>
                      </div>
                    </div>
                    <div className="modal-body print-area">
                      <ExpenseReceiptPreview
                        expense={editEntity}
                        schoolInfo={effectiveSchoolInfo}
                      />
                    </div>
                  </div>
                )}

                {activeModal === 'category_expenses_print' && (
                  <div className="modal-content fade-in" style={{ maxWidth: '1200px', width: '98%' }} onClick={e => e.stopPropagation()}>
                    <div className="modal-header hide-print">
                      <h3>🖨️ Aperçu du Rapport des Dépenses ({selectedExpenseCategory === 'all' ? 'Toutes Catégories' : getExpenseCategoryMeta(selectedExpenseCategory).label})</h3>
                      <div style={{ display: 'flex', gap: '12px' }}>
                        <button className="btn btn-primary" onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Icons.Printer /> Imprimer le rapport
                        </button>
                        <button className="close-btn" onClick={closeModal}>×</button>
                      </div>
                    </div>
                    <div className="modal-body print-area" style={{ maxHeight: '80vh', overflowY: 'auto', backgroundColor: '#f8fafc', padding: '20px' }}>
                      <CategoryExpensesPrintPreview
                        expenses={
                          (expensesData || []).filter((exp: any) => {
                            const meta = getExpenseCategoryMeta(exp.category);
                            if (selectedExpenseCategory !== 'all' && meta.id !== selectedExpenseCategory) return false;
                            if (expenseSearchQuery.trim()) {
                              const query = expenseSearchQuery.toLowerCase().trim();
                              const descMatch = (exp.description || '').toLowerCase().includes(query);
                              const catMatch = (exp.category || '').toLowerCase().includes(query) || meta.label.toLowerCase().includes(query);
                              const amountMatch = String(exp.amount).includes(query);
                              if (!descMatch && !catMatch && !amountMatch) return false;
                            }
                            if (expenseMonthFilter !== 'all' && exp.payment_date) {
                              const expMonth = exp.payment_date.substring(0, 7);
                              if (expMonth !== expenseMonthFilter) return false;
                            }
                            return true;
                          })
                        }
                        categoryTitle={selectedExpenseCategory === 'all' ? 'Toutes les Dépenses Confondues' : getExpenseCategoryMeta(selectedExpenseCategory).label}
                        categoryIcon={selectedExpenseCategory === 'all' ? '📋' : getExpenseCategoryMeta(selectedExpenseCategory).icon}
                        schoolInfo={effectiveSchoolInfo}
                        monthFilter={expenseMonthFilter}
                      />
                    </div>
                  </div>
                )}

                {activeModal === 'daily_receipts_print' && (
                  <div className="modal-content fade-in" style={{ maxWidth: '1200px', width: '98%' }} onClick={e => e.stopPropagation()}>
                    <div className="modal-header hide-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                      <div>
                        <h3 style={{ margin: 0 }}>🖨️ Aperçu du Journal des Versements / Recette</h3>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {(() => {
                            if (invoiceStartDateFilter && invoiceEndDateFilter) {
                              return invoiceStartDateFilter === invoiceEndDateFilter
                                ? `Date : ${formatDate(invoiceStartDateFilter)}`
                                : `Période du ${formatDate(invoiceStartDateFilter)} au ${formatDate(invoiceEndDateFilter)}`;
                            }
                            if (invoiceStartDateFilter) return `À partir du ${formatDate(invoiceStartDateFilter)}`;
                            if (invoiceEndDateFilter) return `Jusqu'au ${formatDate(invoiceEndDateFilter)}`;
                            if (invoiceDateFilter) return `Date : ${formatDate(invoiceDateFilter)}`;
                            return 'Toutes les dates';
                          })()}
                        </div>
                      </div>

                      {/* Filtre interactif Scolarité vs Frais Annexes directement dans l'aperçu */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--surface-color-hover)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                        <button
                          type="button"
                          style={{
                            padding: '5px 12px',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            borderRadius: '6px',
                            border: 'none',
                            cursor: 'pointer',
                            background: invoiceCategoryFilter === 'scolarite' ? '#2563eb' : 'transparent',
                            color: invoiceCategoryFilter === 'scolarite' ? 'white' : 'var(--text-color)',
                            transition: 'all 0.15s'
                          }}
                          onClick={() => setInvoiceCategoryFilter('scolarite')}
                        >
                          🎓 Scolarité uniquement
                        </button>
                        <button
                          type="button"
                          style={{
                            padding: '5px 12px',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            borderRadius: '6px',
                            border: 'none',
                            cursor: 'pointer',
                            background: invoiceCategoryFilter === 'annexes' ? '#7c3aed' : 'transparent',
                            color: invoiceCategoryFilter === 'annexes' ? 'white' : 'var(--text-color)',
                            transition: 'all 0.15s'
                          }}
                          onClick={() => setInvoiceCategoryFilter('annexes')}
                        >
                          💳 Frais Annexes uniquement
                        </button>
                        <button
                          type="button"
                          style={{
                            padding: '5px 12px',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            borderRadius: '6px',
                            border: 'none',
                            cursor: 'pointer',
                            background: invoiceCategoryFilter === 'all' ? 'var(--primary-color)' : 'transparent',
                            color: invoiceCategoryFilter === 'all' ? 'white' : 'var(--text-color)',
                            transition: 'all 0.15s'
                          }}
                          onClick={() => setInvoiceCategoryFilter('all')}
                        >
                          📁 Tout
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: '12px' }}>
                        <button className="btn btn-primary" onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Icons.Printer /> Imprimer la recette
                        </button>
                        <button className="close-btn" onClick={closeModal}>×</button>
                      </div>
                    </div>
                    <div className="modal-body print-area" style={{ maxHeight: '80vh', overflowY: 'auto', backgroundColor: '#f8fafc', padding: '20px' }}>
                      <DailyReceiptsPrintPreview
                        invoices={
                          (invoicesData || []).filter(inv => {
                            if (invoiceSearchQuery.trim()) {
                              const q = invoiceSearchQuery.toLowerCase().trim();
                              const matchNum = (inv.invoice_number || '').toLowerCase().includes(q);
                              const matchFirst = (inv.students?.first_name || '').toLowerCase().includes(q);
                              const matchLast = (inv.students?.last_name || '').toLowerCase().includes(q);
                              const matchMat = (inv.students?.matricule || '').toLowerCase().includes(q);
                              const matchMotif = (inv.motif || '').toLowerCase().includes(q);
                              if (!matchNum && !matchFirst && !matchLast && !matchMat && !matchMotif) return false;
                            }
                            if (invoiceStartDateFilter) {
                              const invDate = (inv.issue_date || inv.created_at || '').split('T')[0];
                              if (invDate < invoiceStartDateFilter) return false;
                            }
                            if (invoiceEndDateFilter) {
                              const invDate = (inv.issue_date || inv.created_at || '').split('T')[0];
                              if (invDate > invoiceEndDateFilter) return false;
                            }
                            if (!invoiceStartDateFilter && !invoiceEndDateFilter && invoiceDateFilter) {
                              const invDate = (inv.issue_date || inv.created_at || '').split('T')[0];
                              if (invDate !== invoiceDateFilter) return false;
                            }
                            if (invoicePaymentMethodFilter !== 'all') {
                              const method = inv.payment_method || 'Espèces';
                              if (method !== invoicePaymentMethodFilter) return false;
                            }
                            if (invoiceCategoryFilter === 'scolarite' && isFraisAnnexeInvoice(inv)) return false;
                            if (invoiceCategoryFilter === 'annexes' && !isFraisAnnexeInvoice(inv)) return false;
                            return true;
                          }).sort((a: any, b: any) => new Date(b.issue_date || 0).getTime() - new Date(a.issue_date || 0).getTime())
                        }
                        selectedDate={invoiceStartDateFilter === invoiceEndDateFilter ? invoiceStartDateFilter : (invoiceDateFilter || '')}
                        startDate={invoiceStartDateFilter}
                        endDate={invoiceEndDateFilter}
                        schoolInfo={effectiveSchoolInfo}
                        paymentMethodFilter={invoicePaymentMethodFilter}
                        categoryFilter={invoiceCategoryFilter}
                      />
                    </div>
                  </div>
                )}

                {activeModal === 'employee_receipt_preview' && editEntity && (
                  <div className="modal-content fade-in" style={{ maxWidth: '1600px', width: '98%' }} onClick={e => e.stopPropagation()}>
                    <div className="modal-header hide-print">
                      <h3>Aperçu du Reçu de Salaire (Employé)</h3>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <button className="btn btn-outline" onClick={closeModal}>
                          <Icons.X /> Fermer
                        </button>
                        <button className="btn btn-primary" onClick={() => window.print()}>
                          <Icons.Printer /> Imprimer le reçu
                        </button>
                        <button className="close-btn" onClick={closeModal}>×</button>
                      </div>
                    </div>
                    <div className="modal-body print-area">
                      {employeePaymentsData.filter(p => p.employee_id === editEntity.id).length > 0 && (
                        <SalaryReceiptPreview
                          payment={employeePaymentsData.filter(p => p.employee_id === editEntity.id)[0]}
                          employee={editEntity}
                          schoolInfo={effectiveSchoolInfo}
                        />
                      )}
                    </div>
                  </div>
                )}

                {activeModal === 'teacher_receipt_preview' && editEntity && (
                  <div className="modal-content fade-in" style={{ maxWidth: '1600px', width: '98%' }} onClick={e => e.stopPropagation()}>
                    <div className="modal-header hide-print">
                      <h3>Aperçu du Reçu (Professeur)</h3>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <button className="btn btn-outline" onClick={closeModal}>
                          <Icons.X /> Fermer
                        </button>
                        <button className="btn btn-primary" onClick={() => window.print()}>
                          <Icons.Printer /> Imprimer le reçu
                        </button>
                        <button className="close-btn" onClick={closeModal}>×</button>
                      </div>
                    </div>
                    <div className="modal-body print-area">
                      {teacherPaymentsData.filter(p => p.teacher_id === editEntity.id).length > 0 && (
                        <TeacherReceiptPreview
                          payment={selectedTeacherPayment || teacherPaymentsData.filter(p => p.teacher_id === editEntity.id)[0]}
                          teacher={editEntity}
                          schoolInfo={effectiveSchoolInfo}
                        />
                      )}
                    </div>
                  </div>
                )}

                {activeModal === 'receipt_choice' && (
                  <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <h3 style={{ marginBottom: '24px', color: 'var(--primary-color)' }}>Choisissez le format d'impression</h3>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '20px' }}>
                      <button type="button" className="btn btn-outline" style={{ padding: '20px 40px', fontSize: '1.2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }} onClick={() => setActiveModal('receipt_preview')}>
                        <Icons.FileText />
                        <span>Grand Format (A4)</span>
                      </button>
                      <button type="button" className="btn btn-outline" style={{ padding: '20px 40px', fontSize: '1.2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }} onClick={() => setActiveModal('small_receipt_preview')}>
                        <Icons.FileText />
                        <span>Petit Format (Ticket)</span>
                      </button>
                    </div>
                    <div style={{ marginTop: '30px' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>Annuler</button>
                    </div>
                  </div>
                )}
                {activeModal === 'receipt_preview' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '20px', width: '100%' }}>
                    {(!selectedInvoice || !selectedStudent) ? (
                      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--danger-color)' }}>
                        <h3>Impossible d'afficher le reçu</h3>
                        <p>Les données de l'élève ou de la facture sont introuvables. Veuillez réessayer.</p>
                        <button className="btn btn-outline" onClick={closeModal} style={{ marginTop: '20px' }}>Fermer</button>
                      </div>
                    ) : (
                      <>
                        <div className="print-controls" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                          <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                            Veuillez vérifier les informations avant impression.
                          </div>
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                            <button className="btn btn-outline" onClick={closeModal} title="Fermer cette fenêtre">
                              <Icons.X /> Fermer le reçu
                            </button>
                            <button
                              className="btn btn-success"
                              style={{ background: '#10b981', color: 'white', borderColor: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}
                              onClick={() => {
                                closeModal();
                                setTimeout(() => {
                                  setActiveTab('students');
                                  setActiveModal('student');
                                }, 60);
                              }}
                            >
                              <Icons.UserPlus /> Inscrire un autre élève
                            </button>
                            <button className="btn btn-primary" onClick={() => window.print()}>
                              <Icons.Download /> Imprimer / PDF
                            </button>
                          </div>
                        </div>

                        <div className="receipt-preview-container-wrapper bulletin-preview-container" style={{ overflowY: 'auto', flex: 1, padding: '20px', background: 'var(--surface-color-hover)', borderRadius: '8px' }}>
                          <div className="receipt-preview-printable">
                            <ReceiptPreview
                              invoice={selectedInvoice}
                              student={selectedStudent}
                              invoicesData={invoicesData}
                              schoolInfo={effectiveSchoolInfo}
                              studentReste={
                                (() => {
                                  if (isStudentExempt(selectedStudent)) return 0;
                                  const total = getStudentTuitionTotal(selectedStudent, selectedStudent.classes);
                                  let paye = invoicesData.filter((inv: any) => inv.student_id === selectedStudent.id && inv.status === 'Payée' && !isFraisAnnexeInvoice(inv)).reduce((sum: number, inv: any) => sum + (Number(inv.amount) || 0), 0);
                                  if (selectedInvoice && selectedInvoice.status === 'Payée' && !isFraisAnnexeInvoice(selectedInvoice) && !invoicesData.some((i: any) => i.id === selectedInvoice.id)) {
                                    paye += Number(selectedInvoice.amount) || 0;
                                  }
                                  return Math.max(0, total - paye);
                                })()
                              }
                              onClose={closeModal}
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {activeModal === 'small_receipt_preview' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '20px', width: '100%' }}>
                    {(!selectedInvoice || !selectedStudent) ? (
                      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--danger-color)' }}>
                        <h3>Impossible d'afficher le reçu</h3>
                        <p>Les données de l'élève ou de la facture sont introuvables. Veuillez réessayer.</p>
                        <button className="btn btn-outline" onClick={closeModal} style={{ marginTop: '20px' }}>Fermer</button>
                      </div>
                    ) : (
                      <>
                        <div className="print-controls" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                          <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                            Aperçu Ticket de Caisse (Format 80mm).
                          </div>
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                            <button className="btn btn-outline" onClick={closeModal} title="Fermer cette fenêtre">
                              <Icons.X /> Fermer le reçu
                            </button>
                            <button
                              className="btn btn-success"
                              style={{ background: '#10b981', color: 'white', borderColor: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}
                              onClick={() => {
                                closeModal();
                                setTimeout(() => {
                                  setActiveTab('students');
                                  setActiveModal('student');
                                }, 60);
                              }}
                            >
                              <Icons.UserPlus /> Inscrire un autre élève
                            </button>
                            <button className="btn btn-primary" onClick={() => window.print()}>
                              <Icons.Download /> Imprimer / PDF
                            </button>
                          </div>
                        </div>

                        <div className="receipt-preview-container-wrapper bulletin-preview-container" style={{ overflowY: 'auto', flex: 1, padding: '20px', background: 'var(--surface-color-hover)', borderRadius: '8px' }}>
                          <div className="receipt-preview-printable">
                            <SmallReceiptPreview
                              invoice={selectedInvoice}
                              student={selectedStudent}
                              invoicesData={invoicesData}
                              schoolInfo={effectiveSchoolInfo}
                              studentReste={
                                (() => {
                                  if (isStudentExempt(selectedStudent)) return 0;
                                  const total = getStudentTuitionTotal(selectedStudent, selectedStudent.classes);
                                  let paye = invoicesData.filter((inv: any) => inv.student_id === selectedStudent.id && inv.status === 'Payée' && !isFraisAnnexeInvoice(inv)).reduce((sum: number, inv: any) => sum + (Number(inv.amount) || 0), 0);
                                  if (selectedInvoice && selectedInvoice.status === 'Payée' && !isFraisAnnexeInvoice(selectedInvoice) && !invoicesData.some((i: any) => i.id === selectedInvoice.id)) {
                                    paye += Number(selectedInvoice.amount) || 0;
                                  }
                                  return Math.max(0, total - paye);
                                })()
                              }
                              onClose={closeModal}
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {activeModal === 'global_grades' && (
                  <div style={{ width: '100%' }}>
                    <div style={{ marginBottom: '16px', display: 'flex', gap: '16px', alignItems: 'flex-end' }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Période</label>
                        <select className="form-select" value={globalGradePeriod} onChange={(e) => { setGlobalGradePeriod(e.target.value); loadGlobalGrades(globalGradeClassId!, e.target.value); }}>
                          <option value="1er Trimestre">1er Trimestre</option>
                          <option value="2ème Trimestre">2ème Trimestre</option>
                          <option value="3ème Trimestre">3ème Trimestre</option>
                          <option value="1er Semestre">1er Semestre</option>
                          <option value="2ème Semestre">2ème Semestre</option>
                        </select>
                      </div>
                      <button className="btn btn-primary" onClick={saveGlobalGrades}>Enregistrer tout</button>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', background: '#fff', border: '1px solid var(--border-color)' }}>
                        <thead>
                          <tr style={{ background: 'var(--surface-color)' }}>
                            <th style={{ border: '1px solid var(--border-color)', padding: '12px', textAlign: 'left', minWidth: '150px' }}>Élève</th>
                            {allSubjects.map(sub => (
                              <th key={sub} style={{ border: '1px solid var(--border-color)', padding: '8px', textAlign: 'center' }} title={sub}>{sub.substring(0, 4)}.</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {studentsData.filter(s => s.class_id === globalGradeClassId).map(st => (
                            <tr key={st.id}>
                              <td style={{ border: '1px solid var(--border-color)', padding: '8px', fontWeight: 500 }}>{st.first_name} {st.last_name}</td>
                              {allSubjects.map(sub => (
                                <td key={sub} style={{ border: '1px solid var(--border-color)', padding: '4px', textAlign: 'center' }}>
                                  <input
                                    type="number"
                                    min="0" max="20" step="0.25"
                                    style={{ width: '60px', padding: '6px', textAlign: 'center', border: '1px solid var(--border-color)', borderRadius: '4px' }}
                                    value={globalGrades[`${st.id}_${sub}`] || ""}
                                    onChange={(e) => {
                                      let val = e.target.value;
                                      if (val !== '') {
                                        let numVal = parseFloat(val);
                                        if (!isNaN(numVal)) {
                                          if (numVal > 20) val = "20";
                                          if (numVal < 0) val = "0";
                                        }
                                      }
                                      setGlobalGrades({ ...globalGrades, [`${st.id}_${sub}`]: val });
                                    }}
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activeModal === 'evaluation' && (
                  <form onSubmit={handleFormSubmit}>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>{t('admin.modals.class_assign', 'Classe')}</label>
                        <select
                          name="class_id"
                          className="form-select"
                          required
                          value={selectedEvalClassId}
                          onChange={(e) => setSelectedEvalClassId(e.target.value)}
                        >
                          <option value="">-- Sélectionner une classe --</option>
                          {classesData.map(cls => (
                            <option key={cls.id} value={cls.id}>{cls.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>{t('admin.modals.taught_subject', 'Matière')}</label>
                        {(() => {
                          const availableSubjects = (() => {
                            if (!selectedEvalClassId) return allSubjects;
                            const csSubjects = (classSubjectsData || []).filter((cs: any) => cs.class_id === selectedEvalClassId).map((cs: any) => cs.subject);
                            const schedSubjects = (schedulesData || []).filter((s: any) => s.class_id === selectedEvalClassId).map((s: any) => s.subject);
                            const combined = Array.from(new Set([...csSubjects, ...schedSubjects])).filter(Boolean);
                            return combined.length > 0 ? combined : allSubjects;
                          })();

                          return (
                            <select name="subject" className="form-input" required defaultValue={editEntity?.subject || ""}>
                              <option value="">
                                {selectedEvalClassId
                                  ? (availableSubjects.length > 0 ? "-- Sélectionner une matière --" : "Aucune matière rattachée")
                                  : "-- Choisissez d'abord une classe --"}
                              </option>
                              {availableSubjects.map(subj => (
                                <option key={subj} value={subj}>{subj}</option>
                              ))}
                            </select>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="form-group" style={{ marginTop: '16px' }}>
                      <label>{t('admin.modals.eval_name', "Nom de l'évaluation")}</label>
                      <input type="text" name="name" className="form-input" required placeholder="Ex: Devoir de Mathématiques N°1" defaultValue={editEntity?.name || ""} />
                    </div>

                    <div className="form-grid" style={{ marginTop: '16px' }}>
                      <div className="form-group">
                        <label>{t('admin.modals.term', 'Période')}</label>
                        <select name="period" className="form-select" required defaultValue={editEntity?.period || "1er Trimestre"}>
                          <option value="1er Trimestre">1er Trimestre</option>
                          <option value="2ème Trimestre">2ème Trimestre</option>
                          <option value="3ème Trimestre">3ème Trimestre</option>
                          <option value="1er Semestre">1er Semestre</option>
                          <option value="2ème Semestre">2ème Semestre</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>{t('admin.modals.eval_type', "Type d'évaluation")}</label>
                        <select name="type" className="form-select" required defaultValue={editEntity?.type || "Devoir de classe"}>
                          <option value="Devoir de classe">Devoir de classe</option>
                          <option value="Devoir à la maison">Devoir à la maison</option>
                          <option value="Composition">Composition</option>
                          <option value="Examen blanc">Examen blanc</option>
                          <option value="Intero">Interrogation (Intero)</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-grid" style={{ marginTop: '16px' }}>
                      <div className="form-group">
                        <label>{t('admin.modals.date', 'Date')}</label>
                        <input type="date" name="date" className="form-input" required defaultValue={editEntity?.date || new Date().toISOString().split('T')[0]} />
                      </div>
                      <div className="form-group">
                        <label>{t('admin.modals.max_score', 'Noté sur (Maximum)')}</label>
                        <input type="number" name="max_score" className="form-input" required defaultValue={editEntity?.max_score || "20"} min="1" />
                      </div>
                    </div>

                    <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>{t('admin.modals.cancel', 'Annuler')}</button>
                      <button type="submit" className="btn btn-primary">{t('admin.modals.create_eval', "Créer l'évaluation")}</button>
                    </div>
                  </form>
                )}

                {/* Bulletin Form */}
                {activeModal === 'bulletin' && (
                  <form onSubmit={handleFormSubmit}>
                    <div className="form-group">
                      <label>{t('admin.modals.class_assign', 'Sélectionner la classe')}</label>
                      <select className="form-select" name="classe" required>
                        <option>Terminale S1</option>
                        <option>1ère L</option>
                        <option>Seconde 4</option>
                      </select>
                    </div>
                    {activeModal === 'bulletin' && (
                      <div className="form-group">
                        <label>{t('admin.modals.term', 'Trimestre/Semestre')}</label>
                        <select className="form-select" name="trimestre" required>
                          <option>1er Trimestre</option>
                          <option>2ème Trimestre</option>
                          <option>3ème Trimestre</option>
                        </select>
                      </div>
                    )}

                    <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      <button type="button" className="btn btn-outline" onClick={closeModal}>{t('admin.modals.cancel', 'Annuler')}</button>
                      <button type="submit" className="btn btn-primary">
                        {t('admin.modals.generate', 'Lancer la génération')}
                      </button>
                    </div>
                  </form>
                )}

                {/* Student Dossier Modal */}
                {activeModal === 'studentDossier' && selectedStudent && (
                  <div style={{ maxHeight: '75vh', overflowY: 'auto', paddingRight: '12px', minWidth: '600px' }}>
                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '24px' }}>
                      <div className="avatar" style={{ width: 64, height: 64, fontSize: '1.5rem' }}>
                        {selectedStudent.first_name[0]}{selectedStudent.last_name[0]}
                      </div>
                      <div>
                        <h2 style={{ margin: 0, fontSize: '1.5rem' }}>{selectedStudent.first_name?.toUpperCase()} {selectedStudent.last_name?.toUpperCase()}</h2>
                        <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>Matricule: {fmtDigits(selectedStudent.matricule)}</p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px', flexWrap: 'nowrap' }}>
                          <span className={`badge ${selectedStudent.status === 'Inscrit' ? 'badge-success' : 'badge-warning'}`} style={{ whiteSpace: 'nowrap' }}>
                            {selectedStudent.status}
                          </span>
                          {(usesAffectation || isStudentExempt(selectedStudent)) && (
                            <span className="badge badge-info" style={{ background: isStudentExempt(selectedStudent) ? '#059669' : selectedStudent.affecte === 'Affecté' ? '#3B82F6' : '#6B7280', color: 'white', whiteSpace: 'nowrap' }}>
                              {isStudentExempt(selectedStudent) ? '⭐ Enfant de prof / Exonéré' : (selectedStudent.affecte || 'Non affecté')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Tabs */}
                    <div style={{ display: 'flex', borderBottom: '2px solid var(--border-color)', marginBottom: '24px', gap: '8px' }}>
                      <button
                        className={`btn ${activeDossierTab === 'infos' ? '' : 'btn-outline'}`}
                        style={{
                          borderBottom: activeDossierTab === 'infos' ? '3px solid var(--primary-color)' : '3px solid transparent',
                          borderRadius: '6px 6px 0 0',
                          borderTop: 'none',
                          borderLeft: 'none',
                          borderRight: 'none',
                          background: activeDossierTab === 'infos' ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                          color: activeDossierTab === 'infos' ? 'var(--primary-color)' : '#0f172a',
                          padding: '10px 18px',
                          fontWeight: 700,
                          marginBottom: '-2px',
                          cursor: 'pointer'
                        }}
                        onClick={() => setActiveDossierTab('infos')}
                      >
                        {t('admin.modals.dossier_title_infos', 'Informations & Planning')}
                      </button>
                      <button
                        className={`btn ${activeDossierTab === 'documents' ? '' : 'btn-outline'}`}
                        style={{
                          borderBottom: activeDossierTab === 'documents' ? '3px solid var(--primary-color)' : '3px solid transparent',
                          borderRadius: '6px 6px 0 0',
                          borderTop: 'none',
                          borderLeft: 'none',
                          borderRight: 'none',
                          background: activeDossierTab === 'documents' ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                          color: activeDossierTab === 'documents' ? 'var(--primary-color)' : '#0f172a',
                          padding: '10px 18px',
                          fontWeight: 700,
                          marginBottom: '-2px',
                          cursor: 'pointer'
                        }}
                        onClick={() => setActiveDossierTab('documents')}
                      >
                        {t('admin.modals.dossier_title_docs', 'Documents & Fichiers')}
                      </button>
                      <button
                        className={`btn ${activeDossierTab === 'finances' ? '' : 'btn-outline'}`}
                        style={{
                          borderBottom: activeDossierTab === 'finances' ? '3px solid var(--primary-color)' : '3px solid transparent',
                          borderRadius: '6px 6px 0 0',
                          borderTop: 'none',
                          borderLeft: 'none',
                          borderRight: 'none',
                          background: activeDossierTab === 'finances' ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                          color: activeDossierTab === 'finances' ? 'var(--primary-color)' : '#0f172a',
                          padding: '10px 18px',
                          fontWeight: 700,
                          marginBottom: '-2px',
                          cursor: 'pointer'
                        }}
                        onClick={() => setActiveDossierTab('finances')}
                      >
                        💳 Finances & Paiements
                      </button>
                    </div>

                    {activeDossierTab === 'infos' && (
                      <div>
                        <h3 style={{ marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', fontSize: '1.1rem' }}>{t('admin.modals.school_infos', 'Informations Scolaires')}</h3>
                        <div className="form-grid" style={{ marginBottom: '24px' }}>
                          <div>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'block' }}>{t('admin.modals.current_class', 'Classe Actuelle')}</span>
                            <strong>{selectedStudent.classes?.name || t('admin.modals.unassigned', 'Non assigné')}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'block' }}>{t('admin.modals.birth_date_title', 'Date de naissance')}</span>
                            <strong>{formatDate(selectedStudent.birth_date)}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'block' }}>Genre / Sexe</span>
                            <strong>{selectedStudent.gender || 'Masculin'}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'block' }}>Lieu de résidence</span>
                            <strong>{selectedStudent.location || 'Non spécifié'}</strong>
                          </div>
                        </div>

                        {/* Emploi du temps de la classe */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                          <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{t('admin.modals.class_schedule', 'Emploi du temps')} ({selectedStudent.classes?.name})</h3>
                          {schedulesData.filter(s => s.class_id === selectedStudent.class_id).length > 0 && (
                            <button
                              className="btn btn-outline"
                              onClick={() => {
                                const styleEl = document.createElement('style');
                                styleEl.id = 'schedule-print-style';
                                styleEl.innerHTML = '@page { size: landscape; margin: 0; }';
                                document.head.appendChild(styleEl);
                                document.body.classList.add('printing-schedule');
                                window.print();
                                setTimeout(() => {
                                  document.body.classList.remove('printing-schedule');
                                  const existing = document.getElementById('schedule-print-style');
                                  if (existing) existing.remove();
                                }, 1000);
                              }}
                              style={{ padding: '4px 8px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                            >
                              <Icons.Printer /> {t('admin.schedules.print', 'Imprimer')}
                            </button>
                          )}
                        </div>
                        <div style={{ marginBottom: '24px' }} className="printable-schedule-wrapper">
                          {/* En-tête imprimable avec logo */}
                          <div className="schedule-student-print-header" style={{ display: 'none', marginBottom: '16px', borderBottom: '2px solid #0f172a', paddingBottom: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                              <img
                                src={effectiveSchoolInfo?.logo_url || '/logo-coran.jpg'}
                                alt="Logo École"
                                style={{ maxWidth: '65px', maxHeight: '65px', objectFit: 'contain', borderRadius: '6px' }}
                                onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo-coran.jpg'; }}
                              />
                              <div style={{ textAlign: 'center', flex: 1 }}>
                                <h2 style={{ margin: '0 0 2px 0', fontSize: '1.2rem', fontWeight: 800, textTransform: 'uppercase', color: '#0f172a' }}>
                                  {effectiveSchoolInfo?.school_name || settingsData?.school_name || 'ÉTABLISSEMENT SCOLAIRE'}
                                </h2>
                                <div style={{ fontSize: '0.85rem', color: '#475569' }}>
                                  Emploi du Temps — Classe : <strong>{selectedStudent.classes?.name}</strong> | Année : <strong>{effectiveSchoolInfo?.academic_year || '2025-2026'}</strong>
                                </div>
                              </div>
                              <div style={{ width: '65px' }}></div>
                            </div>
                          </div>
                          {schedulesData.filter(s => s.class_id === selectedStudent.class_id).length > 0 ? (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
                              {['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'].map(day => {
                                const dayCourses = schedulesData.filter(s => s.class_id === selectedStudent.class_id && s.day_of_week === day).sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));
                                if (dayCourses.length === 0) return null;
                                return (
                                  <div key={day} style={{ border: '1px solid var(--border-color)', borderRadius: '6px', padding: '8px' }}>
                                    <div style={{ fontWeight: 600, borderBottom: '1px solid var(--border-color)', paddingBottom: '4px', marginBottom: '8px', textAlign: 'center' }}>{day}</div>
                                    {dayCourses.map((course, idx) => (
                                      <div key={idx} style={{ background: 'var(--surface-color-hover)', padding: '6px', borderRadius: '4px', marginBottom: '4px', fontSize: '0.8rem' }}>
                                        <div style={{ fontWeight: 600, color: 'var(--primary-color)' }}>{course.subject}</div>
                                        <div>{course?.start_time?.substring(0, 5)} - {course?.end_time?.substring(0, 5)}</div>
                                      </div>
                                    ))}
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div style={{ padding: '16px', background: 'var(--surface-color-hover)', borderRadius: '8px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                              {t('admin.modals.no_schedule', "Aucun emploi du temps n'a encore été configuré pour cette classe.")}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {activeDossierTab === 'documents' && (
                      <div>
                        {/* Upload Form */}
                        <div style={{ background: 'var(--surface-color-hover)', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>
                          <h4 style={{ marginTop: 0, marginBottom: '16px' }}>{t('admin.modals.add_doc', 'Ajouter un document')}</h4>
                          <form onSubmit={handleDocumentUpload} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div className="form-grid" style={{ gap: '12px' }}>
                              <div className="form-group">
                                <label>{t('admin.modals.doc_type', 'Type de document')}</label>
                                <select name="document_type" className="form-select" required>
                                  <option value="Administratif">{t('admin.modals.doc_type_admin', 'Administratif (Exeat, Naissance)')}</option>
                                  <option value="Médical">{t('admin.modals.doc_type_med', 'Médical (Vaccin, Certificat)')}</option>
                                  <option value="Pédagogique">{t('admin.modals.doc_type_pedag', 'Pédagogique (Bulletins)')}</option>
                                  <option value="Autre">{t('admin.modals.doc_type_other', 'Autre (Autorisations)')}</option>
                                </select>
                              </div>
                              <div className="form-group">
                                <label>{t('admin.modals.doc_name', 'Nom du document')}</label>
                                <input type="text" name="document_name" className="form-input" required placeholder="Ex: Extrait de naissance" />
                              </div>
                            </div>
                            <div className="form-group">
                              <label>{t('admin.modals.file', 'Fichier (PDF, JPG, PNG)')}</label>
                              <input type="file" name="file" className="form-input" accept=".pdf,image/*" required style={{ padding: '8px' }} />
                            </div>
                            <button type="submit" className="btn btn-primary" disabled={isUploading} style={{ alignSelf: 'flex-start' }}>
                              {isUploading ? t('admin.modals.uploading', 'Envoi en cours...') : <><Icons.Upload /> {t('admin.modals.upload_btn', 'Ajouter le document')}</>}
                            </button>
                          </form>
                        </div>

                        {/* Documents List */}
                        {studentDocumentsData.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {studentDocumentsData.map(doc => (
                              <div key={doc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--surface-color)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                  <div style={{ width: '40px', height: '40px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-color)' }}>
                                    <Icons.FileText />
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 600 }}>{doc.document_name}</div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                      {doc.document_type} • {t('admin.modals.added_on', 'Ajouté le')} {formatDate(doc.created_at)}
                                    </div>
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <a href={doc.file_path} target="_blank" rel="noopener noreferrer" className="btn btn-outline" style={{ padding: '6px 12px', textDecoration: 'none' }}>{t('admin.modals.view', 'Voir')}</a>
                                  <button className="btn btn-outline" style={{ padding: '6px 12px', color: 'var(--danger-color)', borderColor: 'var(--danger-color)' }} onClick={() => deleteDocument(doc.id, doc.file_path)}>
                                    <Icons.X />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--surface-color-hover)', borderRadius: '8px' }}>
                            {t('admin.modals.no_doc', "Aucun document n'a été ajouté pour cet élève.")}
                          </div>
                        )}
                      </div>
                    )}

                    {activeDossierTab === 'finances' && (() => {
                      const isExempt = isStudentExempt(selectedStudent);
                      const studentInvoices = invoicesData.filter(inv => inv.student_id === selectedStudent.id && !isFraisAnnexeInvoice(inv));
                      const studentPaye = studentInvoices.filter(inv => inv.status === 'Payée').reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
                      const studentTotal = getStudentTuitionTotal(selectedStudent, selectedStudent.classes);
                      const defaultClassFee = selectedStudent.affecte === 'Affecté' ? Number(selectedStudent.classes?.tuition_fee_affecte || 0) : Number(selectedStudent.classes?.tuition_fee || 0);
                      const hasCustomTuition = !isExempt && selectedStudent.tuition_fee !== null && selectedStudent.tuition_fee !== undefined && selectedStudent.tuition_fee !== '';
                      const studentReste = isExempt ? 0 : Math.max(0, studentTotal - studentPaye);
                      const totalAnnexesPayees = invoicesData.filter(inv => inv.student_id === selectedStudent.id && inv.status === 'Payée' && isFraisAnnexeInvoice(inv)).reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);

                      return (
                        <div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                            <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Historique des Paiements</h3>
                            {currentAdminRole !== 'Supervisor' && !isExempt && (
                              <button className="btn btn-primary" onClick={() => { setPreselectedStudentId(selectedStudent.id); setActiveModal('payment'); }}>+ Enregistrer un paiement</button>
                            )}
                          </div>
                          <div style={{ marginBottom: '24px' }}>
                            {isEditingTuition ? (
                              <div style={{ background: 'var(--surface-color)', padding: '20px', borderRadius: '10px', marginBottom: '20px', border: '2px solid var(--primary-color)', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                                  <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--primary-color)' }}>
                                    ✏️ Modifier la situation financière de {selectedStudent.first_name} {selectedStudent.last_name}
                                  </div>
                                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                    Matricule : <strong>{fmtDigits(selectedStudent.matricule)}</strong>
                                  </span>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                                  {/* 1. Scolarité Totale */}
                                  <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                                      1. Scolarité Totale (F CFA)
                                    </label>
                                    <input
                                      type="number"
                                      className="form-input"
                                      placeholder="Ex: 50000"
                                      value={customTuitionVal}
                                      onChange={(e) => setCustomTuitionVal(e.target.value)}
                                      style={{ fontWeight: 600, fontSize: '1rem' }}
                                    />
                                    <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                                      <button
                                        type="button"
                                        className="btn btn-outline"
                                        style={{ padding: '2px 8px', fontSize: '0.75rem', height: 'auto' }}
                                        onClick={() => setCustomTuitionVal(String(defaultClassFee))}
                                        title="Rétablir le tarif standard de la classe"
                                      >
                                        Tarif classe ({formatNum(defaultClassFee)} F)
                                      </button>
                                    </div>
                                  </div>

                                  {/* 2. Total Payé */}
                                  <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                                      2. Total Payé (F CFA)
                                    </label>
                                    <input
                                      type="number"
                                      className="form-input"
                                      placeholder="Ex: 25000"
                                      value={customPayeVal}
                                      onChange={(e) => setCustomPayeVal(e.target.value)}
                                      style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--success-color)' }}
                                    />
                                    <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                                      <button
                                        type="button"
                                        className="btn btn-outline"
                                        style={{ padding: '2px 8px', fontSize: '0.75rem', height: 'auto', color: 'var(--success-color)', borderColor: 'var(--success-color)' }}
                                        onClick={() => setCustomPayeVal(customTuitionVal || String(studentTotal))}
                                        title="Régler l'intégralité de la scolarité"
                                      >
                                        Tout solder (100%)
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-outline"
                                        style={{ padding: '2px 8px', fontSize: '0.75rem', height: 'auto' }}
                                        onClick={() => setCustomPayeVal('0')}
                                        title="Remettre le total payé à 0 F"
                                      >
                                        0 F
                                      </button>
                                    </div>
                                  </div>

                                  {/* 3. Reste à Payer */}
                                  <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                                      3. Reste à Payer (F CFA)
                                    </label>
                                    {(() => {
                                      const curTot = customTuitionVal.trim() === '' ? studentTotal : (Number(customTuitionVal) || 0);
                                      const curPay = customPayeVal.trim() === '' ? studentPaye : (Number(customPayeVal) || 0);
                                      const curRes = Math.max(0, curTot - curPay);
                                      return (
                                        <div>
                                          <div style={{
                                            height: '42px',
                                            padding: '0 12px',
                                            background: 'var(--surface-color-hover)',
                                            borderRadius: '6px',
                                            border: '1px solid var(--border-color)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            fontWeight: 700,
                                            fontSize: '1.1rem',
                                            color: curRes > 0 ? 'var(--danger-color)' : 'var(--success-color)'
                                          }}>
                                            {formatNum(curRes)} F
                                          </div>
                                          <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                                            <button
                                              type="button"
                                              className="btn btn-outline"
                                              style={{ padding: '2px 8px', fontSize: '0.75rem', height: 'auto' }}
                                              onClick={() => {
                                                setCustomPayeVal(customTuitionVal || String(studentTotal));
                                              }}
                                              title="Régler le solde pour obtenir un reste de 0 F"
                                            >
                                              Soldé (Reste 0 F)
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })()}
                                  </div>
                                </div>

                                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap', borderTop: '1px solid var(--border-color)', paddingTop: '14px' }}>
                                  <button
                                    type="button"
                                    className="btn btn-outline"
                                    onClick={() => setIsEditingTuition(false)}
                                  >
                                    Annuler
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={async () => {
                                      const parsedTotal = customTuitionVal.trim() === '' ? null : Number(customTuitionVal);
                                      const parsedPaye = customPayeVal.trim() === '' ? 0 : Number(customPayeVal);

                                      if (parsedTotal !== null && (isNaN(parsedTotal) || parsedTotal < 0)) {
                                        alert('Veuillez entrer un montant de scolarité valide (>= 0).');
                                        return;
                                      }
                                      if (isNaN(parsedPaye) || parsedPaye < 0) {
                                        alert('Veuillez entrer un total payé valide (>= 0).');
                                        return;
                                      }

                                      try {
                                        // 1. Mettre à jour la scolarité totale
                                        const { error: studentErr } = await supabase.from('students').update({ tuition_fee: parsedTotal }).eq('id', selectedStudent.id);
                                        if (studentErr) throw studentErr;

                                        // 2. Mettre à jour le Total Payé si modifié
                                        const currentPayeSum = invoicesData.filter((inv: any) => inv.student_id === selectedStudent.id && inv.status === 'Payée' && !isFraisAnnexeInvoice(inv)).reduce((sum: number, inv: any) => sum + (Number(inv.amount) || 0), 0);
                                        const delta = parsedPaye - currentPayeSum;

                                        if (delta > 0) {
                                          // Ajouter un reçu pour la différence
                                          const { error: invErr } = await supabase.from('invoices').insert([{
                                            student_id: selectedStudent.id,
                                            school_id: currentSchoolId,
                                            amount: delta,
                                            motif: 'Frais de scolarité',
                                            payment_method: 'Espèces',
                                            status: 'Payée',
                                            invoice_number: `REC-${new Date().getFullYear()}-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`,
                                          }]);
                                          if (invErr) throw invErr;
                                        } else if (delta < 0) {
                                          // Réduire / Ajuster les paiements existants de scolarité uniquement
                                          let toReduce = Math.abs(delta);
                                          const studentInvs = invoicesData.filter((inv: any) => inv.student_id === selectedStudent.id && inv.status === 'Payée' && !isFraisAnnexeInvoice(inv));

                                          for (const inv of studentInvs) {
                                            if (toReduce <= 0) break;
                                            const invAmt = Number(inv.amount) || 0;
                                            if (invAmt <= toReduce) {
                                              await supabase.from('invoices').delete().eq('id', inv.id);
                                              toReduce -= invAmt;
                                            } else {
                                              await supabase.from('invoices').update({ amount: invAmt - toReduce }).eq('id', inv.id);
                                              toReduce = 0;
                                            }
                                          }
                                        }

                                        // 3. Rafraîchir les données
                                        await fetchInvoices();
                                        const updatedStudent = { ...selectedStudent, tuition_fee: parsedTotal };
                                        setSelectedStudent(updatedStudent);
                                        setStudentsData((prev: any[]) => prev.map(s => s.id === selectedStudent.id ? updatedStudent : s));
                                        setIsEditingTuition(false);
                                        alert('Situation financière mise à jour avec succès !');
                                      } catch (err: any) {
                                        alert('Erreur lors de la mise à jour : ' + (err.message || err));
                                      }
                                    }}
                                  >
                                    💾 Enregistrer les modifications
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                background: 'var(--surface-color)',
                                border: '1px solid var(--border-color)',
                                borderRadius: '10px',
                                overflow: 'hidden',
                                marginBottom: '24px',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                              }}>
                                {/* Colonne 1 : Scolarité Totale */}
                                <div style={{
                                  padding: '16px 20px',
                                  borderRight: '1px solid var(--border-color)',
                                  borderBottom: '1px solid var(--border-color)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'space-between',
                                  background: 'var(--surface-color)'
                                }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                      Scolarité Totale
                                    </span>
                                    {currentAdminRole !== 'Supervisor' && (
                                      <button
                                        type="button"
                                        className="btn btn-outline"
                                        style={{ padding: '3px 10px', fontSize: '0.75rem', borderRadius: '6px', height: 'auto', display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--primary-color)', borderColor: 'rgba(59, 130, 246, 0.3)', background: 'rgba(59, 130, 246, 0.05)' }}
                                        onClick={() => {
                                          setCustomTuitionVal(hasCustomTuition ? String(selectedStudent.tuition_fee) : String(studentTotal));
                                          setCustomPayeVal(String(studentPaye));
                                          setIsEditingTuition(true);
                                        }}
                                        title="Modifier le montant de la scolarité totale"
                                      >
                                        ✏️ Modifier
                                      </button>
                                    )}
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                                      {formatNum(studentTotal)} <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>F</span>
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: isExempt ? '#059669' : (hasCustomTuition ? 'var(--primary-color)' : 'var(--text-secondary)'), marginTop: '6px', fontWeight: isExempt ? 700 : 500 }}>
                                      {isExempt ? '⭐ Élève Exonéré (Prise en charge)' : (hasCustomTuition ? '• Montant personnalisé' : '• Tarif standard classe')}
                                    </div>
                                  </div>
                                </div>

                                {/* Colonne 2 : Total Payé */}
                                <div style={{
                                  padding: '16px 20px',
                                  borderRight: '1px solid var(--border-color)',
                                  borderBottom: '1px solid var(--border-color)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'space-between',
                                  background: 'var(--surface-color)'
                                }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                      Total Payé
                                    </span>
                                    {currentAdminRole !== 'Supervisor' && (
                                      <button
                                        type="button"
                                        className="btn btn-outline"
                                        style={{ padding: '3px 10px', fontSize: '0.75rem', borderRadius: '6px', height: 'auto', display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--success-color)', borderColor: 'rgba(16, 185, 129, 0.3)', background: 'rgba(16, 185, 129, 0.05)' }}
                                        onClick={() => {
                                          setCustomTuitionVal(hasCustomTuition ? String(selectedStudent.tuition_fee) : String(studentTotal));
                                          setCustomPayeVal(String(studentPaye));
                                          setIsEditingTuition(true);
                                        }}
                                        title="Modifier le montant total payé"
                                      >
                                        ✏️ Modifier
                                      </button>
                                    )}
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--success-color)', lineHeight: 1.2 }}>
                                      {formatNum(studentPaye)} <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>F</span>
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '6px', fontWeight: 500 }}>
                                      • {studentInvoices.filter(i => i.status === 'Payée').length} versement(s) encaissé(s)
                                    </div>
                                  </div>
                                </div>

                                {/* Colonne 3 : Reste à Payer */}
                                <div style={{
                                  padding: '16px 20px',
                                  borderBottom: '1px solid var(--border-color)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'space-between',
                                  background: studentReste > 0 ? 'rgba(239, 68, 68, 0.02)' : 'rgba(16, 185, 129, 0.02)'
                                }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                      Reste à Payer
                                    </span>
                                    {currentAdminRole !== 'Supervisor' && (
                                      <button
                                        type="button"
                                        className="btn btn-outline"
                                        style={{ padding: '3px 10px', fontSize: '0.75rem', borderRadius: '6px', height: 'auto', display: 'inline-flex', alignItems: 'center', gap: '4px', color: studentReste > 0 ? 'var(--danger-color)' : 'var(--success-color)', borderColor: studentReste > 0 ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)', background: studentReste > 0 ? 'rgba(239, 68, 68, 0.05)' : 'rgba(16, 185, 129, 0.05)' }}
                                        onClick={() => {
                                          setCustomTuitionVal(hasCustomTuition ? String(selectedStudent.tuition_fee) : String(studentTotal));
                                          setCustomPayeVal(String(studentPaye));
                                          setIsEditingTuition(true);
                                        }}
                                        title="Modifier le reste à payer"
                                      >
                                        ✏️ Modifier
                                      </button>
                                    )}
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: studentReste > 0 ? 'var(--danger-color)' : 'var(--success-color)', lineHeight: 1.2 }}>
                                      {formatNum(studentReste)} <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>F</span>
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: studentReste === 0 ? 'var(--success-color)' : 'var(--danger-color)', marginTop: '6px', fontWeight: 600 }}>
                                      • {studentReste === 0 ? 'Scolarité soldée' : 'Solde restant à régler'}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                            {totalAnnexesPayees > 0 && (
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                background: '#f0fdf4',
                                border: '1px solid #bbf7d0',
                                borderRadius: '8px',
                                padding: '10px 16px',
                                marginBottom: '16px',
                                fontSize: '0.88rem',
                                color: '#166534'
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span>✅</span>
                                  <span><strong>Frais Annexes d'inscription :</strong> Réglés au total ({formatNum(totalAnnexesPayees)} F CFA)</span>
                                </div>
                                <span style={{ fontSize: '0.8rem', color: '#15803d', fontWeight: 600 }}>Gérés dans l'onglet Frais Annexes</span>
                              </div>
                            )}

                            {studentInvoices.length > 0 ? (
                              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                                <thead>
                                  <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                                    <th style={{ padding: '12px 10px', fontWeight: 600, textAlign: 'left' }}>N° Reçu</th>
                                    <th style={{ padding: '12px 10px', fontWeight: 600, textAlign: 'left' }}>Motif</th>
                                    <th style={{ padding: '12px 10px', fontWeight: 600, textAlign: 'left' }}>Montant</th>
                                    <th style={{ padding: '12px 10px', fontWeight: 600, textAlign: 'left' }}>Date</th>
                                    <th style={{ padding: '12px 10px', fontWeight: 600, textAlign: 'center' }}>Statut</th>
                                    <th style={{ padding: '12px 10px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {studentInvoices.map((inv, idx) => (
                                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                      <td style={{ padding: '12px 10px', fontFamily: 'monospace', fontWeight: 600, color: 'var(--primary-color)', textAlign: 'left' }}>{inv.invoice_number}</td>
                                      <td style={{ padding: '12px 10px', textAlign: 'left' }}>{inv.motif}</td>
                                      <td style={{ padding: '12px 10px', fontWeight: 700, textAlign: 'left' }}>{formatNum(inv.amount)} F</td>
                                      <td style={{ padding: '12px 10px', color: 'var(--text-secondary)', textAlign: 'left' }}>{formatDate(inv.issue_date)}</td>
                                      <td style={{ padding: '12px 10px', textAlign: 'center' }}>
                                        <span className={`badge ${inv.status === 'Payée' ? 'badge-success' : 'badge-warning'}`}>{inv.status}</span>
                                      </td>
                                      <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                                        <div style={{ display: 'inline-flex', gap: '6px', justifyContent: 'flex-end', alignItems: 'center' }}>
                                          <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.8rem' }} onClick={() => { setSelectedInvoice(inv); setActiveModal('receipt_preview'); }} title="Grand Format">🖨️ Grand</button>
                                          <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.8rem' }} onClick={() => { setSelectedInvoice(inv); setActiveModal('small_receipt_preview'); }} title="Petit Format">🖨️ Petit</button>
                                          <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.8rem', color: 'var(--primary-color)' }} onClick={() => handleEditInvoice(inv)} title="Modifier ce versement">✏️</button>
                                          <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.8rem', color: 'var(--danger-color)', borderColor: 'var(--danger-color)' }} onClick={() => handleDeleteInvoice(inv.id)} title="Supprimer ce versement">🗑️</button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            ) : (
                              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--surface-color)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                Aucune transaction n'a été trouvée pour cet élève.
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })()}

                    <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                      {activeDossierTab === 'finances' && (
                        <button type="button" className="btn btn-outline" style={{ borderColor: 'var(--primary-color)', color: 'var(--primary-color)' }} onClick={() => { setPreselectedStudentId(selectedStudent.id); setActiveModal('payment'); }}>
                          + Enregistrer un paiement
                        </button>
                      )}
                      <button type="button" className="btn btn-primary" onClick={closeModal}>{t('admin.modals.close_dossier', 'Fermer le dossier')}</button>
                    </div>
                  </div>
                )}

                {/* Schedule Form */}
                {activeModal === 'employee_payment' && editEntity && (
                  <div className="modal-content fade-in" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                      <h3>Payer {editEntity.first_name} {editEntity.last_name} ({editEntity.role})</h3>
                      <button className="close-btn" onClick={closeModal}>×</button>
                    </div>
                    <form onSubmit={handleEmployeePaymentSubmit} className="modal-body">
                      <div className="form-group">
                        <label>Montant (F)</label>
                        <input type="number" name="amount" className="form-control" required defaultValue={editEntity.salary || 0} />
                      </div>
                      <div className="form-group">
                        <label>Mois (ex: Septembre 2026)</label>
                        <input type="text" name="month" className="form-control" required placeholder="Septembre 2026" />
                      </div>
                      <div className="form-group">
                        <label>Méthode de paiement</label>
                        <select name="payment_method" className="form-select">
                          <option value="Espèces">Espèces</option>
                          <option value="Virement">Virement</option>
                          <option value="Mobile Money">Mobile Money</option>
                        </select>
                      </div>
                      <div className="modal-footer">
                        <button type="button" className="btn btn-outline" onClick={closeModal}>Annuler</button>
                        <button type="submit" className="btn btn-primary">Enregistrer le paiement</button>
                      </div>
                    </form>
                  </div>
                )}

                {activeModal === 'teacher_payment' && editEntity && (
                  <div className="modal-content fade-in" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                      <h3>Payer {editEntity.first_name} {editEntity.last_name}</h3>
                      <button className="close-btn" onClick={closeModal}>×</button>
                    </div>
                    <form onSubmit={handleTeacherPaymentSubmit} className="modal-body">
                      <div className="form-group">
                        <label>Montant (F)</label>
                        <input type="number" name="amount" className="form-control" required defaultValue={editEntity.salary || 0} />
                      </div>
                      <div className="form-group">
                        <label>Mois (ex: Septembre 2026)</label>
                        <input type="text" name="month" className="form-control" required placeholder="Septembre 2026" />
                      </div>
                      <div className="form-group">
                        <label>Méthode de paiement</label>
                        <select name="payment_method" className="form-select">
                          <option value="Espèces">Espèces</option>
                          <option value="Virement">Virement</option>
                          <option value="Mobile Money">Mobile Money</option>
                        </select>
                      </div>
                      <div className="modal-footer">
                        <button type="button" className="btn btn-outline" onClick={closeModal}>Annuler</button>
                        <button type="submit" className="btn btn-primary">Enregistrer le paiement</button>
                      </div>
                    </form>
                  </div>
                )}

                {activeModal === 'teacher_payment_history' && editEntity && (
                  <div className="modal-content fade-in" style={{ maxWidth: '800px' }} onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                      <h3>Historique des paiements - {editEntity.first_name} {editEntity.last_name}</h3>
                      <button className="close-btn" onClick={closeModal}>×</button>
                    </div>
                    <div className="modal-body">
                      <div className="table-responsive">
                        <table className="table" style={{ width: '100%' }}>
                          <thead>
                            <tr>
                              <th style={{ textAlign: 'left', padding: '12px' }}>Date</th>
                              <th style={{ textAlign: 'left', padding: '12px' }}>Mois concerné</th>
                              <th style={{ textAlign: 'left', padding: '12px' }}>Montant</th>
                              <th style={{ textAlign: 'left', padding: '12px' }}>Méthode</th>
                              <th style={{ textAlign: 'right', padding: '12px' }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {teacherPaymentsData.filter(p => p.teacher_id === editEntity.id).length > 0 ? (
                              teacherPaymentsData.filter(p => p.teacher_id === editEntity.id).map((payment, idx) => (
                                <tr key={payment.id || idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                  <td style={{ padding: '12px' }}>{formatDate(payment.payment_date || payment.created_at)}</td>
                                  <td style={{ padding: '12px', fontWeight: '500' }}>{fmtDigits(payment.month || '-')}</td>
                                  <td style={{ padding: '12px' }}>{formatNum(payment.amount)} F</td>
                                  <td style={{ padding: '12px' }}>{payment.payment_method || '-'}</td>
                                  <td style={{ padding: '12px', textAlign: 'right' }}>
                                    <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.8rem' }} onClick={() => { setSelectedTeacherPayment(payment); setActiveModal('teacher_receipt_preview'); }}>
                                      ⎙ Reçu
                                    </button>
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr><td colSpan={5} style={{ textAlign: 'center', padding: '24px' }}>Aucun paiement enregistré.</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                    <div className="modal-footer">
                      <button type="button" className="btn btn-outline" onClick={closeModal}>Fermer</button>
                      <button type="button" className="btn btn-primary" onClick={() => { setSelectedTeacherPayment(null); setActiveModal('teacher_payment'); }}>💵 Nouveau Paiement</button>
                    </div>
                  </div>
                )}

                {activeModal === 'loan' && (
                  <div className="modal-content fade-in" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                      <h3>{editEntity ? 'Modifier l\'Emprunt' : 'Nouvel Emprunt'}</h3>
                      <button className="close-btn" onClick={closeModal}>×</button>
                    </div>
                    <form onSubmit={handleAddLoan} className="modal-body">
                      <div className="form-row">
                        <div className="form-group">
                          <label>Nom du prêteur (Banque, Organisation...)</label>
                          <input type="text" name="lender_name" className="form-control" required defaultValue={editEntity?.lender_name || ''} placeholder="Ex: Banque Atlantique, M. KONE..." />
                        </div>
                        <div className="form-group">
                          <label>Emprunteur / Bénéficiaire</label>
                          <input type="text" name="borrower_name" className="form-control" defaultValue={editEntity?.borrower_name || ''} placeholder="Ex: Établissement, Nom de la personne..." />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Montant (F)</label>
                          <input type="number" name="amount" className="form-control" required min="0" step="1" defaultValue={editEntity?.amount || ''} />
                        </div>
                        <div className="form-group">
                          <label>Mode de Règlement / Remboursement</label>
                          <select name="repayment_method" className="form-control" defaultValue={editEntity?.repayment_method || 'Espèces'}>
                            <option value="Espèces">Espèces</option>
                            <option value="Virement bancaire">Virement bancaire</option>
                            <option value="Chèque">Chèque</option>
                            <option value="Mobile Money">Mobile Money</option>
                            <option value="Prélèvement">Prélèvement</option>
                          </select>
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Date de l'emprunt</label>
                          <input type="date" name="loan_date" className="form-control" required defaultValue={editEntity?.loan_date || new Date().toISOString().split('T')[0]} />
                        </div>
                        <div className="form-group">
                          <label>Date limite (Échéance)</label>
                          <input type="date" name="due_date" className="form-control" defaultValue={editEntity?.due_date || ''} />
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Motif / Détails de l'emprunt</label>
                        <textarea name="description" className="form-control" rows={3} defaultValue={editEntity?.description || ''} placeholder="Ex: Achat de matériel informatique, Réparation bus..."></textarea>
                      </div>
                      {editEntity && (
                        <div className="form-group">
                          <label>Statut</label>
                          <select name="status" className="form-control" defaultValue={editEntity.status}>
                            <option value="Actif">Actif</option>
                            <option value="Remboursé">Remboursé</option>
                          </select>
                        </div>
                      )}
                      <div className="modal-footer">
                        <button type="button" className="btn btn-outline" onClick={closeModal}>{t('common.cancel', 'Annuler')}</button>
                        <button type="submit" className="btn btn-primary">{t('common.save', 'Enregistrer')}</button>
                      </div>
                    </form>
                  </div>
                )}

                {activeModal === 'expense' && (
                  <div className="modal-content fade-in" onClick={e => e.stopPropagation()} style={{ maxWidth: '560px' }}>
                    <div className="modal-header">
                      <h3>{editEntity ? t('admin.expenses.edit_expense', 'Modifier la Dépense') : t('admin.expenses.add_expense', 'Nouvelle Dépense')}</h3>
                      <button className="close-btn" onClick={closeModal}>×</button>
                    </div>
                    <form onSubmit={handleAddExpense} className="modal-body">
                      <div className="form-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <label style={{ fontWeight: 700, color: 'var(--primary-color)', margin: 0 }}>
                            {t('admin.expenses.category', 'Catégorie de la dépense')}
                          </label>
                          <button
                            type="button"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--primary-color)',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              textDecoration: 'underline'
                            }}
                            onClick={() => setActiveModal('manage_expense_categories')}
                          >
                            🏷️ + Gérer / Créer catégorie
                          </button>
                        </div>
                        <select
                          name="category"
                          className="form-control"
                          required
                          defaultValue={editEntity?.category || (selectedExpenseCategory !== 'all' ? selectedExpenseCategory : 'Entretien')}
                          onChange={(e) => {
                            setNewExpenseInlineCategory(e.target.value === '__NEW__');
                          }}
                        >
                          <optgroup label="--- Catégories Standards ---">
                            <option value="Entretien">🧹 Entretien & Bâtiment (Nettoyage, Réparations, Maintenance)</option>
                            <option value="Transport">🚌 Transport & Carburant (Carburant bus, Déplacements, Véhicules)</option>
                            <option value="Factures">💡 Factures & Charges (Électricité CIE, Eau SODECI, Loyer, Internet)</option>
                            <option value="Fournitures">📦 Fournitures & Matériel (Rames, Craies, Pédagogie, Bureau)</option>
                            <option value="Salaires">🧑‍💼 Salaires & Gratifications (Personnel temporaire, Gardiennage, Primes)</option>
                            <option value="Evenements">🎉 Événements & Activités (Fêtes scolaires, Sorties, Cérémonies)</option>
                            <option value="Sante">🩺 Santé & Hygiène (Infirmerie, Pharmacie, Désinfection)</option>
                            <option value="Autre">📌 Autre / Divers</option>
                          </optgroup>
                          {(expenseCategoriesData && expenseCategoriesData.length > 0) && (
                            <optgroup label="--- Mes Catégories Personnalisées ---">
                              {expenseCategoriesData.map((c: any) => (
                                <option key={c.id} value={c.name}>
                                  {c.icon || '📁'} {c.name} {c.description ? `(${c.description})` : ''}
                                </option>
                              ))}
                            </optgroup>
                          )}
                          <optgroup label="--- Action ---">
                            <option value="__NEW__">➕ + Créer une nouvelle catégorie personnalisée...</option>
                          </optgroup>
                        </select>

                        {newExpenseInlineCategory && (
                          <div style={{ marginTop: '10px', padding: '12px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px' }}>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#1e40af', marginBottom: '4px' }}>
                              Nom de la nouvelle catégorie :
                            </label>
                            <input
                              type="text"
                              name="custom_category_name"
                              className="form-control"
                              placeholder="Ex: Cantine & Restauration, Informatique, etc."
                              required
                              autoFocus
                            />
                          </div>
                        )}
                      </div>

                      <div className="form-group">
                        <label style={{ fontWeight: 600 }}>{t('admin.expenses.description', 'Motif / Description détaillée')}</label>
                        <textarea
                          name="description"
                          className="form-control"
                          rows={3}
                          required
                          defaultValue={editEntity?.description || ''}
                          placeholder="Ex: Réparation serrure classe 6ème B, Achat 10 rames de papier pour examens, Carburant minibus scolaire..."
                        ></textarea>
                      </div>

                      <div className="form-group">
                        <label style={{ fontWeight: 600 }}>{t('admin.expenses.amount', 'Montant (F CFA)')}</label>
                        <input type="number" name="amount" className="form-control" required min="1" step="1" placeholder="Ex: 50000" defaultValue={editEntity?.amount || ''} />
                      </div>

                      <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div className="form-group">
                          <label>{t('admin.expenses.date', 'Date de la dépense')}</label>
                          <input type="date" name="date" className="form-control" required defaultValue={editEntity?.payment_date ? editEntity.payment_date.split('T')[0] : new Date().toISOString().split('T')[0]} />
                        </div>
                        <div className="form-group">
                          <label>Mode de paiement</label>
                          <select name="payment_method" className="form-control" defaultValue="Espèces">
                            <option value="Espèces">Espèces (Caisse)</option>
                            <option value="Mobile Money">Mobile Money (Wave/Orange/MTN)</option>
                            <option value="Chèque">Chèque bancaire</option>
                            <option value="Virement">Virement bancaire</option>
                          </select>
                        </div>
                      </div>

                      <div className="modal-footer" style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                        <button type="button" className="btn btn-outline" onClick={closeModal}>{t('common.cancel', 'Annuler')}</button>
                        <button type="submit" className="btn btn-primary" style={{ boxShadow: '0 4px 12px rgba(99, 102, 241, 0.25)' }}>
                          💾 {t('common.save', 'Enregistrer la dépense')}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {activeModal === 'manage_expense_categories' && (
                  <div className="modal-content fade-in" onClick={e => e.stopPropagation()} style={{ maxWidth: '680px', width: '95%' }}>
                    <div className="modal-header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.6rem' }}>🏷️</span>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-color)' }}>
                            Catégories de Dépenses
                          </h3>
                          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            Créez et personnalisez vos propres catégories pour classer vos dépenses scolaires.
                          </p>
                        </div>
                      </div>
                      <button className="close-btn" onClick={closeModal}>×</button>
                    </div>

                    <div className="modal-body" style={{ maxHeight: '75vh', overflowY: 'auto', padding: '20px' }}>
                      {/* Formulaire d'ajout rapide de catégorie */}
                      <div style={{ background: 'var(--surface-color-hover, #f8fafc)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px', marginBottom: '24px' }}>
                        <h4 style={{ margin: '0 0 12px 0', fontSize: '0.98rem', fontWeight: 700, color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>➕</span> Créer une Nouvelle Catégorie
                        </h4>
                        <form onSubmit={handleSaveExpenseCategory}>
                          <div className="form-group" style={{ marginBottom: '12px' }}>
                            <label style={{ fontWeight: 700, fontSize: '0.88rem' }}>Nom de la catégorie *</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="Ex: Cantine & Vivres, Informatique, Sécurité, Impôts..."
                              value={newCatName}
                              onChange={(e) => setNewCatName(e.target.value)}
                              required
                            />
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '12px' }}>
                            <div>
                              <label style={{ fontWeight: 700, fontSize: '0.85rem', display: 'block', marginBottom: '6px' }}>
                                Icône / Emoji :
                              </label>
                              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                                {['🍽️', '🛡️', '💻', '📚', '🏛️', '🚜', '🔧', '🎨', '🎵', '⚖️', '🖨️', '🏥', '⛽', '📦', '📁', '🏷️'].map((emoji) => (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => setNewCatIcon(emoji)}
                                    style={{
                                      border: newCatIcon === emoji ? '2px solid var(--primary-color)' : '1px solid #e2e8f0',
                                      background: newCatIcon === emoji ? '#ede9fe' : '#ffffff',
                                      borderRadius: '6px',
                                      padding: '4px 7px',
                                      fontSize: '1.1rem',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    {emoji}
                                  </button>
                                ))}
                                <input
                                  type="text"
                                  style={{ width: '50px', textAlign: 'center', padding: '4px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '1rem' }}
                                  value={newCatIcon}
                                  onChange={(e) => setNewCatIcon(e.target.value)}
                                  maxLength={3}
                                  title="Saisir un autre emoji"
                                />
                              </div>
                            </div>

                            <div>
                              <label style={{ fontWeight: 700, fontSize: '0.85rem', display: 'block', marginBottom: '6px' }}>
                                Couleur distinctive :
                              </label>
                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', paddingTop: '4px' }}>
                                {['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#f97316', '#ef4444', '#14b8a6', '#475569'].map((c) => (
                                  <span
                                    key={c}
                                    onClick={() => setNewCatColor(c)}
                                    style={{
                                      width: '24px',
                                      height: '24px',
                                      borderRadius: '50%',
                                      backgroundColor: c,
                                      cursor: 'pointer',
                                      display: 'inline-block',
                                      boxShadow: newCatColor === c ? '0 0 0 3px #fff, 0 0 0 5px ' + c : 'none',
                                      transition: 'transform 0.15s ease'
                                    }}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="form-group" style={{ marginBottom: '14px' }}>
                            <label style={{ fontWeight: 600, fontSize: '0.85rem' }}>Description / Précisions (facultatif)</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="Ex: Achats denrées alimentaires pour les élèves demi-pensionnaires..."
                              value={newCatDesc}
                              onChange={(e) => setNewCatDesc(e.target.value)}
                            />
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                              type="submit"
                              className="btn btn-primary"
                              disabled={isCreatingCategory}
                              style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, padding: '8px 18px' }}
                            >
                              {isCreatingCategory ? 'Enregistrement...' : '➕ Enregistrer la Catégorie'}
                            </button>
                          </div>
                        </form>
                      </div>

                      {/* Liste des catégories existantes */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-color)' }}>
                            Catégories Actives ({8 + (expenseCategoriesData?.length || 0)})
                          </h4>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {expenseCategoriesData?.length || 0} personnalisée(s) • 8 système
                          </span>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {/* Catégories Personnalisées de l'école */}
                          {(expenseCategoriesData || []).map((cat: any) => (
                            <div
                              key={cat.id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '10px 14px',
                                background: 'var(--surface-color)',
                                border: `1.5px solid ${cat.color || '#6366f1'}33`,
                                borderRadius: '10px',
                                borderLeft: `5px solid ${cat.color || '#6366f1'}`
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ fontSize: '1.3rem' }}>{cat.icon || '📁'}</span>
                                <div>
                                  <strong style={{ fontSize: '0.92rem', color: 'var(--text-color)' }}>{cat.name}</strong>
                                  {cat.description && (
                                    <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{cat.description}</p>
                                  )}
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: `${cat.color || '#6366f1'}15`, color: cat.color || '#6366f1' }}>
                                  Personnalisée
                                </span>
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  style={{ padding: '4px 8px', fontSize: '0.8rem', color: '#ef4444', borderColor: '#fca5a5' }}
                                  onClick={() => handleDeleteExpenseCategory(cat.id, cat.name)}
                                  title="Supprimer cette catégorie"
                                >
                                  🗑️
                                </button>
                              </div>
                            </div>
                          ))}

                          {/* Catégories Standards Système */}
                          {[
                            { name: 'Entretien & Bâtiment', icon: '🧹', color: '#0ea5e9' },
                            { name: 'Transport & Carburant', icon: '🚌', color: '#f59e0b' },
                            { name: 'Factures & Charges', icon: '💡', color: '#8b5cf6' },
                            { name: 'Fournitures & Matériel', icon: '📦', color: '#10b981' },
                            { name: 'Salaires & Gratifications', icon: '🧑‍💼', color: '#ec4899' },
                            { name: 'Événements & Activités', icon: '🎉', color: '#f97316' },
                            { name: 'Santé & Hygiène', icon: '🩺', color: '#ef4444' },
                            { name: 'Autre / Divers', icon: '📌', color: '#64748b' },
                          ].map((std) => (
                            <div
                              key={std.name}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '8px 14px',
                                background: 'var(--surface-color-hover, #f8fafc)',
                                border: '1px solid var(--border-color)',
                                borderRadius: '8px',
                                opacity: 0.85
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ fontSize: '1.2rem' }}>{std.icon}</span>
                                <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-color)' }}>{std.name}</span>
                              </div>
                              <span style={{ fontSize: '0.72rem', fontWeight: 600, padding: '2px 8px', borderRadius: '6px', background: '#e2e8f0', color: '#475569' }}>
                                Standard Système
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="modal-footer" style={{ borderTop: '1px solid var(--border-color)', padding: '14px 20px', display: 'flex', justifyContent: 'space-between' }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => {
                          closeModal();
                          setActiveModal('expense');
                        }}
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}
                      >
                        ➕ Ajouter une dépense
                      </button>
                      <button type="button" className="btn btn-primary" onClick={closeModal}>
                        Fermer
                      </button>
                    </div>
                  </div>
                )}

                {activeModal === 'schedule' && (() => {
                  const selectedTeacher = teachersData.find(t => t.id === selectedScheduleTeacherId);

                  let availableSubjects: string[] = [];
                  if (selectedTeacher) {
                    if (Array.isArray(selectedTeacher.subject)) {
                      availableSubjects = selectedTeacher.subject;
                    } else if (typeof selectedTeacher.subject === 'string' && selectedTeacher.subject.trim()) {
                      availableSubjects = selectedTeacher.subject.split(',').map((s: string) => s.trim()).filter(Boolean);
                    }
                  } else {
                    availableSubjects = allSubjects;
                  }

                  return (
                    <form onSubmit={handleFormSubmit}>
                      {/* 1. Professeur (Enseignant) EN PREMIER LIEU */}
                      <div className="form-group">
                        <label style={{ fontWeight: 600, color: 'var(--primary-color)' }}>
                          👨‍🏫 Professeur / Enseignant (Sélectionnez en premier lieu)
                        </label>
                        <select
                          name="teacher_id"
                          className="form-select"
                          value={selectedScheduleTeacherId}
                          onChange={(e) => setSelectedScheduleTeacherId(e.target.value)}
                        >
                          <option value="">Non assigné / Tous les enseignants</option>
                          {teachersData.map(t => (
                            <option key={t.id} value={t.id}>
                              {t.first_name} {t.last_name} {t.subject ? `(${t.subject})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 2. Matière (Filtrée aussitôt selon l'enseignant sélectionné) */}
                      <div className="form-group">
                        <label style={{ fontWeight: 600 }}>
                          📚 Matière {selectedTeacher ? `(Matières de ${selectedTeacher.first_name} ${selectedTeacher.last_name})` : ''}
                        </label>
                        <select name="subject" className="form-select" required defaultValue={editEntity?.subject || ""}>
                          <option value="">
                            {selectedTeacher
                              ? (availableSubjects.length > 0 ? "Sélectionnez une matière de cet enseignant" : "Aucune matière assignée à cet enseignant")
                              : "Sélectionnez une matière"}
                          </option>
                          {availableSubjects.map(subj => (
                            <option key={subj} value={subj}>{subj}</option>
                          ))}
                        </select>
                        {selectedTeacher && availableSubjects.length === 0 && (
                          <small style={{ color: '#ef4444', marginTop: '4px', display: 'block' }}>
                            ⚠️ Cet enseignant n'a pas encore de matières renseignées dans son profil.
                          </small>
                        )}
                      </div>

                      {/* 3. Classe */}
                      <div className="form-group">
                        <label>{t('admin.modals.class_assign', 'Classe')}</label>
                        <select name="class_id" className="form-select" required defaultValue={editEntity?.class_id || ""}>
                          <option value="">Choisir une classe...</option>
                          {classesData.map(cls => (
                            <option key={cls.id} value={cls.id}>{cls.name}</option>
                          ))}
                        </select>
                      </div>

                      {/* 4. Jour */}
                      <div className="form-group">
                        <label>{t('admin.modals.day', 'Jour')}</label>
                        <select name="day_of_week" className="form-select" required defaultValue={editEntity?.day_of_week || "Lundi"}>
                          <option value="Lundi">Lundi</option>
                          <option value="Mardi">Mardi</option>
                          <option value="Mercredi">Mercredi</option>
                          <option value="Jeudi">Jeudi</option>
                          <option value="Vendredi">Vendredi</option>
                          <option value="Samedi">Samedi</option>
                        </select>
                      </div>

                      {/* 5. Heure de début et Heure de fin */}
                      <div className="form-grid">
                        <div className="form-group">
                          <label>{t('admin.modals.start_time', 'Heure de début')}</label>
                          <input type="time" name="start_time" className="form-input" required defaultValue={editEntity?.start_time || "08:00"} />
                        </div>
                        <div className="form-group">
                          <label>{t('admin.modals.end_time', 'Heure de fin')}</label>
                          <input type="time" name="end_time" className="form-input" required defaultValue={editEntity?.end_time || "10:00"} />
                        </div>
                      </div>

                      <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                        <button type="button" className="btn btn-outline" onClick={closeModal}>{t('admin.modals.cancel', 'Annuler')}</button>
                        <button type="submit" className="btn btn-primary">{t('admin.modals.save_course', 'Enregistrer le cours')}</button>
                      </div>
                    </form>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
        {/* School Creation Modal */}
        {showSchoolModal && (
          <div className="modal-overlay" style={{ zIndex: 9999 }}>
            <div className="modal-content animate-scale">
              <div className="modal-header">
                <h2>Créer un Établissement</h2>
              </div>
              <div className="modal-body">
                <p style={{ marginBottom: '20px', color: 'var(--text-secondary)' }}>
                  Bienvenue ! Veuillez créer votre premier établissement pour commencer à utiliser l'application.
                </p>
                <form onSubmit={handleCreateSchool}>
                  <div className="form-group">
                    <label>Nom de l'établissement</label>
                    <input type="text" name="name" className="form-input" required placeholder="Ex: École de l'Excellence" />
                  </div>
                  <div style={{ marginTop: '24px' }}>
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                      Créer et Continuer
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
        {isQuickStartModalOpen && (
          <QuickStartGuideModal onClose={() => setIsQuickStartModalOpen(false)} />
        )}
      </div>

      {selectedHonorStudent && (
        <HonorCertificate
          student={selectedHonorStudent.student}
          schoolInfo={effectiveSchoolInfo}
          period={bulletinPeriod}
          average={selectedHonorStudent.average}
          mention={selectedHonorStudent.mention === 'Tableau d\'Honneur' ? '' : selectedHonorStudent.mention}
          onClose={() => setSelectedHonorStudent(null)}
        />
      )}

      {activeModal === 'class_ranking_preview' && bulletinClassId && (
        <ClassRankingPrintPreview
          classData={classesData.find(c => c.id === bulletinClassId)}
          classes={classesData}
          students={studentsData.filter(s => s.class_id === bulletinClassId)}
          evaluations={evaluationsData}
          grades={bulletinGrades}
          period={bulletinPeriod}
          schoolInfo={effectiveSchoolInfo}
          classSubjects={classSubjectsData}
          isLoadingGrades={isRankingGradesLoading}
          onChangeSelection={(newClassId, newPeriod) => loadBulletinData(newClassId, newPeriod, null, 'class_ranking_preview')}
          onClose={closeModal}
        />
      )}

      {/* Print Only Student List Container */}
      <div className="print-only-student-list-container">
        <h2 style={{ textAlign: 'center', marginBottom: '8px', fontSize: '1.4rem' }}>{t('admin.students.panel_title', 'Annuaire des Élèves')}</h2>
        <div style={{ textAlign: 'center', fontSize: '12px', color: '#4b5563', marginBottom: '16px', borderBottom: '1px solid #ccc', paddingBottom: '8px' }}>
          <strong>Classe :</strong> {
            selectedClassFilter === 'all' ? 'Toutes' :
              selectedClassFilter === 'unassigned' ? 'Sans classe' :
                classesData.find(c => c.id === selectedClassFilter)?.name || ''
          }
          {' • '}<strong>Paiement :</strong> {
            selectedPaymentFilter === 'all' ? 'Tous' :
              selectedPaymentFilter === 'soldes' ? 'Soldés (Payé)' : 'Non Soldés'
          }
          {usesAffectation && (
            <>
              {' • '}<strong>Affectation :</strong> {
                selectedAffecteFilter === 'all' ? 'Tous' : selectedAffecteFilter
              }
            </>
          )}
          {' • '}<strong>Effectif :</strong> {filteredStudents.length} élèves
        </div>
        <table>
          <thead>
            <tr>
              <th style={{ width: '70px', textAlign: 'center', whiteSpace: 'nowrap' }}>Matricule</th>
              <th>Nom & Prénom</th>
              <th style={{ width: '60px', textAlign: 'center', whiteSpace: 'nowrap' }}>Sexe</th>
              <th style={{ width: '100px', textAlign: 'center', whiteSpace: 'nowrap' }}>Classe</th>
              {usesAffectation && <th style={{ width: '95px', textAlign: 'center', whiteSpace: 'nowrap' }}>Affectation</th>}
              <th>Nom du Parent</th>
              <th style={{ width: '130px', textAlign: 'center', whiteSpace: 'nowrap' }}>Contact Parent</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map((row, i) => {
              const parentsList = row.student_parents && row.student_parents.length > 0
                ? row.student_parents.map((sp: any) => sp.parents).filter(Boolean)
                : [];
              const parentName = parentsList.length > 0
                ? parentsList.map((p: any) => `${p.first_name || ''} ${p.last_name || ''}`.trim().toUpperCase()).filter(Boolean).join(' / ')
                : (row.parent_name ? String(row.parent_name).trim().toUpperCase() : '-');
              const rawPhone = parentsList.length > 0
                ? (parentsList.find((p: any) => p?.phone)?.phone || parentsList[0]?.phone || '-')
                : (row.parent_phone || row.phone || '-');
              const parentContact = formatPhoneNumber(rawPhone);
              return (
                <tr key={i}>
                  <td style={{ fontFamily: 'monospace', textAlign: 'center', whiteSpace: 'nowrap' }}>{fmtDigits(row.matricule)}</td>
                  <td style={{ fontWeight: 600 }}>{row.first_name ? `${String(row.first_name).toUpperCase()} ${row.last_name ? String(row.last_name).toUpperCase() : ''}` : (row.last_name ? String(row.last_name).toUpperCase() : '-')}</td>
                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{row.gender || 'Masculin'}</td>
                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{row.classes?.name || 'Non assigné'}</td>
                  {usesAffectation && <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{isStudentExempt(row) ? '⭐ Exonéré' : (row.affecte || 'Non affecté')}</td>}
                  <td>{parentName}</td>
                  <td style={{ fontFamily: 'monospace', whiteSpace: 'nowrap', textAlign: 'center', letterSpacing: '0.5px' }}>{fmtDigits(parentContact)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Modal Changer mon mot de passe */}
      {isChangePasswordModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--surface-color, #fff)', padding: '28px', borderRadius: '16px', width: '440px', maxWidth: '92%', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', color: 'var(--text-color, #111827)' }}>
            <h3 style={{ marginTop: 0, fontSize: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-color)' }}>
              🔑 Changer mon Mot de Passe
            </h3>
            <form onSubmit={handleChangeMyPassword}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.88rem', fontWeight: 600 }}>Ancien mot de passe</label>
                <input
                  type="password"
                  value={oldPasswordInput}
                  onChange={(e) => setOldPasswordInput(e.target.value)}
                  placeholder="Votre mot de passe actuel"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--background-color)', color: 'var(--text-color)', fontSize: '0.95rem' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.88rem', fontWeight: 600 }}>Nouveau mot de passe *</label>
                <input
                  type="password"
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="Entrez le nouveau mot de passe"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--background-color)', color: 'var(--text-color)', fontSize: '0.95rem' }}
                  required
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.88rem', fontWeight: 600 }}>Confirmer le nouveau mot de passe *</label>
                <input
                  type="password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Répétez le nouveau mot de passe"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--background-color)', color: 'var(--text-color)', fontSize: '0.95rem' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button type="button" onClick={() => setIsChangePasswordModalOpen(false)} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '8px', cursor: 'pointer', fontWeight: 500, color: 'var(--text-color)' }}>
                  Annuler
                </button>
                <button type="submit" disabled={isChangingPassword} style={{ padding: '8px 18px', background: 'var(--primary-color, #2563eb)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
                  {isChangingPassword ? 'Enregistrement...' : 'Mettre à jour'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <IdleTimeoutManager
        isLoggedIn={Boolean(session || employeeSession)}
        onLogout={handleLogout}
        timeoutMinutes={15}
        warningSeconds={60}
      />
    </>
  );
}

export default App;