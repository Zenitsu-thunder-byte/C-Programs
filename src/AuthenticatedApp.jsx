import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { DEFAULT_DAILY_ACTIVITIES } from './dailyActivities';
import { getActivityImage, migrateActivityImages } from './activityVisuals.js';
import { INITIAL_HABITS, createStarterHabits, getHabitVerificationType } from './data';
import { useCurrentDateKey, useScopedLocalStorage } from './hooks';
import { calculateNextStreak, getLocalDateKey, getStageFromStreak } from './utils';
import { clearSession, getValidSession, sessionIsStillValid, updateStoredSession } from './auth';
import {
  DEFAULT_PROFILE_PREFS,
  PROFILE_KEY,
  PROFILE_PREFS_KEY,
  getNextReminderDelay,
  normalizeProfilePrefs,
  playFlorivowSound,
} from './profileSettings';
import {
  DEFAULT_DAILY_RETURN_STATE,
  buildDailyReminderCopy,
  createReturnVisitSnapshot,
  normalizeDailyReturnState,
  recordDailyOpen,
} from './dailyReturn.js';
import {
  DATA_KEYS,
  getScopedStorageKey,
  getSessionDataScope,
  clearScopedStorage,
  readScopedStorage,
  writeScopedStorage,
} from './storageScope';
import DashboardLoadingFallback from './components/dashboard/DashboardLoadingFallback';
import DashboardShell from './components/dashboard/DashboardShell';
import { resetDocumentScroll } from './components/dashboard/documentScroll';
import { WATER_DROPS_PER_COMPLETION } from './productConfig.js';
import { DEFAULT_GARDEN_GAME_STATE, normalizeGardenGameState } from './gardenGame.js';
import { logoutCloudAccount } from './cloudAuth.js';
import { buildCloudSyncEnvelope, pullCloudGarden, pushCloudGarden } from './cloudSync.js';
import { storeCloudBase, storeCloudConflict } from './cloudGarden.js';
import { isExpiredCloudSessionError } from './offlineSession.js';
import {
  APP_NAV,
  CollectionPage,
  AUTHENTICATED_PATHS,
  EnhancedGardenPage,
  EnhancedProfilePage,
  EnhancedProgressPage,
  FitnessSync,
  HabitsPage,
  HarvestPage,
  Onboarding,
  PAGE_PATHS,
  PATH_PAGES,
  PlantPage,
  RUN_TRACKER_PATH,
  RunTracker,
  TodayDashboard,
} from './components/dashboard/routes';
import {
  DEFAULT_PROFILE,
  EMPTY_FITNESS_DATA,
  prepareSessionData,
  starterPlots,
} from './components/dashboard/sessionData';
import './styles/authenticated.css';

export default function AuthenticatedApp({ initialSession, onSessionChange, onRequestAuth }){
 const navigate=useNavigate();
 const location=useLocation();
 const requestedPathRef=useRef(AUTHENTICATED_PATHS.has(location.pathname)?location.pathname:'/today');
 const session=initialSession;
 const preparedSessionRef=useRef(null);
 if(session&&preparedSessionRef.current!==session.id){
  prepareSessionData(session);
  preparedSessionRef.current=session.id;
 }
 const dataScope=getSessionDataScope(session);
 const [habits,setHabits]=useScopedLocalStorage(dataScope,DATA_KEYS.habits,session?.demo?INITIAL_HABITS:[]);
 const [activeId,setActiveId]=useState(null);
 const [plots,setPlots]=useScopedLocalStorage(dataScope,DATA_KEYS.plots,starterPlots);
 const [inventory,setInventory]=useScopedLocalStorage(dataScope,DATA_KEYS.inventory,{});
 const [harvestHistory,setHarvestHistory]=useScopedLocalStorage(dataScope,DATA_KEYS.harvestHistory,[]);
 const [harvestSales,setHarvestSales]=useScopedLocalStorage(dataScope,DATA_KEYS.harvestSales,[]);
 const [harvestDiscoveries,setHarvestDiscoveries]=useScopedLocalStorage(dataScope,DATA_KEYS.harvestDiscoveries,[]);
 const [coins,setCoins]=useScopedLocalStorage(dataScope,DATA_KEYS.coins,session?.demo?120:0);
 const [seeds,setSeeds]=useScopedLocalStorage(dataScope,DATA_KEYS.seeds,session?.demo?3:1);
 const [waterDrops,setWaterDrops]=useScopedLocalStorage(dataScope,DATA_KEYS.waterDrops,session?.demo?3:0);
 const [seedInventory,setSeedInventory]=useScopedLocalStorage(dataScope,DATA_KEYS.seedInventory,{});
 const [storedGardenGame,setGardenGame]=useScopedLocalStorage(dataScope,DATA_KEYS.gardenGame,DEFAULT_GARDEN_GAME_STATE);
 const [rewardGuideSeen,setRewardGuideSeen]=useScopedLocalStorage(dataScope,DATA_KEYS.rewardGuideSeen,{});
 const [storedDailyReturn,setStoredDailyReturn]=useScopedLocalStorage(dataScope,DATA_KEYS.dailyReturn,DEFAULT_DAILY_RETURN_STATE);
 const dailyReturnState=useMemo(()=>normalizeDailyReturnState(storedDailyReturn),[storedDailyReturn]);
 const setDailyReturnState=next=>setStoredDailyReturn(current=>normalizeDailyReturnState(typeof next==='function'?next(normalizeDailyReturnState(current)):next));
 const returnVisitRef=useRef({scope:null,snapshot:null});
 if(returnVisitRef.current.scope!==dataScope){
  returnVisitRef.current={scope:dataScope,snapshot:createReturnVisitSnapshot(dailyReturnState)};
 }
 const returnVisit=returnVisitRef.current.snapshot;
 const dailyReturnLatestRef=useRef(dailyReturnState);
 const gardenGame=useMemo(()=>normalizeGardenGameState(storedGardenGame),[storedGardenGame]);
 const [activities,setActivities]=useScopedLocalStorage(dataScope,DATA_KEYS.activities,DEFAULT_DAILY_ACTIVITIES);
 const [dailyChallengeRewardDate,setDailyChallengeRewardDate]=useScopedLocalStorage(dataScope,DATA_KEYS.dailyChallengeRewardDate,null);
 const [fitnessConnections,setFitnessConnections]=useScopedLocalStorage(dataScope,DATA_KEYS.fitnessConnections,{});
 const [fitnessData,setFitnessData]=useScopedLocalStorage(dataScope,DATA_KEYS.fitnessData,EMPTY_FITNESS_DATA);
 const [storedProfilePrefs,setStoredProfilePrefs]=useScopedLocalStorage(dataScope,PROFILE_PREFS_KEY,DEFAULT_PROFILE_PREFS);
 const [profile,setProfile]=useScopedLocalStorage(dataScope,PROFILE_KEY,{...DEFAULT_PROFILE,name:session?.name||DEFAULT_PROFILE.name});
 const [onboardingCompleted,setOnboardingCompleted]=useScopedLocalStorage(dataScope,DATA_KEYS.onboardingCompleted,Boolean(session?.demo));
 const profilePrefs=useMemo(()=>normalizeProfilePrefs(storedProfilePrefs),[storedProfilePrefs]);
 const setProfilePrefs=next=>setStoredProfilePrefs(current=>normalizeProfilePrefs(typeof next==='function'?next(normalizeProfilePrefs(current)):next));
 const today=useCurrentDateKey();
 const gpsRewardLockRef=useRef(null);
 const dailyChallengeRewardLockRef=useRef(null);
 const habitRewardLocksRef=useRef(new Set());
 const dailyHabits=useMemo(()=>habits.map(h=>({...h,image:getActivityImage(h),completedToday:h.lastCompletedDate===today})),[habits,today]);
 const vitality=useMemo(()=>dailyHabits.length?Math.round(dailyHabits.filter(h=>h.completedToday).length/dailyHabits.length*100):0,[dailyHabits]);
 const completedMissionsToday=useMemo(()=>activities.filter(activity=>activity.completedDate===today).length,[activities,today]);
 const dailyChallengeRewardClaimed=dailyChallengeRewardDate===today;
 const timerStorageKey=getScopedStorageKey(dataScope,DATA_KEYS.activeMissionTimer);
 const gpsRunStorageKey=getScopedStorageKey(dataScope,DATA_KEYS.activeGpsRun);
 const isAuthenticated=Boolean(session);
 const activePage=location.pathname===RUN_TRACKER_PATH?'run-tracker':PATH_PAGES[location.pathname]||'today';
 const navigateToPage=useCallback(pageId=>navigate(PAGE_PATHS[pageId]||'/today'),[navigate]);
 useEffect(()=>{
  // Repair older saved records that still point to botanical catalogue art.
  // The migration is idempotent and preserves uploaded/remote user images.
  setHabits(current=>migrateActivityImages(current));
  setActivities(current=>migrateActivityImages(current));
 },[dataScope,setActivities,setHabits]);

 const cloudRevisionRef=useRef(String(session?.cloudRevision||'0'));
 const cloudSyncTimerRef=useRef(null);
 const cloudSyncInFlightRef=useRef(false);
 const cloudPendingSnapshotRef=useRef(null);
 const cloudSyncBlockedRef=useRef(false);
 const cloudSnapshot=useMemo(()=>({
  [DATA_KEYS.habits]:habits,
  [DATA_KEYS.plots]:plots,
  [DATA_KEYS.inventory]:inventory,
  [DATA_KEYS.harvestHistory]:harvestHistory,
  [DATA_KEYS.harvestSales]:harvestSales,
  [DATA_KEYS.harvestDiscoveries]:harvestDiscoveries,
  [DATA_KEYS.coins]:coins,
  [DATA_KEYS.seeds]:seeds,
  [DATA_KEYS.waterDrops]:waterDrops,
  [DATA_KEYS.seedInventory]:seedInventory,
  [DATA_KEYS.activities]:activities,
  [DATA_KEYS.dailyChallengeRewardDate]:dailyChallengeRewardDate,
  [DATA_KEYS.fitnessConnections]:fitnessConnections,
  [DATA_KEYS.fitnessData]:fitnessData,
  [DATA_KEYS.profilePrefs]:profilePrefs,
  [DATA_KEYS.profile]:profile,
  [DATA_KEYS.onboardingCompleted]:onboardingCompleted,
  [DATA_KEYS.gpsRunRewardDate]:readScopedStorage(dataScope,DATA_KEYS.gpsRunRewardDate,null),
  [DATA_KEYS.gardenGame]:gardenGame,
  [DATA_KEYS.rewardGuideSeen]:rewardGuideSeen,
  [DATA_KEYS.dailyReturn]:dailyReturnState,
 }),[activities,coins,dailyChallengeRewardDate,dailyReturnState,dataScope,fitnessConnections,fitnessData,gardenGame,habits,harvestDiscoveries,harvestHistory,harvestSales,inventory,onboardingCompleted,plots,profile,profilePrefs,rewardGuideSeen,seedInventory,seeds,waterDrops]);
 const announceCloudSync=useCallback((status,extra={})=>{
  window.dispatchEvent(new CustomEvent('florivow:cloud-sync-status',{detail:{scope:dataScope,status,...extra}}));
 },[dataScope]);
 const flushCloudSync=useCallback(async()=>{
  if(!session?.cloud||cloudSyncBlockedRef.current||cloudSyncInFlightRef.current)return;
  const snapshot=cloudPendingSnapshotRef.current;
  if(!snapshot)return;
  cloudPendingSnapshotRef.current=null;
  cloudSyncInFlightRef.current=true;
  announceCloudSync('syncing');
  try{
   const envelope=buildCloudSyncEnvelope({accountId:session.accountId,data:snapshot,revision:cloudRevisionRef.current});
   const result=await pushCloudGarden(envelope,{expectedRevision:cloudRevisionRef.current,csrfToken:session.csrfToken});
   cloudRevisionRef.current=String(result.revision||cloudRevisionRef.current);
   storeCloudBase(dataScope,snapshot,cloudRevisionRef.current);
   updateStoredSession({...session,cloudRevision:cloudRevisionRef.current,offlineRestored:false,offlineRestoredAt:null});
   announceCloudSync('synced',{revision:cloudRevisionRef.current,syncedAt:Date.now()});
  }catch(error){
   if(error?.code==='REVISION_CONFLICT'){
    let remoteData={};
    let remoteRevision=error?.payload?.currentRevision||null;
    try{
     const remote=await pullCloudGarden();
     remoteData=remote.data||{};
     remoteRevision=remote.revision||remoteRevision;
    }catch{/* Preserve the local snapshot even if the latest remote copy is temporarily unavailable. */}
    storeCloudConflict(dataScope,{localData:snapshot,remoteData,localRevision:cloudRevisionRef.current,remoteRevision});
    cloudSyncBlockedRef.current=true;
    announceCloudSync('conflict',{message:'This garden changed on another device. Your local copy was preserved; reload to review the latest cloud version.'});
   }else if(isExpiredCloudSessionError(error)){
    cloudSyncBlockedRef.current=true;
    announceCloudSync('expired',{message:'Your secure cloud session expired. Sign in again to resume sync.'});
    window.dispatchEvent(new CustomEvent('florivow:cloud-session-expired'));
   }else{
    cloudPendingSnapshotRef.current=snapshot;
    announceCloudSync(error?.code==='CLOUD_UNREACHABLE'?'offline':'error',{message:error?.message||'Cloud sync could not finish.'});
   }
  }finally{
   cloudSyncInFlightRef.current=false;
   const connectionAvailable=typeof navigator==='undefined'||navigator.onLine!==false;
   if(cloudPendingSnapshotRef.current&&!cloudSyncBlockedRef.current&&connectionAvailable){
    window.clearTimeout(cloudSyncTimerRef.current);
    cloudSyncTimerRef.current=window.setTimeout(flushCloudSync,5000);
   }
  }
 },[announceCloudSync,dataScope,session]);

 useEffect(()=>{
  if(!session?.cloud)return undefined;
  const handleOnline=()=>{
   announceCloudSync('syncing',{message:'Connection restored. Retrying saved changes.'});
   window.clearTimeout(cloudSyncTimerRef.current);
   cloudSyncTimerRef.current=window.setTimeout(flushCloudSync,250);
  };
  const handleOffline=()=>{
   window.clearTimeout(cloudSyncTimerRef.current);
   announceCloudSync('offline',{message:'You are offline. Changes remain safely stored on this device.'});
  };
  window.addEventListener('online',handleOnline);
  window.addEventListener('offline',handleOffline);
  if(typeof navigator!=='undefined'&&navigator.onLine===false)handleOffline();
  return()=>{
   window.removeEventListener('online',handleOnline);
   window.removeEventListener('offline',handleOffline);
  };
 },[announceCloudSync,flushCloudSync,session]);

 useEffect(()=>{
  if(!session?.cloud)return undefined;
  cloudRevisionRef.current=String(session.cloudRevision||cloudRevisionRef.current||'0');
  cloudPendingSnapshotRef.current=cloudSnapshot;
  window.clearTimeout(cloudSyncTimerRef.current);
  if(typeof navigator==='undefined'||navigator.onLine!==false){
   cloudSyncTimerRef.current=window.setTimeout(flushCloudSync,1200);
  }else{
   announceCloudSync('offline',{message:'You are offline. Changes remain safely stored on this device.'});
  }
  return()=>window.clearTimeout(cloudSyncTimerRef.current);
 },[announceCloudSync,cloudSnapshot,flushCloudSync,session]);

 useEffect(()=>{
  dailyReturnLatestRef.current=dailyReturnState;
 },[dailyReturnState]);

 useEffect(()=>{
  if(!session)return;
  setStoredDailyReturn(current=>normalizeDailyReturnState(recordDailyOpen(current,{page:activePage,currentDateKey:today,now:Date.now()})));
 },[activePage,dataScope,session,setStoredDailyReturn,today]);

 useEffect(()=>{
  if(!session)return undefined;
  const persistReturnState=()=>{
   const next=recordDailyOpen(dailyReturnLatestRef.current,{page:activePage,currentDateKey:getLocalDateKey(),now:Date.now()});
   dailyReturnLatestRef.current=next;
   writeScopedStorage(dataScope,DATA_KEYS.dailyReturn,next);
  };
  window.addEventListener('pagehide',persistReturnState);
  return()=>window.removeEventListener('pagehide',persistReturnState);
 },[activePage,dataScope,session]);

 useEffect(()=>{
  const currentItem=APP_NAV.find(item=>item.path===location.pathname);
  document.title=currentItem?`${currentItem.label} | Florivow`:'Florivow — Virtual Garden Habit Tracker';
 },[location.pathname]);


 useEffect(()=>{
  const currentPath=location.pathname;
  if(!session){
   if(currentPath!=='/')navigate('/',{replace:true});
   return;
  }
  if(!session.demo&&!onboardingCompleted)return;
  if(currentPath==='/'||!AUTHENTICATED_PATHS.has(currentPath))navigate('/today',{replace:true});
 },[location.pathname,navigate,onboardingCompleted,session]);

 useEffect(()=>{
  if(!habits.length){setActiveId(null);return;}
  if(!habits.some(habit=>habit.id===activeId))setActiveId(habits[0].id);
 },[activeId,habits]);

 useLayoutEffect(()=>{
  resetDocumentScroll();
  const frame=window.requestAnimationFrame(resetDocumentScroll);
  return()=>window.cancelAnimationFrame(frame);
 },[location.pathname,isAuthenticated,onboardingCompleted]);

 useEffect(()=>{
  if(!('scrollRestoration' in window.history))return undefined;
  const previous=window.history.scrollRestoration;
  window.history.scrollRestoration='manual';
  return()=>{window.history.scrollRestoration=previous;};
 },[]);

 useEffect(()=>{
  const root=document.documentElement;
  root.dataset.reducedMotion=profilePrefs.reducedMotion?'true':'false';
  root.dataset.reducedTransparency=profilePrefs.reducedTransparency?'true':'false';
  root.dataset.highContrast=profilePrefs.highContrast?'true':'false';
  root.dataset.comfortableText=profilePrefs.comfortableText?'true':'false';
  root.dataset.privateProfile=profilePrefs.private?'true':'false';
 },[profilePrefs.comfortableText,profilePrefs.highContrast,profilePrefs.private,profilePrefs.reducedMotion,profilePrefs.reducedTransparency]);

 useEffect(()=>{
  if(!profilePrefs.sound)return undefined;
  const handleClick=event=>{
   const button=event.target instanceof Element?event.target.closest('button,[role="button"]'):null;
   if(!button||button.hasAttribute('data-sound-disabled')||button.disabled)return;
   playFlorivowSound('click');
  };
  document.addEventListener('click',handleClick,true);
  return()=>document.removeEventListener('click',handleClick,true);
 },[profilePrefs.sound]);

 useEffect(()=>{
  if(!session||!profilePrefs.reminders||typeof Notification==='undefined'||Notification.permission!=='granted')return undefined;
  let timer;
  const schedule=()=>{
   timer=window.setTimeout(()=>{
    const remainingActivities=activities.filter(activity=>activity.completedDate!==today&&(activity.scheduleType!=='once'||activity.scheduledDate===today));
    const copy=buildDailyReminderCopy({
     remainingActivities,
     completedCount:activities.filter(activity=>activity.completedDate===today).length,
     readyToHarvest:plots.filter(plot=>Number(plot?.plant?.growth||0)>=100).length,
     waterDrops,
    });
    try{
     const notification=new Notification(copy.title,{body:copy.body,tag:'florivow-daily-reminder',icon:'/icons/icon-192.png'});
     notification.onclick=()=>{
      window.focus();
      navigateToPage(copy.target);
      notification.close();
     };
    }catch(error){console.warn('Could not show reminder notification',error);}
    schedule();
   },getNextReminderDelay(profilePrefs.reminderTime));
  };
  schedule();
  return()=>window.clearTimeout(timer);
 },[activities,navigateToPage,plots,profilePrefs.reminderTime,profilePrefs.reminders,session,today,waterDrops]);

 useEffect(()=>{
  if(completedMissionsToday<5||dailyChallengeRewardClaimed||dailyChallengeRewardLockRef.current===today)return;
  dailyChallengeRewardLockRef.current=today;
  setDailyChallengeRewardDate(today);
  setSeeds(value=>value+1);
 },[completedMissionsToday,dailyChallengeRewardClaimed,setDailyChallengeRewardDate,setSeeds,today]);

 const waterHabit=(id,verificationType='manual',proof={})=>{
  const habit=habits.find(item=>item.id===id);
  const completionKey=`${id}:${today}`;
  if(!habit||habit.lastCompletedDate===today||habitRewardLocksRef.current.has(completionKey))return;
  habitRewardLocksRef.current.add(completionKey);
  const history=habit.completionHistory||[];
  const streak=calculateNextStreak(habit.lastCompletedDate,habit.streak||0,today);
  const resolvedType=['timer','gps','counter','reflection','manual'].includes(verificationType)?verificationType:getHabitVerificationType(habit);
  const rewardByType={gps:20,timer:15,counter:10,reflection:10,manual:5};
  const updatedHabit={...habit,lastCompletedDate:today,completedToday:true,streak,stage:getStageFromStreak(streak),completionHistory:[...new Set([...history,today])],lastVerification:{type:resolvedType,at:Date.now(),proof}};
  setHabits(items=>items.map(item=>item.id===id&&item.lastCompletedDate!==today?updatedHabit:item));
  setCoins(value=>value+(rewardByType[resolvedType]||5));
  setWaterDrops(value=>value+WATER_DROPS_PER_COMPLETION);
  if(resolvedType!=='manual'&&history.length%3===2)setSeeds(value=>value+1);
 };


 const saveUnverifiedRun=workout=>{
  setFitnessData(data=>{
   if((data.workouts||[]).some(savedWorkout=>savedWorkout.id===workout.id))return data;
   return {
    ...data,
    date:getLocalDateKey(),
    lastSyncedAt:new Date().toISOString(),
    verification:'florivow-gps',
    dataTrust:'device-recorded',
    rewardEligible:false,
    steps:Math.max(data.steps||0,workout.steps||0),
    distanceKm:Number(((data.distanceKm||0)+(workout.distanceKm||0)).toFixed(2)),
    activeMinutes:(data.activeMinutes||0)+(workout.durationMinutes||0),
    workouts:[workout,...(data.workouts||[])].slice(0,50),
   };
  });
 };

 const saveVerifiedRun=workout=>{
  const runDate=getLocalDateKey();
  const runAlreadyCompleted=activities.some(activity=>activity.id==='run-30'&&activity.completedDate===runDate);
  const rewardDate=readScopedStorage(dataScope,DATA_KEYS.gpsRunRewardDate,null);
  const rewardAlreadyClaimed=runAlreadyCompleted||gpsRewardLockRef.current===runDate||rewardDate===runDate;

  setFitnessData(data=>{
   if((data.workouts||[]).some(savedWorkout=>savedWorkout.id===workout.id))return data;
   return {...data,steps:Math.max(data.steps||0,workout.steps||0),distanceKm:Number(((data.distanceKm||0)+(workout.distanceKm||0)).toFixed(2)),activeMinutes:(data.activeMinutes||0)+(workout.durationMinutes||0),workouts:[workout,...(data.workouts||[])].slice(0,50)};
  });
  setActivities(items=>items.map(activity=>activity.id==='run-30'&&activity.completedDate!==runDate?{...activity,completedDate:runDate,completionHistory:[...new Set([...(activity.completionHistory||[]),runDate])],totalCompletions:(activity.totalCompletions||0)+1,verification:'Florivow GPS',workoutId:workout.id}:activity));
  setHabits(items=>{
   const runDay=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date().getDay()];
   const candidate=items.find(item=>!item.archived&&item.lastCompletedDate!==runDate&&getHabitVerificationType(item)==='gps'&&(!Array.isArray(item.scheduledDays)||!item.scheduledDays.length||item.scheduledDays.includes(runDay)));
   if(!candidate)return items;
   const history=candidate.completionHistory||[];
   const streak=calculateNextStreak(candidate.lastCompletedDate,candidate.streak||0,runDate);
   return items.map(item=>item.id===candidate.id?{...item,lastCompletedDate:runDate,completedToday:true,streak,stage:getStageFromStreak(streak),completionHistory:[...new Set([...history,runDate])],lastVerification:{type:'gps',at:Date.now(),proof:{workoutId:workout.id,distanceKm:workout.distanceKm,durationMinutes:workout.durationMinutes}}}:item);
  });

  if(rewardAlreadyClaimed)return {rewardGranted:false};
  gpsRewardLockRef.current=runDate;
  writeScopedStorage(dataScope,DATA_KEYS.gpsRunRewardDate,runDate);
  setCoins(value=>value+25);
  setSeeds(value=>value+1);
  setWaterDrops(value=>value+WATER_DROPS_PER_COMPLETION);
  return {rewardGranted:true};
 };

 const finishOnboarding=selectedHabitIds=>{
  const cleanHabits=createStarterHabits(selectedHabitIds);
  setHabits(cleanHabits);
  setActiveId(cleanHabits[0]?.id||null);
  setCoins(0);
  setSeeds(1);
  setWaterDrops(0);
  setPlots(starterPlots);
  setInventory({});
  setSeedInventory({});
  setHarvestHistory([]);
  setHarvestSales([]);
  setHarvestDiscoveries([]);
  setFitnessConnections({});
  setFitnessData(EMPTY_FITNESS_DATA);
  setOnboardingCompleted(true);
  requestedPathRef.current='/today';
  navigate('/today',{replace:true});
 };

 const logout=async()=>{
  if(session?.cloud){
   try{await logoutCloudAccount(session);}catch{/* Local sign-out still completes if the network is unavailable. */}
  }
  if(session?.demo)clearScopedStorage(dataScope);
  clearSession();
  onSessionChange(null);
  requestedPathRef.current='/today';
  navigate('/',{replace:true});
 };

 const createAccountFromDemo=()=>{
  if(!session?.demo)return;
  clearScopedStorage(dataScope);
  clearSession();
  onRequestAuth?.('signup');
  onSessionChange(null);
  requestedPathRef.current='/today';
  navigate('/',{replace:true});
 };

 useEffect(()=>{
  if(!session)return undefined;
  const validate=()=>{
   if(sessionIsStillValid(session))return;
   clearSession();
   onSessionChange(null);
   requestedPathRef.current='/today';
   navigate('/',{replace:true});
  };
  const handleVisibility=()=>{if(document.visibilityState==='visible')validate();};
  const handleStorage=event=>{
   if(!['vg-session-v2','vg-session-v1','vg-local-account-v1'].includes(event.key))return;
   const restored=getValidSession();
   if(restored){
    prepareSessionData(restored);
    onSessionChange(restored);
    const currentPath=window.location.pathname;
    navigate(AUTHENTICATED_PATHS.has(currentPath)?currentPath:'/today',{replace:true});
   }else{
    onSessionChange(null);
    requestedPathRef.current='/today';
    navigate('/',{replace:true});
   }
  };
  const timer=window.setInterval(validate,60000);
  window.addEventListener('focus',validate);
  window.addEventListener('storage',handleStorage);
  document.addEventListener('visibilitychange',handleVisibility);
  return()=>{window.clearInterval(timer);window.removeEventListener('focus',validate);window.removeEventListener('storage',handleStorage);document.removeEventListener('visibilitychange',handleVisibility);};
 },[navigate,onSessionChange,session]);

 const props={coins,seeds,waterDrops};
 if(!session)return null;
 if(!session.demo&&!onboardingCompleted)return <MotionConfig reducedMotion={profilePrefs.reducedMotion?'always':'never'}><Suspense fallback={<DashboardLoadingFallback fullscreen label="Preparing your garden"/>}><Onboarding name={profile?.name||session.name} onComplete={finishOnboarding} onLogout={logout}/></Suspense></MotionConfig>;

 if(activePage==='run-tracker')return <MotionConfig reducedMotion={profilePrefs.reducedMotion?'always':'never'}><Suspense fallback={<DashboardLoadingFallback fullscreen label="Opening run tracker"/>}><RunTracker onBack={()=>navigate('/today')} onVerifiedComplete={saveVerifiedRun} onSaveRun={saveUnverifiedRun} storageKey={gpsRunStorageKey}/></Suspense></MotionConfig>;
 let content;
 if(activePage==='garden')content=<EnhancedGardenPage plots={plots} setPlots={setPlots} inventory={inventory} setInventory={setInventory} harvestHistory={harvestHistory} setHarvestHistory={setHarvestHistory} seeds={seeds} setSeeds={setSeeds} coins={coins} setCoins={setCoins} waterDrops={waterDrops} setWaterDrops={setWaterDrops} seedInventory={seedInventory} setSeedInventory={setSeedInventory} gardenGame={gardenGame} setGardenGame={setGardenGame} onNavigate={navigateToPage}/>;
 else if(activePage==='plant')content=<PlantPage {...props} setCoins={setCoins} seedInventory={seedInventory} setSeedInventory={setSeedInventory} gardenGame={gardenGame}/>;
 else if(activePage==='harvest')content=<HarvestPage inventory={inventory} setInventory={setInventory} harvestHistory={harvestHistory} harvestSales={harvestSales} setHarvestSales={setHarvestSales} harvestDiscoveries={harvestDiscoveries} setHarvestDiscoveries={setHarvestDiscoveries} setCoins={setCoins} onNavigate={navigateToPage} {...props}/>;
 else if(activePage==='collection')content=<CollectionPage gardenGame={gardenGame} plots={plots} inventory={inventory} harvestHistory={harvestHistory} harvestDiscoveries={harvestDiscoveries} seedInventory={seedInventory}/>;
 else if(activePage==='habits')content=<HabitsPage habits={dailyHabits} setHabits={setHabits} activeId={activeId} setActiveId={setActiveId} onComplete={waterHabit} onStartRun={()=>navigate(RUN_TRACKER_PATH)} coins={coins} seeds={seeds} waterDrops={waterDrops}/>;
 else if(activePage==='fitness')content=<FitnessSync connections={fitnessConnections} setConnections={setFitnessConnections} fitnessData={fitnessData} setFitnessData={setFitnessData} activities={activities} setActivities={setActivities} setCoins={setCoins} setWaterDrops={setWaterDrops}/>;
 else if(activePage==='progress')content=<EnhancedProgressPage habits={dailyHabits} activities={activities} fitnessData={fitnessData} plots={plots} inventory={inventory} gardenGame={gardenGame} dailyReturnState={dailyReturnState} onNavigate={navigateToPage} {...props}/>;
 else if(activePage==='profile')content=<EnhancedProfilePage habits={dailyHabits} activities={activities} fitnessData={fitnessData} plots={plots} inventory={inventory} gardenGame={gardenGame} session={session} onLogout={logout} prefs={profilePrefs} setPrefs={setProfilePrefs} fitnessConnections={fitnessConnections} setFitnessConnections={setFitnessConnections} profile={profile} setProfile={setProfile} onNavigate={navigateToPage} {...props}/>;
 else content=<TodayDashboard habits={dailyHabits} vitality={vitality} activities={activities} setActivities={setActivities} setCoins={setCoins} waterDrops={waterDrops} setWaterDrops={setWaterDrops} plots={plots} inventory={inventory} onNavigate={navigateToPage} onStartRun={()=>navigate(RUN_TRACKER_PATH)} timerStorageKey={timerStorageKey} dailyReturnState={dailyReturnState} setDailyReturnState={setDailyReturnState} returnVisit={returnVisit} dailyBriefEnabled={profilePrefs.dailyBrief} eveningReflectionEnabled={profilePrefs.eveningReflection} displayName={profile?.name||session?.name} isDemo={Boolean(session?.demo)} onCreateAccount={createAccountFromDemo} {...props}/>;
 return <MotionConfig reducedMotion={profilePrefs.reducedMotion?'always':'never'}><DashboardShell page={activePage} vitality={vitality} session={session} displayName={profile?.name} onLogout={logout} onCreateAccount={createAccountFromDemo} coins={coins} seeds={seeds} waterDrops={waterDrops} gardenGame={gardenGame} seenRewards={rewardGuideSeen} setSeenRewards={setRewardGuideSeen} onNavigate={navigateToPage}><AnimatePresence mode="popLayout" initial={false}><motion.div className="dashboard-route-stage" key={activePage} initial={{opacity:0,y:22,scale:.994}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-12,scale:.997}} transition={{duration:.42,ease:[.16,1,.3,1]}}><Suspense fallback={<DashboardLoadingFallback label="Growing this page"/>}>{content}</Suspense></motion.div></AnimatePresence></DashboardShell></MotionConfig>;
}
