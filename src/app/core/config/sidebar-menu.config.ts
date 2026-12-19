export interface SidebarSubMenuItem {
  id: string;
  label: string;
}

export interface SidebarMenuItem {
  id: string;
  label: string;
  icon: string;
  submenus?: SidebarSubMenuItem[];
}

export const ADMIN_SIDEBAR_MENU: SidebarMenuItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'grid',
    submenus: [
      { id: 'overview', label: 'Overview' },
      { id: 'active-projects', label: 'Active Projects' },
      { id: 'users', label: 'Users' },
      { id: 'platform-activity', label: 'Platform Activity' },
    ],
  },
  {
    id: 'user-management',
    label: 'User Management',
    icon: 'people',
    submenus: [
      { id: 'customers', label: 'Customers' },
      { id: 'contractors', label: 'Contractors' },
      { id: 'sellers', label: 'Sellers' },
    ],
  },
  {
    id: 'role-management',
    label: 'Role Management',
    icon: 'shield',
    submenus: [
      { id: 'roles', label: 'Roles' },
      { id: 'permissions', label: 'Permissions' },
    ],
  },
  {
    id: 'verification',
    label: 'Verification',
    icon: 'checkmark-circle',
    submenus: [
      { id: 'business-verification', label: 'Business Verification' },
      { id: 'kyc', label: 'KYC' },
    ],
  },
  {
    id: 'marketplace',
    label: 'Marketplace',
    icon: 'storefront',
    submenus: [
      { id: 'categories', label: 'Categories' },
      { id: 'locations', label: 'Locations' },
      { id: 'services', label: 'Services' },
    ],
  },
  {
    id: 'property-management',
    label: 'Property Management',
    icon: 'home',
    submenus: [{ id: 'property-support', label: 'Property-related Support' }],
  },
  {
    id: 'requests',
    label: 'Requests',
    icon: 'clipboard',
    submenus: [{ id: 'request-monitoring', label: 'Service Request Monitoring' }],
  },
  {
    id: 'quotations',
    label: 'Quotations',
    icon: 'document-text',
    submenus: [{ id: 'quote-monitoring', label: 'Quote Monitoring' }],
  },
  {
    id: 'projects',
    label: 'Projects',
    icon: 'construct',
    submenus: [{ id: 'project-monitoring', label: 'Project Monitoring' }],
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: 'wallet',
    submenus: [
      { id: 'payment-monitoring', label: 'Payment Monitoring' },
      { id: 'commissions', label: 'Commissions' },
    ],
  },
  {
    id: 'invoices',
    label: 'Invoices',
    icon: 'receipt',
    submenus: [{ id: 'invoice-records', label: 'Invoice Records' }],
  },
  {
    id: 'support',
    label: 'Support',
    icon: 'headset',
    submenus: [
      { id: 'complaints', label: 'Complaints' },
      { id: 'tickets', label: 'Tickets' },
      { id: 'disputes', label: 'Disputes' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: 'bar-chart',
    submenus: [
      { id: 'report-users', label: 'Users' },
      { id: 'report-revenue', label: 'Revenue' },
      { id: 'report-projects', label: 'Projects' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'settings',
    submenus: [
      { id: 'theme-settings', label: 'Theme Customization' },
      { id: 'platform-config', label: 'Platform Configurations' },
    ],
  },
  {
    id: 'audit-logs',
    label: 'Audit Logs',
    icon: 'list',
    submenus: [{ id: 'admin-activity', label: 'Administrative Activity' }],
  },
];

export const CUSTOMER_SIDEBAR_MENU: SidebarMenuItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'grid',
    submenus: [
      { id: 'overview', label: 'Overview' },
      { id: 'active-projects', label: 'Active Projects' },
      { id: 'pending-quotations', label: 'Pending Quotations' },
      { id: 'payments', label: 'Payments' },
    ],
  },
  {
    id: 'my-properties',
    label: 'My Properties',
    icon: 'home',
    submenus: [
      { id: 'add-property', label: 'Add Property' },
      { id: 'location', label: 'Location' },
      { id: 'measurements', label: 'Measurements' },
      { id: 'property-documents', label: 'Property Documents' },
    ],
  },
  {
    id: 'find-professionals',
    label: 'Find Professionals',
    icon: 'people',
    submenus: [
      { id: 'contractors', label: 'Contractors' },
      { id: 'labour-providers', label: 'Labour Providers' },
      { id: 'architects', label: 'Architects' },
      { id: 'engineers', label: 'Engineers' },
    ],
  },
  {
    id: 'service-requests',
    label: 'Service Requests',
    icon: 'clipboard',
    submenus: [
      { id: 'create-request', label: 'Create Request' },
      { id: 'service-type', label: 'Service Type' },
      { id: 'requirements', label: 'Requirements' },
      { id: 'attachments', label: 'Attachments' },
    ],
  },
  {
    id: 'quotations',
    label: 'Quotations',
    icon: 'document-text',
    submenus: [
      { id: 'received-quotations', label: 'Received Quotations' },
      { id: 'boq', label: 'BOQ' },
      { id: 'negotiation', label: 'Negotiation' },
      { id: 'compare-prices', label: 'Compare Prices' },
    ],
  },
  {
    id: 'bookings',
    label: 'Bookings',
    icon: 'calendar',
    submenus: [
      { id: 'selected-contractor', label: 'Selected Contractor' },
      { id: 'booking-confirmation', label: 'Booking Confirmation' },
      { id: 'contract', label: 'Contract' },
    ],
  },
  {
    id: 'my-projects',
    label: 'My Projects',
    icon: 'construct',
    submenus: [
      { id: 'project-overview', label: 'Project Overview' },
      { id: 'milestones', label: 'Milestones' },
      { id: 'timeline', label: 'Timeline' },
    ],
  },
  {
    id: 'progress',
    label: 'Progress',
    icon: 'trending-up',
    submenus: [
      { id: 'photos', label: 'Photos' },
      { id: 'videos', label: 'Videos' },
      { id: 'completion-percentage', label: 'Completion Percentage' },
      { id: 'daily-updates', label: 'Daily Updates' },
    ],
  },
  {
    id: 'payments',
    label: 'Payments',
    icon: 'wallet',
    submenus: [
      { id: 'payment-history', label: 'Payment History' },
      { id: 'milestone-payments', label: 'Milestone Payments' },
      { id: 'receipts', label: 'Receipts' },
    ],
  },
  {
    id: 'invoices',
    label: 'Invoices',
    icon: 'receipt',
    submenus: [
      { id: 'download-invoices', label: 'Download Invoices' },
      { id: 'payment-receipts', label: 'Payment Receipts' },
    ],
  },
  {
    id: 'documents',
    label: 'Documents',
    icon: 'folder',
    submenus: [
      { id: 'contracts', label: 'Contracts' },
      { id: 'approvals', label: 'Approvals' },
      { id: 'drawings', label: 'Drawings' },
    ],
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: 'notifications',
    submenus: [
      { id: 'updates', label: 'Updates' },
      { id: 'reminders', label: 'Reminders' },
      { id: 'quotation-alerts', label: 'Quotation Alerts' },
    ],
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: 'person',
    submenus: [
      { id: 'personal-details', label: 'Personal Details' },
      { id: 'security', label: 'Security' },
      { id: 'preferences', label: 'Preferences' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'settings',
    submenus: [{ id: 'theme-settings', label: 'Theme Customization' }],
  },
];
