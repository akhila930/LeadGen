import React from 'react';
import { Badge } from '@/components/ui/badge';

type RemarkType = 'call' | 'meeting' | 'personal' | 'follow_up' | 'general' | 'email' | 'whatsapp' | 'other';

const labelMap: Record<RemarkType, string> = {
  call: 'Call',
  meeting: 'Meeting',
  personal: 'Personal',
  follow_up: 'Follow-up',
  general: 'General',
  email: 'Email',
  whatsapp: 'WhatsApp',
  other: 'Other',
};

export function RemarkTypeBadge({ type }: { type?: RemarkType }) {
  if (!type) return null;
  const label = labelMap[type] || 'Other';
  const variant = type === 'follow_up' ? 'default' : type === 'personal' ? 'secondary' : 'outline';
  return <Badge variant={variant as any} className="text-xs capitalize">{label}</Badge>;
}


