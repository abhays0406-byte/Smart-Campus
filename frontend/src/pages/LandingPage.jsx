import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, Phone, Mail, MapPin, BookOpen, GraduationCap, Award, Building2, ArrowRight } from 'lucide-react'

const topLinks = ['Anti-Ragging', 'NIRF', 'IQAC', 'Online Grievances Form', 'Junior Research Fellow', 'IEEE Student Branch', 'Career', 'Ideapad']
const navLinks = ['About', 'Programmes', 'Admission', 'Departments', 'Research', 'Clubs', 'Alumni', 'Placement', 'More']

const stats = [
  { value: '29+', label: 'Years of Excellence' },
  { value: '800+', label: 'Companies Visited' },
  { value: '91%', label: 'Total Eligible\nStudents Placed' },
  { value: '15K+', label: 'Alumni Network' },
]

const programs = [
  { icon: <BookOpen size={28} />, name: 'B.Tech', desc: 'CSE · IT · ME · CE · EE' },
  { icon: <GraduationCap size={28} />, name: 'MBA', desc: 'Finance · Marketing · HR' },
  { icon: <Award size={28} />, name: 'MCA', desc: 'Master of Computer Applications' },
  { icon: <Building2 size={28} />, name: 'M.Tech', desc: 'Advanced Engineering' },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="min-h-screen font-sans bg-white">

      {/* ── Top Bar ── */}
      <div className="bg-[#7B1113] text-white text-[11px] py-1.5 px-6 flex items-center justify-between">
        <div className="flex gap-5 overflow-x-auto whitespace-nowrap">
          {topLinks.map(l => (
            <span key={l} className="cursor-pointer hover:underline opacity-85 hover:opacity-100 transition">{l}</span>
          ))}
        </div>
        <div className="flex items-center gap-2 ml-6 shrink-0">
          <span className="text-white/30 mx-1 text-sm">|</span>
          <button
            onClick={() => navigate('/login')}
            className="bg-[#1C1C2E] text-white text-[12px] font-semibold px-5 py-[5px] rounded-full transition hover:bg-[#2a2a40]"
          >LMS</button>
          <button
            onClick={() => navigate('/login')}
            className="bg-[#B5541A] text-white text-[12px] font-semibold px-5 py-[5px] rounded-full transition hover:bg-[#9a4515]"
          >MIS</button>
        </div>
      </div>

      {/* ── Navbar ── */}
      <nav className={`bg-white px-6 py-2 flex items-center justify-between sticky top-0 z-50 transition-shadow ${scrolled ? 'shadow-md' : 'shadow-sm'}`}>
        {/* Logo group */}
        <div className="flex items-center gap-3">
          <img src="/images/ITMImage.jpg" alt="ITM Logo" className="h-14 w-auto object-contain" />
          <img src="/images/30years.png" alt="30 Years" className="h-12 w-auto object-contain" />
          <img src="/images/NBALogo.jpeg" alt="NBA Accredited" className="h-12 w-auto object-contain" />
        </div>

        {/* Nav links */}
        <div className="hidden lg:flex items-center gap-0.5 text-[13px] text-gray-700 font-medium">
          {navLinks.map(l => (
            <span key={l} className="hover:text-[#7B1113] cursor-pointer px-2.5 py-1.5 rounded hover:bg-gray-50 transition flex items-center gap-0.5">
              {l}
              {l !== 'Placement' && <ChevronDown size={11} className="opacity-40 mt-0.5" />}
            </span>
          ))}
        </div>

        {/* Login only */}
        <button
          onClick={() => navigate('/login')}
          className="flex items-center gap-2 bg-[#7B1113] hover:bg-[#5a0d0f] text-white px-6 py-2 rounded-full font-bold text-sm transition shadow-sm"
        >
          Login <ArrowRight size={15} />
        </button>
      </nav>

      {/* ── Hero ── */}
      <div className="relative h-[calc(100vh-88px)] overflow-hidden">
        <img
          src="/images/slider1.jpg"
          alt="ITM Campus"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />

        {/* Hero text */}
        <div className="relative z-10 h-full flex flex-col justify-center px-10 md:px-20 max-w-3xl">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm text-white/80 text-xs px-3 py-1 rounded-full mb-6 w-fit border border-white/20">
            <span className="w-1.5 h-1.5 bg-[#14B8A6] rounded-full animate-pulse" />
            Admissions Open 2025–26
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-white leading-tight drop-shadow-lg">
            Think Big.
          </h1>
          <h1 className="text-5xl md:text-7xl font-black leading-tight mb-6 drop-shadow-lg" style={{ color: '#E8A87C' }}>
            Think Beyond.
          </h1>
          <p className="text-white/70 text-base md:text-lg mb-10 max-w-lg leading-relaxed">
            At ITM Gwalior, we don't just follow the future — we architect it.
            Empowering a new generation of leaders to transcend boundaries and redefine excellence.
          </p>
          <div className="flex gap-4 flex-wrap">
            <button
              onClick={() => navigate('/login')}
              className="bg-white/10 backdrop-blur-sm hover:bg-white/20 border border-white/40 text-white px-8 py-3.5 font-bold text-xs tracking-[3px] uppercase transition"
            >
              LOGIN TO PORTAL
            </button>
          </div>
        </div>

        {/* Slide dots placeholder */}
        <div className="absolute bottom-24 left-10 md:left-20 flex gap-2 z-10">
          {[0, 1, 2].map(i => (
            <span key={i} className={`h-1.5 rounded-full transition-all ${i === 0 ? 'w-6 bg-white' : 'w-1.5 bg-white/40'}`} />
          ))}
        </div>

        {/* Stats bar */}
        <div className="absolute bottom-0 left-0 right-0 bg-black/50 backdrop-blur-sm">
          <div className="flex divide-x divide-white/10 max-w-5xl mx-auto">
            {stats.map(s => (
              <div key={s.label} className="flex-1 text-center py-5 px-3">
                <div className="text-2xl md:text-3xl font-black text-[#E8A87C]">{s.value}</div>
                <div className="text-white/55 text-[10px] mt-0.5 uppercase tracking-wider whitespace-pre-line leading-tight">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Programmes ── */}
      <div className="bg-gray-50 py-16 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <p className="text-[#7B1113] text-xs font-bold tracking-widest uppercase mb-2">What We Offer</p>
          <h2 className="text-3xl font-black text-[#142B4A] mb-8">Our Programmes</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {programs.map(p => (
              <div key={p.name}
                className="bg-white rounded-xl p-7 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all border border-gray-100 cursor-pointer group text-center">
                <div className="text-[#7B1113] flex justify-center mb-3 group-hover:scale-110 transition-transform">{p.icon}</div>
                <div className="font-black text-[#142B4A] text-xl mb-1">{p.name}</div>
                <div className="text-gray-400 text-xs">{p.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Portal Login Banner ── */}
      <div className="bg-[#142B4A] py-14 px-6 text-center">
        <p className="text-[#14B8A6] text-xs font-bold tracking-widest uppercase mb-2">Smart Campus MIS</p>
        <h2 className="text-2xl font-black text-white mb-2">Access Your Portal</h2>
        <p className="text-white/50 text-sm mb-8">Login with your credentials to access your academic dashboard</p>
        <div className="flex justify-center gap-3 flex-wrap mb-8">
          {['Student', 'Teacher', 'HOD', 'Dean', 'Director', 'Parent', 'Admin'].map(role => (
            <button
              key={role}
              onClick={() => navigate('/login')}
              className="bg-white/10 hover:bg-[#7B1113] text-white px-5 py-2 rounded-full text-sm font-semibold transition border border-white/20"
            >
              {role}
            </button>
          ))}
        </div>
        <button
          onClick={() => navigate('/login')}
          className="inline-flex items-center gap-2 bg-[#7B1113] hover:bg-[#5a0d0f] text-white px-10 py-3.5 font-bold text-sm tracking-widest uppercase transition rounded"
        >
          LOGIN TO PORTAL <ArrowRight size={16} />
        </button>
      </div>

      {/* ── Footer ── */}
      <footer className="bg-[#0a1628] text-white/50 py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-xs">
          <div>
            <div className="text-white font-black text-sm mb-1">ITM Gwalior — Smart Campus</div>
            <div className="text-white/40">Institute of Technology & Management, Gwalior</div>
          </div>
          <div className="flex flex-wrap justify-center gap-5">
            <span className="flex items-center gap-1.5"><MapPin size={12} /> NH-75, Turari, Gwalior, MP 474001</span>
            <span className="flex items-center gap-1.5"><Phone size={12} /> +91-751-2496700</span>
            <span className="flex items-center gap-1.5"><Mail size={12} /> info@itmgoi.in</span>
          </div>
          <div>© 2025 ITM Gwalior. All rights reserved.</div>
        </div>
      </footer>

    </div>
  )
}
