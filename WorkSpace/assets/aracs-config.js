/*
 * ARACS Workspace — Public cloud sync browser configuration.
 * Public client key only. Never place private/secret keys in browser files.
 */
window.ARACS_CLOUD_CONFIG = {
  url: 'https://zdavsjheiupwmccpdatq.supabase.co',
  publishableKey: 'sb_publishable_qNb8Hh8YD_VoN4PSmkqiYw_4wGXDpwU',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpkYXZzamhlaXVwd21jY3BkYXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NzgxMjgsImV4cCI6MjExMDM1NDEyOH0.I5NNZbSKBx65br-PO8cFcceaxtvnhllt2efKkLHjvZo',
  storageKey: 'aracs_cloud_auth_session',
  table: 'aracs_audit_logs',
  deleteRpc: 'delete_aracs_audit_logs',
  deleteSaltPrefix: 'aracs-workspace-log-delete-v1:',
  deletePasswordHash: '715c4a6441a59824d35594166d4d4ef4a2accff8882c7d9af8599d985ee1a9d3'
};
