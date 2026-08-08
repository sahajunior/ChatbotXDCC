import type { SVGProps } from 'react'

export type IconName =
  | 'arrow-left'
  | 'bot'
  | 'check'
  | 'chevron-right'
  | 'close'
  | 'copy'
  | 'dashboard'
  | 'eye'
  | 'eye-off'
  | 'file'
  | 'logout'
  | 'menu'
  | 'message'
  | 'paperclip'
  | 'plus'
  | 'send'
  | 'search'
  | 'settings'
  | 'spark'
  | 'stop'
  | 'user'
  | 'wifi-off'

type IconProps = SVGProps<SVGSVGElement> & { name: IconName }

export function Icon({ name, className = 'size-5', ...props }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {name === 'arrow-left' && <path d="m15 18-6-6 6-6" />}
      {name === 'bot' && <><rect x="4" y="7" width="16" height="13" rx="4" /><path d="M9 12h.01M15 12h.01M9 16h6M12 7V4M10 4h4" /></>}
      {name === 'check' && <path d="m5 12 4 4L19 6" />}
      {name === 'chevron-right' && <path d="m9 18 6-6-6-6" />}
      {name === 'close' && <path d="M6 6l12 12M18 6 6 18" />}
      {name === 'copy' && <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>}
      {name === 'dashboard' && <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>}
      {name === 'eye' && <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></>}
      {name === 'eye-off' && <><path d="m3 3 18 18M10.6 6.2A10.9 10.9 0 0 1 12 6c6.5 0 10 6 10 6a17.6 17.6 0 0 1-2.1 2.8M6.6 6.6C3.6 8.4 2 12 2 12s3.5 6 10 6c1.4 0 2.7-.3 3.8-.7M10.7 10.7a2 2 0 0 0 2.6 2.6" /></>}
      {name === 'file' && <><path d="M6 2h8l4 4v16H6z" /><path d="M14 2v5h5M9 13h6M9 17h6" /></>}
      {name === 'logout' && <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" /></>}
      {name === 'menu' && <><path d="M4 7h16M4 12h16M4 17h16" /></>}
      {name === 'message' && <path d="M21 12a8 8 0 0 1-8 8H5l-3 2 1-5.5A9 9 0 1 1 21 12Z" />}
      {name === 'paperclip' && <path d="m21.4 11.6-8.9 8.9a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 1 1-2.9-2.8l8.6-8.6" />}
      {name === 'plus' && <path d="M12 5v14M5 12h14" />}
      {name === 'send' && <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>}
      {name === 'search' && <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>}
      {name === 'settings' && <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21h-4v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3v-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5V3h4v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.1v4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>}
      {name === 'spark' && <><path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2Z" /><path d="m18.5 14 .7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7Z" /><path d="m5.5 13 .8 2.7 2.7.8-2.7.8L5.5 21l-.8-2.7-2.7-.8 2.7-.8Z" /></>}
      {name === 'stop' && <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none" />}
      {name === 'user' && <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>}
      {name === 'wifi-off' && <><path d="m3 3 18 18" /><path d="M8.5 8.5A10.5 10.5 0 0 1 20 10M5 10a14.5 14.5 0 0 1 1.8-1.2M8.5 14.5a5 5 0 0 1 7 0M12 19h.01" /></>}
    </svg>
  )
}
