# PaperCast AI — Design System

## Vision
Dark futuristic AI research lab. Every interaction should feel like operating inside an intelligent system. Not a file upload tool — an immersive research studio.

## Color Palette
```
--bg:           #050510   (deep space black)
--bg-secondary: #0a0a1a   (slightly lighter)
--surface:      rgba(255,255,255,0.04)   (glassmorphism base)
--surface-hover:rgba(255,255,255,0.07)
--border:       rgba(255,255,255,0.08)
--border-glow:  rgba(99,102,241,0.3)
--accent:       #6366f1   (electric violet)
--accent-light: #818cf8   (glow violet)
--accent-glow:  rgba(99,102,241,0.15)
--success:      #22d3ee   (cyan)
--error:        #ef4444
--text:         #f8fafc
--text-muted:   #64748b
--text-dim:     #94a3b8
```

## Typography
- **Heading font**: Playfair Display (serif) — elegant, premium
- **Body font**: Inter — clean, modern
- **Mono font**: JetBrains Mono — code/data
- Scale: 12 / 14 / 16 / 18 / 24 / 32 / 48 / 64 / 80px
- Heading weight: 700
- Body weight: 400 / 500

## Glassmorphism Style
```css
background: rgba(255,255,255,0.04);
border: 1px solid rgba(255,255,255,0.08);
backdrop-filter: blur(20px);
border-radius: 16px;
```

## Glow Effects
- Accent glow: `box-shadow: 0 0 30px rgba(99,102,241,0.2)`
- Text glow: `text-shadow: 0 0 20px rgba(99,102,241,0.5)`
- Button glow: `box-shadow: 0 0 20px rgba(99,102,241,0.4)`

## Buttons
- Primary: glassmorphism + accent border + glow on hover
- No rounded pill buttons — use 8-12px radius
- Magnetic hover effect
- All-caps labels for CTAs

## Layout
- Max content width: 1280px
- Full-bleed dark backgrounds
- Generous whitespace
- Overlapping / layered elements for depth

## Animation Principles
- One orchestrated entrance per view (staggered, not scattered)
- Smooth: `cubic-bezier(0.16, 1, 0.3, 1)` for reveals
- Fast: 200ms for micro-interactions
- Slow: 800-1200ms for page transitions
- Always respect `prefers-reduced-motion`

## 3D Scene
- Background: deep black
- Particles: small white dots, low opacity
- Meshes: wireframe / holographic style with violet glow
- Post-processing: subtle bloom on accent elements

## Anti-patterns
- No white backgrounds
- No bright neon colors
- No generic card grids
- No Comic Sans, Roboto, Space Grotesk
- No heavy drop shadows (use glow instead)
