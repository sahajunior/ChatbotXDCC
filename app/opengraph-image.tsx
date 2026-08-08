import { ImageResponse } from 'next/og'

export const alt = 'Chatbot — focused AI workspaces'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ alignItems: 'center', background: '#0c1220', color: '#f2f5fa', display: 'flex', fontFamily: 'sans-serif', height: '100%', justifyContent: 'center', padding: 72, width: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 980 }}>
        <div style={{ alignItems: 'center', display: 'flex', gap: 18 }}>
          <div style={{ alignItems: 'center', background: '#6d8cff', borderRadius: 18, display: 'flex', height: 64, justifyContent: 'center', position: 'relative', width: 64 }}>
            <div style={{ background: '#fff', borderRadius: 8, height: 34, position: 'absolute', width: 9 }} />
            <div style={{ background: '#fff', borderRadius: 8, height: 9, position: 'absolute', width: 34 }} />
            <div style={{ background: '#dce5ff', borderRadius: 3, bottom: 10, height: 8, position: 'absolute', right: 10, transform: 'rotate(45deg)', width: 8 }} />
          </div>
          <span style={{ color: '#a8b2c5', fontSize: 26, fontWeight: 600 }}>Chatbot · Agent workspace</span>
        </div>
        <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: '-3px', lineHeight: 1.05, marginTop: 56 }}>Useful AI starts with clear context.</div>
        <div style={{ color: '#a8b2c5', fontSize: 30, lineHeight: 1.4, marginTop: 28 }}>Create focused agents, attach knowledge, and keep every conversation organized.</div>
      </div>
    </div>,
    size,
  )
}
