import SchoolSiteClient from './SchoolSiteClient';

export function generateStaticParams() {
  return [{ schoolId: 'school_src_preschool' }];
}

export default function SchoolSitePage() {
  return <SchoolSiteClient />;
}
