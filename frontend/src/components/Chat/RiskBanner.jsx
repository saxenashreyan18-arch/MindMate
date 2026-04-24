import React from 'react';
import { AlertTriangle, Phone, X } from 'lucide-react';

export default function RiskBanner({ level, helplines = [] }) {
  const [dismissed, setDismissed] = React.useState(false);

  if (dismissed) return null;

  const config = {
    high: {
      bg: 'bg-red-50 border-red-200',
      text: 'text-red-800',
      icon: 'text-red-600',
      title: 'Crisis Support Available',
      message: 'I notice you might be in distress. Please reach out to someone who can help:',
      helplines: [
        { name: 'Vandrevala Foundation', phone: '1860-2662-345', hours: '24/7' },
        { name: 'iCall', phone: '9152987821', hours: 'Mon-Sat 8am-10pm' },
        { name: 'Emergency', phone: '112', hours: '24/7' },
      ],
    },
    medium: {
      bg: 'bg-amber-50 border-amber-200',
      text: 'text-amber-800',
      icon: 'text-amber-600',
      title: 'Support Available',
      message: 'If you\'d like to talk to a professional, here are some resources:',
      helplines: [
        { name: 'iCall Youth Helpline', phone: '9152987821', hours: 'Mon-Sat 8am-10pm' },
      ],
    },
  };

  const preset = config[level] || {};
  const resolvedHelplines = helplines.length > 0 ? helplines : preset.helplines || [];
  const { bg, text, icon, title, message } = preset;

  return (
    <div className={`${bg} border-l-4 p-4 ${text}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start gap-3">
          <AlertTriangle className={`${icon} w-5 h-5 mt-0.5 flex-shrink-0`} />
          <div>
            <h3 className="font-semibold text-sm">{title}</h3>
            <p className="text-xs mt-1">{message}</p>
          </div>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-current hover:opacity-70"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-2">
        {resolvedHelplines.map((hl, idx) => (
          <div key={idx} className="flex items-center gap-3 bg-white bg-opacity-50 p-2 rounded">
            <Phone className={`${icon} w-4 h-4 flex-shrink-0`} />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-xs">{hl.name}</p>
              <p className="text-xs opacity-75">{hl.hours || hl.hours_description || hl.availability}</p>
            </div>
            <a href={`tel:${hl.phone}`} className="font-bold text-sm hover:underline flex-shrink-0">
              {hl.phone}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
