import { Link } from 'react-router';
import GroupList from '../components/GroupList.jsx';
import Reveal from '../components/Reveal.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { useLanguage } from '../i18n/language.jsx';
import { useApi } from '../lib/api.js';
import ProfilePage from './ProfilePage.jsx';

/** "What we do": the profile text, then the groups members can join. */
export default function Work() {
  const { lang, t } = useLanguage();
  const { data } = useApi(`/api/groups?lang=${lang}`);

  return (
    <ProfilePage page="work">
      <Reveal as="section" className="mt-16">
        <SectionHeading title={t('home.groups')} link="/projects" linkLabel={t('home.allProjects')} />
        <p className="max-w-2xl font-serif text-lg text-muted">{t('home.groupsIntro')}</p>
        {data && <GroupList groups={data.groups} />}
        <Link to="/meet" className="label mt-8 inline-block bg-ink px-5 py-3 text-paper transition-colors hover:bg-accent">
          {t('action.book')} →
        </Link>
      </Reveal>
    </ProfilePage>
  );
}
