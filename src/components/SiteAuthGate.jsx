import React from 'react';

// The public 4EVER URS site is open to anyone who has its link.
// Supabase-backed public pages remain readable without signing in.
// Admin-only actions are still protected by AdminAuthGate.
export const SiteAuthGate = ({ children }) => children;
