import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

type Lang = 'fr' | 'en' | 'ar';

const supportedLngs: Lang[] = ['fr', 'en', 'ar'];

const getInitialLang = (): Lang => {
  const stored = localStorage.getItem('lang') as Lang | null;
  if (stored && supportedLngs.includes(stored)) return stored;
  return 'fr';
};

const resources = {
  fr: {
    translation: {
      sidebar: {
        dashboard: 'Tableau de bord',
        organizations: 'Organisations',
        categories: 'Categories',
        athletes: 'Athlètes',
        subscriptions: 'Abonnements',
        attendance: 'Présences',
        payments: 'Paiements',
        badges: 'Badges',
        settings: 'Paramètres',
      },
      dashboard: {
        adminOverview: 'Aperçu admin',
        totalAthletes: 'Athlètes totaux',
        activeAthletes: 'Athlètes actifs',
        revenueThisMonth: 'Revenu (ce mois-ci)',
        todaysAttendance: 'Présences d\'aujourd\'hui',
        activeSubscriptionHint: 'Avec un abonnement ACTIF',
        revenueChartTitle: 'Graphique des revenus (mensuel)',
        attendanceChartTitle: 'Graphique des présences (hebdomadaire)',
        totalRevenueAllTime: 'Revenu total (tous les temps)',
        expiredSubscriptions: 'Abonnements expirés',
        revenue: 'Revenu',
        attendance: 'Présences',
      },
      forms: {
        organizationInfo: 'Informations de l\'organisation',
        organizationName: 'Nom de l\'organisation',
        organizationEmail: 'Email de l\'organisation',
        organizationPhone: 'Téléphone de l\'organisation',
        saveOrganization: 'Enregistrer l\'organisation',
        userProfile: 'Profil utilisateur',
        email: 'Email',
        newPassword: 'Nouveau mot de passe',
        saveProfile: 'Enregistrer le profil',
        requiredIfUpdatingPassword: 'Entrez un mot de passe valide (min. 8 caractères).',
        updating: 'Mise à jour...',
      },
      notifications: {
        success: {
          organizationCreated: 'Organisation creee avec succes',
          organizationDeleted: 'Organisation supprimee',
          athleteCreated: 'Athlete cree avec succes',
        },
        error: {
          generic: 'Une erreur est survenue',
          organizationCreate: 'Impossible de creer l\'organisation',
          organizationDelete: 'Impossible de supprimer l\'organisation',
          athleteCreate: 'Impossible de creer l\'athlete',
        },
        warning: {
          requiredName: 'Le nom est requis',
          requiredSlugOrName: 'Le nom ou le slug est requis',
        },
        info: {
          loading: 'Chargement...',
        },
      },
    },
  },
  en: {
    translation: {
      sidebar: {
        dashboard: 'Dashboard',
        organizations: 'Organizations',
        categories: 'Categories',
        athletes: 'Athletes',
        subscriptions: 'Subscriptions',
        attendance: 'Attendance',
        payments: 'Payments',
        badges: 'Badges',
        settings: 'Settings',
      },
      dashboard: {
        adminOverview: 'Admin overview',
        totalAthletes: 'Total athletes',
        activeAthletes: 'Active athletes',
        revenueThisMonth: 'Revenue (this month)',
        todaysAttendance: 'Today’s attendance',
        activeSubscriptionHint: 'With an ACTIVE subscription',
        revenueChartTitle: 'Revenue chart (monthly)',
        attendanceChartTitle: 'Attendance chart (weekly)',
        totalRevenueAllTime: 'Total revenue (all time)',
        expiredSubscriptions: 'Expired subscriptions',
        revenue: 'Revenue',
        attendance: 'Attendance',
      },
      forms: {
        organizationInfo: 'Organization information',
        organizationName: 'Organization name',
        organizationEmail: 'Organization email',
        organizationPhone: 'Organization phone',
        saveOrganization: 'Save organization',
        userProfile: 'User profile',
        email: 'Email',
        newPassword: 'New password',
        saveProfile: 'Save profile',
        requiredIfUpdatingPassword: 'Enter a valid password (min. 8 characters).',
        updating: 'Updating...',
      },
      notifications: {
        success: {
          organizationCreated: 'Organization created successfully',
          organizationDeleted: 'Organization deleted',
          athleteCreated: 'Athlete created successfully',
        },
        error: {
          generic: 'Something went wrong',
          organizationCreate: 'Failed to create organization',
          organizationDelete: 'Failed to delete organization',
          athleteCreate: 'Could not create athlete',
        },
        warning: {
          requiredName: 'Name is required',
          requiredSlugOrName: 'Name or slug is required',
        },
        info: {
          loading: 'Loading...',
        },
      },
    },
  },
  ar: {
    translation: {
      sidebar: {
        dashboard: 'لوحة التحكم',
        organizations: 'المؤسسات',
        categories: 'الفئات',
        athletes: 'اللاعبون',
        subscriptions: 'الاشتراكات',
        attendance: 'الحضور',
        payments: 'المدفوعات',
        badges: 'الشارات',
        settings: 'الإعدادات',
      },
      dashboard: {
        adminOverview: 'نظرة عامة للمسؤول',
        totalAthletes: 'إجمالي اللاعبين',
        activeAthletes: 'لاعبون نشطون',
        revenueThisMonth: 'الإيراد (هذا الشهر)',
        todaysAttendance: 'حضور اليوم',
        activeSubscriptionHint: 'مع اشتراك نشط',
        revenueChartTitle: 'مخطط الإيرادات (شهري)',
        attendanceChartTitle: 'مخطط الحضور (أسبوعي)',
        totalRevenueAllTime: 'إجمالي الإيرادات (على الإطلاق)',
        expiredSubscriptions: 'الاشتراكات المنتهية',
        revenue: 'الإيراد',
        attendance: 'الحضور',
      },
      forms: {
        organizationInfo: 'معلومات المؤسسة',
        organizationName: 'اسم المؤسسة',
        organizationEmail: 'بريد المؤسسة',
        organizationPhone: 'هاتف المؤسسة',
        saveOrganization: 'حفظ المؤسسة',
        userProfile: 'ملف المستخدم',
        email: 'البريد الإلكتروني',
        newPassword: 'كلمة مرور جديدة',
        saveProfile: 'حفظ الملف',
        requiredIfUpdatingPassword: 'أدخل كلمة مرور صالحة (8 أحرف على الأقل).',
        updating: 'جارٍ التحديث...',
      },
      notifications: {
        success: {
          organizationCreated: 'تم إنشاء المؤسسة بنجاح',
          organizationDeleted: 'تم حذف المؤسسة',
          athleteCreated: 'تم إنشاء اللاعب بنجاح',
        },
        error: {
          generic: 'حدث خطأ ما',
          organizationCreate: 'فشل إنشاء المؤسسة',
          organizationDelete: 'فشل حذف المؤسسة',
          athleteCreate: 'تعذر إنشاء اللاعب',
        },
        warning: {
          requiredName: 'الاسم مطلوب',
          requiredSlugOrName: 'الاسم أو المعرف مطلوب',
        },
        info: {
          loading: 'جارٍ التحميل...',
        },
      },
    },
  },
};

const initialLang = getInitialLang();

void i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: initialLang,
    fallbackLng: 'fr',
    supportedLngs,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  })
  .then(() => {
    const dir = initialLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dir = dir;
    document.documentElement.lang = initialLang;
  });

i18n.on('languageChanged', (lng) => {
  const normalized = (lng || 'fr') as Lang;
  const dir = normalized === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.dir = dir;
  document.documentElement.lang = normalized;
  localStorage.setItem('lang', normalized);
});

export default i18n;

