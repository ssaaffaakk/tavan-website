import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router';
import Footer from './components/Footer.jsx';
import Header from './components/Header.jsx';
import { LanguageProvider } from './i18n/language.jsx';
import Article from './pages/Article.jsx';
import CheckIn from './pages/CheckIn.jsx';
import Admin from './pages/Admin.jsx';
import ConfirmMeeting from './pages/ConfirmMeeting.jsx';
import Donate from './pages/Donate.jsx';
import DonateThanks from './pages/DonateThanks.jsx';
import NewsletterLink from './pages/NewsletterLink.jsx';
import Home from './pages/Home.jsx';
import Meet from './pages/Meet.jsx';
import NotFound from './pages/NotFound.jsx';
import PostList from './pages/PostList.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import Project from './pages/Project.jsx';
import Projects from './pages/Projects.jsx';
import Team from './pages/Team.jsx';
import Visit from './pages/Visit.jsx';
import Work from './pages/Work.jsx';

function Layout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main key={pathname} className="flex-1 animate-fade-in">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<ProfilePage page="about" />} />
          <Route path="/work" element={<Work />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:slug" element={<Project />} />
          <Route path="/partners" element={<ProfilePage page="partners" />} />
          <Route path="/team" element={<Team />} />
          <Route path="/visit" element={<Visit />} />
          <Route path="/meet" element={<Meet />} />
          <Route path="/meet/confirm/:token" element={<ConfirmMeeting />} />
          <Route path="/check-in" element={<CheckIn />} />
          <Route path="/donate" element={<Donate />} />
          <Route path="/donate/thanks" element={<DonateThanks />} />
          <Route path="/newsletter/confirm/:token" element={<NewsletterLink action="confirm" />} />
          <Route path="/newsletter/unsubscribe/:token" element={<NewsletterLink action="unsubscribe" />} />
          <Route path="/texts" element={<PostList kind="text" />} />
          <Route path="/texts/:slug" element={<Article />} />
          <Route path="/news" element={<PostList kind="news" />} />
          <Route path="/news/:slug" element={<Article />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <Layout />
      </LanguageProvider>
    </BrowserRouter>
  );
}
