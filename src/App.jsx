import React, { useState, useEffect, useMemo } from 'react';
import { 
  Activity, Moon, Droplets, Dumbbell, Utensils, Brain, 
  Check, Scale, Clock, Ruler, X, ChevronRight, ChevronLeft, ChevronDown, Save, Target, Calendar, TrendingDown, Lock, ArrowLeft, Zap, Timer, Flame, Coffee, Pizza, Smile, Battery, Frown, CloudMoon, Waves, CheckCircle
} from 'lucide-react';
import { db, auth, connectAnonymously, onAuthStateChanged } from './firebase';
import { doc, setDoc, collection, onSnapshot, query, orderBy } from 'firebase/firestore';

// --- CONFIGURATION DYNAMIQUE DU TEMPS ---
function getLocalToday() {
  return new Date().toISOString().split('T')[0];
}

const formatDate = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
};

const calculateSleepHours = (start, end) => {
  if (!start || !end || start === '00:00' || end === '') return 0;
  const [sH, sM] = start.split(':').map(Number);
  const [eH, eM] = end.split(':').map(Number);
  let diff = (eH + eM / 60) - (sH + sM / 60);
  if (diff < 0) diff += 24;
  return parseFloat(diff.toFixed(1));
};

// --- COMPOSANTS DE STRUCTURE ---

function DetailInput({ label, children, icon }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-[40px] p-10 backdrop-blur-3xl focus-within:border-white/30 transition-all group font-sans">
      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-6 flex items-center gap-3 group-focus-within:text-white transition-colors">{icon} {label}</label>
      {children}
    </div>
  );
}

function DetailCheckbox({ checked, onChange, title, subtitle }) {
  return (
    <div onClick={() => onChange(!checked)} className={`flex items-center justify-between p-8 rounded-[40px] border transition-all duration-300 backdrop-blur-3xl ${checked ? 'bg-white/15 border-white/40 shadow-2xl scale-[1.02]' : 'bg-white/5 border-white/5 cursor-pointer hover:bg-white/10'}`}>
      <div><p className={`text-2xl font-black italic uppercase tracking-wider font-sans ${checked ? 'text-white' : 'text-zinc-500'}`}>{title}</p><p className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 mt-2 font-sans">{subtitle}</p></div>
      <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-colors ${checked ? 'bg-white border-white text-black' : 'border-zinc-800 text-transparent'}`}><Check size={24} strokeWidth={4} /></div>
    </div>
  );
}

function CalendarBar({ isInsideModal = false, selectedDate, formatDate, isCalendarOpen, setIsCalendarOpen, viewDate, setViewDate, changeDate, lockedDates }) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const startDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1; 
  const monthName = viewDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  return (
    <section className={`${isInsideModal ? 'mb-10 w-full' : 'mb-8'} relative z-[70] font-sans`}>
      <div className="bg-white/10 border border-white/20 rounded-[24px] p-5 backdrop-blur-md flex items-center justify-between relative">
        <button onClick={() => changeDate(-1)} className="p-3 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 transition-transform active:scale-90"><ChevronLeft size={20} /></button>
        <div className="relative flex-1 flex flex-col items-center justify-center font-sans">
          <button onClick={() => setIsCalendarOpen(!isCalendarOpen)} className="text-center group px-4 py-2 rounded-2xl hover:bg-white/5 transition-colors cursor-pointer outline-none">
            <div className="flex items-center gap-2 mb-1 justify-center text-zinc-300 font-sans">
              <Calendar size={12} /><span className="text-[10px] uppercase tracking-widest font-bold italic">Base de données</span><ChevronDown size={12} className={`transition-transform duration-500 ${isCalendarOpen ? 'rotate-180' : ''}`} />
            </div>
            <h2 className="text-2xl md:text-3xl font-black italic tracking-tighter uppercase text-white leading-none">{formatDate(selectedDate)}</h2>
          </button>
        </div>
        <button onClick={() => changeDate(1)} className="p-3 rounded-full border transition-all bg-white/5 hover:bg-white/10 border-white/10 active:scale-90"><ChevronRight size={20} /></button>
      </div>
      <div className={`calendar-push-container ${isCalendarOpen ? 'open mt-4' : ''}`}>
        <div className="overflow-hidden">
          <div className="bg-[#050505]/80 backdrop-blur-3xl border border-white/10 rounded-[32px] p-6 shadow-2xl font-sans">
            <div className="flex flex-col w-full animate-content-in">
              <div className="flex justify-between items-center mb-6 px-1">
                <button onClick={(e) => { e.stopPropagation(); setViewDate(new Date(year, month - 1, 1)); }} className="p-2 hover:bg-white/10 rounded-full transition-colors"><ChevronLeft size={16} /></button>
                <span className="text-sm font-black italic tracking-widest uppercase text-white">{monthName}</span>
                <button onClick={(e) => { e.stopPropagation(); setViewDate(new Date(year, month + 1, 1)); }} className="p-2 hover:bg-white/10 rounded-full transition-colors"><ChevronRight size={16} /></button>
              </div>
              <div className="grid grid-cols-7 mb-2 gap-1 font-bold text-zinc-500 text-center text-[10px]">
                {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((wd, idx) => <div key={idx}>{wd}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: startDay }).map((_, i) => ( <div key={`empty-${i}`} className="h-10"></div> ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const d = i + 1;
                  const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                  const isToday = dateStr === getLocalToday();
                  const isSelected = dateStr === selectedDate;
                  return (
                    <button key={dateStr} onClick={(e) => { e.stopPropagation(); changeDate(0, dateStr); setIsCalendarOpen(false); }}
                      className={`h-10 w-full rounded-xl text-xs font-black italic tracking-tighter flex flex-col items-center justify-center transition-all border
                        ${isSelected ? 'bg-white text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.4)]' : 'hover:border-white/20 hover:bg-white/10 text-zinc-300 border-transparent'}
                        ${isToday && !isSelected ? 'border-zinc-500 text-white' : ''}
                      `}>
                      <span>{d}</span>
                      {lockedDates[dateStr] && !isSelected && <div className="w-1 h-1 bg-zinc-500 rounded-full mt-0.5"></div>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// --- COMPOSANT PRINCIPAL ---

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isGoClicked, setIsGoClicked] = useState(false);
  const [isHeadlightOn, setIsHeadlightOn] = useState(false); 
  
  const [activeModal, setActiveModal] = useState(null);
  const [modalImage, setModalImage] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getLocalToday());
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [viewDate, setViewDate] = useState(new Date()); 
  
  const [showHeader, setShowHeader] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  const defaultDayData = {
    weight: '', fasting: '',
    chest: '', love_handles: '', glutes: '', thigh: '',
    sleepStart: '', sleepEnd: '', sleepQuality: 'Bonne', sleepDisruptions: '',
    hydration: '', monsterCount: '',
    thyroxine: false, carnitine: false, berberine: false,
    steps: '', treadmillSpeed: '', treadmillIncline: '', boxingRounds: '', boxingTime: '',
    kcal: '', protein: '', fat: '', carbs: '', fiber: '', transit: '', corrections: '',
    mood: '', moodScore: '', energyScore: '', hungerLevel: ''
  };

  // --- BASE DE DONNÉES + FIREBASE ---
  const [records, setRecords] = useState({});
  const [lockedDates, setLockedDates] = useState({});
  const [userId, setUserId] = useState(null);
  const [isFirebaseReady, setIsFirebaseReady] = useState(false);

  const dailyData = records[selectedDate] || defaultDayData;
  const isCurrentDayLocked = lockedDates[selectedDate] || false;

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY && currentScrollY > 80) setShowHeader(false);
      else setShowHeader(true);
      setLastScrollY(currentScrollY);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  useEffect(() => {
    const mountTimer = setTimeout(() => setIsMounted(true), 100);
    return () => clearTimeout(mountTimer);
  }, []);

  // --- CONNEXION ANONYME FIREBASE ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUserId(user.uid);
        setIsFirebaseReady(true);
      }
    });
    connectAnonymously();
    return () => unsubscribe();
  }, []);

  // --- ÉCOUTE TEMPS RÉEL FIRESTORE ---
  useEffect(() => {
    if (!userId) return;

    const q = query(
      collection(db, 'users', userId, 'days'),
      orderBy('__name__')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newRecords = {};
      const newLocked = {};
      snapshot.forEach((docSnap) => {
        const date = docSnap.id;
        const data = docSnap.data();
        newRecords[date] = data;
        if (data._locked) newLocked[date] = true;
      });
      setRecords(newRecords);
      setLockedDates(newLocked);
    });

    return () => unsubscribe();
  }, [userId]);

  const handleStart = () => {
    if (isGoClicked) return; 
    setIsGoClicked(true); 
    setIsHeadlightOn(true); 
    setTimeout(() => {
      setIsFadingOut(true); 
      setTimeout(() => setShowSplash(false), 800); 
    }, 1500); 
  };

  // --- SAUVEGARDE FIREBASE ---
  const handleChange = async (field, value) => {
    const dayData = records[selectedDate] || defaultDayData;
    const updatedData = { ...dayData, [field]: value, _locked: false };

    setRecords(prev => ({
      ...prev,
      [selectedDate]: updatedData
    }));
    setLockedDates(prev => ({ ...prev, [selectedDate]: false }));

    if (userId) {
      try {
        const dayRef = doc(db, 'users', userId, 'days', selectedDate);
        await setDoc(dayRef, updatedData, { merge: true });
      } catch (err) {
        console.error('Erreur sauvegarde:', err);
      }
    }
  };

  // --- VERROUILLAGE FIREBASE ---
  const handleLockSequence = async () => {
    if (isCurrentDayLocked) return;
    const dayData = records[selectedDate] || defaultDayData;
    const updatedData = { ...dayData, _locked: true };

    setLockedDates(prev => ({ ...prev, [selectedDate]: true }));

    if (userId) {
      try {
        const dayRef = doc(db, 'users', userId, 'days', selectedDate);
        await setDoc(dayRef, updatedData, { merge: true });
      } catch (err) {
        console.error('Erreur verrouillage:', err);
      }
    }
  };

  const getGhostValue = (field) => {
    const dates = Object.keys(records).sort((a, b) => new Date(b) - new Date(a));
    const pastDates = dates.filter(d => d < selectedDate);
    for (let date of pastDates) {
      const val = records[date][field];
      if (val !== '' && val !== 0 && val !== '00:00' && val !== null && val !== undefined) {
        return val.toString();
      }
    }
    return '0';
  };

  const changeDate = (offset, specificDate = null) => {
    let newDateStr;
    if (specificDate) {
      newDateStr = specificDate;
    } else {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() + offset);
      newDateStr = d.toISOString().split('T')[0];
    }
    setSelectedDate(newDateStr);
    const dateObj = new Date(newDateStr);
    setViewDate(new Date(dateObj.getFullYear(), dateObj.getMonth(), 1));
  };

  const openTab = (id, image) => {
    setModalImage(image);
    setActiveModal(id);
  };

  // --- ÉCRAN DE CHARGEMENT FIREBASE ---
  if (!isFirebaseReady) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="text-white text-lg font-bold italic tracking-widest uppercase animate-pulse">
          Connexion...
        </p>
      </div>
    );
  }

  return (
    <>
      <style>{`
        input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        input[type=number] { -moz-appearance: textfield; }
        input::placeholder { color: rgba(255, 255, 255, 0.2) !important; font-style: italic; opacity: 1; }
        textarea::placeholder { color: rgba(255, 255, 255, 0.2) !important; font-style: italic; opacity: 1; }
        @keyframes immersiveZoom { 0% { transform: scale(1); opacity: 0; filter: blur(20px); } 100% { transform: scale(1.25); opacity: 1; filter: blur(0px); } }
        @keyframes contentFadeIn { 0% { opacity: 0; transform: translateY(20px); } 100% { opacity: 1; transform: translateY(0); } }
        .animate-immersive-bg { animation: immersiveZoom 1.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-content-in { animation: contentFadeIn 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 10px; }
        .calendar-push-container { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
        .calendar-push-container.open { grid-template-rows: 1fr; }
      `}</style>

      {showSplash && (
        <div className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black bg-cover bg-center transition-opacity duration-1000 ${isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
          style={{ backgroundImage: 'linear-gradient(to bottom, rgba(0,0,0,0.6), rgba(0,0,0,0.98)), url("https://images.unsplash.com/photo-1542282088-fe8426682b8f?q=80&w=1920&auto=format&fit=crop")' }}>
          <div className={`relative z-10 flex flex-col items-center transition-all duration-1000 transform ${isMounted ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
            <h1 className={`text-5xl md:text-7xl font-black italic tracking-tighter uppercase transition-all duration-[1500ms] ease-in-out ${isHeadlightOn ? 'text-transparent [-webkit-text-stroke:1px_white] [text-shadow:0_0_30px_rgba(255,255,255,0.6)]' : 'text-white'}`}>
              Project<span className={`transition-all duration-[1500ms] ease-in-out ${isHeadlightOn ? "text-transparent [-webkit-text-stroke:1px_#71717a]" : "text-zinc-500"}`}>Zero</span>
            </h1>
            <p className="text-[11px] md:text-xs tracking-[0.8em] uppercase mt-4 font-bold text-zinc-400 font-sans">Amir</p>
            <button onClick={handleStart} style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
              className={`mt-12 px-14 py-4 border-[0.5px] border-white/20 bg-white/5 rounded-full text-white text-xs font-black italic tracking-[0.5em] transition-[opacity,transform,filter] duration-[1500ms] ease-in-out outline-none
                ${isGoClicked ? 'opacity-0 scale-125 blur-xl pointer-events-none' : 'hover:bg-white/10 hover:border-white/40 opacity-100 scale-100'}`}>Go</button>
          </div>
        </div>
      )}

      <div className="min-h-screen text-white font-sans selection:bg-white/20 pb-20 bg-cover bg-center bg-fixed transition-all duration-1000"
        style={{ backgroundImage: 'linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.7)), url("https://images.unsplash.com/photo-1553973368-d27a35feb008?w=1600&auto=format&fit=crop&q=80")' }}>
        
        <header className={`sticky top-0 z-[60] border-b border-white/10 transition-transform duration-700 ease-in-out bg-cover bg-center ${showHeader ? 'translate-y-0' : '-translate-y-full'}`}
          style={{ backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.6), rgba(0,0,0,0.3)), url("https://images.unsplash.com/photo-1529753253655-470be9a42781?q=80&w=987&auto=format&fit=crop")` }}>
          <div className="absolute inset-0 backdrop-blur-3xl -z-10"></div>
          <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center relative z-10">
            <div className="flex flex-col">
              <h1 className="text-2xl font-black italic tracking-tighter uppercase text-white leading-none font-sans">Project<span className="text-zinc-500">Zero</span></h1>
              <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-400 mt-1 font-bold">Matrice V3</p>
            </div>
            <div className="flex items-center gap-2"><span className="text-[10px] tracking-widest text-zinc-500 uppercase font-bold">Live</span><div className="h-1.5 w-1.5 bg-red-500 rounded-full animate-pulse"></div></div>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 mt-6 relative font-sans">
          <CalendarBar 
            selectedDate={selectedDate} 
            formatDate={formatDate} 
            isCalendarOpen={isCalendarOpen} 
            setIsCalendarOpen={setIsCalendarOpen} 
            viewDate={viewDate} 
            setViewDate={setViewDate}
            changeDate={changeDate}
            lockedDates={lockedDates}
          />

          <h2 className="text-[11px] font-black italic tracking-widest text-zinc-200 uppercase mb-4 flex items-center gap-2 font-sans"><span>Télémétrie</span><span className="h-px bg-white/40 flex-1"></span></h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 font-sans">
            <BentoCard id="vitals" title="Data" icon={<Activity size={20} />} image="https://images.unsplash.com/photo-1607092272952-e8e0761d53bb?q=80&w=2070&auto=format&fit=crop" colSpan="col-span-2 md:col-span-2" height="h-48" onClick={() => openTab('vitals', "https://images.unsplash.com/photo-1607092272952-e8e0761d53bb?q=80&w=2070&auto=format&fit=crop")} dataPreview={`${dailyData.weight || 0} kg`} />
            <BentoCard id="sleep" title="Sommeil" icon={<Moon size={20} />} image="https://images.unsplash.com/photo-1522030299830-16b8d3d049fe?q=80&w=800&auto=format&fit=crop" colSpan="col-span-1 md:col-span-1" height="h-48" onClick={() => openTab('sleep', "https://images.unsplash.com/photo-1522030299830-16b8d3d049fe?q=80&w=800&auto=format&fit=crop")} dataPreview={dailyData.sleepQuality} />
            <BentoCard id="chemistry" title="Chimie" icon={<Droplets size={20} />} image="https://images.unsplash.com/photo-1576671081803-5dcb9836dc61?q=80&w=1639&auto=format&fit=crop" colSpan="col-span-1 md:col-span-1" height="h-48" brightness="high" onClick={() => openTab('chemistry', "https://images.unsplash.com/photo-1576671081803-5dcb9836dc61?q=80&w=1639&auto=format&fit=crop")} dataPreview={`${dailyData.hydration || 0} L`} />
            <BentoCard id="training" title="Action" icon={<Dumbbell size={20} />} image="https://images.unsplash.com/photo-1716307043003-dbe6a5cc496e?q=80&w=2069&auto=format&fit=crop" colSpan="col-span-2 md:col-span-2" height="h-48" onClick={() => openTab('training', "https://images.unsplash.com/photo-1716307043003-dbe6a5cc496e?q=80&w=2069&auto=format&fit=crop")} dataPreview={`${dailyData.steps || 0} pas`} />
            <BentoCard id="nutrition" title="Fuel" icon={<Utensils size={20} />} image="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=800&auto=format&fit=crop" colSpan="col-span-2 md:col-span-2" height="h-48" onClick={() => openTab('nutrition', "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=800&auto=format&fit=crop")} dataPreview={`${dailyData.kcal || 0} kcal`} />
            <BentoCard id="psychology" title="Mental" icon={<Brain size={20} />} image="https://images.unsplash.com/photo-1586165368502-1bad197a6461?q=80&w=800&auto=format&fit=crop" colSpan="col-span-2 md:col-span-1" height="h-48" brightness="high" onClick={() => openTab('psychology', "https://images.unsplash.com/photo-1586165368502-1bad197a6461?q=80&w=800&auto=format&fit=crop")} dataPreview={dailyData.moodScore ? `Mood: ${dailyData.moodScore}/10` : "Statut"} />
          </div>

          <button onClick={handleLockSequence}
            className={`w-full mt-10 relative overflow-hidden group rounded-[24px] py-6 font-black italic uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all duration-700 border font-sans
              ${isCurrentDayLocked ? 'bg-zinc-900/90 text-zinc-600 border-zinc-800 shadow-none' : 'bg-white text-black border-white shadow-[0_10px_40px_rgba(255,255,255,0.15)] hover:scale-[1.01] active:scale-[0.98]'}`}>
            {isCurrentDayLocked ? <Lock size={20} /> : <Save size={20} />}
            <span>{isCurrentDayLocked ? 'Séquence Verrouillée' : 'Verrouiller Séquence'}</span>
          </button>
        </main>
        {activeModal && ( 
          <Modal 
            id={activeModal} 
            onClose={() => setActiveModal(null)} 
            data={dailyData} 
            records={records} 
            handleChange={handleChange} 
            image={modalImage} 
            getGhost={getGhostValue} 
            CalendarBar={CalendarBar}
            selectedDate={selectedDate}
            formatDate={formatDate}
            isCalendarOpen={isCalendarOpen}
            setIsCalendarOpen={setIsCalendarOpen}
            viewDate={viewDate}
            setViewDate={setViewDate}
            changeDate={changeDate}
            lockedDates={lockedDates}
          /> 
        )}
      </div>
    </>
  );
}

// --- COMPOSANTS DE PRÉCISION ---

function BentoCard({ title, icon, image, colSpan, height, onClick, dataPreview, brightness = 'normal' }) {
  return (
    <div onClick={onClick} className={`${colSpan} ${height} relative overflow-hidden rounded-[32px] border-[0.5px] border-white/30 group cursor-pointer transition-all duration-1000 ease-out`}>
      <div className={`absolute inset-0 w-full h-full bg-cover bg-center transition-all duration-[2000ms] ease-in-out grayscale group-hover:grayscale-0 group-hover:scale-110 ${brightness === 'high' ? 'opacity-90' : 'opacity-80'}`} style={{ backgroundImage: `url(${image})` }} />
      <div className={`absolute inset-0 bg-gradient-to-b transition-opacity duration-[2000ms] ease-in-out group-hover:opacity-0 ${brightness === 'high' ? 'from-transparent to-black/30' : 'from-transparent to-black/50'}`} />
      <div className="absolute inset-0 shadow-[inset_0_0_40px_rgba(0,0,0,0.4)]" />
      <div className="absolute inset-0 p-6 flex flex-col justify-between z-10">
        <div className="flex justify-between items-start">
          <div className="p-3 bg-white/20 backdrop-blur-md rounded-2xl border border-white/20 group-hover:bg-white group-hover:text-black transition-colors duration-500">{React.cloneElement(icon, { className: "w-5 h-5" })}</div>
          <ChevronRight size={18} className="text-white group-hover:translate-x-1 transition-all duration-500 opacity-40 group-hover:opacity-100" />
        </div>
        <div><p className="text-[10px] text-white/70 font-bold uppercase tracking-[0.2em] mb-1.5 group-hover:text-white transition-colors">{dataPreview}</p><h3 className="text-2xl font-black italic uppercase tracking-tighter text-white leading-none drop-shadow-lg">{title}</h3></div>
      </div>
    </div>
  );
}

function Modal({ id, onClose, data, handleChange, records, image, getGhost, CalendarBar, selectedDate, formatDate, isCalendarOpen, setIsCalendarOpen, viewDate, setViewDate, changeDate, lockedDates }) {
  const titles = { vitals: 'Data', sleep: 'Sommeil', chemistry: 'Chimie', training: 'Action', nutrition: 'Fuel', psychology: 'Mental' };
  
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 overflow-hidden backdrop-blur-sm">
      <div className="absolute inset-0 -z-20 bg-cover bg-center animate-immersive-bg mix-blend-luminosity opacity-25" style={{ backgroundImage: `url(${image})` }} />
      <div className="absolute inset-0 -z-10 bg-black/75" />

      <div className="flex flex-col w-full h-full md:h-auto md:max-h-[95vh] md:max-w-4xl overflow-hidden bg-transparent animate-content-in">
        <div className="flex justify-between items-center p-8 relative">
          <button onClick={onClose} className="flex items-center gap-3 group">
            <div className="p-3 bg-white/10 backdrop-blur-xl rounded-full border border-white/10 group-hover:bg-white group-hover:text-black transition-all"><ArrowLeft size={24} /></div>
            <span className="text-sm font-black italic uppercase tracking-widest text-white group-hover:translate-x-1 transition-transform">Dashboard</span>
          </button>
          <h2 className="text-5xl font-black italic uppercase tracking-tighter text-white drop-shadow-2xl">{titles[id]}</h2>
        </div>
        
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar space-y-10 bg-gradient-to-b from-transparent via-black/20 to-black/50">
          <CalendarBar 
            isInsideModal={true} 
            selectedDate={selectedDate} 
            formatDate={formatDate} 
            isCalendarOpen={isCalendarOpen} 
            setIsCalendarOpen={setIsCalendarOpen} 
            viewDate={viewDate} 
            setViewDate={setViewDate}
            changeDate={changeDate}
            lockedDates={lockedDates}
          />

          {id === 'vitals' && (
            <div className="space-y-10">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <DetailInput label="Pesée à jeun (kg)" icon={<Scale size={14} />}><input type="number" step="0.1" value={data.weight || ''} placeholder={getGhost('weight')} onChange={(e) => handleChange('weight', e.target.value)} className="w-full bg-transparent text-6xl font-black italic tracking-tighter text-white outline-none" /></DetailInput>
                <DetailInput label="Chronos Jeûne (h)" icon={<Clock size={14} />}><input type="number" value={data.fasting || ''} placeholder={getGhost('fasting')} onChange={(e) => handleChange('fasting', e.target.value)} className="w-full bg-transparent text-6xl font-black italic tracking-tighter text-white outline-none" /></DetailInput>
              </div>
              <WeightEvolutionChart records={records} />
              <MeasurementsEvolutionChart records={records} />
              <div className="mt-8 space-y-6">
                <div className="flex justify-between items-center px-4"><h3 className="text-[11px] font-black italic tracking-widest text-zinc-300 uppercase flex items-center gap-2"><Ruler size={14} /> Mensurations (cm)</h3></div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <DetailInput label="Poitrine"><input type="number" step="0.1" value={data.chest || ''} placeholder={getGhost('chest')} onChange={(e) => handleChange('chest', e.target.value)} className="w-full bg-transparent text-2xl font-black italic text-white outline-none" /></DetailInput>
                  <DetailInput label="Hanches"><input type="number" step="0.1" value={data.love_handles || ''} placeholder={getGhost('love_handles')} onChange={(e) => handleChange('love_handles', e.target.value)} className="w-full bg-transparent text-2xl font-black italic text-white outline-none" /></DetailInput>
                  <DetailInput label="Fesses"><input type="number" step="0.1" value={data.glutes || ''} placeholder={getGhost('glutes')} onChange={(e) => handleChange('glutes', e.target.value)} className="w-full bg-transparent text-2xl font-black italic text-white outline-none" /></DetailInput>
                  <DetailInput label="Cuisse D."><input type="number" step="0.1" value={data.thigh || ''} placeholder={getGhost('thigh')} onChange={(e) => handleChange('thigh', e.target.value)} className="w-full bg-transparent text-2xl font-black italic text-white outline-none" /></DetailInput>
                </div>
              </div>
            </div>
          )}
          {id === 'sleep' && (
            <div className="space-y-10">
              <div className="grid grid-cols-2 gap-6">
                <DetailInput label="Coucher"><input type="time" value={data.sleepStart || ''} placeholder={getGhost('sleepStart')} onChange={(e) => handleChange('sleepStart', e.target.value)} className="w-full bg-transparent text-3xl font-black italic text-white [color-scheme:dark] outline-none" /></DetailInput>
                <DetailInput label="Lever"><input type="time" value={data.sleepEnd || ''} placeholder={getGhost('sleepEnd')} onChange={(e) => handleChange('sleepEnd', e.target.value)} className="w-full bg-transparent text-3xl font-black italic text-white [color-scheme:dark] outline-none" /></DetailInput>
              </div>
              <SleepEvolutionChart records={records} />
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-300 mb-4 pl-1 italic">Qualité</label>
                <div className="flex gap-3 mt-4">
                  {['Mauvaise', 'Bonne', 'Profonde'].map(q => ( <button key={q} onClick={() => handleChange('sleepQuality', q)} className={`flex-1 py-8 text-sm font-black italic uppercase rounded-[32px] transition-all border ${data.sleepQuality === q ? 'bg-white text-black border-white shadow-2xl scale-105' : 'bg-white/5 text-zinc-400 border-white/5 hover:bg-white/10'}`}>{q}</button> ))}
                </div>
              </div>
              <DetailInput label="Observations"><textarea value={data.sleepDisruptions || ''} placeholder={getGhost('sleepDisruptions') !== '0' ? getGhost('sleepDisruptions') : 'Note sur la nuit...'} onChange={(e) => handleChange('sleepDisruptions', e.target.value)} className="w-full bg-transparent text-xl focus:outline-none text-white resize-none h-48 italic" /></DetailInput>
            </div>
          )}
          {id === 'chemistry' && (
            <div className="space-y-10">
              <div className="bg-white/5 border border-white/10 p-10 rounded-[40px] backdrop-blur-2xl">
                <div className="flex justify-between items-end mb-10"><label className="block text-sm font-bold uppercase tracking-widest text-zinc-300 italic">Hydratation</label><span className="text-7xl font-black italic tracking-tighter text-white">{data.hydration || getGhost('hydration')} L</span></div>
                <div className="flex items-center gap-6">
                  <Droplets size={24} className="text-zinc-500" />
                  <input type="range" min="0" max="5" step="0.5" value={data.hydration || 0} onChange={(e) => handleChange('hydration', e.target.value)} className="flex-1 h-3 bg-white/10 rounded-full appearance-none cursor-pointer accent-cyan-400" />
                  <Waves size={24} className="text-cyan-400" />
                </div>
              </div>
              <HydrationEvolutionChart records={records} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DetailInput label="Monster Energy (1 = 150mg Cafeine)" icon={<Zap size={14} />}><input type="number" value={data.monsterCount || ''} placeholder={getGhost('monsterCount')} onChange={(e) => handleChange('monsterCount', e.target.value)} className="w-full bg-transparent text-4xl font-black italic tracking-tighter text-white outline-none" /></DetailInput>
                <div className="bg-white/5 border border-white/10 rounded-[40px] p-10 flex flex-col justify-center items-center backdrop-blur-xl">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 mb-2">Total Caféine</span>
                  <span className="text-4xl font-black italic text-yellow-400">{(data.monsterCount || 0) * 150} mg</span>
                </div>
              </div>
              <CaffeineEvolutionChart records={records} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DetailCheckbox checked={data.thyroxine} onChange={(v) => handleChange('thyroxine', v)} title="L-Thyroxine" subtitle="Matin" />
                <DetailCheckbox checked={data.carnitine} onChange={(v) => handleChange('carnitine', v)} title="L-Carnitine" subtitle="Pré-sport" />
                <DetailCheckbox checked={data.berberine} onChange={(v) => handleChange('berberine', v)} title="Berbérine" subtitle="Pré-repas" />
              </div>
            </div>
          )}
          {id === 'training' && (
            <div className="space-y-10">
              <DetailInput label="NEAT - Pas" icon={<Activity size={14} />}><input type="number" value={data.steps || ''} placeholder={getGhost('steps')} onChange={(e) => handleChange('steps', e.target.value)} className="w-full bg-transparent text-8xl font-black italic tracking-tighter text-white outline-none" /></DetailInput>
              <StepsEvolutionChart records={records} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white/5 border border-white/10 rounded-[40px] p-8 backdrop-blur-2xl">
                  <h3 className="text-[10px] font-black italic tracking-widest text-zinc-400 uppercase mb-6 flex items-center gap-3"><TrendingDown className="rotate-45" size={14} /> Tapis Incliné</h3>
                  <div className="space-y-4">
                    <DetailInput label="Vitesse (km/h)"><input type="number" step="0.1" value={data.treadmillSpeed || ''} placeholder={getGhost('treadmillSpeed')} onChange={(e) => handleChange('treadmillSpeed', e.target.value)} className="w-full bg-transparent text-3xl font-black italic text-white outline-none" /></DetailInput>
                    <DetailInput label="Pente (%)"><input type="number" step="0.5" value={data.treadmillIncline || ''} placeholder={getGhost('treadmillIncline')} onChange={(e) => handleChange('treadmillIncline', e.target.value)} className="w-full bg-transparent text-3xl font-black italic text-white outline-none" /></DetailInput>
                  </div>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-[40px] p-8 backdrop-blur-2xl">
                  <h3 className="text-[10px] font-black italic tracking-widest text-zinc-400 uppercase mb-6 flex items-center gap-3"><Flame size={14} /> Boxing / Sac</h3>
                  <div className="space-y-4">
                    <DetailInput label="Nombre de Rounds"><input type="number" value={data.boxingRounds || ''} placeholder={getGhost('boxingRounds')} onChange={(e) => handleChange('boxingRounds', e.target.value)} className="w-full bg-transparent text-3xl font-black italic text-white outline-none" /></DetailInput>
                    <DetailInput label="Temps / Round (min)"><input type="number" step="0.5" value={data.boxingTime || ''} placeholder={getGhost('boxingTime')} onChange={(e) => handleChange('boxingTime', e.target.value)} className="w-full bg-transparent text-3xl font-black italic text-white outline-none" /></DetailInput>
                  </div>
                </div>
              </div>
            </div>
          )}
          {id === 'nutrition' && (
            <div className="space-y-10">
              <div className="bg-white/5 border border-white/10 p-10 rounded-[48px] backdrop-blur-2xl">
                <h4 className="text-[10px] text-zinc-400 font-bold uppercase mb-10 italic">Macros Fuel</h4>
                <div className="grid grid-cols-5 gap-4 text-center">
                  <div><span className="text-[10px] text-zinc-500 block mb-3 font-bold">Kcal</span><input type="number" value={data.kcal || ''} placeholder={getGhost('kcal')} onChange={(e) => handleChange('kcal', e.target.value)} className="w-full bg-white/5 rounded-2xl p-5 text-center text-2xl text-white outline-none border border-white/5" /></div>
                  <div><span className="text-[10px] text-zinc-500 block mb-3 font-bold">Prot</span><input type="number" value={data.protein || ''} placeholder={getGhost('protein')} onChange={(e) => handleChange('protein', e.target.value)} className="w-full bg-white/5 rounded-2xl p-5 text-center text-2xl text-white outline-none border border-white/5" /></div>
                  <div><span className="text-[10px] text-zinc-500 block mb-3 font-bold">Lip</span><input type="number" value={data.fat || ''} placeholder={getGhost('fat')} onChange={(e) => handleChange('fat', e.target.value)} className="w-full bg-white/5 rounded-2xl p-5 text-center text-2xl text-white outline-none border border-white/5" /></div>
                  <div><span className="text-[10px] text-zinc-500 block mb-3 font-bold">Gluc</span><input type="number" value={data.carbs || ''} placeholder={getGhost('carbs')} onChange={(e) => handleChange('carbs', e.target.value)} className="w-full bg-white/5 rounded-2xl p-5 text-center text-2xl text-white outline-none border border-white/5" /></div>
                  <div><span className="text-[10px] text-zinc-500 block mb-3 font-bold">Fibres</span><input type="number" value={data.fiber || ''} placeholder={getGhost('fiber')} onChange={(e) => handleChange('fiber', e.target.value)} className="w-full bg-white/5 rounded-2xl p-5 text-center text-2xl text-white outline-none border border-white/5" /></div>
                </div>
              </div>
              <div className="bg-white/5 border border-white/10 p-10 rounded-[48px] backdrop-blur-2xl">
                <div className="flex justify-between items-end mb-10"><label className="block text-sm font-bold uppercase text-zinc-300 italic">Niveau de faim</label><span className="text-8xl font-black italic text-white tracking-tighter">{(data.hungerLevel || getGhost('hungerLevel'))}/10</span></div>
                <div className="flex items-center gap-6">
                  <CheckCircle size={24} className="text-zinc-500" />
                  <input type="range" min="0" max="10" step="1" value={data.hungerLevel || 0} onChange={(e) => handleChange('hungerLevel', e.target.value)} className="flex-1 h-4 bg-white/10 rounded-full appearance-none cursor-pointer accent-red-400" />
                  <Pizza size={24} className="text-red-400" />
                </div>
              </div>
              <CaloriesEvolutionChart records={records} />
              <HungerEvolutionChart records={records} />
              <DetailInput label="Transit"><textarea value={data.transit || ''} placeholder={getGhost('transit') !== '0' ? getGhost('transit') : 'Observations digestives...'} onChange={(e) => handleChange('transit', e.target.value)} className="w-full bg-transparent text-xl focus:outline-none text-white resize-none h-32 italic" /></DetailInput>
              <DetailInput label="Corrections"><textarea value={data.corrections || ''} placeholder={getGhost('corrections') !== '0' ? getGhost('corrections') : 'Ajustements stratégiques...'} onChange={(e) => handleChange('corrections', e.target.value)} className="w-full bg-transparent text-xl focus:outline-none text-white resize-none h-48 italic border border-red-500/20 bg-red-500/5 p-6 rounded-[32px]" /></DetailInput>
            </div>
          )}
          {id === 'psychology' && (
            <div className="space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white/5 border border-white/10 p-10 rounded-[48px] backdrop-blur-2xl">
                  <div className="flex justify-between items-end mb-10"><label className="block text-sm font-bold uppercase text-zinc-300 italic"><Smile className="inline mr-2" size={18} /> Mood</label><span className="text-7xl font-black italic text-white tracking-tighter">{(data.moodScore || getGhost('moodScore'))}/10</span></div>
                  <div className="flex items-center gap-6">
                    <Frown size={24} className="text-zinc-500" />
                    <input type="range" min="0" max="10" step="1" value={data.moodScore || 0} onChange={(e) => handleChange('moodScore', e.target.value)} className="flex-1 h-4 bg-white/10 rounded-full appearance-none cursor-pointer accent-purple-500" />
                    <Smile size={24} className="text-purple-400" />
                  </div>
                </div>
                <div className="bg-white/5 border border-white/10 p-10 rounded-[48px] backdrop-blur-2xl">
                  <div className="flex justify-between items-end mb-10"><label className="block text-sm font-bold uppercase text-zinc-300 italic"><Battery className="inline mr-2" size={18} /> Energie</label><span className="text-7xl font-black italic text-white tracking-tighter">{(data.energyScore || getGhost('energyScore'))}/10</span></div>
                  <div className="flex items-center gap-6">
                    <CloudMoon size={24} className="text-zinc-500" />
                    <input type="range" min="0" max="10" step="1" value={data.energyScore || 0} onChange={(e) => handleChange('energyScore', e.target.value)} className="flex-1 h-4 bg-white/10 rounded-full appearance-none cursor-pointer accent-orange-500" />
                    <Zap size={24} className="text-orange-400" />
                  </div>
                </div>
              </div>
              <MoodEvolutionChart records={records} />
              <EnergyEvolutionChart records={records} />
              <DetailInput label="Résilience (Journal de bord)"><textarea value={data.mood || ''} placeholder={getGhost('mood') !== '0' ? getGhost('mood') : 'Etat de force mentale...'} onChange={(e) => handleChange('mood', e.target.value)} className="w-full bg-transparent text-3xl focus:outline-none text-white resize-none h-96 italic" /></DetailInput>
            </div>
          )}
        </div>
        <div className="p-8 bg-transparent"><button onClick={onClose} className="w-full bg-white text-black py-6 rounded-[32px] font-black italic uppercase tracking-[0.3em] text-sm active:scale-95 transition-all shadow-[0_20px_60px_rgba(255,255,255,0.2)]">Valider la Séquence</button></div>
      </div>
    </div>
  );
}

// --- ENGINE GRAPHIQUES PERSISTANTS ---

function GenericChart({ records, field, title, color, unit, icon, maxValue, minValue }) {
  const chartData = useMemo(() => {
    const sortedDates = Object.keys(records).filter(date => records[date][field] && parseFloat(records[date][field]) > 0).sort((a, b) => new Date(a) - new Date(b));
    if (sortedDates.length === 0) return null;
    const values = sortedDates.map(d => parseFloat(records[d][field]));
    const minVal = minValue !== undefined ? minValue : Math.min(...values) * 0.9; 
    const maxVal = maxValue !== undefined ? maxValue : Math.max(...values) * 1.1; 
    const range = maxVal - minVal || 1;
    const width = 1000; const height = 400; const px = 80; const py = 80;
    const points = sortedDates.map((date, i) => ({
      x: sortedDates.length === 1 ? width/2 : px + (i * (width - px * 2)) / (sortedDates.length - 1),
      y: (height - py) - ((parseFloat(records[date][field]) - minVal) * (height - py * 2)) / range,
      val: records[date][field], date
    }));
    const lp = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const ap = `${lp} L ${points[points.length - 1].x} ${height - py} L ${points[0].x} ${height - py} Z`;
    return { points, lp, ap, width, height, px, py, hasLine: sortedDates.length >= 2 };
  }, [records, field, minValue, maxValue]);

  return (
    <div className="relative w-full overflow-hidden bg-black/20 border border-white/10 rounded-[48px] p-10 backdrop-blur-3xl mb-6">
      <div className="flex justify-between items-center mb-10">
        <h4 className="text-[10px] font-black italic tracking-[0.2em] uppercase flex items-center gap-3" style={{ color }} >{icon} {title}</h4>
        <div className="flex flex-col items-end">
          <span className="text-[8px] text-zinc-400 font-bold uppercase tracking-tighter">Actuel</span>
          <span className="text-4xl font-black italic text-white leading-none">
            {chartData ? `${chartData.points[chartData.points.length-1].val} ${unit}` : `-- ${unit}`}
          </span>
        </div>
      </div>
      
      {chartData ? (
        <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} className="w-full h-64 drop-shadow-2xl">
          <defs><linearGradient id={`grad-${field}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.3" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs>
          <path d={chartData.ap} fill={`url(#grad-${field})`} />
          {chartData.hasLine && <path d={chartData.lp} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />}
          {chartData.points.map((p, i) => (
            <g key={`pt-${field}-${p.date}`}>
              <circle cx={p.x} cy={p.y} r="10" fill="black" stroke={color} strokeWidth="4" />
              <text x={p.x} y={p.y - 25} textAnchor="middle" fill="white" className="text-xl font-black italic tracking-tighter">{p.val}{unit}</text>
              <text x={p.x} y={chartData.height - 30} textAnchor="middle" fill="#71717a" className="font-bold uppercase" style={{ fontSize: '12px' }}>{new Date(p.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}</text>
            </g>
          ))}
        </svg>
      ) : (
        <div className="h-64 flex flex-col items-center justify-center border border-dashed border-white/5 rounded-3xl opacity-30">
          <TrendingDown size={32} className="mb-4" />
          <p className="text-[10px] font-black italic uppercase tracking-widest">Télémétrie en attente de données</p>
        </div>
      )}
    </div>
  );
}

const WeightEvolutionChart = ({ records }) => <GenericChart records={records} field="weight" title="Télémétrie Pondérale" color="white" unit="kg" icon={<TrendingDown size={16} />} />;
const SleepEvolutionChart = ({ records }) => {
  const sleepRecords = useMemo(() => {
    const newRecords = { ...records };
    Object.keys(newRecords).forEach(d => { newRecords[d] = { ...newRecords[d], sleepDur: calculateSleepHours(newRecords[d].sleepStart, newRecords[d].sleepEnd) }; });
    return newRecords;
  }, [records]);
  return <GenericChart records={sleepRecords} field="sleepDur" title="Télémétrie Sommeil" color="white" unit="h" icon={<Moon size={16} />} />;
};
const HydrationEvolutionChart = ({ records }) => <GenericChart records={records} field="hydration" title="Suivi Hydratation" color="#22d3ee" unit="L" icon={<Droplets size={16} />} />;
const CaffeineEvolutionChart = ({ records }) => {
  const cafRecords = useMemo(() => {
    const newRecords = { ...records };
    Object.keys(newRecords).forEach(d => { newRecords[d] = { ...newRecords[d], totalCaf: (parseFloat(newRecords[d].monsterCount) || 0) * 150 }; });
    return newRecords;
  }, [records]);
  return <GenericChart records={cafRecords} field="totalCaf" title="Suivi Caféine" color="#facc15" unit="mg" icon={<Zap size={16} />} />;
};
const StepsEvolutionChart = ({ records }) => <GenericChart records={records} field="steps" title="Télémétrie NEAT" color="white" unit="pas" icon={<Activity size={16} />} />;
const HungerEvolutionChart = ({ records }) => <GenericChart records={records} field="hungerLevel" title="Télémétrie Faim" color="#fb7185" unit="/10" icon={<Brain size={16} />} maxValue={10} minValue={0} />;
const CaloriesEvolutionChart = ({ records }) => <GenericChart records={records} field="kcal" title="Énergie (Kcal)" color="#4ade80" unit="kcal" icon={<Flame size={16} />} />;
const MoodEvolutionChart = ({ records }) => <GenericChart records={records} field="moodScore" title="État Mental" color="#a855f7" unit="/10" icon={<Smile size={16} />} maxValue={10} minValue={0} />;
const EnergyEvolutionChart = ({ records }) => <GenericChart records={records} field="energyScore" title="Vitalité" color="#f97316" unit="/10" icon={<Battery size={16} />} maxValue={10} minValue={0} />;

function MeasurementsEvolutionChart({ records }) {
  const chartData = useMemo(() => {
    const sortedDates = Object.keys(records).filter(date => records[date].chest && parseFloat(records[date].chest) > 0).sort((a, b) => new Date(a) - new Date(b));
    if (sortedDates.length === 0) return null;
    const metrics = ['chest', 'love_handles', 'glutes', 'thigh'];
    const colors = { chest: '#22d3ee', love_handles: '#f472b6', glutes: '#4ade80', thigh: '#fbbf24' };
    const labels = { chest: 'Poitrine', love_handles: 'Hanches', glutes: 'Fesses', thigh: 'Cuisse' };
    let allValues = [];
    sortedDates.forEach(d => metrics.forEach(m => allValues.push(records[d][m])));
    const minVal = Math.min(...allValues) - 2; const maxVal = Math.max(...allValues) + 2; const range = maxVal - minVal || 1;
    const width = 1000; const height = 500; const px = 80; const py = 100;
    const lines = metrics.map(m => {
      const points = sortedDates.map((date, i) => ({
        x: sortedDates.length === 1 ? width/2 : px + (i * (width - px * 2)) / (sortedDates.length - 1),
        y: (height - py) - ((records[date][m] - minVal) * (height - py * 2)) / range,
        val: records[date][m], date
      }));
      const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
      return { key: m, color: colors[m], label: labels[m], path, points };
    });
    return { lines, width, height, px, py, sortedDates, hasLine: sortedDates.length >= 2 };
  }, [records]);

  return (
    <div className="relative w-full overflow-hidden bg-black/20 border border-white/10 rounded-[48px] p-10 backdrop-blur-3xl mt-6">
      <div className="flex justify-between items-center mb-8">
        <h4 className="text-[10px] font-black italic tracking-[0.2em] text-zinc-200 uppercase flex items-center gap-3"><Ruler size={16} className="text-white" /> Télémétrie Mensurations</h4>
        {chartData && (
          <div className="flex gap-4">
            {chartData.lines.map(l => (
              <div key={`legend-${l.key}`} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: l.color }} />
                <span className="text-[8px] font-bold uppercase text-zinc-400">{l.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      
      {chartData ? (
        <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} className="w-full h-80 drop-shadow-2xl">
          {chartData.lines.map(l => (
            <g key={`measure-line-${l.key}`}>
              {chartData.hasLine && <path d={l.path} fill="none" stroke={l.color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="opacity-80" />}
              {l.points.map((p, i) => (<g key={`measure-pt-${l.key}-${p.date}`}><circle cx={p.x} cy={p.y} r="6" fill="black" stroke={l.color} strokeWidth="3" /><text x={p.x} y={p.y - 15} textAnchor="middle" fill={l.color} className="text-xs font-black italic tracking-tighter" style={{ fontSize: '14px' }}>{p.val}</text></g>))}
            </g>
          ))}
          {chartData.sortedDates.map((date, i) => (<text key={`date-label-${date}`} x={chartData.sortedDates.length === 1 ? chartData.width/2 : chartData.px + (i * (chartData.width - chartData.px * 2)) / (chartData.sortedDates.length - 1)} y={chartData.height - 30} textAnchor="middle" fill="#71717a" className="font-bold uppercase" style={{ fontSize: '12px' }}>{new Date(date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}</text>))}
        </svg>
      ) : (
        <div className="h-80 flex flex-col items-center justify-center border border-dashed border-white/5 rounded-3xl opacity-30">
          <Ruler size={32} className="mb-4" />
          <p className="text-[10px] font-black italic uppercase tracking-widest">Télémétrie Mensurations en attente</p>
        </div>
      )}
    </div>
  );
}