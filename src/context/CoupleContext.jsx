import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured, BUCKETS } from '../lib/supabaseClient';

const CoupleContext = createContext();

const getStorageObjectPath = (bucket, value) => {
  if (!value || typeof value !== 'string') return null;
  if (!value.startsWith('http://') && !value.startsWith('https://')) return value;
  try {
    const pathname = new URL(value).pathname;
    const markers = [
      `/storage/v1/object/public/${bucket}/`,
      `/storage/v1/object/sign/${bucket}/`,
      `/storage/v1/object/authenticated/${bucket}/`
    ];
    const marker = markers.find((item) => pathname.includes(item));
    return marker ? decodeURIComponent(pathname.split(marker)[1]) : null;
  } catch {
    return null;
  }
};

const createSignedStorageUrl = async (bucket, value) => {
  const path = getStorageObjectPath(bucket, value);
  if (!path) return value || '';
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 604800);
  if (error) {
    console.error(`Could not create a secure media URL for ${bucket}:`, error);
    return '';
  }
  return data.signedUrl;
};


const DEFAULT_SETTINGS = {
  id: 1,
  his_name: 'Alex',
  her_name: 'Maya',
  his_timezone: 'America/New_York',
  her_timezone: 'Asia/Tokyo',
  anniversary_date: '2023-02-14',
  daily_love_note: 'Distance means so little when someone means so much. You are 4ever urs 💖'
};

const DEFAULT_CATEGORIES = ['Reunions', 'Vacation', 'Cozy Days', 'Surprises', 'Milestones'];

const DEFAULT_MEMORIES = [
  {
    id: 'mem-1',
    title: 'Our First Airport Reunion ✈️',
    description: 'Running through the terminal and hugging you tight after 4 months apart. The best feeling in the entire world.',
    media_url: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&q=80&w=1000',
    media_type: 'image',
    memory_date: '2023-06-15',
    category: 'Reunions',
    location: 'Airport Gate 4',
    is_featured: true
  },
  {
    id: 'mem-2',
    title: 'Midnight Beach Walk & Stargazing 🌊✨',
    description: 'Listening to the waves, holding hands, and counting shooting stars under the warm summer sky.',
    media_url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=1000',
    media_type: 'image',
    memory_date: '2023-08-22',
    category: 'Vacation',
    location: 'Sunset Beach',
    is_featured: true
  },
  {
    id: 'mem-3',
    title: 'Cozy Virtual Coffee Morning ☕📖',
    description: 'Even with thousands of miles between us, sipping coffee on Facetime every Sunday morning feels like home.',
    media_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=1000',
    media_type: 'image',
    memory_date: '2023-11-05',
    category: 'Cozy Days',
    location: 'Video Call Sanctuary',
    is_featured: true
  }
];

const DEFAULT_VOICE_NOTES = [
  {
    id: 'vn-1',
    title: 'Thinking of you before sleep... 🌙',
    person: 'him',
    audio_url: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3',
    duration: '0:42',
    transcript_or_note: 'Hey love, just wanted to leave you a gentle goodnight message. Close your eyes, I am right there with you.'
  },
  {
    id: 'vn-2',
    title: 'Good morning my sunshine! ☀️',
    person: 'her',
    audio_url: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3',
    duration: '0:35',
    transcript_or_note: 'Good morning gorgeous! Hope your day is bright and sweet. Can not wait for our call tonight!'
  }
];

const DEFAULT_ACTIVITIES = [
  { id: 'act-1', title: 'Virtual Star Gazing & Chill 🌌', description: 'Open up Stellarium online together, share screen, pick a constellation, and talk about future dreams while listening to low-fi beats.', category: 'online_date', estimated_minutes: 45, is_favorite: true },
  { id: 'act-2', title: 'Simultaneous Movie Watch Party 🍿', description: 'Use a synchronized watch party and react in real-time.', category: 'online_date', estimated_minutes: 120, is_favorite: false },
  { id: 'act-3', title: '21 Deep Questions for Couples 💬', description: 'Take turns asking thoughtful questions with honesty, vulnerability, and warmth.', category: 'deep_talk', estimated_minutes: 30, is_favorite: true },
  { id: 'act-4', title: 'Google Earth Exploration Date 🗺️', description: 'Pick a city you want to visit together and explore it.', category: 'game', estimated_minutes: 40, is_favorite: false },
  { id: 'act-5', title: 'Online Co-op Drawing Battle 🎨', description: 'Draw funny caricatures or sketch your future dream house together.', category: 'creative', estimated_minutes: 25, is_favorite: false }
];

export const playMelodiousChime = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    [659.25, 830.61, 987.77, 1318.51].forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.75);
    });
  } catch (error) {
    console.warn('Audio chime unavailable:', error);
  }
};

export const CoupleProvider = ({ children }) => {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [memories, setMemories] = useState(DEFAULT_MEMORIES);
  const [voiceNotes, setVoiceNotes] = useState(DEFAULT_VOICE_NOTES);
  const [activities, setActivities] = useState(DEFAULT_ACTIVITIES);
  const [coupleSettings, setCoupleSettingsState] = useState(DEFAULT_SETTINGS);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentAudio, setCurrentAudio] = useState(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [activeVoiceNote, setActiveVoiceNote] = useState(null);

  const isAdminUser = async (user) => {
    if (!user?.id || !isSupabaseConfigured) return false;
    const { data, error } = await supabase
      .from('user_access')
      .select('role,status')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) {
      console.error('Unable to verify administrator access:', error);
      return false;
    }
    return Boolean(data?.status === 'approved' && ['owner', 'admin'].includes(data.role));
  };

  const loadAllData = async () => {
    if (!isSupabaseConfigured) return;

    const [categoriesResult, memoriesResult, voiceNotesResult, activitiesResult, settingsResult] = await Promise.all([
      supabase.from('categories').select('id,name').order('name', { ascending: true }),
      supabase.from('memories').select('*').order('created_at', { ascending: false }),
      supabase.from('voice_notes').select('*').order('created_at', { ascending: false }),
      supabase.from('activities').select('*').order('created_at', { ascending: false }),
      supabase.from('couple_settings').select('*').eq('id', 1).maybeSingle()
    ]);

    if (!categoriesResult.error && categoriesResult.data?.length) setCategories(categoriesResult.data.map((item) => item.name));
    if (!memoriesResult.error && memoriesResult.data) {
      const resolved = await Promise.all(memoriesResult.data.map(async (item) => ({
        ...item,
        media_url: await createSignedStorageUrl(BUCKETS.MEMORIES, item.media_url)
      })));
      setMemories(resolved);
    }
    if (!voiceNotesResult.error && voiceNotesResult.data) {
      const resolved = await Promise.all(voiceNotesResult.data.map(async (item) => ({
        ...item,
        audio_url: await createSignedStorageUrl(BUCKETS.VOICE_NOTES, item.audio_url)
      })));
      setVoiceNotes(resolved);
    }
    if (!activitiesResult.error && activitiesResult.data) setActivities(activitiesResult.data);
    if (!settingsResult.error && settingsResult.data) setCoupleSettingsState(settingsResult.data);

    [categoriesResult, memoriesResult, voiceNotesResult, activitiesResult, settingsResult].forEach((result) => {
      if (result.error) console.error('Supabase data load failed:', result.error);
    });
  };

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let mounted = true;

    const initialize = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (mounted) setIsAdmin(await isAdminUser(user));
      await loadAllData();
    };

    initialize();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setTimeout(async () => {
          const authorized = await isAdminUser(session?.user);
          if (mounted) setIsAdmin(authorized);
        }, 0);
      }
    });

    const channel = supabase
      .channel('4ever-urs-data-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, loadAllData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'memories' }, loadAllData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'voice_notes' }, loadAllData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activities' }, loadAllData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'couple_settings' }, loadAllData)
      .subscribe();

    return () => {
      mounted = false;
      subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  const addCategory = async (name) => {
    const trimmed = name.trim();
    if (!trimmed || categories.some((item) => item.toLowerCase() === trimmed.toLowerCase())) return;
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.from('categories').insert({ name: trimmed }).select('id,name').single();
    if (error) throw error;
    setCategories((prev) => [...prev, data.name].sort((a, b) => a.localeCompare(b)));
    return data;
  };

  const deleteCategory = async (categoryName) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const { data: category, error: findError } = await supabase.from('categories').select('id').eq('name', categoryName).maybeSingle();
    if (findError) throw findError;
    if (!category) return;
    const { error: memoryError } = await supabase.from('memories').update({ category: 'Uncategorized' }).eq('category', categoryName);
    if (memoryError) throw memoryError;
    const { error } = await supabase.from('categories').delete().eq('id', category.id);
    if (error) throw error;
    setCategories((prev) => prev.filter((item) => item !== categoryName));
    setMemories((prev) => prev.map((memory) => memory.category === categoryName ? { ...memory, category: 'Uncategorized' } : memory));
  };

  const updateCategory = async (oldName, newName) => {
    const trimmed = newName.trim();
    if (!trimmed || categories.some((item) => item !== oldName && item.toLowerCase() === trimmed.toLowerCase())) return;
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const { data: category, error: findError } = await supabase.from('categories').select('id').eq('name', oldName).maybeSingle();
    if (findError) throw findError;
    if (!category) return;
    const { error: categoryError } = await supabase.from('categories').update({ name: trimmed }).eq('id', category.id);
    if (categoryError) throw categoryError;
    const { error: memoryError } = await supabase.from('memories').update({ category: trimmed }).eq('category', oldName);
    if (memoryError) throw memoryError;
    setCategories((prev) => prev.map((item) => item === oldName ? trimmed : item));
    setMemories((prev) => prev.map((memory) => memory.category === oldName ? { ...memory, category: trimmed } : memory));
  };

  const uploadFileFromPC = async (file, bucketName) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    if (!file) throw new Error('No file selected.');
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileName = `${Date.now()}_${crypto.randomUUID()}_${safeName}`;
    const { data, error } = await supabase.storage.from(bucketName).upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || undefined
    });
    if (error) throw error;
    return data.path;
  };

  const addMemory = async (newMem) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const { id, created_at, ...payload } = newMem;
    const { data, error } = await supabase.from('memories').insert(payload).select('*').single();
    if (error) throw error;
    const resolved = { ...data, media_url: await createSignedStorageUrl(BUCKETS.MEMORIES, data.media_url) };
    setMemories((prev) => [resolved, ...prev]);
    return resolved;
  };

  const deleteMemory = async (id) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const memory = memories.find((item) => item.id === id);
    const { error } = await supabase.from('memories').delete().eq('id', id);
    if (error) throw error;
    setMemories((prev) => prev.filter((item) => item.id !== id));
    const storagePath = getStorageObjectPath(BUCKETS.MEMORIES, memory?.media_url);
    if (storagePath) await supabase.storage.from(BUCKETS.MEMORIES).remove([storagePath]).catch(() => {});
  };

  const addVoiceNote = async (newNote) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const { id, created_at, ...payload } = newNote;
    const { data, error } = await supabase.from('voice_notes').insert(payload).select('*').single();
    if (error) throw error;
    const resolved = { ...data, audio_url: await createSignedStorageUrl(BUCKETS.VOICE_NOTES, data.audio_url) };
    setVoiceNotes((prev) => [resolved, ...prev]);
    return resolved;
  };

  const deleteVoiceNote = async (id) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const note = voiceNotes.find((item) => item.id === id);
    const { error } = await supabase.from('voice_notes').delete().eq('id', id);
    if (error) throw error;
    setVoiceNotes((prev) => prev.filter((item) => item.id !== id));
    const storagePath = getStorageObjectPath(BUCKETS.VOICE_NOTES, note?.audio_url);
    if (storagePath) await supabase.storage.from(BUCKETS.VOICE_NOTES).remove([storagePath]).catch(() => {});
  };

  const addActivity = async (newActivity) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const { id, created_at, ...payload } = newActivity;
    const { data, error } = await supabase.from('activities').insert(payload).select('*').single();
    if (error) throw error;
    setActivities((prev) => [data, ...prev]);
    return data;
  };

  const deleteActivity = async (id) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const { error } = await supabase.from('activities').delete().eq('id', id);
    if (error) throw error;
    setActivities((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleFavoriteActivity = async (id) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const activity = activities.find((item) => item.id === id);
    if (!activity) return;
    const { error } = await supabase.from('activities').update({ is_favorite: !activity.is_favorite }).eq('id', id);
    if (error) throw error;
    setActivities((prev) => prev.map((item) => item.id === id ? { ...item, is_favorite: !item.is_favorite } : item));
  };

  const setCoupleSettings = async (nextSettings) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const payload = {
      id: 1,
      his_name: nextSettings.his_name,
      her_name: nextSettings.her_name,
      his_timezone: nextSettings.his_timezone,
      her_timezone: nextSettings.her_timezone,
      anniversary_date: nextSettings.anniversary_date,
      daily_love_note: nextSettings.daily_love_note
    };
    const { data, error } = await supabase.from('couple_settings').upsert(payload, { onConflict: 'id' }).select('*').single();
    if (error) throw error;
    setCoupleSettingsState(data);
    return data;
  };

  const loginAdmin = async (password) => {
    if (!isSupabaseConfigured) return false;
    const adminEmail = import.meta.env.VITE_ADMIN_EMAIL;
    if (!adminEmail || !password) return false;
    const { data, error } = await supabase.auth.signInWithPassword({ email: adminEmail, password });
    if (error) {
      console.error('Admin sign-in failed:', error);
      setIsAdmin(false);
      return false;
    }
    const authorized = await isAdminUser(data.user);
    setIsAdmin(authorized);
    if (!authorized) await supabase.auth.signOut({ scope: 'local' });
    return authorized;
  };

  const logoutAdmin = async () => {
    if (isSupabaseConfigured) await supabase.auth.signOut({ scope: 'local' });
    setIsAdmin(false);
  };

  const playVoiceNote = (note) => {
    if (currentAudio) currentAudio.pause();
    if (activeVoiceNote?.id === note.id && isPlayingAudio) {
      setIsPlayingAudio(false);
      return;
    }
    const audio = new Audio(note.audio_url);
    audio.play().then(() => {
      setIsPlayingAudio(true);
      setActiveVoiceNote(note);
      setCurrentAudio(audio);
    }).catch((error) => console.error('Audio playback error:', error));
    audio.onended = () => {
      setIsPlayingAudio(false);
      setCurrentAudio(null);
    };
  };

  const stopVoiceNote = () => {
    if (currentAudio) currentAudio.pause();
    setCurrentAudio(null);
    setIsPlayingAudio(false);
  };

  const value = {
    categories, addCategory, deleteCategory, updateCategory,
    memories, voiceNotes, activities, coupleSettings, setCoupleSettings,
    isAdmin, loginAdmin, logoutAdmin,
    activeVoiceNote, isPlayingAudio, playVoiceNote, stopVoiceNote,
    playMelodiousChime, uploadFileFromPC,
    addMemory, deleteMemory, addVoiceNote, deleteVoiceNote,
    addActivity, deleteActivity, toggleFavoriteActivity
  };

  return <CoupleContext.Provider value={value}>{children}</CoupleContext.Provider>;
};

export const useCouple = () => useContext(CoupleContext);
