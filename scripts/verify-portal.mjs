import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function walkTsxFiles(relDir) {
  const abs = path.join(ROOT, relDir);
  if (!fs.existsSync(abs)) return [];
  const out = [];
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    const nextRel = path.join(relDir, entry.name);
    if (entry.isDirectory()) out.push(...walkTsxFiles(nextRel));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(nextRel);
  }
  return out;
}

const checks = [];
function check(name, fn) {
  checks.push({ name, fn });
}

check('Canonical domain & single AdSense tag in index.html / robots.txt / ads.txt', () => {
  const html = read('index.html');
  assert.match(html, /https:\/\/www\.gnitsquizexams\.in\//);
  const adScripts = html.match(/adsbygoogle\.js\?client=ca-pub-5986260898884554/g) || [];
  assert.equal(adScripts.length, 1, 'Expected exactly one AdSense verification script');
  assert.match(html, /name="google-site-verification"/);

  const robots = read('public/robots.txt');
  assert.match(robots, /Sitemap:\s*https:\/\/www\.gnitsquizexams\.in\/sitemap\.xml/);
  assert.match(robots, /Disallow:\s*\/admin/);
  assert.match(robots, /Disallow:\s*\/student\//);

  const adsTxt = read('public/ads.txt').trim();
  assert.equal(adsTxt, 'google.com, pub-5986260898884554, DIRECT, f08c47fec0942fa0');
});

check('Sitemap includes all 12 subjects, 12 articles, interactive tools & excludes noIndex utility routes', () => {
  const sitemap = read('public/sitemap.xml');
  const requiredPaths = [
    '/',
    '/learn',
    '/programming',
    '/computer-science',
    '/coding-practice',
    '/resources',
    '/interview-preparation',
    '/mcq-practice',
    '/playground',
    '/about',
    '/contact',
    '/privacy-policy',
    '/terms-and-conditions',
    '/disclaimer',
    '/subjects/c-programming',
    '/subjects/cpp-programming',
    '/subjects/java-programming',
    '/subjects/python-programming',
    '/subjects/dsa',
    '/subjects/dbms',
    '/subjects/operating-systems',
    '/subjects/computer-networks',
    '/subjects/oop',
    '/subjects/machine-learning',
    '/subjects/artificial-intelligence',
    '/subjects/web-development',
  ];

  for (const p of requiredPaths) {
    assert.ok(
      sitemap.includes(`<loc>https://www.gnitsquizexams.in${p}</loc>`),
      `Missing sitemap URL: ${p}`
    );
  }

  assert.ok(!sitemap.includes('/search</loc>'), '/search must not be in sitemap');
  assert.ok(!sitemap.includes('/progress</loc>'), '/progress must not be in sitemap');
});

check('Zero AdBanner usage on private, exam, legal, and interactive tool routes', () => {
  const forbiddenAdFiles = [
    'src/pages/Exam.tsx',
    'src/pages/Result.tsx',
    'src/pages/PrivacyPolicy.tsx',
    'src/pages/Contact.tsx',
    'src/pages/TermsAndConditions.tsx',
    'src/pages/Disclaimer.tsx',
    'src/pages/public/McqPractice.tsx',
    'src/pages/public/CodingPlayground.tsx',
    'src/pages/public/SearchPage.tsx',
    'src/pages/public/LearningProgressPage.tsx',
    'src/pages/learning/TopicPracticePage.tsx',
    'src/pages/learning/LearningCodingPage.tsx',
    'src/pages/learning/StudentLearningDashboard.tsx',
    'src/pages/learning/LearningSearchPage.tsx',
    ...walkTsxFiles('src/pages/faculty'),
    ...walkTsxFiles('src/pages/student'),
    ...walkTsxFiles('src/pages/admin'),
    ...walkTsxFiles('src/pages/it-admin'),
  ];

  for (const file of forbiddenAdFiles) {
    const src = read(file);
    assert.ok(
      !src.includes('AdBanner'),
      `AdBanner must NEVER appear inside protected/interactive/legal route file: ${file}`
    );
  }

  const adsCfg = read('src/config/adsConfig.ts');
  for (const blocked of ['/student', '/exam', '/admin', '/it-admin', '/faculty', '/mcq-practice', '/playground', '/search', '/progress', '/learning/dashboard', '/learning/practice', '/learning/coding', '/learning/search']) {
    assert.ok(adsCfg.includes(`'${blocked}'`), `adsConfig must block ${blocked}`);
  }
});

check('App routes and LearningProgressProvider nesting are properly registered', () => {
  const app = read('src/App.tsx');
  for (const route of [
    '/subjects/:subjectId',
    '/interview-preparation',
    '/mcq-practice',
    '/playground',
    '/daily-challenge',
    '/search',
    '/progress',
    '/learning',
    '/learning/subjects',
    '/learning/subject/:subjectSlug',
    '/learning/topic/:topicSlug',
    '/learning/topic/:topicSlug/practice',
    '/learning/topic/:topicSlug/coding',
    '/learning/practice',
    '/learning/coding',
    '/learning/labs',
    '/learning/labs/:subjectSlug',
    '/learning/search',
    '/learning/dashboard',
    '/faculty',
    '/admin/learning-content',
    '/admin/curriculum-coverage',
    '/admin/content-reports',
  ]) {
    assert.ok(app.includes(`path="${route}"`), `Missing route ${route} in App.tsx`);
  }

  const studentOpen = app.indexOf('<StudentAuthProvider>');
  const progressOpen = app.indexOf('<LearningProgressProvider>');
  const examOpen = app.indexOf('<ExamProvider>');
  assert.ok(
    studentOpen !== -1 && progressOpen !== -1 && examOpen !== -1 && studentOpen < progressOpen && progressOpen < examOpen,
    'LearningProgressProvider must be nested inside StudentAuthProvider'
  );
});

check('SEO headers in vercel.json and PrivateRouteSeoGuard align', () => {
  const vercel = read('vercel.json');
  assert.match(vercel, /search/);
  assert.match(vercel, /progress/);
  const seoHead = read('src/components/SeoHead.tsx');
  assert.match(seoHead, /'\/search'/);
  assert.match(seoHead, /'\/progress'/);
});

check('Accessibility CSS and landmark structure exist', () => {
  const css = read('src/index.css');
  assert.match(css, /\.skip-link/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /@media print/);

  const layout = read('src/components/PublicPageLayout.tsx');
  assert.match(layout, /href="#main-content"/);
  assert.match(layout, /component="header"/);
  assert.match(layout, /id="main-content"/);
  assert.match(layout, /component="footer"/);
});

check('IT Admin client auth header and login links fixed', () => {
  const itApi = read('src/lib/itadmin-api.ts');
  assert.match(itApi, /Authorization:\s*`Bearer/);

  const sLogin = read('src/pages/student/Login.mUI.tsx');
  const aLogin = read('src/pages/admin/Login.mUI.tsx');
  assert.ok(!sLogin.includes('/admin/register'), 'Broken /admin/register link must remain removed');
  assert.ok(!aLogin.includes('/admin/register'), 'Broken /admin/register link must remain removed');
});

check('AI Assistant widget stays hidden during exams', () => {
  const widget = read('src/components/assistant/AiAssistantWidget.tsx');
  for (const examRoute of ['/exam', '/direct-exam', '/student/coding-exams']) {
    assert.ok(widget.includes(`'${examRoute}'`), `AiAssistantWidget must block ${examRoute}`);
  }
  assert.match(widget, /if \(hideForExam\)\s*\{\s*return null;\s*\}/);
});

let failed = 0;
for (const c of checks) {
  try {
    c.fn();
    console.log(`PASS: ${c.name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL: ${c.name}`);
    console.error(err);
  }
}

console.log(`\nPortal verification summary: ${checks.length - failed}/${checks.length} checks passed.`);
if (failed > 0) {
  process.exit(1);
}
