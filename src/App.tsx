import { Navigate, Route, Routes, useLocation } from "react-router";
import { Layout } from "./components/layout.tsx";
import { AdminPage } from "./routes/admin/admin-page.tsx";
import { CreatePage } from "./routes/create-page.tsx";
import { EditPage } from "./routes/edit/edit-page.tsx";
import { ImportPage } from "./routes/import/import-page.tsx";
import { FriendsPage } from "./routes/friends-page.tsx";
import { GalleryPage } from "./routes/gallery-page.tsx";
import { HowToPlayPage } from "./routes/how-to-play-page.tsx";
import { LoginPage } from "./routes/login-page.tsx";
import { MaintenancePage, useMaintenance } from "./routes/maintenance-page.tsx";
import { MyGamesPage } from "./routes/my-games-page.tsx";
import { NotFoundPage } from "./routes/not-found-page.tsx";
import { PartyPage } from "./routes/party/party-page.tsx";
import { PlaylistEditPage } from "./routes/playlists/playlist-edit-page.tsx";
import { PlaylistPage } from "./routes/playlists/playlist-page.tsx";
import {
  OwnProfilePage,
  ProfilePage,
} from "./routes/playlists/profile-page.tsx";
import { DaysPage } from "./routes/play/days-page.tsx";
import { PlayPage } from "./routes/play/play-page.tsx";
import { PrivacyPage } from "./routes/privacy-page.tsx";
import { SettingsPage } from "./routes/settings-page.tsx";
import { VerifyPage } from "./routes/verify-page.tsx";

const OPEN_IN_MAINTENANCE = ["/login", "/verify", "/admin"];

export function App({ legacyWiped }: { legacyWiped: boolean }) {
  const { pathname } = useLocation();
  const slashed = pathname !== "/" && pathname.endsWith("/");
  const maintenance = useMaintenance();
  const down = maintenance.data?.on === true;
  const forced = maintenance.data?.forced === true;
  const open = !down || (!forced && OPEN_IN_MAINTENANCE.includes(pathname));
  return (
    <Layout legacyWiped={legacyWiped}>
      {down && pathname === "/" ? (
        <MaintenancePage forced={forced} />
      ) : !open ? (
        <Navigate to="/" replace />
      ) : slashed ? (
        <NotFoundPage />
      ) : (
        <Routes>
          <Route caseSensitive path="/" element={<GalleryPage />} />
          <Route caseSensitive path="/g/:slug" element={<PlayPage />} />
          <Route caseSensitive path="/g/:slug/edit" element={<EditPage />} />
          <Route caseSensitive path="/g/:slug/days" element={<DaysPage />} />
          <Route
            caseSensitive
            path="/g/:slug/import"
            element={<ImportPage />}
          />
          <Route
            caseSensitive
            path="/g/:slug/day/:day"
            element={<PlayPage />}
          />
          <Route caseSensitive path="/create" element={<CreatePage />} />
          <Route caseSensitive path="/my-games" element={<MyGamesPage />} />
          <Route
            caseSensitive
            path="/how-to-play"
            element={<HowToPlayPage />}
          />
          <Route caseSensitive path="/settings" element={<SettingsPage />} />
          <Route caseSensitive path="/friends" element={<FriendsPage />} />
          <Route caseSensitive path="/privacy" element={<PrivacyPage />} />
          <Route caseSensitive path="/login" element={<LoginPage />} />
          <Route caseSensitive path="/verify" element={<VerifyPage />} />
          <Route caseSensitive path="/admin" element={<AdminPage />} />
          <Route caseSensitive path="/party" element={<PartyPage />} />
          <Route caseSensitive path="/party/:code" element={<PartyPage />} />
          <Route caseSensitive path="/profile" element={<OwnProfilePage />} />
          <Route caseSensitive path="/u/:username" element={<ProfilePage />} />
          <Route caseSensitive path="/p/:id" element={<PlaylistPage />} />
          <Route
            caseSensitive
            path="/p/:id/edit"
            element={<PlaylistEditPage />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      )}
    </Layout>
  );
}
