import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { AppTab, Wallpaper, User } from './types';
import { BottomNav, TopBar, Sidebar } from './components/Navigation';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { NotificationPanel } from './components/NotificationPanel';
import { ProfileSkeleton } from './components/Skeleton';
import { motion, AnimatePresence, useMotionValue } from 'framer-motion';
import { dbService } from './services/dbService';
import { authService } from './services/authService';
import { soundService } from './services/soundService';
import { PullToRefresh } from './components/ui/PullToRefresh';

// Lazy load heavy components
const Home = lazy(() => import('./pages/Home').then(module => ({ default: module.Home })));
const Explore = lazy(() => import('./pages/Explore').then(module => ({ default: module.Explore })));
const Upload = lazy(() => import('./pages/Upload').then(module => ({ default: module.Upload })));
const Profile = lazy(() => import('./pages/Profile').then(module => ({ default: module.Profile })));
const Saved = lazy(() => import('./pages/Saved').then(module => ({ default: module.Saved })));
const Detail = lazy(() => import('./pages/Detail').then(module => ({ default: module.Detail })));
const Auth = lazy(() => import('./pages/Auth').then(module => ({ default: module.Auth })));
const Lens = lazy(() => import('./pages/Lens').then(module => ({ default: module.Lens })));
const SearchOverlay = lazy(() => import('./components/SearchOverlay').then(module => ({ default: module.SearchOverlay })));

const OverlayFallback = () => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
    <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin" />
  </div>
);

const App: React.FC = () => {
  const pullY = useMotionValue(0);
  const navigate = useNavigate();
  const location = useLocation();

  const getActiveTab = () => {
    const path = location.pathname.substring(1);
    if (!path) return AppTab.HOME;
    return path as AppTab;
  };

  const activeTab = getActiveTab();
  const [selectedWallpaper, setSelectedWallpaper] = useState<Wallpaper | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  const handleLike = useCallback((id: string) => {
    setLikedIds(prev => {
      const next = prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id];
      localStorage.setItem('aura_liked_ids', JSON.stringify(next));
      return next;
    });
  }, []);

  const handleBack = useCallback(() => {
    if (selectedWallpaper) {
      setSelectedWallpaper(null);
      soundService.playTick();
      return;
    }
    if (isSearchOpen) {
      setIsSearchOpen(false);
      soundService.playTick();
      return;
    }
    if (isNotificationOpen) {
      setIsNotificationOpen(false);
      soundService.playTick();
      return;
    }
    if (showAuth) {
      setShowAuth(false);
      soundService.playTick();
      return;
    }
    navigate(-1);
    soundService.playTick();
  }, [selectedWallpaper, isSearchOpen, showAuth, isNotificationOpen, navigate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleBack();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBack]);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBanner(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('aura_saved_ids');
    const liked = localStorage.getItem('aura_liked_ids');
    if (saved) setSavedIds(JSON.parse(saved));
    if (liked) setLikedIds(JSON.parse(liked));

    const unsubAuth = authService.onAuthChange(async (user) => {
      if (user) {
        setCurrentUser(user);
      } else {
        setCurrentUser(null);
      }
      setIsLoading(false);
    });

    refreshWallpapers();
    return () => unsubAuth();
  }, []);

  // Memoized navigation handler to prevent re-renders of child components
  const navigateToTab = useCallback((tab: AppTab) => {
    soundService.playTap();
    navigate(`/${tab === AppTab.HOME ? '' : tab}`);
  }, [navigate]);

  // Memoized refresh handler to prevent PullToRefresh re-initialization
  const refreshWallpapers = useCallback(async () => {
    const items = await dbService.getAllWallpapers();
    setWallpapers(items);
  }, []);

  // Stable handlers for UI actions to maintain prop stability
  const handleNotificationOpen = useCallback(() => setIsNotificationOpen(true), []);
  const handleNotificationClose = useCallback(() => setIsNotificationOpen(false), []);
  const handleSearchClick = useCallback(() => navigateToTab(AppTab.EXPLORE), [navigateToTab]);
  const handleInstallDismiss = useCallback(() => setShowInstallBanner(false), []);

  if (isLoading) return (
    <div className="min-h-screen bg-background-dark">
      <ProfileSkeleton />
    </div>
  );

  return (
    <div className="h-[100dvh] bg-surface text-on-surface flex flex-row lg:overflow-hidden font-display selection:bg-primary/30">
      {isDesktop && (
        <Sidebar
          activeTab={activeTab}
          setActiveTab={navigateToTab}
          onNotificationOpen={handleNotificationOpen}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <main className="flex-1 overflow-y-auto no-scrollbar relative" style={{ WebkitOverflowScrolling: 'touch' }}>
          <PullToRefresh onRefresh={refreshWallpapers} pullY={pullY}>
            <TopBar
              title={activeTab}
              hideOnDesktop={isDesktop}
              activeTab={activeTab}
              setActiveTab={navigateToTab}
              canGoBack={location.pathname !== '/'}
              onBack={handleBack}
              onNotificationOpen={handleNotificationOpen}
              onSearchClick={handleSearchClick}
              pullY={pullY}
            />

            <AnimatePresence mode="wait">
              <Suspense fallback={<ProfileSkeleton />}>
                <motion.div key={location.pathname}>
                  <Routes location={location}>
                    <Route path="/" element={
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 1.05 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        className="min-h-full"
                      >
                        <Home
                          onSelect={setSelectedWallpaper}
                          likedIds={likedIds}
                          onLike={handleLike}
                          customWallpapers={wallpapers}
                        />
                      </motion.div>
                    } />
                    <Route path="/explore" element={
                      <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -30 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        className="min-h-full"
                      >
                        <Explore onSelect={setSelectedWallpaper} />
                      </motion.div>
                    } />
                    <Route path="/upload" element={
                      <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -30 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 40 }}
                        className="min-h-full"
                      >
                        <Upload onUploadSuccess={async (wp) => {
                          if (currentUser) {
                            const wallpaperData = {
                              ...wp,
                              author: currentUser.name,
                              authorAvatar: currentUser.avatar,
                              authorId: currentUser.id
                            };
                            await dbService.saveWallpaper(wallpaperData);
                            refreshWallpapers();
                          }
                        }} currentUser={currentUser} onAuthRequired={() => setShowAuth(true)} />
                      </motion.div>
                    } />
                    <Route path="/lens" element={
                      <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -30 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 40 }}
                        className="min-h-full"
                      >
                        <Lens onSelect={setSelectedWallpaper} />
                      </motion.div>
                    } />
                    <Route path="/saved" element={
                      <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -30 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        className="min-h-full"
                      >
                        <Saved onSelect={setSelectedWallpaper} savedIds={savedIds} wallpapers={wallpapers} />
                      </motion.div>
                    } />
                    <Route path="/profile" element={
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.05 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        className="min-h-full"
                      >
                        <Profile
                          currentUser={currentUser}
                          onUserUpdate={(updatedUser) => {
                            setCurrentUser(updatedUser);
                          }}
                          onSignInClick={() => setShowAuth(true)}
                          onSignOut={async () => {
                            await authService.signOut();
                            setCurrentUser(null);
                            soundService.playSuccess();
                          }}
                          onRefresh={refreshWallpapers}
                        />
                      </motion.div>
                    } />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </motion.div>
              </Suspense>
            </AnimatePresence>
          </PullToRefresh>
        </main>

        {!isDesktop && <BottomNav activeTab={activeTab} setActiveTab={navigateToTab} currentUser={currentUser} />}
      </div>

      <AnimatePresence>
        {selectedWallpaper && (
          <Suspense fallback={<OverlayFallback />}>
            <Detail
              wallpaper={selectedWallpaper}
              isLiked={likedIds.includes(selectedWallpaper.id)}
              isSaved={savedIds.includes(selectedWallpaper.id)}
              currentUser={currentUser}
              onClose={() => setSelectedWallpaper(null)}
              onLike={() => handleLike(selectedWallpaper.id)}
              onSave={() => {
                setSavedIds(prev => {
                  const next = prev.includes(selectedWallpaper.id)
                    ? prev.filter(i => i !== selectedWallpaper.id)
                    : [...prev, selectedWallpaper.id];
                  localStorage.setItem('aura_saved_ids', JSON.stringify(next));
                  return next;
                });
              }}
              onBack={() => setSelectedWallpaper(null)}
            />
          </Suspense>
        )}

        {isSearchOpen && (
          <Suspense fallback={<OverlayFallback />}>
            <SearchOverlay
              wallpapers={wallpapers}
              onSelect={(wp) => { setSelectedWallpaper(wp); setIsSearchOpen(false); }}
              onClose={() => setIsSearchOpen(false)}
            />
          </Suspense>
        )}

        {showAuth && (
          <Suspense fallback={<OverlayFallback />}>
            <Auth onSuccess={setCurrentUser} onClose={() => setShowAuth(false)} onBack={() => setShowAuth(false)} />
          </Suspense>
        )}
      </AnimatePresence>

      {showInstallBanner && <PWAInstallBanner deferredPrompt={deferredPrompt} onClose={handleInstallDismiss} />}

      <NotificationPanel
        isOpen={isNotificationOpen}
        onClose={handleNotificationClose}
        currentUser={currentUser}
      />
    </div >
  );
};

export default App;
