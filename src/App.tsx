import { motion } from "motion/react";
import { 
  ArrowRight, 
  CheckCircle2, 
  Users, 
  Zap, 
  Target, 
  ShieldCheck, 
  Star, 
  Mail, 
  ChevronRight, 
  Menu, 
  X,
  BookOpen,
  Calendar,
  MessageSquare,
  AlertCircle
} from "lucide-react";
import React, { useState, useEffect, createContext, useContext, ReactNode, FormEvent } from "react";
import { db, auth } from "./firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from "firebase/auth";

// --- Firebase Error Handling ---

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Auth Context ---

const AuthContext = createContext<{ user: User | null; loading: boolean }>({ user: null, loading: true });

const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return <AuthContext.Provider value={{ user, loading }}>{children}</AuthContext.Provider>;
};

// --- Error Boundary ---

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

class ErrorBoundary extends React.Component<any, any> {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      let message = "Something went wrong.";
      try {
        const parsed = JSON.parse(this.state.error.message);
        if (parsed.error.includes("insufficient permissions")) {
          message = "You don't have permission to perform this action.";
        }
      } catch (e) {
        // Not a JSON error
      }
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-xl text-center border border-slate-100">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-6" />
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Error Occurred</h2>
            <p className="text-slate-600 mb-8">{message}</p>
            <button 
              onClick={() => window.location.reload()}
              className="bg-orange-600 text-white px-8 py-3 rounded-xl font-bold w-full"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }
    return (this as any).props.children;
  }
}

// --- Components ---

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user } = useContext(AuthContext);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "bg-white/90 backdrop-blur-md shadow-sm py-3" : "bg-transparent py-5"}`}>
      <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center">
            <Zap className="text-white w-6 h-6" />
          </div>
          <span className={`text-2xl font-bold tracking-tight ${isScrolled ? "text-slate-900" : "text-white"}`}>AuraPeak</span>
        </div>
        
        <div className="hidden md:flex items-center gap-8">
          {["Programs", "About", "Success Stories", "Resources"].map((item) => (
            <a key={item} href={`#${item.toLowerCase().replace(" ", "-")}`} className={`text-sm font-medium transition-colors hover:text-orange-600 ${isScrolled ? "text-slate-600" : "text-white/80"}`}>
              {item}
            </a>
          ))}
          {user ? (
            <div className="flex items-center gap-3">
              <img src={user.photoURL || ""} alt={user.displayName || ""} className="w-8 h-8 rounded-full border border-orange-600/20" />
              <button onClick={() => auth.signOut()} className={`text-sm font-semibold ${isScrolled ? "text-slate-600" : "text-white"}`}>Sign Out</button>
            </div>
          ) : (
            <button 
              onClick={handleLogin}
              className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2.5 rounded-full text-sm font-semibold transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-orange-600/20"
            >
              Sign In
            </button>
          )}
        </div>

        <button className="md:hidden" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          {isMenuOpen ? <X className={isScrolled ? "text-slate-900" : "text-white"} /> : <Menu className={isScrolled ? "text-slate-900" : "text-white"} />}
        </button>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-full left-0 right-0 bg-white border-t border-slate-100 p-6 flex flex-col gap-4 md:hidden shadow-xl"
        >
          {["Programs", "About", "Success Stories", "Resources"].map((item) => (
            <a key={item} href={`#${item.toLowerCase().replace(" ", "-")}`} className="text-slate-600 font-medium py-2" onClick={() => setIsMenuOpen(false)}>
              {item}
            </a>
          ))}
          {!user && (
            <button onClick={handleLogin} className="bg-orange-600 text-white px-6 py-3 rounded-xl font-semibold w-full">
              Sign In
            </button>
          )}
        </motion.div>
      )}
    </nav>
  );
};

const Hero = () => {
  const { user } = useContext(AuthContext);
  
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  return (
    <section className="relative min-h-screen flex items-center pt-20 overflow-hidden bg-slate-950">
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-orange-600/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-orange-900/20 rounded-full blur-[120px]" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10 grid lg:grid-cols-2 gap-16 items-center">
        <motion.div 
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-600/10 border border-orange-600/20 mb-8">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
            </span>
            <span className="text-xs font-bold text-orange-500 uppercase tracking-widest">Join 2,500+ High-Performers</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-black text-white leading-[0.9] mb-8 tracking-tighter">
            OWN YOUR <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-orange-700 italic">FUTURE.</span>
          </h1>
          
          <p className="text-xl text-slate-400 mb-10 max-w-lg leading-relaxed">
            The science-backed framework to master your inner game, reclaim 20+ hours a week, and scale your impact without burnout.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mb-12">
            <button 
              onClick={() => document.getElementById('programs')?.scrollIntoView({ behavior: 'smooth' })}
              className="bg-orange-600 hover:bg-orange-700 text-white px-10 py-5 rounded-2xl font-black text-lg transition-all transform hover:scale-105 active:scale-95 shadow-2xl shadow-orange-600/40 flex items-center justify-center gap-3"
            >
              Start Your Transformation <ArrowRight className="w-6 h-6" />
            </button>
            {!user && (
              <button 
                onClick={handleLogin}
                className="bg-white/5 hover:bg-white/10 text-white border border-white/10 px-10 py-5 rounded-2xl font-bold text-lg transition-all backdrop-blur-sm"
              >
                Sign In with Google
              </button>
            )}
          </div>

          <div className="flex items-center gap-6 grayscale opacity-40 hover:opacity-100 transition-opacity duration-500">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] whitespace-nowrap">As featured in</span>
            <div className="flex gap-8 items-center">
              {["Forbes", "Inc.", "Wired", "FastCompany"].map(brand => (
                <span key={brand} className="text-white font-black text-lg tracking-tighter italic">{brand}</span>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="relative hidden lg:block"
        >
          <div className="relative z-10 rounded-[40px] overflow-hidden border border-white/10 shadow-2xl">
            <img 
              src="https://picsum.photos/seed/peak/800/1000" 
              alt="Peak Performance" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
          </div>
          
          {/* Floating Stats Card */}
          <motion.div 
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -bottom-10 -left-10 bg-white p-6 rounded-3xl shadow-2xl z-20 border border-slate-100"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center">
                <Zap className="text-orange-600 w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">40%</p>
                <p className="text-xs font-bold text-slate-500 uppercase">Avg. Revenue Growth</p>
              </div>
            </div>
            <div className="flex -space-x-3">
              {[1, 2, 3, 4].map(i => (
                <img key={i} src={`https://picsum.photos/seed/user${i}/100/100`} className="w-8 h-8 rounded-full border-2 border-white" referrerPolicy="no-referrer" />
              ))}
              <div className="w-8 h-8 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-slate-600">+2k</div>
            </div>
          </motion.div>

          <div className="absolute -top-10 -right-10 w-64 h-64 bg-orange-600/30 rounded-full blur-[100px] -z-10" />
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 w-full py-10 bg-white/5 backdrop-blur-md border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em] mb-8">Trusted by leaders at</p>
          <div className="flex flex-wrap justify-center items-center gap-x-16 gap-y-8 opacity-40 grayscale hover:grayscale-0 transition-all duration-500">
            {["Google", "Meta", "Amazon", "Tesla", "Netflix"].map((brand) => (
              <span key={brand} className="text-xl font-black text-white tracking-tighter">{brand}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

const Problem = () => (
  <section className="py-24 bg-white">
    <div className="max-w-7xl mx-auto px-6">
      <div className="text-center max-w-3xl mx-auto mb-20">
        <h2 className="text-sm font-bold text-orange-600 uppercase tracking-widest mb-4">The Reality Check</h2>
        <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">Success shouldn't feel like a slow burn to burnout.</h3>
        <p className="text-lg text-slate-600">Most high-achievers are running on a treadmill of "busy-ness" that leads nowhere. Does this sound familiar?</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {[
          { icon: Zap, title: "Mental Fog", desc: "You're working 12-hour days but feel like you're accomplishing nothing meaningful." },
          { icon: Target, title: "Lack of Focus", desc: "Shiny object syndrome is pulling you in ten directions, diluting your impact." },
          { icon: ShieldCheck, title: "Constant Stress", desc: "Your health and relationships are taking a backseat to a business that owns you." }
        ].map((item, i) => (
          <motion.div 
            key={i}
            whileInView={{ opacity: 1, y: 0 }}
            initial={{ opacity: 0, y: 20 }}
            viewport={{ once: true }}
            className="p-8 rounded-3xl bg-slate-50 border border-slate-100 hover:border-orange-200 transition-all group"
          >
            <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
              <item.icon className="w-7 h-7 text-orange-600" />
            </div>
            <h4 className="text-xl font-bold text-slate-900 mb-4">{item.title}</h4>
            <p className="text-slate-600 leading-relaxed">{item.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

const Solution = () => (
  <section id="programs" className="py-24 bg-white">
    <div className="max-w-7xl mx-auto px-6">
      <div className="text-center max-w-3xl mx-auto mb-20">
        <h2 className="text-sm font-bold text-orange-600 uppercase tracking-widest mb-4">The AuraPeak Method</h2>
        <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">A holistic approach to high performance.</h3>
        <p className="text-lg text-slate-600">We don't just teach productivity; we rewire your entire cognitive and physical architecture for sustained excellence.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Bento Grid Layout */}
        <div className="md:col-span-2 bg-slate-50 p-10 rounded-[40px] border border-slate-100 relative overflow-hidden group">
          <div className="relative z-10">
            <div className="w-14 h-14 bg-orange-600 rounded-2xl flex items-center justify-center mb-8 shadow-lg shadow-orange-600/20">
              <Target className="text-white w-8 h-8" />
            </div>
            <h4 className="text-3xl font-bold text-slate-900 mb-4">Cognitive Mastery</h4>
            <p className="text-slate-600 text-lg mb-8 max-w-md">Master the art of deep focus. Our neuro-plasticity protocols help you enter flow states on command and eliminate digital distractions forever.</p>
            <ul className="space-y-3">
              {["Flow State Induction", "Focus Architecture", "Dopamine Detox"].map(item => (
                <li key={item} className="flex items-center gap-3 text-slate-700 font-medium">
                  <CheckCircle2 className="w-5 h-5 text-orange-600" /> {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-orange-600/5 rounded-full blur-3xl -mb-20 -mr-20 group-hover:bg-orange-600/10 transition-colors" />
        </div>

        <div className="bg-slate-900 p-10 rounded-[40px] text-white flex flex-col justify-between group">
          <div>
            <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mb-8 backdrop-blur-sm border border-white/10">
              <Zap className="text-orange-500 w-8 h-8" />
            </div>
            <h4 className="text-3xl font-bold mb-4">Vitality & Energy</h4>
            <p className="text-slate-400">Optimize your biology. Learn the exact protocols for sleep, nutrition, and recovery used by elite athletes.</p>
          </div>
          <div className="mt-12 pt-8 border-t border-white/10">
            <p className="text-orange-500 font-bold text-sm uppercase tracking-widest">Sustained Power</p>
          </div>
        </div>

        <div className="bg-orange-600 p-10 rounded-[40px] text-white flex flex-col justify-between group">
          <div>
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mb-8 backdrop-blur-sm border border-white/20">
              <Users className="text-white w-8 h-8" />
            </div>
            <h4 className="text-3xl font-bold mb-4">Elite Network</h4>
            <p className="text-orange-100">You are the average of the five people you spend the most time with. Join a community of vetted high-performers.</p>
          </div>
          <div className="mt-12 pt-8 border-t border-white/20">
            <p className="text-white font-bold text-sm uppercase tracking-widest">Global Community</p>
          </div>
        </div>

        <div className="md:col-span-2 bg-slate-50 p-10 rounded-[40px] border border-slate-100 flex flex-col md:flex-row gap-12 items-center">
          <div className="flex-1">
            <div className="w-14 h-14 bg-slate-900 rounded-2xl flex items-center justify-center mb-8 shadow-lg">
              <ShieldCheck className="text-white w-8 h-8" />
            </div>
            <h4 className="text-3xl font-bold text-slate-900 mb-4">Strategic Resilience</h4>
            <p className="text-slate-600 text-lg">Build an antifragile mindset. Learn to thrive under pressure and turn every setback into a strategic advantage.</p>
          </div>
          <div className="flex-1 grid grid-cols-2 gap-4">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 text-center">
              <p className="text-2xl font-black text-orange-600">98%</p>
              <p className="text-[10px] font-bold text-slate-500 uppercase">Retention Rate</p>
            </div>
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 text-center">
              <p className="text-2xl font-black text-orange-600">10k+</p>
              <p className="text-[10px] font-bold text-slate-500 uppercase">Hours Coached</p>
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="mt-32">
        <div className="text-center mb-16">
          <h3 className="text-3xl font-bold text-slate-900 mb-4">Why AuraPeak is different.</h3>
          <p className="text-slate-600">Traditional coaching focuses on symptoms. We solve for the source.</p>
        </div>
        
        <div className="max-w-4xl mx-auto bg-white rounded-[40px] border border-slate-200 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-8 text-sm font-bold text-slate-400 uppercase tracking-widest">Feature</th>
                  <th className="p-8 text-sm font-bold text-slate-400 uppercase tracking-widest">Traditional</th>
                  <th className="p-8 text-sm font-bold text-orange-600 uppercase tracking-widest bg-orange-50/50">AuraPeak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { f: "Methodology", t: "Motivation-based", a: "Neuro-scientific" },
                  { f: "Support", t: "Monthly calls", a: "Daily 1-on-1 access" },
                  { f: "Focus", t: "Surface habits", a: "Cognitive architecture" },
                  { f: "Results", t: "Linear growth", a: "Exponential scaling" },
                  { f: "Community", t: "None/Passive", a: "Elite high-performer network" }
                ].map((row, i) => (
                  <tr key={i} className="group hover:bg-slate-50/50 transition-colors">
                    <td className="p-8 font-bold text-slate-900">{row.f}</td>
                    <td className="p-8 text-slate-500">{row.t}</td>
                    <td className="p-8 font-bold text-orange-600 bg-orange-50/30">{row.a}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </section>
);

const Programs = () => (
  <section id="programs" className="py-24 bg-slate-50">
    <div className="max-w-7xl mx-auto px-6">
      <div className="text-center max-w-3xl mx-auto mb-20">
        <h2 className="text-sm font-bold text-orange-600 uppercase tracking-widest mb-4">Our Programs</h2>
        <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">Choose your path to mastery.</h3>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {[
          { 
            title: "Peak Mindset Reset", 
            type: "Digital Course", 
            price: "$197", 
            desc: "A 4-week deep dive into cognitive optimization and habit formation.",
            features: ["20+ Video Lessons", "Actionable Workbooks", "Lifetime Access"]
          },
          { 
            title: "The Elite Mastermind", 
            type: "Group Coaching", 
            price: "$997", 
            desc: "Direct access to our framework with weekly live sessions and community.",
            features: ["Weekly Live Calls", "Private Slack Group", "Resource Library"],
            popular: true
          },
          { 
            title: "1-on-1 Peak Performance", 
            type: "Private Coaching", 
            price: "Custom", 
            desc: "Bespoke strategy for high-level executives and founders.",
            features: ["Daily Access", "Custom Strategy", "Quarterly Retreats"]
          }
        ].map((program, i) => (
          <div 
            key={i}
            className={`relative p-8 rounded-3xl bg-white border ${program.popular ? "border-orange-600 shadow-2xl shadow-orange-600/10 scale-105 z-10" : "border-slate-200 shadow-sm"} flex flex-col`}
          >
            {program.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-orange-600 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
                Most Popular
              </div>
            )}
            <div className="mb-8">
              <span className="text-orange-600 text-xs font-bold uppercase tracking-widest mb-2 block">{program.type}</span>
              <h4 className="text-2xl font-bold text-slate-900 mb-4">{program.title}</h4>
              <p className="text-slate-600 mb-6">{program.desc}</p>
              <div className="text-3xl font-black text-slate-900">{program.price}</div>
            </div>
            
            <ul className="space-y-4 mb-10 flex-grow">
              {program.features.map((f, j) => (
                <li key={j} className="flex items-center gap-3 text-slate-600 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-orange-600" />
                  {f}
                </li>
              ))}
            </ul>

            <button className={`w-full py-4 rounded-xl font-bold transition-all ${program.popular ? "bg-orange-600 text-white hover:bg-orange-700" : "bg-slate-900 text-white hover:bg-slate-800"}`}>
              Enroll Now
            </button>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const LeadMagnet = () => {
  const [step, setStep] = useState(1);
  const totalSteps = 2;
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      setStep(2);
      return;
    }
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "leads"), {
        name,
        email,
        createdAt: serverTimestamp(),
        source: "7-day-blueprint"
      });
      setIsSuccess(true);
      setEmail("");
      setName("");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "leads");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="resources" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="bg-slate-950 rounded-[40px] p-8 md:p-16 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-orange-600/20 to-transparent pointer-events-none" />
          
          <div className="grid md:grid-cols-2 gap-12 items-center relative z-10">
            <div>
              <div className="mb-8">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-[10px] font-bold text-orange-500 uppercase tracking-[0.2em]">Step {step} of {totalSteps}</span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">{Math.round((step / totalSteps) * 100)}% Complete</span>
                </div>
                <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(step / totalSteps) * 100}%` }}
                    className="h-full bg-orange-600"
                  />
                </div>
              </div>

              <h3 className="text-3xl md:text-5xl font-bold text-white mb-6 leading-tight">Get the "7-Day Peak Performance Blueprint" for Free.</h3>
              <p className="text-lg text-slate-400 mb-8">Join 15,000+ others who receive our weekly insights on mindset, productivity, and high-performance living.</p>
              
              {isSuccess ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-orange-600/20 border border-orange-600/30 p-6 rounded-2xl text-center"
                >
                  <CheckCircle2 className="w-12 h-12 text-orange-500 mx-auto mb-4" />
                  <h4 className="text-xl font-bold text-white mb-2">Check your inbox!</h4>
                  <p className="text-slate-400">The blueprint is on its way to your email.</p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  {step === 1 ? (
                    <motion.div
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                    >
                      <input 
                        type="text" 
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="What's your first name?" 
                        required
                        className="w-full bg-white/5 border border-white/10 rounded-full px-6 py-4 text-white focus:outline-none focus:border-orange-500"
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                    >
                      <input 
                        type="email" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Where should we send it?" 
                        required
                        className="w-full bg-white/5 border border-white/10 rounded-full px-6 py-4 text-white focus:outline-none focus:border-orange-500"
                      />
                    </motion.div>
                  )}
                  <button 
                    disabled={isSubmitting}
                    className="bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white px-8 py-4 rounded-full font-bold transition-all shadow-lg shadow-orange-600/20 whitespace-nowrap"
                  >
                    {isSubmitting ? "Processing..." : step === 1 ? "Next Step" : "Send Me The Blueprint"}
                  </button>
                </form>
              )}
              <p className="text-xs text-slate-500 mt-4">No spam. Just pure value. Unsubscribe anytime.</p>
            </div>
            
            <div className="hidden md:block">
              <div className="relative">
                <div className="w-full aspect-[4/5] bg-slate-800 rounded-2xl shadow-2xl transform rotate-3 flex flex-col p-8 border border-white/10">
                  <div className="w-12 h-12 bg-orange-600 rounded-lg mb-6 flex items-center justify-center">
                    <BookOpen className="text-white w-6 h-6" />
                  </div>
                  <div className="space-y-4">
                    <div className="h-4 bg-white/10 rounded w-3/4" />
                    <div className="h-4 bg-white/10 rounded w-full" />
                    <div className="h-4 bg-white/10 rounded w-5/6" />
                    <div className="h-4 bg-white/10 rounded w-1/2 mt-8" />
                  </div>
                  <div className="mt-auto pt-8 border-t border-white/5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-orange-600/20" />
                      <div className="h-3 bg-white/10 rounded w-24" />
                    </div>
                  </div>
                </div>
                <div className="absolute -bottom-6 -left-6 w-32 h-32 bg-orange-600/30 rounded-full blur-3xl" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const Footer = () => (
  <footer className="bg-slate-950 text-white py-20 border-t border-white/5">
    <div className="max-w-7xl mx-auto px-6">
      <div className="grid md:grid-cols-4 gap-12 mb-16">
        <div className="col-span-2">
          <div className="flex items-center gap-2 mb-6">
            <Zap className="text-orange-600 w-8 h-8" />
            <span className="text-2xl font-bold tracking-tight">AuraPeak</span>
          </div>
          <p className="text-slate-400 max-w-sm mb-8">
            Empowering the next generation of high-performers to master their inner game and build a life of purpose, focus, and impact.
          </p>
          <div className="flex gap-4">
            {["Twitter", "Instagram", "LinkedIn", "YouTube"].map((social) => (
              <a key={social} href="#" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-orange-600 transition-colors">
                <span className="sr-only">{social}</span>
                <div className="w-5 h-5 bg-slate-400 rounded-sm" />
              </a>
            ))}
          </div>
        </div>
        
        <div>
          <h5 className="font-bold mb-6">Programs</h5>
          <ul className="space-y-4 text-slate-400 text-sm">
            <li><a href="#" className="hover:text-orange-500 transition-colors">Mindset Reset</a></li>
            <li><a href="#" className="hover:text-orange-500 transition-colors">Elite Mastermind</a></li>
            <li><a href="#" className="hover:text-orange-500 transition-colors">Private Coaching</a></li>
            <li><a href="#" className="hover:text-orange-500 transition-colors">Corporate Training</a></li>
          </ul>
        </div>
        
        <div>
          <h5 className="font-bold mb-6">Company</h5>
          <ul className="space-y-4 text-slate-400 text-sm">
            <li><a href="#" className="hover:text-orange-500 transition-colors">About Us</a></li>
            <li><a href="#" className="hover:text-orange-500 transition-colors">Success Stories</a></li>
            <li><a href="#" className="hover:text-orange-500 transition-colors">Blog</a></li>
            <li><a href="#" className="hover:text-orange-500 transition-colors">Contact</a></li>
          </ul>
        </div>
      </div>
      
      <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
        <p>© 2026 AuraPeak Performance. All rights reserved.</p>
        <div className="flex gap-8">
          <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
        </div>
      </div>
    </div>
  </footer>
);

const CountdownTimer = () => {
  const [timeLeft, setTimeLeft] = useState({ hours: 2, minutes: 45, seconds: 0 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex gap-4 justify-center mb-8">
      {[
        { label: "Hours", value: timeLeft.hours },
        { label: "Mins", value: timeLeft.minutes },
        { label: "Secs", value: timeLeft.seconds }
      ].map((t, i) => (
        <div key={i} className="bg-slate-900 text-white p-4 rounded-2xl min-w-[80px]">
          <div className="text-2xl font-black">{t.value.toString().padStart(2, '0')}</div>
          <div className="text-[10px] uppercase font-bold text-slate-500">{t.label}</div>
        </div>
      ))}
    </div>
  );
};

const SalesPage = ({ onBack }: { onBack: () => void }) => (
  <div className="bg-white min-h-screen pt-24 pb-20">
    <div className="max-w-4xl mx-auto px-6">
      <button onClick={onBack} className="flex items-center gap-2 text-slate-500 hover:text-orange-600 transition-colors mb-8 group">
        <ArrowRight className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform" />
        Back to Home
      </button>

      <div className="text-center mb-16">
        <div className="inline-block bg-orange-100 text-orange-600 px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest mb-6">
          Limited Enrollment Open
        </div>
        <h1 className="text-4xl md:text-6xl font-black text-slate-900 mb-6 leading-tight">
          The Elite Mastermind: <br />
          <span className="text-orange-600">Scale Your Impact.</span>
        </h1>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-10">
          The only high-performance system designed specifically for entrepreneurs who want to reach 7-figures without sacrificing their soul.
        </p>
        <CountdownTimer />
      </div>

      <div className="aspect-video bg-slate-900 rounded-3xl mb-16 flex items-center justify-center relative overflow-hidden group cursor-pointer shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
        <div className="w-20 h-20 bg-orange-600 rounded-full flex items-center justify-center shadow-xl shadow-orange-600/40 group-hover:scale-110 transition-transform relative z-10">
          <Zap className="w-10 h-10 text-white fill-current" />
        </div>
        <p className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white font-bold tracking-widest uppercase text-xs z-10">Watch the 2-min Overview</p>
      </div>

      <div className="space-y-16">
        <section>
          <h2 className="text-3xl font-bold mb-8">What's Inside the Mastermind?</h2>
          <div className="grid gap-6">
            {[
              { title: "Module 1: The Peak Mindset Architecture", desc: "Rewire your brain for focus and eliminate the 'busy-ness' trap." },
              { title: "Module 2: High-Velocity Execution Systems", desc: "Build the exact workflows we use to manage 7-figure operations in 4 hours a day." },
              { title: "Module 3: Elite Vitality & Recovery", desc: "The science of sleep, nutrition, and bio-hacking for sustained energy." },
              { title: "Module 4: The Impact Framework", desc: "Scale your leadership and build a team that operates without you." }
            ].map((m, i) => (
              <div key={i} className="p-6 rounded-2xl bg-slate-50 border border-slate-100 flex gap-6">
                <div className="w-10 h-10 rounded-full bg-orange-600/10 text-orange-600 flex items-center justify-center font-bold flex-shrink-0">
                  {i + 1}
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2">{m.title}</h3>
                  <p className="text-slate-600">{m.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-orange-50 p-8 md:p-12 rounded-[32px] border border-orange-100">
          <h2 className="text-3xl font-bold mb-8 text-center">Exclusive Bonuses (Value $2,497)</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              "Private 1-on-1 Strategy Session",
              "The 90-Day Planner (Physical Copy)",
              "Lifetime Access to Resource Vault",
              "Monthly Guest Expert Workshops"
            ].map((b, i) => (
              <div key={i} className="flex items-center gap-3 bg-white p-4 rounded-xl shadow-sm">
                <Star className="w-5 h-5 text-orange-500 fill-current" />
                <span className="font-bold text-slate-800">{b}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="text-center py-12">
          <div className="inline-block bg-slate-900 text-white p-12 rounded-[40px] shadow-2xl relative overflow-hidden w-full">
            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-600/20 rounded-full blur-3xl" />
            <h2 className="text-4xl font-bold mb-4">Investment: $997</h2>
            <p className="text-slate-400 mb-8">Or 3 payments of $397. 30-day money-back guarantee.</p>
            <button className="bg-orange-600 hover:bg-orange-700 text-white px-12 py-5 rounded-full text-xl font-bold transition-all shadow-xl shadow-orange-600/30 transform hover:scale-105 active:scale-95">
              Secure Your Spot Now
            </button>
            <div className="mt-8 flex items-center justify-center gap-6 text-xs text-slate-500 uppercase tracking-widest font-bold">
              <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Secure Checkout</div>
              <div className="flex items-center gap-2"><Users className="w-4 h-4" /> 12 Spots Remaining</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
);

const Testimonials = () => (
  <section id="success-stories" className="py-24 bg-white">
    <div className="max-w-7xl mx-auto px-6">
      <div className="text-center max-w-3xl mx-auto mb-20">
        <h2 className="text-sm font-bold text-orange-600 uppercase tracking-widest mb-4">Success Stories</h2>
        <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">Real results from real high-performers.</h3>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {[
          {
            name: "Sarah Jenkins",
            role: "SaaS Founder",
            content: "AuraPeak completely changed how I approach my workday. I went from 60-hour weeks to 35, and my revenue actually increased by 40% because my focus is so much sharper.",
            image: "https://picsum.photos/seed/sarah/100/100"
          },
          {
            name: "David Chen",
            role: "Creative Director",
            content: "The cognitive mastery pillar was a game-changer for me. I finally have a system to enter deep work on command, which has been invaluable for my creative output.",
            image: "https://picsum.photos/seed/david/100/100"
          },
          {
            name: "Marcus Thorne",
            role: "E-commerce Entrepreneur",
            content: "The Elite Mastermind is the best investment I've made in myself. The community is top-tier and the frameworks are actually actionable, not just theory.",
            image: "https://picsum.photos/seed/marcus/100/100"
          }
        ].map((t, i) => (
          <div key={i} className="p-8 rounded-3xl bg-slate-50 border border-slate-100 relative">
            <div className="flex items-center gap-1 text-orange-500 mb-6">
              {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="w-4 h-4 fill-current" />)}
            </div>
            <p className="text-slate-700 italic mb-8 leading-relaxed">"{t.content}"</p>
            <div className="flex items-center gap-4">
              <img src={t.image} alt={t.name} className="w-12 h-12 rounded-full object-cover" referrerPolicy="no-referrer" />
              <div>
                <h5 className="font-bold text-slate-900">{t.name}</h5>
                <p className="text-slate-500 text-sm">{t.role}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const Authority = () => (
  <section id="about" className="py-24 bg-white">
    <div className="max-w-7xl mx-auto px-6">
      <div className="grid lg:grid-cols-2 gap-16 items-center">
        <div className="relative">
          <div className="aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl">
            <img src="https://picsum.photos/seed/coach/800/1000" alt="Coach" className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700" referrerPolicy="no-referrer" />
          </div>
          <div className="absolute -bottom-8 -right-8 bg-orange-600 text-white p-8 rounded-3xl shadow-xl max-w-xs">
            <p className="text-2xl font-black mb-2">10+ Years</p>
            <p className="text-sm font-medium text-orange-100">Experience in high-performance psychology and executive coaching.</p>
          </div>
        </div>
        
        <div>
          <h2 className="text-sm font-bold text-orange-600 uppercase tracking-widest mb-4">Meet Your Guide</h2>
          <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-8 leading-tight">I've spent a decade decoding the science of success.</h3>
          <p className="text-lg text-slate-600 mb-6">
            Hi, I'm Julian Peak. I've worked with Fortune 500 CEOs, Olympic athletes, and Silicon Valley founders to help them achieve what most think is impossible.
          </p>
          <p className="text-lg text-slate-600 mb-10">
            My mission is simple: to give you the tools and frameworks to master your inner game, so you can own your future and scale your impact without losing your sanity.
          </p>
          
          <div className="grid grid-cols-2 gap-8">
            <div>
              <p className="text-3xl font-black text-slate-900 mb-1">2,500+</p>
              <p className="text-sm text-slate-500 font-medium">Students Transformed</p>
            </div>
            <div>
              <p className="text-3xl font-black text-slate-900 mb-1">150M+</p>
              <p className="text-sm text-slate-500 font-medium">Revenue Generated for Clients</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
);

const StickyCTA = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsVisible(window.scrollY > 800);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <motion.div 
      initial={{ y: 100 }}
      animate={{ y: isVisible ? 0 : 100 }}
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-3rem)] max-w-lg"
    >
      <div className="bg-slate-900/90 backdrop-blur-md border border-white/10 p-4 rounded-2xl shadow-2xl flex items-center justify-between gap-4">
        <div className="hidden sm:block">
          <p className="text-white font-bold text-sm">Ready to transform?</p>
          <p className="text-slate-400 text-xs">Join the Elite Mastermind today.</p>
        </div>
        <button className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-xl text-sm font-bold flex-grow sm:flex-grow-0 transition-all shadow-lg shadow-orange-600/20">
          Start Now
        </button>
      </div>
    </motion.div>
  );
};

const Blog = () => (
  <section id="resources" className="py-24 bg-white">
    <div className="max-w-7xl mx-auto px-6">
      <div className="flex justify-between items-end mb-16">
        <div className="max-w-2xl">
          <h2 className="text-sm font-bold text-orange-600 uppercase tracking-widest mb-4">Insights & Strategy</h2>
          <h3 className="text-4xl font-bold text-slate-900">Latest from the Peak Performance Blog.</h3>
        </div>
        <button className="hidden md:flex items-center gap-2 text-orange-600 font-bold hover:gap-3 transition-all">
          View All Posts <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {[
          {
            title: "The 4-Hour Focus: How to Master Deep Work",
            category: "Productivity",
            image: "https://picsum.photos/seed/blog1/600/400"
          },
          {
            title: "Rewiring Your Brain for Consistency",
            category: "Mindset",
            image: "https://picsum.photos/seed/blog2/600/400"
          },
          {
            title: "The Science of High-Performance Sleep",
            category: "Vitality",
            image: "https://picsum.photos/seed/blog3/600/400"
          }
        ].map((post, i) => (
          <div key={i} className="group cursor-pointer">
            <div className="aspect-video rounded-2xl overflow-hidden mb-6">
              <img src={post.image} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
            </div>
            <span className="text-orange-600 text-xs font-bold uppercase tracking-widest mb-3 block">{post.category}</span>
            <h4 className="text-xl font-bold text-slate-900 group-hover:text-orange-600 transition-colors">{post.title}</h4>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const Contact = () => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    message: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "contactMessages"), {
        ...formData,
        createdAt: serverTimestamp()
      });
      setIsSuccess(true);
      setFormData({ firstName: "", lastName: "", email: "", message: "" });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "contactMessages");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-24 bg-slate-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16">
          <div>
            <h2 className="text-sm font-bold text-orange-600 uppercase tracking-widest mb-4">Get In Touch</h2>
            <h3 className="text-4xl font-bold text-slate-900 mb-6">Have questions? We're here to help.</h3>
            <p className="text-lg text-slate-600 mb-10">Whether you're curious about a program or just want to say hi, our team is ready to support your journey.</p>
            
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                  <Mail className="text-orange-600 w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Email Us</p>
                  <p className="text-slate-900 font-bold">hello@aurapeak.com</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                  <Calendar className="text-orange-600 w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Book a Call</p>
                  <p className="text-slate-900 font-bold">Schedule a free 15-min discovery session</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-8 md:p-10 rounded-[32px] shadow-xl shadow-slate-200/50 border border-slate-100">
            {isSuccess ? (
              <div className="text-center py-12">
                <CheckCircle2 className="w-16 h-16 text-orange-600 mx-auto mb-6" />
                <h4 className="text-2xl font-bold text-slate-900 mb-4">Message Sent!</h4>
                <p className="text-slate-600 mb-8">Thanks for reaching out. We'll get back to you within 24 hours.</p>
                <button 
                  onClick={() => setIsSuccess(false)}
                  className="text-orange-600 font-bold hover:underline"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700 ml-1">First Name</label>
                    <input 
                      type="text" 
                      required
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 transition-colors" 
                      placeholder="John" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700 ml-1">Last Name</label>
                    <input 
                      type="text" 
                      required
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 transition-colors" 
                      placeholder="Doe" 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 ml-1">Email Address</label>
                  <input 
                    type="email" 
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 transition-colors" 
                    placeholder="john@example.com" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 ml-1">How can we help?</label>
                  <textarea 
                    rows={4} 
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 transition-colors" 
                    placeholder="Tell us about your goals..."
                  ></textarea>
                </div>
                <button 
                  disabled={isSubmitting}
                  className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white py-4 rounded-xl font-bold transition-all shadow-lg shadow-orange-600/20"
                >
                  {isSubmitting ? "Sending..." : "Send Message"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

const LiveNotification = () => {
  const [visible, setVisible] = useState(false);
  const [notification, setNotification] = useState({ name: "", action: "" });

  const notifications = [
    { name: "Sarah J.", action: "just joined the Elite Mastermind" },
    { name: "Marcus T.", action: "reclaimed 15 hours this week" },
    { name: "David C.", action: "just downloaded the Blueprint" },
    { name: "Elena R.", action: "started Peak Mindset Reset" },
  ];

  useEffect(() => {
    const showRandom = () => {
      const random = notifications[Math.floor(Math.random() * notifications.length)];
      setNotification(random);
      setVisible(true);
      setTimeout(() => setVisible(false), 5000);
    };

    const timer = setInterval(showRandom, 15000);
    setTimeout(showRandom, 3000); // Initial show
    return () => clearInterval(timer);
  }, []);

  return (
    <motion.div 
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: visible ? 0 : -100, opacity: visible ? 1 : 0 }}
      className="fixed bottom-6 left-6 z-50 hidden md:flex items-center gap-4 bg-white p-4 rounded-2xl shadow-2xl border border-slate-100"
    >
      <div className="w-10 h-10 bg-orange-600 rounded-full flex items-center justify-center flex-shrink-0">
        <Users className="text-white w-5 h-5" />
      </div>
      <div>
        <p className="text-xs font-bold text-slate-900">{notification.name}</p>
        <p className="text-[10px] text-slate-500">{notification.action}</p>
      </div>
    </motion.div>
  );
};

export default function App() {
  const [view, setView] = useState<"home" | "sales">("home");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <div className="min-h-screen bg-white font-sans selection:bg-orange-100 selection:text-orange-900">
          {view === "sales" ? (
            <SalesPage onBack={() => setView("home")} />
          ) : (
            <>
              <Navbar />
              <Hero />
              <Problem />
              <Solution />
              <Authority />
              <Testimonials />
              <section id="programs" className="py-24 bg-slate-50">
                <div className="max-w-7xl mx-auto px-6">
                  <div className="text-center max-w-3xl mx-auto mb-20">
                    <h2 className="text-sm font-bold text-orange-600 uppercase tracking-widest mb-4">Our Programs</h2>
                    <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">Choose your path to mastery.</h3>
                  </div>

                  <div className="grid md:grid-cols-3 gap-8 mb-16">
                    {[
                      { 
                        title: "Peak Mindset Reset", 
                        type: "Digital Course", 
                        price: "$197", 
                        value: "$497",
                        desc: "A 4-week deep dive into cognitive optimization and habit formation.",
                        features: ["20+ Video Lessons", "Actionable Workbooks", "Lifetime Access"]
                      },
                      { 
                        title: "The Elite Mastermind", 
                        type: "Group Coaching", 
                        price: "$997", 
                        value: "$2,497",
                        desc: "Direct access to our framework with weekly live sessions and community.",
                        features: ["Weekly Live Calls", "Private Slack Group", "Resource Library"],
                        popular: true,
                        action: () => setView("sales")
                      },
                      { 
                        title: "1-on-1 Peak Performance", 
                        type: "Private Coaching", 
                        price: "Custom", 
                        value: "Priceless",
                        desc: "Bespoke strategy for high-level executives and founders.",
                        features: ["Daily Access", "Custom Strategy", "Quarterly Retreats"]
                      }
                    ].map((program, i) => (
                      <div 
                        key={i}
                        className={`relative p-8 rounded-3xl bg-white border ${program.popular ? "border-orange-600 shadow-2xl shadow-orange-600/10 scale-105 z-10" : "border-slate-200 shadow-sm"} flex flex-col`}
                      >
                        {program.popular && (
                          <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-orange-600 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
                            Most Popular
                          </div>
                        )}
                        <div className="mb-8">
                          <span className="text-orange-600 text-xs font-bold uppercase tracking-widest mb-2 block">{program.type}</span>
                          <h4 className="text-2xl font-bold text-slate-900 mb-4">{program.title}</h4>
                          <p className="text-slate-600 mb-6">{program.desc}</p>
                          <div className="flex items-baseline gap-2">
                            <div className="text-3xl font-black text-slate-900">{program.price}</div>
                            <div className="text-sm text-slate-400 line-through font-bold">{program.value}</div>
                          </div>
                        </div>
                        
                        <ul className="space-y-4 mb-10 flex-grow">
                          {program.features.map((f, j) => (
                            <li key={j} className="flex items-center gap-3 text-slate-600 text-sm">
                              <CheckCircle2 className="w-4 h-4 text-orange-600" />
                              {f}
                            </li>
                          ))}
                        </ul>

                        <button 
                          onClick={program.action}
                          className={`w-full py-4 rounded-xl font-bold transition-all ${program.popular ? "bg-orange-600 text-white hover:bg-orange-700" : "bg-slate-900 text-white hover:bg-slate-800"}`}
                        >
                          {program.action ? "Learn More" : "Enroll Now"}
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="bg-orange-50 rounded-3xl p-8 border border-orange-100 flex flex-col md:flex-row items-center gap-8 justify-between">
                    <div className="flex items-center gap-6">
                      <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-sm">
                        <ShieldCheck className="w-8 h-8 text-orange-600" />
                      </div>
                      <div>
                        <h4 className="text-xl font-bold text-slate-900">100% Risk-Free Guarantee</h4>
                        <p className="text-slate-600">If you don't see measurable results in 30 days, we'll refund every penny. No questions asked.</p>
                      </div>
                    </div>
                    <button className="whitespace-nowrap px-8 py-4 bg-white text-slate-900 font-bold rounded-xl border border-slate-200 hover:border-orange-600 transition-colors">
                      Read Guarantee Policy
                    </button>
                  </div>
                </div>
              </section>
              <Blog />
              <Contact />
              <LeadMagnet />
              <Footer />
              <StickyCTA />
              <LiveNotification />
            </>
          )}
        </div>
      </AuthProvider>
    </ErrorBoundary>
  );
}
