// Where every link on the page goes.
//
// - A value starting with "#" scrolls to a section on this page.
// - A full URL (https://…) opens that page.
// - An empty string opens the "Coming soon" dialog, so no click is ever dead.
//
// Fill these in as the rest of the Ghana Talent Hub site goes live.
export const LINKS = {
  home: '',
  howItWorks: '',
  features: '',
  opportunities: '',
  parents: '',
  stories: '',
  faq: '',
  login: '',
  signup: '',
  skillsLab: '',
  mySkillsMap: '#skills',
  rankings: '#rankings',
  privacy: '#privacy',
  // footer
  forStudents: '',
  forParents: '',
  forSchools: '',
  forRecruiters: '',
  about: '',
  blog: '',
  careers: '',
  press: '',
  contact: 'mailto:info@ghanatalenthub.com',
  privacyPolicy: '',
  terms: '',
  cookies: '',
  childSafety: '',
  accessibility: '',
};

/** Friendly names for the Coming soon dialog. */
export const LINK_NAMES = {
  home: 'The home page', howItWorks: 'How it works', features: 'Features', opportunities: 'Opportunities',
  parents: 'For parents and schools', stories: 'Stories', faq: 'FAQ', login: 'Log in', signup: 'Sign up',
  skillsLab: 'Skills Lab', forStudents: 'For students', forParents: 'For parents', forSchools: 'For schools',
  forRecruiters: 'For recruiters', about: 'About us', blog: 'Blog', careers: 'Careers', press: 'Press',
  privacyPolicy: 'Privacy policy', terms: 'Terms of service', cookies: 'Cookie policy', childSafety: 'Child safety',
  accessibility: 'Accessibility statement',
};
