# Template Research & Provenance — AERON

## 1. Visual Inspiration Reference
- **HorizonX (`https://horizonx.so/`)** — Inspected via browser for dark-gallery contrast, tight editorial geometric typography, generous spacing, subtle hairline dividers, floating pill navigation, and luminous horizon lighting. Used strictly as atmospheric visual inspiration; layout, structure, and automotive domain are original to AERON.

## 2. Researched Free Templates Comparison

| Platform | Template Name | Creator | Source URL | License / Cost | Responsiveness | 3D Support | GSAP & Motion | Selection Outcome |
|---|---|---|---|---|---|---|---|---|
| **Webflow Made in Webflow** | *Orbit - Free Cloneable* | Radiant Templates (`@radianttemplates`) | https://webflow.com/made-in-webflow/website/orbit-cloneable | Free (CC0 1.0 Public Domain) | Webflow breakpoints | Three.js sneaker model + 3 colorways | GSAP scroll sequence | Evaluated; requires signed-in Webflow account & Webflow Designer (current environment unauthenticated + `/signup` bot gate; no Webflow MCP connected). |
| **Framer Marketplace** | *Detailed Car Care* (plus *LEVRIX*) | Adam Sebesta | https://www.framer.com/marketplace/templates/detailed-car-care/ | Free Framer Remix | Built-in Framer responsive | No native Three.js / WebGL | Framer motion only (no GSAP ScrollTrigger) | Evaluated; locked to Framer studio without native Three.js + GSAP code customization. |
| **GitHub (Open Source)** | *Lumen SaaS Landing Page Template* | Vantle (`MiddleSugar7000`) | https://github.com/MiddleSugar7000/lumen-saas-landing-page-template | Free (MIT License) | Fluid `clamp()` + mobile/tablet media queries | Persistent Three.js + PMREM studio lighting + UnrealBloomPass + adaptive DPR | GSAP 3.13 + ScrollTrigger + SplitText + Lenis smooth scroll | **SELECTED & CLONED** (`git clone`, base commit `33f2dae`). Full source access, zero vendor lock-in, native Three.js + GSAP + Lenis foundation. |
| **GitHub (Open Source)** | *Apple iPhone 3D Landing Page* | `sanidhyy` | https://github.com/sanidhyy/apple-clone | Free (MIT License) | Tailwind responsive | React Three Fiber | GSAP ScrollTrigger | Evaluated; tied to React/Vite + Apple brand assets, less flexible than Lumen's framework-free Three.js + GSAP architecture. |

## 3. Cloned Foundation & Reused Architecture
- **Cloned Repository:** `https://github.com/MiddleSugar7000/lumen-saas-landing-page-template.git` (base commit `33f2dae`)
- **Reused Engineering Patterns:**
  - Persistent fixed `#gl` WebGL canvas layered behind semantic `<main>` sections with `IntersectionObserver` viewport pausing (`setActive`).
  - PMREM studio softbox radiance environment synthesis (`buildEnv()`) and adaptive DPR/bloom performance governor (`adapt(dt)`).
  - Lenis inertial smooth scrolling coupled to GSAP's `ticker` and `ScrollTrigger.update`, plus `prefers-reduced-motion` parity.
  - Kinetic `SplitText` word/line reveals and spring-damped `.magnetic` hover physics.

## 4. AERON Transformations
- **Brand & Palette:** Transformed from SaaS/amber (`#ff6a2b`) to **AERON** electric performance automotive palette (`#080B0F` Black, `#171D24` Graphite, `#C9D0D6` Silver, `#F5F7F8` White, `#7ADFFF` Electric Blue, `#CBFF42` Accent Green).
- **Typography:** Replaced with `Space Grotesk` + `Instrument Serif` + `JetBrains Mono`.
- **3D Scene (`js/scene.js`):** Replaced the abstract liquid chrome sphere/particles with a procedural **AERON GT-01** electric grand tourer (sculpted monocoque body, smoked glass canopy, front/rear full-width LED blades, active deployable rear wing, 4 spinning turbine wheels with brake calipers, reflective studio turntable, and laminar wind-tunnel airflow streamlines) plus graceful `.gl-fallback`.
- **9 Automotive Sections & Interactivity:** Added Cinematic Intro curtain (`#introCurtain`), 3D Hero (`SILENCE, ENGINEERED AT SPEED.`), 4-chapter pinned Scroll Storytelling (`#story`), Design & Engineering bento (`#engineering`), Interactive 3D Configurator (`#configurator` with 5 coachwork finishes, 3 drive modes synced to ride height/wing/lighting, 4 camera presets, drag-to-orbit, and Interior Cockpit view), Conceptual Performance Counters & interactive SVG Torque/Power Curve (`#performance`), Immersive Gallery + Lightbox (`#gallery`), Final Experience (`THE FUTURE DOESN'T MAKE NOISE.` / `DISCOVER AERON`), Mobile Drawer Navigation, Reservation Form Modal with validation, and AERON Footer.
