'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/lib/firebase/config';
import { DEMO_SCHOOLS } from '@/lib/demo-data';
import { SchoolMiniSite } from '@/components/SchoolMiniSite';
import { School } from '@/types/saas';

function SchoolSiteInner() {
  const params = useParams<{ schoolId: string }>();
  const schoolId = params?.schoolId || 'school_src_preschool';

  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (isFirebaseConfigured && db) {
        try {
          const snap = await getDoc(doc(db, 'schools', schoolId));
          if (snap.exists() && active) {
            setSchool({ id: snap.id, ...snap.data() } as School);
            setLoading(false);
            return;
          }
        } catch {
          // fallback below
        }
      }
      const fallback =
        DEMO_SCHOOLS.find((s) => s.id === schoolId) || DEMO_SCHOOLS[0];
      if (active) {
        setSchool(fallback);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [schoolId]);

  if (loading || !school) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading school website...
      </div>
    );
  }

  return <SchoolMiniSite school={school} />;
}

export default function SchoolSiteClient() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading school website...
        </div>
      }
    >
      <SchoolSiteInner />
    </Suspense>
  );
}
