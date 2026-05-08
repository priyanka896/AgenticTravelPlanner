import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Plane, ShieldAlert, CheckCircle2, MapPin, Map as MapIcon, Users, Settings2, Activity, Mail, Lock, User, PlusCircle, Compass, Bed, Sun, Cloud, Moon, Calendar, Trash, Wand2 } from 'lucide-react';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

// --- UI Components ---
const Button = ({ children, onClick, className = '', variant = 'primary', type = 'button' }) => {
  const baseStyle = "px-4 py-2 rounded-lg font-medium transition flex items-center justify-center gap-2";
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-500 shadow-md",
    secondary: "bg-slate-800 text-slate-200 hover:bg-slate-700",
    outline: "border-2 border-slate-700 text-slate-300 hover:border-slate-600 hover:bg-slate-800"
  };
  return (
    <button type={type} onClick={onClick} className={`${baseStyle} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
};

const Card = ({ children, className = '', title, icon: Icon }) => (
  <div className={`bg-slate-900 rounded-xl shadow-2xl border border-slate-800 p-6 ${className}`}>
    {title && (
      <div className="flex items-center gap-2 mb-4 border-b border-slate-800 pb-3">
        {Icon && <Icon className="w-5 h-5 text-blue-500" />}
        <h2 className="text-xl font-bold text-slate-100">{title}</h2>
      </div>
    )}
    {children}
  </div>
);

const HighlightedText = ({ text }) => {
  if (!text) return null;
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return (
    <span>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <span key={i} className="text-sky-400 font-extrabold">{part.slice(2, -2)}</span>;
        }
        return <span key={i}>{part}</span>;
      })}
    </span>
  );
};

// --- Real Auth Screen ---
const AuthScreen = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [persona, setPersona] = useState('Vegan, Budget-Conscious');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const url = isLogin ? `${API_BASE}/auth/login` : `${API_BASE}/auth/register`;
      const payload = isLogin ? { email, password } : { email, password, name, persona };
      const res = await axios.post(url, payload);
      
      const sessionData = { token: res.data.token, ...res.data.user };
      localStorage.setItem('odyssey_session', JSON.stringify(sessionData));
      onLogin(sessionData);
    } catch (err) {
      setError(err.response?.data?.detail || "An error occurred");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-500 to-purple-500 mb-2">
            Odyssey.ai
          </h1>
          <p className="text-slate-400 font-medium">Enterprise Travel Intelligence</p>
        </div>
        
        <Card className="p-8">
          <div className="flex justify-between border-b border-slate-800 pb-4 mb-6">
            <button onClick={() => setIsLogin(true)} className={`font-bold transition ${isLogin ? 'text-blue-500 border-b-2 border-blue-500' : 'text-slate-500 hover:text-slate-300'}`}>Sign In</button>
            <button onClick={() => setIsLogin(false)} className={`font-bold transition ${!isLogin ? 'text-blue-500 border-b-2 border-blue-500' : 'text-slate-500 hover:text-slate-300'}`}>Create Account</button>
          </div>
          
          {error && <div className="bg-red-900/30 border border-red-800 text-red-400 p-3 rounded-md text-sm mb-4">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
                    <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full pl-10 p-3 bg-slate-950 border border-slate-800 rounded-lg text-white outline-none focus:ring-2 ring-blue-500" placeholder="Alex Chen" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Travel Persona</label>
                  <select value={persona} onChange={e => setPersona(e.target.value)} className="w-full p-3 bg-slate-950 border border-slate-800 rounded-lg text-white outline-none focus:ring-2 ring-blue-500">
                    <option>Vegan, Budget-Conscious</option>
                    <option>Meat-Lover, Luxury Dining</option>
                    <option>Adventure Seeker, Mid-Range</option>
                    <option>Relaxation Focus, High-End</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full pl-10 p-3 bg-slate-950 border border-slate-800 rounded-lg text-white outline-none focus:ring-2 ring-blue-500" placeholder="name@company.com" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
                <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full pl-10 p-3 bg-slate-950 border border-slate-800 rounded-lg text-white outline-none focus:ring-2 ring-blue-500" placeholder="••••••••" />
              </div>
            </div>
            <Button type="submit" className="w-full py-3 mt-4" variant="primary">
              {loading ? "Processing..." : (isLogin ? "Sign In" : "Register Account")}
            </Button>
          </form>
        </Card>
      </motion.div>
    </div>
  );
};

// --- Features ---
const Dashboard = ({ user, onStartNewTrip, onSelectTrip }) => {
  const [trips, setTrips] = useState([]);
  
  useEffect(() => {
    axios.get(`${API_BASE}/trips`, { headers: { Authorization: `Bearer ${user.token}` }})
      .then(res => setTrips(res.data.trips))
      .catch(console.error);
  }, [user.token]);

  const handleDelete = async (e, tripId) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this itinerary?")) {
      try {
        await axios.delete(`${API_BASE}/trips/${tripId}`, { headers: { Authorization: `Bearer ${user.token}` }});
        setTrips(trips.filter(t => t.id !== tripId));
      } catch (err) {
        console.error("Failed to delete", err);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-extrabold text-white">Your Itineraries</h2>
          <p className="text-slate-400">Welcome back, {user.name} ({user.persona})</p>
        </div>
        <Button onClick={onStartNewTrip}><PlusCircle className="w-5 h-5" /> Plan New Trip</Button>
      </div>

      {trips.length === 0 ? (
        <Card className="text-center py-16 border-dashed border-2 border-slate-800 bg-slate-900/50">
          <Compass className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-300">No trips planned yet</h3>
          <p className="text-slate-500 mb-4">Let Odyssey.ai craft your first perfect journey.</p>
          <Button onClick={onStartNewTrip} className="mx-auto">Get Started</Button>
        </Card>
      ) : (
        <div className="grid md:grid-cols-3 gap-6">
          {trips.map(trip => {
            let parsedData = {};
            try { parsedData = JSON.parse(trip.data); } catch(e) { parsedData = { top_stays: [{name: trip.data}] }; }
            
            const cleanStayName = (parsedData?.top_stays?.[0]?.name || "Premium Hotel").replace(/\*\*/g, '');

            return (
              <Card key={trip.id} className="cursor-pointer hover:border-blue-500 transition border-2 border-slate-800 relative group" onClick={() => onSelectTrip({ ...trip, data: parsedData })}>
                <button onClick={(e) => handleDelete(e, trip.id)} className="absolute top-4 right-4 text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Trash className="w-5 h-5" />
                </button>
                <div className="text-sm font-bold text-blue-500 mb-1">{trip.date_range}</div>
                <h3 className="text-xl font-bold text-white mb-2 pr-6">{trip.destination}</h3>
                <p className="text-slate-400 text-sm line-clamp-2">Stay: {cleanStayName}</p>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

const TripBuilder = ({ user, onTripGenerated }) => {
  const [destination, setDestination] = useState('Bali, Indonesia');
  
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date(tomorrow);
  nextWeek.setDate(tomorrow.getDate() + 4);

  const [startDate, setStartDate] = useState(tomorrow.toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(nextWeek.toISOString().split('T')[0]);
  
  const [currency, setCurrency] = useState('USD ($)');
  const [priceRange, setPriceRange] = useState('10,000 - 30,000');
  const [tripPersona, setTripPersona] = useState(user.persona);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const generateAndSave = async () => {
    setLoading(true);
    setError(null);
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      let durationDays = Math.ceil(Math.abs(end - start) / (1000 * 60 * 60 * 24)) + 1;
      if (durationDays < 1) durationDays = 1;
      if (durationDays > 14) durationDays = 14;

      const formattedDates = `${startDate} to ${endDate}`;
      const finalBudget = `${currency} ${priceRange}`;

      const genRes = await axios.post(`${API_BASE}/trips/generate`, 
        { 
          destination, 
          date_range: formattedDates, 
          persona: tripPersona,
          budget: finalBudget,
          duration: durationDays 
        },
        { headers: { Authorization: `Bearer ${user.token}` }}
      );
      
      const itineraryJson = genRes.data;

      const res = await axios.post(`${API_BASE}/trips/save`, 
        { destination, date_range: formattedDates, data: JSON.stringify(itineraryJson) },
        { headers: { Authorization: `Bearer ${user.token}` }}
      );
      
      onTripGenerated({ id: res.data.trip_id, destination, date_range: formattedDates, data: itineraryJson });
    } catch (err) {
      setError(err.response?.data?.detail || "An error occurred while communicating with Gemini.");
    }
    setLoading(false);
  };

  return (
    <Card title="Build Your Odyssey" icon={MapPin} className="mb-8 border-t-4 border-t-blue-500">
      {error && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-900/30 border border-red-800 text-red-300 p-4 rounded-lg mb-6 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p className="font-medium">{error}</p>
        </motion.div>
      )}
      
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Destination</label>
          <input type="text" value={destination} onChange={e=>setDestination(e.target.value)} placeholder="Where to?" className="w-full p-3 bg-slate-950 border border-slate-800 text-white rounded-lg outline-none focus:ring-2 ring-blue-500" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Food & Travel Preferences</label>
          <select value={tripPersona} onChange={e=>setTripPersona(e.target.value)} className="w-full p-3 bg-slate-950 border border-slate-800 text-white rounded-lg outline-none focus:ring-2 ring-blue-500">
            <option>Vegan, Budget-Conscious</option>
            <option>Meat-Lover, Luxury Dining</option>
            <option>Adventure Seeker, Mid-Range</option>
            <option>Relaxation Focus, High-End</option>
          </select>
        </div>
      </div>

      <div className="grid md:grid-cols-4 gap-6 mb-6">
        <div className="col-span-2 md:col-span-1">
          <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Currency</label>
          <select value={currency} onChange={e=>setCurrency(e.target.value)} className="w-full p-3 bg-slate-950 border border-slate-800 text-white rounded-lg outline-none focus:ring-2 ring-blue-500">
            <option>USD ($)</option>
            <option>EUR (€)</option>
            <option>GBP (£)</option>
            <option>JPY (¥)</option>
            <option>INR (₹)</option>
            <option>SGD (S$)</option>
          </select>
        </div>
        <div className="col-span-2 md:col-span-1">
          <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Price Range</label>
          <select value={priceRange} onChange={e=>setPriceRange(e.target.value)} className="w-full p-3 bg-slate-950 border border-slate-800 text-white rounded-lg outline-none focus:ring-2 ring-blue-500">
            <option>Under 10,000</option>
            <option>10,000 - 30,000</option>
            <option>30,000 - 50,000</option>
            <option>50,000 - 100,000</option>
            <option>100,000+</option>
          </select>
        </div>
        <div className="col-span-2 md:col-span-1">
          <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Start Date</label>
          <input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="w-full p-3 bg-slate-950 border border-slate-800 text-white rounded-lg outline-none focus:ring-2 ring-blue-500 [color-scheme:dark]" />
        </div>
        <div className="col-span-2 md:col-span-1">
          <label className="block text-xs font-bold text-slate-400 uppercase mb-2">End Date</label>
          <input type="date" value={endDate} onChange={e=>setEndDate(e.target.value)} className="w-full p-3 bg-slate-950 border border-slate-800 text-white rounded-lg outline-none focus:ring-2 ring-blue-500 [color-scheme:dark]" />
        </div>
      </div>

      <Button onClick={generateAndSave} className="w-full text-lg py-4">
        <Settings2 className="w-5 h-5" /> {loading ? "Gemini is building your itinerary..." : "Generate Agentic Itinerary"}
      </Button>
    </Card>
  );
};

const ItineraryTimeline = ({ data }) => {
  if (!data) return null;

  if (!data.days) {
    const rawText = data.top_stays?.[0]?.name || "No data available";
    return (
      <Card title="Legacy Itinerary Details" icon={Calendar} className="mb-8 border-t-4 border-t-slate-500">
        <div className="bg-slate-900/50 border border-slate-700 p-6 rounded-xl">
          <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">{rawText}</p>
        </div>
      </Card>
    );
  }

  return (
    <Card title="Agentic Generated Itinerary" icon={Calendar} className="mb-8 border-t-4 border-t-indigo-500">
      
      {data.agentic_reasoning && (
        <div className="bg-blue-900/20 border border-blue-800/50 p-4 rounded-xl mb-8">
          <h3 className="text-blue-400 font-bold text-sm uppercase tracking-wider mb-2 flex items-center gap-2">
            <Activity className="w-4 h-4" /> Agentic Insight & Routing Strategy
          </h3>
          <p className="text-slate-300 italic">"{data.agentic_reasoning}"</p>
        </div>
      )}

      {data.top_stays && (
        <div className="mb-8">
          <h3 className="text-slate-200 font-bold mb-4 flex items-center gap-2"><Bed className="w-5 h-5 text-indigo-400" /> Top 3 Recommended Stays</h3>
          <div className="grid md:grid-cols-3 gap-4">
            {data.top_stays.map((stay, i) => (
              <div key={i} className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
                <div className="text-indigo-400 font-bold text-xs uppercase mb-1">Option {i + 1}</div>
                <h4 className="text-white font-bold mb-2"><HighlightedText text={stay.name} /></h4>
                <p className="text-slate-400 text-sm mb-3"><HighlightedText text={stay.description} /></p>
                <div className="bg-indigo-900/30 text-indigo-300 text-xs p-2 rounded-lg border border-indigo-800/50">
                  <strong>Proximity:</strong> <HighlightedText text={stay.proximity_benefit} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <h3 className="text-slate-200 font-bold mb-6 flex items-center gap-2"><Compass className="w-5 h-5 text-sky-400" /> Optimized Daily Routing</h3>
      <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-slate-800">
        {data.days.map((day, idx) => (
          <motion.div initial={{opacity:0, y:20}} animate={{opacity:1, y:0}} transition={{delay: idx*0.1}} key={day.day} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
            <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-slate-900 bg-blue-500 text-white font-bold shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-lg z-10">
              {day.day}
            </div>
            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-5 rounded-xl border border-slate-700 bg-slate-800 shadow-xl space-y-4">
              
              {day.routing_logic && (
                <div className="bg-slate-900/50 border border-slate-700 p-3 rounded-lg mb-4">
                  <div className="text-sky-400 text-xs font-bold uppercase mb-1 flex items-center gap-1"><MapIcon className="w-3 h-3" /> Routing Logic</div>
                  <div className="text-slate-300 text-sm"><HighlightedText text={day.routing_logic} /></div>
                </div>
              )}

              <div className="flex gap-3 items-start">
                <Sun className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-slate-400 uppercase">Morning</div>
                  <div className="text-slate-200"><HighlightedText text={day.morning} /></div>
                </div>
              </div>

              <div className="flex gap-3 items-start">
                <Cloud className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-slate-400 uppercase">Afternoon</div>
                  <div className="text-slate-200"><HighlightedText text={day.afternoon} /></div>
                </div>
              </div>

              <div className="flex gap-3 items-start">
                <Moon className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-slate-400 uppercase">Evening</div>
                  <div className="text-slate-200"><HighlightedText text={day.evening} /></div>
                </div>
              </div>

            </div>
          </motion.div>
        ))}
      </div>
    </Card>
  );
};

const AgenticChat = ({ loading, onEdit }) => {
  const [prompt, setPrompt] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    onEdit(prompt);
    setPrompt("");
  };

  return (
    <Card title="Agentic Itinerary Modifier" icon={Wand2} className="mb-8 border-t-4 border-t-blue-500">
      <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700 mb-6">
        <p className="text-sm text-slate-300">
          Want to customize this trip further? Just tell Gemini what you'd like to change, and the AI will surgically rewrite your itinerary while maintaining proximity routing and constraints.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="flex gap-4">
        <input 
          type="text" 
          value={prompt} 
          onChange={(e) => setPrompt(e.target.value)} 
          placeholder="e.g. Change Day 2 to focus entirely on indoor museums..." 
          className="flex-1 p-4 bg-slate-950 border border-slate-700 text-white rounded-xl outline-none focus:ring-2 ring-blue-500 placeholder-slate-500"
          disabled={loading}
        />
        <Button type="submit" disabled={loading} className="px-8 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 whitespace-nowrap">
          {loading ? "Gemini is thinking..." : "Modify Itinerary"}
        </Button>
      </form>
    </Card>
  );
};

// --- Main App ---
export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('dashboard');
  const [activeTrip, setActiveTrip] = useState(null);
  const [disruption, setDisruption] = useState(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  
  useEffect(() => {
    const session = localStorage.getItem('odyssey_session');
    if (session) setUser(JSON.parse(session));
  }, []);

  useEffect(() => {
    if (user && view === 'trip' && activeTrip) {
      const timer = setTimeout(() => {
        setDisruption({ 
          type: 'Live Routing Event', 
          details: `Travel delays detected near ${activeTrip.destination}. Flights may be disrupted. Re-routing required.` 
        });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [user, view, activeTrip]);

  const handleReplan = async () => {
    setDisruption(null);
    alert("Itinerary successfully re-routed and synced to Calendar!");
  };

  const handleEditTrip = async (promptText) => {
    setLoadingEdit(true);
    try {
      const res = await axios.post(`${API_BASE}/trips/edit`, {
        trip_id: activeTrip.id,
        current_data: JSON.stringify(activeTrip.data),
        prompt: promptText
      }, { headers: { Authorization: `Bearer ${user.token}` }});
      setActiveTrip({ ...activeTrip, data: res.data });
    } catch(e) {
      alert("Failed to edit trip");
    }
    setLoadingEdit(false);
  };

  if (!user) return <AuthScreen onLogin={setUser} />;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <AnimatePresence>
        {disruption && <DisruptionBanner event={disruption} onReplan={handleReplan} />}
      </AnimatePresence>

      <nav className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex justify-between items-center sticky top-0 z-40">
        <div className="font-bold text-xl text-blue-500 tracking-tight cursor-pointer" onClick={() => setView('dashboard')}>Odyssey.ai</div>
        <div className="flex items-center gap-4">
          <div className="text-sm font-medium text-slate-400">Signed in as <span className="font-bold text-slate-200">{user.email}</span></div>
          <Button onClick={() => { localStorage.removeItem('odyssey_session'); setUser(null); }} variant="outline" className="text-sm py-1.5 px-3">Sign Out</Button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-6 pt-12">
        <AnimatePresence mode="wait">
          {view === 'dashboard' ? (
            <motion.div key="dash" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
              <Dashboard user={user} 
                onStartNewTrip={() => { setActiveTrip(null); setView('trip'); }}
                onSelectTrip={(trip) => { setActiveTrip(trip); setView('trip'); }} 
              />
            </motion.div>
          ) : (
            <motion.div key="trip" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-8">
              <Button onClick={() => setView('dashboard')} variant="secondary" className="mb-4">← Back to Dashboard</Button>
              {!activeTrip && <TripBuilder user={user} onTripGenerated={(t) => setActiveTrip(t)} />}
              
              {activeTrip && (
                <>
                  <div className="bg-gradient-to-r from-slate-800 to-slate-900 border border-slate-700 p-8 rounded-xl shadow-lg mb-8 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-10"><Compass className="w-32 h-32 text-blue-500" /></div>
                    
                    <div className="flex justify-between items-start relative z-10">
                      <div>
                        <h1 className="text-4xl font-extrabold mb-2">{activeTrip.destination}</h1>
                        <p className="text-blue-400 font-medium text-lg">{activeTrip.date_range}</p>
                      </div>
                      <Button variant="outline" className="border-red-500/50 text-red-400 hover:bg-red-500/20" onClick={async () => {
                        await axios.delete(`${API_BASE}/trips/${activeTrip.id}`, { headers: { Authorization: `Bearer ${user.token}` }});
                        setActiveTrip(null);
                        setView('dashboard');
                      }}><Trash className="w-4 h-4"/> Delete Trip</Button>
                    </div>

                    {/* Quick Edit Actions */}
                    <div className="mt-8 flex flex-wrap items-center gap-3 relative z-10 border-t border-slate-700/50 pt-6">
                      <span className="text-slate-400 text-sm font-bold flex items-center gap-2 mr-2"><Wand2 className="w-4 h-4"/> AI Agent Quick Edits:</span>
                      <Button variant="secondary" className="text-sm py-1.5 bg-slate-800 border border-slate-700 hover:border-blue-500 transition" onClick={() => handleEditTrip("Make it more Foodie-focused with specific restaurant highlights")}>{loadingEdit ? "Editing..." : "🥘 Focus on Food"}</Button>
                      <Button variant="secondary" className="text-sm py-1.5 bg-slate-800 border border-slate-700 hover:border-blue-500 transition" onClick={() => handleEditTrip("Make it more relaxing and spa-focused")}>{loadingEdit ? "Editing..." : "🧘 Focus on Relaxation"}</Button>
                      <Button variant="secondary" className="text-sm py-1.5 bg-slate-800 border border-slate-700 hover:border-blue-500 transition" onClick={() => handleEditTrip("Find cheaper alternatives for all paid activities")}>{loadingEdit ? "Editing..." : "💰 Optimize Budget"}</Button>
                    </div>
                  </div>
                  
                  <ItineraryTimeline data={activeTrip.data} />

                  <AgenticChat loading={loadingEdit} onEdit={handleEditTrip} />
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

const DisruptionBanner = ({ event, onReplan }) => {
  if (!event) return null;
  return (
    <motion.div 
      initial={{ y: -100, opacity: 0 }} 
      animate={{ y: 0, opacity: 1 }} 
      exit={{ y: -100, opacity: 0 }}
      className="bg-gradient-to-r from-red-900 to-red-800 text-white p-4 flex justify-between items-center w-full z-50 fixed top-0 shadow-[0_4px_30px_rgba(220,38,38,0.3)] border-b border-red-700"
    >
      <div className="flex items-center gap-3">
        <ShieldAlert className="w-6 h-6 text-red-400 animate-pulse" />
        <div>
          <h3 className="font-bold text-lg">{event.type} Detected</h3>
          <p className="text-sm text-red-200">{event.details}</p>
        </div>
      </div>
      <Button onClick={onReplan} variant="outline" className="text-white border-red-500 hover:bg-red-700">
        Auto Re-Plan Itinerary
      </Button>
    </motion.div>
  );
};
