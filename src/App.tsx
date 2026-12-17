import React, { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  AlertTriangle,
  Building2,
  Calculator,
  CalendarClock,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Database,
  FileDown,
  FileText,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Ship,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';

/* ============================================================================
 * 1. FIREBASE INTEGRATION READY (CONFIG, FIRESTORE SCHEMA & AUTH PLACEHOLDER)
 * ============================================================================ */

export interface FirebaseConfigPlaceholder {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export const FIREBASE_CONFIG: FirebaseConfigPlaceholder = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'free-it-cnf-platform.firebaseapp.com',
  projectId: 'free-it-cnf-platform',
  storageBucket: 'free-it-cnf-platform.firebasestorage.app',
  messagingSenderId: '104920384000',
  appId: '1:104920384000:web:cnfintelligence2026',
};

export interface FirestoreSchemaPaths {
  businessDoc: string;
  clientsCollection: string;
  shipmentsCollection: string;
  invoicesCollection: string;
  followUpsCollection: string;
  expensesCollection: string;
}

export function getFirestoreSchemaPaths(businessId: string): FirestoreSchemaPaths {
  return {
    businessDoc: `businesses/${businessId}`,
    clientsCollection: `businesses/${businessId}/clients`,
    shipmentsCollection: `businesses/${businessId}/shipments`,
    invoicesCollection: `businesses/${businessId}/invoices`,
    followUpsCollection: `businesses/${businessId}/followUps`,
    expensesCollection: `businesses/${businessId}/expenses`,
  };
}

export interface FirebaseAuthUser {
  uid: string;
  displayName: string;
  email: string;
  role: 'Managing Partner' | 'Operations Manager' | 'Accounts Officer';
  photoInitials: string;
}

export interface FirebaseAuthState {
  isAuthenticated: boolean;
  loading: boolean;
  provider: 'firebase-email-placeholder' | 'google-oauth-placeholder' | 'signed-out';
  user: FirebaseAuthUser | null;
}

/* ============================================================================
 * 2. DOMAIN TYPES & CONSTANTS
 * ============================================================================ */

type NavSection =
  | 'dashboard'
  | 'clients'
  | 'shipments'
  | 'documents'
  | 'calculator'
  | 'followups'
  | 'expenses';

type PortName = 'Chittagong' | 'Dhaka ICD' | 'Benapole';
type ClientType = 'Importer' | 'Exporter' | 'Both';
type CustomsStage =
  | 'Document Submitted'
  | 'Assessment'
  | 'Duty Paid'
  | 'Examination'
  | 'Released';
type JettyStatus =
  | 'At Port Yard'
  | 'In Examination'
  | 'Gate Pass Processing'
  | 'Delivered';
type DocumentTemplateType =
  | 'C&F Quotation'
  | 'Commercial Invoice'
  | 'Delivery Challan (DO)'
  | 'Money Receipt';
type FollowUpPriority = 'Urgent' | 'Normal';
type FollowUpStatus = 'Pending' | 'In Progress' | 'Completed';
type ExpenseCategory =
  | 'Port & Jetty'
  | 'Staff Salary'
  | 'Office Rent & Utilities'
  | 'Conveyance & Courier'
  | 'Entertainment & Misc';

interface BusinessWorkspace {
  businessId: string;
  nameBn: string;
  nameEn: string;
  ainLicense: string;
  address: string;
}

interface ClientRecord {
  id: string;
  businessId: string;
  name: string;
  companyBn: string;
  companyEn: string;
  phone: string;
  type: ClientType;
  binNumber: string;
  goodsDescription: string;
  reimbursableCostBdt: number;
  agencyCommissionBdt: number;
  paidBdt: number;
  historicalWeightKg: number;
}

interface ShipmentRecord {
  id: string;
  businessId: string;
  jobNo: string;
  clientId: string;
  clientCompany: string;
  lcOrIpNo: string;
  beNo: string;
  beDate: string;
  containerNo: string;
  containerSize: '20ft' | '40ft' | 'LCL / Air' | 'Truck';
  port: PortName;
  goodsDescription: string;
  weightKg: number;
  landingDate: string;
  freeDays: number;
  stage: CustomsStage;
  jettySircar: string;
  jettyStatus: JettyStatus;
}

interface FollowUpRecord {
  id: string;
  businessId: string;
  title: string;
  clientId: string;
  clientName: string;
  phone: string;
  jobNo: string;
  port: PortName | 'Head Office';
  dueDate: string;
  dueTime: string;
  priority: FollowUpPriority;
  status: FollowUpStatus;
  notes: string;
}

interface ExpenseRecord {
  id: string;
  businessId: string;
  voucherNo: string;
  date: string;
  category: ExpenseCategory;
  description: string;
  paidBy: string;
  method: 'Cash' | 'bKash / MFS' | 'Bank Transfer';
  amountBdt: number;
}

const REFERENCE_TODAY = '2026-12-17';
const STORAGE_KEY = 'free_it_cnf_intelligence_v2';

const BUSINESS_WORKSPACES: BusinessWorkspace[] = [
  {
    businessId: 'biz_dhaka_ctg_01',
    nameBn: 'ঢাকা ও চট্টগ্রাম শাখা',
    nameEn: 'Dhaka & Chittagong HQ',
    ainLicense: 'AIN-104920384',
    address: 'মতিঝিল বা/এ, ঢাকা-১০০০ ও আগ্রাবাদ বা/এ, চট্টগ্রাম-৪১০০',
  },
  {
    businessId: 'biz_benapole_02',
    nameBn: 'বেনাপোল স্থলবন্দর শাখা',
    nameEn: 'Benapole Land Port',
    ainLicense: 'AIN-208841209',
    address: 'কাস্টমস হাউস রোড, বেনাপোল, যশোর-৭৪৩১',
  },
];

const PORT_LABELS: Record<PortName, string> = {
  Chittagong: 'চট্টগ্রাম বন্দর (Chittagong)',
  'Dhaka ICD': 'ঢাকা আইসিডি / এয়ারপোর্ট (Dhaka ICD)',
  Benapole: 'বেনাপোল স্থলবন্দর (Benapole)',
};

const STAGE_LABELS: Record<CustomsStage, string> = {
  'Document Submitted': 'নথি জমা (Docs Submitted)',
  Assessment: 'অ্যাসেসমেন্ট (Assessment)',
  'Duty Paid': 'শুল্ক পরিশোধ (Duty Paid)',
  Examination: 'পরীক্ষণ (Examination)',
  Released: 'খালাস সম্পন্ন (Released)',
};

const JETTY_STATUS_LABELS: Record<JettyStatus, string> = {
  'At Port Yard': 'বন্দর ইয়ার্ডে (At Port Yard)',
  'In Examination': 'কাস্টমস পরীক্ষণে (In Examination)',
  'Gate Pass Processing': 'গেট পাস প্রক্রিয়াধীন (Gate Pass)',
  Delivered: 'ডেলিভারি সম্পন্ন (Delivered)',
};

const EXPENSE_LABELS: Record<ExpenseCategory, string> = {
  'Port & Jetty': 'বন্দর ও জেটি খরচ (Port & Jetty)',
  'Staff Salary': 'কর্মচারী বেতন (Staff Salary)',
  'Office Rent & Utilities': 'অফিস ভাড়া ও বিল (Rent & Utilities)',
  'Conveyance & Courier': 'যাতায়াত ও কুরিয়ার (Conveyance)',
  'Entertainment & Misc': 'আপ্যায়ন ও বিবিধ (Misc)',
};

const JETTY_SIRCARS = [
  'জসিম উদ্দিন (Jetty Sircar - CTG)',
  'কামাল হোসেন (Jetty Sircar - CTG)',
  'শরিফুল ইসলাম (Jetty Sircar - DHK)',
  'মমিনুল হক (Jetty Sircar - BNP)',
  'রফিকুল ইসলাম (Field Officer)',
];

const MONTHLY_CHART_BASE = [
  { month: 'জুলাই (Jul)', revenue: 1420000, outflow: 980000 },
  { month: 'আগস্ট (Aug)', revenue: 1580000, outflow: 1090000 },
  { month: 'সেপ্টেম্বর (Sep)', revenue: 1390000, outflow: 940000 },
  { month: 'অক্টোবর (Oct)', revenue: 1740000, outflow: 1180000 },
  { month: 'নভেম্বর (Nov)', revenue: 1890000, outflow: 1260000 },
];

/* ============================================================================
 * 3. REALISTIC BANGLADESHI C&F MOCK DATA
 * ============================================================================ */

const INITIAL_CLIENTS: ClientRecord[] = [
  {
    id: 'cl-1',
    businessId: 'biz_dhaka_ctg_01',
    name: 'তারিকুল ইসলাম (Tariqul Islam)',
    companyBn: 'মেঘনা টেক্সটাইল মিলস লিঃ',
    companyEn: 'Meghna Textile Mills Ltd.',
    phone: '8801711482910',
    type: 'Both',
    binNumber: '001482910-0102',
    goodsDescription: 'কটন ইয়ার্ন, ডায়িং কেমিক্যাল ও লুম মেশিনারি (Cotton Yarn & Textile Machinery)',
    reimbursableCostBdt: 615000,
    agencyCommissionBdt: 210000,
    paidBdt: 680000,
    historicalWeightKg: 28400,
  },
  {
    id: 'cl-2',
    businessId: 'biz_dhaka_ctg_01',
    name: 'ডা. ফারহানা হক (Dr. Farhana Haque)',
    companyBn: 'পদ্মা ফার্মাসিউটিক্যালস পিএলসি',
    companyEn: 'Padma Pharmaceuticals PLC',
    phone: '8801819334512',
    type: 'Importer',
    binNumber: '002910443-0201',
    goodsDescription: 'ফার্মা এপিআই কাঁচামাল ও কোল্ড-চেইন ভায়াল (Active Pharma Ingredients)',
    reimbursableCostBdt: 294000,
    agencyCommissionBdt: 135000,
    paidBdt: 429000,
    historicalWeightKg: 1850,
  },
  {
    id: 'cl-3',
    businessId: 'biz_dhaka_ctg_01',
    name: 'কামরুজ্জামান বাবু (Kamruzzaman Babu)',
    companyBn: 'যমুনা হোম অ্যাপ্লায়েন্সেস',
    companyEn: 'Jamuna Home Appliances',
    phone: '8801911776543',
    type: 'Importer',
    binNumber: '004192837-0105',
    goodsDescription: 'রেফ্রিজারেটর কম্প্রেসার ও এসকেডি পার্টস (Compressors & SKD Parts)',
    reimbursableCostBdt: 312000,
    agencyCommissionBdt: 118000,
    paidBdt: 212000,
    historicalWeightKg: 16200,
  },
  {
    id: 'cl-4',
    businessId: 'biz_dhaka_ctg_01',
    name: 'মাহমুদুল হাসান (Mahmudul Hasan)',
    companyBn: 'সুরমা নিট কম্পোজিট লিঃ',
    companyEn: 'Surma Knit Composite Ltd.',
    phone: '8801713902341',
    type: 'Exporter',
    binNumber: '003884120-0304',
    goodsDescription: 'তৈরি পোশাক - টি-শার্ট ও পোলো শার্ট (RMG Knitwear Export)',
    reimbursableCostBdt: 115000,
    agencyCommissionBdt: 92000,
    paidBdt: 145000,
    historicalWeightKg: 14500,
  },
  {
    id: 'cl-5',
    businessId: 'biz_dhaka_ctg_01',
    name: 'রেজাউল করিম (Rezaul Karim)',
    companyBn: 'কর্ণফুলী মেরিন ইকুইপমেন্টস',
    companyEn: 'Karnaphuli Marine Equipments',
    phone: '8801817540112',
    type: 'Importer',
    binNumber: '006120944-0502',
    goodsDescription: 'মেরিন রাডার, নেভিগেশন সেন্সর ও ইঞ্জিন পার্টস (Marine Navigation)',
    reimbursableCostBdt: 198000,
    agencyCommissionBdt: 108000,
    paidBdt: 266000,
    historicalWeightKg: 4200,
  },
  {
    id: 'cl-6',
    businessId: 'biz_benapole_02',
    name: 'আশরাফুল আলম (Ashraful Alam)',
    companyBn: 'বরেন্দ্র এগ্রো ইমপোর্টস',
    companyEn: 'Barendra Agro Imports',
    phone: '8801715612098',
    type: 'Importer',
    binNumber: '005501928-0401',
    goodsDescription: 'হাইব্রিড ভুট্টা বীজ, গম ও কৃষি যন্ত্রপাতি (Hybrid Maize Seed & Agro)',
    reimbursableCostBdt: 245000,
    agencyCommissionBdt: 96000,
    paidBdt: 277000,
    historicalWeightKg: 24000,
  },
  {
    id: 'cl-7',
    businessId: 'biz_benapole_02',
    name: 'জাহিদুল হক (Jahidul Haque)',
    companyBn: 'রূপসী অটো স্পেয়ার্স লিঃ',
    companyEn: 'Ruposhi Auto Spares Ltd.',
    phone: '8801612884321',
    type: 'Importer',
    binNumber: '007721330-0108',
    goodsDescription: 'বাণিজ্যিক ট্রাক ও বাসের যন্ত্রাংশ (Commercial Vehicle Spare Parts)',
    reimbursableCostBdt: 188000,
    agencyCommissionBdt: 84000,
    paidBdt: 160000,
    historicalWeightKg: 11500,
  },
];

const INITIAL_SHIPMENTS: ShipmentRecord[] = [
  {
    id: 'sh-1',
    businessId: 'biz_dhaka_ctg_01',
    jobNo: 'CF-CTG-26-1042',
    clientId: 'cl-1',
    clientCompany: 'মেঘনা টেক্সটাইল মিলস লিঃ (Meghna Textile)',
    lcOrIpNo: 'LC-0982-26-00412',
    beNo: 'C-1948210',
    beDate: '2026-12-10',
    containerNo: 'MSKU-4829104',
    containerSize: '40ft',
    port: 'Chittagong',
    goodsDescription: 'কটন ইয়ার্ন ও টেক্সটাইল লুম পার্টস',
    weightKg: 42800,
    landingDate: '2026-12-08',
    freeDays: 4,
    stage: 'Released',
    jettySircar: 'জসিম উদ্দিন (Jetty Sircar - CTG)',
    jettyStatus: 'Delivered',
  },
  {
    id: 'sh-2',
    businessId: 'biz_dhaka_ctg_01',
    jobNo: 'CF-CTG-26-1064',
    clientId: 'cl-3',
    clientCompany: 'যমুনা হোম অ্যাপ্লায়েন্সেস (Jamuna Home)',
    lcOrIpNo: 'LC-0812-26-00544 / IP-26-881',
    beNo: 'C-2024911',
    beDate: '2026-12-14',
    containerNo: 'MSCU-7712093',
    containerSize: '40ft',
    port: 'Chittagong',
    goodsDescription: 'রেফ্রিজারেটর কম্প্রেসার ও এসকেডি পার্টস',
    weightKg: 24500,
    landingDate: '2026-12-12',
    freeDays: 4,
    stage: 'Examination',
    jettySircar: 'কামাল হোসেন (Jetty Sircar - CTG)',
    jettyStatus: 'In Examination',
  },
  {
    id: 'sh-3',
    businessId: 'biz_dhaka_ctg_01',
    jobNo: 'CF-ICD-26-0891',
    clientId: 'cl-2',
    clientCompany: 'পদ্মা ফার্মাসিউটিক্যালস (Padma Pharma)',
    lcOrIpNo: 'LC-0411-26-00981',
    beNo: 'C-2019344',
    beDate: '2026-12-15',
    containerNo: 'CMAU-3310842',
    containerSize: '20ft',
    port: 'Dhaka ICD',
    goodsDescription: 'ফার্মা এপিআই কাঁচামাল (38 Drums)',
    weightKg: 14200,
    landingDate: '2026-12-14',
    freeDays: 4,
    stage: 'Duty Paid',
    jettySircar: 'শরিফুল ইসলাম (Jetty Sircar - DHK)',
    jettyStatus: 'Gate Pass Processing',
  },
  {
    id: 'sh-4',
    businessId: 'biz_dhaka_ctg_01',
    jobNo: 'CF-CTG-26-1058',
    clientId: 'cl-4',
    clientCompany: 'সুরমা নিট কম্পোজিট লিঃ (Surma Knit)',
    lcOrIpNo: 'EXP-LC-7712-26',
    beNo: 'E-554019',
    beDate: '2026-12-11',
    containerNo: 'COSU-6391820',
    containerSize: '40ft',
    port: 'Chittagong',
    goodsDescription: 'তৈরি পোশাক - টি-শার্ট (1,420 Cartons)',
    weightKg: 18600,
    landingDate: '2026-12-10',
    freeDays: 4,
    stage: 'Released',
    jettySircar: 'জসিম উদ্দিন (Jetty Sircar - CTG)',
    jettyStatus: 'Delivered',
  },
  {
    id: 'sh-5',
    businessId: 'biz_dhaka_ctg_01',
    jobNo: 'CF-ICD-26-0904',
    clientId: 'cl-5',
    clientCompany: 'কর্ণফুলী মেরিন ইকুইপমেন্টস (Karnaphuli)',
    lcOrIpNo: 'LC-0655-26-00112',
    beNo: 'C-2028810',
    beDate: '2026-12-14',
    containerNo: 'HLXU-9021844',
    containerSize: '20ft',
    port: 'Dhaka ICD',
    goodsDescription: 'মেরিন রাডার ও নেভিগেশন সেন্সর',
    weightKg: 9400,
    landingDate: '2026-12-12',
    freeDays: 7,
    stage: 'Assessment',
    jettySircar: 'শরিফুল ইসলাম (Jetty Sircar - DHK)',
    jettyStatus: 'At Port Yard',
  },
  {
    id: 'sh-6',
    businessId: 'biz_benapole_02',
    jobNo: 'CF-BNP-26-0514',
    clientId: 'cl-6',
    clientCompany: 'বরেন্দ্র এগ্রো ইমপোর্টস (Barendra Agro)',
    lcOrIpNo: 'LC-1120-26-00231 / IP-26-190',
    beNo: 'C-884120',
    beDate: '2026-12-13',
    containerNo: 'TR-WB-23-9941',
    containerSize: 'Truck',
    port: 'Benapole',
    goodsDescription: 'হাইব্রিড ভুট্টা বীজ (620 PP Bags)',
    weightKg: 31000,
    landingDate: '2026-12-11',
    freeDays: 5,
    stage: 'Assessment',
    jettySircar: 'মমিনুল হক (Jetty Sircar - BNP)',
    jettyStatus: 'In Examination',
  },
  {
    id: 'sh-7',
    businessId: 'biz_benapole_02',
    jobNo: 'CF-BNP-26-0529',
    clientId: 'cl-7',
    clientCompany: 'রূপসী অটো স্পেয়ার্স লিঃ (Ruposhi Auto)',
    lcOrIpNo: 'LC-0918-26-00701',
    beNo: 'C-889204',
    beDate: '2026-12-16',
    containerNo: 'TR-WB-11-4402',
    containerSize: 'Truck',
    port: 'Benapole',
    goodsDescription: 'বাণিজ্যিক ট্রাকের যন্ত্রাংশ (215 Cases)',
    weightKg: 19200,
    landingDate: '2026-12-15',
    freeDays: 5,
    stage: 'Document Submitted',
    jettySircar: 'মমিনুল হক (Jetty Sircar - BNP)',
    jettyStatus: 'At Port Yard',
  },
  {
    id: 'sh-8',
    businessId: 'biz_benapole_02',
    jobNo: 'CF-BNP-26-0498',
    clientId: 'cl-6',
    clientCompany: 'বরেন্দ্র এগ্রো ইমপোর্টস (Barendra Agro)',
    lcOrIpNo: 'LC-1120-26-00190',
    beNo: 'C-879012',
    beDate: '2026-12-09',
    containerNo: 'TR-WB-19-3320',
    containerSize: 'Truck',
    port: 'Benapole',
    goodsDescription: 'কৃষি যন্ত্রাংশ ও সেচ পাম্প',
    weightKg: 21500,
    landingDate: '2026-12-08',
    freeDays: 5,
    stage: 'Released',
    jettySircar: 'মমিনুল হক (Jetty Sircar - BNP)',
    jettyStatus: 'Delivered',
  },
];

const INITIAL_FOLLOWUPS: FollowUpRecord[] = [
  {
    id: 'fu-1',
    businessId: 'biz_dhaka_ctg_01',
    title: 'কনটেইনার ফিজিক্যাল এক্সামিনেশন ও ডেমারেজ এড়ানো (Urgent Port Examination)',
    clientId: 'cl-3',
    clientName: 'যমুনা হোম অ্যাপ্লায়েন্সেস (Jamuna Home)',
    phone: '8801911776543',
    jobNo: 'CF-CTG-26-1064',
    port: 'Chittagong',
    dueDate: '2026-12-17',
    dueTime: '02:30 PM',
    priority: 'Urgent',
    status: 'In Progress',
    notes: 'এনসিটি ইয়ার্ড-৪ এ ফ্রি-টাইম শেষ হয়ে গেছে; আজই শুল্ক অনুমোদন নিয়ে গেট পাস নিতে হবে।',
  },
  {
    id: 'fu-2',
    businessId: 'biz_dhaka_ctg_01',
    title: 'ঢাকা আইসিডি গেট পাস ও ফার্মা ড্রাম ডেলিভারি (ICD Delivery)',
    clientId: 'cl-2',
    clientName: 'পদ্মা ফার্মাসিউটিক্যালস (Padma Pharma)',
    phone: '8801819334512',
    jobNo: 'CF-ICD-26-0891',
    port: 'Dhaka ICD',
    dueDate: '2026-12-17',
    dueTime: '04:00 PM',
    priority: 'Urgent',
    status: 'Pending',
    notes: 'ফ্রি-টাইম আর ১ দিন বাকি; ডেলিভারি অর্ডার (DO) প্রিন্ট করে ট্রাক পাঠানো।',
  },
  {
    id: 'fu-3',
    businessId: 'biz_dhaka_ctg_01',
    title: 'বকেয়া ১,৪৫,০০০ টাকা বিল সমন্বয় মিটিং (Due Bill Settlement)',
    clientId: 'cl-1',
    clientName: 'মেঘনা টেক্সটাইল মিলস লিঃ (Meghna Textile)',
    phone: '8801711482910',
    jobNo: 'CF-CTG-26-1042',
    port: 'Head Office',
    dueDate: '2026-12-18',
    dueTime: '10:30 AM',
    priority: 'Normal',
    status: 'Pending',
    notes: 'তেজগাঁও অফিসে চেক সংগ্রহ ও নতুন এলসি ডকুমেন্ট গ্রহণ।',
  },
  {
    id: 'fu-4',
    businessId: 'biz_benapole_02',
    title: 'বেনাপোল কাস্টমস ডেপুটি কমিশনার শুনানি (HS Code & Quarantine)',
    clientId: 'cl-6',
    clientName: 'বরেন্দ্র এগ্রো ইমপোর্টস (Barendra Agro)',
    phone: '8801715612098',
    jobNo: 'CF-BNP-26-0514',
    port: 'Benapole',
    dueDate: '2026-12-17',
    dueTime: '11:30 AM',
    priority: 'Urgent',
    status: 'Pending',
    notes: 'ফ্রি টাইম মেয়াদ শেষ হওয়ায় ট্রাক ডেমারেজ বাড়ছে; দ্রুত অ্যাসেসমেন্ট সম্পন্ন করা।',
  },
];

const INITIAL_EXPENSES: ExpenseRecord[] = [
  {
    id: 'ex-1',
    businessId: 'biz_dhaka_ctg_01',
    voucherNo: 'VCH-26-811',
    date: '2026-12-17',
    category: 'Port & Jetty',
    description: 'চট্টগ্রাম বন্দর এনসিটি জেটি সরকার ও ডকুমেন্টেশন ফি (CTG Jetty Ops)',
    paidBy: 'কামাল হোসেন',
    method: 'Cash',
    amountBdt: 28500,
  },
  {
    id: 'ex-2',
    businessId: 'biz_dhaka_ctg_01',
    voucherNo: 'VCH-26-812',
    date: '2026-12-16',
    category: 'Staff Salary',
    description: 'ডিসেম্বর মাসের অফিসার ও জেটি সরকার বেতন (Monthly Payroll)',
    paidBy: 'তারেক রহমান',
    method: 'Bank Transfer',
    amountBdt: 215000,
  },
  {
    id: 'ex-3',
    businessId: 'biz_dhaka_ctg_01',
    voucherNo: 'VCH-26-813',
    date: '2026-12-15',
    category: 'Office Rent & Utilities',
    description: 'মতিঝিল ও আগ্রাবাদ অফিস ভাড়া এবং বিদ্যুৎ বিল (Office Rent)',
    paidBy: 'তারেক রহমান',
    method: 'Bank Transfer',
    amountBdt: 96000,
  },
  {
    id: 'ex-4',
    businessId: 'biz_dhaka_ctg_01',
    voucherNo: 'VCH-26-814',
    date: '2026-12-14',
    category: 'Conveyance & Courier',
    description: 'ঢাকা আইসিডি ও বন্দর কুরিয়ার ও যাতায়াত (Conveyance)',
    paidBy: 'শরিফুল ইসলাম',
    method: 'bKash / MFS',
    amountBdt: 14200,
  },
  {
    id: 'ex-5',
    businessId: 'biz_benapole_02',
    voucherNo: 'VCH-BNP-401',
    date: '2026-12-16',
    category: 'Port & Jetty',
    description: 'বেনাপোল বন্দর ইয়ার্ড স্টাফ ও কাস্টমস ফটোকপি (Benapole Field Ops)',
    paidBy: 'মমিনুল হক',
    method: 'Cash',
    amountBdt: 19400,
  },
  {
    id: 'ex-6',
    businessId: 'biz_benapole_02',
    voucherNo: 'VCH-BNP-402',
    date: '2026-12-15',
    category: 'Staff Salary',
    description: 'বেনাপোল শাখা কর্মচারী বেতন (Branch Payroll)',
    paidBy: 'মমিনুল হক',
    method: 'Bank Transfer',
    amountBdt: 82000,
  },
];

/* ============================================================================
 * 4. UTILITY FUNCTIONS (FORMATTERS, DEMURRAGE MATH, WHATSAPP & PDF EXPORT)
 * ============================================================================ */

function formatBdt(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = new Intl.NumberFormat('en-IN').format(abs);
  return amount < 0 ? `-৳ ${formatted}` : `৳ ${formatted}`;
}

function formatKg(kg: number): string {
  return `${new Intl.NumberFormat('en-IN').format(Math.round(kg))} Kg`;
}

function daysBetween(startStr: string, endStr: string): number {
  const s = new Date(`${startStr}T00:00:00Z`).getTime();
  const e = new Date(`${endStr}T00:00:00Z`).getTime();
  if (Number.isNaN(s) || Number.isNaN(e)) return 0;
  return Math.max(0, Math.round((e - s) / 86400000));
}

function getDemurrageInfo(shipment: ShipmentRecord): {
  elapsedDays: number;
  daysLeft: number;
  alertLevel: 'Overdue' | 'Expiring' | 'Safe' | 'Released';
  label: string;
} {
  if (shipment.stage === 'Released' || shipment.jettyStatus === 'Delivered') {
    return {
      elapsedDays: daysBetween(shipment.landingDate, REFERENCE_TODAY),
      daysLeft: shipment.freeDays,
      alertLevel: 'Released',
      label: 'খালাস সম্পন্ন (Released)',
    };
  }
  const elapsedDays = daysBetween(shipment.landingDate, REFERENCE_TODAY);
  const daysLeft = shipment.freeDays - elapsedDays;
  if (daysLeft <= 0) {
    return {
      elapsedDays,
      daysLeft,
      alertLevel: 'Overdue',
      label: `ডেমারেজ চালু: ${Math.abs(daysLeft)} দিন অতিরিক্ত (Overdue)`,
    };
  }
  if (daysLeft <= 2) {
    return {
      elapsedDays,
      daysLeft,
      alertLevel: 'Expiring',
      label: `সতর্কতা: ${daysLeft} দিন বাকি (Expiring)`,
    };
  }
  return {
    elapsedDays,
    daysLeft,
    alertLevel: 'Safe',
    label: `নিরাপদ: ${daysLeft} দিন বাকি (Safe)`,
  };
}

function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanDigits = phone.replace(/[^0-9]/g, '');
  const normalized = cleanDigits.startsWith('880')
    ? cleanDigits
    : cleanDigits.startsWith('0')
      ? `88${cleanDigits}`
      : `880${cleanDigits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

function sanitizeAscii(input: string): string {
  return input.replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim();
}

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function generatePrintablePdfDownload(params: {
  docType: DocumentTemplateType;
  docNumber: string;
  issueDate: string;
  businessName: string;
  license: string;
  clientCompany: string;
  clientContact: string;
  jobNo: string;
  lcNo: string;
  beNo: string;
  containerNo: string;
  port: string;
  weightKg: number;
  items: Array<{ label: string; amount: number }>;
  paidAmount: number;
  remarks: string;
}): void {
  const total = params.items.reduce((s, i) => s + i.amount, 0);
  const due = Math.max(0, total - params.paidAmount);
  const fmt = (n: number) => new Intl.NumberFormat('en-IN').format(Math.round(n));

  const lines: Array<{ text: string; x: number; y: number; size: number; bold?: boolean }> = [
    { text: 'FREE IT SOLUTION - C&F AGENT INTELLIGENCE PLATFORM', x: 45, y: 765, size: 14, bold: true },
    { text: `${sanitizeAscii(params.businessName)} | ${params.license}`, x: 45, y: 748, size: 9 },
    { text: 'Clearing, Forwarding & Customs Brokerage | Dhaka - Chittagong - Benapole', x: 45, y: 734, size: 9 },
    { text: '----------------------------------------------------------------------------------', x: 45, y: 720, size: 9 },
    { text: `${params.docType.toUpperCase()} : ${params.docNumber}`, x: 45, y: 700, size: 13, bold: true },
    { text: `Issue Date: ${params.issueDate}`, x: 410, y: 700, size: 10 },
    { text: `Client: ${sanitizeAscii(params.clientCompany) || 'Valued Client'}`, x: 45, y: 674, size: 10, bold: true },
    { text: `Attention: ${sanitizeAscii(params.clientContact)}`, x: 45, y: 658, size: 9 },
    { text: `Job No: ${params.jobNo} | Port: ${params.port} | Weight: ${fmt(params.weightKg)} Kg`, x: 45, y: 642, size: 9 },
    { text: `LC/IP: ${params.lcNo} | B/E: ${params.beNo} | Container: ${params.containerNo}`, x: 45, y: 626, size: 9 },
    { text: '----------------------------------------------------------------------------------', x: 45, y: 610, size: 9 },
    { text: 'PARTICULARS / DESCRIPTION                                             AMOUNT (BDT)', x: 45, y: 594, size: 9, bold: true },
    { text: '----------------------------------------------------------------------------------', x: 45, y: 580, size: 9 },
  ];

  let yPos = 560;
  params.items.forEach((item, idx) => {
    const label = sanitizeAscii(item.label).slice(0, 52).padEnd(55, ' ');
    lines.push({
      text: `${idx + 1}. ${label} BDT ${fmt(item.amount).padStart(10, ' ')}`,
      x: 45,
      y: yPos,
      size: 9,
    });
    yPos -= 20;
  });

  lines.push({
    text: '----------------------------------------------------------------------------------',
    x: 45,
    y: yPos,
    size: 9,
  });
  yPos -= 20;
  lines.push({
    text: `TOTAL AMOUNT:                                                  BDT ${fmt(total).padStart(10, ' ')}`,
    x: 45,
    y: yPos,
    size: 10,
    bold: true,
  });
  yPos -= 18;
  lines.push({
    text: `PAID / RECEIVED:                                               BDT ${fmt(params.paidAmount).padStart(10, ' ')}`,
    x: 45,
    y: yPos,
    size: 9,
  });
  yPos -= 18;
  lines.push({
    text: `BALANCE DUE:                                                   BDT ${fmt(due).padStart(10, ' ')}`,
    x: 45,
    y: yPos,
    size: 10,
    bold: true,
  });
  yPos -= 28;
  lines.push({
    text: `Remarks: ${sanitizeAscii(params.remarks) || 'Thank you for choosing Free IT Solution C&F.'}`,
    x: 45,
    y: yPos,
    size: 9,
  });
  lines.push({
    text: 'Authorized Signature: _____________________     Client Signature: _____________________',
    x: 45,
    y: 120,
    size: 9,
  });

  const streamContent = lines
    .map(
      (l) =>
        `BT ${l.bold ? '/F2' : '/F1'} ${l.size} Tf 1 0 0 1 ${l.x} ${l.y} Tm (${escapePdfText(l.text)}) Tj ET`
    )
    .join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${params.docNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ============================================================================
 * 5. MAIN SINGLE-FILE APPLICATION COMPONENT
 * ============================================================================ */

interface AppPersistedData {
  clients: ClientRecord[];
  shipments: ShipmentRecord[];
  followUps: FollowUpRecord[];
  expenses: ExpenseRecord[];
}

function loadPersistedData(): AppPersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppPersistedData>;
      if (
        Array.isArray(parsed.clients) &&
        Array.isArray(parsed.shipments) &&
        Array.isArray(parsed.followUps) &&
        Array.isArray(parsed.expenses)
      ) {
        return parsed as AppPersistedData;
      }
    }
  } catch {
    // Fallback to initial seed
  }
  return {
    clients: INITIAL_CLIENTS,
    shipments: INITIAL_SHIPMENTS,
    followUps: INITIAL_FOLLOWUPS,
    expenses: INITIAL_EXPENSES,
  };
}

export default function App() {
  // Navigation & Workspace State
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('biz_dhaka_ctg_01');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Firebase Auth Placeholder State
  const [authState, setAuthState] = useState<FirebaseAuthState>({
    isAuthenticated: true,
    loading: false,
    provider: 'firebase-email-placeholder',
    user: {
      uid: 'uid_partner_ariful_01',
      displayName: 'আরিফুল ইসলাম (Ariful Islam)',
      email: 'dhakacargocn@gmail.com',
      role: 'Managing Partner',
      photoInitials: 'AI',
    },
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authEmailInput, setAuthEmailInput] = useState('dhakacargocn@gmail.com');
  const [authPasswordInput, setAuthPasswordInput] = useState('••••••••••••');

  // Core Data State
  const [data, setData] = useState<AppPersistedData>(() => loadPersistedData());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const activeBusiness = useMemo(
    () =>
      BUSINESS_WORKSPACES.find((b) => b.businessId === selectedBusinessId) ||
      BUSINESS_WORKSPACES[0],
    [selectedBusinessId]
  );

  const firestorePaths = useMemo(
    () => getFirestoreSchemaPaths(selectedBusinessId),
    [selectedBusinessId]
  );

  // Business-scoped records
  const businessClients = useMemo(
    () => data.clients.filter((c) => c.businessId === selectedBusinessId),
    [data.clients, selectedBusinessId]
  );
  const businessShipments = useMemo(
    () => data.shipments.filter((s) => s.businessId === selectedBusinessId),
    [data.shipments, selectedBusinessId]
  );
  const businessFollowUps = useMemo(
    () => data.followUps.filter((f) => f.businessId === selectedBusinessId),
    [data.followUps, selectedBusinessId]
  );
  const businessExpenses = useMemo(
    () => data.expenses.filter((e) => e.businessId === selectedBusinessId),
    [data.expenses, selectedBusinessId]
  );

  // Dashboard Computed Metrics
  const metrics = useMemo(() => {
    const totalReimbursable = businessClients.reduce(
      (sum, c) => sum + c.reimbursableCostBdt,
      0
    );
    const totalCommission = businessClients.reduce(
      (sum, c) => sum + c.agencyCommissionBdt,
      0
    );
    const monthlyRevenueBdt = totalReimbursable + totalCommission;
    const totalPaidBdt = businessClients.reduce((sum, c) => sum + c.paidBdt, 0);
    const totalDueBdt = Math.max(0, monthlyRevenueBdt - totalPaidBdt);
    const officeExpensesBdt = businessExpenses.reduce((sum, e) => sum + e.amountBdt, 0);
    const netProfitLossBdt = totalCommission - officeExpensesBdt;

    const releasedShipments = businessShipments.filter((s) => s.stage === 'Released');
    const deliveredWeightKg = releasedShipments.reduce((sum, s) => sum + s.weightKg, 0);
    const totalWeightKg = businessShipments.reduce((sum, s) => sum + s.weightKg, 0);

    const demurrageAlerts = businessShipments.filter((s) => {
      const info = getDemurrageInfo(s);
      return info.alertLevel === 'Overdue' || info.alertLevel === 'Expiring';
    });

    return {
      monthlyRevenueBdt,
      totalReimbursable,
      totalCommission,
      totalDueBdt,
      officeExpensesBdt,
      netProfitLossBdt,
      deliveredWeightKg,
      totalWeightKg,
      releasedCount: releasedShipments.length,
      demurrageAlerts,
    };
  }, [businessClients, businessShipments, businessExpenses]);

  /* ---------------- Client CRM State & Handlers ---------------- */
  const [clientSearch, setClientSearch] = useState('');
  const [clientTypeFilter, setClientTypeFilter] = useState<'All' | ClientType>('All');
  const [isAddClientOpen, setIsAddClientOpen] = useState(false);
  const [ledgerClientId, setLedgerClientId] = useState<string | null>(null);
  const [paymentAmountInput, setPaymentAmountInput] = useState('');
  const [clientForm, setClientForm] = useState({
    name: '',
    companyBn: '',
    companyEn: '',
    phone: '',
    type: 'Importer' as ClientType,
    binNumber: '',
    goodsDescription: '',
  });

  const clientWeightMap = useMemo(() => {
    const map: Record<string, number> = {};
    businessClients.forEach((c) => {
      const liveShipmentKg = businessShipments
        .filter((s) => s.clientId === c.id)
        .reduce((sum, s) => sum + s.weightKg, 0);
      map[c.id] = liveShipmentKg + c.historicalWeightKg;
    });
    return map;
  }, [businessClients, businessShipments]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    return businessClients.filter((c) => {
      const matchesType = clientTypeFilter === 'All' || c.type === clientTypeFilter;
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.companyBn.toLowerCase().includes(q) ||
        c.companyEn.toLowerCase().includes(q) ||
        c.goodsDescription.toLowerCase().includes(q) ||
        c.phone.includes(q);
      return matchesType && matchesSearch;
    });
  }, [businessClients, clientSearch, clientTypeFilter]);

  const selectedLedgerClient = useMemo(
    () => businessClients.find((c) => c.id === ledgerClientId) || null,
    [businessClients, ledgerClientId]
  );

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientForm.companyEn.trim() || !clientForm.name.trim()) return;
    const newClient: ClientRecord = {
      id: `cl-${Date.now()}`,
      businessId: selectedBusinessId,
      name: clientForm.name.trim(),
      companyBn: clientForm.companyBn.trim() || clientForm.companyEn.trim(),
      companyEn: clientForm.companyEn.trim(),
      phone: clientForm.phone.trim() || '8801711000000',
      type: clientForm.type,
      binNumber: clientForm.binNumber.trim() || '001928374-0101',
      goodsDescription:
        clientForm.goodsDescription.trim() || 'বাণিজ্যিক আমদানি পণ্য (Commercial Cargo)',
      reimbursableCostBdt: 0,
      agencyCommissionBdt: 0,
      paidBdt: 0,
      historicalWeightKg: 0,
    };
    setData((prev) => ({ ...prev, clients: [newClient, ...prev.clients] }));
    setClientForm({
      name: '',
      companyBn: '',
      companyEn: '',
      phone: '',
      type: 'Importer',
      binNumber: '',
      goodsDescription: '',
    });
    setIsAddClientOpen(false);
    showToast(`${newClient.companyBn} CRM-এ যুক্ত হয়েছে (Client Added)`);
  };

  const handleRecordClientPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLedgerClient) return;
    const amt = Number(paymentAmountInput);
    if (!amt || amt <= 0) return;
    setData((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === selectedLedgerClient.id ? { ...c, paidBdt: c.paidBdt + amt } : c
      ),
    }));
    setPaymentAmountInput('');
    showToast(`${formatBdt(amt)} পেমেন্ট জমা হয়েছে (Payment Recorded)`);
  };

  /* ---------------- Shipment & Job File Tracker State & Handlers ---------------- */
  const [shipmentPortFilter, setShipmentPortFilter] = useState<'All' | PortName>('All');
  const [shipmentAlertOnly, setShipmentAlertOnly] = useState(false);
  const [shipmentSearch, setShipmentSearch] = useState('');
  const [isAddShipmentOpen, setIsAddShipmentOpen] = useState(false);
  const [activeShipmentId, setActiveShipmentId] = useState<string | null>(null);
  const [shipmentForm, setShipmentForm] = useState({
    clientId: '',
    lcOrIpNo: '',
    beNo: '',
    beDate: REFERENCE_TODAY,
    containerNo: '',
    containerSize: '40ft' as ShipmentRecord['containerSize'],
    port: 'Chittagong' as PortName,
    goodsDescription: '',
    weightKg: '',
    landingDate: '2026-12-14',
    freeDays: '4',
    jettySircar: JETTY_SIRCARS[0],
  });

  const filteredShipments = useMemo(() => {
    const q = shipmentSearch.trim().toLowerCase();
    return businessShipments.filter((s) => {
      const matchesPort = shipmentPortFilter === 'All' || s.port === shipmentPortFilter;
      const dInfo = getDemurrageInfo(s);
      const matchesAlert =
        !shipmentAlertOnly ||
        dInfo.alertLevel === 'Overdue' ||
        dInfo.alertLevel === 'Expiring';
      const matchesSearch =
        !q ||
        s.jobNo.toLowerCase().includes(q) ||
        s.lcOrIpNo.toLowerCase().includes(q) ||
        s.beNo.toLowerCase().includes(q) ||
        s.containerNo.toLowerCase().includes(q) ||
        s.clientCompany.toLowerCase().includes(q) ||
        s.jettySircar.toLowerCase().includes(q);
      return matchesPort && matchesAlert && matchesSearch;
    });
  }, [businessShipments, shipmentPortFilter, shipmentAlertOnly, shipmentSearch]);

  const activeShipment = useMemo(
    () => businessShipments.find((s) => s.id === activeShipmentId) || null,
    [businessShipments, activeShipmentId]
  );

  const handleCreateShipment = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedClient =
      businessClients.find((c) => c.id === shipmentForm.clientId) || businessClients[0];
    if (!matchedClient) return;

    const portPrefix =
      shipmentForm.port === 'Chittagong'
        ? 'CTG'
        : shipmentForm.port === 'Dhaka ICD'
          ? 'ICD'
          : 'BNP';
    const nextSeq = 1075 + data.shipments.length;
    const newJobNo = `CF-${portPrefix}-26-${nextSeq}`;
    const newShipment: ShipmentRecord = {
      id: `sh-${Date.now()}`,
      businessId: selectedBusinessId,
      jobNo: newJobNo,
      clientId: matchedClient.id,
      clientCompany: `${matchedClient.companyBn} (${matchedClient.companyEn.split(' ')[0]})`,
      lcOrIpNo: shipmentForm.lcOrIpNo.trim() || `LC-26-00${nextSeq}`,
      beNo: shipmentForm.beNo.trim() || `C-${2030000 + data.shipments.length}`,
      beDate: shipmentForm.beDate || REFERENCE_TODAY,
      containerNo: shipmentForm.containerNo.trim() || `MSKU-${4800000 + nextSeq}`,
      containerSize: shipmentForm.containerSize,
      port: shipmentForm.port,
      goodsDescription:
        shipmentForm.goodsDescription.trim() || matchedClient.goodsDescription,
      weightKg: Number(shipmentForm.weightKg) || 18500,
      landingDate: shipmentForm.landingDate || REFERENCE_TODAY,
      freeDays: Number(shipmentForm.freeDays) || 4,
      stage: 'Document Submitted',
      jettySircar: shipmentForm.jettySircar,
      jettyStatus: 'At Port Yard',
    };

    setData((prev) => ({
      ...prev,
      shipments: [newShipment, ...prev.shipments],
    }));
    setShipmentForm({
      ...shipmentForm,
      lcOrIpNo: '',
      beNo: '',
      containerNo: '',
      goodsDescription: '',
      weightKg: '',
    });
    setIsAddShipmentOpen(false);
    showToast(`নতুন জব ফাইল ${newJobNo} তৈরি হয়েছে (Job File Created)`);
  };

  const handleUpdateShipmentField = (
    shipmentId: string,
    patch: Partial<ShipmentRecord>,
    toastMsg: string
  ) => {
    setData((prev) => ({
      ...prev,
      shipments: prev.shipments.map((s) =>
        s.id === shipmentId ? { ...s, ...patch } : s
      ),
    }));
    showToast(toastMsg);
  };

  /* ---------------- Document Generator (PDF Printable) State ---------------- */
  const [docType, setDocType] = useState<DocumentTemplateType>('Commercial Invoice');
  const [docNumber, setDocNumber] = useState('DOC-2026-409');
  const [docDate, setDocDate] = useState(REFERENCE_TODAY);
  const [docShipmentId, setDocShipmentId] = useState<string>(
    INITIAL_SHIPMENTS[0].id
  );
  const [docReimbursablePort, setDocReimbursablePort] = useState('68000');
  const [docReimbursableDuty, setDocReimbursableDuty] = useState('145000');
  const [docTransportLabor, setDocTransportLabor] = useState('24000');
  const [docAgencyCommission, setDocAgencyCommission] = useState('65000');
  const [docPaidAmount, setDocPaidAmount] = useState('150000');
  const [docPaymentMethod, setDocPaymentMethod] = useState('BEFTN / A/C Payee Cheque');
  const [docRemarks, setDocRemarks] = useState(
    'দয়া করে নির্ধারিত সময়ের মধ্যে Free IT Solution C&F Services বরাবর বিল পরিশোধ করুন।'
  );

  const docShipment = useMemo(
    () =>
      businessShipments.find((s) => s.id === docShipmentId) ||
      businessShipments[0] ||
      data.shipments[0],
    [businessShipments, docShipmentId, data.shipments]
  );

  const docClient = useMemo(
    () =>
      data.clients.find((c) => c.id === docShipment?.clientId) ||
      businessClients[0] ||
      data.clients[0],
    [data.clients, businessClients, docShipment]
  );

  const docItems = useMemo(() => {
    if (docType === 'Delivery Challan (DO)') {
      return [
        { label: 'বন্দর হ্যান্ডলিং ও লোডিং (Port Handling & Loading)', amount: Number(docTransportLabor) || 0 },
        { label: 'গেট পাস ও স্ক্যানিং ফি (Gate Pass & Escort)', amount: Number(docReimbursablePort) || 0 },
      ];
    }
    if (docType === 'Money Receipt') {
      return [
        {
          label: `প্রাপ্ত অর্থ — ${docPaymentMethod} (Payment Received against ${docShipment?.jobNo || ''})`,
          amount: Number(docPaidAmount) || 0,
        },
      ];
    }
    return [
      {
        label: 'বন্দর ও টার্মিনাল চার্জ — রিইম্বার্সেবল (Port & Terminal Charges)',
        amount: Number(docReimbursablePort) || 0,
      },
      {
        label: 'কাস্টমস শুল্ক ও সরকারি ফি — রিইম্বার্সেবল (Customs Duty & Govt Fees)',
        amount: Number(docReimbursableDuty) || 0,
      },
      {
        label: 'লেবার, আনলোডিং ও পরিবহন (Labor & Local Transport)',
        amount: Number(docTransportLabor) || 0,
      },
      {
        label: 'সিএন্ডএফ এজেন্সি কমিশন (C&F Agency Commission)',
        amount: Number(docAgencyCommission) || 0,
      },
    ];
  }, [
    docType,
    docReimbursablePort,
    docReimbursableDuty,
    docTransportLabor,
    docAgencyCommission,
    docPaidAmount,
    docPaymentMethod,
    docShipment,
  ]);

  const docTotal = useMemo(
    () => docItems.reduce((s, item) => s + item.amount, 0),
    [docItems]
  );

  /* ---------------- Demurrage & Port Calculator State ---------------- */
  const [calcPort, setCalcPort] = useState<PortName>('Chittagong');
  const [calcUnit, setCalcUnit] = useState<'20ft' | '40ft' | 'LCL_Kg'>('40ft');
  const [calcQty, setCalcQty] = useState('1');
  const [calcLandingDate, setCalcLandingDate] = useState('2026-12-08');
  const [calcDeliveryDate, setCalcDeliveryDate] = useState('2026-12-17');
  const [calcFreeDays, setCalcFreeDays] = useState('4');
  const [calcUsdRate, setCalcUsdRate] = useState('122');

  const demurrageCalculation = useMemo(() => {
    const totalDays = Math.max(1, daysBetween(calcLandingDate, calcDeliveryDate));
    const freeDays = Math.max(0, Number(calcFreeDays) || 0);
    const chargeableDays = Math.max(0, totalDays - freeDays);
    const qty = Math.max(1, Number(calcQty) || 1);
    const usdRate = Math.max(80, Number(calcUsdRate) || 122);

    // Realistic Bangladesh Port Store Rent Slabs (USD/day per container or BDT/100kg for LCL)
    let slab1Days = Math.min(chargeableDays, 7);
    let slab2Days = Math.min(Math.max(0, chargeableDays - 7), 7);
    let slab3Days = Math.max(0, chargeableDays - 14);

    let slab1RateUsd = calcUnit === '40ft' ? 12 : calcUnit === '20ft' ? 6 : 1.8;
    let slab2RateUsd = calcUnit === '40ft' ? 24 : calcUnit === '20ft' ? 12 : 3.2;
    let slab3RateUsd = calcUnit === '40ft' ? 48 : calcUnit === '20ft' ? 24 : 5.5;

    if (calcPort === 'Benapole') {
      slab1RateUsd *= 0.65;
      slab2RateUsd *= 0.65;
      slab3RateUsd *= 0.65;
    } else if (calcPort === 'Dhaka ICD') {
      slab1RateUsd *= 1.1;
      slab2RateUsd *= 1.1;
      slab3RateUsd *= 1.1;
    }

    const unitMultiplier = calcUnit === 'LCL_Kg' ? Math.max(1, qty / 1000) : qty;
    const rentUsd =
      (slab1Days * slab1RateUsd + slab2Days * slab2RateUsd + slab3Days * slab3RateUsd) *
      unitMultiplier;
    const wharfageHandlingBdt =
      calcUnit === 'LCL_Kg' ? qty * 1.4 : qty * (calcUnit === '40ft' ? 16500 : 10500);
    const rentBdt = Math.round(rentUsd * usdRate);
    const totalEstimatedBdt = rentBdt + Math.round(wharfageHandlingBdt);

    return {
      totalDays,
      freeDays,
      chargeableDays,
      slab1Days,
      slab2Days,
      slab3Days,
      rentUsd,
      rentBdt,
      wharfageHandlingBdt,
      totalEstimatedBdt,
    };
  }, [calcPort, calcUnit, calcQty, calcLandingDate, calcDeliveryDate, calcFreeDays, calcUsdRate]);

  /* ---------------- Follow-up & WhatsApp State ---------------- */
  const [followUpFilter, setFollowUpFilter] = useState<'All' | FollowUpStatus>('All');
  const [isAddFollowUpOpen, setIsAddFollowUpOpen] = useState(false);
  const [waTemplateMode, setWaTemplateMode] = useState<
    'demurrage' | 'payment' | 'customs'
  >('demurrage');
  const [followUpForm, setFollowUpForm] = useState({
    title: '',
    clientId: '',
    jobNo: '',
    port: 'Chittagong' as PortName | 'Head Office',
    dueDate: '2026-12-18',
    dueTime: '11:00 AM',
    priority: 'Urgent' as FollowUpPriority,
    notes: '',
  });

  const filteredFollowUps = useMemo(
    () =>
      businessFollowUps.filter(
        (f) => followUpFilter === 'All' || f.status === followUpFilter
      ),
    [businessFollowUps, followUpFilter]
  );

  const handleToggleFollowUp = (id: string) => {
    setData((prev) => ({
      ...prev,
      followUps: prev.followUps.map((f) =>
        f.id === id
          ? { ...f, status: f.status === 'Completed' ? 'Pending' : 'Completed' }
          : f
      ),
    }));
  };

  const handleCreateFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpForm.title.trim()) return;
    const cl =
      businessClients.find((c) => c.id === followUpForm.clientId) || businessClients[0];
    const newItem: FollowUpRecord = {
      id: `fu-${Date.now()}`,
      businessId: selectedBusinessId,
      title: followUpForm.title.trim(),
      clientId: cl?.id || 'cl-1',
      clientName: cl ? `${cl.companyBn} (${cl.companyEn.split(' ')[0]})` : 'Client',
      phone: cl?.phone || '8801711000000',
      jobNo: followUpForm.jobNo.trim() || businessShipments[0]?.jobNo || 'CF-26-001',
      port: followUpForm.port,
      dueDate: followUpForm.dueDate,
      dueTime: followUpForm.dueTime,
      priority: followUpForm.priority,
      status: 'Pending',
      notes: followUpForm.notes.trim() || 'নিয়মিত কাস্টমস ও ক্লায়েন্ট ফলো-আপ।',
    };
    setData((prev) => ({ ...prev, followUps: [newItem, ...prev.followUps] }));
    setFollowUpForm({ ...followUpForm, title: '', notes: '' });
    setIsAddFollowUpOpen(false);
    showToast('নতুন ফলো-আপ যোগ হয়েছে (Follow-up Added)');
  };

  /* ---------------- Office Expenses State ---------------- */
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState<'All' | ExpenseCategory>('All');
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    date: REFERENCE_TODAY,
    category: 'Port & Jetty' as ExpenseCategory,
    description: '',
    paidBy: 'কামাল হোসেন',
    method: 'Cash' as ExpenseRecord['method'],
    amountBdt: '',
  });

  const filteredExpenses = useMemo(
    () =>
      businessExpenses.filter(
        (ex) => expenseCategoryFilter === 'All' || ex.category === expenseCategoryFilter
      ),
    [businessExpenses, expenseCategoryFilter]
  );

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expenseForm.amountBdt);
    if (!expenseForm.description.trim() || !amt || amt <= 0) return;
    const newExp: ExpenseRecord = {
      id: `ex-${Date.now()}`,
      businessId: selectedBusinessId,
      voucherNo: `VCH-26-${820 + data.expenses.length}`,
      date: expenseForm.date || REFERENCE_TODAY,
      category: expenseForm.category,
      description: expenseForm.description.trim(),
      paidBy: expenseForm.paidBy.trim() || 'অফিস অ্যাকাউন্টস',
      method: expenseForm.method,
      amountBdt: amt,
    };
    setData((prev) => ({ ...prev, expenses: [newExp, ...prev.expenses] }));
    setExpenseForm({ ...expenseForm, description: '', amountBdt: '' });
    setIsAddExpenseOpen(false);
    showToast(`ভাউচার ${newExp.voucherNo} সংরক্ষণ হয়েছে (Expense Saved)`);
  };

  const handleResetDemoData = () => {
    const fresh: AppPersistedData = {
      clients: INITIAL_CLIENTS,
      shipments: INITIAL_SHIPMENTS,
      followUps: INITIAL_FOLLOWUPS,
      expenses: INITIAL_EXPENSES,
    };
    setData(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    showToast('ডেমো ডেটা পুনরায় সেট করা হয়েছে (Demo Data Restored)');
  };

  /* ---------------- Navigation Config ---------------- */
  const navItems: Array<{
    id: NavSection;
    labelBn: string;
    labelEn: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
  }> = [
    { id: 'dashboard', labelBn: 'ড্যাশবোর্ড', labelEn: 'Dashboard', icon: LayoutDashboard },
    { id: 'clients', labelBn: 'ক্লায়েন্ট সিআরএম ও লেজার', labelEn: 'Client CRM', icon: Users },
    {
      id: 'shipments',
      labelBn: 'শিপমেন্ট ও জব ট্র্যাকার',
      labelEn: 'Job Tracker',
      icon: Ship,
      badgeCount: metrics.demurrageAlerts.length,
    },
    { id: 'documents', labelBn: 'ডকুমেন্ট জেনারেটর', labelEn: 'PDF Docs', icon: FileText },
    {
      id: 'calculator',
      labelBn: 'ডেমারেজ ও পোর্ট ক্যালকুলেটর',
      labelEn: 'Demurrage Calc',
      icon: Calculator,
    },
    {
      id: 'followups',
      labelBn: 'ফলো-আপ ও হোয়াটসঅ্যাপ',
      labelEn: 'Follow-up & WA',
      icon: CalendarClock,
      badgeCount: businessFollowUps.filter((f) => f.status !== 'Completed').length,
    },
    { id: 'expenses', labelBn: 'অফিস খরচ', labelEn: 'Office Expenses', icon: Wallet },
  ];

  const currentNav = navItems.find((n) => n.id === activeSection) || navItems[0];

  /* ============================================================================
   * 6. RENDER UI
   * ============================================================================ */

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[276px] lg:flex-col bg-slate-900 text-slate-100 border-r border-slate-800 no-print">
        <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white">
            <Anchor className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-white">
              Free IT Solution
            </p>
            <p className="truncate text-[11px] text-slate-400">
              C&amp;F Agent Intelligence Platform
            </p>
          </div>
        </div>

        <nav aria-label="Sidebar Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`group flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors min-h-[44px] ${
                  isActive
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span className="truncate text-xs font-medium">
                    {item.labelBn}{' '}
                    <span className={isActive ? 'text-teal-100' : 'text-slate-400'}>
                      ({item.labelEn})
                    </span>
                  </span>
                </span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span
                    className={`shrink-0 font-mono text-xs tabular-nums ${
                      isActive ? 'text-teal-100' : 'text-amber-400'
                    }`}
                  >
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 px-4 py-4 space-y-3">
          <div className="text-[11px] text-slate-400 space-y-0.5">
            <p className="font-medium text-slate-200 truncate">{activeBusiness.ainLicense}</p>
            <p className="font-mono truncate text-slate-400">{firestorePaths.businessDoc}</p>
          </div>
          <button
            type="button"
            onClick={handleResetDemoData}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors min-h-[40px]"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>ডেমো ডেটা রিসেট (Reset Demo)</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {isMobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setIsMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-[285px] max-w-[85vw] flex-col bg-slate-900 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white">
                  <Anchor className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">Free IT Solution</p>
                  <p className="truncate text-[11px] text-slate-400">C&amp;F Platform</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(false)}
                aria-label="মেনু বন্ধ করুন (Close menu)"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setIsMobileNavOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left min-h-[44px] ${
                      isActive
                        ? 'bg-teal-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate text-xs font-medium">
                        {item.labelBn} ({item.labelEn})
                      </span>
                    </span>
                    {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                      <span className="font-mono text-xs tabular-nums">{item.badgeCount}</span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="lg:pl-[276px] flex min-h-screen flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 py-2.5 sm:px-6 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(true)}
              aria-label="মেনু খুলুন (Open navigation)"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm sm:text-base font-semibold text-slate-900">
                {currentNav.labelBn}{' '}
                <span className="font-normal text-slate-500">({currentNav.labelEn})</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Business Selector (businesses/{businessId}) */}
            <div className="hidden md:flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <Building2 className="h-4 w-4 text-teal-700 shrink-0" />
              <select
                aria-label="ব্যবসা শাখা নির্বাচন (Business Selector)"
                value={selectedBusinessId}
                onChange={(e) => {
                  setSelectedBusinessId(e.target.value);
                  showToast(`শাখা পরিবর্তন: businesses/${e.target.value}`);
                }}
                className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none max-w-[210px] truncate"
              >
                {BUSINESS_WORKSPACES.map((b) => (
                  <option key={b.businessId} value={b.businessId}>
                    {b.nameBn} ({b.businessId})
                  </option>
                ))}
              </select>
            </div>

            {/* Owner Profile & Firebase Auth Modal Trigger */}
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50 transition-colors min-h-[40px] whitespace-nowrap shrink-0"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white shrink-0">
                {authState.isAuthenticated && authState.user
                  ? authState.user.photoInitials
                  : 'IN'}
              </span>
              <span className="hidden sm:block text-left">
                <span className="block text-xs font-semibold text-slate-900 leading-tight">
                  {authState.isAuthenticated && authState.user
                    ? authState.user.displayName
                    : 'সাইন ইন করুন (Sign In)'}
                </span>
                <span className="block text-[10px] text-slate-500 leading-tight">
                  {authState.isAuthenticated && authState.user
                    ? `${authState.user.role} · Firebase Auth`
                    : 'Firebase Auth Placeholder'}
                </span>
              </span>
            </button>
          </div>
        </header>

        {/* Mobile Business Selector Strip */}
        <div className="border-b border-slate-200 bg-white px-4 py-2 md:hidden no-print">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-teal-700 shrink-0" />
            <select
              aria-label="ব্যবসা শাখা নির্বাচন (Mobile Business Selector)"
              value={selectedBusinessId}
              onChange={(e) => {
                setSelectedBusinessId(e.target.value);
                showToast(`শাখা পরিবর্তন: businesses/${e.target.value}`);
              }}
              className="w-full rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              {BUSINESS_WORKSPACES.map((b) => (
                <option key={b.businessId} value={b.businessId}>
                  {b.nameBn} — businesses/{b.businessId}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1380px] w-full mx-auto">
          {/* ===================== 1. DASHBOARD ===================== */}
          {activeSection === 'dashboard' && (
            <div className="space-y-6">
              {/* Quick Actions Bar */}
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {activeBusiness.nameBn} ({activeBusiness.nameEn})
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    দ্রুত কার্যক্রম (Quick Actions) · Firestore:{' '}
                    <span className="font-mono text-slate-700">{firestorePaths.businessDoc}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('shipments');
                      setIsAddShipmentOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap min-h-[40px]"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                    <span>নতুন জব এন্ট্রি (New Job Entry)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDocType('Commercial Invoice');
                      setActiveSection('documents');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap min-h-[40px]"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0" />
                    <span>নতুন ইনভয়েস (New Invoice)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('followups')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap min-h-[40px]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    <span>হোয়াটসঅ্যাপ ফলো-আপ (WhatsApp Follow-up)</span>
                  </button>
                </div>
              </div>

              {/* 5 Dashboard Stat Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">
                    মাসিক আয় (Monthly Revenue)
                  </p>
                  <p className="mt-2 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {formatBdt(metrics.monthlyRevenueBdt)}
                  </p>
                  <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    কমিশন: <span className="font-mono text-slate-800 tabular-nums">{formatBdt(metrics.totalCommission)}</span>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">
                    ডেলিভারি ওজন (Delivered Weight)
                  </p>
                  <p className="mt-2 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {formatKg(metrics.deliveredWeightKg)}
                  </p>
                  <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-teal-700 font-medium">
                    খালাস সম্পন্ন {metrics.releasedCount} ফাইল · মোট {formatKg(metrics.totalWeightKg)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">
                    সক্রিয় ডেমারেজ সতর্কতা (Demurrage Alerts)
                  </p>
                  <p
                    className={`mt-2 font-mono text-xl font-bold tabular-nums ${
                      metrics.demurrageAlerts.length > 0 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {metrics.demurrageAlerts.length} টি কন্টেইনার
                  </p>
                  <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-600 flex items-center justify-between">
                    <span>ফ্রি-টাইম শেষ / আসন্ন</span>
                    <button
                      type="button"
                      onClick={() => {
                        setShipmentAlertOnly(true);
                        setActiveSection('shipments');
                      }}
                      className="font-semibold text-teal-700 hover:underline"
                    >
                      দেখুন →
                    </button>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">
                    মোট বকেয়া (Total Due)
                  </p>
                  <p className="mt-2 font-mono text-xl font-bold text-amber-700 tabular-nums">
                    {formatBdt(metrics.totalDueBdt)}
                  </p>
                  <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    ক্লায়েন্ট সংখ্যা: {businessClients.length} জন
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 sm:col-span-2 lg:col-span-2 xl:col-span-1">
                  <p className="text-xs font-medium text-slate-500">
                    লাভ / ক্ষতি (Profit / Loss)
                  </p>
                  <p
                    className={`mt-2 font-mono text-xl font-bold tabular-nums ${
                      metrics.netProfitLossBdt >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {metrics.netProfitLossBdt >= 0
                      ? `+${formatBdt(metrics.netProfitLossBdt)}`
                      : formatBdt(metrics.netProfitLossBdt)}
                  </p>
                  <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] flex items-center gap-1">
                    {metrics.netProfitLossBdt >= 0 ? (
                      <TrendingUp className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5 text-rose-700 shrink-0" />
                    )}
                    <span className="text-slate-600">
                      অফিস ব্যয়: <span className="font-mono tabular-nums">{formatBdt(metrics.officeExpensesBdt)}</span>
                    </span>
                  </p>
                </div>
              </div>

              {/* Chart + Demurrage Watchlist */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        মাসিক বিলিং বনাম বন্দর ও অফিস ব্যয় (Revenue vs Outflow)
                      </h2>
                      <p className="text-xs text-slate-500">
                        রিইম্বার্সেবল খরচ ও সিএন্ডএফ কমিশন বনাম মোট ব্যয়ের ৬ মাসের চিত্র
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block h-2.5 w-2.5 bg-teal-600" />
                        আয় (Revenue)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block h-2.5 w-2.5 bg-slate-300" />
                        ব্যয় (Outflow)
                      </span>
                    </div>
                  </div>
                  <div className="mt-6 grid grid-cols-6 gap-2 sm:gap-4 items-end h-52 pt-4">
                    {[
                      ...MONTHLY_CHART_BASE,
                      {
                        month: 'ডিসেম্বর (Dec)',
                        revenue: metrics.monthlyRevenueBdt,
                        outflow: metrics.totalReimbursable + metrics.officeExpensesBdt,
                      },
                    ].map((pt) => {
                      const maxVal = Math.max(
                        2000000,
                        metrics.monthlyRevenueBdt,
                        metrics.totalReimbursable + metrics.officeExpensesBdt
                      );
                      const hRev = Math.max(10, Math.round((pt.revenue / maxVal) * 100));
                      const hOut = Math.max(10, Math.round((pt.outflow / maxVal) * 100));
                      return (
                        <div key={pt.month} className="flex flex-col items-center h-full justify-end">
                          <div className="flex items-end justify-center gap-1 sm:gap-1.5 flex-1 min-h-0">
                            <div
                              title={`আয়: ${formatBdt(pt.revenue)}`}
                              style={{ height: `${hRev}%` }}
                              className="w-3.5 sm:w-5 rounded-t bg-teal-600"
                            />
                            <div
                              title={`ব্যয়: ${formatBdt(pt.outflow)}`}
                              style={{ height: `${hOut}%` }}
                              className="w-3.5 sm:w-5 rounded-t bg-slate-300"
                            />
                          </div>
                          <p className="mt-3 text-[11px] font-medium text-slate-600 text-center truncate max-w-[78px]">
                            {pt.month}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Demurrage & Customs Alert List */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
                  <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <h2 className="text-base font-semibold text-slate-900">
                      ডেমারেজ ও জেটি সতর্কতা (Port Alerts)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('shipments')}
                      className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap"
                    >
                      সব ফাইল →
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 flex-1">
                    {businessShipments.slice(0, 5).map((sh) => {
                      const dInfo = getDemurrageInfo(sh);
                      return (
                        <div key={sh.id} className="px-5 py-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-900">
                              {sh.jobNo}
                            </span>
                            <span
                              className={`text-xs font-semibold ${
                                dInfo.alertLevel === 'Overdue'
                                  ? 'text-rose-700'
                                  : dInfo.alertLevel === 'Expiring'
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                              }`}
                            >
                              {dInfo.label}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 truncate">
                            {sh.clientCompany} · {sh.containerNo} ({sh.containerSize})
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {sh.jettySircar} · {JETTY_STATUS_LABELS[sh.jettyStatus]}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================== 2. CLIENT CRM & ADVANCED LEDGER ===================== */}
          {activeSection === 'clients' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    ক্লায়েন্ট সিআরএম ও ডুয়াল-ইউনিট লেজার (Client CRM &amp; Dual-Unit Ledger)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    বকেয়া টাকা (৳) ও পণ্য ওজন (Kg) · রিইম্বার্সেবল খরচ বনাম এজেন্সি কমিশন · সরাসরি হোয়াটসঅ্যাপ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddClientOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <Plus className="h-4 w-4" />
                  <span>নতুন ক্লায়েন্ট (Add Client)</span>
                </button>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {(['All', 'Importer', 'Exporter', 'Both'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setClientTypeFilter(t)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                        clientTypeFilter === t
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t === 'All'
                        ? 'সব (All)'
                        : t === 'Importer'
                          ? 'আমদানিকারক (Importer)'
                          : t === 'Exporter'
                            ? 'রপ্তানিকারক (Exporter)'
                            : 'উভয় (Both)'}
                    </button>
                  ))}
                </div>
                <div className="relative w-full lg:w-80">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    placeholder="নাম, কোম্পানি, পণ্য বা ফোন খুঁজুন..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:bg-white focus:outline-none min-h-[42px]"
                  />
                </div>
              </div>

              {/* Dual-Unit Ledger Table */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">ক্লায়েন্ট ও কোম্পানি (Client &amp; Company)</th>
                        <th className="px-4 py-3.5">পণ্যের বিবরণ (Goods)</th>
                        <th className="px-4 py-3.5 text-right">রিইম্বার্সেবল (Reimbursable)</th>
                        <th className="px-4 py-3.5 text-right">কমিশন (Commission)</th>
                        <th className="px-4 py-3.5 text-right">ভলিউম (Weight Kg)</th>
                        <th className="px-4 py-3.5 text-right">বকেয়া (Due ৳)</th>
                        <th className="px-5 py-3.5 text-right">অ্যাকশন / হোয়াটসঅ্যাপ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredClients.map((cl) => {
                        const totalBilled = cl.reimbursableCostBdt + cl.agencyCommissionBdt;
                        const dueBdt = Math.max(0, totalBilled - cl.paidBdt);
                        const weightKg = clientWeightMap[cl.id] || 0;
                        const waMessage = `আসসালামু আলাইকুম ${cl.name}, Free IT Solution C&F থেকে জানাচ্ছি—আপনার প্রতিষ্ঠান (${cl.companyEn}) এর মোট শিপমেন্ট ওজন ${formatKg(weightKg)} এবং বর্তমান বকেয়া ব্যালেন্স ${formatBdt(dueBdt)}। ধন্যবাদ।`;
                        return (
                          <tr key={cl.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-5 py-3.5">
                              <p className="font-semibold text-slate-900">{cl.companyBn}</p>
                              <p className="text-xs text-slate-500">
                                {cl.name} · <span className="font-mono">+{cl.phone}</span>
                              </p>
                            </td>
                            <td className="px-4 py-3.5 max-w-[230px]">
                              <p className="text-xs text-slate-700 truncate">{cl.goodsDescription}</p>
                              <p className="font-mono text-[11px] text-slate-400">
                                {cl.type} · BIN: {cl.binNumber}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                              {formatBdt(cl.reimbursableCostBdt)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-xs font-medium text-teal-700 tabular-nums whitespace-nowrap">
                              {formatBdt(cl.agencyCommissionBdt)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                              {formatKg(weightKg)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap">
                              <span className={dueBdt > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                                {formatBdt(dueBdt)}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setLedgerClientId(cl.id)}
                                  className="rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  লেজার (Ledger)
                                </button>
                                <a
                                  href={buildWhatsAppUrl(cl.phone, waMessage)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  <span>WhatsApp</span>
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredClients.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                            কোনো ক্লায়েন্ট পাওয়া যায়নি (No clients found)
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===================== 3. SHIPMENT & JOB FILE TRACKER ===================== */}
          {activeSection === 'shipments' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    শিপমেন্ট ও জব ফাইল ট্র্যাকার — কাস্টমস মডিউল (Shipment &amp; Job Tracker)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Job No, LC/IP, Bill of Entry (B/E), Container (20ft/40ft), ডেমারেজ ফ্রি-টাইম কাউন্টডাউন ও জেটি সরকার অ্যাসাইনমেন্ট
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddShipmentOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <Plus className="h-4 w-4" />
                  <span>নতুন জব এন্ট্রি (New Job Entry)</span>
                </button>
              </div>

              {/* Port & Demurrage Filter Bar */}
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {(['All', 'Chittagong', 'Dhaka ICD', 'Benapole'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setShipmentPortFilter(p)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                        shipmentPortFilter === p
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {p === 'All' ? 'সব বন্দর (All Ports)' : PORT_LABELS[p]}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => setShipmentAlertOnly((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[42px] ${
                      shipmentAlertOnly
                        ? 'border-rose-300 bg-rose-50 text-rose-800'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>ডেমারেজ অ্যালার্ট ({metrics.demurrageAlerts.length})</span>
                  </button>

                  <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={shipmentSearch}
                      onChange={(e) => setShipmentSearch(e.target.value)}
                      placeholder="Job No, LC, B/E, Container বা জেটি সরকার..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:bg-white focus:outline-none min-h-[42px]"
                    />
                  </div>
                </div>
              </div>

              {/* Shipments Table */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">জব ও এলসি/আইপি (Job &amp; LC/IP)</th>
                        <th className="px-4 py-3.5">বি/ই ও তারিখ (B/E No &amp; Date)</th>
                        <th className="px-4 py-3.5">কন্টেইনার ও বন্দর (Container &amp; Port)</th>
                        <th className="px-4 py-3.5">ফ্রি-টাইম ও ডেমারেজ (Free Time Alert)</th>
                        <th className="px-4 py-3.5">জেটি সরকার ও স্ট্যাটাস (Jetty Sircar)</th>
                        <th className="px-5 py-3.5 text-right">ম্যানেজ (Manage)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredShipments.map((sh) => {
                        const dInfo = getDemurrageInfo(sh);
                        return (
                          <tr key={sh.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-5 py-3.5 whitespace-nowrap">
                              <p className="font-mono text-xs font-bold text-slate-900">{sh.jobNo}</p>
                              <p className="text-xs text-slate-700 max-w-[200px] truncate">
                                {sh.clientCompany}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500">{sh.lcOrIpNo}</p>
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <p className="font-mono text-xs font-semibold text-slate-900">
                                B/E: {sh.beNo}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                                তারিখ: {sh.beDate}
                              </p>
                              <p className="text-[11px] font-medium text-teal-700">
                                {STAGE_LABELS[sh.stage]}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <p className="font-mono text-xs font-medium text-slate-900">
                                {sh.containerNo} ({sh.containerSize})
                              </p>
                              <p className="text-xs text-slate-600">{sh.port}</p>
                              <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                                {formatKg(sh.weightKg)}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <div
                                className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-semibold ${
                                  dInfo.alertLevel === 'Overdue'
                                    ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                    : dInfo.alertLevel === 'Expiring'
                                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                <AlertTriangle
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    dInfo.alertLevel === 'Overdue'
                                      ? 'text-rose-700'
                                      : dInfo.alertLevel === 'Expiring'
                                        ? 'text-amber-700'
                                        : 'text-emerald-700'
                                  }`}
                                />
                                <span>{dInfo.label}</span>
                              </div>
                              <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                                ল্যান্ডিং: {sh.landingDate} · ফ্রি: {sh.freeDays} দিন
                              </p>
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <p className="text-xs font-medium text-slate-900 flex items-center gap-1">
                                <UserCheck className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span>{sh.jettySircar}</span>
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {JETTY_STATUS_LABELS[sh.jettyStatus]}
                              </p>
                            </td>
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setActiveShipmentId(sh.id)}
                                className="rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-50"
                              >
                                আপডেট (Update)
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredShipments.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                            কোনো শিপমেন্ট ফাইল পাওয়া যায়নি (No matching shipments)
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===================== 4. DOCUMENT GENERATOR (PDF PRINTABLE) ===================== */}
          {activeSection === 'documents' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between no-print">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    ডকুমেন্ট জেনারেটর — প্রিন্ট ও পিডিএফ (Document Generator PDF)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    C&amp;F Quotation, Commercial Invoice, Delivery Challan (DO) এবং Money Receipt
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[40px]"
                  >
                    <Printer className="h-4 w-4" />
                    <span>প্রিন্ট করুন (Print)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!docShipment || !docClient) return;
                      generatePrintablePdfDownload({
                        docType,
                        docNumber,
                        issueDate: docDate,
                        businessName: `${activeBusiness.nameEn}`,
                        license: activeBusiness.ainLicense,
                        clientCompany: `${docClient.companyEn}`,
                        clientContact: `${docClient.name} (${docClient.phone})`,
                        jobNo: docShipment.jobNo,
                        lcNo: docShipment.lcOrIpNo,
                        beNo: docShipment.beNo,
                        containerNo: `${docShipment.containerNo} (${docShipment.containerSize})`,
                        port: docShipment.port,
                        weightKg: docShipment.weightKg,
                        items: docItems,
                        paidAmount: Number(docPaidAmount) || 0,
                        remarks: docRemarks,
                      });
                      showToast(`${docNumber}.pdf ডাউনলোড হয়েছে (PDF Downloaded)`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 min-h-[40px]"
                  >
                    <FileDown className="h-4 w-4" />
                    <span>PDF ডাউনলোড (Download PDF)</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Document Configuration Panel */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 xl:col-span-4 no-print">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      ডকুমেন্টের ধরন (Document Type)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          'C&F Quotation',
                          'Commercial Invoice',
                          'Delivery Challan (DO)',
                          'Money Receipt',
                        ] as DocumentTemplateType[]
                      ).map((tpl) => (
                        <button
                          key={tpl}
                          type="button"
                          onClick={() => setDocType(tpl)}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-medium text-left transition-colors ${
                            docType === tpl
                              ? 'border-teal-600 bg-teal-50 text-teal-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {tpl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        ডকুমেন্ট নং (Doc No)
                      </label>
                      <input
                        type="text"
                        value={docNumber}
                        onChange={(e) => setDocNumber(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        তারিখ (Date)
                      </label>
                      <input
                        type="date"
                        value={docDate}
                        onChange={(e) => setDocDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      সংযুক্ত জব ফাইল (Linked Job File)
                    </label>
                    <select
                      value={docShipment?.id || ''}
                      onChange={(e) => setDocShipmentId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
                    >
                      {data.shipments.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.jobNo} — {s.clientCompany}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        বন্দর চার্জ (Port ৳)
                      </label>
                      <input
                        type="number"
                        value={docReimbursablePort}
                        onChange={(e) => setDocReimbursablePort(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        শুল্ক / ডিউটি (Duty ৳)
                      </label>
                      <input
                        type="number"
                        value={docReimbursableDuty}
                        onChange={(e) => setDocReimbursableDuty(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        লেবার ও ট্রান্সপোর্ট (৳)
                      </label>
                      <input
                        type="number"
                        value={docTransportLabor}
                        onChange={(e) => setDocTransportLabor(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        এজেন্সি কমিশন (৳)
                      </label>
                      <input
                        type="number"
                        value={docAgencyCommission}
                        onChange={(e) => setDocAgencyCommission(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        পরিশোধ / প্রাপ্তি (Paid ৳)
                      </label>
                      <input
                        type="number"
                        value={docPaidAmount}
                        onChange={(e) => setDocPaidAmount(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        মাধ্যম (Payment Mode)
                      </label>
                      <input
                        type="text"
                        value={docPaymentMethod}
                        onChange={(e) => setDocPaymentMethod(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      মন্তব্য (Remarks)
                    </label>
                    <textarea
                      rows={2}
                      value={docRemarks}
                      onChange={(e) => setDocRemarks(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Printable A4-style Document Preview */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 xl:col-span-8 print-only-full">
                  <div className="flex flex-col gap-4 border-b border-slate-300 pb-5 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-lg font-bold text-slate-900">
                        Free IT Solution - C&amp;F Agent Intelligence Platform
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        {activeBusiness.nameBn} ({activeBusiness.nameEn}) · {activeBusiness.ainLicense}
                      </p>
                      <p className="text-xs text-slate-500">{activeBusiness.address}</p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-sm font-bold uppercase tracking-wide text-teal-800">
                        {docType}
                      </p>
                      <p className="font-mono text-sm font-semibold text-slate-900 mt-0.5">
                        {docNumber}
                      </p>
                      <p className="font-mono text-xs text-slate-500">Date: {docDate}</p>
                    </div>
                  </div>

                  {docClient && docShipment && (
                    <div className="grid grid-cols-1 gap-4 border-b border-slate-200 py-4 sm:grid-cols-2 text-xs">
                      <div className="space-y-1">
                        <p className="text-slate-500">গ্রাহক (Client Details):</p>
                        <p className="text-sm font-semibold text-slate-900">
                          {docClient.companyBn} ({docClient.companyEn})
                        </p>
                        <p className="text-slate-700">
                          {docClient.name} · +{docClient.phone}
                        </p>
                        <p className="font-mono text-slate-500">BIN: {docClient.binNumber}</p>
                      </div>
                      <div className="space-y-1 sm:text-right">
                        <p className="text-slate-500">শিপমেন্ট তথ্য (Shipment Reference):</p>
                        <p className="font-mono font-semibold text-slate-900">
                          Job: {docShipment.jobNo} · Port: {docShipment.port}
                        </p>
                        <p className="font-mono text-slate-700">
                          LC/IP: {docShipment.lcOrIpNo} · B/E: {docShipment.beNo}
                        </p>
                        <p className="font-mono text-slate-600">
                          Container: {docShipment.containerNo} ({docShipment.containerSize}) ·{' '}
                          {formatKg(docShipment.weightKg)}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="my-5 overflow-x-auto">
                    <table className="w-full text-left text-sm border border-slate-200">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                        <tr>
                          <th className="py-2.5 px-4">ক্রমিক</th>
                          <th className="py-2.5 px-4">খাতের বিবরণ (Description)</th>
                          <th className="py-2.5 px-4 text-right">পরিমাণ (Amount ৳)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {docItems.map((item, idx) => (
                          <tr key={item.label}>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500">
                              0{idx + 1}
                            </td>
                            <td className="py-3 px-4 text-slate-800">{item.label}</td>
                            <td className="py-3 px-4 text-right font-mono font-medium text-slate-900 tabular-nums">
                              {formatBdt(item.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-col items-end space-y-1.5 text-sm border-t border-slate-200 pt-4">
                    <div className="flex w-full max-w-xs justify-between">
                      <span className="text-slate-600">সর্বমোট (Total):</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {formatBdt(docTotal)}
                      </span>
                    </div>
                    {docType !== 'Money Receipt' && docType !== 'Delivery Challan (DO)' && (
                      <>
                        <div className="flex w-full max-w-xs justify-between">
                          <span className="text-slate-600">পরিশোধিত (Paid):</span>
                          <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                            {formatBdt(Number(docPaidAmount) || 0)}
                          </span>
                        </div>
                        <div className="flex w-full max-w-xs justify-between border-t border-slate-200 pt-1.5">
                          <span className="font-semibold text-slate-900">বকেয়া (Balance Due):</span>
                          <span className="font-mono font-bold text-amber-700 tabular-nums">
                            {formatBdt(Math.max(0, docTotal - (Number(docPaidAmount) || 0)))}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <p className="mt-6 text-xs text-slate-600 border-t border-slate-100 pt-4">
                    <strong>নোট (Remarks):</strong> {docRemarks}
                  </p>

                  <div className="mt-12 grid grid-cols-2 gap-8 pt-6 text-xs text-slate-600">
                    <div>
                      <div className="w-44 border-t border-slate-400 pt-1.5">
                        গ্রাহকের স্বাক্ষর (Client Signature)
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <div className="w-52 border-t border-slate-400 pt-1.5 text-right">
                        অনুমোদিত স্বাক্ষর (Authorized C&amp;F Sign)
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================== 5. DEMURRAGE & PORT CALCULATOR ===================== */}
          {activeSection === 'calculator' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  ডেমারেজ ও পোর্ট চার্জ ক্যালকুলেটর (Demurrage &amp; Port Calculator)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  চট্টগ্রাম বন্দর, ঢাকা আইসিডি ও বেনাপোল স্থলবন্দরের ফ্রি-টাইম পরবর্তী স্টোর রেন্ট এবং হ্যান্ডলিং আনুমানিক হিসাব
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 lg:col-span-5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      বন্দর নির্বাচন করুন (Port Name)
                    </label>
                    <select
                      value={calcPort}
                      onChange={(e) => {
                        const p = e.target.value as PortName;
                        setCalcPort(p);
                        setCalcFreeDays(p === 'Chittagong' ? '4' : p === 'Benapole' ? '5' : '7');
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                    >
                      <option value="Chittagong">চট্টগ্রাম বন্দর (Chittagong Port)</option>
                      <option value="Dhaka ICD">ঢাকা আইসিডি (Dhaka ICD)</option>
                      <option value="Benapole">বেনাপোল স্থলবন্দর (Benapole Land Port)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        কার্গো / কন্টেইনার (Unit)
                      </label>
                      <select
                        value={calcUnit}
                        onChange={(e) =>
                          setCalcUnit(e.target.value as '20ft' | '40ft' | 'LCL_Kg')
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                      >
                        <option value="20ft">20ft Container</option>
                        <option value="40ft">40ft Container</option>
                        <option value="LCL_Kg">LCL / Loose (Kg)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {calcUnit === 'LCL_Kg' ? 'ওজন (Weight Kg)' : 'কন্টেইনার সংখ্যা (Qty)'}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={calcQty}
                        onChange={(e) => setCalcQty(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        ল্যান্ডিং তারিখ (Landing Date)
                      </label>
                      <input
                        type="date"
                        value={calcLandingDate}
                        onChange={(e) => setCalcLandingDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        খালাস তারিখ (Delivery Date)
                      </label>
                      <input
                        type="date"
                        value={calcDeliveryDate}
                        onChange={(e) => setCalcDeliveryDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        ফ্রি-টাইম দিন (Free Days)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={calcFreeDays}
                        onChange={(e) => setCalcFreeDays(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        ডলার রেট (1 USD = ৳)
                      </label>
                      <input
                        type="number"
                        min="80"
                        value={calcUsdRate}
                        onChange={(e) => setCalcUsdRate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Result Panel */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between lg:col-span-7 space-y-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                      <div>
                        <p className="text-xs text-slate-500">
                          আনুমানিক বন্দর ও ডেমারেজ বিল ({PORT_LABELS[calcPort]})
                        </p>
                        <p className="mt-1 font-mono text-3xl font-bold text-slate-900 tabular-nums">
                          {formatBdt(demurrageCalculation.totalEstimatedBdt)}
                        </p>
                      </div>
                      <span
                        className={`rounded px-3 py-1.5 text-xs font-semibold ${
                          demurrageCalculation.chargeableDays > 0
                            ? 'bg-rose-50 text-rose-800 border border-rose-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {demurrageCalculation.chargeableDays > 0
                          ? `ডেমারেজ প্রযোজ্য (${demurrageCalculation.chargeableDays} দিন)`
                          : 'ফ্রি-টাইমের মধ্যে (No Demurrage)'}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-4 border-b border-slate-100 pb-5 text-sm">
                      <div>
                        <p className="text-xs text-slate-500">মোট অবস্থান (Total Days)</p>
                        <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                          {demurrageCalculation.totalDays} দিন
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">ফ্রি দিন (Free Days)</p>
                        <p className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
                          {demurrageCalculation.freeDays} দিন
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">চার্জযোগ্য (Chargeable)</p>
                        <p className="font-mono text-lg font-bold text-rose-700 tabular-nums">
                          {demurrageCalculation.chargeableDays} দিন
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-600">
                          পোর্ট স্টোর রেন্ট / ডেমারেজ (Slabs: {demurrageCalculation.slab1Days}d /{' '}
                          {demurrageCalculation.slab2Days}d / {demurrageCalculation.slab3Days}d)
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          ${demurrageCalculation.rentUsd.toFixed(2)} ({formatBdt(demurrageCalculation.rentBdt)})
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">
                          টার্মিনাল হ্যান্ডলিং ও ওয়ার্ফেজ (Wharfage &amp; Lift)
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatBdt(demurrageCalculation.wharfageHandlingBdt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <p className="text-xs text-slate-500">
                      এই হিসাব সরাসরি কোটেশন / ইনভয়েসে যুক্ত করতে পারেন।
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setDocType('C&F Quotation');
                        setDocReimbursablePort(String(demurrageCalculation.totalEstimatedBdt));
                        setActiveSection('documents');
                        showToast('হিসাবটি C&F Quotation-এ স্থানান্তরিত হয়েছে');
                      }}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                    >
                      কোটেশনে যুক্ত করুন (Apply to Quotation) →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================== 6. FOLLOW-UP & WHATSAPP ===================== */}
          {activeSection === 'followups' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    ফলো-আপ ও হোয়াটসঅ্যাপ অটো-মেসেজ (Follow-up &amp; WhatsApp)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    কাস্টমস শুনানি, জেটি পরীক্ষা ও ক্লায়েন্ট পেমেন্ট ফলো-আপ — সরাসরি wa.me লিংকসহ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddFollowUpOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <Plus className="h-4 w-4" />
                  <span>নতুন ফলো-আপ (New Task)</span>
                </button>
              </div>

              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {(['All', 'Pending', 'In Progress', 'Completed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setFollowUpFilter(st)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                        followUpFilter === st
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st === 'All' ? 'সবগুলো (All)' : st}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500 whitespace-nowrap">WhatsApp টেমপ্লেট:</span>
                  <select
                    value={waTemplateMode}
                    onChange={(e) =>
                      setWaTemplateMode(e.target.value as 'demurrage' | 'payment' | 'customs')
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800"
                  >
                    <option value="demurrage">ডেমারেজ সতর্কতা (Free-Time Alert)</option>
                    <option value="payment">বকেয়া বিল রিমাইন্ডার (Payment Due)</option>
                    <option value="customs">কাস্টমস আপডেট (Customs Update)</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
                {filteredFollowUps.map((item) => {
                  const isDone = item.status === 'Completed';
                  const waText =
                    waTemplateMode === 'demurrage'
                      ? `আসসালামু আলাইকুম ${item.clientName}, ফাইল নং ${item.jobNo} (${item.port}) এর কন্টেইনার ফ্রি-টাইম শেষের পথে। দ্রুত শুল্ক ও ডেলিভারি প্রক্রিয়ার জন্য যোগাযোগ করুন — Free IT Solution C&F।`
                      : waTemplateMode === 'payment'
                        ? `আসসালামু আলাইকুম ${item.clientName}, ফাইল নং ${item.jobNo} এর বিল পরিশোধের বিষয়ে ফলো-আপ করছি — Free IT Solution C&F।`
                        : `আসসালামু আলাইকুম ${item.clientName}, ফাইল নং ${item.jobNo} (${item.port}) এর বর্তমান কাস্টমস আপডেট: ${item.title} — Free IT Solution C&F।`;

                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between ${
                        isDone ? 'bg-slate-50/60' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleToggleFollowUp(item.id)}
                          aria-label="Toggle status"
                          className="mt-0.5 shrink-0 text-slate-400 hover:text-teal-700"
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          ) : item.status === 'In Progress' ? (
                            <Clock className="h-5 w-5 text-amber-600" />
                          ) : (
                            <Circle className="h-5 w-5 text-slate-300" />
                          )}
                        </button>
                        <div className="min-w-0 space-y-1">
                          <p
                            className={`text-sm font-semibold ${
                              isDone ? 'line-through text-slate-400' : 'text-slate-900'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-600">
                            {item.clientName} · <span className="font-mono">{item.jobNo}</span> ·{' '}
                            {item.port}
                          </p>
                          <p className="text-xs text-slate-500">{item.notes}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 shrink-0 pl-8 sm:pl-0">
                        <div className="text-xs sm:text-right">
                          <p
                            className={`font-semibold ${
                              item.priority === 'Urgent' && !isDone
                                ? 'text-rose-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {item.priority === 'Urgent' ? 'জরুরি (Urgent)' : 'সাধারণ (Normal)'}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                            {item.dueDate} · {item.dueTime}
                          </p>
                        </div>
                        <a
                          href={buildWhatsAppUrl(item.phone, waText)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Send WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
                {filteredFollowUps.length === 0 && (
                  <div className="px-5 py-10 text-center text-sm text-slate-500">
                    কোনো ফলো-আপ পাওয়া যায়নি (No follow-ups)
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===================== 7. OFFICE EXPENSES ===================== */}
          {activeSection === 'expenses' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    অফিস ও জেটি খরচ (Office Expenses)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    মোট ব্যয় ({activeBusiness.nameBn}):{' '}
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatBdt(metrics.officeExpensesBdt)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddExpenseOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <Plus className="h-4 w-4" />
                  <span>নতুন খরচ যোগ (Add Expense)</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-4">
                <select
                  aria-label="খরচের খাত (Expense Category)"
                  value={expenseCategoryFilter}
                  onChange={(e) =>
                    setExpenseCategoryFilter(e.target.value as 'All' | ExpenseCategory)
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 min-h-[40px]"
                >
                  <option value="All">সব খাত (All Categories)</option>
                  {Object.entries(EXPENSE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">ভাউচার ও তারিখ (Voucher)</th>
                        <th className="px-4 py-3.5">খাত (Category)</th>
                        <th className="px-4 py-3.5">বিবরণ (Description)</th>
                        <th className="px-4 py-3.5">প্রদানকারী ও মাধ্যম</th>
                        <th className="px-5 py-3.5 text-right">পরিমাণ (Amount ৳)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredExpenses.map((ex) => (
                        <tr key={ex.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <p className="font-mono text-xs font-semibold text-slate-900">
                              {ex.voucherNo}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {ex.date}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-medium text-slate-700 whitespace-nowrap">
                            {EXPENSE_LABELS[ex.category]}
                          </td>
                          <td className="px-4 py-3.5 text-slate-800">{ex.description}</td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <p className="text-xs font-medium text-slate-800">{ex.paidBy}</p>
                            <p className="text-[11px] text-slate-500">{ex.method}</p>
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatBdt(ex.amountBdt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8 text-xs text-slate-500 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between no-print">
          <span>Free IT Solution - C&amp;F Agent Intelligence Platform</span>
          <span>চট্টগ্রাম (Chittagong) · ঢাকা আইসিডি (Dhaka ICD) · বেনাপোল (Benapole)</span>
        </footer>
      </div>

      {/* ========================================================================
       * MODALS: CLIENT LEDGER, SHIPMENT UPDATE, ADD FORMS, FIREBASE AUTH
       * ======================================================================== */}

      {/* Client Dual-Unit Ledger Modal */}
      {selectedLedgerClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {selectedLedgerClient.companyBn} — ডুয়াল-ইউনিট লেজার (Dual-Unit Ledger)
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedLedgerClient.name} · +{selectedLedgerClient.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLedgerClientId(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-5 text-sm">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">রিইম্বার্সেবল খরচ</p>
                  <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {formatBdt(selectedLedgerClient.reimbursableCostBdt)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">এজেন্সি কমিশন</p>
                  <p className="mt-1 font-mono text-sm font-bold text-teal-700 tabular-nums">
                    {formatBdt(selectedLedgerClient.agencyCommissionBdt)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">মোট ওজন (Volume)</p>
                  <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {formatKg(clientWeightMap[selectedLedgerClient.id] || 0)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">বকেয়া (Balance Due)</p>
                  <p className="mt-1 font-mono text-sm font-bold text-amber-700 tabular-nums">
                    {formatBdt(
                      Math.max(
                        0,
                        selectedLedgerClient.reimbursableCostBdt +
                          selectedLedgerClient.agencyCommissionBdt -
                          selectedLedgerClient.paidBdt
                      )
                    )}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  সংযুক্ত শিপমেন্ট (Linked Shipments)
                </p>
                <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                  {businessShipments
                    .filter((s) => s.clientId === selectedLedgerClient.id)
                    .map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between px-4 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-slate-900">
                            {s.jobNo}
                          </span>{' '}
                          · {s.port} · {s.containerNo}
                        </div>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {formatKg(s.weightKg)}
                        </span>
                      </div>
                    ))}
                  {businessShipments.filter((s) => s.clientId === selectedLedgerClient.id)
                    .length === 0 && (
                    <div className="px-4 py-3 text-xs text-slate-500">
                      ঐতিহাসিক ওজন: {formatKg(selectedLedgerClient.historicalWeightKg)}
                    </div>
                  )}
                </div>
              </div>

              <form onSubmit={handleRecordClientPayment} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="number"
                  min="1"
                  value={paymentAmountInput}
                  onChange={(e) => setPaymentAmountInput(e.target.value)}
                  placeholder="পেমেন্ট জমা লিখুন (Enter Paid Amount ৳)"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  পেমেন্ট জমা করুন (Record Payment)
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Shipment Manage & Jetty Sircar Update Modal */}
      {activeShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="font-mono text-xs font-bold text-teal-700">{activeShipment.jobNo}</p>
                <h3 className="text-base font-semibold text-slate-900">
                  {activeShipment.clientCompany}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveShipmentId(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-5 text-sm">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    কাস্টমস স্টেজ (Customs Stage)
                  </label>
                  <select
                    value={activeShipment.stage}
                    onChange={(e) =>
                      handleUpdateShipmentField(
                        activeShipment.id,
                        { stage: e.target.value as CustomsStage },
                        `${activeShipment.jobNo} কাস্টমস স্টেজ আপডেট হয়েছে`
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {Object.entries(STAGE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    জেটি সরকার নিয়োগ (Assign Jetty Sircar)
                  </label>
                  <select
                    value={activeShipment.jettySircar}
                    onChange={(e) =>
                      handleUpdateShipmentField(
                        activeShipment.id,
                        { jettySircar: e.target.value },
                        `জেটি সরকার পরিবর্তন: ${e.target.value}`
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {JETTY_SIRCARS.map((js) => (
                      <option key={js} value={js}>
                        {js}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ফিল্ড / জেটি স্ট্যাটাস (Jetty Field Status)
                  </label>
                  <select
                    value={activeShipment.jettyStatus}
                    onChange={(e) =>
                      handleUpdateShipmentField(
                        activeShipment.id,
                        { jettyStatus: e.target.value as JettyStatus },
                        `জেটি স্ট্যাটাস আপডেট হয়েছে`
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {Object.entries(JETTY_STATUS_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ফ্রি-টাইম দিন (Free Days)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={activeShipment.freeDays}
                    onChange={(e) =>
                      handleUpdateShipmentField(
                        activeShipment.id,
                        { freeDays: Number(e.target.value) || 0 },
                        'ফ্রি-টাইম আপডেট হয়েছে'
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs space-y-1.5">
                <p>
                  <strong>LC/IP:</strong> <span className="font-mono">{activeShipment.lcOrIpNo}</span>
                </p>
                <p>
                  <strong>B/E No &amp; Date:</strong>{' '}
                  <span className="font-mono">
                    {activeShipment.beNo} ({activeShipment.beDate})
                  </span>
                </p>
                <p>
                  <strong>Container:</strong>{' '}
                  <span className="font-mono">
                    {activeShipment.containerNo} ({activeShipment.containerSize})
                  </span>{' '}
                  · {formatKg(activeShipment.weightKg)}
                </p>
              </div>
            </div>
            <div className="border-t border-slate-100 bg-slate-50 px-6 py-3.5 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveShipmentId(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white"
              >
                সম্পন্ন (Done)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Client Modal */}
      {isAddClientOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                নতুন ক্লায়েন্ট যুক্ত করুন (Add Client)
              </h3>
              <button
                type="button"
                onClick={() => setIsAddClientOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateClient} className="p-6 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ব্যক্তির নাম (Contact Name) *
                  </label>
                  <input
                    type="text"
                    required
                    value={clientForm.name}
                    onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                    placeholder="আব্দুল্লাহ আল মামুন"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    কোম্পানি (বাংলায়)
                  </label>
                  <input
                    type="text"
                    value={clientForm.companyBn}
                    onChange={(e) => setClientForm({ ...clientForm, companyBn: e.target.value })}
                    placeholder="তিস্তা টেক্সটাইল লিঃ"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Company (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={clientForm.companyEn}
                    onChange={(e) => setClientForm({ ...clientForm, companyEn: e.target.value })}
                    placeholder="Teesta Textile Ltd."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    মোবাইল (WhatsApp Phone)
                  </label>
                  <input
                    type="text"
                    value={clientForm.phone}
                    onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                    placeholder="8801711000000"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ধরন (Type)
                  </label>
                  <select
                    value={clientForm.type}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, type: e.target.value as ClientType })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Importer">আমদানিকারক (Importer)</option>
                    <option value="Exporter">রপ্তানিকারক (Exporter)</option>
                    <option value="Both">উভয় (Both)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    BIN নম্বর
                  </label>
                  <input
                    type="text"
                    value={clientForm.binNumber}
                    onChange={(e) => setClientForm({ ...clientForm, binNumber: e.target.value })}
                    placeholder="001928374-0102"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  পণ্যের বিবরণ (Goods Description)
                </label>
                <input
                  type="text"
                  value={clientForm.goodsDescription}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, goodsDescription: e.target.value })
                  }
                  placeholder="কটন ইয়ার্ন, মেশিনারি ও কেমিক্যাল"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddClientOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white"
                >
                  সংরক্ষণ (Save)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Shipment / New Job Entry Modal */}
      {isAddShipmentOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                নতুন জব এন্ট্রি (New Shipment Job Entry)
              </h3>
              <button
                type="button"
                onClick={() => setIsAddShipmentOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateShipment} className="p-6 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ক্লায়েন্ট (Client)
                  </label>
                  <select
                    value={shipmentForm.clientId || businessClients[0]?.id || ''}
                    onChange={(e) =>
                      setShipmentForm({ ...shipmentForm, clientId: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {businessClients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.companyBn} ({c.companyEn})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    বন্দর (Port Name)
                  </label>
                  <select
                    value={shipmentForm.port}
                    onChange={(e) =>
                      setShipmentForm({ ...shipmentForm, port: e.target.value as PortName })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Chittagong">চট্টগ্রাম (Chittagong)</option>
                    <option value="Dhaka ICD">ঢাকা আইসিডি (Dhaka ICD)</option>
                    <option value="Benapole">বেনাপোল (Benapole)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    LC / IP নম্বর
                  </label>
                  <input
                    type="text"
                    value={shipmentForm.lcOrIpNo}
                    onChange={(e) =>
                      setShipmentForm({ ...shipmentForm, lcOrIpNo: e.target.value })
                    }
                    placeholder="LC-0982-26-00511"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bill of Entry (B/E) নং
                  </label>
                  <input
                    type="text"
                    value={shipmentForm.beNo}
                    onChange={(e) => setShipmentForm({ ...shipmentForm, beNo: e.target.value })}
                    placeholder="C-2034190"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    B/E তারিখ (B/E Date)
                  </label>
                  <input
                    type="date"
                    value={shipmentForm.beDate}
                    onChange={(e) => setShipmentForm({ ...shipmentForm, beDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    কন্টেইনার নং (Container No)
                  </label>
                  <input
                    type="text"
                    value={shipmentForm.containerNo}
                    onChange={(e) =>
                      setShipmentForm({ ...shipmentForm, containerNo: e.target.value })
                    }
                    placeholder="MSKU-9940122"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    সাইজ (Container Size)
                  </label>
                  <select
                    value={shipmentForm.containerSize}
                    onChange={(e) =>
                      setShipmentForm({
                        ...shipmentForm,
                        containerSize: e.target.value as ShipmentRecord['containerSize'],
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="20ft">20ft Container</option>
                    <option value="40ft">40ft Container</option>
                    <option value="LCL / Air">LCL / Air</option>
                    <option value="Truck">Truck (Land Port)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ওজন কেজি (Weight Kg) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={shipmentForm.weightKg}
                    onChange={(e) =>
                      setShipmentForm({ ...shipmentForm, weightKg: e.target.value })
                    }
                    placeholder="22000"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ফ্রি-টাইম দিন (Free Days)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={shipmentForm.freeDays}
                    onChange={(e) =>
                      setShipmentForm({ ...shipmentForm, freeDays: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ল্যান্ডিং তারিখ (Landing Date)
                  </label>
                  <input
                    type="date"
                    value={shipmentForm.landingDate}
                    onChange={(e) =>
                      setShipmentForm({ ...shipmentForm, landingDate: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    জেটি সরকার (Jetty Sircar)
                  </label>
                  <select
                    value={shipmentForm.jettySircar}
                    onChange={(e) =>
                      setShipmentForm({ ...shipmentForm, jettySircar: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {JETTY_SIRCARS.map((js) => (
                      <option key={js} value={js}>
                        {js}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddShipmentOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white"
                >
                  জব ফাইল তৈরি (Create Job)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Follow-up Modal */}
      {isAddFollowUpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                নতুন ফলো-আপ / মিটিং (Add Follow-up)
              </h3>
              <button
                type="button"
                onClick={() => setIsAddFollowUpOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateFollowUp} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  বিষয় (Subject) *
                </label>
                <input
                  type="text"
                  required
                  value={followUpForm.title}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, title: e.target.value })}
                  placeholder="অ্যাসেসমেন্ট ও ডেমারেজ ফলো-আপ"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ক্লায়েন্ট (Client)
                  </label>
                  <select
                    value={followUpForm.clientId || businessClients[0]?.id || ''}
                    onChange={(e) =>
                      setFollowUpForm({ ...followUpForm, clientId: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {businessClients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.companyBn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    গুরুত্ব (Priority)
                  </label>
                  <select
                    value={followUpForm.priority}
                    onChange={(e) =>
                      setFollowUpForm({
                        ...followUpForm,
                        priority: e.target.value as FollowUpPriority,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Urgent">জরুরি (Urgent)</option>
                    <option value="Normal">সাধারণ (Normal)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    তারিখ (Date)
                  </label>
                  <input
                    type="date"
                    value={followUpForm.dueDate}
                    onChange={(e) =>
                      setFollowUpForm({ ...followUpForm, dueDate: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    সময় (Time)
                  </label>
                  <input
                    type="text"
                    value={followUpForm.dueTime}
                    onChange={(e) =>
                      setFollowUpForm({ ...followUpForm, dueTime: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddFollowUpOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white"
                >
                  সংরক্ষণ (Save)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {isAddExpenseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                নতুন অফিস খরচ যুক্ত করুন (Add Office Expense)
              </h3>
              <button
                type="button"
                onClick={() => setIsAddExpenseOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateExpense} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    তারিখ (Date)
                  </label>
                  <input
                    type="date"
                    value={expenseForm.date}
                    onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    খরচের খাত (Category)
                  </label>
                  <select
                    value={expenseForm.category}
                    onChange={(e) =>
                      setExpenseForm({
                        ...expenseForm,
                        category: e.target.value as ExpenseCategory,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {Object.entries(EXPENSE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  বিবরণ (Description) *
                </label>
                <input
                  type="text"
                  required
                  value={expenseForm.description}
                  onChange={(e) =>
                    setExpenseForm({ ...expenseForm, description: e.target.value })
                  }
                  placeholder="জেটি যাতায়াত ও ডকুমেন্ট ফটোকপি"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    টাকা (Amount ৳) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={expenseForm.amountBdt}
                    onChange={(e) =>
                      setExpenseForm({ ...expenseForm, amountBdt: e.target.value })
                    }
                    placeholder="4500"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    প্রদানকারী
                  </label>
                  <input
                    type="text"
                    value={expenseForm.paidBy}
                    onChange={(e) => setExpenseForm({ ...expenseForm, paidBy: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    মাধ্যম
                  </label>
                  <select
                    value={expenseForm.method}
                    onChange={(e) =>
                      setExpenseForm({
                        ...expenseForm,
                        method: e.target.value as ExpenseRecord['method'],
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Cash">Cash</option>
                    <option value="bKash / MFS">bKash / MFS</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddExpenseOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white"
                >
                  সংরক্ষণ (Save)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Firebase Auth Login/Logout & Schema Inspection Modal */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-teal-700" />
                <h3 className="text-base font-semibold text-slate-900">
                  Firebase Auth ও Firestore স্কিমা (Integration Ready)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm">
              {authState.isAuthenticated && authState.user ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-900">{authState.user.displayName}</p>
                    <p className="text-xs text-slate-600">
                      {authState.user.email} · {authState.user.role}
                    </p>
                    <p className="font-mono text-[11px] text-emerald-800 mt-1">
                      UID: {authState.user.uid}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthState({
                        isAuthenticated: false,
                        loading: false,
                        provider: 'signed-out',
                        user: null,
                      });
                      showToast('Firebase Auth থেকে লগআউট হয়েছে (Signed Out)');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 shrink-0"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>লগআউট (Sign Out)</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setAuthState({
                      isAuthenticated: true,
                      loading: false,
                      provider: 'firebase-email-placeholder',
                      user: {
                        uid: 'uid_partner_ariful_01',
                        displayName: 'আরিফুল ইসলাম (Ariful Islam)',
                        email: authEmailInput || 'dhakacargocn@gmail.com',
                        role: 'Managing Partner',
                        photoInitials: 'AI',
                      },
                    });
                    showToast('Firebase Auth সাইন ইন সফল (Signed In)');
                  }}
                  className="space-y-3 rounded-lg border border-slate-200 p-4"
                >
                  <p className="text-xs font-semibold text-slate-700">
                    Firebase Authentication (Login Placeholder)
                  </p>
                  <input
                    type="email"
                    required
                    value={authEmailInput}
                    onChange={(e) => setAuthEmailInput(e.target.value)}
                    placeholder="Email address"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="password"
                    required
                    value={authPasswordInput}
                    onChange={(e) => setAuthPasswordInput(e.target.value)}
                    placeholder="Password"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>সাইন ইন করুন (Sign In with Firebase Auth)</span>
                  </button>
                </form>
              )}

              {/* Live Firestore Schema Mapping */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <Database className="h-4 w-4 text-teal-700" />
                  <span>Firestore Collection Schema Mapping ({selectedBusinessId})</span>
                </p>
                <div className="rounded-lg border border-slate-200 bg-slate-900 p-3.5 font-mono text-[11px] text-slate-200 space-y-1 overflow-x-auto">
                  <p className="text-teal-300">firebaseConfig &amp; Multi-tenant Firestore Paths</p>
                  <p>projectId: &quot;{FIREBASE_CONFIG.projectId}&quot;</p>
                  <p>businessDoc: &quot;{firestorePaths.businessDoc}&quot;</p>
                  <p>clientsCol: &quot;{firestorePaths.clientsCollection}&quot;</p>
                  <p>shipmentsCol: &quot;{firestorePaths.shipmentsCollection}&quot;</p>
                  <p>invoicesCol: &quot;{firestorePaths.invoicesCollection}&quot;</p>
                  <p>expensesCol: &quot;{firestorePaths.expensesCollection}&quot;</p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 bg-slate-50 px-6 py-3.5 flex justify-end">
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white"
              >
                বন্ধ করুন (Close)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-lg no-print"
        >
          <Check className="h-4 w-4 text-teal-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
