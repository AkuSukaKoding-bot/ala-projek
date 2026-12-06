import { Fragment, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import {
  Award,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  Flame,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'

gsap.registerPlugin(ScrollTrigger)

function SplitWords({ segments }) {
  return segments.map((seg, segIdx) => {
    if (seg.br) {
      return <br key={`br-${segIdx}`} />
    }
    const words = seg.text.trim().split(/\s+/)
    return (
      <Fragment key={`seg-${segIdx}`}>
        {words.map((word, wordIdx) => (
          <Fragment key={`${segIdx}-${wordIdx}`}>
            <span className="word-mask">
              <span
                className={`word-inner ${seg.accent ? 'word-accent' : ''}`}
              >
                {word}
              </span>
            </span>
            {wordIdx < words.length - 1 ? ' ' : ''}
          </Fragment>
        ))}
        {seg.spaceAfter ? ' ' : ''}
      </Fragment>
    )
  })
}

const PROBLEMS = [
  {
    code: 'MASALAH 01',
    title: 'Progres entah di mana',
    copy: 'Catatan progres tersebar di chat pribadi, notes HP, atau kertas. Akhir bulan bingung sendiri sudah konsisten berapa hari.',
  },
  {
    code: 'MASALAH 02',
    title: '"Kemarin sudah check-in belum?"',
    copy: 'Tanpa kalender visual dan heatmap yang jelas, lupa satu hari saja langsung bikin ragu dan malas melanjutkan.',
  },
  {
    code: 'MASALAH 03',
    title: 'Niat besar, tapi cepat padam',
    copy: 'Kebiasaan baik sering berhenti di minggu pertama karena tidak ada milestone, analitik, atau teman seperjuangan.',
  },
]

const STEPS = [
  {
    num: '01',
    title: 'Daftar atau Masuk Akun',
    copy: 'Buat username dan password dalam hitungan detik. Akun Anda otomatis terpisah dan hanya Anda yang bisa mengubah datanya.',
  },
  {
    num: '02',
    title: 'Check-in Harian & Refleksi',
    copy: 'Pilih kategori fokus, tulis progres hari ini, lalu nyalakan animasi api streak agar hari Anda terkunci di kalender.',
  },
  {
    num: '03',
    title: 'Pantau Grafik & Leaderboard',
    copy: 'Lihat pola konsistensi 12 minggu, kumpulkan lencana milestone, dan bersaing sehat dengan pengguna lain di papan peringkat.',
  },
]

const FAQS = [
  {
    q: 'Apakah orang lain bisa mengubah data streak saya?',
    a: 'Tidak bisa. Setiap check-in, edit catatan, dan penghapusan diverifikasi oleh server menggunakan sesi login terenkripsi serta pengecekan kepemilikan user_id.',
  },
  {
    q: 'Kalau saya ganti HP atau buka dari laptop, apakah streak hilang?',
    a: 'Tidak. Jika Anda masuk menggunakan akun Everline, seluruh riwayat streak dan catatan tersimpan di database server dan otomatis sinkron di perangkat mana saja.',
  },
  {
    q: 'Apakah saya harus daftar dulu untuk mencoba?',
    a: 'Tidak wajib. Anda bisa memilih Mode Tamu (Lokal) untuk langsung mencoba semua fitur di browser sendiri sebelum memutuskan membuat akun.',
  },
  {
    q: 'Bagaimana agar Global Leaderboard tetap adil?',
    a: 'Pada akun yang tersinkronisasi, check-in baru hanya dapat dicatat untuk hari ini dan seluruh skor dihitung langsung oleh server.',
  },
]

export default function LandingPage({
  onOpenAuth,
  onGuestMode,
  onOpenPhonePreview,
  registeredCount = 0,
  isTopFrame = true,
}) {
  const [openFaq, setOpenFaq] = useState(0)
  const rootRef = useRef(null)
  const lenisRef = useRef(null)

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    })
    lenisRef.current = lenis
    lenis.on('scroll', ScrollTrigger.update)

    const onTick = (time) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(onTick)
    gsap.ticker.lagSmoothing(0)

    const ctx = gsap.context(() => {
      gsap.from('[data-word-reveal="hero"] .word-inner', {
        yPercent: 115,
        opacity: 0,
        duration: 0.72,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })

      gsap.utils.toArray('[data-word-reveal="scroll"]').forEach((heading) => {
        const words = heading.querySelectorAll('.word-inner')
        gsap.from(words, {
          yPercent: 115,
          opacity: 0,
          duration: 0.68,
          stagger: 0.055,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: heading,
            start: 'top 86%',
            once: true,
          },
        })
      })
    }, rootRef)

    ScrollTrigger.refresh()

    return () => {
      ctx.revert()
      gsap.ticker.remove(onTick)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  useEffect(() => {
    ScrollTrigger.refresh()
  }, [openFaq])

  const scrollTo = (id) => {
    const el = document.getElementById(id)
    if (!el) return
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -74 })
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div ref={rootRef} className="landing-page">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="brand-row landing-brand">
            <div className="brand-mark brand-lit">
              <Flame size={20} fill="currentColor" />
            </div>
            <span className="brand-name">
              everline<span>.</span>
            </span>
          </div>

          <nav className="landing-links" aria-label="Landing navigation">
            <button type="button" onClick={() => scrollTo('fitur')}>
              Fitur
            </button>
            <button type="button" onClick={() => scrollTo('mode-akses')}>
              Mode Akses
            </button>
            <button type="button" onClick={() => scrollTo('cara-kerja')}>
              Cara Kerja
            </button>
            <button type="button" onClick={() => scrollTo('faq')}>
              FAQ
            </button>
          </nav>

          <div className="landing-nav-actions">
            {isTopFrame && (
              <button
                type="button"
                className="secondary-button compact-btn phone-preview-btn"
                onClick={onOpenPhonePreview}
                title="Lihat tampilan di HP"
              >
                <Smartphone size={14} /> Versi HP
              </button>
            )}
            <button
              type="button"
              className="primary-button landing-cta-pill"
              onClick={onOpenAuth}
            >
              Buka Everline
            </button>
          </div>
        </div>
      </header>

      <main className="landing-container">
        {/* Hero */}
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" /> DAILY STREAK · CLOUD AMAN
            </div>
            <h1 className="landing-h1" data-word-reveal="hero">
              <SplitWords
                segments={[
                  { text: 'Bangun konsistensi,', spaceAfter: true },
                  { text: 'tanpa putus', accent: true, spaceAfter: true },
                  { text: 'di tengah jalan.' },
                ]}
              />
            </h1>
            <p className="landing-lead">
              Everline membantu Anda mencatat progres harian, menyalakan api
              streak secara real-time, memantau kalender &amp; analitik, serta
              bersaing sehat di leaderboard global — dari HP maupun laptop.
            </p>

            <div className="landing-hero-actions">
              <button
                type="button"
                className="primary-button landing-btn-lg"
                onClick={onOpenAuth}
              >
                Masuk / Daftar Akun <span>→</span>
              </button>
              <button
                type="button"
                className="secondary-button landing-btn-lg"
                onClick={onGuestMode}
              >
                Coba Mode Tamu
              </button>
            </div>

            <div className="landing-hero-stats">
              <div>
                <strong>{registeredCount > 0 ? `${registeredCount} akun` : 'Multi-user'}</strong>
                <span>terhubung ke server global</span>
              </div>
              <div>
                <strong>100% privat</strong>
                <span>hanya pemilik akun bisa ubah streak</span>
              </div>
              <div>
                <strong>HP &amp; Laptop</strong>
                <span>sinkron langsung lewat browser</span>
              </div>
            </div>
          </div>

          {/* Preview Card mirroring reference right card */}
          <div className="landing-preview-card" aria-label="Pratinjau dashboard Everline">
            <div className="preview-card-head">
              <div className="preview-brand">
                <div className="brand-mark brand-lit preview-mark">
                  <Flame size={15} fill="currentColor" />
                </div>
                <span>Everline · Daily Streak</span>
              </div>
              <span className="preview-live-pill">
                <i /> Live
              </span>
            </div>

            <div className="preview-metric-label">Streak aktif saat ini</div>
            <div className="preview-metric-value">14 hari</div>
            <div className="preview-metric-sub">
              <span className="positive">Rekor terbaik 24 hari</span> ·
              Konsistensi <span className="preview-cyan">90%</span>
            </div>

            <div className="preview-progress-wrap">
              <div className="preview-progress-meta">
                <span>Milestone: Two-week flame</span>
                <span>14 / 14 hari</span>
              </div>
              <div className="progress-track">
                <i style={{ width: '100%' }} />
              </div>
            </div>

            <div className="preview-log-list">
              <div className="preview-log-item">
                <div className="preview-log-icon">
                  <Flame size={14} />
                </div>
                <div className="preview-log-text">
                  <strong>Deep Work — Fokus tanpa distraksi</strong>
                  <span>Hari ini · Refleksi harian</span>
                </div>
                <span className="preview-log-delta positive">+1 hari</span>
              </div>

              <div className="preview-log-item">
                <div className="preview-log-icon purple">
                  <Sparkles size={14} />
                </div>
                <div className="preview-log-text">
                  <strong>Build — Menyelesaikan fitur UI baru</strong>
                  <span>Kemarin · Terkunci</span>
                </div>
                <span className="preview-log-delta positive">+1 hari</span>
              </div>

              <div className="preview-log-item">
                <div className="preview-log-icon cyan">
                  <Zap size={14} />
                </div>
                <div className="preview-log-text">
                  <strong>Learning — Ringkasan materi 45 menit</strong>
                  <span>2 hari lalu · Terkunci</span>
                </div>
                <span className="preview-log-delta positive">+1 hari</span>
              </div>
            </div>

            <div className="preview-footnote">
              Ilustrasi pratinjau — akun baru Anda dimulai bersih dari 0 hari.
            </div>
          </div>
        </section>

        {/* Problem Section */}
        <section className="landing-section">
          <div className="landing-section-head">
            <h2 data-word-reveal="scroll">
              <SplitWords
                segments={[
                  { text: 'Susahnya bukan di niatnya.' },
                  { br: true },
                  { text: 'Di menjaganya tetap menyala.' },
                ]}
              />
            </h2>
            <p>
              Tiga hal yang paling sering bikin kebiasaan baik putus di tengah
              jalan — dan yang Everline bereskan.
            </p>
          </div>

          <div className="landing-grid-3">
            {PROBLEMS.map((item) => (
              <article key={item.code} className="landing-card">
                <span className="landing-kicker">{item.code}</span>
                <h3>{item.title}</h3>
                <p>{item.copy}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Bento Feature Grid */}
        <section id="fitur" className="landing-section">
          <div className="landing-section-head">
            <h2 data-word-reveal="scroll">
              <SplitWords
                segments={[
                  { text: 'Semua yang Anda butuhkan,' },
                  { br: true },
                  { text: 'dalam satu tempat.' },
                ]}
              />
            </h2>
            <p>
              Dibangun khusus untuk menjaga konsistensi harian — bukan catatan
              biasa yang mudah terlupakan.
            </p>
          </div>

          <div className="landing-bento">
            <article className="landing-card bento-wide">
              <div className="landing-icon-box">
                <Flame size={17} />
              </div>
              <h3>Check-in harian dalam hitungan detik</h3>
              <p>
                Tulis refleksi singkat, pilih kategori fokus, dan lihat animasi
                api menyala setiap kali streak Anda bertambah.
              </p>
              <ul className="landing-checks">
                <li>
                  <Check size={14} /> Kategori fokus terstruktur (Deep Work,
                  Learning, Build, Wellness)
                </li>
                <li>
                  <Check size={14} /> Efek api streak menyala saat progres harian
                  disimpan
                </li>
                <li>
                  <Check size={14} /> Riwayat refleksi lengkap bisa dicari dan
                  diedit kapan saja
                </li>
              </ul>
            </article>

            <article className="landing-card">
              <div className="landing-icon-box">
                <CalendarDays size={17} />
              </div>
              <h3>Kalender &amp; Heatmap 12 Minggu</h3>
              <p>
                Setiap hari aktif langsung terlihat di kalender bulanan dan grid
                84 hari sehingga ritme konsistensi Anda terbaca dalam sekali
                lihat.
              </p>
            </article>

            <article className="landing-card">
              <div className="landing-icon-box">
                <Trophy size={17} />
              </div>
              <h3>Leaderboard Global Asli</h3>
              <p>
                Peringkat dihitung langsung dari database server antar-pengguna
                terdaftar. Ikuti teman untuk saling menyemangati.
              </p>
            </article>

            <article className="landing-card">
              <div className="landing-icon-box">
                <BarChart3 size={17} />
              </div>
              <h3>Analitik &amp; Ritme Mingguan</h3>
              <p>
                Pantau tren 8 minggu terakhir, hari paling produktif dalam
                seminggu, serta distribusi fokus harian Anda.
              </p>
            </article>

            <article className="landing-card">
              <div className="landing-icon-box">
                <Award size={17} />
              </div>
              <h3>Achievement &amp; Streak Freeze</h3>
              <p>
                Buka 8 lencana pencapaian dan lindungi hari terlewat dengan
                token Streak Freeze agar momentum tetap aman.
              </p>
            </article>

            <article className="landing-card bento-wide">
              <div className="landing-icon-box">
                <Lock size={17} />
              </div>
              <h3>Aman di server, tidak ikut hilang bareng HP</h3>
              <p>
                Data akun disimpan di database server dengan autentikasi cookie
                aman. Ganti HP atau buka dari perangkat lain, seluruh riwayat
                tetap utuh.
              </p>
              <ul className="landing-checks">
                <li>
                  <Check size={14} /> Hanya pemilik akun yang bisa menyalakan
                  atau mengubah streaknya
                </li>
                <li>
                  <Check size={14} /> Anti-curang: check-in baru terkunci ke
                  hari ini untuk leaderboard yang adil
                </li>
              </ul>
            </article>

            <article className="landing-card">
              <div className="landing-icon-box">
                <Smartphone size={17} />
              </div>
              <h3>Dibuka dari HP, langsung jalan</h3>
              <p>
                Tanpa perlu install aplikasi apa-apa. Buka langsung dari browser
                HP maupun laptop dengan tampilan responsif yang nyaman.
              </p>
            </article>
          </div>
        </section>

        {/* Two Modes Comparison */}
        <section id="mode-akses" className="landing-section">
          <div className="landing-section-head">
            <h2 data-word-reveal="scroll">
              <SplitWords
                segments={[
                  { text: 'Dua mode, satu aturan jelas:' },
                  { br: true },
                  { text: 'Anda yang pegang kendali.' },
                ]}
              />
            </h2>
            <p>
              Pilih langsung masuk akun tersinkronisasi atau coba dulu secara
              lokal tanpa login.
            </p>
          </div>

          <div className="landing-modes-grid">
            <article className="landing-mode-card">
              <span className="mode-pill">MODE TAMU LOKAL</span>
              <h3>Langsung coba tanpa daftar</h3>
              <p>
                Cocok untuk mencoba antarmuka atau mencatat kebiasaan pribadi
                secara cepat di browser perangkat Anda sendiri.
              </p>
              <ul className="mode-list">
                <li>— Data tersimpan lokal di browser perangkat ini</li>
                <li>— Bebas eksplorasi kalender, analitik &amp; ekspor JSON</li>
                <li>— Tidak masuk ke papan peringkat global</li>
              </ul>
              <button
                type="button"
                className="secondary-button landing-mode-btn"
                onClick={onGuestMode}
              >
                Masuk sebagai Tamu
              </button>
            </article>

            <article className="landing-mode-card mode-featured">
              <span className="mode-pill featured-pill">MODE AKUN CLOUD</span>
              <h3>Streak Anda sinkron &amp; terlindungi</h3>
              <p>
                Login atau daftar akun untuk menyimpan progres ke server dan
                bergabung di Global Leaderboard bersama pengguna lainnya.
              </p>
              <ul className="mode-list">
                <li>— Sinkron otomatis antara browser HP dan laptop</li>
                <li>— Tampil di Global Leaderboard yang dihitung server</li>
                <li>— Hanya Anda yang dapat menyalakan atau mengubah streak</li>
              </ul>
              <button
                type="button"
                className="primary-button landing-mode-btn"
                onClick={onOpenAuth}
              >
                Masuk / Daftar Akun →
              </button>
            </article>
          </div>
        </section>

        {/* 3 Steps */}
        <section id="cara-kerja" className="landing-section">
          <div className="landing-section-head">
            <h2 data-word-reveal="scroll">
              <SplitWords segments={[{ text: 'Mulai dalam tiga langkah.' }]} />
            </h2>
            <p>
              Dari nol sampai membangun kebiasaan konsisten — tanpa ribet, tanpa
              pengaturan rumit.
            </p>
          </div>

          <div className="landing-grid-3">
            {STEPS.map((step) => (
              <article key={step.num} className="landing-card">
                <span className="landing-step-num">{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </article>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="landing-section">
          <div className="landing-section-head">
            <h2 data-word-reveal="scroll">
              <SplitWords
                segments={[{ text: 'Pertanyaan yang sering ditanyakan.' }]}
              />
            </h2>
          </div>

          <div className="landing-faq-list">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <article key={item.q} className="landing-faq-item">
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={16}
                      className={isOpen ? 'faq-chevron open' : 'faq-chevron'}
                    />
                  </button>
                  {isOpen && <p className="faq-answer">{item.a}</p>}
                </article>
              )
            })}
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="landing-bottom-cta">
          <div>
            <div className="demo-note landing-cta-note">
              <ShieldCheck size={14} /> Siap digunakan di HP &amp; Desktop
            </div>
            <h2 data-word-reveal="scroll">
              <SplitWords
                segments={[{ text: 'Siap menyalakan hari pertama Anda?' }]}
              />
            </h2>
            <p>
              Buat akun sekarang atau coba dulu lewat Mode Tamu dalam satu klik.
            </p>
          </div>
          <div className="landing-hero-actions">
            <button
              type="button"
              className="primary-button landing-btn-lg"
              onClick={onOpenAuth}
            >
              Masuk / Daftar Sekarang →
            </button>
          </div>
        </section>

        <footer className="footer landing-footer">
          <span>© 2026 Everline. Built for better habits.</span>
          <span>
            KEEP YOUR STREAK <i>✦</i>
          </span>
        </footer>
      </main>
    </div>
  )
}
